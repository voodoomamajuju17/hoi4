/** Economía sola, sin enemigo: orden de construcción, ingresos, primer tanque, superarma, unidades a los 5, 10 y 15 minutos. */
import { Partida } from './motor.mjs'; import { EDI, UNI, CAJA, LITIO, MANDO } from './datos.mjs';
const mm = (s) => s == null ? '—' : `${s / 60 | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`;
export const PLANES = {
  'Tanques primero': { plan: ['usina', 'refi', 'cuartel', 'fabrica', 'refi', 'usina', 'radar', 'nido', 'canon', 'fabrica'], cos: 5 },
  'Normal': { plan: ['usina', 'refi', 'cuartel', 'fabrica', 'radar', 'refi', 'nido', 'canon', 'lab', 'pista', 'super', 'fabrica'], cos: 5 },
  'Superarma de una': { plan: ['usina', 'refi', 'cuartel', 'fabrica', 'refi', 'radar', 'lab', 'super', 'canon', 'nido'], cos: 4, ahorra: true },
};
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [n, o] of Object.entries(PLANES)) for (const pre of [false, true]) {
    if (pre && n !== 'Normal') continue;
    const P = new Partida({ semilla: 3 }); const S = P.bando(0, { ...o, caja: pre ? CAJA.defiende : CAJA.ataca, tOla: 1e9, quieto: true, tope: MANDO.base + MANDO.por * 6, demora: 6, gusta: { tan: 3, exp: 1, art: 1 }, gInf: o.poco ? { fus: 1 } : undefined });
    P.edif(0, 'patio', true, S.base.x, 0); if (pre) { P.edif(0, 'usina'); P.edif(0, 'refi'); P.edif(0, 'cuartel'); }
    P.campo(S.base.x + 45, 40, LITIO.casa); P.campo(S.base.x + 25, -100, LITIO.casa); P.campo(0, -70, LITIO.medio + 2 * LITIO.porIndustria); P.campo(0, 70, LITIO.medio + 2 * LITIO.porIndustria);
    const foto = {}; let ant = 0; const ing = []; let ma = 0;
    while (P.t < 900) { P.paso(); if (Math.abs(P.t % 60) < .01) { ing.push(Math.round(S.cosechado - ant)); ant = S.cosechado; } for (const m of [300, 600, 900]) if (Math.abs(P.t - m) < .1 && !foto[m]) foto[m] = { fabricadas: S.nhechas, valor: S.valorHecho, cosechadoras: P.U.filter((u) => u.k === 'cos').length, edificios: P.B.length, caja: Math.round(S.$) }; }
    console.log(`\n${n}${pre ? ' (defiende: arranca con usina, refinería y cuartel)' : ''}`);
    console.log('  sale:', ['usina', 'refi', 'cuartel', 'fabrica', 'radar', 'lab', 'super'].map((k) => `${EDI[k].n} ${mm(S.t1[k])}`).join(' · '));
    console.log('  primer tanque', mm(S.t1.tan ?? S.t1.exp), '· primer disparo de superarma', mm(S.t1.tiro), '· segundos sin plata', Math.round(S.sin));
    console.log('  ingreso por minuto', ing.join(' '));
    for (const m in foto) console.log(`  a los ${m / 60} min`, JSON.stringify(foto[m]));
  }
}
