import { Film, TurnOver } from "@/components/tessel/BrandFilm";
import { LandingFooter } from "@/components/tessel/LandingSections";
import { HeaderScroll, Reveal } from "@/components/tessel/Landing";
import { ModeToggle, ToTop } from "@/components/tessel/client";
import { Icon, Logo } from "@/components/tessel/ui";
import "./brand.css";

// Tessel's brand in 3D: the mark as four glazed ceramic tiles. A film (Blender, rendered from
// scripts/tessel/brand_film.py), the light/dark switch as tiles turning over, how the mark is
// drawn, the glazes, and the app icon. Read "The brand in 3D" in app/build/tessel/README.md.

export const metadata = {
  title: "Tessel · The Brand in 3D",
  description: "Tessel’s mark as four glazed ceramic tiles: a short 3D film, light and dark as two sides of the same tile, the glazes, and the app icon. Designed and built by Cyril Florita.",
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

function Still({ name, w, h, alt, sizes = "(max-width: 1264px) 100vw, 1200px" }) {
  return (
    <img className="tb-still" src={`${IMG}${name}-1200.webp`} srcSet={`${IMG}${name}-800.webp 800w, ${IMG}${name}-1200.webp 1200w, ${IMG}${name}-2400.webp ${w}w`}
      sizes={sizes} width={w} height={h} alt={alt} loading="lazy" decoding="async" />
  );
}

// The mark on its 24-unit grid, with the measures of each tile.
function Construction() {
  const tiles = [[1, 1, 9, 7], [12, 1, 11, 7], [1, 10, 13, 13], [16, 10, 7, 13]];
  return (
    <svg className="tb-grid" viewBox="-1 -1 26 26" role="img" aria-label="The mark on a grid of 24 units: two navy tiles across the top, 9 by 7 and 11 by 7, a blue square of 13 at the bottom left, and a navy tile 7 by 13 at the bottom right, 2 units apart">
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

export default function TesselBrand() {
  return (
    <>
      <a href="#main" className="tl-skip">Skip to content</a>
      <header className="tl-header">
        <div className="tl-wrap tl-header-row">
          <a href="/build/tessel/" className="tl-home" aria-label="Tessel home"><Logo /></a>
          <div className="tl-header-end tb-header-end">
            <ModeToggle />
            <a href="/build/tessel/" className="tl-btn tl-btn-ghost tl-btn-glass tl-btn-sm"><span>Back<span className="tb-back-to"> to Tessel</span></span></a>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="tb">
        <section className="tb-open tl-plaster" aria-labelledby="tb-h">
          <div className="tl-wrap">
            <div className="tb-head">
              <h1 id="tb-h" className="tl-display">A month, set in <em>four tiles.</em></h1>
              <p className="tl-lede">Tessel turns a month of small payments into one clear picture. Its mark does the same: loose tiles fall, find their places, and close up into four.</p>
            </div>
            <Film />
          </div>
        </section>

        <section className="tl-section" aria-labelledby="tb-turn-h">
          <div className="tl-wrap">
            <div className="tb-head" data-reveal>
              <h2 id="tb-turn-h" className="tl-display tl-display-md">Two sides of <em>the same tile.</em></h2>
              <p className="tl-lede">Color is glazed over white porcelain, so every tile has a day side and a night side. Switching between light and dark turns them over.</p>
            </div>
            <TurnOver />
          </div>
        </section>

        <section className="tl-section tl-section-surface tl-plaster" aria-labelledby="tb-mark-h">
          <div className="tl-wrap tl-split tb-mark-split">
            <div data-reveal>
              <h2 id="tb-mark-h" className="tl-display tl-display-md">Three make a T. <em>One holds it up.</em></h2>
              <p className="tl-lede">Three tiles form the letter. The blue one stands for the largest part of most months, the rent, and fills the space the letter leaves.</p>
              <ul className="tb-rules">
                <li><strong>24 units square.</strong> Every edge sits on the grid, and the tiles are always 2 units apart.</li>
                <li><strong>Corners of 2.5 units,</strong> whatever a tile’s size, as if they were cut from one sheet.</li>
                <li><strong>Blue stays blue.</strong> The other three are navy by day and porcelain by night.</li>
              </ul>
            </div>
            <div data-reveal><Construction /></div>
          </div>
        </section>

        <section className="tl-section" aria-labelledby="tb-glaze-h">
          <div className="tl-wrap">
            <div className="tb-head" data-reveal>
              <h2 id="tb-glaze-h" className="tl-display tl-display-md">The colors <em>are glazes.</em></h2>
              <p className="tl-lede">Blue, navy, and porcelain carry the brand. The paler glazes belong to the spending categories.</p>
            </div>
            <div data-reveal><Still name="glazes" w={2400} h={1350} alt="Eight ceramic tiles side by side in window light: blue, navy, white, and five pale glazes" /></div>
            <ul className="tb-glazes" data-reveal>
              {GLAZES.map((g) => (
                <li key={g.name} className={g.use ? "is-main" : ""}>
                  <span className="tb-chip" style={{ background: g.hex }} aria-hidden="true" />
                  <strong>{g.name}</strong><span className="tb-hex">{g.hex}</span>{g.use && <span className="tb-use">{g.use}</span>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="tl-section tl-section-surface tl-plaster" aria-labelledby="tb-close-h">
          <div className="tl-wrap">
            <div className="tb-head" data-reveal>
              <h2 id="tb-close-h" className="tl-display tl-display-md">Up close, <em>and on your phone.</em></h2>
              <p className="tl-lede">Each tile’s size is what that part of the month cost, on a wall as on a phone. The app icon sets the mark on one more tile.</p>
            </div>
            <div className="tb-pair" data-reveal>
              <Still name="month" w={2400} h={1350} sizes="(max-width: 760px) 100vw, 590px" alt="A month as a panel of ceramic tiles, the largest one blue, with a window reflected in the glaze" />
              <Still name="edge" w={2400} h={1350} sizes="(max-width: 760px) 100vw, 590px" alt="The edge of a blue tile, where the glaze stops short and shows the white porcelain under it" />
              <Still name="icon" w={2000} h={2000} sizes="(max-width: 760px) 100vw, 590px" alt="The app icon by day: the mark in navy and blue on a white tile" />
              <Still name="icon_night" w={2000} h={2000} sizes="(max-width: 760px) 100vw, 590px" alt="The app icon by night: the mark in white and blue on a navy tile" />
            </div>
            <div className="tb-end" data-reveal>
              <a href="/build/tessel/" className="tl-btn tl-btn-primary tl-btn-lg">See Tessel <Icon name="arrow" size={18} /></a>
              <a href="/build/tessel/app/" className="tl-btn tl-btn-ghost tl-btn-glass tl-btn-lg">Explore the App</a>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter brand />
      <ToTop />
      <HeaderScroll />
      <Reveal />
    </>
  );
}
