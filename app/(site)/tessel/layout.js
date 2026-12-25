// Server layout so this route can export metadata (page.js is a client component).
const title = "Tessel — Budgeting App & 3D Brand (Designed & Built)";
const description = "A budgeting app that shows a month of spending as a mosaic, designed and built end to end: a brand of glazed ceramic tiles with its own 3D film and design system, a landing page whose receipts turn into the mosaic as you scroll, and a working web app with paced budgets and a subscription finder.";
const url = "/tessel/";
const images = [{ url: "/og/tessel.jpg", width: 1200, height: 630, alt: "Tessel: a stack of November receipts in 3D beside the headline “Get a clear, big picture of where your money goes.”" }];

export const metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    siteName: "Cyril Florita",
    locale: "en_US",
    url,
    title: `${title} — Cyril Florita`,
    description,
    images,
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} — Cyril Florita`,
    description,
    images: ["/og/tessel.jpg"],
  },
};

export default function Layout({ children }) {
  return children;
}
