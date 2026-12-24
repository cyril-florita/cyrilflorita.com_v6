"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ModeToggle, ToTop, hideOnScroll, useMonths } from "./client";
import { ACCOUNTS, balances, money } from "./data";
import { hasPrefs, resetPrefs, usePrefs } from "./store";
import { Icon, Logo } from "./ui";
import WallLight from "./WallLight";

// The web app's frame. On a computer: a sidebar (the screens, the connected accounts with their
// balances, a note on where changes are kept) beside a full-width page. Between 701 and 1279px the sidebar
// narrows to a rail of icons; on phones it's a top bar, with the screens in a bar at the bottom.
// It's one header and one nav, laid out three ways in app/build/tessel/app/app.css.
// The current screen is read from the path (trailing slash stripped: the export uses trailingSlash).

const SCREENS = [
  { href: "/build/tessel/app/", label: "Home", icon: "home" },
  { href: "/build/tessel/app/insights/", label: "Insights", icon: "insights" },
  { href: "/build/tessel/app/budgets/", label: "Budgets", icon: "budget" },
  { href: "/build/tessel/app/recurring/", label: "Recurring", icon: "repeat" },
  { href: "/build/tessel/app/activity/", label: "Activity", icon: "list" },
  { href: "/build/tessel/app/savings/", label: "Savings", icon: "goal", wide: true },   // on phones, from Home's goal card
];

function SideAccounts() {
  const months = useMonths();
  const bal = months ? balances(months, new Date()) : null;
  return (
    <section className="tl-side-acc" aria-labelledby="tl-side-acc-h">
      <h2 id="tl-side-acc-h" className="tl-meta">Accounts · Read-only</h2>
      <ul>
        {ACCOUNTS.map((a) => (
          <li key={a.id}>
            <span className="tl-side-acc-name">{a.name}</span>
            <span className="tl-side-acc-bal">{bal ? money(bal[a.id]) : ""}</span>
            <span className="tl-side-acc-sub">{a.kind} ···· {a.last4}</span>
          </li>
        ))}
      </ul>
      <a href="/build/tessel/start/" className="tl-side-add"><Icon name="plus" size={16} /> Connect Another</a>
    </section>
  );
}

export default function AppShell({ children }) {
  const path = (usePathname() || "").replace(/\/$/, "") + "/";
  const prefs = usePrefs();
  const side = useRef(null);
  useEffect(() => hideOnScroll(side.current, { atEnd: true }), []);       // on phones (app.css): the top bar and the one along the bottom
  return (
    <div className="tl-ws">
      <a href="#main" className="tl-skip">Skip to content</a>
      <WallLight />
      <header className="tl-side" ref={side}>
        <div className="tl-side-top">
          <a href="/build/tessel/" className="tl-app-home" aria-label="Tessel home"><Logo size={24} /></a>
          <ModeToggle />
        </div>
        <nav className="tl-side-nav" aria-label="App">
          {SCREENS.map((s) => {
            const on = path === s.href;
            return (
              <Link key={s.href} href={s.href} className={`tl-side-link${on ? " is-on" : ""}${s.wide ? " is-wide" : ""}`} aria-current={on ? "page" : undefined}>
                <Icon name={s.icon} size={20} />
                <span>{s.label}</span>
              </Link>
            );
          })}
        </nav>
        <SideAccounts />
        <div className="tl-side-foot">
          <p className="tl-side-note"><strong>This is only a demo.</strong> Budgets and categories you change stay in this browser.</p>
          {hasPrefs(prefs) && <button type="button" className="tl-link tl-link-btn tl-side-undo" onClick={resetPrefs}>Undo My Changes</button>}
        </div>
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <ToTop />
    </div>
  );
}
