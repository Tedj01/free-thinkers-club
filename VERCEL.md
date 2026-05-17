# Vercel (frontend) + API backend

Repo: **https://github.com/Tedj01/free-thinkers-club**

Your app is split into:

| Folder | Deploy to | Role |
|--------|-----------|------|
| `frontend/` | **Vercel** | HTML, CSS, JS (fast, global CDN) |
| `backend/` | **Render** or **Oracle** | API, PDF uploads, admin, email |

Vercel is **not** a good place for the full Express app (no persistent disk for PDFs, serverless limits). Use Vercel for the **website UI only**.

---

## Vercel — advantages & disadvantages

### Advantages

- **Very fast** static pages worldwide (CDN)
- **No cold start** for HTML/CSS/JS
- Free hobby tier for personal projects
- Easy GitHub deploy from `frontend/` folder
- Automatic HTTPS and custom domains

### Disadvantages (for your full app)

- **Cannot** run your current Express + Multer + on-disk PDF storage as-is
- Serverless functions: **10s timeout** (hobby), **4.5 MB** body limit on uploads
- **No persistent filesystem** — PDFs would need Vercel Blob / S3 / database (extra work)
- Admin **cookies** across domains need CORS + `SameSite=None` setup
- **Two deployments** to maintain (frontend + API)

**Best setup:** Vercel = frontend, Render/Oracle = backend (this repo is already structured for that).

---

## Step 1 — Deploy API (Render)

1. [render.com](https://render.com) → **New Web Service** → repo `Tedj01/free-thinkers-club`
2. **Root Directory:** `backend`
3. **Build:** `npm install` · **Start:** `npm start`
4. Environment variables (from `backend/.env.example`):

| Key | Example |
|-----|---------|
| `NODE_ENV` | `production` |
| `SITE_URL` | `https://free-thinkers-club-api.onrender.com` |
| `FRONTEND_URL` | `https://free-thinkers-club.vercel.app` |
| `ADMIN_USERNAME` | `TedJ` |
| `ADMIN_PASSWORD` | (your password) |
| `SESSION_SECRET` | (random string) |
| SMTP vars | (optional) |

5. Copy your Render API URL, e.g. `https://free-thinkers-club-api.onrender.com`

---

## Step 2 — Configure Vercel frontend

1. [vercel.com](https://vercel.com) → **Add New Project** → import `Tedj01/free-thinkers-club`
2. **Root Directory:** `frontend`
3. Framework: **Other** (static site)
4. Edit `frontend/vercel.json` — replace `REPLACE-WITH-YOUR-RENDER-API` with your Render URL host:

```json
"destination": "https://free-thinkers-club-api.onrender.com/api/:path*"
```

5. Deploy.

Vercel rewrites `/api/*` and `/uploads/*` to Render, so the browser still uses **same-origin** URLs and admin cookies work.

---

## Step 3 — After deploy

1. Set `FRONTEND_URL` on Render to your exact Vercel URL (no trailing slash).
2. Set `SITE_URL` on Render to your Render API URL.
3. Open `https://your-app.vercel.app` — admin at `/admin.html`

---

## Local development

**Option A — One command (combined, port 3000):**

```powershell
npm start
```

Open http://localhost:3000

**Option B — Split (like production):**

```powershell
# Terminal 1
cd backend
npm install
npm start

# Terminal 2 — edit frontend/js/config.js:
# window.API_BASE = 'http://localhost:3001';
npx serve frontend -l 3000
```

---

## Project layout

```
free-thinkers-club/
├── frontend/          → Vercel
│   ├── index.html
│   ├── vercel.json    → proxy to API
│   └── js/
│       ├── config.js
│       └── app.js
├── backend/           → Render / Oracle
│   ├── server.js
│   ├── data/
│   └── uploads/
└── server.js          → local combined dev (optional)
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| API returns HTML on Vercel | Update `vercel.json` rewrites with correct Render URL |
| Admin login fails | Set `FRONTEND_URL` on Render to Vercel URL; redeploy both |
| CORS error | `FRONTEND_URL` must match browser URL exactly |
| PDF upload fails | API must be on Render/Oracle, not Vercel serverless |

See also: `GITHUB_AND_RENDER.md` (Oracle, GitHub).
