import * as THREE from 'three';
import { angDiff, clamp, clamp01, lerp, smooth } from './noise.js';
import { TRANSPORTE, luzVerde, ponton } from './transportes.js';
import { paracaidas } from './bestias.js';

/**
 * ENTRADAS — cómo llega el personaje a cada batalla de la carrera: una cinemática corta hecha con el motor, sin cortes de carga, que
 * termina con los pies en el piso y el control en la mano. Dos tomas (por afuera y desde el asiento, donde se puede mirar) y la bajada.
 *
 * Mientras dura, la batalla está quieta: no corren refuerzos ni reloj. Los que viajan son bots de verdad, y siguen peleando al bajar.
 *   cond.entrada { tipo, de: [x, z], a: [x, z] }, cond.salida { x, z, yaw }, cond.titulo, cond.charla [frases del guía]
 *   this.ent     { tipo, fase: 'espera' | 'cine' | 'sigue', t, … }
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), Y = new THREE.Vector3(0, 1, 0), UNO = new THREE.Vector3(1, 1, 1);
const R = (a) => (Math.random() - 0.5) * 2 * a, suave = (u) => u * u * (3 - 2 * u);

/** Tiempos de cada entrada: fin de la toma de afuera, cuándo frena, cuándo se baja y cuánto dura la bajada. */
const GUION = {
  camion: { corte: 3.3, frena: 9.4, baja: 9.7, dura: 1.35, v: 9, abre: 8.5 }, blindado: { corte: 3, frena: 9.0, baja: 10.0, dura: 1.5, v: 8, abre: 8.7 },
  lancha: { corte: 3.2, frena: 9.4, baja: 10.2, dura: 3, v: 10, abre: 9.3 }, nave: { corte: 3.6, frena: 10.6, baja: 10.9, dura: 1.1, v: 26, abre: 0 },
  abordaje: { corte: 2.5, frena: 3.5, baja: 3.8, dura: 1.35, v: 9, abre: 2.7 }, paracaidas: { corte: 3.4, frena: 1e9, baja: 9.3, dura: 3.1, v: 44, abre: 0 }, columna: { corte: 3.6, frena: 9.6, baja: 10.0, dura: 1.2, v: 7, abre: 0 },
};
const ALTO_SALTO = 118, ALTO_SUELTA = 52;

/** Se mezcla con WarSystem. */
export const ENTRADAS = {
  /** Con la batalla recién armada: pone el transporte, sienta a la gente y deja todo quieto. Devuelve si hay entrada. */
  entPrepara() {
    if (this.caza) return !this._silent && this._cazaEntra();
    const E = this.cond?.entrada; if (!E || this._silent || !GUION[E.tipo]) return false;
    for (const s of this.soldiers) s.respawnT = 0; this.step(0.02, false);      // todos en el campo desde el primer cuadro
    const me = this.me, base = this.world.map.bases[me.team], sal = this.cond.salida, al = E.tipo !== 'nave' && sal, G = { ...GUION[E.tipo] }, S = (this.ent = { tipo: E.tipo, fase: 'espera', t: 0, G, mira: { yaw: 0, pitch: 0 }, gente: [], golpes: 1.2, n: 0, cop: [] });
    let tipo = E.tipo; if (tipo === 'abordaje') tipo = S.tipo = 'camion';
    if (tipo === 'columna') { S.tren = this.vehicles.filter((v) => v.team === me.team && v.alive && !v.def.fija && !v.def.fly && !v.driver && v.kind !== 'bestia').sort((a, b) => b.pesado - a.pesado).slice(0, 3); if (!S.tren[0]?.pesado) { S.tren = null; tipo = 'blindado'; S.tipo = tipo; S.G = { ...GUION.blindado }; } }
    const a = E.a ?? [base.x, base.z], de = E.de ?? [a[0] * 1.3, a[1]];
    S.aire = tipo === 'nave' || tipo === 'paracaidas'; S.agua = tipo === 'lancha'; S.mar = this.world.map.sea ?? 0;
    this._entRuta(S, de, a); S.G.vel = tipo === 'paracaidas' ? S.G.v : S.largo / (S.G.frena - 0.8);
    if (!S.tren) { S.M = TRANSPORTE[tipo](this.world, me.team); S.g = S.M.g; this.group.add(S.g); } else S.M = this._entTanque(S);
    S.pos = new THREE.Vector3(); S.quat = new THREE.Quaternion(); S.vel = new THREE.Vector3(); S.cab = 0; S.yaw = 0;
    S.motor = { alive: true, driver: true, def: { speed: S.G.v * 1.3, fly: S.aire, avion: tipo === 'paracaidas' }, pos: S.pos, vel: S.vel, speed: 0, bando: me.team, kind: tipo, pesado: tipo !== 'nave' && tipo !== 'lancha', gas: 0.7, rpm: 1 };
    // los que viajan: primero el escuadrón, después los de la base
    const libres = this.soldiers.filter((s) => s.isBot && s.team === me.team && s.alive && !s.vehicle && !s.unico && !s.caudillo), L = [...libres.filter((s) => s.squad.members === this.squads.find((q) => q.team === me.team)?.members), ...libres].filter((s, i, l) => l.indexOf(s) === i);
    S.M.asientos.forEach((A, i) => { const s = L[i]; if (s) { S.gente.push({ s, A, sale: null }); s.postura = A[4] ?? null; s.target = null; s.vel.set(0, 0, 0); s.sprinting = s.crouched = false; } });
    // dónde pisa
    this._entCoche(S, 1e6); const c = Math.cos(S.yaw), n = Math.sin(S.yaw), [bx, bz] = S.M.bajada, p = al ? { x: sal.x, z: sal.z } : { x: S.pos.x + bx * c + bz * n, z: S.pos.z - bx * n + bz * c };
    if (this.world.nav.blocked(p.x, p.z)) this.world.nav.libreCerca(me.team, p.x, p.z, 10, p);
    const F = this._entObjetivo(p); S.fin = { x: p.x, z: p.z, y: this.world.floor(p.x, p.z), yaw: sal?.yaw ?? Math.atan2(-(F.x - p.x), -(F.z - p.z)) }; S.obj = F;
    for (const g of S.gente) { const q = (g.fin = { x: p.x, z: p.z }); this.world.nav.randomNear(me.team, p.x + R(3), p.z + R(3), 5.5, this.rnd, q); if (Math.hypot(q.x - p.x, q.z - p.z) < 1.6) { q.x += Math.cos(S.fin.yaw) * 2; q.z -= Math.sin(S.fin.yaw) * 2; if (this.world.nav.blocked(q.x, q.z)) this.world.nav.libreCerca(me.team, q.x, q.z, 6, q); } }
    if (!S.aire && !S.agua && !S.tren) this._entEstaciona(S); if (S.agua) { S.muelle = ponton(this.world, S.fin.y + 0.25 - S.mar); S.muelle.g.position.set(S.pos.x, S.mar, S.pos.z - 10.7); this.group.add(S.muelle.g); S.muelle.g.updateMatrixWorld(true); S.choques = S.muelle.solido.map((m) => { m.position.add(S.muelle.g.position); m.updateMatrixWorld(true); return this.phys.addStatic(m, 'metal'); }); }
    if (tipo === 'paracaidas') { S.gente.forEach((g, i) => { g.copa = paracaidas(i % 2 ? 0x4c5638 : 0x6b5f42); g.copa.visible = false; g.copa.scale.setScalar(0.62); this.group.add(g.copa); }); S.copa = paracaidas(0x54503a); S.copa.visible = false; S.copa.scale.setScalar(0.72); this.group.add(S.copa); luzVerde(this.world, false); }
    S.toma = this._entCamara(S); this.setPlayerActive(false); this._entCoche(S, 0); this._entGente(S, 0); this._entPose(S, 0);
    return true;
  },
  _entObjetivo(p) { const P = this.mis?.D.pasos[0], L = P?.flags?.map((id) => this.flagById[id]) ?? P?.cerca?.map((id) => this.flagById[id]) ?? this.flags.filter((f) => f.owner !== this.me.team); return [...(L.length ? L : this.flags)].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; },
  entArranca() { const S = this.ent; if (!S) return; S.fase = 'cine'; S.t = 0; if (this.caza) return; (this.extraMotor ??= []).push(S.motor); },

  /* ------------------------------------------------------------- recorrido */

  _entRuta(S, de, a) {
    const N = this.world.nav, H = this.world.map.half - 3, P = [[clamp(de[0], -H, H), clamp(de[1], -H, H)]];
    if (S.agua) { P[0] = de; P.push([lerp(de[0], a[0], 0.72), lerp(de[1], a[1], 0.52)], [a[0], a[1] + 22], a); }
    else if (S.aire) { P[0] = de; P.push([(de[0] + a[0]) / 2, (de[1] + a[1]) / 2], a); }
    else if (N.clear(...P[0], ...a, true)) P.push([(P[0][0] + a[0]) / 2, (P[0][1] + a[1]) / 2], a);
    else {
      N.campo('ent', a[0], a[1]); const q = { x: P[0][0], z: P[0][1] }; for (let i = 0; i < 90 && Math.hypot(q.x - a[0], q.z - a[1]) > 7; i++) { const x = q.x, z = q.z; if (!N.ahead('ent', x, z, 3, q, true) || Math.hypot(q.x - x, q.z - z) < 0.5) break; if (i % 2) P.push([q.x, q.z]); }
      delete N.fields.ent; delete N.vfields.ent; P.push(a);
    }
    S.curva = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); S.curva.arcLengthDivisions = 300; S.largo = S.curva.getLength();
    if (S.aire && S.tipo === 'nave') {                      // el techo del recorrido: vuela pegado, pero por arriba de todo
      const n = 40, h = Array.from({ length: n + 1 }, (_, i) => { const p = S.curva.getPointAt(i / n, _v); let y = -1e9; for (const [ox, oz] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const r = this.phys.raycast(_w.set(p.x + ox, 160, p.z + oz), _d.set(0, -1, 0), 220, this.phys.MASK.WORLD); y = Math.max(y, r.hit ? 160 - r.distance : this.world.terrain.height(clamp(p.x + ox, -H, H), clamp(p.z + oz, -H, H))); } return y; });
      const m = h.map((_, i) => Math.max(...h.slice(Math.max(0, i - 3), i + 4)) + 9), y1 = this.world.floor(a[0], a[1]); for (let v = 0; v < 3; v++) for (let i = 1; i < n; i++) m[i] = Math.max(h[i] + 7, (m[i - 1] + m[i] * 2 + m[i + 1]) / 4); S.alturas = m.map((y, i) => lerp(y, y1, smooth(0.86, 1, i / n)));
    }
  },
  /** Metros recorridos en el segundo t: parejo y con una frenada corta. */
  _entVa(S, t) { const { vel, frena } = S.G, f = S.tipo === 'nave' ? 3.4 : 1.6; if (S.tipo === 'paracaidas') return vel * t; const k = S.largo / (frena - f / 2); return t >= frena ? S.largo : t < frena - f ? k * t : S.largo - (k * (frena - t) ** 2) / (2 * f); },

  /** Pone el transporte donde va en el segundo t. */
  _entCoche(S, t, dt = 0) {
    const s = this._entVa(S, Math.min(t, 1e5)), L = S.largo, W = this.world, x0 = S.pos.x, z0 = S.pos.z; let y, pitch = 0, roll = 0;
    if (S.tipo === 'paracaidas') {                          // recto, pasa por arriba del lugar del salto
      const a = S.curva.points.at(-1), d = _d.copy(a).sub(S.curva.points[0]).setY(0).normalize(), q = s - S.G.vel * (S.G.baja + 0.4); S.pos.set(a.x + d.x * q, 0, a.z + d.z * q); S.yaw = Math.atan2(-d.x, -d.z); S.pos.y = W.floor(a.x, a.z) + ALTO_SALTO; roll = Math.sin(t * 0.8) * 0.025; pitch = Math.sin(t * 1.1) * 0.012; S.pos.y += Math.sin(t * 1.7) * 0.25;
    } else {
      const u = clamp(s / L, 0, 1), p = S.curva.getPointAt(u, _v), g = S.curva.getTangentAt(clamp(u, 0.002, 0.998), _w), yaw = Math.atan2(-g.x, -g.z); S.yaw = dt ? S.yaw + clamp(angDiff(yaw, S.yaw), -2.4 * dt, 2.4 * dt) : yaw; S.pos.x = p.x; S.pos.z = p.z;
      const c = Math.cos(S.yaw), n = Math.sin(S.yaw), v = dt ? Math.hypot(S.pos.x - x0, S.pos.z - z0) / dt : 0, frena = dt ? clamp((v - S.motor.speed) / dt, -9, 9) : 0;
      if (S.tipo === 'nave') { const i = u * 40, k = Math.min(39, i | 0), q = 1 - smooth(0.8, 1, u); y = lerp(S.alturas[k], S.alturas[k + 1], i - k); pitch = -0.13 * q + 0.16 * smooth(0.72, 0.9, u) * (1 - smooth(0.95, 1, u)); roll = Math.sin(t * 0.9) * 0.05 * q; y += Math.sin(t * 1.9) * 0.12 * q; }
      else if (S.agua) { const o = smooth(0, 1, v / 6); y = S.mar + 0.32 + Math.sin(t * 2.3) * 0.09 + Math.sin(t * 3.7 + 1) * 0.05 * o; pitch = 0.05 * o + Math.sin(t * 2.1 + 0.6) * 0.035; roll = Math.sin(t * 1.6) * 0.035; }
      else {
        const H = (lx, lz) => W.floor(S.pos.x + lx * c + lz * n, S.pos.z - lx * n + lz * c), f = H(0, -2.6), b = H(0, 2), l = H(-1, 0), r = H(1, 0); y = (f + b) / 2; pitch = Math.atan2(f - b, 4.6); roll = Math.atan2(r - l, 2);
        const k = Math.min(1, v / 6); y += (Math.sin(t * 9.3) * 0.022 + Math.sin(t * 15.1 + 1) * 0.012) * k; pitch += Math.sin(t * 7.7) * 0.007 * k - frena * 0.004; roll += Math.sin(t * 6.1 + 2) * 0.01 * k;
        if (dt) { y = lerp(S.pos.y, y, 1 - Math.exp(-16 * dt)); S.pit = lerp(S.pit ?? pitch, pitch, 1 - Math.exp(-9 * dt)); S.rol = lerp(S.rol ?? roll, roll, 1 - Math.exp(-9 * dt)); pitch = S.pit; roll = S.rol; }
      }
      S.pos.y = y; S.motor.speed = v; if (dt) S.vel.set((S.pos.x - x0) / dt, 0, (S.pos.z - z0) / dt);
    }
    if (S.tipo === 'paracaidas') S.motor.speed = S.G.vel;
    S.quat.setFromEuler(_e.set(pitch, S.yaw, roll, 'YXZ')); if (S.g) { S.g.position.copy(S.pos); S.g.quaternion.copy(S.quat); S.g.updateMatrixWorld(true); }
    if (S.tren) this._entTren(S, t, dt);
    if (dt && S.M.ruedas) for (const w of S.M.ruedas) { w.r.rotation.x -= (S.motor.speed * dt) / 0.52; if (w.dobla) w.o.rotation.y = clamp((S.dob = lerp(S.dob ?? 0, clamp(angDiff(S.curva.getTangentAt(clamp(s / L + 0.05, 0, 0.998), _w) && Math.atan2(-_w.x, -_w.z), S.yaw) * 2, -0.5, 0.5), 0.2)), -0.5, 0.5); }
  },
  /** La columna usa los tanques de verdad del ejército, que quedan donde frenan. */
  _entTanque(S) { const v = S.tren[0], z = v.def.hz, y = 1.62; return { asientos: [[-1.05, y - 0.05, 1.3, Math.PI / 2, [0.5, 0.05, 0.4]], [1.05, y - 0.05, 0.4, -Math.PI / 2, [0.5, 0.05, 0.4]], [-1.05, y - 0.05, 0.2, Math.PI / 2, [0.5, 0.05, 0.4]], [1.05, y - 0.05, -0.8, -Math.PI / 2, [0.5, 0.05, 0.4]]], ojo: [0.3, y + 1.6, z - 0.95, 0.06], bajada: [3.4, 0.5], alto: 3, hx: v.def.hx, hz: z, puertaZ: 0 }; },
  _entTren(S, t, dt) {
    S.tren.forEach((v, i) => {
      const u = clamp((this._entVa(S, t) - i * 11) / S.largo, 0, 1), p = i ? S.curva.getPointAt(u, _v) : S.pos, g = S.curva.getTangentAt(clamp(u, 0.002, 0.998), _w), x = v.pos.x, z = v.pos.z; if (!i) v.yaw = S.yaw; else v.yaw = Math.atan2(-g.x, -g.z);
      v.pos.x = p.x; v.pos.z = p.z; v.turretYaw = v.yaw + Math.sin(t * 0.5 + i) * 0.25; v.speed = dt ? Math.min(12, Math.hypot(p.x - x, p.z - z) / dt) : 0; v.age += dt; v.driver ??= null; v._place(dt || 1);
      if (!i) { S.pos.y = v.pos.y; S.quat.copy(v.quat); }
    });
  },
  /** El camión queda estacionado: hay que rodearlo, y tapa los tiros. */
  _entEstaciona(S) {
    const M = S.M, m = new THREE.Mesh(new THREE.BoxGeometry(M.hx * 1.9, M.alto - 0.5, M.hz * 1.85)); m.position.copy(S.pos).add(_v.set(0, 0.5 + (M.alto - 0.5) / 2, 0)); m.quaternion.copy(S.quat); m.updateMatrixWorld(true); S.choque = this.phys.addStatic(m, 'metal');
    const N = this.world.nav, c = Math.cos(S.yaw), n = Math.sin(S.yaw); S.celdas = [];
    for (let a = -M.hx - 0.4; a <= M.hx + 0.4; a += 0.5) for (let b = -M.hz - 0.4; b <= M.hz + 0.4; b += 0.5) { const k = N.cell(S.pos.x + a * c + b * n, S.pos.z - a * n + b * c); if (k >= 0 && !N.walk[k]) { N.walk[k] = 1; S.celdas.push(k); } }
    this._entCampos();
  },
  _entCampos() { const N = this.world.nav, M = this.world.map; if (!N._rw) return; for (const g of [...M.flags.map((f) => ({ k: f.id, x: f.x, z: f.z })), ...Object.keys(this.tickets).map((t) => ({ k: t, ...M.bases[t] }))]) if (N.fields[g.k]) { N._reach = N._rw; N.fields[g.k] = N._flood(N.walk, N.n, 1, g.x, g.z, N.cost); } },

  /* ----------------------------------------------------------------- gente */

  _entGente(S, dt) {
    const t = S.t, G = S.G, cam = this.ctx.camera.position; for (const f of [this.factory, this.vfactory]) { f.ojo.copy(cam); f.zoom = Math.tan((this.ctx.camera.fov * Math.PI) / 360) / 0.7265; }
    S.gente.forEach((g, i) => {
      const { s, A } = g, m = s.view.mesh, yaw = S.yaw + A[3]; if (g.listo) return;
      if (S.tipo === 'paracaidas') { if (this._entSalta(S, g, i, dt)) return; }
      else if (t > G.baja - 0.35 + i * 0.13 && !g.sale) { g.sale = { t, C: this._entCamino(S, [A[0], A[1], A[2]], g.fin) }; s.postura = null; s.view.reset(); }
      if (g.sale) {                                          // del asiento a la puerta, de la puerta al piso y a su lugar
        const C = g.sale.C, x = s.pos.x, z = s.pos.z, u = clamp01(((t - g.sale.t) * 4.6) / C.L), y1 = this.world.floor(g.fin.x, g.fin.z); this._entAnda(C, u, s.pos);
        if (dt) s.vel.set((s.pos.x - x) / dt, 0, (s.pos.z - z) / dt).clampLength(0, 5.5); s.sprinting = false; if (s.vel.lengthSq() > 0.5) s.yaw += clamp(angDiff(Math.atan2(-s.vel.x, -s.vel.z), s.yaw), -9 * dt, 9 * dt); if (u >= 1) { g.listo = true; s.vel.set(0, 0, 0); s.pos.y = y1; }
        s.view.y = null; s.view.update(dt, s); return;
      }
      s.pos.set(A[0], A[1], A[2]).applyQuaternion(S.quat).add(S.pos); s.yaw = yaw; s.vel.set(0, 0, 0); s.view.y = null; s.crouched = S.agua && S.golpeT > 0; s.view.update(dt, s);
      m.quaternion.copy(S.quat).multiply(_q.setFromAxisAngle(Y, A[3])); m.updateMatrixWorld(true);
    });
    // los demás esperan parados en su base
    for (const s of this.soldiers) if (s.isBot && s.alive && !s.vehicle && !S.gente.some((g) => g.s === s) && s.pos.distanceToSquared(cam) < 8100) { s.vel.set(0, 0, 0); s.view.update(dt, s); }
  },
  /** Del asiento a la puerta, al piso y al lugar de cada uno: una línea quebrada con sus alturas. */
  _entCamino(S, desde, fin, lado = Math.sign(desde[0] || 1)) {
    const en = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(S.quat).add(S.pos), W = this.world, piso = (p) => { p.y = W.floor(p.x, p.z); return p; }, P = [en(...desde)];
    if (S.agua) { const o = S.muelle.g.position; P.push(en(desde[0] * 0.6, 0.1, -3.7)); for (const [y, z] of S.muelle.paso) P.push(new THREE.Vector3(o.x + desde[0] * 0.6, o.y + y, o.z + z)); }
    else if (S.M.ruedas?.length) { P.push(en(desde[0] * 0.4, S.tipo === 'camion' ? 1.1 : 1.08, S.M.hz - 0.5)); P.push(piso(en(desde[0] * 0.5, 0, S.M.hz + (S.tipo === 'camion' ? 0.8 : 1.5)))); }
    else if (S.tren) P.push(piso(en(lado * (S.M.hx + 0.9), 0, desde[2]))); else P.push(en(lado * 1.05, 0.9, 0.1), piso(en(lado * 1.7, 0, 0.1)));
    P.push(piso(new THREE.Vector3(fin.x, 0, fin.z))); const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + Math.max(0.05, P[i].distanceTo(P[i - 1]))); return { P, T, L: T.at(-1) };
  },
  _entAnda({ P, T, L }, u, o) {
    const s = u * L; let i = 1; while (i < P.length - 1 && T[i] < s) i++; const k = clamp01((s - T[i - 1]) / (T[i] - T[i - 1])), a = P[i - 1], b = P[i]; o.lerpVectors(a, b, k); if (a.y - b.y > 0.6) o.y = lerp(a.y, b.y, k * k) + Math.sin(Math.PI * k) * 0.15; else if (i === P.length - 1) o.y = Math.max(o.y, this.world.floor(o.x, o.z)); return o;
  },
  /** El salto: corren a la rampa de a uno, caen y se les abre la tela. Devuelve si ya está en el aire. */
  _entSalta(S, g, i, dt) {
    const t = S.t, t0 = S.G.baja - 2.75 + i * 0.45, s = g.s, W = this.world; if (t < t0) return false; const u = t - t0;
    if (u < 0.55 && !g.cae) { const k = u / 0.55; s.pos.set(g.A[0], g.A[1] - 0.25 * smooth(0.7, 1, k), lerp(g.A[2], 6.2, k)).applyQuaternion(S.quat).add(S.pos); s.yaw = S.yaw + Math.PI; s.vel.set(-Math.sin(s.yaw) * 5, 0, -Math.cos(s.yaw) * 5); s.sprinting = true; s.view.y = null; s.view.update(dt, s); return true; }
    if (!g.cae) { g.cae = { v: new THREE.Vector3(S.vel.x || -Math.sin(S.yaw) * S.G.vel, 0, S.vel.z || -Math.cos(S.yaw) * S.G.vel).multiplyScalar(0.55), t }; s.sprinting = false; s.postura = [0.96, 0.2, 0.12]; this.sound('goma', s.pos); }
    const C = g.cae, abre = smooth(1.1, 1.7, t - C.t), y1 = W.floor(clamp(s.pos.x, -W.map.half + 2, W.map.half - 2), clamp(s.pos.z, -W.map.half + 2, W.map.half - 2)), q = Math.max(1.5, (s.pos.y - y1) / 6.4);
    C.v.y = lerp(C.v.y - 18 * dt, -6.4, abre > 0 ? 1 - Math.exp(-5 * abre * dt) : 0); const tx = (g.fin.x - s.pos.x) / q, tz = (g.fin.z - s.pos.z) / q, k = 1 - Math.exp(-(0.6 + abre * 2) * dt); C.v.x = lerp(C.v.x, tx, k); C.v.z = lerp(C.v.z, tz, k); s.pos.addScaledVector(C.v, dt);
    if (abre > 0 && !C.abrio) { C.abrio = true; this.sound('goma', s.pos); } s.vel.set(0, 0, 0); s.yaw += Math.sin(t * 0.7 + i) * 0.12 * dt; s.view.y = null; s.view.update(dt, s); const vai = Math.sin(t * 1.3 + i * 2) * 0.09 * abre; s.view.mesh.quaternion.multiply(_q.setFromAxisAngle(_w.set(0, 0, 1), vai));
    g.copa.visible = abre > 0; g.copa.position.copy(s.pos).y += 0.2; g.copa.quaternion.copy(s.view.mesh.quaternion); g.copa.scale.set(0.62 * lerp(0.25, 1, abre), 0.62 * lerp(1.25, 1, abre), 0.62 * lerp(0.25, 1, abre));
    if (s.pos.y <= y1 + 0.05) { s.pos.y = y1; g.listo = true; s.postura = null; s.view.reset(); s.view.update(dt, s); g.cae = null; g.copaT = 0; }
    return true;
  },

  /* ---------------------------------------------------------------- cámara */

  /** Elige el costado del camino desde donde se ve pasar el transporte sin nada en el medio. */
  _entCamara(S) {
    if (S.aire || S.agua) return null; const t = S.G.corte * 0.62, W = this.world; let mejor = null, mv = -1;
    for (const l of [1, -1]) for (const [d, h, ad] of [[4.6, 0.75, 0], [6.5, 1.3, 1], [8.5, 2.6, 2], [4, 3.4, 0]]) {
      this._entCoche(S, t + ad * 0.2); const c = Math.cos(S.yaw), n = Math.sin(S.yaw), x = S.pos.x + l * d * c, z = S.pos.z - l * d * n, y = Math.max(W.floor(x, z), W.terrain.height(clamp(x, -W.map.half, W.map.half), clamp(z, -W.map.half, W.map.half))) + h, p = new THREE.Vector3(x, y, z); let v = Math.abs(W.floor(x, z) - S.pos.y) > 2.5 ? -3 : 0;
      if (W.nav.isSolid(x, z)) v -= 6; for (let i = 0; i < 8; i++) { this._entCoche(S, (S.G.corte * i) / 8); _w.copy(S.pos).setY(S.pos.y + 1.4).sub(p); const L = _w.length(); if (!this.phys.raycastAny(p, _w.divideScalar(L), L - 1, this.phys.MASK.WORLD)) v += 1; } v -= (h - 0.75) * 0.25;
      if (v > mv) { mv = v; mejor = p; }
    }
    return mejor;
  },
  /** Cámara desde el asiento: el punto `L` del transporte, con lo que mira el jugador sumado. */
  _entOjo(S, L, yaw, pitch, dt, tiembla = 0) {
    const cam = this.ctx.camera, I = this.ctx.input, M = S.mira; if (dt) { M.yaw = clamp(M.yaw - I.look.x, -1.5, 1.5); M.pitch = clamp(M.pitch - I.look.y, -0.7, 0.7); }
    cam.position.set(L[0], L[1], L[2]).applyQuaternion(S.quat).add(S.pos); const v = Math.min(1, S.motor.speed / 8) * (S.aire ? 0.4 : 1), t = S.t; tiembla += (S.golpeT ?? 0) * 0.5;
    cam.position.y += (Math.sin(t * 11.7) * 0.008 + Math.sin(t * 19.3) * 0.004) * v + R(0.03 * tiembla); cam.position.x += R(0.025 * tiembla);
    cam.quaternion.copy(S.quat).multiply(_q.setFromEuler(_e.set(pitch + M.pitch + Math.sin(t * 8.3) * 0.005 * v + R(0.03 * tiembla), yaw + M.yaw, Math.sin(t * 5.9) * 0.008 * v + R(0.02 * tiembla), 'YXZ'))); this._setFov(this.ctx.config.fov);
  },
  _entPose(S, dt) {
    const t = S.t, G = S.G, cam = this.ctx.camera, W = this.world;
    this._entHondo(S, t >= G.corte && t < G.baja + G.dura * 0.45);
    if (t < G.corte) {
      const u = t / G.corte;
      if (S.tipo === 'paracaidas') { const a = S.yaw + 2.3 - u * 0.35, d = 27 - u * 5; cam.position.set(S.pos.x + Math.sin(a) * d, S.pos.y - 3.5 + u * 5, S.pos.z + Math.cos(a) * d); _w.copy(S.pos).y += 1; }
      else if (S.tipo === 'nave') { const a = S.yaw + 1.05 - u * 0.75, d = 14 - u * 2; cam.position.set(S.pos.x + Math.sin(a) * d, S.pos.y + 1.6 + u * 1.8, S.pos.z + Math.cos(a) * d); _w.copy(S.pos).y += 1.4; }
      else if (S.agua) { const a = S.yaw + Math.PI + 0.75 - u * 0.9, d = 13 - u * 2.5; cam.position.set(S.pos.x + Math.sin(a) * d, Math.max(S.mar + 1.1, S.pos.y + 3.1 - u * 1.5), S.pos.z + Math.cos(a) * d); _w.copy(S.pos).y += 0.9; }
      else { cam.position.copy(S.toma); _w.copy(S.pos).y += 1.5; _w.addScaledVector(S.vel, 0.1); }
      cam.position.y += Math.sin(t * 1.3) * 0.03; cam.lookAt(_w); if (S.toma) { const d = cam.position.distanceTo(_w); cam.quaternion.multiply(_q.setFromEuler(_e.set(R(0.004) * Math.max(0, 1 - d / 14), R(0.004) * Math.max(0, 1 - d / 14), 0.015, 'YXZ'))); this._setFov(clamp(2 * Math.atan(4.6 / d) * 57.3, 30, 58)); } else this._setFov(44);
      return;
    }
    const [x, y, z, yaw] = S.M.ojo;
    if (t < G.baja) {
      // al frenar, la vista va sola hacia la salida
      const k = suave(clamp01((t - (G.abre || G.baja - 1.4)) / 1.1)), y2 = S.tipo === 'camion' || S.tipo === 'blindado' ? Math.PI : S.agua ? 0 : yaw, dy = yaw + angDiff(y2, yaw) * k; if (dt && k > 0) { S.mira.yaw *= Math.exp(-2.4 * dt * k); S.mira.pitch *= Math.exp(-2.4 * dt * k); }
      if (S.tipo === 'paracaidas') { const c = smooth(G.baja - 0.75, G.baja, t), zz = lerp(z + (t - G.corte) * 0.14, 5.4, c); if (dt) { S.mira.yaw *= 1 - c; S.mira.pitch *= 1 - c; } this._entOjo(S, [x, y + Math.abs(Math.sin(t * 9)) * 0.05 * (c > 0 && c < 1 ? 1 : 0) - 0.2 * smooth(0.7, 1, c), zz], yaw, -0.09 - 0.28 * c, dt, 0.12); return; }
      this._entOjo(S, [lerp(x, S.tipo === 'camion' || S.tipo === 'blindado' ? x * 0.55 : x, k), y + k * (S.agua || S.aire || S.tren ? 0 : 0.42), z - (S.tipo === 'camion' || S.tipo === 'blindado' ? k * 1.5 : 0)], dy, S.tipo === 'nave' ? -0.24 : S.agua ? -0.02 : -0.07, dt); return;
    }
    // la bajada: del asiento a los pies en el piso
    const u = clamp01((t - G.baja) / G.dura), F = S.fin;
    if (!S.b0) { S.b0 = { p: cam.position.clone(), q: cam.quaternion.clone() }; if (S.tipo === 'paracaidas') { S.cae = { p: cam.position.clone(), v: new THREE.Vector3(-Math.sin(S.yaw) * S.G.vel * 0.5, 1, -Math.cos(S.yaw) * S.G.vel * 0.5) }; this.audio.play?.('salta', null, { level: 0.9 }); } else this.sound('goma', S.pos); }
    if (S.tipo === 'paracaidas') {
      const C = S.cae, abre = smooth(1.55, 1.95, t - G.baja), y1 = F.y + ALTO_SUELTA, resto = Math.max(0.05, G.baja + G.dura - t); if (dt) { C.v.x = lerp(C.v.x, (F.x - C.p.x) / resto, 1 - Math.exp(-2.6 * dt)); C.v.z = lerp(C.v.z, (F.z - C.p.z) / resto, 1 - Math.exp(-2.6 * dt)); C.v.y = abre > 0 ? lerp(C.v.y, Math.min(-7, (y1 - C.p.y) / resto), 1 - Math.exp(-6 * dt)) : C.v.y - 26 * dt; C.p.addScaledVector(C.v, dt); }
      cam.position.copy(C.p); const cae = smooth(0, 0.7, t - G.baja) * (1 - smooth(1.5, 2.2, t - G.baja)), gira = suave(clamp01((t - G.baja) / 2.4)); _e.setFromQuaternion(S.b0.q, 'YXZ'); const yy = _e.y + angDiff(F.yaw, _e.y) * gira; tironea(S, abre); cam.quaternion.setFromEuler(_e.set(lerp(-0.35, -0.22, gira) - cae * 0.75 + S.tir * 0.3 + R(0.012) * cae, yy, Math.sin(t * 2.1) * 0.07 * (1 - abre * 0.5), 'YXZ'));
      S.copa.visible = abre > 0; S.copa.position.copy(C.p).y -= 1.2; S.copa.scale.setScalar(0.72 * lerp(0.3, 1, abre)); S.copa.rotation.y = yy; if (abre > 0 && !S.abrio) { S.abrio = true; this.sound('goma', null, true); this.player.addTrauma?.(0.5); }
      this._setFov(this.ctx.config.fov * (1 + 0.1 * cae)); return;
    }
    const k = suave(u), corre = S.M.ruedas?.length || S.agua; if (!S.b0.C) { const L = _v.copy(cam.position).sub(S.pos).applyQuaternion(_q.copy(S.quat).invert()).toArray(); L[1] -= 1.72; S.b0.C = this._entCamino(S, L, F, 1); }
    this._entAnda(S.b0.C, S.agua ? lerp(u, k, 0.4) : k, cam.position).y += 1.72 - Math.sin(Math.PI * smooth(0.82, 1, k)) * 0.16;
    cam.position.y += Math.abs(Math.sin(t * 9)) * 0.045 * (corre ? 1 - k : 0); _r.setFromEuler(_e.set(0, F.yaw, 0, 'YXZ')); cam.quaternion.slerpQuaternions(S.b0.q, _r, suave(clamp01((u - (corre ? 0.35 : 0)) / (corre ? 0.65 : 1)))); this._setFov(this.ctx.config.fov);
  },
  /** Adentro de un cajón cerrado no hay cielo: se apaga la luz indirecta de ese volumen, que viaja con el vehículo. */
  _entHondo(S, si) {
    const H = S.M?.hondo, U = this.ctx.get('render')?.patcher?.uniforms; if (!H || !U) return; if (!si) { if (S.hon) { S.hon = false; U.owIndirect.value.z = 0; U.owIndirect.value.y = 1; } return; } S.hon = true;
    const c = Math.cos(S.yaw), s = -Math.sin(S.yaw), { x, y, z } = S.pos; U.owRoomXf.value.set(c, s, -(x * c + z * s), -(-x * s + z * c)); U.owRooms.value[0].set(...H.slice(0, 4)); U.owRoomsY.value[0].set(y + H[4], y + H[5], 0, 0); U.owIndirect.value.z = 1; U.owIndirect.value.y = S.tipo === 'blindado' ? 0.13 + 0.5 * smooth(S.G.abre, S.G.abre + 0.9, S.t) : 0.25;
  },

  /* ---------------------------------------------------------------- cuadro */

  _entPaso(dt) {
    if (this.caza) return this._cazaCine(dt);
    const S = this.ent; if (S.fase === 'espera') return; if (S.fase === 'sigue') return this._entSigue(dt);
    dt = Math.min(dt, 0.05); S.t += dt; this.time += dt * 0.001; const t = S.t, G = S.G; S.golpeT = Math.max(0, (S.golpeT ?? 0) - dt * 1.6);
    this._entCoche(S, t, dt); this._entPuerta(S, dt); this._entGente(S, dt); this._entAmbiente(S, dt); this._entPose(S, dt);
    const C = this.cond.charla; if (C && t > (G.corte + 0.5) + (S.dijo ?? 0) * 2.9 && (S.dijo ?? 0) < C.length && t < G.baja - 1) { S.dijo = (S.dijo ?? 0) + 1; this.ctx.events.emit('war:radio', { quien: { name: this.cond.voz ?? S.gente[0]?.s.name ?? 'Radio' }, texto: C[S.dijo - 1] }); }
    if (t >= G.baja + G.dura) this._entFin();
  },
  _entPuerta(S, dt) {
    const P = S.M.partes ?? {}, t = S.t, a = S.G.abre; if (a && P.puerta) { const u = clamp01((t - a) / 0.7), k = u * u, bote = u >= 1 ? Math.exp(-(t - a - 0.7) * 7) * Math.abs(Math.sin((t - a - 0.7) * 16)) * 0.12 : 0; P.puerta.rotation.x = S.agua ? 0.16 - (1.5 + 0.16) * (k - bote) : (S.tipo === 'camion' ? 2.7 : 1.96) * (k - bote); if (u >= 1 && !S.golpeo) { S.golpeo = true; this.sound('chapa', S.pos, true); this.audio.play?.('puerta', null, { level: 0.8, cierra: true }); this.player.addTrauma?.(0.25); for (let i = 0; i < 8; i++) this.humo(_v.set(R(1.2), 0.2, S.agua ? -5 : 5.2).applyQuaternion(S.quat).add(S.pos), 0.9, { vel: _w.set(R(2), 0.8, R(2)), gris: S.agua ? 0.9 : 0.62, vida: 1.6, alfa: 0.3 }); } }
    if (P.farol) { P.farol.rotation.x = Math.sin(t * 4.1) * 0.22 * Math.min(1, S.motor.speed / 5 + 0.2); P.farol.rotation.z = Math.sin(t * 3.3 + 1) * 0.26 * Math.min(1, S.motor.speed / 5 + 0.2); }
    if (P.rotor) { P.rotor.rotation.y += dt * 27; P.cola.rotation.x += dt * 70; } if (P.helices) for (const h of P.helices) h.rotation.z += dt * 41;
  },
  /** Polvo, espuma, humo del caño, luz de los faros, y la guerra que se oye cada vez más cerca. */
  _entAmbiente(S, dt) {
    const t = S.t, adentro = (S.motor.mio = t > S.G.corte && S.fase === 'cine'), W = this.world, en = (x, y, z) => _v.set(x, y, z).applyQuaternion(S.quat).add(S.pos), v = S.motor.speed; S.pol = (S.pol ?? 0) - dt * Math.max(0, v);
    if (S.pol < 0) {
      S.pol += S.agua ? 0.55 : 1.1;
      if (S.agua) { for (const s of [-1, 1]) this.humo(en(s * 1.5, -0.2, -3.4 + Math.random()), 0.8, { vel: _w.set(s * 3, 2, -2).applyQuaternion(S.quat).addScaledVector(S.vel, 0.6), gris: 1, vida: 0.8, alfa: 0.42, sube: -4, freno: 1 }); for (const p of S.M.popa) this.humo(en(...p), 1.1, { vel: _w.set(R(0.6), 0.9, 1.5).applyQuaternion(S.quat), gris: 1, vida: 1.8, alfa: 0.4, sube: -0.6 }); }
      else if (S.tipo === 'nave') { const g = W.floor(S.pos.x, S.pos.z), h = S.pos.y - g; if (h < 16) { const a = Math.random() * 6.28; this.humo(_v.set(S.pos.x + Math.cos(a) * 4, g + 0.3, S.pos.z + Math.sin(a) * 4), 1.7, { vel: _w.set(Math.cos(a) * 8, 1, Math.sin(a) * 8), gris: 0.62, vida: 1.7, alfa: 0.32 * (1 - h / 18), freno: 1.8 }); } }
      else if (S.tipo !== 'paracaidas') for (const s of [-1, 1]) this.humo(en(s, 0.15, 3), 1.15, { vel: _w.copy(S.vel).multiplyScalar(0.25).add(_d.set(R(0.8), 0.7, R(0.8))), gris: W.map.nevado ? 0.95 : 0.6, vida: 2.6, alfa: 0.26, freno: 1.2 });
      if (S.M.caño && !adentro) this.humo(en(...S.M.caño), 0.36, { vel: _w.set(0, 1.6, 0).addScaledVector(S.vel, 0.5), gris: 0.1, vida: 1.2, alfa: 0.4 });
    }
    if (S.tipo === 'nave' && v < 3 && Math.random() < dt * 30) { const a = Math.random() * 6.28, g = W.floor(S.pos.x, S.pos.z); this.humo(_v.set(S.pos.x + Math.cos(a) * 3.4, g + 0.25, S.pos.z + Math.sin(a) * 3.4), 2, { vel: _w.set(Math.cos(a) * 9, 0.8, Math.sin(a) * 9), gris: 0.62, vida: 1.8, alfa: 0.34, freno: 1.9 }); }
    // luces propias, con las mismas de los estallidos: no cuesta un sombreador nuevo
    const L = this.fx?.lights; if (L) {
      if (S.tipo === 'blindado' && adentro) { const p = en(0, 2.6, 1.6), k = 0.85 + 0.15 * Math.sin(t * 31) * (S.golpeT > 0 ? 3 : 1); L.flash(p.x, p.y, p.z, 1, 0.3, 0.2, 1.5 * k, 0.09, 2, 5, 3); }
      if (S.tipo === 'paracaidas' && adentro && t < S.G.baja) { const g = t > S.G.baja - 3; if (g !== S.verde) { S.verde = g; luzVerde(W, g); if (g) this.audio.play?.('pitido', null, { level: 0.9, agudo: true }); } const p = en(0, 2.1, 1.6); L.flash(p.x, p.y, p.z, g ? 0.15 : 1, g ? 1 : 0.12, g ? 0.25 : 0.06, 0.9, 0.09, 2, 8, 3); }
      if (W.map.noche && S.M.faros && !adentro) { const p = en(0, 1.2, -6.5); L.flash(p.x, p.y, p.z, 1, 0.86, 0.6, 30, 0.09, 2, 16, 2); }
      if (S.tipo === 'nave' && adentro && W.map.noche) { const p = en(0, 2, 0.3); L.flash(p.x, p.y, p.z, 1, 0.2, 0.1, 3, 0.09, 2, 4, 2); }
    }
    if ((S.golpes -= dt) > 0 || t > S.G.baja + S.G.dura * 0.6) return; const n = S.n++;
    if (S.tipo === 'paracaidas') {                          // antiaéreos: nubecitas alrededor y trazadoras que suben
      S.golpes = 0.28 + Math.random() * 0.5; const p = _v.set(S.pos.x + R(46), S.pos.y + R(20) - 2, S.pos.z + R(46)); if (p.distanceTo(S.pos) < 13) p.y -= 22; this.flak(p); if (p.distanceTo(S.pos) < 24 && adentro) { S.golpeT = 0.5; this.player.addTrauma?.(0.16); } return;
    }
    S.golpes = S.tipo === 'camion' ? 1.3 + Math.random() * 1.6 : 0.75 + Math.random() * 0.9; const cerca = S.tipo === 'camion' || S.tipo === 'nave' ? 0 : 1, F = S.obj, r = cerca ? 13 + Math.random() * 18 : 0, a = Math.random() * 6.28;
    const p = cerca && n % 3 ? new THREE.Vector3(S.pos.x + S.vel.x * 0.6 + Math.cos(a) * r, 0, S.pos.z + S.vel.z * 0.6 + Math.sin(a) * r) : new THREE.Vector3(F.x + R(34), 0, F.z + R(34)); const H = W.map.half - 2; p.x = clamp(p.x, -H, H); if (!S.agua) p.z = clamp(p.z, -H, H);
    if (this.cond.salida && Math.hypot(p.x - S.fin.x, p.z - S.fin.z) < 9) return; const y = W.floor(clamp(p.x, -H, H), clamp(p.z, -H, H)), agua = W.map.sea != null && !W.map.ice && y < W.map.sea - 0.3; p.y = agua ? W.map.sea : y;
    this.ctx.events.emit('explosion', { position: p.clone().setY(p.y + 0.4), radius: cerca ? 4 + Math.random() * 3 : 5 + Math.random() * 4, damage: 0, impulse: 0, tipo: n % 2 ? 'artilleria' : 'obus', suelo: agua ? 'agua' : W.map.nevado ? 'nieve' : 'tierra', piso: p.y, polvo: W.polvo });
    const d = p.distanceTo(S.pos); if (d < 30) { S.golpeT = Math.min(1, 14 / d); this.player.addTrauma?.(0.3 * S.golpeT); if (S.tipo === 'blindado' && adentro) { this.audio.play?.('chapa', null, { level: 0.8 }); for (let i = 0; i < 5; i++) this.humo(en(R(0.8), 2.75, R(1.4) + 1.4), 0.12, { vel: _w.set(R(0.2), -0.5, R(0.2)), gris: 0.4, vida: 1.1, alfa: 0.28, sube: -1 }); } }
  },
  /** Espacio: derecho a la batalla. */
  entSalta() { const S = this.ent; if (S?.fase !== 'cine') return; if (this.caza) return this._cazaListo(); S.t = S.G.baja + S.G.dura; if (S.tipo !== 'paracaidas') this._entCoche(S, 1e5); this._entPuerta(S, 0.01); this._entFin(true); },
  _entFin(salto = false) {
    const S = this.ent, me = this.me, F = S.fin; if (S.fase === 'sigue') return; S.fase = 'sigue'; S.tS = 0; this._entHondo(S, false); const cae = S.tipo === 'paracaidas';
    for (const g of S.gente) { const s = g.s; if (cae && !g.listo) { if (salto || !g.cae) { g.cae = { v: new THREE.Vector3(0, -6.4, 0), t: S.t - 3, abrio: true }; s.pos.set(g.fin.x + R(6), F.y + ALTO_SUELTA - 14 + R(9), g.fin.z + R(6)); } s.postura = [0.96, 0.2, 0.12]; continue; } s.postura = null; const q = !salto && g.sale && !this.world.nav.blocked(s.pos.x, s.pos.z) && Math.abs(this.world.floor(s.pos.x, s.pos.z) - s.pos.y) < 0.8 ? s.pos : g.fin; s.pos.set(q.x, this.world.floor(q.x, q.z), q.z); s.vel.set(0, 0, 0); s.yaw = F.yaw; g.listo = true; s.view.y = null; s.lastPos.x = s.pos.x; s.lastPos.z = s.pos.z; }
    if (S.tren) for (const v of S.tren) { v.vel.set(0, 0, 0); v.speed = 0; v.age = 20; v.idle = 0; }
    me.alive = false; me.respawnT = 0; this._entrando = true; this.deploy(me.cls && this.cond.equipo ? this.cond.equipo.cls : me.cls, 'base'); this._entrando = false; const y = F.y + (cae ? ALTO_SUELTA : 0); _e.setFromQuaternion(this.ctx.camera.quaternion, 'YXZ');
    this.player.teleport(_v.set(F.x, y + 1.72, F.z), F.yaw); me.pos.set(F.x, y, F.z); me.safeUntil = this.time + 3; if (cae) { me.chute = true; S.copa.visible = true; }
    this.ctx.events.emit('war:entro', { tipo: S.tipo });
  },
  /** Ya se bajaron: el transporte se va, o queda ahí. */
  _entSigue(dt) {
    const S = this.ent, me = this.me; S.tS += dt; S.t += dt; const u = S.tS;
    if (S.tipo === 'paracaidas') {
      let quedan = 0; S.gente.forEach((g, i) => { if (!g.listo) { quedan++; if (!g.s.alive) { g.listo = true; g.s.postura = null; g.copaT = 0; } else this._entSalta(S, g, i, dt); } else if (g.copaT != null && g.copa) { g.copaT += dt; const k = Math.min(1, g.copaT / 1.6); g.copa.scale.set(0.62 * (1 + k * 0.3), 0.62 * (1 - k * 0.93), 0.62 * (1 + k * 0.3)); g.copa.position.y -= dt * 0.1; if (g.copaT > 7) { g.copa.removeFromParent(); g.copa.userData.suelta(); g.copa = null; } } });
      if (S.copa) { if (me.chute && me.alive && !S.cT) { S.copa.position.copy(this.ctx.camera.position).y -= 1.2; S.cT = 0; } else { S.cT = (S.cT ?? 0) + dt; const k = Math.min(1, S.cT / 1.5); S.copa.scale.set(0.72 * (1 + k * 0.3), 0.72 * (1 - k * 0.93), 0.72 * (1 + k * 0.3)); if (k >= 1 && S.cT > 6) { S.copa.removeFromParent(); S.copa.userData.suelta(); S.copa = null; } } }
      if (S.g) { this._entCoche(S, S.t, dt); this._entPuerta(S, dt); if (u > 12) this._entQuita(S); } if (!quedan && !S.copa && !S.g && S.gente.every((g) => !g.copa)) this.ent = null; return;
    }
    if (S.tipo === 'nave') {                                // despega y se vuelve por donde vino
      const k = Math.max(0, u - 0.9); this._entPuerta(S, dt); S.motor.speed = Math.min(26, k * 7); S.pos.y += Math.min(9, k * 4) * dt; S.yaw += Math.min(0.7, k * 0.5) * dt * (k < 5 ? 1 : 0); S.pos.x -= Math.sin(S.yaw) * S.motor.speed * dt; S.pos.z -= Math.cos(S.yaw) * S.motor.speed * dt; S.g.position.copy(S.pos); S.g.quaternion.setFromEuler(_e.set(-0.16 * Math.min(1, k / 2), S.yaw, 0.16 * Math.min(1, k / 2) * (k < 5 ? 1 : 0), 'YXZ')); this._entAmbiente(S, dt); if (u > 16) { this._entQuita(S); this.ent = null; } return;
    }
    if (S.agua) { this._entCoche(S, 1e5); S.motor.speed = 0; if (u > 9) S.motor.alive = false; return; }
    if (u > 4 && S.motor.alive) { S.motor.alive = false; }
  },
  _entQuita(S) { if (this.extraMotor) this.extraMotor = this.extraMotor.filter((m) => m !== S.motor); if (!S.g) return; S.g.removeFromParent(); S.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); S.g = null; },
  _entSuelta() {
    const S = this.ent; this.extraMotor = null; if (!S) return; if (this.caza) { this.ent = null; return; } this._entHondo(S, false); this._entQuita(S); for (const g of S.gente) { g.s.postura = null; if (g.copa) { g.copa.removeFromParent(); g.copa.userData.suelta(); } } if (S.copa) { S.copa.removeFromParent(); S.copa.userData.suelta(); }
    if (S.choque != null) this.phys.removeStatic(S.choque); for (const c of S.choques ?? []) this.phys.removeStatic(c); if (S.muelle) { S.muelle.g.removeFromParent(); S.muelle.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); } if (S.celdas) { for (const k of S.celdas) this.world.nav.walk[k] = 0; this._entCampos(); } if (S.tipo === 'paracaidas') luzVerde(this.world, false); this.ent = null;
  },
};
/** El tirón de la tela al abrirse. */
function tironea(S, abre) { S.tir = abre > 0 ? Math.max(0, (S.tir ?? 0) === 0 && !S.abrio ? 1 : (S.tir ?? 0) * 0.94) : 0; }
