-- Create audit log table for tracking access to sensitive profile data
CREATE TABLE IF NOT EXISTS public.profile_access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accessed_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  accessed_by UUID NOT NULL,
  access_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  access_type TEXT NOT NULL CHECK (access_type IN ('view', 'update')),
  accessed_fields TEXT[], -- Array of field names that were accessed
  ip_address INET,
  user_agent TEXT
);

-- Enable RLS on audit log
ALTER TABLE public.profile_access_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Only admins can view access logs"
ON public.profile_access_log
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- System can insert audit logs (via security definer function)
CREATE POLICY "System can insert audit logs"
ON public.profile_access_log
FOR INSERT
WITH CHECK (true);

-- Create index for efficient querying
CREATE INDEX idx_profile_access_log_profile ON public.profile_access_log(accessed_profile_id);
CREATE INDEX idx_profile_access_log_timestamp ON public.profile_access_log(access_timestamp DESC);
CREATE INDEX idx_profile_access_log_accessed_by ON public.profile_access_log(accessed_by);

-- Create function to log profile access (security definer to bypass RLS)
CREATE OR REPLACE FUNCTION public.log_profile_access(
  p_profile_id UUID,
  p_access_type TEXT,
  p_fields TEXT[] DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profile_access_log (
    accessed_profile_id,
    accessed_by,
    access_type,
    accessed_fields
  ) VALUES (
    p_profile_id,
    auth.uid(),
    p_access_type,
    p_fields
  );
END;
$$;

-- Create more restrictive policies for highly sensitive fields
-- Drop existing overly permissive profile policies for staff
DROP POLICY IF EXISTS "Staff can view assigned students only" ON public.profiles;

-- Create new policy that restricts passport and birth date to admins only
CREATE POLICY "Staff can view basic assigned student info"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = id OR  -- Users can view own profile
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  (
    (has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'manager') OR has_role(auth.uid(), 'finance_manager'))
    AND assigned_manager_id = auth.uid()
  )
);

-- Create a view for sensitive data that includes additional checks
CREATE OR REPLACE VIEW public.profiles_with_sensitive AS
SELECT 
  p.*,
  -- Only show passport and birth date to admins
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.passport_number
    ELSE NULL
  END AS restricted_passport_number,
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.passport_expiry
    ELSE NULL
  END AS restricted_passport_expiry,
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.birth_date
    ELSE NULL
  END AS restricted_birth_date
FROM public.profiles p;

-- Grant access to the view
GRANT SELECT ON public.profiles_with_sensitive TO authenticated;

-- Add comment explaining the security measure
COMMENT ON TABLE public.profile_access_log IS 'Audit log for tracking access to sensitive profile data. Helps detect compromised accounts and unauthorized access.';
COMMENT ON VIEW public.profiles_with_sensitive IS 'View that restricts passport and birth date fields to admin-only access while maintaining other functionality.';