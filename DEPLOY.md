# Deploy Apply to Vercel (free)

## How your app works (no server DB)

- **Data**: All folders, sources, and entries live in **IndexedDB** in the user’s browser. Nothing is stored on a server.
- **No login**: There’s no user accounts or auth. Each visitor uses their own local data.
- **Groq API**: The only server-side dependency is the Groq API (for AI parsing and generation). Your **API key** is baked into the front-end at build time via `VITE_GROQ_API_KEY`. Keep it secret by not committing `.env`; set it only in Vercel.

So for hosting you only need: **Vercel + one env var** (Groq key). No database or auth setup.

---

## 1. Get the code on GitHub (if it isn’t already)

```bash
git init
git add .
git commit -m "Initial commit"
```

Create a new repo on [github.com](https://github.com/new), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

---

## 2. Get a Groq API key (free)

1. Go to [console.groq.com](https://console.groq.com).
2. Sign up or log in.
3. Open **API Keys** and create a key.
4. Copy it; you’ll add it in Vercel in the next section.

---

## 3. Deploy on Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign in (GitHub is easiest).
2. Click **Add New…** → **Project**.
3. **Import** your GitHub repo (select the Apply repo).
4. **Configure** (optional):
   - **Framework Preset**: Vite (usually auto-detected).
   - **Build Command**: `npm run build` (default).
   - **Output Directory**: `dist` (default).
5. **Environment variables** (required):
   - Click **Environment Variables**.
   - Name: `VITE_GROQ_API_KEY`
   - Value: paste your Groq API key.
   - Environment: **Production** (and **Preview** if you want).
   - Add/Save.
6. Click **Deploy**.

Vercel will build and deploy. When it’s done you get a URL like `https://your-project.vercel.app`.

---

## 4. After deploy

- **DB**: Nothing to do. IndexedDB is per-browser; each visitor gets their own data.
- **Login**: Not used; no sign-in. If you add auth later, you’d use a separate service (e.g. Auth0 free tier, Clerk, etc.).
- **HTTPS**: Vercel provides it automatically.
- **Custom domain** (optional): In the project → **Settings** → **Domains** you can add your own domain (still free).

---

## 5. Updating the site

Push to `main` (or the branch you connected):

```bash
git add .
git commit -m "Your message"
git push
```

Vercel will run a new build and deploy automatically.

---

## Checklist

- [ ] Code pushed to GitHub
- [ ] Groq API key created
- [ ] Vercel project created and repo connected
- [ ] `VITE_GROQ_API_KEY` set in Vercel env vars
- [ ] Deploy succeeded and site loads
- [ ] Test: open site, add a folder/source, generate (confirms API key works)
