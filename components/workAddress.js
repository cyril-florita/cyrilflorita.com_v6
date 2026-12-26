// My Work's addresses on "/", like About Me's section addresses
// (public/utility/onepage.js): /#my-work is the section as it opens, on Case
// Studies, and the other two filters have their own. The hero is plain "/".
const ADDRESSES = {
  "case-studies": "my-work",
  "fil-uix": "web-app",
  "fil-branding-marketing-illustration": "marketing-branding",
};

// The filter the current address names (undefined: none, e.g. #zoom-<id>).
export const filterInAddress = () => {
  const name = window.location.hash.slice(1).toLowerCase();
  return Object.keys(ADDRESSES).find((key) => ADDRESSES[key] === name);
};

// The address for what's on the screen, read off the page: "" while the hero
// is (or on a page without one), then the pressed filter's, once the hero has
// gone past a line 40% down. undefined: the filters aren't there yet (the grid
// mounts a moment after the page).
export const workAddress = () => {
  const hero = document.getElementById("intro");
  if (!hero || hero.getBoundingClientRect().bottom >= window.innerHeight * 0.4) return "";
  const filter = document.querySelector(".cyril-filter-links [aria-pressed='true']")?.dataset.filter;
  return filter && `#${ADDRESSES[filter]}`;
};

// Puts it in the address bar. Replaced, not added, so Back still leaves the
// page in one step. An open image has its own address (#zoom-<id>) until
// ZoomViewer closes it.
export const updateWorkAddress = () => {
  if (!document.getElementById("intro") || window.location.hash.startsWith("#zoom-")) return;
  const address = workAddress();
  if (address === undefined || address === window.location.hash) return;
  window.history.replaceState(null, "", window.location.pathname + window.location.search + address);
};
