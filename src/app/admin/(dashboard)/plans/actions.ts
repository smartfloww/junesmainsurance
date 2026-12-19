// Server actions for plan management. Each action verifies the caller is
// signed in; RLS enforces the same rule at the database level.

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAuthenticatedUser, NotAuthenticatedError } from "@/lib/auth";
import { deleteStorageObjectIfUnreferenced } from "@/lib/media-actions";
import { slugify } from "@/lib/slug";
import type { PlanKeyPoint } from "@/lib/types";

interface ActionResult {
  ok: boolean;
  message: string;
  id?: string;
  slug?: string;
}

async function assertAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAuthenticatedError();
  await requireAuthenticatedUser(user.id);
  return user.id;
}

// Not an action — a plain helper. Marked "use server" files may only export
// async functions, so slug utilities live in src/lib/slug.ts instead.

function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/plans");
}

function isFeaturedLimitError(error: { code: string; message: string }) {
  return (
    error.code === "23514" ||
    error.message.includes("A maximum of 3 plans can be featured")
  );
}

const FEATURED_LIMIT_MESSAGE =
  "More than 3 plans are featured on the homepage. Unfeature another plan first.";

function validatePlanInput(input: PlanInput): string | null {
  if (!input || typeof input !== "object") return "Invalid plan details.";

  const requiredFields: Array<[string, string, number]> = [
    [input.heading, "heading", 120],
    [input.tagline, "tagline", 150],
    [input.short_description, "short description", 400],
    [input.often_considered_by, "audience", 150],
    [input.full_description, "full description", Number.MAX_SAFE_INTEGER],
  ];

  for (const [value, label, maxLength] of requiredFields) {
    if (typeof value !== "string" || !value.trim()) {
      return `Please enter the plan ${label}.`;
    }
    if (value.length > maxLength) return `The plan ${label} is too long.`;
  }

  const wordCount = input.full_description.trim().split(/\s+/).length;
  if (wordCount > 500) return "The full description must be 500 words or fewer.";
  if (typeof input.is_featured !== "boolean" || typeof input.is_published !== "boolean") {
    return "Choose whether the plan is featured and published.";
  }
  if (!Number.isSafeInteger(input.display_order) || input.display_order < 1) {
    return "Display order must be a positive whole number.";
  }
  if (input.slug !== undefined && typeof input.slug !== "string") {
    return "Invalid plan URL.";
  }
  if (input.hero_image_path !== undefined && input.hero_image_path !== null && typeof input.hero_image_path !== "string") {
    return "Invalid plan image.";
  }

  return null;
}

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------

export interface PlanInput {
  heading: string;
  tagline: string;
  short_description: string;
  often_considered_by: string;
  full_description: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  slug?: string;
  hero_image_path?: string | null;
}

export async function createPlan(input: PlanInput): Promise<ActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const validationError = validatePlanInput(input);
  if (validationError) return { ok: false, message: validationError };

  const supabase = await createClient();
  const slug = input.slug?.trim() || slugify(input.heading);
  if (!slug) return { ok: false, message: "Please give the plan a heading." };

  const { data, error } = await supabase
    .from("plans")
    .insert({
      slug,
      heading: input.heading.trim(),
      tagline: input.tagline.trim(),
      short_description: input.short_description.trim(),
      often_considered_by: input.often_considered_by.trim(),
      full_description: input.full_description.trim(),
      is_featured: input.is_featured,
      is_published: input.is_published,
      display_order: input.display_order,
      hero_image_path: input.hero_image_path ?? null,
    })
    .select("id, slug")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: `A plan with the URL "${slug}" already exists.` };
    }
    if (isFeaturedLimitError(error)) {
      return { ok: false, message: FEATURED_LIMIT_MESSAGE };
    }
    console.error("createPlan failed:", error.message);
    return { ok: false, message: "The plan could not be created. Please try again." };
  }

  revalidatePublic();
  revalidatePath("/admin/plans");
  return { ok: true, message: "Plan created.", id: data.id, slug: data.slug };
}

export async function updatePlan(id: string, input: PlanInput): Promise<ActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const validationError = validatePlanInput(input);
  if (validationError) return { ok: false, message: validationError };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plans")
    .update({
      heading: input.heading.trim(),
      tagline: input.tagline.trim(),
      short_description: input.short_description.trim(),
      often_considered_by: input.often_considered_by.trim(),
      full_description: input.full_description.trim(),
      is_featured: input.is_featured,
      is_published: input.is_published,
      display_order: input.display_order,
    })
    .eq("id", id)
    .select("slug")
    .maybeSingle();

  if (error) {
    if (isFeaturedLimitError(error)) {
      return { ok: false, message: FEATURED_LIMIT_MESSAGE };
    }
    console.error("updatePlan failed:", error.message);
    return { ok: false, message: "The plan could not be saved. Please try again." };
  }

  if (!data) return { ok: false, message: "The plan could not be found." };

  revalidatePublic();
  revalidatePath(`/plans/${data.slug}`);
  revalidatePath("/admin/plans");
  return { ok: true, message: "Plan saved." };
}

export async function deletePlan(id: string): Promise<ActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  // Grab the hero image path so it can be cleaned up after the delete.
  const admin = createAdminClient();
  const { data: plan, error: loadError } = await admin
    .from("plans")
    .select("slug, hero_image_path")
    .eq("id", id)
    .maybeSingle();

  if (loadError || !plan) {
    return { ok: false, message: "The plan could not be found." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("plans").delete().eq("id", id);

  if (error) {
    console.error("deletePlan failed:", error.message);
    return { ok: false, message: "The plan could not be deleted. Please try again." };
  }

  if (plan?.hero_image_path) {
    await deleteStorageObjectIfUnreferenced(admin, plan.hero_image_path);
  }

  revalidatePublic();
  revalidatePath(`/plans/${plan.slug}`);
  revalidatePath("/admin/plans");
  return { ok: true, message: "Plan deleted." };
}

/** Moves a plan up or down one position in the listing order. */
export async function movePlan(id: string, direction: "up" | "down"): Promise<ActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("id, display_order")
    .order("display_order", { ascending: true });

  if (!plans) return { ok: false, message: "Could not load plans." };

  const index = plans.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, message: "Plan not found." };
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= plans.length) {
    return { ok: true, message: "The plan is already at the edge." };
  }

  const reordered = [...plans];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  for (const [position, plan] of reordered.entries()) {
    const order = position + 1;
    if (plan.display_order === order) continue;
    const { error } = await supabase
      .from("plans")
      .update({ display_order: order })
      .eq("id", plan.id);
    if (error) {
      console.error("movePlan failed:", error.message);
      return { ok: false, message: "The plan could not be moved. Please try again." };
    }
  }

  revalidatePublic();
  revalidatePath("/admin/plans");
  return { ok: true, message: "Plan moved." };
}

// ---------------------------------------------------------------------------
// Key points
// ---------------------------------------------------------------------------

export interface KeyPointInput {
  point_text: string;
  custom_tagline: string | null;
}

export async function savePlanKeyPoints(
  planId: string,
  points: Array<KeyPointInput & { id?: string }>
): Promise<ActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  if (
    !Array.isArray(points) ||
    points.some(
      (point) =>
        !point ||
        typeof point.point_text !== "string" ||
        point.point_text.length > 500 ||
        (point.custom_tagline != null && typeof point.custom_tagline !== "string") ||
        (point.custom_tagline?.length ?? 0) > 80 ||
        (point.id !== undefined && typeof point.id !== "string")
    )
  ) {
    return { ok: false, message: "Please check the key point fields and try again." };
  }

  const supabase = await createClient();

  const { data: existingPoints, error: loadError } = await supabase
    .from("plan_key_points")
    .select("id")
    .eq("plan_id", planId);
  if (loadError) {
    console.error("savePlanKeyPoints load failed:", loadError.message);
    return { ok: false, message: "Key points could not be saved. Please try again." };
  }

  const existingIds = new Set((existingPoints ?? []).map((point) => point.id));
  if (points.some((point) => point.id && !existingIds.has(point.id))) {
    return { ok: false, message: "A key point could not be found. Refresh and try again." };
  }

  const clean = points
    .filter((p) => p.point_text.trim().length > 0)
    .map((p) => ({
      ...(p.id ? { id: p.id } : {}),
      plan_id: planId,
      point_text: p.point_text.trim(),
      custom_tagline: p.custom_tagline?.trim() ? p.custom_tagline.trim() : null,
      display_order: 0,
    }));

  const withOrder = clean.map((point, index) => ({ ...point, display_order: index + 1 }));
  let savedIds: string[] = [];
  if (withOrder.length > 0) {
    const { data: savedPoints, error: saveError } = await supabase
      .from("plan_key_points")
      .upsert(withOrder)
      .select("id");
    if (saveError) {
      console.error("savePlanKeyPoints upsert failed:", saveError.message);
      return { ok: false, message: "Key points could not be saved. Please try again." };
    }
    savedIds = (savedPoints ?? []).map((point) => point.id);
  }

  let deleteQuery = supabase.from("plan_key_points").delete().eq("plan_id", planId);
  if (savedIds.length > 0) {
    deleteQuery = deleteQuery.not("id", "in", `(${savedIds.join(",")})`);
  }
  const { error: deleteError } = await deleteQuery;
  if (deleteError) {
    console.error("savePlanKeyPoints cleanup failed:", deleteError.message);
    return { ok: false, message: "Key points could not be saved. Please try again." };
  }

  revalidatePublic();
  return { ok: true, message: "Key points saved." };
}

export async function deletePlanKeyPoint(point: PlanKeyPoint): Promise<ActionResult> {
  // Kept for interface completeness; the editor saves the full list at once.
  return savePlanKeyPoints(point.plan_id, []);
}
