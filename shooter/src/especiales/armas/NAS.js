import * as THREE from 'three';
import { TILE, clamp01, damp, lerp } from '../ayuda.js';

/**
 * INTIHUATANA — «donde se amarra el sol». Un haz sostenido que no pega de golpe: calienta. Mientras no se mueva del mismo blanco el daño sube hasta cuatro veces, los
 * espejos se cierran sobre la lente y al final corta: pasa el blindaje y rompe lo que toca. Une al que tira con el blanco a la vista de todos, y el humo lo para.
 * La batería se llena sola a pleno sol, hasta donde le da la vida.
 */
const N = 'Intihuatana', LEJOS = 90, SUBE = 2.4, GASTO = 4, SOL = { s: 1.5, max: 60 }, CORTA = 0.7;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), CIELO = new THREE.Vector3(0, 1, 0), r = () => (Math.random() - 0.5) * 2;
/* el haz canta: una quinta que sube con el calor; en la punta, el metal que fríe */
const CANTA = { osc: [{ t: 'sine', f: 196, g: 0.16 }, { t: 'triangle', f: 294, g: 0.09 }, { t: 'sawtooth', f: 98.6, g: 0.05 }, { t: 'sine', f: 784, g: 0.035 }], lp: 2600, ruido: { tipo: 'bandpass', f: 1900, q: 2.2, g: 0.07 }, am: { f: 11, k: 0.22 } };
const FRIE = { ruido: [{ tipo: 'highpass', f: 3400, q: 0.6, g: 0.3 }, { tipo: 'bandpass', f: 720, q: 1.4, g: 0.22 }], osc: [{ t: 'sawtooth', f: 58, g: 0.06 }], lp: 700, am: { f: 19, k: 0.7, t: 'square' } };

/* --------------------------------------------------------------- lo que brilla en el arma */
const _sol = {};
/** Disco que brilla en el centro y se apaga en el borde; con `puntas`, rayos como los del sol de la bandera. */
const disco = (puntas) => {
  if (_sol[puntas]) return _sol[puntas]; const P = [0, 0, 0], C = [1, 1, 1], I = [], n = 48; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, R = !puntas || i % 4 === 0 ? 1 : i % 2 === 0 ? 0.78 : 0.62; P.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, Math.cos(a) * R, Math.sin(a) * R, 0); C.push(0.42, 0.36, 0.24, 0, 0, 0); const j = 1 + i * 2, k = 1 + ((i + 1) % n) * 2; I.push(0, j, k, j, j + 1, k + 1, j, k + 1, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return (_sol[puntas] = g);
};
const suelto = (o) => { o.userData.owNoShadow = o.userData.owNoPrepass = true; o.frustumCulled = false; o.castShadow = false; o.renderOrder = 5; return o; };
/** De ámbar a blanco dorado. */
const tinte = (c, k = 1) => [1 * k, lerp(0.6, 0.93, c) * k, lerp(0.2, 0.72, c) * k];

/* ------------------------------------------------------------------------------- reglas */
/** ¿Le da el sol de lleno? De día, sin lluvia, nubes ni techo encima. */
function alSol(w, E) {
  const S = E.S; if ((S.solT ?? -1) > w.time) return S.sol; S.solT = w.time + 0.5; const C = w.world.cielo?.id;
  S.sol = w.sol >= 1 && C !== 'nublado' && C !== 'niebla' && C !== 'tormenta' && !w.phys.raycastAny(E.ojo, CIELO, 70, w.phys.MASK.WORLD); return S.sol;
}
/** Hasta dónde llega: la lente perdona un pelo de puntería, y el humo lo frena donde empieza. Deja en S.p y S.n dónde pega; devuelve a quién. */
function pega(w, E) {
  const S = E.S; let T = w.toca(E.ojo, E.mira, LEJOS, E.team), t = T.t, dist = T.dist; S.p.copy(T.punto); S.n.copy(T.hit ? T.normal : CIELO); S.hit = T.hit; S.sup = T.sup; S.humo = false;
  if (!t) { const q = w.enCono(E.ojo, E.mira, Math.min(LEJOS, dist + 0.6), E.mio ? 0.65 : 1, E.team).find((x) => !(x.t.isVehicle && !x.t.dron)); if (q) { t = q.t; w.medio(t, S.p); S.n.copy(E.mira).negate(); S.hit = true; S.sup = null; dist = q.d; } }
  if (w.humos.length && w.tapaHumo(E.ojo, S.p)) {
    let a = 0, b = 1; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (w.tapaHumo(E.ojo, _v.lerpVectors(E.ojo, S.p, m))) b = m; else a = m; } S.p.lerpVectors(E.ojo, _w.copy(S.p), a); S.humo = true; S.hit = false; t = null;
  }
  S.d = dist; return t?.alive ? t : null;
}
/** Corta: según dónde está apoyado el haz, la oruga, la torre o el motor. */
function rompe(w, E, v) {
  const D = v.def; if (D.fija || v.sola || v.kind === 'bestia' || v.dron || v.torreta) return false; const Z = v._zona(E.mira, E.S.p), z = Z.zona, lado = Z.lado, M = v.mal;
  const O = z === 'atras' || z === 'torreA' ? ['motor', 'torre', 'oruga'] : z.startsWith('torre') || z === 'techo' ? ['torre', 'motor'] : z === 'frente' ? ['torre', 'oruga'] : ['oruga', 'motor'];
  for (const q of O) { if (M[q] > 0 || (q === 'oruga' && D.fly) || (q === 'torre' && (D.fly || !v.turret))) continue; v._rompe(q, lado, E.who, E.S.p); return true; } return false;
}
/** El bot que lo lleva busca primero vehículos: es para eso. Se le cambia el modo de elegir mientras lo tiene en la mano. */
function elige(w, E) {
  const s = E.who, B = E.A.bot; let b = null, bd = 1e9; if (s.vehicle || E.tiros < 3 || E.S.junta) return null;
  for (const v of w.vehicles) { if (!v.alive || v.team === s.team || !v.viva || v.fuera || v.def.fija || (v.def.fly && v.alt > 25)) continue; const d = v.pos.distanceTo(s.pos); if (d < B.de + 3 || d > B.a * 0.95) continue; const k = d * (v.pesado ? 0.5 : 0.85) * (v === s.target ? 0.6 : 1); if (k < bd) { bd = k; b = v; } }
  if (!b || (s.target && !s.target.isVehicle && s.target.alive && s.lostT < 0.3 && s.pos.distanceTo(s.target.pos) < 11)) return null; return s._sees(s.eye(_d), b, null) ? b : null;
}

export default {
  n: N, d: 'Junta el sol en un solo punto. Cuanto más te quedás, más quema: al final corta blindaje.', como: 'Sostené el haz sobre el mismo blanco hasta que cierren los espejos. Al sol, la batería se llena sola.', tiros: 100, unidad: 'de sol',
  def: { vel: 0.84, hipPos: [0.2, -0.25, -0.34], hipRot: [0.02, 0.12, -0.06], adsFov: 0.72, adsTime: 0.34, spreadHip: 0.3, spreadAds: 0.1, spreadMax: 1, recoil: { kickBack: 0.002, kickUp: 0.0006, roll: 0.002, pitch: 0.0004 } },
  mira: { tipo: 'haz', calor: true, lejos: LEJOS },
  bot: {
    de: 5, a: 80, veh: 1, drones: true, aire: true, error: 0.007, quiere: (w, E) => !E.S.junta,
    // contra un vehículo se queda clavado hasta cortar; contra gente, de a ratos
    gatillo: (w, E, T, d, dt) => { const S = E.S; if ((S.gt = (S.gt ?? 0) - dt) <= 0) { S.gg = !S.gg; S.gt = S.gg ? (T.isVehicle && !T.dron ? 5 + w.rnd() * 3 : 2.5 + w.rnd() * 1.5) : 0.5 + w.rnd() * 0.6; } return !!S.gg; },
  },
  sonidos: {
    inti_abre: { eco: 0.6, capas: [{ golpe: [[587, 40, 0.5, 0.28], [880, 44, 0.35, 0.22], [1318, 46, 0.2, 0.16]], n: 7 }, { onda: 'sine', f: 150, f1: 392, n: 0.45, a: 0.02, d: 0.22 }, { ruido: 'white', f: 1200, f1: 4200, q: 1.4, n: 0.3, a: 0.03, d: 0.2 }] },
    inti_cierra: [{ onda: 'sine', f: 520, f1: 140, n: 0.4, a: 0.004, d: 0.32 }, { ruido: 'pink', f: 2600, f1: 500, q: 0.8, n: 0.4, a: 0.004, d: 0.3 }, { golpe: [[440, 26, 0.3, 0.14]], n: 5, t: 0.04 }],
    inti_pleno: { eco: 0.8, capas: [{ golpe: [[784, 60, 0.5, 0.5], [1175, 60, 0.4, 0.4], [1568, 60, 0.25, 0.3]], n: 8 }, { onda: 'sine', f: 392, f1: 784, n: 0.4, a: 0.01, d: 0.2 }] },
    inti_corta: { eco: 0.5, capas: [{ ruido: 'white', f: 3600, f1: 900, q: 0.7, n: 1, a: 0.002, d: 0.3 }, { golpe: [[180, 9, 0.8, 0.3], [470, 14, 0.5, 0.2], [1260, 18, 0.3, 0.12]], n: 14 }, { onda: 'sawtooth', f: 310, f1: 55, n: 0.4, a: 0.004, d: 0.45, lp: 1600 }] },
    inti_lleno: [{ golpe: [[880, 50, 0.4, 0.2], [1318, 50, 0.25, 0.16]], n: 5 }],
  },

  agarra(w, E) {
    const S = E.S; S.p = new THREE.Vector3(); S.n = new THREE.Vector3(); S.ancla = new THREE.Vector3(); S.t = null; S.junto = E.memo ?? 0; S.k = 0; S.c = 0; S.corta = 0;
    if (!E.mio && E.who._think) { const s = E.who, P = Object.getPrototypeOf(s)._think; s._think = function () { const t0 = this.target, s0 = this.seenT; P.call(this); const q = this.esp === E ? elige(w, E) : null; if (q && q !== this.target) { this.target = q; this.seenT = q === t0 ? s0 : 0; this.lostT = 0; this.visible = true; } }; }
    const c = E.piezas.cuerpo?.[0]; if (!c || w._silent) return;      // suman luz sin tocar el alfa: el arma en la mano se compone aparte
    const g = (S.luces = new THREE.Group()), M = () => new THREE.MeshBasicMaterial({ color: 0, vertexColors: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    S.lente = suelto(new THREE.Mesh(disco(false), M())); S.lente.position.fromArray(E.F.puntos.lente[0]); S.halo = suelto(new THREE.Mesh(disco(true), M())); S.halo.position.set(0, 0.078, -0.305); g.add(S.lente, S.halo); c.add(g);
  },
  guarda(w, E) { const S = E.S, s = E.who; if (Object.hasOwn(s, '_think')) delete s._think; if (!S.luces) return; S.luces.removeFromParent(); for (const m of S.luces.children) m.material.dispose(); S.luces = null; },
  /** Lo que ya juntó va con el arma: soltarla y volverla a agarrar no la llena. */
  memo: (E) => E.S.junto,
  /** Vacía pero al sol y con vida para seguir juntando: no la tira. */
  ocupada: (E) => !!E.S.sol && E.S.junto < SOL.max,

  paso(w, E, dt, animate) {
    const S = E.S; if (!S.p) return; const seco = E.tiros <= 0; if (seco) S.junta = true; else if (S.junta && (E.tiros > (E.mio ? 6 : 26) || !S.sol || S.junto >= SOL.max)) S.junta = false;
    const on = E.gatillo && !seco && !(E.mio && S.junta && E.tiros < 2), sol = alSol(w, E); S.on = on; S.k = damp(S.k, on ? 1 : 0, on ? 14 : 10, dt);
    if (E.aprieta && on) w.suena('inti_abre', E.boca, E.mio, { level: 0.7, maxDist: 90 }); if (E.suelta && S.k > 0.5) w.suena('inti_cierra', E.boca, E.mio, { level: 0.55 });
    // a pleno sol se llena sola, pero no para siempre
    const llena = !E.gatillo && sol && S.junto < SOL.max && E.tiros < E.max; if (llena) { const q = Math.min(dt * SOL.s, E.max - E.tiros); E.tiros += q; S.junto += q; if (E.mio && E.tiros >= E.max) w.suena('inti_lleno', null, true, { level: 0.5 }); }
    if (E.mio) { E.sub = llena ? 'juntando sol' : null; E.aviso = E.gatillo && seco ? (sol && S.junto < SOL.max ? 'Sin carga: dejala al sol' : 'Sin carga') : null; E.marcas = null; }
    if (!on) { E.calor = Math.max(0, E.calor - dt * 0.6); S.t = null; S.falta = 0; S.corta = 0; S.baja = false; S.pleno = false; return; }

    E.gasta(dt * GASTO); w.seOye(E, 70); E.who.spotted = Math.max(E.who.spotted ?? 0, w.time + 0.7); const t = pega(w, E), sk = E.mio ? 1 : w.niveles[E.team].dmg;
    // ¿sigue en el mismo lugar? Un pestañeo se perdona
    const mismo = !S.humo && (t ? t === S.t : !S.t && S.hit && S.p.distanceTo(S.ancla) < 1);
    if (mismo) { S.falta = 0; if (!S.baja) E.calor = Math.min(1, E.calor + dt / SUBE); } else if (t || (S.falta += dt) > 0.22 || !S.t) { S.t = t; S.ancla.copy(S.p); S.falta = 0; S.corta = 0; S.baja = E.calor > 0.25; S.pleno = false; }
    if (S.baja) { E.calor -= dt * 3.4; if (E.calor <= 0.25) { E.calor = Math.max(E.calor, 0.2); S.baja = false; } } if (S.humo) { E.calor = Math.max(0, E.calor - dt * 1.6); if (E.mio) E.aviso = 'El humo corta el haz'; }
    if (E.calor >= 1 && !S.pleno) { S.pleno = true; w.suena('inti_pleno', E.boca, E.mio, { level: 0.6, maxDist: 60 }); }
    const c = E.calor, veh = t?.isVehicle && !t.dron; if (E.mio && t) { E.marcas = [{ t, k: c, c: c >= CORTA ? '#fff3cf' : '#ffb648' }]; if (veh && c >= CORTA) E.aviso = 'Cortando'; }
    if (veh && c > CORTA) { if ((S.corta += dt) > 1.2) { S.corta = 0; if (rompe(w, E, t) && animate) { w.suena('inti_corta', S.p, false, { level: 1, maxDist: 140 }); w._chispas(S.p, S.n, 26, 13, 1.2); w.luz(S.p, [1, 0.75, 0.4], 140, 0.25, 16, 2); } } } else S.corta = 0;
    for (let n = E.tic(dt, 10); n > 0; n--) {
      if (t?.alive) {
        const calla = E.t - (S.av ?? -9) < 0.3; if (!calla) S.av = E.t;
        if (t.isVehicle && t.dron) w.lastima(E.who, t, 4.2 * (1 + 2 * c) * sk, N, { ignora: true, callado: calla });
        else if (veh) w.lastima(E.who, t, 3.8 * (1 + 4 * c) * sk, N, { ignora: c > CORTA, dir: E.mira, punto: S.p, callado: calla });
        else { w.lastima(E.who, t, 2.3 * (1 + 3 * c) * sk, N, { punto: E.boca }); if (t.isPlayer && !(w.time < (S.te ?? 0))) { S.te = w.time + 5; w.note('Te están quemando', 'Salí del haz o tirá humo', ''); } if (c >= 0.98 && t.alive) { t.fuego = Math.max(t.fuego ?? 0, 2.4); t.fuegoDe = E.who; t.fuegoHow = N; } }
      }
    }
    // el pasto seco agarra
    if (!t && S.hit && c >= 0.98 && S.n.y > 0.6 && (S.sup === 'dirt' || S.sup === 'wood') && !w.world.lluvia && !w.world.map.nevado && E.tic(dt, 2, 'pasto')) { const { x, y, z } = S.p; if (!w.fuegos.some((f) => f.how === N && Math.hypot(f.x - x, f.z - z) < 1.1)) { const L = w.fuegos.filter((f) => f.de === E.id); if (L.length > 4) L[0].t = 99; w.fuegos.push({ x, y, z, r: 1.35, t: 0, q: 0, h: 0, dura: 4.5, owner: E.who, team: E.team, how: N, de: E.id }); } }
  },

  vista(w, E, dt, P) {
    const S = E.S; if (!S.p) return; const c = (S.c = damp(S.c, E.calor, 9, dt)), k = S.k, pos = E.mio ? null : E.boca, T = w.time, G = E.pose, tie = c * c;
    // los espejos: abiertos en rayos; con el calor se cierran sobre el de arriba, temblando
    (P.espejo ?? []).forEach((o, i) => { const a = o.userData.r0.z, ab = 1 - 0.86 * c + 0.05 * k * (1 - c); o.rotation.z = a * ab + Math.sin(T * 47 + i * 1.7) * 0.012 * tie * k + Math.sin(T * 1.3 + i * 0.5) * 0.012 * (1 - c); o.rotation.x = o.userData.r0.x - 0.16 * k * (1 - c) + Math.sin(T * 61 + i * 2.3) * 0.01 * tie * k; });
    G.p[0] = r() * 0.0008 * tie * k; G.p[1] = r() * 0.0008 * tie * k; G.p[2] = 0.012 * k; G.r[0] = r() * 0.0012 * tie * k; G.r[2] = r() * 0.0016 * tie * k;
    if (S.lente) { const col = tinte(c), l = k * (0.5 + 1.1 * c) * (0.88 + 0.12 * Math.random()), h = k * (0.14 + 0.5 * c) + 0.02 * (S.sol && E.enMano ? 0.6 + 0.4 * Math.sin(T * 2) : 0); S.lente.material.color.setRGB(col[0] * l * 2, col[1] * l * 2, col[2] * l * 2); S.lente.scale.setScalar(0.075 + 0.05 * c); S.lente.rotation.z = T * 1.6; S.halo.material.color.setRGB(col[0] * h, col[1] * h, col[2] * h); S.halo.scale.setScalar(0.17 + 0.1 * c + 0.01 * Math.sin(T * 31)); S.halo.rotation.z = -T * 0.5; }
    if (k > 0.03) w.bucle(E.id, CANTA, (0.4 + 0.5 * c) * k, pos, 0.8 + 0.95 * c, 70); if (!S.on) return;
    const cam = w.ctx.camera.position, cerca = w.seMira(E.boca, 170) || w.seMira(S.p, 170); if (!cerca) return; const L = E.boca.distanceTo(S.p), g = E.mio ? 0.42 : 0.8, col = tinte(c), hex = (_col.setRGB(1, lerp(0.62, 0.9, c), lerp(0.2, 0.66, c)), _col.getHex());
    w.cinta(E.id + 'h', E.boca, S.p, { ancho: (0.42 + 0.6 * c) * g, punta: 1 / g, color: 0xff9426, k: (0.5 + 0.4 * c) * k }); w.cinta(E.id + 'n', E.boca, S.p, { ancho: (0.13 + 0.15 * c) * g, punta: 1 / g, color: hex, brillo: 1.5 + 1 * c, k: (1.1 + 0.8 * c) * k });
    w.cinta(E.id + 'o', E.boca, S.p, { ancho: 0.08 * g, punta: 1 / g, color: 0xffd98a, k: (0.5 + 0.4 * c) * k, onda: Math.min(0.11, L * 0.006) * (1 - 0.6 * c) });
    if (E.tic(dt, 20, 'lb')) w.luz(E.boca, col, 4 + 8 * c, 0.08, 7); if (S.humo) { if (Math.random() < dt * 24) w.nube(S.p, { vel: _w.set(r() * 0.6, 0.5, r() * 0.6), c: [0.95, 0.8, 0.55], s: 0.4, s1: 1.4, vida: 0.7, alfa: 0.25 }); if (E.tic(dt, 16, 'lh')) w.luz(S.p, col, 30, 0.09, 9); return; }
    if (!S.hit) return; w.bucle(E.id + 'f', FRIE, (0.35 + 0.6 * c) * k, S.p, 0.8 + 0.5 * c, 65); if (!w.seMira(S.p, 130)) return; _p.copy(S.p).addScaledVector(S.n, 0.05); const metal = S.t?.isVehicle, lj = Math.min(2, 0.7 + cam.distanceTo(S.p) * 0.03);
    // la punta: del rojo al blanco
    w.destello(_p, { s: (0.24 + 0.5 * c) * lj * (0.85 + 0.3 * Math.random()), s1: 0.1, vida: 0.05, k: 7 + 16 * c, c: [1, lerp(0.42, 0.88, c), lerp(0.1, 0.6, c)], tile: TILE.FLASH_CORE }); if (E.tic(dt, 18, 'lp')) w.luz(_p, col, 26 + 95 * c, 0.1, 9 + 6 * c, 2);
    for (let n = E.tic(dt, 26 + 44 * c, 'ch'); n > 0; n--) { _w.set(r(), r() * 0.7 + 0.5, r()).multiplyScalar(2.6 + 4 * c).addScaledVector(S.n, 2.4 + 4 * c * Math.random()); w.destello(_p, { vel: _w, s: 0.04 + 0.02 * c, s1: 0.01, vida: 0.25 + Math.random() * 0.45, k: 22, c: [1, 0.8, 0.45], c1: [1, 0.25, 0.04], estira: 0.045, freno: 1, cae: 10, tile: TILE.STREAK, gira: false }); }
    if (metal && c > 0.35) for (let n = E.tic(dt, 16 * c, 'go'); n > 0; n--) { _w.set(r() * 0.5, 0.2, r() * 0.5).addScaledVector(S.n, 0.7); w.destello(_v.copy(_p).add(_n.set(r() * 0.12, r() * 0.1, r() * 0.12)), { vel: _w, s: 0.085, s1: 0.05, vida: 0.75, k: 13, c: [1, 0.62, 0.2], c1: [0.9, 0.12, 0.01], cae: 8.5, freno: 0.3, estira: 0.02, tile: TILE.DROPLET, gira: false }); }
    if (Math.random() < dt * (7 + 12 * c)) w.nube(_p, { vel: _w.set(r() * 0.4, 1.1 + Math.random(), r() * 0.4).addScaledVector(S.n, 0.7), c: metal ? [0.2, 0.19, 0.18] : [0.34, 0.31, 0.27], s: 0.16, s1: 1.2, vida: 1.3, alfa: 0.3, cae: -0.9 });
    // el lugar queda al rojo un rato, y el piso marcado
    const B = (w._inti ??= []); if (c > 0.3 && E.tic(dt, 9, 'br')) { const v = metal && !S.t.dron ? S.t : null; B.push({ esp: w.esp, v, p: v ? _v.copy(S.p).sub(v.pos).applyAxisAngle(CIELO, -v.yaw).clone() : S.t ? null : S.p.clone(), t: 0, dura: 0.8 + 2 * c, s: 0.16 + 0.22 * c }); if (B.length > 60) B.shift(); if (!B[B.length - 1]?.p) B.pop(); }
    if (!S.t && w.fx.addDecal && (!S.dq || S.dq.distanceTo(S.p) > 0.14 + 0.1 * c)) { (S.dq ??= new THREE.Vector3()).copy(S.p); w.fx.addDecal(S.p, S.n, { size: 0.32 + 0.4 * c, tile: 8, life: 35, opacity: 0.55 + 0.35 * c, depth: 0.2 }); }
  },

  /** Lo que quedó al rojo se va apagando, aunque el vehículo se mueva. */
  siempre(w, dt, animate) {
    const B = w._inti; if (!B?.length) return; if (!animate || B[0].esp !== w.esp) { B.length = 0; return; }
    for (let i = B.length - 1; i >= 0; i--) { const q = B[i]; if ((q.t += dt) > q.dura || (q.v && !q.v.alive)) { B.splice(i, 1); continue; } if (Math.random() > dt * 14) continue; if (q.v) _v.copy(q.p).applyAxisAngle(CIELO, q.v.yaw).add(q.v.pos); else _v.copy(q.p); if (!w.seMira(_v, 70)) continue; const f = 1 - q.t / q.dura; w.destello(_v, { s: q.s * 1.5, s1: q.s, vida: 0.12, k: 3.4 * f, c: [1, 0.16 + 0.4 * f * f, 0.03], tile: TILE.FLASH_CORE }); }
  },
};
const _col = new THREE.Color();
