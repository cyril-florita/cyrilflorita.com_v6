"use client";

import { useEffect, useRef, useState } from "react";
import Mosaic from "./Mosaic";
import { useMonths } from "./client";
import { CATEGORY, budgetRows, firstDays, money, openingMonth, spendByCategory, totalOut } from "./data";
import { budgetsOf, usePrefs } from "./store";
import { Icon, Sample } from "./ui";

// Insights: the month as a mosaic (Mosaic.js), a month switcher that morphs it, what changed
// against the month before, and a sheet per category (merchants, count, the change). A month
// still in progress is compared with the same days of the one before ("Nov 1–14"), not all of it.

export default function Insights() {
  const months = useMonths();
  const prefs = usePrefs();
  const [pick, setK] = useState(null);           // 0 = this month, 3 = three months ago; null = openingMonth
  const [open, setOpen] = useState(null);        // category id in the sheet
  const sheet = useRef(null), opener = useRef(null), downOnBackdrop = useRef(false);   // close on the backdrop only if the press began there

  useEffect(() => {
    const d = sheet.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-mosaic" /></div>;

  const k = pick ?? openingMonth(months);
  const month = months[k];
  const prev = months[k + 1] ? (month.current ? firstDays(months[k + 1], new Date().getDate()) : { ...months[k + 1], range: months[k + 1].label }) : null;
  const spend = spendByCategory(month);
  const out = totalOut(month), before = prev ? totalOut(prev) : null;
  const prevBy = prev ? Object.fromEntries(spendByCategory(prev).map((c) => [c.id, c.total])) : {};
  const changes = prev
    ? spend.map((c) => ({ ...c, delta: c.total - (prevBy[c.id] || 0) })).filter((c) => Math.abs(c.delta) >= 20)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3)
    : [];
  const cat = open ? spend.find((c) => c.id === open) : null;
  const budget = cat && month.current ? budgetRows(month, budgetsOf(prefs)).find((r) => r.id === cat.id) : null;
  const select = (id) => { opener.current = document.activeElement; setOpen(id); };
  const close = () => { setOpen(null); opener.current?.focus?.(); };

  return (
    <div className="tl-screen tl-insights">
      <div className="tl-month">
        <button type="button" className="tl-icon-btn" onClick={() => setK(Math.min(k + 1, months.length - 1))}
          aria-disabled={k === months.length - 1} aria-label={`Show ${months[Math.min(k + 1, months.length - 1)].label}`}>
          <Icon name="chevL" />
        </button>
        <h1 className="tl-month-name" aria-live="polite">{month.label}{month.current ? <span className="tl-dim"> so far</span> : null}</h1>
        <button type="button" className="tl-icon-btn" onClick={() => setK(Math.max(k - 1, 0))}
          aria-disabled={k === 0} aria-label={k ? `Show ${months[k - 1].label}` : "This is the latest month"}>
          <Icon name="chevR" />
        </button>
      </div>

      <div className="tl-total">
        <p className="tl-figure">{money(out)}</p>
        <p className="tl-total-label">
          spent
          {before !== null && <> · <span className={out > before ? "tl-up" : "tl-down"}>{money(Math.abs(out - before), { whole: true })} {out > before ? "more" : "less"}</span> than {prev.range}</>}
        </p>
      </div>

      <Mosaic spend={spend} selected={open} onSelect={select} label={`Spending in ${month.label} by category`} />
      <p className="tl-hint">Tap a tile to see where it went. <Sample /></p>

      {changes.length > 0 && (
        <section className="tl-card tl-changes" aria-labelledby="tl-changes-h">
          <h2 id="tl-changes-h" className="tl-h2">What changed</h2>
          <p className="tl-card-label">Against {prev.range}</p>
          <ul className="tl-rows">
            {changes.map((c) => (
              <li key={c.id}>
                <button type="button" className="tl-row" onClick={() => select(c.id)}>
                  <span className={`tl-swatch tl-cat-${c.id}`}><Icon name={CATEGORY[c.id].icon} size={16} /></span>
                  <span className="tl-row-main">{c.name}{" "}<span className="tl-row-sub">{money(c.total, { whole: true })} in {month.label}</span></span>
                  <span className={`tl-row-end ${c.delta > 0 ? "tl-up" : "tl-down"}`}>{c.delta > 0 ? "+" : "−"}{money(Math.abs(c.delta), { whole: true })}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <dialog ref={sheet} className="tl-sheet" aria-labelledby="tl-sheet-h" onClose={() => open && close()}
        onPointerDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
        onClick={(e) => { if (e.target === e.currentTarget && downOnBackdrop.current) close(); }}>
        {cat && (
          <div className="tl-sheet-body">
            <div className="tl-sheet-head">
              <span className={`tl-swatch tl-swatch-lg tl-cat-${cat.id}`}><Icon name={CATEGORY[cat.id].icon} size={22} /></span>
              <div>
                <h2 id="tl-sheet-h" className="tl-h2">{cat.name}</h2>
                <p className="tl-card-label">{month.label}{month.current ? " so far" : ""} · {cat.count} {cat.count === 1 ? "payment" : "payments"}</p>
              </div>
              <button type="button" className="tl-icon-btn tl-sheet-close" onClick={close} aria-label="Close"><Icon name="close" /></button>
            </div>
            <p className="tl-figure tl-figure-sm">{money(cat.total)}</p>
            <p className="tl-total-label">
              {Math.round(cat.share * 100)}% of the month’s spending
              {prev && <> · {prevBy[cat.id] ? <>{money(prevBy[cat.id], { whole: true })} in {prev.range}</> : <>nothing in {prev.range}</>}</>}
            </p>
            {budget && budget.budget > 0 && (
              <p className="tl-tx-insight">
                <Icon name="budget" size={16} />
                <span>{budget.left < 0 ? `${money(-budget.left, { whole: true })} over` : `${money(budget.left, { whole: true })} left`} of your {money(budget.budget, { whole: true })} budget{budget.status === "ahead" ? ", spending ahead of the month" : ""}.</span>
              </p>
            )}
            <h3 className="tl-h3">Where it went</h3>
            <ul className="tl-rows tl-merchants">
              {cat.merchants.map((m) => (
                <li key={m.name} className="tl-row">
                  <span className="tl-row-main">{m.name}</span>
                  <span className="tl-row-bar" style={{ "--w": `${(m.total / cat.merchants[0].total) * 100}%` }} aria-hidden="true" />
                  <span className="tl-row-end">{money(m.total)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </div>
  );
}
