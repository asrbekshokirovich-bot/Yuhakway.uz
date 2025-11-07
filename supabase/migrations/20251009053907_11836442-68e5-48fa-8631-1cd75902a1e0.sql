-- Create comments table for discussions on various entities
CREATE TABLE public.comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL, -- 'student', 'task', 'application', etc.
  entity_id UUID NOT NULL,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE, -- For threaded replies
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create mentions table to track @mentions in comments
CREATE TABLE public.mentions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comment_id UUID NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on comments table
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- Enable RLS on mentions table
ALTER TABLE public.mentions ENABLE ROW LEVEL SECURITY;

-- Staff can view all comments
CREATE POLICY "Staff can view all comments"
ON public.comments FOR SELECT
USING (
  has_role(auth.uid(), 'super_admin') OR
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'counselor') OR
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
);

-- Staff can create comments
CREATE POLICY "Staff can create comments"
ON public.comments FOR INSERT
WITH CHECK (
  auth.uid() = author_id AND (
    has_role(auth.uid(), 'super_admin') OR
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'counselor') OR
    has_role(auth.uid(), 'manager') OR
    has_role(auth.uid(), 'finance_manager')
  )
);

-- Users can update their own comments
CREATE POLICY "Users can update their own comments"
ON public.comments FOR UPDATE
USING (auth.uid() = author_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete their own comments"
ON public.comments FOR DELETE
USING (auth.uid() = author_id);

-- Users can view mentions where they are mentioned
CREATE POLICY "Users can view their mentions"
ON public.mentions FOR SELECT
USING (
  auth.uid() = mentioned_user_id OR
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'super_admin')
);

-- Staff can create mentions
CREATE POLICY "Staff can create mentions"
ON public.mentions FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'super_admin') OR
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'counselor') OR
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'finance_manager')
);

-- Users can update their own mention read status
CREATE POLICY "Users can update their mention read status"
ON public.mentions FOR UPDATE
USING (auth.uid() = mentioned_user_id);

-- Create index for performance
CREATE INDEX idx_comments_entity ON public.comments(entity_type, entity_id);
CREATE INDEX idx_comments_author ON public.comments(author_id);
CREATE INDEX idx_mentions_user ON public.mentions(mentioned_user_id);
CREATE INDEX idx_mentions_comment ON public.mentions(comment_id);

-- Create trigger for updated_at on comments
CREATE TRIGGER update_comments_updated_at
BEFORE UPDATE ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();