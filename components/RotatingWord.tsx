"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";

// The second line of the hero headline: "Find your next <word>", where the word changes every
// 2.5 seconds with a smooth slide-up and fade. EDIT THE WORDS AND THE TIMING HERE:
const INTERVAL_MS = 2500;

// - Screen readers get one fixed sentence with all the words, never the changing word.
// - With prefers-reduced-motion the first word stays and nothing moves.
// - Colours and fonts come from the site's variables (the accent colour for the word).
export default function RotatingWord() {
  const t = useTranslations("hero");
  const WORDS = t.raw("words") as string[];
  // Space is reserved for the longest word, so nothing around it moves when the word changes.
  const LONGEST = WORDS.reduce((a, b) => (b.length > a.length ? b : a));
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reducedMotion, WORDS.length]);

  return (
    <span
      style={{
        display: "block",
        marginTop: "var(--space-3)",
        fontSize: "0.55em", // a clear second line under the tagline
        lineHeight: 1.2,
        letterSpacing: "var(--heading-tracking)",
      }}
    >
      <span className="visually-hidden">{t("srText")}</span>
      <span aria-hidden="true">
        {t("prefix")}{" "}
        <span style={{ display: "inline-grid", textAlign: "left", color: "var(--hero-word, var(--color-accent))" }}>
          <span style={{ gridArea: "1 / 1", visibility: "hidden" }}>{LONGEST}</span>
          <AnimatePresence initial={false}>
            <motion.span
              key={WORDS[index]}
              style={{ gridArea: "1 / 1" }}
              initial={{ y: "0.6em", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-0.6em", opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {WORDS[index]}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </span>
  );
}
