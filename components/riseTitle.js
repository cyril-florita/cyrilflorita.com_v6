import { onPreloaderHidden } from "./Preloader";

// How headings arrive (2026-12-25): each line slides up from behind an unseen edge, then its offset shadow
// slides out from behind it. Once per heading, never on a return visit to an About Me section.
// The heading's own text never moves or changes: it's only made see-through while a copy, drawn line by line
// over it, does the moving (.cyril-rise-* in _components.scss). The copy is generated content (data-line), so
// nothing reads the text twice, and Chrome doesn't count it as a late largest paint.

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";          // the hero's own entrance curve
const RISE_MS = 1100, LINE_STEP_MS = 100, SHADOW_AT_MS = 520, SHADOW_MS = 700;
const playing = new WeakMap();                         // heading → cancel

// Off where motion is unwelcome, or where the system picks the text colors and wouldn't let one be see-through
const still = () => matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches;

export function hideTitle(el) {
  if (still()) return;
  playing.get(el)?.();
  el.classList.add("cyril-rise-title", "is-waiting");
}

// The text as it's broken into lines on the screen, whatever broke it
function linesOf(el) {
  const node = el.firstChild, range = document.createRange(), lines = [];
  let top = null;
  node.data.split("").forEach((char, i) => {
    range.setStart(node, i); range.setEnd(node, i + 1);
    const box = char.trim() && range.getClientRects()[0];
    if (box && (top === null || box.top - top > box.height / 3)) { lines.push(""); top = box.top; }
    if (lines.length) lines[lines.length - 1] += char;
  });
  return lines.map((l) => l.trim());
}

export function riseTitle(el) {
  if (still()) return;
  playing.get(el)?.();
  el.classList.add("cyril-rise-title");
  el.classList.remove("is-waiting", "is-rising");
  const shadow = getComputedStyle(el).textShadow, flat = shadow.replace(/-?[\d.]+px -?[\d.]+px/, "0px 0px");
  const copy = document.createElement("span"), anims = [];
  copy.className = "cyril-rise-copy";
  copy.setAttribute("aria-hidden", "true");
  linesOf(el).forEach((text, i) => {
    const line = copy.appendChild(document.createElement("span")).appendChild(document.createElement("span"));
    line.dataset.line = text;
    const delay = i * LINE_STEP_MS;
    anims.push(
      line.animate({ transform: ["translateY(calc(100% + 0.2em + 6px))", "none"] }, { duration: RISE_MS, delay, easing: EASE, fill: "both" }),
      line.animate({ textShadow: [flat, shadow] }, { duration: SHADOW_MS, delay: delay + SHADOW_AT_MS, easing: EASE, fill: "both" }),
    );
  });
  el.classList.add("is-rising");
  el.append(copy);

  const end = () => {
    if (playing.get(el) !== end) return;
    playing.delete(el);
    anims.forEach((a) => a.cancel());
    copy.remove();
    el.classList.remove("is-rising");
  };
  playing.set(el, end);
  Promise.all(anims.map((a) => a.finished)).then(end, () => {});
}

// Every heading but the hero's (playHeroIntro in app/(site)/page.js times that one): plays as it scrolls into
// view or, on desktop About Me, when its section first opens, in step with the pieces around it.
export function riseTitles(titles) {
  if (still()) return () => {};
  const timers = new Set(), waiting = new Set(titles);
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const play = (el, ms) => { if (waiting.delete(el)) later(() => riseTitle(el), ms); };
  const wide = matchMedia("(min-width: 1201px)");
  const sectionOf = (el) => el.closest(".cyril-onepage .cyril-section");

  const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting || (wide.matches && sectionOf(target))) return;
    seen.unobserve(target);
    play(target, 150);
  }), { rootMargin: "0px 0px -12% 0px" });
  const openSections = () => wide.matches && waiting.forEach((el) => {
    if (sectionOf(el)?.classList.contains("cyril-active")) play(el, parseFloat(getComputedStyle(el).getPropertyValue("--stagger-delay")) || 0);
  });
  const sections = new MutationObserver(openSections);
  // A tablet turned on its side: the ones still waiting go by the other rule from here on
  const turned = () => { openSections(); waiting.forEach((el) => { seen.unobserve(el); seen.observe(el); }); };

  titles.forEach(hideTitle);
  const unsubscribe = onPreloaderHidden(() => {
    titles.forEach((el) => {
      const section = sectionOf(el);
      if (section) sections.observe(section, { attributes: true, attributeFilter: ["class"] });
      seen.observe(el);
    });
    wide.addEventListener("change", turned);
    // onepage.js opens the first section, and sets the delays, in its own callback: look once it has run
    requestAnimationFrame(openSections);
  });

  return () => {
    unsubscribe();
    wide.removeEventListener("change", turned);
    seen.disconnect();
    sections.disconnect();
    timers.forEach(clearTimeout);
    titles.forEach((el) => playing.get(el)?.());
  };
}
