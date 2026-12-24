"use client";

import { useState } from "react";
import { Detail } from "./Sheet";
import { CATEGORIES, CATEGORY, TRANSFER, accountOf, budgetRows, money, overBy, refOf, shortDay, upcoming } from "./data";
import { budgetsOf, setCategory, usePrefs } from "./store";
import { Icon } from "./ui";

// One payment's details, in a sheet (from Home's Latest) or, on a computer, in Activity's pane: the amount,
// when, which account it came from, its category (which can be changed: the mosaic and budgets
// follow, and the change is kept in this browser), how that budget stands this month, when a
// monthly one comes next, and how often you've been there this month.

const time = (d) => d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function CategoryPicker({ value, onPick }) {
  return (
    <div className="tl-cat-pick" role="radiogroup" aria-labelledby="tl-pick-h">
      {CATEGORIES.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} tabIndex={value === c.id ? 0 : -1}
          className={`tl-chip tl-cat-chip${value === c.id ? " is-on" : ""}`} onClick={() => onPick(c.id)}
          onKeyDown={(e) => {
            const n = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!n) return; e.preventDefault();
            const i = CATEGORIES.findIndex((x) => x.id === value);
            const nx = CATEGORIES[(i + n + CATEGORIES.length) % CATEGORIES.length];
            onPick(nx.id);
            e.currentTarget.parentElement.querySelectorAll("[role=radio]")[CATEGORIES.indexOf(nx)]?.focus();
          }}>
          <span className={`tl-dot tl-cat-${c.id}`} aria-hidden="true" />{c.name}
        </button>
      ))}
    </div>
  );
}

function Details({ t, months, onClose }) {
  const prefs = usePrefs();
  const [category, setCat] = useState(t.category);   // follows the change straight away (the months rebuild behind)
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState("");
  const isIn = t.amount > 0;
  const isTransfer = t.category === "transfer";
  const cat = isTransfer ? TRANSFER : CATEGORY[category];
  const original = t.was ?? t.category;

  const month = months.find((m) => m.year === t.date.getFullYear() && m.month === t.date.getMonth());
  const here = month ? month.tx.filter((x) => x.merchant === t.merchant && x.amount < 0) : [];
  const visits = !isIn && !isTransfer && !t.recurring && here.length > 1
    ? { n: here.filter((x) => x.date <= t.date).length, count: here.length, total: here.reduce((s, x) => s - x.amount, 0), label: month.label, current: month.current }
    : null;
  const next = t.recurring ? upcoming(months, new Date(), 40).find((u) => u.merchant === t.merchant) : null;
  const budget = !isIn && !isTransfer && month?.current ? budgetRows(month, budgetsOf(prefs)).find((r) => r.id === category) : null;
  const acc = accountOf(t);
  const canChange = !isIn && !isTransfer;

  const pick = (id) => {
    setCat(id);
    setCategory(refOf(t), id, original);
    setNote(id === original ? `Back in ${CATEGORY[id].name}.` : `Moved to ${CATEGORY[id].name}. Your mosaic and budgets now count it there.`);
  };

  return (
    <div className="tl-sheet-body tl-tx">
      <div className="tl-sheet-head">
        <span className={`tl-swatch tl-swatch-lg ${isIn ? "tl-swatch-in" : isTransfer ? "tl-swatch-ink" : `tl-cat-${category}`}`}>
          <Icon name={isIn ? "income" : cat?.icon} size={22} />
        </span>
        <div>
          <h2 id="tl-tx-h" className="tl-h2">{t.merchant}</h2>
          <p className="tl-card-label">{t.note || (isIn ? "Money in" : cat?.name)}{t.recurring ? " · Monthly" : ""}</p>
        </div>
        <button type="button" className="tl-icon-btn tl-sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <p className={`tl-figure tl-figure-sm${isIn ? " tl-in" : ""}`}>{money(t.amount, { sign: true })}</p>
      {visits && (
        <p className="tl-tx-insight">
          <Icon name="insights" size={16} />
          <span>Visit {visits.n} of {visits.count} to {t.merchant} in {visits.label}{visits.current ? " so far" : ""}, {money(visits.total)} in all.</span>
        </p>
      )}
      <dl className="tl-dl">
        <div><dt>When</dt><dd>{time(t.date)}</dd></div>
        <div><dt>{isIn ? "Paid into" : "Paid from"}</dt><dd>{acc.name} ···· {acc.last4}</dd></div>
        <div><dt>Category</dt><dd>{isIn ? "Money in" : isTransfer ? "Transfer, not spending" : cat.name}</dd></div>
        {budget && <div><dt>{cat.name} budget</dt><dd className={budget.left < 0 ? "tl-up" : ""}>{budget.left < 0 ? overBy(budget) : `${money(budget.left, { whole: true })} left`} of {money(budget.budget, { whole: true })}</dd></div>}
        {next && <div><dt>Repeats</dt><dd>Monthly · next on {shortDay(next.date)}{next.estimate ? " (estimated)" : ""}</dd></div>}
      </dl>
      {canChange && (
        picking ? (
          <div className="tl-cat-picking">
            <h3 className="tl-h3" id="tl-pick-h">Move to</h3>
            <CategoryPicker value={category} onPick={pick} />
            <button type="button" className="tl-btn tl-btn-ghost tl-btn-block" onClick={() => setPicking(false)}>Done</button>
          </div>
        ) : (
          <button type="button" className="tl-btn tl-btn-ghost tl-btn-block" onClick={() => setPicking(true)}><Icon name="tag" size={18} /> Change Category</button>
        )
      )}
      <p className="tl-note" role="status">{note}</p>
    </div>
  );
}

// `pane`: beside the list (Activity on a computer), where `tx` may be a default and `pick` what was chosen.
export default function TxSheet({ tx, months, onClose, pane = false, pick = null }) {
  return (
    <Detail wide={pane} open={!!tx} pick={pick} onClose={onClose} labelledBy="tl-tx-h">
      {tx && <Details key={refOf(tx)} t={tx} months={months} onClose={onClose} />}
    </Detail>
  );
}
