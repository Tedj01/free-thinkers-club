# Deploying Free Thinkers Club

This guide covers putting your site online so anyone can visit it.

## Before you deploy

1. Copy `.env.example` to `.env` and set real values:
   - `ADMIN_PASSWORD` — strong password (only you can delete papers)
   - `SESSION_SECRET` — long random string
   - `SITE_URL` — your public URL (e.g. `https://freethinkersclub.com`)
   - SMTP settings — for email when papers/reviews are posted

2. Test locally:
   ```powershell
   npm install
   npm start
   ```

## Option 1: Render (recommended, free tier)

1. Push your project to **GitHub** (do not commit `.env` or `uploads/`).
2. Sign up at [render.com](https://render.com).
3. **New → Web Service** → connect your repo.
4. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Environment:** Node
5. Add environment variables from your `.env` file in the Render dashboard.
6. Add a **Disk** (persistent storage) mounted at `/opt/render/project/src/uploads` and `/opt/render/project/src/data` so PDFs and papers survive restarts.
7. Deploy. Use the URL Render gives you as `SITE_URL`.

## Option 2: Railway

1. Push to GitHub.
2. Sign up at [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**.
3. Set start command: `npm start`.
4. Add variables from `.env` under **Variables**.
5. Use **Volumes** for `data/` and `uploads/` folders.
6. Set `SITE_URL` to your Railway domain.

## Option 3: VPS (DigitalOcean, Linode, AWS EC2)

1. Install Node.js 20+ on the server.
2. Clone your repo and run `npm install`.
3. Copy `.env` to the server (securely — never commit it).
4. Use **PM2** to keep the app running:
   ```bash
   npm install -g pm2
   pm2 start server.js --name free-thinkers-club
   pm2 save
   pm2 startup
   ```
5. Put **Nginx** in front as a reverse proxy on port 80/443.
6. Use **Let’s Encrypt** (Certbot) for HTTPS.
7. Back up `data/papers.json` and `uploads/` regularly.

## Important production notes

| Topic | Note |
|--------|------|
| **HTTPS** | Required for secure admin cookies when `NODE_ENV=production` |
| **Backups** | Back up `data/papers.json` and `uploads/` |
| **Gmail SMTP** | Use an [App Password](https://support.google.com/accounts/answer/185833), not your main password |
| **Admin** | Only share `ADMIN_PASSWORD` with yourself |

## Custom domain

Point your domain’s DNS **A record** to your server IP (VPS) or use the CNAME your host provides (Render/Railway). Update `SITE_URL` in environment variables.

## Troubleshooting

- **Site won’t start:** Check `PORT` — many hosts set it automatically; use `process.env.PORT` (already configured).
- **Uploads disappear after restart:** Enable persistent disk/volume for `uploads/` and `data/`.
- **No emails:** Verify SMTP vars; check server logs for `[email]` messages.
