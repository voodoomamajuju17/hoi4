import { WEAPON_DEFS, VARIANT_DEFS } from '../weapons/defs.js';

/**
 * RANGOS Y ARMERÍA — solo datos y reglas; nada de esto toca la pantalla ni la batalla.
 *   La carrera es una sola para todas las facciones: cambia el nombre de los grados y el de las armas, no lo que desbloqueaste.
 *   Los rangos dan armas y equipo; las bajas con un arma dan accesorios para esa familia.
 *   Hay seis chasis por facción (rifle, smg, lmg, sniper, pistol, launcher). Cada arma es un chasis con otros números y otra
 *   forma, así que una facción nueva solo tiene que traer sus seis chasis y sus nombres para tener la armería completa.
 */

/* -------------------------------------------------------------- rangos */

export const RANGOS = {
  EFE: ['Recluta', 'Guardia', 'Guardia primero', 'Cabo', 'Cabo primero', 'Sargento', 'Sargento primero', 'Sargento ayudante', 'Suboficial mayor', 'Subteniente', 'Teniente', 'Capitán', 'Mayor', 'Teniente coronel', 'Coronel', 'Laurel de Bioacero'],
  ASC: ['Unidad auxiliar', 'Unidad', 'Unidad de choque', 'Unidad modelo', 'Nodo', 'Nodo de enlace', 'Delegado de turno', 'Delegado de sección', 'Capataz', 'Supervisor', 'Inspector', 'Planificador', 'Planificador mayor', 'Comisario', 'Comisario general', 'Héroe del Trabajo'],
};
export const MAX_RANGO = 16;
/** Experiencia total para llegar al rango n (1 a 16). */
export const xpDe = (n) => Math.round((900 * Math.pow(n - 1, 1.6)) / 50) * 50;
export const rangoDe = (xp) => { let n = 1; while (n < MAX_RANGO && xp >= xpDe(n + 1)) n++; return n; };
export const nombreRango = (t, n) => (RANGOS[t] ?? RANGOS.EFE)[n - 1];
export const XP_NIVEL = { recluta: 0.75, veterano: 1, elite: 1.3 };
export const XP_FINAL = { gana: 600, pierde: 200, objetivo: 300 };

/* --------------------------------------------------------------- armas */

/** forma: canon (metros que se alarga), grueso (caño), cargador [ancho, alto, largo], y piezas propias del arma. */
export const ARSENAL = {
  rifle: { base: 'rifle', rango: 1, n: { EFE: 'Fusil Lenga-31', ASC: 'Fusil Norma-7' }, d: 'Sirve para todo, a cualquier distancia.' },
  rifle_pesado: {
    base: 'rifle', rango: 3, n: { EFE: 'Fusil Quebracho', ASC: 'Fusil Quinquenal' }, d: 'Pega fuerte de lejos. Patea más y carga 20 tiros.',
    def: { audio: 'ak', rpm: 520, modes: ['auto', 'semi'], magSize: 20, reserve: 140, damage: 46, penetration: 1.4, dropoff: 0.8, maxRange: 520, spreadHip: 2.7, spreadAds: 0.17, spreadPerShot: 0.44, spreadMax: 3.8, adsTime: 0.27, reloadTac: 2.4, reloadEmpty: 3.2, drawTime: 0.7 },
    recoil: { pitch: 0.0132, yaw: 0.003, kickBack: 0.027, kickUp: 0.0105, roll: 0.036, patternLength: 20, patternSeed: 0x9a71 }, forma: { canon: 0.07, grueso: 1.18, cargador: [1.12, 0.8, 1.2] },
  },
  rifle_corto: {
    base: 'rifle', rango: 7, n: { EFE: 'Carabina Calafate', ASC: 'Carabina Cupo' }, d: 'Liviana y rápida, para adentro de las casas. De lejos no llega.',
    def: { rpm: 930, modes: ['auto', 'semi'], magSize: 30, reserve: 240, damage: 27, dropoff: 0.44, maxRange: 260, muzzleVelocity: 760, spreadHip: 1.45, spreadAds: 0.38, adsTime: 0.165, reloadTac: 1.8, reloadEmpty: 2.5, drawTime: 0.42, vel: 1.04 },
    recoil: { pitch: 0.0072, yaw: 0.0031, kickBack: 0.0165, patternSeed: 0x3d11 }, forma: { canon: -0.028, culata: 0.62, cargador: [1, 0.86, 1] },
  },
  smg: { base: 'smg', rango: 1, n: { EFE: 'Subfusil Coihue', ASC: 'Subfusil Turno' }, d: 'Mucha cadencia de cerca.' },
  smg_escopeta: {
    base: 'smg', rango: 2, n: { EFE: 'Escopeta Caldén', ASC: 'Escopeta Prensa' }, d: 'A menos de 15 metros voltea de un tiro. Con T pasa a bala única.',
    def: { audio: 'shotgun', class: 'shotgun', rpm: 175, modes: ['semi'], magSize: 8, reserve: 48, damage: 13, perdigones: 10, cono: 2.1, penetration: 0.3, dropoff: 0.2, maxRange: 70, muzzleVelocity: 390, tracerEvery: 1, spreadHip: 0.8, spreadAds: 0.35, spreadPerShot: 0.5, spreadMax: 2, adsTime: 0.21, adsFov: 0.82, reloadTac: 2.5, reloadEmpty: 3.2, drawTime: 0.6, empuje: 0,
      muni: [{ n: 'Postas', uso: 'un abanico, letal de cerca' }, { n: 'Bala única', uso: 'un solo proyectil, llega más lejos', una: true, dmg: 6.6, caida: 3.2, veh: 1.6 }] },
    recoil: { pitch: 0.03, yaw: 0.005, kickBack: 0.05, kickUp: 0.02, roll: 0.04, freq: 6.5, punch: 0.8, patternLength: 8, patternSeed: 0x77c }, forma: { canon: 0.05, grueso: 1.75, culata: 0.9, cargador: [1.5, 0.72, 1.35] },
  },
  lmg: { base: 'lmg', rango: 1, n: { EFE: 'Ametralladora Alerce', ASC: 'Ametralladora Cadena' }, d: 'Fuego sostenido: 80 tiros sin recargar.' },
  lmg_ligera: {
    base: 'lmg', rango: 4, n: { EFE: 'Ametralladora Ciprés', ASC: 'Ametralladora Relevo' }, d: 'Se mueve casi como un fusil, con 50 tiros.',
    def: { rpm: 800, magSize: 50, reserve: 250, damage: 26, spreadHip: 2.4, spreadAds: 0.34, adsTime: 0.26, reloadTac: 2.6, reloadEmpty: 3.4, drawTime: 0.65, tiembla: 1.25, vel: 1.02 },
    recoil: { pitch: 0.0064, kickBack: 0.0145, patternLength: 50, patternSeed: 0x1be }, forma: { canon: -0.05, culata: 0.75, cargador: [0.86, 0.72, 0.86] },
  },
  lmg_pesada: {
    base: 'lmg', rango: 10, n: { EFE: 'Ametralladora Ombú', ASC: 'Ametralladora Laminadora' }, d: '120 tiros que atraviesan paredes. Pesa: caminás más lento.',
    def: { audio: 'pesada', rpm: 520, magSize: 120, reserve: 240, damage: 38, penetration: 1.8, dropoff: 0.75, maxRange: 520, spreadHip: 4, spreadAds: 0.38, spreadPerShot: 0.17, adsTime: 0.47, reloadTac: 4.6, reloadEmpty: 5.4, drawTime: 1, tiembla: 2, vel: 0.93, blindaje: 1.8 },
    recoil: { pitch: 0.0078, yaw: 0.0032, kickBack: 0.022, patternLength: 120, patternSeed: 0x2ce }, forma: { canon: 0.075, grueso: 1.32, cargador: [1.18, 1.25, 1.25] },
  },
  sniper: { base: 'sniper', rango: 1, n: { EFE: 'Carabina Cóndor', ASC: 'Rifle Teodolito' }, d: 'A cerrojo. Un tiro a la cabeza alcanza.' },
  sniper_semi: {
    base: 'sniper', rango: 5, n: { EFE: 'Fusil Chimango', ASC: 'Rifle Plomada' }, d: 'Semiautomático: diez tiros seguidos, menos daño.',
    def: { rpm: 225, magSize: 10, reserve: 80, damage: 45, dropoff: 0.84, maxRange: 560, cerrojo: false, spreadHip: 3.8, spreadAds: 0.04, spreadPerShot: 0.62, adsTime: 0.27, adsFov: 0.34, reloadTac: 2.3, reloadEmpty: 3, tracerEvery: 2 },
    recoil: { pitch: 0.0175, yaw: 0.0035, kickBack: 0.034, kickUp: 0.013, freq: 7.5, punch: 0.55, patternLength: 10, patternSeed: 0x6b2 }, forma: { canon: -0.11, cargador: [1, 1.2, 1] },
  },
  sniper_pesado: {
    base: 'sniper', rango: 15, n: { EFE: 'Rifle Ñandubay', ASC: 'Rifle Punzón' }, d: 'Antimaterial: voltea de un tiro y agujerea vehículos livianos. Pesadísimo.',
    def: { rpm: 32, magSize: 3, reserve: 18, damage: 125, penetration: 3.5, muzzleVelocity: 1020, dropoff: 0.95, maxRange: 800, spreadHip: 6, adsTime: 0.45, reloadTac: 3.6, reloadEmpty: 4.2, drawTime: 1.1, vel: 0.92, blindaje: 9 },
    recoil: { pitch: 0.058, yaw: 0.007, kickBack: 0.09, kickUp: 0.036, roll: 0.07, freq: 5, punch: 1.4, patternLength: 3, patternSeed: 0x40d }, forma: { canon: 0.1, grueso: 1.5, culata: 1.12, cargador: [1.35, 0.95, 1.3] },
  },
  launcher: { base: 'launcher', rango: 1, n: { EFE: 'Lanzacohetes Puma', ASC: 'Lanzacohetes Martillo' }, d: 'Tres cohetes voltean un tanque.' },
  launcher_ligero: {
    base: 'launcher', rango: 9, n: { EFE: 'Lanzacohetes Zorrino', ASC: 'Lanzacohetes Cuña' }, d: 'Menos carga, pero recarga rápido y llevás nueve.',
    def: { damage: 235, reserve: 8, reloadTac: 1.9, reloadEmpty: 1.9, adsTime: 0.24, drawTime: 0.55, cohete: 1.3 }, recoil: { pitch: 0.02, kickBack: 0.05 }, forma: { canon: -0.1 },
  },
  launcher_guiado: {
    base: 'launcher', rango: 11, n: { EFE: 'Lanzamisiles Aguilucho', ASC: 'Lanzamisiles Plomo Fino' }, d: 'El misil va a donde apuntás mientras vuela. Lento y con tres tiros.',
    def: { damage: 420, reserve: 2, reloadTac: 3.8, reloadEmpty: 3.8, adsTime: 0.42, adsFov: 0.5, cohete: 0.52, guiado: true, vel: 0.95, muni: [{ n: 'Filoguiado', uso: 'dobla hacia la mira' }] }, forma: { grueso: 1.12, piezas: ['guia'] },
  },
  pistol: { base: 'pistol', rango: 1, n: { EFE: 'Pistola Ñire', ASC: 'Pistola Remache' }, d: 'Sale rápido cuando te quedás sin tiros.' },
  pistol_pesada: {
    base: 'pistol', rango: 6, n: { EFE: 'Pistola Espinillo', ASC: 'Pistola Yunque' }, d: 'Dos tiros al pecho y listo. Siete por cargador.',
    def: { audio: 'ak', rpm: 210, magSize: 7, reserve: 35, damage: 56, penetration: 0.9, dropoff: 0.6, spreadAds: 0.32, spreadPerShot: 1, adsTime: 0.19, reloadTac: 1.8, reloadEmpty: 2.4 },
    recoil: { pitch: 0.03, yaw: 0.005, kickBack: 0.022, kickUp: 0.022, patternLength: 7, patternSeed: 0x51a }, forma: { piezas: ['contrapeso'] },
  },
  pistol_auto: {
    base: 'pistol', rango: 13, n: { EFE: 'Pistola Colihue', ASC: 'Pistola Destajo' }, d: 'Automática: vacía 24 tiros en un segundo y medio.',
    def: { rpm: 960, modes: ['auto', 'semi'], magSize: 24, reserve: 120, damage: 20, spreadHip: 3.6, spreadAds: 0.8, spreadPerShot: 0.36, spreadMax: 5.2, reloadTac: 1.7, reloadEmpty: 2.3 },
    recoil: { pitch: 0.0095, yaw: 0.0045, kickBack: 0.0085, kickUp: 0.0075, patternLength: 24, patternSeed: 0x8f3 }, forma: { cargador: [1, 1.7, 1] },
  },
};
export const nombreArma = (t, id) => ARSENAL[id].n[t] ?? ARSENAL[id].n.EFE;

/** Qué puede llevar cada clase en cada mano. */
export const CLASE_ARMAS = {
  asalto: { p: ['rifle', 'rifle_pesado', 'rifle_corto'], s: ['pistol', 'pistol_pesada', 'pistol_auto'] },
  antitanque: { p: ['smg', 'smg_escopeta'], s: ['launcher', 'launcher_ligero', 'launcher_guiado'] },
  apoyo: { p: ['lmg', 'lmg_ligera', 'lmg_pesada'], s: ['pistol', 'pistol_pesada', 'pistol_auto'] },
  tirador: { p: ['sniper', 'sniper_semi', 'sniper_pesado'], s: ['pistol', 'pistol_pesada', 'pistol_auto'] },
};

/* ---------------------------------------------------------- accesorios */

export const RANURAS = { mira: 'Mira', boca: 'Boca', cargador: 'Cargador', agarre: 'Agarre' };
const X = (o, k) => { for (const q in k) o[q] = Math.round(o[q] * k[q] * 1e5) / 1e5; };
/** f(def) cambia los números; aspecto es lo que se ve. */
export const PIEZAS = {
  abierta: { r: 'mira', n: 'Visor abierto', d: 'Apunta más rápido, sin aumento.', f: (d) => { X(d, { adsTime: 0.88 }); d.adsFov = Math.max(d.adsFov, 0.8); } },
  tubo: { r: 'mira', n: 'Punto rojo', d: 'Algo más de aumento, mejor para tirar lejos.', f: (d) => { d.adsFov = Math.min(d.adsFov, 0.7); X(d, { spreadAds: 0.85 }); } },
  x3: { r: 'mira', n: 'Mira de 3 aumentos', d: 'Para tirar de lejos. Tarda más en subir.', f: (d) => { d.scope = true; d.adsFov = 0.4; X(d, { adsTime: 1.2, spreadAds: 0.7 }); } },
  corta: { r: 'mira', n: 'Mira corta', d: 'Menos aumento y sube más rápido.', f: (d) => { d.adsFov = Math.min(0.5, d.adsFov * 1.75); X(d, { adsTime: 0.82 }); } },
  larga: { r: 'mira', n: 'Mira de 10 aumentos', d: 'Para el fondo del mapa. Tarda más en subir.', f: (d) => { d.adsFov = 0.15; X(d, { adsTime: 1.12 }); } },
  silenciador: { r: 'boca', n: 'Silenciador', d: 'Te oyen recién de cerca. Pierde algo de daño y alcance.', f: (d) => { d.suppressed = true; X(d, { damage: 0.93, muzzleVelocity: 0.88, dropoff: 0.88 }); d.recoil.pitch *= 0.95; } },
  compensador: { r: 'boca', n: 'Compensador', d: 'Sube menos y no se va para los costados. Desde la cadera, peor.', f: (d) => { d.recoil.pitch *= 0.85; d.recoil.yaw *= 0.6; X(d, { spreadHip: 1.12 }); } },
  canonlargo: { r: 'boca', n: 'Cañón largo', d: 'Más alcance y precisión. Más pesado de apuntar.', f: (d) => { X(d, { muzzleVelocity: 1.14, spreadAds: 0.8, adsTime: 1.1, maxRange: 1.15 }); d.dropoff += (1 - d.dropoff) * 0.3; } },
  choque: { r: 'boca', n: 'Estrangulador', d: 'Cierra el abanico: rinde más lejos.', f: (d) => { d.cono *= 0.62; d.dropoff = 0.3; } },
  ampliado: { r: 'cargador', n: 'Cargador ampliado', d: 'Un tercio más de tiros. Recarga más lento.', f: (d) => { d.magSize = Math.round(d.magSize * 1.34); X(d, { reloadTac: 1.14, reloadEmpty: 1.14, adsTime: 1.04 }); } },
  rapido: { r: 'cargador', n: 'Cargador rápido', d: 'Recarga un cuarto más rápido. Llevás menos munición.', f: (d) => { X(d, { reloadTac: 0.76, reloadEmpty: 0.78 }); d.reserve = Math.round(d.reserve * 0.8); } },
  vertical: { r: 'agarre', n: 'Empuñadura vertical', d: 'Menos retroceso.', f: (d) => { d.recoil.pitch *= 0.84; d.recoil.kickBack *= 0.86; } },
  angular: { r: 'agarre', n: 'Empuñadura angular', d: 'Apunta y saca el arma más rápido.', f: (d) => { X(d, { adsTime: 0.84, drawTime: 0.8, holsterTime: 0.85 }); } },
  peso: { r: 'agarre', n: 'Contrapeso', d: 'Menos retroceso, un poco más lenta.', f: (d) => { d.recoil.pitch *= 0.82; d.recoil.yaw *= 0.85; X(d, { adsTime: 1.06 }); } },
  laser: { r: 'agarre', n: 'Láser', d: 'Mucha más puntería desde la cadera.', f: (d) => { X(d, { spreadHip: 0.62 }); d.laser = true; } },
  bipode: { r: 'agarre', n: 'Bípode', d: 'Agachado y apuntando, casi no se mueve.', f: (d) => { d.bipode = true; } },
};
/** Accesorios de cada familia, en el orden en que se ganan; BAJAS dice con cuántas. */
export const FAMILIA = {
  rifle: ['abierta', 'vertical', 'silenciador', 'ampliado', 'x3', 'compensador', 'angular', 'rapido', 'laser', 'canonlargo'],
  smg: ['laser', 'silenciador', 'tubo', 'ampliado', 'peso', 'rapido', 'compensador', 'canonlargo'],
  lmg: ['tubo', 'bipode', 'compensador', 'rapido', 'x3', 'laser', 'ampliado', 'canonlargo'],
  sniper: ['corta', 'bipode', 'silenciador', 'rapido', 'larga', 'ampliado'],
  pistol: ['laser', 'ampliado', 'silenciador', 'peso', 'rapido'],
  launcher: [],
};
const NO = { smg_escopeta: ['silenciador', 'compensador', 'canonlargo'], sniper_pesado: ['silenciador'], pistol_auto: ['ampliado'] }, SOLO = { smg_escopeta: ['choque'] };
export const BAJAS = [5, 12, 20, 30, 42, 56, 72, 90, 110, 135];
/** Accesorios que admite un arma: [{ id, bajas }]. */
export function piezasDe(id) {
  const b = ARSENAL[id].base, L = FAMILIA[b].map((p, i) => ({ id: p, bajas: BAJAS[i] })).filter((p) => !NO[id]?.includes(p.id));
  for (const p of SOLO[id] ?? []) L.push({ id: p, bajas: BAJAS[1] }); return L;
}

/* --------------------------------------------------------------- equipo */

export const EQUIPO = {
  fragmentacion: { n: 'Granadas de fragmentación', corto: 'Granadas', n0: 2, rango: 1, d: 'Dos. Estallan a los tres segundos.' },
  incendiaria: { n: 'Granadas incendiarias', corto: 'Incendiarias', n0: 2, rango: 4, d: 'Dos. Prenden fuego el piso por ocho segundos: sirven para cerrar un paso.' },
  aturdidora: { n: 'Granadas de pulso', corto: 'Pulso', n0: 3, rango: 6, d: 'Tres. No matan: dejan sin poder tirar por cinco segundos.' },
  mina: { n: 'Minas antitanque', corto: 'Minas', n0: 2, rango: 8, d: 'Dos. Se dejan en el piso y estallan cuando pasa un vehículo enemigo.' },
  adhesiva: { n: 'Carga adhesiva', corto: 'Carga', n0: 1, rango: 12, d: 'Una. Se pega a los vehículos y hace 480 de daño.' },
};
export const MEJORAS = {
  mochila: { n: 'Mochila', rango: 1, d: 'La mitad más de munición y una granada extra.', muni: 1.5, granadas: 1 },
  placas: { n: 'Placas', rango: 2, d: 'Recibís 14 % menos de daño. Corrés un poco más lento.', dano: 0.86, vel: 0.96 },
  botas: { n: 'Botas livianas', rango: 5, d: 'Te movés 8 % más rápido.', vel: 1.08 },
  camillero: { n: 'Camillero', rango: 7, d: 'Levantás heridos en la mitad del tiempo.', auxilio: 2 },
  temple: { n: 'Temple', rango: 10, d: 'Los tiros que te pasan cerca casi no te mueven la mira.', temple: 0.25 },
  tecnico: { n: 'Técnico', rango: 14, d: 'La habilidad de tu clase vuelve un tercio más rápido.', cd: 0.67 },
};
export const ACABADOS = {
  propio: { n: 'De fábrica', rango: 1 },
  nocturno: { n: 'Nocturno', rango: 8, color: 0x4a5058, rug: 1.25 },
  condecorado: { n: 'Condecorado', rango: 16, color: 0xffc26a, rug: 0.62 },
};

/** Lo que da cada rango: [{ tipo, id }]. */
export function premios(n) {
  const L = [], ve = (T, tipo) => { for (const k in T) if (T[k].rango === n) L.push({ tipo, id: k }); };
  ve(ARSENAL, 'arma'); ve(EQUIPO, 'equipo'); ve(MEJORAS, 'mejora'); ve(ACABADOS, 'acabado'); return L;
}
export const nombrePremio = (t, p) => (p.tipo === 'arma' ? nombreArma(t, p.id) : { equipo: EQUIPO, mejora: MEJORAS, acabado: ACABADOS }[p.tipo][p.id].n + (p.tipo === 'acabado' ? ' (acabado)' : ''));

/* -------------------------------------------------------------- carrera */

export function carreraNueva() {
  return { v: 1, xp: 0, bajas: {}, kit: Object.fromEntries(Object.entries(CLASE_ARMAS).map(([c, a]) => [c, { p: a.p[0], s: a.s[0], eq: 'fragmentacion', mej: 'mochila' }])), pz: {}, ac: 'propio', tot: { batallas: 0, ganadas: 0, bajas: 0 } };
}
export const rango = (C) => rangoDe(C.xp);
export const tieneArma = (C, id) => rango(C) >= ARSENAL[id].rango;
export const tienePieza = (C, id, p) => { const q = piezasDe(id).find((x) => x.id === p); return !!q && (C.bajas[ARSENAL[id].base] ?? 0) >= q.bajas; };

/** Lee una carrera guardada y descarta lo que ya no exista o no esté ganado. */
export function sanear(C) {
  const N = carreraNueva(); if (!C || C.v !== 1) return N;
  const R = { ...N, xp: Math.max(0, +C.xp || 0), tot: { ...N.tot, ...C.tot } }, n = rango(R);
  for (const b in FAMILIA) if (C.bajas?.[b] > 0) R.bajas[b] = +C.bajas[b];
  for (const c in N.kit) {
    const k = C.kit?.[c] ?? {}, d = N.kit[c];
    R.kit[c] = { p: CLASE_ARMAS[c].p.includes(k.p) && ARSENAL[k.p].rango <= n ? k.p : d.p, s: CLASE_ARMAS[c].s.includes(k.s) && ARSENAL[k.s].rango <= n ? k.s : d.s, eq: EQUIPO[k.eq]?.rango <= n ? k.eq : d.eq, mej: MEJORAS[k.mej]?.rango <= n ? k.mej : d.mej };
  }
  for (const a in ARSENAL) for (const q in RANURAS) { const p = C.pz?.[a]?.[q]; if (p && PIEZAS[p]?.r === q && tienePieza(R, a, p)) (R.pz[a] ??= {})[q] = p; }
  if (ACABADOS[C.ac]?.rango <= n) R.ac = C.ac;
  return R;
}

/** Suma experiencia. Devuelve los rangos nuevos (normalmente ninguno). */
export function sumarXp(C, x) { const a = rango(C); C.xp += Math.max(0, Math.round(x)); const b = rango(C); return Array.from({ length: b - a }, (_, i) => a + 1 + i); }
/** Anota una baja con la familia `base`. Devuelve el accesorio que se ganó, si hubo. */
export function sumarBaja(C, base) { const n = (C.bajas[base] = (C.bajas[base] ?? 0) + 1), i = BAJAS.indexOf(n); return i >= 0 ? FAMILIA[base][i] ?? null : null; }

/* ---------------------------------------------------------------- armado */

const BASES = { ...WEAPON_DEFS, ...VARIANT_DEFS };
/** Los números y el aspecto finales de un arma con sus accesorios. */
export function componer(id, pz = {}, team = 'EFE') {
  const A = ARSENAL[id], B = BASES[A.base], d = { ...B, ...A.def, recoil: { ...B.recoil, ...A.recoil }, arma: id, label: nombreArma(team, id) }, F = A.forma ?? {};
  const f = (d.forma = { canon: F.canon ?? 0, grueso: F.grueso ?? 1, culata: F.culata ?? 1, cargador: F.cargador ? [...F.cargador] : [1, 1, 1], piezas: [...(F.piezas ?? [])], mira: null });
  for (const q in RANURAS) {
    const p = pz[q]; if (!p) continue; PIEZAS[p].f(d);
    if (p === 'canonlargo') f.canon += 0.055; else if (p === 'ampliado') f.cargador[1] *= 1.3; else if (q === 'mira') { if (A.base !== 'sniper') f.mira = p; } else if (p === 'rapido') f.piezas.push('tirador'); else f.piezas.push(p);
  }
  d.cycleTime = 60 / d.rpm; return d;
}

/** Lo que lleva una clase: { slots:[chasis…], defs:{chasis: def}, eq, mej, acabado }. Sin carrera, lo de siempre. */
export function armado(C, cls, team) {
  const K = C?.kit[cls] ?? { p: CLASE_ARMAS[cls].p[0], s: CLASE_ARMAS[cls].s[0], eq: 'fragmentacion', mej: null }, L = [K.p, K.s], defs = {}, M = MEJORAS[K.mej] ?? {};
  for (const id of L) { const d = componer(id, C?.pz[id], team); if (M.muni) d.reserve = Math.round(d.reserve * M.muni); defs[ARSENAL[id].base] = d; }
  return { slots: L.map((id) => ARSENAL[id].base), defs, eq: K.eq, mej: K.mej, M, acabado: ACABADOS[C?.ac ?? 'propio'] };
}

/** Barras de la ficha, de 0 a 1. */
const n01 = (x, a, b) => Math.max(0.03, Math.min(1, (x - a) / (b - a)));
export function barras(d) {
  const dmg = d.damage * (d.perdigones ?? 1), L = d.launch;
  return [
    ['Daño', L ? n01(dmg, 0, 440) : n01(Math.sqrt(dmg), 3.2, 11.6)], ['Cadencia', L ? n01(60 / d.reloadTac, 8, 36) : n01(Math.sqrt(d.rpm), 0, 32)],
    ['Precisión', n01(-Math.log(d.spreadAds + (d.cono ?? 0) * 0.6 + 0.012), -0.6, 3.7)], ['Alcance', L ? n01(95 * (d.cohete ?? 1), 20, 140) : n01(d.dropoff * Math.sqrt(d.maxRange), 0, 26)],
    ['Control', n01(-Math.log(d.recoil.pitch * Math.pow(Math.min(d.rpm, 900) / 600, 0.35)), 2.7, 5.4)], ['Manejo', n01(-(d.adsTime * 2 + d.reloadTac * 0.12 + d.drawTime * 0.3), -2, -0.65)],
  ];
}
