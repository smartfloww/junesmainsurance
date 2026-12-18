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
  status: ConsultationStatus
): Promise<{ ok: boolean; message: string }> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "You are not authorized to update requests." };
  }

  if (!["New", "Contacted", "Cancelled"].includes(status)) {
    return { ok: false, message: "Invalid status." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("consultation_requests")
    .update({ status })
    .eq("id", requestId);

  if (error) {
    console.error("status update failed:", error.message);
    return { ok: false, message: "Could not update the status. Please try again." };
  }

  revalidatePath("/admin/consultations");
  revalidatePath("/admin");
  return { ok: true, message: `Status updated to ${status}.` };
}
