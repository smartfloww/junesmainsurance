import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Engr. Jun Esma | Financial Adviser",
    template: "%s | Engr. Jun Esma",
  },
  description:
    "Personal financial guidance from Engr. Jun Esma, an adviser with more than 30 years of experience. Explore protection, healthcare and long-term planning.",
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
      <body>{children}</body>
    </html>
  );
}
