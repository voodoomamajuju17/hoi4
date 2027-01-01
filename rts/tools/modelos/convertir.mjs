/**
 * Modelos del shooter -> versiones livianas para verlas desde arriba (public/unidades).
 *   node tools/modelos/convertir.mjs [EFE ASC ...] [--tipos fus,tan] [--sin-texturas] [--en carpeta]
 * Con «--en» sale en otro lado y public/unidades no se toca: para comparar antes de pisar.
 * De qué está hecho el obrero de cada facción y cuál es su bestia lo dice su archivo, facciones/<xxx>.mjs. También puede traer RETOCA = { nav: (p, n, color, hueso, datos) => ({ c }) o nada }: cambia el
 * color de un modelo del shooter en los puntos que quiera (p en metros, el frente a -z), para tapar una insignia que se parezca a una de verdad. `art` y `mg` valen también para las armas de los Cañones y los Nidos.
 * Y con INJERTA = { exp: { arma: (K) => {…}, piezas } } se le agrega o se le saca algo a un modelo que no es la bestia, con las mismas herramientas (injerto.mjs); sus `piezas` se suman a las de la ficha.
 * Y con UNICA = { k: 'cpi', arma: () => leer('mod:EFE_mecanizada@7.4'), piezas: { casco, torre, canon, boca, rueda }, tex: 'exp' }, la unidad que no tiene nadie más: `--tipos cpi`. `meta`, si no van 3000 y 1000 triángulos; `bando: (p, n, hueso) =>`, dónde va el color del bando, si no es atrás, en el techo. `arma` puede traer uno del mod (mod.mjs, con la carpeta en MOD), uno del shooter o uno armado con injerto.mjs.
 * No hace textura: se pinta con retazos de la hoja de `tex`, la del Tanque o la del Explorador, que ya bajó (prestar.mjs).
 * Por cada facción y tipo sale un .json (binario comprimido y en base64) con dos niveles de malla y sus poses, y por cada juego de texturas tres .webp de 512.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import { FACCIONES } from '../../../shooter/src/facciones/index.js';
import { LISTA } from '../../src/facciones/index.js';
import { leer, pose, MODELOS, qGira } from './leer.mjs';
import { ordenar, posar, reducir, soldar, usar, vestir, visibles } from './reducir.mjs';
import { acomodar, moldes, pesar } from './desplegar.mjs';
import { Arbol, cerrarHoja, hornear, nuevaHoja } from './hornear.mjs';
import { marca } from './marca.mjs';
import { apoyo } from './apoyo.mjs';
import { abre, quejas } from './medir.mjs';
import { REPOSO, armar, centrar, pinturas, ropa } from './obrero.mjs';
import { Injerto } from './injerto.mjs';
import { prestar, retazos } from './prestar.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), EN = process.argv.indexOf('--en'), SALIDA = EN > 0 ? path.resolve(process.argv[EN + 1]) : path.resolve(AQUI, '../../public/unidades');
const PROPIO = {}; for (const f of LISTA) PROPIO[f] = await import(`./facciones/${f.toLowerCase()}.mjs`);
export const DE = { fus: 'asalto', at: 'antitanque', exp: 'explorador', tan: 'tanque', art: 'obus', nav: 'nave', bes: 'bestia', obr: 'obrero' };
/** Triángulos de cerca y de lejos. */
const LADO = 512;
const META = { fus: [1400, 450], at: [1400, 450], exp: [5600, 1900], tan: [6000, 2200], art: [4200, 1500], nav: [4600, 1700], bes: [6000, 2600], obr: [1900, 700] }, UNICA = [3000, 1000];

const arg = process.argv.slice(2), op = (n) => { const i = arg.indexOf('--' + n); return i < 0 ? null : arg[i + 1] ?? true; };
const facs = arg.filter((a) => LISTA.includes(a)), tipos = op('tipos')?.split(',') ?? Object.keys(DE), tmp = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'unidades-'));

/* ------------------------------------------------------------------ poses */
let _grabar;
async function grabarSoldado(fac, cls, reposo = null) {
  if (!_grabar) {
    const f = path.join(tmp, 'grabar.mjs');
    await esbuild.build({ entryPoints: [path.join(AQUI, 'grabar.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: f, nodePaths: [path.resolve(AQUI, '../../node_modules')], logLevel: 'warning' });
    _grabar = await import(pathToFileURL(f));
  }
  return reposo ? _grabar.grabarObrero(MODELOS, fac, cls, reposo) : _grabar.grabar(MODELOS, fac, cls);
}

/** Partes de un vehículo: 0 tren de rodaje, 1 casco, 2 torreta, 3 cañón (o los dos, con `canon2`), 4 lo que retrocede. */
function partes(M, P) {
  const de = (h, n) => { for (let i = h; i >= 0; i = M.huesos[i].p) if (M.huesos[i].n === n) return true; return false; };
  const atras = [P.culata, ...(P.retros ?? [])].filter(Boolean);
  return M.huesos.map((_, i) => (atras.some((n) => de(i, n)) ? 4 : [P.canon, P.canon2].some((n) => n && de(i, n)) ? 3 : P.torre && de(i, P.torre) ? 2 : !P.casco || de(i, P.casco) ? 1 : 0));
}

/** El clip de marcha del vehículo como cuadros de { q, t } por hueso; lo que mueve el juego (torreta, cañón, casco) queda en reposo. */
function marcha(M, P, vuela) {
  const c = M.clips.move, fijos = new Set([P.torre, P.canon, P.canon2, P.culata, P.casco, ...(P.retros ?? [])].filter(Boolean)), quieto = (n) => fijos.has(n) || /^(tramo|cabeza|muzzle|boca_|mast|scan|optic)/.test(n);
  if (!c) return { L: [pose(M)], avance: 1 };
  const n = c.f - 1, paso = Math.max(1, Math.round(n / 32)), L = [];
  for (let f = 0; f < n; f += paso) L.push(pose(M, 'move', f, quieto));
  // metros por ciclo: giro de una rueda por su radio (en las aéreas el ciclo va por reloj)
  let a = 0; const i = c.q.indexOf(M.idx[P.rueda]);
  if (!vuela && i >= 0) { const m = c.q.length; for (let f = 0; f < n; f++) { let d = 0, l = 0, e = 0; for (let k = 0; k < 4; k++) { const x = c.Q[(f * m + i) * 4 + k], y = c.Q[((f + 1) * m + i) * 4 + k]; d += x * y; l += x * x; e += y * y; } a += 2 * Math.acos(Math.min(1, Math.abs(d) / Math.sqrt(l * e))); } a *= M.mundo[M.idx[P.rueda]].t[1]; }
  if (P.paso) a = P.paso * n;                            // los que caminan: metros por cuadro del clip
  return { L, avance: vuela ? 1 : Math.max(0.05, a) };
}
/** Cuadros sueltos -> un solo arreglo, con giros vecinos del mismo lado. */
function cinta(L) {
  const nb = L[0].length, D = new Float32Array(L.length * nb * 7);
  L.forEach((Z, f) => Z.forEach((h, i) => { const o = (f * nb + i) * 7; let q = h.q, g = 1; if (f) { let d = 0; for (let k = 0; k < 4; k++) d += q[k] * D[o - nb * 7 + k]; if (d < 0) g = -1; } else if (q[3] < 0) g = -1; D.set([q[0] * g, q[1] * g, q[2] * g, q[3] * g, ...h.t], o); }));
  return D;
}

/* ------------------------------------------------------------------ guardar */
function guardar(nombre, cab, niveles, poses) {
  const b = []; let largo = 0; const bloques = {};
  const bloque = (k, a) => { const r = (4 - (largo % 4)) % 4; if (r) { b.push(Buffer.alloc(r)); largo += r; } bloques[k] = [largo, a.length, a.constructor.name.replace('Array', '').toLowerCase()]; const B = Buffer.from(a.buffer, a.byteOffset, a.byteLength); b.push(B); largo += B.length; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], u0 = [1e9, 1e9], u1 = [-1e9, -1e9];
  for (const G of niveles) { G.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); G.U.forEach((v, i) => { u0[i & 1] = Math.min(u0[i & 1], v); u1[i & 1] = Math.max(u1[i & 1], v); }); }
  const esc = hi.map((v, k) => Math.max(1e-6, v - lo[k])), ue = u1.map((v, k) => Math.max(1e-6, v - u0[k]));
  niveles.forEach((G, k) => {
    const n = G.P.length / 3, h = new Uint8Array(n * 3);
    bloque('p' + k, Uint16Array.from(G.P, (v, i) => Math.round(((v - lo[i % 3]) / esc[i % 3]) * 65535)));
    bloque('n' + k, Int8Array.from(G.N, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127)));
    bloque('u' + k, Uint16Array.from(G.U, (v, i) => Math.round(((v - u0[i & 1]) / ue[i & 1]) * 65535)));
    for (let i = 0; i < n; i++) h.set([G.H[i * 2], G.H[i * 2 + 1], Math.round(G.W[i] * 255)], i * 3);
    bloque('h' + k, h); bloque('i' + k, Uint16Array.from(G.I));
  });
  const nb = poses.huesos, N = poses.datos.length / 7, q = new Int16Array(N * 4), t = new Int16Array(N * 3); let mt = 1e-6;
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) mt = Math.max(mt, Math.abs(poses.datos[i * 7 + 4 + k]));
  for (let i = 0; i < N; i++) { for (let k = 0; k < 4; k++) q[i * 4 + k] = Math.round(poses.datos[i * 7 + k] * 32767); for (let k = 0; k < 3; k++) t[i * 3 + k] = Math.round((poses.datos[i * 7 + 4 + k] / mt) * 32767); }
  bloque('q', q); bloque('t', t);
  const red = (v) => +v.toFixed(5), J = { nombre, ...cab, lo: lo.map(red), esc: esc.map(red), uv: [...u0, ...ue].map(red), niveles: niveles.map((G) => ({ v: G.P.length / 3, t: G.I.length / 3 })), huesos: nb, cuadros: N / nb, mt: red(mt), bloques };
  let c = Buffer.from(JSON.stringify(J)); c = Buffer.concat([c, Buffer.alloc((4 - (c.length % 4)) % 4, 32)]);
  const pre = Buffer.alloc(8); pre.write('MGU1', 0, 'latin1'); pre.writeUInt32LE(c.length, 4);
  const z = zlib.gzipSync(Buffer.concat([pre, c, ...b]), { level: 9 });
  fs.mkdirSync(SALIDA, { recursive: true }); fs.writeFileSync(path.join(SALIDA, nombre + '.json'), JSON.stringify({ gzip: z.toString('base64') }));
  return z.length * 4 / 3;
}

/* ------------------------------------------------------------------ una unidad */
/** Lugar de cada malla en la hoja de 512: arriba la de cerca, abajo la de lejos. Los dos infantes comparten hoja. */
const LUGAR = { fus: [[0, 0, 512, 188], [0, 188, 512, 68]], at: [[0, 256, 512, 188], [0, 444, 512, 68]] }, ENTERA = [[0, 0, 512, 380], [0, 380, 512, 132]];

/** Texturas originales en flotante: color lineal con el tono de la tropa, relieve y datos. */
function texturas(tex, tono) {
  const r = {}; for (const s of ['c', 'n', 'm']) { const f = path.join(tmp, 'ent'); const L = +execFileSync('python3', [path.join(AQUI, 'texturas.py'), 'leer', tex.startsWith('mod:') ? (tex.slice(4).replace(/_diff(use)?\.dds$/, (d, u) => ({ c: d, n: '_normal.dds', m: u ? '_specular.dds' : '_spec.dds' })[s])) : path.isAbsolute(tex) ? `${tex}_${s}.webp` : path.join(MODELOS, `${tex}_${s}.webp`), f, s === 'c' && tono ? tono.join() : '-'], { encoding: 'utf8' }), b = fs.readFileSync(f); r[s] = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); r['l' + s] = L; }
  return r;
}

/** Qué pintura tenía cada cara de una malla liviana: se la busca en la original con un rayo, en cuatro lugares de la cara. En sRGB. */
function pintura(M, O, arbol, G) {
  const cat = new Map(), T = (z) => { if (!cat.has(z)) cat.set(z, texturas(M.mat ? M.mats[z].tex : M.tex, M.mat ? M.mats[z].tono ?? [1, 1, 1] : [1, 1, 1])); return cat.get(z); }, s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), D = [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]];
  return (t) => {
    const V = [0, 1, 2].map((e) => [0, 1, 2].map((k) => G.P[G.I[t * 3 + e] * 3 + k])), a = [0, 1, 2].map((k) => V[1][k] - V[0][k]), b = [0, 1, 2].map((k) => V[2][k] - V[0][k]), n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n0) || 1, n = n0.map((v) => v / l), c = [0, 0, 0]; let w = 0;
    for (const [u, v] of D) {
      const p = [0, 1, 2].map((k) => V[0][k] + a[k] * u + b[k] * v), d = arbol.rayo(p[0] + n[0] * 0.12, p[1] + n[1] * 0.12, p[2] + n[2] * 0.12, -n[0], -n[1], -n[2], 0.5, null); if (d < 0) continue; const I = [0, 1, 2].map((k) => O.I[d * 3 + k]), g = [1 - arbol.u - arbol.v, arbol.u, arbol.v], z = O.mat ? O.mat[d] : 0; let q;
      if (typeof M.mats?.[z] === 'function') q = M.mats[z](p, n).c; else { const X = T(z), f = [0, 1].map((k) => { const v = g.reduce((s, y, i) => s + y * O.U[I[i] * 2 + k], 0); return Math.min(X.lc - 1, Math.floor((((v % 1) + 1) % 1) * X.lc)); }), o = (f[1] * X.lc + f[0]) * 3; q = [X.c[o], X.c[o + 1], X.c[o + 2]]; } w++; for (let k = 0; k < 3; k++) c[k] += s(Math.max(0, q[k]));
    } return w ? c.map((v) => v / w) : [0.2, 0.2, 0.2];
  };
}

async function unidad(fac, tipo, hoja) {
  const unica = PROPIO[fac].UNICA?.k === tipo ? PROPIO[fac].UNICA : null; if (!unica && !DE[tipo]) throw new Error(`${fac} no tiene ningún ${tipo}`);
  const { OBRERO, BESTIA, RETOCA, INJERTA } = PROPIO[fac], obr = tipo === 'obr', cuerpo = obr ? OBRERO.cuerpo ?? 'asalto' : DE[tipo], bes = tipo === 'bes' ? BESTIA : INJERTA?.[tipo], M = unica ? (unica.arma.length ? Injerto.hace(unica.arma) : unica.arma()) : bes?.arma ? Injerto.hace(bes.arma) : leer(fac + '_' + cuerpo), inf = tipo === 'fus' || tipo === 'at' || obr, nav = tipo === 'nav', P = { ...(!unica && (tipo !== 'bes' || !bes?.arma) && FACCIONES[fac].piezas[DE[tipo]]), ...bes?.piezas, ...unica?.piezas }, t0 = performance.now(); if (P.paso) P.casco ??= 'body';
  let G = M.mat ? M : soldar({ ...M, I: M.I[0] }), poses, clips, cab, dib, grupo, cosas = null; const viste = obr && ropa(M, OBRERO); if (obr) { const A = armar(M, G, OBRERO); G = A.G; M.huesos = A.huesos; cosas = new Set(A.H); }
  const entera = G;
  const arr = M.huesos.map((_, i) => { if (cosas?.has(i)) return 1; for (let h = i; h >= 0; h = M.huesos[h].p) if (h === M.idx.chest) return 1; return 0; }), pt = inf ? arr : partes(M, P);
  if (inf) {
    poses = await grabarSoldado(fac, cuerpo, obr ? REPOSO : null); clips = poses.clips;
    dib = (obr ? [clips.quieto.i, clips.camina.i + 5, clips.corre.i + 12, clips.carga_c.i, clips.carga_h.i, clips.carga_l.i + 8, clips.trabaja.i + 6, clips.trabaja.i + 20, clips.martilla.i, clips.martilla.i + 12, clips.muere.i + 38, clips.vuela.i + 38] : [clips.apunta.i, clips.rodilla.i, clips.corre.i, clips.corre.i + 12, clips.quieto.i, clips.muere.i + 38, clips.vuela.i + 38]).map((f) => Array.from({ length: poses.huesos }, (_, h) => { const o = (f * poses.huesos + h) * 7; return { q: poses.datos.subarray(o, o + 4), t: poses.datos.subarray(o + 4, o + 7) }; }));
    cab = { clase: 'infanteria', partes: arr, clips, boca: poses.boca, arma: M.idx.gun, ...(obr && { cosas: [...cosas] }) };
  } else {
    const { L, avance } = marcha(M, P, nav), piv = (h) => (h ? M.mundo[M.idx[h]].t : [0, 0, 0]), punto = (p) => { if (typeof p === 'string') return M.mundo[M.idx[p]].t; const b = M.mundo[M.idx[p[0]]], v = qGira(b.q, p.slice(1)); return v.map((x, k) => x + b.t[k]); };
    poses = { huesos: M.huesos.length, datos: cinta(L) }; clips = { marcha: { i: 0, n: L.length, fps: 24, ciclo: true, avance } };
    dib = [0, 0.25, 0.5, 0.75].map((k) => L[Math.floor(k * L.length)]); grupo = (t) => (pt[G.H[G.I[t * 3] * 2]] >= 2 ? 1 : 0);
    cab = { clase: nav ? 'aerea' : 'vehiculo', partes: pt, clips, torre: piv(P.torre), canon: piv(P.canon), casco: piv(P.casco), alza: P.alza ?? 0, retro: P.retro ?? 0.42, resorte: P.resorte ?? [55, 7, 1], bocas: (P.boca ?? []).map(punto), pods: (P.pods ?? []).map(punto), gira: !!P.torre, apoyo: tipo === 'tan' || tipo === 'exp' || ((tipo === 'bes' || unica) && P.rueda) ? apoyo(M, pt) : null };
  }
  const antes = G.I.length / 3, ver = (g, cuenta) => visibles(g, dib.map((Z) => posar(g, Z)), grupo && ((t) => (pt[g.H[g.I[t * 3] * 2]] >= 2 ? 1 : 0)), { cuenta }); G = usar(G, ver(G));
  const visto = G.I.length / 3, N = [], caja = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; G.P.forEach((v, i) => { if (cosas?.has(G.H[Math.floor(i / 3) * 2])) return; caja[0][i % 3] = Math.min(caja[0][i % 3], v); caja[1][i % 3] = Math.max(caja[1][i % 3], v); });
  const T = hoja && !unica && !M.mat && texturas(M.tex, inf ? FACCIONES[fac].soldado.tono : [1, 1, 1]), arbol = (hoja || unica) && new Arbol(entera.P, entera.I), dato = [], mats = !hoja || unica ? [] : obr ? [{ ...T, retoca: viste }, ...pinturas(OBRERO).slice(1)] : M.mat ? M.mats.map((z) => (typeof z === 'function' ? z : { ...texturas(z.tex, z.tono), retoca: z.retoca })) : RETOCA?.[tipo] ? [{ ...T, retoca: RETOCA[tipo] }] : [];
  // qué piezas se pintan entre sí: en los vehículos, cada hueso lo suyo; en los soldados, el arma aparte y cada miembro por su lado
  const miembro = M.huesos.map((h, i) => (!inf || cosas?.has(i) ? i + (inf ? 10 : 0) : /gun|carg/.test(h.n) ? 1 : /^(ua|la)R/.test(h.n) ? 2 : /^(ua|la)L/.test(h.n) ? 3 : /R$/.test(h.n) ? 4 : /L$/.test(h.n) ? 5 : 0));
  const ajena = unica && texturas(path.join(SALIDA, fac + '_' + unica.tex), null), R_ = unica && retazos(ajena, unica.retazos), bando = unica && (unica.bando ?? ((p, n, h) => n[1] > 0.5 && pt[h] === 1 && p[2] > caja[1][2] * 0.5 && p[2] < caja[1][2] * 0.85));
  (unica ? unica.meta ?? UNICA : META[tipo]).forEach((m, k) => {
    const R = reducir(entera, Math.min(m, visto), ver, { minimo: k ? 0.0012 : 0.0002, queda: (h) => !inf && pt[h] >= 3 }), [x0, y0, w, h] = (LUGAR[tipo] ?? ENTERA)[k]; let area = 0; const areas = []; for (let t = 0; t < R.I.length; t += 3) { const [a, b, c] = R.I.subarray(t, t + 3), e = [0, 1, 2].map((q) => R.P[b * 3 + q] - R.P[a * 3 + q]), f = [0, 1, 2].map((q) => R.P[c * 3 + q] - R.P[a * 3 + q]); areas.push(Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2); area += areas.at(-1); }
    if (unica) {
      const pinta = pintura(M, entera, arbol, R), medio = (t) => [0, 1, 2].map((q) => (R.P[R.I[t * 3] * 3 + q] + R.P[R.I[t * 3 + 1] * 3 + q] + R.P[R.I[t * 3 + 2] * 3 + q]) / 3), mira = (t) => { const [a, b, c] = R.I.subarray(t * 3, t * 3 + 3), e = [0, 1, 2].map((q) => R.P[b * 3 + q] - R.P[a * 3 + q]), f = [0, 1, 2].map((q) => R.P[c * 3 + q] - R.P[a * 3 + q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
      const Z = prestar(R, { color: pinta, esBando: (t) => bando(medio(t), mira(t), R.H[R.I[t * 3] * 2]), R: R_, T: ajena, tal: unica.tal }), V = ordenar(vestir(R, Z.uv, 40)); dato.push(`${Z.tonos} tonos, ${Z.bando} caras del bando`); for (let i = 0; i < V.U.length; i++) V.U[i] /= LADO; N.push(V); return;
    }
    const celda = Math.sqrt(area / (w * h * 0.6)), Ms = moldes(R, celda, celda * Math.min(w * 0.5, h * 0.9));
    // más puntos de textura para lo que se ve desde la altura del juego
    const ve = new Float64Array(areas.length), D3 = inf ? dib : [dib[0]], nv = 8 * 2 * D3.length; visibles(R, D3.map((Z) => posar(R, Z)), inf ? undefined : (t) => (pt[R.H[R.I[t * 3] * 2]] >= 2 ? 1 : 0), { alturas: [38, 55], lados: 8, R: 360, cuenta: ve }); pesar(Ms, areas, (t) => ve[t] / nv / areas[t] / 0.42);
    const { escala, uv } = acomodar(Ms, { x0, y0, w, h }, 1), V = ordenar(vestir(R, uv, inf ? 62 : 40));
    if (hoja) { const f = hornear(hoja, V, entera, arbol, T, { alcance: (inf ? 0.03 : 0.1) * (k ? 1.7 : 1), rincon: inf ? 0.3 : 1.1, grupo: (b) => miembro[b], marca: marca(tipo, M, pt, caja, P), fuerzaRincon: inf ? 0.75 : 0.85, mats }); dato.push(`${Ms.length} moldes, ${escala | 0} p/m, falla ${(f * 100).toFixed(1)} %`); }
    for (let i = 0; i < V.U.length; i++) V.U[i] /= LADO; N.push(V);
  });
  if (obr) centrar(N, poses, [...cosas]);
  const peso = guardar(fac + '_' + tipo, { fac, tipo, tex: fac + '_' + (unica?.tex ?? { fus: 'inf', at: 'inf' }[tipo] ?? tipo), caja: caja.map((c) => c.map((v) => +v.toFixed(3))), ...cab }, N, poses);
  const mal = quejas(abre(SALIDA, fac + '_' + tipo)); if (mal.length) { console.error('  MAL ' + mal.join('\n  MAL ')); process.exitCode = 1; }   // caños enteros y herramientas en la mano
  console.log(`${fac}_${tipo}: ${antes} -> se ven ${visto} -> ${N.map((g, k) => `${g.I.length / 3} (${g.P.length / 3} v${dato[k] ? ', ' + dato[k] : ''})`).join(' / ')} · ${M.huesos.length} huesos · ${(peso / 1024) | 0} KB · ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

for (const fac of facs.length ? facs : LISTA) {
  const hojas = {}, pinta = !arg.includes('--sin-texturas');
  for (const tipo of tipos) { const k = tipo === 'at' || tipo === 'fus' ? 'inf' : tipo; if (pinta && DE[tipo]) hojas[k] ??= nuevaHoja(LADO, 2); await unidad(fac, tipo, hojas[k]); }
  for (const k in hojas) {
    const { D, lleno } = cerrarHoja(hojas[k]), f = path.join(tmp, 'sal'); fs.writeFileSync(f, Buffer.from(D.buffer));
    console.log('  ' + execFileSync('python3', [path.join(AQUI, 'texturas.py'), 'guardar', f, path.join(SALIDA, fac + '_' + k), String(LADO)], { encoding: 'utf8' }).trim() + ` · hoja llena ${(lleno * 100) | 0} %`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
