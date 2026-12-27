/** Lo que comparten las pruebas: armar tropa, el mapa de verdad y decir si algo salió bien o mal. */
import { Partida, TIPOS } from '../src/nucleo/partida.js';
import { estepa } from '../src/nucleo/mapa.js';
export { Partida, TIPOS, estepa };
export const MEZCLA = { tan: 8, exp: 6, fus: 18, at: 8 };   // 40
export function pon(P, bando, x, z, giro, tropa = MEZCLA, abre = 15) {
  const ids = []; for (const k in tropa) for (let i = 0; i < tropa[k]; i++) { const id = P.crea(bando, k, x + P.azar.entre(-abre, abre), z + P.azar.entre(-abre, abre), giro); if (id < 0) throw new Error(`no entró ${k}`); ids.push(id); } return ids;
}
export const cuantos = (P, ids, x, z, r) => ids.filter((i) => P.vivo[i] && Math.hypot(P.x[i] - x, P.z[i] - z) < r).length;
export const andando = (P, ids) => ids.some((i) => P.vivo[i] && (P.ord[i] === 1 || P.ord[i] === 3));
/** Metros que recorre un grupo en `s` segundos estando, en teoría, quieto: si vibra o se empuja, salta acá. */
export function tiembla(P, ids, s) { let m = 0; for (let n = 0; n < s * 20; n++) { P.paso(); for (const i of ids) m += Math.hypot(P.x[i] - P.px[i], P.z[i] - P.pz[i]); } return m / ids.length; }
let mal = 0;
export function vale(si, texto) { console.log(`${si ? '  bien ' : '  MAL  '} ${texto}`); if (!si) { mal++; process.exitCode = 1; } return si; }
export const resumen = (nombre) => console.log(mal ? `${nombre}: ${mal} mal` : `${nombre}: todo bien`);
