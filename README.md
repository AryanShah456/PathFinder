# PathFinder

PathFinder is a full-stack student internship and job shadowing platform that connects high school students with opportunities hosted by parents and community professionals.

Built from the ground up with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase** (PostgreSQL, Auth, Realtime, Private Storage), and **Resend** (server-side transactional email).

## Key Features

- **Role-Based Portals**: Dedicated dashboards and server-enforced access control for **Students** (`/student/*`) and **Parents / Hosts** (`/parent/*`).
- **School-Scoped Internships**: Database-level Row-Level Security (RLS) restricts **Internship** listings exclusively to students at the posting parent's school while keeping **Job Shadowing** open across all schools.
- **Private CV Storage & Signed URLs**: Student CVs are validated server-side (PDF magic-byte check, 5 MB limit) and stored in a **private** Supabase Storage bucket. Hosts access CVs via short-lived (5-minute) signed URLs.
- **Multi-Spot Auto-Close**: Listings remain open until the number of accepted applicants reaches the listing's configured `spots` count, and hosts can manually open, close, or delete their listings at any time.
- **Real-Time Messaging & Status Updates**: Powered by Supabase Realtime for live 1-on-1 messaging (with an on-platform safeguarding reminder when phone numbers or emails are typed) and instant application status updates.
- **Transactional Emails via Resend**: Server-only email notifications alert hosts when a student applies and notify students when their application is accepted or declined.n

## Architecture Overview

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend & Routing | Next.js 14 (App Router), React 18, Tailwind CSS | Role-based UI, responsive dark theme, SSR layouts |
| Middleware & Auth | `@supabase/ssr` + `src/middleware.ts` | Cookie-based session refresh, route & role protection |
| Server API Routes | Next.js Route Handlers (`src/app/api/*`) | PDF validation, private CV signed URLs, Zod validation, Resend email triggers |
| Database & Security | Supabase PostgreSQL + Row-Level Security | `schools`, `profiles`, `opportunities`, `applications`, `messages` |
| File Storage | Supabase Storage (private `cvs` bucket) | Per-user folder isolation (`{student_id}/{timestamp}.pdf`) |
| Transactional Email | Resend (`src/lib/email/resend.ts`) | Server-only HTML notifications + optional Supabase Custom SMTP |

## Quick Start (Local Development)

### Prerequisites

- **Node.js 18.18+** (or Node 20 LTS) and **npm 9+**
- A **Supabase** project (see `EXTERNAL_SETUP.md`)
- A **Resend** account for email notifications (optional during initial UI testing; falls back to console logging if omitted)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example environment file to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your credentials inside `.env.local`:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
RESEND_API_KEY=re_your_resend_api_key
RESEND_FROM_EMAIL=PathFinder <onboarding@resend.dev>
```

### 3. Initialize the Supabase Database

Open your Supabase project's **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**. This creates all tables, indexes, RLS policies, the private `cvs` storage bucket, Realtime publications, and starter schools.

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available npm Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the local Next.js development server on port `3000` |
| `npm run typecheck` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Runs Next.js ESLint checks |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Runs the production build locally |

## Secret & Git Security Rules

- `.env.local` and all `.env*` files are ignored by `.gitignore` and **must never** be committed to Git.
- Only `.env.example` (with placeholder values) is tracked in Git.
- `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY` are **never** prefixed with `NEXT_PUBLIC_` and are only imported inside modules protected by `import 'server-only'`.
- Before pushing to GitHub, verify no secrets are staged:

```bash
git status
```

Confirm `.env.local` does not appear in the list of tracked or staged files.

## External Platform Setup

For complete step-by-step instructions on configuring **Supabase** (Database, Auth, Storage, Realtime, Custom SMTP), **Resend** (API keys & domain DNS), and **GitHub** (secret protection & key rotation), see **[EXTERNAL_SETUP.md](./EXTERNAL_SETUP.md)**.
