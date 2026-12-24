import { Geist, Newsreader } from "next/font/google";
import "./tessel.css";
import InlineScript from "@/components/InlineScript";
import Ambient from "@/components/tessel/Ambient";
import ScrollBar from "@/components/tessel/ScrollBar";

// Tessel: a budgeting app that connects to your bank and card accounts and shows the month as a
// mosaic (budgets, bills and subscriptions around it); the fifth design and dev build (in
// progress). For a client: no bank is contacted and nothing is charged, which
// the connect flow says. Like the other builds it lives outside
// app/(site), so none of the portfolio's styles or chrome load here. Read app/build/tessel/README.md.

// Geist for everything, tabular figures for money; Newsreader for the large numbers and headlines.
const geist = Geist({ subsets: ["latin"], variable: "--tl-font-text", display: "swap" });
const news = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--tl-font-display", display: "swap" });

export const metadata = {
  title: "Tessel · Get a clear, big picture of where your money goes",
  description:
    "Tessel is a budgeting web app that connects to your bank and card accounts and shows your month as a mosaic of where your money went, with budgets, bills, and subscriptions around it. Designed and built by Cyril Florita.",
  alternates: { canonical: "/build/tessel/" },
  robots: { index: false, follow: true },
  openGraph: {
    type: "website",
    siteName: "Cyril Florita",
    locale: "en_US",
    images: [{ url: "/og/tessel.jpg", width: 1200, height: 630, alt: "Tessel: the headline Get a clear, big picture of where your money goes, beside a month of spending as one long receipt" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/tessel.jpg"] },
};

export const viewport = {
  themeColor: "#000000",
  maximumScale: 5, userScalable: true,
};

// Dark by default (since 2026-12-21; it was light), whatever the OS preference; a saved `tl-mode`
// of "light" applies before first paint (so the root's data-tl-mode can differ from the server
// HTML at hydration: suppressHydrationWarning).
const MODE_SCRIPT = `try{var m=localStorage.getItem("tl-mode");if(m==="light"){var r=document.currentScript&&document.currentScript.parentElement;if(r)r.setAttribute("data-tl-mode","light")}}catch(e){}`;

export default function TesselLayout({ children }) {
  return (
    <div className={`tl ${geist.variable} ${news.variable}`} data-tl-mode="dark" suppressHydrationWarning>
      <InlineScript html={MODE_SCRIPT} />
      <Ambient />
      <ScrollBar />
      {children}
    </div>
  );
}
