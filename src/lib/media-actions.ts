// Shared server-side media actions used by the plan, blog and settings
// editors. Every action verifies the signed-in user, validates the file,
// processes images with Sharp, uploads to the website-media bucket, and
// cleans up the replaced file when it is no longer referenced anywhere.

import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET_NAME, type ImageSlotName } from "@/lib/media";
import {
  processImageForSlot,
  validateImageFile,
  validateVideoFile,
} from "@/lib/media-processing";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface UploadResult {
  ok: boolean;
  path?: string;
  error?: string;
}

/** Removes a bucket file if no table row still references its path. */
export async function deleteStorageObjectIfUnreferenced(
  admin: SupabaseClient,
  bucketPath: string
): Promise<void> {
  if (!bucketPath) return;

  const tables: Array<{ table: string; columns: string[] }> = [
    { table: "plans", columns: ["hero_image_path"] },
    {
      table: "blog_posts",
      columns: ["cover_image_path", "media_path"],
    },
    {
      table: "site_settings",
      columns: ["profile_photo_path", "home_artwork_path"],
    },
  ];

  for (const { table, columns } of tables) {
    for (const column of columns) {
      const { count, error } = await admin
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq(column, bucketPath);
      if (error) {
        console.error(`media reference check failed for ${table}.${column}:`, error.message);
        return; // On uncertainty, preserve the storage object.
      }
      if ((count ?? 0) > 0) return; // still referenced — keep the file
    }
  }

  const { error } = await admin.storage.from(BUCKET_NAME).remove([bucketPath]);
  if (error) console.error("unreferenced media cleanup failed:", error.message);
}

/**
 * Uploads a processed image into the bucket under `folder/<name>.webp`.
 * Returns the new bucket-relative path. When `replacedPath` is given and no
 * longer referenced, it is removed from storage.
 */
export async function uploadProcessedImage(options: {
  file: File;
  slot: ImageSlotName;
  folder: "profile" | "home" | "plans" | "blog";
  baseName: string;
  replacedPath: string | null | undefined;
}): Promise<UploadResult> {
  const validationError = validateImageFile(options.file);
  if (validationError) return { ok: false, error: validationError };

  const safeName = options.baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  if (!safeName) {
    return { ok: false, error: "Could not derive a safe file name." };
  }

  const rawPath = `${options.folder}/${safeName}.webp`;

  let processed;
  try {
    processed = await processImageForSlot(options.file, options.slot, rawPath);
  } catch {
    return {
      ok: false,
      error: "That file could not be processed as an image. Is it a valid photo?",
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(BUCKET_NAME)
    .upload(processed.path, processed.buffer, {
      contentType: "image/webp",
      upsert: true,
    });

  if (error) {
    console.error("image upload failed:", error.message);
    return { ok: false, error: "The image could not be uploaded. Please try again." };
  }

  if (options.replacedPath && options.replacedPath !== processed.path) {
    await deleteStorageObjectIfUnreferenced(admin, options.replacedPath);
  }

  return { ok: true, path: processed.path };
}

/**
 * Uploads a video (MP4/WebM) into the blog folder. No transcoding — the
 * 100 MB size limit keeps playback reasonable on shared hosting.
 */
export async function uploadBlogVideo(options: {
  file: File;
  baseName: string;
  replacedPath: string | null | undefined;
}): Promise<UploadResult> {
  const validationError = validateVideoFile(options.file);
  if (validationError) return { ok: false, error: validationError };

  const safeName = options.baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  if (!safeName) {
    return { ok: false, error: "Could not derive a safe file name." };
  }

  const extension = options.file.type === "video/webm" ? "webm" : "mp4";
  const path = `blog/${safeName}.${extension}`;

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(BUCKET_NAME)
    .upload(path, Buffer.from(await options.file.arrayBuffer()), {
      contentType: options.file.type,
      upsert: true,
    });

  if (error) {
    console.error("video upload failed:", error.message);
    return { ok: false, error: "The video could not be uploaded. Please try again." };
  }

  if (options.replacedPath && options.replacedPath !== path) {
    await deleteStorageObjectIfUnreferenced(admin, options.replacedPath);
  }

  return { ok: true, path };
}

