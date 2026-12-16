/*
# Let invited professionals see their appointments

1. Purpose
- When Snaida invites a professional to a video call, that professional should
  be able to see the appointment in the portal — even if they are not on the
  child's care team. Previously the visibility rule only checked care-team
  membership, so invited professionals saw nothing.
- Also makes the appointment visible to the professional who booked it.

2. Modified Tables
- `appointments`: the SELECT policy now also allows
  - the professional who created the appointment, and
  - any professional listed in the invite list (`invite_professional_ids`).

3. Security
- Only the SELECT policy is widened; insert/update rules are unchanged.
- Care-team members and admins keep their existing visibility.

4. Notes
- Idempotent: the policy is dropped and recreated.
*/

DROP POLICY IF EXISTS "apt_select_team" ON appointments;

CREATE POLICY "apt_select_team"
ON appointments FOR SELECT
TO authenticated
USING (
  is_team_member(child_id, auth.uid())
  OR professional_id = auth.uid()
  OR invite_professional_ids @> ARRAY[auth.uid()]
);
