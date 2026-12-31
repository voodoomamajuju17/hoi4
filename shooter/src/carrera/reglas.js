import { MISIONES, DE_REVANCHA, YO, RIVAL, JEFA } from './misiones.js';
import { ARSENAL, CLASE_ARMAS, MEJORAS, PIEZAS, piezasDe, componer, nombreArma } from '../battle/arsenal.js';
import { UNIDADES, COSTA, MIN_PLAZAS, MAX_PLAZAS, vacio, copia, cuantas } from '../battle/ejercito.js';
import { cieloPara } from '../battle/cielos.js';

/**
 * MODO CARRERA — las reglas. El estado es un objeto simple que se guarda como texto; nada de esto toca la pantalla ni la batalla.
 *   Ocho niveles. El que gana pasa al siguiente. El que pierde juega la revancha de ese tramo (A: 1 y 2, B: 3 y 4, C: 5 y 6, D: 7 y 8):
 *   si la gana sigue de largo, y si la pierde se terminó la campaña. A una misma revancha se va tres veces como mucho.
 *   Se empieza con unos pesos: el arma, las balas y todo lo demás se compra, se junta del piso o se cobra.
 */
export const TOPE_REV = 3;
export const GRADOS = [
  { n: 'Recluta', d: 'Vas donde te dicen y hacés lo que te piden.', p: {} },
  { n: 'Miliciano', d: 'Ya podés usar las armas fijas y manejar una camioneta.', p: { fija: 1, explorador: 1 } },
  { n: 'Cabo', d: 'Te dan un escuadrón: con Z le das órdenes.', p: { fija: 1, explorador: 1, escuadron: 1 } },
  { n: 'Sargento', d: 'Equipás a tu escuadrón y subís a los tanques.', p: { fija: 1, explorador: 1, tanque: 1, escuadron: 1, equipa: 1 } },
  { n: 'Teniente', d: 'Volás, y con M ves el mapa de mando.', p: { fija: 1, explorador: 1, tanque: 1, nave: 1, avion: 1, escuadron: 1, equipa: 1, mando: 1 } },
  { n: 'Capitán', d: 'Todas las unidades te escuchan en el mapa de mando, y pedís artillería.', p: { fija: 1, explorador: 1, tanque: 1, nave: 1, avion: 1, bestia: 1, escuadron: 1, equipa: 1, mando: 1, fuego: 1 } },
  { n: 'Coronel', d: 'Elegís con qué fuerza salís.', p: { fija: 1, explorador: 1, tanque: 1, nave: 1, avion: 1, bestia: 1, escuadron: 1, equipa: 1, mando: 1, fuego: 1, ejercito: 1 } },
  { n: 'Comandante', d: 'El ejército es tuyo: tamaño, unidades y equipo.', p: { fija: 1, explorador: 1, tanque: 1, nave: 1, avion: 1, bestia: 1, escuadron: 1, equipa: 1, mando: 1, fuego: 1, ejercito: 1, equipaTodo: 1 } },
];

/* ------------------------------------------------------------- almacén */

/** Precio de cada arma. El nivel desde el que se consigue sale del rango que pide en la armería. */
export const PRECIO = {
  pistol: 40, pistol_pesada: 95, pistol_auto: 190, rifle: 210, rifle_corto: 250, rifle_pesado: 340, smg: 150, smg_escopeta: 230, lmg: 330, lmg_ligera: 360, lmg_pesada: 520, sniper: 280, sniper_semi: 420, sniper_pesado: 760, launcher: 380, launcher_ligero: 460, launcher_guiado: 820,
};
export const BALA = { pistol: 5, smg: 9, rifle: 12, lmg: 24, sniper: 15, launcher: 28 };          // un cargador, o un cohete
export const desde = (id) => Math.max(1, Math.min(8, Math.ceil((ARSENAL[id]?.rango ?? 1) / 2)));
export const COSAS = {
  fragmentacion: { p: 14, max: 3, nv: 1 }, humo: { n: 'Granada de humo', d: 'Tapa la vista por un rato. Sirve para cruzar.', p: 9, max: 2, nv: 1 }, incendiaria: { p: 24, max: 3, nv: 2 }, aturdidora: { p: 20, max: 3, nv: 3 }, mina: { p: 34, max: 2, nv: 4 }, adhesiva: { p: 60, max: 1, nv: 5 },
};
export const PRENDAS = { mochila: { p: 110, nv: 1 }, placas: { p: 260, nv: 2 }, botas: { p: 170, nv: 2 }, camillero: { p: 200, nv: 3 }, temple: { p: 320, nv: 4 }, tecnico: { p: 420, nv: 5 } };
export const PRECIO_PIEZA = 70;
/** Lo que se le compra al escuadrón (desde sargento) y a todo el ejército (coronel y comandante). */
export const GRUPO = {
  chalecos: { n: 'Chalecos', d: 'Tu escuadrón aguanta un cuarto más de tiros.', p: 240, nv: 4 }, tiro: { n: 'Horas de tiro', d: 'Tu escuadrón apunta y reacciona mejor.', p: 280, nv: 4 }, botiquin: { n: 'Botiquines', d: 'Se levantan entre ellos en la mitad del tiempo.', p: 200, nv: 5 },
};
export const TROPA = {
  fusiles: { n: 'Fusiles nuevos', d: 'Todo el ejército apunta mejor.', p: 520, nv: 7 }, placas: { n: 'Placas para todos', d: 'La infantería aguanta un 15 % más.', p: 620, nv: 7 }, taller: { n: 'Taller de campaña', d: 'Tanques y camionetas con un 20 % más de aguante.', p: 700, nv: 7 }, reserva: { n: 'Pagar doble jornal', d: 'Treinta refuerzos más.', p: 560, nv: 8 },
};
/** Puntos de fuerza por cada lugar del límite de unidades, y lo que vale cada unidad. */
export const VALE = { inf: 2, mot: 3, tan: 5, art: 4, avi: 5, flo: 5, uni: 7 };
export const puntos = (n) => Math.round(n * 3.1);
export const gasta = (E) => Object.keys(UNIDADES).reduce((a, u) => a + (E[u] ?? 0) * VALE[u], 0);

/* -------------------------------------------------------------- estado */

export function nueva({ skill = 'veterano', size = 20 } = {}) {
  return { v: 1, nivel: 1, rev: null, visitas: { A: 0, B: 0, C: 0, D: 0 }, plata: 60, skill, size, armas: [], lleva: { p: -1, s: -1, eq: 'fragmentacion', mej: null }, balas: {}, cosas: {}, prendas: [], pz: {}, grupo: [], tropa: [], esc: [{ n: 'Tuerca', b: 0 }, { n: 'Dos Dedos', b: 0 }, { n: 'Reyes', b: 0 }], plazas: MIN_PLAZAS, ejercito: { ...vacio(), inf: 5, mot: 1, tan: 2 }, tot: { batallas: 0, ganadas: 0, bajas: 0, muertes: 0, volo: 0, plata: 0, tiempo: 0, levantados: 0, revanchas: 0 }, hist: [], insignias: [], fin: null, preso: 0 };
}
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
/** Lee una carrera guardada y la deja en condiciones, o null. */
export function sanear(C) {
  if (!C || C.v !== 1 || !(C.nivel >= 1 && C.nivel <= 8)) return null; const D = { ...nueva(), ...C }; D.visitas = { A: 0, B: 0, C: 0, D: 0, ...C.visitas }; if (D.rev && !MISIONES[D.rev]) D.rev = null;
  D.armas = (C.armas ?? []).filter((a) => ARSENAL[a.id]); for (const k of ['p', 's']) if (!D.armas[D.lleva[k]]) D.lleva[k] = -1; D.plazas = lim(D.plazas ?? MIN_PLAZAS, MIN_PLAZAS, MAX_PLAZAS); D.ejercito = copia(D.ejercito); return D;
}
export const clave = (C) => C.rev ?? C.nivel;
export const mision = (C) => MISIONES[clave(C)];
export const grado = (C) => GRADOS[C.nivel - 1];
export const puedeG = (C, que) => !!grado(C).p[que];

/* ------------------------------------------------------------ comprar */

export const arma = (C, k) => C.armas[C.lleva[k]] ?? null;
const esP = (id) => ['pistol', 'launcher'].includes(ARSENAL[id].base) ? 's' : 'p';
export const mano = esP;
/** Cuántas balas entran de cada familia, con lo que llevás puesto. */
export function cupo(C, base) { const a = [arma(C, 'p'), arma(C, 's')].find((x) => x && ARSENAL[x.id].base === base) ?? C.armas.find((x) => ARSENAL[x.id].base === base); if (!a) return 0; const d = componer(a.id, C.pz[a.id] ?? {}, a.de), m = C.lleva.mej === 'mochila' ? 1.5 : 1; return d.launch ? 1 + Math.round(d.reserve * m) : d.magSize + Math.round(d.reserve * m); }
export const cargador = (C, base) => { const a = [arma(C, 'p'), arma(C, 's')].find((x) => x && ARSENAL[x.id].base === base) ?? C.armas.find((x) => ARSENAL[x.id].base === base); if (!a) return 0; const d = componer(a.id, C.pz[a.id] ?? {}, a.de); return d.launch ? 1 : d.magSize; };
const cobra = (C, p) => { if (C.plata < p) return false; C.plata -= p; return true; };

/** ¿Se puede comprar? Devuelve el precio, o null si ya no hace falta o todavía no hay. */
export function precio(C, que, id) {
  const nv = C.nivel;
  if (que === 'arma') return desde(id) > nv || C.armas.some((a) => a.id === id && a.de === YO) ? null : PRECIO[id];
  if (que === 'bala') return cupo(C, id) > (C.balas[id] ?? 0) ? BALA[id] : null;
  if (que === 'cosa') return COSAS[id].nv > nv || (C.cosas[id] ?? 0) >= COSAS[id].max ? null : COSAS[id].p;
  if (que === 'prenda') return PRENDAS[id].nv > nv || C.prendas.includes(id) ? null : PRENDAS[id].p;
  if (que === 'pieza') { const [a, p] = id.split('/'); return C.pz[a]?.[PIEZAS[p].r] === p ? 0 : PRECIO_PIEZA + 12 * piezasDe(a).findIndex((x) => x.id === p); }
  if (que === 'grupo') return GRUPO[id].nv > nv || C.grupo.includes(id) ? null : GRUPO[id].p;
  if (que === 'tropa') return TROPA[id].nv > nv || C.tropa.includes(id) ? null : TROPA[id].p;
  return null;
}
export function comprar(C, que, id) {
  const p = precio(C, que, id); if (p == null) return false;
  if (que === 'pieza') { const [a, x] = id.split('/'), r = PIEZAS[x].r; C.pzT ??= {}; if (C.pz[a]?.[r] === x) { delete C.pz[a][r]; return true; } const T = (C.pzT[a] ??= []); if (!T.includes(x)) { if (!cobra(C, p)) return false; T.push(x); } (C.pz[a] ??= {})[r] = x; return true; }
  if (!cobra(C, p)) return false;
  if (que === 'arma') { C.armas.push({ id, de: YO }); const k = esP(id); if (C.lleva[k] < 0 || k === 'p') C.lleva[k] = C.armas.length - 1; const b = ARSENAL[id].base; C.balas[b] = Math.max(C.balas[b] ?? 0, cargador(C, b)); }
  else if (que === 'bala') C.balas[id] = Math.min(cupo(C, id), (C.balas[id] ?? 0) + cargador(C, id));
  else if (que === 'cosa') { C.cosas[id] = (C.cosas[id] ?? 0) + 1; if (id !== 'humo') C.lleva.eq = id; }
  else if (que === 'prenda') { C.prendas.push(id); C.lleva.mej = id; } else if (que === 'grupo') C.grupo.push(id); else if (que === 'tropa') C.tropa.push(id);
  return true;
}
export const tienePieza = (C, a, p) => !!C.pzT?.[a]?.includes(p);
/** Lo que te dan por un arma usada. La única que tenés no se vende. */
export const usada = (a) => Math.round(PRECIO[a.id] * (a.de === YO ? 0.5 : 0.35));
export function vender(C, i) { const a = C.armas[i]; if (!a || C.armas.length < 2) return false; C.plata += usada(a); C.armas.splice(i, 1); for (const k of ['p', 's']) if (C.lleva[k] === i) C.lleva[k] = C.armas.findIndex((x) => esP(x.id) === k); else if (C.lleva[k] > i) C.lleva[k]--; return true; }
export function llevar(C, k, i) { if (k === 'eq' || k === 'mej') C.lleva[k] = i; else C.lleva[k] = C.lleva[k] === i && k === 'p' ? -1 : i; }
/** Sin arma y sin plata no se sale: te prestan una. */
export function presta(C) { if (C.armas.length && [arma(C, 'p'), arma(C, 's')].some((a) => a && (C.balas[ARSENAL[a.id].base] ?? 0) > 0)) return false; if (!C.armas.some((a) => a.id === 'pistol')) C.armas.push({ id: 'pistol', de: YO }); if (C.lleva.s < 0 || !(C.balas[ARSENAL[C.armas[C.lleva.s]?.id]?.base] > 0)) C.lleva.s = C.armas.findIndex((a) => a.id === 'pistol'); C.balas.pistol = Math.max(C.balas.pistol ?? 0, 2 * cargador(C, 'pistol')); return true; }

/* ------------------------------------------------------------ ejército */

export const limite = (C) => (C.nivel >= 8 ? C.plazas : Math.min(C.plazas, 12));
export function puedeU(C, u, n) { const E = C.ejercito, m = mision(C).mapa; if (n < 0) return (E[u] ?? 0) > 0; return (E[u] ?? 0) < UNIDADES[u].max && cuantas(E) < limite(C) && gasta(E) + VALE[u] <= puntos(limite(C)) && !(u === 'flo' && !COSTA.has(m)); }
export function ponU(C, u, n) { if (!puedeU(C, u, n)) return false; C.ejercito[u] = (C.ejercito[u] ?? 0) + n; return true; }
export function ponLimite(C, n) { C.plazas = lim(n, MIN_PLAZAS, C.nivel >= 8 ? MAX_PLAZAS : 12); const E = C.ejercito; for (const u of ['uni', 'flo', 'avi', 'art', 'tan', 'mot', 'inf']) while ((cuantas(E) > C.plazas || gasta(E) > puntos(C.plazas)) && E[u] > 0) E[u]--; }

/* ------------------------------------------------------------ encargos */

export const ENCARGO = {
  bajas: { t: (n) => `${n} bajas con tus manos`, v: (R) => R.bajas, p: 9 }, revisar: { t: (n) => `Revisá a ${n} caídos`, v: (R) => R.revisados, p: 10 }, muertes: { t: (n) => `Que no te bajen más de ${n} veces`, v: (R) => R.muertes, max: true, p: 40 },
  fija: { t: (n) => `${n} bajas con un arma fija`, v: (R) => R.fija, p: 14 }, volar: { t: (n) => (n > 1 ? `Volá ${n} vos` : 'Volá uno vos'), v: (R) => R.volo, p: 55 }, levantar: { t: (n) => (n > 1 ? `Levantá a ${n} heridos` : 'Levantá a un herido'), v: (R) => R.levantados, p: 45 },
  capturas: { t: (n) => (n > 1 ? `Estar en la toma de ${n} puntos` : 'Estar en la toma de un punto'), v: (R) => R.capturas, p: 50 }, vehiculos: { t: (n) => (n > 1 ? `Rompé ${n} vehículos` : 'Rompé un vehículo'), v: (R) => R.vehiculos, p: 90 }, torretas: { t: (n) => `Volale ${n} torretas a la Monopoly`, v: (R) => R.torretas, p: 60 }, bomba: { t: () => 'Poné la bomba vos', v: (R) => R.bomba, p: 160 },
};
export function encargos(C, R = null) { const M = mision(C), k = 1 + 0.28 * (C.nivel - 1); return M.encargos.map(([id, n]) => { const X = ENCARGO[id], v = R ? X.v(R) ?? 0 : 0; return { id, n, v, texto: X.t(n), hecho: R ? (X.max ? v <= n : v >= n) : false, max: !!X.max, plata: Math.round((X.max ? X.p : X.p * n) * k / 5) * 5 }; }); }

/* ------------------------------------------------------------- batalla */

const ORDEN = ['recluta', 'veterano', 'elite'];
/** Lo que necesita `war.start` para esta misión. */
export function condiciones(C, adentro = false) {
  const M = mision(C), G = grado(C).p, k = lim(ORDEN.indexOf(C.skill) + Math.round(M.skill ?? 0) - (C.skill === 'recluta' ? 0 : 0), 0, 2), f = C.skill === 'recluta' ? 1.12 : C.skill === 'elite' ? 0.94 : 1, L = C.nivel >= 7 ? limite(C) : 8, esc = Math.max(1, L / MIN_PLAZAS);
  const mio = M.arma && G.ejercito ? { ...copia(C.ejercito) } : M.ej[0] ?? C.ejercito, suyo = { ...M.ej[1] }; if (M.arma) for (const u in UNIDADES) if (suyo[u]) suyo[u] = Math.min(UNIDADES[u].max, Math.round(suyo[u] * esc)); if (suyo.gen) suyo.gen = { id: suyo.gen, n: C.nivel >= 8 ? 3 : 2, ras: [] };
  const eq = equipo(C), chal = C.grupo.includes('chalecos'), tiro = C.grupo.includes('tiro'), tk = M.tk ? [...M.tk] : null; if (tk && C.tropa.includes('reserva')) tk[0] += 30; if (tk && M.arma) { tk[0] = Math.round(tk[0] * esc ** 0.6); tk[1] = Math.round(tk[1] * esc ** 0.6); }
  const size = Math.min(M.size, C.size), van = Math.max(4, Math.round(size * (M.el ?? 1) * (C.skill === 'recluta' ? 0.88 : C.skill === 'elite' ? 1.12 : 1)));
  const cond = {
    carrera: true, vuelta: true, gente: { [RIVAL]: Math.min(20, van) }, ejercito: { [YO]: mio, [RIVAL]: suyo }, defiende: M.casa === 'nosotros' ? YO : RIVAL, cielo: M.cielo && M.cielo !== 'mapa' ? cieloPara(M.cielo, M.mapa) : null, nombres: M.nombres, caudillo: 'son', sinCaudillo: C.nivel < 2 && !C.rev, equipo: eq, nivel: { [YO]: (C.tropa.includes('fusiles') ? 0.88 : 1), [RIVAL]: f },
    permisos: { escuadron: false, ...Object.fromEntries(Object.entries(G).map(([q]) => [q, true])) }, esc: G.escuadron ? C.esc.map((e) => ({ name: e.n, vet: Math.min(3, 1 + (tiro ? 1 : 0) + (e.b >= 25 ? 1 : 0)), dura: chal ? 0.78 : 1 })) : null, medico: C.grupo.includes('botiquin'),
    dura: { [YO]: C.tropa.includes('placas') ? 0.85 : 1, [RIVAL]: M.toma ? 1.05 - 0.31 * (esc - 1) / 1.5 : 1 }, casco: C.tropa.includes('taller') ? { [YO]: 0.83 } : null, entrada: M.entrada, salida: M.salida, titulo: { n: M.n, lugar: M.lugar, hora: M.hora }, charla: M.charla, voz: M.quien ?? M.guia,
    ...(M.pasos ? { mision: { pasos: M.pasos.map((p) => ({ ...p })), tickets: tk, salta: M.entrada.tipo === 'paracaidas', guia: M.guia && !G.escuadron ? { n: M.guia } : null, botin: { plata: 5 + 2 * C.nivel }, cara: JEFA, gana: M.gana, pierde: M.pierde } } : M.toma ? { botin: true, ...(C.tropa.includes('reserva') ? { suma: 30 } : null) } : { fort: RIVAL }),
  };
  // el nivel 5 son dos partes: primero se corre a la fortaleza, y si la abordás seguís adentro (ver `dentro`)
  if (M.caza && !adentro) { Object.assign(cond, { caza: { ...M.corre }, gente: { [YO]: 8, [RIVAL]: 16 }, ejercito: null, fort: null, permisos: {}, esc: null, sinCaudillo: true }); delete cond.defiende; return { map: M.mapa, team: YO, rival: RIVAL, skill: ORDEN[k], size: 8, cond }; }
  if (M.caza) delete cond.defiende; return { map: M.mapa, team: YO, rival: RIVAL, skill: ORDEN[k], size, cond };
}
/** La segunda parte del nivel 5: la misma batalla, ya adentro de la fortaleza. */
/** Cada auto que llega a la rampa trae gente: `autos` son los que quedaron de los ocho. */
export const traen = (autos) => 0.4 + 0.055 * lim(autos, 1, 8);
export function dentro(C, autos = 5) {
  const M = mision(C), o = condiciones(C, true);
  return { ...o, sigue: true, map: 'fortaleza', cond: { ...o.cond, paisaje: 'salar', sab: traen(autos), ejercito: null, gente: { [RIVAL]: Math.round(13 * (C.skill === 'recluta' ? 0.86 : C.skill === 'elite' ? 1.15 : 1)) }, entrada: M.adentro, charla: M.charlaB, titulo: { n: `Adentro de ${M.n.replace(/^La /, 'la ')}`, lugar: M.lugar, hora: '17:05' } } };
}
/** Lo que llevás encima, en el formato que usa la batalla. */
export function equipo(C) {
  const P = arma(C, 'p'), S = arma(C, 's'), defs = {}, slots = [], balas = {}, ids = {}, M = MEJORAS[C.lleva.mej] ?? {};
  for (const a of [P, S]) { if (!a) continue; const b = ARSENAL[a.id].base, d = componer(a.id, C.pz[a.id] ?? {}, a.de); if (a.de !== YO) d.de = a.de; if (M.muni) d.reserve = Math.round(d.reserve * M.muni); defs[b] = d; slots.push(b); balas[b] = C.balas[b] ?? 0; ids[b] = a.id; }
  const cls = P ? Object.keys(CLASE_ARMAS).find((c) => CLASE_ARMAS[c].p.includes(P.id)) : 'asalto';
  return { cls, slots, defs, balas, ids, eq: C.lleva.eq, nades: C.cosas[C.lleva.eq] ?? 0, humos: C.cosas.humo ?? 0, mej: C.lleva.mej, M, acabado: null, arma: P?.id ?? null, de: P?.de ?? null, botin: [] };
}

/* ----------------------------------------------------------- resultado */

export const INSIGNIAS = {
  primera: { n: 'Primera sangre', d: 'Tu primera baja', si: (C) => C.tot.bajas >= 1 }, dinamita: { n: 'Dinamitero', d: 'Volaste cinco cañones', si: (C) => C.tot.volo >= 5 }, camilla: { n: 'Camillero', d: 'Levantaste a diez heridos', si: (C) => C.tot.levantados >= 10 }, ileso: { n: 'Piel de sapo', d: 'Ganaste sin que te bajaran', si: (C, R) => R?.gana && R.muertes === 0 }, cien: { n: 'Cien', d: 'Cien bajas en la campaña', si: (C) => C.tot.bajas >= 100 },
  rico: { n: 'Bolsillos llenos', d: 'Juntaste $3000', si: (C) => C.tot.plata >= 3000 }, vuelta: { n: 'Revancha', d: 'Ganaste una revancha', si: (C) => C.tot.revanchas >= 1 }, limpio: { n: 'De un tirón', d: 'Los Ángeles sin una sola revancha', si: (C) => C.fin?.gana && !Object.values(C.visitas).some(Boolean) },
};
/**
 * Aplica una batalla. R = { gana, bajas, muertes, capturas, levantados, volo, revisados, plata, vehiculos, fija, torretas, bomba, tiempo, equipo, esc:[bajas…] }.
 * Devuelve { gana, L:[{b, t}], plata, sigue, asciende } para el parte.
 */
export function resultado(C, R) {
  const id = clave(C), M = MISIONES[id], n = C.nivel, L = [], T = C.tot; let p = 0; const suma = (x, t, b = 1) => { p += x; L.push({ b, t: x ? `${t}: $${x}` : t }); };
  // lo que volvió de la batalla: balas, granadas y las armas que te trajiste
  const E = R.equipo; if (E) {
    for (const b in E.balas) C.balas[b] = Math.max(0, Math.round(E.balas[b])); if (E.nades != null) C.cosas[E.eq] = Math.max(0, E.nades); if (E.humos != null) C.cosas.humo = Math.max(0, E.humos);
    for (const x of E.botin ?? []) if (!C.armas.some((a) => a.id === x.id && a.de === x.de)) { C.armas.push({ id: x.id, de: x.de }); L.push({ b: 1, t: `Te trajiste: ${nombreArma(x.de, x.id)}` }); }
    if (E.arma) { const i = C.armas.findIndex((a) => a.id === E.arma && a.de === E.de); if (i >= 0) C.lleva.p = i; }
  }
  const O = encargos(C, R); if (R.gana) suma(M.paga, 'La paga'); else suma(Math.round(M.paga * 0.2), 'Algo por el esfuerzo', 0);
  for (const o of O) if (o.hecho && (R.gana || !o.max)) suma(o.plata, o.texto); if (R.plata) suma(R.plata, 'Lo que juntaste'); const jor = Math.round(R.bajas * (1 + 0.35 * n)); if (jor) suma(jor, `${R.bajas} ${R.bajas === 1 ? 'baja' : 'bajas'}`);
  C.plata += p; T.batallas++; if (R.gana) T.ganadas++; T.bajas += R.bajas; T.muertes += R.muertes; T.volo += R.volo ?? 0; T.levantados += R.levantados ?? 0; T.tiempo += R.tiempo ?? 0; T.plata += p; (R.esc ?? []).forEach((b, i) => C.esc[i] && (C.esc[i].b += b));
  C.tropa = C.tropa.filter((x) => x !== 'reserva'); C.hist.push({ id, gana: !!R.gana, bajas: R.bajas, plata: p }); let sigue, asciende = null;
  const pasa = () => { if (n >= 8) return; C.nivel = n + 1; asciende = GRADOS[n]; if (C.nivel >= 7) C.plazas = Math.max(C.plazas, 8); };
  if (!C.rev) {
    if (R.gana) { if (n >= 8) { C.fin = { gana: true }; sigue = 'gano'; } else { pasa(); sigue = 'sube'; } }
    else { const r = DE_REVANCHA[n]; if (C.visitas[r] >= TOPE_REV) { C.fin = { gana: false, por: 'visitas', en: id }; sigue = 'fin'; } else { C.visitas[r]++; C.rev = r; sigue = 'revancha'; } }
  } else if (R.gana) { T.revanchas++; C.rev = null; if (n >= 8) sigue = 'vuelve'; else { pasa(); sigue = 'sube'; } } else { C.fin = { gana: false, por: 'revancha', en: id }; C.rev = null; sigue = 'fin'; }
  for (const k in INSIGNIAS) if (!C.insignias.includes(k) && INSIGNIAS[k].si(C, R)) { C.insignias.push(k); L.push({ b: 1, t: `Insignia: ${INSIGNIAS[k].n}` }); }
  return { gana: !!R.gana, L, plata: p, sigue, asciende, id };
}

