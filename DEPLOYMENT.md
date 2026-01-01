# WhatsApp News Bot - Free Hosting Deployment Guide

This guide covers deploying the WhatsApp News Bot to **free hosting platforms** (Railway.app or Render).

## 📋 Prerequisites

- GitHub account (for code repository)
- Railway.app account OR Render account (both have free tiers)
- Node.js 18+ (handled by platform)

## 🚂 Option 1: Railway.app (Recommended)

### Step 1: Create Railway Account

1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub (free tier available)
3. Click "New Project"

### Step 2: Deploy from GitHub

1. **Connect GitHub Repository:**
   - Select "Deploy from GitHub repo"
   - Authorize Railway to access your repositories
   - Select your `whatsapp-news-bot` repository
   - Choose the branch (usually `main` or `master`)

2. **Configure Build Settings:**
   - Railway auto-detects Node.js projects
   - Build command: `npm install` (automatic)
   - Start command: `npm start`

3. **Add Environment Variables (if needed):**
   - Go to Variables tab
   - Add any custom environment variables
   - Most config is in code, so this may not be needed

### Step 3: Persistent Storage for Auth

**IMPORTANT:** Baileys stores session data in `auth_info/` directory. Railway provides persistent storage.

1. **Using Railway Volumes (Free Tier):**
   - Go to your service → Settings → Volumes
   - Create a new volume
   - Mount it to `/app/auth_info`
   - This persists `auth_info_multi.json` and session files

2. **Alternative: Use Railway's Filesystem:**
   - Railway's filesystem persists between deployments
   - The `auth_info/` folder will be preserved automatically
   - No additional setup needed

### Step 4: Deploy

1. Railway will automatically:
   - Install dependencies (`npm install`)
   - Start the bot (`npm start`)
   - Show logs in real-time

2. **First Run:**
   - Check logs for QR code
   - Scan QR code with WhatsApp
   - Bot will save credentials to `auth_info/`

### Step 5: Auto-Restart on Crash

Railway automatically restarts crashed services. No additional configuration needed.

### Step 6: View Logs

- Go to your service → Logs tab
- View real-time logs
- Check for connection status, errors, etc.

---

## 🎨 Option 2: Render.com

### Step 1: Create Render Account

1. Go to [render.com](https://render.com)
2. Sign up with GitHub (free tier available)

### Step 2: Create New Web Service

1. **New → Web Service:**
   - Connect your GitHub repository
   - Select `whatsapp-news-bot`
   - Choose branch (usually `main`)

2. **Configure Service:**
   - **Name:** `whatsapp-news-bot`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (or paid if you need more resources)

### Step 3: Persistent Storage

**IMPORTANT:** Render's free tier has **ephemeral filesystem** (files are deleted on restart).

**Solution: Use Render Disk (Free Tier):**

1. Go to your service → Settings → Persistent Disk
2. Enable persistent disk (free tier: 1GB)
3. Mount to `/opt/render/project/src/auth_info`
4. Update code to use this path (optional, or use symlink)

**Alternative: Use Environment Variables for Session:**
- Store session data in environment variables (not recommended for Baileys)
- Or use external storage (S3, etc.) - requires paid service

**Recommended for Render:** Use the persistent disk feature.

### Step 4: Environment Variables

- Go to Environment tab
- Add any custom variables if needed
- Most config is in code

### Step 5: Deploy

1. Click "Create Web Service"
2. Render will:
   - Clone your repo
   - Run `npm install`
   - Start the bot with `npm start`

3. **First Run:**
   - Check logs for QR code
   - Scan QR code with WhatsApp
   - Session will be saved to persistent disk

### Step 6: Auto-Restart

Render automatically restarts services on crash. No additional setup needed.

---

## 🔧 Configuration Files

### `package.json` (Already configured)

```json
{
  "scripts": {
    "start": "node index.js"
  }
}
```

### `.gitignore` (Make sure this exists)

```
node_modules/
auth_info/
*.log
.env
```

**⚠️ IMPORTANT:** Never commit `auth_info/` to Git. It contains sensitive session data.

---

## 📝 Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] Railway/Render account created
- [ ] Repository connected
- [ ] Build/start commands configured
- [ ] Persistent storage set up (for `auth_info/`)
- [ ] Service deployed
- [ ] QR code scanned (first run)
- [ ] Bot responding to messages
- [ ] Logs showing normal operation

---

## 🐛 Troubleshooting

### Bot Not Starting

1. **Check Logs:**
   - Look for error messages
   - Check if dependencies installed correctly
   - Verify Node.js version (18+)

2. **Common Issues:**
   - **Port binding:** Railway/Render auto-assigns ports, but Baileys doesn't need a port
   - **Missing dependencies:** Check `package.json` has all required packages
   - **Auth errors:** Delete `auth_info/` and rescan QR code

### Session Not Persisting

1. **Railway:**
   - Verify volume is mounted correctly
   - Check volume path matches code path

2. **Render:**
   - Ensure persistent disk is enabled
   - Check disk mount path
   - Verify files are being written

### QR Code Not Showing

1. Check logs for QR code output
2. Some platforms may not display QR in logs (use Railway's web terminal or Render's shell)
3. Alternative: Use a QR code service to display in browser

### Bot Disconnects Frequently

1. **Free tier limitations:**
   - Services may sleep after inactivity (Render free tier)
   - Railway free tier is more stable
   - Consider upgrading if needed

2. **Connection issues:**
   - Check internet connectivity
   - Verify Baileys reconnection logic is working
   - Check logs for disconnect reasons

---

## 💰 Cost Comparison

### Railway.app Free Tier
- ✅ 500 hours/month free
- ✅ $5 credit monthly
- ✅ Persistent storage
- ✅ Auto-restart
- ✅ No sleep (more reliable)

### Render.com Free Tier
- ✅ 750 hours/month free
- ⚠️ Services sleep after 15 min inactivity
- ⚠️ Ephemeral filesystem (need persistent disk)
- ✅ Auto-restart
- ⚠️ Slower cold starts

**Recommendation:** Use Railway for better reliability and persistent storage.

---

## 🔄 Updating the Bot

1. **Push changes to GitHub:**
   ```bash
   git add .
   git commit -m "Update bot"
   git push
   ```

2. **Railway/Render will auto-deploy:**
   - Both platforms auto-deploy on git push
   - Check deployment logs
   - Verify bot restarts correctly

3. **Session Persistence:**
   - `auth_info/` is preserved
   - No need to rescan QR code
   - Bot reconnects automatically

---

## 📚 Additional Resources

- [Railway Documentation](https://docs.railway.app)
- [Render Documentation](https://render.com/docs)
- [Baileys Documentation](https://github.com/WhiskeySockets/Baileys)

---

## ✅ Success Indicators

After deployment, you should see:

1. ✅ Bot starts without errors
2. ✅ QR code appears in logs (first run)
3. ✅ After scanning, "✅ WhatsApp connected successfully!"
4. ✅ Bot responds to `news` command
5. ✅ Session persists after restart
6. ✅ Logs show normal operation

---

**Need Help?** Check the logs first, then refer to platform documentation or Baileys GitHub issues.

