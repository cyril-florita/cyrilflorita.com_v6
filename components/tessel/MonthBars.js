import { money } from "./data";

// The four months side by side, for one category or for everything: a bar each, its height
// against the largest, the month on screen in blue. `onPick(k)` makes them buttons that switch
// the page to that month (k counts back from this one).

export default function MonthBars({ months, k, value, onPick, label }) {
  const bars = months.map((m, i) => ({ m, i, v: value(m) })).reverse();
  const top = Math.max(1, ...bars.map((b) => b.v));
  return (
    <ul className="tl-bars" aria-label={label}>
      {bars.map(({ m, i, v }) => {
        const inner = (
          <>
            <span className="tl-bars-v">{money(v, { whole: true })}</span>
            <span className="tl-bars-box" aria-hidden="true"><span style={{ "--h": `${(v / top) * 100}%` }} /></span>
            <span className="tl-bars-m">{m.short}{m.current ? " so far" : ""}</span>
          </>
        );
        return (
          <li key={m.key} className={i === k ? "is-on" : ""}>
            {onPick ? <button type="button" aria-pressed={i === k} onClick={() => onPick(i)}>{inner}</button> : <div>{inner}</div>}
          </li>
        );
      })}
    </ul>
  );
}
