/*
# Admin audit log

## Purpose
Give admins (Snaida) a record of recent sensitive actions: professionals
deactivated, reactivated or permanently removed; care-team join requests
approved or denied; children added or deleted; care-team members removed.

## Changes
### New table `audit_log`
- `actor_id` / `actor_name`: who did it (`auth.uid()`; null for system/service actions).
- `action`: machine-readable action key.
- `target_professional_id` / `child_id`: what it affected (no cascading FKs, so
  entries survive deletions).
- `summary`: human-readable sentence. Names are snapshotted at the time of the
  action, because removed professionals are anonymized and deleted children vanish.
- `details`: extra context as jsonb.

### Triggers (SECURITY DEFINER)
- `professionals` AFTER UPDATE: removal (`removed_at` set) and active-status changes.
- `join_requests` AFTER UPDATE: status changed to Approved/Denied.
- `children` AFTER INSERT/DELETE.
- `child_team` AFTER DELETE: manual removals only (skips rows cascaded from a
  child deletion or a permanent professional removal).

### Fix: permanent removal
`permanently_remove_professional` sets `email = null`, which failed against the
`NOT NULL` constraint, so permanent removal never worked. The constraint is dropped.

## Security
- RLS: only admins can read; no client role can insert, update or delete.
*/

ALTER TABLE professionals ALTER COLUMN email DROP NOT NULL;

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid,
  actor_name text,
  action text NOT NULL,
  target_professional_id uuid,
  child_id uuid,
  summary text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON audit_log (created_at DESC);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON audit_log FROM anon, authenticated;
GRANT SELECT ON audit_log TO authenticated;

DROP POLICY IF EXISTS "audit_log_select_admin" ON audit_log;
CREATE POLICY "audit_log_select_admin"
ON audit_log FOR SELECT TO authenticated
USING (is_professional_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.write_audit_log(
  p_action text,
  p_summary text,
  p_target_professional_id uuid DEFAULT NULL,
  p_child_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_actor_name text;
BEGIN
  IF v_actor IS NOT NULL THEN
    SELECT full_name INTO v_actor_name FROM professionals WHERE id = v_actor;
  END IF;
  INSERT INTO audit_log (actor_id, actor_name, action, target_professional_id, child_id, summary, details)
  VALUES (v_actor, COALESCE(v_actor_name, 'System'), p_action, p_target_professional_id, p_child_id, p_summary, p_details);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.write_audit_log(text, text, uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;

-- ===== professionals: removal and active status =====
CREATE OR REPLACE FUNCTION public.audit_professionals_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.removed_at IS NULL AND NEW.removed_at IS NOT NULL THEN
    PERFORM write_audit_log(
      'professional_removed',
      format('Permanently removed %s (%s)', OLD.full_name, OLD.role),
      NEW.id, NULL,
      jsonb_build_object('name', OLD.full_name, 'role', OLD.role, 'email', OLD.email)
    );
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    PERFORM write_audit_log(
      CASE WHEN NEW.is_active THEN 'professional_reactivated' ELSE 'professional_deactivated' END,
      format('%s %s (%s)', CASE WHEN NEW.is_active THEN 'Reactivated' ELSE 'Deactivated' END, NEW.full_name, NEW.role),
      NEW.id, NULL,
      jsonb_build_object('name', NEW.full_name, 'role', NEW.role)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_professionals_update ON professionals;
CREATE TRIGGER audit_professionals_update
AFTER UPDATE ON professionals
FOR EACH ROW EXECUTE FUNCTION public.audit_professionals_update();

-- ===== join_requests: approve / deny =====
CREATE OR REPLACE FUNCTION public.audit_join_requests_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof text;
  v_child text;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status OR NEW.status NOT IN ('Approved', 'Denied') THEN
    RETURN NEW;
  END IF;
  SELECT full_name INTO v_prof FROM professionals WHERE id = NEW.professional_id;
  SELECT first_name INTO v_child FROM children WHERE id = NEW.child_id;
  PERFORM write_audit_log(
    CASE WHEN NEW.status = 'Approved' THEN 'join_request_approved' ELSE 'join_request_denied' END,
    format('%s %s''s request to join %s''s care team',
      CASE WHEN NEW.status = 'Approved' THEN 'Approved' ELSE 'Denied' END,
      COALESCE(v_prof, 'a professional'), COALESCE(v_child, 'a child')),
    NEW.professional_id, NEW.child_id,
    jsonb_build_object('professional', v_prof, 'child', v_child, 'reason', NEW.reason)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_join_requests_update ON join_requests;
CREATE TRIGGER audit_join_requests_update
AFTER UPDATE ON join_requests
FOR EACH ROW EXECUTE FUNCTION public.audit_join_requests_update();

-- ===== children: added / deleted =====
CREATE OR REPLACE FUNCTION public.audit_children_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM write_audit_log('child_added', format('Added child profile %s', NEW.first_name),
      NULL, NEW.id, jsonb_build_object('child', NEW.first_name));
    RETURN NEW;
  END IF;
  PERFORM write_audit_log('child_deleted', format('Deleted child profile %s', OLD.first_name),
    NULL, OLD.id, jsonb_build_object('child', OLD.first_name));
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS audit_children_change ON children;
CREATE TRIGGER audit_children_change
AFTER INSERT OR DELETE ON children
FOR EACH ROW EXECUTE FUNCTION public.audit_children_change();

-- ===== child_team: member removed =====
CREATE OR REPLACE FUNCTION public.audit_child_team_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof text;
  v_removed timestamptz;
  v_child text;
BEGIN
  SELECT first_name INTO v_child FROM children WHERE id = OLD.child_id;
  SELECT full_name, removed_at INTO v_prof, v_removed FROM professionals WHERE id = OLD.professional_id;
  -- Skip rows cascaded from a child deletion or a permanent professional removal
  IF v_child IS NULL OR v_prof IS NULL OR v_removed IS NOT NULL THEN
    RETURN OLD;
  END IF;
  PERFORM write_audit_log('team_member_removed',
    format('Removed %s from %s''s care team', v_prof, v_child),
    OLD.professional_id, OLD.child_id,
    jsonb_build_object('professional', v_prof, 'child', v_child));
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS audit_child_team_delete ON child_team;
CREATE TRIGGER audit_child_team_delete
AFTER DELETE ON child_team
FOR EACH ROW EXECUTE FUNCTION public.audit_child_team_delete();
