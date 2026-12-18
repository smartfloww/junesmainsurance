// Server-side media processing with Sharp.
//
// The administrator has no photo-editing experience, so every uploaded image
// is automatically resized, center-cropped to its slot's aspect ratio and
// converted to WebP before it reaches Supabase Storage. The website layout
// therefore stays intact no matter what dimensions are uploaded.

import "server-only";
import sharp from "sharp";
import {
  ACCEPTED_IMAGE_TYPES,
  IMAGE_MAX_BYTES,
  IMAGE_SLOTS,
  VIDEO_MAX_BYTES,
  type ImageSlotName,
} from "@/lib/media";

export interface ProcessedImage {
  buffer: Buffer;
  path: string; // bucket-relative path
  width: number;
  height: number;
}

/** Validates the file is a real, supported image within the size limit. */
export function validateImageFile(file: File): string | null {
  if ((ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type) === false) {
    return "Unsupported image format. Please upload a JPG, PNG, WebP or AVIF file.";
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return `That image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). The limit is 12 MB before processing.`;
  }
  if (file.size === 0) {
    return "The selected image file is empty.";
  }
  return null;
}

/** Validates a video file (type + size only; no transcoding). */
export function validateVideoFile(file: File): string | null {
  if (["video/mp4", "video/webm"].includes(file.type) === false) {
    return "Unsupported video format. Please upload an MP4 or WebM video.";
  }
  if (file.size > VIDEO_MAX_BYTES) {
    return `That video is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). The limit is 100 MB.`;
  }
  if (file.size === 0) {
    return "The selected video file is empty.";
  }
  return null;
}

/**
 * Resizes + center-crops an image to a named slot and encodes it as WebP.
 * Example: a phone photo of any dimensions becomes a 1600x900 WebP for a
 * plan hero slot.
 */
export async function processImageForSlot(
  file: File,
  slot: ImageSlotName,
  targetPath: string
): Promise<ProcessedImage> {
  const dims = IMAGE_SLOTS[slot];
  const inputBuffer = Buffer.from(await file.arrayBuffer());

  const outputBuffer = await sharp(inputBuffer)
    .rotate() // respect EXIF orientation before cropping
    .resize(dims.width, dims.height, {
      fit: "cover", // scale to fill, then center-crop the overflow
      position: sharp.strategy.attention,
    })
    .webp({ quality: 82 })
    .toBuffer();

  return {
    buffer: outputBuffer,
    path: targetPath.replace(/\.([a-zA-Z0-9]+)$/, ".webp"),
    width: dims.width,
    height: dims.height,
  };
}
