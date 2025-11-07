-- Migration 2: Expand profiles table and create new tables

-- Expand profiles table with additional fields
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS birth_date date,
ADD COLUMN IF NOT EXISTS passport_number text,
ADD COLUMN IF NOT EXISTS passport_expiry date,
ADD COLUMN IF NOT EXISTS telegram_username text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS phone_secondary text,
ADD COLUMN IF NOT EXISTS assigned_manager_id uuid REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS office_location text;

-- Create student_details table for extended student information
CREATE TABLE IF NOT EXISTS public.student_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  target_country text,
  education_level text,
  preferred_programs text[],
  english_proficiency text,
  korean_proficiency text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relation text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.student_details ENABLE ROW LEVEL SECURITY;

-- RLS policies for student_details
CREATE POLICY "Students can view their own details"
ON public.student_details FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Students can update their own details"
ON public.student_details FOR UPDATE
USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own details"
ON public.student_details FOR INSERT
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Staff can view all student details"
ON public.student_details FOR SELECT
USING (
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Staff can update all student details"
ON public.student_details FOR UPDATE
USING (
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

-- Create internal_notes table for staff comments
CREATE TABLE IF NOT EXISTS public.internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES public.profiles(id) NOT NULL,
  note_type text DEFAULT 'general',
  content text NOT NULL,
  is_important boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.internal_notes ENABLE ROW LEVEL SECURITY;

-- RLS policies for internal_notes
CREATE POLICY "Staff can view internal notes"
ON public.internal_notes FOR SELECT
USING (
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Staff can create internal notes"
ON public.internal_notes FOR INSERT
WITH CHECK (
  auth.uid() = author_id AND (
    has_role(auth.uid(), 'super_admin'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'counselor'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role)
  )
);

CREATE POLICY "Staff can update their own notes"
ON public.internal_notes FOR UPDATE
USING (auth.uid() = author_id);

CREATE POLICY "Staff can delete their own notes"
ON public.internal_notes FOR DELETE
USING (auth.uid() = author_id);

-- Create call_records table for future call integration
CREATE TABLE IF NOT EXISTS public.call_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES public.profiles(id) NOT NULL,
  phone_number text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  duration integer,
  recording_url text,
  notes text,
  call_status text DEFAULT 'completed',
  office_location text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.call_records ENABLE ROW LEVEL SECURITY;

-- RLS policies for call_records
CREATE POLICY "Staff can view call records"
ON public.call_records FOR SELECT
USING (
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'counselor'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Staff can create call records"
ON public.call_records FOR INSERT
WITH CHECK (
  auth.uid() = staff_id AND (
    has_role(auth.uid(), 'super_admin'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'counselor'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role)
  )
);

-- Create reminders table for tasks and follow-ups
CREATE TABLE IF NOT EXISTS public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.profiles(id) NOT NULL,
  created_by uuid REFERENCES public.profiles(id) NOT NULL,
  title text NOT NULL,
  description text,
  due_date timestamp with time zone NOT NULL,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- RLS policies for reminders
CREATE POLICY "Staff can view reminders assigned to them"
ON public.reminders FOR SELECT
USING (
  auth.uid() = assigned_to OR
  auth.uid() = created_by OR
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Staff can create reminders"
ON public.reminders FOR INSERT
WITH CHECK (
  auth.uid() = created_by AND (
    has_role(auth.uid(), 'super_admin'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'counselor'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role)
  )
);

CREATE POLICY "Staff can update reminders"
ON public.reminders FOR UPDATE
USING (
  auth.uid() = assigned_to OR
  auth.uid() = created_by OR
  has_role(auth.uid(), 'super_admin'::app_role) OR
  has_role(auth.uid(), 'admin'::app_role)
);

-- Create triggers for updated_at columns
CREATE TRIGGER update_student_details_updated_at
BEFORE UPDATE ON public.student_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_internal_notes_updated_at
BEFORE UPDATE ON public.internal_notes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reminders_updated_at
BEFORE UPDATE ON public.reminders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_student_details_student_id ON public.student_details(student_id);
CREATE INDEX IF NOT EXISTS idx_internal_notes_student_id ON public.internal_notes(student_id);
CREATE INDEX IF NOT EXISTS idx_call_records_student_id ON public.call_records(student_id);
CREATE INDEX IF NOT EXISTS idx_reminders_assigned_to ON public.reminders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_reminders_due_date ON public.reminders(due_date);
CREATE INDEX IF NOT EXISTS idx_profiles_assigned_manager ON public.profiles(assigned_manager_id);