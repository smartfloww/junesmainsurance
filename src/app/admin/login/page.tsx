// Dashboard login page — email + password only. Accounts are created in
// Supabase Authentication; there is no registration or password reset UI.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/admin");

  return (
    <div className="admin-login-wrap">
      <div className="admin-login-card">
        <p className="eyebrow">Engr. Jun Esma</p>
        <h1>Admin sign in</h1>
        <p className="form-intro">
          Enter the email and password for your Supabase account. Accounts are managed
          through the Supabase dashboard.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
