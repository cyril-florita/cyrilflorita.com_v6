"use client";

import { useEffect, useRef } from "react";

// The closing band's picture: the mark's four tiles, at first as blue as the wall they're on, turn
// over once when the band comes into view and show the mark. The still underneath, set in
// landing3d.css, is the turn's last frame: it's what stays when the clip is over, and what reduced
// motion, no JavaScript, and a browser that won't play the clip show.

const SRC = "/build/tessel/landing/band";

export default function TurnBand() {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current, v = el.firstElementChild;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tall = matchMedia("(max-width: 700px)");
    let near = false, here = false, done = false;
    const finish = () => { done = true; el.classList.add("is-done"); };
    const turn = () => {
      if (done || !(near || here)) return;
      const name = `${SRC}${tall.matches ? "-tall" : ""}`;
      // a jump to the end can bring the band into view before it was near; loading after play() would cancel it
      if (v.dataset.name !== name) { v.dataset.name = name; v.poster = `${name}-start.webp`; v.src = `${name}.mp4`; v.load(); }
      if (here) v.play().catch((e) => { if (e.name !== "AbortError") finish(); });   // a phone saving power, say
    };
    const ahead = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; ahead.disconnect(); turn(); } }, { rootMargin: "900px 0px" });
    const seen = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.5) { here = true; seen.disconnect(); turn(); } }, { threshold: 0.5 });
    ahead.observe(el.parentElement); seen.observe(el.parentElement);
    v.addEventListener("ended", finish); v.addEventListener("error", finish); tall.addEventListener("change", turn);
    return () => { ahead.disconnect(); seen.disconnect(); v.removeEventListener("ended", finish); v.removeEventListener("error", finish); tall.removeEventListener("change", turn); };
  }, []);
  return <div className="o3-turn" ref={box} aria-hidden="true"><video muted playsInline preload="none" tabIndex={-1} /></div>;
}
