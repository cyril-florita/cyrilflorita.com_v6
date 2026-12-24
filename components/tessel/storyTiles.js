import * as THREE from "three";
import { DEPTH } from "./storyFlight";

// The landing story's opening in real 3D (three.js, loaded on demand by Opening3D.js): a long
// stack of paper receipts on plaster; one by one they turn over in the air and land as
// slabs of tinted glass, each with a photo sealed in its middle. World units are CSS pixels on the
// plaster (z = 0), so the story's own layout maps straight in. Two instanced meshes, tiles and
// paper, shaped in their vertex shaders, so a tile can be any size without stretching its corners.

const TOOTH = 2.2;                            // the saw-toothed edge a till cuts, px
const FOV = 26;
// the phone's parts, and its buttons where a real one's are: which side, how far up from the middle, how long (at 340 x 700)
const KIND = { metal: 0, button: 1, glass: 2, screen: 3 };
const BUTTONS = [[1, 120, 94], [-1, 205, 34], [-1, 136, 56], [-1, 66, 56]];

// light shared by every surface: window light by day (the bars' shadows cross the scene as the
// month goes by), a lamp by night, and a window for the glaze to mirror
const LIGHT = /* glsl */`
  uniform float uNight, uT, uShine; uniform vec2 uRes; uniform vec3 uSun;
  varying vec3 vWp;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 7.) * .3 + vn(p * 4.3 + 19.) * .15; }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float gobo(vec3 w) {
    vec2 q = w.xy - w.z * uSun.xy / uSun.z;
    vec2 u = rot(.44) * q + vec2(uT * 260., 60.);
    float bars = min(smoothstep(12., 38., abs(mod(u.y, 760.) - 380.)), smoothstep(10., 34., abs(mod(u.x + 200., 1180.) - 590.)));
    float day = mix(.72, 1., bars);
    vec2 l = (q - vec2(-.16 + uT * .1, .16) * uRes) / (uRes.x * .5);
    float night = exp(-dot(l, l) * (.15 + 1.35 * uShine));
    return mix(day, night, uNight);
  }
  // what a mirror lying here would see overhead: a tall window by day, a soft lamp by night
  float mirrored(vec3 w, vec3 r) {
    vec2 q = w.xy + r.xy / max(r.z, .15) * 900.;
    vec2 u = rot(.5) * (q - vec2(-.1, .34) * uRes);
    vec2 a = abs(u) - vec2(430., 250.);
    float win = (1. - smoothstep(-50., 50., a.x)) * (1. - smoothstep(-40., 40., a.y));
    float lamp = exp(-dot(u, u) / 90000.);
    return mix(win, lamp, uNight);
  }`;

const TILE_VERT = /* glsl */`
  attribute vec4 prof; attribute vec4 iSize, iR, iE, iTone; attribute vec2 iHome; attribute vec3 iPhoto;
  varying vec4 vTone, vSlab; varying vec2 vHome; varying vec3 vAt, vPhoto;
  void tileShape(out vec3 p, out vec3 n) {
    vec2 dir = position.xy, half_ = iSize.xy * .5;
    float c = position.z, d = iSize.z, b = min(iSize.w, d * .5);
    vec2 sg = c < .5 ? vec2(1, 1) : c < 1.5 ? vec2(-1, 1) : c < 2.5 ? vec2(-1, -1) : vec2(1, -1);
    float r = c < .5 ? iR.x : c < 1.5 ? iR.y : c < 2.5 ? iR.z : iR.w;
    vec2 e = vec2(sg.x > 0. ? iE.y : iE.x, sg.y > 0. ? iE.w : iE.z);
    vec2 ins = min(vec2(prof.x * b + prof.w) * e, half_);
    vec2 xy = sg * (half_ - max(vec2(r), ins)) + dir * max(vec2(r) - ins, 0.);
    if (normal.z > .5) xy = vec2(0);
    p = vec3(xy, prof.y * d + prof.z * b);
    n = normalize(vec3(dir * normal.x * e, normal.y + 1e-3));
    vTone = iTone; vHome = iHome + xy; vAt = p; vSlab = vec4(half_, d, b); vPhoto = iPhoto;
  }`;
// The receipts overlap like shingles: each lies on the ones after it, so its foot, with the total,
// stays in view. At any spot an earlier receipt is one layer (LAYER px) higher than the next.
const LAYER = 3.2;
const PAPER_VERT = /* glsl */`
  attribute vec4 iP, iQ;                      // w, h, its cell in the picture, lift; lying (0-1), bend, its shade
  uniform float uPitch;
  varying vec4 vPaper; varying vec2 vS; varying float vFill;
  float lie(float q, float x) { return 5. + ${LAYER.toFixed(1)} * (190. - q) / uPitch + (5. + iP.w) * exp(-q / 24.) + x * x * 10.; }   // q: distance from its foot
  void paperShape(out vec3 p, out vec3 n) {
    float v = (.5 - position.y) * iP.y, x = position.x, q = iP.y - v, a = iQ.x;
    p = vec3(x * iP.x, iP.y * .5 - v, a * lie(q, x) + iQ.y * (x + .5) * (x + .5));
    float dy = a * (lie(q + 2., x) - lie(q - 2., x)) / 4., dx = (a * 20. * x + iQ.y * (2. * x + 1.)) / iP.x;
    n = normalize(vec3(-dx, -dy, 1.));
    vPaper = vec4(x + .5, v, iP.y, iP.x); vS = vec2(iP.z, iQ.z); vFill = iQ.w;
  }`;
const PAPER_CUT = /* glsl */`
  float cut() {                               // returns how far in from its edge
    float end_ = min(vPaper.y, vPaper.z - vPaper.y) - abs(fract(vPaper.x * vPaper.w / 6.) - .5) * 2. * ${TOOTH};
    if (end_ < 0.) discard;
    return min(end_, min(vPaper.x, 1. - vPaper.x) * vPaper.w);
  }`;

// three's own materials, with the shapes above and the shared light patched in
// (each needs its own cache key: three tells programs apart by the patch's source, the same here)
function patch(name, mat, U, { pars = "", shape = "", fragPars = "", start = "", color = "", normal = "", end = "" }) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWp;\n${pars}`)
      .replace("#include <beginnormal_vertex>", shape ? `vec3 shapeP, objectNormal; ${shape}(shapeP, objectNormal);` : "#include <beginnormal_vertex>")
      .replace("#include <begin_vertex>", shape ? "vec3 transformed = shapeP;" : "#include <begin_vertex>")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wp4 = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
        #endif
        vWp = (modelMatrix * wp4).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${LIGHT}\n${fragPars}`)
      .replace("void main() {", `void main() {\n${start}`)
      .replace("#include <map_fragment>", color)
      .replace("#include <normal_fragment_maps>", normal)
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gobo(vWp);"))
      .replace("#include <opaque_fragment>", `${end}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => name;
  return mat;
}
function depth(U, pars, shape, fragPars = "", start = "") {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${pars}`)
      .replace("#include <begin_vertex>", `vec3 transformed, unusedN; ${shape}(transformed, unusedN);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${fragPars}`).replace("void main() {", `void main() {\n${start}`);
  };
  m.customProgramCacheKey = () => `depth-${shape}`;
  return m;
}

// One tile: rings from its foot, up the side, over the rounded edge and onto a slightly crowned top
function tileGeometry(N = 7) {
  const K = 8, rings = [[1, -0.5, 0, 0, 0, -1], [0, -0.5, 0.6, 0, 1, 0], [0, 0, 0, 0, 1, 0]];
  for (let k = 0; k <= K; k++) { const a = (k / K) * (Math.PI / 2); rings.push([1 - Math.cos(a), 0.5, Math.sin(a) - 1, 0, Math.cos(a), Math.sin(a)]); }
  rings.push([1, 0.5, 0, 4, 0.02, 1], [1, 0.5, 0, 9, 0, 1]);
  const pos = [], nor = [], prof = [], idx = [], P = 4 * (N + 1);
  rings.forEach(([ib, zd, zb, ic, nr, nz]) => {
    for (let c = 0; c < 4; c++) for (let i = 0; i <= N; i++) {
      const a = (c + i / N) * (Math.PI / 2);
      pos.push(Math.cos(a), Math.sin(a), c); nor.push(nr, nz, 0); prof.push(ib, zd, zb, ic);
    }
  });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < P; i++) {
    const a = r * P + i, b = r * P + ((i + 1) % P);
    idx.push(a, b, b + P, a, b + P, a + P);
  }
  pos.push(0, 0, 0); nor.push(0, 1, 1); prof.push(1, 0.5, 0, 0);
  const mid = rings.length * P;
  for (let i = 0; i < P; i++) idx.push(mid - P + i, mid - P + ((i + 1) % P), mid);
  // the underside: never seen, but three draws shadows from the faces turned away from the light
  pos.push(0, 0, 0); nor.push(0, -1, 1); prof.push(1, -0.5, 0, 0);
  for (let i = 0; i < P; i++) idx.push((i + 1) % P, i, mid + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("prof", new THREE.Float32BufferAttribute(prof, 4));
  g.setIndex(idx);
  return g;
}
const instanced = (g, n, spec) => Object.fromEntries(Object.entries(spec).map(([name, size]) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
  a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a);
  return [name, a];
}));

export function createScene(canvas, { tiles: nTiles, slips: nSlips, sheet, note, pitch, photos, onPhotos }) {
  let renderer, gone = false;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 100, 6000);
  const U = { uNight: { value: 0 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uSun: { value: new THREE.Vector3(-0.5, 0.52, 0.7).normalize() }, uPitch: { value: pitch }, uMap: { value: null }, uShine: { value: 1 }, uPhotos: { value: null }, uPhotosIn: { value: 0 }, uDpr: { value: 1 } };

  const map = new THREE.CanvasTexture(sheet.canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.flipY = false;
  U.uMap.value = map;
  const prints = new THREE.TextureLoader().load(photos, () => { if (gone) return; renderer.initTexture(prints); U.uPhotosIn.value = 1; onPhotos(); });   // the tiles do without until it's in
  prints.flipY = false; prints.anisotropy = 8; U.uPhotos.value = prints;

  const sun = new THREE.DirectionalLight(0xffffff, 1), sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target, sky);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), patch("ground", new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true }), U, {
    fragPars: "uniform float uDpr;",
    color: `float pl = fbm(vWp.xy * .006); diffuseColor.rgb *= .965 + .07 * pl;
      diffuseColor.a = mix(smoothstep(0., 130., gl_FragCoord.y / uDpr), 1., uNight);`,
    normal: `vec2 q = vWp.xy * .011 + fbm(vWp.xy * .004) * 2.; float n0 = fbm(q), g0 = vn(vWp.xy * .35);
      vec2 dn = vec2(fbm(q + vec2(.06, 0)) - n0, fbm(q + vec2(0, .06)) - n0) * 1.5 + (vec2(g0, vn(vWp.xy * .35 + 31.)) - .5) * .035;
      normal = normalize(normal + (viewMatrix * vec4(dn, 0., 0.)).xyz);`,
  }));
  ground.receiveShadow = true;
  scene.add(ground);

  // the stack's title, lettered on the plaster: unlit, so it stays readable, but receipts pass over it
  const words = new THREE.CanvasTexture(note.canvas); words.anisotropy = 8;
  const title = new THREE.Mesh(new THREE.PlaneGeometry(note.w, note.h), new THREE.MeshBasicMaterial({ alphaMap: words, transparent: true, depthWrite: false }));
  title.renderOrder = 1; scene.add(title);

  const tg = tileGeometry(), T = instanced(tg, nTiles, { iSize: 4, iR: 4, iE: 4, iTone: 4, iHome: 2, iPhoto: 3 });
  const tiles = new THREE.InstancedMesh(tg, patch("tiles", new THREE.MeshStandardMaterial({ roughness: 0.3 }), U, {
    pars: TILE_VERT, shape: "tileShape",
    fragPars: `varying vec4 vTone, vSlab; varying vec2 vHome; varying vec3 vAt, vPhoto; uniform sampler2D uPhotos; uniform float uPhotosIn;
      vec3 toS(vec3 c) { return pow(max(c, 0.), vec3(1. / 2.2)); }
      vec3 toL(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
      float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
      // the sheet sealed in the glass: its category's color, with a photo on it in shades of that color
      vec3 sheet(vec2 at, vec3 tone) {
        float on = vPhoto.y * uPhotosIn, i = floor(vPhoto.x + .5);
        if (on <= 0.) return tone;
        vec4 cell = i < .5 ? vec4(0., 0., .2, 1.) : vec4(.2 + .2 * mod(i - 1., 4.), floor((i - 1.) / 4.) * ${(480 / 1080).toFixed(5)}, .2, ${(480 / 1080).toFixed(5)});
        float a = vSlab.x / vSlab.y, b = i < .5 ? 2. / 3. : 1.5;                           // cropped to fill its tile, and a little over
        vec2 uv = vec2(at.x, -at.y) / (2. * vSlab.xy + 24.) * (a > b ? vec2(1., b / a) : vec2(a / b, 1.)) + .5;
        if (i > 2.5 && i < 7.5) uv += a < b ? vec2(min(.16, .5 - .5 * a / b), 0.) : vec2(0., -min(.08, .5 - .5 * b / a));   // these stand up and to the right (AT in tile_photos.mjs)
        float ph = texture2D(uPhotos, cell.xy + clamp(uv, .004, .996) * cell.zw).r;
        vec3 s = toS(tone), lo = s * vec3(.34, .38, .52), hi = mix(s, vec3(.9, .95, 1.), .62);
        float dark = 1. - smoothstep(.1, .3, lum(s)), pale = smoothstep(.74, .9, lum(s));
        lo = mix(lo, s * .7, dark); hi = mix(hi, vec3(.3, .4, .86), dark);                 // navy lights up blue, not plum
        vec3 print_ = ph < .5 ? mix(lo, s, ph * 2.) : mix(s, hi, ph * 2. - 1.);
        print_ = mix(print_, mix(s * vec3(.42, .46, .56), min(s * 1.03, 1.), smoothstep(0., 1., ph)), pale);   // a pale tile is its own highlight
        float clear_ = mix(vPhoto.z < 1. ? .1 : .3, 1., smoothstep(.45, 1.15, length((at + vSlab.xy) / (vec2(230., 150.) * vPhoto.z))));   // quieter under the words
        return toL(mix(s, print_, .63 * on * clear_));
      }`, start: "if (vWp.z < -.05) discard;",   // sunk into the wall
    // looking down through clear glass onto the sheet, not far under the top; the rounded edge turns
    // from that into the side, which is one deep color, darker toward the foot
    color: `float down_ = .5 * vSlab.z - vAt.z, deep_ = min(20., .6 * vSlab.z), edge_ = smoothstep(.1, 1., down_ / vSlab.w), foot_ = clamp(down_ / vSlab.z, 0., 1.);
      vec3 gN = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)), gV = normalize(cameraPosition - vWp), in_ = refract(-gV, gN, 1. / 1.5);
      vec3 glaze_ = vTone.rgb * (.95 + .1 * fbm(vHome * .008 + vTone.w));
      vec3 seen = sheet(vAt.xy + in_.xy * max(deep_ - down_, 0.) / max(-in_.z, .25) * 1.2, glaze_);
      diffuseColor.rgb = mix(seen, glaze_ * mix(.82, .4, foot_), edge_);`,
    end: `vec2 w0 = vHome * .0045 + vTone.w; float f0 = vn(w0);
      vec2 wave = vec2(vn(w0 + vec2(.05, 0.)) - f0, vn(w0 + vec2(0., .05)) - f0) * .35;     // cast glass isn't quite flat
      vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix) + vec3(wave, 0.));
      vec3 vW = normalize(cameraPosition - vWp), rW = reflect(-vW, nW);
      float fr = .05 + .95 * pow(1. - max(dot(nW, vW), 0.), 5.), lit = gobo(vWp);
      float body = .3 + .7 * smoothstep(0., .22, dot(glaze_, vec3(.2, .7, .1)));      // dark glass would turn grey
      // the top mirrors the room; the side hardly does, or it would turn grey too
      outgoingLight += body * uShine * (1. - .9 * edge_) * (mirrored(vWp, rW) * mix(vec3(.08, .09, .12), vec3(.05, .056, .08), uNight) * (1. + fr * 3.)
        + fr * mix(vec3(.34, .4, .52), vec3(.08, .1, .17), uNight)) - totalSpecular * (1. - body * uShine * (1. - edge_));
      // light held in the glass, seen from the side, and one soft highlight along the rounding that faces the light
      // (it comes in before the rounding turns away from the light, or a dark groove runs between them)
      outgoingLight += glaze_ * mix(.05, mix(.27, .05, foot_), smoothstep(0., .55, down_ / vSlab.w)) * mix(.55, 1., lit);
      outgoingLight += toL(mix(toS(glaze_), vec3(1.), .5)) * lit * edge_ * pow(max(dot(nW, normalize(uSun + vW)), 0.), 14.) * mix(.55, .5, uNight);
      outgoingLight *= mix(1., mix(1.3, 1.02, smoothstep(.55, .85, dot(glaze_, vec3(.2, .7, .1)))), uNight);
      // white words need a deep tile to stay deep: under the lamp its top levels off (one with a photo is held by the photo)
      // and keeps its color, which the lamp would wash toward violet
      float top_ = dot(outgoingLight, vec3(.2126, .7152, .0722)), most_ = min(top_, .1 + .05 * (1. - exp(-max(top_ - .1, 0.) / .05))), held_ = most_ / max(top_, .001);
      vec3 deepTop_ = mix(outgoingLight * held_, glaze_ * most_ / max(dot(glaze_, vec3(.2126, .7152, .0722)), .001), .7 * (1. - smoothstep(.6, 1., held_)));
      outgoingLight = mix(outgoingLight, deepTop_, (1. - edge_) * (1. - vPhoto.y) * (1. - smoothstep(.2, .35, dot(glaze_, vec3(.2, .7, .1)))));`,
  }), nTiles);
  tiles.customDepthMaterial = depth(U, TILE_VERT, "tileShape");

  // the phone: a metal frame, black glass set in it, the display, and its buttons, plain slabs told apart by
  // KIND (vPhoto.x). At night the frame is satin aluminum, lit as in a product photo: soft boxes around it
  // by the way a surface faces, a bright line where the edge turns, and what a real one has cut into its sides
  const hg = tileGeometry(16), B = instanced(hg, 7, { iSize: 4, iR: 4, iE: 4, iTone: 4, iHome: 2, iPhoto: 3 });
  const phone = new THREE.InstancedMesh(hg, patch("phone", new THREE.MeshStandardMaterial({ roughness: 0.38 }), U, {
    pars: TILE_VERT, shape: "tileShape",
    fragPars: `varying vec4 vTone, vSlab; varying vec2 vHome; varying vec3 vAt, vPhoto;
      float soft(float a, float c, float w) { float q = abs(mod(a - c + 3.14159, 6.28318) - 3.14159); return 1. - smoothstep(w * .15, w, q); }
      float pill(vec2 p, vec2 h) { float r = min(h.x, h.y); vec2 q = abs(p) - h + r; return length(max(q, 0.)) - r; }     // distance to a rounded slot
      float ink(float d) { return 1. - smoothstep(-.6, .6, d); }
      vec3 metal(vec3 n, vec3 v, float kind) {
        vec2 at = vHome / vPhoto.z; float z = vAt.z / vPhoto.z, up = clamp(vWp.z / (52. * vPhoto.z), 0., 1.);
        float a = atan(n.y, n.x + 1e-4) + .42 * (n.x * at.y / 350. - n.y * at.x / 170.);                  // flat sides see a slice of the room, so they shade along their length
        float room = .1 + .95 * soft(a, 2.36, .95) + .9 * soft(a, .14, .4) + .5 * soft(a, -1.32, .5) + .4 * soft(a, -2.75, .5);
        vec3 steel = vec3(.285, .296, .322) * (1. + .06 * (vn(at * 1.6 + z * 1.3) - .5));
        vec3 m = steel * room * mix(.3, 1., smoothstep(0., .55, up));                             // darker toward the wall
        float turn_ = exp(-pow((n.z - .6) / .24, 2.)), face = smoothstep(.8, .98, n.z);
        m += steel * turn_ * (.5 + 1.7 * room);
        m = mix(m, steel * (.42 + .5 * soft(atan(at.y / 350., at.x / 170.), 2.2, 1.5)) + mirrored(vWp, reflect(-v, n)) * .12, face);
        if (kind > .5) return m;
        float side = step(.9, abs(n.x)), end_ = step(.9, abs(n.y));
        float seam = side * (1. - smoothstep(1.1, 2.1, abs(abs(at.y) - 262.))) + end_ * (1. - smoothstep(1.1, 2.1, abs(abs(at.x) - 92.)));
        m = mix(m, m * .42 + .008, seam);                                                          // antenna lines
        vec2 s = vec2(at.y, z);
        float gaps = n.x > 0. ? pill(s - vec2(120., 0.), vec2(48.5, 10.4)) : min(pill(s - vec2(205., 0.), vec2(18.5, 10.4)), min(pill(s - vec2(136., 0.), vec2(29.5, 10.4)), pill(s - vec2(66., 0.), vec2(29.5, 10.4))));
        m *= 1. - .85 * side * ink(gaps);
        if (n.x > 0.) { float cam = pill(s + vec2(104., 0.), vec2(31., 7.)); m = mix(m, m * .5, side * ink(cam)); m *= 1. - .7 * side * (1. - smoothstep(.4, 1.3, abs(cam))); }
        if (n.y < 0.) {                                                                           // the port, and holes for the speaker and microphones
          float port = pill(vec2(at.x, z), vec2(23., 8.)), hole = length(vec2(abs(abs(at.x) - 61.) < 26. ? mod(abs(at.x) - 35., 10.4) - 5.2 : 9., z)) - 3.;
          m *= 1. - .94 * end_ * max(ink(port), ink(hole)); m += steel * .8 * end_ * (1. - smoothstep(.3, 1.2, abs(port - 1.1)));
        }
        return m;
      }`,
    color: "diffuseColor.rgb = vTone.rgb;",
    end: `vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix)), vW = normalize(cameraPosition - vWp);
      float rim = pow(1. - max(dot(nW, vW), 0.), 3.) + pow(max(dot(nW, normalize(uSun + vW)), 0.), 60.) * .5, kind = floor(vPhoto.x + .5);
      rim *= mix(.22, 1., smoothstep(0., .5, nW.z));                      // by day its side stays dark, or it's lost in its shadow
      vec3 day_ = outgoingLight - totalSpecular * .6 + rim * vec3(.3, .33, .42), night_;
      vec3 sheen = vec3(.0021, .0023, .003) + vec3(.0036, .004, .0054) * smoothstep(40., 330., dot(vHome / vPhoto.z, vec2(.5, .87)));     // black glass, the room faint in its top corner
      if (kind == ${KIND.screen}.) {
        day_ = mix(outgoingLight - totalSpecular, vTone.rgb, vTone.w); night_ = sheen;
      } else if (kind == ${KIND.glass}.) { day_ = mix(outgoingLight - totalSpecular, vTone.rgb, .5); night_ = sheen + pow(1. - max(nW.z, 0.), 2.) * .03; }
      else night_ = metal(nW, vW, kind);
      outgoingLight = mix(day_, night_, uNight);`,
  }), 7);
  phone.customDepthMaterial = depth(U, TILE_VERT, "tileShape");

  const pg = new THREE.PlaneGeometry(1, 1, 20, 16), P = instanced(pg, nSlips, { iP: 4, iQ: 4 });
  const paper = new THREE.InstancedMesh(pg, patch("paper", new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), U, {
    pars: PAPER_VERT, shape: "paperShape",
    fragPars: `varying vec4 vPaper; varying vec2 vS; varying float vFill; uniform sampler2D uMap;\n${PAPER_CUT}`, start: "float in_ = cut();",
    color: `vec2 cell = vec2(mod(vS.x + .5, ${sheet.cols}.) - .5, floor((vS.x + .5) / ${sheet.cols}.));
      vec3 ink_ = texture2D(uMap, (cell + vec2(vPaper.x, vPaper.y / vPaper.z * vFill)) / vec2(${sheet.cols}., ${sheet.rows}.)).rgb;
      diffuseColor.rgb = (gl_FrontFacing ? ink_ : vec3(.9, .91, .93)) * vS.y;`,
    // by day, held short of white, so one tipped toward the window is brighter than one lying down, and
    // with an edge: white on white, a sheet in front would melt into the one behind
    end: "outgoingLight = (outgoingLight + diffuseColor.rgb * mix(.2, .3, uNight)) * mix(.8 * mix(.8, 1., smoothstep(0., 1.6, in_)), 1., uNight);",
  }), nSlips);
  paper.customDepthMaterial = depth(U, PAPER_VERT, "paperShape", `varying vec4 vPaper;\n${PAPER_CUT}`, "cut();");
  for (const m of [tiles, paper, phone]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }

  let W = 1, H = 1;
  const lens = new THREE.Matrix4();     // the stage's own projection, which lay() works in
  const D = () => (H / 2) / Math.tan((FOV * Math.PI) / 360);
  const OFF = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), F = new THREE.Matrix4(), S = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ"), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0);
  const NIGHT = new THREE.Color("#0B0D16"), DAY = new THREE.Color("#DCE1E9"), INK = [new THREE.Color("#010028"), new THREE.Color("#F2F4F8")];
  const BODY = [new THREE.Color("#0B0C1E"), new THREE.Color("#1D1F28")], SCREEN = [new THREE.Color("#EEF0F3"), new THREE.Color("#050609")], tone = new THREE.Color();
  const put = (mesh, i, x, y, z, rx, ry, rz, on) => {      // x, y in the stage's pixels
    quat.setFromEuler(euler.set(rx, ry, rz));
    mesh.setMatrixAt(i, m4.compose(pos.set(x - W / 2, H / 2 - y, z), quat, on ? one : none));
  };

  const shape = (mesh, A, i, o) => {
    if (!o.on) { mesh.setMatrixAt(i, OFF); return; }
    put(mesh, i, o.x, o.y, o.z, o.rx || 0, o.ry || 0, o.rz || 0, true);
    A.iSize.setXYZW(i, o.w, o.h, o.d, o.bevel); A.iR.setXYZW(i, ...o.r); A.iE.setXYZW(i, ...o.e);
    A.iTone.setXYZW(i, o.tone.r, o.tone.g, o.tone.b, o.seed); A.iHome.setXY(i, o.home[0], -o.home[1]);
    A.iPhoto?.setXYZ(i, o.photo ?? 0, o.photo >= 0 ? o.show ?? 0 : 0, o.words ?? 1);
  };

  return {
    // above: how far the canvas reaches past the stage's top, to run behind the clear top nav
    size(w, h, above = 0) {
      W = w; H = h;
      const dpr = Math.min(devicePixelRatio, 2);
      renderer.setPixelRatio(dpr); renderer.setSize(W, H + above, false);
      camera.aspect = W / H; camera.clearViewOffset(); lens.copy(camera.projectionMatrix);
      if (above) camera.setViewOffset(W, H, 0, -above, W, H + above);
      U.uRes.value.set(W, H); U.uDpr.value = dpr;
      ground.scale.set(W * 1.7, H * 2.2, 1);
      const c = sun.shadow.camera, r = Math.hypot(W, H) / 2 + 60;
      Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 100, far: 4200 }); c.updateProjectionMatrix();
      sun.position.copy(U.uSun.value).multiplyScalar(2200);
    },
    night(n) {
      U.uNight.value = n;
      sun.intensity = 2.75 + (2.9 - 2.75) * n; sky.intensity = 1.3 + (0.24 - 1.3) * n;
      sun.color.set("#FFFBF4").lerp(new THREE.Color("#DDE4FF"), n);
      sky.color.set("#E3EAF7").lerp(new THREE.Color("#5B6BB8"), n); sky.groundColor.copy(sky.color);
      ground.material.color.copy(DAY).lerp(NIGHT, n);
      title.material.color.copy(INK[0]).lerp(INK[1], n);
      sun.shadow.radius = 3 + 2 * n;
    },
    note(x, y, o) { title.position.set(x - W / 2, H / 2 - y, 1); title.material.opacity = o; title.visible = o > 0; },
    // tilt: how far the camera leans back from straight above. Returns where that puts it
    camera(tilt, turn) {
      const d = D() + DEPTH - 20;                              // back by most of a tile's thickness, so the tops keep to their places on narrow screens
      camera.position.set(d * Math.sin(turn) * Math.cos(tilt), -d * Math.sin(tilt), d * Math.cos(turn) * Math.cos(tilt));
      camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
      return camera.position;
    },
    // photo: its place on the sheet (photos.js); show: how much of it (0–1); words: the size of the label it keeps clear of
    tile(i, o) { shape(tiles, T, i, o); },
    // k: its size (1 is 340 x 700); d: its thickness
    phone(on, { x, y, k, d } = {}) {
      phone.visible = on;
      if (!on) return;
      const n = U.uNight.value, body = tone.copy(BODY[0]).lerp(BODY[1], n), all = (r) => [r * k, r * k, r * k, r * k];
      const part = (i, kind, w, h, r, o) => shape(phone, B, i, { on, x, y, w: w * k, h: h * k, r: all(r), e: [1, 1, 1, 1], home: [0, 0], tone: body, seed: 0, photo: kind, words: k, ...o });
      part(0, KIND.metal, 340, 700, 56, { z: d / 2, d, bevel: 6.5 * k });
      part(1, KIND.glass, 331, 691, 51.5, { z: d + 0.2, d: 1.2, bevel: 0.6 });
      BUTTONS.forEach(([side, up, long], j) => part(3 + j, KIND.button, 6, long, 2.9, { x: x + side * 170.7 * k, y: y - up * k, z: d / 2, d: 17 * k, bevel: 1.6 * k, home: [side * 170.7 * k, -up * k] }));
      part(2, KIND.screen, 318, 678, 45, { z: d + 0.5, d: 1.4, bevel: 0.3, tone: tone.copy(SCREEN[0]).lerp(SCREEN[1], n), seed: 0.45 });
    },
    slip(i, o) {
      put(paper, i, o.x, o.y, o.z, o.rx || 0, o.ry || 0, o.rz || 0, o.on);
      if (!o.on) return;
      P.iP.setXYZW(i, o.w, o.h, i, o.lift); P.iQ.setXYZW(i, o.lying, o.bend, o.shade, o.fill);
    },
    // lays a DOM layer flat on the scene at height z, so real text sits on the tiles
    lay(node, z) {
      F.set(1, 0, 0, -W / 2, 0, -1, 0, H / 2, 0, 0, 1, z, 0, 0, 0, 1);
      S.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1);
      const e = S.multiply(lens).multiply(camera.matrixWorldInverse).multiply(F).elements;
      e[2] = e[6] = e[14] = 0; e[10] = 1;
      const k = e[15];
      node.style.transform = `matrix3d(${Array.from(e, (v) => +(v / k).toFixed(9)).join(",")})`;
    },
    // shine: how much the glaze mirrors; less once the camera turns into the window's reflection,
    // when the lamp at night also opens out to reach the whole picture
    draw(t, shine = 1) {
      U.uT.value = t; U.uShine.value = shine;
      for (const a of [...Object.values(T), ...Object.values(P), ...Object.values(B), phone.instanceMatrix, tiles.instanceMatrix, paper.instanceMatrix]) a.needsUpdate = true;
      renderer.render(scene, camera);
    },
    ready: () => renderer.compileAsync(scene, camera),
    dispose() {
      gone = true;
      [ground, title, tiles, paper, phone].forEach((m) => { m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); });
      map.dispose(); words.dispose(); prints.dispose(); sun.shadow.map?.dispose(); renderer.forceContextLoss(); renderer.dispose();
    },
  };
}
export const Color = THREE.Color;
