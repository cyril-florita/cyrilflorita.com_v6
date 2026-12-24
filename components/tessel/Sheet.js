"use client";

import { useEffect, useRef } from "react";

// A sheet (from the bottom on phones, centred on tablets) on a native modal <dialog>: Esc and the close button close it, and so does the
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

// Details beside the list on a computer, in a Sheet everywhere else. `pick` is what the visitor
// chose (null while the pane shows a default): choosing with the keyboard moves focus into the
// pane, and Esc there goes back to the row or tile. `rest` is what the pane shows with nothing open.
export function Detail({ wide, open, pick, onClose, labelledBy, closable = false, rest = null, children }) {
  if (!wide) return <Sheet open={open} onClose={onClose} labelledBy={labelledBy}>{children}</Sheet>;
  return <Pane pick={pick} onClose={onClose} labelledBy={open ? labelledBy : undefined} closable={closable}>{open ? children : rest}</Pane>;
}

function Pane({ pick, onClose, labelledBy, closable, children }) {
  const ref = useRef(null), opener = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el || pick == null) return;
    el.scrollTop = 0;
    const from = document.activeElement;
    if (from && !el.contains(from) && from.matches(":focus-visible")) { opener.current = from; el.focus({ preventScroll: true }); }
  }, [pick]);
  const back = () => { if (opener.current?.isConnected) opener.current.focus(); opener.current = null; };
  return (
    <aside ref={ref} className={`tl-pane${closable ? " is-closable" : ""}`} tabIndex={-1} aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : "Details"}
      onKeyDown={(e) => { if (e.key === "Escape") { back(); if (closable) onClose?.(); } }}
      onClick={(e) => { if (e.target.closest(".tl-sheet-close")) back(); }}>
      {children}
    </aside>
  );
}
