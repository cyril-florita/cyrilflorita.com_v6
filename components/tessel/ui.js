// Tessel's server-safe pieces: the logo, icons and small labels.

// The mark: four tiles that fit together (a tiny mosaic, like the insights): the largest, a blue
// square at the bottom left, and three in ink making the T — two across the top, one down the right.
export function LogoMark({ size = 24 }) {
  return (
    <svg className="tl-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect className="tl-mark-b" x="1" y="1" width="9" height="7" rx="2.5" />
      <rect className="tl-mark-b" x="12" y="1" width="11" height="7" rx="2.5" />
      <rect className="tl-mark-a" x="1" y="10" width="13" height="13" rx="2.5" />
      <rect className="tl-mark-b" x="16" y="10" width="7" height="13" rx="2.5" />
    </svg>
  );
}

// The lockup: the mark and "tessel".
export function Logo({ size = 24 }) {
  return (
    <span className="tl-logo">
      <LogoMark size={size} />
      <span className="tl-logo-word">tessel</span>
    </span>
  );
}

const PATHS = {
  home: "M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",
  basket: "M5 9h14l-1.4 10.1a1 1 0 0 1-1 .9H7.4a1 1 0 0 1-1-.9zM9 9l3-5 3 5",
  cup: "M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2M11 3v2",
  car: "M3 16.5V13a1.5 1.5 0 0 1 1.2-1.5L6.5 11l2.3-3.6A1.5 1.5 0 0 1 10 6.7h4.2a1.5 1.5 0 0 1 1.1.5L18.5 11l1.8.6A1.5 1.5 0 0 1 21 13v3.5h-2M14.5 16.5h-5M5 16.5H3M7.2 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.8 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6.5 11h12",
  bag: "M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
  repeat: "M4 12a7 7 0 0 1 12-5l2 2M20 12a7 7 0 0 1-12 5l-2-2M18 4v5h-5M6 20v-5h5",
  pump: "M4.5 20V5.5A1.5 1.5 0 0 1 6 4h6.5A1.5 1.5 0 0 1 14 5.5V20M3 20h12.5M7 7h4.5v3.5H7zM14 12.5h1.3a1.7 1.7 0 0 1 1.7 1.7v2.3a1.75 1.75 0 0 0 3.5 0V9l-3-3",
  dumbbell: "M5.5 7h2a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-2zM18.5 7h-2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2zM8.5 12h7M3 9.5v5M21 9.5v5",
  plane: "M10.5 13.5 3 11l1.5-1.5 8 .5 4-4.5a2 2 0 0 1 3 3l-4.5 4 .5 8L14 22l-2.5-7.5-3.5 3V20l-1.5 1-1-3.5L2 16.5 3 15h2.5z",
  income: "M12 19V5M6 11l6-6 6 6",
  grid: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  insights: "M4 4h9v9H4zM15 4h5v9h-5zM4 15h6v5H4zM12 15h8v5h-8z",
  plus: "M12 5v14M5 12h14",
  send: "M4 12h14M13 6l6 6-6 6",
  snow: "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9 4.5l3 2 3-2M9 19.5l3-2 3 2",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  chevL: "M15 5l-7 7 7 7",
  chevR: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6 6 18",
  arrow: "M5 12h14M13 6l6 6-6 6",
  shield: "M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6z M9 12l2 2 4-4",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0",
  goal: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zM12 12h.01",
  sun: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  id: "M3 6h18v12H3zM7 10h4M7 14h6M15 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM13.5 15h3",
  face: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 10h.01M15 10h.01M9 15c1.7 1.3 4.3 1.3 6 0",
  check: "M5 12.5l4.5 4.5L19 7.5",
  phone: "M5.5 4h3.2l1.8 4.6-2.3 1.4a11 11 0 0 0 5.8 5.8l1.4-2.3 4.6 1.8v3.2a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 4 5.6 1.5 1.5 0 0 1 5.5 4z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
  budget: "M4 18a8 8 0 1 1 16 0M12 18l3.5-5M4 18h16",
  bank: "M3 9.5 12 4l9 5.5M5.5 10.5v7M10 10.5v7M14 10.5v7M18.5 10.5v7M3 20h18",
  tag: "M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9zM8 8h.01",
  up: "M7 17 17 7M9 7h8v8",
  top: "M12 19V5M6 11l6-6 6 6",
  minus: "M5 12h14",
};

export function Icon({ name, size = 20, className = "" }) {
  return (
    <svg className={`tl-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name] || PATHS.grid} />
    </svg>
  );
}

