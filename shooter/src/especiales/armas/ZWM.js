import * as THREE from 'three';
import { TILE, clamp, clamp01, damp, lerp, angDiff } from '../ayuda.js';
import { CLASES } from '../../battle/soldiers.js';

/**
 * MOTOR DEL ESPEJISMO — se le saca la caperuza a una célula de calor y salen corriendo cuatro soldados de luz: van a donde apuntaste, se cubren, tiran de
 * fogueo y después se le van encima al que encuentran. El enemigo les tira a ellos; el que les pega (o al que tocan) se come el fogonazo y queda marcado.
 * Mientras quede alguno en pie y el que los largó esté quieto, casi no lo ven. Son señuelos: viven en w.drones con senuelo: true.
 */
const N = 'Motor del Espejismo', VIDA = 13, VEL = 6.4, MAX = 8, LEJOS = 45, RADIO = 3.2, CIEGA = 5, DANO = 62, HP = 34, TEMBLOR = 0.38, ABRE = 0.2;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), ATRAS = new THREE.Vector3(0, 0, -1);
const ORO = [1, 0.72, 0.3], CLARO = [1, 0.92, 0.7], BRASA = [1, 0.38, 0.08], r = () => (Math.random() - 0.5) * 2;
const CALOR = { ruido: { tipo: 'bandpass', f: 520, q: 3, g: 0.4 }, osc: [{ t: 'sine', f: 660, g: 0.1 }, { t: 'sine', f: 991, g: 0.07 }, { t: 'triangle', f: 165, g: 0.12 }], lp: 2600, am: { f: 9, k: 0.55 } };
// campanitas de calor: cinco notas de una escala del desierto, cada una un poco corrida
const campana = (f, t, n) => [{ onda: 'sine', f, n, a: 0.002, d: 0.75, t }, { onda: 'sine', f: f * 2.76, n: n * 0.38, a: 0.001, d: 0.32, t }, { onda: 'sine', f: f * 5.4, n: n * 0.14, a: 0.001, d: 0.12, t }];
const S1 = {
  espejo_abre: [{ golpe: [[320, 9, 0.7, 0.05], [760, 12, 0.5, 0.04], [1900, 16, 0.25, 0.03]], n: 9 }, { ruido: 'pink', f: 900, f1: 2400, q: 1.2, n: 0.3, a: 0.03, d: 0.14 }, { golpe: [[1240, 20, 0.4, 0.05]], t: 0.12, n: 6 }],
  espejo_larga: { eco: 0.9, capas: [{ ruido: 'white', f: 500, f1: 4200, q: 0.9, n: 0.5, a: 0.12, d: 0.55 }, { onda: 'sine', f: 82, f1: 164, n: 0.8, a: 0.05, d: 0.6 }, { onda: 'triangle', f: 330, f1: 660, n: 0.25, a: 0.08, d: 0.5, lp: 2200 }, ...campana(880, 0.02, 0.34), ...campana(932, 0.11, 0.3), ...campana(1109, 0.2, 0.3), ...campana(1319, 0.29, 0.28), ...campana(1760, 0.38, 0.24)] },
  espejo_cierra: [{ ruido: 'pink', f: 1600, f1: 500, q: 1, n: 0.25, a: 0.01, d: 0.12 }, { golpe: [[260, 9, 0.8, 0.06], [610, 12, 0.5, 0.04], [1500, 18, 0.2, 0.03]], n: 10, t: 0.06 }],
  espejo_lista: [...campana(1319, 0, 0.16), ...campana(1760, 0.09, 0.14)],
  espejo_fogueo: { eco: 0.5, capas: [{ ruido: 'white', f: 2600, f1: 700, q: 0.7, n: 0.75, a: 0.001, d: 0.06 }, { onda: 'triangle', f: 210, f1: 70, n: 0.6, a: 0.001, d: 0.08 }, { onda: 'sine', f: 1760, f1: 1400, n: 0.1, a: 0.001, d: 0.14 }] },
  // revienta: fogonazo, vidrio que se cae y la campana que queda sonando
  espejo_revienta: { eco: 1, capas: [{ ruido: 'white', f: 6200, f1: 500, q: 0.4, n: 1, a: 0.001, d: 0.16 }, { onda: 'sine', f: 190, f1: 42, n: 1, a: 0.001, d: 0.26 }, { ruido: 'white', tipo: 'highpass', f: 5200, n: 0.32, a: 0.02, d: 0.5, t: 0.03 }, ...campana(1480, 0.01, 0.4), ...campana(2217, 0.05, 0.26), ...campana(1109, 0.1, 0.24)] },
  espejo_apaga: [...campana(880, 0, 0.16), ...campana(659, 0.1, 0.14), { ruido: 'white', f: 3200, f1: 600, q: 0.8, n: 0.2, a: 0.05, d: 0.4 }],
};

/* ------------------------------------------------------------ la figura */

const uT = { value: 0 }, guarda = [];                  // vistas ya armadas, para no clonar un esqueleto por tiro
/** Material de luz: borde encendido, uniforme en dorado, líneas que suben, pies que se deshilachan y cortes que se corren. */
function luzDe(mapa) {
  const u = { uT, uK: { value: 0 }, uF: { value: Math.random() * 9 }, uG: { value: 0 } }, m = new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: true, toneMapped: true, fog: true }); m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uF, uG; varying vec3 vNo, vPo; varying float vAl;')
      .replace('#include <project_vertex>', `vAl = transformed.y; float ca = floor(transformed.y * 14.), sa = fract(sin(ca * 12.9898 + floor(uT * 11. + uF) * 78.233) * 43758.5453);
transformed.x += step(.965 - uG * .4, sa) * (sa - .5) * (.22 + uG * .5) + sin(transformed.y * 26. - uT * 13. + uF) * .035 * smoothstep(.5, .0, transformed.y);
transformed.z += cos(transformed.y * 21. - uT * 11. + uF) * .03 * smoothstep(.45, .0, transformed.y);
#include <project_vertex>
vNo = normalize(transformedNormal); vPo = mvPosition.xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uK, uF, uG; varying vec3 vNo, vPo; varying float vAl;')
      .replace('#include <opaque_fragment>', `float bo = pow(1. - abs(dot(normalize(vNo), normalize(-vPo))), 1.5), li = .62 + .38 * sin(vAl * 190. - uT * 16.), ba = exp(-pow((fract(vAl * .42 - uT * .62 + uF) - .5) * 15., 2.));
float gr = dot(diffuseColor.rgb, vec3(.3, .55, .15)), pa = .86 + .14 * sin(uT * 37. + uF * 5.) * sin(uT * 23. + uF), pie = smoothstep(-.02, .5, vAl);
vec3 lu = mix(vec3(1., .4, .07), vec3(1., .62, .2), sqrt(gr)) * (.16 + 1.15 * sqrt(gr)) * li + vec3(1., .68, .28) * bo * 2.1 + vec3(1., .84, .52) * ba * 1.1 + vec3(1., .66, .26) * uG * (.35 + 1.1 * li * li);
outgoingLight = lu * pa * 1.7; diffuseColor.a = clamp((.5 + .4 * sqrt(gr) + bo * .7 + ba * .4) * (.68 + .32 * li) * pie, 0., 1.) * uK * pa;
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'espejismo-luz'; return m;
}
const tira = (V) => { V.mesh.skeleton?.dispose(); V.mesh.material.dispose(); };
function vista(w, team, cls) {
  if (guarda.de !== w.esp) { for (const v of guarda) tira(v); guarda.length = 0; guarda.de = w.esp; } let V = null; for (let i = 0; i < guarda.length; i++) if (guarda[i].f === w.factory && guarda[i].team === team && guarda[i].cls === cls) { V = guarda.splice(i, 1)[0]; V.reset(); break; }
  if (!V) { V = w.factory.make(team, cls); const m = luzDe(V.mesh.material.map); V.mesh.material = m; V.mesh.name = 'espejismo'; V.mesh.castShadow = V.mesh.receiveShadow = false; V.mesh.userData.owNoShadow = V.mesh.userData.owNoPrepass = true; V.mesh.renderOrder = 3; }
  w.group.add(V.mesh); return V;
}

class Figura {
  constructor(w, E, i, x, z, meta) {
    const s = E.who; this.w = w; this.dueno = s; this.team = E.team; this.i = i; this.name = 'Espejismo'; this.id = 'luz' + ++w._espN; this.isVehicle = this.viva = this.torreta = this.dron = this.senuelo = true; this.pesado = false; this.kind = 'dron';
    this.def = { armor: { bullet: 1, cannon: 3 }, fija: false, hz: 0.4, hx: 0.4, hy: 0.9, eye: 0 }; this.atrae = 0.45; this.hp = this.max = HP; this.alive = true; this.spotted = 0; this.crouched = this.sprinting = false; this.golpeT = -9; this.mal = {};
    this.pos = new THREE.Vector3(x, w.world.floor(x, z), z); this.c = this.pos.clone().setY(this.pos.y + 1); this.vel = new THREE.Vector3(); this.yaw = E.who.yaw; this.speed = 0; this.t = -i * 0.05; this.meta = meta; this.modo = 'va'; this.tope = Math.hypot(meta.x - x, meta.z - z) / VEL + 1.8; this.lado = 0; this.quieto = 0; this.cd = 0.4 + w.rnd() * 0.8; this.T = null; this.ver = w.rnd() * 0.4; this.target = undefined; this.aimPitch = 0; this.lostT = 9; this.reloadT = this.curaT = 0; this.rafa = 0;
    const P = w.phys; this.collider = P.addCollider({ shape: 'capsule', layer: this.team === w.me.team ? P.LAYER.PLAYER : P.LAYER.ACTOR, surface: 'glass', owner: this, part: 'hull', radius: 0.36 }); this._coli();
    if (!w._silent) { this.V = vista(w, this.team, CLASES[[0, 2, 0, 3][i % 4]]); this.u = this.V.mesh.material.userData.u; }
  }
  get turretYaw() { return this.yaw; }
  ocupantes() { return []; }
  expone() { return 1; }
  noticed() {}
  _coli() { const p = this.pos; this.collider.setSegment(p.x, p.y + 0.35, p.z, p.x, p.y + (this.crouched ? 1.05 : 1.5), p.z, 0.36); }
  golpear(k, tipo, by) { if (!this.alive || !(k > 0) || this.t < 0.15) return null; if (by?.isBot) k *= TEMBLOR; if (this.u) this.u.uG.value = 0.8; this.damage(k, by); return { r: 'entra', zona: 'frente', dano: k, que: null }; }      // tiemblan tanto que a los bots les cuesta acertarles
  damage(k, by) { this.hp -= k; if (this.hp <= 0) this.revienta(by); }
  apaga() { this.fin(false); }
  huerfano() {}
  quita() {
    if (this._fuera) return; this._fuera = true; this.alive = false; this.w.phys.removeCollider(this.collider); const V = this.V; if (V) { V.mesh.removeFromParent(); if (guarda.length < 12 && guarda.de === this.w.esp) guarda.push(V); else tira(V); this.V = null; }
    const L = this.w.drones, i = L.indexOf(this); if (i >= 0) L.splice(i, 1);
  }
  /** Se deshace sola: polvo dorado que sube. */
  fin(ruido = true) {
    if (!this.alive) return; const w = this.w; this.alive = false; if (w.seMira(this.c, 80)) { this.polvo(26, 0.7); if (ruido && this.i % 2 === 0) w.suena('espejo_apaga', this.c, false, { level: 0.35, maxDist: 40 }); } this.quita();
  }
  polvo(n, k) { const w = this.w; for (let i = 0; i < n; i++) w.destello(_a.set(this.pos.x + r() * 0.3, this.pos.y + Math.random() * 1.75, this.pos.z + r() * 0.3), { vel: _b.set(r() * 1.4 * k, 0.3 + Math.random() * 1.8 * k, r() * 1.4 * k), s: 0.035 + Math.random() * 0.035, s1: 0.006, vida: 0.6 + Math.random() * 0.8, k: 9, c: ORO, c1: BRASA, tile: TILE.MOTE, freno: 1.6, cae: -0.7, turb: 0.5 }); }

  /** Fogonazo: lastima cerca, deja ciego al que está al lado y marca al que le tiró. */
  revienta(by) {
    if (!this.alive) return; const w = this.w, c = this.c, yo = this.dueno, team = this.team, mio = yo.isPlayer, sk = mio ? 1 : w.niveles[team]?.dmg ?? 1; this.alive = false;
    if (by && by.team !== team && by.alive) { by.spotted = Math.max(by.spotted ?? 0, w.time + 8); if (by.isBot && !by.vehicle && by.pos.distanceToSquared(c) < 2025) { by.supr = Math.min(1, (by.supr ?? 0) + 0.3); w.aturde(by, 1.1); } if (by.isPlayer && !by.vehicle) ciega(w, c, 0.55, 40, 0.7); }
    w.porEnemigo(team, (t, m) => {
      const d = m.distanceTo(c); if (d > CIEGA || t === this) return; if (!w.seVen(c, m)) return;
      let k = 1; if (t.isPlayer) { if (w._luzDe === w.esp && w.time - w._luzYo < 2.5) k = 0.35; else { w._luzYo = w.time; w._luzDe = w.esp; } ciega(w, c, 1, 8, 1.8); }      // la segunda seguida ya no agarra desprevenido
      if (k === 1) w.aturde(t, 1.8 * (d < RADIO ? 1 : 0.75)); if (t.isBot) { t.spotted = Math.max(t.spotted ?? 0, w.time + 4); t.supr = 1; }
      if (d < RADIO) w.lastima(yo, t, DANO * sk * k * (t.isVehicle ? 1.3 : 1) * lerp(1, 0.55, clamp01(d / RADIO)), N, { tipo: 'onda', punto: c, callado: true });
    });
    w.ruido(c, team, 40); w.suena('espejo_revienta', c, false, { level: 1.1, maxDist: 110 });
    if (w.seMira(c, 140)) {
      this.polvo(34, 2.2); w.luz(c, [1, 0.86, 0.55], 210, 0.22, 16, 2); w.destello(c, { s: 0.7, s1: 3.8, vida: 0.19, k: 26, c: CLARO, c1: ORO, tile: TILE.FLASH_CORE }); w.destello(c, { s: 0.5, s1: 3.2, vida: 0.3, k: 12, c: ORO, c1: BRASA, tile: TILE.FLASH_LOBE }); w.destello(_a.copy(c).setY(this.pos.y + 0.15), { s: 0.4, s1: 6.4, vida: 0.42, k: 6, c: ORO, c1: BRASA, tile: TILE.RING });
      for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, y = r(); w.destello(c, { vel: _b.set(Math.cos(a) * (5 + Math.random() * 7), y * 5 + 2, Math.sin(a) * (5 + Math.random() * 7)), s: 0.07, vida: 0.28 + Math.random() * 0.2, k: 24, c: CLARO, c1: BRASA, tile: TILE.STREAK, estira: 0.05, freno: 3, gira: false }); }
      for (let i = 0; i < 5; i++) w.nube(c, { vel: _b.set(r() * 1.6, 0.5 + Math.random(), r() * 1.6), c: [0.85, 0.68, 0.4], s: 0.5, s1: 2.2, vida: 0.9, alfa: 0.16 });
    }
    this.quita();
  }

  /** ¿Se puede poner el pie ahí? */
  _pisa(x, z) { const W = this.w.world, y = W.floor(x, z); return !W.nav.blocked(x, z) && Math.abs(y - this.pos.y) < 1.1 && !(W.map.sea != null && !W.map.ice && y < W.map.sea - 0.5); }
  /** Un paso hacia (x, z): si hay algo delante prueba de costado, siempre para el mismo lado. */
  _anda(x, z, v, dt) {
    const p = this.pos, a = Math.atan2(x - p.x, z - p.z); let b = null; const L = this.lado || 1; for (const k of [0, 0.5, 1, 1.5, 2.1, -0.5, -1, -1.5, -2.1]) { const q = a + k * L; if (this._pisa(p.x + Math.sin(q) * 0.9, p.z + Math.cos(q) * 0.9)) { b = q; if (k) this.lado = Math.sign(k) * L; else this.lado = 0; break; } }
    if (b === null) { this.vel.set(0, 0, 0); return false; } this.vel.x = damp(this.vel.x, Math.sin(b) * v, 9, dt); this.vel.z = damp(this.vel.z, Math.cos(b) * v, 9, dt); const nx = p.x + this.vel.x * dt, nz = p.z + this.vel.z * dt; if (this._pisa(nx, nz)) { p.x = nx; p.z = nz; } this.yaw += clamp(angDiff(Math.atan2(-this.vel.x, -this.vel.z), this.yaw), -9 * dt, 9 * dt); return true;
  }
  paso(dt, animate) {
    if (!this.alive) return; this.t += dt; const w = this.w, p = this.pos; if (this.t < 0) return; if (this.t > VIDA) return this.fin();
    if ((this.ver -= dt) <= 0) { this.ver = 0.3; const o = _a.copy(this.c).setY(p.y + 1.4); let b = null, bd = 55; w.porEnemigo(this.team, (t, m) => { if (t.dron || t.def?.fly) return; const d = m.distanceTo(o) * (t.isVehicle ? 2.2 : 1); if (d < bd && w.seVen(o, m, true)) { bd = d; b = t; } }); this.T = b; this.dT = b ? b.pos.distanceTo(this.pos) : 99; this.lostT = b ? 0 : 9; }
    const T = this.T?.alive ? this.T : null; this.sprinting = this.crouched = false; const d = Math.hypot(this.meta.x - p.x, this.meta.z - p.z);
    // tocó a alguien: se le revienta encima
    if (T && this.dT < 7) { w.medio(T, _b); if (Math.hypot(_b.x - p.x, _b.z - p.z) < (T.isVehicle && !T.dron ? (T.def?.hz ?? 2) + 0.9 : 1.9) && Math.abs(_b.y - this.c.y) < 2.4) return this.revienta(null); }
    if (this.modo === 'va') { if (d < 1.1 || this.t > this.tope || (this.quieto > 0.6 && d < 8) || this.quieto > 1.5) { this.modo = 'tira'; this.puesto = (this.i % 2 ? 0.7 : 1.6) + w.rnd(); } else if (T && this.dT < (this.i % 2 ? 22 : 11) && !(T.isVehicle && T.pesado)) { this.modo = 'carga'; this.quieto = 0; } else { const ok = this._anda(this.meta.x, this.meta.z, VEL, dt); this.sprinting = true; this.quieto = ok && this.vel.lengthSq() > 4 ? 0 : this.quieto + dt; } }
    else if (this.modo === 'tira') { this.vel.multiplyScalar(Math.exp(-10 * dt)); this.crouched = this.i % 2 === 0; if ((this.puesto -= dt) < 0 && T && this.dT < 40) { this.modo = 'carga'; this.quieto = 0; } }
    else if (!T || this.quieto > 1.2) { this.modo = 'tira'; this.puesto = 1.5; } else { const ok = this._anda(T.pos.x, T.pos.z, VEL * 1.15, dt); this.sprinting = true; this.quieto = ok ? 0 : this.quieto + dt; }
    p.y = damp(p.y, w.world.floor(p.x, p.z), 16, dt); this.c.set(p.x, p.y + (this.crouched ? 0.75 : 1), p.z); this.speed = Math.hypot(this.vel.x, this.vel.z); this._coli();
    // fogueo: hace ruido y luz, no lastima
    if (this.modo === 'tira') { if (T) { const dx = T.pos.x - p.x, dz = T.pos.z - p.z; this.yaw += clamp(angDiff(Math.atan2(-dx, -dz), this.yaw), -7 * dt, 7 * dt); this.aimPitch = Math.atan2(T.pos.y - p.y, Math.hypot(dx, dz)); } this.target = T ?? undefined; if ((this.cd -= dt) <= 0) { if (this.rafa-- > 0) this.cd = 0.11; else { this.rafa = 2 + Math.floor(w.rnd() * 4); this.cd = 0.7 + w.rnd() * 0.9; } if (T || w.rnd() < 0.4) this._fogueo(animate); } } else this.aimPitch = damp(this.aimPitch, 0, 6, dt);
    if (animate && this.V) this._dibuja(dt);
  }
  _fogueo(animate) {
    const w = this.w; if (this.rafa % 3 === 0) w.ruido(this.pos, this.team, 45); if (!animate || !w.seMira(this.c, 110)) return; this.V?.culatazo && (this.V.kick = 1); const g = this.V?.rig.b.gun; if (!g) return; g.updateWorldMatrix(true, false); _a.set(0, 0.03, -0.62).applyMatrix4(g.matrixWorld);
    w.destello(_a, { s: 0.16, s1: 0.3, vida: 0.06, k: 16, c: CLARO, c1: ORO, tile: TILE.FLASH_CORE }); w.destello(_a, { vel: _b.set(-Math.sin(this.yaw) * 60, Math.sin(this.aimPitch) * 60, -Math.cos(this.yaw) * 60), s: 0.05, vida: 0.22, k: 14, c: ORO, c1: BRASA, tile: TILE.STREAK, estira: 0.03, freno: 0, gira: false }); w.suena('espejo_fogueo', _a, false, { level: 0.5, maxDist: 80 });
  }
  _dibuja(dt) {
    const w = this.w, u = this.u, V = this.V, nace = clamp01(this.t / 0.45), fin = clamp01((VIDA - this.t) / 1.4); V.update(dt, this); V.mesh.visible = w.seMira(this.c, 170); u.uG.value = Math.max(1 - nace, (1 - fin) * 0.7, u.uG.value - dt * 4); u.uK.value = Math.min(1, nace * 1.4) * (0.25 + 0.75 * fin) * (Math.random() < 0.03 ? 0.45 : 1);
    if (Math.random() < dt * 7 && w.seMira(this.c, 45)) w.destello(_a.set(this.pos.x + r() * 0.25, this.pos.y + Math.random() * 0.6, this.pos.z + r() * 0.25), { vel: _b.set(r() * 0.3, 0.5 + Math.random() * 0.5, r() * 0.3), s: 0.03, s1: 0.005, vida: 0.8, k: 7, c: ORO, c1: BRASA, tile: TILE.MOTE, turb: 0.4 });
  }
}

/** El destello en la cara del que juega: tapa la pantalla y se va. */
function ciega(w, p, k, lejos, dura) {
  if (w._silent || !w.me.alive || w.time < w.me.safeUntil) return; const C = w.ctx.camera, d = _v.copy(p).sub(C.position).length(); _w.set(0, 0, -1).applyQuaternion(C.quaternion); const f = clamp01(0.45 + 0.75 * _v.normalize().dot(_w)) * clamp01(1.25 - d / lejos) * k; if (f < 0.05) return;
  const B = (w._blanco ??= { k: 0, dura: 1 }); w._blancoDe = w.esp; if (f >= B.k) { B.k = f; B.dura = dura; }
}

/* ------------------------------------------------------------ engaños */

/** Los tanques no miran a los drones: a éstos sí. La torre se les va atrás de las figuras. */
function tanques(w) {
  const L = w.drones; for (const v of w.vehicles) {
    const s = v.driver; if (!v.alive || !v.viva || v.def.fija || v.def.fly || !s?.isBot || v.kind === 'aa' || v.kind === 'mg') continue;
    if (!(v._luzFin > w.time)) { v._luzT = null; if (w.rnd() > 0.35) continue; let b = null, bd = 70; for (const f of L) if (f.senuelo && f instanceof Figura && f.alive && f.team !== v.team) { const d = f.pos.distanceTo(v.pos); if (d < bd && w.seVen(_a.copy(v.pos).setY(v.pos.y + 2.4), f.c, true)) { b = f; bd = d; } } if (!b) continue; v._luzT = b; v._luzFin = w.time + 1.5 + w.rnd() * 1.5; }
  }
}
function siguen(w) { for (const v of w.vehicles) { const f = v._luzT; if (!f) continue; const s = v.driver; if (!f.alive || w.time > v._luzFin || !s?.isBot) { v._luzT = null; continue; } if (s.target !== f) s.target = f; s.lostT = 0; } }
const vivas = (w, who) => { let n = 0; for (const d of w.drones) if (d instanceof Figura && d.alive && d.dueno === who) n++; return n; };

export default {
  n: N, d: 'Larga cuatro soldados de luz. Les tiran a ellos y el que les pega queda ciego y marcado.', como: 'Apuntá y apretá: corren para ahí. Después quedate quieto, que casi no te ven.', tiros: 6, unidad: 'escuadras',
  def: { vel: 0.92, hipPos: [0.12, -0.23, -0.33], hipRot: [0, 0.05, -0.03], adsFov: 0.82, adsTime: 0.28, spreadHip: 0.3, spreadAds: 0.2, recoil: { kickBack: 0.03, kickUp: 0.02, roll: 0.02, pitch: 0.008, freq: 5 }, sinMira: true },
  mira: { tipo: 'guia', r: 26, calor: false, lejos: 60 }, sonidos: S1,
  bot: {
    de: 12, a: 70, veh: 1, error: 0.03,
    quiere: (w, E, T, d) => E.tiros > 0 && E.cd <= 0 && w.time > (E.S.otra ?? 0) && !(T.def?.fly) && vivas(w, E.who) <= MAX - 4,
    gatillo: (w, E) => E.S.abre === undefined || E.S.abre <= 0,
  },

  paso(w, E, dt, animate) {
    const S = E.S, s = E.who; S.f ??= 0; S.luz ??= 0; S.n = E.tic(dt, 5, 'viv') ? vivas(w, s) : S.n ?? 0;
    if (S.cono && !E.mio && !E.g?.visible) { S.cono.visible = false; S.luz = 0; }      // guardó la linterna: el haz no queda en el aire
    if (E.aprieta && E.cd <= 0 && !(S.abre > 0) && E.tiros > 0) {
      if (vivas(w, s) + 4 > MAX) { if (E.mio) { w.suena('dryfire', null, true); S.av = 1.2; } }
      else { S.abre = ABRE + 0.62; S.listo = false; w.suena('espejo_abre', s.pos, E.mio, { level: 0.8, maxDist: 30 }); }
    }
    if (S.abre > 0 && !S.listo && !E.enMano) S.abre = 0;      // la guardó o cayó antes de que se abriera: no salió nada
    if (S.abre > 0) { const antes = S.abre; S.abre -= dt; if (!S.listo && antes > 0.62 && S.abre <= 0.62) { S.listo = true; this.larga(w, E, animate); } if (S.abre <= 0) { w.suena('espejo_cierra', s.pos, E.mio, { level: 0.6, maxDist: 25 }); S.toca = false; } }
    if (E.cd <= 0 && S.toca === false) { S.toca = true; if (E.mio && E.tiros > 0) w.suena('espejo_lista', null, true, { level: 0.5 }); }
    // quieto y con figuras en pie, no lo ven de lejos
    const v = E.mio ? w.player.movement.velocity : s.vel, quieto = S.n > 0 && Math.hypot(v.x, v.z) < 0.9 && !s.vehicle && !(w.time - (s.tiroT ?? -9) < 1.5); S.velo = clamp01((S.velo ?? 0) + (quieto ? dt * 2.2 : -dt * 4)); if (S.velo > 0.5) { s.velado = w.time + 0.2; if (!(s.spotted > w.time)) for (const q of w.soldiers) if (q.isBot && q.alive && q.team !== E.team && q.target === s && !q.vehicle && q.pos.distanceToSquared(s.pos) > 100) { q.target = null; q.seenT = 0; q.lostT = 9; } }
    if (S.n && E.tic(dt, 4, 'tan')) tanques(w); if (!E.mio) return; S.av = Math.max(0, (S.av ?? 0) - dt);
    E.sub = S.velo > 0.5 ? 'casi no te ven' : S.n ? S.n + (S.n > 1 ? ' figuras' : ' figura') : null; E.aviso = S.av > 0 ? 'Todavía quedan muchas en pie' : ''; E.calor = 0;
  },

  larga(w, E, animate) {
    const S = E.S, s = E.who, p = s.pos; E.gasta(1); E.cd = 3; S.otra = w.time + 4.5; S.luz = 1; S.n = 4; let D = clamp(E.mio ? E.dist : E.blanco ? E.blanco.pos.distanceTo(p) * 0.95 : 30, 10, LEJOS); _d.copy(E.mira).setY(0); if (_d.lengthSq() < 0.01) _d.set(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)); _d.normalize(); const a0 = Math.atan2(_d.x, _d.z);
    for (let i = 0; i < 4; i++) {
      const k = i - 1.5, a = a0 + k * 0.26 * (12 / D + 0.55), L = D * (1 - Math.abs(k) * 0.08), f = { x: p.x + Math.sin(a) * L, z: p.z + Math.cos(a) * L }; let x = p.x, z = p.z; for (const l of [2.1, 1.4, 0.8]) { const b = a0 + k * 0.55, nx = p.x + Math.sin(b) * l, nz = p.z + Math.cos(b) * l; if (!w.world.nav.blocked(nx, nz) && Math.abs(w.world.floor(nx, nz) - p.y) < 1.3) { x = nx; z = nz; break; } }
      const F = new Figura(w, E, i, x, z, f); F.yaw = Math.atan2(-_d.x, -_d.z); w.drones.push(F);
    }
    w.suena('espejo_larga', s.pos, E.mio, { level: E.mio ? 0.9 : 1.1, maxDist: 90 }); w.ruido(p, E.team, 30); w.patea(E, { sube: 0.012, golpe: 0.35, rola: 0.012, sacude: 0.05 });
    if (animate && w.seMira(E.boca, 90)) { w.luz(E.boca, [1, 0.8, 0.45], 90, 0.3, 12, 2); w.destello(E.boca, { s: 0.12, s1: 0.8, vida: 0.16, k: 18, c: CLARO, c1: ORO, tile: TILE.FLASH_CORE }); }
  },

  /** Lo que sigue aunque el arma ya no esté en ninguna mano: la torre que se va atrás de una figura y el destello en la cara. */
  siempre(w, dt, animate) {
    if (w.drones.length || w._luzV) { siguen(w); w._luzV = w.vehicles.some((v) => v._luzT); } if (!animate) return; uT.value = w.time % 1000;
    const B = w._blanco; if (B && w._blancoDe !== w.esp) { w._blancoDe = w.esp; if (B.k > 0) B.k = 1e-6; } if (B?.k > 0) { B.k = w.me.alive ? Math.max(0, B.k - dt / B.dura) : 0; const e = document.getElementById('ciega'); if (e) e.style.opacity = B.k > 0 ? Math.min(1, B.k * 1.5).toFixed(3) : ''; }
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.cono) lampara(w, E, P); const ab = S.abre > 0 ? Math.min(1, (ABRE + 0.62 - S.abre) / ABRE) * clamp01(S.abre / 0.16 + 0.05) : 0; const era = S.f; S.f = damp(S.f, ab * ab * (3 - 2 * ab), 34, dt); S.reb = damp(S.reb ?? 0, 0, 7, dt); if (Math.max(era, S.f) > 0.93 !== Math.min(era, S.f) > 0.93 || Math.max(era, S.f) > 0.07 !== Math.min(era, S.f) > 0.07) S.reb = 1;      // la tapa de bronce pega en el tope y rebota
    const salta = Math.abs(Math.sin(S.reb * 9)) * S.reb; for (const o of P.caperuza ?? []) o.rotation.x = o.userData.r0.x + 4.5 * S.f + (S.f > 0.5 ? -0.3 : 0.22) * salta;
    const l = S.listo && S.abre > 0 ? clamp01(S.abre / 0.18) * clamp01((0.62 - S.abre) / 0.08) : 0; S.luz = damp(S.luz, l, 22, dt); const t = E.t, L = S.luz, ti = 0.85 + 0.15 * Math.sin(t * 63) * Math.sin(t * 41);
    // la lente se enciende; el haz sale como abanico de luz con polvo adentro
    if (S.lente) { S.lente.visible = S.f > 0.05; S.lente.scale.setScalar((0.7 + L * 0.9) * ti); S.lente.material.opacity = 0.25 + 0.75 * L; }
    const C = S.cono; if (C) { C.visible = L > 0.03; if (C.visible) { C.position.copy(E.boca); C.quaternion.setFromUnitVectors(ATRAS, E.dir); C.rotateZ(t * 0.7); C.scale.set(2.3, 2.3, 7.5); C.material.opacity = (E.mio ? 0.24 : 0.34) * L * ti; } }
    if (L > 0.1 && w.seMira(E.boca, 60)) { w.bucle(E.id, CALOR, 0.6 * L, E.mio ? null : E.boca, 0.9 + 0.3 * L, 40); for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const k = 0.6 + Math.random() * 5.5; w.destello(_a.copy(E.boca).addScaledVector(E.dir, k).add(_b.set(r(), r(), r()).multiplyScalar(k * 0.24)), { vel: _v.copy(E.dir).multiplyScalar(2.5).add(_b.set(r() * 0.5, 0.4, r() * 0.5)), s: 0.03 + k * 0.006, s1: 0.006, vida: 0.7, k: 9, c: ORO, c1: BRASA, tile: TILE.MOTE, turb: 0.5 }); } }
    // brasa que respira: con la caperuza puesta igual se escapa algo de luz y polvo
    if (E.mio && Math.random() < dt * 2.2 && E.enMano) w.destello(E.boca, { vel: _b.set(r() * 0.12, 0.22, r() * 0.12), s: 0.006, s1: 0.002, vida: 0.9, k: 5, c: ORO, tile: TILE.MOTE });
    const e = E.pose, f = S.f, baja = Math.sin(Math.PI * clamp01((f - 0.12) / 0.88)) ** 1.5;      // al pasar parada, la tapa cruza por delante de la mira: el arma se agacha ese instante
    e.p[1] = 0.012 * f - 0.075 * baja - 0.006 * S.reb + Math.sin(t * 31) * 0.0012 * L; e.p[2] = 0.03 * L; e.p[0] = Math.sin(t * 27) * 0.0012 * L; e.r[0] = 0.05 * f - 0.1 * baja - 0.02 * S.reb; e.r[2] = -0.04 * f;
  },
  guarda(w, E) { const S = E.S; S.cono?.removeFromParent(); S.lente?.removeFromParent(); S.cono?.material.dispose(); S.lente?.material.dispose(); S.cono = S.lente = null; S.abre = 0; for (const k of ['p', 'r']) E.pose[k].fill(0); E.sub = null; E.aviso = ''; },
};

let _gCono = null, _gLente = null;
/** El cono de luz (en el mundo) y la lente encendida (pegada al arma). */
function lampara(w, E, P) {
  if (!_gCono) { _gCono = new THREE.ConeGeometry(1, 1, 28, 6, true).rotateX(Math.PI / 2).translate(0, 0, -0.5); const p = _gCono.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 + p.getZ(i), a = Math.atan2(p.getY(i), p.getX(i)), f = Math.max(0, k) ** 2.2 * (0.3 + 0.7 * Math.sin(a * 7) ** 2); c[i * 3] = f; c[i * 3 + 1] = f * 0.72; c[i * 3 + 2] = f * 0.3; } _gCono.setAttribute('color', new THREE.BufferAttribute(c, 3)); _gLente = new THREE.CircleGeometry(0.036, 24).rotateY(Math.PI); }
  const luz = (o) => { o.userData.owNoShadow = o.userData.owNoPrepass = true; o.frustumCulled = false; return o; }, S = E.S;
  S.cono = luz(new THREE.Mesh(_gCono, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(5, 5, 5) }))); w.group.add(S.cono);
  const g = P.cuerpo?.[0]?.parent; if (g) { S.lente = luz(new THREE.Mesh(_gLente, new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 2.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); S.lente.position.set(0, 0.1, -0.373); g.add(S.lente); }
}
