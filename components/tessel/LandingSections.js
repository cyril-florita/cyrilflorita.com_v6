import { PricingCard } from "./Landing";
import LoopClip from "./LoopClip";
import TurnBand from "./TurnBand";
import { PHOTOS, UNSPLASH, profile } from "./photos";
import { ACCOUNTS, PRICE } from "./data";
import { Icon, Logo } from "./ui";
import Year from "@/components/Year";

// The landing page's sections after the story: the web app's picture, safety, price, questions, and
// the footer, which opens with the last call to action and ends with the credits for the photos in the tiles. The safety section's glass case and the footer's turning logo are rendered in Blender from
// the brand film's tiles (scripts/tessel/brand_stills.py: glass, band); styles in landing3d.css.

const APP = "/build/tessel/app/";
const START = "/build/tessel/start/";
const IMG = "/build/tessel/landing/";
const CREDITS = Object.keys(PHOTOS);

// The safety points' icons, drawn for them, each over its words (.tl-point-icon). One color and one
// weight: a part of each in blue was tried, and the user didn't like them two-toned.
const SLASH = "M6 34 34 6";
const MARKS = {
  bank: <path d="M5 15 20 6l15 9zM9.5 19.5V29M30.5 19.5V29M5 33.5h30M17.2 22.5v-2a2.8 2.8 0 0 1 5.6 0v2M16.5 22.5h7a1 1 0 0 1 1 1V28a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-4.5a1 1 0 0 1 1-1z" />,
  eye: <><path d="M3 20S9 9 20 9s17 11 17 11-6 11-17 11S3 20 3 20z" /><circle cx="20" cy="20" r="5" /></>,
  tag: (
    <>
      <mask id="tl-tag-cut"><rect width="40" height="40" fill="#FFF" stroke="none" /><path d={SLASH} stroke="#000" strokeWidth="6" /></mask>
      <g mask="url(#tl-tag-cut)"><path d="M7 8.5A1.5 1.5 0 0 1 8.5 7h10.3a3 3 0 0 1 2.1.9l12.2 12.2a3 3 0 0 1 0 4.2l-8.8 8.8a3 3 0 0 1-4.2 0L7.9 20.9a3 3 0 0 1-.9-2.1z" /><circle cx="13.5" cy="13.5" r="1.8" /></g>
      <path d={SLASH} />
    </>
  ),
  plug: <path d="M1 20h6M7 14a3 3 0 0 1 3-3h4.5v18H10a3 3 0 0 1-3-3zM39 20h-6M33 14a3 3 0 0 0-3-3h-4.5v18H30a3 3 0 0 0 3-3zM25.5 16H20M25.5 24H20" />,
};
const MARK_LEFT = { bank: 4, eye: 2, tag: 5, plug: 0 };                    // where each starts, to line it up with its words
const SAFE = [
  { mark: "bank", title: "Your bank sign-in stays with your bank", text: "You sign in on your bank’s own screen. Tessel never sees or stores your password." },
  { mark: "eye", title: "Read-only, always", text: "Tessel can see balances and payments. It can’t move money, pay anyone, or change a thing." },
  { mark: "tag", title: "No ads, and your data isn’t for sale", text: "You pay for Tessel, so it works for you. Your payments are never sold or shared with advertisers." },
  { mark: "plug", title: "Disconnect in a tap", text: "Remove an account, or delete everything, whenever you like." },
];
const FAQ = [
  { q: "Is it safe to connect my accounts?", a: "You sign in on your bank’s own screen, so Tessel never sees your password, and the connection is read-only: Tessel can see balances and payments, but it can’t move money or make payments. You can disconnect an account, or delete everything, at any time." },
  { q: "Which accounts can I connect?", a: "Checking, savings, and credit cards from US banks, credit unions, and card issuers. Moving money between your own accounts, like paying off a card, isn’t counted as spending, so nothing is counted twice." },
  { q: "Do I need to install anything?", a: "No. Tessel is a web app, so it runs in the browser on your phone, tablet, and computer. If you’d like an icon for it, add it to your home screen or dock." },
  { q: "How does the mosaic work?", a: "Each spending category is a tile, sized by its share of the month. The layout keeps tiles close to square so they’re easy to compare, and the same tiles move and resize between months, so a change in your spending shows as a change in shape." },
  { q: "How are budgets suggested?", a: "From your average for each category over the last three full months, rounded up to the next $10, with rent at its exact amount. Change any of them in a tap, or have Tessel suggest them all again." },
  { q: "Why compare with the same days of last month?", a: "Halfway through a month you’ve always spent less than in all of last month, which tells you nothing. While a month is in progress, Tessel compares it with the same days of the month before: the 1st to the 14th with the 1st to the 14th." },
  { q: "What happens after the free trial?", a: `Tessel is $${PRICE.month} a month, or $${PRICE.year} a year. You get a reminder three days before the ${PRICE.trialDays}-day trial ends, and you can cancel in the app before then.` },
];

function Points({ items }) {
  return (
    <ul className="tl-feature-list">
      {items.map((f) => <li key={f.title}><span className="tl-point-icon" aria-hidden="true"><svg width="40" height="40" viewBox={`${MARK_LEFT[f.mark]} 0 40 40`} focusable="false">{MARKS[f.mark]}</svg></span><h3 className="tl-h3">{f.title}</h3><p>{f.text}</p></li>)}
    </ul>
  );
}

// The web app in a browser window: Insights with a tile open, captured from the built app
// (new-work/tessel-case/webapp.mjs). One per mode, like the glass case; phones get the phone layout. Over
// it, a loop of the app in use that starts and ends on that picture (r-window.mjs beside it).
export const AppWindow = ({ mode }) => (
  <figure className={`tl-window is-${mode}`}>
    <span className="tl-window-bar" aria-hidden="true">
      <span className="tl-window-dots"><i /><i /><i /></span>
      <span className="tl-window-field"><Icon name="lock" size={14} />Tessel</span>
    </span>
    <picture>
      <source media="(max-width: 700px)" srcSet={`${IMG}webapp-phone-${mode}.webp`} width="780" height="1440" />
      <img src={`${IMG}webapp-${mode}-1200.webp`} srcSet={`${IMG}webapp-${mode}-1200.webp 1200w, ${IMG}webapp-${mode}-2400.webp 2400w`} sizes="(max-width: 1264px) 100vw, 1200px"
        width="2400" height="1500" loading="lazy" decoding="async"
        alt="Tessel’s Insights screen: November as a mosaic of categories, with Groceries chosen, and its shops and last four months listed beside it" />
    </picture>
    <LoopClip group="window" src={`${IMG}webapp-${mode}`} phone={`${IMG}webapp-phone-${mode}`} />
  </figure>
);

function AccountsCard() {
  return (
    <div className="tl-card tl-accounts-card">
      <div className="tl-card-head"><span className="tl-h3">Connected</span></div>
      <ul className="tl-rows">
        {ACCOUNTS.map((a) => (
          <li key={a.id} className="tl-row">
            <span className="tl-swatch tl-swatch-ink"><Icon name={a.id === "card" ? "card" : "bank"} size={16} /></span>
            <span className="tl-row-main">{a.name}<span className="tl-row-sub">{a.kind} ···· {a.last4}</span></span>
            <span className="tl-pill">Read-only</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A month's tiles in a glass case: all of it in view, none of it in reach. One picture per mode, the
// same case in day and night light; the one that isn't showing is display: none and lazy, so it isn't
// downloaded. The night one is cut out, shadow and all, to stand on the plaster; the day one is on the
// section's own white.
const Glass = ({ mode, alt }) => (
  <picture className={`o3-glass is-${mode}`}>
    <source media="(max-width: 700px)" srcSet={`${IMG}glass-tall-${mode}.webp`} width="1080" height="821" />
    <img src={`${IMG}glass-${mode}-1200.webp`} srcSet={`${IMG}glass-${mode}-1200.webp 1200w, ${IMG}glass-${mode}-2400.webp 2400w`} sizes="(max-width: 1264px) 100vw, 1200px"
      width="2400" height="1116" alt={alt} loading="lazy" decoding="async" />
  </picture>
);

export function SafeSection() {
  const alt = "A month’s spending as ceramic tiles inside a closed glass case: every tile is in plain view, and none can be reached";
  return (
    <section className="tl-section tl-section-surface tl-plaster" id="safe" aria-labelledby="tl-safe-h">
      <div className="tl-wrap">
        <div className="o3-safe-head" data-reveal>
          <h2 id="tl-safe-h" className="tl-display tl-display-md">Tessel is <span className="tl-nb">read-only.</span> <em className="tl-own-line">Only you can move your money.</em></h2>
          <p className="tl-lede">Connecting your accounts is a lot to ask, so here’s exactly what Tessel can and can’t do.</p>
        </div>
        <div data-reveal><Glass mode="day" alt={alt} /><Glass mode="night" alt={alt} /></div>
        <div className="o3-safe-row">
          <div data-reveal><AccountsCard /></div>
          <div data-reveal><Points items={SAFE} /></div>
        </div>
      </div>
    </section>
  );
}

export function PricingSection() {
  return (
    <section className="tl-section" id="pricing" aria-labelledby="tl-price-h">
      <div className="tl-wrap tl-split tl-price-split">
        <div data-reveal>
          <h2 id="tl-price-h" className="tl-display tl-display-md">One plan. <em className="tl-own-line">No ads. No selling your data.</em></h2>
          <p className="tl-lede">Free apps are paid for by selling your attention or your data. Tessel runs on subscriptions, so you don’t have to worry about ads or your data being sold.</p>
        </div>
        <div data-reveal><PricingCard href={START} /></div>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="tl-section tl-section-surface tl-plaster" id="faq" aria-labelledby="tl-faq-h">
      <div className="tl-wrap tl-split tl-faq-split">
        <div data-reveal>
          <h2 id="tl-faq-h" className="tl-display tl-display-md">Questions, <em>answered.</em></h2>
          <p className="tl-lede">Or <a href={APP} className="tl-link tl-link-inline">try the app</a> yourself.</p>
        </div>
        <div className="tl-faq" data-reveal>
          {FAQ.map((f) => (
            <details key={f.q} className="tl-faq-item">
              <summary><span>{f.q}</span><Icon name="plus" size={20} /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// The last way in and the small print are one section, on one ground: black at night, brand blue by day.
// `brand`: on the brand and design system page, which has its own way in and needs no link to itself
export function LandingFooter({ brand = false }) {
  return (
    <footer className="tl-footer">
      {!brand && <section className="o3-band" aria-labelledby="tl-band-h">
        <TurnBand />
        <div className="tl-wrap">
          <div className="o3-band-words">
            <h2 id="tl-band-h" className="tl-display tl-display-md">Turn this month’s spending <em>into a mosaic.</em></h2>
            <a href={START} className="tl-btn tl-btn-primary tl-btn-lg o3-band-btn" data-dock-away="">Try Tessel Free <Icon name="arrow" size={18} /></a>
          </div>
        </div>
      </section>}
      <div className="tl-wrap tl-footer-row" data-dock-away="">
        <div className="tl-footer-brand">
          <Logo size={24} />
          <p className="tl-slogan">Get a clear, big picture <em>of where your money goes.</em></p>
        </div>
        <p className="tl-footer-legal">© <Year />. All rights reserved.</p>
      </div>
      <div className="tl-wrap tl-footer-row tl-credit">
        <p>Designed and built by <a href="/">Cyril Florita</a>{!brand && <> · <a href="/build/tessel/brand/">Design System</a></>}</p>
        <p>
          Photos on <a href={UNSPLASH} rel="noopener noreferrer" target="_blank">Unsplash</a> by{" "}
          {CREDITS.map((slot, i) => (
            <span key={slot}><a href={profile(slot)} rel="noopener noreferrer" target="_blank">{PHOTOS[slot].by}</a>{i < CREDITS.length - 2 ? ", " : i === CREDITS.length - 2 ? ", and " : "."}</span>
          ))}
        </p>
      </div>
    </footer>
  );
}
