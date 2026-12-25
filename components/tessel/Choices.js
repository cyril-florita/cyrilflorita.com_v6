"use client";

import { Icon } from "./ui";

// A radio group of choice cards, with arrow keys (roving tabindex).
export default function Choices({ items, value, onChange, label }) {
  return (
    <div className="tl-choices" role="radiogroup" aria-label={label}>
      {items.map((d) => (
        <button key={d.id} type="button" role="radio" aria-checked={value === d.id} tabIndex={value === d.id ? 0 : -1}
          className={`tl-choice${value === d.id ? " is-on" : ""}`} onClick={() => onChange(d.id)}
          onKeyDown={(e) => {
            const i = items.findIndex((x) => x.id === value);
            const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
            if (!n) return; e.preventDefault();
            const nx = items[(i + n + items.length) % items.length]; onChange(nx.id);
            e.currentTarget.parentElement.querySelectorAll("[role=radio]")[items.indexOf(nx)]?.focus();
          }}>
          <span className="tl-swatch tl-swatch-ink"><Icon name="bank" size={18} /></span>
          <span className="tl-row-main">{d.name}{" "}<span className="tl-row-sub">{d.sub}{!d.accounts && <> · <span className="tl-nb">not available yet</span></>}</span></span>
          <span className="tl-radio" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
