// The web app's icons (public/build/tessel/): the mark, white and blue on navy, as in the logo
// (components/tessel/ui.js, LogoMark). Run from the repo root: node scripts/tessel/app_icons.mjs
import sharp from "sharp";
const OUT = "public/build/tessel/";
const icon = (size, mark, round) => {
  const k = (size * mark) / 22, o = (size - 24 * k) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" rx="${round ? size * 0.22 : 0}" fill="#0A0C3A"/>
    <g transform="translate(${o} ${o}) scale(${k})" fill="#FFFFFF">
      <rect x="1" y="1" width="9" height="7" rx="2.5"/><rect x="12" y="1" width="11" height="7" rx="2.5"/><rect x="16" y="10" width="7" height="13" rx="2.5"/>
      <rect x="1" y="10" width="13" height="13" rx="2.5" fill="#2F55FF"/>
    </g></svg>`);
};
for (const [name, size, mark, round] of [["icon-192", 192, 0.6, true], ["icon-512", 512, 0.6, true], ["icon-maskable-512", 512, 0.5, false], ["apple-touch-icon", 180, 0.58, false]])
  await sharp(icon(size, mark, round)).png().toFile(`${OUT}${name}.png`);
