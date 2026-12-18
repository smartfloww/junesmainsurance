// Blog listing — published posts only (RLS enforces this too). Layout keeps
// the editorial feel of the original Insights page.

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getPublishedPosts, getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Plain-language notes on protection and planning from Engr. Jun Esma.",
};

export default async function BlogPage() {
  const [settings, posts] = await Promise.all([getSiteSettings(), getPublishedPosts()]);

  return (
    <>
      <section className="page-intro insights-intro">
        <div className="container">
          <p className="eyebrow">Notes for the long view</p>
          <h1>Blog &amp; Guidance</h1>
          <p className="page-lead">
            Short, practical notes on protection and planning. For guidance specific to
            your circumstances, book a consultation.
          </p>
        </div>
      </section>

      <section className="section compact-top">
        <div className="container">
          {posts.length === 0 ? (
            <p className="admin-empty">
              No articles have been published yet. New notes are in preparation — please
              check back soon.
            </p>
          ) : (
            <div className="blog-list">
              {posts.map((post) => {
                const coverUrl = publicMediaUrl(post.cover_image_path);
                return (
                  <article className="blog-entry" key={post.id}>
                    {coverUrl ? (
                      <Link href={`/blog/${post.slug}`} aria-label={post.heading}>
                        <Image
                          src={coverUrl}
                          alt=""
                          width={640}
                          height={360}
                          sizes="(max-width: 900px) 96vw, 340px"
                        />
                      </Link>
                    ) : null}
                    <div>
                      <p className="blog-entry-kicker">
                        Published{" "}
                        {new Date(post.published_at ?? post.created_at).toLocaleDateString(
                          "en-PH",
                          { year: "numeric", month: "long", day: "numeric" }
                        )}
                      </p>
                      <h3>
                        <Link href={`/blog/${post.slug}`}>{post.heading}</Link>
                      </h3>
                      <p className="blog-entry-tagline">{post.tagline}</p>
                      <p>{post.opening_description}</p>
                      <Link className="text-link" href={`/blog/${post.slug}`}>
                        Read the article <span aria-hidden="true">↗</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}
