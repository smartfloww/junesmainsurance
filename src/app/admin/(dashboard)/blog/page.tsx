// Blog posts listing in the admin: all posts with status badges, publish/
// unpublish, edit and delete.

import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import BlogListRow from "./BlogListRow";

export const metadata: Metadata = { title: "Blog Posts" };
export const dynamic = "force-dynamic";

function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function AdminBlogPage() {
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("blog_posts")
    .select(
      "id, slug, heading, tagline, cover_image_path, media_type, status, published_at, created_at, updated_at"
    )
    .order("updated_at", { ascending: false });

  const list = posts ?? [];

  return (
    <>
      <div className="admin-header">
        <h1>Blog Posts</h1>
        <div className="admin-header-actions">
          <Link className="button button-primary" href="/admin/blog/new">
            + Write a post
          </Link>
        </div>
      </div>

      <div className="admin-card">
        <p className="admin-card-sub">
          Published posts are visible on the public Blog page; drafts stay private. Every
          post has one cover image and exactly one media block (image or video).
        </p>

        {list.length === 0 ? (
          <p className="admin-empty">
            No posts yet. Click “Write a post” to create the first one.
          </p>
        ) : (
          list.map((post) => (
            <div className="admin-list-item" key={post.id}>
              <div>
                <p className="admin-list-item-title">
                  {post.heading}{" "}
                  <span className={`badge ${post.status === "published" ? "badge-published" : "badge-draft"}`}>
                    {post.status === "published" ? "Published" : "Draft"}
                  </span>
                </p>
                <p className="admin-list-item-meta">
                  Created {formatDate(post.created_at)} · Updated {formatDate(post.updated_at)}
                  {post.published_at ? ` · Published ${formatDate(post.published_at)}` : ""}
                  {post.media_type ? ` · Media: ${post.media_type}` : ""}
                </p>
              </div>
              <BlogListRow postId={post.id} status={post.status} slug={post.slug} />
            </div>
          ))
        )}
      </div>
    </>
  );
}
