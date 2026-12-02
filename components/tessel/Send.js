"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMonths } from "./client";
import { ACCOUNT, CATEGORY, CONTACTS, SEND_LIMIT, balanceOf, money } from "./data";
import { addSent } from "./store";
import { Icon } from "./ui";

// Send money: who → how much (a keypad; the keyboard works too) → review → hold to send → a
// receipt. Nothing leaves the browser: the payment is kept in this browser's preview store
// (store.js), so it shows in Activity and comes off the balance, and every step says no money
// moves. "Hold to send" fills with navy (white in dark mode) over 0.9s while pressed (a clip-path wipe carrying a
// copy of the label in the fill's text colour, so the text stays readable on both sides; letting go early cancels); Enter or
// Space on the button sends at once, and under reduced motion a tap does.

const initials = (name) => name.split(" ").map((w) => w[0]).join("").slice(0, 2);
const Avatar = ({ c, size = "" }) => <span className={`tl-avatar tl-cat-${c.tone} ${size}`} aria-hidden="true">{initials(c.name)}</span>;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

function typeKey(v, k) {
  if (k === "back") return v.slice(0, -1);
  if (k === ".") return v.includes(".") ? v : (v || "0") + ".";
  if (v.includes(".") && v.split(".")[1].length >= 2) return v;
  if (v === "0") return k;
  if (v.replace(".", "").length >= 6) return v;
  return v + k;
}

export default function Send() {
  const months = useMonths();
  const [step, setStep] = useState("who");
  const [to, setTo] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(null);
  const head = useRef(null);
  const reduce = useRef(false);

  useEffect(() => { reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);

  const value = Number(amount || 0);
  const balance = months ? balanceOf(months) : 0;
  const cap = Math.min(SEND_LIMIT, balance);
  const over = value > cap;
  const ready = value > 0 && !over;

  // the keyboard types into the keypad (unless you're typing a note)
  useEffect(() => {
    if (step !== "amount") return;
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === "Backspace" ? "back" : e.key;
      if (KEYS.includes(k)) { e.preventDefault(); setAmount((v) => typeKey(v, k)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const send = () => {
    if (!ready || !to) return;
    setHolding(false);
    setDone(addSent({ to: to.name, amount: value, note: note.trim() || undefined }));
    setStep("sent");
  };
  const restart = () => { setTo(null); setAmount(""); setNote(""); setDone(null); setStep("who"); };
  const back = { amount: "who", review: "amount" }[step];
  const list = CONTACTS.filter((c) => `${c.name} ${c.handle}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="tl-screen tl-send">
      {step !== "sent" && (
        <div className="tl-flow-bar">
          {back
            ? <button type="button" className="tl-icon-btn" onClick={() => setStep(back)} aria-label="Back"><Icon name="chevL" /></button>
            : <Link href="/build/tessel/app/" className="tl-icon-btn" aria-label="Close"><Icon name="close" /></Link>}
          <ol className="tl-steps" aria-label="Steps">
            {["who", "amount", "review"].map((s, i) => <li key={s} className={["who", "amount", "review"].indexOf(step) >= i ? "is-on" : ""}><span className="tl-sr">Step {i + 1}{s === step ? " (current)" : ""}</span></li>)}
          </ol>
        </div>
      )}

      {step === "who" && (
        <>
          <h1 className="tl-h1" ref={head} tabIndex={-1}>Send money</h1>
          <label className="tl-field tl-search">
            <span className="tl-sr">Search people</span>
            <Icon name="search" size={18} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or @handle" autoComplete="off" />
          </label>
          <p className="tl-meta">People you’ve paid</p>
          <ul className="tl-rows">
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" className="tl-row" onClick={() => { setTo(c); setStep("amount"); }}>
                  <Avatar c={c} />
                  <span className="tl-row-main">{c.name}<span className="tl-row-sub">{c.handle}</span></span>
                  <Icon name="chevR" size={18} className="tl-dim" />
                </button>
              </li>
            ))}
          </ul>
          {!list.length && <p className="tl-empty">No one matches “{query}”. In the preview you can send to the five people above.</p>}
        </>
      )}

      {step === "amount" && to && (
        <>
          <div className="tl-to"><Avatar c={to} /><h1 className="tl-h3" ref={head} tabIndex={-1}>To {to.name}</h1></div>
          <p className={`tl-amount${amount ? "" : " is-empty"}${over ? " is-over" : ""}`} aria-live="polite">
            <span className="tl-amount-cur">$</span>{amount || "0"}
          </p>
          <p className={`tl-meta tl-center${over ? " tl-up" : ""}`}>
            {over ? (value > SEND_LIMIT ? `You can send up to ${money(SEND_LIMIT, { whole: true })} a day.` : "That’s more than your balance.") : <>Available {money(balance)}</>}
          </p>
          <label className="tl-field">
            <span className="tl-sr">What’s it for? (optional)</span>
            <input type="text" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="What’s it for? (optional)" autoComplete="off" />
          </label>
          <div className="tl-keypad" role="group" aria-label="Amount keypad">
            {KEYS.map((k) => (
              <button key={k} type="button" className="tl-key" onClick={() => setAmount((v) => typeKey(v, k))} aria-label={k === "back" ? "Delete" : k === "." ? "Decimal point" : k}>
                {k === "back" ? <Icon name="chevL" size={22} /> : k}
              </button>
            ))}
          </div>
          <button type="button" className="tl-btn tl-btn-primary tl-btn-block" aria-disabled={!ready} onClick={() => ready && setStep("review")}>Review</button>
        </>
      )}

      {step === "review" && to && (
        <>
          <h1 className="tl-h1" ref={head} tabIndex={-1}>Check and send</h1>
          <div className="tl-card tl-review">
            <div className="tl-review-who"><Avatar c={to} size="tl-avatar-lg" /><span><strong>{to.name}</strong><span className="tl-row-sub">{to.handle}</span></span></div>
            <p className="tl-figure tl-center">{money(value)}</p>
            <dl className="tl-dl">
              <div><dt>From</dt><dd>Everyday account {ACCOUNT.number}</dd></div>
              <div><dt>Arrives</dt><dd>Instantly</dd></div>
              <div><dt>Fee</dt><dd>Free</dd></div>
              {note.trim() && <div><dt>Note</dt><dd>{note.trim()}</dd></div>}
            </dl>
          </div>
          <p className="tl-preview-line"><Icon name="shield" size={16} /> Preview mode: nothing is sent and no money moves.</p>
          <button type="button" className={`tl-btn tl-btn-primary tl-btn-block tl-hold${holding ? " is-holding" : ""}`}
            onPointerDown={(e) => { if (!reduce.current && e.button === 0) setHolding(true); }}
            onPointerUp={() => setHolding(false)} onPointerLeave={() => setHolding(false)} onPointerCancel={() => setHolding(false)}
            onClick={(e) => { if (e.detail === 0 || reduce.current) send(); }}
            onContextMenu={(e) => e.preventDefault()}
            aria-describedby="tl-hold-how">
            <span className="tl-hold-label">Hold to send {money(value)}</span>
            <span className="tl-hold-fill" onAnimationEnd={send} aria-hidden="true"><span>Hold to send {money(value)}</span></span>
          </button>
          <p id="tl-hold-how" className="tl-meta tl-center">Press and hold, or press Enter.</p>
        </>
      )}

      {step === "sent" && done && (
        <div className="tl-sent">
          <div className="tl-burst" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ "--a": `${i * 60 + 15}deg` }} />)}
            <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" /><path d="M20 33l8 8 16-17" /></svg>
          </div>
          <h1 className="tl-h1 tl-center" ref={head} tabIndex={-1}>Sent</h1>
          <p className="tl-figure tl-center">{money(done.amount)}</p>
          <p className="tl-meta tl-center">to {done.to} · arrives instantly</p>
          <div className="tl-card">
            <dl className="tl-dl">
              <div><dt>When</dt><dd>{new Date(done.at).toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })} today</dd></div>
              <div><dt>Reference</dt><dd>{done.ref}</dd></div>
              {done.note && <div><dt>Note</dt><dd>{done.note}</dd></div>}
              <div><dt>Category</dt><dd>{CATEGORY.transfer?.name || "Sent to a person"}</dd></div>
            </dl>
          </div>
          <p className="tl-preview-line"><Icon name="shield" size={16} /> Preview mode: no money moved. It’s kept in this browser so you can see it in Activity.</p>
          <div className="tl-btn-stack">
            <Link href="/build/tessel/app/" className="tl-btn tl-btn-primary tl-btn-block">Done</Link>
            <button type="button" className="tl-btn tl-btn-ghost tl-btn-block" onClick={restart}>Send to someone else</button>
          </div>
        </div>
      )}
    </div>
  );
}
