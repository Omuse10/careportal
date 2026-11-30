/*
# Update children SELECT policy for join-request browsing

## Purpose
Non-admin professionals need to see all children in the directory so they can find a child and request to join their care team. Previously, children were only visible to existing team members.

## Changes
- children SELECT policy updated: all authenticated users can see all children (directory visible). INSERT/UPDATE/DELETE remain team-member/admin restricted.
- This is acceptable because child profiles contain professional collaboration info, not medical records — the sensitive notes/resources are still team-restricted via their own RLS policies.
*/

DROP POLICY IF EXISTS "children_select_team" ON children;
CREATE POLICY "children_select_all_authenticated" ON children
FOR SELECT TO authenticated
USING (true);
