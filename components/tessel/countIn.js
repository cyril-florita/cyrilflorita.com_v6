import { useLayoutEffect, useRef } from "react";

// The app's amounts count up from $0 each time a screen opens, in a wave down the page; a tile's waits
// until that tile has landed. Only amounts that stand alone, and only those on the screen: the ones inside
// sentences stay still. The real figure never leaves the page. `data-count` hides it and draws the
// counting copy over it (::after, in app.css), so nothing changes width, screen readers get the real one,
// and an amount that changes meanwhile (another month, a new budget) shows at once.
// `ready` is when the screen has its figures; put the returned ref on the screen.

const AMOUNTS = ".tl-figure, .tl-amount, .tl-tile-amount, .tl-row-end, .tl-bars-v, .tl-cal-amt, .tl-day-head .tl-dim";
const AMOUNT = /^(\D*\$)([\d,]+)(\.\d\d)?(\D*)$/;           // "≈ $62.40", "+$75.00", "$40 left"
const STILL = "(prefers-reduced-motion: reduce), (forced-colors: active)";
const WHOLE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const CENTS = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// how long until a tile is in its place (tl-tile-in; its last fifth of a second is too slow to see)
function landing(face) {
  const a = face.getAnimations().find((x) => x.animationName === "tl-tile-in");
  return a ? Math.max(0, a.effect.getComputedTiming().endTime - (a.currentTime || 0) - 200) : 0;
}

function countIn(root) {
  if (matchMedia(STILL).matches) return undefined;
  let left = [...root.querySelectorAll(AMOUNTS)].map((el) => {
    const text = el.textContent, m = el.childElementCount ? null : AMOUNT.exec(text);
    const to = m && parseFloat(m[2].replaceAll(",", "") + (m[3] || ""));
    if (!to) return null;
    const box = el.getBoundingClientRect();
    if (!box.width || box.bottom < 0 || box.top > innerHeight) return null;
    const face = el.closest(".tl-tile-face");
    return {
      el, text, wait: face ? landing(face) : 100 + 350 * Math.max(0, box.top / innerHeight),
      time: el.matches(".tl-figure, .tl-amount") ? 1100 : 800,
      say: (v) => `${m[1]}${(m[3] ? CENTS : WHOLE).format(v)}${m[4]}`, to,
    };
  }).filter(Boolean);
  const show = (c, v) => { const s = c.say(v); if (s !== c.shown) c.el.dataset.count = c.shown = s; };
  const end = (c) => { delete c.el.dataset.count; return false; };
  left.forEach((c) => show(c, 0));

  let raf = 0, t0 = null;
  const tick = (now) => {
    t0 ??= now;
    left = left.filter((c) => {
      const p = Math.max(0, (now - t0 - c.wait) / c.time);
      if (p >= 1 || c.el.textContent !== c.text) return end(c);
      show(c, c.to * (1 - (1 - p) ** 3));
      return true;
    });
    raf = left.length ? requestAnimationFrame(tick) : 0;
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); left.forEach(end); };
}

export function useCountIn(ready) {
  const root = useRef(null);
  useLayoutEffect(() => {
    if (!ready) return undefined;
    let stop = null, here = true;
    // after this commit, before it's painted: the mosaic only draws its tiles once it has measured its box
    queueMicrotask(() => { if (here && root.current) stop = countIn(root.current); });
    return () => { here = false; stop?.(); };
  }, [ready]);
  return root;
}
