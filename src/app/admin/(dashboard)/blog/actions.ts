"use server";

// Server actions for blog management, restricted to signed-in users.

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteStorageObjectIfUnreferenced } from "@/lib/media-actions";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";

export interface BlogActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

async function assertAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAuthenticatedError();
  await requireAuthenticatedUser(user.id);
}

export interface BlogInput {
  heading: string;
  tagline: string;
  opening_description: string;
  continued_writing: string;
  media_type: "image" | "video" | null;
  cover_image_path: string | null;
  media_path: string | null;
  status: "draft" | "published";
}

function revalidateBlog(slug?: string) {
  revalidatePath("/blog");
  if (slug) revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin/blog");
}

export async function createBlogPost(input: BlogInput): Promise<BlogActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  if (!input.heading.trim()) {
    return { ok: false, message: "Please give the post a heading." };
  }
  const slug = slugify(input.heading);
  if (!slug) return { ok: false, message: "Please give the post a heading." };

  if (input.status === "published" && !input.cover_image_path) {
    return { ok: false, message: "A published post needs a cover image. Upload one first." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blog_posts")
    .insert({
      slug,
      heading: input.heading.trim(),
      tagline: input.tagline.trim(),
      opening_description: input.opening_description.trim(),
      continued_writing: input.continued_writing.trim() || null,
      media_type: input.media_type,
      cover_image_path: input.cover_image_path,
      media_path: input.media_path,
      status: input.status,
      published_at: input.status === "published" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "A post with this heading already exists." };
    }
    console.error("createBlogPost failed:", error.message);
    return { ok: false, message: "The post could not be created. Please try again." };
  }

  revalidateBlog();
  return { ok: true, message: "Post created.", id: data.id };
}

export async function updateBlogPost(
  id: string,
  input: BlogInput
): Promise<BlogActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  if (!input.heading.trim()) {
    return { ok: false, message: "Please give the post a heading." };
  }
  if (input.status === "published" && !input.cover_image_path) {
    return { ok: false, message: "A published post needs a cover image. Upload one first." };
  }

  const supabase = await createClient();

  // Fetch current row to manage published_at correctly (set on first publish,
  // cleared when moved back to draft).
  const { data: current } = await supabase
    .from("blog_posts")
    .select("status, published_at, slug, cover_image_path, media_path")
    .eq("id", id)
    .maybeSingle();

  if (!current) return { ok: false, message: "Post not found." };

  let publishedAt = current.published_at;
  if (input.status === "published" && current.status !== "published") {
    publishedAt = new Date().toISOString();
  } else if (input.status === "draft") {
    publishedAt = null;
  }

  const { error } = await supabase
    .from("blog_posts")
    .update({
      heading: input.heading.trim(),
      tagline: input.tagline.trim(),
      opening_description: input.opening_description.trim(),
      continued_writing: input.continued_writing.trim() || null,
      media_type: input.media_type,
      cover_image_path: input.cover_image_path,
      media_path: input.media_path,
      status: input.status,
      published_at: publishedAt,
    })
    .eq("id", id);

  if (error) {
    console.error("updateBlogPost failed:", error.message);
    return { ok: false, message: "The post could not be saved. Please try again." };
  }

  const admin = createAdminClient();
  if (current.cover_image_path && current.cover_image_path !== input.cover_image_path) {
    await deleteStorageObjectIfUnreferenced(admin, current.cover_image_path);
  }
  if (current.media_path && current.media_path !== input.media_path) {
    await deleteStorageObjectIfUnreferenced(admin, current.media_path);
  }

  revalidateBlog(current.slug);
  revalidatePath("/admin/blog");
  return { ok: true, message: "Post saved." };
}

export async function setBlogPostStatus(
  id: string,
  status: "draft" | "published"
): Promise<BlogActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const supabase = await createClient();

  if (status === "published") {
    const { data: post } = await supabase
      .from("blog_posts")
      .select("cover_image_path")
      .eq("id", id)
      .maybeSingle();
    if (!post?.cover_image_path) {
      return {
        ok: false,
        message: "Add a cover image before publishing (edit the post to upload one).",
      };
    }
  }

  const { error } = await supabase
    .from("blog_posts")
    .update({
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) {
    console.error("setBlogPostStatus failed:", error.message);
    return { ok: false, message: "The status could not be changed. Please try again." };
  }

  revalidateBlog();
  return { ok: true, message: status === "published" ? "Post published." : "Post unpublished." };
}

export async function deleteBlogPost(id: string): Promise<BlogActionResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("blog_posts").delete().eq("id", id);

  if (error) {
    console.error("deleteBlogPost failed:", error.message);
    return { ok: false, message: "The post could not be deleted. Please try again." };
  }

  revalidateBlog();
  return { ok: true, message: "Post deleted." };
}
