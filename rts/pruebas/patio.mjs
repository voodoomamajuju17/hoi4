/**
 * El patio: un campo llano con los campos y los cinco pueblos donde los pone el simulador del plan (`lugar()` en pelea.mjs), sin su vaivén. Es para probar la base sin depender del mapa de verdad.
 * Los dos lados son iguales dando media vuelta: el pueblo de cada bando le queda a su izquierda.
 */
import { CAMPOS, JUNTA } from '../src/nucleo/datos.js';
import { campo } from './campo.mjs';
const LARGO = 480, ANCHO = 320, R = { trigal: 12, fierros: 9, veta: 6, ruinas: 9 }, a3 = (v) => Math.round(v / 3) * 3;
/** `duro`: los fierros, las vetas y las ruinas tienen el medio cerrado al paso, como en el mapa de verdad. `arma(pon, M)`: lo que se le quiera agregar. */
export function patio({ duro = false, arma = null, nombre = 'patio' } = {}) {
  const M = campo({ nombre }), F = (M.campos = []), G = (M.pueblos = []); M.bases = [{ x: -LARGO / 2, z: 0 }, { x: LARGO / 2, z: 0 }];
  const f = (x, z, k, q, lug, clase, sitio) => F.push({ x, z, k, q, lug, r: R[clase], clase, sitio }), g = (x, z, da, n) => G.push({ x: a3(x), z: a3(z), da, n }), y = ANCHO * 0.33;
  for (const b of [0, 1]) { const { x } = M.bases[b], s = Math.sign(x), c = `casa${b}`; f(x - s * 6, 32, 'c', CAMPOS.trigal, JUNTA.campo, 'trigal', c); f(x - s * 4, -33, 'h', CAMPOS.fierros, JUNTA.fierros, 'fierros', c); f(x - s * 36, 6, 'l', CAMPOS.litio, JUNTA.chico, 'veta', c); }
  for (const b of [0, 1]) { const s = b ? 1 : -1, x = s * LARGO * 0.24, z = -s * 62; g(x, z, 'c', b ? 'El puesto' : 'La posta'); f(x + s * 30, z + 24, 'c', CAMPOS.trigal2, JUNTA.afuera, 'trigal', `lado${b}`); f(x + s * 34, z - 24, 'h', CAMPOS.fierros2, JUNTA.afuera, 'fierros', `lado${b}`); }
  const medio = (z, da, q, clase, sitio, n) => { const s = z > 0 ? -1 : 1; g(0, z, da, n); for (const x of [-14, 14]) f(x, z + s * 26, da, q / 2, JUNTA.medio, clase, sitio); };
  medio(-y, 'l', CAMPOS.vetas, 'veta', 'norte', 'La veta del norte'); medio(y, 'l', CAMPOS.vetas, 'veta', 'sur', 'La veta del sur'); medio(0, 'h', CAMPOS.ruinas, 'ruinas', 'ruinas', 'Las ruinas');
  const pon = (x0, z0, x1, z1, v = 2) => { for (let j = 0; j < M.n; j++) for (let i = 0; i < M.n; i++) { const x = -M.medio + (i + 0.5) * 3, z = -M.medio + (j + 0.5) * 3; if (x > x0 && x < x1 && z > z0 && z < z1) M.paso[j * M.n + i] = v; } };
  if (duro) for (const c of F) if (c.clase !== 'trigal') { const r = c.r * 0.6; pon(c.x - r, c.z - r, c.x + r, c.z + r); } arma?.(pon, M); return M;
}
/** Llena la base de un bando con `n` edificios, en damero alrededor del Centro, dejando libres los campos y el paso. Devuelve los que entraron: `[{ id, tipo }]`. */
export function ajedrez(P, b, n) {
  const B = P.mapa.bases[b], K = ['vivienda', 'cuartel', 'vivienda', 'fabrica', 'vivienda', 'arsenal', 'deposito', 'nido', 'vivienda', 'pista', 'huerta', 'canon'], L = []; let q = 0;
  for (let r = 18; r < 84 && L.length < n; r += 6) for (let a = 0; a < 40 && L.length < n; a++) { const t = K[q % K.length], x = B.x + r * Math.sin(a * 0.157 + r), z = B.z + r * Math.cos(a * 0.157 + r), no = P.cabe(b, t, x, z); if (!no) { L.push({ id: P.crea(b, t, x, z), tipo: t }); q++; } else if (['tope', 'aparte', 'sincampo'].includes(no)) q++; } return L;   // lo que acá no va (ya hay muchas defensas, o un Depósito sin campo o pegado a otro) no frena la cuenta
}
