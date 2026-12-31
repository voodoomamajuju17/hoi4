import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth } from './noise.js';
import { CAPITAL } from '../facciones/capitales.js';
import { FACCIONES, bandos, other, porBando } from '../facciones/index.js';
import { refuerza } from '../facciones/derivar.js';
import { Bestia } from './bestias.js';
import { refuerzos } from './sabotaje.js';
import { aparato, MONUMENTO, repara } from './capitales/final.js';
import { Y0 } from './capitales/urbe.js';

/**
 * TOMA DE LA CAPITAL — la batalla más larga. La dueña defiende desde el este; el que ataca avanza por etapas:
 *   1  puntos A y B      2  puntos C y D      3  punto E, la sede      final  el de cada ciudad (ver `facciones/capitales.js`)
 * Solo se pelea por los puntos de la etapa abierta. Hay que tener los dos a la vez para que caiga la etapa; hasta entonces la dueña los puede recuperar.
 * Lo que cae queda cerrado y da refuerzos a los dos. No hay desgaste por puntos: el que ataca pierde si se queda sin refuerzos.
 * Mientras tenga la sede, la ciudad se defiende sola cada tanto. Se mezcla con WarSystem; el estado vive en `war.cap`.
 */
export const CAP = { gente: 0.98, asegura: 40, ola: 13, asedio: 120, tregua: 120, sangra: 2.6, ataca: 0.2, dueña: 0.1, afloja: 0.05, estorbo: 0.66 };
const ETAPA = { A: 0, B: 0, C: 1, D: 1, E: 2 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _q = { x: 0, z: 0 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hazVert = 'varying float vH; varying vec3 vN, vV; void main() { vH = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); vV = normalize(-p.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }';
const hazFrag = 'uniform float uK; uniform vec3 uC; varying float vH; varying vec3 vN, vV; void main() { float f = pow(abs(dot(normalize(vN), vV)), 1.6); gl_FragColor = vec4(uC * (1.6 + 2.4 * uK), f * uK * mix(.95, .35, vH)); }';

export const TOMA = {
  _cv: new THREE.Vector3(), _cw: new THREE.Vector3(),
  _capInicio(M) {
    this._capSuelta(); const F = M.capital; if (!F || this.cond?.mision) return; const D = CAPITAL[F], [A, Q] = bandos(), N = this.world.nav, Mo = this.world.monumento;
    if (!this.ejer && !this.cond?.tickets) { const n = (refuerzos(this.size) + 12 * Math.max(0, this.size - 16)) * (this.cond?.sab ?? 1); this.tickets[A] = Math.round(n * CAP.gente * (D.k ?? 1)); this.tickets[Q] = Math.round(n * 1.2); }
    const S = (this.cap = { F, Q, A, D, etapa: 0, fase: 'etapas', T0: { ...this.tickets }, sitios: [], final: null, def: { D: D.defensa, prox: D.defensa.cada * 0.75, act: false, hasta: 0, avisado: false, k: 0, t2: 0 }, ordenT: 0, u: 0, k: 0, aps: [], g: new THREE.Group() });
    if (this.cond?.suma) this.tickets[A] += this.cond.suma; S.T0 = { ...this.tickets }; this.group.add(S.g); repara(Mo); for (const f of this.flags) { f.etapa = ETAPA[f.id]; f.cerrado = f.etapa !== 0; this._ponDueno(f, Q); }
    for (const s of D.final.sitios ?? []) {
      _q.x = s.x; _q.z = s.z; if (N.blocked(s.x, s.z) || N.dist(A, s.x, s.z) > 1e8) N.libreCerca(A, s.x, s.z, 12, _q);
      const o = { ...s, x: _q.x, z: _q.z, y: this.world.floor(_q.x, _q.z), k: 0, due: Q, hecho: false, vivo: 0, quien: null }; const dx = Mo ? o.x - Mo.x : -1, dz = Mo ? o.z - Mo.z : 0; o.yaw = Math.atan2(dx, dz);
      // el que lo opera se para del lado de afuera
      o.px = o.x + Math.sin(o.yaw) * 1.5; o.pz = o.z + Math.cos(o.yaw) * 1.5; if (N.blocked(o.px, o.pz) || N.dist(A, o.px, o.pz) > 1e8) { _q.x = o.px; _q.z = o.pz; if (N.libreCerca(A, o.px, o.pz, 4, _q)) { o.px = _q.x; o.pz = _q.z; } }
      S.sitios.push(o); this.flagById[o.id] = { id: o.id, name: o.n, x: o.px, z: o.pz, y: o.y, owner: Q, count: porBando(0), sitio: true, cap: o }; N.campo(o.id, o.px, o.pz);
    }
    if (D.final.tipo === 'jefe') { const p = { x: D.final.x, z: D.final.z }; if (N.blocked(p.x, p.z) || N.dist(A, p.x, p.z) > 1e8) N.libreCerca(A, p.x, p.z, 24, p); S.jefeP = p; this.flagById.jefe = { id: 'jefe', name: D.final.quien === 'bestia' ? FACCIONES[Q].bestia.n : D.final.nombre, x: p.x, z: p.z, y: this.world.floor(p.x, p.z), owner: Q, count: porBando(0), sitio: true }; N.campo('jefe', p.x, p.z); }
    if (F === 'ZJP' && this.bestias?.[Q]) this.bestias[Q].fase = 'duerme';          // la máquina espera en el dique hasta el final
    this._capBarcos();
  },
  _capSuelta() {
    const S = this.cap; if (!S) return; for (const a of S.aps) a.suelta(); S.g.removeFromParent(); S.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose?.(); } });
    if (this.world?.monumento) repara(this.world.monumento); this.cap = null;
  },
  /** A qué barcos sujeta cada amarra. */
  _capBarcos() {
    const S = this.cap, M = this.world.monumento; if (S.F !== 'HSN' || !M) return; const B = []; for (let i = 0; i < 8; i++) { const g = M.partes['barco' + i]?.geometry; if (!g) continue; g.computeBoundingBox(); const b = g.boundingBox; B.push({ i, x: M.x + (b.min.x + b.max.x) / 2, y: M.y + b.max.y * 0.45, z: M.z + (b.min.z + b.max.z) / 2 }); }
    for (const s of S.sitios) { const L = B.sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 2); s.barcos = L.map((b) => b.i); s.barco = L[0]; }
  },
  _capAparatos() { const S = this.cap; if (this._silent) return; for (const s of S.sitios) S.aps.push(Object.assign(aparato(this.world, S.F, s, S.g), { s })); },
  _capAvisa(que, o = {}) { this.ctx.events.emit('war:capital', { que, ...o }); },

  /* -------------------------------------------------------------- reglas */

  _capPaso(dt, animate) {
    const S = this.cap; if (!S) return;
    if (this.over) { S.u += dt; if (animate) this._capVe(dt); return; }
    if (!S.dicho && this.time > 2.5) { S.dicho = true; this._capAvisa('empieza'); }
    if (S.fase === 'etapas') {
      const L = this.flags.filter((f) => f.etapa === S.etapa);
      // el punto que se sostiene un rato queda asegurado: no hace falta tener los dos a la vez
      if (L.length > 1) for (const f of L) { if (f.cerrado) continue; f.firme = f.owner !== S.A ? 0 : (f.firme ?? 0) + (f.contested || f.count[S.Q] > 0 ? 0 : dt); if (f.firme >= CAP.asegura) { f.cerrado = true; this._capAvisa('seguro', { punto: f }); for (const q of this.squads) if (q.goal === f.id) q.until = Math.min(q.until, this.time + this.rnd()); } }
      if (L.length && L.every((f) => f.owner === S.A)) this._capAvanza(L);
    } else this._capFinal(dt);
    if (this.over) return;
    this._capDefensa(dt); if ((S.ordenT -= dt) < 0) { S.ordenT = 0.5; this._capOrdenes(); } if (animate) this._capVe(dt);
  },
  _capAvanza(L) {
    const S = this.cap; for (const f of L) f.cerrado = true; const n = S.etapa++; S.tE = this.time;
    refuerza(this, S.A, Math.round(S.T0[S.A] * CAP.ataca)); refuerza(this, S.Q, Math.round(S.T0[S.Q] * CAP.dueña));
    for (const f of this.flags) if (f.etapa === S.etapa) f.cerrado = false; for (const q of this.squads) q.until = Math.min(q.until, this.time + this.rnd() * 1.5);
    if (S.etapa > 2) return this._capAbreFinal();
    this._capAvisa('etapa', { n, cayo: S.D.etapas[n], sigue: S.D.etapas[S.etapa] }); this.sound('bocina', null); if (animado(this)) this._capAlarma();
  },
  _capAlarma() { this.audio.play?.('sirena', null, { level: 0.42, bus: 'ui', send: 0.6, de: this.cap.Q }); },

  _capAbreFinal() {
    const S = this.cap, T = S.D.final; S.fase = 'final'; S.def.act = false; S.final = { tipo: T.tipo, hechos: 0, v: T.base ?? 0, n: 0, t: T.cada ?? 0, dicho: 0 };
    if (T.tipo === 'campanas') for (const f of this.flags) if (f.etapa === 2) f.cerrado = false;
    if (T.tipo === 'jefe') this._capJefe(); this._capAparatos(); this._capAvisa('final'); this.sound('bocina', null); this._capAlarma();
  },
  /** El que hay que vencer: la máquina de la facción, o un hombre con su guardia. */
  _capJefe() {
    const S = this.cap, T = S.D.final, { x, z } = S.jefeP, Q = S.Q;
    if (T.quien === 'bestia') {
      const F = FACCIONES[Q].bestia, E = { t: Q, F, fase: 'activa', T0: 0, cuando: 1e9, sinT: 0, carga: 0, lista: false, esperaJ: 0, entro: this.time, capital: true, ojo: { pos: { x, z } }, quien: { name: F.n, team: Q, kills: 0, deaths: 0, score: 0, pos: null } };
      E.v = new Bestia(this, Q, [x, z, T.yaw]); E.quien.pos = E.v.pos; this.vehicles.push(E.v); this._tripula(E.v, F.def.puestos.length > 1 ? 2 : 1); this.bestias ??= porBando(null); this.bestias[Q] = E; S.final.jefe = E.v; S.final.vida = E.v.hp = E.v.def.hp * (T.aguante ?? 1);
      this.ctx.events.emit('war:bestia', { team: Q, F, fase: 'llega', lugar: E.v.pos }); for (let i = 0; i < 14; i++) this.humo(_v.set(x + (Math.random() - 0.5) * 16, Y0 + 1, z + (Math.random() - 0.5) * 16), 6, { vel: _w.set(0, 4, 0), gris: 0.85, vida: 4, alfa: 0.5 });
      return;
    }
    // uno de los suyos pasa a ser el jefe; los otros del escuadrón, su guardia
    const sq = this.squads.filter((q) => q.team === Q && !q.mia && !q.unico && !q.cau && q.members.some((m) => m.isBot)).pop() ?? { team: Q, members: this.soldiers.filter((s) => s.isBot && s.team === Q && !s.unico && !s.caudillo).slice(-5), until: 0 };
    const L = [...sq.members.filter((m) => m.isBot), ...this.soldiers.filter((s) => s.isBot && s.team === Q && !s.unico && !s.caudillo && !s.squad.mia && s.squad !== sq)].slice(0, 1 + T.guardia), b = L[0];
    for (const m of L) { m.vehicle && this.exitVehicle(m, true); m.caido = null; if (!m.alive) this._cauReemplazo(m); const a = this.rnd() * 6.28, r = m === b ? 0 : 3 + this.rnd() * 3; _q.x = x + Math.cos(a) * r; _q.z = z + Math.sin(a) * r; if (this.world.nav.blocked(_q.x, _q.z)) this.world.nav.libreCerca(S.A, _q.x, _q.z, 6, _q); m.spawn(_q.x, _q.z, T.yaw); m.jefe = m === b ? 'jefe' : 'guardia'; m.dura = m === b ? 0.16 : 0.62; m.tarea = m.auxilia = null; if (m !== b) { m._nom ??= m.name; m.name = 'Pretoriano ' + m._nom.split(' ').pop(); } }
    b._nom ??= b.name; b.name = T.nombre; b.vet = 3; sq.jefe = true; S.final.jefe = b; S.final.vida = 100; S.final.sq = sq;
  },

  /** Alguien opera un sitio. Hay que llamarla en cada paso. */
  _capHacer(s, id, dt) {
    if (this.mis) return this._misHacer(s, id, dt);
    const S = this.cap, T = S?.D.final, o = S?.sitios.find((q) => q.id === id); if (!o || S.fase !== 'final' || this.over || !this._capPuede(s, o)) return false;
    if (o.quien && o.quien !== s && o.vivo > 0) { if (o.quien.team === s.team) { o.ayuda = 0.15; return true; } return false; }
    if (o.quien?.team !== s.team) { if (T.tipo === 'medidor' || o.quien) o.k = T.tipo === 'llaves' ? o.k : 0; if (s.team !== S.A || !o.dicho) this._capAvisa('toca', { sitio: o, quien: s }); o.dicho = true; }
    o.quien = s; o.vivo = 0.15; o.k += (dt / T.T) * (o.ayuda > 0 ? 1.35 : 1); if ((o.tic = (o.tic ?? 0) - dt) < 0) { o.tic = 0.55; this.sound('tecla', s.pos, s.isPlayer); }
    if (o.k < 1) return true;
    const mio = s.team === S.A; o.quien = null; o.vivo = 0; o.due = s.team; this.flagById[o.id].owner = s.team; s.score += 350; if (s.isPlayer) { this.note(mio ? T.hecho : 'Sitio recuperado', '+350'); s.caps = (s.caps ?? 0) + 1; }
    if (T.tipo === 'llaves') { o.hecho = true; S.final.hechos++; if (S.F === 'HSN' && this.world.monumento) for (const i of o.barcos ?? []) (this.world.monumento.suelto ??= {})[i] = this.time; } else { o.k = 0; S.final.hechos = S.sitios.filter((q) => q.due === S.A).length; }
    this.audio.play?.('tonos', _v.set(o.x, o.y + 1, o.z), { level: 1, sube: mio, maxDist: 120, priority: 0.8 }); if (!this._silent && T.tipo === 'llaves') { this.audio.play?.('casa', null, { level: 0.6, que: 'mania', de: S.Q, bus: 'ui', send: 0.6 }); }
    for (const q of this.squads) q.until = Math.min(q.until, this.time + this.rnd());
    this._capAvisa('hecho', { sitio: o, quien: s, n: S.final.hechos, de: S.sitios.length });
    if (T.tipo === 'llaves' && S.final.hechos >= S.sitios.length) this._capGana(S.A, 'final');
    return true;
  },
  /** ¿Le sirve a este soldado tocar este sitio? */
  _capPuede(s, o) { const S = this.cap; return S.D.final.tipo === 'llaves' ? s.team === S.A && !o.hecho : S.D.final.tipo === 'medidor' && o.due !== s.team; },

  _capFinal(dt) {
    const S = this.cap, T = S.D.final, F = S.final;
    // con la sede tomada la ciudad se desangra: el final no se estira para siempre
    F.desde ??= this.time; if (this.time - F.desde > CAP.tregua && (F.sang = (F.sang ?? 0) - dt) < 0) { F.sang = CAP.sangra; this.tickets[S.Q] = Math.max(0, this.tickets[S.Q] - 1); }
    for (const o of S.sitios) { o.ayuda = Math.max(0, (o.ayuda ?? 0) - dt); if ((o.vivo -= dt) < 0) { o.quien = o.vivo < -2.5 ? null : o.quien; if (!o.hecho && o.k > 0) o.k = Math.max(0, o.k - dt * (T.tipo === 'llaves' ? 0.015 : CAP.afloja)); } }
    if (T.tipo === 'llaves') S.k = S.sitios.reduce((a, o) => a + (o.hecho ? 1 : o.k), 0) / S.sitios.length;
    else if (T.tipo === 'medidor') {
      const n = F.hechos, N = S.sitios.length, b = T.base ?? 0; F.v += (n * T.ritmo - (T.enfria ? (T.enfria * (N - n)) / N : 0)) * dt; F.v = clamp(F.v, b, T.meta); S.k = (F.v - b) / (T.meta - b);
      const c = Math.floor(S.k * 4); if (c > F.dicho && c < 4) { F.dicho = c; this._capAvisa('avance', { v: F.v }); this.sound('bocina', null); } if (F.v >= T.meta) this._capGana(S.A, 'final');
    } else if (T.tipo === 'jefe') {
      for (const s of this.soldiers) if (s.jefe === 'guardia' && !s.alive) { s.jefe = null; s.dura = undefined; if (s._nom) { s.name = s._nom; s._nom = null; } }
      const J = F.jefe, f = this.flagById.jefe; S.k = 1 - clamp01((J.hp ?? 0) / F.vida); if (!J.alive) return this._capGana(S.A, 'final');
      if ((F.mueve = (F.mueve ?? 0) - dt) < 0) { F.mueve = 1.5; if (dist(f, J.pos) > 5) { _q.x = J.pos.x; _q.z = J.pos.z; if (!this.world.nav.blocked(_q.x, _q.z) || this.world.nav.libreCerca(S.A, _q.x, _q.z, 6, _q)) { f.x = _q.x; f.z = _q.z; f.y = J.pos.y; this.world.nav.campo('jefe', f.x, f.z); } } J.spotted = this.time + 2; }
      if (J.isBot && J.hp < 100 && J.regenT > 4) J.regenT = 4;                  // al jefe no se le pasa la herida
    } else {
      const f = this.flags.find((q) => q.etapa === 2), mio = f.owner === S.A; S.k = F.n / T.n;
      if (mio !== F.mio) { if (F.mio != null) this._capAvisa(mio ? 'sigue' : 'para', { n: F.n }); F.mio = mio; }
      if (mio && !f.contested && (F.t -= dt) <= 0) { F.t = T.cada; F.n++; if (!this._silent) this.audio.play?.('casa', null, { level: 0.8, que: 'hora', de: 'ZAL', bus: 'ui', send: 0.7 }); this._capAvisa('campana', { n: F.n, de: T.n }); if (F.n >= T.n) this._capGana(S.A, 'final'); }
    }
  },
  _capGana(quien, motivo) { if (this.over) return; const S = this.cap; this.over = { winner: quien, time: this.time, motivo, etapa: S.etapa, capital: S.F }; S.def.act = false; this._cineCapInicio(); this.ctx.events.emit('war:end', this.over); },

  /* ------------------------------------------------ la ciudad se defiende */

  _capVel(s) { const S = this.cap, D = S.def; if (!D.act) return 1; if (D.D.t === 'agua') return s.team === S.A && !s.vehicle && s.pos.y < Y0 + 0.8 ? CAP.estorbo : 1; return D.D.t === 'animo' && s.team === S.Q ? 1.14 : 1; },
  _capError(t) { const S = this.cap, D = S?.def; return D?.act && t === S.Q && (D.D.t === 'animo' || D.D.punteria) ? -0.15 : 0; },
  _capDefensa(dt) {
    const S = this.cap, D = S.def, T = D.D; D.k = damp(D.k, D.act ? 1 : 0, D.act ? 0.9 : 0.6, dt); if (S.rayo) this._capRayo(dt);
    if (D.act) {
      if (this.time > D.hasta) D.act = false;
      if ((D.t2 -= dt) < 0) { D.t2 = 0.5; if (T.t === 'ojos') for (const s of this.soldiers) if (s.alive && s.team === S.A) s.spotted = Math.max(s.spotted ?? 0, this.time + 0.9); if (T.t === 'animo') for (const s of this.soldiers) if (s.isBot && s.alive && s.team === S.Q && s.regenT > 1.5) s.hp = Math.min(100, s.hp + 4); }
    }
    if (S.fase !== 'etapas' || D.act || S.rayo) return;
    if (!D.avisado && this.time > D.prox - 3) { D.avisado = true; if (!D.dicho || T.t === 'rayo' || T.bocina) this._capAvisa('aviso'); if (T.bocina) this.sound('bocina', null); }
    if (this.time < D.prox) return;
    if (T.t === 'lluvia' || T.t === 'rayo') {
      const M = this.world.monumento, b = this.blancoObus((D.ojo ??= { pos: { x: M?.x ?? 110, z: M?.z ?? 0 } }), S.Q); if (!b) { D.prox = this.time + 3; return; }
      if (T.t === 'lluvia') { const X = { t: 2.4, n: T.tiros, r: T.r, dano: 165, radio: 7, pausa: [0.28, 0.4], how: T.n }; this._fuego.push({ T: X, ciudad: true, mar: false, team: S.Q, quien: null, x: b.x, z: b.z, y: this.world.floor(b.x, b.z), t: X.t, n: X.n }); }
      else { const a = this.rnd() * 6.283; S.rayo = { x: b.x, z: b.z, dx: Math.cos(a), dz: Math.sin(a), t: -2.6, dur: 5.5, L: 30, q: 0 }; }
    } else if (T.t === 'gente') {
      let n = 0; for (const s of this.soldiers) if (!s.alive && s.team === S.Q && !s.caido && s.respawnT > 1.5) { s.respawnT = 0.6 + this.rnd() * 1.6; n++; } refuerza(this, S.Q, Math.max(2, Math.round(S.T0[S.Q] * T.suma))); D.act = true; D.hasta = this.time + 5;
    } else { D.act = true; D.hasta = this.time + T.dura; D.t2 = 0; }
    D.dicho = true; D.avisado = false; D.prox = this.time + T.cada * (0.9 + this.rnd() * 0.25) + (T.dura ?? 0); if (!this._silent) this.audio.play?.('casa', null, { level: 0.75, que: 'mania', de: S.Q, bus: 'ui', send: 0.6 }); this._capAvisa('defensa', { x: S.rayo?.x, z: S.rayo?.z });
  },
  /** El Rayo de Inti: primero brilla donde va a caer; después barre una calle. */
  _capRayo(dt) {
    const S = this.cap, R = S.rayo; R.t += dt; const u = clamp01(R.t / R.dur), x = R.x + R.dx * (u - 0.5) * R.L, z = R.z + R.dz * (u - 0.5) * R.L, y = this.world.floor(clamp(x, -178, 178), clamp(z, -178, 178)); R.px = x; R.pz = z; R.py = y;
    if (R.t > R.dur) { S.rayo = null; return; } if (R.t < 0 || (R.q -= dt) > 0) return; R.q = 0.15;
    for (const s of this.soldiers) { if (!s.alive || s.team === S.Q || Math.hypot(s.pos.x - x, s.pos.z - z) > 3.4 || Math.abs(s.pos.y - y) > 3) continue; if (s.vehicle && !s.vehicle.def.fija) continue; if (this.phys.raycastAny(_v.set(s.pos.x, s.pos.y + 2, s.pos.z), _w.set(0, 1, 0), 14, this.phys.MASK.WORLD)) continue; this.hurt(s, 17, null, 'Rayo de Inti', false, _d.set(x, y + 20, z)); }
    for (const v of this.vehicles) if (v.alive && v.team === S.A && !v.def.fly && Math.hypot(v.pos.x - x, v.pos.z - z) < 4.5) v.damage(26, null, 'Rayo de Inti');
    this.humo(_v.set(x, y + 0.3, z), 1.6, { vel: _w.set(0, 3, 0), gris: 0.3, vida: 2.2, alfa: 0.4, fuego: 1 });
  },

  /* ------------------------------------------------------ órdenes a bots */

  _capOrdenes() {
    const S = this.cap, T = S.D.final; if (S.fase !== 'final' || !S.sitios.length) return;
    const nav = this.world.nav, ya = new Set(), B = this.soldiers.filter((s) => s.isBot && s.alive && !s.vehicle && !s.jefe);
    const cerca = (eq, campo, n) => B.filter((s) => s.team === eq && !ya.has(s)).map((s) => [nav.dist(campo, s.pos.x, s.pos.z) - (s.tarea?.campo === campo ? 8 : 0) + (s.squad.mia && !['libre', 'punto'].includes(s.squad.orden?.tipo) && !s.squad.lejos ? 25 : 0) + (s.auxilia ? 60 : 0), s]).filter((q) => q[0] < 90).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
    const da = (s, o) => { ya.add(s); const t = { tipo: 'sitio', campo: o.id, x: o.px, z: o.pz, ya: o.k > 0.55 }; if (s.tarea?.campo === t.campo) Object.assign(s.tarea, t); else { s.tarea = t; s.cub = null; } };
    // al jugador que ya está operando no le sacan el lugar
    for (const o of S.sitios) { if (o.quien?.isPlayer && o.vivo > 0) continue; if (T.tipo === 'llaves') { if (!o.hecho) for (const s of cerca(S.A, o.id, 1)) da(s, o); } else if (o.due !== S.A) for (const s of cerca(S.A, o.id, 1)) da(s, o); else for (const s of cerca(S.Q, o.id, 2)) da(s, o); }
    for (const s of this.soldiers) if (s.tarea && !ya.has(s) && s.tarea.tipo !== 'cajon') s.tarea = null;
  },
  /** Contra la sede se vuelve en oleadas: de a uno no entra nadie. */
  _ola(s) { const S = this.cap; if (S.etapa >= 2 && s.team === S.A && s.isBot) s.respawnT = Math.ceil((this.time + s.respawnT) / CAP.ola) * CAP.ola - this.time + this.rnd() * 1.4; },
  /** Si la sede aguanta mucho, a la dueña le cuesta cada vez más traer gente. */
  _asedio() { const S = this.cap; return S.etapa >= 2 ? 1 + 1.2 * clamp01((this.time - (S.tE ?? this.time) - CAP.asedio) / 180) : 1; },
  /** Objetivo de cada escuadrón: los puntos de la etapa, o los sitios del final. */
  _metaCap(sq) {
    const S = this.cap, t = sq.team, ataca = t === S.A, mios = this.squads.filter((q) => q.team === t), i = mios.indexOf(sq), m = sq.members.find((s) => s.alive), { x, z } = m?.pos ?? this.world.map.bases[t], nav = this.world.nav; let g = null;
    const elige = (L, peso) => { let b = null, bs = -1e9; for (const f of L) { const s = peso(f) - Math.min(nav.dist(f.id, x, z), 600) * 0.16 - mios.filter((q) => q !== sq && q.goal === f.id).length * 30 + this.rnd() * 28; if (s > bs) { bs = s; b = f.id; } } return b; };
    if (sq.jefe) g = 'jefe';
    else if (S.fase === 'final' && S.D.final.tipo === 'jefe') g = ataca || i % 5 !== 3 || sq.members.some((s) => s.isPlayer) ? 'jefe' : 'D';
    else if (S.fase === 'final' && S.sitios.length) {
      const L = S.sitios.map((o) => this.flagById[o.id]);
      if (S.D.final.tipo === 'llaves') g = elige(L.filter((f) => !f.cap.hecho), (f) => f.cap.k * 40);
      else g = elige(L, (f) => (f.owner !== t ? 60 : f.cap.quien && f.cap.vivo > 0 && f.cap.quien.team !== t ? 55 : 0));
    } else {
      const L = this.flags.filter((f) => !f.cerrado); if (L.length) g = elige(L, (f) => (f.owner !== t ? 50 : f.contested || f.count[other(t)] > 0 ? 45 : 0) + (ataca ? 0 : f.prog > -0.95 ? 20 : 0));
      // su general espera un paso atrás de donde se pelea
      if (!ataca && sq.cau?.gen && S.etapa < 2) g = this.flags[S.etapa * 2 + 2]?.id ?? g;
      // la dueña guarda algo en la sede cuando ya está cerca
      else if (!ataca && S.etapa === 1 && i > 1 && i % 4 === 3) g = 'E';
      // en la última no se encierran todos en la sede: algunos salen a cortarle el paso al que llega
      if (!ataca && S.etapa === 2 && S.fase === 'etapas' && !sq.members.some((s) => s.isPlayer)) { if (i % 5 === 1) g = 'C'; else if (i % 5 === 3) g = 'D'; }
    }
    sq.goal = g ?? this.flags[Math.min(4, S.etapa * 2)].id; sq.until = this.time + 8 + this.rnd() * 8; const r = this.rnd(); sq.ruta = r < 0.4 ? 'n' : r < 0.8 ? 's' : null;
  },

  /* ----------------------------------------------------------- jugador */

  accionCap() {
    const S = this.cap, m = this.me; if (!S || S.fase !== 'final' || this.over || !m.alive || m.vehicle) return null; const T = S.D.final;
    for (const o of S.sitios) { if (Math.hypot(m.pos.x - o.x, m.pos.z - o.z) > 2.9 || Math.abs(m.pos.y - o.y) > 2 || !this._capPuede(m, o)) continue; return { tipo: 'sitio', sitio: o, texto: m.team === S.A ? T.verbo : T.vuelve, mantener: true }; }
    return null;
  },
  _capJugador(dt) {
    const m = this.me, input = this.ctx.input, A = (this.accion = this.accionCap()); this._ocSab = false; if (!A) return false;
    if ((input.held('KeyE') || this.touchHold) && Math.hypot(m.vel.x, m.vel.z) < 1.4) { this._ocSab = true; this._capHacer(m, A.sitio.id, dt); }
    return true;
  },

  /* ----------------------------------------------------------- se ve */

  _capVe(dt) {
    const S = this.cap, M = this.world.monumento, D = S.def, T = D.D; for (const a of S.aps) a.anima(a.s.hecho ? 1 : a.s.k, dt, a.s.due);
    if (M) { const cayo = !!this.over && this.over.winner === S.A, e = (S.e ??= {}); e.k = damp(e.k ?? 0, cayo ? 1 : S.k, 2, dt); e.hechos = S.final?.hechos ?? 0; e.t = this.time + S.u; e.dt = dt; e.cayo = cayo; e.u = cayo ? S.u : 0; e.carga = S.rayo ? clamp01((S.rayo.t + 2.6) / 2.6) : 0; MONUMENTO[S.F](M, e, this); M.mat.userData.uGlow.value = Math.max(0, M.brillo ?? 1); }
    if (T.t === 'agua') { if (D.k > 0.01 && !S.agua) S.agua = this._capAgua(); if (S.agua) { S.agua.visible = D.k > 0.02; S.agua.position.y = Y0 - 0.12 + 0.44 * D.k; S.agua.material.uniforms.uT.value = this.time; } }
    if (T.t === 'rayo') {
      const R = S.rayo; if (R && !S.haz) { const m = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: hazVert, fragmentShader: hazFrag }); S.haz = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.24, 1, 32, 1, true).translate(0, 0.5, 0), m(0xffcf60)); S.haz.userData.owNoShadow = S.haz.userData.owNoPrepass = true; S.haz.frustumCulled = false; S.g.add(S.haz); S.aro = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.5, 40, 1, true).translate(0, 0.25, 0), m(0xffb030)); S.aro.userData.owNoShadow = S.aro.userData.owNoPrepass = true; S.g.add(S.aro); }
      if (S.haz) { S.haz.visible = S.aro.visible = !!R; if (R) { const Mo = M ?? { x: 112, y: Y0, z: 0 }; _v.set(R.px, R.py, R.pz); _w.set(Mo.x + 3, Mo.y + 49, Mo.z).sub(_v); const l = _w.length(), k = R.t < 0 ? 0.12 + 0.2 * clamp01(1 + R.t / 2.6) : 1; S.haz.position.copy(_v); S.haz.quaternion.setFromUnitVectors(_d.set(0, 1, 0), _w.divideScalar(l)); S.haz.scale.set(R.t < 0 ? 4 : 11, l, R.t < 0 ? 4 : 11); S.haz.material.uniforms.uK.value = k; S.aro.position.copy(_v).setY(R.py + 0.05); S.aro.material.uniforms.uK.value = R.t < 0 ? 0.4 + 0.4 * Math.sin(this.time * 16) : 1; } }
    }
    if (T.t === 'ojos' && S.F === 'ZJP') this._capDrones(dt);
  },
  _capAgua() {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(360, 360).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(this.cap.F === 'EFE' ? 0x0f5a56 : 0x3a4a3c) }, uB: { value: new THREE.Color(this.cap.F === 'EFE' ? 0xb8f0e4 : 0xc8d0bc) } }, vertexShader: 'varying vec2 vP; varying vec3 vV; void main() { vP = position.xz; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uT; uniform vec3 uA, uB; varying vec2 vP; varying vec3 vV; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); } void main() { vec2 q = vP + vec2(uT * -2.4, sin(uT * .4) * .8); float a = abs(n(q * .8) - .5), b = abs(n(q * 2.1 + uT * .5) - .5), l = length(vV), e = (smoothstep(.09, 0., a) * .6 + smoothstep(.07, 0., b) * .35) * smoothstep(120., 20., l); float f = clamp(l / 60., 0., 1.); gl_FragColor = vec4(mix(uA, uB, e), .52 + .3 * e + .2 * f); }' }));
    o.userData.owNoShadow = o.userData.owNoPrepass = true; o.frustumCulled = false; this.cap.g.add(o); return o;
  },
  /** Los drones de Tokio: dan vueltas arriba del que ataca. */
  _capDrones(dt) {
    const S = this.cap, k = S.def.k; if (k < 0.02) { if (S.dro) S.dro.visible = false; return; }
    if (!S.dro) { const g = (S.dro = new THREE.Group()), C = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.4, metalness: 0.6 }), R = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.4, 0.2) }), P = new THREE.MeshBasicMaterial({ color: 0x9aa4ac, transparent: true, opacity: 0.25, side: THREE.DoubleSide }); for (let i = 0; i < 9; i++) { const d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.62), C)); const o = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), R); o.position.set(0, -0.06, -0.32); d.add(o); for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.05), C); b.position.set(x / 2, 0.03, z / 2 + z * 0.3); b.rotation.y = Math.atan2(-z, x); d.add(b); const p = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20).rotateX(-Math.PI / 2), P); p.position.set(x, 0.09, z); d.add(p); } g.add(d); } g.traverse((o) => (o.userData.owNoShadow = true)); S.g.add(g); S.dc = new THREE.Vector3(60, 0, 0); }
    S.dro.visible = true; let n = 0; _v.set(0, 0, 0); for (const s of this.soldiers) if (s.alive && s.team === S.A) { _v.add(s.pos); n++; } if (n) S.dc.lerp(_v.divideScalar(n), Math.min(1, dt * 0.8)); S.dro.children.forEach((d, i) => { const a = this.time * (0.5 + i * 0.05) + i * 0.7, r = 9 + (i % 3) * 8; d.position.set(S.dc.x + Math.cos(a) * r, Y0 + 15 + (i % 4) * 2.4 + (1 - k) * 50, S.dc.z + Math.sin(a) * r); d.rotation.set(0.16, -a, 0.1); });
  },

  /* ------------------------------------------------------------ cierre */

  _cineCapInicio() {
    if (this._silent) return; const m = this.me, S = this.cap; m.vehicle?.saca(m); this.setPlayerActive(false); this._ocupado = false; this._espCae(m); m.alive = false; m.deadT = 99; S.u = 0; if (S.haz) S.haz.visible = S.aro.visible = false; S.rayo = null;
    this.cine = { t: 0, gana: this.over.winner, motivo: this.over.motivo, prox: 0, n: 0, a: this.rnd() < 0.5 ? -1 : 1 }; if (!S.aps.length) this._capAparatos();
  },
  /** Vuelta alrededor del monumento: se apaga si cayó la ciudad, o hay salvas si aguantó. */
  _cineCap(dt) {
    const C = this.cine, S = this.cap, cam = this.ctx.camera, M = this.world.monumento, cayo = C.gana === S.A, [mx, my, mz] = S.D.final.mira, R = (a) => (Math.random() - 0.5) * 2 * a; C.t += dt; const t = C.t, X = M?.x ?? mx;
    const a = Math.PI + (0.35 + t * 0.045) * C.a, D = cayo ? lerp(78, 122, smooth(0, 1, clamp01(t / 7))) : lerp(128, 104, clamp01(t / 9)), h = cayo ? lerp(20, 46, smooth(0, 1, clamp01(t / 7))) : 26 + t * 1.4; cam.position.set(X + Math.cos(a) * D, Y0 + h, mz + Math.sin(a) * D * 0.8);
    { const y = this._techo(cam.position); if (cam.position.y < y + 5) cam.position.y = y + 5; cam.position.y = C.y = C.y == null ? cam.position.y : damp(C.y, cam.position.y, 1.6, dt); } cam.lookAt(mx, lerp(my, Y0 + 24, 0.4), mz); this._setFov(58);
    if (!cayo) { if ((C.prox -= dt) < 0 && t > 0.6) { C.prox = t < 9 ? 0.55 : 3; const F = FACCIONES[C.gana]; this._fuegos(_v.set(X - 10 + R(40), Y0 + 62 + R(16), mz + R(60)), C.n++ % 2 ? F.color : F.claro); } return; }
    // cayó: humo y estallidos sueltos por la ciudad, y las banderas del que ganó
    if ((C.prox -= dt) < 0 && t < 8) { C.prox = 0.5 + Math.random() * 0.5; C.n++; _v.set(X - 34 + R(46), Y0 + 1 + Math.random() * 7, mz + R(64)); if (S.F === 'ASC' || S.F === 'ZJP' || S.F === 'HSN') this._boom(_v, 5 + Math.random() * 4, C.n % 2 ? 'bomba' : 'artilleria'); else this._fuegos(_w.set(X - 30 + R(50), Y0 + 56 + R(12), mz + R(70)), FACCIONES[S.A].claro); }
    if (this.sacude > 0) { cam.position.x += R(this.sacude); cam.position.y += R(this.sacude); this.sacude -= dt * 0.7; }
    if (!C.gong && t > 1.4) { C.gong = true; this.sound('retumbo', null); }
  },
  /** Vuelo sobre la ciudad en el menú y al desplegar: por encima de los techos, siempre con el monumento a la vista. */
  _vueloCap(dt) {
    const cam = this.ctx.camera, S = this.cap, [mx, , mz] = S.D.final.mira; this._fo = (this._fo ?? 0.6) + dt * 0.022; const a = Math.PI + Math.sin(this._fo * 1.9) * 0.95, x = 22 + Math.cos(a) * 128, z = Math.sin(a) * 112;
    if (S.vx !== x) { S.vx = x; S.vt = (S.vt ?? 0) - dt; if (S.vt < 0 || S.vy == null) { S.vt = 0.4; S.vy = Math.max(Y0 + 46, this._techo(_d.set(x, 0, z)) + 13); } } cam.position.set(x, this._foy = this._foy == null || Math.abs(this._foy - S.vy) > 60 ? S.vy : damp(this._foy, S.vy, 0.8, dt), z); cam.lookAt(mx * 0.72, 9, mz * 0.5); this._setFov(60);
  },
  /** Qué tan alto es lo que hay debajo de la cámara. */
  _techo(p) { const h = this.phys.raycast(_v.set(p.x, 160, p.z), _w.set(0, -1, 0), 200, this.phys.MASK.WORLD); return h?.hit ? h.point.y : Y0; },
  /** Un fuego artificial. */
  _fuegos(p, color) { if (this._silent || !this.fx.emitAdd) return; const c = _col.set(color); for (let i = 0; i < 46; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), v = 13 + Math.random() * 5; this.chispa(p, _w.set(Math.cos(a) * r * v, u * v, Math.sin(a) * r * v), c); } this.audio.play?.('estallido', p, { level: 0.7, maxDist: 400, noDelay: false }); },
};
const _col = new THREE.Color();
const animado = (w) => !w._silent;
