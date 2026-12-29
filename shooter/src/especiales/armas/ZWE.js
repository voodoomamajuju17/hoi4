import * as THREE from 'three';
import { TILE, clamp01, damp, lerp } from '../ayuda.js';

/**
 * CAÑÓN DEL DESOLADOR — el rayo no se ve y la chapa no lo para. No lastima de golpe: junta dosis en todos los que estén en la línea, detrás de una pared fina o adentro
 * de un tanque. A media dosis tosen y no aciertan; a dosis entera caen. El vehículo queda sano y vacío: es del que llegue primero.
 * Si no se suelta el gatillo la dosis es para el que tira, y donde el haz descansa en el piso queda una mancha que no distingue bandos.
 */
const N = 'Cañón del Desolador', LEJOS = 45, GASTO = 4, GRADOS = 2.2, GENTE = 0.56, YO = 0.4, CARRO = 0.33, SALE = 0.12, SEGUIDO = 4, MANCHA = { r: 2.6, dura: 11, dano: 9, tarda: 0.8 }, PARED = 0.85, VACIO = 32;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), CIELO = new THREE.Vector3(0, 1, 0), r = () => (Math.random() - 0.5) * 2;
const VERDE = [0.42, 1, 0.36], PALIDO = [0.75, 1, 0.6];
/* el reactor: un zumbido de panza que se siente más de lo que se oye; la mancha burbujea */
const REACTOR = { osc: [{ t: 'sine', f: 47, g: 0.34 }, { t: 'triangle', f: 94.6, g: 0.12 }, { t: 'sine', f: 1210, g: 0.012 }], lp: 1500, ruido: { tipo: 'bandpass', f: 260, q: 3, g: 0.12 }, am: { f: 6.5, k: 0.3 } };
const HIERVE = { ruido: [{ tipo: 'bandpass', f: 520, q: 5, g: 0.3 }, { tipo: 'highpass', f: 4200, q: 0.6, g: 0.05 }], osc: [{ t: 'sine', f: 71, g: 0.06 }], lp: 1600, am: { f: 7, k: 0.8, t: 'square' } };

/* ------------------------------------------------------------ lo que queda en el campo */
/** Dosis de cada uno, manchas en el piso y vehículos que quedaron sin dueño. */
const campo = (w) => { if (w._desola?.esp !== w.esp) { for (const m of w._desola?.manchas ?? []) borra(w, m); w._desola = { esp: w.esp, dosis: new Map(), manchas: [], sueltos: [] }; } return w._desola; };
const borra = (w, m) => { if (!m.m) return; m.m.removeFromParent(); m.m.geometry.dispose(); m.m.material.dispose(); m.m = null; };

/** Le suma dosis a uno. A 1, cae; al jugador le pega fuerte y le deja la mitad, para que pueda salir. Devuelve true si cayó. */
function irradia(w, E, t, k, dentro = false) {
  const D = campo(w).dosis; let q = D.get(t); if (!q) D.set(t, (q = { k: 0, ult: 0, tos: 0.3, av: 0 })); if (t.isPlayer && w.time < t.safeUntil) return false;
  q.k += k; q.ult = w.time; if (q.k < 1) return false; q.k = 0.5;
  if (t.isPlayer) { w.hurt(t, 60, E.who, N, false, E.boca); w.player.addTrauma?.(0.7); w.suena('desolador_golpe', null, true, { level: 0.8 }); return !t.alive; }
  w.lastima(E.who, t, 150, N, { ignora: true, punto: E.boca }); if (!t.alive) { D.delete(t); if (!t.vehicle && !dentro) apagon(w, w.medio(t, _p), 1); } return !t.alive;
}
/** Se quedó sin nadie adentro: por un rato es del que llegue primero. Si estaba volando se viene abajo, y la caída es del que la vació. */
function vaciado(w, E, v) {
  if (v.kind === 'bestia' || v.def.fija) return; const F = campo(w).sueltos, i = F.findIndex((x) => x.v === v); if (w.seMira(v.pos, 120)) ventea(w, v); w.suena('desolador_vacio', v.pos, false, { level: 0.9, maxDist: 110 });
  if (E.team === v.bando) { if (i >= 0) devuelve(F, i); }
  else { const q = i >= 0 ? F[i] : (F.push({ v, mira: 0 }), F[F.length - 1]); q.team = E.team; q.desde = w.time; q.de = E.who; q.hasta = w.time + VACIO; q.manda = w.time + (E.mio ? 7 : 0.6); q.aire = v.def.fly && !v.ground; v.reserved = true; v.idle = 0; if (!q.aire) v.team = E.team; }
  if (E.mio) { E.who.score += 120; w.note(v.def.fly ? 'Quedó sin piloto' : 'Vehículo vacío: subite', '+120', v.name); }
}
/** Vuelve a ser de los suyos. `reserved`: mientras está en disputa nadie reaparece adentro. */
function devuelve(L, i) { const v = L[i].v; v.team = v.bando; v.reserved = false; L.splice(i, 1); }
function sueltos(w, dt, animate) {
  const L = campo(w).sueltos;
  for (let i = L.length - 1; i >= 0; i--) {
    const q = L[i], v = q.v, d = v.alive ? v.driver ?? v.ocupantes()[0] : null; if (!v.alive || d?.team === v.bando || (!d && w.time > q.hasta)) { devuelve(L, i); continue; }
    if (d) {       // lo maneja el otro bando: las órdenes de los que lo perdieron ya no valen
      if (d.team !== q.sube && d.team !== w.me.team && v.bando === w.me.team) w.note('Se llevaron un vehículo tuyo', '', v.name); q.sube = q.team = v.team = d.team; q.hasta = w.time + VACIO; q.aire = false; v.meta = null; v.espera = 0; v.empuja = false; if (d.team !== w.me.team) v.mando = null;
      for (const s of w.soldiers) if (s.subeA === v && s.team !== d.team) s.subeA = null; continue;
    }
    q.sube = null; v.mando = v.meta = null; if (q.aire) { if (!v.ground) { v.lastBy = q.de; v.lastHit = w.time; continue; } q.aire = false; }
    if (animate) respira(w, q, dt);
    // vacío y en el piso: de los que lo perdieron solo si uno de ellos está pegado y nadie llegó antes
    if ((q.mira -= 1) <= 0) { q.mira = 6; let a = 9, b = 9; for (const s of w.soldiers) { if (!s.alive || s.vehicle || s.caido) continue; const c = s.pos.distanceTo(v.pos); if (s.team === v.bando) a = Math.min(a, c); else b = Math.min(b, c); } v.team = a < b ? v.bando : q.team; }
    // si nadie se sube, va uno de los nuestros que ande cerca sin nada mejor
    if (w.time > q.manda && !v.fuera && !(v.cae > 0) && Math.abs(v.speed) < 1.5) {
      q.manda = w.time + 5; let b = null, bd = 42; for (const s of w.soldiers) { if (!s.isBot || !s.alive || s.team !== q.team || s.vehicle || s.unico || s.jefe || s.caudillo || s.tarea || s.subeA || s.esp || s.caido || (s.squad.mia && !['libre', 'punto'].includes(s.squad.orden?.tipo))) continue; const c = s.pos.distanceTo(v.pos); if (c < bd) { bd = c; b = s; } } if (b) { b.subeA = v; b.subeFin = w.time + 14; }
    }
  }
}
/** Los que el jugador puede ir a buscar. */
const libres = (w, E) => { const L = w._desola?.sueltos; if (!L?.length) return null; const M = []; for (const q of L) if (q.team === E.team && !q.aire && !q.v.driver && q.v.alive) M.push({ t: q.v, k: clamp01((q.hasta - w.time) / VACIO), n: 'vacío', c: '#8fe3ff', chica: true }); return M.length ? M : null; };
/** Lo que se ve cuando la dosis llega a uno: un fogonazo azul que se va al verde, un aro y motas que suben. */
function apagon(w, p, k) {
  if (!w.seMira(p, 100)) return; w.luz(p, [0.3, 0.75, 1], 55 * k, 0.35, 11, 2); w.destello(p, { s: 0.5 * k, s1: 1.5 * k, vida: 0.22, k: 7, c: [0.45, 0.75, 1], c1: VERDE, tile: TILE.FLASH_CORE }); w.destello(p, { s: 0.3 * k, s1: 2.6 * k, vida: 0.5, k: 5, c: [0.5, 0.8, 1], c1: VERDE, tile: TILE.RING });
  for (let i = 0; i < 18 * k; i++) w.destello(_v.set(p.x + r() * 0.4 * k, p.y + r() * 0.7, p.z + r() * 0.4 * k), { vel: _w.set(r() * 1.4, 0.5 + Math.random() * 1.8, r() * 1.4), s: 0.055, s1: 0.012, vida: 0.7 + Math.random() * 0.9, k: 15, c: i % 3 ? PALIDO : [0.6, 0.6, 1], c1: VERDE, freno: 1.6, turb: 0.7 });
}
/** El vehículo que se quedó sin nadie: sale vapor verdoso por las tapas y las rendijas. */
function ventea(w, v) {
  const D = v.def, y = v.pos.y + D.hy * (D.fly ? 0.7 : 2.05); apagon(w, _o.set(v.pos.x, y + 0.3, v.pos.z), 1.9);
  for (let i = 0; i < 18; i++) { const a = i * 0.349, l = i % 3 ? 1.15 : 0.3; _v.set(v.pos.x + Math.cos(a) * D.hx * l, y - (i % 3 ? D.hy * 0.8 : 0), v.pos.z + Math.sin(a) * D.hx * l); w.nube(_v, { vel: _w.set(Math.cos(a) * 2.2 * l, 1.8 + Math.random() * 1.6, Math.sin(a) * 2.2 * l), c: [1.5, 2, 1.15], s: 0.7, s1: 3, vida: 2.4, alfa: 0.85, cae: -0.5, suave: 0.12 }); }
}
/** Mientras espera dueño: un hilo de vapor por la tapa, que se afina, y motas. */
function respira(w, q, dt) {
  const v = q.v; if (!w.seMira(v.pos, 90)) return; const D = v.def, k = Math.exp(-(w.time - q.desde) / 5), y = v.pos.y + D.hy * (D.fly ? 0.7 : 2.05);
  if (Math.random() < dt * (2 + 14 * k)) w.nube(_v.set(v.pos.x + r() * 0.35, y + 0.1, v.pos.z + r() * 0.35), { vel: _w.set(r() * 0.3, 1 + 1.4 * k, r() * 0.3), c: [1.4, 1.9, 1.1], s: 0.35, s1: 1.5 + k, vida: 2, alfa: 0.45 + 0.35 * k, cae: -0.4, suave: 0.12 });
  if (Math.random() < dt * 9) { const a = Math.random() * 6.283; w.destello(_v.set(v.pos.x + Math.cos(a) * D.hx * 1.05, v.pos.y + D.hy * (0.4 + 1.5 * Math.random()), v.pos.z + Math.sin(a) * D.hx * 1.05), { vel: _w.set(r() * 0.15, 0.6, r() * 0.15), s: 0.05, s1: 0.015, vida: 1.2, k: 11, c: PALIDO, c1: VERDE, turb: 0.5 }); }
}

/* ------------------------------------------------------------------------- el haz */
/** ¿Llega desde el ojo hasta ahí? Pasa los cuerpos y una pared de menos de un metro; la pared se come una parte. Devuelve 0, 0.7 o 1. */
function pasa(w, a, b) {
  const P = w.phys, W = P.MASK.WORLD; _d.copy(b).sub(a); const D = _d.length(); if (D < 0.3) return 1; _d.multiplyScalar(1 / D); let h = P.raycast(a, _d, D, W); if (!h.hit) return 1; const x = h.distance;
  h = P.raycast(b, _d.negate(), D, W); return h.hit && D - x - h.distance < PARED ? 0.7 : 0;
}
/** Hasta dónde sigue el haz: atraviesa hasta dos paredes finas y termina en el piso o en algo macizo. */
function recorre(w, E) {
  const S = E.S, P = w.phys, W = P.MASK.WORLD; let va = 0; S.piso = false; S.pega = false; _o.copy(E.ojo);
  for (let i = 0; i < 3; i++) {
    const h = P.raycast(_o, E.mira, LEJOS - va, W); if (!h.hit) { va = LEJOS; break; } va += h.distance; S.n.copy(h.normal); if (h.normal.y > 0.55) { S.piso = S.pega = true; break; }
    _p.copy(E.ojo).addScaledVector(E.mira, va + PARED); const q = i < 2 ? P.raycast(_p, _v.copy(E.mira).negate(), PARED, W) : null; if (!q?.hit || q.distance < 0.02) { S.pega = true; break; } va += PARED - q.distance + 0.04; if (va >= LEJOS) { va = LEJOS; break; } _o.copy(E.ojo).addScaledVector(E.mira, va);
  }
  S.p.copy(E.ojo).addScaledVector(E.mira, va); S.d = va;
}

/* ------------------------------------------------------------------------ manchas */
function ensucia(w, E, p) {
  const L = campo(w).manchas, y = L.find((m) => Math.hypot(m.x - p.x, m.z - p.z) < 1.7); if (y) { y.t = Math.min(y.t, 0.8); y.owner = E.who; return; }
  const mias = L.filter((m) => m.owner === E.who); if (mias.length >= 4) mias[0].t = Math.max(mias[0].t, MANCHA.dura - 0.6); L.push({ x: p.x, y: w.world.floor(p.x, p.z), z: p.z, t: 0, q: 0, owner: E.who, team: E.team, vio: new Set() }); w.suena('desolador_mancha', p, false, { level: 0.7, maxDist: 60 });
}
/** Charco que brilla: sigue el piso y tiene el borde comido. */
function malla(w, m) {
  const P = [], C = [], I = [], n = 34, an = 4, f = Math.random() * 9; const pon = (x, z, k) => { P.push(x, Math.max(w.world.floor(m.x + x, m.z + z) - m.y, -0.6) + 0.045, z); const g = k * (0.75 + 0.5 * Math.random()); C.push(0.3 * g, 0.85 * g, 0.26 * g); };
  pon(0, 0, 0.5); for (let j = 1; j <= an; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, R = MANCHA.r * (0.86 + 0.09 * Math.sin(a * 3 + f) + 0.07 * Math.sin(a * 7 - f * 2)) * (j / an); pon(Math.cos(a) * R, Math.sin(a) * R, j === an ? 0 : j === an - 1 ? 1.35 : 0.42); }
  for (let i = 0; i < n; i++) { const b = (i + 1) % n; I.push(0, 1 + b, 1 + i); for (let j = 0; j < an - 1; j++) { const a0 = 1 + j * n + i, a1 = 1 + j * n + b; I.push(a0, a1, a0 + n, a1, a1 + n, a0 + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const o = (m.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); o.position.set(m.x, m.y, m.z); o.userData.owNoShadow = o.userData.owNoPrepass = true; o.renderOrder = 4; w.group.add(o);
}
function manchas(w, dt, animate) {
  const L = campo(w).manchas; let cerca = null, cd = 26 * 26; const cam = animate ? w.ctx.camera.position : null;
  for (let i = L.length - 1; i >= 0; i--) {
    const m = L[i]; m.t += dt; if (m.t > MANCHA.dura) { borra(w, m); L.splice(i, 1); continue; } const f = clamp01(m.t / 0.7) * clamp01((MANCHA.dura - m.t) / 1.6);
    if ((m.q += dt) > 0.5) { m.q -= 0.5; for (const s of w.soldiers) { if (!s.alive || (s.vehicle && !s.vehicle.def.fija) || Math.abs(s.pos.y - m.y) > 1.8 || Math.hypot(s.pos.x - m.x, s.pos.z - m.z) > MANCHA.r) continue; w.hurt(s, MANCHA.dano * 0.5, s.team === m.team ? null : m.owner, N, false, _v.set(m.x, m.y, m.z)); if (s.isBot && s.alive && !s.vehicle && !m.vio.has(s)) { m.vio.add(s); const l = Math.hypot(s.pos.x - m.x, s.pos.z - m.z) || 1; s.salto = { x: (s.pos.x - m.x) / l, z: (s.pos.z - m.z) / l }; s.saltoT = 0.5; s.cub = null; } if (s.isPlayer) { if (!(w.time < m.av)) { m.av = w.time + 6; w.note('Piso contaminado', 'Salí', ''); } if (animate) for (let j = 0; j < 3; j++) w.suena('desolador_tic', null, true, { level: 0.4 }); } } }
    if (!animate) continue; _v.set(m.x, m.y + 0.1, m.z); const d = _v.distanceToSquared(cam); if (d > 95 * 95) { if (m.m) m.m.visible = false; continue; } if (d < cd) { cd = d; cerca = m; } if (!m.m) malla(w, m); m.m.visible = true; m.m.material.color.setScalar(f * (0.3 + 0.07 * Math.sin(w.time * 2.3 + m.x) + 0.03 * Math.sin(w.time * 11)));
    if (d > 55 * 55) continue; if ((m.l = (m.l ?? 0) - dt) < 0) { m.l = 0.22; w.luz(_v.setY(m.y + 0.7), VERDE, 5 * f, 0.34, 6, 0); }
    const lug = (h) => { const a = Math.random() * 6.283, R = MANCHA.r * 0.85 * Math.sqrt(Math.random()); return _p.set(m.x + Math.cos(a) * R, m.y + h, m.z + Math.sin(a) * R); };
    if (Math.random() < dt * 7 * f) w.nube(lug(0.15), { vel: _w.set(r() * 0.15, 0.35 + Math.random() * 0.4, r() * 0.15), c: [0.36, 0.5, 0.3], s: 0.35, s1: 1.5, vida: 2.1, alfa: 0.13, cae: -0.25 });
    if (Math.random() < dt * 9 * f) w.destello(lug(0.06), { vel: _w.set(r() * 0.1, 0.5 + Math.random() * 0.7, r() * 0.1), s: 0.026, s1: 0.012, vida: 1.1, k: 6, c: PALIDO, c1: VERDE, freno: 0.6, turb: 0.4 });
  }
  if (cerca) w.bucle('desmancha', HIERVE, 0.32 * clamp01((MANCHA.dura - cerca.t) / 1.5), _v.set(cerca.x, cerca.y, cerca.z), 1, 26);
}
/** La dosis baja sola; el que tiene mucha tose, arrastra los pies y no acierta. */
function dosis(w, dt, animate) {
  const D = campo(w).dosis;
  for (const [t, q] of D) {
    if (!t.alive) { D.delete(t); continue; } if (w.time - q.ult > 0.3 && (q.k -= dt * SALE) <= 0) { D.delete(t); continue; } const pie = !t.vehicle || t.vehicle.def.fija;
    if (q.k > 0.5) { t.clavT = Math.max(t.clavT ?? 0, w.time + 0.25); t.clavK = 0.55; t.rotaT = Math.max(t.rotaT ?? 0, w.time + 0.25); t.rotaK = 2.6; if ((q.tos -= dt) < 0) { q.tos = 1.1 + Math.random() * 1.3; if (animate) { w.suena('desolador_tos', t.pos, t.isPlayer, { level: t.isPlayer ? 0.55 : 0.8, maxDist: 38 }); if (t.isPlayer) w.player.addTrauma?.(0.28); else if (pie) t.view?.golpe?.(r(), r(), 0.7); } } }
    if (t.isPlayer) { const sube = w.time - q.ult < 0.3; if (animate && Math.random() < dt * (sube ? 5 + 34 * q.k * q.k + 10 * q.k : 14 * q.k)) w.suena('desolador_tic', null, true, { level: 0.35 + 0.25 * q.k }); if (sube && q.k > 0.14 && q.av < 1) { q.av = 1; w.note('Te están irradiando', 'Salí de la línea', ''); } if (sube && q.k > 0.7 && q.av < 2) { q.av = 2; w.note('Dosis alta', 'Cubrite ya', ''); } }
    else if (animate && pie && q.k > 0.25 && Math.random() < dt * 9 * q.k && w.seMira(t.pos, 45)) w.destello(_v.set(t.pos.x + r() * 0.3, t.pos.y + 0.5 + Math.random() * 1.2, t.pos.z + r() * 0.3), { vel: _w.set(r() * 0.2, 0.5, r() * 0.2), s: 0.03, s1: 0.01, vida: 0.9, k: 7, c: PALIDO, c1: VERDE, turb: 0.5 });
  }
}

/* --------------------------------------------------------------------- lo que brilla en el arma */
let _tubo = null;
/** Funda del cono de cerámica: se enciende desde la boca hacia atrás. */
const tubo = () => { if (_tubo) return _tubo; const g = (_tubo = new THREE.CylinderGeometry(0.0865, 0.0625, 0.21, 40, 6, true)), P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const k = Math.pow((P.getY(i) + 0.105) / 0.21, 1.6); C.push(k, k * 0.13, k * 0.035); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.rotateX(-Math.PI / 2); return g; };
const suelto = (o) => { o.userData.owNoShadow = o.userData.owNoPrepass = true; o.frustumCulled = false; o.castShadow = false; o.renderOrder = 5; return o; };

/** El bot que lo lleva busca tanques: es la única manera de que se queden con uno. */
function elige(w, E) {
  const s = E.who, B = E.A.bot; let b = null, bd = 1e9; if (s.vehicle || E.tiros < 3) return null;
  for (const v of w.vehicles) { if (!v.alive || v.team === s.team || !v.viva || v.fuera || v.def.fija || v.sola || (v.def.fly && v.alt > 14)) continue; const d = v.pos.distanceTo(s.pos); if (d < B.de + 1 || d > 44) continue; const k = d * (v.pesado ? 0.5 : 0.8) * (v === s.target ? 0.6 : 1); if (k < bd) { bd = k; b = v; } }
  if (!b || (s.target && !s.target.isVehicle && s.target.alive && s.lostT < 0.3 && s.pos.distanceTo(s.target.pos) < 11)) return null; return s._sees(s.eye(_o), b, null) ? b : null;
}

export default {
  n: N, d: 'El rayo no se ve y la chapa no lo para: voltea a la dotación y deja el tanque entero, listo para robar.', como: 'Sostené el haz sobre gente o vehículos hasta llenarles la dosis. Si te pasás de cuatro segundos, te irradiás vos.', tiros: 100, unidad: 'de plomo',
  def: { vel: 0.82, hipPos: [0.185, -0.36, -0.54], hipRot: [0.09, 0.17, -0.02], adsFov: 0.78, adsTime: 0.36, spreadHip: 0.3, spreadAds: 0.1, spreadMax: 1, recoil: { kickBack: 0.002, kickUp: 0.0006, roll: 0.002, pitch: 0.0004 } },
  mira: { tipo: 'haz', calor: true, lejos: LEJOS },
  bot: { de: 4, a: 42, veh: 1, drones: true, aire: true, error: 0.011, sosten: [2, 3.5], pausa: [0.8, 1.6], quiere: (w, E, T) => !(T.isVehicle && !T.dron && !T.viva) },
  sonidos: {
    desolador_tic: [{ ruido: 'white', f: 3600, q: 0.8, n: 1, a: 0.0003, d: 0.005 }, { golpe: [[2350, 7, 0.6, 0.009], [4100, 9, 0.3, 0.006]], n: 4 }],
    desolador_abre: [{ golpe: [[210, 12, 0.7, 0.1], [640, 16, 0.4, 0.06]], n: 10 }, { onda: 'sine', f: 34, f1: 47, n: 0.8, a: 0.05, d: 0.4 }, { ruido: 'pink', f: 500, f1: 180, q: 1, n: 0.4, a: 0.01, d: 0.25 }],
    desolador_cierra: [{ onda: 'sine', f: 52, f1: 28, n: 0.8, a: 0.005, d: 0.45 }, { golpe: [[170, 12, 0.6, 0.12]], n: 9, t: 0.05 }, { ruido: 'white', f: 3200, f1: 900, q: 0.8, n: 0.3, a: 0.03, d: 0.5, t: 0.05 }],
    desolador_tos: [{ ruido: 'pink', f: 950, f1: 520, q: 1.3, n: 1.2, a: 0.006, d: 0.12 }, { onda: 'sawtooth', f: 150, f1: 92, n: 0.35, a: 0.004, d: 0.12, lp: 800 }, { ruido: 'pink', f: 820, f1: 430, q: 1.3, n: 1, a: 0.006, d: 0.15, t: 0.23 }, { onda: 'sawtooth', f: 134, f1: 80, n: 0.3, a: 0.004, d: 0.14, t: 0.23, lp: 700 }],
    desolador_golpe: { eco: 0.5, capas: [{ onda: 'sine', f: 88, f1: 30, n: 1.2, a: 0.003, d: 0.6 }, { ruido: 'white', f: 5200, f1: 1200, q: 0.7, n: 0.5, a: 0.002, d: 0.3 }, { onda: 'sine', f: 3100, f1: 2900, n: 0.12, a: 0.03, d: 0.9 }] },
    desolador_vacio: { eco: 0.6, capas: [{ onda: 'sine', f: 70, f1: 32, n: 1, a: 0.01, d: 0.9 }, { golpe: [[260, 11, 0.7, 0.2], [690, 15, 0.4, 0.12]], n: 12, t: 0.1 }, { onda: 'sawtooth', f: 120, f1: 30, n: 0.35, a: 0.02, d: 1, lp: 500 }] },
    desolador_mancha: [{ ruido: 'pink', f: 700, f1: 260, q: 2, n: 0.7, a: 0.02, d: 0.4 }, { onda: 'sine', f: 190, f1: 90, n: 0.3, a: 0.02, d: 0.3 }],
    desolador_corta: { eco: 0.4, capas: [{ onda: 'square', f: 330, f1: 325, n: 0.22, a: 0.002, d: 0.14, lp: 2200 }, { onda: 'square', f: 330, f1: 325, n: 0.22, a: 0.002, d: 0.14, t: 0.2, lp: 2200 }, { golpe: [[150, 9, 0.9, 0.2], [420, 12, 0.4, 0.1]], n: 12 }, { ruido: 'white', f: 4200, f1: 1400, q: 0.7, n: 0.6, a: 0.02, d: 0.8, t: 0.05 }] },
  },

  agarra(w, E) {
    const S = E.S; S.p = new THREE.Vector3(); S.n = new THREE.Vector3(0, 1, 0); S.ancla = new THREE.Vector3(); S.k = 0; S.dosis = 0; S.ag = 0; S.agV = 0; S.seg = 0; S.rojo = 0; S.V = []; S.d = LEJOS;
    if (!E.mio && E.who._think) { const s = E.who, P = Object.getPrototypeOf(s)._think; s._think = function () { const t0 = this.target, s0 = this.seenT; P.call(this); const q = this.esp === E ? elige(w, E) : null; if (q && q !== this.target) { this.target = q; this.seenT = q === t0 ? s0 : 0; this.lostT = 0; this.visible = true; } }; }
    const c = E.piezas.cuerpo?.[0]; if (!c || w._silent) return;      // suma luz sin tocar el alfa: el arma en la mano se compone aparte
    S.cono = suelto(new THREE.Mesh(tubo(), new THREE.MeshBasicMaterial({ color: 0, vertexColors: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))); S.cono.position.set(0, 0.1, -0.62); c.add(S.cono);
  },
  guarda(w, E) { const S = E.S, s = E.who; if (Object.hasOwn(s, '_think')) delete s._think; if (S.cono) { S.cono.removeFromParent(); S.cono.material.dispose(); S.cono = null; } },

  paso(w, E, dt, animate) {
    const S = E.S; if (!S.p) return; const on = E.gatillo && E.tiros > 0 && E.cd <= 0; S.on = on; S.k = damp(S.k, on ? 1 : 0, 9, dt); if (E.mio) { E.aviso = null; E.marcas = null; }
    if (on && !S.era) w.suena('desolador_abre', E.boca, E.mio, { level: 0.7, maxDist: 50 }); if (!on && S.era) w.suena('desolador_cierra', E.boca, E.mio, { level: 0.6, maxDist: 40 }); S.era = on;
    if (!on) { S.seg = Math.max(0, S.seg - dt * 2.5); E.calor = Math.max(0, E.calor - dt * 0.2); S.V.length = 0; if (E.mio) E.marcas = libres(w, E); S.quieto = 0; S.max = 0; if (E.mio && E.cd > 0 && S.quemo) E.aviso = 'Se cerró sola: esperá'; return; }
    E.gasta(dt * GASTO); w.seOye(E, 26); recorre(w, E); const sk = E.mio ? 1 : w.niveles[E.team].dmg;
    // muy seguido, la dosis es para el que tira
    if ((S.seg += dt) > SEGUIDO) { E.calor += dt * 0.24; if (E.calor >= 1) { E.calor = 0.6; S.seg = 0; E.cd = 2; S.quemo = true; w.suena('desolador_corta', E.boca, E.mio, { level: 0.9 }); w.hurt(E.who, 35, null, N); if (E.mio) w.player.addTrauma?.(0.6); return; } if (E.mio) E.aviso = 'Te estás irradiando: soltá'; }
    for (let n = E.tic(dt, 10); n > 0; n--) {
      S.V.length = 0; let mx = 0;
      for (const { t } of w.enCono(E.ojo, E.mira, LEJOS, GRADOS, E.team, { ve: false })) {
        w.medio(t, _w); const f = pasa(w, E.ojo, _w); if (!f) continue; const h = 0.1 * f;
        if (t.isVehicle && t.dron) { w.lastima(E.who, t, 40 * h * sk, N, { ignora: true, callado: E.t - (S.av ?? -9) < 0.3 }); S.av = E.t; S.V.push({ t, k: 1 - t.hp / t.max }); continue; }
        if (t.isVehicle) {
          const G = t.ocupantes(), habia = G.length; if (t.def.fija) continue; if (!habia) { if (t.sola) w.lastima(E.who, t, 45 * h * sk, N, { ignora: true, callado: true }); continue; }
          let k = 0; for (const s of [...G]) { irradia(w, E, s, (t.kind === 'bestia' ? 0.1 : s.isPlayer ? CARRO * 0.8 : CARRO) * h * sk, true); k = Math.max(k, campo(w).dosis.get(s)?.k ?? 0); } if (E.mio && E.t - (S.av ?? -9) > 0.35) { S.av = E.t; w.ctx.events.emit('war:hit', { vehicle: true }); }
          if (!t.ocupantes().length) vaciado(w, E, t); else S.V.push({ t, k, carro: true }); mx = Math.max(mx, k); continue;
        }
        irradia(w, E, t, (t.isPlayer ? YO : GENTE) * h * sk); const k = campo(w).dosis.get(t)?.k ?? 1; mx = Math.max(mx, k); if (t.alive) S.V.push({ t, k }); if (E.mio && E.t - (S.av ?? -9) > 0.35) { S.av = E.t; w.ctx.events.emit('war:hit', {}); }
      }
      S.max = mx;
    }
    if (E.mio) E.marcas = S.V.filter((x) => x.t.alive).slice(0, 8).map((x) => ({ t: x.t, k: x.k, n: x.carro ? 'dotación' : undefined, c: x.k > 0.75 ? '#ff7a5c' : x.k > 0.45 ? '#ffd75e' : '#a8f08a', chica: !x.carro && S.V.length > 3 })).concat(libres(w, E) ?? []);
    // donde descansa, ensucia
    if (S.piso) { if (S.p.distanceTo(S.ancla) > 1.3) { S.ancla.copy(S.p); S.quieto = 0; } else if ((S.quieto = (S.quieto ?? 0) + dt) > MANCHA.tarda) { S.quieto = -0.8; ensucia(w, E, S.ancla); } } else S.quieto = 0;
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.p) return; const k = S.k, T = w.time, G = E.pose, pos = E.mio ? null : E.boca; S.rojo = damp(S.rojo, S.on ? 0.55 + 0.45 * clamp01(S.seg / 6) : 0, S.on ? 1.3 : 0.55, dt); S.dosis = damp(S.dosis, S.on ? Math.max(S.max ?? 0, 0.06, E.calor * 0.8) : E.calor * 0.6, 6, dt);
    // la aguja: con resorte, y tiembla con cada golpe del Geiger
    const q = S.dosis, meta = q + 0.02 * Math.sin(T * 1.7) + (S.on ? r() * 0.05 * (0.3 + q) : 0); S.agV += ((meta - S.ag) * 160 - S.agV * 14) * Math.min(dt, 0.033); S.ag += S.agV * Math.min(dt, 0.033); for (const a of P.aguja ?? []) a.rotation.z = lerp(2.09, -2.05, clamp01(S.ag));
    const te = k * (0.35 + 0.65 * q); G.p[0] = r() * 0.0007 * te; G.p[1] = r() * 0.0007 * te; G.p[2] = 0.014 * k; G.r[0] = r() * 0.0014 * te; G.r[2] = r() * 0.0018 * te;
    if (S.cono) { const z = S.rojo * S.rojo * (0.9 + 0.1 * Math.sin(T * 9)); S.cono.material.color.setRGB(3.6 * z, 3.6 * z, 3.6 * z); S.cono.visible = z > 0.004; }
    if (k > 0.03) w.bucle(E.id, REACTOR, 0.8 * k, pos, 0.9 + 0.25 * k + 0.15 * q, 40);
    const ritmo = S.on ? 3 + 9 * q + 34 * q * q : E.enMano ? 0.5 + 14 * E.calor : 0; if (Math.random() < dt * ritmo) w.suena('desolador_tic', E.boca, E.mio, { level: E.mio ? 0.34 + 0.22 * q : 0.5, maxDist: 28 });
    if (E.enMano && S.rojo > 0.25 && Math.random() < dt * 5 * S.rojo && w.seMira(E.boca, 40)) w.nube(E.boca, { vel: _w.set(r() * 0.1, 0.5, r() * 0.1), c: [0.5, 0.52, 0.48], s: 0.04, s1: 0.35, vida: 0.9, alfa: 0.12, cae: -0.5 });
    if (!S.on || (!w.seMira(E.boca, 120) && !w.seMira(S.p, 120))) return;
    // casi no se ve: el aire que tiembla, una hebra violeta y motas que se encienden
    const L = E.boca.distanceTo(S.p), g = E.mio ? 0.35 : 0.8, u = 0.75 + 0.25 * Math.sin(T * 23);
    w.cinta(E.id + 'a', E.boca, S.p, { ancho: 0.5 * g, punta: 2.2 / g, color: 0x4d9a4a, k: 0.5 * k * u, onda: 0.06 }); w.cinta(E.id + 'b', E.boca, S.p, { ancho: 0.2 * g, punta: 1.6 / g, color: 0x5fd06a, k: 0.38 * k, onda: Math.min(0.12, L * 0.006) }); w.cinta(E.id + 'c', E.boca, S.p, { ancho: 0.07 * g, punta: 1 / g, color: 0x6a58ff, brillo: 1.5, k: (0.3 + 0.25 * Math.random()) * k });
    for (let n = E.tic(dt, 60, 'mo'); n > 0; n--) { const e = Math.pow(Math.random(), 0.7), a = 0.05 + 0.5 * e; _v.lerpVectors(E.boca, S.p, e); _v.x += r() * a; _v.y += r() * a; _v.z += r() * a; w.destello(_v, { vel: _w.copy(E.dir).multiplyScalar(1.4).add(_p.set(r() * 0.3, r() * 0.3 + 0.15, r() * 0.3)), s: 0.024 + 0.03 * e, s1: 0.01, vida: 0.4 + Math.random() * 0.5, k: 13, c: Math.random() < 0.25 ? [0.62, 0.5, 1] : PALIDO, c1: VERDE, turb: 0.4 }); }
    if (E.tic(dt, 7, 'an')) w.destello(E.boca, { vel: _w.copy(E.dir).multiplyScalar(30), s: 0.09, s1: 0.75, vida: Math.min(0.55, L / 30), k: 2.6, c: VERDE, c1: [0.4, 0.4, 1], freno: 0, tile: TILE.RING });
    if (E.tic(dt, 8, 'lu')) { w.luz(E.boca, [1, 0.24, 0.08], 5 * S.rojo, 0.16, 4, 0); if (S.pega) w.luz(_p.copy(S.p).addScaledVector(S.n, 0.4), VERDE, 9, 0.17, 6, 0); }
    if (S.pega && Math.random() < dt * 16) w.destello(_p.copy(S.p).addScaledVector(S.n, 0.05), { vel: _w.set(r() * 0.7, r() * 0.7, r() * 0.7).addScaledVector(S.n, 0.8), s: 0.03, s1: 0.01, vida: 0.6, k: 8, c: PALIDO, c1: VERDE });
    // las víctimas: el aire se les enciende encima; en un vehículo, por las rendijas
    const lv = E.tic(dt, 7, 'lv'); for (let i = 0; i < S.V.length; i++) { const x = S.V[i]; if (lv && i < 3 && x.t.alive) w.luz(w.medio(x.t, _v), VERDE, (x.carro ? 14 : 5) + 26 * x.k, 0.2, x.carro ? 7 : 3.6, 0); if (Math.random() > dt * (12 + 46 * x.k)) continue; const t = x.t; if (!t.alive) continue; if (x.carro) { const D = t.def, a = Math.random() * 6.283; _v.set(t.pos.x + Math.cos(a) * D.hx, t.pos.y + D.hy * (0.8 + Math.random() * 1.2), t.pos.z + Math.sin(a) * D.hx); w.destello(_v, { vel: _w.set(Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5), s: 0.1, s1: 0.03, vida: 1, k: 13, c: PALIDO, c1: VERDE, turb: 0.5 }); if (Math.random() < 0.3) w.nube(_v, { vel: _w, c: [0.34, 0.46, 0.3], s: 0.2, s1: 1, vida: 1.2, alfa: 0.16 }); } else { w.medio(t, _v); _v.x += r() * 0.35; _v.y += r() * 0.6; _v.z += r() * 0.35; w.destello(_v, { vel: _w.set(r() * 0.3, 0.7, r() * 0.3), s: 0.07, s1: 0.015, vida: 0.9, k: 17, c: PALIDO, c1: VERDE, turb: 0.5 }); } }
  },

  siempre(w, dt, animate) { if (!w._desola) return; const F = campo(w); if (F.sueltos.length) sueltos(w, dt, animate); if (F.dosis.size) dosis(w, dt, animate); if (F.manchas.length) manchas(w, dt, animate); },
};
