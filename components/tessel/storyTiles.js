import * as THREE from "three";

// The landing story's opening in real 3D (three.js, loaded on demand by Opening3D.js): a long
// stack of paper receipts on plaster; one by one they lift off, turn over in the air and land as
// glazed tiles, like the ones in the brand film (scripts/tessel/brand_film.py). World units are CSS pixels on the
// plaster (z = 0), so the story's own layout maps straight in. Two instanced meshes, tiles and
// paper, shaped in their vertex shaders, so a tile can be any size without stretching its corners.

const TOOTH = 2.2;                            // the saw-toothed edge a till cuts, px
export const DEPTH = 20;                      // a tile's thickness
const FOV = 26;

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
  attribute vec4 prof; attribute vec4 iSize, iR, iE, iTone; attribute vec2 iHome;
  varying vec4 vTone; varying vec2 vHome; varying float vUp;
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
    vTone = iTone; vHome = iHome + xy; vUp = p.z / max(d, .001) + .5;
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
    p = vec3(x * iP.x, iP.y * .5 - v, a * lie(q, x) + iQ.y * (x * x * 4. - .33));
    float dy = a * (lie(q + 2., x) - lie(q - 2., x)) / 4., dx = (a * 20. * x + iQ.y * 8. * x) / iP.x;
    n = normalize(vec3(-dx, -dy, 1.));
    vPaper = vec4(x + .5, v, iP.y, iP.x); vS = vec2(iP.z, iQ.z); vFill = iQ.w;
  }`;
const PAPER_CUT = /* glsl */`
  void cut() { float saw = abs(fract(vPaper.x * vPaper.w / 6.) - .5) * 2. * ${TOOTH}; if (vPaper.y < saw || vPaper.y > vPaper.z - saw) discard; }`;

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
  const K = 5, rings = [[1, -0.5, 0, 0, 0, -1], [0, -0.5, 0.6, 0, 1, 0], [0, 0, 0, 0, 1, 0]];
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

export function createScene(canvas, { tiles: nTiles, slips: nSlips, sheet, note, pitch }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 100, 6000);
  const U = { uNight: { value: 0 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uSun: { value: new THREE.Vector3(-0.5, 0.52, 0.7).normalize() }, uPitch: { value: pitch }, uMap: { value: null }, uShine: { value: 1 }, uDpr: { value: 1 } };

  const map = new THREE.CanvasTexture(sheet.canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.flipY = false;
  U.uMap.value = map;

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

  const tg = tileGeometry(), T = instanced(tg, nTiles, { iSize: 4, iR: 4, iE: 4, iTone: 4, iHome: 2 });
  const tiles = new THREE.InstancedMesh(tg, patch("tiles", new THREE.MeshStandardMaterial({ roughness: 0.42 }), U, {
    pars: TILE_VERT, shape: "tileShape",
    fragPars: "varying vec4 vTone; varying vec2 vHome; varying float vUp;", start: "if (vWp.z < -.05) discard;",   // sunk into the wall
    // colour glazed over white porcelain, meeting in a wavy line; the glaze pools a little
    color: `float line_ = .4 + (vn(vHome * .035) - .5) * .22;
      vec3 porcelain = vec3(.84, .86, .9);
      float pool = fbm(vHome * .008 + vTone.w);
      vec3 glaze_ = vTone.rgb * (.93 + .16 * pool);
      diffuseColor.rgb = mix(porcelain, glaze_, smoothstep(line_ - .03, line_ + .03, vUp));`,
    end: `vec2 w0 = vHome * .0072 + vTone.w; float f0 = vn(w0) + .22 * vn(w0 * 2.7);
      vec2 wave = vec2(vn(w0 + vec2(.05, 0.)) + .22 * vn((w0 + vec2(.05, 0.)) * 2.7) - f0, vn(w0 + vec2(0., .05)) + .22 * vn((w0 + vec2(0., .05)) * 2.7) - f0) * .9;
      vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix) + vec3(wave, 0.));
      vec3 vW = normalize(cameraPosition - vWp), rW = reflect(-vW, nW);
      float fr = .05 + .95 * pow(1. - max(dot(nW, vW), 0.), 5.);
      float glaz = smoothstep(line_ - .03, line_ + .03, vUp);
      float edgeLit = pow(max(dot(nW, normalize(uSun + vW)), 0.), 70.) * gobo(vWp);
      float body = .3 + .7 * smoothstep(0., .22, dot(glaze_, vec3(.2, .7, .1)));      // dark glaze would turn grey
      outgoingLight = mix(outgoingLight, outgoingLight - totalSpecular * (1. - body * uShine), glaz) + glaz * body * uShine * (mirrored(vWp, rW) * mix(vec3(.07, .08, .11), vec3(.032, .036, .055), uNight) * (1. + fr * 3.)
        + fr * mix(vec3(.34, .4, .52), vec3(.06, .07, .12), uNight) + edgeLit * mix(.4, .28, uNight));`,
  }), nTiles);
  tiles.customDepthMaterial = depth(U, TILE_VERT, "tileShape");

  // the phone: its body and its screen, two plain slabs (the screen's own light is its tone's w)
  const hg = tileGeometry(16), B = instanced(hg, 2, { iSize: 4, iR: 4, iE: 4, iTone: 4, iHome: 2 });
  const phone = new THREE.InstancedMesh(hg, patch("phone", new THREE.MeshStandardMaterial({ roughness: 0.38 }), U, {
    pars: TILE_VERT, shape: "tileShape", fragPars: "varying vec4 vTone; varying vec2 vHome; varying float vUp;",
    color: "diffuseColor.rgb = vTone.rgb;",
    end: `vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix)), vW = normalize(cameraPosition - vWp);
      float rim = pow(1. - max(dot(nW, vW), 0.), 3.) + pow(max(dot(nW, normalize(uSun + vW)), 0.), 60.) * .5;
      outgoingLight = vTone.w > 0. ? mix(outgoingLight - totalSpecular, vTone.rgb, vTone.w) : outgoingLight - totalSpecular * .6 + rim * mix(vec3(.3, .33, .42), vec3(.16, .19, .34), uNight);`,
  }), 2);
  phone.customDepthMaterial = depth(U, TILE_VERT, "tileShape");

  const pg = new THREE.PlaneGeometry(1, 1, 20, 16), P = instanced(pg, nSlips, { iP: 4, iQ: 4 });
  const paper = new THREE.InstancedMesh(pg, patch("paper", new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), U, {
    pars: PAPER_VERT, shape: "paperShape",
    fragPars: `varying vec4 vPaper; varying vec2 vS; varying float vFill; uniform sampler2D uMap;\n${PAPER_CUT}`, start: "cut();",
    color: `vec2 cell = vec2(mod(vS.x + .5, ${sheet.cols}.) - .5, floor((vS.x + .5) / ${sheet.cols}.));
      vec3 ink_ = texture2D(uMap, (cell + vec2(vPaper.x, vPaper.y / vPaper.z * vFill)) / vec2(${sheet.cols}., ${sheet.rows}.)).rgb;
      diffuseColor.rgb = (gl_FrontFacing ? ink_ : vec3(.9, .91, .93)) * vS.y;`,
    end: "outgoingLight += diffuseColor.rgb * mix(.2, .3, uNight);",
  }), nSlips);
  paper.customDepthMaterial = depth(U, PAPER_VERT, "paperShape", `varying vec4 vPaper;\n${PAPER_CUT}`, "cut();");
  for (const m of [tiles, paper, phone]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }

  let W = 1, H = 1;
  const D = () => (H / 2) / Math.tan((FOV * Math.PI) / 360);
  const OFF = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), F = new THREE.Matrix4(), S = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "ZXY"), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0);
  const NIGHT = new THREE.Color("#0B0D16"), DAY = new THREE.Color("#DCE1E9"), INK = [new THREE.Color("#010028"), new THREE.Color("#F2F4F8")];
  const BODY = [new THREE.Color("#0B0C1E"), new THREE.Color("#171A33")], SCREEN = [new THREE.Color("#EEF0F3"), new THREE.Color("#03040F")], tone = new THREE.Color();
  const put = (mesh, i, x, y, z, rx, ry, rz, on) => {      // x, y in the stage's pixels
    quat.setFromEuler(euler.set(rx, ry, rz));
    mesh.setMatrixAt(i, m4.compose(pos.set(x - W / 2, H / 2 - y, z), quat, on ? one : none));
  };

  const shape = (mesh, A, i, o) => {
    if (!o.on) { mesh.setMatrixAt(i, OFF); return; }
    put(mesh, i, o.x, o.y, o.z, o.rx || 0, o.ry || 0, o.rz || 0, true);
    A.iSize.setXYZW(i, o.w, o.h, o.d, o.bevel); A.iR.setXYZW(i, ...o.r); A.iE.setXYZW(i, ...o.e);
    A.iTone.setXYZW(i, o.tone.r, o.tone.g, o.tone.b, o.seed); A.iHome.setXY(i, o.home[0], -o.home[1]);
  };

  return {
    size(w, h) {
      W = w; H = h;
      const dpr = Math.min(devicePixelRatio, 2);
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.updateProjectionMatrix();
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
    // tilt: how far the camera leans back from straight above
    camera(tilt, turn) {
      const d = D();
      camera.position.set(d * Math.sin(turn) * Math.cos(tilt), -d * Math.sin(tilt), d * Math.cos(turn) * Math.cos(tilt));
      camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    },
    tile(i, o) { shape(tiles, T, i, o); },
    // k: its size (1 is 340 x 700); d: its thickness
    phone(on, { x, y, k, d } = {}) {
      phone.visible = on;
      if (!on) return;
      const n = U.uNight.value, base = { on, x, y, e: [1, 1, 1, 1], home: [0, 0] };
      shape(phone, B, 0, { ...base, z: d / 2, w: 340 * k, h: 700 * k, d, bevel: 5 * k, r: Array(4).fill(56 * k), tone: tone.copy(BODY[0]).lerp(BODY[1], n), seed: 0 });
      shape(phone, B, 1, { ...base, z: d + 0.2, w: 318 * k, h: 678 * k, d: 1.4, bevel: 0.3, r: Array(4).fill(45 * k), tone: tone.copy(SCREEN[0]).lerp(SCREEN[1], n), seed: 0.45 });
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
      const e = S.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(F).elements;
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
      [ground, title, tiles, paper, phone].forEach((m) => { m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); });
      map.dispose(); words.dispose(); sun.shadow.map?.dispose(); renderer.forceContextLoss(); renderer.dispose();
    },
  };
}
export const Color = THREE.Color;
