"use client";
import { useEffect, useRef } from "react";

// The web app's moving background (2026-12-24): light through thick glass, on the wall behind the cards.
// It lies over Ambient.js's canvas, which rests while this one shows (glass.css) and comes back if it can't run.
//
// It's worked out as light is, not painted. A sheet of thick, slowly changing glass hangs before the wall:
// every point of a fine grid is a ray that the glass bends (`bend`), so the grid lands on the wall folded and
// stretched. Where it's squeezed the light is bright, where it's stretched it's dim, and where it folds over
// itself there's a bright edge. Drawn twice, bent a little less for the warm light and more for the cool, so
// edges part into two colors as they do in thick glass. Large, long folds that lean one way: small ones in
// every direction look like water. The pointer is a slight lens.
//
// Folds are sharp by nature and the user wanted none of that, so the light is softened (SOFT). It's added up
// at half size (WebGL2, half floats), colored and blurred at a sixth, then held under `limit` at full size, so
// text on the bare page stays readable (as in Ambient.js), with a fine grain so the soft parts don't band.
// A computer with a mouse only, never under reduced motion; 30fps, and paused while the tab is hidden. Everyone
// else gets one moment of it as a picture (glass.css); retake those if the look changes (new-work/tessel-case/strands.mjs).

const SOFT = 80;       // the blur's sigma, px (less in a window under 1440 wide, or it would wash the strands out)
const WIDE = 1.6;      // how large the folds are; FOCUS below widens each strand without spreading them out
const PACE = 0.69;     // how fast they drift: half the first version's pace, allowing for their size
const FOCUS = 1.25, FPS = 30, COLS = 300, ROWS = 190;

const RAY = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uTime, uBend; uniform vec3 uPointer;     // px, px, and how much of a lens it is
out float vFold;
// each wave of the glass: which way it runs, how long it is (px at 1440 wide), how strongly it focuses, how fast it goes
const int N = 6;
const vec4 WAVES[N] = vec4[N](vec4(0.80, 520.0, 1.35, 0.10), vec4(0.55, 760.0, 1.10, -0.07), vec4(1.10, 1000.0, 0.80, 0.06), vec4(2.10, 1100.0, 0.60, 0.09), vec4(0.95, 330.0, 0.30, -0.09), vec4(0.70, 150.0, 0.13, 0.12));
// two ridges in the glass that never leave, so there's always a strand across the upper left and the lower right
// (the user's request): where each crosses, in parts of the window. They lean as the waves do, and only sway.
const vec2 RIDGES[2] = vec2[2](vec2(0.25, 0.17), vec2(0.83, 0.79));
vec2 bend(vec2 s) {
  float u = max(uSize.x, uSize.y * 1.4) / 1440.0 * ${WIDE.toFixed(2)}, calm = 1.0; vec2 d = vec2(0.0), held = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    float f = float(i), a = 0.8 + 0.06 * sin(uTime * 0.05 + f * 2.0); vec2 n = vec2(cos(a), sin(a)), from = s - RIDGES[i] * uSize; float along = dot(from, vec2(-n.y, n.x)) / u;
    float x = dot(from, n) / u + 26.0 * sin(along / 210.0 + uTime * 0.13 + f * 2.6) + 18.0 * sin(uTime * 0.083 + f * 1.7), near = exp(-x * x / (2.0 * 125.0 * 125.0));
    held -= n * x * u * 1.75 * near; calm *= 1.0 - 0.85 * exp(-x * x / (2.0 * 260.0 * 260.0));                 // light for 125px round gathers to it, and the waves lie down near it
  }
  for (int i = 0; i < N; i++) { vec4 w = WAVES[i]; float k = 6.28318 / (w.y * u); vec2 n = vec2(cos(w.x), sin(w.x)); d += n * cos(dot(s, n) * k + uTime * w.w + float(i) * 2.4) * w.z / k; }
  vec2 to = uPointer.xy - s; float r = 190.0 * u;
  return s + d * uBend * calm + held * uBend / ${FOCUS.toFixed(2)} + to * uPointer.z * exp(-dot(to, to) / (2.0 * r * r));
}
void main() {
  vec2 g = vec2(float(gl_VertexID / 2) / ${COLS}.0, (float(gl_InstanceID) + float(gl_VertexID % 2)) / ${ROWS}.0);
  vec2 s = (g * 1.36 - 0.18) * uSize, p = bend(s), a = bend(s + vec2(1.0, 0.0)) - p, b = bend(s + vec2(0.0, 1.0)) - p;
  vFold = a.x * b.y - a.y * b.x;                     // how much a small square of light grew on its way; nothing left at a fold
  gl_Position = vec4(p / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;
const LAND = `#version 300 es
precision highp float;
in float vFold; uniform vec3 uColor; out vec4 o;
void main() { o = vec4(uColor / max(abs(vFold), 0.13), 1.0); }`;

const FULL = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const COLOR = `#version 300 es
precision highp float;
uniform sampler2D uFrom; uniform vec2 uTo; uniform vec3 uBase, uBody, uPeak, uWarm, uCool; uniform float uStrength, uFringe, uRest; out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy / uTo, l = texture(uFrom, q).rg;                                // the warm light, and the cool
  vec2 t = log2(1.0 + l * smoothstep(uRest * 0.6, uRest * 2.4, l)) / 3.6;                 // stops, as an eye or a film sees them
  float beam = mix(0.45, 1.0, smoothstep(-0.2, 1.0, q.x * 0.6 + q.y * 0.6)), both = min(t.x, t.y);       // it comes in from the upper right
  float warm = smoothstep(0.1, 0.5, t.x - t.y) * uFringe * beam, cool = smoothstep(0.1, 0.5, t.y - t.x) * uFringe * beam;      // the two part only at an edge, and never mix: blue and copper make plum
  vec3 c = mix(uBase, mix(uBody, uPeak, smoothstep(0.3, 0.9, both)), min(1.0, both * uStrength * beam));
  o = vec4(mix(mix(c, uWarm, min(1.0, warm)), uCool, min(1.0, cool)), 1.0);
}`;
const SOFTEN = `#version 300 es
precision highp float;
uniform sampler2D uFrom; uniform vec2 uTo, uStep; uniform float uSoft; out vec4 o;         // uSoft: the blur's sigma, in this texture's pixels
void main() {
  vec3 c = vec3(0.0); float sum = 0.0, reach = ceil(uSoft * 2.6);
  for (float i = -reach; i <= reach; i++) { float k = exp(-i * i / (2.0 * uSoft * uSoft)); c += texture(uFrom, (gl_FragCoord.xy + uStep * i) / uTo).rgb * k; sum += k; }
  o = vec4(c / sum, 1.0);
}`;
const WALL = `#version 300 es
precision highp float;
uniform sampler2D uFrom; uniform vec2 uTo; uniform float uDark, uLimit; out vec4 o;
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = texture(uFrom, gl_FragCoord.xy / uTo).rgb;
  if (uDark > 0.5) c /= pow(1.0 + pow(lum(c) / uLimit, 4.0), 0.25);
  else c = mix(c, vec3(1.0), max(uLimit - lum(c), 0.0) / max(1.0 - lum(c), 0.01));
  o = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 128.0, 1.0);
}`;

const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const LOOK = {
  dark: { base: "#010206", body: "#1A40F5", peak: "#2C5BFF", warm: "#2450FF", cool: "#1F4CFF", strength: 1.6, fringe: 0.45, rest: 0.75, limit: 0.06 },
  light: { base: "#D0DCEB", body: "#FFFFFF", peak: "#FFFFFF", warm: "#F3D3AE", cool: "#A9C8FA", strength: 2.2, fringe: 0.6, rest: 0.6, limit: 0.645 },
};

function start(host) {
  const root = host.closest(".tl"), canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return () => {};
  const program = (v, f) => {
    const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error("WallLight:", ...gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)); return p;
  };
  const rays = program(RAY, LAND), color = program(FULL, COLOR), soften = program(FULL, SOFTEN), wall = program(FULL, WALL), found = new Map(), at = (p, n) => { const k = found.get(p) || found.set(p, {}).get(p); return (k[n] ??= gl.getUniformLocation(p, n)); }; gl.bindVertexArray(gl.createVertexArray());
  const layers = [2, 6, 6].map((shrink) => ({ shrink, tex: gl.createTexture(), into: gl.createFramebuffer(), w: 1, h: 1 }));       // the light at half size; its color, and that softened, at a sixth
  gl.blendFunc(gl.ONE, gl.ONE);
  let w = 0, h = 0, clock = 95, px = innerWidth * 0.7, py = innerHeight * 0.3, tx = px, ty = py, lens = 0, tLens = 0, raf = 0, last = 0;
  const size = () => {
    w = innerWidth; h = innerHeight; canvas.width = w; canvas.height = h;
    for (const l of layers) {
      l.w = Math.ceil(w / l.shrink); l.h = Math.ceil(h / l.shrink); gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, l.w, l.h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.into); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, l.tex, 0);
    }
  };
  const pass = (prog, from, to, set) => {
    const W = to ? to.w : w, H = to ? to.h : h; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.into : null); gl.viewport(0, 0, W, H); gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform2f(at(prog, "uTo"), W, H); set(prog); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const draw = () => {
    const dark = root.dataset.tlMode === "dark", look = LOOK[dark ? "dark" : "light"];
    const [light, a, b] = layers, U = (n) => "u" + n[0].toUpperCase() + n.slice(1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.into); gl.viewport(0, 0, light.w, light.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.useProgram(rays);
    gl.uniform2f(at(rays, "uSize"), w, h); gl.uniform1f(at(rays, "uTime"), clock); gl.uniform3f(at(rays, "uPointer"), px, py, lens);
    for (const [color, bend] of [[[1, 0, 0], 0.965 * FOCUS], [[0, 1, 0], 1.035 * FOCUS]]) { gl.uniform3fv(at(rays, "uColor"), color); gl.uniform1f(at(rays, "uBend"), bend); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2, ROWS); }
    gl.disable(gl.BLEND);
    pass(color, light, a, (p) => { for (const n of ["base", "body", "peak", "warm", "cool"]) gl.uniform3fv(at(p, U(n)), lin(look[n])); for (const n of ["strength", "fringe", "rest"]) gl.uniform1f(at(p, U(n)), look[n]); });
    for (const [from, to, x, y] of [[a, b, 1, 0], [b, a, 0, 1]]) pass(soften, from, to, (p) => { gl.uniform2f(at(p, "uStep"), x, y); gl.uniform1f(at(p, "uSoft"), SOFT / a.shrink * Math.min(1, Math.max(w, h * 1.4) / 1440)); });
    pass(wall, a, null, (p) => { gl.uniform1f(at(p, "uDark"), dark ? 1 : 0); gl.uniform1f(at(p, "uLimit"), look.limit); });
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop); if (document.hidden || now - last < 1000 / FPS - 2) return;
    const dt = Math.min((now - last) / 1000, 0.1), e = Math.min(1, dt * 2.2); last = now; clock += dt * PACE;
    px += (tx - px) * e; py += (ty - py) * e; lens += (tLens - lens) * e * 0.6; draw();
  };
  const move = (e) => { if (!tLens) { px = e.clientX; py = e.clientY; } tx = e.clientX; ty = e.clientY; tLens = 0.3; }, out = () => { tLens = 0; };
  size(); draw(); host.append(canvas); raf = requestAnimationFrame(loop);
  addEventListener("resize", size); addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", out);
  canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(raf); canvas.remove(); });       // Ambient.js takes over
  return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); canvas.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}

export default function WallLight() {
  const ref = useRef(null);
  useEffect(() => {
    const fits = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 961px) and (prefers-reduced-motion: no-preference)");
    let stop; const set = () => { stop?.(); stop = fits.matches ? start(ref.current) : undefined; };
    set(); fits.addEventListener("change", set);
    return () => { fits.removeEventListener("change", set); stop?.(); };
  }, []);
  return <div className="tl-walllight" ref={ref} aria-hidden="true" />;
}
