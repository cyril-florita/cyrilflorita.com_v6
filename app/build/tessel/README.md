# Tessel

A neobank concept (everyday account, debit card, savings) built around spending insights: the fifth design and dev build, started 2026-11-30. Aimed at roles that ask for consumer fintech, banking, payments or neobanking work. It is a concept and says so everywhere: not a bank, sample data only, no money moves. Don't present it as a shipped product; it shows the domain, and the shipped work lives elsewhere in the portfolio (The Study Bible App, the donation and e-commerce work).

## Where things are

| Path | What |
| --- | --- |
| `app/build/tessel/layout.js` | Fonts (Geist text, Newsreader display), the `.tl` root, the pre-paint light/dark script, metadata (noindex while in progress) |
| `app/build/tessel/tessel.css` | Every token (per mode) and every style, scoped under `.tl` |
| `app/build/tessel/page.js` | The landing page |
| `app/build/tessel/app/` | The app: `layout.js` (the `AppShell` frame), Home, `insights/`, `activity/`, `card/`, `send/` |
| `app/build/tessel/open/` | Opening an account (`Open.js`), outside the app frame |
| `components/tessel/data.js` | Categories, the sample account, the month generator, totals, `money()` |
| `components/tessel/squarify.js` | The squarified treemap layout |
| `components/tessel/Mosaic.js` | The mosaic (the signature) |
| `components/tessel/Insights.js` | Insights: month switcher, mosaic, what changed, the category sheet |
| `components/tessel/Home.js`, `Activity.js`, `CardScreen.js`, `Send.js` | The other screens (`TxRow` is shared) |
| `components/tessel/Open.js` | Opening an account: details, ID, scan, selfie, checks, the card arriving |
| `components/tessel/Card3D.js`, `CardFace.js` | The card in 3D (three.js); the CSS card (its fallback, and the landing's freeze demo) |
| `components/tessel/store.js` | Payments sent in the preview (localStorage `tl-sent`) |
| `components/tessel/HeroPhone.js`, `Landing.js` | The Insights section's phone (the mosaic cycling through the months); the landing's card demo and scroll reveal |
| `components/tessel/AppShell.js`, `client.js`, `ui.js` | The app frame and tabs; `ModeToggle` and `useMonths`; logo, icons, `Sample` |

## Brand

- **Name:** tiles fitting together. The mark is four rounded tiles: the largest, a square in blue at the bottom left, and three in ink forming the letter — two across the top (the crossbar) and one down the right (the stem), so the ink reads as a flipped r, i.e. a T. Since 2026-12-01, drawn from the user's sketch; it began as the same four tiles with saffron top left, then was briefly a five-tile T and two other four-tile arrangements. The wordmark is lowercase Geist 600 at −0.045em. The 3D card draws the same mark (`mark()` in Card3D.js).
- **Look: electric blue, navy-black and cool grey** (since 2026-12-01, from a brand board the user supplied; it was paper and ink with a saffron accent). Blue `#183EEB` is the brand: primary buttons (white text, 7.2:1), the mark's big tile, the selected tile ring, progress, the closing band, the card. Light: cool grey pages `#EEF0F3`, white surfaces, the brand grey `#DBDFE2` for sunk fills, navy-black ink `#010028`, ink-2 `#4A4D6A`; dark: black pages `#000000` (navy-black `#010028` until 2026-12-01), surfaces `#0A0C3A`, ink `#F2F4F8`, ink-2 `#A9AFC8`, a brighter blue `#2F55FF` and a stronger blue glow. Hold to send wipes navy over the blue button (white in dark mode; `--tl-hold`). Money in and "less than last month" are green text (`--tl-in`), "more" is rust (`--tl-up`). Category tones are cool tints (blues, aqua, mint-grey, greys) with ink text, redefined for dark mode as deep navy tints. The card is navy to deep blue with a blue tile and a silver chip, in CSS and 3D.
- **Type:** Newsreader for headlines and every large number (with an italic second phrase in headlines), Geist for everything else; money uses tabular figures.
- Light is the default; a saved `tl-mode` of `dark` applies before first paint (`MODE_SCRIPT` in the layout, via `InlineScript`), so the root carries `suppressHydrationWarning` (its `data-tl-mode` differs from the server HTML). `ModeToggle` crossfades with a view transition.

## Premium finish (2026-11-30)

A fine paper grain over everything (`.tl::before`: one tiled SVG noise, multiply in light, screen in dark, static), larger editorial type (display up to 104px at −0.035em, italic second phrases, `text-wrap: balance`), layered soft shadows (`--tl-shadow`, `--tl-shadow-lg`), primary buttons with a vertical gradient and an inner highlight, a blue glow behind the hero card, hairline-ruled facts and numbered lists, the app framed as a phone on desktop (a 10px bezel ring and a deep shadow), and a scroll reveal on the landing (`Reveal` in Landing.js: pieces below the first screen fade and rise once; none under reduced motion or without JS). Dark mode is black (`#000000`) with the blue buttons and a stronger glow.

## The 3D card (Card3D.js)

A card-sized slab (8.56 × 5.4, rounded corners, a bevelled extrusion) with a blue core that shows at the edges, and two textured faces drawn to canvases with the page's own font: the front is numberless — deep navy to blue, the mosaic tiles tone on tone, one blue tile, the T mark and wordmark, a chip and contactless; the back carries the sample number, name, expiry and a "Sample card… Not a real card" line. A roughness/metalness map makes the silver chip and the blue tile metal and the rest soft-touch matte under a light clear coat. Neutral tone mapping (ACES turned the ink grey) and a dim room environment. Motion: a slow float while on screen, a springy tilt toward the pointer (`follow="window"` on the landing, the card's own box in the app), `flipped` turns it to the back, `frozen` fades a frost layer over both faces, `arrive` spins it in from the distance (the sign-up finale). It renders only while on screen and the tab is visible; under reduced motion there's no float and no spring. Without WebGL, or on software GL (`components/softwareGL.js`, shared with Mustang), it never loads three.js and shows the CSS card (`CardFace.js`), which also shows while three.js loads. Used in the landing hero, on the Card screen (Show details flips it to the back) and at the end of sign-up.

## The mosaic (signature)

One tile per category, its area its share of the month's spending, laid out by a squarified treemap (`squarify.js`, Bruls et al. 2000) in the box's real pixels so tiles stay close to square on screen, then applied as percentages. Every category keeps its tile across months (zero-size and `aria-hidden` when it had no spending), so switching months moves and resizes the same tiles (CSS transitions on left/top/width/height, 0.7s); tiles grow in on first show (staggered by rank); all instant under reduced motion. A tile shows as much as fits: icon, name, amount and share (`full`, >110×112px); name and amount (`mid`, >70×50); icon only; or nothing. Names stay on one line, and tiles under 100px wide use the category's short name. In the app the tiles are buttons (named "Housing: $1,850.00, 51% of spending") opening the category sheet; on Home and in the hero phone the mosaic is decorative and the figures are in text.

## Screens

- **Home:** balance, account label, three actions (Add money and Send say "switched off in preview mode: no money moves" in a status line; Card links to the card), this month's mosaic as a link into Insights, the savings goal with round-ups, the latest five payments.
- **Insights:** month switcher (this month "so far" and the three before; in a month's first seven days it opens on last month, since the new one holds little more than the rent — `openingMonth` in data.js, also used by Home's mosaic card), total spent and the change against the previous month, the mosaic, "What changed" (the three biggest moves of $20 or more), and a bottom sheet per category (native `<dialog>`: total, count, share, last month's figure, merchants with bars). The sheet closes on the backdrop only when the press started there.
- **Activity:** every payment of the four months by day, with category chips (and Money in).
- **Card:** the 3D card; Freeze (frosts both faces) and Show details (turns it to the back: Stripe's public debit test number, 4000 0566 5566 5556), switches for online and overseas payments, the daily limit.
- **Send** (`/app/send/`, from Home's Send): who (five invented contacts, searchable) → amount (a keypad, or the keyboard; up to $2,000 a day and the balance) and an optional note → review (from, arrives instantly, free) → **hold to send**: a navy wipe (white in dark mode) fills the blue button over 0.9s while pressed (a clip-path carrying a copy of the label in the wipe's text colour, so the text reads on both sides); letting go cancels; Enter or Space sends at once, and under reduced motion a tap does → sent: a blue check pops in with tiles flying out, then the receipt (time, reference). The payment is kept in this browser (`store.js`, validated on read), so it's in Activity (with a "Sent" filter and a "Clear them" link) and off the balance; transfers aren't spending, so the mosaic ignores them. Every step says no money moves.
- **Open an account** (`/build/tessel/open/`, the landing's main call to action): welcome (what you'll need) → about you (a sample applicant in read-only fields) → choose your ID (a radio group with arrow keys) → scan (a sample ID — "IDENTIFICATION · SAMPLE", stamped "NOT A REAL ID" — slides into a viewfinder, the corners lock, a scan line sweeps, front then back; a passport has one side) → selfie (a drawn face turning left and right inside an oval while a blue ring fills) → checks (four, ticking in turn) → "You're in, Alex." with the 3D card arriving. No camera is ever used, nothing typed is kept, and each step says so.
- The app runs in a phone-width column, centred with a preview note beside it on desktop and full screen on phones; the bottom tab bar marks the current screen with `aria-current`.

## Sample data

`data.js` generates the current month (to today) and the three before it from a fixed seed per month, so every visit sees the same figures, with dates relative to today in local time. `useMonths()` builds them in the browser only (`useSyncExternalStore` with a null server snapshot), since a static export would otherwise freeze the build date. Two paydays, rent, power, internet, phone, five subscriptions, groceries on Saturdays (and most Wednesdays), and everyday spending at random; one month in four has a trip, another a bigger purchase. Every merchant and the employer are invented.

## Honesty

The footer, the trust section's "About this preview" card, the app's Preview pill and side note, the `[ Sample data ]` stamps and the card's test-number note all say it plainly: a design concept, not a bank or a financial service; it holds no money, issues no cards and isn't insured. No real bank, partner bank or insurance (FDIC) is named or implied.

## Checks (2026-11-30)

Production build; axe (WCAG 2.1 A/AA + best practice) clean on all seven pages in light and dark at 1440 and 390 (28 loads), and on every inner step of Send and Open plus the category sheet and Activity with a sent payment, in both modes; no sideways scroll; no console errors. On software GL (SwiftShader) the landing shows the CSS card and never loads three.js.

## Next

Not done yet: the share image (`/og/tessel.jpg`), sitemap entries (it's noindex until finished), and a case study. Open questions from the blue re-theme (paused 2026-12-01, to revisit): whether to drop the grain in dark mode (it lifts the black slightly), and whether to swap the serif headlines for a geometric sans closer to the brand board.
