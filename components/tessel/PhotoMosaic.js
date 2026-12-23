"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORY, money } from "./data";
import { photoSrc, PHOTOS } from "./photos";
import { squarify } from "./squarify";

// The landing's photo mosaic: one person's month as photos, each tile sized by what that part
// of the month cost (the same squarified treemap as the app's mosaic, in the box's real pixels).
// Two months: a usual one, and the month with a trip, where travel takes a big tile and the
// rest make room. It turns to the trip month once, the first time it's well in view (unless
// someone has already picked one, and never under reduced motion); the two buttons switch it.
// Tiles keep their place in the DOM and move/resize with CSS transitions. The figures are
// illustrative (fixed, not today's sample month) and stamped as samples; the photos are
// decorative and the figures are given in text for screen readers.

const MONTHS = [
  { key: "usual", label: "A usual month", values: { housing: 1850, groceries: 520, dining: 340, bills: 205, shopping: 180, transport: 150, subscriptions: 75, travel: 0 } },
  { key: "trip", label: "The month with a trip", values: { housing: 1850, travel: 560, dining: 420, groceries: 430, bills: 190, transport: 120, subscriptions: 75, shopping: 45 } },
];
const SLOTS = Object.keys(MONTHS[0].values);
const GAP = 8;

export default function PhotoMosaic() {
  const box = useRef(null), root = useRef(null), touched = useRef(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [k, setK] = useState(0);

  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // once, when it's well in view: show the trip month
  useEffect(() => {
    const el = root.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      t = setTimeout(() => { if (!touched.current) setK(1); }, 1400);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);

  const month = MONTHS[k];
  const list = SLOTS.map((id) => ({ id, v: month.values[id] })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v);
  const rects = squarify(list.map((c) => c.v), size.w || 1, size.h || 1);
  const at = Object.fromEntries(list.map((c, i) => [c.id, rects[i]]));
  const total = list.reduce((s, c) => s + c.v, 0);
  const pick = (i) => { touched.current = true; setK(i); };

  return (
    <div className="tl-pm" ref={root}>
      <div className="tl-pm-head">
        <p className="tl-pm-total"><span className="tl-figure tl-figure-sm">{money(total, { whole: true })}</span> <span className="tl-dim">spent</span></p>
        <div className="tl-seg" role="group" aria-label="Month">
          {MONTHS.map((m, i) => (
            <button key={m.key} type="button" className={`tl-seg-btn${k === i ? " is-on" : ""}`} aria-pressed={k === i} onClick={() => pick(i)}>{m.label}</button>
          ))}
        </div>
      </div>
      <div className="tl-pm-box" ref={box} aria-hidden="true">
        {SLOTS.map((id) => {
          const r = at[id] ?? null;
          const w = r ? r.w - GAP : 0, h = r ? r.h - GAP : 0;
          const style = r
            ? { left: `${(r.x / (size.w || 1)) * 100}%`, top: `${(r.y / (size.h || 1)) * 100}%`, width: `${(r.w / (size.w || 1)) * 100}%`, height: `${(r.h / (size.h || 1)) * 100}%` }
            : { left: "100%", top: "100%", width: "0%", height: "0%" };
          const label = w > 150 && h > 96 ? "full" : w > 92 && h > 64 ? "small" : "none";
          return (
            <div key={id} className={`tl-pm-tile${r ? "" : " is-empty"}`} style={style} data-label={label}>
              <div className="tl-pm-face">
                <img src={photoSrc(id, 900)} srcSet={`${photoSrc(id, 600)} 600w, ${photoSrc(id, 900)} 900w, ${photoSrc(id, 1600)} 1600w`}
                  sizes="(max-width: 760px) 90vw, 50vw" alt="" loading="lazy" decoding="async" style={{ objectPosition: PHOTOS[id].pos }} />
                <span className="tl-pm-label">
                  <span className="tl-pm-name">{CATEGORY[id].name}</span>
                  <span className="tl-pm-amount">{money(month.values[id], { whole: true })}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="tl-sr" aria-live="polite">
        {month.label}: {money(total, { whole: true })} spent. {list.map((c) => `${CATEGORY[c.id].name} ${money(c.v, { whole: true })}`).join(", ")}.
      </p>
    </div>
  );
}
