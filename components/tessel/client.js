"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { buildMonths } from "./data";
import { useSent } from "./store";
import { Icon } from "./ui";

// Light/dark: `data-tl-mode` on the .tl root, saved as `tl-mode`, applied before first paint by
// the layout's inline script. Several toggles on one page stay in step (they read the attribute).
export function ModeToggle({ className = "" }) {
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const root = document.querySelector(".tl");
    const read = () => setMode(root?.getAttribute("data-tl-mode") || "light");
    read();
    const mo = new MutationObserver(read);
    if (root) mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
    return () => mo.disconnect();
  }, []);
  const flip = () => {
    const root = document.querySelector(".tl");
    const next = (root?.getAttribute("data-tl-mode") || "light") === "dark" ? "light" : "dark";
    const apply = () => { root?.setAttribute("data-tl-mode", next); try { localStorage.setItem("tl-mode", next); } catch {} };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
    else apply();
  };
  const dark = mode === "dark";
  return (
    <button type="button" className={`tl-icon-btn tl-mode ${className}`} onClick={flip}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={dark}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

// The sample months, built once per page in the browser (they're relative to today, so the
// server never renders them: the static export would freeze its build date).
let TODAY = null;
const getToday = () => (TODAY ??= new Date());
const getServerToday = () => null;
const subscribe = () => () => {};
export function useMonths() {
  const today = useSyncExternalStore(subscribe, getToday, getServerToday);
  const sent = useSent();
  return useMemo(() => (today ? buildMonths(today, sent) : null), [today, sent]);
}
