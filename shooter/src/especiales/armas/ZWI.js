import * as THREE from 'three';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * LANZADOR CHAKRA — un disco de acero de 40 cm que va, corta y vuelve a la mano. Sale derecho, atraviesa gente, rebota de refilón en una pared y al volver
 * corta de nuevo. Si se aprieta en vuelo se queda girando en el lugar y cierra el paso. Atajarlo y volver a tirarlo en el acto lo acelera, hasta tres veces.
 * Hay un solo disco: mientras está en el aire no hay con qué tirar. Los discos en vuelo viven en w._chakras.
 */
const N = 'Lanzador Chakra', LEJOS = 46, VEL = 34, DANO = 82, GIRA = 0.25, CLAVA = 2.6, MUERDE = 0.9, COMBO = 1.25, VENT = 0.25, COLA = 9;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _h = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0);
const MAG = [1, 0.2, 0.62], ORO = [1, 0.74, 0.26], CLARO = [1, 0.93, 0.8], r = () => (Math.random() - 0.5) * 2;
const SILBA = { ruido: { tipo: 'bandpass', f: 3400, q: 7, g: 0.5 }, osc: [{ t: 'sine', f: 1480, g: 0.13 }, { t: 'triangle', f: 742, g: 0.12 }, { t: 'sine', f: 2230, g: 0.05 }], lp: 5200, am: { f: 27, k: 0.6 } };
const RUEDA = { ruido: { tipo: 'bandpass', f: 1300, q: 4, g: 0.35 }, osc: [{ t: 'triangle', f: 210, g: 0.2 }, { t: 'sine', f: 633, g: 0.1 }], lp: 2400, am: { f: 22, k: 0.45 } };
const SIERRA = { ruido: { tipo: 'bandpass', f: 4200, q: 2.4, g: 0.9 }, osc: [{ t: 'sawtooth', f: 392, g: 0.16 }, { t: 'square', f: 587, g: 0.07 }], lp: 4200, am: { f: 46, k: 0.7 } };
const cascabel = (t, n) => [{ golpe: [[3120, 60, 0.6, 0.12], [4310, 70, 0.4, 0.1], [5230, 70, 0.3, 0.08]], t, n: n * 9 }];
const S1 = {
  chakra_tira: { eco: 0.4, capas: [{ golpe: [[540, 18, 0.7, 0.07], [1270, 30, 0.6, 0.12], [2840, 40, 0.4, 0.16]], n: 11 }, { ruido: 'white', f: 1400, f1: 5200, q: 1.2, n: 0.7, a: 0.012, d: 0.2 }, { onda: 'sine', f: 120, f1: 60, n: 0.8, a: 0.001, d: 0.11 }, { onda: 'sine', f: 1480, f1: 1900, n: 0.2, a: 0.01, d: 0.3 }, ...cascabel(0.02, 0.8)] },
  chakra_corta: [{ ruido: 'white', f: 5200, f1: 1700, q: 1.1, n: 0.95, a: 0.001, d: 0.07 }, { ruido: 'pink', tipo: 'lowpass', f: 900, f1: 240, n: 0.8, a: 0.001, d: 0.1 }, { golpe: [[2140, 60, 0.6, 0.16], [3870, 70, 0.35, 0.12]], n: 8 }],
  chakra_rebota: { eco: 0.7, capas: [{ golpe: [[1480, 90, 0.9, 0.34], [2960, 90, 0.6, 0.26], [4710, 80, 0.35, 0.16]], n: 12 }, { ruido: 'white', f: 3800, q: 0.9, n: 0.6, a: 0.001, d: 0.05 }] },
  chakra_muerde: { eco: 0.5, capas: [{ golpe: [[392, 20, 0.9, 0.14], [1180, 40, 0.6, 0.2], [2960, 60, 0.4, 0.2]], n: 14 }, { ruido: 'white', f: 4200, f1: 2200, q: 0.8, n: 0.9, a: 0.002, d: 0.12 }] },
  // el golpe en la mano: cuero, bronce y los cascabeles del mango
  chakra_ataja: [{ golpe: [[210, 8, 1, 0.06], [880, 26, 0.7, 0.1], [1760, 50, 0.5, 0.2], [3520, 60, 0.25, 0.16]], n: 13 }, { ruido: 'pink', f: 1500, f1: 400, q: 0.8, n: 0.5, a: 0.001, d: 0.06 }, ...cascabel(0.015, 1), ...cascabel(0.09, 0.5)],
  chakra_combo1: [{ onda: 'sine', f: 988, n: 0.3, a: 0.002, d: 0.24 }, { onda: 'sine', f: 1976, n: 0.12, a: 0.001, d: 0.14 }], chakra_combo2: [{ onda: 'sine', f: 1245, n: 0.32, a: 0.002, d: 0.26 }, { onda: 'sine', f: 2490, n: 0.13, a: 0.001, d: 0.15 }], chakra_combo3: [{ onda: 'sine', f: 1480, n: 0.34, a: 0.002, d: 0.4 }, { onda: 'sine', f: 1865, n: 0.24, a: 0.002, d: 0.4, t: 0.05 }, { onda: 'sine', f: 2960, n: 0.13, a: 0.001, d: 0.2 }],
  chakra_cae: [{ golpe: [[1480, 60, 0.7, 0.2], [2960, 60, 0.4, 0.14]], n: 9 }, { golpe: [[1390, 60, 0.5, 0.16], [2790, 60, 0.3, 0.1]], t: 0.13, n: 8 }, { golpe: [[1450, 60, 0.35, 0.24]], t: 0.22, n: 8 }],
};

/* ------------------------------------------------------------ el disco */

function discos(w) { if (w._chakrasDe !== w.esp) { for (const c of w._chakras ?? []) saca(c); w._chakras = []; w._chakrasDe = w.esp; } return w._chakras; }
function saca(c) { c.g?.removeFromParent(); c.g = null; }

let _gAro = null, _mAro = null, _mFilo = null;
/** Disco del modelo con un aro de luz magenta y dorado alrededor. */
function arma(w) {
  const geo = w._espGeos('ZWI')?.[1]['arma.disco']; if (!geo) return null; const g = new THREE.Group(), gira = new THREE.Group(), m = new THREE.Mesh(geo, w._espMat('ZWI')); m.castShadow = true; m.scale.setScalar(1.12); gira.add(m); g.add(gira); g.userData.gira = gira;
  if (!_gAro) {
    // corona plana con la luz pintada en los vértices: dorado contra el filo, magenta para afuera
    _gAro = new THREE.RingGeometry(0.17, 0.42, 40, 5).rotateX(-Math.PI / 2); const p = _gAro.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const R = Math.hypot(p.getX(i), p.getZ(i)), t = clamp01((R - 0.17) / 0.25), f = t < 0.2 ? t / 0.2 : (1 - (t - 0.2) / 0.8) ** 2; c[i * 3] = f * 1; c[i * 3 + 1] = f * lerp(0.62, 0.08, clamp01(t * 1.8)); c[i * 3 + 2] = f * lerp(0.2, 0.62, clamp01(t * 1.8)); } _gAro.setAttribute('color', new THREE.BufferAttribute(c, 3));
    _mAro = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(4.2, 4.2, 4.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); _mFilo = new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 4.6, 2.2), toneMapped: true });
  }
  const aro = new THREE.Mesh(_gAro, _mAro), filo = new THREE.Mesh((_gAro.userData.filo ??= new THREE.TorusGeometry(0.226, 0.0055, 5, 40).rotateX(Math.PI / 2)), _mFilo); for (const o of [aro, filo]) { o.userData.owNoShadow = o.userData.owNoPrepass = true; g.add(o); } g.userData.aro = aro;
  // resplandor que mira siempre a la cámara: de lejos es lo que se ve venir
  if (!_gAro.userData.halo) { const h = (_gAro.userData.halo = new THREE.RingGeometry(0.001, 1, 26, 7)), q = h.attributes.position, k = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const f = Math.max(0, 1 - Math.hypot(q.getX(i), q.getY(i))) ** 3 * 0.75; k[i * 3] = f; k[i * 3 + 1] = f * 0.2; k[i * 3 + 2] = f * 0.5; } h.setAttribute('color', new THREE.BufferAttribute(k, 3)); }
  const halo = new THREE.Mesh(_gAro.userData.halo, _mAro); halo.userData.owNoShadow = halo.userData.owNoPrepass = true; g.userData.halo = halo; g.add(halo); w.group.add(g); return g;
}
function lanza(w, E, o, dir, n, off) {
  const f = COMBO ** n, c = { E, who: E.who, team: E.team, mio: E.mio, id: E.id + 'c' + ((E.S.nc = (E.S.nc ?? 0) + 1) % 8), p: o.clone(), d: dir.clone(), off: off?.clone() ?? null, v: VEL * f, k: f, n, fase: 'va', rec: 0, t: 0, q: 0, reb: 0, ida: new Set(), vta: new Set(), hu: [o.clone()], cola: [], giro: 0, tq: 0, g: w._silent ? null : arma(w), sk: E.mio ? 1 : w.niveles[E.team].dmg, lim: E.mio || !E.blanco ? LEJOS : Math.min(LEJOS, Math.max(24, E.blanco.pos.distanceTo(o) + 14)), z: 0, lz: 0 };      // el bot no lo manda más lejos de lo que hace falta
  discos(w).push(c); return c;
}
const mano = (w, c, out) => { const s = c.who; if (c.E.who === s && s.esp === c.E && (c.E.enMano || !c.E.mio)) return out.copy(c.E.boca); return out.set(s.pos.x, s.pos.y + 1.2, s.pos.z); };
function chispas(w, p, dx, dy, dz, k, c = ORO, s = 0.05) { if (!w.seMira(p, 80)) return; for (let i = 0; i < k; i++) w.destello(p, { vel: _a.set(dx * 6 + r() * 4, dy * 6 + 1 + r() * 3.5, dz * 6 + r() * 4), s, k: 26, vida: 0.18 + Math.random() * 0.3, cae: 11, c, c1: MAG, tile: TILE.STREAK, estira: 0.24, gira: false }); }

/** Todo lo que el disco cruza entre dos posiciones. */
function corta(w, c, a, b, animate, vuelta) {
  const H = vuelta ? c.vta : c.ida, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dy * dy + dz * dz || 1e-6;
  w.porEnemigo(c.team, (t, m) => {
    if (H.has(t) || (t.isVehicle && !t.dron)) return; const k = clamp01(((m.x - a.x) * dx + (m.z - a.z) * dz) / (dx * dx + dz * dz || 1e-6)), x = a.x + dx * k, y = a.y + dy * k, z = a.z + dz * k, d = Math.hypot(m.x - x, m.z - z);
    if (t.dron) { if (Math.hypot(d, m.y - y) > 0.75) return; H.add(t); w.lastima(c.who, t, 400 * c.k, N, { punto: _w.set(x, y, z), dir: c.d }); golpeado(w, c, x, y, z, animate, true); return; }
    // agachado pasa por arriba; el que salta de costado zafa
    const alto = t.pos.y + (t.crouched ? 1.2 : 1.78); if (d < 4.5 && t.isBot && t.alive) t.supr = Math.min(1, (t.supr ?? 0) + 0.12); if (d > 0.52 || y > alto + 0.06 || y < t.pos.y - 0.1) return;
    H.add(t); const cab = y > alto - 0.3 && !t.crouched; let D = DANO * c.k * c.sk * (cab ? 1.35 : 1); if (t.isPlayer) D = Math.min(D, 72); w.lastima(c.who, t, D, N, { punto: _w.set(a.x, y, a.z), cabeza: cab }); w.empuja(t, c.d.x * 2.4, 0, c.d.z * 2.4); c.v *= 0.94; golpeado(w, c, x, y, z, animate, false, t);
  });
}
function golpeado(w, c, x, y, z, animate, duro, t) {
  if (!animate) return; _w.set(x, y, z); w.suena(duro ? 'chakra_rebota' : 'chakra_corta', _w, t?.isPlayer, { level: 0.95, maxDist: 70 }); if (!w.seMira(_w, 80)) return; chispas(w, _w, c.d.x, 0.2, c.d.z, duro ? 14 : 7);
  if (t) for (let i = 0; i < 9; i++) w.nube(_w, { vel: _b.set(c.d.x * 6 + r() * 2, 0.6 + r() * 1.6, c.d.z * 6 + r() * 2), c: t.view?.vivo === false ? [0.07, 0.07, 0.08] : [0.22, 0.02, 0.025], s: 0.05, s1: 0.4, vida: 0.45, alfa: 0.55, cae: 5 });
}
/** Lo que cruza en línea recta antes de una pared o de un vehículo. */
function avanza(w, c, l, animate, vuelta, fantasma) {
  const T = fantasma ? null : w.toca(c.p, c.d, l + 0.2, c.team, null); _h.copy(c.p); let fin = null, L = l;
  if (T?.hit) { const v = T.t && T.t.isVehicle && !T.t.dron ? T.t : null; if (v && !(vuelta ? c.vta : c.ida).has(v)) { L = Math.max(0, T.dist - 0.12); fin = v; _n.copy(T.normal); } else if (!T.t && T.dist < l + 0.2) { L = Math.max(0, T.dist - 0.2); fin = 'pared'; _n.copy(T.normal); }
    else if (T.t) { const h = w.phys.raycast(_h, c.d, l + 0.2, w.phys.MASK.WORLD); if (h.hit && !h.actor) { L = Math.max(0, h.distance - 0.2); fin = 'pared'; _n.copy(h.normal); } } }
  c.p.addScaledVector(c.d, L); c.rec += L; corta(w, c, _h, c.p, animate, vuelta); return fin;
}

function muerde(w, c, v, animate) {
  c.fase = 'muerde'; c.q = 0; c.v0 = v; c.tq = 0; c.ida.add(v); c.vta.add(v); c.p.addScaledVector(c.d, -0.4); const y = -v.yaw, s = Math.sin(y), k = Math.cos(y), dx = c.p.x - v.pos.x, dz = c.p.z - v.pos.z; c.loc = [dx * k + dz * s, c.p.y - v.pos.y, -dx * s + dz * k]; c.dm = c.d.clone(); c.rueda = false; w.suena('chakra_muerde', c.p, false, { level: 1.1, maxDist: 110 }); if (c.mio) w.ctx.events.emit('war:hit', { vehicle: true });
}
function pega(w, c, dt, animate) {
  const v = c.v0; c.q += dt; if (!v.alive || c.q > MUERDE) { vuelve(c); c.v = VEL * c.k * 0.8; c.d.copy(c.dm).multiplyScalar(-1); c.d.y += 0.25; c.d.normalize(); return; }
  const s = Math.sin(v.yaw), k = Math.cos(v.yaw), [x, y, z] = c.loc; c.p.set(v.pos.x + x * k + z * s, v.pos.y + y, v.pos.z - x * s + z * k); _d.copy(c.dm);
  if ((c.tq -= dt) <= 0) {
    c.tq = MUERDE / 6; const R = v.golpear((190 / 6) * 1.02 * c.k * c.sk * (v.def.fija ? 0.7 : 1), 'perfora', c.who, _d, _a.copy(c.p), N); if (v.def.fija && v.driver?.alive && c.q > 0.2) w.lastima(c.who, v.driver, 26 * c.k * c.sk, N, { punto: c.p, ignora: true });
    if (!c.rueda && v.alive && v.mal && !v.def.fly && !v.def.fija && !v.sola && v.kind !== 'bestia' && c.q > 0.35 && (R?.zona === 'oruga' || R?.zona === 'rueda' || (y < 1.05 && Math.abs(x) > (v.def.hx ?? 1) * 0.7))) { c.rueda = true; if (!(v.mal.oruga > 0)) v._rompe('oruga', Math.sign(x) || 1, c.who, _a.copy(c.p)); }
    if (c.mio) w.ctx.events.emit('war:hit', { vehicle: true, kill: !v.alive });
  }
  // dos abanicos de chispas, como una amoladora
  if (animate && w.seMira(c.p, 90)) { w.bucle(c.id + 's', SIERRA, 0.8, c.p, 0.9 + 0.25 * Math.sin(c.q * 30), 75); for (let i = 0, n = dt * 190 + Math.random(); i < n; i++) { const l = Math.sign(r()), f = 7 + Math.random() * 9; w.destello(c.p, { vel: _a.set((-c.dm.z * l * 0.75 - c.dm.x * 0.5 + r() * 0.3) * f, (0.35 + Math.random() * 0.75) * f * 0.8, (c.dm.x * l * 0.75 - c.dm.z * 0.5 + r() * 0.3) * f), s: 0.12, s1: 0.03, k: 40, vida: 0.25 + Math.random() * 0.35, cae: 17, freno: 0.7, c: ORO, c1: [1, 0.3, 0.08], tile: TILE.STREAK, estira: 0.42, gira: false }); } if (Math.random() < dt * 14) w.nube(c.p, { vel: _b.set(-c.dm.x * 1.6 + r() * 0.5, 1.2 + Math.random(), -c.dm.z * 1.6 + r() * 0.5), c: [0.16, 0.15, 0.15], s: 0.14, s1: 1, vida: 0.9, alfa: 0.3 }); if ((c.lz -= dt) < 0) { c.lz = 0.09; w.luz(c.p, [1, 0.7, 0.4], 26, 0.1, 7); } }
}

/** Llegó a la mano. */
function ataja(w, c, animate) {
  const E = c.E, S = E.S; c.fuera = true; saca(c); if (S.disco === c) S.disco = null; if (c.who.esp !== E) return; E.cd = Math.max(E.cd, 0.1); S.vent = VENT; S.n = c.n; S.golpe = 1; S.gd = 60 * c.k; w.suena('chakra_ataja', c.who.pos, E.mio, { level: 0.9, maxDist: 40 }); if (E.enMano) w.patea(E, { sube: 0.006, lado: r() * 0.003, rola: 0.02, golpe: 0.3, sacude: 0.06 }); if (animate) chispas(w, E.enMano ? E.boca : c.p, E.dir.x, 0.4, E.dir.z, 10);
}
function cae(w, c) { c.fase = 'cae'; c.q = 0; c.y = 0; c.d.y = 0; c.v = Math.min(c.v, 5); if (c.E.S.disco === c) c.E.S.disco = null; }

function mueve(w, c, dt, animate) {
  c.t += dt; const s = c.who; if (c.fase !== 'cae' && (!s.alive || (s.esp !== c.E && s.esp) || c.t > 14)) cae(w, c); let fin;
  if (c.fase === 'cae') {
    c.q += dt; if (c.y !== null) { c.y -= 14 * dt; c.p.addScaledVector(c.d, c.v * dt); c.p.y += c.y * dt; const y = w.world.floor(c.p.x, c.p.z) + 0.05; if (c.p.y < y) { c.p.y = y; c.y = null; w.suena('chakra_cae', c.p, false, { level: 0.8, maxDist: 45 }); } } if (c.q > 7) { c.fuera = true; saca(c); } return;
  }
  if (c.fase === 'muerde') return pega(w, c, dt, animate);
  if (c.fase === 'queda') {
    // se queda girando: cierra una puerta
    c.q += dt; if (c.q > CLAVA || (c.q > 0.4 && !c.tiene)) { vuelve(c); c.v = VEL * c.k * 0.6; c.vta.clear(); c.d.multiplyScalar(-1); return; }
    if ((c.tq -= dt) <= 0) { c.tq = 0.2; w.porEnemigo(c.team, (t, m) => { const D = 60 * 0.2 * c.k * c.sk; if (t.isVehicle && !t.dron) { if (t.def.fly || m.distanceTo(c.p) > (t.def.hz ?? 2) + 0.7) return; w.lastima(s, t, D * 1.5, N, { tipo: 'perfora', punto: c.p, callado: true }); chispas(w, c.p, r(), 0.4, r(), 5); return; } const y = clamp(c.p.y, t.pos.y + 0.2, t.pos.y + (t.crouched ? 1.15 : 1.7)); if (Math.hypot(m.x - c.p.x, (t.dron ? m.y : y) - c.p.y, m.z - c.p.z) > 1.3) { if (t.isBot && m.distanceTo(c.p) < 5) t.supr = Math.min(1, (t.supr ?? 0) + 0.15); return; } w.lastima(s, t, D * (t.dron ? 4 : 1), N, { punto: c.p }); golpeado(w, c, lerp(c.p.x, m.x, 0.7), y, lerp(c.p.z, m.z, 0.7), animate, t.dron, t.dron ? null : t); }); }
    return;
  }
  if (c.fase === 'va') {
    if (c.para && c.rec > 3) { c.fase = 'queda'; c.q = 0; c.tq = 0; w.suena('chakra_rebota', c.p, false, { level: 0.5, maxDist: 60 }); return; }
    const lim = c.lim; c.vv = c.v * lerp(1, 0.55, clamp01((c.rec - lim * 0.8) / (lim * 0.2))); fin = avanza(w, c, c.vv * dt, animate, false); const h = c.hu[c.hu.length - 1]; if (h.distanceTo(c.p) > 1.5 && c.hu.length < 60) c.hu.push(c.p.clone());
    if (fin === 'pared' && _n.y > 0.55 && -c.d.dot(_n) < 0.55) {      // roza el piso y sigue a ras, sacando chispas
      c.d.addScaledVector(_n, -c.d.dot(_n) + 0.02).normalize(); c.p.addScaledVector(_n, 0.12); if ((c.roce ?? 0) < c.t) { c.roce = c.t + 0.14; if (animate) { w.suena('chakra_rebota', c.p, false, { level: 0.4, maxDist: 45 }); chispas(w, c.p, c.d.x, 0.6, c.d.z, 5); } }
    } else if (fin === 'pared') {
      const k = -c.d.dot(_n); if (animate) { w.suena('chakra_rebota', c.p, false, { level: 1, maxDist: 90 }); chispas(w, c.p, _n.x, _n.y, _n.z, 16); w.phys.emitImpact(c.p.x - _n.x * 0.2, c.p.y - _n.y * 0.2, c.p.z - _n.z * 0.2, _n.x, _n.y, _n.z, c.d.x, c.d.y, c.d.z, w.phys.SURFACE.concrete ?? 0, 30, false, null); } c.d.addScaledVector(_n, 2 * k).normalize(); c.p.addScaledVector(_n, 0.05); c.hu.push(c.p.clone());
      if (k < 0.62 && !c.reb) { c.reb = 1; if (Math.abs(_n.y) > 0.7) c.d.y = Math.max(c.d.y, 0.02); } else vuelve(c);
    } else if (fin) muerde(w, c, fin, animate); else if (c.rec > lim) vuelve(c);
    return;
  }
  // de vuelta: por donde vino hasta que ve la mano, y derecho a ella
  mano(w, c, _h); const D = _h.distanceTo(c.p); if (D < 0.55 + c.v * dt || c.t > 9) { corta(w, c, c.p, _h, animate, true); return ataja(w, c, animate); }
  c.ver = (c.ver ?? 0) - dt; if (c.ver <= 0) { c.ver = 0.12; c.libre = w.phys.lineOfSight(c.p, _h, w.phys.MASK.WORLD); const L = c.hu; while (!c.libre && L.length > 3 && w.phys.lineOfSight(c.p, L[L.length - 4], w.phys.MASK.WORLD)) L.length -= 3; }      // corta camino hasta lo último que ve de por donde vino
  c.tv = (c.tv ?? 0) + dt; let M = _h; if (!c.libre && c.hu.length) { while (c.hu.length && c.hu[c.hu.length - 1].distanceTo(c.p) < 1.6) c.hu.pop(); if (c.hu.length) M = c.hu[c.hu.length - 1]; }
  const recto = M === _h; if (recto) { const x = c.fx - _h.x, z = c.fz - _h.z, l = Math.hypot(x, z), k = l > 9 ? ((c.p.x - _h.x) * x + (c.p.z - _h.z) * z) / l : 0; if (k > 9) { M = _w.copy(_h); M.x += (x / l) * (k - 7); M.z += (z / l) * (k - 7); } }      // cierra la curva y entra por la misma línea en que salió: vuelve a cortar a los mismos
  _d.copy(M).sub(c.p).normalize(); if (recto && c.tv < 2.6 && D > 6 && Math.abs(_h.y - c.p.y) < 14) _d.setY(clamp((Math.max(w.world.floor(c.p.x + _d.x * 4, c.p.z + _d.z * 4), w.world.floor(c.p.x, c.p.z)) + 1.3 - c.p.y) / 5, -0.8, 0.8)).normalize();      // vuelve a la altura del pecho
  c.v = damp(c.v, VEL * c.k, 3, dt); const v = c.v * lerp(0.55, 1, clamp01(c.tv / 0.45));
  if (c.tv < 0.9 && c.d.x * _d.x + c.d.z * _d.z < 0.1) {
    // pega la vuelta de costado, como un búmeran, para el lado que tenga más lugar
    if (!c.vr) { let b = -1; for (const s of [1, -1]) { _a.crossVectors(ARRIBA, c.d).setY(0).normalize().multiplyScalar(s); const h = w.phys.raycast(c.p, _a, 4.8, w.phys.MASK.WORLD), k = (h.hit ? h.distance : 4.8) + Math.sign(_a.dot(_d)) * 0.4; if (k > b) { b = k; c.vl = s; } } c.vr = clamp(b * 0.5 - 0.3, 0.4, 2.1); }
    c.d.applyAxisAngle(ARRIBA, c.vl * Math.min(1.2, (v * dt) / c.vr)); c.d.y = damp(c.d.y, _d.y, 10, dt); c.d.normalize();
  } else c.d.lerp(_d, Math.min(1, dt * (6 + c.tv * 20 + (D < 6 ? 12 : 0)))).normalize();
  fin = avanza(w, c, Math.min(v * dt, D), animate, true, c.tv > (c.libre ? 3.2 : 1.6)); if (fin === 'pared') { c.d.addScaledVector(_n, -1.4 * c.d.dot(_n)).normalize(); c.p.addScaledVector(_n, 0.08); c.tv += 0.15; } else if (fin) muerde(w, c, fin, animate);
}
function vuelve(c) { c.fase = 'vuelve'; c.tv = c.vr = 0; c.fx = c.p.x; c.fz = c.p.z; }

function pinta(w, c, dt) {
  const g = c.g; if (!g) return; const cam = w.ctx.camera.position, l = cam.distanceTo(c.p); g.visible = l < 160; if (!g.visible) return; const cae = c.fase === 'cae'; c.giro += dt * (cae ? Math.max(0, 26 - c.q * 16) : 46);
  g.position.copy(c.p); if (c.off) g.position.addScaledVector(c.off, Math.max(0, 1 - c.rec / 7) * (c.fase === 'va' ? 1 : 0)); g.scale.setScalar(clamp(l / 20, 1, 2.1)); g.userData.gira.rotation.y = c.giro;
  // apenas ladeado para el lado que mira la cámara: así se lee como disco y no como raya
  const a = cae ? (c.y === null ? 0.05 : Math.sin(c.q * 14) * 0.6) : 0.2 + 0.05 * Math.sin(c.t * 21); _a.copy(cam).sub(c.p).setY(0).normalize(); _b.crossVectors(ARRIBA, _a); g.quaternion.copy(_q2.setFromAxisAngle(_b, a)); const aro = g.userData.aro; aro.visible = !cae || c.q < 0.6; aro.scale.setScalar((c.fase === 'queda' ? 2.2 + 0.2 * Math.sin(c.t * 40) : 1) * (1 + c.n * 0.14)); const H = g.userData.halo; H.visible = !cae; H.quaternion.copy(g.quaternion).invert().multiply(w.ctx.camera.quaternion); H.scale.setScalar((0.42 + clamp01(l / 40) * 0.55) * (1 + 0.12 * Math.sin(c.t * 50)) * (1 + c.n * 0.25)); if (cae) return;
  const P = g.position, C = c.cola; if (c.fase === 'va' || c.fase === 'vuelve') { const q = C.length >= COLA ? C.pop() : new THREE.Vector3(); C.unshift(q.copy(P)); } else if (C.length) C.pop(); const cola = C.length;
  for (let i = 0; i < cola - 1; i++) { const k = 1 - i / COLA; w.cinta(c.id + 'm' + i, C[i], C[i + 1], { ancho: 0.62 * k * (1 + c.n * 0.15), color: 0xff2f9a, brillo: 2, k: 0.95 * k * k }); if (i < 5) w.cinta(c.id + 'o' + i, C[i], C[i + 1], { ancho: 0.26 * k, color: 0xffb040, brillo: 2.4, k: k * k }); }
  if (Math.random() < dt * (c.fase === 'queda' ? 60 : 38)) { const h = Math.random() * 6.28, q = 0.24; w.destello(_a.set(P.x + Math.cos(h) * q, P.y, P.z + Math.sin(h) * q), { vel: _b.set(-Math.sin(h) * 7, 0.6 + r(), Math.cos(h) * 7), s: 0.045, k: 20, vida: 0.24, cae: 7, c: Math.random() < 0.5 ? ORO : MAG, c1: MAG, tile: TILE.STREAK, estira: 0.05, gira: false }); }
  if ((c.lz -= dt) < 0 && c.fase !== 'muerde') { c.lz = 0.1; w.luz(P, [1, 0.42, 0.6], 15, 0.16, 6, 0); if (c.fase === 'queda' && Math.random() < 0.5) w.destello(P, { s: 0.3, s1: 2.6, vida: 0.3, k: 1.6, c: MAG, c1: MAG, tile: TILE.RING }); }
  if (c.fase === 'queda' && Math.random() < dt * 14) { const y = w.world.floor(P.x, P.z); if (P.y - y < 2.2) w.nube(_a.set(P.x + r() * 0.8, y + 0.05, P.z + r() * 0.8), { vel: _b.set(r() * 2, 0.4, r() * 2), c: [0.5, 0.42, 0.33], s: 0.15, s1: 0.9, vida: 0.7, alfa: 0.22 }); }
  const L = w.me.pos.distanceTo(c.p); w.bucle(c.id, SILBA, c.fase === 'queda' ? 0.75 : 0.62, P, (c.fase === 'vuelve' ? 1.12 : 1) * (1 + c.n * 0.1) * (1.28 - 0.42 * clamp01(L / 46)), 62);
}

const COMO = (n) => `×${(COMBO ** n).toFixed(2).replace('.', ',')}`;

export default {
  n: N, d: 'Un disco que va, corta y vuelve a tu mano cortando otra vez.', como: 'Apretá en vuelo y se queda girando. Atajalo y volvé a tirar en el acto: sale más fuerte.', tiros: 26, unidad: 'tiros',
  def: { vel: 0.97, hipPos: [0.12, -0.22, -0.3], hipRot: [0, 0.05, -0.04], adsFov: 0.84, adsTime: 0.22, spreadHip: 0.4, spreadAds: 0.2, recoil: { kickBack: 0.05, kickUp: 0.02, roll: 0.03, pitch: 0.01, freq: 6 }, sinMira: true },
  mira: { tipo: 'guia', r: 16, lejos: 46 }, sonidos: S1,
  bot: {
    de: 4, a: 42, veh: 1, drones: true, error: 0.013,
    quiere: (w, E, T, d) => E.tiros > 0 && !(T.def?.fly && !T.dron) && !(T.pesado && d > 30),
    gatillo: (w, E, T) => { const S = E.S; if (S.disco) return S.disco.fase === 'vuelve' && !!S.pique && S.disco.p.distanceToSquared(E.boca) < 9; return !(S.gira > 0) && E.cd <= 0; },
  },

  paso(w, E, dt, animate) {
    const S = E.S, c = S.disco; discos(w); S.vent = Math.max(0, (S.vent ?? 0) - dt); S.tap = Math.max(0, (S.tap ?? 0) - dt); S.espera ??= 0;
    if (c) {
      c.tiene = E.gatillo && (E.mio || c.q < 0.7); if (E.aprieta) { if (c.fase === 'va') c.para = true; else S.tap = VENT; } if (E.mio && c.fase === 'va' && S.apr && (S.apr = E.gatillo) && c.t > 0.5) c.para = true;
    } else {
      // lo tenía apretado justo al atajar, o aprieta en el acto
      const justo = S.vent > 0 && (E.aprieta || S.tap > 0); if (S.vent <= 0 && !(S.gira > 0) && S.n > 0 && !justo) S.n = 0;
      if (E.tiros > 0 && !(S.gira > 0) && (justo || (E.aprieta && E.cd <= 0) || (E.gatillo && E.cd <= 0 && S.vent <= 0))) { if (justo) { S.n = Math.min(3, (S.n ?? 0) + 1); S.tap = 0; w.suena('chakra_combo' + S.n, E.who.pos, E.mio, { level: 0.8, maxDist: 30 }); } S.vent = 0; S.gira = justo ? 0.07 : GIRA; S.g0 = S.gira; }
      if (S.gira > 0) { S.gira -= dt; if (S.gira <= 0) this.tira(w, E, animate); }
    }
    E.carga = S.gira > 0 ? 1 - S.gira / S.g0 : 0; if (!E.mio) return; E.sub = S.n > 0 ? COMO(S.n) : null; const M = (E.marcas ??= []); M.length = 0; if (S.disco && S.disco.fase !== 'cae') { S.marca ??= { p: null, chica: true, c: '#ff5fb8' }; S.marca.p = S.disco.p; M.push(S.marca); }
  },

  tira(w, E, animate) {
    const S = E.S, s = E.who, n = S.n ?? 0; S.gira = 0; if (!E.enMano || E.tiros <= 0 || S.disco) return; E.gasta(1); E.cd = 0.15; S.apr = E.gatillo; let c;
    if (E.mio) c = lanza(w, E, E.ojo, E.mira, n, E.dist > 1.5 ? _v.copy(E.boca).sub(E.ojo) : null);
    else {
      const T = E.blanco; if (!T) { E.tiros++; return; } w.medio(T, _h); if (!T.isVehicle) _h.y = T.pos.y + (T.crouched ? 0.95 : 1.36); const t = _h.distanceTo(E.boca) / VEL; if (T.vel) _h.addScaledVector(T.vel, t * 0.8); _d.copy(_h).sub(E.boca).normalize(); const e = E.err ?? 0.03; _d.x += Math.cos(s.yaw) * E.er.x * e; _d.z -= Math.sin(s.yaw) * E.er.x * e; _d.y += E.er.y * e * 0.6; c = lanza(w, E, E.boca, _d.normalize(), n, null); c.lim = clamp(_h.distanceTo(E.boca) + 9, 14, LEJOS); S.pique = w.rnd() < 0.22;
    }
    S.disco = c; s.tiroT = w.time; w.seOye(E, 32); w.suena('chakra_tira', E.boca, E.mio, { level: E.mio ? 0.9 : 1.15, maxDist: 95 }); w.patea(E, { sube: 0.012 + n * 0.003, lado: r() * 0.004, rola: 0.035, golpe: 0.45, sacude: 0.08 + n * 0.03 }); S.tiro = 1;
    if (animate && w.seMira(E.boca, 90)) { chispas(w, E.boca, E.dir.x * 1.2, 0.2, E.dir.z * 1.2, 12 + n * 4, n ? MAG : ORO); w.luz(E.boca, [1, 0.5, 0.6], 40, 0.1, 8); w.destello(E.boca, { s: 0.15, s1: 0.75, vida: 0.12, k: 6, c: MAG, c1: ORO, tile: TILE.RING }); }
  },
  ocupada: (E) => !!E.S.disco || (E.S.vent ?? 0) > 0,

  siempre(w, dt, animate) { if (!w._chakras?.length) { if (w._chakras && w._chakrasDe !== w.esp) discos(w); return; } const L = discos(w); for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (!c) continue; mueve(w, c, dt, animate); if (c.fuera) L.splice(L.indexOf(c), 1); else if (animate) pinta(w, c, dt); } },

  vista(w, E, dt, P) {
    const S = E.S, on = S.gira > 0; S.wr = damp(S.wr ?? 0, on ? 52 : S.disco ? 11 : 1.6 + (S.golpe ?? 0) * 26, on ? 14 : 4, dt); for (const o of P.rueda ?? []) o.rotation.z = (o.rotation.z + S.wr * dt) % 6.2832;
    S.gd = damp(S.gd ?? 0, on ? 60 : 0, on ? 16 : 5, dt); const hay = !S.disco && E.tiros > 0; for (const o of P.disco ?? []) { o.visible = hay; o.rotation.y = (o.rotation.y + S.gd * dt) % 6.2832; if (!S.aro) luces(E, o); }
    if (S.aro) { const k = hay ? clamp01(S.gd / 55) : 0; S.aro.visible = k > 0.04; S.aro.material.opacity = k; S.aro.scale.setScalar(0.96 + 0.05 * Math.random() * k + (S.n ?? 0) * 0.05); }
    if (S.wr > 9) w.bucle(E.id, RUEDA, 0.5 * clamp01(S.wr / 50), E.mio ? null : E.boca, 0.55 + S.wr / 48, 36); if (on && E.mio && Math.random() < dt * 60) w.destello(E.boca, { vel: _b.set(r() * 2.5, 0.8 + Math.random() * 1.6, r() * 2.5), s: 0.008, k: 18, vida: 0.16, cae: 6, c: Math.random() < 0.5 ? ORO : MAG, tile: TILE.STREAK, estira: 0.03, gira: false });
    // al tirar se va para adelante y vuelve; al atajar, la mano recibe el golpe
    S.golpe = damp(S.golpe ?? 0, 0, 9, dt); S.tiro = damp(S.tiro ?? 0, 0, 8, dt); const e = E.pose, g = S.golpe, t = S.tiro, k = on ? 1 - S.gira / S.g0 : 0, z = k * 0.0016; e.p[0] = r() * z; e.p[1] = -0.016 * g + 0.01 * t - 0.006 * k + r() * z; e.p[2] = 0.085 * g - 0.05 * t + 0.03 * k; e.r[0] = 0.12 * g + 0.05 * t - 0.03 * k; e.r[1] = -0.05 * g; e.r[2] = -0.1 * g + 0.05 * t + 0.03 * k;
  },
  guarda(w, E) { const S = E.S; if (S.disco && w._chakrasDe === w.esp) cae(w, S.disco); S.aro?.removeFromParent(); S.aro?.material.dispose(); S.aro = null; S.gira = S.n = S.vent = 0; for (const o of E.piezas.disco ?? []) o.visible = true; for (const k of ['p', 'r']) E.pose[k].fill(0); if (E.marcas) E.marcas.length = 0; E.sub = null; },
};
let _gBrillo = null;
/** Halo del disco cuando toma velocidad en el arma. */
function luces(E, o) {
  if (!_gBrillo) { _gBrillo = new THREE.RingGeometry(0.15, 0.27, 36, 3).rotateX(-Math.PI / 2); const p = _gBrillo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = clamp01((Math.hypot(p.getX(i), p.getZ(i)) - 0.15) / 0.12), f = Math.sin(Math.PI * t); c[i * 3] = f; c[i * 3 + 1] = f * lerp(0.6, 0.05, t); c[i * 3 + 2] = f * lerp(0.15, 0.45, t); } _gBrillo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const m = (E.S.aro = new THREE.Mesh(_gBrillo, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.3, 2.3, 2.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); m.userData.owNoShadow = m.userData.owNoPrepass = true; m.frustumCulled = false; m.position.copy(o.position); m.position.y += 0.004; o.parent.add(m);
}
