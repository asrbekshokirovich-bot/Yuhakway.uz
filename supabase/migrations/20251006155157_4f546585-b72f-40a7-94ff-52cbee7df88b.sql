-- Add finance_manager to app_role enum
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'finance_manager';

-- Create user_roles table for secure role management
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Migrate existing roles from profiles to user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT id, role FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- Update RLS policies to use has_role function
DROP POLICY IF EXISTS "Counselors and admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Counselors and admins can view all applications" ON public.applications;
DROP POLICY IF EXISTS "Counselors and admins can update applications" ON public.applications;
DROP POLICY IF EXISTS "Counselors and admins can view all documents" ON public.documents;
DROP POLICY IF EXISTS "Counselors and admins can update documents" ON public.documents;

CREATE POLICY "Counselors and admins can view all profiles"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id OR 
  public.has_role(auth.uid(), 'counselor') OR 
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Counselors and admins can view all applications"
ON public.applications FOR SELECT
USING (
  auth.uid() = student_id OR 
  public.has_role(auth.uid(), 'counselor') OR 
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Counselors and admins can update applications"
ON public.applications FOR UPDATE
USING (
  public.has_role(auth.uid(), 'counselor') OR 
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Counselors and admins can view all documents"
ON public.documents FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM applications 
    WHERE applications.id = documents.application_id 
    AND applications.student_id = auth.uid()
  ) OR 
  public.has_role(auth.uid(), 'counselor') OR 
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Counselors and admins can update documents"
ON public.documents FOR UPDATE
USING (
  public.has_role(auth.uid(), 'counselor') OR 
  public.has_role(auth.uid(), 'admin')
);

-- User roles policies
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create universities table with multilingual support
CREATE TABLE IF NOT EXISTS public.universities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL,
  name_uz TEXT,
  name_ru TEXT,
  name_ko TEXT,
  description_en TEXT,
  description_uz TEXT,
  description_ru TEXT,
  description_ko TEXT,
  city TEXT,
  ranking INTEGER,
  logo_url TEXT,
  website_url TEXT,
  tuition_min DECIMAL,
  tuition_max DECIMAL,
  admission_requirements_en TEXT,
  admission_requirements_uz TEXT,
  admission_requirements_ru TEXT,
  admission_requirements_ko TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;

-- Universities are viewable by everyone
CREATE POLICY "Universities are viewable by everyone"
ON public.universities FOR SELECT
USING (is_active = true);

-- Only admins can manage universities
CREATE POLICY "Admins can manage universities"
ON public.universities FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger for universities updated_at
CREATE TRIGGER update_universities_updated_at
BEFORE UPDATE ON public.universities
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create media/videos table for success stories
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('feedback', 'results', 'conference')),
  title_en TEXT NOT NULL,
  title_uz TEXT,
  title_ru TEXT,
  title_ko TEXT,
  description_en TEXT,
  description_uz TEXT,
  description_ru TEXT,
  description_ko TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

-- Media is viewable by everyone
CREATE POLICY "Active media is viewable by everyone"
ON public.media FOR SELECT
USING (is_active = true);

-- Only admins can manage media
CREATE POLICY "Admins can manage media"
ON public.media FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger for media updated_at
CREATE TRIGGER update_media_updated_at
BEFORE UPDATE ON public.media
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create branches table for finance tracking
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- Only staff can view branches
CREATE POLICY "Staff can view branches"
ON public.branches FOR SELECT
USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'counselor') OR
  public.has_role(auth.uid(), 'finance_manager')
);

-- Create finance transactions table
CREATE TABLE IF NOT EXISTS public.finance_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount DECIMAL NOT NULL,
  description TEXT,
  student_id UUID REFERENCES public.profiles(id),
  created_by UUID REFERENCES public.profiles(id) NOT NULL,
  transaction_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;

-- Only admins and finance managers can view finance
CREATE POLICY "Admins and finance managers can view transactions"
ON public.finance_transactions FOR SELECT
USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'finance_manager')
);

-- Only admins and finance managers can manage transactions
CREATE POLICY "Admins and finance managers can manage transactions"
ON public.finance_transactions FOR ALL
USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'finance_manager')
);

-- Insert default branches
INSERT INTO public.branches (name, city, phone) VALUES
('Tashkent Office 1', 'Tashkent', '+998901234567'),
('Tashkent Office 2', 'Tashkent', '+998901234568'),
('Fergana Office', 'Fergana', '+998901234569')
ON CONFLICT DO NOTHING;