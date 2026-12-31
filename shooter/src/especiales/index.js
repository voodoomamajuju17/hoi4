import * as THREE from 'three';
import { AYUDA, clamp, clamp01, damp, lerp, angDiff } from './ayuda.js';
import { DRONERIA } from './dron.js';
import { ESPECIAL } from './armas/index.js';
import { FORMAS } from './formas/index.js';
import { armarPiezas, ubica } from './piezas.js';
import { armarCajon, abrirCajon, sueltaTela, baliza, latido } from './cajon.js';
import { separar } from '../battle/modelos.js';
import { FACCIONES, bandos, other } from '../facciones/index.js';

/**
 * ARMAS ESPECIALES — una por facción (carpeta armas/) y un dron (dron.js). No se eligen en la armería: caen en cajones, pocas por batalla, cerca del frente
 * de cada bando, y son del primero que las agarra, también del enemigo. El que la lleva la suelta al caer. Se agrega a WarSystem.
 *
 *   caja     { k: 'arma' | 'dron', fac, tiros, pos, estado: 'cae' | 'piso', suelta, vida, key }   lo que está en el campo para agarrar
 *   s.esp    Mano: el arma en manos de alguien (jugador o bot). Cada arma define `paso(w, E, dt)`; el motor le da `ojo`, `mira`, `boca`, `dir` y `gatillo`
 */
const CAE = { alto: 40, vel: 5.6, vida: 100, vidaSuelta: 40, max: 2 };
const _eu = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const _ARR = new THREE.Vector3(0, 1, 0), _TIRADA = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -1.45)), _ATRAS = new THREE.Quaternion().setFromAxisAngle(_ARR, Math.PI / 2);

/** El arma en las manos de alguien. */
export class Mano {
  constructor(w, who, fac, tiros) {
    this.w = w; this.who = who; this.fac = fac; this.A = ESPECIAL[fac]; this.F = FORMAS[fac].arma; this.max = this.A.tiros; this.tiros = tiros ?? this.max; this.id = `esp${++w._espN}`;
    for (const k of ['ojo', 'mira', 'boca', 'dir', 'punto', 'antes']) this[k] = new THREE.Vector3(); this.dir.set(0, 0, -1); this.mira.set(0, 0, -1);
    this.t = 0; this.usoT = 9; this.gatillo = this.aprieta = this.suelta = this.dos = this.enMano = false; this.calor = this.carga = this.cd = 0; this.S = {};      // S: lo que cada arma quiera guardar
    this.blanco = null; this.usa = false; this.bt = 0; this.tira = false; this.er = { x: 0, y: 0, tx: 0, ty: 0, t: 0 }; this.pose = { p: [0, 0, 0], r: [0, 0, 0] }; this.piezas = {}; this.tics = {};
  }
  get mio() { return !!this.who.isPlayer; }
  get team() { return this.who.team; }
  gasta(n) { this.tiros = Math.max(0, this.tiros - n); }
  /** Reparte algo continuo en golpes: devuelve cuántos tocan en este paso. */
  tic(dt, hz, k = 'a') { const q = this.tics[k] = (this.tics[k] ?? 0) + dt * hz, n = Math.floor(q); this.tics[k] = q - n; return n; }
}

export const ESPECIALES = {
  ...AYUDA, ...DRONERIA,

  _espInicio(K) {
    this._espSuelta(); const dos = bandos(); this._espN = 0; this.cajas = []; this.manos = []; this.drones = []; this._cajN = 0;
    this.esp = { on: this.soldiers.length > 0 && this.especiales !== false && !K?.sinEspeciales, sig: {}, ordenT: 1 };
    for (const t of dos) this.esp.sig[t] = { arma: 2.5 + this.rnd() * 1.5, dron: 26 + this.rnd() * 6, nA: 0, nD: 0 };
    for (const t in (this._espGeo ??= {})) if (!dos.includes(t)) { for (const N of this._espGeo[t]) for (const k in N) N[k].dispose(); delete this._espGeo[t]; }
    this.weapons.quitaEspeciales(dos.map((t) => 'esp_' + t));
    for (const t of dos) if (this._espHay(t)) { const g = this._espGeos(t)[0]; this.weapons.ponEspecial('esp_' + t, ESPECIAL[t], FORMAS[t].arma, g, this._espMat(t)); }
  },
  _espSuelta() {
    for (const c of [...(this.cajas ?? [])]) this._espBorra(c, true); for (const E of this.manos ?? []) this._espGuarda(E); for (const d of [...(this.drones ?? [])]) d.quita();
    // el reloj vuelve a cero en cada batalla: lo del jugador que vencía a una hora quedaría pegado
    for (const s of this.soldiers) { s.esp = s.suDron = s.emp = null; } if (this.me) { const m = this.me; m.esp = m.suDron = m.emp = m.lastBy = null; m.lastByT = -99; for (const k of ['aturT', 'frenaT', 'lodoT', 'clavT', 'rotaT', 'venT', 'tiroT', 'corrT', 'spotted', 'velado']) m[k] = 0; } this._dronV = this._wz = this._flT = 0; this._nadeT = -9; this._tira = 0; this._tiraH = false; this.dronApunta = this._dronMirado = null;
    for (const r of this._restosD ?? []) r.o.removeFromParent(); for (const q of this._vacios ?? []) { sueltaTela(q.g); q.g.removeFromParent(); } this._restosD = []; this._vacios = []; this._dronVuelven = [];
    this.cajas = []; this.manos = []; this.drones = []; this.esp = null; this.cercaE = null; this._cintas?.limpia(); this._bucles?.barre(true); this.weapons?.soltarEspecial?.(true);
  },

  /* ------------------------------------------------------------ modelos */

  _espHay(t) { return !!(ESPECIAL[t] && FORMAS[t] && this.modelos.m[t + '_especial']); },
  /** Las piezas del arma y del dron, una geometría por hueso y nivel de detalle. */
  _espGeos(t) { return (this._espGeo[t] ??= ((X) => X.geos.map((g) => separar({ huesos: X.huesos, geos: [g] })))(this.modelos.m[t + '_especial'])); },
  _espMat(t) { return this.modelos.material(this.modelos.m[t + '_especial'].tex, { de: t, glow: this.modelos.brillo[t], luz: FACCIONES[t].luzArmas }); },
  /** Arma `que` ('arma' | 'dron') de la facción `t` en un grupo. `piezas` queda con los objetos que se mueven, por nombre; `detalle(l)` cambia el nivel. */
  _espObjeto(t, que, sombra = true) {
    const N = this._espGeos(t), mat = this._espMat(t), g = new THREE.Group(), F = FORMAS[t][que], piezas = {}, L = [];
    armarPiezas(N[1], que, F, (geo, k, e, esp) => { const o = new THREE.Mesh(geo, mat); o.castShadow = sombra; o.receiveShadow = true; o.userData.k = que + '.' + k; ubica(o, e, esp); g.add(o); L.push(o); (piezas[k] ??= []).push(o); });
    let nivel = 1; g.userData = { piezas, detalle: (l) => { l = Math.min(l, N.length - 1); if (l !== nivel) { nivel = l; for (const o of L) o.geometry = N[l][o.userData.k]; } } }; return g;
  },
  /** La mochila de las armas que la llevan, para la espalda del que la carga. */
  _espMochila(t) { const g = this._espGeos(t)[1]['arma.mochila']; if (!g || !g.index.count) return null; const o = new THREE.Mesh(g, this._espMat(t)); o.castShadow = o.receiveShadow = true; return o; },

  /* ------------------------------------------------------------- cajones */

  /** Un lugar abierto cerca del frente de `t`. */
  _espLugar(t, p) {
    const M = this.world.map, nav = this.world.nav, B = M.bases[t], R = M.bases[other(t)], abiertas = this.flags.filter((f) => !f.cerrado), L = abiertas.length ? abiertas : this.flags.filter((f) => f.etapa === 2), propias = L.filter((f) => f.owner === t), ajenas = L.filter((f) => f.owner !== t);      // en el final de una capital no queda punto abierto: vale la sede
    const cerca = (f) => Math.min(...(ajenas.length ? ajenas : [{ x: R.x, z: R.z }]).map((q) => Math.hypot(q.x - f.x, q.z - f.z))); let F = null, bd = 1e9;
    for (const f of propias) { const d = cerca(f) + (f.contested ? 30 : 0); if (d < bd) { bd = d; F = f; } }
    // sin nada propio todavía: a mitad de camino del primer punto
    const G = F ? null : [...this.flags].filter((f) => !f.cerrado).sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z))[0], cx = F ? F.x : G ? lerp(B.x, G.x, 0.4) : B.x, cz = F ? F.z : G ? lerp(B.z, G.z, 0.4) : B.z, clave = F ? F.id : t;
    const l = Math.hypot(B.x - cx, B.z - cz) || 1, atras = F ? 6 + this.rnd() * 10 : 0, x0 = cx + ((B.x - cx) / l) * Math.min(atras, l * 0.5), z0 = cz + ((B.z - cz) / l) * Math.min(atras, l * 0.5);
    for (let i = 0; i < 26; i++) {
      const r = 7 + i * 0.8, a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * r; p.x = x0 + Math.cos(a) * d; p.z = z0 + Math.sin(a) * d;
      if (nav.blocked(p.x, p.z) || nav.dist(clave, p.x, p.z) > 1e8 || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => !nav.blocked(p.x + u, p.z + v))) continue;
      const y = this.world.floor(p.x, p.z); if (M.sea != null && !M.ice && y < M.sea + 0.1) continue;
      if (this.cajas.some((c) => Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 3) || this.vehicles.some((v) => v.alive && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < v.def.hz + 1.5)) continue;
      if (!M.interior && this.phys.raycastAny(_v.set(p.x, y + 1.2, p.z), _ARR, 60, this.phys.MASK.WORLD)) continue; p.y = y; return true;
    }
    return false;
  },
  /** Manda un cajón para el bando `t`. */
  _espManda(k, t) {
    const p = { x: 0, y: 0, z: 0 }; if (!this._espLugar(t, p)) return null; const dentro = !!this.world.map.interior;
    const c = this._espDeja(k, t, new THREE.Vector3(p.x, p.y, p.z), { de: t, cae: !dentro }); this.ctx.events.emit('war:cajon', { tipo: 'cae', c, de: t }); return c;
  },
  /** Pone algo para agarrar en `pos`. `suelta`: el arma sola, tirada por alguien. */
  _espDeja(k, fac, pos, { de = fac, cae = false, suelta = false, tiros = null, memo = null, yaw = this.rnd() * 6.283 } = {}) {
    const n = this._cajN++, c = { k, fac, de, suelta, tiros: tiros ?? (k === 'arma' ? ESPECIAL[fac].tiros : 0), pos, y0: pos.y, estado: cae ? 'cae' : 'piso', alto: cae ? CAE.alto : 0, t: 0, vida: suelta ? CAE.vidaSuelta : CAE.vida, key: 'cajon' + n, id: 'cajon' + n, x: pos.x, z: pos.z, cede: 0, yaw, memo };
    if (!this._silent) {
      const o = this._espObjeto(fac, k); o.userData.detalle(1);
      if (suelta) { const B = new THREE.Box3().setFromObject(o); c.g = new THREE.Group(); o.quaternion.copy(_TIRADA); const C = B.getCenter(_v); o.position.set(0, 0.09 + (B.max.x - B.min.x) * 0.35, -C.z); c.g.add(o); const l = baliza(k, 7); c.g.add(l); c.g.userData = { luz: l, adentro: o }; }
      else { if (k === 'arma') { o.rotation.set(0, Math.PI / 2, 0); const B = new THREE.Box3().setFromObject(o), C = B.getCenter(_v); o.position.set(-C.x, -B.min.y, -C.z); } else { o.scale.setScalar(0.9); const B = new THREE.Box3().setFromObject(o); o.position.y = -B.min.y; } c.g = armarCajon(k, de, (q) => this.world.mat(q), o, cae); }
      c.g.rotation.y = yaw; c.g.position.copy(pos); c.g.position.y += c.alto; this.group.add(c.g); c.obj = o;
    }
    this.cajas.push(c); if (!cae) this._espPiso(c); return c;
  },
  /** Ya está en el piso: se abre y los bots saben llegar. */
  _espPiso(c) {
    c.estado = 'piso'; c.t = 0; c.alto = 0; const nav = this.world.nav, q = { x: c.x, z: c.z }; if (nav.blocked(q.x, q.z)) nav.libreCerca(c.de in nav.fields ? c.de : bandos()[0], q.x, q.z, 4, q);
    c.meta = q; nav.campoHasta(c.key, q.x, q.z, [q], 100); this.flagById[c.key] = { id: c.key, name: '', x: q.x, z: q.z, y: c.pos.y, r: 1, count: { [bandos()[0]]: 0, [bandos()[1]]: 0 }, owner: null, cajon: true };
  },
  _espBorra(c, todo = false) {
    const i = this.cajas.indexOf(c); if (i >= 0) this.cajas.splice(i, 1); delete this.flagById[c.key]; if (this.world.nav?.fields) delete this.world.nav.fields[c.key]; if (this.cercaE === c) this.cercaE = null;
    for (const s of this.soldiers) if (s.tarea?.item === c) s.tarea = null; if (!c.g) return;
    if (!todo && !c.suelta) { c.obj?.removeFromParent(); (this._vacios ??= []).push({ g: c.g, t: 18 }); const l = c.g.userData.luz; if (l) { l.removeFromParent(); c.g.userData.luz = null; } } else { sueltaTela(c.g); c.g.removeFromParent(); }
  },

  /** ¿Puede cargar un arma especial (o mandar un dron)? */
  _espPuede(s, k) { return s.alive && !s.vehicle && !s.caido && (s.isPlayer || (!s.unico && !s.jefe && !s.caudillo && s.cls !== 'martillo')) && (k === 'dron' ? !s.suDron?.alive : true); },
  _espAgarra(s, c) {
    if (!this.cajas.includes(c) || c.estado !== 'piso' || !this._espPuede(s, c.k)) return false; const robada = c.de !== s.team;
    if (c.k === 'dron') { s.suDron?.quita(); s.suDron = this._dronNace(s, c.fac, c.pos); }
    else {
      const E = s.esp; if (E?.fac === c.fac) { E.tiros = Math.min(E.max, E.tiros + c.tiros); if (s.isPlayer) this.note(`${E.A.n}: más ${E.A.unidad.replace(/^de /, '')}`, ''); }
      else { if (E) { s.esp = null; this._espGuarda(E); this.manos.splice(this.manos.indexOf(E), 1); if (E.tiros > E.max * 0.06) this._espDeja('arma', E.fac, this._espAlPiso(s, 0.9), { suelta: true, tiros: E.tiros, memo: E.A.memo?.(E) }); }
      this._espDa(s, c.fac, c.tiros, c.memo); }
    }
    if (!c.suelta) s.score += robada ? 80 : 40; this.suena(c.k === 'dron' ? 'dron_nace' : 'agarra', s.pos, s.isPlayer, { level: 0.9, maxDist: 40 });
    this._espBorra(c); this.ctx.events.emit('war:cajon', { tipo: 'agarra', c, quien: s, robada }); return true;
  },
  /** Le pone un arma especial en la mano, venga de donde venga. */
  _espDa(s, fac, tiros = null, memo = null) {
    const E = (s.esp = new Mano(this, s, fac, tiros)); this.manos.push(E); if (!this._silent && !E.mio) { const o = (E.g = this._espObjeto(fac, 'arma')); E.piezas = o.userData.piezas; o.visible = false; this.group.add(o); const m = this._espMochila(fac); if (m) { E.moch = m; m.visible = false; this.group.add(m); } }
    if (E.mio) { this.weapons.agarrarEspecial('esp_' + fac, E); E.piezas = this.weapons.piezasEspecial('esp_' + fac); } else { s.reloadT = 0; }
    E.memo = memo; E.A.agarra?.(this, E); return E;
  },
  _espAlPiso(s, d = 0) { const x = s.pos.x - Math.sin(s.yaw) * d, z = s.pos.z - Math.cos(s.yaw) * d, b = this.world.nav.blocked(x, z), p = new THREE.Vector3(b ? s.pos.x : x, 0, b ? s.pos.z : z); p.y = this.world.floor(p.x, p.z); return p; },
  /** Saca de la vista el arma de una mano que ya no la tiene. */
  _espGuarda(E) { E.A.guarda?.(this, E); if (E.mio) this.weapons.viewmodel.pose = null; E.g?.removeFromParent(); E.moch?.removeFromParent(); E.g = E.moch = null; if (E.mio) this.weapons.soltarEspecial(); else { const V = E.who.view; V?.rig?.b.gun?.scale.setScalar(1); if (V) V.guardaE = null; } },
  /** El que la llevaba cayó: queda en el piso con lo que tenía. */
  _espCae(s) {
    s.suDron?.huerfano?.(); const E = s.esp; if (!E) return; s.esp = null; this._espGuarda(E); const i = this.manos.indexOf(E); if (i >= 0) this.manos.splice(i, 1);
    if (E.tiros > E.max * 0.06 && !this.over) this._espDeja('arma', E.fac, this._espAlPiso(s), { suelta: true, tiros: E.tiros, yaw: s.yaw, memo: E.A.memo?.(E) });
  },
  /** Un cajón de cada tipo con lo que trae, para que la carga compile sus materiales. El que la pide la saca de la escena. */
  _espMuestra() {
    const g = new THREE.Group(); if (!this.esp) return g;
    for (const t of bandos()) if (this._espHay(t)) for (const k of ['arma', 'dron']) { const o = this._espObjeto(t, k); o.userData.detalle(1); g.add(armarCajon(k, t, (q) => this.world.mat(q), o, true)); }
    return g;
  },
  /** Se terminó: la tira y vuelve a lo suyo. */
  _espVacia(E) { const s = E.who; s.esp = null; this._espGuarda(E); const i = this.manos.indexOf(E); if (i >= 0) this.manos.splice(i, 1); if (E.mio) this.note('Se terminó: ' + E.A.n, ''); else s.cd = 0.8; },

  /* ----------------------------------------------------------- por paso */

  _espPaso(dt, animate) {
    const X = this.esp; if (!X) return; if (!this.me.alive || this.me.vehicle) { this._dronV = 0; this.dronApunta = this._dronMirado = this.cercaE = null; } if (animate) latido(this.time); this._empPaso(dt);
    if (X.on && !this.over) for (const t of bandos()) {
      const S = X.sig[t], en = (k) => this.cajas.reduce((n, c) => n + (c.k === k && c.de === t && !c.suelta ? 1 : 0), 0);
      if (this.time > S.arma) { const llenos = this.manos.filter((E) => E.team === t).length + en('arma') >= CAE.max; S.arma = this.time + (llenos ? 25 : 88 + this.rnd() * 24); if (!llenos && this._espHay(t) && this._espManda('arma', t)) S.nA++; else if (!llenos) S.arma = this.time + 6; }
      if (this.time > S.dron) { const llenos = this.drones.filter((d) => d.team === t && d.alive && !d.senuelo).length + en('dron') >= CAE.max; S.dron = this.time + (llenos ? 25 : 80 + this.rnd() * 24); if (!llenos && this._espHay(t) && this._espManda('dron', t)) S.nD++; else if (!llenos) S.dron = this.time + 6; }
    }
    for (const c of [...this.cajas]) this._espCaja(c, dt, animate);
    if (this._vacios?.length) for (const q of [...this._vacios]) { q.f = (q.f ?? 0) + dt; if (q.g.userData.tela) abrirCajon(q.g, q.f + 3); if ((q.t -= dt) < 0) { sueltaTela(q.g); q.g.removeFromParent(); this._vacios.splice(this._vacios.indexOf(q), 1); } else if (q.t < 1.5) q.g.position.y -= dt * 0.5; }
    if ((X.ordenT -= dt) < 0) { X.ordenT = 0.6; this._espOrdenes(); }
    for (const E of [...this.manos]) this._espMano(E, dt, animate);
    for (const E of ESPECIAL_PASO) E.siempre(this, dt, animate);
    for (const d of [...this.drones]) d.paso(dt, animate); this._dronPaso(dt, animate);
    if (animate) { this._cintas?.barre(); this._bucles?.barre(); }
  },
  _espCaja(c, dt, animate) {
    c.t += dt;
    if (c.estado === 'cae') { c.alto = Math.max(0, c.alto - CAE.vel * dt); if (c.g) { c.g.position.y = c.pos.y + c.alto; c.g.rotation.z = Math.sin(c.t * 1.1) * 0.05 * Math.min(1, c.alto / 6); c.g.rotation.x = Math.sin(c.t * 0.83 + 1) * 0.05 * Math.min(1, c.alto / 6); }
      if (c.alto <= 0) { this._espPiso(c); this.suena('cajon', c.pos, false, { maxDist: 120 }); if (c.g && this.seMira(c.pos, 120)) for (let i = 0; i < 12; i++) { const a = i * 0.524; this.polvo(_v.set(c.x + Math.cos(a) * 0.7, c.pos.y + 0.1, c.z + Math.sin(a) * 0.7), _w.set(Math.cos(a) * 12, 0, Math.sin(a) * 12), 1); } }
      return; }
    if (c.g && animate) { if (!c.suelta) abrirCajon(c.g, c.t); c.obj?.userData.detalle(c.pos.distanceToSquared(this.ctx.camera.position) < 90 ? 0 : 1); }
    if (c.t > c.vida) { this._espBorra(c, true); return; }
  },

  /** A qué bot le toca ir a buscar lo que hay en el piso. */
  _espOrdenes() {
    const nav = this.world.nav, m = this.me;
    for (const c of this.cajas) {
      if (c.estado !== 'piso' || (!c.suelta && c.t < 0.8)) continue;
      const cede = m.alive && !m.vehicle && this._espPuede(m, c.k) && !(c.k === 'arma' && m.esp) && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < 22 && (c.cede += 0.6) < 14;       // si el jugador anda cerca, se la dejan un rato
      for (const t of bandos()) {
        if (cede && t === m.team) { for (const s of this.soldiers) if (s.team === t && s.tarea?.item === c) s.tarea = null; continue; }
        let b = null, bd = t === c.de ? 75 : 34;
        for (const s of this.soldiers) {
          if (!s.isBot || s.team !== t || !this._espPuede(s, c.k) || (c.k === 'arma' && s.esp) || s.auxilia || s.subeA || (s.tarea && s.tarea.item !== c)) continue; if (s.squad.mia && !['libre', 'punto'].includes(s.squad.orden?.tipo) && !s.squad.lejos && (Math.hypot(s.pos.x - c.x, s.pos.z - c.z) > 14 || (s.squad.orden?.tipo === 'sigue' && m.alive && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) > (Math.hypot(m.vel.x, m.vel.z) > 4.5 ? 9 : 18)))) continue; if (s.squad.mia && s.squad.orden?.tipo === 'punto' && s.squad.orden.f && Math.hypot(s.pos.x - c.x, s.pos.z - c.z) > 14 && Math.hypot(s.squad.orden.f.x - c.x, s.squad.orden.f.z - c.z) > 32) continue;       // el que te sigue no se queda atrás por un cajón
          const d = nav.dist(c.key, s.pos.x, s.pos.z) - (s.tarea?.item === c ? 8 : 0) + (c.k === 'dron' ? { tirador: -10, apoyo: -8, asalto: 0, antitanque: 4 }[s.cls] ?? 0 : { asalto: -8, antitanque: -4 }[s.cls] ?? 0) + (s.target && s.lostT < 1 ? 14 : 0); if (d < bd) { bd = d; b = s; }
        }
        for (const s of this.soldiers) if (s.team === t && s.tarea?.item === c && s !== b) s.tarea = null;
        if (b && b.tarea?.item !== c) { b.tarea = { tipo: 'cajon', campo: c.key, x: c.meta.x, z: c.meta.z, item: c }; b.cub = null; }
      }
    }
    for (const s of this.soldiers) if (s.tarea?.tipo === 'cajon' && !this.cajas.includes(s.tarea.item)) s.tarea = null;
  },

  /** Un paso del arma en mano: a dónde apunta, si aprieta, y lo que hace. */
  _espMano(E, dt, animate) {
    const s = E.who, W = this.weapons, A = E.A, antes = E.gatillo; E.t += dt; E.cd = Math.max(0, E.cd - dt); E.usoT += dt;
    if (E.mio) {
      const I = this.ctx.input, cam = this.ctx.camera, vivo = s.alive && !s.vehicle && !W.suspended && I.enabled !== false && !I.frozen; E.enMano = s.alive && !s.vehicle && W.activeId === 'esp_' + E.fac && !W.switching && !W.suspended;
      E.gatillo = E.enMano && vivo && I.fire && !(this._tira > 0) && !['lanzar', 'golpe', 'draw'].includes(W.viewmodel.clipName); E.dos = E.enMano && vivo && !!I.ads; E.ojo.copy(cam.position); E.mira.set(0, 0, -1).applyQuaternion(cam.quaternion);
      if (E.enMano) {
        W.viewmodel.muzzleWorld(E.boca); const vc = this.ctx.viewCamera, k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((vc.fov * Math.PI) / 360);   // el arma se dibuja con otro lente: la boca se lleva a donde se la ve
        _q.copy(cam.quaternion).invert(); E.boca.sub(cam.position).applyQuaternion(_q); E.boca.x *= k; E.boca.y *= k; E.boca.applyQuaternion(cam.quaternion).add(cam.position);
        const T = this.toca(E.ojo, E.mira, A.mira?.lejos ?? 200, s.team); E.punto.copy(T.punto); E.dist = T.dist; E.sobre = T.t; E.dir.copy(E.punto).sub(E.boca); if (E.dir.lengthSq() < 0.6 || E.dir.dot(E.mira) <= 0) E.dir.copy(E.mira); else E.dir.normalize();
      }
    } else {
      if (E.blanco && !E.blanco.alive) E.blanco = null; if (E.S.presa && !E.S.presa.alive) E.S.presa = null;       // el muerto no se persigue cuando reaparece
      E.enMano = s.alive && !s.vehicle && E.usa && !(s.tira > 0) && !(s.curaT > 0); if (!E.enMano) E.tira = false; E.gatillo = E.enMano && E.tira; E.tira = false; E.dos = false;
      s.eye(E.ojo); const e = E.er; if ((e.t -= dt) < 0) { e.t = 0.25 + this.rnd() * 0.3; const g = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.2; e.tx = g(); e.ty = g() * 0.7; } e.x = damp(e.x, e.tx, 6, dt); e.y = damp(e.y, e.ty, 6, dt);
      if (E.blanco?.alive && s.lostT < 1.5) { E.mira.copy(s.aim).sub(E.ojo).normalize(); const p = E.err ?? 0.03, rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw); E.mira.x += rx * e.x * p; E.mira.z += rz * e.x * p; E.mira.y += e.y * p; E.mira.normalize(); } else E.mira.set(-Math.sin(s.yaw) * Math.cos(s.aimPitch), Math.sin(s.aimPitch), -Math.cos(s.yaw) * Math.cos(s.aimPitch));
      E.boca.copy(E.ojo).addScaledVector(E.mira, 0.75); E.boca.y -= 0.16; E.dir.copy(E.mira); if (E.g) this._espCuelga(E, animate);
    }
    E.aprieta = E.gatillo && !antes; E.suelta = !E.gatillo && antes; if (E.gatillo) E.usoT = 0; E.dt = dt;
    if (E.mio) W.viewmodel.pose = E.enMano ? E.pose : null;
    if (s.alive) A.paso(this, E, dt, animate); if (animate && (E.mio ? s.alive : E.g?.visible)) A.vista?.(this, E, dt, E.piezas);
    if (E.tiros <= 0 && !A.ocupada?.(E) && s.esp === E) this._espVacia(E);
  },
  /** El arma sigue la mano del bot y la mochila su espalda. */
  _espCuelga(E, animate) {
    const s = E.who, V = s.view, d2 = s.pos.distanceToSquared(this.ctx.camera.position), ve = s.alive && !s.vehicle && V.mesh.visible && d2 < 150 * 150; E.g.visible = ve && E.enMano; if (E.moch) E.moch.visible = ve; V.guardaE = E.enMano ? E : null; if (!ve) return;
    V.mesh.updateMatrixWorld(true); const H = V.rig.b;
    if (E.g.visible) { const g = H.gun; _m.copy(g.matrixWorld); _m.decompose(E.g.position, E.g.quaternion, _s); const C = CUELGA[E.F.plantilla]; E.g.position.add(_v.set(C[0], C[1], C[2]).applyQuaternion(E.g.quaternion)); if (C[3]) E.g.quaternion.multiply(_q.setFromEuler(C[3])); { const { p, r } = E.pose; if (p[0] || p[1] || p[2]) E.g.position.add(_v.set(p[0], p[1], p[2]).applyQuaternion(E.g.quaternion)); if (r[0] || r[1] || r[2]) E.g.quaternion.multiply(_q.setFromEuler(_eu.set(r[0], r[1], r[2]))); } E.g.userData.detalle(d2 < 120 ? 0 : d2 < 1700 ? 1 : 2); E.g.updateMatrixWorld(true); E.boca.fromArray(E.F.boca).applyMatrix4(E.g.matrixWorld); }
    if (E.moch) { const c = H.chest; c.updateWorldMatrix(true, false); _m.copy(c.matrixWorld).decompose(E.moch.position, E.moch.quaternion, _s); E.moch.position.add(_v.set(0, 0.12, 0.15).applyQuaternion(E.moch.quaternion)); }
  },

  /**
   * El bot con un arma especial decide si la usa contra su blanco. Devuelve true si este paso ya está resuelto; si no, tira con lo de siempre.
   * `bot` de cada arma: { de, a: distancias en metros · veh: sirve contra vehículos (1), solo contra vehículos (2) · drones · error (rad) · sosten, pausa [min, max] en segundos · quiere(w, E, T, d) }.
   */
  _espBot(s, T, dT, dt, listo) {
    const E = s.esp, B = E.A.bot, sk = this.niveles[s.team]; let ok = !!T && T.alive && s.lostT < 1.2;
    if (ok) { const v = T.isVehicle && !T.dron, h = E.usa ? 1.12 : 1; ok = dT > (B.de ?? 0) / h && dT < B.a * h && (v ? !!B.veh : B.veh !== 2) && !(T.dron && !B.drones) && !(v && T.def.fly && !B.aire); if (ok && B.quiere) ok = B.quiere(this, E, T, dT); }
    if (ok !== E.usa && E.t - (E.camT ?? -9) > (ok ? 0.5 : 1.6)) { E.usa = ok; E.camT = E.t; E.bt = 0.35; E.tira = false; E.blanco = null; }
    if (!E.usa) { E.blanco = null; return false; } E.blanco = ok ? T : null; E.err = (B.error ?? 0.03) * (0.5 + sk.sigma * 18) * (1 + Math.max(-0.4, this.errorDe(s.team))) * (T?.isPlayer ? 1.15 : 1);
    if (this.time < (s.aturT ?? 0)) return true;
    if (B.gatillo) { E.tira = !!ok && (E.ya || listo) && B.gatillo(this, E, T, dT, dt); E.ya = E.tira; return true; }
    E.bt -= dt; if (E.ya) { if (E.bt <= 0 || !ok) { E.ya = false; E.bt = lerp(...(B.pausa ?? [0.5, 1.2]), this.rnd()); } } else if (E.bt <= 0 && ok && listo) { E.ya = true; E.bt = lerp(...(B.sosten ?? [1, 2]), this.rnd()); }
    E.tira = !!E.ya; return true;
  },

  /** ¿Tiene que acercarse para que el arma sirva? */
  _espVa(s, T, dT) { const B = s.esp.A.bot; if (!B.busca || dT > B.busca || dT < B.a * 0.75 || (T.isVehicle && (!B.veh || T.dron)) || s.hp < 30 || s.esp.tiros <= 0) return false; const l = dT || 1; if (this._hayFuego(s, (T.pos.x - s.pos.x) / l, (T.pos.z - s.pos.z) / l)) return false; return this.world.nav.clear(s.pos.x, s.pos.z, T.pos.x, T.pos.z); },

  /* ------------------------------------------------------------ jugador */

  /** Lo que hay a mano para agarrar. Devuelve true si la tecla E ya tiene dueño. */
  _espJugador(dt) {
    const m = this.me, I = this.ctx.input; let b = null, bd = 1.9; for (const c of this.cajas) if (c.estado === 'piso' && Math.abs(c.pos.y - m.pos.y) < 1.8 && this._espPuede(m, 'arma')) { const d = Math.hypot(c.x - m.pos.x, c.z - m.pos.z); if (d < bd) { bd = d; b = c; } }
    this.cercaE = b; this._dronJugador(dt, I);
    if (!b || !(I.pressed('KeyE') || this.touchUse)) return !!b; this.touchUse = false; if (b.k === 'dron' && m.suDron?.alive) { m.suDron.quita(); m.suDron = null; } this._espAgarra(m, b); return true;
  },
};

/** Dónde queda el arma respecto de la mano del soldado: corrimiento y giro. */
const CUELGA = { fusil: [0, -0.045, 0.02], lanzador: [0, -0.05, 0.03], espada: [0, -0.02, 0.02, new THREE.Euler(-0.62, -0.25, 0.3)] };
const ESPECIAL_PASO = Object.values(ESPECIAL).filter((A) => A.siempre);
export { ESPECIAL, FORMAS };
