// Public server actions: consultation submission.
//
// Flow: validate -> insert via service-role client (the public has no INSERT
// policy on consultation_requests) -> email admin + visitor -> report result.
// The form disables its submit button while pending to prevent duplicates.

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { consultationFormSchema } from "@/lib/validation";
import { sendAdminNotification, sendVisitorConfirmation } from "@/lib/email";

export interface SubmitResult {
  ok: boolean;
  message: string;
}

export async function submitConsultationRequest(
  raw: Record<string, unknown>
): Promise<SubmitResult> {
  const parsed = consultationFormSchema.safeParse({
    fullName: raw.fullName,
    dateOfBirth: raw.dateOfBirth,
    mobileNumber: raw.mobileNumber,
    email: raw.email,
    purposeOfInsurance: raw.purposeOfInsurance,
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      message: first?.message ?? "Please review the highlighted fields and try again.",
    };
  }

  const values = parsed.data;

  const admin = createAdminClient();
  const { error } = await admin.from("consultation_requests").insert({
    full_name: values.fullName,
    date_of_birth: values.dateOfBirth,
    mobile_number: values.mobileNumber,
    email: values.email,
    purpose_of_insurance: values.purposeOfInsurance,
    status: "New",
  });

  if (error) {
    console.error("consultation insert failed:", error.message);
    return {
      ok: false,
      message:
        "We could not save your request right now. Please try again, or call 0998 077 0277.",
    };
  }

  // The request is saved; emails are best-effort so a temporary email outage
  // never loses an inquiry. Failures are logged for follow-up.
  const [adminMail, visitorMail] = await Promise.allSettled([
    sendAdminNotification(values),
    sendVisitorConfirmation(values),
  ]);

  if (adminMail.status === "rejected") {
    console.error("admin notification email failed:", adminMail.reason);
  } else if (adminMail.value.ok === false) {
    console.error("admin notification email failed:", adminMail.value.error);
  }
  if (visitorMail.status === "rejected") {
    console.error("visitor confirmation email failed:", visitorMail.reason);
  } else if (visitorMail.value.ok === false) {
    console.error("visitor confirmation email failed:", visitorMail.value.error);
  }

  revalidatePath("/admin/consultations");

  return {
    ok: true,
    message:
      "Thank you. Your consultation request has been received — Engr. Jun will be in touch with you soon.",
  };
}
