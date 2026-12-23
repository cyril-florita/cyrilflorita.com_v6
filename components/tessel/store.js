"use client";

import { useSyncExternalStore } from "react";
import { BILLS, BUDGETS, CATEGORY } from "./data";

// What you change in the preview, kept in this browser only (localStorage `tl-prefs`): budgets
// you set, payments you moved to another category (by reference), and subscriptions you marked
// to cancel. Every stored value is checked on read, so a hand-edited or stale entry can't break
// a page; anything unknown is dropped.

const KEY = "tl-prefs";
const EMPTY = { budgets: {}, recat: {}, cancel: [] };
const subs = new Set();
let cache = null;

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const SUBS = new Set(BILLS.filter((b) => b.category === "subscriptions").map((b) => b.merchant));

export function normalizePrefs(raw) {
  const out = { budgets: {}, recat: {}, cancel: [] };
  if (!raw || typeof raw !== "object") return out;
  if (raw.budgets && typeof raw.budgets === "object") {
    for (const [k, v] of Object.entries(raw.budgets)) if (own(BUDGETS, k) && Number.isFinite(v) && v >= 0 && v <= 100000) out.budgets[k] = Math.round(v);
  }
  if (raw.recat && typeof raw.recat === "object") {
    for (const [k, v] of Object.entries(raw.recat)) if (/^TL-[0-9A-Z]{7}$/.test(k) && typeof v === "string" && own(CATEGORY, v)) out.recat[k] = v;
  }
  if (Array.isArray(raw.cancel)) out.cancel = [...new Set(raw.cancel.filter((m) => typeof m === "string" && SUBS.has(m)))];
  return out;
}

function read() {
  if (cache) return cache;
  try { cache = normalizePrefs(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { cache = { ...EMPTY }; }
  return cache;
}
function write(next) {
  cache = normalizePrefs(next);
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
  subs.forEach((f) => f());
}
const subscribe = (f) => {
  subs.add(f);
  const onStorage = (e) => { if (e.key === KEY) { cache = null; f(); } };
  window.addEventListener("storage", onStorage);
  return () => { subs.delete(f); window.removeEventListener("storage", onStorage); };
};

export const usePrefs = () => useSyncExternalStore(subscribe, read, () => EMPTY);
// the budgets in use: the defaults with your changes over them
export const budgetsOf = (prefs) => ({ ...BUDGETS, ...prefs.budgets });

export const setBudget = (id, amount) => write({ ...read(), budgets: { ...read().budgets, [id]: amount } });
export const setCategory = (ref, category, original) => {
  const recat = { ...read().recat };
  if (category === original) delete recat[ref]; else recat[ref] = category;
  write({ ...read(), recat });
};
export const toggleCancel = (merchant) => {
  const c = read().cancel;
  write({ ...read(), cancel: c.includes(merchant) ? c.filter((m) => m !== merchant) : [...c, merchant] });
};
export const resetPrefs = () => write(EMPTY);
export const hasPrefs = (p) => Object.keys(p.budgets).length + Object.keys(p.recat).length + p.cancel.length > 0;
