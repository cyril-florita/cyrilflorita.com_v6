"use client";

import { useState } from "react";
import { CATEGORY, TRANSFER, calendarMonth, money, shortDay } from "./data";
import { Icon } from "./ui";

// What repeats, on a calendar (Recurring, on a computer): this month and the next, each charge a
// tile in its category's colour on its day. Subscriptions open in the pane. The days are a list,
// so a screen reader hears "Dec 3, StreamBox, $15.99, paid" and skips the empty ones.

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const tone = (i) => (i.amount > 0 ? "tl-swatch-in" : i.category === "transfer" ? "tl-swatch-ink" : `tl-cat-${i.category}`);

export default function RecurringCalendar({ months, today, picked, onPick }) {
  const [next, setNext] = useState(0);
  const cal = calendarMonth(months, today, next);
  const out = cal.items.filter((i) => i.amount < 0 && i.category !== "transfer").reduce((s, i) => s - i.amount, 0);
  const other = calendarMonth(months, today, next ? 0 : 1).label;
  return (
    <section className="tl-card tl-cal-card" aria-labelledby="tl-cal-h">
      <div className="tl-card-head">
        <div>
          <h2 id="tl-cal-h" className="tl-h3" aria-live="polite">{cal.label}</h2>
          <p className="tl-card-label">{next ? "About " : ""}{money(out, { whole: true })} in rent, bills, and subscriptions</p>
        </div>
        <button type="button" className="tl-btn tl-btn-ghost tl-btn-sm" onClick={() => setNext(next ? 0 : 1)}>
          {next ? <><Icon name="chevL" size={16} /> {other}</> : <>{other} <Icon name="chevR" size={16} /></>}
        </button>
      </div>
      <div className="tl-cal-week" aria-hidden="true">{WEEK.map((d) => <span key={d}>{d}</span>)}</div>
      <ul className="tl-cal">
        {Array.from({ length: cal.len }, (_, n) => {
          const day = n + 1, items = cal.items.filter((i) => i.day === day);
          return (
            <li key={day} className={`tl-cal-day${cal.today === day ? " is-today" : ""}`} style={n === 0 ? { gridColumnStart: cal.lead + 1 } : undefined} aria-hidden={items.length ? undefined : true}>
              <span className="tl-cal-n"><span className="tl-sr">{shortDay(new Date(cal.year, cal.month, day), today)}</span><span aria-hidden="true">{day}</span></span>
              {items.map((i) => {
                const inner = (
                  <>
                    <Icon name={i.amount > 0 ? "income" : i.category === "transfer" ? TRANSFER.icon : CATEGORY[i.category].icon} size={14} />
                    <span className="tl-cal-name">{i.merchant}</span>{" "}
                    <span className="tl-cal-amt">{i.estimate ? "≈ " : ""}{i.amount > 0 ? "+" : ""}{money(Math.abs(i.amount), { whole: Math.abs(i.amount) >= 100 })}</span>
                    <span className="tl-sr">{i.paid ? (i.amount > 0 ? ", received" : ", paid") : ", expected"}</span>
                  </>
                );
                return i.sub
                  ? <button key={i.merchant} type="button" className={`tl-cal-item ${tone(i)}${picked === i.merchant ? " is-picked" : ""}`} aria-pressed={picked === i.merchant} title={i.merchant} onClick={() => onPick(i.merchant)}>{inner}</button>
                  : <div key={i.merchant} className={`tl-cal-item ${tone(i)}`} title={i.merchant}>{inner}</div>;
              })}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
