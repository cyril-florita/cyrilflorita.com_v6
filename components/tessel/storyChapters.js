import { CATEGORY, money } from "./data";
import { inOut, mix, noise, ramp } from "./ease";
import { photoCell } from "./photos";
import { sourcesOf, subFit } from "./Story";
import { WORDS, fitFor, squarify } from "./squarify";
import { LIFT, ON, SPLIT, between, hides, layOver, laySubs } from "./storyFlight";

// Chapters 2–4 of the 3D story (Opening3D.js), on the same scene and the same tiles as the first:
//   over   the category that went over opens; its payments drop into a column, to scale, under a
//          budget line; the one that crosses it snaps there, and what's above comes away in blue
//   subs   the subscriptions lift out of the tiles they're filed in and spread out; the extra dollars
//          drop in as a sliver, to scale, and that tile rises out of the row
//   phone  the tiles lift off, a phone slides in under them, and they settle into its screen
// Tiles a chapter doesn't need sink into the wall and come back up after it. As in the rest of
// the story, everything is a function of the scroll, so it all runs backwards too: the first two leave
// the way they came, rewound. No tile passes through another (storyFlight.js plans their ways).

const RISE = 30;                                  // the subscription that went up
const PHONE = 52, KEY = 7;                        // the phone's thickness, near the tiles' (a real one's would be 40); a tile's, in its screen
const BREAK = 0.07;
const TOP = 0.7, BACK = 0.82, there = (p) => (p < BACK ? Math.min(p, TOP) : TOP * (1 - ramp(p, BACK, 1)));      // in by TOP; from BACK, out again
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
// a tile's way from its place in the mosaic (a) to its place on the phone (b). It shrinks where it hangs, then
// travels: that opens the gaps the others need, since the phone has an arrangement of its own and paths cross
const late = (i) => 0.1 * noise(i + 31);
function flight(i, p, a, b) {
  const t = p - late(i), g = inOut(ramp(t, 0.06, 0.32)), s = inOut(ramp(t, 0.16, 0.56)), w = mix(a.w, b.w, g), h = mix(a.h, b.h, g);
  return { g, s, q: { x: mix(a.x + a.w / 2, b.x + b.w / 2, s) - w / 2, y: mix(a.y + a.h / 2, b.y + b.h / 2, s) - h / 2, w, h } };
}
// a height for each on the way: the lowest that no tile it passes over already has, the biggest tiles first
function lanes(full, small) {
  const meet = (i, j) => {
    for (let p = 0.02; p < 0.8; p += 0.02) {
      const { q: a } = flight(i, p, full[i], small[i]), { q: b } = flight(j, p, full[j], small[j]);
      if (Math.min(a.x + a.w - b.x, b.x + b.w - a.x, a.y + a.h - b.y, b.y + b.h - a.y) > -18) return true;     // they spin a little, too
    }
    return false;
  };
  return full.reduce((lane, _, i) => { const taken = lane.filter((l, j) => meet(i, j)); let l = 0; while (taken.includes(l)) l++; return [...lane, l]; }, []);
}

export function createChapters({ el, data, scene, depth, round, labels, tones, inCell }) {
  const { pays, spend, over, subs, rise } = data, n = pays.length, $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  const EXTRA = n + spend.length;                 // tiles of our own: the snapped-off piece, the budget line, the sliver
  const iOver = spend.findIndex((c) => c.id === over.id), srcs = sourcesOf(data), filed = new Set(srcs.map((k) => spend[k].id));
  const partAt = over.parts.map((t) => pays.indexOf(t)), subAt = subs.map((t) => pays.indexOf(t));
  const restAt = pays.flatMap((t, i) => (filed.has(t.category) && !subs.includes(t) ? [i] : []));     // what else is in those tiles
  const partLabels = $$(".o3-part").sort((a, b) => a.dataset.i - b.dataset.i), subLabels = $$(".o3-sub").sort((a, b) => a.dataset.i - b.dataset.i);
  const layers = { wall: $(".o3-wall"), col: $(".o3-col"), up: $(".o3-up"), subs: $(".o3-subs"), riser: $(".o3-riser"), phone: $(".o3-phone") };
  const lineLabel = $(".o3-line"), by = $(".o3-by"), plus = $(".o3-plus"), riseNow = $(".o3-riser strong");
  const phone = $(".o3-phone .tl-phone"), slot = $(".o3-phone .tl-phone-mosaic");
  let C = null;

  const fitOf = (k, q, small) => fitFor(q.w - (small ? 0 : 8), q.h, CATEGORY[spend[k].id].short);     // a thick tile's rounded edge leaves less room
  const fit = (l, k, q, small) => {
    const c = CATEGORY[spend[k].id], name = l.querySelector(".tl-tile-name");
    l.dataset.fit = fitOf(k, q, small);
    l.classList.toggle("is-small", !!small);
    box(l, q);
    name.textContent = c.name; if (small ? q.w < 100 : name.scrollWidth > name.clientWidth) name.textContent = c.short;
  };

  const measure = (plan) => {
    const { W, H, box: m, full } = plan, column = layOver(data, plan), { stack, low, high, lineY, colW } = column, subsAt = laySubs(data, plan), { subNew, sliverH } = subsAt;
    partLabels.forEach((l, i) => {
      const q = i < over.k ? stack[i] : i > over.k ? { ...stack[i], y: stack[i].y - SPLIT } : l.dataset.up ? { ...high, y: high.y - SPLIT } : low;
      box(l, q); l.hidden = q.h < 17;
    });
    Object.assign(lineLabel.style, { left: `${m.x}px`, top: `${lineY - 30}px`, width: `${m.w}px` });
    Object.assign(by.style, { left: `${m.x + colW + 76}px`, top: `${Math.min((m.y + lineY) / 2 - SPLIT, lineY - 92)}px` });

    subLabels.forEach((l, i) => { const q = subNew[i]; l.querySelector(".ts-sub-name").style.whiteSpace = q.h > 84 ? "normal" : ""; l.dataset.fit = subFit(q.w, q.h); });
    const big = subNew[rise.i];
    Object.assign(plus.style, { left: `${big.x + 16}px`, top: `${big.y + sliverH + 12}px` });

    /* phone: laid out again for its screen, as the app would */
    const k = Math.min(1, (H - 72) / 700), pw = 340 * k, f = { x: m.x + (m.w - pw) / 2, y: (H - 700 * k) / 2 };
    Object.assign(phone.style, { left: `${f.x}px`, top: `${f.y}px`, transform: `scale(${k})` });
    let sx = 0, sy = 0;
    for (let o = slot; o && o !== phone; o = o.offsetParent) { sx += o.offsetLeft + (o === slot ? 0 : o.clientLeft); sy += o.offsetTop + (o === slot ? 0 : o.clientTop); }
    const s = { x: f.x + sx * k, y: f.y + sy * k, w: slot.offsetWidth * k, h: slot.offsetHeight * k }, g = 5;
    const small = squarify(spend.map((c) => c.total), s.w + g, s.h + g).map((q) => ({ x: s.x + q.x, y: s.y + q.y, w: q.w - g, h: q.h - g }));
    const far = (into) => { const d = full.map((a) => Math.min(...into.map((k) => Math.hypot(a.x + a.w / 2 - full[k].x - full[k].w / 2, a.y + a.h / 2 - full[k].y - full[k].h / 2)))), top = Math.max(...d); return d.map((v) => v / top); };
    C = { ...column, ...subsAt, W, H, m, full, small, lane: lanes(full, small), k, f, fits: full.map((q, k) => fitOf(k, q)), tiny: small.map((q, k) => WORDS[fitOf(k, q, true)] ?? 0), farOver: far([iOver]), farSubs: far(srcs), state: "" };
    return k;                                      // the phone's scale
  };

  // a category's photo, on tiles with room for words
  const photo = (k, show = 1) => { const words = WORDS[C.fits[k]] ?? 0; return { photo: photoCell(spend[k].id), show: words ? show : 0, words: words || 1 }; };
  // a tile lying at q, its foot z off the wall
  const slab = (i, q, o) => {
    const d = o.d ?? depth, r = Math.min(o.r ?? 14, q.w / 2, q.h / 2), e = o.e ?? [1, 1, 1, 1];
    scene.tile(i, {
      on: o.on ?? true, x: q.x + q.w / 2, y: q.y + q.h / 2, z: d / 2 + (o.z ?? 0), rx: o.rx, ry: o.ry, rz: o.rz, w: Math.max(1, q.w), h: Math.max(1, q.h), d, bevel: o.bevel ?? Math.min(round, 0.22 * Math.min(q.w, q.h)),
      r: [e[1] && e[3], e[0] && e[3], e[0] && e[2], e[1] && e[2]].map((v) => (v ? r : 0)), e, tone: o.tone, seed: o.seed ?? 0, home: o.home ?? [q.x + q.w / 2, q.y + q.h / 2], photo: o.photo, show: o.show, words: o.words,
    });
  };
  // a payment out of its category's tile, on its way (at: from storyFlight's hop, or still in its place); r: its corners once it's there
  const fromCell = (i, e, at, { r = 6, sunk = 0, tone, blue } = {}) => {
    const c = inCell(i, e), { t = 0, d = depth, z = 0, w, h } = { ...c, ...at };
    scene.tile(i, {
      ...c, ...at, on: e < 1 && sunk < 1, z: z + d / 2 - (depth + 1) * sunk, d, bevel: Math.min(round, 0.22 * Math.min(w, h), 0.4 * d),
      r: c.r.map((v) => Math.min(mix(v, r, t), w / 2, h / 2)), e: c.e.map((v) => mix(v, 1, t)), tone: tone ? c.tone.lerp(tone, blue) : c.tone,
    });
  };
  // the mosaic, but for what opens: each sinks into the wall in turn, the nearest first
  // (back: the tile that was open in the chapter before, whose photo comes back up)
  const sink = (s, but, far, back = -1, shown = 1) => spend.forEach((c, k) => {
    if (but.includes(k)) return;
    const d = inOut(ramp(s, 0.45 * far[k], 0.45 * far[k] + 0.55)), q = C.full[k];
    slab(n + k, q, { on: d < 1, z: -(depth + 1) * d, tone: tones[c.id], seed: k * 3.7, ...photo(k, k === back ? shown : 1) });
    fade(labels[k], 1 - ramp(d, 0, 0.12));
  });
  const show = (layer, on) => { layers[layer].style.visibility = on ? "visible" : "hidden"; };

  const drawOver = (at, eye) => {
    const p = there(at), e = 1 - ramp(p, 0.05, 0.13);
    sink(ramp(p, 0.01, 0.24), [iOver], C.farOver);
    slab(n + iOver, C.full[iOver], { on: e >= 1, tone: tones[over.id], seed: iOver * 3.7, ...photo(iOver, 1 - ramp(at, 0, 0.05)) });   // gone before it opens
    fade(labels[iOver], ramp(e, 0.6, 1));

    const { down, pose, side, thin } = C.over, landed = down[over.k], B = ramp(p, landed, landed + BREAK);
    const b = inOut(B), jolt = 0.1 * Math.sin(Math.PI * B), blue = tones.over, flies = over.parts.map((_, j) => pose(j, p, b, e));
    // words are out while something passes over them
    const air = flies.filter((f) => f.t < 1 && f.z > depth).map((f) => hides({ ...f, z: f.z + f.d / 2, spin: -f.rz }, eye, C)), seen = (q) => air.reduce((v, f) => Math.min(v, ramp(between(f, q), -8, 4)), 1);
    over.parts.forEach((t, j) => {
      const i = partAt[j], q = C.stack[j], fly = flies[j];
      fade(partLabels[j], Math.min(ramp(p, down[j] - 0.02, down[j] + 0.03), j === over.k ? ramp(B, 0.6, 1) : 1, seen({ x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w / 2, h: Math.min(q.h / 2, 8) })));
      if (side(j) > 0) fromCell(i, e, fly, { tone: blue, blue: Math.min(ramp(fly.t, 0.45, 0.95), b) });
      else if (side(j) < 0 || B <= 0) fromCell(i, e, fly);
      else {
        // it comes down on the line and snaps over it: a clean break, square on the broken side, and each piece drops
        const c = inCell(i, 0), fall = B * B, d = mix(thin, depth, fall), tip = (h) => jolt * Math.min(1, 60 / h), same = { seed: c.seed, r: 6, d, bevel: Math.min(round, 0.22 * q.h, 0.4 * d) };
        slab(i, C.low, { ...same, z: mix(depth + ON, 0, fall), rx: tip(C.low.h), tone: c.tone, e: [1, 1, 1, 0], home: [c.home[0], c.home[1] + (C.low.y + C.low.h / 2 - q.y - q.h / 2)] });
        slab(EXTRA, { ...C.high, y: C.high.y - SPLIT * b }, { ...same, z: mix(depth + ON, LIFT, fall), rx: -tip(C.high.h), tone: c.tone.clone().lerp(blue, b), e: [1, 1, 0, 1], home: [c.home[0], c.home[1] + (C.high.y + C.high.h / 2 - q.y - q.h / 2)] });
      }
    });
    if (B <= 0 || side(over.k)) scene.tile(EXTRA, { on: false });
    // the budget: a line strung across under them, just over where they land
    const line = inOut(ramp(p, 0.21, 0.33));
    slab(EXTRA + 1, { x: C.m.x - 14, y: C.lineY - 2, w: (C.m.w + 14) * line, h: 4 }, { on: line > 0.002, z: depth + 1, d: 4, r: 2, bevel: 1.5, tone: tones.ink });
    fade(lineLabel, Math.min(ramp(line, 0.8, 1), seen({ x: C.m.x + C.m.w - 40, y: C.lineY - 20, w: 40, h: 8 })));
    const end = Math.max(down[down.length - 1], landed + BREAK);
    fade(by, ramp(p, end, Math.min(end + 0.06, TOP)));
    scene.lay(layers.wall, 0); scene.lay(layers.col, depth); scene.lay(layers.up, depth + LIFT * b);
  };

  const drawSubs = (at) => {
    const p = there(at), e = 1 - ramp(p, 0.05, 0.12);
    sink(ramp(p, 0.01, 0.24), srcs, C.farSubs, iOver, ramp(at, 0, 0.05));
    for (const k of srcs) {
      slab(n + k, C.full[k], { on: e >= 1, tone: tones[spend[k].id], seed: k * 3.7, ...photo(k, 1 - ramp(at, 0, 0.05)) });
      fade(labels[k], ramp(e, 0.6, 1));
    }
    const sunk = inOut(ramp(p, 0.08, 0.24));      // the power bill and the yoga classes stay behind, and sink where they are
    for (const i of restAt) fromCell(i, e, {}, { sunk });

    const g = inOut(ramp(p, 0.46, 0.6)), high = RISE * inOut(ramp(p, 0.56, 0.68)), words = ramp(p, 0.36, 0.42);
    subs.forEach((t, i) => {
      let q = mixR(C.subOld[i], C.subNew[i], g);
      box(subLabels[i], q);
      if (i === rise.i) { const cut = (C.sliverH + 3) * g; q = { ...q, y: q.y + cut, h: q.h - cut }; }
      fromCell(subAt[i], e, C.subs.pose(i, p, q, depth + (i === rise.i ? high : 0), e), { r: 14 });
      fade(subLabels[i], words);
    });
    // the extra, to scale: it comes in over the top edge (low, so its shadow stays off the words)
    // and drops into the room the others make for it
    const drop = ramp(p, 0.4, 0.6), away = 1 - inOut(drop), q = C.subNew[rise.i];
    slab(EXTRA + 2, { x: q.x, y: q.y - (q.y + 90) * away, w: q.w, h: C.sliverH }, { on: drop > 0.01, z: 120 * Math.sin(Math.PI * Math.min(1, away * 1.4) / 2), d: depth + high, r: 8, rx: 0.5 * away, rz: -0.2 * away, tone: tones.more, bevel: Math.min(round, 0.22 * C.sliverH) });
    riseNow.textContent = money(mix(rise.from, rise.to, g));
    fade(plus, ramp(p, 0.6, 0.66));
    scene.lay(layers.subs, depth); scene.lay(layers.riser, depth + high);
  };

  const drawPhone = (p) => {
    const { f, k, H } = C, top = PHONE * k, slide = inOut(ramp(p, 0.1, 0.5)), y = (H + 160) * (1 - slide);
    scene.phone(p > 0.08, { x: f.x + 170 * k, y: f.y + 350 * k + y, k, d: top });
    const small = p > 0.45;
    spend.forEach((c, i) => {
      const { q, g, s } = flight(i, p, C.full[i], C.small[i]), t = p - late(i), a = inOut(ramp(t, 0.02, 0.24)), air = a * (1 - inOut(ramp(t, 0.46, 0.7)));
      const tip = air * Math.min(1, 150 / Math.max(q.w, q.h));          // a big one tips less, or its corner dips into the next
      slab(n + i, q, {
        z: top * inOut(ramp(p, 0.1, 0.3)) + 1.5 * s + (60 + 68 * C.lane[i]) * air, d: mix(depth, KEY, g), r: mix(14, 9 * k, g), bevel: Math.min(mix(round, 2.2, g), 0.22 * Math.min(q.w, q.h)),
        rx: 0.22 * tip * (noise(i + 9) - 0.5), ry: 0.28 * tip * (noise(i + 11) - 0.5), rz: 0.2 * tip * (noise(i + 13) - 0.5), tone: tones[c.id], seed: i * 3.7, home: [C.full[i].x + C.full[i].w / 2, C.full[i].y + C.full[i].h / 2],
        ...photo(i, (srcs.includes(i) ? ramp(p, 0, 0.05) : 1) * mix(1, C.tiny[i] ? 0.8 : 0, g)), words: mix(1, Math.min(0.62, C.tiny[i] || 1), g),
      });
      fade(labels[i], small ? ramp(p, 0.78, 0.86) : 1 - ramp(a, 0, 0.1));
    });
    fade(phone, ramp(p, 0.56, 0.72));
    scene.lay(layers.phone, top + 1.5);
    return small ? top + 1.5 + KEY : depth;
  };

  return {
    measure, photo,
    // chapters' positions (0–1 each); returns how far off the wall the mosaic's names lie
    draw(pO, pS, pF, eye) {
      const at = pF > 0 ? "phone" : pS > 0 ? "subs" : pO > 0 ? "over" : "open", small = pF > 0.45, state = `${at}${small}`;
      if (C.state !== state) {                    // on the way into a chapter, put the others' things away
        C.state = state;
        for (const l of ["wall", "col", "up"]) show(l, at === "over");
        for (const l of ["subs", "riser"]) show(l, at === "subs");
        show("phone", at === "phone");
        for (const i of [EXTRA, EXTRA + 1, EXTRA + 2]) scene.tile(i, { on: false });
        for (const i of partAt.concat(subAt, restAt)) scene.tile(i, { on: false });
        if (at !== "phone") scene.phone(false);
        labels.forEach((l, k) => fit(l, k, small ? C.small[k] : C.full[k], small));
      }
      if (at === "over") drawOver(pO, eye);
      else if (at === "subs") drawSubs(pS);
      else if (at === "phone") return drawPhone(pF);
      return depth;
    },
  };
}
export const hitIsUp = ({ over }) => { const a = -over.parts[over.k].amount; return over.before + a - over.budget > a / 2; };   // the bigger piece keeps the name
