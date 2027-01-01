/**
 * Lee un modelo del mod (.mesh y su `_move.anim`) y lo deja como los del shooter: metros, el frente a -z, la derecha a +x. Así sirve en convertir.mjs, en injerto.mjs y donde se use `leer`.
 *   leer('mod:EFE_mecanizada@7.4')      7,4 metros de largo, contando el caño. Busca en la carpeta que diga MOD: <MOD>/EFE_mecanizada/gfx/models/units/EFE_mecanizada/
 * El .mesh es un árbol de nombres con listas de números o de textos, y su mano es la izquierda: se da vuelta z.
 */
import fs from 'node:fs'; import path from 'node:path';

/** El árbol entero: { n: nombre, a: { dato: [...] }, h: [hijos] }. */
export function arbolPdx(f) {
  const b = fs.readFileSync(f), raiz = { n: '', a: {}, h: [] }, pila = [raiz]; if (b.toString('latin1', 0, 4) !== '@@b@') throw new Error('no es un modelo del mod: ' + f); let p = 4;
  while (p < b.length) {
    if (b[p] === 0x21) { const l = b[p + 1], n = b.toString('latin1', p + 2, p + 2 + l), t = String.fromCharCode(b[p + 2 + l]); p += 3 + l; const c = b.readUInt32LE(p), v = new Array(c); p += 4; for (let i = 0; i < c; i++) if (t === 's') { const m = b.readUInt32LE(p); v[i] = b.toString('latin1', p + 4, p + 4 + m).replace(/\0+$/, ''); p += 4 + m; } else { v[i] = t === 'i' ? b.readInt32LE(p) : b.readFloatLE(p); p += 4; } pila.at(-1).a[n] = v; }
    else if (b[p] === 0x5b) { let d = 0; while (b[p] === 0x5b) { d++; p++; } const e = b.indexOf(0, p), o = { n: b.toString('latin1', p, e), a: {}, h: [] }; p = e + 1; pila.length = d; pila.at(-1).h.push(o); pila.push(o); }
    else throw new Error(`${f}: raro en ${p}`);
  }
  return raiz;
}
const hijo = (o, n) => o.h.find((x) => x.n === n);
/** Giro de una matriz de 3×3 dada por columnas. */
function aGiro([a, b, c, d, e, f, g, h, i]) { const t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; } const l = Math.hypot(...q); return q.map((v) => v / l); }

export const carpeta = (n) => { const d = process.env.MOD; if (!d) throw new Error('decí en MOD la carpeta de los modelos del mod'); return path.join(d, n, 'gfx/models/units', n); };
/** `cual`: 'EFE_mecanizada@7.4'. `qPor`, `qInv` y `qGira`, los de leer.mjs. */
export function leerMod(cual, { qPor, qInv, qGira, qNorma }) {
  const [n, largo] = cual.split('@'), D = carpeta(n), A = arbolPdx(path.join(D, n + '.mesh')), mallas = hijo(A, 'object').h, P = [], N = [], U = [], H = [], W = [], I = [], huesos = [], idx = {}, mundo = []; let dif = '';
  let z0 = 1e9, z1 = -1e9; for (const o of mallas) for (const m of o.h.filter((x) => x.n === 'mesh')) { const v = m.a.p; for (let i = 2; i < v.length; i += 3) { z0 = Math.min(z0, v[i]); z1 = Math.max(z1, v[i]); } } const e = largo ? +largo / (z1 - z0) : 1, corre = largo ? -((z0 + z1) / 2) * e : 0;
  for (const o of mallas) for (const m of o.h.filter((x) => x.n === 'mesh')) {
    const b = P.length / 3, v = m.a.p, k = v.length / 3, S = hijo(m, 'skin'), q = S.a.bones[0], nn = m.a.n, u = m.a.u0; dif = hijo(m, 'material').a.diff[0];
    for (let i = 0; i < k; i++) { P.push(v[i * 3] * e, v[i * 3 + 1] * e, -(v[i * 3 + 2] * e + corre)); N.push(nn[i * 3], nn[i * 3 + 1], -nn[i * 3 + 2]); U.push(u[i * 2], u[i * 2 + 1]); const L = Array.from({ length: q }, (_, j) => [S.a.ix[i * q + j], S.a.w[i * q + j]]).filter(([h, w]) => h >= 0 && w > 0).sort((x, y) => y[1] - x[1]), [h0, w0] = L[0] ?? [0, 1], [h1, w1] = L[1] ?? [h0, 0]; H.push(h0, h1); W.push(w1 / (w0 + w1)); }
    const t = m.a.tri; for (let i = 0; i < t.length; i += 3) I.push(b + t[i], b + t[i + 2], b + t[i + 1]);
  }
  { let s = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], x = [0, 1, 2].map((k) => P[b + k] - P[a + k]), y = [0, 1, 2].map((k) => P[c + k] - P[a + k]); s += Math.sign((x[1] * y[2] - x[2] * y[1]) * N[a] + (x[2] * y[0] - x[0] * y[2]) * N[a + 1] + (x[0] * y[1] - x[1] * y[0]) * N[a + 2]); } if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }   // para qué lado mira cada cara, que no todos salieron iguales
  // `tx` es la vuelta del hueso en reposo: cuatro columnas de tres
  for (const h of hijo(mallas[0], 'skeleton').h) { const [i, p, m] = [h.a.ix[0], h.a.pa?.[0] ?? -1, h.a.tx], R = [0, 1, 2].map((r) => [m[r], m[3 + r], m[6 + r]]), t = [0, 1, 2].map((c) => -(R[0][c] * m[9] + R[1][c] * m[10] + R[2][c] * m[11])), g = aGiro([R[0][0], R[0][1], R[0][2], R[1][0], R[1][1], R[1][2], R[2][0], R[2][1], R[2][2]]);
    idx[h.n] = i; mundo[i] = { q: qNorma([-g[0], -g[1], g[2], g[3]]), t: [t[0] * e, t[1] * e, -(t[2] * e + corre)] }; huesos[i] = { n: h.n, p }; }
  huesos.forEach((h, i) => { const R = mundo[h.p], v = R && qInv(R.q); h.q = R ? qNorma(qPor(v, mundo[i].q)) : mundo[i].q; h.t = R ? qGira(v, mundo[i].t.map((x, k) => x - R.t[k])) : mundo[i].t; });
  const clips = {}, fa = path.join(D, n + '_move.anim'); if (fs.existsSync(fa)) {
    const B = arbolPdx(fa), J = hijo(B, 'info'), S = hijo(B, 'samples'), f = J.a.sa[0], de = (l) => J.h.filter((h) => h.a.sa[0].includes(l)).map((h) => idx[h.n]), q = de('q'), t = de('t'), Q = Float32Array.from(S.a.q ?? []), T = Float32Array.from(S.a.t ?? []);
    for (let i = 0; i < Q.length; i += 4) { Q[i] *= -1; Q[i + 1] *= -1; } for (let i = 0; i < T.length; i += 3) { const raiz = huesos[t[(i / 3) % t.length]].p < 0; T[i] *= e; T[i + 1] *= e; T[i + 2] = -(T[i + 2] * e + (raiz ? corre : 0)); } clips.move = { f, fps: J.a.fps[0], q, t, Q, T };
  }
  return { nombre: n, tex: 'mod:' + path.join(D, dif), V: P.length / 3, P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), H: Uint8Array.from(H), W: Float32Array.from(W), I: [Uint32Array.from(I)], huesos, idx, mundo, clips };
}
