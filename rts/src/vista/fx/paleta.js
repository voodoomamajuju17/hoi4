/** Lo que usan todos los efectos: colores de tierra, humo, fuego y escombro (en lineal; lo que brilla pasa de 1) y el azar de la vista. */
import { lineal } from './colores.js';

export const POLVO = lineal(0xb9a07a), POLVAREDA = lineal(0xd6c09a), POLVO2 = lineal(0xa58d68), TIERRA = lineal(0x5a452f), NEGRO = lineal(0x24211f), HOLLIN = lineal(0x3a3633), CLARO = lineal(0xd2ccbe), CHAPA = lineal(0x35332f), QUEMADO = lineal(0x15110d), HUELLA = lineal(0x33271a);
export const CAL = lineal(0xc9bfae), REVOQUE = lineal(0x9c9283), PAJA = lineal(0xd9b65a), HERRUMBRE = lineal(0x8a5230);
export const LLAMA = [1.3, 0.5, 0.1], BRASA = [1.15, 0.25, 0.02], NARANJA = [1.35, 0.42, 0.07], AMARILLO = [1.3, 0.72, 0.22], CHISPA = [1.4, 0.8, 0.32], BLANCA = [1.2, 1.05, 0.75], HIELO = [0.7, 1.2, 1.45];
export const R = Math.random, az = (a, b) => a + (b - a) * R();
/** El mismo color, brillando. */
export const brilla = (c, k = 1.5) => { const m = Math.max(c[0], c[1], c[2], 0.01); return c.map((v) => (v / m) * k * 0.85 + k * 0.08); };
