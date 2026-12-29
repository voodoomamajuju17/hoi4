import * as THREE from 'three';
import { resetSpawn } from '../fx/particles.js';
import { P as TILE } from '../fx/atlas.js';

/**
 * Tipos de munición de vehículos y armas fijas, cortinas de humo, bombas de racimo y fuego. Lo de infantería está en
 * weapons/defs.js (`muni`): cada tipo solo dice en qué se aparta de la bala común.
 *   onda: daño de la explosión, aparte del impacto directo; perdigones: abanico de metralla en vez de proyectil.
 */
export const MUNI = {
  tanque: [
    { n: 'Perforante', uso: 'contra blindados', dmg: 490, onda: 105, r: 3, speed: 185, grav: 4 },
    { n: 'Explosiva', uso: 'contra infantería y casas', dmg: 295, onda: 285, r: 8.2, speed: 135, grav: 6 },
    { n: 'Metralla', uso: 'a menos de 60 m', perdigones: 14, dmg: 34, r: 0, abre: 0.05, alcance: 75, cd: 2.4 },
  ],
  nave: [
    { n: 'Cohetes explosivos', uso: 'contra infantería', dmg: 150, onda: 150, r: 5.4 },
    { n: 'Cohetes perforantes', uso: 'contra blindados', dmg: 235, onda: 45, r: 2.2, speed: 140 },
  ],
  avion: {
    bombas: [{ n: 'Bomba explosiva', uso: 'un solo cráter grande', dmg: 540, r: 10.5 }, { n: 'Bomba de racimo', uso: 'siembra catorce bombitas', dmg: 110, r: 4.5, racimo: 14 }],
    misiles: [{ n: 'Misil guiado', uso: 'sigue al blanco marcado', dmg: 500, r: 6.5, guia: true }, { n: 'Misil de fragmentación', uso: 'recto, contra infantería', dmg: 190, onda: 300, r: 10 }],
  },
  obus: [{ n: 'Explosiva', uso: 'daño en área', dmg: 250, r: 9.5 }, { n: 'Humo', uso: 'tapa la vista 20 s', humo: 11, dmg: 10, r: 2 }],
  aa: [{ n: 'Proximidad', uso: 'estalla cerca de aeronaves', prox: true }, { n: 'Perforante', uso: 'contra vehículos de tierra', k: 2.1 }],
};

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
const az = (a) => (Math.random() - 0.5) * 2 * a;

/** Se mezcla con WarSystem. */
export const MUNICION = {
  /** Cortina de humo: tapa la vista de los bots (y la tuya) mientras dura. */
  cortina(p, r, dur = 17) {
    this.humos.push({ x: p.x, y: p.y, z: p.z, r, t: 0, dur, e: 0 });
    if (this._silent) return;
    this.audio.play?.('vapor', p, { level: 0.9, maxDist: 120 });
    for (let i = 0; i < 14; i++) { const a = i * 0.449; this._nube(p, r, _w.set(Math.cos(a) * r * 1.5, 0.6 + Math.random() * 1.6, Math.sin(a) * r * 1.5), 3.2); }
  },
  _nube(p, r, vel, freno = 1.2) {
    const fx = this.fx; if (!fx.emitLit || Math.hypot(p.x - this.ctx.camera.position.x, p.z - this.ctx.camera.position.z) > 260) return;
    const S = resetSpawn(), g = 1.05 + Math.random() * 0.2;
    S.x = p.x + az(r * 0.5); S.y = p.y + 0.4 + Math.random() * r * 0.35; S.z = p.z + az(r * 0.5); S.vx = vel.x + 0.35; S.vy = vel.y; S.vz = vel.z;
    S.life = 4.4 + Math.random() * 1.6; S.size0 = r * 0.6; S.size1 = r * 1.45; S.sizeCurve = 0.5; S.drag = freno; S.gravity = 0.05;
    S.r0 = g * 0.9; S.g0 = g; S.b0 = g * 1.14; S.r1 = S.r0 * 0.94; S.g1 = S.g0 * 0.94; S.b1 = S.b0 * 0.94; S.alpha = 0.85; S.alphaCurve = 1; S.i1 = 1; S.tile = Math.random() < 0.5 ? TILE.SMOKE_A : TILE.SMOKE_B; S.rot = Math.random() * 6.28; S.spin = az(0.25); S.soft = 1.4; S.turb = 0.35; S.seed = Math.random();
    fx.emitLit(S);
  },
  _cortinas(dt) {
    for (let i = this.humos.length - 1; i >= 0; i--) {
      const h = this.humos[i]; h.t += dt; if (h.t > h.dur) { this.humos.splice(i, 1); continue; }
      if (this._silent || h.t > h.dur - 3.5) continue;
      h.e -= dt; if (h.e < 0) { h.e = 0.13; this._nube(h, h.r, _w.set(az(1.4), 0.35, az(1.4))); }
    }
  },
  /** ¿Hay una cortina entre los dos puntos? */
  tapaHumo(a, b) {
    if (this.world.interior?.tapa(a, b)) return true;             // una puerta cerrada
    for (const h of this.humos) {
      if (h.t < 0.7) continue;
      const cx = h.x - a.x, cy = h.y + h.r * 0.3 - a.y, cz = h.z - a.z, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dy * dy + dz * dz || 1, t = Math.max(0, Math.min(1, (cx * dx + cy * dy + cz * dz) / L2)), r = h.r * 0.85;
      if ((cx - dx * t) ** 2 + (cy - dy * t) ** 2 + (cz - dz * t) ** 2 < r * r) return true;
    }
    return false;
  },

  /** La bomba de racimo se abre: bombitas que saltan y estallan desparramadas. */
  racimo(p, n, team, owner) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + az(0.3), v = 4 + Math.random() * 8; _d.set(Math.cos(a) * v, 5 + Math.random() * 4.5, Math.sin(a) * v); const s = _d.length();
      this.launch({ kind: 'granada', pos: _v.copy(p).setY(p.y + 0.6), dir: _d.multiplyScalar(1 / s), speed: s, dmg: 120, r: 4.6, team, owner, grav: 14, fuse: 0.75 + Math.random() * 0.9, how: 'Bomba' });
    }
  },

  /** Metralla: un abanico de perdigones que sale de la boca. */
  metralla(o, dir, M, v, quien) {
    for (let i = 0; i < M.perdigones; i++) {
      _d.copy(dir).add(_w.set(az(M.abre), az(M.abre * 0.6), az(M.abre))).normalize();
      this.bullet({ origin: o, dir: _d.clone(), dmg: M.dmg, range: M.alcance, shooter: quien, team: v.team, cannon: true, liviano: true, skip: v, weapon: 'Metralla', vehicle: v, tracer: i % 2 === 0 });
    }
  },

  /** Los que alcanzó munición incendiaria siguen ardiendo un rato. */
  _ardiendo(dt) {
    for (const s of this.soldiers) {
      if (!(s.fuego > 0)) continue;
      s.fuego -= dt; if (!s.alive || s.vehicle) { s.fuego = 0; continue; }
      s._fq = (s._fq ?? 0) - dt; if (s._fq > 0) continue; s._fq = 0.25;
      this.humo(_v.set(s.pos.x, s.pos.y + 0.9, s.pos.z), 0.4, { fuego: 1, gris: 0.12, vida: 0.7, alfa: 0.35, sube: 1.6 });
      this.hurt(s, 3.2, s.fuegoDe, s.fuegoHow ?? 'Munición incendiaria');
    }
  },
};
