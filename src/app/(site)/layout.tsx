// Layout for the public website (everything outside /admin). Fetches site
// settings once and shares them with the header, footer and CTA sections.

import SiteFooter from "@/app/_components/SiteFooter";
import SiteHeader from "@/app/_components/SiteHeader";
import { RevealScript } from "@/app/_components/RevealScript";
import { getSiteSettings } from "@/lib/queries";

export default async function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} />
      <RevealScript />
    </>
  );
}
