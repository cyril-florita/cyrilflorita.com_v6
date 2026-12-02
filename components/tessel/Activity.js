"use client";

import { useState } from "react";
import { TxRow } from "./Home";
import { useMonths } from "./client";
import { resetSent, useSent } from "./store";
import { CATEGORIES, dayLabel, money } from "./data";
import { Sample } from "./ui";

// Activity: every payment of the last four months, by day, with a category filter.

export default function Activity() {
  const months = useMonths();
  const sent = useSent();
  const [filter, setFilter] = useState("all");
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>;

  const all = months.flatMap((m) => m.tx).filter((t) => filter === "all" || (filter === "in" ? t.amount > 0 : t.category === filter));
  const days = [];
  for (const t of all) {
    const key = t.date.toDateString();
    if (days[days.length - 1]?.key !== key) days.push({ key, date: t.date, tx: [] });
    days[days.length - 1].tx.push(t);
  }
  const chips = [{ id: "all", name: "All" }, { id: "in", name: "Money in" }, ...(sent.length ? [{ id: "transfer", name: "Sent" }] : []), ...CATEGORIES.map((c) => ({ id: c.id, name: c.name }))];

  return (
    <div className="tl-screen tl-activity">
      <h1 className="tl-h1">Activity <Sample /></h1>
      <div className="tl-chips" role="group" aria-label="Show">
        {chips.map((c) => (
          <button key={c.id} type="button" className={`tl-chip${filter === c.id ? " is-on" : ""}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>{c.name}</button>
        ))}
      </div>
      <p className="tl-sr" role="status">{all.length} payments</p>
      {days.slice(0, 40).map((d) => {
        const net = d.tx.reduce((s, t) => s + t.amount, 0);
        return (
          <section key={d.key} className="tl-day" aria-label={dayLabel(d.date)}>
            <h2 className="tl-day-head"><span>{dayLabel(d.date)}</span><span className="tl-dim">{money(net, { sign: true })}</span></h2>
            <ul className="tl-rows">{d.tx.map((t, i) => <TxRow key={i} t={t} />)}</ul>
          </section>
        );
      })}
      {!days.length && <p className="tl-empty">No payments in this category over the last four months.</p>}
      {sent.length > 0 && (
        <p className="tl-meta tl-center">
          {sent.length} {sent.length === 1 ? "payment" : "payments"} sent in this preview, kept in this browser.{" "}
          <button type="button" className="tl-link tl-link-btn" onClick={resetSent}>Clear them</button>
        </p>
      )}
    </div>
  );
}
