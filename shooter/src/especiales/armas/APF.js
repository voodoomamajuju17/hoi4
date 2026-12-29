import * as THREE from 'three';
import { TILE, clamp, clamp01, damp, lerp } from '../ayuda.js';
import { Estelas } from './ASC.js';

/**
 * NYATI — los cuernos del búfalo. Dos misiles que salen juntos, uno por cuerno, se abren para los costados y se cierran en pinza sobre lo que se esté
 * mirando MIENTRAS vuelan: los lleva la mira, no el que los tiró. Al tanque que da el frente le entran por los flancos, donde la chapa es blanda.
 * Un toque corto larga uno solo; mantener un instante larga los dos. A lo que vuela lo siguen solos si al salir se lo tenía en la mira.
 *
 *   E.S.carg    [derecho, izquierdo]: 1 en el cuerno, 0 vacío, y en el medio, entrando
 *   E.S.guia    el punto al que van los que están en el aire
 *   w._nyati    { esp, L: misiles en el aire }: de la batalla en curso
 */
const N = 'Nyati', DOBLE = 0.35, RECARGA = 2.6, DANO = 330, GENTE = 68, RADIO = 3.4, VEL = 42, VIDA = 4, GIRO = 5.4, GIRO_T = 9, ALCANCE = 260, BAJO = 0.56;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0), FRENTE = new THREE.Vector3(0, 0, -1), LADO = [1, -1];
const r = () => (Math.random() - 0.5) * 2, vivo = (t) => !!t?.alive && !(t.vehicle && !t.vehicle.def.fija), OCRE = [0.66, 0.45, 0.24], ROJA = [0.56, 0.23, 0.11], ambar = [1, 0.62, 0.2];

/** Cuerno de guerra: un fuelle de aire y tres voces que entran de a poco y se vencen al final. */
const cuerno = (f, d, n) => [
  { onda: 'sawtooth', f: f * 0.88, f1: f, n: 0.4 * n, a: 0.09, d: d * 1.5, lp: f * 9 }, { onda: 'sawtooth', f: f * 1.355, f1: f * 1.5, n: 0.24 * n, a: 0.13, d: d * 1.4, lp: f * 7 }, { onda: 'triangle', f: f * 1.8, f1: f * 2.02, n: 0.34 * n, a: 0.11, d: d * 1.3 }, { onda: 'sine', f: f * 0.5, n: 0.34 * n, a: 0.05, d: d * 1.4 }, { ruido: 'pink', f: f * 5, f1: f * 3, q: 1.1, n: 0.4 * n, a: 0.06, d: d * 0.7 },
  // la segunda bocanada, que lo sostiene y lo deja caer
  { onda: 'sawtooth', f: f * 1.01, f1: f * 0.94, n: 0.42 * n, a: 0.22, d: d * 1.9, lp: f * 5, t: 0.26 * d }, { onda: 'sawtooth', f: f * 1.51, f1: f * 1.41, n: 0.24 * n, a: 0.24, d: d * 1.7, lp: f * 6, t: 0.3 * d }, { onda: 'triangle', f: f * 2.02, f1: f * 1.9, n: 0.26 * n, a: 0.2, d: d * 1.6, t: 0.28 * d }];
const soplido = (k) => [{ onda: 'sine', f: 172 * k, f1: 36, n: 1, a: 0.002, d: 0.2 }, { ruido: 'white', f: 2900, f1: 520, q: 0.6, n: 0.8, a: 0.003, d: 0.16 }, { ruido: 'pink', f: 1300, f1: 260, q: 0.6, n: 1, a: 0.05, d: 1 }, { ruido: 'brown', tipo: 'lowpass', f: 560, f1: 120, n: 0.9, a: 0.02, d: 0.7 }];
const MOTOR = { osc: [{ t: 'sawtooth', f: 58, g: 0.13 }, { t: 'sawtooth', f: 87.5, g: 0.08 }, { t: 'square', f: 117, g: 0.03 }], lp: 620, ruido: [{ tipo: 'lowpass', f: 900, q: 0.5, g: 0.42 }, { tipo: 'bandpass', f: 2600, q: 0.8, g: 0.09 }], am: { f: 7, k: 0.45 } };
const RESUELLO = { osc: [{ t: 'triangle', f: 55, g: 0.2 }], lp: 300, ruido: { tipo: 'bandpass', f: 420, q: 0.8, g: 0.22 }, am: { f: 4.5, k: 0.9 } };

/** El humo de la carrera: dos tiras gruesas y ocres que dejan pintados los cuernos en el aire. */
const HUMO = { a0: 0.28, a1: 1.5, alfa: 1.2, dura: 2.1, cada: 1.1, cerca: 16, tono: [1.02, 0.66, 0.34] };
const cielo = (w) => { if (w._nyati && w._nyati.esp !== w.esp) { for (const m of w._nyati.L) m.g?.removeFromParent(); w._nyati.H?.quita(); w._nyati = null; } return (w._nyati ??= { esp: w.esp, L: [], G: [], H: null, n: 0, aviso: -9 }); };
let _llama = null, _fuego = null;
/** El misil del cuerno, el mismo que asoma en el arma, con su llama. */
const malla = (w) => { _llama ??= new THREE.ConeGeometry(0.03, 0.62, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.46); _fuego ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(20, 8, 2), toneMapped: false }); const g = new THREE.Group(), c = new THREE.Mesh(w._espGeos('APF')[1]['arma.misil'], w._espMat('APF')), f = new THREE.Mesh(_llama, _fuego); c.castShadow = true; f.userData.owNoShadow = true; g.add(c, f); g.userData.llama = f; return g; };
/** Dónde está en el mundo un punto del arma. En primera persona se corrige el lente, igual que la boca. */
const enArma = (w, E, p, out) => {
  const o = E.mio ? E.piezas.cuerpo?.[0] : E.g?.visible ? E.g : null; if (!o) return out.copy(E.boca); out.fromArray(p).applyMatrix4(o.matrixWorld); if (!E.mio) return out;
  const cam = w.ctx.camera, k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((w.ctx.viewCamera.fov * Math.PI) / 360); _q.copy(cam.quaternion).invert(); out.sub(cam.position).applyQuaternion(_q); out.x *= k; out.y *= k; return out.applyQuaternion(cam.quaternion).add(cam.position);
};
/** A un vehículo se le entra por el costado y bajo, a la altura de las orugas: más arriba está la torre, que siempre da la cara. */
const deTierra = (t) => !!t?.isVehicle && !t.dron && !t.torreta && !t.def.fly, flanco = (w, t, out) => { w.medio(t, out); if (deTierra(t)) out.y = t.pos.y + t.def.hy * BAJO; return out; };
/** El punto que se está mirando. Si la mira roza un vehículo, el medio del vehículo: así entran por los costados y no por la trompa. */
const mirado = (w, E, out) => { const V = w.enCono(E.ojo, E.mira, ALCANCE, 1.3, E.team, { solo: (t) => t.isVehicle && !t.dron })[0]; if (V) { flanco(w, V.t, out); return V.t; } const T = w.toca(E.ojo, E.mira, ALCANCE, E.team); out.copy(T.punto); if (deTierra(T.t)) { flanco(w, T.t, out); out.y += T.t.def.hy * 0.4; } else if (T.t && !T.t.isVehicle) w.medio(T.t, out); return T.t; };
/** Al jugador, en los últimos metros ya no lo sigue: si corre, se salva. El bot los lleva con su mira, a la distancia de su blanco. Si lo pierde de vista o mira para otro lado, van al último lugar donde lo tuvo. */
const lleva = (w, E, m) => { const T = E.blanco; if (!vivo(T) || !E.enMano) return null; w.medio(T, _e); const D = _e.distanceTo(E.ojo); _d.copy(_e).sub(E.ojo).divideScalar(D || 1); if (_d.dot(E.mira) < 0.985 || !w.seVen(E.ojo, _e, true)) return null; if (T.isPlayer && m.t > 0.3 && _e.distanceTo(m.p) < 16) return T; m.P.copy(E.ojo).addScaledVector(E.mira, D); if (deTierra(T)) m.P.y += T.pos.y + T.def.hy * BAJO - _e.y; return T; };
/** Cuánto se separan del eje a `q` metros del blanco: panza ancha, y cierre brusco al final, como un par de cuernos. */
const curva = (q, L, pico) => (q <= 0 ? 0 : q < pico ? Math.sin((Math.PI / 2) * (q / pico)) : Math.cos((Math.PI / 2) * clamp01((q - pico) / Math.max(1, L - pico))));
/** Hasta dónde se puede abrir de este lado sin llevarse una pared por delante. */
const cabe = (w, o, P, lx, lz, L, pico, ancho) => { for (const A of [1, 0.8, 0.6, 0.45, 0.32, 0.2]) { const k = A * clamp(L * ancho, 1.5, 8.5), u = Math.max(0, L - pico) / Math.max(L, 1); _e.set(lerp(o.x, P.x, u) + lx * k, lerp(o.y, P.y, u) + 0.6, lerp(o.z, P.z, u) + lz * k); _e.y = Math.max(_e.y, w.world.floor(_e.x, _e.z) + 1.3); if (w.phys.lineOfSight(o, _e, w.phys.MASK.WORLD) && w.phys.lineOfSight(_e, _b.copy(P).lerp(_e, 0.12), w.phys.MASK.WORLD)) return k; } return 0.4; };

/** El camino del misil cuando le faltan `q` metros de los `D` que hay hasta el blanco: abierto, por arriba del pasto y al final derecho adentro. */
const senda = (w, m, D, ax, az, q, out) => {
  q = clamp(q, 0, D); const l = q > 0 ? m.A * m.s * curva(q, D, m.pico) : 0, qa = m.tanque ? Math.max(0, q - 6) : q; out.set(m.P.x - ax * q - az * l, lerp(m.P.y, m.o.y, qa / D) + (1.1 + m.sube) * Math.sin(Math.PI * (qa / D)), m.P.z - az * q + ax * l);
  if ((m.tanque || q > 6) && !(m.T?.def?.fly || m.T?.dron)) out.y = Math.max(out.y, w.world.floor(out.x, out.z) + (!m.tanque ? 1.5 : q > 6 ? 1.2 : 0.6)); return out;
};

const larga = (w, E, h, animate) => {
  const S = E.S, A = cielo(w), s = LADO[h], m = { E, who: E.who, team: E.team, sk: E.mio ? 1 : w.niveles[E.team].dmg, h, t: 0, p: new THREE.Vector3(), d: new THREE.Vector3(), o: new THREE.Vector3(), P: new THREE.Vector3(), T: null, v: 7, n: A.n++, par: S.par, humo: 0, g: null, suelto: false, mira: 0.2, sube: 0 };
  const T = !E.mio && vivo(E.blanco) ? (flanco(w, E.blanco, m.P), E.blanco) : mirado(w, E, m.P); S.guia.copy(m.P); S.blan = T; S.guiaT = w.time; const vuela = w.enCono(E.ojo, E.mira, 190, 5, E.team, { solo: (t) => t.dron || t.def?.fly })[0]; if (vuela) { m.T = vuela.t; w.medio(m.T, m.P); }
  // sale del cuerno; si el cuerno tiene una pared o un parapeto adelante y el ojo ve por encima, sale de al lado del ojo
  const via = (a) => w.phys.lineOfSight(a, _b.copy(m.P).lerp(a, 0.12), w.phys.MASK.WORLD); enArma(w, E, E.F.puntos.bocas[h], m.p); if (!w.phys.lineOfSight(E.ojo, m.p, w.phys.MASK.WORLD) || (!via(m.p) && via(E.ojo))) { m.p.copy(E.ojo).addScaledVector(E.mira, 0.25); m.p.y -= 0.1; } m.o.copy(m.p);
  const dx = m.P.x - m.o.x, dz = m.P.z - m.o.z, L = Math.hypot(dx, dz) || 1; m.tanque = deTierra(T) && !m.T; m.vm = m.tanque ? VEL * clamp(0.5 + L / 70, 0.55, 1) : VEL; m.pico = m.tanque ? clamp(L * 0.24, 2.5, 4) : clamp(L * 0.28, 3.5, 10); m.A = cabe(w, m.o, m.P, (-dz / L) * s, (dx / L) * s, L, m.pico, m.tanque ? 0.45 : 0.2) * (m.T ? 0.55 : 1); m.s = s;
  m.d.copy(E.mira); m.d.x += (-dz / L) * s * (m.tanque ? 1.1 : 0.3) * Math.min(1, m.A / 4); m.d.z += (dx / L) * s * (m.tanque ? 1.1 : 0.3) * Math.min(1, m.A / 4); m.d.y += 0.14; m.d.normalize();
  S.carg[h] = 0; if (S.van) S.van = S.van.filter((q) => q !== h); S.sale[h] = 1; S.golpe = 1; S.quieto = 0; E.gasta(1); w.seOye(E, 95); w.patea(E, { sube: 0.012, lado: s * 0.007, rola: s * 0.03, golpe: 0.7, abre: 1, sacude: 0.32 });
  if (m.T?.isPlayer || T?.isPlayer || T?.driver?.isPlayer || m.T?.driver?.isPlayer) { w.sound('fijado', null); if (w.time - A.aviso > 5) { A.aviso = w.time; w.note('Te embisten por los dos costados: movete', ''); } }
  if (animate) {
    m.g = A.G.pop() ?? malla(w); m.g.position.copy(m.p); m.g.quaternion.setFromUnitVectors(FRENTE, m.d); w.group.add(m.g); A.H ??= new Estelas(w, HUMO); m.e = -1; w.suena(S.par === 2 && h === 0 ? 'nyati_dos' : S.par === 2 ? 'nyati_sopla' : 'nyati_uno' + h, E.boca, E.mio, { level: 1, maxDist: 260 });
    if (w.seMira(m.p, 150)) {
      w.luz(m.p, [1, 0.6, 0.24], 90, 0.16, 16, 2); w.destello(m.p, { s: E.mio ? 0.2 : 0.7, s1: 0.06, vida: 0.09, k: 16, c: [1, 0.72, 0.36], tile: TILE.FLASH_CORE });
      for (let i = 0; i < 9; i++) w.nube(_a.copy(m.p).addScaledVector(m.d, i * 0.12), { vel: _b.copy(m.d).multiplyScalar(3 + i * 0.9).add(_c.set(r() * 1.4, r() * 0.9 + 0.3, r() * 1.4)), c: OCRE, s: 0.14, s1: (E.mio ? 0.6 : 1.3) + Math.random() * 0.6, vida: E.mio ? 0.7 : 1.3, alfa: E.mio ? 0.16 : 0.3, freno: 3.4 });
      // el soplido que sale por las trompetas de atrás
      _d.set(-E.mira.x, 0.05, -E.mira.z).normalize(); for (let i = 0; i < 6; i++) w.nube(_a.copy(E.ojo).addScaledVector(_d, 0.5 + i * 0.3).setY(E.ojo.y - 0.15), { vel: _b.copy(_d).multiplyScalar(9 - i).add(_c.set(r(), r() * 0.6, r())), c: OCRE, s: 0.3, s1: 1.9, vida: 1.2, alfa: 0.3, freno: 3 });
      for (let i = 0; i < 8; i++) w.destello(m.p, { vel: _b.copy(m.d).multiplyScalar(6 + Math.random() * 9).add(_c.set(r() * 3, r() * 2 + 1, r() * 3)), s: 0.035, s1: 0.01, vida: 0.4, k: 18, c: ambar, tile: TILE.STREAK, estira: 0.06, cae: 9 });
    }
  }
  A.L.push(m);
};

const cornada = (w, A, m, R, animate) => {
  const t = R?.hit ? R.t : null; if (R?.hit) m.p.copy(R.punto).addScaledVector(R.normal, 0.12);
  if (t?.isVehicle) {
    w.lastima(m.who, t, t.dron ? 160 : DANO * m.sk, N, { tipo: 'hueca', punto: m.p, dir: m.d });
    const q = (t._nyaG ??= { T: -9, n: -1 }); if (w.time - q.T < 0.8 && q.par === m.par && m.par2) { if (m.who.isPlayer) { w.note('Cornada doble', '+40', t.name); m.who.score += 40; } q.T = -9; } else { q.T = w.time; q.par = m.par; }
  }
  w.explode(m.p.clone(), RADIO, GENTE * m.sk, m.who, m.team, { direct: t?.isVehicle ? t : null, how: N, tipo: 'cohete' });
  // la embestida: al que queda en pie lo tira para el lado que venía
  for (const s of w.soldiers) if (s.alive && s.team !== m.team && s.pos.distanceToSquared(m.p) < RADIO * RADIO * 1.2 && !(s.isPlayer && w.time < s.safeUntil)) w.empuja(s, m.d.x * 6.5, 3.6, m.d.z * 6.5);
  if (!animate) return; w.suena('nyati_pega', m.p, false, { level: 1, maxDist: 240 }); if (!w.seMira(m.p, 170)) return;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, v = 5 + Math.random() * 6; w.nube(_a.copy(m.p).add(_b.set(Math.cos(a) * 0.5, -0.4, Math.sin(a) * 0.5)), { vel: _b.set(Math.cos(a) * v + m.d.x * 4, 0.8 + Math.random() * 2, Math.sin(a) * v + m.d.z * 4), c: ROJA, s: 0.6, s1: 3 + Math.random() * 1.4, vida: 2.4, alfa: 0.5, freno: 2.4, cae: 0.2 }); }
  for (let i = 0; i < 8; i++) w.nube(m.p, { vel: _b.set(r() * 1.6, 4 + Math.random() * 6, r() * 1.6), c: ROJA, s: 0.5, s1: 2.4, vida: 2.8, alfa: 0.45, freno: 1.7 });
  for (let i = 0; i < 18; i++) w.destello(m.p, { vel: _b.set(r() * 13 + m.d.x * 8, 3 + Math.random() * 12, r() * 13 + m.d.z * 8), s: 0.06, s1: 0.02, vida: 0.6 + Math.random() * 0.5, k: 24, c: ambar, c1: [1, 0.25, 0.05], tile: TILE.STREAK, estira: 0.08, cae: 15, freno: 0.9 });
};
/** Un dron que cuida a su dueño también ataja estos. */
const atajado = (w, m) => { for (const d of w.drones) if (d.alive && d.team !== m.team && d.modo === 'cuidar' && d.listo <= 0 && d.dueno?.alive && !(w.time < (d.tonto ?? 0)) && d.c.distanceTo(m.p) < 11 && d.dueno.pos.distanceTo(m.p) < 9 && w.seVen(d.c, m.p)) { d.listo = 7.5; d.atajo = { p: m.p.clone(), t: 0.14 }; w.suena('dron_tira', d.c, false, { maxDist: 80 }); if (d.dueno.isPlayer) w.note(`${d.name} bajó un misil`, '+25'); d.dueno.score += 25; return true; } return false; };
/** ¿Anda con otro pegado? Ahí valen los dos. */
const monton = (w, T, team) => { for (const s of w.soldiers) if (s !== T && s.alive && s.team !== team && !s.vehicle && s.pos.distanceToSquared(T.pos) < 16) return true; return false; };
const enVuelo = (w, E) => w._nyati?.L.some((m) => m.E === E);

export default {
  n: N, d: 'Dos misiles que se abren y se cierran en pinza donde estés mirando: entran por los costados.', como: 'Mantené un instante y salen los dos; un toque corto larga uno. Llevalos con la mira hasta que peguen.', tiros: 14, unidad: 'misiles',
  def: { vel: 0.84, hipPos: [0.17, -0.25, -0.3], hipRot: [-0.02, 0.1, -0.05], adsFov: 0.72, adsTime: 0.4, recoil: { kickBack: 0.07, kickUp: 0.02, roll: 0.05, pitch: 0.02, freq: 5 } },
  mira: { tipo: 'guia', r: 26, carga: true, lejos: 260 },
  bot: { de: 12, a: 95, veh: 1, caza: true, aire: true, drones: true, error: 0.011,
    quiere: (w, E, T, d) => !enVuelo(w, E) || E.blanco === T || !!T.isVehicle,
    /** Al vehículo y al montón, los dos; al que anda solo, a veces uno. Mientras vuelan no aprieta: los está llevando. */
    gatillo(w, E, T, d, dt) { const S = E.S; if (S.rec > 0 || enVuelo(w, E)) { S.bt = 0.3 + w.rnd() * 0.6; S.ba = 0; return false; } if ((S.bt = (S.bt ?? 0.3) - dt) > 0) return false; if (!S.ba) S.bd = T.dron ? false : T.isVehicle || (!T.isPlayer && w.rnd() < 0.2) || monton(w, T, E.team); S.ba = (S.ba ?? 0) + dt; return S.ba < (S.bd ? 0.6 : 0.1) || ((S.bt = 0.5), (S.ba = 0), false); } },
  sonidos: {
    nyati_dos: { eco: 0.9, capas: [...cuerno(88, 1.15, 1), ...soplido(0.9)] }, nyati_uno0: { eco: 0.7, capas: [...cuerno(104, 0.7, 0.62), ...soplido(1)] }, nyati_uno1: { eco: 0.7, capas: [...cuerno(93, 0.7, 0.62), ...soplido(1.08)] }, nyati_sopla: { eco: 0.4, capas: soplido(1.15) },
    nyati_bufa: [{ ruido: 'pink', f: 380, f1: 900, q: 0.9, n: 0.7, a: 0.04, d: 0.16 }, { onda: 'triangle', f: 62, f1: 80, n: 0.4, a: 0.03, d: 0.2 }],
    nyati_entra: [{ ruido: 'pink', f: 1500, f1: 600, q: 1.1, n: 2.6, a: 0.08, d: 0.3 }, { golpe: [[420, 14, 0.6, 0.06], [1250, 18, 0.4, 0.05]], n: 24 }], nyati_traba: [{ golpe: [[210, 10, 0.9, 0.12], [640, 15, 0.6, 0.09], [1730, 20, 0.3, 0.06]], n: 12 }, { onda: 'sine', f: 130, f1: 70, n: 0.5, a: 0.002, d: 0.09 }],
    nyati_seco: [{ golpe: [[900, 14, 0.5, 0.04], [310, 10, 0.6, 0.06]], n: 14 }], nyati_pega: { eco: 0.8, capas: [{ onda: 'sine', f: 74, f1: 27, n: 1, a: 0.003, d: 0.55 }, { golpe: [[118, 16, 0.9, 0.35], [171, 18, 0.6, 0.3], [296, 20, 0.35, 0.22]], n: 13 }, { ruido: 'brown', tipo: 'lowpass', f: 480, f1: 90, n: 1, a: 0.01, d: 0.9 }] },
  },

  agarra(w, E) { Object.assign(E.S, { carg: [1, 1], sale: [0, 0], rec: 0, ap: -1, seco: false, guia: new THREE.Vector3(), guiaT: -9, blan: null, par: 0, golpe: 0, k: 0, quieto: 0, veces: 0, tr: [false, false] }); if (E.tiros < 2) E.S.carg[1] = 0; for (const o of E.piezas.misil ?? []) { o.position.copy(o.userData.p0); o.visible = true; } },
  guarda(w, E) { E.marcas = E.aviso = E.sub = null; for (const o of E.piezas.misil ?? []) { o.position.copy(o.userData.p0); o.visible = true; } },
  ocupada: (E) => enVuelo(E.w, E),

  paso(w, E, dt, animate) {
    const S = E.S, C = S.carg, hay = (C[0] === 1) + (C[1] === 1); S.quieto += dt;
    if (!E.enMano) { S.ap = -1; if (E.mio) E.marcas = E.aviso = E.sub = null; return; }
    // un toque, uno; mantenido, los dos
    if (E.gatillo) {
      if (S.ap < 0 && !S.seco) { if (hay) { S.ap = 0; w.suena('nyati_bufa', E.boca, E.mio, { level: 0.7, maxDist: 25 }); } else { S.seco = true; if (E.aprieta) w.suena('nyati_seco', E.boca, E.mio, { level: 0.6, maxDist: 15 }); } }
      if (S.ap >= 0) { S.ap += dt; if (S.ap >= DOBLE) { S.ap = -1; S.seco = true; S.veces++; S.par = hay; w._nyaN = (w._nyaN ?? 0) + 1; for (const h of [0, 1]) if (C[h] === 1) { larga(w, E, h, animate); const m = w._nyati.L.at(-1); m.par = w._nyaN; m.par2 = hay === 2; } } }
    } else { if (S.ap >= 0) { S.ap = -1; const h = C[0] === 1 ? 0 : C[1] === 1 ? 1 : -1; if (h >= 0) { S.par = 1; S.veces++; larga(w, E, h, animate); w._nyati.L.at(-1).par = -1; } } S.seco = false; }
    // entran los nuevos: enseguida si no queda ninguno, y al rato si queda uno solo
    const caben = Math.min(2, Math.ceil(E.tiros)), n = (C[0] === 1) + (C[1] === 1);
    if (S.rec > 0) { S.rec = Math.max(0, S.rec - dt); const u = 1 - S.rec / RECARGA; for (const h of S.van) { const q = clamp01((u - 0.3 - (h ? 0.22 : 0)) / 0.42); if (q > 0 && !S.tr[h]) { S.tr[h] = true; w.suena('nyati_entra', E.boca, E.mio, { level: 0.7, maxDist: 25 }); } if (q >= 1 && C[h] < 1) { w.suena('nyati_traba', E.boca, E.mio, { level: 0.85, maxDist: 30 }); S.golpeC = 1; if (E.mio) w.patea(E, { rola: h ? -0.01 : 0.01, golpe: 0.2 }); } C[h] = q; } if (!S.rec) for (const h of S.van) C[h] = 1; }
    else if (n < caben && S.ap < 0 && (!n || S.quieto > 1.6)) { S.rec = RECARGA; S.van = [0, 1].filter((h) => C[h] !== 1).slice(0, caben - n); S.tr = [false, false]; }
    // los que están en el aire van adonde se mira ahora
    const vuelan = enVuelo(w, E); if (vuelan) { E.who.tiroT = w.time; if (E.mio) { S.blan = mirado(w, E, S.guia); S.guiaT = w.time; } }
    E.carga = S.ap >= 0 ? clamp01(S.ap / DOBLE) : S.rec > 0 && !vuelan ? 1 - S.rec / RECARGA : 0; if (!E.mio) return;
    E.sub = S.rec > 0 ? 'recargando' : null; E.aviso = vuelan && S.veces < 4 ? 'Llevalos con la mira' : null; const M = (E.marcas = []); if (vuelan) for (const m of w._nyati.L) if (m.E === E) M.push({ p: m.g?.position ?? m.p, chica: true, c: '#ffb52e' });
  },

  /** Los misiles en el aire. Doblan hasta cierto punto: lo que cambia de lugar a último momento se salva. */
  siempre(w, dt, animate) {
    if (!w._nyati || (w._nyati.esp === w.esp && !w._nyati.L.length && !w._nyati.H?.mesh.visible)) return; const A = cielo(w), L = A.L;
    for (let j = L.length - 1; j >= 0; j--) {
      const m = L[j], E = m.E, S = E.S; m.t += dt; m.v = m.t < 0.25 ? lerp(7, 16, m.t / 0.25) : lerp(16, m.vm * (m.T?.def?.avion ? 1.85 : 1), clamp01((m.t - 0.25) / 0.3)); let blan = null;
      if (m.T) { if (vivo(m.T)) { w.medio(m.T, m.P); const d = m.P.distanceTo(m.p); m.P.addScaledVector(m.T.vel ?? _e.set(0, 0, 0), Math.min(1.2, d / m.v) * 0.8); blan = m.T; } else m.suelto = true; }
      else if (!m.suelto && !E.mio && E.who.alive && E.who.esp === E) blan = lleva(w, E, m);
      else if (!m.suelto) { if (E.who.alive && E.who.esp === E && E.enMano && w.time - S.guiaT < 0.2) { m.P.copy(S.guia); blan = S.blan; } else m.suelto = true; }
      if (!m.suelto && m.t > 0.12) {
        const dx = m.P.x - m.o.x, dz = m.P.z - m.o.z, D = Math.hypot(dx, dz) || 1, ax = dx / D, az = dz / D, tq = m.tanque, q = D - ((m.p.x - m.o.x) * ax + (m.p.z - m.o.z) * az), cerca = m.P.distanceTo(m.p);
        // si más adelante hay una loma o una pared en el camino, se cierra (si desde acá ya ve el blanco) o le pasa por arriba
        if ((m.mira -= dt) <= 0 && cerca > 5) { m.mira = 0.08; if (!w.phys.lineOfSight(m.p, senda(w, m, D, ax, az, q - Math.min(10, cerca * 0.6), _e), w.phys.MASK.WORLD)) { if (m.A > 0.4 && w.phys.lineOfSight(m.p, _b.copy(m.P).lerp(m.p, 0.06), w.phys.MASK.WORLD)) m.A *= 0.55; else m.sube = Math.min(5, m.sube + 1.6); } }
        if (cerca < 4) _d.copy(m.P); else senda(w, m, D, ax, az, q - (tq ? 3 : clamp(D * 0.18, 3.2, 6.5)), _d);
        _d.sub(m.p); if (_d.lengthSq() > 0.01) { _d.normalize(); const an = Math.acos(clamp(m.d.dot(_d), -1, 1)); if (an > 1e-4) m.d.lerp(_d, Math.min(1, ((m.t < 0.4 ? (tq ? 8 : 3.4) : tq ? GIRO_T : GIRO) * dt) / an)).normalize(); }
      }
      const st = m.v * dt, R = w.toca(m.p, m.d, st + 0.06, m.team); let boom = R.hit;
      if (!boom) {
        // contra lo que vuela, o un soldado parado en el punto, revienta al pasarle al lado
        const s = _a.copy(m.P).sub(m.p).dot(m.d), pasa = !m.suelto && (blan || !E.mio) && s < st && _a.addScaledVector(m.d, -s).length() < (m.T ? 2.3 : E.mio ? 1 : 1.5); m.p.addScaledVector(m.d, pasa ? Math.max(0, s) : st);
        if (pasa) { boom = true; if (blan?.isVehicle) { R.hit = true; R.t = blan; R.punto.copy(m.p); R.normal.set(0, 0, 0); } } else if (m.t > VIDA) boom = true; else if (m.t > 0.3 && atajado(w, m)) { boom = true; m.sk *= 0.2; }
        if (w.world.map.sea != null && !w.world.map.ice && m.p.y < w.world.map.sea) boom = true;
      }
      if (boom) { L.splice(j, 1); cornada(w, A, m, R, animate); if (m.g) { m.g.removeFromParent(); A.G.push(m.g); } continue; }
      if (!m.g) continue;
      // el galope: salta y se hamaca, como una carga. Es solo dibujo
      const f = m.t * 13 + m.h * Math.PI, k = clamp01(m.t / 0.4) * clamp01(m.p.distanceTo(m.P) / 9), salto = Math.abs(Math.sin(f)) * 0.34 * k; _a.copy(m.p); _a.y += salto; m.g.position.copy(_a); _b.copy(m.d); _b.y += Math.cos(f) * Math.sign(Math.sin(f)) * 0.2 * k; m.g.quaternion.setFromUnitVectors(FRENTE, _b.normalize()); m.g.rotateZ(Math.sin(f * 0.5) * 0.7 * k); const lejos = clamp(_a.distanceTo(w.ctx.camera.position) / 15, 1, 2.6); m.g.scale.setScalar(lerp(1, 1.9 * Math.sqrt(lejos), clamp01(m.t / 0.35))); m.g.userData.llama.scale.set(1, 1, (m.t < 0.25 ? 0.35 : 1) * (0.75 + Math.random() * 0.5));
      _c.copy(_b).multiplyScalar(-0.42 * m.g.scale.x).add(_a); if (m.e < 0 && _c.distanceTo(w.ctx.camera.position) > 9) m.e = A.H.toma(_c, w.time); if (m.e >= 0) A.H.sigue(m.e, _c, m.d, w.time);      // pegada al ojo, la tira sería un cartel: ahí alcanza con el humo suelto
      if (w.seMira(m.p, 200)) {
        // el humo de los propios se abre con ellos: afinado cerca del ojo y en el hueco por donde se ve el blanco, espeso a los costados
        let propio = 1; if (m.E.mio) { _e.copy(_c).sub(w.ctx.camera.position); const l = _e.length(); propio = clamp01((l - 4) / 11) * clamp01((Math.acos(clamp(_e.dot(E.mira) / (l || 1), -1, 1)) - 0.03) / 0.07); } m.humo += st; for (const paso = m.t < 0.4 && !m.E.mio ? 0.4 : 0.8; m.humo > paso; m.humo -= paso) w.nube(_e.copy(_c).addScaledVector(m.d, -Math.random() * st), { vel: _d.copy(m.d).multiplyScalar(3).add(_b.set(r() * 0.7, r() * 0.5 + 0.2, r() * 0.7)), c: OCRE, s: lerp(0.24, 0.42, propio), s1: lerp(0.6, 1.9, propio) + Math.random() * 0.6, vida: lerp(0.7, 2.3, propio), alfa: lerp(0.16, 0.62, propio), freno: 1.8, turb: 0.2 });
        w.luz(_c, [1, 0.58, 0.22], 16, 0.05, 9, 0); if (Math.random() < dt * 34) w.destello(_c, { vel: _d.copy(m.d).multiplyScalar(-4).add(_b.set(r() * 2.4, r() * 2.4, r() * 2.4)), s: 0.05, s1: 0.015, vida: 0.4, k: 20, c: ambar, c1: [1, 0.2, 0.03], cae: 7, tile: TILE.STREAK, estira: 0.05 });
        w.destello(_c, { vel: _d.copy(m.d).multiplyScalar(m.v), s: 0.55 * lejos, s1: 0.4 * lejos, vida: 0.035, k: 5 + lejos * 2, c: [1, 0.55, 0.2], tile: TILE.FLASH_CORE, freno: 0 });
      }
    }
    if (animate) A.H?.paso(w.time); if (animate && L.length) { let c = null, bd = 1e9; const cam = w.ctx.camera.position; for (const m of L) { const q = m.p.distanceToSquared(cam); if (q < bd) { bd = q; c = m; } } w.bucle('nyati_motor', MOTOR, 0.95, c.p, 0.7 + c.v * 0.012, 150); }
  },

  vista(w, E, dt, P) {
    const S = E.S, C = S.carg, u = S.rec > 0 ? 1 - S.rec / RECARGA : -1;
    // el misil nuevo asoma del cuerno deslizándose y se pasa un poquito antes de trabar
    (P.misil ?? []).forEach((o, h) => { const q = C[h], e = q >= 1 ? 0 : 1 - (1 - (1 - q) ** 3) * 1.06; o.visible = q > 0.02; _a.set(0, 0, 1).applyEuler(o.userData.r0).multiplyScalar(0.26 * e); o.position.copy(o.userData.p0).add(_a); if (S.sale[h] > 0) S.sale[h] = Math.max(0, S.sale[h] - dt * 0.7); });
    for (const h of [0, 1]) if (S.sale[h] > 0.05 && E.enMano && w.seMira(E.boca, 50) && Math.random() < dt * 20 * S.sale[h]) w.nube(enArma(w, E, E.F.puntos.bocas[h], _c), { vel: _b.set(r() * 0.2, 0.55, r() * 0.2), c: [0.72, 0.6, 0.44], s: 0.04, s1: 0.4, vida: 1.1, alfa: 0.26 });
    // agacha la testuz, embiste y se hamaca con los que lleva en el aire
    S.k = damp(S.k, S.ap >= 0 ? 1 : 0, 12, dt); S.golpe = damp(S.golpe, 0, 5.5, dt); S.golpeC = damp(S.golpeC ?? 0, 0, 9, dt); const g = S.golpe, k = S.k, lleva = enVuelo(w, E) ? 1 : 0, Q = E.pose, t = E.t; if (k > 0.05 && E.enMano) w.bucle(E.id, RESUELLO, 0.6 * k, E.mio ? null : E.boca, 1, 25);
    Q.p[0] = r() * 0.003 * k; Q.p[1] = -0.022 * k + 0.03 * g * (1 - g) * 4 + Math.sin(t * 13) * 0.003 * lleva; Q.p[2] = 0.05 * k + 0.11 * g - 0.02 * S.golpeC; Q.r[0] = -0.05 * k + 0.13 * g; Q.r[1] = 0; Q.r[2] = Math.sin(t * 6.5) * 0.012 * lleva + r() * 0.01 * k;
    if (u >= 0) { const e = Math.sin(Math.PI * clamp01(u / 0.97)); Q.p[1] -= 0.05 * e; Q.p[0] -= 0.03 * e; Q.r[0] += 0.16 * e; Q.r[2] += 0.16 * e; Q.r[1] += 0.12 * e; }
  },
};
