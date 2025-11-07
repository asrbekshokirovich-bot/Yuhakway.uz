# 🚀 Quick Start - 15 Minutes to Full Integration

This guide will get your personal Telegram accounts working with the CRM in ~15 minutes.

## Prerequisites

- [ ] 3 personal Telegram accounts with phone numbers
- [ ] Credit card for VPS ($5-10/month)
- [ ] 15 minutes of time

---

## Part 1: Get API Credentials (3 minutes)

1. Visit https://my.telegram.org
2. Login with any phone number
3. Click "API Development Tools"
4. Fill form:
   - App title: **Yuhakway CRM**
   - Short name: **yuhakway**
   - Platform: **Other**
5. Click "Create application"
6. **Copy** `api_id` and `api_hash` - save them!

---

## Part 2: Set Up VPS (5 minutes)

### Option A: DigitalOcean (Recommended)

1. Sign up: https://m.do.co/c/your-referral (get $200 credit)
2. Click "Create" → "Droplets"
3. Choose:
   - **Ubuntu 22.04**
   - **Regular ($6/month)**
   - **Closest datacenter**
4. Click "Create Droplet"
5. Wait 1 minute
6. **Copy IP address**

### Quick Commands

```bash
# Connect
ssh root@YOUR_IP

# One-line setup
curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
apt install -y nodejs && \
npm install -g pm2 && \
mkdir -p /opt/telegram-client && \
cd /opt/telegram-client

# You're now in /opt/telegram-client
```

---

## Part 3: Deploy Server (5 minutes)

### Upload Files

**Option A: Direct Copy**

Download `telegram-client-server.zip` from your Lovable project, then:

```bash
# On your computer
scp telegram-client-server.zip root@YOUR_IP:/opt/

# On server
cd /opt
unzip telegram-client-server.zip -d telegram-client
cd telegram-client
npm install
```

**Option B: Git (if code is in repo)**

```bash
cd /opt/telegram-client
git clone YOUR_REPO_URL .
npm install
```

### Configure

```bash
nano .env
```

Paste and edit:

```env
TELEGRAM_API_ID=YOUR_API_ID
TELEGRAM_API_HASH=YOUR_API_HASH
WEBHOOK_URL=https://fvpcqwsmoezqwlhhbwlp.supabase.co/functions/v1/telegram-webhook
PORT=3000
NODE_ENV=production
ACCOUNT_PHONES=+998770091530,+998915171530,+998335201530
```

Save: `Ctrl+X`, `Y`, `Enter`

---

## Part 4: Authenticate (2 minutes)

```bash
node index.js
```

**For each phone number:**

1. **Wait** for prompt: `Enter the code sent to +XXX:`
2. **Check Telegram** on that phone
3. **Enter** the 5-digit code
4. **If 2FA**: Enter password

When you see:
```
✅ Server ready with 3 active client(s)
```

Press `Ctrl+C`

---

## Part 5: Start Production (30 seconds)

```bash
pm2 start index.js --name telegram-client
pm2 startup
# Run the command it gives you
pm2 save
```

Check status:
```bash
pm2 status
```

Should show: `status: online` ✅

---

## Part 6: Connect to CRM (30 seconds)

**Tell me your server IP address**, and I'll add it as a Supabase secret.

Or manually add:
- Secret name: `TELEGRAM_CLIENT_SERVER_URL`
- Value: `http://YOUR_SERVER_IP:3000`

---

## ✅ You're Done!

### Test It

1. **Send yourself a Telegram message** from any account
2. **Go to CRM → Messages**
3. You should see the message!
4. **Reply from CRM** - it will send via your personal account

### What You Can Do Now

✅ Receive ALL messages from personal accounts
✅ Send messages through personal accounts  
✅ Start new conversations
✅ See everything in CRM Messages tab

---

## Daily Management

### Check Server Health
```bash
pm2 status
curl http://localhost:3000/health
```

### View Logs
```bash
pm2 logs telegram-client --lines 50
```

### Restart Server
```bash
pm2 restart telegram-client
```

---

## Troubleshooting

### Messages not appearing?

```bash
pm2 logs telegram-client
```

Look for:
- ✅ `📨 New message from @username`
- ✅ `✅ Forwarded to webhook`
- ❌ Any error messages

### Can't send from CRM?

1. Check server IP is correct in Supabase secret
2. Check logs: `pm2 logs telegram-client`
3. Test endpoint: `curl http://YOUR_IP:3000/health`

### Server offline?

```bash
pm2 restart telegram-client
pm2 logs telegram-client
```

### Need to re-authenticate?

```bash
cd /opt/telegram-client
rm sessions.json
pm2 restart telegram-client
pm2 logs telegram-client
```

Then enter codes again when prompted.

---

## Important Files

| File | Purpose | Location |
|------|---------|----------|
| `.env` | Configuration | `/opt/telegram-client/.env` |
| `sessions.json` | Account auth | `/opt/telegram-client/sessions.json` |
| `index.js` | Main server | `/opt/telegram-client/index.js` |

**Backup `sessions.json`** weekly:
```bash
cp /opt/telegram-client/sessions.json ~/backup-$(date +%Y%m%d).json
```

---

## Cost Breakdown

- **VPS**: $6/month (DigitalOcean)
- **Telegram API**: Free
- **Total**: **$6/month**

---

## Next Steps

1. Test sending/receiving messages
2. Set up automatic backups
3. Add firewall rules (optional but recommended)
4. Monitor daily health

---

## Need Help?

**Check logs first:**
```bash
pm2 logs telegram-client --lines 100 | grep -i error
```

**Common issues are in** `DEPLOYMENT.md`

**Server management:**
```bash
pm2 status              # Check status
pm2 restart telegram-client # Restart
pm2 stop telegram-client    # Stop
pm2 logs telegram-client    # View logs
```

---

## Success! 🎉

Your personal Telegram accounts are now fully integrated with Yuhakway CRM!

**What changed:**
- ❌ Before: Only bot accounts, customers had to message bots
- ✅ Now: Your personal accounts, customers message you directly
- ✅ All messages in CRM
- ✅ Send from CRM via personal accounts
- ✅ Start new conversations

**Enjoy your new CRM integration!**
