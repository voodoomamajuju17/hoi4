/**
 * Pruebas de la etapa 2 del agua (plan/AGUA.md, partes 3, 4, 5, 11 y 12): el Astillero y su orilla, el permiso de cruzar, ir a flote, la red de los barcos, el Pesquero y lo que se junta en el mar.
 * Los mapas y la etapa 1 (sin barcos) están en agua.mjs. `node pruebas/mar.mjs --medidas` cuenta además lo que midió; `--partes a,c` corre sólo esas (de la `a` a la `j`).
 * `--partes m --medidas` no prueba nada: saca lo que rinde cada campo de mar, que es la tabla de la parte 4 del plan.
 */
import { arma } from '../src/nucleo/mapas.js';
import { estepa } from '../src/nucleo/mapa.js';
import { Partida } from '../src/nucleo/partida.js';
import { F, T, TIPOS, MAR, UNI, EDI, REC, A_PIE, VEHICULO, BARCO, AIRE, REFUGIO, PUEBLO, CURA, LADO } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';
import { nace, Cinta, Repite, lee } from '../src/nucleo/repeticion.js';
import { dana } from '../src/nucleo/combate.js';
import { cambia } from '../src/nucleo/pueblos.js';
import { enAgua } from '../src/nucleo/agua/cruce.js';
import { PESCA, GUARDADO, atraque } from '../src/nucleo/agua/pesca.js';
import { Azar } from '../src/nucleo/azar.js';

let mal = 0, bien = 0; const cuenta = process.argv.includes('--medidas'), SOLO = process.argv.includes('--partes') ? process.argv[process.argv.indexOf('--partes') + 1].split(',') : null, M = {}, H = Math.hypot;
const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, anota = (k, v) => { M[k] = v; return v; }, parte = (k) => !SOLO || SOLO.includes(k);
const m = arma('estrecho', 1), W = m.agua.flota, ASTI = { x: -266, z: -71 }, FARO = m.pueblos.find((p) => p.x === 0 && p.z < -100);

/** Una partida en El Estrecho. `permiso`: a qué bandos se les pone un Astillero terminado en casa (y con eso ya saben cruzar). `facs`: con leyes. */
function nueva({ permiso = [], facs = null, semilla = 3, mapa = m } = {}) {
  const P = new Partida({ mapa, semilla, modo: 'base', ...(facs ? { bandos: facs.map((fac) => ({ fac })), propio: 1 } : {}) }).arranca(); P.ast = [-1, -1];
  for (const b of permiso) P.ast[b] = P.crea(b, 'astillero', b ? -ASTI.x : ASTI.x, ASTI.z); for (const b of [0, 1]) for (const k of REC) P.eco[b].r[k] += 5000; return P;
}
/** Corre `seg` segundos. `cada(P)` después de cada paso; los eventos de cada paso quedan en `E` si se pide. */
function corre(P, seg, cada = null, E = null) { for (let k = 0, n = Math.round(seg * 20); k < n && !P.fin; k++) { P.paso(); if (E) for (const e of P.eventos) E.push(e); cada?.(P); P.eventos.length = 0; } }
const celda = (P, i) => P.nav.celdaDe(P.x[i], P.z[i]), mojado = (P, i) => W[celda(P, i)] === 1, enIsla = (P, i) => { const N = P.nav, z = N.zona[0][celda(P, i)]; return z > 0 && z !== N.mayor[0]; };
/** ¿Algún barco está donde no navega? */
const varado = (P, ids) => ids.filter((i) => P.vivo[i] && !P.fuera[i] && !P.mar.libre[F.cr[P.tipo[i]]][P.mar.celdaDe(P.x[i], P.z[i])]).length;
const gente = (P, b, L, x, z) => L.map((k, q) => P.crea(b, k, x + (q % 4) * 3, z + Math.floor(q / 4) * 3, 0)), tropa = ['fus', 'fus', 'fus', 'fus', 'fus', 'fus', 'tan', 'obr'];
const PLAYA = { x: -80, z: -70 };                                              // tierra firme, frente a la isla del faro

/* ------------------------------------------------------------ las tablas, y el mapa seco */
if (parte('a')) {
  ve('los tipos del mar van después de los que ya estaban, y con claves nuevas', TIPOS.indexOf('pesq') === TIPOS.indexOf('barricada') + 1 && TIPOS.indexOf('astillero') === TIPOS.indexOf('pesq') + 1);
  ve('cada tipo dice por qué red anda', F.red[T.fus] === A_PIE && F.red[T.obr] === A_PIE && F.red[T.tan] === VEHICULO && F.red[T.nav] === AIRE && F.red[T.pesq] === BARCO && F.cr[T.pesq] === 0 && F.cr[T.tan] === 1 && F.cr[T.fus] === 0 && F.surco[T.pesq] === 3 && F.surco[T.tan] === 1);
  ve('el Pesquero y el Astillero, con los números del plan', UNI.pesq.$.h === 80 && UNI.pesq.t === 25 && UNI.pesq.hp === 260 && UNI.pesq.v === 7 && UNI.pesq.pob === 0 && !UNI.pesq.arma && UNI.pesq.tope === 4 && EDI.astillero.$.h === 150 && EDI.astillero.t === 30 && EDI.astillero.hp === 2400 && LADO.astillero === 4 && EDI.astillero.dmg === 70 && EDI.astillero.cd === 2 && EDI.astillero.ran === 40 && EDI.astillero.arma === 'perforante' && MAR.lento === 4 && MAR.carga === 20 && MAR.ritmo === 0.53 && MAR.arregla === 0.015 && MAR.cerca === 40, [UNI.pesq, EDI.astillero]);
  const S = new Partida({ mapa: estepa(1), semilla: 3, modo: 'base' }).arranca(); for (const k of REC) S.eco[0].r[k] += 5000; const B = S.mapa.bases[0];
  ve('en la Estepa no hay red de barcos, ni la de cruzar, ni campos de mar', S.anf === null && S.mar === null && S.mares.length === 0 && S.cruza[0] === 0);
  ve('… el Astillero no existe', S.puede(0, { q: 'construir', tipo: 'astillero' }) === 'nada' && S.cabe(0, 'astillero', B.x + 30, B.z) === 'nada' && S.crea(0, 'astillero', B.x + 30, B.z) >= 0);   // puesto a mano se puede: lo que no hay es la orden
  ve('… ni el Pesquero: no se encarga y no tiene dónde nacer', S.puede(0, { q: 'producir', k: 'pesq' }) === 'nada' && S.crea(0, 'pesq', B.x + 40, B.z) === -1 && !S.orden(0, { q: 'pescar', ids: [0, 1, 2] }) && S.no === 'nada');
  ve('… y a mano tampoco enseña a cruzar', S.cruza[0] === 0);
  const P = nueva(); ve('en El Estrecho hay tres redes y ocho campos de mar', P.anf !== null && P.mar !== null && P.mares.length === 8 && P.mares.every((c) => c.sitio === 'mar' && c.q === c.max && c.lug === MAR.lug && c.g === 0), P.mares.length);
  ve('… cardumen 700 de comida, pecio 700 y naufragio 3.500 de chatarra, salmuera 3.000 de litio, en espejo', ['cardumen c 700', 'pecio h 700', 'naufragio h 3500', 'salmuera l 3000'].every((s) => { const L = P.mares.filter((c) => `${c.clase} ${c.k} ${c.max}` === s); return L.length === 2 && L[0].x === -L[1].x && L[0].z === L[1].z; }), P.mares.map((c) => `${c.clase} ${c.k} ${c.max}`));
  ve('… y los campos de mar no están entre los de tierra', P.campos.every((c) => c.sitio !== 'mar') && P.campos.length === m.campos.length);
  const A = P.anf, N = P.nav; let cara = 0, diag = 0; for (let k = 0; k < A.n * A.n; k++) { if (A.moja[k] && A.libre[0][k]) cara = Math.max(cara, A.recta[0][0][k], A.diag[0][0][k], A.recta[1][0][k], A.diag[1][0][k]); if (A.libre[0][k]) for (let q = 1; q < 8; q += 2) if (A.vec[0][k] & (1 << q)) { const o = k + [1, A.n + 1, A.n, A.n - 1, -1, -A.n - 1, -A.n, -A.n + 1][q]; if (A.moja[o] !== A.moja[k]) diag++; } }
  ve('en la red que cruza, tierra e islas son una sola zona', A.tam[0][A.mayor[0]] > N.tam[0][N.mayor[0]] + 500 && [{ x: FARO.x, z: FARO.z - 14 }, { x: -240, z: -129 }, { x: 240, z: -129 }].every((p) => A.zona[0][A.celdaDe(p.x, p.z)] === A.mayor[0] && N.zona[0][N.celdaDe(p.x, p.z)] !== N.mayor[0]));
  ve('… el agua cuesta cuatro veces la tierra y ningún paso llega a 64', A.flote === 20 && cara > 0 && cara < 64, cara); ve('… y no se entra ni se sale del agua en diagonal', diag === 0, diag);
}

/* ------------------------------------------------------------ el Astillero y su orilla */
if (parte('b')) {
  const P = nueva(), n = m.n, A = m.agua, B = m.bases, por = {}, falsos = [], faltan = [];
  // la regla, contada acá aparte (la de agua.mjs): 4 x 4 celdas en seco y, a tres celdas o menos de un costado, tres o más de agua donde anda un barco
  const regla = (x, z) => { const i = Math.round((x + m.medio) / m.celda) - 2, j = Math.round((z + m.medio) / m.celda) - 2; let toca = 0; for (let q = 0; q < 16; q++) if (m.paso[(j + (q >> 2)) * n + i + (q & 3)] !== 0) return -1; for (let q = 0; q < 4; q++) for (const e of [1, 2, 3]) for (const [a, b] of [[q, -e], [q, 3 + e], [-e, q], [3 + e, q]]) if (A.hondo[(j + b) * n + i + a] >= 2) toca++; return toca; };
  let van = 0, espejo = 0; for (let z = -150; z <= 100; z += 3) for (let x = -297; x <= -120; x += 3) { const no = P.cabe(0, 'astillero', x, z), r = regla(x, z); por[no] = (por[no] ?? 0) + 1; if (!no) { van++; if (r < MAR.frente) falsos.push([x, z, r]); if (P.cabe(1, 'astillero', -x, z)) espejo++; } else if (no === 'orilla' && r >= MAR.frente) faltan.push([x, z, r]); else if (r >= MAR.frente && !['lejos', 'ocupado', 'campo', 'terreno', 'tapa'].includes(no)) faltan.push([x, z, r, no]); }
  anota('lugares para el Astillero en casa, cada 3 m', van); ve('en casa hay dónde poner el Astillero, y todos tienen el agua al lado', van > 12 && !falsos.length, [van, falsos.slice(0, 3)]); ve('… ninguno con el agua al lado queda afuera por la orilla', !faltan.length, faltan.slice(0, 4)); ve('… y del otro lado, los mismos en espejo', espejo === 0, espejo);
  ve('tierra adentro contesta «orilla»; sobre el agua, «agua»', P.cabe(0, 'astillero', B[0].x + 30, B[0].z + 40) === 'orilla' && por.agua > 5 && por.orilla > 50, [P.cabe(0, 'astillero', B[0].x + 30, B[0].z + 40), por]);
  ve('sin lugar, el botón va prendido desde el Campamento', P.puede(0, { q: 'construir', tipo: 'astillero' }) === '' && P.eco[0].et === 1);
  // levantado de verdad, con obreros
  const obr = [...P.lista[0].subarray(0, P.cuantas[0])].filter((i) => P.tipo[i] === T.obr).slice(0, 3), E = [], h0 = P.eco[0].r.h; ve('se encarga, y cuesta 150 de chatarra', P.orden(0, { q: 'construir', ids: obr, tipo: 'astillero', ...ASTI }) && h0 - P.eco[0].r.h === 150, P.no);
  let a = -1, antes = 0; corre(P, 12, () => { a = P.edis[0].find((e) => P.tipo[e] === T.astillero) ?? -1; if (a >= 0 && P.obra[a] < 1 && P.cruza[0]) antes++; }, E); ve('mientras está en obra no enseña nada', a >= 0 && P.obra[a] < 1 && !P.cruza[0] && !antes, [a, P.obra[a]]);
  corre(P, 60, null, E); ve('terminado, el bando aprende a cruzar y se avisa una vez', P.obra[a] >= 1 && P.cruza[0] === 1 && P.cruza[1] === 0 && E.filter((e) => e.q === 'cruza').length === 1 && E.find((e) => e.q === 'cruza').bando === 0, E.filter((e) => e.q === 'cruza'));
  ve('… entero en tierra y con el atraque en el agua, a menos de 15 m', P.celdas[a].every((k) => !A.hondo[k]) && atraque(P, a) >= 0 && A.hondo[atraque(P, a)] >= 2 && P.alBorde(a, P.mar.cx(atraque(P, a)), P.mar.cz(atraque(P, a))) <= MAR.atraca);
  const E2 = [], b2 = P.crea(0, 'astillero', -230, -78); corre(P, 1, null, E2); ve('el segundo no avisa de nuevo, y no hay tope de Astilleros', b2 >= 0 && !E2.some((e) => e.q === 'cruza') && P.puede(0, { q: 'construir', tipo: 'astillero' }) === '');
  P.mata(a); P.mata(b2); corre(P, 2); ve('si caen todos, la tropa no se olvida de cruzar', P.cruza[0] === 1 && !P.edis[0].some((e) => P.tipo[e] === T.astillero));
  // tira sólo a lo que está en el agua, y arregla barcos
  { const Q = nueva({ permiso: [0, 1] }), a = Q.ast[0], k = atraque(Q, a), ax = Q.mar.cx(k), az = Q.mar.cz(k), seco = gente(Q, 1, ['fus', 'fus', 'tan'], ASTI.x + 22, ASTI.z + 4), E = [];
    for (const i of seco) Q.orden(1, { q: 'guardia', ids: [i] }); corre(Q, 12, (Q) => { for (const i of seco) Q.hp[i] = Q.hpMax[i]; Q.hp[a] = Q.hpMax[a]; }, E);
    ve('el Astillero no le tira a nadie que esté en tierra, ni pegado', !E.some((e) => e.q === 'tiro' && e.de === a) && seco.every((i) => Q.vivo[i] && !mojado(Q, i)), E.filter((e) => e.q === 'tiro' && e.de === a).length);
    for (const i of seco) Q.mata(i); const bote = Q.crea(1, 'pesq', ax + 12, az - 8, 0), E3 = []; Q.orden(1, { q: 'guardia', ids: [bote] }); corre(Q, 9, null, E3); const tiros = E3.filter((e) => e.q === 'tiro' && e.de === a && e.a === bote).length;
    ve('… a un barco enemigo a tiro, sí: 70 cada 2 s, perforante', tiros >= 3 && tiros <= 5 && Q.hp[bote] < Q.hpMax[bote], [tiros, Q.hp[bote]]); anota('lo que le saca el Astillero a un Pesquero en 9 s', Math.round(Q.hpMax[bote] - Q.hp[bote]));
    Q.mata(bote); const nada = gente(Q, 1, ['fus', 'fus', 'fus', 'fus'], PLAYA.x, PLAYA.z); Q.cruza[1] = 1; const a1 = Q.ast[1]; Q.mata(a1); corre(Q, 1);
    // gente del otro a flote a tiro del Astillero: se la corre hasta ahí por el agua
    const F0 = { x: ax + 6, z: az - 14 }; Q.orden(1, { q: 'mover', ids: nada, x: F0.x, z: F0.z }); let aFlote = 0; const E4 = []; corre(Q, 150, (Q) => { for (const e of Q.eventos) if (e.q === 'tiro' && e.de === a && Q.flota[e.a]) aFlote++; }, E4);
    ve('… y a la gente que va a flote, también; al que ya pisó, no', aFlote > 0 && E4.filter((e) => e.q === 'tiro' && e.de === a).every((e) => nada.includes(e.a)), [aFlote, E4.filter((e) => e.q === 'tiro' && e.de === a).length]);
  }
  { const Q = nueva({ permiso: [0] }), a = Q.ast[0], k = atraque(Q, a), ax = Q.mar.cx(k), az = Q.mar.cz(k), cerca = Q.crea(0, 'pesq', ax + 36, az - 10, 0), lejos = Q.crea(0, 'pesq', ax + 70, az - 40, 0), anda = Q.crea(0, 'pesq', ax + 9, az - 10, 0), fus = Q.crea(0, 'fus', ASTI.x + 14, ASTI.z + 2, 0);
    for (const i of [cerca, lejos, anda, fus]) Q.hp[i] = Q.hpMax[i] * 0.4; Q.orden(0, { q: 'guardia', ids: [cerca, lejos] }); corre(Q, CURA.calma + 0.5); const h0 = Q.hp[cerca]; let va = 1, ha = -1;
    corre(Q, 10, (Q) => { if (Q.n % 60 === 0) { if (ha < 0) ha = Q.hp[anda]; Q.orden(0, { q: 'mover', ids: [anda], x: ax - 2 + va * 15, z: az - 12 }); va = -va; } });
    const sube = (Q.hp[cerca] - h0) / Q.hpMax[cerca] / 10; anota('lo que arregla el Astillero por segundo, %', +(sube * 100).toFixed(2));
    ve('el Astillero arregla al barco quieto que tiene a 40 m o menos: 1,5 % por segundo', Math.abs(sube - MAR.arregla) < 0.001, sube); ve('… al que está lejos, no; al que anda, tampoco', Q.hp[lejos] === Q.hpMax[lejos] * 0.4 && ha > 0 && Q.hp[anda] - ha < Q.hpMax[anda] * 0.02, [Q.hp[lejos] / Q.hpMax[lejos], Q.hp[anda] - ha]);   // a lo sumo el segundo en que arranca
    ve('… y a la gente no la cura: eso es del Centro y de los pueblos', Math.abs(Q.hp[fus] - Q.hpMax[fus] * 0.4) < 1e-3, Q.hp[fus] / Q.hpMax[fus]);
  }
}

/* ------------------------------------------------------------ un barco en cada orden: nunca pisa tierra */
if (parte('c')) {
  const P = nueva({ permiso: [0, 1] }), a = P.ast[0], k = atraque(P, a), ax = P.mar.cx(k), az = P.mar.cz(k), b = [0, 1, 2, 3].map((q) => P.crea(0, 'pesq', ax + q * 5, az - 6, 0)), malo = P.edis[1][0]; let pisa = 0; const mira = (P) => { pisa += varado(P, b); };
  ve('los barcos nacen en el agua, aunque se los pida en tierra', b.every((i) => i >= 0 && mojado(P, i)) && varado(P, b) === 0 && [[-240, 0], [0, 100], [-80, -70]].every(([x, z]) => { const i = P.crea(0, 'pesq', x, z, 0); const ok = i >= 0 && mojado(P, i) && !varado(P, [i]); P.mata(i); return ok; }));
  ve('… y la gente, en tierra, aunque se la pida en el agua', [[-240, -110], [0, -120], [150, -260], [-200, -96]].every(([x, z]) => ['fus', 'tan', 'obr'].every((t) => { const i = P.crea(0, t, x, z, 0); const ok = i >= 0 && !mojado(P, i); if (i >= 0) P.mata(i); return ok; })));
  const O = [['mover tierra adentro', { q: 'mover', x: -240, z: 0 }, true, 40], ['mover al mar del otro lado', { q: 'mover', x: 200, z: -120 }, true, 90], ['avanzar al faro', { q: 'avanzar', x: FARO.x, z: FARO.z }, true, 60], ['atacar (no tiene con qué)', { q: 'atacar', blanco: malo }, false, 5],
    ['dispersar', { q: 'dispersar' }, true, 10], ['guardia', { q: 'guardia' }, true, 5], ['mover, en cola', { q: 'mover', x: -100, z: -230, cola: true }, true, 60], ['mover, otra más en cola', { q: 'mover', x: -40, z: -120, cola: true }, true, 50], ['parar', { q: 'parar' }, true, 5],
    ['juntar en tierra', { q: 'juntar', campo: 0 }, false, 5], ['construir', { q: 'construir', tipo: 'vivienda', x: -230, z: 20 }, false, 5], ['ayudar', { q: 'ayudar', blanco: a }, false, 5], ['pescar', { q: 'pescar' }, true, 40], ['pescar en uno', { q: 'pescar', campo: 4 }, true, 60], ['mover a la esquina de tierra', { q: 'mover', x: -290, z: 290 }, true, 40], ['mover al borde del mar', { q: 'mover', x: -299, z: -299 }, true, 60]];
  for (const [que, o, va, seg] of O) { const r = P.orden(0, { ...o, ids: b }); corre(P, seg, mira); ve(`un barco con «${que}»: ${va ? 'va' : 'no'}, y no pisa tierra`, r === va && pisa === 0 && b.every((i) => P.vivo[i]), [r, P.no, pisa]); }
  ve('… y con el punto en tierra se queda en el agua más cercana', b.every((i) => mojado(P, i)));
  // órdenes al voleo, a barcos y tropa mezclados, de los dos bandos
  for (const s of [1, 2, 3]) {
    const Q = nueva({ permiso: [0, 1], semilla: 10 + s }), Z = new Azar(900 + s), B = [], L = [[], []]; for (const j of [0, 1]) { const k = atraque(Q, Q.ast[j]); for (let q = 0; q < 4; q++) { const i = Q.crea(j, 'pesq', Q.mar.cx(k) + q * 4, Q.mar.cz(k) - 8, 0); B.push(i); L[j].push(i); } L[j].push(...gente(Q, j, ['fus', 'fus', 'tan', 'at'], (j ? -1 : 1) * (PLAYA.x - 20), PLAYA.z)); }
    let pisa = 0, secos = 0; const uno = (V) => V[Z.entero(V.length)], atraso = new Map();
    corre(Q, 240, (Q) => { pisa += varado(Q, B); for (const j of [0, 1]) for (const i of L[j]) { const d = Q.vivo[i] && F.red[Q.tipo[i]] !== BARCO && Q.flota[i] !== (mojado(Q, i) ? 1 : 0) && !Q.fuera[i] ? (atraso.get(i) ?? 0) + 1 : 0; atraso.set(i, d); if (d > 1) secos++; } if (Q.n % 12) return; const j = Z.entero(2), ids = L[j].filter(() => Z.num() < 0.5), x = Z.entre(-290, 290), z = Z.entre(-290, 60), q = Z.num();
      Q.orden(j, q < 0.5 ? { q: uno(['mover', 'avanzar']), ids, x, z, cola: Z.num() < 0.3 } : q < 0.6 ? { q: uno(['parar', 'guardia', 'dispersar']), ids } : q < 0.75 ? { q: 'pescar', ids, campo: Z.num() < 0.6 ? Z.entero(Q.mares.length) : undefined } : q < 0.9 ? { q: 'atacar', ids, blanco: uno(L[1 - j]) } : { q: 'producir', edif: Q.ast[j], k: 'pesq' }); });
    ve(`órdenes al voleo ${s}: ningún barco pisa tierra en 4 minutos`, pisa === 0, pisa); ve(`… y «va a flote» dice siempre dónde está cada uno`, secos === 0, secos);   // el paso en que entra o sale lo dice un paso después, y nunca más tarde
  }
}

/* ------------------------------------------------------------ cruzar: con permiso y sin */
if (parte('d')) {
  { const P = nueva({ permiso: [0] }), ids = gente(P, 0, tropa, PLAYA.x, PLAYA.z), E = [], t0 = {}, t1 = {}, largo = {}, quieto = {}; let lento = 0, pasos = 0, tiros = 0;
    ve('con el Astillero, mandar a la isla va', P.orden(0, { q: 'mover', ids, x: FARO.x, z: FARO.z - 8 }), P.no); const antes = new Map();
    corre(P, 150, (P) => { for (const i of ids) { const a = antes.get(i), v = a ? H(P.x[i] - a[0], P.z[i] - a[1]) * 20 : 0; if (a && a[2] && P.flota[i]) { pasos++; largo[i] = (largo[i] ?? 0) + v / 20; if (v > MAR.lento + 0.06) lento++; } if (a && a[3] > 1 && P.bote[i] > 0 && v > 0.05) quieto[i] = Math.max(quieto[i] ?? 0, v);
      if (P.flota[i] && t0[i] === undefined) t0[i] = P.t; if (!P.flota[i] && t0[i] !== undefined && t1[i] === undefined) t1[i] = P.t; antes.set(i, [P.x[i], P.z[i], P.flota[i], P.bote[i]]); } for (const e of P.eventos) if (e.q === 'tiro' && ids.includes(e.de)) tiros++; }, E);
    const fl = E.filter((e) => e.q === 'flota'); ve('… llegan todos a la isla del faro: los de a pie, el tanque y el obrero', ids.every((i) => P.vivo[i] && enIsla(P, i) && !P.flota[i] && H(P.x[i] - FARO.x, P.z[i] - FARO.z) < 40), ids.map((i) => [Math.round(P.x[i]), Math.round(P.z[i]), P.flota[i]]));
    ve('… cada uno avisa cuando sube y cuando baja', ids.every((i) => fl.filter((e) => e.id === i && e.si).length === 1 && fl.filter((e) => e.id === i && !e.si).length === 1), fl.length);
    const medias = ids.map((i) => largo[i] / (t1[i] - t0[i] - MAR.sube)); anota('a flote, m/s (el más rápido y el más lento)', [Math.max(...medias).toFixed(2), Math.min(...medias).toFixed(2)].join(' y ')); anota('metros de agua del cruce al faro', Math.round(Math.max(...ids.map((i) => largo[i]))));
    ve('… a flote todos van a 4 m/s, el tanque y el obrero también', medias.every((v) => v > 3.4 && v < 4.02) && lento < pasos * 0.01, [medias.map((v) => +v.toFixed(2)), lento, pasos]);
    ve('… tardan 2 s en subir y 2 en bajar, quietos', Object.values(quieto).every((v) => v < 5) && ids.every((i) => t1[i] - t0[i] > largo[i] / MAR.lento + MAR.sube - 0.3), quieto);
    ve('la orden sin dueño, a flote: salen por la orilla más cercana', (() => { const Q = nueva({ permiso: [0] }), L = gente(Q, 0, tropa, PLAYA.x, PLAYA.z); Q.orden(0, { q: 'mover', ids: L, x: FARO.x, z: FARO.z }); let n = 0; corre(Q, 60, (Q) => { if (L.filter((i) => Q.flota[i] && !Q.bote[i]).length >= 6 && !n) { n = Q.n; Q.orden(0, { q: 'parar', ids: L }); } }); corre(Q, 60); return n > 0 && L.every((i) => Q.vivo[i] && !Q.flota[i] && !mojado(Q, i)); })());
    ve('con dos clics en cola (al agua y a la playa) también cruzan', (() => { const Q = nueva({ permiso: [0] }), L = gente(Q, 0, tropa, PLAYA.x, PLAYA.z); Q.orden(0, { q: 'mover', ids: L, x: -40, z: -150 }); Q.orden(0, { q: 'mover', ids: L, x: FARO.x, z: FARO.z - 8, cola: true }); corre(Q, 170); return L.every((i) => enIsla(Q, i) && !Q.flota[i]); })());
    ve('los lugares del mapa también tapan el camino del que sabe cruzar, y rotos lo abren', (() => { const Q = nueva({ permiso: [0] }), S = Q.sitios.filter((e) => !F.pisa[Q.tipo[e]]), C = S.map((e) => [...Q.celdas[e]]), cerrado = (N) => C.flat().every((k) => !N.libre[0][k]); if (!S.length || !cerrado(Q.nav) || !cerrado(Q.anf)) return false; Q.mata(S[0]); corre(Q, 1); return C[0].some((k) => Q.anf.libre[0][k]) && C[0].every((k) => Q.anf.libre[0][k] === Q.nav.libre[0][k]); })());
    ve('si se llega por tierra, van por tierra', (() => { const Q = nueva({ permiso: [0] }), L = gente(Q, 0, tropa, -150, -60); let moj = 0; Q.orden(0, { q: 'mover', ids: L, x: 150, z: -60 }); corre(Q, 120, (Q) => { for (const i of L) if (Q.flota[i]) moj++; }); return moj === 0 && L.every((i) => Q.x[i] > 100 || F.v[Q.tipo[i]] < 4.5); })());
  }
  { const P = nueva(), ids = gente(P, 0, tropa, PLAYA.x, PLAYA.z), E = []; let moj = 0; ve('sin Astillero la orden se da igual…', P.orden(0, { q: 'mover', ids, x: FARO.x, z: FARO.z - 8 })); corre(P, 90, (P) => { for (const i of ids) if (mojado(P, i) || P.flota[i]) moj++; }, E);
    const av = E.filter((e) => e.q === 'aviso' && e.clase === 'nohaypaso'); ve('… nadie se moja: se arriman y esperan', moj === 0 && ids.every((i) => !enIsla(P, i) && P.vivo[i]), moj); ve('… y el aviso dice que es cosa de Astillero', av.length === 1 && av[0].astillero === true && av[0].bando === 0, av);
    const E2 = []; P.orden(0, { q: 'mover', ids, x: -240, z: 60 }); corre(P, 3, null, E2); ve('… a un lugar donde no se llega ni cruzando, el aviso no lo dice', (() => { const Q = nueva(), L = gente(Q, 0, ['tan'], PLAYA.x, PLAYA.z), E = []; Q.orden(0, { q: 'mover', ids: L, x: -206, z: -96 }); corre(Q, 2, null, E); const a = E.filter((e) => e.q === 'aviso' && e.clase === 'nohaypaso'); return a.length <= 1 && E2.every((e) => e.clase !== 'nohaypaso'); })());
    P.crea(0, 'astillero', ASTI.x, ASTI.z); ve('… con el Astillero hecho, la misma orden cruza', P.cruza[0] === 1 && P.orden(0, { q: 'mover', ids, x: FARO.x, z: FARO.z - 8 }) && (corre(P, 200), ids.every((i) => enIsla(P, i))), ids.map((i) => [Math.round(P.x[i]), Math.round(P.z[i])]));
    ve('… y el otro bando sigue sin saber', P.cruza[1] === 0 && (() => { const L = gente(P, 1, ['fus', 'fus'], -PLAYA.x, PLAYA.z); let moj = 0; P.orden(1, { q: 'mover', ids: L, x: FARO.x, z: FARO.z - 8 }); corre(P, 60, (P) => { for (const i of L) if (P.flota[i]) moj++; }); return moj === 0; })());
  }
  // el que persigue no se mete al agua solo; al que está en el agua se le tira desde la orilla
  { const P = nueva({ permiso: [0] }), isla = gente(P, 1, ['fus', 'fus'], FARO.x - 20, FARO.z + 22), costa = gente(P, 0, ['fus', 'fus', 'fus', 'at'], -52, -112); let moj = 0; for (const i of isla) P.orden(1, { q: 'guardia', ids: [i] });
    corre(P, 40, (P) => { for (const i of costa) if (P.flota[i]) moj++; for (const i of [...isla, ...costa]) P.hp[i] = P.hpMax[i]; }); ve('el que no tiene orden no se mete al agua a perseguir, aunque sepa cruzar', moj === 0 && costa.every((i) => !mojado(P, i)), moj);
    const k = atraque(P, P.ast[0]), bote = P.crea(1, 'pesq', -40, -140, 0), E = []; P.orden(1, { q: 'guardia', ids: [bote] }); moj = 0; ve('atacar a un barco: se le tira desde la orilla, sin mojarse', P.orden(0, { q: 'atacar', ids: costa, blanco: bote }) && (corre(P, 40, (P) => { for (const i of costa) if (P.flota[i]) moj++; for (const i of [...isla, ...costa]) P.hp[i] = P.hpMax[i]; }, E), moj === 0), [moj, P.no]);
    ve('atacar a uno de la isla: cruzan y le tiran al pisar', P.orden(0, { q: 'atacar', ids: costa, blanco: isla[0] }) && (() => { let mojados = 0, tirosAFlote = 0; corre(P, 120, (P) => { for (const i of costa) { if (P.flota[i]) mojados++; P.hp[i] = P.hpMax[i]; } for (const e of P.eventos) if (e.q === 'tiro' && costa.includes(e.de) && P.flota[e.de]) tirosAFlote++; }); return mojados > 0 && tirosAFlote === 0 && !P.vivo[isla[0]]; })(), [P.no, P.vivo[isla[0]]]);
  }
}

/* ------------------------------------------------------------ cruzar bajo fuego */
if (parte('e')) {
  { const P = nueva({ permiso: [0] }), guardia = gente(P, 1, ['fus', 'fus', 'fus', 'fus', 'at', 'at'], FARO.x - 22, FARO.z + 20), van = gente(P, 0, ['fus', 'fus', 'fus', 'fus', 'fus', 'fus', 'fus', 'fus', 'tan', 'tan'], PLAYA.x, PLAYA.z), E = []; for (const i of guardia) P.orden(1, { q: 'guardia', ids: [i] });
    let tirosAFlote = 0, recibidos = 0, parados = 0, aTiro = 0; const antes = new Map(); P.orden(0, { q: 'avanzar', ids: van, x: FARO.x, z: FARO.z });
    corre(P, 110, (P) => { for (const e of P.eventos) if (e.q === 'tiro') { if (van.includes(e.de) && P.flota[e.de]) tirosAFlote++; if (van.includes(e.a) && P.flota[e.a]) recibidos++; }
      for (const i of van) { if (!P.vivo[i]) continue; const a = antes.get(i); if (a && P.flota[i] && !P.bote[i] && a[2] && !a[3] && guardia.some((g) => P.vivo[g] && H(P.x[g] - P.x[i], P.z[g] - P.z[i]) < F.ran[P.tipo[i]] - 2)) { aTiro++; if (H(P.x[i] - a[0], P.z[i] - a[1]) * 20 < 1) parados++; } antes.set(i, [P.x[i], P.z[i], P.flota[i], P.bote[i]]); } }, E);
    anota('tiros recibidos a flote, cruzando contra seis', recibidos); ve('bajo fuego: a flote les tiran y ellos no tiran', recibidos > 5 && tirosAFlote === 0, [recibidos, tirosAFlote]);
    ve('… y no se frenan con el blanco a tiro: siguen hasta pisar', aTiro > 40 && parados < aTiro * 0.03, [parados, aTiro]); ve('… los que llegan pelean en tierra', E.some((e) => e.q === 'tiro' && van.includes(e.de) && !P.flota[e.de] && enIsla(P, e.de)) && van.every((i) => !P.vivo[i] || !P.flota[i]), van.filter((i) => P.vivo[i]).length);
  }
  { const P = nueva({ permiso: [0] }), [seco, flota] = gente(P, 0, ['fus', 'fus'], PLAYA.x, PLAYA.z); P.orden(0, { q: 'mover', ids: [flota], x: FARO.x, z: FARO.z }); corre(P, 30); const d0 = P.hp[seco], f0 = P.hp[flota], va = P.flota[flota] === 1;
    dana(P, seco, 20, -1, 1, 0, 0, 'fusil'); dana(P, flota, 20, -1, 1, 0, 0, 'fusil'); ve('el que va a flote recibe la mitad', va && Math.abs((f0 - P.hp[flota]) * 2 - (d0 - P.hp[seco])) < 1e-3 && d0 - P.hp[seco] > 0, [d0 - P.hp[seco], f0 - P.hp[flota]]);
    const d1 = P.hp[seco], f1 = P.hp[flota]; dana(P, seco, 20, -1, 1, 0, 0, 'obus'); dana(P, flota, 20, -1, 1, 0, 0, 'obus'); ve('… con cualquier arma', Math.abs((f1 - P.hp[flota]) * 2 - (d1 - P.hp[seco])) < 1e-3, [d1 - P.hp[seco], f1 - P.hp[flota]]);
  }
}

/* ------------------------------------------------------------ el Pesquero y lo que se junta */
const deBote = (P) => (e) => e.q === 'descarga' && F.pesca[P.tipo[e.id]] === 1;
const botesDe = (P, b) => [...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => F.pesca[P.tipo[i]] === 1), llevan = (P, L) => L.reduce((v, i) => v + P.carga[i], 0), sacado = (P) => P.mares.reduce((v, c) => v + c.max - c.q, 0);
if (parte('f')) {
  { const P = nueva({ permiso: [0] }), a = P.ast[0], E = [], pob = P.eco[0].pob, h0 = P.eco[0].r.h, k = atraque(P, a), ax = P.mar.cx(k), az = P.mar.cz(k);
    const dadas = [0, 1, 2, 3].map(() => P.orden(0, { q: 'producir', edif: a, k: 'pesq' })); ve('el Astillero saca pesqueros a 80 de chatarra, hasta cuatro', dadas.every(Boolean) && h0 - P.eco[0].r.h === 320 && !P.orden(0, { q: 'producir', edif: a, k: 'pesq' }) && P.no === 'topemar', [dadas, P.no]);
    let pisa = 0, nace = -1, lejos = 0; corre(P, 27, (P) => { const L = botesDe(P, 0); if (L.length && nace < 0) { nace = P.t; lejos = H(P.x[L[0]] - ax, P.z[L[0]] - az); } pisa += varado(P, L); }, E);
    let B = botesDe(P, 0); ve('el primero sale a los 25 s, al agua, en el atraque', B.length === 1 && Math.abs(nace - 25) < 0.2 && lejos < 6 && mojado(P, B[0]) && pisa === 0, [B.length, nace, lejos]); ve('… y sale a pescar solo', P.oficio[B[0]] === PESCA && P.marDe[B[0]] >= 0 && P.mares[P.marDe[B[0]]].g === 1, [P.oficio[B[0]], P.marDe[B[0]]]);
    corre(P, 80, (P) => { pisa += varado(P, botesDe(P, 0)); }, E); B = botesDe(P, 0); ve('los cuatro no ocupan lugar', B.length === 4 && P.eco[0].pob === pob && F.pob[T.pesq] === 0, [B.length, P.eco[0].pob, pob]);
    // el viaje entero de uno
    const i = B[0], j = P.marDe[i], c = P.mares[j], fases = new Set(), D = []; let tope = 0, c0 = -1, t0 = -1, ritmo = 0; corre(P, 200, (P) => { fases.add(P.fase[i]); tope = Math.max(tope, P.carga[i]); pisa += varado(P, botesDe(P, 0)); if (P.fase[i] === 1 && P.marcha[i] === 0) { if (c0 < 0 || P.carga[i] < c0) { c0 = P.carga[i]; t0 = P.t; } else if (P.t - t0 >= 10 && !ritmo) ritmo = (P.carga[i] - c0) / (P.t - t0); } else c0 = -1; for (const e of P.eventos) if (e.q === 'descarga' && e.id === i) D.push(e); }, E);
    ve('va, carga, vuelve y descarga', fases.has(0) && fases.has(1) && fases.has(2) && D.length >= 3, [...fases, D.length]); ve('… carga 20, a 0,53 por segundo', Math.abs(tope - MAR.carga) < 0.02 && Math.abs(ritmo - MAR.ritmo) < 0.01, [tope, ritmo]);
    ve('… y entra a la caja lo que trae: 20 de lo que da el campo', D.every((e) => e.n === MAR.carga && e.k === c.k && e.bando === 0 && H(e.x - ax, e.z - az) <= MAR.mano + 0.5), D.slice(0, 2));
    const desc = E.filter(deBote(P)).reduce((v, e) => v + e.n, 0); ve('… no se pierde ni se inventa nada: lo que salió del mar es lo que entró más lo que llevan', Math.abs(sacado(P) - desc - llevan(P, botesDe(P, 0))) < 0.01 && pisa === 0, [sacado(P), desc, llevan(P, botesDe(P, 0)), pisa]);
    anota('viajes de un Pesquero en la caleta, en 200 s', D.length);
    ve('con cuatro vivos no se encarga otro; si cae uno, sí', P.puede(0, { q: 'producir', edif: a, k: 'pesq' }) === 'topemar' && (P.mata(B[3]), corre(P, 0.05), P.puede(0, { q: 'producir', edif: a, k: 'pesq' }) === ''), P.puede(0, { q: 'producir', edif: a, k: 'pesq' }));
  }
  { // cuánto rinde: cuatro en la caleta, cinco minutos
    const P = nueva({ permiso: [0] }), B = [0, 1, 2, 3].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)), E = []; P.orden(0, { q: 'pescar', ids: B }); corre(P, 300, null, E); const n = E.filter(deBote(P)).reduce((v, e) => v + e.n, 0);
    anota('lo que trae cada Pesquero por minuto, con el Astillero en la caleta', +(n / 4 / 5).toFixed(1)); ve('un Pesquero rinde como un obrero: entre 20 y 34 por minuto', n / 20 > 19 && n / 20 < 35, n / 20);
  }
  { // el campo se agota
    const P = nueva({ permiso: [0] }), B = [0, 1, 2, 3].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)), E = []; P.orden(0, { q: 'pescar', ids: B, campo: 2 }); ve('mandados a un campo, van a ése, cada uno a su lugar', B.every((i) => P.marDe[i] === 2) && P.mares[2].g === 4 && new Set(B.map((i) => P.puesto[i])).size === 4 && [...P.mares[2].quien].sort().join() === [...B].sort().join());
    ve('… y el quinto, que no entra, va a otro', (() => { const i = P.crea(0, 'pesq', ASTI.x + 20, ASTI.z - 22, 0); const r = P.orden(0, { q: 'pescar', ids: [i], campo: 2 }), ok = r && P.marDe[i] >= 0 && P.marDe[i] !== 2 && P.mares[2].g === 4; P.mata(i); return ok; })());
    P.mares[2].q = 50; const s0 = sacado(P) - llevan(P, B); corre(P, 150, null, E); const av = E.filter((e) => e.q === 'aviso' && e.clase === 'agotado'); ve('campo agotado: se avisa una vez, con qué era y cuál', P.mares[2].q === 0 && av.length === 1 && av[0].k === 'h' && av[0].mar === 2 && av[0].bando === 0, av);
    ve('… los pesqueros siguen en otro, y ése ya no se puede pedir', B.every((i) => P.oficio[i] === PESCA && P.marDe[i] >= 0 && P.marDe[i] !== 2) && P.mares[2].g === 0 && P.puede(0, { q: 'pescar', ids: B, campo: 2 }) === 'nada', B.map((i) => P.marDe[i]));
    ve('… y lo que quedaba llegó entero', Math.abs(E.filter(deBote(P)).reduce((v, e) => v + e.n, 0) + llevan(P, B) - (sacado(P) - s0)) < 0.01, [E.filter(deBote(P)).reduce((v, e) => v + e.n, 0), llevan(P, B), sacado(P) - s0]);
  }
  { // el Astillero cae: esperan con la carga; con otro, siguen. Y el faro propio es muelle
    const P = nueva({ permiso: [0] }), B = [0, 1].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)), E = []; P.orden(0, { q: 'pescar', ids: B, campo: 0 }); corre(P, 30); P.mata(P.ast[0]); corre(P, 90, null, E);
    ve('sin Astillero ni faro: terminan de cargar y esperan con la carga encima', B.every((i) => P.vivo[i] && P.oficio[i] === PESCA && Math.abs(P.carga[i] - MAR.carga) < 0.02 && P.marcha[i] === 0 && mojado(P, i)) && !E.some(deBote(P)), B.map((i) => [P.oficio[i], P.carga[i], P.marcha[i]]));
    ve('… y «pescar» contesta que no hay dónde dejar', !P.orden(0, { q: 'pescar', ids: B }) && P.no === 'sinmuelle', P.no);
    const a2 = P.crea(0, 'astillero', ASTI.x, ASTI.z), E2 = []; corre(P, 60, null, E2); ve('… con un Astillero nuevo descargan y siguen', E2.filter(deBote(P)).length >= 2 && B.every((i) => P.oficio[i] === PESCA), E2.filter(deBote(P)).length);
    const faro = P.pueblos.find((p) => P.x[p] === FARO.x && P.z[p] === FARO.z); cambia(P, faro, 0); const kf = atraque(P, faro), E3 = []; ve('el faro propio tiene dónde atracar', kf >= 0 && P.alBorde(faro, P.mar.cx(kf), P.mar.cz(kf)) <= MAR.atraca, kf);
    ve('… y los mandados al naufragio descargan en el faro, que queda más cerca', P.orden(0, { q: 'pescar', ids: B, campo: 4 }) && (corre(P, 220, null, E3), E3.filter(deBote(P)).filter((e) => e.k === 'h').length >= 4 && E3.filter(deBote(P)).filter((e) => e.k === 'h').every((e) => H(e.x - P.mar.cx(kf), e.z - P.mar.cz(kf)) <= MAR.mano + 0.5)), E3.filter(deBote(P)).map((e) => [Math.round(e.x), Math.round(e.z)]));
    cambia(P, faro, 1); const E4 = []; corre(P, 160, null, E4); ve('… si el faro cambia de mano, vuelven al Astillero', E4.filter(deBote(P)).length >= 1 && E4.filter(deBote(P)).slice(1).every((e) => H(e.x - ASTI.x, e.z - ASTI.z) < 40), E4.filter(deBote(P)).map((e) => [Math.round(e.x), Math.round(e.z)]));
  }
  { // huir y volver
    const P = nueva({ permiso: [0] }), a = P.ast[0], B = [0, 1, 2].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)), E = []; P.orden(0, { q: 'pescar', ids: B, campo: 2 }); corre(P, 45); const cargaban = llevan(P, B) > 5;
    const malos = gente(P, 1, ['tan', 'tan', 'tan'], -250, -78); for (const i of malos) P.orden(1, { q: 'guardia', ids: [i] }); let pisa = 0; corre(P, 25, (P) => { pisa += varado(P, B); for (const i of B) P.hp[i] = P.hpMax[i]; P.hp[a] = P.hpMax[a]; }, E);
    ve('con el enemigo encima se guardan solos en el Astillero', cargaban && B.every((i) => P.fuera[i] === 1 && P.oficio[i] === GUARDADO) && P.gente[a] === 3 && pisa === 0, [B.map((i) => [P.fuera[i], P.oficio[i]]), P.gente[a]]);
    ve('… dejan lo que traían al entrar', E.filter(deBote(P)).length >= 2 && llevan(P, B) === 0, [E.filter(deBote(P)).length, llevan(P, B)]);
    const h = B.map((i) => P.hp[i]); corre(P, 10); ve('… adentro no les tiran', B.every((i, q) => P.hp[i] === h[q]));
    for (const i of malos) P.mata(i); const E2 = []; corre(P, 70, (P) => { pisa += varado(P, B); }, E2); ve('… y cuando pasa salen y vuelven a pescar al mismo campo', B.every((i) => !P.fuera[i] && P.oficio[i] === PESCA && P.marDe[i] === 2) && P.gente[a] === 0 && pisa === 0 && E2.some(deBote(P)), B.map((i) => [P.fuera[i], P.oficio[i], P.marDe[i]]));
    dana(P, B[0], 5, -1, 1, P.x[B[0]] + 20, P.z[B[0]], 'fusil'); let entro = 0, otros = 0; corre(P, 22, (P) => { if (P.oficio[B[0]] === GUARDADO) entro++; if (P.fuera[B[1]] || P.fuera[B[2]]) otros++; }); ve('con un tiro solo también corre a guardarse, él y nadie más, y sale enseguida', entro > 20 && !otros && !P.fuera[B[0]] && P.oficio[B[0]] === PESCA, [entro, otros, P.fuera[B[0]], P.oficio[B[0]]]);
    const malos2 = gente(P, 1, ['tan', 'tan', 'tan'], -250, -78); for (const i of malos2) P.orden(1, { q: 'guardia', ids: [i] }); corre(P, 25, (P) => { for (const i of B) P.hp[i] = 5e3; P.hp[a] = P.hpMax[a]; });
    ve('la orden de la persona saca al guardado, y la cumple aunque siga el enemigo', B.every((i) => P.fuera[i] === 1) && P.orden(0, { q: 'mover', ids: [B[1]], x: -200, z: -100 }) && (corre(P, 25, (P) => { for (const i of B) P.hp[i] = 5e3; }), !P.fuera[B[1]] && H(P.x[B[1]] + 200, P.z[B[1]] + 100) < 12 && P.gente[a] === 2), [P.fuera[B[1]], Math.round(P.x[B[1]]), Math.round(P.z[B[1]]), P.gente[a]]);
    P.mata(a); corre(P, 1); ve('si el Astillero cae con ellos adentro, quedan en el agua, vivos', B.every((i) => P.vivo[i] && !P.fuera[i] && mojado(P, i)) && varado(P, B) === 0);
    ve('un pesquero que se hunde deja su lugar en el campo', (() => { const Q = nueva({ permiso: [0] }), L = [0, 1].map((q) => Q.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)); Q.orden(0, { q: 'pescar', ids: L, campo: 2 }); corre(Q, 5); Q.mata(L[0]); return Q.mares[2].g === 1 && Q.mares[2].quien.filter((i) => i >= 0).join() === String(L[1]); })());
  }
  { // la computadora con barcos: no se rompe, no los manda a tierra y no se queda esperando
    const P = nueva({ permiso: [0, 1], semilla: 7 }); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); const B = [0, 1].flatMap((b) => [0, 1, 2, 3].map((q) => P.crea(b, 'pesq', (b ? -1 : 1) * (ASTI.x + q * 4), ASTI.z - 22, 0))), E = []; for (const b of [0, 1]) P.orden(b, { q: 'pescar', ids: B.filter((i) => P.bando[i] === b) });
    let pisa = 0; corre(P, 300, (P) => { pisa += varado(P, B); }, E); const d = [0, 1].map((b) => E.filter((e) => e.q === 'descarga' && B.includes(e.id) && e.bando === b).length);
    ve('con la computadora en los dos bandos, cinco minutos: los pesqueros pescan y nadie pisa tierra', pisa === 0 && d[0] > 8 && d[1] > 8 && !P.fin, [pisa, d]); anota('descargas de cuatro pesqueros de la computadora en 5 min', d.join(' y '));
  }
}

/* ------------------------------------------------------------ la fuerza, los pueblos y la rendición */
if (parte('g')) {
  const P = nueva({ permiso: [0] }), ids = gente(P, 0, ['fus', 'fus', 'fus', 'fus', 'tan', 'tan'], PLAYA.x, PLAYA.z), total = P.fuerza(0), cerca0 = P.fuerza(0, PLAYA.x, PLAYA.z, 60); P.orden(0, { q: 'mover', ids, x: FARO.x, z: FARO.z - 8 });
  let ok = 0, n = 0, c = { x: 0, z: 0 }; corre(P, 60, (P) => { if (ids.every((i) => P.flota[i]) && !n) { n = P.n; c = { x: P.x[ids[0]], z: P.z[ids[0]] }; ok = P.fuerza(0, c.x, c.z, 80) === 0 && P.fuerza(0) === total && !P.armado(0, c.x, c.z, 80) ? 1 : 0; } });
  ve('lo que va a flote no cuenta como fuerza en ningún lugar, y en el total sí', cerca0 > 0 && n > 0 && ok === 1, [cerca0, n, ok]);
  corre(P, 100); const faro = P.pueblos.find((p) => P.x[p] === FARO.x && P.z[p] === FARO.z); corre(P, PUEBLO.abre - P.t + PUEBLO.toma + 10); ve('en tierra, el faro vacío se toma parándose al lado', P.bando[faro] === 0 && ids.every((i) => enIsla(P, i)), P.bando[faro]);
  { const Q = nueva({ permiso: [0] }), f = Q.pueblos.find((p) => Q.x[p] === FARO.x && Q.z[p] === FARO.z), k = atraque(Q, f), B = [0, 1, 2, 3].map((q) => Q.crea(0, 'pesq', Q.mar.cx(k) + q * 3, Q.mar.cz(k), 0)); for (const i of B) Q.orden(0, { q: 'guardia', ids: [i] }); corre(Q, PUEBLO.abre + 40);
    ve('un barco no toma pueblos: cuatro pesqueros pegados al faro y sigue vacío', Q.bando[f] === 2 && Q.toma[f] === 0 && Q.fuerza(0, FARO.x, FARO.z, 60) === 0, [Q.bando[f], Q.toma[f]]);
    cambia(Q, f, 1); dana(Q, f, Q.hp[f] + 1, -1, 0, 0, 0, 'perforante', T.pesq); ve('el pueblo que rinde un barco queda vacío', Q.bando[f] === 2, Q.bando[f]);
    cambia(Q, f, 1); dana(Q, f, Q.hp[f] + 1, -1, 0, 0, 0, 'fusil', T.fus); ve('… y el que rinde la tropa, es suyo', Q.bando[f] === 0, Q.bando[f]);
  }
}


/* ------------------------------------------------------------ una partida entera por guion, y lo mismo vuelto a jugar */
/** La mano del guion, bando 0: Astillero con dos obreros, dos pesqueros, Cuartel, seis fusileros, y a tomar el faro cruzando a pie. Sólo órdenes de verdad, las que da la pantalla. Devuelve lo que fue pasando. */
function guion(P) {
  const b = 0, B = P.mapa.bases[b], de = (k) => P.edis[b].filter((e) => P.tipo[e] === T[k]), hechos = (k) => de(k).filter((e) => P.obra[e] >= 1), mios = (k) => [...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => P.tipo[i] === T[k]), S = { ast: 0, cua: 0, pesq: 0, fus: 0, va: 0, faro: 0, negadas: 0 };
  const lugar = (k, R, sesgo) => { let m = null, w = Infinity; for (let z = B.z - R; z <= B.z + R; z += 3) for (let x = B.x - R; x <= B.x + R; x += 3) if (!P.cabe(b, k, x, z)) { const d = H(x - B.x, z - B.z) + sesgo(x, z); if (d < w) { w = d; m = { x, z }; } } return m; };
  const faro = P.pueblos.find((p) => P.x[p] === FARO.x && P.z[p] === FARO.z), manda = (o) => { const r = P.orden(b, o); if (!r) S.negadas++; return r; };
  return { S, juega() {
    if (P.n % 20 !== 3 || P.fin) return; const libres = mios('obr').filter((i) => P.oficio[i] === 1 && !P.fuera[i]);   // los que están juntando
    if (!S.ast && !P.puede(b, { q: 'construir', tipo: 'astillero' })) { const p = lugar('astillero', 110, () => 0); if (p && manda({ q: 'construir', ids: libres.slice(0, 2), tipo: 'astillero', ...p })) S.ast = P.t; }
    else if (S.pesq >= 2 && !S.cua && !P.puede(b, { q: 'construir', tipo: 'cuartel' })) { const p = lugar('cuartel', 45, (x, z) => (z < B.z ? 0 : 30)); if (p && manda({ q: 'construir', ids: libres.slice(0, 2), tipo: 'cuartel', ...p })) S.cua = P.t; }
    const a = hechos('astillero')[0]; if (a !== undefined && S.pesq < 2 && !P.puede(b, { q: 'producir', edif: a, k: 'pesq' }) && manda({ q: 'producir', edif: a, k: 'pesq' })) S.pesq++;
    const c = hechos('cuartel')[0]; if (c !== undefined && S.pesq >= 2 && S.fus < 6 && !P.puede(b, { q: 'producir', edif: c, k: 'fus' }) && manda({ q: 'producir', edif: c, k: 'fus' })) S.fus++;
    const F6 = mios('fus'); if (!S.va && F6.length >= 6 && P.cruza[b] && P.t > PUEBLO.abre - 40 && manda({ q: 'avanzar', ids: F6, x: FARO.x - 8, z: FARO.z + 4, blanco: -1, campo: -1, cola: false })) S.va = P.t;
    if (!S.faro && P.bando[faro] === b) S.faro = P.t;
  } };
}
if (parte('h')) {
  const cab = { semilla: 2024, bandos: [{ fac: 'EFE' }, { fac: 'ZAL' }], nivel: 1, modo: 'base', mapa: m.semilla, cual: 'estrecho', marca: 'mar', cuando: 0 }, P = nace(cab, { mapa: m }), C = new Cinta(P, cab), G = guion(P), E = [], Hs = [], faro = P.pueblos.find((p) => P.x[p] === FARO.x && P.z[p] === FARO.z); let medio = '', pisa = 0, aFlote = 0, tomaAFlote = 0;
  while (P.t < 600 && !P.fin) { G.juega(); P.paso(); for (const e of P.eventos) if (['cruza', 'flota', 'descarga', 'pueblo', 'levantado', 'aviso'].includes(e.q)) E.push({ ...e, t: P.t }); pisa += varado(P, botesDe(P, 0)); for (let a = 0; a < P.cuantas[0]; a++) if (P.flota[P.lista[0][a]]) aFlote++; if (P.toma[faro] > 0 && P.bando[faro] === 2 && ![...P.lista[0].subarray(0, P.cuantas[0])].some((i) => !P.flota[i] && F.arma[P.tipo[i]] && H(P.x[i] - FARO.x, P.z[i] - FARO.z) < PUEBLO.cerca + 2)) tomaAFlote++; P.eventos.length = 0; if (P.n % 1200 === 0) Hs[P.n / 1200] = P.huella(); if (P.n === 6600) medio = C.texto(); }
  const S = G.S, pesca = E.filter((e) => e.q === 'descarga' && e.bando === 0 && F.pesca[P.tipo[e.id]] === 1), suma = pesca.reduce((v, e) => v + e.n, 0);
  anota('la partida del guion', `Astillero pedido a los ${Math.round(S.ast)} s, permiso a los ${Math.round(E.find((e) => e.q === 'cruza')?.t ?? -1)}, salen al faro a los ${Math.round(S.va)}, faro tomado a los ${Math.round(S.faro)}; pescado ${Math.round(suma)} en ${pesca.length} viajes; órdenes negadas ${S.negadas}`);
  ve('la partida del guion: levanta el Astillero con obreros y aprende a cruzar', S.ast > 0 && E.some((e) => e.q === 'levantado' && e.tipo === 'astillero' && e.bando === 0) && E.filter((e) => e.q === 'cruza' && e.bando === 0).length === 1 && P.cruza[0] === 1, S);
  ve('… saca dos pesqueros que pescan solos y traen a la caja', S.pesq === 2 && pesca.length >= 10 && suma >= 200 && pisa === 0, [S.pesq, pesca.length, suma, pisa]);
  ve('… cruza a pie con seis fusileros y toma el faro', S.va > 0 && S.faro > S.va && P.bando[faro] === 0 && aFlote > 600 && E.filter((e) => e.q === 'flota' && e.si && e.t > S.va).length >= 6 && tomaAFlote === 0, [S, P.bando[faro], aFlote, tomaAFlote]);
  ve('… y la computadora del otro lado sigue jugando sin romperse (desde que sabe del mar hace su Astillero: lo mira pruebas/flota.mjs)', !P.fin && P.cuantas[1] > 8, [P.fin, P.cuantas[1]]);
  // lo mismo, vuelto a jugar: la misma huella
  const d = C.datos(), texto = C.texto(), L = lee(texto), R = new Repite(L, { mapa: m, mojones: 6 }); R.avanza(d.n);
  ve('grabada y vuelta a jugar da la misma huella, con «pescar», el Astillero y el cruce adentro', L.cab.cual === 'estrecho' && d.ordenes.some((o) => o.o.q === 'construir' && o.o.tipo === 'astillero') && d.ordenes.some((o) => o.o.k === 'pesq') && !R.desvio && R.P.huella() === d.huella, [d.ordenes.length, R.desvio]); anota('órdenes de la partida del guion y bytes del texto', `${d.ordenes.length} y ${texto.length}`);
  let otra = 0; for (const n of [7200, 2400, 9600, 4800]) { R.acerca(n); R.avanza(n); if (R.P.huella() !== Hs[n / 1200]) otra++; } R.acerca(d.n); R.avanza(d.n); ve('… volviendo atrás cuatro veces cae en el mismo lugar', !otra && !R.desvio && R.P.huella() === d.huella, otra);
  const g = lee(medio), R2 = new Repite(g, { mapa: m }); R2.avanza(g.n); const Q = R2.suelta(), C2 = new Cinta(Q, null, g, R2.testigo, R2.bravos); let k = g.ordenes.length; while (Q.n < d.n) { for (; k < d.ordenes.length && d.ordenes[k].n <= Q.n; k++) Q.orden(d.ordenes[k].b, { ...d.ordenes[k].o }); Q.paso(); Q.eventos.length = 0; }
  ve('… y guardada a los 5:30 y seguida con las mismas órdenes termina igual', Q.huella() === d.huella && C2.datos().ordenes.length === d.ordenes.length, [Q.huella(), d.huella]);
  // la orden nueva, sola: se escribe corta y se lee igual
  { const Q = nace({ ...cab, semilla: 5 }, { mapa: m }), C3 = new Cinta(Q, { ...cab, semilla: 5 }); for (const k of REC) Q.eco[0].r[k] += 0; const a = Q.crea(0, 'astillero', ASTI.x, ASTI.z), B = [0, 1, 2].map((q) => Q.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)); Q.orden(0, { q: 'pescar', ids: B, campo: 4, x: 3.3333, z: 2, blanco: -1, cola: false }); Q.orden(0, { q: 'pescar', ids: [B[0]] });
    const o = C3.datos().ordenes; ve('«pescar» queda en la cinta sin lo que sobra, y se lee igual', o.length === 2 && JSON.stringify(o[0].o) === JSON.stringify({ q: 'pescar', ids: B, campo: 4 }) && JSON.stringify(o[1].o) === JSON.stringify({ q: 'pescar', ids: [B[0]] }) && JSON.stringify(lee(C3.texto()).ordenes.map((x) => x.o)) === JSON.stringify(o.map((x) => x.o)), o.map((x) => x.o)); }
}

/* ------------------------------------------------------------ con leyes: las cuatro propias */
if (parte('i')) for (const fac of ['ASC', 'FCU', 'NAS', 'ZJP']) {
  const P = nueva({ facs: [fac, 'EFE'], semilla: 11 }), S = fac + ': ', B0 = m.bases[0];
  ve(S + 'el Astillero existe y cuesta chatarra', P.conLey === 1 && P.puede(0, { q: 'construir', tipo: 'astillero' }) === '' && P.ley[0].cosa(P, 0, 'astillero')?.$.h >= 150 && P.cabe(0, 'astillero', ASTI.x, ASTI.z) === '' && P.cabe(0, 'astillero', B0.x + 30, B0.z + 40) === 'orilla', [P.puede(0, { q: 'construir', tipo: 'astillero' }), P.ley[0].cosa(P, 0, 'astillero'), P.cabe(0, 'astillero', ASTI.x, ASTI.z)]);
  const a = P.crea(0, 'astillero', ASTI.x, ASTI.z), E = []; corre(P, 1, null, E); ve(S + 'terminado, enseña a cruzar', P.cruza[0] === 1 && E.some((e) => e.q === 'cruza'));
  const r0 = { ...P.eco[0].r }, dio = P.orden(0, { q: 'producir', edif: a, k: 'pesq' }); let pisa = 0; corre(P, 150, (P) => { pisa += varado(P, botesDe(P, 0)); }, E); const B = botesDe(P, 0), desc = E.filter(deBote(P));
  ve(S + 'saca el Pesquero, que pesca y trae a su caja', dio && B.length === 1 && desc.length >= 2 && pisa === 0 && desc.every((e) => e.n > 0 && REC.includes(e.k)), [dio, P.no, B.length, desc.length, desc[0]]); anota(S + 'lo que anota la descarga de 20 de pesca', desc[0] ? `${desc[0].n} de ${desc[0].k}` : '-');
  const todos = gente(P, 0, tropa, PLAYA.x, PLAYA.z), antes = new Map(), largo = {}, t1 = {}; let tiros = 0; corre(P, fac === 'ASC' ? 15 : 2); const ids = todos.filter((i) => P.freno[i] > 0), dormidos = todos.filter((i) => !ids.includes(i)), total = P.pesa(0); P.orden(0, { q: 'mover', ids: todos, x: FARO.x, z: FARO.z - 8 }); let pesaAFlote = -1;   // la Comuna saca apagados a los que no le entran: ésos no se mueven, ni para cruzar
  ve(S + (fac === 'ASC' ? 'tiene prendidos a algunos' : 'no tiene a nadie frenado'), fac === 'ASC' ? ids.length >= 1 && dormidos.length >= 1 : ids.length === todos.length, [ids.length, todos.length]);
  corre(P, 170, (P) => { for (const i of ids) { const q = antes.get(i); if (q && q[2] && P.flota[i] && !P.bote[i]) largo[i] = (largo[i] ?? 0) + H(P.x[i] - q[0], P.z[i] - q[1]); if (P.flota[i] && !P.bote[i]) t1[i] = (t1[i] ?? 0) + 1; antes.set(i, [P.x[i], P.z[i], P.flota[i]]); } if (pesaAFlote < 0 && ids.every((i) => P.flota[i])) pesaAFlote = P.pesa(0, P.x[ids[0]], P.z[ids[0]], dormidos.length ? 8 : 60) === 0 && (fac === 'ASC' ? P.pesa(0) > 0 : Math.abs(P.pesa(0) - total) < 1e-6) ? 1 : 0; /* en la Comuna el total cambia solo: pesa según quién está prendido */ for (const e of P.eventos) if (e.q === 'tiro' && ids.includes(e.de) && P.flota[e.de]) tiros++; });
  const v = ids.map((i) => (largo[i] / t1[i]) * 20); ve(S + 'su gente cruza a la isla, a 4 m/s y sin tirar' + (dormidos.length ? '; los apagados se quedan en seco' : ''), ids.every((i) => P.vivo[i] && enIsla(P, i) && !P.flota[i]) && v.every((x) => x > 3.4 && x < 4.02) && tiros === 0 && dormidos.every((i) => !mojado(P, i) && !P.flota[i]), [ids.map((i) => [Math.round(P.x[i]), Math.round(P.z[i]), P.flota[i]]), v.map((x) => +x.toFixed(2))]);
  ve(S + 'lo que va a flote no pesa en ningún lugar y sí en el total', pesaAFlote === 1, pesaAFlote);
  // la ley entera con la computadora, cinco minutos, con Astillero y pesqueros de los dos lados
  { const Q = nueva({ facs: [fac, fac === 'NAS' ? 'ZJP' : 'NAS'], permiso: [0, 1], semilla: 21 }); Q.computadora(0, { nivel: 2 }); Q.computadora(1, { nivel: 2 }); const L = [0, 1].flatMap((b) => [0, 1].map((q) => Q.crea(b, 'pesq', (b ? -1 : 1) * (ASTI.x + q * 4), ASTI.z - 22, 0))); for (const b of [0, 1]) Q.orden(b, { q: 'pescar', ids: L.filter((i) => Q.bando[i] === b) });
    let pisa = 0, h0 = ''; const E = []; corre(Q, 240, (Q) => { pisa += varado(Q, L); }, E); h0 = Q.huella(); ve(S + 'cuatro minutos con la computadora de los dos lados, que ya saben cruzar: no se rompe y pescan', pisa === 0 && E.filter(deBote(Q)).length > 8 && typeof h0 === 'number', [pisa, E.filter(deBote(Q)).length]); }
}

/* ------------------------------------------------------------ lo que tarda */
if (parte('j')) {
  const P = nueva({ permiso: [0] }), ids = []; for (let q = 0; q < 40; q++) ids.push(P.crea(0, q % 5 === 4 ? 'tan' : q % 5 === 3 ? 'at' : 'fus', PLAYA.x - 30 + (q % 10) * 4, PLAYA.z + 6 + Math.floor(q / 10) * 4, 0)); const B = [0, 1, 2, 3].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)); P.orden(0, { q: 'pescar', ids: B });
  corre(P, 5); P.orden(0, { q: 'avanzar', ids, x: FARO.x, z: FARO.z - 6 }); let peor = 0, suma = 0, n = 0, aFlote = 0, cruzando = 0, sumaC = 0;
  for (let k = 0; k < 20 * 100; k++) { const t = performance.now(); P.paso(); const d = performance.now() - t; P.eventos.length = 0; const f = ids.filter((i) => P.flota[i]).length; peor = Math.max(peor, d); suma += d; n++; aFlote = Math.max(aFlote, f); if (f >= 10) { cruzando++; sumaC += d; } }
  anota('El Estrecho con 40 cruzando y 4 pesqueros: ms por paso, media de los 100 s', +(suma / n).toFixed(2)); anota('… media con diez o más a flote', +(sumaC / Math.max(1, cruzando)).toFixed(2)); anota('… el paso más lento', +peor.toFixed(1)); anota('… a flote a la vez', aFlote);
  ve('40 cruzando: llegan, y el paso no pasa de 6 ms de media', aFlote >= 30 && ids.filter((i) => P.vivo[i] && enIsla(P, i)).length >= 38 && suma / n < 6 && sumaC / Math.max(1, cruzando) < 6, [aFlote, ids.filter((i) => enIsla(P, i)).length, suma / n, sumaC / Math.max(1, cruzando), peor]);
}


/* ------------------------------------------------------------ medidas para el plan (sólo con --medidas): lo que rinde cada campo de mar */
if (cuenta && parte('m')) {
  /** Cuatro pesqueros en esos campos, un minuto para llegar y cinco contados. Por pesquero y por minuto. */
  const rinde = (campos, conFaro, semilla) => { const mm = semilla === 1 ? m : arma('estrecho', semilla), P = nueva({ permiso: [0], mapa: mm }), B = [0, 1, 2, 3].map((q) => P.crea(0, 'pesq', ASTI.x + q * 4, ASTI.z - 22, 0)), E = []; if (conFaro) cambia(P, P.pueblos.find((p) => P.x[p] === 0 && P.z[p] < -100), 0);
    B.forEach((i, q) => P.orden(0, { q: 'pescar', ids: [i], campo: campos[q % campos.length] })); corre(P, 60); corre(P, 300, null, E); return E.filter(deBote(P)).reduce((v, e) => v + e.n, 0) / 4 / 5; };
  const fila = (campos, conFaro) => [1, 2, 3].map((s) => rinde(campos, conFaro, s).toFixed(1)).join(', ');
  anota('por minuto y Pesquero, tres semillas: cardumen y pecio de la caleta, desde el Astillero de casa', fila([0, 2], false));
  anota('… naufragio, desde casa', fila([4], false)); anota('… naufragio, desde el faro', fila([4], true)); anota('… salmuera, desde casa', fila([6], false)); anota('… salmuera, desde el faro', fila([6], true));
}

if (cuenta) for (const k in M) console.log(`  ${k}: ${M[k]}`);
console.log(`mar: ${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
