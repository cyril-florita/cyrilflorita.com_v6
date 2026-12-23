"use client";

import { useEffect, useState } from "react";
import { PRICE } from "./data";
import { Icon } from "./ui";

// The landing page's small client pieces: the pricing card with its monthly/yearly switch, and
// the scroll reveal.

export function PricingCard({ href }) {
  const [yearly, setYearly] = useState(true);
  const save = Math.round((1 - PRICE.year / (PRICE.month * 12)) * 100);
  return (
    <div className="tl-price-card">
      <div className="tl-seg" role="group" aria-label="Billing">
        <button type="button" className={`tl-seg-btn${!yearly ? " is-on" : ""}`} aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" className={`tl-seg-btn${yearly ? " is-on" : ""}`} aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly · save {save}%</button>
      </div>
      <p className="tl-price" aria-live="polite">
        <strong>${yearly ? PRICE.year : PRICE.month}</strong>
        <span>{yearly ? `a year, $${PRICE.year / 12} a month` : "a month"}</span>
      </p>
      <p className="tl-price-trial">{PRICE.trialDays} days free. We remind you three days before it ends.</p>
      <ul className="tl-price-list">
        {["Every account in one place", "Your month as a mosaic", "Budgets paced to the day", "Bills and subscriptions, found for you", "Savings goals", "No ads, and your data is never sold"].map((x) => (
          <li key={x}><Icon name="check" size={18} />{x}</li>
        ))}
      </ul>
      <a href={href} className="tl-btn tl-btn-primary tl-btn-lg tl-btn-block">Start your free trial <Icon name="arrow" size={18} /></a>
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
