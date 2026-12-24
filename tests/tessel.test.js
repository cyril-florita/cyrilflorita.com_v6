import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { BILLS, BUDGETS, CATEGORIES, balances, budgetRows, budgetSplit, buildMonths, calendarMonth, firstDays, inWords, overBy, recurring, refOf, shortDay, spendByCategory, suggestBudget, totalOut, upcoming } from "@/components/tessel/data";
import { normalizePrefs } from "@/components/tessel/store";
import { storyData } from "@/components/tessel/storyData";
import { GOAL_TILES, featureData } from "@/components/tessel/featureData";
import { WORDS, fitFor, gapFor, squarify } from "@/components/tessel/squarify";

const TODAY = new Date(2026, 11, 14, 12, 0);   // Mon Dec 14 2026, local time
const months = buildMonths(TODAY);

describe("Tessel sample months", () => {
  it("builds this month (to today) and the three before it, newest first", () => {
    expect(months.map((m) => m.key)).toEqual(["2026-12", "2026-11", "2026-10", "2026-09"]);
    expect(months[0].tx.every((t) => t.date.getDate() <= 14)).toBe(true);
    expect(months[0].current).toBe(true);
  });

  it("is the same every time (a fixed seed per month)", () => {
    const again = buildMonths(TODAY);
    expect(totalOut(again[1])).toBe(totalOut(months[1]));
    expect(again[1].tx.length).toBe(months[1].tx.length);
  });

  it("doesn't change a payment as the days pass and more come in", () => {
    const at = (day) => buildMonths(new Date(2026, 11, day, 12))[0].tx.map(refOf);
    const end = new Set(at(31));
    for (const day of [2, 9, 14, 23]) expect(at(day).every((ref) => end.has(ref))).toBe(true);
  });

  it("pays every bill once a month on its day", () => {
    for (const b of BILLS) {
      const paid = months[1].tx.filter((t) => t.merchant === b.merchant);
      expect(paid).toHaveLength(1);
      expect(paid[0].date.getDate()).toBe(b.day);
      expect(paid[0].recurring).toBe(true);
    }
  });

  it("keeps spending shares summing to one", () => {
    const sum = spendByCategory(months[1]).reduce((s, c) => s + c.share, 0);
    expect(sum).toBeCloseTo(1, 6);
  });
});

describe("firstDays", () => {
  it("cuts a month to its first days and names the range", () => {
    const nov = firstDays(months[1], 14);
    expect(nov.range).toBe("Nov 1–14");
    expect(nov.tx.every((t) => t.date.getDate() <= 14)).toBe(true);
    expect(totalOut(nov)).toBeLessThan(totalOut(months[1]));
  });

  it("names a whole month by its label when the day reaches its end", () => {
    expect(firstDays(months[1], 31).range).toBe("November");   // November has 30 days
  });
});

describe("accounts", () => {
  it("puts everyday spending on the card and bills in checking", () => {
    for (const t of months[1].tx) {
      if (t.category === "groceries") expect(t.account).toBe("card");
      if (t.category === "bills" || t.category === "housing") expect(t.account).toBe("checking");
    }
  });

  it("pays last month's card spending in full from checking on the 22nd", () => {
    const pay = months[1].tx.find((t) => t.merchant === "Fernway Card payment");
    const card = months[2].tx.filter((t) => t.account === "card").reduce((s, t) => s - t.amount, 0);
    expect(pay.date.getDate()).toBe(22);
    expect(-pay.amount).toBeCloseTo(card, 2);
    expect(pay.category).toBe("transfer");
  });

  it("doesn't count transfers as spending", () => {
    const transfers = months[1].tx.filter((t) => t.category === "transfer");
    expect(transfers.length).toBeGreaterThan(2);   // two to savings, one card payment
    expect(spendByCategory(months[1]).some((c) => c.id === "transfer")).toBe(false);
  });

  it("owes the card what's been spent since it was last paid", () => {
    const owed = months[0].tx.filter((t) => t.account === "card").reduce((s, t) => s - t.amount, 0)
      + months[1].tx.filter((t) => t.account === "card").reduce((s, t) => s - t.amount, 0);   // Dec 14: November's isn't paid until the 22nd
    expect(balances(months, TODAY).card).toBeCloseTo(-owed, 2);
  });
});

describe("budgets", () => {
  it("flags an everyday category spending faster than the month", () => {
    const tight = { ...BUDGETS, dining: 40 };
    const row = budgetRows(months[0], tight, TODAY).find((r) => r.id === "dining");
    expect(row.status).toBe("over");
    const loose = budgetRows(months[0], { ...BUDGETS, dining: 5000 }, TODAY).find((r) => r.id === "dining");
    expect(loose.status).toBe("ok");
  });

  it("never paces rent, bills or subscriptions", () => {
    const rows = budgetRows(months[0], BUDGETS, TODAY);
    expect(rows.find((r) => r.id === "housing").pace).toBe(null);
    expect(rows.find((r) => r.id === "housing").status).toBe("paid");   // rent is all paid on the 1st, within its budget
  });

  it("counts the gym's fee in full, and paces only the rest of Fitness", () => {
    const second = new Date(2026, 11, 2, 12), fit = budgetRows(buildMonths(second)[0], BUDGETS, second).find((r) => r.id === "fitness");
    expect([fit.set, fit.setPaid]).toEqual([39, 39]);
    expect(fit.pace).toBeCloseTo((39 + (BUDGETS.fitness - 39) * (2 / 31)) / BUDGETS.fitness, 6);
  });

  it("splits the month into everyday spending and the fixed part, with nothing lost", () => {
    const rows = budgetRows(months[0], BUDGETS, TODAY), { everyday, fixed } = budgetSplit(rows);
    expect(everyday.spent + fixed.spent).toBeCloseTo(totalOut(months[0]), 2);
    expect(everyday.budget + fixed.budget).toBe(Object.values(BUDGETS).reduce((a, b) => a + b, 0));
  });

  it("suggests the average of the full months, rounded up to $10", () => {
    const avg = months.slice(1).reduce((s, m) => s + (spendByCategory(m).find((c) => c.id === "groceries")?.total || 0), 0) / 3;
    const s = suggestBudget(months, "groceries");
    expect(s % 10).toBe(0);
    expect(s).toBeGreaterThanOrEqual(avg);
    expect(s - avg).toBeLessThan(10);
    expect(suggestBudget(months, "housing")).toBe(1850);
  });
});

describe("recurring", () => {
  it("finds every bill and subscription, soonest first", () => {
    const list = recurring(months, TODAY);
    expect(list).toHaveLength(BILLS.length);
    for (let i = 1; i < list.length; i++) expect(list[i].next >= list[i - 1].next).toBe(true);
  });

  it("finds the subscriptions wherever they're filed", () => {
    const subs = recurring(months, TODAY).filter((r) => r.sub);
    expect(subs.map((r) => r.merchant).sort()).toEqual(["Cloudnest storage", "Daily Ledger", "Peak Fitness", "StreamBox", "Tunely"]);
    expect([...new Set(subs.map((r) => r.category))].sort()).toEqual(["bills", "fitness"]);
  });

  it("flags a subscription whose price went up, and when", () => {
    const sb = recurring(months, TODAY).find((r) => r.merchant === "StreamBox");
    expect(sb.rise).toEqual({ from: 13.99, since: "November" });
    expect(sb.year).toBeCloseTo(15.99 * 12, 2);
    expect(recurring(months, TODAY).filter((r) => r.rise)).toHaveLength(1);
  });
});

describe("category changes", () => {
  it("moves a payment to another category, and the month's totals follow", () => {
    const t = months[1].tx.find((x) => x.category === "dining");
    const moved = buildMonths(TODAY, { [refOf(t)]: "groceries" });
    const by = (m, id) => spendByCategory(m).find((c) => c.id === id)?.total || 0;
    expect(by(moved[1], "groceries")).toBeCloseTo(by(months[1], "groceries") - t.amount, 2);
    expect(by(moved[1], "dining")).toBeCloseTo(by(months[1], "dining") + t.amount, 2);
    expect(totalOut(moved[1])).toBeCloseTo(totalOut(months[1]), 2);
  });

  it("keeps only valid stored changes", () => {
    const p = normalizePrefs({ budgets: { dining: 250, nope: 5, groceries: -1 }, recat: { "TL-ABC1234": "travel", "TL-ABC1235": "constructor", x: "travel" }, cancel: ["StreamBox", "Parkline Apartments", 4] });
    expect(p).toEqual({ budgets: { dining: 250 }, recat: { "TL-ABC1234": "travel" }, cancel: ["StreamBox"] });
    expect(normalizePrefs("junk")).toEqual({ budgets: {}, recat: {}, cancel: [] });
  });
});

describe("upcoming", () => {
  it("lists what's next after today, soonest first", () => {
    const next = upcoming(months, TODAY, 5);
    expect(next[0]).toMatchObject({ merchant: "Orchard Studio", amount: 2480 });
    expect(next[0].date.getDate()).toBe(15);
    expect(next.every((u) => u.date > TODAY)).toBe(true);
    for (let i = 1; i < next.length; i++) expect(next[i].date >= next[i - 1].date).toBe(true);
  });

  it("estimates a bill that varies from the last one paid", () => {
    const power = upcoming(months, TODAY, 40).find((u) => u.merchant === "Valley Power & Light");
    const last = months[0].tx.find((t) => t.merchant === "Valley Power & Light");
    expect(power.estimate).toBe(true);
    expect(power.amount).toBe(last.amount);
    expect(power.date).toEqual(new Date(2027, 0, 4));
  });

  it("moves a bill on a day the month lacks to the month's last day", () => {
    const jan30 = new Date(2027, 0, 30);
    const rentFeb = upcoming(buildMonths(jan30), jan30, 40).find((u) => u.merchant === "Parkline Apartments");
    expect(rentFeb.date).toEqual(new Date(2027, 1, 1));
  });
});

describe("refOf and shortDay", () => {
  it("gives a payment a stable reference", () => {
    const t = months[1].tx[3];
    expect(refOf(t)).toMatch(/^TL-[0-9A-Z]{7}$/);
    expect(refOf({ ...t })).toBe(refOf(t));
  });

  it("says Today, Tomorrow and Yesterday, else a short date", () => {
    expect(shortDay(new Date(2026, 11, 14, 8), TODAY)).toBe("Today");
    expect(shortDay(new Date(2026, 11, 15, 8), TODAY)).toBe("Tomorrow");
    expect(shortDay(new Date(2026, 11, 13, 23), TODAY)).toBe("Yesterday");
    expect(shortDay(new Date(2026, 11, 20), TODAY)).toBe("Sun,\u00A0Dec\u00A020");
  });
});

describe("the landing's story", () => {
  it("always has a category over budget and a price rise to tell", () => {
    for (let k = 0; k < 48; k++) {
      const d = storyData(buildMonths(new Date(2026, 11 + k, 21)));
      expect(d).not.toBe(null);
      const { over, rise } = d;
      expect(over.before).toBeLessThanOrEqual(over.budget);
      expect(over.before - over.parts[over.k].amount).toBeGreaterThan(over.budget);
      expect(rise).toMatchObject({ merchant: "StreamBox", from: 13.99, to: 15.99, by: 2 });
      expect(d.subs).toHaveLength(5);
    }
  });
});

describe("Tessel's recurring calendar", () => {
  it("shows this month, with what's been paid and what's still to come", () => {
    const cal = calendarMonth(months, TODAY);
    expect([cal.label, cal.len, cal.lead, cal.today]).toEqual(["December", 31, 2, 14]);
    const at = (m) => cal.items.find((i) => i.merchant === m);
    expect(at("StreamBox")).toMatchObject({ day: 3, amount: -15.99, paid: true });
    expect(at("Valley Power & Light")).toMatchObject({ paid: true, estimate: false });
    expect(at("Daily Ledger")).toMatchObject({ day: 20, paid: false });
    expect(at("Fernway Card payment")).toMatchObject({ day: 22, paid: false, estimate: false });
    expect(cal.items).toHaveLength(BILLS.length + 3);
  });

  it("shows next month as expected, estimating what varies", () => {
    const cal = calendarMonth(months, TODAY, 1);
    expect([cal.label, cal.year, cal.lead, cal.today]).toEqual(["January", 2027, 5, null]);
    expect(cal.items.every((i) => !i.paid)).toBe(true);
    expect(cal.items.filter((i) => i.estimate).map((i) => i.merchant)).toEqual(["Valley Power & Light", "Fernway Card payment"]);
  });

  it("rounds an overspend up, never to $0", () => {
    expect(overBy({ left: -199.2 })).toBe("$200 over");
    expect(overBy({ left: -0.36 })).toBe("$1 over");
  });
});

describe("the landing's four drawings", () => {
  const d = featureData(months, TODAY);

  it("draw the budget the app suggests, over the last three full months", () => {
    expect(d.budget.bars.map((b) => b.short)).toEqual(["Sep", "Oct", "Nov"]);
    expect(d.budget.amount).toBe(`$${suggestBudget(months, "groceries")}`);
    expect(Math.max(d.budget.line, ...d.budget.bars.map((b) => b.share))).toBe(1);
  });

  it("compare the same days, and leave the rest of last month as an outline", () => {
    expect([d.compare.now.label, d.compare.last.label]).toEqual(["Dec 1–14", "Nov 1–14"]);
    expect(d.compare.last.share + d.compare.last.rest).toBeLessThanOrEqual(1.000001);
    expect(d.compare.last.share / d.compare.now.share).toBeCloseTo(totalOut(firstDays(months[1], 14)) / totalOut(months[0]), 6);
  });

  it("still make sense on the first and last days of a month", () => {
    const first = new Date(2026, 11, 1, 12), end = new Date(2026, 11, 31, 12);
    expect(featureData(buildMonths(first), first).compare.last.label).toBe("Nov 1");
    const full = featureData(buildMonths(end), end).compare.last;
    expect(full.label).toBe("November");
    expect(full.rest).toBe(0);
  });

  it("fill the goal's tiles in proportion, with one left for the next payday", () => {
    expect(d.goal.filled).toBe(16);
    expect(d.goal.filled).toBeLessThan(GOAL_TILES);
  });
});

describe("What a mosaic tile says", () => {
  it("fits its size, down to just a name, and an icon only where no word fits", () => {
    expect([[320, 600], [200, 105], [100, 61], [120, 48], [120, 30], [84, 38], [56, 20], [40, 60], [12, 60]].map(([w, h]) => fitFor(w, h)))
      .toEqual(["full", "mid", "mid", "small", "row", "name", "name", "icon", "none"]);
  });
  it("goes by the name: Gas fits where Groceries can't", () => {
    expect([fitFor(40, 30, "Gas"), fitFor(40, 30, "Grocery"), fitFor(50, 60, "Car"), fitFor(50, 60, "Fitness"), fitFor(76, 28, "Gas")]).toEqual(["name", "icon", "small", "name", "row"]);
  });
  it("has a photo wherever its words leave room for one", () => {
    expect(["full", "mid", "small", "row", "name", "icon", "none"].filter((f) => WORDS[f])).toEqual(["full", "mid", "small"]);
  });
  // Read as text: photos.js holds JSX, which these tests don't compile.
  it("has a photo for every category, in the order the 3D story's sheet is made in", () => {
    const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const listed = [...read("components/tessel/photos.js").matchAll(/^  (\w+): \{ by: /gm)].map((m) => m[1]);
    expect([...listed].sort()).toEqual(CATEGORIES.map((c) => c.id).sort());
    expect(JSON.parse(read("scripts/tessel/tile_photos.mjs").match(/const SLOTS = (\[.*?\]);/)[1])).toEqual(listed);
    expect(fs.readdirSync(new URL("../public/build/tessel/photos/", import.meta.url)).filter((f) => !f.startsWith(".")).sort())
      .toEqual([...listed.flatMap((id) => [`${id}-600.webp`, `${id}-1200.webp`]), "story.webp"].sort());
  });
  it("puts a category in a sentence", () => {
    expect([inWords("dining"), inWords("car"), inWords("gas")]).toEqual(["eating out", "the car", "gas"]);
  });
});

describe("The mosaic's layout", () => {
  const boxes = [[684, 620], [660, 420], [358, 420], [310, 240], [276, 330]];
  const totals = Array.from({ length: 24 }, (_, k) => spendByCategory(buildMonths(new Date(2026, 11 + k, 21))[1]));
  const over = (a, b, from, size) => Math.min(a[from] + a[size], b[from] + b[size]) - Math.max(a[from], b[from]);

  it("gives every category its share of the box, edge to edge, with no two overlapping", () => {
    for (const spend of totals) for (const [w, h] of boxes) {
      const v = spend.map((c) => c.total), sum = v.reduce((a, b) => a + b, 0), at = squarify(v, w, h);
      at.forEach((r, i) => {
        expect(r.w * r.h).toBeCloseTo((v[i] / sum) * w * h, 3);
        expect(Math.min(r.x, r.y)).toBeGreaterThan(-1e-6);
        expect(Math.max(r.x + r.w - w, r.y + r.h - h)).toBeLessThan(1e-6);
        for (let j = i + 1; j < at.length; j++) expect(Math.min(over(r, at[j], "x", "w"), over(r, at[j], "y", "h"))).toBeLessThan(1e-6);
      });
    }
  });

  it("leaves hardly a tile without its name", () => {
    let mute = 0, n = 0;
    for (const spend of totals) for (const [w, h] of boxes) {
      const g = gapFor(w);
      squarify(spend.map((c) => c.total), w + g, h + g).forEach((r, i) => { n++; if (/icon|none/.test(fitFor(r.w - g, r.h - g, CATEGORIES.find((c) => c.id === spend[i].id).short))) mute++; });
    }
    expect(mute / n).toBeLessThan(0.02);
  });

  it("copes with nothing spent, one tile, and zeros at the end", () => {
    expect(squarify([], 300, 200)).toEqual([]);
    expect(squarify([0, 0], 300, 200)).toEqual([{ x: 0, y: 0, w: 0, h: 0 }, { x: 0, y: 0, w: 0, h: 0 }]);
    expect(squarify([5], 300, 200)).toEqual([{ x: 0, y: 0, w: 300, h: 200 }]);
    for (const v of [[100, 0, 0], [900, 300, 200, 90, 80, 70, 60, 50, 0, 0]]) for (const r of squarify(v, 300, 200)) expect([r.x, r.y, r.w, r.h].every(Number.isFinite)).toBe(true);
  });

  it("keeps the arrangement when one value changes, if asked", () => {
    const now = [39, 15.99, 10.99, 6, 2.99], was = [39, 13.99, 10.99, 6, 2.99];
    for (let w = 240; w <= 760; w += 20) for (let h = 200; h <= 640; h += 20) {
      const a = squarify(now, w, h), b = squarify(was, w, h, now);
      a.forEach((r, i) => expect(Math.max(Math.abs(r.x - b[i].x) / w, Math.abs(r.y - b[i].y) / h)).toBeLessThan(0.05));
    }
  });
});
