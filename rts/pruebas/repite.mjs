/** Misma semilla y mismas órdenes, misma batalla: la huella tiene que coincidir en cada control durante 5 minutos. */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
import { Azar } from '../src/nucleo/azar.js';
import { patio } from './patio.mjs';
import { T, F, UNI, EDI, LADO, TIPOS, UNIDADES } from '../src/nucleo/datos.js';
function juega(semilla) {
  const P = new Partida({ mapa: estepa(1), semilla }), A = new Azar(77), H = [], Q = ['mover', 'avanzar', 'avanzar', 'dispersar', 'guardia', 'parar', 'atacar'];
  for (const b of [0, 1]) pon(P, b, b ? 120 : -120, 0, 0, { fus: 40, at: 16, exp: 8, tan: 16 }, 35);
  P.computadora(1, { nivel: 3 });
  while (P.n < 6000) {
    if (P.n % 47 === 0) { const L = [...P.lista[0].subarray(0, P.cuantas[0])], q = Q[A.entero(Q.length)], a = A.entero(5), d = 1 + A.entero(4); P.orden(0, { q, ids: L.filter((_, i) => i % d === a % d), x: A.entre(-250, 250), z: A.entre(-250, 250), blanco: P.lista[1][0], cola: A.num() < 0.3 }); }
    if (P.n % 500 === 499) for (const b of [0, 1]) if (P.cuantas[b] < 90) pon(P, b, b ? 200 : -200, A.entre(-80, 80), 0, { fus: 8, at: 4, exp: 2, tan: 4 }, 20);   // refuerzos, para que dure
    P.paso(); P.eventos.length = 0; if (P.n % 600 === 0) H.push(P.huella());
  }
  return { H, bajas: P.bajas.join(' y '), vivos: P.cuantas.join(' y ') };
}
const a = juega(5), b = juega(5), c = juega(6);
vale(a.H.join() === b.H.join(), `5 minutos con la semilla 5, dos veces: ${a.H[9].toString(16)} y ${b.H[9].toString(16)} (bajas ${a.bajas}, quedan ${a.vivos})`);
vale(a.H[9] !== c.H[9], `con la semilla 6 da otra cosa: ${c.H[9].toString(16)}`);
// la partida: dos manos locas que mandan de todo, ocho minutos; y de paso se miran las cuentas, que no se pueden desarmar por más que se mezcle
const KE = Object.keys(EDI).filter((k) => EDI[k].et < 9 && T[k]), KU = [...Object.keys(UNI), 'obr', 'obr', 'etapa', 'herr', 'armas', 'serie'];
function manotea(P, A) {
  const uno = (L) => L[A.entero(L.length)], b = A.entero(2), L = [...P.lista[b].subarray(0, P.cuantas[b])], O = L.filter((i) => P.tipo[i] === T.obr), Z = L.filter((i) => P.tipo[i] !== T.obr), E = P.edis[b], B = P.mapa.bases[b], q = A.num(), cola = A.num() < 0.3, algunos = (V) => V.filter(() => A.num() < 0.4), cerca = A.num() < 0.7, x = cerca ? B.x + A.entre(-70, 70) : A.entre(-280, 280), z = cerca ? B.z + A.entre(-70, 70) : A.entre(-280, 280);
  const o = q < 0.16 ? { q: 'construir', ids: algunos(O).slice(0, 3), tipo: uno(KE), x, z, cola } : q < 0.42 ? { q: 'producir', edif: uno(E), k: uno(KU) } : q < 0.54 ? { q: 'juntar', ids: algunos(O), campo: A.entero(P.campos.length), cola } : q < 0.59 ? { q: 'ayudar', ids: algunos(O), blanco: uno(E), cola } : q < 0.62 ? { q: 'cancelar', edif: uno(E), n: A.entero(3) } : q < 0.65 ? { q: 'reunion', edif: uno(E), x, z, campo: A.num() < 0.5 ? A.entero(P.campos.length) : undefined } : q < 0.67 ? { q: 'trueque', de: uno(['c', 'h', 'l']), a: uno(['c', 'h', 'l']) }
    : q < 0.69 ? { q: 'campana', si: A.num() < 0.4 } : q < 0.695 ? { q: 'demoler', edif: uno(E) } : q < 0.72 ? { q: 'mover', ids: algunos(O).slice(0, 4), x, z, cola } : q < 0.85 ? { q: uno(['avanzar', 'mover', 'dispersar', 'guardia', 'parar']), ids: algunos(Z), x, z, cola } : { q: 'atacar', ids: algunos(Z), blanco: uno([...P.lista[1 - b].subarray(0, P.cuantas[1 - b]), ...P.edis[1 - b], ...P.edis[2]]), cola };
  const antes = P.puede(b, o), si = P.orden(b, o); return si === !P.no && !(si && antes) ? '' : `${JSON.stringify(o)}: puede «${antes}», orden ${si}, no «${P.no}»`;
}
/** Lo que siempre tiene que cerrar: lugares de cada campo, gente adentro, cupo, celdas ocupadas y cajas. Devuelve lo primero que no cierra. */
function cierra(P) {
  const g = P.campos.map(() => 0), pob = [0, 0]; let adentro = 0, celdas = 0; for (let i = 0; i < P.tope; i++) { if (!P.vivo[i]) continue; const t = P.tipo[i]; if (!Number.isFinite(P.x[i] + P.z[i] + P.hp[i] + P.giro[i] + P.carga[i])) return `número roto en ${i}`; if (t >= UNIDADES) { celdas += LADO[TIPOS[t]] ** 2; adentro -= P.gente[i]; continue; } pob[P.bando[i]] += F.pob[t]; if (P.campoDe_[i] >= 0) g[P.campoDe_[i]]++; if (P.oficio[i] === 3) adentro++; if ((P.oficio[i] === 3) !== (P.fuera[i] === 1)) return `${i} ni adentro ni afuera`; }
  const j = P.campos.findIndex((c, k) => c.g !== g[k] || c.g > c.lug || c.q < 0); if (j >= 0) return `campo ${j}: dice ${P.campos[j].g} y trabajan ${g[j]}`; if (adentro) return `gente adentro: ${adentro}`; if (P.ocupa.reduce((a, v) => a + (v >= 0), 0) !== celdas) return 'celdas ocupadas'; for (const b of [0, 1]) { if (P.eco[b].pob < pob[b]) return `gente del bando ${b}: ${P.eco[b].pob} y viven ${pob[b]}`; for (const k of ['c', 'h', 'l']) if (P.eco[b].r[k] < -1e-6) return `caja ${k} en rojo`; } return '';
}
function loca(semilla, controla) {
  const P = new Partida({ mapa: patio({ duro: true }), semilla, modo: 'base' }).arranca(), A = new Azar(91), H = []; let mal = '', ordenes = 0;
  while (P.n < 9600 && !P.fin) {
    if (P.n % 2400 === 0) for (const b of [0, 1]) { for (const k of ['c', 'h', 'l']) P.eco[b].r[k] += 2500; pon(P, b, b ? 200 : -200, 0, 0, { fus: 5, at: 2, exp: 1, tan: 1, nav: 1, art: 1 }, 22); } if (P.n % 4 === 0) { const m = manotea(P, A); mal ||= m; ordenes++; }
    P.paso(); P.eventos.length = 0; if (controla && P.n % 20 === 0) mal ||= cierra(P); if (P.n % 600 === 0) H.push(P.huella());
  }
  return { H, mal, ordenes, P };
}
{ const a = loca(3, true), b = loca(3, false), c = loca(4, false), P = a.P; vale(a.H.length === 16 && a.H.join() === b.H.join() && a.H.at(-1) !== c.H.at(-1), `la partida, ocho minutos dos veces: ${a.H.at(-1)?.toString(16)} y ${b.H.at(-1)?.toString(16)}; con otra semilla, ${c.H.at(-1)?.toString(16)}`); vale(!a.mal, `${a.ordenes} órdenes al voleo y las cuentas siguen cerrando (${P.edis[0].length + P.edis[1].length} edificios, ${P.cuantas.join(' y ')} unidades)${a.mal ? ': ' + a.mal : ''}`);
  const cambios = [(Q) => (Q.eco[0].r.l += 1), (Q) => (Q.campos[0].q -= 0.5), (Q) => (Q.obra[Q.edis[0][0]] = 0.9), (Q) => (Q.toma[Q.pueblos[0]] += 0.1), (Q) => (Q.eco[1].et = 2), (Q) => (Q.eco[1].mej.herr = 1), (Q) => (Q.carga[Q.lista[0][0]] += 1), (Q) => (Q.oficio[Q.lista[0][0]] ^= 1), (Q) => (Q.eco[0].dom = 7), (Q) => Q.orden(0, { q: 'producir', edif: Q.edis[0][0], k: 'obr' }), (Q) => Q.orden(0, { q: 'reunion', edif: Q.edis[0][0], x: 9, z: 9 })]; const nueva = () => new Partida({ mapa: patio(), semilla: 1, modo: 'base' }).arranca(), h = nueva().huella(), ciega = cambios.findIndex((f) => { const Q = nueva(); f(Q); return Q.huella() === h; }); vale(ciega < 0, `la huella nota cualquier cambio de la base${ciega < 0 ? '' : ` (menos el ${ciega}: ${cambios[ciega]})`}`); }
resumen('repite');
