-- Update telegram accounts with correct bot information
UPDATE telegram_accounts 
SET 
  account_name = 'Yuhakway Admin 1 (Tashkent)',
  username = '@yuhaxwayadmin1_bot',
  phone_number = 'Tashkent Office'
WHERE bot_token_secret_name = 'TELEGRAM_BOT_TOKEN_1';

UPDATE telegram_accounts 
SET 
  account_name = 'Yuhakway Admin 2 (Tashkent)',
  username = '@yuhakwayadmin2_bot',
  phone_number = 'Tashkent Office'
WHERE bot_token_secret_name = 'TELEGRAM_BOT_TOKEN_2';

UPDATE telegram_accounts 
SET 
  account_name = 'Yuhakway Fergana',
  username = '@yuhakwayfergana_bot',
  phone_number = 'Fergana Office'
WHERE bot_token_secret_name = 'TELEGRAM_BOT_TOKEN_3';