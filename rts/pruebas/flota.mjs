/**
 * La computadora en el mar (src/nucleo/agua/flota.js; plan/AGUA.md, parte 10). Todo en El Estrecho y con el juego de verdad, computadora contra computadora (las arma tools/cruces.mjs, igual que cuando se mide):
 *  a) Normal contra Normal sin leyes, la partida entera: el Astillero en su caleta y a su hora, los cuatro pesqueros, lo que pescan, el faro tomado a pie y cuidado, nadie a flote sin ir a ningún lado, ningún pesquero
 *     de brazos cruzados; cuando se acaba lo de casa van al naufragio y a la salmuera y descargan en el faro; y termina
 *  b) el Fácil: más tarde, con dos, y sin mandar a nadie al faro
 *  c) la que ignora el agua (`m.mar = 0`) no hace nada de esto; y a la que pesca al lado de ella nadie le puede llegar al faro, así que ni lo cuida
 *  d) no cruza contra más de lo que lleva
 *  e) con cada una de las cuatro leyes de ?propio=1: lo que su ley le deja hacer en el mar lo hace, y lo que sabía de «islas» se le va cuando aprende a cruzar
 *  f) en la Estepa no hay nada de esto
 *  g) la flota armada (agua/armada.js): los dos sacan barcos y ninguno se va en eso; al que pesca sin barcos una Escolta le corre los pesqueros; contra la que ignora el agua, una sola y Cruceros; el Fácil, poco y tarde
 *  h) el faro ajeno se lo va a sacar
 *  i) quién gana y qué hace en el mar armado a mano: con ventaja va a buscar, sin ella vuelve al Astillero; el averiado se arregla; si se pierde el mar no compra más y pone un Nido
 * `--partes a,d` corre sólo esas.
 */
import { vale, resumen, estepa, Partida } from './base.mjs';
import { juega } from '../tools/cruces.mjs';
import { F, T } from '../src/nucleo/datos.js';
import { cambia } from '../src/nucleo/pueblos.js';
import { PESCA, GUARDADO } from '../src/nucleo/agua/pesca.js';
import { QUIERE } from '../src/nucleo/agua/flota.js';
import '../src/nucleo/estratega.js';
const SOLO = process.argv.includes('--partes') ? process.argv[process.argv.indexOf('--partes') + 1].split(',') : null, parte = (k) => !SOLO || SOLO.includes(k);
const mm = (s) => (s == null ? 'nunca' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`), ia = (P, b) => P.ias.find((c) => c.bando === b), H = Math.hypot;

/** Lo que se anota de cada bando mirando la partida una vez por segundo. */
function mirada() {
  const R = [0, 1].map(() => ({ ast: null, donde: null, p4: null, p2: null, faro: null, botes: 0, ocio: 0, flote: 0, alAgua: 0, afuera: 0, enFaro: 0, nido: null, guardia: 0, flotando: 0, pesca: 0, a15: null })), ocio = new Map(), flote = new Map();
  const mira = (P) => {
    for (const e of P.eventos) if (e.q === 'descarga' && P.tipo[e.id] === T.pesq) { const r = R[e.bando]; r.pesca += e.n; for (const p of ia(P, e.bando).lejanas.keys()) if (P.bando[p] === e.bando && H(e.x - P.x[p], e.z - P.z[p]) < 60) r.enFaro += e.n; }
    if (P.n % 20) return; const t = P.t;
    for (const b of [0, 1]) {
      const E = ia(P, b), r = R[b], M = E.mar; if (!M) continue; const A = P.edis[b].filter((e) => P.tipo[e] === T.astillero && P.obra[e] >= 1), B = M.botes(); if (A.length && r.ast === null) { r.ast = t; r.donde = H(P.x[A[0]] - E.B.x, P.z[A[0]] - E.B.z); }
      r.botes = Math.max(r.botes, B.length); if (B.length >= 2) r.p2 ??= t; if (B.length >= 4) r.p4 ??= t; if (P.n === 15 * 1200) r.a15 = r.pesca;
      for (const [p] of M.lejanas) if (P.bando[p] === b) { r.faro ??= t; if (P.edis[b].some((e) => P.tipo[e] === T.nido && P.alLado[e] === p)) r.nido ??= t; }
      r.guardia = Math.max(r.guardia, E.sqs.filter((q) => q.n === 'faro').length);
      // un pesquero quieto, sin susto, con algo que pescar: ¿cuánto?
      for (const i of B) { const quieto = P.oficio[i] !== PESCA && P.oficio[i] !== GUARDADO && P.ord[i] === 0 && P.susto[i] <= t && M.mejor(i) >= 0, n = quieto ? (ocio.get(i) ?? 0) + 1 : 0; ocio.set(i, n); r.ocio = Math.max(r.ocio, n); if (P.marDe[i] >= 0 && !M.casa[P.marDe[i]] && P.oficio[i] === PESCA) r.afuera = 1; }
      // uno de la tropa a flote: cruzar son unos 30 segundos. Más que eso seguido es que lo mandaron al agua. (El obrero que vuelve de hacer el Nido del faro no cuenta: a ése lo puede frenar su ley en la mitad)
      let fl = 0; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (!P.flota[i] || P.tipo[i] === T.obr) { flote.delete(i); continue; } fl++; const n = (flote.get(i) ?? 0) + 1; flote.set(i, n); r.flote = Math.max(r.flote, n); } r.flotando = Math.max(r.flotando, fl);
    }
  };
  return { R, mira };
}

if (parte('a')) {
  const { R, mira } = mirada(), r = await juega(['COMUN', 'COMUN'], { semilla: 5, mapa: 'estrecho', siempre: true, mira }), Q = QUIERE[2];
  vale(r.gana >= 0 && r.t < 3600, `a · Normal contra Normal en El Estrecho termina: ${mm(r.t)}, por ${r.por}`);
  vale(R.every((x) => x.ast !== null && x.ast >= Q.mar0 && x.ast < Q.mar0 + 150 && x.donde < 135), `a · el Astillero, en su caleta y a su hora: ${R.map((x) => `${mm(x.ast)} a ${x.donde?.toFixed(0)} m de la base`).join(' y ')} (lo quiere desde ${mm(Q.mar0)})`);
  vale(R.every((x) => x.p4 !== null && x.p4 < Q.mar0 + 420 && x.botes <= 4), `a · los cuatro pesqueros: ${R.map((x) => mm(x.p4)).join(' y ')}, y nunca más de ${Math.max(...R.map((x) => x.botes))}`);
  vale(R.every((x) => x.a15 > 400) && r.pesca.every((v) => v > 900), `a · pescan: a los 15:00 llevaban ${R.map((x) => Math.round(x.a15)).join(' y ')}, y al final ${r.pesca.join(' y ')}`);
  vale(R.every((x) => x.ocio <= 20), `a · ningún pesquero de brazos cruzados con algo que pescar: el que más, ${Math.max(...R.map((x) => x.ocio))} s (tope 20)`);
  vale(R.some((x) => x.faro !== null) && r.mar.some((m) => m.cruces > 0), `a · el faro se toma a pie: ${R.map((x) => mm(x.faro)).join(' y ')}; cruzaron ${r.mar.map((m) => m.cruces).join(' y ')} veces y no se animaron ${r.mar.map((m) => m.nocruza).join(' y ')}`);
  vale(R.some((x) => x.nido !== null || x.guardia > 0), `a · y se cuida, que el otro también sabe cruzar: Nido a los ${R.map((x) => mm(x.nido)).join(' y ')}; guardia, ${R.map((x) => (x.guardia ? 'sí' : 'no')).join(' y ')}`);
  vale(R.every((x) => x.flote <= 75), `a · nadie queda a flote sin ir a ningún lado: el que más estuvo, ${Math.max(...R.map((x) => x.flote))} s seguidos (tope 75)`);
  vale(R.some((x) => x.afuera) && R.some((x) => x.enFaro > 0), `a · cuando se acaba lo de casa salen a lo de afuera (${R.map((x) => (x.afuera ? 'sí' : 'no')).join(' y ')}) y el dueño del faro descarga ahí: ${R.map((x) => Math.round(x.enFaro)).join(' y ')}`);
}

if (parte('b')) {
  const { R, mira } = mirada(), Q = QUIERE[1], r = await juega(['COMUN+nivel=1', 'COMUN+nivel=1'], { semilla: 3, mapa: 'estrecho', siempre: true, mira, tope: 1320 });
  vale(R.every((x) => x.ast !== null && x.ast >= Q.mar0 && x.botes === 2), `b · el Fácil: Astillero a los ${R.map((x) => mm(x.ast)).join(' y ')} (lo quiere desde ${mm(Q.mar0)}) y ${R.map((x) => x.botes).join(' y ')} pesqueros (quiere 2)`);
  vale(R.every((x) => x.guardia === 0 && x.nido === null && x.flote <= 75), `b · el Fácil no arma la partida del faro ni lo cuida: guardias ${R.map((x) => x.guardia).join(' y ')}; cruces ${r.mar.map((m) => m.cruces).join(' y ')}`);
}

if (parte('c')) {
  const { R, mira } = mirada(), r = await juega(['COMUN', 'COMUN+mar=0'], { semilla: 2, mapa: 'estrecho', siempre: true, mira, tope: 900 });
  vale(R[1].ast === null && R[1].botes === 0 && R[1].flotando === 0 && r.pesca[1] === 0, `c · la que ignora el agua no hace Astillero ni pesqueros, ni se moja: pescó ${r.pesca[1]}`);
  vale(R[0].ast !== null && R[0].p4 !== null && R[0].faro !== null, `c · y la otra sí: Astillero ${mm(R[0].ast)}, cuatro pesqueros ${mm(R[0].p4)}, el faro ${mm(R[0].faro)}`);
  vale(R[0].nido === null && R[0].guardia === 0, `c · al faro no le puede llegar nadie (la otra no cruza ni tiene naves): no gasta en cuidarlo`);
}

if (parte('d')) {
  // cuatro tanques de la derecha parados en el faro desde el arranque: la izquierda no manda a nadie a morir al agua. La derecha ignora el agua y los deja ahí
  let puestos = false, peor = Infinity, muertos = 0, cruces = 0; const en = [];
  const mira = (P) => {
    const p = P.pueblos.find((q) => P.x[q] === 0 && P.z[q] < -100), E = ia(P, 0);
    if (!puestos) { puestos = true; for (const [a, c] of [[14, 6], [-14, 6], [8, 16], [-8, 16]]) { const i = P.crea(1, 'tan', P.x[p] + a, P.z[p] + c, 0); if (i >= 0) en.push(i); } }
    if (P.n % 20) return; const h = E.mar.hizo.cruces; if (h > cruces) { cruces = h; let v = 0; for (const q of E.sqs) if (q.T?.cruzo && P.t - q.T.cruzo < 1.5) v = Math.max(v, E.suma(q.ids)); peor = Math.min(peor, v / Math.max(1, E.hayQue(P.x[p], P.z[p]))); }
    for (const e of P.eventos) if (e.q === 'muere' && e.bando === 0 && P.flota[e.id]) muertos++;
  };
  const r = await juega(['COMUN', 'COMUN+mar=0'], { semilla: 4, mapa: 'estrecho', siempre: true, mira, tope: 840 });
  vale(en.length === 4, `d · hay cuatro tanques en el faro`);
  vale(cruces === 0 || peor > 1.4, `d · con el faro cuidado no cruza con menos de lo que pide: ${cruces ? `cruzó ${cruces} veces, la más justa con ${peor.toFixed(2)} veces lo de enfrente` : 'no cruzó'}; no se animó ${r.mar[0].nocruza} veces`);
  vale(muertos === 0, `d · y a flote no se le murió nadie (${muertos}); a los 14:00 tiene ${r.pueblos[0]} pueblos`);
}

if (parte('e')) {
  for (const ley of ['ASC', 'FCU', 'NAS', 'ZJP']) {
    const { R, mira } = mirada(); let puede = null, islas = null, desde = Infinity; const ve = (P) => { mira(P); if (P.n === 20) puede = ia(P, 0).tiene('astillero'); if (P.cruza[0]) desde = Math.min(desde, P.t); if (P.n % 200 === 0 && P.t > desde + 5) islas = Math.max(islas ?? 0, ia(P, 0).islas.size); };
    const r = await juega([ley, 'COMUN'], { semilla: 6, mapa: 'estrecho', mira: ve, tope: 960 }), x = R[0];
    if (puede) vale(x.ast !== null && x.botes >= 1 && r.pesca[0] > 0 && islas === 0 && x.flote <= 75 && x.ocio <= 20, `e · ${ley}: Astillero a los ${mm(x.ast)}, ${x.botes} pesqueros, pescó ${r.pesca[0]}; ya no cree que el faro es una isla; a flote, a lo sumo ${x.flote} s; el faro, ${mm(x.faro)}`);
    else vale(x.ast === null && x.flotando === 0, `e · ${ley}: su ley no le da el Astillero, y no se moja`);
  }
}

if (parte('f')) {
  const P = new Partida({ mapa: estepa(5), semilla: 5, modo: 'base' }).arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); for (let k = 0; k < 200; k++) P.paso();
  vale(P.ias.every((E) => E.mar === null && E.lejanas === null && E.m.mar === undefined), `f · en la Estepa la computadora no sabe nada del mar`);
}
const ARMA3 = ['esc', 'sub', 'cru'], saco = (r, b) => ARMA3.map((k) => r.hechas[b][k] ?? 0), precio = (L) => L.reduce((t, n, q) => t + n * F.precio[T[ARMA3[q]]], 0);
if (parte('g')) {
  { // la parte de la tropa que se va en barcos, cada diez segundos desde los diez minutos
    let peor = 0; const mira = (P) => { if (P.n % 200 || P.t < 600) return; for (const b of [0, 1]) { let v = 0; for (let a = 0; a < P.cuantas[b]; a++) { const t = P.tipo[P.lista[b][a]]; if (F.red[t] === 2 && F.arma[t]) v += F.precio[t]; } if (v > 1000) peor = Math.max(peor, v / (v + P.pesa(b))); } };
    const r = await juega(['COMUN', 'COMUN'], { semilla: 9, mapa: 'estrecho', siempre: true, mira, tope: 1560 }), S = [0, 1].map((b) => saco(r, b)); vale(S.every((v) => v[0] >= 1), `g · los dos sacan barcos: ${S.map((v) => `${v[0]} escoltas, ${v[1]} submarinos y ${v[2]} cruceros`).join('; ')}`); vale(peor < 0.6, `g · y la flota no se come a la tropa: lo más, ${(100 * peor).toFixed(0)} % de lo que valía todo`);
  }
  { const r = await juega(['COMUN', 'COMUN+flota=0'], { semilla: 4, mapa: 'estrecho', siempre: true, tope: 1200 }); vale(saco(r, 1).join() === '0,0,0' && saco(r, 0)[0] >= 1, `g · con flota=0 pesca y no arma nada; la otra sacó ${saco(r, 0).join(', ')}`); vale(r.pesca[0] > 1.3 * r.pesca[1], `g · y le corre los pesqueros: a los ${mm(r.t)} pescó ${r.pesca[1]} contra ${r.pesca[0]}; le hundió ${r.mar[1].hundidos}`); }
  { const r = await juega(['COMUN', 'COMUN+mar=0'], { semilla: 3, mapa: 'estrecho', siempre: true, tope: 1200 }); vale(saco(r, 0)[0] <= 2 && saco(r, 0)[1] === 0, `g · contra la que ignora el agua no compra de gusto: ${saco(r, 0).join(', ')}`); }
  { const r = await juega(['COMUN+nivel=1', 'COMUN+nivel=1'], { semilla: 3, mapa: 'estrecho', siempre: true, tope: 1500 }), q = Math.max(...[0, 1].map((b) => precio(saco(r, b)))); vale(q <= 2 * F.precio[T.esc], `g · el Fácil, poco: ${[0, 1].map((b) => saco(r, b).join(', ')).join(' y ')} a los 25:00`); }
}
if (parte('h')) {
  let puesto = false, tomado = null; const mira = (P) => { const p = P.pueblos.find((q) => P.x[q] === 0 && P.z[q] < -100); if (!puesto && P.t > 660) { puesto = true; cambia(P, p, 1); } if (puesto && P.bando[p] === 0) tomado ??= P.t; };
  const r = await juega(['COMUN', 'COMUN+mar=0'], { semilla: 5, mapa: 'estrecho', siempre: true, mira, tope: 1260 }); vale(tomado !== null, `h · el faro quedó del otro a los 11:00: se lo saca a los ${mm(tomado)}; cruzó ${r.mar[0].cruces} veces`);
}
if (parte('i')) {
  const arma = async (A, B, f) => { const { arma: mapa } = await import('../src/nucleo/mapas.js'), P = new Partida({ mapa: mapa('estrecho', 1), semilla: 3, modo: 'base' }).arranca(); P.computadora(0, { nivel: 2 }); const E = P.ias[0]; P.t = 700; for (let k = 0; k < 60; k++) P.paso(); const a = P.crea(0, 'astillero', -266, -71), van = A.map(([k, x, z]) => P.crea(0, k, x, z)), son = B.map(([k, x, z]) => P.crea(1, k, x, z)); P._listas(); f?.(P, E, a, van, son); return { P, E, a, van, son }; };
  const corre = (P, s) => { for (let k = 0; k < s * 20; k++) { P.paso(); P.eventos.length = 0; } }, deQue = (E) => [...E.mar.armada.de.values()].map((q) => q.o.replace(/(avanzar|mover|atacar).*/, ''));
  { const { P, E, van, son } = await arma([['esc', -150, -210], ['esc', -144, -214], ['esc', -138, -210]], [['esc', -90, -230]]); corre(P, 4); const d = deQue(E); vale(d.some((k) => /busca|cuida/.test(k)), `i · tres Escoltas ven a una: van a buscarla (${d.join(', ')})`); corre(P, 25); vale(E.mar.hizo.hundio === 1, 'i · y la hunden'); }
  { const { P, E } = await arma([['esc', -150, -210]], [['cru', -110, -220], ['cru', -104, -226], ['esc', -108, -214]]); corre(P, 3); const d = deQue(E); vale(d.every((k) => k === 'huye' || k === 'cura'), `i · una Escolta contra dos Cruceros y una Escolta: a casa (${d.join(', ')})`); }
  { const { P, E, van } = await arma([['cru', -250, -130]], [], (P, E, a, van) => { P.hp[van[0]] = 300; }); corre(P, 3); vale(deQue(E)[0] === 'cura', 'i · el averiado va al Astillero'); corre(P, 60); vale(P.hp[van[0]] > 500, `i · y ahí se arregla: de 300 a ${Math.round(P.hp[van[0]])}`); }
  { const { P, E } = await arma([], [['esc', -170, -150], ['esc', -164, -150], ['cru', -160, -160]], (P, E) => { E.mar.hizo ??= {}; E.mar.armada.M.hizo.perdidos = 2; }); P.crea(0, 'cuartel', -236, 20); P._listas(); corre(P, 6); const G = []; E.mar.armada.compra({ guerra: G, haz: (L, e, k) => L.push(k), obra: (L, k) => L.push('obra ' + k) }); vale(E.mar.armada.perdio > P.t && !G.some((k) => ARMA3.includes(k)), `i · sin barcos y con tres del otro a la vista, el mar está perdido: no compra barcos (${G.join(', ') || 'nada'})`); }
}
resumen('flota');
