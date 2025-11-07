-- Create student_status_tracking table with comprehensive status fields
CREATE TABLE public.student_status_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- Document readiness statuses
  apostille_ready BOOLEAN DEFAULT false,
  documents_collected BOOLEAN DEFAULT false,
  documents_translated BOOLEAN DEFAULT false,
  
  -- Payment statuses
  initial_payment_paid BOOLEAN DEFAULT false,
  tuition_paid BOOLEAN DEFAULT false,
  full_payment_completed BOOLEAN DEFAULT false,
  
  -- Application statuses
  application_submitted BOOLEAN DEFAULT false,
  admission_letter_received BOOLEAN DEFAULT false,
  visa_documents_ready BOOLEAN DEFAULT false,
  visa_applied BOOLEAN DEFAULT false,
  
  -- Timestamps for each status
  apostille_ready_at TIMESTAMP WITH TIME ZONE,
  documents_collected_at TIMESTAMP WITH TIME ZONE,
  documents_translated_at TIMESTAMP WITH TIME ZONE,
  initial_payment_paid_at TIMESTAMP WITH TIME ZONE,
  tuition_paid_at TIMESTAMP WITH TIME ZONE,
  full_payment_completed_at TIMESTAMP WITH TIME ZONE,
  application_submitted_at TIMESTAMP WITH TIME ZONE,
  admission_letter_received_at TIMESTAMP WITH TIME ZONE,
  visa_documents_ready_at TIMESTAMP WITH TIME ZONE,
  visa_applied_at TIMESTAMP WITH TIME ZONE,
  
  -- Tracking metadata
  last_updated_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  UNIQUE(student_id)
);

-- Enable RLS
ALTER TABLE public.student_status_tracking ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Staff can view status tracking"
ON public.student_status_tracking FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
);

CREATE POLICY "Staff can update status tracking"
ON public.student_status_tracking FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
)
WITH CHECK (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
);

CREATE POLICY "Staff can insert status tracking"
ON public.student_status_tracking FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
);

-- Trigger to update updated_at
CREATE TRIGGER update_student_status_tracking_updated_at
BEFORE UPDATE ON public.student_status_tracking
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime for collaborative updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_status_tracking;