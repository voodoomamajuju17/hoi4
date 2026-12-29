/** node pruebas/huertas.mjs — lo cosechado de la Huerta: que el manto que se le pone encima (vista/campos.js) tape los cultivos de cada facción, tal como están hoy en public/edificios, y no tape el molino. Sin navegador. */
import fs from 'node:fs'; import zlib from 'node:zlib';
import { LISTA } from '../src/facciones/index.js';
import { Campos, medida } from '../src/vista/campos.js';
import { Partida } from '../src/nucleo/partida.js'; import { estepa } from '../src/nucleo/mapa.js'; import { JUNTA } from '../src/nucleo/datos.js';
let bien = 0, mal = 0; const ve = (que, si, dato) => { if (si) bien++; else { mal++; console.log('MAL ', que, dato === undefined ? '' : JSON.stringify(dato)); } };
const ARR = [Uint16Array, Int8Array, Uint16Array, Uint8Array, Uint16Array], POR = [3, 3, 2, 4, 1];
/** La Huerta de una facción, desempaquetada igual que en vista/modelosedi.js; null si esa facción todavía usa la de otra. */
function trae(f) {
  const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(new URL(`../public/edificios/${f}.json`, import.meta.url))).gzip, 'base64')), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = new DataView(buf).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), m = J.modelos.huerta; if (!m) return null;
  const B = m.bloques.map((o, q) => new ARR[q](buf.slice(8 + n + o, 8 + n + o + POR[q] * (q === 4 ? m.i : m.v) * ARR[q].BYTES_PER_ELEMENT))), P = new Float32Array(m.v * 3); for (let i = 0; i < m.v; i++) for (let q = 0; q < 3; q++) P[i * 3 + q] = m.lo[q] + (B[0][i * 3 + q] / 65535) * m.e[q];
  return { m: { [f + '_huerta']: { desde: 0, n: m.i } }, D: { P, I: B[4], D: B[3] } };
}
const juegos = LISTA.map((f) => [f, trae(f)]).filter((v) => v[1]); ve('hay mallas que mirar', juegos.length >= 4, juegos.length);
for (const [f, M] of juegos) {
  const [h, ax, az, R] = medida(M, f), { P, D, I } = M.D; let sobre = 0, cultivo = 0;
  for (let t = 0; t < I.length; t += 3) {                                  // de lo fijo que mira para arriba, a la altura de un cultivo: cuánta superficie queda asomando. Hasta un quinto: norias, copas y bordes asoman a propósito
    const v = [0, 1, 2].map((k) => I[t + k]); if (v.some((a) => D[a * 4 + 2])) continue; const [a, b, c] = v.map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), area = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2, x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3; if (area < 1e-4 || Math.hypot(x, z) > R || Math.max(Math.abs(x), Math.abs(z)) > 5.2) continue;
    const alto = h + ax * x + az * z; if (y > 0.35 && y < alto + 0.4) { cultivo += area; if (y > alto) sobre += area; }
  }
  ve(`${f}: a la altura de los cultivos y nada más`, h > 0.7 && h < 2.61 && Math.abs(ax) < 0.2 && Math.abs(az) < 0.2, [h, ax, az]); ve(`${f}: los tapa`, cultivo > 15 && sobre / cultivo < 0.2, [sobre, cultivo]); ve(`${f}: y si es redonda, no se sale`, R > 5 && (R < 6.2 || R > 7), R);
}
ve('sin mallas, uno parejo', medida(null, 'nada').length === 4);
/* cuánto se dibuja: con lo que le queda, y todo cuando está seca */
{ Campos.prototype._trigales = () => {};   // las matas piden un lienzo, y acá no hacen falta
  const nada = { value: null }, motor = { U: { uT: nada, tDetalle: nada, tNubes: nada }, nivel: 'baja', escena: { add() {}, remove() {} }, esquinas: () => [[-400, -400], [400, -400], [400, 400], [-400, 400]].map(([x, z]) => ({ x, z })) }, mapa = estepa(), P = new Partida({ mapa, semilla: 3, modo: 'base' }); P.arranca();
  const b = mapa.bases[0], pon = (n) => { for (let r = 20; r < 60; r += 3) for (let a = 0; a < 6.3; a += 0.3) { const u = P.ajusta('huerta', b.x + Math.sin(a) * r, b.z + Math.cos(a) * r); if (!P.cabe(0, 'huerta', u.x, u.z)) return P.crea(0, 'huerta', u.x, u.z, 0); } return -1 - n; }, L = [0, 1, 2].map(pon), de = (i) => P.campos.find((c) => c.huerta === i), C = new Campos(motor, P, mapa), ancho = (k) => { const e = C.manto.instanceMatrix.array; return Math.hypot(e[k * 16], e[k * 16 + 1], e[k * 16 + 2]); };
  C.actualiza(); ve('recién sembradas, nada encima', C.manto.count === 0 && !C.manto.visible); de(L[0]).q = JUNTA.siembra / 2; de(L[1]).q = JUNTA.siembra / 4; C.actualiza(); ve('por la mitad y a un cuarto, dos', C.manto.count === 2, C.manto.count); ve('una y media más larga que la otra', Math.abs(ancho(1) / ancho(0) - 1.5) < 0.05, [ancho(0), ancho(1)]);
  Object.assign(de(L[2]), { q: 1, seca: 1 }); C.actualiza(); const c = C.manto.instanceColor.array; ve('la seca, entera y de otro color', C.manto.count === 3 && Math.abs(ancho(2) / ancho(0) - 2) < 0.05 && c[6] !== c[0], [C.manto.count, ancho(2)]); for (const i of L) Object.assign(de(i), { q: JUNTA.siembra, seca: 0 }); C.actualiza(); ve('y al resembrarse se va', C.manto.count === 0);
  const v = C.manto.instanceMatrix.version; de(L[0]).q -= 0.5; C.actualiza(); ve('no se rehace por cada bocado', C.manto.instanceMatrix.version === v); C.suelta(); }
console.log(`${mal ? 'MAL ' : 'bien'}  huertas: ${bien} de ${bien + mal}`); process.exitCode = mal ? 1 : 0;
