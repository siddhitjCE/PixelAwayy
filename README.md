# Pixel Away

A quiet, turn-by-turn shared pixel art studio for two, built with Next.js (App Router), Tailwind CSS, and Supabase (Auth, Postgres, Realtime) for deployment on Vercel.

**Live site:** https://pixel-awayy.vercel.app/

## Architecture Overview

* **Database (`supabase/migrations/`)**: Postgres schema (`profiles`, `artworks`, sparse `pixels`, `pixel_history`), Row-Level Security policies, Realtime publication, and atomic `SECURITY DEFINER` RPCs (`create_artwork`, `claim_artwork_invite`, `commit_turn`, `expand_artwork_bounds`, `update_pixels_per_turn`).
* **Backend (`src/server/` & `src/app/api/`)**: Server-only Supabase SSR clients, Zod validators, domain services, and HTTP route handlers.
* **Frontend (`src/components/`, `src/hooks/`, `src/app/`)**:
  * `/` — Landing + Email/Password login & sign-up
  * `/arts` — Shared artworks hub & create/join flow
  * `/arts/[id]` — Extendable pan/zoom pixel sheet with turn staging, overwrite confirmation, mid-drawing turn-size adjustments, PNG export, and turn replay
  * `/invite/[code]` — Partner invite acceptance page

## Supabase & Vercel Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, paste and run `supabase/migrations/0001_init.sql`.
3. In **Authentication -> Providers -> Email**, verify Email is enabled (you can optionally toggle off **Confirm email** while testing).
4. In **Authentication -> URL Configuration**, add your Vercel URL (`https://pixel-awayy.vercel.app`) as **Site URL**, and `https://pixel-awayy.vercel.app/**` + `http://localhost:3000/**` under **Redirect URLs**.
5. Copy `Project URL` and `anon public` key from **Project Settings -> API** into:
   * Local dev: `.env.local` (see `.env.example`)
   * Vercel: **Project Settings -> Environment Variables** (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
6. Run locally:
   ```bash
   npm install
   npm run dev
   ```
