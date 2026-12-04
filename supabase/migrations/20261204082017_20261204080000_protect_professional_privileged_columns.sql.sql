/*
# Protect privileged professional columns

## Problem
`professionals_insert_own` and `professionals_update_own` let a user write any
column of their own row, including `is_admin`, `is_active` and `removed_at`.
Any professional could make themselves an admin.

## Fix
A trigger rejects changes to these columns when the statement runs directly as
a client role (`authenticated`/`anon`). SECURITY DEFINER functions such as
`set_professional_active` and `permanently_remove_professional` run as their
owner and service-role edge functions run as `service_role`, so they are
unaffected.
*/

CREATE OR REPLACE FUNCTION public.protect_professional_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_admin := false;
    NEW.is_active := true;
    NEW.removed_at := NULL;
  ELSIF NEW.is_admin IS DISTINCT FROM OLD.is_admin
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.removed_at IS DISTINCT FROM OLD.removed_at THEN
    RAISE EXCEPTION 'Not authorized to change admin or account status fields';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_professional_privileged_columns ON professionals;
CREATE TRIGGER protect_professional_privileged_columns
BEFORE INSERT OR UPDATE ON professionals
FOR EACH ROW EXECUTE FUNCTION public.protect_professional_privileged_columns();
