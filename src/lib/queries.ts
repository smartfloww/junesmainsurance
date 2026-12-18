// Server-side data queries for the public website. All reads go through the
// RLS-constrained client, so unpublished plans and draft posts are never
// visible even if a page is rendered for a signed-in admin browsing the
// public site.

import { cache } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  BlogPost,
  Plan,
  PlanKeyPoint,
  SiteSettings,
} from "@/lib/types";

/** Fields needed to render a plan card in listings (subset of Plan). */
export interface PlanSummary {
  id: string;
  slug: string;
  heading: string;
  tagline: string;
  short_description: string;
  often_considered_by: string;
  display_order: number;
}

/** Fields needed to render a blog card in listings (subset of BlogPost). */
export interface PostSummary {
  id: string;
  slug: string;
  cover_image_path: string | null;
  heading: string;
  tagline: string;
  opening_description: string;
  published_at: string | null;
  created_at: string;
}

/**
 * True when Supabase is not configured yet (missing URL/key) or the
 * placeholder values from .env.example are still in place. Public pages
 * render their empty states instead of crashing during first-time setup.
 */
function isSupabaseUnconfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    !url ||
    !key ||
    url.includes("YOUR-PROJECT-REF") ||
    key === "your-anon-public-key"
  );
}

/** Built-in defaults shown when Supabase is unreachable or not yet set up. */
function fallbackSettings(): SiteSettings {
  return {
    profile_photo_path: null,
    home_artwork_path: null,
    adviser_name: "Engr. Jun Esma",
    adviser_role: "Financial Adviser",
    phone_number: "0998 077 0277",
    email_address: "junesma2020@gmail.com",
    facebook_url: "https://facebook.com/engrjunesma",
    about_heading: "Experience Matters. So Does Listening.",
    about_paragraph_1:
      "For more than 30 years, I have worked in insurance and financial services, helping clients make informed decisions about protection and long-term goals.",
    about_paragraph_2:
      "An engineer's training taught me to respect the details. A management degree taught me to respect the person behind them.",
    default_key_point_tagline: "Key points to review",
  };
}

/** Site settings — singleton row, always falls back to built-in defaults. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (isSupabaseUnconfigured()) return fallbackSettings();

  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", true).maybeSingle();

  const s = data ?? null;
  return {
    profile_photo_path: s?.profile_photo_path ?? null,
    home_artwork_path: s?.home_artwork_path ?? null,
    adviser_name: s?.adviser_name ?? "Engr. Jun Esma",
    adviser_role: s?.adviser_role ?? "Financial Adviser",
    phone_number: s?.phone_number ?? "0998 077 0277",
    email_address: s?.email_address ?? "junesma2020@gmail.com",
    facebook_url: s?.facebook_url ?? "https://facebook.com/engrjunesma",
    about_heading: s?.about_heading ?? "Experience Matters. So Does Listening.",
    about_paragraph_1:
      s?.about_paragraph_1 ??
      "For more than 30 years, I have worked in insurance and financial services, helping clients make informed decisions about protection and long-term goals.",
    about_paragraph_2:
      s?.about_paragraph_2 ??
      "An engineer's training taught me to respect the details. A management degree taught me to respect the person behind them.",
    default_key_point_tagline: s?.default_key_point_tagline ?? "Key points to review",
  };
});

/** Featured plans for the homepage, in display order (max 3 by design). */
export const getFeaturedPlans = cache(async (): Promise<PlanSummary[]> => {
  if (isSupabaseUnconfigured()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("plans")
    .select("id, slug, heading, tagline, short_description, often_considered_by, display_order")
    .eq("is_published", true)
    .eq("is_featured", true)
    .order("display_order", { ascending: true })
    .limit(3);
  return data ?? [];
});

/** All published plans for the /plans listing, in display order. */
export const getAllPlans = cache(async (): Promise<Plan[]> => {
  if (isSupabaseUnconfigured()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("plans")
    .select("*")
    .eq("is_published", true)
    .order("display_order", { ascending: true });
  return data ?? [];
});

/** One published plan by slug, or null when it does not exist. */
export const getPlanBySlug = cache(async (slug: string): Promise<Plan | null> => {
  if (isSupabaseUnconfigured()) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("plans")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return data ?? null;
});

/** Key points of a plan, ordered. */
export const getPlanKeyPoints = cache(async (planId: string): Promise<PlanKeyPoint[]> => {
  if (isSupabaseUnconfigured()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("plan_key_points")
    .select("*")
    .eq("plan_id", planId)
    .order("display_order", { ascending: true });
  return data ?? [];
});

/** Published posts for the /blog listing, newest first. */
export const getPublishedPosts = cache(async (): Promise<PostSummary[]> => {
  if (isSupabaseUnconfigured()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("blog_posts")
    .select(
      "id, slug, cover_image_path, heading, tagline, opening_description, published_at, created_at"
    )
    .eq("status", "published")
    .order("published_at", { ascending: false });
  return data ?? [];
});

/** One published post by slug, or null. */
export const getPostBySlug = cache(async (slug: string): Promise<BlogPost | null> => {
  if (isSupabaseUnconfigured()) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return data ?? null;
});
