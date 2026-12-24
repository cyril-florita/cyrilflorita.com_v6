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

// Phones and tablets: a page's bars slide away on the way down and return on the way up (`.tl.is-scroll-hidden`),
// near the top, and when the keyboard reaches them; with `atEnd`, at the end of the page too. `bar` is the top one.
export function hideOnScroll(bar, { atEnd = false } = {}) {
  const root = bar.closest(".tl"), show = (y) => { root.classList.remove("is-scroll-hidden"); last = y; };
  let last = Math.max(0, scrollY);
  const update = () => {
    const y = Math.max(0, scrollY), held = bar.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    if (y < 96 || held || (atEnd && y > document.documentElement.scrollHeight - innerHeight - 8)) return show(y);
    if (Math.abs(y - last) < 8) return;              // jitter: keep the anchor until a real move
    root.classList.toggle("is-scroll-hidden", y > last);
    last = y;
  };
  update();
  addEventListener("scroll", update, { passive: true });
  bar.addEventListener("focusin", update);
  return () => { removeEventListener("scroll", update); bar.removeEventListener("focusin", update); root.classList.remove("is-scroll-hidden"); };
}

// Back to the top: a small tile of glass at the bottom right, once the page is well under way: past the
// element with the id `after` (on the landing, the story, whose scenes it would sit on), or a screen
// and a half down. Where there's no room beside the text (.tl-totop in tessel.css) it shows only on the
// way up, as the landing's top bar does on phones, and at the end of the page (is-up).
export function ToTop({ after }) {
  const [on, setOn] = useState(false);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const el = after ? document.getElementById(after) : null;
    let last = scrollY;
    const read = () => {
      const y = scrollY, end = document.documentElement.scrollHeight - innerHeight;
      setOn(el ? el.getBoundingClientRect().top < innerHeight / 2 : y > innerHeight * 1.5);
      if (Math.abs(y - last) < 8) return;              // jitter, as in hideOnScroll
      setUp(y < last || y > end - innerHeight / 2);
      last = y;
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [after]);
  const go = () => {
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    document.getElementById("main")?.focus({ preventScroll: true });
  };
  return <button type="button" className={`tl-totop${on ? " is-on" : ""}${up ? " is-up" : ""}`} onClick={go} aria-label="Back to top"><Icon name="top" /></button>;
}

// Wide enough for a details pane beside the list (the app's desktop layout; app.css uses the same width).
const WIDE = "(min-width: 1100px)";
const onWide = (f) => { const m = matchMedia(WIDE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export const useWide = () => useSyncExternalStore(onWide, () => matchMedia(WIDE).matches, () => false);
