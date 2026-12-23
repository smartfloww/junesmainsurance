// Server actions for signed-in site settings text updates.

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/client";
import { NotAuthenticatedError, requireAuthenticatedUser } from "@/lib/auth";

export interface SettingsResult {
  ok: boolean;
  message: string;
}

async function assertAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAuthenticatedError();
  await requireAuthenticatedUser(user.id);
}

function revalidatePublicPages() {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/plans");
  revalidatePath("/book");
}

export interface SettingsInput {
  adviser_name: string;
  adviser_role: string;
  phone_number: string;
  email_address: string;
  facebook_url: string;
  about_heading: string;
  about_paragraph_1: string;
  about_paragraph_2: string;
  default_key_point_tagline: string;
}

export async function updateSiteSettings(input: SettingsInput): Promise<SettingsResult> {
  try {
    await assertAuthenticatedUser();
  } catch {
    return { ok: false, message: "Not authorized." };
  }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email_address);
  if (!input.phone_number.trim() || !emailOk) {
    return { ok: false, message: "Please provide a valid phone number and email address." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .update({
      adviser_name: input.adviser_name.trim(),
      adviser_role: input.adviser_role.trim(),
      phone_number: input.phone_number.trim(),
      email_address: input.email_address.trim(),
      facebook_url: input.facebook_url.trim(),
      about_heading: input.about_heading.trim(),
      about_paragraph_1: input.about_paragraph_1.trim(),
      about_paragraph_2: input.about_paragraph_2.trim(),
      default_key_point_tagline: input.default_key_point_tagline.trim() || "Key points to review",
    })
    .eq("id", true);

  if (error) {
    console.error("updateSiteSettings failed:", error.message);
    return { ok: false, message: "Settings could not be saved. Please try again." };
  }

  revalidatePublicPages();
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}

