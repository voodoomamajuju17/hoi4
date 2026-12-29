import * as THREE from 'three';
import { TILE, clamp01, damp } from '../ayuda.js';

/**
 * LANZALLAMAS CEIBO — una glándula viva que escupe savia prendida. Chorro corto y ancho: quema al que toca, sigue quemando un rato y deja el piso
 * ardiendo. No hay blindaje que lo pare, pero a un tanque le hace poco. Apuntando, el chorro es más fino y llega más lejos.
 */
const N = 'Lanzallamas Ceibo', _v = new THREE.Vector3(), _w = new THREE.Vector3(), r = () => (Math.random() - 0.5) * 2;
const CHORRO = { ruido: [{ tipo: 'lowpass', f: 620, q: 0.6, g: 0.75 }, { tipo: 'bandpass', f: 2300, q: 0.5, g: 0.22 }], am: { f: 17, k: 0.3 } };
const BRASA = { ruido: { tipo: 'bandpass', f: 3100, q: 1.2, g: 0.1 }, am: { f: 29, k: 0.6 } };

export default {
  n: N, d: 'Escupe savia prendida: quema al que toca y deja el piso ardiendo.', como: 'Mantené el gatillo. Apuntando, el chorro es más fino y llega más lejos.', tiros: 300, unidad: 'de savia',
  def: { vel: 0.9, adsFov: 0.88, recoil: { kickBack: 0.006, kickUp: 0.002, roll: 0.01, pitch: 0.001 } },
  mira: { tipo: 'chorro', grados: 9, lejos: 14 },
  bot: { de: 0, a: 12.5, busca: 30, veh: 1, error: 0.05, sosten: [1.6, 3], pausa: [0.2, 0.5], quiere: (w, E, T) => !T.isVehicle || !T.pesado || T.hp < T.def.hp * 0.4 },
  sonidos: { ceibo_prende: [{ ruido: 'pink', tipo: 'lowpass', f: 300, f1: 1900, n: 1, a: 0.03, d: 0.28 }, { onda: 'sine', f: 90, f1: 50, n: 0.5, a: 0.01, d: 0.2 }], ceibo_apaga: [{ ruido: 'pink', f: 1500, f1: 300, q: 0.7, n: 0.6, a: 0.01, d: 0.4 }] },

  paso(w, E, dt) {
    const S = E.S, on = E.gatillo && E.tiros > 0; S.k = damp(S.k ?? 0, on ? 1 : 0, on ? 9 : 14, dt); if (E.aprieta) w.suena('ceibo_prende', E.boca, E.mio); if (E.suelta && S.k > 0.4) w.suena('ceibo_apaga', E.boca, E.mio, { level: 0.6 });
    if (!on) return; const fino = E.dos ? 1 : 0, L = fino ? 18 : 13; E.gasta(dt * 10); w.seOye(E, 55); if (E.tic(dt, 14, 'pat')) w.patea(E, { sube: 0.0006, lado: r() * 0.0006, rola: 0.002, golpe: 0.03 });
    for (let n = E.tic(dt, 10); n > 0; n--) for (const { t, d } of w.enCono(E.ojo, E.mira, L * (0.5 + 0.5 * S.k), fino ? 4.5 : 10, E.team)) {
      const k = 1 - 0.45 * (d / L); if (t.isVehicle) { w.lastima(E.who, t, (t.dron ? 11 : 4.2) * k, N, { ignora: !t.dron, callado: E.t - (S.av ?? -9) < 0.35 }); if (E.t - (S.av ?? -9) >= 0.35) S.av = E.t; continue; }
      t.fuego = Math.max(t.fuego ?? 0, 2.6); t.fuegoDe = E.who; t.fuegoHow = N; w.lastima(E.who, t, 11 * k, N, { punto: E.boca });
    }
    // donde pega, el piso queda prendido
    if (E.tic(dt, 3.4, 'piso')) {
      const T = w.toca(E.ojo, E.mira, L, E.team), x = T.punto.x, z = T.punto.z, y = w.world.floor(x, z); if (T.dist > 2.5 && Math.abs(T.punto.y - y) < 1.8 && !w.fuegos.some((f) => f.how === N && Math.hypot(f.x - x, f.z - z) < 1.3)) { const mios = w.fuegos.filter((f) => f.de === E.id); if (mios.length > 9) mios[0].t = 99; w.fuegos.push({ x, y, z, r: 1.7, t: 0, q: 0, h: 0, dura: 5, owner: E.who, team: E.team, how: N, de: E.id }); }
    }
  },
  vista(w, E, dt) {
    const S = E.S, k = S.k ?? 0, pos = E.mio ? null : E.boca; if (E.enMano) w.bucle(E.id + 'p', BRASA, 0.35 * (1 - k), pos, 1, 25); if (k > 0.03) w.bucle(E.id, CHORRO, 0.9 * k, pos, 0.85 + 0.2 * k);
    if (!w.seMira(E.boca, 90)) return;
    // la gota encendida de la punta
    if (E.enMano && Math.random() < dt * 40) w.destello(E.boca, { vel: _w.set(r() * 0.15, 0.7, r() * 0.15), s: 0.045, s1: 0.01, vida: 0.22, k: 6, c: [1, 0.55, 0.16], tile: TILE.FIRE });
    if (!E.gatillo || E.tiros <= 0) return; const fino = E.dos, V = fino ? 25 : 19, ab = fino ? 0.045 : 0.13; w.luz(E.boca, [1, 0.5, 0.18], 26 * k, 0.1, 13);
    for (let n = E.tic(dt, 95, 'fx'); n > 0; n--) {
      const a = Math.random(), v = V * (0.85 + Math.random() * 0.3); _w.copy(E.dir).multiplyScalar(v); _w.x += r() * ab * v; _w.y += r() * ab * v + 0.8; _w.z += r() * ab * v; _v.copy(E.boca).addScaledVector(E.dir, a * v * dt);
      w.destello(_v, { vel: _w, s: 0.1, s1: 0.9 + Math.random() * 0.8, vida: 0.5 + Math.random() * 0.25, k: 5.5, c: [1, 0.62, 0.24], c1: [1, 0.2, 0.03], tile: TILE.FIRE, freno: 1.1, cae: 2.5, alfa: 0.75, turb: 0.4 });
      if (Math.random() < 0.13) { _w.multiplyScalar(0.7); w.nube(_v.addScaledVector(E.dir, 3), { vel: _w, c: [0.06, 0.05, 0.045], s: 0.4, s1: 2.2, vida: 1.5, alfa: 0.22, cae: -1.6 }); }
      if (Math.random() < 0.1) w.destello(_v, { vel: _w, s: 0.035, vida: 1, k: 18, c: [1, 0.6, 0.2], estira: 0.03, cae: 7 });
    }
  },
};
