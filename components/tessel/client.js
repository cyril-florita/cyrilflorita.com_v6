"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { buildMonths } from "./data";
import { usePrefs } from "./store";
import { Icon } from "./ui";

// Light/dark: `data-tl-mode` on the .tl root, saved as `tl-mode`, applied before first paint by
// the layout's inline script (dark unless light was saved). Several toggles on one page stay in step (they read the attribute).
export function flipMode() {
  const root = document.querySelector(".tl");
  const next = (root?.getAttribute("data-tl-mode") || "dark") === "dark" ? "light" : "dark";
  const apply = () => { root?.setAttribute("data-tl-mode", next); try { localStorage.setItem("tl-mode", next); } catch {} };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
  else apply();
}
export function ModeToggle({ className = "" }) {
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const root = document.querySelector(".tl");
    const read = () => setMode(root?.getAttribute("data-tl-mode") || "dark");
    read();
    const mo = new MutationObserver(read);
    if (root) mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
    return () => mo.disconnect();
  }, []);
  const dark = mode === "dark";
  return (
    <button type="button" className={`tl-icon-btn tl-mode ${className}`} onClick={flipMode}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={dark}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

// The sample months, built once per page in the browser (they're relative to today, so the
// server never renders them: the static export would freeze its build date). Category changes
// made in the preview (store.js) are applied.
let TODAY = null;
const getToday = () => (TODAY ??= new Date());
const getServerToday = () => null;
const subscribe = () => () => {};
// `plain`: without them (the landing's story, whose words depend on the sample figures).
const NONE = {};
export function useMonths({ plain = false } = {}) {
  const today = useSyncExternalStore(subscribe, getToday, getServerToday);
  const prefs = usePrefs();
  const recat = plain ? NONE : prefs.recat;
  return useMemo(() => (today ? buildMonths(today, recat) : null), [today, recat]);
}
