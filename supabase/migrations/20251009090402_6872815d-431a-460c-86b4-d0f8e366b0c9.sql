-- Create showcase_videos table
CREATE TABLE public.showcase_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_uz TEXT,
  title_ru TEXT,
  title_ko TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  category TEXT NOT NULL,
  view_count TEXT DEFAULT '0',
  duration TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.showcase_videos ENABLE ROW LEVEL SECURITY;

-- Active videos are viewable by everyone
CREATE POLICY "Active videos are viewable by everyone"
  ON public.showcase_videos
  FOR SELECT
  USING (is_active = true);

-- Staff can view all videos
CREATE POLICY "Staff can view all videos"
  ON public.showcase_videos
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'counselor'::app_role) OR 
    has_role(auth.uid(), 'manager'::app_role)
  );

-- Staff can create videos
CREATE POLICY "Staff can create videos"
  ON public.showcase_videos
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      has_role(auth.uid(), 'counselor'::app_role) OR 
      has_role(auth.uid(), 'manager'::app_role)
    )
  );

-- Staff can update videos
CREATE POLICY "Staff can update videos"
  ON public.showcase_videos
  FOR UPDATE
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'counselor'::app_role) OR 
    has_role(auth.uid(), 'manager'::app_role)
  );

-- Staff can delete videos
CREATE POLICY "Staff can delete videos"
  ON public.showcase_videos
  FOR DELETE
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'counselor'::app_role)
  );

-- Create updated_at trigger
CREATE TRIGGER update_showcase_videos_updated_at
  BEFORE UPDATE ON public.showcase_videos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for video thumbnails
INSERT INTO storage.buckets (id, name, public)
VALUES ('video-thumbnails', 'video-thumbnails', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for thumbnails
CREATE POLICY "Anyone can view video thumbnails"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'video-thumbnails');

CREATE POLICY "Staff can upload video thumbnails"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'video-thumbnails' AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      has_role(auth.uid(), 'counselor'::app_role) OR 
      has_role(auth.uid(), 'manager'::app_role)
    )
  );

CREATE POLICY "Staff can update video thumbnails"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'video-thumbnails' AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      has_role(auth.uid(), 'counselor'::app_role) OR 
      has_role(auth.uid(), 'manager'::app_role)
    )
  );

CREATE POLICY "Staff can delete video thumbnails"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'video-thumbnails' AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      has_role(auth.uid(), 'counselor'::app_role)
    )
  );