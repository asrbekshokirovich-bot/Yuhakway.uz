-- Create enum for delivery status
CREATE TYPE delivery_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');

-- Create enum for delivery item status
CREATE TYPE delivery_item_status AS ENUM ('pending', 'sent', 'missing');

-- Create document deliveries table
CREATE TABLE public.document_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE NOT NULL,
  created_by UUID NOT NULL,
  delivery_date DATE,
  status delivery_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create delivery items table
CREATE TABLE public.delivery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id UUID REFERENCES public.document_deliveries(id) ON DELETE CASCADE NOT NULL,
  student_id UUID NOT NULL,
  document_type TEXT NOT NULL,
  status delivery_item_status NOT NULL DEFAULT 'pending',
  missing_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.document_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for document_deliveries
CREATE POLICY "Staff can view all deliveries"
ON public.document_deliveries
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Staff can create deliveries"
ON public.document_deliveries
FOR INSERT
WITH CHECK (
  auth.uid() = created_by AND (
    has_role(auth.uid(), 'admin') OR 
    has_role(auth.uid(), 'counselor') OR 
    has_role(auth.uid(), 'manager')
  )
);

CREATE POLICY "Staff can update deliveries"
ON public.document_deliveries
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Staff can delete deliveries"
ON public.document_deliveries
FOR DELETE
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor')
);

-- RLS Policies for delivery_items
CREATE POLICY "Staff can view all delivery items"
ON public.delivery_items
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Staff can create delivery items"
ON public.delivery_items
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Staff can update delivery items"
ON public.delivery_items
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'manager')
);

CREATE POLICY "Staff can delete delivery items"
ON public.delivery_items
FOR DELETE
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor')
);

-- Add trigger for updated_at
CREATE TRIGGER update_document_deliveries_updated_at
BEFORE UPDATE ON public.document_deliveries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_items_updated_at
BEFORE UPDATE ON public.delivery_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();