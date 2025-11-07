# Telegram Client Server

Self-hosted server for connecting personal Telegram accounts to Yuhakway CRM.

## Features
- ✅ Receive all messages from personal Telegram accounts
- ✅ Send messages from CRM through personal accounts
- ✅ Start new conversations
- ✅ Automatic session persistence
- ✅ Multi-account support

## Prerequisites

1. **Telegram API Credentials**:
   - Go to https://my.telegram.org
   - Login with your phone number
   - Go to "API Development Tools"
   - Create a new application
   - Save your `api_id` and `api_hash`

2. **VPS Server** (recommended providers):
   - DigitalOcean (~$6/month): https://www.digitalocean.com/
   - AWS EC2 (~$5/month): https://aws.amazon.com/ec2/
   - Vultr (~$5/month): https://www.vultr.com/
   - Hetzner (~$4/month): https://www.hetzner.com/

3. **Node.js 18+** installed on server

## Installation

### Step 1: Set up VPS

```bash
# SSH into your server
ssh root@your-server-ip

# Update system
apt update && apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Install PM2 for process management
npm install -g pm2
```

### Step 2: Deploy Server Code

```bash
# Create directory
mkdir -p /opt/telegram-client
cd /opt/telegram-client

# Upload all files from telegram-client-server folder
# (Use scp, rsync, or git clone)

# Install dependencies
npm install
```

### Step 3: Configure Environment

```bash
# Copy and edit environment file
cp .env.example .env
nano .env
```

Edit `.env` with your values:
```env
TELEGRAM_API_ID=12345678
TELEGRAM_API_HASH=your_api_hash_here
WEBHOOK_URL=https://fvpcqwsmoezqwlhhbwlp.supabase.co/functions/v1/telegram-webhook
PORT=3000
ACCOUNT_PHONES=+998770091530,+998915171530,+998335201530
```

### Step 4: First Time Setup (Authentication)

```bash
# Run once to authenticate accounts
node index.js
```

You'll be prompted for:
1. **Phone verification code** (sent via Telegram)
2. **2FA password** (if enabled)

After successful authentication, sessions are saved to `sessions.json`.

**⚠️ Important**: Keep `sessions.json` secure! It contains your account access.

### Step 5: Run with PM2

```bash
# Start server with PM2
pm2 start index.js --name telegram-client

# Enable auto-restart on server reboot
pm2 startup
pm2 save

# View logs
pm2 logs telegram-client

# Monitor status
pm2 status
```

## Server Management

### Check Status
```bash
pm2 status
curl http://localhost:3000/health
```

### View Logs
```bash
pm2 logs telegram-client
pm2 logs telegram-client --lines 100
```

### Restart Server
```bash
pm2 restart telegram-client
```

### Stop Server
```bash
pm2 stop telegram-client
```

### Update Code
```bash
cd /opt/telegram-client
git pull  # or upload new files
pm2 restart telegram-client
```

## Firewall Configuration

Allow incoming connections:
```bash
# Allow SSH
ufw allow 22/tcp

# Allow server port (if you need external access)
ufw allow 3000/tcp

# Enable firewall
ufw enable
```

## API Endpoints

### Send Message
```bash
POST http://your-server-ip:3000/send-message
Content-Type: application/json

{
  "phoneNumber": "+998770091530",
  "chatId": "123456789",  // or "username": "@username"
  "message": "Hello from CRM!"
}
```

### Health Check
```bash
GET http://your-server-ip:3000/health
```

### Disconnect Client
```bash
POST http://your-server-ip:3000/disconnect
Content-Type: application/json

{
  "phoneNumber": "+998770091530"
}
```

## Troubleshooting

### Problem: Authentication fails
**Solution**: Make sure phone number has international format (+998...)

### Problem: Sessions lost after restart
**Solution**: Check that `sessions.json` exists and has proper permissions

### Problem: Messages not forwarding
**Solution**: Check webhook URL in `.env` and verify network connectivity

### Problem: Server crashes
**Solution**: 
```bash
pm2 logs telegram-client
pm2 restart telegram-client
```

### Problem: Can't connect to Telegram
**Solution**: Check if Telegram is blocked in your region, may need VPN

## Security Best Practices

1. **Secure sessions.json**:
   ```bash
   chmod 600 sessions.json
   ```

2. **Use environment variables** for sensitive data

3. **Enable firewall** and only allow necessary ports

4. **Regular backups** of sessions.json

5. **Monitor logs** for suspicious activity:
   ```bash
   pm2 logs telegram-client --lines 1000 | grep -i error
   ```

## Cost Estimate

- **VPS**: $5-10/month
- **Domain** (optional): $10-15/year
- **Total**: ~$5-10/month

## Support

If you encounter issues:
1. Check PM2 logs: `pm2 logs telegram-client`
2. Check server status: `pm2 status`
3. Verify webhook URL is accessible
4. Test with curl commands

## Next Steps

After server is running:
1. Messages from personal accounts will appear in CRM automatically
2. Use CRM to send messages through personal accounts
3. Monitor server health via `/health` endpoint
