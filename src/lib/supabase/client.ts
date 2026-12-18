// Supabase client factories.
//
// - createBrowserClient (from @supabase/ssr) handles the session cookie in
//   client components; the anon key is safe to ship to the browser because
//   RLS protects every table.
// - createServerClient is used inside server components, server actions and
//   route handlers. Requests carry the signed-in user's identity, so RLS
//   policies apply.
// - The service-role client (supabase-admin.ts) bypasses RLS and exists only
//   in trusted server code.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a server component render; middleware refreshes
          // sessions instead. Safe to ignore.
        }
      },
    },
  });
}
