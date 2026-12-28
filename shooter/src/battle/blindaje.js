import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, damp, lerp, angDiff } from './noise.js';
import { resetSpawn } from '../fx/particles.js';
import { P as TILE } from '../fx/atlas.js';
import { gente } from '../facciones/unidades.js';

/**
 * BLINDAJE — un vehículo no aguanta lo mismo por todos lados. Cada impacto sabe en qué placa pegó y con qué ángulo:
 *   placas    `coraza` multiplica el daño: frente dura, costados medianos, atrás y techo blandos. La torre tiene su propia
 *             cara, que mira a donde apunta: un tanque de costado puede tener la torre de frente.
 *   ángulo    lo que perfora (cañón, autocañón) rinde menos si pega cruzado, y pasado cierto ángulo rebota y sigue de largo.
 *             La carga hueca (cohetes, misiles) casi no lo nota; las explosiones pegan en la cara que miran.
 *   averías   lo que entra puede romper algo: la oruga (costado bajo o mina), el giro de la torre, o prender el motor (atrás).
 *             Se arreglan solas con la dotación adentro (la oruga, quieto), con el soplete o en la base.
 * No hay nada de esto en pantalla: se nota en las chispas, el sonido, el humo y en cómo anda el vehículo.
 * Lo que cambia de una facción a otra está en facciones/unidades.js.
 */
export const CORAZA = {
  tanque: { frente: 0.6, costado: 1.02, atras: 1.6, techo: 1.35, panza: 1.2, torre: 0.62, torreC: 0.95, torreA: 1.3 },
  explorador: { frente: 0.84, costado: 1, atras: 1.25, techo: 1.15, panza: 1.1 },
  nave: { frente: 0.88, costado: 1, atras: 1.25, techo: 1.05, panza: 0.95 },
  avion: { frente: 0.9, costado: 1, atras: 1.15, techo: 1.05, panza: 1 },
  // las armas fijas tienen escudo adelante, que gira con ellas
  mg: { frente: 0.72, costado: 1.1, atras: 1.35, techo: 1.1, panza: 1 }, aa: { frente: 0.8, costado: 1.05, atras: 1.25, techo: 1.1, panza: 1 }, obus: { frente: 0.75, costado: 1.05, atras: 1.3, techo: 1.1, panza: 1 },
  bestia: { frente: 0.86, costado: 1, atras: 1.35, techo: 1.1, panza: 1, torre: 0.88, torreC: 1, torreA: 1.2 },
};
/** Coseno del ángulo de impacto por debajo del cual lo que perfora rebota. */
const REBOTA = { frente: 0.5, costado: 0.32, atras: 0.24, techo: 0.3, panza: 0, torre: 0.52, torreC: 0.4, torreA: 0.3 };
/** Segundos de cada avería, y cuánto quema el motor por segundo (parte de la vida entera). */
export const AVERIA = { oruga: 13, torre: 10, motor: 9, quema: 0.013 };
const CINETICO = { perfora: 1, canon: 1, bala: 1 };
const NOMBRE = { oruga: ['Oruga cortada', 'Rueda rota'], torre: ['Torre trabada', 'Torreta trabada'], motor: ['Motor en llamas', 'Motor en llamas'] };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), Z = { zona: 'frente', k: 1, cos: 1, bajo: false, lado: 1 };

/** Se mezcla con Vehicle. */
export const CON_BLINDAJE = {
  get coraza() { return this.def.coraza ?? CORAZA[this.kind] ?? CORAZA.explorador; },
  /** Lo que mira al frente: en las armas fijas, el escudo gira con el arma. */
  get _cara() { return this.def.fija ? this.turretYaw : this.yaw; },

  /**
   * En qué placa pega algo que viaja según `dir` (o que revienta en `punto`, si no hay `dir`), y con qué coseno.
   * Devuelve siempre el mismo objeto: { zona, k, cos, bajo, lado } (lado: 1 derecha, -1 izquierda).
   */
  _zona(dir, punto) {
    const D = this.def, C = this.coraza, y = this._cara, s = Math.sin(y), c = Math.cos(y), cy = this.pos.y + (D.fly ? 0.15 : D.hy);
    let dx, dy, dz;
    if (dir) { dx = -dir.x; dy = -dir.y; dz = -dir.z; } else { dx = punto.x - this.pos.x; dy = punto.y - cy; dz = punto.z - this.pos.z; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; }
    // de dónde viene, en ejes del casco: der > 0 por la derecha, fre > 0 por adelante
    const der = dx * c - dz * s, fre = -(dx * s + dz * c);
    let zona, cos;
    if (punto) {
      const px = punto.x - this.pos.x, pz = punto.z - this.pos.z, ex = Math.abs(px * c - pz * s) - D.hx, ez = Math.abs(px * s + pz * c) - D.hz, ey = punto.y - cy, eh = Math.abs(ey) - D.hy;
      zona = eh > ex && eh > ez ? (ey > 0 ? 'techo' : 'panza') : ex > ez ? 'costado' : px * s + pz * c < 0 ? 'frente' : 'atras';
      // un tiro rasante puede tocar la placa del otro lado de la esquina: manda por dónde venía
      if (dir && zona === 'frente' && fre < 0) zona = 'costado'; else if (dir && zona === 'atras' && fre > 0) zona = 'costado';
      Z.bajo = ey < -D.hy * 0.3;
    } else { zona = Math.abs(fre) / D.hx > Math.abs(der) / D.hz ? (fre > 0 ? 'frente' : 'atras') : 'costado'; if (dy > 0.75) zona = 'techo'; Z.bajo = false; }
    Z.lado = der >= 0 ? 1 : -1;
    cos = zona === 'techo' || zona === 'panza' ? Math.abs(dy) : zona === 'costado' ? Math.abs(der) : Math.abs(fre);
    // la torre: la parte de arriba del casco mira a donde apunta
    if (C.torre && zona !== 'techo' && zona !== 'panza' && (punto ? punto.y - cy > D.hy * 0.22 : false)) {
      const a = Math.abs(angDiff(Math.atan2(-dx, -dz), this.turretYaw));
      zona = a < 0.85 ? 'torre' : a > 2.2 ? 'torreA' : 'torreC'; cos = Math.abs(zona === 'torreC' ? Math.sin(a) : Math.cos(a));
    }
    Z.zona = zona; Z.k = C[zona] ?? 1; Z.cos = cos; return Z;
  },

  /** Cuánto le haría un tiro desde `p`: por debajo de 0.8 está dando el frente; arriba de 1.2, la espalda. */
  expone(p) {
    const y = this._cara, dx = p.x - this.pos.x, dz = p.z - this.pos.z, l = Math.hypot(dx, dz) || 1, s = Math.sin(y), c = Math.cos(y), der = Math.abs(dx * c - dz * s) / l, fre = -(dx * s + dz * c) / l, C = this.coraza;
    return Math.abs(fre) * this.def.hx > der * this.def.hz * 0.72 ? (fre > 0 ? C.frente : C.atras) : C.costado;
  },

  /**
   * Todo lo que le tiran entra por acá. tipo: 'perfora', 'canon' o 'bala' (rebotan), 'hueca' (cohetes), 'explosiva', 'onda' (lo que revienta
   * cerca), 'golpe' (maza, filo), 'pegada', 'mina'. Devuelve { r: 'rebota' | 'frena' | 'entra', zona, dano }.
   */
  golpear(dmg, tipo, by, dir, punto, how) {
    if (!this.alive || !(dmg > 0)) return null;
    if (punto) punto = _p.copy(punto);                                             // el choque que lo trajo se reusa en cuanto algo explota
    const D = this.def, w = this.war, q = this._zona(dir, punto), { zona, cos, bajo, lado } = q; let k = q.k, r = null;
    if (tipo === 'onda') k = lerp(1, k, 0.6); else if (tipo === 'golpe' || tipo === 'pegada') k = lerp(1, k, 0.75); else if (tipo === 'mina') { k = 1; }
    if (CINETICO[tipo]) {
      const L = (D.inclina ?? 1) * REBOTA[zona];
      if (dmg > 6 && cos < L && w.rnd() < clamp((L - cos) / 0.14, 0.25, 1)) { r = 'rebota'; k *= 0.1; } else k *= 0.7 + 0.32 * cos;
    } else if (tipo === 'hueca' || tipo === 'explosiva') k *= 0.88 + 0.14 * cos;
    if (D.parche && zona === 'costado') k *= lado > 0 ? 0.7 : 1.22;                 // chapa soldada de un solo lado
    // placas cerámicas: cada cara se come entero el primer golpe fuerte
    if (D.ceramica && r !== 'rebota' && dmg * k > 110 && tipo !== 'mina') { const b = zona.startsWith('torre') ? 'torre' : zona; if (!(this.gastadas ??= {})[b]) { this.gastadas[b] = true; k *= D.ceramica; r = 'frena'; if (!w._silent) w._astillas(punto ?? this.pos, this); } }
    const dano = dmg * k; r ??= k < 0.78 ? 'frena' : 'entra';
    if (dano > 45) { (this.golpeDe ??= new THREE.Vector3()).copy(by?.pos ?? punto ?? this.pos); this.golpeT = w.time; }
    this.damage(dano, by, how);
    const R = (this._R ??= {}); R.r = r; R.zona = zona; R.dano = dano; R.que = null;
    if (D.humea && dano > 60 && w.time > this.humeaT && this.alive) { this.humeaT = w.time + 22; w.cortina(_a.copy(this.pos), 7, 9); }
    if (this.alive && r !== 'rebota' && dano > 14) R.que = this._averia(zona, bajo, lado, dano, tipo, by, punto);
    if (!w._silent && dmg > 60) w._acusa(this, R, tipo, dir, punto);
    return R;
  },

  /* ------------------------------------------------------------ averías */

  _averia(zona, bajo, lado, dano, tipo, by, punto) {
    const D = this.def, M = this.mal, w = this.war, x = w.rnd(), f = dano / 300; let que = null;
    if (D.fija || this.sola || this.kind === 'bestia') return null;
    const costado = zona === 'costado' || zona === 'panza';
    if (!D.fly && (tipo === 'mina' || (costado && (bajo || tipo === 'onda') && x < 0.55 * f * (D.faldon ?? 1)))) que = 'oruga';
    else if (!D.fly && zona.startsWith('torre') && this.turret && x < 0.42 * f * (D.palancas ? 0 : 1)) que = 'torre';
    else if ((zona === 'atras' || (D.fly && zona !== 'frente')) && x < (D.fly ? 0.35 : 0.6) * f * (D.arde ?? 1)) que = 'motor';
    if (!que || (M[que] > 0 && que !== 'oruga')) return null;
    this._rompe(que, lado, by, punto); return que;
  },
  _rompe(que, lado = 1, by = null, punto = null) {
    const M = this.mal, w = this.war, nueva = !(M[que] > 0); M[que] = AVERIA[que] * (this.def.taller ?? 1); if (que === 'oruga') M.lado = lado;
    if (!nueva) return;
    w.ctx.events.emit('war:averia', { v: this, que, by });
    const n = NOMBRE[que][this.pesado && !this.P.ruedas ? 0 : 1];
    if (by?.isPlayer) { by.score += 30; w.note(n, '+30', this.name); }
    else if (this.ocupantes().some((s) => s.isPlayer)) w.note(n, que === 'oruga' ? 'Se arregla quieto' : que === 'motor' ? 'Pierde vida hasta que se apague' : 'Se destraba sola', this.name);
    if (!w._silent) { w._destroza(this, que, lado, punto); }
  },

  /** Lo que la avería le hace al andar, y la dotación que la arregla. */
  _averias(dt) {
    const M = this.mal, w = this.war; if (!(M.oruga > 0) && this.cojea) this.cojea = Math.abs(this.cojea) < 0.004 ? 0 : damp(this.cojea, 0, 3, dt);
    if (!this.averiado) return;
    const quieto = Math.abs(this.speed) < 1.2, base = w.world.map.bases[this.bando], enCasa = base && Math.hypot(this.pos.x - base.x, this.pos.z - base.z) < 30;
    if (M.oruga > 0) { M.oruga -= dt * (this.ocupado ? (quieto ? 1 : 0.22) : 0) * (enCasa ? 3 : 1); this.cojea = damp(this.cojea ?? 0, M.lado, 4, dt); if (M.oruga <= 0) this._arreglada(); }
    if (M.torre > 0) M.torre -= dt * (enCasa ? 3 : 1);
    if (M.motor > 0) {
      M.motor -= dt * (enCasa ? 3 : 1); const mar = w.world.map.sea; if (mar != null && !w.world.map.ice && !this.def.fly && this.pos.y < mar - 0.3) M.motor = 0;
      this.damage(this.def.hp * AVERIA.quema * dt, null, 'fuego'); if (!this.alive) return;
      if (!w._silent && (this._ar = (this._ar ?? 0) - dt) < 0) {
        this._ar = 0.06; const D = this.def, s = Math.sin(this.yaw), c = Math.cos(this.yaw), l = (Math.random() - 0.5) * D.hx * 1.1, z = D.hz * (D.fly ? 0.5 : 0.5 + Math.random() * 0.35);
        w.smoke(_a.set(this.pos.x + l * c + z * s, this.pos.y + (D.fly ? 0.2 : D.hy * 1.3), this.pos.z - l * s + z * c), D.fly ? 0.9 : 1.05, 0.95, 2.2);
      }
    }
  },
  /** Se le sale una rueda de ese lado (la que dobla se queda: tiene que poder irse). Devuelve su radio. */
  _sueltaRueda(lado) {
    const M = this.rig.M; let b = null, R = 0.45, bz = 1e9;
    for (const [k, g] of this.P.ruedas) { const t = M.mundo[M.idx[k]].t; if (Math.sign(t.x) !== lado) continue; const z = Math.abs(t.z) + (g ? 3 : 0); if (z < bz) { bz = z; b = k; R = clamp(t.y, 0.25, 0.7); } }
    this._poneRueda(); if (b) { this._falta = b; this.rig.b[b].scale.setScalar(0.001); } return R;
  },
  _poneRueda() { if (this._falta) this.rig.b[this._falta].scale.setScalar(1); this._falta = null; },
  _arreglada() { const w = this.war; this._poneRueda(); if (!w._silent) { w.sound('arregla', this.pos, this.ocupantes().some((s) => s.isPlayer)); } },
  /** Lo propio de su facción que corre todo el tiempo (ver facciones/unidades.js). */
  _rasgos(dt) {
    const D = this.def, w = this.war;
    if (D.sana && this.hp < D.hp && w.time - (this.lastHit ?? -99) > 6) this.hp = Math.min(D.hp, this.hp + D.sana * dt);
    if (D.marca && this.driver && (this._mk = (this._mk ?? w.rnd()) - dt) < 0) { this._mk = 0.6; for (const s of w.soldiers) if (s.alive && s.team !== this.team && Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z) < D.marca) s.spotted = Math.max(s.spotted ?? 0, w.time + 1.4); }
  },
  /** Chocó contra otro vehículo de frente: le pega con el casco. Devuelve si había uno. */
  _embiste() {
    const w = this.war, D = this.def, s = Math.sign(this.speed), fx = -Math.sin(this.yaw) * s, fz = -Math.cos(this.yaw) * s, sp = Math.abs(this.speed); if (sp < 2.5) return false;
    for (const o of w.vehicles) {
      if (o === this || !o.alive || o.def.fly || Math.abs(o.pos.y - this.pos.y) > 3) continue; const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d > (o.def.hz + D.hz) * 0.8 + 1 || (dx * fx + dz * fz) / d < 0.5) continue;
      if (o.team === this.team || w.time - (this.embT ?? -9) < 1.5) return true; this.embT = w.time;
      const k = (D.embiste ?? (this.pesado ? 9 : 4)) * sp * (o.pesado ? 1 : 0.7); o.golpear(k, 'golpe', this.driver, null, this.pos, 'Choque'); if (!D.embiste) this.damage(k * 0.4, null, 'crash');
      if (!w._silent) { w.audio.play?.('chapa', _a.copy(this.pos).lerp(o.pos, 0.5), { level: 1, maxDist: 150, bus: 'weapons' }); w._chispas(_a.setY(this.pos.y + 1), _b.set(fx, 0.5, fz), 14, 9); }
      return true;
    }
    return false;
  },
  /** ¿Tiene algo roto? */
  get averiado() { const M = this.mal; return M.oruga > 0 || M.torre > 0 || M.motor > 0; },
  componer() { const M = this.mal, h = this.averiado; if (h && M.oruga > 0) this._arreglada(); M.oruga = M.torre = M.motor = 0; return h; },
  /** Por cuánto anda: rengo de un lado, o con el motor en llamas. */
  get renguea() { const M = this.mal; return (M.oruga > 0 ? this.def.rueda ?? (this.P.ruedas ? 0.55 : 0.26) : 1) * (M.motor > 0 ? (this.def.fly ? 0.8 : 0.7) : 1); },
};

/* ============================================================== efectos */

const az = (a) => (Math.random() - 0.5) * 2 * a;
let _eslabones = null;
/** Un tramo de oruga tirado en el piso: catorce eslabones con sus dientes, en curva, con la punta enroscada para arriba. */
const eslabones = () => {
  if (_eslabones) return _eslabones; const L = [], paso = 0.2; let x = 0, y = 0.05, z = 0, giro = 0, sube = 0;
  for (let i = 0; i < 14; i++) {
    if (i > 9) sube = Math.min(2.2, sube + 0.62); giro += 0.055 + Math.sin(i * 1.3) * 0.05;
    const d = new THREE.Vector3(0, 0, paso).applyEuler(new THREE.Euler(-sube, giro, 0, 'YXZ')), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-sube, giro, 0, 'YXZ')).setPosition(x + d.x / 2, y + d.y / 2, z + d.z / 2); x += d.x; y += d.y; z += d.z;
    for (const g of [new THREE.BoxGeometry(0.48, 0.055, 0.17), new THREE.BoxGeometry(0.42, 0.045, 0.045).translate(0, 0.045, 0.03), new THREE.BoxGeometry(0.05, 0.09, 0.07).translate(0, 0.06, -0.02), new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.1)]) L.push(g.applyMatrix4(m));
  }
  return (_eslabones = mergeGeometries(L));
};

/** Se mezcla con WarSystem. */
export const IMPACTOS = {
  /** Lluvia de chispas que sale para `dir`. */
  _chispas(p, dir, n, v = 16, calor = 1) {
    for (let i = 0; i < n; i++) {
      const E = resetSpawn(), k = 0.4 + Math.random(); E.x = p.x; E.y = p.y; E.z = p.z; E.vx = dir.x * v * k + az(v * 0.42); E.vy = dir.y * v * k + az(v * 0.4) + 2; E.vz = dir.z * v * k + az(v * 0.42);
      E.tile = TILE.STREAK; E.size0 = 0.075 + Math.random() * 0.05; E.size1 = 0.02; E.stretch = 0.55; E.life = 0.25 + Math.random() * 0.4; E.drag = 1.6; E.gravity = -9; E.r0 = 1; E.g0 = 0.78; E.b0 = 0.42; E.i0 = 32 * calor; E.r1 = 1; E.g1 = 0.3; E.b1 = 0.05; E.i1 = 0.6; this.fx.emitAdd(E);
    }
  },

  /** Fogonazo seco donde el proyectil toca la chapa. */
  _destello(p, s, calor = 1) {
    const S = resetSpawn(); S.x = p.x; S.y = p.y; S.z = p.z; S.tile = TILE.FLASH_CORE; S.size0 = 0.5 * s; S.size1 = 1.5 * s; S.sizeCurve = 0.4; S.life = 0.08; S.r0 = 1; S.g0 = 0.86; S.b0 = 0.62; S.i0 = 30 * calor; S.r1 = 1; S.g1 = 0.4; S.b1 = 0.1; S.i1 = 0; S.soft = 0.2; S.rot = Math.random() * 6.28; this.fx.emitAdd(S);
  },

  /** Lo que se ve y se oye de un impacto: rebote, chapa que aguanta o agujero. */
  _acusa(v, R, tipo, dir, punto) {
    const mio = v.ocupantes().some((s) => s.isPlayer), p = punto ?? v.pos, cam = this.ctx.camera.position; if (!mio && p.distanceToSquared(cam) > 300 * 300) return;
    const m = this.fx.emitAdd ? _n.copy(p).sub(_a.copy(v.pos).setY(v.pos.y + v.def.hy)).normalize() : null, grande = tipo !== 'onda' && tipo !== 'canon' && tipo !== 'bala';
    if (R.r === 'rebota') {
      if (m) this._destello(p, grande ? 1.1 : 0.4), this._chispas(p, dir ? _b.copy(dir).addScaledVector(m, -1.7 * Math.min(0, dir.dot(m))).normalize() : m, grande ? 34 : 9, 24, 1.3);
      this.audio.play?.('rebote', mio ? null : p, { level: mio ? 0.95 : 1, maxDist: 190, bus: 'weapons', priority: 0.75, silba: grande });
    } else if (R.r === 'frena') { if (m) { if (grande) this._destello(p, 0.8); this._chispas(p, m, grande ? 22 : 5, 13); } if (grande) this.audio.play?.('chapa', mio ? null : p, { level: mio ? 1 : 0.9, maxDist: 170, bus: 'weapons', priority: 0.6 }); }
    else if (grande) {
      if (m) { this._chispas(p, m, 12, 11, 1.4); for (let i = 0; i < 5; i++) this.humo(_b.copy(p).addScaledVector(m, 0.2), 0.55, { vel: _a.copy(m).multiplyScalar(5 + i).add({ x: az(1.4), y: 1.2, z: az(1.4) }), fuego: 0.9, gris: 0.08, vida: 1.5, alfa: 0.5, freno: 3, sube: 1.4 }); }
      this.audio.play?.('perfora', mio ? null : p, { level: mio ? 1 : 0.9, maxDist: 200, bus: 'weapons', priority: 0.75 });
    }
    if (mio) this.player.addTrauma?.(R.r === 'rebota' ? 0.22 : R.r === 'frena' ? clamp(R.dano / 700, 0.08, 0.4) : clamp(R.dano / 480, 0.15, 0.7));
  },
  /** Placa cerámica que se rompe entera: polvo blanco y pedazos. */
  _astillas(p, v) {
    _n.copy(p).sub(_a.copy(v.pos).setY(v.pos.y + v.def.hy)).normalize();
    for (let i = 0; i < 9; i++) this.humo(_b.copy(p), 0.5 + Math.random() * 0.4, { vel: _a.copy(_n).multiplyScalar(4 + Math.random() * 6).add({ x: az(3), y: az(2) + 1, z: az(3) }), gris: 0.92, vida: 1 + Math.random(), alfa: 0.5, freno: 3.4, sube: -0.6 });
    this.audio.play?.('impact', p, { surface: 'glass', energy: 1.6 });
  },

  /** Se corta la oruga, se traba la torre o prende el motor. */
  _destroza(v, que, lado, punto) {
    const mio = v.ocupantes().some((s) => s.isPlayer), D = v.def, s = Math.sin(v.yaw), c = Math.cos(v.yaw);
    this.sound(que === 'motor' ? 'prende' : que === 'torre' ? 'traba' : 'corta', v.pos, mio); if (mio) this.player.addTrauma?.(0.3);
    if (que === 'torre') { _a.copy(v.pos).setY(v.pos.y + D.hy * 1.7); for (let i = 0; i < 5; i++) this._chispas(_a, _b.set(az(1), 0.3, az(1)).normalize(), 4, 8); return; }
    if (que !== 'oruga') return;
    const x = v.pos.x + lado * D.hx * 1.1 * c, z = v.pos.z - lado * D.hx * 1.1 * s; this._chispas(_a.set(x, v.pos.y + 0.5, z), _b.set(lado * c, 0.4, -lado * s), 18, 10);
    // queda un pedazo tirado al lado
    const g = v.P.ruedas ? this._ruedaSuelta(v._sueltaRueda(lado)) : new THREE.Mesh(eslabones(), this.vfactory.fierro);
    const px = x + lado * c * (v.P.ruedas ? 1.1 : 0.35), pz = z - lado * s * (v.P.ruedas ? 1.1 : 0.35); g.position.set(px, this.world.floor(px, pz) + (v.P.ruedas ? 0.14 : 0), pz); g.rotation.set(v.P.ruedas ? az(0.12) : 0, v.yaw + az(0.3), v.P.ruedas ? az(0.12) : 0); if (!v.P.ruedas) g.scale.setScalar(v.kind === 'tanque' ? 1.15 : 1);
    this.group.add(g); const L = (this.chatarra ??= []); L.push({ m: g, t: this.time + 45 }); if (L.length > 8) L.shift().m.removeFromParent();
  },
  /** Cuánto pesa el terreno a pie: con el agua por la cintura y cuesta arriba se va más despacio. */
  pisa(s) {
    const M = this.world.map, w = this.world; if (M.interior) return 1; const g = gente(s.team), v = Math.hypot(s.vel.x, s.vel.z); let k = g.paso; if (v < 0.6) return k;
    if (M.sea != null && !M.ice && M.sea - s.pos.y > 0.35) k *= Math.min(1.02, 0.72 * g.agua);
    const x = s.pos.x + (s.vel.x / v) * 0.8, z = s.pos.z + (s.vel.z / v) * 0.8, h = w.terrain.height(s.pos.x, s.pos.z), cuesta = s.pos.y - h > 0.5 ? 0 : (w.terrain.height(x, z) - h) / 0.8; if (cuesta > 0.14) k *= Math.min(1.02, Math.max(0.66, 1 - (cuesta - 0.14) * 0.7) * g.trepa);
    return k;
  },
  _ruedaSuelta(R = 0.45) {
    const g = new THREE.Group(), P = [[0.52, -0.15], [0.86, -0.17], [0.98, -0.12], [1, 0], [0.98, 0.12], [0.86, 0.17], [0.52, 0.15]].map(([a, b]) => new THREE.Vector2(a, b));
    this._gRueda ??= { goma: new THREE.LatheGeometry(P, 28), llanta: mergeGeometries([new THREE.CylinderGeometry(0.54, 0.54, 0.2, 24), new THREE.CylinderGeometry(0.2, 0.22, 0.32, 16), ...Array.from({ length: 6 }, (_, i) => new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8).translate(Math.cos(i * 1.047) * 0.34, 0, Math.sin(i * 1.047) * 0.34))]), m: new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.92, side: THREE.DoubleSide }) };
    g.add(new THREE.Mesh(this._gRueda.goma, this._gRueda.m), new THREE.Mesh(this._gRueda.llanta, this.vfactory.fierro)); g.children.forEach((m) => m.scale.setScalar(R)); return g;
  },
  _chatarraPaso() { const L = this.chatarra; if (L?.length && this.time > L[0].t) { const q = L[0]; q.m.position.y -= 0.004; if (this.time > q.t + 3) { q.m.removeFromParent(); L.shift(); } } },
  _barreChatarra() { for (const q of this.chatarra ?? []) q.m.removeFromParent(); this.chatarra = []; },
};
