-- Add university_id to applications table
ALTER TABLE applications ADD COLUMN IF NOT EXISTS university_id uuid REFERENCES universities(id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_applications_university_id ON applications(university_id);

-- Create university_milestones table for deadlines that apply to all students
CREATE TABLE IF NOT EXISTS university_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  milestone_type text NOT NULL, -- 'application_deadline', 'tuition_payment', 'document_submission', 'enrollment', 'other'
  milestone_date date NOT NULL,
  is_mandatory boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE university_milestones ENABLE ROW LEVEL SECURITY;

-- RLS Policies for university_milestones
CREATE POLICY "Staff can manage university milestones"
ON university_milestones
FOR ALL
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Students can view milestones for their universities"
ON university_milestones
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM applications
    WHERE applications.university_id = university_milestones.university_id
    AND applications.student_id = auth.uid()
  )
);

-- Create trigger for updated_at
CREATE TRIGGER update_university_milestones_updated_at
BEFORE UPDATE ON university_milestones
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Add indexes
CREATE INDEX idx_university_milestones_university_id ON university_milestones(university_id);
CREATE INDEX idx_university_milestones_date ON university_milestones(milestone_date);