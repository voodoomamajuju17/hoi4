import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, angDiff } from '../battle/noise.js';
import { resetSpawn } from '../fx/particles.js';
import { P as TILE } from '../fx/atlas.js';
import { Cintas } from './cintas.js';
import { Bucles } from './bucles.js';

/**
 * Lo que comparten las armas especiales y los drones: a quién tocan, cómo lastiman, qué se ve y qué se oye. Vale igual para el jugador y para los bots.
 * Se mezcla con WarSystem. `E` es el arma en mano (ver Mano en index.js).
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Vector3();
const az = (a) => (Math.random() - 0.5) * 2 * a;
const enCarro = (s) => s.vehicle && !s.vehicle.def.fija;

export const AYUDA = {
  /** Punto del cuerpo al que se le apunta. */
  medio(t, out) { return t.isVehicle ? (t.dron ? out.copy(t.c) : out.copy(t.pos).setY(t.pos.y + (t.def.fly ? 0 : 1.1))) : out.copy(t.pos).setY(t.pos.y + (t.crouched ? 0.75 : 1.15)); },

  /**
   * Lo primero que toca un rayo desde `o` hacia `dir` tirado por la gente de `team`. Atraviesa a los propios.
   * Devuelve { hit, punto, normal, dist, t: soldado | vehículo | dron | null, cabeza, sup } (siempre el mismo objeto: copiar lo que se guarde).
   */
  toca(o, dir, alcance, team, salvo = null) {
    const P = this.phys, R = (this._tocaR ??= { punto: new THREE.Vector3(), normal: new THREE.Vector3() }), off = salvo ? [salvo] : [];
    const mask = P.MASK.WORLD | P.LAYER.ACTOR | (team !== this.me.team ? P.LAYER.PLAYER : 0); let h = null;
    for (let i = 0; i < 6; i++) {
      for (const c of off) { c._era = c.enabled; c.enabled = false; }
      h = P.raycast(o, dir, alcance, mask); for (const c of off) c.enabled = c._era;
      const a = h.hit ? h.actor : null; if (!a) break;
      if (a.team === team || (a === this.player && this.me.team === team)) { if (a.collider) off.push(a.collider); else if (a.isBot) off.push(a.cBody, a.cHead); else break; continue; }
      break;
    }
    R.hit = !!h?.hit; R.dist = R.hit ? h.distance : alcance; R.t = null; R.cabeza = false; R.sup = null;
    if (R.hit) { R.punto.copy(h.point); R.normal.copy(h.normal); R.t = h.actor === this.player ? this.me : h.actor ?? null; R.cabeza = h.part === 'head'; R.sup = h.surface; } else R.punto.copy(o).addScaledVector(dir, alcance);
    return R;
  },

  /** ¿Se ven? Sin paredes ni, si se pide, humo de por medio. */
  seVen(a, b, humo = false) { return this.phys.lineOfSight(a, b, this.phys.MASK.WORLD) && !(humo && this.tapaHumo(a, b)); },

  /** Enemigos de `team` vivos: soldados a pie, vehículos (con su gente) y drones. fn(blanco, punto del medio). */
  porEnemigo(team, fn) {
    for (const s of this.soldiers) if (s.alive && s.team !== team && !enCarro(s) && !(s.isPlayer && this.time < s.safeUntil)) fn(s, this.medio(s, _c));
    for (const v of this.vehicles) if (v.alive && v.team !== team && !v.fuera && !(v.def.fija && !v.driver)) fn(v, this.medio(v, _c));
    for (const d of this.drones) if (d.alive && d.team !== team) fn(d, this.medio(d, _c));
  },

  /**
   * Los que están adentro de un cono que sale de `o` hacia `dir`, del más cercano al más lejano: [{ t, d, c }] (c: coseno con el eje).
   * A los vehículos se les perdona el tamaño. `ve: false` para no pedir línea de tiro.
   */
  enCono(o, dir, alcance, grados, team, { ve = true, solo = null } = {}) {
    const L = [], cs = Math.cos((grados * Math.PI) / 180);
    this.porEnemigo(team, (t, p) => {
      if (solo && !solo(t)) return; _d.copy(p).sub(o); const gordo = t.isVehicle && !t.dron ? t.def.hz * 0.75 : 0.25, d = _d.length(), dd = Math.max(0, d - gordo); if (dd > alcance) return;
      const c = d < 0.05 ? 1 : _d.dot(dir) / d, margen = Math.min(0.9, gordo / Math.max(d, 0.4)); if (Math.acos(clamp(c, -1, 1)) - Math.atan(margen) > Math.acos(cs)) return;
      if (ve) { const col = t.collider; if (col) { col._era = col.enabled; col.enabled = false; } const ok = this.phys.lineOfSight(o, p, this.phys.MASK.WORLD); if (col) col.enabled = col._era; if (!ok) return; }
      L.push({ t, d: dd, c });
    });
    return L.sort((a, b) => a.d - b.d);
  },

  /**
   * Lastima a un soldado, un vehículo o un dron. `tipo` vale para los vehículos (ver blindaje.js): bala, canon, perfora, hueca, explosiva, onda, golpe.
   * `ignora`: saltea el blindaje. Devuelve true si murió.
   */
  lastima(who, t, dano, how, { tipo = 'bala', punto = null, dir = null, cabeza = false, ignora = false, callado = false } = {}) {
    if (!t.alive || dano <= 0) return false; const team = who?.team;
    if (t.isVehicle) {
      if (ignora) t.damage(dano, who, how); else t.golpear(dano, tipo, who, dir ? _w.copy(dir) : null, punto ? _o.copy(punto) : null, how);
      if (who?.isPlayer && !callado) this.ctx.events.emit('war:hit', { vehicle: true, kill: !t.alive });
    } else { if (enCarro(t) && !ignora) return false; this.hurt(t, dano, who, how, cabeza, punto ?? who?.pos ?? null); if (team && t.isBot && t.alive) t.supr = Math.min(1, t.supr + 0.12); }
    return !t.alive;
  },

  /** Lo deja sin reflejos: el bot no tira ni camina derecho, el jugador se sacude y va lento. */
  aturde(t, dur) {
    if (!t.alive || t.isVehicle) return;
    if (t.isPlayer) { if (this.time < t.safeUntil) return; t.frenaT = Math.max(t.frenaT ?? 0, this.time + dur * 0.7); t.aturT = Math.max(t.aturT ?? 0, this.time + dur * 0.6); this.player.addTrauma?.(0.5); }
    else { t.aturT = Math.max(t.aturT ?? 0, this.time + dur); t.seenT = 0; t.view?.golpe?.(0, 0, 1.2); }
  },
  /** Empujón en m/s. Al bot lo corre sin meterlo en una pared; al jugador le cambia la velocidad. */
  empuja(t, dx, dy, dz) {
    if (!t.alive || t.isVehicle || enCarro(t)) return;
    if (t.isPlayer) { const m = this.player.movement; m.velocity.x += dx; m.velocity.y = Math.max(m.velocity.y, 0) + dy; m.velocity.z += dz; if (dy > 0.5) m.grounded = false; return; }
    const e = (t.emp ??= { x: 0, y: 0, z: 0, h: 0 }); e.x += dx; e.z += dz; e.y = Math.max(e.y, dy); const l = Math.hypot(e.x, e.z); if (l > 16) { e.x *= 16 / l; e.z *= 16 / l; } const k = Math.hypot(dx, dz) || 1; t.view?.golpe?.(dx / k, dz / k, Math.min(1.6, k / 5));
  },
  _empPaso(dt) {
    const nav = this.world.nav;
    for (const s of this.soldiers) {
      const e = s.emp; if (!e) continue; if (!s.alive || s.vehicle) { s.emp = null; continue; }
      e.y -= 16 * dt; e.h = Math.max(0, e.h + e.y * dt);
      for (let i = 0; i < 2; i++) { const nx = s.pos.x + (i ? 0 : e.x * dt), nz = s.pos.z + (i ? e.z * dt : 0); if (!nav.blocked(nx, nz) && Math.abs(this.world.floor(nx, nz) - this.world.floor(s.pos.x, s.pos.z)) < 1.4) { s.pos.x = nx; s.pos.z = nz; } else if (i) e.z = 0; else e.x = 0; }
      const f = Math.exp(-(e.h > 0.02 ? 0.6 : 7) * dt); e.x *= f; e.z *= f; s.pos.y = Math.max(s.pos.y, this.world.floor(s.pos.x, s.pos.z) + e.h);
      if (e.h <= 0 && Math.hypot(e.x, e.z) < 0.3) s.emp = null;
    }
  },

  /* ------------------------------------------------------------ dibujo */

  /** ¿Vale la pena dibujar algo acá? */
  seMira(p, lejos = 160) { return !this._silent && p.distanceToSquared(this.ctx.camera.position) < lejos * lejos; },
  /** Tira de luz o cable durante este cuadro (ver cintas.js). */
  cinta(clave, a, b, o) { if (!this._silent) (this._cintas ??= new Cintas(this.group)).ver(clave, a, b, o, this.ctx.camera, this.time); },
  /** Sonido sostenido durante este cuadro (ver bucles.js). `pos` null: en la mano del jugador. */
  bucle(clave, receta, nivel, pos = null, f = 1, lejos = 60) {
    if (this._silent || nivel < 0.01) return; let dist = 0, pan = 0; const cam = this.ctx.camera;
    if (pos) { _v.copy(pos).sub(cam.position); dist = _v.length(); if (dist > lejos) return; _v.applyQuaternion(_q.copy(cam.quaternion).invert()); pan = _v.x / (Math.abs(_v.x) + Math.abs(_v.z) + 1); }
    (this._bucles ??= new Bucles(this.audio)).poner(clave, receta, nivel, { dist, pan, f, lejos });
  },
  /** Un sonido suelto de los especiales (audio/especiales.js) o de los de siempre. */
  suena(kind, pos, mio, o = {}) { if (!this._silent) this.audio.play?.(kind, mio ? null : pos, { level: 1, bus: 'weapons', maxDist: 130, ...o }); },
  /** Partícula de luz: chispa, brasa, gota brillante. */
  destello(p, { vel = null, c = [1, 1, 1], c1 = null, k = 12, s = 0.1, s1 = null, vida = 0.3, tile = TILE.SPARK, estira = 0, freno = 1, cae = 0, alfa = 1, gira = true, turb = 0 } = {}) {
    if (!this.fx.emitAdd) return; const S = resetSpawn(); S.x = p.x; S.y = p.y; S.z = p.z; if (vel) { S.vx = vel.x; S.vy = vel.y; S.vz = vel.z; }
    S.tile = tile; S.size0 = s; S.size1 = s1 ?? s * 0.2; S.life = vida; S.drag = freno; S.gravity = -cae; S.stretch = estira; S.alpha = alfa; S.r0 = c[0]; S.g0 = c[1]; S.b0 = c[2]; S.i0 = k; const e = c1 ?? c; S.r1 = e[0]; S.g1 = e[1]; S.b1 = e[2]; S.i1 = k * 0.1; if (gira) S.rot = Math.random() * 6.28; S.soft = 0.15; S.turb = turb; S.seed = Math.random(); this.fx.emitAdd(S);
  },
  /** Partícula con luz del mundo: humo de color, polvo, agua, arena. */
  nube(p, { vel = null, c = [0.5, 0.5, 0.5], s = 0.6, s1 = null, vida = 1.2, tile = null, estira = 0, freno = 1.4, cae = -0.3, alfa = 0.4, turb = 0.1, suave = 0.5 } = {}) {
    if (!this.fx.emitLit) return; const S = resetSpawn(); S.x = p.x; S.y = p.y; S.z = p.z; if (vel) { S.vx = vel.x; S.vy = vel.y; S.vz = vel.z; }
    S.tile = tile ?? (Math.random() < 0.5 ? TILE.SMOKE_A : TILE.SMOKE_B); S.size0 = s; S.size1 = s1 ?? s * 2.6; S.sizeCurve = 0.7; S.life = vida * (0.85 + Math.random() * 0.3); S.drag = freno; S.gravity = -cae; S.stretch = estira; S.alpha = alfa; S.alphaCurve = 1.2;
    S.r0 = S.r1 = c[0]; S.g0 = S.g1 = c[1]; S.b0 = S.b1 = c[2]; S.i0 = S.i1 = 1; S.rot = Math.random() * 6.28; S.spin = az(0.8); S.soft = suave; S.turb = turb; S.turbFreq = 1.4; S.seed = Math.random(); this.fx.emitLit(S);
  },
  /** Fogonazo de luz en el mundo. */
  luz(p, c, k = 60, dura = 0.12, radio = 14, prio = 1) { if (this.seMira(p, 90)) this.fx.lights?.flash(p.x, p.y, p.z, c[0], c[1], c[2], k, dura, 6, radio, prio); },
  /** Patada del arma del jugador: cámara, brazos y apertura de la mira. */
  patea(E, { sube = 0.01, lado = 0, rola = 0.02, golpe = 0.3, abre = 0, sacude = 0 } = {}) {
    if (!E.mio) { const V = E.who.view; if (V) { V.kick = 1; V.culata = 1.2; } return; }
    const W = this.weapons; W.viewmodel.addRecoil(sube, lado, true); this.player.addRecoil?.(sube, lado, rola, golpe); W._sinceShot = 0; if (abre) W._spread = Math.min(W.current?.spreadMax ?? 6, W._spread + abre); if (sacude) this.player.addTrauma?.(sacude);
  },
  /** Está usando el arma: sale del trote, cuenta como disparo y se lo oye a `r` metros. */
  seOye(E, r = 60) { E.who.tiroT = this.time; if (E.mio) this.weapons._sinceShot = 0; if (this.time - (E.oyeT ?? -9) > 0.4) { E.oyeT = this.time; this.ruido(E.who.pos, E.team, r); } },
};
export { TILE, az, clamp, clamp01, damp, lerp, angDiff, resetSpawn, enCarro };
