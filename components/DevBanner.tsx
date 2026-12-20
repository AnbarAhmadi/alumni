"use client";

// The "platform in development" banner: a thin burgundy strip fixed at the very top of every
// page, above the header. The ✕ hides it and remembers that in localStorage (every access is in
// try/catch: storage can be blocked or full). Its height is published as --dev-banner-height, and
// the CSS below pushes the page content and the header down by that much, so nothing hides
// behind it. A small script in app/layout.tsx sets html[data-dev-banner="off"] before the first
// paint when it was dismissed earlier, so it doesn't flash.
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { DEV_BANNER_KEY } from "@/lib/dev-banner";

const CSS = `
  :root { --dev-banner-height: 2.25rem; }
  html[data-dev-banner="off"] { --dev-banner-height: 0px; }
  html[data-dev-banner="off"] .dev-banner { display: none; }
  /* Content and the header start below the banner (a fixed or sticky header keeps its own top: 0 otherwise). */
  body { padding-top: var(--dev-banner-height); }
  .site-header { top: var(--dev-banner-height); }
  .dev-banner {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 55; /* above the header, below the mobile menu (60) */
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.25rem;
    padding: 0.25rem 2.5rem;
    background: #550001;
    color: #fff;
    font-size: 0.75rem;
    line-height: 1.3;
    text-align: center;
  }
  .dev-banner-close {
    position: absolute;
    top: 50%;
    right: 0.25rem;
    transform: translateY(-50%);
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 999px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    line-height: 1;
    cursor: pointer;
  }
  .dev-banner-close:hover { background: rgb(255 255 255 / 0.16); }
  .dev-banner-close:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
`;

export default function DevBanner() {
  const t = useTranslations("devNotice");
  const [visible, setVisible] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  // Already dismissed on an earlier visit?
  useEffect(() => {
    try {
      if (localStorage.getItem(DEV_BANNER_KEY) === "1") setVisible(false);
    } catch {
      // Storage is not available: the banner just shows again next time.
    }
  }, []);

  // Keep --dev-banner-height equal to the real height (the text wraps to two lines on a phone).
  useEffect(() => {
    const root = document.documentElement;
    const element = ref.current;
    if (!visible || !element) {
      root.style.setProperty("--dev-banner-height", "0px");
      root.dataset.devBanner = "off";
      return;
    }
    delete root.dataset.devBanner;
    const update = () => root.style.setProperty("--dev-banner-height", `${element.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DEV_BANNER_KEY, "1");
    } catch {
      // Not saved; it is only hidden for this visit.
    }
  }

  return (
    <>
      <style>{CSS}</style>
      {visible && (
        <div ref={ref} className="dev-banner">
          <span>{t("banner")}</span>
          <button type="button" className="dev-banner-close" onClick={dismiss} aria-label={t("dismiss")}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}
    </>
  );
}
