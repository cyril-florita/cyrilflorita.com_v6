"use client";

import Link from "next/link";
import { useState } from "react";
import { useMonths } from "./client";
import { useCountIn } from "./countIn";
import { ACCOUNT_BY, GOAL, PAYDAYS, money, shortDay, totalOut } from "./data";
import { budgetsOf, usePrefs } from "./store";
import { Icon } from "./ui";

// The savings goal (from Home's goal card): progress, when you'll reach it at this pace, and the
// two ways it grows — the payday transfer the payments show, and (a switch) moving what's left of
// the budget at the end of each month, averaged over the last three full months. Tessel only
// reads accounts, so it can't move money itself; it says so, and offers a reminder instead.

const ordinal = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

export default function Savings() {
  const months = useMonths();
  const prefs = usePrefs();
  const [transfers, setTransfers] = useState(true);
  const [leftover, setLeftover] = useState(false);
  const root = useCountIn(!!months);
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-balance" /></div>;

  const budget = Object.values(budgetsOf(prefs)).reduce((s, v) => s + v, 0);
  const full = months.filter((m) => !m.current);
  const avgLeft = full.reduce((s, m) => s + Math.max(0, budget - totalOut(m)), 0) / full.length;
  const perPayday = GOAL.payday * PAYDAYS.length;
  const perMonth = (transfers ? perPayday : 0) + (leftover ? avgLeft : 0);
  const left = Math.max(0, GOAL.target - GOAL.saved);
  const monthsToGo = perMonth > 0 ? Math.ceil(left / perMonth) : null;
  const today = new Date();
  const reach = monthsToGo !== null ? new Date(today.getFullYear(), today.getMonth() + monthsToGo, 1) : null;
  const pct = Math.round((GOAL.saved / GOAL.target) * 100);
  const moved = months.flatMap((m) => m.tx).filter((t) => t.merchant === "To Larkspur Savings").slice(0, 6);
  const acc = ACCOUNT_BY[GOAL.account];

  return (
    <div className="tl-screen tl-savings" ref={root}>
      <div className="tl-sav-head">
        <Link href="/build/tessel/app/" className="tl-icon-btn is-back" aria-label="Back to Home"><Icon name="chevL" /></Link>
        <h1 className="tl-h1">Savings</h1>
      </div>

      <div className="tl-sav-cols">
      <div className="tl-sav-col">
      <section className="tl-card" aria-labelledby="tl-sav-h">
        <div className="tl-card-head">
          <h2 id="tl-sav-h" className="tl-h3">{GOAL.name}</h2>
          <span className="tl-card-label">{pct}% of the way there</span>
        </div>
        <p className="tl-of"><span className="tl-figure tl-figure-sm">{money(GOAL.saved, { whole: true })}</span> <span className="tl-dim">of {money(GOAL.target, { whole: true })}</span></p>
        <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={GOAL.target} aria-valuenow={GOAL.saved}
          aria-label={`${pct}% of ${money(GOAL.target, { whole: true })}`}>
          <span style={{ "--p": `${pct}%` }} />
        </div>
        <p className="tl-card-label">{money(left, { whole: true })} to go. This is the balance of {acc.name} ···· {acc.last4}.</p>
      </section>

      <section className="tl-card tl-forecast" aria-labelledby="tl-fc-h" aria-live="polite">
        {reach ? (
          <>
            <h2 id="tl-fc-h" className="tl-forecast-line">You’ll reach {money(GOAL.target, { whole: true })} in <em>{reach.toLocaleString("en-US", { month: "long", year: "numeric" })}.</em></h2>
            <p className="tl-card-label">
              At this pace: about {money(perMonth, { whole: true })} a month
              {transfers && leftover ? <>, {money(perPayday, { whole: true })} in payday transfers and {money(avgLeft, { whole: true })} left over from your budget,</>
                : transfers ? " in payday transfers," : " left over from your budget,"} not counting interest.
            </p>
          </>
        ) : (
          <h2 id="tl-fc-h" className="tl-forecast-line">Turn on a way to save to see <em>when you’ll get there.</em></h2>
        )}
      </section>

      <section className="tl-card" aria-labelledby="tl-grow-h">
        <h2 id="tl-grow-h" className="tl-h3">How it grows</h2>
        <ul className="tl-rows">
          <li className="tl-row tl-row-2">
            <span className="tl-row-main" id="tl-tr">Payday transfers<span className="tl-row-sub">{money(GOAL.payday, { whole: true })} on the {PAYDAYS.map(ordinal).join(" and ")}, seen in your payments</span></span>
            <button type="button" role="switch" aria-checked={transfers} aria-labelledby="tl-tr" className="tl-switch" onClick={() => setTransfers(!transfers)}><span /></button>
          </li>
          <li className="tl-row tl-row-2">
            <span className="tl-row-main" id="tl-lo">What’s left of my budget<span className="tl-row-sub">Moved at the end of each month. Tessel can’t move money, so it reminds you on the last day.</span></span>
            <button type="button" role="switch" aria-checked={leftover} aria-labelledby="tl-lo" className="tl-switch" onClick={() => setLeftover(!leftover)}><span /></button>
          </li>
        </ul>
      </section>
      </div>

      <section className="tl-card" aria-labelledby="tl-moved-h">
        <h2 id="tl-moved-h" className="tl-h3">Moved to savings</h2>
        <ul className="tl-rows">
          {moved.map((t, i) => (
            <li key={i} className="tl-row tl-row-2">
              <span className="tl-row-main">From Larkspur Checking<span className="tl-row-sub">{shortDay(t.date)}</span></span>
              <span className="tl-row-end tl-in">+{money(-t.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
      </div>
    </div>
  );
}
