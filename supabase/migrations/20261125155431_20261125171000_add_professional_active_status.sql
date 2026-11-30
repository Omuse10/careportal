/*
# Add administrator-controlled professional active status

1. Purpose
- Allow Snaida to deactivate professionals who are no longer active without deleting their profile or historical work.
- Deactivated professionals remain available in historical notes and messages, but no longer have active care-team access.

2. Modified tables
- `professionals`: add `is_active`, defaulting to true for all existing and new professionals.

3. Security
- Only authenticated administrators can change another professional's active status.
- The client cannot update `is_active` directly; the privileged function performs the administrator check using `auth.uid()`.
- The function uses a fixed public search path and cannot be called anonymously.

4. Important notes
- Deactivation is reversible by Snaida.
- Existing records are preserved.
*/

ALTER TABLE professionals
ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.set_professional_active(
  p_professional_id uuid,
  p_is_active boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM professionals
    WHERE id = auth.uid() AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE professionals
  SET is_active = p_is_active
  WHERE id = p_professional_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_professional_active(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_professional_active(uuid, boolean) TO authenticated;
