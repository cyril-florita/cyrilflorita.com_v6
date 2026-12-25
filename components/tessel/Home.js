"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Mosaic from "./Mosaic";
import TxSheet from "./TxSheet";
import { useMonths, useWide } from "./client";
import { useCountIn } from "./countIn";
import { ACCOUNTS, CATEGORY, GOAL, TRANSFER, accountOf, balances, budgetRows, budgetSplit, dayLabel, firstDays, money, monthFraction, openingMonth, overBy, shortDay, spendByCategory, totalOut, upcoming } from "./data";
import { budgetsOf, usePrefs } from "./store";
import { Icon } from "./ui";

// Home: what's left of this month's budget (and whether spending is keeping pace with the
// month), this month's mosaic as a door into Insights, the budgets worth a look, what's coming
// up (bills, paydays, the card payment), the connected accounts, the savings goal, and the
// latest payments, each opening its details (TxSheet). On a computer it's two columns, the mosaic
// is large and its tiles open that category in Insights, and the accounts are in the sidebar.

// `cols`: in a wide list the category and account get columns of their own (app.css, by the list's
// width). `picked`: true or false where choosing a row shows it beside the list; null where it opens a sheet.
export function TxRow({ t, onOpen, cols = false, picked = null }) {
  const cat = t.category === "transfer" ? TRANSFER : CATEGORY[t.category];
  const isIn = t.amount > 0;
  const inner = (
    <>
      <span className={`tl-swatch ${isIn ? "tl-swatch-in" : t.category === "transfer" ? "tl-swatch-ink" : `tl-cat-${t.category}`}`}><Icon name={isIn ? "income" : cat?.icon} size={16} /></span>
      <span className="tl-row-main">{t.merchant}{" "}<span className="tl-row-sub">{t.note || (isIn ? "Money in" : cat?.name)}{t.recurring ? " · Monthly" : ""}</span>{cols && <span className="tl-col-note">{t.note || (t.recurring ? "Monthly" : "")}</span>}</span>
      {cols && <span className="tl-col">{isIn ? "Money in" : cat?.name}</span>}
      {cols && <span className="tl-col tl-dim">{accountOf(t).name}</span>}
      <span className={`tl-row-end${isIn ? " tl-in" : ""}`}>{money(t.amount, { sign: true })}</span>
    </>
  );
  if (!onOpen) return <li className="tl-row">{inner}</li>;
  return <li><button type="button" className={`tl-row tl-row-tap${cols ? " tl-row-cols" : ""}${picked ? " is-picked" : ""}`} onClick={() => onOpen(t)}
    aria-haspopup={picked === null ? "dialog" : undefined} aria-pressed={picked === null ? undefined : picked}>{inner}</button></li>;
}

// what's spent, in whole dollars — with cents when it's over by less than a dollar ("$150.40 of $150")
export const spentOf = (r) => money(r.spent, { whole: !(r.status === "over" && Math.round(r.spent) <= r.budget) });

export const STATUS = {
  over: overBy,
  ahead: () => "Ahead of the month",
  paid: () => "Paid",
  ok: (r) => `${money(r.left, { whole: true })} left`,
};

// The page before its figures: they're relative to today, so only the browser can work them out, and on a
// slow phone its scripts take seconds. This much is in the HTML and shows at once. The bars are the real
// sentences with zeros for figures, unseen (.tl-wait), so they wrap like the real ones and nothing moves when
// those arrive. A plain function, not a component, with the same elements in the same places as Home's own:
// React then keeps the mosaic and its photo instead of drawing them again.
const TYPICAL = [["housing", 1850], ["groceries", 320], ["bills", 226], ["dining", 190], ["shopping", 167], ["gas", 100], ["car", 94], ["fitness", 87]].map(([id, total]) => ({ id, total }));
const wait = (words) => <span className="tl-wait" aria-hidden="true">{words}</span>;
const frame = () => (
  <div className="tl-screen tl-home" aria-busy="true">
    <div className="tl-home-main">
      <section className="tl-balance">
        <p className="tl-figure tl-figure-xl">{wait("$0,000")}</p>
        <p className="tl-total-label">{wait("left of your $0,000 budget for October")}</p>
        <div className="tl-pace" aria-hidden="true" />
        <p className="tl-card-label">{wait("Everyday spending: $0,000 of $0,000, with 00% of the month gone. Rent, bills, and subscriptions: $0,000 of $0,000. 00 days to go.")}</p>
      </section>
      <Link href="/build/tessel/app/insights/" className="tl-card tl-month-card">
        <span className="tl-month-card-head">
          <span>
            <span className="tl-figure tl-figure-sm">{wait("$0,000")}</span>
            <span className="tl-card-label">{wait("spent in October so far · $000 less")}</span>
          </span>
          <span className="tl-link">Insights</span>
        </span>
        <span className="tl-mini-mosaic"><Mosaic spend={TYPICAL} interactive={false} bare /></span>
      </Link>
    </div>
  </div>
);

export default function Home() {
  const months = useMonths();
  const prefs = usePrefs();
  const wide = useWide();
  const router = useRouter();
  const [open, setOpen] = useState(null);
  const root = useCountIn(!!months);
  if (!months) return frame();

  const today = new Date();
  const now = months[0];
  const rows = budgetRows(now, budgetsOf(prefs), today);
  const budget = rows.reduce((s, r) => s + r.budget, 0);
  const spentNow = totalOut(now);
  const left = budget - spentNow;
  const f = monthFraction(now, today);
  const daysLeft = new Date(now.year, now.month + 1, 0).getDate() - today.getDate();
  const split = budgetSplit(rows);
  const watch = rows.filter((r) => r.status === "over" || r.status === "ahead").sort((a, b) => (a.status === "over" ? -1 : 1) - (b.status === "over" ? -1 : 1)).slice(0, 3);

  const month = months[openingMonth(months)];        // the mosaic card: last month in a month's first week
  const prev = months[openingMonth(months) + 1];
  const before = prev ? totalOut(month.current ? firstDays(prev, today.getDate()) : prev) : null;
  const out = totalOut(month);
  const soon = upcoming(months, today, 4);
  const bal = balances(months, today);
  const recent = months.flatMap((m) => m.tx).slice(0, 5);   // newest first, across months (a month's first day may have none)

  const monthHead = (
    <span>
      <span className="tl-figure tl-figure-sm">{money(out, { whole: true })}</span>
      <span className="tl-card-label">
        spent in {month.label}{month.current ? " so far" : ""}
        {before !== null && <> · <span className={out > before ? "tl-up" : "tl-down"}>{money(Math.abs(out - before), { whole: true })} {out > before ? "more" : "less"}</span></>}
      </span>
    </span>
  );

  return (
    <div className="tl-screen tl-home" ref={root}>
      <div className="tl-home-main">
      <section className="tl-balance" aria-labelledby="tl-left-h">
        <p className={`tl-figure tl-figure-xl${left < 0 ? " tl-up" : ""}`}>{money(left, { whole: true })}</p>
        <h1 id="tl-left-h" className="tl-total-label">
          {left < 0 ? "over" : "left"} of your {money(budget, { whole: true })} budget for {now.label}
        </h1>
        <div className="tl-pace" aria-hidden="true">
          <span className="tl-pace-fill" style={{ "--p": `${Math.min(100, (split.everyday.spent / split.everyday.budget) * 100)}%` }} />
          <span className="tl-pace-mark" style={{ "--m": `${f * 100}%` }} />
        </div>
        <p className="tl-card-label">
          Everyday spending: {money(split.everyday.spent, { whole: true })} of {money(split.everyday.budget, { whole: true })}, with {Math.round(f * 100)}% of the month gone. Rent, bills, and subscriptions: {money(split.fixed.spent, { whole: true })} of {money(split.fixed.budget, { whole: true })}. {daysLeft}{"\u00A0"}{daysLeft === 1 ? "day" : "days"} to go.
        </p>
      </section>

      {wide ? (
        <section className="tl-card tl-month-card" aria-labelledby="tl-month-h">
          <div className="tl-month-card-head">
            <h2 id="tl-month-h" className="tl-month-h">{monthHead}</h2>
            <Link href="/build/tessel/app/insights/" className="tl-link">Insights</Link>
          </div>
          <div className="tl-mini-mosaic"><Mosaic spend={spendByCategory(month)} label={`Spending in ${month.label} by category`} onSelect={(id) => router.push(`/build/tessel/app/insights/?category=${id}&month=${month.key}`)} /></div>
        </section>
      ) : (
      <Link href="/build/tessel/app/insights/" className="tl-card tl-month-card">
        <span className="tl-month-card-head">
          {monthHead}
          <span className="tl-link">Insights</span>
        </span>
        <span className="tl-mini-mosaic"><Mosaic spend={spendByCategory(month)} interactive={false} /></span>
      </Link>
      )}
      </div>

      <div className="tl-home-side">

      <div className="tl-home-col">
      <section className="tl-card" aria-labelledby="tl-watch-h">
        <div className="tl-card-head">
          <h2 id="tl-watch-h" className="tl-h3">Worth a look</h2>
          <Link href="/build/tessel/app/budgets/" className="tl-link">Budgets</Link>
        </div>
        {watch.length ? (
          <ul className="tl-rows">
            {watch.map((r) => (
              <li key={r.id} className="tl-row">
                <span className={`tl-swatch tl-cat-${r.id}`}><Icon name={r.icon} size={16} /></span>
                <span className="tl-row-main">{r.name}{" "}<span className="tl-row-sub">{spentOf(r)} of {money(r.budget, { whole: true })}</span></span>
                <span className="tl-row-end tl-up">{STATUS[r.status](r)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="tl-card-label">Every budget is on track for the day of the month.</p>}
      </section>

      <section className="tl-card" aria-labelledby="tl-soon-h">
        <div className="tl-card-head">
          <h2 id="tl-soon-h" className="tl-h3">Coming up</h2>
          <Link href="/build/tessel/app/recurring/" className="tl-link">Recurring</Link>
        </div>
        <ul className="tl-rows">
          {soon.map((u) => {
            const isIn = u.amount > 0;
            const icon = isIn ? "income" : u.category === "transfer" ? TRANSFER.icon : CATEGORY[u.category].icon;
            return (
              <li key={`${u.merchant}-${u.date.getTime()}`} className="tl-row">
                <span className={`tl-swatch ${isIn ? "tl-swatch-in" : u.category === "transfer" ? "tl-swatch-ink" : `tl-cat-${u.category}`}`}><Icon name={icon} size={16} /></span>
                <span className="tl-row-main">{u.merchant}{" "}<span className="tl-row-sub">{shortDay(u.date)} · {isIn ? "Payday" : u.estimate ? "Estimated" : u.note || "Monthly"}</span></span>
                <span className={`tl-row-end${isIn ? " tl-in" : ""}`}>{u.estimate ? "≈ " : ""}{money(u.amount, { sign: true })}</span>
              </li>
            );
          })}
        </ul>
      </section>
      </div>

      <div className="tl-home-col">
      <section className="tl-card tl-home-acc" aria-labelledby="tl-acc-h">
        <div className="tl-card-head">
          <h2 id="tl-acc-h" className="tl-h3">Accounts</h2>
          <span className="tl-card-label">Read-only</span>
        </div>
        <ul className="tl-rows">
          {ACCOUNTS.map((a) => (
            <li key={a.id} className="tl-row">
              <span className="tl-swatch tl-swatch-ink"><Icon name={a.id === "card" ? "card" : "bank"} size={16} /></span>
              <span className="tl-row-main">{a.name}{" "}<span className="tl-row-sub">{a.kind} ···· {a.last4}</span></span>
              <span className="tl-row-end">{money(bal[a.id])}</span>
            </li>
          ))}
        </ul>
        <p className="tl-card-label">Larkspur Bank and Fernway, updated today. <Link href="/build/tessel/start/" className="tl-link">Connect Another</Link></p>
      </section>

      <section className="tl-card" aria-labelledby="tl-goal-h">
        <div className="tl-card-head">
          <h2 id="tl-goal-h" className="tl-h3">{GOAL.name}</h2>
          <Link href="/build/tessel/app/savings/" className="tl-link">Savings</Link>
        </div>
        <div>
          <p className="tl-goal-line"><span><span className="tl-amount">{money(GOAL.saved, { whole: true })}</span> <span className="tl-dim">of {money(GOAL.target, { whole: true })}</span></span>{" "}<span>{Math.round((GOAL.saved / GOAL.target) * 100)}%</span></p>
          <div className="tl-progress" aria-hidden="true"><span style={{ "--p": `${(GOAL.saved / GOAL.target) * 100}%` }} /></div>
        </div>
        <p className="tl-card-label">{money(GOAL.payday, { whole: true })} to savings each payday</p>
      </section>
      </div>

      </div>

      <section className="tl-card tl-home-recent" aria-labelledby="tl-recent-h">
        <div className="tl-card-head">
          <h2 id="tl-recent-h" className="tl-h3">Latest</h2>
          <Link href="/build/tessel/app/activity/" className="tl-link">Activity</Link>
        </div>
        <ul className="tl-rows">
          {recent.map((t, i) => <TxRow key={i} t={t} onOpen={setOpen} />)}
        </ul>
        <p className="tl-card-label">{dayLabel(recent[recent.length - 1].date)} to today</p>
      </section>
      <TxSheet tx={open} months={months} onClose={() => setOpen(null)} />
    </div>
  );
}
