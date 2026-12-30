// Mide partidas computadora contra computadora con cosas ya puestas al arrancar. No cambia el núcleo: pone todo con P.crea y P.eco entre arranca() y la computadora.
//   nice -n 15 node mide.mjs <casos separados por coma | todos> --n 16 --en salida.txt [--tregua 1|0] [--desde 1] [--tope 60] [--seg 100]
// --seg: se corta solo, limpio, pasados esos segundos; con la misma línea sigue donde estaba. Un renglón JSON por partida.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
const AJ_ = process.argv.indexOf('--aj'); if (AJ_ > 0) globalThis.AJ = JSON.parse(process.argv[AJ_ + 1]);   // corre un número de las tablas sin tocarlas
const RAIZ = '../../../../src/nucleo/';
const [{ estepa }, { Partida }, { F, T, TIPOS, UNI, EDI, LADO, CELDA }, { despliega }] = await Promise.all([import(RAIZ + 'mapa.js'), import(RAIZ + 'partida.js'), import(RAIZ + 'datos.js'), import(RAIZ + '../despliegue.js')]); await import(RAIZ + 'estratega.js');
import { CASOS } from './casos.mjs';

const mapas = new Map(), mapa = (k) => mapas.get(k) ?? (mapas.set(k, estepa(k)), mapas.get(k));
const PIE = ['fus', 'at'];
/** Pone lo que trae un bando. { tropa: {fus,at,exp,tan,art}, edis: {cuartel:1,nido:2,...}, et, obreros (de más), viv: 'justas'|n, caja: {c,h,l} de más, mej: {herr,armas} } */
export function viste(P, b, L = {}) {
  const B = P.mapa.bases[b], s = B.x < 0 ? 1 : -1, S = P.eco[b], pone = [], traidos = [];
  if (L.et) S.et = L.et; if (L.mej) Object.assign(S.mej, L.mej); for (const k in L.caja ?? {}) S.r[k] += L.caja[k];
  const lugar = (k, x0, z0, R = 60) => { let m = null, w = 1e9; for (let i = -R; i <= R; i += 3) for (let j = -R; j <= R; j += 3) { const x = x0 + i, z = z0 + j, d = i * i + j * j; if (d < w && libre(k, x, z)) { w = d; m = { x, z }; } } return m; };
  // con una celda libre alrededor de las que ya mira `cabe`, y sin tapar los campos ni la salida al frente
  const libre = (k, x, z) => { const p = P.ajusta(k, x, z), h = (LADO[k] * CELDA) / 2 + 4; if (Math.abs(p.z - B.z) < 6 + h - 4 && (p.x - B.x) * s > 0) return false;
    for (const e of P.edis[b]) if (Math.abs(P.x[e] - p.x) < h + F.radio[P.tipo[e]] && Math.abs(P.z[e] - p.z) < h + F.radio[P.tipo[e]]) return false;
    for (const c of P.campos) { if (c.sitio !== 'casa' + b) continue; const dx = B.x - c.x, dz = B.z - c.z, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((p.x - c.x) * dx + (p.z - c.z) * dz) / l2)); if (Math.hypot(p.x - c.x - dx * t, p.z - c.z - dz * t) < h + 5) return false; }
    const et = S.et; S.et = 4; const no = cabe(k, p.x, p.z); S.et = et; return !no; };
  const cabe = (k, x, z) => P.cabe(b, k, x, z), donde = { cuartel: [30, 22], fabrica: [32, -26], arsenal: [-24, -24], vivienda: [-30, 26], nido: [52, 0], canon: [54, 0], deposito: [0, 0], huerta: [-10, -20] };
  const E = { ...(L.edis ?? {}) }; let n = 0;
  for (const k in E) for (let q = 0; q < E[k]; q++) {
    let [u, v] = donde[k]; if (EDI[k].def) { const a = [-0.55, 0.55, -1.1, 1.1][n++ % 4]; u = 54 * Math.cos(a); v = 54 * Math.sin(a); }
    let x0 = B.x + s * u, z0 = B.z + v; if (k === 'deposito') { const c = P.campos.filter((c) => c.sitio === 'casa' + b)[q]; x0 = c.x; z0 = c.z; }
    const p = lugar(k, x0, z0); if (!p) { console.error('sin lugar para', k); continue; } P.crea(b, k, p.x, p.z); pone.push(k);
  }
  for (let j = 0; j < (L.obreros ?? 0); j++) { const i = P.crea(b, 'obr', B.x + s * 15, B.z + (j - 2) * 2.4, (s * Math.PI) / 2); if (i >= 0) P.aJuntar(i); }
  if (L.tropa) { const { art = 0, nav = 0, ...r } = L.tropa; traidos.push(...despliega(P, b, r)); for (let j = 0; j < art; j++) traidos.push(P.crea(b, 'art', B.x + s * 12, B.z + (j ? 8 : -8), (s * Math.PI) / 2)); }
  P._listas(); if (L.viv !== undefined) { let falta = L.viv === 'justas' ? Math.ceil((P.eco[b].pob + 6 - P.eco[b].cupo) / EDI.vivienda.pob) : L.viv; while (falta-- > 0) { const p = lugar('vivienda', B.x - s * 30, B.z + 26, 72); if (!p) { console.error('sin lugar para vivienda'); break; } P.crea(b, 'vivienda', p.x, p.z); } }
  P._listas(); return traidos.filter((i) => i >= 0).map((i) => ({ i, gen: P.gen[i], v: F.precio[P.tipo[i]], k: TIPOS[P.tipo[i]] }));
}
const obreros = (P, b) => { let n = 0; for (let a = 0; a < P.cuantas[b]; a++) if (P.tipo[P.lista[b][a]] === T.obr) n++; return n; };
export function arma(C, { semilla, ladoA, tregua, mapaN }) {
  const M = mapa(mapaN ?? 1 + (semilla % 3)), P = new Partida({ mapa: M, semilla: semilla * 7919 + 13, bandos: [{ fac: 'XXX' }, { fac: 'XXX' }], modo: 'base', propio: tregua ? 1 : 0 }); P.arranca();
  const L = ladoA ? [C.B, C.A] : [C.A, C.B], traidos = [0, 1].map((b) => viste(P, b, L[b])); P.computadora(1, { nivel: 2 }); P.computadora(0, { nivel: 2 }); return { P, L, traidos };
}
/** Lo traído por `b` no lo maneja la computadora: va derecho a la base del otro y pelea ahí hasta que cae o hasta que la parte que queda es menos que `hasta`; entonces vuelve a la computadora. */
export function asalta(P, b, Q, hasta, foco) {
  const suyos = new Map(Q.map((q) => [q.i, q.gen])), C = P.mapa.bases[1 - b], orden = P.orden, paso = P.paso, val = Q.reduce((s, q) => s + q.v, 0); let sigue = true; P.asalto = { fin: null, queda: null };
  P.orden = (q, o) => { if (sigue && q === b && o.ids) { const L = [...o.ids].filter((i) => !(suyos.has(i) && P.gen[i] === suyos.get(i))); if (!L.length) return true; o = { ...o, ids: L }; } return orden.call(P, q, o); };
  P.paso = () => { if (sigue && P.n % 100 === 0) { const V = Q.filter((q) => P.vivo[q.i] && P.gen[q.i] === q.gen), v = V.reduce((s, q) => s + (q.v * P.hp[q.i]) / P.hpMax[q.i], 0); if (v < hasta * val) { sigue = false; P.asalto.fin = Math.round(P.t); P.asalto.queda = Math.round(v); } else if (foco && V.some((q) => Math.hypot(P.x[q.i] - C.x, P.z[q.i] - C.z) < 75)) { const c = P.edis[1 - b].find((e) => P.tipo[e] === T.centro && P.vivo[e]), L = V.filter((q) => Math.hypot(P.x[q.i] - C.x, P.z[q.i] - C.z) < 110 && P.blanco[q.i] !== c).map((q) => q.i); if (c >= 0 && L.length) orden.call(P, b, { q: 'atacar', ids: L, blanco: c }); } else { const L = V.filter((q) => P.ord[q.i] === 0 && (Math.hypot(P.x[q.i] - C.x, P.z[q.i] - C.z) > 24 || P.blanco[q.i] < 0)).map((q) => q.i); if (L.length) orden.call(P, b, { q: 'avanzar', ids: L, x: C.x, z: C.z }); } } paso.call(P); };
}
export function juega(C, o) {
  const { P, traidos } = arma(C, o); if (o.asalto) asalta(P, o.ladoA, traidos[o.ladoA], o.asalto, o.foco); const alos = {}, etapas = [{}, {}], centroT = [], a = o.ladoA, t0 = performance.now(); const foto = () => [a, 1 - a].map((b) => [Math.round(P.pesa(b)), P.pueblos.filter((p) => P.bando[p] === b).length, P.eco[b].et, obreros(P, b), P.tropa[b], Math.round(P.eco[b].juntado.c + P.eco[b].juntado.h + P.eco[b].juntado.l)]);
  alos[0] = foto(); let primera = null, golpeCasa = [null, null]; const bases = P.mapa.bases;
  while (!P.fin && P.t < o.tope) { P.paso(); for (const e of P.eventos) { if (e.q === 'etapa') etapas[e.bando][e.et] = Math.round(P.t); else if (e.q === 'muere' && e.bando < 2 && !e.propio) { primera ??= Math.round(P.t); if (golpeCasa[e.bando] === null && F.edif[T[e.tipo]] && Math.hypot(e.x - bases[e.bando].x, e.z - bases[e.bando].z) < 110) golpeCasa[e.bando] = Math.round(P.t); } } P.eventos.length = 0; if (P.n % 1200 === 0) alos[Math.round(P.t / 60)] = foto(); }
  const vuelve = [a, 1 - a].map((b) => { const Q = traidos[b], v = Q.filter((q) => P.vivo[q.i] && P.gen[q.i] === q.gen); return { n: Q.length, quedan: v.length, val: Q.reduce((s, q) => s + q.v, 0), valQuedan: v.reduce((s, q) => s + q.v, 0) }; });
  const g = P.fin?.gana ?? -1; return { gana: g < 0 ? '-' : g === a ? 'A' : 'B', por: P.fin?.por ?? 'tope', t: Math.round(P.t), primera, golpeCasa: [golpeCasa[a], golpeCasa[1 - a]], etapas: [etapas[a], etapas[1 - a]], vuelve, asaltoFin: P.asalto ?? undefined, hechas: [a, 1 - a].map((b) => P.eco[b].hechas), perdidas: [a, 1 - a].map((b) => P.eco[b].perdidas), fin: foto(), alos, ms: Math.round(performance.now() - t0) };
}
import { pathToFileURL } from 'node:url';
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const X = process.argv.slice(2), dato = (k, si) => { const i = X.indexOf(k); return i < 0 ? si : X.splice(i, 2)[1]; }, n = +dato('--n', 16), en = dato('--en', null), tregua = +dato('--tregua', 1), desde = +dato('--desde', 1), tope = 60 * +dato('--tope', 60), seg = +dato('--seg', 1e9), asalto = +dato('--asalto', 0), aj = dato('--aj', ''), foco = +dato('--foco', 0), cual = X[0] === 'todos' ? Object.keys(CASOS) : X[0] === 'asaltos' ? Object.keys(CASOS).filter((k) => k.startsWith('a_')) : X[0].split(',');
  const hechas = new Set(en && existsSync(en) ? readFileSync(en, 'utf8').split('\n').filter((l) => l[0] === '{').map((l) => { const r = JSON.parse(l); return [r.caso, r.semilla, r.ladoA, r.tregua, r.asalto ?? 0, r.aj ?? '', r.foco ?? 0].join(); }) : []), t0 = performance.now(); let q = 0;
  // de a pares de semilla para todos los casos: si se corta, quedan parejos
  // si los dos traen lo mismo, dar vuelta los lados es la misma partida: ahí va otra semilla
  fuera: for (let k = 0; k < n; k++) for (const caso of cual) { const C = CASOS[caso]; if (!C) throw new Error('no hay caso ' + caso); const espejo = JSON.stringify(C.A) === JSON.stringify(C.B) && !asalto, o = espejo ? { semilla: desde + k, ladoA: 0, tregua, asalto } : { semilla: desde + (k >> 1), ladoA: k & 1, tregua, asalto }; if (hechas.has([caso, o.semilla, o.ladoA, tregua, asalto, aj, foco].join())) continue; if ((performance.now() - t0) / 1000 > seg) { console.log('cortado: falta'); break fuera; } const r = { caso, ...o, ...(aj ? { aj } : {}), ...(foco ? { foco } : {}), ...juega(C, { ...o, tope, foco }) }; q++; if (en) appendFileSync(en, JSON.stringify(r) + '\n'); console.log(caso, 's' + o.semilla, 'A' + o.ladoA, 'gana', r.gana, r.por, (r.t / 60).toFixed(1) + 'm', r.ms + 'ms'); }
  console.log('listas', q);
}
