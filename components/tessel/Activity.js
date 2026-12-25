"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TxRow } from "./Home";
import TxSheet from "./TxSheet";
import { useMonths, useWide } from "./client";
import { useCountIn } from "./countIn";
import { CATEGORIES, dayLabel, money, refOf } from "./data";
import { Icon } from "./ui";

// Activity: every payment across the connected accounts over the last four months, by day, with a
// search (merchant or note), a month, and a filter (money in, transfers, a category). On a computer
// the rows spread into columns, with the chosen payment's details beside them; elsewhere it opens
// in a sheet (TxSheet). Opens filtered from the address (?category=, ?month=), as Insights does.

const CHIPS = [{ id: "all", name: "All" }, { id: "in", name: "Money in" }, { id: "transfer", name: "Transfers" }, ...CATEGORIES.map((c) => ({ id: c.id, name: c.name }))];
const PAGE = 30;   // days at a time

export default function Activity() {
  const months = useMonths();
  const wide = useWide();
  const params = useSearchParams();
  const [filter, setFilter] = useState(() => CHIPS.find((c) => c.id === params.get("category"))?.id ?? "all");
  const [month, setMonth] = useState(() => params.get("month") || "all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const root = useCountIn(!!months);
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>;

  const q = query.trim().toLowerCase();
  const inMonth = months.some((m) => m.key === month) ? month : "all";
  const all = months.filter((m) => inMonth === "all" || m.key === inMonth).flatMap((m) => m.tx)
    .filter((t) => filter === "all" || (filter === "in" ? t.amount > 0 : t.category === filter))
    .filter((t) => !q || `${t.merchant} ${t.note || ""}`.toLowerCase().includes(q));
  const days = [];
  for (const t of all) {
    const key = t.date.toDateString();
    if (days[days.length - 1]?.key !== key) days.push({ key, date: t.date, tx: [] });
    days[days.length - 1].tx.push(t);
  }
  const change = (set) => (v) => { set(v); setShown(PAGE); if (wide) setOpen(null); };
  const reset = () => { setQuery(""); setFilter("all"); setMonth("all"); };
  const picked = open ?? (wide ? all[0] ?? null : null);   // the pane opens on the latest

  return (
    <div className={`tl-screen tl-activity${picked || !wide ? " tl-with-pane" : ""}`} ref={root}>
      <div className="tl-list">
        <h1 className="tl-h1">Activity</h1>
        <div className="tl-filters">
          <label className="tl-field tl-search">
            <span className="tl-sr">Search payments</span>
            <Icon name="search" size={18} />
            <input type="search" value={query} onChange={(e) => change(setQuery)(e.target.value)} placeholder="Search payments" autoComplete="off" />
          </label>
          <label className="tl-field tl-select">
            <span className="tl-sr">Month</span>
            <select value={inMonth} onChange={(e) => change(setMonth)(e.target.value)}>
              <option value="all">All months</option>
              {months.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
            <Icon name="chevR" size={16} />
          </label>
        </div>
        <div className="tl-chips" role="group" aria-label="Show">
          {CHIPS.map((c) => (
            <button key={c.id} type="button" className={`tl-chip${filter === c.id ? " is-on" : ""}`} aria-pressed={filter === c.id} onClick={() => change(setFilter)(c.id)}>{c.name}</button>
          ))}
        </div>
        <p className="tl-sr" role="status">{all.length} {all.length === 1 ? "payment" : "payments"}</p>
        {days.slice(0, shown).map((d) => {
          const net = d.tx.reduce((s, t) => s + t.amount, 0);
          return (
            <section key={d.key} className="tl-day" aria-label={dayLabel(d.date)}>
              <h2 className="tl-day-head"><span>{dayLabel(d.date)}</span><span className="tl-dim">{money(net, { sign: true })}</span></h2>
              <ul className="tl-rows">{d.tx.map((t) => <TxRow key={refOf(t)} t={t} onOpen={setOpen} cols picked={wide ? !!picked && refOf(picked) === refOf(t) : null} />)}</ul>
            </section>
          );
        })}
        {days.length > shown && <button type="button" className="tl-btn tl-btn-ghost tl-btn-block" onClick={() => setShown(shown + PAGE)}>Show Earlier Payments</button>}
        {!days.length && (
          <p className="tl-empty">
            {q ? <>No payments match “{query.trim()}”{filter !== "all" || inMonth !== "all" ? " here" : ""}. </> : "No payments like that. "}
            <button type="button" className="tl-link tl-link-btn" onClick={reset}>Show everything</button>
          </p>
        )}
      </div>
      {(!wide || picked) && <TxSheet tx={picked} pick={open && refOf(open)} months={months} onClose={() => setOpen(null)} pane={wide} />}
    </div>
  );
}
