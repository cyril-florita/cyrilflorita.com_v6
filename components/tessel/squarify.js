// Squarified treemap (Bruls, Huizing & van Wijk, 2000): lays values out as rectangles that
// fill a w×h box, keeping each as close to square as it can. Values largest first; returns one
// { x, y, w, h } per value, in the same order, in the box's units. The last few, the small ones, are
// placed for their words instead (`finish`).

// The space between a mosaic's tiles, px: the landing's 3D tiles' 10, closing up in proportion on a
// small one. Lay out in a box that much wider and taller, so the last tiles end at its edges.
export const gapFor = (w) => Math.max(6, Math.min(10, Math.round(w / 56)));

// How much a w×h tile says. full: icon, name, amount, and share; mid and small: name and amount;
// row: both on one line; name: just that; icon: too narrow for its name; none: too small for anything.
// `name`: the category's short one. Its width is judged from its letters, so Gas fits where Grocery can't.
const across = (name) => 6.7 * name.length - 2.6 * (name.match(/[filrt]/g)?.length ?? 0);   // px, at the small tiles' 11.5
export function fitFor(w, h, name = "Housing") {
  if (w < 18 || h < 18) return "none";
  if (w > 110 && h > 112) return "full";
  if (w > 70 && h > 58) return "mid";
  const n = across(name);
  if (w >= Math.max(n, 34) + 10 && h >= 44) return "small";                                 // 34: an amount
  return w >= n + 50 && h >= 22 ? "row" : w >= n + 5 ? "name" : "icon";
}
// what that leaves of its photo's fade, for its words (1: a big tile's); 0: no photo
export const WORDS = { full: 1, mid: 0.52, small: 0.4 };

const worst = (row, side) => {
  let s = 0, max = 0, min = Infinity;
  for (const a of row) { s += a; if (a > max) max = a; if (a < min) min = a; }
  const s2 = s * s, side2 = side * side;
  return Math.max((side2 * max) / s2, s2 / (side2 * min));
};

// Row by row, the last tiles get whatever is left, often slivers too narrow for their own names. So
// they're laid out by trying every way to cut up that space, and keeping the best one: what each tile
// can't say counts against it, and so does being long, a tall one more than a wide one, since words
// run across. Both go by what shows of a tile, without its gap.
const LAST = 7, LACKS = { full: 0, mid: 0, small: 0.7, row: 1.3, name: 3.3, icon: 8, none: 9.3 };
const LEAST = 1.11;                                                    // no tile costs less than this
function finish(areas, x, y, w, h, most = Infinity) {                  // null if it can't be done for less than `most`
  if (areas.length === 1) {
    const a = Math.max(w - 8, 0.5), b = Math.max(h - 8, 0.5);
    const cost = LACKS[fitFor(a, b)] + Math.max(a / b, (1.25 * b) / a);
    return cost < most ? { at: [{ x, y, w, h }], cost } : null;
  }
  const all = areas.reduce((s, a) => s + a, 0);
  let best = null, before = 0;
  for (let i = 1; i < areas.length; i++) {
    before += areas[i - 1];
    const t = all ? before / all : 0, a = areas.slice(0, i), b = areas.slice(i);
    for (const beside of [true, false]) {                              // side by side, or one over the other
      const cap = best?.cost ?? most, capA = cap - LEAST * b.length, p = beside ? finish(a, x, y, w * t, h, capA) : finish(a, x, y, w, h * t, capA);
      const q = p && (beside ? finish(b, x + w * t, y, w * (1 - t), h, cap - p.cost) : finish(b, x, y + h * t, w, h * (1 - t), cap - p.cost));
      if (q) best = { at: [...p.at, ...q.at], cost: p.cost + q.cost };
    }
  }
  return best;
}

// The same arrangement for other values: every cut stays where it was, and moves.
function recut(rects, values, w, h) {
  const out = [], sum = (at) => at.reduce((s, i) => s + values[i], 0);
  const cut = (at, x, y, w, h) => {
    if (at.length === 1) { out[at[0]] = { x, y, w, h }; return; }
    for (const [from, size] of [["x", "w"], ["y", "h"]]) for (const i of at) {
      const end = rects[i][from] + rects[i][size], a = at.filter((j) => rects[j][from] + rects[j][size] < end + 0.01), b = at.filter((j) => rects[j][from] > end - 0.01);
      if (!b.length || a.length + b.length < at.length) continue;      // not a cut right across
      const t = sum(a) / sum(at);
      if (from === "x") { cut(a, x, y, w * t, h); cut(b, x + w * t, y, w * (1 - t), h); }
      else { cut(a, x, y, w, h * t); cut(b, x, y + h * t, w, h * (1 - t)); }
      return;
    }
  };
  cut(values.map((_, i) => i), 0, 0, w, h);
  return out;
}

// `like`: other values whose arrangement to keep, so a tile that grows from one to the other stays put
export function squarify(values, w, h, like) {
  if (like) return recut(squarify(like, w, h), values, w, h);
  const total = values.reduce((s, v) => s + v, 0);
  if (!total || !w || !h) return values.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  const areas = values.map((v) => (v / total) * w * h);
  const out = [];
  let x = 0, y = 0, W = w, H = h, row = [];

  const place = () => {
    const s = row.reduce((a, b) => a + b, 0);
    if (W >= H) {                         // a column down the left side
      const cw = s / H; let yy = y;
      for (const a of row) { const rh = a / cw; out.push({ x, y: yy, w: cw, h: rh }); yy += rh; }
      x += cw; W -= cw;
    } else {                              // a row across the top
      const rh = s / W; let xx = x;
      for (const a of row) { const cw = a / rh; out.push({ x: xx, y, w: cw, h: rh }); xx += cw; }
      y += rh; H -= rh;
    }
    row = [];
  };

  let i = 0;
  while (i < areas.length) {
    if (!row.length && areas.length - i <= LAST) return [...out, ...finish(areas.slice(i), x, y, W, H).at];
    const side = Math.min(W, H), a = areas[i];
    if (!row.length || worst([...row, a], side) <= worst(row, side)) { row.push(a); i++; }
    else place();
  }
  if (row.length) place();
  return out;
}
