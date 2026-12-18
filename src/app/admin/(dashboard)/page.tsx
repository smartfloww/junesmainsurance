// Admin dashboard home — quick overview cards linking to each section and
// a snapshot of the consultation statistics.

import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const supabase = await createClient();

  const [totalRequests, newRequests, contactedRequests, cancelledRequests] = await Promise.all([
    supabase.from("consultation_requests").select("id", { count: "exact", head: true }),
    supabase
      .from("consultation_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "New"),
    supabase.from("consultation_requests").select("id", { count: "exact", head: true }).eq("status", "Contacted"),
    supabase.from("consultation_requests").select("id", { count: "exact", head: true }).eq("status", "Cancelled"),
  ]);

  const [planCount, publishedPosts, draftPosts, recentRequests] = await Promise.all([
    supabase.from("plans").select("id", { count: "exact", head: true }).eq("is_published", true),
    supabase.from("blog_posts").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("blog_posts").select("id", { count: "exact", head: true }).eq("status", "draft"),
    supabase.from("consultation_requests").select("id, full_name, status, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const queryFailed = [totalRequests, newRequests, contactedRequests, cancelledRequests, planCount, publishedPosts, draftPosts, recentRequests].some((result) => result.error);

  return (
    <>
      <div className="admin-header">
        <h1>Dashboard</h1>
      </div>

      {queryFailed ? (
        <p className="notice notice-error" role="alert">Some dashboard data could not be loaded. Refresh the page or check the database connection.</p>
      ) : null}

      <div className="stat-grid">
        <div className="stat-card">
          <strong>{newRequests.count ?? "—"}</strong>
          <span>New requests</span>
        </div>
        <div className="stat-card">
          <strong>{contactedRequests.count ?? "—"}</strong>
          <span>Contacted</span>
        </div>
        <div className="stat-card">
          <strong>{cancelledRequests.count ?? "—"}</strong>
          <span>Cancelled</span>
        </div>
        <div className="stat-card">
          <strong>{totalRequests.count ?? "—"}</strong>
          <span>Total requests</span>
        </div>
        <div className="stat-card">
          <strong>{planCount.count ?? "—"}</strong>
          <span>Available plans</span>
        </div>
        <div className="stat-card">
          <strong>{publishedPosts.count ?? "—"}</strong>
          <span>Published posts</span>
        </div>
        <div className="stat-card">
          <strong>{draftPosts.count ?? "—"}</strong>
          <span>Draft posts</span>
        </div>
      </div>

      <div className="admin-card">
        <h2>Recent consultation requests</h2>
        {recentRequests.error ? (
          <p className="admin-empty">Recent requests are temporarily unavailable.</p>
        ) : recentRequests.data?.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Received</th><th>Status</th><th></th></tr></thead>
              <tbody>{recentRequests.data.map((request) => (
                <tr key={request.id}>
                  <td>{request.full_name}</td>
                  <td>{new Date(request.created_at).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })}</td>
                  <td><span className={`badge ${request.status === "New" ? "badge-new" : request.status === "Contacted" ? "badge-contacted" : "badge-cancelled"}`}>{request.status}</span></td>
                  <td><Link className="text-link" href={`/admin/consultations?status=${encodeURIComponent(request.status)}`}>View</Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No consultation requests have been submitted yet.</p>}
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
