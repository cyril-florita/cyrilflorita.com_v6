"use client";

import Link from "next/link";
import { useState } from "react";
import Mosaic from "./Mosaic";
import { useMonths } from "./client";
import { ACCOUNT, CATEGORY, GOAL, TRANSFER, balanceOf, dayLabel, money, openingMonth, spendByCategory, totalOut } from "./data";
import { Icon, Sample } from "./ui";

// Home: the balance, three actions (Add money says plainly that nothing moves in preview; Send
// opens the Send flow; Card the card), this
// month's mosaic as a door into Insights, the savings goal and the latest activity.

export function TxRow({ t }) {
  const cat = t.category === "transfer" ? TRANSFER : CATEGORY[t.category];
  const isIn = t.amount > 0;
  return (
    <li className="tl-row">
      <span className={`tl-swatch ${isIn ? "tl-swatch-in" : t.category === "transfer" ? "tl-swatch-ink" : `tl-cat-${t.category}`}`}><Icon name={isIn ? "income" : cat?.icon} size={16} /></span>
      <span className="tl-row-main">{t.merchant}<span className="tl-row-sub">{t.note || (isIn ? "Money in" : cat?.name)}{t.recurring ? " · Monthly" : ""}</span></span>
      <span className={`tl-row-end${isIn ? " tl-in" : ""}`}>{money(t.amount, { sign: true })}</span>
    </li>
  );
}

export default function Home() {
  const months = useMonths();
  const [note, setNote] = useState("");
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-balance" /></div>;

  const month = months[openingMonth(months)];        // the mosaic card: last month in a month's first week
  const recent = months.flatMap((m) => m.tx).slice(0, 5);   // newest first, across months (a month's first day may have none)
  const action = (what) => setNote(`${what} is switched off in preview mode: no money moves.`);

  return (
    <div className="tl-screen tl-home">
      <section className="tl-balance" aria-labelledby="tl-bal-h">
        <p className="tl-figure tl-figure-xl">{money(balanceOf(months))}</p>
        <h1 id="tl-bal-h" className="tl-total-label">Everyday account · {ACCOUNT.number} <Sample /></h1>
        <div className="tl-actions">
          <button type="button" className="tl-action" onClick={() => action("Adding money")}><Icon name="plus" /><span>Add money</span></button>
          <Link href="/build/tessel/app/send/" className="tl-action"><Icon name="send" /><span>Send</span></Link>
          <Link href="/build/tessel/app/card/" className="tl-action"><Icon name="card" /><span>Card</span></Link>
        </div>
        <p className="tl-note" role="status">{note}</p>
      </section>

      <Link href="/build/tessel/app/insights/" className="tl-card tl-month-card">
        <span className="tl-month-card-head">
          <span>
            <span className="tl-figure tl-figure-sm">{money(totalOut(month), { whole: true })}</span>
            <span className="tl-card-label">spent in {month.label}{month.current ? " so far" : ""}</span>
          </span>
          <span className="tl-link-arrow">Insights <Icon name="arrow" size={18} /></span>
        </span>
        <span className="tl-mini-mosaic"><Mosaic spend={spendByCategory(month)} interactive={false} /></span>
      </Link>

      <section className="tl-card tl-goal" aria-labelledby="tl-goal-h">
        <div className="tl-goal-head">
          <span className="tl-swatch tl-swatch-in"><Icon name="goal" size={16} /></span>
          <h2 id="tl-goal-h" className="tl-h3">{GOAL.name}</h2>
          <span className="tl-row-end">{money(GOAL.saved, { whole: true })} <span className="tl-dim">of {money(GOAL.target, { whole: true })}</span></span>
        </div>
        <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={GOAL.target} aria-valuenow={GOAL.saved}
          aria-label={`${GOAL.name}: ${money(GOAL.saved, { whole: true })} of ${money(GOAL.target, { whole: true })}`}>
          <span style={{ "--p": `${(GOAL.saved / GOAL.target) * 100}%` }} />
        </div>
        <p className="tl-card-label">Round-ups added {money(GOAL.roundUps)} this month</p>
      </section>

      <section className="tl-card" aria-labelledby="tl-recent-h">
        <div className="tl-card-head">
          <h2 id="tl-recent-h" className="tl-h3">Latest</h2>
          <Link href="/build/tessel/app/activity/" className="tl-link">See all</Link>
        </div>
        <ul className="tl-rows">
          {recent.map((t, i) => <TxRow key={i} t={t} />)}
        </ul>
        <p className="tl-card-label">{dayLabel(recent[recent.length - 1].date)} to today</p>
      </section>
    </div>
  );
}
