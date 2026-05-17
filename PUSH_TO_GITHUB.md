# Push to GitHub — Tedj01/free-thinkers-club

**Repo:** https://github.com/Tedj01/free-thinkers-club (currently empty)

---

## Option A — GitHub Desktop (easiest)

1. Install **GitHub Desktop**: https://desktop.github.com/
2. Sign in as **Tedj01**.
3. **File → Add local repository**
4. Choose this folder:
   ```
   c:\Users\oladun\Documents\cursor ai folder\free thinkers research group website
   ```
5. If it says “not a Git repository”, click **create a repository** here.
6. Summary: `Initial commit — Free Thinkers Club website`
7. Click **Commit to main**.
8. Click **Publish repository**
   - Name: `free-thinkers-club`
   - Keep **Public** or **Private** as you prefer
   - If it asks for remote URL, use: `https://github.com/Tedj01/free-thinkers-club.git`
9. If already published elsewhere, use **Repository → Push origin**.

**Do not commit:** `.env` (passwords) — it is in `.gitignore`.

---

## Option B — Git in terminal (after Git is installed)

1. Install Git: https://git-scm.com/download/win  
   (or approve the winget install if Windows asked for Admin)

2. **Close and reopen** PowerShell, then run:

```powershell
cd "c:\Users\oladun\Documents\cursor ai folder\free thinkers research group website"

git init
git add .
git status
git commit -m "Initial commit: Free Thinkers Club website"
git branch -M main
git remote add origin https://github.com/Tedj01/free-thinkers-club.git
git push -u origin main
```

3. Sign in when GitHub asks (browser or token).

---

## Verify on GitHub

Open https://github.com/Tedj01/free-thinkers-club — you should see:

- `frontend/`
- `backend/`
- `VERCEL.md`
- `GITHUB_AND_RENDER.md`
- **Not** `.env` or `node_modules/`

---

## Next: deploy

- **Vercel (frontend):** see `VERCEL.md` — Root Directory: `frontend`
- **Render (API):** see `GITHUB_AND_RENDER.md` — Root Directory: `backend`
