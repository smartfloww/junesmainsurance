-- =============================================================================
-- Jun Esma Financial Adviser Website — Supabase Migration
-- =============================================================================
-- Run this file ONCE in the Supabase SQL Editor (Dashboard -> SQL Editor ->
-- New query -> paste everything -> Run).
--
-- It is written for a FRESH Supabase project. It:
--   1. Creates the application tables, constraints, indexes and triggers.
--   2. Enables Row Level Security and creates real policies.
--   3. Seeds 3 dummy plans (+ key points), 1 dummy blog post and site settings.
--
-- Re-running this file drops and recreates the application tables
-- (any consultation requests and admin edits will be lost).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Clean up from any previous run (fresh projects can skip this section)
-- ---------------------------------------------------------------------------
drop table if exists public.plan_key_points cascade;
drop table if exists public.blog_posts cascade;
drop table if exists public.consultation_requests cascade;
drop table if exists public.plans cascade;
drop table if exists public.site_settings cascade;
-- Remove these objects if resetting an earlier version that used an allowlist.
drop table if exists public.admin_users cascade;

drop function if exists public.set_updated_at();
drop function if exists public.enforce_featured_plan_limit();
drop function if exists public.is_admin();

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  date_of_birth date not null,
  mobile_number text not null,
  email text not null,
  purpose_of_insurance text not null,
  status text not null default 'New'
    constraint consultation_requests_status_check
    check (status in ('New', 'Contacted', 'Cancelled')),
  created_at timestamptz not null default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  hero_image_path text,
  heading text not null,
  tagline text not null,
  short_description text not null,
  often_considered_by text not null,
  full_description text not null,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_key_points (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  point_text text not null,
  custom_tagline text,
  display_order integer not null default 0
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  cover_image_path text,
  heading text not null,
  tagline text not null,
  opening_description text not null,
  media_type text
    constraint blog_posts_media_type_check
    check (media_type in ('image', 'video')),
  media_path text,
  continued_writing text,
  status text not null default 'draft'
    constraint blog_posts_status_check
    check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Single-row table holding shared, publicly displayed website information.
-- id is fixed to true so at most one row can exist.
create table public.site_settings (
  id boolean primary key default true
    constraint site_settings_singleton check (id),
  profile_photo_path text,
  home_artwork_path text,
  adviser_name text not null default 'Engr. Jun Esma',
  adviser_role text not null default 'Financial Adviser',
  phone_number text not null default '0998 077 0277',
  email_address text not null default 'junesma2020@gmail.com',
  facebook_url text not null default 'https://facebook.com/engrjunesma',
  about_heading text not null default 'Experience Matters. So Does Listening.',
  about_paragraph_1 text not null default '',
  about_paragraph_2 text not null default '',
  default_key_point_tagline text not null default 'Key points to review',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------
create index consultation_requests_created_at_idx on public.consultation_requests (created_at desc);
create index consultation_requests_status_idx on public.consultation_requests (status);
create index plans_display_order_idx on public.plans (display_order);
create index plans_is_featured_idx on public.plans (is_featured) where is_featured;
create index plan_key_points_plan_order_idx on public.plan_key_points (plan_id, display_order);
create index blog_posts_status_published_at_idx on public.blog_posts (status, published_at desc);

-- A request may be finalized once. The separate additive migration in
-- supabase/migrations applies the same guard to an existing database safely.
create function public.prevent_final_consultation_status_change()
returns trigger
language plpgsql
as $$
begin
  if old.status in ('Contacted', 'Cancelled') and new.status <> old.status then
    raise exception 'A finalized consultation request cannot change status.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger consultation_requests_final_status
  before update of status on public.consultation_requests
  for each row execute function public.prevent_final_consultation_status_change();

-- ---------------------------------------------------------------------------
-- 3. Helper functions and triggers
-- ---------------------------------------------------------------------------

-- Keeps updated_at current on UPDATE.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

create trigger blog_posts_set_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

-- Hard database guarantee that at most 3 plans are featured on the homepage.
create function public.enforce_featured_plan_limit()
returns trigger
language plpgsql
as $$
declare
  featured_count integer;
begin
  if new.is_featured then
    select count(*) into featured_count
    from public.plans
    where is_featured and id <> new.id;

    if featured_count >= 3 then
      raise exception
        'A maximum of 3 plans can be featured on the homepage. Unfeature another plan first.';
    end if;
  end if;
  return new;
end;
$$;

create trigger plans_enforce_featured_limit
  before insert or update on public.plans
  for each row execute function public.enforce_featured_plan_limit();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.consultation_requests enable row level security;
alter table public.plans enable row level security;
alter table public.plan_key_points enable row level security;
alter table public.blog_posts enable row level security;
alter table public.site_settings enable row level security;

-- consultation_requests ------------------------------------------------------
-- No INSERT policy on purpose: visitors submit through the Next.js server
-- action, which inserts with the service-role key after validating input.
-- The public can therefore never write to the table directly.
create policy consultation_requests_authenticated_read on public.consultation_requests
  for select to authenticated
  using (auth.uid() is not null);

create policy consultation_requests_authenticated_update on public.consultation_requests
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy consultation_requests_authenticated_delete on public.consultation_requests
  for delete to authenticated
  using (auth.uid() is not null);

-- plans -----------------------------------------------------------------------
create policy plans_public_read on public.plans
  for select to anon, authenticated
  using (is_published or auth.uid() is not null);

create policy plans_authenticated_insert on public.plans
  for insert to authenticated
  with check (auth.uid() is not null);

create policy plans_authenticated_update on public.plans
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy plans_authenticated_delete on public.plans
  for delete to authenticated
  using (auth.uid() is not null);

-- plan_key_points -------------------------------------------------------------
create policy plan_key_points_public_read on public.plan_key_points
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.plans p
      where p.id = plan_key_points.plan_id
        and (p.is_published or auth.uid() is not null)
    )
  );

create policy plan_key_points_authenticated_insert on public.plan_key_points
  for insert to authenticated
  with check (auth.uid() is not null);

create policy plan_key_points_authenticated_update on public.plan_key_points
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy plan_key_points_authenticated_delete on public.plan_key_points
  for delete to authenticated
  using (auth.uid() is not null);

-- blog_posts ------------------------------------------------------------------
-- Drafts stay private to signed-in users; published posts are public.
create policy blog_posts_public_read on public.blog_posts
  for select to anon, authenticated
  using (status = 'published' or auth.uid() is not null);

create policy blog_posts_authenticated_insert on public.blog_posts
  for insert to authenticated
  with check (auth.uid() is not null);

create policy blog_posts_authenticated_update on public.blog_posts
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy blog_posts_authenticated_delete on public.blog_posts
  for delete to authenticated
  using (auth.uid() is not null);

-- site_settings ---------------------------------------------------------------
-- Everything stored here is intended for public display (profile photo path,
-- contact details, About copy). Secrets are never stored in this table.
create policy site_settings_public_read on public.site_settings
  for select to anon, authenticated
  using (true);

create policy site_settings_authenticated_insert on public.site_settings
  for insert to authenticated
  with check (auth.uid() is not null);

create policy site_settings_authenticated_update on public.site_settings
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy site_settings_authenticated_delete on public.site_settings
  for delete to authenticated
  using (auth.uid() is not null);

-- ---------------------------------------------------------------------------
-- 5. Seed data
-- ---------------------------------------------------------------------------
-- Image paths below are Supabase Storage paths inside the "website-media"
-- bucket. SQL cannot upload the physical files: upload the matching files
-- from the project's dummy-media/ folder first (see README, section 6),
-- using exactly these paths:
--   website-media/profile/jun-esma-headshot.webp
--   website-media/home/home-artwork.webp
--   website-media/plans/life-insurance-protection.webp
--   website-media/plans/healthcare-protection.webp
--   website-media/plans/long-term-wealth-growth.webp
--   website-media/blog/starting-with-protection-first-cover.webp
--   website-media/blog/starting-with-protection-first-media.webp

-- Plan 1: Life Insurance Protection -------------------------------------------
insert into public.plans (
  id, slug, hero_image_path, heading, tagline, short_description,
  often_considered_by, full_description, is_featured, is_published,
  display_order, created_at, updated_at
) values (
  'a1000000-0000-4000-8000-000000000001',
  'life-insurance-protection',
  'plans/life-insurance-protection.webp',
  'Life Insurance Protection Plan',
  'Support for the people who depend on you.',
  'A life insurance plan pays a cash benefit to the people you name, so your family can keep up with everyday expenses, loans and school costs if you are no longer there to provide for them.',
  'Breadwinners, young families and parents with dependents',
  'Life insurance protection is designed to replace part of your income for the people who rely on it. If you pass away while the policy is active, the plan pays a benefit to your named beneficiaries. They can use it for immediate costs, outstanding loans, education, or day-to-day living expenses.

How much protection is useful depends on your situation: your income, the people who depend on it, existing savings, and any cover you already have through work. A good starting point is to picture the costs your family would need to meet for several years, then compare that against what you have in place today.

Premiums, coverage duration, eligibility and exclusions all differ between products. The policy contract and its official documents govern what is actually covered, and we review those details together before any decision is made.',
  true, true, 1, now(), now()
) on conflict (id) do nothing;

insert into public.plan_key_points (id, plan_id, point_text, custom_tagline, display_order) values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Understand the benefit your beneficiaries would receive, who can be named, and how the payout works.', 'Beneficiary support', 1),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'Review household expenses, education needs and loans your family would need to keep up with.', 'Family responsibilities', 2),
  ('a2000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 'Compare premiums, coverage duration and any conditions or exclusions before choosing a product.', 'Policy terms', 3),
  ('a2000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000001', 'Check what cover you already have through your employer before buying anything new.', null, 4)
on conflict (id) do nothing;

-- Plan 2: Healthcare Protection ----------------------------------------------
insert into public.plans (
  id, slug, hero_image_path, heading, tagline, short_description,
  often_considered_by, full_description, is_featured, is_published,
  display_order, created_at, updated_at
) values (
  'a1000000-0000-4000-8000-000000000002',
  'healthcare-protection',
  'plans/healthcare-protection.webp',
  'Healthcare Protection Plan',
  'Help with medical costs when they matter most.',
  'A health insurance plan helps pay for eligible medical costs such as hospital stays, surgery and specified health events, so one illness does not have to become a long-term financial problem.',
  'Families and working professionals',
  'Health insurance plans help with eligible medical expenses, from hospital confinement and surgery to specified conditions like cancer, heart attack or stroke, depending on the product. Instead of paying everything out of pocket, the plan reimburses or pays a benefit for costs covered by the policy.

What people often forget to check are the limits: how much the plan pays per illness or per year, which hospitals and procedures are covered, and what is excluded. Waiting periods and claims requirements also matter, because they decide how easily the benefit can actually be used.

If you already have health cover through an employer, it is worth reviewing what happens when you change jobs or retire, since that cover usually ends with employment. We go through your existing benefits first, then look at what gaps, if any, are worth filling.',
  true, true, 2, now(), now()
) on conflict (id) do nothing;

insert into public.plan_key_points (id, plan_id, point_text, custom_tagline, display_order) values
  ('a2000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000002', 'See which medical expenses are eligible, and the benefit amounts per hospital stay or illness.', 'Medical benefits', 1),
  ('a2000000-0000-4000-8000-000000000012', 'a1000000-0000-4000-8000-000000000002', 'Check hospitalization benefits, daily limits, waiting periods and exclusions before you need them.', 'Hospitalization', 2),
  ('a2000000-0000-4000-8000-000000000013', 'a1000000-0000-4000-8000-000000000002', 'Review which specified health events are covered and how each condition is defined.', 'Specified health events', 3),
  ('a2000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000002', 'Understand the claims process, documents required and deadlines so benefits are not delayed.', 'Claims requirements', 4)
on conflict (id) do nothing;

-- Plan 3: Long-term Wealth Growth --------------------------------------------
insert into public.plans (
  id, slug, hero_image_path, heading, tagline, short_description,
  often_considered_by, full_description, is_featured, is_published,
  display_order, created_at, updated_at
) values (
  'a1000000-0000-4000-8000-000000000003',
  'long-term-wealth-growth',
  'plans/long-term-wealth-growth.webp',
  'Long-term Wealth Growth Plan',
  'A steady path toward retirement and long-term goals.',
  'A savings and investment plan builds funds over time for retirement and other long-term goals, with a contribution schedule matched to your budget and timeline.',
  'Long-term planners and future retirees',
  'Long-term wealth growth plans combine regular saving with insurance protection. You contribute on a schedule, the funds accumulate over the years, and the plan can include protection benefits so your family is still covered while you save.

The first question is what you are saving toward: retirement, a child''s education, or a specific goal, and over how many years. That timeline, together with the contribution you can sustain, shapes which products are worth considering. Plans differ in charges, risk and access rules, so it pays to read the official documents carefully before committing.

These plans are long-term commitments. Early withdrawals may incur charges or reduce the protection benefit, so it is important to match the plan to money you will not need in the short term. We review the costs, risks and conditions together, and any figures we discuss remain estimates, never guarantees of returns.',
  true, true, 3, now(), now()
) on conflict (id) do nothing;

insert into public.plan_key_points (id, plan_id, point_text, custom_tagline, display_order) values
  ('a2000000-0000-4000-8000-000000000021', 'a1000000-0000-4000-8000-000000000003', 'Set a practical savings target and a contribution schedule based on your timeline and budget.', 'Savings objective', 1),
  ('a2000000-0000-4000-8000-000000000022', 'a1000000-0000-4000-8000-000000000003', 'Review what insurance benefits are included with the plan, and on what terms.', 'Protection features', 2),
  ('a2000000-0000-4000-8000-000000000023', 'a1000000-0000-4000-8000-000000000003', 'Understand the charges, risks, access rules and any guarantees before you commit.', 'Costs and terms', 3),
  ('a2000000-0000-4000-8000-000000000024', 'a1000000-0000-4000-8000-000000000003', 'Know what happens if you stop paying or withdraw early, so long-term plans stay long-term.', 'Access and flexibility', 4)
on conflict (id) do nothing;

-- Blog post -------------------------------------------------------------------
insert into public.blog_posts (
  id, slug, cover_image_path, heading, tagline, opening_description,
  media_type, media_path, continued_writing, status, published_at,
  created_at, updated_at
) values (
  'b1000000-0000-4000-8000-000000000001',
  'starting-with-protection-first',
  'blog/starting-with-protection-first-cover.webp',
  'Where protection begins: three questions worth asking first',
  'A short guide to starting the protection conversation.',
  'Most people buy insurance when a friend mentions it, a requirement arrives, or a deadline forces the decision. The results are usually better when the conversation starts from your own life instead.

Before comparing any products, it helps to sit down with three simple questions. They take minutes to ask, and they steer everything that follows.',
  'image',
  'blog/starting-with-protection-first-media.webp',
  'If the answers point in several directions, that is normal. Protection is built in layers: a basic plan this year, a review after a salary change, a health plan when the family grows.

The goal of the first conversation is not to close a sale. It is to leave you with a clear picture of what you have, what is missing, and a sensible order to work through it. Bring your questions to a consultation, and we will take it from there.',
  'published', now(), now(), now()
) on conflict (id) do nothing;

-- Site settings ---------------------------------------------------------------
insert into public.site_settings (
  id, profile_photo_path, home_artwork_path, adviser_name, adviser_role,
  phone_number, email_address, facebook_url, about_heading,
  about_paragraph_1, about_paragraph_2, default_key_point_tagline
) values (
  true,
  'profile/jun-esma-headshot.webp',
  'home/home-artwork.webp',
  'Engr. Jun Esma',
  'Financial Adviser',
  '0998 077 0277',
  'junesma2020@gmail.com',
  'https://facebook.com/engrjunesma',
  'Experience Matters. So Does Listening.',
  'For more than 30 years, I have worked in insurance and financial services, helping clients make informed decisions about protection and long-term goals.',
  'An engineer''s training taught me to respect the details. A management degree taught me to respect the person behind them. Together, they shape how I advise: understand the situation first, explain the options plainly, and leave the decision to you.',
  'Key points to review'
) on conflict (id) do nothing;

-- =============================================================================
-- Done. Next steps:
--   1. Create the "website-media" Storage bucket (see README, section 5).
--   2. Upload the files from dummy-media/ to the same paths (README, section 6).
--   3. Create user accounts in Supabase Authentication; any confirmed,
--      signed-in user can access the dashboard (README, section 10).
-- =============================================================================
