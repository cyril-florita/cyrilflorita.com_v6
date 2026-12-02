import Card3D from "@/components/tessel/Card3D";
import HeroPhone from "@/components/tessel/HeroPhone";
import { CardDemo, Reveal } from "@/components/tessel/Landing";
import { ModeToggle } from "@/components/tessel/client";
import { Icon, Logo, LogoMark } from "@/components/tessel/ui";

// Tessel's landing page: the card in 3D, then insights (the mosaic), sending money, the card's
// controls, opening an account, and trust, then the way in. Written as a real product's page,
// but it says plainly (hero, trust, footer) that Tessel is a concept.

const APP = "/build/tessel/app/";
const OPEN = "/build/tessel/open/";
const YEAR = new Date().getFullYear();

const INSIGHTS = [
  { title: "Your month, at a glance", text: "Every category is a tile, sized by what you spent. The big tiles are where your money went; tap one to see the shops behind it." },
  { title: "Changes, not charts", text: "Each month is compared with the last, and Tessel tells you what moved: eating out up, travel down to nothing." },
  { title: "Bills you can see coming", text: "Rent, power and every subscription are marked as monthly, so nothing renews without you noticing." },
];
const SEND = [
  { icon: "send", title: "Instantly, to anyone", text: "By name, phone number or handle. It lands in seconds, any day of the week." },
  { icon: "check", title: "Hold to send", text: "Press and hold to confirm, so a stray tap never sends money." },
  { icon: "list", title: "In your activity, at once", text: "Every payment shows up with a reference you can share." },
];
const CARD = [
  { icon: "snow", title: "Freeze in a tap", text: "Lost your card? Freeze it, and unfreeze it when it turns up in your coat." },
  { icon: "goal", title: "Savings that add up", text: "Round each payment up and put the change toward a goal." },
  { icon: "lock", title: "Controls on your terms", text: "Online and overseas payments on or off, and a daily limit that suits you." },
  { icon: "bell", title: "An alert for every payment", text: "Know the moment your card is used, wherever it is." },
];
const OPEN_STEPS = [
  { icon: "user", title: "Your details", text: "Name, contact and address. About a minute." },
  { icon: "id", title: "Your ID", text: "Scan a driver’s license, state ID or passport." },
  { icon: "face", title: "A selfie", text: "To match you to your ID. Then your card is ready." },
];

export default function TesselLanding() {
  return (
    <>
      <a href="#main" className="tl-skip">Skip to content</a>
      <header className="tl-header">
        <div className="tl-wrap tl-header-row">
          <a href="/build/tessel/" className="tl-home" aria-label="Tessel home"><Logo /></a>
          <nav className="tl-nav" aria-label="Main">
            <a href="#insights">Insights</a>
            <a href="#send">Send</a>
            <a href="#card">Card</a>
            <a href="#open">Open an account</a>
          </nav>
          <div className="tl-header-end">
            <ModeToggle />
            <a href={APP} className="tl-btn tl-btn-ghost tl-btn-sm tl-hide-sm">Explore the app</a>
            <a href={OPEN} className="tl-btn tl-btn-primary tl-btn-sm">Open an account</a>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="tl-hero">
          <div className="tl-hero-glow" aria-hidden="true" />
          <div className="tl-wrap tl-hero-grid">
            <div className="tl-hero-copy">
              <h1 className="tl-display">Your money, <em>in one clear picture.</em></h1>
              <p className="tl-lede">An everyday account and debit card that shows you where your money goes, as it goes.</p>
              <div className="tl-btn-row">
                <a href={OPEN} className="tl-btn tl-btn-primary tl-btn-lg">Open an account <Icon name="arrow" size={18} /></a>
                <a href={APP} className="tl-btn tl-btn-ghost tl-btn-lg">Explore the app</a>
              </div>
              <ul className="tl-facts">
                <li><strong>$0</strong><span>monthly fees</span></li>
                <li><strong>5 min</strong><span>to open</span></li>
                <li><strong>Day one</strong><span>insights</span></li>
              </ul>
            </div>
            <div className="tl-hero-art">
              <Card3D follow="window" className="tl-card3d-hero" />
            </div>
          </div>
          <p className="tl-wrap tl-fine">A design concept by Cyril Florita: the app runs on sample data, and no money moves.</p>
        </section>

        <section className="tl-section" id="insights" aria-labelledby="tl-ins-h">
          <div className="tl-wrap tl-split">
            <div data-reveal>
              <h2 id="tl-ins-h" className="tl-display tl-display-md">Every month, <em>tile by tile.</em></h2>
              <p className="tl-lede">Most banking apps give you a list. Tessel gives you a picture: your spending laid out as a mosaic, so the shape of your month is clear before you read a single number.</p>
              <ol className="tl-numbered">
                {INSIGHTS.map((p) => <li key={p.title}><h3 className="tl-h3">{p.title}</h3><p>{p.text}</p></li>)}
              </ol>
              <a href={`${APP}insights/`} className="tl-btn tl-btn-ghost">See your month <Icon name="arrow" size={18} /></a>
            </div>
            <div data-reveal><HeroPhone /></div>
          </div>
        </section>

        <section className="tl-section tl-section-surface" id="send" aria-labelledby="tl-send-h">
          <div className="tl-wrap tl-split tl-split-rev">
            <div data-reveal>
              <h2 id="tl-send-h" className="tl-display tl-display-md">Pay anyone back, <em>in seconds.</em></h2>
              <p className="tl-lede">Dinner, rent, the concert tickets: send money to anyone with Tessel, free, and see it land.</p>
              <ul className="tl-feature-list">
                {SEND.map((f) => <li key={f.title}><span className="tl-feature-icon"><Icon name={f.icon} size={20} /></span><span><h3 className="tl-h3">{f.title}</h3><p>{f.text}</p></span></li>)}
              </ul>
              <a href={`${APP}send/`} className="tl-btn tl-btn-ghost">Try sending money <Icon name="arrow" size={18} /></a>
            </div>
            <div data-reveal>
              <div className="tl-phone tl-phone-send" aria-hidden="true">
                <div className="tl-phone-screen">
                  <div className="tl-phone-bar"><Logo size={16} /></div>
                  <div className="tl-to"><span className="tl-avatar tl-cat-dining">JK</span><span className="tl-h3">To Jordan Kim</span></div>
                  <p className="tl-amount"><span className="tl-amount-cur">$</span>42.50</p>
                  <p className="tl-meta tl-center">For the tacos</p>
                  <div className="tl-keypad">{["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "‹"].map((k) => <span key={k} className="tl-key">{k}</span>)}</div>
                  <span className="tl-btn tl-btn-primary tl-btn-block">Hold to send $42.50</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="tl-section tl-section-ink" id="card" aria-labelledby="tl-card-h">
          <div className="tl-wrap tl-split">
            <div data-reveal>
              <h2 id="tl-card-h" className="tl-display tl-display-md">A card that <em>answers to you.</em></h2>
              <p className="tl-lede">Ready in the app the moment your account opens, with a physical card in the mail. Every control is one tap away.</p>
            </div>
            <div data-reveal><CardDemo /></div>
          </div>
          <div className="tl-wrap">
            <ul className="tl-features">
              {CARD.map((f) => (
                <li key={f.title} className="tl-feature" data-reveal>
                  <Icon name={f.icon} size={22} />
                  <h3 className="tl-h3">{f.title}</h3>
                  <p>{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="tl-section" id="open" aria-labelledby="tl-open-h">
          <div className="tl-wrap">
            <div className="tl-section-head" data-reveal>
              <h2 id="tl-open-h" className="tl-display tl-display-md">Open an account <em>in five minutes.</em></h2>
              <p className="tl-lede">No branch, no paperwork. Your phone and your ID are all it takes.</p>
            </div>
            <ol className="tl-open-steps">
              {OPEN_STEPS.map((s, i) => (
                <li key={s.title} data-reveal>
                  <span className="tl-open-n">{String(i + 1).padStart(2, "0")}</span>
                  <Icon name={s.icon} size={24} />
                  <h3 className="tl-h3">{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <a href={OPEN} className="tl-btn tl-btn-primary tl-btn-lg" data-reveal>Open an account <Icon name="arrow" size={18} /></a>
          </div>
        </section>

        <section className="tl-section tl-section-surface" id="trust" aria-labelledby="tl-trust-h">
          <div className="tl-wrap tl-split">
            <div data-reveal>
              <h2 id="tl-trust-h" className="tl-display tl-display-md">Built to be <em>trusted.</em></h2>
              <p className="tl-lede">Sign in with your face or fingerprint, approve new devices from your phone, and get an alert for every payment the moment it happens.</p>
            </div>
            <div className="tl-note-card" data-reveal>
              <Icon name="shield" size={24} />
              <p><strong>About this preview.</strong> Tessel is a design concept by Cyril Florita, not a bank or a financial service. It holds no money, issues no cards and isn’t insured; the account, card and figures in the app are samples.</p>
            </div>
          </div>
        </section>

        <section className="tl-band" aria-labelledby="tl-band-h">
          <div className="tl-wrap tl-band-row">
            <LogoMark size={48} />
            <h2 id="tl-band-h" className="tl-display tl-display-md">See your month <em>as a mosaic.</em></h2>
            <a href={OPEN} className="tl-btn tl-btn-dark tl-btn-lg">Open an account <Icon name="arrow" size={18} /></a>
          </div>
        </section>
      </main>

      <footer className="tl-footer">
        <div className="tl-wrap tl-footer-row">
          <Logo size={20} />
          <p>Tessel is a design concept, not a bank. Accounts, cards and figures shown are samples; no money moves.</p>
          <p className="tl-footer-legal">Designed and built by <a href="/">Cyril Florita</a> · © {YEAR}. All rights reserved.</p>
        </div>
      </footer>
      <Reveal />
    </>
  );
}
