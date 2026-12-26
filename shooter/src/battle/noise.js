/** Gradient noise 2D sembrado: misma semilla, mismo mapa. */
export function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const GX = [1, -1, 1, -1, 1.41, -1.41, 0, 0];
  const GY = [1, 1, -1, -1, 0, 0, 1.41, -1.41];
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const X = xi & 255, Y = yi & 255;
    const g = (h, dx, dy) => GX[h & 7] * dx + GY[h & 7] * dy;
    const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
    const l0 = g(aa, fx, fy) + u * (g(ba, fx - 1, fy) - g(aa, fx, fy));
    const l1 = g(ab, fx, fy - 1) + u * (g(bb, fx - 1, fy - 1) - g(ab, fx, fy - 1));
    return (l0 + v * (l1 - l0)) * 0.9;
  };
  const fbm = (x, y, oct = 4) => {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) {
      v += amp * n2(x * f + i * 17.3, y * f - i * 9.1);
      amp *= 0.5;
      f *= 2.03;
    }
    return v;
  };
  const ridge = (x, y, oct = 5) => {
    let v = 0, amp = 0.55, f = 1, w = 1;
    for (let i = 0; i < oct; i++) {
      let n = 1 - Math.abs(n2(x * f + i * 31.7, y * f + i * 11.9));
      n *= n * w;
      w = Math.min(1, Math.max(0, n * 1.7));
      v += n * amp;
      amp *= 0.5;
      f *= 2.1;
    }
    return v;
  };
  return { n2, fbm, ridge, rnd };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Diferencia angular con signo, en (-pi, pi]. */
export const angDiff = (a, b) => {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
/** Acercamiento exponencial independiente del frame rate. */
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
