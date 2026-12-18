// Plan editor page (shared by /admin/plans/new and /admin/plans/[id]).
// Contains all plan fields, the key-points editor and the hero image upload.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PlanEditor from "./PlanEditor";

export const metadata: Metadata = { title: "Edit Plan" };
export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadataForPlanEditor(id: string): Promise<string> {
  if (id === "new") return "Add a plan";
  const supabase = await createClient();
  const { data } = await supabase
    .from("plans")
    .select("heading")
    .eq("id", id)
    .maybeSingle();
  return data ? `Edit ${data.heading}` : "Edit plan";
}

export default async function PlanEditorPage({ params }: PageProps) {
  const { id } = await params;
  const isNew = id === "new";

  const supabase = await createClient();

  if (isNew) {
    return (
      <PlanEditor
        plan={{
          id: "",
          slug: "",
          heading: "",
          tagline: "",
          short_description: "",
          often_considered_by: "",
          full_description: "",
          is_featured: false,
          is_published: true,
          display_order: 1,
          hero_image_path: null,
        }}
        keyPoints={[]}
        isNew
      />
    );
  }

  const [{ data: plan }, { data: keyPoints }, { count }] = await Promise.all([
    supabase.from("plans").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("plan_key_points")
      .select("*")
      .eq("plan_id", id)
      .order("display_order", { ascending: true }),
    supabase.from("plans").select("id", { count: "exact", head: true }),
  ]);

  if (!plan) notFound();

  return (
    <PlanEditor
      plan={{
        id: plan.id,
        slug: plan.slug,
        heading: plan.heading,
        tagline: plan.tagline,
        short_description: plan.short_description,
        often_considered_by: plan.often_considered_by,
        full_description: plan.full_description,
        is_featured: plan.is_featured,
        is_published: plan.is_published,
        display_order: plan.display_order,
        hero_image_path: plan.hero_image_path,
      }}
      keyPoints={(keyPoints ?? []).map((kp) => ({
        id: kp.id,
        point_text: kp.point_text,
        custom_tagline: kp.custom_tagline,
      }))}
      isNew={false}
      maxOrder={(count ?? 0) + 1}
    />
  );
}
