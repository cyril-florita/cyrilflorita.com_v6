"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import MonthBars from "./MonthBars";
import Mosaic from "./Mosaic";
import { Detail } from "./Sheet";
import { useMonths, useWide } from "./client";
import { useCountIn } from "./countIn";
import { CATEGORIES, CATEGORY, budgetRows, firstDays, money, openingMonth, overBy, spendByCategory, totalOut } from "./data";
import { budgetsOf, usePrefs } from "./store";
import { Icon } from "./ui";

// Insights: the month as a mosaic (Mosaic.js) and a month switcher that morphs it. Choosing a tile
// shows that category (merchants, share, budget, its last four months): on a computer in the pane
// beside the mosaic, which holds what changed and the four months until then; elsewhere in a sheet.
// A month still in progress is compared with the same days of the one before ("Nov 1–14"), not all
// of it. Opens on a category or month from the address (?category=, ?month=), as Home's tiles do.

const totalOf = (id) => (m) => spendByCategory(m).find((c) => c.id === id)?.total || 0;

function Category({ id, month, months, k, setK, prev, onClose }) {
  const prefs = usePrefs();
  const c = CATEGORY[id];
  const cat = spendByCategory(month).find((x) => x.id === id);
  const before = prev ? totalOf(id)(prev) : 0;
  const budget = month.current ? budgetRows(month, budgetsOf(prefs)).find((r) => r.id === id) : null;
  return (
    <div className="tl-sheet-body">
      <div className="tl-sheet-head">
        <span className={`tl-swatch tl-swatch-lg tl-cat-${id}`}><Icon name={c.icon} size={22} /></span>
        <div>
          <h2 id="tl-sheet-h" className="tl-h2">{c.name}</h2>
          <p className="tl-card-label">{month.label}{month.current ? " so far" : ""} · {cat?.count || 0}{"\u00A0"}{cat?.count === 1 ? "payment" : "payments"}</p>
        </div>
        <button type="button" className="tl-icon-btn tl-sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <p className="tl-figure tl-figure-sm">{money(cat?.total || 0)}</p>
      <p className="tl-total-label">
        {cat ? `${Math.round(cat.share * 100)}% of the month’s spending` : "Nothing spent"}
        {prev && <> · {before ? money(before, { whole: true }) : "nothing"} in <span className="tl-nb">{prev.range}</span></>}
      </p>
      {budget && budget.budget > 0 && (
        <p className="tl-tx-insight">
          <Icon name="budget" size={16} />
          <span>{budget.left < 0 ? overBy(budget) : `${money(budget.left, { whole: true })} left`} of your {money(budget.budget, { whole: true })} budget{budget.status === "ahead" ? ", spending ahead of the month" : ""}.</span>
        </p>
      )}
      {cat && (
        <>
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
          <Link href={`/build/tessel/app/activity/?category=${id}&month=${month.key}`} className="tl-link">See {cat.count === 1 ? "the Payment" : `All ${cat.count} Payments`}</Link>
        </>
      )}
      <h3 className="tl-h3">Last four months</h3>
      <MonthBars months={months} k={k} onPick={setK} value={totalOf(id)} label={`${c.name}, last four months`} />
    </div>
  );
}

export default function Insights() {
  const months = useMonths();
  const wide = useWide();
  const params = useSearchParams();
  const [pick, setPick] = useState(null);        // 0 = this month, 3 = three months ago; null = the address's, or openingMonth
  const [open, setOpen] = useState(() => CATEGORIES.find((c) => c.id === params.get("category"))?.id ?? null);   // the category on show

  const root = useCountIn(!!months);
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-mosaic" /></div>;

  const asked = months.findIndex((m) => m.key === params.get("month"));
  const k = pick ?? (asked >= 0 ? asked : openingMonth(months));
  const month = months[k];
  const prev = months[k + 1] ? (month.current ? firstDays(months[k + 1], new Date().getDate()) : { ...months[k + 1], range: months[k + 1].label }) : null;
  const spend = spendByCategory(month);
  const out = totalOut(month), before = prev ? totalOut(prev) : null;
  const prevBy = prev ? Object.fromEntries(spendByCategory(prev).map((c) => [c.id, c.total])) : {};
  const changes = prev
    ? spend.map((c) => ({ ...c, delta: c.total - (prevBy[c.id] || 0) })).filter((c) => Math.abs(c.delta) >= 20)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3)
    : [];
  const close = () => setOpen(null);
  const select = (id) => setOpen(wide && id === open ? null : id);   // the chosen tile again: back to the overview

  const overview = (
    <>
      {changes.length > 0 && (
        <section className="tl-card tl-changes" aria-labelledby="tl-changes-h">
          <div>
            <h2 id="tl-changes-h" className="tl-h3">What changed</h2>
            <p className="tl-card-label">Against {prev.range}</p>
          </div>
          <ul className="tl-rows">
            {changes.map((c) => (
              <li key={c.id}>
                <button type="button" className="tl-row tl-row-tap" onClick={() => select(c.id)}>
                  <span className={`tl-swatch tl-cat-${c.id}`}><Icon name={CATEGORY[c.id].icon} size={16} /></span>
                  <span className="tl-row-main">{c.name}{" "}<span className="tl-row-sub">{money(c.total, { whole: true })} in {month.label}</span></span>
                  <span className={`tl-row-end ${c.delta > 0 ? "tl-up" : "tl-down"}`}>{c.delta > 0 ? "+" : "−"}{money(Math.abs(c.delta), { whole: true })}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="tl-card" aria-labelledby="tl-bars-h">
        <h2 id="tl-bars-h" className="tl-h3">Last four months</h2>
        <MonthBars months={months} k={k} onPick={setPick} value={totalOut} label="Spending, last four months" />
      </section>
    </>
  );

  return (
    <div className="tl-screen tl-insights tl-with-pane" ref={root}>
      <div className="tl-list">
        <div className="tl-ins-head">
          <div className="tl-month">
            <h1 className="tl-h1" aria-live="polite">{month.label}</h1>
            <button type="button" className="tl-icon-btn is-back" onClick={() => setPick(Math.min(k + 1, months.length - 1))}
              aria-disabled={k === months.length - 1} aria-label={`Show ${months[Math.min(k + 1, months.length - 1)].label}`}>
              <Icon name="chevL" />
            </button>
            <button type="button" className="tl-icon-btn is-next" onClick={() => setPick(Math.max(k - 1, 0))}
              aria-disabled={k === 0} aria-label={k ? `Show ${months[k - 1].label}` : "This is the latest month"}>
              <Icon name="chevR" />
            </button>
          </div>
          <div className="tl-total">
            <p className="tl-figure">{money(out)}</p>
            <p className="tl-total-label">
              spent{month.current ? " so far" : ""}
              {before !== null && <> · <span className={out > before ? "tl-up" : "tl-down"}>{money(Math.abs(out - before), { whole: true })} {out > before ? "more" : "less"}</span> than <span className="tl-nb">{prev.range}</span></>}
            </p>
          </div>
        </div>

        <Mosaic spend={spend} selected={open} onSelect={select} label={`Spending in ${month.label} by category`} />
        <p className="tl-hint">{wide ? "Choose a tile to see where it went." : "Tap a tile to see where it went."}</p>
        {!wide && overview}
      </div>

      <Detail wide={wide} open={!!open} pick={open} onClose={close} labelledBy="tl-sheet-h" closable rest={overview}>
        {open && <Category id={open} month={month} months={months} k={k} setK={setPick} prev={prev} onClose={close} />}
      </Detail>
    </div>
  );
}
