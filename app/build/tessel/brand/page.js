import { Film, TurnOver } from "@/components/tessel/BrandFilm";
import { Chrome, FormsDemo, GlassDemo, MosaicDemo, MotionDemo } from "@/components/tessel/DsDemos";
import { LandingFooter } from "@/components/tessel/LandingSections";
import { HeaderScroll, Reveal } from "@/components/tessel/Landing";
import { ModeToggle, ToTop } from "@/components/tessel/client";
import { CATEGORIES } from "@/components/tessel/data";
import { TilePhoto } from "@/components/tessel/photos";
import { Icon, Logo, LogoMark } from "@/components/tessel/ui";
import ItalicFont from "../italicFont";
import "../app/app.css";
import "../glass.css";
import "./brand.css";

// Tessel's brand and design system, on one page (the brand in 3D since 2026-12-22, the system since
// 2026-12-24). The brand: the mark as four glazed ceramic tiles, in a film (Blender, rendered from
// scripts/tessel/brand_film.py), light and dark as tiles turning over, how the mark is drawn, the
// glazes. The system: every sample is the app's own component or class, working (DsDemos.js).
// The chrome is the shared DsChrome: a sticky sidebar from 1200px, a top bar and a full-screen
// menu below. Contrast is worked out here from the colors, so keep TOKENS and CATS in step with
// tessel.css. Read "The brand in 3D" and "The design system" in app/build/tessel/README.md.

export const metadata = {
  title: "Tessel · Brand and Design System",
  description: "Tessel’s brand and design system: the mark as four glazed ceramic tiles in a short 3D film, light and dark as two sides of the same tile, and every color, button, card, and form, live. Designed and built by Cyril Florita.",
  alternates: { canonical: "/build/tessel/brand/" },
  robots: { index: false, follow: true },
};

const IMG = "/build/tessel/brand/";
// left to right as in the picture; the paler ones are the category colors by day (--tl-c-* in tessel.css)
const GLAZES = [
  { name: "Tessel blue", hex: "#183EEB", use: "The big tile, buttons, progress" },
  { name: "Navy ink", hex: "#010028", use: "Text, the other three tiles by day" },
  { name: "Porcelain", hex: "#F2F4F8", use: "Text and tiles by night" },
  { name: "Car", hex: "#9DB0F4" },
  { name: "Shopping", hex: "#A9C9F1" },
  { name: "Gas", hex: "#97C5D3" },
  { name: "Fitness", hex: "#BBDAC9" },
  { name: "Bills", hex: "#C5CBD5" },
];
// [name, what it's for, by day, by night], as in tessel.css
const TOKENS = [
  ["Page", "The ground under everything", "#EEF0F3", "#000000"],
  ["Card", "Panels and fields", "#FFFFFF", "#17191F"],
  ["Well", "What’s set into a card: tracks, bars", "#DBDFE2", "#272A33"],
  ["Ink", "Headings, text, and icons", "#010028", "#F2F4F8"],
  ["Second ink", "Notes and labels", "#4A4D6A", "#A9AFC8"],
  ["Blue", "Fills only: the next step, progress", "#183EEB", "#2F55FF"],
  ["Green", "Money in, and less than last month", "#17643F", "#74D39E"],
  ["Rust", "Over budget, and more than last month", "#A33A14", "#FF9F7A"],
];
const CATS = {
  housing: ["#0F33DC", "#2348FF"], groceries: ["#0B0C40", "#E6E9F0"], dining: ["#EEF0F4", "#86C3FF"],
  car: ["#9DB0F4", "#B7C5FF"], shopping: ["#A9C9F1", "#A6C8F2"], bills: ["#C5CBD5", "#C2C8D4"],
  gas: ["#97C5D3", "#A2D3E2"], fitness: ["#BBDAC9", "#BDDFCE"], travel: ["#3C5CF0", "#4A69F0"],
};
// [what's read, by day: text and ground, by night: text and ground]. The blue button is measured at its lighter end
const PAIRS = [
  ["Ink on the page", "#010028", "#EEF0F3", "#F2F4F8", "#000000"],
  ["Second ink on the page", "#4A4D6A", "#EEF0F3", "#A9AFC8", "#000000"],
  ["Second ink on a card", "#4A4D6A", "#FFFFFF", "#A9AFC8", "#17191F"],
  ["Green on a card", "#17643F", "#FFFFFF", "#74D39E", "#17191F"],
  ["Rust on a card", "#A33A14", "#FFFFFF", "#FF9F7A", "#17191F"],
  ["White on the blue button", "#FFFFFF", "#3457F5", "#FFFFFF", "#3D61FF"],
];
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const TYPE = [
  ["Display", "Newsreader 400, 52 to 104px", <p key="1" className="tl-display">Your month, <em>in tiles.</em></p>],
  ["Section heading", "Newsreader 400, 40 to 68px. The second half in italics", <p key="2" className="tl-display tl-display-md">The bigger the tile, <em>the more it cost.</em></p>],
  ["Amount", "Newsreader 400, 30 to 84px. Figures all one width", <p key="3" className="tl-figure tl-figure-xl">$1,204.50</p>],
  ["Screen title", "Newsreader 400, 36 or 44px", <p key="4" className="tl-h1">Budgets</p>],
  ["Card title", "Geist 600, 17px", <p key="5" className="tl-h3">Latest payments</p>],
  ["Text", "Geist 400, 16px on a 25px line", <p key="6">Set a budget for groceries, and Tessel keeps pace with the month as it goes.</p>],
  ["Note", "Geist 400, 13px in the second ink", <p key="7" className="tl-card-label">$212 of $450</p>],
];

const ICONS = [
  ["Categories", CATEGORIES.map((c) => [c.icon, c.name])],
  ["Screens", [["home", "Home"], ["insights", "Insights"], ["budget", "Budgets"], ["repeat", "Recurring"], ["list", "Activity"], ["goal", "Savings"]]],
  ["Money", [["bank", "Bank account"], ["card", "Card"], ["income", "Money in"], ["send", "Transfer"], ["lock", "Sign-in"], ["shield", "Read-only"]]],
  ["Actions", [["arrow", "Continue"], ["chevL", "Back"], ["chevR", "Next"], ["plus", "More"], ["minus", "Less"], ["close", "Close"], ["search", "Search"], ["sun", "Day"], ["moon", "Night"]]],
];

// a tile at each size, with what it has room to say
const FITS = [
  ["full", "shopping", "$246", 172, 150, "Everything"], ["mid", "gas", "$138", 124, 96, "Name and amount"], ["row", "bills", "$141", 132, 44, "The two on one line"],
  ["name", "fitness", "", 76, 44, "Its name"], ["icon", "car", "", 44, 72, "Its icon"],
];

const SAYS = [
  ["$46 over", "You’ve exceeded your limit!"],
  ["Ahead of the month", "Overspending alert"],
  ["Only you can move your money.", "Bank-grade security"],
  ["See every payment in November, sorted into tiles.", "Unlock powerful spending insights"],
  ["Try Tessel Free", "Get Started Now"],
];

const SECTIONS = [
  ["brand", "Brand"], ["turn", "Day and Night"], ["mark", "The Mark"], ["color", "Color"], ["type", "Type"], ["buttons", "Buttons"], ["icons", "Icons"],
  ["mosaic", "The Mosaic"], ["cards", "Cards"], ["forms", "Forms"], ["pictures", "Pictures"], ["space", "Space and Motion"], ["words", "Words"],
];
const LABEL = Object.fromEntries(SECTIONS);

function Still({ name, w, h, alt, sizes = "(max-width: 1199px) 100vw, 1200px" }) {
  return (
    <img className="tb-still" src={`${IMG}${name}-1200.webp`} srcSet={`${IMG}${name}-800.webp 800w, ${IMG}${name}-1200.webp 1200w, ${IMG}${name}-2400.webp ${w}w`}
      sizes={sizes} width={w} height={h} alt={alt} loading="lazy" decoding="async" />
  );
}

// The mark on its 24-unit grid, with the measures of each tile.
function Construction() {
  const tiles = [[1, 1, 9, 7], [12, 1, 11, 7], [1, 10, 13, 13], [16, 10, 7, 13]];
  return (
    <svg className="tb-grid" viewBox="-0.02 -0.02 24.04 24.04" role="img" aria-label="The mark on a grid of 24 units: two navy tiles across the top, 9 by 7 and 11 by 7, a blue square of 13 at the bottom left, and a navy tile 7 by 13 at the bottom right, 2 units apart">
      <g className="tb-grid-lines">
        {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M${i} 0V24M0 ${i}H24`} />)}
      </g>
      {tiles.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect className={i === 2 ? "tl-mark-a" : "tl-mark-b"} x={x} y={y} width={w} height={h} rx="2.5" />
          <text className={i === 2 ? "is-on-blue" : ""} x={x + w / 2} y={y + h / 2 + 0.42} textAnchor="middle">{w} × {h}</text>
        </g>
      ))}
    </svg>
  );
}

// `wall`: on the plaster wall (white by day); the sections alternate
function Section({ id, title, lede, wall, children }) {
  return (
    <section id={`ds-${id}`} className={`tl-section${wall ? " tl-section-surface tl-plaster" : ""}`} aria-labelledby={`ds-${id}-h`}>
      <div className="tb-in">
        <div className="tb-head" data-reveal="">
          <div>
            <h2 id={`ds-${id}-h`} className="tl-display tl-display-md">{title}</h2>
            <p className="tb-label">{LABEL[id]}</p>
          </div>
          <p className="tl-lede">{lede}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
const Sub = ({ children }) => <h3 className="tl-h2 tb-sub">{children}</h3>;
const Note = ({ name, children }) => <p className="tb-note"><strong>{name}</strong> {children}</p>;
const Hex = ({ hex }) => <span className="tb-tok"><i style={{ background: hex }} aria-hidden="true" />{hex}</span>;
const Read = ({ on, ground }) => { const r = ratio(on, ground); return <span className="tb-read" style={{ color: on, background: ground }}>{r.toFixed(1)}:1 <small>{r >= 7 ? "AAA" : r >= 4.5 ? "AA" : "Large text"}</small></span>; };

export default function TesselBrand() {
  return (
    <>
      <ItalicFont />
      <a href="#main" className="tl-skip">Skip to content</a>
      <div className="tb-page">
        <header className="tb-chrome"><Chrome sections={SECTIONS.map(([id, l]) => [`ds-${id}`, l])} /></header>
        <main id="main" tabIndex={-1} className="tb">
          <section id="ds-brand" className="tb-open tl-plaster" aria-labelledby="tb-h">
            <div className="tb-in">
              <div className="tb-head">
                <div>
                  <h1 id="tb-h" className="tl-display">A month, set in <em>four tiles.</em></h1>
                  <p className="tb-label">Brand and Design System</p>
                </div>
                <p className="tl-lede">Tessel turns a month of small payments into one clear picture. Its mark does the same: loose tiles fall, find their places, and close up into four.</p>
              </div>
              <Film />
            </div>
          </section>

          <Section id="turn" title={<>Two sides of <em>the same tile.</em></>}
            lede="Color is glazed over white porcelain, so every tile has a day side and a night side. Switching between light and dark turns them over. Night comes first, and Tessel remembers your choice.">
            <TurnOver />
          </Section>

          <Section id="mark" wall title={<>Three make a T. <em>One holds it up.</em></>}
            lede="Three tiles form the letter. The blue one stands for the largest part of most months, the rent, and fills the space the letter leaves.">
            <div className="tb-mark-split">
              <div data-reveal=""><Construction /></div>
              <ul className="tb-rules" data-reveal="">
                <li><strong>24 units square.</strong> Every edge sits on the grid, and the tiles are always 2 units apart.</li>
                <li><strong>Corners of 2.5 units,</strong> whatever a tile’s size, as if they were cut from one sheet.</li>
                <li><strong>Blue stays blue.</strong> The other three are navy by day and porcelain by night.</li>
                <li><strong>Room to breathe.</strong> Keep 7 units clear on every side, the width of the tall tile.</li>
              </ul>
            </div>
            <Sub>The logo</Sub>
            <div className="tb-logos">
              {[["night", "By night."], ["day", "By day."], ["blue", "On blue, the big tile is paler."]].map(([k, says]) => (
                <figure key={k}><div className={`tb-logo is-${k}`}><Logo size={48} /></div><figcaption className="tb-note">{says}</figcaption></figure>
              ))}
            </div>
            <div className="tb-sizes">
              <div aria-hidden="true">{[64, 40, 24, 16].map((s) => <LogoMark key={s} size={s} />)}</div>
              <Note name="Down to 16px.">The name is Geist 600 in lowercase, set close, at −0.045em.</Note>
            </div>
            <Sub>The app icon</Sub>
            <div className="tb-pair">
              <Still name="icon" w={2000} h={2000} sizes="(max-width: 760px) 50vw, 590px" alt="The app icon by day: the mark in navy and blue on a white tile" />
              <Still name="icon_night" w={2000} h={2000} sizes="(max-width: 760px) 50vw, 590px" alt="The app icon by night: the mark in white and blue on a navy tile" />
            </div>
          </Section>

          <Section id="color" title={<>The colors <em>are glazes.</em></>}
            lede="Blue, navy, and porcelain carry the brand. The paler glazes belong to the spending categories.">
            <div data-reveal=""><Still name="glazes" w={2400} h={1350} alt="Eight ceramic tiles side by side in window light: blue, navy, white, and five pale glazes" /></div>
            <ul className="tb-glazes" data-reveal="">
              {GLAZES.map((g) => (
                <li key={g.name} className={g.use ? "is-main" : ""}>
                  <span className="tb-chip" style={{ background: g.hex }} aria-hidden="true" />
                  <strong>{g.name}</strong><span className="tb-hex">{g.hex}</span>{g.use && <span className="tb-use">{g.use}</span>}
                </li>
              ))}
            </ul>
            <Sub>What each color is for</Sub>
            <table className="tb-table">
              <thead><tr><th scope="col">Color</th><th scope="col">Day</th><th scope="col">Night</th></tr></thead>
              <tbody>{TOKENS.map(([name, use, day, night]) => <tr key={name}><th scope="row">{name}<span>{use}</span></th><td><Hex hex={day} /></td><td><Hex hex={night} /></td></tr>)}</tbody>
            </table>
            <Sub>A color for each category</Sub>
            <ul className="tb-cats">
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <span className={`tl-swatch tl-swatch-lg tl-cat-${c.id}`}><Icon name={c.icon} size={22} /></span>
                  <span className="tl-row-main">{c.name}<span className="tl-row-sub"><span className="tl-nb">Day {CATS[c.id][0]}</span>{" "}<span className="tl-nb">Night {CATS[c.id][1]}</span></span></span>
                </li>
              ))}
            </ul>
            <Sub>Easy to read, day and night</Sub>
            <table className="tb-table is-read">
              <thead><tr><th scope="col">Contrast</th><th scope="col">Day</th><th scope="col">Night</th></tr></thead>
              <tbody>{PAIRS.map(([name, a, b, c, d]) => <tr key={name}><th scope="row">{name}</th><td><Read on={a} ground={b} /></td><td><Read on={c} ground={d} /></td></tr>)}</tbody>
            </table>
          </Section>

          <Section id="type" wall title={<>Serif for numbers, <em>sans for the rest.</em></>}
            lede="Newsreader sets the headlines and every large amount. Geist does everything else, down to the smallest note.">
            <ul className="tb-type">
              {TYPE.map(([name, spec, sample]) => <li key={name}>{sample}<p className="tb-note"><strong>{name}.</strong> {spec}</p></li>)}
            </ul>
          </Section>

          <Section id="buttons" title={<>If you press it, <em>it’s round and solid.</em></>}
            lede="Every button has the same slight gradient, lighter at the top, and glows a little under the pointer. Glass is only for cards.">
            <div className="tb-buttons">
              <div><div className="tb-row"><a href="/build/tessel/app/" className="tl-btn tl-btn-second">Explore the App</a></div>
                <Note name="White or ink.">The other way on: white by night, ink by day. It comes before the blue one.</Note></div>
              <div><div className="tb-row"><a href="/build/tessel/start/" className="tl-btn tl-btn-primary">Try Tessel Free <Icon name="arrow" size={18} /></a></div>
                <Note name="Blue.">The next step: start, connect, save.</Note></div>
              <div><div className="tb-row"><button type="button" className="tl-btn tl-btn-ghost">Skip for Now</button></div>
                <Note name="Outline.">A quiet choice, inside the app.</Note></div>
              <div><div className="tb-row"><button type="button" className="tl-link tl-link-btn">Use $480</button></div>
                <Note name="Underlined.">A small change, right where it’s mentioned.</Note></div>
              <div><div className="tb-row">
                <button type="button" className="tl-icon-btn is-back" aria-label="Back"><Icon name="chevL" /></button>
                <button type="button" className="tl-icon-btn is-next" aria-label="Next"><Icon name="chevR" /></button>
                <button type="button" className="tl-icon-btn" aria-label="More"><Icon name="plus" /></button>
                <button type="button" className="tl-icon-btn" aria-label="Close"><Icon name="close" /></button>
                <ModeToggle />
              </div><Note name="Round.">42px to look at, and 48px to touch.</Note></div>
              <div><div className="tb-row"><button type="button" className="tl-btn tl-btn-primary" aria-disabled="true">Save Budget</button><button type="button" className="tl-icon-btn" aria-disabled="true" aria-label="Next (there isn’t one)"><Icon name="chevR" /></button></div>
                <Note name="Nothing to do yet.">Dimmed, and still there for the keyboard.</Note></div>
            </div>
            <Sub>Three sizes</Sub>
            <div className="tb-row">
              <button type="button" className="tl-btn tl-btn-second tl-btn-lg">Large, 58px</button>
              <button type="button" className="tl-btn tl-btn-second">Regular, 52px</button>
              <button type="button" className="tl-btn tl-btn-second tl-btn-sm">Small, 42px</button>
            </div>
          </Section>

          <Section id="icons" wall title={<>One line, <em>one color.</em></>}
            lede="Icons take the color of the words beside them and stand without a box. Only a category’s icon gets a tile, because there the tile is the color.">
            <div className="tb-icons">
              {ICONS.map(([group, set]) => (
                <div key={group}>
                  <Sub>{group}</Sub>
                  <ul>{set.map(([name, says]) => <li key={name}><Icon name={name} size={24} /><span>{says}</span></li>)}</ul>
                </div>
              ))}
            </div>
            <Note name="Drawn on 24 units">with a 1.7 line and round ends.</Note>
          </Section>

          <Section id="mosaic" title={<>The bigger the tile, <em>the more it cost.</em></>}
            lede="Each tile is a category, and its area is its share of the month. Change the month, and the same tiles move to their new sizes.">
            <MosaicDemo />
            <Sub>A tile says what it has room for</Sub>
            <ul className="tl-ws tb-fits">
              {FITS.map(([fit, id, amount, w, h, says]) => {
                const c = CATEGORIES.find((x) => x.id === id);
                return (
                  <li key={fit}>
                    <div className={`tl-tile tl-cat-${id}`} data-fit={fit} style={{ width: w, height: h }} aria-hidden="true">
                      <div className="tl-tile-face"><TilePhoto slot={id} w={200} /><Icon name={c.icon} size={18} className="tl-tile-icon" /><span className="tl-tile-name">{c.name}</span><span className="tl-tile-amount">{amount}</span><span className="tl-tile-share">8%</span></div>
                    </div>
                    <span className="tb-note">{says}</span>
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section id="cards" wall title={<>Glass is <em>for cards.</em></>}
            lede="In the app, cards are panes of glass over a slow, soft light. The light catches their edges, so they need no other frame.">
            <GlassDemo />
            <div className="tb-notes">
              <Note name="A budget">fills in blue. The line across it is today, so you can see spending run ahead before it’s over.</Note>
              <Note name="Rust">is for more: over budget, or ahead of the month. There’s always a word with it.</Note>
              <Note name="Payments">have one line each. Money in is green, with a plus.</Note>
            </div>
          </Section>

          <Section id="forms" title={<>Mostly choosing, <em>hardly any typing.</em></>}
            lede="Tessel reads what it can from your bank. What’s left is a few choices, each with a target as wide as its card.">
            <FormsDemo />
          </Section>

          <Section id="pictures" wall title={<>Up close, <em>and under glass.</em></>}
            lede="Each tile’s size is what that part of the month cost, on a wall as on a phone.">
            <div className="tb-pair" data-reveal="">
              <Still name="month" w={2400} h={1350} sizes="(max-width: 760px) 100vw, 590px" alt="A month as a panel of ceramic tiles, the largest one blue, with a window reflected in the glaze" />
              <Still name="edge" w={2400} h={1350} sizes="(max-width: 760px) 100vw, 590px" alt="The edge of a blue tile, where the glaze stops short and shows the white porcelain under it" />
            </div>
            <Sub>A photo for each category</Sub>
            <ul className="tl-ws tb-photos">
              {CATEGORIES.map((c) => (
                <li key={c.id} className={`tl-tile tl-cat-${c.id}`} data-fit="full"><div className="tl-tile-face"><TilePhoto slot={c.id} w={400} /><Icon name={c.icon} size={18} className="tl-tile-icon" /><span className="tl-tile-name">{c.name}</span></div></li>
              ))}
            </ul>
            <Note name="Black and white,">so each photo takes the color of its tile. One plain subject, up and to the right, clear of the words.</Note>
          </Section>

          <Section id="space" title={<>Soft corners, <em>easy stops.</em></>}
            lede="Things start quickly and settle slowly. If you’ve asked your device for less motion, they simply change.">
            <Sub>Corners</Sub>
            <ul className="tb-corners">
              {[[14, "Tiles"], [20, "Cards"], [28, "Pictures"], [999, "Buttons"]].map(([r, says]) => <li key={r}><i style={{ borderRadius: r }}><span className="tl-figure tl-figure-sm">{r > 99 ? "Round" : r}</span></i><span className="tb-note">{says}</span></li>)}
            </ul>
            <Sub>Motion</Sub>
            <MotionDemo />
            <Sub>Space</Sub>
            <div className="tb-notes">
              <Note name="Between sections:">136px, or 88 on a phone.</Note>
              <Note name="At the edges:">32px, or 20 on a phone.</Note>
              <Note name="Inside a card:">22px, or 18 on a phone.</Note>
              <Note name="Between things:">space, not a line. Two cards are told apart by the gap.</Note>
              <Note name="Up to 700px,">the app keeps its screens along the bottom.</Note>
              <Note name="From there,">they move to a rail at the side. At 1100px a pane opens beside each list, and at 1280 the rail becomes a sidebar.</Note>
            </div>
          </Section>

          <Section id="words" wall title={<>Say it once, <em>with the amount.</em></>}
            lede="Tessel tells you what happened and leaves the judging to you. No alarms, no jargon, and no praise.">
            <table className="tb-table is-words">
              <thead><tr><th scope="col">Tessel says</th><th scope="col">It doesn’t say</th></tr></thead>
              <tbody>{SAYS.map(([yes, no]) => <tr key={yes}><th scope="row">{yes}</th><td>{no}</td></tr>)}</tbody>
            </table>
            <div className="tb-notes">
              <Note name="Whole dollars,">unless the cents matter.</Note>
              <Note name="Buttons in Title Case.">Everything else reads as a sentence.</Note>
              <Note name="Headings come first,">with any label under them.</Note>
            </div>
            <div className="tb-row tb-end">
              <a href="/build/tessel/app/" className="tl-btn tl-btn-second tl-btn-lg">Explore the App</a>
              <a href="/build/tessel/start/" className="tl-btn tl-btn-primary tl-btn-lg">Try Tessel Free <Icon name="arrow" size={18} /></a>
            </div>
          </Section>
        </main>
      </div>
      <LandingFooter brand />
      <ToTop />
      <HeaderScroll />
      <Reveal />
    </>
  );
}
