"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Tessel's moving background (after Viteo's AmbientShader, in Tessel's own terms): soft pools of
// electric-blue light drift slowly behind the page and seen through a mosaic — the screen is cut
// into tiles (large squares, some split in two or four, like the squarified mosaic) and each tile
// takes the light at its centre, so the glow reads as light behind a tiled wall. Where there's no
// light the tiles vanish into the page colour. One pool leans toward the pointer.
//
// Behind the web app and the connect flow, whose tiles are glass (glass.css), the wall gives way to
// smooth light: larger, brighter pools and a copper one at the right edge, so there's something for
// the glass to pick up. It's smooth on purpose: the glass then needs no backdrop blur per tile.
//
// Plain WebGL (no three.js: a full-screen triangle and one fragment shader, a few KB). Desktop
// with a mouse only, never under reduced motion; drawn at half resolution, ~30fps, paused while
// the tab is hidden. `.tl.has-ambient` (set after the first frame) clears the page background so
// the canvas, fixed at z-index -1, shows through; without it the static hero glow stays.
//
// Contrast: in dark mode the light may lift a pixel only to CEIL (linear luminance), so ink-2
// (#A9AFC8) on the brightest spot is still ≥4.5:1; in light mode it may darken the page only down to
// FLOOR, so ink-2 (#4A4D6A) stays ≥5:1. Both are applied last, whatever the strengths.

const FPS = 30;
const RES = 0.5;     // drawing-buffer scale against CSS pixels
const CEIL = 0.05;   // dark mode: brightest linear luminance (ink-2 ≥ 4.8:1 on it)
const FLOOR = 0.62;  // light mode: darkest linear luminance (ink-2 ≥ 5:1, ink ≥ 13:1)

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uSize;      // viewport, CSS px
uniform float uScale;    // drawing-buffer px per CSS px
uniform float uTime;
uniform vec2 uPointer;   // CSS px
uniform vec3 uBase, uA, uB, uC, uD;  // linear colours: page, main light, bright light, cool light, warm light (glass only)
uniform float uStrength, uDark, uLimit, uGlass;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pool(vec2 p, vec2 c, float r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// The light behind the glass: blue from the top right and the lower left, a fainter blue behind the
// middle, a little at the pointer, and copper at the right edge. Most of the page stays its own
// colour. The blue steps aside near the copper: mixed, they turn plum.
vec3 glassLight(vec2 p) {
  float t = uTime;
  vec2 W = uSize;
  float m = max(W.x, W.y);
  vec3 l = vec3(0.0);
  l += uA * pool(p, W * vec2(0.88 + 0.05 * sin(t * 0.061), -0.06 + 0.05 * cos(t * 0.053)), m * 0.22);
  l += uC * pool(p, W * vec2(0.06 + 0.06 * cos(t * 0.047), 1.0 + 0.05 * sin(t * 0.061)), m * 0.22) * 0.75;
  l += uB * pool(p, W * vec2(0.44 + 0.14 * sin(t * 0.034 + 1.7), 0.50 + 0.14 * sin(t * 0.043 + 0.4)), m * 0.17) * 0.24;
  l += uA * pool(p, uPointer, m * 0.11) * 0.3;
  vec2 warm = W * vec2(1.05 + 0.02 * sin(t * 0.043), 0.84 + 0.05 * sin(t * 0.051 + 0.8));
  l *= 1.0 - 0.96 * pool(p, warm, m * 0.42);
  return l + uD * pool(p, warm, m * 0.2);
}

// The light at a point (CSS px): four drifting pools, one following the pointer. rgb = colour × intensity.
vec3 light(vec2 p) {
  float t = uTime;
  vec2 W = uSize;
  float m = max(W.x, W.y);
  vec3 l = vec3(0.0);
  l += uA * pool(p, W * vec2(0.74 + 0.10 * sin(t * 0.071), 0.22 + 0.12 * cos(t * 0.053)), m * 0.3);
  l += uC * pool(p, W * vec2(0.18 + 0.12 * cos(t * 0.047), 0.70 + 0.14 * sin(t * 0.061)), m * 0.24) * 0.8;
  l += uB * pool(p, W * vec2(0.46 + 0.22 * sin(t * 0.034 + 1.7), 0.55 + 0.20 * sin(t * 0.043 + 0.4)), m * 0.18) * 0.6;
  vec2 lean = mix(W * vec2(0.62, 0.42), uPointer, 0.55);
  l += uA * pool(p, lean, m * 0.17) * 0.5;
  return l;
}

void main() {
  if (uGlass > 0.5) {
    vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale;
    vec3 l = glassLight(p) * uStrength, c;
    if (uDark > 0.5) {
      c = uBase + l;
      float L = lum(c);
      c *= 1.0 / pow(1.0 + pow(L / uLimit, 3.0), 1.0 / 3.0);   // eases into the limit instead of flattening at it
    } else {
      float k = clamp(max(max(l.r, l.g), l.b), 0.0, 1.0);
      c = mix(uBase, uBase * l / max(k, 0.0001), k);
      float L = lum(c), B = lum(uBase);
      if (L < uLimit) c = mix(uBase, c, (B - uLimit) / max(B - L, 0.0001));
    }
    float grain = (hash(gl_FragCoord.xy) - 0.5) / 160.0;   // breaks up banding
    gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)) + grain, 1.0);
    return;
  }
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; // CSS px, y down
  // The mosaic: 176px squares, most split once or twice by a hash (never smaller than ~60px).
  float cs = 176.0, gap = 7.0, rad = 16.0;
  vec2 g = floor(p / cs), f = p - g * cs;
  vec2 lo = vec2(0.0), hi = vec2(cs);
  float h = hash(g);
  if (h > 0.28 && h < 0.52) { float s = cs * (0.38 + 0.24 * hash(g + 3.1)); if (f.x < s) hi.x = s; else lo.x = s; }
  else if (h >= 0.52 && h < 0.76) { float s = cs * (0.38 + 0.24 * hash(g + 7.3)); if (f.y < s) hi.y = s; else lo.y = s; }
  else if (h >= 0.76) {
    float sx = cs * (0.4 + 0.2 * hash(g + 1.9)), sy = cs * (0.4 + 0.2 * hash(g + 5.2));
    if (f.x < sx) hi.x = sx; else lo.x = sx;
    if (f.y < sy) hi.y = sy; else lo.y = sy;
  }
  vec2 centre = g * cs + (lo + hi) * 0.5;
  vec2 halfSize = (hi - lo) * 0.5 - gap * 0.5;
  vec2 q = abs(p - centre) - (halfSize - rad);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float tile = 1.0 - smoothstep(-0.8 / uScale, 0.8 / uScale, sd);

  // Each tile takes some of the light at its centre (so tiles read as flat panes), the rest from
  // the pixel (so the pools stay round), and its own slow shimmer; kept faint on purpose.
  float id = hash(centre);
  float shimmer = 0.93 + 0.07 * sin(uTime * 0.5 + id * 6.283);
  vec3 lc = mix(light(p), light(centre), 0.45) * (0.9 + 0.2 * id) * shimmer;
  lc *= mix(0.72, 1.0, tile) * uStrength; // the seams catch a little less light

  vec3 col;
  if (uDark > 0.5) {
    col = uBase + lc;
    float L = lum(col);
    if (L > uLimit) col *= uLimit / L;
  } else {
    // light mode: the light tints the page toward its colour instead of adding to it
    float k = clamp(max(max(lc.r, lc.g), lc.b), 0.0, 1.0);
    vec3 tint = lc / max(k, 0.0001);
    col = mix(uBase, uBase * tint, k);
    float L = lum(col), B = lum(uBase);
    if (L < uLimit) col = mix(uBase, col, (B - uLimit) / max(B - L, 0.0001));
  }
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

// hex → linear rgb
const lin = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
};

// Per mode: page, main light, bright light, cool light, strength. Dark mode's lights are the brand
// blues (held under CEIL); light mode's are the tints they lay over the grey page (held over FLOOR).
const LOOK = {
  dark: { base: "#000000", a: "#183EEB", b: "#3D61FF", c: "#1E6FB8", strength: 0.065 },
  light: { base: "#EEF0F3", a: "#8FA2F7", b: "#A9B8FA", c: "#9CC8E0", strength: 0.32 },
};
// `limit` is tighter than CEIL and FLOOR: the glass lifts the light further before text sits on it.
const GLASS = {
  dark: { base: "#010208", a: "#183EEB", b: "#2A50F5", c: "#1650C8", d: "#A8561F", strength: 0.42, limit: 0.036 },
  light: { base: "#EEF0F3", a: "#8DB0F8", b: "#B4CCF8", c: "#8FCBE6", d: "#EFC98A", strength: 0.62, limit: 0.68 },
};

export default function Ambient() {
  const ref = useRef(null);
  const glass = /^\/build\/tessel\/(app|start)(\/|$)/.test(usePathname() || "");

  useEffect(() => {
    const canvas = ref.current;
    const root = canvas?.closest(".tl");
    if (!canvas || !root) return;
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 961px)").matches;
    if (!ok || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return; // the static glow stays
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(["uSize", "uScale", "uTime", "uPointer", "uBase", "uA", "uB", "uC", "uD", "uStrength", "uDark", "uLimit", "uGlass"].map((n) => [n, gl.getUniformLocation(prog, n)]));

    const palette = () => {
      const dark = root.dataset.tlMode === "dark";
      const l = (glass ? GLASS : LOOK)[dark ? "dark" : "light"];
      gl.uniform3fv(U.uBase, lin(l.base));
      gl.uniform3fv(U.uA, lin(l.a));
      gl.uniform3fv(U.uB, lin(l.b));
      gl.uniform3fv(U.uC, lin(l.c));
      gl.uniform3fv(U.uD, lin(l.d || l.base));
      gl.uniform1f(U.uGlass, glass ? 1 : 0);
      gl.uniform1f(U.uStrength, l.strength);
      gl.uniform1f(U.uDark, dark ? 1 : 0);
      gl.uniform1f(U.uLimit, l.limit ?? (dark ? CEIL : FLOOR));
    };

    let w = 0, h = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * RES); canvas.height = Math.round(h * RES);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uSize, w, h);
      gl.uniform1f(U.uScale, canvas.width / w);
    };

    let tx = window.innerWidth * 0.62, ty = window.innerHeight * 0.42, px = tx, py = ty;
    const onMove = (e) => { tx = e.clientX; ty = e.clientY; };

    let frame = 0, last = 0, clock = 0, prev = performance.now();
    const draw = () => { gl.uniform1f(U.uTime, clock); gl.uniform2f(U.uPointer, px, py); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      if (document.hidden || now - last < 1000 / FPS - 2 || !canvas.checkVisibility()) return;   // hidden on the dark landing
      const dt = Math.min((now - prev) / 1000, 0.1);
      prev = now; last = now;
      clock += dt * 3;
      px += (tx - px) * Math.min(1, dt * 2.5);
      py += (ty - py) * Math.min(1, dt * 2.5);
      draw();
    };

    palette();
    resize();
    draw(); // the first frame before the page background steps aside
    root.classList.add("has-ambient");
    frame = requestAnimationFrame(loop);

    const mo = new MutationObserver(() => requestAnimationFrame(() => { palette(); draw(); }));
    mo.observe(root, { attributes: true, attributeFilter: ["data-tl-mode"] });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      root.classList.remove("has-ambient");
      gl.deleteBuffer(buf); gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [glass]);

  return <canvas ref={ref} className="tl-ambient" aria-hidden="true" />;
}
