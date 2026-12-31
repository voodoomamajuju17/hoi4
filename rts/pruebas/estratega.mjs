/**
 * La computadora que construye. Una partida entera de Normal contra Normal mirada de punta a punta (que no se tape las calles, que nadie quede sin trabajo, encerrado ni con la obra a medias,
 * que los tiempos sean los del diseño y que termine); que no haga trampa; que se repita igual; que los niveles se noten; que sepa cerrar; y que se arregle en un mapa sin caminos y con piedras.
 */
import { Partida, TIPOS, estepa, vale, resumen } from './base.mjs';
import { patio } from './patio.mjs';
import { F, T } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';
const mm = (s) => (s === undefined ? 'nunca' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`), arma = (mapa, semilla, a, b) => { const P = new Partida({ mapa, semilla, modo: 'base' }).arranca(); if (a) P.computadora(0, { nivel: a }); if (b) P.computadora(1, { nivel: b }); return P; };

/** Juega hasta `tope` segundos anotando lo que no tiene que pasar. */
function juega(P, tope) {
  const M = P.mapa, calle = new Set(), R = { t1: [{}, {}], min: [[], []], ocioso: 0, sola: 0, encierro: 0, tapan: 0, choque: 0, T: [] }, cuenta = new Map(), n = (que, i, si) => { const k = que + i, a = cuenta.get(k); if (!si) return cuenta.delete(k), 0; const v = a && a.g === P.gen[i] ? a.n + 1 : 1; cuenta.set(k, { g: P.gen[i], n: v }); return v; }, tranquilo = (b, x, z) => !P.fuerza(1 - b, x, z, 75);
  for (const c of M.caminos) for (const p of c) for (let w = (c.ancho ?? 4) / 2, a = 0; a < 6; a++) calle.add(P.nav.celdaDe(p.x + Math.cos(a) * w, p.z + Math.sin(a) * w)).add(P.nav.celdaDe(p.x, p.z));
  while (!P.fin && P.t < tope) {
    const a = performance.now(); P.paso(); R.T.push(performance.now() - a);
    for (const e of P.eventos) { const S = R.t1[e.bando]; if (e.q === 'sale') S[e.tipo] ??= P.t; else if (e.q === 'levantado') { S[e.tipo] ??= P.t; if (e.tipo !== 'huerta' && P.celdas[e.id]?.some((k) => calle.has(k))) R.tapan++; } else if (e.q === 'etapa') S[`et${e.et}`] = P.t; else if (e.q === 'pueblo') S.toma ??= P.t; } P.eventos.length = 0;
    if (P.n % 20) continue; const pelean = [0, 0];
    for (let i = 0; i < P.tope; i++) {
      if (!P.vivo[i] || P.bando[i] > 1) continue; const t = P.tipo[i], b = P.bando[i], c = F.clase[t];
      if (F.edif[t]) { if (P.obra[i] < 1) { let hay = false; for (let a = 0; a < P.cuantas[b]; a++) { const j = P.lista[b][a]; if (P.tarea[j] === i && P.oficio[j] === 2) hay = true; } R.sola = Math.max(R.sola, n('o', i, !hay && tranquilo(b, P.x[i], P.z[i]))); } continue; }
      if (P.fuera[i]) continue; if (t === T.obr) { const j = P.oficio[i] === 0 && P.ord[i] === 0 && P.susto[i] < P.t && tranquilo(b, P.x[i], P.z[i]) ? P.mejorCampo(b, P.x[i], P.z[i], null) : -1; R.ocioso = Math.max(R.ocioso, n('w', i, j >= 0 && tranquilo(b, P.campos[j].x, P.campos[j].z))); } else if (P.t - Math.max(P.golpeT[i], P.tiroT[i]) < 4) pelean[b]++;
      if (c < 2) R.encierro = Math.max(R.encierro, n('e', i, P.nav.zona[c][P.nav.celdaDe(P.x[i], P.z[i])] !== P.nav.mayor[c]));
    }
    if (pelean[0] && pelean[1]) R.choque = Math.max(R.choque, (pelean[0] + pelean[1]) / 2); if (P.n % 1200 === 0) for (const b of [0, 1]) { const H = P.eco[b].historia, h = H.at(-1); R.min[b].push({ ...h, entra: h.juntado - (H.at(-7)?.juntado ?? 0), caja: P.eco[b].r.c + P.eco[b].r.h + P.eco[b].r.l }); }
  }
  return R;
}
const limpio = (R, de) => { vale(R.ocioso <= 20 && R.sola <= 45, `${de}: el obrero que más esperó con trabajo a mano, ${R.ocioso} s (tope 20); la obra que más esperó a alguien, ${R.sola} s (tope 45)`); vale(R.encierro <= 5 && !R.tapan, `${de}: nadie encerrado entre edificios (${R.encierro} s) ni edificios sobre un camino (${R.tapan})`); };

/* la partida entera. Los tiempos son los de la cosecha nueva (cada obrero rinde menos, así que todo llega más tarde y con más obreros). Es una sola partida: las medianas, que son la meta, se miden aparte con 30 o más, y acá la vara es un poco más ancha */
const P = arma(estepa(5), 5, 2, 2), R = juega(P, 3600), entre = (k, a, b) => { const L = R.t1.map((x) => x[k]); vale(L.every((t) => t >= a && t <= b), `${k}: ${L.map(mm).join(' y ')} (entre ${mm(a)} y ${mm(b)})`); }, al = (m, k) => R.min.map((x) => x[m - 1]?.[k]);
vale(!!P.fin && P.fin.gana >= 0, `Normal contra Normal termina: ${mm(P.t)}, ${P.fin ? `gana ${P.fin.gana ? 'la derecha' : 'la izquierda'} por ${P.fin.por}` : 'nadie'}`); limpio(R, 'entera');
entre('cuartel', 60, 130); entre('toma', 130, 290); entre('et2', 260, 380); entre('tan', 440, 640); entre('et3', 600, 940);
vale(al(3, 'obreros').every((v) => v >= 10) && al(8, 'obreros').every((v) => v >= 16) && al(12, 'obreros').every((v) => v >= 20), `obreros a los 3, 8 y 12: ${[3, 8, 12].map((m) => al(m, 'obreros').join(' y ')).join(' · ')}`);
const en10 = (al(10, 'entra')[0] + al(10, 'entra')[1]) / 2; const en3 = al(3, 'entra'); vale(en3.every((v) => v > 200 && v < 350) && en3[0] + en3[1] > 440 && en10 > 550 && en10 < 950, `lo que entra por minuto a los 3 y a los 10: ${[3, 10].map((m) => al(m, 'entra').map(Math.round).join(' y ')).join(' · ')}`);
vale(al(10, 'tropa').every((v) => v <= 20) && R.choque >= 6 && R.choque <= 17, `peleas de pocos: a los 10 hay ${al(10, 'tropa').join(' y ')}, y el choque más grande fue de ${R.choque} por bando (entre 6 y 17)`);

{ const L = R.min.flatMap((x) => x.slice(9).map((v) => v.caja)).sort((a, b) => a - b), m = L[L.length >> 1]; vale(m < 3 * F.precio[T.tan], `la plata no se amontona: desde los 10:00 hay en la caja ${m.toFixed(0)} de mediana (tope, tres tanques: ${3 * F.precio[T.tan]})`); }

/* se repite igual, y lo que tarda cada paso: vale el mejor de dos tiempos, así no se le cobra lo que haga otro programa */
{
  const A = arma(estepa(7), 7, 2, 3), B = arma(estepa(7), 7, 2, 3), a = juega(A, 600), b = juega(B, 600), L = a.T.map((t, i) => Math.min(t, b.T[i])).slice(200), m = L.reduce((q, t) => q + t, 0) / L.length, p = Math.max(...L);
  vale(A.huella() === B.huella() && A.n === B.n, 'misma semilla, misma partida: diez minutos de Normal contra Difícil'); vale(m < 6 && p < 15, `el paso, con las dos computadoras jugando: ${m.toFixed(2)} ms de media, ${p.toFixed(1)} el peor (topes 6 y 15)`); limpio(a, 'la otra');
}
/* sin trampa: mientras piensa, la partida sólo puede cambiar adentro de una orden, que cobra y revisa lo mismo que a la persona */
{
  const Q = arma(estepa(8), 8, 2, 3), orden = Q.orden.bind(Q); let ve = null, pide = 0, raro = 0, piensa = 0; const igual = () => { const h = Q.huella(); if (ve !== null && h !== ve) raro++; ve = h; };
  Q.orden = (b, o) => { if (ve === null) return orden(b, o); igual(); pide++; const v = orden(b, o); ve = Q.huella(); return v; }; for (const c of Q.ias) { const paso = c.paso.bind(c); c.paso = () => { if (Q.n < c.prox && Q.n < c.proxG) return paso(); piensa++; ve = Q.huella(); paso(); igual(); ve = null; }; }
  while (Q.t < 480) { Q.paso(); Q.eventos.length = 0; } vale(pide > 100 && !raro, `no hace trampa: pensó ${piensa} veces, dio ${pide} órdenes y fuera de ellas cambió algo ${raro} veces`);
}
/* los niveles, y cerrar una partida contra alguien que no hace nada */
{ const Q = arma(estepa(3), 3, 3, 1); juega(Q, 2400); vale(Q.fin?.gana === 0, `Difícil le gana a Fácil: ${Q.fin ? mm(Q.t) + ' por ' + Q.fin.por : 'no terminó en 40:00'}`); }
{ const Q = arma(estepa(4), 4, 0, 2); juega(Q, 1800); vale(Q.fin?.gana === 1, `a uno que no juega lo termina: ${Q.fin ? mm(Q.t) + ' por ' + Q.fin.por : 'no pudo en 30:00'}`); }
/* Fácil, contra alguien con más tropa que se queda en su casa: toma algún pueblo igual, crece y de vez en cuando sale con dos o tres. Antes se quedaba en casa toda la partida */
{
  const R = [2, 3, 7, 9].map((s) => { const Q = arma(estepa(1), s, 0, 1), [A, B] = Q.mapa.bases, X = { mas: 0, va: [], obr: [], toma: 0, lejos: 0 }; for (let k = 0; k < 6; k++) Q.crea(0, 'tan', A.x + 20, A.z - 25 + k * 10); let fue = -99;
    while (!Q.fin && Q.t < 1200) { Q.paso(); for (const e of Q.eventos) if (e.q === 'pueblo' && e.bando === 1) X.toma++; Q.eventos.length = 0; if (Q.n % 20) continue; let n = 0, w = 0; for (let a = 0; a < Q.cuantas[1]; a++) { const i = Q.lista[1][a]; if (Q.tipo[i] === T.obr) w++; else { const d = Math.hypot(Q.x[i] - B.x, Q.z[i] - B.z); if (d > 90) n++; X.lejos = Math.max(X.lejos, d); } } if (n && Q.t - fue > 60) X.va.push(mm(Q.t)); if (n) fue = Q.t; X.mas = Math.max(X.mas, n); if (Q.n % 6000 === 0) X.obr.push(w); }
    return { ...X, et: Q.eco[1].et, fin: Q.fin }; });
  vale(R.reduce((a, x) => a + x.va.length, 0) >= 4 * R.length && R.every((x) => x.toma >= 2 && x.va.length >= 3 && x.mas <= 4 && x.lejos > 230 && x.obr.at(-1) > x.obr[0] && x.et === 3), `Fácil contra uno más fuerte que no sale: ${R.map((x) => `toma ${x.toma} pueblos, sale a los ${x.va.join(', ')} con ${x.mas} a lo sumo y llega hasta ${x.lejos.toFixed(0)} m, obreros ${x.obr.join('-')}, etapa ${x.et}`).join(' · ')}`);
}
/* Fácil, contra uno encerrado en una base que no se puede voltear: afloja pasada la media hora, nunca junta los cinco pueblos, y recién a los 45:00 va por el que falta. Antes, con cuatro pueblos y el otro sin nada, no terminaba nunca */
{
  const Q = arma(estepa(1), 3, 0, 1), O = Q.edis[0][0];   /* con alguna semilla dos patrullas que ya están afuera se reapuntan juntas y toma el quinto antes de hora: pasa desde antes de los lugares, y falta arreglarlo */ for (let k = 0; k < 6; k++) { const e = Q.crea(0, 'canon', Q.x[O] + 34 * Math.cos(k), Q.z[O] + 34 * Math.sin(k)); Q.hp[e] = Q.hpMax[e] = 1e6; } let mas = 0, junta = 0, afloja = 99; while (!Q.fin && Q.t < 3500) { Q.paso(); Q.eventos.length = 0; if (Q.n % 200) continue; const p = Q.pueblos.filter((e) => Q.bando[e] === 1).length, tr = Q.tropa[1]; if (Q.t < 2700) { mas = Math.max(mas, p); if (Q.t < 1500) junta = Math.max(junta, tr); else afloja = Q.ias[0].tope; } }
  vale(mas <= 4 && mas >= 3 && junta <= 8 && afloja <= 3 && Q.fin?.gana === 1 && Q.fin.por === 'pueblos' && Q.t > 2950, `Fácil afloja y después cierra: ${mas} pueblos y ${junta} de tropa como mucho; a los 45:00 repone hasta ${afloja}; ${Q.fin ? `termina a los ${mm(Q.t)} por ${Q.fin.por}` : 'no terminó'}`);
}
/* sin fierros en el mapa y con la caja llena de comida: cambia hasta juntar para lo caro. Con un tope fijo se quedaba con miles de comida, esperando una Bestia que no llegaba nunca */
{
  const Q = arma(estepa(5), 5, 2, 0); juega(Q, 240); const S = Q.eco[0], x = Q.x[Q.edis[0][0]], z = Q.z[Q.edis[0][0]]; for (const c of Q.campos) if (c.k === 'h') c.q = 0; S.et = 4; Q.crea(0, 'fabrica', x + 30, z + 34); Q.crea(0, 'arsenal', x + 30, z - 40); for (let k = 0; k < 4; k++) Q.crea(0, 'vivienda', x - 24 + k * 12, z - 66); Object.assign(S.r, { c: 7000, h: 100, l: 1500 });
  let bes = 0; while (Q.t < 420 && !bes) { Q.paso(); for (const e of Q.eventos) if (e.q === 'sale' && e.bando === 0 && e.tipo === 'bes') bes = Q.t; Q.eventos.length = 0; } vale(bes > 0, `sin fierros en el mapa y con comida de sobra, junta igual para una Bestia: ${bes ? `sale a los ${Math.round(bes - 240)} s` : `no salió; en la caja, ${['c', 'h', 'l'].map((k) => Math.round(S.r[k])).join(', ')}`}`);
}
/* al abrirse los pueblos, Normal y Difícil mandan uno solo a cada uno vacío, y no a todos juntos al mismo */
{
  const L = [2, 3].map((nivel) => { const Q = arma(estepa(1), 11, nivel, 0); juega(Q, 330); return Q.pueblos.filter((p) => Q.bando[p] === 0).length; }); vale(L[0] >= 2 && L[1] >= 4, `sin nadie enfrente, a los 5:30 Normal tiene ${L[0]} pueblos (2 o más) y Difícil ${L[1]} (4 o más)`);
}
/* el mapa gastado: Huertas para todos los que se quedaron sin dónde juntar */
{
  const Q = arma(estepa(5), 5, 2, 0); Q.hp[Q.edis[1][0]] = Q.hpMax[Q.edis[1][0]] = 1e8; juega(Q, 900); for (const c of Q.campos) if (c.huerta < 0) c.q = Math.min(c.q, 1); Object.assign(Q.eco[0].r, { c: 600, h: 600 }); juega(Q, 1200); let n = 0; for (let a = 0; a < Q.cuantas[0]; a++) { const i = Q.lista[0][a]; if (Q.tipo[i] === T.obr && Q.oficio[i] === 0 && Q.ord[i] === 0) n++; }
  vale(!Q.fin && n <= 3, `cinco minutos después de gastarse el mapa entero quedan ${n} obreros sin nada que hacer, con ${Q.edis[0].filter((e) => Q.tipo[e] === T.huerta).length} Huertas`);
}
/* un mapa sin caminos y con piedras */
{ const Q = arma(patio({ duro: true }), 6, 2, 2), q = juega(Q, 900); limpio(q, 'patio con piedras'); vale(q.t1.every((x) => x.tan && x.et2) && Q.eco.every((S) => S.et >= 2), `y crece igual: primer tanque ${q.t1.map((x) => mm(x.tan)).join(' y ')}`); }
{ // el gasto en guerra de cada manera es de todos: si un general lo corrige para sí, no puede quedar cambiado para la partida que viene
  const m = [0, 1].map(() => { const P = new Partida({ mapa: estepa(5), semilla: 5, modo: 'base' }).arranca(); P.computadora(0, { nivel: 2, manera: 'tecno' }); while (P.t < 2) { P.paso(); P.eventos.length = 0; } return P.ias[0].m.m.join(); }); vale(m[0] === m[1], `la misma manera, dos partidas seguidas, gasta igual en guerra (${m[0]})`);
}
resumen('estratega');
