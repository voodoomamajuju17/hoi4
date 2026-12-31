/**
 * Lo que queda del otro lado del agua. Lo preguntan el que construye (edificios.js), el que recibe una orden (ordenes.js, partida.js) y el que persigue (marcha.js), y sólo con `mapa.agua`.
 *
 * Sin esto, el que tenía que llegar a algo que no se alcanza a pie iba y venía por la playa para siempre: el obrero, con la obra ya pagada, y la tropa, mirando el blanco.
 * Desde que la tropa cruza (plan/AGUA.md, etapa 2; agua/cruce.js) todo esto vale para el bando que todavía no tiene Astillero. Al que ya sabe cruzar, ninguna tierra le es isla para construir o arreglar;
 * `otraTierra` le sigue contestando lo mismo, y marcha.js lo usa para el que persigue sin orden (no se mete al agua solo) y para el blanco que está en el agua (se le tira desde la orilla).
 */
import { F, BARCO } from '../datos.js';
import * as Cuentas from '../cuentas.js';

const CADA = 10;                                                            // pasos que vale una respuesta: medio segundo
/** ¿Alguna de esas celdas, o de las que las tocan, es de la zona `z` de los que van a pie? */
const toca = (N, celdas, z) => { const L = N.zona[0], S = N.salto; for (const k of celdas) { if (L[k] === z) return true; for (let q = 0; q < 8; q += 2) if (L[k + S[q]] === z) return true; } return false; };

/** ¿A ese lugar no llega un obrero del bando `b`? Todos salen del continente, que es la tierra más grande; con el permiso de cruzar llegan a cualquiera. */
export const esIsla = (P, celdas, b) => !!P.mapa.agua && !P.cruza[b] && !toca(P.nav, celdas, P.nav.mayor[0]);
/** Lo mismo, de un edificio que ya está, para su dueño. */
export const enIsla = (P, e) => !!P.mapa.agua && !!P.celdas[e] && esIsla(P, P.celdas[e], P.bando[e]);

/**
 * Si `i` no puede llegar caminando a `e`: el lugar de su tierra que le queda más cerca y a cuántos metros está de ahí, `{ x, z, d }`. Si puede, null.
 * Lo comparten todos los que salen de la misma tierra, así que un ejército entero hace la cuenta una vez cada medio segundo.
 */
export function otraTierra(P, i, e) {
  const N = P.nav, c = F.clase[P.tipo[i]]; if (c > 1 || F.red[P.tipo[i]] === BARCO) return null; const k = N.apoyo(c, P.x[i], P.z[i]); if (k < 0) return null;
  const z = N.zona[c][k], M = (P.orillas ??= new Map()), clave = (z * 2 + c) * 1024 + e, ya = M.get(clave); if (ya && P.n - ya.n < CADA && ya.gen === P.gen[e]) return ya.o;
  const ex = P.x[e], ez = P.z[e], edif = F.edif[P.tipo[e]] === 1, z0 = N.zona[0][k]; let o = null;
  const k0 = edif ? -1 : N.apoyo(0, ex, ez); if (edif ? !toca(N, P.celdas[e], z0) : k0 < 0 || N.zona[0][k0] !== z0) {
    const q = N.cercana(c, ex, ez, z); if (q >= 0) { const x = N.cx(q), w = N.cz(q), h = edif ? F.radio[P.tipo[e]] : 0; o = { x, z: w, d: Cuentas.hypot(Math.max(0, Math.abs(x - ex) - h), Math.max(0, Math.abs(w - ez) - h)) }; }
  }
  if (M.size > 200) M.clear(); M.set(clave, { n: P.n, gen: P.gen[e], o }); return o;
}
/** Lo mismo para un barco: si el blanco está en seco, o donde su calado no entra, el agua suya que le queda más cerca. */
export function desdeElAgua(P, i, e) {
  const N = P.mar, c = F.cr[P.tipo[i]], M = (P.orillas ??= new Map()), clave = (1e4 + c) * 1024 + e, ya = M.get(clave); if (ya && P.n - ya.n < CADA && ya.gen === P.gen[e]) return ya.o;
  const ex = P.x[e], ez = P.z[e], z = N.mayor[c]; let o = null; if (N.zona[c][N.celdaDe(ex, ez)] !== z) { const q = N.cercana(c, ex, ez, z); if (q >= 0) { const x = N.cx(q), w = N.cz(q), h = F.edif[P.tipo[e]] ? F.radio[P.tipo[e]] : 0; o = { x, z: w, d: Cuentas.hypot(Math.max(0, Math.abs(x - ex) - h), Math.max(0, Math.abs(w - ez) - h)) }; } }
  if (M.size > 200) M.clear(); M.set(clave, { n: P.n, gen: P.gen[e], o }); return o;
}
