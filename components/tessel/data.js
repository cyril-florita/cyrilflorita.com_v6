// Tessel's sample data: one person's account over the current month and the three before it.
// Generated from a fixed seed per month, so every visit sees the same figures (dates are
// relative to today, in local time). Every merchant, employer and figure is invented.

export const CATEGORIES = [
  { id: "housing", name: "Housing", short: "Housing", icon: "home" },
  { id: "groceries", name: "Groceries", short: "Grocery", icon: "basket" },
  { id: "dining", name: "Eating out", short: "Eating", icon: "cup" },
  { id: "car", name: "Car", said: "the car", short: "Car", icon: "car" },
  { id: "shopping", name: "Shopping", short: "Shops", icon: "bag" },
  { id: "bills", name: "Bills", short: "Bills", icon: "bolt" },
  { id: "gas", name: "Gas", short: "Gas", icon: "pump" },
  { id: "fitness", name: "Fitness", short: "Fitness", icon: "dumbbell" },
  { id: "travel", name: "Travel", short: "Travel", icon: "plane" },
];
export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const inWords = (id) => CATEGORY[id].said ?? CATEGORY[id].name.toLowerCase();   // "$293 on eating out"
// moving money between your own accounts (to savings, paying the card): in Activity, but not
// spending, so not in the mosaic or the budgets
export const TRANSFER = { id: "transfer", name: "Transfer", icon: "send" };

export const ACCOUNT = { holder: "Alex Rivera", first: "Alex" };

// The connected accounts (invented banks: Larkspur Bank and Fernway).
// Everyday spending goes on the card, paid in full each month on PAY_CARD_DAY from checking;
// rent and bills come straight out of checking. Tessel only reads them.
export const ACCOUNTS = [
  { id: "checking", bank: "Larkspur Bank", name: "Larkspur Checking", kind: "Checking", last4: "4821" },
  { id: "savings", bank: "Larkspur Bank", name: "Larkspur Savings", kind: "Savings", last4: "0193" },
  { id: "card", bank: "Fernway", name: "Fernway Card", kind: "Credit card", last4: "7702" },
];
export const ACCOUNT_BY = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a]));
export const PAY_CARD_DAY = 22;
// the banks the connect flow lists (invented)
export const BANKS = [
  { id: "larkspur", name: "Larkspur Bank", sub: "Checking and savings", accounts: ["checking", "savings"] },
  { id: "fernway", name: "Fernway", sub: "Credit cards", accounts: ["card"] },
  { id: "copperleaf", name: "Copperleaf Credit Union", sub: "Checking, savings, and loans" },
  { id: "halcyon", name: "Halcyon Savings", sub: "Savings and certificates" },
  { id: "meadowgate", name: "Meadowgate Bank", sub: "Checking and cards" },
];

// The plan (sample pricing): a free trial, then monthly or yearly.
export const PRICE = { trialDays: 14, month: 8, year: 72 };

// Monthly budgets per category (the preview's starting point; changes are kept in this browser,
// store.js). Set a little under the sample averages, so a month has something to watch.
export const BUDGETS = { housing: 1850, groceries: 450, dining: 300, car: 180, shopping: 200, bills: 240, gas: 180, fitness: 130, travel: 150 };

// The savings goal: a transfer to savings on each payday (`payday`, in the payments as
// "To Larkspur Savings"). Saved is the goal's balance today.
export const GOAL = { name: "Rainy day fund", saved: 3240, target: 5000, payday: 75, account: "savings" };

// What's paid every month, on which day. `sub`: a subscription. That isn't a category: Tessel finds
// them wherever they're filed, streaming in Bills, the gym in Fitness. `range`: a bill that varies
// (power); the next one is shown as an estimate from the last. `was`: an older price (a subscription
// that went up two months ago). The paydays are in `PAYDAYS`.
export const BILLS = [
  { day: 1, merchant: "Parkline Apartments", category: "housing", amount: 1850 },
  { day: 4, merchant: "Valley Power & Light", category: "bills", range: [68, 112] },
  { day: 6, merchant: "Clearwave Internet", category: "bills", amount: 59.99 },
  { day: 11, merchant: "Mobile plan · Relay", category: "bills", amount: 45 },
  { day: 3, merchant: "StreamBox", category: "bills", amount: 15.99, was: 13.99, sub: true },
  { day: 8, merchant: "Tunely", category: "bills", amount: 10.99, sub: true },
  { day: 12, merchant: "Cloudnest storage", category: "bills", amount: 2.99, sub: true },
  { day: 2, merchant: "Peak Fitness", category: "fitness", amount: 39, sub: true },
  { day: 20, merchant: "Daily Ledger", category: "bills", amount: 6, sub: true },
];
export const PAYDAYS = [1, 15];
export const EMPLOYER = "Orchard Studio";
export const PAY = 2480;

// Paid by card: everyday spending. Rent, bills, subscriptions and transfers come out of checking.
export const CARD_CATEGORIES = new Set(["groceries", "dining", "car", "shopping", "gas", "fitness", "travel"]);
export const paidByCard = (t) => t.amount < 0 && !t.recurring && CARD_CATEGORIES.has(t.category);
// which account a payment came from (set when it's made, so changing its category doesn't move it)
export const accountOf = (t) => ACCOUNT_BY[t.account || (paidByCard(t) ? "card" : "checking")];

// a small, stable random source (mulberry32)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cents = (n) => Math.round(n * 100) / 100;

// What a month looks like: fixed bills on fixed days, everyday spending scattered through it.
function monthOf(year, month, untilDay, seed, age = 0) {
  const r = rng(seed);
  const days = new Date(year, month + 1, 0).getDate();
  const last = Math.min(days, untilDay);
  const out = [];
  const add = (day, merchant, category, amount, extra = {}) => {
    // drawn even for a day still to come, or this month's earlier payments would change as each bill came due
    const hour = 7 + Math.floor(r() * 14), min = Math.floor(r() * 60);
    if (day < 1 || day > last) return;
    const t = { date: new Date(year, month, day, hour, min), merchant, category, amount: cents(amount), ...extra };
    t.account ??= paidByCard(t) ? "card" : "checking";
    out.push(t);
  };
  const pick = (list) => list[Math.floor(r() * list.length)];
  const between = (lo, hi) => lo + r() * (hi - lo);

  // money in
  for (const d of PAYDAYS) add(d, EMPLOYER, "income", PAY, { note: "Payroll" });
  if (seed % 3 === 0) add(9, "Jordan K.", "income", 42.5, { note: "Paid you back for dinner" });

  // fixed (BILLS, in this order: the order keeps every month's figures the same)
  for (const b of BILLS) {
    const amount = b.range ? -between(...b.range) : -(b.was && age >= 2 ? b.was : b.amount);
    add(b.day, b.merchant, b.category, amount, { recurring: true, ...(b.sub && { sub: true }) });
  }

  // everyday
  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, month, d).getDay();
    if (dow === 6 || (dow === 3 && r() < 0.6)) add(d, pick(["Greenleaf Market", "Corner Grocer", "Fieldstone Foods"]), "groceries", -between(24, 138));
    if (r() < 0.32) add(d, pick(["Third Street Coffee", "Luna Taqueria", "Noodle Bar 88", "Olive & Ash", "Sunday Bakery", "Brick Oven Pizza"]), "dining", -between(5.5, 58));
    if (r() < 0.16) { const [who, lo, hi] = pick([["Garnet Street Parking", 6, 22], ["Soapstone Car Wash", 14, 26], ["Toll pass reload", 20, 35]]); add(d, who, "car", -between(lo, hi)); }
    if (r() < 0.09) add(d, pick(["Lumen Goods", "Bookbarn", "Hardware Hollow", "Thread & Co."]), "shopping", -between(14, 126));
    if (r() < 0.035) { const [who, lo, hi] = pick([["Fieldgate Auto Care", 38, 88], ["Tread & Axle Tires", 25, 70]]); add(d, who, "car", -between(lo, hi)); }
  }
  // one month with a trip, one with a bigger purchase
  if (seed % 4 === 1) { add(14, "Coastline Air", "travel", -286.4); add(22, "Harbor Inn", "travel", -214.0); add(23, "Pier Kitchen", "dining", -61.2); }
  if (seed % 4 === 2) add(18, "Lumen Goods", "shopping", -189.0, { note: "Desk lamp" });

  // added since, and last, so the figures above don't change with them: to savings on each payday,
  // a tank of gas about once a week, and yoga on Tuesdays
  for (const d of PAYDAYS) add(d, "To Larkspur Savings", "transfer", -GOAL.payday, { note: "Rainy day fund" });
  for (let d = 2 + Math.floor(r() * 5); d <= days; d += 6 + Math.floor(r() * 4)) add(d, pick(["Fuel Stop", "Juniper Gas"]), "gas", -between(29, 46));
  for (let d = 1; d <= days; d++) if (new Date(year, month, d).getDay() === 2) add(d, "Quiet Hour Yoga", "fitness", -18);

  return out;
}

// The first days of a month have little in them (often just the rent), so for the first week
// the mosaic opens on last month (`openingMonth`); the current month is still one tap away.
const EARLY_DAYS = 7;
export const openingMonth = (months) => (months[0].early ? 1 : 0);

// The current month (so far) and the three before it, newest first. `recat` (the preview's own
// category changes, store.js: payment reference → category) is applied to the payments.
export function buildMonths(today = new Date(), recat = {}) {
  const months = [];
  for (let k = 0; k < 4; k++) {
    const d = new Date(today.getFullYear(), today.getMonth() - k, 1);
    const y = d.getFullYear(), m = d.getMonth();
    const until = k === 0 ? today.getDate() : 31;
    months.push({
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      year: y, month: m, current: k === 0, early: k === 0 && until <= EARLY_DAYS, until,
      label: d.toLocaleString("en-US", { month: "long" }),
      short: d.toLocaleString("en-US", { month: "short" }),
      tx: monthOf(y, m, until, y * 12 + m, k),
    });
  }
  // the card is paid in full from checking each month: last month's card spending (the oldest
  // month's predecessor isn't generated, so it uses a typical figure)
  months.forEach((mo, k) => {
    if (PAY_CARD_DAY > mo.until) return;
    const prev = months[k + 1];
    const owed = prev ? cardSpend(prev) : 1268.4;
    mo.tx.push({ date: new Date(mo.year, mo.month, PAY_CARD_DAY, 9, 5), merchant: "Fernway Card payment", category: "transfer", amount: -owed, note: "Paid in full", account: "checking", recurring: true });
  });
  for (const mo of months) {
    for (const t of mo.tx) { const c = recat[refOf(t)]; if (c && CATEGORY[c] && t.category !== "transfer" && t.amount < 0) { t.was = t.category; t.category = c; } }
    mo.tx.sort((a, b) => b.date - a.date);
  }
  return months;
}
const cardSpend = (month) => cents(month.tx.reduce((s, t) => s + (t.account === "card" ? -t.amount : 0), 0));

// Spending by category for one month: [{ id, name, total, count, share, merchants }], largest first.
export function spendByCategory(month) {
  const by = {};
  for (const t of month.tx) {
    if (t.amount >= 0 || t.category === "transfer") continue;
    const c = (by[t.category] ??= { id: t.category, total: 0, count: 0, merchants: {} });
    c.total += -t.amount; c.count++;
    c.merchants[t.merchant] = (c.merchants[t.merchant] || 0) + -t.amount;
  }
  const list = Object.values(by).map((c) => ({
    ...c, total: cents(c.total), name: CATEGORY[c.id]?.name ?? c.id,
    merchants: Object.entries(c.merchants).map(([name, total]) => ({ name, total: cents(total) })).sort((a, b) => b.total - a.total),
  }));
  const sum = list.reduce((s, c) => s + c.total, 0);
  return list.map((c) => ({ ...c, share: sum ? c.total / sum : 0 })).sort((a, b) => b.total - a.total);
}

// spending (transfers to people aren't spending)
export const totalOut = (month) => cents(month.tx.reduce((s, t) => s + (t.amount < 0 && t.category !== "transfer" ? -t.amount : 0), 0));
export const totalIn = (month) => cents(month.tx.reduce((s, t) => s + (t.amount > 0 ? t.amount : 0), 0));

// Balances today. Checking: an opening balance plus everything through it since. The card: what's
// been spent on it since it was last paid (this month, plus last month's until the payment day).
export function balances(months, today = new Date()) {
  const opening = 3612.4;
  const checking = months.reduce((s, m) => s + m.tx.reduce((a, t) => a + (t.account === "checking" ? t.amount : 0), 0), 0);
  const card = cardSpend(months[0]) + (today.getDate() < PAY_CARD_DAY && months[1] ? cardSpend(months[1]) : 0);
  return { checking: cents(opening + checking), savings: GOAL.saved, card: cents(-card) };
}
export const nextCardDue = (today = new Date()) => {
  const d = new Date(today.getFullYear(), today.getMonth(), PAY_CARD_DAY);
  return today.getDate() < PAY_CARD_DAY ? d : new Date(today.getFullYear(), today.getMonth() + 1, PAY_CARD_DAY);
};

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const USD0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (n, { whole = false, sign = false } = {}) => {
  const s = (whole ? USD0 : USD).format(Math.abs(n));
  return n < 0 ? `−${s}` : sign && n > 0 ? `+${s}` : s;
};

export const dayLabel = (d, today = new Date()) => {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((b - a) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric" });
};

// A month cut to its first `day` days, so a month "so far" is compared with the same days of the
// one before (not with all of it). `range` is how to name it: "Nov 1–14".
export function firstDays(month, day) {
  const len = new Date(month.year, month.month + 1, 0).getDate();
  const d = Math.min(day, len);
  return { ...month, tx: month.tx.filter((t) => t.date.getDate() <= d), range: d === len ? month.label : `${month.short} 1–${d}` };
}

// What's coming out (and in) next: each bill and payday's next date after today, soonest first.
// Amounts that vary use the last one paid. `months` gives the last amounts; `today` the start.
// The next date after today that falls on day `day` of a month (the month's last day if it's shorter).
export function nextDate(day, today = new Date()) {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let k = 0; k < 2; k++) {
    const len = new Date(t.getFullYear(), t.getMonth() + k + 1, 0).getDate();
    const d = new Date(t.getFullYear(), t.getMonth() + k, Math.min(day, len));
    if (d > t) return d;
  }
  return null;
}

export function upcoming(months, today = new Date(), count = 5) {
  const all = months.flatMap((m) => m.tx);
  const next = (day) => nextDate(day, today);
  const items = [
    ...BILLS.map((b) => {
      const last = all.find((t) => t.merchant === b.merchant);
      return { date: next(b.day), merchant: b.merchant, category: b.category, amount: -(last ? -last.amount : b.amount ?? b.range[0]), estimate: !!b.range };
    }),
    ...PAYDAYS.map((d) => ({ date: next(d), merchant: EMPLOYER, category: "income", amount: PAY, note: "Payday" })),
    // the card, paid in full: last month's spending before the payment day, else this month's so far (an estimate)
    ...(months[1] ? [today.getDate() < PAY_CARD_DAY
      ? { date: nextCardDue(today), merchant: "Fernway Card payment", category: "transfer", amount: -cardSpend(months[1]), note: "Paid in full" }
      : { date: nextCardDue(today), merchant: "Fernway Card payment", category: "transfer", amount: -cardSpend(months[0]), note: "Paid in full", estimate: true }] : []),
  ];
  return items.filter((i) => i.date).sort((a, b) => a.date - b.date || a.amount - b.amount).slice(0, count);
}

// A stable reference for a payment (shown on its details): from its date, merchant and amount.
export function refOf(t) {
  if (t.ref) return t.ref;
  let h = 2166136261;
  for (const ch of `${t.date.getTime()}|${t.merchant}|${t.amount}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `TL-${(h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}

// "Today", "Tomorrow", "Yesterday", else "Mon, Dec 15" (with non-breaking spaces, so a narrow row can't split it).
export const shortDay = (d, today = new Date()) => {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((a - b) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric" }).replaceAll(" ", "\u00A0");
};

// ---- budgets
// How far through a month we are (1 for a finished month).
export const monthFraction = (month, today = new Date()) =>
  month.current ? Math.min(1, today.getDate() / new Date(month.year, month.month + 1, 0).getDate()) : 1;

// Pace only makes sense for everyday spending: rent, bills and subscriptions land on fixed days. An
// everyday category can hold one of those too (the gym, in Fitness): it counts in full, whatever the
// day, and only the rest of that budget is spread over the month (`set` below).
export const PACED = CARD_CATEGORIES;

// One row per category with a budget: spent, left, and a status — "over" (past the budget),
// "ahead" (an everyday category spending faster than the month is passing, by 10% and $5),
// "paid" (a fixed one — rent, bills, subscriptions — paid in full for the month), or "ok".
export function budgetRows(month, budgets, today = new Date()) {
  const spent = Object.fromEntries(spendByCategory(month).map((c) => [c.id, c.total]));
  const f = monthFraction(month, today);
  return CATEGORIES.map((c) => {
    const budget = budgets[c.id] ?? 0, s = spent[c.id] || 0, everyday = PACED.has(c.id);
    const setPaid = everyday ? month.tx.reduce((a, t) => a + (t.recurring && t.category === c.id ? -t.amount : 0), 0) : 0;
    const set = everyday ? Math.max(setPaid, BILLS.reduce((a, b) => a + (b.category === c.id ? b.amount ?? b.range[1] : 0), 0)) : 0;
    const due = set + Math.max(0, budget - set) * f;     // what the budget allows by today
    const status = s > budget + 0.005 ? "over" : everyday ? (f < 1 && s > due * 1.1 + 5 ? "ahead" : "ok") : s > 0 && budget - s < 1 ? "paid" : "ok";
    return { id: c.id, name: c.name, icon: c.icon, budget, spent: s, left: cents(budget - s), set, setPaid, pace: everyday ? Math.min(1, due / (budget || 1)) : null, status };
  }).filter((r) => r.budget > 0 || r.spent > 0);
}

// How far over a budget is, in whole dollars rounded up (never "$0 over"); the same everywhere it's shown.
export const overBy = (row) => `${money(Math.max(1, Math.ceil(-row.left)), { whole: true })} over`;

// The month in two parts: everyday spending (paced to the day) and the fixed part (rent, bills,
// subscriptions, the gym's fee included), which lands on set days and is only "over" if a bill costs
// more than planned.
export function budgetSplit(rows) {
  const sum = (list, k) => list.reduce((s, r) => s + r[k], 0);
  const every = rows.filter((r) => PACED.has(r.id)), fixed = rows.filter((r) => !PACED.has(r.id));
  return {
    everyday: { spent: cents(sum(every, "spent") - sum(every, "setPaid")), budget: sum(every, "budget") - sum(every, "set") },
    fixed: { spent: cents(sum(fixed, "spent") + sum(every, "setPaid")), budget: sum(fixed, "budget") + sum(every, "set") },
  };
}

// A suggested budget: the average of the full months, rounded up to the next $10 (rent: exact).
export function suggestBudget(months, id) {
  const full = months.filter((m) => !m.current);
  if (!full.length) return 0;
  const avg = full.reduce((s, m) => s + (spendByCategory(m).find((c) => c.id === id)?.total || 0), 0) / full.length;
  return id === "housing" ? Math.round(avg) : Math.ceil(avg / 10) * 10;
}

// ---- recurring: bills and subscriptions, found in the payments
// Each BILLS entry with its last amount, what it costs a year, its next date, and — when the
// price went up within the four months — the old price and the month it changed.
export function recurring(months, today = new Date()) {
  const all = months.flatMap((m) => m.tx).filter((t) => t.recurring).sort((a, b) => a.date - b.date);
  return BILLS.map((b) => {
    const paid = all.filter((t) => t.merchant === b.merchant);
    const last = paid[paid.length - 1];
    const amount = last ? -last.amount : b.amount ?? b.range[0];
    let rise = null;
    if (!b.range && paid.length > 1 && -paid[0].amount < amount - 0.005) {
      const first = paid.find((t) => -t.amount >= amount - 0.005);
      rise = { from: -paid[0].amount, since: first.date.toLocaleString("en-US", { month: "long" }) };
    }
    return { ...b, amount, year: cents(amount * 12), next: nextDate(b.day, today), estimate: !!b.range, rise, count: paid.length };
  }).sort((a, b) => a.next - b.next);
}

// A month of what repeats, for Recurring's calendar: this month (offset 0) or the next (1). Each
// bill, subscription, payday and the card payment on its day, `paid` with the amount that went
// through, else what's expected (`estimate` when it varies).
export function calendarMonth(months, today = new Date(), offset = 0) {
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const now = offset === 0 ? months[0].tx : [];
  const known = Object.fromEntries(recurring(months, today).map((r) => [r.merchant, r]));
  const cardDue = offset === 0 ? (months[1] ? cardSpend(months[1]) : 0) : cardSpend(months[0]);
  const items = [
    ...BILLS.map((b) => ({ day: b.day, merchant: b.merchant, category: b.category, sub: b.sub, amount: -known[b.merchant].amount, estimate: !!b.range })),
    ...PAYDAYS.map((d) => ({ day: d, merchant: EMPLOYER, category: "income", amount: PAY, estimate: false })),
    { day: PAY_CARD_DAY, merchant: "Fernway Card payment", category: "transfer", amount: -cardDue, estimate: offset > 0 },
  ].map((i) => {
    const day = Math.min(i.day, len);
    const tx = now.find((t) => t.merchant === i.merchant && t.date.getDate() === i.day);
    return { ...i, day, amount: tx ? tx.amount : i.amount, paid: !!tx, estimate: i.estimate && !tx };
  }).sort((a, b) => a.day - b.day);
  return { label: first.toLocaleString("en-US", { month: "long" }), year: first.getFullYear(), month: first.getMonth(), len, lead: first.getDay(), today: offset === 0 ? today.getDate() : null, items };
}
