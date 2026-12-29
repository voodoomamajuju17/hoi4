/** Los obreros: que nadie se trabe ni con treinta en la base, que junten lo que dice la cuenta, y que sigan solos cuando se acaba, se rompe o se arruina lo que hacían. */
import { Partida, estepa, pon, vale, resumen } from './base.mjs';
import { campo } from './campo.mjs';
import { patio } from './patio.mjs';
import { F, T, JUNTA, REFUGIO, EDI, UNI, REPARAR, HERR } from '../src/nucleo/datos.js';
import { puestos } from '../src/nucleo/obreros.js';
const corre = (P, s, cada) => { for (let n = Math.round(s * 20); n > 0; n--) { P.paso(); cada?.(); } }, R0 = F.radio[T.centro], junto = (P, b = 0) => P.eco[b].juntado.c + P.eco[b].juntado.h + P.eco[b].juntado.l, seis = (P, b = 0) => [...P.lista[b].subarray(0, P.cuantas[b])].filter((i) => P.tipo[i] === T.obr);
/** Un Centro en el origen y campos a pedido: `[dx, dz, k, q, lug]`. `duro`: los fierros no se pisan. */
function granja(campos, { duro = false, obreros = 6, junta = 0 } = {}) {
  const M = campo({ nombre: 'granja', arma: (pon) => { if (duro) for (const [x, z, k] of campos) if (k !== 'c') pon(x - 5, z - 5, x + 5, z + 5); } }); M.bases = [{ x: 0, z: 0 }, { x: 280, z: 280 }]; M.campos = campos.map(([x, z, k = 'h', q = 1e6, lug = 6]) => ({ x, z, k, q, lug, r: 9, clase: k === 'c' ? 'trigal' : 'fierros', sitio: 'casa0' }));
  const P = new Partida({ mapa: M, semilla: 3, modo: 'base' }); P.crea(0, 'centro', 0, 0); P.crea(1, 'centro', 279, 279); P.arrancada = true; const ids = []; for (let i = 0; i < obreros; i++) ids.push(P.crea(0, 'obr', 13, (i - 2.5) * 2)); if (junta >= 0) P.orden(0, { q: 'juntar', ids, campo: junta }); return { P, ids };
}
/** Lo que tendría que entrar por minuto: el viaje de ida y vuelta de pared a puesto, más cargar. */
const cuenta = (d, n, mas = 1) => (60 * n * JUNTA.carga * mas) / ((2 * (d - 5 - 1.9)) / UNI.obr.v + JUNTA.carga / JUNTA.ritmo);
/** Mira que cada uno descargue seguido: el rato más largo entre dos descargas de un mismo obrero. */
function vigila(P, ids) { const u = new Map(ids.map((i) => [i, P.t])); let peor = 0; return { mira() { for (const e of P.eventos) if (e.q === 'descarga' && u.has(e.id)) { peor = Math.max(peor, P.t - u.get(e.id)); u.set(e.id, P.t); } P.eventos.length = 0; }, peor: () => Math.max(peor, ...[...u].map(([i, t]) => (P.vivo[i] ? P.t - t : 0))) }; }

for (const duro of [false, true]) { // lo que más se mira: seis a 30 m, diez minutos, con tropa parada en el medio
  const { P, ids } = granja([[R0 + 30, 0]], { duro }), tropa = [...pon(P, 0, 25, 0, 1.57, { fus: 10, at: 4 }, 7), ...[-6, 0, 6].map((z) => P.crea(0, 'tan', 24, z, 0))], x = P.x.slice(), z = P.z.slice(), v = vigila(P, ids), espera = cuenta(30, 6); corre(P, 60, v.mira); const a = junto(P); corre(P, 540, v.mira);
  const real = (junto(P) - a) / 9, corridos = tropa.filter((i) => Math.hypot(P.x[i] - x[i], P.z[i] - z[i]) > 1).length;
  vale(Math.abs(real / espera - 1) < 0.1 && v.peor() < 40, `seis a 30 m del Centro diez minutos, con 17 parados en el medio${duro ? ' y el campo cerrado al paso' : ''}: ${real.toFixed(0)} por minuto (la cuenta da ${espera.toFixed(0)}), nunca más de ${v.peor().toFixed(0)} s sin descargar`); vale(corridos === 0, `y a la tropa no la mueven (${corridos} corridos)`);
}
{ // edificios puestos en el camino a mitad de la cosecha
  const { P, ids } = granja([[R0 + 30, 0]], { duro: true }), v = vigila(P, ids); corre(P, 60, v.mira); const e = [P.crea(0, 'cuartel', 24, 0), P.crea(0, 'vivienda', 24, 12), P.crea(0, 'vivienda', 24, -12)]; const a = junto(P); corre(P, 180, v.mira); const real = (junto(P) - a) / 3, largo = cuenta(36, 6);
  vale(e.every((i) => i >= 0) && real > largo * 0.85 && v.peor() < 45, `tres edificios en el camino a mitad de la cosecha: siguen, ${real.toFixed(0)} por minuto, nunca más de ${v.peor().toFixed(0)} s sin descargar`);
  P.eco[0].r.h = 5000; const L = []; for (const [t, x, z] of [['huerta', 24, 27], ['deposito', 24, -28], ['nido', 12, 27]]) L.push(P.orden(0, { q: 'construir', ids: [ids[0]], tipo: t, x, z, cola: true }) || P.no); corre(P, 150, v.mira);
  vale(L.every((q) => q === true) && P.edis[0].every((q) => P.obra[q] === 1), `y uno solo levanta tres más en cola, con los otros trabajando (${L.join(', ')})`);
}
{ // el Depósito: acorta el viaje, y cuando lo voltean vuelven a llevarlo al Centro
  const { P, ids } = granja([[R0 + 45, 0], [0, R0 + 30]], {}), v = vigila(P, ids), d = P.crea(0, 'deposito', R0 + 30, 0); corre(P, 60, v.mira); let a = junto(P); corre(P, 120, v.mira); const con = (junto(P) - a) / 2, en = P.campos[0].baja[0] === d; P.mata(d); corre(P, 30, v.mira); a = junto(P); corre(P, 180, v.mira); const sin = (junto(P) - a) / 3;
  vale(en && con > sin * 1.15 && Math.abs(sin / cuenta(45, 6) - 1) < 0.1 && v.peor() < 60, `con Depósito al lado ${con.toFixed(0)} por minuto; lo voltean y siguen al Centro: ${sin.toFixed(0)}`);
}
{ // lo voltean y ese campo queda a trasmano: se van a otro igual; y si no hay, avisan
  const { P, ids } = granja([[150, 0], [0, R0 + 30, 'h', 1e6, 4]], { junta: -1 }), d = P.crea(0, 'deposito', 135, 0); P.orden(0, { q: 'juntar', ids, campo: 0 }); corre(P, 60); P.eventos.length = 0; const antes = P.campos[0].g; P.mata(d); corre(P, 60); const a = P.campos[1].g, solos = ids.filter((i) => P.oficio[i] === 0).length;
  vale(antes === 6 && P.campos[0].baja[0] === -1 && a === 4 && solos === 2 && P.eventos.some((e) => e.clase === 'sintrabajo') && ids.every((i) => P.oficio[i] || P.carga[i] === 0), `sin dónde descargar: ${a} se van al otro campo, los ${solos} que no entran dejan lo que traían y avisan`);
}
{ // se agota
  const { P, ids } = granja([[R0 + 30, 0, 'h', 130], [0, R0 + 30, 'h', 150], [0, -R0 - 25, 'c']], {}); corre(P, 90); const n = P.eventos.filter((e) => e.clase === 'agotado').length, otro = P.campos[1].g; corre(P, 90); const s = junto(P); vale(P.campos[0].q === 0 && n === 1 && otro === 6 && Math.abs(s - 280) < 0.5 && ids.every((i) => P.oficio[i] === 0 && P.carga[i] === 0) && P.eventos.some((e) => e.clase === 'sintrabajo'), `se agota un campo, siguen en el otro, y cuando se acaba quedan sin trabajo y avisan: juntaron ${s.toFixed(0)} de 280`);
}
{ // huyen y vuelven
  const { P, ids } = granja([[R0 + 30, 0]], {}), v = vigila(P, ids); corre(P, 60, v.mira); const x0 = P.crea(1, 'exp', R0 + 46, -40); P.cd[x0] = 1e3; P.orden(1, { q: 'mover', ids: [x0], x: R0 + 46, z: 40 }); let corren = 0; corre(P, 15, () => { corren = Math.max(corren, ids.filter((i) => P.susto[i] > P.t).length); }); vale(corren === 0, 'un explorador que pasa sin tirar no espanta a nadie'); P.cd[x0] = 0; P.orden(1, { q: 'mover', ids: [x0], x: R0 + 40, z: 0 }); corre(P, 8, () => { corren = Math.max(corren, ids.filter((i) => P.susto[i] > P.t || P.oficio[i] === 3).length); }); vale(corren > 0 && corren < 6, `si tira, corre el que recibió el tiro (${corren} de 6) y los demás siguen`); P.mata(x0); corre(P, 25); for (const i of ids) P.hp[i] = P.hpMax[i];
  // aparecen cuando hay cuatro en el campo: si no, según el ritmo de la cosecha los agarraba a casi todos en el camino, y lo que se mira es que se metan los que estaban ahí
  for (let k = 0; k < 40 && ids.filter((i) => Math.hypot(P.x[i], P.z[i]) > R0 + 20).length < 4; k++) corre(P, 0.5);
  const G = pon(P, 1, R0 + 48, 0, 0, { fus: 6 }, 3), e = G[0]; for (const i of G) P.cd[i] = 1e3; P.orden(1, { q: 'guardia', ids: G }); corre(P, 12); const adentro = ids.filter((i) => P.oficio[i] === 3).length, gente = P.gente[P.edis[0][0]], hp = P.hp[e], pared = ids.filter((i) => P.oficio[i] === 1 && Math.hypot(P.x[i], P.z[i]) < R0 + 10 && !P.fuerza(1, P.x[i], P.z[i], REFUGIO.susto)).length; for (const i of G) P.mata(i); corre(P, REFUGIO.calma + 12); const vuelven = ids.filter((i) => P.vivo[i] && P.oficio[i] === 1).length; const a = junto(P); corre(P, 120); const real = (junto(P) - a) / 2;
  vale(adentro >= 3 && gente === adentro && adentro + pared === 6 && hp > 0, `aparecen seis fusileros: los ${adentro} que estaban en el campo se meten en el Centro, y los ${pared} que iban para allá esperan contra la pared`); vale(vuelven === 6 && P.gente[P.edis[0][0]] === 0 && Math.abs(real / cuenta(30, 6) - 1) < 0.12, `se va y vuelven solos a lo suyo (${real.toFixed(0)} por minuto)`);
  const f = pon(P, 0, R0 + 28, 0, 1.57, { tan: 2 }, 6), g = pon(P, 1, R0 + 56, 0, 0, { fus: 6 }, 3); for (const i of g) P.hp[i] = P.hpMax[i] = 1e5; P.orden(1, { q: 'guardia', ids: g }); P.orden(0, { q: 'guardia', ids: f }); corre(P, 10); vale(ids.every((i) => P.oficio[i] === 1), 'con dos tanques propios al lado, por seis fusileros nadie corre');
}
{ // el Depósito también es refugio, y tira
  const { P, ids } = granja([[R0 + 45, 0]], {}), d = P.crea(0, 'deposito', R0 + 30, 0); corre(P, 40); const G = pon(P, 1, R0 + 68, 0, 0, { fus: 6 }, 3); for (const i of G) { P.cd[i] = 1e3; P.hp[i] = P.hpMax[i] = 1e5; } P.orden(1, { q: 'guardia', ids: G }); let tira = 0; P.eventos.length = 0; corre(P, 12, () => { for (const v of P.eventos) if (v.q === 'tiro' && v.de === d) tira++; P.eventos.length = 0; }); const en = P.gente[d], otros = ids.filter((i) => P.oficio[i] !== 3 && P.fuerza(1, P.x[i], P.z[i], REFUGIO.susto)).length; vale(en === REFUGIO.depo && !otros && tira > 5, `con el Depósito al lado, ${en} se meten ahí y ninguno queda a mano del enemigo; y tira`); P.mata(d); corre(P, 1); vale(ids.every((i) => P.vivo[i] && !(P.oficio[i] === 3 && P.tarea[i] === d)), 'si lo voltean, salen vivos');
}
{ // a un edificio que tira también le tienen miedo: ese campo no sirve hasta que caiga
  const { P, ids } = granja([[R0 + 45, 0], [0, R0 + 30]], {}); P.crea(0, 'deposito', R0 + 30, 0); corre(P, 40); const c = P.crea(1, 'pueblo', R0 + 76, 0); corre(P, 60); const v = ids.filter((i) => P.vivo[i]); vale(v.length >= 5 && v.every((i) => P.campoDe_[i] === 1) && P.campos[0].mal[0] === 1, `un pueblo ajeno con el campo a tiro: se van al otro (vivos, ${v.length} de 6)`); P.mata(c); corre(P, 2); vale(P.campos[0].mal[0] === 0, 'cuando cae, ese campo vuelve a servir');
}
{ // la campana, y las órdenes de una persona cerca del enemigo
  const { P, ids } = granja([[R0 + 30, 0]], {}); corre(P, 30); const si = P.orden(0, { q: 'campana', si: true }); corre(P, 15); const a = ids.filter((i) => P.oficio[i] === 3).length; P.orden(0, { q: 'campana', si: false }); corre(P, 10); const b = ids.filter((i) => P.oficio[i] === 1).length; vale(si && a === 6 && b === 6, `la campana los mete a los ${a} y al soltarla vuelven ${b}`);
  const e = P.crea(1, 'fus', 100, 0); P.orden(1, { q: 'guardia', ids: [e] }); P.cd[e] = 99; P.orden(0, { q: 'mover', ids: [ids[0]], x: 84, z: 0 }); corre(P, 18); vale(Math.hypot(P.x[ids[0]] - 84, P.z[ids[0]]) < 2 || !P.vivo[ids[0]], 'si se lo manda una persona, va aunque haya un enemigo'); 
}
{ // lo que hacen al terminar
  const { P, ids } = granja([[R0 + 30, 0], [0, R0 + 40, 'c', 1e6, 4]], {}), c = (tipo, i, x, z) => P.orden(0, { q: 'construir', ids: [i], tipo, x, z }); P.eco[0].r.h = 5000; corre(P, 5); const L = [c('vivienda', ids[0], -20, 0), c('huerta', ids[1], -21, 18), c('deposito', ids[2], 0, R0 + 24)]; corre(P, 45); const H = P.campos.findIndex((q) => q.huerta >= 0);
  vale(L.every(Boolean) && P.campoDe_[ids[0]] === 0 && H > 0 && P.campoDe_[ids[1]] === H && P.campoDe_[ids[2]] === 1, 'el de la Vivienda vuelve a lo de antes, el de la Huerta queda trabajándola y el del Depósito, en el campo de al lado');
  const h0 = P.eco[0].juntado.c; corre(P, 60); vale(P.eco[0].juntado.c > h0 + 8 && P.campos[H].q < JUNTA.siembra && P.campos[H].max === JUNTA.siembra, 'la Huerta da comida y se va gastando'); P.mata(P.campos[H].huerta); corre(P, 3); vale(P.campos[H].q === 0 && P.campos[H].huerta === -1 && P.campoDe_[ids[1]] === 1, 'cae la Huerta: su campo queda en cero y el obrero busca otro de comida');
}
{ // la Huerta: se gasta, se resiembra sola, y sin chatarra rinde el rastrojo y avisa
  const { P, ids } = granja([[0, -R0 - 25, 'l', 5]], { obreros: JUNTA.huerta, junta: -1 }), S = P.eco[0], h = P.crea(0, 'huerta', 0, R0 + 7.5), j = P.campos.findIndex((c) => c.huerta === h), c = P.campos[j]; P.orden(0, { q: 'juntar', ids, campo: j }); S.r.h = JUNTA.resiembra + 10; let t = 0; const E = []; const pasa = (s) => corre(P, s, () => { for (const e of P.eventos) if (e.q === 'siembra' || e.clase === 'resembrar') E.push([e.q === 'siembra' ? 'siembra' : 'avisa', P.t]); P.eventos.length = 0; });
  while (!E.length && P.t < 400) pasa(1); t = P.t; const a = S.juntado.c, quedo = S.r.h; vale(E[0][0] === 'siembra' && Math.abs(quedo - 10) < 1e-6 && c.q > JUNTA.siembra - 5 && S.siembras === 1, `una siembra da ${JUNTA.siembra} y dura ${(t / 60).toFixed(1)} minutos con ${JUNTA.huerta} obreros; se resiembra sola por ${JUNTA.resiembra} de chatarra`);
  while (E.length < 2 && P.t < 900) pasa(1); vale(E[1][0] === 'avisa' && c.seca === 1 && ids.every((i) => P.oficio[i] === 1) && Math.abs(S.juntado.c + ids.reduce((s, i) => s + P.carga[i], 0) - 2 * JUNTA.siembra) < 3, 'sin chatarra avisa, y los obreros no se van'); pasa(60); const b = S.juntado.c; pasa(300); const seca = (S.juntado.c - b) / 5, normal = a / (t / 60); vale(Math.abs(seca / normal / JUNTA.rastrojo - 1) < 0.25 && E.length === 2, `el rastrojo da ${seca.toFixed(0)} por minuto contra ${normal.toFixed(0)}: poco, pero no es nada`);
  const paga = P.orden(0, { q: 'trueque', de: 'c', a: 'h' }); pasa(2); vale(paga && c.seca === 0 && E.at(-1)[0] === 'siembra' && S.r.h < 11, 'con un trueque de comida alcanza para la próxima siembra, y se siembra sola');
}
{ // levantar entre varios y reparar
  const tarda = (n) => { const { P, ids } = granja([[R0 + 30, 0]], {}); P.eco[0].r.h = 1000; P.orden(0, { q: 'construir', ids: ids.slice(0, n), tipo: 'cuartel', x: 24, z: 12 }); const e = P.edis[0][1]; while (!P.obra[e]) P.paso(); const t = P.t; while (P.obra[e] < 1 && P.t < 120) P.paso(); return P.t - t; }, a = tarda(1), b = tarda(3), t = EDI.cuartel.t;
  vale(Math.abs(a - t) < 1 && b < (t / 2) * 1.25 && b > t / 2 - 1, `un Cuartel lleva ${a.toFixed(0)} s con uno y ${b.toFixed(0)} con tres (en la tabla, ${t}, y cada obrero más suma la mitad)`);
  const { P, ids } = granja([[R0 + 30, 0]], {}), e = P.crea(0, 'cuartel', 24, 12); P.hp[e] = P.hpMax[e] * 0.5; P.golpeT[e] = P.t; P.eco[0].r.h = 500; P.orden(0, { q: 'ayudar', ids: [ids[0]], blanco: e }); corre(P, REPARAR.calma - 1); const nada = P.hp[e] === P.hpMax[e] * 0.5, h = P.eco[0]; let gasto = h.r.h; const j0 = h.juntado.h; corre(P, 65); gasto = gasto + h.juntado.h - j0 - h.r.h - 0; const debe = F.precio[T.cuartel] * REPARAR.cuesta * 0.5;
  vale(nada && P.hp[e] === P.hpMax[e] && gasto > debe * 0.95 && gasto < debe * 1.05 && P.oficio[ids[0]] === 1, `reparar media vida: espera a que dejen de pegarle, gasta ${gasto.toFixed(1)} de chatarra (${debe.toFixed(1)}) y vuelve a lo suyo`);
}
{ // la herramienta y la etapa
  const { P } = granja([[R0 + 30, 0]], {}); P.eco[0].mej.herr = 2; P.eco[0].et = 3; const mas = 1 + 2 * HERR + 2 * JUNTA.etapa; corre(P, 60); const a = junto(P); corre(P, 240); const real = (junto(P) - a) / 4, debe = cuenta(30, 6, mas); vale(Math.abs(real / debe - 1) < 0.1, `con dos niveles de herramientas y en la tercera etapa, ${real.toFixed(0)} por minuto (la cuenta da ${debe.toFixed(0)})`);
}
{ // una partida que arranca sola
  const P = new Partida({ mapa: patio({ duro: true }), semilla: 1, modo: 'base' }).arranca(); const v = [0, 1].map((b) => vigila(P, seis(P, b))); corre(P, 300, () => { const E = P.eventos.slice(); v[0].mira(); P.eventos.push(...E); v[1].mira(); }); const j = [0, 1].map((b) => junto(P, b)); vale(Math.abs(j[0] / j[1] - 1) < 0.04 && v.every((q) => q.peor() < 45), `en el patio, cinco minutos sin tocar nada: juntan ${j.map((q) => q.toFixed(0)).join(' y ')}`);
}
{ // el mapa de verdad, con treinta por base y todos los lugares de casa ocupados: las filas fluyen
  const arma = (con) => {
    const P = new Partida({ mapa: estepa(1), semilla: 1, modo: 'base' }).arranca({ obreros: 0 }); for (const c of P.campos) c.q = c.max = 1e6; for (const b of [0, 1]) Object.assign(P.eco[b].r, { h: 1e6 });
    for (const b of [0, 1]) { const B = P.mapa.bases[b], s = Math.sign(B.x), casa = P.campos.map((c, j) => j).filter((j) => P.campos[j].sitio === `casa${b}`), H = [[16.5, 0], [0, 16.5]].map(([x, z]) => P.crea(b, 'huerta', B.x + s * x, z)); if (con) for (const [x, z] of [[-6, 49], [-4, -48]]) P.crea(b, 'deposito', B.x + s * x, z); for (const j of [...casa, ...H.map((h) => P.campos.findIndex((c) => c.huerta === h))]) for (let k = 0; k < P.campos[j].lug; k++) P.orden(b, { q: 'juntar', ids: [P.crea(b, 'obr', B.x - s * 14, (k - 5) * 2)], campo: j }); }
    corre(P, 60); P.eventos.length = 0; const n = [0, 1].map((b) => seis(P, b).length), v = vigila(P, [...seis(P, 0), ...seis(P, 1)]), j0 = [0, 1].map((b) => ({ ...P.eco[b].juntado })); let junto2 = 0, mira = 0; corre(P, 240, () => { v.mira(); if (P.n % 10) return; const L = [...seis(P, 0), ...seis(P, 1)]; for (const i of L) { mira++; if (L.some((k) => k !== i && (P.x[i] - P.x[k]) ** 2 + (P.z[i] - P.z[k]) ** 2 < 0.36)) junto2++; } });
    const toca = [0, 1].map((b) => P.campos.reduce((s, c) => { if (c.baja[b] < 0 || !c.g || (c.huerta >= 0 && c.de !== b)) return s; const L = puestos(P, c, b); for (let k = 0; k < c.lug; k++) s += (60 * JUNTA.carga) / (JUNTA.carga / (JUNTA.ritmo * c.rinde) + (2 * Math.max(0, P.alBorde(c.baja[b], L[2 * k], L[2 * k + 1]) - 1.9)) / UNI.obr.v); return s; }, 0)), real = [0, 1].map((b) => (junto(P, b) - j0[b].c - j0[b].h - j0[b].l + 0) / 4), k = (x) => (P.eco[0].juntado[x] - j0[0][x]) / 4; return { n, toca, real, peor: v.peor(), encima: junto2 / mira, k };
  }, a = arma(false), b = arma(true), lit = (r) => r.real[0] - r.k('l');
  for (const [r, q] of [[a, ''], [b, ', y un Depósito pegado a cada campo']]) vale(r.n[0] === 30 && r.n[1] === 30 && [0, 1].every((x) => Math.abs(r.real[x] / r.toca[x] - 1) < 0.08) && r.peor < 45 && r.encima < 0.04, `${r.n[0]} por base${q}: juntan ${r.real.map((v) => v.toFixed(0)).join(' y ')} por minuto (la cuenta da ${r.toca[0].toFixed(0)}), nunca más de ${r.peor.toFixed(0)} s sin descargar, encimados el ${(r.encima * 100).toFixed(1)} % del tiempo`);
  vale(b.k('h') / a.k('h') >= 1.25, `el Depósito pegado a los fierros: juntan ${((b.k('h') / a.k('h') - 1) * 100).toFixed(0)} % más`);
}
{ // una nave no para la cosecha: a la gente casi no le hace nada, así que corre sólo el que recibió el tiro. Tres, sí
  const da = (n) => { const { P } = granja([[R0 + 30, 0]], {}); corre(P, 60); for (let k = 0; k < n; k++) { const i = P.crea(1, 'nav', R0 + 44, k * 8 - 8); P.cd[i] = 1e3; P.orden(1, { q: 'guardia', ids: [i] }); } corre(P, 20); const a = junto(P); corre(P, 60); return junto(P) - a; }, nada = da(0), una = da(1), tres = da(3); vale(una > 0.85 * nada && tres < 0.3 * nada, `con una nave arriba el campo da ${una.toFixed(0)} por minuto; sin ninguna, ${nada.toFixed(0)}; con tres, ${tres.toFixed(0)}`);
}
resumen('obreros');
