/** Que cada orden haga lo que dice, y enseguida. */
import { Partida, estepa, pon, cuantos, andando, vale, resumen } from './base.mjs';
import { llano, muro } from './campo.mjs';
import { F } from '../src/nucleo/datos.js';
const corre = (P, s) => { for (let n = 0; n < s * 20; n++) P.paso(); }, dist = (P, i, x, z) => Math.hypot(P.x[i] - x, P.z[i] - z);
const nueva = (mapa = llano(), semilla = 1) => new Partida({ mapa, semilla });
{ // respuesta: a los dos pasos de la orden (0,1 s) ya se movieron; al cuarto de segundo se nota
  const P = nueva(), ids = pon(P, 0, 0, 0, 0); corre(P, 1); P.orden(0, { q: 'mover', ids, x: 100, z: 60 }); const x = P.x.slice(), z = P.z.slice(), g = P.giro.slice(); P.paso(); P.paso();
  vale(ids.every((i) => Math.hypot(P.x[i] - x[i], P.z[i] - z[i]) > 0.001 || Math.abs(P.giro[i] - g[i]) > 0.02), 'a los 0,1 s de la orden ya se mueven o giran todos'); corre(P, 0.5);
  const lentos = ids.filter((i) => P.tipo[i] < 2 && Math.abs(P.vel[i]) < 2).length; vale(lentos <= 2, `a los 0,6 s la infantería ya va a paso firme (${lentos} de 26 todavía no)`);
}
{ const P = nueva(), i = P.crea(0, 'fus', 0, 0); P.orden(0, { q: 'mover', ids: [i], x: 20, z: 10 }); corre(P, 8); vale(dist(P, i, 20, 10) < 0.6, `una sola unidad va al punto exacto (a ${dist(P, i, 20, 10).toFixed(2)} m)`); }
{ const P = nueva(), i = P.crea(0, 'tan', 0, 0, 0); P.orden(0, { q: 'mover', ids: [i], x: 0, z: -30 }); let lado = 0; for (let n = 0; n < 160; n++) { P.paso(); const dx = P.x[i] - P.px[i], dz = P.z[i] - P.pz[i]; lado = Math.max(lado, Math.abs(dx * P.cos[i] - dz * P.sen[i])); } vale(lado < 0.02 && dist(P, i, 0, -30) < 1.5, `el tanque gira y va, nunca de costado (${(lado * 20).toFixed(2)} m/s)`); }
{ const P = nueva(), i = P.crea(0, 'exp', 0, 0, 0); for (const [x, z] of [[20, 0], [20, 20], [0, 20]]) P.orden(0, { q: 'mover', ids: [i], x, z, cola: true }); const r = P.ruta(i).length; const pasa = [false, false]; for (let n = 0; n < 400; n++) { P.paso(); if (dist(P, i, 20, 0) < 3) pasa[0] = true; if (dist(P, i, 20, 20) < 3) pasa[1] = true; } vale(r === 3 && pasa[0] && pasa[1] && dist(P, i, 0, 20) < 1.6, 'la cola se cumple punto por punto y la ruta la muestra entera'); }
{ // imposible: afuera de lo alcanzable
  const P = nueva(muro(0)), ids = pon(P, 0, -60, 0, 1.57); P.orden(0, { q: 'mover', ids, x: 80, z: 0 }); const aviso = P.eventos.some((e) => e.clase === 'nohaypaso'); while (P.t < 60 && andando(P, ids)) P.paso(); const t = P.t; corre(P, 5); let m = 0; for (let n = 0; n < 100; n++) { P.paso(); for (const i of ids) m = Math.max(m, Math.abs(P.vel[i])); }
  vale(aviso && t < 40 && m < 0.1 && ids.every((i) => P.x[i] < -3 && P.x[i] > -45), `destino imposible: avisa, van a lo más cerca (${t.toFixed(0)} s) y se quedan quietos`);
}
{ // mover: la infantería no se para a tirar; el tanque tira sin frenar
  const P = nueva(), f = pon(P, 0, 0, 0, 1.57, { fus: 6 }, 4), t = P.crea(0, 'tan', 0, 12, 1.57), e = pon(P, 1, 45, 25, -1.57, { exp: 2 }, 4); for (const i of e) { P.hp[i] = P.hpMax[i] = 1e5; P.cd[i] = 99; } P.orden(1, { q: 'guardia', ids: e }); P.orden(0, { q: 'mover', ids: [...f, t], x: 100, z: 5 }); let pie = 0, tan = 0;
  while (P.t < 40 && andando(P, [...f, t])) { P.paso(); for (const v of P.eventos) if (v.q === 'tiro' && P.bando[v.de] === 0) v.de === t ? tan++ : pie++; P.eventos.length = 0; } vale(pie === 0 && tan >= 4 && P.t < 28, `mover: la infantería no se distrae (${pie} tiros) y el tanque tira andando (${tan}); llegan en ${P.t.toFixed(0)} s`);
}
{ // atacar: persigue a uno y no a otro
  const P = nueva(), ids = pon(P, 0, 0, 0, 1.57, { tan: 4 }), a = P.crea(1, 'tan', 60, 20), b = P.crea(1, 'tan', 50, -10); P.orden(1, { q: 'guardia', ids: [a, b] }); P.orden(0, { q: 'atacar', ids, blanco: a }); let otro = false; while (P.t < 40 && P.vivo[a]) { P.paso(); for (const e of P.eventos) if (e.q === 'tiro' && P.bando[e.de] === 0 && e.a === b) otro = true; P.eventos.length = 0; } vale(!P.vivo[a] && !otro, `atacar: van por el que se les marcó (${P.t.toFixed(0)} s)`);
}
{ const P = nueva(), ids = pon(P, 0, 0, 0, 1.57, { tan: 6, fus: 6 }), e = pon(P, 1, 90, 0, -1.57, { fus: 4 }, 5); P.orden(0, { q: 'avanzar', ids, x: 140, z: 0 }); while (P.t < 80 && andando(P, ids)) P.paso(); vale(e.every((i) => !P.vivo[i]) && cuantos(P, ids, 140, 0, 25) >= 10, `avanzar: limpian lo que se cruza y siguen hasta el final (${cuantos(P, ids, 140, 0, 25)} de 12)`); }
{ // quieto: se defiende y vuelve a su lugar
  const P = nueva(), ids = pon(P, 0, 0, 0, 1.57, { tan: 3, fus: 6 }, 8), e = P.crea(1, 'exp', 44, 0), x = P.x.slice(), z = P.z.slice(); while (P.t < 30 && P.vivo[e]) P.paso(); corre(P, 12); const lejos = Math.max(...ids.filter((i) => P.vivo[i]).map((i) => Math.hypot(P.x[i] - x[i], P.z[i] - z[i]))); vale(!P.vivo[e] && lejos < 3, `quietos, se defienden solos y vuelven a su lugar (a ${lejos.toFixed(1)} m)`);
}
{ const P = nueva(), ids = pon(P, 0, 0, 0, 0, { fus: 20 }, 4), ancho = () => { let m = 0; for (const i of ids) m = Math.max(m, dist(P, i, 0, 0)); return m; }; corre(P, 1); const a = ancho(); P.orden(0, { q: 'dispersar', ids }); corre(P, 3); vale(ancho() > a + 3, `dispersar: se abren de ${a.toFixed(0)} a ${ancho().toFixed(0)} m`); }
{ const P = nueva(), t = P.crea(0, 'tan', 0, 0, 1.57), f = pon(P, 1, 30, 0, -1.57, { at: 3 }, 2); P.orden(1, { q: 'guardia', ids: f }); for (const i of f) { P.cd[i] = 30; P.hp[i] = P.hpMax[i] = 9000; } P.orden(0, { q: 'mover', ids: [t], x: 60, z: 0 }); corre(P, 11); const n = f.filter((i) => !P.vivo[i]).length; vale(n >= 1 && P.x[t] > 50, `el tanque pasa por encima de la infantería enemiga (${n} de 3) y no se frena`); }
{ // tiros de más: nadie sigue tirando a uno que ya tiene encima lo que lo mata
  const P = nueva(), ids = pon(P, 0, 0, 0, 1.57, { tan: 20 }, 14), e = pon(P, 1, 40, 0, -1.57, { fus: 8 }, 10); P.orden(1, { q: 'guardia', ids: e }); const justo = 8 * Math.ceil(F.hp[0] / (F.dmg[3] * F.contra[3][0])); let tiros = 0; while (P.t < 40 && !P.fin) { P.paso(); for (const v of P.eventos) if (v.q === 'tiro' && P.bando[v.de] === 0) tiros++; P.eventos.length = 0; } vale(P.fin && tiros <= justo * 1.35, `veinte tanques contra ocho fusileros: ${tiros} tiros (${justo} es lo justo)`);
}
{ // los parados dejan pasar y vuelven
  const P = nueva(), q = pon(P, 0, 0, 0, 0, { fus: 40 }, 8), t = P.crea(0, 'tan', -40, 0, 1.57); corre(P, 1); const x = P.x.slice(), z = P.z.slice(); P.orden(0, { q: 'mover', ids: [t], x: 40, z: 0 }); let n = 0; while (P.t < 40 && P.ord[t]) { P.paso(); n++; } corre(P, 6); const fuera = q.filter((i) => Math.hypot(P.x[i] - x[i], P.z[i] - z[i]) > 3).length; vale(P.x[t] > 38 && n < 20 * 20 && fuera <= 4, `un tanque atraviesa a 40 parados en ${(n / 20).toFixed(1)} s y vuelven a su lugar (${fuera} quedaron corridos)`);
}
{ // clics seguidos: treinta órdenes en tres segundos no atrasan a la última
  const P = nueva(estepa(1)), ids = pon(P, 0, -200, 0, 1.57); let t = 0; for (let k = 0; k < 30; k++) { P.orden(0, { q: 'mover', ids, x: -150 + k * 7, z: 220 - k * 9 }); P.paso(); P.paso(); t = Math.max(t, P.nav.cola.length); } P.orden(0, { q: 'mover', ids, x: -120, z: 60 }); let n = 0; while (!P.manda[ids[0]].campo.every((f) => f.listo) && n < 100) { P.paso(); n++; } while (P.t < 60 && andando(P, ids)) P.paso();
  vale(n <= 8 && cuantos(P, ids, -120, 60, 34) === 40, `treinta órdenes seguidas: el camino de la última está en ${n} pasos (cola de ${t}) y llegan ${cuantos(P, ids, -120, 60, 34)}`);
}
{ // parar frena y olvida, pero no deja a nadie de adorno: si le pegan al de al lado, va; el de guardia no se mueve
  const mide = (q) => { const P = nueva(), ids = pon(P, 0, 0, 0, 1.57, { tan: 4 }, 6), v = P.crea(0, 'exp', 40, 0, 1.57), e = P.crea(1, 'tan', 72, 0, -1.57); P.hp[v] = P.hpMax[v] = P.hp[e] = P.hpMax[e] = 1e5; P.orden(1, { q: 'guardia', ids: [e] }); P.orden(0, { q: 'mover', ids, x: 0, z: 200 }); corre(P, 1); P.orden(0, { q, ids }); const x0 = ids.map((i) => P.x[i]); corre(P, 14); return ids.filter((i, k) => P.x[i] - x0[k] > 12).length; }, a = mide('parar'), b = mide('guardia');
  vale(a === 4 && b === 0, `con parar van a ayudar al que atacan al lado (${a} de 4); de guardia se quedan (${b})`);
}
{ // encajado en un recodo de la Estepa: la geometría que dejaba a un tanque clavado para siempre
  const P = nueva(estepa(1)), x = 189.147, z = -103.658, i = P.crea(0, 'tan', x, z, 2.2498); let peor = 0; P.x[i] = P.px[i] = x; P.z[i] = P.pz[i] = z;
  for (const [a, b] of [[0, 0], [189, -60], [-200, 0]]) { P.x[i] = P.px[i] = x; P.z[i] = P.pz[i] = z; P.giro[i] = 2.2498; P.orden(0, { q: 'mover', ids: [i], x: a, z: b }); const t0 = P.t; while (P.t - t0 < 40 && dist(P, i, x, z) < 6) P.paso(); peor = Math.max(peor, P.t - t0); } vale(peor < 12, `un tanque encajado contra la pared sale solo (${peor.toFixed(0)} s)`);
}
{ const P = nueva(), a = P.crea(0, 'fus', 0, 0), b = P.crea(1, 'fus', 90, 0); P.paso(); P.mata(a, -1); P.mata(b, -1); P.paso(); vale(P.fin?.gana === -1, 'si caen los dos en el mismo paso, es empate'); }
{ // atacar una nave: los tanques no le hacen nada, así que van hasta ahí peleando con lo que se cruce en vez de quedarse abajo mirándola
  const P = nueva(), t = pon(P, 0, -40, 0, 1.57, { tan: 2 }, 5), a = pon(P, 0, -40, 14, 1.57, { at: 2 }, 3), nav = P.crea(1, 'nav', 20, 0, -1.57), e = pon(P, 1, 30, 8, -1.57, { exp: 2 }, 3); for (const i of [nav, ...e]) P.hp[i] = P.hpMax[i] = 1e5; P.orden(1, { q: 'guardia', ids: [nav, ...e] }); const ok = P.orden(0, { q: 'atacar', ids: [...t, ...a], blanco: nav }), van = t.every((i) => P.ord[i] === 3), at = a.every((i) => P.ord[i] === 2 && P.blanco[i] === nav); let tan = 0, alto = 0; P.eventos.length = 0;
  for (let n = 0; n < 400; n++) { P.paso(); for (const v of P.eventos) if (v.q === 'tiro') { if (t.includes(v.de)) tan++; if (a.includes(v.de) && v.a === nav) alto++; } P.eventos.length = 0; } vale(ok && van && at && tan > 6 && alto > 3, `atacar una nave: los antitanques le tiran (${alto}) y los tanques, que no pueden, pelean con lo de abajo (${tan} tiros)`);
}
{ // órdenes mal hechas: se contestan que no, sin romper nada
  const P = new Partida({ mapa: estepa(1), semilla: 1, modo: 'base' }).arranca(), i = P.crea(0, 'fus', 0, 0), c = P.edis[0][0], h = P.huella(); let r = []; for (const o of [{ q: '__proto__', ids: [i] }, { q: 'constructor', ids: [i] }, { q: 'toString' }, { q: 'reunion', edif: c, x: 3 }, { q: 'reunion', edif: c, x: 3, z: NaN }, { q: 'mover', ids: [i], x: 4 }]) r.push(P.orden(0, o)); vale(r.every((v) => v === false) && P.huella() === h, 'una orden con un nombre raro o sin una coordenada no hace nada');
  P.orden(0, { q: 'mover', ids: [i], x: 30, z: 0 }); P.orden(0, { q: 'mover', ids: [i], x: 30, z: 30, cola: true }); P.orden(0, { q: 'parar', ids: [i], cola: true }); vale(P.ord[i] === 0 && P.ruta(i).length === 0, 'parar para siempre, también con Mayúsculas: se olvida de lo que tenía en la cola');
}
resumen('ordenes');
