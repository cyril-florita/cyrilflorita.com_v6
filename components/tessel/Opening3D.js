"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Story, { Intro, Over, Phone, Screen, Still, Subs, Went, clamp, day, inOut, mix, noise, ramp, useStill, whole, wordsOf } from "./Story";
import { useMonths } from "./client";
import { CATEGORY, accountOf, money } from "./data";
import { squarify } from "./squarify";
import { createChapters, hitIsUp, view } from "./storyChapters";
import { storyData } from "./storyData";
import { Icon, Sample } from "./ui";

// The landing's story in real 3D (2026-12-23). This file has the first chapter
// (storyChapters.js has the rest): a month of receipts, one per payment, fanned into a long stack
// on plaster in window light. The earliest is on top;
// each lifts off, shows the next, turns over in the air and lands as a glazed tile, and a
// category's tiles close up into one. The scene is storyTiles.js; this file lays it out and maps
// the scroll onto it. The numbers and names on the tiles are page text laid flat on the scene.
// Desktop with a mouse only; anywhere else, and without WebGL, it's the flat Story. Both go in the
// same frame around the same intro, so picking one after load never moves what's already showing.

const SW = 340, PITCH = 38, CELL = 184;                   // a receipt's width; how much of each shows; room for one in the picture
const tall = (i) => 150 + Math.round(noise(i + 41) * 30);
const NOTE = { w: SW + 60, h: 86 }, FOOT = NOTE.h + 20 + tall(0);   // the stack's title, on the wall over it; the foot of the receipt on top
const TEAR = [0.07, 0.77], FLIGHT = 0.12, CLOSE = 0.05;   // first and last to lift off; one flight; seams closing
const GAP = 10, SEAM = 3;                                 // between categories; between payments
const TILT = [0.5, 0.25];                                 // the camera's lean, first and last

// glazes, [day, night]: light on dark at night, so the inks turn to porcelain, as in the mark
const GLAZE = {
  housing: ["#0F33DC", "#2348FF"], groceries: ["#0B0C40", "#E6E9F0"], dining: ["#EEF0F4", "#20257A"],
  transport: ["#9DB0F4", "#B7C5FF"], shopping: ["#A9C9F1", "#A6C8F2"], bills: ["#C5CBD5", "#C2C8D4"],
  subscriptions: ["#97C5D3", "#A2D3E2"], health: ["#BBDAC9", "#BDDFCE"], travel: ["#4C6CF6", "#4A69F0"],
};
// what's over the budget line, and the extra on the bill: electric blue (navy or porcelain on the blue tiles)
const OVER = (id) => (id === "travel" ? ["#0B0C40", "#E6E9F0"] : ["#0A2BC4", "#2348FF"]), OVER_LIGHT = (id) => (id === "travel" ? [1, 0] : [1, 1]);
const LIGHT_TEXT = { housing: [1, 1], groceries: [1, 0], dining: [0, 1], travel: [1, 1] };

// also in landing3d.css
const WANT = "(min-width: 961px) and (min-height: 521px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const sub = (cb) => { const m = matchMedia(WANT); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

export default function Opening3D() {
  const months = useMonths({ plain: true });
  const data = useMemo(() => storyData(months), [months]);
  const want = useSyncExternalStore(sub, () => matchMedia(WANT).matches, () => false), still = useStill();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const root = useRef(null);
  if (still && data) return <Still data={data} />;
  return (
    <section className={`ts-track${failed ? " is-flat" : ""}`} ref={root}>
      <div className="ts-stage">
        <div className="ts-copy"><Intro /></div>
        {data && (want && !failed ? <Scene root={root} data={data} onFail={fail} /> : <Story root={root} data={data} />)}
      </div>
      <noscript><style>{".ts-track { height: auto !important; }"}</style></noscript>
    </section>
  );
}

// The stack's title, lettered on the wall (white is ink, black is wall; the scene colours it), and
// drawn a little tall, since the camera's lean flattens it
function drawNote({ month, pays }, el) {
  const k = 3, canvas = document.createElement("canvas"); canvas.width = NOTE.w * k; canvas.height = NOTE.h * k;
  const g = canvas.getContext("2d"), css = getComputedStyle(el);
  g.fillStyle = "#000"; g.fillRect(0, 0, canvas.width, canvas.height); g.scale(k, k * 1.2);
  g.fillStyle = "#FFF"; g.font = `400 34px ${css.getPropertyValue("--tl-font-display")}, Georgia, serif`; g.fillText(`Your ${month.label} spending`, 1, 32, NOTE.w - 2);
  g.fillStyle = "#D0D0D0"; g.font = `400 16px ${css.fontFamily}`; g.fillText(`${pays.length} payments, 3 accounts`, 2, 60);
  return canvas;
}
// Every receipt in one picture, a cell each, two pixels to one.
function drawReceipts({ pays }, el) {
  const k = 2, n = pays.length, cols = 4, rows = Math.ceil(n / cols);
  const canvas = document.createElement("canvas"); canvas.width = SW * k * cols; canvas.height = CELL * k * rows;
  const g = canvas.getContext("2d"), css = getComputedStyle(el);
  const serif = `${css.getPropertyValue("--tl-font-display")}, Georgia, serif`, sans = css.fontFamily;
  const INK = "#010028", INK2 = "#54566E", mid = SW / 2;
  g.scale(k, k); g.fillStyle = "#FBFBFC"; g.fillRect(0, 0, SW * cols, CELL * rows); g.textBaseline = "middle";
  const put = (text, x, y, font, color, align = "left") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y); };
  for (let i = 0; i < n; i++) {
    g.save(); g.translate((i % cols) * SW, Math.floor(i / cols) * CELL);
    g.beginPath(); g.rect(0, 0, SW, CELL); g.clip();
    const h = tall(i), t = pays[i], from = accountOf(t), y = h - PITCH / 2 - 1;
    put(t.merchant, mid, 30, `400 21px ${serif}`, INK, "center");
    put(`${from.name} ••${from.last4}`, mid, 52, `400 12px ${sans}`, INK2, "center");
    g.fillStyle = INK;                                        // a barcode, as wide as the receipt has room for
    for (let x = mid - 78, b = 0; x < mid + 78; b++) { const w = 1 + Math.floor(noise(i * 9 + b) * 3); if (b % 2 === 0) g.fillRect(x, 68, w, h - PITCH - 84); x += w + (b % 2 ? 0 : 1); }
    g.fillStyle = "#A9ACBC"; for (let x = 22; x < SW - 22; x += 7) g.fillRect(x, h - PITCH - 4, 4, 1);
    put(day(t.date), 22, y, `400 13px ${sans}`, INK2);
    put(t.merchant, 82, y, `400 14px ${sans}`, INK);
    put(money(-t.amount), SW - 22, y, `500 14px ${sans}`, INK, "right");
    g.restore();
  }
  return { canvas, cols, rows };
}

function Scene({ root, data, onFail }) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let gone = false, stop = () => {};
    (async () => {
      const [lib] = await Promise.all([import("./storyTiles"), document.fonts.ready]).catch(() => []);
      if (gone) return;
      if (!lib) { onFail(); return; }
      stop = run(el, data, lib) || (() => {});
      if (el.dataset.failed) onFail();
    })();
    return () => { gone = true; stop(); };
  }, [root, data, onFail]);

  return (
    <>
      <canvas className="o3-canvas" aria-hidden="true" />
      <p className="tl-sr">{wordsOf(data)}</p>
      <div className="ts-art" aria-hidden="true">
        <div className="o3-labels">
          {data.spend.map((c) => (
            <div key={c.id} className="tl-tile o3-label" data-cat={c.id}>
              <span className="tl-tile-face">
                <Icon name={CATEGORY[c.id].icon} size={18} className="tl-tile-icon" />
                <span className="tl-tile-name">{c.name}</span>
                <span className="tl-tile-amount">{whole(c.total)}</span>
                <span className="tl-tile-share">{Math.round(c.share * 100)}%</span>
              </span>
            </div>
          ))}
        </div>
        <Chapters {...data} up={hitIsUp(data)} />
        <div className="ts-cap"><span><strong className="ts-sum" /> spent in {data.month.label}</span><Sample>Sample data</Sample></div>
        <div className="ts-cap"><span><strong>{whole(data.over.total)}</strong> on {data.over.name.toLowerCase()}</span><Sample>Sample data</Sample></div>
        <div className="ts-cap"><span><strong>{whole(data.subsTotal)}</strong> on subscriptions</span><Sample>Sample data</Sample></div>
      </div>
      <div className="ts-side"><Went {...data} /></div>
      <div className="ts-side"><Over {...data} /></div>
      <div className="ts-side"><Subs {...data} /></div>
      <div className="ts-side"><Phone /></div>
    </>
  );
}

// The words that lie on the scene in chapters 2–4, a layer for each height they lie at
function Chapters({ month, total, over, subs, rise, up }) {
  const part = (t, i) => (
    <div key={i} className="o3-part" data-i={i} data-up={i >= over.k && (i > over.k || up) ? "1" : undefined}>
      <div className="ts-part-label"><span>{day(t.date)}</span><span>{t.merchant}</span><span>{money(-t.amount)}</span></div>
    </div>
  );
  const parts = over.parts.map((t, i) => ({ i, node: part(t, i), up: i > over.k || (i === over.k && up) }));
  const sub_ = (t, i) => <div key={i} className="ts-sub o3-sub" data-i={i}><span className="ts-sub-name">{t.merchant}</span>{" "}<strong>{money(-t.amount)}</strong></div>;
  return (
    <>
      <div className="o3-layer o3-wall">
        <p className="o3-line">{whole(over.budget)} budget</p>
        <p className="ts-by o3-by"><strong>{whole(over.total - over.budget)}</strong> over</p>
      </div>
      <div className="o3-layer o3-col">{parts.filter((p) => !p.up).map((p) => p.node)}</div>
      <div className="o3-layer o3-up">{parts.filter((p) => p.up).map((p) => p.node)}</div>
      <div className="o3-layer o3-subs">{subs.map((t, i) => (i === rise.i ? null : sub_(t, i)))}</div>
      <div className="o3-layer o3-riser">{sub_(subs[rise.i], rise.i)}<p className="o3-plus">+{money(rise.by)}</p></div>
      <div className="o3-layer o3-phone"><div className="tl-phone"><Screen month={month} total={total} /></div></div>
    </>
  );
}

function run(el, data, { createScene, Color, DEPTH }) {
  const { pays, spend, total } = data, $ = (s) => el.querySelector(s);
  const stage = $(".ts-stage"), copy = $(".ts-copy"), caps = [...el.querySelectorAll(".ts-cap")], sides = [...el.querySelectorAll(".ts-side")], sum = $(".ts-sum");
  const layer = $(".o3-labels"), labels = [...el.querySelectorAll(".o3-label")];
  const n = pays.length;
  const scene = createScene($(".o3-canvas"), { tiles: n + spend.length + 3, slips: n, sheet: drawReceipts(data, el), note: { ...NOTE, canvas: drawNote(data, el) }, pitch: PITCH });
  if (!scene) { el.dataset.failed = "1"; return null; }

  const step = (TEAR[1] - TEAR[0]) / (n - 1), tearAt = (i) => TEAR[0] + i * step;
  const last = {};
  pays.forEach((t, i) => { last[t.category] = i; });
  const closeAt = (id) => tearAt(last[id]) + FLIGHT;

  /* light and dark */
  const root = el.closest("[data-tl-mode]");
  let night = root?.dataset.tlMode === "dark" ? 1 : 0, toNight = night;
  const tones = {};
  const paint = () => {
    for (const c of spend) {
      const [a, b] = GLAZE[c.id];
      tones[c.id] = new Color(a).lerp(new Color(b), night);
    }
    const glaze = (name, [a, b]) => { tones[name] = new Color(a).lerp(new Color(b), night); }, now_ = night > 0.5 ? 1 : 0;
    glaze("over", OVER(data.over.id)); glaze("more", OVER("subscriptions")); glaze("ink", ["#010028", "#F2F4F8"]);
    labels.forEach((l) => l.classList.toggle("is-light", !!LIGHT_TEXT[l.dataset.cat]?.[now_]));
    $(".o3-col").classList.toggle("is-light", !!LIGHT_TEXT[data.over.id]?.[now_]);
    $(".o3-up").classList.toggle("is-light", !!OVER_LIGHT(data.over.id)[now_]);
    scene.night(night);
  };

  /* the layout, in the stage's pixels (as Story.js) */
  let G = null;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, wrap = Math.min(1200, W - 64), left = (W - wrap) / 2;
    const box = { x: left, y: 104, w: wrap * 0.57, h: Math.min(H - 104 - 56, 620) };
    const full = squarify(spend.map((c) => c.total), box.w + GAP, box.h + GAP).map((q) => ({ x: box.x + q.x, y: box.y + q.y, w: q.w - GAP, h: q.h - GAP }));
    const land = Array(n).fill(null);
    spend.forEach((c, k) => {
      const q = full[k], mine = pays.map((t, i) => ({ v: -t.amount, at: i })).filter((_, i) => pays[i].category === c.id).sort((a, b) => b.v - a.v);
      squarify(mine.map((t) => t.v), q.w, q.h).forEach((s, j) => {
        const eps = 0.5, out = [s.x < eps, s.x + s.w > q.w - eps, s.y + s.h > q.h - eps, s.y < eps];   // left, right, bottom, top: on the tile's outside
        land[mine[j].at] = { x: q.x + s.x, y: q.y + s.y, w: s.w, h: s.h, out, cat: k };
      });
    });
    caps.forEach((c) => Object.assign(c.style, { left: `${box.x}px`, top: `${box.y - 78}px`, width: `${box.w}px` }));
    sides.forEach((s, i) => Object.assign(s.style, { left: `${box.x + box.w + 72}px`, top: `${i < 3 ? box.y : 0}px`, width: `${wrap - box.w - 72}px`, height: `${i < 3 ? box.h : H}px` }));
    scene.size(W, H);
    const css = getComputedStyle(el), len = ["--open", "--over", "--subs", "--phone"].map((v) => parseFloat(css.getPropertyValue(v)));
    chapters.measure({ W, H, box, full, wrap });
    G = { len, W, H, box, full, land, r: { x: left + wrap - SW - 32, y: 50 } };
  };

  // a payment's piece of its category's tile; e: its seams, open (0) to closed (1)
  const inCell = (i, e) => {
    const L = G.land[i], o = L.out, g = SEAM * (1 - e) / 2, R = Math.min(7, 0.3 * Math.min(L.w, L.h));
    const corner = (a, b) => (o[a] && o[b] ? Math.min(mix(R, 14, e), L.w / 2, L.h / 2) : R * (1 - e));
    return {
      x0: L.x + (o[0] ? 0 : g), x1: L.x + L.w - (o[1] ? 0 : g), y0: L.y + (o[3] ? 0 : g), y1: L.y + L.h - (o[2] ? 0 : g),
      r: [corner(1, 3), corner(0, 3), corner(0, 2), corner(1, 2)], e: o.map((v) => (v ? 1 : 1 - e)),
      tone: tones[pays[i].category].clone().multiplyScalar(1 + (noise(i + 21) - 0.5) * 0.28 * (1 - e)), seed: L.cat * 3.7, home: [L.x + L.w / 2, L.y + L.h / 2],
    };
  };
  const chapters = createChapters({ el, data, scene, depth: DEPTH, labels, tones, inCell });

  const show = (node, o, dy) => { node.style.opacity = o.toFixed(3); node.style.translate = `0 ${dy.toFixed(1)}px`; node.style.pointerEvents = o > 0.5 ? "auto" : "none"; };
  const ease3 = (t) => 1 - (1 - t) ** 3;
  let px = 0, py = 0, tx = 0, ty = 0, intro = 0;

  const beat = (node, a, b) => show(node, a * (1 - b), 28 * (1 - a) - 28 * b);   // in from below, out upward

  const draw = (at) => {
    const [a, b, c_, d_] = G.len, p = clamp(at / a), pO = clamp((at - a) / b), pS = clamp((at - a - b) / c_), pF = clamp((at - a - b - c_) / d_);
    const { H, r, land, full } = G;
    const k = clamp((p - TEAR[0]) / step, 0, n);                // which receipt is on top; the rest move up as it goes
    // on load the title is there first, then a tidy pile drops in under it and fans out down the page;
    // the title goes as the first receipt lifts, when the running total takes over
    const roll = (1 - ease3(ramp(intro, 0.14, 0.48))) * -(r.y + FOOT + 160), fan = inOut(ramp(intro, 0.33, 1));
    scene.note(r.x + NOTE.w / 2, r.y + NOTE.h / 2, ramp(intro, 0, 0.12) * (1 - ramp(p, 0.05, 0.09)));
    let spent = 0;
    const flying = [];                                         // where tiles pass in front of the names
    const tilt = mix(TILT[0], TILT[1], inOut(ramp(p, 0.04, 0.8)));

    for (let i = 0; i < n; i++) {
      const t = ramp(p, tearAt(i), tearAt(i) + FLIGHT), h = tall(i), L = land[i];
      if (t > 0.9) spent -= pays[i].amount;
      const under = Math.max(0, i - k);                             // how many are still on top of it
      const homeX = r.x + SW / 2 + (noise(i + 60) - 0.5) * 14, homeY = r.y + roll + FOOT + under * PITCH * fan - h / 2;
      const home = (noise(i + 70) - 0.5) * 0.045, pile = (n - i) * 1.1 * (1 - fan);
      const dir = noise(i + 5) > 0.5 ? 1 : -1, wob = noise(i + 11) - 0.5;
      const go = inOut(ramp(t, 0.03, 1)), pull = ease3(t);
      // up and over: off the stack, a turn in the air, down onto its place
      const air = Math.sin(Math.PI * t ** 0.85), high = (150 + 70 * noise(i + 3)) * air;
      const look = { w: SW, h, fill: h / CELL, shade: 1 - 0.05 * noise(i + 80), lying: 1 - ramp(t, 0, 0.22), lift: 9 * ramp(under, 1, 0) * fan };
      const cx = L.x + L.w / 2, cy = L.y + L.h / 2;
      const x = mix(homeX, cx, mix(go, pull, 0.6)), y = mix(homeY, cy, go) + 60 * air;   // it rises toward the camera, which leans back, so it would climb out of the picture
      const turn = Math.PI * inOut(ramp(t, 0.02, 0.94)), ry = Math.sin(t * Math.PI) * 0.5 * wob, rz = mix(home, 0, go) + Math.sin(t * Math.PI) * (0.1 + 0.22 * noise(i)) * dir;
      const s = inOut(ramp(t, 0.12, 0.97));                        // it takes its tile's size on the way
      const pw = mix(SW, L.w, s), ph = mix(h, L.h, s);
      scene.slip(i, { ...look, on: t < 0.48 && homeY < H * 1.4, w: pw, h: ph, x, y, z: pile + high, rx: turn, ry, rz, bend: 40 * Math.sin(Math.min(1, t * 2.4) * Math.PI) });

      // from edge-on it's a tile, which thickens as it comes round
      const thick = inOut(ramp(t, 0.48, 0.97)), id = pays[i].category, e = inOut(ramp(p, closeAt(id), closeAt(id) + CLOSE));
      const { x0, x1, y0, y1, ...cell } = inCell(i, e), bevel = Math.min(4, 0.22 * Math.min(L.w, L.h));
      const w = mix(SW, x1 - x0, s), hh = mix(h, y1 - y0, s), d = mix(4, DEPTH, thick);
      if (t > 0.4 && t < 0.97) flying.push({ x, y: y - high * Math.sin(tilt), rx: Math.hypot(w, hh * 0.6) / 2, ry: (hh * 0.6 + w * Math.abs(Math.sin(rz))) / 2 + 10 });
      scene.tile(i, {
        on: t >= 0.48 && e < 1, x: x + ((x0 + x1) / 2 - cx) * s, y: y + ((y0 + y1) / 2 - cy) * s, z: d / 2 + high,
        rx: turn - Math.PI, ry, rz, w, h: hh, d, bevel: mix(1, bevel, thick),
        ...cell,
      });
    }
    spend.forEach((c, k) => {
      const e = ramp(p, closeAt(c.id), closeAt(c.id) + CLOSE), q = full[k];
      scene.tile(n + k, { on: inOut(e) >= 1, x: q.x + q.w / 2, y: q.y + q.h / 2, z: DEPTH / 2, w: q.w, h: q.h, d: DEPTH, bevel: 4, r: [14, 14, 14, 14], e: [1, 1, 1, 1], tone: tones[c.id], seed: k * 3.7, home: [q.x + q.w / 2, q.y + q.h / 2] });
      const by = labels[k].dataset.fit === "icon" ? { x: q.x + q.w / 2, y: q.y + q.h / 2, w: 12, h: 12 } : { x: q.x + 56, y: q.y + q.h - 44, w: 50, h: 36 };
      const clear = flying.reduce((v, f) => Math.min(v, Math.max(Math.abs(f.x - by.x) - f.rx - by.w, Math.abs(f.y - by.y) - f.ry - by.h)), 99);
      labels[k].style.opacity = (ramp(e, 0.45, 1) * ramp(clear, 0, 30)).toFixed(3);
    });

    const [lean, turn] = view([tilt, 0], pO, pS, pF, ramp(G.box.x, 40, 120));
    scene.camera(lean + py * 0.025, turn + px * 0.035);
    scene.lay(layer, chapters.draw(pO, pS, pF));
    sum.textContent = whole(p > 0.97 ? total : Math.min(spent, total));
    const out = ramp(p, 0.03, 0.12), capIn = ramp(p, 0.1, 0.18), inO = Math.min(ramp(pO, 0.02, 0.14), 1 - ramp(pO, 0.88, 0.98)), inS = Math.min(ramp(pS, 0.02, 0.14), 1 - ramp(pS, 0.88, 0.98));
    show(copy, 1 - out, -40 * out);
    show(caps[0], capIn * (1 - Math.max(ramp(inO, 0, 0.5), ramp(inS, 0, 0.5))) * (1 - ramp(pF, 0.02, 0.12)), 12 * (1 - capIn));
    show(caps[1], ramp(inO, 0.5, 1), 0); show(caps[2], ramp(inS, 0.5, 1), 0);
    const leave = (q) => inOut(ramp(q, 0.84, 0.96)), come = (q) => inOut(ramp(q, 0.2, 0.34));
    beat(sides[0], inOut(ramp(p, 0.9, 0.97)), inOut(ramp(pO, 0.02, 0.16))); beat(sides[1], come(pO), leave(pO)); beat(sides[2], come(pS), leave(pS)); beat(sides[3], inOut(ramp(pF, 0.45, 0.68)), 0);
    scene.draw(p + 0.5 * (pO + pS + pF), mix(1, 0.3, ramp(pO, 0.02, 0.35)));
  };

  /* drawn only while something moves */
  let now = -1, raf = 0, before = 0, ready = false;
  const reach = () => el.offsetHeight - stage.offsetHeight;
  const target = () => {
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    return clamp((top - el.getBoundingClientRect().top) / reach()) * G.len.reduce((x, v) => x + v, 0);
  };
  const tick = (time) => {
    raf = 0;
    if (!ready) return;
    const dt = before ? Math.min(60, time - before) : 16, to = target();
    now += (to - now) * (1 - Math.exp(-dt / 95)); if (Math.abs(to - now) < 0.05) now = to;
    px += (tx - px) * (1 - Math.exp(-dt / 220)); py += (ty - py) * (1 - Math.exp(-dt / 220));
    if (intro < 1) intro = Math.min(1, intro + dt / 2200);
    if (night !== toNight) { night = clamp(night + Math.sign(toNight - night) * (dt / 700)); if (Math.abs(toNight - night) < 0.01) night = toNight; paint(); }
    draw(now);
    const busy = now !== to || intro < 1 || night !== toNight || Math.abs(tx - px) + Math.abs(ty - py) > 0.002;
    before = busy ? time : 0;
    if (busy) raf = requestAnimationFrame(tick);
  };
  const wake = () => { raf ||= requestAnimationFrame(tick); };
  const seen = () => el.getBoundingClientRect().bottom > 0;
  const scroll = () => { if (seen()) wake(); };
  const move = (e) => { if (!seen()) return; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; wake(); };
  const resize = () => { measure(); if (now < 0) now = target(); if (ready) { draw(now); wake(); } };

  paint(); measure(); now = target(); if (now > 6) intro = 1;
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const mo = new MutationObserver(() => { toNight = root.dataset.tlMode === "dark" ? 1 : 0; wake(); });
  if (root) mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
  // tabbing to a button that isn't showing brings its chapter up (as in Story.js)
  const focus = (e) => {
    const first = copy.contains(e.target), y = scrollY + el.getBoundingClientRect().top;
    if (!first && !sides[3].contains(e.target)) return;
    if (+(first ? copy : sides[3]).style.opacity < 0.5) scrollTo({ top: first ? 0 : y + reach() - (parseFloat(getComputedStyle(stage).top) || 0), behavior: "instant" });
  };
  el.addEventListener("focusin", focus);
  addEventListener("scroll", scroll, { passive: true }); addEventListener("pointermove", move, { passive: true });
  let dead = false;
  scene.camera(TILT[0], 0);
  scene.ready().then(() => { if (dead) return; ready = true; el.classList.add("is-live"); wake(); });
  return () => {
    dead = true; ready = false; ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf);
    el.removeEventListener("focusin", focus); removeEventListener("scroll", scroll); removeEventListener("pointermove", move); scene.dispose();
    el.classList.remove("is-live"); copy.removeAttribute("style");
  };
}
