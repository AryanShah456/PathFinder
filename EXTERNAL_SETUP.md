# External Services & Platform Setup Guide

This guide walks through configuring every external platform required for **PathFinder**: **Supabase**, **Resend**, and **GitHub**, while keeping all API keys and sensitive credentials out of version control.

---

## 1. Supabase Setup (Database, Auth, Storage & Realtime)

### Step 1.1 — Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Choose an organization, enter a project name (e.g., `pathfinder-dev`), generate a strong database password, and pick the region closest to your users (e.g., **Middle East / Bahrain** or **EU Central**).
3. Wait for the project to finish provisioning.

### Step 1.2 — Run the Database Schema & RLS Script
1. In the left sidebar, open **SQL Editor** -> **New query**.
2. Copy the entire contents of `supabase/schema.sql` from this repository and paste it into the editor.
3. Click **Run**.
4. Verify in **Table Editor** that five tables exist:
   - `schools` (pre-populated with starter schools — edit or add your own here)
   - `profiles`
   - `opportunities`
   - `applications`
   - `messages`
5. Verify in **Storage** that a **private** bucket named `cvs` was created (`Public` badge should be **OFF**).

### Step 1.3 — Configure Authentication URLs
1. Go to **Authentication** -> **URL Configuration**.
2. Set **Site URL** to:
   ```
   http://localhost:3000
   ```
3. Under **Redirect URLs**, add:
   ```
   http://localhost:3000/auth/callback
   http://localhost:3000/reset-password
   ```
4. *(Optional for local dev testing)* Under **Authentication** -> **Providers** -> **Email**, you can temporarily toggle **Confirm email** OFF if you want to create test student/parent accounts immediately without confirming emails. Turn it back ON before launching to real users.

### Step 1.4 — Copy Your Supabase API Keys
1. Go to **Project Settings** -> **API**.
2. Copy the following values into your local `.env.local` file (never into tracked code):
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable / `anon` key** -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **`service_role` secret key** -> `SUPABASE_SERVICE_ROLE_KEY`

> **Important Security Note:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`, and never expose it in client-side code. It bypasses Row-Level Security and is strictly restricted to server-only API routes in this project.

### Step 1.5 — Verify Realtime Is Enabled
`supabase/schema.sql` automatically adds `messages` and `applications` to the `supabase_realtime` publication. To double-check:
1. Go to **Database** -> **Publications** -> click `supabase_realtime`.
2. Confirm both `public.messages` and `public.applications` are toggled ON.

---

## 2. Resend Setup (Transactional Emails & Custom Auth SMTP)

PathFinder uses **Resend** in two places:
1. **Application notifications** (sent by our Next.js server routes when a student applies or when a parent accepts/declines an application).
2. **Supabase Auth emails** (optional but recommended: replaces Supabase's strict 2-email/hour built-in mailer for signup confirmation and password resets).

### Step 2.1 — Create a Resend API Key
1. Sign up or log in at [resend.com](https://resend.com).
2. Go to **API Keys** -> **Create API Key**.
3. Name it `pathfinder-dev`, set permission to **Sending access**, and copy the key (`re_...`).
4. Paste it into `.env.local`:
   ```env
   RESEND_API_KEY=re_your_resend_api_key_here
   RESEND_FROM_EMAIL=PathFinder <onboarding@resend.dev>
   ```

> **Dev Testing Note:** While using Resend's default sandbox sender (`onboarding@resend.dev`), Resend only delivers emails to the email address registered on your Resend account. For testing with multiple student/parent email addresses, verify a custom domain in Step 2.2.

### Step 2.2 — Verify Your Custom Domain (Required Before Public Launch)
1. In Resend, go to **Domains** -> **Add Domain** (e.g., `mail.yourdomain.com`).
2. Add the **SPF**, **DKIM**, and **MX/DMARC** DNS records Resend provides to your domain registrar (Cloudflare, Namecheap, GoDaddy, etc.).
3. Wait for the status in Resend to show **Verified**, then update `.env.local`:
   ```env
   RESEND_FROM_EMAIL=PathFinder <noreply@mail.yourdomain.com>
   ```

### Step 2.3 — Connect Resend as Supabase Custom SMTP (Recommended)
1. In **Supabase Dashboard**, go to **Project Settings** -> **Authentication** -> **SMTP Settings**.
2. Toggle **Enable Custom SMTP** ON and enter:
   - **Sender email**: `noreply@mail.yourdomain.com` (must match your verified Resend domain)
   - **Sender name**: `PathFinder`
   - **Host**: `smtp.resend.com`
   - **Port number**: `465`
   - **Username**: `resend`
   - **Password**: Your Resend API key (`re_...`)
3. Save changes and send a test password reset email from `/login` to confirm delivery.

---

## 3. GitHub Repository Setup & Secret Protection

### Step 3.1 — Initialize Git & Verify `.gitignore`
1. Inside the `pathfinder` folder, initialize Git:
   ```bash
   git init
   ```
2. Create your local `.env.local` from `.env.example` and paste your real keys.
3. Run `git status` and **confirm `.env.local` is NOT listed** (it is blocked by `.gitignore`).
4. Commit and push to your GitHub repository:
   ```bash
   git add .
   git commit -m "Initial PathFinder v2 build"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

### Step 3.2 — Enable GitHub Secret Scanning
1. On GitHub, open your repository -> **Settings** -> **Code security and analysis**.
2. Enable **Secret scanning** and **Push protection**. GitHub will automatically block any accidental push containing a Supabase service key or Resend API key.

### Step 3.3 — Rotate Any Previously Committed Keys
If your older prototype repository previously committed a Supabase URL/key (such as in `supabase-config.js`) or any other key to a public GitHub repo:
1. Rotate keys in **Supabase Dashboard** -> **Project Settings** -> **API** (or create a fresh Supabase project for v2).
2. If any Resend key was ever pasted into code or chat logs, revoke it in **Resend** -> **API Keys** and generate a new one.

---

## 4. Local Dev Verification Checklist

1. Run `npm install` and `npm run dev`.
2. Open `http://localhost:3000/login`.
3. Create a **Parent** account -> complete `/onboarding` -> post one **Internship** and one **Job Shadowing** opportunity.
4. Open an incognito window -> create a **Student** account at the **same school** -> confirm both opportunities appear -> apply with a PDF CV -> verify the parent receives the Resend email (or console log in dev mode) and can open the signed CV link.
5. Create a second **Student** account at a **different school** -> confirm only **Job Shadowing** appears (school-scoped Internship is hidden by PostgreSQL RLS).
6. Accept the first student's application -> verify the student receives the acceptance email and real-time status update.
