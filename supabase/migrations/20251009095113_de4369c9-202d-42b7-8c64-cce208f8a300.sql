-- Fix security issues: Implement stricter RLS policies based on assignment relationships

-- 1. Drop existing overly permissive policies and create stricter ones for profiles
DROP POLICY IF EXISTS "Counselors and admins can view all profiles" ON public.profiles;

CREATE POLICY "Staff can view assigned students only"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = id OR  -- Users can view own profile
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  (has_role(auth.uid(), 'counselor') AND assigned_manager_id = auth.uid()) OR  -- Counselors only assigned students
  (has_role(auth.uid(), 'manager') AND assigned_manager_id = auth.uid()) OR  -- Managers only assigned students
  (has_role(auth.uid(), 'finance_manager') AND assigned_manager_id = auth.uid())  -- Finance managers only assigned students
);

-- 2. Fix student_details to only show assigned students
DROP POLICY IF EXISTS "Staff can view all student details" ON public.student_details;

CREATE POLICY "Staff can view assigned student details only"
ON public.student_details
FOR SELECT
USING (
  auth.uid() = student_id OR  -- Students can view own details
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = student_details.student_id
    AND profiles.assigned_manager_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Staff can update all student details" ON public.student_details;

CREATE POLICY "Staff can update assigned student details only"
ON public.student_details
FOR UPDATE
USING (
  auth.uid() = student_id OR  -- Students can update own details
  has_role(auth.uid(), 'admin') OR  -- Admins can update all
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = student_details.student_id
    AND profiles.assigned_manager_id = auth.uid()
  )
);

-- 3. Fix call_records to only show records user is involved in
DROP POLICY IF EXISTS "Staff can view call records" ON public.call_records;

CREATE POLICY "Staff can view their own call records"
ON public.call_records
FOR SELECT
USING (
  staff_id = auth.uid() OR  -- Staff can view calls they made
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  (student_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = call_records.student_id
    AND profiles.assigned_manager_id = auth.uid()
  ))  -- Can view calls for assigned students
);

-- 4. Fix payments to restrict to finance managers and assigned counselors
DROP POLICY IF EXISTS "Staff can view all payments" ON public.payments;

CREATE POLICY "Restricted payment viewing"
ON public.payments
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  has_role(auth.uid(), 'finance_manager') OR  -- Finance managers can view all
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = payments.student_id
    AND profiles.assigned_manager_id = auth.uid()
  )  -- Assigned counselors can view
);

-- 5. Fix documents to only show assigned students' documents
DROP POLICY IF EXISTS "Counselors and admins can view all documents" ON public.documents;

CREATE POLICY "Staff can view assigned students' documents"
ON public.documents
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM applications
    WHERE applications.id = documents.application_id
    AND (
      applications.student_id = auth.uid() OR  -- Students can view own
      applications.counselor_id = auth.uid() OR  -- Assigned counselor can view
      has_role(auth.uid(), 'admin')  -- Admins can view all
    )
  )
);

-- 6. Fix internal_notes to only show notes for assigned students
DROP POLICY IF EXISTS "Staff can view internal notes" ON public.internal_notes;

CREATE POLICY "Staff can view notes for assigned students only"
ON public.internal_notes
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  author_id = auth.uid() OR  -- Can view own notes
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = internal_notes.student_id
    AND profiles.assigned_manager_id = auth.uid()
  )  -- Can view notes for assigned students
);

-- 7. Fix applications to only show assigned applications
DROP POLICY IF EXISTS "Counselors and admins can view all applications" ON public.applications;

CREATE POLICY "Staff can view assigned applications only"
ON public.applications
FOR SELECT
USING (
  auth.uid() = student_id OR  -- Students can view own
  counselor_id = auth.uid() OR  -- Assigned counselor can view
  has_role(auth.uid(), 'admin') OR  -- Admins can view all
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = applications.student_id
    AND profiles.assigned_manager_id = auth.uid()
  )  -- Assigned manager can view
);

-- 8. Add RLS to branches table
DROP POLICY IF EXISTS "Staff can view branches" ON public.branches;

CREATE POLICY "Staff can view branches"
ON public.branches
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'counselor') OR
  has_role(auth.uid(), 'finance_manager') OR
  has_role(auth.uid(), 'manager')
);

-- 9. Secure telegram_accounts table (already has admin-only policies, but reinforce)
DROP POLICY IF EXISTS "Admins can manage telegram accounts" ON public.telegram_accounts;

CREATE POLICY "Only super admins can manage telegram accounts"
ON public.telegram_accounts
FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- 10. Fix communications to only show assigned communications
DROP POLICY IF EXISTS "Users can view communications for their applications" ON public.communications;

CREATE POLICY "Users can view their assigned communications only"
ON public.communications
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM applications
    WHERE applications.id = communications.application_id
    AND (
      applications.student_id = auth.uid() OR  -- Student can view own
      applications.counselor_id = auth.uid() OR  -- Assigned counselor can view
      has_role(auth.uid(), 'admin')  -- Admins can view all
    )
  ) OR
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.telegram_chat_id = communications.platform_chat_id
    AND (
      profiles.id = auth.uid() OR  -- User's own messages
      profiles.assigned_manager_id = auth.uid() OR  -- Assigned manager
      has_role(auth.uid(), 'admin')  -- Admins
    )
  )
);

-- 11. Fix function search paths
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Recreate triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
BEFORE UPDATE ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reminders_updated_at
BEFORE UPDATE ON public.reminders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_student_details_updated_at
BEFORE UPDATE ON public.student_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_internal_notes_updated_at
BEFORE UPDATE ON public.internal_notes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_application_milestones_updated_at
BEFORE UPDATE ON public.application_milestones
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_document_deliveries_updated_at
BEFORE UPDATE ON public.document_deliveries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_items_updated_at
BEFORE UPDATE ON public.delivery_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_telegram_accounts_updated_at
BEFORE UPDATE ON public.telegram_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_showcase_videos_updated_at
BEFORE UPDATE ON public.showcase_videos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();