/** Lee un modelo del shooter (../shooter/public/modelos/*.json) sin three: arreglos sueltos y esqueleto. */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerMod } from './mod.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const SHOOTER = path.resolve(AQUI, '../../../shooter');
export const MODELOS = path.join(SHOOTER, 'public/modelos');
const TIPOS = { uint16: Uint16Array, uint32: Uint32Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array, float32: Float32Array };

/* giros como [x, y, z, w] */
export const qPor = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qInv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qGira = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const qNorma = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };

/** `leer('APF_bestia')`, tal cual · `leer('APF_bestia@6.4')`, llevado a esos metros de largo · `leer('mod:EFE_mecanizada@6.6')`, uno del mod, con la misma forma (mod.mjs). */
export function leer(nombre) {
  if (nombre.startsWith('mod:')) return leerMod(nombre.slice(4), { qPor, qInv, qGira, qNorma }); const [solo, largo] = nombre.split('@'); if (largo) {
    const M = leer(solo); let a = 1e9, b = -1e9; for (let i = 2; i < M.P.length; i += 3) { a = Math.min(a, M.P[i]); b = Math.max(b, M.P[i]); } const k = +largo / (b - a), por = (t) => t.map((v) => v * k);
    for (let i = 0; i < M.P.length; i++) M.P[i] *= k; M.huesos = M.huesos.map((h) => ({ ...h, t: por(h.t) })); M.mundo = M.mundo.map((h) => ({ ...h, t: por(h.t) })); for (const c of Object.values(M.clips)) c.T = c.T?.map((v) => v * k); return M;
  }
  const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(path.join(MODELOS, nombre + '.json'))).gzip, 'base64'));
  if (b.readUInt32LE(0) !== 0x3132474d) throw new Error('modelo dañado: ' + nombre);
  const n = b.readUInt32LE(4), J = JSON.parse(b.subarray(8, 8 + n)), b0 = b.byteOffset + 8 + n;
  const B = (k) => { const m = J.bloques[k]; if (!m) return null; const T = TIPOS[m[2]]; return new T(b.buffer.slice(b0 + m[0], b0 + m[0] + m[1] * T.BYTES_PER_ELEMENT)); };
  const V = J.v, q = B('p'), nn = B('n'), uu = B('u'), P = new Float32Array(V * 3), N = new Float32Array(V * 3), U = new Float32Array(V * 2);
  for (let i = 0; i < V * 3; i++) { P[i] = J.lo[i % 3] + (q[i] / 65535) * J.esc[i % 3]; N[i] = nn[i] / 127; }
  for (let i = 0; i < V * 2; i++) U[i] = J.uv[i & 1] + (uu[i] / 65535) * J.uv[2 + (i & 1)];
  // hasta dos huesos por vértice: de más lejos no se nota, y el sombreador lee la mitad
  const j = B('j'), w = B('w'), H = new Uint8Array(V * 2), W = new Float32Array(V);         // W: peso del segundo
  for (let i = 0; i < V; i++) {
    if (J.rigido) { H[i * 2] = H[i * 2 + 1] = j[i]; continue; }
    const o = [0, 1, 2, 3].sort((a, c) => w[i * 4 + c] - w[i * 4 + a]), a = w[i * 4 + o[0]], c = w[i * 4 + o[1]];
    H[i * 2] = j[i * 4 + o[0]]; H[i * 2 + 1] = c ? j[i * 4 + o[1]] : H[i * 2]; W[i] = c / (a + c);
  }
  const idx = {}, mundo = [];
  J.huesos.forEach((h, i) => { idx[h.n] = i; let g = h.q, t = h.t; if (h.p >= 0) { const R = mundo[h.p]; t = qGira(R.q, t).map((v, k) => v + R.t[k]); g = qPor(R.q, g); } mundo[i] = { q: g, t }; });
  const clips = {};
  for (const k in J.clips) clips[k] = { ...J.clips[k], Q: B(k + '.q'), T: B(k + '.t') };
  return { ...J, V, P, N, U, H, W, I: J.lods.map((_, i) => Uint32Array.from(B('i' + i))), idx, mundo, clips };
}

/** Transformación de cada hueso (giro y corrimiento sobre los vértices en reposo) en el cuadro `f` de un clip; `quieto(nombre)` deja en reposo ese hueso. */
export function pose(M, clip, f, quieto = () => false) {
  const L = M.huesos.map((h) => ({ q: h.q, t: h.t })), c = clip && M.clips[clip];
  if (c) {
    c.q.forEach((h, i) => { if (!quieto(M.huesos[h].n)) { const o = (f * c.q.length + i) * 4; L[h] = { ...L[h], q: qNorma([...c.Q.subarray(o, o + 4)]) }; } });
    c.t.forEach((h, i) => { if (!quieto(M.huesos[h].n)) { const o = (f * c.t.length + i) * 3; L[h] = { ...L[h], t: [...c.T.subarray(o, o + 3)] }; } });
  }
  const W = [];
  return M.huesos.map((h, i) => {
    const l = L[i], R = h.p >= 0 ? W[h.p] : null;
    W[i] = R ? { q: qPor(R.q, l.q), t: qGira(R.q, l.t).map((v, k) => v + R.t[k]) } : l;
    const q = qNorma(qPor(W[i].q, qInv(M.mundo[i].q))), t0 = qGira(q, M.mundo[i].t);
    return { q, t: W[i].t.map((v, k) => v - t0[k]) };
  });
}
