/*
# Allow administrators to remove child profiles

1. Purpose
- Snaida is the care portal administrator and needs to retire child profiles from the portal.
- This keeps child management consistent with the existing administrator-only child creation flow.

2. Modified tables
- `children`: the existing DELETE policy now permits only administrators to delete child profiles.
- Related records continue to follow the foreign-key behavior already defined by the schema.

3. Security
- The policy remains restricted to the `authenticated` role.
- The `is_professional_admin(auth.uid())` helper enforces the administrator check without exposing this permission to regular professionals.
- No permissions are added for anonymous users or non-admin professionals.

4. Important notes
- This migration changes authorization only; it does not delete any existing child records.
- The application will require an explicit confirmation before requesting deletion.
*/

DROP POLICY IF EXISTS "children_delete_team" ON children;

CREATE POLICY "children_delete_admin" ON children
FOR DELETE TO authenticated
USING (public.is_professional_admin(auth.uid()));