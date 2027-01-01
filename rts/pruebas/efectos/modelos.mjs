/**
 * node pruebas/efectos/modelos.mjs [carpeta] — mide los modelos ya convertidos, sobre lo mismo que se dibuja: que a ningún cañón le falte un tramo en la malla de lejos ni en la de la
 * sombra, que el tiro salga de la punta del arma dibujada, y que ninguna herramienta del obrero se aleje del cuerpo, ni trabajando ni al cambiar de tarea. No necesita navegador.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TOPE, abre, hueco, mallas, punta, quejas, vuelo } from '../../tools/modelos/medir.mjs';
import { TIPOS } from '../../src/vista/modelos.js'; import { UNICAS } from '../../src/nucleo/datos.js';

const D = process.argv[2] ?? fileURLToPath(new URL('../../public/unidades', import.meta.url)), L = readdirSync(D).filter((f) => new RegExp(`^[A-Z]{3}_(${[...TIPOS, ...UNICAS].join('|')})\\.json$`).test(f)).map((f) => f.slice(0, -5)); let mal = 0, n = 0;
const pide = (si, dice) => { n++; if (!si) mal++; console.log(`  ${si ? 'bien' : 'MAL '}  ${dice}`); };
if (!process.argv[2]) for (const f of ['EFE', 'ASC']) for (const t of TIPOS) if (!L.includes(`${f}_${t}`)) pide(false, `falta ${f}_${t}`);
let peor = { largo: 0 }, casos = 0, lejos = { d: 0 }; const todas = [];
for (const k of L) { const m = abre(D, k); todas.push(...quejas(m)); if (m.gira && m.clase !== 'infanteria') { casos++; const b = m.clase === 'vehiculo' ? punta(m) : lejos; if (b.d > lejos.d) lejos = { d: b.d, k }; const M = mallas(m), cerca = hueco(m, M.cerca).largo; for (const q of ['lejos', 'sombra']) { const h = hueco(m, M[q]).largo - cerca; if (h > peor.largo) peor = { largo: h, k, q }; } } if (m.tipo === 'obr' && m.cosas) { const v = vuelo(m); console.log(`  ${k}: la herramienta llega a ${v.gesto.toFixed(2)} m trabajando y a ${v.cambio.toFixed(2)} al cambiar de tarea; gira hasta ${v.giro.toFixed(0)} grados por cuadro`); } }
pide(!todas.some((q) => q.includes('caño')), `caños enteros en las dos mallas y en la sombra: ${casos} cañones, al peor le faltan ${peor.largo.toFixed(2)} m (tope ${TOPE.hueco})${peor.k ? `, ${peor.k} de ${peor.q}` : ''}`);
pide(!todas.some((q) => q.includes('tiro')), `el tiro sale de la punta del arma: la peor, ${lejos.k}, a ${lejos.d.toFixed(2)} m (tope ${TOPE.boca})`);
pide(!todas.some((q) => q.includes('herramienta')), `las herramientas van en la mano: a menos de ${TOPE.vuelo} m del cuerpo y sin dar vueltas de golpe`);
for (const q of todas) console.log('        ' + q);
// la medida tiene que servir: con el mismo modelo roto a propósito, avisa
{
  const m = abre(D, 'EFE_bes'), G = mallas(m).lejos, c = m.canon[2], corte = { ...G, I: Uint32Array.from(Array.from({ length: G.I.length / 3 }, (_, t) => [G.I[t * 3], G.I[t * 3 + 1], G.I[t * 3 + 2]]).filter((T) => !T.some((i) => m.partes[G.H[i * 4]] >= 3 && G.P[i * 3 + 2] < c - 0.8 && G.P[i * 3 + 2] > c - 2.8)).flat()) };
  pide(hueco(m, corte).largo > 1, `sacándole un pedazo de caño a EFE_bes, la medida lo ve (${hueco(m, corte).largo.toFixed(2)} m)`);
  const e = abre(D, 'EFE_exp'); e.bocas = e.bocas.map(([x, y, z]) => [x, y, z - 1]); const t = abre(D, 'EFE_bes'); t.bocas = t.bocas.map(([x, y, z]) => [x, y + 0.8, z]); pide(quejas(e).length === 1 && quejas(t).some((q) => q.includes('tiro')), `con la boca un metro adelante, o arriba del caño, la medida lo ve (${punta(e).d.toFixed(2)} y ${punta(t).d.toFixed(2)} m)`);
  const o = abre(D, 'EFE_obr'), h = o.cosas[1], lejos = [5.5, 1.2, 0], P = o.geos[0].attributes.position.array, H = o.geos[0].attributes.aHueso.array; for (let i = 0; i < P.length / 3; i++) if (H[i * 4] === h) for (let k = 0; k < 3; k++) P[i * 3 + k] += lejos[k];
  for (let f = 0; f < o.cuadros; f++) { const a = (f * o.huesos + h) * 8, [x, y, z, w] = o.D.subarray(a, a + 4), v = lejos, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); o.D[a + 4] -= v[0] + w * tx + y * tz - z * ty; o.D[a + 5] -= v[1] + w * ty + z * tx - x * tz; o.D[a + 6] -= v[2] + w * tz + x * ty - y * tx; }
  const v = vuelo(o); pide(Math.max(v.gesto, v.cambio) > TOPE.vuelo, `con el mazo colgado de lejos, como estaba antes, la medida lo ve (${Math.max(v.gesto, v.cambio).toFixed(2)} m)`);
}
console.log(mal ? `${mal} de ${n} mal` : `${n} controles bien`); process.exit(mal ? 1 : 0);
