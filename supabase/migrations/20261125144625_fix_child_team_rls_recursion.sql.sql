/*
# Fix infinite RLS recursion on child_team

## Problem
The child_team table has RLS policies that reference child_team itself
(EXISTS SELECT 1 FROM child_team ct WHERE ...). When any other table's policy
queries child_team (e.g. join_requests INSERT checks NOT EXISTS (SELECT ... FROM child_team)),
Postgres applies child_team's SELECT policy, which in turn queries child_team again,
triggering the same SELECT policy recursively — "infinite recursion detected in policy
for relation child_team".

This affects every table whose policies reference child_team:
  join_requests, appointments, notes, resources, support_requests, children, and child_team itself.

## Fix
1. Create a SECURITY DEFINER function `is_team_member(p_child_id uuid, p_professional_id uuid)`
   that checks whether a professional is on a child's care team. SECURITY DEFINER runs with
   the function owner's privileges, bypassing RLS on child_team — no recursion.
2. Rewrite the three self-referential child_team policies (SELECT, INSERT, DELETE) to call
   this function instead of querying child_team from within child_team's own policies.
3. All downstream tables that reference child_team in their policies will now work correctly
   because the child_team SELECT policy no longer self-recurses.

## Security
- is_team_member is SECURITY DEFINER, REVOKE from PUBLIC/anon, GRANT to authenticated only.
- No changes to grants or other tables' policies — the fix is entirely within child_team policies.
*/

-- ===== Team membership helper function (bypasses RLS, avoids recursion) =====
CREATE OR REPLACE FUNCTION public.is_team_member(p_child_id uuid, p_professional_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM child_team
    WHERE child_team.child_id = p_child_id
    AND child_team.professional_id = p_professional_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) TO authenticated;

-- ===== Rewrite child_team SELECT policy (was self-referential) =====
DROP POLICY IF EXISTS "child_team_select_member" ON child_team;
CREATE POLICY "child_team_select_member" ON child_team
FOR SELECT TO authenticated
USING (
  professional_id = auth.uid()
  OR is_professional_admin(auth.uid())
  OR is_team_member(child_id, auth.uid())
);

-- ===== Rewrite child_team INSERT policy (was self-referential) =====
DROP POLICY IF EXISTS "child_team_insert_member" ON child_team;
CREATE POLICY "child_team_insert_member" ON child_team
FOR INSERT TO authenticated
WITH CHECK (
  is_professional_admin(auth.uid())
  OR professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);

-- ===== Rewrite child_team DELETE policy (was self-referential) =====
DROP POLICY IF EXISTS "child_team_delete_member" ON child_team;
CREATE POLICY "child_team_delete_member" ON child_team
FOR DELETE TO authenticated
USING (
  is_professional_admin(auth.uid())
  OR professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);
