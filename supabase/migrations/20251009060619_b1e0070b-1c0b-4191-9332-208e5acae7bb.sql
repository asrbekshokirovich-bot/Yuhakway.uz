-- Add structured admission requirement fields to universities
ALTER TABLE universities
ADD COLUMN admission_test_type text CHECK (admission_test_type IN ('ielts', 'topik', 'both', 'none')),
ADD COLUMN min_ielts_score numeric,
ADD COLUMN min_topik_score integer;