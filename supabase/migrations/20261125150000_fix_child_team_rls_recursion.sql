/*
# Fix infinite RLS recursion on child_team

## Problem
The child_team table had RLS policies that referenced child_team itself
(EXISTS SELECT 1 FROM child_team ct WHERE ...). When any other table's policy
queried child_team, Postgres applied child_team's SELECT policy, which in turn
queried child_team again, triggering the same SELECT policy recursively.

## Fix
1. Created is_team_member(p_child_id, p_professional_id) SECURITY DEFINER function
   that checks team membership without going through RLS.
2. Rewrote child_team SELECT, INSERT, DELETE policies to use this function.
*/
