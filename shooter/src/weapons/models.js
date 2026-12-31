import * as THREE from 'three';
import { separar } from '../battle/modelos.js';
import { Assembly } from './geometry.js';
import { buildOptic, buildMiniReflex } from './parts.js';
import { FACCIONES, modelo } from '../facciones/index.js';

/**
 * Las seis armas. La malla sale de tools/modelos/armas.py (una por bando, mismas medidas); acá están los puntos que usa la
 * animación, en metros y en el espacio del arma: +X derecha, +Y arriba, −Z hacia la boca, origen en la mano que dispara.
 * Los blancos de las manos son muñecas, no palmas (ver hands.js). El visor se arma acá porque lleva el vidrio y el punto rojo.
 */
const BORE = 0.075, RIEL = 0.1036, BORE_S = 0.068, RIEL_S = 0.0925;

const FUSIL = {
  chamber: [0, BORE, -0.052], eject: [0.0272, 0.078, -0.052], ejectDir: [0.86, 0.44, 0.26],
  gripR: { pos: [0.0251, 0.06, 0.1223], finger: [0.05, -0.55, -0.833], back: [1, 0.03, 0.04] },
  gripL: { pos: [-0.1, 0.0734, -0.2098], finger: [0.8977, -0.3267, -0.2955], back: [-0.2784, -0.7648, 0.581] },
  // cilindro donde cierran los dedos de la mano de apoyo (Arm.fitToCylinder)
  handguard: { axis: [0, BORE, 0], dir: [0, 0, 1], r: 0.0271, z0: -0.145, z1: -0.385 },
  magSeat: { pos: [0, 0.061, -0.058], rot: [0.08, 0, 0] }, magDrop: [0, -0.4, 0.02],
  chargeRest: { pos: [0, 0.0867, 0.031], rot: [0, 0, 0] }, chargePull: [0, 0, 0.082],
  boltRest: { pos: [0, BORE, 0.021], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.062],
  triggerPivot: { pos: [0, 0.0455, -0.0055], rot: [0, 0, 0] }, triggerPull: -0.34,
  selectorPivot: { pos: [0, 0.0525, 0.0205], rot: [0, 0, 0] },
};
const SUBFUSIL = {
  chamber: [0, BORE_S, -0.042], eject: [0.0218, 0.07, -0.042], ejectDir: [0.9, 0.4, 0.18],
  gripR: { pos: [0.024, 0.028, 0.064], finger: [-0.05, -0.4, -0.915], back: [0.97, -0.05, -0.22] },
  gripL: { pos: [-0.056, 0.015, -0.153], finger: [0.45, 0.05, -0.89], back: [-0.88, -0.05, -0.45] },
  magSeat: { pos: [0, 0.048, -0.052], rot: [0.05, 0, 0] }, magDrop: [0, -0.4, 0.02],
  chargeRest: { pos: [-0.013, 0.0768, -0.06], rot: [0, 0, 0] }, chargePull: [0, 0, 0.062],
  boltRest: { pos: [0, BORE_S, -0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05],
  triggerPivot: { pos: [0, 0.042, -0.001], rot: [0, 0, 0] }, triggerPull: -0.36,
  selectorPivot: { pos: [0, 0.049, 0.022], rot: [0, 0, 0] },
};
const PISTOLA = {
  chamber: [0, 0.036, 0.002], eject: [0.0171, 0.041, 0.002], ejectDir: [0.82, 0.52, 0.24],
  gripR: { pos: [0.028, 0.003, 0.07], finger: [0, -0.315, -0.949], back: [0.98, 0, -0.2] },
  gripL: { pos: [-0.03, -0.012, 0.076], finger: [0.34, -0.28, -0.9], back: [0.15, 0.93, -0.33] },
  magSeat: { pos: [0, 0.006, 0.019], rot: [-0.32, 0, 0] }, magDrop: [0, -0.42, 0.05],
  slideRest: { pos: [0, 0.036, 0], rot: [0, 0, 0] }, slideTravel: [0, 0, 0.0225],
  triggerPivot: { pos: [0, 0.0225, -0.0165], rot: [0, 0, 0] }, triggerPull: -0.3,
};
/** Dónde van las manos en las armas especiales, según a cuál de las comunes se parece su empuñadura. */
export const NODOS_ESPECIAL = {
  fusil: FUSIL, lanzador: SUBFUSIL,
  espada: { ...PISTOLA, gripR: { pos: [0.026, 0.02, 0.1], finger: PISTOLA.gripR.finger, back: PISTOLA.gripR.back }, gripL: { pos: [-0.026, -0.09, 0.1], finger: [0, -0.315, -0.949], back: [-0.98, 0, -0.2] } },
};
const V556 = { caseLen: 0.0446, rimR: 0.00495 }, V9 = { caseLen: 0.0192, rimR: 0.00478 };
const LARGO = ['magazine', 'charging', 'bolt', 'trigger', 'selector'], CORTO = ['magazine', 'trigger', 'slide'];

/** reflex: [base, z, ancho, alto, largo] (coincide con REFLEX en armas.py)
 * visor: [y, z, riel, radio, largo, parasol] · x: corrido al costado (lanzacohetes, el tubo queda a la derecha del ojo) */
export const ARMAS = {
  rifle: { nodos: FUSIL, boca: [0, BORE, -0.484], visor: [0.142, -0.022, RIEL, 0.0155, 0.052, 0.007], partes: LARGO, shell: V556, magLen: 0.212 },
  lmg: { nodos: FUSIL, boca: [0, BORE, -0.526], reflex: [0.1212, -0.022, 0.0486, 0.041, 0.034], partes: LARGO, shell: V556, magLen: 0.17 },
  sniper: { nodos: FUSIL, boca: [0, BORE, -0.77], visor: [0.142, -0.022, RIEL, 0.0155, 0.052, 0.007], partes: LARGO, shell: V556, magLen: 0.212 },
  smg: { nodos: SUBFUSIL, boca: [0, BORE_S, -0.332], reflex: [0.1066, -0.004, 0.0366, 0.031, 0.03], partes: LARGO, shell: V9, magLen: 0.192 },
  launcher: { nodos: SUBFUSIL, boca: [0, 0.07, -0.61], visor: [0.128, -0.008, 0.097, 0.0138, 0.044, 0.006], x: -0.078, partes: ['magazine', 'trigger', 'selector'], shell: V9, magLen: 0.192 },
  pistol: { nodos: PISTOLA, boca: [0, 0.036, -0.135], partes: CORTO, shell: V9, magLen: 0.108 },
};

/**
 * Lo que cada facción tiene distinto en su fusil y su ametralladora (tools/modelos/fusiles_<sigla>.py, NODOS): dónde van el cargador, la manija y
 * el cerrojo, y para el taller dónde cuelgan los accesorios (abajo), desde dónde es solo caño (corte) y desde dónde se encoge la culata.
 */
const caja = (z = -0.078, x = -0.004) => ({ magSeat: { pos: [x, 0.05, z], rot: [0, 0, 0] } });
export const PROPIO = {
  EFE: {
    rifle: {  // cargador detrás de la empuñadura, manija al costado izquierdo
      nodos: { chamber: [0, BORE, 0.065], eject: [0.0245, 0.08, 0.065], magSeat: { pos: [0, 0.056, 0.15], rot: [0.1, 0, 0] }, chargeRest: { pos: [-0.0235, 0.0885, -0.112], rot: [0, 0, 0] }, chargePull: [0, 0, 0.06], boltRest: { pos: [0.0022, 0.0765, 0.11], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.046] },
      magLen: 0.15, taller: { abajo: [0.02, -0.335], lado: [0.033, 0.078, -0.3], culata: 0.198 },
    },
    lmg: {
      nodos: { ...caja(), chamber: [0, BORE, -0.03], eject: [0.0265, 0.076, -0.028], chargeRest: { pos: [-0.0235, 0.0742, -0.034], rot: [0, 0, 0] }, chargePull: [0, 0, 0.072], boltRest: { pos: [0, 0.076, 0.021], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.04] },
      magLen: 0.13, taller: { corte: -0.403, abajo: [0.03, -0.255], culata: 0.068 },
    },
  },
  ASC: {
    rifle: {
      nodos: { boltRest: { pos: [0, BORE, 0], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.04], eject: [0.0272, 0.079, -0.04] },
      magLen: 0.19, taller: { abajo: [0.0165, -0.33], culata: 0.06 },
    },
    lmg: {
      nodos: { ...caja(), chamber: [0, BORE, -0.03], eject: [0.0275, 0.072, -0.03], chargeRest: { pos: [-0.0225, 0.0885, -0.04], rot: [0, 0, 0] }, chargePull: [0, 0, 0.072], boltRest: { pos: [0, 0.0675, 0.018], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.034] },
      magLen: 0.13, taller: { corte: -0.403, abajo: [0.029, -0.255], culata: 0.068 },
    },
  },
  NRE: {
    rifle: {  // la lorica: cargador recto, manija al costado
      nodos: { chamber: [0, BORE, -0.037], eject: [0.0235, 0.078, -0.037], magSeat: { pos: [0, 0.058, -0.06], rot: [0.06, 0, 0] }, chargeRest: { pos: [-0.0235, 0.0845, -0.098], rot: [0, 0, 0] }, chargePull: [0, 0, 0.04], boltRest: { pos: [0.001, 0.0765, 0.008], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.15, taller: { corte: -0.384, abajo: [0.049, -0.25], lado: [0.032, 0.078, -0.25], culata: 0.066 },
    },
    lmg: {  // la parma, un tambor redondo
      nodos: { chamber: [0, BORE, -0.031], eject: [0.0245, 0.076, -0.031], magSeat: { pos: [0, 0.05, -0.062], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0245, 0.0765, -0.118], rot: [0, 0, 0] }, chargePull: [0, 0, 0.05], boltRest: { pos: [0.001, 0.0755, 0.012], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.145, taller: { corte: -0.437, abajo: [0.046, -0.185], lado: [0.035, 0.078, -0.25], culata: 0.066 },
    },
  },
  FCU: {
    rifle: {  // la celda va en la culata, detrás de la empuñadura
      nodos: { chamber: [0, BORE, 0.073], eject: [0.024, 0.078, 0.073], magSeat: { pos: [0, 0.034, 0.166], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0225, 0.0905, -0.122], rot: [0, 0, 0] }, chargePull: [0, 0, 0.05], boltRest: { pos: [0.0008, 0.0765, 0.088], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.045] },
      magLen: 0.055, taller: { corte: -0.41, abajo: [0.0335, -0.25], lado: [0.027, 0.045, -0.25], culata: 0.21 },
    },
    lmg: {  // un cilindro acostado bajo los rieles
      nodos: { chamber: [0, BORE, -0.029], eject: [0.025, 0.076, -0.029], magSeat: { pos: [0, 0.032, -0.205], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0235, 0.084, -0.07], rot: [0, 0, 0] }, chargePull: [0, 0, 0.034], boltRest: { pos: [0.0008, 0.076, 0.014], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.045] },
      magLen: 0.055, taller: { corte: -0.479, abajo: [0.008, -0.33], lado: [0.036, 0.075, -0.27], culata: 0.07 },
    },
  },
  ZJP: {
    rifle: {  // cargador curvo y manija de cerrojo a la derecha
      nodos: { chamber: [0, BORE, -0.036], eject: [0.021, 0.078, -0.036], magSeat: { pos: [0, 0.056, -0.066], rot: [0.16, 0, 0] }, chargeRest: { pos: [0.0235, 0.0815, 0.004], rot: [0, 0, 0] }, chargePull: [0, 0, 0.035], boltRest: { pos: [0.0008, 0.0765, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.165, taller: { corte: -0.41, abajo: [0.047, -0.25], lado: [0.029, 0.07, -0.25], culata: 0.075 },
    },
    lmg: {  // el tambor es un taiko
      nodos: { chamber: [0, BORE, -0.027], eject: [0.025, 0.076, -0.027], magSeat: { pos: [0, 0.046, -0.06], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0245, 0.0755, -0.084], rot: [0, 0, 0] }, chargePull: [0, 0, 0.05], boltRest: { pos: [0.0008, 0.0735, 0.018], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.045] },
      magLen: 0.125, taller: { corte: -0.45, abajo: [0.038, -0.24], lado: [0.0345, 0.055, -0.25], culata: 0.074 },
    },
  },
  NAS: {
    rifle: {  // acumulador en gradas
      nodos: { chamber: [0, BORE, -0.032], eject: [0.0225, 0.078, -0.032], magSeat: { pos: [0, 0.05, -0.062], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0225, 0.0905, -0.1], rot: [0, 0, 0] }, chargePull: [0, 0, 0.05], boltRest: { pos: [0.0008, 0.0785, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.114, taller: { corte: -0.424, abajo: [0.049, -0.235], lado: [0.03, 0.065, -0.25], culata: 0.066 },
    },
    lmg: {  // el mismo, más ancho
      nodos: { chamber: [0, BORE, -0.021], eject: [0.025, 0.076, -0.021], magSeat: { pos: [0, 0.044, -0.062], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0245, 0.0885, -0.044], rot: [0, 0, 0] }, chargePull: [0, 0, 0.045], boltRest: { pos: [0.0008, 0.0765, 0.012], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.04] },
      magLen: 0.13, taller: { corte: -0.483, abajo: [0.038, -0.23], lado: [0.036, 0.075, -0.25], culata: 0.066 },
    },
  },
  SHD: {
    rifle: {  // cargador recto de chapa
      nodos: { chamber: [0, BORE, -0.031], eject: [0.0225, 0.078, -0.031], magSeat: { pos: [0, 0.058, -0.062], rot: [0.03, 0, 0] }, chargeRest: { pos: [-0.0235, 0.0855, -0.072], rot: [0, 0, 0] }, chargePull: [0, 0, 0.06], boltRest: { pos: [0.0008, 0.0765, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.155, taller: { corte: -0.394, abajo: [0.0465, -0.24], lado: [0.031, 0.072, -0.26], culata: 0.09 },
    },
    lmg: {  // un bidón
      nodos: { chamber: [0, BORE, -0.031], eject: [0.025, 0.076, -0.031], magSeat: { pos: [0, 0.042, -0.066], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0255, 0.0795, -0.116], rot: [0, 0, 0] }, chargePull: [0, 0, 0.06], boltRest: { pos: [0.0008, 0.0755, 0.014], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.13, taller: { corte: -0.473, abajo: [0.0145, -0.3], lado: [0.043, 0.075, -0.3], culata: 0.09 },
    },
  },
  HSN: {
    rifle: {  // un contenedor en chico
      nodos: { chamber: [0, BORE, -0.032], eject: [0.0235, 0.078, -0.032], magSeat: { pos: [0, 0.05, -0.064], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0245, 0.076, -0.07], rot: [0, 0, 0] }, chargePull: [0, 0, 0.055], boltRest: { pos: [0.0008, 0.0765, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.14, taller: { corte: -0.424, abajo: [0.0455, -0.25], lado: [0.03, 0.067, -0.25], culata: 0.088 },
    },
    lmg: {  // dos botellas de buceo
      nodos: { chamber: [0, BORE, -0.029], eject: [0.0255, 0.076, -0.029], magSeat: { pos: [0, 0.04, -0.064], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0275, 0.0755, -0.112], rot: [0, 0, 0] }, chargePull: [0, 0, 0.058], boltRest: { pos: [0.0008, 0.0755, 0.014], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.155, taller: { corte: -0.442, abajo: [0.039, -0.205], lado: [0.037, 0.075, -0.25], culata: 0.088 },
    },
  },
  APF: {
    rifle: {  // dos cargadores curvos atados, manija a la derecha
      nodos: { chamber: [0, BORE, -0.04], eject: [0.022, 0.078, -0.04], magSeat: { pos: [0, 0.052, -0.064], rot: [0.2, 0, 0] }, chargeRest: { pos: [0.0235, 0.0805, -0.066], rot: [0, 0, 0] }, chargePull: [0, 0, 0.055], boltRest: { pos: [0.0008, 0.0765, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.16, taller: { corte: -0.388, abajo: [0.04, -0.25], lado: [0.031, 0.063, -0.25], culata: 0.062 },
    },
    lmg: {  // bolsa de cuero con la cinta a la vista
      nodos: { chamber: [0, BORE, -0.07], eject: [0.0255, 0.076, -0.07], magSeat: { pos: [-0.004, 0.052, -0.066], rot: [0, 0, 0] }, chargeRest: { pos: [0.0255, 0.062, -0.082], rot: [0, 0, 0] }, chargePull: [0, 0, 0.06], boltRest: { pos: [0.0008, 0.0755, 0.014], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.145, taller: { corte: -0.425, abajo: [0.031, -0.205], lado: [0.032, 0.05, -0.25], culata: 0.068 },
    },
  },
  ZAL: {
    rifle: {  // cargador corto y manija de cerrojo a la derecha
      nodos: { chamber: [0, BORE, -0.038], eject: [0.0205, 0.078, -0.038], magSeat: { pos: [0, 0.046, -0.07], rot: [0.1, 0, 0] }, chargeRest: { pos: [0.0215, 0.0815, -0.004], rot: [0, 0, 0] }, chargePull: [0, 0, 0.035], boltRest: { pos: [0.0008, 0.0765, 0.01], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.05] },
      magLen: 0.1, taller: { corte: -0.424, abajo: [0.045, -0.25], lado: [0.0285, 0.065, -0.25], culata: 0.12 },
    },
    lmg: {  // el plato de munición se carga por arriba
      nodos: { chamber: [0, BORE, -0.016], eject: [0.025, 0.076, -0.016], magSeat: { pos: [0, 0.0945, -0.116], rot: [0, 0, 0] }, chargeRest: { pos: [-0.0245, 0.0735, -0.024], rot: [0, 0, 0] }, chargePull: [0, 0, 0.05], boltRest: { pos: [0.0008, 0.0735, 0.014], rot: [0, 0, 0] }, boltTravel: [0, 0, 0.04], porArriba: true },
      magLen: 0.05, taller: { corte: -0.465, abajo: [0.041, -0.2], lado: [0.0425, 0.075, -0.27], culata: 0.12 },
    },
  },
};
const FICHAS = {};
/** La ficha del arma `id` en manos de `bando`: la común más lo propio. */
export function fichaDe(bando, id) {
  const m = modelo(bando, 'armas'), k = m + id; if (FICHAS[k]) return FICHAS[k];
  const A = ARMAS[id], P = PROPIO[m.split('_')[0]]?.[id]; return (FICHAS[k] = P ? { ...A, ...P, nodos: { ...A.nodos, ...P.nodos, magLen: P.magLen ?? A.magLen } } : A);
}

/** Arma el visor de `id`: devuelve la pieza (a construir por el viewmodel) y sus datos ópticos. */
export function armarVisor(id) {
  const asm = new Assembly(id + '-visor'), A = ARMAS[id];
  if (A.reflex) {                              // visor abierto sobre un alza: tapa menos que el tubo
    const [y, z, w, h, len] = A.reflex, o = buildMiniReflex(asm, { w, h, len, y, z, fino: true, matBody: 'alu_fine' });
    return { asm, optica: o, x: 0, sight: [0, y + h * 0.56, z + len * 0.14] };
  }
  if (id === 'pistol') {                       // va sobre la corredera: el espacio es el de ella
    const slideH = 0.0248, y = slideH * 0.5 + 0.0018;
    const o = buildMiniReflex(asm, { w: 0.0246, h: 0.021, len: 0.0455, y, z: 0.014, matBody: 'alu_fine' });
    return { asm, optica: o, sight: [0, 0.036 + y + 0.021 * 0.56, 0.02037], enCorredera: true };
  }
  const [y, z, railTop, rTube, len, hood] = A.visor, x = A.x ?? 0;
  const o = buildOptic(asm, { rTube, len, hood, y, z, railTop, matBody: 'alu_fine', matSteel: 'steel' });
  o.center[0] += x;
  return { asm, optica: o, x, sight: [x, y, o.lensZ] };
}

/** Las armas y los brazos en primera persona, con la malla de la facción que esté puesta. Todas comparten medidas y nombres de piezas. */
export class Pieles {
  constructor(modelos, bando = 'EFE') {
    this.modelos = modelos; this.bando = this.brazos = bando; this.lista = []; this.tris = 0; this.geos = {}; this.A = null;
    this._abre(bando);
  }

  _abre(b) {
    if (this.geos[b]) return this.geos[b];
    const M = this.modelos.m[modelo(b, 'armas')]; if (!M) throw new Error('faltan las armas de ' + b);
    return (this.geos[b] = separar(M));
  }

  _material(brazo) {
    const b = brazo ? this.brazos : this.bando, A = brazo ? null : this.A, o = { de: b, glow: this.modelos.brillo[b], luz: FACCIONES[b].luzArmas };
    return this.modelos.material(modelo(b, 'armas'), A?.color ? { ...o, variante: '-' + A.n, color: A.color, rug: A.rug } : o);
  }

  poner(padre, clave, ex = 1, ey = ex, ez = ex) {
    const g = this.geos[this.bando][clave]; if (!g) throw new Error('falta la pieza ' + this.bando + ' ' + clave);
    const brazo = clave.startsWith('brazo'), m = new THREE.Mesh(g, this._material(brazo));
    m.name = 'piel-' + clave; Object.assign(m.userData, { base: g, clave, brazo }); m.scale.set(ex, ey, ez);
    // recibe la sombra del mundo pero no la tira; siempre está delante de la cámara
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    padre.add(m); this.lista.push(m); this.tris += g.index.count / 3;
  }

  /** Acabado de las armas (no de los brazos): un tinte sobre el material de la facción. */
  acabado(A) { this.A = A; for (const m of this.lista) m.material = this._material(m.userData.brazo); }

  /** Cambia de facción. Con `brazos`, las armas son de una y las manos de otra (un arma juntada del piso). Devuelve false si ya estaba puesta. */
  vestir(bando, brazos = bando) {
    if (bando === this.bando && brazos === this.brazos) return false;
    const G = this._abre(bando), B = this._abre(brazos); this.bando = bando; this.brazos = brazos;
    for (const m of this.lista) { m.geometry = m.userData.base = (m.userData.brazo ? B : G)[m.userData.clave]; m.material = this._material(m.userData.brazo); }
    for (const t of Object.keys(this.geos)) if (t !== bando && t !== brazos) { for (const k in this.geos[t]) this.geos[t][k].dispose(); delete this.geos[t]; }
    return true;
  }

  dispose() { for (const b in this.geos) for (const k in this.geos[b]) this.geos[b][k].dispose(); }
}
