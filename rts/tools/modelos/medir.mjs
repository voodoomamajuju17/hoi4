/**
 * Medidas de los modelos ya convertidos, sobre lo mismo que se dibuja: la malla de cerca, la de lejos y la de la sombra. Las usan convertir.mjs (no deja salir uno roto)
 * y pruebas/efectos/modelos.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { leer } from '../../src/vista/modelos.js';

export function abrir(archivo) { const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(archivo)).gzip, 'base64')); return leer(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
export const abre = (carpeta, nombre) => abrir(path.join(carpeta, nombre + '.json'));
/** Las tres mallas de un modelo: puntos, huesos y qué tramo del índice le toca a cada una. */
export const mallas = (m) => { const de = (g, a, n) => ({ P: g.attributes.position.array, H: g.attributes.aHueso.array, I: g.index.array.subarray(a, a + n) }), [n, s] = m.sombra; return { cerca: de(m.geos[0], 0, m.geos[0].index.count), lejos: de(m.geos[1], 0, n), sombra: de(m.geos[1], n, s) }; };

/** Hasta dónde se deja: metros de caño que pueden faltarle a la malla de lejos y a la sombra comparadas con la de cerca (en algunos la boca no está sobre el eje del pivote, y ahí falta en las tres); metros entre la boca por donde sale el tiro y la punta del caño dibujada (los buenos andan por 0,15); metros que se aleja una herramienta (el palazo más largo llega a 1,3) y grados que gira de un cuadro al otro. */
export const TOPE = { hueco: 0.1, boca: 0.4, vuelo: 1.6, giro: 60 };
/** Qué tiene mal un modelo, en palabras. Vacío, si está bien. */
export function quejas(m) {
  const L = []; if (m.clase !== 'infanteria') { const M = mallas(m), bien = hueco(m, M.cerca).largo; for (const k of ['lejos', 'sombra']) { const h = hueco(m, M[k]); if (h.largo > bien + TOPE.hueco) L.push(`${m.nombre}: a la malla de ${k} le faltan ${h.largo.toFixed(2)} m de caño a ${h.en.toFixed(2)} m del pivote`); } }
  if (m.gira && m.clase === 'vehiculo') { const b = punta(m); if (b.d > TOPE.boca) L.push(`${m.nombre}: el tiro sale a ${b.d.toFixed(2)} m de la punta del arma dibujada (boca a ${b.boca.map((v) => v.toFixed(2)).join(' de alto y ')} al frente; punta a ${b.punta.map((v) => v.toFixed(2)).join(' y ')})`); }
  if (m.tipo === 'obr') { if (!m.cosas) return [`${m.nombre}: no dice cuáles son las herramientas; hay que hornearlo de nuevo`]; const v = vuelo(m); if (Math.max(v.gesto, v.cambio) > TOPE.vuelo) L.push(`${m.nombre}: una herramienta se va a ${Math.max(v.gesto, v.cambio).toFixed(2)} m del cuerpo (${v.donde})`); if (v.giro > TOPE.giro) L.push(`${m.nombre}: una herramienta gira ${v.giro.toFixed(0)} grados de un cuadro al otro`); }
  return L;
}

/**
 * El tramo de caño más largo que falta, en metros, entre el pivote del cañón y cada boca. Mira de qué puntos a qué puntos del eje llega cada triángulo que está pegado a él:
 * si un pedazo de eje no lo cubre ninguno, ahí hay aire. `solo(parte)`: qué partes cuentan (los fijos del casco no sostienen a un cañón que gira).
 */
export function hueco(m, G) {
  let peor = { largo: 0, en: null }; const giran = m.gira ? (p) => p >= 2 : () => true;
  for (const b of m.bocas) {
    const c = m.canon, eje = [0, b[1] - c[1], b[2] - c[2]], L = Math.hypot(...eje); if (!m.gira || L < 0.5) continue; const d = eje.map((v) => v / L), o = [b[0], c[1], c[2]], T = [];
    for (let t = 0; t < G.I.length; t += 3) {
      const v = [G.I[t], G.I[t + 1], G.I[t + 2]]; if (v.some((i) => G.H[i * 4 + 3] || !giran(m.partes[G.H[i * 4]]))) continue; let a = 1e9, z = -1e9, r = 1e9;
      const Q = v.map((i) => [0, 1, 2].map((k) => G.P[i * 3 + k] - o[k])); for (const q of [...Q, [0, 1, 2].map((k) => (Q[0][k] + Q[1][k] + Q[2][k]) / 3)]) { const s = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], e = Math.hypot(...q.map((w, k) => w - s * d[k])); a = Math.min(a, s); z = Math.max(z, s); r = Math.min(r, e); }
      if (r < 0.34) T.push([a, z]);
    }
    T.sort((p, q) => p[0] - q[0]); let va = L * 0.12; for (const [a, z] of [...T, [L * 0.985, L]]) { const f = Math.min(a, L * 0.985) - va; if (f > peor.largo) peor = { largo: f, en: va }; va = Math.max(va, z); if (va >= L * 0.985) break; }
  }
  return peor;
}

/**
 * La boca que más lejos quedó de su arma: { d: metros, boca: [alto, al frente], punta: [lo mismo, de la punta dibujada] }. Las dos como se ven, con la marcha andando y el caño nivelado (`alza`).
 * `hueco` no alcanza: compara la malla de lejos con la de cerca, y un modelo que salió sin arma, o con el caño para arriba y la boca derecha, tiene lo mismo mal en las dos.
 */
export function punta(m) {
  const { P, H } = mallas(m).cerca, C = m.clips.marcha, [, cy, cz] = m.canon, s = Math.sin(m.alza), k = Math.cos(m.alza), nivela = (y, z) => [k * (y - cy) - s * (z - cz) + cy, s * (y - cy) + k * (z - cz) + cz]; let arma = 0, peor = { d: 0 };
  for (let i = 0; i < P.length / 3; i++) if (!H[i * 4 + 3]) arma = Math.max(arma, m.partes[H[i * 4]]);       // lo que más adelante va en la cadena: lo que retrocede, el cañón o, si no hay otra cosa, la torreta
  for (const b of m.bocas) {
    const media = [0, 0], n = Math.min(8, C.n), boca = nivela(b[1], b[2]);
    for (let f = 0; f < n; f++) {
      const Q = []; for (let i = 0; i < P.length / 3; i++) {
        const h = H[i * 4]; if (H[i * 4 + 3] || m.partes[h] !== arma || Math.abs(P[i * 3] - b[0]) > 0.45) continue; const o = ((C.i + Math.floor((f * C.n) / n)) * m.huesos + h) * 8, [x, y, z, w] = m.D.subarray(o, o + 4), v = P.subarray(i * 3, i * 3 + 3), tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
        Q.push(nivela(v[1] + w * ty + z * tx - x * tz + m.D[o + 5], v[2] + w * tz + x * ty - y * tx + m.D[o + 6]));
      }
      const z = Math.min(...Q.map((q) => q[1])), L = Q.filter((q) => q[1] < z + 0.25); for (const e of [0, 1]) media[e] += (Math.min(...L.map((q) => q[e])) + Math.max(...L.map((q) => q[e]))) / 2 / n;
    }
    const d = Number.isFinite(media[0]) ? Math.hypot(media[0] - boca[0], media[1] - boca[1]) : 99; if (d > peor.d) peor = { d, boca: [boca[0], -boca[1]], punta: [media[0], -media[1]] };
  }
  return peor;
}

/**
 * Hasta dónde se aleja del cuerpo una herramienta del obrero, en metros del modelo, y cuánto gira de un cuadro al otro, en grados. Hace la misma mezcla que el sombreador
 * (giro y corrimiento por separado), entre cuadros vecinos de cada clip y entre dos clips cualesquiera, que es lo que pasa al cambiar de tarea. Lo que está bajo tierra no cuenta.
 */
export function vuelo(m) {
  const { D, huesos: n, clips: C } = m, { P, H } = mallas(m).cerca, r = { gesto: 0, cambio: 0, giro: 0, donde: '' };
  const L = m.cosas.map((h) => { const V = new Map(); for (let i = 0; i < P.length / 3; i++) if (H[i * 4] === h) V.set([0, 1, 2].map((k) => Math.round(P[i * 3 + k] * 20)).join(), [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); return { h, V: [...V.values()] }; });
  const lejos = ({ h, V }, f0, f1, k) => {
    const a = (f0 * n + h) * 8, b = (f1 * n + h) * 8; let d = 0, max = 0; for (let c = 0; c < 4; c++) d += D[a + c] * D[b + c]; const g = d < 0 ? -1 : 1, q = [0, 1, 2, 3].map((c) => D[a + c] * (1 - k) + D[b + c] * g * k), l = Math.hypot(...q), [x, y, z, w] = q.map((v) => v / l), t = [4, 5, 6].map((c) => D[a + c] * (1 - k) + D[b + c] * k);
    for (const v of V) { const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); if (v[1] + w * ty + z * tx - x * tz + t[1] < 0.02) continue; max = Math.max(max, Math.hypot(v[0] + w * tx + y * tz - z * ty + t[0], v[2] + w * tz + x * ty - y * tx + t[2])); }
    return max;
  };
  const faena = ['quieto', 'camina', 'corre', 'carga_c', 'carga_h', 'carga_l', 'trabaja', 'martilla'], anota = (que, v, d) => { if (v > r[que]) { r[que] = v; if (que !== 'giro') r.donde = d; } };
  for (const c of [...faena, 'muere', 'vuela']) for (let f = 0; f < C[c].n; f++) {
    const a = C[c].i + f, b = f + 1 < C[c].n ? a + 1 : C[c].ciclo ? C[c].i : a;
    for (const o of L) { for (let k = 0; k <= 1; k += 0.125) anota('gesto', lejos(o, a, b, k), `${c} ${f}`); if (D[(a * n + o.h) * 8 + 5] > -2 && c !== 'muere' && c !== 'vuela') { let d = 0; for (let q = 0; q < 4; q++) d += D[(a * n + o.h) * 8 + q] * D[(b * n + o.h) * 8 + q]; anota('giro', (2 * Math.acos(Math.min(1, Math.abs(d))) * 180) / Math.PI); } }
  }
  for (const c of faena) for (const e of [...faena, 'muere', 'vuela']) if (c !== e) for (let f = 0; f < C[c].n; f += 3) for (let g = 0; g < (e === 'muere' || e === 'vuela' ? 3 : C[e].n); g += 3) for (const o of L) for (const k of [0.2, 0.4, 0.5, 0.6, 0.8]) anota('cambio', lejos(o, C[c].i + f, C[e].i + g, k), `${c} ${f} -> ${e} ${g}`);
  return r;
}
