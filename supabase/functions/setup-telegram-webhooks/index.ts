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

    const webhookUrl = `${supabaseUrl}/functions/v1/telegram-webhook`;
    
    // Get all bot tokens
    const botToken1 = Deno.env.get('TELEGRAM_BOT_TOKEN_1');
    const botToken2 = Deno.env.get('TELEGRAM_BOT_TOKEN_2');
    const botToken3 = Deno.env.get('TELEGRAM_BOT_TOKEN_3');

    const results = [];

    // Set webhook for bot 1
    if (botToken1) {
      console.log('Setting webhook for Bot 1...');
      const response1 = await fetch(
        `https://api.telegram.org/bot${botToken1}/setWebhook?url=${encodeURIComponent(webhookUrl)}`
      );
      const data1 = await response1.json();
      results.push({ bot: 'Bot 1 (@yuhaxwayadmin1_bot)', success: data1.ok, message: data1.description });
      console.log('Bot 1 result:', data1);
    }

    // Set webhook for bot 2
    if (botToken2) {
      console.log('Setting webhook for Bot 2...');
      const response2 = await fetch(
        `https://api.telegram.org/bot${botToken2}/setWebhook?url=${encodeURIComponent(webhookUrl)}`
      );
      const data2 = await response2.json();
      results.push({ bot: 'Bot 2 (@yuhakwayadmin2_bot)', success: data2.ok, message: data2.description });
      console.log('Bot 2 result:', data2);
    }

    // Set webhook for bot 3
    if (botToken3) {
      console.log('Setting webhook for Bot 3...');
      const response3 = await fetch(
        `https://api.telegram.org/bot${botToken3}/setWebhook?url=${encodeURIComponent(webhookUrl)}`
      );
      const data3 = await response3.json();
      results.push({ bot: 'Bot 3 (@yuhakwayfergana_bot)', success: data3.ok, message: data3.description });
      console.log('Bot 3 result:', data3);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        webhookUrl,
        results 
      }), 
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error setting up webhooks:', error);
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
