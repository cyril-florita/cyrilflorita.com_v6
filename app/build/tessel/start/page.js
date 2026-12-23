import Connect from "@/components/tessel/Connect";

// Connecting your accounts, simulated with sample banks. Not indexed.
export const metadata = {
  title: "Connect your accounts · Tessel",
  robots: { index: false, follow: true },
  alternates: { canonical: "/build/tessel/start/" },
};

export default function Page() {
  return <Connect />;
}
