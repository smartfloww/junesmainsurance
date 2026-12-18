"use server";

// Dashboard server actions for consultation requests. Every action verifies
// a signed-in user before touching data (proxy + layout + this check + RLS).

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";
import type { ConsultationStatus } from "@/lib/types";

async function assertAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAuthenticatedError();

  // Every Supabase Auth user is allowed to use the dashboard.
  await requireAuthenticatedUser(user.id);
}

export async function updateConsultationStatus(
  requestId: string,
  status: Exclude<ConsultationStatus, "New">
): Promise<{ ok: boolean; message: string }> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "You are not authorized to update requests." };
  }

  if (status !== "Contacted" && status !== "Cancelled") {
    return { ok: false, message: "Invalid status." };
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return { ok: false, message: "Invalid consultation request." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("consultation_requests")
    .update({ status })
    .eq("id", requestId)
    .eq("status", "New")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("status update failed:", error.message);
    return { ok: false, message: "Could not update the status. Please try again." };
  }

  if (!data) {
    return {
      ok: false,
      message: "This request has already been finalized or no longer exists. Refresh the page to see its current status.",
    };
  }

  revalidatePath("/admin/consultations");
  revalidatePath("/admin");
  return { ok: true, message: `Status updated to ${status}.` };
}
