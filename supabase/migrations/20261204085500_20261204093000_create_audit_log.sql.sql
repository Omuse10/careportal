/*
# Create audit log for admin actions

## Purpose
Gives administrators (e.g. Snaida) a visible record of recent administrative
actions in the portal: approving or denying care-team join requests,
deactivating or permanently removing professionals, adding children, removing
children, and removing team members.

## Changes
1. New table
- `audit_log`
  - `id` (uuid, primary key, auto-generated)
  - `actor_id` (uuid, not null) — the professional who performed the action
  - `actor_name` (text, not null) — name snapshot, kept readable even if the actor is later removed
  - `action` (text, not null) — machine key, e.g. 'approved_join_request'
  - `target_label` (text, not null) — human-readable description of what was acted on
  - `created_at` (timestamptz, default now())
- No foreign keys: audit rows must survive even if the acting professional is later removed.

2. Security
- RLS enabled on `audit_log`.
- SELECT only for authenticated admins (via the existing `is_professional_admin` helper).
- INSERT for any authenticated user, but only for rows where they are the actor (`actor_id = auth.uid()`), so entries cannot be forged in someone else's name.
- No UPDATE or DELETE anywhere: the log is append-only.
- Grants: SELECT + INSERT to `authenticated`; `service_role` also granted for server-side tooling.
*/
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  actor_name text NOT NULL,
  action text NOT NULL,
  target_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON public.audit_log (created_at DESC);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.audit_log TO authenticated;
GRANT SELECT, INSERT ON public.audit_log TO service_role;

DROP POLICY IF EXISTS "audit_select_admin" ON public.audit_log;
CREATE POLICY "audit_select_admin"
ON public.audit_log FOR SELECT
TO authenticated
USING (public.is_professional_admin(auth.uid()));

DROP POLICY IF EXISTS "audit_insert_own" ON public.audit_log;
CREATE POLICY "audit_insert_own"
ON public.audit_log FOR INSERT
TO authenticated
WITH CHECK (actor_id = auth.uid());
