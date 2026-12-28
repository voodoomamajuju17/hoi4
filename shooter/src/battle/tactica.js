import * as THREE from 'three';
import { clamp, angDiff } from './noise.js';

/**
 * Oficio de los bots de infantería: buscar cobertura, asomarse, moverse sin trabarse, usar la habilidad de su clase
 * y coordinarse con el escuadrón. bots.js decide a quién mira y cuándo tira; acá se decide desde dónde.
 */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = { x: 0, z: 0 };

/** Mejor lugar cerca del bot que lo tape de (tx, ty, tz). `asoma`: que parado desde ahí se pueda tirar. */
export function buscarCubierta(bot, tx, ty, tz, R, asoma) {
  const w = bot.war, nav = w.world.nav, P = w.phys, { n, half, walk, cub } = nav, F = nav.fields[bot.goal], ci = (bot.pos.x + half) | 0, cj = (bot.pos.z + half) | 0, k0 = nav.cell(bot.pos.x, bot.pos.z);
  if (!F || k0 < 0) return null;
  const f0 = F[k0], d0 = Math.hypot(tx - bot.pos.x, tz - bot.pos.z), L = [];
  for (let j = Math.max(1, cj - R); j <= Math.min(n - 2, cj + R); j++) for (let i = Math.max(1, ci - R); i <= Math.min(n - 2, ci + R); i++) {
    const k = j * n + i; if (!cub[k] || walk[k] || F[k] > 1e8) continue;
    const x = i + 0.5 - half, z = j + 0.5 - half, c = nav.cubre(x, z, tx, tz); if (!c) continue;
    const d = Math.hypot(x - bot.pos.x, z - bot.pos.z); if (d > R) continue;
    const dt = Math.hypot(tx - x, tz - z);
    let s = d + (c === 2 ? 0 : 3) + Math.max(0, d0 - dt - 4) * (asoma ? 0.15 : 0.6) + (dt < 7 ? 9 : 0) + clamp(F[k] - f0, -6, 12) * (asoma ? 0.35 : -0.1);
    if (nav.enZanja?.[k]) s -= 1.5;
    L.push([s, x, z]);
  }
  L.sort((a, b) => a[0] - b[0]);
  let q = 0;
  for (const [, x, z] of L) {
    if (++q > 14) break;
    if (w.soldiers.some((o) => o !== bot && o.alive && (o.cub ? Math.hypot(o.cub.x - x, o.cub.z - z) : Math.hypot(o.pos.x - x, o.pos.z - z)) < 1.3)) { q -= 0.8; continue; }
    if (!nav.clear(bot.pos.x, bot.pos.z, x, z)) { q -= 0.5; continue; }
    const y = w.world.floor(x, z); _a.set(tx, ty + 1.5, tz);
    if (P.lineOfSight(_a, _b.set(x, y + 0.75, z), P.MASK.WORLD)) continue;      // no tapa de verdad
    const ve = P.lineOfSight(_a, _b.set(x, y + 1.55, z), P.MASK.WORLD);
    if (asoma && !ve) { q -= 0.4; continue; }
    return { x, z, ve, t: 0, abajo: true, fase: 0.3 + w.rnd() * 0.5, llego: false };
  }
  return null;
}

/** Cada ~0,2 s: ¿conviene cubrirse, seguir donde está o salir a avanzar? */
export function planear(bot) {
  const w = bot.war, T = bot.target, P = bot.peligro, reciente = P && w.time - P.t < 2.5, enemigo = T && bot.lostT < 1.5;
  if (bot.vehicle || bot.quiere) { bot.cub = null; return; }
  const C = bot.cub, herido = bot.hp < 45, tanque = T?.isVehicle && T.pesado && bot.cls !== 'antitanque';
  if (C) {
    // el enemigo se corrió y ya no tapa, o pasó el peligro
    const x = enemigo ? T.pos.x : P?.x, z = enemigo ? T.pos.z : P?.z;
    if (C.llego && x !== undefined && (enemigo || reciente) && !w.world.nav.cubre(C.x, C.z, x, z)) { bot.cub = null; bot.cubT = w.time + 0.4; }
    else if (C.llego && !enemigo && !herido && w.time - (P?.t ?? -99) > 2.2 && bot.lostT > 2 && !bot.reloadT) { bot.cub = null; bot.cubT = w.time + 1.5; }
    else if (C.llego && C.dura <= 0 && !(herido && w.time - (P?.t ?? -99) < 7)) { bot.cub = null; bot.cubT = w.time + 2.5 + w.rnd() * 3; bot.avanzaT = w.time + 2.2 + w.rnd() * 1.5; }
    return;
  }
  if (!(enemigo || reciente) || w.time < (bot.cubT ?? 0)) return;
  const d = enemigo ? Math.hypot(T.pos.x - bot.pos.x, T.pos.z - bot.pos.z) : Math.hypot(P.x - bot.pos.x, P.z - bot.pos.z);
  if (d < 9 && !herido) return;                       // a quemarropa se pelea
  let k = herido ? 1 : tanque ? 0.95 : bot.supr > 0.45 ? 0.85 : bot.reloadT > 0 ? 0.6 : bot.cls === 'apoyo' || bot.cls === 'tirador' ? 0.55 : 0.3;
  if (w.time < (bot.avanzaT ?? 0) && !herido && !tanque) k *= 0.25;
  bot.cubT = w.time + 1.1 + w.rnd() * 1.2;
  if (w.rnd() > k) return;
  const o = enemigo ? T.pos : P, c = buscarCubierta(bot, o.x, o.y ?? bot.pos.y, o.z, herido || tanque ? 14 : 9, !herido && !tanque);
  if (!c) return;
  const G = w.flagById[bot.goal], defiende = G && G.owner === bot.team && Math.hypot(G.x - bot.pos.x, G.z - bot.pos.z) < 22;
  c.dura = (herido ? 7 : defiende ? 9 : bot.cls === 'apoyo' || bot.cls === 'tirador' ? 7 : 3.5) + w.rnd() * 4;
  bot.cub = c;
}

/** Agazapado y asomándose. Devuelve si está agachado. */
export function enCubierta(bot, dt) {
  const C = bot.cub, w = bot.war; C.dura -= dt; C.fase -= dt;
  const quieto = bot.reloadT > 0 || bot.hp < 40 || !C.ve;
  if (quieto) { C.abajo = true; C.fase = Math.max(C.fase, 0.25); }
  else if (C.fase <= 0) {
    if (C.abajo && bot.supr > 0.75 && w.rnd() < 0.6) C.fase = 0.5;               // le están tirando justo ahí
    else { C.abajo = !C.abajo; C.fase = C.abajo ? 0.6 + w.rnd() * 1.1 + bot.supr : 1.5 + w.rnd() * 1.6; }
  }
  return C.abajo;
}

/**
 * Un paso de caminata: rodea vehículos, resbala por las paredes y, si aun así no avanza, pasa a ir de centro a centro de
 * celda siguiendo el camino, que nunca puede chocar. (mx, mz): rumbo deseado, de largo 0 a 1.
 */
export function caminar(bot, dt, mx, mz, speed, clave) {
  const w = bot.war, nav = w.world.nav, pos = bot.pos;
  let L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; L = 1; }
  if (bot.finoT > 0 && L > 0.3 && clave) {
    bot.finoT -= dt;
    if (nav.ahead(clave, pos.x, pos.z, 1, _p)) { const dx = _p.x - pos.x, dz = _p.z - pos.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; L = 1; speed = Math.min(speed, 4.4); }
  } else {
    // los propios se abren paso por la derecha en vez de empujarse de frente
    for (const s of w.soldiers) {
      if (s === bot || !s.alive || s.vehicle) continue;
      const dx = pos.x - s.pos.x, dz = pos.z - s.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 1.7 && d2 > 1e-4) { const d = Math.sqrt(d2), k = (1.3 - d) * 0.8, f = mx * -dx + mz * -dz > 0 && s.team === bot.team ? 0.7 : 0; mx += (dx / d) * k - (dz / d) * k * f; mz += (dz / d) * k + (dx / d) * k * f; }
    }
  }
  // vehículos: si el rumbo se mete en uno, camina a lo largo hasta la punta más cercana
  // si un vehículo propio tapa un pasillo sin vuelta posible, termina pasando igual
  if (bot.traba >= 3 && clave) bot.pasaT = w.time + 2.2;
  for (const v of w.vehicles) {
    if (!v.alive || (v.def.fly && !(v.alt < 2.2 || v.ground)) || (w.time < (bot.pasaT ?? 0) && Math.abs(v.speed) < 3)) continue;
    const dx = pos.x - v.pos.x, dz = pos.z - v.pos.z, R = v.def.hz + 1.8;
    if (dx * dx + dz * dz > R * R || Math.abs(pos.y - v.pos.y) > 3.2) continue;
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, hx = v.def.hx + 0.5, hz = v.def.hz + 0.5, ox = hx - Math.abs(lx), oz = hz - Math.abs(lz);
    if (ox < -0.55 || oz < -0.55) continue;
    let ax = mx * c - mz * s, az = mx * s + mz * c;                                // rumbo en ejes del vehículo
    const lado = ox < oz;                                                          // contra un flanco o contra una punta
    if (ox > 0 && oz > 0) { const e = Math.min(ox, oz, 0.12 + dt * 5); if (lado) mover(bot, nav, Math.sign(lx || 1) * e * c, -Math.sign(lx || 1) * e * s); else mover(bot, nav, Math.sign(lz || 1) * e * s, Math.sign(lz || 1) * e * c); }
    const n = lado ? ax * Math.sign(lx || 1) : az * Math.sign(lz || 1);
    if (n >= 0 || L < 0.1) continue;
    if (bot.rodea?.v !== v || w.time > bot.rodea.t) bot.rodea = { v, t: w.time + 1.6, s: Math.abs(lado ? az : ax) > 0.25 ? Math.sign(lado ? az : ax) : Math.sign((lado ? lz : lx) || 1) };
    if (lado) { ax = Math.sign(lx || 1) * 0.12; az = bot.rodea.s; } else { az = Math.sign(lz || 1) * 0.12; ax = bot.rodea.s; }
    mx = ax * c + az * s; mz = -ax * s + az * c;
  }
  L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; L = 1; }
  const f = 1 - Math.exp(-(bot.finoT > 0 ? 14 : 8) * dt);
  bot.vel.x += (mx * speed - bot.vel.x) * f; bot.vel.z += (mz * speed - bot.vel.z) * f;
  const x0 = pos.x, z0 = pos.z;
  mover(bot, nav, bot.vel.x * dt, bot.vel.z * dt);
  // ¿avanzó lo que quería?
  bot.quiso = (bot.quiso ?? 0) + L * speed * dt; bot.anduvo = (bot.anduvo ?? 0) + Math.hypot(pos.x - x0, pos.z - z0); bot.medT = (bot.medT ?? 0) + dt;
  if (bot.medT > 0.55) {
    const neto = Math.hypot(pos.x - (bot.medX ?? 1e9), pos.z - (bot.medZ ?? 1e9));
    if (bot.quiso > 1.1 && neto < bot.quiso * 0.3) { bot.finoT = 1.3; bot.lane = 0; if (bot.rodea) bot.rodea = { v: bot.rodea.v, t: w.time + 1.6, s: -bot.rodea.s }; bot.traba = (bot.traba ?? 0) + 1; } else if (neto > 0.8) bot.traba = 0;
    // último recurso, fuera de la vista: encerrado en un hueco sin salida o tapado por algo que no se mueve
    if (bot.traba > 6 && clave && w.ctx.camera.position.distanceToSquared(pos) > 625 && nav.libreCerca(clave, pos.x, pos.z, 4, _p)) { nav.ahead(clave, _p.x, _p.z, 6, _p); if (!nav.blocked(_p.x, _p.z)) { pos.x = _p.x; pos.z = _p.z; } bot.traba = 0; w.rescates = (w.rescates ?? 0) + 1; }
    bot.medT = 0; bot.quiso = bot.anduvo = 0; bot.medX = pos.x; bot.medZ = pos.z;
  }
}

function mover(bot, nav, dx, dz) {
  const p = bot.pos, nx = p.x + dx, nz = p.z + dz;
  if (!nav.blocked(nx, nz) || nav.blocked(p.x, p.z)) { p.x = nx; p.z = nz; }
  else if (!nav.blocked(nx, p.z)) { p.x = nx; bot.vel.z *= 0.6; }
  else if (!nav.blocked(p.x, nz)) { p.z = nz; bot.vel.x *= 0.6; }
}

/** Al volante: rodea lo que hay adelante (parado o roto), se abre a la derecha si viene de frente y cede si van para el mismo lado. */
export function esquivar(bot, dt, v, c) {
  const w = bot.war, nav = w.world.nav, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw); let cede = false;
  for (const o of w.vehicles) {
    if (o === v || (o.def.fly && !o.ground) || (!o.alive && o.dead > 6) || Math.abs(o.pos.y - v.pos.y) > 3) continue;
    const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, f = dx * fx + dz * fz, l = dx * -fz + dz * fx, R = v.def.hz + o.def.hz;
    if (f < 0.5 || f > R + 3 + Math.abs(v.speed) * 0.8 || Math.abs(l) > v.def.hx + Math.max(o.def.hx, o.def.hz * 0.8) + 0.5) continue;
    if (Math.abs(o.speed ?? 0) > 1.5 && Math.cos(angDiff(o.yaw, v.yaw)) > -0.3) { cede = true; continue; }
    // para el lado donde haya más lugar; si da igual, por la derecha
    const lugar = (s) => { for (const k of [4, 7]) if (nav.isSolid(o.pos.x + -fz * s * k, o.pos.z + fx * s * k) || nav.isSolid(v.pos.x + fx * 3 - fz * s * k, v.pos.z + fz * 3 + fx * s * k)) return 0; return 1; };
    if (bot.esqO !== o || w.time > bot.esqT) { bot.esqO = o; bot.esqT = w.time + 3; const d = lugar(1), i = lugar(-1); bot.esqS = d === i ? (Math.abs(l) > 0.8 ? -Math.sign(l) : 1) : d ? 1 : -1; }
    c.steer = clamp(-bot.esqS * (f < R + 1.5 ? 1 : 0.7), -1, 1); c.fwd = f < R + 0.6 ? 0.35 : 0.6;
  }
  bot.cedeT = cede ? (bot.cedeT ?? 0) + dt : Math.max(0, (bot.cedeT ?? 0) - dt * 0.5);
  if (cede && bot.cedeT < 2.5) c.fwd = Math.min(c.fwd, 0.3);
}

/** Un vehículo rápido viene encima: para qué lado saltar, o null. */
export function atropello(bot) {
  for (const v of bot.war.vehicles) {
    if (!v.alive || v.def.fly || v.def.fija || Math.abs(v.speed) < 5) continue;
    const dx = bot.pos.x - v.pos.x, dz = bot.pos.z - v.pos.z, s = Math.sign(v.speed), fx = -Math.sin(v.yaw) * s, fz = -Math.cos(v.yaw) * s, f = dx * fx + dz * fz, l = dx * -fz + dz * fx;
    if (f > 0 && f < 6 + Math.abs(v.speed) * 0.9 && Math.abs(l) < v.def.hx + 1.3) { const k = l >= 0 ? 1 : -1; return { x: -fz * k, z: fx * k }; }
  }
  return null;
}

/** Habilidad de clase y granada de humo. Se llama con el pensamiento, a baja frecuencia. */
export function oficio(bot) {
  const w = bot.war, sq = bot.squad, T = bot.target;
  if (w.time > (bot.habT ?? 0)) {
    bot.habT = w.time + 0.8 + w.rnd() * 0.6; let cd = 0;
    if (bot.cls === 'asalto') { if (bot.hp < 45 && (bot.cub?.llego || bot.lostT > 1)) { bot.hp = Math.min(100, bot.hp + 60); cd = 26; } }
    else if (bot.cls === 'antitanque') {
      const v = w.vehicles.find((q) => q.alive && q.team === bot.team && !q.def.fly && (q.hp < q.def.hp * 0.65 || q.averiado) && Math.abs(q.speed) < 4 && q.pos.distanceTo(bot.pos) < 8);
      if (v) { v.repair(300); bot.score += 50; cd = 22; }
    } else if (bot.cls === 'apoyo') {
      let n = 0; for (const s of w.soldiers) if (s.alive && !s.vehicle && s.team === bot.team && (s.isPlayer ? w.player.health.value : s.hp) < 65 && s.pos.distanceToSquared(bot.pos) < 64) n += s === bot ? 1 : 1.5;
      if (n >= 1.5 && bot.lostT > 0.4) { w._crate(bot); cd = 34; }
    } else if (T && !T.isVehicle && bot.lostT < 0.3) { T.spotted = w.time + 7; cd = 9; }
    if (cd) bot.habT = w.time + cd;
  }
  // humo para cruzar: uno por escuadrón, cuando atacan bajo fuego
  if (T && !T.isVehicle && bot.cls === 'asalto' && bot.supr > 0.25 && w.time > (sq.humoT ?? 0) && !bot.tira) {
    const d = Math.hypot(T.pos.x - bot.pos.x, T.pos.z - bot.pos.z), G = w.flagById[bot.goal];
    if (d > 26 && d < 60 && G?.owner !== bot.team) { sq.humoT = w.time + 45 + w.rnd() * 30; bot.lanza('humo', bot.pos.x + (T.pos.x - bot.pos.x) * 0.55, T.pos.y, bot.pos.z + (T.pos.z - bot.pos.z) * 0.55); }
  }
}

/** Lugar de guardia dentro del punto: entre varios al azar, el que mejor cubre hacia donde puede venir el enemigo. */
export function guardia(bot, G, out) {
  const w = bot.war, nav = w.world.nav, c = bot.squad.contact, E = w.world.map.bases[bot.enemy], x = c && w.time - c.t < 20 ? c.x : E.x, z = c && w.time - c.t < 20 ? c.z : E.z; let bs = -1; const q = { x: G.x, z: G.z };
  for (let i = 0; i < 7; i++) {
    nav.randomNear(bot.goal, G.x, G.z, 10.5, w.rnd, q);
    let s = nav.cubre(q.x, q.z, x, z) + w.rnd() * 0.8; if (!nav.clear(bot.pos.x, bot.pos.z, q.x, q.z)) s -= 2; for (const o of bot.squad.members) if (o !== bot && o.alive && o.wander && Math.hypot(o.wander.x - q.x, o.wander.z - q.z) < 3) s -= 1.2;
    if (s > bs) { bs = s; out.x = q.x; out.z = q.z; }
  }
  bot.mira = Math.atan2(-(x - out.x), -(z - out.z));
}
