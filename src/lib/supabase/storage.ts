// Public URL helpers for media stored in Supabase Storage.
// Paths in the database look like "plans/life-insurance-protection.webp" —
// bucket-relative — so the bucket can be rebuilt or moved without touching
// the data.

import { BUCKET_NAME } from "@/lib/media";
import { supabaseUrl } from "@/lib/env";

export function publicMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${supabaseUrl()}/storage/v1/object/public/${BUCKET_NAME}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
