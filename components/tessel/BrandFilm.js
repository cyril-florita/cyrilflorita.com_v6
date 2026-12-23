"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flipMode } from "./client";
import { Icon } from "./ui";

// The brand page's two moving pieces, both rendered in Blender (scripts/tessel/brand_film.py):
// the film, and the tiles turning over with the page's light/dark mode.

const SRC = "/build/tessel/brand/";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Plays once when most of it is on screen, then rests on its last frame (the mark at night).
// Leaving the screen pauses it. Under reduced motion it waits for the button.
export function Film() {
  const ref = useRef(null);
  const [state, setState] = useState("idle"); // idle | playing | paused | ended
  const held = useRef(false);                 // paused by the visitor: don't restart it on scroll
  useEffect(() => {
    const v = ref.current;
    if (!v || reduced()) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.45) { if (!held.current && !v.ended) v.play().catch(() => {}); }
      else if (!v.paused && !v.ended) v.pause();
    }, { threshold: [0, 0.45] });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const press = () => {
    const v = ref.current;
    if (v.paused || v.ended) { held.current = false; if (v.ended) v.currentTime = 0; v.play().catch(() => {}); }
    else { held.current = true; v.pause(); }
  };
  return (
    <figure className="tb-film">
      <video ref={ref} src={`${SRC}film.mp4`} poster={`${SRC}film-poster.webp`} width="1920" height="1080" muted playsInline preload="metadata"
        aria-label="A silent film: blue and navy tiles fall onto pale plaster, rise, and sort into four blocks. Their seams close into Tessel’s mark, the name rises beside it, and the tiles turn over to white as day becomes night."
        onPlay={() => setState("playing")} onPause={(e) => setState(e.currentTarget.ended ? "ended" : "paused")} onEnded={() => setState("ended")} />
      <button type="button" className="tb-play" onClick={press}><span className={`tb-play-icon is-${state}`} aria-hidden="true" />{state === "playing" ? "Pause" : "Play"}<span className="tl-sr"> the film</span>{state === "ended" && " again"}</button>
    </figure>
  );
}

// The page's mode, read from the attribute every switch writes to.
const getMode = () => document.querySelector(".tl")?.getAttribute("data-tl-mode") || "dark";
const onMode = (cb) => {
  const mo = new MutationObserver(cb), root = document.querySelector(".tl");
  if (root) mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
  return () => mo.disconnect();
};

// Two short clips, one the reverse of the other. Whatever changes the mode (this button or the
// header's switch) plays the clip that ends in that mode. At rest on arrival it shows the first
// frame of the clip to come, which is the same picture, so nothing has to seek.
export function TurnOver() {
  const box = useRef(null);
  const shown = useRef(null);
  const mode = useSyncExternalStore(onMode, getMode, () => null);
  useEffect(() => {
    if (!mode || shown.current === mode) return;
    const first = !shown.current; shown.current = mode;
    const [toDay, toNight] = box.current.querySelectorAll("video");
    const v = mode === "dark" ? toNight : toDay, other = mode === "dark" ? toDay : toNight;
    const swap = (a, b) => { a.classList.add("is-on"); b.classList.remove("is-on"); b.pause(); };
    if (first || reduced()) { v.pause(); other.pause(); swap(other, v); return; }
    // a turn interrupted halfway goes back from where it was
    const midway = other.classList.contains("is-on") && other.currentTime > 0 && !other.ended;
    const at = midway ? Math.max(0, other.duration - other.currentTime) : 0;
    const go = () => { if (shown.current === mode) { swap(v, other); v.play().catch(() => {}); } };
    if (Math.abs(v.currentTime - at) < 0.01) go();
    else { v.addEventListener("seeked", go, { once: true }); v.currentTime = at; }
  }, [mode]);
  return (
    <div className="tb-turn" ref={box} data-mode={mode || undefined}>
      <video className="is-on" src={`${SRC}turn-day.mp4`} width="1600" height="900" muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      <video src={`${SRC}turn-night.mp4`} width="1600" height="900" muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      <button type="button" className="tl-btn tl-btn-primary tb-turn-btn" onClick={flipMode}>
        <Icon name={mode === "light" ? "moon" : "sun"} size={18} />Turn to {mode === "light" ? "night" : "day"}
      </button>
    </div>
  );
}
