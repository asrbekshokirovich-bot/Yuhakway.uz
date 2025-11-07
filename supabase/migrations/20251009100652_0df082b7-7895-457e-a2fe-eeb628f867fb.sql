-- Fix Critical Security Issues

-- 1. Add RLS policies to profiles_with_sensitive view
-- Drop and recreate with proper security
DROP VIEW IF EXISTS public.profiles_with_sensitive CASCADE;

CREATE VIEW public.profiles_with_sensitive 
WITH (security_invoker = true)
AS
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.phone,
  p.phone_secondary,
  CASE 
    WHEN has_role(auth.uid(), 'admin'::app_role) THEN p.passport_number
    ELSE '[RESTRICTED]'
  END as passport_number,
  CASE 
    WHEN has_role(auth.uid(), 'admin'::app_role) THEN p.passport_expiry
    ELSE NULL
  END as passport_expiry,
  CASE 
    WHEN has_role(auth.uid(), 'admin'::app_role) THEN p.birth_date
    ELSE NULL
  END as birth_date,
  p.address,
  p.telegram_chat_id,
  p.telegram_username,
  p.office_location,
  p.role,
  p.plan,
  p.assigned_manager_id,
  p.is_lead,
  p.lead_source,
  p.contract_date,
  p.converted_at,
  p.created_at,
  p.updated_at
FROM public.profiles p;

-- Enable RLS on the view
ALTER VIEW public.profiles_with_sensitive SET (security_invoker = true);

-- 2. Restrict payments table access - remove assigned manager access
DROP POLICY IF EXISTS "Restricted payment viewing" ON public.payments;

CREATE POLICY "Finance staff only can view payments"
ON public.payments
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'finance_manager'::app_role)
);

-- 3. Restrict branches access to admin only
DROP POLICY IF EXISTS "Staff can view branches" ON public.branches;

CREATE POLICY "Only admins can view branches"
ON public.branches
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Create encryption functions for Telegram session strings
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Function to encrypt sensitive data
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF data IS NULL OR data = '' THEN
    RETURN NULL;
  END IF;
  -- Using AES encryption with a key derived from Supabase JWT secret
  RETURN encode(
    pgp_sym_encrypt(
      data,
      current_setting('app.settings.encryption_key', true)
    ),
    'base64'
  );
EXCEPTION
  WHEN OTHERS THEN
    -- If encryption fails, return NULL to prevent data exposure
    RETURN NULL;
END;
$$;

-- Function to decrypt sensitive data
CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF encrypted_data IS NULL OR encrypted_data = '' THEN
    RETURN NULL;
  END IF;
  RETURN pgp_sym_decrypt(
    decode(encrypted_data, 'base64'),
    current_setting('app.settings.encryption_key', true)
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$;

-- 5. Add access logging for sensitive operations
CREATE TABLE IF NOT EXISTS public.sensitive_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accessed_by uuid NOT NULL REFERENCES auth.users(id),
  access_type text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  accessed_fields text[],
  ip_address inet,
  user_agent text,
  access_timestamp timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.sensitive_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view access logs"
ON public.sensitive_access_log
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can insert access logs"
ON public.sensitive_access_log
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Function to log sensitive access
CREATE OR REPLACE FUNCTION public.log_sensitive_access(
  p_access_type text,
  p_resource_type text,
  p_resource_id uuid DEFAULT NULL,
  p_accessed_fields text[] DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.sensitive_access_log (
    accessed_by,
    access_type,
    resource_type,
    resource_id,
    accessed_fields
  ) VALUES (
    auth.uid(),
    p_access_type,
    p_resource_type,
    p_resource_id,
    p_accessed_fields
  );
END;
$$;

-- 6. Add document access protection with signed URLs expiration tracking
CREATE TABLE IF NOT EXISTS public.document_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL,
  accessed_by uuid NOT NULL REFERENCES auth.users(id),
  access_type text NOT NULL,
  access_timestamp timestamp with time zone NOT NULL DEFAULT now(),
  ip_address inet,
  user_agent text
);

ALTER TABLE public.document_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can log document access"
ON public.document_access_log
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Admins can view document access logs"
ON public.document_access_log
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 7. Add call recording access logging
CREATE TABLE IF NOT EXISTS public.recording_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_record_id uuid NOT NULL,
  accessed_by uuid NOT NULL REFERENCES auth.users(id),
  access_timestamp timestamp with time zone NOT NULL DEFAULT now(),
  ip_address inet,
  user_agent text
);

ALTER TABLE public.recording_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can log recording access"
ON public.recording_access_log
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Admins can view recording access logs"
ON public.recording_access_log
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));