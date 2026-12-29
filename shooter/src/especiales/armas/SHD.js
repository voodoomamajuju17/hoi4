import * as THREE from 'three';
import { TILE, angDiff, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * ARIETE POJIA — la manguera de incendios del Directorio, a la presión de una represa. Casi no mata: tumba. Se aprieta para levantar presión, la aguja del
 * manómetro entra en lo verde, y al soltar se levanta la compuerta y sale una columna de agua que barre gente, humo y fuego, y deja un barrial donde pega.
 * Si uno se pasa, ventea la válvula y se pierde la carga. Apuntando al piso en verde, el que sale volando es el que tira.
 *
 *   w._ariete   { esp, chorros: columnas de agua, barro: charcos, caen: gente en el aire o tumbada, carros: vehículos empujados }   dura lo que la batalla
 */
const esDron = (t) => !!(t.isVehicle && t.dron);      // ojo: en un soldado, .dron es el dron que mandó
const N = 'Ariete Pojia', LARGO = 20, GRADOS = 9, CARGA = 1.3, VERDE = 0.75, PASA = 0.6, FRENTE = 50, SOPLA = 0.36, BARRO = { r: 3, dura: 12, max: 8 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), ADEL = new THREE.Vector3(0, 0, -1), r = () => (Math.random() - 0.5) * 2;
const AGUA = [0.95, 1.08, 1.14], ESPUMA = [2.3, 2.5, 2.6], LODO = [0.3, 0.24, 0.17];
const SILBA = { osc: [{ t: 'sine', f: 760, g: 0.07 }, { t: 'triangle', f: 1530, g: 0.03 }, { t: 'sawtooth', f: 62, g: 0.06 }], lp: 3600, ruido: [{ tipo: 'bandpass', f: 2100, q: 3, g: 0.2 }, { tipo: 'lowpass', f: 380, q: 0.7, g: 0.35 }], am: { f: 23, k: 0.25 } };
const TIEMBLA = { ruido: { tipo: 'bandpass', f: 950, q: 6, g: 0.5 }, am: { f: 27, k: 0.95, t: 'square' } }, VENTEA = { ruido: [{ tipo: 'highpass', f: 2600, q: 0.5, g: 0.4 }, { tipo: 'bandpass', f: 1200, q: 1, g: 0.3 }] };

const estado = (w) => {
  const A = (w._ariete ??= { esp: null, chorros: [], barro: [], caen: [], carros: [] });
  if (A.esp !== w.esp) { for (const C of A.chorros) quitaColumna(C); for (const B of A.barro) quitaBarro(B); for (const K of A.caen) K.V && (K.V._tumbado = 0); A.chorros = []; A.barro = []; A.caen = []; A.carros = []; A.esp = w.esp; } return A;
};
const quitaBarro = (B) => { if (B.m) { B.m.removeFromParent(); B.m.geometry.dispose(); B.m.material.dispose(); B.m = null; } };

/* ------------------------------------------------------------------ dibujo: la columna de agua y el charco */
const _tubos = []; let _veta = null, _barro = null;
/** Un caño que se abre, de largo 1 hacia −Z: la forma de la columna. `v`: 0 vista de costado · 1 desde la mano (nace en la boca, bien blanca) · 2 la cola que se va. */
const CANO = [[0.05, 14, 3], [0.13, 46, 1.7], [0.42, 3.2, 3]];
function tubo(v) {
  if (_tubos[v]) return _tubos[v]; const [k0, nace, muere] = CANO[v], g = (_tubos[v] = new THREE.CylinderGeometry(1, 1, 1, 18, 14, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5)), p = g.attributes.position, col = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const t = -p.getZ(i), k = k0 + (1 - k0) * t, o = 1 + 0.09 * Math.sin(t * 17 + Math.atan2(p.getY(i), p.getX(i)) * 3); p.setXY(i, p.getX(i) * k * o, p.getY(i) * k * o); col.set([1, 1, 1, clamp01(t * nace) * clamp01((1 - t) * muere) ** 0.8], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
}
/** Vetas de agua y espuma, sin costura: corren a lo largo del chorro. */
function veta() {
  if (_veta) return _veta; const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); let s = 11; const f = () => ((s = (s * 16807) % 2147483647) / 2147483647), L = Array.from({ length: 70 }, () => [f() * n, f() * n, 1.5 + f() * 5, 10 + f() * 46, 0.35 + f() * 0.65]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let k = 0; for (const [a, b, u, v, q] of L) { const dx = Math.abs(((x - a + n * 1.5) % n) - n / 2), dy = Math.abs(((y - b + n * 1.5) % n) - n / 2), e = (dx / u) ** 2 + (dy / v) ** 2; if (e < 1) k += q * (1 - e); } k = clamp01(k); const i = (y * n + x) * 4; I.data[i] = 176 + 79 * k; I.data[i + 1] = 208 + 47 * k; I.data[i + 2] = 220 + 35 * k; I.data[i + 3] = 255 * clamp01(0.3 + k * 1.1); }
  g.putImageData(I, 0, 0); _veta = new THREE.CanvasTexture(c); _veta.wrapS = _veta.wrapT = THREE.RepeatWrapping; _veta.colorSpace = THREE.SRGBColorSpace; return _veta;
}
const _libres = [];      // las columnas se guardan y se vuelven a usar
function columna(w) {
  if (_libres.length) { const g = _libres.pop(); g.visible = false; w.group.add(g); return g; } const g = new THREE.Group(); g.visible = false; g.userData.capas = [[1, 0.8, 1], [0.66, 0.92, 1.7], [0.36, 1, 2.4]].map(([an, op, vel]) => { const m = veta().clone(); m.repeat.set(2, 2.2); m.needsUpdate = true; const o = new THREE.Mesh(tubo(0), new THREE.MeshStandardMaterial({ map: m, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3, metalness: 0, emissive: 0xc4dde4, emissiveIntensity: 0.85 })); o.userData = { an, op, vel, owNoShadow: true, owNoPrepass: true }; o.frustumCulled = false; o.renderOrder = 3; g.add(o); return o; });
  w.group.add(g); return g;
}
const quitaColumna = (C) => { if (!C.g) return; C.g.removeFromParent(); _libres.push(C.g); C.g = null; };
function pinturaBarro() {
  if (_barro) return _barro; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); let s = 23; const f = () => ((s = (s * 16807) % 2147483647) / 2147483647), T = Float32Array.from({ length: 4096 }, f);
  const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), t = (p, q) => T[((p & 63) + (q & 63) * 64)]; return lerp(lerp(t(i, j), t(i + 1, j), a), lerp(t(i, j + 1), t(i + 1, j + 1), a), b); }, fb = (x, y) => ru(x, y) * 0.52 + ru(x * 2.1 + 9, y * 2.1) * 0.27 + ru(x * 4.3, y * 4.3 + 5) * 0.14 + ru(x * 9, y * 9) * 0.07;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x - n / 2) / (n / 2), dy = (y - n / 2) / (n / 2), e = Math.hypot(dx, dy), q = fb(x / 34, y / 34), o = fb(x / 52 + 20, y / 52 + 7), h = clamp01((0.98 - e * 1.02 + (q - 0.5) * 0.85) * 4.2) * clamp01((1 - e) * 9), agua = clamp01((o - 0.53) * 9) * clamp01((0.74 - e) * 5), z = (fb(x / 5, y / 5) - 0.5) * 38, i = (y * n + x) * 4;
    I.data[i] = lerp(84 + z, 70, agua); I.data[i + 1] = lerp(65 + z * 0.9, 68, agua); I.data[i + 2] = lerp(45 + z * 0.75, 64, agua); I.data[i + 3] = 240 * h;
  }
  g.putImageData(I, 0, 0); _barro = new THREE.CanvasTexture(c); _barro.colorSpace = THREE.SRGBColorSpace; _barro.anisotropy = 4; return _barro;
}
function charco(w, x, y0, z, R) {
  const g = new THREE.PlaneGeometry(R * 2, R * 2, 14, 14).rotateX(-Math.PI / 2), p = g.attributes.position, H = w.world.map.half - 1;
  for (let i = 0; i < p.count; i++) { const h = w.world.floor(clamp(x + p.getX(i), -H, H), clamp(z + p.getZ(i), -H, H)); p.setY(i, (Math.abs(h - y0) < 1.1 ? h - y0 : 0) + 0.06); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: pinturaBarro(), transparent: true, depthWrite: false, roughness: 0.3, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0 })); m.position.set(x, y0, z); m.receiveShadow = true; m.renderOrder = 1; w.group.add(m); return m;
}
function embarra(w, E, x, z, f) {
  const A = estado(w), y = w.world.floor(x, z), M = w.world.map; if (M.sea != null && !M.ice && y < M.sea) return; for (const B of A.barro) if (B.team === E.team && Math.hypot(B.x - x, B.z - z) < 1.4) { B.hasta = w.time + BARRO.dura; B.r = Math.max(B.r, BARRO.r * f); return; }
  if (A.barro.length >= BARRO.max) quitaBarro(A.barro.shift()); A.barro.push({ x, y, z, r: BARRO.r * f, team: E.team, desde: w.time, hasta: w.time + BARRO.dura, prox: 0, m: w._silent ? null : charco(w, x, y, z, BARRO.r * f * 1.25) });
}

/* ------------------------------------------------------------------ el golpe de agua */
function chorro(w, E, k) {
  const S = E.S, verde = k >= VERDE, f = verde ? 1 : lerp(0.18, 0.62, k / VERDE), A = estado(w); E.gasta(1); S.abre = 1; S.golpe = f; E.cd = 0.3; w.seOye(E, 55 + 25 * f);
  const C = { E, who: E.who, team: E.team, mio: E.mio, sk: E.mio ? 1 : w.niveles[E.team].dmg, t: 0, f, verde, ya: new Set(), o: new THREE.Vector3().copy(E.boca), d: new THREE.Vector3().copy(E.dir), L: LARGO, pf: new THREE.Vector3(), nf: new THREE.Vector3(), g: null, pego: false, gira: Math.random() * 6 }; A.chorros.push(C); if (!w._silent) C.g = columna(w);
  w.suena(verde ? 'ariete_sale' : 'ariete_poco', E.boca, E.mio, { level: 0.65 + 0.5 * f, maxDist: 190 }); w.patea(E, { sube: 0.018 + 0.03 * f, lado: r() * 0.008, rola: 0.05 * f, golpe: 0.5 + 0.9 * f, sacude: 0.12 + 0.22 * f });
  if (w.seMira(E.boca, 90)) for (let i = 0; i < 14 + 22 * f; i++) {          // la compuerta se abre y revienta agua para todos lados
    const a = Math.random() * 6.283, v = (2.5 + Math.random() * 5) * (0.5 + 0.5 * f); _w.copy(E.dir).multiplyScalar(4 + Math.random() * 12 * f); _w.x += Math.cos(a) * v * Math.abs(E.dir.z) + r(); _w.y += Math.sin(a) * v + 1; _w.z += Math.cos(a) * v * Math.abs(E.dir.x) + r();
    if (i % 3) w.nube(E.boca, { vel: _w, c: AGUA, s: 0.035 + Math.random() * 0.04, s1: 0.03, vida: 0.7, alfa: 0.95, tile: TILE.DROPLET, cae: 12, freno: 1, estira: 0.03, suave: 0.02 }); else w.nube(E.boca, { vel: _w.multiplyScalar(0.7), c: ESPUMA, s: 0.1, s1: 0.75, vida: 0.4, alfa: 0.55, tile: Math.random() < 0.4 ? TILE.MIST : null, cae: 4, freno: 2.6, suave: 0.05 });
  }
  // hidrosalto: el chorro contra el piso levanta al que tira
  if (E.mio && k >= 0.4 && E.mira.y < -0.5) {
    const T = w.toca(E.ojo, E.mira, 4.6, E.team); if (T.hit && T.normal.y > 0.5) { const M = w.player.movement, l = Math.hypot(E.mira.x, E.mira.z) || 1, h = Math.sqrt(Math.max(0, 1 - E.mira.y * E.mira.y)), q = f * (1 - 0.35 * clamp01((T.dist - 2) / 2.6)); M.cancelMantle?.(); M.velocity.y = Math.max(M.velocity.y * 0.3, 0) + 11.4 * q * (0.55 + 0.45 * -E.mira.y); M.velocity.x -= (E.mira.x / l) * h * 12 * q; M.velocity.z -= (E.mira.z / l) * h * 12 * q; M.grounded = M.character.grounded = false; S.vuelo = 1; w.player.addTrauma?.(0.2); w.suena('ariete_salto', null, true); }
  }
}
/** Lo que alcanza la columna mientras avanza. Cada uno recibe el golpe una sola vez, cuando le llega. */
function pega(w, C, lejos) {
  const s = C.who, f = C.f, E = C.E;
  for (const { t, d, c } of w.enCono(C.o, C.d, Math.min(lejos, C.L + 1), GRADOS, C.team)) {
    if (C.ya.has(t)) continue; C.ya.add(t); const q = f * (1 - 0.32 * (d / LARGO)); w.medio(t, _p); _d.copy(C.d).setY(0).normalize();
    if (esDron(t)) { w.lastima(s, t, 80 * f * C.sk, N, { dir: C.d }); if (t.alive) { t.vel.copy(C.d).multiplyScalar(20 * q); t.vel.y += 7 * q; t.apaga?.(1.6 * f); } salpica(w, _p, C.d, 8, 0.7); continue; }
    if (t.isVehicle) {
      if (t.def.fija) { const g = t.driver; if (C.verde && g && !g.isPlayer && d < 14) { w.exitVehicle(g); C.ya.add(g); tumba(w, C, g, _d, q); } continue; }
      salpica(w, _p, C.d, 14, 1.3);
      if (t.def.fly) { t.vel.addScaledVector(C.d, 9 * q); w.lastima(s, t, 70 * q * C.sk, N, { ignora: true }); }
      else if (!t.pesado) { t.speed *= 1 - 0.8 * q; if (t.turretYaw != null) t.turretYaw += (w.rnd() < 0.5 ? -1 : 1) * (0.5 + 0.6 * w.rnd()) * q; estado(w).carros.push({ v: t, x: _d.x * 8 * q, z: _d.z * 8 * q }); w.lastima(s, t, 60 * q * C.sk, N, { tipo: 'golpe', punto: _p, dir: C.d }); }
      else if (C.verde && d < 5) { w.lastima(s, t, 240 * C.sk, N, { tipo: 'golpe', punto: _p, dir: C.d }); if (t.turretYaw != null) t.turretYaw += (w.rnd() < 0.5 ? -1 : 1) * 0.35; w.suena('ariete_pared', _p, false); } continue;
    }
    tumba(w, C, t, _d, q); void c;
  }
  // fuego, humo y granadas que estén en el recorrido
  const enc = (x, y, z, R) => { const u = (x - C.o.x) * C.d.x + (y - C.o.y) * C.d.y + (z - C.o.z) * C.d.z; if (u < 0 || u > Math.min(lejos, C.L + 1)) return false; return Math.hypot(C.o.x + C.d.x * u - x, C.o.y + C.d.y * u - y, C.o.z + C.d.z * u - z) < R + u * 0.17; };
  for (const q of w.soldiers) if (q.fuego > 0 && !q.vehicle && q !== s && enc(q.pos.x, q.pos.y + 1, q.pos.z, 0.6)) { q.fuego = 0; vapor(w, _v.copy(q.pos).setY(q.pos.y + 1), 5); if (q.team === C.team && C.mio) { s.score += 25; w.note('Lo apagaste', '+25', q.name); } }
  for (const v of w.vehicles) if (v.alive && v.team === C.team && v.mal?.motor > 0 && !C.ya.has(v) && enc(v.pos.x, v.pos.y + 1.2, v.pos.z, v.def.hz + 0.6)) { C.ya.add(v); v.mal.motor = 0; vapor(w, _v.copy(v.pos).setY(v.pos.y + 1.6), 9); w.suena('ariete_apaga', _v, false, { maxDist: 60 }); if (C.mio) { s.score += 50; w.note('Motor apagado', '+50', v.name ?? ''); } }
  for (const F of w.fuegos) if (F.t < F.dura && enc(F.x, F.y + 0.3, F.z, F.r)) { F.t = 99; vapor(w, _v.set(F.x, F.y + 0.2, F.z), 5); w.suena('ariete_apaga', _v, false, { level: 0.6, maxDist: 50 }); }
  if (C.verde || f > 0.5) for (const h of w.humos) if (h.t < h.dur && enc(h.x, h.y + 1, h.z, h.r * 0.6)) h.t = h.dur;
  for (const p of w.projectiles) if (p.kind === 'granada' && p.team !== C.team && !C.ya.has(p) && enc(p.pos.x, p.pos.y, p.pos.z, 0.6)) { C.ya.add(p); p.vel.copy(C.d).multiplyScalar(22 * f); p.vel.y += 4; }
}
/** Lo levanta, lo lleva para atrás y lo deja en el piso. */
function tumba(w, C, t, dir, q) {
  if (t.vehicle) { if (!t.vehicle.def.fija || t.isPlayer) return; w.exitVehicle(t); } const v = lerp(8.5, 14, clamp01(q)) * (q < 0.6 ? 0.6 + q * 0.5 : 1), g = t.unico || t.jefe || t.caudillo || t.cls === 'martillo' ? 0.55 : 1;
  t.fuego = 0; if (t.emp) t.emp.x = t.emp.z = 0; if (t.isPlayer) { w.empuja(t, dir.x * v * 0.75, 4.2 * q, dir.z * v * 0.75); w.player.addKick?.(0.12 * q, r() * 0.1, r() * 0.25 * q); w.note('¡Un chorro a presión!', '', 'Te tumbó'); } else w.empuja(t, dir.x * v * g, (3.2 + 2.6 * q) * g, dir.z * v * g);
  w.aturde(t, (t.isPlayer ? 1.3 : 2.2) * q * g); w.medio(t, _a); w.lastima(C.who, t, 42 * q * C.sk, N, { punto: C.o, dir: C.d }); salpica(w, _a, C.d, 16, 1); w.suena('ariete_moja', _a, t.isPlayer, { maxDist: 80 }); if (!t.alive) return;
  if (!C.mio && C.who.esp === C.E) C.E.S.remata = w.time + 2.1 * q;      // el bot tumba y, mientras el otro se levanta, tira con lo suyo
  const A = estado(w), K = A.caen.find((k) => k.t === t) ?? {}; Object.assign(K, { t, V: t.view, C, x: dir.x, z: dir.z, desde: w.time, hasta: w.time + 2.2 * q * g, vuela: w.time + 0.9, q, dio: false }); if (!A.caen.includes(K)) A.caen.push(K);
}

function vapor(w, p, n) { if (w.seMira(p, 80)) for (let i = 0; i < n; i++) w.nube(p, { vel: _w.set(r() * 0.8, 1.6 + Math.random() * 1.4, r() * 0.8), c: [0.85, 0.87, 0.88], s: 0.3, s1: 1.7, vida: 1.4, alfa: 0.3 }); }
/** Agua que revienta contra algo. */
function salpica(w, p, d, n, k = 1) {
  if (!w.seMira(p, 110)) return;
  for (let i = 0; i < n; i++) { _w.set(r() * 5, 2 + Math.random() * 5, r() * 5).multiplyScalar(k).addScaledVector(d, -1 + Math.random() * 5 * k); if (i % 2) w.nube(p, { vel: _w, c: AGUA, s: 0.09 + Math.random() * 0.07, s1: 0.04, vida: 0.7, alfa: 0.95, tile: TILE.DROPLET, cae: 13, freno: 0.6, estira: 0.03, suave: 0.05 }); else w.nube(p, { vel: _w.multiplyScalar(0.55), c: ESPUMA, s: 0.35 * k, s1: 1.8 * k, vida: 0.6, alfa: 0.6, suave: 0.12, tile: i % 4 ? TILE.MIST : null, cae: 5, freno: 2 }); }
}

export default {
  n: N, d: 'Un chorro que tumba al que tenga adelante, apaga el fuego y deja barro.', como: 'Mantené para juntar presión y soltá en lo verde. Contra el piso, te hace saltar.', tiros: 12, unidad: 'cargas',
  def: { vel: 0.86, hipPos: [0.195, -0.285, -0.36], hipRot: [-0.02, 0.12, -0.06], adsFov: 0.86, recoil: { kickBack: 0.05, kickUp: 0.02, roll: 0.03, pitch: 0.012, freq: 6 } },
  mira: { tipo: 'arco', carga: true, lejos: LARGO },
  bot: {
    de: 0, a: 19, busca: 25, veh: 1, drones: true, error: 0.03, quiere(w, E, T, d) { const S = E.S; if (E.carga > 0.05 || S.abre > 0) return true; if (d > 5.5 && (w.time < (S.remata ?? 0) || (T.isVehicle && !esDron(T) && T.pesado))) return false; if (E.cd > 0.2) return false; if (!(S.vioT > w.time && S.vioT < w.time + 1)) { S.vioT = w.time + 0.2; S.vio = w.seVen(E.ojo, w.medio(T, _v)); } return S.vio; },      // mientras no lo tenga limpio, sigue con el fusil
    gatillo(w, E, T, d, dt) { const S = E.S; S.meta ??= 0.78 + w.rnd() * 0.14; if (E.cd > 0) return false; if (E.carga < S.meta) return true; w.medio(T, _v); const bien = d < 19.5 && _w.copy(_v).sub(E.ojo).normalize().dot(E.mira) > 0.988 && w.seVen(E.ojo, _v); if (bien || S.sobre > 0.38) { S.meta = null; S.espera = 0.4 + w.rnd() * 0.6; return false; } return true; },
  },
  sonidos: {
    ariete_verde: [{ golpe: [[1320, 34, 0.7, 0.12], [2640, 40, 0.3, 0.08]], n: 5 }],
    ariete_sale: { eco: 0.6, capas: [{ onda: 'sine', f: 120, f1: 30, n: 1.2, a: 0.001, d: 0.42 }, { ruido: 'brown', tipo: 'lowpass', f: 2400, f1: 260, n: 1.2, a: 0.006, d: 0.6 }, { ruido: 'white', f: 5200, f1: 1300, q: 0.5, n: 0.9, a: 0.004, d: 0.5 }, { golpe: [[260, 11, 0.8, 0.14], [740, 18, 0.4, 0.08]], n: 12 }, { ruido: 'pink', tipo: 'highpass', f: 3200, f1: 1800, n: 0.45, a: 0.05, d: 0.75, t: 0.18 }] },
    ariete_poco: [{ ruido: 'pink', f: 2400, f1: 700, q: 0.6, n: 0.8, a: 0.006, d: 0.3 }, { onda: 'sine', f: 110, f1: 45, n: 0.6, a: 0.001, d: 0.18 }, { golpe: [[300, 12, 0.6, 0.08]], n: 8 }],
    ariete_pega: { eco: 0.5, capas: [{ ruido: 'brown', tipo: 'lowpass', f: 1700, f1: 240, n: 1, a: 0.003, d: 0.4 }, { ruido: 'white', f: 3400, f1: 1500, q: 0.6, n: 0.7, a: 0.006, d: 0.42 }, { onda: 'sine', f: 90, f1: 40, n: 0.6, a: 0.001, d: 0.18 }] },
    ariete_moja: [{ ruido: 'pink', f: 1500, f1: 500, q: 0.7, n: 1, a: 0.002, d: 0.24 }, { onda: 'sine', f: 95, f1: 40, n: 0.8, a: 0.001, d: 0.16 }, { ruido: 'white', tipo: 'highpass', f: 3600, n: 0.35, a: 0.01, d: 0.3 }],
    ariete_pared: [{ onda: 'sine', f: 82, f1: 30, n: 1.1, a: 0.001, d: 0.2 }, { ruido: 'brown', tipo: 'lowpass', f: 1300, f1: 220, n: 1, a: 0.001, d: 0.2 }, { golpe: [[150, 7, 0.8, 0.1], [390, 10, 0.4, 0.07]], n: 12 }],
    ariete_ventea: [{ ruido: 'white', f: 3100, f1: 1700, q: 0.7, n: 1, a: 0.004, d: 0.95 }, { onda: 'sine', f: 1900, f1: 900, n: 0.16, a: 0.01, d: 0.7 }, { golpe: [[620, 22, 0.8, 0.12], [1540, 28, 0.4, 0.08]], n: 10 }],
    ariete_cierra: [{ golpe: [[340, 14, 0.9, 0.1], [1010, 20, 0.45, 0.06], [2300, 24, 0.2, 0.04]], n: 12 }, { ruido: 'pink', f: 700, f1: 300, n: 0.3, a: 0.002, d: 0.12 }],
    ariete_salto: [{ ruido: 'pink', f: 500, f1: 1900, q: 0.8, n: 0.8, a: 0.05, d: 0.45 }, { onda: 'sine', f: 70, f1: 130, n: 0.6, a: 0.02, d: 0.25 }],
    ariete_apaga: [{ ruido: 'white', tipo: 'highpass', f: 2400, f1: 4200, n: 0.6, a: 0.02, d: 0.6 }],
    ariete_llena: [{ onda: 'sine', f: 210, f1: 480, n: 0.5, a: 0.02, d: 0.16 }, { onda: 'sine', f: 260, f1: 620, n: 0.4, a: 0.02, d: 0.16, t: 0.13 }, { ruido: 'pink', tipo: 'lowpass', f: 900, n: 0.4, a: 0.05, d: 0.35 }],
  },

  agarra(w, E) { Object.assign(E.S, { sobre: 0, abre: 0, golpe: 0, ag: 2.2, agv: 0, alza: 0, venteo: 0, vuelo: 0, llena: 0, meta: null, espera: 0, verde: false }); },
  guarda(w, E) { for (const o of [...(E.piezas.compuerta ?? []), ...(E.piezas.aguja ?? [])]) { o.position.copy(o.userData.p0); o.rotation.copy(o.userData.r0); } },
  ocupada: (E) => (!!E.gatillo && E.carga > 0) || E.S.abre > 0,      // que salga entero el último chorro

  paso(w, E, dt, animate) {
    const S = E.S, s = E.who; E.aviso = null; S.venteo = Math.max(0, S.venteo - dt);
    if (E.suelta) { const k = E.mio && !E.enMano ? 0 : E.carga; E.carga = 0; S.sobre = 0; if (S.espera) { E.cd = S.espera; S.espera = 0; } if (k > 0.14 && E.tiros > 0) { const cd = E.cd; chorro(w, E, k); E.cd = Math.max(E.cd, cd); } }
    else if (E.gatillo && E.tiros > 0 && E.cd <= 0 && !S.nada) {
      E.carga = Math.min(1, E.carga + dt / CARGA); if (E.carga >= 1) S.sobre += dt; const verde = E.carga >= VERDE; if (verde && !S.verde) { if (E.mio) w.suena('ariete_verde', null, true, { level: 0.6 }); } S.verde = verde; s.tiroT = w.time; if (E.mio && E.tic(dt, 12, 'vib')) w.patea(E, { sube: r() * 0.0009 * E.carga, lado: r() * 0.0009 * E.carga, rola: r() * 0.004 * E.carga, golpe: 0.02 });
      if (S.sobre > PASA) { E.gasta(1); E.carga = S.sobre = 0; S.venteo = 1; S.nada = true; S.golpe = 0.5; w.suena('ariete_ventea', E.boca, E.mio, { maxDist: 120 }); w.patea(E, { sube: -0.02, lado: r() * 0.03, rola: 0.08, golpe: 0.7, sacude: 0.25 }); } if (E.mio) E.aviso = S.sobre > 0.12 ? 'Se pasa' : verde ? '¡Soltá!' : null;
    }
    if (!E.gatillo) { S.nada = S.verde = false; if (E.carga > 0 && !E.suelta) E.carga = 0; } if (E.mio && S.venteo > 0) E.aviso = 'Se venteó la carga';
    // con los pies en el agua, la bomba carga sola
    const M = w.world.map; if (M.sea != null && !M.ice && E.tiros < E.max && !E.gatillo && s.pos.y < M.sea - 0.05 && w.world.floor(s.pos.x, s.pos.z) < M.sea - 0.05) { S.llena += dt; if (E.mio) E.aviso = 'Cargando agua'; if (S.llena > 1.5) { S.llena = 0; E.tiros = Math.min(E.max, E.tiros + 1); w.suena('ariete_llena', E.boca, E.mio, { level: 0.6, maxDist: 25 }); } } else S.llena = 0;
    if (E.mio && S.vuelo) { const m = w.player.movement; S.vuelo += dt; if (m.grounded && S.vuelo > 1.15) S.vuelo = 0; else if (m.velocity.y < -12.5) m.velocity.y = -12.5; }
    S.abre = Math.max(0, S.abre - dt / 0.5); const alza = S.abre > 0 ? Math.min(1, (1 - S.abre) * 14) * (S.abre < 0.12 ? S.abre / 0.12 : 1) : 0; if (S.alza > 0.5 && alza <= 0.5) { w.suena('ariete_cierra', E.boca, E.mio, { level: 0.6, maxDist: 40 }); S.golpe = Math.max(S.golpe, 0.3); } S.alza = alza; S.golpe = damp(S.golpe, 0, 7, dt);
    const P = E.pose, c = E.carga, t = E.t; P.p[0] = Math.sin(t * 73) * 0.0016 * c; P.p[1] = Math.sin(t * 91) * 0.0018 * c - S.golpe * 0.01; P.p[2] = damp(P.p[2], S.golpe * 0.09 + c * 0.018, 22, dt); P.r[0] = damp(P.r[0], S.golpe * 0.1 - c * 0.02, 18, dt); P.r[2] = Math.sin(t * 57) * 0.004 * c;
  },

  vista(w, E, dt, P) {
    const S = E.S, c = E.carga, pos = E.mio ? null : E.boca;
    // la aguja: sin presión a la izquierda, verde de −0.35 a −1.35, y de ahí al rojo; con inercia, como las de verdad
    const meta = S.sobre > 0 ? lerp(-1.35, -2.15, clamp01(S.sobre / PASA)) : c < VERDE ? lerp(2.2, -0.35, c / VERDE) : lerp(-0.35, -1.35, (c - VERDE) / (1 - VERDE)); S.agv += ((meta - S.ag) * 240 - S.agv * 20) * dt; S.ag = clamp(S.ag + S.agv * dt, -2.3, 2.3); if (!(Math.abs(S.ag) < 3)) { S.ag = 2.2; S.agv = 0; }
    for (const o of P.aguja ?? []) o.rotation.z = o.userData.r0.z + S.ag + r() * 0.03 * c; for (const o of P.compuerta ?? []) { o.position.y = o.userData.p0.y + S.alza * 0.13 + (c > 0.05 ? Math.abs(r()) * 0.006 * c : 0); o.position.x = o.userData.p0.x + r() * 0.0016 * c; }
    if (c > 0.02) { w.bucle(E.id, SILBA, 0.3 + 0.7 * c, pos, 0.5 + 0.85 * c + S.sobre * 0.5, 60); if (c > 0.3) w.bucle(E.id + 't', TIEMBLA, 0.45 * c, pos, 0.8 + 0.5 * c, 40); } if (S.venteo > 0.05) w.bucle(E.id + 'v', VENTEA, 0.8 * S.venteo, pos, 1, 70);
    if (E.moch && E.g?.visible && E.g.position.distanceToSquared(w.ctx.camera.position) < 900) { const A = E.F.puntos.mangueras, B = E.F.puntos.mochila; E.moch.updateMatrixWorld(true); for (let i = 0; i < 2; i++) { _a.fromArray(A[i]).applyMatrix4(E.g.matrixWorld); _b.fromArray(B[i]).applyMatrix4(E.moch.matrixWorld); w.cinta(E.id + 'm' + i, _a, _b, { firme: true, ancho: 0.034, color: 0x2b2f31, comba: 0.1 }); } }
    if (!w.seMira(E.boca, 80)) return;
    if (c > 0.08) for (let n = E.tic(dt, 8 + 34 * c, 'got'); n > 0; n--) {          // chorritos que se escapan por los bordes de la compuerta
      const a = Math.random() * 6.283; _w.copy(E.dir).multiplyScalar(1 + 2.5 * c); _w.x += Math.cos(a) * (0.8 + 2 * c); _w.y += Math.sin(a) * (0.8 + 2 * c); _w.z += r() * (0.5 + c); w.nube(E.boca, { vel: _w, c: ESPUMA, s: 0.04 + 0.03 * c, s1: 0.03, vida: 0.45, alfa: 0.95, tile: TILE.DROPLET, cae: 9, freno: 0.8, estira: 0.03, suave: 0.02 }); if (Math.random() < 0.45 * c) w.nube(E.boca, { vel: _w.multiplyScalar(0.5), c: ESPUMA, s: 0.08, s1: 0.4, vida: 0.45, alfa: 0.45, tile: TILE.MIST, cae: 1.5, suave: 0.03 });
    }
    if (S.venteo > 0.2) for (let n = E.tic(dt, 210 * S.venteo, 'ven'); n > 0; n--) { _a.copy(E.boca).addScaledVector(E.dir, E.mio ? 0.12 : -0.2); _a.y += E.mio ? 0.04 : 0.14; _w.set(r() * 1.5, 7 + Math.random() * 6, r() * 1.5).multiplyScalar(0.4 + 0.6 * S.venteo); const q = Math.random(); if (E.mio) _w.multiplyScalar(0.12 + Math.random() * 0.4).addScaledVector(E.dir, 1 + Math.random() * 3); if (q < 0.55) w.nube(_a, { vel: _w, c: ESPUMA, s: 0.09, s1: 1.1, vida: 0.75, alfa: 0.5, tile: q < 0.2 ? TILE.MIST : null, cae: 9, freno: 0.9, suave: 0.04 }); else w.nube(_a, { vel: _w, c: AGUA, s: 0.05, s1: 0.04, vida: 0.95, alfa: 0.95, tile: TILE.DROPLET, cae: 13, freno: 0.4, estira: 0.03, suave: 0.03 }); }
    if (S.alza > 0.1 && S.abre < 0.3 && E.tic(dt, 40, 'chr')) w.nube(E.boca, { vel: _w.copy(E.dir).multiplyScalar(2.5).add({ x: r() * 0.5, y: r() * 0.5, z: r() * 0.5 }), c: AGUA, s: 0.06, s1: 0.04, vida: 0.6, alfa: 0.95, tile: TILE.DROPLET, cae: 10, freno: 0.3, suave: 0.02 });
  },

  /** Las columnas en el aire, los tumbados, los charcos y los vehículos que se corrieron. */
  siempre(w, dt, animate) {
    const A = w._ariete; if (!A) return; if (A.esp !== w.esp) { estado(w); return; }
    for (let i = A.chorros.length - 1; i >= 0; i--) {
      const C = A.chorros[i], E = C.E; C.t += dt; const vivo = C.t < SOPLA && C.who.esp === E && C.who.alive; if (vivo) { C.o.copy(E.boca); C.d.lerp(E.dir, 1 - Math.exp(-14 * dt)).normalize(); } else C.cola = (C.cola ?? 0) + dt * FRENTE;
      const T = w.toca(C.o, C.d, LARGO * (0.55 + 0.45 * C.f), C.team), pared = T.hit && (!T.t || (T.t.isVehicle && !esDron(T.t))), L = (C.L = pared ? T.dist : LARGO * (0.55 + 0.45 * C.f)), fr = Math.min(L, C.t * FRENTE), cola = Math.min(fr, C.cola ?? 0); _p.copy(pared ? T.punto : _v.copy(C.o).addScaledVector(C.d, L)); _b.copy(pared ? T.normal : _w.set(0, 1, 0));
      if (C.t < SOPLA + 0.1) { C.pf.copy(_p); C.nf.copy(_b); pega(w, C, fr >= L - 0.05 ? L + 4 : fr + 0.6); _p.copy(C.pf); _b.copy(C.nf); }
      if (fr >= L - 0.05) { const y = w.world.floor(_p.x, _p.z); if (!C.pego) { C.pego = true; w.suena('ariete_pega', _p, false, { level: 0.6 + 0.5 * C.f, maxDist: 130 }); if (C.f > 0.45 && Math.abs(_p.y - y) < 3.2) embarra(w, E, _p.x + _b.x * 0.8, _p.z + _b.z * 0.8, 0.6 + 0.4 * C.f); }
        if (animate && w.seMira(_p, 120)) for (let n = Math.min(5, Math.ceil(330 * dt * C.f)); n > 0 && cola < fr; n--) {
          _w.copy(_b).multiplyScalar(2 + Math.random() * 7 * C.f).add({ x: r() * 6, y: Math.random() * 6 * C.f + 1.5, z: r() * 6 }); _a.copy(_p).addScaledVector(_b, 0.12).add(_v.set(r() * 1.1, r() * 0.6, r() * 1.1)); const q = Math.random();
          if (q < 0.42) w.nube(_a, { vel: _w, c: ESPUMA, s: 0.45, s1: 1.4 + 2.2 * C.f * Math.random(), vida: 0.75, alfa: 0.6, tile: q < 0.32 ? TILE.MIST : null, cae: 8, freno: 1.8, suave: 0.12 }); else if (q < 0.76) w.nube(_a, { vel: _w.multiplyScalar(1.25), c: AGUA, s: 0.08 + Math.random() * 0.06, s1: 0.05, vida: 1, alfa: 0.95, tile: TILE.DROPLET, cae: 14, freno: 0.4, estira: 0.035, suave: 0.04 });
          else if (q < 0.92) w.nube(_a, { vel: _w.multiplyScalar(0.9), c: LODO, s: 0.13, s1: 0.09, vida: 0.9, alfa: 0.95, tile: TILE.CHIP, cae: 14, freno: 0.5, suave: 0.04 }); else w.nube(_a, { vel: _w.multiplyScalar(0.3), c: ESPUMA, s: 0.8, s1: 3.6, vida: 1.7, alfa: 0.24, cae: 0.2 });
        } }
      if (animate && w.seMira(C.o, 130)) {
        if (vivo) for (let n = Math.min(C.mio ? 9 : 6, Math.ceil((C.mio ? 900 : 620) * dt * (0.35 + 0.65 * C.f))); n > 0; n--) {          // el cuerpo: agua pulverizada que sale de la boca y se abre con el cono
          const vel = FRENTE * (0.62 + Math.random() * 0.42), ancho = Math.random() < 0.3 ? 2.6 : 1, ab = vel * 0.13 * ancho, a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * ab, vida = Math.min(0.62 / ancho, (L + 1) / vel), k = Math.random(); _w.copy(C.d).multiplyScalar(vel); _w.x += Math.cos(a) * q; _w.y += Math.sin(a) * q; _w.z += Math.cos(a + 1.7) * q; _a.copy(C.o).addScaledVector(C.d, Math.random() * vel * dt);
          if (k < 0.4) w.nube(_a, { vel: _w, c: ESPUMA, s: 0.13, s1: (1.2 + 1.8 * C.f * Math.random()) / ancho, vida, alfa: C.mio ? 0.55 : 0.8, tile: k < 0.3 ? TILE.MIST : null, cae: 3, freno: 0.35, suave: 0.12 });
          else if (k < 0.5) w.destello(_a, { vel: _w, c: [0.7, 0.9, 1], k: 0.9, s: 0.14, s1: 1.5 / ancho, vida, tile: TILE.MIST, freno: 0.35, cae: 3, alfa: 0.7 });
          else if (k < (C.mio ? 0.72 : 0.86)) w.nube(_a, { vel: _w, c: AGUA, s: 0.05 + Math.random() * 0.06, s1: 0.09 + Math.random() * 0.1, vida: vida * 1.5, alfa: 0.95, tile: TILE.DROPLET, cae: 10, freno: 0.5, estira: 0.035, suave: 0.04 });
          else w.destello(_a, { vel: _w, c: [0.75, 0.92, 1], k: C.mio ? 2.6 : 1.5, s: C.mio ? 0.085 : 0.05, s1: 0.03, vida, tile: TILE.STREAK, estira: 0.05, freno: 0.3, cae: 8, gira: false });
        }
        if (cola < fr) for (let n = Math.min(4, Math.ceil(300 * dt * C.f)); n > 0; n--) {          // lo que se le desprende por el camino, y el piso que salta donde roza
          const u = lerp(cola, fr, Math.random()), ab = 0.1 + u * 0.12; _a.copy(C.o).addScaledVector(C.d, u); _a.x += r() * ab; _a.y += r() * ab; _a.z += r() * ab; const y = w.world.floor(_a.x, _a.z), roza = _a.y - y < 0.35 && _a.y - y > -1; if (roza) _a.y = y + 0.05; _w.copy(C.d).multiplyScalar(FRENTE * (0.12 + Math.random() * 0.3)); _w.x += r() * 3.5; _w.y += roza ? 2.5 + Math.random() * 3.5 : r() * 3 + 1; _w.z += r() * 3.5; const q = Math.random();
          if (roza && q < 0.4) w.nube(_a, { vel: _w.multiplyScalar(0.7), c: LODO, s: 0.09, s1: 0.06, vida: 0.7, alfa: 0.95, tile: TILE.CHIP, cae: 14, freno: 0.6, suave: 0.03 }); else if (q < 0.7) w.nube(_a, { vel: _w, c: AGUA, s: 0.06 + Math.random() * 0.06, s1: 0.05, vida: 0.75, alfa: 0.95, tile: TILE.DROPLET, cae: 13, freno: 0.7, estira: 0.03, suave: 0.04 }); else w.nube(_a, { vel: _w.multiplyScalar(0.5), c: ESPUMA, s: 0.25 + u * 0.03, s1: 0.9 + u * 0.08, vida: 0.55, alfa: 0.38, tile: Math.random() < 0.75 ? TILE.MIST : null, cae: 6, freno: 2.2, suave: 0.12 });
        }
        if (!vivo && !C.niebla) { C.niebla = true; for (let i = 0; i < 6 + 10 * C.f; i++) { const u = Math.random() * L; _a.copy(C.o).addScaledVector(C.d, u); w.nube(_a, { vel: _w.copy(C.d).multiplyScalar(1.5 + Math.random() * 2).add({ x: r() * 0.7, y: 0.3 + r() * 0.3, z: r() * 0.7 }), c: ESPUMA, s: 0.4 + u * 0.05, s1: 1.6 + u * 0.12, vida: 1.7, alfa: 0.2, cae: 0.25, freno: 1.2 }); } }          // la niebla que queda colgada
      }
      if (C.g) { const l = fr - cola, G = C.g, ap = clamp01(1 - (C.cola ?? 0) / (L + 3)); G.visible = l > 0.15; G.position.copy(C.o).addScaledVector(C.d, cola); G.quaternion.setFromUnitVectors(ADEL, C.d); G.scale.set(1, 1, Math.max(0.1, l)); const g = tubo(cola > 0 ? 2 : C.mio ? 1 : 0); for (const o of G.userData.capas) { if (o.geometry !== g) o.geometry = g; const u = o.userData, an = (0.17 + (cola + l) * (C.mio ? 0.072 : 0.115)) * u.an * (0.6 + 0.4 * C.f);      // el que tira la mira a lo largo: más fina, para que no parezca una burbuja
        o.scale.set(an, an, 1); o.rotation.z = C.gira + C.t * u.vel * 3; o.material.map.offset.y = (o.material.map.offset.y - dt * 3.4 * u.vel) % 1; o.material.map.repeat.y = Math.max(0.5, l * 0.16); o.material.opacity = u.op * ap * (0.55 + 0.45 * C.f); o.material.emissiveIntensity = C.mio ? 1.25 : 0.85; } }
      if ((C.cola ?? 0) > L + 2 || C.t > 1.6) { quitaColumna(C); A.chorros.splice(i, 1); }
    }
    for (let i = A.caen.length - 1; i >= 0; i--) {
      const K = A.caen[i], t = K.t, e = t.emp; if (!t.alive || t.vehicle || w.time > K.hasta + 0.35) { A.caen.splice(i, 1); continue; }
      // si en el viaje da contra una pared, la pared pega más que el agua
      const m = t.isPlayer ? w.player.movement.velocity : e, vx = m?.x ?? 0, vz = m?.z ?? 0, v = Math.max(0, vx * K.x + vz * K.z); if (!K.dio && w.time < K.vuela && (K.ult ?? 0) > 5 && K.q > 0.5) { w.medio(t, _p); _d.set(K.x, 0, K.z); const h = w.phys.raycast(_p, _d, 2.1, w.phys.MASK.WORLD); if (h.hit && Math.abs(h.normal.y) < 0.75 && (h.distance < 1.15 || v < K.ult * 0.45)) { K.dio = true; const p = _a.copy(h.point); w.lastima(K.C.who, t, 50 * K.C.sk, N, { punto: K.C.o }); w.suena('ariete_pared', p, t.isPlayer, { maxDist: 90 }); if (t.isPlayer) w.player.addTrauma?.(0.4); if (w.seMira(p, 80)) { salpica(w, p, _d.negate(), 10, 0.8); for (let j = 0; j < 6; j++) w.nube(p, { vel: _w.set(r() * 2, r() + 1, r() * 2), c: [0.5, 0.48, 0.45], s: 0.2, s1: 1.4, vida: 1, alfa: 0.4 }); } if (e) e.x = e.z = 0; if (!t.alive) { A.caen.splice(i, 1); continue; } } } K.ult = Math.max(v, (K.ult ?? 99) * (v > 1 ? 0.9 : 0.5));
      if (t.isPlayer || !t.view?.mesh) continue; t.vel.x *= 0.2; t.vel.z *= 0.2; t.frenaT = Math.max(t.frenaT ?? 0, w.time + 0.2); const u = w.time - K.desde, falta = K.hasta - w.time, k = 1.38 * Math.min(1, K.q * 1.1) * Math.min(1, (u / 0.28) ** 1.5) * clamp01((falta + 0.35) / 0.45), y = Math.sin(k) * 0.16; _d.set(K.z, 0, -K.x); // eje: el cuerpo se va para atrás
      if (animate && !t.animAcc) { t.view.mesh.quaternion.premultiply(_q.setFromAxisAngle(_d, k)); t.view.mesh.position.y += y; } if (k > 0.7) { const lx = K.x * Math.sin(k), lz = K.z * Math.sin(k), ly = Math.cos(k); t.cBody.setSegment(t.pos.x, t.pos.y + 1.05, t.pos.z, t.pos.x + lx * 1.2, t.pos.y + 0.3 + ly * 1.2, t.pos.z + lz * 1.2, 0.36); t.cHead.setSphere(t.pos.x + lx * 1.6, t.pos.y + 0.22 + ly * 1.6, t.pos.z + lz * 1.6, 0.17); }
      if (animate && u < 1 && Math.random() < dt * 40 && w.seMira(t.pos, 70)) w.nube(_p.copy(t.pos).setY(t.pos.y + 0.6), { vel: _w.set(r() * 1.5, 1 + r(), r() * 1.5), c: AGUA, s: 0.06, s1: 0.03, vida: 0.6, alfa: 0.9, tile: TILE.DROPLET, cae: 11 });
    }
    for (let i = A.carros.length - 1; i >= 0; i--) { const X = A.carros[i], v = X.v, x = v.pos.x + X.x * dt, z = v.pos.z + X.z * dt; if (!v.alive || Math.hypot(X.x, X.z) < 0.4) { A.carros.splice(i, 1); continue; } if (v._free?.(x, z, v.yaw)) { v.pos.x = x; v.pos.z = z; } const f = Math.exp(-3.2 * dt); X.x *= f; X.z *= f; }
    for (let i = A.barro.length - 1; i >= 0; i--) {
      const B = A.barro[i], q = B.hasta - w.time; if (q <= 0) { quitaBarro(B); A.barro.splice(i, 1); continue; } if (B.m) B.m.material.opacity = Math.min(1, (w.time - B.desde) * 2.4) * clamp01(q / 2.5);
      if ((B.prox -= dt) > 0) continue; B.prox = 0.2; for (const s of w.soldiers) if (s.alive && s.team !== B.team && !s.vehicle && Math.hypot(s.pos.x - B.x, s.pos.z - B.z) < B.r && Math.abs(s.pos.y - B.y) < 1.6) { s.lodoT = Math.max(s.lodoT ?? 0, w.time + 0.45); if (s.vel && Math.hypot(s.vel.x, s.vel.z) > 1 && w.seMira(s.pos, 60)) w.nube(_p.copy(s.pos).setY(s.pos.y + 0.08), { vel: _w.set(r() * 1.2, 1.6, r() * 1.2), c: LODO, s: 0.1, s1: 0.07, vida: 0.5, alfa: 0.95, tile: TILE.CHIP, cae: 10 }); }
      for (const v of w.vehicles) if (v.alive && v.team !== B.team && !v.def.fly && !v.def.fija && Math.hypot(v.pos.x - B.x, v.pos.z - B.z) < B.r + 1) { v.lodoT = Math.max(v.lodoT ?? 0, w.time + 0.45); if (Math.abs(v.speed) > v.def.speed * 0.45) v.speed *= 0.62; }
    }
  },
};
