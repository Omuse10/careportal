/*
# Add admin role and join requests system

## Purpose
1. Makes Snaida an admin who can add children and approve/deny care team join requests.
2. Creates a join_requests table so non-admin professionals can request to join a child's care team, with admin approval required.

## Changes

### Modified tables
- professionals: added `is_admin boolean NOT NULL DEFAULT false` column.

### New tables
- join_requests: stores requests from professionals to join a child's care team.
  - id (uuid PK)
  - child_id (uuid FK -> children, CASCADE)
  - professional_id (uuid FK -> professionals, CASCADE) — who is requesting
  - reason (text) — why they want to join
  - status (text) — 'Pending' | 'Approved' | 'Denied'
  - created_at (timestamptz)

### Security
- RLS enabled on join_requests.
- Uses is_team_member() helper function (SECURITY DEFINER) to avoid recursive RLS.
- SELECT: admin can see all; requesters can see their own; existing team members can see requests for their children.
- INSERT: any authenticated professional can request to join a child's team (must be for themselves, must not already be on the team).
- UPDATE: admin only (to approve/deny).
- Grants: authenticated only.

### Data
- Snaida Mendoza (snaida@careportal.demo) is set to is_admin = true.

### Policy changes
- children INSERT policy updated: only admin can create children.
- child_team INSERT policy updated: admin can add any member; existing team members can still add others; self-join still allowed.
*/

-- ===== Add is_admin column to professionals =====
ALTER TABLE professionals ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

-- ===== Set Snaida as admin =====
UPDATE professionals SET is_admin = true WHERE email = 'snaida@careportal.demo';

-- ===== Create join_requests table =====
CREATE TABLE IF NOT EXISTS join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(child_id, professional_id)
);

ALTER TABLE join_requests ENABLE ROW LEVEL SECURITY;

-- ===== Admin-check helper function =====
CREATE OR REPLACE FUNCTION public.is_professional_admin(p_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM professionals
    WHERE id = p_id AND is_admin = true
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_professional_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_professional_admin(uuid) TO authenticated;

-- ===== Grants for join_requests =====
GRANT SELECT, INSERT, UPDATE ON join_requests TO authenticated;

-- ===== Policies: join_requests (using is_team_member to avoid recursion) =====

DROP POLICY IF EXISTS "jr_select_visible" ON join_requests;
CREATE POLICY "jr_select_visible" ON join_requests
FOR SELECT TO authenticated
USING (
  professional_id = auth.uid()
  OR public.is_professional_admin(auth.uid())
  OR is_team_member(child_id, auth.uid())
);

DROP POLICY IF EXISTS "jr_insert_self" ON join_requests;
CREATE POLICY "jr_insert_self" ON join_requests
FOR INSERT TO authenticated
WITH CHECK (
  professional_id = auth.uid()
  AND NOT is_team_member(child_id, auth.uid())
);

DROP POLICY IF EXISTS "jr_update_admin" ON join_requests;
CREATE POLICY "jr_update_admin" ON join_requests
FOR UPDATE TO authenticated
USING (public.is_professional_admin(auth.uid()))
WITH CHECK (public.is_professional_admin(auth.uid()));

-- ===== Update children INSERT policy: admin only =====
DROP POLICY IF EXISTS "children_insert_any" ON children;
CREATE POLICY "children_insert_admin" ON children
FOR INSERT TO authenticated
WITH CHECK (public.is_professional_admin(auth.uid()));

-- ===== Update child_team INSERT policy: admin can add anyone =====
DROP POLICY IF EXISTS "child_team_insert_member" ON child_team;
CREATE POLICY "child_team_insert_member" ON child_team
FOR INSERT TO authenticated
WITH CHECK (
  public.is_professional_admin(auth.uid())
  OR professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);

-- ===== Index =====
CREATE INDEX IF NOT EXISTS idx_jr_child ON join_requests(child_id);
CREATE INDEX IF NOT EXISTS idx_jr_prof ON join_requests(professional_id);
CREATE INDEX IF NOT EXISTS idx_jr_status ON join_requests(status);
