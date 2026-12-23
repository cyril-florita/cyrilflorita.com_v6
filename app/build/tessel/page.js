import { Reveal } from "@/components/tessel/Landing";
import { BandSection, FaqSection, LandingFooter, LifeSection, PricingSection, SafeSection } from "@/components/tessel/LandingSections";
import Opening3D from "@/components/tessel/Opening3D";
import { ModeToggle } from "@/components/tessel/client";
import { Icon, Logo } from "@/components/tessel/ui";
import "./story.css";
import "./landing3d.css";

// Tessel's home page: a budgeting app that connects to your bank and card accounts and shows the
// month as a mosaic. One scroll story opens it, in 3D on desktop (Opening3D.js: a stack of receipts
// that becomes the mosaic, the budget that broke, the price that rose, the phone) and flat elsewhere
// (Story.js), then a month in photos, the rest of the app, why connecting is safe, the price,
// questions and the way in (LandingSections.js). Written as a real product's page, but it says
// plainly (opening, FAQ, footer) that it's a concept, and invented figures carry stamps.

const APP = "/build/tessel/app/";
const MORE = [
  { icon: "budget", title: "Budgets, suggested", text: "Each one starts at your average for the last three months. Change any of them in a tap." },
  { icon: "insights", title: "Fair comparisons", text: "Halfway through a month, you’re compared with the same days of the last one." },
  { icon: "bank", title: "Every account together", text: "Checking, savings, and cards from any bank. Paying off a card isn’t counted twice." },
  { icon: "goal", title: "A savings goal", text: "Name what you’re saving for, and see what each payday adds to it." },
];

export default function TesselLanding() {
  return (
    <>
      <a href="#main" className="tl-skip">Skip to content</a>
      <header className="tl-header">
        <div className="tl-wrap tl-header-row">
          <a href="/build/tessel/" className="tl-home" aria-label="Tessel home"><Logo /></a>
          <nav className="tl-nav" aria-label="Main">
            <a href="#app">The app</a>
            <a href="#safe">Is it safe?</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">Questions</a>
          </nav>
          <div className="tl-header-end">
            <ModeToggle />
            <a href={APP} className="tl-btn tl-btn-ghost tl-btn-sm tl-hide-sm">Explore the app</a>
            <a href="/build/tessel/start/" className="tl-btn tl-btn-primary tl-btn-sm">Start free</a>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Opening3D />
        <LifeSection />
        <section className="tl-section" id="app" aria-labelledby="tl-more-h">
          <div className="tl-wrap">
            <div data-reveal>
              <h2 id="tl-more-h" className="tl-display tl-display-md">And in <em>the app.</em></h2>
            </div>
            <ul className="tl-features ts-more-list">
              {MORE.map((f) => <li key={f.title} className="tl-feature" data-reveal><span className="tl-feature-icon"><Icon name={f.icon} size={20} /></span><h3 className="tl-h3">{f.title}</h3><p>{f.text}</p></li>)}
            </ul>
            <a href={APP} className="tl-btn tl-btn-ghost ts-more-btn">Explore the app <Icon name="arrow" size={18} /></a>
          </div>
        </section>
        <SafeSection />
        <PricingSection />
        <FaqSection />
        <BandSection />
      </main>
      <LandingFooter />
      <Reveal />
    </>
  );
}
