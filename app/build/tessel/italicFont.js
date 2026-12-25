import { Newsreader } from "next/font/google";

// Preloads Newsreader's italic, on the pages that render this (landing, connect flow, brand): their
// headlines end in it. layout.js defines the same font without preloading it, for the app. The options
// match, so it's the same file (as in app/(site)/siteFonts.js).
const italic = Newsreader({ subsets: ["latin"], style: ["italic"], display: "swap" });

export default function ItalicFont() {
  return <span hidden aria-hidden="true" className={italic.className} />;
}
