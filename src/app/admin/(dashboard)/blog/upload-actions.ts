// Server actions for blog media uploads: cover image (16:9 WebP), content
// image (16:9 WebP) and the single video block (MP4/WebM, max 100 MB).

"use server";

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
  replacedPath: string | null
): Promise<BlogMediaResult> {
  if (!result.ok || !result.path) {
    return { ok: false, error: result.error ?? "The file could not be uploaded." };
  }

  // Existing post: persist immediately. New post: the editor form saves the
  // paths together with the post record.
  if (postId) {
    const supabase = await createClient();
    const { error } = await supabase
      .from("blog_posts")
      .update({ [column]: result.path })
      .eq("id", postId);
    if (error) {
      console.error(`blog ${column} update failed:`, error.message);
      await deleteStorageObjectIfUnreferenced(createAdminClient(), result.path);
      return {
        ok: false,
        error: "The file uploaded, but the post could not be updated. Save the post and retry.",
      };
    }
  }

  if (replacedPath && replacedPath !== result.path) {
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

  const baseName = input.postId ? `${input.postId}-cover` : `new-cover-${Date.now()}`;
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

  const baseName = input.postId ? `${input.postId}-media` : `new-media-${Date.now()}`;
  const result = await uploadProcessedImage({
    file: input.file,
    slot: "blogMedia",
    folder: "blog",
    baseName,
    replacedPath: input.replacedPath,
  });
  return finishUpload(input.postId, "media_path", result, input.replacedPath);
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

  const baseName = input.postId ? `${input.postId}-media` : `new-media-${Date.now()}`;
  const result = await uploadBlogVideo({
    file: input.file,
    baseName,
    replacedPath: input.replacedPath,
  });
  return finishUpload(input.postId, "media_path", result, input.replacedPath);
}
