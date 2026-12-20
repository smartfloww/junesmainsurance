// Environment access and validation. All server-side secrets are read through
// this module, which fails fast with a clear message when something is missing.

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Copy .env.example to .env.local and fill in the values (see README).`
    );
  }
  return value;
}

/** Public Supabase URL — safe to use in the browser. */
export function supabaseUrl(): string {
  return required("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
}

/** Anonymous key — public by design, protected by Row Level Security. */
export function supabaseAnonKey(): string {
  return required("NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

/** Service-role key — bypasses RLS. Server-side ONLY. */
export function supabaseServiceKey(): string {
  return required("SUPABASE_SERVICE_ROLE_KEY");
}

export function resendApiKey(): string {
  return required("RESEND_API_KEY");
}

export function resendSenderEmail(): string {
  return required("RESEND_SENDER_EMAIL");
}

export function resendSenderName(): string {
  return required("RESEND_SENDER_NAME");
}

export function adminNotificationEmail(): string {
  return required("ADMIN_NOTIFICATION_EMAIL");
}

/** Public site URL without a trailing slash, for links inside emails. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}
