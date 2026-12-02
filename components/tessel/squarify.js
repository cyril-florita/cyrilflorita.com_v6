// Squarified treemap (Bruls, Huizing & van Wijk, 2000): lays values out as rectangles that
// fill a w×h box, keeping each as close to square as it can. Values largest first; returns one
// { x, y, w, h } per value, in the same order, in the box's units.

const worst = (row, side) => {
  let s = 0, max = 0, min = Infinity;
  for (const a of row) { s += a; if (a > max) max = a; if (a < min) min = a; }
  const s2 = s * s, side2 = side * side;
  return Math.max((side2 * max) / s2, s2 / (side2 * min));
};

export function squarify(values, w, h) {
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
    const side = Math.min(W, H), a = areas[i];
    if (!row.length || worst([...row, a], side) <= worst(row, side)) { row.push(a); i++; }
    else place();
  }
  if (row.length) place();
  return out;
}
