"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { wipeThen } from "@/components/Preloader";
import { useRouter } from "next/navigation";
import { imageProps, SIZES_HINT } from "@/components/imageProps";
import VIDEO_SIZES from "@/components/data/videoSizes.json";
import CountUp from "@/components/CountUp";
import ContactBand from "@/components/ContactBand";
import TileMedia, { TILE_MEDIA } from "@/components/TileMedia";

// A tile hero's shape: its own `ratio` if it has one, else a video's real
// size, else the CSS default (5:3, 4:3 on phones; square tiles 1:1).
const tileRatio = (slug) => {
  const t = TILE_MEDIA[slug];
  if (t?.ratio) return t.ratio;
  const size = t?.kind === "video" && VIDEO_SIZES[t.src];
  return size ? `${size[0]} / ${size[1]}` : undefined;
};

// Building blocks for the editorial case-study layout (piloted on
// app/gty_v9/page.js). Styles live under "case study" in _components.scss;
// scroll reveals for these pieces are registered in REVEAL_SELECTORS
// (public/utility/index.js) and the title's letter type-in in
// TITLE_SELECTOR (layout/MotionEffects.js).

const VideoFigure = dynamic(() => import("@/components/VideoFigure"), {
  ssr: false,
  loading: () => <p>Loading video...</p>,
});

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hero: eyebrow (category + a short descriptor — deliberately no dates, so
// older work doesn't read as dated), oversized left-aligned title, summary,
// the facts row, then (optionally)
// a framed image in the content width — or a looping, muted video (`video`, with its poster
// from videoSizes.json) — that settles from a slight zoom as it scrolls up.
export const CaseHero = ({ category, detail, title, summary, result, facts, factCols, image, imageAlt, video, tile }) => {
  const imgRef = useRef(null);

  // The video plays only while it's on screen, and never under reduced
  // motion (the poster stays).
  useEffect(() => {
    const el = imgRef.current;
    if (!video || !el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {});
      else if (!el.paused) el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [video]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img || prefersReducedMotion()) return;

    let rafId = null;
    const update = () => {
      rafId = null;
      const rect = img.parentElement.getBoundingClientRect();
      // 0 when the image's top is at the bottom of the viewport, 1 once it
      // has risen to 15% from the top.
      const progress = Math.min(Math.max((window.innerHeight - rect.top) / (window.innerHeight * 0.85), 0), 1);
      img.style.scale = String(1.08 - 0.08 * progress);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <header className="container cyril-case-hero">
        <p className="cyril-upper cyril-case-eyebrow">
          <span className="cyril-accent">{category}</span>
          {detail && (
            <>
              <span className="cyril-case-eyebrow-sep" aria-hidden="true" />
              {detail}
            </>
          )}
        </p>
        <h1 className="cyril-up glitch cyril-case-title" data-text={title}>{title}</h1>
        <p className="cyril-case-summary">{summary}</p>
        {/* The headline outcome, up top: { value: "$150K+", label: "raised…" }.
            Only for results the page can back up further down. */}
        {result && (
          <p className="cyril-case-result">
            <strong className="cyril-case-result-value">{result.value}</strong>
            <span className="cyril-upper">{result.label}</span>
          </p>
        )}
        {facts && (
          <dl className="cyril-case-facts" style={{ "--fact-count": facts.length, ...(factCols && { "--fact-cols": factCols }) }}>
            {facts.map(({ label, value }) => (
              <div key={label} className="cyril-case-fact">
                <dt className="cyril-upper">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>
      {/* The visual: a framed card in the content width, with the My Work
          tiles' offset frame (.cyril-case-hero-media::after), so the page
          reads as the tile you clicked, opened up. */}
      {(tile || video || image) && (
      <div className="container">
      <div className={`cyril-case-hero-media${tile && TILE_MEDIA[tile]?.shape === "square" ? " is-square" : ""}`}>
      {tile ? (
        // A project's My Work thumbnail as the hero (e.g. the 3D phone),
        // from TILE_MEDIA — same media, larger.
        // The card takes a video tile's own shape (most are 16:9): in the 5:3
        // (4:3 on phones) box, the settled video stopped short of the card's
        // foot and the offset frame sat lower than on the right.
        <div className="cyril-case-bleed cyril-case-bleed-tile" style={tileRatio(tile) ? { aspectRatio: tileRatio(tile) } : undefined}>
          <TileMedia slug={tile} sizes="100vw" />
        </div>
      ) : video ? (
        <div className="cyril-case-bleed">
          <video
            ref={imgRef}
            src={video}
            poster={video.replace("/img/portfolio/", "/img/thumbs/portfolio/").replace(/\.mp4$/i, "-poster.webp")}
            width={VIDEO_SIZES[video]?.[0]}
            height={VIDEO_SIZES[video]?.[1]}
            preload="metadata"
            muted
            loop
            playsInline
            aria-label={imageAlt}
          />
        </div>
      ) : image && (
        <div className="cyril-case-bleed">
          {/* On screen at arrival — load it right away, first. */}
          <img ref={imgRef} {...imageProps(image, "(max-width: 1440px) 100vw, 1300px")} alt={imageAlt} fetchPriority="high" />
        </div>
      )}
      </div>
      </div>
      )}
    </>
  );
};

// A project's tile media inside the content column (instead of CaseHero's
// card) — used for the square GTY Social slideshow, after the Overview's
// text. Same framed card, at the summary's width.
export const CaseLead = ({ tile }) => (
  <div className={`cyril-case-hero-media cyril-case-lead${TILE_MEDIA[tile]?.shape === "square" ? " is-square" : ""}`}>
    <div className="cyril-case-bleed cyril-case-bleed-tile">
      <TileMedia slug={tile} sizes="(max-width: 992px) 100vw, 600px" />
    </div>
  </div>
);

// Two-column body: a sticky section index on the left (highlighting the
// section being read, click to jump) and the sections on the right. Pages
// with fewer than 3 sections get no index — the left column stays as an
// empty margin (apart from the back button) so text lines up the same on
// every project page.
//
// The left column is one sticky rail: the index with a "Back to My Work"
// button under it, so the way back stays in view while reading. Each page stores
// sessionStorage.returnToProject on mount, so the button only has to wipe
// back to the grid. Hidden below 1200px with the index; CaseNext's copy of
// the button covers tablet/mobile.
export const BackToAllWork = ({ onClick, className = "" }) => (
  <button type="button" onClick={onClick} className={`cyril-button cyril-type-2 cyril-back-all-work ${className}`}>
    <svg className="cyril-prev" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
    Back to My Work
  </button>
);

// An in-text link to another case study, going through the same preloader
// wipe as every other internal navigation (new tabs etc. still work).
export const CaseLink = ({ href, children, className = "cyril-accent" }) => {
  const router = useRouter();
  const go = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    wipeThen(() => router.push(href));
  };
  return <Link href={href} className={className} onClick={go}>{children}</Link>;
};

// `railAction` (optional): a { href, label } link shown in the rail above
// "Back to My Work" (e.g. a live prototype), opened in a new tab.
export const CaseLayout = ({ sections, children, railAction }) => {
  const router = useRouter();
  const [activeId, setActiveId] = useState(sections[0]?.id);

  useEffect(() => {
    const els = sections.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!els.length || !("IntersectionObserver" in window)) return;

    // A section is "current" while it crosses a thin band ~40% down the
    // viewport.
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveId(entry.target.id);
      });
    }, { rootMargin: "-40% 0px -59% 0px" });

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const jumpTo = (id) => (e) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <div className="container cyril-case-body">
      <aside className="cyril-case-rail">
      {sections.length >= 3 && (
      <nav className="cyril-case-toc" aria-label="Case study sections">
        <ol>
          {sections.map(({ id, label }, i) => (
            <li key={id} className={id === activeId ? "cyril-active" : ""}>
              <a href={`#${id}`} onClick={jumpTo(id)}>
                <span className="cyril-case-toc-num">{String(i + 1).padStart(2, "0")}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      )}
      {railAction && (
        <a className="cyril-button cyril-case-rail-back cyril-case-rail-action" href={railAction.href} target="_blank" rel="noopener noreferrer">
          {railAction.label}
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
        </a>
      )}
      <BackToAllWork onClick={() => wipeThen(() => router.push("/"))} className="cyril-case-rail-back" />
      </aside>
      <div className="cyril-case-main">{children}</div>
    </div>
  );
};

export const CaseSection = ({ id, number, title, children }) => (
  <section id={id} className="cyril-case-section">
    <div className="cyril-case-section-head">
      <span className="cyril-upper cyril-case-section-num">{String(number).padStart(2, "0")}</span>
      <h2 className="cyril-case-heading">{title}</h2>
    </div>
    <div className="cyril-case-content">{children}</div>
  </section>
);

// An image that opens in the lightbox (ImageView binds any <a href="/img…">).
// `ratio` crops very tall images to a framed preview from the top; the
// lightbox still shows the whole thing. `size`: "text" (prose width) or
// "full" (the whole content column, wider than the text), or "phone" (a
// phone-screen capture at realistic phone width, in a device frame — also
// works on CaseVideo).
// Figures show the WebP thumbnails (lazy-loaded) and link to the original,
// which the zoom viewer opens; the size hint comes from the enclosing grid.
const GridLayout = createContext(null);

// Browser-window frame (toolbar with window dots and an address bar showing
// `url`, if given) around a desktop screen — used by CaseVideo, and by
// CaseFigure with frame="browser".
const BrowserFrame = ({ url, children }) => (
  <div className="cyril-browser-frame">
    <div className="cyril-browser-bar" aria-hidden="true">
      <span className="cyril-browser-dots"><i /><i /><i /></span>
      <span className="cyril-browser-address">{url}</span>
    </div>
    {children}
  </div>
);

export const CaseFigure = ({ src, alt, caption, ratio, size = "full", frame, url }) => {
  const layout = useContext(GridLayout);
  const hint = SIZES_HINT[layout === "offset" ? "two" : layout || size];
  const image = (
    <a href={src} className="cyril-project-figure">
      <div className="cyril-cover" style={ratio ? { aspectRatio: ratio } : undefined}>
        <div className="cyril-case-shot">
          <img {...imageProps(src, hint)} alt={alt} loading="lazy" decoding="async" className={ratio ? "cyril-case-cropped" : undefined} />
        </div>
        <div className="cyril-hover-link">
          <i className="fa fa-search-plus" />
        </div>
      </div>
    </a>
  );
  return (
  <figure className={`cyril-case-figure cyril-case-figure-${size}`}>
    {frame === "browser" ? <BrowserFrame url={url}>{image}</BrowserFrame> : image}
    {caption && <figcaption className="cyril-upper">{caption}</figcaption>}
  </figure>
  );
};

// Desktop recordings sit in a browser-window frame (see BrowserFrame);
// size="phone" uses the phone frame instead, and frame={false} none (e.g. an
// animated logo).
export const CaseVideo = ({ src, caption, size = "full", url, frame = true }) => (
  <figure className={`cyril-case-figure cyril-case-figure-${size}`}>
    {size === "phone" || !frame ? (
      <VideoFigure url={src} marginTop="" marginBottom="" />
    ) : (
      <BrowserFrame url={url}>
        <VideoFigure url={src} marginTop="" marginBottom="" />
      </BrowserFrame>
    )}
    {caption && <figcaption className="cyril-upper">{caption}</figcaption>}
  </figure>
);

// Figures side by side. layout "two" = level pair; "three" = gallery rows
// (for sets of graphics); "offset" = two where the second sits lower, for a
// staggered editorial rhythm.
export const CaseGrid = ({ layout = "two", children }) => (
  <GridLayout.Provider value={layout}>
    <div className={`cyril-case-grid cyril-case-grid-${layout}`}>{children}</div>
  </GridLayout.Provider>
);

export const CaseStats = ({ items }) => (
  <dl className="cyril-case-stats" style={{ "--stat-count": items.length }}>
    {items.map(({ value, label }) => (
      <div key={label} className="cyril-case-stat">
        {/* --chars lets long values ("$150K+") shrink to fit their column. */}
        <dt className="cyril-case-stat-value" style={{ "--chars": String(value).length }}><CountUp value={value} /></dt>
        <dd className="cyril-upper">{label}</dd>
      </div>
    ))}
  </dl>
);

// Closing reflection: what the project taught, and what would come next.
// `learned` / `next` are arrays of strings (or nodes).
export const CaseLearnings = ({ learned = [], next = [], reflection = null }) => (
  <div className="cyril-case-learnings">
    {learned.length > 0 && (
      <div>
        <h3 className="cyril-upper">What I learned</h3>
        <ul className="cyril-case-list">
          {learned.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      </div>
    )}
    {next.length > 0 && (
      <div>
        <h3 className="cyril-upper">What&apos;s next</h3>
        <ul className="cyril-case-list">
          {next.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      </div>
    )}
    {reflection && (
      <div>
        <h3 className="cyril-upper">Reflection</h3>
        {reflection}
      </div>
    )}
  </div>
);

export const CaseQuote = ({ children, cite }) => (
  <blockquote className="cyril-case-quote">
    <p>{children}</p>
    {cite && <cite className="cyril-upper">{cite}</cite>}
  </blockquote>
);

// Closing band: "Back to My Work" link back to the grid plus a large "Next project" link whose image
// fades in on hover (always shown on touch/smaller screens).
// "Next project" band. Its preview is the linked project's own My Work
// thumbnail (video, slideshow or image — TileMedia), shaped like its tile.
export const CaseNext = ({ href, title, category, onBack }) => {
  const slug = `/${href.replace(/^\/|\/$/g, "")}`;
  const media = TILE_MEDIA[slug];
  const router = useRouter();
  const goNext = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab etc.
    e.preventDefault();
    wipeThen(() => router.push(href));
  };
  return (
  <>
  <div className="container cyril-case-end">
    <BackToAllWork onClick={onBack} className="cyril-case-back" />
    <Link href={href} className="cyril-case-next" onClick={goNext}>
      <span className="cyril-case-next-text">
        <span className="cyril-upper cyril-case-next-eyebrow">Next project</span>
        <span className="cyril-up cyril-case-next-title">
          {title}
          <svg className="cyril-case-next-arrow" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
        </span>
        <span className="cyril-upper cyril-accent cyril-case-next-category">{category}</span>
      </span>
      {media && (
        <span
          className={`cyril-case-next-image cyril-case-next-image-${media.shape}`}
          style={media.ratio ? { aspectRatio: media.ratio } : undefined}
          aria-hidden="true"
        >
          <span className="cyril-case-next-media">
            <TileMedia slug={slug} sizes={SIZES_HINT.half} />
          </span>
        </span>
      )}
    </Link>
  </div>
  {/* "Let's work together" closes every case study, as on / and /about-me. */}
  <ContactBand />
  </>
  );
};
