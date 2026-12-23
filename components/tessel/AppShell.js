"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ModeToggle } from "./client";
import { hasPrefs, resetPrefs, usePrefs } from "./store";
import { Icon, Logo } from "./ui";

// The app's frame: a phone-width column (centred on wider screens, with the page's paper
// around it), a top bar with the logo and light/dark toggle, the screen, and a bottom tab bar.
// The current tab is read from the path (trailing slash stripped: the export uses trailingSlash).
// Beside it on desktop, the preview note, with a way to undo what you changed.

const TABS = [
  { href: "/build/tessel/app/", label: "Home", icon: "home" },
  { href: "/build/tessel/app/insights/", label: "Insights", icon: "insights" },
  { href: "/build/tessel/app/budgets/", label: "Budgets", icon: "budget" },
  { href: "/build/tessel/app/recurring/", label: "Recurring", icon: "repeat" },
  { href: "/build/tessel/app/activity/", label: "Activity", icon: "list" },
];

export default function AppShell({ children }) {
  const path = (usePathname() || "").replace(/\/$/, "") + "/";
  const prefs = usePrefs();
  return (
    <div className="tl-app-page">
      <div className="tl-app">
        <header className="tl-app-bar">
          <a href="/build/tessel/" className="tl-app-home" aria-label="Tessel home"><Logo size={22} /></a>
          <div className="tl-app-bar-end">
            <span className="tl-preview-pill">Preview</span>
            <ModeToggle />
          </div>
        </header>
        <main id="main" className="tl-app-main" tabIndex={-1}>{children}</main>
        <nav className="tl-tabs" aria-label="App">
          {TABS.map((t) => {
            const on = path === t.href;
            return (
              <Link key={t.href} href={t.href} className={`tl-tab${on ? " is-on" : ""}`} aria-current={on ? "page" : undefined}>
                <Icon name={t.icon} size={22} />
                <span>{t.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <AppAside>
        {hasPrefs(prefs) && (
          <button type="button" className="tl-link tl-link-btn" onClick={resetPrefs}>Undo my changes</button>
        )}
      </AppAside>
    </div>
  );
}

export function AppAside({ children, text }) {
  return (
    <aside className="tl-app-aside">
      <p><strong>Preview mode.</strong> {text || "Tessel is a design concept. The banks, accounts and payments are samples: nothing is connected, and budgets or categories you change stay in this browser."}</p>
      {children}
      <a href="/build/tessel/" className="tl-link">About Tessel</a>
    </aside>
  );
}
