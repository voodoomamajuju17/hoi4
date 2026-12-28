import * as THREE from 'three';
import { PISO } from './fortaleza.js';
import { angDiff } from './noise.js';
import { cadaNucleo } from '../audio/casas.js';

/**
 * MAÑAS — lo que sabe hacer cada fortaleza por su cuenta. Vale para la dueña mientras tenga la sala B (la de mando); si el que ataca la toma,
 * se corta. `n`: nombre · `d`: qué hace, dicho para el menú · `corto`: para el reloj · `k`: cuántos refuerzos más o menos trae el que ataca, para emparejar.
 * Las que tienen `cada` y `dura` van por tandas: primera a los `cada / 2`, con aviso dos segundos antes.
 */
/** Con cuántos refuerzos ataca cada una, si no es lo común: la formación romana rinde de más en los pasillos. */
export const ASALTA = { NRE: 0.65 };
export const MANAS = {
  ASC: { n: 'Mil ojos', d: 'Las cámaras marcan a los que atacan cada ocho segundos.', k: 1.06 },
  EFE: { n: 'Paredes vivas', d: 'La fortaleza cura a los suyos: a los dos segundos sin recibir un tiro ya se recuperan.', k: 1.2 },
  NAS: { n: 'Espejos del sol', d: 'Cada tanto los espejos apuntan al foso y encandilan al que ataca. No mires al sol.', cada: 34, dura: 5, k: 1.04 },
  FCU: { n: 'Seguridad contratada', d: 'Cuatro torretas de techo cuidan los accesos. Se rompen a tiros, y al rato mandan otra.', k: 1.0 },
  HSN: { n: 'Mamparos estancos', d: 'Las compuertas hacen esperar al que ataca. A los de la casa les abren enseguida.', k: 1.04 },
  APF: { n: 'Tambores de guerra', d: 'Si arman la carga suenan los tambores: todos los de la casa vuelven enseguida y corren más.', dura: 14, k: 0.96 },
  NRE: { n: 'Guardia pretoriana', d: 'Uno de cada tres defensores es pretoriano y aguanta la mitad más.', k: 1.32 },
  ZAL: { n: 'Purga de calderas', d: 'Los caños largan vapor donde se junta el que ataca: quema y no deja ver.', cada: 17, dura: 4.5, k: 0.97 },
  SHD: { n: 'Esclusas', d: 'Cada tanto se inunda el piso de abajo y el que ataca avanza más lento.', cada: 40, dura: 15, k: 1.08 },
  ZJP: { n: 'Apagón', d: 'Cada tanto cortan la luz: el que ataca apunta peor, y los de la casa lo ven igual.', cada: 40, dura: 11, k: 1.06 },
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), CERO = new THREE.Vector3();
const FOSO = { x: 34, z: 0 }, enFoso = (p) => p.x > 16 && p.x < 46 && Math.abs(p.z) < 14;
/** Bocas de vapor: junto a las puertas, donde se amontonan. */
const BOCAS = [[-23, 0, -20], [-23, 0, 20], [-8, 0, -26], [-14, 0, 27], [-1, 0, 30], [9, 0, 24], [24, 4.5, -11], [27, 0, 5], [-20, 4.5, 0], [18.5, 4.5, 0]];
const TORRETAS = [[-6, 6.9, -35.4, Math.PI, 9], [-15, 4.1, 35.6, 0, 5.4], [11, 6.9, 35.4, 0, 9], [29, 8.6, -12.4, Math.PI, 0]];

/** Torreta de techo de la Unión. Para las balas y para los bots es un vehículo chiquito que no se mueve. */
class Torreta {
  constructor(w, team, [x, y, z, yaw, techo]) {
    this.w = w; this.team = team; this.isVehicle = this.viva = this.torreta = true; this.pesado = false; this.kind = 'torreta'; this.name = 'Torreta contratada'; this.def = { armor: { bullet: 1, cannon: 3 }, fija: false, hz: 0.5, hx: 0.5 };
    this.boca = new THREE.Vector3(x, PISO + y, z); this.pos = this.boca.clone().setY(PISO + y - 1.25); this.vel = CERO; this.cas = yaw; this.yaw = yaw; this.pit = 0.25; this.speed = 0; this.crouched = false;
    const g = (this.g = new THREE.Group()), h = (this.h = new THREE.Group()), W = w.world, m = (geo, k, a, b, c, p = h) => { const o = new THREE.Mesh(geo, W.mat(k)); o.position.set(a, b, c); o.userData.owNoShadow = true; p.add(o); return o; };
    g.position.copy(this.boca); m(new THREE.CylinderGeometry(0.34, 0.44, 0.26, 18), 'chapaB', 0, 0.52, 0, g); if (techo) m(new THREE.CylinderGeometry(0.09, 0.09, techo - y - 0.5, 10), 'chapaG', 0, (techo - y + 0.5) / 2, 0, g); else m(new THREE.BoxGeometry(0.2, 0.2, 1.5), 'chapaG', 0, 0.72, -0.72, g);
    m(new THREE.SphereGeometry(0.36, 20, 14), 'chapaB', 0, 0.12, 0); m(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 20), 'chapaR', 0, 0.16, 0);
    for (const s of [-1, 1]) { const c = m(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 10), 'negro', s * 0.17, 0.02, -0.52); c.rotation.x = Math.PI / 2; } this.ojo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 2, 4) })); this.ojo.position.set(0, 0.14, -0.35); h.add(this.ojo); g.add(h); w.group.add(g);
    this.collider = w.phys.addCollider({ shape: 'sphere', layer: w.phys.LAYER.ACTOR, surface: 'metal', owner: this, part: 'hull', radius: 0.46 }); this.collider.setSphere(x, PISO + y + 0.12, z, 0.46); this.nace();
  }
  get turretYaw() { return this.yaw; }
  nace() { this.alive = true; this.hp = 130; this.t = 0; this.mira = 0; this.cd = 0; this.rafaga = 0; this.T = null; this.busca = 0; this.collider.enabled = true; this.h.visible = true; }
  damage(k, by) {
    if (!this.alive || by?.team === this.team) return; this.hp -= k; if (this.hp > 0) return;
    this.alive = false; this.t = 55; this.collider.enabled = false; this.h.visible = false; this.w._boom(this.boca, 1.6, 'granada'); if (by) { by.score += 100; if (by.isPlayer) this.w.note('Torreta rota', '+100'); }
  }
  /** No tiene placas: todo le entra igual (ver blindaje.js). */
  golpear(k, tipo, by) { if (!this.alive || !(k > 0)) return null; this.damage(k, by); return { r: 'entra', zona: 'costado', dano: k, que: null }; }
  expone() { return 1; }
  paso(dt, on) {
    const w = this.w; if (!this.alive) { if ((this.t -= dt) <= 0) this.nace(); return; }
    if ((this.busca -= dt) < 0) { this.busca = 0.3; let b = null, bd = 21 * 21; if (on) for (const s of w.soldiers) { if (!s.alive || s.team === this.team || s.vehicle || (s.isPlayer && w.time < s.safeUntil)) continue; const d = s.pos.distanceToSquared(this.boca); if (d < bd && w.phys.lineOfSight(this.boca, _v.copy(s.pos).setY(s.pos.y + 1.2), w.phys.MASK.WORLD) && !w.tapaHumo(this.boca, _v)) { b = s; bd = d; } } if (b !== this.T) { this.T = b; this.mira = 0; if (b?.isPlayer) w.sound('fijado', null); } }
    const T = this.T?.alive ? this.T : null; let y = this.cas + Math.sin(w.time * 0.6 + this.cas + this.boca.x) * 1.1, p = 0.3; if (T) { _d.copy(T.pos).setY(T.pos.y + 1.05).sub(this.boca); y = Math.atan2(-_d.x, -_d.z); p = Math.atan2(-_d.y, Math.hypot(_d.x, _d.z)); }
    const a = angDiff(y, this.yaw); this.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, a)); this.pit += (p - this.pit) * Math.min(1, dt * 7); this.h.rotation.set(-this.pit, this.yaw, 0, 'YXZ'); this.ojo.material.color.setRGB(...(!on ? [0.1, 0.1, 0.12] : T ? [6, 0.3, 0.1] : [0.2, 2, 4]));
    if (!T || !on || Math.abs(a) > 0.14) return; if ((this.mira += dt) < 0.85 || (this.cd -= dt) > 0) return;
    if (this.rafaga <= 0) this.rafaga = 5; this.rafaga--; this.cd = this.rafaga > 0 ? 0.11 : 1.5; const e = 0.045, r = () => (w.rnd() + w.rnd() - 1) * e;
    _d.normalize(); _d.x += r(); _d.y += r(); _d.z += r(); _d.normalize(); _w.copy(this.boca).addScaledVector(_d, 0.8); w.bullet({ origin: _w, dir: _d.clone(), dmg: 10, range: 40, shooter: null, team: this.team, skip: this, weapon: 'Torreta contratada', tracer: true }); w.sound('coax', _w);
  }
  suelta() { this.w.phys.removeCollider(this.collider); this.g.removeFromParent(); this.g.traverse((o) => o.isMesh && o.geometry.dispose()); this.ojo.material.dispose(); }
}

/** Se mezcla con WarSystem. El estado vive en `war.sab.mana`. */
export const MANIAS = {
  _manaInicio() {
    this._manaSuelta(); const S = this.sab, t = S.defiende, D = MANAS[t]; S.mana = { t, D, k: 0, on: true, act: false, prox: D.cada ? D.cada / 2 + 6 : Infinity, hasta: 0, avisado: false, nuc: 0, curaT: 0 };
    if (t === 'FCU') this._torretas = TORRETAS.map((p) => new Torreta(this, t, p));
    if (t === 'NRE') this.soldiers.filter((s) => s.isBot && s.team === t && !s.unico).forEach((s, i) => { if ((s.guardia = i % 3 === 0)) { s._nom = s.name; s.name = `Pretoriano ${s.name}`; } });
    if (t === 'SHD') this._agua();
  },
  _manaSuelta() { for (const x of this._torretas ?? []) x.suelta(); this._torretas = null; if (this._aguaM) { this._aguaM.removeFromParent(); this._aguaM.geometry.dispose(); this._aguaM.material.dispose(); this._aguaM = null; } const I = this.world?.interior; if (I) I.apagon = 0; for (const s of this.soldiers ?? []) if (s.guardia) { s.guardia = false; s.dura = undefined; s.name = s._nom; } },
  /** Cuánto corre `s` por la maña de la casa. */
  manaVel(s) {
    const M = this.sab?.mana; if (!M) return 1; if ((s.frenoT ?? 0) > this.time) return 0.04;
    if (!M.act) return 1; if (M.t === 'SHD') return s.team !== M.t && s.pos.y < PISO + 0.7 ? 0.62 : 1; return M.t === 'APF' && s.team === M.t ? 1.2 : 1;
  },
  /** Cuánto peor apunta el que ataca. */
  manaError(t) { const M = this.sab?.mana; return M?.act && M.t === 'ZJP' && t !== M.t ? 0.32 : 0; },
  /** Cuánto tarda en volver uno de la casa. */
  manaDemora(s) { const M = this.sab?.mana; return M?.act && M.t === 'APF' && s.team === M.t ? 0.35 : 1; },
  /** Torretas a la vista de los bots del que ataca. */
  manaBlancos(t) { return this._torretas && t !== this.sab?.defiende && this.sab?.mana?.on ? this._torretas : null; },
  _manaAvisa(que) { this.ctx.events.emit('war:mana', { que, de: this.sab.defiende, D: this.sab.mana.D }); },
  _manaArranca() { const M = this.sab.mana; M.act = true; M.hasta = this.time + M.D.dura; M.prox = this.time + (M.D.cada ?? Infinity) + M.D.dura; M.avisado = false; if (M.t !== 'ZAL') this.sound('mania', null); this._manaAvisa('empieza'); this[{ NAS: '_manaSol', ZAL: '_manaVapor', APF: '_manaTambor' }[M.t]]?.(); },

  _manaPaso(dt, animate) {
    const S = this.sab, M = S?.mana; if (!M) return; const t = M.t, I = this.world.interior, on = this.flagById.B?.owner === t;
    if (this.time > 3 && !M.dicho) { M.dicho = true; this._manaAvisa('hay'); }
    if (on !== M.on) { M.on = on; if (!on) M.act = false; else M.prox = Math.max(M.prox, this.time + 8); this._manaAvisa(on ? 'vuelve' : 'corta'); if (t === 'HSN' || t === 'FCU' || t === 'EFE' || t === 'NRE') this.sound('mania', null); }
    if (M.act && this.time > M.hasta) M.act = false;
    if (on && M.D.cada && !M.act) { if (!M.avisado && this.time > M.prox - 2) { M.avisado = true; if (t !== 'ZAL') this._manaAvisa('aviso'); } if (this.time > M.prox) this._manaArranca(); }
    M.k += ((M.act ? 1 : 0) - M.k) * Math.min(1, dt * (t === 'ZJP' ? 7 : 1.1));
    if (on && t === 'EFE') { const me = this.me; for (const s of this.soldiers) if (s.team === t && s.alive) { if (s.isBot) { if (s.regenT > 2 && s.hp < 100) s.hp = Math.min(100, s.hp + 16 * dt); } else if (this.time - me.golpeT > 2) { const h = this.player.health; if (!h.dead && h.value < h.max) h.value = Math.min(h.max, h.value + 14 * dt); } } }
    if ((M.curaT -= dt) < 0) { M.curaT = 0.5; if (t === 'NRE') for (const s of this.soldiers) if (s.guardia) s.dura = on ? 0.67 : undefined; if (t === 'ZJP' && M.act) for (const s of this.soldiers) if (s.alive && s.team !== t) s.spotted = Math.max(s.spotted ?? 0, this.time + 0.8); }
    if (t === 'HSN') this._manaPuertas(on); if (t === 'ZJP') I.apagon = M.k; if (this._torretas) for (const x of this._torretas) x.paso(dt, on);
    if (M.act && t === 'ZAL') this._manaQuema(dt); if (this._aguaM) { this._aguaM.visible = M.k > 0.02; this._aguaM.position.y = PISO - 0.12 + 0.55 * M.k; this._aguaM.material.uniforms.uT.value = this.time; }
    if (animate && !I.afuera && (M.nuc -= dt) < 0) { M.nuc = cadaNucleo(t) / (1 + I.alarma * 0.8); this.sound('nucleo', _v.set(FOSO.x, PISO + 3, FOSO.z)); }
  },

  /** Reino Celeste: el que está en el foso y mira hacia el sol se queda sin ver. */
  _manaSol() { const M = this.sab.mana; for (const s of this.soldiers) { if (!s.alive || s.team === M.t || !enFoso(s.pos)) continue; if (s.isBot) { s.aturT = Math.max(s.aturT ?? 0, this.time + 2.6); s.seenT = 0; s.view?.golpe?.(0, 0, 0.8); } } },
  /** Cuánto encandila el sol al jugador, de 0 a 1. */
  encandila() { const M = this.sab?.mana, me = this.me; if (!M?.act || this.over || M.t !== 'NAS' || me.team === M.t || !me.alive || !enFoso(me.pos)) return 0; this.ctx.camera.getWorldDirection(_d); _w.set(FOSO.x, PISO + 6.3, FOSO.z).sub(this.ctx.camera.position).normalize(); return Math.max(0.12, Math.min(0.9, (_d.dot(_w) - 0.35) * 1.8)) * Math.min(1, (M.hasta - this.time) / 1.5); },
  /** Albión: la boca que más enemigos tiene cerca. */
  _manaVapor() {
    const M = this.sab.mana; let b = null, bn = -1; for (const p of BOCAS) { let n = this.rnd() * 0.5; for (const s of this.soldiers) if (s.alive && Math.hypot(s.pos.x - p[0], s.pos.z - p[2]) < 7 && Math.abs(s.pos.y - PISO - p[1]) < 2) n += s.team === M.t ? -0.4 : 1; if (n > bn) { bn = n; b = p; } }
    M.boca = new THREE.Vector3(b[0], PISO + b[1], b[2]); this.cortina(M.boca, 2.7, M.D.dura + 1.5); this.sound('mania', M.boca);
  },
  _manaQuema(dt) { const M = this.sab.mana; if ((M.q = (M.q ?? 0) - dt) > 0 || this.time < M.hasta - M.D.dura + 0.8) return; M.q = 0.35; for (const s of this.soldiers) if (s.alive && s.team !== M.t && Math.hypot(s.pos.x - M.boca.x, s.pos.z - M.boca.z) < 3 && Math.abs(s.pos.y - M.boca.y) < 2) this.hurt(s, 4.2, null, 'Vapor de la caldera', false, M.boca); },
  /** Pueblos Africanos: los que estaban por volver, vuelven ya. */
  _manaTambor() { const t = this.sab.mana.t; for (const s of this.soldiers) if (!s.alive && s.team === t && !s.caido && s.respawnT > 2.5) s.respawnT = 1 + this.rnd() * 1.5; },
  /** Alta Mar: el que ataca espera frente a la compuerta; con uno de la casa cerca, abre para todos. */
  _manaPuertas(on) {
    for (const q of this.world.interior.puertas) {
      const { p } = q; let de = false, el = false; for (const s of this.soldiers) if (s.alive && Math.abs(s.pos.y - p.y) < 2.4 && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 3.6) { if (s.team === this.sab.defiende) de = true; else el = true; }
      q.traba = on && el && !de && !q.abre ? (q.traba ?? this.time + 1.7) : null; q.cerrada = q.traba != null && this.time < q.traba;
      if (q.traba != null && q.k < 0.45 && this.time < q.traba + 0.4) for (const s of this.soldiers) if (s.isBot && s.alive && s.team !== this.sab.defiende && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < p.w / 2 + 0.2 && Math.abs(p.eje === 'x' ? s.pos.x - p.x : s.pos.z - p.z) < 1.1 && (p.eje === 'x' ? (p.x - s.pos.x) * s.vel.x : (p.z - s.pos.z) * s.vel.z) >= 0) s.frenoT = this.time + 0.12;
    }
  },
  /** Directorio: el agua que sube por el nivel de abajo. */
  _agua() {
    const g = new THREE.PlaneGeometry(114, 74, 1, 1).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vP; varying vec3 vV; void main() { vP = position.xz; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uT; varying vec2 vP; varying vec3 vV; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); } void main() { vec2 q = vP + vec2(uT * -1.6, sin(uT * .4) * .6); float a = abs(n(q * 1.1) - .5), b = abs(n(q * 2.6 + uT * .5) - .5), e = smoothstep(.09, 0., a) * .6 + smoothstep(.07, 0., b) * .35; float f = clamp(length(vV) / 34., 0., 1.); gl_FragColor = vec4(mix(vec3(.03, .15, .13), vec3(.5, .85, .75), e), .5 + .28 * e + .2 * f); }' });
    const o = (this._aguaM = new THREE.Mesh(g, m)); o.position.set(0, PISO - 0.1, 0); o.userData.owNoShadow = o.userData.owNoPrepass = true; o.visible = false; o.frustumCulled = false; this.world.interior.grupo.add(o);
  },
};
