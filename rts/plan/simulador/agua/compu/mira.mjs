/**
 * Una partida de computadora contra computadora, contada: qué hizo cada una en el mar.
 *   node mira.mjs [--semilla 1] [--mapa estrecho] [--a COMUN] [--b COMUN+mar=0] [--siempre] [--tope 60] [--cada 60]
 */
import { juega, lee } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const { T, TIPOS, F } = await import('../../../../src/nucleo/datos.js');
const cada = +dato('--cada', 60), visto = {}, dice = (P, s) => console.log(`${mm(P.t).padStart(5)}  ${s}`); let pesca = [0, 0], antes = [0, 0], ev = 0;
const mira = (P) => {
  for (const b of [0, 1]) { const E = P.ias.find((c) => c.bando === b); if (!E?.mar) continue; const k = `${b}`;
    if (P.cruza[b] && !visto[k + 'c']) { visto[k + 'c'] = 1; dice(P, `bando ${b}: aprende a cruzar`); }
    const A = P.edis[b].filter((e) => P.tipo[e] === T.astillero); if (A.length && !visto[k + 'a']) { visto[k + 'a'] = 1; dice(P, `bando ${b}: Astillero en (${P.x[A[0]]}, ${P.z[A[0]]})`); }
    const n = E.mar.botes().length; if (n !== (visto[k + 'n'] ?? 0)) { dice(P, `bando ${b}: ${n} pesqueros`); visto[k + 'n'] = n; }
    for (const [p] of E.lejanas) { const d = P.bando[p]; if (d !== (visto['f'] ?? 2)) { dice(P, `el faro pasa a ${d}`); visto['f'] = d; } }
    const fl = P.lista[b].slice(0, P.cuantas[b]).filter((i) => P.flota[i]).length; if ((fl > 0) !== !!visto[k + 'fl']) { visto[k + 'fl'] = fl > 0; if (fl) dice(P, `bando ${b}: ${fl} a flote (hizo ${JSON.stringify(E.mar.hizo)})`); }
  }
  if (P.n % (cada * 20) === 0) { const r = [0, 1].map((b) => { const S = P.eco[b], E = P.ias.find((c) => c.bando === b); return `et ${S.et} obr ${E.W.length} pob ${S.pob}/${S.cupo} entra ${Math.round(S.entra.c)}/${Math.round(S.entra.h)}/${Math.round(S.entra.l)} tropa ${E.ej.length} pesa ${Math.round(P.pesa(b))} caja ${Math.round(S.r.c)}/${Math.round(S.r.h)}/${Math.round(S.r.l)} juntó ${Math.round(S.juntado.c + S.juntado.h + S.juntado.l)} pueblos ${P.pueblos.filter((p) => P.bando[p] === b).length} botes ${E.mar ? E.mar.botes().map((i) => P.oficio[i] === 7 ? 'G' : P.marDe[i]).join('') : '-'}`; }); dice(P, r.join('  ||  ')); }
};
const r = await juega([dato('--a', 'COMUN'), dato('--b', 'COMUN')], { semilla: +dato('--semilla', 1), mapa: dato('--mapa', 'estrecho'), siempre: A.includes('--siempre'), tope: 60 * +dato('--tope', 60), mira });
console.log(JSON.stringify({ ...r, alos: undefined }));
