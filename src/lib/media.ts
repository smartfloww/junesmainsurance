export const BUCKET_NAME = "website-media";

export const IMAGE_SLOTS = {
  plan: { width: 1600, height: 900, label: "Plan hero image (16:9)" },
  blogCover: { width: 1600, height: 900, label: "Blog cover image (16:9)" },
  blogMedia: { width: 1600, height: 900, label: "Blog content image (16:9)" },
  profile: { width: 900, height: 900, label: "Profile photograph (1:1)" },
  homeArtwork: { width: 1150, height: 1380, label: "Home artwork (5:6)" },
} as const;

export type ImageSlotName = keyof typeof IMAGE_SLOTS;

export const VIDEO_MAX_BYTES = 100 * 1024 * 1024; // 100 MB
export const IMAGE_MAX_BYTES = 12 * 1024 * 1024; // 12 MB before processing

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export const FULL_DESCRIPTION_MAX_WORDS = 500;

/** Accept attribute for image file inputs (client + server shared). */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
/** Accept attribute for video file inputs (client + server shared). */
export const VIDEO_ACCEPT = "video/mp4,video/webm";
