"use client";

import { useEffect, useRef } from "react";

// The homepage hero starts at the very top of the page, behind the floating header
// (CampusSlideshow.tsx has the styles). This component, which renders nothing visible:
// - keeps the hero's CSS variable --header-offset equal to the header's real height (it changes
//   when the header wraps on a phone), so the hero can be pulled up behind it;
// - sets <html data-hero-header="over"> while the hero is behind the header, so the header is
//   transparent with white text there, and removes it again once the page has scrolled past.
// It only observes the header; the header itself is not changed.
export default function HeaderOffset() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = marker.current?.closest<HTMLElement>(".hero-photo");
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!hero || !header) return;
    const root = document.documentElement;

    const update = () => hero.style.setProperty("--header-offset", `${header.offsetHeight}px`);
    // Over the hero while the hero's bottom edge is still below the header's bottom edge.
    const mark = () => {
      if (hero.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom) root.dataset.heroHeader = "over";
      else delete root.dataset.heroHeader;
    };
    update();
    mark();

    const sizeObserver = new ResizeObserver(() => {
      update();
      mark();
    });
    sizeObserver.observe(header);
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);

    return () => {
      sizeObserver.disconnect();
      window.removeEventListener("scroll", mark);
      window.removeEventListener("resize", mark);
      delete root.dataset.heroHeader; // leaving the homepage: the normal header again
    };
  }, []);

  return <span ref={marker} hidden />;
}
