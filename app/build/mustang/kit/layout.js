// The campaign kit: the deliverables built from the ad, for the dealer's team. Noindex like the ad.
export const metadata = {
  title: "Mustang · Concept ad campaign kit",
  description: "The campaign kit for a Mustang concept ad: the interactive landing page, a launch email with an animated hero, and seven-second social spots in three sizes. Designed and built by Cyril Florita; not affiliated with Ford.",
  alternates: { canonical: "/build/mustang/kit/" },
  robots: { index: false, follow: true },
  openGraph: {
    type: "website", siteName: "Cyril Florita", locale: "en_US", url: "/build/mustang/kit/",
    title: "Mustang · Concept ad campaign kit",
    description: "The interactive landing page, a launch email, and seven-second social spots, from one concept ad.",
    images: [{ url: "/og/mustang.jpg", width: 1200, height: 630, alt: "The Ford Mustang interactive ad: a blue Dark Horse under a giant MUSTANG" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/mustang.jpg"] },
};
export default function Layout({ children }) { return children; }
