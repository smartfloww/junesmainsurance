// Consultation requests management: statistics, a filterable table of every
// request, and per-request status changes. RLS only lets signed-in users
// see this data.

import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/client";
import type { ConsultationStatus } from "@/lib/types";
import ConsultationActions from "./ConsultationActions";

export const metadata: Metadata = { title: "Consultation Requests" };
export const dynamic = "force-dynamic";

const STATUSES: ConsultationStatus[] = ["New", "Contacted", "Cancelled"];

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(value: string): string {
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
}

export default async function ConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const activeStatus =
    status && STATUSES.includes(status as ConsultationStatus)
      ? (status as ConsultationStatus)
      : "New";

  const supabase = await createClient();

  let query = supabase
    .from("consultation_requests")
    .select("*")
    .order("created_at", { ascending: false });
  query = query.eq("status", activeStatus);

  const [requestsResult, totalResult, newResult, contactedResult, cancelledResult] =
    await Promise.all([
      query,
      supabase.from("consultation_requests").select("id", { count: "exact", head: true }),
      supabase
        .from("consultation_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "New"),
      supabase
        .from("consultation_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "Contacted"),
      supabase
        .from("consultation_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "Cancelled"),
    ]);

  const requests = requestsResult.data ?? [];
  const countsFailed = [totalResult, newResult, contactedResult, cancelledResult].some((result) => result.error);

  return (
    <>
      <div className="admin-header">
        <h1>Consultation Requests</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <strong>{totalResult.error ? "—" : totalResult.count ?? 0}</strong>
          <span>Total requests</span>
        </div>
        <div className="stat-card">
          <strong>{newResult.error ? "—" : newResult.count ?? 0}</strong>
          <span>New</span>
        </div>
        <div className="stat-card">
          <strong>{contactedResult.error ? "—" : contactedResult.count ?? 0}</strong>
          <span>Contacted</span>
        </div>
        <div className="stat-card">
          <strong>{cancelledResult.error ? "—" : cancelledResult.count ?? 0}</strong>
          <span>Cancelled</span>
        </div>
      </div>

      <div className="admin-card">
        {countsFailed || requestsResult.error ? (
          <p className="notice notice-error" role="alert">
            {requestsResult.error
              ? "Consultation requests could not be loaded. Refresh the page or check the database connection."
              : "Some request counts could not be loaded. Refresh the page or check the database connection."}
          </p>
        ) : null}
        <div className="admin-header" style={{ marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            {activeStatus} requests
          </h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {STATUSES.map((s) => (
              <a
                key={s}
                className={`button button-small ${activeStatus === s ? "button-primary" : "button-secondary"}`}
                href={`/admin/consultations?status=${encodeURIComponent(s)}`}
              >
                {s}
              </a>
            ))}
          </div>
        </div>

        {requestsResult.error ? null : requests.length === 0 ? (
          <p className="admin-empty">
            No consultation requests{activeStatus ? ` with status "${activeStatus}"` : ""} yet.
            When someone submits the Book form, their request appears here.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Submitted</th>
                  <th>Full name</th>
                  <th>Date of birth</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Purpose of insurance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatDateTime(request.created_at)}
                    </td>
                    <td style={{ fontWeight: 700 }}>{request.full_name}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatDate(request.date_of_birth)}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{request.mobile_number}</td>
                    <td>
                      <a href={`mailto:${request.email}`}>{request.email}</a>
                    </td>
                    <td style={{ maxWidth: 320 }}>{request.purpose_of_insurance}</td>
                    <td>
                      {request.status === "New" ? (
                        <ConsultationActions requestId={request.id} />
                      ) : (
                        <span className={`badge ${request.status === "Contacted" ? "badge-contacted" : "badge-cancelled"}`}>
                          {request.status} · Final
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
