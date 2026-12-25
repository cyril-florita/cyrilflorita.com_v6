import { Dock, HeaderScroll, LandingNav, Reveal } from "@/components/tessel/Landing";
import { AppWindow, FaqSection, LandingFooter, PricingSection, SafeSection } from "@/components/tessel/LandingSections";
import FeaturePieces from "@/components/tessel/FeaturePieces";
import Opening3D from "@/components/tessel/Opening3D";
import { ModeToggle, ToTop } from "@/components/tessel/client";
import { Icon, Logo } from "@/components/tessel/ui";
import ItalicFont from "./italicFont";
import "./story.css";
import "./landing3d.css";

// Tessel's home page: a budgeting web app that connects to your bank and card accounts and shows the
// month as a mosaic. One scroll story opens it, in 3D on desktop (Opening3D.js: a stack of receipts
// that becomes the mosaic, the budget that broke, the price that rose, the phone) and flat elsewhere
// (Story.js), then the web app itself, why connecting is safe, the price,
// questions and the way in (LandingSections.js). Written as the product's own page.

const APP = "/build/tessel/app/";
export default function TesselLanding() {
  return (
    <>
      <ItalicFont />
      <a href="#main" className="tl-skip">Skip to content</a>
      <header className="tl-header">
        <div className="tl-wrap tl-header-row">
          <a href="/build/tessel/" className="tl-home" aria-label="Tessel home"><Logo /></a>
          <LandingNav />
          <div className="tl-header-end">
            <a href={APP} className="tl-btn tl-btn-second tl-btn-sm tl-docked">Explore the App</a>
            <a href="/build/tessel/start/" className="tl-btn tl-btn-primary tl-btn-sm tl-docked">Try Tessel Free <Icon name="arrow" size={16} /></a>
            <ModeToggle />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Opening3D />
        <section className="tl-section" id="app" aria-labelledby="tl-more-h">
          <div className="tl-wrap">
            <div className="tl-split-head" data-reveal>
              <h2 id="tl-more-h" className="tl-display tl-display-md">The big picture, <em>on a big screen.</em></h2>
              <p className="tl-lede">Tessel is a web app, so there’s nothing to install. On a computer the mosaic gets the room it needs: pick a tile, and what’s behind it opens right beside it.</p>
            </div>
            <div data-reveal><AppWindow mode="dark" /><AppWindow mode="light" /></div>
            <FeaturePieces />
            <a href={APP} className="tl-btn tl-btn-second ts-more-btn tl-docked">Explore the App <Icon name="arrow" size={18} /></a>
          </div>
        </section>
        <SafeSection />
        <PricingSection />
        <FaqSection />
      </main>
      <Dock>
        <a href={APP} className="tl-btn tl-btn-second">Explore the App</a>
        <a href="/build/tessel/start/" className="tl-btn tl-btn-primary">Try Tessel Free <Icon name="arrow" size={18} /></a>
      </Dock>
      <LandingFooter />
      <ToTop after="app" />
      <HeaderScroll hides />
      <Reveal />
    </>
  );
}
