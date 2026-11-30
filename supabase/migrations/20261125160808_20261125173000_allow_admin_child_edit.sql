/*
# Allow administrator to update any child profile

1. Purpose
- Snaida needs to edit existing child profiles even when she is not on the child's care team.
- The current children UPDATE policy only allows team members, which blocks the admin from editing children she is not assigned to.

2. Security
- Replaces the children UPDATE policy so that either an administrator or an existing team member can update a child's profile.
- The `is_professional_admin(auth.uid())` helper performs the admin check without recursive RLS.
- The `is_team_member(id, auth.uid())` helper continues to allow team members to update.
- No anonymous access; the policy remains restricted to authenticated users.

3. Important notes
- This does not allow non-admin professionals to edit children they are not assigned to.
- The change is additive for the admin role only.
*/

DROP POLICY IF EXISTS "children_update_team" ON children;

CREATE POLICY "children_update_admin_or_team" ON children
FOR UPDATE TO authenticated
USING (public.is_professional_admin(auth.uid()) OR public.is_team_member(id, auth.uid()))
WITH CHECK (public.is_professional_admin(auth.uid()) OR public.is_team_member(id, auth.uid()));
