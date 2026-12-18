// 404 page for the public site, styled like the rest of the website.

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="site-shell" style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: "60px 0" }}>
      <div className="container" style={{ textAlign: "center" }}>
        <p className="eyebrow" style={{ justifyContent: "center" }}>
          Page not found
        </p>
        <h1 style={{ fontSize: "clamp(2.2rem, 6vw, 3.6rem)", marginBottom: 14 }}>
          That page isn&apos;t here.
        </h1>
        <p className="section-lead" style={{ margin: "0 auto 28px" }}>
          The link may be old, or the page may have moved. The menu above will take you
          where you need to go.
        </p>
        <Link className="button button-primary" href="/">
          Back to the homepage
        </Link>
      </div>
    </div>
  );
}
