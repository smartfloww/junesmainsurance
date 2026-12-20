# Implementation Report

**Project:** Jun Esma Financial Adviser website — static HTML site migrated to a
production-ready Next.js + Supabase application.
**Date:** December 2026

---

## 1. What was implemented

### Public website (design preserved from the original)
- **All six pages rebuilt in Next.js 16 App Router** with the original stylesheet ported
  nearly verbatim (`src/app/globals.css`): same navy/brass/cream palette, Georgia serif
  headings, sticky header, reveal-on-scroll animation, and fully responsive behavior
  (the original's mobile menu, trust strip and grid collapse rules are unchanged).
- **Home** (`/`) — hero with profile photo + artwork from Supabase, trust strip,
  "why protection comes first", **featured plans (max 3, admin-chosen, dynamically
  ordered)**, audience band, adviser stats, process, shared CTA.
- **Plans** (`/plans`) — all published plans from Supabase. The old comparison table was
  deliberately **not** recreated (per requirements).
- **Plan detail** (`/plans/[slug]`) — dynamic hero image (16:9), heading, tagline,
  short description, "often considered by", key points (each with an optional custom
  tagline, falling back to a shared default), full description, and the **shared,
  non-editable consultation CTA** at the bottom of every plan.
- **About** (`/about`) — profile photo, heading and both intro paragraphs editable in
  the admin (site_settings); credential grid kept as in the original.
- **Blog** (`/blog`, `/blog/[slug]`) — renamed from "Insights"; only published posts are
  publicly listed (enforced by both the query and RLS). Post pages render the fixed
  structure: cover image, heading, tagline, opening description, exactly one media block
  (image or video), optional continued writing.
- **Book** (`/book`) — renamed from "Schedule a Consultation"; the old 6-field mailto
  form was **completely replaced** with exactly five fields: Full Name, Date of Birth,
  Mobile Number, Email, Purpose of Insurance (textarea). No time selection, no topic
  picker, no calendar.
- 404 page, per-page metadata/titles, clean URLs, Next.js image optimization for
  Supabase-hosted media.

### Consultation request system
- Submission flow: **validate (Zod, client + server) → save to Supabase (service-role
  insert, status "New") → email admin + visitor → success/error message**. A failed save
  never shows success; the submit button is disabled while pending to block duplicates.
- Emails via **Resend** REST API (server-side only): detailed admin notification with a
  dashboard link, and a friendly visitor confirmation. Email failure never loses a saved
  request (logged server-side).
- Admin view: all requests with Full Name, DOB, Mobile, Email, Purpose, Submission date,
  Status; status filter buttons; per-row status dropdown (New / Contacted / Cancelled)
  with optimistic UI; stat cards for total / new / contacted / cancelled.

### Admin authentication & authorization
- Supabase email+password login only (`/admin/login`): no registration, no forgot
  password, no 2FA.
- Every valid Supabase Auth user can use the dashboard; there is no admin allowlist.
  The proxy and layout redirect signed-out visitors, server actions verify the
  Supabase user, and RLS limits dashboard data and writes to authenticated users.
- Keep public Supabase Auth sign-ups disabled if accounts should only be created
  manually in the Supabase dashboard.
- The service-role key is only imported by `server-only` modules and never shipped to
  the browser.

### Plans management
- Add / edit / delete (with confirm), publish/unpublish, reorder (up/down buttons),
  featured toggle (database trigger hard-limits featured plans to 3), display order.
- All 9 required fields incl. hero image; **key points editor** with add/edit/delete/
  reorder, per-point main text + optional custom tagline (shared default when blank),
  variable count per plan; word counter on the full description (500-word guidance).

### Blog management
- Create / edit / delete (with confirm), publish/unpublish (with cover-image guard),
  draft support; fixed structure with **exactly one media block** — image or video;
  publication, creation and update timestamps (DB triggers keep `updated_at` current).

### Media management (Supabase Storage, bucket `website-media`)
- Folders: `profile/`, `home/`, `plans/`, `blog/`.
- **Sharp pipeline:** every uploaded image is validated (JPEG/PNG/WebP/AVIF, ≤ 12 MB),
  EXIF-rotated, resized + center-cropped to its slot (plan hero & blog images 16:9,
  profile 1:1, home artwork 5:6) and converted to WebP. The layout is protected from
  any upload dimensions.
- Videos: MP4/WebM ≤ 100 MB, stored in `blog/`, played via a responsive native player.
- Replacement & cleanup: when media is replaced or removed, the DB reference is updated
  and the old file is deleted **only if no other row still references it** (checked
  across plans/blog_posts/site_settings). Paths live in the database, never hardcoded.

### Database (`supabase/migration.sql`, runs on a fresh project)
- 5 application tables: `consultation_requests`, `plans`, `plan_key_points` (FK cascade),
  `blog_posts`, and `site_settings` (singleton row).
- UUID PKs, status/media-type CHECK constraints, FK cascade delete for key points,
  `updated_at` triggers, targeted indexes, featured-limit trigger (max 3).
- **RLS enabled on every table with real policies:** public SELECT for published plans,
  their key points, published posts and public site settings; authenticated users can
  manage dashboard data; consultation requests have **no public INSERT policy at all** —
  submissions flow only through the validated server action using the service-role key;
  drafts and unpublished plans are invisible to the public.
- Seed data: 3 complete demo plans (each with 4 key points, all featured in order),
  1 published demo blog post (image media block), site settings row — with storage
  paths matching the 7 provided dummy images in `dummy-media/`.

## 2. What was tested (verified here, without live Supabase credentials)

| Check | Result |
| --- | --- |
| `tsc --noEmit` full typecheck | ✅ 0 errors |
| `next build` production build (all 18 routes) | ✅ compiles; all routes listed |
| Production server smoke test — HTTP status of every public + admin route | ✅ 200s; `/admin` → 307 to login; unknown plan/post → 404 |
| Rendered HTML content checks (hero copy, empty states, login form) | ✅ |
| Validation schema behavior (10 cases: bad email, future/ancient DOB, bad mobile, short/long purpose, missing fields) | ✅ 10/10 |
| SQL migration static consistency (tables vs INSERT columns/tuple arity, policy dupes, RLS enabled everywhere, trigger functions defined, seed paths = dummy-media files) | ✅ 5 tables, 19 policies, 2 functions, 7 media paths consistent |
| DOM design verification (Playwright): brand colors, serif h1, sticky header, nav labels, navy CTA/footer, brass eyebrows, correct homepage section count (8, same as original), no comparison table on /plans, book form = exactly the 5 required fields, mobile menu toggle behavior | ✅ 22/22 substantive checks |
| Responsive overflow: no horizontal scrolling at 390px on all five public pages | ✅ |
| `admin-list`-style empty states render for unconfigured Supabase | ✅ |

## 3. Implemented but requiring live Supabase credentials to verify

- Real data flows (plans/blog/settings rendering from a live database; seed display).
- Login with a real Supabase Auth user and authenticated access against live Auth.
- Actual RLS policy evaluation on live PostgREST (policies are written and statically
  reviewed, but row-policy behavior can only be truly exercised against Supabase).
- Storage upload/replace/delete against the `website-media` bucket (Sharp pipeline was
  verified locally for image processing correctness; bucket operations need the real
  project).
- Consultation submission end-to-end (DB insert path is code-reviewed; live insert,
  admin email and visitor email need real Supabase + Resend credentials).
- Featured-plan ordering with live data.

## 4. Requiring external email configuration

- `RESEND_API_KEY`, a verified `RESEND_SENDER_EMAIL`, `RESEND_SENDER_NAME`, and
  `ADMIN_NOTIFICATION_EMAIL` must be set — see README sections 5 and 9.

## 5. Not implemented / limitations

- **Video transcoding** is not implemented (ffmpeg-based transcoding was out of scope);
  videos are stored as uploaded (MP4/WebM, ≤ 100 MB) and streamed via a native player.
- **Resend** is implemented for transactional email; real delivery requires valid Resend
  credentials and a verified sender.
- **No request deletion in the admin UI** (intentional, to preserve an audit trail; a
  DELETE policy exists in SQL should it ever be needed via the SQL Editor).
- The profile photo upload crops to 1:1 (per the suggested ratios); the homepage hero
  displays it at 3:4 via CSS `object-fit`, matching the original design, so extreme
  compositions may be cropped visually.
- The original static site's plan-detail CSS classes (`.detail-*`, `.detail-points`)
  were missing from its stylesheet — the new dynamic plan pages add equivalent styles in
  the same visual language.
- No automated end-to-end tests are included in the repo (no test runner was set up);
  verification was done via the scripted checks listed in section 2, which are included
  under `scripts/` of the workspace (not shipped in the ZIP, which contains only the
  application).

## 6. Security summary

- Service-role key: server-only (`server-only` import guard), never in client bundles.
- RLS on every application table; dashboard reads and writes require an authenticated
  Supabase user. All users with dashboard access can manage all site data.
- Consultation data: zero public read access; inserts only via the validated server
  action; status changes only via authenticated server action + RLS.
- Uploads validated server-side (MIME + size) and re-encoded with Sharp; arbitrary
  file execution is impossible (WebP re-encode; videos constrained to MP4/WebM).
- Admin routes are `noindex` + gated by the proxy, the layout, each server action, and
  RLS. Deleted/replaced media is removed from Storage only when unreferenced.
