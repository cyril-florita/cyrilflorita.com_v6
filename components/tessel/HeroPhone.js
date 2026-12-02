"use client";

import { useEffect, useState } from "react";
import Mosaic from "./Mosaic";
import { useMonths } from "./client";
import { money, spendByCategory, totalOut } from "./data";
import { Icon, Logo } from "./ui";

// The landing hero's phone: the app's Insights screen in miniature, stepping back through the
// sample months every few seconds so the mosaic re-tiles itself (the product's idea in one
// motion). Paused while hovered or focused, and under reduced motion (it shows this month).

export default function HeroPhone() {
  const months = useMonths();
  const [k, setK] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (!months || hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setK((v) => (v + 1) % months.length), 3200);
    return () => clearInterval(t);
  }, [months, hold]);

  const month = months?.[k];
  return (
    <div className="tl-phone" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="tl-phone-screen">
        <div className="tl-phone-bar"><Logo size={16} /></div>
        {month ? (
          <>
            <p className="tl-figure tl-figure-sm">{money(totalOut(month), { whole: true })}</p>
            <p className="tl-phone-month">spent in {month.label}{month.current ? " so far" : ""}</p>
            <div className="tl-phone-mosaic"><Mosaic spend={spendByCategory(month)} interactive={false} /></div>
            <p className="tl-sr">{`Sample insights for ${month.label}: ${money(totalOut(month), { whole: true })} spent.`}</p>
          </>
        ) : <div className="tl-skel tl-skel-mosaic" />}
        <div className="tl-phone-tabs" aria-hidden="true">
          <Icon name="home" size={18} /><Icon name="insights" size={18} /><Icon name="list" size={18} /><Icon name="card" size={18} />
        </div>
      </div>
    </div>
  );
}
