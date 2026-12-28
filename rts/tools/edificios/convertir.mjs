/**
 * Arma los edificios y sus pinturas (public/edificios).
 *   node tools/edificios/convertir.mjs [EFE ASC comun] [--solo centro,pista] [--sin-pinturas]
 * Por cada juego (los dos bandos y lo común) salen tres archivos: un .json con todas las mallas (binario comprimido y en base64) y dos .webp con las pinturas en
 * pedazos de 256, de a dos por fila: _c el color y _m los datos (rojo aspereza, verde dónde va el color del bando, azul luz). Las pinturas se repiten sobre las paredes, por eso alcanzan.
 * Con --solo no se graba nada: sirve para mirar cuentas.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FACCIONES } from '../../../shooter/src/facciones/index.js';
import { ASC, COMUN, EFE, L, pinta } from './pintura.mjs';
import { Casa } from './casa.mjs';
import { arma } from './armas.mjs';
import { PLANOS as pEFE } from './efe.mjs';
import { PLANOS as pASC } from './asc.mjs';
import { PLANOS as pComun } from './comun.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), SALIDA = path.resolve(AQUI, '../../public/edificios'), COLUMNAS = 2, TOPE = { centro: 6000 };
const arg = process.argv.slice(2), op = (n) => { const i = arg.indexOf('--' + n); return i < 0 ? null : arg[i + 1] ?? true; }, solo = op('solo')?.split(','), tmp = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'edificios-'));
const JUEGOS = { comun: [COMUN, pComun], EFE: [EFE, pEFE], ASC: [ASC, pASC] }, pide = arg.filter((a) => JUEGOS[a]);

/** Lugar de cada pintura: primero las comunes, después las del bando y al final las dos armas. La vista corre el número al juntar los juegos. */
const NC = Object.keys(COMUN).length + 1;                // la última común es «bando»: los escombros y la grúa también llevan color
const capasComunes = Object.fromEntries([...Object.entries(COMUN), ['bando', ASC.bando]].map(([k, [tam]], i) => [k, { i, tam }]));
const capasDe = (T) => ({ ...capasComunes, ...Object.fromEntries(Object.entries(T).map(([k, [tam]], i) => [k, { i: NC + i, tam }])) });

function guardar(nombre, modelos, capas) {
  const b = []; let largo = 0; const bloque = (a) => { const r = (4 - (largo % 4)) % 4; if (r) { b.push(Buffer.alloc(r)); largo += r; } const o = largo, B = Buffer.from(a.buffer, a.byteOffset, a.byteLength); b.push(B); largo += B.length; return o; }, red = (v) => +v.toFixed(4), J = { capas, modelos: {} };
  for (const [k, M] of Object.entries(modelos)) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], u0 = [1e9, 1e9], u1 = [-1e9, -1e9]; M.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); M.U.forEach((v, i) => { u0[i & 1] = Math.min(u0[i & 1], v); u1[i & 1] = Math.max(u1[i & 1], v); });
    const e = hi.map((v, i) => Math.max(1e-6, v - lo[i])), ue = u1.map((v, i) => Math.max(1e-6, v - u0[i])), v = M.P.length / 3; if (v > 65535) throw new Error(k + ': demasiados vértices');
    J.modelos[k] = { v, i: M.I.length, grueso: M.grueso, lo: lo.map(red), e: e.map(red), uv: [...u0, ...ue].map(red), caja: [M.lo.map(red), M.hi.map(red)], partes: M.partes, bocas: M.bocas, retro: M.retro ?? 0.35, bloques: [bloque(Uint16Array.from(M.P, (x, i) => Math.round(((x - lo[i % 3]) / e[i % 3]) * 65535))), bloque(Int8Array.from(M.N, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 127))), bloque(Uint16Array.from(M.U, (x, i) => Math.round(((x - u0[i & 1]) / ue[i & 1]) * 65535))), bloque(M.D), bloque(Uint16Array.from(M.I))] };
  }
  let c = Buffer.from(JSON.stringify(J)); c = Buffer.concat([c, Buffer.alloc((4 - (c.length % 4)) % 4, 32)]); const pre = Buffer.alloc(8); pre.write('MGE1', 0, 'latin1'); pre.writeUInt32LE(c.length, 4);
  const z = JSON.stringify({ gzip: zlib.gzipSync(Buffer.concat([pre, c, ...b]), { level: 9 }).toString('base64') }); fs.mkdirSync(SALIDA, { recursive: true }); fs.writeFileSync(path.join(SALIDA, nombre + '.json'), z); return z.length;
}
/** Junta las pinturas en una hoja de dos columnas. */
function hoja(nombre, P) {
  const f = Math.ceil(P.length / COLUMNAS), W = COLUMNAS * L, H = f * L, sale = []; for (const [k, s, q, achica] of [['c', 'c', 90, ''], ['d', 'm', 85, '2']]) {
    const B = Buffer.alloc(W * H * 3, 128); P.forEach((z, n) => { const x = (n % COLUMNAS) * L, y = Math.floor(n / COLUMNAS) * L; for (let j = 0; j < L; j++) for (let i = 0; i < L * 3; i++) B[((y + j) * W + x) * 3 + i] = Math.round(Math.max(0, Math.min(1, z[k][j * L * 3 + i])) * 255); });
    const e = path.join(tmp, 'hoja'), g = path.join(SALIDA, `${nombre}_${s}.webp`); fs.mkdirSync(SALIDA, { recursive: true }); fs.writeFileSync(e, B); execFileSync('python3', [path.join(AQUI, 'hojas.py'), e, g, W, H, q, ...(achica ? [achica] : [])].map(String)); sale.push(fs.statSync(g).size);
  } return sale;
}

let total = 0; for (const j of pide.length ? pide : Object.keys(JUEGOS)) {
  const [pinturas, planos] = JUEGOS[j], capas = j === 'comun' ? capasComunes : capasDe(pinturas), t0 = performance.now(), modelos = {}, armas = {};
  if (j !== 'comun') for (const t of ['mg', 'obus']) armas[t] = arma(j, t, FACCIONES[j].piezas[t].boca[0]);
  const na = NC + Object.keys(pinturas).length;
  for (const [k, f] of Object.entries(planos)) {
    if (solo && !solo.includes(k)) continue; const p = new Casa(capas); let retro;
    f(p, { arma: (t, [x, y, z], e) => { const A = armas[t], ej = [x + A.eje[0] * e, y, z + A.eje[2] * e]; retro = FACCIONES[j].piezas[t].retro * e; capas['_' + t] = { i: na + (t === 'mg' ? 0 : 1), tam: 1 }; p.pone('_' + t, { tono: 1.38 }); p.ajusta = false; const base = p.partes.length; p.partes.push({ k: 1, p: ej, eje: 1, v: 1 }, { k: 2, p: ej, eje: 1, v: 1 });
      const id = Array.from(A.H, (h, i) => { p.hueso = h ? base + h - 1 : 0; const q = [0, 1, 2].map((c) => A.P[i * 3 + c] * e), n = p.v([x + q[0], y + q[1], z + q[2]], [A.U[i * 2], A.U[i * 2 + 1]]); p.N.splice(n * 3, 3, ...A.N.slice(i * 3, i * 3 + 3)); return n; }); p.hueso = 0;
      for (let t3 = 0; t3 < A.I.length; t3 += 3) p.t(id[A.I[t3]], id[A.I[t3 + 1]], id[A.I[t3 + 2]], -1); p.boca((A.boca[0] - A.eje[0]) * e, y + A.boca[1] * e, (A.boca[2] - A.eje[2]) * e); } });
    // las bocas van desde el eje de la torreta, salvo el alto
    const M = p.arma(); if (retro) M.retro = retro; modelos[k] = M; const n = M.I.length / 3, mal = n > (TOPE[k] ?? 4000), cabe = Math.max(-M.lo[0], M.hi[0], -M.lo[2], M.hi[2]);
    console.log(`${j}_${k}: ${n} triángulos (${M.grueso / 3} sin lo fino), ${M.P.length / 3} v, alto ${M.hi[1].toFixed(1)}, medio lado ${cabe.toFixed(1)}, ${M.partes.length - 1} partes${mal ? '  << SE PASA' : ''}`);
  }
  if (solo) continue; const g = guardar(j, modelos, j === 'comun' ? NC : na + 2 - NC); let h = [0, 0]; if (!arg.includes('--sin-pinturas')) h = hoja(j, [...Object.values(pinturas).map((z) => pinta(z)), ...(j === 'comun' ? [pinta(ASC.bando)] : [armas.mg, armas.obus])]);
  total += g + h[0] + h[1]; console.log(`  ${j}: mallas ${(g / 1024) | 0} KB, color ${(h[0] / 1024) | 0} KB, datos ${(h[1] / 1024) | 0} KB · ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
if (!solo) console.log(`en total ${(total / 1048576).toFixed(2)} MB`); fs.rmSync(tmp, { recursive: true, force: true });
