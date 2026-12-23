"use client";

import { useEffect, useRef } from "react";

// A bottom sheet on a native modal <dialog>: Esc and the close button close it, and so does the
// backdrop, but only when the press started there (dragging a selection out mustn't close it).
// Focus goes back to whatever opened it. `open` drives it; `onClose` is called however it closes.

export default function Sheet({ open, onClose, labelledBy, className = "", children }) {
  const ref = useRef(null), opener = useRef(null), downOnBackdrop = useRef(false);

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { opener.current = document.activeElement; d.showModal(); }
    if (!open && d.open) d.close();
    if (!open && opener.current) { opener.current.focus?.({ preventScroll: true }); opener.current = null; }
  }, [open]);

  return (
    <dialog ref={ref} className={`tl-sheet ${className}`} aria-labelledby={labelledBy} onClose={() => open && onClose()}
      onPointerDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnBackdrop.current) onClose(); }}>
      {open && children}
    </dialog>
  );
}
