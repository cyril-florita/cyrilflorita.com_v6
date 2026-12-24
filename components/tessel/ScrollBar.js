"use client";
import { useEffect, useRef } from "react";

// The blue scroll bar on phones and tablets (the user, 2026-12-24). On a computer the browser's own bar is styled
// (tessel.css), but touch screens draw theirs over the page and ignore styles, so this one stands in for it: the
// same 6px pill in the same blue, always there while the page scrolls. It only shows where you are; it takes no
// taps, and it's nothing to a screen reader. The system's own bar is hidden while this one is on (tessel.css).
export default function ScrollBar() {
  const ref = useRef(null);
  useEffect(() => {
    const track = ref.current, thumb = track.firstChild, page = document.documentElement, touch = matchMedia("(pointer: coarse)");
    let raf = 0, was = "";
    const draw = () => {
      raf = 0;
      const seen = innerHeight, all = page.scrollHeight, on = touch.matches && all > seen + 1;      // a bar of its own width: a mouse's
      track.classList.toggle("is-on", on);
      if (!on) return;
      const room = track.clientHeight, size = Math.max(48, Math.round((room * seen) / all)), at = Math.min(1, Math.max(0, scrollY / (all - seen)));
      const now = `${size}px|translateY(${((room - size) * at).toFixed(1)}px)`;
      if (now !== was) [thumb.style.height, thumb.style.transform] = (was = now).split("|");
    };
    const ask = () => { raf ||= requestAnimationFrame(draw); };
    draw();
    const ro = new ResizeObserver(ask); ro.observe(document.body);       // the page grew or shrank: another screen, a list that opened
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); touch.addEventListener("change", ask);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("scroll", ask); removeEventListener("resize", ask); touch.removeEventListener("change", ask); };
  }, []);
  return <div className="tl-scrollbar" ref={ref} aria-hidden="true"><span /></div>;
}
