// Tessel's sample data: one person's account over the current month and the three before it.
// Generated from a fixed seed per month, so every visit sees the same figures (dates are
// relative to today, in local time). Every merchant, employer and figure is invented.

export const CATEGORIES = [
  { id: "housing", name: "Housing", short: "Housing", icon: "home" },
  { id: "groceries", name: "Groceries", short: "Grocery", icon: "basket" },
  { id: "dining", name: "Eating out", short: "Dining", icon: "cup" },
  { id: "transport", name: "Getting around", short: "Transit", icon: "car" },
  { id: "shopping", name: "Shopping", short: "Shops", icon: "bag" },
  { id: "bills", name: "Bills", short: "Bills", icon: "bolt" },
  { id: "subscriptions", name: "Subscriptions", short: "Subs", icon: "repeat" },
  { id: "health", name: "Health", short: "Health", icon: "heart" },
  { id: "travel", name: "Travel", short: "Travel", icon: "plane" },
];
export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
// money sent to a person: off the balance and in Activity, but not spending, so not in the mosaic
export const TRANSFER = { id: "transfer", name: "Sent", icon: "send" };

// people you can send to in the preview (invented)
export const CONTACTS = [
  { id: "jordan", name: "Jordan Kim", handle: "@jordankim", tone: "dining" },
  { id: "priya", name: "Priya Shah", handle: "@priya.s", tone: "groceries" },
  { id: "sam", name: "Sam Whitfield", handle: "@samw", tone: "transport" },
  { id: "maya", name: "Maya Lopez", handle: "@mayalopez", tone: "shopping" },
  { id: "noah", name: "Noah Bennett", handle: "@noahb", tone: "subscriptions" },
];
export const SEND_LIMIT = 2000;

export const ACCOUNT = {
  holder: "Alex Rivera",
  first: "Alex",
  number: "•••• 4821",
  card: { last4: "5556", number: "4000 0566 5566 5556", expires: "08/29", network: "Debit" },   // Stripe's public debit test number
};

export const GOAL = { name: "Rainy day fund", saved: 3240, target: 5000, roundUps: 18.42 };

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
function monthOf(year, month, untilDay, seed) {
  const r = rng(seed);
  const days = new Date(year, month + 1, 0).getDate();
  const last = Math.min(days, untilDay);
  const out = [];
  const add = (day, merchant, category, amount, extra = {}) => {
    if (day < 1 || day > last) return;
    const hour = 7 + Math.floor(r() * 14), min = Math.floor(r() * 60);
    out.push({ date: new Date(year, month, day, hour, min), merchant, category, amount: cents(amount), ...extra });
  };
  const pick = (list) => list[Math.floor(r() * list.length)];
  const between = (lo, hi) => lo + r() * (hi - lo);

  // money in
  add(1, "Orchard Studio", "income", 2480, { note: "Payroll" });
  add(15, "Orchard Studio", "income", 2480, { note: "Payroll" });
  if (seed % 3 === 0) add(9, "Jordan K.", "income", 42.5, { note: "Paid you back for dinner" });

  // fixed
  add(1, "Parkline Apartments", "housing", -1850, { recurring: true });
  add(4, "Valley Power & Light", "bills", -between(68, 112), { recurring: true });
  add(6, "Clearwave Internet", "bills", -59.99, { recurring: true });
  add(11, "Mobile plan · Relay", "bills", -45, { recurring: true });
  add(3, "StreamBox", "subscriptions", -15.99, { recurring: true });
  add(8, "Tunely", "subscriptions", -10.99, { recurring: true });
  add(12, "Cloudnest storage", "subscriptions", -2.99, { recurring: true });
  add(2, "Peak Fitness", "subscriptions", -39, { recurring: true });
  add(20, "Daily Ledger", "subscriptions", -6, { recurring: true });

  // everyday
  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, month, d).getDay();
    if (dow === 6 || (dow === 3 && r() < 0.6)) add(d, pick(["Greenleaf Market", "Corner Grocer", "Fieldstone Foods"]), "groceries", -between(24, 138));
    if (r() < 0.32) add(d, pick(["Third Street Coffee", "Luna Taqueria", "Noodle Bar 88", "Olive & Ash", "Sunday Bakery", "Brick Oven Pizza"]), "dining", -between(5.5, 58));
    if (r() < 0.16) add(d, pick(["Fuel Stop", "Metro card reload", "Zipp Rides"]), "transport", -between(9, 54));
    if (r() < 0.09) add(d, pick(["Lumen Goods", "Bookbarn", "Hardware Hollow", "Thread & Co."]), "shopping", -between(14, 126));
    if (r() < 0.035) add(d, pick(["Oak Street Pharmacy", "Bright Smile Dental"]), "health", -between(12, 95));
  }
  // one month with a trip, one with a bigger purchase
  if (seed % 4 === 1) { add(14, "Coastline Air", "travel", -286.4); add(22, "Harbor Inn", "travel", -214.0); add(23, "Pier Kitchen", "dining", -61.2); }
  if (seed % 4 === 2) add(18, "Lumen Goods", "shopping", -189.0, { note: "Desk lamp" });

  return out;
}

// The first days of a month have little in them (often just the rent), so for the first week
// the mosaic opens on last month (`openingMonth`); the current month is still one tap away.
const EARLY_DAYS = 7;
export const openingMonth = (months) => (months[0].early ? 1 : 0);

// The current month (so far) and the three before it, newest first. `sent` (the preview's own
// transfers, store.js) are added to their month as category "transfer".
export function buildMonths(today = new Date(), sent = []) {
  const months = [];
  for (let k = 0; k < 4; k++) {
    const d = new Date(today.getFullYear(), today.getMonth() - k, 1);
    const y = d.getFullYear(), m = d.getMonth();
    const until = k === 0 ? today.getDate() : 31;
    const mine = sent.map((p) => ({ date: new Date(p.at), merchant: p.to, category: "transfer", amount: -p.amount, note: p.note || "Sent with Tessel", ref: p.ref }))
      .filter((t) => t.date.getFullYear() === y && t.date.getMonth() === m);
    const tx = [...monthOf(y, m, until, y * 12 + m), ...mine].sort((a, b) => b.date - a.date);
    months.push({
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      year: y, month: m, current: k === 0, early: k === 0 && until <= EARLY_DAYS,
      label: d.toLocaleString("en-US", { month: "long" }),
      short: d.toLocaleString("en-US", { month: "short" }),
      tx,
    });
  }
  return months;
}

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

// The balance today: an opening balance plus everything since.
export function balanceOf(months) {
  const opening = 3612.4;
  const net = months.reduce((s, m) => s + m.tx.reduce((a, t) => a + t.amount, 0), 0);
  return cents(opening + net);
}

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
