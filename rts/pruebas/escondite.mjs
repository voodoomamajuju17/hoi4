/**
 * Estar escondido (src/nucleo/escondite.js, plan/AGUA.md parte 3), hoy con el Submarino: a cuántos metros lo ve cada uno, la suerte de que lo vean cuando tira, que al que no se ve no se lo elige ni se le tira, que el Submarino solo hunde sin que le contesten,
 * que en un mapa sin ninguno no se gasta nada, y que una repetición y una guardada con uno escondido dan lo mismo. La rueda de los barcos está en rueda.mjs.
 *   node pruebas/escondite.mjs [--medidas]
 */
import { Partida } from './base.mjs';
import { mar } from './campo.mjs';
import { arma } from '../src/nucleo/mapas.js';
import { F, T, TIPOS, REC, ESCONDE } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';
import { seLoVe, seEsconde } from '../src/nucleo/escondite.js';
import { nace, Cinta, Repite, lee } from '../src/nucleo/repeticion.js';
import { Azar } from '../src/nucleo/azar.js';

let mal = 0, bien = 0; const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, MIDE = process.argv.includes('--medidas'), R = ESCONDE.sub, abierto = mar(), orilla = mar({ costa: -30 });
const corre = (P, seg, cada = null) => { for (let k = 0, n = Math.round(seg * 20); k < n; k++) { P.paso(); cada?.(P); P.eventos.length = 0; } };

/* ------------------------------------------------ la regla */
ve('se esconden el Submarino, el nido y el sicario, y nadie más', TIPOS.filter((k, t) => seEsconde(t)).join() === 'sub,guarida,sic', TIPOS.filter((k, t) => seEsconde(t)));
ve('con los números del plan: 38 m de Escolta, Nave y Astillero, 12 de cualquiera, 30 % y 6 s', JSON.stringify(R) === JSON.stringify({ ven: { esc: 38, nav: 38, astillero: 38 }, todos: 12, tira: 0.3, queda: 6 }), R);
{ // a qué distancia lo descubre cada uno, plantado: justo adentro, sí; justo afuera, no
  const lejos = (k, d, mapa = abierto) => { const P = new Partida({ mapa, semilla: 1 }), e = F.edif[T[k]], x = mapa === abierto ? 0 : -34, i = P.crea(1, k, x, 0, 0), s = P.crea(0, 'sub', x + d + (e ? F.radio[T[k]] : 0), 0, 0); for (const q of [i, s]) if (!F.edif[P.tipo[q]]) P.orden(P.bando[q], { q: 'guardia', ids: [q] }); if (!e) P.x[s] = P.px[s] = x + d; P.cd[s] = P.cd[i] = 1e9; P.paso(); return seLoVe(P, 1, s); };
  for (const k of ['esc', 'nav']) ve(`${k} lo ve a menos de 38 m y no a más`, lejos(k, 37) && !lejos(k, 40), [lejos(k, 37), lejos(k, 40)]);
  for (const k of ['cru', 'pesq']) ve(`${k} lo ve recién a 12`, lejos(k, 11) && !lejos(k, 14), [lejos(k, 11), lejos(k, 14)]);
  ve('otro Submarino, también a 12', lejos('sub', 11) && !lejos('sub', 14)); ve('la tropa de la playa, a 12', lejos('fus', 11, orilla) && !lejos('fus', 14, orilla), [lejos('fus', 11, orilla), lejos('fus', 14, orilla)]);
  ve('el Astillero, a 38 de su pared', lejos('astillero', 37, orilla) && !lejos('astillero', 40, orilla), [lejos('astillero', 37, orilla), lejos('astillero', 40, orilla)]);
  { const P = new Partida({ mapa: orilla, semilla: 1 }), a = P.crea(1, 'astillero', -37, 0), s = P.crea(0, 'sub', -5, 0); P.obra[a] = 0.5; P.paso(); ve('uno a medio levantar no mira', !seLoVe(P, 1, s)); P.obra[a] = 1; P.paso(); ve('y terminado, sí', seLoVe(P, 1, s)); }
}
{ // quién lo ve
  const P = new Partida({ mapa: abierto, semilla: 1 }), c = P.crea(1, 'cru', 0, 0), s = P.crea(0, 'sub', 60, 0), e = P.crea(1, 'esc', 120, 0); P.paso();
  ve('el dueño siempre; el otro no; el que mira una repetición (-1), siempre', seLoVe(P, 0, s) && !seLoVe(P, 1, s) && seLoVe(P, -1, s)); ve('y al que no se esconde lo ven todos', seLoVe(P, 0, c) && seLoVe(P, 1, c));
  ve('a uno que no se ve no se le puede pedir que lo ataquen', P.orden(1, { q: 'atacar', ids: [c], blanco: s, x: 60, z: 0 }) === false); ve('él sí puede', P.orden(0, { q: 'atacar', ids: [s], blanco: c, x: 0, z: 0 }) !== false); P.orden(0, { q: 'parar', ids: [s] });
  const V = []; P.x[e] = P.px[e] = 90; P.paso(); V.push(...P.eventos.filter((q) => q.q === 'avista')); P.eventos.length = 0; ve('llega una Escolta: queda a la vista, y se avisa una vez', seLoVe(P, 1, s) && V.length === 1 && V[0].id === s && V[0].si === 1 && V[0].bando === 0, V);
  P.orden(1, { q: 'guardia', ids: [e] }); ve('y ahora sí lo pueden atacar', P.orden(1, { q: 'atacar', ids: [c], blanco: s, x: 60, z: 0 }) !== false); P.x[e] = P.px[e] = 200; P.cd[s] = 1e9; let W = []; for (let k = 0; k < 6; k++) { P.paso(); W.push(...P.eventos.filter((q) => q.q === 'avista')); P.eventos.length = 0; }
  ve('se va la Escolta: se esconde otra vez, se avisa, y el que lo atacaba lo suelta', !seLoVe(P, 1, s) && W.length === 1 && W[0].si === 0 && P.blanco[c] !== s, [W, P.blanco[c]]);
}

/* ------------------------------------------------ cuando tira */
{ // la suerte: contra algo que no lo ve y no se muere, cuántas veces de cada cien queda a la vista, y cuánto
  let tiros = 0, vistas = 0, dura = [], desde = -1; for (let s = 1; s <= 12; s++) { const P = new Partida({ mapa: abierto, semilla: s }), c = P.crea(1, 'cru', 0, 0), b = P.crea(0, 'sub', 30, 0); P.orden(1, { q: 'parar', ids: [c] }); P.cd[c] = 1e9; P.orden(0, { q: 'atacar', ids: [b], blanco: c, x: 0, z: 0 });
    let antes = 0; corre(P, 200, (P) => { P.hp[c] = P.hpMax[c]; P.cd[c] = 1e9; for (const e of P.eventos) if (e.q === 'tiro' && e.de === b) { tiros++; if (P.delata[b] > P.t + 5.9 && P.delata[b] !== antes) vistas++; antes = P.delata[b]; } const ya = P.oculto[b] === 0; if (ya && desde < 0) desde = P.t; if (!ya && desde >= 0) { dura.push(P.t - desde); desde = -1; } }); desde = -1; }
  const f = vistas / tiros, m = Math.min(...dura); if (MIDE) console.log(`  ${tiros} torpedos: quedó a la vista en ${vistas} (${(100 * f).toFixed(0)} %); lo menos que duró, ${m.toFixed(2)} s`); ve('cada torpedo tiene cerca de un 30 % de dejarlo a la vista', tiros > 350 && f > 0.23 && f < 0.37, [tiros, f]); ve('y si lo ven, son 6 segundos (o más, si vuelve a tirar)', m > 5.85 && m < 6.3, m);
}
{ // solo contra uno que no lo ve: lo hunde, y no recibe casi nada
  let hunde = 0, vida = 0; for (let s = 1; s <= 6; s++) { const P = new Partida({ mapa: abierto, semilla: s }), c = P.crea(1, 'cru', 0, 0), b = P.crea(0, 'sub', 45, 0); P.orden(0, { q: 'atacar', ids: [b], blanco: c, x: 0, z: 0 }); corre(P, 90); hunde += P.vivo[c] ? 0 : 1; vida += P.vivo[b] ? P.hp[b] / P.hpMax[b] / 6 : 0; }
  if (MIDE) console.log(`  un Submarino contra un Crucero solo: lo hunde ${hunde} de 6, y le queda ${(100 * vida).toFixed(0)} % de la vida`); ve('un Submarino hunde a un Crucero solo', hunde === 6 && vida > 0.3, [hunde, vida]);
  const P = new Partida({ mapa: orilla, semilla: 1 }), tan = P.crea(1, 'tan', -33, 0), b = P.crea(0, 'sub', -5, 0); corre(P, 12); ve('a la tropa de tierra no le tira', P.hp[tan] === P.hpMax[tan] && P.blanco[b] < 0);
}

/* ------------------------------------------------ donde no hay ninguno, y lo guardado */
{ const P = new Partida({ mapa: abierto, semilla: 9 }), Q = new Partida({ mapa: abierto, semilla: 9 }); for (const X of [P, Q]) { X.crea(0, 'esc', -40, 0); X.crea(1, 'cru', 40, 0); X.orden(0, { q: 'avanzar', ids: [0], x: 40, z: 0 }); } Q.escondidos = 0; corre(P, 40); corre(Q, 40); ve('sin ninguno, no corre nada', P.escondidos === 0 && P.huella() === Q.huella()); }
{ // una partida de verdad, con órdenes de verdad: a la persona la hace un Estratega que manda por afuera (sus órdenes van a la cinta) y al que se le pide que saque Submarinos
  const m = arma('estrecho', 1), cab = { semilla: 77, bandos: [{ fac: 'EFE' }, { fac: 'NAS' }], nivel: 2, modo: 'base', mapa: m.semilla, cual: 'estrecho', marca: 'escondite', cuando: 0 }, P = nace(cab, { mapa: m }), C = new Cinta(P, cab), z = new Azar(5), mano = new Partida.Estratega(Object.create(P, { azar: { value: z } }), 0, { nivel: 3 }); mano.P = P; Object.assign(mano.m, { flota: 0.5, flota0: 420 });
  const subs = () => [...P.lista[0].subarray(0, P.cuantas[0])].filter((i) => P.tipo[i] === T.sub); let medio = null, oc = 0, avisos = 0, nMedio = 0;
  while (P.t < 1320 && !P.fin) { const A = mano.mar?.armada; if (A && !A.toca) { A.toca = 1; A.cual = (S, n) => ((n.esc ?? 0) < 1 && A.abre('esc') ? 'esc' : A.abre('sub') && (n.sub ?? 0) < 3 ? 'sub' : null); } mano.paso(); P.paso(); for (const e of P.eventos) avisos += e.q === 'avista'; P.eventos.length = 0; const V = subs(); if (V.some((i) => P.oculto[i])) { oc++; if (!medio && oc > 200) { medio = C.texto(); nMedio = P.n; } } }
  const d = C.datos(), R0 = new Repite(lee(C.texto()), { mapa: m, mojones: 6 }); R0.avanza(d.n); if (MIDE) console.log(`  la partida guardada: ${d.ordenes.length} órdenes, un Submarino escondido durante ${(oc / 20).toFixed(0)} s, ${avisos} avisos de «avista»; se guarda a los ${(nMedio / 1200).toFixed(1)} min`);
  ve('la partida tuvo un Submarino escondido', oc > 1000 && !!medio, [oc, nMedio, P.t]); ve('grabada y vuelta a jugar da la misma huella', !R0.desvio && R0.P.huella() === d.huella, R0.desvio);
  ve('el que mira la repetición lo ve', R0.P.escondidos === 1 && R0.P.oculto.some((o, i) => o && R0.P.vivo[i] && seLoVe(R0.P, -1, i) && !seLoVe(R0.P, 1, i)) || !subs().some((i) => P.oculto[i]));
  if (medio) { R0.acerca(nMedio); R0.avanza(nMedio); const g = lee(medio), R2 = new Repite(g, { mapa: m }); R2.avanza(g.n); ve('volver atrás a donde estaba escondido cae en lo mismo', R0.P.huella() === R2.P.huella()); const Q = R2.suelta(); let k = g.ordenes.length; while (Q.n < d.n) { for (; k < d.ordenes.length && d.ordenes[k].n <= Q.n; k++) Q.orden(d.ordenes[k].b, { ...d.ordenes[k].o }); Q.paso(); Q.eventos.length = 0; } ve('y guardada con el Submarino escondido, y seguida con las mismas órdenes, termina igual', Q.huella() === d.huella); }
}
console.log(`\n  escondite: ${mal ? `${mal} mal, ` : ''}${bien} bien`); if (mal) process.exitCode = 1;
