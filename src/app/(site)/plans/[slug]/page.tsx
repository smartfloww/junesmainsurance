// Individual plan detail page — /plans/[slug]. Dynamic content from Supabase:
// hero image, heading, tagline, short description, "often considered by",
// key points and full description. Ends with the shared CTA band.

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getPlanBySlug, getPlanKeyPoints, getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const plan = await getPlanBySlug(slug);
  if (!plan) return { title: "Plan not found" };
  return {
    title: plan.heading,
    description: plan.short_description.slice(0, 155),
  };
}

export default async function PlanDetailPage({ params }: Params) {
  const { slug } = await params;
  const [plan, settings] = await Promise.all([getPlanBySlug(slug), getSiteSettings()]);
  if (!plan) notFound();

  const keyPoints = await getPlanKeyPoints(plan.id);
  const heroUrl = publicMediaUrl(plan.hero_image_path);
  const defaultTagline = settings.default_key_point_tagline;
  const telHref = `tel:${settings.phone_number.replace(/[^\d+]/g, "")}`;

  return (
    <>
      <section className="page-intro">
        <div className="container detail-intro">
          <p className="eyebrow">
            <Link href="/plans">Plans</Link> <span aria-hidden="true">/</span>{" "}
            {plan.heading}
          </p>
          <h1>{plan.heading}</h1>
          <p className="page-lead">{plan.tagline}</p>
          <p className="page-lead">{plan.short_description}</p>
          <p className="entry-fit">
            <strong>Often considered by</strong> {plan.often_considered_by}
          </p>
          <Link className="button button-primary" href="/book">
            Book a Consultation
          </Link>
        </div>
      </section>

      {heroUrl ? (
        <section className="section compact-top" style={{ paddingTop: 0 }}>
          <div className="container">
            <figure className="detail-hero">
              <Image
                src={heroUrl}
                alt={plan.heading}
                width={1600}
                height={900}
                priority
                sizes="(max-width: 1160px) 96vw, 1160px"
              />
            </figure>
          </div>
        </section>
      ) : null}

      {keyPoints.length > 0 ? (
        <section className="section paper-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Key points</p>
                <h2>Understand the details that matter.</h2>
              </div>
              <p className="section-lead">
                The policy contract and official product documents govern benefits,
                conditions and exclusions.
              </p>
            </div>
            <div className="key-points-list">
              {keyPoints.map((point, index) => (
                <article className="key-point" key={point.id}>
                  <span className="entry-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{point.custom_tagline?.trim() || defaultTagline}</h3>
                    <p>{point.point_text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {plan.full_description ? (
        <section className="section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">The fuller picture</p>
                <h2>What this plan is about.</h2>
              </div>
              <p className="section-lead">
                Plain-language context before you read the official documents.
              </p>
            </div>
            <div className="full-description">
              {plan.full_description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section paper-section">
        <div className="container">
          <p className="eyebrow">A clear process</p>
          <h2>Questions first. Decisions in your time.</h2>
          <ol className="process-list">
            <li>
              <span>01</span>
              <div>
                <h3>Talk through your priorities</h3>
                <p>Review your needs, existing cover, priorities and budget.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Consider available options</h3>
                <p>Review relevant benefits, costs, conditions and exclusions.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Choose your next step</h3>
                <p>Take time to understand the policy information before deciding.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="section cta-section">
        <div className="container cta-band">
          <div>
            <p className="eyebrow eyebrow-light">Personal guidance</p>
            <h2>Discuss {plan.heading} with Engr. Jun.</h2>
            <p>Bring your questions about your priorities and available options.</p>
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
    </>
  );
}
