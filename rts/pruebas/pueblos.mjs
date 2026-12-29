/** Los pueblos: cuándo se abren, tomar el vacío, disputarlo, rendir el ajeno, lo que dan, y ganar por tenerlos todos. */
import { Partida, pon, vale, resumen } from './base.mjs';
import { patio } from './patio.mjs';
import { T, PUEBLO, DOMINIO, REPARAR, CURA } from '../src/nucleo/datos.js';
const corre = (P, s, cada) => { for (let n = Math.round(s * 20); n > 0; n--) { P.paso(); cada?.(); } };
const cerrada = (semilla = 1) => new Partida({ mapa: patio(), semilla, modo: 'base' }).arranca({ obreros: 0 }), nueva = (semilla) => { const P = cerrada(semilla); P.t = PUEBLO.abre; P.n = Math.round(P.t * 20); return P; }, en = (P, q, b, tropa, dx = -12) => { const p = P.pueblos[q]; return pon(P, b, P.x[p] + dx, P.z[p], 0, tropa, 4); }, da = (P, q) => P.mapa.pueblos[q].da;
{ // hasta que se abren, estar parado al lado no sirve
  const P = cerrada(), p = P.pueblos[4]; en(P, 4, 0, { fus: 2 }); corre(P, PUEBLO.abre - 1); const nada = P.bando[p] === 2 && P.toma[p] === 0, av = P.eventos.some((v) => v.clase === 'pueblosabren'); P.eventos.length = 0; let t = 0; while (P.bando[p] === 2 && P.t < PUEBLO.abre + 60) P.paso(); t = P.t; vale(nada && !av && P.eventos.filter((v) => v.clase === 'pueblosabren').length === 2 && Math.abs(t - PUEBLO.abre - PUEBLO.toma) <= 1.1, `los vacíos se abren a los ${PUEBLO.abre / 60} minutos, avisado a los dos: el que estaba esperando lo tiene ${(t - PUEBLO.abre).toFixed(0)} s después`);
}
{ // el vacío
  const P = nueva(), t0 = P.t, p = P.pueblos[4]; vale(P.pueblos.length === 5 && P.pueblos.every((q) => P.bando[q] === 2 && P.obra[q] === 1 && P.tipo[q] === T.pueblo) && P.edis[2].length === 5, 'cinco pueblos, y al empezar no son de nadie'); const ids = en(P, 4, 0, { fus: 1 }); corre(P, PUEBLO.toma / 2); const m = P.toma[p], de = P.tomaDe[p]; let t = P.t; while (P.bando[p] === 2 && P.t < t0 + 30) P.paso(); t = P.t - t0; const e = P.eventos.find((v) => v.q === 'pueblo');
  vale(Math.abs(m - 0.5) < 0.12 && de === 0 && Math.abs(t - PUEBLO.toma) <= 1.05 && e?.id === p && e.antes === 2 && e.bando === 0 && P.edis[0].includes(p) && !P.edis[2].includes(p) && P.hp[p] === P.hpMax[p], `un fusilero al lado lo toma en ${t.toFixed(0)} s, entero`);
  const r = P.eco[0].r[da(P, 4)]; corre(P, 30); vale(Math.abs(P.eco[0].r[da(P, 4)] - r - 30 * PUEBLO.da) < 1.5, `y da ${(P.eco[0].r[da(P, 4)] - r).toFixed(0)} de ${da(P, 4)} en medio minuto`); vale(P.vivo[ids[0]] && P.blanco[p] < 0, 'al que lo tomó no le tira');
}
{ // disputado, y con obreros no vale
  const P = nueva(), p = P.pueblos[4]; en(P, 4, 0, { fus: 2 }); en(P, 4, 1, { fus: 2 }, 12); for (let i = 0; i < P.tope; i++) { P.hp[i] *= P.tipo[i] === 0 ? 1e4 : 1; P.hpMax[i] *= P.tipo[i] === 0 ? 1e4 : 1; } corre(P, 20); vale(P.bando[p] === 2 && P.toma[p] === 0, 'con los dos bandos al lado no lo toma nadie'); const Q = nueva(); Q.crea(0, 'obr', Q.x[Q.pueblos[4]] - 10, Q.z[Q.pueblos[4]]); corre(Q, 15); vale(Q.bando[Q.pueblos[4]] === 2, 'un obrero solo no lo toma');
  const R = nueva(), i = R.crea(0, 'fus', -60, 0), ok = R.orden(0, { q: 'atacar', ids: [i], blanco: R.pueblos[4] }); corre(R, 30); vale(ok && R.bando[R.pueblos[4]] === 0, 'mandarlos a atacar uno vacío es ir a tomarlo');
}
{ // el ajeno: no se destruye
  const P = nueva(), p = P.pueblos[4]; en(P, 4, 1, { fus: 1 }, 12); corre(P, PUEBLO.toma + 1); const suyo = P.bando[p] === 1; for (const i of [...P.lista[1].subarray(0, P.cuantas[1])]) P.mata(i); const ids = en(P, 4, 0, { tan: 3, fus: 6 }, -70); P.orden(0, { q: 'atacar', ids, blanco: p }); let tira = 0; const V = []; P.eventos.length = 0;
  const t0 = P.t; while (P.bando[p] === 1 && P.t < t0 + 120) { P.paso(); for (const e of P.eventos) if (e.q === 'tiro' && e.de === p) tira++; else V.push(e); P.eventos.length = 0; } const hp = P.hp[p] / P.hpMax[p], cambia = V.filter((e) => e.q === 'pueblo'), muere = V.some((e) => e.q === 'muere' && e.id === p); vale(suyo && P.vivo[p] && !muere && cambia.length === 1 && cambia[0].antes === 1 && Math.abs(hp - PUEBLO.queda) < 0.03 && tira > 3, `el ajeno se defiende (${tira} tiros) y al rendirse cambia de dueño con ${(hp * 100).toFixed(0)} % de su vida`);
  corre(P, 3); vale(ids.every((i) => !P.vivo[i] || P.blanco[i] !== p) && P.ord[ids[0]] === 0, 'y le dejan de tirar'); const a = P.hp[p]; P.golpeT[p] = P.t; corre(P, REPARAR.calma - 1); const b = P.hp[p]; corre(P, 21); vale(b <= a + 1 && Math.abs(P.hp[p] - b - 20 * PUEBLO.arregla) <= 1.5 * PUEBLO.arregla, 'cuando se calma, se va arreglando solo');
}
{ // curarse al lado de lo propio
  const P = nueva(), t = P.crea(0, 'tan', -214, 10), l = P.crea(0, 'tan', -150, 130); P.hp[t] = P.hp[l] = 100; corre(P, 20); const c = (P.hp[t] - 100) / P.hpMax[t]; vale(Math.abs(c - 20 * CURA.ritmo) < 0.05 && P.hp[l] === 100, `al lado del Centro la tropa se cura (${(c * 100).toFixed(0)} % en 20 s); lejos, no`); P.golpeT[t] = P.t; const h = P.hp[t]; corre(P, CURA.calma - 1); vale(P.hp[t] === h, 'si le acaban de pegar, espera');
}
{ // ganar por tenerlos a todos
  const P = nueva(); P.t = DOMINIO.desde - 60; P.n = Math.round(P.t * 20); for (let q = 0; q < 5; q++) en(P, q, 0, { fus: 1 }); corre(P, 30); const antes = P.eco[0].dom; corre(P, 40); const va = P.eco[0].dom; vale(antes === 0 && va > 0 && va <= 12, `los cinco: empieza a contar recién a los ${DOMINIO.desde / 60} minutos`);
  P.eventos.length = 0; const p = P.pueblos[2], i = [...P.lista[0].subarray(0, P.cuantas[0])].find((q) => Math.hypot(P.x[q] - P.x[p], P.z[q] - P.z[p]) < 30); P.mata(i); const e = pon(P, 1, P.x[p] + 30, P.z[p], 0, { tan: 4 }, 5); P.orden(1, { q: 'atacar', ids: e, blanco: p }); let n = 0; while (P.bando[p] === 0 && n++ < 1200) P.paso(); corre(P, 2); const corta = P.eventos.filter((v) => v.clase === 'dominio' && v.corta); vale(P.eco[0].dom === 0 && corta.length === 2 && corta[0].de === 0, 'le sacan uno y la cuenta vuelve a cero, avisada a los dos');
  for (const q of e) P.mata(q); en(P, 2, 0, { tan: 3 }); P.orden(0, { q: 'atacar', ids: [...P.lista[0].subarray(0, P.cuantas[0])].filter((q) => P.tipo[q] === T.tan), blanco: p }); P.eventos.length = 0; const av = []; let s = 0; while (!P.fin && s++ < 20 * (DOMINIO.aguante + 90)) { P.paso(); for (const v of P.eventos) if (v.clase === 'dominio' && v.bando === 1) av.push(v.falta); P.eventos.length = 0; }
  vale(P.fin?.gana === 0 && P.fin.por === 'pueblos' && av.map((f) => (DOMINIO.aguante - f) / DOMINIO.aguante).join() === '0,0.5,0.8,0.9', `los tiene ${DOMINIO.aguante / 60} minutos seguidos y gana; avisa cuando faltan ${av.map((f) => f / 60).join(', ')} minutos`);
}
resumen('pueblos');
