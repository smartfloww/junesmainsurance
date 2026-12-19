import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Engr. Jun Esma | Financial Adviser",
    template: "%s | Engr. Jun Esma",
  },
  description:
    "Personal financial guidance from Engr. Jun Esma, an adviser with more than 30 years of experience. Explore protection, healthcare and long-term planning.",
  icons: {
    icon: "/favicon.png",
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#172b3a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Script id="reload-scroll-reset" strategy="beforeInteractive">
          {`if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  history.scrollRestoration = "manual";
  window.addEventListener("pageshow", () => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    history.scrollRestoration = "auto";
  }, { once: true });
}`}
        </Script>
        {children}
      </body>
    </html>
  );
}
