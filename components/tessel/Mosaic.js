"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CATEGORY, money } from "./data";
import { squarify } from "./squarify";
import { Icon } from "./ui";

// The month as a mosaic: one tile per category, its area its share of the spending, laid out
// by a squarified treemap so tiles stay close to square. The layout is computed in the box's
// real pixels (so "square" means square on screen) and applied as percentages. Every category
// keeps its tile across months (zero-size when it had no spending), so switching months moves
// and resizes the same tiles instead of swapping them (CSS transitions on left/top/width/height;
// instant under reduced motion). Tiles say as much as their size allows: icon, name, amount and
// share (big tiles); name and amount; just the icon; or nothing. Names stay on one line, and
// narrow tiles use the category's short name (Grocery, Transit, Subs).
// `interactive`: tiles are buttons (onSelect(id)); otherwise the mosaic is decorative and the
// caller gives the figures in text.

const GAP = 3;   // px between tiles

export default function Mosaic({ spend, selected = null, onSelect, interactive = true, label }) {
  const box = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const total = spend.reduce((s, c) => s + c.total, 0);
  const rects = squarify(spend.map((c) => c.total), size.w || 1, size.h || 1);
  const at = Object.fromEntries(spend.map((c, i) => [c.id, { ...c, rect: rects[i], rank: i }]));
  const Tag = interactive ? "button" : "div";

  return (
    <div className={`tl-mosaic${interactive ? " is-interactive" : ""}`} ref={box}
      role={interactive ? "group" : undefined} aria-label={interactive ? label : undefined} aria-hidden={interactive ? undefined : true}>
      {CATEGORIES.map((cat) => {
        const c = at[cat.id];
        const r = c?.rect ?? { x: 0, y: 0, w: 0, h: 0 };
        const pw = r.w - GAP, ph = r.h - GAP;
        const fit = !c || pw < 18 || ph < 18 ? "none" : pw > 110 && ph > 112 ? "full" : pw > 70 && ph > 58 ? "mid" : "icon";
        const style = {
          left: `${(r.x / (size.w || 1)) * 100}%`, top: `${(r.y / (size.h || 1)) * 100}%`,
          width: `${(r.w / (size.w || 1)) * 100}%`, height: `${(r.h / (size.h || 1)) * 100}%`,
          "--i": c ? c.rank : 0,
        };
        const share = c ? Math.round((c.total / (total || 1)) * 100) : 0;
        return (
          <Tag key={cat.id} className={`tl-tile tl-cat-${cat.id}${selected === cat.id ? " is-selected" : ""}${c ? "" : " is-empty"}`}
            data-fit={fit} style={style}
            {...(interactive ? {
              type: "button", tabIndex: c ? 0 : -1, disabled: !c, "aria-hidden": c ? undefined : true,   // an empty tile is only kept for the morph
              // the name starts with what the tile shows (its short name and whole-dollar amount); a
              // shortened tile adds the full name in parentheses, which axe's name check ignores
              "aria-label": c ? `${pw < 100 && cat.short !== cat.name ? `${cat.short} (${cat.name})` : cat.name}: ${money(c.total, { whole: true })}, ${share}% of spending` : undefined,
              "aria-pressed": selected === cat.id, onClick: () => c && onSelect?.(cat.id),
            } : {})}>
            <span className="tl-tile-face">
              <Icon name={cat.icon} size={18} className="tl-tile-icon" />
              {" "}<span className="tl-tile-name">{pw < 100 ? CATEGORY[cat.id].short : CATEGORY[cat.id].name}</span>
              {" "}<span className="tl-tile-amount">{c ? money(c.total, { whole: true }) : ""}</span>
              {" "}<span className="tl-tile-share">{share}%</span>
            </span>
          </Tag>
        );
      })}
    </div>
  );
}
