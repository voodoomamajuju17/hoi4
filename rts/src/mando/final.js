/**
 * El final de una partida con base: por qué terminó, cómo creció cada uno y las cuentas.
 * Tres dibujos chicos con el mismo tiempo abajo (obreros, tropa, lo juntado por minuto), uno por medida para no mezclar escalas, y abajo la tabla con los mismos dos.
 */
import { recurso, ESCUDO } from './iconos.js';
import { BANDO, ETAPAS, EDI, UNI, POR, RECURSO, PUEBLO, JUNTA, TIPOS, contadas, letras, num, mmss } from './fichas.js';
import { FACCIONES, El as elLargo } from '../facciones/index.js';
import { marcaDe } from '../vista/fx/bandos.js';
import { DT } from '../nucleo/partida.js';
import { suyo, noUsa } from './ley.js';

/** Desde qué segundo una partida dejada se puede seguir (repetir.js, `guardaCurso`: antes no llega a ser una partida). */
export const SEGUIBLE = 15;
const TINTA = [0, 1].map((b) => marcaDe(b));                              // el mismo verde y el mismo rojo que en el campo y en el radar: lo tuyo y lo del otro, juegues con quien juegues. Lo del otro va además cortado, para quien no los separa
const RES = ['c', 'h', 'l'], suma = (o, si = () => true) => Object.entries(o ?? {}).reduce((a, [k, n]) => a + (si(k) ? n : 0), 0), total = (j) => (typeof j === 'number' ? j : j ? j.c + j.h + j.l : 0);

/** Las tres series de un bando, sacadas de su historia. Lo juntado viene acumulado: por minuto es lo que subió en el último minuto. */
export function series(historia) {
  const H = historia ?? []; return { t: H.map((h) => h.t), obreros: H.map((h) => h.obreros), tropa: H.map((h) => h.tropa), juntado: H.map((h, i) => { let k = i; while (k > 0 && h.t - H[k].t < 60) k--; const dt = h.t - (k === i ? 0 : H[k].t); return dt > 0 ? Math.max(0, ((total(h.juntado) - (k === i ? 0 : total(H[k].juntado))) / dt) * 60) : 0; }) };
}
/** Cuándo llegó a cada etapa: [{ et, t }]. `hitos`: las marcas de la grabación, que tienen el paso exacto, y `b` de quién; sin ellas sale de la historia, que se anota cada tantos segundos y llega un poco tarde. */
export const pasos = (historia, hitos = null, b = 0) => { if (hitos) return hitos.filter((h) => h.q === 'etapa' && h.b === b).map((h) => ({ et: h.v, t: h.n * DT })); const v = []; let et = 1; for (const h of historia ?? []) while (et < h.et) v.push({ et: ++et, t: h.t }); return v; };
/** Un tope redondo para el eje, y en cuántas rayas se parte. */
export function tope(m) { if (m <= 4) return [4, 2]; const p = 10 ** Math.floor(Math.log10(m)); for (const k of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if (k * p >= m) return [k * p, k === 1.5 || k === 3 || k === 6 ? 3 : 2]; return [m, 2]; }

const W = 320, H = 150, IZQ = 40, DER = 38, ARR = 10, ABA = 20;
function dibuja(titulo, clave, S, fac, dura) {
  const [max, n] = tope(Math.max(...S.flatMap((s) => s[clave]), 1)), X = (t) => IZQ + (t / dura) * (W - IZQ - DER), Y = (v) => H - ABA - (v / max) * (H - ARR - ABA), cada = [1, 2, 5, 10, 15, 20, 30].find((m) => dura / 60 / m <= 5) ?? 60; let h = '';
  for (let k = 0; k <= n; k++) { const v = (max * k) / n; h += `<path class="raya" d="M${IZQ} ${Y(v).toFixed(1)}H${W - DER}"/><text x="${IZQ - 6}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${num(v)}</text>`; }
  for (let m = 0; m * 60 <= dura; m += cada) h += `<text x="${X(m * 60).toFixed(1)}" y="${H - 5}" text-anchor="middle">${m}${m ? '' : ' min'}</text>`;
  const fin = S.map((s) => ({ x: X(s.t.at(-1)), y: Y(s[clave].at(-1)), v: s[clave].at(-1) })), dy = fin[0].y - fin[1].y, corre = Math.abs(dy) < 12 ? (12 - Math.abs(dy)) / 2 : 0;   // los dos números del final no se pisan
  S.forEach((s, b) => { h += `<path class="linea${b ? ' suya' : ''}" stroke="${TINTA[b]}" d="${s.t.map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(s[clave][i]).toFixed(1)}`).join('')}"/>`; });
  fin.forEach((f, b) => { const s = (dy > 0 || (dy === 0 && b === 0) ? 1 : -1) * (b ? -1 : 1); h += `<circle cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" r="4" fill="${TINTA[b]}"/><text class="fin" x="${(f.x + 8).toFixed(1)}" y="${Math.min(H - ABA + 3, f.y + 4 + s * corre).toFixed(1)}">${num(f.v)}</text>`; });
  return `<figure data-s="${clave}"><figcaption>${titulo}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${titulo}: ${[0, 1].map((b) => `${BANDO[fac[b]].n} terminó con ${num(S[b][clave].at(-1))}`).join(', ')}">${h}<path class="cruz" d="M0 0" /></svg></figure>`;
}

/** Una frase con lo que pasó. `dejo`: la persona se fue antes. `cuando`: a qué hora terminó, que el reloj sigue un poco mientras se mira caer el Centro. */
export function porque(P, fac, dejo, cuando = P.t) {
  const t = mmss(cuando), El = elLargo(fac[1]), C = EDI.centro.n, f = P.fin; if (dejo || !f) return `Dejaste la batalla a los ${t}.${P.n * DT >= SEGUIBLE ? ' Quedó guardada: podés seguirla desde el inicio.' : ''}`;
  if (f.por === 'pueblos') return f.gana === 0 ? `Aguantaste los ${letras(P.pueblos.length)} pueblos hasta el final. ${t}.` : `${El} aguantó los ${letras(P.pueblos.length)} pueblos hasta el final. ${t}.`; if (f.por === 'rinde') return f.gana === 0 ? `${El} se rindió: no le quedaba cómo dar vuelta la partida. ${t}.` : `Te rendiste a los ${t}.`;
  return f.gana === 0 ? `${El} se quedó sin ningún ${C}. ${t}.` : f.gana === 1 ? `Te quedaste sin ningún ${C}. ${t}.` : `Cayeron los últimos dos ${POR.centro.pl} a la vez. ${t}.`;
}
/** Qué se le puede decir al que perdió, mirando dónde se separaron. */
export function consejo(P) {
  if (P.fin?.gana !== 1) return ''; const [a, b] = [0, 1].map((x) => P.eco[x]), m = (e, k) => { const h = e.historia.filter((q) => q.t <= P.t * 0.6); return h.length ? h.reduce((s, q) => s + (q[k] ?? 0), 0) / h.length : 0; }, oa = m(a, 'obreros'), ob = m(b, 'obreros'), ja = suma(a.juntado), jb = suma(b.juntado);
  const C = (P.conLey && FACCIONES[P.bandos[0].fac].propio?.consejo) || {}; if (ob > oa * 1.25) return C.obreros ?? `Tuvo más obreros desde temprano. Que el ${EDI.centro.n} no pare nunca de sacar.`;
  if (a.r.c < 150 && P.campos.some((c) => c.k === 'c' && c.sitio === 'casa0' && c.q <= 0) && P.edis[0].filter((i) => TIPOS[P.tipo[i]] === 'huerta').length < 3) return `Se te acabó el trigal y te quedaste sin comida. Antes de que se termine, andá levantando ${POR.huerta.pl}: entran ${JUNTA.huerta} obreros en cada una.`;
  if (m(b, 'pueblos') > m(a, 'pueblos') + 1.5) return `Tuvo más pueblos casi toda la partida, y dan solos. Se abren a los ${mmss(PUEBLO.abre)}: tené para entonces un ${POR.fus.n.toLowerCase()} al lado del que te queda cerca y dos para cada uno del medio, que el que llega primero se lo queda.`; const [mas, medio] = Object.keys(a.r).sort((x, y) => a.r[y] - a.r[x]); if (suma(a.r) > ja * 0.2 && a.r.h < a.r[mas] * 0.15 && a.r[medio] < a.r[mas] * 0.5) return `Te sobró ${RECURSO[mas]} y te faltó chatarra. En el ${POR.centro.n} se cambia una cosa por otra, y los pueblos abren más fierros.`; if (suma(a.r) > ja * 0.2) return C.tropa ?? `Te quedó mucho sin gastar. Con otro ${EDI.cuartel.n} o una ${EDI.fabrica.n} más, eso es tropa.`; if (jb > ja * 1.2) return `Juntó más que vos. Un ${EDI.deposito.n} pegado a cada campo les acorta el camino, y los pueblos dan solos.`;
  return suma(b.perdidas, (k) => k in UNI) < suma(a.perdidas, (k) => k in UNI) * 0.7 ? 'Juntaste parecido, pero perdiste más tropa. De a uno o de a dos, sólo a los pueblos vacíos; a pelear, todos juntos.' : 'Estuvo parejo. La próxima es tuya.';
}

export function arma(P, fac, dejo, hitos = null) {
  const S = [0, 1].map((b) => series(P.eco[b].historia)), hay = S.every((s) => s.t.length > 1), dura = hay ? Math.max(...S.map((s) => s.t.at(-1))) : 0, eco = P.eco, esU = (k) => k in UNI, esE = (k) => k in EDI;
  const fila = (t, f, clase = '') => `<tr class="${clase}"><th>${t}</th>${[0, 1].map((b) => `<td>${f(eco[b], b)}</td>`).join('')}</tr>`, cuales = (o, si) => { const v = Object.entries(o ?? {}).filter(([k, n]) => si(k) && n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3); return v.length ? `<small>${v.map(([k, n]) => `${n} ${contadas(k, n)}`).join(', ')}</small>` : ''; };
  const suyas = [0, 1].map((b) => (suyo(P, b).final?.(P, b) ?? []).map(([n, v]) => `${n} <b>${Number.isFinite(v) ? num(v) : v}</b>`).join(' · ')), propias = suyas.some(Boolean) ? fila('Lo suyo', (_, b) => suyas[b]) : '';   // lo que cada facción quiera contar de lo suyo, en un renglón
  return `<div class="leyenda">${[0, 1].map((b) => `<span><i class="${b ? 'suya' : ''}" style="background:${TINTA[b]}"></i>${BANDO[fac[b]].n}${b ? '' : ' (vos)'}</span>`).join('')}</div>
  <div class="graficos">${hay ? dibuja('Obreros', 'obreros', S, fac, dura) + dibuja('Tropa', 'tropa', S, fac, dura) + dibuja('Juntado por minuto', 'juntado', S, fac, dura) : '<p class="nota">Duró muy poco para dibujar cómo creció cada uno.</p>'}<div class="lee" hidden></div></div>
  <table><thead><tr><th></th>${[0, 1].map((b) => `<th>${ESCUDO[fac[b]]}${BANDO[fac[b]].n}</th>`).join('')}</tr></thead><tbody>
  ${fila('Etapas', (e, b) => { const v = pasos(e.historia, hitos, b); return v.length ? `<div class="etapas">${v.map((x) => `<span>${ETAPAS[x.et].n} <b>${mmss(x.t)}</b></span>`).join('')}</div>` : `Se quedó en ${ETAPAS[e.et].n}`; })}
  ${fila('Juntado', (e, b) => `<b>${num(suma(e.juntado))}</b>${suyo(P, b).caja ? `<small>${suyo(P, b).caja.n}</small>` : `<small class="res3">${RES.filter((k) => !noUsa(P, b, k)).map((k) => `<span>${recurso(k)}${num(e.juntado[k])}</span>`).join(' ')}</small>`}`)}
  ${fila('Hecho', (e) => `<b>${num(suma(e.hechas, esU))}</b> ${suma(e.hechas, esU) === 1 ? 'unidad' : 'unidades'} y <b>${suma(e.hechas, esE)}</b> ${suma(e.hechas, esE) === 1 ? 'edificio' : 'edificios'}${cuales(e.hechas, (k) => esU(k))}`)}
  ${fila('Perdido', (e) => `<b>${num(suma(e.perdidas, esU))}</b> ${suma(e.perdidas, esU) === 1 ? 'unidad' : 'unidades'} y <b>${suma(e.perdidas, esE)}</b> ${suma(e.perdidas, esE) === 1 ? 'edificio' : 'edificios'}${cuales(e.perdidas, (k) => esU(k))}`)}
  ${fila('Rompió', (e) => `Tropa y edificios por <b>${num(e.roto ?? 0)}</b>`)}${delMar(P, fila)}${propias && `\n  ${propias}`}</tbody></table>`;
}
const ARMADOS = Object.keys(UNI).filter((k) => UNI[k].mar && UNI[k].arma);
/** Donde hay mar, un renglón más: los pesqueros que sacó cada uno y los que le hundieron, y los barcos de guerra. Lo pescado ya está en «Juntado», y acá se dice aparte (`eco.pescado`, por recurso: lo lleva nucleo/agua/pesca.js). En un mapa seco, nada. */
function delMar(P, fila) {
  if (!P.mares?.length || ![0, 1].some((b) => P.eco[b].hechas?.pesq || P.eco[b].pescado || ARMADOS.some((k) => P.eco[b].hechas?.[k]))) return ''; const n = POR.pesq.n.toLowerCase(), pl = POR.pesq.pl.toLowerCase();
  return `\n  ${fila('En el mar', (e) => { const h = e.hechas?.pesq ?? 0, p = e.perdidas?.pesq ?? 0, q = e.pescado ? suma(e.pescado) : 0, g = ARMADOS.reduce((s, k) => s + (e.hechas?.[k] ?? 0), 0), pg = ARMADOS.reduce((s, k) => s + (e.perdidas?.[k] ?? 0), 0), arm = g ? `<b>${g}</b> ${g === 1 ? 'barco' : 'barcos'} de guerra${pg ? `<small>${pg === 1 ? 'perdió uno' : `perdió ${pg}`}</small>` : ''}` : ''; return h || q ? `${q ? `Pescó <b>${num(q)}</b> con ` : ''}<b>${h}</b> ${h === 1 ? n : pl}${p ? `<small>${p === 1 ? 'le hundieron uno' : `le hundieron ${p}`}</small>` : ''}${arm && ` y ${arm}`}` : arm || 'No salió a pescar'; })}`;
}
/** Al pasar por cualquiera de los tres se marca el mismo momento en todos, y un solo cartel dice los dos valores. */
export function atiende(caja, P, fac) {
  const g = caja.querySelector('.graficos'), lee = caja.querySelector('.lee'), S = [0, 1].map((b) => series(P.eco[b].historia)), dura = Math.max(...S.map((s) => s.t.at(-1) ?? 0)); if (!g || !dura) return; const cruces = [...g.querySelectorAll('.cruz')], fuera = () => { lee.hidden = true; for (const c of cruces) c.setAttribute('d', 'M0 0'); };
  g.onpointerleave = fuera; g.onpointermove = (e) => {
    const f = e.target.closest('figure'); if (!f) return fuera(); const r = f.querySelector('svg').getBoundingClientRect(), u = ((e.clientX - r.left) / r.width) * W, t = ((u - IZQ) / (W - IZQ - DER)) * dura; if (t < -dura * 0.04 || t > dura * 1.06) return fuera();
    const i = S.map((s) => { let m = 0; s.t.forEach((x, k) => { if (Math.abs(x - t) < Math.abs(s.t[m] - t)) m = k; }); return m; }), x = (IZQ + (S[0].t[i[0]] / dura) * (W - IZQ - DER)).toFixed(1); for (const c of cruces) c.setAttribute('d', `M${x} ${ARR}V${H - ABA}`);
    lee.hidden = false; lee.innerHTML = `<b>${mmss(S[0].t[i[0]])}</b>${[0, 1].map((b) => `<span><i class="${b ? 'suya' : ''}" style="background:${TINTA[b]}"></i>${num(S[b][f.dataset.s][i[b]])}</span>`).join('')}`;
    const q = g.getBoundingClientRect(), px = r.left + (x / W) * r.width - q.left; lee.style.left = Math.min(q.width - lee.offsetWidth, px + 10) + 'px'; lee.style.top = r.top - q.top + r.height * 0.08 + 'px';
  };
}
