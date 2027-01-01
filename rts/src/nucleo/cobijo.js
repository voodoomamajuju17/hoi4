/**
 * Dónde se cubre la gente de a pie, y las barricadas.
 * Lo natural (montes, piedras grandes, casas y los muros rotos que se suman acá) sale del mapa una sola vez y queda en `mapa.cobijo`: no cambia nunca y es un espejo exacto, aunque los árboles del mapa no lo sean, porque una celda cubre sólo si también cubre la de enfrente.
 * Las barricadas son un edificio como cualquiera (id, vida, obra) pero van giradas y en cualquier parte: no ocupan celdas ni cierran el paso, y viven en `P.vallas[b]` y no en `P.edis[b]`. Por eso no son una casa, ni dan dónde construir, ni cuentan como defensa, ni las busca nadie solo: se les tira a propósito, o se comen lo que tapan.
 * Cuánto cubre algo y de dónde lo dice `cubre`, y nadie más: lo que se sume (la trinchera, un escudo) es otro renglón en `FUENTES`. Lo que tiende una facción (propio/piso.js) ya es uno.
 */
import { F, T, COBIJO, BARRICADA, OCUPA } from './datos.js';
import { QUIETA } from './marcha.js';
import { falta } from './economia.js';
import { lugares } from './lugares.js';
import { zanjaEn } from './ocupa.js';
import { tapan } from './propio/piso.js';
import * as Cuentas from './cuentas.js';

const VALLA = T.barricada, MEDIA = BARRICADA.largo / 2, HONDO = 0.6;
/** Con qué se dibuja y se nombra lo que cubre en cada celda de `mapa.cobijo.v`. */
export const NATURAL = ['', 'monte', 'piedras', 'casas', 'muro'];
/** Lo que no se tapa con nada: revienta alrededor, o es a mano. */
export const PASA = new Set(['explosivo', 'naval', 'demoledor', 'maza', 'embiste']);

/* ------------------------------------------------------------ lo natural */
/** Muros rotos y hileras de piedras: desde dónde se cuentan, a cuántos metros (hacia el medio del campo y de costado) y cómo quedan. Sólo un lado: el otro es el reflejo. El que cae mal se corre un poco; si no hay caso, no va. */
const PIEZAS = {
  base: [[90, -20, 0.1, 0], [90, 22, -0.15, 1]],
  pueblo: [[25, -13, 0.5, 0], [6, 27, 1.5, 1], [-27, 4, 0.1, 0]],
  medio: [[-27, 10, -0.2, 0], [-25, -14, 0.35, 1]],
};
const LARGO = 10, ANCHO = 4;
function muros(M) {
  const L = [], sitios = lugares(M), n = M.n, celda = (x, z) => Math.floor((z + M.medio) / M.celda) * n + Math.floor((x + M.medio) / M.celda), caminos = [...(M.caminos ?? []), ...(M.vias ? [M.vias].flat() : [])].flat(), bien = (x, z, g) => {
    const ux = Cuentas.cos(g), uz = -Cuentas.sin(g); if (x > -8) return false;
    for (const s of [1, -1]) for (let t = -LARGO / 2 - 1; t <= LARGO / 2 + 1; t += 1) for (const o of [-2.5, 0, 2.5]) { const a = s * (x + ux * t + uz * o), b = z + uz * t - ux * o; if (Math.abs(a) > M.medio - 12 || Math.abs(b) > M.medio - 12 || M.paso[celda(a, b)]) return false; }
    for (const s of [1, -1]) { for (const c of M.campos) if (Cuentas.hypot(c.x - s * x, c.z - z) < c.r + 7) return false; for (const p of M.pueblos) if (Cuentas.hypot(p.x - s * x, p.z - z) < 17) return false; for (const p of caminos) if (Cuentas.hypot(p.x - s * x, p.z - z) < LARGO / 2 + 2) return false; }
    if (sitios.some((s) => Cuentas.hypot(s.x - x, s.z - z) < LARGO + 9)) return false;
    return !L.some((m) => Cuentas.hypot(m.x - x, m.z - z) < LARGO + 4);
  };
  const pon = (x0, z0, [a, b, g, k]) => {
    for (let q = 0; q < 60; q++) { const r = 0.45 * q, w = q * 2.4, x = x0 + a + Cuentas.sin(w) * r, z = z0 + b + Cuentas.cos(w) * r, giro = Math.PI / 2 + g; if (!bien(x, z, giro)) continue; L.push({ x, z, giro, tipo: k, largo: LARGO }); return; }
  };
  for (const c of M.bases) if (c.x < 0) for (const q of PIEZAS.base) pon(c.x, c.z, q);
  for (const p of M.pueblos) if (p.x < -1) for (const q of PIEZAS.pueblo) pon(p.x, p.z, q); else if (p.x < 1) for (const q of PIEZAS.medio) pon(p.x, p.z, q);
  return L.flatMap((m) => [m, { ...m, x: -m.x, giro: -m.giro }]);
}
/** `v`: por celda, con qué se cubre el que está ahí (0, con nada) · `muros`: los que se suman, para dibujarlos. */
export function cobijo(M) {
  if (M.cobijo) return M.cobijo; const n = M.n, C = M.celda, v = new Uint8Array(n * n), H = new Uint8Array(n * n), cx = (i) => -M.medio + (i + 0.5) * C;
  const cerca = (x, z, r, f) => { const i0 = Math.max(0, Math.floor((x - r + M.medio) / C)), i1 = Math.min(n - 1, Math.floor((x + r + M.medio) / C)), j0 = Math.max(0, Math.floor((z - r + M.medio) / C)), j1 = Math.min(n - 1, Math.floor((z + r + M.medio) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * n + i, cx(i) - x, cx(j) - z); };
  const L = M.pueblos?.length ? muros(M) : [];
  for (const m of L) { const s = Cuentas.sin(m.giro), c = Cuentas.cos(m.giro); cerca(m.x, m.z, LARGO, (k, a, b) => { if (Math.abs(a * c - b * s) < m.largo / 2 + 0.5 && Math.abs(a * s + b * c) < ANCHO) v[k] = 4; }); }
  for (const h of M.casas ?? []) { if (!h.ancho || M.agua?.hondo[Math.floor((h.z + M.medio) / C) * n + Math.floor((h.x + M.medio) / C)]) continue; const s = Cuentas.sin(h.giro), c = Cuentas.cos(h.giro), a = h.ancho / 2 + 3, b = h.largo / 2 + 3; cerca(h.x, h.z, a + b, (k, x, z) => { if (Math.abs(x * c - z * s) < a && Math.abs(x * s + z * c) < b) v[k] = 3; }); }
  for (const r of M.rocas ?? []) if (r.esc >= 1.1) cerca(r.x, r.z, 1.2 * r.esc + 2.6, (k, a, b) => { if (a * a + b * b < Cuentas.cuad(1.2 * r.esc + 2.6)) v[k] = 2; });
  for (const a of M.arboles ?? []) if (a.monte) cerca(a.x, a.z, 5.5, (k, x, z) => { if (x * x + z * z < 5.5 * 5.5) H[k]++; }); for (let k = 0; k < H.length; k++) if (H[k] >= 2) v[k] = 1;
  // la de enfrente también, y que se pueda pisar en las dos
  for (let j = 0; j < n; j++) for (let i = 0; i < n - 1 - i; i++) { const a = j * n + i, b = j * n + n - 1 - i, si = v[a] && v[b] && M.paso[a] < 2 && M.paso[b] < 2; v[a] = v[b] = si ? Math.min(v[a], v[b]) : 0; } if (n & 1) for (let j = 0; j < n; j++) v[j * n + (n >> 1)] = 0;
  return (M.cobijo = { v, muros: L });
}
/** Con qué se cubre el que se para ahí: 0, con nada. Donde se construyó no queda nada. */
export const deQue = (P, x, z) => { const k = P.nav.celdaDe(x, z); return COBIJO.natural > 0 && P.ocupa[k] < 0 ? P.mapa.cobijo.v[k] : 0; };

/* ------------------------------------------------------------ cuánto cubre */
/** Lo que contesta `cubre`: `k`, qué parte del tiro no entra · `que`: con qué ('monte', 'piedras', 'casas', 'muro', 'barricada', 'trinchera') · `de`: la barricada, que se come lo que tapó, o -1 · `acerca`: para tirarle hay que arrimarse a COBIJO.lejos. Es siempre el mismo objeto. */
const NADA = Object.freeze({ k: 0, que: '', de: -1, acerca: false }), HAY = { k: 0, que: '', de: -1, acerca: false };
const da = (k, que, de, acerca = true) => { if (k > HAY.k) { HAY.k = k; HAY.que = que; HAY.de = de; } if (acerca) HAY.acerca = true; };
/** ¿Está pegado atrás de esa barricada? `x0`: si se dice de dónde viene, además tiene que venir del lado de enfrente. */
function atras(P, v, x, z, x0, z0) {
  const a = x - P.x[v], b = z - P.z[v]; if (a > 7 || a < -7 || b > 7 || b < -7) return false; const s = P.sen[v], c = P.cos[v], n = a * s + b * c, t = a * c - b * s; if (n > 0 || n < -COBIJO.atras || t > MEDIA + 0.6 || t < -MEDIA - 0.6) return false;
  if (x0 === undefined) return true; const p = x0 - x, q = z0 - z, w = p * s + q * c, d = Math.sqrt(p * p + q * q); return w > 0 && w >= COBIJO.abre * d && w > -n;
}
/** Cada cosa que cubre: (P, e, x0, z0, con). `con`: el tipo del que tira, o -1. Sin `x0` es «¿está cubierto, por lo menos de un lado?». */
const FUENTES = [
  (P, e) => { const q = deQue(P, P.x[e], P.z[e]); if (q) da(COBIJO.natural, NATURAL[q], -1); },
  (P, e, x0, z0) => { for (const v of P.vallas[P.bando[e]]) if (P.obra[v] >= 1 && P.vivo[v] && atras(P, v, P.x[e], P.z[e], x0, z0)) da(COBIJO.barricada, 'barricada', v); },
  (P, e) => { if (P.zanja[e] >= 0) da(OCUPA.cubre, 'trinchera', -1); },               // de cualquier lado, y no se gasta: ver ocupa.js
  (P, e, x0, z0, con) => {                                                            // lo que tendió una facción: cada pieza dice de quién, desde qué lejos y si también de lo que tiran de arriba
    if (P.pisos.size) tapan(P, P.bando[e], P.x[e], P.z[e], (p) => { const q = p.tapa; if ((x0 !== undefined && q.lejos > 0 && Cuentas.cuad(P.x[e] - x0) + Cuentas.cuad(P.z[e] - z0) < q.lejos * q.lejos) || (q.aire === false && con >= 0 && F.clase[con] === 2)) return; da(q.k, p.que, -1, q.acerca === true); });
  },
];
/**
 * Cuánto se cubre `e` de un tiro que sale de (x0, z0), con esa arma. Sólo la gente armada de a pie, y quieta. No se suma nada: vale lo que más cubre. De muy cerca no cubre nada, y de lo que explota tampoco.
 * Sin lugar de donde venga, dice si está a cubierto (para la seña y la ficha).
 */
export function cubre(P, e, x0, z0, arma = 'bala', con = -1) {
  const t = P.tipo[e]; if (!F.inf[t] || !F.arma[t] || P.bando[e] > 1 || P.marcha[e] !== QUIETA || P.flota[e] || PASA.has(arma)) return NADA;
  if (x0 !== undefined && Cuentas.cuad(P.x[e] - x0) + Cuentas.cuad(P.z[e] - z0) < Cuentas.cuad(COBIJO.cerca)) return NADA;
  HAY.k = 0; HAY.que = ''; HAY.de = -1; HAY.acerca = false; for (const f of FUENTES) f(P, e, x0, z0, con); return HAY.k > 0 ? HAY : NADA;
}
/** Desde dónde le puede tirar `i` a `e`, si su alcance es R: al que está cubierto de él, de no más lejos que COBIJO.lejos. Los edificios tiran de lo alto y ven igual, y el que está adentro de uno también. */
export const alcanza = (P, i, e, R) => (R > COBIJO.lejos && P.oficio[i] !== 5 && !F.edif[P.tipo[i]] && !F.edif[P.tipo[e]] && cubre(P, e, P.x[i], P.z[i], F.arma[P.tipo[i]], P.tipo[i]).acerca ? COBIJO.lejos : R);
/** El que está a cubierto y sin orden no sale a buscar a nadie: que se arrimen. Salvo a la artillería, que de lejos lo desarma igual. */
export const espera = (P, i, e) => !F.edif[P.tipo[e]] && !F.min[P.tipo[e]] && cubre(P, i).k > 0;
/** Tiene que arrimarse a `e`, que no se mueve: si a mano hay un puesto cubierto desde donde le llega, va a ése. Lo busca dos veces por segundo; queda en `P.abx`, `P.abz` (NaN, no hay). */
export function arrimado(P, i, e, R) {
  if ((P.n + i) % 10 === 0) { const X = P.x[e], Z = P.z[e], r2 = Cuentas.cuad(R - 1.5), p = COBIJO.natural > 0 ? puesto(P, P.x[i], P.z[i], COBIJO.corre, (a, b) => Cuentas.cuad(a - X) + Cuentas.cuad(b - Z) < r2) : null; P.abx[i] = p ? p.x : NaN; P.abz[i] = p ? p.z : NaN; }
  return P.abx[i] === P.abx[i];
}
/** ¿Un lugar cubre al que se pare ahí? Lo miran el que reparte los puestos y la pantalla. Devuelve con qué, o ''. */
export function resguarda(P, b, x, z) { for (const v of P.vallas[b] ?? []) if (P.obra[v] >= 1 && atras(P, v, x, z) && (x - P.x[v]) * P.sen[v] + (z - P.z[v]) * P.cos[v] < -0.9) return 'barricada'; if (P.sitios.length || P.fosos.length) { const m = zanjaEn(P, b, x, z); if (m >= 0 && P.suben[m] < F.entran[P.tipo[m]]) return 'trinchera'; } let que = NATURAL[deQue(P, x, z)]; if (P.pisos.size && b < 2) { let k = que ? COBIJO.natural : 0; tapan(P, b, x, z, (p) => { if (p.tapa.k > k) { k = p.tapa.k; que = p.que; } }); } return que; }
/** El puesto cubierto más a mano de (x, z), a no más de `r` metros, que cumpla `si(x, z)`; o null. Va por celdas, de adentro para afuera. */
export function puesto(P, x, z, r, si) {
  const N = P.nav, V = P.mapa.cobijo.v, C = N.celda, m = Math.ceil(r / C), k0 = N.celdaDe(x, z), n = N.n, i0 = k0 % n, j0 = (k0 - i0) / n; let q = null, w = r * r;
  for (let j = Math.max(0, j0 - m); j <= Math.min(n - 1, j0 + m); j++) for (let i = Math.max(0, i0 - m); i <= Math.min(n - 1, i0 + m); i++) { const k = j * n + i; if (!V[k] || P.ocupa[k] >= 0 || N.zona[0][k] !== N.mayor[0]) continue; const a = N.cx(k), b = N.cz(k), d = Cuentas.cuad(a - x) + Cuentas.cuad(b - z); if (d < w && (!si || si(a, b))) { w = d; q = { x: a, z: b }; } }
  return q;
}

/* ------------------------------------------------------------ las barricadas */
/** Los tramos de una línea, del primero al último: [{ x, z, giro }]. El frente es la izquierda del que va de la primera punta a la segunda. Una línea corta es un tramo solo, con ese rumbo. */
export function tramos(x, z, x2, z2, tope = BARRICADA.tope) {
  const dx = x2 - x, dz = z2 - z, d = Math.sqrt(dx * dx + dz * dz); if (!(d > 0.5)) return []; const n = Math.max(1, Math.min(tope, Math.round(d / BARRICADA.largo))), ux = dx / d, uz = dz / d, giro = Cuentas.atan2(uz, -ux), m = d < BARRICADA.largo ? d / 2 : BARRICADA.largo / 2;
  return Array.from({ length: n }, (_, k) => ({ x: x + ux * (m + k * BARRICADA.largo), z: z + uz * (m + k * BARRICADA.largo), giro }));
}
/** Metros de un punto a la barricada, que va girada. */
export function aLaValla(P, e, x, z) { const dx = x - P.x[e], dz = z - P.z[e], a = Math.max(0, Math.abs(dx * P.cos[e] - dz * P.sen[e]) - MEDIA), b = Math.max(0, Math.abs(dx * P.sen[e] + dz * P.cos[e]) - HONDO); return Math.sqrt(a * a + b * b); }
/** La barricada que hay en un punto, o -1. `m`: con cuánto de margen. */
export function vallaEn(P, x, z, m = 0.8) { let q = -1, w = m; for (const L of P.vallas) for (const e of L) { const d = aLaValla(P, e, x, z); if (d <= w) { w = d; q = e; } } return q; }
/** `''` si ese tramo va, o por qué no. */
export function cabeTramo(P, b, { x, z, giro }) {
  if (P.vallas[b].length >= BARRICADA.tope) return 'vallas'; const M = P.mapa, N = P.nav, ux = Cuentas.cos(giro), uz = -Cuentas.sin(giro);
  for (const s of [-3.6, -1.2, 1.2, 3.6]) { const a = x + ux * s, c = z + uz * s; if (Math.abs(a) > N.borde - 1 || Math.abs(c) > N.borde - 1) return 'terreno'; const k = N.celdaDe(a, c); if (M.paso[k]) return M.agua?.hondo[k] ? 'agua' : 'terreno'; if (P.ocupa[k] >= 0) return 'ocupado'; }
  for (const c of P.campos) if (c.q > 0 && c.huerta < 0 && Cuentas.cuad(c.x - x) + Cuentas.cuad(c.z - z) < Cuentas.cuad(c.r + 2)) return 'campo';
  for (const L of P.vallas) for (const v of L) if (Cuentas.cuad(P.x[v] - x) + Cuentas.cuad(P.z[v] - z) < 5 * 5) return 'ocupado';
  if (b < 2) for (const e of P.edis[1 - b]) if (F.casa[P.tipo[e]] && P.alBorde(e, x, z) < BARRICADA.lejos) return 'sucasa'; return '';
}
/** Toda la línea: `{ L: [{ x, z, giro, no }], $, no }`. `$`: lo que salen los que van; `no`: '' si va por lo menos uno que se pueda pagar. No cambia nada. */
export function planea(P, b, o) {
  const libres = BARRICADA.tope - P.vallas[b].length, c = P.ley[b].cosa(P, b, 'barricada'), $ = c ? c.$ : null, L = tramos(o.x, o.z, o.x2, o.z2), suma = { c: 0, h: 0, l: 0 }; let no = !$ ? 'nada' : libres <= 0 ? 'vallas' : '', n = 0;
  for (const t of L) { t.no = no || (n >= libres ? 'vallas' : cabeTramo(P, b, t)); if (t.no) continue; const mas = { c: suma.c + $.c, h: suma.h + $.h, l: suma.l + $.l }; if ((t.no = falta(P, b, mas))) continue; Object.assign(suma, mas); n++; }
  return { L, $: suma, n, no: no || (n ? '' : L[0]?.no ?? 'nada') };
}
/** La pone, terminada o en cimientos. Devuelve el id, o -1 si no hay más números. */
export function clava(P, b, { x, z, giro }, listo = true) {
  const i = P._nueva(b, VALLA, x, z, giro); if (i < 0) return -1; P.fuera[i] = 1; P.obra[i] = listo ? 1 : 0; P.hp[i] = P.hpMax[i] * (listo ? 1 : 0.1); P.alLado[i] = -1; P.gente[i] = 0; P.golpeT[i] = -99; P.vallas[b].push(i); if (!listo) P.avisa({ q: 'cimientos', id: i, tipo: 'barricada', bando: b, x, z }); return i;
}
export const quita = (P, e) => { const L = P.vallas[P.bando[e]], k = L.indexOf(e); if (k >= 0) L.splice(k, 1); };
/** Donde se funda algo, las barricadas se levantan. */
export function despeja(P, x, z, h) { for (const L of P.vallas) for (const v of L.slice()) if (Math.abs(P.x[v] - x) < h + 2 && Math.abs(P.z[v] - z) < h + 2) P.mata(v, -1, -1, true); }
/** Cada cuatro pasos: los blindados pesados del otro que la pisan la aplastan, y a los livianos los frena mientras la cruzan. */
export function cruzan(P) {
  if (P.frenan) { P.traba.fill(1, 0, P.tope); P.frenan = 0; } if (!P.vallas[0].length && !P.vallas[1].length) return;
  for (let b = 0; b < 2; b++) for (const v of P.vallas[b].slice()) {
    const L = P.lista[1 - b], x = P.x[v], z = P.z[v]; for (let a = 0, n = P.cuantas[1 - b]; a < n; a++) {
      const i = L[a], t = P.tipo[i], dx = P.x[i] - x; if (F.clase[t] !== 1 || dx > 10 || dx < -10 || P.fuera[i] || !P.vivo[i]) continue; const dz = P.z[i] - z; if (dz > 10 || dz < -10) continue; const e = F.eje[t]; let d = 9; for (const s of [e, 0, -e]) d = Math.min(d, aLaValla(P, v, P.x[i] + P.sen[i] * s, P.z[i] + P.cos[i] * s));
      if (d > F.radio[t]) continue; if (!F.aplasta[t]) { const f = P.lerdo[i]; P.traba[i] = f < 1 ? Math.min(1, BARRICADA.frena / f) : BARRICADA.frena; P.frenan = 1; } else if (Math.abs(P.v[i]) > 0.8) { P.mata(v, i); break; }
    }
  }
}
/** La misma línea, dada vuelta si hace falta para que el frente mire hacia (hx, hz). */
export function deFrente(o, hx, hz) { const dx = o.x2 - o.x, dz = o.z2 - o.z; return (hx - (o.x + o.x2) / 2) * dz - (hz - (o.z + o.z2) / 2) * dx >= 0 ? o : { ...o, x: o.x2, z: o.z2, x2: o.x, z2: o.z }; }
