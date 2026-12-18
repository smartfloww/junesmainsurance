// "Add a plan" entry — renders the same PlanEditor with an empty draft.
// The [id] route also handles id === "new", so this page simply forwards.

import type { Metadata } from "next";
import PlanEditorPage from "../[id]/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Add a Plan" };

export default function NewPlanPage() {
  return PlanEditorPage({ params: Promise.resolve({ id: "new" }) });
}
