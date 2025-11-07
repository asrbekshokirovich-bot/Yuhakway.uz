-- Create call sessions table to track video/voice calls
CREATE TABLE IF NOT EXISTS public.call_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT UNIQUE NOT NULL,
  caller_id UUID REFERENCES auth.users(id) NOT NULL,
  callee_id UUID REFERENCES auth.users(id),
  callee_chat_id TEXT,
  call_type TEXT NOT NULL CHECK (call_type IN ('video', 'audio')),
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'ongoing', 'ended', 'missed', 'rejected')),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  duration INTEGER,
  recording_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for call sessions
CREATE POLICY "Staff can create call sessions"
  ON public.call_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = caller_id AND 
    (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'manager'))
  );

CREATE POLICY "Participants can view their call sessions"
  ON public.call_sessions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = caller_id OR 
    auth.uid() = callee_id OR
    has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Staff can update call sessions"
  ON public.call_sessions
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = caller_id OR 
    auth.uid() = callee_id OR
    has_role(auth.uid(), 'admin')
  );

-- Create storage bucket for call recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('call-recordings', 'call-recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for call recordings
CREATE POLICY "Staff can upload call recordings"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'call-recordings' AND
    (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'manager'))
  );

CREATE POLICY "Staff can view their call recordings"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'call-recordings' AND
    (
      (storage.foldername(name))[1] = auth.uid()::text OR
      has_role(auth.uid(), 'admin')
    )
  );

-- Function to update call duration when ended
CREATE OR REPLACE FUNCTION public.update_call_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'ended' AND NEW.ended_at IS NOT NULL THEN
    NEW.duration = EXTRACT(EPOCH FROM (NEW.ended_at - NEW.started_at))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_call_duration_trigger
BEFORE UPDATE ON public.call_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_call_duration();

-- Update updated_at timestamp
CREATE TRIGGER update_call_sessions_updated_at
BEFORE UPDATE ON public.call_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();