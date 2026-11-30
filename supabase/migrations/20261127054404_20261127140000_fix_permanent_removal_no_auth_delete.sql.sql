/*
# Fix permanently_remove_professional: remove auth.admin.delete_user

## Problem
The `permanently_remove_professional` function calls `auth.admin.delete_user()`
which requires the service_role key. When invoked by an authenticated user
(via RPC with the anon key JWT), this call fails because the auth admin API
is not accessible from user-authenticated sessions.

## Fix
- Remove the `auth.admin.delete_user()` call from the SQL function.
- The SQL function now handles only anonymization and care-team removal.
- The auth account deletion will be handled by a separate edge function
  that uses the service_role key (deployed separately).

## Changes
- Recreate `permanently_remove_professional` without the `auth.admin.delete_user` call.
- All other behavior (admin authorization, deactivation check, anonymization,
  child_team removal, join_requests removal) remains unchanged.
*/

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

  -- Note: auth account deletion is handled by the remove-auth-user edge function
  -- using the service_role key, which has the necessary privileges.
END;
$$;

REVOKE EXECUTE ON FUNCTION permanently_remove_professional(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION permanently_remove_professional(uuid) TO authenticated;
