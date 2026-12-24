"use client";

import SiteLayout from "@/layout/SiteLayout";
import { cyrilUtility } from "@/public/utility/index";
import { onPreloaderHidden, wipeThen } from "@/components/Preloader";
import { session } from "@/components/safeStorage";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CaseHero,
  CaseLayout,
  CaseSection,
  CaseFigure,
  CaseGrid,
  CaseNext,
  CaseLearnings,
  CaseStats,
  CaseVideo,
} from "@/components/case/CaseStudy";
import { CASE_SUMMARIES } from "@/components/data/caseSummaries";

// Tessel: a budgeting app (the prototype is /build/tessel/, outside the portfolio layout; see its
// README, "The case study", for how the stills, clips, and tile video were made). It is at the
// brand-exploration and prototype stage, and this page says so plainly.

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "results", label: "Results & Impact" },
  { id: "approach", label: "Design Approach" },
  { id: "engineering", label: "Engineering" },
  { id: "learnings", label: "Learning & Next Steps" },
];

const P = "/img/portfolio/tessel_";
const URL = "cyrilflorita.com/build/tessel";
const LIVE = "/build/tessel/";

const Desktop = ({ name, caption, path = "/" }) => (
  <CaseFigure src={`${P}desktop-${name}.jpg`} alt={`Tessel — ${caption}`} caption={caption} frame="browser" url={`${URL}${path}`} />
);
const Clip = ({ name, caption, path = "/" }) => (
  <CaseVideo src={`${P}${name}.mp4`} caption={caption} url={`${URL}${path}`} />
);
const PhoneClip = ({ name, caption }) => (
  <CaseVideo src={`${P}${name}.mp4`} caption={caption} size="phone" />
);
const Phone = ({ name, caption }) => (
  <CaseFigure src={`${P}mobile-${name}.jpg`} alt={`Tessel on a phone — ${caption}`} caption={caption} size="phone" ratio="390 / 844" />
);
const Arrow = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
);

const Cta = ({ inline }) => (
  <div className={`cyril-case-cta${inline ? " cyril-case-cta-inline" : ""}`}>
    <div>
      <h3 className="cyril-case-subheading">Try it yourself</h3>
      <p>Scroll the landing page and watch a month of receipts turn into tiles. Then connect a bank (the login is filled in for you, and no bank is contacted) and look around the app. The 3D story needs a computer with a mouse; phones get a flat version of it.</p>
    </div>
    <div className="cyril-case-cta-actions">
      <a className="cyril-button" href={LIVE} target="_blank" rel="noopener noreferrer">Try Tessel live <Arrow /></a>
      <a className="cyril-button cyril-type-2" href={`${LIVE}brand/`} target="_blank" rel="noopener noreferrer">See the brand in 3D <Arrow /></a>
    </div>
  </div>
);

const Page = () => {
  const router = useRouter();

  useEffect(() => {
    session.set("returnToProject", "tessel");
    cyrilUtility.tpInner();
    const unsubscribePreloader = onPreloaderHidden(() => {
      document.querySelector(".cyril-page")?.classList.add("cyril-active");
    });
    return () => unsubscribePreloader();
  }, []);

  const handleBackToPortfolio = () => {
    session.set("returnToProject", "tessel");
    wipeThen(() => router.push("/"));
  };

  return (
    <SiteLayout>
      <div>
        <div className="cyril-page cyril-project-page cyril-case-page">

          <CaseHero
            category="Branding, Product Design & Development"
            detail="Designed & Built"
            title="Tessel"
            summary={CASE_SUMMARIES["/tessel"]}
            facts={[
              { label: "Client", value: "Budgeting App" },
              { label: "Role", value: "Brand, Product Designer & Front-End Developer" },
              { label: "Platform & Tools", value: "Web — Desktop, Tablet, Mobile · Next.js, three.js, Blender" },
              { label: "Try It Live", value: <a className="cyril-dark" href={LIVE} target="_blank" rel="noopener noreferrer">cyrilflorita.com/build/tessel</a> },
            ]}
            tile="/tessel"
          />

          <CaseLayout sections={SECTIONS} railAction={{ href: LIVE, label: "Try Tessel live" }}>

            {/* 01 — Overview */}
            <CaseSection id="overview" number={1} title="Overview">
              <p>Most people can tell you what their rent is. Few can tell you where the rest of the month went:</p>
              <ul className="cyril-case-list">
                <li><strong>It arrives as a list:</strong> a bank statement is forty lines in date order, and a $6 newspaper takes up as much room as an $1,850 rent.</li>
                <li><strong>It&apos;s split up:</strong> rent leaves one account, groceries go on a card from another bank, and paying off that card looks like spending the money twice.</li>
                <li><strong>It comes too late:</strong> by the time a budget says it&apos;s broken, the month is over, and a subscription that went up $2 is never mentioned at all.</li>
              </ul>
              <p>Tessel is a budgeting app that shows the whole month at once, as a mosaic: one tile for each part of your spending, sized by what it cost. I&apos;m designing and building it end to end. This stage covers the brand and a working prototype, with four goals:</p>
              <ul className="cyril-case-list">
                <li>make a month of spending something you can read at a glance</li>
                <li>speak up while there&apos;s still time to change something</li>
                <li>earn the trust it takes to connect a bank account</li>
                <li>give the brand an idea of its own, so that the logo, the landing page, and the app are all the same thing</li>
              </ul>
              <h3 className="cyril-case-subheading">What&apos;s Built</h3>
              <ul className="cyril-case-list">
                <li><strong>A brand in 3D:</strong> the mark as four glazed ceramic tiles, a 13-second film, and light and dark modes that are the two sides of the same tile</li>
                <li><strong>A landing page that tells one story:</strong> a month of receipts lifts off, turns into tiles, and settles into the mosaic as you scroll</li>
                <li><strong>A phone-first app:</strong> Home, Insights, Budgets, Recurring, Activity, and a savings goal</li>
                <li><strong>Budgets paced to the day,</strong> suggested from what you usually spend</li>
                <li><strong>A subscription finder</strong> that catches price rises and keeps a list of what you want to cancel</li>
                <li><strong>A connect-your-bank flow,</strong> from choosing a bank to watching your own mosaic build</li>
                <li><strong>Light and dark</strong> on every page, with dark as the default</li>
              </ul>
              <p>The prototype runs on four months of generated payments. No real bank is connected yet, and nothing is charged.</p>
              <Cta inline />
              <CaseVideo src={`${P}brand.mp4`} caption="The brand film: loose tiles become the mark, then day turns to night" frame={false} />
              <Clip name="story" caption="The landing page: a month of receipts becomes the mosaic" />
              <CaseVideo src={`${P}glance.mp4`} caption="Every screen at a glance" frame={false} />
            </CaseSection>

            {/* 02 — Results & Impact */}
            <CaseSection id="results" number={2} title="Results & Impact">
              <p>Tessel hasn&apos;t launched, so there are no sign-up or retention numbers, and I won&apos;t make any up. What this stage delivers is a brand and a prototype complete enough to put in front of people and learn from:</p>
              <CaseStats items={[
                { value: "100", label: "Accessibility" },
                { value: "100", label: "Best practices" },
                { value: "100", label: "Performance, desktop" },
                { value: "0", label: "Accessibility violations" },
              ]} />
              <p>Lighthouse on the production build: performance is 100 on desktop for the landing page, the app, the connect flow, and the brand page. On a throttled phone it&apos;s 100 for the landing page and between 90 and 100 for the rest, with 100 for accessibility and best practices everywhere. An axe audit (WCAG A and AA, plus best practices) of all nine pages, in light and dark, at desktop and phone widths, finds no violations. Once it&apos;s in people&apos;s hands, the numbers to watch are how many finish connecting a bank, how many come back in the second month, and how many budgets end the month under.</p>

              <h3 className="cyril-case-subheading">The Story on the Landing Page</h3>
              <Desktop name="landing" caption="A month of spending is a long stack of receipts" />
              <p><strong>So that&apos;s where it went.</strong> The page opens on November as a stack of 38 receipts. Scroll, and each one lifts off, turns over in the air, and lands as a tile. When a category&apos;s last payment is down, the seams close and one tile takes its place. The running total climbs with it, so by the end you&apos;ve watched $3,612 sort itself.</p>
              <Desktop name="mosaic" caption="The whole month, sorted" />
              <p><strong>Then it shows what Tessel would have told you.</strong> The shopping tile opens into its payments, stacks them to scale against a $200 budget, and snaps the one that crossed the line. Then the subscriptions spread out, and the $2 one of them went up by slides in as a blue sliver. Last, the tiles settle into a phone.</p>
              <CaseGrid layout="two">
                <Desktop name="over" caption="The payment that broke the budget" />
                <Desktop name="subs" caption="The price that went up" />
                <Desktop name="phone" caption="The month, on your phone" />
                <Desktop name="life" caption="The same idea in photos" />
              </CaseGrid>

              <h3 className="cyril-case-subheading">Connecting a Bank</h3>
              <p>This is the hardest thing the app asks for, so the landing page has a section about it: Tessel can see your money, and it can&apos;t touch it. The flow keeps saying so. You sign in on the bank&apos;s own screen, each account is marked read-only, and Tessel notices the credit card you pay every month and offers to add it. Then it reads your payments, tells you what it found, and builds your mosaic.</p>
              <Desktop name="safe" caption="The month in a glass case: look, don’t touch" path="/#safe" />
              <CaseGrid layout="two">
                <PhoneClip name="connect" caption="From choosing a bank to your first mosaic" />
                <PhoneClip name="app" caption="Months, categories, budgets, and subscriptions" />
              </CaseGrid>

              <h3 className="cyril-case-subheading">The App</h3>
              <p><strong>One number first.</strong> Home opens on what&apos;s left of the budget, then the mosaic, then whatever needs a look: a budget that&apos;s over, one running ahead of the month, the next bills. Tap a tile, and it shows the shops behind it.</p>
              <p><strong>Budgets that know what day it is.</strong> Each bar has a line for how much of the month has gone, so $133 of $150 on the 23rd reads as ahead, before it&apos;s over. Rent and bills aren&apos;t paced, because they land on set days. A budget starts from your own average, and you can change it in a tap.</p>
              <CaseGrid layout="three">
                <Phone name="home" caption="Home" />
                <Phone name="insights" caption="The mosaic" />
                <Phone name="category" caption="Inside a tile" />
                <Phone name="budgets" caption="Budgets, paced" />
                <Phone name="budget-sheet" caption="A suggested budget" />
                <Phone name="subscription" caption="A price rise, found" />
              </CaseGrid>
              <p><strong>A fair comparison.</strong> Halfway through December, the app compares you with the same days of November. A half-finished month always looks thrifty beside a whole one.</p>
              <p><strong>Honest about what it can&apos;t do.</strong> Read-only means Tessel can&apos;t cancel a subscription or move money to savings. It says that on the button, and does the part it can: keeps your list, adds up what you&apos;d save, and tells you when you&apos;d reach your goal.</p>
              <CaseGrid layout="three">
                <Phone name="payment" caption="A payment, and its budget" />
                <Phone name="savings" caption="A savings goal" />
                <Phone name="start-ready" caption="The end of setup" />
              </CaseGrid>
            </CaseSection>

            {/* 03 — Design Approach */}
            <CaseSection id="approach" number={3} title="Design Approach">
              <h3 className="cyril-case-subheading">One Idea, Made of Tiles</h3>
              <p>The name comes from tessellation: shapes that fit together with nothing left over. That&apos;s the product (payments that fit into a month), and it&apos;s the mark (four tiles that fit into a square). Three of them make the letter T. The blue one is the largest part of most months, the rent, and it holds the letter up.</p>
              <Desktop name="brand-mark" caption="The mark on its 24-unit grid" path="/brand/" />
              <p>In 3D, the tiles are ceramic: porcelain with color glazed over it, on plaster, in light from a window. That choice answered a lot of questions at once. The palette became a set of glazes. Tapping between light and dark became turning the tiles over, since each has a day side and a night side. And the landing page had its material, so receipts could be paper and money could have weight.</p>
              <Clip name="turn" caption="Light and dark are two sides of the same tile" path="/brand/" />
              <CaseGrid layout="two">
                <Desktop name="brand-glazes" caption="The palette, as glazes" path="/brand/" />
                <Desktop name="brand-close" caption="Up close, and as an app icon" path="/brand/" />
              </CaseGrid>
              <h3 className="cyril-case-subheading">Color, Type, and Tone</h3>
              <p>Electric blue on navy-black, with cool, pale tones for the categories. A serif sets the headlines and every large amount, because a total deserves to be read slowly, and a plain sans does the rest. Coral marks only what needs attention. The writing stays calm: a budget is &ldquo;ahead of the month,&rdquo; and nobody gets scolded for a coffee.</p>
              <CaseGrid layout="two">
                <Desktop name="landing-light" caption="The landing page by day" />
                <Desktop name="mosaic-light" caption="The mosaic by day" />
              </CaseGrid>
              <h3 className="cyril-case-subheading">Phone First</h3>
              <p>The app is a phone app, down to the bottom tabs and sheets that rise from under your thumb. The landing page tells the same story on a phone in a lighter way: one long receipt that tears into strips, drawn flat, with the same facts and the same ending.</p>
              <CaseGrid layout="three">
                <Phone name="landing" caption="One long receipt" />
                <Phone name="story-mosaic" caption="The month, sorted" />
                <Phone name="story-over" caption="Over budget" />
                <Phone name="start-accounts" caption="Choosing accounts" />
                <Phone name="home-light" caption="Home, in light" />
                <Phone name="insights-light" caption="Insights, in light" />
              </CaseGrid>
            </CaseSection>

            {/* 04 — Engineering */}
            <CaseSection id="engineering" number={4} title="Engineering">
              <p>Built with Next.js and React as a static site, with three.js for the landing page&apos;s story and Blender for the brand&apos;s film and stills.</p>
              <ul className="cyril-case-list">
                <li><strong>A film made in code:</strong> a script builds the whole Blender scene: the tiles, the glaze, the plaster, the light, and a real physics simulation for the fall. Every loose piece is an exact share of the finished tile, so the moment they become one can&apos;t be seen.</li>
                <li><strong>A story that runs both ways:</strong> everything on the landing page is worked out from the scroll position, so it pauses where you pause and plays backward when you scroll up. It holds 60 frames a second on the laptop I built it on, and draws only while something moves.</li>
                <li><strong>One set of tiles:</strong> all four chapters use the same tiles, drawn in a single batch. Their names and amounts are real page text, laid onto the glaze to match the camera, so they stay sharp.</li>
                <li><strong>A mosaic that keeps its place:</strong> a treemap layout keeps the tiles close to square, and each category keeps its own tile, so changing months moves and resizes them and your eye can follow.</li>
                <li><strong>The words follow the data:</strong> the landing page and the app read the same payments, so &ldquo;went over on the 18th&rdquo; is worked out, and it would change if the month did.</li>
                <li><strong>For everyone:</strong> the story reads in order to a screen reader, everything works by keyboard, and reduced motion gets a still version. Phones, and browsers without 3D, get the flat one, and phones never download three.js.</li>
              </ul>
            </CaseSection>

            {/* 05 — Learning & Next Steps */}
            <CaseSection id="learnings" number={5} title="Learning & Next Steps">
              <CaseLearnings
                learned={[
                  "Settling on a material did more for the brand than settling on a color. Once the tiles were ceramic, the light, the modes, the motion, and the landing page had something to follow.",
                  "The first version of the story was one long receipt. Making every payment its own piece of paper made it easier to follow, because you can watch one thing become another.",
                  "A budget app is mostly timing. The same number is a warning on the 23rd and a result on the 31st.",
                  "Saying what the app can't do, next to the button, made the read-only promise easier to believe.",
                ]}
                next={[
                  "Put the prototype in front of people who budget and people who gave up on it: can they say where the month went after ten seconds with the mosaic?",
                  "Test the connect flow, where I expect to lose the most people, and find out which words make them stop.",
                  "Choose a bank-data provider and replace the generated payments with real ones, starting with how well they sort themselves.",
                ]}
              />
            </CaseSection>

            <Cta />

          </CaseLayout>

          <CaseNext
            href="/kord"
            title="Kord"
            category="Branding, E-commerce Design & Development"
            onBack={handleBackToPortfolio}
          />

        </div>
      </div>
    </SiteLayout>
  );
};

export default Page;
