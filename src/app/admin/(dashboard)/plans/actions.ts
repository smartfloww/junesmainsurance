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

  if (!input.heading.trim()) {
    return { ok: false, message: "Please give the plan a heading." };
  }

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

  const supabase = await createClient();
  const { error } = await supabase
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
    .eq("id", id);

  if (error) {
    if (error.code === "23514") {
      return {
        ok: false,
        message:
          "More than 3 plans are featured on the homepage. Unfeature another plan first.",
      };
    }
    console.error("updatePlan failed:", error.message);
    return { ok: false, message: "The plan could not be saved. Please try again." };
  }

  revalidatePublic();
  revalidatePath(`/plans/${input.slug ?? ""}`);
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
  const { data: plan } = await admin
    .from("plans")
    .select("hero_image_path")
    .eq("id", id)
    .maybeSingle();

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

  const current = plans[index];
  const other = plans[swapWith];

  // Swap the display_order values of the two adjacent plans.
  const updates: Array<[string, number]> = [
    [current.id, other.display_order],
    [other.id, current.display_order],
  ];
  for (const [planId, order] of updates) {
    const { error } = await supabase
      .from("plans")
      .update({ display_order: order })
      .eq("id", planId);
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

  const supabase = await createClient();

  const clean = points
    .filter((p) => p.point_text.trim().length > 0)
    .map((p) => ({
      ...(p.id ? { id: p.id } : {}),
      plan_id: planId,
      point_text: p.point_text.trim(),
      custom_tagline: p.custom_tagline?.trim() ? p.custom_tagline.trim() : null,
      display_order: 0,
    }));

  // Simplest consistent strategy: delete all key points for the plan and
  // re-insert the submitted list in order. A plan's key points are only
  // edited through this form, so no other rows are affected. Uses the
  // RLS-bound client — the admin policies allow it.
  const { error: deleteError } = await supabase
    .from("plan_key_points")
    .delete()
    .eq("plan_id", planId);
  if (deleteError) {
    console.error("savePlanKeyPoints delete failed:", deleteError.message);
    return { ok: false, message: "Key points could not be saved. Please try again." };
  }

  if (clean.length > 0) {
    const withOrder = clean.map((p, i) => ({ ...p, display_order: i + 1 }));
    const { error: insertError } = await supabase
      .from("plan_key_points")
      .insert(withOrder);
    if (insertError) {
      console.error("savePlanKeyPoints insert failed:", insertError.message);
      return { ok: false, message: "Key points could not be saved. Please try again." };
    }
  }

  revalidatePublic();
  return { ok: true, message: "Key points saved." };
}

export async function deletePlanKeyPoint(point: PlanKeyPoint): Promise<ActionResult> {
  // Kept for interface completeness; the editor saves the full list at once.
  return savePlanKeyPoints(point.plan_id, []);
}
