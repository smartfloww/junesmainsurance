// Site settings editor: profile photo (1:1 crop), home artwork, contact
// details, About copy and the shared default key-point tagline.

import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/client";
import { publicMediaUrl } from "@/lib/supabase/storage";
import SettingsForm from "./SettingsForm";

export const metadata: Metadata = { title: "Site Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  const settings = {
    profile_photo_path: data?.profile_photo_path ?? null,
    home_artwork_path: data?.home_artwork_path ?? null,
    adviser_name: data?.adviser_name ?? "Engr. Jun Esma",
    adviser_role: data?.adviser_role ?? "Financial Adviser",
    phone_number: data?.phone_number ?? "",
    email_address: data?.email_address ?? "",
    facebook_url: data?.facebook_url ?? "",
    about_heading: data?.about_heading ?? "",
    about_paragraph_1: data?.about_paragraph_1 ?? "",
    about_paragraph_2: data?.about_paragraph_2 ?? "",
    default_key_point_tagline: data?.default_key_point_tagline ?? "",
  };

  return (
    <>
      <div className="admin-header">
        <h1>Site Settings</h1>
      </div>
      <SettingsForm
        settings={settings}
        profilePhotoUrl={publicMediaUrl(settings.profile_photo_path)}
        homeArtworkUrl={publicMediaUrl(settings.home_artwork_path)}
      />
    </>
  );
}
