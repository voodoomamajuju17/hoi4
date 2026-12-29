import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * ELECTROIMÁN DE DESGUACE — la grúa de una chatarrería con gatillo. Mientras chupa, a los enemigos de adelante les vuela el arma de las manos, las granadas
 * y los cohetes doblan y quedan pegados al plato sin explotar, los vehículos andan a media marcha y el dron termina hecho parte del bloque. Todo eso
 * engorda la bola de chatarra; al soltar, sale. Con poca, un empujón; llena, un cañonazo de fierros que le duele a un tanque.
 *
 *   w._iman   { esp, balas: bloques en el aire o en el piso, fierros: fusiles volando al plato, sin: a quién le falta el arma }   dura lo que la batalla
 */
const esDron = (t) => !!(t.isVehicle && t.dron);      // ojo: en un soldado, .dron es el dron que mandó
const N = 'Electroimán de Desguace', LEJOS = 16, GRADOS = 20, SIN_ARMA = 3.5, V = 70;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), r = () => (Math.random() - 0.5) * 2;
const NARANJA = [1, 0.5, 0.14], ZUMBA = { osc: [{ t: 'sawtooth', f: 50, g: 0.13 }, { t: 'square', f: 100, g: 0.07 }, { t: 'sawtooth', f: 201, g: 0.045 }], lp: 950, ruido: { tipo: 'bandpass', f: 420, q: 2, g: 0.13 }, am: { f: 50, k: 0.35 } };
const CHAPAS = { ruido: [{ tipo: 'bandpass', f: 1750, q: 7, g: 0.5 }, { tipo: 'bandpass', f: 3150, q: 9, g: 0.28 }], am: { f: 19, k: 0.85, t: 'square' } }, CHISPEA = { ruido: { tipo: 'highpass', f: 4600, q: 0.6, g: 0.16 }, am: { f: 63, k: 0.95, t: 'square' } };

/** Un punto del modelo, puesto donde se lo ve (en primera persona el arma se dibuja con otro lente). */
function punto(w, E, o, x, y, z, out) {
  o.parent.localToWorld(out.set(x, y, z)); if (!E.mio) return out; const c = w.ctx.camera, k = Math.tan((c.fov * Math.PI) / 360) / Math.tan((w.ctx.viewCamera.fov * Math.PI) / 360);
  _q.copy(c.quaternion).invert(); out.sub(c.position).applyQuaternion(_q); out.x *= k; out.y *= k; return out.applyQuaternion(c.quaternion).add(c.position);
}
/** El fusil que se le va de las manos: caño, cuerpo, culata y cargador. */
let _fusil = null; const caja = (a, b, c, x, y, z, rx = 0) => new THREE.BoxGeometry(a, b, c).rotateX(rx).translate(x, y, z);
const fusil = () => (_fusil ??= mergeGeometries([caja(0.026, 0.026, 0.42, 0, 0.012, -0.42), caja(0.05, 0.075, 0.36, 0, 0, -0.06), caja(0.044, 0.045, 0.24, 0, 0.004, -0.27), caja(0.036, 0.1, 0.24, 0, -0.03, 0.2, 0.12), caja(0.03, 0.16, 0.055, 0, -0.1, -0.1, 0.2), caja(0.03, 0.1, 0.04, 0, -0.075, 0.06, -0.3), caja(0.014, 0.05, 0.1, 0, 0.055, -0.05)]));
const estado = (w) => { const I = (w._iman ??= { esp: null, balas: [], fierros: [], sin: [] }); if (I.esp !== w.esp) { for (const B of I.balas) B.m?.removeFromParent(); for (const F of I.fierros) F.m?.removeFromParent(); I.balas = []; I.fierros = []; I.sin = []; I.esp = w.esp; } return I; };

/** Le arranca el arma: al bot lo deja sin tirar, al jugador le baja la mira un momento. */
function desarma(w, E, t, p) {
  const I = estado(w); E.carga = Math.min(1, E.carga + 0.22); E.S.golpe = 0.5;
  if (t.isPlayer) { w.weapons._fireTimer = Math.max(w.weapons._fireTimer ?? 0, 1.7); if (t.esp) t.esp.cd = Math.max(t.esp.cd, 1.5); w.player.addKick?.(-0.3, r() * 0.14, r() * 0.2); w.player.addTrauma?.(0.5); w.note('¡Un imán te manotea el arma!', '', 'Salí de adelante'); w.suena('iman_fusil', null, true); }
  else { if (t.esp) t.aturT = Math.max(t.aturT ?? 0, w.time + 1.3); const X = I.sin.find((q) => q.s === t); if (X) X.hasta = w.time + SIN_ARMA; else I.sin.push({ s: t, hasta: w.time + SIN_ARMA, V: t.view }); t.burst = 0; t.view?.golpe?.(-E.mira.x, -E.mira.z, 1.3); w.suena('iman_fusil', p, false, { maxDist: 70 }); }
  if (E.mio) { w.audio.ui?.('hitmarker', 1); w.player.addTrauma?.(0.06); } if (w._silent || I.fierros.length > 9 || t.esp || !w.seMira(p, 90)) return;
  const m = new THREE.Mesh(fusil(), w.vfactory.fierro); m.castShadow = true; m.position.copy(p); m.rotation.y = t.yaw; w.group.add(m); I.fierros.push({ m, E, v: new THREE.Vector3(r(), 2.6 + Math.random() * 1.4, r()), g: [r() * 9, r() * 9, r() * 9], t: 0 });
}

function larga(w, E) {
  const S = E.S, k = E.carga; E.carga = 0; S.llena = false; if (k < 0.06) return; const sk = E.mio ? 1 : w.niveles[E.team].dmg; w.seOye(E, 60 + 60 * k); S.golpe = 1.6;
  if (k < 0.24) {                                 // poca cosa: un empujón de fierritos
    w.suena('iman_escupe', E.boca, E.mio); w.patea(E, { sube: 0.012, rola: 0.03, golpe: 0.5, sacude: 0.1 });
    for (const { t, d } of w.enCono(E.ojo, E.mira, 7.5, 24, E.team)) { const f = (1 - d / 11) * (0.6 + k * 2); if (t.isVehicle) { if (esDron(t)) w.lastima(E.who, t, 35 * f * sk, N); continue; } w.medio(t, _p); _d.copy(_p).sub(E.ojo).setY(0).normalize(); w.empuja(t, _d.x * 9 * f, 3 * f, _d.z * 9 * f); w.lastima(E.who, t, 26 * f * sk, N, { punto: E.boca }); }
    if (w.seMira(E.boca, 90)) for (let i = 0; i < 16; i++) w.nube(E.boca, { vel: _w.copy(E.dir).multiplyScalar(13 + Math.random() * 14).add({ x: r() * 5, y: r() * 4, z: r() * 5 }), c: [0.2, 0.17, 0.15], s: 0.05 + Math.random() * 0.05, s1: 0.04, vida: 0.4, alfa: 1, tile: Math.random() < 0.5 ? TILE.CHIP : TILE.SPLINTER, freno: 1.5, cae: 9, suave: 0.02 }); return;
  }
  w.suena('iman_larga', E.boca, E.mio, { level: 0.7 + 0.5 * k, maxDist: 220 }); w.patea(E, { sube: 0.02 + 0.045 * k, lado: r() * 0.01, rola: 0.06, golpe: 0.8 + k, sacude: 0.15 + 0.25 * k });
  const B = { p: new THREE.Vector3().copy(E.boca), v: new THREE.Vector3(), k, who: E.who, team: E.team, mio: E.mio, sk, t: 0, fase: 0, m: null, g: [r() * 11, r() * 11, r() * 11] }; _d.copy(E.dir);
  if (!E.mio && E.blanco) { const T = E.blanco; w.medio(T, _v); const l = _v.distanceTo(E.boca), e = (E.err ?? 0.03) * l; if (T.vel) _v.addScaledVector(T.vel, (l / V) * 0.9); _d.copy(_v).sub(E.boca); _d.x += E.er.x * e * Math.cos(E.who.yaw); _d.z -= E.er.x * e * Math.sin(E.who.yaw); _d.y += E.er.y * e; _d.normalize(); }
  B.v.copy(_d).multiplyScalar(V); if (E.mio) { const T = w.toca(E.ojo, E.mira, 1.1, E.team); if (T.hit) B.p.copy(T.punto).addScaledVector(E.mira, -0.3); }
  if (!w._silent) { B.m = new THREE.Mesh(w._espGeos('ZAN')[1]['arma.chatarra'], w._espMat('ZAN')); B.m.castShadow = true; B.m.scale.setScalar(talla(k)); B.m.position.copy(B.p); w.group.add(B.m); } estado(w).balas.push(B);
  if (w.seMira(E.boca, 130)) {
    w.luz(E.boca, NARANJA, 90 * k + 30, 0.14, 16); w.destello(E.boca, { s: 0.3, s1: 1.3 + k, vida: 0.16, k: 5, c: NARANJA, tile: TILE.RING, freno: 0, vel: _w.copy(_d).multiplyScalar(4) });
    for (let i = 0; i < 22; i++) w.destello(E.boca, { vel: _w.copy(_d).multiplyScalar(6 + Math.random() * 20).add({ x: r() * 7, y: r() * 6, z: r() * 7 }), s: 0.045, k: 22, c: [1, 0.65, 0.28], c1: [1, 0.25, 0.05], vida: 0.25 + Math.random() * 0.35, estira: 0.045, cae: 11, freno: 1.6 });
    for (let i = 0; i < 9; i++) w.nube(E.boca, { vel: _w.copy(_d).multiplyScalar(2 + i * 1.1).add({ x: r() * 1.2, y: r() + 0.4, z: r() * 1.2 }), c: [0.3, 0.27, 0.24], s: 0.12, s1: 1.1, vida: 0.9, alfa: 0.35, freno: 4 });
  }
}
const talla = (k) => 0.26 + 0.74 * Math.sqrt(clamp01(k));

/** El bloque pega: aplasta al que toca, los fierros saltan a los costados y el resto queda tirado. */
function revienta(w, B, t, n) {
  const k = B.k, R = lerp(1.5, 3.5, k), D = lerp(60, 420, k) * B.sk; _p.copy(B.p); w.suena('iman_choca', _p, false, { level: 0.7 + 0.5 * k, maxDist: 260 });
  if (t) { _d.copy(B.v).normalize(); w.lastima(B.who, t, t.isVehicle ? D : D * 0.8, N, { tipo: 'canon', punto: _p, dir: _d }); }
  w.porEnemigo(B.team, (q, m) => {
    if (q === t) return; const gordo = q.isVehicle && !esDron(q) ? q.def.hz * 0.7 : 0.3, d = Math.max(0, m.distanceTo(B.p) - gordo); if (d > R * 2) return; _a.copy(m); if (!w.seVen(_o.copy(B.p).addScaledVector(n, 0.25), _a)) return;      // ojo: n suele ser _b
    if (d < R) { w.lastima(B.who, q, D * 0.42 * (1 - 0.65 * d / R), N, { tipo: 'onda', punto: B.p }); if (!q.isVehicle) { const l = Math.hypot(_a.x - B.p.x, _a.z - B.p.z) || 1; w.empuja(q, ((_a.x - B.p.x) / l) * (4 + 5 * k), 2.5 + 2 * k, ((_a.z - B.p.z) / l) * (4 + 5 * k)); } }
    else if (w.rnd() < 0.55) w.lastima(B.who, q, (12 + 14 * k) * B.sk, N, { punto: B.p });       // una esquirla suelta
  });
  if (!w.seMira(B.p, 170)) return; const cerca = B.p.distanceTo(w.ctx.camera.position); if (cerca < 22) w.player.addTrauma?.((1 - cerca / 22) * 0.55 * k + 0.05);
  w._boom(_a.copy(B.p).addScaledVector(n, 0.2), 1.1 + 1.7 * k, 'vehiculo'); w.destello(B.p, { s: 0.4, s1: 2.4 + 3 * k, vida: 0.22, k: 3.2, c: NARANJA, tile: TILE.RING, freno: 0 }); w.luz(B.p, [1, 0.6, 0.25], 70 * k + 20, 0.12, 14); w._chispas(B.p, n, Math.round(14 + 16 * k), 15, 1.2); if (cerca < 40) w._destello(B.p, 0.5 + 0.7 * k);
  for (let i = 0; i < 16 + 18 * k; i++) w.nube(B.p, { vel: _w.copy(n).multiplyScalar(3 + Math.random() * 7).add({ x: r() * 8, y: r() * 4 + 3, z: r() * 8 }), c: Math.random() < 0.25 ? [0.45, 0.24, 0.12] : [0.17, 0.16, 0.15], s: 0.06 + Math.random() * 0.13, s1: 0.06 + Math.random() * 0.06, vida: 0.9 + Math.random() * 0.6, alfa: 1, tile: Math.random() < 0.5 ? TILE.CHIP : TILE.SPLINTER, freno: 0.5, cae: 14, suave: 0.02 });
  for (let i = 0; i < 9 + 5 * k; i++) w.nube(B.p, { vel: _w.copy(n).multiplyScalar(1.5 + Math.random() * 3).add({ x: r() * 4, y: r() * 1.5 + 0.8, z: r() * 4 }), c: [0.62, 0.54, 0.44], s: 0.5, s1: 2.4 + 1.8 * k, vida: 1.6, alfa: 0.5, freno: 2.8 });
}

export default {
  n: N, d: 'Le arranca el arma al enemigo, ataja granadas y cohetes, y devuelve todo en un bloque.', como: 'Mantené para juntar chatarra y soltá para largarla. Cuanto más junta, más pega.', tiros: 34, unidad: 'de batería',
  def: { vel: 0.84, hipPos: [0.235, -0.255, -0.44], hipRot: [0, 0.32, -0.05], adsFov: 0.84, recoil: { kickBack: 0.03, kickUp: 0.012, roll: 0.03, pitch: 0.008, freq: 7 } },
  mira: { tipo: 'iman', carga: true, lejos: 60 },
  bot: {
    de: 0, a: 15, busca: 26, veh: 1, drones: true, error: 0.03, quiere: (w, E, T) => !(T.isVehicle && !esDron(T) && T.pesado && T.hp > T.def.hp * 0.6),
    gatillo(w, E, T, d, dt) { const S = E.S; if (E.cd > 0) return false; S.chupa = (S.chupa ?? 0) + dt; if (S.chupa > (S.lim ??= 1.6 + w.rnd() * 0.8) && (S.chupa > S.lim + 0.7 || w.seVen(E.boca, w.medio(T, _v)))) { S.chupa = 0; S.lim = null; E.cd = 0.55 + w.rnd() * 0.6; return false; } return true; },
  },
  sonidos: {
    iman_prende: [{ golpe: [[310, 12, 0.9, 0.09], [960, 18, 0.4, 0.05]], n: 12 }, { onda: 'sawtooth', f: 26, f1: 100, n: 0.32, a: 0.03, d: 0.4, lp: 900 }, { ruido: 'white', tipo: 'highpass', f: 3800, n: 0.35, a: 0.001, d: 0.09 }],
    iman_apaga: [{ onda: 'sawtooth', f: 100, f1: 22, n: 0.28, a: 0.005, d: 0.45, lp: 700 }, { golpe: [[240, 10, 0.7, 0.08], [700, 14, 0.3, 0.05]], n: 9, t: 0.05 }],
    iman_pega: [{ golpe: [[840, 26, 0.7, 0.11], [1910, 32, 0.45, 0.08], [3400, 36, 0.25, 0.05]], n: 10 }, { ruido: 'white', f: 3600, f1: 1200, n: 0.5, a: 0.001, d: 0.05 }, { onda: 'sine', f: 170, f1: 90, n: 0.5, a: 0.001, d: 0.07 }],
    iman_fusil: [{ ruido: 'pink', f: 800, f1: 3400, q: 1.6, n: 0.7, a: 0.05, d: 0.26 }, { golpe: [[1240, 24, 0.6, 0.08], [2700, 28, 0.35, 0.05]], n: 8 }, { golpe: [[1480, 22, 0.4, 0.06]], n: 6, t: 0.12 }],
    iman_llena: [{ golpe: [[660, 40, 0.8, 0.3], [1320, 46, 0.4, 0.2]], n: 7 }, { onda: 'square', f: 440, n: 0.12, a: 0.005, d: 0.14, lp: 2200 }],
    iman_escupe: [{ ruido: 'pink', f: 1500, f1: 420, q: 0.8, n: 0.9, a: 0.003, d: 0.2 }, { golpe: [[1100, 18, 0.5, 0.06], [2300, 22, 0.3, 0.04]], n: 9 }, { golpe: [[1500, 18, 0.4, 0.05]], n: 7, t: 0.06 }],
    iman_larga: { eco: 0.6, capas: [{ onda: 'sine', f: 150, f1: 34, n: 1.1, a: 0.001, d: 0.32 }, { ruido: 'brown', tipo: 'lowpass', f: 1900, f1: 220, n: 1.1, a: 0.002, d: 0.4 }, { golpe: [[230, 12, 0.9, 0.2], [610, 18, 0.6, 0.15], [1430, 24, 0.4, 0.1], [2900, 28, 0.2, 0.06]], n: 15 }, { onda: 'sawtooth', f: 260, f1: 40, n: 0.3, a: 0.001, d: 0.3, lp: 1300 }, { ruido: 'white', f: 4200, f1: 900, n: 0.6, a: 0.001, d: 0.12 }] },
    iman_choca: { eco: 0.7, capas: [{ onda: 'sine', f: 110, f1: 30, n: 1, a: 0.001, d: 0.35 }, { golpe: [[180, 9, 1, 0.22], [420, 14, 0.8, 0.2], [1020, 20, 0.55, 0.16], [2240, 26, 0.35, 0.1]], n: 18 }, { ruido: 'brown', tipo: 'lowpass', f: 2600, f1: 300, n: 1, a: 0.001, d: 0.3 }, { golpe: [[760, 20, 0.6, 0.12], [1880, 26, 0.4, 0.08]], n: 11, t: 0.13 }, { golpe: [[980, 22, 0.5, 0.1], [2460, 28, 0.3, 0.06]], n: 9, t: 0.27 }, { golpe: [[1340, 24, 0.4, 0.08]], n: 7, t: 0.41 }] },
  },

  agarra(w, E) { Object.assign(E.S, { ag: 1.9, agv: 0, k: 0, golpe: 0, wx: 0, wz: 0, vx: 0, vz: 0, sin: new Map(), rayos: [], llena: false, t: 0 }); },
  guarda(w, E) { for (const o of [...(E.piezas.plato ?? []), ...(E.piezas.chatarra ?? []), ...(E.piezas.aguja ?? [])]) { o.rotation.copy(o.userData.r0); o.position.copy(o.userData.p0); o.scale.setScalar(1); o.visible = true; } },
  ocupada: (E) => (E.carga > 0.06 && E.gatillo) || E.S.golpe > 0.3,      // que se vea la patada del último

  paso(w, E, dt, animate) {
    const S = E.S, s = E.who, on = E.gatillo && E.tiros > 0; S.k = damp(S.k, on ? 1 : 0, on ? 10 : 7, dt); S.rayos.length = 0; E.aviso = null;
    if (E.aprieta && E.tiros > 0) { w.suena('iman_prende', E.boca, E.mio); S.golpe = 0.4; S.vis = null; } if (E.suelta || (E.gatillo && E.tiros <= 0 && E.carga > 0)) { if (S.k > 0.3) w.suena('iman_apaga', E.boca, E.mio, { level: 0.7 }); if (E.mio && !E.enMano) { E.carga = 0; S.llena = false; } else larga(w, E); }      // si la guarda, la chatarra se cae
    S.golpe = damp(S.golpe, 0, 6, dt); if (on) this._chupa(w, E, dt);
    if (E.mio) { if (E.carga >= 1 && !S.llena) { S.llena = true; w.suena('iman_llena', null, true, { level: 0.8 }); } if (on) E.aviso = E.carga >= 1 ? 'Lleno: soltá' : E.tiros < 5 ? 'Queda poca batería' : null; }
    const P = E.pose, k = S.k * (0.5 + E.carga * 0.8); P.p[0] = Math.sin(E.t * 97) * 0.0016 * k; P.p[1] = Math.sin(E.t * 83) * 0.0018 * k - E.carga * 0.012; P.p[2] = damp(P.p[2], S.golpe * 0.05 - S.k * 0.02, 16, dt); P.r[0] = damp(P.r[0], S.golpe * 0.05 - E.carga * 0.035, 14, dt); P.r[2] = Math.sin(E.t * 61) * 0.003 * k;
  },
  _chupa(w, E, dt) {
    const S = E.S, s = E.who; E.gasta(dt); let algo = false; if (E.tic(dt, 2.5, 'oye')) w.seOye(E, 50); else { s.tiroT = w.time; if (E.mio) w.weapons._sinceShot = 0; } if (E.mio && E.tic(dt, 13, 'vib')) w.patea(E, { sube: r() * 0.0009, lado: r() * 0.0009, rola: r() * 0.004, golpe: 0.015 });
    if (S.k > 0.35 && E.tic(dt, 10, 'cono')) {
      S.vis = w.enCono(E.ojo, E.mira, LEJOS, GRADOS, E.team);
      for (const { t } of S.vis) if (!t.isVehicle && w.time > (S.sin.get(t) ?? 0)) { S.sin.set(t, w.time + (t.isPlayer ? 5 : SIN_ARMA + 1.2)); w.medio(t, _p); _p.y += 0.1; desarma(w, E, t, _p); algo = true; }
    }
    for (const { t, d } of S.vis ?? []) {
      if (!t.alive) continue;
      if (esDron(t)) {                               // el dron pelea un poco y termina pegado
        algo = true; _d.copy(E.boca).sub(t.c); const l = _d.length(); t.apaga?.(0.6); t.vel.lerp(_d.multiplyScalar((7 + 9 * S.k) / l), 1 - Math.exp(-6 * dt)); S.rayos.push(t); if (l < 1.5) { w._chispas(t.c, _w.set(0, 1, 0), 18, 9); w.lastima(s, t, 9999, N, { ignora: true }); E.carga = Math.min(1, E.carga + 0.5); S.golpe = 1; w.suena('iman_pega', E.boca, E.mio); }
      } else if (t.isVehicle) {
        algo = true; E.carga = Math.min(1, E.carga + 0.25 * dt); S.rayos.push(t); if (t.def.fija) continue; const f = Math.exp(-(t.def.fly ? 1.1 : 2.6) * dt), m = t.def.speed * 0.5; if (t.def.fly) { if (Math.hypot(t.vel.x, t.vel.z) > m) { t.vel.x *= f; t.vel.z *= f; } } else if (Math.abs(t.speed ?? 0) > m) t.speed *= f;
      } else { t.frenaT = Math.max(t.frenaT ?? 0, t.isPlayer ? 0 : w.time + 0.15); if (d < 9) S.rayos.push(t); }
    }
    // lo que viene por el aire dobla y se pega
    for (const p of w.projectiles) {
      if (p.team === E.team || p.mudo || p.hecho || p.t < 0.05) continue; _d.copy(E.boca).sub(p.pos); const l = _d.length(); if (l > LEJOS + 2) continue;
      if (l > 1.6 && -_d.dot(E.mira) / l < 0.8) continue; algo = true;
      if (l < 1.25 || l < p.vel.length() * dt * 1.2) { p.mudo = p.atajada = true; p.fuse = 0; E.carga = Math.min(1, E.carga + 0.3); S.golpe = 1.2; w.suena('iman_pega', E.boca, E.mio); w.patea(E, { golpe: 0.4, rola: 0.03, sacude: 0.12 }); if (E.mio) { w.note('Atajada', '+25'); s.score += 25; } if (w.seMira(E.boca, 90)) w._chispas(E.boca, E.mira, 10, 8); continue; }
      const sp = Math.max(17, Math.min(p.vel.length(), 34)); p.grav = 0; p.sigue = null; p.hilo = false; p.fuse = Math.max(p.fuse, p.t + 0.35); _d.multiplyScalar(1 / l); p.vel.multiplyScalar(1 / (p.vel.length() || 1)).lerp(_d, 1 - Math.exp(-(9 + 30 / l) * dt)).normalize().multiplyScalar(sp); if (E.tic(dt, 40, 'pp') && w.seMira(p.pos, 90)) w.destello(p.pos, { s: 0.09, vida: 0.2, k: 10, c: NARANJA });
    }
    if (!algo && !S.vis?.length) E.carga = Math.min(1, E.carga + 0.1 * dt * S.k); else if (!algo) E.carga = Math.min(1, E.carga + 0.05 * dt);
  },

  vista(w, E, dt, P) {
    const S = E.S, k = S.k, c = E.carga, pos = E.mio ? null : E.boca, pl = P.plato?.[0], ch = P.chatarra?.[0];
    // el plato cuelga de una rótula: un resorte que el campo y los golpes sacuden
    S.vx += (-S.wx * 190 - S.vx * 9 + r() * 46 * k + S.golpe * r() * 60) * dt; S.vz += (-S.wz * 190 - S.vz * 9 + r() * 46 * k + S.golpe * r() * 60) * dt; S.wx = clamp(S.wx + S.vx * dt, -0.3, 0.3); S.wz = clamp(S.wz + S.vz * dt, -0.3, 0.3); if (!(Math.abs(S.wx) < 1)) S.wx = S.wz = S.vx = S.vz = 0;
    for (const o of P.plato ?? []) { o.rotation.x = o.userData.r0.x + S.wx; o.rotation.z = o.userData.r0.z + S.wz; } S.tam = damp(S.tam ?? 0, c > 0.02 ? talla(c) : 0, c > 0.02 ? 14 : 40, dt);
    for (const o of P.chatarra ?? []) { o.visible = S.tam > 0.04; o.scale.setScalar(Math.max(0.001, S.tam * (E.mio ? 1 + 0.4 * c : 1.1))); o.position.z = o.userData.p0.z + (1 - S.tam) * 0.1; o.rotation.set(o.userData.r0.x + S.wx * 1.3, o.userData.r0.y, o.userData.r0.z + S.wz * 1.3 + Math.sin(E.t * 47) * 0.02 * k); }
    { const q = lerp(1.9, -1.9, c); S.agv = (S.agv ?? 0) + ((q - (S.ag ??= 1.9)) * 170 - (S.agv ?? 0) * 15 + r() * 60 * k) * dt; S.ag = clamp(S.ag + S.agv * dt, -2, 2); if (!(Math.abs(S.ag) < 3)) { S.ag = 1.9; S.agv = 0; } for (const o of P.aguja ?? []) o.rotation.z = S.ag; }      // el amperímetro: cuánto hay pegado
    if (k > 0.03) { w.bucle(E.id, ZUMBA, k, pos, 0.75 + 0.2 * k + 0.45 * c, 80); w.bucle(E.id + 'c', CHISPEA, 0.5 * k, pos, 1, 45); if (c > 0.05) w.bucle(E.id + 'l', CHAPAS, 0.22 * k + 0.3 * c * k, pos, 0.85 + 0.3 * c, 45); }
    if (!w.seMira(E.boca, 100) || !pl) return; const cerca = w.seMira(E.boca, 45);
    if (k > 0.1 && cerca) for (let i = 0; i < 4; i++) {                  // arcos cortos entre la bobina y el plato
      if (Math.random() > 0.75 * k) continue; const a = Math.random() * 6.283, x = Math.cos(a), y = Math.sin(a); punto(w, E, pl, x * 0.075, 0.079 + y * 0.075, -0.37, _a); punto(w, E, pl, x * 0.15, 0.066 + y * 0.15, -0.56, _b); w.cinta(E.id + 'r' + i, _a, _b, { ancho: 0.042, color: 0xffa24a, brillo: 4.5, k: 1, quiebra: 0.032 }); if (Math.random() < 0.3) w.destello(_b, { vel: _w.set(r() * 1.5, r() * 1.5, r() * 1.5), s: 0.04, k: 24, c: [1, 0.7, 0.35], vida: 0.22, estira: 0.03, cae: 8 });
    }
    if (k > 0.1 && E.tic(dt, 12, 'luz')) w.luz(E.boca, NARANJA, 12 * k + 10 * c * k, 0.1, 7);
    if (k < 0.2 || !E.gatillo) return;
    let n = 0; for (const t of S.rayos) { if (n > 3) break; if (!t.alive || Math.random() > (t.isVehicle ? 0.7 : 0.3)) { n++; continue; } w.medio(t, _p); if (t.isVehicle && !esDron(t)) _p.add(_w.set(r() * t.def.hx, r() * 0.7, r() * t.def.hz)); w.cinta(E.id + 'b' + n++, E.boca, _p, { ancho: 0.09, color: 0xff8c2e, brillo: 2.6, k: 0.7, quiebra: 0.3 }); if (Math.random() < 0.3) w.destello(_p, { vel: _w.copy(E.boca).sub(_p).multiplyScalar(0.8).add({ x: r() * 2, y: r() * 2, z: r() * 2 }), s: 0.05, k: 18, c: [1, 0.6, 0.25], vida: 0.35, estira: 0.03 }); }
    // pedacitos de metal que vienen del piso y anillos del campo que se cierran sobre el plato
    for (let i = E.tic(dt, 64 * k, 'mug'); i > 0; i--) {
      const l = 2.5 + Math.random() * 9, a = Math.random() * 6.283, q = Math.random() * l * 0.34; _a.copy(E.boca).addScaledVector(E.mira, l); _a.x += Math.cos(a) * q; _a.z += Math.sin(a) * q; const y = w.world.floor(_a.x, _a.z) + 0.05; _a.y = Math.random() < 0.6 && Math.abs(y - _a.y) < 3.5 ? y : _a.y + r() * q * 0.6; _w.copy(E.boca).sub(_a); const d = _w.length(), v = 11 + Math.random() * 9; _w.multiplyScalar(v / d);
      w.nube(_a, { vel: _w, c: Math.random() < 0.35 ? [0.75, 0.36, 0.14] : [0.6, 0.6, 0.63], s: 0.09 + Math.random() * 0.13, s1: 0.045, vida: (d / v) * 0.86, alfa: 1, tile: Math.random() < 0.5 ? TILE.CHIP : TILE.SPLINTER, freno: 0, cae: 0, turb: 0.4, suave: 0.02 }); if (Math.random() < 0.3 && _a.y - w.world.floor(_a.x, _a.z) < 0.3) w.nube(_a, { vel: _v.copy(_w).multiplyScalar(0.3).setY(1.2), c: [0.5, 0.43, 0.34], s: 0.12, s1: 0.9, vida: 0.7, alfa: 0.26 }); if (Math.random() < 0.5) w.destello(_a, { vel: _w, s: 0.075, s1: 0.035, k: 20, c: NARANJA, vida: (d / v) * 0.8, freno: 0, estira: 0.05, gira: false });
    }
    if (E.tic(dt, 5, 'aro')) { _a.copy(E.boca).addScaledVector(E.mira, 3.6); w.destello(_a, { vel: _w.copy(E.mira).multiplyScalar(-9), s: 1.7, s1: 0.2, k: 0.9, c: [1, 0.55, 0.2], c1: [1, 0.7, 0.3], vida: 0.36, tile: TILE.RING, freno: 0, alfa: 0.35 }); }
  },

  /** Los bloques que vuelan, los fusiles que van al plato y los que quedaron con las manos vacías. */
  siempre(w, dt, animate) {
    const I = w._iman; if (!I) return; if (I.esp !== w.esp) { estado(w); return; }
    for (let i = I.sin.length - 1; i >= 0; i--) {
      const X = I.sin[i], s = X.s, q = X.hasta - w.time, V = X.V; if (q <= 0 || !s.alive || s.vehicle) { if (V && !s.esp) V.guardaE = null; if (s.alive && q <= 0) s.cd = Math.max(s.cd, 0.3); I.sin.splice(i, 1); continue; }
      s.cd = Math.max(s.cd, q); s.rocketCd = Math.max(s.rocketCd, q); s.nadeCd = Math.max(s.nadeCd, q); if (V && !s.esp) { V._sinArma = true; V.guardaE = X; }
    }
    for (let i = I.fierros.length - 1; i >= 0; i--) {
      const F = I.fierros[i], E = F.E, p = F.m.position; F.t += dt; const vivo = E.who.esp === E && E.gatillo; if (vivo && !F.cae) { _d.copy(E.boca).sub(p); const l = _d.length(); F.m.scale.setScalar(E.mio ? clamp((l - 0.2) / 5, 0.1, 1) : clamp(l / 2.6, 0.3, 1)); if (l < 0.75 || F.t > 1.6) { if (l < 2) { E.S.golpe = 1; w.suena('iman_pega', E.boca, E.mio, { level: 0.8 }); if (w.seMira(p, 60)) w._chispas(p, E.mira, 6, 6); } F.m.removeFromParent(); I.fierros.splice(i, 1); continue; } F.v.lerp(_d.multiplyScalar((8 + F.t * 34) / l), 1 - Math.exp(-(2 + F.t * 16) * dt)); }
      else { F.cae = true; F.m.scale.setScalar(1); F.v.y -= 14 * dt; const y = w.world.floor(p.x, p.z) + 0.04; if (p.y < y + 0.02) { p.y = y; F.v.set(0, 0, 0); F.g = [0, 0, 0]; F.m.rotation.x = 0; F.m.rotation.z = 1.5; } if (F.t > 7) { F.m.removeFromParent(); I.fierros.splice(i, 1); continue; } }
      p.addScaledVector(F.v, dt); F.m.rotation.x += F.g[0] * dt; F.m.rotation.y += F.g[1] * dt; F.m.rotation.z += F.g[2] * dt;
    }
    for (let i = I.balas.length - 1; i >= 0; i--) {
      const B = I.balas[i]; B.t += dt;
      if (B.fase) {                               // lo que quedó: rueda un poco y el terreno se lo traga
        if (!B.m || B.t > 9) { B.m?.removeFromParent(); I.balas.splice(i, 1); continue; } B.v.y -= 16 * dt; B.p.addScaledVector(B.v, dt); const y = w.world.floor(B.p.x, B.p.z) + 0.16 * talla(B.k); if (B.p.y < y) { B.p.y = y; B.v.y *= -0.28; B.v.x *= 0.62; B.v.z *= 0.62; for (let j = 0; j < 3; j++) B.g[j] *= 0.5; if (Math.abs(B.v.y) > 1.1) w.suena('iman_pega', B.p, false, { level: 0.6, maxDist: 60 }); } if (B.t > 7) B.p.y = y - (B.t - 7) * 0.35;
        B.m.position.copy(B.p); B.m.rotation.x += B.g[0] * dt; B.m.rotation.z += B.g[2] * dt; if (animate && B.t < 2.5 && Math.random() < dt * 9 && w.seMira(B.p, 50)) w.nube(B.p, { vel: _w.set(r() * 0.2, 0.9, r() * 0.2), c: [0.25, 0.23, 0.22], s: 0.1, s1: 0.8, vida: 1.3, alfa: 0.3 }); continue;
      }
      const L = V * dt; _d.copy(B.v).normalize(); _a.copy(B.p); let T = w.toca(_a, _d, L, B.team), d = T.hit ? T.dist : L + 0.01, t = T.t, dio = T.hit; _b.copy(T.hit ? T.normal : _d); if (!T.hit) _b.negate();
      w.porEnemigo(B.team, (q, m) => { if (q.isVehicle && !esDron(q)) return; const x = clamp((m.x - _a.x) * _d.x + (m.y - _a.y) * _d.y + (m.z - _a.z) * _d.z, 0, L), h = Math.hypot(_a.x + _d.x * x - m.x, _a.z + _d.z * x - m.z), y = Math.abs(_a.y + _d.y * x - m.y); if (x < d && h < 0.4 + 0.3 * B.k && y < 0.95) { d = x; t = q; dio = true; _b.copy(_d).negate(); } });
      if (dio) { B.p.copy(_a).addScaledVector(_d, Math.max(0, d - 0.1)); revienta(w, B, t, _b); if (B.m) { B.fase = 1; B.t = 0; B.v.reflect(_b).multiplyScalar(0.09); B.v.y = Math.abs(B.v.y) + 2.4; } else I.balas.splice(i, 1); continue; }
      B.p.addScaledVector(B.v, dt); B.v.y -= 3 * dt; if (B.t > 2.2) { B.m?.removeFromParent(); I.balas.splice(i, 1); continue; } if (!B.m) continue; B.m.position.copy(B.p); B.m.rotation.x += B.g[0] * dt; B.m.rotation.y += B.g[1] * dt;
      if (animate && w.seMira(B.p, 150)) for (let j = 0; j < 3; j++) { _v.copy(B.p).addScaledVector(_d, -j * L * 0.3); w.destello(_v, { vel: _w.set(r() * 2, r() * 2, r() * 2), s: 0.06, k: 16, c: [1, 0.6, 0.24], c1: [1, 0.2, 0.03], vida: 0.3, cae: 7, estira: 0.03 }); if (j < 2) w.nube(_v, { vel: _w.set(r() * 0.5, r() * 0.5 + 0.3, r() * 0.5), c: [0.3, 0.27, 0.25], s: 0.2, s1: 1, vida: 0.7, alfa: 0.3 }); }
    }
  },
};
