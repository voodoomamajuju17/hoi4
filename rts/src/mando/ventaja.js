/**
 * Lo que una facción hace mejor (los números de nucleo/propio/ventajas.js), dicho: su ficha con sus números, cuánto es de más o de menos que lo común, y las frases de los carteles y los consejos.
 * Una ventaja que no se ve no existe. Nada se escribe a mano: si cambia un número de la tabla, cambia el texto; y lo que esa ley no tiene no se nombra. Sin `P.conLey` contesta lo de siempre. No importa el DOM: las pruebas de node lo usan igual.
 */
import { T, F, BARCO, UNI, EDI, ETAPAS, MEJORAS, GALON, TRUEQUE, PUEBLO } from '../nucleo/datos.js';
import { FACCIONES } from '../facciones/index.js';
import { fichaDe, lista, num, pc, mmss, esSuya } from './fichas.js';

const NADA = Object.freeze({}), fac = (P, b) => (P.conLey ? P.bandos[b]?.fac : undefined), ficha = (P, b, k) => fichaDe(fac(P, b), T[k]), LUGAR = { c: 'comida', h: 'chatarra', l: 'litio' }, alzo = (s) => s[0].toUpperCase() + s.slice(1), bajo = (s) => s[0].toLowerCase() + s.slice(1);
export const ventaja = (P, b) => (P.conLey && P.ley?.[b]?.ventaja) || null;
/** Lo que recibe ese bando por TRUEQUE.da, y lo que camina un obrero suyo por segundo. */
export const recibe = (P, b) => ventaja(P, b)?.trueque ?? TRUEQUE.recibe, pasoObrero = (P, b) => UNI.obr.v * (ventaja(P, b)?.anda[T.obr] ?? 1);
/** Lo que entra por minuto sin que nadie lo junte. */
export const entraSolo = (P, b, k) => 60 * ((ventaja(P, b)?.entra ?? []).find((e) => e[0] === k)?.[1] ?? 0);

/** En qué es distinta esa cosa: por cuánto la vida (`hp`), el daño (`dmg`), el paso (`v`), el precio (`$`) y el tiempo (`t`); con cuánto sube (`grado`) y desde qué etapa se abre (`et`). Sólo lo que no es lo común. */
export function veces(P, b, k) {
  const V = ventaja(P, b), t = T[k]; if (!V || (k !== 'etapa' && !P.ley[b].cosa(P, b, k) && !MEJORAS[k])) return NADA; const x = { hp: V.vida[t], dmg: V.pega[t], v: V.anda[t], $: V.precio[k], t: V.tarda[k], grado: V.grado[t], et: V.et[k] < (UNI[k] ?? EDI[k])?.et ? V.et[k] : null };
  for (const q in x) if (x[q] == null || x[q] === 1) delete x[q]; return x;
}
/** La ficha de un tipo con los nombres y los números de ese bando. */
export function suFicha(P, b, t) {
  const f = fichaDe(fac(P, b), t), x = ventaja(P, b) && f ? veces(P, b, f.clave) : NADA; if (!x.hp && !x.dmg && !x.v) return f;
  return { ...f, hp: Math.round(f.hp * (x.hp ?? 1)), dmg: Math.round(F.dmg[t] * (x.dmg ?? 1)), v: f.v && Math.round(f.v * (x.v ?? 1) * 10) / 10 };
}

/* ---------- palabras */
const VERBO = { hp: ['aguanta', 'más', 'menos'], dmg: ['pega', 'más', 'menos'], v: ['anda', 'más rápido', 'más lento'], $: ['cuesta', 'más', 'menos'], t: ['tarda', 'más', 'menos'] };
const cuanto = (f, mas, menos) => `${pc(Math.abs(f - 1))} ${f > 1 ? mas : menos}`;
/** «+20 %», «−7 %»: lo que va al lado del número. */
export const signo = (f) => `${f > 1 ? '+' : '−'}${pc(Math.abs(f - 1))}`;
/** ¿Eso le conviene? El precio y el tiempo, cuanto menos, mejor. */
export const mejora = (q, f) => (q === '$' || q === 't' ? f < 1 : f > 1);
/** «aguantan y pegan 25 % más», «sube de grado antes»: una frase por cada cosa distinta. `n`: si son varios. */
function dicen(x, n) {
  const m = new Map(), s = n ? 'n' : ''; for (const q in VERBO) if (x[q]) { const [v, mas, menos] = VERBO[q], c = cuanto(x[q], mas, menos); m.set(c, [...(m.get(c) ?? []), v + s]); }
  return [...m].map(([c, v]) => `${lista(v)} ${c}`);
}
/** Lo que se nota en el que ya está en el campo: ahí el precio y lo que tardó no le importan a nadie. */
export const PUESTO = ['hp', 'dmg', 'v', 'grado'];
/** Lo de una sola cosa, para su ficha y su cartel: «Aguanta 20 % más que lo común. Sube de grado al romper por 600 y por 1.800, y no por 1.200 y por 3.000.» `de`: sólo eso. '' si es como la de todas. */
export function dicho(P, b, k, de) {
  if (esSuya(k)) return '';
  const x = { ...veces(P, b, k) }; if (de) for (const q in x) if (!de.includes(q)) delete x[q]; const v = dicen(x), p = F.precio[T[k]], por = (g) => `por ${num(p * g.uno)} y por ${num(p * g.dos)}`; return [v.length && `${alzo(lista(v))} que lo común.`, x.et && `Se abre en ${ETAPAS[x.et].n}, y no en ${ETAPAS[(UNI[k] ?? EDI[k]).et].n}.`, x.grado && `Sube de grado al romper ${por(x.grado)}, y no ${por(GALON)}.`].filter(Boolean).join(' ');
}
/** ¿Todo lo distinto que tiene esa cosa le juega en contra? */
export const peor = (P, b, k, de) => { const x = veces(P, b, k), L = Object.keys(x).filter((q) => !de || de.includes(q)); return L.length > 0 && L.every((q) => VERBO[q] && !mejora(q, x[q])); };
/** Lo mismo, colgado de una frase: «, que aguantan 20 % más y suben de grado antes». `n`: si son varios. */
export function que(P, b, k, n = true, de = PUESTO) { if (esSuya(k)) return ''; const x = { ...veces(P, b, k) }; for (const q in x) if (!de.includes(q) || (typeof x[q] === 'number' && !mejora(q, x[q]))) delete x[q]; const v = [...dicen(x, n), ...(x.grado ? [`sube${n ? 'n' : ''} de grado antes`] : [])]; return v.length ? `, que ${lista(v)}` : ''; }
const barco = (k) => F.red[T[k]] === BARCO, armadas = (P) => (P.mares?.length ? ARMADAS : ARMADAS.filter((k) => !barco(k)));   // en un mapa seco no se nombra ningún barco
const ARMADAS = Object.keys(UNI).filter((k) => F.arma[T[k]] && (UNI[k].et < 9 || barco(k))), LEVANTA = Object.keys(EDI).filter((k) => EDI[k].et < 9), SUBE = ['etapa', ...Object.keys(MEJORAS)];
/** Un montón de cosas, por su nombre: si son todas las de una clase, la clase. [el nombre, si va en plural] */
function quienes(P, b, L) {
  const ARMADAS = armadas(P), hay = (V) => V.filter((k) => k === 'etapa' || MEJORAS[k] || P.ley[b].cosa(P, b, k)), todos = (V, si = () => true) => { const w = hay(V).filter(si); return w.length > 1 && w.length === L.length && w.every((k) => L.includes(k)); }, f = (k) => ficha(P, b, k);
  if (todos(SUBE)) return ['las etapas y las mejoras', 1]; if (todos(LEVANTA)) return ['todo lo que levantás', 0]; if (todos(ARMADAS)) return ['toda tu tropa', 0]; if (todos(ARMADAS, (k) => barco(k))) return ['tus barcos', 1]; if (todos(ARMADAS, (k) => !barco(k))) return ['toda tu tropa, menos los barcos,', 0]; if (todos(ARMADAS, (k) => k !== 'nav' && !barco(k))) return ['tu tropa de tierra', 0]; if (todos(ARMADAS, (k) => k !== 'nav' && !barco(k) && !F.inf[T[k]])) return ['tus vehículos', 1]; if (todos(ARMADAS, (k) => F.inf[T[k]])) return ['tu gente a pie', 0];
  if (L.length === 1 && f(L[0])?.varias) return [`tu ${f(L[0]).pl}`, 0]; return [`tus ${lista(L.map((k) => f(k)?.pl ?? MEJORAS[k]?.n ?? k))}`, 1];
}
/** Todo lo que esa facción hace mejor, en frases sueltas y de vos: «Tus Tanques aguantan 20 % más y suben de grado antes.» `solo`: nada más que lo que la mejora. */
export function suVentaja(P, b, solo = false) {
  const V = ventaja(P, b); if (!V) return []; const son = [...new Set([...armadas(P), 'obr', ...LEVANTA, ...SUBE])].map((k) => [k, veces(P, b, k)]), m = new Map(), r = [];
  for (const q of ['hp', 'dmg', 'v', '$', 't', 'et', 'grado']) { const de = new Map(); for (const [k, x] of son) if (x[q] && (!solo || typeof x[q] !== 'number' || q === 'et' || mejora(q, x[q]))) { const c = JSON.stringify(x[q]); de.set(c, [...(de.get(c) ?? []), k]); } for (const L of de.values()) { const c = L.join(); if (!m.has(c)) m.set(c, [L, {}]); m.get(c)[1][q] = son.find((s) => s[0] === L[0])[1][q]; } }
  for (const [L, x] of m.values()) { const [n, s] = quienes(P, b, L), v = [...dicen(x, s), ...(x.et ? [`se abre${s ? 'n' : ''} en ${ETAPAS[x.et].n}`] : []), ...(x.grado ? [`sube${s ? 'n' : ''} de grado antes`] : [])]; r.push([`${alzo(n)} ${v.length > 1 ? `${v.slice(0, -1).join(', ')} y ${v.at(-1)}` : v[0]}.`, Object.keys(x).every((q) => VERBO[q] && !mejora(q, x[q]))]); }
  return [...r.filter(([, mal]) => !mal), ...deCasa(P, b).map((t) => [t]), ...r.filter(([, mal]) => mal)].map(([t]) => t);
}
const DEL = { tus: 'sus', tu: 'su', te: 'le', levantás: 'levanta' };
/** Lo mismo, contado del otro: «Sus Tanques aguantan 20 % más.» */
export const suVentajaDel = (P, b) => suVentaja(P, b).map((t) => t.replace(/^(Tus?|Te)\b/, (w) => alzo(DEL[bajo(w)])).replace(/ (tus?|te|levantás)(?= )/g, (_, w) => ' ' + DEL[w]));
/** Las dos, una abajo de la otra, para el cartel del escudo. '' en el juego de siempre. */
export const lasDos = (P, b) => [b, 1 - b].map((q) => [q, q === b ? suVentaja(P, q) : suVentajaDel(P, q)]).filter(([, v]) => v.length).map(([q, v]) => `<p${q === b ? ' class="suya"' : ''}><b>${FACCIONES[fac(P, q)].n}.</b> ${v.join(' ')}</p>`).join('');
/** Lo que le da sin hacer nada: plata, un obrero de regalo, un trueque mejor o pueblos que rinden más. */
export function deCasa(P, b) {
  const V = ventaja(P, b), da = P.ley?.[b]?.da ?? 0, hay = V && P.ley[b].contesta(P, b, { q: 'trueque', de: 'c', a: 'h' }) !== 'nada'; if (!V) return []; const E = (V.entra ?? []).filter(([, n]) => n > 0), n = E.reduce((s, e) => s + e[1], 0) * 60;
  return [E.length && `Te entran solos ${num(n)} por minuto: ${lista(E.map(([k, n]) => `${num(n * 60)} de ${LUGAR[k]}`))}.`, V.regala && `Cada ${mmss(V.regala)} sale del ${EDI.centro.n} un ${bajo(ficha(P, b, 'obr').n)} de regalo.`, V.trueque && hay && `En el trueque te dan ${V.trueque} y no ${TRUEQUE.recibe}.`, da > PUEBLO.da && `Cada pueblo te da ${num(da * 60)} por minuto y no ${num(PUEBLO.da * 60)}.`].filter(Boolean);
}
/** Lo que falta para el próximo obrero de regalo, en segundos, o null si a ése no le regalan ninguno. */
export const faltaRegalo = (P, b) => { const n = ventaja(P, b)?.regala; return n ? Math.max(0, n - (P.propio[b]?.regalo ?? 0)) : null; };
