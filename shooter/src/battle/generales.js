import * as THREE from 'three';
import { bandos, other, porBando } from '../facciones/index.js';
import { ORDEN, cargas, espera } from '../facciones/generales.js';
import { refuerza } from '../facciones/derivar.js';
import { G_BOMBA } from './aviones.js';
import { Rig } from './modelos.js';
import { Vehicle, VEHICLES } from './vehicles.js';
import { clamp, clamp01 } from './noise.js';

/**
 * LA ORDEN DEL GENERAL — cada ejército con general lo tiene en el campo (el cuerpo, su gente alrededor y su caída los lleva caudillos.js) y él puede dar
 * su orden unas pocas veces. La del jugador la da el jugador; la del rival, el rival, cuando le conviene.
 *   apuntadas   barrera, avion, humo, freno, comando: caen donde se marque
 *   de todos    carga, muro, refuerzo, cura, ojos, apagon, blindados
 * Si el general está muerto o todavía no volvió, no hay orden.
 */
const BARRERA = { r: 13, dano: 165, radio: 8, pausa: [0.24, 0.2], how: 'Artillería' }, SALVAS = 16;
const PASADA = { v: 72, alto: 50, bombas: 8, paso: 6.5, dano: 230, radio: 8 };
const LODO = { r: ORDEN.freno.r, dura: 30, cada: 0.8, dano: 3.4 };
export const DURA_ORDEN = { carga: 20, muro: 25, ojos: 20, apagon: 18 };
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _p = { x: 0, z: 0 };
const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Los modelos de oficial que hacen falta para una batalla: los de los bandos que llevan general. */
export const modelosGen = (cond) => Object.entries(cond?.ejercito ?? {}).filter(([, E]) => E?.gen).map(([t]) => t + '_general');

/** Barro y agua sobre el suelo, con el borde comido: la zona del terreno imposible. */
let _barro = null;
function barro() {
  if (_barro) return _barro; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const O = Array.from({ length: 46 }, () => [r() * n, r() * n, 10 + r() * 34]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let k = 0; for (const [a, b, q] of O) { const d = Math.hypot(x - a, y - b) / q; if (d < 1) k = Math.max(k, 1 - d); } const e = Math.hypot(x - n / 2, y - n / 2) / (n / 2), w = clamp01((1 - e) * 5 + (k - 0.5) * 0.9), f = r() * 12, i = (y * n + x) * 4, m = k > 0.34 ? 0.55 : 1;      // charcos más oscuros
    I.data[i] = (62 + f) * m; I.data[i + 1] = (50 + f) * m; I.data[i + 2] = (38 + f) * m; I.data[i + 3] = 255 * w * (0.8 + 0.2 * (k > 0.34));
  }
  g.putImageData(I, 0, 0); _barro = new THREE.CanvasTexture(c); _barro.colorSpace = THREE.SRGBColorSpace; _barro.anisotropy = 4; return _barro;
}
/** Un paño apoyado sobre el terreno. */
function manto(war, x, z, r) {
  const g = new THREE.PlaneGeometry(r * 2, r * 2, 30, 30).rotateX(-Math.PI / 2), p = g.attributes.position, W = war.world, H = W.map.half - 1; let y0 = W.floor(x, z);
  for (let i = 0; i < p.count; i++) { const h = W.height(clamp(x + p.getX(i), -H, H), clamp(z + p.getZ(i), -H, H)); p.setY(i, h - y0 + 0.07); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: barro(), transparent: true, depthWrite: false, roughness: 0.16, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, opacity: 0 })); m.position.set(x, y0, z); m.receiveShadow = true; m.renderOrder = 1; return m;
}

export const GENERALATO = {
  _genInicio() { this._genSuelta(); this._gef = porBando(() => ({ carga: -1, muro: -1, ojos: -1, apagon: -1 })); this.lodos = []; this.pasadas = []; this._gcola = []; this._genT = this._ojosT = 0; },
  _genSuelta() {
    for (const L of this.lodos ?? []) this._lodoFuera(L); for (const P of this.pasadas ?? []) P.rig.mesh.removeFromParent();
    this.lodos = this.pasadas = this._gcola = this._gef = null;
  },
  _lodoFuera(L) { if (!L.m) return; L.m.removeFromParent(); L.m.geometry.dispose(); L.m.material.dispose(); L.m = null; },

  /** El general de un bando en esta batalla, o null. */
  generalDe(t = this.me.team) { const E = this.caudillos?.[t]; return E?.gen ? E : null; },
  /** Por qué no puede dar la orden, o null si puede: 'cayo' | 'viene' | 'gastada' | 'espera'. */
  genTraba(t = this.me.team) { const E = this.generalDe(t); return !E || !E.vivo ? 'cayo' : !E.b.alive ? 'viene' : E.cargas <= 0 ? 'gastada' : this.time < E.listo ? 'espera' : null; },
  /** ¿Está corriendo ese efecto para ese bando? */
  genVa(t, k) { return (this._gef?.[t]?.[k] ?? -1) > this.time; },

  /** Da la orden. `pos` hace falta en las que se apuntan. */
  ordenGeneral(t = this.me.team, pos = null, quien = null) {
    const E = this.generalDe(t); if (this.over || this.genTraba(t)) return false; const o = E.C.o, O = ORDEN[o]; if (O.apunta && !pos) return false;
    if (this['_o_' + o](E, pos, quien ?? E.b) === false) return false;
    E.cargas--; E.uso++; E.listo = this.time + espera(E.gen); E.b.score += 50;
    this.ctx.events.emit('war:general', { E, team: t, o, pos: O.apunta ? pos : null, mia: !!quien?.isPlayer }); return true;
  },

  /** Para dónde queda el enemigo desde la base propia, pasando por el punto. */
  _rumbo(t, p) { const B = this.world.map.bases[t]; let x = p.x - B.x, z = p.z - B.z; const l = Math.hypot(x, z); if (l < 1) { const O = this.world.map.bases[other(t)]; x = O.x - B.x; z = O.z - B.z; } const k = Math.hypot(x, z) || 1; return { x: x / k, z: z / k }; },
  _luego(s, f) { this._gcola.push({ t: this.time + s, f }); },

  /* ------------------------------------------------------ las que se apuntan */

  _o_barrera(E, pos, quien) {
    const d = this._rumbo(E.t, pos), largo = 40; this._fuego.push({ T: { ...BARRERA, t: 3.2 }, gen: E, mar: E.C.es === 'mar' && this._marYaw != null, team: E.t, quien, x: pos.x - d.x * largo / 2, z: pos.z - d.z * largo / 2, y: this.world.floor(pos.x, pos.z), t: 3.2, n: SALVAS, avanza: { x: d.x, z: d.z, ancho: 13, paso: largo / (SALVAS - 1) } });
    this.ctx.events.emit('war:fuego', { team: E.t, mar: false, x: pos.x, z: pos.z });
  },
  _o_avion(E, pos, quien) {
    const d = this._rumbo(E.t, pos), H = this.world.map.half, L = H * 1.05 + 110, F = this.vfactory, rig = new Rig(F.modelo(E.t, 'avion'), F.material(E.t, 'avion')); let y = -1e9; rig.mesh.frustumCulled = false; rig.mesh.castShadow = true;
    for (let s = -90; s <= 90; s += 15) y = Math.max(y, this.world.height(clamp(pos.x + d.x * s, -H + 2, H - 2), clamp(pos.z + d.z * s, -H + 2, H - 2))); y = Math.max(y, this.world.map.sea ?? -99) + PASADA.alto;
    this.group.add(rig.mesh); this.pasadas.push({ E, t: E.t, quien, x: pos.x, z: pos.z, dx: d.x, dz: d.z, s: -L, fin: L, y, rig, i: 0 }); this.sound('sirena', null); this.ctx.events.emit('war:fuego', { team: E.t, mar: false, x: pos.x, z: pos.z });
  },
  _o_humo(E, pos) {
    const d = this._rumbo(E.t, pos), W = this.world, H = W.map.half - 3;
    for (let i = -2; i <= 2; i++) this._luego(0.25 + Math.abs(i) * 0.3, () => { const x = clamp(pos.x - d.z * i * 10.5 - d.x * 2, -H, H), z = clamp(pos.z + d.x * i * 10.5 - d.z * 2, -H, H); this.cortina({ x, y: W.floor(x, z), z }, 8.5, 24); });
  },
  _o_freno(E, pos, quien) {
    const m = manto(this, pos.x, pos.z, LODO.r * 1.06); this.group.add(m); this.lodos.push({ t: E.t, quien, x: pos.x, z: pos.z, y: this.world.floor(pos.x, pos.z), r: LODO.r, desde: this.time, hasta: this.time + LODO.dura, prox: 0, m, n: E.C.on }); this.sound('retumbo', _v.set(pos.x, this.world.floor(pos.x, pos.z) + 1, pos.z));
  },
  _o_comando(E, pos) {
    // el escuadrón que menos está haciendo: con más caídos o más lejos de todo
    const t = E.t, N = this.world.nav, O = this.world.map.bases[other(t)], f = this.flags.reduce((a, q) => (lejos(q, pos) < lejos(a, pos) ? q : a)); let sq = null, bs = -1e9;
    for (const q of this.squads) {
      if (q.team !== t || q.mia || q.unico || q.cau || q.mando || !q.members.length) continue; let s = 0; for (const m of q.members) s += !m.alive ? 2 : m.vehicle ? -2 : m.target && m.lostT < 2 ? -0.6 : lejos(m.pos, pos) / 120; if (s > bs) { bs = s; sq = q; }
    }
    if (!sq) return false; let dx = O.x - pos.x, dz = O.z - pos.z; const l = Math.hypot(dx, dz) || 1, k = Math.min(17, l * 0.4), x = pos.x + (dx / l) * k, z = pos.z + (dz / l) * k, yaw = Math.atan2(dx, dz);
    const L = sq.members.filter((m) => m.isBot && !(m.vehicle && m.alive)).slice(0, 4); if (!L.length) return false; const libre = { x, z }; if (N.blocked(x, z)) N.libreCerca(f.id, x, z, 14, libre);
    L.forEach((m, i) => this._luego(0.5 + i * 0.35, () => { if (this.over || !this.tickets[t]) return; if (!m.alive) { m.caido = null; this._cauReemplazo(m); } else if (m.vehicle) return; N.randomNear(f.id, libre.x, libre.z, 6, this.rnd, _p); m.spawn(_p.x, _p.z, yaw); m.safeUntil = this.time + 1; this.humareda?.(m.pos, 0.7); this.sound('salta', m.pos); }));
    sq.goal = f.id; sq.until = sq.fijo = this.time + 45; sq.espera = 0; sq.ruta = null;
  },

  /* ------------------------------------------------------------ las de todos */

  _o_carga(E) { this._gef[E.t].carga = this.time + DURA_ORDEN.carga; this.sound('bocina', null); },
  _o_muro(E) { this._gef[E.t].muro = this.time + DURA_ORDEN.muro; this.sound('bocina', null); },
  _o_ojos(E) { this._gef[E.t].ojos = this.time + DURA_ORDEN.ojos; this._ojosT = 0; this.sound('fijado', null); },
  _o_apagon(E) { this._gef[E.t].apagon = this.time + DURA_ORDEN.apagon; this.sound('sirena', null); for (const s of this.soldiers) if (s.team === E.t) s.spotted = 0; for (const v of this.vehicles) if (v.team === E.t) v.spotted = 0; },
  _o_refuerzo(E) {
    refuerza(this, E.t, 6 + 2 * E.gen.n); let i = 0; for (const s of this.soldiers) if (s.team === E.t && !s.alive) { if (s.isPlayer) s.respawnT = 0; else if (!s.unico) { s.respawnT = Math.min(s.respawnT ?? 0, 0.2 + i++ * 0.12); if (s.caido && !s.caido.ayuda) s.caido = null; } } this.sound('bocina', null);
  },
  _o_cura(E) {
    const t = E.t; for (const s of this.soldiers) {
      if (s.team !== t) continue; if (s.caido && !s.alive) { this._revive(s, E.b); continue; } if (!s.alive) continue;
      if (s.isPlayer) this.player.heal(100); else s.hp = 100; s.fuego = 0; this._sanaArma(s);
    }
    for (const v of this.vehicles) if (v.alive && v.team === t && v.kind !== 'bestia') v.repair(v.def.hp * 0.35); this.sound('vapor', E.b.pos);
  },
  _o_blindados(E) { const v = new Vehicle(this, E.t, 'tanque', this._lugarBestia(E.t, false, VEHICLES.tanque)); v.prestado = true; this.vehicles.push(v); this._tripula(v, 2); this.humareda?.(v.pos, 1.6); this.sound('bocina', null); E.tanque = v; },

  /* ------------------------------------------------------------- lo que hacen */

  /** Cuánto cambia el daño que recibe `s` de `by`. */
  genDano(s, by) {
    let k = 1; const G = this._gef; if (!G) return k; if (by?.team && by.team !== s.team && this.genVa(by.team, 'carga')) k *= 1.18;
    if (this.genVa(s.team, 'muro')) { const E = this.generalDe(s.team); if ((E?.vivo && E.b.alive && lejos(E.b.pos, s.pos) < 26) || this.flags.some((f) => f.owner === s.team && lejos(f, s.pos) < (f.r ?? 15) + 5)) k *= 0.58; } return k;
  },
  genToma(t) { return this.genVa(t, 'carga') ? 1.6 : 1; },
  /** Cuánto se mueve alguien a pie. */
  genPaso(s) { return (this.genVa(s.team, 'carga') ? 1.2 : 1) * (s.lodoT > this.time ? 0.45 : 1); },
  /** …y un vehículo. */
  genMarcha(v) { return !this._gef ? 1 : (v.lodoT > this.time ? 0.4 : 1) * (this.genVa(other(v.team), 'apagon') ? 0.6 : 1) * (this.genVa(v.team, 'carga') ? 1.15 : 1); },
  genError(t) { return !this._gef ? 0 : (this.genVa(other(t), 'apagon') ? 0.4 : 0) - (this.genVa(t, 'ojos') ? 0.3 : 0); },

  _genPaso(dt, animate) {
    if (!this._gef) return; const now = this.time;
    if (this._gcola.length) { const L = this._gcola.filter((q) => q.t <= now); if (L.length) { this._gcola = this._gcola.filter((q) => q.t > now); for (const q of L) q.f(); } }
    for (const P of this.pasadas) this._pasadaPaso(P, dt, animate); if (this.pasadas.some((P) => P.s > P.fin)) this.pasadas = this.pasadas.filter((P) => { if (P.s <= P.fin) return true; P.rig.mesh.removeFromParent(); return false; });
    for (const L of this.lodos) {
      const k = Math.min((now - L.desde) / 1.6, (L.hasta - now) / 2.5); if (L.m) L.m.material.opacity = clamp01(k) * 0.94; if (now > L.hasta) { this._lodoFuera(L); continue; } if (now < L.prox || now - L.desde < 0.8) continue; L.prox = now + LODO.cada;
      for (const s of this.soldiers) if (s.alive && s.team !== L.t && !s.vehicle && lejos(s.pos, L) < L.r && Math.abs(s.pos.y - this.world.floor(s.pos.x, s.pos.z)) < 1.5) { s.lodoT = now + LODO.cada + 0.25; this.hurt(s, LODO.dano, L.quien, L.n, false, s.pos); this.polvo?.(_v.copy(s.pos).setY(s.pos.y + 0.1), _d.set((this.rnd() - 0.5) * 2, 1.6, (this.rnd() - 0.5) * 2), 0.4); }
      for (const v of this.vehicles) if (v.alive && v.team !== L.t && !v.def.fly && !v.def.fija && lejos(v.pos, L) < L.r + 1) v.lodoT = now + LODO.cada + 0.25;
    }
    if (this.lodos.some((L) => !L.m)) this.lodos = this.lodos.filter((L) => L.m);
    if ((this._ojosT -= dt) <= 0) { this._ojosT = 0.5; for (const t of bandos()) if (this.genVa(t, 'ojos')) { for (const s of this.soldiers) if (s.team !== t && s.alive) s.spotted = Math.max(s.spotted, now + 0.8); for (const v of this.vehicles) if (v.team === other(t) && v.alive) v.spotted = Math.max(v.spotted ?? 0, now + 0.8); } }
    if ((this._genT -= dt) > 0 || this.over) return; this._genT = 1.3; for (const t of bandos()) if (!(this.esc && t === this.me.team)) this._genPiensa(this.generalDe(t));
  },
  /** El avión de la pasada: entra, suelta la hilera y se va. */
  _pasadaPaso(P, dt, animate) {
    const V = PASADA.v, h = PASADA.alto, T = Math.sqrt((2 * h) / G_BOMBA); P.s += V * dt; const x = P.x + P.dx * P.s, z = P.z + P.dz * P.s;
    if (!P.son && P.s > -150) { P.son = true; this.sound('cohete', _v.set(x, P.y, z)); }
    while (P.i < PASADA.bombas && P.s >= (P.i - (PASADA.bombas - 1) / 2) * PASADA.paso - V * T) {
      const s = (P.i++ - (PASADA.bombas - 1) / 2) * PASADA.paso, l = (P.i % 2 ? 1 : -1) * 2.2, bx = P.x + P.dx * s - P.dz * l, bz = P.z + P.dz * s + P.dx * l, H = this.world.map.half - 1;
      this.launch({ kind: 'bomba', pos: _v.set(x - P.dz * l, P.y - 1, z + P.dx * l), dir: _d.set(P.dx, 0, P.dz), speed: V, dmg: PASADA.dano, r: PASADA.radio, team: P.t, owner: P.quien, grav: G_BOMBA, fuse: 12, how: 'Bomba', caida: new THREE.Vector3(bx, this.world.floor(clamp(bx, -H, H), clamp(bz, -H, H)), bz), vuelo: T });
      if (P.i === 1) this.sound('suelta', _v);
    }
    if (!animate) return; const m = P.rig.mesh, sale = clamp01((P.s - 30) / 160); m.position.set(x, P.y + sale * sale * 60, z); m.rotation.set(sale * 0.35, Math.atan2(-P.dx, -P.dz), Math.sin(this.time * 1.3) * 0.05, 'YXZ'); m.visible = true; m.updateMatrixWorld(true); P.rig.detalle(m.position.distanceTo(this.ctx.camera.position) < 90 ? 0 : 1);
  },

  /* ------------------------------------------------------- el rival decide */

  /** Con lo que ve en el campo, ¿conviene darla ahora? Cuanto más hace que la tiene lista, menos exige. */
  _genPiensa(E) {
    if (!E || this.genTraba(E.t) || this.time < E.prox) return; const t = E.t, r = other(t), S = this.soldiers, now = this.time, yo = S.filter((s) => s.alive && s.team === t && !(s.vehicle?.def.fly)), el = S.filter((s) => s.alive && s.team === r && !(s.vehicle?.def.fly)), n = (L, p, R) => { let k = 0; for (const s of L) if (lejos(s.pos, p) < R) k++; return k; };
    const paz = Math.min(3, Math.floor((now - Math.max(E.listo, E.prox)) / 25)), min = (k) => Math.max(1, Math.round(k * Math.min(1, this.size / 14 + 0.25)) - paz), T0 = this.ejer?.[t]?.tickets0 ?? this.tickets[t]; let pos = null, va = false; const mejor = (L, f) => { let b = null, bs = 0; for (const q of L) { const s = f(q); if (s > bs) { bs = s; b = q; } } return b; };
    const mias = this.flags.filter((f) => f.owner === t), otras = this.flags.filter((f) => f.owner !== t && !f.cerrado), va0 = this._cmdOrden(t), O = E.C.o;
    if (va0 === false && paz < 2 && ['barrera', 'avion', 'humo', 'comando', 'carga', 'apagon', 'ojos'].includes(O)) return;      // hay un ataque en marcha: que salga con él
    if (va0) { const f = va0, q = n(el, f, 34); if (O === 'carga' || ((O === 'ojos' || O === 'apagon') && q >= 2)) va = true; else if ((O === 'humo' && q >= 2) || O === 'comando' || ((O === 'barrera' || O === 'avion') && q >= 2 && !n(yo, f, 22))) pos = f; }
    if (!pos && !va)
    switch (E.C.o) {
      case 'barrera': case 'avion': pos = this.blancoObus((E.ojo ??= { pos: this.world.map.bases[t] }), t); if (!pos && paz >= 2) pos = mejor(otras, (f) => (n(yo, f, 26) ? 0 : n(el, f, 22))); break;
      case 'humo': pos = mejor(otras, (f) => (n(yo, f, 70) - n(yo, f, 20) >= min(4) && n(el, f, 30) >= min(2) ? n(yo, f, 70) : 0)); break;
      case 'freno': { const f = mejor(mias, (f) => (n(el, f, 48) >= min(4) ? n(el, f, 48) : 0)); if (f) { const L = el.filter((s) => lejos(s.pos, f) < 48); pos = { x: L.reduce((a, s) => a + s.pos.x, 0) / L.length, z: L.reduce((a, s) => a + s.pos.z, 0) / L.length }; } break; }
      case 'comando': pos = mejor(otras, (f) => (n(yo, f, 60) >= min(3) || n(el, f, 30) <= paz ? 8 + n(yo, f, 60) - n(el, f, 30) : 0)); break;
      case 'carga': va = otras.some((f) => n(yo, f, 45) >= min(5)); break;
      case 'muro': va = mias.some((f) => n(el, f, 42) >= min(4) && n(yo, f, 30) >= min(3)); break;
      case 'refuerzo': va = S.filter((s) => s.team === t && !s.alive).length >= min(7) || this.tickets[t] < T0 * 0.35; break;
      case 'cura': va = S.filter((s) => s.team === t && (s.caido || (s.alive && s.hp < 60))).length >= min(6); break;
      case 'ojos': va = el.filter((s) => n(yo, s.pos, 65) > 0).length >= min(6); break;
      case 'apagon': va = el.filter((s) => n(yo, s.pos, 60) > 0).length >= min(7) || this.vehicles.filter((v) => v.alive && v.team === r && v.driver && !v.def.fija && n(yo, v.pos, 80) > 1).length >= 2; break;
      case 'blindados': va = now > 35 && this.vehicles.filter((v) => v.alive && v.bando === t && v.kind === 'tanque').length < 2; break;
    }
    if (!pos && !va) return; const sg = this.niveles[t].sigma, e = pos ? 2.5 + sg * 90 : 0; if (pos) pos = { x: pos.x + (this.rnd() - 0.5) * 2 * e, z: pos.z + (this.rnd() - 0.5) * 2 * e };
    if (this.ordenGeneral(t, pos, E.b)) E.prox = E.listo + 4 + this.rnd() * (10 + sg * 700); else E.prox = now + 5;
  },
  /** Lo que se le agrega al general cuando entra en batalla. */
  /** ¿Tiene que esperar a los suyos? Un general no abre camino, y un caudillo tampoco: sale con la tropa, pero con tres por delante, y no entra a un punto ajeno hasta que esté limpio. Si nadie pasa en un rato y no hay pelea, sigue. */
  genEspera(b, goal, d) {
    const E = b.caudillo, now = this.time; if (now < (E.miraT ?? 0)) return E.atras; E.miraT = now + 0.4; const f = this.flagById[goal]; E.atras = false; if (!f || f.owner === E.t || (d < 30 && !f.count[other(E.t)] && f.count[E.t] > 1)) { E.paro = null; return false; }
    const N = this.world.nav, mio = N.dist(goal, b.pos.x, b.pos.z), hacen = Math.min(3, Math.floor(this.size / 5)); let n = 0; for (const s of this.soldiers) if (s !== b && s.alive && s.team === E.t && !s.vehicle && lejos(s.pos, b.pos) < 110 && N.dist(goal, s.pos.x, s.pos.z) < mio - 13) n++;
    if (n >= hacen && mio > 27) { E.paro = null; return false; } E.paro ??= now; if (now - E.paro > 22 && b.regenT > 6 && !b.target) { E.paro = now - 14; return false; } return (E.atras = true);
  },
  _genFicha(E) { E.cargas = cargas(E.gen); E.total = E.cargas; E.uso = 0; E.listo = 8; E.prox = 22 + this.rnd() * 26; E.dura = E.gen.ras?.includes('exo') ? 0.23 : 0.33; E.cerca = E.gen.ras?.includes('mando') ? 38 : 24; },
};
