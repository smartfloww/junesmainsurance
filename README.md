# Jun Esma Website — Next.js + Supabase

Production website for **Engr. Jun Esma, Financial Adviser**, migrated from the original
static HTML/CSS/JS site. The public design (navy, gold/brass, cream, serif headlines) is
preserved from the original; everything behind it is now dynamic and managed through a
built-in admin dashboard.

**Public pages**

| Page | URL | Source |
| --- | --- | --- |
| Home | `/` | Featured plans, profile photo, artwork and contact details from Supabase |
| Plans | `/plans` | All published plans, each with its own detail page |
| Plan detail | `/plans/[slug]` | Heading, tagline, hero image, key points, full description, shared CTA |
| About | `/about` | Editable profile photo, heading and paragraphs |
| Blog | `/blog` | Published posts only |
| Blog post | `/blog/[slug]` | Fixed structure: cover, heading, tagline, opening, one media block, continued writing |
| Book | `/book` | Five-field consultation inquiry form |

**Admin dashboard** (at `/admin`) manages consultation requests, plans, key points, blog
posts and site settings — no coding knowledge needed.

---

## 1. What is used

- **Next.js 16** (App Router, React 19, TypeScript) — public site + admin dashboard in one app
- **Supabase** — PostgreSQL database, authentication, Storage (media files)
- **Sharp** — automatic image resizing/cropping/WebP conversion on upload
- **Brevo** — transactional email (consultation notifications and confirmations)
- **Zod** — form and upload validation

## 2. Project structure

```
├── README.md
├── .env.example              # Environment variable template (copy to .env.local)
├── package.json
├── next.config.ts
├── tsconfig.json
├── supabase/
│   └── migration.sql         # Complete database migration + seed data
├── dummy-media/              # Placeholder images for the initial content
│   ├── profile/jun-esma-headshot.webp
│   ├── home/home-artwork.webp
│   ├── plans/*.webp
│   └── blog/*.webp
└── src/
    ├── proxy.ts              # Route protection for /admin (Next 16 "middleware")
    ├── middleware note: proxy.ts is the Next.js 16 convention
    └── app/
        ├── layout.tsx        # Root layout
        ├── globals.css       # Ported original stylesheet + admin styles
        ├── not-found.tsx     # 404 page
        ├── (site)/           # PUBLIC WEBSITE
        │   ├── layout.tsx    # Header, footer, reveal-on-scroll
        │   ├── page.tsx      # Home
        │   ├── plans/        # Plans list + [slug] detail
        │   ├── about/
        │   ├── blog/         # Blog list + [slug] post
        │   └── book/         # Consultation form + server action
        └── admin/             # ADMIN DASHBOARD
            ├── login/
            └── (dashboard)/   # Protected: overview, consultations, plans, blog, settings
```

Shared code lives in `src/lib/`: Supabase clients, authorization, validation, media
processing, email, types, queries.

## 3. Required software

- **Node.js 20.9 or newer** (Node 22/24 recommended) — https://nodejs.org
- A **Supabase project** (free tier works) — https://supabase.com
- A **Brevo account** for transactional email — https://www.brevo.com

## 4. Install dependencies

Open a terminal in the extracted project folder and run:

```bash
npm install
```

## 5. Configure environment variables

Copy the template and fill in real values:

```bash
cp .env.example .env.local
```

| Variable | Where it comes from |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → Project API keys → `anon` / `public` |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page → `service_role` (secret — server only, never commit) |
| `BREVO_API_KEY` | Brevo Dashboard → SMTP & API → API keys |
| `BREVO_SENDER_EMAIL` | Sender email configured and verified in Brevo, e.g. `notifications@yourdomain.com` |
| `BREVO_SENDER_NAME` | Display name shown to recipients, e.g. `Engr. Jun Esma` |
| `ADMIN_NOTIFICATION_EMAIL` | The inbox that receives new-request notifications (e.g. `junesma2020@gmail.com`) |
| `NEXT_PUBLIC_SITE_URL` | Your site's public URL, used in email links (no trailing slash) |

`.env.local` is git-ignored. For production, set the same variables in your host's
environment settings (Vercel → Project → Settings → Environment Variables, for example).

> **Important:** also update the `hostname` in `next.config.ts` — replace
> `<your-supabase-project-id>.supabase.co` with your real Supabase hostname so the Next.js
> image optimizer is allowed to serve your Storage images.

## 6. Run the SQL migration

1. Open your Supabase project dashboard.
2. Go to **SQL Editor** → **New query**.
3. Open `supabase/migration.sql` from this project, copy **the entire file**, paste it
   into the editor and click **Run**.
4. You should see "Success. No rows returned". This creates:
   - Application tables (`plans`, `plan_key_points`, `blog_posts`,
     `consultation_requests`, `site_settings`) with constraints, indexes and triggers.
   - Row Level Security policies that allow public reads where appropriate and
     dashboard access for any authenticated Supabase user.
   - The **3 seeded demo plans** (with key points), **1 published demo blog post** and
     **site settings**.

The file is safe to run on a fresh project. Running it a second time resets the
application tables (drops and recreates them), so use it once per project.

## 7. Create the Storage bucket

1. In Supabase, open **Storage** → **New bucket**.
2. Name it exactly `website-media` (lowercase, with the hyphen).
3. Keep **Public bucket** switched ON (the website must read images and videos
   without signing in). If your dashboard shows an "Allow public access" toggle,
   enable it so files get public URLs.
4. Recommended: under the bucket's settings, limit the max file size (e.g. 100 MB)
   to match the app's video limit.

> Uploads, replacements and deletions through the admin dashboard are authorized
> server-side; the public key only grants *read* access.

## 8. Upload the dummy media files

SQL seeds store **paths**, not files — upload the actual files once so the initial content
can display its images.

1. Make sure you created the `website-media` bucket in the previous step.
2. In the project folder, open `.env.local` and fill these two values with your Supabase
   project's values:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-secret-service-role-key
   ```

   Find both in **Supabase Dashboard → Project Settings → API**. Use the secret
   `service_role` key (or the newer secret key) for `SUPABASE_SERVICE_ROLE_KEY`. Keep it
   only in `.env.local`; never put it in website code or commit it to Git. The `.env.local`
   file is ignored by Git.
3. In a terminal opened at the project folder, run:

   ```bash
   npm run upload:media
   ```

The script uploads every supported image or video file under `dummy-media/`, keeping its
subfolders and filename (for example, `dummy-media/plans/example.webp` becomes
`plans/example.webp` in the bucket). It can be run again safely; it replaces files at the
same paths. After uploading, the homepage, plan pages and demo blog post can display the
placeholder media. Replace it with real media through the admin dashboard when ready.

## 9. Configure email (Brevo)

1. In Brevo, configure and verify the sender email or domain you want to send from.
2. Create an API key under **SMTP & API → API keys** and set `BREVO_API_KEY`.
3. Set `BREVO_SENDER_EMAIL` to the verified sender address and `BREVO_SENDER_NAME`
   to the display name recipients should see.
4. Set `ADMIN_NOTIFICATION_EMAIL` to the inbox that should be notified of new requests.

Two emails are sent for every consultation request: a detailed notification to the
administrator and a friendly confirmation to the visitor. If email delivery temporarily
fails, the request is still saved — the failure is logged server-side, never shown to the
visitor as a fake success.

## 10. Create dashboard user accounts

Authentication is email + password. There is no registration or password-reset page in
the website, and no separate admin allowlist. **Any user account in Supabase Auth can sign
in and has full dashboard access.**

1. In Supabase, open **Authentication → Users → Add user**.
2. Create a user with the email and password they should use. Confirm the account if
   Supabase email confirmation is enabled.
3. They can sign in at `/admin/login`; no SQL step or UID allowlist entry is needed.

Repeat these steps for every person who needs dashboard access. Every such user can view
consultation requests and edit all plans, blog posts, media and site settings. To remove
their access, delete or disable their Supabase Auth account.

There is no sign-up form in this website. If you want accounts to be created only by you
in the Supabase dashboard, disable public sign-ups in the Supabase Auth settings too.

## 11. Run the website locally

```bash
npm run dev
```

Open http://localhost:3000 — the public site. The admin dashboard is at
http://localhost:3000/admin.

## 12. Create a production build

```bash
npm run build
npm start
```

`npm run build` also runs the TypeScript check; the app must compile with no errors.
You can run the type check alone with:

```bash
npm run typecheck
```

## 13. Deploy to production

Any Node.js host works. The simplest options:

**Vercel (recommended)**

1. Push this project to a GitHub repository.
2. On https://vercel.com, **Add New → Project** and import the repository.
3. In **Environment Variables**, add every variable from `.env.example` with production
   values (public URL = your deployed domain).
4. Deploy. Then set `NEXT_PUBLIC_SITE_URL` to the final domain and redeploy once so
   email links use the right URL.

The `npm start` command uses Railway's injected `PORT` value. If you set a custom Start
Command in Railway, use `npm start` so the app listens on the port Railway assigned.

**Self-hosted (VPS, etc.)**

```bash
npm install
npm run build
npm start   # serves on port 3000; put Nginx/Caddy in front for HTTPS
```

After deploying, also update `next.config.ts` (`remotePatterns` hostname) if you haven't
already, so `next/image` serves Supabase-hosted photos.

## 14. Security summary

- **RLS on every table** with real policies; the anon key can only read published
  content and site settings — never consultation requests (no read policy for the
  public at all), never drafts, never unpublished plans.
- **Consultation submissions** go through a server action that validates with Zod and
  inserts with the service-role key. The public has no direct INSERT path.
- **Dashboard access**: any valid signed-in Supabase user can access `/admin` and manage
  all content and consultation records. Keep public sign-ups disabled if accounts should
  only be created by you in Supabase Auth.
- The **service-role key** is only read in server code (`server-only` guard) and never
  shipped to the browser.
- `/admin` routes are `noindex`, behind the auth gate in `src/proxy.ts`, re-checked in
  the admin layout, and re-checked again in every server action.
- Uploads are validated (type + size), images re-processed with Sharp, videos limited to
  MP4/WebM ≤ 100 MB.
- Admin actions confirm before deleting; replaced media files are removed from Storage
  only when no record still references them.

## 15. Could not be completed / limitations

- **Email provider**: Brevo transactional email is implemented through
  `src/lib/email.ts`; the interface exposes `sendAdminNotification` and
  `sendVisitorConfirmation`.
- **Video transcoding is not implemented**: videos are stored and played as uploaded
  (MP4/WebM only, ≤ 100 MB). Server-side transcoding would require ffmpeg on the host.
- **Consultation requests cannot be deleted from the UI** (by design, to keep an audit
  trail; a delete policy exists at the database level if you ever need it via SQL).
- **Homepage hero portrait/about photo aspect**: the profile photo slot is cropped to
  1:1 for uploads through Settings; the public hero still displays it at 3:4 via CSS
  `object-fit` (unchanged from the original design), so faces near the very top or
  bottom edge of a square upload may be slightly cropped on the page.
- The original static site's per-page CSS classes for plan detail pages (`.detail-*`)
  were missing from its stylesheet; equivalent styles were added in the site's visual
  language so the dynamic detail pages match the rest of the design.
