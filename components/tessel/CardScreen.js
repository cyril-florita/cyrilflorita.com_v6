"use client";

import { useState } from "react";
import Card3D from "./Card3D";
import { ACCOUNT } from "./data";
import { Icon, Sample } from "./ui";

// Card: the card in 3D (Card3D.js; the CSS card without a GPU). Freeze frosts both faces over;
// Show details turns the card to its back, where the sample number is (Stripe's public debit
// test number); controls below. State lasts for the visit only.

export default function CardScreen() {
  const [frozen, setFrozen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [online, setOnline] = useState(true);
  const [abroad, setAbroad] = useState(false);

  return (
    <div className="tl-screen tl-card-screen">
      <div className="tl-screen-head">
        <h1 className="tl-h1">Your card</h1>
        <p className="tl-meta">Debit · {reveal ? ACCOUNT.card.number : `•••• ${ACCOUNT.card.last4}`} <Sample>Sample card</Sample></p>
      </div>
      <Card3D frozen={frozen} flipped={reveal} className="tl-card3d-app"
        label={`Your Tessel debit card${frozen ? ", frozen" : ""}${reveal ? `, back: ${ACCOUNT.card.number}, valid through ${ACCOUNT.card.expires}` : ""} (sample)`} />
      <p className="tl-sr" role="status">{frozen ? "Card frozen. New payments will be declined." : "Card active."}</p>
      <div className="tl-actions">
        <button type="button" className={`tl-action${frozen ? " is-on" : ""}`} aria-pressed={frozen} onClick={() => setFrozen(!frozen)}>
          <Icon name="snow" /><span>{frozen ? "Unfreeze" : "Freeze"}</span>
        </button>
        <button type="button" className={`tl-action${reveal ? " is-on" : ""}`} aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
          <Icon name="eye" /><span>{reveal ? "Hide details" : "Show details"}</span>
        </button>
      </div>
      <section className="tl-card" aria-labelledby="tl-ctl-h">
        <h2 id="tl-ctl-h" className="tl-h3">Controls</h2>
        <ul className="tl-rows">
          <li className="tl-row">
            <span className="tl-row-main" id="tl-online">Online payments<span className="tl-row-sub">Shops, apps and subscriptions</span></span>
            <button type="button" role="switch" aria-checked={online} aria-labelledby="tl-online" className="tl-switch" onClick={() => setOnline(!online)}><span /></button>
          </li>
          <li className="tl-row">
            <span className="tl-row-main" id="tl-abroad">Payments abroad<span className="tl-row-sub">Off until you travel</span></span>
            <button type="button" role="switch" aria-checked={abroad} aria-labelledby="tl-abroad" className="tl-switch" onClick={() => setAbroad(!abroad)}><span /></button>
          </li>
          <li className="tl-row">
            <span className="tl-row-main">Daily spending limit<span className="tl-row-sub">Resets at midnight</span></span>
            <span className="tl-row-end">$1,500</span>
          </li>
        </ul>
      </section>
      <p className="tl-meta tl-center">The number on the back is a public test number, not a real card.</p>
    </div>
  );
}
