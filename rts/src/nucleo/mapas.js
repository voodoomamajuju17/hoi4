/**
 * Los mapas que hay. Se elige con `?mapa=estrecho` en la dirección; sin eso, o con un nombre que no existe, la Estepa, igual que siempre.
 * Cada uno es una función de la semilla, en mapa.js o en mapas/, y devuelve lo mismo. Un mapa con agua trae además `clave` y `agua` (ver mapas/estrecho.js); la Estepa no trae ninguna de las dos.
 */
import { estepa } from './mapa.js';
import { estrecho } from './mapas/estrecho.js';

export const MAPAS = { estepa: { n: 'La Estepa', arma: estepa }, estrecho: { n: 'El Estrecho', arma: estrecho } };
export const claveDe = (nombre) => (Object.hasOwn(MAPAS, nombre ?? '') ? nombre : 'estepa');
export const arma = (nombre, semilla = 1) => MAPAS[claveDe(nombre)].arma(semilla);
