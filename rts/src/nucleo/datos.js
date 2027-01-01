/**
 * Lo que el núcleo necesita saber de cada cosa. Los números de balance vienen todos de tablas.js, que es la que manda:
 * acá está sólo lo que hace falta porque las cosas tienen cuerpo: tamaños, proyectiles, celdas y los arreglos por tipo (`F`).
 */
import { REC, UNI, EDI, CONTRA, REFUGIO } from './tablas.js';
export * from './tablas.js';

/** Orden de los tipos: `P.tipo` guarda el índice en esta lista. Si es unidad o edificio lo dice `F.edif[t]`; `UNIDADES` son las del juego de siempre, y sólo sirve para la tira de fotos. */
export const TIPOS = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'obr', 'bes', 'centro', 'vivienda', 'huerta', 'deposito', 'cuartel', 'fabrica', 'arsenal', 'pista', 'nido', 'canon', 'pueblo',
  'age', 'car', 'bar', 'arp', 'monte', 'cuba', 'campamento', 'colonia', 'templo', 'andamio', 'aldea',   // los de una sola facción
  'aer', 'anti', 'barricada',
  'pesq', 'astillero', 'casona', 'bunker', 'trinchera', 'caida', 'fortin', 'esc', 'sub', 'cru',
  'cpi', 'vig', 'ash', 'tes', 'tej', 'con', 'jia', 'kib', 'ctn',
  'hangar', 'guarida', 'academia', 'mercado', 'muralla', 'tramo', 'torreon', 'parapeto', 'escuela', 'horno', 'foso', 'casamata', 'erizo', 'clonera',   // el edificio único de cada una y sus piezas
  'dro', 'gvf', 'gva', 'gvm', 'maf', 'maa', 'gig', 'atl', 'sic'];   // y lo que sacan. Lo nuevo va siempre al final: así ningún número de los de antes se corre
export const UNIDADES = 8, T = Object.fromEntries(TIPOS.map((k, t) => [k, t]));
/** Lado de cada edificio en celdas de `CELDA` metros. */
export const LADO = { centro: 6, vivienda: 3, huerta: 4, deposito: 3, cuartel: 4, fabrica: 5, arsenal: 4, pista: 5, nido: 2, canon: 2, pueblo: 4, monte: 4, cuba: 4, campamento: 4, colonia: 4, templo: 4, andamio: 3, aldea: 5, anti: 2, barricada: 1, astillero: 4, casona: 3, bunker: 3, trinchera: 4, caida: 4, fortin: 6,
  hangar: 4, guarida: 2, academia: 4, mercado: 4, muralla: 4, tramo: 3, torreon: 3, parapeto: 3, escuela: 4, horno: 5, foso: 4, casamata: 3, erizo: 2, clonera: 4 }, CELDA = 3;
/** Hasta dónde se construye: metros desde el borde de un Centro propio terminado, o de un pueblo propio. */
export const ALCE = { centro: 66, pueblo: 45, campamento: 25, colonia: 25, aldea: 45 };
/**
 * El miedo de los obreros, en metros y partes, como en el motor del simulador: el de adentro de un Centro mira hasta `adentro`; si hay tropa propia a menos de `propios` que valga más que
 * la enemiga por `parte`, nadie corre. Un campo está tomado si a menos de `campo` hay enemigos que valgan más que `campoParte` de lo propio a menos de `campoPropios`. El que iba para ahí espera en casa, salvo que ya esté a menos de `espera`.
 */
export const MIEDO = { adentro: 58, propios: 55, parte: 0.6, campo: 50, campoPropios: 70, campoParte: 0.7, espera: 12 };
/** Lugares en la cola de un edificio, contando lo que está haciendo. */
export const COLA = 5;

/**
 * Ritmo de la pelea: por cuánto se multiplica el daño de todas las armas. Las tablas ya están pensadas para pocas unidades, así que va en 1:
 * un duelo de tanques dura de 12 a 20 segundos y ocho contra ocho, de 30 a 60 (lo mide contras.mjs). Si algún día no da, se corrige acá y no en las tablas.
 */
export const PULSO = 1, PULSO_DE = {};

/**
 * Cuerpo y manejo, por tipo.
 * clase: 0 a pie, 1 vehículo, 2 aérea, 3 edificio · radio: medio ancho · eje: del centro al centro de cada punta (el vehículo choca como dos círculos: largo = 2·(eje+radio))
 * gira: rad/s · torre: rad/s de la torreta (en infantería, de los brazos) · anda: tira andando · acel y frena: m/s² · masa: quién corre a quién · aplasta: pisa infantería · pasa: pega con el cuerpo: no se frena contra su blanco, y después se aparta para volver a tomar carrera (marcha.js, `carga`)
 */
export const CUERPO = {
  fus: { clase: 0, radio: 0.55, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  at:  { clase: 0, radio: 0.6, eje: 0, gira: 12, torre: 9, anda: false, acel: 20, frena: 36, masa: 1.2 },
  exp: { clase: 1, radio: 1.35, eje: 1.1, gira: 2.8, torre: 5, anda: true, acel: 11, frena: 20, masa: 6 },
  tan: { clase: 1, radio: 1.75, eje: 1.75, gira: 1.9, torre: 2.6, anda: true, acel: 8, frena: 14, masa: 14, aplasta: true },
  art: { clase: 1, radio: 1.6, eje: 1.6, gira: 1.6, torre: 1.4, anda: false, acel: 6, frena: 12, masa: 10 },
  nav: { clase: 2, radio: 2.4, eje: 0, gira: 2.6, torre: 6, anda: true, acel: 9, frena: 12, masa: 5 },
  obr: { clase: 0, radio: 0.5, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  bes: { clase: 1, radio: 2.4, eje: 2, gira: 1.3, torre: 1.8, anda: true, acel: 5, frena: 10, masa: 40, aplasta: true },
  age: { clase: 1, radio: 1.2, eje: 0.9, gira: 3, torre: 5, anda: true, acel: 12, frena: 20, masa: 5 },
  car: { clase: 1, radio: 1.7, eje: 2.2, gira: 1.8, torre: 2, anda: true, acel: 6, frena: 12, masa: 12 },
  bar: { clase: 1, radio: 2.2, eje: 2.6, gira: 1.4, torre: 3, anda: false, acel: 5, frena: 10, masa: 20 },
  aer: { clase: 0, radio: 0.6, eje: 0, gira: 12, torre: 9, anda: false, acel: 20, frena: 36, masa: 1.2 },
  arp: { clase: 1, radio: 2.2, eje: 2.6, gira: 1.4, torre: 2.4, anda: false, acel: 5, frena: 10, masa: 20 },
  pesq: { clase: 1, radio: 1.5, eje: 1.5, gira: 1.8, torre: 2, anda: true, acel: 6, frena: 10, masa: 8 },   // a ojo: un bote de seis metros, que maniobra como un camión
  // la flota, a ojo: 11, 11 y 15 metros de largo, para que entren por donde entra su calado. El Crucero dobla como un barco grande
  esc: { clase: 1, radio: 1.7, eje: 3.8, gira: 1.8, torre: 5, anda: true, acel: 7, frena: 9, masa: 14 },
  sub: { clase: 1, radio: 1.5, eje: 4, gira: 1.2, torre: 6, anda: true, acel: 4, frena: 7, masa: 14 },
  cru: { clase: 1, radio: 2.5, eje: 5.2, gira: 0.8, torre: 1.6, anda: true, acel: 2.5, frena: 5, masa: 40 },
  // la única de cada facción, a ojo: entre el Explorador y el Tanque. El que traiga la malla ajusta acá el largo y el ancho, que es con lo que choca
  cpi: { clase: 1, radio: 1.5, eje: 1.4, gira: 2.4, torre: 5, anda: true, acel: 9, frena: 18, masa: 8 },
  vig: { clase: 1, radio: 1.7, eje: 1.2, gira: 1.8, torre: 8, anda: false, acel: 5, frena: 12, masa: 10 },   // caminando no tira
  ash: { clase: 1, radio: 1.6, eje: 1.1, gira: 2.2, torre: 2.2, anda: true, acel: 2.4, frena: 9, masa: 14, pasa: true },   // 2,4 m/s²: a fondo en 15 m, los de la hoja
  tes: { clase: 1, radio: 1.7, eje: 1.6, gira: 2, torre: 5, anda: true, acel: 8, frena: 16, masa: 12 },
  tej: { clase: 1, radio: 1.5, eje: 1.5, gira: 2.4, torre: 5, anda: true, acel: 9, frena: 18, masa: 8 },
  con: { clase: 0, radio: 0.55, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  jia: { clase: 1, radio: 1.35, eje: 1.3, gira: 2.8, torre: 5, anda: true, acel: 10, frena: 20, masa: 6 },
  kib: { clase: 1, radio: 1.6, eje: 1.6, gira: 2.4, torre: 5, anda: true, acel: 11, frena: 20, masa: 9 },
  ctn: { clase: 1, radio: 1.7, eje: 1.9, gira: 2, torre: 5, anda: true, acel: 7, frena: 14, masa: 12 },
  // lo que saca el edificio único, a ojo: los de a pie como los de siempre; el dron, media Nave; el Mecha camina como la Vigía pero tira andando
  dro: { clase: 2, radio: 1, eje: 0, gira: 4, torre: 8, anda: true, acel: 14, frena: 18, masa: 2 },
  gvf: { clase: 0, radio: 0.55, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  gva: { clase: 0, radio: 0.6, eje: 0, gira: 12, torre: 9, anda: false, acel: 20, frena: 36, masa: 1.2 },
  gvm: { clase: 1, radio: 1.35, eje: 0.6, gira: 3, torre: 6, anda: true, acel: 9, frena: 18, masa: 8 },
  maf: { clase: 0, radio: 0.55, eje: 0, gira: 14, torre: 14, anda: false, acel: 24, frena: 40, masa: 1 },
  maa: { clase: 0, radio: 0.6, eje: 0, gira: 12, torre: 9, anda: false, acel: 20, frena: 36, masa: 1.2 },
  gig: { clase: 1, radio: 2.5, eje: 4, gira: 0.7, torre: 0.5, anda: false, acel: 2, frena: 6, masa: 40 },
  atl: { clase: 1, radio: 1.6, eje: 0.9, gira: 1.8, torre: 3, anda: false, acel: 5, frena: 12, masa: 14 },
  sic: { clase: 0, radio: 0.55, eje: 0, gira: 12, torre: 7, anda: false, acel: 22, frena: 40, masa: 1 },
};
/** Lo que gira el cañón de cada edificio que tira, en rad/s. */
const GIRA_EDIF = { centro: 5, deposito: 7, nido: 8, canon: 3.5, pueblo: 4, aldea: 7, anti: 7, astillero: 4, bunker: 6, caida: 3, fortin: 1.6, guarida: 5, torreon: 6, parapeto: 8, casamata: 6 };
for (const k in LADO) CUERPO[k] = { clase: 3, radio: (LADO[k] * CELDA) / 2, eje: 0, gira: 0, torre: GIRA_EDIF[k] ?? 0, anda: false, acel: 0, frena: 1, masa: 1e6 };

/**
 * Proyectiles, por arma. v: metros por segundo (el daño entra cuando llega, así el golpe se ve y se siente a la vez)
 * disp: metros que se abre el tiro a alcance máximo; es sólo para el dibujo, el daño no se pierde.
 */
export const PROYECTIL = {
  bala:       { v: 260, disp: 1.1 },
  perforante: { v: 150, disp: 0.5 },
  cohete:     { v: 62, disp: 0.6 },
  explosivo:  { v: 45, disp: 2.5 },
  naval:      { v: 45, disp: 2.5 },
  demoledor:  { v: 130, disp: 0.8 },
  antiaereo:  { v: 240, disp: 2.0 },
  cubierta:   { v: 240, disp: 1.6 },
  autocanon:  { v: 240, disp: 1.0 },
  certero:    { v: 300, disp: 0.1 },
  torpedo:    { v: 24, disp: 0 },                                              // va por el agua: se lo ve venir
  embiste:    { v: 1e6, disp: 0 },                                             // no hay proyectil: entra en el mismo paso en que toca
};
/** El Centro tira de cerca y desde arriba: con la parábola lenta de la artillería, el que camina no recibiría nunca el primero a tiempo. */
const VPROY = { centro: 90 };

/** Lo que el núcleo necesita saber de un tipo sin preguntar cuál es. casa: mientras quede una en pie, no se pierde (la aldea no lo es: no saca obreros, no cura y no salva de perder) · baja: ahí se descarga · pisa: no cierra el paso · campo: deja un campo donde se junta (qué deja, en `ley.campo`) · linea: la barricada, que va girada, no ocupa celdas y vive en `P.vallas` y no en `P.edis` */
const ES = { casa: ['centro'], baja: ['centro', 'deposito', 'cuba', 'campamento', 'colonia', 'aldea'], pisa: ['huerta', 'monte', 'campamento', 'colonia', 'andamio', 'barricada', 'trinchera', 'guarida', 'foso', 'erizo'], campo: ['huerta', 'monte'], linea: ['barricada'] };
/**
 * Por dónde anda cada tipo: `F.red`. A pie y vehículo van por la tierra (y por el agua, a flote, si su bando ya sabe cruzar); el barco, sólo por el agua; lo que vuela no usa caminos.
 * `BARCOS`: los que son barcos y qué calado tienen, que es su clase en la red del mar (agua/red.js): 0 entra en toda el agua navegable, 1 sólo en la honda. `F.cr` es la clase de cada tipo en SU red,
 * y `F.surco`, en cuál de los campos de una orden va (`o.campo`): 0 a pie, 1 vehículo, 2 lo que vuela (que no pide), 3 y 4 los barcos.
 * pesca: junta en el mar (agua/pesca.js) · alMar: le tira sólo a lo que está en el agua (y el barco, además, al Astillero) · muelle: ahí se bota, se descarga la pesca y se guardan los pesqueros
 */
export const A_PIE = 0, VEHICULO = 1, BARCO = 2, AIRE = 3;
const BARCOS = { pesq: 0, esc: 0, sub: 0, cru: 1 }, DEL_MAR = { pesca: ['pesq'], alMar: ['astillero', 'sub'], muelle: ['astillero'] };
/** Cuántos obreros se esconden adentro · y quién va adelante cuando un grupo forma: el menor, primero. */
const CABEN = { centro: REFUGIO.caben, deposito: REFUGIO.depo, aldea: 4 }, FILA = { bes: 0, tan: 1, arp: 2, bar: 3, exp: 4, art: 5, car: 6, age: 7, pesq: 8, esc: 0, cru: 2, sub: 3, ash: 0, tes: 0, tej: 3, con: 4, vig: 5, jia: 5, cpi: 6, kib: 6, ctn: 6, gvm: 0, gvf: 4, gva: 4, maf: 4, maa: 4, atl: 3, gig: 7, sic: 8, dro: 5 };

/** La unidad única de cada facción (CONTRATO.md, 19.2). Cuál es de quién lo dice `suyas`, en su ley. */
export const UNICAS = Object.freeze(['age', 'cpi', 'vig', 'ash', 'tes', 'tej', 'con', 'jia', 'kib', 'ctn']);
/** El edificio único de cada facción, y lo que sale de ahí (EDIFICIOS.md, parte 3). De quién es cada uno lo dice `suyas`; cómo anda, propio/unico.js. */
export const EDIFICIOS_UNICOS = Object.freeze(['hangar', 'guarida', 'academia', 'mercado', 'muralla', 'parapeto', 'escuela', 'horno', 'foso', 'clonera']);
export const SACADAS = Object.freeze(['dro', 'gvf', 'gva', 'gvm', 'maf', 'maa', 'gig', 'atl', 'sic']);
/** Todo lo de la tabla de unidades y la de edificios, junto y por clave. */
export const COSA = { ...UNI, ...EDI };
/** Lo mismo que COSA y CUERPO pero en arreglos por índice de tipo, que es como lo lee el núcleo en cada paso. */
const por = (f, A = Float32Array) => A.from(TIPOS.map((k) => f(COSA[k], CUERPO[k], k)));
const BLINDAJES = ['inf', 'lig', 'pes', 'aire', 'edif', 'def', 'casco'], blinda = (d) => d.bl ?? (d.def ? 'def' : 'edif');
/** ¿A ése le hace más, por segundo, con la segunda arma? Al aire, sólo con la primera. */
const segunda = (u, e) => { const o = u.otra, k = blinda(e); return !!o && e.bl !== 'aire' && (CONTRA[o.arma][k] * o.dmg) / o.cd > (CONTRA[u.arma][k] * u.dmg) / u.cd; };
export const F = {
  precio: por((u) => u.val), hp: por((u) => u.hp), dmg: por((u, c, k) => (u.dmg ?? 0) * (PULSO_DE[k] ?? PULSO)), cd: por((u) => u.cd ?? 1), ran: por((u) => u.ran ?? 0), min: por((u) => u.min ?? 0), area: por((u) => u.area ?? 0), v: por((u) => u.v ?? 0),
  arma: TIPOS.map((k) => COSA[k].arma ?? null), edif: por((u, c) => (c.clase === 3 ? 1 : 0), Uint8Array), def: por((u) => (u.def ? 1 : 0), Uint8Array), pob: por((u, c) => (c.clase === 3 ? 0 : u.pob), Uint8Array), cupo: por((u, c) => (c.clase === 3 ? u.pob ?? 0 : 0), Uint8Array), peso: por((u) => u.peso ?? 0),
  clase: por((u, c) => c.clase, Uint8Array), radio: por((u, c) => c.radio), eje: por((u, c) => c.eje), gira: por((u, c) => c.gira), torre: por((u, c) => c.torre), anda: por((u, c) => (c.anda ? 1 : 0), Uint8Array),
  acel: por((u, c) => c.acel), frena: por((u, c) => c.frena), masa: por((u, c) => c.masa), aplasta: por((u, c) => (c.aplasta ? 1 : 0), Uint8Array), pasa: por((u, c) => (c.pasa ? 1 : 0), Uint8Array), inf: por((u) => (u.bl === 'inf' ? 1 : 0), Uint8Array),
  casa: por((u, c, k) => (ES.casa.includes(k) ? 1 : 0), Uint8Array), baja: por((u, c, k) => (ES.baja.includes(k) ? 1 : 0), Uint8Array), pisa: por((u, c, k) => (ES.pisa.includes(k) ? 1 : 0), Uint8Array), campo: por((u, c, k) => (ES.campo.includes(k) ? 1 : 0), Uint8Array), linea: por((u, c, k) => (ES.linea.includes(k) ? 1 : 0), Uint8Array),
  caben: por((u, c, k) => CABEN[k] ?? 0, Uint8Array), alce: por((u, c, k) => ALCE[k] ?? 0), fila: por((u, c, k) => FILA[k] ?? 9, Uint8Array), solo1: por((u) => (u.unico ? 1 : 0), Uint8Array),
  vproy: por((u, c, k) => VPROY[k] ?? PROYECTIL[u.arma]?.v ?? 200), disp: por((u) => PROYECTIL[u.arma]?.disp ?? 0),
  red: por((u, c, k) => (k in BARCOS ? BARCO : c.clase === 2 ? AIRE : c.clase === 1 ? VEHICULO : A_PIE), Uint8Array), cr: por((u, c, k) => BARCOS[k] ?? (c.clase === 1 ? 1 : 0), Uint8Array), surco: por((u, c, k) => (k in BARCOS ? 3 + BARCOS[k] : c.clase), Uint8Array),
  /** La que no sirve contra una pared: la gente, el Explorador, y las únicas con el arma del Explorador. La computadora no las manda abajo de un Centro. */
  floja: por((u, c, k) => (u.bl === 'inf' || k === 'exp' || ((UNICAS.includes(k) || SACADAS.includes(k)) && (u.arma === 'bala' || u.arma === 'autocanon')) ? 1 : 0), Uint8Array),
  pesca: por((u, c, k) => (DEL_MAR.pesca.includes(k) ? 1 : 0), Uint8Array), alMar: por((u, c, k) => (DEL_MAR.alMar.includes(k) ? 1 : 0), Uint8Array), muelle: por((u, c, k) => (DEL_MAR.muelle.includes(k) ? 1 : 0), Uint8Array), tope: por((u) => u.tope ?? 0, Uint8Array),
  /** Lo que se ocupa y lo que apunta (ocupa.js). entran: cuántos de a pie · desde: con cuántos tira su arma · suyo: cada uno tira con lo que lleva · zanja: se está encima y no adentro · lugar: es del mapa, vive en `P.sitios` y no en `P.edis` · arco: medio arco, en radianes; 0, para todos lados */
  entran: por((u) => u.entran ?? 0, Uint8Array), desde: por((u) => u.desde ?? 0, Uint8Array), suyo: por((u) => u.suyo ?? 0, Uint8Array), zanja: por((u) => u.zanja ?? 0, Uint8Array), lugar: por((u) => u.lugar ?? 0, Uint8Array), arco: por((u) => ((u.arco ?? 0) * Math.PI) / 360),
  /** Del edificio único y lo que sale de ahí (propio/unico.js). aviso: segundos antes de caer en que se ve dónde cae · anfibio: cruza el agua sin Astillero · fijo: no se gira · porton: los suyos pasan · `otra`: la segunda arma, o null; `con2[tirador][blanco]`, si a ése le tira con ella */
  aviso: por((u) => u.aviso ?? 0), anfibio: por((u) => u.anfibio ?? 0, Uint8Array), fijo: por((u) => u.fijo ?? 0, Uint8Array), porton: por((u) => u.porton ?? 0, Uint8Array), otra: TIPOS.map((k) => COSA[k].otra ?? null),
  con2: TIPOS.map((a) => (COSA[a].otra ? Uint8Array.from(TIPOS.map((b) => (segunda(COSA[a], COSA[b]) ? 1 : 0))) : null)),
  /** contra[tirador][blanco]: qué parte del daño le entra; 0 si no lo puede tirar. */
  contra: TIPOS.map((a) => Float32Array.from(TIPOS.map((b) => { const u = COSA[a], e = COSA[b]; return !u.arma || (DEL_MAR.alMar.includes(a) && CUERPO[b].clase === 3 && !DEL_MAR.muelle.includes(b)) || (e.bl === 'aire' ? !u.aire : u.soloAire) || (CUERPO[a].pasa && b in BARCOS) ? 0 : CONTRA[segunda(u, e) ? u.otra.arma : u.arma][blinda(e)] / 100; }))),
};
if (TIPOS.some((k) => !COSA[k]) || BLINDAJES.some((b) => CONTRA.bala[b] === undefined) || REC.length !== 3) throw new Error('las tablas cambiaron de forma: revisar datos.js');
