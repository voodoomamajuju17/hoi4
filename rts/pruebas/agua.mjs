/** Pruebas de los mapas con agua: que sean espejo justo, que a cada lado se llegue por donde se tiene que llegar, que el mar sea uno solo, que repitan por semilla, y las medidas que cuidan la partida (el Centro lejos de los barcos, la pesca a tiro de la costa). Con `--medidas` las cuenta. */
import { arma, claveDe, MAPAS } from '../src/nucleo/mapas.js';
import { red, CHICO, GRANDE } from '../src/nucleo/agua/red.js';
import { Nav } from '../src/nucleo/nav.js';
import { Partida } from '../src/nucleo/partida.js';
import { F, T } from '../src/nucleo/datos.js';
import '../src/nucleo/estratega.js';
import { nace, Cinta, Repite, lee } from '../src/nucleo/repeticion.js';
import { Persona } from './persona.mjs';

let mal = 0, bien = 0; const cuenta = process.argv.includes('--medidas'), ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, H = Math.hypot, M = {};
/** La peor de todas las semillas: la más chica de lo que tiene que ser grande (`q` 1) o la más grande de lo que tiene que ser chico (-1). */
const anota = (k, v, q = 1) => { M[k] = M[k] === undefined ? v : q > 0 ? Math.min(M[k], v) : Math.max(M[k], v); return v; };
const firma = (m) => { let h = 2166136261; const s = (v) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; }; m.paso.forEach(s); m.agua.hondo.forEach(s); for (const a of [...m.arboles, ...m.rocas, ...m.casas, ...m.trigo, ...m.campos, ...m.pueblos, ...m.agua.campos]) { s(a.x); s(a.z); s(a.giro ?? a.q ?? 0); } for (let i = 0; i < 400; i++) s(m.agua.fondo((i * 37) % 600 - 300, (i * 91) % 600 - 300)); return h; };
/** Hasta dónde se llega desde (x, z) por celdas que cumplan `vale`. */
function llega(m, vale, x, z) {
  const n = m.n, C = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + m.medio) / m.celda))), v = new Uint8Array(n * n), q = [C(z) * n + C(x)]; if (!vale(q[0])) return { v, en: () => false }; v[q[0]] = 1;
  for (let c = 0; c < q.length; c++) { const k = q[c], i = k % n; for (const o of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < n * n && !v[o] && vale(o)) { v[o] = 1; q.push(o); } } return { v, en: (a, b) => v[C(b) * n + C(a)] === 1 };
}
const flujo = (N, clase, x, z) => { const f = N.toma(N.pide(clase, N.celdaDe(x, z))); while (N.cola.length) N.avanza(1e6); return f.D; };

for (const clave of Object.keys(MAPAS)) { const m = arma(clave, 1); ve(`${clave}: la clave que dice es la suya`, (m.clave ?? 'estepa') === clave); }
ve('sin nombre, o con uno que no existe, la Estepa', [undefined, null, '', 'toString', 'nada'].every((k) => claveDe(k) === 'estepa') && !arma('nada').agua && red(arma('estepa')) === null);

const firmas = new Set(); let peor = 0;
for (const semilla of [1, 2, 3, 7, 42]) {
  const t = process.cpuUsage(), m = arma('estrecho', semilla), u = process.cpuUsage(t), S = `semilla ${semilla}: `, A = m.agua, n = m.n, [a, b] = m.bases, cx = (k) => -m.medio + ((k % n) + 0.5) * m.celda, cz = (k) => -m.medio + (Math.floor(k / n) + 0.5) * m.celda, K = [...Array(n * n).keys()], otra = (k) => k - (k % n) + n - 1 - (k % n); peor = Math.max(peor, (u.user + u.system) / 1000);
  const f = firma(m); ve(S + 'repite igual', f === firma(arma('estrecho', semilla))); firmas.add(f);
  ve(S + 'grillas del tamaño justo', m.paso.length === n * n && A.hondo.length === n * n && n * m.celda === m.medio * 2); ve(S + 'vale afuera del campo', [A.orilla, A.fondo, m.alto].every((g) => Number.isFinite(g(5000, -5000))));

  // espejo justo, celda por celda
  ve(S + 'el paso es espejo', K.every((k) => m.paso[k] === m.paso[otra(k)])); ve(S + 'el agua es espejo', K.every((k) => A.hondo[k] === A.hondo[otra(k)]));
  let d = 0; for (let x = 0; x <= m.borde; x += 6) for (let z = -m.borde; z <= m.borde; z += 6) d = Math.max(d, Math.abs(A.fondo(x, z) - A.fondo(-x, z)), Math.abs(A.orilla(x, z) - A.orilla(-x, z))); ve(S + 'las alturas y la orilla son espejo', d < 1e-3, d);
  for (const [que, L] of Object.entries({ campos: m.campos, 'campos de mar': A.campos, piedras: m.rocas, árboles: m.arboles, casas: m.casas, montes: m.montes, lomas: m.lomas, fondeaderos: A.fondeaderos })) { const q = new Set(L.map((c) => `${c.x.toFixed(3)} ${c.z.toFixed(3)} ${c.k ?? ''} ${c.q ?? ''} ${(c.ancho ?? c.a ?? 0).toFixed(2)}`)); ve(S + que + ' en espejo', L.length > 1 && L.every((c) => q.has(`${(-c.x).toFixed(3)} ${c.z.toFixed(3)} ${c.k ?? ''} ${c.q ?? ''} ${(c.ancho ?? c.a ?? 0).toFixed(2)}`))); }

  // el agua y la tierra no se pisan
  ve(S + 'nadie pisa el agua', K.every((k) => !A.hondo[k] || m.paso[k] === 2)); ve(S + 'donde hay un barco hay agua de verdad', K.every((k) => A.hondo[k] < 2 || (A.orilla(cx(k), cz(k)) > 4 && A.nivel - A.fondo(cx(k), cz(k)) > 0.8))); ve(S + 'el que está parado no está abajo del agua', K.every((k) => m.paso[k] === 2 || A.fondo(cx(k), cz(k)) > A.nivel - 0.1));
  const parte = K.filter((k) => A.hondo[k]).length / (n * n); anota('parte del campo que es agua, %', Math.round(parte * 100)); ve(S + 'el agua es entre 30 y 40 % del campo', parte > 0.3 && parte < 0.4, parte);

  // por tierra: de base a base y a los cuatro pueblos del continente, a pie y en vehículo. A la isla del faro, no
  const auto = llega(m, (k) => m.paso[k] === 0, a.x, a.z), pie = llega(m, (k) => m.paso[k] < 2, a.x, a.z), al = (L, p) => K.some((k) => L.v[k] && H(cx(k) - p.x, cz(k) - p.z) < 9);
  ve(S + 'de una base a la otra se camina', auto.en(b.x, b.z)); m.pueblos.forEach((p, i) => ve(S + `${p.n}: ${i === 2 ? 'por tierra no se llega' : 'se llega por tierra'}`, i === 2 ? !al(pie, p) && !al(auto, p) : al(pie, p) && al(auto, p)));
  const ancho = (k) => { const i = k % n, j = Math.floor(k / n); if (i < 1 || j < 1 || i > n - 2 || j > n - 2) return false; for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) if (m.paso[k + c * n + e]) return false; return true; };
  for (const p of m.pasos) ve(S + `se cruza por ${p.nombre}, solo y con tres celdas de ancho`, llega(m, (k) => (Math.abs(cx(k) - p.x) > 24 || Math.abs(cz(k) - p.z) < 24) && ancho(k), a.x, a.z).en(b.x, b.z));
  // tierras: el continente, la isla del faro y los dos bancos. Nada más, ni un pedazo suelto
  const Z = new Uint8Array(n * n); let tierras = 0; for (const k of K) if (m.paso[k] < 2 && !Z[k]) { tierras++; const L = llega(m, (q) => m.paso[q] < 2, cx(k), cz(k)); L.v.forEach((v, q) => { if (v) Z[q] = 1; }); } ve(S + 'cuatro tierras: continente, faro y dos bancos', tierras === 4, tierras);

  // el mar: uno solo, para los barcos chicos y para los grandes, y con los fondeaderos y todo lo que se junta adentro
  const N = red(m); for (const c of [CHICO, GRANDE]) {
    const nom = c ? 'grande' : 'chico', cerradas = K.filter((k) => N.libre[c][k] && N.zona[c][k] !== N.mayor[c]).length; ve(S + `barco ${nom}: el mar es uno solo`, !cerradas && N.tam[c][N.mayor[c]] > 5000, [cerradas, N.tam[c][N.mayor[c]]]);
    A.fondeaderos.forEach((p, l) => ve(S + `barco ${nom}: el fondeadero ${l} está en el agua`, N.zona[c][N.celdaDe(p.x, p.z)] === N.mayor[c])); const D = A.fondeaderos.map((p) => flujo(N, c, p.x, p.z)), va = (l, x, z, r) => Math.min(...K.filter((k) => D[l][k] < 65535 && H(cx(k) - x, cz(k) - z) < r).map((k) => D[l][k])) * m.celda / 5;
    for (const p of [...A.campos, { x: 0, z: m.pueblos[2].z + 40, r: 8, clase: 'la playa del faro' }]) { const i = va(0, p.x, p.z, p.r + 7), j = va(1, -p.x, p.z, p.r + 7); ve(S + `barco ${nom}: se llega a ${p.clase} (${p.x}), igual de lejos los dos`, i < 900 && Math.abs(i - j) / Math.max(i, j, 1) < 0.04, [i, j]); }
    if (c === CHICO) anota('de fondeadero a fondeadero, m', Math.round(va(0, A.fondeaderos[1].x, A.fondeaderos[1].z, 6)));
  }
  // lo más angosto por donde un barco entra a la caleta: cuánto se puede engordar la orilla antes de que quede cerrada
  { let q = 4; const cal = A.campos.find((c) => c.clase === 'cardumen' && c.x > 0); while (q < 30 && llega(m, (k) => A.hondo[k] >= 2 && A.orilla(cx(k), cz(k)) > q, 270, -205).en(cal.x, cal.z)) q += 0.5; anota('la boca más ancha de la caleta, de orilla a orilla, m', Math.round(q * 2)); ve(S + 'a la caleta entra el barco más grande', q > 7.5, q); }

  // medidas que cuidan la partida
  const mar = K.filter((k) => A.hondo[k] >= 2), pared = (F.radio?.[T.centro] ?? 0) || 9, lejos = Math.min(...mar.map((k) => H(Math.max(0, Math.abs(cx(k) - b.x) - pared), Math.max(0, Math.abs(cz(k) - b.z) - pared)))); anota('de donde anda un barco a la pared del Centro, m', Math.round(lejos)); ve(S + 'ningún barco le llega al Centro del arranque', lejos > 58, lejos);
  const fi = m.campos.find((c) => c.clase === 'fierros' && c.sitio === 'casa1'); anota('de donde anda un barco a los fierros de casa, m', Math.round(Math.min(...mar.map((k) => H(cx(k) - fi.x, cz(k) - fi.z))) - fi.r));
  // lugares para el Astillero: 4 x 4 celdas en seco con un costado al que lo separan de lo navegable dos celdas o menos
  const ast = []; for (let j = 3; j < n - 7; j++) for (let i = 3; i < n - 7; i++) { let ok = true, toca = 0; for (let q = 0; q < 16 && ok; q++) ok = m.paso[(j + (q >> 2)) * n + i + (q & 3)] === 0; if (!ok) continue; for (let q = 0; q < 4; q++) for (const e of [1, 2, 3]) for (const [x, z] of [[q, -e], [q, 3 + e], [-e, q], [3 + e, q]]) if (A.hondo[(j + z) * n + i + x] >= 2) toca++; if (toca >= 3) ast.push({ x: -m.medio + (i + 2) * m.celda, z: -m.medio + (j + 2) * m.celda }); }
  const casa = ast.filter((p) => H(p.x - b.x, p.z) < 110), faro = ast.filter((p) => H(p.x, p.z - m.pueblos[2].z) < 60), ruinas = ast.filter((p) => H(p.x, p.z) < 70); anota('lugares para el Astillero en casa', casa.length); anota('… al lado de Las ruinas', ruinas.length); anota('… en la isla del faro', faro.length); ve(S + 'hay dónde poner un Astillero en casa, en la bahía y en el faro', casa.length > 12 && ruinas.length > 4 && faro.length > 4, [casa.length, ruinas.length, faro.length]);
  // la pesca de la caleta, a tiro de la costa: desde dónde una Escolta (32 m) le pega a un pesquero parado en el medio del campo, y cuántos de esos lugares se le escapan al mejor Cañón, al mejor Astillero y a los dos juntos
  const puesto = K.filter((k) => cx(k) > 150 && cz(k) > -100 && cz(k) < -40 && m.paso[k] === 0 && m.paso[k + 1] === 0 && m.paso[k + n] === 0 && m.paso[k + n + 1] === 0).map((k) => ({ x: cx(k) + 1.5, z: cz(k) + 1.5 }));
  for (const c of A.campos.filter((c) => c.x > 180)) { const L = mar.filter((k) => H(cx(k) - c.x, cz(k) - c.z) <= 32), sin = (P, r) => { let m1 = L.length, q = null; for (const p of P) { let e = 0; for (const k of L) if (H(cx(k) - p.x, cz(k) - p.z) > r) e++; if (e < m1) { m1 = e; q = p; } } return [m1, q]; }, [ca, pc] = sin(puesto, F.ran[T.canon]), [as, pa] = sin(casa, 40), los = L.filter((k) => [[pc, F.ran[T.canon]], [pa, 40]].every(([p, r]) => !p || H(cx(k) - p.x, cz(k) - p.z) > r)).length; anota(`${c.clase}: lugares de donde una Escolta le tira a un pesquero`, L.length, -1); anota(`${c.clase}: … que se le escapan al mejor Cañón`, ca, -1); anota(`${c.clase}: … que se le escapan al mejor Astillero`, as, -1); anota(`${c.clase}: … que se les escapan a los dos`, los, -1); anota(`${c.clase}: del Astillero más cerca al medio del campo, m`, Math.round(Math.min(...casa.map((p) => H(p.x - c.x, p.z - c.z)))), -1); ve(S + `${c.clase}: un Cañón en la costa lo cuida`, ca / L.length < 0.06, [ca, L.length]); }
  const d1 = flujo(new Nav(m), 1, a.x + 15, 0), Q = new Nav(m); anota('de Centro a Centro por tierra, m', Math.round(Math.min(...K.filter((k) => H(cx(k) - b.x, cz(k) - b.z) < 18).map((k) => d1[k])) * m.celda / 5)); anota('de la bahía a la playa del faro, m de agua', Math.round(Math.min(...K.filter((k) => m.paso[k] < 2 && Math.abs(cx(k)) < 40 && cz(k) > -60 && cz(k) < 0).map((k) => Math.min(...K.filter((q) => m.paso[q] < 2 && Math.abs(cx(q)) < 30 && cz(q) < -150 && cz(q) > -175).map((q) => H(cx(q) - cx(k), cz(q) - cz(k)))))))); void Q;
}
ve('cada semilla da otro campo', firmas.size === 5); ve('se arma en menos de un segundo', peor < 1000, Math.round(peor));

// diez minutos de computadora contra computadora: hasta que aprende a cruzar (su Astillero, a los 5:30 y pico: agua/flota.js) nadie se mete al agua, y los dos juntan, crecen y salen. Lo que hace después en el mar lo mira pruebas/flota.mjs
{
  const m = arma('estrecho', 1), P = new Partida({ mapa: m, semilla: 5, modo: 'base' }).arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); let mojados = 0, h = 0, sabia = false; while (P.t < 600 && !P.fin) { P.paso(); P.eventos.length = 0; if (P.n === 200) sabia = P.ias.every((c) => c.islas.size === 1 && c.islas.has(P.pueblos[2])); if (P.n % 20 === 0) for (const l of [0, 1]) if (!P.cruza[l]) for (let k = 0; k < P.cuantas[l]; k++) { const i = P.lista[l][k]; if (!P.fuera[i] && F.clase[P.tipo[i]] < 2 && m.agua.orilla(P.x[i], P.z[i]) > 3) mojados++; } } h = P.huella();
  ve('jugando, sin el permiso nadie anda por el agua', mojados === 0, mojados); ve('los dos llegan a Villa y toman pueblos', P.eco.every((e) => e.et >= 2) && [0, 1].every((l) => P.pueblos.some((p) => P.bando[p] === l)), P.eco.map((e) => e.et)); ve('el faro es de nadie o de uno que aprendió a cruzar: por tierra no se llega', P.bando[P.pueblos[2]] === 2 || P.cruza[P.bando[P.pueblos[2]]] === 1, P.bando[P.pueblos[2]]);
  const Q = new Partida({ mapa: arma('estrecho', 1), semilla: 5, modo: 'base' }).arranca(); Q.computadora(0, { nivel: 2 }); Q.computadora(1, { nivel: 2 }); while (Q.t < 600 && !Q.fin) { Q.paso(); Q.eventos.length = 0; } ve('la misma semilla da la misma partida', Q.huella() === h);
  ve('la computadora sabe que al faro no se va a pie, y a los otros cuatro sí; y cuando aprende a cruzar deja de ser una isla', sabia && P.ias.every((c) => (P.cruza[c.bando] ? c.islas.size === 0 : c.islas.size === 1) && c.lejanas.has(P.pueblos[2])), [sabia, P.ias.map((c) => c.islas.size), [...P.cruza]]);
}
// una partida entera, por tierra: ésta llegaba a la hora sin ganador, con un ejército parado en la playa mirando el faro
{
  const P = new Partida({ mapa: arma('estrecho', 3), semilla: 20, modo: 'base' }).arranca(); P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: 2 }); while (P.t < 3600 && !P.fin) { P.paso(); P.eventos.length = 0; } ve('una partida entera de computadora contra computadora termina antes de la hora', !!P.fin, Math.round(P.t));
}
// lo que queda del otro lado del agua: no se construye ahí, y al que lo mandan a algo que no se alcanza se arrima, avisa y se queda quieto. Antes iba y venía por la playa para siempre, y el obrero, con la obra pagada
{
  const m = arma('estrecho', 1), nueva = () => { const P = new Partida({ mapa: m, semilla: 3, modo: 'base' }).arranca(); for (const e of P.eco) { e.et = 4; Object.assign(e.r, { c: 9e4, h: 9e4, l: 9e4 }); } return P; };
  const corre = (P, s) => { const ev = {}; for (let k = 0; k < s * 20; k++) { P.paso(); for (const e of P.eventos) if (e.q === 'aviso') ev[e.clase] = (ev[e.clase] ?? 0) + 1; P.eventos.length = 0; } return ev; }, pone = (P, b, L, x, z) => L.flatMap(([t, n]) => Array.from({ length: n }, (_, k) => P.crea(b, t, x + (k % 6) * 6, z + Math.floor(k / 6) * 6))).filter((i) => i >= 0);
  /** Cuántos se siguen moviendo: más de metro y medio en diez segundos. */
  const inquietos = (P, L) => { const d = new Float64Array(1024); for (let k = 0; k < 200; k++) { const a = L.map((i) => [P.x[i], P.z[i]]); P.paso(); P.eventos.length = 0; L.forEach((i, q) => { d[i] += H(P.x[i] - a[q][0], P.z[i] - a[q][1]); }); } return L.filter((i) => P.vivo[i] && d[i] > 1.5).length; };
  const MEZ = [['fus', 10], ['at', 5], ['exp', 3], ['tan', 6], ['art', 3]], seca = (P, L) => L.every((i) => m.agua.orilla(P.x[i], P.z[i]) < 1.5);
  for (const [q, x, z, que] of [['mover', 0, -120, 'al medio del mar'], ['avanzar', 0, -185, 'a la isla del faro'], ['mover', -232, -128, 'al banco de casa']]) { const P = nueva(), L = pone(P, 0, MEZ, -60, 30); P.orden(0, { q, ids: L, x, z }); const ev = corre(P, 60), n = inquietos(P, L); ve(`${q} ${que}: avisan, llegan a la orilla y se quedan`, ev.nohaypaso === 1 && n === 0 && seca(P, L), [ev, n]); }
  { const P = nueva(), L = pone(P, 0, MEZ, -60, 30), e = P.crea(1, 'nido', 12, -176); P.orden(0, { q: 'atacar', ids: L, blanco: e }); const ev = corre(P, 75), n = inquietos(P, L); ve('atacar un edificio de la isla: avisan y esperan en la orilla', ev.nohaypaso === 1 && n === 0 && seca(P, L) && P.vivo[e] === 1, [ev, n]);
    const a = P.crea(0, 'nav', 0, -150); P.orden(0, { q: 'atacar', ids: [a], blanco: e }); const v = P.hp[e]; corre(P, 12); ve('la Nave sí llega', P.hp[e] < v, [v, P.hp[e]]); }
  { const P = nueva(), L = pone(P, 0, [['aer', 6], ['fus', 6]], -20, -20), [n] = pone(P, 1, [['nav', 1]], 0, -60); P.orden(0, { q: 'atacar', ids: L, blanco: n }); P.orden(1, { q: 'mover', ids: [n], x: 0, z: -140 }); corre(P, 50); const q = inquietos(P, L); ve('persiguiendo una Nave que se fue al mar, la esperan en la orilla', q <= 1 && seca(P, L), q); }
  { const P = nueva(), f = P.pueblos[2], O = [...P.lista[0].slice(0, P.cuantas[0])].filter((i) => P.tipo[i] === T.obr), dice = {}; P.bando[f] = 0; const i = P.edis[2]?.indexOf(f) ?? -1; if (i >= 0) { P.edis[2].splice(i, 1); P.edis[0].push(f); } let entra = 0; for (let x = -48; x <= 48; x += 3) for (let z = -230; z <= -150; z += 3) { const no = P.cabe(0, 'nido', x, z); if (no) dice[no] = (dice[no] ?? 0) + 1; else entra++; }
    ve('en la isla, aunque el faro sea de uno, no se construye hasta que se pueda cruzar', entra === 0 && dice.isla > 20 && dice.agua > 20, [entra, dice]); const h = P.eco[0].r.h; ve('y no se paga', !P.orden(0, { q: 'construir', ids: O.slice(0, 2), tipo: 'nido', x: 18, z: -180 }) && P.eco[0].r.h === h, P.no);
    let mojada = 0; for (const t of ['nido', 'canon', 'deposito', 'vivienda']) for (let x = -300; x <= 300; x += 6) for (let z = -300; z <= 0; z += 6) if (m.agua.orilla(x, z) > 1.5 && !P.cabe(0, t, x, z)) mojada++; ve('con el medio en el agua no entra nada', mojada === 0, mojada); }
}
// El Estrecho con las reglas de cada facción (?propio=1). La ley cambia quién tiene el faro y cuándo: el Reino Celeste lo toma con la luz a los siete minutos, sin cruzar. Con el faro propio la computadora mandaba al grueso a esperar en la playa de enfrente, a un fusilero a cuidarlo (lo que pide la Unión), a los golpeados a curarse ahí y a todos a socorrerlo, y pedía Cañones en la isla; la Unión llevaba el auto a la punta a comprarlo y a los contratados contra el faro ajeno
{
  /** Juega con las leyes prendidas y cuenta lo que las computadoras mandan de a pie al otro lado del agua, las obras que piden en la isla, los «no hay paso» y los que se mojan. */
  const conLey = (A, B, cual, semilla, seg) => {
    const m = arma('estrecho', cual), P = nace({ semilla, bandos: [{ fac: A }, { fac: B }], nivel: 2, modo: 'base', propio: 1 }, { mapa: m }); P.computadora(0, { nivel: 2 });
    const N = P.nav, f = P.pueblos[2], orden = P.orden, r = { P, pie: [0, 0], obra: [0, 0], paso: [0, 0], mojados: 0, faro: new Set() }, firme = (x, z) => { const k = N.celdaDe(x, z); return N.libre[0][k] && N.zona[0][k] === N.mayor[0]; };
    // todo esto se cuenta mientras el bando no sabe cruzar: desde que termina su Astillero al faro se va a pie, se lo cuida y se lo defiende (agua/flota.js, y lo mira pruebas/flota.mjs)
    P.orden = function (b, o) { if (!P.cruza[b] && Array.isArray(o.ids) && Number.isFinite(o.x) && H(o.x - P.x[f], o.z - P.z[f]) < 60 && !firme(o.x, o.z) && o.ids.some((i) => F.clase[P.tipo[i]] < 2)) r.pie[b]++; return orden.call(P, b, o); };
    for (const E of P.ias) { const l = E.lugar; E.lugar = function (k, x, z, ...a) { if (!P.cruza[E.bando] && H(x - P.x[f], z - P.z[f]) < 40) r.obra[E.bando]++; return l.call(E, k, x, z, ...a); }; }
    while (P.t < seg && !P.fin) { P.paso(); for (const e of P.eventos) if (e.q === 'aviso' && e.clase === 'nohaypaso') r.paso[e.bando]++; P.eventos.length = 0; if (P.n % 20 === 0) { r.faro.add(P.bando[f]); for (const l of [0, 1]) if (!P.cruza[l]) for (let k = 0; k < P.cuantas[l]; k++) { const i = P.lista[l][k]; if (!P.fuera[i] && F.clase[P.tipo[i]] < 2 && m.agua.orilla(P.x[i], P.z[i]) > 3) r.mojados++; } } }
    return r;
  };
  // Unión contra Reino Celeste: antes, en estos 21 minutos, el auto fue 20 veces a la punta, los contratados 421 contra el faro, y del Reino el puesto 83, el grueso 22 y 18 pedidos de Cañón
  { const a = conLey('FCU', 'NAS', 2, 7932, 21 * 60); ve('con leyes, Unión contra Reino Celeste: el Reino toma el faro con la luz', a.faro.has(1), [...a.faro]); ve('… y sin el permiso nadie manda a nadie de a pie al otro lado: ni el auto, ni los contratados, ni el grueso, ni un puesto', a.pie[0] === 0 && a.pie[1] === 0, a.pie); ve('… ni pide defensas en la isla', a.obra[0] + a.obra[1] === 0, a.obra); ve('… ni se la pasan avisando que no hay paso, ni se moja nadie', a.paso[0] + a.paso[1] < 10 && a.mojados === 0, [a.paso, a.mojados]); }
  // la común contra el Reino Celeste, con Naves de la común sobre el faro a los 26:00: antes el Reino mandaba al grueso y a una partida a socorrerlo por la playa (18 órdenes), y a un golpeado a curarse ahí
  { const a = conLey('XXX', 'NAS', 3, 15851, 26.2 * 60); ve('con leyes, la común contra el Reino Celeste: el faro tiene dueño (antes cambiaba de manos por el aire; ahora la común, que cruza, espera a que le dé la cuenta)', a.faro.has(1) || a.faro.has(0), [...a.faro]); ve('… y sin el permiso al faro propio no se lo socorre ni se va a curarse ahí de a pie', a.pie[0] === 0 && a.pie[1] === 0 && a.obra[0] + a.obra[1] === 0, [a.pie, a.obra]); ve('… ni avisan a montones ni se mojan', a.paso[0] + a.paso[1] < 10 && a.mojados === 0, [a.paso, a.mojados]); }
  // el socorro y la cura, cada uno en su escena: en la partida de arriba no se distinguen de lo que hace el grueso. Con la ley de todas, el faro de la computadora (bando 1) y el otro quieto. Su tanque golpeado, en la playa de enfrente: lo mandaba a curarse al faro cada seis segundos. Y con dos Naves del otro tirándole al faro: salían los que tiran para arriba, y atrás el grueso, a socorrerlo por la playa
  { const m = arma('estrecho', 1), A = m.bases[0], B = m.bases[1], escena = (seg, pone) => {
      const P = nace({ semilla: 4242, bandos: [{ fac: 'XXX' }, { fac: 'XXX' }], nivel: 2, modo: 'base' }, { mapa: m }), N = P.nav, f = P.pueblos[2], orden = P.orden, firme = (x, z) => { const k = N.celdaDe(x, z); return N.libre[0][k] && N.zona[0][k] === N.mayor[0]; }; let pie = 0; P.n = 4000; P.t = 200; P.cambiaPueblo(f, 1); const sanos = [f, ...pone(P, f)]; P._listas();
      P.orden = function (b, o) { if (b === 1 && Array.isArray(o.ids) && Number.isFinite(o.x) && H(o.x - P.x[f], o.z - P.z[f]) < 60 && !firme(o.x, o.z) && o.ids.some((i) => F.clase[P.tipo[i]] < 2)) pie++; return orden.call(P, b, o); };
      for (let k = 0; k < 20 * seg; k++) { P.paso(); P.eventos.length = 0; for (const i of sanos) P.hp[i] = P.hpMax[i]; } return [pie, P.bando[f]]; };
    const c = escena(40, (P) => { const i = P.crea(1, 'tan', 88, -100); P.hp[i] = 0.15 * P.hpMax[i]; return []; }); ve('con el faro propio, al tanque golpeado que está en la playa de enfrente no lo manda a curarse ahí', c[0] === 0 && c[1] === 1, c);
    const s = escena(150, (P, f) => { for (let k = 0; k < 14; k++) P.crea(1, k < 6 ? 'fus' : k < 10 ? 'at' : 'tan', B.x - 30 - (k % 5) * 4, B.z + 10 + Math.floor(k / 5) * 4); for (let k = 0; k < 6; k++) P.crea(0, 'tan', A.x + 20 + (k % 3) * 6, A.z + 12 + Math.floor(k / 3) * 6); return [P.crea(0, 'nav', P.x[f] + 8, P.z[f] + 8), P.crea(0, 'nav', P.x[f] - 8, P.z[f] + 8)]; }); ve('… y con dos Naves del otro tirándole al faro, no sale nadie de a pie a socorrerlo', s[0] === 0 && s[1] === 1, s); }
  // guardar, repetir y volver atrás con el mapa y la ley juntos: una mano que manda (persona.mjs) con el Shogunato, contra el Reino Celeste
  { const m = arma('estrecho', 1), cab = { semilla: 4242, bandos: [{ fac: 'ZJP' }, { fac: 'NAS' }], nivel: 2, modo: 'base', propio: 1, mapa: m.semilla, cual: 'estrecho', marca: 'agua', cuando: 0 }, P = nace(cab, { mapa: m }), C = new Cinta(P, cab), J = new Persona(P, { semilla: 3, nervio: 3 }), Hs = []; let medio = '';
    while (P.t < 600 && !P.fin) { J.juega(); P.paso(); P.eventos.length = 0; if (P.n % 1200 === 0) Hs[P.n / 1200] = P.huella(); if (P.n === 6600) medio = C.texto(); }
    const d = C.datos(), texto = C.texto(), L = lee(texto), R = new Repite(L, { mapa: m, mojones: 6 }); R.avanza(d.n); ve('con ley y agua, grabada: se lee lo que se escribió y vuelta a jugar da la misma huella', L.cab.propio === 1 && L.cab.cual === 'estrecho' && d.ordenes.length > 60 && d.n > 9000 && !R.desvio && R.P.huella() === d.huella, [d.ordenes.length, d.n, R.desvio, R.P.huella() === d.huella]);
    let otra = 0; for (const n of [7200, 2400, 9600]) { R.acerca(n); R.avanza(n); if (R.P.huella() !== Hs[n / 1200]) otra++; } R.acerca(d.n); R.avanza(d.n); ve('… volviendo atrás tres veces cae en el mismo lugar', !otra && !R.desvio && R.P.huella() === d.huella, otra);
    const g = lee(medio), R2 = new Repite(g, { mapa: m }); R2.avanza(g.n); const Q = R2.suelta(), C2 = new Cinta(Q, null, g, R2.testigo, R2.bravos); let k = g.ordenes.length; while (Q.n < d.n) { for (; k < d.ordenes.length && d.ordenes[k].n <= Q.n; k++) Q.orden(d.ordenes[k].b, { ...d.ordenes[k].o }); Q.paso(); Q.eventos.length = 0; } ve('… y guardada a los 5:30 y seguida con las mismas órdenes termina igual y da el mismo texto', Q.huella() === d.huella && C2.texto() === texto); }
}
if (cuenta) for (const k in M) console.log(`  ${k}: ${M[k]}`);
console.log(`agua: ${bien} bien, ${mal} mal; el más lento, ${Math.round(peor)} ms`); process.exitCode = mal ? 1 : 0;
