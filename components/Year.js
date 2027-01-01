"use client";
import { useId } from "react";
import InlineScript from "@/components/InlineScript";

// The current year, for the copyright lines. The site is a static export, so
// a plain `new Date().getFullYear()` is frozen in the HTML when it's built: on
// January 1 server-rendered footers stayed on the old year, and client ones
// threw a hydration error (#418) on every load. The inline script corrects the
// year while the HTML is parsed, and suppressHydrationWarning tells React to
// keep it. From Next's "Preventing flash before hydration" guide.
export default function Year() {
  const id = useId();
  return (
    <>
      <span id={id} suppressHydrationWarning>{new Date().getFullYear()}</span>
      <InlineScript html={`{const y=document.getElementById("${id}");if(y)y.textContent=new Date().getFullYear()}`} />
    </>
  );
}
