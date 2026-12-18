// Plans listing — keeps the original page-intro and plan-list design, but
// every entry now comes from Supabase and links to a dynamic detail page.
// The old static comparison table is intentionally NOT recreated.

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getAllPlans, getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Plans",
  description:
    "Explore life protection, healthcare and long-term planning with Engr. Jun Esma.",
};

export default async function PlansPage() {
  const [settings, plans] = await Promise.all([getSiteSettings(), getAllPlans()]);

  return (
    <>
      <section className="page-intro">
        <div className="container page-intro-layout">
          <div>
            <p className="eyebrow">Financial planning priorities</p>
            <h1>Professional Guidance For Your Financial Priorities.</h1>
          </div>
          <aside className="recommendation-note">
            <p className="eyebrow">A considered recommendation</p>
            <p>
              Each recommendation is based on your circumstances, priorities and budget.
              Start with the area you would like to understand; there is no
              one-size-fits-all answer.
            </p>
            <Link className="text-link" href="/book">
              Book a Consultation <span aria-hidden="true">↗</span>
            </Link>
          </aside>
        </div>
      </section>

      <section className="section compact-top">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Planning areas</p>
              <h2>Clear options. A personal recommendation.</h2>
            </div>
            <p className="section-lead">
              Learn what to ask about, then review the official product information and
              policy terms before making a decision.
            </p>
          </div>
          <div className="plan-list plan-list-large">
            {plans.length === 0 ? (
              <p className="admin-empty">
                Plans are being prepared. Please check back soon.
              </p>
            ) : (
              plans.map((plan, index) => (
                <article className="plan-entry" key={plan.id}>
                  <span className="entry-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="entry-kicker">{plan.tagline}</p>
                    <h3>{plan.heading}</h3>
                    <p>{plan.short_description}</p>
                    <p className="entry-fit">
                      <strong>Often considered by</strong> {plan.often_considered_by}
                    </p>
                    <Link className="text-link" href={`/plans/${plan.slug}`}>
                      Read more about {plan.heading} <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
          <p className="disclaimer">
            Product availability, eligibility, and benefits are subject to official policy
            terms.
          </p>
        </div>
      </section>

      <section className="section paper-section">
        <div className="container adviser-note">
          <div className="adviser-note-image">
            {settings.profile_photo_path ? (
              <Image
                src={publicMediaUrl(settings.profile_photo_path)!}
                alt="Engr. Jun Esma, Financial Adviser"
                width={360}
                height={480}
                sizes="(max-width: 680px) 76vw, 360px"
              />
            ) : (
              <div className="hero-portrait-placeholder" />
            )}
          </div>
          <div>
            <p className="eyebrow">Personal recommendation</p>
            <h2>Understand the details before making a decision.</h2>
            <p className="section-lead">
              Engr. Jun Esma brings more than 30 years of experience and one-to-one guidance
              to a careful review of your circumstances, existing arrangements and
              questions.
            </p>
            <Link className="text-link" href="/about">
              About Engr. Jun <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}
