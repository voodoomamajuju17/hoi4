import * as THREE from 'three';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * ARPÓN DE CABRESTANTE — en los barcos de Alta Mar reemplaza cañones y escaleras por un cable. Sale el arpón, se clava en lo que encuentre y el carrete
 * tira mientras se mantenga el gatillo: al soldado lo trae arrastrando, a vos te sube a los techos, al vehículo liviano lo clava en el lugar, a la aeronave
 * la baja, al cajón te lo pone en la mano y al compañero caído lo saca del fuego. El cable se corta si algo se cruza, si lo estiran demasiado o si te pegan.
 *
 *   S.f   0 cargado · 1 en el aire · 2 clavado, tirando · 3 rebobinando · 4 trepando el borde
 *   S.q   en qué se clavó: gente, pared, carro, caja, caido, dron        S.b  a quién
 */
const esDron = (t) => !!(t.isVehicle && t.dron);      // ojo: en un soldado, .dron es el dron que mandó
const N = 'Arpón de Cabrestante', LARGO = 36, CORTE = 42, SALE = 62, TIRON = 15, SUBE = 17, VUELTA = 1.3;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _a = new THREE.Vector3(), _d = new THREE.Vector3(), _g = new THREE.Vector3(), _p = new THREE.Vector3();
const _q = new THREE.Quaternion(), ABAJO = new THREE.Vector3(0, -1, 0), FRENTE = new THREE.Vector3(0, 0, -1), r = () => (Math.random() - 0.5) * 2;
const CARRETE = { ruido: [{ tipo: 'bandpass', f: 2700, q: 2.6, g: 0.34 }, { tipo: 'bandpass', f: 940, q: 1.4, g: 0.2 }], osc: [{ t: 'sawtooth', f: 58, g: 0.05 }, { t: 'square', f: 233, g: 0.03 }], lp: 5200, am: { f: 34, k: 0.6, t: 'square' } };
const TENSO = { osc: [{ t: 'triangle', f: 392, g: 0.05 }, { t: 'sine', f: 591, g: 0.035 }], ruido: { tipo: 'bandpass', f: 3400, q: 5, g: 0.09 }, am: { f: 11, k: 0.7 } }, VIENTO = { ruido: [{ tipo: 'bandpass', f: 640, q: 0.6, g: 0.5 }, { tipo: 'highpass', f: 3000, q: 0.5, g: 0.06 }] };
const TURQUESA = [0.25, 1, 0.88], vida = (w, s) => (s.isPlayer ? w.player.health.value : s.hp);

/** Qué tan lejos pasa el rayo (o, dir) del punto p; `_t` queda con la distancia recorrida. */
let _t = 0; const pasa = (o, dir, p, L) => { _t = clamp((p.x - o.x) * dir.x + (p.y - o.y) * dir.y + (p.z - o.z) * dir.z, 0, L); return Math.hypot(o.x + dir.x * _t - p.x, o.y + dir.y * _t - p.y, o.z + dir.z * _t - p.z); };
/** Corre a un bot por el piso, esquivando lo que tenga por delante. */
const GIROS = [0, 0.6, -0.6, 1.2, -1.2];
function arrastra(w, t, ux, uz, m) {
  const nav = w.world.nav, y = w.world.floor(t.pos.x, t.pos.z);
  for (const g of GIROS) { const c = Math.cos(g), n = Math.sin(g), x = t.pos.x + (ux * c - uz * n) * m, z = t.pos.z + (ux * n + uz * c) * m; if (!nav.blocked(x, z) && w.world.floor(x, z) - y < 1.4) { t.pos.x = x; t.pos.z = z; return true; } }
  return false;
}
/** El que espera en el suelo: se corren sus huesos y la física hace el resto. */
function arrastraCaido(w, s, dx, dz) {
  const V = s.view, M = V?.muneco; s.pos.x += dx; s.pos.z += dz; s.pos.y = w.world.floor(s.pos.x, s.pos.z); if (!M) return;
  for (let i = 0; i < M.p.length; i++) { M.p[i].x += dx; M.o[i].x += dx; M.p[i].z += dz; M.o[i].z += dz; } V.mesh.position.x += dx; V.mesh.position.z += dz; M.quieto = 0; M.n = 0; M.t = Math.min(M.t, 6);
}
/** Un borde donde pararse para el lado (fx, fz) del jugador y por dónde subir: si hay un alero, primero sale para atrás, después sube y recién ahí entra. */
function borde(w, c, fx, fz) {
  const P = w.phys, X = c.position.x, Z = c.position.z, Y = c.position.y;
  for (const k of [-1.1, -0.6, 0.1, 0.5, 0.8, 1.15, 1.6]) {
    const x = X + fx * k, z = Z + fz * k, h = P.raycast(_v.set(x, Y + 3.6, z), ABAJO, 3.4, P.MASK.WORLD); if (!h.hit || h.normal.y < 0.62) continue; const y = h.point.y; if (y < Y + 0.25 || !c.checkCapsule(x, y + 0.08, z)) continue;
    for (const q of [0, -0.45, -0.9, -1.35, -1.8, -2.3]) { const ax = X + fx * q, az = Z + fz * q; let ok = true; for (let i = 0; i <= 3 && ok; i++) ok = c.checkCapsule(ax, lerp(Y + 0.1, y + 0.12, i / 3), az); if (ok && c.checkCapsule((ax + x) / 2, y + 0.14, (az + z) / 2)) return { via: [[ax, Y + 0.1, az], [ax, y + 0.16, az], [x, y + 0.1, z]], i: 0 }; }
  }
  return null;
}

function lanza(w, E) {
  const S = E.S; E.gasta(1); S.f = 1; S.t = 0; S.pre = E.mio ? S.ve : null; S.q = S.b = null; S.comba = 0; S.onda = 0; S.tira = 0; S.p.copy(E.boca); _d.copy(E.dir);
  if (!E.mio && E.blanco) {                       // el bot le adelanta el tiro al que corre, con su error de siempre
    const T = E.blanco; w.medio(T, _v); const k = _v.distanceTo(E.boca) / SALE; if (T.vel) _v.addScaledVector(T.vel, k * 0.9); _d.copy(_v).sub(E.boca); const l = _d.length() || 1; _d.y += 1.6 * k * k; const e = (E.err ?? 0.03) * l; _d.x += E.er.x * e * Math.cos(E.who.yaw); _d.z -= E.er.x * e * Math.sin(E.who.yaw); _d.y += E.er.y * e; _d.normalize();
  }
  S.v.copy(_d).multiplyScalar(SALE); S.d.copy(_d); w.suena('arpon_sale', E.boca, E.mio, { maxDist: 150 }); w.seOye(E, 60); w.patea(E, { sube: 0.022, lado: r() * 0.006, rola: 0.05, golpe: 0.9, sacude: 0.14 }); S.patada = 1;
  if (w.seMira(E.boca, 90)) { for (let i = 0; i < 9; i++) { const k = i / 9; w.nube(E.boca, { vel: _w.copy(_d).multiplyScalar(2 + k * 5).add({ x: r() * 2.2, y: r() * 1.2 - 0.4, z: r() * 2.2 }), c: [0.95, 0.98, 1], s: 0.07, s1: 0.45 + k * 0.4, vida: 0.4 + k * 0.25, alfa: 0.26, tile: i % 3 ? null : TILE.MIST, freno: 5 }); } w.destello(E.boca, { vel: _w.copy(_d).multiplyScalar(5), s: 0.14, s1: 0.75, vida: 0.16, k: 2.4, c: [0.85, 1, 1], tile: TILE.RING, freno: 0, alfa: 0.6 }); for (let i = 0; i < 6; i++) w.destello(E.boca, { vel: _w.copy(_d).multiplyScalar(9).add({ x: r() * 4, y: r() * 4, z: r() * 4 }), s: 0.03, k: 10, c: [1, 0.8, 0.45], vida: 0.16, estira: 0.03, cae: 8 }); }
  if (E.mio) { const T = w.toca(E.ojo, E.mira, 0.95, E.team); if (T.hit) { _p.copy(T.punto); _g.copy(T.normal); clava(w, E, T.t ? (esDron(T.t) ? 'dron' : T.t.isVehicle ? 'carro' : 'gente') : 'pared', T.t, _p, _g); } }
}
function vuela(w, E, dt) {
  const S = E.S; S.v.y -= 3.2 * dt; const L = S.v.length() * dt; _d.copy(S.v).normalize(); S.d.copy(_d); _a.copy(S.p); let T = w.toca(_a, _d, L, E.team), k = T.hit ? T.dist : L + 0.01, q = T.hit ? (T.t ? (esDron(T.t) ? 'dron' : T.t.isVehicle ? 'carro' : 'gente') : 'pared') : null, b = T.t; _p.copy(T.punto); _g.copy(T.normal);
  // las aletas enganchan aunque pase raspando
  w.porEnemigo(E.team, (t, p) => { if (t.isVehicle && !esDron(t)) return; if (pasa(_a, _d, p, L) > 0) { const x = _a.x + _d.x * _t - p.x, y = _a.y + _d.y * _t - p.y, z = _a.z + _d.z * _t - p.z; if (_t < k && Math.hypot(x, z) < 0.46 + (esDron(t) ? 0.25 : 0) && Math.abs(y) < (esDron(t) ? 0.6 : 0.8)) { k = _t; q = esDron(t) ? 'dron' : 'gente'; b = t; } } });
  if (E.mio) { const c = pista(w, E, _a, _d, L); if (c && c.k < k + 1.2 && q !== 'gente') { k = c.k; q = c.q; b = c.b; } else if (q === 'pared' && _g.y > 0.5) { const m = S.pre && (S.pre.caido || w.cajas.includes(S.pre)) ? S.pre : null, p = m && (m.caido ?? m.pos); if (p && Math.hypot(p.x - _p.x, p.z - _p.z) < 2.6 && Math.abs(p.y - _p.y) < 1.5) { q = m.caido ? 'caido' : 'caja'; b = m; k = Math.min(k, L); } } }      // el que tenía marcado, aunque el gancho pique en el pasto de al lado
  if (q) { if (q !== 'pared' && q !== 'carro') _p.copy(_a).addScaledVector(_d, k); S.p.copy(_p); clava(w, E, q, b, _p, _g); return; }
  S.p.addScaledVector(S.v, dt); if (S.p.distanceTo(E.boca) > LARGO) { w.suena('arpon_tope', S.p, false, { level: 0.6 }); suelta(w, E, 0.12); }
}
/** Un cajón, un arma tirada o un compañero caído cerca del rayo. */
function pista(w, E, o, dir, L) {
  let m = null, bd = 1e9; const ve = (p, q, b, tol) => { const d = pasa(o, dir, p, L); if (d < tol && _t < bd && (_t < L || L > 8)) { bd = _t; m = (E.S.pis ??= {}); m.q = q; m.b = b; m.k = _t; } };
  for (const c of w.cajas) if (c.estado === 'piso') ve(_v.set(c.pos.x, c.pos.y + 0.45, c.pos.z), 'caja', c, 1.4);
  for (const s of w.soldiers) if (s.isBot && s.team === E.team && s.caido) ve(_v.set(s.caido.x, s.caido.y + 0.35, s.caido.z), 'caido', s, 1.2);
  return m;
}

function clava(w, E, q, b, p, n) {
  const S = E.S, sk = E.mio ? 1 : w.niveles[E.team].dmg; S.f = 2; S.t = 0; S.q = q; S.b = b; S.n.copy(n); S.p.copy(p); S.vida = vida(w, E.who); S.tapa = S.atas = 0; S.tira = 4; S.dAnt = 1e9; S.largo = S.p.distanceTo(E.who.pos); S.desde = w.time; S.sube = null; S.onda = 0.12;
  if (q === 'carro' && b.def.fija && b.driver && !b.driver.isPlayer) { const g = b.driver; w.exitVehicle(g); S.q = 'gente'; S.b = b = g; }      // al artillero lo arranca del asiento
  if (S.q === 'gente') {
    if (b.vehicle) { if (b.isPlayer) { suelta(w, E); return; } w.exitVehicle(b); } w.suena('arpon_carne', S.p, false, { maxDist: 90 }); if (E.mio) w.suena('arpon_carne', null, true, { level: 0.35 });
    if (w.seMira(S.p, 70)) { w._chispas(S.p, _w.copy(S.d).negate(), 5, 7); w.nube(S.p, { vel: _w.copy(S.d).multiplyScalar(2), c: [0.35, 0.3, 0.27], s: 0.15, s1: 0.8, vida: 0.5, alfa: 0.35 }); }
    if (w.lastima(E.who, b, 30 * sk, N, { punto: S.p, dir: S.d }) || !b.alive) { suelta(w, E, 0.1); return; }
    w.empuja(b, 0, 3.4, 0); w.aturde(b, b.isPlayer ? 0.5 : 0.8); if (b.isPlayer) { S.lento = 2.5; w.note('¡Te engancharon!', '', 'Pegale al que tira'); w.suena('arpon_carne', null, true); }
  } else if (q === 'dron') { w.suena('arpon_clava', S.p, false); w._chispas(S.p, _w.copy(S.d).negate(), 14, 9); if (w.lastima(E.who, b, 90 * sk, N, { dir: S.d, punto: S.p })) { suelta(w, E, 0.1); return; } b.apaga?.(4); }
  else if (q === 'carro') {
    S.off.copy(S.p).sub(b.pos); { const c = Math.cos(-b.yaw), s = Math.sin(-b.yaw), x = S.off.x, z = S.off.z; S.off.x = x * c + z * s; S.off.z = -x * s + z * c; } S.n.set(0, 1, 0); w.suena('arpon_clava', S.p, false, { maxDist: 150 }); if (E.mio) w.suena('arpon_clava', null, true, { level: 0.4 }); w._chispas(S.p, _w.copy(S.d).negate(), 18, 11, 1.2); w.lastima(E.who, b, (b.def.fly ? 90 : 60) * sk, N, { tipo: 'perfora', punto: S.p, dir: S.d });
  } else if (q === 'pared') {
    w.suena('arpon_clava', S.p, false, { maxDist: 120 }); if (E.mio) w.suena('arpon_clava', null, true, { level: 0.35 });
    if (w.seMira(S.p, 90)) { w._chispas(S.p, S.n, 12, 8); for (let i = 0; i < 6; i++) w.nube(S.p, { vel: _w.copy(S.n).multiplyScalar(1.5 + Math.random() * 2.5).add({ x: r(), y: r() + 0.5, z: r() }), c: [0.55, 0.52, 0.48], s: 0.12, s1: 0.9, vida: 0.8, alfa: 0.35 }); }
    if (E.mio) w.player.addTrauma?.(0.1);
  } else w.suena('arpon_clava', S.p, false, { level: 0.6 });
}
/** Se desengancha y vuelve al arma. `corta`: se cortó tirante, con latigazo. */
function suelta(w, E, espera = 0, corta = false) {
  const S = E.S; if (S.f === 3 || !S.f) return; if (S.q === 'caja' && w.cajas.includes(S.b)) { const t = S.b.t; w._espPiso(S.b); S.b.t = t; } S.f = 3; S.t = -espera; S.p0.copy(S.p); S.dura = lerp(0.55, VUELTA, clamp01(S.p.distanceTo(E.boca) / 26)); S.onda = corta ? 0.55 : 0.2; S.b = S.q = S.sube = null;
  if (corta) { w.suena('arpon_corta', S.p, false, { maxDist: 120 }); if (E.mio) { w.suena('arpon_corta', null, true, { level: 0.7 }); w.player.addTrauma?.(0.22); } if (w.seMira(S.p, 90)) w._chispas(S.p, _w.copy(S.d).negate(), 10, 9); }
}

/** El cabrestante trabajando: según a qué se clavó, trae o lleva. */
function tira(w, E, dt) {
  const S = E.S, s = E.who, b = S.b, q = S.q, M = w.player.movement; S.tira = Math.min(SUBE, S.tira + 46 * dt);
  if (q === 'gente') { if (!b.alive || b.vehicle) return suelta(w, E); w.medio(b, S.p); }
  else if (q === 'dron') { if (!b.alive) return suelta(w, E); S.p.copy(b.c); }
  else if (q === 'carro') { if (!b.alive || b.fuera) return suelta(w, E); const c = Math.cos(b.yaw), n = Math.sin(b.yaw); S.p.set(b.pos.x + S.off.x * c + S.off.z * n, b.pos.y + S.off.y, b.pos.z - S.off.x * n + S.off.z * c); }
  else if (q === 'caja') { if (!w.cajas.includes(b) || b.estado !== 'piso') return suelta(w, E); S.p.set(b.pos.x, b.pos.y + 0.45, b.pos.z); }
  else if (q === 'caido') { if (!b.caido) return suelta(w, E); S.p.set(b.caido.x, b.caido.y + 0.35, b.caido.z); }
  const lejos = S.p.distanceTo(E.ojo); if (!E.gatillo && (E.mio || !E.enMano || q !== 'gente')) return suelta(w, E); if (lejos > CORTE || S.vida - vida(w, s) > 40) return suelta(w, E, 0.1, true);
  // algo sólido en el medio: el cable roza y termina cortado
  _v.copy(S.p).addScaledVector(S.d, -0.4).addScaledVector(S.n, q === 'pared' ? 0.3 : 0); { const col = q === 'carro' ? b.collider : null, era = col?.enabled; if (col) col.enabled = false; const ve = lejos < 1.6 || w.seVen(E.ojo, _v); if (col) col.enabled = era; S.tapa = ve ? 0 : S.tapa + dt; if (S.tapa > (q === 'pared' ? 0.6 : 0.3)) return suelta(w, E, 0.1, true); }
  const ux = s.pos.x - S.p.x, uz = s.pos.z - S.p.z, D = Math.hypot(ux, uz) || 1e-3;

  if (q === 'gente') {
    const V = (b.unico || b.jefe || b.caudillo || b.cls === 'martillo' ? 0.55 : 1) * Math.min(TIRON, S.tira);
    if (b.isPlayer) {
      if (S.t > 1.2 || (s.lastBy === b && s.lastByT > S.desde)) { w.note('¡Te zafaste!', ''); return suelta(w, E, 0.1, true); }
      M.velocity.x = (ux / D) * V * 0.82; M.velocity.z = (uz / D) * V * 0.82; if (M.grounded) { M.velocity.y = 1.6; M.grounded = M.character.grounded = false; }
    } else { S.atas = arrastra(w, b, ux / D, uz / D, Math.min(V * dt, Math.max(0, D - 1.6))) ? 0 : S.atas + dt; if (S.atas > 0.45) return suelta(w, E); b.frenaT = w.time + 0.25; b.aturT = Math.max(b.aturT ?? 0, w.time + 0.4); b.seenT = 0; b.vel.set((ux / D) * 2, 0, (uz / D) * 2); if (E.tic(dt, 3.2, 'tumbo')) { w.empuja(b, 0, 2.2, 0); b.view?.golpe?.(ux / D, uz / D, 1); } }
    if (animateK && w.seMira(S.p, 80)) {
      if (!b.isPlayer && b.view?.mesh && !b.animAcc) { const k = 0.62 * clamp01(S.t * 5) * clamp01((D - 1.6) / 1.5); b.view.mesh.quaternion.premultiply(_q.setFromAxisAngle(_v.set(uz / D, 0, -ux / D), k)); }      // lo lleva del pecho, los pies quedan atrás
      if (E.tic(dt, 30, 'pol')) { _v.set(b.pos.x + r() * 0.35, b.pos.y + 0.1, b.pos.z + r() * 0.35); w.nube(_v, { vel: _w.set((-ux / D) * 1.5 + r(), 1.1 + r() * 0.5, (-uz / D) * 1.5 + r()), c: [0.46, 0.4, 0.31], s: 0.25, s1: 1.5, vida: 0.9, alfa: 0.42 }); if (Math.random() < 0.4) w.polvo(_v, _w, 0.8); }
    }
    if (D < 1.85) { if (b.isPlayer) { M.velocity.x *= 0.15; M.velocity.z *= 0.15; } w.aturde(b, b.isPlayer ? 0.6 : 1.15); w.suena('arpon_llega', b.pos, E.mio && false, { maxDist: 60 }); if (!E.mio) { s.view?.culatazo?.(); s.golT = 1.2; S.rem = b; S.remT = w.time + 0.22; } else { w.patea(E, { golpe: 0.3, rola: 0.03, sacude: 0.08 }); E.S.listoT = w.time + 1.1; } return suelta(w, E); }
    return;
  }
  if (q === 'dron') { _d.copy(E.boca).sub(b.c); const l = _d.length(); if (l < 1.7) { w._chispas(b.c, _w.set(0, 1, 0), 16, 8); w.lastima(s, b, 999, N); return suelta(w, E); } b.vel.copy(_d).multiplyScalar(TIRON / l); if (S.t > 4) suelta(w, E); return; }
  if (q === 'caja') { if (D < 1.4) { S.f = 0; suelta(w, E); if (b.k === 'dron' && s.suDron?.alive) { s.suDron.quita(); s.suDron = null; } w._espAgarra(s, b); return; } const m = Math.min(14, S.tira) * dt, x = b.pos.x + (ux / D) * m, z = b.pos.z + (uz / D) * m; b.pos.x = b.x = x; b.pos.z = b.z = z; b.pos.y = w.world.floor(x, z); if (b.g) { b.g.position.copy(b.pos); b.g.rotation.z = Math.sin(S.t * 23) * 0.05; } if (animateK && E.tic(dt, 24, 'pol') && w.seMira(S.p, 80)) w.nube(b.pos, { vel: _w.set(r(), 0.9, r()), c: [0.46, 0.4, 0.31], s: 0.25, s1: 1.4, vida: 0.8, alfa: 0.4 }); return; }
  if (q === 'caido') { if (D < 1.3) return suelta(w, E); arrastraCaido(w, b, (ux / D) * Math.min(9, S.tira) * dt, (uz / D) * Math.min(9, S.tira) * dt); if (animateK && E.tic(dt, 18, 'pol') && w.seMira(S.p, 80)) w.nube(_v.copy(S.p).setY(S.p.y - 0.2), { vel: _w.set(r(), 0.8, r()), c: [0.46, 0.4, 0.31], s: 0.2, s1: 1.2, vida: 0.8, alfa: 0.38 }); return; }
  if (q === 'carro' && b.def.fly && !b.ground) {           // la aeronave: la frena y la baja
    b.vel.x *= Math.exp(-1.5 * dt); b.vel.z *= Math.exp(-1.5 * dt); b.vel.y = Math.max(-9, b.vel.y - 24 * dt); if (E.tic(dt, 3, 'tira')) { w.lastima(s, b, 16 * (E.mio ? 1 : w.niveles[E.team].dmg), N, { ignora: true, callado: true }); w._chispas(S.p, _w.copy(S.d).negate(), 6, 8); } if (S.t > 5) suelta(w, E, 0.1, true); return;
  }
  if (q === 'carro' && !b.pesado) {                        // el liviano: queda frenado y se viene de a poco
    if (Math.abs(b.speed ?? 0) > 1.5) b.speed *= Math.exp(-3 * dt); const m = 2.8 * dt, x = b.pos.x + (ux / D) * m, z = b.pos.z + (uz / D) * m; if (D > b.def.hz + 3 && !b.def.fija && b._free?.(x, z, b.yaw)) { b.pos.x = x; b.pos.z = z; }
    if (E.tic(dt, 9, 'pol')) w._chispas(S.p, _w.copy(S.d).negate(), 2, 5); if (E.mio && lejos > S.largo + 2) { M.velocity.x -= (ux / D) * 60 * dt; M.velocity.z -= (uz / D) * 60 * dt; } if (S.t > 5) suelta(w, E, 0.1, true); return;
  }
  // pared, techo, piso o tanque: el que viaja sos vos
  if (!E.mio) { if (S.t > 0.12) suelta(w, E); return; }
  const c = M.character, f = M.position, carro = q === 'carro'; if (S.t <= dt * 1.5) M.cancelMantle?.();
  if (carro) _g.set(S.p.x, b.pos.y + 1.2, S.p.z); else _g.copy(S.p).addScaledVector(S.n, 0.45).setY(S.p.y + S.n.y * 0.1 - (S.n.y > 0.6 ? 0 : S.n.y < -0.5 ? 1.85 : 1.05));
  _d.copy(_g).sub(f); const l = _d.length() || 1e-3, hx = -ux / D, hz = -uz / D; S.atas = S.dAnt - l < SUBE * 0.2 * dt ? S.atas + dt : 0; S.dAnt = l;
  if (S.n.y < -0.5 && l < 0.7) { S.cuelga = true; M.velocity.copy(_d).multiplyScalar(6); M.grounded = c.grounded = false; if (S.t > 7) suelta(w, E); return; }      // colgado del techo mientras no suelte
  if (l < (carro ? 2.4 : 0.85) || S.atas > 0.14) {
    const B = carro ? null : borde(w, c, S.n.y < 0.6 && Math.abs(S.n.y) < 0.6 ? -S.n.x : hx, Math.abs(S.n.y) < 0.6 ? -S.n.z : hz) ?? borde(w, c, hx, hz); if (B) { S.f = 4; S.t = 0; S.sube = B; return; }
    if (l < 2.4 || S.atas > 0.4) { M.velocity.set(hx * (carro ? 5 : 2.5), carro ? 8 : S.n.y > 0.6 ? 2.6 : 5.2, hz * (carro ? 5 : 2.5)); M.grounded = c.grounded = false; S.aire = 1; suelta(w, E); return; }
  }
  M.velocity.copy(_d).multiplyScalar(Math.max(7, S.tira) / l); M.velocity.y += 0.35; M.grounded = c.grounded = false; S.aire = 1;
}
/** El saltito que te deja arriba del borde: atrás del alero, arriba y adentro. */
function trepa(w, E, dt) {
  const S = E.S, M = w.player.movement, c = M.character, B = S.sube; let q = B.via[B.i], l = _d.set(q[0] - M.position.x, q[1] - M.position.y, q[2] - M.position.z).length();
  while (l < 0.3 && B.i < 2) { q = B.via[++B.i]; l = _d.set(q[0] - M.position.x, q[1] - M.position.y, q[2] - M.position.z).length(); }
  if (l < 0.3 || S.t > 1.5) { M.velocity.set(0, Math.min(M.velocity.y, 0.5), 0); return suelta(w, E); }
  M.velocity.copy(_d).multiplyScalar(Math.min(9.5, l / Math.max(dt, 0.02)) / l); M.velocity.y += 0.35; M.grounded = c.grounded = false; S.aire = 1;
}
let animateK = false;

function dibuja(w, E, dt) {
  const S = E.S; if (!S.f) { if (S.m) S.m.visible = false; return; } const ve = w.seMira(S.f === 3 ? E.boca : S.p, 150) || w.seMira(E.boca, 150);
  if (!S.m && ve) { S.m = new THREE.Mesh(w._espGeos('HSN')[1]['arma.arpon'], w._espMat('HSN')); S.m.castShadow = true; w.group.add(S.m); } if (S.m) { S.m.visible = ve; S.m.position.copy(S.p); S.m.quaternion.setFromUnitVectors(FRENTE, S.d); } if (!ve) return;
  const L = S.p.distanceTo(E.boca); S.comba = damp(S.comba, S.f === 1 ? L * 0.02 : S.f === 3 ? L * 0.085 : 0.004 * L, S.f === 2 ? 22 : 7, dt); S.onda = damp(S.onda, S.f === 3 ? 0.05 : S.f === 1 ? 0.03 : 0.008, S.f === 2 ? 9 : 4, dt);
  w.cinta(E.id + 'c', E.boca, S.p, { firme: true, ancho: 0.026, color: 0x7e8a8e, comba: S.comba, onda: S.onda });
  // la chapita de luz turquesa de la punta
  _v.copy(S.p).addScaledVector(S.d, 0.2); if (E.tic(dt, 34, 'luz')) w.destello(_v, { s: 0.13, s1: 0.03, vida: 0.09, k: 5, c: TURQUESA, tile: TILE.FLASH_CORE });
  if (S.f === 1 && E.tic(dt, 50, 'est')) w.nube(S.p, { vel: _w.copy(S.d).multiplyScalar(4), c: [0.85, 0.9, 0.92], s: 0.05, s1: 0.35, vida: 0.3, alfa: 0.16, tile: TILE.MIST });
  if (S.f === 3 && S.p.y - w.world.floor(S.p.x, S.p.z) < 0.14 && E.tic(dt, 16, 'roz')) w._chispas(S.p, _w.set(0, 1, 0), 2, 4);
}

export default {
  n: N, d: 'Un cable con gancho: trae gente y cajones, frena vehículos y te sube a los techos.', como: 'Mantené el gatillo para recoger el cable. Al soltar, larga lo que enganchó.', tiros: 16, unidad: 'arpones',
  def: { vel: 0.92, hipPos: [0.165, -0.28, -0.39], hipRot: [0.09, 0.14, -0.05], adsFov: 0.8, spreadHip: 0.5, recoil: { kickBack: 0.05, kickUp: 0.02, roll: 0.03, pitch: 0.012, freq: 9 } },
  mira: { tipo: 'cruz', lejos: LARGO },
  bot: {
    de: 0, a: 30, busca: 40, drones: true, error: 0.02, quiere(w, E, T, d) { const S = E.S; if (S.f === 1 || S.f === 2 || S.rem) return true; if (S.f || E.cd > 0.3 || d < 4 || d > 31 || (T.isVehicle && !esDron(T))) return false; if (w.time > S.vioT || S.vioT > w.time + 1) { S.vioT = w.time + 0.2; S.vio = w.seVen(E.ojo, w.medio(T, _v)); } return S.vio; },      // si no lo tiene limpio, sigue con el fusil
    gatillo(w, E, T, d, dt) { const S = E.S; if (S.f === 1 || S.f === 2) return true; if (S.f || E.cd > 0 || d < 4 || d > 30 || (T.isVehicle && !esDron(T)) || (T.isPlayer && w.time < T.safeUntil)) return false; S.pien = (S.pien ?? 0.25) - dt; if (S.pien > 0) return false; w.medio(T, _v); if (_w.copy(_v).sub(E.ojo).normalize().dot(E.mira) < 0.985 || !w.seVen(E.ojo, _v)) return false; S.pien = 0.1 + w.rnd() * 0.3; return true; },
  },
  sonidos: {
    arpon_sale: { eco: 0.5, capas: [{ ruido: 'white', f: 2700, f1: 420, q: 0.6, n: 1, a: 0.001, d: 0.12 }, { onda: 'sine', f: 165, f1: 44, n: 1, a: 0.001, d: 0.17 }, { golpe: [[1180, 24, 0.5, 0.1], [2350, 30, 0.3, 0.07], [3920, 34, 0.2, 0.05]], n: 6, t: 0.004 }, { ruido: 'pink', f: 1700, f1: 5400, q: 2.2, n: 0.4, a: 0.03, d: 0.42, t: 0.03 }] },
    arpon_clava: { eco: 0.5, capas: [{ golpe: [[610, 20, 0.8, 0.14], [1440, 26, 0.5, 0.1], [2870, 32, 0.3, 0.06]], n: 10 }, { ruido: 'white', f: 3200, f1: 650, n: 0.8, a: 0.001, d: 0.06 }, { onda: 'sine', f: 128, f1: 52, n: 0.8, a: 0.001, d: 0.13 }, { onda: 'triangle', f: 392, f1: 370, n: 0.1, a: 0.01, d: 0.5, t: 0.03 }] },
    arpon_carne: [{ ruido: 'pink', tipo: 'lowpass', f: 1100, f1: 190, n: 1, a: 0.001, d: 0.13 }, { onda: 'sine', f: 140, f1: 60, n: 0.7, a: 0.001, d: 0.1 }, { golpe: [[520, 11, 0.5, 0.06], [1700, 20, 0.25, 0.04]], n: 6 }],
    arpon_corta: [{ onda: 'sawtooth', f: 860, f1: 150, n: 0.34, a: 0.001, d: 0.4, lp: 3200 }, { golpe: [[2140, 42, 0.6, 0.28], [3190, 50, 0.4, 0.2], [4700, 50, 0.25, 0.12]], n: 7 }, { ruido: 'white', tipo: 'highpass', f: 2500, n: 0.5, a: 0.001, d: 0.07 }],
    arpon_tope: [{ golpe: [[880, 22, 0.6, 0.1], [1960, 28, 0.3, 0.06]], n: 7 }],
    arpon_entra: [{ golpe: [[420, 14, 0.8, 0.08], [1250, 20, 0.45, 0.05], [2600, 24, 0.2, 0.03]], n: 12 }, { onda: 'sine', f: 110, f1: 60, n: 0.5, a: 0.001, d: 0.08 }, { golpe: [[760, 18, 0.5, 0.05], [2100, 22, 0.3, 0.03]], t: 0.11, n: 9 }, { ruido: 'pink', f: 3200, f1: 1400, q: 1, n: 0.25, a: 0.01, d: 0.12, t: 0.12 }],
    arpon_llega: [{ onda: 'sine', f: 105, f1: 42, n: 0.9, a: 0.001, d: 0.14 }, { ruido: 'brown', tipo: 'lowpass', f: 800, f1: 200, n: 0.9, a: 0.002, d: 0.2 }],
  },

  agarra(w, E) { const V = () => new THREE.Vector3(); Object.assign(E.S, { f: 0, t: 0, q: null, b: null, p: V(), v: V(), d: V().set(0, 0, -1), n: V(), p0: V(), off: V(), vida: 0, tapa: 0, atas: 0, tira: 0, giro: 0, vg: 0, comba: 0, onda: 0, patada: 0, dura: 1, rem: null, m: null, lento: 0, vio: false, vioT: 0 }); },
  guarda(w, E) { const S = E.S; if (S.f === 2) suelta(w, E); S.m?.removeFromParent(); S.m = null; for (const o of E.piezas.arpon ?? []) o.visible = true; },
  ocupada: (E) => E.S.f !== 0 || !!E.S.rem,

  paso(w, E, dt, animate) {
    const S = E.S, s = E.who; S.t += dt; animateK = animate; E.aviso = null; E.marcas = null; if (E.mio && !E.enMano) E.boca.copy(E.ojo).addScaledVector(E.mira, 0.3).setY(E.ojo.y - 0.5);      // la guardó con el cable afuera: vuelve a la cintura
    if (S.rem && w.time >= S.remT) { const b = S.rem; S.rem = null; if (b.alive && Math.hypot(b.pos.x - s.pos.x, b.pos.z - s.pos.z) < 2.9) { w.suena('arpon_llega', b.pos, b.isPlayer, { maxDist: 60 }); w.sound?.('traba', b.pos, false); w.lastima(s, b, (b.isPlayer ? 48 : 105) * w.niveles[E.team].dmg, N, { punto: E.ojo }); } }
    if (S.f === 0 && E.aprieta && E.tiros > 0 && E.cd <= 0) lanza(w, E); else if (S.f === 1) vuela(w, E, dt); else if (S.f === 2) tira(w, E, dt); else if (S.f === 4) trepa(w, E, dt);
    else if (S.f === 3) {
      const k = clamp01(S.t / S.dura), e = 1 - (1 - k) ** 1.7; S.p.lerpVectors(S.p0, E.boca, e); const y = w.world.floor(S.p.x, S.p.z) + 0.07; S.p.y = Math.max(S.p.y - Math.sin(k * Math.PI) * Math.min(1.4, S.p0.distanceTo(E.boca) * 0.07), Math.min(y, Math.max(S.p0.y, E.boca.y))); _v.copy(S.p).sub(E.boca); if (_v.lengthSq() > 0.05) S.d.lerp(_v.normalize(), 1 - Math.exp(-12 * dt)).normalize();
      if (k >= 1) { S.f = 0; S.t = 0; S.patada = -0.6; E.cd = E.mio ? 0.12 : 0.6 + w.rnd() * 0.9 + S.lento; S.lento = 0; w.suena('arpon_entra', E.boca, E.mio, { level: 0.8, maxDist: 40 }); w.patea(E, { golpe: 0.25, rola: 0.015, sacude: 0.04 }); }
    }
    if (s.esp !== E) return; if (S.f === 2 && E.enMano) { w.seOye(E, 45); if (E.mio && E.tic(dt, 12, 'vib')) w.patea(E, { sube: r() * 0.0012, lado: r() * 0.0012, rola: r() * 0.004, golpe: 0.03 }); }
    if (animate && E.mio && (S.f === 4 || (S.f === 2 && (S.q === 'pared' || S.q === 'carro'))) && S.aire) for (let n = E.tic(dt, 46, 'est'); n > 0; n--) { _v.copy(E.ojo).addScaledVector(E.mira, 3 + Math.random() * 7); _v.x += r() * 3.4; _v.y += r() * 2.4; _v.z += r() * 3.4; w.destello(_v, { vel: _w.copy(w.player.movement.velocity).multiplyScalar(-0.8), s: 0.022, s1: 0.022, k: 0.9, c: [0.8, 0.95, 1], vida: 0.28, tile: TILE.STREAK, estira: 0.09, freno: 0, alfa: 0.5, gira: false }); }      // el viento de la subida
    if (E.mio) {
      // después del viaje el cable frena la caída
      if (S.aire && S.f !== 2 && S.f !== 4) { const M = w.player.movement; if (M.grounded) S.aire = 0; else if (M.velocity.y < -13.5) M.velocity.y = -13.5; }
      if (S.f === 0 && E.enMano && E.tiros > 0) { if (E.tic(dt, 9, 'pis')) { const c = pista(w, E, E.ojo, E.mira, Math.min(LARGO, E.dist + 1.2)); S.ve = c && w.seVen(E.ojo, _v.copy(c.q === 'caja' ? c.b.pos : c.b.caido).setY((c.q === 'caja' ? c.b.pos : c.b.caido).y + 0.6)) ? c.b : null; const p = S.ve && (S.ve.caido ?? S.ve.pos); if (p && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 2.4) S.ve = null; } const b = S.ve; if (b) { E.aviso = b.caido ? 'Traer a ' + b.name : b.k === 'dron' ? 'Traer el dron' : b.suelta ? 'Traer el arma' : 'Traer el cajón'; (S.mk ??= { p: new THREE.Vector3(), k: 1, c: '#6fe6dc' }).p.copy(b.caido ?? b.pos); S.mk.p.y += 0.5; E.marcas = [S.mk]; } }
      else if (S.f === 3 && E.gatillo && S.t > 0.2) E.aviso = 'Rebobinando'; else if (S.f === 2 && S.tapa > 0.08) E.aviso = 'El cable roza';
    }
    S.vg = damp(S.vg, S.f === 1 ? 46 : S.f === 2 ? -Math.max(9, S.tira * 2.1) : S.f === 3 ? -34 : 0, S.f ? 18 : 5, dt); S.giro = (S.giro + S.vg * dt) % 6.2832; S.patada = damp(S.patada, 0, 8, dt);
    const T = S.f === 2 ? 1 : 0, P = E.pose; P.p[2] = damp(P.p[2], S.patada * 0.05 - T * 0.045, 20, dt); P.p[1] = T * Math.sin(E.t * 71) * 0.0022; P.p[0] = T * Math.sin(E.t * 57) * 0.0016; P.r[0] = damp(P.r[0], S.patada * 0.09 - T * 0.02, 18, dt); P.r[2] = damp(P.r[2], S.f === 3 ? Math.sin(E.t * 26) * 0.015 : T * 0.06, 14, dt);
    if (animate) dibuja(w, E, dt);
  },
  vista(w, E, dt, P) {
    const S = E.S, pos = E.mio ? null : E.boca, v = Math.abs(S.vg); for (const o of P.arpon ?? []) o.visible = S.f === 0; for (const o of P.carrete ?? []) o.rotation.x = (o.userData.r0?.x ?? 0) + S.giro;
    if (v > 1.5) w.bucle(E.id, CARRETE, 0.75 * clamp01(v / 24), pos, 0.55 + v / 46, 70); if (S.f === 2) w.bucle(E.id + 't', TENSO, 0.5, pos, 0.8 + S.tira * 0.03, 50); if (E.mio && S.aire && S.f) w.bucle(E.id + 'v', VIENTO, clamp01(w.player.movement.velocity.length() / 17) * 0.8, null, 1.1);
    if (!w.seMira(E.boca, 40)) return; const C = P.carrete?.[0]; if (C && S.f === 2 && E.tic(dt, 22, 'fric')) { C.getWorldPosition(_v); if (!E.mio || E.g) w.destello(_v, { vel: _w.set(r() * 2, 1 + r(), r() * 2), s: 0.025, k: 14, c: [1, 0.7, 0.3], vida: 0.2, cae: 9, estira: 0.03 }); }
  },
};
