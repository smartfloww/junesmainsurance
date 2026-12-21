// Port of the original footer. Contact details come from site_settings so the
// administrator can change them from the dashboard.

import Link from "next/link";
import Image from "next/image";
import type { SiteSettings } from "@/lib/types";

export default function SiteFooter({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();
  const telHref = `tel:${settings.phone_number.replace(/[^\d+]/g, "")}`;

  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-intro">
          <Link className="brand brand-light" href="/" aria-label="Engr. Jun Esma, home">
            <span className="footer-brand-mark">
              <Image
                src="/brand-mark.png"
                alt=""
                width={512}
                height={512}
                aria-hidden="true"
              />
            </span>
            <span className="brand-copy">
              <strong>Engr. Jun Esma</strong>
              <small>Financial Adviser</small>
            </span>
          </Link>
          <p>Personal financial guidance, grounded in experience and a careful conversation.</p>
        </div>
        <div className="footer-column">
          <h2>Explore</h2>
          <Link href="/plans">Plans</Link>
          <Link href="/about">About</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/book">Book</Link>
        </div>
        <div className="footer-column">
          <h2>Get in touch</h2>
          <a href={telHref}>{settings.phone_number}</a>
          <a href={`mailto:${settings.email_address}`}>{settings.email_address}</a>
          <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer">
            Facebook
          </a>
        </div>
      </div>
      <div className="container footer-credentials">
        ECE <span>·</span> MMExM <span>·</span> LUTCF <span>·</span> CIS <span>·</span> RFC <span>·</span> MDRT-COT
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>© {year} Engr. Jun Esma</span>
          <span>Product availability, eligibility, and benefits are subject to official policy terms.</span>
        </div>
      </div>
    </footer>
  );
}
