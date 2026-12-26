import { MAPS } from './maps.js';

/**
 * CAMPAÑA — la guerra por Magallanes. Acá están solo las reglas: el estado es un objeto simple que se guarda como texto,
 * y nada de esto toca la pantalla ni la batalla.
 *   Tres frentes y la Dialéctica. En cada turno peleás una batalla; mientras tanto el rival puede atacar otro frente.
 *   Lo que pasa en una batalla pesa en la siguiente: refuerzos, puntos tomados, Bioacero, Cómputo, vehículos y tu escuadrón.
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
export const COMPRAS = {
  refuerzos: { n: 'Refuerzos', costo: 2, d: '40 refuerzos más para esta batalla' },
  tanque: { n: 'Otro tanque', costo: 2, d: 'Un tanque más en tu base' },
  artilleria: { n: 'Artillería', costo: 2, d: 'Tres andanadas; se piden desde la rueda de órdenes' },
  reparar: { n: 'Reparar', costo: 1, d: 'Vuelven el avión, la nave o el tanque que te falta' },
  sabotear: { n: 'Cortar su abastecimiento', costo: 3, d: 'El rival empieza con 35 refuerzos menos' },
  entrenar: { n: 'Adiestramiento', costo: 4, d: 'Los tuyos apuntan y reaccionan mejor por el resto de la guerra' },
  fortificar: { n: 'Fortificar', costo: 2, d: 'Si lo atacan, la guarnición aguanta mejor y empezás con un punto más' },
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
    v: 1, team, skill, size, turno: 0, etapa: 'guerra', fin: null,
    frentes: { estrecho: { d: null, f: null, fort: 0 }, paso: { d: 'EFE', f: null, fort: 0 }, punta: { d: 'ASC', f: null, fort: 0 } },
    res: { EFE: 60, ASC: 60 }, sum: 3, sin: { EFE: {}, ASC: {} }, bio: 0, ent: 0, compra: {}, usados: 3,
    esc: ORDEN.map((cls, i) => ({ n: NOMBRES[team][i], cls, xp: 0, vet: 0, bajas: 0, lev: 0, baja: 0 })), supl: {},
    tot: { batallas: 0, ganadas: 0, bajas: 0, levantados: 0, tiempo: 0 },
  };
  _turno(C, rnd); return C;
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

function _turno(C, rnd) {
  const yo = C.team, el = otro(yo), a = mios(C).length, b = mios(C, el).length; C.turno++; C.compra = {}; C.amenaza = null; C.plan = null;
  C.etapa = a === 3 ? 'final' : b === 3 ? 'ultima' : 'guerra';
  if (C.etapa === 'guerra') {
    const L = IDS.filter((k) => C.frentes[k].d !== el);
    if (C.turno === 1) C.amenaza = 'estrecho'; else if (rnd() < 0.88) C.amenaza = L[(rnd() * L.length) | 0];
    if (C.turno > 1 && rnd() < 0.25 + 0.18 * b) C.plan = ['refuerzos', 'tanque', 'reparar'][(rnd() * (Object.values(C.sin[el]).some(Boolean) ? 3 : 2)) | 0];
  } else if (rnd() < 0.35) C.plan = 'refuerzos';
  C.obj = {}; for (const k in operaciones(C)) C.obj[k] = _objetivo(C, k, rnd);
}

/* ---------------------------------------------------------- objetivos */

const OBJ = {
  avion: { t: () => 'Derribá su avión', n: 1, v: (R) => R.mios.avion ?? 0 },
  tanque: { t: () => 'Destruí 2 tanques con tu escuadrón', n: 2, v: (R) => R.mios.tanque ?? 0 },
  puntos: { t: () => 'Tomá 3 puntos', n: 3, v: (R) => R.caps },
  salas: { t: () => 'Tomá 2 salas', n: 2, v: (R) => R.caps },
  bajas: { t: () => 'Hacé 15 bajas', n: 15, v: (R) => R.bajas },
  levantar: { t: (C) => (C.team === 'EFE' ? 'Levantá a 3 compañeros' : 'Repará a 3 compañeros'), n: 3, v: (R) => R.lev },
  clave: { t: (C, k) => `Terminá con el ${C.team === 'EFE' && FRENTES[k].vivero ? 'vivero' : 'datacenter'} en tus manos`, n: 1, v: (R, C, k) => (R.clave?.[C.team === 'EFE' && FRENTES[k].vivero ? 'vivero' : 'datacenter'] === C.team ? 1 : 0) },
};
function _objetivo(C, k, rnd) { const L = k === 'fortaleza' ? ['bajas', 'levantar', ...(C.team === 'EFE' ? ['salas'] : [])] : ['tanque', 'puntos', 'bajas', 'levantar', 'clave']; if (k !== 'fortaleza' && !C.sin[otro(C.team)].avion) L.push('avion'); return L[(rnd() * L.length) | 0]; }
/** Objetivo extra de un frente y cuánto lleva: { texto, van, n, hecho }. */
export function objetivo(C, k, R) { const o = OBJ[C.obj[k]]; if (!o) return null; const van = R ? Math.min(o.n, o.v(R, C, k)) : 0; return { texto: o.t(C, k), van, n: o.n, hecho: van >= o.n }; }

/* ------------------------------------------------------------- compras */

const LISTA = { fortaleza: ['refuerzos', 'infiltrar', 'trampas', 'entrenar'], abierto: ['refuerzos', 'tanque', 'artilleria', 'reparar', 'sabotear', 'entrenar'] };
export function mercado(C, k) {
  const op = operaciones(C)[k]; if (!op) return C.frentes[k]?.d === C.team && !C.fin ? ['fortificar'] : [];
  const falta = Object.values(C.sin[C.team]).some(Boolean);
  return LISTA[k === 'fortaleza' ? k : 'abierto'].filter((c) => (c !== 'reparar' || falta) && (c !== 'entrenar' || C.ent < 3 || C.compra.entrenar) && (k !== 'fortaleza' || c !== 'refuerzos' || C.team === 'EFE') && (c !== 'infiltrar' || C.team === 'EFE') && (c !== 'trampas' || C.team === 'ASC'));
}
/** Compra o devuelve. Lo de la batalla se decide recién al salir. */
export function comprar(C, que, k) {
  const c = COMPRAS[que].costo;
  if (que === 'fortificar') { const F = C.frentes[k]; if (F.fort === 2) { F.fort = 0; C.sum += c; return true; } if (F.fort || C.sum < c) return false; F.fort = 2; C.sum -= c; return true; }   // 2: recién pagado, se puede devolver
  if (C.compra[que]) { delete C.compra[que]; C.sum += c; return true; }
  if (C.sum < c) return false; C.compra[que] = 1; C.sum -= c; return true;
}
export const comprado = (C, que, k) => (que === 'fortificar' ? C.frentes[k].fort > 0 : !!C.compra[que]);

/* ------------------------------------------- condiciones de la batalla */

export const refuerzosDe = (C, t) => {
  let n = 140 + C.res[t]; if (t === C.team) { if (C.compra.refuerzos) n += 40; } else { if (C.plan === 'refuerzos') n += 30; if (C.compra.sabotear) n -= 35; } return Math.round(n);
};
/** Cuánto aguanta un frente sin vos. */
export function aguante(C, k) {
  const F = C.frentes[k], yo = C.team, el = otro(yo); if (!F.d) return 0.22;
  return lim(0.5 + Math.max(0, C.turno - 5) * 0.04 + (F.fort ? 0.28 : 0) + (C.res[yo] - C.res[el]) / 260 + (mios(C, el).length < 2 ? 0.1 : 0), 0.12, 0.92);
}

/** Con qué arranca la batalla. `porque` son las líneas que se muestran antes de salir. */
export function condiciones(C, k) {
  const yo = C.team, el = otro(yo), op = operaciones(C)[k], P = [], di = (t, b) => P.push({ t, b }), K = { frente: k, op, nivel: { [yo]: 1 - 0.08 * (C.ent + (C.compra.entrenar ? 1 : 0)), [el]: Math.max(0.88, 1 - 0.02 * (C.turno - 1)) } };
  K.esc = C.esc.map((s, i) => { const q = s.baja ? C.supl[i] : s; return { name: nombreEsc(yo, q.n), cls: s.cls, vet: q.vet }; });
  if (k === 'fortaleza') {
    const m = lim(1 + (C.res.EFE - 60) / 300, 0.86, 1.12) * (yo === 'EFE' ? (C.compra.refuerzos ? 1.16 : 1) : C.plan === 'refuerzos' ? 1.1 : 1) * (C.compra.trampas ? 0.84 : 1) * (yo === 'ASC' && C.etapa === 'final' ? 0.84 : 1);        // el último asalto lo hacen con lo que les queda
    K.sab = m; if (C.compra.infiltrar) K.sala = 2; K.bio = Math.min(8, C.bio); K.tiempo = null;
    di(`${yo === 'EFE' ? 'Entrás' : 'El Imperio entra'} con ${m >= 1.03 ? 'más' : m <= 0.97 ? 'menos' : 'los'} refuerzos ${m >= 1.03 || m <= 0.97 ? 'que lo normal' : 'de siempre'}`, yo === 'EFE' ? m >= 1 : m <= 1);
    if (K.sala != null) di('La sala de Cápsulas ya es tuya', true);
    if (K.bio >= 1) di(`El Imperio llega con ${K.bio.toFixed(0)} de Bioacero`, yo === 'EFE');
    return { K, P };
  }
  const F = C.frentes[k], M = MAPS.find((m) => m.id === k), def = F.d ?? null, atk = def && otro(def);
  K.tickets = { [yo]: refuerzosDe(C, yo), [el]: refuerzosDe(C, el) }; K.gracia = 60;
  di(`Refuerzos: ${K.tickets[yo]} contra ${K.tickets[el]}`, K.tickets[yo] >= K.tickets[el]);
  // puntos: el dueño conserva los de su lado y el que ataca, los que tenía cuando terminó la batalla anterior
  K.duenos = M.flags.map(() => null);
  if (def) {
    const B = M.bases[def === 'EFE' ? 'oeste' : 'este'], L = M.flags.map((f, i) => [Math.hypot(f.x - B.x, f.z - B.z), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    L.slice(0, F.fort ? 4 : 3).forEach((i) => (K.duenos[i] = def)); let n = 0;
    for (const i of [...L].reverse()) if (F.f?.[i] === atk && n < 2 && !K.duenos[i]) { K.duenos[i] = atk; n++; }
    const a = K.duenos.filter((d) => d === yo).length, b = K.duenos.filter((d) => d === el).length;
    di(`Puntos al empezar: ${a} tuyos, ${b} del rival`, a >= b);
  }
  const viv = IDS.filter((q) => FRENTES[q].vivero && C.frentes[q].d === 'EFE').length, dc = mios(C, 'ASC').length;
  K.bio = Math.min(8, Math.round((C.bio * 0.5 + viv * 1.8) * 10) / 10); K.comp = 0.92 + 0.07 * dc;
  if (yo === 'EFE') di(viv ? `Bioacero de entrada: ${K.bio.toFixed(1)}, por ${viv === 2 ? 'los dos viveros' : 'el vivero'}` : 'Sin viveros: arrancás casi sin Bioacero', viv > 0);
  else di(viv ? `El Imperio arranca con ${K.bio.toFixed(1)} de Bioacero` : 'El Imperio no tiene viveros', viv === 0);
  if (dc !== 1) di(dc ? `${dc} datacenters: ${yo === 'ASC' ? 'tenés' : 'la Comuna tiene'} Cómputo de sobra` : `${yo === 'ASC' ? 'Sin' : 'La Comuna está sin'} datacenters: Cómputo corto`, (dc > 1) === (yo === 'ASC'));
  K.veh = {};
  for (const t of [yo, el]) {
    const mio = t === yo, S = mio && C.compra.reparar ? {} : !mio && C.plan === 'reparar' ? {} : C.sin[t], v = (K.veh[t] = { avion: !S.avion, nave: !S.nave, tanque: (S.tanque ? -1 : 0) + (mio ? (C.compra.tanque ? 1 : 0) : C.plan === 'tanque' ? 1 : 0) });
    if (!v.avion) di(mio ? 'Tu avión está en reparación' : 'Su avión no sale: lo derribaste', !mio);
    if (!v.nave && FRENTES[k].nave) di(mio ? 'Tu nave está en reparación' : 'Se quedaron sin nave', !mio);
    if (v.tanque < 0) di(mio ? 'Tenés un tanque menos' : 'Tienen un tanque menos', !mio); else if (v.tanque > 0) di(mio ? 'Tenés un tanque más' : 'Trajeron un tanque más', mio);
  }
  if (C.plan === 'refuerzos') di(`Le llegaron refuerzos ${A[el]}`, false);
  if (C.compra.artilleria) { K.tiros = 3; di('Tres andanadas de artillería', true); }
  return { K, P };
}

/* ------------------------------------------------------- consecuencias */

/**
 * Aplica una batalla. R = { gana, flags:[dueño…], quedan:{EFE,ASC}, bio, mios:{avion,tanque,nave}, propio:{…}, caps, bajas, lev, tiempo, clave, esc:[{bajas, lev, muertes}] }.
 * Devuelve el parte: { gana, titulo, L:[{ t, b }] }, con b true si es bueno, false si es malo.
 */
export function resultado(C, k, R, rnd = Math.random) {
  const yo = C.team, el = otro(yo), op = operaciones(C)[k], gana = R.gana === yo, L = [], di = (t, b = null) => L.push({ t, b }), F = C.frentes[k], ini = k === 'fortaleza' ? null : { [yo]: refuerzosDe(C, yo), [el]: refuerzosDe(C, el) }, o = objetivo(C, k, R);
  C.tot.batallas++; C.tot.ganadas += gana; C.tot.bajas += R.bajas; C.tot.levantados += R.lev; C.tot.tiempo += R.tiempo ?? 0;
  if (C.compra.entrenar) C.ent++;
  for (const q of IDS) if (C.frentes[q].fort === 2) C.frentes[q].fort = 1;
  let sum = gana ? 3 : 1;
  // el territorio
  if (k === 'fortaleza') {
    if (op === 'asalto') { if (gana) { C.fin = { gana: true }; di('La Dialéctica voló en pedazos', true); } else { const q = IDS[(rnd() * 3) | 0]; C.frentes[q] = { d: el, f: null, fort: 0 }; di(`El asalto fracasó y la Comuna contraatacó: perdiste ${FRENTES[q].corto}`, false); } }
    else if (!gana) { C.fin = { gana: false }; di('El Imperio voló la Dialéctica', false); }
    else if (C.etapa === 'final') { C.fin = { gana: true }; di('La Dialéctica aguantó el último asalto', true); }
    else { C.frentes.estrecho = { d: yo, f: null, fort: 0 }; di('El asalto se quebró. Con el contraataque recuperaste el Estrecho', true); }
  } else {
    if (gana) { di(op === 'defender' ? `${FRENTES[k].nombre} sigue en tus manos` : `Tomaste ${FRENTES[k].corto}`, true); F.d = yo; }
    else if (op === 'atacar') di(`${FRENTES[k].nombre} sigue en manos ${DE[el]}`, false);
    else if (op === 'cabeza') { C.fin = { gana: false }; di('No quedó dónde desembarcar', false); }
    else { F.d = el; di(`Perdiste ${FRENTES[k].corto}`, false); }
    F.f = R.flags; F.fort = 0;
  }
  // el rival, en otro lado
  if (!C.fin && C.amenaza && C.amenaza !== k) {
    const q = C.amenaza, G = C.frentes[q], ok = rnd() < aguante(C, q), libre = !G.d;
    if (ok) di(libre ? `${FRENTES[q].nombre} sigue en disputa` : `${PAIS[el][0].toUpperCase() + PAIS[el].slice(1)} atacó ${FRENTES[q].corto} y la guarnición aguantó`, true);
    else { G.d = el; G.f = null; di(`Mientras tanto ${PAIS[el]} tomó ${FRENTES[q].corto}`, false); }
    G.fort = 0;
  }
  // tropa
  if (ini) for (const t of [yo, el]) { const g = 1 - lim(R.quedan[t] / ini[t], 0, 1); C.res[t] = Math.round(lim(C.res[t] - 26 * g + 8 * mios(C, t).length + (R.gana === t ? 5 : 0), 25, 125)); }
  else C.res[gana ? el : yo] = Math.max(25, C.res[gana ? el : yo] - 25);
  // fierros: cuentan los que rompió el escuadrón del jugador y los que perdió él
  const antes = C.sin; C.sin = { EFE: {}, ASC: {} };
  if (k !== 'fortaleza') {
    const m = R.mios, p = R.propio, E = C.sin[el], Y = C.sin[yo];
    if (m.avion) { E.avion = 1; di('Derribaste su avión: no sale en la próxima', true); }
    if ((m.nave ?? 0) >= 2) { E.nave = 1; di('Se quedaron sin naves para la próxima', true); }
    if ((m.tanque ?? 0) >= 2) { E.tanque = 1; di('Les rompiste los tanques: en la próxima traen uno menos', true); }
    if (p.avion) { Y.avion = 1; di('Perdiste tu avión: hay que repararlo', false); }
    if ((p.nave ?? 0) >= 2) { Y.nave = 1; di('Perdiste las naves: hay que repararlas', false); }
    if ((p.tanque ?? 0) >= 2) { Y.tanque = 1; di('Perdiste demasiados tanques: en la próxima tenés uno menos', false); }
  } else C.sin = antes;
  if (yo === 'EFE' || R.bio >= 3) C.bio = Math.round(R.bio * 10) / 10; else C.bio = 0;
  // objetivo y suministros
  if (o?.hecho) { sum += 2; di(`Objetivo cumplido: ${o.texto[0].toLowerCase() + o.texto.slice(1)}`, true); }
  // el escuadrón
  _escuadron(C, R, gana, di);
  if (!C.fin) { sum += mios(C).length; C.sum = Math.min(14, C.sum + sum); di(`Recibís ${sum} de suministros`, true); _turno(C, rnd); } else C.fin.turnos = C.turno;
  return { gana, op, frente: k, L };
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
