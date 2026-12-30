import * as THREE from 'three';
import { clamp, clamp01 } from './noise.js';
import { resetSpawn } from '../fx/particles.js';
import { P as TILE } from '../fx/atlas.js';

/** Fogonazos, humo, vainas y sonidos de las armas pesadas. Se mezcla con WarSystem. */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _Z = new THREE.Vector3(0, 0, -1);
const az = (a) => (Math.random() - 0.5) * 2 * a;

/** Por arma: perfil del fogonazo, escala, luz, humo que queda en la boca y polvo que levanta del piso. */
const BOCAS = {
  mg: { w: 'lmg', s: 1.5, luz: 0.7, humo: 0.22 }, pesada: { w: 'lmg', s: 1.5, luz: 0.6, humo: 0.2 }, coax: { w: 'lmg', s: 1.1, luz: 0.5 },
  aa: { w: 'sniper', s: 1.5, luz: 0.8, humo: 0.32 }, avion: { w: 'lmg', s: 1.8, luz: 0.5 }, nave: { w: 'lmg', s: 1.6, luz: 0.5 },
  canon: { w: 'sniper', s: 4.4, luz: 2, lengua: 1, nube: 1 }, obus: { w: 'sniper', s: 6, luz: 2.4, lengua: 1.5, nube: 1.8 }, cohete: { w: 'shotgun', s: 1.4, luz: 0.8, atras: 1 },
};

export const EFECTOS = {
  boca(kind, pos, dir, v) {
    if (this._silent) return;
    const B = BOCAS[kind], d2 = pos.distanceToSquared(this.ctx.camera.position), grande = B.nube || B.atras;
    if (d2 > (grande ? 340 : 200) ** 2) return;
    this.fx.muzzleFlash({ position: pos, direction: dir, weapon: B.w, view: false, intensity: grande ? 2 : 1.1, light: d2 < 3600 ? B.luz : 0, scale: B.s });
    if (B.lengua) {
      // llamarada larga que sale del freno de boca, a los lados y hacia adelante
      for (let i = 0; i < 9; i++) {
        const S = resetSpawn(), k = Math.random(), l = i % 3 - 1; _w.set(-dir.z, 0, dir.x).normalize();
        S.x = pos.x + dir.x * k * 0.8; S.y = pos.y + dir.y * k * 0.8; S.z = pos.z + dir.z * k * 0.8;
        const a = (9 + k * 16) * B.lengua, b = l * (7 + Math.random() * 5) * B.lengua;
        S.vx = dir.x * a + _w.x * b + az(1.5); S.vy = dir.y * a + az(1.5); S.vz = dir.z * a + _w.z * b + az(1.5);
        S.tile = TILE.FIRE; S.size0 = 0.3 * B.lengua; S.size1 = (1 + Math.random() * 0.9) * B.lengua; S.sizeCurve = 0.4; S.life = 0.1 + Math.random() * 0.1; S.drag = 9;
        S.r0 = 1; S.g0 = 0.72; S.b0 = 0.4; S.i0 = 13; S.r1 = 1; S.g1 = 0.24; S.b1 = 0.05; S.i1 = 0.2; S.alphaCurve = 0.6; S.rot = Math.random() * 6.28; S.spin = az(3); S.soft = 0.5; S.seed = Math.random();
        this.fx.emitAdd(S);
      }
    }
    if (B.nube) {
      for (let i = 0; i < 12; i++) { const k = i / 12; this.humo(_v.copy(pos).addScaledVector(dir, k * 2.4 * B.nube), 0.8 * B.nube, { vel: _w.copy(dir).multiplyScalar((16 - k * 9) * B.nube).add({ x: az(1.6), y: az(1) + 0.6, z: az(1.6) }), gris: 0.42, vida: 1.6 + Math.random() * 1.6, alfa: 0.34, freno: 4.2 }); }
      this.fx.hazeRing?.(pos.x, pos.y, pos.z, 0.4 * B.nube, 8, 0.22, 1.2);
      // el tubo sigue humeando un rato
      if (v) { v.humea = 1.8; }
    } else if (B.humo && Math.random() < 0.4) this.humo(pos, B.humo, { vel: _w.copy(dir).multiplyScalar(2.4), gris: 0.55, vida: 0.8, alfa: 0.2 });
    if (B.atras) for (let i = 0; i < 6; i++) this.humo(_v.copy(pos).addScaledVector(dir, -0.8 - i * 0.35), 0.5, { vel: _w.copy(dir).multiplyScalar(-8 + i).add({ x: az(1), y: az(1), z: az(1) }), gris: 0.55, vida: 1.1, alfa: 0.35, freno: 3.4 });
  },

  /** Una bocanada. gris: tono; fuego: probabilidad de que lleve llama. */
  humo(p, s = 1, { vel = null, fuego = 0, gris = 0.4, vida = 1.6, alfa = 0.42, freno = 1.6, sube = 0.5 } = {}) {
    const fx = this.fx;
    if (!fx.emitLit || this._silent || p.distanceToSquared(this.ctx.camera.position) > 260 * 260) return;
    const S = resetSpawn();
    S.x = p.x + az(0.2 * s); S.y = p.y + az(0.2 * s); S.z = p.z + az(0.2 * s);
    if (vel) { S.vx = vel.x; S.vy = vel.y; S.vz = vel.z; }
    S.life = vida * (0.8 + Math.random() * 0.4); S.size0 = 0.45 * s; S.size1 = 2.2 * s; S.sizeCurve = 0.6; S.drag = freno; S.gravity = sube;
    S.r0 = S.g0 = S.b0 = gris * 0.85; S.r1 = S.g1 = S.b1 = gris; S.alpha = alfa; S.alphaCurve = 1.4; S.i1 = 1;
    S.tile = Math.random() < 0.5 ? TILE.SMOKE_A : TILE.SMOKE_B; S.rot = Math.random() * 6.28; S.spin = az(0.8); S.soft = 0.5; S.turb = 0.12 * s; S.turbFreq = 1.2; S.seed = Math.random();
    fx.emitLit(S);
    if (Math.random() < fuego) {
      const F = resetSpawn();
      F.x = p.x; F.y = p.y; F.z = p.z; if (vel) { F.vx = vel.x; F.vy = vel.y; F.vz = vel.z; }
      F.life = 0.16; F.size0 = 0.6 * s; F.size1 = 0.2 * s; F.r0 = 1; F.g0 = 0.6; F.b0 = 0.25; F.i0 = 14; F.r1 = 1; F.g1 = 0.25; F.b1 = 0.04; F.i1 = 0; F.tile = TILE.FIRE; F.rot = Math.random() * 6.28; F.soft = 0.4;
      fx.emitAdd(F);
    }
  },

  /** Nube del despegue: se abre a ras del piso. */
  humareda(p, s = 1) { for (let i = 0; i < 16; i++) { const a = i * 0.393; this.humo(_v.set(p.x + Math.cos(a) * 1.5, p.y - 0.8, p.z + Math.sin(a) * 1.5), 1.4 * s, { vel: _w.set(Math.cos(a) * 9, 1, Math.sin(a) * 9), gris: 0.6, vida: 3, alfa: 0.4, freno: 2.2 }); } },

  /** Una chispa de fuego artificial. */
  chispa(p, vel, c) {
    const S = resetSpawn(); S.x = p.x; S.y = p.y; S.z = p.z; S.vx = vel.x; S.vy = vel.y; S.vz = vel.z; S.tile = TILE.STREAK; S.size0 = 0.34; S.size1 = 0.08; S.stretch = 0.16; S.life = 1.3 + Math.random() * 0.9; S.drag = 1.5; S.gravity = -3.4; S.r0 = S.r1 = c.r; S.g0 = S.g1 = c.g; S.b0 = S.b1 = c.b; S.i0 = 26; S.i1 = 2; S.alphaCurve = 0.7;
    this.fx.emitAdd(S);
  },

  /** Vaina servida: salta para el costado del arma. */
  vaina(p, yaw, s = 1) {
    if (this._silent || p.distanceToSquared(this.ctx.camera.position) > 900) return;
    const l = 1.6 + Math.random() * 1.6; _v.set(Math.cos(yaw) * l, 1.2 + Math.random(), -Math.sin(yaw) * l);
    this.fx.spawnShell(p, _v, { caseLen: 0.045 * s });
  },

  /** Estallido antiaéreo: fogonazo corto y una nubecita negra que queda en el cielo. */
  flak(p) {
    if (this._silent || p.distanceToSquared(this.ctx.camera.position) > 380 * 380) return;
    const S = resetSpawn();
    S.x = p.x; S.y = p.y; S.z = p.z; S.tile = TILE.FLASH_CORE; S.size0 = 0.6; S.size1 = 2.6; S.sizeCurve = 0.4; S.life = 0.09; S.r0 = 1; S.g0 = 0.8; S.b0 = 0.5; S.i0 = 34; S.r1 = 1; S.g1 = 0.35; S.b1 = 0.08; S.i1 = 0; S.soft = 0.3; S.rot = Math.random() * 6.28;
    this.fx.emitAdd(S);
    for (let i = 0; i < 5; i++) this.humo(p, 1 + Math.random() * 0.5, { vel: _w.set(az(5), az(5), az(5)), gris: 0.07, vida: 2.4 + Math.random() * 1.4, alfa: 0.6, freno: 4, sube: -0.1 });
    for (let i = 0; i < 5; i++) {
      const E = resetSpawn(); E.x = p.x; E.y = p.y; E.z = p.z; E.vx = az(26); E.vy = az(26); E.vz = az(26); E.tile = TILE.STREAK; E.size0 = 0.05; E.size1 = 0.02; E.stretch = 0.5; E.life = 0.2 + Math.random() * 0.2; E.drag = 3; E.r0 = 1; E.g0 = 0.7; E.b0 = 0.3; E.i0 = 12; E.r1 = 1; E.g1 = 0.2; E.b1 = 0.04; E.i1 = 0;
      this.fx.emitAdd(E);
    }
    if (this.time - (this._flT ?? 0) > 0.09) { this._flT = this.time; this.audio.play?.('estallido', p, { level: 0.8, maxDist: 420, bus: 'weapons', occlusion: 0 }); }
  },

  /** Sonido de un arma pesada o de algo que pasa por el aire. `mine`: lo dispara el jugador. */
  sound(kind, pos, mine) {
    if (this._silent) return;
    const A = this.audio;
    const tiro = (w, prob = 1) => { if (mine) A._onFire?.({ weapon: w, origin: pos, firstPerson: true }); else if (this.rnd() < prob) this._fireSound(w, pos, 0); };
    switch (kind) {
      case 'mg': tiro('pesada', 0.75); break;
      case 'coax': tiro('lmg', 0.7); break;
      case 'pesada': tiro('pesada', 0.85); break;
      case 'flak': tiro('flak', 0.85); break;
      case 'avion': tiro('avion', 0.7); break;
      case 'nave': tiro('avion', 0.7); break;
      case 'cannon': tiro('canon'); if (mine) this.player.addTrauma(0.3); break;
      case 'obus': tiro('obus'); if (mine) this.player.addTrauma(0.35); break;
      case 'rocket': case 'cohete': if (mine) A.play?.('cohete', null, { level: 1, bus: 'weapons', send: 0.4 }); else A.play?.('cohete', pos, { level: 1, bus: 'weapons', maxDist: 300 }); break;
      case 'suelta': A.play?.('suelta', mine ? null : pos, { level: mine ? 0.8 : 0.5 }); break;
      case 'silbido': A.play?.('silbido', pos, { level: 1, dur: mine || 1.2, noDelay: true, occlusion: 0, maxDist: 160, bus: 'weapons', priority: 0.9 }); break;
      case 'vapor': A.play?.('vapor', mine ? null : pos, { level: mine ? 0.8 : 0.6 }); break;
      case 'fijado': A.play?.('fijado', null, { level: 0.5, bus: 'ui', send: 0 }); break;
      case 'carga': A.play?.('carga', mine ? null : pos, { level: 0.7 }); break;
      case 'goma': A.play?.('goma', mine ? null : pos, { level: mine ? 0.8 : 0.6, maxDist: 140 }); break;
      case 'salta': A.play?.('salta', null, { level: 0.9 }); break;
      case 'puerta': case 'puertaC': A.play?.('puerta', pos, { level: kind === 'puerta' ? 0.55 : 0.42, cierra: kind !== 'puerta', maxDist: 34 }); break;
      case 'pitido': A.play?.('pitido', pos, { level: 1, agudo: !!mine, maxDist: 90, noDelay: true, priority: 0.8 }); break;
      case 'tecla': A.play?.('tecla', mine ? null : pos, { level: 0.6, maxDist: 24 }); break;
      case 'armada': case 'desarmada': A.play?.('tonos', pos, { level: 1, sube: kind === 'armada', maxDist: 80, priority: 0.8 }); break;
      case 'sirena': A.play?.('sirena', null, { level: 0.5, bus: 'ui', send: 0.5, de: this.world.map.de }); break;
      case 'nucleo': A.play?.('casa', pos, { level: 0.8, que: 'nucleo', de: this.world.map.de, maxDist: 34, noDelay: true, priority: 0.3 }); break;
      case 'mania': A.play?.('casa', pos, { level: 0.8, que: 'mania', de: this.world.map.de, ...(pos ? { maxDist: 60 } : { bus: 'ui', send: 0.6 }) }); break;
      case 'corta': A.play?.('perfora', mine ? null : pos, { level: 0.8, maxDist: 160, bus: 'weapons', priority: 0.6 }); A.play?.('traba', mine ? null : pos, { level: 0.9, maxDist: 120, corto: true }); break;
      case 'traba': A.play?.('traba', mine ? null : pos, { level: 0.9, maxDist: 120 }); break;
      case 'prende': A.play?.('prende', mine ? null : pos, { level: 1, maxDist: 150, priority: 0.6 }); break;
      case 'arregla': A.play?.('arregla', mine ? null : pos, { level: 0.8, maxDist: 60 }); break;
      case 'pisada': A.play?.('pisada', pos, { level: 0.9, maxDist: 130, bus: 'weapons', priority: 0.7 }); break;
      case 'bocina': A.play?.('bocina', null, { level: 0.6, bus: 'ui', send: 0.7 }); break;
      case 'retumbo': A.play?.('retumbo', null, { level: 0.9, bus: 'weapons', send: 0.6 }); break;
    }
  },

  /** Qué hay donde explota: agua, nieve, aire, metal, piedra o tierra. */
  sueloDe(p) {
    const w = this.world, M = w.map, P = this.phys;
    if (M.sea != null && !M.ice && p.y < M.sea + 1.2 && w.floor(clamp(p.x, -M.half, M.half), clamp(p.z, -M.half, M.half)) < M.sea - 0.25) return { s: 'agua', y: M.sea };
    const h = P.raycast(_v.set(p.x, p.y + 0.4, p.z), _w.set(0, -1, 0), 5, P.MASK.WORLD);
    if (!h.hit) return { s: 'aire', y: p.y };
    const c = h.surface; return { s: c === 'dirt' ? 'tierra' : c === 'sand' ? (M.nevado ? 'nieve' : 'tierra') : c === 'glass' && M.ice ? 'nieve' : c === 'metal' ? 'metal' : c === 'wood' ? 'madera' : 'piedra', y: h.point.y };
  },

  /** Mejor lugar para que tire el obús de `team`: donde hay más enemigos juntos y ninguno propio cerca. */
  blancoObus(v, team) {
    const c = (v._bl ??= { t: -9 });
    if (c.team === team && this.time - c.t < 1) return c.r;
    c.t = this.time; c.team = team; let best = null, bs = 1.2;
    for (const s of this.soldiers) {
      if (!s.alive || s.team === team || (s.vehicle?.def.fly && !s.vehicle.ground)) continue;
      const d = Math.hypot(s.pos.x - v.pos.x, s.pos.z - v.pos.z); if (d < 45 || d > 320) continue;
      let k = s.spotted > this.time ? 0.8 : 0.3, mal = 0;
      for (const q of this.soldiers) { if (!q.alive) continue; const e = Math.hypot(q.pos.x - s.pos.x, q.pos.z - s.pos.z); if (q.team === team) { if (e < 15) mal = 1; } else if (e < 13) k += q.vehicle ? 0.8 : 0.5; }
      const B = this.world.map.bases[s.team]; if (Math.hypot(B.x - s.pos.x, B.z - s.pos.z) < 36) k -= 1.4;       // no castigar la salida
      if (!mal && k > bs) { bs = k; best = { x: s.pos.x + s.vel.x * 1.5, z: s.pos.z + s.vel.z * 1.5 }; }
    }
    return (c.r = best);
  },
};
export { _Z, clamp01 };
