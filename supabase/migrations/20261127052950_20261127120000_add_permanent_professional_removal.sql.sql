/*
# Add permanent professional removal (anonymization)

## Purpose
Snaida (admin) already has a "deactivate" action that revokes access while
preserving the professional's row. This migration adds a second, stronger
step: **permanent removal**. When a deactivated professional is permanently
removed, their personal data is anonymized, they are removed from all care
teams, and their auth account is deleted — but their past notes, resources,
media, chat messages, and appointments remain intact and still resolve to
the (now anonymized) professional row.

## Changes

### 1. New column: `professionals.removed_at`
- `timestamptz`, nullable, defaults to NULL.
- Set to `now()` when a professional is permanently removed.
- `is_team_member()` is updated to also check `p.removed_at IS NULL`, so
  removed professionals can never pass team-membership checks even if a
  stale child_team row somehow remains.

### 2. New function: `permanently_remove_professional(p_professional_id uuid)`
- `SECURITY DEFINER`, `LANGUAGE plpgsql`, `SET search_path = public`.
- Authorizes the CALLER via `auth.uid()` — only an admin can call it.
- Refuses to act on self (`p_professional_id = auth.uid()`).
- Refuses if the professional is still active (`is_active = true`) — must
  be deactivated first.
- Anonymizes the row:
  - `full_name` → 'Removed Professional'
  - `email` → null
  - `bio` → '' (empty)
  - `qualifications` → '' (empty)
  - `specialty` → '{}' (empty array)
  - `experience` → '' (empty)
  - `avatar_initials` → 'RP'
  - `is_active` → false
  - `removed_at` → now()
- Removes all `child_team` rows for this professional.
- Deletes the auth user via `auth.admin.delete_user()` so the person can
  no longer sign in at all.
- All child rows (notes, resources, media, chat_messages, appointments,
  private_messages, support_requests) are left untouched — they still
  reference the anonymized professional row, preserving the child's
  history.

### 3. Updated function: `is_team_member`
- Now checks `p.removed_at IS NULL` in addition to `p.is_active = true`.
- A removed professional can never be a team member.

### 4. Security
- `REVOKE EXECUTE` on the new function from `anon`.
- `GRANT EXECUTE` to `authenticated` only.
- The admin check inside the function uses `auth.uid()`, not a parameter.
*/

-- 1. Add removed_at column
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS removed_at timestamptz;

-- 2. Update is_team_member to also exclude removed professionals
CREATE OR REPLACE FUNCTION is_team_member(p_child_id uuid, p_professional_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM child_team ct
    JOIN professionals p ON p.id = ct.professional_id
    WHERE ct.child_id = p_child_id
      AND ct.professional_id = p_professional_id
      AND p.is_active = true
      AND p.removed_at IS NULL
  ) OR EXISTS (
    SELECT 1 FROM professionals p
    WHERE p.id = p_professional_id
      AND p.is_admin = true
      AND p.is_active = true
      AND p.removed_at IS NULL
  )
$$;

-- 3. Create permanently_remove_professional function
CREATE OR REPLACE FUNCTION permanently_remove_professional(p_professional_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_is_active boolean;
  v_is_self boolean;
BEGIN
  -- Authorize caller: must be an active, non-removed admin
  SELECT p.is_admin, p.is_active, p.removed_at IS NOT NULL
    INTO v_is_admin, v_is_active, v_is_self
  FROM professionals p
  WHERE p.id = auth.uid();

  IF NOT v_is_admin OR NOT v_is_active OR v_is_self THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Cannot remove self
  IF p_professional_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot remove your own account';
  END IF;

  -- Must be deactivated first
  SELECT is_active INTO v_is_active
  FROM professionals
  WHERE id = p_professional_id;

  IF v_is_active THEN
    RAISE EXCEPTION 'Professional must be deactivated before permanent removal';
  END IF;

  -- Anonymize the professional row
  UPDATE professionals
  SET
    full_name = 'Removed Professional',
    email = null,
    bio = '',
    qualifications = '',
    specialty = '{}',
    experience = '',
    avatar_initials = 'RP',
    is_active = false,
    removed_at = now()
  WHERE id = p_professional_id;

  -- Remove from all care teams
  DELETE FROM child_team WHERE professional_id = p_professional_id;

  -- Remove all join requests
  DELETE FROM join_requests WHERE professional_id = p_professional_id;

  -- Delete the auth account so they can never sign in again
  PERFORM auth.admin.delete_user(p_professional_id);
END;
$$;

-- 4. Revoke and grant execute
REVOKE EXECUTE ON FUNCTION permanently_remove_professional(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION permanently_remove_professional(uuid) TO authenticated;
