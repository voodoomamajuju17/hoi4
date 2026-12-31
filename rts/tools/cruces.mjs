/**
 * Mide un cruce: computadora contra computadora, cada una con la ley que se le diga, y la misma semilla jugada de los dos lados.
 *   node tools/cruces.mjs A B [opciones]
 *   node tools/cruces.mjs EFE NAS --n 40 --en efe-nas.txt            // dos facciones, 40 partidas, 20 de cada lado
 *   node tools/cruces.mjs COMUN+puntas=2 COMUN --n 80                 // la misma ley con el general corrido: lo que va después de cada «+» pisa a su `m` (MANERA y caracter, en estratega.js)
 *   node tools/cruces.mjs EFE+gesto=0 NAS                             // el botón quieto: `gesto` y `nivel` son de la computadora, no del general
 *   node tools/cruces.mjs NAS+solo=1 COMUN                           // su ventaja y nada más (src/nucleo/propio/ventajas.js): sin su poder, y anda con las diez, tengan o no la ley hecha
 *   node tools/cruces.mjs EFE+solo=2 COMUN                           // el control: la ley común con el general de ésa. Si solo ya gana, lo que mide solo=1 no son los números
 *   node tools/cruces.mjs ESC COMUN --con pruebas/propio/escudo.mjs   // una ley que no está en src/nucleo/propio/index.js: el archivo la suma a LEYES
 *   node tools/cruces.mjs --cuenta efe-nas.txt otro.txt               // sólo la cuenta de lo que ya se jugó, sin jugar nada
 *
 *   --n 40          partidas; van de a pares, la misma semilla con los lados cambiados: así el mapa y la suerte del general les tocan a los dos
 *   --en ARCHIVO    un renglón por partida terminada, y se suma al final. Se corta cuando se quiera y se sigue con la misma línea, o con un --n más grande: las que ya están no se vuelven a jugar. Sin esto, se cuenta y no queda nada
 *                   cada renglón dice con qué reglas se jugó: si cambió algo del núcleo, o el archivo de --con, las de antes quedan pero no se cuentan ni se mezclan. Los números sueltos del general (+clave=valor) van en el nombre
 *   --procesos 2    cuántas a la vez · --desde 1: la primera semilla · --tope 60: a los cuántos minutos se deja sin ganador · --siempre: sin el modo con facciones (las reglas públicas, sin tregua ni círculo)
 * Las partidas largas (más de unas pocas) van en segundo plano, con `nice`: nice -n 10 node tools/cruces.mjs … > salida.txt 2>&1 &
 *
 * Qué dice: cuánto gana la primera, con su error; cuánto de cada lado; por qué se ganó (voltear los Centros, los cinco pueblos, se retiró); la duración mediana y cuántas entran en la meta de 25 a 38 minutos;
 * qué hizo cada una por partida, y cuándo pasó de etapa; cuánto usó su gesto (desde cuándo, cada cuánto, qué verbo), y cuántos asaltos a algo cuidado hizo y cuántos por dos lados.
 * El error es el de una moneda (95 de cada 100 veces la verdad cae ahí adentro): con 40 partidas, unos 15 puntos para cada lado; con 80, 11; con 200, 7. Con menos de eso de diferencia no hay nada que decir.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { fork } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { marca } from './marca.mjs'; import { TABLA, SOLAS, ley as leySola } from '../src/nucleo/propio/ventajas.js';
const mm = (s) => (s === null || s === undefined ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`), media = (L) => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0), medio = (L) => { const S = L.slice().sort((a, b) => a - b), k = S.length >> 1; return !S.length ? null : S.length & 1 ? S[k] : (S[k - 1] + S[k]) / 2; };

/** `EFE+puntas=2+gesto=0` → { ley, puesto }. Lo que no es número, sí ni no se deja como texto. */
export function lee(s) { const [ley, ...L] = s.split('+'), puesto = {}; if (!/^[A-Z]{3,5}$/.test(ley)) throw new Error(`no entiendo «${s}»: va la ley y, si hace falta, +clave=valor`); for (const q of L) { const [, k, v] = /^(\w+)=(.+)$/.exec(q) ?? []; if (!k) throw new Error(`no entiendo «${q}» en «${s}»`); puesto[k] = v === 'si' ? true : v === 'no' ? false : Number.isFinite(+v) ? +v : v; } return { ley, puesto }; }

/* ---------------------------------------------------------------- jugar una */
/** La ventaja sola de una facción entra a la lista con otro nombre: así puede jugar contra la suya de verdad. */
const sola = (LEYES, ley, como) => { if (!Object.hasOwn(SOLAS, ley)) throw new Error(`${ley} no está en ventajas.js: hay ${Object.keys(SOLAS).join(' ')}`); const k = ley + (como === 2 ? 'G' : 'S'), { general, etapas } = TABLA[ley]; LEYES[k] = como === 2 ? leySola(k, { general, etapas }) : SOLAS[ley]; return k; };
const mapas = new Map();
/**
 * Una partida entera. `L`: qué juega cada lado, [izquierda, derecha]. Devuelve lo que se anota: quién ganó, por qué, cuándo, y qué hizo cada uno.
 * `mira(P)`, una vez por paso, para el que quiera ver algo más.
 */
export async function juega(L, { semilla, tope = 3600, siempre = false, mira = null }) {
  const [{ estepa }, { nace }, { LEYES }, { T, TIPOS }] = await Promise.all(['mapa.js', 'repeticion.js', 'propio/index.js', 'datos.js'].map((f) => import(new URL('../src/nucleo/' + f, import.meta.url)))); await import(new URL('../src/nucleo/estratega.js', import.meta.url));
  const q = L.map(lee).map(({ ley, puesto: { solo, ...puesto } }) => ({ ley: solo ? sola(LEYES, ley, solo) : ley, puesto })), cual = 1 + (semilla % 3), M = mapas.get(cual) ?? (mapas.set(cual, estepa(cual)), mapas.get(cual)); for (const { ley } of q) if (ley !== 'COMUN' && !Object.hasOwn(LEYES, ley)) throw new Error(`no hay ninguna ley ${ley}: hay ${['COMUN', ...Object.keys(LEYES)].join(' ')}. Con +solo=1, su ventaja sola: ${Object.keys(TABLA).join(' ')}`);
  // el mismo orden que main.js: la partida, la computadora de la derecha, y después la de la izquierda. Una sigla sin ley juega con la común
  const P = nace({ semilla: semilla * 7919 + 13, bandos: q.map(({ ley }) => ({ fac: ley === 'COMUN' ? 'XXX' : ley })), nivel: q[1].puesto.nivel ?? 2, modo: 'base', mapa: cual, marca: 'cruce', cuando: 0, propio: siempre ? 0 : 1 }, { mapa: M }); if (q[1].puesto.gesto === 0) P.ias[0].gesto = 0;
  P.computadora(0, { nivel: q[0].puesto.nivel ?? 2, gesto: q[0].puesto.gesto ?? 1 }); const E = [0, 1].map((b) => P.ias.find((c) => c.bando === b)); q.forEach(({ puesto: { nivel, gesto, ...m } }, b) => Object.assign(E[b].m, m));
  const G = [0, 1].map(() => ({ n: 0, no: 0, desde: null, hueco: 0, ult: 0, v: {} })), orden = P.orden; P.orden = (b, o) => { const si = orden.call(P, b, o); if (o.q === 'propio') { const g = G[b]; if (si) { g.n++; g.desde ??= Math.round(P.t); g.hueco = Math.max(g.hueco, Math.round(P.t - g.ult)); g.ult = P.t; g.v[o.v] = (g.v[o.v] ?? 0) + 1; } else g.no++; } return si; };
  const vivos = (P, b) => { const m = {}; for (const i of [...P.lista[b].subarray(0, P.cuantas[b]), ...P.edis[b]]) if (P.tipo[i] !== T.pueblo) m[TIPOS[P.tipo[i]]] = (m[TIPOS[P.tipo[i]]] ?? 0) + 1; return m; }, alos = {}, pasa = [[], []]; while (!P.fin && P.t < tope) { P.paso(); P.eventos.length = 0; mira?.(P); for (const b of [0, 1]) if (P.eco[b].et - 1 > pasa[b].length) pasa[b].push(Math.round(P.t)); if (P.n % 6000 === 0) alos[P.t / 60] = [0, 1].map((b) => [Math.round(P.pesa(b)), P.pueblos.filter((p) => P.bando[p] === b).length, P.eco[b].et, vivos(P, b)]); }
  return { gana: P.fin?.gana ?? -1, por: P.fin?.por ?? 'tope', t: Math.round(P.t), pesa: [0, 1].map((b) => Math.round(P.pesa(b))), pueblos: [0, 1].map((b) => P.pueblos.filter((p) => P.bando[p] === b).length), bajas: P.bajas.slice(), centros: [0, 1].map((b) => P.edis[b].filter((e) => P.tipo[e] === T.centro).length), gesto: G.map(({ ult, ...g }) => ({ ...g, hueco: Math.max(g.hueco, g.n ? Math.round(P.t - ult) : 0) })), hizo: E.map((e) => ({ ...e.hizo })), hechas: P.eco.map((S) => ({ ...S.hechas })), pasa, junta: P.eco.map((S) => Math.round(S.juntado.c + S.juntado.h + S.juntado.l)), roto: P.eco.map((S) => Math.round(S.roto)), mej: P.eco.map((S) => ({ ...S.mej })), alos, huella: P.huella() };
}

/* ---------------------------------------------------------------- la cuenta */
/** El error de una moneda tirada `n` veces que salió `p`: de dónde a dónde, a 95 de cada 100 (Wilson). */
export function entre(p, n) { if (!n) return [0, 1]; const z = 1.96, c = (p + (z * z) / (2 * n)) / (1 + (z * z) / n), d = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n); return [Math.max(0, c - d), Math.min(1, c + d)]; }
const CASAS = ['centro', 'vivienda', 'huerta', 'deposito', 'cuartel', 'fabrica', 'arsenal', 'pista', 'templo'], cien = (v) => `${(100 * v).toFixed(0)}`;
/** Los renglones de un cruce, en palabras. `R`: lo que se anotó, todas del mismo A contra B. */
export function dice(R) {
  if (!R.length) return 'ninguna partida todavía'; const { A, B } = R[0], [NA, NB] = A === B ? [`${A} a la izquierda`, `${A} a la derecha`] : [A, B], n = R.length, lado = (r) => (r.ladoA === 0 ? 0 : 1), gA = (r) => (r.gana < 0 ? 0.5 : r.gana === lado(r) ? 1 : 0), p = media(R.map(gA)), [a, b] = entre(p, n), S = [], dur = R.map((r) => r.t), de = (q, si) => { const m = {}; for (const r of R) if (si(r)) m[r.por] = (m[r.por] ?? 0) + 1; return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${v} ${{ centro: 'volteando los Centros', pueblos: 'por los cinco pueblos', rinde: 'porque el otro se retiró', tope: 'sin terminar' }[k] ?? k}`).join(', '); };
  S.push(`${NA} contra ${NB}: gana ${cien(p)} % de ${n} (entre ${cien(a)} y ${cien(b)})${Math.abs(p - 0.5) <= (b - a) / 2 ? ', que con estas partidas es lo mismo que empatar' : ''}`);
  if (A !== B) for (const l of [0, 1]) { const Q = R.filter((r) => lado(r) === l); if (Q.length) S.push(`  de la ${l ? 'derecha' : 'izquierda'}: ${cien(media(Q.map(gA)))} % de ${Q.length}`); }
  const par = new Map(); for (const r of R) { const k = r.semilla; par.set(k, [...(par.get(k) ?? []), r]); } let dos = 0, nada = 0, reparte = 0; for (const [, Q] of par) if (Q.length === 2) { const v = gA(Q[0]) + gA(Q[1]); if (v === 2) dos++; else if (v === 0) nada++; else reparte++; } if (dos + nada + reparte) S.push(`  de a pares, la misma semilla de los dos lados: ganó las dos en ${dos}, ninguna en ${nada}, y se repartieron en ${reparte}`);
  S.push(`  las que ganó ${NA}: ${de(1, (r) => gA(r) === 1) || 'ninguna'}`, `  las que ganó ${NB}: ${de(0, (r) => gA(r) === 0) || 'ninguna'}`); if (R.some((r) => r.gana < 0)) S.push(`  sin ganador: ${R.filter((r) => r.gana < 0).length}, y cuentan media para cada una`);
  S.push(`  duración: mediana ${mm(medio(dur))}, de ${mm(Math.min(...dur))} a ${mm(Math.max(...dur))}; ${R.filter((r) => r.t >= 1500 && r.t <= 2280).length} de ${n} entre 25:00 y 38:00`);
  for (const [K, q] of [[NA, 0], [NB, 1]]) {
    const de = (r) => r[`ladoA`] ^ q, G = R.map((r) => r.gesto[de(r)]), H = R.map((r) => r.hizo[de(r)] ?? {}), con = G.filter((g) => g.n), min = media(R.map((r, k) => (60 * G[k].n) / r.t)), v = {}; for (const g of G) for (const k in g.v) v[k] = (v[k] ?? 0) + g.v[k];
    const verbos = Object.entries(v).sort((x, y) => y[1] - x[1]).map(([k, c]) => `${k} ${(c / n).toFixed(1)}`).join(', '); if (con.length) S.push(`  el gesto de ${K}: ${min.toFixed(1)} por minuto, el primero a los ${mm(medio(con.map((g) => g.desde)))}, y lo más que pasó sin usarlo, ${mm(medio(con.map((g) => g.hueco)))} (medianas); en ${n - con.length} partidas, nunca. Por partida: ${verbos}. Le dijeron que no ${(media(G.map((g) => g.no))).toFixed(1)} veces`);
    const Z = R.filter((r) => r.hechas), de2 = (r) => r.ladoA ^ q, son = (...L) => media(Z.map((r) => L.reduce((t, k) => t + (r.hechas[de2(r)][k] ?? 0), 0))).toFixed(1); if (Z.length) S.push(`  lo que hizo ${K}, por partida: obreros ${son('obr')}, fusileros ${son('fus')}, antitanques ${son('at')}, exploradores ${son('exp')}, tanques ${son('tan')}, artillería ${son('art')}, naves ${son('nav')}, bestias ${son('bes')}, defensas ${son('nido', 'canon')}, otros edificios ${son(...CASAS)}; Villa, Ciudad y Meganación a los ${[0, 1, 2].map((k) => mm(medio(Z.map((r) => r.pasa[de2(r)][k]).filter((t) => t !== undefined)))).join(', ')} (medianas)`);
    const s = (k) => H.reduce((t, h) => t + (h[k] ?? 0), 0); if (s('asaltos')) S.push(`  los asaltos de ${K}: ${(s('asaltos') / n).toFixed(1)} por partida a algo cuidado${s('parte') ? `; se partió en dos ${s('parte')} veces: ${s('dos')} entraron juntas por los dos lados, en ${s('choque')} a una la agarraron antes y la otra le cayó de costado, en ${s('junta')} se volvieron a juntar por el camino, y ${s('suelta')} se dejaron por otra cosa` : ''}`);
    if (s('rodea') || s('rompe')) S.push(`  contra lo que estorba el paso, ${K}: ${(s('rodea') / n).toFixed(1)} rodeos y ${(s('rompe') / n).toFixed(1)} veces que fue a romperlo, por partida`);
  }
  return S.join('\n');
}

/* ---------------------------------------------------------------- repartir el trabajo */
const YO = fileURLToPath(import.meta.url), soy = process.argv[1] && resolve(process.argv[1]) === YO, clave = (r) => `${r.A} ${r.B} ${r.semilla} ${r.ladoA} ${!!r.siempre}`;
const unidas = (L) => [...new Map(L.map((r) => [`${clave(r)} ${r.marca}`, r])).values()];   // si dos corridas a la vez jugaron la misma, se cuenta una vez: da lo mismo cuál
const renglones = (f) => unidas(existsSync(f) ? readFileSync(f, 'utf8').split('\n').flatMap((l) => { try { return l.trim()[0] === '{' ? [JSON.parse(l)] : []; } catch { return []; } }) : []);   // el último puede haber quedado cortado por la mitad: ése se vuelve a jugar
if (soy && process.argv[2] === '--obrero') {
  // cada proceso pide una, la juega y la devuelve. Si el que reparte se cae, terminan la que tienen y se van solos
  process.on('disconnect', () => process.exit()); const con = JSON.parse(process.argv[3]); for (const f of con) await import(pathToFileURL(resolve(f)));
  process.on('message', async (x) => { try { const t = performance.now(), r = await juega(x.L, x); process.send({ ...r, tarda: Math.round((performance.now() - t) / 1000) }); } catch (e) { process.send({ falla: e.stack }); } }); process.send({ listo: true });
} else if (soy) {
  const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A.splice(i, 2)[1]; }, llave = (k) => { const i = A.indexOf(k); return i >= 0 && !!A.splice(i, 1); };
  if (llave('--cuenta')) { const T = new Map(); for (const r of unidas(A.flatMap(renglones))) { const k = `${r.A} ${r.B} ${!!r.siempre} ${r.marca}`; T.set(k, [...(T.get(k) ?? []), r]); } for (const R of T.values()) console.log(`${dice(R)}${R[0].siempre ? '\n  sin el modo con facciones' : ''}\n  versión ${R[0].marca ?? 'sin anotar'}\n`); process.exit(); }
  const n = +dato('--n', 40), en = dato('--en', null), cuantos = +dato('--procesos', 2), desde = +dato('--desde', 1), tope = 60 * +dato('--tope', 60), siempre = llave('--siempre'), con = []; for (let f; (f = dato('--con', null)); ) con.push(f); const [a, b] = A; if (!b || A.length > 2 || !(n > 0) || !(cuantos > 0) || !(tope > 0) || !Number.isInteger(desde)) { console.error('va así: node tools/cruces.mjs A B [--n 40] [--en archivo.txt] [--procesos 2]. Lo demás está arriba de todo en el archivo'); process.exit(1); } lee(a); lee(b);
  // con qué reglas se juega: las del núcleo (tools/marca.mjs), los números de la que juega con su ventaja sola, las de los archivos de --con y el tope. Lo que se jugó con otras no se mezcla: queda en el archivo, no se cuenta, y se vuelve a jugar
  const version = [await marca(), ...[a, b].map(lee).filter((q) => q.puesto.solo).map((q) => createHash('sha256').update(JSON.stringify(TABLA[q.ley])).digest('hex').slice(0, 6)), ...con.map((f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 6)), ...(tope === 3600 ? [] : [`tope${tope / 60}`])].join('-'), mia = (r) => r.A === a && r.B === b && !!r.siempre === siempre, todas = en ? renglones(en).filter(mia) : [], R = todas.filter((r) => r.marca === version), hechas = new Set(R.map(clave)), faltan = [];
  // una contra sí misma da igual de qué lado esté: cada partida, con su semilla
  for (let k = 0; k < n; k++) { const x = { A: a, B: b, semilla: desde + (a === b ? k : k >> 1), ladoA: a === b ? 0 : k & 1, siempre, marca: version }; if (!hechas.has(clave(x))) faltan.push(x); } const van = R.length + faltan.length;
  if (todas.length > R.length) console.log(`en ${en} hay ${todas.length - R.length} jugadas con otras reglas: no se cuentan (--cuenta las muestra aparte)`); if (R.length) console.log(`ya había ${R.length}; faltan ${faltan.length} de las ${n} que pediste${van > n ? `: en total van a ser ${van}` : ''}`);
  if (en && existsSync(en) && !/(^|\n)$/.test(readFileSync(en, 'utf8'))) appendFileSync(en, '\n');   // se cortó en la mitad de un renglón: que el que sigue no quede pegado
  let andan = 0, mal = 0, caen = 0; const cierra = () => { const T = en ? renglones(en).filter((r) => mia(r) && r.marca === version) : R; console.log('\n' + dice(T) + (mal ? `\n  y ${mal} que no se pudieron jugar: con la misma línea se prueban de nuevo` : '')); process.exitCode = mal ? 1 : 0; }; if (!faltan.length) cierra();
  const pone = () => {
    andan++; const H = fork(YO, ['--obrero', JSON.stringify(con)]); let x = null, vino = false; const otra = () => { x = faltan.shift(); if (x) H.send({ L: x.ladoA ? [b, a] : [a, b], semilla: x.semilla, tope, siempre }); else H.disconnect(); };
    H.on('message', (r) => {
      vino = true; if (r.falla) { mal++; console.log(`${x.semilla}${x.ladoA ? 'd' : 'i'}: FALLÓ\n${r.falla}`); if (++caen >= 3) { mal += faltan.length; faltan.length = 0; } }   // tres seguidas: no es la semilla, y las demás van a dar lo mismo
      else if (!r.listo) { caen = 0; const s = { ...x, ...r }; R.push(s); if (en) appendFileSync(en, JSON.stringify(s) + '\n'); console.log(`${R.length}/${van}  semilla ${x.semilla}${a === b ? '' : `, ${a} a la ${x.ladoA ? 'derecha' : 'izquierda'}`}: ${r.gana < 0 ? 'nadie' : r.gana === x.ladoA ? a : b}${a === b && r.gana >= 0 ? (r.gana ? ' (la derecha)' : ' (la izquierda)') : ''}, ${r.por}, ${mm(r.t)} (${r.tarda} s de máquina)`); } otra();
    });
    H.on('exit', (c) => { if (x || !vino) { mal++; console.log(x ? `un proceso se cortó (${c}) con la semilla ${x.semilla}` : `un proceso no arrancó (${c})`); if (vino && faltan.length) pone(); } if (!--andan) { if (!vino) mal += faltan.length; cierra(); } });
  }; for (let p = Math.min(cuantos, faltan.length); p > 0; p--) pone();
}
