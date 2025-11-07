-- Add specific application process dates to universities table
ALTER TABLE universities 
ADD COLUMN online_application_start_date date,
ADD COLUMN online_application_end_date date,
ADD COLUMN offline_application_start_date date,
ADD COLUMN offline_application_end_date date,
ADD COLUMN interview_date date,
ADD COLUMN results_announcement_date date,
ADD COLUMN tuition_payment_deadline date,
ADD COLUMN admission_letter_date date,
ADD COLUMN application_form_pdf_url text;

-- Create university_programs table for faculty-specific tuition
CREATE TABLE university_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
  program_name_en text NOT NULL,
  program_name_ko text,
  program_name_ru text,
  program_name_uz text,
  faculty text NOT NULL,
  tuition_fee numeric NOT NULL,
  duration_years integer,
  description_en text,
  description_ko text,
  description_ru text,
  description_uz text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create university_scholarships table for IELTS/TOPIK score-based scholarships
CREATE TABLE university_scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
  scholarship_name_en text NOT NULL,
  scholarship_name_ko text,
  scholarship_name_ru text,
  scholarship_name_uz text,
  test_type text NOT NULL CHECK (test_type IN ('ielts', 'topik', 'both')),
  min_ielts_score numeric,
  min_topik_score integer,
  scholarship_percentage integer NOT NULL CHECK (scholarship_percentage > 0 AND scholarship_percentage <= 100),
  description_en text,
  description_ko text,
  description_ru text,
  description_uz text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE university_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE university_scholarships ENABLE ROW LEVEL SECURITY;

-- RLS Policies for university_programs
CREATE POLICY "Active programs are viewable by everyone"
ON university_programs FOR SELECT
USING (
  is_active = true AND
  EXISTS (
    SELECT 1 FROM universities 
    WHERE universities.id = university_programs.university_id 
    AND universities.is_active = true
  )
);

CREATE POLICY "Admins can manage programs"
ON university_programs FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for university_scholarships
CREATE POLICY "Active scholarships are viewable by everyone"
ON university_scholarships FOR SELECT
USING (
  is_active = true AND
  EXISTS (
    SELECT 1 FROM universities 
    WHERE universities.id = university_scholarships.university_id 
    AND universities.is_active = true
  )
);

CREATE POLICY "Admins can manage scholarships"
ON university_scholarships FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- Add indexes
CREATE INDEX idx_university_programs_university_id ON university_programs(university_id);
CREATE INDEX idx_university_scholarships_university_id ON university_scholarships(university_id);
CREATE INDEX idx_university_scholarships_test_type ON university_scholarships(test_type);

-- Add update triggers
CREATE TRIGGER update_university_programs_updated_at
BEFORE UPDATE ON university_programs
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_university_scholarships_updated_at
BEFORE UPDATE ON university_scholarships
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();