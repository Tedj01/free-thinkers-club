# Publish Free Thinkers Club on GitHub + Render

**Your GitHub:** [github.com/Tedj01](https://github.com/Tedj01)  
**Repo:** [github.com/Tedj01/free-thinkers-club](https://github.com/Tedj01/free-thinkers-club)

**First time pushing code?** See **`PUSH_TO_GITHUB.md`**

**Vercel (frontend) + API split:** see **`VERCEL.md`**

Follow these steps in order.

---

## Part 1 — Put code on GitHub

### Option A: GitHub Desktop (easiest if Git is not installed)

1. Install [GitHub Desktop](https://desktop.github.com/).
2. **File → Add local repository** → choose this project folder.
3. If asked to create a repository, click **Create a repository**.
4. Summary: e.g. `Initial commit — Free Thinkers Club`
5. Click **Commit to main**, then **Publish repository**.
6. Name it e.g. `free-thinkers-club`, keep it **Private** if you prefer, then **Publish**.

### Option B: Command line (if Git is installed)

```powershell
cd "c:\Users\oladun\Documents\cursor ai folder\free thinkers research group website"
git init
git add .
git commit -m "Initial commit: Free Thinkers Club website"
git branch -M main
git remote add origin https://github.com/Tedj01/free-thinkers-club.git
git push -u origin main
```

Create the empty repo on GitHub first: **github.com → New repository**.

### Do NOT upload secrets

- `.env` is ignored — never commit it.
- Only `.env.example` goes to GitHub.

---

## Part 2 — Deploy on Render

1. Sign up at [render.com](https://render.com) (use **Sign in with GitHub**).
2. Click **New +** → **Blueprint** (or **Web Service** if you prefer manual setup).
3. Connect your GitHub account and select the **free-thinkers-club** repo.
4. Render will read `render.yaml` and create the web service.

> **Free tier note:** Uploaded PDFs and new papers are stored on the server disk, which **resets when Render redeploys**. After each deploy, re-upload papers, or upgrade to a paid plan and add a persistent disk (set `PERSIST_PATH` — see `DEPLOYMENT.md`).

### Environment variables (Render Dashboard → your service → Environment)

Add these (copy values from your local `.env`, adjust URLs):

| Key | Example |
|-----|---------|
| `NODE_ENV` | `production` |
| `SITE_URL` | `https://free-thinkers-club.onrender.com` (your real Render URL) |
| `ADMIN_USERNAME` | `TedJ` |
| `ADMIN_PASSWORD` | your strong password |
| `SESSION_SECRET` | long random string |
| `ADMIN_EMAIL` | your email |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | your Gmail |
| `SMTP_PASS` | Gmail [App Password](https://support.google.com/accounts/answer/185833) |
| `SMTP_FROM` | `"Free Thinkers Club" <your@gmail.com>` |

5. Click **Deploy** (or wait for auto-deploy after push).

6. When live, open your URL (e.g. `https://free-thinkers-club.onrender.com`).

7. **Admin:** `https://YOUR-URL.onrender.com/admin.html`

---

## Part 3 — After deploy

1. Update `SITE_URL` in Render to match your exact URL (no trailing slash).
2. **Re-publish PDFs** if you did not copy files to the disk — local `uploads/` PDFs are not on GitHub by default.
3. Free tier may **sleep** after inactivity; first visit can take ~30 seconds to wake.

---

## Updating the site later

1. Change code locally.
2. Commit and **Push** to GitHub (Desktop or `git push`).
3. Render redeploys automatically.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Build fails | Check Render logs; run `npm install` locally |
| Admin login fails | Set env vars on Render; redeploy |
| PDFs disappear after deploy | Normal on free tier — re-upload, or add a Render persistent disk (paid) + `PERSIST_PATH=/var/data` |
| Emails not sent | Use Gmail App Password; check Render logs for `[email]` |

Your live site URL will look like: **https://free-thinkers-club-xxxx.onrender.com**

---

## Part 4 — Oracle Always Free ($0, no cold start)

Use this if you want the site to open **immediately** without Render’s sleep delay. You get a small **always-on Linux VM** (not “click deploy,” but $0/month if you follow the rules below).

Official pages: [Oracle Cloud Free](https://www.oracle.com/cloud/free/) · [Africa FAQ](https://www.oracle.com/africa/cloud/free/faq/) · [Always Free services](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm)

### Can you register with a Nigerian Mastercard?

**Often yes**, if your card meets Oracle’s rules:

| Usually works | Usually does NOT work |
|---------------|------------------------|
| Nigerian **Mastercard** or **Visa** debit/credit from a major bank | Prepaid cards, virtual-only cards, “single use” cards |
| Card enabled for **international / online** payments | Cards that require **PIN only** (no CVV online flow) |
| Enough balance for a small **verification hold** (often ~$1, later reversed) | Cards blocked for foreign currency transactions |

**Tips for Nigeria:**

1. Ask your bank to enable **international web payments** on the card before sign-up.
2. Use a **standard Mastercard** (GTBank, Access, Zenith, UBA, etc.) — not a gift/prepaid card.
3. Oracle may show a **temporary charge** to verify the card; it is not the monthly fee.
4. If sign-up fails, try another card, contact your bank, or Oracle chat on [oracle.com/cloud/free](https://www.oracle.com/cloud/free/).
5. Oracle Cloud is offered where OCI is commercially available; pick a **home region** you are allowed to use (see sign-up list). **South Africa (Johannesburg)** is a common choice for African users if listed.

You are **not charged monthly** for Always Free VMs only — but you must **not** create paid shapes or extras (see checklist below).

---

### Step 1 — Sign up (free tier only)

1. Go to [https://www.oracle.com/cloud/free/](https://www.oracle.com/cloud/free/) → **Start for free**.
2. Complete email, password, country (**Nigeria**), and card verification.
3. Choose a **Home Region** (remember it — you cannot move the VM later). Prefer a region shown during sign-up, e.g. **South Africa Central (Johannesburg)** if available.
4. Finish verification. You may get **$300 trial credits for 30 days** — that is separate from **Always Free**. After 30 days, Always Free resources can still run at **$0** if you only use Always Free shapes.

---

### Step 2 — Create VM (Always Free shape ONLY)

1. Oracle Console → **Compute** → **Instances** → **Create instance**.
2. **Name:** `free-thinkers-club`
3. **Placement:** keep default (your home region).
4. **Image:** **Ubuntu 22.04** (or 24.04) — Canonical Ubuntu.
5. **Shape:** click **Change shape** → **Ampere** → **VM.Standard.A1.Flex**
   - **Always Free eligible** badge must show.
   - **OCPUs:** `1` (or up to 4 total across all free VMs — `1` is enough for your site).
   - **Memory (GB):** `6` (max free is 24 GB shared across Ampere VMs; `6` is a good balance).
6. **Networking:** use default VCN, assign **public IPv4**.
7. **SSH keys:** **Generate a key pair** → download the **private key** (`.key`) — you need it to log in.
8. **Boot volume:** leave default (~50 GB free tier is plenty).
9. **Do NOT** check features that add cost (extra boot volumes, paid monitoring tiers, etc.).
10. Click **Create**. Wait until state is **Running**. Note the **Public IP address**.

#### Avoid paid charges — checklist

- [ ] Shape is **VM.Standard.A1.Flex** with **Always Free eligible**
- [ ] Did **not** pick Intel/AMD “Flex” shapes without the Always Free label
- [ ] Did **not** add a second paid load balancer or NAT gateway unless you know they are free in your account
- [ ] After trial, **delete or stop** any **paid** trial resources you do not need (check **Billing** → **Cost analysis**)
- [ ] Set a **budget alert** at $0 or $1 in **Billing** → **Budgets** (recommended)

---

### Step 3 — Open firewall (required)

**A) Oracle Cloud security list**

1. **Networking** → **Virtual cloud networks** → your VCN → **Security Lists** → default.
2. **Add ingress rules:**
   - Source `0.0.0.0/0`, TCP port **22** (SSH)
   - Source `0.0.0.0/0`, TCP port **80** (HTTP)
   - Source `0.0.0.0/0`, TCP port **443** (HTTPS, for later)

**B) Ubuntu firewall on the VM** (after SSH, below):

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

---

### Step 4 — SSH into the server (from your PC)

```powershell
# Fix key permissions if needed; path to your downloaded .key file
ssh -i "C:\path\to\your-private.key" ubuntu@YOUR_PUBLIC_IP
```

Replace `YOUR_PUBLIC_IP` with the instance IP from the console.

---

### Step 5 — Install Node.js and clone your site

On the VM:

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git
sudo npm install -g pm2

# Clone from GitHub (after you published the repo)
cd ~
git clone https://github.com/Tedj01/free-thinkers-club.git
cd free-thinkers-club
npm install
```

---

### Step 6 — Environment file (production)

```bash
nano .env
```

Paste (edit values — same as local, but update URL):

```env
PORT=3000
NODE_ENV=production
SITE_URL=http://YOUR_PUBLIC_IP
ADMIN_USERNAME=TedJ
ADMIN_PASSWORD=your-strong-password
SESSION_SECRET=long-random-string
ADMIN_EMAIL=your@gmail.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASS=your-gmail-app-password
SMTP_FROM="Free Thinkers Club" <your@gmail.com>
```

Save: `Ctrl+O`, Enter, `Ctrl+X`.

---

### Step 7 — Run with PM2 (keeps site running after logout)

```bash
cd ~/free-thinkers-club
pm2 start server.js --name free-thinkers-club
pm2 save
pm2 startup
# Run the command PM2 prints (starts with sudo env PATH=...)
```

Open in browser: **http://YOUR_PUBLIC_IP:3000**

If port 3000 is blocked externally, open it in the security list **or** use Nginx below on port 80.

---

### Step 8 (recommended) — Nginx on port 80 (no `:3000` in URL)

```bash
sudo apt install -y nginx
sudo nano /etc/nginx/sites-available/free-thinkers
```

Paste:

```nginx
server {
    listen 80;
    server_name YOUR_PUBLIC_IP;  # later: your domain name

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/free-thinkers /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Site: **http://YOUR_PUBLIC_IP** · Admin: **http://YOUR_PUBLIC_IP/admin.html**

Update `SITE_URL` in `.env` to match, then `pm2 restart free-thinkers-club`.

---

### Step 9 — HTTPS with a domain (optional)

1. Point a domain’s **A record** to your Oracle **public IP**.
2. Install Certbot: `sudo apt install certbot python3-certbot-nginx -y`
3. `sudo certbot --nginx -d yourdomain.com`
4. Set `SITE_URL=https://yourdomain.com` and `pm2 restart free-thinkers-club`.

---

### Best settings summary (Free Thinkers Club)

| Setting | Recommended value | Why |
|---------|-------------------|-----|
| Shape | **VM.Standard.A1.Flex** (Ampere) | Always Free |
| OCPUs | **1** | Enough for Express + PDFs |
| RAM | **6 GB** | Comfortable for Node uploads |
| OS | **Ubuntu 22.04/24.04** | Easy Node + Nginx |
| Disk | Default boot volume | PDFs persist on VM (unlike Render free) |
| Process manager | **PM2** | Auto-restart if app crashes |
| Reverse proxy | **Nginx** | Port 80, 25 MB PDF uploads |
| Region | Closest allowed at sign-up | Lower latency for visitors |

---

### Updating the site on Oracle

```bash
cd ~/free-thinkers-club
git pull
npm install
pm2 restart free-thinkers-club
```

---

### Oracle vs Render (quick comparison)

| | **Oracle Always Free** | **Render free** |
|--|------------------------|-----------------|
| Cost | **$0** (if Always Free only) | **$0** |
| First visit after idle | **Fast** | **Slow (sleep)** |
| Setup | Harder (SSH, Linux) | Easier (Git push) |
| PDF storage | Stays on VM | Lost on redeploy (free) |
| Nigerian card | Often works (see above) | Usually works |
