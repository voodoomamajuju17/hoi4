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
    if (pelean[0] && pelean[1]) R.choque = Math.max(R.choque, (pelean[0] + pelean[1]) / 2); if (P.n % 1200 === 0) for (const b of [0, 1]) { const H = P.eco[b].historia, h = H.at(-1); R.min[b].push({ ...h, entra: h.juntado - (H.at(-7)?.juntado ?? 0) }); }
  }
  return R;
}
const limpio = (R, de) => { vale(R.ocioso <= 20 && R.sola <= 45, `${de}: el obrero que más esperó con trabajo a mano, ${R.ocioso} s (tope 20); la obra que más esperó a alguien, ${R.sola} s (tope 45)`); vale(R.encierro <= 5 && !R.tapan, `${de}: nadie encerrado entre edificios (${R.encierro} s) ni edificios sobre un camino (${R.tapan})`); };

/* la partida entera */
const P = arma(estepa(5), 5, 2, 2), R = juega(P, 3600), entre = (k, a, b) => { const L = R.t1.map((x) => x[k]); vale(L.every((t) => t >= a && t <= b), `${k}: ${L.map(mm).join(' y ')} (entre ${mm(a)} y ${mm(b)})`); }, al = (m, k) => R.min.map((x) => x[m - 1]?.[k]);
vale(!!P.fin && P.fin.gana >= 0, `Normal contra Normal termina: ${mm(P.t)}, ${P.fin ? `gana ${P.fin.gana ? 'la derecha' : 'la izquierda'} por ${P.fin.por}` : 'nadie'}`); limpio(R, 'entera');
entre('cuartel', 60, 130); entre('toma', 130, 290); entre('et2', 200, 330); entre('tan', 310, 520); entre('et3', 520, 800);
vale(al(3, 'obreros').every((v) => v >= 8) && al(8, 'obreros').every((v) => v >= 11) && al(12, 'obreros').every((v) => v >= 12), `obreros a los 3, 8 y 12: ${[3, 8, 12].map((m) => al(m, 'obreros').join(' y ')).join(' · ')}`);
vale(al(3, 'entra').every((v) => v > 280) && (al(10, 'entra')[0] + al(10, 'entra')[1]) / 2 > 850, `lo que entra por minuto a los 3 y a los 10: ${[3, 10].map((m) => al(m, 'entra').map(Math.round).join(' y ')).join(' · ')}`);
vale(al(10, 'tropa').every((v) => v <= 20) && R.choque >= 6 && R.choque <= 17, `peleas de pocos: a los 10 hay ${al(10, 'tropa').join(' y ')}, y el choque más grande fue de ${R.choque} por bando (entre 6 y 17)`);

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
/* un mapa sin caminos y con piedras */
{ const Q = arma(patio({ duro: true }), 6, 2, 2), q = juega(Q, 900); limpio(q, 'patio con piedras'); vale(q.t1.every((x) => x.tan && x.et2) && Q.eco.every((S) => S.et >= 2), `y crece igual: primer tanque ${q.t1.map((x) => mm(x.tan)).join(' y ')}`); }
resumen('estratega');
