import * as THREE from 'three';
import { TILE, clamp01, damp, lerp } from '../ayuda.js';

/**
 * ROTATIVA SUPERÁVIT — «si algo merece un disparo, merece mil». Los caños tardan en agarrar velocidad; después no hay pecho que aguante parado. Calienta:
 * si se pasa, se traba hasta enfriarse. Con el botón de apuntar se la tiene girando sin tirar.
 */
const N = 'Rotativa Superávit', _v = new THREE.Vector3(), _w = new THREE.Vector3(), r = () => (Math.random() - 0.5) * 2;
const MOTOR = { osc: [{ t: 'sawtooth', f: 84, g: 0.08 }, { t: 'square', f: 168, g: 0.03 }, { t: 'sine', f: 505, g: 0.05 }], lp: 1500, ruido: { tipo: 'bandpass', f: 1250, q: 1.6, g: 0.06 } };

export default {
  n: N, d: 'Seis caños y dos mil balas por minuto. Tarda en arrancar y calienta.', como: 'Apuntando gira sin tirar: así sale disparando. Soltá antes de que se ponga al rojo.', tiros: 420, unidad: 'balas',
  def: { vel: 0.78, hipPos: [0.2, -0.27, -0.36], hipRot: [-0.02, 0.16, -0.06], spreadHip: 2.3, spreadAds: 1.5, spreadMax: 4.2, spreadDecay: 5, adsFov: 0.88, recoil: { kickBack: 0.007, kickUp: 0.0024, roll: 0.012, pitch: 0.0016, freq: 11 } },
  mira: { tipo: 'cruz', calor: true },
  bot: { de: 6, a: 78, veh: 1, aire: true, drones: true, error: 0.034, sosten: [1.6, 3], pausa: [0.5, 1.1], quiere: (w, E, T) => !(T.isVehicle && T.pesado) },
  sonidos: { superavit: [{ ruido: 'white', f: 3200, f1: 800, q: 0.7, n: 0.9, a: 0.001, d: 0.05 }, { onda: 'sine', f: 190, f1: 60, n: 0.75, a: 0.001, d: 0.06 }, { golpe: [[2400, 14, 0.3, 0.02]], n: 5 }], superavit_frena: [{ onda: 'sawtooth', f: 300, f1: 60, n: 0.12, a: 0.01, d: 0.7, lp: 900 }] },

  paso(w, E, dt, animate) {
    const S = E.S, quiere = (E.gatillo || E.dos) && !E.trabada && E.tiros > 0; S.v = clamp01((S.v ?? 0) + dt * (quiere ? 1.75 : -0.9)); S.giro = ((S.giro ?? 0) + S.v * dt * 34) % 6.2832; E.carga = S.v;
    E.calor = Math.max(0, E.calor - dt * (E.trabada ? 0.42 : S.tiro > 0 ? 0 : 0.3)); if (E.trabada && E.calor < 0.12) E.trabada = false; S.tiro = 0; if (S.v < 0.02 && S.iba) { S.iba = false; } else if (S.v > 0.5) S.iba = true;
    if (!E.gatillo || E.trabada || S.v < 0.55 || E.tiros <= 0) return; S.tiro = 1; E.calor += dt * 0.2; w.seOye(E, 85); if (E.calor >= 1) { E.trabada = true; E.calor = 1; w.suena('vapor', E.boca, E.mio, { level: 0.9 }); w.suena('superavit_frena', E.boca, E.mio); return; }
    const sk = E.mio ? 1 : w.niveles[E.team].dmg, sp = ((E.mio ? w.weapons.spreadDegrees : 2) * Math.PI) / 180;
    for (let n = E.tic(dt, lerp(15, 32, S.v)); n > 0 && E.tiros > 0; n--) {
      E.gasta(1); _w.copy(E.mio ? E.mira : E.dir); const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * Math.tan(sp), x = Math.cos(a) * q, y = Math.sin(a) * q, l = Math.hypot(_w.x, _w.z) || 1; _v.set(-_w.z / l, 0, _w.x / l); _w.addScaledVector(_v, x); _w.y += y; _w.normalize();
      w.bullet({ origin: (E.mio ? E.ojo : E.boca).clone(), dir: _w.clone(), dmg: 13 * sk, range: 170, shooter: E.who, team: E.team, bot: E.mio ? null : E.who, weapon: N, tracer: !E.mio && Math.random() < 0.4 });
      if (!animate) continue; if (E.mio && Math.random() < 0.6) { const T = w.toca(E.ojo, _w, 170, E.team), l = _v.copy(T.punto).sub(E.boca).length(); if (l > 3) w.destello(E.boca, { vel: _v.multiplyScalar(170 / l), s: 0.03, s1: 0.03, vida: l / 170, k: 26, c: [1, 0.7, 0.35], tile: TILE.STREAK, estira: 0.32, freno: 0, gira: false }); }
      w.suena('superavit', E.boca, E.mio, { level: E.mio ? 0.5 : 0.8, maxDist: 190 }); w.patea(E, { sube: 0.0016, lado: r() * 0.0014, rola: 0.004, golpe: 0.08, abre: 0.05 });
    }
  },
  vista(w, E, dt, P) {
    const S = E.S; for (const o of P.giro ?? []) o.rotation.z = o.userData.r0.z + (S.giro ?? 0); if (S.v > 0.03) w.bucle(E.id, MOTOR, 0.7 * S.v, E.mio ? null : E.boca, 0.35 + 0.75 * S.v);
    if (S.tiro && w.seMira(E.boca, 120)) { w.luz(E.boca, [1, 0.72, 0.35], 30, 0.05, 10); if (E.tic(dt, 30, 'fx')) { w.destello(E.boca, { s: 0.16 + Math.random() * 0.1, s1: 0.05, vida: 0.045, k: 14, c: [1, 0.8, 0.5], tile: Math.random() < 0.5 ? TILE.FLASH_LOBE : TILE.FLASH_CORE }); if (Math.random() < 0.3) w.nube(E.boca, { vel: _w.copy(E.dir).multiplyScalar(3), c: [0.5, 0.5, 0.5], s: 0.08, s1: 0.7, vida: 0.7, alfa: 0.14 }); } }
    if (E.calor > 0.55 && w.seMira(E.boca, 40) && Math.random() < dt * 22 * E.calor) w.nube(E.boca, { vel: _w.set(r() * 0.1, 0.6, r() * 0.1), c: [0.75, 0.75, 0.75], s: 0.03, s1: 0.3, vida: 0.8, alfa: 0.25 });
  },
};
