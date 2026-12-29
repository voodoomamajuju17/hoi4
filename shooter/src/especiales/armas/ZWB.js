import * as THREE from 'three';
import { TILE, clamp, clamp01, damp } from '../ayuda.js';
import { FACCIONES } from '../../facciones/index.js';

/**
 * DONA FÁTIMA — motosierra forestal de 2070 con cadena de diamante. Mientras corre, traba y destroza al que tenga adelante, y al fierro le da lo mismo por
 * qué lado lo agarre: abre un tanque a mano y de paso le corta la oruga. El tirón la clava adelante y arrastra al que la lleva. La espada tapa parte de lo
 * que viene de frente. En contra: no tiene alcance, gasta nafta y se la oye desde la otra cuadra.
 */
const N = 'Dona Fátima', LARGO = 2.3, CONO = 35, PASO = 0.047, V_TIRON = 15.5, r = () => (Math.random() - 0.5) * 2;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
const BOOM = new Set(['Mina', 'Carga adhesiva', 'Granada', 'Cañón', 'Cohete', 'Explosión', 'Vehículo', 'Artillería', 'Andanada naval', 'Bomba', 'Misil', 'Atropello', 'Munición incendiaria', 'Nyati', 'Lanzaenjambre Asamblea', 'Ariete Pojia', 'Cañón del Desolador']);
// dos tiempos: el trémolo cuadrado es cada explosión del cilindro; con `f` bajo se oye el pop-pop del ralentí, con `f` en 1 es un grito
const MOTOR = { osc: [{ t: 'sawtooth', f: 176, g: 0.17 }, { t: 'square', f: 88, g: 0.11 }, { t: 'sawtooth', f: 353, g: 0.055 }], lp: 2100, ruido: [{ tipo: 'bandpass', f: 940, q: 0.8, g: 0.16 }, { tipo: 'bandpass', f: 3900, q: 0.6, g: 0.07 }], am: { f: 44, k: 0.62, t: 'square' } };
const CADENA = { ruido: [{ tipo: 'bandpass', f: 4300, q: 1.3, g: 0.2 }, { tipo: 'bandpass', f: 2150, q: 3, g: 0.14 }], am: { f: 61, k: 0.4 } };
const CHAPA = { ruido: [{ tipo: 'bandpass', f: 3350, q: 5, g: 0.75 }, { tipo: 'bandpass', f: 1620, q: 7, g: 0.7 }], osc: [{ t: 'sawtooth', f: 1240, g: 0.045 }, { t: 'square', f: 2715, g: 0.022 }], lp: 5600, am: { f: 37, k: 0.6 } };
const CARNE = { ruido: [{ tipo: 'lowpass', f: 720, q: 0.8, g: 0.85 }, { tipo: 'bandpass', f: 1500, q: 1.1, g: 0.3 }], am: { f: 23, k: 0.75 } };

/** Un punto del modelo, en el mundo. En primera persona el arma se dibuja con otro lente y hay que llevarlo a donde se lo ve. */
function enArma(w, E, x, y, z, out) {
  const G = E.piezas.cadena?.[0]?.parent; if (!G) return out.copy(E.boca); out.set(x, y, z).applyMatrix4(G.matrixWorld); if (!E.mio) return out;
  const cam = w.ctx.camera, k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((w.ctx.viewCamera.fov * Math.PI) / 360);
  out.sub(cam.position).applyQuaternion(_q.copy(cam.quaternion).invert()); out.x *= k; out.y *= k; return out.applyQuaternion(cam.quaternion).add(cam.position);
}
/** El punto de la chapa de `v` más cercano a (x, y, z), y para dónde mira ahí. Devuelve la distancia. */
function pegado(v, x, y, z, out, nor) {
  const D = v.def, c = Math.cos(v.yaw), s = Math.sin(v.yaw), cy = v.pos.y + (D.fly ? 0.15 : D.hy), px = x - v.pos.x, pz = z - v.pos.z, lx = px * c - pz * s, lz = px * s + pz * c, ly = y - cy;
  let a = clamp(lx, -D.hx, D.hx), b = clamp(lz, -D.hz, D.hz); const h = clamp(ly, -D.hy, D.hy), ex = D.hx - Math.abs(lx), ez = D.hz - Math.abs(lz);
  if (ex > 0 && ez > 0) { if (ex < ez) a = D.hx * Math.sign(lx || 1); else b = D.hz * Math.sign(lz || 1); }                   // si la espada ya entró, sale por la cara más cercana
  out.set(v.pos.x + a * c + b * s, cy + h, v.pos.z - a * s + b * c); const lado = Math.abs(a) > D.hx - 0.02 && !(Math.abs(b) > D.hz - 0.02 && ez < ex);
  nor?.set(lado ? Math.sign(a) * c : Math.sign(b) * s, 0.15, lado ? -Math.sign(a) * s : Math.sign(b) * c); return ex > 0 && ez > 0 ? Math.max(0, Math.abs(ly) - D.hy) : Math.hypot(out.x - x, out.y - y, out.z - z);
}
/** Copia encendida de la cadena: los dientes de diamante corren por arriba hacia la punta y vuelven por abajo. */
function dientes(E) {
  const o = E.piezas.cadena?.[0]; if (!o?.parent) return null;
  const u = { uC: { value: new THREE.Color() }, uK: { value: 0 }, uF: { value: 0 } }, m = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .0012, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK, uF; varying vec3 vP; void main() { float d = fract(vP.z * 21.3 + uF * (vP.y > 0. ? 1. : -1.)), b = smoothstep(.62, .9, d) * smoothstep(1., .9, d); gl_FragColor = vec4(uC * (b * 2.4 + .22) * uK, 1.); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.frustumCulled = false; m.userData.owNoShadow = m.userData.owNoPrepass = true; m.renderOrder = 3; o.add(m); return { m, u };
}
const aPie = (t) => !t.isVehicle || t.dron;

/** A quién le llega la espada: hasta dos. Queda en S.L: { t, p: dónde muerde, n: hacia dónde salta, chapa }. */
function muerde(w, E, S) {
  const L = S.L, o = E.ojo, m = E.mira; let k = 0; const pone = (t, chapa) => { const q = (S.caja[k++] ??= { p: new THREE.Vector3(), n: new THREE.Vector3() }); q.t = t; q.chapa = chapa; L.push(q); return q; }; L.length = 0;
  for (const { t } of w.enCono(o, m, LARGO, CONO, E.team, { solo: aPie })) { if (L.length > 1) break; const q = pone(t, !!t.isVehicle || !FACCIONES[t.team]?.vivo); w.medio(t, q.p); q.p.y += 0.12; q.n.copy(o).sub(q.p).normalize(); q.p.addScaledVector(q.n, 0.2); }
  if (L.length < 2) for (const v of w.vehicles) {
    if (!v.alive || v.team === E.team || v.fuera || (v.def.fija && !v.driver) || Math.hypot(v.pos.x - o.x, v.pos.z - o.z) > v.def.hz + 3.4) continue;
    if (pegado(v, o.x + m.x * 1.2, o.y - 0.35 + m.y * 1.2, o.z + m.z * 1.2, _p, _n) > 1.35 || _v.copy(_p).sub(o).dot(m) < 0.1) continue;
    const q = pone(v, true), T = w.toca(o, m, 3, E.team); if (T.t === v) { q.p.copy(T.punto); q.n.copy(T.normal); } else { q.p.copy(_p); q.n.copy(_n); } break;
  }
  return L;
}

/** El tirón: la cadena muerde el piso y arrastra al que la lleva hacia `T`, o hacia donde mira. */
function embiste(w, E, S, T) {
  let x = E.mira.x, z = E.mira.z, d = 6; if (T) { x = T.pos.x - E.who.pos.x; z = T.pos.z - E.who.pos.z; d = Math.hypot(x, z); d = Math.min(6, T.isVehicle && !T.dron ? d - T.def.hx - 0.8 : d - 1.35); }
  const l = Math.hypot(x, z) || 1; S.tx = x / l; S.tz = z / l; S.tT = Math.max(0.12, d / V_TIRON); S.tcd = 2.5; S.tb = T; S.k = Math.max(S.k, 0.75); w.suena('fatima_embiste', E.boca, E.mio, { maxDist: 90 }); w.seOye(E, 60);
  if (E.mio) w.patea(E, { sube: -0.02, rola: 0.03 * (Math.random() < 0.5 ? 1 : -1), golpe: 0.9, sacude: 0.22 });
}
function arrastra(w, E, S, dt) {
  S.tT -= dt; const s = E.who, B = S.tb, llega = B?.alive && !(B.isVehicle && !B.dron) && Math.hypot(B.pos.x - s.pos.x, B.pos.z - s.pos.z) < 1.6, fin = S.tT <= 0 || llega;
  if (E.mio) { const m = w.player.movement, v = fin ? 3.5 : V_TIRON; m.velocity.x = S.tx * v; m.velocity.z = S.tz * v; if (m.blocked && S.tT < 0.25) S.tT = 0; }
  else { const e = (s.emp ??= { x: 0, y: 0, z: 0, h: 0 }), v = fin ? 2 : 13; e.x = S.tx * v; e.z = S.tz * v; }
  if (fin) S.tT = 0;
}

/** Para dónde correr hasta (x, z): derecho si se puede; si algo se interpone, por el costado que deje pasar. Deja el rumbo en `out`; false si no hay por dónde. */
function rumbo(w, S, s, x, z, out) {
  const N = w.world.nav, p = s.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; if (N.clear(p.x, p.z, x, z)) { S.vuelta = null; out.x = dx / d; out.z = dz / d; return true; }
  let V = S.vuelta; if (V && (Math.hypot(V.x - p.x, V.z - p.z) < 0.9 || !N.clear(p.x, p.z, V.x, V.z))) V = S.vuelta = null;
  if (!V && w.time > (S.miraT ?? 0)) { S.miraT = w.time + 0.35; let b = 1e9; for (const L of [4, 8, 14]) for (const a of [0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.7, -1.7]) { const c = Math.cos(a), n = Math.sin(a), ux = (dx * c - dz * n) / d, uz = (dx * n + dz * c) / d, qx = p.x + ux * L, qz = p.z + uz * L, t = L + Math.hypot(x - qx, z - qz); if (t < b && N.clear(p.x, p.z, qx, qz) && N.clear(qx, qz, x, z)) { b = t; V = S.vuelta = { x: qx, z: qz }; } } }
  if (!V) return false; const e = Math.hypot(V.x - p.x, V.z - p.z) || 1; out.x = (V.x - p.x) / e; out.z = (V.z - p.z) / e; return true;
}
/** El bot con la sierra no da vueltas: corre al blanco serpenteando un poco y se planta pegado. Si lo pierde de vista, lo sigue unos segundos más. */
function carga(w, E, S, dt) {
  const s = E.who; S.cerca = 99; let T = E.usa ? E.blanco : null; if (T) { S.presa = T; S.presaT = 0; } else if ((S.presaT += dt) < 4 && s.hp > 35 && !(s.target?.alive && s.target !== S.presa && s.lostT < 0.5)) T = S.presa;
  if (!T?.alive || (T.isVehicle && !E.usa) || w.time < (s.aturT ?? 0)) return; let x = T.pos.x, z = T.pos.z, planta = 1.95; s.golT = Math.max(s.golT ?? 0, 0.15);      // nada de culatazos: para eso trae la sierra
  if (T.isVehicle && !T.dron) { pegado(T, s.pos.x, s.pos.y + 1.1, s.pos.z, _p); x = _p.x; z = _p.z; planta = 0.95; }
  const d = Math.hypot(x - s.pos.x, z - s.pos.z) || 1, R = S.rumbo; if (E.usa) S.cerca = d; if (S.tT > 0) return;
  if (d < planta) R.x = R.z = 0; else { if (d < 5) { R.x = (x - s.pos.x) / d; R.z = (z - s.pos.z) / d; } else if (!rumbo(w, S, s, x, z, R)) return; const q = d > 7 && !S.vuelta ? Math.sin(w.time * 2.6 + s.stand * 40) * 0.42 : 0, a = R.x; R.x -= R.z * q; R.z += a * q; }
  s.salto = R; s.saltoT = 0.09;
}

export default {
  n: N, d: 'Motosierra de cadena de diamante: traba al que agarra y abre un tanque por cualquier lado.', como: 'Pegate y mantené el gatillo. Apuntando, el motor te tira para adelante.', tiros: 40, unidad: 'de nafta',
  def: { vel: 0.95, sinMira: true, hipPos: [0.3, -0.27, -0.39], hipRot: [0.22, 0.68, -0.28], spreadHip: 1, recoil: { kickBack: 0.004, kickUp: 0.002, roll: 0.006, pitch: 0.0008, freq: 12 } },
  mira: { tipo: 'filo', lejos: 6, carga: true },
  bot: {
    de: 0, a: 50, busca: 54, veh: 1, error: 0.04,
    quiere: (w, E, T, d) => { const s = E.who; if (T.torreta) return false; if (T.isVehicle && Math.abs(T.speed ?? 0) > 5 && d > 7) return false; return d < 3.2 || (s.hp > 30 && rumbo(w, E.S, s, T.pos.x, T.pos.z, _v)); },
    gatillo: (w, E, T, d) => (E.S.cerca ?? d) < (T.isVehicle ? 2.4 : 6.2),
  },
  sonidos: {
    fatima_saca: [{ ruido: 'pink', f: 800, f1: 2600, q: 1.4, n: 0.7, a: 0.01, d: 0.09 }, { onda: 'sawtooth', f: 52, f1: 70, n: 0.4, a: 0.01, d: 0.14, t: 0.07, lp: 700 }, { ruido: 'pink', f: 800, f1: 3000, q: 1.4, n: 0.8, a: 0.01, d: 0.09, t: 0.34 }, { onda: 'sawtooth', f: 58, f1: 150, n: 0.6, a: 0.02, d: 0.45, t: 0.42, lp: 1300 }, { ruido: 'white', tipo: 'bandpass', f: 1000, q: 0.7, n: 0.5, a: 0.02, d: 0.35, t: 0.42 }],
    fatima_tiron: [{ onda: 'sawtooth', f: 66, f1: 205, n: 0.55, a: 0.02, d: 0.42, lp: 1900 }, { onda: 'square', f: 33, f1: 102, n: 0.3, a: 0.02, d: 0.42, lp: 900 }, { ruido: 'white', f: 900, f1: 3600, q: 0.8, n: 0.55, a: 0.04, d: 0.38 }, { golpe: [[410, 10, 0.5, 0.05], [1350, 14, 0.4, 0.03]], n: 8 }],
    fatima_embiste: [{ onda: 'sawtooth', f: 120, f1: 270, n: 0.6, a: 0.01, d: 0.4, lp: 2600 }, { ruido: 'pink', f: 500, f1: 2400, q: 0.6, n: 1, a: 0.03, d: 0.34 }, { ruido: 'brown', tipo: 'lowpass', f: 700, f1: 180, n: 0.9, a: 0.005, d: 0.25 }],
    fatima_muerde: [{ ruido: 'brown', tipo: 'lowpass', f: 1500, f1: 300, n: 1.1, a: 0.002, d: 0.16 }, { ruido: 'pink', f: 1900, f1: 600, q: 1, n: 0.6, a: 0.004, d: 0.14 }],
    fatima_chapa: [{ golpe: [[620, 14, 0.8, 0.12], [1480, 18, 0.6, 0.09], [3100, 22, 0.45, 0.06], [4700, 24, 0.25, 0.04]], n: 13 }, { ruido: 'white', f: 5200, f1: 2600, q: 1.4, n: 0.8, a: 0.002, d: 0.2 }],
    fatima_corta: { eco: 0.5, capas: [{ golpe: [[210, 9, 1, 0.3], [530, 14, 0.7, 0.2], [1260, 18, 0.4, 0.12]], n: 16 }, { ruido: 'brown', tipo: 'lowpass', f: 1000, f1: 160, n: 1, a: 0.003, d: 0.32 }, { golpe: [[880, 20, 0.5, 0.1], [2300, 22, 0.3, 0.06]], t: 0.14, n: 10 }] },
    fatima_afloja: [{ onda: 'sawtooth', f: 190, f1: 62, n: 0.35, a: 0.01, d: 0.5, lp: 1300 }, { ruido: 'pink', f: 2600, f1: 700, q: 0.8, n: 0.35, a: 0.01, d: 0.4 }],
    fatima_seca: [{ onda: 'sawtooth', f: 90, f1: 30, n: 0.5, a: 0.01, d: 0.2, lp: 900 }, { onda: 'sawtooth', f: 70, f1: 24, n: 0.45, a: 0.01, d: 0.16, t: 0.26, lp: 800 }, { onda: 'sawtooth', f: 48, f1: 18, n: 0.4, a: 0.01, d: 0.2, t: 0.5, lp: 600 }, { golpe: [[300, 10, 0.5, 0.08]], t: 0.72, n: 6 }],
  },

  agarra(w, E) {
    Object.assign(E.S, { k: 0, on: false, ap: 0, dos: false, tT: 0, tcd: 0.4, tb: null, tx: 0, tz: 0, L: [], caja: [], v: null, vt: 0, av: -9, carne: 0, chapa: 0, jalon: 0, av2: 0, fase: 0, ruge: 0, cerca: 99, rumbo: { x: 0, z: 0 }, presa: null, presaT: 9, vuelta: null, tapaT: 0, fin: 0, marca: { p: new THREE.Vector3(), k: 0, n: 'Oruga', r: 30 } });
    w.suena('fatima_saca', E.boca.lengthSq() ? E.boca : E.who.pos, E.mio, { level: 0.9 });
  },
  guarda(w, E) { const L = E.S.luz; if (L) { L.m.removeFromParent(); L.m.material.dispose(); E.S.luz = null; } for (const o of E.piezas.cadena ?? []) o.position.z = o.userData.p0.z; E.marcas = null; E.carga = 0; if (E.tiros <= 0) w.suena('fatima_seca', E.who.pos, E.mio, { level: 0.9 }); },

  paso(w, E, dt, animate) {
    const S = E.S, bot = !E.mio; if (!S.L) return; S.ap = E.gatillo ? 0.12 : S.ap - dt; if (!E.enMano) S.ap = 0;                    // el bot suelta el gatillo un instante cuando pega un culatazo: el motor no se entera
    const on = S.ap > 0 && E.tiros > 0, arranca = on && !S.on, dos = E.dos && !S.dos; S.dos = E.dos; if (arranca) { w.suena('fatima_tiron', E.boca, E.mio, { maxDist: 90 }); S.jalon = 1; } if (!on && S.on && S.k > 0.4) w.suena('fatima_afloja', E.boca, E.mio, { level: 0.7 }); S.on = on;
    if (bot) carga(w, E, S, dt); const ronca = bot && E.usa && E.enMano && E.blanco?.alive ? 0.62 : 0;
    S.k += clamp((on ? 1 : ronca) - S.k, -1.7 * dt, 2.1 * dt); S.tcd = Math.max(0, S.tcd - dt); E.carga = S.tcd > 0 ? 1 - S.tcd / 2.5 : 0;

    /* tirón */
    if (!E.enMano) S.tT = 0;
    if (S.tT > 0) arrastra(w, E, S, dt);
    else if (S.tcd <= 0 && E.enMano && E.tiros > 0 && (dos || arranca || (bot && on))) {
      const C = w.enCono(E.ojo, E.mira, 6, 15, E.team, { solo: bot ? (t) => t === E.blanco : aPie })[0], T = C && C.d > 2.6 ? C.t : null; if (dos ? !C || T : T) embiste(w, E, S, T); else if (dos) embiste(w, E, S, C.t);
    }

    /* cortar */
    const antes = S.L.length, chapaA = antes && S.L[0].chapa; if (!on) { S.L.length = 0; S.v = null; S.vt = 0; if (E.marcas) E.marcas = null; return; }
    E.gasta(dt * (S.L.length ? 1 : 0.5)); w.seOye(E, 60); if (S.k < 0.55 || !E.tic(dt, 10, 'corte')) return;
    const sk = bot ? w.niveles[E.team].dmg : 1; muerde(w, E, S); let v = null;
    if (S.L.length && (!antes || chapaA !== S.L[0].chapa)) w.suena(S.L[0].chapa ? 'fatima_chapa' : 'fatima_muerde', S.L[0].p, false, { level: 1, maxDist: 80 });
    S.L.forEach((q, i) => {
      const t = q.t, k = i ? 0.7 : 1; if (!t.alive) return;
      if (t.isVehicle && !t.dron) { v = t; const calla = E.t - S.av < 0.32; if (!calla) S.av = E.t; if (w.lastima(E.who, t, 23 * sk * k, N, { ignora: true, callado: calla }) && E.mio) w.patea(E, { golpe: 1, sacude: 0.4 }); return; }
      if (!t.isVehicle) { t.frenaT = Math.max(t.frenaT ?? 0, w.time + 0.35); if (t.isBot) { t.aturT = Math.max(t.aturT ?? 0, w.time + 0.2); t.seenT = 0; } else w.player.addTrauma?.(0.14); }
      if (w.lastima(E.who, t, (t.dron ? 22 : t.isPlayer ? 10 : 15) * sk * k, N, { punto: E.ojo, dir: E.mira }) && E.mio) w.patea(E, { sube: 0.012, rola: 0.03, golpe: 0.6, sacude: 0.16 });
    });
    // el que se queda en el mismo fierro llega a la oruga
    if (!v) { S.v = null; S.vt = 0; E.marcas = null; } else {
      if (S.v !== v) { S.v = v; S.vt = 0; } S.vt += 0.1; const D = v.def, sirve = v.alive && !D.fija && !v.sola && v.kind !== 'bestia', que = D.fly ? 'motor' : 'oruga', sana = sirve && !(v.mal[que] > 0), p = S.L.find((q) => q.t === v).p;
      if (sana && S.vt >= 1.3) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw); v._rompe(que, (p.x - v.pos.x) * c - (p.z - v.pos.z) * s >= 0 ? 1 : -1, E.who, p); S.vt = 0; w.suena('fatima_corta', p, false, { level: 1.1, maxDist: 140 }); if (animate && w.seMira(p, 90)) w._chispas(p, _n.set(0, 1, 0), 26, 9, 1.3); if (E.mio) w.patea(E, { sube: 0.02, golpe: 1, sacude: 0.3 }); }
      if (E.mio) { if (sana) { S.marca.p.copy(p); S.marca.k = clamp01(S.vt / 1.3); S.marca.n = que === 'motor' ? 'Motor' : v.P.ruedas ? 'Rueda' : 'Oruga'; E.marcas = [S.marca]; } else E.marcas = null; }
    }
  },

  /** La espada adelante, con la cadena corriendo, se come parte de los tiros. */
  ampara(w, E, from, how) {
    const S = E.S; if (!from || !(S.k > 0.5) || BOOM.has(how) || !E.enMano) return 1; const x = from.x - E.who.pos.x, z = from.z - E.who.pos.z, l = Math.hypot(x, z) || 1, m = Math.hypot(E.mira.x, E.mira.z) || 1; if ((x * E.mira.x + z * E.mira.z) / (l * m) < 0.5) return 1;
    if (w.time > S.tapaT && w.seMira(E.boca, 90)) { S.tapaT = w.time + 0.07; w._chispas(E.boca, _w.set(x / l, 0.5, z / l), 5, 7); w.audio.play?.('rebote', E.mio ? null : E.boca, { level: 0.5, maxDist: 90, bus: 'weapons' }); if (E.mio) w.patea(E, { sube: 0.004, lado: r() * 0.004, golpe: 0.25 }); }
    return E.mio ? 0.55 : 0.4;
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.L) return; const pos = E.mio ? null : E.boca, k = S.k, chapa = S.L.some((q) => q.chapa) ? 1 : 0, carne = S.L.some((q) => !q.chapa) ? 1 : 0, corta = Math.max(S.chapa, S.carne), F = E.F.puntos; S.chapa = damp(S.chapa, chapa, 12, dt); S.carne = damp(S.carne, carne, 12, dt); S.jalon = damp(S.jalon, 0, 6, dt); S.av2 = damp(S.av2, S.on ? 1 : 0, 9, dt);
    if (!E.enMano) return;

    /* motor: ralentí a los tropezones, grito en vacío, ahogado cuando muerde chapa */
    S.ruge = damp(S.ruge, k < 0.08 ? 0.27 + 0.05 * Math.sin(w.time * 7.3) * Math.sin(w.time * 2.1) : 0.3 + 0.78 * k - 0.3 * S.chapa - 0.14 * S.carne, 10, dt);
    w.bucle(E.id + 'm', MOTOR, E.mio ? 0.42 + 0.4 * k : 0.75 + 0.6 * k, pos, S.ruge * (1 + r() * 0.012 * (1 + 2 * corta)), 60);
    if (corta > 0.1) w.bucle(E.id + 'c', S.chapa >= S.carne ? CHAPA : CARNE, 0.8 * corta, pos, S.chapa >= S.carne ? 0.86 + 0.12 * Math.sin(w.time * 9) : 1, 60); else if (k > 0.25) w.bucle(E.id + 'c', CADENA, 0.6 * k, pos, 0.5 + 0.6 * k, 45);

    /* la cadena corre y todo tiembla */
    S.fase = (S.fase + dt * k * 21) % 1; const z = (S.fase - 0.5) * PASO * clamp01(k * 2) + r() * 0.0015; for (const o of P.cadena ?? []) o.position.z = o.userData.p0.z + z;
    const T = 0.0007 + 0.0022 * k + 0.0052 * corta, g = E.pose, a = S.av2, j = S.jalon, em = S.tT > 0 ? 1 : 0, vaiven = Math.sin(w.time * 5.2); S.em = damp(S.em ?? 0, em, 16, dt);
    if (E.mio) {      // la espada cruza la pantalla y el motor queda abajo: se tiene que ver qué corta
      g.p[0] = r() * T + 0.035 * a + (0.065 + 0.03 * vaiven) * corta; g.p[1] = r() * T - 0.005 * a - 0.015 * corta - 0.03 * j + 0.018 * S.em; g.p[2] = r() * T * 0.7 - 0.045 * a - 0.07 * corta - 0.1 * S.em + 0.05 * j;
      g.r[0] = r() * T * 3 - 0.02 * a - 0.04 * corta + 0.12 * j + 0.06 * corta * Math.cos(w.time * 6.7); g.r[1] = r() * T * 3 - 0.03 * a - 0.05 * corta + 0.1 * vaiven * corta; g.r[2] = r() * T * 4 - 0.05 * a - 0.07 * corta - 0.2 * j;
    } else {      // el que viene cargando la trae en alto, con la espada de plano para que se la vea, y la baja para cortar
      const alto = clamp01(k * 1.4) * (1 - a); g.p[0] = r() * T * 2; g.p[1] = r() * T * 2 + 0.05 * alto; g.p[2] = -0.1 * corta - 0.1 * S.em; g.r[0] = r() * T * 5 + 0.95 * alto + 0.08 * corta * vaiven; g.r[1] = 0.28 * vaiven * corta + (0.16 + 0.12 * vaiven) * alto; g.r[2] = r() * T * 5 - 1.15 * alto;
      if (corta > 0.3 && E.who.view) { E.who.view.kick = Math.max(E.who.view.kick, 0.25 + Math.random() * 0.3); }
    }
    if (E.mio && E.tic(dt, 18, 'tiembla') && k > 0.3) w.patea(E, { sube: r() * (0.0005 + 0.002 * corta), lado: r() * (0.0005 + 0.0022 * corta), rola: r() * (0.002 + 0.006 * corta), golpe: 0.02 + 0.1 * corta });

    if (!w.seMira(E.boca, 90)) return; const ajena = !E.mio, cerca = w.seMira(E.boca, ajena ? 80 : 45);
    /* humo azul del escape */
    if (cerca && Math.random() < dt * (3 + 15 * k)) { enArma(w, E, ...F.escape[0], _v); _w.set(r() * 0.2, 0.5 + 0.4 * k, r() * 0.2).addScaledVector(E.dir, -0.4); w.nube(_v, { vel: _w, c: [0.52, 0.62, 0.86], s: ajena ? 0.08 : 0.035, s1: ajena ? 0.5 + 0.8 * k : 0.34 + 0.4 * k, vida: ajena ? 0.8 + 0.9 * k : 0.7 + 0.5 * k, alfa: ajena ? 0.55 : 0.24 + 0.12 * k, cae: -0.5 }); }      // el que viene con la sierra deja una estela azul: se lo ve antes de tenerlo encima
    /* los dientes de diamante encendidos */
    S.luz ??= dientes(E); if (S.luz) { const u = S.luz.u; u.uK.value = k * (0.75 + Math.random() * 0.5) * (1 + 1.2 * S.chapa) * (ajena ? 2.6 : 1); u.uF.value = (w.time * 13) % 1; u.uC.value.setRGB(0.8 + 0.6 * corta, 0.9 - 0.25 * S.chapa - 0.6 * S.carne, 1.1 - 0.7 * S.chapa - 0.9 * S.carne); }
    /* tirón: polvo atrás y chispas del piso */
    if (em && E.tic(dt, 30, 'pol')) { const s = E.who.pos; _v.set(s.x + r() * 0.3, s.y + 0.1, s.z + r() * 0.3); w.nube(_v, { vel: _w.set(-S.tx * 2 + r(), 0.8, -S.tz * 2 + r()), c: [0.42, 0.34, 0.27], s: 0.25, s1: 1.1, vida: 0.7, alfa: 0.35, cae: 0.4 }); if (E.mio) { const c = w.ctx.camera.position; _v.set(c.x + S.tx * 2.2 + r() * 1.5, c.y + r() * 0.8, c.z + S.tz * 2.2 + r() * 1.5); w.destello(_v, { vel: _w.set(-S.tx * 16, 0, -S.tz * 16), s: 0.016, s1: 0.01, vida: 0.16, k: 2.2, c: [0.9, 0.95, 1], tile: TILE.STREAK, estira: 0.5, freno: 0, gira: false }); } }
    if (!S.on || k < 0.5) return;

    /* lo que salta de lo que corta */
    for (const q of S.L) {
      const p = _p.copy(q.p);
      if (E.mio) { const c = w.ctx.camera.position; enArma(w, E, 0, 0.075, q.chapa ? -0.95 : -0.82, _a).sub(c).normalize(); p.copy(c).addScaledVector(_a, clamp(q.p.distanceTo(c) - (q.chapa ? 0.08 : 0.28), 0.75, 2.6)); }      // en la mano, donde se ve entrar la espada
      else if (q.p.distanceTo(E.boca) < 1.4) p.lerp(E.boca, 0.3);
      if (q.chapa) {
        if (E.tic(dt, 30, 'chi')) { const lado = Math.random() < 0.7 ? -1 : 1; if (E.mio) _n.set(E.mira.z * -lado, 0, E.mira.x * lado).multiplyScalar(0.55).addScaledVector(q.n, 0.12); else _n.copy(q.n).multiplyScalar(0.7).addScaledVector(E.mira, -0.35); _n.x += r() * 0.4; _n.y += 0.3 + Math.random() * 0.6; _n.z += r() * 0.4; w._chispas(p, _n.normalize(), 3, E.mio ? 6 + Math.random() * 5 : 10 + Math.random() * 5, 1.15); w.luz(p, [1, 0.72, 0.36], 16 + Math.random() * 22, 0.07, 9); w.destello(p, { s: 0.2 + Math.random() * 0.16, s1: 0.05, vida: 0.06, k: 15, c: [1, 0.82, 0.5], tile: TILE.FLASH_CORE }); }
        if (E.tic(dt, 13, 'bra')) { w.destello(_v.copy(p).addScaledVector(E.mira, 0.1), { vel: _w.set(r() * 0.8, -0.4, r() * 0.8), s: 0.045, s1: 0.02, vida: 0.7, k: 16, c: [1, 0.55, 0.16], c1: [0.9, 0.12, 0.02], cae: 6 }); if (Math.random() < 0.5) w.nube(p, { vel: _w.set(r() * 0.5, 1, r() * 0.5), c: [0.3, 0.3, 0.32], s: 0.12, s1: 0.9, vida: 1, alfa: 0.2 }); }
      } else {
        const g = E.mio ? 1.2 : q.t.isPlayer ? 0.8 : 2.6; for (let i = E.tic(dt, 30, 'san') ? 3 : 0; i > 0; i--) { _w.copy(q.n).multiplyScalar(0.6 + Math.random() * 2.6); _w.x += r() * 3.4; _w.y += 1 + Math.random() * 3.2; _w.z += r() * 3.4; w.nube(p, { vel: _w, c: [0.34, 0.026, 0.02], s: (0.016 + Math.random() * 0.026) * g, s1: 0.014, vida: 0.7, tile: TILE.DROPLET, estira: 0.5, freno: 0.8, cae: 15, alfa: 0.95, suave: 0.05 }); }
        if (E.tic(dt, 17, 'nie')) { _w.copy(q.n).multiplyScalar(0.6); _w.x += r() * 1.8; _w.y += 0.8 + Math.random() * 1.4; _w.z += r() * 1.8; w.nube(p, { vel: _w, c: [0.4, 0.032, 0.026], s: 0.125 * g, s1: 0.3 + 0.45 * g, vida: 0.5, tile: TILE.MIST, freno: 4.5, cae: 3, alfa: E.mio ? 0.75 : 0.9, suave: 0.1 }); }
        if (E.tic(dt, 3, 'man')) { w.fx.bloodSpatterBehind?.(p, _v.copy(E.mira).setY(E.mira.y - 0.35).normalize()); w.audio.play?.('impact', p, { surface: 'flesh', energy: 0.8 }); }
      }
      if (q.t.team && !FACCIONES[q.t.team]?.vivo && !q.t.isVehicle && E.tic(dt, 16, 'ace')) { _w.copy(q.n).multiplyScalar(2); _w.x += r() * 2; _w.y += 1.5; _w.z += r() * 2; w.nube(p, { vel: _w, c: [0.05, 0.045, 0.04], s: 0.045, s1: 0.03, vida: 0.7, tile: TILE.DROPLET, estira: 0.5, freno: 0.8, cae: 15, alfa: 0.95 }); }      // al autómata le salta aceite
    }
    /* pasada por una pared, un árbol o el piso */
    if (!S.L.length && E.tic(dt, 24, 'pared')) {
      const T = w.toca(E.ojo, E.mira, 1.9, E.team); if (!T.hit || T.t) return; const p = T.punto, m = T.sup === 'metal', blando = T.sup === 'wood' || T.sup === 'foliage' || T.sup === 'dirt' || T.sup === 'sand' || T.sup === 'snow'; _n.copy(T.normal); _n.x += r() * 0.5; _n.y += 0.4; _n.z += r() * 0.5;
      if (!blando) { w._chispas(p, _n, m ? 3 : 1, 9); if (Math.random() < 0.4) w.luz(p, [1, 0.72, 0.36], 12, 0.06, 6); } w.nube(p, { vel: _w.copy(_n).multiplyScalar(2), c: T.sup === 'wood' ? [0.62, 0.45, 0.26] : T.sup === 'foliage' ? [0.2, 0.3, 0.12] : [0.5, 0.47, 0.42], s: 0.05, s1: blando ? 0.35 : 0.5, vida: 0.7, alfa: m ? 0.1 : 0.4, cae: blando ? 4 : 0.5 });
    }
  },
};
