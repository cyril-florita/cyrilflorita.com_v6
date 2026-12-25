"use client";

import { useState } from "react";
import RecurringCalendar from "./RecurringCalendar";
import { Detail } from "./Sheet";
import { useMonths, useWide } from "./client";
import { useCountIn } from "./countIn";
import { CATEGORY, EMPLOYER, PAY, PAYDAYS, money, nextDate, recurring, shortDay } from "./data";
import { toggleCancel, usePrefs } from "./store";
import { Icon } from "./ui";

// Recurring: what repeats, found in the payments. Subscriptions first, each with what it costs
// a year and — when its price went up — the old price; then bills and paydays. A subscription
// opens a sheet where it can be marked to cancel: Tessel only reads accounts, so it can't cancel
// anything itself, and it says so; marked ones are totted up as a yearly saving. On a computer the
// month is a calendar too, and the sheet is a pane beside it, starting on a subscription that went up.

const ordinal = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

function SubSheet({ sub, marked, onClose }) {
  if (!sub) return null;
  return (
    <div className="tl-sheet-body">
      <div className="tl-sheet-head">
        <span className={`tl-swatch tl-swatch-lg tl-cat-${sub.category}`}><Icon name={CATEGORY[sub.category].icon} size={22} /></span>
        <div>
          <h2 id="tl-sub-h" className="tl-h2">{sub.merchant}</h2>
          <p className="tl-card-label">Subscription · on the {ordinal(sub.day)} of each month</p>
        </div>
        <button type="button" className="tl-icon-btn tl-sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <p className="tl-figure tl-figure-sm"><span className="tl-amount">{money(sub.year)}</span> <span className="tl-dim tl-per">a year</span></p>
      {sub.rise && (
        <p className="tl-tx-insight"><Icon name="up" size={16} /><span>Up from {money(sub.rise.from)} in {sub.rise.since}: {money((sub.amount - sub.rise.from) * 12)} more a year.</span></p>
      )}
      <dl className="tl-dl">
        <div><dt>Each month</dt><dd>{money(sub.amount)}</dd></div>
        <div><dt>Next charge</dt><dd>{shortDay(sub.next)}</dd></div>
        <div><dt>Counted in</dt><dd>{CATEGORY[sub.category].name}</dd></div>
        <div><dt>Paid from</dt><dd>Larkspur Checking ···· 4821</dd></div>
        <div><dt>Seen</dt><dd>{sub.count} {sub.count === 1 ? "time" : "times"} in four months</dd></div>
      </dl>
      <button type="button" className={`tl-btn tl-btn-block ${marked ? "tl-btn-ghost" : "tl-btn-primary"}`} aria-pressed={marked} onClick={() => toggleCancel(sub.merchant)}>
        {marked ? <><Icon name="check" size={18} /> Marked to Cancel</> : "Mark to Cancel"}
      </button>
      <p className="tl-meta">Tessel only reads your accounts, so it can’t cancel {sub.merchant} for you. Marking it keeps it on your list and counts what you’d save.</p>
    </div>
  );
}

export default function Recurring() {
  const months = useMonths();
  const { cancel } = usePrefs();
  const wide = useWide();
  const [open, setOpen] = useState(null);
  const root = useCountIn(!!months);
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>;

  const today = new Date();
  const all = recurring(months, today);
  const subs = all.filter((r) => r.sub);
  const bills = all.filter((r) => !r.sub);
  const month = subs.reduce((s, r) => s + r.amount, 0);
  const saving = subs.filter((r) => cancel.includes(r.merchant)).reduce((s, r) => s + r.year, 0);
  const rises = subs.filter((r) => r.rise);
  const shown = open ?? (wide ? (rises[0] || subs[0])?.merchant : null);
  const sub = shown ? subs.find((r) => r.merchant === shown) : null;
  const paydays = PAYDAYS.map((d) => nextDate(d, today)).sort((a, b) => a - b);

  return (
    <div className="tl-screen tl-recurring tl-with-pane" ref={root}>
      <div className="tl-list">
      <h1 className="tl-h1">Recurring</h1>

      <section className="tl-card tl-forecast" aria-labelledby="tl-subs-line">
        <h2 id="tl-subs-line" className="tl-forecast-line"><span className="tl-sr">Subscriptions: </span><span className="tl-amount">{money(month * 12, { whole: true })}</span> a year, <em><span className="tl-amount">{money(month)}</span> a month.</em></h2>
        <p className="tl-card-label" aria-live="polite">
          Your {subs.length} subscriptions{saving > 0 ? <>. Cancel the {cancel.length === 1 ? "one" : cancel.length} you marked and save <strong className="tl-in">{money(saving, { whole: true })} a year</strong>.</>
            : `, found in your payments. ${wide ? "Choose" : "Tap"} one to see it, or mark it to cancel.`}
        </p>
      </section>

      {!wide && rises.map((r) => (
        <p key={r.merchant} className="tl-tx-insight"><Icon name="up" size={16} />
          <span><strong>{r.merchant}</strong> went up from {money(r.rise.from)} to {money(r.amount)} in {r.rise.since}. That’s {money((r.amount - r.rise.from) * 12)} more a year.</span>
        </p>
      ))}

      {wide && <RecurringCalendar months={months} today={today} picked={shown} onPick={setOpen} />}

      <div className="tl-rec-lists">
      <section className="tl-card" aria-labelledby="tl-subs-h">
        <h2 id="tl-subs-h" className="tl-h3">Subscriptions</h2>
        <ul className="tl-rows">
          {subs.map((r) => {
            const marked = cancel.includes(r.merchant);
            return (
              <li key={r.merchant}>
                <button type="button" className={`tl-row tl-row-tap${wide && shown === r.merchant ? " is-picked" : ""}`} onClick={() => setOpen(r.merchant)}
                  aria-haspopup={wide ? undefined : "dialog"} aria-pressed={wide ? shown === r.merchant : undefined}>
                  <span className={`tl-swatch tl-cat-${r.category}`}><Icon name={CATEGORY[r.category].icon} size={16} /></span>
                  <span className="tl-row-main">{r.merchant}{" "}<span className="tl-row-sub">{marked ? "Marked to cancel · " : ""}{wide && r.rise ? `Up ${money(r.amount - r.rise.from)} in ${r.rise.since} · ` : ""}{shortDay(r.next)} · {money(r.year, { whole: true })} a year</span></span>
                  <span className="tl-row-end">{money(r.amount)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="tl-rec-rest">
      <section className="tl-card" aria-labelledby="tl-bills-h">
        <h2 id="tl-bills-h" className="tl-h3">Bills</h2>
        <ul className="tl-rows">
          {bills.map((r) => (
            <li key={r.merchant} className="tl-row">
              <span className={`tl-swatch tl-cat-${r.category}`}><Icon name={CATEGORY[r.category].icon} size={16} /></span>
              <span className="tl-row-main">{r.merchant}{" "}<span className="tl-row-sub">{shortDay(r.next)} · {r.estimate ? "Varies, estimated from the last" : "Monthly"}</span></span>
              <span className="tl-row-end">{r.estimate ? "≈ " : ""}{money(r.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="tl-card" aria-labelledby="tl-pay-h">
        <h2 id="tl-pay-h" className="tl-h3">Money in</h2>
        <ul className="tl-rows">
          <li className="tl-row">
            <span className="tl-swatch tl-swatch-in"><Icon name="income" size={16} /></span>
            <span className="tl-row-main">{EMPLOYER}{" "}<span className="tl-row-sub">The {PAYDAYS.map(ordinal).join(" and ")} · next {shortDay(paydays[0])}</span></span>
            <span className="tl-row-end tl-in">+{money(PAY)}</span>
          </li>
        </ul>
      </section>

      </div>
      </div>
      </div>

      <Detail wide={wide} open={!!sub} pick={open} onClose={() => setOpen(null)} labelledBy="tl-sub-h">
        <SubSheet sub={sub} marked={sub ? cancel.includes(sub.merchant) : false} onClose={() => setOpen(null)} />
      </Detail>
    </div>
  );
}
