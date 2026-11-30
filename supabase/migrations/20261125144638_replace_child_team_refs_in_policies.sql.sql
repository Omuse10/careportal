/*
# Replace direct child_team references in downstream RLS policies

## Purpose
After fixing child_team's own self-referential policies, downstream tables
(join_requests, appointments, notes, resources, support_requests, children)
still reference child_team directly in their RLS policies. While these no
longer cause infinite recursion (because child_team's SELECT policy no longer
self-references), replacing them with the is_team_member helper function is
cleaner, more efficient, and eliminates any future recursion risk if
child_team policies are ever modified.

## Changes
- All policies that use `EXISTS (SELECT 1 FROM child_team WHERE ...)` are
  rewritten to call `is_team_member(child_id, auth.uid())` instead.
- No changes to grants, table structure, or security model.
*/

-- ===== join_requests =====
DROP POLICY IF EXISTS "jr_select_visible" ON join_requests;
CREATE POLICY "jr_select_visible" ON join_requests
FOR SELECT TO authenticated
USING (
  professional_id = auth.uid()
  OR is_professional_admin(auth.uid())
  OR is_team_member(child_id, auth.uid())
);

DROP POLICY IF EXISTS "jr_insert_self" ON join_requests;
CREATE POLICY "jr_insert_self" ON join_requests
FOR INSERT TO authenticated
WITH CHECK (
  professional_id = auth.uid()
  AND NOT is_team_member(child_id, auth.uid())
);

-- ===== appointments =====
DROP POLICY IF EXISTS "apt_select_team" ON appointments;
CREATE POLICY "apt_select_team" ON appointments
FOR SELECT TO authenticated
USING (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "apt_insert_team" ON appointments;
CREATE POLICY "apt_insert_team" ON appointments
FOR INSERT TO authenticated
WITH CHECK (
  is_team_member(child_id, auth.uid())
  AND professional_id = auth.uid()
);

DROP POLICY IF EXISTS "apt_update_team" ON appointments;
CREATE POLICY "apt_update_team" ON appointments
FOR UPDATE TO authenticated
USING (is_team_member(child_id, auth.uid()))
WITH CHECK (is_team_member(child_id, auth.uid()));

-- ===== chat_messages =====
DROP POLICY IF EXISTS "chat_select_team" ON chat_messages;
CREATE POLICY "chat_select_team" ON chat_messages
FOR SELECT TO authenticated
USING (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "chat_insert_team" ON chat_messages;
CREATE POLICY "chat_insert_team" ON chat_messages
FOR INSERT TO authenticated
WITH CHECK (
  is_team_member(child_id, auth.uid())
  AND sender_id = auth.uid()
);

-- ===== notes =====
DROP POLICY IF EXISTS "notes_select_team" ON notes;
CREATE POLICY "notes_select_team" ON notes
FOR SELECT TO authenticated
USING (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "notes_insert_team" ON notes;
CREATE POLICY "notes_insert_team" ON notes
FOR INSERT TO authenticated
WITH CHECK (is_team_member(child_id, auth.uid()));

-- ===== resources =====
DROP POLICY IF EXISTS "resources_select_team" ON resources;
CREATE POLICY "resources_select_team" ON resources
FOR SELECT TO authenticated
USING (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "resources_insert_team" ON resources;
CREATE POLICY "resources_insert_team" ON resources
FOR INSERT TO authenticated
WITH CHECK (
  is_team_member(child_id, auth.uid())
  AND uploaded_by = auth.uid()
);

-- ===== support_requests =====
DROP POLICY IF EXISTS "sr_select_team" ON support_requests;
CREATE POLICY "sr_select_team" ON support_requests
FOR SELECT TO authenticated
USING (
  is_team_member(child_id, auth.uid())
  OR target_professional_id = auth.uid()
  OR requested_by = auth.uid()
);

DROP POLICY IF EXISTS "sr_insert_team" ON support_requests;
CREATE POLICY "sr_insert_team" ON support_requests
FOR INSERT TO authenticated
WITH CHECK (
  is_team_member(child_id, auth.uid())
  AND requested_by = auth.uid()
);

DROP POLICY IF EXISTS "sr_update_team" ON support_requests;
CREATE POLICY "sr_update_team" ON support_requests
FOR UPDATE TO authenticated
USING (is_team_member(child_id, auth.uid()))
WITH CHECK (is_team_member(child_id, auth.uid()));

-- ===== children =====
DROP POLICY IF EXISTS "children_delete_team" ON children;
CREATE POLICY "children_delete_team" ON children
FOR DELETE TO authenticated
USING (is_team_member(id, auth.uid()));

DROP POLICY IF EXISTS "children_update_team" ON children;
CREATE POLICY "children_update_team" ON children
FOR UPDATE TO authenticated
USING (is_team_member(id, auth.uid()))
WITH CHECK (is_team_member(id, auth.uid()));
