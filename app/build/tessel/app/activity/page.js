import { Suspense } from "react";
import Activity from "@/components/tessel/Activity";

export const metadata = { title: "Activity · Tessel app" };

export default function Page() {
  return (
    <Suspense fallback={<div className="tl-screen" aria-busy="true"><div className="tl-skel tl-skel-list" /></div>}>
      <Activity />
    </Suspense>
  );
}
