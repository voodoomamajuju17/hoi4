import { GENERALES } from './generales.js';
/**
 * COMANDANTES — cómo manda cada facción cuando decide la máquina, según su doctrina en el mod. Solo datos; quien los usa es battle/comandante.js.
 *   n, d     nombre y descripción de su manera
 *   masa     cuánto concentra en el ataque principal
 *   junta    segundos que espera a que lleguen todos antes de entrar. Medido: esperar cuesta batallas, así que casi nadie espera
 *   guarda   cuánto le importa no perder lo que tiene
 *   fijo     cuánto le cuesta cambiar de idea
 *   empuje   segundos que corren sin cubrirse al entrar
 *   miedo    cuánto evita los puntos con mucha gente
 *   rodeo    con qué frecuencia entra por un costado
 *   fuego    con qué facilidad gasta la artillería
 *   cuida    cuánto cuida los últimos tanques
 *   ficha    a cuántos enemigos le alcanza un escuadrón; paso: cuánto le pesa la distancia
 *   motor    1 si también dirige tanques y exploradores. Medido en 600 batallas: rinden más eligiendo ellos
 *   sost     con cuántos puntos de ventaja se planta a defender; planta: con cuánta gente
 *   terco    segundos que insiste con un ataque que no sale
 */
const BASE = { masa: 0.55, junta: 0, guarda: 0.65, miedo: 13, rodeo: 0.55, fuego: 1, cuida: 1, terco: 55, fijo: 60, quieto: -25, lejos: 0, taller: 0.36, empuje: 5, sost: 3, planta: 30, ficha: 4, paso: 0.14, motor: 0 };
const E = (n, d, o) => ({ ...BASE, n, d, ...o });
export const ESTILOS = {
  EFE: E('Monte adentro', 'Rodea y entra por donde hay menos gente', { rodeo: 0.95, miedo: 17 }),
  ASC: E('El Cálculo', 'Manda a cada punto la gente justa y corrige rápido', { masa: 0.5, guarda: 0.72, terco: 42 }),
  NRE: E('La Legión', 'Junta a todos y entra por un solo lado', { masa: 0.75, miedo: 8, rodeo: 0.2, terco: 75 }),
  FCU: E('Costo y beneficio', 'Va a lo barato y esquiva la pelea pareja', { miedo: 19, terco: 40 }),
  HSN: E('La marea', 'Pega, y si no sale prueba por otro lado', { masa: 0.6, terco: 34 }),
  NAS: E('Los relevos', 'Reparte bien la gente y cuida lo que tiene', { masa: 0.5, guarda: 0.78 }),
  SHD: E('La represa', 'Primero no perder lo que tiene; después, avanzar', { masa: 0.5, guarda: 0.98, terco: 70 }),
  APF: E('Muchos frentes', 'Ataca varios puntos a la vez', { masa: 0.4 }),
  ZJP: E('Un solo golpe', 'Pone casi todo en un solo punto', { masa: 0.8 }),
  ZAL: E('La Línea', 'Insiste con lo mismo, detrás de su artillería', { guarda: 0.81, fuego: 1.5, rodeo: 0.25, terco: 70 }),
  ZAN: E('Cada banda por la suya', 'Casi no se ponen de acuerdo', { masa: 0.35, guarda: 0.45 }),
  ZWB: E('Emboscada', 'Espera en lo suyo y pega de costado', { guarda: 0.75, rodeo: 1, miedo: 17 }),
  ZWE: E('La horda', 'Todos juntos y para adelante', { masa: 0.7, miedo: 9, rodeo: 0.3, guarda: 0.59 }),
  ZWM: E('Aguantar', 'Se planta en lo suyo y no se mueve', { masa: 0.45, guarda: 1.04 }),
  ZWI: E('La multitud', 'Mucha gente, muchas veces', { masa: 0.65, miedo: 8, terco: 30 }),
};
/** Lo que un general le cambia a la manera de su facción, según en qué es bueno. */
const ESPECIE = {
  inf: { masa: 0.05 }, tan: { cuida: -0.6 }, art: { fuego: 0.5 }, aer: { rodeo: 0.15 }, mar: { rodeo: 0.15 },
  def: { guarda: 0.25 }, atq: { masa: 0.12, guarda: -0.15 }, log: { terco: 10 },
};
export function estiloDe(t, gen = null) {
  const S = { ...(ESTILOS[t] ?? BASE) }, M = gen && ESPECIE[GENERALES[gen]?.es]; if (M) for (const k in M) S[k] = Math.max(0, S[k] + M[k]);
  return S;
}
/** Qué tan bien manda según la dificultad: cada cuánto piensa, cuánto ve y cuánto coordina. */
export const MANDOS = { recluta: { ritmo: 1.9, ve: 0.5, junta: 0.4 }, veterano: { ritmo: 1, ve: 1, junta: 1 }, elite: { ritmo: 0.7, ve: 1.25, junta: 1 } };

/** Lo que dice por radio a los suyos. {x}: el punto. */
export const DICE = {
  junta: ['Nos juntamos para entrar en {x}. Esperen la orden', 'El próximo es {x}. Que nadie entre solo'],
  asalto: ['Ahora: todos a {x}', 'Vamos por {x}, todos juntos'],
  defiende: ['Vienen por {x}. Hay que aguantar ahí', 'Se están juntando cerca de {x}. A defenderlo'],
  cambia: ['En {x} no se puede. Buscamos por otro lado', 'Salgan de {x}, probamos otro camino'],
  todo: ['Vamos perdiendo. Todo lo que queda va a {x}'],
};
