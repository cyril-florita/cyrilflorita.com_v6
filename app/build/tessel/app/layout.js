import "./app.css";
import "../glass.css";
import AppShell from "@/components/tessel/AppShell";

// The web app’s screens share one frame (a sidebar, or a top bar and tab bar on phones). Not indexed: sample data, no content of its own.
export const metadata = {
  title: "Tessel app",
  robots: { index: false, follow: true },
  manifest: "/build/tessel/manifest.webmanifest",   // installable: opens on Home, without the browser around it
  appleWebApp: { capable: true, title: "Tessel", statusBarStyle: "black-translucent" },
  icons: { apple: "/build/tessel/apple-touch-icon.png" },
  alternates: { canonical: "/build/tessel/app/" },
};

export default function TesselAppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}
