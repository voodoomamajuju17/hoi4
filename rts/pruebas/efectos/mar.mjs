/**
 * node pruebas/efectos/mar.mjs — lo del agua ya convertido (public/campo/mar.json, de tools/edificios/mar.mjs), sin navegador: que estén todas las piezas que la vista pide por nombre,
 * que el Astillero tenga su cañón y un remate por facción pintado con pinturas que esa facción tiene, que nada se pase de triángulos ni de peso, y que todo barco del núcleo tenga con qué dibujarse.
 * Los topes son los de tools/edificios/convertir.mjs (MAR): 4000 triángulos el Astillero, 900 cada pieza y 1500 cada casco, 160 KB todo.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { TIPOS, F, BARCO, LADO, CELDA } from '../../src/nucleo/datos.js';
import { LISTA } from '../../src/facciones/index.js';

const abre = (f) => { const z = readFileSync(fileURLToPath(new URL('../../public/' + f, import.meta.url)), 'utf8'), b = gunzipSync(Buffer.from(JSON.parse(z).gzip, 'base64')), n = b.readUInt32LE(4); return { kb: z.length / 1024, J: JSON.parse(b.subarray(8, 8 + n).toString()), b, desde: 8 + n }; };
let mal = 0, n = 0; const mira = (que, si, mas = '') => { n++; if (!si) mal++; console.log(`${si ? '  ' : 'NO'} ${que}${mas ? ': ' + mas : ''}`); };
const M = abre('campo/mar.json'), m = M.J.modelos, comun = abre('edificios/comun.json').J.capas;
/** La capa más alta que usa un modelo: el primer byte de cada vértice en su bloque de datos. */
const capaMax = (q) => { let c = 0; const o = M.desde + q.bloques[3]; for (let i = 0; i < q.v; i++) c = Math.max(c, M.b[o + i * 4]); return c; };

mira('pesa lo que puede pesar', M.kb <= 160, `${M.kb.toFixed(0)} KB (tope 160)`);
// lo que piden por nombre vista/barcos.js y vista/edificios.js
for (const k of ['astillero', 'muelle', 'pesquero', 'pesca', 'red', 'gomon', 'ponton', 'cardumen', 'pez', 'gaviota', 'rezago', 'salina', 'boyamar']) { const q = m[k]; mira(`está ${k}`, !!q && q.i / 3 <= (k === 'astillero' ? 4000 : 900), q ? `${q.i / 3} triángulos` : 'falta'); if (q) mira(`  ${k} se pinta con lo común`, capaMax(q) < comun, `capa ${capaMax(q)} de ${comun}`); }
// el Astillero: entra en su lote (lo que gira puede volar afuera), la torreta gira con su caño y el tiro sale de la punta
const a = m.astillero, medio = (LADO.astillero * CELDA) / 2, clases = a.partes.map((p) => p.k);
mira('el Astillero tiene torreta, caño y grúa', clases.includes(1) && clases.includes(2) && clases.includes(4), 'partes ' + clases.join());
mira('el Astillero tira de una boca sola', a.bocas.length === 1 && Math.hypot(a.bocas[0][0], a.bocas[0][2]) > 2, JSON.stringify(a.bocas));
mira('el Astillero no pasa de 10 m de alto', a.caja[1][1] <= 10, a.caja[1][1] + ' m');
mira('la losa del Astillero entra en su lote', a.lo[0] >= -medio - 2 && a.lo[2] >= -medio - 2, `desde ${a.lo[0]}, ${a.lo[2]} (medio lado ${medio})`);
// un remate por facción, con las pinturas de ella y sin salirse del lote
for (const f of LISTA) { const q = m['astillero_' + f], suyas = abre(`edificios/${f}.json`).J.capas; mira(`remate de ${f}`, !!q && q.de === f && q.i / 3 <= 900 && capaMax(q) < comun + suyas && Math.max(-q.caja[0][0], q.caja[1][0], -q.caja[0][2], q.caja[1][2]) <= medio && q.caja[1][1] <= 10, q ? `${q.i / 3} triángulos, alto ${q.caja[1][1]}, capa ${capaMax(q)} de ${comun + suyas}` : 'falta'); }
// todo barco del núcleo tiene casco: el que no, no se vería. Los nombres salen del mismo archivo que los dibuja
const fuente = readFileSync(fileURLToPath(new URL('../../src/vista/barcos.js', import.meta.url)), 'utf8'), CASCO = Function('return ' + fuente.match(/const CASCO = (\{[^}]*\})/)[1])();
for (const [t, k] of TIPOS.entries()) if (F.red[t] === BARCO) mira(`el barco ${k} tiene casco`, !!m[CASCO[k]], CASCO[k] ?? 'sin anotar en CASCO');
// la flota: de lejos se tienen que distinguir, así que el largo va en orden y cada casco entra en su tope; y lo suelto que piden barcos.js y efectos.js está
{ const L = (k) => { const q = m[k]; return q ? Math.max(q.caja[1][0] - q.caja[0][0], q.caja[1][2] - q.caja[0][2]) : 0; }, l = ['pesquero', 'submarino', 'escolta', 'crucero'].map(L); mira('el Pesquero es el más chico y el Crucero, por lejos, el más grande', l[0] > 0 && l[0] < l[1] && l[0] < l[2] && l[3] > 1.25 * Math.max(l[1], l[2]), l.map((v) => v.toFixed(1)).join(', ')); }
const CASCOS = Object.values(CASCO);
for (const k of [...new Set([...fuente.matchAll(/'((?:escolta|submarino|crucero|periscopio|torpedo)[a-z_]*)'/g)].map((q) => q[1]))]) mira(`la pieza ${k}, que pide barcos.js`, !!m[k] && m[k].i / 3 <= (CASCOS.includes(k) ? 1500 : 900), m[k] ? `${m[k].i / 3} triángulos` : 'falta');
console.log(mal ? `\n${mal} de ${n} MAL` : `\n${n} bien`); process.exit(mal ? 1 : 0);
