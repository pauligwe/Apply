# Supabase setup (global DB + login)

Apply uses **Supabase** for auth (email/password) and Postgres (folders, sources, entries). Free tier is enough.

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (GitHub is fine).
2. **New project** → pick org, name (e.g. `apply`), database password (save it), region.
3. Wait for the project to be ready.

## 2. Run the database schema

1. In the project, open **SQL Editor** → **New query**.
2. Copy the contents of **`supabase/migrations/001_apply_schema.sql`** and paste into the editor.
3. Click **Run**. You should see “Success. No rows returned.”

This creates `folders`, `sources`, and `entries` tables and RLS so each user only sees their own data.

## 3. Get your API keys

1. In the project, go to **Settings** (gear) → **API**.
2. Copy:
   - **Project URL** → use as `VITE_SUPABASE_URL`
   - **anon public** key → use as `VITE_SUPABASE_ANON_KEY`

## 4. Add env vars locally

In the project root, create or edit `.env`:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_GROQ_API_KEY=your-groq-key
```

Restart the dev server (`npm run dev`) after changing `.env`.

## 5. (Optional) Disable email confirmation for testing

By default, new sign-ups must confirm their email before signing in.

- To skip that in dev: **Authentication** → **Providers** → **Email** → turn off **Confirm email**.
- For production you can leave it on and users will get a confirmation link.

## 5b. Restrict to existing users only (no new sign-ups)

If you want only you (or people who already have an account) to use the app:

1. In Supabase: **Authentication** → **Providers** → **Email**.
2. Turn **off** “Enable email signup” (or “Allow new users to sign up”).
3. The app login page no longer shows a “Sign up” option; only “Sign in” is available. New accounts cannot be created from the app or via the API.

## 6. Deploy (Vercel)

In your Vercel project **Settings** → **Environment Variables**, add:

- `VITE_SUPABASE_URL` = your Project URL  
- `VITE_SUPABASE_ANON_KEY` = your anon public key  
- `VITE_GROQ_API_KEY` = your Groq key  

Redeploy so the build picks them up.

---

**Summary:** One Supabase project, one SQL migration, two env vars (URL + anon key). Data is stored in Postgres per user; login is email/password via Supabase Auth.
