"use client";

import { useEffect, useRef } from "react";

// The closing band's picture: the mark's four tiles turn over once as the band comes into view,
// and again whenever the page changes between light and dark (each mode has its own clip, in its
// own light, so the words beside it always sit on the same ground). The still underneath, set in
// landing3d.css, is the turn's last frame: that's what reduced motion and no-JS see.

const SRC = "/build/tessel/landing/";

export default function TurnBand() {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current, root = el.closest("[data-tl-mode]");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tall = matchMedia("(max-width: 700px)"), clips = Object.fromEntries([...el.querySelectorAll("video")].map((v) => [v.dataset.mode, v]));
    const mode = () => (root?.getAttribute("data-tl-mode") === "light" ? "day" : "night");
    let near = false, here = false, turned = null;
    const load = (v) => {
      const name = `${SRC}band-${tall.matches ? "tall-" : ""}${v.dataset.mode}`;
      if (v.dataset.name === name) return;
      v.dataset.name = name; v.poster = `${name}-start.webp`; v.src = `${name}.mp4`; v.load();
    };
    const turn = () => {
      const m = mode(), v = clips[m];
      if (near || here) load(v); // a jump to the end can bring it into view first; loading after play() would cancel it
      for (const c of Object.values(clips)) if (c !== v) c.pause();
      if (!here || turned === m) return;
      turned = m; v.currentTime = 0; v.play().catch(() => {});
    };
    const ahead = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; ahead.disconnect(); turn(); } }, { rootMargin: "900px 0px" });
    const seen = new IntersectionObserver(([e]) => { here = e.intersectionRatio >= 0.5; turn(); }, { threshold: [0, 0.5] });
    const mo = new MutationObserver(turn);
    ahead.observe(el); seen.observe(el);
    // the other mode's clip waits until the first has played, so a switch has it ready
    const both = () => Object.values(clips).forEach(load);
    for (const v of Object.values(clips)) v.addEventListener("ended", both, { once: true });
    if (root) mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
    const resized = () => { if (near || here) { turned = null; turn(); } };
    tall.addEventListener("change", resized);
    return () => { ahead.disconnect(); seen.disconnect(); mo.disconnect(); tall.removeEventListener("change", resized); };
  }, []);
  return (
    <div className="o3-turn" ref={box} aria-hidden="true">
      {["day", "night"].map((m) => <video key={m} data-mode={m} className={`is-${m}`} muted playsInline preload="none" tabIndex={-1} />)}
    </div>
  );
}
