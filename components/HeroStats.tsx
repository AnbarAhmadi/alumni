"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { animate, inView } from "motion";
import { useTranslations } from "next-intl";

// Three numbers right under the hero that count up from 0, once, when they scroll into view:
// the real counts of users, announcements and job postings, passed in by app/page.tsx (a 0
// is shown as 0). To change the labels, edit `stats` in HeroStats below.
const COUNT_SECONDS = 1.6;

const format = (value: number) => value.toLocaleString("en-US");

// One number. The server renders the final number (so it shows without JavaScript); on the
// client it starts at 0 before the first paint and counts up when it comes into view.
// Same markup as components/CountUp.tsx, so the width never changes while counting.
function StatNumber({ value }: { value: number }) {
  const liveRef = useRef<HTMLSpanElement>(null);
  const final = format(value);

  useLayoutEffect(() => {
    const live = liveRef.current;
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    live.textContent = format(0);
  }, []);

  useEffect(() => {
    const live = liveRef.current;
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let counting: ReturnType<typeof animate> | undefined;
    const stopWatching = inView(
      live,
      () => {
        stopWatching(); // once
        counting = animate(0, value, {
          duration: COUNT_SECONDS,
          ease: "easeOut",
          onUpdate: (latest) => {
            live.textContent = format(Math.round(latest));
          },
        });
      },
      { amount: 0.6 },
    );

    return () => {
      stopWatching();
      counting?.stop();
      live.textContent = final; // never leave a half-counted number behind
    };
  }, [value, final]);

  return (
    <span className="count-up">
      <span className="count-up-space" aria-hidden="true">{final}</span>
      <span ref={liveRef} aria-hidden="true">{final}</span>
      <span className="visually-hidden">{final}</span>
    </span>
  );
}

type Counts = { users: number; announcements: number; jobPostings: number };

// Uses the site's .stats / .stat look (white cards, serif numerals, small labels).
export default function HeroStats({ users, announcements, jobPostings }: Counts) {
  const t = useTranslations("stats");
  const stats = [
    { label: t("users"), value: users },
    { label: t("announcements"), value: announcements },
    { label: t("jobPostings"), value: jobPostings },
  ];
  return (
    <section aria-label={t("label")} style={{ width: "100%", maxWidth: "var(--reading-width)", margin: "0 auto" }}>
      <dl className="stats" style={{ textAlign: "center" }}>
        {stats.map((stat) => (
          <div className="stat" key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>
              <StatNumber value={stat.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
