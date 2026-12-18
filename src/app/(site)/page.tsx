// Homepage — preserves the original section order: hero, trust strip,
// "why protection comes first", featured plans, audience, adviser, process,
// CTA. Featured plans and all copy settings come from Supabase.

import Link from "next/link";
import Image from "next/image";
import CtaSection from "@/app/_components/CtaSection";
import { publicMediaUrl } from "@/lib/supabase/storage";
import { getFeaturedPlans, getSiteSettings } from "@/lib/queries";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, plans] = await Promise.all([getSiteSettings(), getFeaturedPlans()]);
  const artworkUrl = publicMediaUrl(settings.home_artwork_path);

  return (
    <>
      <section className="home-hero">
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="eyebrow">Financial advice, thoughtfully given</p>
            <h1>
              Protect what matters.
              <br />
              <em>Plan with confidence.</em>
            </h1>
            <p className="hero-intro">
              Work one to one with an experienced adviser to understand your priorities,
              compare options and make considered decisions for the people and plans that
              matter to you.
            </p>
            <div className="button-row">
              <Link className="button button-primary" href="/plans">
                Explore Plans
              </Link>
              <Link className="text-link" href="/book">
                Book a Consultation <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <p className="hero-credential">
              Engr. Jun Esma <span>·</span> 30+ years of experience
            </p>
          </div>
          <figure className="hero-portrait">
            {settings.profile_photo_path ? (
              <Image
                src={publicMediaUrl(settings.profile_photo_path)!}
                alt="Engr. Jun Esma, Financial Adviser"
                width={900}
                height={1200}
                priority
              />
            ) : (
              <div className="hero-portrait-placeholder" />
            )}
            <figcaption>
              <span>Personal guidance</span>
              <span>Built around your priorities</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="trust-strip" aria-label="Professional experience">
        <div className="container trust-grid">
          <div>
            <strong>30+</strong>
            <span>Years of experience</span>
          </div>
          <div>
            <strong>MDRT-COT</strong>
            <span>Professional recognition</span>
          </div>
          <div>
            <strong>1:1</strong>
            <span>Personal guidance</span>
          </div>
          <p>Clear explanations. Time for your questions.</p>
        </div>
      </section>

      <section className="section protection-section">
        <div className="container protection-layout">
          <figure className="sunset-art">
            {artworkUrl ? (
              <Image
                src={artworkUrl}
                alt="Illustrative artwork about planning for what matters most"
                width={720}
                height={860}
                loading="eager"
                sizes="(max-width: 680px) 88vw, (max-width: 900px) 40vw, 520px"
              />
            ) : (
              <div className="sunset-art-placeholder" />
            )}
            <figcaption>A thoughtful plan begins with what matters most.</figcaption>
          </figure>
          <div className="protection-copy">
            <p className="eyebrow">Why protection comes first</p>
            <h2>
              Care for today.
              <br />
              Make room for tomorrow.
            </h2>
            <p className="section-lead">
              Before looking ahead, it helps to understand what you are protecting now: the
              people who rely on you, the work you have built and the choices you want to
              keep open.
            </p>
            <ol className="numbered-list">
              <li>
                <span>01</span>
                <div>
                  <h3>Look after the people who depend on you</h3>
                  <p>Consider the financial responsibilities your family may need to manage.</p>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <h3>Understand your health coverage</h3>
                  <p>Review existing benefits and the policy details that may apply to you.</p>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <h3>Plan with a longer view</h3>
                  <p>Make space for savings and retirement goals alongside today&apos;s priorities.</p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="section paper-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Planning priorities</p>
              <h2>Protection and planning for every stage of life.</h2>
            </div>
            <p className="section-lead">
              Start with the questions that matter to you. Each conversation is personal; a
              recommendation depends on your circumstances and the terms of available
              products.
            </p>
          </div>
          <div className="plan-list">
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
                      Explore {plan.heading} <span aria-hidden="true">↗</span>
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

      <section className="section audience-section">
        <div className="container audience-layout">
          <div>
            <p className="eyebrow">A personal conversation</p>
            <h2>Advice that starts with your life, not a script.</h2>
          </div>
          <div>
            <p className="section-lead">
              Whether you are supporting a household, beginning a family, building your
              career or looking toward retirement, the first step is the same: talk through
              what matters to you.
            </p>
            <Link className="text-link" href="/about">
              Meet Engr. Jun Esma <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
        <div className="container audience-words" aria-label="People Engr. Jun works with">
          <span>Breadwinners</span>
          <span>Young families</span>
          <span>Working professionals</span>
          <span>Long-term planners</span>
          <span>Future retirees</span>
        </div>
      </section>

      <section className="section adviser-section">
        <div className="container adviser-layout">
          <div className="adviser-stats">
            <div>
              <strong>30+</strong>
              <span>years in insurance and financial services</span>
            </div>
            <div>
              <strong>1:1</strong>
              <span>guidance from a personal adviser</span>
            </div>
          </div>
          <div>
            <p className="eyebrow">An adviser, not a call centre</p>
            <h2>
              Experience matters.
              <br />
              So does listening.
            </h2>
            <p className="section-lead">
              An engineering and management background brings care for the details. More
              than three decades in financial services have reinforced the importance of
              understanding each person&apos;s situation before discussing options.
            </p>
            <Link className="text-link" href="/about">
              More about Jun <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section process-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A clear process</p>
              <h2>
                Understand first.
                <br />
                Decide in your own time.
              </h2>
            </div>
            <p className="section-lead">
              A consultation is a conversation—not a commitment. Bring your questions and
              take the time you need to understand the details.
            </p>
          </div>
          <ol className="process-list">
            <li>
              <span>01</span>
              <div>
                <h3>Talk through your priorities</h3>
                <p>Share what you want to protect or plan for.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Review relevant options</h3>
                <p>Discuss the terms, costs, eligibility and limits that apply.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Choose your next step</h3>
                <p>Take away a clearer understanding before you decide.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}
