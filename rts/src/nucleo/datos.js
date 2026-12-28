/**
 * Lo que el núcleo necesita saber de cada cosa. Los números de balance vienen todos de tablas.js, que es copia del simulador y no se toca:
 * acá está sólo lo que el simulador no tenía porque allá todo era un punto: cuerpos, proyectiles, tamaños en celdas y los arreglos por tipo (`F`).
 */
import { REC, UNI, EDI, CONTRA } from './tablas.js';
export * from './tablas.js';

/** Orden de los tipos: `P.tipo` guarda el índice en esta lista. Hasta `UNIDADES`, gente y máquinas; de ahí para arriba, edificios. */
export const TIPOS = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'obr', 'bes', 'centro', 'vivienda', 'huerta', 'deposito', 'cuartel', 'fabrica', 'arsenal', 'pista', 'nido', 'canon', 'pueblo'];
export const UNIDADES = 8, T = Object.fromEntries(TIPOS.map((k, t) => [k, t]));
/** Lado de cada edificio en celdas de `CELDA` metros. */
export const LADO = { centro: 6, vivienda: 3, huerta: 4, deposito: 3, cuartel: 4, fabrica: 5, arsenal: 4, pista: 5, nido: 2, canon: 2, pueblo: 4 }, CELDA = 3;
/** Hasta dónde se construye: metros desde el borde de un Centro propio terminado, o de un pueblo propio. */
export const ALCE = { centro: 66, pueblo: 45 };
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
 * gira: rad/s · torre: rad/s de la torreta (en infantería, de los brazos) · anda: tira andando · acel y frena: m/s² · masa: quién corre a quién · aplasta: pisa infantería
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
};
/** Lo que gira el cañón de cada edificio que tira, en rad/s. */
const GIRA_EDIF = { centro: 5, nido: 8, canon: 3.5, pueblo: 4 };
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
  demoledor:  { v: 130, disp: 0.8 },
  antiaereo:  { v: 240, disp: 2.0 },
};
/** El Centro tira de cerca y desde arriba: con la parábola lenta de la artillería, el que camina no recibiría nunca el primero a tiempo. */
const VPROY = { centro: 90 };

/** Todo lo de la tabla de unidades y la de edificios, junto y por clave. */
export const COSA = { ...UNI, ...EDI };
/** Lo mismo que COSA y CUERPO pero en arreglos por índice de tipo, que es como lo lee el núcleo en cada paso. */
const por = (f, A = Float32Array) => A.from(TIPOS.map((k) => f(COSA[k], CUERPO[k], k)));
const BLINDAJES = ['inf', 'lig', 'pes', 'aire', 'edif', 'def'], blinda = (d) => d.bl ?? (d.def ? 'def' : 'edif');
export const F = {
  precio: por((u) => u.val), hp: por((u) => u.hp), dmg: por((u, c, k) => (u.dmg ?? 0) * (PULSO_DE[k] ?? PULSO)), cd: por((u) => u.cd ?? 1), ran: por((u) => u.ran ?? 0), min: por((u) => u.min ?? 0), area: por((u) => u.area ?? 0), v: por((u) => u.v ?? 0),
  arma: TIPOS.map((k) => COSA[k].arma ?? null), edif: por((u, c) => (c.clase === 3 ? 1 : 0), Uint8Array), def: por((u) => (u.def ? 1 : 0), Uint8Array), pob: por((u, c) => (c.clase === 3 ? 0 : u.pob), Uint8Array), cupo: por((u, c) => (c.clase === 3 ? u.pob ?? 0 : 0), Uint8Array), peso: por((u) => u.peso ?? 0),
  clase: por((u, c) => c.clase, Uint8Array), radio: por((u, c) => c.radio), eje: por((u, c) => c.eje), gira: por((u, c) => c.gira), torre: por((u, c) => c.torre), anda: por((u, c) => (c.anda ? 1 : 0), Uint8Array),
  acel: por((u, c) => c.acel), frena: por((u, c) => c.frena), masa: por((u, c) => c.masa), aplasta: por((u, c) => (c.aplasta ? 1 : 0), Uint8Array), inf: por((u) => (u.bl === 'inf' ? 1 : 0), Uint8Array),
  vproy: por((u, c, k) => VPROY[k] ?? PROYECTIL[u.arma]?.v ?? 200), disp: por((u) => PROYECTIL[u.arma]?.disp ?? 0),
  /** contra[tirador][blanco]: qué parte del daño le entra; 0 si no lo puede tirar. */
  contra: TIPOS.map((a) => Float32Array.from(TIPOS.map((b) => { const u = COSA[a], e = COSA[b]; return !u.arma || (e.bl === 'aire' && !u.aire) ? 0 : CONTRA[u.arma][blinda(e)] / 100; }))),
};
if (TIPOS.some((k) => !COSA[k]) || BLINDAJES.some((b) => CONTRA.bala[b] === undefined) || REC.length !== 3) throw new Error('las tablas cambiaron de forma: revisar datos.js');
