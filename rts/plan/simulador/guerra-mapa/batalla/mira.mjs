import { arma } from './mide.mjs'; import { CASOS } from './casos.mjs';
const { F, TIPOS } = await import('../../../../src/nucleo/datos.js');
for (const caso of process.argv[2].split(',')) for (const ladoA of [0, 1]) { const { P } = arma(CASOS[caso], { semilla: 2, ladoA, tregua: 1 }); console.log('==', caso, 'A en', ladoA);
  for (const b of [0, 1]) { const B = P.mapa.bases[b]; console.log(' bando', b, 'pob', P.eco[b].pob, 'cupo', P.eco[b].cupo, 'techo', P.eco[b].techo, 'et', P.eco[b].et, 'pesa', P.pesa(b), 'caja', JSON.stringify(P.eco[b].r));
    console.log('   ', P.edis[b].map((e) => `${TIPOS[P.tipo[e]]}(${(P.x[e] - B.x).toFixed(0)},${(P.z[e] - B.z).toFixed(0)})`).join(' ')); const L = [...P.lista[b].subarray(0, P.cuantas[b])]; const m = {}; for (const i of L) (m[TIPOS[P.tipo[i]]] ??= []).push(`${(P.x[i] - B.x).toFixed(0)},${(P.z[i] - B.z).toFixed(0)}`); for (const k in m) console.log('   ', k, m[k].length, m[k].join(' ')); } }
