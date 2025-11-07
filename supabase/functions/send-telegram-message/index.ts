import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { chatId, message, telegramAccountId } = await req.json();

    if (!chatId || !message || !telegramAccountId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the telegram account with bot token
    const { data: telegramAccount, error: accountError } = await supabase
      .from('telegram_accounts')
      .select('*')
      .eq('id', telegramAccountId)
      .single();

    if (accountError || !telegramAccount) {
      console.error('Telegram account not found:', accountError);
      return new Response(
        JSON.stringify({ error: 'Telegram account not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the bot token from secrets
    const botToken = Deno.env.get(telegramAccount.bot_token_secret_name);
    if (!botToken) {
      console.error('Bot token not found for:', telegramAccount.bot_token_secret_name);
      return new Response(
        JSON.stringify({ error: 'Bot token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send message via Telegram Bot API
    const telegramApiUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(telegramApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
      }),
    });

    const result = await response.json();
    console.log('Telegram API response:', result);

    if (!result.ok) {
      throw new Error(`Telegram API error: ${result.description}`);
    }

    // Get the current user
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    // Find the profile with this telegram chat ID
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('telegram_chat_id', chatId)
      .maybeSingle();

    // Store the sent message in communications
    if (profile) {
      await supabase
        .from('communications')
        .insert({
          from_user_id: user.id,
          application_id: profile.id,
          message: message,
          platform: 'telegram',
          platform_chat_id: chatId,
          telegram_account_id: telegramAccountId,
          direction: 'outgoing',
          is_read: true,
          message_type: 'text',
        });
    }

    return new Response(JSON.stringify({ success: true, result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error sending message:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
