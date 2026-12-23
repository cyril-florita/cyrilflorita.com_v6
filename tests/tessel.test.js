import { describe, expect, it } from "vitest";
import { BILLS, BUDGETS, balances, budgetRows, buildMonths, firstDays, recurring, refOf, shortDay, spendByCategory, suggestBudget, totalOut, upcoming } from "@/components/tessel/data";
import { normalizePrefs } from "@/components/tessel/store";
import { storyData } from "@/components/tessel/storyData";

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
    expect(shortDay(new Date(2026, 11, 20), TODAY)).toBe("Sun, Dec 20");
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
    }
  });
});
