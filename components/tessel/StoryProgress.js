"use client";

import { useState } from "react";
import { clamp } from "./ease";

// How far along the story is: the logo, dim at first, a tile for each of its four chapters. The blue tile fills
// as the receipts land, then the rest clockwise, so at the end the logo is whole. The bigger the tile, the longer
// its chapter (it happens to come out that way). A tile is full where its chapter comes to rest, and choosing one
// goes there. Both stories (Opening3D's scene and the flat Story) call `showProgress` as they draw.

const CHAPTERS = [
  { name: "Receipts", box: [1, 10, 13, 13] }, { name: "Budgets", box: [1, 1, 9, 7] },
  { name: "Subscriptions", box: [12, 1, 11, 7] }, { name: "The App", box: [16, 10, 7, 13] },
];                                                    // name, and its place in LogoMark (ui.js), on a grid of 24
const REST = [0.976, 0.78, 0.77, 1];                  // how far into each chapter it comes to rest
const restsOf = (len) => { let before = 0; return len.map((v, i) => { const r = before + v * REST[i]; before += v; return r; }); };

export function showProgress(nav, at, len) {
  if (!nav) return;
  const rests = restsOf(len), start = len[0] * 0.05, here = Math.max(0, rests.findIndex((r) => at <= r + 1)), now = at > rests[3] ? 3 : here;
  const o = clamp((at - start) / (len[0] * 0.07));
  nav.style.setProperty("--o", o.toFixed(3)); nav.style.visibility = o > 0 ? "visible" : "hidden";
  nav.querySelectorAll("button").forEach((b, i) => {
    const from = i ? rests[i - 1] : start;
    b.firstChild.firstChild.style.translate = `0 ${(108 * (1 - clamp((at - from) / (rests[i] - from)))).toFixed(1)}%`;     // from a little below, so an empty tile has no sliver at its foot
    if (i === now) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  if (nav.dataset.now !== String(now)) nav.dataset.now = now;
}

export default function StoryProgress() {
  const [over, setOver] = useState(null);             // the tile under the pointer: its name shows instead
  const go = (e, i) => {
    const el = e.currentTarget.closest(".ts-track"), css = getComputedStyle(el), v = (n) => parseFloat(css.getPropertyValue(n));
    const len = ["--open", "--over", "--subs", "--phone"].map(v), reach = el.offsetHeight - el.querySelector(".ts-stage").offsetHeight;
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - v("--tl-head") + (restsOf(len)[i] / len.reduce((a, b) => a + b)) * reach, behavior: "smooth" });
  };
  return (
    <nav className="ts-progress" aria-label="The story’s chapters" data-over={over ?? undefined}>
      <div className="ts-progress-mark">
        {CHAPTERS.map(({ name, box: [x, y, w, h] }, i) => (
          <button key={name} type="button" aria-label={name} style={{ "--x": x, "--y": y, "--w": w, "--h": h }}
            onClick={(e) => go(e, i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)} onPointerLeave={() => setOver(null)}>
            <span><i /></span>
          </button>
        ))}
      </div>
      <p aria-hidden="true">{CHAPTERS.map(({ name }) => <span key={name}>{name}</span>)}</p>
    </nav>
  );
}
