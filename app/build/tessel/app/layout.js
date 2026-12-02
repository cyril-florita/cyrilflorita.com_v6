import AppShell from "@/components/tessel/AppShell";

// The app screens share one frame (top bar, tab bar). Not indexed: sample data, no content of its own.
export const metadata = {
  title: "Tessel app · Preview",
  robots: { index: false, follow: true },
  alternates: { canonical: "/build/tessel/app/" },
};

export default function TesselAppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}
