import { PricingCard } from "./Landing";
import PhotoMosaic from "./PhotoMosaic";
import TurnBand from "./TurnBand";
import { PHOTOS, UNSPLASH, profile } from "./photos";
import { ACCOUNTS, PRICE } from "./data";
import { Icon, Logo, Sample } from "./ui";

// The landing page's sections after the story: photo mosaic, safety, price, questions, closing band,
// footer. The safety section's glass case and the band's turning logo are rendered in Blender from
// the brand film's tiles (scripts/tessel/brand_stills.py: glass, band); styles in landing3d.css.

const APP = "/build/tessel/app/";
const START = "/build/tessel/start/";
const IMG = "/build/tessel/landing/";
const YEAR = new Date().getFullYear();
const LIFE = ["housing", "groceries", "dining", "transport", "shopping", "subscriptions", "bills", "travel"];   // the photo mosaic's photos, for the credit line

const SAFE = [
  { icon: "lock", title: "Your bank sign-in stays with your bank", text: "You sign in on your bank’s own screen. Tessel never sees or stores your password." },
  { icon: "eye", title: "Read-only, always", text: "Tessel can see balances and payments. It can’t move money, pay anyone, or change a thing." },
  { icon: "shield", title: "No ads, and your data isn’t for sale", text: "You pay for Tessel, so it works for you. Your payments are never sold or shared with advertisers." },
  { icon: "close", title: "Disconnect in a tap", text: "Remove an account, or delete everything, whenever you like." },
];
const FAQ = [
  { q: "Is it safe to connect my bank?", a: "You sign in on your bank’s own screen, so Tessel never sees your password, and the connection is read-only: Tessel can see balances and payments, but it can’t move money or make payments. You can disconnect an account, or delete everything, at any time." },
  { q: "Which accounts can I connect?", a: "Checking, savings and credit cards from US banks, credit unions and card issuers. Moving money between your own accounts, like paying off a card, isn’t counted as spending, so nothing is counted twice." },
  { q: "How does the mosaic work?", a: "Each spending category is a tile, sized by its share of the month. The layout keeps tiles close to square so they’re easy to compare, and the same tiles move and resize between months, so a change in your spending shows as a change in shape." },
  { q: "How are budgets suggested?", a: "From your average for each category over the last three full months, rounded up to the next $10, with rent at its exact amount. Change any of them in a tap, or have Tessel suggest them all again." },
  { q: "Why compare with the same days of last month?", a: "Halfway through a month you’ve always spent less than in all of last month, which tells you nothing. While a month is in progress, Tessel compares it with the same days of the month before: the 1st to the 14th with the 1st to the 14th." },
  { q: "What happens after the free trial?", a: `Tessel is $${PRICE.month} a month, or $${PRICE.year} a year. You get a reminder three days before the ${PRICE.trialDays}-day trial ends, and you can cancel in the app before then.` },
  { q: "Is Tessel real?", a: "No. It’s a design concept by Cyril Florita. It connects to no bank and charges nothing; the banks, accounts, prices and figures are samples. What you change in the preview stays in your browser." },
];

function Points({ items }) {
  return (
    <ul className="tl-feature-list">
      {items.map((f) => <li key={f.title}><span className="tl-feature-icon"><Icon name={f.icon} size={20} /></span><span><h3 className="tl-h3">{f.title}</h3><p>{f.text}</p></span></li>)}
    </ul>
  );
}

export function LifeSection() {
  return (
    <section className="tl-section tl-life" id="month" aria-labelledby="tl-life-h">
      <div className="tl-wrap">
        <div className="tl-life-head" data-reveal>
          <h2 id="tl-life-h" className="tl-display tl-display-md">Life, <em>in tiles.</em></h2>
          <p className="tl-lede">Every part of your month gets a tile, sized by what it cost. This is one person’s usual month, and the month they took a trip. <Sample>Sample figures</Sample></p>
        </div>
        <div data-reveal><PhotoMosaic /></div>
        <p className="tl-credit tl-life-credit">
          Photos on <a href={UNSPLASH} rel="noopener noreferrer" target="_blank">Unsplash</a> by{" "}
          {LIFE.map((slot, i) => (
            <span key={slot}><a href={profile(slot)} rel="noopener noreferrer" target="_blank">{PHOTOS[slot].by}</a>{i < LIFE.length - 2 ? ", " : i === LIFE.length - 2 ? ", and " : "."}</span>
          ))}
        </p>
      </div>
    </section>
  );
}

function AccountsCard() {
  return (
    <div className="tl-card tl-accounts-card">
      <div className="tl-card-head"><span className="tl-h3">Connected</span><Sample /></div>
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

// A month's tiles in a glass case: all of it in view, none of it in reach. One picture per mode;
// the one that isn't showing is display: none and lazy, so it isn't downloaded.
const Glass = ({ mode, alt }) => (
  <picture className={`o3-glass is-${mode}`}>
    <source media="(max-width: 700px)" srcSet={`${IMG}glass-tall-${mode}.webp`} width="1000" height="860" />
    <img src={`${IMG}glass-${mode}-1200.webp`} srcSet={`${IMG}glass-${mode}-1200.webp 1200w, ${IMG}glass-${mode}-2400.webp 2400w`} sizes="(max-width: 1264px) 100vw, 1200px"
      width="2400" height="1028" alt={alt} loading="lazy" decoding="async" />
  </picture>
);

export function SafeSection() {
  const alt = "A month’s spending as ceramic tiles inside a closed glass case: every tile is in plain view, and none can be reached";
  return (
    <section className="tl-section tl-section-ink" id="safe" aria-labelledby="tl-safe-h">
      <div className="tl-wrap">
        <div className="o3-safe-head" data-reveal>
          <h2 id="tl-safe-h" className="tl-display tl-display-md">It can see your money. <em>It can’t touch it.</em></h2>
          <p className="tl-lede">Connecting a bank is a lot to ask, so here’s exactly what Tessel can and can’t do.</p>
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
          <h2 id="tl-price-h" className="tl-display tl-display-md">One plan. <em>No ads, ever.</em></h2>
          <p className="tl-lede">Free apps are paid for by selling your attention or your data. Tessel is paid for by the people who use it, so it only has to work for them.</p>
          <p className="tl-fine tl-price-note"><Sample>Sample pricing</Sample> Nothing is charged in the preview.</p>
        </div>
        <div data-reveal><PricingCard href={START} /></div>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="tl-section tl-section-surface" id="faq" aria-labelledby="tl-faq-h">
      <div className="tl-wrap tl-split tl-faq-split">
        <div data-reveal>
          <h2 id="tl-faq-h" className="tl-display tl-display-md">Questions, <em>answered.</em></h2>
          <p className="tl-lede">Or <a href={APP} className="tl-link tl-link-inline">try the app</a> on a sample month.</p>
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

export function BandSection() {
  return (
    <section className="o3-band" aria-labelledby="tl-band-h">
      <TurnBand />
      <div className="tl-wrap">
        <div className="o3-band-words">
          <h2 id="tl-band-h" className="tl-display tl-display-md">See your month <em>as a mosaic.</em></h2>
          <a href={START} className="tl-btn tl-btn-primary tl-btn-lg">Connect your bank <Icon name="arrow" size={18} /></a>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="tl-footer">
      <div className="tl-wrap tl-footer-row">
        <Logo size={20} />
        <p>Tessel is a design concept, not a real app or company. It connects to no bank and charges nothing; the banks, accounts, prices and figures shown are samples.</p>
        <p><a href="/build/tessel/brand/" className="tl-link">The brand in 3D</a></p>
        <p className="tl-footer-legal">Designed and built by <a href="/">Cyril Florita</a> · © {YEAR}. All rights reserved.</p>
      </div>
    </footer>
  );
}
