"use client";

// Port of the original site header: sticky nav, brass underline hovers,
// mobile drawer, current-page highlight. usePathname replaces the hardcoded
// class="current" of the static HTML.

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  { href: "/plans", label: "Plans", match: (p: string) => p.startsWith("/plans") },
  { href: "/about", label: "About", match: (p: string) => p.startsWith("/about") },
  { href: "/blog", label: "Blog", match: (p: string) => p.startsWith("/blog") },
];

export default function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the drawer whenever navigation happens.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link
          className="brand"
          href="/"
          aria-label="Engr. Jun Esma, home"
        >
          <Image
            className="brand-logo"
            src="/brand-logo.png"
            alt="Jun Esma Financial Advisory"
            width={959}
            height={300}
            priority
          />
        </Link>

        <nav
          className={`site-nav${menuOpen ? " is-open" : ""}`}
          id="nav-links"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const current = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={current ? "current" : undefined}
                aria-current={current ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            className={`nav-cta${pathname.startsWith("/book") ? " current" : ""}`}
            href="/book"
          >
            Book a Consultation
          </Link>
        </nav>

        <button
          className="nav-toggle"
          id="nav-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="nav-links"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
        </button>
      </div>
    </header>
  );
}
