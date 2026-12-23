// Server actions for blog media uploads: cover image (16:9 WebP), content
// image (16:9 WebP) and the single video block (MP4/WebM, max 100 MB).

"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";
import { deleteStorageObjectIfUnreferenced, uploadProcessedImage } from "@/lib/media-actions";
import { ACCEPTED_VIDEO_TYPES, BUCKET_NAME, VIDEO_MAX_BYTES } from "@/lib/media";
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

export async function createBlogVideoUploadUrl(input: {
  fileSize: number;
  contentType: string;
  postId: string | null;
}): Promise<{ ok: boolean; path?: string; signedUrl?: string; error?: string }> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload videos." };
  }

  if (!(ACCEPTED_VIDEO_TYPES as readonly string[]).includes(input.contentType)) {
    return { ok: false, error: "Unsupported video format. Please upload an MP4 or WebM video." };
  }
  if (input.fileSize <= 0 || input.fileSize > VIDEO_MAX_BYTES) {
    return { ok: false, error: "The video must be larger than 0 bytes and no more than 100 MB." };
  }

  const uploadVersion = randomUUID().replaceAll("-", "").slice(0, 16);
  const safePostId = (input.postId || "new").toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const extension = input.contentType === "video/webm" ? "webm" : "mp4";
  const path = `blog/${safePostId}-media-${uploadVersion}.${extension}`;
  const { data, error } = await createAdminClient()
    .storage.from(BUCKET_NAME)
    .createSignedUploadUrl(path);

  if (error || !data) {
    console.error("video upload URL creation failed:", error?.message ?? "No upload URL returned.");
    return { ok: false, error: "Could not prepare the video upload. Please try again." };
  }

  return { ok: true, path, signedUrl: data.signedUrl };
}

export async function completeBlogMediaVideoUpload(input: {
  path: string;
  postId: string | null;
  replacedPath: string | null;
}): Promise<BlogMediaResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, error: "Not authorized to upload videos." };
  }

  if (!/^blog\/[a-z0-9-]+-media-[a-f0-9]{16}\.(mp4|webm)$/.test(input.path)) {
    return { ok: false, error: "The uploaded video path is invalid. Please try again." };
  }

  return finishUpload(
    input.postId,
    "media_path",
    { ok: true, path: input.path },
    input.replacedPath,
    "video"
  );
}
