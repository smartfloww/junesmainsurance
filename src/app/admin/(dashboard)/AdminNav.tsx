"use client";

// Sidebar navigation for the admin dashboard, with active-page highlight and
// a mobile toggle. Signs out through Supabase auth, then returns to the
// login page.

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

const NAV = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", exact: true },
      { href: "/admin/consultations", label: "Consultation Requests" },
    ],
  },
  {
    label: "Website content",
    items: [
      { href: "/admin/plans", label: "Plans" },
      { href: "/admin/blog", label: "Blog Posts" },
      { href: "/admin/settings", label: "Site Settings" },
    ],
  },
];

export default function AdminNav({ userEmail }: { userEmail: string }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  function isActive(href: string, exact?: boolean) {
    return exact ? pathname === href : pathname.startsWith(href);
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className={`admin-side${open ? " is-open" : ""}`}>
      <div>
        <Link className="brand" href="/admin" aria-label="Admin dashboard home">
          <span className="admin-brand-mark">
            <Image
              src="/brand-mark.png"
              alt=""
              width={512}
              height={512}
              aria-hidden="true"
              priority
            />
          </span>
          <span className="admin-brand-copy">
            <strong>Jun Esma</strong>
            <small>Admin dashboard</small>
          </span>
        </Link>
        <button
          className="admin-mobile-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="admin-navigation"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
        </button>
      </div>
      <nav id="admin-navigation" className="admin-nav" aria-label="Admin navigation" onClick={() => setOpen(false)}>
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="admin-nav-label">{group.label}</p>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={isActive(item.href, item.exact) ? "current" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
        ))}
        <div>
          <p className="admin-nav-label">Account</p>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            style={{
              all: "unset",
              cursor: "pointer",
              display: "flex",
              gap: 10,
              padding: "10px 12px",
              borderRadius: 3,
              color: "#d9dfe3",
              fontSize: ".87rem",
              width: "100%",
            }}
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </nav>
      <p style={{ margin: "22px 4px 0", color: "#8b959d", fontSize: ".72rem", wordBreak: "break-all" }}>
        {userEmail}
      </p>
    </aside>
  );
}
