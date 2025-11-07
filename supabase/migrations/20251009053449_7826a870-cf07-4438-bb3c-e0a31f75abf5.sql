-- Create storage bucket for student documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-documents',
  'student-documents',
  false,
  52428800, -- 50MB limit
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/jpg',
    'image/webp'
  ]
);

-- Allow staff to view all documents
CREATE POLICY "Staff can view all documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'student-documents' AND
  (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'counselor') OR
    has_role(auth.uid(), 'manager')
  )
);

-- Allow staff to upload documents
CREATE POLICY "Staff can upload documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'student-documents' AND
  (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'counselor') OR
    has_role(auth.uid(), 'manager')
  )
);

-- Allow staff to update documents
CREATE POLICY "Staff can update documents"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'student-documents' AND
  (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'counselor') OR
    has_role(auth.uid(), 'manager')
  )
);

-- Allow staff to delete documents
CREATE POLICY "Staff can delete documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'student-documents' AND
  (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'counselor') OR
    has_role(auth.uid(), 'manager')
  )
);

-- Allow students to view their own documents
CREATE POLICY "Students can view their own documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'student-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Add a column to track student_id in documents table if not exists
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS student_id uuid REFERENCES public.profiles(id);