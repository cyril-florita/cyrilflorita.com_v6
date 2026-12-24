"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Story, { Intro, Over, Phone, Screen, Still, Subs, Went, besidePhone, day, useStill, whole, wordsOf } from "./Story";
import { useMonths } from "./client";
import { CATEGORY, accountOf, inWords, money } from "./data";
import { clamp, inOut, mix, noise, ramp } from "./ease";
import { PHOTO_SHEET } from "./photos";
import StoryProgress, { showProgress } from "./StoryProgress";
import { createChapters, hitIsUp, view } from "./storyChapters";
import { storyData } from "./storyData";
import { DEPTH, NOTE, FOOT, PITCH, ROUND, SW, between, cellAt, flight, hides, homeAt, layStory, tall, thickOf } from "./storyFlight";
import { Icon } from "./ui";

// The landing's story in real 3D (2026-12-23). This file has the first chapter
// (storyChapters.js has the rest): a month of receipts, one per payment, fanned into a long stack
// on plaster in window light. The earliest is on top; each turns over like the page of a book, shows
// the next, and lands as a glass tile, and a category's tiles close up into one, where its photo comes
// up inside the glass. The scene is storyTiles.js, and storyFlight.js the way a receipt goes; this file
// maps the scroll onto them. The numbers and names on the tiles are page text laid flat on the scene.
// Desktop with a mouse only; anywhere else, and without WebGL, it's the flat Story. Both go in the
// same frame around the same intro, so picking one after load never moves what's already showing.

const CELL = 184;                                         // room for one receipt in the picture of them all
const TEAR = [0.07, 0.75], FLIGHT = 0.14, CLOSE = 0.05;   // first and last to lift off; one flight; seams closing
const TILT = [0.5, 0.25];                                 // the camera's lean, first and last

// glazes, [day, night] (everywhere else has the same: --tl-c-* and --tile-ink in tessel.css): light on dark at night, so the inks turn to porcelain, as in the mark
const GLAZE = {
  housing: ["#0F33DC", "#2348FF"], groceries: ["#0B0C40", "#E6E9F0"], dining: ["#EEF0F4", "#86C3FF"],
  car: ["#9DB0F4", "#B7C5FF"], shopping: ["#A9C9F1", "#A6C8F2"], bills: ["#C5CBD5", "#C2C8D4"],
  gas: ["#97C5D3", "#A2D3E2"], fitness: ["#BBDAC9", "#BDDFCE"], travel: ["#3C5CF0", "#4A69F0"],
};
// what's over the budget line, and the extra on the bill: electric blue (navy or porcelain on the blue tiles)
const OVER = (id) => (id === "travel" ? ["#0B0C40", "#E6E9F0"] : ["#0A2BC4", "#2348FF"]), OVER_LIGHT = (id) => (id === "travel" ? [1, 0] : [1, 1]);
const LIGHT_TEXT = { housing: [1, 1], groceries: [1, 0], travel: [1, 1] };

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
        {data && <StoryProgress />}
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

// Each start gets a canvas of its own: one whose context was let go can't start another, so a
// second run on it (a Fast Refresh, say) used to leave the flat story up. A start that fails, or
// a context the browser takes back, is tried again before the flat story takes over for good.
const TRIES = 3;
function Scene({ root, data, onFail }) {
  const holder = useRef(null);
  useEffect(() => {
    const el = root.current, box = holder.current;
    if (!el || !box) return;
    let gone = false, wait = 0, tries = 0, stop = () => {};
    const again = () => { if (++tries > TRIES) onFail(); else wait = setTimeout(start, 250 * tries); };
    const start = async () => {
      const [lib] = await Promise.all([import("./storyTiles"), document.fonts.ready]).catch(() => []);
      if (gone) return;
      const canvas = document.createElement("canvas"), since = performance.now();
      box.replaceChildren(canvas);
      const end = lib && run(el, canvas, data, lib);
      if (!end) { again(); return; }
      const lost = () => { stop(); if (performance.now() - since > 10000) tries = 0; again(); };
      canvas.addEventListener("webglcontextlost", lost);
      stop = () => { stop = () => {}; canvas.removeEventListener("webglcontextlost", lost); end(); };
    };
    start();
    return () => { gone = true; clearTimeout(wait); stop(); };
  }, [root, data, onFail]);

  return (
    <>
      <div className="o3-canvas" aria-hidden="true" ref={holder} />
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
        <div className="ts-cap"><span><strong className="ts-sum" /> spent in {data.month.label}</span></div>
        <div className="ts-cap"><span><strong>{whole(data.over.total)}</strong> on {inWords(data.over.id)}</span></div>
        <div className="ts-cap"><span><strong>{whole(data.subsTotal)}</strong> on subscriptions</span></div>
      </div>
      <div className="ts-side"><Went {...data} /></div>
      <div className="ts-side"><Over /></div>
      <div className="ts-side"><Subs /></div>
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
        <p className="ts-by o3-by"><strong>{whole(over.total - over.budget)}</strong> over</p>
      </div>
      <div className="o3-layer o3-col">{parts.filter((p) => !p.up).map((p) => p.node)}<p className="o3-line">{whole(over.budget)} budget</p></div>
      <div className="o3-layer o3-up">{parts.filter((p) => p.up).map((p) => p.node)}</div>
      <div className="o3-layer o3-subs">{subs.map((t, i) => (i === rise.i ? null : sub_(t, i)))}</div>
      <div className="o3-layer o3-riser">{sub_(subs[rise.i], rise.i)}<p className="o3-plus">+{money(rise.by)}</p></div>
      <div className="o3-layer o3-phone"><div className="tl-phone"><Screen month={month} total={total} /></div></div>
    </>
  );
}

function run(el, canvas, data, { createScene, Color }) {
  const { pays, spend, total } = data, $ = (s) => el.querySelector(s);
  const stage = $(".ts-stage"), copy = $(".ts-copy"), caps = [...el.querySelectorAll(".ts-cap")], sides = [...el.querySelectorAll(".ts-side")], sum = $(".ts-sum"), nav = $(".ts-progress");
  const layer = $(".o3-labels"), labels = [...el.querySelectorAll(".o3-label")];
  const n = pays.length;
  const scene = createScene(canvas, { tiles: n + spend.length + 3, slips: n, sheet: drawReceipts(data, el), note: { ...NOTE, canvas: drawNote(data, el) }, pitch: PITCH, photos: PHOTO_SHEET, onPhotos: () => wake() });
  if (!scene) return null;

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
    glaze("over", OVER(data.over.id)); glaze("more", OVER(data.subs[data.rise.i].category)); glaze("ink", ["#010028", "#F2F4F8"]);
    labels.forEach((l) => l.classList.toggle("is-light", !!LIGHT_TEXT[l.dataset.cat]?.[now_]));
    $(".o3-col").classList.toggle("is-light", !!LIGHT_TEXT[data.over.id]?.[now_]);
    $(".o3-up").classList.toggle("is-light", !!OVER_LIGHT(data.over.id)[now_]);
    scene.night(night);
  };

  /* the layout, in the stage's pixels (as Story.js) */
  let G = null;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, plan = layStory(data, W, H), { wrap, box } = plan;
    caps.forEach((c) => Object.assign(c.style, { left: `${box.x}px`, top: `${box.y - 78}px`, width: `${box.w}px` }));
    sides.slice(0, 3).forEach((s) => Object.assign(s.style, { left: `${box.x + box.w + 72}px`, top: `${box.y}px`, width: `${wrap - box.w - 72}px`, height: `${box.h}px` }));
    scene.size(W, H, -$(".o3-canvas").offsetTop);
    const css = getComputedStyle(el), len = ["--open", "--over", "--subs", "--phone"].map((v) => parseFloat(css.getPropertyValue(v)));
    const words = besidePhone(box, wrap, chapters.measure(plan));
    Object.assign(sides[3].style, { left: `${words.x}px`, top: 0, width: `${words.w}px`, height: `${H}px` });
    G = { ...plan, len };
  };

  // a payment's piece of its category's tile; e: its seams, open (0) to closed (1)
  const inCell = (i, e) => {
    const L = G.land[i], o = L.out, R = Math.min(7, 0.3 * Math.min(L.w, L.h));
    const corner = (a, b) => (o[a] && o[b] ? Math.min(mix(R, 14, e), L.w / 2, L.h / 2) : R * (1 - e));
    return {
      ...cellAt(L, e), r: [corner(1, 3), corner(0, 3), corner(0, 2), corner(1, 2)], e: o.map((v) => (v ? 1 : 1 - e)),
      tone: tones[pays[i].category].clone().multiplyScalar(1 + (noise(i + 21) - 0.5) * 0.28 * (1 - e)), seed: L.cat * 3.7, home: [L.x + L.w / 2, L.y + L.h / 2],
    };
  };
  const chapters = createChapters({ el, data, scene, depth: DEPTH, round: ROUND, labels, tones, inCell });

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
    const tilt = mix(TILT[0], TILT[1], inOut(ramp(p, 0.04, 0.8))), [lean, turn] = view([tilt, 0], pO, pS, pF, ramp(G.box.x, 40, 120));
    const eye = scene.camera(lean + py * 0.025, turn + px * 0.035);

    for (let i = 0; i < n; i++) {
      const t = ramp(p, tearAt(i), tearAt(i) + FLIGHT), L = land[i], id = pays[i].category, e = inOut(ramp(p, closeAt(id), closeAt(id) + CLOSE));
      if (t > 0.9) spent -= pays[i].amount;
      const under = Math.max(0, i - k), pile = (n - i) * 1.1 * (1 - fan);   // how many are still on top of it; its height in the pile they come in as
      const home = homeAt(i, G, under * fan), cell = inCell(i, e);
      home.y += roll;
      const q = flight(i, t, home, cell, { hinge: G.hinge, lean: tilt, thick: mix(thickOf(L), DEPTH, e) });
      // it goes from paper to glass as it stands edge-on to the camera
      const paper = Math.cos(q.turn) * (eye.z - q.z) > Math.sin(q.turn) * (eye.x - q.x + G.W / 2);
      scene.slip(i, {
        ...q, on: paper && home.y < H * 1.4, z: q.z + pile * (1 - ramp(t, 0, 0.4)), ry: -q.turn, rz: q.spin,
        fill: tall(i) / CELL, shade: 1 - 0.05 * noise(i + 80), lying: 1 - ramp(t, 0, 0.22), lift: 9 * ramp(under, 1, 0) * fan,
      });
      if (!paper && t < 1) flying.push({ ...hides(q, eye, G), past: 40 * ramp(t, 0.8, 1) });     // past: it's sinking into its own place, clear of them
      scene.tile(i, { ...cell, ...q, on: !paper && e < 1, ry: Math.PI - q.turn, rz: -q.spin, bevel: mix(1, Math.min(ROUND, 0.22 * Math.min(L.w, L.h)), ramp(q.d, 4, 14)) });
    }
    spend.forEach((c, k) => {
      const e = ramp(p, closeAt(c.id), closeAt(c.id) + CLOSE), q = full[k];
      scene.tile(n + k, { on: inOut(e) >= 1, x: q.x + q.w / 2, y: q.y + q.h / 2, z: DEPTH / 2, w: q.w, h: q.h, d: DEPTH, bevel: Math.min(ROUND, 0.22 * Math.min(q.w, q.h)), r: [14, 14, 14, 14], e: [1, 1, 1, 1], tone: tones[c.id], seed: k * 3.7, home: [q.x + q.w / 2, q.y + q.h / 2], ...chapters.photo(k, ramp(p, closeAt(c.id) + CLOSE, closeAt(c.id) + CLOSE + 0.05)) });
      const fit = labels[k].dataset.fit, by = /^(icon|name|row)$/.test(fit) ? { x: q.x + q.w / 2, y: q.y + q.h / 2, w: fit === "row" ? q.w / 2 - 12 : 12, h: 12 } : { x: q.x + 56, y: q.y + q.h - 44, w: 50, h: 36 };
      const clear = flying.reduce((v, f) => Math.min(v, between(f, by) + f.past), 99);
      labels[k].style.opacity = (ramp(e, 0.45, 1) * ramp(clear, 0, 30)).toFixed(3);
    });

    scene.lay(layer, chapters.draw(pO, pS, pF, eye));
    sum.textContent = whole(p > 0.97 ? total : Math.min(spent, total));
    showProgress(nav, at, G.len);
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
