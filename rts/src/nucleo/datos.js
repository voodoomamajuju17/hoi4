/**
 * Números del juego. Las tablas de balance son las de plan/simulador/datos.mjs, copiadas tal cual:
 * si cambia una, tiene que cambiar la otra. La excepción, hasta que estén las tablas nuevas (pocas unidades, obreros y etapas): el tanque
 * vale, aguanta y pega el doble que en el plan, para que haya pocos y cada uno pese. Más abajo está lo que el simulador no necesitaba (cuerpo, giro, proyectiles).
 */
export const RITMO = 20;                       // segundos de fabricación por cada 1000 créditos
export const CAJA = { ataca: 8000, defiende: 2000, capital: 5000, anarquia: 1000, suelta: 10000 };   // créditos de arranque; el que defiende ya tiene la base puesta
export const COSE = { carga: 1000, ritmo: 40, descarga: 6 };   // cosechadora: créditos por viaje, créditos por segundo cargando, segundos en la rampa
export const REBROTE = 2;                      // créditos por segundo que rebrota cada campo
export const FABRICA_EXTRA = 0.8;              // cada fábrica de más multiplica el tiempo por esto
export const ENERGIA_BAJA = [0.5, 0.8];        // piso y techo de la velocidad de producción con apagón

/* arma -> blindaje, en % */
export const CONTRA = {
  //            inf  lig  pes  aire edif def
  bala:       { inf: 100, lig: 35, pes: 5, aire: 35, edif: 15, def: 10 },
  perforante: { inf: 30, lig: 100, pes: 100, aire: 0, edif: 45, def: 45 },
  cohete:     { inf: 10, lig: 50, pes: 110, aire: 90, edif: 35, def: 35 },
  explosivo:  { inf: 80, lig: 50, pes: 35, aire: 0, edif: 110, def: 110 },
  antiaereo:  { inf: 40, lig: 30, pes: 10, aire: 100, edif: 5, def: 5 },
};
/* cola: inf cuartel, veh fábrica, air pista */
export const UNI = {
  fus: { n: 'Fusilero', cola: 'inf', $: 100, hp: 90, bl: 'inf', arma: 'bala', dmg: 11, cd: 1, ran: 26, v: 4.2, aire: 1 },
  at:  { n: 'Antitanque', cola: 'inf', $: 250, hp: 90, bl: 'inf', arma: 'cohete', dmg: 90, cd: 3, ran: 36, v: 3.8, aire: 1 },
  ing: { n: 'Ingeniero', cola: 'inf', $: 400, hp: 60, bl: 'inf', arma: null, dmg: 0, cd: 1, ran: 0, v: 4 },
  exp: { n: 'Explorador', cola: 'veh', $: 450, hp: 300, bl: 'lig', arma: 'bala', dmg: 12, cd: 0.25, ran: 30, v: 11, aire: 1 },
  tan: { n: 'Tanque', cola: 'veh', $: 1500, hp: 900, bl: 'pes', arma: 'perforante', dmg: 150, cd: 2, ran: 36, v: 6 },
  art: { n: 'Artillería', cola: 'veh', $: 900, hp: 180, bl: 'lig', arma: 'explosivo', dmg: 80, cd: 5, ran: 68, min: 25, area: 5, v: 4.5, pide: 'radar' },
  cos: { n: 'Cosechadora', cola: 'veh', $: 900, hp: 900, bl: 'pes', arma: null, dmg: 0, cd: 1, ran: 0, v: 5.5 },
  nav: { n: 'Nave', cola: 'air', $: 1100, hp: 550, bl: 'aire', arma: 'cohete', dmg: 90, cd: 1.6, ran: 34, v: 16, pide: 'pista' },
  bes: { n: 'Bestia', cola: null, $: 4500, hp: 3800, bl: 'pes', arma: 'perforante', dmg: 330, cd: 2.4, ran: 40, area: 5, v: 5 },
};
export const EDI = {
  patio:  { n: 'Patio de obras', $: 2500, e: 0, hp: 3600, r: 9 },
  usina:  { n: 'Usina', $: 600, e: 100, hp: 1200, r: 6 },
  refi:   { n: 'Refinería', $: 1600, e: -30, hp: 2000, r: 8, pide: ['usina'] },
  cuartel:{ n: 'Cuartel', $: 400, e: -10, hp: 1300, r: 5, pide: ['usina'] },
  fabrica:{ n: 'Fábrica', $: 1600, e: -30, hp: 2200, r: 8, pide: ['refi', 'cuartel'] },
  radar:  { n: 'Radar', $: 700, e: -40, hp: 1200, r: 5, pide: ['refi'] },
  pista:  { n: 'Pista', $: 900, e: -20, hp: 1300, r: 9, pide: ['radar'] },
  lab:    { n: 'Laboratorio', $: 1200, e: -60, hp: 1200, r: 6, pide: ['fabrica', 'radar'] },
  super:  { n: 'Superarma', $: 2500, e: -100, hp: 2000, r: 8, pide: ['lab'] },
  nido:   { n: 'Nido', $: 400, e: 0, hp: 800, r: 3, def: 1, pide: ['cuartel'], arma: 'bala', dmg: 14, cd: 0.25, ran: 36, aire: 1 },
  canon:  { n: 'Cañón', $: 900, e: -30, hp: 1200, r: 3, def: 1, pide: ['cuartel'], arma: 'perforante', dmg: 150, cd: 2, ran: 48 },
  fuerte: { n: 'Fortaleza', $: 5000, e: 0, hp: 9000, r: 14, def: 1, arma: 'perforante', dmg: 260, cd: 2, ran: 55, unico: 1 },
  anti:   { n: 'Antiaérea', $: 700, e: -25, hp: 700, r: 3, def: 1, pide: ['cuartel'], arma: 'antiaereo', dmg: 40, cd: 0.5, ran: 70, aire: 1, soloAire: 1 },
};
export const SUPER = { carga: 210, dmg: 1400, area: 26 };
export const RELOJ_CAPITAL = 300;              // en una capital la superarma ya está puesta y tira a los 5:00
/** Batallón: lo que aparece por cada unidad del mapa. */
export const BATALLON = {
  inf: { fus: 7, at: 3 }, mot: { exp: 4 }, tan: { tan: 4 }, art: { art: 2 }, avi: { nav: 3 }, uni: { bes: 1 },
};
export const CONVOY = { ya: 2, cada: 45 };       // dos unidades con el patio, y otra cada tantos segundos
export const MANDO = { base: 10, por: 5 };       // fabricadas vivas a la vez: base + por cada unidad traída del mapa
export const DEFENSAS = 4;                      // defensas fijas que se pueden construir, además de las del territorio
export const LITIO = { casa: 4000, medio: 4000, porIndustria: 2500 };   // créditos por campo: dos en cada casa y dos en el medio
export const MANDO_ANARQUIA = 5;                // las anarquías tienen menos cupo de base
export const FUGA = 170;                        // segundos para que lo traído llegue al borde: hasta 600 m y el antitanque hace 3,8 por segundo
export const LIMITE = 900;                      // a los 15:00 el que ataca se tiene que retirar
export const BESTIA_DESDE = 240;                // la bestia no entra antes de los 4:00
export const RINDE = { desde: 240, con: 5000, defiende: 0.25, ataca: 0.7, muro: 0.7 };   // la que defiende se rinde desde los 4:00 si el otro tiene más de 5000 en tropa y a ella le queda un cuarto; la que ataca se va si le fracasó una ola y no llega a 0,7 de la tropa enemiga más 0,7 del precio de sus defensas
export const GALON = { dano: [1, 1.25, 1.5], aguante: [1, 1.2, 1.4], uno: 3, dos: 6 };   // se gana rompiendo 3 y 6 veces lo que cuesta la unidad
export const VENDER = 0.5, REPARAR = 0.15;      // parte del precio que devuelve vender y que cuesta reparar entero; la maqueta todavía no vende ni repara

/**
 * Ritmo de la pelea: por cuánto se multiplica el daño de todas las armas. La tabla de arriba es la del plan y no se toca.
 * Con 1, cincuenta contra cincuenta se resuelve en 20 a 30 segundos y no da tiempo a mandar; así, en 33 a 49.
 * La artillería lleva el suyo porque hace la diferencia antes de que la alcancen: con 0,45 perdería contra la infantería, al revés que en el plan.
 */
export const PULSO = 0.45, PULSO_DE = { art: 0.7 };

/** Orden de los tipos: `P.tipo` guarda el índice en esta lista. */
export const TIPOS = ['fus', 'at', 'exp', 'tan', 'art', 'nav'];

/**
 * Cuerpo y manejo, por tipo.
 * clase: 0 a pie, 1 vehículo, 2 aérea · radio: medio ancho · eje: del centro al centro de cada punta (el vehículo choca como dos círculos: largo = 2·(eje+radio))
 * gira: rad/s · torre: rad/s de la torreta (en infantería, de los brazos) · anda: tira andando · acel y frena: m/s² · masa: quién corre a quién · aplasta: pisa infantería
 */
export const CUERPO = {
  fus: { clase: 0, radio: 0.55, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  at:  { clase: 0, radio: 0.6, eje: 0, gira: 12, torre: 9, anda: false, acel: 20, frena: 36, masa: 1.2 },
  exp: { clase: 1, radio: 1.35, eje: 1.1, gira: 2.8, torre: 5, anda: true, acel: 11, frena: 20, masa: 6 },
  tan: { clase: 1, radio: 1.75, eje: 1.75, gira: 1.9, torre: 2.6, anda: true, acel: 8, frena: 14, masa: 14, aplasta: true },
  art: { clase: 1, radio: 1.6, eje: 1.6, gira: 1.6, torre: 1.4, anda: false, acel: 6, frena: 12, masa: 10 },
  nav: { clase: 2, radio: 2.4, eje: 0, gira: 2.6, torre: 6, anda: true, acel: 9, frena: 12, masa: 5 },
};

/**
 * Proyectiles, por arma. v: metros por segundo (el daño entra cuando llega, así el golpe se ve y se siente a la vez)
 * disp: metros que se abre el tiro a alcance máximo; es sólo para el dibujo, el daño no se pierde.
 */
export const PROYECTIL = {
  bala:       { v: 260, disp: 1.1 },
  perforante: { v: 150, disp: 0.5 },
  cohete:     { v: 62, disp: 0.6 },
  explosivo:  { v: 45, disp: 2.5 },
  antiaereo:  { v: 240, disp: 2.0 },
};

/** Lo mismo que UNI y CUERPO pero en arreglos por índice de tipo, que es como lo lee el núcleo en cada paso. */
const por = (f, A = Float32Array) => A.from(TIPOS.map((k) => f(UNI[k], CUERPO[k])));
const BLINDAJES = ['inf', 'lig', 'pes', 'aire', 'edif', 'def'];
export const F = {
  precio: por((u) => u.$), hp: por((u) => u.hp), dmg: Float32Array.from(TIPOS, (k) => UNI[k].dmg * (PULSO_DE[k] ?? PULSO)), cd: por((u) => u.cd), ran: por((u) => u.ran), min: por((u) => u.min ?? 0), area: por((u) => u.area ?? 0), v: por((u) => u.v),
  arma: TIPOS.map((k) => UNI[k].arma),
  clase: por((u, c) => c.clase, Uint8Array), radio: por((u, c) => c.radio), eje: por((u, c) => c.eje), gira: por((u, c) => c.gira), torre: por((u, c) => c.torre), anda: por((u, c) => (c.anda ? 1 : 0), Uint8Array),
  acel: por((u, c) => c.acel), frena: por((u, c) => c.frena), masa: por((u, c) => c.masa), aplasta: por((u, c) => (c.aplasta ? 1 : 0), Uint8Array), inf: por((u) => (u.bl === 'inf' ? 1 : 0), Uint8Array),
  vproy: por((u) => PROYECTIL[u.arma]?.v ?? 200), disp: por((u) => PROYECTIL[u.arma]?.disp ?? 0),
  /** contra[tirador][blanco]: qué parte del daño le entra; 0 si no lo puede tirar. */
  contra: TIPOS.map((a) => Float32Array.from(TIPOS.map((b) => { const u = UNI[a], e = UNI[b]; return !u.arma || (e.bl === 'aire' && !u.aire) ? 0 : CONTRA[u.arma][e.bl] / 100; }))),
};
if (BLINDAJES.some((b) => CONTRA.bala[b] === undefined)) throw new Error('falta un blindaje en CONTRA');
