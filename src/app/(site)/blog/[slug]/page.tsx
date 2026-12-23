// Individual blog post — /blog/[slug]. Renders the fixed structure: cover
// image, heading, tagline, opening description, exactly one media block
// (image or video) and optional continued writing.

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getPostBySlug, getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post not found" };
  return {
    title: post.heading,
    description: post.tagline.slice(0, 155),
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPostBySlug(slug), getSiteSettings()]);
  if (!post) notFound();

  const coverUrl = publicMediaUrl(post.cover_image_path);
  const mediaUrl = publicMediaUrl(post.media_path);
  const videoContentType = post.media_path?.toLowerCase().endsWith(".webm")
    ? "video/webm"
    : "video/mp4";

  return (
    <>
      <section className="page-intro insights-intro">
        <div className="container">
          <p className="eyebrow">
            <Link href="/blog">Blog</Link> <span aria-hidden="true">/</span> Article
          </p>
          <h1>{post.heading}</h1>
          <p className="page-lead">{post.tagline}</p>
          <p className="disclaimer">
            Published{" "}
            {new Date(post.published_at ?? post.created_at).toLocaleDateString("en-PH", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </section>

      {coverUrl ? (
        <section className="blog-cover-section">
          <div className="container">
            <figure className="detail-hero">
              <Image
                src={coverUrl}
                alt=""
                width={1600}
                height={900}
                priority
                sizes="(max-width: 1160px) 96vw, 900px"
              />
            </figure>
          </div>
        </section>
      ) : null}

      <section className="section blog-post-section">
        <div className="container blog-post-body">
          <p className="page-lead">{post.opening_description}</p>

          {mediaUrl ? (
            <figure className="blog-media">
              {post.media_type === "video" ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption -- decorative media block
                <video
                  controls
                  controlsList="nodownload"
                  preload="metadata"
                  playsInline
                  poster={coverUrl ?? undefined}
                >
                  <source src={mediaUrl} type={videoContentType} />
                  Your browser does not support the video tag.
                </video>
              ) : (
                <Image
                  src={mediaUrl}
                  alt=""
                  width={1600}
                  height={900}
                  sizes="(max-width: 1160px) 96vw, 780px"
                />
              )}
            </figure>
          ) : null}

          {post.continued_writing
            ? post.continued_writing.split(/\n{2,}/).map((para, i) => (
                <p className="prose-block" key={i}>
                  {para}
                </p>
              ))
            : null}
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}
