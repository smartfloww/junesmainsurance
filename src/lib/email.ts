// Transactional email via Brevo (https://www.brevo.com). Server-side only:
// BREVO_API_KEY never reaches the browser.
//
// This single adapter sends both the admin notification and visitor
// confirmation. Email content and the consultation workflow live below.

import "server-only";
import {
  adminNotificationEmail,
  brevoApiKey,
  brevoSenderEmail,
  brevoSenderName,
  siteUrl,
} from "@/lib/env";
import type { ConsultationFormValues } from "@/lib/validation";

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

async function sendEmail(payload: EmailPayload): Promise<{ ok: boolean; error?: string }> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": brevoApiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: brevoSenderEmail(), name: brevoSenderName() },
      to: [{ email: payload.to }],
      subject: payload.subject,
      htmlContent: payload.html,
      textContent: payload.text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    return { ok: false, error: `Brevo responded ${response.status}: ${body.slice(0, 300)}` };
  }
  return { ok: true };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

/** Email sent to the administrator: full request details for follow-up. */
export async function sendAdminNotification(values: ConsultationFormValues) {
  const rows = [
    ["Full name", values.fullName],
    ["Date of birth", formatDate(values.dateOfBirth)],
    ["Mobile number", values.mobileNumber],
    ["Email", values.email],
    ["Purpose of insurance", values.purposeOfInsurance],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 14px;border:1px solid #dcd9cf;font-weight:700;width:180px;">${escapeHtml(
          label as string
        )}</td><td style="padding:8px 14px;border:1px solid #dcd9cf;">${escapeHtml(
          value as string
        )}</td></tr>`
    )
    .join("");

  return sendEmail({
    to: adminNotificationEmail(),
    subject: `New consultation request — ${values.fullName}`,
    html: `
      <div style="font-family:Georgia,serif;color:#172b3a;">
        <h2 style="font-weight:400;margin:0 0 6px;">New consultation request</h2>
        <p style="color:#59666c;font-family:system-ui,sans-serif;font-size:13px;margin:0 0 18px;">
          Submitted through the website on ${new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" })} (Philippine time).
        </p>
        <table style="border-collapse:collapse;font-family:system-ui,sans-serif;font-size:14px;">${rows}</table>
        <p style="font-family:system-ui,sans-serif;font-size:13px;color:#59666c;margin-top:18px;">
          Open the <a href="${siteUrl()}/admin/consultations">admin dashboard</a> to review this request and update its status.
        </p>
      </div>`,
    text:
      `New consultation request\n\n` +
      `Full name: ${values.fullName}\n` +
      `Date of birth: ${formatDate(values.dateOfBirth)}\n` +
      `Mobile number: ${values.mobileNumber}\n` +
      `Email: ${values.email}\n` +
      `Purpose of insurance: ${values.purposeOfInsurance}\n\n` +
      `Review it in the admin dashboard: ${siteUrl()}/admin/consultations`,
  });
}

/** Email sent to the visitor: friendly confirmation + contact details. */
export async function sendVisitorConfirmation(values: ConsultationFormValues) {
  return sendEmail({
    to: values.email,
    subject: "Your consultation request has been received",
    html: `
      <div style="font-family:Georgia,serif;color:#172b3a;">
        <p style="font-family:system-ui,sans-serif;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#755e37;font-weight:700;margin:0 0 10px;">Engr. Jun Esma · Financial Adviser</p>
        <h2 style="font-weight:400;margin:0 0 14px;">Thank you, ${escapeHtml(values.fullName.split(" ")[0])}.</h2>
        <p style="font-family:system-ui,sans-serif;font-size:14px;line-height:1.7;color:#31424d;margin:0 0 14px;">
          Your consultation request has been received. Engr. Jun will review it and reach out to you at
          ${escapeHtml(values.mobileNumber)} or ${escapeHtml(values.email)} to arrange a convenient time.
        </p>
        <p style="font-family:system-ui,sans-serif;font-size:14px;line-height:1.7;color:#31424d;margin:0 0 14px;">
          You wrote: <em>&ldquo;${escapeHtml(values.purposeOfInsurance)}&rdquo;</em>
        </p>
        <p style="font-family:system-ui,sans-serif;font-size:13px;color:#59666c;margin:24px 0 0;">
          Need to reach us first? Call 0998 077 0277 or reply to this email.
        </p>
      </div>`,
    text:
      `Thank you, ${values.fullName.split(" ")[0]}.\n\n` +
      `Your consultation request has been received. Engr. Jun will review it and reach out to you at ` +
      `${values.mobileNumber} or ${values.email} to arrange a convenient time.\n\n` +
      `You wrote: "${values.purposeOfInsurance}"\n\n` +
      `Need to reach us first? Call 0998 077 0277 or reply to this email.`,
  });
}
