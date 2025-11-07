# Complete Deployment Guide

## Quick Start Checklist

- [ ] Get Telegram API credentials
- [ ] Choose and set up VPS
- [ ] Install Node.js 20+
- [ ] Upload server code
- [ ] Configure environment variables
- [ ] Authenticate accounts (first run)
- [ ] Start with PM2
- [ ] Add server URL to Supabase secret
- [ ] Test messaging

---

## Step 1: Get Telegram API Credentials

1. Visit https://my.telegram.org
2. Login with any of your phone numbers
3. Click "API Development Tools"
4. Fill in application details:
   - **App title**: Yuhakway CRM
   - **Short name**: yuhakway
   - **Platform**: Other
   - **Description**: CRM integration
5. Click "Create application"
6. **Save** your `api_id` and `api_hash`

⚠️ **Keep these secret!** Don't share them or commit to git.

---

## Step 2: Choose VPS Provider

### Recommended: DigitalOcean

**Why?** Simple, reliable, good docs

1. Sign up: https://www.digitalocean.com/
2. Create new Droplet:
   - **Image**: Ubuntu 22.04 LTS
   - **Plan**: Basic ($6/month)
   - **CPU**: Regular (1GB RAM)
   - **Datacenter**: Choose closest to you
   - **Authentication**: SSH keys (recommended) or password
3. Click "Create Droplet"
4. Wait 1-2 minutes for creation
5. Note your droplet's IP address

### Alternative: AWS EC2

1. Sign up: https://aws.amazon.com/
2. Launch EC2 instance:
   - **AMI**: Ubuntu 22.04 LTS
   - **Type**: t2.micro ($5-10/month)
   - **Security group**: Allow SSH (22), HTTP (3000)
3. Note your public IP

### Alternative: Vultr or Hetzner

Similar process, cheaper ($4-5/month)

---

## Step 3: Initial Server Setup

### Connect to your server:

```bash
ssh root@YOUR_SERVER_IP
```

### Update system:

```bash
apt update && apt upgrade -y
```

### Install Node.js 20:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
```

### Verify installation:

```bash
node --version  # Should show v20.x.x
npm --version   # Should show v10.x.x
```

### Install PM2:

```bash
npm install -g pm2
```

---

## Step 4: Deploy Server Code

### Option A: Using Git (Recommended)

```bash
# Create directory
mkdir -p /opt/telegram-client
cd /opt/telegram-client

# Clone your repository
git clone <your-repo-url> .

# Install dependencies
npm install
```

### Option B: Manual Upload

**On your local machine:**

```bash
# Package the server code
cd telegram-client-server
tar -czf telegram-client.tar.gz *
```

**Upload to server:**

```bash
scp telegram-client.tar.gz root@YOUR_SERVER_IP:/opt/
```

**On server:**

```bash
cd /opt
mkdir telegram-client
cd telegram-client
tar -xzf ../telegram-client.tar.gz
npm install
```

---

## Step 5: Configure Environment

### Create .env file:

```bash
cd /opt/telegram-client
nano .env
```

### Add your configuration:

```env
# From my.telegram.org
TELEGRAM_API_ID=12345678
TELEGRAM_API_HASH=your_hash_here

# Your Supabase webhook
WEBHOOK_URL=https://fvpcqwsmoezqwlhhbwlp.supabase.co/functions/v1/telegram-webhook

# Server settings
PORT=3000
NODE_ENV=production

# Your phone numbers (with + and country code)
ACCOUNT_PHONES=+998770091530,+998915171530,+998335201530
```

**Save and exit**: Press `Ctrl+X`, then `Y`, then `Enter`

---

## Step 6: First Run - Authenticate Accounts

This is **interactive** - you need to be at the terminal:

```bash
cd /opt/telegram-client
node index.js
```

**You'll see prompts like:**

```
🔐 Initializing client for +998770091530...
Enter the code sent to +998770091530: _
```

1. **Check Telegram** on that phone
2. You'll receive a 5-digit code
3. **Enter the code** in terminal
4. If you have 2FA, enter password when prompted
5. Repeat for each phone number

**After successful auth:**

```
✅ Client initialized for +998770091530
💾 Sessions saved
✅ Server ready with 3 active client(s)
```

Press `Ctrl+C` to stop the server.

---

## Step 7: Run with PM2 (Production)

### Start the server:

```bash
pm2 start index.js --name telegram-client
```

### Enable auto-restart on reboot:

```bash
pm2 startup
# Copy and run the command it gives you
pm2 save
```

### Check status:

```bash
pm2 status
```

Should show:

```
┌─────┬──────────────────┬─────────┬─────────┬──────────┐
│ id  │ name             │ mode    │ ↺       │ status   │
├─────┼──────────────────┼─────────┼─────────┼──────────┤
│ 0   │ telegram-client  │ fork    │ 0       │ online   │
└─────┴──────────────────┴─────────┴─────────┴──────────┘
```

### View logs:

```bash
pm2 logs telegram-client
```

### Monitor in real-time:

```bash
pm2 monit
```

---

## Step 8: Configure Supabase Secret

You need to add your server URL as a Supabase secret.

1. **Get your server IP**: It's the IP you've been using to SSH
2. **Add secret**:
   - Go to your Lovable project
   - I'll add a secret called `TELEGRAM_CLIENT_SERVER_URL`
   - Value: `http://YOUR_SERVER_IP:3000`

**Tell me your server IP and I'll add this secret for you.**

---

## Step 9: Test the Integration

### Test 1: Health Check

```bash
curl http://YOUR_SERVER_IP:3000/health
```

Should return:

```json
{
  "status": "ok",
  "activeClients": ["+998770091530", "+998915171530", "+998335201530"],
  "timestamp": "2025-01-09T12:00:00.000Z"
}
```

### Test 2: Send a Test Message

**From your personal Telegram**, send a message to yourself or another number.

**Check logs:**

```bash
pm2 logs telegram-client --lines 20
```

You should see:

```
📨 New message from @username on +998770091530
✅ Forwarded to webhook
```

### Test 3: Check CRM

Go to CRM → Messages tab. You should see the message!

### Test 4: Send from CRM

1. Go to CRM → Messages
2. Select a conversation
3. Type a message
4. Click Send

**Check logs:**

```bash
pm2 logs telegram-client
```

Should show:

```
📤 Sending message from +998770091530 to @username
✅ Message sent successfully
```

---

## Firewall Configuration (Security)

```bash
# Allow SSH
ufw allow 22/tcp

# Allow server port
ufw allow 3000/tcp

# Enable firewall
ufw enable
```

When prompted, type `y` and press Enter.

---

## Common Issues & Solutions

### Issue: "Phone code invalid"

**Solution**: Make sure you entered the code quickly (they expire in 60 seconds)

### Issue: "Sessions not persisting"

**Check sessions.json:**

```bash
ls -la /opt/telegram-client/sessions.json
```

Should exist and be readable.

### Issue: "Server not responding"

**Check if running:**

```bash
pm2 status
pm2 logs telegram-client --lines 50
```

**Restart:**

```bash
pm2 restart telegram-client
```

### Issue: "Webhook not receiving messages"

**Check webhook URL:**

```bash
cat .env | grep WEBHOOK_URL
```

**Test manually:**

```bash
curl -X POST https://fvpcqwsmoezqwlhhbwlp.supabase.co/functions/v1/telegram-webhook \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

### Issue: "Can't connect to Telegram"

Check if port 443 is open:

```bash
telnet dc1.telegram.org 443
```

If fails, your VPS might be in a region where Telegram is blocked. Solution: Use a VPS in a different region.

---

## Monitoring & Maintenance

### Daily Health Check

```bash
pm2 status
curl http://localhost:3000/health
```

### View Last 100 Logs

```bash
pm2 logs telegram-client --lines 100
```

### Check Disk Space

```bash
df -h
```

### Check Memory Usage

```bash
free -h
```

### Backup Sessions

```bash
cp /opt/telegram-client/sessions.json ~/sessions-backup-$(date +%Y%m%d).json
```

---

## Updating the Server

```bash
cd /opt/telegram-client

# If using git
git pull

# Reinstall dependencies
npm install

# Restart
pm2 restart telegram-client

# Check logs
pm2 logs telegram-client
```

---

## Estimated Costs

| Item | Cost | Provider |
|------|------|----------|
| VPS | $5-10/month | DigitalOcean, AWS, Vultr |
| Domain (optional) | $10-15/year | Namecheap, GoDaddy |
| **Total** | **~$5-10/month** | |

---

## Next Steps After Deployment

1. ✅ Messages from personal accounts → CRM automatically
2. ✅ Send messages from CRM → personal accounts
3. ✅ Start new conversations from CRM
4. ⚠️ Monitor server logs daily
5. ⚠️ Backup sessions weekly
6. ⚠️ Update code monthly

---

## Security Checklist

- [ ] Changed root password
- [ ] Created non-root user
- [ ] Enabled UFW firewall
- [ ] Secured sessions.json (chmod 600)
- [ ] Using SSH keys (not password)
- [ ] Regular backups of sessions
- [ ] PM2 set to restart on reboot
- [ ] Monitoring enabled

---

## Support & Troubleshooting

**Check logs first:**
```bash
pm2 logs telegram-client --lines 200
```

**Common log messages:**

- ✅ `Client initialized for +XXX` - Good! Account connected
- ✅ `New message from @username` - Message received
- ✅ `Forwarded to webhook` - Sent to CRM
- ❌ `Auth error` - Check API credentials
- ❌ `Webhook error` - Check WEBHOOK_URL in .env

**Still stuck?** Check the README.md for more troubleshooting tips.

---

## You're Done! 🎉

Your personal Telegram accounts are now integrated with Yuhakway CRM!

**What you can do now:**

1. Receive all messages to personal accounts in CRM
2. Reply from CRM through personal accounts
3. Start new conversations from CRM
4. Track all communications in one place

**Server management commands:**

```bash
pm2 status              # Check status
pm2 logs telegram-client    # View logs
pm2 restart telegram-client # Restart server
pm2 stop telegram-client    # Stop server
pm2 delete telegram-client  # Remove from PM2
```
