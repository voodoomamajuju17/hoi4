import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { clamp, clamp01, damp, lerp, angDiff } from './noise.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * Aviones: uno por facción. Unos tiran bombas en pasada nivelada (el Carancho) y otros misiles que siguen al blanco (la Saeta, el Fulmen).
 * El morro persigue a la mira inclinándose en la curva, con el acelerador entre el mínimo de sustentación y el máximo.
 *
 * Salen de la cabecera de su pista (pista.js) y vuelven a ella para repararse y recargar bombas o misiles. `fase`:
 *   suelo    parado en la cabecera: lo atienden y espera la orden de salir
 *   carrera  carretea derecho hasta despegar
 *   aire     vuela el piloto
 *   vuelve   piloto automático: se acomoda, baja y toca la pista solo
 *   rueda    ya en el piso: frena, va hasta la cabecera y se da vuelta
 */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _Y = new THREE.Vector3(0, 1, 0);
export const G_BOMBA = 15;
const DESPEGUE = 1.9, VR = 27, TOQUE = 30, RODAJE = 12;

export class Avion extends Vehicle {
  spawn() {
    super.spawn();
    this.sale = 0; this.gas = 0.7; this.volando = false; this.vuelta = 0; this.impacto = null; this.fijado = null; this.fijando = 0; this.recarga = 0; this.giro = 0; this.fase = 'suelo'; this.cabecera = 0; this.carga = this.def.shell.carga; this.auto = null; this.plega = 0;
    this.pos.y = this._piso(); this.ground = true; this._place(1);
  }

  /** La pista de quien lo maneja. */
  get pista() { return this.war.world.pistas?.[this.team]; }
  /** A qué altura queda posado. */
  _piso() { const R = this.pista; return (R && this._enPista(R, 1.5) ? R.y : this._suelo(this.pos.x, this.pos.z)) + (this.P.alto ?? 1.05); }
  /** Posición a lo largo de la pista (crece hacia donde se despega) y al costado. */
  _largo(R) { return (this.pos.x - R.x) * R.dx + (this.pos.z - R.z) * R.dz; }
  _lado(R) { return (this.pos.x - R.x) * -R.dz + (this.pos.z - R.z) * R.dx; }
  _enPista(R, m = 0) { return Math.abs(this._largo(R)) < R.hz + m && Math.abs(this._lado(R)) < R.hx + m; }
  /** Lleno y sano: no hay nada que atender. */
  get listo() { return this.hp >= this.def.hp && this.mag >= this.def.shell.mag && this.carga >= this.def.shell.carga; }

  /** Pide pista: vuelve solo, aterriza y queda en la cabecera. Pedirlo otra vez lo cancela. */
  aterriza(si = !this.auto) {
    const R = this.pista; if (this.fase !== 'aire' && this.fase !== 'vuelve') return false;
    if (!si) { this.auto = null; this.fase = 'aire'; this.sale = DESPEGUE; return true; }
    if (!R || this.sale < DESPEGUE) return false;
    this.fase = 'vuelve'; this.auto = { paso: 'entra', lado: this._lado(R) < 0 ? -1 : 1, t: 0 }; this.war.ctx.events.emit('war:pista', { v: this, que: 'vuelve' }); return true;
  }

  get bombardea() { return FACCIONES[this.bando].avion === 'bombas'; }
  forward(out) { return out.set(0, 0, -1).applyQuaternion(this.quat); }

  _suelo(x, z) { const w = this.war.world, h = w.map.half; return Math.max(Math.abs(x) < h - 3 && Math.abs(z) < h - 3 ? w.floor(x, z) : w.height(x, z), w.map.sea ?? -99); }

  _fly(dt, c) {
    const D = this.def, w = this.war.world, on = !!this.driver;
    if (this.fase === 'suelo' || this.fase === 'carrera' || this.fase === 'rueda') return this._tierra(dt, c, on);
    if (this.fase === 'vuelve') { if (on && this.pista) return this._vuelve(dt, c); this.aterriza(false); }
    this.sale += dt;
    const lanza = this.sale < DESPEGUE, H = w.map.half;
    if (!on) { c.aimYaw = this.yaw; c.aimPitch = -0.5; this.gas = 0.2; }        // sin piloto se viene abajo
    // afuera del mapa el avión pega la vuelta solo
    const R = Math.max(Math.abs(this.pos.x), Math.abs(this.pos.z));
    if (R > H + 55) this.vuelta = 1; else if (R < H + 5) this.vuelta = 0;
    let ay = c.aimYaw, ap = clamp(c.aimPitch, -1.2, 1.1);
    if (this.vuelta && on) { ay = Math.atan2(this.pos.x, this.pos.z); ap = clamp(ap, -0.15, 0.25); }
    if (lanza) { ap = Math.max(ap, 0.34); ay = this.yaw; }
    const techo = 135; if (this.alt > techo) ap = Math.min(ap, (techo + 15 - this.alt) * 0.05);

    this.gas = clamp(this.gas + c.fwd * dt * 0.75, 0.15, 1);
    const quiere = lerp(D.min, D.speed, this.gas) * this.renguea - Math.sin(this.pitch) * 13 + (lanza ? 14 : 0);
    this.speed += clamp(quiere - this.speed, -16 * dt, (lanza ? 34 : 15) * dt);
    // alabeo primero, giro después: dobla lo que está inclinado, y para el lado de la curva (yaw y roll crecen los dos hacia la izquierda)
    const dy = angDiff(ay, this.yaw), rq = clamp(dy * 2.1, -1.15, 1.15) - (this.vuelta || lanza ? 0 : c.side * 0.75);
    this.roll = damp(this.roll, clamp(rq, -1.35, 1.35), 3.4, dt);
    const tope = D.dobla * (0.25 + 0.75 * clamp01(Math.abs(this.roll) / 1.0));
    this.yawRate = damp(this.yawRate, clamp(dy * 2.2, -tope, tope) - c.side * 0.35 * (lanza ? 0 : 1), 5, dt); this.yaw += this.yawRate * dt;
    this.pitch += clamp((ap - this.pitch) * 3.4, -1.0, 1.0) * dt;
    this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
    this.vel.copy(this.forward(_a)).multiplyScalar(this.speed);

    const paso = this.speed * dt, h = this.war.phys.raycast(this.pos, _b.copy(this.vel).normalize(), paso + D.hz * 0.8, this.war.phys.MASK.WORLD);
    this.pos.addScaledVector(this.vel, dt);
    const f = this._suelo(this.pos.x, this.pos.z); this.alt = this.pos.y - f;
    const nariz = this._suelo(this.pos.x + this.vel.x * 0.1, this.pos.z + this.vel.z * 0.1);
    if (!lanza && on && this._toca()) return;
    if (!lanza && (h.hit || this.pos.y < f + 1.1 || this.pos.y < nariz + 0.7) || lanza && this.alt < 0.4) return this._estrella();
    this.rpm = damp(this.rpm, 1, 2, dt);
    this._estela(dt, lanza);
    this._bomba();
  }

  /** Bajando derecho y despacio sobre la pista propia, toca y rueda: también se puede aterrizar a mano. */
  _toca() {
    const R = this.pista; if (!R || this.gas > 0.55 || this.vel.y > 1 || this.pos.y > R.y + 4.5 || !this._enPista(R, 3)) return false;
    const a = Math.abs(angDiff(this.yaw, R.yaw)); if (a > 0.6 && a < Math.PI - 0.6) return false;
    this._posa(); return true;
  }

  _posa() {
    this.fase = 'rueda'; this.volando = false; this.ground = true; this.auto = null; this.alt = 0; this.gira = false; this.pos.y = this._piso();
    this.cabecera = this.war.vehicles.some((q) => q !== this && q.def.avion && q.alive && q.ground && q.pista === this.pista && q.cabecera === 0) ? 1 : 0;
    for (const x of [-1, 1]) this.war.humo(_a.set(this.pos.x + x, this.pos.y - 0.8, this.pos.z), 0.9, { vel: _b.copy(this.vel).multiplyScalar(0.3).setY(0.6), gris: 0.8, vida: 1.1, alfa: 0.45 });
    this.war.sound('goma', this.pos, !!this.driver?.isPlayer);
  }

  /** En el piso: lo atienden, espera, carretea y despega; o llega, frena y vuelve a la cabecera. */
  _tierra(dt, c, on) {
    const R = this.pista, w = this.war, yo = on && this.driver.isPlayer; this.volando = false; this.ground = true; this.alt = 0; this.impacto = null; this.fijado = null; this.fijando = 0;
    if (R && this.speed < 16 && this.fase !== 'carrera' && this._enPista(R, 3)) this._atiende(dt, yo);
    this.rpm = damp(this.rpm ?? 0, on ? 1 : 0, on ? 3 : 0.8, dt); this.sale = on ? this.sale + dt : 0;
    let giro = 0;
    if (this.fase === 'suelo') {
      this.speed = 0;
      if (on && R && this.sale > 0.55 && (yo ? c.fwd > 0.3 : this._salgo(R))) { this.fase = 'carrera'; this.sale = 0; this.gas = 0.8; w.sound('cohete', this.pos, yo); w.humareda(this.pos, 1.2); }
    } else if (this.fase === 'carrera') {
      if (!on || !R || (yo && c.fwd < -0.3 && this.speed < 20)) { this.fase = 'rueda'; this.gira = false; }
      else {
        this.speed += 17 * dt; const l = this._lado(R); giro = clamp(angDiff(R.yaw + clamp(l * 0.09, -0.3, 0.3), this.yaw) * 4, -1.2, 1.2); this.gas = 1;
        this._estela(dt, true);
        if (this.speed >= VR || this._largo(R) > R.hz - 5) { this.fase = 'aire'; this.volando = true; this.ground = false; this.sale = 0; this.speed = Math.max(this.speed, VR); this.pos.y += 0.5; if (yo) { c.aimYaw = this.yaw; c.aimPitch = 0.3; } return; }
      }
    } else if (!on || !R) this.speed = Math.max(0, this.speed - 11 * dt);
    else {
      // rumbo a la cabecera; si vino para el otro lado, frena y pega la vuelta
      const meta = -R.hz + 7 + this.cabecera * 11, falta = this._largo(R) - meta, va = Math.abs(falta) > 1.2 ? (falta > 0 ? R.yaw + Math.PI : R.yaw) : null;
      if (va === null) this.gira = true;
      if (this.gira) {
        this.speed = Math.max(0, this.speed - 16 * dt);
        if (this.speed < 1) { const d = angDiff(R.yaw, this.yaw); giro = clamp(d * 5, -2.3, 2.3); if (Math.abs(d) < 0.02) { this.fase = 'suelo'; this.yaw = R.yaw; this.speed = 0; this.sale = 0; this.gira = false; } }
      } else {
        const l = this._lado(R), sen = falta > 0 ? -1 : 1, d = angDiff(va + clamp(l * 0.07 * sen, -0.35, 0.35), this.yaw), bien = Math.abs(angDiff(va, this.yaw)) < 0.9;
        const quiere = bien ? Math.min(RODAJE, 2 + Math.abs(falta) * 0.9) : this.speed > 4 ? 0 : 1; giro = !bien && this.speed > 4 ? 0 : clamp(d * 3, -1.8, 1.8);
        this.speed += clamp(quiere - this.speed, -(this.speed > RODAJE ? 13 : 9) * dt, 6 * dt);
      }
    }
    this.yawRate = damp(this.yawRate, giro, 8, dt); this.yaw += this.yawRate * dt; this.pitch = damp(this.pitch, 0, 6, dt); this.roll = damp(this.roll, 0, 8, dt);
    this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ')); this.vel.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).multiplyScalar(this.speed); this.pos.addScaledVector(this.vel, dt);
    this.pos.y = damp(this.pos.y, this._piso(), 16, dt); if (this.speed > 4) w.runOver(this);
    if (yo) this._miraSola(dt, c, -0.1);
  }

  /** La cámara acompaña al avión mientras anda solo. */
  _miraSola(dt, c, p) { c.aimYaw += angDiff(this.yaw, c.aimYaw) * Math.min(1, 2.6 * dt); c.aimPitch = damp(c.aimPitch, p, 2.6, dt); }

  /** El bot sale cuando está listo y nadie de los suyos viene bajando. */
  _salgo(R) { return this.sale > 14 || (this.listo && !this.war.vehicles.some((q) => q !== this && q.def.avion && q.alive && q.pista === R && (q.fase === 'rueda' || q.fase === 'carrera' || (q.auto && q.auto.paso !== 'entra')))); }

  /** Mecánicos: reparan y cuelgan bombas o misiles. */
  _atiende(dt, yo) {
    if (this.listo) return; const D = this.def, S = D.shell;
    this.hp = Math.min(D.hp, this.hp + D.hp * 0.15 * dt); if (this.mal.motor || this.mal.torre || this.mal.oruga) this.mal.motor = this.mal.torre = this.mal.oruga = 0;
    if ((this._carT = (this._carT ?? 0) - dt) <= 0 && (this.mag < S.mag || this.carga < S.carga)) { this._carT = 0.3; if (this.mag < S.mag) this.mag++; else this.carga++; if (yo) this.war.sound('carga', this.pos, true); }
    if (this.listo) this.war.ctx.events.emit('war:pista', { v: this, que: 'listo' });
  }

  /**
   * Piloto automático: entra por la punta de la pista más lejana a la base, así termina rodando hacia la cabecera. Primero va a un punto a un
   * costado del eje ('entra'), después sigue una curva calculada hasta quedar alineado ('final') y baja derecho ('toca'). Siempre llega:
   * si viene un cerro o un edificio, sube.
   */
  _vuelve(dt, c) {
    const R = this.pista, A = this.auto, D = this.def, l = this._largo(R), lat = this._lado(R), T = R.hz - 9, d = l - T, rumbo = R.yaw + Math.PI, alto = R.y + (this.P.alto ?? 1.05), P = this.pos, y0 = P.y; this.sale += dt;      // d: cuánto falta para tocar
    const ritmo = (v) => { this.speed += clamp(v - this.speed, -18 * dt, 15 * dt); this.gas = clamp((this.speed - D.min) / (D.speed - D.min), 0.15, 1); };
    if (A.paso === 'entra') {
      const e = 105, s = A.lado * 58, px = R.x + R.dx * (T + e) - R.dz * s, pz = R.z + R.dz * (T + e) + R.dx * s, dx = px - P.x, dz = pz - P.z, q = Math.hypot(dx, dz); ritmo(q > 150 ? 58 : 44);
      if (q < 40 || (d > 80 && d < 240 && Math.abs(lat) < d * 0.6 && Math.abs(angDiff(rumbo, this.yaw)) < 1.2)) { A.paso = 'final'; A.via = this._curva(R.x + R.dx * (T + 46), R.z + R.dz * (T + 46), alto + 46 * 0.19, rumbo); A.s = 0; }
      const dy = angDiff(Math.atan2(-dx, -dz), this.yaw), tope = D.dobla * 1.15; this.roll = damp(this.roll, clamp(dy * 1.8, -1.05, 1.05), 4, dt); this.yawRate = damp(this.yawRate, clamp(dy * 2.4, -tope, tope), 6, dt); this.yaw += this.yawRate * dt;
      let m = -99; for (const t of [0, 0.7, 1.5, 2.4]) m = Math.max(m, this._suelo(P.x + this.vel.x * t, P.z + this.vel.z * t));
      this.pitch = damp(this.pitch, clamp((Math.max(R.y + 32, m + 20) - P.y) * 0.035, -0.42, 0.55), 4, dt); this.vel.copy(this.forward(_a)).multiplyScalar(this.speed);
      const h = this.war.phys.raycast(P, _b.copy(this.vel).normalize(), this.speed * 0.5 + D.hz, this.war.phys.MASK.WORLD); if (h.hit) P.y += 22 * dt;
      P.addScaledVector(this.vel, dt); P.y = Math.max(P.y, this._suelo(P.x, P.z) + 3);
    } else {
      let yaw = rumbo;
      if (A.paso === 'final') {
        const V = A.via; ritmo(V.L - A.s > 60 ? 42 : 34); A.s += this.speed * dt; let k = 1; while (k < V.n && V.a[k] < A.s) k++;
        const t = clamp01((A.s - V.a[k - 1]) / (V.a[k] - V.a[k - 1])), p = V.p[k - 1], q = V.p[k]; P.x = lerp(p[0], q[0], t); P.z = lerp(p[1], q[1], t);
P.y = damp(P.y, lerp(V.h[k - 1], V.h[k], t), 9, dt); yaw = lerp(p[2], q[2], t); if (A.s >= V.L) A.paso = 'toca';
      } else {
        ritmo(TOQUE); P.x += R.dz * lat - Math.sin(rumbo) * this.speed * dt; P.z += -R.dx * lat - Math.cos(rumbo) * this.speed * dt; P.y = damp(P.y, alto + Math.max(0, d) * 0.19, 7, dt);
      }
      const giro = angDiff(yaw, this.yaw); this.yaw += giro * Math.min(1, 9 * dt); this.yawRate = damp(this.yawRate, giro * 9, 5, dt); this.roll = damp(this.roll, clamp(this.yawRate * 0.95, -1.1, 1.1), 5, dt);
      this.pitch = damp(this.pitch, A.paso === 'toca' && d < 16 ? 0.07 : clamp(Math.atan2(P.y - y0, this.speed * dt), -0.4, 0.4), 5, dt); this.forward(_a); this.vel.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).multiplyScalar(this.speed).setY((P.y - y0) / Math.max(dt, 1e-3));
    }
    this.quat.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ')); this.alt = P.y - this._suelo(P.x, P.z); this.rpm = damp(this.rpm, 1, 2, dt); this._estela(dt, false); this._bomba();
    if (this.driver.isPlayer) this._miraSola(dt, c, clamp(this.pitch, -0.3, 0.2) - 0.05);
    if (A.paso === 'toca' && P.y < alto + 0.3) this._posa();
  }

  /** Lo más alto que hay ahí, techos incluidos. */
  _techo(x, z) { const h = this.war.phys.raycast(_a.set(x, 110, z), _b.set(0, -1, 0), 140, this.war.phys.MASK.WORLD); return h.hit ? 110 - h.distance : this._suelo(x, z); }

  /** Curva suave desde donde viene hasta el punto dado con ese rumbo: puntos con su yaw, el largo acumulado y la altura, que pasa por arriba de los techos. */
  _curva(x, z, y, rumbo) {
    const P = this.pos, q = Math.hypot(x - P.x, z - P.z), k = clamp(q * 1.35, 90, 260), ax = -Math.sin(this.yaw) * k, az = -Math.cos(this.yaw) * k, bx = -Math.sin(rumbo) * k, bz = -Math.cos(rumbo) * k, n = 48, p = [], a = [0]; let yaw = this.yaw;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = t * t, w = u * t, h0 = 2 * w - 3 * u + 1, h1 = w - 2 * u + t, h2 = 3 * u - 2 * w, h3 = w - u, dx = (6 * u - 6 * t) * (P.x - x) + (3 * u - 4 * t + 1) * ax + (3 * u - 2 * t) * bx, dz = (6 * u - 6 * t) * (P.z - z) + (3 * u - 4 * t + 1) * az + (3 * u - 2 * t) * bz;
      yaw += angDiff(Math.atan2(-dx, -dz), yaw); p.push([h0 * P.x + h1 * ax + h2 * x + h3 * bx, h0 * P.z + h1 * az + h2 * z + h3 * bz, yaw]); if (i) a.push(a[i - 1] + Math.max(1e-3, Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])));
    }
    const L = a[n], D = this.def, pide = p.map(([px, pz, w], i) => { const z = a[i] / L, c = Math.cos(w) * D.hx, s = Math.sin(w) * D.hx; return Math.max(lerp(P.y, y, z * z * (3 - 2 * z)), i < n - 1 ? Math.max(this._techo(px, pz), this._techo(px + c, pz - s), this._techo(px - c, pz + s)) + 5 : 0); });
    return { p, a, n, L, h: pide.map((_, i) => pide.reduce((m, v, j) => Math.max(m, v - Math.abs(a[i] - a[j]) * 0.55), -99)) };
  }

  _estrella() {
    this.war.explode(this.pos.clone(), 9, 170, this.driver, this.team, { tipo: 'avion', how: 'Vehículo' });
    this.caido = true; this.damage(99999, null, 'crash');
  }

  /** Humo de los cohetes al salir y vapor en las puntas de las alas cuando dobla fuerte. */
  _estela(dt, lanza) {
    this._pol = (this._pol ?? 0) - dt; if (this._pol > 0) return; this._pol = 0.03;
    const w = this.war;
    if (lanza) { for (const s of [-0.7, 0.7]) w.humo(_a.set(s, -0.2, 2.6).applyQuaternion(this.quat).add(this.pos), 1.1, { vel: _b.copy(this.vel).multiplyScalar(0.25), fuego: 1, gris: 0.5, vida: 2.6 }); return; }
    const g = Math.abs(this.yawRate) * this.speed;
    if (g > 26 || Math.abs(this.pitch - (this._pa ?? this.pitch)) > 0.03) for (const s of [-1, 1]) w.humo(_a.set(s * this.P.punta[0], this.P.punta[1], this.P.punta[2]).applyQuaternion(this.quat).add(this.pos), 0.16, { vel: _b.set(0, 0, 0), gris: 0.85, vida: 0.7, alfa: 0.22 });
    this._pa = this.pitch;
  }

  /** Dónde pegaría una bomba soltada ahora (o a quién sigue el misil). */
  _bomba() {
    if (!this.driver) { this.impacto = null; return; }
    if (this.bombardea) {
      // sigue la parábola hasta que toca el terreno: en las laderas no alcanza con la altura de acá abajo
      const vx = this.vel.x * 0.95, vy = this.vel.y * 0.95, vz = this.vel.z * 0.95, alto = (t) => this.pos.y - 0.6 + vy * t - G_BOMBA * t * t / 2 - this._suelo(this.pos.x + vx * t, this.pos.z + vz * t);
      let a = 0, t = 0.15; while (t < 12 && alto(t) > 0) { a = t; t += 0.15; }
      for (let i = 0; i < 4; i++) { const m = (a + t) / 2; if (alto(m) > 0) a = m; else t = m; }
      const x = this.pos.x + vx * t, z = this.pos.z + vz * t;
      (this.impacto ??= new THREE.Vector3()).set(x, this._suelo(x, z), z); this.caeBomba = t;
      // para el jugador también cuentan los techos: recorre el último tramo de la caída y marca lo primero que toca
      if (this.driver.isPlayer) {
        const P = this.war.phys, en = (q, o) => o.set(this.pos.x + vx * q, this.pos.y - 0.6 + vy * q - G_BOMBA * q * q / 2, this.pos.z + vz * q); let q0 = Math.max(0.1, t - 1.8); const dq = (t - q0) / 5;
        for (let i = 0; i < 5 && dq > 0.01; i++, q0 += dq) { en(q0, _a); en(q0 + dq, _b).sub(_a); const L = _b.length(), h = P.raycast(_a, _b.multiplyScalar(1 / L), L, P.MASK.WORLD); if (h.hit) { this.impacto.copy(h.point); this.caeBomba = q0 + (dq * h.distance) / L; break; } }
      }
    } else {
      let m = null, bm = 0.17; this.forward(_a);
      for (const v of this.war.vehicles) { if (!v.alive || !v.viva || v.team === this.team) continue; const d = _b.copy(v.pos).sub(this.pos).length(); if (d > 260 || d < 14) continue; const a = Math.acos(clamp(_b.dot(_a) / d, -1, 1)); if (a < bm) { bm = a; m = v; } }
      if (m !== this.fijado) { this.fijado = m; this.fijando = 0; }
      if (m) { const t0 = this.fijando; this.fijando += 1 / 60; if (t0 < 0.7 && this.fijando >= 0.7 && this.driver.isPlayer) this.war.sound('fijado', null, true); }
    }
  }

  /** El arma converge en la mira, pero solo si está cerca de donde apunta el morro. */
  _mira(o, out) {
    this.forward(out);
    if (this.aimPoint && this.driver.isPlayer) { _c.copy(this.aimPoint).sub(o).normalize(); if (_c.dot(out) > 0.985) out.copy(_c); }
    else if (this.aimPoint) { _c.copy(this.aimPoint).sub(o).normalize(); if (_c.dot(out) > 0.99) out.copy(_c); }
    return out;
  }

  _weapons(dt, c) {
    const D = this.def, war = this.war, yo = this.driver.isPlayer;
    if (!this.volando || this.sale < DESPEGUE * 0.8 || (this.auto && this.auto.paso === 'toca')) return;
    if (this.mag < D.shell.mag && this.carga > 0 && (this.recarga -= dt) <= 0) { this.mag++; this.carga--; this.recarga = D.shell.reload; }
    if (c.fire && this.cdMg <= 0) {
      this.cdMg = 60 / D.mg.rpm; this._mgN = (this._mgN ?? 0) + 1;
      this.muzzle(_a); this._mira(_a, _b); const s = D.mg.spread + (yo ? 0 : 0.008);
      _b.x += (Math.random() - 0.5) * 2 * s; _b.y += (Math.random() - 0.5) * 2 * s; _b.z += (Math.random() - 0.5) * 2 * s; _b.normalize();
      war.bullet({ origin: _a, dir: _b, dmg: D.mg.dmg, range: 330, shooter: this.driver, team: this.team, cannon: true, skip: this, weapon: 'Cañones del ' + this.name, vehicle: this, tracer: true, metralla: 2.6 });
      war.boca('avion', _a, _b, this); war.sound('avion', _a, yo);
    }
    if (c.alt && this.cdShell <= 0 && this.mag > 0 && this.driver) {
      this.cdShell = D.shell.cd; if (this.mag === D.shell.mag) this.recarga = D.shell.reload; this.mag--;
      this._punto(_a, this.P.pods, this.mag); const M = this.bala;
      if (this.bombardea) {
        _b.copy(this.vel).multiplyScalar(0.95); if (yo && this.impacto) { const T = Math.max(0.6, this.caeBomba); _b.x += (this.pos.x - _a.x) / T; _b.y += (this.pos.y - 0.6 - _a.y) / T; _b.z += (this.pos.z - _a.z) / T; }   // sale de un ala y se cierra sobre la marca
        const sp = _b.length(); war.launch({ kind: 'bomba', pos: _a, dir: _b.multiplyScalar(1 / sp), speed: sp, dmg: M.dmg, r: M.r, racimo: M.racimo, team: this.team, owner: this.driver, grav: G_BOMBA, from: this, caida: this.impacto, vuelo: this.caeBomba, fuse: 16 });
        war.sound('suelta', _a, yo);
      } else {
        war.launch({ kind: 'misil', pos: _a, dir: this._mira(_a, _b), speed: 95, dmg: M.dmg, r: M.r, onda: M.onda, team: this.team, owner: this.driver, grav: 0, from: this, sigue: M.guia && this.fijado && this.fijando > 0.7 ? this.fijado : null, fuse: 5 });
        war.sound('cohete', _a, yo); war.boca('cohete', _a, _b, this);
      }
    }
  }

  _animar(dt) {
    const rig = this.rig, P = this.P, B = rig.b, F = this.war.vfactory, d = F.ojo.distanceTo(this.pos) * F.zoom;
    rig.detalle(d < 34 ? 0 : d < 100 ? 1 : 2);
    if (dt === 1) dt = 0;
    const rpm = this.rpm ?? 0;
    if (P.helices) P.helices.forEach((k, i) => B[k].rotateZ(dt * rpm * (i ? -46 : 46)));
    if (P.rotores) P.rotores.forEach((k, i) => B[k].rotateZ(dt * rpm * (this.driver && this.ctrl.fire ? 40 : 4)));
    this.plega = damp(this.plega ?? 0, this.volando && !(this.auto && this.auto.paso !== 'entra') && this.sale >= DESPEGUE * 0.5 ? 1 : 0, 2.4, dt); if (P.ruedines) this._ruedines(this.plega);
    if (this.tren) { this.tren.position.y = this.plega * (P.alto ?? 1.05); this.tren.visible = this.plega < 0.93; }
    P.misiles.forEach((k, i) => { const b = B[k], e = damp(b.scale.x, i < this.mag ? 1 : 0.001, i < this.mag ? 5 : 60, dt); b.scale.setScalar(Math.max(0.001, e)); });
  }

  _wreck(dt) {
    if (this.caido && this.dead === 0) { this.root.visible = false; }
    super._wreck(dt);
    if (this.alive) { this.root.visible = true; this.caido = false; }
  }
}

/* ================================================================ piloto */

export function pilotear(bot, dt, v, c, T, sk, over) {
  const w = bot.war, H = w.world.map.half, S = (x, z) => v._suelo(x, z);
  c.fire = c.alt = false; c.side = 0; c.fwd = 0;
  if (!v.volando || v.fase === 'vuelve') { if (!v.volando) { c.aimYaw = v.yaw; c.aimPitch = 0.3; bot.brk = 0; bot.vuT = 0; } return; }
  // sin bombas ni misiles, o muy golpeado, vuelve a la pista
  if (v.sale > 6 && ((v.mag < 1 && v.carga < 1) || v.hp < v.def.hp * 0.4) && v.aterriza(true)) return;
  // el terreno que viene manda
  let muro = -99; for (const t of [0.6, 1.3, 2.1, 3]) muro = Math.max(muro, S(v.pos.x + v.vel.x * t, v.pos.z + v.vel.z * t));
  // en las ciudades también mandan los techos y las torres: mira adelante y a los costados
  if (w.world.map.capital) {
    if ((bot.paT = (bot.paT ?? 0) - dt) <= 0) {
      bot.paT = 0.12; const L = v.speed * 2.6, mira = (g) => { const a = v.yaw + g, h = w.phys.raycast(v.pos, _b.set(-Math.sin(a), Math.max(-0.12, v.vel.y / (v.speed || 1)), -Math.cos(a)).normalize(), L, w.phys.MASK.WORLD); return h.hit ? h.distance : L; };
      const f = Math.min(mira(0), mira(0.09), mira(-0.09)), i = mira(0.65), d = mira(-0.65); bot.pared = f < L ? (Math.abs(i - d) < 4 ? bot.pared || 1 : i > d ? 1 : -1) : 0; bot.techo = -99;
      for (const t of [0.5, 1.1, 1.8]) bot.techo = Math.max(bot.techo, v._techo(v.pos.x + v.vel.x * t, v.pos.z + v.vel.z * t));
    }
    muro = Math.max(muro, bot.techo - 6);
  }
  const libre = v.pos.y - muro;
  // quién es el blanco: algo en el aire o en el piso que haya visto; si no, ronda sobre el objetivo
  const G = w.flagById[bot.metaV], O = T, tx = O ? O.pos.x : G.x, ty = O ? O.pos.y + (O.isVehicle ? 1 : 0.8) : G.y, tz = O ? O.pos.z : G.z;
  const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz), aire = O?.def?.fly && O.alt > 6;
  bot.brk = Math.max(0, (bot.brk ?? 0) - dt);
  const gas = bot.brk > 0 ? 1 : O && !aire ? 0.42 : 0.62;                      // afloja para apuntar y sale a fondo
  c.fwd = v.gas < gas - 0.05 ? 1 : v.gas > gas + 0.04 ? -1 : 0;
  const rumbo = Math.atan2(-dx, -dz), off = Math.abs(angDiff(rumbo, v.yaw));
  // ya tomó distancia y puede volver a encarar
  if (bot.brk > 0 && O && d > (aire ? 90 : 165) && v.alt > 38) bot.brk = 0;
  if (bot.brk > 0) { c.aimYaw = bot.brkYaw; c.aimPitch = v.alt < 60 ? 0.42 : 0.05; if (Math.max(Math.abs(v.pos.x), Math.abs(v.pos.z)) > H * 0.95) bot.brkYaw = Math.atan2(v.pos.x, v.pos.z); }
  else if (O) {
    const lead = aire ? d / 420 : 0.12, px = dx + O.vel.x * lead, pz = dz + O.vel.z * lead, py = ty + O.vel.y * lead - v.pos.y, L = Math.hypot(px, pz);
    if (w.time > (bot.muT ?? 0)) { bot.muT = w.time + 6; v.cambiaMuni(O.isVehicle ? 0 : 1); }
    const bombardea = v.bombardea && !aire && v.mag > 0 && (O.isVehicle || w.time > (bot.bomT ?? 0)), veo = bot.lostT < 1;
    c.aimYaw = Math.atan2(-px, -pz); c.aimPitch = Math.atan2(py, L);
    if (bombardea) c.aimPitch = clamp((44 - v.alt) * 0.025, -0.3, 0.3);                       // pasada nivelada por encima
    else if (!aire && L > 215) c.aimPitch = clamp((58 - v.alt) * 0.02, -0.25, 0.3);
    // error de puntería: cambia cada medio segundo y crece con la distancia
    if ((bot.erT = (bot.erT ?? 0) - dt) <= 0) { bot.erT = 0.5; const e = sk.sigma * L * (0.75 + over) * (O.isPlayer || O.driver?.isPlayer ? 1.3 : 1); bot.er = [(w.rnd() - 0.5) * 2 * e, (w.rnd() - 0.5) * e, (w.rnd() - 0.5) * 2 * e]; }
    (v.aimPoint ??= new THREE.Vector3()).set(tx + O.vel.x * lead + bot.er[0], ty + O.vel.y * lead + bot.er[1], tz + O.vel.z * lead + bot.er[2]);
    const e = Math.hypot(angDiff(Math.atan2(-px, -pz), v.yaw), Math.atan2(py, L) - v.pitch);
    c.fire = veo && e < 0.11 && L < 230 && Math.sin(w.time * 3 + bot.stand * 9) > -0.8;
    if (bombardea) c.alt = !!v.impacto && Math.hypot(v.impacto.x - tx - O.vel.x * v.caeBomba, v.impacto.z - tz - O.vel.z * v.caeBomba) < 6 + sk.sigma * 90 && w.rnd() < dt * 9;
    else if (!v.bombardea) c.alt = (!O.isVehicle && !aire ? veo && v.mag > 0 && e < 0.06 && L < 190 && L > 45 : !!v.fijado && v.fijado.team !== bot.team && v.fijando > 0.8 && L < 230) && w.rnd() < dt * 2.6;
    if (c.alt && bombardea && v.mag < 2) bot.bomT = w.time + 9;          // la próxima pasada, con los cañones, mientras recarga
    // sale de la pasada: ya lo sobrevoló, viene el piso o quedó tan de costado que no llega a doblar
    if (L < (aire ? 26 : bombardea ? 7 : 46) || (!aire && libre < 19) || (off > 0.75 && L < (aire ? 70 : 125))) { bot.brk = 5; bot.brkYaw = v.yaw + (w.rnd() - 0.5) * 0.9; }
  } else {
    v.aimPoint = null; bot.vuT = (bot.vuT ?? 0) + dt;                      // ronda en círculo sobre el objetivo
    c.aimYaw = d > 95 ? rumbo : rumbo + 1.25 * (bot.stand > 1 ? 1 : -1); c.aimPitch = clamp((56 - v.alt) * 0.02, -0.25, 0.35);
    if (v.bombardea && v.mag > 2 && v.impacto) for (const s of w.soldiers) if (s.alive && s.team !== bot.team && !s.isPlayer && Math.hypot(s.pos.x - v.impacto.x, s.pos.z - v.impacto.z) < 6) { c.alt = w.rnd() < dt * 3; break; }
  }
  if (libre < 16 + Math.max(0, -v.vel.y) * 0.9) c.aimPitch = Math.max(c.aimPitch, 0.5);
  if (w.world.map.capital && bot.pared) { c.aimYaw = v.yaw + bot.pared * 1.3; c.aimPitch = Math.max(c.aimPitch, 0.45); }
}
