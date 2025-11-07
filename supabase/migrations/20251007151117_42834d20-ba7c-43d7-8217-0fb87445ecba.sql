-- Create application_milestones table to track important dates
CREATE TABLE public.application_milestones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL,
  milestone_date DATE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.application_milestones ENABLE ROW LEVEL SECURITY;

-- Students can view milestones for their own applications
CREATE POLICY "Students can view their own application milestones"
ON public.application_milestones
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.applications
    WHERE applications.id = application_milestones.application_id
    AND applications.student_id = auth.uid()
  )
);

-- Staff can view all milestones
CREATE POLICY "Staff can view all application milestones"
ON public.application_milestones
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role)
);

-- Staff can create milestones
CREATE POLICY "Staff can create application milestones"
ON public.application_milestones
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role)
);

-- Staff can update milestones
CREATE POLICY "Staff can update application milestones"
ON public.application_milestones
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role)
);

-- Staff can delete milestones
CREATE POLICY "Staff can delete application milestones"
ON public.application_milestones
FOR DELETE
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role)
);

-- Create trigger for updated_at
CREATE TRIGGER update_application_milestones_updated_at
BEFORE UPDATE ON public.application_milestones
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better query performance
CREATE INDEX idx_application_milestones_application_id ON public.application_milestones(application_id);
CREATE INDEX idx_application_milestones_date ON public.application_milestones(milestone_date);