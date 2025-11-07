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

    const { chatId, message, telegramAccountId, username } = await req.json();

    if (!message || !telegramAccountId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: message, telegramAccountId' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Get telegram account details
    const { data: account, error: accountError } = await supabase
      .from('telegram_accounts')
      .select('*')
      .eq('id', telegramAccountId)
      .single();

    if (accountError || !account) {
      return new Response(
        JSON.stringify({ error: 'Telegram account not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Get Telegram client server URL from environment
    const clientServerUrl = Deno.env.get('TELEGRAM_CLIENT_SERVER_URL');
    if (!clientServerUrl) {
      return new Response(
        JSON.stringify({ error: 'Telegram client server not configured' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`Sending message from ${account.phone_number} to ${username || chatId}`);

    // Send message via client server
    const response = await fetch(`${clientServerUrl}/send-message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phoneNumber: account.phone_number,
        chatId,
        username,
        message,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Client server error:', errorText);
      throw new Error(`Failed to send message: ${errorText}`);
    }

    const result = await response.json();
    console.log('Message sent successfully:', result);

    // Get auth user
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    // Get profile by chat_id
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('telegram_chat_id', chatId)
      .maybeSingle();

    if (profile) {
      // Log outgoing message in communications
      await supabase.from('communications').insert({
        from_user_id: user.id,
        application_id: profile.id,
        message,
        platform: 'telegram',
        platform_chat_id: chatId,
        platform_username: username || '',
        telegram_account_id: telegramAccountId,
        direction: 'outgoing',
        is_read: true,
        message_type: 'text',
      });
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        messageId: result.messageId 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error sending message:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
