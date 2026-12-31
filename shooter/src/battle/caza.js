import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, angDiff } from './noise.js';
import { PISO_SAL, PORTON, SITIOS } from './salar.js';
import { Fija, tiroCurvo, G_OBUS } from './fijas.js';
import { Vehicle } from './vehicles.js';
import { artillero } from './puestos.js';
import { bandos, other } from '../facciones/index.js';

/**
 * LA PERSECUCIÓN — una fortaleza que no frena, y los autos que la corren por el salar. Se mezcla con WarSystem; el estado vive en `war.caza`.
 * Todo está medido desde la fortaleza (ver salar.js): un auto que va a su misma velocidad está quieto en el mapa, y lo que se queda parado
 * en el piso se va para atrás a `V` metros por segundo.
 *
 *   paso 0  sacarse de encima a los escoltas         paso 2  enganchar el portón de popa y arrancarlo frenando
 *   paso 1  callar cuatro de las ocho torretas       paso 3  subir por la rampa
 */
export const CAZA = { V: 19.5, km: 8.4, autos: 8, cobradores: 5, torretas: 4, cine: 14 };
const OESTE = Math.PI / 2, LEJOS = 218, ANCHO = 160, CABLE = 25, { sin, cos, hypot, atan2, sign, abs, min, max, PI } = Math;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0), NADA = new THREE.Vector3();
const az = (k) => (Math.random() - 0.5) * 2 * k;

export const PERSECUCION = {
  /** Arma la persecución en vez de una batalla común. */
  _cazaInicio(K) {
    const w = this.world, dos = bandos(), A = K?.ataca ?? this.me.team, Q = other(A), D = { ...CAZA, ...K?.caza }, S = (this.caza = { A, Q, D, autos: D.autos, V: D.V, paso: 0, t: 0, faltan: D.km * 1000, tor: 0, cob: 0, jala: 0, cables: [], barriles: [], anillos: [], torres: [], nx: 0, nz: 0, espera: { [A]: [], [Q]: [] }, mT: 9, bT: 3, polvoT: 0, sale: 0, dif: { recluta: 0.72, veterano: 1, elite: 1.25 }[this.skillId] ?? 1 });
    for (const t of dos) this.tickets[t] = t === A ? D.autos : 99;
    for (const s of this.soldiers) if (s.isBot) { s.unico = true; s.alive = false; s.view.mesh.visible = false; s.cBody.enabled = s.cHead.enabled = false; s.plan = null; s.tT = 0; }
    const G = this.soldiers.filter((s) => s.isBot && s.team === Q);
    SITIOS.forEach(([k, x, y, z, yaw], i) => {
      const v = new Fija(this, Q, k, [x, z, yaw], { hp: k === 'aa' ? 1150 : 880, hx: 1.5, hy: 1.75, hz: 1.5, respawn: 1e9, pmin: -1.05, pmax: 0.6, arco: 1.62, turret: 1.7, muni: null, mg: k === 'aa' ? { dmg: 7.5, rpm: 380, spread: 0.011, cannon: true, calor: 0 } : { dmg: 5.2, rpm: 560, spread: 0.012, calor: 0 }, armor: { bullet: 0.4, cannon: 0.85, blast: 1.25 } });
      v.pos.y = PISO_SAL + y; v._mc = null; v.root.scale.setScalar(1.7); v._place(1); v.torre = i; v.lado = abs(yaw + PI / 2) < 0.1 ? 0 : sign(z); this.vehicles.push(v); S.torres.push(v);
      const b = G[i]; if (b) this._cazaSienta(b, v, 0); });
    // los nuestros vienen de atrás, en montón
    const L = [[150, 5], [160, -9], [167, 19], [172, -23]]; const yo = this.soldiers.includes(this.me); for (let i = 0; i < 4; i++) { const v = this._cazaAuto(A, ...L[i], i === 0 && yo); if (i === 0) S.mio = v; }
    for (const [x, z] of [[96, 46], [84, -48]]) this._cazaAuto(Q, x, z);
    S.motor = { alive: true, driver: true, def: { speed: 20 }, kind: 'bestia', pesado: true, bando: Q, pos: new THREE.Vector3(), vel: NADA, speed: 15 }; this.extraMotor = [S.motor];
    for (const l of this.fx.layers ?? []) l.uniforms.uDrift?.value.set(S.V, 0, 0); this.fx.pisoCorre = PISO_SAL + 0.6;
    this.world.salar.pongaPorton(0); S.g = new THREE.Group(); this.group.add(S.g);
  },
  _cazaSuelta() {
    const S = this.caza; if (!S) return; this.caza = null; this.extraMotor = null; for (const l of this.fx.layers ?? []) l.uniforms.uDrift?.value.set(0, 0, 0); this.fx.pisoCorre = null; for (const b of S.barriles) this.phys.removeCollider(b.collider);
    S.g.removeFromParent(); S.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.propio) o.material.dispose(); } }); this._cazaTambor(false);
  },
  _cazaSienta(b, v, i) {
    b.spawn(v.pos.x, v.pos.z, v.yaw); this.enterVehicle(b, v, i); b.view.mesh.visible = false; b.cBody.enabled = b.cHead.enabled = false; b.pos.set(v.pos.x, v.def.fija ? -60 : v.pos.y, v.pos.z); b.plan = null; b.plT = 0; b.tT = 0.4 + Math.random(); b.seenT = 0; b.lostT = 9;
  },
  /** Un auto con su gente: usa los que quedaron libres. */
  _cazaAuto(t, x, z, mio = false) {
    const S = this.caza, A = t === S.A, L = this.soldiers.filter((s) => s.isBot && s.team === t && !s.alive && !(s.vehicle)); let v = this.vehicles.find((q) => q.bando === t && !q.def.fija && !q.alive && q.listo);
    if (v) { v.home = [x, z, OESTE]; v.root.visible = true; v.spawn(); } else {
      v = new Vehicle(this, t, 'explorador', [x, z, OESTE]); const D = v.def, a = v.art?.arma ?? D.puestos[1].arma;
      v.def = { ...D, hp: A ? 620 : 400, speed: A ? 34 : 33, turn: 1.25, turret: max(4, D.turret ?? 4), pmin: -0.25, pmax: 1.15, cam: 10.5, respawn: 1e9, mg: { ...D.mg, dmg: 25, rpm: 660, calor: 0 } }; v.def.puestos = [{ n: 'Conductor' }, { n: 'Torreta', arma: { ...a, torreta: true, dmg: 25, rpm: 660, calor: 0, pmin: -0.25, pmax: 1.15 } }];
      v.asientos = [null, null]; v.art.arma = { ...v.def.puestos[1].arma }; v.vg = new THREE.Vector3(); this.vehicles.push(v);
    }
    v.def.hp = mio ? 950 : A ? 900 : 560; v.hp = v.def.hp; v.art.arma.dmg = mio ? 25 : A ? 8 : 7 * S.dif; v.vg.set(-S.V, 0, 0); v.listo = v.cayo = v.enR = false; v.tumbo = null; v.nitro = 1; v.turbo = 0; v.lanzas = 3; v.lanzaT = 0; v.roce = 0; v.mano = false; v.ctrl.meta = null; v.age = 1;
    if (mio) { const me = this.me; Object.assign(me, { alive: true, caido: null, killer: null, cls: me.cls ?? 'asalto', safeUntil: this.time + 3 }); this.player.health.reset(true); me.vehicle?.saca(me); v.sienta(me, 0); v.idle = 0; v.override = null; v.aimPoint = null; this.setPlayerActive(false); this._alPuesto(v); this.cam.first = false; S.mio = v; }
    const g = [L[0], L[1]]; let k = 0; if (!mio && g[k]) this._cazaSienta(g[k++], v, 0); if (g[k]) this._cazaSienta(g[k], v, 1); return v;
  },
  /** El jugador sale (o vuelve) a la persecución. */
  _cazaSube() {
    const S = this.caza, me = this.me; if (this.over || S.fin) return false;
    if (!me.alive || !me.vehicle) {
      const vivos = this.vehicles.filter((v) => v.bando === S.A && v.alive && !v.def.fija);
      if (this.tickets[S.A] > vivos.length) this._cazaAuto(S.A, 176, me.pos.z > 0 ? 24 : -24, true);
      else { const v = vivos.sort((a, b) => b.hp - a.hp)[0]; if (!v) return false; const d = v.driver; if (d) { v.saca(d); d.alive = false; } v.def.hp = 950; v.hp = max(v.hp, 500); v.art.arma.dmg = 25; Object.assign(me, { alive: true, caido: null, killer: null, safeUntil: this.time + 3 }); this.player.health.reset(true); v.sienta(me, 0); v.override = null; v.aimPoint = null; v.ctrl.meta = null; v.lanzas = 3; v.nitro = 1; this.setPlayerActive(false); this._alPuesto(v); this.cam.first = false; S.mio = v; }
    }
    S.muerto = 0; me.deadT = 0; this.cam.init = true; this.ctx.events.emit('war:spawned', {}); this.ctx.events.emit('war:vehicle', { v: me.vehicle, on: true }); return true;
  },

  /* ------------------------------------------------------------- cada paso */

  _cazaPaso(dt, animate) {
    const S = this.caza, w = this.world.salar, me = this.me; S.t += dt; w.avanza(S.V * dt); this._fuego.length && this._fuegoPaso(dt); this._cazaChoques(dt);
    const cine = this.ent?.tipo === 'caza' && this.ent.fase !== 'sigue'; this._cazaBarriles(dt); this._cazaAnillos(dt); this._cazaCables(dt); if (animate) this._cazaPolvo(dt); if (cine) return;
    if (!S.arranco) { S.arranco = true; this._cazaTambor(true); }
    S.faltan = max(0, S.faltan - S.V * dt); const vivos = { [S.A]: 0, [S.Q]: 0 };
    // los que cayeron: se cuentan una vez, y si queda repuesto viene otro
    for (const v of this.vehicles) {
      if (v.def.fija) { if (!v.alive && !v.cayo) { v.cayo = v.agotado = true; S.tor++; this._cazaCae(v); this.ctx.events.emit('war:caza', { que: 'torreta', v, faltan: max(0, S.D.torretas - S.tor) }); } continue; }
      if (v.alive) vivos[v.bando]++; else if (!v.cayo) { v.cayo = true; if (v.bando === S.A) S.autos = max(0, S.autos - 1); else { S.cob++; this.ctx.events.emit('war:caza', { que: 'cobrador', v }); } S.espera[v.bando].push(v.bando === S.A ? 7 : S.paso === 0 ? 3 : 24 / S.dif); }
    }
    this.tickets[S.A] = S.autos;                                // acá se cuentan autos, no gente: la chatarra no trae más
    if (S.fin || this.over) return this._cazaFinal(dt);
    if (!me.alive && this.soldiers.includes(me)) { S.muerto = (S.muerto ?? 0) + dt; if (S.muerto > 3.4) { if (this.tickets[S.A] > 0) this._cazaSube(); } }
    for (const t of [S.A, S.Q]) { const E = S.espera[t]; if (!E.length || (E[0] -= dt) > 0) continue; E.shift(); if (t === S.A) { if (this.tickets[t] > vivos[t] && vivos[t] < (me.alive ? 4 : 3)) this._cazaAuto(t, 200, (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 30)); } else if (S.paso === 0 ? S.cob + vivos[t] < S.D.cobradores : S.paso < 3 && vivos[t] < 1 + (S.dif > 1)) this._cazaAuto(t, 206, (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 34)); }
    if (S.paso === 0 && S.cob >= S.D.cobradores) this._cazaSigue(1, vivos); if (S.paso === 1 && S.tor >= S.D.torretas) this._cazaSigue(2, vivos);
    if (S.paso > 0) this._cazaMortero(dt); if (S.paso === 2) this._cazaPorton(dt);
    if (S.abreT != null) { S.abreT += dt; const u = clamp01(S.abreT / 1.25), k = u * u; w.pongaPorton(u < 1 ? max(0.02, k) : 1); if (u >= 1 && S.paso === 2) { this._shake = 1.6; this._cazaTierra(PORTON.x + 13.5, 0, 14, 2.6); this.audio.play?.('impact', _a.set(PORTON.x + 13, PISO_SAL, 0), { surface: 'metal', energy: 3 }); this._cazaSigue(3, vivos); } }
    if (this.tickets[S.A] <= 0) this._cazaFin(S.Q, 'autos'); else if (S.faltan <= 0) this._cazaFin(S.Q, 'ruta');
  },
  _cazaSigue(i, vivos) { const S = this.caza; S.paso = i; S.pasoT = S.t; S.nx = S.nz = 0; if (i === 1 && !vivos[S.Q]) S.espera[S.Q].push(16); this.ctx.events.emit('war:caza', { que: 'paso', i }); },
  _cazaFin(gana, motivo) {
    const S = this.caza; if (S.fin) return; S.fin = motivo; S.finT = 0; S.camara = _a.copy(this.ctx.camera.position).clone(); this._cazaTambor(false); this.over = { winner: gana, time: this.time, motivo, autos: S.autos }; this.ctx.events.emit('war:end', this.over);
  },
  /** Después de terminar: el auto se pierde adentro, o la fortaleza se va y nos quedamos mirándola. */
  _cazaFinal(dt) { const S = this.caza; S.finT += dt; if (S.fin === 'abordaje' && S.mio) { S.mio.ctrl.meta = 6; } },
  _cazaCam(dt) {
    const S = this.caza, cam = this.ctx.camera, t = S.finT; this._setFov(this.ctx.config.fov * 0.92); const tr = this._shake = damp(this._shake ?? 0, 0, 3, dt);
    if (S.fin === 'abordaje') { const k = smooth(0, 1.6, t); _a.set(lerp(S.camara.x, 101, k), lerp(S.camara.y, PISO_SAL + 7.5, k), lerp(S.camara.z, 9, k)); _b.set(66, PISO_SAL + 9.4, 0); }
    else { S.camara.x += S.V * dt * smooth(0, 1.5, t); _a.copy(S.camara); _a.y = max(_a.y, PISO_SAL + 1.4); _b.set(0, PISO_SAL + 20, 0); }
    cam.position.copy(_a); _m.lookAt(_a, _b, _Y); _q.setFromRotationMatrix(_m); cam.quaternion.slerp(_q, 1 - Math.exp(-5 * dt)); cam.position.y += az(tr * 0.05);
  },

  /** Te reventaron el auto: la cámara se queda corriendo al lado mientras los restos se van para atrás. */
  _cazaCaido(dt) {
    const S = this.caza, cam = this.ctx.camera, v = S.mio; if (!v || !this.soldiers.includes(this.me)) return; const t = S.muerto ?? 0, z = v.pos.z, l = z >= 0 ? 1 : -1; if (t < 0.12 || !S.cc) S.cc = { x: v.pos.x - 7, z: z + l * 6 }; if (abs(S.cc.z) < 38 && S.cc.x < 78) S.cc.x += 14 * dt;
    _a.set(S.cc.x, PISO_SAL + 3.4 + t * 0.7, S.cc.z); _b.copy(v.pos).setY(v.pos.y + 0.8); if (v.pos.x > S.cc.x + 60) _b.set(S.cc.x + 60, PISO_SAL + 2, v.pos.z); cam.position.lerp(_a, 1 - Math.exp(-7 * dt)); _m.lookAt(cam.position, _b, _Y); _q.setFromRotationMatrix(_m); cam.quaternion.slerp(_q, 1 - Math.exp(-8 * dt)); this._setFov(this.ctx.config.fov * 0.95);
  },

  /* ---------------------------------------------------------------- autos */

  /** Reemplaza a Vehicle.update mientras dura la persecución. */
  _cazaMarcha(v, dt) {
    if (!v.alive) return this._cazaChatarra(v, dt); const c = v.ctrl, S = this.caza, D = v.def;
    v.cdShell -= dt; v.cdMg -= dt; v.recoil = damp(v.recoil, 0, 5, dt); v.mal.oruga = v.mal.torre = v.mal.motor = 0; v.cojea = 0; if (!v.driver) { c.fwd = c.steer = 0; c.fire = false; c.meta = S.V * 0.7; const b = v.asientos[1]; if (b?.isBot) { v.saca(b); v.sienta(b, 0); } }
    v.lanzaT = max(0, v.lanzaT - dt); if (v.lanzas < 3 && (v.cargaL = (v.cargaL ?? 7) - dt) <= 0) { v.lanzas++; v.cargaL = 7; if (v === this.me.vehicle) this.sound('carga', v.pos, true); }
    this._cazaMueve(v, dt, c); if (!v.alive) return;
    // torreta
    const A = v.art, art = v.artilleroDe, manual = v.driver?.isPlayer && (c.fire || !art), g = art && !manual ? A : null, k = g ? g.ctrl : c, aim = (g ?? v).override ?? { yaw: k.aimYaw, pitch: k.aimPitch };
    v.turretYaw += clamp(angDiff(aim.yaw, v.turretYaw), -D.turret * dt, D.turret * dt); v.gunPitch = damp(v.gunPitch, clamp(aim.pitch, D.pmin, D.pmax), 12, dt);
    if (manual && art) A.ctrl.fire = false; v._artilleria(dt); v._place(dt);
    if (manual && c.fire) { const a = v.asientos[1]; v.asientos[1] = null; v._weapons(dt, c); v.asientos[1] = a; }
    if (this.time - (v.lastHit ?? -9) > 5 && v.hp < D.hp) v.hp = min(D.hp, v.hp + D.hp * 0.028 * dt);
    if (!this._silent) {
      if (v.hp < D.hp * 0.35 && (v._smoke = (v._smoke ?? 0) - dt) < 0) { v._smoke = 0.12; this.smoke(_a.copy(v.pos).setY(v.pos.y + 1.3), 0.9, v.hp < D.hp * 0.17 ? 0.7 : 0.1); }
      const cola = _a.set(v.pos.x + sin(v.yaw) * 1.9, v.pos.y + 0.25, v.pos.z + cos(v.yaw) * 1.9);
      if (!v.enR && (v.polT = (v.polT ?? 0) - dt * (0.4 + abs(v.speed) / 26 + abs(v.derrape ?? 0) * 0.12)) < 0) { v.polT = 0.075; this._cazaTierra(cola.x, cola.z, 0.7, 1 + abs(v.derrape ?? 0) * 0.07, 1); }
      if (v.turbo > 0.4 && (v.fuT = (v.fuT ?? 0) - dt) < 0) { v.fuT = 0.028; for (const s of [-0.5, 0.5]) this.smoke(_b.set(cola.x + cos(v.yaw) * s, v.pos.y + 0.75, cola.z - sin(v.yaw) * s), 0.34, 1, 0.4); }
    }
  },
  _cazaMueve(v, dt, c) {
    const S = this.caza, V = S.V, D = v.def, g = v.vg, yo = !!v.driver?.isPlayer && c.meta == null, R = this.world.salar.rampa(v.pos.x, v.pos.z), sube = R != null && (v.enR || R - v.pos.y < 1.1);
    const quiere = c.nitro && v.nitro > 0.01 && !(yo && c.fwd < 0); v.turbo = damp(v.turbo, quiere ? 1 : 0, 6, dt); v.nitro = clamp01(v.nitro + (quiere ? -0.27 : 0.085) * dt); let sn = sin(v.yaw), cs = cos(v.yaw), s = -(g.x * sn + g.z * cs), l = g.x * cs - g.z * sn;
    if (sube) {
      // sobre la chapa se anda como en la fortaleza misma: quieto es quieto
      if (!v.enR) { v.enR = true; v.sf = max(7, s - V); this._shake = max(this._shake ?? 0, v === this.me.vehicle ? 0.8 : 0); this.audio.play?.('impact', v.pos, { surface: 'metal', energy: 1.6 }); }
      const e = angDiff(OESTE, v.yaw); v.sf += clamp((yo ? (c.fwd > 0 ? 15 : c.fwd < 0 ? -8 : 8) : 12) - v.sf, -14 * dt, 14 * dt); v.yawRate = damp(v.yawRate, (yo ? c.steer : 0) * 0.7 + e * 1.8, 7, dt); v.yaw += v.yawRate * dt; sn = sin(v.yaw); cs = cos(v.yaw);
      v.pos.x -= sn * v.sf * dt; v.pos.z = clamp(v.pos.z - cs * v.sf * dt, -PORTON.medio + 1.4, PORTON.medio - 1.4); v.vel.set(-sn * v.sf, 0, -cs * v.sf); g.set(v.vel.x - V, 0, v.vel.z); v.speed = v.sf; v.derrape = 0;
      if (v.pos.x < PORTON.x - 1.2) { if (!S.fin && (v === this.me.vehicle || !this.soldiers.includes(this.me))) { S.mio = v; this._cazaFin(S.A, 'abordaje'); } else if (!S.fin) { v.pos.x = PORTON.x - 1.2; v.sf = 0; } v.pos.x = max(v.pos.x, 67.4); } return;
    }
    if (v.enR) { v.enR = false; s = -(g.x * sn + g.z * cs); l = 0; }
    const e = angDiff(OESTE, v.yaw), top = D.speed * (1 + 0.38 * v.turbo), meta = yo ? (c.fwd > 0 ? lerp(V, top, c.fwd) : c.fwd < 0 ? 3 : abs(e) < 1.1 ? V : 8) : min(c.meta ?? V, top), a = (meta > s ? 11 + 15 * v.turbo + (yo ? 2 : 0) : yo && c.fwd < 0 ? 21 : 13) * dt; s += clamp(meta - s, -a, a);
    const mano = yo && c.mano, giro = D.turn * clamp01(abs(s) / 7) * lerp(1, 0.74, clamp01((s - 20) / 24)) * (mano ? 1.5 : 1); v.yawRate = damp(v.yawRate, c.steer ? c.steer * giro : yo && abs(e) < 1 ? clamp(e * 1.7, -0.85, 0.85) : 0, 7, dt); v.yaw += v.yawRate * dt; l *= Math.exp(-(mano ? 1.2 : 3.6) * dt);
    { const gx = -sn * s + cs * l, gz = -cs * s - sn * l; g.set(gx, 0, gz); }
    // la velocidad es del piso: al doblar el auto sigue derecho un poco, y eso es el derrape
    v.derrape = l; v.speed = s; let x = v.pos.x + (g.x + V) * dt, z = v.pos.z + g.z * dt;
    if (x > LEJOS) { x = LEJOS; if (g.x > -V) g.x = damp(g.x, -V - 1, 3, dt); } if (x < -150) { x = -150; g.x = max(g.x, -V); } if (abs(z) > ANCHO) { z = sign(z) * ANCHO; g.z = -sign(z) * 3; }
    v.roce -= dt; const P = this._cazaCasco(v, x, z, dt); if (!v.alive) return; x = P.x; z = P.z;
    // la rampa abierta, vista de costado, es una pared
    if (R != null) { z = sign(v.pos.z || 1) * (PORTON.medio + 1.9); g.z = sign(z) * 3; this._cazaRaspa(v, dt, 0, -sign(z)); }
    if (abs(z) > 34) { const o = this.world.salar.choca(x, z, 1.5); if (o && v.roce <= 0) { v.roce = 0.6; const F = hypot(g.x, g.z); this._cazaGolpe(v, o.poste ? 50 : 24 + F * 4.6, null, o.poste ? 'Poste' : 'Choque'); if (!v.alive) return; g.multiplyScalar(o.poste ? 0.86 : 0.5); if (!o.poste) { const q = sign(z - o.z) || 1; g.z = q * 7; z += q * 0.5; } } }
    v.pos.x = x; v.pos.z = z; v.vel.set(g.x + V, 0, g.z);
  },
  /** Las cuatro orugas: de frente te pisan, de costado te raspan. */
  _cazaCasco(v, x, z, dt) {
    const D = v.def, sn = abs(sin(v.yaw)), cs = abs(cos(v.yaw)), a = sn * D.hz + cs * D.hx, b = cs * D.hz + sn * D.hx, g = v.vg, V = this.caza.V;
    for (const X of [-37.3, 37.3]) for (const Z of [-23, 23]) {
      const dx = x - X, dz = z - Z, px = 21.6 + a - abs(dx), pz = 7.1 + b - abs(dz); if (px <= 0 || pz <= 0) continue;
      if (dx < 0 && px < 3.4 && abs(dz) < 7.4) { this._cazaPisa(v); return P0; }                    // quedó adelante de la oruga
      if (dx > 0 && px < pz) { x = X + 21.6 + a; g.x = max(g.x, -V + 2.5); this._cazaRaspa(v, dt, -1, 0); } else { const q = sign(dz) || 1, c = max(0, -g.z * q); z = Z + q * (7.1 + b); g.z = q * max(2.6, c * 0.35); this._cazaRaspa(v, dt, 0, -q, c); }
    }
    P0.x = x; P0.z = z; return P0;
  },
  _cazaRaspa(v, dt, nx, nz, c = 0) {
    if (v.roce <= 0 && c > 2) { v.roce = 0.45; this._cazaGolpe(v, 12 + (c - 2) * 11, null, 'Contra las orugas'); } else v.damage(34 * dt, null, 'crash'); if (this._silent || !v.alive) return;
    if ((v.chT = (v.chT ?? 0) - dt) < 0) { v.chT = 0.05; const P = this.phys; P.emitImpact(v.pos.x + nx * 1.6, v.pos.y + 0.9 + Math.random() * 0.6, v.pos.z + nz * 1.1, -nx, 0.2, -nz, nx + 1, 0, nz, P.SURFACE.metal, 30, false, null); if (v === this.me.vehicle) this._shake = max(this._shake ?? 0, 0.5); }
  },
  _cazaGolpe(v, dano, by, how) { this.audio.play?.('impact', v.pos, { surface: 'metal', energy: min(3, 0.8 + dano / 60) }); if (v === this.me.vehicle) this._shake = max(this._shake ?? 0, min(2, dano / 60)); v.damage(dano, by, how); },
  _cazaPisa(v) { v.pisado = true; const k = this.time - (v.lastHit ?? -9) < 5 ? v.lastBy : null; this._shake = max(this._shake ?? 0, v === this.me.vehicle ? 2 : 0.4); v.damage(9999, k, 'Aplastado por la fortaleza'); },
  /** Auto contra auto: se empujan, y el que venía más fuerte sale mejor. */
  _cazaChoques(dt) {
    const L = this.vehicles; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.def.fija || !a.alive || a.enR) continue; for (let j = i + 1; j < L.length; j++) {
      const b = L[j]; if (b.def.fija || !b.alive || b.enR) continue; const dx = (b.pos.x - a.pos.x) / 4.3, dz = (b.pos.z - a.pos.z) / 2.35, d = hypot(dx, dz); if (d >= 1 || d < 1e-3) continue;
      let nx = dx / 4.3, nz = dz / 2.35; const n = hypot(nx, nz); nx /= n; nz /= n; const m = (1 - d) * 1.2; a.pos.x -= nx * m; a.pos.z -= nz * m; b.pos.x += nx * m; b.pos.z += nz * m; const va = a.vg.x * nx + a.vg.z * nz, vb = b.vg.x * nx + b.vg.z * nz, c = va - vb; if (c <= 0) continue;
      a.vg.x -= nx * c * 0.75; a.vg.z -= nz * c * 0.75; b.vg.x += nx * c * 0.75; b.vg.z += nz * c * 0.75; if (c < 2.2 || a.roce > 0 || b.roce > 0) continue; a.roce = b.roce = 0.35;
      const q = a.team === b.team ? 0.12 : 1, f = 16 + (c - 2) * 19, pa = abs(a.vg.z) + abs(a.derrape ?? 0) * 0, ma = va > -vb; void pa; this._cazaGolpe(a, f * q * (ma ? 0.3 : 1) * (a.mio ? 0.8 : 1), b.driver, 'Embestida'); this._cazaGolpe(b, f * q * (ma ? 1 : 0.3), a.driver, 'Embestida');
      if (!this._silent) { const P = this.phys; for (let k = 0; k < 4; k++) P.emitImpact((a.pos.x + b.pos.x) / 2 + az(1), a.pos.y + 0.8 + Math.random() * 0.5, (a.pos.z + b.pos.z) / 2, -nx, 0.5, -nz, nx, 0, nz, P.SURFACE.metal, 40, false, null); }
    } }
  },
  /** El que reventó sigue de largo dando tumbos, y se lo traga el polvo. */
  _cazaChatarra(v, dt) {
    if (v.listo) return; v.dead += dt; const g = v.vg, T = (v.tumbo ??= { y: 0, vy: v.pisado ? 1.5 : 5 + Math.random() * 4, r: v.pisado ? 0 : (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5), p: v.pisado ? 0 : -1 - Math.random() * 3 }); v.pisado = false;
    g.multiplyScalar(Math.exp(-(T.y > 0.05 ? 0.25 : 1.5) * dt)); v.pos.x += (g.x + this.caza.V) * dt; v.pos.z += g.z * dt; T.vy -= 19 * dt; T.y += T.vy * dt; const piso = PISO_SAL + (T.r ? 0.35 : 0);
    if (T.y < 0) { T.y = 0; if (T.vy < -2.5) { T.vy *= -0.42; T.r *= 0.7; T.p *= 0.6; this._cazaTierra(v.pos.x, v.pos.z, 1.5, 1.5, 4); } else { T.vy = 0; const q = Math.exp(-2.4 * dt); T.r *= q; T.p *= q; } }
    v.roll += T.r * dt; v.pitch += T.p * dt; if (!T.vy) v.pitch = damp(v.pitch, 0, 3, dt); v.pos.y = piso + T.y; v.quat.setFromEuler(_e.set(v.pitch, v.yaw, v.roll, 'YXZ')); v.root.position.copy(v.pos).y += 0.7 * (1 - cos(v.roll)); v.root.quaternion.copy(v.quat);
    if ((v._smoke = (v._smoke ?? 0) - dt) < 0) { v._smoke = 0.07; this.smoke(_a.copy(v.pos).setY(v.pos.y + 1), 1.6, v.dead < 5 ? 0.7 : 0.1); } if (v.pos.x > 330 || v.dead > 22) { v.listo = true; v.root.visible = false; v.pos.set(0, -80, 0); }
  },

  /* ----------------------------------------------------------------- bots */

  _cazaBot(b, dt) {
    const v = b.vehicle; if (!b.alive || !v) return; if (v.def.fija) return this._cazaTorre(b, v, dt); b.pos.copy(v.pos); b.vel.copy(v.vel); b.yaw = v.yaw; if (b.asiento) this._cazaTira(b, v, dt); else this._cazaConduce(b, v, dt);
  },
  _cazaVe(v, T) { v.gun.getWorldPosition(_c); return this.phys.lineOfSight(_c, _d.copy(T.pos).setY(T.pos.y + (T.def.fija ? 1.6 : 1.1)), this.phys.MASK.WORLD); },
  _cazaBlanco(v) {
    const S = this.caza, nuestro = v.bando === S.A, yo = v.driver?.isPlayer, L = []; for (const T of this.vehicles) {
      if (!T.alive || T.bando === v.bando || !T.driver) continue; const d = T.pos.distanceTo(v.pos); if (d > (nuestro ? 135 : 100)) continue; if (T.def.fija && (S.paso < 1 || (!yo && S.paso > 1))) continue; let k = d * (T.def.fija ? 1.25 : 0.8); if (T === this.me.vehicle) k *= 0.85;
      if (yo) { _a.copy(T.pos).sub(this.ctx.camera.position).normalize(); _b.set(0, 0, -1).applyQuaternion(this.ctx.camera.quaternion); k = d * 0.35 + Math.acos(clamp(_a.dot(_b), -1, 1)) * 70; } L.push([k, T]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, T] of L.slice(0, 4)) if (this._cazaVe(v, T)) return T; return null;
  },
  _cazaTira(b, v, dt) {
    const quieto = this.ent && this.ent.fase !== 'sigue'; if ((b.tT -= dt) <= 0) { b.tT = 0.45 + Math.random() * 0.3; const T = quieto || this.over ? null : this._cazaBlanco(v); if (T !== b.target) b.seenT = T ? 0.2 : 0; b.target = T; } if (b.target && !b.target.alive) b.target = null;
    b.lostT = b.target ? 0 : 9; b.vet = 0; artillero(b, dt); b.pos.copy(v.pos); if (v.driver?.isPlayer && v.ctrl.fire) v.art.ctrl.fire = false;
  },
  _cazaTorre(b, v, dt) {
    const S = this.caza, c = v.ctrl, sk = this.niveles[b.team]; v.override = null; c.fire = false; if (this.over || (this.ent && this.ent.fase !== 'sigue') || S.t - (S.t0 ?? (S.t0 = S.t)) < 5) { c.aimYaw = v.home[2] + sin(this.time * 0.5 + v.torre) * 0.8; c.aimPitch = -0.2; return; }
    if ((b.tT -= dt) <= 0) {
      b.tT = 0.7 + Math.random() * 0.6; let m = null, k = 1e9; for (const T of this.vehicles) { if (!T.alive || T.bando !== S.A || T.enR) continue; const dx = T.pos.x - v.pos.x, dz = T.pos.z - v.pos.z, d = hypot(dx, dz); if (d > 140 || abs(angDiff(atan2(-dx, -dz), v.home[2])) > 1.55) continue; const q = d * (T === b.target ? 0.75 : 1) * (T === this.me.vehicle && S.t % 14 < 5 ? 1.6 : 1); if (q < k && this._cazaVe(v, T)) { k = q; m = T; } }
      if (m !== b.target) b.seenT = 0; b.target = m; const e = 0.95 * sk.sigma * (S.t < 25 ? 1.6 : 1); b.ex = az(e); b.ey = az(e * 0.7);
    }
    const T = b.target; if (!T?.alive) { c.aimYaw = v.home[2] + sin(this.time * 0.4 + v.torre * 2) * 0.9; c.aimPitch = -0.25; return; }
    b.seenT += dt; v.gun.getWorldPosition(_a); _b.copy(T.pos).addScaledVector(T.vel, 0.12); _b.y += 0.9; c.aimYaw = atan2(-(_b.x - _a.x), -(_b.z - _a.z)) + b.ex; c.aimPitch = atan2(_b.y - _a.y, hypot(_b.x - _a.x, _b.z - _a.z)) + b.ey;
    c.fire = v.lista !== false && abs(angDiff(c.aimYaw, v.turretYaw)) < 0.06 && b.seenT > 0.8 + sk.react && (this.time * 0.42 + v.torre * 0.37) % 1 < 0.42 * min(1.2, S.dif);
  },
  /** Adónde quiere ir un auto, medido desde la fortaleza. Rodea las orugas y esquiva lo que venga. */
  _cazaRumbo(v, dt, tx, tz, { mx = 13, mz = 9, kx = 0.5, kz = 0.85, rampa = false } = {}) {
    const S = this.caza, c = v.ctrl, x = v.pos.x, z = v.pos.z, lado = z >= 0 ? 1 : -1; if (rampa) mz = 6;
    else {
      if (x < 74 && tx > 60 && abs(tz) < 36 && abs(z) > 28) tz = lado * 38; if (tx < 70 && abs(tz) < 37) tz = (tz >= 0 ? 1 : -1) * 38;
      if (x < 72 && sign(tz) !== lado && abs(z) > 10) { tx = 92; tz = lado * 38; } else if (x > 66 && tx < 66 && abs(z) < 35) { tx = max(tx, 86 - (abs(z) / 35) * 12); }
      if (abs(z) > 40) { const q = this.world.salar.esquiva(x, z, 52, 2.4); if (q != null) { tz = q; mz = 12; kz = 1.6; } }
      for (const o of this.vehicles) if (o !== v && o.alive && !o.def.fija && o.bando === v.bando && abs(o.pos.x - x) < 7 && abs(o.pos.z - z) < 4.5) tz += (z >= o.pos.z ? 1 : -1) * 4;
    }
    const gx = min(-5, clamp((tx - x) * kx, -mx, mx) - S.V), gz = clamp((tz - z) * kz, -mz, mz), e = angDiff(atan2(-gx, -gz), v.yaw); c.steer = clamp(e * 3.4, -1, 1); c.meta = hypot(gx, gz); c.nitro = tx - x < -34 && c.meta > 30;
  },
  _cazaConduce(b, v, dt) {
    const S = this.caza, me = this.me, conYo = v === me.vehicle; let P = b.plan; if (v.cable) { v.ctrl.meta = 5; v.ctrl.steer = clamp(angDiff(OESTE, v.yaw) * 3, -1, 1); v.ctrl.nitro = false; return; }
    if ((b.plT = (b.plT ?? 0) - dt) <= 0 || !P || (P.o && !P.o.alive)) { P = b.plan = this._cazaPlan(b, v); b.plT = P.dura; } if (conYo) { const I = this.ctx.input, k = (n) => (I.held?.(n) ? 1 : 0); S.nx = clamp(S.nx + (k('KeyS') - k('KeyW')) * 20 * dt, -60, 60); S.nz = clamp(S.nz + (k('KeyA') - k('KeyD')) * 14 * dt, -50, 50); }
    const n = conYo ? S : NADA2, o = P.o; if (P.tipo === 'sube') return this._cazaRumbo(v, dt, v.pos.x > 90 && abs(v.pos.z) > 3 ? 92 : 60, 0, { rampa: v.pos.x < 104, mz: 7 });
    if (P.tipo === 'embiste') return this._cazaRumbo(v, dt, o.pos.x + clamp(o.vel.x * 0.3, -4, 4), o.pos.z, { mz: 12, kz: 1.7, kx: 0.9 }); if (P.tipo === 'pega') return this._cazaRumbo(v, dt, o.pos.x + P.dx + n.nx, o.pos.z + P.dz + n.nz, {}); this._cazaRumbo(v, dt, P.x + n.nx + sin(this.time * 0.6 + b.stand * 9) * 5, P.z + n.nz + sin(this.time * 0.9 + b.stand * 17) * 3.5, {});
  },
  _cazaPlan(b, v) {
    const S = this.caza, r = Math.random, me = this.me.vehicle, conYo = v === me, cerca = (L) => L.sort((a, q) => a.pos.distanceToSquared(v.pos) - q.pos.distanceToSquared(v.pos))[0];
    if (v.bando === S.Q) {
      if (this.ent && this.ent.fase !== 'sigue') return { tipo: 'va', x: 92, z: v.pos.z >= 0 ? 52 : -52, dura: 1 };
      const L = this.vehicles.filter((q) => q.alive && q.bando === S.A && !q.def.fija && !q.enR), o = me?.alive && r() < 0.55 ? me : cerca(L); if (!o) return { tipo: 'va', x: 110, z: 40, dura: 2 }; const lado = v.pos.z >= o.pos.z ? 1 : -1, cs = abs(v.pos.x - o.pos.x);
      if (b.plan?.tipo === 'pega' && cs < 16 && abs(v.pos.z - o.pos.z) < 14 && r() < 0.62) return { tipo: 'embiste', o, dura: 1.5 }; return { tipo: 'pega', o, dx: az(9), dz: lado * (6 + r() * 6), dura: 1.8 + r() * 1.6 };
    }
    if (S.fin) return { tipo: 'va', x: 120, z: v.pos.z >= 0 ? 24 : -24, dura: 3 }; if (S.paso === 3 && (conYo || !this.soldiers.includes(this.me)) && (conYo || v === S.mio || !S.mio?.alive)) { if (!conYo) S.mio = v; return { tipo: 'sube', dura: 9 }; }
    const esc = this.vehicles.filter((q) => q.alive && q.bando === S.Q && !q.def.fija && q.driver); if (esc.length && (S.paso === 0 || (!conYo && r() < 0.6 && S.escolta !== b))) { const o = cerca(esc); return { tipo: 'pega', o, dx: 9 + r() * 12, dz: (v.pos.z >= o.pos.z ? 1 : -1) * (8 + r() * 9), dura: 3 + r() * 2 }; }
    if (S.paso === 1) { const T = S.torres.filter((q) => q.alive), p = T.find((q) => q === b.torreV) ?? cerca(T.filter((q) => q.lado || r() < 0.5).length ? T.filter((q) => q.lado || r() < 0.5) : T); b.torreV = p; if (!p) return { tipo: 'va', x: 110, z: 30, dura: 2 }; return p.lado ? { tipo: 'va', x: p.pos.x + az(16), z: p.lado * (54 + r() * 16), dura: 5 + r() * 3 } : { tipo: 'va', x: 104 + r() * 16, z: sign(p.pos.z) * (12 + r() * 22), dura: 5 + r() * 3 }; }
    if (S.paso === 2) { const sin_ = !this.soldiers.includes(this.me); if (conYo || (sin_ && !S.engancha?.alive) || S.engancha === v) { if (!conYo) S.engancha = v; return { tipo: 'va', x: 90, z: conYo ? 0 : 7, dura: 3 }; } if (S.t - S.pasoT > 14 && !S.engancha?.alive) { S.engancha = v; return { tipo: 'va', x: 91, z: me && me.pos.z > 0 ? -8 : 8, dura: 4 }; } }
    return { tipo: 'va', x: 112 + r() * 26, z: (v.pos.z >= 0 ? 1 : -1) * (14 + r() * 26), dura: 4 + r() * 3 };
  },

  /* --------------------------------------------------- lo que tira la fortaleza */

  _cazaMortero(dt) {
    const S = this.caza; if ((S.mT -= dt) > 0) return; const L = this.vehicles.filter((v) => v.alive && v.bando === S.A && !v.def.fija && !v.enR && !v.cable); S.mT = (S.mN = ((S.mN ?? 0) + 1) % 3) ? 0.7 : (S.paso === 3 ? 11 : 7.5) / S.dif; const me = this.me.vehicle, v = me && L.includes(me) && Math.random() < 0.5 ? me : L[(Math.random() * L.length) | 0]; if (!v) return;
    const O = _a.set(12 + az(2), PISO_SAL + 38.5, az(9)), D = _b.copy(v.pos), s0 = tiroCurvo(O, D, _c); D.x += clamp(v.vel.x, -9, 9) * s0.t * 0.55 + az(6); D.z += clamp(v.vel.z, -7, 7) * s0.t * 0.55 + az(5); D.y = PISO_SAL; if (abs(D.z) < 36 && D.x < 76) D.z = (D.z >= 0 ? 1 : -1) * 38; const s = tiroCurvo(O, D, _c), dueño = S.torres.find((q) => q.driver)?.driver ?? null;
    this.launch({ kind: 'proyectil', pos: O, dir: _c, speed: s.v, dmg: 360, onda: 360, r: 7, team: S.Q, owner: dueño, grav: G_OBUS, caida: D, vuelo: s.t, fuse: 14, how: 'Mortero de la fortaleza', tipo: 'obus' }); this.sound('obus', O, false); if (!this._silent) for (let i = 0; i < 5; i++) this.humo(O, 2.4, { vel: _d.set(az(3), 7 + i * 2, az(3)), gris: 0.55, vida: 1.8, alfa: 0.4, fuego: i < 2 ? 1 : 0 });
    this._cazaAnillo(D.x, D.z, s.t);
  },
  _cazaAnillo(x, z, T) {
    const S = this.caza; let a = S.anillos.find((q) => q.t <= 0); if (!a) { const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.55, 0.25), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), m = new THREE.Group(); for (const g of [new THREE.RingGeometry(0.93, 1, 48), new THREE.RingGeometry(0.5, 0.54, 36), new THREE.PlaneGeometry(0.05, 0.5).translate(0, 0.75, 0), new THREE.PlaneGeometry(0.05, 0.5).translate(0, -0.75, 0), new THREE.PlaneGeometry(0.5, 0.05).translate(0.75, 0, 0), new THREE.PlaneGeometry(0.5, 0.05).translate(-0.75, 0, 0)]) { const o = new THREE.Mesh(g.rotateX(-PI / 2), mat); o.userData.owNoShadow = o.userData.owNoPrepass = o.userData.propio = true; m.add(o); } S.g.add(m); a = { m, mat, t: 0 }; S.anillos.push(a); }
    a.t = a.T = T; a.x = x; a.z = z; a.m.visible = true;
  },
  _cazaAnillos(dt) { const S = this.caza; for (const a of S.anillos) { if (a.t <= 0) continue; a.t -= dt; if (a.t <= 0) { a.m.visible = false; continue; } a.m.position.set(a.x - S.V * a.t, PISO_SAL + 0.09, a.z); a.m.scale.setScalar(7 * (1 + 0.5 * (a.t / a.T))); a.m.rotation.y += dt * 0.8; a.mat.opacity = 0.35 + 0.5 * abs(sin((a.T - a.t) * (4 + 9 * (1 - a.t / a.T)))); } },
  /** Por popa largan tambores: ruedan para atrás y revientan con el que tengan cerca. */
  _cazaBarriles(dt) {
    const S = this.caza, P = this.phys, w = this.world.salar;
    if (S.paso >= 2 && !S.fin && S.abreT == null && (S.bT -= dt) <= 0) {
      S.bT = (S.cables.length ? 2.6 : 3.6) / S.dif; let b = S.barriles.find((q) => !q.alive); if (!b) { const g = new THREE.Group(), M = w.M; for (const [geo, m, y] of [[new THREE.CylinderGeometry(0.62, 0.62, 1.7, 20), M.rojo, 0], [new THREE.TorusGeometry(0.64, 0.05, 6, 22).rotateX(PI / 2), M.oxido, 0.32], [new THREE.TorusGeometry(0.64, 0.05, 6, 22).rotateX(PI / 2), M.oxido, -0.32], [new THREE.CylinderGeometry(0.635, 0.635, 0.3, 20), M.aviso, 0.62]]) { const o = new THREE.Mesh(geo.translate(0, y, 0).rotateX(PI / 2), m); o.castShadow = true; g.add(o); } S.g.add(g); b = { g, isVehicle: true, barril: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), def: { hz: 0.7, fly: false, armor: { bullet: 1, cannon: 1, blast: 1 } }, team: S.Q, bando: S.Q, name: 'Tambor' }; b.collider = P.addCollider({ shape: 'box', layer: P.LAYER.ACTOR, surface: 'metal', owner: b, part: 'hull', hx: 0.8, hy: 0.8, hz: 0.95 }); b.golpear = (d, t, by) => { b.hp -= d; if (b.hp <= 0 && b.alive) this._cazaRevienta(b, by); return { r: 'entra', dano: d }; }; S.barriles.push(b); }
      const s = Math.random() < 0.5 ? -1 : 1, o = S.cables[0]?.v; b.alive = true; b.hp = 45; b.t = 0; b.g.visible = true; b.collider.enabled = true; b.pos.set(72, PISO_SAL + 5.2, s * (6.6 + Math.random())); b.vel.set(3 + Math.random() * 2, 1, (o ? clamp((o.pos.z - b.pos.z) * 0.34, -5, 5) : -s * (0.5 + Math.random() * 2.6)) + az(0.8)); this.audio.play?.('impact', b.pos, { surface: 'metal', energy: 1 });
    }
    for (const b of S.barriles) {
      if (!b.alive) continue; b.t += dt; b.vel.y -= 15 * dt; b.pos.addScaledVector(b.vel, dt); if (b.pos.y < PISO_SAL + 0.62) { b.pos.y = PISO_SAL + 0.62; if (b.vel.y < -2) { b.vel.y *= -0.38; this._cazaTierra(b.pos.x, b.pos.z, 0.5, 0.7, 2); } else b.vel.y = 0; b.vel.x = damp(b.vel.x, S.V * 0.68, 1.1, dt); } b.g.position.copy(b.pos); b.g.rotation.z += (S.V - b.vel.x + 6) * dt * 0.9; b.collider.setMatrix(_m.makeTranslation(b.pos.x, b.pos.y, b.pos.z));
      if (b.pos.x > 200 || S.fin) { b.alive = false; b.g.visible = false; b.collider.enabled = false; continue; } for (const v of this.vehicles) if (v.alive && v.bando === S.A && !v.def.fija && abs(v.pos.x - b.pos.x) < 2.6 && abs(v.pos.z - b.pos.z) < 1.9 && b.pos.y - v.pos.y < 2.4) { this._cazaRevienta(b, S.torres.find((q) => q.driver)?.driver ?? null, v); break; }
    }
  },
  _cazaRevienta(b, by, v = null) { b.alive = false; b.g.visible = false; b.collider.enabled = false; const p = b.pos.clone(); if (v) this._cazaGolpe(v, 120, by, 'Tambor'); this.explode(p, 6, 130, by?.team === this.caza.A ? by : null, this.caza.Q, { how: 'Tambor', tipo: 'obus' }); if (by?.isPlayer) this.ctx.events.emit('war:hit', { vehicle: true, kill: true }); },

  /* ------------------------------------------------------------ el portón */

  /** ¿Está el auto del jugador en posición para el arpón? */
  _cazaPuede(v = this.me.vehicle) { const S = this.caza; return S?.paso === 2 && S.abreT == null && v && !v.cable && v.alive && v.pos.x > 74 && v.pos.x < 106 && abs(v.pos.z) < 17; },
  _cazaArpon(v) {
    const S = this.caza, s = S.cables.some((c) => c.s === (v.pos.z >= 0 ? 1 : -1)) ? (v.pos.z >= 0 ? -1 : 1) : v.pos.z >= 0 ? 1 : -1, C = { v, s, t: 0, L: max(CABLE - 3, v.pos.x - PORTON.x + 1), m: [] }; v.cable = C; for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6).rotateX(PI / 2), this.world.salar.M.oscuro); o.userData.owNoShadow = true; S.g.add(o); C.m.push(o); } const p = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8).rotateX(PI / 2), this.world.salar.M.oro); S.g.add(p); C.punta = p; S.cables.push(C); this.sound('cohete', v.pos, v === this.me.vehicle); this._shake = max(this._shake ?? 0, v === this.me.vehicle ? 0.6 : 0);
  },
  _cazaCorta(C) { const S = this.caza; C.v.cable = null; for (const o of [...C.m, C.punta]) { o.removeFromParent(); o.geometry.dispose(); } S.cables = S.cables.filter((q) => q !== C); },
  _cazaPorton(dt) {
    const S = this.caza, w = this.world.salar, me = this.me, B = S.engancha; if (B?.alive && !B.cable && B !== me.vehicle && this._cazaPuede(B)) { S.engT = (S.engT ?? 0) + dt; if (S.engT > 1.5) { this._cazaArpon(B); S.engT = 0; } }
    let f = 0; for (const C of S.cables) f += (C.fuerza ?? 0) * (C.v === me.vehicle ? 1 : this.soldiers.includes(me) ? 0.32 : 0.7); if (S.abreT != null) return; S.jala = clamp01(S.jala + (f > 0.05 ? (f * dt) / 6.2 : -dt * 0.02));
    w.hoja.rotation.z = -0.075 * S.jala - (f > 0.05 ? abs(sin(S.t * 31)) * 0.012 * f : 0); if (f > 0.2 && !this._silent && (S.chT = (S.chT ?? 0) - dt) < 0) { S.chT = 0.09; const P = this.phys, s = Math.random() < 0.5 ? -1 : 1; P.emitImpact(PORTON.x + 0.3, PISO_SAL + PORTON.y + (Math.random() < 0.6 ? 0 : 8), s * 5.2, 1, 0.3, 0, -1, 0, 0, P.SURFACE.metal, 50, false, null); }
    for (const [k, n] of [[0.35, 1], [0.7, 2]]) if (S.jala > k && (S.cruje ?? 0) < n) { S.cruje = n; this._shake = 1; this.audio.play?.('impact', _a.set(PORTON.x, PISO_SAL + 8, 0), { surface: 'metal', energy: 3 }); this.ctx.events.emit('war:caza', { que: 'cruje', n }); }
    if (S.jala >= 1) { S.abreT = 0; w.destapa(); for (const C of [...S.cables]) this._cazaCorta(C); this.explode(_a.set(PORTON.x + 1, PISO_SAL + PORTON.y + 7.5, 5).clone(), 3, 1, null, S.A, { tipo: 'vehiculo' }); this.explode(_a.set(PORTON.x + 1, PISO_SAL + PORTON.y + 7.5, -5).clone(), 3, 1, null, S.A, { tipo: 'vehiculo' }); }
  },
  /** El cable: si se tensa, el auto no se puede quedar atrás; lo que frena, tira. */
  _cazaCables(dt) {
    const S = this.caza, w = this.world.salar; for (const C of [...S.cables]) {
      const v = C.v; if (!v.alive || abs(v.pos.z) > 24 || S.paso !== 2) { this._cazaCorta(C); if (v === this.me.vehicle && S.paso === 2) this.ctx.events.emit('war:caza', { que: 'corto' }); continue; } C.t += dt; const u = clamp01(C.t / 0.28);
      _a.set(1, PORTON.hoja - 0.6, C.s * 3.9).applyEuler(w.hoja.rotation).add(w.hoja.position); _a.y += PISO_SAL; _b.copy(v.pos); _b.y += 1.75; const dx = v.pos.x - PORTON.x, d = hypot(dx, v.pos.z), pasa = d - C.L; C.fuerza = 0;
      if (u >= 1 && pasa > -0.4) { const freno = clamp01((S.V - v.speed) / (S.V - 5)); C.fuerza = freno; if (pasa > 0) { const k = pasa / d; v.pos.x -= dx * k; v.pos.z -= v.pos.z * k; const fx = v.vg.x + S.V; if (fx > 0) { v.vg.x = damp(v.vg.x, -S.V * 0.25, 1, dt); v.vel.x = 0; } } if (freno > 0.3 && !this._silent && (C.pT = (C.pT ?? 0) - dt) < 0) { C.pT = 0.05; this._cazaTierra(v.pos.x + az(1), v.pos.z + az(1), 0.6, 1.5, 1); } if (v === this.me.vehicle) this._shake = max(this._shake ?? 0, 0.35 * freno); }
      _d.lerpVectors(_b, _a, u); C.punta.position.copy(_d); C.punta.quaternion.setFromUnitVectors(_c.set(0, 0, 1), _a.clone().sub(_b).normalize()); const cae = C.fuerza > 0.1 ? 0.12 : 1.6 * clamp01((C.L - d) / 9) + 0.2, n = C.m.length, en = (k, o) => o.lerpVectors(_b, _d, k).setY(lerp(_b.y, _d.y, k) - cae * 4 * k * (1 - k) + (C.fuerza > 0.1 ? sin(S.t * 40 + k * 9) * 0.03 : 0)), p = _c, q = new THREE.Vector3(); en(0, p); for (let i = 0; i < n; i++) { en((i + 1) / n, q); const o = C.m[i], l = p.distanceTo(q); o.position.lerpVectors(p, q, 0.5); o.scale.set(1, 1, max(0.01, l)); o.lookAt(q); p.copy(q); }
    }
  },

  /* ---------------------------------------------------------------- mandos */

  /** Teclas propias de la persecución; se llama después de las del vehículo. */
  _cazaTeclas(v, vivo) {
    const S = this.caza, I = this.ctx.input, c = v.ctrl, k = (n) => vivo && I.held(n); if (!this.me.asiento) { c.meta = null; c.nitro = !!(k('ShiftLeft') || k('ShiftRight')); c.mano = !!k('Space'); c.alt = false; } S.apunta = this._cazaPuede(v);
    if (vivo && (I.pressed('KeyE') || I.pressed('KeyF'))) { if (S.apunta) this._cazaArpon(v); else if (v.cable) this._cazaCorta(v.cable); }
    if (vivo && (I.pressed('KeyG') || I.pressed('KeyQ')) && v.lanzas > 0 && v.lanzaT <= 0) { const A = this.me.asiento ? v.art : v; v.lanzas--; v.lanzaT = 0.55; v.cargaL ??= 7; v.gun.getWorldPosition(_a); _a.y += 0.35; _b.copy(A.aimPoint ?? _c.set(-200, 0, 0)).sub(_a); const d = _b.length(); _b.normalize(); _b.y += min(0.12, d * 0.0011); _b.normalize(); this.launch({ kind: 'cohete', pos: _a.addScaledVector(_b, 1.2), dir: _b, speed: 92, dmg: 310, onda: 190, r: 5.5, team: v.bando, owner: this.me, grav: 6, from: v, fuse: 5, how: 'Lanza explosiva' }); this.sound('cohete', v.pos, true); this._shake = max(this._shake ?? 0, 0.5); }
  },

  /* --------------------------------------------------------------- efectos */

  _cazaTierra(x, z, s, k = 1, n = 6) { if (this._silent) return; for (let i = 0; i < n; i++) this.polvo(_c.set(x + az(s), PISO_SAL + 0.15, z + az(s)), NADA, k * (0.9 + Math.random() * 0.5)); },
  _cazaCae(v) { this._cazaRoto = v; if (this._silent) return; this._shake = max(this._shake ?? 0, 0.7); },
  _cazaPolvo(dt) {
    const S = this.caza, cam = this.ctx.camera.position, w = this.world.salar; if (this._silent) return; S.polvoT += dt * ({ min: 6, low: 9, medium: 15 }[this.ctx.config.quality] ?? 20);
    while (S.polvoT > 1) { S.polvoT -= 1; S.pn = ((S.pn ?? 0) + 1) % 8; const o = [[59, -23], [59, 23], [-15, -23], [-15, 23], [59, -23], [59, 23], [66, -10], [66, 10]][S.pn], c = this.world.polvo; this._cazaNube(o[0] + az(3), PISO_SAL + 0.6, o[1] + az(6), 3.2 + Math.random() * 2, c); if (S.pn % 2 === 0) { _a.set(54 + az(1), PISO_SAL + 33, (S.pn % 4 ? 1 : -1) * 15); this.humo(_a, 3.4, { vel: _b.set(-3, 5, 0), gris: 0.07, vida: 3, alfa: 0.5, sube: 1.2, freno: 0.6 }); } }
    for (const v of S.torres) if (!v.alive && (v.huT = (v.huT ?? 0) - dt) < 0) { v.huT = 0.1; this.smoke(_a.copy(v.pos).setY(v.pos.y + 1.4), 1.9, v.dead < 9 ? 0.7 : 0.12); }
    if (w.abre >= 1 && (S.arT = (S.arT ?? 0) - dt) < 0) { S.arT = 0.05; const P = this.phys, z = az(5); P.emitImpact(PORTON.x + 13.7, PISO_SAL + 0.12, z, 0.6, 0.7, 0, -1, 0, 0, P.SURFACE.metal, 60, false, null); if (Math.random() < 0.5) this._cazaTierra(PORTON.x + 14, z, 1, 1.4, 1); }
    // el temblor y el motor, según qué tan cerca esté
    const dx = max(0, abs(cam.x) - 60), dz = max(0, abs(cam.z) - 30), d = hypot(dx, dz); this._shake = max(this._shake ?? 0, 0.3 * clamp01(1 - d / 55)); S.motor.pos.set(-cam.x, PISO_SAL + 10 - cam.y, -cam.z).normalize().multiplyScalar(1 + d * 0.16).add(cam);
  },
  _cazaNube(x, y, z, s, c) { this._cazaQ ??= {}; const v = _d.set(az(1.5) - 2, 1.5 + Math.random() * 2, az(2)); this.polvo(_c.set(x, y, z), v.multiplyScalar(5), s); },
  /** Tambores de guerra: dos compases que se repiten mientras dura la corrida. */
  _cazaTambor(si) {
    if (!si) { const T = this._tambor; this._tambor = null; if (T) { try { T.g.gain.linearRampToValueAtTime(0, T.ac.currentTime + 1.4); T.n.stop(T.ac.currentTime + 1.6); } catch { /* el audio ya se cerró */ } } return; } if (this._silent || this._tambor) return;
    const A = this.audio, ac = A.actx, salida = A.mixer?.buses?.foley?.input ?? ac?.destination; if (!ac || !salida) return; const f = ac.sampleRate, L = 4.8, b = ac.createBuffer(2, Math.floor(f * L), f), iz = b.getChannelData(0), de = b.getChannelData(1);
    const golpe = (t, f0, dec, vol, pan) => { const o = Math.floor(t * f); let fase = 0; for (let i = 0; i < f * dec * 5; i++) { const u = i / f; fase += (2 * PI * (f0 * 0.52 + f0 * 0.48 * Math.exp(-u * 26))) / f; const x = (sin(fase) * Math.exp(-u / dec) + (Math.random() * 2 - 1) * 0.35 * Math.exp(-u * 90)) * vol, k = (o + i) % iz.length; iz[k] += x * (1 - pan); de[k] += x * (1 + pan); } }, N = L / 32;
    for (const n of [0, 6, 8, 14, 16, 22, 24, 27, 30]) golpe(n * N, 92, 0.2, 0.5, 0); for (const n of [3, 5, 11, 13, 19, 21, 29, 31]) golpe(n * N, 176, 0.09, 0.2, 0.35); for (const n of [2, 10, 18, 26, 28]) golpe(n * N, 235, 0.06, 0.13, -0.4); let m = 0; for (let i = 0; i < iz.length; i++) m = max(m, abs(iz[i]), abs(de[i])); for (let i = 0; i < iz.length; i++) { iz[i] /= m; de[i] /= m; }
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = b; n.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.3, ac.currentTime + 2.5); n.connect(g).connect(salida); n.start(); this._tambor = { n, g, ac };
  },

  /* -------------------------------------------------------------- entrada */

  _cazaEntra() { this.ent = { tipo: 'caza', fase: 'espera', t: 0, G: {}, gente: [], motor: this.caza.motor, golpes: 0, n: 0 }; return true; },
  _cazaCine(dt) {
    const E = this.ent, S = this.caza, cam = this.ctx.camera, v = S.mio, M = this.me; if (E.fase === 'espera') return; dt = min(dt, 0.05); E.t += dt; const t = E.t; this.step(dt, true); const T0 = this.time; void T0;
    if (v?.driver?.isPlayer) this._cazaRumbo(v, dt, 132, 5, { kx: 0.4 }); const C = this.cond?.charla; if (C && t > 1.2 + (E.dijo ?? 0) * 3.1 && (E.dijo ?? 0) < C.length) { E.dijo = (E.dijo ?? 0) + 1; this.ctx.events.emit('war:radio', { quien: { name: this.cond.voz ?? 'Radio' }, texto: C[E.dijo - 1] }); }
    let fov = 62, tr = 0.05; const X = v?.pos ?? NADA;
    if (t < 5.4) { _a.set(-96 + S.V * t, PISO_SAL + 1.15, 3.4); _b.set(_a.x + 30, PISO_SAL + lerp(15, 5.5, smooth(1, 3.6, t)), lerp(-3, 0, t / 5)); fov = 76; tr = 0.05 + 0.13 * smooth(0.6, 2.2, t); }
    else if (t < 9.4) { const u = t - 5.4; _a.set(X.x + 19 - u * 1.3, PISO_SAL + 1.5 + u * 0.35, X.z + 11 - u * 0.8); _b.set(60, PISO_SAL + 13, 0); fov = 46; tr = 0.04; }
    else if (t < 12) { const u = (t - 9.4) / 2.6; _a.set(X.x - 6.4 + u * 1.6, X.y + 1.35 + u * 0.35, X.z + 4.4 - u * 1.4); _b.set(X.x + 0.4, X.y + 1.35, X.z); fov = 44; tr = 0.03; }
    else { const k = smooth(12, 14, t); _a.set(X.x + lerp(3, 10.4, k), X.y + lerp(2, 3.9, k), X.z + lerp(4.6, 0, k)); _b.set(X.x - 40, X.y + lerp(3.4, 2.2, k), X.z * (1 - k * 0.0)); fov = lerp(52, this.ctx.config.fov * 0.95, k); }
    cam.position.set(_a.x, _a.y + sin(t * 23) * tr * 0.4 + az(tr * 0.3), _a.z + sin(t * 17) * tr * 0.3); cam.up.set(0, 1, 0); cam.lookAt(_b); this._setFov(fov); cam.updateMatrixWorld(); this._shake = 0; M.pos.copy(X); if (t >= CAZA.cine) this._cazaListo();
  },
  _cazaListo() { const E = this.ent, S = this.caza; if (!E || E.fase === 'sigue') return; E.fase = 'sigue'; this.ent = null; S.t = 0; for (const v of this.vehicles) if (v.alive) v.hp = v.def.hp; S.t0 = null; if (S.mio) { S.mio.ctrl.meta = null; S.mio.ctrl.aimYaw = OESTE; S.mio.ctrl.aimPitch = 0.02; S.mio.turretYaw = OESTE; } this._cazaSube(); this.cam.init = true; this.ctx.events.emit('war:entro', { tipo: 'caza' }); this.ctx.events.emit('war:caza', { que: 'paso', i: 0 }); },
};
const P0 = { x: 0, z: 0 }, NADA2 = { nx: 0, nz: 0 };
