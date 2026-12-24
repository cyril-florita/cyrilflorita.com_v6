import { describe, expect, it } from "vitest";
import { buildMonths } from "@/components/tessel/data";
import { storyData } from "@/components/tessel/storyData";
import { DEPTH, SEAM, cellAt, flight, homeAt, layOver, layStory, laySubs, thickOf } from "@/components/tessel/storyFlight";

// The 3D story's one rule: nothing in the air ever passes through anything else. Everything here is a
// box in space (a bent receipt: a few of them side by side). Two boxes are clear of each other if
// there's a gap between them seen along any of 15 lines: their own axes, and those square to a pair.

const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const times = (P, Q) => P.map((r) => [0, 1, 2].map((j) => r[0] * Q[0][j] + r[1] * Q[1][j] + r[2] * Q[2][j]));
const Rx = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const Ry = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const Rz = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const FLAT = Rz(0);

// a w x h x d box with its middle at x, y (down the page), z, turned by R, and moved by `by`
const box = ({ x, y, z, w, h, d }, R = FLAT, by = [0, 0, 0]) => {
  const half = [w / 2, h / 2, d / 2];
  return { at: [x + by[0], by[1] - y, z + by[2]], axes: [0, 1, 2].map((j) => R.map((r) => r[j])), half, r: Math.hypot(...half) };
};
// how far apart two are (less than 0: they cross); anything past `far` counts as just that
const gap = (A, B, far = 12) => {
  const d = [0, 1, 2].map((j) => B.at[j] - A.at[j]);
  let most = Math.hypot(...d) - A.r - B.r;
  for (const L of [...A.axes, ...B.axes, ...A.axes.flatMap((p) => B.axes.map((q) => cross(p, q)))]) {
    if (most >= far) return far;
    const l = Math.hypot(...L);
    if (l > 1e-4) most = Math.max(most, (Math.abs(dot(d, L)) - [0, 1, 2].reduce((s, k) => s + A.half[k] * Math.abs(dot(A.axes[k], L)) + B.half[k] * Math.abs(dot(B.axes[k], L)), 0)) / l);
  }
  return Math.min(most, far);
};
const closest = (P, Q) => Math.min(...P.flatMap((a) => Q.map((b) => gap(a, b))));
const lowest = (b) => b.at[2] - b.axes.reduce((s, v, k) => s + b.half[k] * Math.abs(v[2]), 0);

// six months, from the lightest story to the busiest, on the smallest and the usual screens it plays on
const months = [0, 5, 11, 18, 27, 40].map((k) => storyData(buildMonths(new Date(2026, 11 + k, 15, 12)))).filter(Boolean);
const SIZES = [[961, 600], [1440, 900], [1920, 1080]];

// receipts leave the stack in turn, FLIGHT long, as in Opening3D.js (TEAR, FLIGHT)
const FLIGHT = 0.14, tearAt = (i, n) => 0.07 + (0.68 * i) / (n - 1), LEAN = 0.4;
const receipt = (plan, i, t) => {
  const b = cellAt(plan.land[i], 0), q = flight(i, t, homeAt(i, plan, 0), b, { hinge: plan.hinge, lean: LEAN, thick: thickOf(plan.land[i]) }), R = times(Ry(-q.turn), Rz(q.spin));
  if (!q.bend) return [box(q, R)];
  const N = 6, sag = (x) => q.bend * (x + 0.5) ** 2;       // still paper, its free edge ahead of it
  return Array.from({ length: N }, (_, k) => {
    const x0 = k / N - 0.5, x1 = x0 + 1 / N, run = q.w / N, rises = sag(x1) - sag(x0), mx = ((x0 + x1) / 2) * q.w, mz = (sag(x0) + sag(x1)) / 2;
    return box({ ...q, w: Math.hypot(run, rises), d: 0.6 }, times(R, Ry(-Math.atan2(rises, run))), R.map((r) => r[0] * mx + r[2] * mz));
  });
};

describe("receipts on their way to the mosaic", () => {
  it.each(SIZES)("never pass through one another, or what has landed, at %i x %i", (W, H) => {
    let air = Infinity, landed = Infinity, wall = Infinity;
    for (const data of months) {
      const plan = layStory(data, W, H), n = data.pays.length, tiles = plan.land.map((L) => { const c = cellAt(L, 0); return [box({ ...c, z: DEPTH / 2, d: DEPTH })]; });
      for (let s = 0; s <= 160; s++) {
        const p = 0.07 + (0.82 * s) / 160, ts = plan.land.map((_, i) => (p - tearAt(i, n)) / FLIGHT), up = ts.flatMap((t, i) => (t > 0 && t < 1 ? [{ t, parts: receipt(plan, i, t) }] : []));
        up.forEach((a, k) => {
          for (const b of up.slice(k + 1)) air = Math.min(air, closest(a.parts, b.parts));
          if (a.t > 0.4) ts.forEach((t, i) => { if (t >= 1) landed = Math.min(landed, closest(a.parts, tiles[i])); });
          wall = Math.min(wall, ...a.parts.map(lowest));
        });
      }
    }
    expect(air).toBeGreaterThan(1);
    expect(landed).toBeGreaterThan(SEAM - 0.5);            // the seam they sink into is this wide
    expect(wall).toBeGreaterThan(-0.5);                    // half a sheet of the paper above
  });

  it("start as they lay in the stack, and end in their place, flat, at its size", () => {
    const plan = layStory(months[0], 1440, 900);
    plan.land.forEach((L, i) => {
      const a = homeAt(i, plan, 0), b = cellAt(L, 0), at = (t) => flight(i, t, a, b, { hinge: plan.hinge, lean: LEAN, thick: thickOf(L) }), from = at(0), to = at(1);
      for (const k of ["x", "y", "w", "h"]) { expect(from[k]).toBeCloseTo(a[k], 6); expect(to[k]).toBeCloseTo(b[k], 6); }
      expect([from.turn, from.spin, from.bend]).toEqual([0, a.spin, 0]);
      expect([to.turn, to.d]).toEqual([Math.PI, thickOf(L)]);
      expect(to.z).toBeCloseTo(thickOf(L) / 2, 6);
      expect(to.spin).toBeCloseTo(0, 6);
    });
  });
});

describe("the tiles that move in the later chapters", () => {
  const chapters = { "to the budget line": (data, plan) => layOver(data, plan).over, "to their own mosaic": (data, plan) => laySubs(data, plan).subs };
  it.each(Object.keys(chapters))("never pass through one another %s", (name) => {
    let air = Infinity;
    for (const [W, H] of SIZES) for (const data of months) {
      const { pose, down } = chapters[name](data, layStory(data, W, H));
      for (let s = 0; s <= 200; s++) {
        const all = down.map((_, j) => { const o = pose(j, 0.08 + (0.52 * s) / 200); return box({ ...o, z: o.z + o.d / 2 }, times(Ry(o.ry), times(Rx(o.rx), Rz(o.rz)))); });
        all.forEach((a, k) => { for (const b of all.slice(k + 1)) air = Math.min(air, gap(a, b)); });
      }
    }
    expect(air).toBeGreaterThan(1);
  });
});
