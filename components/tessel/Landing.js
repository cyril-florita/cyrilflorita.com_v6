"use client";

import { useEffect, useState } from "react";
import { TesselCard } from "./CardFace";
import { Icon } from "./ui";

// The landing page's small client pieces: a card you can freeze, and the scroll reveal.

export function CardDemo() {
  const [frozen, setFrozen] = useState(false);
  return (
    <div className="tl-card-demo">
      <TesselCard frozen={frozen} />
      <button type="button" className={`tl-btn ${frozen ? "tl-btn-primary" : "tl-btn-ghost"}`} aria-pressed={frozen} onClick={() => setFrozen(!frozen)}>
        <Icon name="snow" size={18} /> {frozen ? "Unfreeze the card" : "Freeze the card"}
      </button>
      <p className="tl-sr" role="status">{frozen ? "Card frozen." : ""}</p>
    </div>
  );
}

// Pieces marked data-reveal fade and rise as they scroll in; only those starting below the
// first screen are hidden, and only once this runs (no-JS and reduced motion show everything).
export function Reveal() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll(".tl [data-reveal]")].filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
    els.forEach((el) => el.classList.add("is-pending"));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in"); io.unobserve(e.target);
        setTimeout(() => e.target.classList.remove("is-pending", "is-in"), 1400);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
