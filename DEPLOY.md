# Deploy Apply to Vercel (free)

## How your app works

- **Data**: Folders, sources, and entries live in **Supabase Postgres** (global DB). Each user only sees their own data (RLS).
- **Login**: **Supabase Auth** (email/password). Sign up and sign in on the app.
- **Groq API**: Used for AI parsing and generation. API key is set via `VITE_GROQ_API_KEY`.

You need: **Supabase** (DB + auth) + **Groq** key. See **SUPABASE_SETUP.md** for Supabase setup, then add env vars to Vercel below.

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

## 3. Set up Supabase (DB + login)

Follow **SUPABASE_SETUP.md** to create a Supabase project, run the SQL migration, and get your Project URL and anon key.

## 4. Deploy on Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign in (GitHub is easiest).
2. Click **Add New…** → **Project**.
3. **Import** your GitHub repo (select the Apply repo).
4. **Configure** (optional):
   - **Framework Preset**: Vite (usually auto-detected).
   - **Build Command**: `npm run build` (default).
   - **Output Directory**: `dist` (default).
5. **Environment variables** (required):
   - Click **Environment Variables** and add:
     - `VITE_SUPABASE_URL` = your Supabase Project URL
     - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
     - `VITE_GROQ_API_KEY` = your Groq API key
   - Environment: **Production** (and **Preview** if you want).
   - Add/Save each.
6. Click **Deploy**.

Vercel will build and deploy. When it’s done you get a URL like `https://your-project.vercel.app`.

---

## 5. After deploy

- **DB**: Nothing to do. IndexedDB is per-browser; each visitor gets their own data.
- **Login**: Not used; no sign-in. If you add auth later, you’d use a separate service (e.g. Auth0 free tier, Clerk, etc.).
- **HTTPS**: Vercel provides it automatically.
- **Custom domain** (optional): In the project → **Settings** → **Domains** you can add your own domain (still free).

---

## 6. Updating the site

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
- [ ] Supabase project created, SQL migration run (see SUPABASE_SETUP.md)
- [ ] Groq API key created
- [ ] Vercel project created and repo connected
- [ ] `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GROQ_API_KEY` set in Vercel
- [ ] Deploy succeeded and site loads
- [ ] Test: open site → Sign up → add a folder/source, generate (confirms DB + API key)
