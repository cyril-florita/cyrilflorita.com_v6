import { Geist, Newsreader } from "next/font/google";
import "./tessel.css";
import InlineScript from "@/components/InlineScript";

// Tessel: a neobank (everyday account, debit card, savings) built around spending insights,
// the fifth design and dev build (in progress). A concept: not a bank, sample data only, no
// money moves — the app and the footer say so. Like the other builds it lives outside
// app/(site), so none of the portfolio's styles or chrome load here. Read app/build/tessel/README.md.

// Geist for everything, tabular figures for money; Newsreader for the large numbers and headlines.
const geist = Geist({ subsets: ["latin"], variable: "--tl-font-text", display: "swap" });
const news = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--tl-font-display", display: "swap" });

export const metadata = {
  title: "Tessel · See where your money goes",
  description:
    "Tessel is a neobank concept: an everyday account and debit card that shows your month as a mosaic of where your money went. Designed and built by Cyril Florita.",
  alternates: { canonical: "/build/tessel/" },
  robots: { index: false, follow: true },
};

export const viewport = {
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#000000" }, { color: "#EEF0F3" }],
  maximumScale: 5, userScalable: true,
};

// Light by default; a saved `tl-mode` of "dark" applies before first paint (so the root's
// data-tl-mode can differ from the server HTML at hydration: suppressHydrationWarning).
const MODE_SCRIPT = `try{var m=localStorage.getItem("tl-mode");if(m==="dark"){var r=document.currentScript&&document.currentScript.parentElement;if(r)r.setAttribute("data-tl-mode","dark")}}catch(e){}`;

export default function TesselLayout({ children }) {
  return (
    <div className={`tl ${geist.variable} ${news.variable}`} data-tl-mode="light" suppressHydrationWarning>
      <InlineScript html={MODE_SCRIPT} />
      {children}
    </div>
  );
}
