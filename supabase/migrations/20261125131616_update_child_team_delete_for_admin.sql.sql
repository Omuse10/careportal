/*
# Update child_team DELETE policy for admin removal

## Purpose
Allow Snaida (admin) to remove any professional from a child's care team, not just herself or existing team members. This supports the admin ability to remove inactive doctors from care teams.

## Changes
- child_team DELETE policy updated: admin can delete any row; existing team members can still remove themselves or others.
*/

DROP POLICY IF EXISTS "child_team_delete_member" ON child_team;
CREATE POLICY "child_team_delete_member" ON child_team
FOR DELETE TO authenticated
USING (
  public.is_professional_admin(auth.uid())
  OR professional_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM child_team ct
    WHERE ct.child_id = child_team.child_id
    AND ct.professional_id = auth.uid()
  )
);
