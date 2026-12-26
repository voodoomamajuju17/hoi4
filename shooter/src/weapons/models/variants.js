import { Assembly, box, blob, latheZ, rodZ, tubeZ } from '../geometry.js';
import { WEAPON_DEFS } from '../defs.js';
import { buildRifle } from './rifle.js';
import { buildSmg } from './smg.js';

/**
 * Armas de Magallanes 2100 derivadas de los modelos base: se arma el modelo
 * original y se le suma o cambia geometría antes de fusionar.
 */
export function buildLmg() {
  const m = buildRifle();
  const [, bore, cz] = m.nodes.muzzle;
  // caño pesado con camisa perforada
  const sleeve = tubeZ(0.0175, 0.0145, 0.13, 22);
  m.body.add(sleeve, 'steel', { y: bore, z: cz + 0.05 });
  for (let i = 0; i < 5; i++) {
    const r = tubeZ(0.0195, 0.0145, 0.006, 22);
    m.body.add(r, 'alu', { y: bore, z: cz + 0.02 + i * 0.026 });
  }
  // bípode plegado
  for (const s of [-1, 1]) m.body.add(rodZ(0.0048, 0.0038, 0.17, 10), 'steel', { x: s * 0.017, y: bore - 0.031, z: -0.3, rx: 0.05 });
  m.body.add(box(0.044, 0.012, 0.016, 0.002, 1), 'steel', { y: bore - 0.027, z: -0.385 });
  // tambor
  const mag = new Assembly('lmg-mag');
  const drum = latheZ([[-0.036, 0], [-0.036, 0.05], [-0.03, 0.056], [0.03, 0.056], [0.036, 0.05], [0.036, 0]], 34);
  mag.add(drum, 'polymer', { y: -0.1, ry: Math.PI / 2 });
  mag.add(tubeZ(0.03, 0.024, 0.076, 26), 'steel', { y: -0.1, ry: Math.PI / 2 });
  mag.add(blob(0.026, 0.075, 0.064, 0.004, 2), 'polymer', { y: -0.03 });
  m.moving.magazine = mag;
  m.id = 'lmg'; m.label = 'LMG'; m.fxClass = 'lmg';
  m.magSize = { len: 0.17, w: 0.075, d: 0.11 };
  return m;
}

export function buildSniper() {
  const m = buildRifle();
  const [, bore, cz] = m.nodes.muzzle;
  const L = 0.2;
  m.body.add(rodZ(0.0098, 0.0108, L, 20), 'steel', { y: bore, z: cz - L / 2 });
  m.body.add(tubeZ(0.0155, 0.007, 0.06, 20), 'steel', { y: bore, z: cz - L });
  for (let i = 0; i < 3; i++) m.body.add(box(0.036, 0.007, 0.006, 0.001, 1), 'steel', { y: bore, z: cz - L + 0.012 + i * 0.016 });
  // mira larga montada delante del visor
  const [, sy, sz] = m.nodes.sight;
  m.body.add(tubeZ(0.0185, 0.0165, 0.13, 26), 'alu_fine', { y: sy, z: sz - 0.2 });
  m.body.add(tubeZ(0.0245, 0.0205, 0.05, 28), 'alu_fine', { y: sy, z: sz - 0.25 });
  m.body.add(blob(0.014, 0.018, 0.02, 0.003, 2), 'alu', { y: sy + 0.022, z: sz - 0.15 });
  m.body.add(blob(0.018, 0.014, 0.02, 0.003, 2), 'alu', { x: 0.022, y: sy, z: sz - 0.15 });
  m.body.add(blob(0.024, 0.03, 0.13, 0.006, 3), 'polymer', { y: bore + 0.012, z: 0.16 });
  m.nodes.muzzle = [0, bore, cz - L];
  m.id = 'sniper'; m.label = 'Sniper'; m.fxClass = 'sniper';
  return m;
}

export function buildLauncher() {
  const m = buildSmg();
  const [, bore] = m.nodes.muzzle;
  const z0 = -0.52, R = 0.043, y = bore + 0.002;
  m.body.add(tubeZ(R, R - 0.004, 0.86, 36), 'polymer', { y, z: z0 + 0.43 });
  for (const z of [z0 - 0.012, z0 + 0.2, z0 + 0.58, z0 + 0.84]) m.body.add(tubeZ(R + 0.0055, R - 0.003, 0.03, 36), 'alu', { y, z });
  m.body.add(latheZ([[0, R - 0.002], [0.07, R + 0.02], [0.075, R + 0.02], [0.004, R - 0.006]], 32), 'alu', { y, z: z0 + 0.86 });
  // ojiva
  m.body.add(latheZ([[-0.1, 0], [-0.085, 0.012], [-0.03, 0.036], [0.02, 0.038], [0.05, 0.02]], 26), 'steel_bright', { y, z: z0 - 0.01 });
  m.body.add(box(0.05, 0.02, 0.09, 0.003, 1), 'rubber', { y: y - R - 0.006, z: 0.16 });
  const mag = new Assembly('launcher-mag');
  mag.add(blob(0.018, 0.02, 0.03, 0.003, 2), 'polymer', { y: -0.02 });
  m.moving.magazine = mag;
  m.nodes.muzzle = [0, y, z0 - 0.02];
  m.nodes.sight = [0, m.nodes.sight[1], m.nodes.sight[2]];
  m.id = 'launcher'; m.label = 'Launcher'; m.fxClass = 'shotgun';
  return m;
}

const R = WEAPON_DEFS.rifle, S = WEAPON_DEFS.smg;
export const VARIANT_DEFS = {
  lmg: {
    ...R, id: 'lmg', class: 'lmg', rpm: 690, modes: ['auto'], magSize: 80, reserve: 240, damage: 29, spreadHip: 3.1, spreadAds: 0.36, spreadPerShot: 0.2, spreadMax: 4,
    recoil: { ...R.recoil, pitch: 0.0062, yaw: 0.0028, kickBack: 0.016, patternLength: 80, patternSeed: 0x71e3 },
    adsTime: 0.36, adsFov: 0.76, reloadTac: 3.5, reloadEmpty: 4.3, drawTime: 0.85, tracerEvery: 2, magLen: 0.17,
  },
  sniper: {
    ...R, id: 'sniper', class: 'sniper', rpm: 46, modes: ['semi'], magSize: 5, reserve: 40, damage: 74, muzzleVelocity: 960, dropoff: 0.92, maxRange: 700, penetration: 1.5, tracerEvery: 1,
    spreadHip: 4.5, spreadAds: 0.015, spreadPerShot: 1.2, spreadMax: 6, spreadDecay: 5, scope: true,
    recoil: { ...R.recoil, pitch: 0.034, yaw: 0.004, kickBack: 0.045, kickUp: 0.02, punch: 0.9, patternLength: 5, patternSeed: 0x5a1 },
    adsTime: 0.3, adsFov: 0.24, viewFov: 0.8, reloadTac: 2.7, reloadEmpty: 3.3, drawTime: 0.75,
  },
  launcher: {
    ...S, id: 'launcher', class: 'launcher', launch: true, rpm: 40, modes: ['semi'], magSize: 1, reserve: 5, damage: 360, tracerEvery: 999,
    spreadHip: 1.6, spreadAds: 0.1, spreadPerShot: 1.5, spreadMax: 4,
    recoil: { ...S.recoil, pitch: 0.03, yaw: 0.006, kickBack: 0.05, kickUp: 0.02, punch: 1, patternLength: 4, patternSeed: 0x91 },
    adsTime: 0.34, adsFov: 0.62, reloadTac: 3, reloadEmpty: 3, drawTime: 0.8, hipPos: [0.15, -0.2, -0.3],
  },
};
