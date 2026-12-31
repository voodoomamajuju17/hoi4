/**
 * Estar escondido. Es una regla sola para cualquiera, unidad o edificio, que esté en la tabla `ESCONDE` (tablas.js): hoy el Submarino; un nido de tierra o un tirador, cuando los haya, van ahí y no hay que tocar nada más.
 *
 * - Al que está escondido el otro no lo ve: `P.oculto[i]` en 1. Quién lo descubre y desde cuántos metros lo dice la tabla: `ven`, por tipo; `todos`, cualquiera del otro. Al edificio se le mide hasta la pared, y el que está adentro de algo o en obra no mira.
 * - Cada vez que ataca tiene la suerte `tira` de quedar a la vista `queda` segundos, haya o no alguien cerca (`P.delata[i]`, la hora). Sale del azar de la partida: se repite igual.
 * - Escondido vale `P.visto[i] = 0`, que en todo el núcleo quiere decir «ni se elige ni se le tira». Con leyes, `rehace` devuelve `visto` a su neutro cada cuatro pasos: por eso va después, y en todos los pasos.
 * - Cuando cambia, avisa una vez: `{ q: 'avista', id, bando, si }` (si: 1, quedó a la vista; 0, se volvió a esconder).
 *
 * La vista, el radar, el mouse y la computadora preguntan `seLoVe(P, quien, i)`; `quien` en -1 es el que mira una repetición, que ve todo. Mientras nadie haya hecho uno de éstos, `P.escondidos` es 0 y no corre nada ni se gasta azar.
 */
import { F, T, TIPOS, ESCONDE } from './datos.js';

/** Por tipo: null, o { ven: metros por tipo del que mira (0, no lo ve desde ningún lado), lejos: lo más que mira alguien, tira, queda }. */
const REGLA = TIPOS.map((k) => { const e = ESCONDE[k]; if (!e) return null; const ven = Float32Array.from(TIPOS, (q) => Math.max(e.todos, e.ven[q] ?? 0)); return { ven, lejos: Math.max(...ven), tira: e.tira, queda: e.queda }; });
/** ¿Ese tipo es de los que se esconden? */
export const seEsconde = (t) => REGLA[t] !== null;
/** ¿`quien` (0, 1, o -1 el que mira todo) ve a `i`? */
export const seLoVe = (P, quien, i) => quien < 0 || !P.escondidos || P.oculto[i] === 0 || P.bando[i] === quien;

/** Nació uno: si es de éstos, arranca escondido. Lo llama el que da los números (partida.js, edificios.js). */
export function nacio(P, i) { const t = P.tipo[i]; P.delata[i] = 0; P.oculto[i] = 0; if (REGLA[t] === null) return; P.escondidos = 1; P.oculto[i] = 1; P.visto[i] = 0; }
/** Tiró: la suerte de que lo vean. */
export function delata(P, i) { const R = REGLA[P.tipo[i]]; if (R !== null && P.azar.num() < R.tira) P.delata[i] = P.t + R.queda; }

/** ¿Alguien del otro bando lo tiene a la distancia a la que lo descubre? */
function descubierto(P, i, R) {
  const o = 1 - P.bando[i], x = P.x[i], z = P.z[i], h = F.edif[P.tipo[i]] ? F.radio[P.tipo[i]] : 0, L = P.lista[o], lejos = R.lejos + h;
  for (let a = 0, n = P.cuantas[o]; a < n; a++) { const j = L[a], dx = P.x[j] - x; if (dx > lejos || dx < -lejos || P.fuera[j] || !P.vivo[j]) continue; const dz = P.z[j] - z, r = R.ven[P.tipo[j]] + h; if (dx * dx + dz * dz < r * r) return true; }
  for (const j of P.edis[o]) { const dx = P.x[j] - x; if (dx > lejos + 20 || dx < -lejos - 20 || P.obra[j] < 1) continue; if (P.alBorde(j, x, z) < R.ven[P.tipo[j]] + h) return true; }
  return false;
}
/** Una vez por paso, después de las leyes y de `flotan`. */
export function esconde(P) {
  for (let i = 0, n = P.tope; i < n; i++) {
    if (!P.vivo[i] || P.bando[i] > 1) continue; const R = REGLA[P.tipo[i]]; if (R === null) continue;
    const no = P.delata[i] > P.t || (F.edif[P.tipo[i]] && P.obra[i] < 1) || descubierto(P, i, R) ? 0 : 1; if (no !== P.oculto[i]) { P.oculto[i] = no; P.avisa({ q: 'avista', id: i, bando: P.bando[i], si: 1 - no }); if (!no) P.visto[i] = Infinity; }
    if (no) P.visto[i] = 0;
  }
}
