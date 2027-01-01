/**
 * Lo que una facción tiende en el suelo, por celdas: un monte crecido, el barro, un canal, una trinchera. Frena al ajeno, apura al propio, tapa a la gente quieta, o las tres cosas. No es un edificio: no ocupa celdas, no cierra el paso y no tiene vida.
 * Si se tiene que romper, se cuelga de un edificio que la ley ya tenga y se levanta cuando ese edificio cae.
 *
 *   const id = P.tiende(b, { que: 'barro', celdas: redondel(P, x, z, 12), frena: .4, hasta: P.t + 45 });   P.destiende(id);
 *
 * Una pieza, y lo que vale cada cosa si no se dice:
 *   que       con qué nombre se dibuja y se nombra
 *   celdas    las que ocupa: `franja` y `redondel` las hacen
 *   frena 1   por cuánto se multiplica el paso del AJENO que no vuela · apura 1   el del propio
 *   tapa null { k: qué parte del tiro no entra, lejos: 0 (de menos metros que eso no tapa), de: 'propio' | 'todos', aire: true (¿también lo que tira una Nave?), acerca: false (¿hay que arrimarse para verlo, como en lo natural?) }
 *   conviene false   a los propios la orden de ir los lleva por ahí si así llegan antes (los canales) · nadie false   ahí no se construye
 *   hasta 0   la hora en que se va sola; 0, no se va
 *   x z x2 z2 ancho  o lo que la vista precise para dibujarla: se guarda como viene. `mas`, un lugar para lo de la ley
 *
 * Dos frenos no se suman: manda el que más frena, y ahí entra lo que la ley ponga con `P.frena(i, k)` (el que moja) y también la barricada. Dos que apuran, tampoco: vale el mejor; y el freno y el apuro sí se cruzan. Dos coberturas no se suman: vale la mejor, sea de lo natural, de la barricada, de la trinchera del mapa o de acá (cobijo.js).
 * Sólo con leyes. Nada de esto sale del azar. Quién hay en cada celda está en `P.enPiso`, un Map de celda a números de pieza, en el orden en que se tendieron.
 */
import { F, BARCO } from '../datos.js';
import * as Cuentas from '../cuentas.js';

const BASE = Object.freeze({ que: '', frena: 1, apura: 1, tapa: null, conviene: false, nadie: false, hasta: 0, x: 0, z: 0 });

/* ------------------------------------------------------------ qué celdas */
const junta = (P, x0, x1, z0, z1, si) => {
  const M = P.mapa, n = M.n, C = M.celda, L = [], col = (v) => Math.max(1, Math.min(n - 2, Math.floor((v + M.medio) / C)));
  for (let j = col(z0), j1 = col(z1); j <= j1; j++) for (let i = col(x0), i1 = col(x1); i <= i1; i++) { const k = j * n + i; if (M.paso[k] < 2 && si(-M.medio + (i + 0.5) * C, -M.medio + (j + 0.5) * C)) L.push(k); } return L;
};
/** Las de una franja de una punta a la otra, de `ancho` metros. Nunca queda cortada: por angosta que sea, va por lo menos la celda que pisa la línea. */
export function franja(P, x, z, x2, z2, ancho) {
  const dx = x2 - x, dz = z2 - z, d = Math.sqrt(dx * dx + dz * dz) || 1, ux = dx / d, uz = dz / d, h = ancho / 2, L = new Set(junta(P, Math.min(x, x2) - h, Math.max(x, x2) + h, Math.min(z, z2) - h, Math.max(z, z2) + h, (a, b) => { const p = (a - x) * ux + (b - z) * uz; return p >= -0.01 && p <= d + 0.01 && Math.abs((a - x) * uz - (b - z) * ux) <= h; }));
  for (let t = 0; t <= d; t += 1) for (const k of junta(P, x + ux * t, x + ux * t, z + uz * t, z + uz * t, () => true)) L.add(k); return [...L].sort((a, b) => a - b);
}
/** Las de un redondel. */
export const redondel = (P, x, z, r) => junta(P, x - r, x + r, z - r, z + r, (a, b) => Cuentas.cuad(a - x) + Cuentas.cuad(b - z) <= r * r);

/* ------------------------------------------------------------ tender y levantar */
/** Las celdas de `p` que no tiene también otra pieza prendida que quiera lo mismo (`clave`), del mismo bando. */
const solas = (P, p, clave) => p.celdas.filter((k) => !P.enPiso.get(k)?.some((id) => { const o = P.pisos.get(id); return o !== p && o.si && o.b === p.b && o[clave]; }));
function prende(P, p, si) {
  if (p.conviene) P.conviene(p.b, si ? p.celdas : solas(P, p, 'conviene'), si);
  if (p.nadie) { const S = P.pideSuelo(); for (const k of si ? p.celdas : p.celdas.filter((c) => !P.enPiso.get(c)?.some((id) => { const o = P.pisos.get(id); return o !== p && o.nadie; }))) S[k] = si ? S[k] | 1 : S[k] & ~1; }
}
export function tiende(P, b, o) {
  const p = { ...BASE, ...o, b, id: ++P.nPiso, si: true, celdas: [...o.celdas] }; P.pisos.set(p.id, p); for (const k of p.celdas) { const L = P.enPiso.get(k); if (L) L.push(p.id); else P.enPiso.set(k, [p.id]); }
  prende(P, p, true); P.avisa({ q: 'piso', id: p.id, que: p.que, bando: b, si: 1, x: p.x, z: p.z }); return p.id;
}
export function destiende(P, id) {
  const p = P.pisos.get(id); if (!p) return false; P.pisos.delete(id); for (const k of p.celdas) { const L = P.enPiso.get(k), a = L.indexOf(id); if (L.length === 1) P.enPiso.delete(k); else if (a >= 0) L.splice(a, 1); }
  prende(P, p, false); P.avisa({ q: 'piso', id, que: p.que, bando: p.b, si: 0, x: p.x, z: p.z }); return true;
}
/** La pieza sigue ahí pero no hace nada (un canal tapado), o vuelve a hacerlo. */
export function apaga(P, id, no = true) { const p = P.pisos.get(id); if (!p || p.si === !no) return false; p.si = !no; if (p.conviene) P.conviene(p.b, no ? solas(P, p, 'conviene') : p.celdas, !no); return true; }

/* ------------------------------------------------------------ lo que hace */
/** Las piezas prendidas que hay en un punto, o en la celda `k`. */
export const pisosEn = (P, x, z, k = P.nav.celdaDe(x, z)) => (P.enPiso.get(k) ?? []).map((id) => P.pisos.get(id)).filter((p) => p.si);
/** Cada cuatro pasos, después de las dos leyes: se van las que vencieron, y a cada uno lo que pisa. */
export function pisan(P) {
  for (const p of [...P.pisos.values()]) if (p.hasta && P.t >= p.hasta) destiende(P, p.id); if (!P.enPiso.size) return;
  const N = P.nav, E = P.enPiso, S = P.pisos; for (let i = 0, n = P.tope; i < n; i++) {
    if (!P.vivo[i] || P.fuera[i] || P.encima[i] || P.flota[i]) continue; const t = P.tipo[i]; if (F.clase[t] > 1 || F.red[t] === BARCO) continue; const L = E.get(N.celdaDe(P.x[i], P.z[i])); if (L === undefined) continue; const b = P.bando[i];
    for (let a = 0; a < L.length; a++) { const p = S.get(L[a]); if (!p.si) continue; if (p.b === b) { if (p.apura > P.apuro[i]) P.apuro[i] = p.apura; } else if (p.frena < P.lerdo[i]) P.lerdo[i] = p.frena; }
  }
}
const sirve = (p, b) => p.si && p.tapa !== null && (p.b === b || p.tapa.de === 'todos');
/** Lo que tapa a uno del bando `b` parado ahí: se le pasa cada pieza a `da(pieza)`. Lo llama cobijo.js. */
export function tapan(P, b, x, z, da) { const L = P.enPiso.get(P.nav.celdaDe(x, z)); if (L !== undefined) for (const id of L) { const p = P.pisos.get(id); if (sirve(p, b)) da(p); } }
/** El lugar tapado por una pieza que `b` tiene más a mano de (x, z), a no más de `r` metros y que cumpla `si(x, z)`; o null. */
export function tapadoCerca(P, b, x, z, r, si) {
  const N = P.nav; let q = null, w = r * r; for (const p of P.pisos.values()) if (sirve(p, b)) for (const k of p.celdas) { if (P.ocupa[k] >= 0 || N.zona[0][k] !== N.mayor[0]) continue; const a = N.cx(k), c = N.cz(k), d = Cuentas.cuad(a - x) + Cuentas.cuad(c - z); if (d < w && (!si || si(a, c))) { w = d; q = { x: a, z: c }; } } return q;
}
