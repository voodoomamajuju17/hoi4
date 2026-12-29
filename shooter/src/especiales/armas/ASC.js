import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';

/**
 * LANZAENJAMBRE ASAMBLEA — «a cada uno, según su posición». El gatillo no tira: vota. Mientras se lo mantiene, cada enemigo que pasa por la mira queda
 * fijado (hasta ocho, y si no hay más gente se repite); al soltar salen todos los cohetitos de una, suben, se abren en abanico y caen arriba de cada
 * uno por encima de la cobertura. Un techo, el humo o una buena corrida los frenan. Ocho juntos le cortan la oruga a un tanque.
 *
 *   E.S.F       fijados de esta vuelta: [{ t, k }] (k: qué tan cerrada está la marca)
 *   E.S.cola    los que faltan salir: [{ t, celda }]
 *   w._asa      { esp, L: cohetes en el aire, E: estelas }: de la batalla en curso
 */
const N = 'Lanzaenjambre Asamblea', CUPO = 8, LEJOS = 85, GRADOS = 9, NUEVO = 0.16, OTRA = 0.3, SALE = 0.045, RECARGA = 2.3, GENTE = 36, CHAPA = 62, RADIO = 1.9, VIDA = 4.2, CIEGO = 6.5, CIEGO_YO = 11;      // CIEGO: metros finales en los que ya no doblan (al jugador le dan más aire para salir corriendo)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0), FRENTE = new THREE.Vector3(0, 0, -1);
const r = () => (Math.random() - 0.5) * 2, vivo = (t) => !!t?.alive && !(t.vehicle && !t.vehicle.def.fija);

/* ---------------------------------------------------------------- sonidos */
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16], nota = (i) => 587 * 2 ** (ESCALA[i] / 12), SON = {};
ESCALA.forEach((_, i) => (SON['asa_tic' + i] = { eco: 0.15, capas: [{ onda: 'square', f: nota(i), n: 0.13, a: 0.002, d: 0.055, lp: 3600 }, { onda: 'sine', f: nota(i) * 2, n: 0.16, a: 0.002, d: 0.09 }, { golpe: [[1900 + i * 160, 18, 0.4, 0.02], [680 + i * 40, 12, 0.3, 0.035]], n: 5 }] }));
[[2300, 760, 0.42], [3100, 1100, 0.34], [1800, 520, 0.5], [2700, 1500, 0.3]].forEach(([f, f1, d], i) => {
  SON['asa_sale' + i] = [{ onda: 'sine', f: 210 + i * 22, f1: 62, n: 0.7, a: 0.002, d: 0.07 }, { ruido: 'white', f, f1, q: 0.8, n: 0.85, a: 0.003, d }, { golpe: [[1240 + i * 210, 14, 0.4, 0.03], [520, 9, 0.4, 0.04]], n: 6 }];
  SON['asa_silba' + i] = { eco: 0.5, capas: [{ onda: 'sine', f: 2050 + i * 370, f1: 720 + i * 170, n: 0.3, a: 0.06, d: 0.5 }, { onda: 'triangle', f: 1010 + i * 190, f1: 380 + i * 80, n: 0.16, a: 0.06, d: 0.5 }, { ruido: 'pink', f: 2600, f1: 900, q: 1.6, n: 0.5, a: 0.08, d: 0.42 }] };
});
const PANAL = { osc: [{ t: 'sawtooth', f: 176, g: 0.07 }, { t: 'sawtooth', f: 187, g: 0.06 }, { t: 'sawtooth', f: 233, g: 0.045 }, { t: 'square', f: 352, g: 0.015 }], lp: 1500, ruido: { tipo: 'bandpass', f: 2600, q: 0.9, g: 0.12 }, am: { f: 33, k: 0.55 } };
const BUSCA = { osc: [{ t: 'triangle', f: 196, g: 0.1 }, { t: 'sine', f: 392, g: 0.05 }], lp: 1200, ruido: { tipo: 'bandpass', f: 3900, q: 6, g: 0.05 }, am: { f: 9, k: 0.7, t: 'square' } };

/* ------------------------------------------------------- el cohetito y su estela */
let _geo = null, _mat = null, _fuego = null, _llama = null, _leds = null;
/** Un cohetito de panal: cuerpo blanco, punta y aletas rojas. Mira para −z. */
const cohete = () => {
  if (_geo) return _geo; const pinta = (g, c) => { const k = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, X = Math.PI / 2, L = [];
  L.push(pinta(new THREE.CylinderGeometry(0.026, 0.026, 0.27, 10).rotateX(X), 0xe9e4d8), pinta(new THREE.ConeGeometry(0.026, 0.085, 10).rotateX(-X).translate(0, 0, -0.1775), 0xc21a1a), pinta(new THREE.CylinderGeometry(0.0275, 0.0275, 0.022, 10).rotateX(X).translate(0, 0, -0.085), 0xb01818), pinta(new THREE.CylinderGeometry(0.0272, 0.0272, 0.012, 10).rotateX(X).translate(0, 0, 0.03), 0x202428), pinta(new THREE.CylinderGeometry(0.019, 0.026, 0.03, 10).rotateX(X).translate(0, 0, 0.148), 0x202428));
  for (let i = 0; i < 4; i++) L.push(pinta(new THREE.BoxGeometry(0.004, 0.05, 0.062).translate(0, 0.045, 0.1).rotateZ(i * X + 0.785), 0xc21a1a));
  return (_geo = mergeGeometries(L.map((g) => g.toNonIndexed())));
};
const malla = () => {
  _mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 }); _llama ??= new THREE.ConeGeometry(0.03, 0.3, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.31); _fuego ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(16, 5.2, 1.7), toneMapped: false });
  const g = new THREE.Group(), c = new THREE.Mesh(cohete(), _mat), f = new THREE.Mesh(_llama, _fuego); g.add(c, f); for (const o of [c, f]) o.userData.owNoShadow = true; g.userData.llama = f; return g;
};

/** Estelas finas: una tira por cohete que siempre mira a la cámara, se ensancha y se deshace. Una sola malla para todas. */
const TR = 36, PT = 60, PASO = 0.72, DURA = 1.5;
const VERT = `attribute vec3 aT; attribute vec4 aE; uniform float uT, uVida, uA0, uA1; varying vec4 vE; varying float vZ, vS;
void main() { float s = max(0., uT - aE.x), q = min(1., s / uVida); vec3 p = position; float f = aE.z * 1.15 + aE.w * 9.;
  p += vec3(sin(f + s * 1.7), .45 + .5 * sin(f * .71 + s * 1.2), cos(f * 1.13 + s * 1.5)) * (.24 * q * q + .05 * q);
  vec3 l = cross(aT, cameraPosition - p); float n = length(l); vS = n / max(length(aT) * distance(cameraPosition, p), 1e-4); float an = mix(uA0, uA1, pow(q, .6)); l /= max(n, 1e-4); p += l * aE.y * max(an, distance(cameraPosition, p) * .0011) * .5;
  vec4 m = viewMatrix * vec4(p, 1.); vZ = -m.z; vE = vec4(s, aE.y, aE.z, aE.w); gl_Position = projectionMatrix * m; }`;
const FRAG = `uniform float uVida, uAlfa, uCerca; uniform vec3 uTono, uSunCol, uAmbTop, uAmbBot; uniform vec4 uFog; varying vec4 vE; varying float vZ, vS;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ru(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
void main() { float q = min(1., vE.x / uVida), d = vE.y, b = pow(1. - d * d, 1.4); float n = ru(vec2(vE.z * 1.9 + vE.w * 31., d * 1.4 + vE.w * 7. - vE.x * .8)) * .65 + ru(vec2(vE.z * 5.3, d * 3. + vE.w * 13.)) * .35;
  float a = b * uAlfa * pow(1. - q, 1.25) * mix(1., smoothstep(.22, .8, n) * 1.5, smoothstep(.03, .45, q)), hot = exp(-vE.x * 26.) * b;
  vec3 c = uTono * (mix(uAmbBot, uAmbTop, .62 + d * .2) + uSunCol * (.42 + .2 * n)) * .3183; c = mix(c, uFog.rgb, 1. - exp(-uFog.w * vZ)); c += vec3(1., .34, .12) * hot * 11.;
  a = clamp(max(a, hot), 0., 1.) * clamp((vZ - .4) / uCerca, .04, 1.) * mix(.12, 1., smoothstep(.05, .32, vS));                 // vista de punta sería un cartel: ahí manda el humo suelto
  if (a < .004) discard; gl_FragColor = vec4(c, a); }`;
/** Tiras de humo que quedan dibujadas en el aire detrás de lo que vuela. `o` cambia el ancho, el tono y lo que duran (las usa también Nyati). */
export class Estelas {
  constructor(w, o = {}) {
    this.dura = o.dura ?? DURA; this.cada = o.cada ?? PASO;
    const V = TR * PT * 2, g = new THREE.BufferGeometry(), at = (k, n) => { const a = new THREE.BufferAttribute(new Float32Array(V * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, idx = [], U = w.fx.lit?.uniforms ?? {}, sol = (k, v) => U[k] ?? { value: v };
    this.P = at('position', 3); this.T = at('aT', 3); this.X = at('aE', 4); for (let k = 0; k < TR; k++) for (let i = 0; i < PT - 1; i++) { const v = (k * PT + i) * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setIndex(idx);
    this.u = { uT: { value: 0 }, uVida: { value: this.dura }, uA0: { value: o.a0 ?? 0.055 }, uA1: { value: o.a1 ?? 0.36 }, uAlfa: { value: o.alfa ?? 0.95 }, uCerca: { value: o.cerca ?? 4 }, uTono: { value: new THREE.Color(...(o.tono ?? [1.1, 1.1, 1.12])) }, uSunCol: sol('uSunCol', new THREE.Vector3(3, 2.9, 2.7)), uAmbTop: sol('uAmbTop', new THREE.Vector3(0.7, 0.8, 1)), uAmbBot: sol('uAmbBot', new THREE.Vector3(0.4, 0.4, 0.4)), uFog: sol('uFog', new THREE.Vector4(0.6, 0.65, 0.7, 0)) };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 9; Object.assign(this.mesh.userData, { owNoShadow: true, owNoPrepass: true, owProbe: true });
    this.libre = Array.from({ length: TR }, () => ({ hasta: -1, s: 0, u: new THREE.Vector3() })); w.group.add(this.mesh);
  }
  /** Reserva una tira que arranca en `p`. */
  toma(p, T) { let k = 0; for (let i = 1; i < TR; i++) if (this.libre[i].hasta < this.libre[k].hasta) k = i; const S = this.libre[k]; S.s = 0; S.w = Math.random(); S.u.copy(p); S.hasta = T + this.dura; for (let i = 0; i < PT; i++) this._pone(k, i, p, FRENTE, T, 0, S.w); this._sube(k); return k; }
  _pone(k, i, p, d, T, s, w) { const v = (k * PT + i) * 2, P = this.P.array, D = this.T.array, X = this.X.array; for (let e = 0; e < 2; e++) { const a = (v + e) * 3, b = (v + e) * 4; P[a] = p.x; P[a + 1] = p.y; P[a + 2] = p.z; D[a] = d.x; D[a + 1] = d.y; D[a + 2] = d.z; X[b] = T; X[b + 1] = e ? 1 : -1; X[b + 2] = s; X[b + 3] = w; } }
  _sube(k) { for (const [A, n] of [[this.P, 3], [this.T, 3], [this.X, 4]]) { A.addUpdateRange(k * PT * 2 * n, PT * 2 * n); A.needsUpdate = true; } }
  /** La punta de la tira sigue al cohete. */
  sigue(k, p, d, T) {
    const S = this.libre[k], l = p.distanceTo(S.u); S.hasta = T + this.dura;
    if (l > this.cada) { for (const [A, n] of [[this.P, 3], [this.T, 3], [this.X, 4]]) { const o = k * PT * 2 * n; A.array.copyWithin(o, o + 2 * n, o + PT * 2 * n); } S.s += l; S.u.copy(p); }
    this._pone(k, PT - 1, p, d, T, S.s + (l > this.cada ? 0 : l), S.w); this._sube(k);
  }
  paso(T) { this.u.uT.value = T; this.mesh.visible = this.libre.some((s) => s.hasta > T); }
  quita() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* ------------------------------------------------------------------ vuelo */
const cielo = (w) => { if (w._asa && w._asa.esp !== w.esp) { for (const m of w._asa.L) m.g?.removeFromParent(); w._asa.E?.quita(); w._asa = null; } return (w._asa ??= { esp: w.esp, L: [], E: null, G: [], n: 0, aviso: -9, encima: -9 }); };
/** Dónde está en el mundo un punto del arma. En primera persona se corrige el lente, igual que la boca. */
const enArma = (w, E, p, out) => {
  const o = E.mio ? E.piezas.cuerpo?.[0] : E.g?.visible ? E.g : null; if (!o) return out.copy(E.boca); out.fromArray(p).applyMatrix4(o.matrixWorld); if (!E.mio) return out;
  const cam = w.ctx.camera, k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((w.ctx.viewCamera.fov * Math.PI) / 360); _q.copy(cam.quaternion).invert(); out.sub(cam.position).applyQuaternion(_q); out.x *= k; out.y *= k; return out.applyQuaternion(cam.quaternion).add(cam.position);
};
/** Sale un cohete de la celda `i`. */
const sale = (w, E, q, animate) => {
  const A = cielo(w), i = q.celda, T = q.t, m = { who: E.who, team: E.team, sk: E.mio ? 1 : w.niveles[E.team].dmg, t: 0, T, ts: q.ts, i, p: new THREE.Vector3(), d: new THREE.Vector3(), meta: new THREE.Vector3(), v: 15, vm: 32 + ((i * 5) % 8) * 0.85, fase: i * 2.4, fin: false, hum: 0.1 + i * 0.012, g: null, e: -1, n: A.n++ };
  enArma(w, E, E.F.puntos.celdas[i], m.p); if (!w.phys.lineOfSight(E.ojo, m.p, w.phys.MASK.WORLD)) m.p.copy(E.ojo);
  const lado = ((i % 4) - 1.5) / 1.5, x = -E.mira.z, z = E.mira.x, l = Math.hypot(x, z) || 1; m.lx = x / l; m.lz = z / l;
  if (T) { w.medio(T, m.meta); } else m.meta.copy(E.mio ? E.punto : _a.copy(E.ojo).addScaledVector(E.mira, LEJOS));
  // con poco techo no suben: van derecho por el pasillo
  const D = m.meta.distanceTo(m.p), h = w.phys.raycast(E.ojo, ARRIBA, 14, w.phys.MASK.WORLD), aire = h.hit ? h.distance : 14, K = T ? clamp((aire - 1.6) / 9, 0, 1) : 0; m.D0 = Math.max(6, Math.hypot(m.meta.x - m.p.x, m.meta.z - m.p.z)); m.y0 = m.p.y; m.pica = T?.isVehicle && !T.dron && !T.def.fly ? 0.5 : 1;                       // a los de chapa les caen en picada, sobre el techo
  m.vm *= clamp(0.35 + D / 40, 0.5, 1); m.alto = Math.min(D * 0.27 + 0.6, 12.5) * (0.82 + ((i * 3) % 8) * 0.045) * K * (T?.def?.fly || T?.dron ? 0.25 : 1); m.abre = lado * (1 + D * 0.09) * Math.max(K, 0.15) * (T ? 1 : 0);
  m.d.copy(E.mira); if (T) { m.d.y += 0.8 * K + 0.03; m.d.x += m.lx * lado * 0.4 * K; m.d.z += m.lz * lado * 0.4 * K; } else m.d.copy(m.meta).sub(m.p); m.d.normalize();
  if (animate) { m.g = A.G.pop() ?? malla(); m.g.position.copy(m.p); m.g.quaternion.setFromUnitVectors(FRENTE, m.d); m.g.scale.setScalar(0.8); w.group.add(m.g); A.E ??= new Estelas(w); m.e = A.E.toma(m.p, w.time); }
  A.L.push(m); return m;
};
const revienta = (w, A, m, R, animate) => {
  const t = R?.hit ? R.t : null; if (R?.hit) m.p.copy(R.punto).addScaledVector(R.normal, 0.1);
  if (t?.isVehicle) {
    w.lastima(m.who, t, (t.dron ? 46 : CHAPA) * m.sk, N, { tipo: 'hueca', punto: m.p, dir: m.d });
    // la asamblea entera sobre un solo tanque: se queda sin oruga (o con el motor prendido, si vuela)
    if (t.alive && !t.dron && !t.def.fija && !t.sola && t.kind !== 'bestia' && t._rompe) { const q = (t._asaG ??= { n: 0, T: 0 }); if (w.time > q.T) q.n = 0; q.n++; q.T = w.time + 1.6; if (q.n === 6) t._rompe(t.def.fly ? 'motor' : 'oruga', w.rnd() < 0.5 ? 1 : -1, m.who, m.p.clone()); }
  }
  w.explode(m.p.clone(), RADIO, GENTE * m.sk, m.who, m.team, { direct: t?.isVehicle ? t : null, how: N, tipo: 'granada' });
  if (animate && w.seMira(m.p, 110)) { w.destello(m.p, { s: 0.5, s1: 1.9, vida: 0.12, k: 9, c: [1, 0.86, 0.78], c1: [1, 0.2, 0.12], tile: TILE.RING }); for (let i = 0; i < 9; i++) w.destello(m.p, { vel: _a.set(r() * 9, 2 + Math.random() * 8, r() * 9), s: 0.045, s1: 0.02, vida: 0.35 + Math.random() * 0.3, k: 20, c: [1, 0.3, 0.16], tile: TILE.STREAK, estira: 0.09, cae: 14, freno: 1.2 }); }
};
/** Un dron que cuida a su dueño también ataja estos. */
const atajado = (w, m) => { for (const d of w.drones) if (d.alive && d.team !== m.team && d.modo === 'cuidar' && d.listo <= 0 && d.dueno?.alive && !(w.time < (d.tonto ?? 0)) && d.c.distanceTo(m.p) < 9 && d.dueno.pos.distanceTo(m.p) < 9 && w.seVen(d.c, m.p)) { d.listo = 5; d.atajo = { p: m.p.clone(), t: 0.14 }; w.suena('dron_tira', d.c, false, { maxDist: 80 }); if (d.dueno.isPlayer) w.note(`${d.name} bajó un cohetito`, '+25'); d.dueno.score += 25; return true; } return false; };

/** El siguiente a fijar: primero el que menos tenga, después el más centrado. */
/** Se murió el que buscaba y no queda ninguno de los fijados cerca: va por otro que esté al lado (al jugador no, que no tuvo aviso). */
const otro = (w, m) => { let bd = 81; w.porEnemigo(m.team, (t) => { if (t.isVehicle || t.isPlayer || t.senuelo) return; const q = t.pos.distanceToSquared(m.meta); if (q < bd && !w.tapaHumo(m.p, w.medio(t, _a))) { bd = q; m.T = t; } }); };
const elige = (w, E) => { const F = E.S.F; let b = null, bk = 1e9; for (const { t, c } of w.enCono(E.ojo, E.mira, LEJOS, GRADOS, E.team, { solo: (t) => !t.def?.avion && !t.senuelo })) { let n = 0; for (const f of F) if (f.t === t) n++; const k = n * 10 + (1 - c) * 100; if (k < bk && !w.tapaHumo(E.ojo, w.medio(t, _a))) { bk = k; b = t; b._asaN = n; } } return b; };
const avisa = (w, texto) => { const A = cielo(w); if (w.time - A.aviso > 5) { A.aviso = w.time; w.note(texto, ''); } };
const esYo = (w, t) => !!t && (t.isPlayer || (t.isVehicle && w.me.vehicle === t));
let conoPx = 60;

export default {
  n: N, d: 'Fija hasta ocho enemigos y les larga un cohetito a cada uno, por arriba de la cobertura.', como: 'Mantené el gatillo y pasales la mira por encima: cada tic es uno fijado. Soltá y salen todos.', tiros: 72, unidad: 'cohetitos',
  def: { vel: 0.86, hipPos: [0.17, -0.235, -0.3], hipRot: [-0.02, 0.1, -0.06], adsFov: 0.86, adsTime: 0.36, recoil: { kickBack: 0.03, kickUp: 0.006, roll: 0.03, pitch: 0.004 } },
  mira: { tipo: 'guia', carga: true, get r() { return conoPx; } },
  bot: { de: 9, a: 75, busca: 110, veh: 1, drones: true, aire: true, error: 0.012, quiere: (w, E, T) => !T.def?.avion && !T.senuelo && !(T.torreta && !T.dron),       // lo que no se puede fijar, al fusil
    /** El bot aprieta, junta de cuatro a ocho y suelta (cinco si es para uno solo). */
    gatillo(w, E, T, d, dt) { const S = E.S; if (E.cd > 0 || S.cola?.length) { S.junta = 0; S.bt = 0.15 + w.rnd() * 0.35; return false; } if ((S.bt -= dt) > 0) return false; S.junta ||= 4 + ((w.rnd() * 5) | 0); S.apT = (S.apT ?? 0) + dt; const n = S.F?.length ?? 0; if (n >= Math.min(S.junta, E.tiros) || (n > 4 && S.F.every((f) => f.t === S.F[0].t)) || (S.apT > 1.9 && n > 1)) { S.apT = 0; S.bt = 0.4; return false; } return true; } },
  sonidos: { ...SON,
    asa_lleno: [{ onda: 'square', f: 1175, n: 0.12, a: 0.002, d: 0.07, lp: 4200 }, { onda: 'square', f: 1760, n: 0.12, a: 0.002, d: 0.12, lp: 4200, t: 0.07 }],
    asa_nada: [{ onda: 'square', f: 330, f1: 260, n: 0.12, a: 0.002, d: 0.09, lp: 2000 }],
    asa_cierra: [{ golpe: [[1500, 16, 0.5, 0.025], [610, 11, 0.6, 0.045]], n: 17 }, { ruido: 'white', f: 3400, f1: 2200, q: 1.4, n: 0.3, a: 0.002, d: 0.03 }],
    asa_lista: [{ golpe: [[240, 10, 0.8, 0.1], [880, 15, 0.5, 0.06]], n: 18 }, { onda: 'sine', f: 880, n: 0.13, a: 0.004, d: 0.08, t: 0.06 }, { onda: 'sine', f: 1318, n: 0.13, a: 0.004, d: 0.14, t: 0.13 }],
    asa_bandada: { eco: 0.8, capas: [{ onda: 'sine', f: 96, f1: 40, n: 0.85, a: 0.004, d: 0.3 }, { onda: 'sawtooth', f: 130, f1: 330, n: 0.2, a: 0.05, d: 0.6, lp: 1700 }, { onda: 'sawtooth', f: 139, f1: 352, n: 0.17, a: 0.05, d: 0.62, lp: 1700 }, { ruido: 'pink', f: 700, f1: 2400, q: 0.6, n: 0.8, a: 0.04, d: 0.55 }] } },

  agarra(w, E) { Object.assign(E.S, { F: [], cola: [], tf: 0, ts: 0, ap: false, nada: 0, usa: 0, vol: null, k: 0, golpe: 0, ab: new Array(8).fill(0), va: new Array(8).fill(0), cer: 8, bt: 0.2 }); if (E.mio && typeof document !== 'undefined') E.S.U = Math.max(0.85, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16) || 1; for (const o of E.piezas.tapa ?? []) o.rotation.x = o.userData.r0.x; },
  guarda(w, E) { for (const o of E.piezas.tapa ?? []) o.rotation.x = o.userData.r0.x; E.S.led?.removeFromParent(); E.S.led = null; E.marcas = E.aviso = E.sub = null; E.S.F = []; E.S.cola = []; },
  ocupada: (E) => !!E.S.cola?.length,

  paso(w, E, dt, animate) {
    const S = E.S; for (let i = S.F.length - 1; i >= 0; i--) if (!vivo(S.F[i].t)) S.F.splice(i, 1);
    if (!E.enMano) { if (S.cola.length) { E.cd = S.cd = RECARGA; S.cer = 0; } S.F.length = S.cola.length = 0; S.ap = false; if (E.mio) E.marcas = E.aviso = E.sub = null; return; }
    const antes = S.cd ?? 0; S.cd = E.cd; if (antes > 0 && E.cd <= 0) { S.usa = 0; w.suena('asa_lista', E.boca, E.mio, { level: 0.7, maxDist: 30 }); }
    // apretado: va fijando
    if (E.gatillo && E.cd <= 0 && !S.cola.length && E.tiros > 0) {
      if (!S.ap) { S.ap = true; S.tf = 0.06; S.nada = 0; S.otra = 0; } S.tf -= dt; S.otra -= dt; const cupo = Math.min(CUPO, Math.ceil(E.tiros));
      if (S.F.length < cupo && S.tf <= 0) {
        const t = elige(w, E); S.tf = 0.05; if (!t) S.nada += 0.05; else if (!t._asaN || S.otra <= 0) {
          const n = S.F.push({ t, k: 0, a: E.t }); S.tf = NUEVO; S.otra = OTRA; S.nada = 0; t.spotted = Math.max(t.spotted ?? 0, w.time + 1.5); w.suena('asa_tic' + (n - 1), E.boca, E.mio, { level: E.mio ? 0.8 : 0.45, maxDist: 45 }); if (n === cupo) w.suena('asa_lleno', E.boca, E.mio, { level: 0.8, maxDist: 45 }); w.seOye(E, 14); if (E.mio) w.patea(E, { sube: 0.0004, lado: r() * 0.0003, rola: 0.002, golpe: 0.05 });
          if (esYo(w, t)) { if (w.time - (S.pi ?? -9) > 0.28) { S.pi = w.time; w.sound('fijado', null); } avisa(w, w.me.vehicle ? 'Te están fijando el vehículo' : 'Te están fijando: buscá un techo o corré'); }
        }
      }
    } else if (S.ap) {
      // soltó: a votar con los pies. Se reparten salteados, para que cada blanco reciba el suyo primero
      S.ap = false; S.ts = 0; const F = S.F, vistos = new Set(), a = [], b = []; for (const f of F) (vistos.has(f.t) ? b : (vistos.add(f.t), a)).push(f.t); const ts = [...vistos];
      if (F.length) S.cola = [...a, ...b].map((t, i) => ({ t, ts, celda: i })); else if (E.mio) { S.cola = [0, 1].slice(0, Math.ceil(E.tiros)).map((i) => ({ t: null, ts, celda: 5 + i })); S.ts = 0.09; }
      if (S.cola.length) { S.n0 = S.cola.length; S.golpe = 0.5 + S.n0 * 0.06; w.suena('asa_bandada', E.boca, E.mio, { level: 0.35 + S.n0 * 0.08, maxDist: 160 }); w.seOye(E, 80); if (E.mio) { S.vol = ts; S.volT = 3.4; } if (S.vol?.length === 0) S.vol = null; } S.F = [];
    }
    // van saliendo
    if (S.cola.length) {
      S.ts -= dt; while (S.ts <= 0 && S.cola.length && E.tiros > 0) {
        const q = S.cola.shift(), m = sale(w, E, q, animate); S.ts += SALE; S.usa |= 1 << q.celda; E.gasta(1); w.seOye(E, 80); w.patea(E, { sube: 0.0032, lado: r() * 0.0022, rola: 0.009, golpe: 0.16, sacude: 0.035 });
        if (animate) {
          w.suena('asa_sale' + (m.n % 4), E.boca, E.mio, { level: E.mio ? 0.5 : 0.8, maxDist: 150 }); if (m.n % 2) w.suena('asa_silba' + ((m.n >> 1) % 4), m.p, false, { level: 0.55, maxDist: 110 }); w.luz(m.p, [1, 0.45, 0.28], 26, 0.06, 9);
          if (w.seMira(m.p, 120)) { w.destello(m.p, { s: E.mio ? 0.12 : 0.34, s1: 0.04, vida: 0.06, k: 12, c: [1, 0.6, 0.42], tile: TILE.FLASH_CORE }); for (let i = 0; i < 2; i++) w.nube(m.p, { vel: _a.copy(m.d).multiplyScalar(2.5 + Math.random() * 3).add(_b.set(r() * 0.7, r() * 0.5, r() * 0.7)), c: [0.86, 0.86, 0.88], s: 0.1, s1: 0.75, vida: 0.8, alfa: 0.26, freno: 3 }); }
        }
        if (esYo(w, q.t)) { w.sound('pitido', w.me.pos, true); const A = cielo(w); if (w.time - A.encima > 4) { A.encima = w.time; w.note(w.me.vehicle ? '¡Cohetitos encima tuyo! Movelo' : '¡Cohetitos encima tuyo! Corré', ''); } }
      }
      if (E.tiros <= 0) S.cola.length = 0; if (!S.cola.length) { E.cd = S.cd = RECARGA; S.cer = 0; }
    }
    // lo que ve el que la lleva
    if (!E.mio) { E.carga = S.F.length / CUPO; return; }
    const n = S.F.length; E.carga = E.cd > 0 ? 1 - E.cd / RECARGA : n / CUPO; E.sub = E.cd > 0 ? 'recargando' : S.ap ? `${n} de ${Math.min(CUPO, Math.ceil(E.tiros))} fijados` : null; E.aviso = !S.ap ? null : n >= Math.min(CUPO, E.tiros) ? 'Soltá' : !n && S.nada > 0.5 ? 'Pasales la mira por encima' : null;
    const M = (E.marcas = []); if (n) { for (const f of S.F) { f.k = Math.min(1, (E.t - f.a) / 0.13); let q = M.find((x) => x.t === f.t); if (!q) M.push((q = { t: f.t, k: 0, q: 0, c: '#ff4238' })); q.k = Math.max(q.k, f.k); if (f.k < 1) q.k = Math.min(q.k, 0.55 + 0.45 * f.k); q.n = ++q.q > 1 ? '×' + q.q : String(M.length); } }
    if (S.vol && (S.volT -= dt) < 0) S.vol = null; if (S.vol && !n) for (const t of S.vol) if (vivo(t)) M.push({ t, k: 1, c: 'rgba(255,255,255,.7)' });
  },

  /** Los cohetitos en el aire: suben, se abren y caen. Doblan de a poco y en los últimos metros van ciegos, así que corriendo se los esquiva. */
  siempre(w, dt, animate) {
    if (!w._asa || (w._asa.esp === w.esp && !w._asa.L.length && !w._asa.E?.mesh.visible)) return; const A = cielo(w), L = A.L;
    for (let j = L.length - 1; j >= 0; j--) {
      const m = L[j]; m.t += dt; if (m.T && !m.fin && !vivo(m.T)) { m.T = null; let bd = 15 * 15; for (const t of m.ts) if (vivo(t)) { const q = t.pos.distanceToSquared(m.meta); if (q < bd) { bd = q; m.T = t; } } if (!m.T) otro(w, m); }
      const aire = m.T && (m.T.dron || m.T.def?.fly);
      if (m.T && !m.fin) { w.medio(m.T, _c); if ((m.hum -= dt) <= 0) { m.hum = 0.16; if (w.tapaHumo(m.p, _c)) { m.T = null; m.meta.x += r1(w) * 3.5; m.meta.z += r1(w) * 3.5; } } if (m.T) m.meta.copy(_c); }
      _d.copy(m.meta).sub(m.p); const D = _d.length(), dh = Math.hypot(_d.x, _d.z); m.v = lerp(Math.min(15, m.vm), m.vm, clamp01(m.t / 0.45));
      if (!m.fin && D < (aire ? 2.5 : m.T?.isPlayer ? CIEGO_YO : CIEGO) && m.t > 0.12) { m.fin = true; if (animate && m.i % 2 === 0) w.suena('asa_silba' + (m.n % 4), m.p, false, { level: 0.8, maxDist: 70 }); }
      if (m.fin && !aire && _d.dot(m.d) < 0) m.paso = true;
      if (!m.paso && m.t > 0.1 && D > 0.3) {
        // persigue un punto del arco un poco más adelante: así sube, se abre y termina siempre en el blanco
        const q = Math.max(0, dh - clamp(m.D0 * 0.26, 4.5, 11)), x = Math.sin(Math.PI * clamp01(q / m.D0)) ** m.pica, f = dh > 0.1 ? 1 - q / dh : 1; _d.x *= f; _d.z *= f; _d.y = lerp(m.meta.y, m.y0, clamp01(q / m.D0)) + m.alto * x - m.p.y; const l = m.abre * x; _d.x += m.lx * l; _d.z += m.lz * l; _d.normalize();
        const an = Math.acos(clamp(m.d.dot(_d), -1, 1)), g = (m.fin ? 6 : 4.3) * dt; if (an > 1e-4) m.d.lerp(_d, Math.min(1, g / an)).normalize();
      }
      const st = m.v * dt, R = w.toca(m.p, m.d, st + 0.04, m.team); let boom = R.hit; if (!boom) { const s = _a.copy(m.meta).sub(m.p).dot(m.d), pasa = m.fin && s < st && _a.addScaledVector(m.d, -s).length() < 1.5; m.p.addScaledVector(m.d, pasa ? Math.max(0, s) : st); if (pasa || m.t > VIDA || (aire && m.p.distanceTo(m.meta) < 1.1)) boom = true; else if (m.T || m.fin) boom = atajado(w, m) && (m.sk *= 0.25, true); if (w.world.map.sea != null && !w.world.map.ice && m.p.y < w.world.map.sea) boom = true; if (boom && aire && m.T.isVehicle && m.p.distanceTo(m.meta) < 1.6) { R.hit = true; R.t = m.T; R.punto.copy(m.p); R.normal.set(0, 0, 0); } }
      if (boom) { L.splice(j, 1); revienta(w, A, m, R, animate); if (m.g) { m.g.removeFromParent(); A.G.push(m.g); } continue; }
      if (!m.g) continue;
      // el tirabuzón es solo dibujo: el cohete de verdad va por el medio
      const k = 0.2 * clamp01(m.t / 0.35) * (m.fin ? clamp01(D / CIEGO) : 1), a = m.fase + m.t * (9 + (m.i % 3) * 1.7); _u.crossVectors(m.d, ARRIBA).normalize(); _l.crossVectors(_u, m.d); _a.copy(m.p).addScaledVector(_u, Math.cos(a) * k).addScaledVector(_l, Math.sin(a) * k);
      _b.copy(m.d).addScaledVector(_u, -Math.sin(a) * k * 0.55).addScaledVector(_l, Math.cos(a) * k * 0.55).normalize(); m.g.position.copy(_a); m.g.quaternion.setFromUnitVectors(FRENTE, _b); m.g.rotateZ(m.t * 7 + m.fase); m.g.scale.setScalar(lerp(0.8, 1.9 * clamp(m.p.distanceTo(w.ctx.camera.position) / 14, 1, 2.6), clamp01(m.t / 0.5))); m.g.userData.llama.scale.set(1, 1, 0.7 + Math.random() * 0.7);
      _b.multiplyScalar(0.3 * m.g.scale.x); A.E.sigue(m.e, _a.sub(_b), m.d, w.time);
    }
    if (animate) {
      A.E?.paso(w.time); let c = null, bd = 1e9; const cam = w.ctx.camera.position; for (const m of L) { const q = m.p.distanceToSquared(cam); if (q < bd) { bd = q; c = m; } }
      if (c) { w.bucle('asa_panal', PANAL, clamp(0.25 + L.length * 0.08, 0, 0.9), c.p, 0.75 + c.v * 0.012, 90); if (w.seMira(c.p, 90) && (A.ch = (A.ch ?? 0) + dt * 26) > 1) { A.ch = 0; const m = L[(Math.random() * L.length) | 0]; w.destello(m.p, { vel: _a.copy(m.d).multiplyScalar(m.v * 0.35).add(_b.set(r() * 1.5, r() * 1.5, r() * 1.5)), s: 0.05, s1: 0.01, vida: 0.35, k: 16, c: [1, 0.4, 0.2], cae: 6, tile: TILE.SPARK }); } }
    }
  },

  vista(w, E, dt, P) {
    const S = E.S, n = S.F.length, rec = E.cd > 0 ? 1 - E.cd / RECARGA : -1, cierra = rec < 0 ? 8 : Math.floor((rec - 0.3) / 0.075); if (rec >= 0 && cierra > S.cer && S.cer < 8) { S.cer++; w.suena('asa_cierra', E.boca, E.mio, { level: 0.5, maxDist: 22 }); }
    if (E.enMano && S.ap) w.bucle(E.id, BUSCA, 0.3, E.mio ? null : E.boca, 1 + n * 0.07, 24);
    // las tapas: se abren de golpe con rebote y al recargar se cierran en ola
    (P.tapa ?? []).forEach((o, i) => {
      const usada = (S.usa >> i) & 1, sale = S.cola.some((q) => q.celda === i), abre = i < n || sale || (usada && i >= cierra) ? 1 : 0, K = abre ? 420 : 150; S.va[i] += (abre - S.ab[i]) * K * dt; S.va[i] *= Math.exp(-(abre ? 17 : 24) * dt); S.ab[i] = clamp(S.ab[i] + S.va[i] * dt, 0, 1.25); if (S.ab[i] === 0 && S.va[i] < 0) S.va[i] = 0;
      o.rotation.x = o.userData.r0.x + S.ab[i] * (i < 4 ? 1.95 : 1.5);
    });
    // el arma se tensa mientras cuenta y se clava en el hombro cuando salen
    S.k = damp(S.k, S.ap ? 1 : 0, 9, dt); S.golpe = damp(S.golpe, 0, S.cola.length ? 1.5 : 7, dt); const g = S.golpe, t = S.cola.length ? 1 : 0, Q = E.pose; Q.p[0] = r() * 0.0025 * t; Q.p[1] = 0.026 * S.k + 0.012 * g + r() * 0.002 * t; Q.p[2] = 0.055 * g - 0.012 * S.k; Q.r[0] = 0.05 * g + 0.012 * S.k; Q.r[1] = 0; Q.r[2] = -0.035 * S.k + r() * 0.012 * t;
    if (rec >= 0) { const e = Math.sin(Math.PI * clamp01(rec / 0.95)); Q.p[1] -= 0.035 * e; Q.r[0] -= 0.1 * e; Q.r[2] += 0.12 * e; if (rec < 0.4 && w.seMira(E.boca, 40) && Math.random() < dt * 14) w.nube(enArma(w, E, E.F.puntos.celdas[(Math.random() * 8) | 0], _c), { vel: _b.set(r() * 0.12, 0.35, r() * 0.12), c: [0.85, 0.85, 0.87], s: 0.03, s1: 0.26, vida: 0.9, alfa: 0.2 }); }
    if (E.mio) this._tablero(w, E, P, n, rec, cierra);
    const cam = w.ctx.camera; if (E.mio) conoPx = damp(conoPx, S.ap ? ((Math.tan((GRADOS * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360)) * (innerHeight / 2)) / S.U : 40, 12, dt);
  },
  /** La cuenta del lomo: ocho cuadros en el orden de la boca. Blanco, celda con blanco; apagado, celda vacía. */
  _tablero(w, E, P, n, rec, cierra) {
    const S = E.S, c = P.cuerpo?.[0]; if (!c) return;
    if (!S.led || S.led.parent !== c) {
      if (!_leds) { const L = []; for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(0.0098, 0.0088).translate(-0.011 + ((i % 4) - 1.5) * 0.0122, (0.5 - (i >> 2)) * 0.0108, 0.0049); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3)); L.push(g); } _leds = new THREE.Mesh(mergeGeometries(L), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); _leds.userData.owNoShadow = true; _leds.position.set(0, 0.17425, -0.025); _leds.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.654, -0.756), new THREE.Vector3(0, 0.756, 0.654))); }
      S.led = _leds; c.add(_leds);
    }
    const A = _leds.geometry.attributes.color, late = 0.75 + 0.25 * Math.sin(E.t * 26); for (let i = 0; i < 8; i++) { const vacia = ((S.usa >> i) & 1 && i >= cierra) || (rec < 0 && i >= E.tiros), f = i < n ? [7 * late, 6.2 * late, 5.6 * late] : vacia ? [0.012, 0.01, 0.01] : [1.5, 0.16, 0.09]; for (let v = 0; v < 4; v++) A.setXYZ(i * 4 + v, f[0], f[1], f[2]); } A.needsUpdate = true;
  },
};
const r1 = (w) => (w.rnd() - 0.5) * 2;
