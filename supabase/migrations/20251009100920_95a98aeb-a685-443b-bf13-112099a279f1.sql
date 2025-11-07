-- Fix remaining critical security issues - prevent public access

-- 1. Fix profiles table - add explicit policy to deny public access
-- First, ensure anon role cannot access profiles table
CREATE POLICY "Deny public access to profiles"
ON public.profiles
FOR SELECT
TO anon
USING (false);

-- 2. Fix profiles_with_sensitive view - ensure only authenticated users with proper roles can access
-- The view already uses security_invoker, but we need to ensure the underlying policies are strict
-- Add policy to explicitly deny anon access to sensitive data
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

-- 3. Fix payments table - add explicit deny policy for public/anon access
CREATE POLICY "Deny public access to payments"
ON public.payments
FOR SELECT
TO anon
USING (false);

-- Also ensure payments table forces RLS
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;

-- 4. Additional security: ensure all sensitive tables force RLS
ALTER TABLE public.student_details FORCE ROW LEVEL SECURITY;
ALTER TABLE public.documents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.internal_notes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.call_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.communications FORCE ROW LEVEL SECURITY;

-- 5. Add explicit anon denial policies for other sensitive tables
CREATE POLICY "Deny public access to student details"
ON public.student_details
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to documents"
ON public.documents
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to internal notes"
ON public.internal_notes
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to call records"
ON public.call_records
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to communications"
ON public.communications
FOR ALL
TO anon
USING (false);

-- 6. Lock down access logs from public
CREATE POLICY "Deny public access to profile access log"
ON public.profile_access_log
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to sensitive access log"
ON public.sensitive_access_log
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to document access log"
ON public.document_access_log
FOR ALL
TO anon
USING (false);

CREATE POLICY "Deny public access to recording access log"
ON public.recording_access_log
FOR ALL
TO anon
USING (false);