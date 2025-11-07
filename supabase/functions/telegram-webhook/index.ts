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

    const update = await req.json();
    console.log('Received Telegram update:', JSON.stringify(update));

    // Check if this is from client server (has client_phone field)
    const isClientMessage = !!update.client_phone;
    
    // Extract message data
    const message = update.message;
    if (!message) {
      console.log('No message in update');
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const chatId = message.chat.id.toString();
    const fromUser = message.from;
    const text = message.text || message.caption || '';
    const username = fromUser.username || '';
    const firstName = fromUser.first_name || '';
    const lastName = fromUser.last_name || '';
    const fullName = `${firstName} ${lastName}`.trim();

    // Determine which Telegram account received this message
    let telegramAccount;
    
    if (isClientMessage) {
      // Message from client server - find account by phone number
      const { data: accounts } = await supabase
        .from('telegram_accounts')
        .select('*')
        .eq('phone_number', update.client_phone)
        .eq('is_active', true);
      
      telegramAccount = accounts?.[0];
      console.log(`Client message from ${update.client_phone}, found account:`, !!telegramAccount);
    } else {
      // Message from bot - find by bot token
      const { data: telegramAccounts } = await supabase
        .from('telegram_accounts')
        .select('*')
        .eq('is_active', true);

      console.log('Found telegram accounts:', telegramAccounts?.length);
      telegramAccount = telegramAccounts?.[0];
    }
    
    if (!telegramAccount) {
      console.error('No active Telegram account found');
      return new Response(JSON.stringify({ error: 'No active account' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user exists in profiles by telegram_chat_id
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('telegram_chat_id', chatId)
      .maybeSingle();

    console.log('Existing profile:', existingProfile?.id);

    let profileId = existingProfile?.id;
    let isNewLead = false;

    // If user doesn't exist, create a new lead profile
    if (!existingProfile) {
      console.log('Creating new lead profile');
      isNewLead = true;

      // Create a new user profile as a lead
      const { data: newProfile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          full_name: fullName || username || 'Telegram User',
          email: `telegram_${chatId}@placeholder.com`, // Placeholder email
          telegram_chat_id: chatId,
          telegram_username: username,
          lead_source: 'telegram',
          is_lead: true,
          role: 'student',
        })
        .select()
        .single();

      if (profileError) {
        console.error('Error creating profile:', profileError);
        throw profileError;
      }

      profileId = newProfile.id;
      console.log('Created new lead profile:', profileId);
    }

    // Handle media attachments
    let mediaUrl = null;
    let messageType = update.message_type || 'text';

    if (isClientMessage) {
      // Client server already determined message type
      mediaUrl = update.media_url;
    } else if (message.photo) {
      messageType = 'photo';
      const largestPhoto = message.photo[message.photo.length - 1];
      mediaUrl = largestPhoto.file_id;
    } else if (message.document) {
      messageType = 'document';
      mediaUrl = message.document.file_id;
    } else if (message.voice) {
      messageType = 'voice';
      mediaUrl = message.voice.file_id;
    } else if (message.video) {
      messageType = 'video';
      mediaUrl = message.video.file_id;
    }

    // Store the message in communications table
    const { data: communication, error: commError } = await supabase
      .from('communications')
      .insert({
        from_user_id: profileId,
        application_id: existingProfile?.id || profileId, // Use profile ID as placeholder
        message: text,
        platform: 'telegram',
        platform_user_id: fromUser.id.toString(),
        platform_username: username,
        platform_chat_id: chatId,
        telegram_account_id: telegramAccount.id,
        is_from_lead: isNewLead,
        message_type: messageType,
        media_url: mediaUrl,
        direction: 'incoming',
        is_read: false,
      })
      .select()
      .single();

    if (commError) {
      console.error('Error creating communication:', commError);
      throw commError;
    }

    console.log('Saved message:', communication.id);

    return new Response(JSON.stringify({ ok: true, message: 'Message received' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error processing webhook:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
