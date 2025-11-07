-- Create payment plan enum
CREATE TYPE public.payment_plan AS ENUM ('comfort', 'special', 'vip');

-- Create payment type enum
CREATE TYPE public.payment_type AS ENUM ('initial', 'post_acceptance', 'refund');

-- Create payment status enum
CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'overdue', 'refunded');

-- Add plan column to profiles
ALTER TABLE public.profiles
ADD COLUMN plan public.payment_plan;

-- Create payments table
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_type public.payment_type NOT NULL,
  payment_method TEXT,
  cheque_url TEXT,
  payment_date TIMESTAMP WITH TIME ZONE,
  due_date DATE,
  status public.payment_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for payments
CREATE POLICY "Staff can view all payments"
ON public.payments
FOR SELECT
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'counselor') OR 
  has_role(auth.uid(), 'finance_manager')
);

CREATE POLICY "Staff can create payments"
ON public.payments
FOR INSERT
WITH CHECK (
  auth.uid() = created_by AND (
    has_role(auth.uid(), 'admin') OR 
    has_role(auth.uid(), 'finance_manager')
  )
);

CREATE POLICY "Staff can update payments"
ON public.payments
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'finance_manager')
);

-- Add trigger for updated_at
CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for performance
CREATE INDEX idx_payments_student_id ON public.payments(student_id);
CREATE INDEX idx_payments_status ON public.payments(status);