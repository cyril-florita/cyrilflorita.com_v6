import { BUDGETS, CARD_CATEGORIES, CATEGORY, spendByCategory, totalOut } from "./data";

// What the landing's story tells, read from the last full sample month (the months follow
// today's date, so nothing about them is written by hand).

const cents = (n) => Math.round(n * 100) / 100;

export function storyData(months) {
  const month = months?.[1], prev = months?.[2];
  if (!month || !prev) return null;
  const pays = month.tx.filter((t) => t.amount < 0 && t.category !== "transfer")
    .sort((a, b) => a.date.getDate() - b.date.getDate() || a.amount - b.amount);   // by day, largest first
  const spend = spendByCategory(month);

  // the everyday category that went over its budget: one that filled up over the month if there
  // is one (rather than a single payment bigger than the whole budget), then the furthest over
  const over = spend.filter((c) => CARD_CATEGORIES.has(c.id) && c.total > BUDGETS[c.id]).map((c) => {
    const parts = pays.filter((t) => t.category === c.id);
    let before = 0, k = 0;
    while (before - parts[k].amount <= BUDGETS[c.id]) { before -= parts[k].amount; k++; }
    return { id: c.id, name: CATEGORY[c.id].name, budget: BUDGETS[c.id], total: c.total, parts, k, before: cents(before) };
  }).sort((a, b) => (b.k > 0) - (a.k > 0) || b.total / b.budget - a.total / a.budget)[0];

  // the subscriptions, largest first, and the one that costs more than the month before
  const subs = pays.filter((t) => t.category === "subscriptions").sort((a, b) => a.amount - b.amount);
  const was = (t) => -(prev.tx.find((x) => x.merchant === t.merchant)?.amount ?? t.amount);
  const r = subs.findIndex((t) => was(t) < -t.amount - 0.005);
  const rise = r < 0 ? null : { i: r, merchant: subs[r].merchant, from: was(subs[r]), to: -subs[r].amount, by: cents(-subs[r].amount - was(subs[r])) };
  const subsTotal = cents(subs.reduce((s, t) => s - t.amount, 0));

  if (!over || !rise) return null;
  return { month, prev, pays, spend, total: totalOut(month), over, subs, rise, subsTotal };
}
