/**
 * Las reglas del modo con facciones que son iguales para todas, y las ayudas para escribir las de cada una. Todo esto corre sólo con `P.conLey`.
 * Los números se cambian acá; por qué es cada uno está en plan/facciones/FACCIONES.md, parte 1.
 */
import { F, T, BARCO } from '../datos.js';
import { pisan } from './piso.js';
import { andan, alPaso, conPeloton, DE_TODOS } from './unico.js';
import * as Cuentas from '../cuentas.js';

export const TREGUA = 150;                   // segundos: hasta acá nadie le saca vida a nadie. Es PUEBLO.abre, y tiene que seguir siéndolo
export const CIRCULO = 110;                  // metros alrededor de donde arrancó el otro en los que no se le construye, ni se acampa, ni se funda, ni se cava
export const CIRCULO_DE = Object.freeze({ monte: 60 });   // el que se puede acercar más
export const RECIEN = 0.4;                   // con qué parte de la vida queda un pueblo recién tomado
export const TIROS = 7;                      // segundos desde el último tiro que recibió para que su dueño la pueda despedir
export const RESTOS = 90;                    // segundos que duran los restos de una máquina, si alguna de las dos leyes los pide
/** Los «no se puede» que valen para todas; los de cada una van en su dato `motivos`. Los de siempre están en ordenes.js, edificios.js y economia.js. */
export const MOTIVOS = Object.freeze(['tregua', 'circulo', 'tiros', 'espera', 'quienes', 'manda']);
const MALES = 3, PARTE = 4;                  // cuántos malos momentos a la vez puede tener uno · en cuántas partes de metro se redondea un lugar

/* ---------------------------------------------------------------- preguntas */
export const enTregua = (P) => P.conLey === 1 && P.t < TREGUA;
/** ¿Ese punto está adentro del círculo de casa del otro? `k`: qué se quiere poner. El punto es fijo: vale aunque haya perdido el Centro. */
export const enCirculo = (P, b, x, z, k = '') => { const o = P.mapa.bases[1 - b], R = Object.hasOwn(CIRCULO_DE, k) ? CIRCULO_DE[k] : CIRCULO; return Cuentas.cuad(x - o.x) + Cuentas.cuad(z - o.z) < R * R; };
/** ¿Le tiraron recién? A ésa no se la despide ni se la retira: se negaría la baja apretando un botón. */
export const conTiros = (P, i) => P.t - P.golpeT[i] < TIROS;
/** Las unidades de ese tipo que tiene un bando y están en el campo, de menor a mayor. */
export const deTipo = (P, b, t) => { const L = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (P.tipo[i] === t && P.vivo[i] && !P.fuera[i]) L.push(i); } return L; };
/** La de ese tipo que `b` tiene más cerca de (x, z), a menos de `r` metros y que cumpla `si(i)`; o -1. Dos a la misma distancia: la de número más chico. */
export function cercano(P, b, t, x, z, r, si) { let m = -1, w = r * r; for (let a = 0, L = P.lista[b], n = P.cuantas[b]; a < n; a++) { const i = L[a]; if (P.tipo[i] !== t || !P.vivo[i] || P.fuera[i]) continue; const d = Cuentas.cuad(P.x[i] - x) + Cuentas.cuad(P.z[i] - z); if (d < w && (!si || si(i))) { w = d; m = i; } } return m; }
/** A cada unidad del bando `de` que esté a menos de `r` metros de una de ese tipo de `b`, una sola vez por cada una: `f(j, i, d2)`, la que está cerca, la que lo hace y metros al cuadrado. Ni las que están adentro de algo ni la misma. Es para el `paso` de una ley: el que moja, el que arregla. */
export function cadaCerca(P, b, t, r, de, f) {
  const r2 = r * r, L = P.lista[de], n = P.cuantas[de]; for (const i of deTipo(P, b, t)) { const x = P.x[i], z = P.z[i]; for (let a = 0; a < n; a++) { const j = L[a], dx = P.x[j] - x; if (dx > r || dx < -r || j === i || P.fuera[j] || !P.vivo[j]) continue; const dz = P.z[j] - z, d2 = dx * dx + dz * dz; if (d2 < r2) f(j, i, d2); } }
}
/** ¿Está parada? */
export const quieta = (P, i) => Math.abs(P.vel[i]) < 0.3;
/** Metros de un punto a un tramo. */
export function entre(x, z, x1, z1, x2, z2) { const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz, s = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)) : 0; return Math.sqrt(Cuentas.cuad(x - x1 - dx * s) + Cuentas.cuad(z - z1 - dz * s)); }
/** Cómo está un monte, en `marca`: lo escribe la ley que lo planta y lo miran las otras. */
export const PLANTIN = 1, AMEDIAS = 2, CRECIDO = 3;
/** ¿Ese punto está entre los árboles de un monte crecido, de quien sea? `margen`: a cuántos metros del borde todavía vale. */
export const enMonte = (P, x, z, margen = 0) => { const h = F.radio[T.monte] + margen; return P.edis.some((L) => L.some((e) => P.tipo[e] === T.monte && P.obra[e] >= 1 && P.marca[e] === CRECIDO && Math.abs(P.x[e] - x) < h && Math.abs(P.z[e] - z) < h)); };
/** La función `toma` de una ley. `quien(P, i)`: cuáles sirven · `cuantos` hacen falta a menos de `radio` metros · `seg` para un pueblo vacío · `ajeno`: segundos para uno del otro sin nadie armado a 24 m; 0, no se puede. */
export const tomaPor = ({ quien, cuantos = 1, radio = 24, seg = 15, ajeno = 0 }) => (P, b, p) => {
  const vacio = P.bando[p] === 2; if (!vacio && (!ajeno || P.armado(1 - b, P.x[p], P.z[p], 24))) return 0;
  let n = 0; for (let a = 0; a < P.cuantas[b] && n < cuantos; a++) { const i = P.lista[b][a]; if (!P.fuera[i] && !P.flota[i] && F.red[P.tipo[i]] !== BARCO && Cuentas.cuad(P.x[i] - P.x[p]) + Cuentas.cuad(P.z[i] - P.z[p]) < radio * radio && quien(P, i)) n++; } return n < cuantos ? 0 : 1 / (vacio ? seg : ajeno);   // ni un barco ni el que va a flote toman un pueblo
};

/* ---------------------------------------------------------------- las órdenes */
const VERBO = /^[a-z]{1,12}$/, entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
/** Los vivos, propios y que andan sueltos, una vez cada uno y de menor a mayor. */
export function vivos(P, b, ids) { const L = new Set(); let k = 0; for (const i of ids?.[Symbol.iterator] ? ids : []) { if (++k > 1024) break; if (entero(i, 0, P.tope - 1) && P.vivo[i] && P.bando[i] === b && !F.edif[P.tipo[i]] && P.oficio[i] !== 5) L.add(i); } return [...L].sort((a, c) => a - c); }
/** Una orden propia con lo que lleva y nada más, o `null` si algo no es lo que tiene que ser. El que la manda puede ser un texto de cualquiera: por acá pasan todas. Limpiar dos veces da lo mismo. */
export function limpia(P, b, o) {
  const H = P.ley[b].hace, v = o.v; if (typeof v !== 'string' || !VERBO.test(v) || !Object.hasOwn(H, v)) return null; const r = { q: 'propio', v }, L = H[v].lleva, pide = (l) => L.includes(l), quiere = (l) => pide(l) || pide(l.toUpperCase());
  if (quiere('i')) { r.ids = vivos(P, b, o.ids); if (pide('i') && !r.ids.length) return null; }
  for (const [l, a, c] of [['p', 'x', 'z'], ['l', 'x2', 'z2']]) {
    const x = o[a], z = o[c]; if (x === undefined && z === undefined) { if (pide(l)) return null; continue; } if (!Number.isFinite(x) || !Number.isFinite(z)) return null; const X = Math.round(x * PARTE) / PARTE || 0, Z = Math.round(z * PARTE) / PARTE || 0, m = P.mapa.medio;   // `|| 0`: el -0 pasa a 0
    if (Math.abs(X) > m || Math.abs(Z) > m) return null; if (quiere(l)) { r[a] = X; r[c] = Z; }
  }
  for (const [l, a, si] of [['b', 'blanco', (w) => entero(w, 0, P.tope - 1) && P.vivo[w] === 1], ['k', 'k', (w) => (typeof w === 'string' ? VERBO.test(w) : entero(w, 0, 99))], ['n', 'n', (w) => entero(w, 0, 999)]]) {
    const w = o[a]; if (w === undefined) { if (pide(l)) return null; continue; } if (!si(w)) return null; if (quiere(l)) r[a] = typeof w === 'number' ? w + 0 : w;   // `+ 0`: un -0 no viaja en el texto de una partida
  }
  return r;
}
/** Las que valen para todas antes de preguntarle a la ley: en la tregua no se ataca, y a la que no se puede ni elegir, nunca. Ir a un pueblo vacío no es atacar. */
function antes(P, b, o) { const e = o.blanco; if (o.q !== 'atacar' || !entero(e, 0, P.tope - 1) || !P.vivo[e] || P.bando[e] !== 1 - b) return ''; return enTregua(P) ? espera(P, TREGUA - P.t, 'tregua') : P.visto[e] <= 0 ? 'nada' : ''; }
const espera = (P, s, no) => { P.noEn = s; return no; };
/** Lo que le falta a una orden de tropa para poder salir, sin contar las reglas: `puede` no las mira. Así a la ley no le llega ninguna que no iba a ningún lado, y no guarda para después una que no existe. */
const coja = (P, o) => ('mover avanzar atacar parar guardia dispersar'.includes(o.q) ? !o.ids.length || ((o.q === 'mover' || o.q === 'avanzar') && (o.x === undefined || o.z === undefined)) || (o.q === 'atacar' && !(entero(o.blanco, 0, P.tope - 1) && P.vivo[o.blanco] && P.bando[o.blanco] !== P.bando[o.ids[0]] && P.visto[o.blanco] > 0 && o.ids.some((i) => F.arma[P.tipo[i]]))) : false);
/** Cumple una orden propia, o dice si se puede. */
function propia(P, b, o, deveras) {
  const r = limpia(P, b, o); if (!r) return 'nada'; const V = P.ley[b].hace[r.v]; if (V.tregua && enTregua(P)) return espera(P, TREGUA - P.t, 'tregua');
  if (V.circulo) { const e = r.blanco, en = (x, z) => x !== undefined && enCirculo(P, b, x, z); if (en(r.x, r.z) || en(r.x2, r.z2) || (r.x === undefined && e !== undefined && en(P.x[e], P.z[e]))) return 'circulo'; }
  return V.haz(P, b, r, deveras);
}
const LLEVAN = new Set(['mover', 'avanzar', 'atacar', 'parar', 'guardia', 'dispersar', 'juntar', 'construir', 'ayudar', 'barricada', 'mejorar', 'pescar', 'ocupar', 'linea']), HAY = new Set([...LLEVAN, 'salir', 'girar', 'producir', 'cancelar', 'reunion', 'trueque', 'campana', 'demoler', 'reponer']);
const LUGAR = ['x', 'z', 'x2', 'z2'], NUMEROS = ['blanco', 'campo', 'edif', 'n'], TEXTOS = ['tipo', 'k', 'de', 'a'];
/** Una orden de siempre como la va a ver la ley: `ids`, los suyos y vivos, sólo si esa orden manda a alguien; lugares y números que lo son, textos que lo son, y nada más. `null` si algo es otra cosa. */
function limpiaDeSiempre(P, b, o) {
  if (!HAY.has(o.q)) return null; const r = { q: o.q }; if (LLEVAN.has(o.q)) r.ids = vivos(P, b, o.ids);
  for (const k of LUGAR) if (o[k] !== undefined && o[k] !== null) { if (!Number.isFinite(o[k])) return null; r[k] = o[k] + 0; } for (const k of NUMEROS) if (o[k] !== undefined && o[k] !== null) { if (!Number.isInteger(o[k])) return null; r[k] = o[k] + 0; }
  for (const k of TEXTOS) if (o[k] !== undefined) { if (typeof o[k] !== 'string') return null; r[k] = o[k]; } if (o.cola) r.cola = true; if (o.si !== undefined) r.si = o.si !== false; return r;
}
/**
 * Toda orden, y toda pregunta, cuando hay leyes. `sigue(o)`: lo de siempre, cumplida o preguntada; `mira(o)`: siempre preguntada. Contesta '' o por qué no, y deja en `P.luego` por qué se guardó para después, en `P.noEn` en cuántos segundos se va a poder y en `P.noDatos` lo que la ley quiera sumarle a la frase.
 * Lo que queda para después también tiene que poderse ahora: si le falta el lugar o la plata, se dice eso.
 * A la ley se le pregunta con `contesta`, que sólo mira; y recién cuando la orden salió, o quedó para después, se le cuenta con `hecho`, que es la que anota.
 */
export function manda(P, b, o, deveras, sigue, mira) {
  P.luego = ''; P.noEn = 0; P.noDatos = null; if (!o || typeof o !== 'object') return 'nada'; const cierra = (r) => { if (typeof r === 'string' && r[0] === '~') { P.luego = r.slice(1); return ''; } return r; }; if (o.q === 'propio') return cierra(propia(P, b, o, deveras));
  o = limpiaDeSiempre(P, b, o); if (!o) return 'nada'; if (DE_TODOS.has(o.q)) o.ids = conPeloton(P, o.ids); const no = antes(P, b, o) || (coja(P, o) ? 'nada' : ''); if (no) return no;
  if (o.q === 'construir' && o.x === undefined && !deveras) return sigue(o);   // sin lugar es «¿va prendido el botón?»: lo sabe el núcleo por topes, etapa y precio
  const Y = P.ley[b], r = Y.contesta(P, b, o); let va = o, luego = ''; if (typeof r !== 'string') { va = r.o ?? r; luego = (r.o && r.luego) || ''; } else if (r[0] === '~') { va = null; luego = r.slice(1); } else if (r) return r;
  const n = (luego && mira(o)) || (!va ? '' : va.q === 'propio' ? cierra(propia(P, b, va, deveras)) : sigue(va)); if (n) return n; if (luego) P.luego = luego; if (deveras) Y.hecho(P, b, o, va, P.luego); return '';
}

/* ---------------------------------------------------------------- los efectos */
/** Cada cuatro pasos los cuatro efectos vuelven a su neutro y las dos leyes los escriben de nuevo: nadie los deshace. Lo que había queda en `paradoA` y `mudoA`, que es lo único de esto que puede mirar un `paso`: los de ahora, la ley 0 los vería limpios y la 1 con lo que ya puso la otra. */
export function rehace(P) {
  const n = P.tope; P.paradoA.set(P.parado); P.mudoA.set(P.mudo); P.freno.fill(1, 0, n); P.mudo.fill(0, 0, n); P.visto.fill(Infinity, 0, n); P.parado.fill(0, 0, n); for (const c of P.campos) c.gasta[0] = c.gasta[1] = 1;
  if (P.restos.length) P.restos = P.restos.filter((r) => !r.usado && P.t < r.vence); for (const L of P.mal) for (let k = 0; k < L.length; ) if (L[k].hasta && P.t >= L[k].hasta) L.splice(k, 1); else k++;
  for (const b of [0, 1]) { const V = P.ley[b].ventaja?.anda, L = P.lista[b]; if (V) for (let a = 0; a < P.cuantas[b]; a++) P.freno[L[a]] = V[P.tipo[L[a]]]; andan(P, b); }   // a lo que anda siempre: encima de eso, los `paso`
  P.lerdo.fill(1, 0, n); P.apuro.fill(1, 0, n); P.ley[0].paso(P, 0); P.ley[1].paso(P, 1); pisan(P);   // el que más frena y el que más apura, de todo lo que hay (`P.frena`, `P.apura` y el piso): dos iguales no se suman
  for (let i = 0; i < n; i++) { if (P.lerdo[i] < 1 || P.apuro[i] > 1) P.freno[i] *= P.lerdo[i] * P.apuro[i]; if (P.freno[i] > 2) P.freno[i] = 2; if (P.visto[i] < 4 && P.visto[i] > 0) P.visto[i] = 4; }
  if (P.pelotones.length) alPaso(P);
}
/** «Entrale ahora»: los dos se enteran, con hora si la tiene. `hasta: 0`, hasta que la ley lo saque. La misma clave se renueva en su lugar y no avisa de nuevo; con tres a la vez no entra otro. */
export function ponMal(P, b, clave, hasta, x, z) { const L = P.mal[b], ya = L.find((m) => m.clave === clave); if (ya) { ya.hasta = hasta; ya.x = x; ya.z = z; return true; } if (L.length >= MALES) return false; L.push({ clave, hasta, x, z }); P.di(2, clave, b, x, z, { mal: 1, hasta }); return true; }

/* ---------------------------------------------------------------- la huella de lo que guarda cada ley */
const num = new Float64Array(1), bits = new Int32Array(num.buffer);
/** Recorre cualquier cosa que se pueda guardar en `P.propio`: primero de qué es, y después lo suyo, en el orden en que está. */
export function recorre(v, mete) {
  const letra = (s) => { mete(s.length); for (let k = 0; k < s.length; k++) mete(s.charCodeAt(k)); };
  if (typeof v === 'number') { num[0] = v; mete(1); mete(bits[0]); mete(bits[1]); } else if (typeof v === 'string') { mete(2); letra(v); } else if (typeof v === 'boolean') mete(v ? 4 : 3); else if (v === null || v === undefined) mete(5);
  else if (Array.isArray(v) || ArrayBuffer.isView(v)) { mete(6); mete(v.length); for (let k = 0; k < v.length; k++) recorre(v[k], mete); } else if (v instanceof Map) { mete(7); mete(v.size); for (const [k, w] of v) { recorre(k, mete); recorre(w, mete); } } else if (v instanceof Set) { mete(8); mete(v.size); for (const w of v) recorre(w, mete); }
  else { const K = Object.keys(v); mete(9); mete(K.length); for (const k of K) { letra(k); recorre(v[k], mete); } }
}
