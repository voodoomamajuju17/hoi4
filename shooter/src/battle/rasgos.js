import * as THREE from 'three';
import { armaDe } from '../facciones/armas.js';

/**
 * Lo que hacen las armas de cada facción cuando pegan, pican o pasan de largo. Los números están en facciones/armas.js. Se mezcla con WarSystem;
 * vale igual para la bala del jugador (weapons/ballistics.js) y para la de los bots (war.bullet).
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _b = new THREE.Vector3();
/** Superficies en las que una bala pica: hormigón, metal, revoque. */
const DURA = new Set([0, 1, 11]);

export const RASGOS = {
  _rasgoDe: armaDe,
  /** Cuánto sol hay para las armas del Reino: 1 a mediodía, poco de noche o bajo techo. */
  _luzSol() { const w = this.world; this.sol = w.map.interior ? 0.3 : w.cielo?.id === 'noche' || w.map.hour > 20 || w.map.hour < 5 ? 0.3 : w.lluvia ? 0.55 : w.tipoWx === 'arena' ? 0.55 : 1; },

  /** Daño de una bala según el arma de quien tira: distancia, suerte y humo de por medio. */
  _fuerza(R, o, p) {
    let k = 1;
    if (R.loca) { const a = R.loca, r = this.rnd(); k *= a[0] + (a[1] - a[0]) * r * r * 1.1 + (r > 0.94 ? 0.2 : 0); }
    if (R.cerca) { const d = o.distanceTo(p), C = R.cerca; k *= d < C.m ? C.k : d > C.m * 3.6 ? C.lejos : C.k + ((C.lejos - C.k) * (d - C.m)) / (C.m * 2.6); }
    if (R.sol && this.humos.length && this.tapaHumo(o, p)) k *= 0.35;
    return k;
  },

  /** Le dieron a alguien con un arma de la facción de `by`: lo que le queda. `t` es un soldado (el jugador es `me`). */
  _alPegar(t, by, R) {
    if (!t.alive || (t.isPlayer && this.time < t.safeUntil)) return; const T = this.time;
    if (R.veneno && !(t.vehicle && !t.vehicle.def.fija)) { t.venT = T + R.veneno.dura; t.venDe = by; t.venK = R.veneno.dano / R.veneno.dura; t.venQ ??= 0; }
    if (R.clava) { t.clavT = T + R.clava.dura; t.clavK = R.clava.k; }
    if (R.rompe) { t.rotaT = T + R.rompe.dura; t.rotaK = R.rompe.k; }
    if (R.marca) t.spotted = Math.max(t.spotted ?? 0, T + R.marca);
    if (R.corrige && by) this._acierto(by);
  },
  _acierto(by) { if (this.time > (by.corrT ?? 0)) by.corrN = 0; by.corrT = this.time + 1.6; by.corrN = Math.min(5, by.corrN + 1); },

  /** Por cuánto se multiplica la dispersión de alguien: la mira rota que le dejaron y lo que su arma corrige sola. */
  _pulsoArma(s, R = armaDe(s.team)) {
    let k = this.time < (s.rotaT ?? 0) ? s.rotaK : 1;
    if (R.corrige && this.time < (s.corrT ?? 0)) k *= 1 - R.corrige.paso * s.corrN;
    return k;
  },
  /** Cuánto camina alguien al que le clavaron un pilum. */
  _pasoArma(s) { return this.time < (s.clavT ?? 0) ? s.clavK : 1; },

  /** El veneno de las espinas. */
  _venenoPaso(dt) {
    for (const s of this.soldiers) {
      if (!(s.venT > 0)) continue;
      if (!s.alive || this.time > s.venT) { s.venT = 0; s.venQ = 0; continue; }
      s.venQ += dt; if (s.venQ < 0.45) continue; const d = s.venK * s.venQ; s.venQ = 0;
      if (!this._silent && s.view?.mesh.visible && s.pos.distanceToSquared(this.ctx.camera.position) < 2500) this.humo(_v.set(s.pos.x, s.pos.y + 1.1, s.pos.z), 0.16, { gris: 0.3, vida: 0.5, alfa: 0.3, sube: 0.5 });
      this.hurt(s, d, s.venDe, 'Espina', false, s.pos);
    }
  },
  _sanaArma(s) { s.venT = s.clavT = s.rotaT = s.corrT = 0; s.venQ = s.corrN = 0; },

  /**
   * ¿Pica acá? Deja en `out` hacia dónde sale: el reflejo, corregido hacia el enemigo más cercano a esa línea. Picar de frente contra una pared
   * la devuelve, y casi nunca le pega a nadie: lo que rinde es tirar cruzado.
   */
  _pica(p, n, dir, si, team, out) {
    if (!DURA.has(si)) { const c = -(n.x * dir.x + n.y * dir.y + n.z * dir.z); if (c > 0.3 || si === 6 || si === 9) return false; }
    out.copy(dir).addScaledVector(n, -2 * (n.x * dir.x + n.y * dir.y + n.z * dir.z)).normalize();
    let mejor = 0.955, q = null;
    for (const s of this.soldiers) {
      if (!s.alive || s.team === team || (s.vehicle && !s.vehicle.def.fija)) continue;
      _w.set(s.pos.x - p.x, s.pos.y + (s.crouched ? 0.7 : 1.1) - p.y, s.pos.z - p.z); const d = _w.length(); if (d > 45 || d < 0.5) continue;
      const c = _w.multiplyScalar(1 / d).dot(out); if (c > mejor && _w.dot(n) > 0.02) { mejor = c; q = s; _b.copy(_w); }
    }
    if (q) out.copy(_b); return true;
  },
  _ruidoPica(p) { if (!this._silent && p.distanceToSquared(this.ctx.camera.position) < 3600) this.audio.play?.('rebote', p, { level: 0.55, maxDist: 60 }); },
};
