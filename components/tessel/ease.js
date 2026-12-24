// The story's arithmetic, shared by its flat and 3D versions and the pure parts the tests check
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ramp = (p, a, b) => clamp((p - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * t;
export const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const smooth = (t) => t * t * (3 - 2 * t);          // a gentler inOut
export const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
