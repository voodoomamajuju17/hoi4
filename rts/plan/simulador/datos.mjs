/** Tablas del diseño final (base «fiel», con el cupo de «mapa» y las pruebas de los jueces). Todo lo que se lee en el plan sale de acá: si un número cambia, cambia acá y se vuelve a medir. */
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
  tan: { n: 'Tanque', cola: 'veh', $: 750, hp: 450, bl: 'pes', arma: 'perforante', dmg: 75, cd: 2, ran: 36, v: 6 },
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
