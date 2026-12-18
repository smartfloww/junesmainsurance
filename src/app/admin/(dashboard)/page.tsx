// Admin dashboard home — quick overview cards linking to each section and
// a snapshot of the consultation statistics.

import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const supabase = await createClient();

  const [{ data: requests }, { count: newCount }] = await Promise.all([
    supabase.from("consultation_requests").select("id", { count: "exact", head: false }),
    supabase
      .from("consultation_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "New"),
  ]);

  const [{ count: planCount }, { count: postCount }] = await Promise.all([
    supabase.from("plans").select("id", { count: "exact", head: true }),
    supabase.from("blog_posts").select("id", { count: "exact", head: true }),
  ]);

  return (
    <>
      <div className="admin-header">
        <h1>Dashboard</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <strong>{newCount ?? 0}</strong>
          <span>New requests</span>
        </div>
        <div className="stat-card">
          <strong>{requests?.length ?? 0}</strong>
          <span>Total requests</span>
        </div>
        <div className="stat-card">
          <strong>{planCount ?? 0}</strong>
          <span>Plans</span>
        </div>
        <div className="stat-card">
          <strong>{postCount ?? 0}</strong>
          <span>Blog posts</span>
        </div>
      </div>

      <div className="admin-card">
        <h2>What you can do here</h2>
        <p className="admin-card-sub">
          This dashboard manages everything on the public website. Start below,
          or use the menu on the left.
        </p>
        <div className="admin-list-item">
          <div>
            <p className="admin-list-item-title">Consultation requests</p>
            <p className="admin-list-item-meta">
              Review inquiries from the Book page and update their status
              (New → Contacted or Cancelled).
            </p>
          </div>
          <Link className="button button-primary button-small" href="/admin/consultations">
            Open
          </Link>
        </div>
        <div className="admin-list-item">
          <div>
            <p className="admin-list-item-title">Plans</p>
            <p className="admin-list-item-meta">
              Add, edit, reorder or feature plans, and manage their key points
              and images.
            </p>
          </div>
          <Link className="button button-primary button-small" href="/admin/plans">
            Open
          </Link>
        </div>
        <div className="admin-list-item">
          <div>
            <p className="admin-list-item-title">Blog posts</p>
            <p className="admin-list-item-meta">
              Write posts with a cover image and one media block (image or
              video), then publish or unpublish.
            </p>
          </div>
          <Link className="button button-primary button-small" href="/admin/blog">
            Open
          </Link>
        </div>
        <div className="admin-list-item">
          <div>
            <p className="admin-list-item-title">Site settings</p>
            <p className="admin-list-item-meta">
              Replace the profile photo and artwork, update contact details and
              the About page text.
            </p>
          </div>
          <Link className="button button-primary button-small" href="/admin/settings">
            Open
          </Link>
        </div>
      </div>
    </>
  );
}
