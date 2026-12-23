import { CATEGORY, money } from "./data";
import { inOut, mix, noise, ramp } from "./Story";
import { squarify } from "./squarify";

// Chapters 2–4 of the 3D story (Opening3D.js), on the same scene and the same tiles as the first:
//   over   the category that went over opens; its payments drop into a column, to scale, under a
//          budget line; the one that crosses it snaps there, and what's above comes away in blue
//   subs   the subscriptions spread out; the extra dollars drop in as a sliver, to scale, and
//          that tile rises out of the row
//   phone  the tiles lift off, a phone slides in under them, and they settle into its screen
// Tiles a chapter doesn't need sink into the wall and come back up after it. As in the rest of
// the story, everything is a function of the scroll, so it all runs backwards too.

const LIFT = 17, SPLIT = 9;                       // what's over the line: how far off the wall, and up
const RISE = 30;                                  // the subscription that went up
const PHONE = 26, KEY = 7;                        // the phone's thickness; a tile's, in its screen
const BREAK = 0.07;
const flyAt = (i, n) => 0.14 + (0.28 * i) / n, FLY = 0.17;
const mixR = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const box = (node, q) => Object.assign(node.style, { left: `${q.x.toFixed(1)}px`, top: `${q.y.toFixed(1)}px`, width: `${Math.max(0, q.w).toFixed(1)}px`, height: `${Math.max(0, q.h).toFixed(1)}px` });
const fade = (node, o) => { node.style.opacity = o.toFixed(3); };

// The camera, [lean, turn], at the end of each chapter's way in. Turned left, it brings the left
// edge closer, so on screens without a side margin (room: 0–1) it turns right instead.
const VIEW = { over: [0.44, 0.2], subs: [0.42, -0.13], tight: [0.3, 0.09], phone: [0.36, 0.26] };
export function view(from, pO, pS, pF, room) {
  let v = from;
  for (const [to, t] of [[VIEW.over, ramp(pO, 0.02, 0.4)], [VIEW.subs.map((v, i) => mix(VIEW.tight[i], v, room)), ramp(pS, 0, 0.36)], [VIEW.phone, ramp(pF, 0.06, 0.7)]]) { const e = inOut(t); v = [mix(v[0], to[0], e), mix(v[1], to[1], e)]; }
  return v;
}
// the middle of a two-sided chapter: 0 before, 1 while it's open, 0 after
const during = (p, a, b, c, d) => Math.min(ramp(p, a, b), 1 - ramp(p, c, d));

export function createChapters({ el, data, scene, depth, labels, tones, inCell }) {
  const { pays, spend, over, subs, rise } = data, n = pays.length, $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  const EXTRA = n + spend.length;                 // tiles of our own: the snapped-off piece, the budget line, the sliver
  const iOver = spend.findIndex((c) => c.id === over.id), iSubs = spend.findIndex((c) => c.id === "subscriptions");
  const partAt = over.parts.map((t) => pays.indexOf(t)), subAt = subs.map((t) => pays.indexOf(t));
  const partLabels = $$(".o3-part").sort((a, b) => a.dataset.i - b.dataset.i), subLabels = $$(".o3-sub").sort((a, b) => a.dataset.i - b.dataset.i);
  const layers = { wall: $(".o3-wall"), col: $(".o3-col"), up: $(".o3-up"), subs: $(".o3-subs"), riser: $(".o3-riser"), phone: $(".o3-phone") };
  const lineLabel = $(".o3-line"), by = $(".o3-by"), plus = $(".o3-plus"), riseNow = $(".o3-riser strong");
  const phone = $(".o3-phone .tl-phone"), slot = $(".o3-phone .tl-phone-mosaic");
  let C = null;

  const fit = (l, k, q, small) => {
    const c = CATEGORY[spend[k].id], name = l.querySelector(".tl-tile-name");
    l.dataset.fit = q.w < 18 || q.h < 18 ? "none" : q.w > 110 && q.h > 112 ? "full" : q.w > 70 && q.h > 58 ? "mid" : "icon";
    l.classList.toggle("is-small", !!small);
    box(l, q);
    name.textContent = c.name; if (small ? q.w < 100 : name.scrollWidth > name.clientWidth) name.textContent = c.short;
  };

  const measure = ({ W, H, box: m, full, wrap }) => {
    /* over: a column in date order from the bottom, to scale with the budget line */
    const colW = m.w * 0.66, px = m.h / over.total, lineY = m.y + m.h - over.budget * px;
    let y = m.y + m.h;
    const stack = over.parts.map((t) => { const h = -t.amount * px; y -= h; return { x: m.x, y: y + 1.5, w: colW, h: h - 3 }; });
    const hit = stack[over.k], low = { ...hit, y: lineY + 1, h: hit.y + hit.h - lineY - 1 }, high = { ...hit, h: lineY - 1 - hit.y };
    partLabels.forEach((l, i) => {
      const q = i < over.k ? stack[i] : i > over.k ? { ...stack[i], y: stack[i].y - SPLIT } : l.dataset.up ? { ...high, y: high.y - SPLIT } : low;
      box(l, q); l.hidden = q.h < 17;
    });
    Object.assign(lineLabel.style, { left: `${m.x}px`, top: `${lineY - 40}px`, width: `${m.w}px` });
    Object.assign(by.style, { left: `${m.x + colW + 46}px`, top: `${Math.min((m.y + lineY) / 2 - SPLIT, lineY - 92)}px` });

    /* subs: they fill the box, at the old price and at the new one */
    const lay = (v) => squarify(v, m.w + 10, m.h + 10).map((q) => ({ x: m.x + q.x, y: m.y + q.y, w: q.w - 10, h: q.h - 10 }));
    const subNew = lay(subs.map((t) => -t.amount)), subOld = lay(subs.map((t, i) => (i === rise.i ? rise.from : -t.amount)));
    subLabels.forEach((l, i) => { const q = subNew[i]; l.dataset.fit = q.w > 128 && q.h > 64 ? "full" : q.w > 78 && q.h > 46 ? "mid" : "none"; });
    const big = subNew[rise.i], sliverH = (big.h * rise.by) / rise.to;
    Object.assign(plus.style, { left: `${big.x + 16}px`, top: `${big.y + sliverH + 12}px` });

    /* phone: the same arrangement, folded into its screen */
    const k = Math.min(1, (H - 72) / 700), pw = 340 * k, f = { x: m.x + (m.w - pw) / 2, y: (H - 700 * k) / 2 };
    Object.assign(phone.style, { left: `${f.x}px`, top: `${f.y}px`, transform: `scale(${k})` });
    let sx = 0, sy = 0;
    for (let o = slot; o && o !== phone; o = o.offsetParent) { sx += o.offsetLeft + (o === slot ? 0 : o.clientLeft); sy += o.offsetTop + (o === slot ? 0 : o.clientTop); }
    const s = { x: f.x + sx * k, y: f.y + sy * k, w: slot.offsetWidth * k, h: slot.offsetHeight * k }, g = 5;
    const small = full.map((q) => ({ x: s.x + ((q.x - m.x) / (m.w + 10)) * (s.w + g), y: s.y + ((q.y - m.y) / (m.h + 10)) * (s.h + g), w: ((q.w + 10) / (m.w + 10)) * (s.w + g) - g, h: ((q.h + 10) / (m.h + 10)) * (s.h + g) - g }));
    const far = (into) => { const q = full[into], d = full.map((a) => Math.hypot(a.x + a.w / 2 - q.x - q.w / 2, a.y + a.h / 2 - q.y - q.h / 2)), top = Math.max(...d); return d.map((v) => v / top); };
    C = { W, H, m, full, wrap, stack, low, high, lineY, colW, subOld, subNew, sliverH, small, k, f, farOver: far(iOver), farSubs: far(iSubs), state: "" };
  };

  // a glazed tile lying at q, its foot z off the wall
  const slab = (i, q, o) => {
    const d = o.d ?? depth, r = Math.min(o.r ?? 14, q.w / 2, q.h / 2), e = o.e ?? [1, 1, 1, 1];
    scene.tile(i, {
      on: o.on ?? true, x: q.x + q.w / 2, y: q.y + q.h / 2, z: d / 2 + (o.z ?? 0), rx: o.rx, ry: o.ry, rz: o.rz, w: Math.max(1, q.w), h: Math.max(1, q.h), d, bevel: o.bevel ?? Math.min(4, 0.22 * q.h),
      r: [e[1] && e[3], e[0] && e[3], e[0] && e[2], e[1] && e[2]].map((v) => (v ? r : 0)), e, tone: o.tone, seed: o.seed ?? 0, home: o.home ?? [q.x + q.w / 2, q.y + q.h / 2],
    });
  };
  // a payment on its way from its place in the category's tile (t = 0) to q (t = 1)
  const fromCell = (i, q, t, e, o = {}) => {
    const c = inCell(i, e), a = { x: c.x0, y: c.y0, w: c.x1 - c.x0, h: c.y1 - c.y0 }, at = mixR(a, q, inOut(t)), air = Math.sin(Math.PI * t), dir = noise(i + 5) > 0.5 ? 1 : -1;
    const to = o.r ?? 6;
    scene.tile(i, {
      on: e < 1, x: at.x + at.w / 2, y: at.y + at.h / 2, z: (o.d ?? depth) / 2 + (110 + 70 * noise(i + 3)) * air + (o.z ?? 0),
      rx: 0.35 * air * (noise(i + 9) - 0.3), ry: 0.4 * air * (noise(i + 11) - 0.5), rz: (0.08 + 0.16 * noise(i)) * air * dir,
      w: at.w, h: at.h, d: o.d ?? depth, bevel: Math.min(4, 0.22 * Math.min(at.w, at.h)), r: c.r.map((v) => Math.min(mix(v, to, t), at.w / 2, at.h / 2)), e: c.e.map((v) => mix(v, 1, t)),
      tone: o.tone ? c.tone.lerp(o.tone, o.blue) : c.tone, seed: c.seed, home: c.home,
    });
  };
  // the mosaic, but for one: each sinks into the wall in turn, the nearest first
  const sink = (s, but, far) => spend.forEach((c, k) => {
    if (k === but) return;
    const d = inOut(ramp(s, 0.45 * far[k], 0.45 * far[k] + 0.55)), q = C.full[k];
    slab(n + k, q, { on: d < 1, z: -(depth + 1) * d, tone: tones[c.id], seed: k * 3.7 });
    fade(labels[k], 1 - ramp(d, 0, 0.12));
  });
  const show = (layer, on) => { layers[layer].style.visibility = on ? "visible" : "hidden"; };

  const drawOver = (p) => {
    const N = over.parts.length, back = ramp(p, 0.85, 0.97), e = 1 - during(p, 0.05, 0.13, 0.96, 1);
    sink(during(p, 0.01, 0.24, 0.86, 1), iOver, C.farOver);
    slab(n + iOver, C.full[iOver], { on: e >= 1, tone: tones[over.id], seed: iOver * 3.7 });
    fade(labels[iOver], ramp(e, 0.6, 1));

    const landed = flyAt(over.k, N) + FLY, B = during(p, landed - 0.01, landed + BREAK, 0.83, 0.87);
    const b = inOut(B), jolt = Math.sin(Math.PI * B), up = LIFT * b + 14 * jolt, blue = tones.over;
    over.parts.forEach((t, j) => {
      const fly = ramp(p, flyAt(j, N), flyAt(j, N) + FLY) * (1 - back), i = partAt[j], q = C.stack[j];
      const label = partLabels[j], shown = ramp(p, flyAt(j, N) + FLY - 0.02, flyAt(j, N) + FLY + 0.03) * (1 - ramp(p, 0.83, 0.86));
      fade(label, j === over.k ? Math.min(shown, ramp(B, 0.6, 1)) : shown);
      if (j < over.k) fromCell(i, q, fly, e);
      else if (j > over.k) fromCell(i, { ...q, y: q.y - SPLIT * b }, fly, e, { z: up * inOut(fly), tone: blue, blue: Math.min(ramp(fly, 0.45, 0.95), b) });
      else if (B <= 0) fromCell(i, q, fly, e);
      else {
        // it snaps at the line: a clean break, square on the broken side
        const c = inCell(i, 0), same = { seed: c.seed, r: 6, bevel: Math.min(4, 0.22 * q.h) };
        slab(i, C.low, { ...same, tone: c.tone, e: [1, 1, 1, 0], home: [c.home[0], c.home[1] + (C.low.y + C.low.h / 2 - q.y - q.h / 2)] });
        slab(EXTRA, { ...C.high, y: C.high.y - SPLIT * b }, { ...same, z: up, tone: c.tone.clone().lerp(blue, b), e: [1, 1, 0, 1], rz: 0.05 * jolt, rx: 0.16 * jolt, home: [c.home[0], c.home[1] + (C.high.y + C.high.h / 2 - q.y - q.h / 2)] });
      }
    });
    if (B <= 0) scene.tile(EXTRA, { on: false });
    // the budget: a line strung across, just over the tiles
    const line = inOut(during(p, 0.1, 0.24, 0.83, 0.9));
    slab(EXTRA + 1, { x: C.m.x - 14, y: C.lineY - 2, w: (C.m.w + 14) * line, h: 4 }, { on: line > 0.002, z: depth + 1, d: 4, r: 2, bevel: 1.5, tone: tones.ink });
    fade(lineLabel, ramp(line, 0.8, 1));
    const end = flyAt(N - 1, N) + FLY;
    fade(by, during(p, Math.max(end, landed + BREAK), Math.max(end, landed + BREAK) + 0.06, 0.82, 0.86));
    scene.lay(layers.wall, 0); scene.lay(layers.col, depth); scene.lay(layers.up, depth + up);
  };

  const drawSubs = (p) => {
    const N = subs.length, e = 1 - during(p, 0.05, 0.12, 0.96, 1), back = ramp(p, 0.85, 0.97);
    sink(during(p, 0.01, 0.24, 0.86, 1), iSubs, C.farSubs);
    slab(n + iSubs, C.full[iSubs], { on: e >= 1, tone: tones.subscriptions, seed: iSubs * 3.7 });
    fade(labels[iSubs], ramp(e, 0.6, 1));

    const out = 1 - ramp(p, 0.83, 0.9), g = inOut(ramp(p, 0.46, 0.6)) * inOut(out), high = RISE * inOut(ramp(p, 0.56, 0.68)) * inOut(out);
    const words = during(p, 0.36, 0.42, 0.82, 0.86);
    subs.forEach((t, i) => {
      const fly = ramp(p, 0.1 + (0.1 * i) / N, 0.3 + (0.1 * i) / N) * (1 - back);
      let q = mixR(C.subOld[i], C.subNew[i], g);
      box(subLabels[i], q);
      if (i === rise.i) { const cut = (C.sliverH + 3) * g; q = { ...q, y: q.y + cut, h: q.h - cut }; }
      fromCell(subAt[i], q, fly, e, i === rise.i ? { r: 14, d: depth + high } : { r: 14 });
      fade(subLabels[i], words);
    });
    // the extra, to scale: it comes in over the top edge (low, so its shadow stays off the words)
    // and drops into the room the others make for it
    const drop = during(p, 0.4, 0.6, 0.83, 0.92), away = 1 - inOut(drop), q = C.subNew[rise.i];
    slab(EXTRA + 2, { x: q.x, y: q.y - (q.y + 90) * away, w: q.w, h: C.sliverH }, { on: drop > 0.01, z: 120 * Math.sin(Math.PI * Math.min(1, away * 1.4) / 2), d: depth + high, r: 8, rx: 0.5 * away, rz: -0.2 * away, tone: tones.more, bevel: Math.min(4, 0.22 * C.sliverH) });
    riseNow.textContent = money(mix(rise.from, rise.to, g));
    fade(plus, during(p, 0.6, 0.66, 0.82, 0.86));
    scene.lay(layers.subs, depth); scene.lay(layers.riser, depth + high);
  };

  const drawPhone = (p) => {
    const { f, k, H } = C, top = PHONE * k, slide = inOut(ramp(p, 0.1, 0.5)), y = (H + 160) * (1 - slide);
    scene.phone(p > 0.08, { x: f.x + 170 * k, y: f.y + 350 * k + y, k, d: top });
    const small = p > 0.45;
    spend.forEach((c, i) => {
      const late = 0.1 * noise(i + 31), a = inOut(ramp(p, 0.02 + late, 0.24 + late)), s = inOut(ramp(p, 0.14 + late, 0.56 + late)), down = inOut(ramp(p, 0.46 + late, 0.7 + late));
      const q = mixR(C.full[i], C.small[i], s), air = a * (1 - down), d = mix(depth, KEY, s);
      slab(n + i, q, { z: top * inOut(ramp(p, 0.1, 0.3)) + 1.5 * s + (70 + (90 + 90 * noise(i + 3)) * (1 - ramp(c.share, 0.05, 0.4))) * air, d, r: mix(14, 9 * k, s), bevel: Math.min(mix(4, 2.2, s), 0.22 * q.h), rx: 0.3 * air * (noise(i + 9) - 0.5), ry: 0.36 * air * (noise(i + 11) - 0.5), rz: 0.2 * air * (noise(i + 13) - 0.5), tone: tones[c.id], seed: i * 3.7, home: [C.full[i].x + C.full[i].w / 2, C.full[i].y + C.full[i].h / 2] });
      fade(labels[i], small ? ramp(p, 0.78, 0.86) : 1 - ramp(a, 0, 0.1));
    });
    fade(phone, ramp(p, 0.56, 0.72));
    scene.lay(layers.phone, top + 1.5);
    return small ? top + 1.5 + KEY : depth;
  };

  return {
    measure,
    // chapters' positions (0–1 each); returns how far off the wall the mosaic's names lie
    draw(pO, pS, pF) {
      const at = pF > 0 ? "phone" : pS > 0 ? "subs" : pO > 0 ? "over" : "open", small = pF > 0.45, state = `${at}${small}`;
      if (C.state !== state) {                    // on the way into a chapter, put the others' things away
        C.state = state;
        for (const l of ["wall", "col", "up"]) show(l, at === "over");
        for (const l of ["subs", "riser"]) show(l, at === "subs");
        show("phone", at === "phone");
        for (const i of [EXTRA, EXTRA + 1, EXTRA + 2]) scene.tile(i, { on: false });
        for (const i of partAt.concat(subAt)) scene.tile(i, { on: false });
        if (at !== "phone") scene.phone(false);
        labels.forEach((l, k) => fit(l, k, small ? C.small[k] : C.full[k], small));
      }
      if (at === "over") drawOver(pO);
      else if (at === "subs") drawSubs(pS);
      else if (at === "phone") return drawPhone(pF);
      return depth;
    },
  };
}
export const hitIsUp = ({ over }) => { const a = -over.parts[over.k].amount; return over.before + a - over.budget > a / 2; };   // the bigger piece keeps the name
