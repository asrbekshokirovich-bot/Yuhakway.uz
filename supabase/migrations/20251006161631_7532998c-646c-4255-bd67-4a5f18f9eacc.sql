-- Add application period fields to universities table
ALTER TABLE public.universities 
ADD COLUMN application_start_date date,
ADD COLUMN application_end_date date;

-- Add index for better query performance on application period
CREATE INDEX idx_universities_application_period 
ON public.universities(application_start_date, application_end_date) 
WHERE is_active = true;