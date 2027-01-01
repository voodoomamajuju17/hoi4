/**
 * Los renglones del edificio único de las diez, con los números de plan/facciones/EDIFICIOS.md (parte 3): lo que cada equipo copia a su ley, en `suyas`, `mejoras` e `ia.edificio`. Mientras no estén ahí, esto las suma a LEYES con una U atrás (EFEU, ASCU…), para probar el general y medir:
 *   node tools/cruces.mjs ASCU ASC --n 20 --con pruebas/propio/filas.mjs
 * La que ya lo tenga en su ley sale de acá con lo de su ley: lo de la ley manda.
 */
import { LEYES } from '../../src/nucleo/propio/index.js'; import { congela } from '../../src/nucleo/propio/comun.js'; import { UNI } from '../../src/nucleo/datos.js';
const et = 3, todas = (v) => Object.fromEntries(Object.keys(UNI).filter((k) => UNI[k].bl === 'inf' && UNI[k].de === 'cuartel').map((k) => [k, v]));
export const FILAS = {
  ASC: { suyas: { hangar: { et, tope: 1, saca: { k: 'dro', cada: 120, tope: 6 } }, dro: { de: 'hangar', et, con: 'hangar' } }, mejoras: { turno: { en: 'hangar', et, $: { c: 0, h: 200, l: 100 }, t: 40, cada: { dro: 105 } } }, edificio: { k: 'hangar', desde: 600, mejora: ['turno'] } },
  APF: { suyas: { guarida: { et, tope: 4 } }, edificio: { k: 'guarida', desde: 600, cuantos: [0, 0, 2, 3], donde: 'frente' } },
  EFE: { suyas: { academia: { et, tope: 1 }, gvf: { de: 'academia', et, salen: ['gvf', 'gvf', 'gvf', 'gva', 'gvm'], grupo: 1, tope: 1, repone: 0.6 }, gva: { de: 'academia', et, con: 'gvf' }, gvm: { de: 'academia', et, con: 'gvf' } }, edificio: { k: 'academia', desde: 600, saca: { k: 'gvf', cuantas: 1, parte: 0.5 } } },
  FCU: { suyas: { mercado: { et, tope: 1 }, sic: { de: 'mercado', et, tope: 3 } }, mejoras: { contrabando: { en: 'mercado', et, $: { c: 0, h: 400, l: 150 }, t: 40 }, motores: { en: 'mercado', et, $: { c: 0, h: 400, l: 200 }, t: 40, anda: { exp: 1.1, tan: 1.1, art: 1.1 } }, seguro: { en: 'mercado', et, $: { c: 0, h: 500, l: 0 }, t: 40 } }, edificio: { k: 'mercado', desde: 600, mejora: ['motores'], saca: { k: 'sic', cuantas: [0, 0, 1, 2], parte: 0.2 } } },
  SHD: { suyas: { muralla: { et, tope: 1 }, tramo: { et, tope: 20, pide: 'muralla', linea: 1, junta: ['tramo', 'torreon'], sucasa: 110, aguanta: { seg: 20, calma: 180 } }, torreon: { et, tope: 4, pegado: ['tramo'] } }, edificio: [{ k: 'muralla', desde: 600 }, { k: 'tramo', cuantos: 4, donde: 'frente', largo: 36 }, { k: 'torreon', cuantos: 1 }] },
  NAS: { suyas: { parapeto: { et, sobre: 'vivienda' } }, edificio: { k: 'parapeto', desde: 600, cuantos: [0, 0, 2, 3] } },
  HSN: { suyas: { escuela: { et, tope: 1 }, maf: { de: 'escuela', et, salen: ['maf', 'maf', 'maa'], grupo: 1, tope: 3 }, maa: { de: 'escuela', et, con: 'maf' } }, edificio: { k: 'escuela', desde: 600, saca: { k: 'maf', cuantas: [0, 0, 1, 2], parte: 0.3 } } },
  NRE: { suyas: { horno: { et, tope: 1 }, gig: { de: 'horno', et, tope: 1 } }, edificio: { k: 'horno', desde: 600, saca: { k: 'gig', cuantas: 1, parte: 0.6 } } },
  ZAL: { suyas: { foso: { et, tope: 3, trae: [{ k: 'casamata', a: 180, r: 10.5, si: 1 }, { k: 'erizo', a: -38, r: 15 }, { k: 'erizo', a: 0, r: 15 }, { k: 'erizo', a: 38, r: 15 }] }, casamata: { et, con: 'foso' }, erizo: { et, con: 'foso', piso: { que: 'erizo', frena: 0.35, mas: 1 } }, atl: { de: 'fabrica', et, pide: 'foso' } }, edificio: { k: 'foso', desde: 600, cuantos: [0, 0, 1, 2], donde: 'frente', saca: { k: 'atl', cuantas: [0, 0, 1, 2], parte: 0.25 } } },
  ZJP: { suyas: { clonera: { et, tope: 1, clona: 'cuartel' } }, mejoras: { apurada: { en: 'clonera', et, $: { c: 200, h: 200, l: 0 }, t: 40, tarda: todas(1 / 1.25) } }, edificio: { k: 'clonera', desde: 600, mejora: ['apurada'] } },
};
/** La ley de esa facción con su edificio. */
export const conEdificio = (s, L = LEYES[s], { suyas, mejoras = {}, edificio } = FILAS[s]) => congela({ ...L, clave: `${s}U`, suyas: { ...suyas, ...L.suyas }, mejoras: { ...mejoras, ...L.mejoras }, ia: { ...L.ia, edificio: L.ia.edificio ?? edificio } });
for (const s in FILAS) LEYES[`${s}U`] = conEdificio(s);
