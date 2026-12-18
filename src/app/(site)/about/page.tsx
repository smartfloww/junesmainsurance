// About — preserves the original layout. The heading, two intro paragraphs
// and profile photo come from site_settings so they are editable in the admin.

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  description:
    "Get to know Engr. Jun Esma, a financial adviser with 30+ years of experience and credentials in engineering, management and financial services.",
};

export default async function AboutPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <section className="section about-hero">
        <div className="container about-layout">
          <div className="about-copy">
            <p className="eyebrow">About Engr. Jun Esma</p>
            <h1>{settings.about_heading}</h1>
            <p className="section-lead">{settings.about_paragraph_1}</p>
            {settings.about_paragraph_2 ? (
              <p className="section-lead">{settings.about_paragraph_2}</p>
            ) : null}
            <Link className="button button-primary" href="/book">
              Book a Consultation
            </Link>
          </div>
          <figure className="about-portrait">
            {settings.profile_photo_path ? (
              <Image
                src={publicMediaUrl(settings.profile_photo_path)!}
                alt={`${settings.adviser_name}, ${settings.adviser_role}`}
                width={410}
                height={547}
                priority
              />
            ) : (
              <div className="hero-portrait-placeholder" />
            )}
            <figcaption>
              {settings.adviser_name} <span>{settings.adviser_role}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="section paper-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Two foundations</p>
              <h2>
                Disciplined in the details.
                <br />
                Personal in the relationship.
              </h2>
            </div>
            <p className="section-lead">
              Technical training and a management perspective inform a careful, considered
              approach to financial guidance.
            </p>
          </div>
          <div className="foundation-grid">
            <article>
              <span>01</span>
              <h3>Engineering Foundation</h3>
              <p>
                Electronics and Communications Engineering taught me to look closely,
                understand how systems work and respect the details.
              </p>
            </article>
            <article>
              <span>02</span>
              <h3>Management Perspective</h3>
              <p>
                Management studies strengthened my appreciation for sound decisions,
                long-term thinking and the responsibilities families balance.
              </p>
            </article>
            <article>
              <span>03</span>
              <h3>More Than Three Decades</h3>
              <p>
                Years in insurance and financial services have reinforced that a useful
                plan must fit the person and family it is meant to serve.
              </p>
            </article>
            <article>
              <span>04</span>
              <h3>Today</h3>
              <p>
                I continue to guide clients with a steady, practical approach, making room
                for questions before decisions.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Professional credentials</p>
              <h2>Training and recognition.</h2>
            </div>
            <p className="section-lead">
              A record of study and professional experience. The conversation always
              begins with what is relevant to you.
            </p>
          </div>
          <div className="credential-grid">
            <article>
              <strong>ECE</strong>
              <p>Electronics and Communications Engineering</p>
            </article>
            <article>
              <strong>MMExM</strong>
              <p>Master in Management for Executives</p>
            </article>
            <article>
              <strong>LUTCF</strong>
              <p>Life Underwriter Training Council Fellow</p>
            </article>
            <article>
              <strong>CIS</strong>
              <p>Chartered Investment Strategist</p>
            </article>
            <article>
              <strong>RFC</strong>
              <p>Registered Financial Consultant</p>
            </article>
            <article>
              <strong>MDRT-COT</strong>
              <p>Million Dollar Round Table, Court of the Table</p>
            </article>
          </div>
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}
