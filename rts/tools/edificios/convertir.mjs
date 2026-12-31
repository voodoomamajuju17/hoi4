/**
 * Arma los edificios y sus pinturas (public/edificios).
 *   node tools/edificios/convertir.mjs [EFE ASC comun …] [--solo centro,pista] [--sin-pinturas] [--en carpeta]
 * Los planos y las pinturas de cada facción están en su archivo (efe.mjs, asc.mjs, fcu.mjs…): PLANOS, un plano por edificio, y PINTURAS. Mientras a una le falten planos se convierte
 * igual con los que haya, y en el juego el resto va con los de otra (ver src/vista/modelosedi.js).
 * Por cada juego (cada facción y lo común) salen tres archivos: un .json con todas las mallas (binario comprimido y en base64) y dos .webp con las pinturas en
 * pedazos de 256, de a dos por fila: _c el color y _m los datos (rojo aspereza, verde dónde va el color del bando, azul luz). Las pinturas se repiten sobre las paredes, por eso alcanzan.
 * Si además exporta PROPIOS, los edificios que sólo salen con las reglas de cada una, van en XXX_p.json, con las mismas pinturas: así el juego de siempre baja lo de siempre.
 * `mar` es lo del agua (mar.mjs): sale en public/campo/mar.json, sin hojas, porque se pinta con las comunes y, el remate de cada facción, con las de ella.
 * Con --solo no se graba nada: sirve para mirar cuentas. Con --solo y --en se graban ésos solos en esa carpeta, para sacarles una foto (foto.cjs) sin tocar public/.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FACCIONES } from '../../../shooter/src/facciones/index.js';
import { LISTA, PRESTA } from '../../src/facciones/index.js';
import { COMUN, L, pinta } from './pintura.mjs';
import { Casa } from './casa.mjs';
import { arma } from './armas.mjs';
import { PLANOS as pComun } from './comun.mjs';
import { PLANOS as pMar, remate } from './mar.mjs';
import { MUEVE } from './casa.mjs';
import { TOPE, quejas } from './reglas.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), COLUMNAS = 2;
const arg = process.argv.slice(2), op = (n) => { const i = arg.indexOf('--' + n); return i < 0 ? null : arg[i + 1] ?? true; }, SALIDA = path.resolve(op('en') ?? path.join(AQUI, '../../public/edificios')), graba = !op('solo') || !!op('en'), solo = op('solo')?.split(','), tmp = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'edificios-'));
const JUEGOS = { comun: [COMUN, pComun] }, RETOCA = {}, REMATES = {}; for (const f of LISTA) { const { PINTURAS, PLANOS, PROPIOS, REMATE } = await import(`./${f.toLowerCase()}.mjs`); JUEGOS[f] = [PINTURAS, PLANOS, PROPIOS ?? {}]; if (REMATE) REMATES[f] = remate(REMATE); RETOCA[f] = (await import(`../modelos/facciones/${f.toLowerCase()}.mjs`)).RETOCA; }
JUEGOS.mar = [COMUN, pMar];
const pide = arg.filter((a) => JUEGOS[a]);
/** Lo del agua: el Astillero entra en lo que un edificio común; los barcos de guerra, en lo suyo; el resto son piezas sueltas. Y todo junto, en KB: es peso de cualquier partida con agua. */
const MAR = { astillero: 4000, crucero: 2200, escolta: 1500, submarino: 900, pieza: 900, kb: 160 };

/** Lugar de cada pintura: primero las comunes, después las de la facción y al final las armas que use. La vista corre el número al juntar los juegos. */
const NC = Object.keys(COMUN).length;
const capasComunes = Object.fromEntries(Object.entries(COMUN).map(([k, [tam]], i) => [k, { i, tam }]));
const capasDe = (T) => ({ ...capasComunes, ...Object.fromEntries(Object.entries(T).map(([k, [tam]], i) => [k, { i: NC + i, tam }])) });

function guardar(nombre, modelos, capas) {
  const b = []; let largo = 0; const bloque = (a) => { const r = (4 - (largo % 4)) % 4; if (r) { b.push(Buffer.alloc(r)); largo += r; } const o = largo, B = Buffer.from(a.buffer, a.byteOffset, a.byteLength); b.push(B); largo += B.length; return o; }, red = (v) => +v.toFixed(4), J = { capas, modelos: {} };
  for (const [k, M] of Object.entries(modelos)) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], u0 = [1e9, 1e9], u1 = [-1e9, -1e9]; M.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); M.U.forEach((v, i) => { u0[i & 1] = Math.min(u0[i & 1], v); u1[i & 1] = Math.max(u1[i & 1], v); });
    const e = hi.map((v, i) => Math.max(1e-6, v - lo[i])), ue = u1.map((v, i) => Math.max(1e-6, v - u0[i])), v = M.P.length / 3; if (v > 65535) throw new Error(k + ': demasiados vértices');
    J.modelos[k] = { ...(M.de ? { de: M.de } : {}), v, i: M.I.length, grueso: M.grueso, lo: lo.map(red), e: e.map(red), uv: [...u0, ...ue].map(red), caja: [M.lo.map(red), M.hi.map(red)], partes: M.partes, bocas: M.bocas, retro: M.retro ?? 0.35, bloques: [bloque(Uint16Array.from(M.P, (x, i) => Math.round(((x - lo[i % 3]) / e[i % 3]) * 65535))), bloque(Int8Array.from(M.N, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 127))), bloque(Uint16Array.from(M.U, (x, i) => Math.round(((x - u0[i & 1]) / ue[i & 1]) * 65535))), bloque(M.D), bloque(Uint16Array.from(M.I))] };
  }
  let c = Buffer.from(JSON.stringify(J)); c = Buffer.concat([c, Buffer.alloc((4 - (c.length % 4)) % 4, 32)]); const pre = Buffer.alloc(8); pre.write('MGE1', 0, 'latin1'); pre.writeUInt32LE(c.length, 4);
  const z = JSON.stringify({ gzip: zlib.gzipSync(Buffer.concat([pre, c, ...b]), { level: 9 }).toString('base64') }); const a = path.join(SALIDA, nombre + '.json'); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, z); return z.length;
}
/** Junta las pinturas en una hoja de dos columnas. */
function hoja(nombre, P) {
  const f = Math.ceil(P.length / COLUMNAS), W = COLUMNAS * L, H = f * L, sale = []; for (const [k, s, q, achica] of [['c', 'c', 90, ''], ['d', 'm', 85, '2']]) {
    const B = Buffer.alloc(W * H * 3, 128); P.forEach((z, n) => { const x = (n % COLUMNAS) * L, y = Math.floor(n / COLUMNAS) * L; for (let j = 0; j < L; j++) for (let i = 0; i < L * 3; i++) B[((y + j) * W + x) * 3 + i] = Math.round(Math.max(0, Math.min(1, z[k][j * L * 3 + i])) * 255); });
    const e = path.join(tmp, 'hoja'), g = path.join(SALIDA, `${nombre}_${s}.webp`); fs.mkdirSync(SALIDA, { recursive: true }); fs.writeFileSync(e, B); execFileSync('python3', [path.join(AQUI, 'hojas.py'), e, g, W, H, q, ...(achica ? [achica] : [])].map(String)); sale.push(fs.statSync(g).size);
  } return sale;
}

let total = 0; for (const j of pide.length ? pide : Object.keys(JUEGOS)) {
  const [pinturas, planos, propios = {}] = JUEGOS[j], esMar = j === 'mar', capas = j === 'comun' || esMar ? capasComunes : capasDe(pinturas), t0 = performance.now(), modelos = {}, suyos = {}, armas = {};
  if (!Object.keys(planos).length) { console.log(`${j}: todavía sin planos`); continue; }
  const na = NC + Object.keys(pinturas).length;
  for (const [donde, k, f, suyas = capas, de] of [...Object.entries(planos).map((q) => [modelos, ...q]), ...Object.entries(propios).map((q) => [suyos, ...q]), ...(esMar ? LISTA.filter((q) => REMATES[q]).map((q) => [modelos, 'astillero_' + q, REMATES[q], capasDe(JUEGOS[q][0]), q]) : [])]) {
    if (solo && !solo.includes(k)) continue; const p = new Casa(suyas); let retro;
    f(p, { arma: (t, [x, y, z], e) => { const A = (armas[t] ??= arma(j, t, FACCIONES[j].piezas[t].boca[0], RETOCA[j]?.[t === 'obus' ? 'art' : t])), ej = [x + A.eje[0] * e, y, z + A.eje[2] * e]; retro = FACCIONES[j].piezas[t].retro * e; capas['_' + t] = { i: na + Object.keys(armas).indexOf(t), tam: 1 }; p.pone('_' + t, { tono: 1.38 }); p.ajusta = false; const base = p.partes.length; p.partes.push({ k: 1, p: ej, eje: 1, v: 1 }, { k: 2, p: ej, eje: 1, v: 1 });
      const id = Array.from(A.H, (h, i) => { p.hueso = h ? base + h - 1 : 0; const q = [0, 1, 2].map((c) => A.P[i * 3 + c] * e), n = p.v([x + q[0], y + q[1], z + q[2]], [A.U[i * 2], A.U[i * 2 + 1]]); p.N.splice(n * 3, 3, ...A.N.slice(i * 3, i * 3 + 3)); return n; }); p.hueso = 0;
      for (let t3 = 0; t3 < A.I.length; t3 += 3) p.t(id[A.I[t3]], id[A.I[t3 + 1]], id[A.I[t3 + 2]], -1); p.boca((A.boca[0] - A.eje[0]) * e, y + A.boca[1] * e, (A.boca[2] - A.eje[2]) * e); } });
    // las bocas van desde el eje de la torreta, salvo el alto
    const M = p.arma(); if (retro) M.retro = retro; if (de) M.de = de; donde[k] = M; const n = M.I.length / 3, mal = j === 'comun' ? (n > 4000 ? ['se pasa de 4000 triángulos'] : []) : esMar ? (n > (MAR[k] ?? MAR.pieza) ? ['se pasa de ' + (MAR[k] ?? MAR.pieza) + ' triángulos'] : []) : quejas(k, { tris: n, alto: M.hi[1], lo: M.lo, hi: M.hi, clases: M.partes.map((q) => MUEVE[q.k]), bocas: M.bocas.length }), cabe = Math.max(-M.lo[0], M.hi[0], -M.lo[2], M.hi[2]);
    console.log(`${j}${donde === suyos ? '_p' : ''}_${k}: ${n} triángulos (${M.grueso / 3} sin lo fino), ${M.P.length / 3} v, alto ${M.hi[1].toFixed(1)}, medio lado ${cabe.toFixed(1)}, ${M.partes.length - 1} partes${mal.length ? '  << MAL: ' + mal.join('; ') : ''}`); if (mal.length) process.exitCode = 1;
  }
  if (!graba) continue; const nc = j === 'comun' || esMar ? NC : na + Object.keys(armas).length - NC, g = guardar(esMar && !op('en') ? '../campo/mar' : j, modelos, nc), gp = Object.keys(suyos).length ? guardar(j + '_p', suyos, nc) : 0; let h = [0, 0]; if (!arg.includes('--sin-pinturas') && !esMar) h = hoja(j, [...Object.values(pinturas).map((z) => pinta(z)), ...Object.values(armas)]);
  const faltan = j === 'comun' || esMar ? [] : Object.keys(JUEGOS[PRESTA][1]).filter((k) => !modelos[k]); if (faltan.length) console.log(`  ${j}: sin plano propio, van con los de ${PRESTA}: ${faltan.join(', ')}`);
  if (esMar) { if (g / 1024 > MAR.kb) { console.log(`  mar  << MAL: ${(g / 1024) | 0} KB (tope ${MAR.kb})`); process.exitCode = 1; } } else if (j !== 'comun') for (const [que, v, tope] of [['pinturas', Object.keys(pinturas).length, TOPE.pinturas], ['KB de mallas', (g / 1024) | 0, TOPE.mallas], ['KB de lo propio', (gp / 1024) | 0, TOPE.propios], ['KB de color', (h[0] / 1024) | 0, TOPE.color]]) if (v > tope) { console.log(`  ${j}  << MAL: ${v} ${que} (tope ${tope})`); process.exitCode = 1; }
  total += g + gp + h[0] + h[1]; console.log(`  ${j}: mallas ${(g / 1024) | 0} KB${gp ? ` y ${(gp / 1024) | 0} de lo propio` : ''}, color ${(h[0] / 1024) | 0} KB, datos ${(h[1] / 1024) | 0} KB · ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
if (graba) console.log(`en total ${(total / 1048576).toFixed(2)} MB`); fs.rmSync(tmp, { recursive: true, force: true });
