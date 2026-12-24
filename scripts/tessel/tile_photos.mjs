// The photos inside Tessel's tiles, from the originals in new-work/tessel-photos/ (git-ignored;
// one per category, <slot>.*) to public/build/tessel/photos/:
//   <slot>-600.webp, <slot>-1200.webp   the app and the flat story (TilePhoto in photos.js)
//   story.webp                          all nine on one sheet, for the 3D story (storyTiles.js reads
//                                       it by position: housing stands on the left, the rest are 4 x 2)
// Black and white, since each takes its tile's color. Run: node scripts/tessel/tile_photos.mjs
import fs from "node:fs";
import sharp from "sharp";

const SRC = "new-work/tessel-photos/", OUT = "public/build/tessel/photos/";
const SLOTS = ["housing", "groceries", "dining", "car", "shopping", "gas", "bills", "fitness", "travel"];   // PHOTOS' order in photos.js
const W = 720, H = 480, TALL = 1080;
// One thing on a plain ground, stood in a wider white one at AT (0-1), up and to the right, clear of the
// tile's words. sheet() in storyTiles.js and STOOD in photos.js keep AT in view when a tile crops the photo.
//   crop      the part used: left, top, width, height (0-1); its edges fade to white over `soft`
//   from      the channel where the thing is darkest against its ground (0-2: red, green, blue), else all three
//   ground    how light the ground is (0-1), which becomes pure white
//   tall      how much of the height it stands
//   negative  the bulb is a glowing outline on black, so this gives dark lines on white
//   pale      the outline (on a 926 x 1000 crop) of something as light as its ground, which would vanish with
//             it: the T-shirt, printed in light grays instead. `clear` is its label, painted over
const AT = [0.66, 0.42];
const SHIRT = "M412 141L425 141 445 152 480 163 520 168 560 174 600 178 650 174 670 170 700 180 740 187 745 205 757 213 768 225 767 242 760 280 752 310 742 345 725 400 712 440 702 500 690 545 672 600 660 634 640 635 600 628 550 620 500 613 450 608 408 603 440 580 480 548 505 528 545 508 535 460 520 415 497 380 488 340 480 300 440 298 400 240 384 206 362 197 388 165Z";
const STOOD = {
  car: { crop: [0.06, 0.52, 0.9, 0.34], from: 0, ground: 0.78, tall: 0.57 },
  shopping: { crop: [0, 0.17, 1, 0.72], ground: 0.93, soft: 0.16, tall: 0.68, pale: SHIRT, clear: [0.535, 0.165, 0.11, 0.055] },
  gas: { crop: [0.05, 0.08, 0.92, 0.8], from: 0, ground: 0.42, tall: 0.68 },
  bills: { negative: true, soft: 0, tall: 0.676 },
  fitness: { crop: [0.14, 0.14, 0.76, 0.86], from: 2, ground: 0.72, tall: 0.6 },
};

fs.mkdirSync(OUT, { recursive: true });
const files = fs.readdirSync(SRC);
const stand = async (file, { crop = [0, 0, 1, 1], from, ground = 0.935, tall, negative, soft = 0.06, pale, clear = [0, 0, 0, 0] }) => {
  const H = 1400, W = H * 1.5, upright = await sharp(file).rotate().toColourspace("srgb").toBuffer(), full = await sharp(upright).metadata();
  const [left, top, width, height] = crop.map((v, i) => Math.round(v * (i % 2 ? full.height : full.width)));
  const cut = sharp(upright).extract({ left, top, width, height }).resize({ height: Math.round(H * tall) }), one = await (from === undefined ? cut.grayscale() : cut.extractChannel(from)).png().toBuffer();
  const { data, info: { width: w, height: h } } = await sharp(one).toColourspace("b-w").normalise({ lower: 1, upper: 99 }).raw().toBuffer({ resolveWithObject: true });
  const shirt = pale && await sharp(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 926 1000" preserveAspectRatio="none"><path fill="#000" d="M0 0H926V1000H0Z"/><path fill="#fff" d="${pale}"/></svg>`)).blur(1.2).png().toBuffer()).toColourspace("b-w").raw().toBuffer();
  data.forEach((v, i) => {
    const x = i % w, y = Math.floor(i / w), in_ = soft ? Math.min(1, Math.min(x, w - 1 - x, y, h - 1 - y) / (soft * Math.min(w, h))) : 1;
    if (x / w > clear[0] && x / w < clear[0] + clear[2] && y / h > clear[1] && y / h < clear[1] + clear[3]) v = 240;
    let tone = Math.min(255, (negative ? 255 - v : v) / ground);
    if (shirt?.[i]) tone += (Math.min(tone, 100 + 2.2 * (Math.max(v, 205) - 205)) - tone) * (shirt[i] / 255);
    data[i] = 255 - (255 - tone) * in_ * in_ * (3 - 2 * in_);
  });
  // the middle of the thing itself, not of its crop: all but the last 1% of its dark pixels at each side
  const mid = (n, pos) => { const at = new Array(n).fill(0); let all = 0, seen = 0, a = -1, b = 0; data.forEach((v, i) => { if (v < 120) { at[pos(i)]++; all++; } }); at.forEach((c, i) => { seen += c; if (a < 0 && seen > all * 0.01) a = i; if (seen < all * 0.99) b = i; }); return (a + b) / 2; };
  return sharp({ create: { width: W, height: H, channels: 3, background: "#fff" } })
    .composite([{ input: await sharp(data, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer(), left: Math.round(W * AT[0] - mid(w, (i) => i % w)), top: Math.round(H * AT[1] - mid(h, (i) => Math.floor(i / w))) }]).png().toBuffer();
};
const shots = Object.fromEntries(await Promise.all(SLOTS.map(async (slot) => {
  const file = SRC + files.find((f) => f.startsWith(slot));
  return [slot, STOOD[slot] ? await stand(file, STOOD[slot]) : file];
})));
const grey = (slot) => sharp(shots[slot]).rotate().grayscale().normalise({ lower: 1, upper: 99 });
const cells = await Promise.all(SLOTS.map(async (slot, i) => {
  for (const w of [600, 1200]) await grey(slot).resize(w, (w * 2) / 3, { fit: "cover" }).webp({ quality: 62 }).toFile(`${OUT}${slot}-${w}.webp`);
  return i === 0
    ? { input: await grey(slot).resize(W, TALL, { fit: "cover" }).png().toBuffer(), left: 0, top: 0 }
    : { input: await grey(slot).resize(W, H, { fit: "cover" }).png().toBuffer(), left: W * (1 + ((i - 1) % 4)), top: H * Math.floor((i - 1) / 4) };
}));
await sharp({ create: { width: W * 5, height: TALL, channels: 3, background: "#808080" } }).composite(cells).webp({ quality: 74 }).toFile(`${OUT}story.webp`);
console.log(fs.readdirSync(OUT).map((f) => `${f} ${Math.round(fs.statSync(OUT + f).size / 1024)}KB`).join("\n"));
