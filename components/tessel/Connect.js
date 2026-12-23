"use client";

import { useEffect, useRef, useState } from "react";
import Mosaic from "./Mosaic";
import { AppAside } from "./AppShell";
import { ModeToggle, useMonths } from "./client";
import { ACCOUNT_BY, BANKS, CATEGORIES, PRICE, money, openingMonth, recurring, spendByCategory, totalOut } from "./data";
import { Icon, Logo, Sample } from "./ui";

// Connecting your accounts: the first two minutes, simulated. Choose a bank, sign in on the
// bank's own screen (a sample login, read-only fields: nothing anyone types is taken or kept),
// pick the accounts, add the card Tessel spotted in the payments, then watch the payments being
// read and sorted until the month's mosaic builds itself. Only the two sample banks have
// accounts; every step says it's a preview, and nothing is connected or charged.

const STEPS = ["bank", "signin", "accounts", "more", "build"];
const SAMPLE_LOGIN = { larkspur: "alex.rivera", fernway: "arivera92" };

// A radio group of choice cards, with arrow keys (roving tabindex).
function Choices({ items, value, onChange, label }) {
  return (
    <div className="tl-choices" role="radiogroup" aria-label={label}>
      {items.map((d) => (
        <button key={d.id} type="button" role="radio" aria-checked={value === d.id} tabIndex={value === d.id ? 0 : -1}
          className={`tl-choice${value === d.id ? " is-on" : ""}`} onClick={() => onChange(d.id)}
          onKeyDown={(e) => {
            const i = items.findIndex((x) => x.id === value);
            const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
            if (!n) return; e.preventDefault();
            const nx = items[(i + n + items.length) % items.length]; onChange(nx.id);
            e.currentTarget.parentElement.querySelectorAll("[role=radio]")[items.indexOf(nx)]?.focus();
          }}>
          <span className="tl-swatch tl-swatch-ink"><Icon name="bank" size={18} /></span>
          <span className="tl-row-main">{d.name}{" "}<span className="tl-row-sub">{d.accounts ? d.sub : `${d.sub} · not in the preview`}</span></span>
          <span className="tl-radio" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export default function Connect() {
  const months = useMonths();
  const [step, setStep] = useState("welcome");
  const [bank, setBank] = useState("larkspur");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState({});           // account id → on
  const [connected, setConnected] = useState([]);     // bank ids
  const [signing, setSigning] = useState(false);
  const [checks, setChecks] = useState(0);
  const [note, setNote] = useState("");
  const head = useRef(null);

  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    if (!signing) return;
    const t = setTimeout(() => { setSigning(false); setPicked(Object.fromEntries(BANKS.find((b) => b.id === bank).accounts.map((a) => [a, true]))); setStep("accounts"); }, 1300);
    return () => clearTimeout(t);
  }, [signing, bank]);

  // the payments read, sorted and summed: real figures from the sample months
  const all = months ? months.flatMap((m) => m.tx) : [];
  const month = months ? months[openingMonth(months)] : null;
  const spend = month ? spendByCategory(month) : [];
  const CHECKS = [
    `Reading four months of payments (${all.length})`,
    `Sorting them into ${CATEGORIES.length} categories`,
    `Finding bills and subscriptions (${months ? recurring(months).length : 0})`,
    "Suggesting a budget for each category",
    "Building your mosaic",
  ];
  useEffect(() => {
    if (step !== "build") return;
    if (checks >= CHECKS.length) { const t = setTimeout(() => setStep("ready"), 600); return () => clearTimeout(t); }
    const t = setTimeout(() => setChecks((v) => v + 1), 700);
    return () => clearTimeout(t);
  }, [step, checks, CHECKS.length]);

  const go = (s) => { setNote(""); if (s === "build") setChecks(0); setStep(s); };
  const at = STEPS.indexOf(step);
  const b = BANKS.find((x) => x.id === bank);
  const q = query.trim().toLowerCase();
  const list = BANKS.filter((x) => !q || x.name.toLowerCase().includes(q));
  const chooseBank = () => {
    if (!b.accounts) { setNote(`${b.name} isn’t in the preview. Choose Larkspur Bank or Fernway, which have sample accounts.`); return; }
    go("signin");
  };
  const count = Object.values(picked).filter(Boolean).length;
  const back = () => go(at <= 0 ? "welcome" : step === "accounts" ? "bank" : STEPS[at - 1]);

  return (
    <div className="tl-app-page">
      <div className="tl-app tl-open">
        <header className="tl-app-bar">
          <a href="/build/tessel/" className="tl-app-home" aria-label="Tessel home"><Logo size={22} /></a>
          <div className="tl-app-bar-end"><span className="tl-preview-pill">Preview</span><ModeToggle /></div>
        </header>
        <main id="main" className="tl-app-main" tabIndex={-1}>
          <div className="tl-screen">
            {at >= 0 && step !== "build" && (
              <div className="tl-flow-bar">
                <button type="button" className="tl-icon-btn" onClick={back} aria-label="Back"><Icon name="chevL" /></button>
                <ol className="tl-steps" aria-label="Steps">
                  {STEPS.map((s, i) => <li key={s} className={at >= i ? "is-on" : ""}><span className="tl-sr">Step {i + 1} of {STEPS.length}{s === step ? " (current)" : ""}</span></li>)}
                </ol>
              </div>
            )}

            {step === "welcome" && (
              <div className="tl-open-welcome">
                <h1 className="tl-display tl-display-sm" ref={head} tabIndex={-1}>Your month, <em>in two minutes.</em></h1>
                <p className="tl-lede">Connect your bank and your card, and Tessel reads the last four months of payments, sorts them, and builds your mosaic.</p>
                <ul className="tl-rows tl-open-list">
                  <li className="tl-row"><span className="tl-swatch tl-cat-housing"><Icon name="bank" size={16} /></span><span className="tl-row-main">Choose your bank<span className="tl-row-sub">Banks, credit unions and cards</span></span></li>
                  <li className="tl-row"><span className="tl-swatch tl-cat-groceries"><Icon name="lock" size={16} /></span><span className="tl-row-main">Sign in on your bank’s screen<span className="tl-row-sub">Tessel never sees your password</span></span></li>
                  <li className="tl-row"><span className="tl-swatch tl-cat-transport"><Icon name="check" size={16} /></span><span className="tl-row-main">Pick the accounts<span className="tl-row-sub">Read-only: Tessel can’t move money</span></span></li>
                  <li className="tl-row"><span className="tl-swatch tl-cat-dining"><Icon name="insights" size={16} /></span><span className="tl-row-main">Your mosaic builds<span className="tl-row-sub">With budgets suggested from your spending</span></span></li>
                </ul>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> Preview mode: sample banks and a sample login. Nothing is connected, and nothing you type is kept.</p>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={() => go("bank")}>Start <Icon name="arrow" size={18} /></button>
              </div>
            )}

            {step === "bank" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Choose your bank</h1>
                <label className="tl-field tl-search">
                  <span className="tl-sr">Search banks</span>
                  <Icon name="search" size={18} />
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search banks and cards" autoComplete="off" />
                </label>
                {list.length ? <Choices items={list} value={bank} onChange={(id) => { setBank(id); setNote(""); }} label="Bank" />
                  : <p className="tl-empty">No sample bank matches “{query.trim()}”. <button type="button" className="tl-link tl-link-btn" onClick={() => setQuery("")}>Show all</button></p>}
                <p className="tl-meta"><Sample>Sample banks</Sample></p>
                <p className="tl-note" role="status">{note}</p>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={chooseBank}>Continue <Icon name="arrow" size={18} /></button>
              </>
            )}

            {step === "signin" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Sign in to {b.name}</h1>
                <p className="tl-preview-line"><Icon name="lock" size={16} /> This is {b.name}’s own screen. Tessel never sees your password, and gets read-only access.</p>
                <div className={`tl-bank-panel is-${bank}`}>
                  <p className="tl-bank-name"><Icon name="bank" size={20} /> {b.name}</p>
                  <label className="tl-ro-field"><span>Username</span><input type="text" value={SAMPLE_LOGIN[bank]} readOnly autoComplete="off" tabIndex={-1} /></label>
                  <label className="tl-ro-field"><span>Password</span><input type="password" value="sample-password" readOnly autoComplete="off" tabIndex={-1} /></label>
                  <button type="button" className="tl-btn tl-btn-block tl-bank-btn" aria-disabled={signing} onClick={() => !signing && setSigning(true)}>
                    {signing ? "Signing in…" : `Sign in to ${b.name}`}
                  </button>
                </div>
                <p className="tl-sr" role="status">{signing ? "Signing in" : ""}</p>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> A sample login, filled in for the preview. Nothing is sent anywhere.</p>
              </>
            )}

            {step === "accounts" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Which accounts?</h1>
                <p className="tl-meta">From {b.name}. Tessel will see their balances and payments, read-only.</p>
                <div className="tl-choices">
                  {b.accounts.map((id) => {
                    const a = ACCOUNT_BY[id];
                    return (
                      <label key={id} className={`tl-choice${picked[id] ? " is-on" : ""}`}>
                        <span className="tl-swatch tl-swatch-ink"><Icon name={id === "card" ? "card" : "bank"} size={18} /></span>
                        <span className="tl-row-main">{a.name}{" "}<span className="tl-row-sub">{a.kind} ···· {a.last4}</span></span>
                        <input type="checkbox" className="tl-check-input" checked={!!picked[id]} onChange={(e) => setPicked({ ...picked, [id]: e.target.checked })} />
                        <span className="tl-box" aria-hidden="true"><Icon name="check" size={14} /></span>
                      </label>
                    );
                  })}
                </div>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" aria-disabled={!count}
                  onClick={() => { if (!count) return; setConnected([...new Set([...connected, bank])]); go("more"); }}>
                  Connect {count} {count === 1 ? "account" : "accounts"} <Icon name="arrow" size={18} />
                </button>
              </>
            )}

            {step === "more" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>{connected.length > 1 ? "Both connected" : `${BANKS.find((x) => x.id === connected[0])?.name} is connected`}</h1>
                <ul className="tl-rows tl-card">
                  {connected.flatMap((id) => BANKS.find((x) => x.id === id).accounts).map((id) => (
                    <li key={id} className="tl-row">
                      <span className="tl-swatch tl-swatch-in"><Icon name="check" size={16} /></span>
                      <span className="tl-row-main">{ACCOUNT_BY[id].name}{" "}<span className="tl-row-sub">{ACCOUNT_BY[id].kind} ···· {ACCOUNT_BY[id].last4} · read-only</span></span>
                    </li>
                  ))}
                </ul>
                {!connected.includes("fernway") && (
                  <div className="tl-card tl-spotted">
                    <p className="tl-tx-insight"><Icon name="insights" size={16} /><span>Your checking pays <strong>Fernway Card</strong> every month. Add the card too, so what you spend on it shows in your mosaic.</span></p>
                    <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={() => { setBank("fernway"); go("signin"); }}>Add Fernway Card</button>
                  </div>
                )}
                <button type="button" className={`tl-btn tl-btn-block ${connected.includes("fernway") ? "tl-btn-primary" : "tl-btn-ghost"}`} onClick={() => go("build")}>
                  {connected.includes("fernway") ? <>Build my mosaic <Icon name="arrow" size={18} /></> : "Skip for now"}
                </button>
              </>
            )}

            {step === "build" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Reading your payments</h1>
                <ul className="tl-checks" aria-live="polite">
                  {CHECKS.map((c, i) => (
                    <li key={i} className={i < checks ? "is-done" : i === checks ? "is-now" : ""}>
                      <span className="tl-check-dot" aria-hidden="true">{i < checks ? <Icon name="check" size={16} /> : null}</span>
                      <span>{c}</span>
                      <span className="tl-sr">{i < checks ? " (done)" : i === checks ? " (working)" : ""}</span>
                    </li>
                  ))}
                </ul>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> Sample payments, generated in your browser. No real account is read.</p>
              </>
            )}

            {step === "ready" && month && (
              <div className="tl-ready">
                <div className="tl-ready-mosaic"><Mosaic spend={spend} interactive={false} /></div>
                <h1 className="tl-display tl-display-sm tl-center" ref={head} tabIndex={-1}>Here’s your <em>{month.label}.</em></h1>
                <p className="tl-lede tl-center">{money(totalOut(month), { whole: true })} spent{month.current ? " so far" : ""}, across {spend.length} categories. Your budgets start from your last three months; change any of them in a tap.</p>
                <a href="/build/tessel/app/" className="tl-btn tl-btn-primary tl-btn-block">Open Tessel <Icon name="arrow" size={18} /></a>
                <p className="tl-meta tl-center">Free for {PRICE.trialDays} days, then ${PRICE.month} a month. Preview mode: nothing was connected and nothing is charged.</p>
              </div>
            )}
          </div>
        </main>
      </div>
      <AppAside text="Tessel is a design concept. Connecting uses sample banks and a sample login: nothing is connected, nothing you type is kept, and nothing is charged." />
    </div>
  );
}
