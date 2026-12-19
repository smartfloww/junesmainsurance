"use server";

// Media upload server actions for the plan editor (and hero images).
// The server verifies the signed-in user, validates + processes the image with
// Sharp (16:9 crop, WebP) and uploads it to Supabase Storage.

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";
import { deleteStorageObjectIfUnreferenced, uploadProcessedImage } from "@/lib/media-actions";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { slugify } from "@/lib/slug";

export interface HeroUploadResult {
  ok: boolean;
  path?: string;
  url?: string;
  error?: string;
}

async function assertAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAuthenticatedError();
  await requireAuthenticatedUser(user.id);
}

export async function uploadPlanHeroImage(input: {
  file: File;
  planId: string | null;
  heading: string;
  replacedPath: string | null;
}): Promise<HeroUploadResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload images." };
  }

  // The image is uploaded to storage right away. For a brand-new plan the
  // hero_image_path is written to the database when the plan form is saved;
  // for an existing plan it is updated immediately below.
  const baseName = input.planId
    ? `${input.planId}-${slugify(input.heading) || "hero"}`
    : `new-${Date.now()}-${slugify(input.heading) || "hero"}`;

  const result = await uploadProcessedImage({
    file: input.file,
    slot: "plan",
    folder: "plans",
    baseName,
    replacedPath: input.replacedPath,
  });

  if (!result.ok || !result.path) {
    return { ok: false, error: result.error ?? "The image could not be uploaded." };
  }

  // Existing plan: persist the new hero path immediately.
  if (input.planId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("plans")
      .update({ hero_image_path: result.path })
      .eq("id", input.planId)
      .select("slug")
      .maybeSingle();

    if (error || !data) {
      if (error) console.error("hero path update failed:", error.message);
      await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
      return {
        ok: false,
        error: "The image uploaded, but the plan could not be updated. Try saving again.",
      };
    }
    revalidatePath("/admin/plans");
    revalidatePath(`/plans/${data.slug}`);
  }

  if (input.replacedPath && input.replacedPath !== result.path) {
    await deleteStorageObjectIfUnreferenced(createAdminClient(), input.replacedPath);
  }

  return { ok: true, path: result.path, url: publicMediaUrl(result.path) ?? undefined };
}
