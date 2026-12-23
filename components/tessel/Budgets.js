"use client";

import { useState } from "react";
import Sheet from "./Sheet";
import { STATUS, spentOf } from "./Home";
import { useMonths } from "./client";
import { BUDGETS, CATEGORY, budgetRows, budgetSplit, money, monthFraction, spendByCategory, suggestBudget } from "./data";
import { budgetsOf, setBudget, usePrefs } from "./store";
import { Icon, Sample } from "./ui";

// Budgets: this month against a budget per category. Each row shows what's spent, what's left,
// and — for everyday spending — a mark for where the month is, so "ahead of the month" is
// visible before it's "over". A row opens a sheet to change that budget: a stepper, and a
// suggestion from the last three full months. Changes are kept in this browser (store.js).

const STEP = 10;

function BudgetSheet({ row, months, onClose }) {
  const [draft, setDraft] = useState(row ? row.budget : 0);
  if (!row) return null;
  const suggested = suggestBudget(months, row.id);
  const history = months.filter((m) => !m.current).map((m) => ({ label: m.short, total: spendByCategory(m).find((c) => c.id === row.id)?.total || 0 }));
  const step = row.id === "housing" ? 50 : STEP;
  const save = () => { setBudget(row.id, draft); onClose(); };
  return (
    <div className="tl-sheet-body tl-budget-sheet">
      <div className="tl-sheet-head">
        <span className={`tl-swatch tl-swatch-lg tl-cat-${row.id}`}><Icon name={row.icon} size={22} /></span>
        <div>
          <h2 id="tl-bs-h" className="tl-h2">{row.name}</h2>
          <p className="tl-card-label">Monthly budget · {money(row.spent, { whole: true })} spent so far</p>
        </div>
        <button type="button" className="tl-icon-btn tl-sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <div className="tl-stepper">
        <button type="button" className="tl-icon-btn" onClick={() => setDraft(Math.max(0, draft - step))} aria-label={`${money(step, { whole: true })} less`} aria-disabled={draft === 0}><Icon name="minus" /></button>
        <p className="tl-figure" aria-live="polite">{money(draft, { whole: true })}</p>
        <button type="button" className="tl-icon-btn" onClick={() => setDraft(draft + step)} aria-label={`${money(step, { whole: true })} more`}><Icon name="plus" /></button>
      </div>
      <div className="tl-suggest">
        <p><strong>Suggested: {money(suggested, { whole: true })},</strong> <span className="tl-dim">your average for the last three months, rounded up</span></p>
        <ul className="tl-history" aria-label="Last three months">
          {history.map((h) => <li key={h.label}><span>{h.label}</span> {money(h.total, { whole: true })}</li>)}
        </ul>
        {draft !== suggested && <button type="button" className="tl-link tl-link-btn" onClick={() => setDraft(suggested)}>Use {money(suggested, { whole: true })}</button>}
      </div>
      <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={save}>Save budget</button>
      {draft !== BUDGETS[row.id] && <p className="tl-meta tl-center">The preview started at {money(BUDGETS[row.id], { whole: true })}.</p>}
    </div>
  );
}

export default function Budgets() {
  const months = useMonths();
  const prefs = usePrefs();
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  if (!months) return <div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>;

  const today = new Date();
  const now = months[0];
  const rows = budgetRows(now, budgetsOf(prefs), today);
  const split = budgetSplit(rows);
  const f = monthFraction(now, today);
  const row = open ? rows.find((r) => r.id === open) : null;
  const suggestAll = () => {
    for (const r of rows) setBudget(r.id, suggestBudget(months, r.id));
    setNote("Every budget is now your average for the last three months, rounded up.");
  };

  return (
    <div className="tl-screen tl-budgets">
      <h1 className="tl-h1">Budgets <Sample /></h1>
      <section className="tl-card tl-budget-total" aria-label="This month">
        <div className="tl-card-head">
          <span className="tl-h3">{now.label}</span>
          <span className="tl-card-label">{Math.round(f * 100)}% of the month gone</span>
        </div>
        <p className="tl-card-label">Everyday spending</p>
        <p><span className="tl-figure tl-figure-sm">{money(split.everyday.spent, { whole: true })}</span> <span className="tl-dim">of {money(split.everyday.budget, { whole: true })}</span></p>
        <div className="tl-pace" aria-hidden="true">
          <span className="tl-pace-fill" style={{ "--p": `${Math.min(100, (split.everyday.spent / split.everyday.budget) * 100)}%` }} />
          <span className="tl-pace-mark" style={{ "--m": `${f * 100}%` }} />
        </div>
        <p className="tl-card-label">The line marks today: spending to its left is on pace. Rent, bills and subscriptions, {money(split.fixed.spent, { whole: true })} of {money(split.fixed.budget, { whole: true })}, land on set days, so they’re only flagged if they go over.</p>
      </section>

      <ul className="tl-budget-list">
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" className={`tl-budget is-${r.status}`} onClick={() => setOpen(r.id)} aria-haspopup="dialog"
              aria-label={`${r.name}: ${spentOf(r)} of ${money(r.budget, { whole: true })}, ${STATUS[r.status](r)}. Change budget`}>
              <span className={`tl-swatch tl-cat-${r.id}`}><Icon name={CATEGORY[r.id].icon} size={16} /></span>
              <span className="tl-row-main">{r.name}{" "}{" "}<span className="tl-row-sub">{spentOf(r)} of {money(r.budget, { whole: true })}</span></span>{" "}
              <span className={`tl-row-end${r.status === "over" || r.status === "ahead" ? " tl-up" : ""}`}>{STATUS[r.status](r)}</span>
              <span className="tl-budget-bar" aria-hidden="true">
                <span style={{ "--p": `${r.budget ? Math.min(100, (r.spent / r.budget) * 100) : 100}%` }} />
                {r.pace !== null && <i style={{ "--m": `${r.pace * 100}%` }} />}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="tl-btn tl-btn-ghost tl-btn-block" onClick={suggestAll}>Suggest budgets from my spending</button>
      <p className="tl-note" role="status">{note}</p>

      <Sheet open={!!row} onClose={() => setOpen(null)} labelledBy="tl-bs-h">
        <BudgetSheet key={open} row={row} months={months} onClose={() => setOpen(null)} />
      </Sheet>
    </div>
  );
}
