"use client";

import { useEffect, useRef, useState } from "react";
import { PRICE } from "./data";
import { Icon } from "./ui";

// The landing page's small client pieces: the nav, the phones' and tablets' bottom bar, the pricing
// card with its monthly/yearly switch, the scroll reveal, and what the top bar does on scroll.

// The page's sections. On phones the links are a second row that scrolls sideways when they don't
// fit (as in Hearthside), with a fade and a chevron at the edge that has more; the section on screen
// is marked, and its link scrolled into view.
const LINKS = [["app", "The App"], ["safe", "Accounts Safety"], ["pricing", "Pricing"], ["faq", "Questions"]];
export function LandingNav() {
  const strip = useRef(null);
  const [here, setHere] = useState(null);

  useEffect(() => {
    const ul = strip.current;
    const edges = () => {
      const start = ul.scrollLeft > 4, end = ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 4;
      for (const el of [ul, ul.parentElement]) { el.toggleAttribute("data-more-start", start); el.toggleAttribute("data-more-end", end); }
    };
    const ro = new ResizeObserver(edges);
    ro.observe(ul); ul.addEventListener("scroll", edges, { passive: true });
    const on = new Set();                              // the sections crossing a line 40% down the screen
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => on[e.isIntersecting ? "add" : "delete"](e.target.id));
      setHere(LINKS.findLast(([id]) => on.has(id))?.[0] ?? null);
    }, { rootMargin: "-40% 0px -60% 0px" });
    LINKS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => { ro.disconnect(); io.disconnect(); ul.removeEventListener("scroll", edges); };
  }, []);

  useEffect(() => {
    const ul = strip.current, a = ul.querySelector("[aria-current]");
    if (ul.scrollWidth <= ul.clientWidth) return;
    ul.scrollTo({ left: a ? a.parentElement.offsetLeft - 48 : 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [here]);

  return (
    <nav className="tl-nav" aria-label="Main">
      <ul ref={strip}>
        {LINKS.map(([id, label]) => <li key={id}><a href={`#${id}`} aria-current={here === id ? "location" : undefined}>{label}</a></li>)}
      </ul>
    </nav>
  );
}

// Phones and tablets: the two ways in, in a bar along the bottom (they're in the top bar on a
// computer). It steps aside once the closing section's own button, or the footer, is on screen.
export function Dock({ children }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const on = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => on[e.isIntersecting ? "add" : "delete"](e.target));
      setAway(on.size > 0);
    });
    document.querySelectorAll("[data-dock-away], .tl-footer").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return <div className={`tl-dock${away ? " is-away" : ""}`} role="region" aria-label="Get started"><div className="tl-wrap">{children}</div></div>;
}

export function PricingCard({ href }) {
  const [yearly, setYearly] = useState(true);
  const save = Math.round((1 - PRICE.year / (PRICE.month * 12)) * 100);
  return (
    <div className="tl-price-card">
      <div className="tl-seg" role="group" aria-label="Billing">
        <button type="button" className={`tl-seg-btn${!yearly ? " is-on" : ""}`} aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" className={`tl-seg-btn${yearly ? " is-on" : ""}`} aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly · Save {save}%</button>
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
      <a href={href} className="tl-btn tl-btn-primary tl-btn-lg tl-btn-block">Start Your Free Trial <Icon name="arrow" size={18} /></a>
    </div>
  );
}

// The top bar has no background until the page is scrolled (.tl-header in tessel.css). With `hides`
// it also slides away while scrolling down and comes back on the way up (is-scroll-hidden on the
// root; only phones and tablets act on it, in story.css, where it shares the screen with the bottom
// bar). It stays near the top of the page and while the keyboard is in it.
export function HeaderScroll({ hides = false }) {
  useEffect(() => {
    const header = document.querySelector(".tl-header"), root = header?.closest(".tl");
    if (!header) return;
    let last = Math.max(0, scrollY);
    const update = () => {
      const y = Math.max(0, scrollY);
      header.classList.toggle("is-scrolled", y > 4);
      if (!hides) return;
      if (y < 96 || header.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) { root.classList.remove("is-scroll-hidden"); last = y; return; }
      if (Math.abs(y - last) < 8) return;              // jitter: keep the anchor until a real move
      root.classList.toggle("is-scroll-hidden", y > last);
      last = y;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    header.addEventListener("focusin", update);
    return () => { removeEventListener("scroll", update); header.removeEventListener("focusin", update); root.classList.remove("is-scroll-hidden"); };
  }, [hides]);
  return null;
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
