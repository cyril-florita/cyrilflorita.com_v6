"use client";

import { useEffect, useRef } from "react";

// A silent clip over its own still, playing round and round while it's on screen: the logo beside the
// footer's call to action (TurnBand) and the app in its window (AppWindow). It loads as it gets close and
// pauses once it's gone. The still is what reduced motion, no JavaScript, and a browser that won't play it
// (a phone saving power, say) show, so it has to match the clip where the clip rests.
//
// There's one clip per mode and CSS hides the other, which an observer sees as off screen. Switching modes
// carries on where the other clip of its `group` was. `phone` is the clip up to 700px; with `poster` the
// clip's first frame (`-start.webp`) covers the still until it plays.

const latest = {};       // group: the clip that played last

export default function LoopClip({ group, src, phone, poster = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = ref.current, narrow = matchMedia("(max-width: 700px)");
    let near = false, here = false;
    const show = (on) => v.classList.toggle("is-on", on);
    const run = () => {
      if (!near && !here) return;
      const name = narrow.matches ? phone : src, other = latest[group] !== v && latest[group];
      // a jump down the page can bring it into view before it was near; loading after play() would cancel it
      if (v.dataset.name !== name) {
        v.dataset.name = name; show(false);
        if (poster && !other) { v.poster = `${name}-start.webp`; show(true); } else v.removeAttribute("poster");
        v.src = `${name}.mp4`; v.load();
      }
      if (!here) return v.pause();
      if (other) { show(false); v.currentTime = other.currentTime; }
      latest[group] = v;
      v.play().catch((e) => { if (e.name !== "AbortError") show(false); });
    };
    const playing = () => show(true), failed = () => show(false);
    const ahead = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; ahead.disconnect(); run(); } }, { rootMargin: "900px 0px" });
    // starts once a good part of it shows, stops when none does
    const seen = new IntersectionObserver(([e]) => { const now = e.isIntersecting && (here || e.intersectionRatio >= 0.4); if (now !== here) { here = now; run(); } }, { threshold: [0, 0.4] });
    ahead.observe(v.parentElement); seen.observe(v.parentElement);
    v.addEventListener("playing", playing); v.addEventListener("error", failed); narrow.addEventListener("change", run);
    return () => { ahead.disconnect(); seen.disconnect(); v.pause(); if (latest[group] === v) delete latest[group]; v.removeEventListener("playing", playing); v.removeEventListener("error", failed); narrow.removeEventListener("change", run); };
  }, [group, src, phone, poster]);
  return <video ref={ref} className="tl-loop" muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />;
}
