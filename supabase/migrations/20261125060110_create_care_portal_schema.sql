/*
# Children's Collaborative Care Portal — Core Schema

## Purpose
Creates the full database schema for a multi-professional care portal where
teachers, therapists, and doctors collaborate on supporting children with
developmental needs. Access to child data is restricted to authorised team
members only.

## New Tables
- professionals: profile linked to auth.users account
- children: child profiles with developmental info
- child_team: membership linking professionals to children (access control)
- notes: professional progress notes per child
- resources: child-specific shared resources
- chat_messages: team discussion per child
- private_messages: 1:1 between professionals
- support_requests: requests to add specialists to a case
- appointments: appointment requests with coordinator

## Security
- RLS enabled on EVERY table.
- All policies scope TO authenticated (app requires sign-in).
- Child data access requires membership in child_team.
- A SECURITY DEFINER helper function is_team_member() is used to check
  team membership without triggering recursive RLS on child_team itself.
- Notes/resources/chat: team members read; author updates/deletes.
- Private messages: sender/recipient only.
- Grants: authenticated only, no anon.

## Notes
- Tables created first, then helper functions, then policies.
- All policies use DROP IF EXISTS + CREATE for idempotency.
- is_team_member is SECURITY DEFINER to bypass RLS on child_team and
  avoid infinite recursion (child_team policies cannot reference child_team).
*/

-- ===== Create all tables first =====

CREATE TABLE IF NOT EXISTS professionals (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL,
  qualifications text NOT NULL DEFAULT '',
  specialty text[] NOT NULL DEFAULT '{}',
  experience text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  avatar_color text NOT NULL DEFAULT 'bg-teal-500',
  avatar_initials text NOT NULL DEFAULT '??',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  age int NOT NULL,
  primary_needs text NOT NULL,
  background text NOT NULL DEFAULT '',
  confirmed_diagnoses text[] NOT NULL DEFAULT '{}',
  suspected_concerns text[] NOT NULL DEFAULT '{}',
  strengths text[] NOT NULL DEFAULT '{}',
  enjoys text[] NOT NULL DEFAULT '{}',
  daily_routine text[] NOT NULL DEFAULT '{}',
  difficulties text[] NOT NULL DEFAULT '{}',
  developmental_goals text[] NOT NULL DEFAULT '{}',
  snaida_focus_areas text[] NOT NULL DEFAULT '{}',
  avatar_color text NOT NULL DEFAULT 'bg-teal-400',
  avatar_emoji text NOT NULL DEFAULT '🌟',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS child_team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(child_id, professional_id)
);

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  observations text NOT NULL DEFAULT '',
  activities_provided text NOT NULL DEFAULT '',
  recommendations text NOT NULL DEFAULT '',
  next_steps text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL DEFAULT 'Document',
  description text NOT NULL DEFAULT '',
  uploaded_by uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  uploaded_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  text text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  resource_title text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  text text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  specialist_type text NOT NULL,
  area_of_expertise text,
  target_professional_id uuid REFERENCES professionals(id) ON DELETE SET NULL,
  is_general_request boolean NOT NULL DEFAULT false,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  proposed_date date NOT NULL,
  proposed_time text NOT NULL,
  purpose text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ===== Enable RLS on all tables =====

ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE child_team ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- ===== Grants (authenticated only) =====

GRANT SELECT, INSERT, UPDATE, DELETE ON professionals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON children TO authenticated;
GRANT SELECT, INSERT, DELETE ON child_team TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON resources TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO authenticated;
GRANT SELECT, INSERT, DELETE ON private_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON support_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE ON appointments TO authenticated;

-- ===== Helper functions (must exist before policies that use them) =====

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

-- ===== Policies: professionals =====

DROP POLICY IF EXISTS "professionals_select_all" ON professionals;
CREATE POLICY "professionals_select_all"
ON professionals FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "professionals_insert_own" ON professionals;
CREATE POLICY "professionals_insert_own"
ON professionals FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "professionals_update_own" ON professionals;
CREATE POLICY "professionals_update_own"
ON professionals FOR UPDATE TO authenticated
USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "professionals_delete_own" ON professionals;
CREATE POLICY "professionals_delete_own"
ON professionals FOR DELETE TO authenticated USING (auth.uid() = id);

-- ===== Policies: children =====

DROP POLICY IF EXISTS "children_select_team" ON children;
CREATE POLICY "children_select_team"
ON children FOR SELECT TO authenticated
USING (is_team_member(id, auth.uid()));

DROP POLICY IF EXISTS "children_insert_any" ON children;
CREATE POLICY "children_insert_any"
ON children FOR INSERT TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "children_update_team" ON children;
CREATE POLICY "children_update_team" ON children
FOR UPDATE TO authenticated
USING (is_team_member(id, auth.uid()))
WITH CHECK (is_team_member(id, auth.uid()));

DROP POLICY IF EXISTS "children_delete_team" ON children;
CREATE POLICY "children_delete_team" ON children
FOR DELETE TO authenticated
USING (is_team_member(id, auth.uid()));

-- ===== Policies: child_team (uses is_team_member to avoid self-reference) =====

DROP POLICY IF EXISTS "child_team_select_member" ON child_team;
CREATE POLICY "child_team_select_member"
ON child_team FOR SELECT TO authenticated
USING (
  professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);

DROP POLICY IF EXISTS "child_team_insert_member" ON child_team;
CREATE POLICY "child_team_insert_member" ON child_team
FOR INSERT TO authenticated
WITH CHECK (
  professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);

DROP POLICY IF EXISTS "child_team_delete_member" ON child_team;
CREATE POLICY "child_team_delete_member" ON child_team
FOR DELETE TO authenticated
USING (
  professional_id = auth.uid()
  OR is_team_member(child_id, auth.uid())
);

-- ===== Policies: notes =====

DROP POLICY IF EXISTS "notes_select_team" ON notes;
CREATE POLICY "notes_select_team" ON notes
FOR SELECT TO authenticated
USING (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "notes_insert_team" ON notes;
CREATE POLICY "notes_insert_team" ON notes
FOR INSERT TO authenticated
WITH CHECK (is_team_member(child_id, auth.uid()));

DROP POLICY IF EXISTS "notes_update_author" ON notes;
CREATE POLICY "notes_update_author" ON notes
FOR UPDATE TO authenticated
USING (professional_id = auth.uid())
WITH CHECK (professional_id = auth.uid());

DROP POLICY IF EXISTS "notes_delete_author" ON notes;
CREATE POLICY "notes_delete_author" ON notes
FOR DELETE TO authenticated USING (professional_id = auth.uid());

-- ===== Policies: resources =====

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

DROP POLICY IF EXISTS "resources_update_author" ON resources;
CREATE POLICY "resources_update_author" ON resources
FOR UPDATE TO authenticated
USING (uploaded_by = auth.uid()) WITH CHECK (uploaded_by = auth.uid());

DROP POLICY IF EXISTS "resources_delete_author" ON resources;
CREATE POLICY "resources_delete_author" ON resources
FOR DELETE TO authenticated USING (uploaded_by = auth.uid());

-- ===== Policies: chat_messages =====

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

DROP POLICY IF EXISTS "chat_update_author" ON chat_messages;
CREATE POLICY "chat_update_author" ON chat_messages
FOR UPDATE TO authenticated
USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "chat_delete_author" ON chat_messages;
CREATE POLICY "chat_delete_author" ON chat_messages
FOR DELETE TO authenticated USING (sender_id = auth.uid());

-- ===== Policies: private_messages =====

DROP POLICY IF EXISTS "pm_select_participant" ON private_messages;
CREATE POLICY "pm_select_participant" ON private_messages
FOR SELECT TO authenticated
USING (sender_id = auth.uid() OR recipient_id = auth.uid());

DROP POLICY IF EXISTS "pm_insert_sender" ON private_messages;
CREATE POLICY "pm_insert_sender" ON private_messages
FOR INSERT TO authenticated
WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "pm_delete_participant" ON private_messages;
CREATE POLICY "pm_delete_participant" ON private_messages
FOR DELETE TO authenticated USING (sender_id = auth.uid());

-- ===== Policies: support_requests =====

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

-- ===== Policies: appointments =====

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

-- ===== Indexes =====

CREATE INDEX IF NOT EXISTS idx_child_team_child ON child_team(child_id);
CREATE INDEX IF NOT EXISTS idx_child_team_prof ON child_team(professional_id);
CREATE INDEX IF NOT EXISTS idx_notes_child ON notes(child_id);
CREATE INDEX IF NOT EXISTS idx_resources_child ON resources(child_id);
CREATE INDEX IF NOT EXISTS idx_chat_child ON chat_messages(child_id);
CREATE INDEX IF NOT EXISTS idx_pm_sender ON private_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_pm_recipient ON private_messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_sr_child ON support_requests(child_id);
CREATE INDEX IF NOT EXISTS idx_apt_child ON appointments(child_id);
