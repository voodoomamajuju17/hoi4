/** El mapa que cambia en plena batalla: edificios que se ponen y se sacan mientras la tropa pasa. */
import { Partida, TIPOS, estepa, pon, cuantos, andando, vale, resumen, MEZCLA } from './base.mjs';
import { campo, llano } from './campo.mjs';
import { Nav, LEJOS } from '../src/nucleo/nav.js';
import { Azar } from '../src/nucleo/azar.js';
const cuadro = (N, x, z, l) => { const i0 = Math.round((x + N.medio) / N.celda - l / 2), j0 = Math.round((z + N.medio) / N.celda - l / 2), L = []; for (let j = 0; j < l; j++) for (let i = 0; i < l; i++) L.push((j0 + j) * N.n + i0 + i); return L; };
const borde = (N, L) => { const S = new Set(L), A = new Set(); for (const k of L) for (const s of N.salto) if (!S.has(k + s)) A.add(k + s); return [...A]; };
const cpu = (f) => { const t = process.cpuUsage(); f(); const u = process.cpuUsage(t); return (u.user + u.system) / 1000; };
const LADOS = [3, 3, 4, 3, 4, 5, 4, 2, 2, 6];

{ // lo que se cambia de a pedacitos tiene que dar lo mismo que hacer todo de nuevo
  const M = estepa(1), N = new Nav(M), A = new Azar(4), puestos = [], F = []; let mal = '', cuestas = 0, viejas = 0, rotos = 0;
  for (let i = 0; i < 12; i++) F.push(N.toma(N.pide(i & 1, i < 2 ? N.celdaDe(-240, 0) : N.cercana(i & 1, A.entre(-290, 290), A.entre(-290, 290), N.mayor[i & 1]), i % 3 === 0 ? 1 : 0))); while (N.cola.length) N.avanza(45000);
  for (let v = 0; v < 160 && !mal; v++) {
    if (puestos.length > 45 || (puestos.length && A.num() < 0.35)) N.cambia(puestos.splice((A.num() * puestos.length) | 0, 1)[0], false);
    else { const L = cuadro(N, A.entre(-310, -170), A.entre(-70, 70), LADOS[v % LADOS.length]); if (L.some((k) => N.puesto[k])) continue; N.cambia(L, true); puestos.push(L); }
    for (const f of F) if (f.roto) rotos++; else for (let k = 0; k < f.D.length; k++) if (N.libre[f.c][k] && f.D[k] && f.D[k] !== LEJOS && N.baja(f, k) === k) { cuestas++; break; }
    if (v % 3 === 0) N.avanza(45000); if (v % 16) continue;
    const paso = M.paso.slice(); for (let k = 0; k < paso.length; k++) if (N.puesto[k]) paso[k] = 2; const E = new Nav({ ...M, paso });
    const igual = (q, a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { mal ||= `${q} en la celda ${k}, vuelta ${v}`; return; } };
    for (let c = 0; c < 2; c++) { for (const q of ['libre', 'holg', 'vec']) igual(q, N[q][c], E[q][c]); for (const q of ['recta', 'diag']) for (const g of [0, 1]) igual(q, N[q][c][g], E[q][c][g]); const de = new Map(); for (let k = 0; k < N.zona[c].length; k++) { const a = N.zona[c][k], b = E.zona[c][k]; if (!de.has(a)) de.set(a, b); if (de.get(a) !== b) { mal ||= `zona en la celda ${k}, vuelta ${v}`; break; } } if (N.tam[c][N.mayor[c]] !== E.tam[c][E.mayor[c]]) mal ||= 'la zona más grande'; }
    if (v % 48) continue; while (N.rehace.length) N.avanza(45000); for (const f of F) { const g = E.toma(E.pide(f.c, f.meta, f.grande)); while (E.cola.length) E.avanza(1e6); if (E.libre[f.c][f.meta]) for (let k = 0; k < f.D.length; k++) if (f.D[k] !== g.D[k]) { viejas++; break; } }
  }
  vale(!mal, `160 cambios de a uno dan lo mismo que rehacer el mapa entero${mal && ': distinto ' + mal}`); vale(!viejas, `los campos rehechos de a poco quedan iguales a los nuevos (${viejas} distintos)`);
  vale(!cuestas, `recién zurcidos, desde todas las celdas se puede seguir bajando (${cuestas} sin salida; ${rotos} veces convenía rehacer)`);
}
{ // cuánto tarda
  const M = estepa(1), N = new Nav(M), A = new Azar(8), T = [], U = []; for (let i = 0; i < 24; i++) N.toma(N.pide(i & 1, N.cercana(i & 1, A.entre(-290, 290), A.entre(-290, 290), N.mayor[i & 1]))); while (N.cola.length) N.avanza(45000);
  // cada edificio, tres veces con los campos al día, y vale la menor: es siempre la misma cuenta, y lo que sobra es la máquina atendiendo a otro
  const p = (L, q) => L.sort((a, b) => a - b)[(L.length * q) | 0].toFixed(2), alDia = () => { while (N.rehace.length || N.cola.length) N.avanza(45000); };
  for (let v = 0; v < 30; v++) {
    const L = cuadro(N, A.entre(-310, -170), A.entre(-70, 70), LADOS[v % LADOS.length]); let a = 1e9, b = 1e9, t = 1e9;
    for (let r = 0; r < 3; r++) { alDia(); t = Math.min(t, cpu(() => N.tapa(L))); a = Math.min(a, cpu(() => N.cambia(L, true))); alDia(); b = Math.min(b, cpu(() => N.cambia(L, false))); } T.push(a, b); U.push(t);
  }
  vale(+p(T, 0.999) < 3 && +p(U, 0.999) < 3, `cambia, con 24 campos en uso: ${p(T, 0.5)} ms la mediana, ${p(T, 0.999)} la peor; tapa: ${p(U, 0.5)} y ${p(U, 0.999)}`);
}
{ // qué deja sin salida
  const M = campo({ arma: (pon) => { pon(0, 0, 60, 3); pon(0, 57, 60, 60); pon(0, 0, 3, 60); pon(57, 0, 60, 60); pon(57, 24, 60, 36, 0); pon(-60, -60, -33, -57); pon(-60, -36, -33, -33); pon(-60, -60, -57, -33); pon(-36, -60, -33, -33); pon(-36, -48, -33, -42, 0); } }), N = new Nav(M), en = (x0, z0, x1, z1) => { const L = []; for (let k = 0; k < N.paso.length; k++) if (N.cx(k) > x0 && N.cx(k) < x1 && N.cz(k) > z0 && N.cz(k) < z1) L.push(k); return L; };
  vale(N.tapa(en(57, 24, 60, 36)) && !N.tapa(en(57, 24, 60, 33)), 'cerrar la única puerta de un corral grande, no; dejar una celda, sí'); vale(!N.tapa(en(-36, -48, -33, -42)), 'un corral de 49 celdas vacías se puede cerrar');
  const con = new Nav({ ...M, campos: [{ x: -45, z: -45, r: 6 }] }); vale(con.tapa(en(-36, -48, -33, -42)), 'el mismo corral con un campo adentro, no se cierra');
  N.cambia(en(57, 24, 60, 36), true); vale(!N.tapa(en(30, 30, 36, 36)) && N.zona[0][N.celdaDe(20, 20)] !== N.mayor[0], 'lo que ya estaba encerrado no cuenta'); N.cambia(en(57, 24, 60, 36), false); vale(N.zona[0][N.celdaDe(20, 20)] === N.mayor[0] && N.zona[1][N.celdaDe(20, 20)] === N.mayor[1], 'al abrirse, vuelve a ser parte del campo');
  // contra una cuenta a lo bruto, en una base que se va llenando
  const A = new Azar(6), hechos = []; let mal = 0, si = 0, van = 0; const n = N.n;
  for (let v = 0; v < 400; v++) {
    const L = cuadro(N, A.entre(-6, 66), A.entre(-6, 66), v % 3 ? LADOS[v % LADOS.length] : 9).filter((k, i) => v % 3 || (v & 1 ? i < 9 : i % 9 === 0)); if (L.some((k) => N.puesto[k])) continue; const Q = new Set(L); let hay = false;
    for (let c = 0; c < 2; c++) { const vis = new Uint8Array(n * n), T = []; for (let s = 0; s < n * n; s++) { if (N.zona[c][s] !== N.mayor[c] || Q.has(s) || vis[s]) continue; let t = 0; const q = [s]; vis[s] = 1; while (q.length) { const k = q.pop(); t++; for (const d of [1, -1, n, -n]) if (N.zona[c][k + d] === N.mayor[c] && !Q.has(k + d) && !vis[k + d]) { vis[k + d] = 1; q.push(k + d); } } T.push(t); } T.sort((a, b) => b - a); if (T[1] > 60) hay = true; }
    van++; si += hay; if (N.tapa(L) !== hay) mal++; else if (!hay) { N.cambia(L, true); hechos.push(L); } if (hechos.length > 24) N.cambia(hechos.splice((A.num() * 24) | 0, 1)[0], false);
  }
  vale(!mal && si >= 3, `tapa contra la cuenta a lo bruto: ${van} preguntas, ${si} veces que sí, ${mal} distintas`);
}
{ // hacia el medio de un edificio se llega por el lado que quede más a mano
  const N = new Nav(llano()), L = cuadro(N, 0, 0, 6); N.cambia(L, true); const f = N.toma(N.pide(0, N.celdaDe(0, 0))); N.avanza(1e6); let ok = true; for (const [x, z] of [[-60, 0], [60, 3], [0, -60], [5, 60]]) { let k = N.celdaDe(x, z), h = 0; for (let m; (m = N.baja(f, k)) !== k; k = m) h++; ok &&= Math.max(Math.abs(N.cx(k)), Math.abs(N.cz(k))) < 12 && Math.sign(Math.abs(x) > 30 ? N.cx(k) : N.cz(k)) === Math.sign(Math.abs(x) > 30 ? x : z); } vale(ok, 'un campo hacia un edificio deja en el costado más cercano');
}

const N40 = Object.values(MEZCLA).reduce((a, b) => a + b);
/** Cruzan la base por el medio mientras, dos veces por segundo, aparece o desaparece un edificio; la mitad de las veces, justo adelante de alguno. */
function obra(semilla, { conObra = true, q = 'mover', encima = false } = {}) {
  const P = new Partida({ mapa: estepa(1), semilla }), A = new Azar(900 + semilla), N = P.nav, ids = pon(P, 0, -300, 6, 1.57, MEZCLA, 9), puestos = []; let hechos = 0, van = 0, clavados = 0, peor = 0; P.orden(0, { q, ids, x: -165, z: -12 });
  const X = P.x.slice(), Z = P.z.slice(), T = new Float32Array(P.x.length);
  const saca = () => N.cambia(puestos.splice((A.num() * puestos.length) | 0, 1)[0], false), pone = () => {
    for (let i = 0; i < 30; i++) {
      const u = ids[(A.num() * ids.length) | 0], ante = A.num() < 0.5, d = A.entre(9, 22), l = LADOS[hechos % LADOS.length], x = ante ? P.x[u] + P.sen[u] * d : -240 + A.entre(-66, 66), z = ante ? P.z[u] + P.cos[u] * d : A.entre(-60, 60); if (Math.hypot(x + 240, z) > 66) continue; const L = cuadro(N, x, z, l);
      if (L.some((k) => N.puesto[k] || N.paso[k]) || borde(N, L).some((k) => N.puesto[k])) continue; const m = l * 1.5 + 1.5; if (!encima && ids.some((j) => P.vivo[j] && Math.abs(P.x[j] - x) < m + 1 && Math.abs(P.z[j] - z) < m + 1)) continue; if (N.tapa(L)) continue;
      N.cambia(L, true); puestos.push(L); hechos++; return;
    }
  };
  while (P.t < 150 && andando(P, ids)) {
    if (conObra && P.n % 10 === 0) { if (hechos < 60 && (puestos.length < 14 || A.num() < 0.6)) pone(); else if (puestos.length) saca(); if (hechos >= 60 && !puestos.length) hechos = 0; van++; }
    P.paso(); P.eventos.length = 0; for (const i of ids) { if (!P.ord[i] || Math.hypot(P.x[i] - X[i], P.z[i] - Z[i]) > 1.5) { X[i] = P.x[i]; Z[i] = P.z[i]; T[i] = P.t; } else { peor = Math.max(peor, P.t - T[i]); if (P.t - T[i] > 8) { clavados++; T[i] = P.t; } } }
  }
  const adentro = ids.filter((i) => !N.libre[TIPOS[P.tipo[i]] === 'tan' || TIPOS[P.tipo[i]] === 'exp' ? 1 : 0][N.celdaDe(P.x[i], P.z[i])]).length; return { t: P.t, llegan: cuantos(P, ids, -165, -12, 34), clavados, peor, van, adentro, huella: P.huella() };
}
for (const [nombre, op, tope] of [['adelante', {}, 0], ['adelante, avanzando', { q: 'avanzar' }, 0], ['hasta encima de ellos', { encima: true }, 0]]) {
  let t0 = 0, t1 = 0, menos = N40, cl = 0, peor = 0, van = 0, ad = 0; for (let s = 1; s <= 4; s++) { const a = obra(s, { ...op, conObra: false }), b = obra(s, op); t0 = Math.max(t0, a.t); t1 = Math.max(t1, b.t); menos = Math.min(menos, b.llegan); cl += b.clavados; peor = Math.max(peor, b.peor); van += b.van; ad += b.adentro; }
  vale(menos >= N40 - 1 && cl <= tope && !ad && t1 < t0 * 2.2, `${N40} unidades cruzan una base en obra (edificios ${nombre}), ${van} cambios: llegan ${menos} o más, ${t1.toFixed(0)} s contra ${t0.toFixed(0)} s sin obra; el más demorado se quedó ${peor.toFixed(1)} s; clavados ${cl}, metidos en una pared ${ad}`);
}
vale(obra(3).huella === obra(3).huella, 'con obra y todo, la misma semilla repite igual');
resumen('caminos');
