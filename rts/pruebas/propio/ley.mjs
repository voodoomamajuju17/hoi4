/**
 * Las pruebas que son iguales para todas las facciones: si una ley las pasa, no rompe la partida, ni la repetición, ni las reglas de todas (CONTRATO.md, partes 7 y 11).
 *   node pruebas/propio/ley.mjs            la de mentira, la común con el modo prendido y todas las que haya en `src/nucleo/propio/index.js`
 *   node pruebas/propio/ley.mjs EFE NRE    ésas
 * La que tenga verbos difíciles de acertar al voleo puede dejar `pruebas/propio/XXX.mjs` con `export const ejemplos = (P, b, azar) => [{ v, ids, … }]`: órdenes que alguna vez tienen que salir bien. Con `q` puede ser una de siempre: la que levanta lo que el verbo necesita.
 * Y si un verbo pide algo que en quince minutos de manotazos no se junta nunca (fama, un rato de calma), además `export const pone = (P, b) => { … }`: deja la partida lista para ese verbo. Se juega aparte (2b), con las mismas revisiones; sin `pone`, el verbo que no salió es un error.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { performance } from 'node:perf_hooks';
import { vale, resumen, estepa, pon } from '../base.mjs'; import { Partida } from '../../src/nucleo/partida.js'; import '../../src/nucleo/estratega.js'; import { F, T, TIPOS, UNI, EDI, MEJORAS } from '../../src/nucleo/datos.js'; import { Azar } from '../../src/nucleo/azar.js';
import { nace, Cinta, Repite, lee, escribe, acomoda } from '../../src/nucleo/repeticion.js'; import { LEYES, leyDe } from '../../src/nucleo/propio/index.js'; import { COMUN } from '../../src/nucleo/propio/comun.js'; import { TREGUA, CIRCULO, CIRCULO_DE, TIROS, MOTIVOS, limpia, vivos, recorre } from '../../src/nucleo/propio/reglas.js'; import { VECES, TODAS, ejemplos, pone } from './mentira.mjs';

const mapa = estepa(1), con = { mapa }, lista = (P, b) => Array.from(P.lista[b].subarray(0, P.cuantas[b])), lejos = (a, b, c, d) => Math.sqrt((a - c) ** 2 + (b - d) ** 2);
const cab = (a, b, semilla, nivel = 2) => ({ semilla, bandos: [{ fac: a }, { fac: b }], nivel, modo: 'base', propio: 1, mapa: mapa.semilla, marca: 'ley', cuando: 0 });
const HOY = ['nada', 'c', 'h', 'l', 'etapa', 'maximo', 'unico', 'ya', 'cola', 'cupo', 'lejos', 'terreno', 'campo', 'ocupado', 'tope', 'sincampo', 'aparte', 'sindescarga', 'tapa'];

/* ---------------------------------------------------------------- lo que tiene que cerrar siempre */
function cierra(P) {
  const m = P.mapa.medio, gente = new Map(), suben = new Map();
  for (let i = 0; i < P.tope; i++) if (P.vivo[i]) {
    const n = TIPOS[P.tipo[i]]; for (const k of ['x', 'z', 'hp', 'hpMax', 'giro', 'v', 'carga', 'vence', 'freno']) if (!Number.isFinite(P[k][i])) return `${n} con ${k} ${P[k][i]}`; if (P.hp[i] > P.hpMax[i] * 1.0001 || P.hp[i] <= 0) return `${n} con ${P.hp[i]} de vida`; if (Math.abs(P.x[i]) > m || Math.abs(P.z[i]) > m) return `${n} afuera del mapa`;
    const o = P.oficio[i], e = P.tarea[i]; if (!F.edif[P.tipo[i]]) { if (!!P.fuera[i] !== (o === 3 || o === 5)) return `${n} con oficio ${o} y fuera ${P.fuera[i]}`; if (o === 3) gente.set(e, (gente.get(e) ?? 0) + 1); if (o === 5) { if (!P.vivo[e] || P.gen[e] !== P.genTarea[i]) return `${n} subido a algo que ya no está`; suben.set(e, (suben.get(e) ?? 0) + 1); } }
    if (P.campoDe_[i] >= 0 && P.campos[P.campoDe_[i]].quien[P.puesto[i]] !== i) return `${n} dice que trabaja donde no lo tienen anotado`; if (P.freno[i] < 0 || P.freno[i] > 2 || (P.visto[i] !== 0 && P.visto[i] < 4)) return `${n} con freno ${P.freno[i]} y visto ${P.visto[i]}`;
  }
  for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { if (P.gente[i] !== (gente.get(i) ?? 0)) return `${TIPOS[P.tipo[i]]} dice que esconde a ${P.gente[i]} y son ${gente.get(i) ?? 0}`; if (P.suben[i] !== (suben.get(i) ?? 0)) return `${TIPOS[P.tipo[i]]} dice que lleva a ${P.suben[i]} y son ${suben.get(i) ?? 0}`; }
  for (const [j, c] of P.campos.entries()) { const n = c.quien.filter((i) => i >= 0).length; if (n !== c.g || c.g > c.lug || c.quien.length > c.lug) return `campo ${j} con ${c.g} anotados, ${n} de verdad y ${c.lug} lugares`; if (!(c.q >= 0)) return `campo ${j} con ${c.q}`; }
  for (const S of P.eco) for (const k of ['c', 'h', 'l']) if (!(S.r[k] >= -0.001) || !Number.isFinite(S.juntado[k])) return `una caja con ${S.r[k]} de ${k}`;
  const U = new Map(), mas = (f) => f && U.set(f, (U.get(f) ?? 0) + 1), G = new Set(); for (let i = 0; i < P.tope; i++) { if (P.manda[i]) G.add(P.manda[i]); for (const p of P.pendientes[i]) if (p.o) G.add(p.o); mas(P.flujo[i]); } for (const o of G) for (let c = 0; c < 2; c++) { mas(o.campo[c]); mas(o.nuevos[c]); } for (const f of P.nav.campos) if (f.refs !== (U.get(f) ?? 0)) return `un campo de flujo dice ${f.refs} y lo usan ${U.get(f) ?? 0}`;
  return guardable(P.propio) || guardable(P.restos) || guardable(P.mal);
}
/** Lo que guarda una ley se copia para volver atrás y entra en la huella: ni funciones, ni clases, ni `NaN`. */
function guardable(v, por = 'propio') {
  if (v === null || ['string', 'boolean', 'undefined'].includes(typeof v) || ArrayBuffer.isView(v)) return ''; if (typeof v === 'number') return Number.isNaN(v) ? `NaN en ${por}` : ''; if (typeof v !== 'object') return `${typeof v} en ${por}`;
  if (v instanceof Map || v instanceof Set) { for (const x of v instanceof Map ? [...v.keys(), ...v.values()] : v) { const m = guardable(x, por + '.map'); if (m) return m; } return ''; } if (!Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype) return `una clase en ${por}`; for (const k of Object.keys(v)) { const m = guardable(v[k], `${por}.${k}`); if (m) return m; } return '';
}
/** Todo el estado en un número, no sólo lo que entra en la huella: para ver si preguntar cambió algo. */
const NO = new Set(['nav', 'mapa', 'rej', 'ley', 'ias', 'manda', 'flujo', 'grupos', 'pendientes', 'no', 'noEn', 'noDatos', 'luego', 'celdas', 'eventos']);
function foto(P) { let h = P.huella() ^ P.eventos.length; const mete = (v) => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }; for (const k of Object.keys(P)) { const v = P[k]; if (NO.has(k) || typeof v === 'function') continue; if (ArrayBuffer.isView(v)) { const n = v.length === 1024 ? P.tope : v.length > 5000 ? 0 : v.length; for (let i = 0; i < n; i++) mete(Math.round(v[i] * 1024) | 0); } else recorre(v, mete); } return h >>> 0; }

/* ---------------------------------------------------------------- las reglas de todas, mirando desde afuera */
/** Mira una partida paso a paso: que en la tregua nadie pierda vida, que nadie construya ni aparezca en la casa del otro, que nadie despida al que le están tirando, que un mal momento se avise a los dos. Junta lo que encuentra en `mal`. */
function vigila(P) {
  const mal = [], hp = new Float32Array(1024), gen = new Uint16Array(1024), dice = (q) => { if (mal.length < 5 && !mal.includes(q)) mal.push(q); }, B = P.mapa.bases, visto = [new Set(), new Set()], dos = new Set(), orden = P.orden; let e0 = 0;
  const casa = (i) => { const b = P.bando[i], R = CIRCULO_DE[TIPOS[P.tipo[i]]] ?? CIRCULO; return b < 2 && lejos(P.x[i], P.z[i], B[1 - b].x, B[1 - b].z) < R - 0.1; };
  // adentro de la cinta: así ve también las que manda la computadora, y lo que pasa con cada una
  P.orden = (b, o) => { const k = P.eventos.length, si = orden.call(P, b, o); for (let j = k; j < P.eventos.length; j++) { const e = P.eventos[j]; if (e.q === 'muere' && e.propio && !EDI[e.tipo] && P.t - P.golpeT[e.id] < TIROS) dice(`${o.q} ${o.v ?? ''} se llevó un ${e.tipo} al que le tiraron hace ${(P.t - P.golpeT[e.id]).toFixed(1)} s`); } return si; };
  gen.set(P.gen); hp.set(P.hp); return { mal, mira() {
    if (P.eventos.length < e0) e0 = 0; const E = P.eventos.slice(e0), sale = new Set(E.filter((e) => e.q === 'sale').map((e) => e.id)); e0 = P.eventos.length;
    if (P.t < TREGUA) { for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.gen[i] === gen[i] && P.hp[i] < hp[i] - 1e-3) dice(`en la tregua (${P.t.toFixed(1)} s) un ${TIPOS[P.tipo[i]]} perdió vida`); for (const e of E) if (e.q === 'muere' && !e.propio) dice(`en la tregua cayó un ${e.tipo}`); for (const p of P.pueblos) if (P.bando[p] !== 2) dice('en la tregua alguien tomó un pueblo'); }
    for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.gen[i] !== gen[i] && casa(i) && P.tipo[i] !== T.pueblo) dice(`${F.edif[P.tipo[i]] ? 'puso' : 'le apareció'} un ${TIPOS[P.tipo[i]]} adentro de la casa del otro`); gen.set(P.gen); hp.set(P.hp);
    for (const b of [0, 1]) { const M = new Set(P.mal[b].map((m) => m.clave)); for (const k of M) if (!visto[b].has(k)) { const A = E.filter((e) => e.q === 'aviso' && e.clave === k && e.mal); if (![0, 1].every((q) => A.some((e) => e.bando === q))) dice(`el mal momento ${k} no se avisó a los dos`); dos.add(k); } visto[b] = M; }
    if (P.eventos.length > 2000) { P.eventos.length = 0; e0 = 0; }
  } };
}

/* ---------------------------------------------------------------- una mano que manda al voleo */
const KS = [...Object.keys(UNI), ...Object.keys(EDI), 'etapa', ...Object.keys(MEJORAS), 'ya', 'no', 'todo', 'leg'], RES = ['c', 'h', 'l'];
function alVoleo(P, b, A, ejemplo) {
  const uno = (L) => L[A.entero(L.length)], L = lista(P, b), algunos = (p) => L.filter(() => A.num() < p), B = P.mapa.bases[b], cerca = A.num() < 0.7, x = cerca ? B.x + A.entre(-80, 80) : A.entre(-280, 280), z = cerca ? B.z + A.entre(-80, 80) : A.entre(-280, 280), H = P.ley[b].hace, V = Object.keys(H), q = A.num(), cola = A.num() < 0.3; let v;
  if (V.length && q < 0.35) {
    if (ejemplo && A.num() < 0.6) { const E = ejemplo(P, b, A); if (E.length) return { q: 'propio', ...uno(E) }; } const l = H[(v = uno(V))].lleva.toLowerCase(), o = { q: 'propio', v }, todos = [...P.edis[0], ...P.edis[1], ...P.edis[2], ...L, ...lista(P, 1 - b)];
    if (l.includes('i')) o.ids = algunos(A.num() < 0.5 ? 0.1 : 0.6); if (l.includes('p')) { o.x = x; o.z = z; } if (l.includes('l')) { o.x2 = x + A.entre(-30, 30); o.z2 = z + A.entre(-30, 30); } if (l.includes('b')) o.blanco = uno(todos); if (l.includes('k')) o.k = A.num() < 0.5 ? A.entero(4) : uno(KS); if (l.includes('n')) o.n = A.entero(12); return o;
  }
  const O = algunos(0.4), E = P.edis[b], otro = [...P.edis[1 - b], ...P.edis[2], ...lista(P, 1 - b)];
  return q < 0.46 ? { q: 'construir', ids: O.slice(0, 4), tipo: uno(Object.keys(EDI)), x, z, cola } : q < 0.6 ? { q: 'producir', edif: uno(E), k: uno(KS) } : q < 0.68 ? { q: 'juntar', ids: O, campo: A.entero(P.campos.length), cola } : q < 0.7 ? { q: 'ayudar', ids: O, blanco: uno(E), cola } : q < 0.72 ? { q: 'cancelar', edif: uno(E), n: A.entero(3) } : q < 0.74 ? { q: 'reunion', edif: uno(E), x, z } : q < 0.76 ? { q: 'trueque', de: uno(RES), a: uno(RES) } : q < 0.77 ? { q: 'campana', si: A.num() < 0.3 } : q < 0.9 ? { q: uno(['mover', 'avanzar', 'avanzar', 'dispersar', 'guardia', 'parar']), ids: O, x, z, cola } : { q: 'atacar', ids: O, blanco: uno(otro), cola };
}
const minuto = (P, H) => { if (P.n % 1200 === 0) H.push(P.huella()); }, MS = { suma: 0, n: 0 };
const anda = (P) => { const a = performance.now(); P.paso(); MS.suma += performance.now() - a; MS.n++; };

/* ================================================================ una ley */
async function prueba(K) {
  const ley = leyDe(K), f = new URL(`./${K}.mjs`, import.meta.url), mio = K === 'PRB' ? { ejemplos, pone } : existsSync(f) ? await import(f) : {}, suyos = mio.ejemplos ?? null, V = Object.keys(ley.hace), si = Object.fromEntries(V.map((v) => [v, 0])), raros = new Set(), MIOS = new Set(['', ...HOY, ...MOTIVOS, ...ley.motivos, ...(leyDe(K).motivos)]); console.log(`\n ${K}`); MS.suma = MS.n = 0;
  vale(Object.isFrozen(ley) && Object.isFrozen(ley.hace) && Object.isFrozen(ley.ia) && Object.isFrozen(ley.campo), 'la ley está congelada entera');

  // 1. dos computadoras con ella: la misma semilla, la misma partida; todo cierra, y las reglas de todas se cumplen
  { const juega = (mira) => { const P = nace(cab(K, K, 71), con), H = [], W = vigila(P); P.computadora(0, { nivel: 2 }); let mal = ''; while (P.t < 900 && !P.fin) { anda(P); W.mira(); if (mira && P.n % 40 === 0) mal ||= cierra(P); minuto(P, H); } H.push(P.huella()); return { P, H: H.join(), mal: mal || W.mal.join('; ') }; }, a = juega(true), b = juega(false);
    vale(!a.mal, `15 minutos de computadora contra computadora: ${a.mal || `cierra siempre y cumple las reglas de todas; quedan ${a.P.cuantas.join(' y ')}`}`); vale(a.H === b.H, `la misma semilla da la misma partida, minuto a minuto`); vale(MS.suma / MS.n < 6, `el paso medio: ${(MS.suma / MS.n).toFixed(2)} ms (tope 6)`); }
  { const una = () => { const P = nace(cab(K, '???', 72, 3), con), W = vigila(P); let mal = ''; P.computadora(0, { nivel: 1 }); while (P.t < 600 && !P.fin) { P.paso(); W.mira(); if (P.n % 100 === 0) mal ||= cierra(P); } return mal || W.mal.join('; '); }, mal = una(); vale(!mal, `contra una que juega con la común, de los otros niveles: ${mal || 'bien'}`); }

  // 2. una mano al voleo contra la computadora, con la cinta puesta: se guarda, se lee, se repite, se vuelve a la mitad y se sigue
  const P = nace(cab(K, K, 73), con), A = new Azar(505), W = vigila(P), C = new Cinta(P, cab(K, K, 73)), H = [P.huella()]; let medio = '', mal = '', nohay = 0;
  while (P.t < 900 && !P.fin) {
    if (P.n % 2400 === 2000) { const B = mapa.bases[0], J = lista(P, 0).filter((i) => F.arma[P.tipo[i]]); if (J.length) P.orden(0, { q: 'avanzar', ids: J, x: P.t < 200 ? B.x * 0.6 : -B.x, z: 0 }); }
    if (P.n % 7 === 0) { const o = alVoleo(P, 0, A, suyos), no = P.puede(0, o), va = P.orden(0, o); if (o.q === 'propio') { if (va) si[o.v]++; if (!va !== !!no) mal ||= `puede dice «${no}» y la orden ${o.v} ${va ? 'sale' : `no sale: ${P.no}`}`; } else if (no && va) mal ||= `puede dice «${no}» y la orden ${o.q} sale`; if (!va && !MIOS.has(P.no)) raros.add(P.no); if (!va) nohay++; }
    P.paso(); W.mira(); if (P.n % 40 === 0) mal ||= cierra(P); minuto(P, H); if (P.n === 9000) medio = C.texto();
  }
  // 2b. los verbos a los que hay que prepararles algo: la partida arranca igual de lista las dos veces, se manda sólo eso, y la cinta rehecha da lo mismo
  const duros = V.filter((v) => !si[v]); if (duros.length && mio.pone) {
    const lista2 = () => { const P = nace(cab(K, K, 78), con); while (P.t < 160) { P.paso(); P.eventos.length = 0; } mio.pone(P, 0); return P; }, P = lista2(), A = new Azar(606), W = vigila(P), C = new Cinta(P, cab(K, K, 78)); let malo = '';
    while (P.t < 340 && !P.fin) { if (P.n % 7 === 0) { const E = suyos ? suyos(P, 0, A).filter((o) => duros.includes(o.v)) : [], o = E.length && A.num() < 0.6 ? { q: 'propio', ...E[A.entero(E.length)] } : alVoleo(P, 0, A, null); if (o.q === 'propio' && duros.includes(o.v)) { const antes = foto(P), no = P.puede(0, o); if (foto(P) !== antes) malo ||= `preguntar por ${o.v} cambió algo`; const va = P.orden(0, o); if (va) si[o.v]++; if (!va !== !!no) malo ||= `puede dice «${no}» y la orden ${o.v} ${va ? 'sale' : `no sale: ${P.no}`}`; if (!va && !MIOS.has(P.no)) raros.add(P.no); } } P.paso(); W.mira(); if (P.n % 40 === 0) malo ||= cierra(P); }
    const L = lee(C.texto()), Q = lista2(); let k = 0; while (Q.n < P.n) { for (; k < L.ordenes.length && L.ordenes[k].n <= Q.n; k++) Q.orden(L.ordenes[k].b, { ...L.ordenes[k].o }); Q.paso(); Q.eventos.length = 0; } vale(!malo && !W.mal.length && k === L.ordenes.length && Q.huella() === P.huella(), `con la partida preparada para ${duros.join(', ')}: ${malo || W.mal.join('; ') || `${duros.map((v) => `${v} salió ${si[v]}`).join(', ')}; cierra siempre, y con las órdenes leídas del texto da lo mismo`}`);
  }
  const d = C.datos(), texto = C.texto(), faltan = V.filter((v) => !si[v]); vale(!mal && !W.mal.length, `15 minutos de una mano al voleo, ${d.ordenes.length} órdenes cumplidas y ${nohay} que no: ${mal || W.mal.join('; ') || 'cierra siempre, cumple las reglas de todas, y puede y orden dicen lo mismo'}`);
  vale(!faltan.length, V.length ? `los ${V.length} verbos salieron por P.orden: ${faltan.length ? 'NO salió ' + faltan.join(', ') : V.map((v) => `${v} ${si[v]}`).join(' · ')}` : 'no tiene verbos'); vale(!raros.size, `cada «no se puede» está en la lista${raros.size ? ': falta ' + [...raros].join(', ') : ''}`);
  const L = lee(texto); vale(escribe(L) === texto && L.ordenes.length === d.ordenes.length && JSON.stringify(L.ordenes) === JSON.stringify(d.ordenes) && L.cab.propio === 1, `se escribe en ${texto.length} letras y se lee lo mismo`);
  const R = new Repite(L, { ...con, mojones: 6 }); R.avanza(d.n); vale(!R.desvio && R.P.huella() === d.huella, `vuelta a jugar, da lo mismo${R.desvio ? `: se separó a los ${R.desvio.n / 20} s por ${R.desvio.por}` : ''}`); { let mal = 0; for (const n of [7200, 14400, 3600]) if (n <= d.n) { R.acerca(n); R.avanza(n); if (R.P.huella() !== H[n / 1200]) mal++; } R.acerca(d.n); R.avanza(d.n); vale(!mal && !R.desvio && R.P.huella() === d.huella, 'volver atrás tres veces y seguir hasta el final cae en el mismo lugar'); }
  if (medio) { const m = lee(medio), R = new Repite(m, con); R.avanza(m.n); const Q = R.suelta(), C2 = new Cinta(Q, null, m, R.testigo, R.bravos); let k = m.ordenes.length; while (Q.n < d.n) { for (; k < d.ordenes.length && d.ordenes[k].n <= Q.n; k++) Q.orden(d.ordenes[k].b, { ...d.ordenes[k].o }); Q.paso(); Q.eventos.length = 0; } vale(Q.huella() === d.huella && C2.texto() === texto, 'guardada a los 7:30 y seguida con las mismas órdenes, termina igual y da el mismo texto'); }

  // 3. preguntar no cambia nada; una orden que no se cumple, tampoco
  { const P = nace(cab(K, K, 74), con), A = new Azar(77); P.computadora(0, { nivel: 2 }); let n = 0, malo = ''; while (P.t < 420 && !P.fin) { P.paso(); P.eventos.length = 0; if (P.n % 53 === 0) for (let k = 0; k < 4; k++) { const o = alVoleo(P, k % 2, A, suyos), antes = foto(P), z = P.azar.e, no = P.puede(k % 2, o); n++; if (foto(P) !== antes || P.azar.e !== z) malo ||= `preguntar por ${o.q} ${o.v ?? ''} cambió algo`; if (no) { if (P.orden(k % 2, o)) malo ||= `${o.q} ${o.v ?? ''} salió igual, y puede había dicho «${no}»`; if (foto(P) !== antes) malo ||= `${o.q} ${o.v ?? ''} dijo que no y cambió algo`; } } } vale(!malo, `${n} preguntas en 7 minutos: ${malo || 'ninguna cambia nada, y la que dice que no, tampoco'}`); }

  // 4. textos hostiles: lo que puede venir en el texto de una partida que pasó cualquiera
  { const P = nace(cab(K, K, 75), con), A = new Azar(3), uno = (L) => L[A.entero(L.length)]; P.computadora(0, { nivel: 2 }); while (P.t < 240) { P.paso(); P.eventos.length = 0; } const n0 = P.huella(), BASURA = () => uno([undefined, null, NaN, -0, Infinity, -1, 1e9, 0.5, 3, 2047, '', 'x', '__proto__', 'constructor', 'a'.repeat(5000), 'toString', [], [[]], {}, { length: 9 }, [1, 1, 1], ['1'], true, Symbol.iterator, 1n, () => 1]), CL = ['v', 'ids', 'x', 'z', 'x2', 'z2', 'blanco', 'k', 'n', 'cola', 'campo', 'edif', 'tipo', 'de', 'a', 'si', '__proto__', 'nada'], QS = ['construir', 'producir', 'juntar', 'ayudar', 'cancelar', 'reunion', 'trueque', 'campana', 'demoler', 'mover', 'avanzar', 'atacar', 'parar', 'guardia', 'dispersar', 'rinde', '__proto__', 'constructor', undefined, 7];
    let falla = '', dichos = 0, saca = 0; for (let k = 0; k < 20000 && !falla; k++) {
      const o = k % 3 === 0 ? { q: uno(QS) } : { q: 'propio', v: V.length && A.num() < 0.8 ? uno(V) : BASURA() }, bueno = alVoleo(P, k & 1, A, suyos); if (A.num() < 0.5 && bueno.q === o.q) Object.assign(o, bueno); for (let q = A.entero(6); q > 0; q--) { const c = uno(CL); try { Object.defineProperty(o, c, { value: BASURA(), enumerable: true, configurable: true, writable: true }); } catch { /* */ } }
      try { const antes = k % 20 === 0 ? foto(P) : 0, no = P.puede(k & 1, o), va = P.orden(k & 1, k % 5 === 0 ? acomoda(P, k & 1, o) : o); if (va) dichos++; if (antes && !va && foto(P) !== antes) falla = `dijo que no y cambió algo: ${String(o.q)} ${String(o.v)}`; if (typeof no !== 'string') falla = `puede contestó ${typeof no}`; } catch (e) { falla = `${String(o.q)} ${String(o.v).slice(0, 20)}: ${e.stack.split('\n').slice(0, 3).join(' ')}`; } if (k % 40 === 0) { P.paso(); P.eventos.length = 0; falla ||= cierra(P); saca++; }
    }
    vale(!falla, `20.000 órdenes con basura, por P.orden y por la cinta (${dichos} se pudieron cumplir), con ${saca} pasos en el medio: ${falla || 'ninguna revienta y todo sigue cerrando'}`); vale(({}).x === undefined && Object.keys(Object.prototype).length === 0 && n0 !== 0, 'y no ensuciaron nada de afuera');
    { let mal = ''; for (let k = 0; k < 2000; k++) { const o = alVoleo(P, 0, A, suyos); if (o.q !== 'propio') continue; const a = limpia(P, 0, o); if (a && JSON.stringify(limpia(P, 0, a)) !== JSON.stringify(a)) mal = JSON.stringify(a); } const L = [5, 3, 3, '4', 2.5, -1, 9999, NaN, ...lista(P, 0), ...lista(P, 1)], v = vivos(P, 0, L); vale(!mal && v.every((i, k) => P.bando[i] === 0 && (!k || v[k - 1] < i)), `limpiar dos veces da lo mismo, y los ids quedan propios, sin repetir y en orden${mal}`); } }
  { let rotas = 0, pasan = 0, falla = ''; const A = new Azar(9), N = texto.length; for (let k = 0; k < 60; k++) { const i = 8 + A.entero(N - 8), t = k < 20 ? texto.slice(0, i) : texto.slice(0, i) + 'aZ3'[k % 3] + texto.slice(i + 1); try { const d = lee(t); pasan++; if (k % 4 === 0) { const R = new Repite(d, con); R.avanza(1200); } } catch (e) { if (e.que) rotas++; else falla = e.stack.slice(0, 200); } } vale(!falla, `60 textos cortados o cambiados: ${falla || `${rotas} no se leen, ${pasan} sí y no revientan`}`); }

  // 5. mucha gente con ella de los dos lados
  { const P = nace(cab(K, K, 76), con); P.computadora(0, { nivel: 2 }); for (const b of [0, 1]) { P.eco[b].et = 3; Object.assign(P.eco[b].r, { c: 9000, h: 9000, l: 9000 }); pon(P, b, mapa.bases[b].x * 0.6, 0, 0, { fus: 60, at: 25, exp: 10, tan: 15, art: 4, nav: 3 }, 40); for (let k = 0; k < 30; k++) { const i = P.crea(b, 'obr', mapa.bases[b].x * 0.93, (k - 15) * 2); P.aJuntar(i); } } while (P.t < 151) P.paso(); const n = P.cuantas[0] + P.cuantas[1], T = []; while (P.t < 200 && !P.fin) { const a = performance.now(); P.paso(); T.push(performance.now() - a); P.eventos.length = 0; } const m = T.reduce((a, b) => a + b, 0) / T.length; vale(m < 6, `con ${n} unidades, peleando: ${m.toFixed(2)} ms de paso medio (tope 6)`); }
  if (K === 'PRB') { const no = TODAS.filter((k) => !VECES[k]); vale(!no.length, `el núcleo llamó a todos los ganchos${no.length ? '. NUNCA a: ' + no.join(', ') : ` (${TODAS.length})`}`); }
}

/* ================================================================ lo que se mira una sola vez */
{ const d = new URL('../../src/nucleo/', import.meta.url), malo = /\b(EFE|ASC|FCU|ZJP|NRE|ZAL|NAS|SHD|APF|HSN)\b|\.fac\b/, L = []; for (const f of readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'propio/index.js' && f !== 'propio/ventajas.js' && !/^propio\/[A-Z]{3}\.js$/.test(f)).sort()) readFileSync(new URL(f, d), 'utf8').split('\n').forEach((l, i) => { const c = l.replace(/\/\/.*|\/?\*.*/g, ''), sin = c.replace("bandos = [{ fac: 'EFE' }, { fac: 'ASC' }]", '').replace('leyDe(b.fac)', ''); if (f === 'repeticion.js' && /\.fac\b/.test(sin)) return; if (malo.test(sin)) L.push(`${f}:${i + 1} ${sin.match(malo)[0]}`); }); vale(!L.length, `el núcleo no nombra ninguna sigla, salvo la tabla de ventajas y la repetición al escribir quiénes jugaron${L.length ? ': ' + L.join(', ') : ''}`); }
{ const P = new Partida({ mapa, semilla: 1, bandos: [{ fac: 'PRB' }, { fac: 'PRB' }], modo: 'base' }).arranca(), h = P.huella(); vale(P.conLey === 0 && P.ley[0] === COMUN && P.puede(0, { q: 'propio', v: 'planta' }) === 'nada' && !P.orden(0, { q: 'propio', v: 'planta', ids: [], x: 0, z: 0 }) && P.no === 'nada' && P.huella() === h, 'sin el modo prendido rige la común aunque la facción tenga ley, y la orden propia no existe'); vale(new Partida({ mapa, modo: 'arenero', propio: 1 }).conLey === 0, 'en el arenero tampoco'); }
const quiero = process.argv.slice(2).filter((k) => /^[A-Z?]{3,5}$/.test(k)); for (const K of quiero.length ? quiero : ['PRB', 'COMUN', ...Object.keys(LEYES).filter((k) => k !== 'PRB')]) await prueba(K);
resumen('ley');
