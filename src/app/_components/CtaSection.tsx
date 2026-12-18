// The shared consultation call-to-action band used at the bottom of the home,
// plans, plan detail, about and blog pages. Wording is fixed (not per-plan
// editable) so every page ends with the same invitation.

import Link from "next/link";
import type { SiteSettings } from "@/lib/types";

export default function CtaSection({ settings }: { settings: SiteSettings }) {
  const telHref = `tel:${settings.phone_number.replace(/[^\d+]/g, "")}`;

  return (
    <section className="section cta-section">
      <div className="container cta-band">
        <div>
          <p className="eyebrow eyebrow-light">A conversation, at your pace</p>
          <h2>Start with what matters to you.</h2>
          <p>Book a private conversation about your financial priorities.</p>
        </div>
        <div className="cta-actions">
          <Link className="button button-light" href="/book">
            Book a Consultation
          </Link>
          <a className="light-phone" href={telHref}>
            Call {settings.phone_number}
          </a>
        </div>
      </div>
    </section>
  );
}
