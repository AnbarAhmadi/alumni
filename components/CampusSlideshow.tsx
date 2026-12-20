import type { CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

// The homepage hero's background: campus photos that crossfade with a slow zoom, under a dark
// overlay, with a small photo credit. CSS only, no script and no library. Put it first inside
// the hero (`<section className="hero hero-photo" ...>`, which is `position: relative` and
// `isolation: isolate`). Layers, bottom to top: photos -> overlay -> the dots canvas
// (NetworkBackground, z-index -1) -> the hero's text and buttons.
// The styles below also turn the hero's text and buttons light, so they read on the overlay.
// EDIT HERE: how many photos there are (public/campus/campus-1.webp ... campus-N.webp), how
// long each one shows, the fade, the zoom, the overlay and the credit.
const PHOTO_COUNT = 6;
const SECONDS_PER_PHOTO = 6;
const FADE_SECONDS = 1.5;
const ZOOM = 1.05; // scale 1 -> 1.05 over the time a photo is visible (small, so little is cropped)
// The overlay is a gradient, so the photo shows: about 65% black in the bottom-left corner (behind
// the text), fading to about 15% on the right, plus a light shade along the top for the header.
const OVERLAY = [
  "linear-gradient(to bottom, color-mix(in srgb, black 35%, transparent), transparent 140px)",
  "radial-gradient(ellipse 110% 120% at 0% 100%, color-mix(in srgb, black 65%, transparent) 0%, color-mix(in srgb, black 35%, transparent) 50%, color-mix(in srgb, black 15%, transparent) 100%)",
].join(", ");

const PHOTOS = Array.from({ length: PHOTO_COUNT }, (_, i) => `/campus/campus-${i + 1}.webp`);

// One photo's life, as a share of the whole round (PHOTO_COUNT x SECONDS_PER_PHOTO seconds):
// it fades in, stays, then fades out while the next photo fades in. After that it waits,
// invisible, until its next turn. Every photo uses these same keyframes with its own delay.
function keyframes() {
  const round = PHOTO_COUNT * SECONDS_PER_PHOTO;
  const visible = SECONDS_PER_PHOTO + FADE_SECONDS; // from the start of the fade-in to the end of the fade-out
  const at = (seconds: number) => `${((seconds / round) * 100).toFixed(3)}%`;
  const scale = (seconds: number) => (1 + ((ZOOM - 1) * seconds) / visible).toFixed(4);
  return `@keyframes campus-turn {
    0% { opacity: 0; transform: scale(1); }
    ${at(FADE_SECONDS)} { opacity: 1; transform: scale(${scale(FADE_SECONDS)}); }
    ${at(SECONDS_PER_PHOTO)} { opacity: 1; transform: scale(${scale(SECONDS_PER_PHOTO)}); }
    ${at(visible)} { opacity: 0; transform: scale(${ZOOM}); }
    100% { opacity: 0; transform: scale(${ZOOM}); }
  }`;
}

const CSS = `
  /* ---- The background ---- */
  .campus-bg {
    position: absolute;
    inset: 0;
    z-index: -2;
    overflow: hidden; /* the zoom never spills out of the hero */
    background: black;
  }
  .campus-photo { position: absolute; inset: 0; opacity: 0; will-change: opacity, transform; }
  .campus-photo img { object-fit: cover; object-position: center; }
  /* The first photo is already showing when the page opens (the delay starts it mid-fade-in). */
  .campus-photo:first-child { opacity: 1; }
  @media (prefers-reduced-motion: no-preference) {
    ${keyframes()}
    .campus-photo {
      animation: campus-turn ${PHOTO_COUNT * SECONDS_PER_PHOTO}s linear infinite both;
      animation-delay: calc(var(--i) * ${SECONDS_PER_PHOTO}s - ${FADE_SECONDS}s);
    }
  }
  /* Reduced motion: only the first photo, no animation. The others aren't even shown,
     so their lazy images are never loaded. */
  @media (prefers-reduced-motion: reduce) {
    .campus-photo:not(:first-child) { display: none; }
  }
  .campus-bg::after {
    content: "";
    position: absolute;
    inset: 0;
    background: ${OVERLAY};
  }
  .campus-credit {
    position: absolute;
    right: var(--space-3);
    bottom: var(--space-2);
    margin: 0;
    color: var(--color-on-dark);
    font-size: var(--font-size-small);
    opacity: 0.85;
  }

  /* ---- The hero: the top of the page, behind the floating header; photos fill the screen ---- */
  .hero-photo {
    --hero-word: var(--brand-tint);
    --header-offset: 0px; /* set by HeaderOffset to the header's height */
    /* <main> adds 64px above the first block and the header sits above it: pull the hero up over both. */
    margin-top: calc(-1 * (var(--header-offset) + var(--space-6)));
    min-height: 100svh;
    /* Like a magazine cover: the text block sits bottom-left, lined up with the page's content. */
    align-content: end;
    justify-items: start;
    padding: calc(var(--header-offset) + var(--space-6)) var(--space-4) var(--space-6)
      max(var(--gutter), calc((100% - (var(--content-width) - 2 * var(--space-4))) / 2));
    text-align: left;
  }
  .hero-photo > :not(.campus-bg):not(canvas):not(.campus-credit) { max-width: 640px; }
  .hero-photo .button-row { justify-content: flex-start; }

  /* ---- The hero's text and buttons, light on the dark overlay ---- */
  .hero-photo h1,
  .hero-photo .lead { color: var(--color-on-dark); }
  .hero-photo .eyebrow {
    background: color-mix(in srgb, var(--color-on-dark) 16%, transparent);
    color: var(--color-on-dark);
  }
  .hero-photo .button.primary {
    border-color: var(--color-on-dark);
    background: var(--color-on-dark);
    color: var(--brand);
  }
  .hero-photo .button.primary:hover {
    border-color: var(--brand-tint);
    background: var(--brand-tint);
    color: var(--brand-hover);
  }
  .hero-photo .button:not(.primary) {
    border-color: var(--color-on-dark);
    background: transparent;
    color: var(--color-on-dark);
  }
  .hero-photo .button:not(.primary):hover {
    background: var(--color-on-dark);
    color: var(--brand);
  }
  .hero-photo :focus-visible { outline-color: var(--color-on-dark); }

  /* ---- The homepage header while it is over the hero (HeaderOffset sets data-hero-header) ----
     Transparent, with white text; a white Register button with burgundy text. Once the page has
     scrolled past the hero, or on any other page, the normal header is used. */
  html[data-hero-header="over"] .site-header-inner {
    border-color: transparent;
    background: transparent;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  html[data-hero-header="over"] .wordmark,
  html[data-hero-header="over"] .site-nav a,
  html[data-hero-header="over"] .site-nav a[aria-current="page"],
  html[data-hero-header="over"] .site-nav a:hover { color: var(--color-on-dark); }
  html[data-hero-header="over"] .site-nav a[href="/register"],
  html[data-hero-header="over"] .site-nav a[href="/register"]:hover {
    background-color: var(--color-on-dark);
    color: var(--brand);
  }
  html[data-hero-header="over"] .account-menu-button {
    border-color: color-mix(in srgb, var(--color-on-dark) 70%, transparent);
    background: transparent;
    color: var(--color-on-dark);
  }
  html[data-hero-header="over"] .site-header :focus-visible { outline-color: var(--color-on-dark); }
  @media (prefers-reduced-motion: no-preference) {
    .site-header-inner { transition: background-color var(--motion-base) var(--ease), border-color var(--motion-base) var(--ease); }
  }
  .hero-photo .hero-legend {
    margin: var(--space-4) 0 0;
    color: color-mix(in srgb, var(--color-on-dark) 85%, transparent);
    font-size: var(--font-size-small);
  }
`;

// The photos are decorative (they change by themselves), so they are hidden from screen
// readers; the credit is real text. The first photo loads right away, the rest only when
// needed (loading="lazy"). The files are already optimised WebP, so Next's image optimizer is
// switched off (unoptimized) and they are served as they are.
export default function CampusSlideshow() {
  const t = useTranslations("hero");
  return (
    <>
      <style>{CSS}</style>
      <div className="campus-bg" aria-hidden="true">
        {PHOTOS.map((src, i) => (
          <div className="campus-photo" key={src} style={{ "--i": i } as CSSProperties}>
            <Image src={src} alt="" fill sizes="100vw" unoptimized loading={i === 0 ? "eager" : "lazy"} />
          </div>
        ))}
      </div>
      <p className="campus-credit">{t("credit")}</p>
    </>
  );
}
