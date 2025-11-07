-- Add session storage for Telegram client sessions
ALTER TABLE telegram_accounts ADD COLUMN IF NOT EXISTS session_string TEXT;
ALTER TABLE telegram_accounts ADD COLUMN IF NOT EXISTS is_authenticated BOOLEAN DEFAULT false;
ALTER TABLE telegram_accounts ADD COLUMN IF NOT EXISTS last_connected_at TIMESTAMP WITH TIME ZONE;