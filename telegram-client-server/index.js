import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import { Api } from 'telegram/tl/index.js';
import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';
import input from 'input';
import fs from 'fs/promises';

dotenv.config();

const app = express();
app.use(express.json());

// Store active clients
const clients = new Map();
const sessionStore = {};

// Configuration
const API_ID = parseInt(process.env.TELEGRAM_API_ID);
const API_HASH = process.env.TELEGRAM_API_HASH;
const WEBHOOK_URL = process.env.WEBHOOK_URL;
const PORT = process.env.PORT || 3000;
const ACCOUNT_PHONES = (process.env.ACCOUNT_PHONES || '').split(',').filter(Boolean);

// Load saved sessions
async function loadSessions() {
  try {
    const data = await fs.readFile('./sessions.json', 'utf-8');
    const sessions = JSON.parse(data);
    Object.assign(sessionStore, sessions);
    console.log('✅ Loaded saved sessions');
  } catch (error) {
    console.log('ℹ️ No saved sessions found, will create new ones');
  }
}

// Save sessions
async function saveSessions() {
  await fs.writeFile('./sessions.json', JSON.stringify(sessionStore, null, 2));
  console.log('💾 Sessions saved');
}

// Initialize Telegram client for a phone number
async function initializeClient(phoneNumber) {
  console.log(`\n🔐 Initializing client for ${phoneNumber}...`);
  
  const session = new StringSession(sessionStore[phoneNumber] || '');
  const client = new TelegramClient(session, API_ID, API_HASH, {
    connectionRetries: 5,
  });

  await client.start({
    phoneNumber: async () => phoneNumber,
    password: async () => await input.text('Please enter your 2FA password (if any): '),
    phoneCode: async () => await input.text(`Enter the code sent to ${phoneNumber}: `),
    onError: (err) => console.error('❌ Auth error:', err),
  });

  console.log(`✅ Client initialized for ${phoneNumber}`);
  
  // Save session string
  sessionStore[phoneNumber] = client.session.save();
  await saveSessions();

  // Set up message handler
  client.addEventHandler(handleNewMessage(phoneNumber), {});

  clients.set(phoneNumber, client);
  return client;
}

// Handle incoming messages
function handleNewMessage(phoneNumber) {
  return async (event) => {
    try {
      const message = event.message;
      if (!message) return;

      const sender = await message.getSender();
      if (!sender) return;

      // Extract message details
      const chatId = message.chatId?.toString() || message.peerId?.userId?.toString();
      const fromUser = {
        id: sender.id?.toString(),
        firstName: sender.firstName || '',
        lastName: sender.lastName || '',
        username: sender.username || '',
        phone: sender.phone || ''
      };

      const fullName = `${fromUser.firstName} ${fromUser.lastName}`.trim();
      const messageText = message.text || message.message || '';

      // Determine message type
      let messageType = 'text';
      let mediaUrl = null;

      if (message.photo) {
        messageType = 'photo';
        mediaUrl = 'photo_' + message.id;
      } else if (message.document) {
        messageType = 'document';
        mediaUrl = 'document_' + message.id;
      } else if (message.voice) {
        messageType = 'voice';
        mediaUrl = 'voice_' + message.id;
      } else if (message.video) {
        messageType = 'video';
        mediaUrl = 'video_' + message.id;
      }

      console.log(`📨 New message from ${fromUser.username || fullName} on ${phoneNumber}`);

      // Forward to webhook
      await axios.post(WEBHOOK_URL, {
        message: {
          chat: {
            id: chatId,
            username: fromUser.username,
          },
          from: {
            id: fromUser.id,
            first_name: fromUser.firstName,
            last_name: fromUser.lastName,
            username: fromUser.username,
          },
          text: messageText,
          message_id: message.id,
        },
        client_phone: phoneNumber,
        message_type: messageType,
        media_url: mediaUrl,
      });

      console.log(`✅ Forwarded to webhook`);
    } catch (error) {
      console.error('❌ Error handling message:', error);
    }
  };
}

// API endpoint to send messages
app.post('/send-message', async (req, res) => {
  try {
    const { phoneNumber, chatId, message, username } = req.body;

    if (!phoneNumber || (!chatId && !username) || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: phoneNumber, (chatId or username), message' 
      });
    }

    const client = clients.get(phoneNumber);
    if (!client) {
      return res.status(404).json({ 
        error: `No active client for ${phoneNumber}` 
      });
    }

    console.log(`📤 Sending message from ${phoneNumber} to ${username || chatId}`);

    let result;
    if (username) {
      // Send by username
      result = await client.sendMessage(username, { message });
    } else {
      // Send by chat ID
      result = await client.sendMessage(chatId, { message });
    }

    console.log(`✅ Message sent successfully`);

    res.json({ 
      success: true, 
      messageId: result.id 
    });
  } catch (error) {
    console.error('❌ Error sending message:', error);
    res.status(500).json({ 
      error: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  const status = {
    status: 'ok',
    activeClients: Array.from(clients.keys()),
    timestamp: new Date().toISOString()
  };
  res.json(status);
});

// Disconnect endpoint
app.post('/disconnect', async (req, res) => {
  const { phoneNumber } = req.body;
  const client = clients.get(phoneNumber);
  
  if (client) {
    await client.disconnect();
    clients.delete(phoneNumber);
    res.json({ success: true, message: `Disconnected ${phoneNumber}` });
  } else {
    res.status(404).json({ error: 'Client not found' });
  }
});

// Initialize all accounts
async function initializeAllAccounts() {
  console.log('🚀 Starting Telegram Client Server...\n');
  
  await loadSessions();

  if (ACCOUNT_PHONES.length === 0) {
    console.error('❌ No account phones configured in ACCOUNT_PHONES');
    process.exit(1);
  }

  console.log(`📱 Initializing ${ACCOUNT_PHONES.length} account(s)...\n`);

  for (const phone of ACCOUNT_PHONES) {
    try {
      await initializeClient(phone.trim());
    } catch (error) {
      console.error(`❌ Failed to initialize ${phone}:`, error);
    }
  }

  console.log(`\n✅ Server ready with ${clients.size} active client(s)`);
}

// Start server
app.listen(PORT, async () => {
  console.log(`🌐 Server running on port ${PORT}`);
  await initializeAllAccounts();
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down...');
  
  for (const [phone, client] of clients.entries()) {
    console.log(`Disconnecting ${phone}...`);
    await client.disconnect();
  }
  
  process.exit(0);
});
