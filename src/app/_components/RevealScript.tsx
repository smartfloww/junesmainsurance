"use client";

import { useEffect } from "react";

// Port of the original main.js reveal-on-scroll behaviour. Run it after React
// hydrates so the script does not change server-rendered markup before hydration.

export function RevealScript() {
  useEffect(() => {
    const items = document.querySelectorAll(
      "main > section:not(.home-hero) .container",
    );
    items.forEach((item) => item.classList.add("reveal"));

    if (
      items.length > 0 &&
      "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.documentElement.classList.add("motion-ready");
      const observer = new IntersectionObserver(
        (entries, currentObserver) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              currentObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 },
      );
      items.forEach((item) => observer.observe(item));

      return () => observer.disconnect();
    }

    items.forEach((item) => item.classList.add("is-visible"));
  }, []);

  return null;
}
