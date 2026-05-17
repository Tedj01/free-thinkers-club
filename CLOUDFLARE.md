# Deploy on Cloudflare Pages + API backend

Admin login on Cloudflare often fails because the **website** (`*.pages.dev`) and **API** (Render/Railway) are on **different domains** — browsers block or limit cross-site cookies.

Use **one** of these fixes (A is recommended).

---

## Fix A — Proxy API through Cloudflare (recommended)

Keeps `/api` on the same domain as your site so cookies work like localhost.

### 1. Deploy API on Render (or Oracle)

- Repo: https://github.com/Tedj01/free-thinkers-club
- **Root Directory:** `backend`
- Set environment variables (see below)

### 2. Edit `frontend/_redirects`

Replace `YOUR-API-HOST` with your real API host (no `https://`):

```
/api/*  https://free-thinkers-club-api.onrender.com/api/:splat  200
/uploads/*  https://free-thinkers-club-api.onrender.com/uploads/:splat  200
```

### 3. Deploy frontend on Cloudflare Pages

- Connect GitHub repo `Tedj01/free-thinkers-club`
- **Build command:** (leave empty)
- **Build output directory:** `frontend`
- Deploy

### 4. Keep `frontend/js/config.js` as:

```js
window.API_BASE = window.API_BASE || '';
```

(empty = same origin)

### 5. Render environment variables

| Key | Value |
|-----|--------|
| `ADMIN_USERNAME` | `TedJ` |
| `ADMIN_PASSWORD` | your password |
| `SESSION_SECRET` | long random string |
| `NODE_ENV` | `production` |
| `SITE_URL` | your Render API URL |
| `FRONTEND_URL` | `https://YOUR-SITE.pages.dev` (exact URL, no trailing slash) |

Redeploy Render after saving.

---

## Fix B — Separate API URL (cross-origin + token)

If you do **not** use `_redirects`, set in `frontend/js/config.js`:

```js
window.API_BASE = 'https://your-api.onrender.com';
```

On Render, also set:

| Key | Value |
|-----|--------|
| `FRONTEND_URL` | `https://YOUR-SITE.pages.dev` |
| `COOKIE_CROSS_SITE` | `true` |
| `ALLOW_CF_PAGES` | `true` |

The app now stores an admin **token** in `sessionStorage` when cookies are blocked (common on Cloudflare).

---

## Checklist if login still fails

1. **`ADMIN_PASSWORD` set on Render** — not only in local `.env`
2. **`FRONTEND_URL`** matches your Cloudflare URL exactly (https, no `/` at end)
3. **`_redirects`** updated and redeployed on Cloudflare
4. Open **admin** at `https://your-site.pages.dev/admin.html` (not the Render URL)
5. Hard refresh: `Ctrl+Shift+R`
6. Try another browser or incognito (extensions can block cookies)

---

## What does NOT run on Cloudflare alone

- Full Node.js + PDF uploads need **Render** or **Oracle** (`backend/` folder)
- Cloudflare Pages only hosts the **static frontend**

See also: `VERCEL.md` (same pattern as Cloudflare Pages).
