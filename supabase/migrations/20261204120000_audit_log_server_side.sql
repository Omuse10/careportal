/*
# Record audit log entries in the database instead of the browser

## Why
`audit_log` (created in 20261204093000_create_audit_log) was filled by the
frontend after each admin action. That meant:
- any signed-in professional could insert entries (e.g. fake "removed professional" rows);
- actions done outside the app UI, or where the browser call failed, were never logged.

## Changes
- Client roles can no longer INSERT into `audit_log`; the `audit_insert_own` policy is dropped.
  Only admins can read it (unchanged). Nobody can update or delete.
- `actor_id` is nullable so service/system actions can be logged (`actor_name` = 'System').
- SECURITY DEFINER triggers write entries with the same `action` keys and
  `target_label` formats the Audit Log page already uses:
  - `join_requests` status -> Approved / Denied: `approved_join_request`, `denied_join_request`
  - `professionals`: `deactivated_professional`, `reactivated_professional`,
    `removed_professional` (removed_at set)
  - `children` insert / delete: `added_child`, `removed_child`
  - `child_team` delete: `removed_team_member` (skips rows cascaded from a child
    deletion or a permanent professional removal)

## Fix: permanent removal
`permanently_remove_professional` also let a signed-in user with no professionals
row pass the admin check (NULL comparison); the check is now NULL-safe.
`permanently_remove_professional` sets `email = NULL`, but `professionals.email`
was NOT NULL, so permanent removal always failed. The constraint is dropped.

Idempotent: safe to run more than once.
*/

ALTER TABLE professionals ALTER COLUMN email DROP NOT NULL;

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_name text NOT NULL,
  action text NOT NULL,
  target_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON public.audit_log (created_at DESC);
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ALTER COLUMN actor_id DROP NOT NULL;

DROP POLICY IF EXISTS "audit_insert_own" ON public.audit_log;
REVOKE INSERT, UPDATE, DELETE ON public.audit_log FROM anon, authenticated;
GRANT SELECT ON public.audit_log TO authenticated;

DROP POLICY IF EXISTS "audit_select_admin" ON public.audit_log;
CREATE POLICY "audit_select_admin"
ON public.audit_log FOR SELECT
TO authenticated
USING (public.is_professional_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.write_audit_log(p_action text, p_target_label text)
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
  INSERT INTO audit_log (actor_id, actor_name, action, target_label)
  VALUES (v_actor, COALESCE(v_actor_name, 'System'), p_action, p_target_label);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.write_audit_log(text, text) FROM PUBLIC, anon, authenticated;

-- professionals: deactivate / reactivate / permanent removal
CREATE OR REPLACE FUNCTION public.audit_professionals_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.removed_at IS NULL AND NEW.removed_at IS NOT NULL THEN
    PERFORM write_audit_log('removed_professional', format('%s (%s)', OLD.full_name, OLD.role));
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    PERFORM write_audit_log(
      CASE WHEN NEW.is_active THEN 'reactivated_professional' ELSE 'deactivated_professional' END,
      format('%s (%s)', NEW.full_name, NEW.role));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_professionals_update ON professionals;
CREATE TRIGGER audit_professionals_update
AFTER UPDATE ON professionals
FOR EACH ROW EXECUTE FUNCTION public.audit_professionals_update();

-- join_requests: approve / deny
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
  v_prof := COALESCE(v_prof, 'A professional');
  v_child := COALESCE(v_child, 'a child');
  IF NEW.status = 'Approved' THEN
    PERFORM write_audit_log('approved_join_request', format('%s joined %s''s care team', v_prof, v_child));
  ELSE
    PERFORM write_audit_log('denied_join_request', format('%s''s request to join %s''s care team', v_prof, v_child));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_join_requests_update ON join_requests;
CREATE TRIGGER audit_join_requests_update
AFTER UPDATE ON join_requests
FOR EACH ROW EXECUTE FUNCTION public.audit_join_requests_update();

-- children: add / delete
CREATE OR REPLACE FUNCTION public.audit_children_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM write_audit_log('added_child', format('%s (age %s)', NEW.first_name, NEW.age));
    RETURN NEW;
  END IF;
  PERFORM write_audit_log('removed_child', format('%s (age %s)', OLD.first_name, OLD.age));
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS audit_children_change ON children;
CREATE TRIGGER audit_children_change
AFTER INSERT OR DELETE ON children
FOR EACH ROW EXECUTE FUNCTION public.audit_children_change();

-- child_team: member removed by an admin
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
  IF v_child IS NULL OR v_prof IS NULL OR v_removed IS NOT NULL THEN
    RETURN OLD;
  END IF;
  PERFORM write_audit_log('removed_team_member', format('%s from %s''s care team', v_prof, v_child));
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS audit_child_team_delete ON child_team;
CREATE TRIGGER audit_child_team_delete
AFTER DELETE ON child_team
FOR EACH ROW EXECUTE FUNCTION public.audit_child_team_delete();

-- Caller with no professionals row made the old admin check evaluate to NULL and pass.
CREATE OR REPLACE FUNCTION permanently_remove_professional(p_professional_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_is_active boolean;
  v_is_self boolean;
BEGIN
  SELECT p.is_admin, p.is_active, p.removed_at IS NOT NULL
    INTO v_is_admin, v_is_active, v_is_self
  FROM professionals p
  WHERE p.id = auth.uid();

  IF v_is_admin IS NOT TRUE OR v_is_active IS NOT TRUE OR v_is_self IS NOT FALSE THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_professional_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot remove your own account';
  END IF;

  SELECT is_active INTO v_is_active
  FROM professionals
  WHERE id = p_professional_id;

  IF v_is_active IS NOT FALSE THEN
    RAISE EXCEPTION 'Professional must be deactivated before permanent removal';
  END IF;

  UPDATE professionals
  SET
    full_name = 'Removed Professional',
    email = null,
    bio = '',
    qualifications = '',
    specialty = '{}',
    experience = '',
    avatar_initials = 'RP',
    is_active = false,
    removed_at = now()
  WHERE id = p_professional_id;

  DELETE FROM child_team WHERE professional_id = p_professional_id;
  DELETE FROM join_requests WHERE professional_id = p_professional_id;
END;
$$;

-- Deactivated or removed admins lose admin access (audit log and all admin RLS policies).
CREATE OR REPLACE FUNCTION public.is_professional_admin(p_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM professionals
    WHERE id = p_id AND is_admin = true AND is_active = true AND removed_at IS NULL
  );
$$;
