/** Los cruces de una partida, uno por uno: node faro.mjs [--semilla 5] [--a COMUN] [--b COMUN] [--siempre] [--tope 30] */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const { T, TIPOS } = await import('../../../../src/nucleo/datos.js');
const visto = new Map(), due = [null];
const mira = (P) => {
  if (P.n % 20) return; for (const b of [0, 1]) { const E = P.ias.find((c) => c.bando === b); if (!E?.mar) continue;
    for (const q of E.sqs) { const G = q.T, I = G && G.pt !== undefined ? E.lejanas.get(G.pt) : null; if (!I) continue; const k = `${b} ${q.n} ${G.pt} ${q.t0}`, v = visto.get(k) ?? {}; visto.set(k, v);
      const que = q.ids.map((i) => TIPOS[P.tipo[i]]).join(','), en = Math.round(E.hayQue(P.x[G.pt], P.z[G.pt])), pide = Math.round(E.mar.pide(G.pt));
      if (!v.sale) { v.sale = 1; console.log(`${mm(P.t)}  bando ${b}: ${q.n} al faro con ${que} (vale ${Math.round(E.suma(q.ids))}; enfrente ${en}, pide ${pide})${G.apuro ? ' APURO' : ''}`); }
      if (G.cruzo && !v.cruza) { v.cruza = 1; console.log(`${mm(P.t)}  bando ${b}: ${q.n} cruza con ${que} (vale ${Math.round(E.suma(q.ids))}; enfrente ${en}, pide ${pide})`); }
      v.ult = P.t; v.n = q.ids.length; v.q = q; }
    for (const [k, v] of visto) if (k.startsWith(b + ' ') && !v.fin && (!E.sqs.includes(v.q) || !(v.q.T && v.q.T.pt !== undefined && E.lejanas.has(v.q.T.pt)))) { v.fin = 1; console.log(`${mm(P.t)}  bando ${b}: termina la de las ${mm(v.q.t0 ?? 0)}: quedaban ${v.q.ids.length}, st ${v.q.st}, n ${v.q.n}; el faro es de ${[...E.lejanas.keys()].map((p) => P.bando[p])}`); }
    for (const [p] of E.lejanas) if (P.bando[p] !== due[0]) { due[0] = P.bando[p]; console.log(`${mm(P.t)}  el faro pasa a ${due[0]}`); } }
};
const r = await juega([dato('--a', 'COMUN'), dato('--b', 'COMUN')], { semilla: +dato('--semilla', 5), mapa: 'estrecho', siempre: A.includes('--siempre'), tope: 60 * +dato('--tope', 60), mira });
console.log(JSON.stringify(r.mar), r.gana, r.por, mm(r.t));
