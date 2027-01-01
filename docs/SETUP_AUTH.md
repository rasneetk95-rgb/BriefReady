# Setting Up Google Sign-In & Saved Audit History (Supabase)

BriefReady runs cleanly in **Guest Mode** when Supabase environment variables are not set (sign-in and history UI remain hidden, and nothing is persisted). Follow these steps to enable optional Google Sign-In and private, PII-masked audit history.

> **Security note:** BriefReady uses **only** your public Supabase URL and publishable/anon key (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Never add a Supabase `service_role` or secret key to `.env.local` or Vercel.

---

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com/) and click **New project**.
2. Choose your organization, give the project a name (e.g. `briefready`), set a strong database password, and pick the closest region.
3. Wait for the project to finish provisioning.

## 2. Run the Database Migration

1. In the Supabase dashboard, open **SQL Editor**.
2. Copy the entire contents of [`supabase/migrations/0001_audits.sql`](../supabase/migrations/0001_audits.sql).
3. Paste it into a new query and click **Run**.
4. Verify under **Table Editor** that `public.audits` exists with **RLS enabled** and four policies (`audits_select_own`, `audits_insert_own`, `audits_update_own`, `audits_delete_own`).

*(The migration is idempotent, so re-running it is safe.)*

## 3. Create a Google OAuth Client

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Navigate to **APIs & Services → OAuth consent screen**:
   - Configure the app name (`BriefReady`), user support email, and developer contact email.
   - Add scopes: `openid`, `email`, and `profile`.
   - If in **Testing** mode, add your test Google accounts under **Test users**.
3. Navigate to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Name: `BriefReady Supabase Auth`
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:3000`
     - `https://brief-ready-steel-rho.vercel.app`
   - Under **Authorized redirect URIs**, add your **Supabase Callback URL** (found in Supabase under **Authentication → Sign In / Providers → Google**):
     - `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. Click **Create** and copy the **Client ID** and **Client Secret**.

## 4. Enable Google Provider in Supabase

1. In Supabase, go to **Authentication → Sign In / Providers → Google**.
2. Toggle **Enable Sign in with Google** ON.
3. Paste the Google **Client ID** and **Client Secret**, then click **Save**.

## 5. Configure Site URL and Redirect URLs in Supabase

1. Go to **Authentication → URL Configuration**.
2. Set **Site URL** to:
   - Production: `https://brief-ready-steel-rho.vercel.app`
   - *(Or `http://localhost:3000` if testing only locally.)*
3. Under **Redirect URLs**, add both:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/**`
   - `https://brief-ready-steel-rho.vercel.app/auth/callback`
   - `https://brief-ready-steel-rho.vercel.app/**`
4. Save your changes.

## 6. Copy Your Public Supabase Keys

1. Go to **Project Settings → API Keys** (or **Settings → API**).
2. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (or legacy `anon` public key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## 7. Set Environment Variables Locally (`.env.local`)

Add these lines to your local `.env.local` (never commit this file):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
```

Restart `npm run dev` so Next.js picks up the updated environment variables.

## 8. Set Environment Variables on Vercel

1. Open your Vercel project → **Settings → Environment Variables**.
2. Add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Select the environments (**Production**, **Preview**, **Development** as needed) and click **Save**.
4. Trigger a redeploy so the new public variables are bundled into the build.

---

## Privacy Note

Anything saved to `public.audits` is masked by `src/lib/maskForStorage.ts` **both in the browser before upload and again on the server inside `/api/audits`**. Because PII masking is pattern-based (emails, phones, `@handles`, and explicit name labels such as `Name:` or `My name is`), bare names appearing without a label may not always be detected.
