// Los tres barcos, probados en el llano con vehículos que hacen de barco: exp = Lancha, tan2 = Fragata... Se cambian los números con AJ antes de cargar el núcleo. No hay orilla: el que choca, choca.
const R = new URL('../../../..', import.meta.url).pathname.replace(/\/$/, '');
// car = Lancha · bar = Fragata · arp = Cañonera · (los tres con et 9: en el juego de siempre no salen)
const L = { dmg: 30, cd: 2, ran: 30, hp: 330, v: 10 }, G = { dmg: 135, cd: 2.4, ran: 38, hp: 1150, v: 7 }, K = { dmg: 110, cd: 5, ran: 54, hp: 450, v: 5 };
const X = JSON.parse(process.env.X ?? '{}'); Object.assign(L, X.L); Object.assign(G, X.G); Object.assign(K, X.K);
const { UNI, vale } = await import(R + '/src/nucleo/tablas.js');
const $ = (c, h, l) => ({ c, h, l });
Object.assign(UNI.car, { $: $(70, 190, 0), val: 260, bl: 'lig', arma: 'antiaereo', aire: 1, dmg: 28, cd: .5, ran: 32, hp: 520, v: 9, pob: 2 }); Object.assign(UNI.bar, { $: $(90, 300, 150), val: 540, bl: 'pes', arma: 'explosivo', dmg: 120, cd: 4.5, ran: 52, min: 16, area: 4, hp: 1100, v: 5 }); Object.assign(UNI.arp, { $: $(80, 240, 130), val: 450, bl: 'lig', arma: 'explosivo', min: 24, area: 7 }, K);
const { F, T, TIPOS } = await import(R + '/src/nucleo/datos.js'); const { Partida } = await import(R + '/src/nucleo/partida.js'); const { llano } = await import(R + '/pruebas/campo.mjs');
F.anda[T.car] = 1; F.anda[T.bar] = 1; F.anda[T.arp] = 0; const M = llano(), N = { car: 'Escolta', bar: 'Crucero', arp: 'Cañonera' }, nom = (k) => N[k] ?? k;
function pelea(A, B, semilla, tope = 200) {
  const P = new Partida({ mapa: M, semilla }), g = [[], []]; [A, B].forEach((E, l) => { let j = 0; const s = l ? 1 : -1; for (const k in E) for (let c = 0; c < E[k]; c++, j++) { const i = P.crea(l, k, s * ((F.ran[T[k]] > 40 ? 62 : 48) + Math.floor(j / 12) * 4) + P.azar.entre(-2, 2), ((j % 12) - (Math.min(12, E[k]) - 1) / 2) * 6 + P.azar.entre(-1.5, 1.5), (-s * Math.PI) / 2); g[l].push(i); } });
  const medio = (l) => { let x = 0, z = 0; for (let a = 0; a < P.cuantas[l]; a++) { x += P.x[P.lista[l][a]] / P.cuantas[l]; z += P.z[P.lista[l][a]] / P.cuantas[l]; } return { x, z }; };
  const van = () => { for (const l of [0, 1]) if (P.cuantas[0] && P.cuantas[1]) { const ids = [...P.lista[l].subarray(0, P.cuantas[l])].filter((i) => !P.ord[i] && P.blanco[i] < 0); if (ids.length) P.orden(l, { q: 'avanzar', ids, ...medio(1 - l) }); } };
  van(); let t0 = 0; while (P.t < tope && !P.fin) { P.paso(); if (!t0 && P.eventos.some((e) => e.q === 'tiro')) t0 = P.t; P.eventos.length = 0; if (P.n % 60 === 0) van(); }
  const q = (l) => g[l].reduce((x, i) => x + (P.vivo[i] ? P.hp[i] / P.hpMax[i] : 0), 0) / g[l].length; return { t: P.t - t0, a: q(0), b: q(1) };
}
// Cruzar con barcos enfrente: la tropa va a 4 m/s, sin tirar, y con el blindaje del bote (columna nueva: bala, demoledor 100, perforante y cohete 50, explosivo 60, antiaéreo 50)
const BOTE = JSON.parse(process.env.BOTE ?? `{"bala":1,"perforante":0.5,"cohete":0.5,"explosivo":0.6,"demoledor":1,"antiaereo":0.25}`);
const cruza = (E, B, ancho, opc = {}) => { let llegan = 0, tot = 0, vida = 0, quedanB = 0, S = 6; for (let s = 1; s <= S; s++) {
  const P = new Partida({ mapa: M, semilla: s }), g = [], ship = []; let j = 0; for (const k in E) for (let c = 0; c < E[k]; c++, j++) g.push(P.crea(0, k, -ancho / 2 - (j / 6 | 0) * 4, (j % 6 - 2.5) * 5, 1.57));
  j = 0; for (const k in B) for (let c = 0; c < B[k]; c++, j++) ship.push(F.edif[T[k]] ? P.crea(1, k, ancho / 2 + 12, j * 9) : P.crea(1, k, opc.x ?? 0, (opc.z ?? 70) + j * 7, 3.14)); if (opc.esc) for (let c = 0; c < opc.esc; c++) P.crea(0, 'car', -ancho / 2 + 14, 10 * (c - (opc.esc - 1) / 2), 1.57);
  const viejo = F.contra.map((v) => v.slice()); for (let t = 0; t < TIPOS.length; t++) if (F.arma[t]) for (const k in E) F.contra[t][T[k]] = BOTE[F.arma[t]];
  P.orden(0, { q: 'mover', ids: g, x: ancho / 2, z: 0 }); const lan = ship.filter((i) => !F.edif[P.tipo[i]]), esc = [...P.lista[0].subarray(0, P.cuantas[0])].filter((i) => P.tipo[i] === T.car); if (esc.length) P.orden(0, { q: 'avanzar', ids: esc, x: opc.x ?? 0, z: 30 });
  const ya = new Set(); while (P.t < 120) { for (const i of g) if (P.vivo[i]) { P.mudo[i] = 1; P.freno[i] = 4 / F.v[P.tipo[i]]; if (P.x[i] >= ancho / 2 - 6) ya.add(i); } if (lan.length && P.n % 20 === 0) { const v = g.filter((i) => P.vivo[i] && !ya.has(i)), o = lan.filter((i) => P.vivo[i] && P.blanco[i] < 0); if (v.length && o.length) P.orden(1, { q: 'avanzar', ids: o, x: P.x[v[0]], z: P.z[v[0]] }); } P.paso(); P.eventos.length = 0; for (const i of ya) if (P.vivo[i]) P.visto[i] = 0; if (g.every((i) => !P.vivo[i] || ya.has(i))) break; }
  tot += g.length; for (const i of g) if (P.vivo[i]) { llegan++; vida += P.hp[i] / P.hpMax[i]; } quedanB += ship.filter((i) => P.vivo[i]).length; F.contra.forEach((v, t) => v.set(viejo[t])); }
  const tx = (E) => Object.entries(E).map(([k, n]) => n + ' ' + nom(k)).join('+'); return `${tx(E)} cruzan ${ancho} m con ${tx(B)} enfrente${opc.esc ? ` y ${opc.esc} Escoltas propias` : ''}: llegan ${(llegan / S).toFixed(1)} de ${tot / S}, con ${Math.round(100 * vida / Math.max(1, llegan))} % de vida`; };
const L1 = [[100, [[{ fus: 8 }, { car: 2 }], [{ fus: 8 }, { car: 3 }], [{ fus: 8 }, { car: 2 }, { esc: 2 }]]], [54, [[{ fus: 8 }, { car: 3 }], [{ fus: 8 }, { car: 3, bar: 2 }], [{ fus: 16, at: 4 }, { car: 3, bar: 2 }], [{ tan: 3, fus: 8 }, { car: 3, bar: 2 }], [{ fus: 8 }, { car: 6 }], [{ tan: 3, fus: 8 }, { canon: 2, nido: 2 }]]]];
for (const [an, L] of L1) for (const [E, B, o] of L) console.log(cruza(E, B, an, o));
