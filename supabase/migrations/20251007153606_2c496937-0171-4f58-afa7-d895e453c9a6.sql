-- Create telegram_accounts table to track multiple Telegram accounts
CREATE TABLE public.telegram_accounts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  account_name text NOT NULL,
  bot_token_secret_name text NOT NULL,
  phone_number text,
  username text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.telegram_accounts ENABLE ROW LEVEL SECURITY;

-- Staff can view telegram accounts
CREATE POLICY "Staff can view telegram accounts"
ON public.telegram_accounts
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'counselor'::app_role) OR 
  has_role(auth.uid(), 'finance_manager'::app_role)
);

-- Admins can manage telegram accounts
CREATE POLICY "Admins can manage telegram accounts"
ON public.telegram_accounts
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Extend communications table for Telegram
ALTER TABLE public.communications 
ADD COLUMN platform text DEFAULT 'internal',
ADD COLUMN platform_user_id text,
ADD COLUMN platform_username text,
ADD COLUMN platform_chat_id text,
ADD COLUMN is_from_lead boolean DEFAULT false,
ADD COLUMN telegram_account_id uuid REFERENCES public.telegram_accounts(id),
ADD COLUMN message_type text DEFAULT 'text',
ADD COLUMN media_url text,
ADD COLUMN is_read boolean DEFAULT false,
ADD COLUMN direction text DEFAULT 'incoming';

-- Extend profiles table for lead tracking (skip telegram_username as it already exists)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS lead_source text,
ADD COLUMN IF NOT EXISTS telegram_chat_id text,
ADD COLUMN IF NOT EXISTS is_lead boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS converted_at timestamp with time zone;

-- Create index for faster queries
CREATE INDEX idx_communications_platform ON public.communications(platform);
CREATE INDEX idx_communications_telegram_account ON public.communications(telegram_account_id);
CREATE INDEX idx_communications_platform_chat_id ON public.communications(platform_chat_id);
CREATE INDEX idx_profiles_telegram_chat_id ON public.profiles(telegram_chat_id);
CREATE INDEX idx_profiles_is_lead ON public.profiles(is_lead);

-- Add trigger for telegram_accounts updated_at
CREATE TRIGGER update_telegram_accounts_updated_at
BEFORE UPDATE ON public.telegram_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();