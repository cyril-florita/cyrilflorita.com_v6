"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMonths } from "./client";
import { GOAL_TILES, featureData } from "./featureData";

// The four points under the web app's picture. Each has, under its words, a small drawing of what it
// says, made of the app's own numbers (featureData.js), instead of an icon: three months and the
// budget they suggest, this month against the same days of the last, the accounts in one stack, and
// a goal filling up tile by tile. All four are one height, and in each a solid shape touches the top
// and the foot of it, so the row starts and ends on two straight lines. A drawing builds itself
// once, when it's scrolled to (landing3d.css).
// The points themselves are in the page's HTML; the drawings depend on today's date, so they come
// in the browser, in space kept for them. They repeat the words beside them, so they're aria-hidden.

const pct = (n) => `${(n * 100).toFixed(2)}%`;

function Budget({ bars, line, amount }) {
  return (
    <div className="fp-budget">
      <div className="fp-bars">{bars.map((b, i) => <i key={b.short} style={{ height: pct(b.share), "--i": i }} />)}</div>
      <div className="fp-months">{bars.map((b) => <span key={b.short}>{b.short}</span>)}</div>
      <div className="fp-line" style={{ "--at": line }}><strong>{amount}</strong><span>Groceries</span></div>
    </div>
  );
}

function Compare({ now, last }) {
  return (
    <div className="fp-compare">
      <div><i className="is-now" style={{ width: pct(now.share) }} /></div>
      <p><span>{now.label}</span><b>{now.amount}</b></p>
      <p><span>{last.label}</span><b>{last.amount}</b></p>
      <div><i style={{ width: pct(last.share) }} />{last.rest > 0.01 && <u style={{ width: `calc(${pct(last.rest)} - 3px)` }} />}</div>
    </div>
  );
}

const Accounts = ({ list }) => (
  <div className="fp-accounts">{list.map((a, i) => <p key={a.id} style={{ "--i": i }}><span>{a.name}</span><b>{a.amount}</b></p>)}</div>
);

function Goal({ filled, saved, target, payday }) {
  return (
    <div className="fp-goal">
      <div>{Array.from({ length: GOAL_TILES }, (_, i) => <i key={i} className={i < filled ? "is-full" : i === filled ? "is-next" : undefined} style={{ "--i": i }} />)}</div>
      <p><strong>{saved}</strong><span>of {target}</span></p>
      <p><b>+{payday}</b><span>a payday</span></p>
    </div>
  );
}

const POINTS = [
  { title: "Budgets, suggested", text: "Each one starts at your average for the last three months. Change any of them in a tap.", draw: (d) => <Budget {...d.budget} /> },
  { title: "Fair comparisons", text: "Halfway through a month, you’re compared with the same days of the last one.", draw: (d) => <Compare {...d.compare} /> },
  { title: "Every account together", text: "Checking, savings, and cards from any bank. Paying off a card isn’t counted twice.", draw: (d) => <Accounts list={d.accounts} /> },
  { title: "A savings goal", text: "Name what you’re saving for, and see what each payday adds to it.", draw: (d) => <Goal {...d.goal} /> },
];

export default function FeaturePieces() {
  const months = useMonths({ plain: true });
  const data = useMemo(() => months && featureData(months), [months]);
  const list = useRef(null);
  const [drawn, setDrawn] = useState(() => POINTS.map(() => false));

  useEffect(() => {
    if (!data) return;
    const boxes = [...list.current.querySelectorAll(".fp")];
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).map((e) => boxes.indexOf(e.target));
      if (!hit.length) return;
      hit.forEach((i) => io.unobserve(boxes[i]));
      setDrawn((was) => was.map((v, i) => v || hit.includes(i)));
    }, { threshold: 0.6 });
    boxes.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, [data]);

  return (
    <ul className="tl-features" ref={list} data-reveal>
      {POINTS.map((p, i) => (
        <li key={p.title} className="tl-feature">
          <h3 className="tl-h3">{p.title}</h3>
          <p>{p.text}</p>
          <div className={`fp${drawn[i] ? " is-drawn" : ""}`} aria-hidden="true">{data && p.draw(data)}</div>
        </li>
      ))}
    </ul>
  );
}
