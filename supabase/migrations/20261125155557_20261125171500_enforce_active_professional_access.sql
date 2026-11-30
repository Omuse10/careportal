/*
# Enforce active status for care-team access

1. Purpose
- A deactivated professional must immediately lose access to child records even if an old child_team membership remains.

2. Security
- Update `is_team_member` so membership requires an active professional profile.
- Existing row-level security policies continue to use this helper, so notes, resources, messages, requests, and appointments are protected consistently.
- The helper remains SECURITY DEFINER with a fixed search path and authenticated-only execution.

3. Important notes
- Deactivation does not remove memberships or historical records.
- Reactivation restores access to the existing assignments.
*/

CREATE OR REPLACE FUNCTION public.is_team_member(p_child_id uuid, p_professional_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM child_team ct
    JOIN professionals p ON p.id = ct.professional_id
    WHERE ct.child_id = p_child_id
      AND ct.professional_id = p_professional_id
      AND p.is_active = true
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) TO authenticated;