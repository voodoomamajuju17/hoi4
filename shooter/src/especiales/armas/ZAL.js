import * as THREE from 'three';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * BALLESTA DE VAGÓN — un elástico de tren, una manivela y un clavo de vía por vez. Se tensa apretando y sale al soltar: cae con la distancia, atraviesa a uno
 * y clava al que tenga una pared atrás. No hace ruido, no larga fogonazo y el que lo recibe no sabe de dónde vino. Los clavos quedan donde pegaron
 * (w._clavos) y se juntan. El precio: con la cuerda tensa no se corre, y entre tiro y tiro hay que dar manija.
 */
const N = 'Ballesta de Vagón', CAE = 9, V0 = 28, V1 = 78, TENSA = 1.25, LARGO = 0.3, DURA = 40, DIENTES = 12, CANSA = 6, LLENA = 0.92;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const ATRAS = new THREE.Vector3(0, 0, -1), ARRIBA = new THREE.Vector3(0, 1, 0), r = () => (Math.random() - 0.5) * 2, nada = () => {};
/** Lo que hace según cuánto se tensó: 35 apenas estirada, 175 a tope. */
const dano = (c) => 35 + 140 * Math.pow(clamp01(c), 1.4);
const DURAS = new Set(['concrete', 'metal', 'glass', 'plaster']), CRUJE = { ruido: { tipo: 'bandpass', f: 310, q: 9, g: 0.5 }, osc: [{ t: 'sawtooth', f: 47, g: 0.05 }], lp: 420, am: { f: 6.5, k: 0.8 } };

const S1 = {
  vagon_lista: [{ golpe: [[410, 12, 0.9, 0.06], [1180, 20, 0.5, 0.06], [2650, 22, 0.3, 0.04]], n: 11 }, { golpe: [[830, 18, 0.5, 0.05], [1900, 20, 0.3, 0.03]], t: 0.045, n: 8 }, { onda: 'sine', f: 1568, n: 0.12, a: 0.002, d: 0.22, t: 0.05 }],
  // el elástico que se suelta: golpe de hoja, cuerda de cable que canta y el soplo del clavo
  vagon_suelta: { eco: 0.25, capas: [{ onda: 'triangle', f: 168, f1: 58, n: 0.95, a: 0.001, d: 0.17 }, { onda: 'sine', f: 74, f1: 40, n: 0.8, a: 0.002, d: 0.13 }, { golpe: [[196, 26, 0.8, 0.22], [394, 24, 0.5, 0.16], [811, 24, 0.3, 0.1], [1730, 22, 0.18, 0.05]], n: 12 }, { ruido: 'pink', f: 1100, f1: 260, q: 0.6, n: 0.7, a: 0.001, d: 0.06 }, { ruido: 'white', f: 3300, f1: 700, q: 1.1, n: 0.22, a: 0.015, d: 0.2, t: 0.015 }] },
  vagon_afloja: [{ golpe: [[620, 14, 0.4, 0.03], [1300, 16, 0.2, 0.02]], n: 6 }, { ruido: 'pink', f: 700, f1: 260, q: 1, n: 0.25, a: 0.02, d: 0.14 }],
  // el tañido de la vía cuando el clavo entra en algo duro
  vagon_riel: { eco: 0.8, capas: [{ ruido: 'white', f: 2600, f1: 900, q: 0.8, n: 0.7, a: 0.001, d: 0.035 }, { onda: 'sine', f: 130, f1: 60, n: 0.6, a: 0.001, d: 0.09 }, { golpe: [[523, 70, 0.8, 0.5], [1411, 80, 0.55, 0.36], [2757, 80, 0.32, 0.24], [4480, 70, 0.15, 0.13]], n: 12, dur: 0.003 }] },
  vagon_madera: [{ golpe: [[176, 7, 1, 0.09], [402, 10, 0.7, 0.06], [930, 12, 0.35, 0.03]], n: 15 }, { ruido: 'white', tipo: 'highpass', f: 2800, n: 0.35, a: 0.001, d: 0.05 }, { golpe: [[523, 40, 0.2, 0.2]], n: 6 }],
  vagon_tierra: [{ ruido: 'brown', tipo: 'lowpass', f: 620, f1: 160, n: 0.95, a: 0.001, d: 0.1 }, { onda: 'sine', f: 96, f1: 44, n: 0.6, a: 0.001, d: 0.09 }],
  vagon_carne: [{ ruido: 'pink', tipo: 'lowpass', f: 900, f1: 220, n: 1, a: 0.001, d: 0.09 }, { onda: 'sine', f: 118, f1: 48, n: 0.85, a: 0.001, d: 0.12 }, { golpe: [[640, 8, 0.5, 0.03], [1500, 9, 0.2, 0.02]], n: 8 }],
  vagon_cae: [{ golpe: [[1240, 40, 0.5, 0.12], [2870, 45, 0.3, 0.08]], n: 7 }, { golpe: [[1330, 40, 0.3, 0.08], [3010, 45, 0.2, 0.05]], t: 0.11, n: 6 }, { golpe: [[1290, 40, 0.18, 0.06]], t: 0.18, n: 5 }],
  vagon_junta: [{ golpe: [[1240, 34, 0.6, 0.09], [2480, 36, 0.3, 0.06]], n: 8 }, { golpe: [[1660, 34, 0.6, 0.12], [3320, 36, 0.3, 0.07]], t: 0.075, n: 8 }],
};
// el trinquete sube un poco con cada diente
for (let i = 1; i <= DIENTES; i++) { const f = 1 + (i - 1) * 0.085; S1['vagon_c' + i] = [{ golpe: [[620 * f, 16, 0.6, 0.035], [1480 * f, 22, 0.55, 0.026], [3100 * f, 24, 0.25, 0.014]], n: 8 }, { ruido: 'white', f: 3600, q: 1.4, n: 0.18, a: 0.001, d: 0.012 }]; }

/* ------------------------------------------------------------ los clavos */

/** La lista de la batalla en curso; al cambiar de batalla se levantan los que quedaron. */
function clavos(w) { if (w._clavosDe !== w.esp) { for (const c of w._clavos ?? []) c.m?.removeFromParent(); w._clavos = []; w._pinchados = []; w._clavosDe = w.esp; } return w._clavos; }
function saca(w, c) { const i = w._clavos.indexOf(c); if (i >= 0) w._clavos.splice(i, 1); c.m?.removeFromParent(); c.m = null; }

function sale(w, E, o, dir, off) {
  const L = clavos(w), c = { p: o.clone(), v: dir.clone().multiplyScalar(lerp(V0, V1, E.carga)), dir: dir.clone(), off: off?.clone() ?? null, de: E.who, team: E.team, k: E.carga, n: 0, rec: 0, t: 0, q: 'vuela', giro: 0, vib: 0, m: null };
  if (!w._silent) { const g = w._espGeos('ZAL')?.[1]['arma.clavo']; if (g) { c.m = new THREE.Mesh(g, w._espMat('ZAL')); c.m.castShadow = true; w.group.add(c.m); } }
  L.push(c); if (L.length > 48) { const v = L.find((x) => x.q !== 'vuela'); if (v) saca(w, v); } return c;
}

/** Cambia una función de `o` mientras dura `hace` y la deja como estaba. */
function tapa(o, k, fn, hace) { const era = Object.hasOwn(o, k), f = o[k]; o[k] = fn(f); try { return hace(); } finally { if (era) o[k] = f; else delete o[k]; } }
const sordo = () => nada;
/** Lastima sin delatar: ni el que lo recibe ni su dron se enteran de quién fue ni de dónde vino. */
function callado(w, who, t, k, cabeza, desde) {
  const by = t.lastBy, byT = t.lastByT;
  if (t.isPlayer) { const P = w.player; tapa(P, 'applyDamage', (f) => (a, _de, o) => f.call(P, a, null, o), () => w.hurt(t, k, who, N, cabeza, desde)); }
  else { tapa(t, 'noticed', sordo, () => w.hurt(t, k, who, N, cabeza, desde)); if (t.alive) { t.supr = Math.min(1, (t.supr ?? 0) + 0.45); const a = w.rnd() * 6.283; t.alerta?.(_v.set(t.pos.x + Math.cos(a) * 9, t.pos.y, t.pos.z + Math.sin(a) * 9), 0); } }      // mira para cualquier lado
  if (t.alive) { t.lastBy = by; t.lastByT = byT; }
}
function sordos(v, fn) { const g = v.golpeT; let f = fn; for (const s of v.ocupantes?.() ?? []) if (!s.isPlayer) { const h = f; f = () => tapa(s, 'noticed', sordo, h); } try { return f(); } finally { if (g !== undefined) v.golpeT = g; } }

/** Entró en alguien. Devuelve true si sigue de largo. */
function enGente(w, c, t, cabeza, animate) {
  const mio = c.de.isPlayer, sk = mio ? 1 : w.niveles[c.team].dmg, sigue = c.k >= LLENA && !c.n; let k = (c.n ? 110 : dano(c.k)) * sk; if (cabeza) k = t.hp > 160 ? 320 : 999;
  if (t.isPlayer && _p.distanceToSquared(c.de.pos) > 42) k = Math.min(k, cabeza ? 112 : 84);      // a más de seis metros y medio no te mata de una (al jugador le entra el 80 %)
  // si atrás tiene una pared, el clavo se lo lleva puesto hasta ahí
  let pared = null; if (c.k > 0.7 && t.isBot && !t.vehicle) { const h = w.phys.raycast(_p, _d, 6, w.phys.MASK.WORLD); if (h.hit && !h.actor && Math.abs(h.normal.y) < 0.4) pared = { p: h.point.clone(), n: h.normal.clone(), l: h.distance }; }
  if (t.isBot && !t.vehicle && k >= t.hp) t.vel.addScaledVector(_d, pared ? clamp(pared.l * 2.4, 2.5, 8) : 3.6 * c.k);
  callado(w, c.de, t, k, cabeza, _w.copy(_p).addScaledVector(_d, -2)); if (t.alive && c.k > 0.5) w.empuja(t, _d.x * 3.2 * c.k, 0, _d.z * 3.2 * c.k);
  if (mio && t.alive) w.audio.ui?.('hitmarker', 1);
  if (!t.alive && pared && t.view && !w._silent && pared.p.y - w.world.floor(pared.p.x + pared.n.x * 0.3, pared.p.z + pared.n.z * 0.3) > 0.45) { w._pinchados.push({ s: t, V: t.view, p: pared.p, n: pared.n, t: 0 }); if (w._pinchados.length > 6) w._pinchados.shift(); }
  if (animate) { w.suena('vagon_carne', _p, t.isPlayer, { level: 0.9, maxDist: 45 }); if (w.seMira(_p, 70)) for (let i = 0; i < 9; i++) w.nube(_p, { vel: _v.set(_d.x * 5 + r() * 1.8, 0.8 + r() * 1.6, _d.z * 5 + r() * 1.8), c: t.maquina || t.view?.vivo === false ? [0.08, 0.08, 0.09] : [0.2, 0.02, 0.02], s: 0.05, s1: 0.34, vida: 0.45, alfa: 0.55, cae: 5 }); }
  c.n++; return sigue;
}
/** Pegó en un vehículo, un arma fija o un dron. */
function enVehiculo(w, c, t, animate) {
  const mio = c.de.isPlayer, sk = mio ? 1 : w.niveles[c.team].dmg, f = (dano(c.k) / 175) * sk; let R = null;
  if (t.dron) R = t.golpear(c.k > 0.35 ? 400 : 60, 'bala', c.de, _d, _p, N);
  else if (t.def?.fija) { const s = t.driver; R = t.golpear(70 * f, 'perfora', c.de, _d, _p, N); if (s?.alive) callado(w, c.de, s, 200 * f, false, _w.copy(_p).addScaledVector(_d, -2)); }
  else R = sordos(t, () => t.golpear((t.def?.fly ? 220 : t.pesado ? 160 : 260) * f, 'perfora', c.de, _d, _p, N));
  // si entra en la unión de la torre, la deja dura un rato
  if (t.alive && c.k > 0.8 && R?.zona?.startsWith('torre') && t.turret && t.mal && !t.sola && t.kind !== 'bestia') { const ya = t.mal.torre ?? 0; if (!(ya > 0)) t._rompe('torre', 1, c.de, _p); t.mal.torre = Math.max(ya, 6); if (animate) w.suena('vagon_lista', _p, false, { level: 1, maxDist: 70 }); }
  if (mio) w.ctx.events.emit('war:hit', { vehicle: true, weak: R?.r === 'rebota', kill: !t.alive });
  if (animate) { w.suena(t.dron ? 'vagon_madera' : 'vagon_riel', _p, false, { level: 0.95, maxDist: 90 }); chispas(w, _p, _v.copy(_d).multiplyScalar(-1), 12); }
  c.v.multiplyScalar(-0.07).add(_v.set(r() * 0.6, 1.6, r() * 0.6)); c.cae = true; c.p.copy(_p).addScaledVector(_d, -0.12);
}
function chispas(w, p, n, k) { if (!w.seMira(p, 80)) return; for (let i = 0; i < k; i++) w.destello(p, { vel: _a.set(n.x * 5 + r() * 4, n.y * 5 + 1.5 + r() * 3, n.z * 5 + r() * 4), s: 0.045, k: 26, vida: 0.18 + Math.random() * 0.25, cae: 10, c: [1, 0.78, 0.42], c1: [1, 0.3, 0.06], tile: TILE.STREAK, estira: 0.05, gira: false }); w.luz(p, [1, 0.75, 0.4], 8, 0.08, 5); }

/** Queda clavado en una pared, un árbol o el piso. */
function enPared(w, c, sup, animate) {
  c.q = 'clavo'; c.vida = DURA; c.vib = 1; c.dir.copy(_d); c.p.copy(_p); c.off = null; const S = w.phys.SURFACE[sup] ?? 0; w.phys.emitImpact(_p.x, _p.y, _p.z, _n.x, _n.y, _n.z, _d.x, _d.y, _d.z, S, 70 * c.k, false, null);
  if (!animate) return; const duro = DURAS.has(sup), mad = sup === 'wood' || sup === 'foliage'; w.suena(duro ? 'vagon_riel' : mad ? 'vagon_madera' : 'vagon_tierra', _p, false, { level: c.n ? 1.15 : 0.95, maxDist: 95 }); if (!w.seMira(_p, 90)) return;
  if (duro) chispas(w, _p, _n, 14);
  for (let i = 0; i < (mad ? 16 : 8); i++) w.nube(_p, { vel: _a.set(_n.x * 3.4 + r() * 2.2, _n.y * 3 + 1.4 + r() * 1.8, _n.z * 3.4 + r() * 2.2), c: mad ? [0.5, 0.33, 0.17] : [0.36, 0.33, 0.29], tile: mad ? TILE.SPLINTER : TILE.CHIP, s: 0.035 + Math.random() * 0.05, s1: 0.03, vida: 0.7, alfa: 1, cae: 9, freno: 0.6, suave: 0.05 });
  for (let i = 0; i < 4; i++) w.nube(_p, { vel: _a.set(_n.x * 1.4 + r() * 0.5, 0.4 + r() * 0.4, _n.z * 1.4 + r() * 0.5), c: mad ? [0.42, 0.33, 0.22] : [0.45, 0.43, 0.4], s: 0.12, s1: 0.8, vida: 0.9, alfa: 0.3 });
}

function vuela(w, c, dt, animate) {
  c.t += dt; c.v.y -= CAE * dt; const M = w.world.map; if (c.t > 6 || (M.sea != null && !M.ice && c.p.y < M.sea)) { saca(w, c); return; }
  if (c.cae) {                                       // ya no lastima: cae y queda tirado
    c.p.addScaledVector(c.v, dt); c.giro += dt * 9; const y = w.world.floor(c.p.x, c.p.z) + 0.025; if (c.p.y > y) return;
    c.p.y = y; c.q = 'piso'; c.vida = DURA; const a = w.rnd() * 6.283; c.dir.set(Math.cos(a), -0.04, Math.sin(a)).normalize(); if (animate) w.suena('vagon_cae', c.p, false, { level: 0.6, maxDist: 30 }); return;
  }
  let paso = c.v.length() * dt; c.dir.copy(c.v).normalize(); _d.copy(c.dir);
  for (let i = 0; i < 4 && paso > 1e-3; i++) {
    const T = w.toca(c.p, _d, paso, c.team); if (!T.hit) { c.p.addScaledVector(_d, paso); c.rec += paso; break; }
    _p.copy(T.punto); _n.copy(T.normal); c.rec += T.dist; const t = T.t;
    if (!t) return enPared(w, c, T.sup, animate);
    if (t.isVehicle) return enVehiculo(w, c, t, animate);
    if (enGente(w, c, t, T.cabeza, animate)) { c.p.copy(_p).addScaledVector(_d, 0.72); c.rec += 0.72; paso -= T.dist + 0.72; c.v.multiplyScalar(0.94); continue; }
    // el segundo (o el primero, a media tensión) lo frena
    if (!t.alive && c.k > 0.7) { const h = w.phys.raycast(_p, _d, 2.5, w.phys.MASK.WORLD); if (h.hit && !h.actor) { _p.copy(h.point); _n.copy(h.normal); return enPared(w, c, h.surface, animate); } }
    c.p.copy(_p).addScaledVector(_d, 0.35); c.v.multiplyScalar(0.05); c.v.y += 0.8; c.cae = true; return;
  }
}
function pinta(w, c, dt) {
  const m = c.m; if (!m) return; const cerca = w.seMira(c.p, 130); m.visible = cerca; if (!cerca) return; _q.setFromUnitVectors(ATRAS, c.dir);
  if (c.q === 'vuela') {
    if (!c.cae) c.giro += dt * 26; m.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(c.cae ? ARRIBA : ATRAS, c.giro)); m.position.copy(c.p).addScaledVector(c.dir, -LARGO); if (c.off) m.position.addScaledVector(c.off, Math.max(0, 1 - c.rec / 12)); const l = w.ctx.camera.position.distanceTo(c.p); m.scale.setScalar(clamp(l / 16, 1, 2.2));
    if (!c.cae && Math.random() < dt * 34) w.destello(m.position, { vel: _v.copy(c.v).multiplyScalar(0.25), s: 0.05 + l * 0.0016, s1: 0.01, vida: 0.1, k: 9, c: [1, 0.93, 0.8], tile: TILE.SPARK });      // brilla al girar
    if (!c.cae && c.de.isPlayer && c.rec > 1) w.cinta((c.id ??= 'clavo' + ++w._espN), m.position, _b.copy(m.position).addScaledVector(c.dir, -Math.min(16, c.rec * 0.8)), { ancho: 0.05 + l * 0.0035, color: 0xffeccb, brillo: 1.4, k: 0.55, punta: 0.15 });      // el que lo tiró ve el aire que corta
    return;
  }
  // clavado vibra un instante; después cada tanto le pega la luz
  c.vib = Math.max(0, c.vib - dt * 1.7); const g = c.q === 'clavo' ? Math.sin(c.vib * 95) * 0.09 * c.vib * c.vib : 0; m.scale.setScalar(1.12); m.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(_a.set(1, 0, 0), g)); m.position.copy(c.p).addScaledVector(c.dir, c.q === 'clavo' ? 0.1 - LARGO : -LARGO / 2);
  if (c.vida < 1.2) m.position.y -= (1.2 - c.vida) * 0.25;
}
/** El cuerpo clavado a la pared cuelga de los hombros, con el clavo a la altura del pecho y las piernas flojas. */
function pincha(w, dt) {
  const L = w._pinchados; for (let i = L.length - 1; i >= 0; i--) {
    const q = L[i], M = q.V.muneco; q.t += dt; if (q.s.alive || q.t > 12 || (q.t > 0.6 && !M)) { L.splice(i, 1); continue; } if (!M || M.t > 6.8) continue;
    if (q.t > 2.4 && M.quieto >= 25) continue;      // ya se durmió
    const P = M.p, O = M.o; if (!q.y) { const f = w.world.floor(q.p.x + q.n.x * 0.3, q.p.z + q.n.z * 0.3); q.y = clamp(q.p.y + 0.2, f + 1.24, f + 1.62); }
    _a.copy(P[2]).add(P[3]).multiplyScalar(0.5); _b.copy(q.p).setY(q.y).addScaledVector(q.n, 0.17).sub(_a); const l = _b.length(), f = l > 1e-3 ? Math.min(1, (12 * dt) / l) : 1;
    for (const j of [2, 3]) { P[j].addScaledVector(_b, f); O[j].copy(P[j]); } if (l > 0.35) for (const j of [0, 1, 4]) P[j].addScaledVector(_b, f * 0.6); if (q.t < 2.4) M.quieto = 0;
    for (let j = 0; j < 13; j++) O[j].lerp(P[j], Math.min(1, dt * 5)); for (const j of [0, 1]) { P[j].x += (q.p.x + q.n.x * 0.16 - P[j].x) * Math.min(1, dt * 3); P[j].z += (q.p.z + q.n.z * 0.16 - P[j].z) * Math.min(1, dt * 3); if (P[j].y > q.y - 0.34) P[j].y -= dt * 1.6; }
    for (let j = 0; j < 13; j++) { const e = 0.09 - _a.copy(P[j]).sub(q.p).dot(q.n); if (e > 0) P[j].addScaledVector(q.n, e); }
  }
}

/** Pasa por encima de un clavo: lo levanta. */
function junta(w, E, animate) {
  if (!E.enMano || E.tiros >= E.max) return; const p = E.who.pos;
  for (const c of w._clavos) { if (c.q === 'vuela' || Math.hypot(c.p.x - p.x, c.p.z - p.z) > (c.q === 'clavo' ? 1.5 : 1.3) || c.p.y > p.y + 2.5 || c.p.y < p.y - 0.7) continue; saca(w, c); E.tiros = Math.min(E.max, E.tiros + 1); E.S.junto = 1; if (animate) w.suena('vagon_junta', p, E.mio, { level: 0.8, maxDist: 15 }); return; }
}
const orden = (a, b) => a.d - b.d, CERCA = [];

export default {
  n: N, d: 'Un clavo de vía por tiro. No se oye, atraviesa y clava contra la pared.', como: 'Mantené el gatillo hasta que trabe y soltá. Cae con la distancia: apuntá un poco arriba. Los clavos se juntan.', tiros: 12, unidad: 'clavos',
  def: { vel: 0.94, hipPos: [0.085, -0.195, -0.3], hipRot: [-0.03, 0.1, -0.1], adsFov: 0.6, adsTime: 0.32, spreadHip: 0.6, spreadAds: 0.2, recoil: { kickBack: 0.03, kickUp: 0.006, roll: 0.03, pitch: 0.004, freq: 6 } },
  mira: { tipo: 'arco', carga: true, lejos: 120 }, sonidos: S1,
  bot: {
    de: 7, a: 75, veh: 1, aire: true, drones: true, error: 0.02,
    quiere: (w, E, T, d) => E.tiros > 0 && !(T.def?.fly && !T.dron && d > 48) && !(T.pesado && (d > 55 || T.expone?.(E.who.pos) < 0.8)),
    // tensa con el blanco a la vista y suelta recién con la cuerda trabada y el blanco delante
    gatillo(w, E, T, d, dt) { const S = E.S; if (E.cd > 0) return false; if (E.carga < 1) { S.fija = 0; return true; } S.fija = (S.fija ?? 0) + dt; return !(S.fija > 0.28 && E.who.lostT < 0.3 && (!T.vel || S.fija > 1.4 || Math.hypot(T.vel.x, T.vel.z) < 6.5)); },
  },

  paso(w, E, dt, animate) {
    const S = E.S, W = w.weapons; clavos(w); S.sost ??= 0; S.junto = Math.max(0, (S.junto ?? 0) - dt * 2); junta(w, E, animate); const on = E.gatillo && E.tiros > 0 && E.cd <= 0;
    if (on) {
      const a = Math.floor(E.carga * DIENTES), era = E.carga; E.carga = Math.min(1, E.carga + dt / TENSA); const b = Math.floor(E.carga * DIENTES + 1e-6); S.dale = 1;
      if (b > a) { S.tac = 1; w.suena('vagon_c' + b, E.who.pos, E.mio, { level: E.mio ? 0.55 : 0.8, maxDist: 26 }); if (E.mio) w.player.addRecoil?.(0.0006, r() * 0.0008, r() * 0.0015, 0.02); }
      if (E.carga >= 1 && era < 1) { S.tac = 1.8; w.suena('vagon_lista', E.who.pos, E.mio, { level: E.mio ? 0.7 : 0.8, maxDist: 26 }); }
      S.sost = E.carga >= 1 ? S.sost + dt : 0;
    } else {
      S.dale = 0;
      // el que abre la rueda de órdenes o tira una granada con el dedo puesto no larga el clavo; el bot suelta sólo a tope y si no está aturdido
      const va = E.mio ? E.carga > 0.1 && !w.ctx.input.fire : E.carga > 0.98 && E.blanco?.alive && w.time >= (E.who.aturT ?? 0);
      if (E.suelta && va && E.enMano && E.tiros > 0) this.tira(w, E, animate);
      else if (E.carga > 0 && !E.gatillo) { if (E.suelta && E.mio) w.suena('vagon_afloja', null, true, { level: 0.5 }); E.carga = Math.max(0, E.carga - dt * (E.mio ? 3.5 : 0.35)); }      // el bot que perdió al blanco la aguanta tensa
      S.sost = 0;
    }
    // con la cuerda tensa no se corre
    const c = E.carga; if (c > 0.04) { if (E.mio) { const m = w.player.movement; m._sprintHoldTime = 0; m.sprinting = m.tacticalSprint = false; W._sinceShot = 0; } else { E.who.frenaT = Math.max(E.who.frenaT ?? 0, w.time + 0.06); E.who.sprinting = false; } }
    if (!E.mio) return; if (W.current?.especial && E.enMano) W.current.vel = lerp(0.94, 0.62, c); const can = clamp01((S.sost - CANSA) / 4); S.can = can; if (can > 0) { const t = E.t * 9; w.player.addRecoil?.((Math.sin(t) + r()) * 0.0011 * can, (Math.cos(t * 0.83) + r()) * 0.0011 * can, 0, 0); }
    S.vac = E.tiros <= 0 ? (S.vac ?? 0) + dt : 0; const n = E.tiros <= 0 ? this.quedan(w, E) : 0; E.aviso = can > 0 ? 'Se te cansan los brazos: soltá' : n ? 'Sin clavos: juntá los tuyos' : '';
    // los clavos que hay cerca
    const M = (E.marcas ??= []); if (E.tic(dt, 6, 'mar')) { M.length = CERCA.length = 0; const o = E.who.pos; for (const k of w._clavos) if (k.q !== 'vuela') { const d = k.p.distanceTo(o); if (d < 32) CERCA.push({ k, d }); } CERCA.sort(orden); for (let i = 0; i < Math.min(7, CERCA.length); i++) M.push({ p: CERCA[i].k.p, chica: true, c: '#ffcf7a' }); }
  },

  tira(w, E, animate) {
    const S = E.S, c = E.carga, s = E.who; E.gasta(1); E.cd = 0.42; S.vib = 1; S.solto = c; S.pone = 0; S.libre = 34 * c;
    if (E.mio) { _d.copy(E.mira); const l = E.dist; sale(w, E, E.ojo, _d, l > 1.2 ? _v.copy(E.boca).sub(E.ojo).addScaledVector(E.mira, -E.boca.distanceTo(E.ojo) * 0.6) : null); }
    else {
      // le apunta a donde va a estar, y más arriba por la caída
      const T = E.blanco, v = lerp(V0, V1, c); w.medio(T, _p); const d = _p.distanceTo(E.boca), t = d / v; if (T.vel) _p.addScaledVector(T.vel, t * 0.85); _p.y += 0.5 * CAE * t * t; _d.copy(_p).sub(E.boca).normalize(); const e = E.err ?? 0.02, rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw); _d.x += rx * E.er.x * e; _d.z += rz * E.er.x * e; _d.y += E.er.y * e; _d.normalize(); sale(w, E, E.boca, _d, null);
    }
    w.ruido(s.pos, E.team, 9); E.carga = 0; w.suena('vagon_suelta', E.boca, E.mio, { level: E.mio ? 0.95 : 0.85, maxDist: 30 }); w.patea(E, { sube: 0.008 + 0.012 * c, lado: r() * 0.003, rola: 0.03, golpe: 0.3 + 0.35 * c, sacude: 0.1 * c });
    if (animate && w.seMira(E.boca, 40)) { for (let i = 0; i < 5; i++) w.nube(E.boca, { vel: _v.copy(E.dir).multiplyScalar(1.5 + Math.random() * 3).add(_a.set(r() * 0.6, 0.3 + r() * 0.4, r() * 0.6)), c: [0.5, 0.42, 0.3], tile: TILE.SPLINTER, s: 0.012, s1: 0.012, vida: 0.4, alfa: 0.9, cae: 5, suave: 0.02 }); w.nube(E.boca, { vel: _v.copy(E.dir).multiplyScalar(1.2), c: [0.55, 0.52, 0.47], s: 0.04, s1: 0.3, vida: 0.5, alfa: 0.12 }); }
  },
  /** ¿Le queda algún clavo propio para ir a buscar? */
  quedan(w, E) { if (E.S.vac > 14) return 0; let n = 0; for (const c of w._clavos) if (c.q === 'vuela' ? c.de === E.who : c.p.distanceTo(E.who.pos) < 32) n++; return n; },
  ocupada(E) { return E.mio && this.quedan(E.w, E) > 0; },

  siempre(w, dt, animate) {
    if (!w._clavos) return; const L = clavos(w); for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.q === 'vuela') vuela(w, c, dt, animate); else if ((c.vida -= dt) <= 0) { saca(w, c); continue; } if (animate) pinta(w, c, dt); }
    if (animate && w._pinchados.length) pincha(w, dt);
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.cu) arma(E, P); const c = E.carga; S.tac = Math.max(0, (S.tac ?? 0) - dt * 11); S.vib = Math.max(0, (S.vib ?? 0) - dt * 2.4); S.pone = Math.min(1, (S.pone ?? 1) + dt * (E.cd > 0.2 ? 0 : 3.4)); S.dob = c > 0 ? c : damp(S.dob ?? 0, 0, 40, dt);
    // la manivela da vueltas con el trinquete; al soltar gira loca para atrás
    S.libre = damp(S.libre ?? 0, 0, 3.2, dt); S.man = ((S.man ?? 0) + (S.dale && c < 1 ? dt * 13 * (0.55 + 0.45 * Math.sin(c * DIENTES * 6.283)) : 0) - S.libre * dt) % 6.2832; for (const o of P.manivela ?? []) o.rotation.x = o.userData.r0.x - S.man;
    const tiembla = Math.sin(E.t * 118) * S.vib * S.vib, dob = S.dob * 0.52 - tiembla * 0.05 * (S.solto ?? 0); for (const o of P.pala ?? []) o.rotation.y = o.userData.r0.y + (o.scale.x < 0 ? dob : -dob);
    // la cuerda: de cada punta a donde la agarra el clavo
    const px = 0.178 * Math.cos(dob) - 0.0666 * Math.sin(dob) + 0.032, pz = 0.178 * Math.sin(dob) + 0.0666 * Math.cos(dob) - 0.4075, z = lerp(-0.338, -0.153, S.dob) + tiembla * 0.03; for (const [o, s] of S.cu) tiende(o, _a.set(px * s, 0.1162, pz), _b.set(0, 0.119 + tiembla * 0.004, z));
    if (S.aguja) S.aguja.rotation.z = lerp(3.87, -0.73, clamp01(c * 0.96 + S.tac * 0.012 + (S.can ?? 0) * 0.02 * r())) - tiembla * 0.3;
    for (const o of P.clavo ?? []) { o.visible = E.tiros > 0 && S.pone > 0.02; const k = 1 - S.pone; o.position.set(o.userData.p0.x + k * 0.03, o.userData.p0.y + k * k * 0.06, z - 0.0016 + k * 0.09); o.rotation.x = o.userData.r0.x - k * 0.5; }
    // el arma se hamaca con cada diente y tiembla si se la aguanta mucho
    const e = E.pose, can = S.can ?? 0, h = S.junto ?? 0, q = E.mio ? 1 - 0.94 * (w.weapons.viewmodel.adsT ?? 0) : 1; e.p[0] = -0.012 * c * q + r() * 0.0012 * can; e.p[1] = (0.004 * c - 0.003 * S.tac - h * 0.008) * q + r() * 0.0012 * can; e.p[2] = 0.02 * c + 0.004 * S.tac; e.r[0] = (0.018 * S.tac - h * 0.05) * q; e.r[1] = 0.02 * c * q; e.r[2] = (0.05 * c + 0.022 * S.tac) * q + r() * 0.006 * can;
    if (S.dale) w.bucle(E.id, CRUJE, 0.12 + 0.34 * c, E.mio ? null : E.boca, 0.8 + 0.75 * c, 14);
  },
  guarda(w, E) { const S = E.S; for (const [o] of S.cu ?? []) o.removeFromParent(); S.aguja?.removeFromParent(); S.cu = S.aguja = null; for (const k of ['p', 'r']) E.pose[k].fill(0); for (const o of E.piezas.clavo ?? []) o.visible = true; if (E.marcas) E.marcas.length = 0; E.aviso = ''; if (E.mio && w.weapons.current?.especial) w.weapons.current.vel = 0.94; },
};

/* ------------------------------------------------------------ lo que se mueve en el arma */
let _cable = null, _roja = null, _gC = null, _gA = null;
/** Cuerda de cable en dos tramos y la aguja del reloj de tensión, que el modelo trae pintada en el cero. */
function arma(E, P) {
  const g = P.cuerpo?.[0]?.parent; E.S.cu = []; if (!g) return; _cable ??= new THREE.MeshStandardMaterial({ color: 0x9a9082, roughness: 0.42, metalness: 0.8 }); _roja ??= new THREE.MeshStandardMaterial({ color: 0xc41a14, roughness: 0.4, metalness: 0.1, emissive: 0x3a0402 }); _gC ??= new THREE.CylinderGeometry(0.0036, 0.0036, 1, 7).rotateX(Math.PI / 2); _gA ??= new THREE.BoxGeometry(0.0185, 0.0019, 0.0009).translate(0.0062, 0, 0);
  for (const s of [1, -1]) { const o = new THREE.Mesh(_gC, _cable); o.frustumCulled = false; g.add(o); E.S.cu.push([o, s]); }
  // el reloj está echado 44° para la cara del que tira
  const q = new THREE.Group(), a = new THREE.Mesh(_gA, _roja), t = (44 * Math.PI) / 180, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, Math.sin(t), -Math.cos(t)), Z = new THREE.Vector3(0, Math.cos(t), Math.sin(t)); a.frustumCulled = false; q.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); q.position.set(0, 0.1185, 0.0535).addScaledVector(Z, 0.0046); q.add(a); g.add(q); E.S.aguja = a; a.userData.q = q; a.removeFromParent = () => { q.removeFromParent(); return a; };
}
function tiende(o, a, b) { o.position.copy(a).add(b).multiplyScalar(0.5); _v.copy(b).sub(a); const l = _v.length(); o.scale.set(1, 1, l); o.quaternion.setFromUnitVectors(ATRAS, _v.multiplyScalar(1 / l)); }
