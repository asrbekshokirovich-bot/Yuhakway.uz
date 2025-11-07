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

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Only admins can view access logs" ON public.profile_access_log;
DROP POLICY IF EXISTS "System can insert audit logs" ON public.profile_access_log;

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

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_profile_access_log_profile ON public.profile_access_log(accessed_profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_access_log_timestamp ON public.profile_access_log(access_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_profile_access_log_accessed_by ON public.profile_access_log(accessed_by);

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
-- Drop existing profile policies
DROP POLICY IF EXISTS "Staff can view assigned students only" ON public.profiles;
DROP POLICY IF EXISTS "Staff can view basic assigned student info" ON public.profiles;

-- Create new policy that maintains access for assigned staff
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

-- Create a view for sensitive data access with field-level restrictions
DROP VIEW IF EXISTS public.profiles_with_sensitive;

CREATE VIEW public.profiles_with_sensitive AS
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.phone,
  p.phone_secondary,
  p.role,
  p.created_at,
  p.updated_at,
  p.telegram_username,
  p.address,
  p.assigned_manager_id,
  p.office_location,
  p.lead_source,
  p.telegram_chat_id,
  p.is_lead,
  p.converted_at,
  p.plan,
  p.contract_date,
  -- Restrict most sensitive fields to admin-only
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.passport_number
    ELSE '[RESTRICTED - Admin Only]'
  END AS passport_number,
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.passport_expiry
    ELSE NULL
  END AS passport_expiry,
  CASE 
    WHEN has_role(auth.uid(), 'admin') THEN p.birth_date
    ELSE NULL
  END AS birth_date
FROM public.profiles p
WHERE 
  auth.uid() = p.id OR
  has_role(auth.uid(), 'admin') OR
  (
    (has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'manager') OR has_role(auth.uid(), 'finance_manager'))
    AND p.assigned_manager_id = auth.uid()
  );

-- Grant access to the view
GRANT SELECT ON public.profiles_with_sensitive TO authenticated;

-- Add helpful comments
COMMENT ON TABLE public.profile_access_log IS 'Audit log for tracking access to sensitive profile data. Monitors who accesses what profile information and when. Admins can review this to detect potential security breaches.';
COMMENT ON VIEW public.profiles_with_sensitive IS 'Secure view that restricts passport_number, passport_expiry, and birth_date to admin-only access. Non-admin staff can still view other profile information for their assigned students.';
COMMENT ON FUNCTION public.log_profile_access IS 'Security definer function to log profile access. Call this from application code when viewing or updating sensitive profile data.';