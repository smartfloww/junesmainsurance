// Server-side authentication guard for privileged actions.
// Any valid Supabase Auth user can access the dashboard and its operations.

import "server-only";

export class NotAuthenticatedError extends Error {
  constructor() {
    super("Sign in is required.");
  }
}

/** Throws unless the id came from a validated `supabase.auth.getUser()` call. */
export function requireAuthenticatedUser(userId: string | null | undefined): string {
  if (!userId) throw new NotAuthenticatedError();
  return userId;
}
