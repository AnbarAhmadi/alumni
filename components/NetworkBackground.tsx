"use client";

import { useEffect, useRef } from "react";

// The hero's network: one drifting dot for every member (alumni dots in COLOR_ALUMNI, everyone
// else in white), joined by thin lines when they come close. The counts come from the server
// (app/page.tsx, counts only). Decoration only (aria-hidden, no pointer events).
// - Dots and lines fade out behind the headline (only the headline area, so the network stays
//   visible around the buttons and the caption).
// - On a desktop with a mouse, a "You" dot follows the cursor and connects to nearby dots.
//   Touch devices don't get it.
// - It pauses while the hero is off screen or the tab is hidden.
// - With prefers-reduced-motion it draws one still picture: nothing moves, no "You" dot.
// Put it inside the hero (`position: relative; isolation: isolate`); it fills the hero.

const COLOR_ALUMNI = "#E8737B"; // alumni dots, and every line (a rose, so it shows on the dark photo)
const COLOR_YOU_RING = "#E8737B"; // the ring of the "You" dot
const COLOR_OTHER = "#FFFFFF"; // students (and staff)
const DOT_RADIUS = 3.5; // px
const DOT_GLOW = 6; // px: canvas shadowBlur, in the dot's own colour
const LINK_DISTANCE = 130; // px: dots closer than this are joined by a line
const LINE_ALPHA = 0.55; // opacity of a line
const LINE_WIDTH = 1; // px
const MAX_DOTS = 150; // above this many members the dots stand for them in proportion
const SPEED = 10; // px per second, at most, on each axis

const CLEAR_PADDING = 24; // px of empty space around the hero's text
const CLEAR_FADE = 130; // px over which the dots fade back in, moving away from the text
const NARROW = 768; // under this width the text covers most of the hero: the network only dims there
const NARROW_FLOOR = 0.25;

const YOU_RADIUS = 4.5;
const YOU_LINE_ALPHA = 0.55;
const YOU_LABEL = "You";

type Dot = { x: number; y: number; vx: number; vy: number; alumni: boolean; fade: number };
type Box = { left: number; top: number; right: number; bottom: number };

function newDot(width: number, height: number, alumni: boolean): Dot {
  const speed = () => (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.7) * SPEED;
  return { x: Math.random() * width, y: Math.random() * height, vx: speed(), vy: speed(), alumni, fade: 1 };
}

// How many dots of each kind: one per member, scaled down in proportion above MAX_DOTS.
function dotCounts(alumni: number, others: number) {
  const total = alumni + others;
  if (total <= MAX_DOTS) return { alumni, others };
  const shownAlumni = alumni > 0 ? Math.max(1, Math.round((alumni * MAX_DOTS) / total)) : 0;
  return { alumni: shownAlumni, others: MAX_DOTS - shownAlumni };
}

export default function NetworkBackground({ alumni = 0, others = 0 }: { alumni?: number; others?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hero || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const counts = dotCounts(Math.max(0, Math.floor(alumni)), Math.max(0, Math.floor(others)));
    const fontFamily = getComputedStyle(canvas).fontFamily || "sans-serif";
    let width = 0;
    let height = 0;
    const dots: Dot[] = [];
    let clear: Box | null = null; // the hero's text, in canvas coordinates
    let floor = 0; // the least a dot fades to inside the text area
    let you: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;
    let onScreen = false;

    // Where the hero's text is, so the dots can stay away from it.
    function measure() {
      if (!canvas || !hero) return;
      const box = canvas.getBoundingClientRect();
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (const element of hero.querySelectorAll("h1")) {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0) continue;
        left = Math.min(left, rect.left);
        top = Math.min(top, rect.top);
        right = Math.max(right, rect.right);
        bottom = Math.max(bottom, rect.bottom);
      }
      clear = Number.isFinite(left)
        ? {
            left: left - box.left - CLEAR_PADDING,
            top: top - box.top - CLEAR_PADDING,
            right: right - box.left + CLEAR_PADDING,
            bottom: bottom - box.top + CLEAR_PADDING,
          }
        : null;
      floor = box.width >= NARROW ? 0 : NARROW_FLOOR;
    }

    // 0 right behind the text, rising smoothly to 1 at CLEAR_FADE away from it.
    function visibility(x: number, y: number) {
      if (!clear) return 1;
      const dx = Math.max(clear.left - x, 0, x - clear.right);
      const dy = Math.max(clear.top - y, 0, y - clear.bottom);
      const t = Math.min(Math.hypot(dx, dy) / CLEAR_FADE, 1);
      return floor + (1 - floor) * (t * t * (3 - 2 * t));
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) dot.fade = visibility(dot.x, dot.y);

      ctx.strokeStyle = COLOR_ALUMNI;
      ctx.lineWidth = LINE_WIDTH;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x;
          const dy = dots[i].y - dots[j].y;
          if (dx * dx + dy * dy >= LINK_DISTANCE * LINK_DISTANCE) continue;
          // A line is as faint as its faintest point, so none runs behind the text.
          const fade = Math.min(dots[i].fade, dots[j].fade, visibility((dots[i].x + dots[j].x) / 2, (dots[i].y + dots[j].y) / 2));
          if (fade < 0.01) continue;
          ctx.globalAlpha = LINE_ALPHA * fade;
          ctx.beginPath();
          ctx.moveTo(dots[i].x, dots[i].y);
          ctx.lineTo(dots[j].x, dots[j].y);
          ctx.stroke();
        }
      }

      ctx.shadowBlur = DOT_GLOW; // a soft glow around each dot
      for (const dot of dots) {
        if (dot.fade < 0.01) continue;
        ctx.globalAlpha = dot.fade;
        ctx.fillStyle = dot.alumni ? COLOR_ALUMNI : COLOR_OTHER;
        ctx.shadowColor = ctx.fillStyle;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      if (you) {
        // The visitor: a white dot with a ring, joined to the dots near the cursor.
        ctx.strokeStyle = COLOR_OTHER;
        for (const dot of dots) {
          const distance = Math.hypot(dot.x - you.x, dot.y - you.y);
          if (distance >= LINK_DISTANCE || dot.fade < 0.01) continue;
          ctx.globalAlpha = YOU_LINE_ALPHA * (1 - distance / LINK_DISTANCE) * dot.fade;
          ctx.beginPath();
          ctx.moveTo(you.x, you.y);
          ctx.lineTo(dot.x, dot.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = COLOR_OTHER;
        ctx.strokeStyle = COLOR_YOU_RING;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(you.x, you.y, YOU_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `600 12px ${fontFamily}`;
        ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
        ctx.shadowBlur = 4;
        ctx.fillText(YOU_LABEL, you.x + 10, you.y - 8);
        ctx.shadowBlur = 0;
        ctx.lineWidth = LINE_WIDTH;
      }
      ctx.globalAlpha = 1;
    }

    function step(now: number) {
      const seconds = Math.min((now - last) / 1000, 0.05); // never jump after a pause
      last = now;
      for (const dot of dots) {
        dot.x += dot.vx * seconds;
        dot.y += dot.vy * seconds;
        if (dot.x < 0 || dot.x > width) dot.vx = -dot.vx;
        if (dot.y < 0 || dot.y > height) dot.vy = -dot.vy;
        dot.x = Math.min(Math.max(dot.x, 0), width);
        dot.y = Math.min(Math.max(dot.y, 0), height);
      }
      draw();
      frame = requestAnimationFrame(step);
    }

    function start() {
      if (frame || reducedMotion.matches || !onScreen || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    // Fits the canvas to its box (sharp on retina screens). The dots are made once, when the
    // size is known, and keep their place (in proportion) when the hero changes size.
    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      if (dots.length === 0) {
        width = rect.width;
        height = rect.height;
        for (let i = 0; i < counts.alumni; i++) dots.push(newDot(width, height, true));
        for (let i = 0; i < counts.others; i++) dots.push(newDot(width, height, false));
      } else {
        for (const dot of dots) {
          dot.x *= rect.width / width;
          dot.y *= rect.height / height;
        }
      }
      width = rect.width;
      height = rect.height;
      measure();
      draw(); // always repaint: this is also the still picture for reduced motion
    }

    // The "You" dot: only for a real mouse (not touch), and never with reduced motion.
    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reducedMotion.matches) return;
      const rect = canvas!.getBoundingClientRect();
      you = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }
    const onPointerLeave = () => {
      you = null;
    };

    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visibilityObserver.observe(canvas);
    document.fonts?.ready.then(() => {
      measure(); // the text moves a little when the fonts arrive
      if (!frame) draw();
    });

    const onVisibilityChange = () => (document.hidden ? stop() : start());
    const onMotionChange = () => {
      if (reducedMotion.matches) {
        you = null;
        stop();
        draw();
      } else start();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionChange);
    hero.addEventListener("pointermove", onPointerMove);
    hero.addEventListener("pointerleave", onPointerLeave);

    return () => {
      stop();
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionChange);
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [alumni, others]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: -1,
        pointerEvents: "none",
      }}
    />
  );
}
