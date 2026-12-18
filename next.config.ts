import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHostname = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Use the compiler API for builds; the CLI child process is blocked in
    // restricted build environments, while the installed TS 5.9 API is present.
    useTypeScriptCli: false,
    // Support 12 MB images and the blog editor's 100 MB videos, plus multipart overhead.
    serverActions: {
      bodySizeLimit: "101mb",
    },
  },
  images: {
    // Website media is served from Supabase Storage (public bucket "website-media").
    // Read the host from .env.local so it matches the configured Supabase project.
    // Serve these public assets directly; this avoids the server-side image
    // optimizer rejecting Supabase's DNS64/NAT64 address in some environments.
    unoptimized: true,
    remotePatterns: supabaseHostname
      ? [
          {
            protocol: "https",
            hostname: supabaseHostname,
            pathname: "/storage/v1/object/public/website-media/**",
          },
        ]
      : [],
  },
};

export default nextConfig;
