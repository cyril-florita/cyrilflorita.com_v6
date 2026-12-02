"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ModeToggle } from "./client";
import { Icon, Logo } from "./ui";

// The app's frame: a phone-width column (centred on wider screens, with the page's paper
// around it), a top bar with the logo and light/dark toggle, the screen, and a bottom tab bar.
// The current tab is read from the path (trailing slash stripped: the export uses trailingSlash).

const TABS = [
  { href: "/build/tessel/app/", label: "Home", icon: "home" },
  { href: "/build/tessel/app/insights/", label: "Insights", icon: "insights" },
  { href: "/build/tessel/app/activity/", label: "Activity", icon: "list" },
  { href: "/build/tessel/app/card/", label: "Card", icon: "card" },
];

export default function AppShell({ children }) {
  const path = (usePathname() || "").replace(/\/$/, "") + "/";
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
      <aside className="tl-app-aside">
        <p><strong>Preview mode.</strong> Tessel is a design concept, not a bank. The account, card and every figure here are sample data, and no money moves.</p>
        <a href="/build/tessel/" className="tl-link">About Tessel</a>
      </aside>
    </div>
  );
}
