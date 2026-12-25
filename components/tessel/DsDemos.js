"use client";

import { useState } from "react";
import DsChrome from "@/components/DsChrome";
import Choices from "./Choices";
import { TxRow } from "./Home";
import MonthBars from "./MonthBars";
import Mosaic from "./Mosaic";
import { ModeToggle, useMonths } from "./client";
import { ACCOUNTS, BANKS, CATEGORY, GOAL, PRICE, money, openingMonth, spendByCategory, totalOut } from "./data";
import { Icon, Logo } from "./ui";

// The design system's live pieces (/build/tessel/brand/): the app's own components and classes, working.
// Nothing here is kept: what's chosen stays on the page.

// The chrome every design system page shares, with the logo and the light/dark button as in the app's sidebar
export function Chrome({ sections }) {
  return (
    <DsChrome prefix="tl" sections={sections} logoIsLink logo={<><a href="/build/tessel/" className="tl-home" aria-label="Tessel home"><Logo size={24} /></a><ModeToggle /></>}
      home="/build/tessel/" homeLabel="Back to Tessel" homeClass="tl-btn tl-btn-second tl-btn-sm" burgerClass="tl-icon-btn" linkIcon={<Icon name="arrow" size={18} />} />
  );
}

// Insights in small: the arrows change the month, a tile shows its own four months
export function MosaicDemo() {
  const months = useMonths({ plain: true });
  const [at, setAt] = useState(null);
  const [pick, setPick] = useState(null);
  if (!months) return <div className="tb-mosaic" aria-busy="true"><div className="tl-skel" /></div>;
  const k = at ?? openingMonth(months), month = months[k], last = months.length - 1;
  const spend = spendByCategory(month), all = totalOut(month);
  const inMonth = (m) => (pick ? spendByCategory(m).find((c) => c.id === pick)?.total || 0 : totalOut(m));
  const total = inMonth(month);
  return (
    <div className="tl-ws tb-mosaic">
      <Mosaic spend={spend} selected={pick} onSelect={(id) => setPick(id === pick ? null : id)} label={`Spending in ${month.label} by category`} />
      <div className="tb-mosaic-side">
        <div className="tl-month">
          <h3 className="tl-h1" aria-live="polite">{month.label}</h3>
          <button type="button" className="tl-icon-btn is-back" onClick={() => setAt(Math.min(k + 1, last))} aria-disabled={k === last} aria-label={`Show ${months[Math.min(k + 1, last)].label}`}><Icon name="chevL" /></button>
          <button type="button" className="tl-icon-btn is-next" onClick={() => setAt(Math.max(k - 1, 0))} aria-disabled={k === 0} aria-label={k ? `Show ${months[k - 1].label}` : "This is the latest month"}><Icon name="chevR" /></button>
        </div>
        <div aria-live="polite">
          <p className="tl-figure">{money(total, { whole: true })}</p>
          <p className="tl-card-label">{pick ? `${CATEGORY[pick].name}, ${Math.round((total / (all || 1)) * 100)}% of the month` : "Everything. Choose a tile to see one category."}</p>
        </div>
        <MonthBars months={months} k={k} onPick={setAt} value={inMonth} label={`${pick ? CATEGORY[pick].name : "Spending"}, last four months`} />
      </div>
    </div>
  );
}

// The app's cards, on the app's light. A budget in each state it can be in
const BUDGET_ROWS = [
  { id: "groceries", spent: 212, budget: 450, pace: 60, says: "$238 left" },
  { id: "dining", spent: 236, budget: 300, pace: 60, says: "Ahead of the month", state: "ahead" },
  { id: "shopping", spent: 246, budget: 200, pace: 60, says: "$46 over", state: "over" },
];
const PAYMENTS = [
  { merchant: "Orchard Studio", category: "income", amount: 2480, note: "Payroll" },
  { merchant: "Peak Fitness", category: "fitness", amount: -39, recurring: true },
  { merchant: "To Larkspur Savings", category: "transfer", amount: -75, note: "Transfer" },
];
export function GlassDemo() {
  return (
    <div className="tl-ws tb-glass">
      <div className="tb-glass-col">
      <div className="tl-card tl-budget-total">
        <div>
          <p className="tl-of"><span className="tl-figure tl-figure-sm">{money(1012, { whole: true })}</span> <span className="tl-dim">of {money(1840, { whole: true })}</span></p>
          <p className="tl-card-label">Everyday spending so far</p>
        </div>
        <div className="tl-pace" aria-hidden="true"><span className="tl-pace-fill" style={{ "--p": `${(1012 / 1840) * 100}%` }} /><span className="tl-pace-mark" style={{ "--m": "60%" }} /></div>
      </div>
      <ul className="tl-budget-list">
        {BUDGET_ROWS.map((r) => (
          <li key={r.id} className={`tl-budget is-${r.state || "ok"}`}>
            <span className={`tl-swatch tl-cat-${r.id}`}><Icon name={CATEGORY[r.id].icon} size={16} /></span>
            <span className="tl-row-main">{CATEGORY[r.id].name}{" "}<span className="tl-row-sub">{money(r.spent, { whole: true })} of {money(r.budget, { whole: true })}</span></span>{" "}
            <span className={`tl-row-end${r.state ? " tl-up" : ""}`}>{r.says}</span>
            <span className="tl-budget-bar" aria-hidden="true"><span style={{ "--p": `${Math.min(100, (r.spent / r.budget) * 100)}%` }} /><i style={{ "--m": `${r.pace}%` }} /></span>
          </li>
        ))}
      </ul>
      </div>
      <div className="tb-glass-col">
        <div className="tl-card">
          <h3 className="tl-h3">Latest payments</h3>
          <ul className="tl-rows">{PAYMENTS.map((t) => <TxRow key={t.merchant} t={t} />)}</ul>
        </div>
        <div className="tl-card">
          <h3 className="tl-h3">{GOAL.name}</h3>
          <div>
            <p className="tl-goal-line"><span>{money(GOAL.saved, { whole: true })} <span className="tl-dim">of {money(GOAL.target, { whole: true })}</span></span>{" "}<span>{Math.round((GOAL.saved / GOAL.target) * 100)}%</span></p>
            <div className="tl-progress" aria-hidden="true"><span style={{ "--p": `${(GOAL.saved / GOAL.target) * 100}%` }} /></div>
          </div>
          <p className="tl-card-label">{money(GOAL.payday, { whole: true })} to savings each payday</p>
        </div>
      </div>
    </div>
  );
}

const Field = ({ name, use, children }) => (
  <div className="tb-field">{children}<p className="tb-note"><strong>{name}</strong> {use}</p></div>
);
const FILTERS = ["All", "Money in", "Money out", "Monthly"];
export function FormsDemo() {
  const [query, setQuery] = useState("");
  const [bank, setBank] = useState("larkspur");
  const [picked, setPicked] = useState({ checking: true, savings: true, card: false });
  const [yearly, setYearly] = useState(true);
  const [amount, setAmount] = useState(450);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [on, setOn] = useState(true);
  const q = query.trim().toLowerCase(), list = BANKS.slice(0, 3).filter((b) => !q || b.name.toLowerCase().includes(q));
  const save = Math.round((1 - PRICE.year / (PRICE.month * 12)) * 100);
  return (
    <div className="tb-forms">
      <div>
        <Field name="Search." use="A border in ink once you’re in it.">
          <label className="tl-field tl-search">
            <span className="tl-sr">Search banks</span><Icon name="search" size={18} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search banks and cards" autoComplete="off" />
          </label>
        </Field>
        <Field name="Choose one." use="The whole card is the target, and the arrow keys move between them.">
          {list.length ? <Choices items={list} value={bank} onChange={setBank} label="Bank" />
            : <p className="tl-empty">No bank matches “{query.trim()}”. <button type="button" className="tl-link tl-link-btn" onClick={() => setQuery("")}>Show all</button></p>}
        </Field>
        <Field name="An amount." use="Two buttons and a figure, so there’s nothing to type.">
          <div className="tl-stepper">
            <button type="button" className="tl-icon-btn" onClick={() => setAmount(Math.max(0, amount - 10))} aria-label="$10 less" aria-disabled={amount === 0}><Icon name="minus" /></button>
            <p className="tl-figure" aria-live="polite">{money(amount, { whole: true })}</p>
            <button type="button" className="tl-icon-btn" onClick={() => setAmount(amount + 10)} aria-label="$10 more"><Icon name="plus" /></button>
          </div>
        </Field>
      </div>
      <div>
        <Field name="Choose any." use="A square box, where choosing one has a round one.">
          <div className="tl-choices">
            {ACCOUNTS.slice(0, 2).map((a) => (
              <label key={a.id} className={`tl-choice${picked[a.id] ? " is-on" : ""}`}>
                <span className="tl-swatch tl-swatch-ink"><Icon name="bank" size={18} /></span>
                <span className="tl-row-main">{a.name}{" "}<span className="tl-row-sub">{a.kind} ···· {a.last4}</span></span>
                <input type="checkbox" className="tl-check-input" checked={picked[a.id]} onChange={(e) => setPicked({ ...picked, [a.id]: e.target.checked })} />
                <span className="tl-box" aria-hidden="true"><Icon name="check" size={14} /></span>
              </label>
            ))}
          </div>
        </Field>
        <Field name="One of two." use="For two views of the same thing.">
          <div className="tl-seg" role="group" aria-label="Billing">
            <button type="button" className={`tl-seg-btn${yearly ? "" : " is-on"}`} aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
            <button type="button" className={`tl-seg-btn${yearly ? " is-on" : ""}`} aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly · Save {save}%</button>
          </div>
        </Field>
        <Field name="Filters." use="One at a time. The chosen one turns blue.">
          <div className="tl-chips" role="group" aria-label="Show">
            {FILTERS.map((f) => <button key={f} type="button" className={`tl-chip${filter === f ? " is-on" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </Field>
        <Field name="On or off." use="It takes effect at once, with nothing to save.">
          <div className="tb-switch">
            <button type="button" role="switch" aria-checked={on} aria-labelledby="tb-sw" className="tl-switch" onClick={() => setOn(!on)}><span /></button>
            <span id="tb-sw">Payday transfers</span>
          </div>
        </Field>
      </div>
    </div>
  );
}

// How things move: each curve, and a tile that moves by it
const CURVES = [
  { id: "ease", d: "M0 100C22 0 36 0 100 0", name: "Settle.", use: "Quick to start, slow to stop. Tiles, sheets, and everything that scrolls in." },
  { id: "spring", d: "M0 100C34 -56 64 0 100 0", name: "Click.", use: "A little past the mark, and back. Only for a switch." },
];
export function MotionDemo() {
  const [on, setOn] = useState(false);
  return (
    <div className="tb-motion">
      <ul>
        {CURVES.map((c) => (
          <li key={c.id}>
            <svg viewBox="0 0 100 100" aria-hidden="true"><path d={c.d} /></svg>
            <div>
              <span className={`tb-track is-${c.id}${on ? " is-on" : ""}`} aria-hidden="true"><i /></span>
              <p className="tb-note"><strong>{c.name}</strong> {c.use}</p>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="tl-btn tl-btn-second tl-btn-sm" onClick={() => setOn(!on)}>{on ? "Move Them Back" : "Move the Tiles"}</button>
    </div>
  );
}
