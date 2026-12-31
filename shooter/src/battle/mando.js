import { clamp } from './noise.js';
import { bandos, porBando, deLado } from '../facciones/index.js';
import { aCampo, COSTA } from './ejercito.js';

/**
 * MANDO — lo que se hace con un ejército durante la batalla. Se mezcla con WarSystem.
 *   vidas     cada vehículo que cae se descuenta; cuando no quedan repuestos, no vuelve
 *   fuegos    artillería y cañones de la flota, para los dos bandos; el rival los pide solo
 *   órdenes   a grupos enteros: escuadrones y vehículos. Una orden sirve a varios y se borra cuando nadie la sigue
 */
const FUEGO = { art: { n: 10, r: 12, dano: 170, radio: 8, pausa: [0.3, 0.45], how: 'Artillería', t: 4 }, mar: { n: 13, r: 15, dano: 230, radio: 9.5, pausa: [0.25, 0.45], how: 'Andanada naval', t: 5.5 } };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const _q = { x: 0, z: 0 };
/** Lugares de la base para los vehículos: los tres primeros están siempre libres; los demás se prueban. */
const LUGARES = [[-8, -8], [8, -8], [0, -8], [-16, -8], [16, -8], [-8, -17], [8, -17], [0, -17], [-16, 2], [16, 2]];

export const MANDO = {
  /* --------------------------------------------------------- ejércitos */

  /** Antes de cargar el mapa: qué lleva cada uno y qué obras hay que levantar. Devuelve el plan de obras, o null. */
  _ejerPlan(K, mapa) {
    this.ejer = K?.ejercito ? aCampo(K.ejercito, mapa, K.defiende ?? null) : null; if (!this.ejer) return null;
    const J = this.ejer; for (const t in J) { const o = J[t].obras; J[t].vidas.obus = 2 * o.obus; J[t].vidas.aa = 2 * o.aa; J[t].tickets0 = J[t].tickets; }
    const lado = (l) => J[deLado(l)].obras; return { oeste: lado('oeste'), este: lado('este'), def: K.defiende ? (K.defiende === bandos()[0] ? 'oeste' : 'este') : null };
  },
  /** Vehículos con los que arranca un bando: [[tipo, x, z local, en cola], …]. */
  _ejerVehiculos(t, at) {
    const N = this.world.nav, C = this.ejer[t].campo, L = [], libres = LUGARES.filter(([a, b], i) => i < 3 || [[0, 0], [2, 3.5], [-2, 3.5], [2, -3.5], [-2, -3.5]].every(([dx, dz]) => { const p = at(a + dx, b + dz); return !N.blocked(p[0], p[1]); }));
    for (const k of ['tanque', 'explorador']) for (let i = 0; i < C[k]; i++) { const s = libres.shift(); if (s) L.push([k, ...s]); else { const q = L.find((x) => x[0] === k) ?? L[0]; L.push([k, q[1], q[2], true]); } }
    if (C.nave) L.push(['nave', 0, 19]);
    return L;
  },
  _vivosDe(v) { let n = 0; for (const q of this.vehicles) if (q !== v && !q.prestado && q.alive && q.bando === v.bando && q.kind === v.kind && q.contado === v.contado) n++; return n; },
  _cuenta(v) { return this.ejer && !v.prestado && v.kind !== 'bestia' && (!v.def.fija || v.contado) ? this.ejer[v.bando].vidas : null; },
  /** ¿Hay repuesto para que este vehículo vuelva? */
  hayRepuesto(v) { if (v.prestado || v.kind === 'bestia' || v.blanco) return false; const V = this._cuenta(v); return !V || V[v.kind] > this._vivosDe(v); },
  /** El lugar de la base está ocupado por otro: espera. */
  _ocupadoLugar(v) { return !v.def.fija && this.vehicles.some((q) => q !== v && q.alive && Math.hypot(q.pos.x - v.home[0], q.pos.z - v.home[1]) < 6.5 && Math.abs(q.pos.y - this.world.floor(v.home[0], v.home[1])) < 5); },
  /** Se perdió uno de verdad. */
  pierdeUno(v) {
    v.mando = null; const V = this._cuenta(v); if (!V || !V[v.kind]) return; V[v.kind]--;
    if (!V[v.kind]) this.ctx.events.emit('war:agotado', { team: v.bando, kind: v.kind, name: v.name });
  },
  /** Cómo terminó un bando, en el formato de `bajas()`. */
  parteDe(t) { const J = this.ejer[t]; return { gana: this.over?.winner === t, resto: clamp(this.tickets[t] / J.tickets0, 0, 1), vidas: { ...J.vidas }, defiende: this.cond.defiende === t }; },

  /* ------------------------------------------------------------ fuegos */

  _fuegoInicio(K) {
    this._fuego = []; this._frT = 0;
    this.apoyos = porBando((t) => ({ tiros: this.ejer ? this.ejer[t].art : t === this.me.team ? K?.tiros ?? 0 : 0, mar: this.ejer ? this.ejer[t].mar : 0, listo: 0, prox: 40 + this.rnd() * 35 }));
    for (const t of bandos()) this.apoyos[t].tuvo = this.apoyos[t].tiros + this.apoyos[t].mar > 0;
    const M = this.world.map; this._marYaw = null; if (!COSTA.has(M.id)) return;
    // de dónde vienen los tiros de la flota: el lado del mapa con más agua honda
    let b = 1e9; for (let i = 0; i < 24; i++) { const a = i * 0.2618; let s = 0; for (const [r, d] of [[0.7, 0], [0.85, 0.1], [0.98, 0], [0.98, 0.12], [0.98, -0.12]]) s += this.world.terrain.height(Math.cos(a + d) * M.half * r, Math.sin(a + d) * M.half * r); if (s < b) { b = s; this._marYaw = a; } }
  },
  /** Los fuegos del jugador, o null si no trajo. */
  get apoyo() { const a = this.apoyos?.[this.me.team]; return a?.tuvo ? a : null; },

  /** Pide una andanada. Sin decir cuál, gasta la artillería y después la flota. */
  pideFuego(pos, { team = this.me.team, mar = null, quien = null } = {}) {
    const A = this.apoyos?.[team]; if (!A || this.over || this._fuego.some((F) => F.team === team && !F.bestia && !F.ciudad && !F.gen) || this.time < A.listo) return false;
    mar ??= A.tiros <= 0; if ((mar ? A.mar : A.tiros) <= 0) return false;
    if (mar) A.mar--; else A.tiros--; const T = FUEGO[mar ? 'mar' : 'art'], yo = team === this.me.team;
    if (yo) { this._radioT = -9; this._contesta('artilleria'); }
    this._fuego.push({ T, mar, team, quien: quien ?? (yo ? this.me : null), x: pos.x, z: pos.z, y: this.world.floor(pos.x, pos.z), t: T.t, n: T.n });
    this.ctx.events.emit('war:fuego', { team, mar, x: pos.x, z: pos.z }); return true;
  },
  _fuegoPaso(dt) {
    for (const F of this._fuego) {
      if ((F.t -= dt) > 0) continue; const T = F.T; F.t = T.pausa[0] + this.rnd() * T.pausa[1]; F.n--;
      const a = this.rnd() * 6.283, r = Math.sqrt(this.rnd()) * T.r, A = F.avanza, u = A && (this.rnd() - 0.5) * 2 * A.ancho, w = A && (this.rnd() - 0.5) * 7, x = F.x + (A ? A.x * w - A.z * u : Math.cos(a) * r), z = F.z + (A ? A.z * w + A.x * u : Math.sin(a) * r), B = F.bestia?.v?.pos ?? this.world.map.bases[F.team];
      let dx = F.x - B.x, dz = F.z - B.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (F.mar && this._marYaw != null) { dx = -Math.cos(this._marYaw); dz = -Math.sin(this._marYaw); }
      const k = 1 / Math.hypot(0.42, 1), vy = -k, y = this.world.floor(x, z), h = 130;
      const V = this._fv, W = this._fw; V.set(dx * 0.42 * k, vy, dz * 0.42 * k); W.set(x + (V.x / vy) * h, y + h, z + (V.z / vy) * h);
      const s = T.vel ?? 85; this.launch({ kind: T.cohetes ? 'misil' : 'proyectil', pos: W, dir: V, speed: s, dmg: T.dano, onda: T.colosal ? T.dano : undefined, r: T.radio, team: F.team, owner: F.quien, fuse: 6, how: T.how, caida: this._fp.set(x, y, z), vuelo: h / (-vy * s) });
      if (A) { F.x += A.x * A.paso; F.z += A.z * A.paso; }
      if (F.bestia) { F.bestia.v?.alive && F.bestia.v.dispara(T); if (F.n <= 0) this._bestiaSalva(F.bestia); } else if (F.n <= 0 && !F.ciudad && !F.gen) this.apoyos[F.team].listo = this.time + 7;
    }
    this._fuego = this._fuego.filter((F) => F.n > 0);
  },
  /** El rival (y el aliado, si no hay jugador) gasta lo suyo donde ve gente junta o un punto que está por perder. */
  _fuegoRival(dt) {
    if ((this._frT -= dt) > 0 || this.over) return; this._frT = 1.5;
    for (const t of bandos()) {
      const A = this.apoyos[t]; if (A.tiros + A.mar <= 0 || this.time < A.prox || (this.esc && t === this.me.team)) continue;
      const B = this.world.map.bases[t], C = this.cmd?.[t], b = C && this.time > C.mudo ? this._cmdFuego(C, A) : this.blancoObus((A.ojo ??= { pos: { x: B.x, z: B.z } }), t); if (!b) continue;
      const e = 4 + this.niveles[t].sigma * 130, quien = this.soldiers.find((s) => s.team === t && s.alive) ?? null;
      if (this.pideFuego({ x: b.x + (this.rnd() - 0.5) * 2 * e, z: b.z + (this.rnd() - 0.5) * 2 * e }, { team: t, quien })) A.prox = this.time + 26 + this.rnd() * 34;
    }
  },

  /* ----------------------------------------------------------- órdenes */

  _mandoInicio() { this._mandos = []; this._ordN = 0; this._ordT = 0; },
  /** Todo lo que se puede mandar: los escuadrones y los vehículos con motor del bando. */
  grupos(t = this.me.team) {
    const L = []; let n = 0; const cu = {};
    for (const sq of this.squads) {
      if (sq.team !== t) continue; n++; const V = sq.members.filter((m) => m.alive), pie = V.filter((m) => !m.vehicle || m.vehicle.def.fija), D = pie.length ? pie : V;
      let x = 0, z = 0; for (const m of D) { x += m.pos.x / D.length; z += m.pos.z / D.length; }
      L.push({ id: 'e' + n, k: 'esc', n, sq, nombre: sq.nombre ?? (sq.mia ? 'Tu escuadrón' : `${n}.º escuadrón`), mia: !!sq.mia, vivos: V.length, total: sq.members.length, hay: D.length > 0, x, z });
    }
    for (const v of this.vehicles) {
      if (v.team !== t || v.def.fija || v.agotado || v.sola || v.fuera || (!v.alive && (v.prestado || v.kind === 'bestia')) || v === this.me.vehicle || v.driver?.isPlayer || (!v.alive && !this.hayRepuesto(v))) continue; cu[v.kind] = (cu[v.kind] ?? 0) + 1;
      L.push({ id: 'v' + v.id, k: v.kind, n: cu[v.kind], v, nombre: v.name, vivos: v.alive ? 1 : 0, total: 1, hay: v.alive, vida: v.hp / v.def.hp, vacio: !v.driver, x: v.pos.x, z: v.pos.z });
    }
    for (const g of L) { if (g.v && cu[g.k] > 1) g.nombre += ' ' + g.n; g.orden = g.mia ? g.sq.orden : (g.sq ?? g.v).mando ?? null; }
    return L;
  },
  /** Qué está haciendo un grupo, en palabras. */
  ordenEnPalabras(g) {
    const o = g.orden, t = this.me.team; if (!g.hay) return g.v ? (g.v.cola ? 'Espera lugar en la base' : 'En camino uno nuevo') : 'Esperan para volver';
    if (!o || o.tipo === 'libre') return g.vacio ? 'Sin tripulación' : this._cmdPalabras(g) ?? 'Por su cuenta'; const falta = g.vacio ? ' (espera tripulación)' : '';
    return ({ sigue: 'Con vos', sube: 'Suben a un vehículo', aca: ((q) => (q && dist(q, g) > 18 ? 'Va adonde marcaste' : 'Mantiene la posición'))(this.flagById[g.mia ? 'ord' : o.campo]) }[o.tipo] ?? (o.tipo === 'punto' ? `${o.f.owner === t ? 'Defiende' : 'Va a tomar'} ${o.f.name}` : `Ataca: ${o.blanco.name}`)) + falta;
  },
  /** Orden desde el mapa a uno o más grupos. tipo: punto { f } · aca { pos } · ataca { blanco } · libre · sigue (solo tu escuadrón). */
  mandar(gs, tipo, o = {}) {
    gs = gs.filter((g) => g.sq || !g.v.agotado); if (!gs.length || this.over) return 0;
    const mio = gs.find((g) => g.mia), otros = gs.filter((g) => !g.mia);
    if (mio) this.ordenar(tipo, tipo === 'aca' ? { pos: { ...o.pos } } : o);
    if (!otros.length || tipo === 'sigue') return mio ? 1 : 0;
    let M = null;
    if (tipo !== 'libre') {
      M = { tipo, ...o, t: this.time, campo: tipo === 'punto' ? o.f.id : 'm' + ++this._ordN };
      if (tipo !== 'punto') {
        const p = tipo === 'aca' ? o.pos : o.blanco.pos; _q.x = p.x; _q.z = p.z; if (this.world.nav.blocked(_q.x, _q.z)) this.world.nav.libreCerca(this.me.team, _q.x, _q.z, 8, _q);
        this.flagById[M.campo] = { id: M.campo, name: 'ahí', x: _q.x, z: _q.z, y: this.world.floor(_q.x, _q.z), owner: tipo === 'aca' ? this.me.team : null, count: porBando(0), propio: true };
        if (tipo === 'ataca') o.blanco.spotted = Math.max(o.blanco.spotted ?? 0, this.time + 6);
      }
      this._mandos.push(M);
    }
    for (const g of otros) { const w = g.sq ?? g.v; w.mando = M; if (g.sq) { g.sq.until = 0; if (!g.sq.mia) this.assignGoal(g.sq); g.sq.blanco = tipo === 'ataca' ? o.blanco : null; for (const m of g.sq.members) { m.cub = m.quiere = null; m.puestoT = Math.max(m.puestoT ?? 0, this.time + 4); m.wander.t = 0; m.cubT = this.time + 0.6; } } }
    if (M && tipo !== 'punto') this._campoMando(M);
    if (!mio) this._contesta(tipo === 'punto' && o.f.owner === this.me.team ? 'defiende' : tipo, tipo === 'punto' ? o.f.name : tipo === 'ataca' ? o.blanco.name : '', otros.map((g) => g.sq?.members.find((m) => m.alive) ?? g.v?.driver).find((s) => s?.isBot) ?? null);
    return gs.length;
  },
  /** Camino hacia una orden que no es un punto del mapa: hasta donde están los que la siguen, y hasta la base. */
  _campoMando(M) {
    const O = this.flagById[M.campo], B = this.world.map.bases[this.me.team], Q = [{ x: B.x, z: B.z }]; let motor = false;
    for (const s of this.squads) if (s.mando === M) for (const m of s.members) if (m.alive) { Q.push(m.pos); if (m.vehicle && !m.vehicle.def.fija && !m.vehicle.def.fly) motor = true; }
    for (const v of this.vehicles) if (v.mando === M) { if (!v.def.fly) motor = true; if (v.alive) Q.push(v.pos); }
    this.world.nav.campoHasta(M.campo, O.x, O.z, Q, 20, motor); M.motor = motor; O.fx = O.x; O.fz = O.z; M.prox = this.time + 1.2;
  },
  /** Un tanque o un avión parado no sirve: al que está vacío se le sube el que ande cerca sin nada que hacer. En el bando del jugador espera un rato, por si lo quiere él. */
  _dotacion(dt) {
    if ((this._dotT = (this._dotT ?? 0) - dt) > 0 || this.over || this.sab) return; this._dotT = 1.1;
    for (const v of this.vehicles) {
      if ((v.kind !== 'tanque' && !v.def.avion) || !v.alive || v.driver || v.sola || v.fuera || v.hp < v.def.hp * 0.2 || (v.solo ?? 0) < 0 || v.age < (this.esc && v.team === this.me.team ? 14 : 2) || !this._enTierra(v)) continue;
      if (this.soldiers.some((s) => s.subeA === v && s.alive)) continue; let b = null, bd = 60;
      for (const s of this.soldiers) { if (!s.isBot || !s.alive || s.team !== v.team || s.vehicle || s.unico || s.caudillo || s.tarea || s.subeA || (s.squad.mia && s.squad.orden.tipo !== 'libre') || (s.target && s.lostT < 1)) continue; const d = dist(s.pos, v.pos); if (d < bd) { bd = d; b = s; } }
      if (b) { b.subeA = v; b.subeFin = this.time + 16; }
    }
  },
  _mandoPaso(dt) {
    if (!this._mandos.length || (this._ordT -= dt) > 0) return; this._ordT = 0.4;
    const N = this.world.nav, borra = (M) => { if (M.tipo !== 'punto') { delete this.flagById[M.campo]; delete N.fields[M.campo]; delete N.vfields[M.campo]; } };
    this._mandos = this._mandos.filter((M) => {
      const S = this.squads.filter((s) => s.mando === M), V = this.vehicles.filter((v) => v.mando === M);
      if (M.tipo === 'ataca' && !M.blanco.alive) { for (const x of [...S, ...V]) { x.mando = null; if (x.members) { x.blanco = null; x.goal = null; x.until = 0; } } borra(M); this.ctx.events.emit('war:note', { text: 'Blanco destruido', who: M.blanco.name }); return false; }
      if (!S.length && !V.length) { borra(M); return false; }
      // al que está vacío y tiene una orden, se le sube el que ande más cerca sin nada que hacer
      for (const v of V) if (v.alive && !v.driver && !v.def.avion && this._enTierra(v)) { let b = null, bd = 50; for (const s of this.soldiers) { if (!s.isBot || !s.alive || s.team !== v.team || s.vehicle || s.caudillo || s.squad.mia || s.subeA || (s.target && s.lostT < 1)) continue; const d = dist(s.pos, v.pos); if (d < bd) { bd = d; b = s; } } if (b && !this.soldiers.some((s) => s.subeA === v && s.alive)) { b.subeA = v; b.subeFin = this.time + 16; } }
      if (M.tipo === 'punto') return true;
      const O = this.flagById[M.campo];
      if (M.tipo === 'ataca') { const b = M.blanco, ve = b.spotted > this.time || this.soldiers.some((s) => s.isBot && s.target === b && s.visible); if (ve) { O.x = b.pos.x; O.z = b.pos.z; O.y = this.world.floor(b.pos.x, b.pos.z); } }
      const motor = V.some((v) => !v.def.fly) || S.some((s) => s.members.some((m) => m.alive && m.vehicle && !m.asiento && !m.vehicle.def.fija && !m.vehicle.def.fly));
      if (this.time > (M.prox ?? 0) && ((motor && !M.motor) || Math.hypot(O.x - O.fx, O.z - O.fz) > 5 || S.some((s) => s.members.some((m) => m.alive && !m.vehicle && N.dist(M.campo, m.pos.x, m.pos.z) > 1e8 && !N.blocked(m.pos.x, m.pos.z))))) this._campoMando(M);
      return true;
    });
  },
};
