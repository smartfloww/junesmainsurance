// Book page — replaces the old long form with exactly five fields:
// Full Name, Date of Birth, Mobile Number, Email, Purpose of Insurance.

import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/queries";
import ConsultationForm from "./ConsultationForm";

export const metadata: Metadata = {
  title: "Book a Consultation",
  description:
    "Request a private consultation with Engr. Jun Esma. Share your details and purpose, and you will be contacted to arrange a convenient time.",
};

export default async function BookPage() {
  const settings = await getSiteSettings();
  const telHref = `tel:${settings.phone_number.replace(/[^\d+]/g, "")}`;

  return (
    <>
      <section className="page-intro consultation-intro">
        <div className="container page-intro-layout">
          <div>
            <p className="eyebrow">A private conversation</p>
            <h1>Book A Private Consultation</h1>
          </div>
          <p className="page-lead">
            Share a few details and what you would like to discuss. Engr. Jun will reach
            out to arrange a time that suits you.
          </p>
        </div>
      </section>

      <section className="section compact-top">
        <div className="container contact-layout">
          <aside className="contact-panel">
            <p className="eyebrow eyebrow-light">Get in touch</p>
            <h2>Speak with Engr. Jun directly.</h2>
            <p>Prefer another way? Use any of these:</p>
            <address className="contact-details">
              <a href={telHref}>
                <span>Phone</span>
                <strong>{settings.phone_number}</strong>
              </a>
              <a href={`mailto:${settings.email_address}`}>
                <span>Email</span>
                <strong>{settings.email_address}</strong>
              </a>
              <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer">
                <span>Facebook</span>
                <strong>facebook.com/engrjunesma</strong>
              </a>
            </address>
            <p className="contact-panel-note">
              A request is not an application. Product availability, eligibility and
              benefits are subject to official policy terms.
            </p>
          </aside>
          <div className="form-panel">
            <p className="eyebrow">Consultation request</p>
            <h2>Share what you would like to discuss.</h2>
            <p className="form-intro">
              Your details are used only to arrange your consultation. You will receive a
              short confirmation email once the request is submitted.
            </p>
            <ConsultationForm />
          </div>
        </div>
      </section>
    </>
  );
}
