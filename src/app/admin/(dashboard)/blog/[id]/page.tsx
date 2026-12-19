// Blog editor page — /admin/blog/[id] (id can be "new").

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { publicMediaUrl } from "@/lib/supabase/storage";
import BlogEditor from "./BlogEditor";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function BlogEditorPage({ params }: PageProps) {
  const { id } = await params;
  const isNew = id === "new";

  if (isNew) {
    return (
      <BlogEditor
        isNew
        post={{
          id: "",
          heading: "",
          tagline: "",
          opening_description: "",
          continued_writing: "",
          media_type: null,
          cover_image_path: null,
          media_path: null,
          cover_image_url: null,
          media_url: null,
          status: "draft",
        }}
      />
    );
  }

  const supabase = await createClient();
  const { data: post } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!post) notFound();

  return (
    <BlogEditor
      isNew={false}
      post={{
        id: post.id,
        heading: post.heading,
        tagline: post.tagline,
        opening_description: post.opening_description,
        continued_writing: post.continued_writing ?? "",
        media_type: post.media_type,
        cover_image_path: post.cover_image_path,
        media_path: post.media_path,
        cover_image_url: publicMediaUrl(post.cover_image_path),
        media_url: publicMediaUrl(post.media_path),
        status: post.status,
      }}
    />
  );
}
