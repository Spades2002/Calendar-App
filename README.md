# Little Doors

A mobile-first, personalised 31-door enchanted December calendar that you make and send to someone you love. Built with React, TypeScript, Vite, Tailwind CSS, and Supabase (Auth, Postgres, Storage, and Edge Functions), ready to host completely free on **Supabase** and **Cloudflare Pages**.

## What is included

- **Creator studio**: Sign in with email and password, set the recipient's and sender's names, fill 31 doors with automatic saving, compress photos automatically, upload videos (up to 25 MB) and voice notes (up to 5 MB) or record voice notes in your browser, craft keepsake vouchers, check storage used, preview all 31 doors unlocked, and create a private unguessable link. Doors stay editable even after sending.
- **Recipient experience**: No account or app store required. Opens to a wax-sealed envelope (*"Someone has made something for you"*), reveals *"For [name]"* and *"made by [sender]"* with 31 doors and a large gold *"Graduation day"* Door 18.
- **Midnight unlocking in her time zone**: Detects her time zone once via `Intl` on first open and locks it on the server. Each door `N` unlocks at `00:00` on `N December 2026` using server time (never the device clock), refreshing automatically at midnight and when reopened.
- **Security & privacy**: Strict Row Level Security on Postgres and a private `calendar-media` storage bucket. Recipients only receive unlocked content and 5-minute signed media URLs through the `recipient-calendar` Edge Function.
- **Installable PWA**: Works standalone on iPhone and Android home screens, reopening her calendar directly.

---

## Step-by-step free deployment (Supabase + Cloudflare Pages)

### Part 1: Set up Supabase (Free Tier)

1. **Create a free Supabase project**
   - Go to [supabase.com](https://supabase.com) and sign in.
   - Click **New project**, pick a name (for example `little-doors`), set a database password, choose a region close to you, and click **Create new project**.

2. **Turn on Email & Password sign-in**
   - In your Supabase dashboard, open **Authentication → Providers → Email**.
   - Make sure **Enable Email provider** is turned on.
   - *(Optional for quick testing)*: If you do not want creators to verify email links before signing in, turn off **Confirm email** under **Authentication → Sign In / Providers → Email**.

3. **Run the database & storage SQL migration**
   - Open **SQL Editor** in the left sidebar of Supabase and click **New query**.
   - Open `supabase/migrations/001_initial_schema.sql` from this repository, copy its entire contents, paste it into the SQL Editor, and click **Run**.
   - This creates:
     - `public.calendars` and `public.doors` tables with automatic door seeding (then run `002_31_doors.sql` for 31 doors)
     - Row Level Security policies so creators can only access their own calendars
     - A private `calendar-media` storage bucket (25 MB file cap) with folder-scoped storage policies

4. **Deploy the `recipient-calendar` Edge Function**
   - Install the [Supabase CLI](https://supabase.com/docs/guides/cli) if you do not already have it:
     ```bash
     npm install -g supabase
     ```
   - Log in and link your project (your project reference ID is in **Project Settings → General**):
     ```bash
     supabase login
     supabase link --project-ref YOUR_PROJECT_REF
     ```
   - Deploy the Edge Function with JWT verification disabled (because recipients open their private link without signing into an account, and the function verifies the unguessable `share_token` itself):
     ```bash
     supabase functions deploy recipient-calendar --no-verify-jwt
     ```
   - *(Supabase automatically injects `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into your deployed Edge Function.)*

5. **Copy your public Supabase keys**
   - In Supabase, go to **Project Settings → API** (or **Data API / API Keys**).
   - Copy:
     - **Project URL** (`https://xxxxx.supabase.co`)
     - **anon / public key**

---

### Part 2: Run locally (optional)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```

---

### Part 3: Deploy free on Cloudflare Pages

1. **Push this project to GitHub** (or build locally with `npm run build`).
2. **Create a Pages project in Cloudflare**
   - Log in to [dash.cloudflare.com](https://dash.cloudflare.com) (free plan).
   - Go to **Workers & Pages → Create → Pages → Connect to Git**.
   - Select your repository.
3. **Configure build settings**
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. **Add your environment variables**
   - Under **Settings → Environment variables** (Production and Preview), add:
     - `VITE_SUPABASE_URL` = your Supabase Project URL
     - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
5. **Deploy**
   - Click **Save and Deploy**. Cloudflare Pages builds `dist/` and serves `public/_redirects` automatically so private links like `https://your-site.pages.dev/c/<token>` work on every refresh and home-screen launch.

6. **Update Supabase Auth redirect URLs**
   - Back in Supabase under **Authentication → URL Configuration**, set **Site URL** to your Cloudflare Pages URL (`https://your-site.pages.dev`) and add `https://your-site.pages.dev/**` to **Redirect URLs**.

---

## Free-tier limits built into the app

- **Photos**: Automatically resized and compressed in the browser before uploading.
- **Videos**: Maximum **25 MB** per clip.
- **Voice notes**: Maximum **5 MB** per clip.
- **Storage counter**: Shown inside the calendar editor against Supabase's 1 GB free storage allowance.
