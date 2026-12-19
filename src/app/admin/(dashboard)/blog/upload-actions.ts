// Server actions for blog media uploads: cover image (16:9 WebP), content
// image (16:9 WebP) and the single video block (MP4/WebM, max 100 MB).

"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";
import { deleteStorageObjectIfUnreferenced, uploadBlogVideo, uploadProcessedImage } from "@/lib/media-actions";
import { publicMediaUrl } from "@/lib/supabase/storage";

export interface BlogMediaResult {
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

async function finishUpload(
  postId: string | null,
  column: "cover_image_path" | "media_path",
  result: { ok: boolean; path?: string; error?: string },
  replacedPath: string | null,
  mediaType?: "image" | "video"
): Promise<BlogMediaResult> {
  if (!result.ok || !result.path) {
    return { ok: false, error: result.error ?? "The file could not be uploaded." };
  }

  // Existing post: persist immediately. New post: the editor form saves the
  // paths together with the post record.
  if (postId) {
    const supabase = await createClient();
    const { data: currentPost } = await supabase
      .from("blog_posts")
      .select("slug, cover_image_path, media_path")
      .eq("id", postId)
      .maybeSingle();
    const previousPath = currentPost?.[column] ?? replacedPath;
    const updates =
      column === "media_path"
        ? { media_path: result.path, media_type: mediaType ?? null }
        : { cover_image_path: result.path };
    const { data: updatedPost, error } = await supabase
      .from("blog_posts")
      .update(updates)
      .eq("id", postId)
      .select("id")
      .maybeSingle();
    if (error || !updatedPost) {
      console.error(`blog ${column} update failed:`, error?.message ?? "Post not found.");
      await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
      return {
        ok: false,
        error: "The file uploaded, but the post could not be updated. Save the post and retry.",
      };
    }
    if (currentPost?.slug) revalidatePath(`/blog/${currentPost.slug}`);
    revalidatePath("/blog");
    revalidatePath(`/admin/blog/${postId}`);
    if (previousPath && previousPath !== result.path) {
      await deleteStorageObjectIfUnreferenced(createAdminClient(), previousPath);
    }
  } else if (replacedPath && replacedPath !== result.path) {
    await deleteStorageObjectIfUnreferenced(createAdminClient(), replacedPath);
  }

  return { ok: true, path: result.path, url: publicMediaUrl(result.path) ?? undefined };
}

export async function uploadBlogCoverImage(input: {
  file: File;
  postId: string | null;
  heading: string;
  replacedPath: string | null;
}): Promise<BlogMediaResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload images." };
  }

  const uploadVersion = randomUUID().replaceAll("-", "").slice(0, 16);
  const baseName = `${input.postId || "new"}-cover-${uploadVersion}`;
  const result = await uploadProcessedImage({
    file: input.file,
    slot: "blogCover",
    folder: "blog",
    baseName,
    replacedPath: input.replacedPath,
  });
  return finishUpload(input.postId, "cover_image_path", result, input.replacedPath);
}

export async function uploadBlogContentImage(input: {
  file: File;
  postId: string | null;
  heading: string;
  replacedPath: string | null;
}): Promise<BlogMediaResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload images." };
  }

  const uploadVersion = randomUUID().replaceAll("-", "").slice(0, 16);
  const baseName = `${input.postId || "new"}-media-${uploadVersion}`;
  const result = await uploadProcessedImage({
    file: input.file,
    slot: "blogMedia",
    folder: "blog",
    baseName,
    replacedPath: input.replacedPath,
  });
  return finishUpload(input.postId, "media_path", result, input.replacedPath, "image");
}

export async function uploadBlogMediaVideo(input: {
  file: File;
  postId: string | null;
  replacedPath: string | null;
}): Promise<BlogMediaResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload videos." };
  }

  const uploadVersion = randomUUID().replaceAll("-", "").slice(0, 16);
  const baseName = `${input.postId || "new"}-media-${uploadVersion}`;
  const result = await uploadBlogVideo({
    file: input.file,
    baseName,
    replacedPath: input.replacedPath,
  });
  return finishUpload(input.postId, "media_path", result, input.replacedPath, "video");
}
