import { Suspense } from "react";
import Insights from "@/components/tessel/Insights";

export const metadata = { title: "Insights · Tessel app" };

export default function Page() {
  return (
    <Suspense fallback={<div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-mosaic" /></div>}>
      <Insights />
    </Suspense>
  );
}
