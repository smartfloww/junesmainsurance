// Plans listing in the admin: every plan (published or not), reorder buttons,
// featured toggle, edit/delete actions.

import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { publicMediaUrl } from "@/lib/supabase/storage";
import PlanListRow from "./PlanListRow";

export const metadata: Metadata = { title: "Plans" };
export const dynamic = "force-dynamic";

export default async function AdminPlansPage() {
  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("id, slug, heading, tagline, hero_image_path, is_featured, is_published, display_order")
    .order("display_order", { ascending: true });

  const list = plans ?? [];

  return (
    <>
      <div className="admin-header">
        <h1>Plans</h1>
        <div className="admin-header-actions">
          <Link className="button button-primary" href="/admin/plans/new">
            + Add a plan
          </Link>
        </div>
      </div>

      <div className="admin-card">
        <p className="admin-card-sub">
          Plans appear on the website in this order. A published plan shows up on the Plans
          page; a featured plan also appears on the homepage (maximum 3).
        </p>

        {list.length === 0 ? (
          <p className="admin-empty">
            No plans yet. Click “Add a plan” to create the first one.
          </p>
        ) : (
          list.map((plan, index) => (
            <div className="admin-list-item" key={plan.id}>
              <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                {plan.hero_image_path ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin preview, arbitrary Supabase host during setup
                  <img
                    className="admin-list-item-image"
                    src={publicMediaUrl(plan.hero_image_path) ?? ""}
                    alt=""
                  />
                ) : (
                  <div className="admin-list-item-image" />
                )}
                <div>
                  <p className="admin-list-item-title">{plan.heading}</p>
                  <p className="admin-list-item-meta">
                    {plan.is_published ? "Published" : "Unpublished"} · Featured on homepage:{" "}
                    {plan.is_featured ? "yes" : "no"} · Order {plan.display_order}
                  </p>
                </div>
              </div>
              <PlanListRow planId={plan.id} isFirst={index === 0} isLast={index === list.length - 1} />
            </div>
          ))
        )}
      </div>
    </>
  );
}
