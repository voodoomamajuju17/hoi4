/** Cada cruce de un bando, con lo que llevaba, lo que había enfrente y cómo le fue 90 s después: node cruza.mjs --a FCU --b COMUN --semilla 1 [--siempre] [--tope 40] */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const { T, TIPOS } = await import('../../../../src/nucleo/datos.js'); const antes = [0, 0], pend = [];
const mira = (P) => { if (P.n % 20) return; for (const b of [0, 1]) { const E = P.ias.find((c) => c.bando === b); if (!E?.mar) continue; const h = E.mar.hizo.cruces;
    if (h > antes[b]) { antes[b] = h; const [p] = [...E.lejanas.keys()], ids = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] !== 'obr' && TIPOS[P.tipo[i]] !== 'pesq' && Math.hypot(P.x[i] - E.lejanas.get(p).playa.x, P.z[i] - E.lejanas.get(p).playa.z) < 60) ids.push(i); }
      const v = E.suma(ids); console.log(`${mm(P.t)} bando ${b} cruza: en la playa ${ids.map((i) => TIPOS[P.tipo[i]]).join(',')} (vale ${Math.round(v)}); enfrente ${Math.round(E.hayQue(P.x[p], P.z[p], 75))}, pide ${Math.round(E.mar.pide(p))}; el faro es de ${P.bando[p]}`); pend.push({ t: P.t + 90, b, p, ids, gen: ids.map((i) => P.gen[i]), v }); } }
  for (const q of pend) if (!q.dicho && P.t >= q.t) { q.dicho = 1; const E = P.ias.find((c) => c.bando === q.b), vivos = q.ids.filter((i, k) => P.vivo[i] && P.gen[i] === q.gen[k]); console.log(`${mm(P.t)}   … 90 s después: quedan ${vivos.length} de ${q.ids.length} (vale ${Math.round(E.suma(vivos))} de ${Math.round(q.v)}); el faro es de ${P.bando[q.p]}`); } };
const r = await juega([dato('--a', 'FCU'), dato('--b', 'COMUN')], { semilla: +dato('--semilla', 1), mapa: 'estrecho', siempre: A.includes('--siempre'), tope: 60 * +dato('--tope', 60), mira });
console.log(JSON.stringify(r.mar), 'gana', r.gana, r.por, mm(r.t), 'pueblos', r.pueblos);
