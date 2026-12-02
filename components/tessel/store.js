"use client";

import { useSyncExternalStore } from "react";

// Payments "sent" in the preview, kept in this browser only (localStorage `tl-sent`) so the
// Send flow feels real: each one appears in Activity and comes off the balance. Nothing leaves
// the browser. Every stored value is checked on read, so a hand-edited or stale entry can't
// break a page.

const KEY = "tl-sent";
const subs = new Set();
let cache = null;

const valid = (p) =>
  p && typeof p === "object" && typeof p.to === "string" && p.to.length > 0 && p.to.length <= 60 &&
  Number.isFinite(p.amount) && p.amount > 0 && p.amount <= 10000 && Number.isFinite(p.at) &&
  (p.note === undefined || (typeof p.note === "string" && p.note.length <= 80)) &&
  (p.ref === undefined || typeof p.ref === "string");

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter(valid).slice(0, 50) : [];
  } catch { return []; }
}
const get = () => (cache ??= read());
const emit = () => subs.forEach((f) => f());
const write = (list) => { cache = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} emit(); };

const EMPTY = [];
export const useSent = () => useSyncExternalStore(
  (f) => { subs.add(f); return () => subs.delete(f); },
  get,
  () => EMPTY,
);

export function addSent({ to, amount, note }) {
  const ref = `TSL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const p = { to, amount: Math.round(amount * 100) / 100, at: Date.now(), ref, ...(note ? { note } : {}) };
  write([p, ...get()].slice(0, 50));
  return p;
}

export const resetSent = () => write([]);
