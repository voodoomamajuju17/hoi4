import * as THREE from 'three';
import { paracaidas } from './bestias.js';
import { clamp, clamp01 } from './noise.js';
import { FACCIONES, bandos, other, porBando } from '../facciones/index.js';
import { refuerza } from '../facciones/derivar.js';
import { ARSENAL, CLASE_ARMAS, componer, nombreArma } from './arsenal.js';

/**
 * MISIONES — una batalla con órdenes, paso por paso (`cond.mision`). La usa el Modo carrera. Pasos posibles:
 *   tomar     { flags }              los puntos abiertos; cuando son nuestros quedan cerrados y se abre lo que sigue
 *   volar     { que, n, cerca }      cañones de verdad que no vuelven: con una carga (E), o a cohetazos
 *   aguantar  { flags, seg }         el reloj corre mientras quede un punto nuestro
 *   romper    { que, n }             tantos vehículos del otro lado
 *   cazar     { }                    el oficial enemigo
 * Se pierde sin refuerzos, o si se pierde lo que había que aguantar. No hay desgaste por puntos. El estado vive en `war.mis`.
 * También acá: los caídos se revisan (plata, balas y el arma) y las balas son contadas. Se mezcla con WarSystem.
 */
export const MIS = { planta: 3.2, bot: 9, mecha: 6, asegura: 30, firme: 14, hueco: 45, revisa: 0.7, ola: 18, detras: 42 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = { x: 0, z: 0 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const COSA = { obus: ['el cañón', 'cañones'], aa: ['el antiaéreo', 'antiaéreos'], mg: ['la ametralladora', 'ametralladoras'], tanque: ['el tanque', 'tanques'], explorador: ['el explorador', 'exploradores'] };
export const cosas = (k, n) => (n === 1 ? COSA[k][0] : `${n} ${COSA[k][1]}`);

export const MISION = {
  /** Lo que hay que construir de más para los pasos de volar. */
  _misPlan(K, plan) { const V = (K?.mision?.pasos ?? []).filter((p) => p.tipo === 'volar'); if (plan && V.length) plan.blancos = V.map((p) => ({ kind: p.que, n: p.n, cerca: p.cerca })); return plan; },

  _misInicio() {
    this._misSuelta(); const D = this.cond?.mision; if (!D) return; const A = this.me.team, Q = other(A);
    const S = (this.mis = { D, A, Q, i: -1, P: null, t0: 0, k: 0, sitios: [], rotos: {}, plata: 0, revisados: 0, volo: 0, firme: 0, solo: 0, ordenT: 0, restos: [], g: new THREE.Group() });
    this.group.add(S.g);
    // cada punto arranca con el dueño que le toca según el primer paso que lo nombra
    const dueno = {}; for (const p of D.pasos) for (const f of p.flags ?? []) dueno[f] ??= p.tipo === 'aguantar' ? A : Q;
    for (const f of this.flags) { f.cerrado = true; f.oculto = !(f.id in dueno) && !D.todos; f.group.visible = !f.oculto; const t = D.duenos?.[f.id] ?? dueno[f.id]; if (t) this._ponDueno(f, t); f.firme = 0; }
    if (D.tickets) Object.assign(this.tickets, { [A]: D.tickets[0], [Q]: D.tickets[1] }); S.T0 = { ...this.tickets };
    // los blancos: primero los que se pusieron para esto, después los que ya estaban en el mapa
    const B = this.world.map.bases[Q];
    D.pasos.forEach((p, i) => {
      if (p.tipo !== 'volar') return; const pre = this.vehicles.filter((v) => v.def.fija && v.kind === p.que && !v.blanco && dist(v.pos, B) > (B.r ?? 34) + 4), F = (p.cerca ?? []).map((id) => this.flagById[id]).filter(Boolean), lejos = (v) => (F.length ? Math.min(...F.map((f) => dist(f, v.pos))) : 0);
      const L = [...pre.filter((v) => v.puesto), ...pre.filter((v) => !v.puesto).sort((a, b) => lejos(a) - lejos(b))].slice(0, p.n);
      L.forEach((v, k) => {
        v.blanco = p; v.hp = v.def.hp * (this.blancoDura = 1.25); const id = `b${i}${k}`, s = Math.sin(v.home[2]), c = Math.cos(v.home[2]), d = v.def.hz + 0.9; _q.x = v.pos.x + s * d; _q.z = v.pos.z + c * d;
        const N = this.world.nav; if (N.blocked(_q.x, _q.z) || N.dist(A, _q.x, _q.z) > 1e8) N.libreCerca(A, v.pos.x, v.pos.z, 8, _q);
        S.sitios.push({ id, v, paso: i, x: v.pos.x, z: v.pos.z, y: v.pos.y, px: _q.x, pz: _q.z, k: 0, quien: null, vivo: 0, carga: 0, hecho: false });
        this.flagById[id] = { id, name: v.name, x: _q.x, z: _q.z, y: v.pos.y, owner: Q, count: porBando(0), sitio: true }; N.campo(id, _q.x, _q.z);
      });
      p.hay = L.length;
    });
    for (const q of this.squads) q.until = 0;
    // el que te enseña: va en tu escuadrón y aguanta más que los otros
    if (D.guia) { const g = this.squads.find((q) => q.members.includes(this.me))?.members.find((m) => m.isBot); if (g) { g.name = D.guia.n ?? D.guia; g.dura = 0.55; g.vet = 3; S.guia = g; } }
    S.cuida = D.pasos.some((p) => p.tipo === 'cazar') ? Q : null;          // el oficial que hay que cazar no sale hasta que te lo encargan
    this._misAbre(0);
  },
  _misSuelta() { const S = this.mis; if (!S) return; S.g.removeFromParent(); for (const c of [...(S.copas ?? []).map((o) => o.c), ...(S.pila ?? [])]) { c.removeFromParent(); c.userData.suelta?.(); } for (const o of S.copas ?? []) o.s.postura = null; this.mis = null; },
  _misAvisa(que, o = {}) { this.ctx.events.emit('war:mision', { que, ...o }); },

  _misAbre(i) {
    const S = this.mis, P = (S.P = S.D.pasos[i]); S.i = i; if (P?.tipo === 'cazar') S.cuida = null; S.t0 = this.time; S.k = 0; S.solo = S.firme = 0; if (!P) return this._misFin(S.A, 'cumplida');
    for (const f of this.flags) { const va = P.flags?.includes(f.id); f.cerrado = !va; f.firme = 0; }
    if (P.tipo === 'aguantar') { S.resta = P.seg; S.sin = 0; S.ola = P.ola ?? 40; S.olas = 0; }
    if (P.flags?.length) S.ult = P.flags;
    // los que hay que romper llegan ahora, aunque ya les hayan roto otros
    if (P.tipo === 'romper') { S.desde = S.rotos[P.que] ?? 0; const V = this.ejer?.[S.Q].vidas, L = this.vehicles.filter((v) => v.bando === S.Q && v.kind === P.que && !v.def.fija && !v.prestado); if (V) V[P.que] = Math.max(V[P.que] ?? 0, P.n); if (!L.length) P.n = 0; for (const v of L) if (!v.alive) { v.agotado = false; v.dead = v.def.respawn + 1; } }
    if (P.suma) { refuerza(this, S.A, P.suma[0]); refuerza(this, S.Q, P.suma[1] ?? 0); }
    for (const q of this.squads) q.until = Math.min(q.until, this.time + this.rnd() * 1.5);
    this._misAvisa('paso', { i, P }); if (i) this.sound('bocina', null);
  },
  _misFin(quien, motivo) {
    if (this.over) return; const S = this.mis; for (const f of this.flags) f.cerrado = true;
    this.over = { winner: quien, time: this.time, motivo, paso: S.i, mision: true }; this.ctx.events.emit('war:end', this.over);
  },
  /** Los blancos del paso abierto que siguen en pie. */
  _misBlancos() { const S = this.mis; return S?.P?.tipo === 'volar' ? S.sitios.filter((o) => o.paso === S.i && !o.hecho) : []; },

  _misPaso(dt) {
    const S = this.mis; if (!S) return; for (const o of S.sitios) this._misSitio(o, dt); this._misRestos(dt); this._misCopas(dt); if (this.over) return; const P = S.P, A = S.A;
    if (P.tipo === 'tomar') {
      const L = P.flags.map((id) => this.flagById[id]); S.k = L.reduce((n, f) => n + (f.owner === A ? 1 : clamp01(((A === bandos()[0] ? f.prog : -f.prog) + 1) / 2) * 0.9), 0) / L.length;
      if (L.length > 1) for (const f of L) { if (f.cerrado) continue; f.firme = f.owner !== A ? 0 : f.firme + (f.contested || f.count[S.Q] > 0 ? 0 : dt); if (f.firme >= MIS.asegura) { f.cerrado = true; this._misAvisa('seguro', { punto: f }); } }
      // con todo tomado hay que quedarse un rato: recién ahí se da por asegurado
      if (L.every((f) => f.owner === A)) { if (!L.some((f) => !f.cerrado && f.contested) && (S.firme += dt) >= MIS.firme) return this._misAbre(S.i + 1); S.k = 0.9 + 0.1 * clamp01(S.firme / MIS.firme); } else S.firme = 0;
    } else if (P.tipo === 'volar') {
      const L = S.sitios.filter((o) => o.paso === S.i), n = L.filter((o) => o.hecho).length; S.k = L.length ? (n + L.reduce((a, o) => a + (o.hecho ? 0 : o.k * 0.8), 0)) / L.length : 1; if (n >= L.length) return this._misAbre(S.i + 1);
    } else if (P.tipo === 'aguantar') {
      const mios = P.flags.filter((id) => this.flagById[id].owner === A).length; S.k = 1 - S.resta / P.seg;
      if (mios) { S.resta -= dt; S.sin = Math.max(0, S.sin - dt * 0.5); if (S.resta <= 0) return this._misAbre(S.i + 1); }
      else { if (!S.sin) this._misAvisa('perdido'); S.sin += dt; if (S.sin >= MIS.hueco) return this._misFin(S.Q, 'posicion'); }
      if ((S.ola -= dt) < 0) { S.ola = P.ola ?? 40; S.olas++; for (const s of this.soldiers) if (!s.alive && s.team === S.Q && s.isBot && !s.unico && !s.caido) s.respawnT = Math.min(s.respawnT, 1 + this.rnd() * 2); this._misAvisa('ola', { n: S.olas }); if (P.fuego) this._misTira(P); }
    } else if (P.tipo === 'romper') { const n = (S.rotos[P.que] ?? 0) - S.desde; S.k = clamp01(n / P.n); if (n >= P.n) return this._misAbre(S.i + 1); }
    else if (P.tipo === 'cazar') { const E = this.caudillos?.[S.Q]; S.k = !E || !E.vivo ? 1 : clamp01(1 - E.b.hp / 100); if (S.k >= 1) return this._misAbre(S.i + 1); }
    if (S.D.tope && this.time > S.D.tope) this._misFin(S.Q, 'tarde');
    if ((S.ordenT -= dt) < 0) { S.ordenT = 0.5; this._misOrdenes(); }
  },
  /** Artillería del otro lado sobre lo que se defiende. */
  _misTira(P) { const f = this.flagById[P.flags[(this.rnd() * P.flags.length) | 0]], a = this.rnd() * 6.283, r = 6 + this.rnd() * 14, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, X = { t: 4, n: P.fuego, r: 13, dano: 150, radio: 7.5, pausa: [0.3, 0.5], how: 'Artillería' }; this._fuego.push({ T: X, mar: false, team: this.mis.Q, quien: null, x, z, y: this.world.floor(x, z), t: X.t, n: X.n }); this._misAvisa('fuego', { x, z }); },

  /* ------------------------------------------------------------- blancos */

  _misSitio(o, dt) {
    if (o.hecho) return; const S = this.mis;
    if (!o.v.alive) { o.hecho = true; o.carga = 0; S.volo++; this.flagById[o.id].owner = S.A; for (const q of this.squads) q.until = Math.min(q.until, this.time + this.rnd()); this._misAvisa('volado', { o, faltan: this._misBlancos().length }); return; }
    if (o.carga > 0) {
      o.carga -= dt; if ((o.pi = (o.pi ?? 0) - dt) < 0) { o.pi = clamp(o.carga * 0.12, 0.08, 0.6); this.sound('pitido', _v.set(o.x, o.y + 1, o.z)); }
      if (o.carga <= 0) { o.carga = 0; _v.set(o.x, o.y + 0.8, o.z); const por = o.puso; this.explode(_v.clone(), 8, 170, por, S.A, { how: 'Carga explosiva' }); if (o.v.alive) o.v.damage(99999, por, 'Carga explosiva'); }
      return;
    }
    if ((o.vivo -= dt) < 0) { o.quien = null; o.k = Math.max(0, o.k - dt * 0.12); }
  },
  /** Alguien pone la carga. Hay que llamarla en cada paso. */
  _misHacer(s, id, dt) {
    const S = this.mis, o = S.sitios.find((q) => q.id === id); if (!o || o.hecho || o.carga > 0 || o.paso !== S.i || this.over || s.team !== S.A) return false; if (o.quien && o.quien !== s && o.vivo > 0) return false;
    o.quien = s; o.vivo = 0.2; o.k += dt / (s.isPlayer ? MIS.planta : MIS.bot); if ((o.tic = (o.tic ?? 0) - dt) < 0) { o.tic = 0.5; this.sound('tecla', s.pos, s.isPlayer); } if (o.k < 1) return true;
    o.k = 0; o.carga = MIS.mecha; o.puso = s; o.quien = null; s.score += 250; if (s.isPlayer) { S.mias = (S.mias ?? 0) + 1; this.note('Carga puesta: alejate', '+250'); } this._misAvisa('puesta', { o, quien: s }); return true;
  },
  _misOrdenes() {
    const S = this.mis, ya = new Set(), L = this._misBlancos();
    if (L.length) {
      const nav = this.world.nav, me = this.me, B = this.soldiers.filter((s) => s.isBot && s.alive && s.team === S.A && !s.vehicle && !s.caido); S.solo = L.some((o) => me.alive && dist(me.pos, o) < 34) ? 0 : S.solo + 0.5;
      // al jugador le dejan ponerla; si anda en otra cosa, se arreglan solos
      if (S.solo > 6) for (const o of L) { if (o.carga > 0) continue; const c = B.filter((s) => !ya.has(s)).map((s) => [nav.dist(o.id, s.pos.x, s.pos.z) - (s.tarea?.campo === o.id ? 8 : 0), s]).filter((q) => q[0] < 46).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!c) continue; ya.add(c); const t = { tipo: 'sitio', campo: o.id, x: o.px, z: o.pz, ya: o.k > 0.5 }; if (c.tarea?.campo === o.id) Object.assign(c.tarea, t); else { c.tarea = t; c.cub = null; } }
      // con la mecha prendida nadie se queda al lado
      for (const o of L) if (o.carga > 0) for (const s of B) if (dist(s.pos, o) < 11 && !s.salto) s.supr = 0;
    }
    for (const s of this.soldiers) if (s.tarea?.tipo === 'sitio' && !ya.has(s)) s.tarea = null;
  },

  /** Objetivo de cada escuadrón: lo que pide el paso. */
  _metaMis(sq) {
    const S = this.mis, P = S.P, t = sq.team, yo = t === S.A, nav = this.world.nav, m = sq.members.find((s) => s.alive), { x, z } = m?.pos ?? this.world.map.bases[t], mios = this.squads.filter((q) => q.team === t), i = mios.indexOf(sq);
    let L = P?.tipo === 'volar' ? this._misBlancos().map((o) => this.flagById[o.id]) : (P?.flags ?? []).map((id) => this.flagById[id]).filter((f) => !f.cerrado); let b = null, bs = -1e9;
    if (P?.tipo === 'romper') { const v = yo && this.vehicles.filter((q) => q.bando === S.Q && q.kind === P.que && q.alive && q.driver).sort((a, b) => Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z))[0]; L = (S.ult ?? []).map((id) => this.flagById[id]); if (v) L = [this.flags.filter((f) => !f.oculto).sort((a, b) => dist(a, v.pos) - dist(b, v.pos))[0], ...L]; }
    if (!L.length) L = this.flags.filter((f) => !f.oculto); if (!L.length) L = this.flags;
    for (const f of L) { const s = (f.owner !== t ? 50 : f.contested || f.count[other(t)] > 0 ? 48 : yo ? 0 : 6) - Math.min(nav.dist(f.id, x, z), 600) * 0.15 - mios.filter((q) => q !== sq && q.goal === f.id).length * 26 + this.rnd() * 26; if (s > bs) { bs = s; b = f.id; } }
    // en defensa no se amontonan todos: uno de cada cuatro cuida lo que viene después
    if (!yo && P && P.tipo !== 'aguantar' && i % 4 === 3) { const sig = S.D.pasos.slice(S.i + 1).find((p) => p.flags?.length); if (sig) b = sig.flags[0]; }
    sq.goal = b ?? this.flags[0].id; sq.until = this.time + 9 + this.rnd() * 8; const r = this.rnd(); sq.ruta = r < 0.36 ? 'n' : r < 0.72 ? 's' : null;
  },
  /** Donde se entró saltando, los refuerzos también caen del cielo: a tiro de fusil de lo que hay que tomar, del lado por el que se entró. */
  _misZona(p, id) {
    const S = this.mis, P = S.P, f = this.flagById[id] ?? this.flagById[P.flags?.[0]] ?? this._misBlancos().map((o) => this.flagById[o.id])[0] ?? this.flags[0], E = this.cond.salida ?? this.world.map.bases[S.A], d = Math.hypot(E.x - f.x, E.z - f.z) || 1, r = P?.tipo === 'aguantar' ? 34 : 78, k = Math.min(1, r / d), N = this.world.nav;
    return N.libreCerca(S.A, f.x + (E.x - f.x) * k, f.z + (E.z - f.z) * k, 18, p) ? p : null;
  },
  /** Un lugar libre a menos de `r` metros, para que no caigan todos en el mismo metro. */
  _misCerca(p, r) { const N = this.world.nav, t = this.mis.A, { x, z } = p, d0 = N.dist(t, x, z); for (let i = 0; i < 24; i++) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * r, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!N.blocked(u, v) && Math.abs(N.dist(t, u, v) - d0) < r * 2.5) { p.x = u; p.z = v; return; } } },
  _misSalta(b, G) {
    const S = this.mis, p = { x: 0, z: 0 }; if (!S?.D.salta || b.team !== S.A || !this._misZona(p, G?.id)) return false; this._misCerca(p, 13);
    b.spawn(p.x, p.z, G ? Math.atan2(-(G.x - p.x), -(G.z - p.z)) : 0); b.cuelga = 16 + this.rnd() * 9; b.pos.y += b.cuelga; b.postura = [0.96, 0.2, 0.12]; this._misCopa(b); return true;
  },
  /** La tela que lleva encima; al tocar el piso se desinfla y vuelve a la pila. */
  _misCopa(s) { const S = this.mis, c = (S.pila ??= []).pop() ?? paracaidas(S.copas?.length % 2 ? 0x4c5638 : 0x6b5f42); this.group.add(c); (S.copas ??= []).push({ c, s, t: 0, k: s.isPlayer ? 0.72 : 0.62 }); },
  _misCopas(dt) {
    const S = this.mis; if (!S.copas?.length) return;
    S.copas = S.copas.filter((o) => {
      const { c, s, k } = o, va = !o.t && s.alive && (s.isPlayer ? s.chute : s.cuelga > 0);
      if (va) { if (s.isPlayer) c.position.copy(this.ctx.camera.position).y -= 1.2; else { c.position.copy(s.pos).y += 0.2; c.rotation.y = s.yaw; } c.scale.setScalar(k); return true; }
      if (!o.t && !s.isPlayer) s.postura = null; o.t += dt; const u = Math.min(1, o.t / 1.6); c.scale.set(k * (1 + u * 0.3), k * (1 - u * 0.93), k * (1 + u * 0.3)); if (o.t < 7) return true; c.removeFromParent(); S.pila.push(c); return false;
    });
  },
  /** Los que defienden una posición vuelven por atrás, cerca; no caminan desde la base. */
  _misVuelve(b, G, p) {
    const S = this.mis; if (S?.P?.tipo !== 'aguantar' || b.team !== S.A) return false; const f = this.flagById[S.P.flags.includes(G.id) ? G.id : S.P.flags[0]], B = this.world.map.bases[S.A], d = Math.hypot(B.x - f.x, B.z - f.z), k = Math.min(1, MIS.detras / d); return !!this.world.nav.libreCerca(S.A, f.x + (B.x - f.x) * k, f.z + (B.z - f.z) * k, 16, p);
  },
  /** El que ataca una posición llega de a tandas. */
  _misOla(s) { const S = this.mis; if (S.P?.tipo === 'aguantar' && s.team === S.Q && s.isBot) s.respawnT = Math.ceil((this.time + s.respawnT) / MIS.ola) * MIS.ola - this.time + this.rnd() * 1.4; },

  /* ------------------------------------------------- revisar a los caídos */

  _misCayo(t, by) {
    const S = this.mis; if (!S?.D.botin || t.team !== S.Q || !t.isBot || t.vehicle || S.restos.length > 26 && !S.restos.shift()?.m.removeFromParent()) return;
    const y = this.world.floor(t.pos.x, t.pos.z), cls = CLASE_ARMAS[t.cls] ? t.cls : 'asalto', m = new THREE.Mesh((MISION._geoM ??= mochila()), this.world.mat(FACCIONES[S.Q].caja[0])); m.position.set(t.pos.x + 0.5, y, t.pos.z + 0.25); m.rotation.y = this.rnd() * 6.28; m.castShadow = true; S.g.add(m);
    S.restos.push({ x: t.pos.x + 0.5, z: t.pos.z + 0.25, y, t: 75, m, cls, arma: CLASE_ARMAS[cls].p[0], de: S.Q, plata: Math.round((S.D.botin.plata ?? 6) * (0.6 + this.rnd() * 0.9) * (t.caudillo ? 12 : 1)), visto: false, mio: by?.isPlayer });
  },
  _misRestos(dt) { const S = this.mis, cam = this.ctx.camera.position; for (let i = S.restos.length - 1; i >= 0; i--) { const r = S.restos[i]; if ((r.t -= dt) < 0 || r.fin) { r.m.removeFromParent(); S.restos.splice(i, 1); } else r.m.visible = Math.hypot(r.x - cam.x, r.z - cam.z) < 70; } },
  _misRevisa(r) {
    const S = this.mis, E = this.cond.equipo, L = []; r.visto = true; S.revisados++; S.plata += r.plata; L.push(`$${r.plata}`);
    const mas = (b, n) => { const s = this.weapons.states.get(b); if (!s) return; const q = Math.min(n * s.def.magSize, Math.max(0, s.def.reserve - s.reserve)); if (q > 0) { s.reserve += q; L.push(`${q} balas de ${b === 'pistol' ? 'pistola' : nombreArma(S.A, E?.ids?.[b] ?? b)}`); } };
    if (this.weapons.loadout.includes(ARSENAL[r.arma].base)) mas(ARSENAL[r.arma].base, 2); else if (this.weapons.loadout.includes('pistol')) mas('pistol', 1);
    if (this.me.nades < (this.me.nadesMax ?? 2) && this.rnd() < 0.3) { this.me.nades++; L.push('una granada'); }
    this.audio.play?.('impact', _v.set(r.x, r.y + 0.3, r.z), { surface: 'cloth', energy: 0.4 }); this.note(L.join(', '), ''); if (E && this._misPeor(r)) { this._misToma(r); return; } if (!E || E.arma === r.arma) r.fin = true;
  },
  /** Sin arma larga, la primera que aparece se agarra sola. */
  _misPeor() { const E = this.cond.equipo; return !E.arma; },
  _misToma(r) {
    const E = this.cond.equipo, b = ARSENAL[r.arma].base, antes = E.arma && { id: E.arma, de: E.de }; this._guardaBalas();
    E.arma = r.arma; E.de = r.de; E.cls = Object.keys(CLASE_ARMAS).find((c) => CLASE_ARMAS[c].p.includes(r.arma)); const d = componer(r.arma, {}, r.de); d.de = r.de; E.ids = { ...E.ids, [b]: r.arma }; if (antes) { const x = ARSENAL[antes.id].base; if (x !== b) { delete E.defs[x]; delete E.balas[x]; } }
    E.defs[b] = d; E.slots = [b, ...E.slots.filter((s) => ['pistol', 'launcher'].includes(s))]; E.balas[b] = d.magSize * 2; this.me.cls = E.cls; E.botin = [...(E.botin ?? []).filter((x) => x.id !== r.arma || x.de !== r.de), { id: r.arma, de: r.de }];
    this._equipar(E.cls, true); if (antes) { r.arma = antes.id; r.de = antes.de; r.t = 75; } else r.fin = true; this.note(`Ahora llevás: ${d.label}`, ''); this._misAvisa('arma', { id: E.arma, de: E.de });
  },

  /* ------------------------------------------------------ balas contadas */

  _ponBalas() {
    const E = this.cond?.equipo; if (!E) return; for (const b of E.slots) { const s = this.weapons.states.get(b); if (!s) continue; let n = Math.max(0, E.balas[b] ?? 0); if (s.def.launch) { s.mag = 0; s.chambered = n > 0; s.reserve = Math.min(s.def.reserve, Math.max(0, n - 1)); continue; } s.mag = Math.min(n, s.def.magSize); s.chambered = s.mag > 0; s.reserve = Math.min(s.def.reserve, n - s.mag); }
  },
  _guardaBalas() { const E = this.cond?.equipo; if (!E) return; for (const b of E.slots) { const s = this.weapons.states.get(b); if (s) E.balas[b] = s.def.launch ? (s.chambered ? 1 : 0) + s.reserve : s.mag + s.reserve; } E.nades = this.me.nades; E.humos = this.me.humos; },
  /** Al volver a salir, por lo menos un cargador. */
  _repartoBalas() { const E = this.cond?.equipo; if (!E) return; for (const b of E.slots) { const m = E.defs[b]?.magSize ?? 1; if (!E.defs[b]?.launch) E.balas[b] = Math.max(E.balas[b] ?? 0, m); } },

  /* ------------------------------------------------------------- jugador */

  accionMis() {
    const S = this.mis, m = this.me; if (!S || this.over || !m.alive || m.vehicle) return null;
    for (const o of this._misBlancos()) if (!(o.carga > 0) && Math.hypot(m.pos.x - o.x, m.pos.z - o.z) < o.v.def.hz + 2.1 && Math.abs(m.pos.y - o.y) < 2.2) return { tipo: 'volar', sitio: o };
    let b = null, bd = 1.9; for (const r of S.restos) { const d = Math.hypot(m.pos.x - r.x, m.pos.z - r.z); if (d < bd && Math.abs(m.pos.y - r.y) < 2) { bd = d; b = r; } }
    return b ? { tipo: b.visto ? 'arma' : 'resto', resto: b } : null;
  },
  _misJugador(dt) {
    const S = this.mis, m = this.me, I = this.ctx.input, A = (this.accion = this.accionMis()); this._ocSab = false; if (!A) { S.rev = 0; return false; }
    const toca = I.held('KeyE') || this.touchHold, quieto = Math.hypot(m.vel.x, m.vel.z) < 1.6;
    if (A.tipo === 'volar') { if (toca && quieto) { this._ocSab = true; this._misHacer(m, A.sitio.id, dt); } return true; }
    if (S.revDe !== A.resto || !toca) { S.revDe = A.resto; S.rev = 0; if (!toca) S.solto = true; }
    if (toca && S.solto && (S.rev += dt) > (A.tipo === 'arma' ? MIS.revisa + 0.3 : MIS.revisa)) { S.rev = 0; S.solto = false; if (A.tipo === 'arma') this._misToma(A.resto); else this._misRevisa(A.resto); }
    return true;
  },
  /** ¿El grado del jugador le permite manejar esto? */
  permite(kind) { const p = this.cond?.permisos; return !p || !!p[kind]; },
};

/** Mochila tirada: el bulto, la tapa y el rollo de arriba. */
function mochila() {
  const P = [new THREE.BoxGeometry(0.34, 0.2, 0.42).translate(0, 0.11, 0), new THREE.BoxGeometry(0.3, 0.06, 0.34).translate(0, 0.23, 0.02), new THREE.CylinderGeometry(0.065, 0.065, 0.42, 14).rotateZ(Math.PI / 2).translate(0, 0.17, -0.25), new THREE.BoxGeometry(0.12, 0.11, 0.05).translate(0.08, 0.12, 0.235), new THREE.BoxGeometry(0.12, 0.11, 0.05).translate(-0.08, 0.12, 0.235)];
  const g = new THREE.BufferGeometry(), pos = [], nor = [], uv = [], ix = []; let b = 0;
  for (const q of P) { pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); for (const i of q.index.array) ix.push(i + b); b += q.attributes.position.count; q.dispose(); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
