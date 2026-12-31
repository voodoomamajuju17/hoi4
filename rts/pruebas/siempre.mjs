/** Lo que tiene que ser cierto siempre: el núcleo no mira para afuera, cada arma le hace algo a lo que puede apuntar, las cuentas cierran a cada rato, una partida se repite igual y una orden rechazada no cambia nada. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { Partida, pon, vale, resumen } from './base.mjs';
import { estepa } from '../src/nucleo/mapa.js'; import { Azar } from '../src/nucleo/azar.js'; import { patio } from './patio.mjs';
import { F, T, TIPOS, UNIDADES, UNI, EDI } from '../src/nucleo/datos.js'; import '../src/nucleo/estratega.js';
{ // 1. el núcleo no mira para afuera: ni reloj, ni azar suelto, ni pantalla
  const d = new URL('../src/nucleo/', import.meta.url), malo = /Math\.random|\bDate\b|performance\.|crypto\.|\bdocument\b|\bwindow\b|localStorage|setTimeout|from '(three|(\.\.\/)+(vista|mando))/, L = []; for (const f of readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.js')).sort()) readFileSync(new URL(f, d), 'utf8').split('\n').forEach((l, i) => { const c = l.replace(/\/\/.*|\/?\*.*/g, ''); if (malo.test(c)) L.push(`${f}:${i + 1} ${c.match(malo)[0]}`); }); vale(!L.length, `el núcleo no usa reloj, azar ni pantalla${L.length ? ': ' + L.join(', ') : ''}`);
}
{ // 3. censo: con lo único que un arma no puede es con el aire, y sólo la que no lleva `aire`; la torre antiaérea (`soloAire`), al revés
  const mal = [], tiran = TIPOS.map((k, t) => t).filter((t) => F.arma[t]); for (const a of tiran) for (let b = 0; b < TIPOS.length; b++) { const pega = F.dmg[a] * F.contra[a][b] > 0, u = UNI[TIPOS[a]] ?? EDI[TIPOS[a]], debe = b === T.nav ? u.aire === 1 : !u.soloAire; if (pega !== debe) mal.push(TIPOS[a] + '>' + TIPOS[b]); } const aire = tiran.filter((a) => F.contra[a][T.nav] > 0).map((a) => TIPOS[a]);
  vale(!mal.length && aire.join() === 'fus,exp,nido,aer,anti,bunker,caida', `cada arma le hace algo a todo lo que puede apuntar${mal.length ? ': ' + mal.join(' ') : ''}; a las naves, ${aire.join(', ')}`);
}
const huellaF = () => JSON.stringify(F, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
function cierra(P) {   // 4. cuentas que no se pueden desarmar
  for (let i = 0; i < P.tope; i++) if (P.vivo[i]) { if (P.hp[i] > P.hpMax[i] * 1.0001) return `${TIPOS[P.tipo[i]]} con ${P.hp[i].toFixed(0)} de vida sobre ${P.hpMax[i].toFixed(0)}`; if (Math.abs(P.hpMax[i] - F.hp[P.tipo[i]]) > 0.01) return `${TIPOS[P.tipo[i]]} con la vida máxima cambiada`; }
  const S = new Float64Array(P.tope); for (let k = 0; k < P.nProy; k++) { const e = P.pA[k]; if (P.vivo[e] && P.gen[e] === P.pGenA[k]) S[e] += P.pCuenta[k]; } for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.tipo[i] !== T.pueblo && P.vuelo[i] - S[i] > 0.05) return `${TIPOS[P.tipo[i]]} con ${P.vuelo[i].toFixed(0)} de daño prometido y ${S[i].toFixed(0)} en el aire`;
  const U = new Map(), mas = (f) => f && U.set(f, (U.get(f) ?? 0) + 1), G = new Set(); for (let i = 0; i < P.tope; i++) { if (P.manda[i]) G.add(P.manda[i]); for (const p of P.pendientes[i]) if (p.o) G.add(p.o); mas(P.flujo[i]); } for (const o of G) for (let c = 0; c < 2; c++) { mas(o.campo[c]); mas(o.nuevos[c]); } for (const f of P.nav.campos) if (f.refs !== (U.get(f) ?? 0)) return `un campo de flujo dice ${f.refs} y lo usan ${U.get(f) ?? 0}`;
  return '';
}
{ // 5. una partida entera de computadoras, de cada nivel, dos veces: cierra siempre y da lo mismo. Y sin que una partida le deje nada a la otra
  const F0 = huellaF(); for (const [a, b, s] of [[1, 3, 5], [2, 1, 6]]) { const una = () => { const P = new Partida({ mapa: estepa(1), semilla: s, modo: 'base' }).arranca(); P.computadora(0, { nivel: a }); P.computadora(1, { nivel: b }); let mal = '', H = []; while (P.t < 1200 && !P.fin) { P.paso(); P.eventos.length = 0; if (P.n % 40 === 0) mal ||= cierra(P); if (P.n % 1200 === 0) H.push(P.huella()); } return { mal, H: H.join() }; }, x = una(), y = una(); vale(!x.mal && x.H === y.H, `nivel ${a} contra ${b}, veinte minutos dos veces: ${x.mal || (x.H === y.H ? 'cierra y repite' : 'NO REPITE')}`); } vale(huellaF() === F0, 'jugar no cambia las tablas');
}
{ // 6. una orden rechazada no cambia nada
  const P = new Partida({ mapa: patio({ duro: true }), semilla: 3, modo: 'base' }).arranca(), A = new Azar(91), malas = new Map(); let no = 0, mal = ''; const uno = (L) => L[A.entero(L.length)];
  while (P.t < 240 && !P.fin) { if (P.n % 1500 === 0) for (const b of [0, 1]) { for (const k of ['c', 'h', 'l']) P.eco[b].r[k] += 900; pon(P, b, b ? 200 : -200, 0, 0, { fus: 5, at: 2, exp: 1, tan: 1, nav: 1, art: 2 }, 22); }
    if (P.n % 3 === 0) { const b = A.entero(2), algunos = (c) => [...P.lista[c].subarray(0, P.cuantas[c])].filter(() => A.num() < 0.25), E = [...P.edis[b], ...P.edis[1 - b], ...P.edis[2]], o = { q: uno(['construir', 'producir', 'juntar', 'ayudar', 'cancelar', 'reunion', 'trueque', 'campana', 'mover', 'avanzar', 'atacar', 'atacar', 'guardia']), ids: algunos(A.num() < 0.2 ? 1 - b : b), x: A.num() < 0.1 ? NaN : A.entre(-280, 280), z: A.entre(-200, 200), cola: A.num() < 0.3, blanco: A.num() < 0.3 ? A.entero(P.tope) : uno(E), edif: uno(E), k: uno([...Object.keys(UNI), 'etapa', 'armas']), tipo: uno(['vivienda', 'cuartel', 'nido', 'huerta', 'centro']), campo: A.entero(P.campos.length + 2), n: A.entero(3), de: uno(['c', 'h', 'l']), a: uno(['c', 'h', 'l']), si: A.num() < 0.3 }, ajena = o.ids.length && o.ids.every((i) => P.bando[i] !== b) && ['mover', 'avanzar', 'atacar', 'guardia', 'juntar', 'ayudar', 'construir'].includes(o.q), h = P.huella(), si = P.orden(b, o); if (!si) { no++; if (P.huella() !== h && !malas.has(o.q)) malas.set(o.q, P.no); } else if (ajena) malas.set(o.q, 'con tropa ajena'); }
    P.paso(); P.eventos.length = 0; if (P.n % 10 === 0) mal ||= cierra(P); }
  vale(!malas.size && no > 300, `${no} órdenes rechazadas no cambian nada${malas.size ? ', menos ' + [...malas].map((m) => m.join(' ')).join(', ') : ''}`); vale(!mal, `y las cuentas cierran${mal ? ': ' + mal : ''}`);
}
{ // 7. el obrero que entra al Centro con un obús en el aire
  const P = new Partida({ mapa: patio(), semilla: 2, modo: 'base' }).arranca({ obreros: 1 }), o = P.lista[0][0], c = P.edis[0][0]; P.x[o] = P.px[o] = P.x[c] + F.radio[T.centro] + 3; P.z[o] = P.pz[o] = P.z[c]; const a = P.crea(1, 'art', P.x[c] + 46, P.z[c], -1.57); P.hp[a] = P.hpMax[a] = 1e6; P.orden(1, { q: 'atacar', ids: [a], blanco: o }); while (P.t < 8) P.paso(); vale(P.fuera[o] === 1 && P.vuelo[o] === 0, `adentro del Centro no le queda daño prometido (${P.vuelo[o].toFixed(0)})`);
}
resumen('siempre');
