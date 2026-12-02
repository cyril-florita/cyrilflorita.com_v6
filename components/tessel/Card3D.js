"use client";

import { useEffect, useRef, useState } from "react";
import softwareGL from "@/components/softwareGL";
import { TesselCard } from "./CardFace";
import { ACCOUNT } from "./data";

// The Tessel card in 3D (three.js, loaded on demand): a card-sized slab with a blue core
// (it shows at the edges), a numberless front — deep green with the mosaic tiles tone on tone,
// one blue tile, the T mark, the chip and contactless — and a back with the sample number,
// name and expiry. Faces are canvas textures drawn with the page's own font, with a
// roughness/metalness map so the chip and the blue tile catch the light as metal while the
// rest stays soft-touch matte under a clear coat.
// Motion: a slow float while on screen, a tilt toward the pointer (springy), a flip to the back
// (`flipped`, or a click when `clickToFlip`), a frost layer that fades over both faces
// (`frozen`), and `arrive`: the card spins in from the distance and settles (the sign-up
// finale). It renders only while it's on screen and the tab is visible, and stops the float
// under reduced motion (tilt and flip still follow, without the spring's overshoot).
// Fallback: the CSS card (CardFace.js) while three.js loads, and for good without WebGL or on
// software GL (components/softwareGL.js — seconds a frame there).

const W = 8.56, H = 5.4, R = 0.36, DEPTH = 0.06;          // a card, in cm
const TEX_W = 1712, TEX_H = 1080;                          // 200 px per cm
const INK_A = "#0D1466", INK_B = "#010028", ACCENT = "#183EEB", PAPER = "#F2F4F8";

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function canvas(w = TEX_W, h = TEX_H) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function inkGround(g) {
  const grad = g.createLinearGradient(0, 0, TEX_W, TEX_H);
  grad.addColorStop(0, INK_A); grad.addColorStop(1, INK_B);
  g.fillStyle = grad; g.fillRect(0, 0, TEX_W, TEX_H);
  for (let i = 0; i < 9000; i++) {                          // a fine grain, so the matte reads as material
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
    g.fillRect(Math.random() * TEX_W, Math.random() * TEX_H, 2, 2);
  }
}
function mark(g, x, y, s, a = ACCENT, b = PAPER) {          // the logo mark's four tiles (ui.js LogoMark)
  const u = s / 24;
  [[1, 1, 9, 7, b], [12, 1, 11, 7, b], [1, 10, 13, 13, a], [16, 10, 7, 13, b]].forEach(([tx, ty, w, h, col]) => {
    g.fillStyle = col; roundRect(g, x + tx * u, y + ty * u, w * u, h * u, 2.5 * u); g.fill();
  });
}
// the front's mosaic: [x, y, w, h, colour]
const TILES = [[760, 16, 520, 600, "#0F1B7A"], [1296, 16, 400, 380, ACCENT], [1296, 412, 400, 652, "#132291"], [760, 632, 250, 432, "#0B1460"], [1026, 632, 254, 432, "#101C78"]];

function drawFront(font) {
  const c = canvas(), g = c.getContext("2d");
  inkGround(g);
  TILES.forEach(([x, y, w, h, col]) => { g.fillStyle = col; roundRect(g, x, y, w, h, 40); g.fill(); });
  mark(g, 96, 92, 76);
  g.fillStyle = PAPER; g.font = `600 74px ${font}`; g.textBaseline = "alphabetic";
  g.fillText("tessel", 196, 156);
  // the chip
  const chip = g.createLinearGradient(96, 420, 266, 560);
  chip.addColorStop(0, "#EEF1F5"); chip.addColorStop(0.5, "#9AA3B2"); chip.addColorStop(1, "#D9DEE6");
  g.fillStyle = chip; roundRect(g, 96, 420, 176, 136, 24); g.fill();
  g.strokeStyle = "rgba(40,46,70,0.5)"; g.lineWidth = 4;
  [[96, 466, 272, 466], [96, 510, 272, 510], [184, 420, 184, 466], [184, 510, 184, 556], [150, 466, 150, 510], [218, 466, 218, 510]]
    .forEach(([a, b, c2, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); });
  // contactless
  g.strokeStyle = "rgba(242,244,248,0.85)"; g.lineWidth = 9; g.lineCap = "round";
  [26, 50, 74].forEach((r) => { g.beginPath(); g.arc(318, 488, r, -0.85, 0.85); g.stroke(); });
  g.fillStyle = "rgba(242,244,248,0.78)"; g.font = `600 36px ${font}`;
  g.fillText("D E B I T", 96, 990);
  return c;
}
function drawBack(font) {
  const c = canvas(), g = c.getContext("2d");
  inkGround(g);
  g.fillStyle = "#00001A"; g.fillRect(0, 96, TEX_W, 170);                  // the stripe
  g.fillStyle = PAPER; g.font = `500 70px ${font}`; g.textBaseline = "alphabetic";
  g.fillText(ACCOUNT.card.number, 96, 560);
  g.font = `500 40px ${font}`; g.fillStyle = "rgba(242,244,248,0.9)";
  g.fillText(ACCOUNT.holder.toUpperCase(), 96, 680);
  g.fillStyle = "rgba(242,244,248,0.6)"; g.font = `500 30px ${font}`;
  g.fillText("VALID THRU", 96, 770); g.fillText("CVC", 420, 770);
  g.fillStyle = PAPER; g.font = `500 44px ${font}`;
  g.fillText(ACCOUNT.card.expires, 96, 826); g.fillText("•••", 420, 826);
  g.fillStyle = "rgba(242,244,248,0.55)"; g.font = `400 28px ${font}`;
  g.fillText("Sample card for the Tessel preview. Not a real card; no money moves.", 96, 990);
  mark(g, TEX_W - 96 - 64, 920, 64);
  return c;
}
// roughness (G) and metalness (B): soft-touch matte everywhere, metal on the chip and the blue tile
function drawORM(withTiles) {
  const c = canvas(856, 540), g = c.getContext("2d");
  g.fillStyle = "rgb(0,165,0)"; g.fillRect(0, 0, 856, 540);   // matte: a glossier base read as grey haze
  if (withTiles) {
    g.fillStyle = "rgb(0,70,150)"; roundRect(g, 648, 8, 200, 190, 20); g.fill();
    g.fillStyle = "rgb(0,55,255)"; roundRect(g, 48, 210, 88, 68, 12); g.fill();
  }
  return c;
}
function drawFrost(font) {
  const c = canvas(), g = c.getContext("2d");
  g.fillStyle = "rgba(219,223,226,0.7)"; g.fillRect(0, 0, TEX_W, TEX_H);
  for (let i = 0; i < 2600; i++) {                          // ice crystals
    g.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.5})`;
    const s = 2 + Math.random() * 7; g.fillRect(Math.random() * TEX_W, Math.random() * TEX_H, s, s);
  }
  g.strokeStyle = "#010028"; g.lineWidth = 14; g.lineCap = "round";
  const cx = TEX_W / 2, cy = TEX_H / 2 - 70;
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.moveTo(cx - Math.cos(a) * 110, cy - Math.sin(a) * 110); g.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); g.stroke(); }
  g.fillStyle = "#010028"; g.font = `600 96px ${font}`; g.textAlign = "center"; g.fillText("Frozen", cx, cy + 230);
  return c;
}

export default function Card3D({ frozen = false, flipped = false, clickToFlip = false, arrive = false, follow = "self", className = "", label = "The Tessel debit card (sample)" }) {
  const wrap = useRef(null);
  const api = useRef(null);
  const [on, setOn] = useState(false);
  const [selfFlip, setSelfFlip] = useState(false);
  const flip = flipped || selfFlip;
  const latest = useRef({ frozen, flip });

  useEffect(() => { latest.current = { frozen, flip }; api.current?.set(latest.current); }, [frozen, flip]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || softwareGL()) return;
    let disposed = false, cleanup = () => {};
    (async () => {
      let THREE, RoomEnvironment;
      try {
        THREE = await import("three");
        ({ RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js"));
        await document.fonts.ready;
      } catch { return; }
      if (disposed) return;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }); }
      catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;   // ACES greyed the ink
      const cv = renderer.domElement; cv.className = "tl-card3d-canvas"; cv.setAttribute("aria-hidden", "true");
      el.appendChild(cv);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture; scene.environmentIntensity = 0.5;
      const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(-4, 6, 8); scene.add(key);
      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

      const font = getComputedStyle(el).fontFamily || "sans-serif";
      const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
      const data = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
      const front = tex(drawFront(font)), back = tex(drawBack(font)), frostT = tex(drawFrost(font));
      const ormF = data(drawORM(true)), ormB = data(drawORM(false));

      const shape = new THREE.Shape();
      shape.moveTo(-W / 2 + R, -H / 2); shape.lineTo(W / 2 - R, -H / 2); shape.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R);
      shape.lineTo(W / 2, H / 2 - R); shape.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2);
      shape.lineTo(-W / 2 + R, H / 2); shape.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R);
      shape.lineTo(-W / 2, -H / 2 + R); shape.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
      const body = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 24 });
      body.translate(0, 0, -DEPTH / 2);
      const faceGeo = new THREE.ShapeGeometry(shape, 24);
      const uv = faceGeo.attributes.uv, pos = faceGeo.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, (pos.getY(i) + H / 2) / H);

      const coreMat = new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.35, metalness: 0.3 });
      const face = (map, orm) => new THREE.MeshPhysicalMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, clearcoat: 0.45, clearcoatRoughness: 0.3 });
      const frontMat = face(front, ormF), backMat = face(back, ormB);
      const frostMat = new THREE.MeshPhysicalMaterial({ map: frostT, roughness: 0.6, transparent: true, opacity: 0, depthWrite: false });

      const card = new THREE.Group();
      card.add(new THREE.Mesh(body, coreMat));
      const z = DEPTH / 2 + 0.0095;
      const f = new THREE.Mesh(faceGeo, frontMat); f.position.z = z; card.add(f);
      const b = new THREE.Mesh(faceGeo, backMat); b.position.z = -z; b.rotation.y = Math.PI; card.add(b);
      const ff = new THREE.Mesh(faceGeo, frostMat); ff.position.z = z + 0.002; card.add(ff);
      const fb = new THREE.Mesh(faceGeo, frostMat); fb.position.z = -z - 0.002; fb.rotation.y = Math.PI; card.add(fb);
      const pivot = new THREE.Group(); pivot.add(card); scene.add(pivot);

      // motion state
      const st = { rx: 0, ry: 0, vx: 0, vy: 0, tx: 0, ty: 0, flip: 0, frost: 0, frozen: false, flipT: 0, t0: performance.now(), arrive: arrive && !reduce };
      api.current = { set: ({ frozen: fz, flip: fl }) => { st.frozen = fz; st.flipT = fl ? Math.PI : 0; wake(); } };

      const size = () => {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        const v = THREE.MathUtils.degToRad(camera.fov), hv = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
        camera.position.set(0, 0, Math.max((W / 2 / 0.86) / Math.tan(hv / 2), (H / 2 / 0.74) / Math.tan(v / 2)));
        camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
        wake();
      };

      let raf = 0, visible = true, last = performance.now(), shown = false;
      const frame = (now) => {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const t = (now - st.t0) / 1000;
        // a slightly springy follow of the pointer tilt plus the flip (per-frame constants at 60fps)
        const f60 = dt * 60, k = 0.07 * f60, damp = Math.pow(0.74, f60);
        const gx = st.ty * 0.32, gy = st.tx * 0.48 + st.flipT;
        if (reduce) { st.rx = gx; st.ry = gy; st.vx = st.vy = 0; }
        else {
          st.vx = st.vx * damp + (gx - st.rx) * k; st.vy = st.vy * damp + (gy - st.ry) * k;
          st.rx += st.vx * f60; st.ry += st.vy * f60;
        }
        st.frost += ((st.frozen ? 1 : 0) - st.frost) * (reduce ? 1 : Math.min(1, dt * 5));
        frostMat.opacity = st.frost;
        const float = reduce ? 0 : 1;
        pivot.rotation.set(st.rx + Math.sin(t * 0.6) * 0.05 * float - 0.12, st.ry + Math.sin(t * 0.45) * 0.09 * float + 0.18, Math.sin(t * 0.5) * 0.015 * float - 0.04);
        pivot.position.y = Math.sin(t * 0.8) * 0.06 * float;
        if (st.arrive) {                                          // spin in from the distance, then settle
          const p = Math.min(1, t / 1.9), e = 1 - Math.pow(1 - p, 4);
          pivot.position.z = -14 * (1 - e); pivot.rotation.y += (1 - e) * Math.PI * 3; pivot.rotation.x += (1 - e) * 0.6;
          if (p >= 1) st.arrive = false;
        }
        renderer.render(scene, camera);
        if (!shown) { shown = true; setOn(true); }
        const settling = Math.abs(st.vx) + Math.abs(st.vy) > 1e-4 || Math.abs(st.frost - (st.frozen ? 1 : 0)) > 0.002 || st.arrive;
        if (visible && !document.hidden && (!reduce || settling)) raf = requestAnimationFrame(frame);
      };
      const wake = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } };

      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        if (follow === "window") {
          st.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
          st.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
        } else {
          st.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
          st.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        }
        wake();
      };
      const onLeave = () => { st.tx = 0; st.ty = 0; wake(); };
      const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
      const target = follow === "window" ? window : el;
      if (fine) { target.addEventListener("pointermove", onMove, { passive: true }); if (follow !== "window") el.addEventListener("pointerleave", onLeave); }
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); });
      io.observe(el);
      const onVis = () => { if (!document.hidden) wake(); };
      document.addEventListener("visibilitychange", onVis);
      const ro = new ResizeObserver(size); ro.observe(el);
      size();
      api.current.set(latest.current);

      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        target.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", onLeave);
        [body, faceGeo].forEach((x) => x.dispose());
        [front, back, frostT, ormF, ormB].forEach((x) => x.dispose());
        [coreMat, frontMat, backMat, frostMat].forEach((x) => x.dispose());
        envRT.dispose(); pmrem.dispose();
        renderer.forceContextLoss(); renderer.dispose(); cv.remove();
        api.current = null;
      };
    })();
    return () => { disposed = true; cleanup(); };
    // the scene is built once; frozen/flip reach it through api.set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrap} className={`tl-card3d${on ? " is-3d" : ""} ${className}`} role="img" aria-label={label}
      onClick={clickToFlip ? () => setSelfFlip((v) => !v) : undefined}>
      <div className="tl-card3d-css"><TesselCard frozen={frozen} reveal={flip} /></div>
    </div>
  );
}
