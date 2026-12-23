"use client";

import { useState } from "react";
import { TxRow } from "./Home";
import TxSheet from "./TxSheet";
import { useMonths } from "./client";
import { CATEGORIES, dayLabel, money } from "./data";
import { Icon, Sample } from "./ui";

// Activity: every payment across the connected accounts over the last four months, by day, with a
// search (merchant or note) and a filter (money in, transfers, a category); each payment opens its
// details (TxSheet), where its category can be changed.

export default function Activity() {
  const months = useMonths();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>;

  const q = query.trim().toLowerCase();
  const all = months.flatMap((m) => m.tx)
    .filter((t) => filter === "all" || (filter === "in" ? t.amount > 0 : t.category === filter))
    .filter((t) => !q || `${t.merchant} ${t.note || ""}`.toLowerCase().includes(q));
  const days = [];
  for (const t of all) {
    const key = t.date.toDateString();
    if (days[days.length - 1]?.key !== key) days.push({ key, date: t.date, tx: [] });
    days[days.length - 1].tx.push(t);
  }
  const chips = [{ id: "all", name: "All" }, { id: "in", name: "Money in" }, { id: "transfer", name: "Transfers" }, ...CATEGORIES.map((c) => ({ id: c.id, name: c.name }))];

  return (
    <div className="tl-screen tl-activity">
      <h1 className="tl-h1">Activity <Sample /></h1>
      <label className="tl-field tl-search">
        <span className="tl-sr">Search payments</span>
        <Icon name="search" size={18} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search shops and notes" autoComplete="off" />
      </label>
      <div className="tl-chips" role="group" aria-label="Show">
        {chips.map((c) => (
          <button key={c.id} type="button" className={`tl-chip${filter === c.id ? " is-on" : ""}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>{c.name}</button>
        ))}
      </div>
      <p className="tl-sr" role="status">{all.length} {all.length === 1 ? "payment" : "payments"}</p>
      {days.slice(0, 40).map((d) => {
        const net = d.tx.reduce((s, t) => s + t.amount, 0);
        return (
          <section key={d.key} className="tl-day" aria-label={dayLabel(d.date)}>
            <h2 className="tl-day-head"><span>{dayLabel(d.date)}</span><span className="tl-dim">{money(net, { sign: true })}</span></h2>
            <ul className="tl-rows">{d.tx.map((t, i) => <TxRow key={i} t={t} onOpen={setOpen} />)}</ul>
          </section>
        );
      })}
      {!days.length && (
        <p className="tl-empty">
          {q ? <>No payments match “{query.trim()}”{filter !== "all" ? " in this category" : ""}. </> : "No payments in this category over the last four months. "}
          <button type="button" className="tl-link tl-link-btn" onClick={() => { setQuery(""); setFilter("all"); }}>Show everything</button>
        </p>
      )}
      <TxSheet tx={open} months={months} onClose={() => setOpen(null)} />
    </div>
  );
}
