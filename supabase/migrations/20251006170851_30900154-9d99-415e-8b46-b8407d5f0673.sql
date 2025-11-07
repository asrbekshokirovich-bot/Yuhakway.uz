-- Promote a specific user to admin safely
-- Replace with your user id if different; using the one from recent login logs
DO $$
DECLARE
  v_user_id uuid := '6aa5bc08-ffd0-4f79-9ba0-81d4a89afe38';
BEGIN
  -- 1) Ensure profiles.role reflects admin for legacy checks
  UPDATE public.profiles
  SET role = 'admin'::app_role, updated_at = now()
  WHERE id = v_user_id;

  -- 2) Insert into user_roles if not already present
  INSERT INTO public.user_roles (user_id, role)
  SELECT v_user_id, 'admin'::app_role
  WHERE NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = v_user_id AND role = 'admin'::app_role
  );
END $$;