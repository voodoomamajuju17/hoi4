/** Las únicas de tropa, de frente y por la misma plata, en campo llano: van en el tipo `bar`, con sus números puestos por AJ. Sólo lee el núcleo. node unicas.mjs NOMBRE [S] */
const U = {
  cpi: { hp: 380, bl: 'lig', dmg: 7, cd: .5, ran: 22, v: 7, $: { c: 60, h: 140, l: 0 } },
  tej: { hp: 420, bl: 'lig', dmg: 7, cd: .5, ran: 22, v: 7, $: { c: 60, h: 160, l: 0 } },
  kib: { hp: 460, bl: 'lig', dmg: 7, cd: .5, ran: 22, v: 9, $: { c: 60, h: 180, l: 0 } },
  ctn: { hp: 502, bl: 'pes', dmg: 7, cd: .5, ran: 22, v: 6, $: { c: 80, h: 200, l: 0 } },
  ctl: { hp: 502, bl: 'lig', dmg: 7, cd: .5, ran: 22, v: 6, $: { c: 80, h: 200, l: 0 } },
  tes: { hp: 900, bl: 'lig', dmg: 7, cd: 1, ran: 22, v: 5.5, $: { c: 60, h: 180, l: 0 } },
  vig: { hp: 400, bl: 'lig', dmg: 23, cd: .4, ran: 35, v: 3.5, $: { c: 60, h: 220, l: 60 }, planta: 1 },
  cnd: { hp: 165, bl: 'inf', dmg: 9.5, cd: 1, ran: 27, v: 4.6, $: { c: 38, h: 15, l: 22 }, pie: 1 },
  exp: null, tan: null, fus: null,
};
const k = process.argv[2], S = +(process.argv[3] ?? 6), u = U[k], R = new URL('../../../', import.meta.url).href;
if (u) { const { planta, pie, ...n } = u; globalThis.AJ = Object.fromEntries(Object.entries(n).map(([q, v]) => ['UNI.bar.' + q, v])); }
const T0 = await import(R + 'src/nucleo/tablas.js').catch((e) => { console.log(e.message); process.exit(1); });
const { Partida } = await import(R + 'src/nucleo/partida.js'), { F, T } = await import(R + 'src/nucleo/datos.js'), { llano } = await import(R + 'pruebas/campo.mjs'), M = llano();
const mio = u ? 'bar' : k; if (u) for (const q of ['anda', 'radio', 'eje', 'gira', 'torre', 'acel', 'frena', 'masa']) F[q][T.bar] = F[q][u.pie ? T.fus : T.exp]; if (u?.pie) { F.clase[T.bar] = 0; F.inf[T.bar] = 1; }   // el cuerpo del Explorador
if (u && F.precio[T.bar] !== u.$.c + u.$.h + u.$.l) { F.precio[T.bar] = u.$.c + u.$.h + u.$.l; }
const V = 2400;
function pelea(otro, s) {
  const yo = s % 2, P = new Partida({ mapa: M, semilla: s, bandos: [{ fac: 'XXA' }, { fac: 'XXB' }], modo: 'base', propio: 1 }); P.n = 12000; P.t = 600; P.arrancada = true; for (const l of [0, 1]) P.propio[l] = P.ley[l].anota(P, l);
  const g = [[], []]; for (const l of [0, 1]) { const q = l === yo ? mio : otro, n = Math.max(1, Math.round(V / F.precio[T[q]])); for (let j = 0; j < n; j++) g[l].push(P.crea(l, q, (l ? 1 : -1) * (46 + Math.floor(j / 12) * 4) + P.azar.entre(-1.5, 1.5), ((j % 12) - (Math.min(12, n) - 1) / 2) * 4.5 + P.azar.entre(-1.2, 1.2), l ? -Math.PI / 2 : Math.PI / 2)); }
  const van = () => { for (const l of [0, 1]) { if (u?.planta && l === yo) continue; const L = [...P.lista[l].subarray(0, P.cuantas[l])].filter((i) => !P.ord[i] && P.blanco[i] < 0); if (L.length) P.orden(l, { q: 'avanzar', ids: L, x: l ? -48 : 48, z: 0 }); } };
  if (u?.planta) P.orden(yo, { q: 'guardia', ids: g[yo] }); van(); while (P.t < 840 && P.cuantas[0] && P.cuantas[1]) { P.paso(); P.eventos.length = 0; if (P.n % 60 === 0) van(); }
  const queda = (l) => g[l].reduce((a, i) => a + (P.vivo[i] ? P.hp[i] / P.hpMax[i] : 0), 0) / g[l].length; return queda(yo) - queda(1 - yo);
}
const sal = []; for (const o of ['fus', 'at', 'exp', 'tan', 'art']) { if (o === mio) { sal.push(o + ' ·'); continue; } let x = 0; for (let s = 1; s <= S; s++) x += pelea(o, s); sal.push(`${o} ${Math.round(100 * x / S)}`); }
console.log(`${k} (${F.precio[T[mio]]}, ${F.hp[T[mio]]} de vida, contra fus ${F.contra[T[mio]][T.fus]}, le entra bala ${F.contra[T.fus][T[mio]]}): ` + sal.join(' · '));
