import { MAPS } from './maps.js';
import { CLIMA, cieloPara } from './cielos.js';
import { UNIDADES, OBRAS, PLAZAS, COSTA, vacio, copia, tropa, cuantas, suma, cabe, refuerzos, bajas, chance, resolver, enPalabras } from './ejercito.js';

/**
 * CAMPAÑA — la guerra por Magallanes. Acá están solo las reglas: el estado es un objeto simple que se guarda como texto,
 * y nada de esto toca la pantalla ni la batalla.
 *   Tres frentes y la Dialéctica. Cada bando tiene un ejército contado: una reserva y una guarnición en cada frente suyo.
 *   En cada turno reclutás, repartís y peleás una batalla (o la dejás en manos de los oficiales). Mientras, el rival ataca donde anunció.
 *   Lo que perdés en una batalla no vuelve. Lo que sobrevive se queda en el frente ganado o vuelve a la reserva.
 *   Con los tres frentes en la mano se juega la batalla final en la Dialéctica.
 */
const otro = (t) => (t === 'EFE' ? 'ASC' : 'EFE');
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const PAIS = { EFE: 'el Imperio', ASC: 'la Comuna' };
const DE = { EFE: 'del Imperio', ASC: 'de la Comuna' }, A = { EFE: 'al Imperio', ASC: 'a la Comuna' };
export const FRENTES = {
  estrecho: { nombre: 'Estrecho de Magallanes', corto: 'el Estrecho', vivero: true, nave: true },
  paso: { nombre: 'Paso del Viento', corto: 'el Paso del Viento', vivero: true, nave: true },
  punta: { nombre: 'Punta Arenas', corto: 'Punta Arenas', vivero: false, nave: false },
};
const IDS = Object.keys(FRENTES);
/** Lo que cuesta cada unidad y cada obra, en suministros. */
export const PRECIO = { inf: 2, mot: 3, tan: 4, art: 3, avi: 4, flo: 5, uni: 7, bun: 3, aa: 2 };
export const COMPRAS = {
  entrenar: { n: 'Adiestramiento', costo: 4, d: 'Los tuyos apuntan y reaccionan mejor por el resto de la guerra' },
  infiltrar: { n: 'Infiltrados', costo: 3, d: 'Arrancás con una sala de la fortaleza ya tomada' },
  trampas: { n: 'Sellar mamparos', costo: 3, d: 'El Imperio entra con menos refuerzos' },
};
export const OPS = { atacar: 'Atacar', defender: 'Defender', disputar: 'Disputar', asalto: 'Asalto final', resistir: 'Defender la Dialéctica', cabeza: 'Último desembarco en' };
const GRADOS = { EFE: ['Guardia', 'Cabo', 'Sargento', 'Sargento primero'], ASC: ['Unidad', 'Unidad de choque', 'Unidad modelo', 'Héroe del Trabajo'] };
const NOMBRES = {
  EFE: ['Quiroga', 'Mansilla', 'Oyarzún', 'Huenchur', 'Almonacid', 'Triviño', 'Levicoy', 'Nahuel', 'Saldivia'],
  ASC: ['1040', '1077', '1114', '7731', '7768', '7805', '7842', '7879', '7916'],
};
const XP = [20, 50, 85], ORDEN = ['asalto', 'apoyo', 'antitanque'];
export const grado = (t, v) => GRADOS[t][v];
export const nombreEsc = (t, n) => (t === 'EFE' ? 'Gdia. ' : 'U-') + n;

export function nueva(team, skill = 'veterano', size = 12, rnd = Math.random) {
  const C = {
    v: 2, team, skill, size, turno: 0, etapa: 'guerra', fin: null,
    frentes: { estrecho: { d: null, f: null, E: vacio() }, paso: { d: 'EFE', f: null, E: copia({ inf: 3, mot: 1, art: 1, bun: 1 }) }, punta: { d: 'ASC', f: null, E: copia({ inf: 3, tan: 1, art: 1, bun: 1 }) } },
    res: { EFE: copia({ inf: 4, mot: 1, tan: 2, art: 1, avi: 1 }), ASC: copia({ inf: 4, mot: 1, tan: 2, art: 1, avi: 1 }) }, sum: { EFE: 4, ASC: 4 },
    manda: null, ataque: null, nuevas: {}, bio: 0, ent: 0, compra: {}, usados: 3,
    esc: ORDEN.map((cls, i) => ({ n: NOMBRES[team][i], cls, xp: 0, vet: 0, bajas: 0, lev: 0, baja: 0 })), supl: {},
    tot: { batallas: 0, ganadas: 0, bajas: 0, levantados: 0, tiempo: 0, perdidas: 0, rotas: 0 },
  };
  _turno(C, rnd); return C;
}
/** Una campaña guardada antes de los ejércitos: conserva frentes, escuadrón y cuentas, y le arma tropa según cómo venía. */
export function migrar(V, rnd = Math.random) {
  if (V?.v === 2) { for (const k of IDS) V.frentes[k].E = copia(V.frentes[k].E); for (const t in V.res) V.res[t] = copia(V.res[t]); for (const q of ['manda', 'ataque']) if (V[q]) V[q].E = copia(V[q].E); if (V.avanzada) V.avanzada = copia(V.avanzada); return V; } if (V?.v !== 1 || V.fin) return null;
  const C = nueva(V.team, V.skill, V.size, rnd), el = otro(V.team);
  for (const k of IDS) { const F = V.frentes[k]; C.frentes[k] = { d: F.d, f: F.f, E: F.d ? copia({ inf: 3, mot: 1, art: 1, bun: F.fort ? 2 : 1 }) : vacio() }; }
  for (const t of [V.team, el]) { C.res[t] = copia({ inf: Math.round(lim(V.res[t] / 18, 2, 6)), mot: 1, tan: V.sin[t].tanque ? 1 : 2, art: 1, avi: V.sin[t].avion ? 0 : 1 }); C.sum[t] = 4; } C.sum[V.team] = Math.max(4, V.sum);
  Object.assign(C, { turno: V.turno - 1, bio: V.bio, ent: V.ent, usados: V.usados, esc: V.esc, supl: V.supl, tot: { ...C.tot, ...V.tot }, manda: null, ataque: null }); _turno(C, rnd, true); return C;
}

export const mios = (C, t = C.team) => IDS.filter((k) => C.frentes[k].d === t);

/** Qué se puede hacer este turno: { frente: operación }. */
export function operaciones(C) {
  if (C.fin) return {};
  if (C.etapa === 'final') return { fortaleza: C.team === 'EFE' ? 'asalto' : 'resistir' };
  if (C.etapa === 'ultima') return C.team === 'EFE' ? { estrecho: 'cabeza' } : { fortaleza: 'resistir' };
  const O = {};
  for (const k of IDS) { const d = C.frentes[k].d; if (d === C.team) { if (C.amenaza === k) O[k] = 'defender'; } else O[k] = d ? 'atacar' : 'disputar'; }
  return O;
}

function _turno(C, rnd, sinPaga = false) {
  const yo = C.team, el = otro(yo), a = mios(C).length, b = mios(C, el).length; C.turno++; C.compra = {}; C.nuevas = {}; C.manda = null; C.ataque = null; C.avanzada = undefined; for (const k of IDS) C.frentes[k].obras = {};
  C.etapa = a === 3 ? 'final' : b === 3 ? 'ultima' : 'guerra';
  if (C.turno > 1 && !sinPaga) C.sum[el] += 4 + 2 * b + { recluta: -1, veterano: 0, elite: 1 }[C.skill];
  _rival(C, rnd); C.amenaza = C.ataque?.k ?? null;
  C.obj = {}; for (const k in operaciones(C)) C.obj[k] = _objetivo(C, k, rnd);
}

/* ----------------------------------------------------------- ejércitos */

/** Saca de `S` hasta `n` unidades que combinen bien. No toca `S`. */
export function mejorDe(S, n = PLAZAS, mapa = null) {
  const E = vacio(), Q = copia(S), O = ['inf', 'tan', 'inf', 'mot', 'avi', 'tan', 'art', 'inf']; if (mapa && !COSTA.has(mapa)) Q.flo = 0; if (mapa === 'fortaleza') O.splice(0, 8, 'inf');
  const saca = (k) => { if (Q[k] > 0 && cuantas(E) < n && cabe(E, k)) { Q[k]--; E[k]++; return true; } return false; };
  if (mapa !== 'fortaleza') { saca('flo'); saca('uni'); } for (let v = 0; v < 8; v++) for (const k of O) saca(k); for (const k in UNIDADES) while (saca(k)); return E;
}
const resta = (S, E) => { for (const k in UNIDADES) S[k] -= E[k] ?? 0; };
/** Turno del rival: recluta, cubre lo suyo y prepara un ataque, que el jugador ve venir. */
function _rival(C, rnd) {
  const yo = C.team, el = otro(yo), S = C.res[el], suyos = mios(C, el), todo = () => suyos.reduce((E, k) => suma(E, C.frentes[k].E), copia(S));
  for (let i = 0; i < 12 && C.sum[el] >= 2; i++) {
    const T = todo(), n = cuantas(T) + 1, peso = { inf: 0.4, mot: 0.13, tan: 0.24, art: 0.12, avi: 0.08, flo: 0.05 }; let b = null, bs = -1e9;
    if (C.turno >= 3 && !T.uni && C.sum[el] >= PRECIO.uni) { C.sum[el] -= PRECIO.uni; S.uni++; continue; }
    for (const k in peso) { if (PRECIO[k] > C.sum[el]) continue; const s = peso[k] - (T[k] ?? 0) / n + rnd() * 0.12; if (s > bs) { bs = s; b = k; } } if (!b) break;
    C.sum[el] -= PRECIO[b]; S[b]++;
  }
  // la guarnición de cada frente suyo, y una obra cada tanto
  for (const k of suyos) { const E = C.frentes[k].E; for (const u of ['inf', 'art', 'inf', 'tan', 'mot', 'inf']) if (cuantas(E) < 5 && S[u] > 0 && cuantas(S) > 4 && cabe(E, u, k)) { S[u]--; E[u]++; } if (C.turno > 1 && E.bun < 3 && rnd() < 0.3) E.bun++; else if (C.turno > 1 && E.aa < 2 && rnd() < 0.2) E.aa++; }
  if (C.etapa !== 'guerra') return;
  let b = null, bs = -1; const n = Math.min(PLAZAS, Math.max(3, cuantas(S) - 1));
  for (const k of IDS) { const F = C.frentes[k]; if (F.d === el) continue; const E = mejorDe(S, n, k), p = F.d ? chance(E, F.E, k, 'B') : 0.75, s = p + rnd() * 0.3; if (s > bs) { bs = s; b = { k, E, p }; } }
  if (C.turno === 1) b = { k: 'estrecho', E: mejorDe(S, 6, 'estrecho'), p: 1 };
  if (!b || cuantas(b.E) < 3 || (b.p < 0.25 && rnd() < 0.7)) return; resta(S, b.E); C.ataque = { k: b.k, E: b.E };
}
/** Con qué pelea el rival en ese frente: su guarnición, el ataque que anunció o lo que alcance a mandar. */
export function enfrente(C, k) {
  const el = otro(C.team); if (k === 'fortaleza') return C.team === 'EFE' ? tropa(C.res.ASC) : mejorDe(C.res.EFE, PLAZAS, k);
  const F = C.frentes[k]; return F.d === el ? F.E : C.ataque?.k === k ? C.ataque.E : (C.avanzada ??= mejorDe(C.res[el], 3, k));
}
/** El ejército del jugador para ese frente: la guarnición si defiende, o lo que manda. */
export const propio = (C, k) => (k !== 'fortaleza' && C.frentes[k].d === C.team ? C.frentes[k].E : C.manda?.k === k ? C.manda.E : vacio());
/** Deja armada la columna para un frente ajeno; la que estaba armada para otro vuelve a la reserva. */
export function apuntar(C, k) {
  const R = C.res[C.team]; if (C.fin || C.manda?.k === k) return; if (C.manda) { C.res[C.team] = suma(R, C.manda.E); C.manda = null; }
  if (!operaciones(C)[k] || C.frentes[k]?.d === C.team) return; const E = mejorDe(C.res[C.team], PLAZAS, k); resta(C.res[C.team], E); C.manda = { k, E };
}
/** Pasa una unidad de la reserva a un frente (n = 1) o al revés (n = -1). */
export function puede(C, k, u, n) {
  const E = propio(C, k), R = C.res[C.team]; if (n < 0) return E[u] > 0; return R[u] > 0 && cabe(E, u, k === 'fortaleza' && u !== 'uni' ? null : k);
}
export function mover(C, k, u, n) { if (!puede(C, k, u, n)) return false; propio(C, k)[u] += n; C.res[C.team][u] -= n; return true; }
/** Recluta para la reserva (n = 1) o deshace lo reclutado este turno (n = -1). */
export function puedeReclutar(C, u, n) { return n > 0 ? C.sum[C.team] >= PRECIO[u] && (u !== 'flo' || C.res[C.team].flo < 3) && (u !== 'uni' || !(C.res[C.team].uni || C.manda?.E.uni || IDS.some((k) => C.frentes[k].d === C.team && C.frentes[k].E.uni))) : (C.nuevas[u] ?? 0) > 0 && C.res[C.team][u] > 0; }
export function reclutar(C, u, n) { if (!puedeReclutar(C, u, n)) return false; C.sum[C.team] -= n * PRECIO[u]; C.nuevas[u] = (C.nuevas[u] ?? 0) + n; C.res[C.team][u] += n; return true; }
/** Levanta una obra en un frente propio, o deshace la de este turno. */
export function puedeObra(C, k, u, n) { const F = C.frentes[k]; return F?.d === C.team && (n > 0 ? C.sum[C.team] >= PRECIO[u] && F.E[u] < OBRAS[u].max : (F.obras?.[u] ?? 0) > 0); }
export function obra(C, k, u, n) { if (!puedeObra(C, k, u, n)) return false; const F = C.frentes[k]; C.sum[C.team] -= n * PRECIO[u]; F.E[u] += n; (F.obras ??= {})[u] = (F.obras[u] ?? 0) + n; return true; }
/** Probabilidad de ganar ese frente si el jugador no pelea en persona. */
export function pronostica(C, k) {
  const A = propio(C, k), B = enfrente(C, k); if (k === 'fortaleza') { const p = lim(0.5 + (C.team === 'EFE' ? 1 : -1) * (_asalto(C) - 1) * 2.2, 0.08, 0.92); return p; }
  return chance(A, B, k, C.frentes[k].d === C.team ? 'A' : C.frentes[k].d ? 'B' : null);
}
/** Refuerzos del asalto a la Dialéctica respecto de lo normal: pesa la infantería, y la tropa que la defiende. */
const _asalto = (C) => { const A = C.team === 'EFE' ? propio(C, 'fortaleza') : enfrente(C, 'fortaleza'), D = C.team === 'EFE' ? enfrente(C, 'fortaleza') : propio(C, 'fortaleza'); return lim(0.74 + 0.045 * cuantas(A) + 0.02 * A.inf - 0.022 * Math.min(8, cuantas(D)), 0.8, 1.16) * (C.compra.trampas ? 0.84 : 1) * (C.team === 'ASC' && C.etapa === 'final' ? 0.86 : 1); };        // el último asalto lo hacen con lo que les queda

/* ---------------------------------------------------------- objetivos */

const OBJ = {
  avion: { t: () => 'Derribá su avión', n: 1, v: (R) => R.mios.avion ?? 0 },
  tanque: { t: () => 'Destruí un tanque con tu escuadrón', n: 1, v: (R) => R.mios.tanque ?? 0 },
  puntos: { t: () => 'Tomá 3 puntos', n: 3, v: (R) => R.caps },
  salas: { t: () => 'Tomá 2 salas', n: 2, v: (R) => R.caps },
  bajas: { t: () => 'Hacé 15 bajas', n: 15, v: (R) => R.bajas },
  levantar: { t: (C) => (C.team === 'EFE' ? 'Levantá a 3 compañeros' : 'Repará a 3 compañeros'), n: 3, v: (R) => R.lev },
  clave: { t: (C, k) => `Terminá con el ${C.team === 'EFE' && FRENTES[k].vivero ? 'vivero' : 'datacenter'} en tus manos`, n: 1, v: (R, C, k) => (R.clave?.[C.team === 'EFE' && FRENTES[k].vivero ? 'vivero' : 'datacenter'] === C.team ? 1 : 0) },
};
function _objetivo(C, k, rnd) { const B = enfrente(C, k); const L = k === 'fortaleza' ? ['bajas', 'levantar', ...(C.team === 'EFE' ? ['salas'] : [])] : ['puntos', 'bajas', 'levantar', 'clave']; if (k !== 'fortaleza' && B.avi) L.push('avion'); if (k !== 'fortaleza' && B.tan) L.push('tanque'); return L[(rnd() * L.length) | 0]; }
/** Objetivo extra de un frente y cuánto lleva: { texto, van, n, hecho }. */
export function objetivo(C, k, R) { const o = OBJ[C.obj[k]]; if (!o) return null; const van = R ? Math.min(o.n, o.v(R, C, k)) : 0; return { texto: o.t(C, k), van, n: o.n, hecho: van >= o.n }; }

/* ------------------------------------------------------------- compras */

export function mercado(C, k) {
  const op = operaciones(C)[k], L = C.fin ? [] : ['entrenar']; if (op && k === 'fortaleza') L.unshift(C.team === 'EFE' ? 'infiltrar' : 'trampas');
  return L.filter((c) => c !== 'entrenar' || C.ent < 3 || C.compra.entrenar);
}
/** Compra o devuelve. Lo de la batalla se decide recién al salir. */
export function comprar(C, que) {
  const c = COMPRAS[que].costo, S = C.sum, yo = C.team; if (C.compra[que]) { delete C.compra[que]; S[yo] += c; return true; }
  if (S[yo] < c) return false; C.compra[que] = 1; S[yo] -= c; return true;
}
export const comprado = (C, que) => !!C.compra[que];

/* ------------------------------------------- condiciones de la batalla */

/** Con qué arranca la batalla. `porque` son las líneas que se muestran antes de salir. */
export function condiciones(C, k) {
  const yo = C.team, el = otro(yo), op = operaciones(C)[k], P = [], di = (t, b) => P.push({ t, b }), K = { frente: k, op, nivel: { [yo]: 1 - 0.08 * (C.ent + (C.compra.entrenar ? 1 : 0)), [el]: Math.max(0.88, 1 - 0.02 * (C.turno - 1)) } };
  K.esc = C.esc.map((s, i) => { const q = s.baja ? C.supl[i] : s; return { name: nombreEsc(yo, q.n), cls: s.cls, vet: q.vet }; });
  const mi = propio(C, k), su = enfrente(C, k);
  if (k === 'fortaleza') {
    const m = _asalto(C);
    K.sab = m; if (C.compra.infiltrar) K.sala = 2; K.bio = Math.min(8, C.bio); K.tiempo = null;
    di(`${yo === 'EFE' ? 'Entrás' : 'El Imperio entra'} con ${m >= 1.03 ? 'más' : m <= 0.97 ? 'menos' : 'los'} refuerzos ${m >= 1.03 || m <= 0.97 ? 'que lo normal' : 'de siempre'}`, yo === 'EFE' ? m > 0.97 : m < 1.03);
    if (K.sala != null) di('La sala de Cápsulas ya es tuya', true);
    if (K.bio >= 1) di(`El Imperio llega con ${K.bio.toFixed(0)} de Bioacero`, yo === 'EFE');
    return { K, P };
  }
  const F = C.frentes[k], M = MAPS.find((m) => m.id === k), def = F.d ?? null, atk = def && otro(def);
  K.ejercito = { [yo]: copia(mi), [el]: copia(su) }; K.defiende = def; K.gracia = 60;
  const L0 = CLIMA[{ estrecho: 'costa', paso: 'nieve', punta: 'ciudad' }[k]]; K.cielo = C.turno > 1 ? cieloPara(L0[(C.turno * 5 + k.length * 3) % L0.length], k) : null; if (K.cielo) di(`Se pelea ${K.cielo.en.toLowerCase()}`, null);
  const r = refuerzos(mi, def === yo), q = refuerzos(su, def === el); di(`Refuerzos: ${r} contra ${q}`, r >= q);
  // puntos: el dueño conserva los de su lado y el que ataca, los que tenía cuando terminó la batalla anterior
  K.duenos = M.flags.map(() => null);
  if (def) {
    const B = M.bases[def === 'EFE' ? 'oeste' : 'este'], L = M.flags.map((f, i) => [Math.hypot(f.x - B.x, f.z - B.z), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    L.slice(0, 3).forEach((i) => (K.duenos[i] = def)); let n = 0;
    for (const i of [...L].reverse()) if (F.f?.[i] === atk && n < 2 && !K.duenos[i]) { K.duenos[i] = atk; n++; }
    const a = K.duenos.filter((d) => d === yo).length, b = K.duenos.filter((d) => d === el).length;
    di(`Puntos al empezar: ${a} tuyos, ${b} del rival`, a >= b);
  }
  const viv = IDS.filter((q) => FRENTES[q].vivero && C.frentes[q].d === 'EFE').length, dc = mios(C, 'ASC').length;
  K.bio = Math.min(8, Math.round((C.bio * 0.5 + viv * 1.8) * 10) / 10); K.comp = 0.92 + 0.07 * dc;
  if (yo === 'EFE') di(viv ? `Bioacero de entrada: ${K.bio.toFixed(1).replace('.', ',')}, por ${viv === 2 ? 'los dos viveros' : 'el vivero'}` : 'Sin viveros: arrancás casi sin Bioacero', viv > 0);
  else di(viv ? `El Imperio arranca con ${K.bio.toFixed(1).replace('.', ',')} de Bioacero` : 'El Imperio no tiene viveros', viv === 0);
  if (dc !== 1) di(dc ? `${dc} datacenters: ${yo === 'ASC' ? 'tenés' : 'la Comuna tiene'} Cómputo de sobra` : `${yo === 'ASC' ? 'Sin' : 'La Comuna está sin'} datacenters: Cómputo corto`, (dc > 1) === (yo === 'ASC'));
  return { K, P };
}

/* ------------------------------------------------------- consecuencias */

/**
 * Aplica una batalla. R = { gana, flags:[dueño…], ej:{EFE, ASC} (ver parteDe en mando.js), quedan0, bio, mios:{avion,tanque,nave}, caps, bajas, lev, tiempo, clave, esc:[{bajas, lev, muertes}] }.
 * Con R.solo, la resolvieron los oficiales: no hay objetivo ni experiencia. Con k = null, el jugador pasó el turno.
 * Devuelve el parte: { gana, L:[{ t, b }] }, con b true si es bueno, false si es malo.
 */
export function resultado(C, k, R, rnd = Math.random) {
  const yo = C.team, el = otro(yo), op = k && operaciones(C)[k], gana = R?.gana === yo, L = [], di = (t, b = null) => L.push({ t, b }), F = C.frentes[k], o = k && !R.solo ? objetivo(C, k, R) : null;
  let sum = 4;
  if (k) {
    C.tot.batallas++; C.tot.ganadas += gana; if (!R.solo) { C.tot.bajas += R.bajas; C.tot.levantados += R.lev; C.tot.tiempo += R.tiempo ?? 0; } if (gana) sum += 2;
    const mi = propio(C, k), su = enfrente(C, k), cuenta = (E, q, mio) => { const p = vacio(); let n = 0; for (const u in UNIDADES) { p[u] = Math.max(0, E[u] - q[u]); n += p[u]; } C.tot[mio ? 'perdidas' : 'rotas'] += n; return n ? di(`${mio ? 'Perdiste' : 'Perdieron'} ${enPalabras(p)}`, !mio) : di(mio ? 'No perdiste ninguna unidad' : 'Se fueron sin perder unidades', mio); };
    // el territorio y la tropa
    if (k === 'fortaleza') {
      const m = bajas(mi, { gana, resto: gana ? 0.5 : 0, defiende: yo === 'ASC' }), s = bajas(su, { gana: !gana, resto: gana ? 0 : 0.5, defiende: el === 'ASC' });
      if (op === 'asalto') {
        if (gana) { C.fin = { gana: true }; di('La Dialéctica voló en pedazos', true); }
        else { const q = IDS[(rnd() * 3) | 0], G = C.frentes[q]; cuenta(mi, m, true); C.res[yo] = suma(suma(C.res[yo], m), tropa(bajas(G.E, { gana: false, resto: 0.4, defiende: true }))); C.res[el] = s; const E = mejorDe(C.res[el], 5, q); resta(C.res[el], E); if (!cuantas(E)) E.inf = 2; C.frentes[q] = { d: el, f: null, E }; di(`El asalto fracasó y la Comuna contraatacó: perdiste ${FRENTES[q].corto}`, false); }
      } else if (!gana) { C.fin = { gana: false }; di('El Imperio voló la Dialéctica', false); }
      else if (C.etapa === 'final') { C.fin = { gana: true }; di('La Dialéctica aguantó el último asalto', true); }
      else { cuenta(mi, m, true); cuenta(su, s, false); resta(C.res[el], su); C.res[el] = suma(suma(C.res[el], s), tropa(C.frentes.estrecho.E)); C.frentes.estrecho = { d: yo, f: null, E: m }; di('El asalto se quebró. Con el contraataque recuperaste el Estrecho', true); }
      C.manda = null;
    } else {
      const def = F.d, ob = { bun: F.E.bun, aa: F.E.aa }, avanz = !def && C.ataque?.k !== k, m = bajas(mi, R.ej[yo]), s = bajas(su, R.ej[el]); if (avanz) resta(C.res[el], su); C.avanzada = undefined;
      if (gana) di(op === 'defender' ? `${FRENTES[k].nombre} sigue en tus manos` : `Tomaste ${FRENTES[k].corto}`, true);
      else if (op === 'atacar') di(`${FRENTES[k].nombre} sigue en manos ${DE[el]}`, false);
      else if (op === 'cabeza') { C.fin = { gana: false }; di('No quedó dónde desembarcar', false); }
      else di(`Perdiste ${FRENTES[k].corto}`, false);
      cuenta(mi, m, true); cuenta(su, s, false);
      const dueno = gana ? yo : el, queda = tropa(gana ? m : s), va = tropa(gana ? s : m), cambia = def && dueno !== def;
      F.d = dueno; F.E = { ...queda, bun: Math.max(0, ob.bun - (cambia ? 1 : 0)), aa: Math.max(0, ob.aa - (cambia ? 1 : 0)) }; C.res[gana ? el : yo] = suma(C.res[gana ? el : yo], va); F.f = R.flags ?? null;
      if (C.manda?.k === k) C.manda = null; if (C.ataque?.k === k) C.ataque = null;
    }
  }
  if (C.manda) { C.res[yo] = suma(C.res[yo], C.manda.E); C.manda = null; }
  if (C.compra.entrenar) C.ent++;
  // el rival, en otro lado
  if (!C.fin && C.ataque) {
    const q = C.ataque.k, G = C.frentes[q], E = C.ataque.E, El = PAIS[el][0].toUpperCase() + PAIS[el].slice(1); C.ataque = null;
    if (!G.d) { G.d = el; G.f = null; G.E = copia(E); di(`${El} ocupó ${FRENTES[q].corto} sin que nadie le saliera al cruce`, false); }
    else {
      const r = resolver(G.E, E, q, 'A', rnd), p = cuantas(G.E) - cuantas(r.A); C.tot.perdidas += p; C.tot.rotas += cuantas(E) - cuantas(r.B); const falta = vacio(); for (const u in UNIDADES) falta[u] = G.E[u] - r.A[u];
      if (r.ganaA) { G.E = { ...r.A, bun: G.E.bun, aa: G.E.aa }; C.res[el] = suma(C.res[el], tropa(r.B)); di(`${El} atacó ${FRENTES[q].corto} y la guarnición aguantó${p ? `. Se perdió ${enPalabras(falta)}` : ' sin perder nada'}`, true); }
      else { C.res[yo] = suma(C.res[yo], tropa(r.A)); G.E = { ...r.B, bun: Math.max(0, G.E.bun - 1), aa: Math.max(0, G.E.aa - 1) }; G.d = el; G.f = null; di(`Mientras tanto ${PAIS[el]} tomó ${FRENTES[q].corto}. Se perdió ${enPalabras(falta)}; el resto se replegó`, false); }
    }
  }
  if (R && !R.solo) {
    if (yo === 'EFE' || R.bio >= 3) C.bio = Math.round(R.bio * 10) / 10; else C.bio = 0;
    if (o?.hecho) { sum += 2; di(`Objetivo cumplido: ${o.texto[0].toLowerCase() + o.texto.slice(1)}`, true); }
    _escuadron(C, R, gana, di);
  }
  if (!C.fin) { sum += 2 * mios(C).length; C.sum[yo] += sum; di(`Recibís ${sum} de suministros`, true); _turno(C, rnd); } else C.fin.turnos = C.turno;
  return { gana, op, frente: k, L };
}
/** La batalla la pelean los oficiales. */
export function delegar(C, k, rnd = Math.random, ayuda = 0) {
  const yo = C.team, el = otro(yo); if (k === 'fortaleza') return resultado(C, k, { solo: true, gana: rnd() < pronostica(C, k) + ayuda ? yo : el }, rnd);
  const def = C.frentes[k].d, p = pronostica(C, k), g = rnd() < p + ayuda, q = g ? p : 1 - p, A = propio(C, k), B = enfrente(C, k), resto = lim(0.1 + 0.6 * q + (rnd() - 0.5) * 0.3, 0.05, 0.85);
  const v = (E, w) => { const de = (n) => { let x = 0; for (let i = 0; i < 2 * n; i++) x += rnd() < (w ? 0.2 + 0.4 * resto : 0.28) ? 1 : 0; return x; }; return { tanque: de(E.tan), explorador: de(E.mot), avion: de(E.avi) }; };
  return resultado(C, k, { solo: true, gana: g ? yo : el, ej: { [yo]: { gana: g, resto: g ? resto : 0, vidas: v(A, g), defiende: def === yo }, [el]: { gana: !g, resto: g ? 0 : resto, vidas: v(B, !g), defiende: def === el } } }, rnd);
}

function _escuadron(C, R, gana, di) {
  const yo = C.team, umbral = Math.max(5, Math.round(((R.quedan0 ?? 200) / C.size) * 0.8)); let peor = null;
  C.esc.forEach((s, i) => {
    const q = s.baja ? C.supl[i] : s, r = R.esc[i]; if (!r) return;
    q.bajas += r.bajas; q.lev += r.lev; q.xp += r.bajas + r.lev * 2 + (gana ? 4 : 1); const v = XP.filter((x) => q.xp >= x).length;
    if (v > q.vet) { q.vet = v; di(yo === 'EFE' ? `${q.n} ascendió a ${GRADOS[yo][v].toLowerCase()}` : `${nombreEsc(yo, q.n)} ahora es ${v === 3 ? GRADOS[yo][v] : GRADOS[yo][v].toLowerCase()}`, true); }
    if (s.baja) { s.baja--; if (!s.baja) { di(`${nombreEsc(yo, s.n)} vuelve al escuadrón`, true); delete C.supl[i]; } } else if (r.muertes >= umbral && r.muertes > (peor?.m ?? 0)) peor = { i, m: r.muertes };
  });
  if (!peor || C.fin) return;
  const s = C.esc[peor.i], n = NOMBRES[yo][C.usados++ % 9] ?? NOMBRES[yo][3]; s.baja = 1; C.supl[peor.i] = { n: C.esc.some((x) => x.n === n) ? NOMBRES[yo][8] : n, xp: 0, vet: 0, bajas: 0, lev: 0 };
  di(`${nombreEsc(yo, s.n)} cayó ${peor.m} veces sin que nadie llegue: pierde una batalla. Entra ${nombreEsc(yo, C.supl[peor.i].n)}`, false);
}
