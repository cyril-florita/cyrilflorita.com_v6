"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { CATEGORIES, money } from "./data";
import { TilePhoto } from "./photos";
import { fitFor, gapFor, squarify } from "./squarify";
import { Icon } from "./ui";

// The month as a mosaic: one tile per category, its area its share of the spending, laid out
// by a squarified treemap so tiles stay close to square. The layout is computed in the box's
// real pixels (so "square" means square on screen) and applied as percentages. Every category
// keeps its tile across months (zero-size when it had no spending), so switching months moves
// and resizes the same tiles instead of swapping them (CSS transitions on left/top/width/height;
// instant under reduced motion). Tiles say as much as their size allows: icon, name, amount and
// share (big tiles); name and amount, or the two on one line; just the name; just the icon (too narrow
// for its name); or nothing (fitFor in squarify.js, the landing's story too). Names stay on one line, and
// narrow tiles use the category's short name (Grocery, Eating, Shops). Tiles with room have the category's
// photo in the glass, faint and in the tile's own color (.tl-tile-photo).
// `interactive`: tiles are buttons (onSelect(id)); otherwise the mosaic is decorative and the
// caller gives the figures in text.
// `bare`: a stand-in until the figures are in (Home's frame): the tiles in a typical month's sizes, for a
// phone's box (TYPICAL), with no words, and a photo in the largest only. It's in the page's own HTML, so it
// shows before any script has run. Given the real month, the same tiles move to their places.
const TYPICAL = { w: 350, h: 159 };

export default function Mosaic({ spend, selected = null, onSelect, interactive = true, bare = false, label }) {
  const box = useRef(null);
  const [size, setSize] = useState(bare ? TYPICAL : { w: 0, h: 0 });

  // Measured before the first paint, and no tile is drawn until then: laid out in a box with no size
  // they came out many times too big, and flew into place from there whenever a screen opened
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const { width, height } = getComputedStyle(el);
    setSize({ w: parseFloat(width) || 0, h: parseFloat(height) || 0 });
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const total = spend.reduce((s, c) => s + c.total, 0);
  const gap = gapFor(size.w);
  const rects = squarify(spend.map((c) => c.total), size.w + gap, size.h + gap);
  const at = Object.fromEntries(spend.map((c, i) => [c.id, { ...c, rect: rects[i], rank: i }]));
  const full = (cat, pw) => pw >= (interactive && cat.name.length > 12 ? 118 : 100);   // room for the full name
  const Tag = interactive ? "button" : "div";

  return (
    <div className={`tl-mosaic${interactive ? " is-interactive" : ""}`} ref={box} style={{ "--gap": `${gap}px` }}
      role={interactive ? "group" : undefined} aria-label={interactive ? label : undefined} aria-hidden={interactive ? undefined : true}>
      {size.w > 0 && CATEGORIES.map((cat) => {
        const c = at[cat.id];
        const r = c?.rect ?? { x: 0, y: 0, w: 0, h: 0 };
        const pw = r.w - gap, ph = r.h - gap;
        const fit = c ? fitFor(pw, ph, cat.short) : "none";
        const style = {
          left: `${(r.x / size.w) * 100}%`, top: `${(r.y / (size.h || 1)) * 100}%`,
          width: `${(r.w / size.w) * 100}%`, height: `${(r.h / (size.h || 1)) * 100}%`,
          "--i": c ? c.rank : 0,
        };
        const share = c ? Math.round((c.total / (total || 1)) * 100) : 0;
        return (
          <Tag key={cat.id} className={`tl-tile tl-cat-${cat.id}${selected === cat.id ? " is-selected" : ""}${c ? "" : " is-empty"}`}
            data-fit={fit} data-big={pw > 240 && ph > 200 ? "" : undefined} style={style}
            {...(interactive ? {
              type: "button", tabIndex: c ? 0 : -1, disabled: !c, "aria-hidden": c ? undefined : true,   // an empty tile is only kept for the morph
              // the name starts with what the tile shows (its short name and whole-dollar amount); a
              // shortened tile adds the full name in parentheses, which axe's name check ignores
              "aria-label": c ? `${!full(cat, pw) && cat.short !== cat.name ? `${cat.short} (${cat.name})` : cat.name}: ${money(c.total, { whole: true })}, ${share}% of spending` : undefined,
              "aria-pressed": selected === cat.id, onClick: () => c && onSelect?.(cat.id),
            } : {})}>
            <span className="tl-tile-face">
              {c && (!bare || !c.rank) && <TilePhoto slot={cat.id} w={Math.ceil(Math.max(pw, ph * 1.5) / 100) * 100} first={!c.rank} />}
              {!bare && <>
                <Icon name={cat.icon} size={18} className="tl-tile-icon" />
                {" "}<span className="tl-tile-name">{full(cat, pw) ? cat.name : cat.short}</span>
                {" "}<span className="tl-tile-amount">{c ? money(c.total, { whole: true }) : ""}</span>
                {" "}<span className="tl-tile-share">{share}%</span>
              </>}
            </span>
          </Tag>
        );
      })}
    </div>
  );
}
