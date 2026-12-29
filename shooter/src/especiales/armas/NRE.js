import * as THREE from 'three';
import { TILE, clamp01, damp } from '../ayuda.js';

/**
 * FULMINATA — la lanza de la Legión del Rayo. Se aprieta y las tres bobinas se encienden una atrás de otra; con la tercera el rayo sale solo, elige al que esté más
 * cerca de la mira y salta a los que tenga al lado. Los deja sacudidos. A un vehículo casi no lo lastima, pero le corta la corriente: motor, torreta y armas.
 */
const N = 'Fulminata', CARGA = 0.75, ESPERA = 0.55, LEJOS = 36, CONO = 11, DANO = [88, 62, 44, 30, 22], CORTE = 4, RESPIRO = [2.5, 6];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _w = new THREE.Vector3(), PISO = new THREE.Vector3(0, 1, 0), ABAJO = new THREE.Vector3(0, -1, 0);
const r = () => (Math.random() - 0.5) * 2, LILA = [0.62, 0.66, 1], LUZ = [0.46, 0.5, 1], CELESTE = [0.55, 0.8, 1];
/* zumbido de las bobinas y crepitar de lo que quedó cargado */
const ZUMBA = { osc: [{ t: 'sawtooth', f: 74, g: 0.1 }, { t: 'square', f: 148.6, g: 0.05 }, { t: 'sine', f: 890, g: 0.05 }, { t: 'sine', f: 1343, g: 0.03 }], lp: 2100, ruido: { tipo: 'bandpass', f: 3300, q: 1.4, g: 0.06 }, am: { f: 31, k: 0.35 } };
const CREPITA = { ruido: [{ tipo: 'highpass', f: 2600, q: 0.7, g: 0.3 }, { tipo: 'bandpass', f: 900, q: 2, g: 0.16 }], osc: [{ t: 'square', f: 100, g: 0.05 }], lp: 1800, am: { f: 27, k: 1, t: 'square' } };
const saltito = (t, f) => ({ ruido: 'white', f, f1: f * 0.6, q: 1.6, n: 0.8, a: 0.0006, d: 0.022, t });

/* ------------------------------------------------------------ lo que brilla en el arma */
let _aro = null, _zig = null;
const aro = () => (_aro ??= new THREE.TorusGeometry(0.0475, 0.0085, 10, 40));
/** Chispa quebrada de un centímetro y medio de alto que va de una bobina a la punta. */
const zigzag = () => {
  if (_zig) return _zig; const P = [], I = [], n = 11; for (let i = 0; i < n; i++) { const e = Math.sin((Math.PI * i) / (n - 1)), x = (((i * 7919) % 13) / 13 - 0.5) * 0.034 * e, y = (((i * 104729) % 17) / 17 - 0.5) * 0.034 * e; P.push(x - 0.0014, y, -i / (n - 1), x + 0.0014, y + 0.001, -i / (n - 1)); if (i) { const j = i * 2; I.push(j - 2, j - 1, j, j - 1, j + 1, j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return (_zig = g);
};
/** Suma luz sin tocar el alfa: el arma en la mano se compone aparte y si no quedaría un fondo negro. */
const brillo = () => new THREE.MeshBasicMaterial({ color: 0, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const suelto = (o) => { o.userData.owNoShadow = o.userData.owNoPrepass = true; o.frustumCulled = false; o.castShadow = false; o.renderOrder = 5; return o; };

/* ------------------------------------------------------------------ el rayo */
/** Los que alcanza: el primero es el más cercano a la mira, los otros se van pasando la corriente. Llena `L` con { t, p }. */
function cadena(w, E, L) {
  L.length = 0; const llueve = !!w.world.lluvia, saltos = llueve ? 4 : 3, R = llueve ? 8 : 6.5; let b = null, bs = 1e9;
  for (const q of w.enCono(E.ojo, E.mira, LEJOS, CONO, E.team)) {
    const T = q.t, vacio = T.isVehicle && !T.dron && !T.viva; let s = Math.acos(Math.min(1, q.c)) * 57.3 + q.d * 0.07 + (vacio ? 9 : 0);
    if (!E.mio) { if (T === E.blanco) s -= 1.5; if (T.pesado && !vacio) s += campo(w).quietos.some((x) => x.v === T) ? 5 : -3; w.porEnemigo(E.team, (o, p) => { if (o !== T && p.distanceTo(T.pos) < R + 1) s -= 1.4; }); }
    if (s < bs) { bs = s; b = T; }
  }
  if (b) L.push({ t: b, p: w.medio(b, new THREE.Vector3()) });
  else { const T = w.toca(E.ojo, E.mira, LEJOS, E.team); L.push({ t: null, p: T.punto.clone(), n: T.hit ? T.normal.clone() : null }); if (!T.hit) return L; }
  for (let k = 0; k < saltos; k++) {
    const u = L[L.length - 1]; let m = null, md = b ? R : R * 0.7; _q.copy(u.p); if (u.n) _q.addScaledVector(u.n, 0.3);
    w.porEnemigo(E.team, (o, p) => { if ((o.isVehicle && !o.dron && !o.viva) || L.some((x) => x.t === o)) return; const d = p.distanceTo(_q) - (o.isVehicle && !o.dron ? o.def.hz * 0.75 : 0); if (d < md && w.seVen(_q, p)) { md = d; m = o; } });
    if (!m) break; L.push({ t: m, p: w.medio(m, new THREE.Vector3()) });
  }
  return L;
}
/** Lo que queda en el campo: rayos que se apagan, gente sacudida y vehículos sin corriente. Se vacía con la batalla. */
const campo = (w) => { if (w._fulmina?.esp !== w.esp) { for (const q of w._fulmina?.quietos ?? []) if (q.v.update === dormido) delete q.v.update; w._fulmina = { esp: w.esp, arcos: [], tocados: [], quietos: [], n: 0 }; } return w._fulmina; };

/** Lo que dice la marca de un vehículo que ya recibió: apagado, o recién prendido y todavía a salvo. */
/** Un dron en el aire. (Un soldado también tiene `dron`: el suyo.) */
const esDron = (t) => t.isVehicle && t.dron;
const sinLuz = (w, t) => { if (!t.isVehicle || t.dron) return undefined; const q = w._fulmina?.quietos.find((x) => x.v === t); return !q ? undefined : q.vuelve ? 'recién vuelve' : 'apagado'; };
/** Un vehículo sin corriente: rueda hasta parar, la torreta no gira y no sale un tiro. Los que vuelan se vienen abajo. */
function dormido(dt) {
  const c = this.ctrl, A = this.art; c.fwd = c.steer = c.side = 0; c.fire = c.alt = false; this.override = null; this.cdMg = Math.max(this.cdMg, 0.25); this.cdShell = Math.max(this.cdShell, 0.25); if (this.cdK != null) this.cdK = Math.max(this.cdK, 0.25);
  if (this.def.avion) this.gas = 0.15; else if (this.def.fly) c.up = -0.6; else { c.aimYaw = this.turretYaw; c.aimPitch = this.gunPitch; }
  if (A) { A.ctrl.fire = false; A.ctrl.aimYaw = A.yaw; A.ctrl.aimPitch = A.pitch; A.override = null; }
  this.constructor.prototype.update.call(this, dt);
}
function apaga(w, v, E) {
  if (!v.alive || v.dron || v.torreta || v.sola) return false; const F = campo(w), s = v.kind === 'bestia' || v.def.avion ? CORTE * 0.5 : CORTE, ya = F.quietos.find((q) => q.v === v), yo = v.ocupantes().some((o) => o.isPlayer);
  if (ya || Object.hasOwn(v, 'update')) return false;       // un rayo atrás de otro no lo deja apagado para siempre: cuando vuelve tiene un respiro, más largo si va el jugador
  v.update = dormido; F.quietos.push({ v, hasta: w.time + s, libre: w.time + s + RESPIRO[yo ? 1 : 0], yo, vuelve: false }); w.suena('fulminata_corta', v.pos, yo, { maxDist: 120 });
  if (yo) { w.note('Sin corriente', `Vuelve en ${Math.round(s)} s`, v.name); w.player.addTrauma?.(0.6); } if (E.mio) { E.who.score += 40; w.note('Vehículo apagado', '+40', v.name); } return true;
}
/** Agrega un tramo de rayo. `a`: punto o el arma de la que sale; `t`: a quién sigue. */
function tramo(w, a, b, k, t, espera) {
  const F = campo(w), E = a.boca ? a : null, A = E ? E.boca : a, D = A.distanceTo(b), ramas = [];
  for (let i = 0, n = (E?.mio ? 4 : 2) + (D > 9 ? 2 : 0); i < n; i++) { const u = 0.15 + Math.random() * 0.75, an = E?.mio ? 0.8 + D * 0.14 : 1.7, p = new THREE.Vector3().lerpVectors(A, b, u), h = p.y; p.x += r() * an; p.z += r() * an; const y = w.world.floor(p.x, p.z); if (h - y > 6 || y > h) p.y = h - 0.6 - Math.random() * 1.2; else p.y = y + 0.03; ramas.push({ u, p }); }
  F.arcos.push({ E, a: E ? null : a.clone(), b: b.clone(), t, k, q: E?.mio ? Math.min(0.95, 0.18 + D * 0.034) : Math.min(0.85, 0.12 + D * 0.03), edad: -espera, dura: 0.27, ramas, id: `fulm${F.n++}` });
}
function estalla(w, p, n, k) {
  const cerca = w.seMira(p, 110); if (!cerca) return; w.luz(p, LUZ, 95 * k, 0.24, 19, 2);
  w.destello(p, { s: 0.9 * k, s1: 0.2, vida: 0.09, k: 26, c: [0.8, 0.84, 1], tile: TILE.FLASH_CORE }); w.destello(p, { s: 1.5 * k, s1: 0.5, vida: 0.14, k: 9, c: LILA, c1: [0.3, 0.3, 1], tile: TILE.FLASH_LOBE });
  for (let i = 0; i < 15 * k; i++) { _w.set(r() * 6, Math.random() * 6, r() * 6); if (n) _w.addScaledVector(n, 4); w.destello(p, { vel: _w, s: 0.045, s1: 0.012, vida: 0.3 + Math.random() * 0.5, k: 26, c: i % 3 ? CELESTE : [1, 0.94, 0.8], estira: 0.045, freno: 1.2, cae: 11, tile: TILE.STREAK, gira: false }); }
  for (let i = 0; i < 3; i++) w.nube(p, { vel: _w.set(r(), 1 + Math.random(), r()), c: [0.42, 0.42, 0.47], s: 0.22, s1: 1.1, vida: 1, alfa: 0.26, cae: -0.8 });
}
/** Marca negra en el piso, ramificada: varias quemaduras alrededor de una. */
function quema(w, p, n, s) { if (!w.fx.addDecal || !w.seMira(p, 70)) return; w.fx.addDecal(p, n, { size: s, tile: 8, life: 45, opacity: 0.85, depth: 0.5 }); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; _w.set(Math.cos(a), 0, Math.sin(a)).addScaledVector(n, -(Math.cos(a) * n.x + Math.sin(a) * n.z)).multiplyScalar(s * (0.45 + Math.random() * 0.3)).add(p); w.fx.addDecal(_w, n, { size: s * 0.38, tile: 8, life: 45, opacity: 0.6, depth: 0.4 }); } }

function dispara(w, E, animate) {
  const S = E.S, sk = E.mio ? 1 : w.niveles[E.team].dmg, L = cadena(w, E, (S.L ??= [])), F = campo(w); let n = 0; E.gasta(1); E.cd = ESPERA; S.q = 0; S.fin = 0.4; S.golpe = 1; w.seOye(E, 120);
  if (animate) {
    w.suena('fulminata_rayo', E.boca, E.mio, { level: E.mio ? 0.95 : 1, maxDist: 260, priority: 0.8 }); w.patea(E, { sube: 0.02, lado: r() * 0.005, rola: 0.035, golpe: 0.8, abre: 0.9, sacude: 0.26 });
    if (w.seMira(E.boca, 90)) { w.luz(E.boca, LUZ, 60, 0.2, 14, 2); w.destello(E.boca, { s: 0.3, s1: 0.06, vida: 0.07, k: 22, c: [0.8, 0.85, 1], tile: TILE.FLASH_CORE }); for (let i = 0; i < 5; i++) w.nube(E.boca, { vel: _w.copy(E.dir).multiplyScalar(1.5 + i * 0.6).add(_p.set(r() * 0.4, 0.5, r() * 0.4)), c: [0.62, 0.62, 0.68], s: 0.05, s1: 0.55, vida: 0.9, alfa: 0.2, cae: -0.7 }); }
  }
  for (let i = 0; i < L.length; i++) {
    const { t, p, n: nor } = L[i], de = i ? L[i - 1].p : E, k = [1, 0.8, 0.66, 0.55, 0.5][i];
    if (animate) { tramo(w, de, p, k, t, i * 0.045); estalla(w, p, nor, k); if (i) w.suena('fulminata_salto', p, false, { level: 0.8, maxDist: 90 }); if (nor) quema(w, p, nor, 1.3); else if (t && !t.isVehicle) { const y = w.world.floor(p.x, p.z); if (p.y - y < 2) quema(w, _c.set(p.x, y, p.z), PISO, 0.75); } }
    if (!t) continue; n++; const dano = DANO[i] * sk;
    if (esDron(t)) { w.lastima(E.who, t, 70 * sk, N, { ignora: true }); if (t.alive) t.apaga?.(6); }
    else if (t.isVehicle) { w.lastima(E.who, t, 45 * sk, N, { ignora: true }); apaga(w, t, E); }
    else { _p.copy(i ? L[i - 1].p : E.boca); w.lastima(E.who, t, dano, N, { punto: _p }); w.aturde(t, 1.5); if (t.alive || animate) F.tocados.push({ t, hasta: w.time + 1.5, x: [], q: 0 }); }
    if (t.isVehicle && animate) F.tocados.push({ t, hasta: w.time + (esDron(t) ? 3 : CORTE), x: [], q: 0 });
  }
  if (E.mio && n >= 3) { E.who.score += 20 * (n - 1); w.note(`Cadena de ${n}`, `+${20 * (n - 1)}`); }
}

export default {
  n: N, d: 'El rayo elige al primero y salta a los que tenga al lado. Los motores también se callan.', como: 'Mantené apretado hasta que enciendan las tres bobinas: sale solo. Rinde contra grupos y frena tanques.', tiros: 16, unidad: 'rayos',
  def: { vel: 0.88, hipPos: [0.17, -0.25, -0.42], hipRot: [0.02, 0.2, -0.08], adsFov: 0.84, adsTime: 0.28, spreadHip: 1.8, spreadAds: 1, spreadMax: 4, recoil: { kickBack: 0.045, kickUp: 0.02, roll: 0.05, pitch: 0.012, freq: 6 } },
  mira: { tipo: 'cruz', carga: true, lejos: LEJOS },
  bot: {
    de: 2, a: 33, busca: 46, veh: 1, drones: true, error: 0.025, quiere: (w, E, T) => !(T.isVehicle && !T.dron && (!T.viva || T.torreta)),
    gatillo: (w, E, T, d, dt) => { const S = E.S; if (S.fin > 0 && !(S.pausa > 0)) S.pausa = 0.25 + w.rnd() * 0.7; if (E.cd > 0) return false; if ((S.pausa = (S.pausa ?? 0) - dt) > 0) return false; return true; },
  },
  sonidos: {
    fulminata_b1: [{ onda: 'triangle', f: 340, f1: 372, n: 0.5, a: 0.002, d: 0.13 }, { golpe: [[1500, 24, 0.4, 0.05]], n: 7 }, saltito(0, 5200)],
    fulminata_b2: [{ onda: 'triangle', f: 455, f1: 500, n: 0.5, a: 0.002, d: 0.13 }, { golpe: [[2000, 24, 0.4, 0.05]], n: 7 }, saltito(0, 6000)],
    fulminata_b3: [{ onda: 'triangle', f: 610, f1: 690, n: 0.5, a: 0.002, d: 0.1 }, { golpe: [[2700, 24, 0.4, 0.05]], n: 7 }, saltito(0, 7000)],
    fulminata_rayo: { eco: 0.95, capas: [{ ruido: 'white', tipo: 'highpass', f: 2200, f1: 700, q: 0.7, n: 1.5, a: 0.0005, d: 0.085 }, { onda: 'sawtooth', f: 1900, f1: 70, n: 0.4, a: 0.0006, d: 0.13, lp: 5200 }, { onda: 'sine', f: 165, f1: 33, n: 1.3, a: 0.001, d: 0.38 }, { ruido: 'pink', f: 1100, f1: 150, q: 0.5, n: 1.2, a: 0.002, d: 0.5, t: 0.015 }, { ruido: 'brown', tipo: 'lowpass', f: 420, f1: 90, n: 1.1, a: 0.02, d: 0.9, t: 0.06 }, saltito(0.07, 5200), saltito(0.115, 3800), saltito(0.17, 6100), saltito(0.215, 4300), saltito(0.3, 5400), saltito(0.41, 4700)] },
    fulminata_salto: [{ ruido: 'white', f: 4200, f1: 1300, q: 0.8, n: 1, a: 0.0006, d: 0.06 }, { onda: 'sawtooth', f: 900, f1: 110, n: 0.25, a: 0.001, d: 0.09, lp: 4000 }, saltito(0.08, 5600), saltito(0.14, 4100)],
    fulminata_apaga: [{ onda: 'sawtooth', f: 460, f1: 60, n: 0.2, a: 0.01, d: 0.4, lp: 1500 }, { ruido: 'white', f: 4200, f1: 1000, q: 0.9, n: 0.35, a: 0.004, d: 0.26 }, saltito(0.1, 4800)],
    fulminata_corta: { eco: 0.4, capas: [{ onda: 'sawtooth', f: 230, f1: 24, n: 0.6, a: 0.008, d: 1.1, lp: 800 }, { onda: 'sine', f: 520, f1: 60, n: 0.35, a: 0.004, d: 0.8 }, { golpe: [[240, 10, 0.7, 0.14], [610, 13, 0.4, 0.08]], n: 10 }, saltito(0.05, 5000), saltito(0.16, 3900), saltito(0.33, 5600), saltito(0.62, 4400)] },
    fulminata_vuelve: [{ onda: 'sawtooth', f: 40, f1: 170, n: 0.45, a: 0.08, d: 0.5, lp: 700 }, { golpe: [[420, 14, 0.5, 0.08]], n: 8, t: 0.3 }],
  },

  agarra(w, E) {
    const c = E.piezas.cuerpo?.[0], S = E.S; S.q = 0; S.golpe = 0; if (!c || w._silent) return; const g = (S.luces = new THREE.Group()); S.aros = []; S.zigs = [];
    for (const p of E.F.puntos.bobinas) for (const k of [1, 1.16]) { const m = suelto(new THREE.Mesh(aro(), brillo())); m.position.fromArray(p); m.scale.set(k, k, k > 1 ? 2.6 : 1.5); m.userData.k = k; S.aros.push(m); g.add(m); }
    for (let i = 0; i < 4; i++) { const m = suelto(new THREE.Mesh(zigzag(), brillo())); m.position.set(0, 0.075, -0.56); m.scale.set(1, 1, 0.18); S.zigs.push(m); g.add(m); }
    c.add(g);
  },
  guarda(w, E) { const S = E.S; if (!S.luces) return; S.luces.removeFromParent(); for (const m of S.luces.children) m.material.dispose(); S.luces = null; },
  ocupada: (E) => E.S.fin > 0,

  paso(w, E, dt, animate) {
    const S = E.S, on = E.gatillo && E.tiros > 0 && E.cd <= 0, antes = S.q ?? 0; S.fin = Math.max(0, (S.fin ?? 0) - dt); S.golpe = damp(S.golpe ?? 0, 0, 7, dt);
    S.q = on ? Math.min(1, antes + dt / CARGA) : Math.max(0, antes - dt * 2.4); E.carga = S.q; const n = Math.floor(S.q * 3 + 0.001);
    if (on && n > Math.floor(antes * 3 + 0.001)) w.suena('fulminata_b' + n, E.boca, E.mio, { level: 0.65, maxDist: 60 }); if (E.suelta && antes > 0.15 && antes < 1) w.suena('fulminata_apaga', E.boca, E.mio, { level: 0.7, maxDist: 60 });
    // a quién le va a tocar
    if (E.mio) { if (on && E.tic(dt, 12, 've')) { cadena(w, E, (S.V ??= [])); S.marca = S.V.filter((x) => x.t).map((x, i) => ({ t: x.t, n: sinLuz(w, x.t), k: i ? 1 : 0.35 + 0.65 * S.q, chica: i > 0, c: i ? '#a9c4ff' : S.q > 0.66 ? '#dfe6ff' : '#a9c4ff' })); } if (!on) S.marca = null; else if (S.marca?.[0] && !S.marca[0].chica) S.marca[0].k = 0.35 + 0.65 * S.q; E.marcas = S.marca; }
    if (S.q >= 1) dispara(w, E, animate);
  },

  vista(w, E, dt) {
    const S = E.S, q = S.q ?? 0, pos = E.mio ? null : E.boca, tir = q * q * 0.0022, P = E.pose; if (E.enMano) w.bucle(E.id, ZUMBA, 0.12 + 0.8 * q, pos, 0.55 + 1.75 * q * q + 0.2 * q, 55);
    P.p[0] = r() * tir; P.p[1] = r() * tir - 0.004 * q; P.p[2] = 0.07 * S.golpe - 0.018 * q; P.r[0] = 0.1 * S.golpe + r() * tir * 1.5; P.r[2] = r() * tir * 2;
    if (S.aros) {
      const T = w.time, u = 0.35 + 0.65 * Math.random();
      S.aros.forEach((m, i) => { const j = i >> 1, k = Math.max(clamp01(q * 3 - j), S.golpe > 0.12 ? S.golpe * (0.5 + 0.5 * Math.random()) : 0), ch = m.userData.k > 1, z = (ch ? 0.16 : 0.95) * k * (0.8 + 0.2 * Math.sin(T * 60 + j * 2)) + (ch ? 0.01 : 0.07) * (0.7 + 0.3 * Math.sin(T * 5 - j)), b = ch ? 0 : 0.25 * k * k; m.material.color.setRGB(0.42 * z + b, 0.52 * z + b, 1.35 * z + b); });
      if ((S.zt = (S.zt ?? 0) - dt) < 0) { S.zt = 0.028; S.zigs.forEach((m, i) => { const ver = E.enMano && Math.random() < (i < 2 ? 0.16 + q * 0.9 : q * 0.8 + S.golpe * 0.5); m.visible = ver; if (!ver) return; m.rotation.z = Math.random() * 6.283; const e = i < 2 ? 1 : 1.9; m.scale.set(e, e, i < 2 ? 0.045 : 0.19); m.position.z = i < 2 ? -0.697 : -0.55; const k = (2.2 + 3 * q) * u; m.material.color.setRGB(0.75 * k, 0.8 * k, 1.3 * k); }); }
    }
    if (!E.enMano || !w.seMira(E.boca, 60)) return;
    if (q > 0.05) { if (E.tic(dt, 24, 'lz')) w.luz(E.boca, LILA, 5 + 26 * q * (0.6 + 0.4 * Math.random()), 0.09, 7); if (Math.random() < dt * 34 * q) w.destello(E.boca, { vel: _w.set(r(), r() * 0.8 + 0.6, r()).multiplyScalar(1.6), s: 0.022, s1: 0.006, vida: 0.22, k: 24, c: CELESTE, estira: 0.04, cae: 6, tile: TILE.STREAK, gira: false }); }
    else if (Math.random() < dt * 5) w.destello(E.boca, { vel: _w.set(r() * 0.5, 0.5, r() * 0.5), s: 0.015, s1: 0.004, vida: 0.16, k: 18, c: CELESTE, cae: 4 });
  },

  siempre(w, dt, animate) {
    if (!w._fulmina) return; const F = campo(w);
    for (let i = F.quietos.length - 1; i >= 0; i--) { const q = F.quietos[i]; if (w.time < q.hasta && q.v.alive) continue; if (!q.v.alive || w.time > q.libre) F.quietos.splice(i, 1); if (q.v.update === dormido) delete q.v.update; if (q.vuelve) continue; q.vuelve = true; if (q.v.alive) w.suena('fulminata_vuelve', q.v.pos, q.yo && q.v.ocupantes().some((o) => o.isPlayer), { maxDist: 70 }); }
    if (!animate) { F.arcos.length = F.tocados.length = 0; return; } const cam = w.ctx.camera.position;
    // los tramos: un núcleo, un resplandor y una hebra suelta que se quiebran distinto en cada cuadro
    for (let i = F.arcos.length - 1; i >= 0; i--) {
      const A = F.arcos[i]; if ((A.edad += dt) > A.dura + 0.3) { F.arcos.splice(i, 1); continue; } if (A.edad < 0) continue; if (A.E) (A.a ??= new THREE.Vector3()).copy(A.E.boca); if (A.t?.alive) w.medio(A.t, A.b); if (!w.seMira(A.b, 170) && !w.seMira(A.a, 170)) continue;
      const f = clamp01(1 - A.edad / A.dura), pa = Math.random() < 0.22 ? 0.3 : 1, g = A.E ? 0.16 : 1, pu = A.E ? 6 : 0.85, k = A.k;
      if (f <= 0) { w.cinta(A.id + 'e', A.a, A.b, { ancho: 0.1 * k * g, punta: pu, color: 0x6a6cff, k: 0.16 * (1 - (A.edad - A.dura) / 0.3), onda: 0.05 }); continue; }
      w.cinta(A.id + 'h', A.a, A.b, { ancho: 1.5 * k * g, punta: pu, color: 0x4a55ff, k: 0.6 * f * pa, quiebra: A.q * 0.55 }); w.cinta(A.id + 'n', A.a, A.b, { ancho: 0.42 * k * g, punta: pu, color: 0xb9c0ff, brillo: 1.7, k: (0.6 + 1.3 * f) * pa, quiebra: A.q }); w.cinta(A.id + 'r', A.a, A.b, { ancho: 0.2 * k * g, punta: pu, color: 0x8fd8ff, brillo: 1.5, k: 1.3 * f * (pa < 1 ? 1 : 0.7), quiebra: A.q * 1.9 });
      A.ramas.forEach((R, j) => { if (Math.random() < 0.35) return; _a.lerpVectors(A.a, A.b, R.u); w.cinta(A.id + 'm' + j, _a, R.p, { ancho: 0.17 * k, punta: 0.3, color: 0x9aa8ff, brillo: 1.5, k: 1.2 * f, quiebra: 0.22 }); if (Math.random() < dt * 30) w.destello(R.p, { vel: _w.set(r() * 2, 1.5 + Math.random() * 2, r() * 2), s: 0.03, vida: 0.3, k: 20, c: CELESTE, cae: 9, estira: 0.03 }); });
      if (Math.random() < dt * 25) w.luz(_b.lerpVectors(A.a, A.b, 0.3 + Math.random() * 0.7), LUZ, 60 * f, 0.08, 16);
    }
    // los que quedaron cargados: arquitos que les caminan por encima
    let mas = null, md = 34 * 34;
    for (let i = F.tocados.length - 1; i >= 0; i--) {
      const q = F.tocados[i], t = q.t; if (w.time > q.hasta || (t.isVehicle && !t.alive)) { F.tocados.splice(i, 1); continue; } const c = esDron(t) ? t.c : t.pos, d2 = c.distanceToSquared(cam); if (t.isPlayer) {
        if (t.vehicle || !t.alive) continue; const f = clamp01((q.hasta - w.time) / 0.6); w.bucle('fulmyo', CREPITA, 0.5 * f, null, 1.1); if (Math.random() < dt * 14 * f) w.luz(cam, LILA, 9, 0.07, 5, 1);
        if (Math.random() < dt * 40 * f) { _a.set(r() * 0.55, r() * 0.38, -0.75).applyQuaternion(w.ctx.camera.quaternion).add(cam); w.destello(_a, { vel: _w.set(r() * 1.2, r() * 1.2 + 0.4, r() * 1.2), s: 0.014, s1: 0.004, vida: 0.22, k: 16, c: CELESTE, estira: 0.03, cae: 4, tile: TILE.STREAK, gira: false }); } continue;
      }
      if (d2 > 75 * 75) continue; if (d2 < md) { md = d2; mas = q; }
      const D = t.isVehicle && !t.dron ? t.def : null, sx = D ? D.hx * 1.1 : 0.27, sz = D ? D.hz * 1.05 : 0.27, alto = D ? D.hy * 2.1 : esDron(t) ? 0.5 : t.alive ? 1.75 : 0.5, y0 = esDron(t) ? -0.25 : 0.05, f = clamp01((q.hasta - w.time) / 0.6);
      if ((q.q -= dt) < 0) { q.q = 0.05 + Math.random() * 0.05; const cs = Math.cos(t.yaw ?? 0), sn = Math.sin(t.yaw ?? 0), pt = (o, u) => { const l = u ?? Math.floor(Math.random() * 4), x = (l === 0 ? 1 : l === 1 ? -1 : r()) * sx, z = (l === 2 ? 1 : l === 3 ? -1 : r()) * sz; o.set(x * cs + z * sn, y0 + Math.random() * alto, -x * sn + z * cs); return l; }; for (let j = 0; j < (D ? 9 : 3); j++) { const X = (q.x[j] ??= { a: new THREE.Vector3(), b: new THREE.Vector3(), v: true }), l = pt(X.a); pt(X.b, Math.random() < 0.7 ? l : undefined); if (D && X.a.distanceTo(X.b) > 2.6) X.b.lerp(X.a, 0.4); X.v = Math.random() < 0.45 + 0.45 * f; } }
      q.x.forEach((X, j) => { if (X.v) w.cinta(`fulmt${i}_${j}`, _a.copy(X.a).add(c), _b.copy(X.b).add(c), { ancho: D ? 0.17 : 0.055, color: 0xa4b0ff, brillo: 2, k: 0.8 + 1.1 * f, quiebra: D ? 0.2 : 0.1 }); });
      if (Math.random() < dt * (D ? 26 : 12)) { const X = q.x[0]; w.destello(_a.copy(X.a).add(c), { vel: _w.set(r() * 1.6, 1.4 + Math.random(), r() * 1.6), s: 0.035, s1: 0.008, vida: 0.4, k: 22, c: CELESTE, cae: 8, estira: 0.03, tile: TILE.STREAK, gira: false }); } if (D && Math.random() < dt * 7) w.nube(_a.set(c.x + r() * sx * 0.6, c.y + alto * 0.8, c.z + r() * sz * 0.6), { vel: _w.set(0, 0.8, 0), c: [0.3, 0.3, 0.33], s: 0.3, s1: 1.5, vida: 1.4, alfa: 0.22, cae: -0.8 });
      if (Math.random() < dt * 9 * f) w.luz(_a.copy(c).setY(c.y + alto * 0.6), LILA, D ? 32 : 15, 0.07, D ? 11 : 6, 0);
    }
    if (mas) w.bucle('fulmcrep', CREPITA, 0.6 * clamp01((mas.hasta - w.time) / 0.5), esDron(mas.t) ? mas.t.c : mas.t.pos, 1, 34);
  },
};
