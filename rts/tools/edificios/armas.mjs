/** Las armas de los Nidos y los Cañones son las piezas fijas del shooter: acá se achican, se pintan en una hoja propia y se paran arriba del edificio. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leer, MODELOS } from '../modelos/leer.mjs';
import { ordenar, reducir, soldar, vestir, visibles } from '../modelos/reducir.mjs';
import { acomodar, moldes, pesar } from '../modelos/desplegar.mjs';
import { Arbol, cerrarHoja, hornear, nuevaHoja } from '../modelos/hornear.mjs';
import { L } from './pintura.mjs';

const TEXTURAS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../modelos/texturas.py'), META = { mg: 1300, obus: 2100 };
function texturas(tex) {
  const r = {}, f = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'armas-')), 'ent'); for (const s of ['c', 'm']) { const n = +execFileSync('python3', [TEXTURAS, 'leer', path.join(MODELOS, `${tex}_${s}.webp`), f, s === 'c' ? '1,1,1' : '-'], { encoding: 'utf8' }), b = fs.readFileSync(f); r[s] = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); r['l' + s] = n; }
  fs.rmSync(path.dirname(f), { recursive: true }); return r;
}
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Devuelve la malla (mirando a +z, con el hueso de cada vértice como parte: 0 base, 1 torre, 2 lo que retrocede), sus dos planos de pintura y dónde gira y tira. `retoca`: el de facciones/<xxx>.mjs, si hay que taparle algo. */
export function arma(fac, tipo, boca, retoca = null) {
  const M = leer(fac + '_' + tipo), G = soldar({ ...M, I: M.I[0] }), de = (h, n) => { for (let i = h; i >= 0; i = M.huesos[i].p) if (M.huesos[i].n === n) return true; return false; }, parte = M.huesos.map((_, i) => (de(i, 'culata') ? 2 : de(i, 'torre') ? 1 : 0));
  const grupo = (g) => (t) => (parte[g.H[g.I[t * 3] * 2]] ? 1 : 0), ver = (g, cuenta) => visibles(g, [g.P], grupo(g), { alturas: [28, 48, 68], cuenta }), R = reducir(G, META[tipo], ver, { minimo: 0.0004 });
  const areas = []; let area = 0; for (let t = 0; t < R.I.length; t += 3) { const [a, b, c] = R.I.subarray(t, t + 3), e = [0, 1, 2].map((q) => R.P[b * 3 + q] - R.P[a * 3 + q]), f = [0, 1, 2].map((q) => R.P[c * 3 + q] - R.P[a * 3 + q]); areas.push(Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2); area += areas.at(-1); }
  const celda = Math.sqrt(area / (L * L * 0.6)), Ms = moldes(R, celda, celda * L * 0.5), ve = new Float64Array(areas.length); visibles(R, [R.P], grupo(R), { alturas: [38, 55], lados: 8, cuenta: ve }); pesar(Ms, areas, (t) => ve[t] / 16 / areas[t] / 0.42);
  const { uv } = acomodar(Ms, { x0: 0, y0: 0, w: L, h: L }, 1), V = ordenar(vestir(R, uv, 40)), hoja = nuevaHoja(L, 2), T = texturas(M.tex), falla = hornear(hoja, V, G, new Arbol(G.P, G.I), T, { alcance: 0.06, rincon: 0.8, grupo: (h) => h, marca: null, fuerzaRincon: 0.8, mats: retoca ? [{ ...T, retoca }] : [] }), { D, C } = cerrarHoja(hoja);
  const c = new Float32Array(L * L * 3), d = new Float32Array(L * L * 3); for (let i = 0; i < L * L; i++) { const q = i * C, o = Math.max(0, Math.min(1, D[q + 9])) * 1.15, z = [0, 1, 2].map((k) => srgb(Math.min(1, D[q + k] * o))), g = z[0] * 0.3 + z[1] * 0.59 + z[2] * 0.11, a = 1 + 0.55 * Math.max(0, 1 - g / 0.45); for (let k = 0; k < 3; k++) c[i * 3 + k] = Math.min(1, (g + (z[k] - g) * 1.2) * a);   // lo oscuro se levanta: de lejos se perdía contra el piso
  d[i * 3] = D[q + 7]; d[i * 3 + 1] = 0; d[i * 3 + 2] = D[q + 6]; }
  // el shooter mira a −z: media vuelta
  const P = V.P.slice(), N = V.N.slice(), U = V.U.map((v) => v / L), H = new Uint8Array(V.P.length / 3); for (let i = 0; i < H.length; i++) { for (const A of [P, N]) { A[i * 3] *= -1; A[i * 3 + 2] *= -1; } H[i] = parte[V.H[i * 2]]; }
  const m = (n) => M.mundo[M.idx[n]].t, [n, ...b] = boca, q = m(n), eje = m('torre'); return { P, N, U, H, I: V.I, c, d, eje: [-eje[0], eje[1], -eje[2]], boca: [-(q[0] + b[0]), q[1] + b[1], -(q[2] + b[2])], falla, tris: V.I.length / 3 };
}
