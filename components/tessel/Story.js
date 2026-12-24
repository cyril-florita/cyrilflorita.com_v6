"use client";

import { useEffect, useSyncExternalStore } from "react";
import Mosaic from "./Mosaic";
import { TilePhoto } from "./photos";
import { CATEGORY, PRICE, inWords, money } from "./data";
import { clamp, inOut, mix, noise, ramp } from "./ease";
import { fitFor, gapFor, squarify } from "./squarify";
import { Icon } from "./ui";

// The landing page's story, flat: what phones, and desktops without a mouse or WebGL, get instead of
// the 3D one. Opening3D.js holds the frame both share and picks between them; it also takes the words
// and the phone's screen from here. One month told as one object that keeps changing.
//   open   last month is a long receipt; it tears into strips, one per payment, and each flies
//          to its category's tile and becomes its share of it (area = amount)
//   over   the category that went over budget opens up: its payments stack to the budget line
//          and past it
//   subs   the subscriptions lift out of the tiles they're filed in: the one that went up, and by how much
//   phone  the mosaic settles into the app, with the way in
//
// Everything is a function of how far the section has scrolled (eased a little toward the scroll
// position), so it runs backwards too, and nothing is drawn once it has settled. How long each
// chapter lasts is set in story.css (--open … --phone, in screens × 100). The pictures are
// decorative (aria-hidden); the words beside them carry the figures and stay readable to screen
// readers throughout. Reduced motion, and screens too short for it, get a still version.

const START = "/build/tessel/start/", APP = "/build/tessel/app/";
const HEAD = 168, ROW = 36, FOOT = 104;      // receipt strip heights, px
const JAG = 3;                               // how far a torn edge strays, px
const TEAR = [0.09, 0.78], FLIGHT = 0.1;     // the first and last strips' tears; one strip's flight

const mixRect = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const place = (node, r) => { const s = node.style; s.left = `${r.x.toFixed(1)}px`; s.top = `${r.y.toFixed(1)}px`; s.width = `${Math.max(0, r.w).toFixed(1)}px`; s.height = `${Math.max(0, r.h).toFixed(1)}px`; };

const TEETH = 22;
const edge = (k) => Array.from({ length: TEETH + 1 }, (_, i) => (noise(k * 31.7 + i * 3.3) - 0.5) * 2 * JAG);
// The strip's outline: strip k's bottom edge is strip k+1's top edge, so they fit until torn.
function outline(top, bottom, h, rough) {
  const pt = (x, y) => `${((x / TEETH) * 100).toFixed(2)}% ${y.toFixed(2)}px`;
  const a = top.map((d, i) => pt(i, JAG + d * rough));
  const b = bottom.map((d, i) => pt(i, JAG + h + d * rough)).reverse();
  return `polygon(${a.concat(b).join(",")})`;
}

const STILL = "(prefers-reduced-motion: reduce), (max-height: 520px)";
const subStill = (cb) => { const m = matchMedia(STILL); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
export const useStill = () => useSyncExternalStore(subStill, () => matchMedia(STILL).matches, () => false);

export const day = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const nth = (d) => { const n = d.getDate(), t = n % 100; return `${n}${t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`; };
export const whole = (n) => money(n, { whole: true });
const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const count = (n) => COUNT[n] ?? n;

/* ---- the words */
// Which wording shows is up to landing3d.css, so it's right from the first paint
export function Intro() {
  return (
    <>
      <h1 className="tl-display">Get a clear, big picture <em>of where your money goes.</em></h1>
      <p className="tl-lede">A month of spending is <span className="ts-if-flat">a very long receipt</span><span className="ts-if-3d">a long stack of receipts</span>. Tessel connects to your accounts and turns it into something you can read at a glance.</p>
      <div className="tl-btn-row tl-docked">
        <a href={START} className="tl-btn tl-btn-primary tl-btn-lg">Connect Your Bank <Icon name="arrow" size={18} /></a>
        <a href={APP} className="tl-btn tl-btn-ghost tl-btn-glass tl-btn-lg">Explore the App</a>
      </div>
    </>
  );
}
export const Went = ({ month, spend }) => (
  <>
    <h2 className="tl-display tl-display-md">Every payment in {month.label}, <em>sorted into tiles.</em></h2>
    <p className="tl-lede">The bigger the tile, the more it cost: {inWords(spend[0].id)} first, then {inWords(spend[1].id)}.</p>
  </>
);
export function Over({ over }) {
  const { parts, k, before, budget, name } = over, hit = parts[k];
  return (
    <>
      <h2 className="tl-display tl-display-md">{name} went over <em>on the {nth(hit.date)}.</em></h2>
      <p className="tl-lede">
        {k > 0
          ? `By the ${nth(parts[k - 1].date)}, ${whole(before)} of the ${whole(budget)} budget was gone. Then ${whole(-hit.amount)} at ${hit.merchant} took it past the line.`
          : `One payment, ${whole(-hit.amount)} at ${hit.merchant}, was more than the whole ${whole(budget)} budget.`}
        {" "}Tessel tells you when a category is running ahead of the month, while there’s still time to ease off.
      </p>
    </>
  );
}
export const Subs = ({ rise, prev, month, subs, subsTotal }) => (
  <>
    <h2 className="tl-display tl-display-md">One of these <em>went up {Number.isInteger(rise.by) ? whole(rise.by) : money(rise.by)}.</em></h2>
    <p className="tl-lede">{rise.merchant} was {money(rise.from)} in {prev.label} and {money(rise.to)} in {month.label}. Tessel pulls your subscriptions together, spots the change, and works out the year: {whole(rise.by * 12)} more for this one, {whole(subsTotal * 12)} for all {count(subs.length)}.</p>
  </>
);
export const Phone = () => (
  <>
    <h2 className="tl-display tl-display-md">The whole month, <em>at a glance.</em></h2>
    <p className="tl-lede">It keeps up as you spend: what’s left in each budget, what’s due next, and anything that changed.</p>
    <div className="tl-btn-row tl-docked">
      <a href={START} className="tl-btn tl-btn-primary tl-btn-lg">Connect Your Bank <Icon name="arrow" size={18} /></a>
      <a href={APP} className="tl-btn tl-btn-ghost tl-btn-glass tl-btn-lg">Explore the App</a>
    </div>
    <p className="tl-fine ts-fine">{PRICE.trialDays} days free, then ${PRICE.month} a month. Read-only: it can’t move your money.</p>
  </>
);

/* ---- the pictures */
const Head = ({ month, count: n }) => (
  <div className="ts-paper ts-paper-head">
    <strong>Your {month.label} spending</strong>
    <span>{n} payments, 3 accounts</span>
    <em>Where did it all go?</em>
  </div>
);
const Line = ({ t }) => (
  <div className="ts-paper ts-paper-row"><span>{day(t.date)}</span><span>{t.merchant}</span><span>{money(-t.amount)}</span></div>
);
const Foot = ({ total }) => (
  <div className="ts-paper ts-paper-foot"><span>Total</span><strong>{money(total)}</strong></div>
);
// `above`: how much of the payment is over the budget line, 0–1. Its words go on the larger side, so the line never runs through them.
const Part = ({ t, style, above, past }) => (
  <div className={`ts-part${past ? " is-past" : ""}`} style={style}><div className="ts-part-label" style={above < 0.5 ? { top: `${above * 100}%` } : { bottom: `${(1 - above) * 100}%` }}><span>{day(t.date)}</span><span>{t.merchant}</span><span>{money(-t.amount)}</span></div></div>
);
const Sub = ({ t, rise, style, sliver, fit }) => (
  <div className={`ts-sub tl-cat-${t.category}${rise ? " is-rise" : ""}`} data-fit={fit} style={style}>
    {rise && <div className="ts-sliver" style={sliver}><span>+{money(rise.by)}</span></div>}
    <span className="ts-sub-name">{t.merchant}</span>{" "}<strong>{money(-t.amount)}</strong>
  </div>
);

// how much a subscription's tile says; and the tiles they come out of, each filed where it belongs
export const subFit = (w, h) => (w > 128 && h > 88 ? "full" : w > 78 && h > 56 ? "mid" : w > 60 && h > 42 ? "small" : "none");
export const sourcesOf = ({ spend, subs }) => [...new Set(subs.map((t) => spend.findIndex((c) => c.id === t.category)))];

const aboves = ({ parts, budget }) => { let sum = 0; return parts.map((t) => { sum -= t.amount; return clamp((sum - budget) / -t.amount); }); };

// The app's Insights screen; in the story its mosaic is the tiles that fold into it.
export const Screen = ({ month, total, children }) => (
  <div className="tl-phone-screen">
    <p className="tl-figure tl-figure-sm">{whole(total)}</p>
    <p className="tl-phone-month">spent in {month.label}</p>
    <div className="tl-phone-mosaic">{children}</div>
    <div className="tl-phone-tabs"><Icon name="home" size={18} /><Icon name="insights" size={18} /><Icon name="budget" size={18} /><Icon name="repeat" size={18} /><Icon name="list" size={18} /></div>
  </div>
);

export const wordsOf = (data) => `Receipts for ${data.month.label}: ${data.pays.length} payments, ${money(data.total)} in all. By category: ${data.spend.map((c) => `${c.name} ${whole(c.total)}`).join(", ")}.`;

// Everything but the frame and the intro; `root` is the frame.
export default function Story({ root, data }) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { pays, spend, total, over, subs, rise } = data;
    const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
    const stage = $(".ts-stage"), copy = $(".ts-copy"), sum = $(".ts-sum"), ghost = $(".ts-ghost");
    const [went, overCopy, subsCopy, phoneCopy] = $$(".ts-side"), sides = [went, overCopy, subsCopy];
    const caps = $$(".ts-cap"), phone = $(".ts-phone"), slot = $(".ts-phone .tl-phone-mosaic");
    const stripsBox = $(".ts-strips"), strips = $$(".ts-strip");
    const tilesBox = $(".ts-tiles"), tiles = spend.map((c) => $(`.ts-tiles .tl-cat-${c.id}`));
    const overBox = $(".ts-over"), parts = $$(".ts-part"), past = $(".ts-past"), line = $(".ts-line"), by = $(".ts-by");
    const subsBox = $(".ts-subs"), subTiles = $$(".ts-sub"), sliver = $(".ts-sliver"), riseNow = $(".ts-sub.is-rise strong");
    const iOver = spend.findIndex((c) => c.id === over.id), srcs = sourcesOf(data);

    const n = strips.length;
    const heights = strips.map((_, i) => (i === 0 ? HEAD : i === n - 1 ? FOOT : ROW));
    const tops = heights.reduce((a, h) => [...a, a[a.length - 1] + h], [0]);
    const edges = Array.from({ length: n + 1 }, (_, i) => edge(i));
    const step = (TEAR[1] - TEAR[0]) / (n - 1);
    const tearAt = (i) => TEAR[0] + i * step;
    const last = {};                                  // each category's last strip
    pays.forEach((t, i) => { last[t.category] = i + 1; });

    let G = null, now = -1, raf = 0, before = 0;
    const seen = strips.map(() => "");                // skip what hasn't changed
    let seenScene = "";

    const measure = () => {
      const css = getComputedStyle(el);
      const len = ["--open", "--over", "--subs", "--phone"].map((v) => parseFloat(css.getPropertyValue(v)));
      const W = stage.clientWidth, H = stage.clientHeight, wide = W >= 961;
      const left = wide ? Math.max(32, W / 2 - 600) : copy.offsetLeft, wrap = W - 2 * left;
      if (!wide) sides.concat(phoneCopy).forEach((s) => { s.style.width = `${wrap}px`; s.style.height = "auto"; });
      const m = wide                                   // the mosaic's box
        ? { x: left, y: 112, w: wrap * 0.57, h: Math.min(H - 112 - 48, 620) }
        : { x: left, y: 84, w: wrap, h: Math.min(H * (W > 640 ? 0.6 : 0.45), H - 84 - 24 - 16 - Math.max(...sides.map((s) => s.offsetHeight))) };
      const rw = wide ? 372 : Math.min(330, wrap);
      const r = wide
        ? { x: left + wrap - rw - 24, y0: 44, y1: 44, w: rw }
        : { x: (W - rw) / 2, y0: copy.offsetTop + copy.offsetHeight + 28, y1: m.y + m.h + 28, w: rw };
      caps.forEach((c) => Object.assign(c.style, { left: `${m.x}px`, top: `${m.y - (wide ? 76 : 62)}px`, width: `${m.w}px` }));
      sides.forEach((s) => (wide ? place(s, { x: m.x + m.w + 72, y: m.y, w: wrap - m.w - 72, h: m.h }) : Object.assign(s.style, { left: `${left}px`, top: `${m.y + m.h + 24}px` })));

      // the tiles, and where each payment lands: its category's tile, split again by payment
      const gap = gapFor(m.w), lay = (v, like) => squarify(v, m.w + gap, m.h + gap, like).map((q) => ({ x: m.x + q.x, y: m.y + q.y, w: q.w - gap, h: q.h - gap }));
      const cells = lay(spend.map((c) => c.total));
      const split = (list, q) => {                    // payments → rects inside q, in the list's order
        const order = list.map((t, i) => ({ v: -t.amount, i })).sort((a, b) => b.v - a.v), out = [];
        const g = list.length > 1 ? 1 : 0;
        squarify(order.map((o) => o.v), q.w, q.h).forEach((s, j) => { out[order[j].i] = { x: q.x + s.x, y: q.y + s.y, w: Math.max(1, s.w - g), h: Math.max(1, s.h - g) }; });
        return out;
      };
      const land = Array(n).fill(null);
      spend.forEach((c, k) => {
        const mine = pays.map((t, i) => ({ ...t, at: i + 1 })).filter((t) => t.category === c.id);
        split(mine, cells[k]).forEach((q, j) => { land[mine[j].at] = q; });
      });
      land[0] = { x: m.x, y: m.y - 70, w: r.w * 0.6, h: 40, fade: true };
      land[n - 1] = { x: m.x + m.w - r.w * 0.6, y: m.y - 70, w: r.w * 0.6, h: 40, fade: true };
      ghost.replaceChildren(...cells.map((q) => { const d = document.createElement("i"); place(d, q); return d; }));

      // over: a column of payments in date order, from the bottom, to scale with the budget line
      const colW = m.w * (wide ? 0.66 : 0.68), px = m.h / over.total;
      let y = m.y + m.h;
      const stack = over.parts.map((t) => { const h = -t.amount * px; y -= h; return { x: m.x, y: y + 1, w: colW, h: h - 2 }; });
      const lineY = m.y + m.h - over.budget * px;
      place(line, { x: m.x, y: lineY - 1, w: m.w, h: 2 });
      place(past, { x: m.x, y: m.y, w: colW, h: lineY - m.y });
      Object.assign(by.style, { left: `${m.x + colW + (wide ? 24 : 12)}px`, top: `${(m.y + lineY) / 2}px` });

      // subs: the subscriptions fill the box, at the old price and at the new one
      const costs = subs.map((t) => -t.amount), subNew = lay(costs), subOld = lay(costs.map((v, i) => (i === rise.i ? rise.from : v)), costs);

      // phone: beside its words on wide screens; under them, running off the bottom, on phones
      const k = wide ? Math.min(1, (H - 64) / 700) : Math.min(300, wrap) / 340, pw = 340 * k;
      if (wide) place(phoneCopy, { x: m.x + m.w + 72, y: 0, w: wrap - m.w - 72, h: H });
      else Object.assign(phoneCopy.style, { left: `${left}px`, top: "28px" });
      const f = { x: wide ? m.x + (m.w - pw) / 2 : (W - pw) / 2, y: wide ? (H - 700 * k) / 2 : 28 + phoneCopy.offsetHeight + 28 };
      phone.style.left = `${f.x}px`; phone.style.top = `${f.y}px`;
      let sx = 0, sy = 0;
      for (let o = slot; o && o !== phone; o = o.offsetParent) { sx += o.offsetLeft + (o === slot ? 0 : o.clientLeft); sy += o.offsetTop + (o === slot ? 0 : o.clientTop); }
      const sr = { x: f.x + sx * k, y: f.y + sy * k, w: slot.offsetWidth * k, h: slot.offsetHeight * k };
      // laid out again for the phone's screen, as the app would
      const tight = gapFor(sr.w), small = squarify(spend.map((c) => c.total), sr.w + tight, sr.h + tight).map((q) => ({ x: sr.x + q.x, y: sr.y + q.y, w: q.w - tight, h: q.h - tight }));

      G = { H, m, r, land, lineY, wide, len, cells, stack, subOld, subNew, small, k, overCells: split(over.parts, cells[iOver]), subCells: subs.map((t) => land[pays.indexOf(t) + 1]) };
      seen.fill(""); seenScene = "";
    };

    // Words stay in the page for screen readers; ones that aren't showing can't be clicked.
    const show = (node, o, dy) => {
      node.style.opacity = o.toFixed(3);
      node.style.translate = `0 ${dy.toFixed(1)}px`;
      node.style.pointerEvents = o > 0.5 ? "auto" : "none";
    };
    const beat = (node, a, b) => show(node, a * (1 - b), 28 * (1 - a) - 28 * b);   // in from below, out upward

    /* chapter 1: the receipt (p: 0–1 through it) */
    const receipt = (p) => {
      const { r, land, H, wide } = G;
      // the receipt feeds upward so the next strip to tear is always at its top
      const k = clamp((p - TEAR[0]) / step, 0, n - 1), i0 = Math.floor(k);
      const feed = tops[i0] + (k - i0) * heights[i0];
      const y0 = mix(r.y0, r.y1, inOut(ramp(p, 0.02, TEAR[0] + 0.01)));
      let spent = 0;
      strips.forEach((s, i) => {
        const t = ramp(p, tearAt(i), tearAt(i) + FLIGHT), h = heights[i], L = land[i];
        if (t > 0.9 && i > 0 && i < n - 1) spent -= pays[i - 1].amount;
        const homeY = y0 + tops[i] - (t > 0 ? tops[i] : feed);
        const key = t === 0 ? (homeY > H + 20 ? "off" : `h${homeY.toFixed(1)}`) : `t${t.toFixed(4)}`;
        if (key === seen[i]) return;
        seen[i] = key;
        const st = s.style;
        if (key === "off") { st.visibility = "hidden"; return; }
        st.visibility = "visible";
        // tear: pulled sideways off the receipt at once (the next strip is right behind it), then
        // it flies and takes its tile's size
        const pull = 1 - (1 - t) ** 3, go = inOut(ramp(t, 0.06, 1)), dir = noise(i + 5) > 0.5 ? 1 : -1;
        const w = mix(r.w, L.w, go), hh = mix(h, L.h, go);
        const x = mix(r.x, L.x, wide ? pull : go) - (wide ? Math.sin(pull * Math.PI) * 90 : 0), y = mix(homeY, L.y, go) + Math.sin(go * Math.PI) * (wide ? 46 : 14) * dir;
        const turn = Math.sin(Math.min(1, t * 1.02) * Math.PI) * (4 + noise(i) * 7) * -dir;
        st.width = `${w.toFixed(1)}px`;
        st.height = `${(hh + 2 * JAG).toFixed(1)}px`;
        st.transform = `translate3d(${x.toFixed(1)}px, ${(y - JAG).toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg)`;
        s.firstChild.style.clipPath = outline(edges[i], edges[i + 1], hh, 1 - ramp(t, 0.6, 0.98));
        s.classList.toggle("is-up", t > 0 && t < 0.9);
        s.classList.toggle("is-down", t === 1);
        st.zIndex = t > 0 && t < 1 ? 3 : t === 1 ? 1 : 2;
        st.setProperty("--lift", (Math.sin(Math.min(1, t * 6) * Math.PI / 2) * (1 - ramp(t, 0.5, 0.9))).toFixed(3));
        st.setProperty("--ink", (1 - ramp(t, 0.45, 0.72)).toFixed(3));
        st.setProperty("--tint", ramp(t, 0.5, 0.92).toFixed(3));
        if (L.fade) st.opacity = (1 - ramp(t, 0.55, 0.95)).toFixed(3);
      });
      // a tile closes up and gets its name once its last payment has landed
      const done = Object.fromEntries(spend.map((c) => [c.id, p >= tearAt(last[c.id]) + FLIGHT]));
      tiles.forEach((t, i) => t.classList.toggle("is-done", done[spend[i].id]));
      strips.forEach((s, i) => { if (i && i < n - 1) s.classList.toggle("is-set", done[pays[i - 1].category]); });
      sum.textContent = whole(p > 0.97 ? total : Math.min(spent, total));
    };

    /* chapters 2–4: the mosaic opens a tile, closes it, opens another, and shrinks into the phone */
    const scene = (o, s, f, pO, pS) => {
      const { m, cells, small, lineY, stack, overCells, subCells, subOld, subNew, wide, k } = G;
      const cx = m.x + m.w / 2, cy = m.y + m.h / 2;
      const e = Math.max(o, s), from = o > s ? [iOver] : srcs, mid = (a, b) => from.reduce((v, i) => v + cells[i][a] + cells[i][b] / 2, 0) / from.length;
      const fx = mid("x", "w") - cx, fy = mid("y", "h") - cy;
      tiles.forEach((t, i) => {
        const q = mixRect(cells[i], small[i], f), mine = from.includes(i);
        if (e > 0 && !mine) { q.x += (q.x + q.w / 2 - cx - fx) * 0.45 * e; q.y += (q.y + q.h / 2 - cy - fy) * 0.45 * e; }   // pushed aside
        place(t, q);
        t.style.opacity = (e > 0 ? (mine && o > s ? 1 - ramp(e, 0.02, 0.08) : 1 - ramp(e, 0.05, 0.55)) : 1).toFixed(3);
        const c = CATEGORY[spend[i].id], fit = fitFor(q.w, q.h, c.short);
        const name = q.w < 100 ? c.short : c.name;
        if (t.dataset.fit !== fit) t.dataset.fit = fit;
        if (t.dataset.name !== name) { t.dataset.name = name; t.querySelector(".tl-tile-name").textContent = name; }
      });
      tilesBox.classList.toggle("is-small", f > 0.6);

      overBox.style.visibility = o > 0 ? "visible" : "hidden";
      if (o > 0) {
        overBox.style.opacity = ramp(o, 0, 0.03).toFixed(3);
        parts.forEach((d, i) => {
          const t = inOut(ramp(o, (0.2 * i) / parts.length, 0.8 + (0.2 * i) / parts.length)), q = mixRect(overCells[i], stack[i], t);
          place(d, q);
          d.dataset.fit = q.h < 17 ? "none" : "row";
          d.style.setProperty("--label", ramp(t, 0.7, 1).toFixed(3));
        });
        const L = ramp(pO, 0.3, 0.42), up = inOut(ramp(pO, 0.38, 0.5));
        line.style.setProperty("--draw", (inOut(L) * ramp(o, 0.85, 1)).toFixed(3));
        const blue = up * ramp(o, 0.85, 1);
        past.style.clipPath = `inset(${((1 - blue) * 100).toFixed(1)}% 0 0 0)`;
        // words over the line change color as the blue passes them
        parts.forEach((d, i) => { const q = stack[i], end = Math.min(q.y + q.h, lineY), mid = (q.y + end) / 2; d.classList.toggle("is-past", lineY - q.y >= q.h / 2 && mid > lineY - (lineY - m.y) * blue); });
        show(by, up * ramp(o, 0.85, 1), wide ? 10 * (1 - up) : 0);
      }

      subsBox.style.visibility = s > 0 ? "visible" : "hidden";
      if (s > 0) {
        subsBox.style.opacity = ramp(s, 0, 0.03).toFixed(3);
        const g = inOut(ramp(pS, 0.4, 0.55));
        subTiles.forEach((d, i) => {
          const q = mixRect(subCells[i], mixRect(subOld[i], subNew[i], g), s);
          place(d, q);
          d.dataset.fit = subFit(q.w, q.h);
          d.style.setProperty("--label", ramp(s, 0.7, 1).toFixed(3));
        });
        riseNow.textContent = money(mix(rise.from, rise.to, g));
        sliver.style.height = `${((100 * g * rise.by) / (rise.from + g * rise.by)).toFixed(2)}%`;
        sliver.firstChild.style.opacity = ramp(g, 0.75, 1);
      }

      phone.style.visibility = f > 0 ? "visible" : "hidden";
      phone.style.opacity = ramp(f, 0.5, 0.92).toFixed(3);
      phone.style.transform = `translateY(${(60 * (1 - f)).toFixed(1)}px) scale(${(k * mix(1.12, 1, f)).toFixed(4)})`;
    };

    const draw = (at) => {
      const [a, b, c, d] = G.len;
      const p = clamp(at / a), pO = clamp((at - a) / b), pS = clamp((at - a - b) / c), pF = clamp((at - a - b - c) / d);
      const out = ramp(p, 0.03, 0.12);
      show(copy, 1 - out, -40 * out);
      const cap = ramp(p, 0.1, 0.18);
      beat(went, inOut(ramp(p, 0.87, 0.95)), inOut(ramp(pO, 0.02, 0.16)));
      beat(overCopy, inOut(ramp(pO, 0.2, 0.36)), inOut(ramp(pO, 0.84, 0.96)));
      beat(subsCopy, inOut(ramp(pS, 0.2, 0.36)), inOut(ramp(pS, 0.84, 0.96)));
      beat(phoneCopy, inOut(ramp(pF, 0.45, 0.72)), 0);
      const inO = ramp(pO, 0.1, 0.3) * (1 - ramp(pO, 0.86, 0.96)), inS = ramp(pS, 0.1, 0.3) * (1 - ramp(pS, 0.86, 0.96));
      show(caps[0], cap * (1 - Math.max(ramp(inO, 0, 0.5), ramp(inS, 0, 0.5))) * (1 - ramp(pF, 0.02, 0.15)), 12 * (1 - cap));
      show(caps[1], ramp(inO, 0.5, 1), 0);
      show(caps[2], ramp(inS, 0.5, 1), 0);
      ghost.style.opacity = (cap * (1 - ramp(pO, 0, 0.02))).toFixed(3);
      stripsBox.style.opacity = pO > 0 ? 0 : 1;

      receipt(p);
      const o = inOut(ramp(pO, 0.06, 0.34)) * (1 - inOut(ramp(pO, 0.84, 1)));
      const s = inOut(ramp(pS, 0.06, 0.34)) * (1 - inOut(ramp(pS, 0.84, 1)));
      const f = inOut(ramp(pF, 0.06, 0.66));
      const key = [o, s, f, o && pO, s && pS].map((v) => v.toFixed(4)).join();
      if (key !== seenScene) { seenScene = key; scene(o, s, f, pO, pS); }
    };

    const reach = () => el.offsetHeight - stage.offsetHeight;
    const target = () => {
      const top = parseFloat(getComputedStyle(el).getPropertyValue("--tl-head"));   // the top bar's height, not the stage's place, which follows the bar as it hides
      return clamp((top - el.getBoundingClientRect().top) / reach()) * G.len.reduce((x, v) => x + v, 0);
    };
    const tick = (time) => {
      raf = 0;
      const dt = before ? Math.min(100, time - before) : 16, to = target();
      now = now + (to - now) * (1 - Math.exp(-dt / 95));
      if (Math.abs(to - now) < 0.1) now = to;
      draw(now);
      before = now !== to ? time : 0;
      if (now !== to) raf = requestAnimationFrame(tick);
    };
    const wake = () => { raf ||= requestAnimationFrame(tick); };
    const resize = () => { measure(); if (now < 0) now = target(); draw(now); wake(); };
    // tabbing to a button that isn't showing brings its chapter up
    const focus = (e) => {
      const first = copy.contains(e.target), y = scrollY + el.getBoundingClientRect().top;
      if (!first && !phoneCopy.contains(e.target)) return;
      if (+(first ? copy : phoneCopy).style.opacity < 0.5) scrollTo({ top: first ? 0 : y + reach(), behavior: "instant" });
    };

    const ro = new ResizeObserver(resize);
    ro.observe(stage); ro.observe(copy);
    addEventListener("scroll", wake, { passive: true });
    el.addEventListener("focusin", focus);
    resize();
    el.classList.add("is-live");
    return () => { ro.disconnect(); removeEventListener("scroll", wake); el.removeEventListener("focusin", focus); cancelAnimationFrame(raf); el.classList.remove("is-live"); copy.removeAttribute("style"); };
  }, [data, root]);

  return (
    <>
      <p className="tl-sr">{wordsOf(data)}</p>
      <div className="ts-art" aria-hidden="true">
        <div className="ts-ghost" />
        <div className="ts-phone tl-phone">
          <Screen {...data} />
        </div>
        <div className="ts-tiles">
          {data.spend.map((c) => (
            <div key={c.id} className={`tl-tile tl-cat-${c.id}`}>
              <span className="tl-tile-face">
                <TilePhoto slot={c.id} />
                <Icon name={CATEGORY[c.id].icon} size={18} className="tl-tile-icon" />
                <span className="tl-tile-name">{c.name}</span>
                <span className="tl-tile-amount">{whole(c.total)}</span>
                <span className="tl-tile-share">{Math.round(c.share * 100)}%</span>
              </span>
            </div>
          ))}
        </div>
        <div className={`ts-over tl-cat-${data.over.id}`}>
          <div className="ts-past" />
          {aboves(data.over).map((v, i) => <Part key={i} t={data.over.parts[i]} above={v} />)}
          <div className="ts-line"><span>{whole(data.over.budget)} budget</span></div>
          <p className="ts-by"><strong>{whole(data.over.total - data.over.budget)}</strong> over</p>
        </div>
        <div className="ts-subs">
          {data.subs.map((t, i) => <Sub key={t.merchant} t={t} rise={i === data.rise.i ? data.rise : null} />)}
        </div>
        <div className="ts-strips">
          <div className="ts-strip"><div className="ts-cut"><Head month={data.month} count={data.pays.length} /></div></div>
          {data.pays.map((t, i) => <div key={i} className={`ts-strip tl-cat-${t.category}`}><div className="ts-cut"><Line t={t} /></div></div>)}
          <div className="ts-strip"><div className="ts-cut"><Foot total={data.total} /></div></div>
        </div>
        <div className="ts-cap"><span><strong className="ts-sum" /> spent in {data.month.label}</span></div>
        <div className="ts-cap"><span><strong>{whole(data.over.total)}</strong> on {inWords(data.over.id)}</span></div>
        <div className="ts-cap"><span><strong>{whole(data.subsTotal)}</strong> on subscriptions</span></div>
      </div>
      <div className="ts-side"><Went {...data} /></div>
      <div className="ts-side"><Over {...data} /></div>
      <div className="ts-side"><Subs {...data} /></div>
      <div className="ts-side"><Phone /></div>
    </>
  );
}

// The same chapters without the scrolling, one under the other.
export function Still({ data }) {
  const { over, subs, rise } = data, pct = (v) => `${v.toFixed(2)}%`;
  const box = squarify(subs.map((t) => -t.amount), 460, 400);
  const above = aboves(over), tops = over.parts.reduce((a, t) => [...a, a[a.length - 1] - t.amount], [0]);
  return (
    <section className="ts-still tl-wrap">
      <div><Intro /></div>
      <div className="ts-still-paper" aria-hidden="true">
        <Head month={data.month} count={data.pays.length} />
        {data.pays.slice(0, 8).map((t, i) => <Line key={i} t={t} />)}
        <p className="ts-paper ts-more">and {data.pays.length - 8} more</p>
        <Foot total={data.total} />
      </div>
      <p className="tl-sr">{wordsOf(data)}</p>
      <div className="ts-still-box" aria-hidden="true"><Mosaic spend={data.spend} interactive={false} /></div>
      <div><Went {...data} /></div>
      <div className={`ts-still-box tl-cat-${over.id}`} aria-hidden="true">
        <div className="ts-past" style={{ left: 0, top: 0, width: "66%", height: pct(100 - (100 * over.budget) / over.total) }} />
        {over.parts.map((t, i) => <Part key={i} t={t} above={above[i]} past={above[i] >= 0.5} style={{ left: 0, width: "66%", bottom: pct((100 * tops[i]) / over.total), height: `calc(${pct((-100 * t.amount) / over.total)} - 2px)` }} />)}
        <div className="ts-line" style={{ left: 0, width: "100%", bottom: pct((100 * over.budget) / over.total) }}><span>{whole(over.budget)} budget</span></div>
      </div>
      <div><Over {...data} /></div>
      <div className="ts-still-box" aria-hidden="true">
        {subs.map((t, i) => (
          <Sub key={t.merchant} t={t} rise={i === rise.i ? rise : null} sliver={{ height: pct((100 * rise.by) / rise.to) }}
            fit={subFit(box[i].w, box[i].h)}
            style={{ left: `calc((100% + 6px) * ${(box[i].x / 460).toFixed(4)})`, top: `calc((100% + 6px) * ${(box[i].y / 400).toFixed(4)})`, width: `calc((100% + 6px) * ${(box[i].w / 460).toFixed(4)} - 6px)`, height: `calc((100% + 6px) * ${(box[i].h / 400).toFixed(4)} - 6px)` }} />
        ))}
      </div>
      <div><Subs {...data} /></div>
      <div className="tl-phone" aria-hidden="true"><Screen {...data}><Mosaic spend={data.spend} interactive={false} /></Screen></div>
      <div><Phone /></div>
    </section>
  );
}
