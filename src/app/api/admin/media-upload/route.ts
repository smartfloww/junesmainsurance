import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAuthenticatedUser } from "@/lib/auth";
import { deleteStorageObjectIfUnreferenced, uploadProcessedImage } from "@/lib/media-actions";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { slugify } from "@/lib/slug";

type UploadKind = "blog-cover" | "blog-media" | "plan-hero" | "profile-photo" | "home-artwork";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function responseError(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host.split(",")[0].trim()) {
        return responseError("This upload request is not allowed.", 403);
      }
    } catch {
      return responseError("This upload request is not allowed.", 403);
    }
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return responseError("Please sign in before uploading media.", 401);
  try {
    requireAuthenticatedUser(user.id);
  } catch {
    return responseError("Please sign in before uploading media.", 401);
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = field(formData, "kind") as UploadKind;
    if (!(file instanceof File)) return responseError("Choose an image file to upload.");
    if (!["blog-cover", "blog-media", "plan-hero", "profile-photo", "home-artwork"].includes(kind)) {
      return responseError("That image upload type is not supported.");
    }

    const postId = field(formData, "postId") || null;
    const planId = field(formData, "planId") || null;
    const heading = field(formData, "heading");
    const replacedPath = field(formData, "replacedPath") || null;
    const version = randomUUID().replaceAll("-", "").slice(0, 16);
    let result;

    switch (kind) {
      case "blog-cover":
        result = await uploadProcessedImage({
          file,
          slot: "blogCover",
          folder: "blog",
          baseName: `${postId || "new"}-cover-${version}`,
          replacedPath,
        });
        break;
      case "blog-media":
        result = await uploadProcessedImage({
          file,
          slot: "blogMedia",
          folder: "blog",
          baseName: `${postId || "new"}-media-${version}`,
          replacedPath,
        });
        break;
      case "plan-hero":
        result = await uploadProcessedImage({
          file,
          slot: "plan",
          folder: "plans",
          baseName: planId
            ? `${planId}-${slugify(heading) || "hero"}`
            : `new-${Date.now()}-${slugify(heading) || "hero"}`,
          replacedPath,
        });
        break;
      case "profile-photo":
        result = await uploadProcessedImage({
          file,
          slot: "profile",
          folder: "profile",
          baseName: `jun-esma-headshot-${randomUUID()}`,
          replacedPath,
        });
        break;
      case "home-artwork":
        result = await uploadProcessedImage({
          file,
          slot: "homeArtwork",
          folder: "home",
          baseName: `home-artwork-${randomUUID()}`,
          replacedPath,
        });
        break;
    }

    if (!result.ok || !result.path) {
      return responseError(result.error ?? "The image could not be uploaded.");
    }

    if (kind === "blog-cover" || kind === "blog-media") {
      const column = kind === "blog-cover" ? "cover_image_path" : "media_path";
      const { data: currentPost } = postId
        ? await supabase
            .from("blog_posts")
            .select("slug, cover_image_path, media_path")
            .eq("id", postId)
            .maybeSingle()
        : { data: null };
      const previousPath = currentPost?.[column] ?? replacedPath;
      const updates = kind === "blog-cover"
        ? { cover_image_path: result.path }
        : { media_path: result.path, media_type: "image" as const };

      if (postId) {
        const { data, error } = await supabase
          .from("blog_posts")
          .update(updates)
          .eq("id", postId)
          .select("id")
          .maybeSingle();
        if (error || !data) {
          await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
          return responseError("The image uploaded, but the post could not be updated. Save the post and retry.", 500);
        }
        if (currentPost?.slug) revalidatePath(`/blog/${currentPost.slug}`);
        revalidatePath("/blog");
        revalidatePath(`/admin/blog/${postId}`);
      }

      if (previousPath && previousPath !== result.path) {
        await deleteStorageObjectIfUnreferenced(createAdminClient(), previousPath);
      }
    } else if (kind === "plan-hero") {
      if (planId) {
        const { data, error } = await supabase
          .from("plans")
          .update({ hero_image_path: result.path })
          .eq("id", planId)
          .select("slug")
          .maybeSingle();
        if (error || !data) {
          await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
          return responseError("The image uploaded, but the plan could not be updated. Try saving again.", 500);
        }
        revalidatePath("/admin/plans");
        revalidatePath(`/plans/${data.slug}`);
      }
      if (replacedPath && replacedPath !== result.path) {
        await deleteStorageObjectIfUnreferenced(createAdminClient(), replacedPath);
      }
    } else {
      const column = kind === "profile-photo" ? "profile_photo_path" : "home_artwork_path";
      const { error } = await supabase
        .from("site_settings")
        .update({ [column]: result.path })
        .eq("id", true);
      if (error) {
        await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
        return responseError("The image uploaded, but the setting could not be saved. Please try again.", 500);
      }
      if (replacedPath && replacedPath !== result.path) {
        await deleteStorageObjectIfUnreferenced(createAdminClient(), replacedPath);
      }
      revalidatePath("/");
      revalidatePath("/about");
      revalidatePath("/plans");
      revalidatePath("/book");
      revalidatePath("/admin/settings");
    }

    return NextResponse.json({
      ok: true,
      path: result.path,
      url: publicMediaUrl(result.path) ?? undefined,
    });
  } catch (error) {
    console.error("admin media upload failed:", error instanceof Error ? error.message : error);
    return responseError("The image upload failed. Please try again.", 500);
  }
}