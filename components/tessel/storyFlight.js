import { mix, noise, ramp, smooth } from "./ease";
import { squarify } from "./squarify";

// How the 3D story's receipts (Opening3D.js) get from their stack to the mosaic: where both lie, and
// one receipt's way across. Nothing here draws, so a test can hold it to its one rule: nothing in the
// air ever passes through anything else.
//
// They turn over like the pages of a book, about one line beside the stack. No two are ever at the
// same angle, so they can't meet, whatever each does within its own plane: slide out to a far tile,
// shrink to its size, spin a little. Each is straight over its place, at its size, before it
// sinks between the tiles that have landed.

export const SW = 340, PITCH = 38;                        // a receipt's width; how much of each shows
export const tall = (i) => 150 + Math.round(noise(i + 41) * 30);
export const NOTE = { w: SW + 60, h: 86 }, FOOT = NOTE.h + 20 + tall(0);   // the stack's title, on the wall over it; the foot of the receipt on top
export const GAP = 10, SEAM = 3;                          // between categories; between payments
// a tile's thickness, and how far its edge is rounded: in proportion to the mosaic, as thick and as
// round as the tiles in the brand film are to the mark (H and BEV in scripts/tessel/brand_film.py)
export const DEPTH = 56, ROUND = 8;

// where things lie on a stage W x H, in its pixels: the mosaic (box), each category's tile (full), each
// payment's piece of one (land), the stack's corner (r), and the line they turn about (hinge)
export function layStory({ pays, spend }, W, H) {
  const wrap = Math.min(1200, W - 64), left = (W - wrap) / 2, right = left + wrap;
  const box = { x: left, y: 104, w: wrap * 0.57, h: Math.min(H - 104 - 56, 620) };
  const full = squarify(spend.map((c) => c.total), box.w + GAP, box.h + GAP).map((q) => ({ x: box.x + q.x, y: box.y + q.y, w: q.w - GAP, h: q.h - GAP }));
  const land = Array(pays.length).fill(null);
  spend.forEach((c, k) => {
    const q = full[k], mine = pays.map((t, i) => ({ v: -t.amount, at: i })).filter((_, i) => pays[i].category === c.id).sort((a, b) => b.v - a.v);
    squarify(mine.map((t) => t.v), q.w, q.h).forEach((s, j) => {
      const eps = 0.5, out = [s.x < eps, s.x + s.w > q.w - eps, s.y + s.h > q.h - eps, s.y < eps];   // left, right, bottom, top: on the tile's outside
      land[mine[j].at] = { x: q.x + s.x, y: q.y + s.y, w: s.w, h: s.h, out, cat: k };
    });
  });
  const r = { x: Math.max(right - SW - 32, Math.min(box.x + box.w + 56, right - SW)), y: 50 };
  return { W, H, wrap, box, full, land, r, hinge: r.x - 16 };
}
// a payment's place, the seams round it open (e = 0) to closed (1)
export function cellAt({ x, y, w, h, out: o }, e) {
  const g = (SEAM * (1 - e)) / 2, x0 = x + (o[0] ? 0 : g), x1 = x + w - (o[1] ? 0 : g), y0 = y + (o[3] ? 0 : g), y1 = y + h - (o[2] ? 0 : g);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
// where receipt i lies in the stack, with `under` of them still on it
export const homeAt = (i, { r }, under = 0) => ({ x: r.x + SW / 2 + (noise(i + 60) - 0.5) * 14, y: r.y + FOOT + under * PITCH - tall(i) / 2, w: SW, h: tall(i), spin: (noise(i + 70) - 0.5) * 0.045 });
export const thickOf = ({ w, h }) => Math.min(DEPTH, 12 + 0.6 * Math.min(w, h));       // a small payment is a thinner tile until its category closes up

const UP = 0.4, OVER = 0.8;                               // of a flight: it stands on edge; it's over, and only has to sink
const HIGH = 140, CLEAR = 72, FALL = 200;                 // how far off the wall the hinge is as a page stands; as it lies over the tiles; how fast it's sinking then
const NEAR = 44, MID = [120, 100];                        // how close to the hinge it comes; what its size is drawn toward halfway
const way = (a, ma, b, mb, u) => ((2 * u - 3) * u * u + 1) * a + ((u - 2) * u + 1) * u * ma + (3 - 2 * u) * u * u * b + (u - 1) * u * u * mb;   // from a to b, leaving and arriving at those speeds
const via = (a, c, b, s) => (1 - s) ** 2 * a + 2 * s * (1 - s) * c + s * s * b;

// Receipt i, t (0-1) of the way from its place on the stack (a) to its place in the mosaic (b), both
// { x, y, w, h } by their middles, `thick` once there. lean: the camera's, which would carry what comes
// off the wall up out of the picture, so it comes down the page as it rises.
// Returns its middle, size, and thickness; turn (0: face up; PI: over), and spin, in its own plane
export function flight(i, t, a, b, { hinge, lean = 0, thick = DEPTH }) {
  const turn = Math.PI * smooth(ramp(t, 0, OVER)), up = Math.sin(turn), over = Math.max(0, -Math.cos(turn)) ** 3, s = smooth(ramp(t, 0.12, OVER));
  const w = via(a.w, MID[0], b.w, s), h = via(a.h, MID[1], b.h, s);
  const spin = a.spin * (1 - s) + (0.04 + 0.1 * noise(i)) * (noise(i + 5) > 0.5 ? 1 : -1) * up * up;
  const reach = (q, at) => (q.w * Math.cos(at) + q.h * Math.abs(Math.sin(at))) / 2;
  const near = mix(a.x - hinge - reach(a, a.spin), NEAR, smooth(ramp(t, 0, UP))) + (hinge - b.x - b.w / 2 - NEAR) * over;
  const far = near + reach({ w, h }, spin);
  const rise = t < UP ? HIGH * smooth(t / UP) : t < OVER ? way(HIGH, 0, CLEAR, -FALL * (OVER - UP), (t - UP) / (OVER - UP)) : way(CLEAR, -FALL * (1 - OVER), thick / 2, 0, (t - OVER) / (1 - OVER));
  return {
    x: hinge + far * Math.cos(turn), y: mix(a.y, b.y, smooth(ramp(t, 0.05, OVER))) + 0.7 * Math.tan(lean) * (far + 120) * up, z: rise + far * up,
    w, h, d: t < OVER ? mix(4, 14, ramp(t, UP, OVER)) : mix(14, thick, smooth((t - OVER) / (1 - OVER))), turn, spin,
    bend: 34 * Math.sin(Math.PI * ramp(t, 0, 0.37)),      // its free edge leads, until it's nearly upright
  };
}

/* ---- the chapters after it */

export const LIFT = 17, SPLIT = 9, ON = 5.5;              // what's over the budget line: how far off the wall, and up; the line's own height, over the tiles
const mid = (q) => ({ x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h });

// These tiles cross each other's ways, so they go in order. They all lift, thinned to sheets, into a
// staircase, the first to land lowest; then one by one each slides across to its place and drops,
// thick again, and the rest come down a step. Each is under the next one all the way, so they can't
// meet, wherever they cross. n of them, from `from`, down between `first` and `to` of the chapter
const LOW = 86, RISES = 0.07, GOES = 0.13;                // the lowest step (over what's landed); how long the lift takes, and the way across and down
const stairs = (n, from, first, to) => {
  const step = Math.min(42, 200 / Math.max(1, n - 1));
  return { from, step, thin: Math.min(14, step * 0.5), down: Array.from({ length: n }, (_, j) => first + ((to - first) * j) / Math.max(1, n - 1)) };
};
// Number j of them at p of the chapter; i: which payment; a, b: from and to; end: how far off the wall
// its foot ends up; thick: and how thick. Returns its middle, size, and lean, its foot (z), and t: how far it's gone
export function hop({ from, step, thin, down }, j, i, p, a, b, end = 0, thick = DEPTH) {
  const up = smooth(ramp(p, from, from + RISES)), t = ramp(p, down[j] - GOES, down[j]), s = smooth(ramp(t, 0, 0.7)), drop = smooth(ramp(t, 0.66, 1));
  const gone = down.length > 1 ? Math.max(0, (p - down[0]) / (down[1] - down[0])) : 0, high = LOW + step * Math.max(0, j - gone), z = up * mix(high, end, drop);
  const w = mix(a.w, b.w, s), h = mix(a.h, b.h, s), air = 4 * s * (1 - s), tip = (long, k) => ((air * Math.max(0, step - thin - 8)) / long) * (noise(i + k) - 0.5);     // it leans no further than its step has room for
  return {
    x: mix(a.x, b.x, s), y: mix(a.y, b.y, s) + 0.3 * s * Math.max(0, z - LOW + 8), w, h, z, d: mix(mix(DEPTH, thin, up), thick, drop), t,
    rx: tip(h, 9), ry: tip(w, 11), rz: 0.36 * air * (noise(i + 13) - 0.5),       // (lower on the page the higher it is, as in flight())
  };
}

// Over: the category's payments in a column, by date from the bottom, to scale with its budget line.
// The one that crosses the line comes down on it, still thin, and breaks there (low, high)
export function layOver({ pays, over }, { box: m, land }) {
  const { parts, k } = over, colW = m.w * 0.66, px = m.h / over.total, lineY = m.y + m.h - over.budget * px, at = parts.map((t) => pays.indexOf(t));
  let y = m.y + m.h;
  const stack = parts.map((t) => { const h = -t.amount * px; y -= h; return { x: m.x, y: y + 1.5, w: colW, h: h - 3 }; }), hit = stack[k], plan = stairs(parts.length, 0.14, 0.34, 0.59);
  const low = { ...hit, y: lineY + 2.5, h: hit.y + hit.h - lineY - 2.5 }, high = { ...hit, h: lineY - 2.5 - hit.y };
  // under the line (-1), over it (1), or the one that breaks (0): unless the line falls right at its edge
  const side = (j) => (j < k || (j === k && high.h < 5) ? -1 : j > k || low.h < 5 ? 1 : 0);
  if (side(k)) stack[k] = side(k) > 0 ? high : low;        // clear of the line all the same
  // up: how far what's over the line has come away from it (0-1); e: the seams it leaves (cellAt)
  const pose = (j, p, up = 1, e = 0) => {
    const over_ = Math.max(0, side(j)) * up;
    return hop(plan, j, at[j], p, cellAt(land[at[j]], e), mid({ ...stack[j], y: stack[j].y - SPLIT * over_ }), side(j) ? LIFT * over_ : DEPTH + ON, side(j) ? DEPTH : plan.thin);
  };
  return { colW, lineY, stack, low, high, over: { ...plan, side, pose } };
}
// Subscriptions: spread out to fill the mosaic's box, at the old price (subOld) and at the new one (subNew)
export function laySubs({ pays, subs, rise }, { box: m, land }) {
  const lay = (v, like) => squarify(v, m.w + GAP, m.h + GAP, like).map((q) => ({ x: m.x + q.x, y: m.y + q.y, w: q.w - GAP, h: q.h - GAP })), at = subs.map((t) => pays.indexOf(t));
  const costs = subs.map((t) => -t.amount), subNew = lay(costs), subOld = lay(costs.map((v, i) => (i === rise.i ? rise.from : v)), costs), plan = stairs(subs.length, 0.1, 0.31, 0.41);
  return { subNew, subOld, sliverH: (subNew[rise.i].h * rise.by) / rise.to, subs: { ...plan, pose: (j, p, q = subOld[j], thick = DEPTH, e = 0) => hop(plan, j, at[j], p, cellAt(land[at[j]], e), mid(q), 0, thick) } };
}

// What something in the air ({ x, y, z: its middle, w, h, turn, spin }) hides, as the camera (eye) sees
// it, of what lies `at` off the wall: a box, { x, y, w, h } by its middle and half sizes
export function hides({ x, y, z, w, h, turn = Math.PI, spin = 0 }, eye, { W, H }, at = DEPTH) {
  const c = Math.cos(spin), s = Math.sin(spin), X = [], Y = [];
  for (const [a, b] of [[w, h], [w, -h], [-w, h], [-w, -h]]) {
    const u = (a * c - b * s) / 2, k = (eye.z - at) / (eye.z - z - u * Math.sin(turn)), px = x - W / 2 + u * Math.cos(turn), py = H / 2 - y + (a * s + b * c) / 2;
    X.push(eye.x + (px - eye.x) * k + W / 2); Y.push(H / 2 - eye.y - (py - eye.y) * k);
  }
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2 };
}
// how far apart two such boxes are (less than 0: one's over the other)
export const between = (a, b) => Math.max(Math.abs(a.x - b.x) - a.w - b.w, Math.abs(a.y - b.y) - a.h - b.h);
