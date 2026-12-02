import Open from "@/components/tessel/Open";

// Opening an account, simulated with a sample applicant. Not indexed.
export const metadata = {
  title: "Open an account · Tessel",
  robots: { index: false, follow: true },
  alternates: { canonical: "/build/tessel/open/" },
};

export default function Page() {
  return <Open />;
}
