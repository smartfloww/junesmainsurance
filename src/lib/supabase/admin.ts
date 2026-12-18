// Server-only, privileged Supabase client.
//
// The service-role key bypasses Row Level Security. Import ONLY from server
// actions and route handlers that have already verified the current user is
// signed in (see src/lib/auth.ts), or from the public consultation
// submission flow, which writes a single validated row into a table the
// public cannot otherwise touch.

import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseServiceKey, supabaseUrl } from "@/lib/env";

export function createAdminClient() {
  return createSupabaseClient(supabaseUrl(), supabaseServiceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
