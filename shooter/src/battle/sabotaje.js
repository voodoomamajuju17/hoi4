import * as THREE from 'three';
import { clamp, clamp01, lerp, smooth } from './noise.js';
import { PISO } from './fortaleza.js';
import { ASALTA, MANAS } from './manas.js';
import { bandos, porBando } from '../facciones/index.js';
import { gente } from '../facciones/unidades.js';

/**
 * SABOTAJE — el que ataca lleva una carga hasta el reactor o el segundo sitio y la arma; la dueña de la fortaleza lo evita.
 *   suelo   la carga está en el piso (en el hangar o donde cayó el que la llevaba)
 *   lleva   alguien del que ataca la carga
 *   puesta  armada, con cuenta regresiva: la dueña puede desarmarla
 *   nada    recién desarmada; al rato aparece otra en el hangar
 * La red de la fortaleza interfiere el detonador: solo se puede armar con dos de las tres salas en poder del que ataca.
 * Gana el que ataca si explota. Gana la dueña si al otro se le acaban los refuerzos o el tiempo.
 * Se mezcla con WarSystem; el estado vive en `war.sab` (null en los mapas de conquista).
 */
export const SAB = { limite: 780, salas: 2, mecha: 50, plantar: 5, plantarRapido: 2.5, desarmar: 4.5, devolver: 2.5, vuelve: 40, radio: 3.4 };
/** Refuerzos del que ataca según cuántos son: con más gente en los pasillos, cada muerte rinde menos. 8 → 66, 12 → 132, 16 → 221, 20 → 269. */
export const refuerzos = (n) => { const m = Math.min(n, 16); return Math.round(m * (3 + m * 0.75) * 0.92); };
/** Con más de doce por bando los pasillos favorecen al que ataca: los de la casa vuelven antes. */
export const apuro = (n) => 1 - 0.5 * clamp01((n - 12) / 8);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const enRadio = (s, p, r) => dist(s.pos, p) < r && Math.abs(s.pos.y - p.y) < 2;

export const SABOTAJE = {
  _sabInicio(M) {
    this._manaSuelta(); this.sab = null; this.cine = null; this._quitaBomba();
    if (M.modo !== 'sabotaje') return;
    const y = (p) => this.world.floor(p.x, p.z), casa = { x: M.carga.x, z: M.carga.z, y: y(M.carga) + 0.42 };
    const S = (this.sab = {
      estado: 'suelo', pos: new THREE.Vector3(casa.x, casa.y, casa.z), casa, enCasa: true, quieta: 0, portador: null, sitio: null, blanco: null, t: 0, rest: SAB.limite, vista: -99, camT: 14, ordenT: 0, hace: null, pip: 0, fallos: { s1: 0, s2: 0 },
      sitios: M.sitios.map((s) => ({ ...s, y: y(s), r: SAB.radio, owner: bandos()[1], sitio: true, count: porBando(0) })),
      suelta: { id: 'bomba', name: 'la carga', x: casa.x, z: casa.z, y: casa.y, owner: null, count: porBando(0) },
      ataca: bandos()[0], defiende: bandos()[1],
    });
    for (const s of S.sitios) this.flagById[s.id] = s; this.flagById.bomba = S.suelta;
    this.world.nav.campo('bomba', casa.x, casa.z);
    // la fortaleza es del que defiende: arranca con todo tomado
    for (const f of this.flags) { this._ponDueno(f, S.defiende); }
    this.tickets[S.ataca] = Math.round(refuerzos(this.size) * (this.cond?.sab ?? 1) * MANAS[S.defiende].k * (ASALTA[S.ataca] ?? 1)); this.tickets[S.defiende] = 1;
    if (this.cond?.sala != null) this._ponDueno(this.flags[this.cond.sala], S.ataca);
    this.world.interior.alarma = 0; this.world.interior.caer(0);
    this._bomba(); this._manaInicio();
  },

  /* ----------------------------------------------------------- la carga */

  _bomba() {
    const g = (this.bombaM = new THREE.Group()), W = this.world, m = (geo, k, x, y, z) => { const o = new THREE.Mesh(geo, W.mat(k)); o.position.set(x, y, z); o.userData.owNoShadow = true; g.add(o); return o; };
    m(new THREE.BoxGeometry(0.62, 0.1, 0.42), 'black', 0, 0.05, 0); m(new THREE.BoxGeometry(0.62, 0.07, 0.42), 'black', 0, 0.5, 0);
    for (const x of [-0.19, 0, 0.19]) for (const z of [-0.1, 0.1]) { m(new THREE.CylinderGeometry(0.085, 0.085, 0.4, 12), 'green', x, 0.29, z); m(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 12), 'glowG', x, 0.34, z); }
    m(new THREE.BoxGeometry(0.3, 0.13, 0.2), 'black', 0, 0.58, 0); m(new THREE.TorusGeometry(0.13, 0.02, 6, 14, Math.PI), 'black', 0, 0.64, 0.12);
    this.bombaL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 5, 0.6) })); this.bombaL.position.set(0, 0.6, 0.105); this.bombaL.userData.owNoShadow = true; g.add(this.bombaL);
    this.group.add(g);
  },
  _quitaBomba() { if (!this.bombaM) return; this.bombaM.removeFromParent(); this.bombaM.traverse((o) => o.isMesh && o.geometry.dispose()); this.bombaL.material.dispose(); this.bombaM = null; },

  _avisa(tipo, o = {}) { this.ctx.events.emit('war:bomba', { tipo, ...o }); for (const q of this.squads) q.until = 0; if (this.sab) this.sab.ordenT = 0; },

  _agarra(s) {
    const S = this.sab; if (S.estado !== 'suelo' || !s.alive || s.team !== this.sab.ataca) return false;
    S.estado = 'lleva'; S.portador = s; S.enCasa = false; S.hace = null; s.score += 50;
    if (!s.isPlayer) S.blanco = this._elige(); else S.blanco = null;
    this.sound('carga', s.pos, s.isPlayer); this._avisa('agarra', { quien: s });
    return true;
  },
  /** El bot elige a qué sitio va: al que tenga menos defensores y menos intentos fallidos. */
  _elige() {
    let b = null, bs = -1e9;
    for (const s of this.sab.sitios) { let n = 0; for (const q of this.soldiers) if (q.alive && q.team === this.sab.defiende && dist(q.pos, s) < 14) n++; const v = this.rnd() * 5 - n * 0.6 - this.sab.fallos[s.id] * 1.6 + (s.id === 's1' ? 1.1 : 0); if (v > bs) { bs = v; b = s; } }
    return b;
  },
  _cae(p, x = p.pos.x, z = p.pos.z) {
    const S = this.sab, nav = this.world.nav; if (S.portador !== p) return;
    const q = { x, z }; if (nav.blocked(x, z) || nav.dist(this.sab.ataca, x, z) > 1e8) { if (!nav.libreCerca(this.sab.ataca, x, z, 5, q)) { q.x = S.casa.x; q.z = S.casa.z; } }
    S.estado = 'suelo'; S.portador = null; S.quieta = 0; S.hace = null; S.pos.set(q.x, this.world.floor(q.x, q.z), q.z);
    this._mueveMeta(); this.sound('suelta', S.pos, p.isPlayer); this._avisa('cae', { quien: p });
  },
  _mueveMeta() { const S = this.sab, b = S.suelta; b.x = S.pos.x; b.z = S.pos.z; b.y = S.pos.y; this.world.nav.campo('bomba', b.x, b.z); },
  _aCasa(como, quien = null) {
    const S = this.sab; S.estado = 'suelo'; S.enCasa = true; S.portador = S.sitio = S.blanco = null; S.quieta = 0; S.hace = null; S.pos.set(S.casa.x, S.casa.y, S.casa.z);
    for (const s of S.sitios) s.owner = this.sab.defiende; this._mueveMeta(); if (como) this._avisa(como, { quien });
  },

  /** Alguien está plantando, desarmando o devolviendo. Hay que llamarla en cada paso: si se corta, se pierde lo hecho. */
  _hacer(s, tipo, dt) {
    const S = this.sab; if (this.over) return;
    if (S.hace && S.hace.quien !== s && S.hace.vivo > 0) return;               // de a uno
    if (tipo === 'plantar' && !this.libreDeRed()) return;
    if (S.hace?.quien !== s || S.hace.tipo !== tipo) {
      const T = tipo === 'plantar' ? (this.flagById.A?.owner === this.sab.ataca ? SAB.plantarRapido : SAB.plantar) : SAB[tipo];
      S.hace = { quien: s, tipo, k: 0, T, vivo: 0, tic: 0 }; if (tipo !== 'devolver') this.ctx.events.emit('war:bomba', { tipo: 'empieza', que: tipo, quien: s });
    }
    const H = S.hace; H.vivo = 0.12; H.k += dt / H.T;
    if ((H.tic -= dt) < 0) { H.tic = 0.42; this.sound('tecla', s.pos, s.isPlayer); }
    if (H.k < 1) return;
    S.hace = null;
    if (tipo === 'plantar') {
      const L = S.sitios.reduce((a, b) => (dist(s.pos, a) < dist(s.pos, b) ? a : b)), q = { x: s.pos.x, z: s.pos.z }; if (this.world.nav.blocked(q.x, q.z)) this.world.nav.libreCerca(L.id, q.x, q.z, 3, q);
      S.estado = 'puesta'; S.portador = null; S.sitio = S.blanco = L; S.t = SAB.mecha; S.pos.set(q.x, this.world.floor(q.x, q.z), q.z); L.owner = this.sab.ataca; S.pip = 0; s.score += 400; if (s.isPlayer) this.note('Carga armada', '+400');
      this.sound('armada', S.pos); this._mueveMeta(); this._avisa('planta', { quien: s, sitio: L }); if (S.mana.t === 'APF' && S.mana.on) this._manaArranca();
    } else if (tipo === 'desarmar') {
      const L = S.sitio; S.fallos[L.id]++; L.owner = this.sab.defiende; S.estado = 'nada'; S.t = 8; S.sitio = S.blanco = null; s.score += 500; if (s.isPlayer) this.note('Carga desarmada', '+500');
      this.sound('desarmada', S.pos); this._avisa('desarma', { quien: s, sitio: L });
    } else { s.score += 100; if (s.isPlayer) this.note('Carga devuelta al hangar', '+100'); this._aCasa('vuelve', s); }
  },

  /* -------------------------------------------------------------- reglas */

  _sabPaso(dt, animate) {
    const S = this.sab; if (!S) return;
    if (this.over) { if (animate) this._bombaVe(dt); return; }
    S.rest = Math.max(0, SAB.limite - this.time);
    if (S.hace && (S.hace.vivo -= dt) < 0) S.hace = null;
    if (S.estado === 'suelo') {
      if (!S.enCasa && (S.quieta += dt) > SAB.vuelve) this._aCasa('vuelve');
      else for (const s of this.soldiers) if (s.isBot && s.alive && s.team === this.sab.ataca && s.tarea?.tipo === 'agarrar' && enRadio(s, S.pos, 1.5)) { this._agarra(s); break; }
    } else if (S.estado === 'lleva') {
      const p = S.portador; if (!p.alive || p.vehicle) this._cae(p); else { S.pos.copy(p.pos); if (p.isPlayer) S.blanco = this._masCerca(p.pos); if (p.spotted > this.time) S.vista = this.time; }
    } else if (S.estado === 'puesta') {
      S.t -= dt; if ((S.pip -= dt) <= 0) { S.pip = clamp(S.t / SAB.mecha, 0.09, 1); S.brillo = 1; this.sound('pitido', S.pos, S.t < 10); }
      if (S.t <= 0) return this._estalla();
    } else if ((S.t -= dt) <= 0) this._aCasa('nueva');
    // cámaras de la sala B: cada tanto muestran al enemigo
    if ((S.camT -= dt) < 0) { const o = this.flagById.B?.owner; S.camT = o === 'ASC' && o === S.defiende ? 8 : 15; if (o) { for (const s of this.soldiers) if (s.alive && s.team !== o) s.spotted = Math.max(s.spotted ?? 0, this.time + 3.2); this.ctx.events.emit('war:bomba', { tipo: 'camaras', bando: o }); } }
    if ((S.ordenT -= dt) < 0) { S.ordenT = 0.5; this._ordenes(); }
    this._manaPaso(dt, animate); this._caidos(); if (animate) this._bombaVe(dt);
    // finales de la dueña. Con la carga armada, o a medio armar, se juega hasta que se resuelva.
    if (S.estado === 'puesta' || S.hace?.tipo === 'plantar') return;
    if (S.rest <= 0) return this._gana(this.sab.defiende, 'tiempo');
    if (this.tickets[this.sab.ataca] <= 0 && !this.soldiers.some((s) => s.alive && s.team === this.sab.ataca)) this._gana(this.sab.defiende, 'refuerzos');
  },
  /** Con la sala C en manos del que ataca, los refuerzos de la dueña tardan más en volver. */
  _demora(s) { return gente(s.team).vuelve * this.sis[s.team].demora() * (this.cap && s.team === this.cap.Q ? (this.cap.D.vuelve ?? 1) * this._asedio() * (1 + 0.6 * clamp01((this.size - 12) / 8)) : 1) * (!this.sab || s.team === this.sab.ataca ? 1 : (this.flagById.C?.owner === this.sab.ataca ? 1.25 : 0.75) * this.manaDemora(s)); },
  /** ¿El detonador está libre de interferencia? */
  libreDeRed() { return (this.held?.[this.sab.ataca] ?? 0) >= SAB.salas; },
  _masCerca(p) { let b = null, bd = 1e9; for (const s of this.sab.sitios) { const d = this.world.nav.dist(s.id, p.x, p.z); if (d < bd) { bd = d; b = s; } } return b ?? this.sab.sitios[0]; },
  _gana(quien, motivo) { this.over = { winner: quien, time: this.time, motivo, sitio: this.sab.sitio }; this._cineInicio(); this.ctx.events.emit('war:end', this.over); },
  /** El que cae de la fortaleza no vuelve. */
  _caidos() { const m = this.me; if (m.alive && !m.vehicle && m.pos.y < Math.max(PISO - 32, this.world.interior.baseY + 5)) { this._lastBy = null; this._lastHow = 'Caída de la fortaleza'; this.player.health.value = 0; this.player.health.dead = true; this.ctx.events.emit('player:death', {}); } },

  _estalla() {
    const S = this.sab, p = S.pos.clone(); p.y += 0.6;
    for (const s of this.soldiers) if (s.alive && dist(s.pos, p) < 19 && Math.abs(s.pos.y - p.y) < 14) this.hurt(s, 900, null, this.sab.ataca === 'EFE' ? 'Carga de Bioacero' : 'Carga de demolición', false, p);
    this.explode(p, 13, 600, null, this.sab.ataca, { tipo: 'bomba', how: this.sab.ataca === 'EFE' ? 'Carga de Bioacero' : 'Carga de demolición' }); S.estado = 'rota'; if (this.bombaM) this.bombaM.visible = false;
    this._avisa('explota', { sitio: S.sitio }); this._gana(this.sab.ataca, 'bomba');
  },

  _bombaVe(dt) {
    const S = this.sab, g = this.bombaM, I = this.world.interior; if (!g) return;
    const p = S.portador, L = this.world._lamps?.[2]; g.visible = S.estado !== 'rota' && S.estado !== 'nada' && !(p?.isPlayer);
    if (p && !p.isPlayer) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), b = p.crouched ? 0.62 : 0.98; g.position.set(p.pos.x + s * 0.3, p.pos.y + b, p.pos.z + c * 0.3); g.rotation.set(0, p.yaw + Math.PI, 0); g.scale.setScalar(0.62); } else { g.position.copy(S.pos); g.rotation.set(0, 0.6, 0); g.scale.setScalar(1); }
    S.brillo = Math.max(0, (S.brillo ?? 0) - dt * 5); const roja = S.estado === 'puesta';
    if (roja) this.bombaL.material.color.setRGB(0.6 + 9 * S.brillo, 0.05, 0.03); else this.bombaL.material.color.setRGB(0.3, 3 + 2 * Math.sin(this.time * 4), 0.5);
    if (L) { L.visible = true; if (roja) { L.position.set(S.pos.x, S.pos.y + 1, S.pos.z); L.color.setHex(0xff2a18); L.intensity = 4 + 40 * S.brillo; L.distance = 12; } else if (S.estado === 'suelo') { L.position.set(S.pos.x, S.pos.y + 0.9, S.pos.z); L.color.setHex(0x7dff5a); L.intensity = 6 + 2 * Math.sin(this.time * 4); L.distance = 6; } else L.intensity = 0; }
    I.alarma += ((roja ? 1 : S.hace?.tipo === 'plantar' ? 0.45 : 0) - I.alarma) * Math.min(1, dt * 1.8);
    if (roja && !this.over && (S.sir = (S.sir ?? 0) - dt) < 0) { S.sir = 4.6; this.sound('sirena', null); }
  },

  /* ------------------------------------------------------ órdenes a bots */

  /** Quién agarra, quién planta y quién desarma. */
  _ordenes() {
    const S = this.sab, nav = this.world.nav, B = this.soldiers.filter((s) => s.isBot && s.alive && !s.vehicle), ya = new Set(), da = (s, t) => { ya.add(s); if (s.tarea?.tipo === t.tipo && s.tarea.campo === t.campo) Object.assign(s.tarea, t); else { s.tarea = t; s.cub = null; } };
    const cerca = (eq, campo, n, f = () => true) => B.filter((s) => s.team === eq && f(s)).map((s) => [nav.dist(campo, s.pos.x, s.pos.z) - (s.tarea?.campo === campo ? 6 : 0) + (s.vehicle ? 40 : 0) + (s.squad.mia && !['libre', 'punto'].includes(s.squad.orden.tipo) && !s.squad.lejos ? 25 : 0) + (s.auxilia ? 60 : 0), s]).filter((q) => q[0] < 1e8).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
    if (S.estado === 'suelo') {
      // si el jugador ataca y está al lado, se la dejan un rato
      const m = this.me, cede = m.alive && m.team === this.sab.ataca && dist(m.pos, S.pos) < 9 && (S.cede = (S.cede ?? 0) + 0.5) < 8;
      if (!cede && this.time > 5 && (!S.enCasa || (this.held?.[this.sab.ataca] ?? 0) > 0)) for (const s of cerca(this.sab.ataca, 'bomba', 1)) da(s, { tipo: 'agarrar', campo: 'bomba', x: S.pos.x, z: S.pos.z });
      if (!S.enCasa) for (const s of cerca(this.sab.defiende, 'bomba', 1, (q) => nav.dist('bomba', q.pos.x, q.pos.z) < 26)) da(s, { tipo: 'devolver', campo: 'bomba', x: S.pos.x, z: S.pos.z });
    } else S.cede = 0;
    if (S.estado === 'lleva' && S.portador.isBot) {
      const p = S.portador, L = (S.blanco ??= this._elige()), d = nav.dist(L.id, p.pos.x, p.pos.z); let primero = d > 24, n = 0;
      for (const s of B) if (s !== p && s.team === this.sab.ataca) { n++; if (nav.dist(L.id, s.pos.x, s.pos.z) < d - 5) primero = false; }
      // con interferencia va detrás del frente: a la sala que se está peleando
      if (!this.libreDeRed()) { const f = this.flagById[p.squad.goal]; da(p, { tipo: 'espera', campo: f && !f.sitio ? f.id : 'B', x: 1e6, z: 1e6, lento: primero && n > 0 }); }
      else da(p, { tipo: 'plantar', campo: L.id, x: L.x, z: L.z, lento: primero && n > 0 });
    }
    if (S.estado === 'puesta') for (const s of cerca(this.sab.defiende, S.sitio.id, S.t < 30 ? 3 : 2)) da(s, { tipo: 'desarmar', campo: S.sitio.id, x: S.pos.x, z: S.pos.z, ya: S.t < 18 });
    if (S.estado === 'lleva') for (const s of B) if (s.team === this.sab.defiende && s.target === S.portador && s.visible) { S.vista = this.time; break; }
    for (const s of this.soldiers) if (s.tarea && !ya.has(s) && s.tarea.tipo !== 'cajon') s.tarea = null;
  },

  /** Objetivo de cada escuadrón. */
  _metaSab(sq) {
    const S = this.sab, t = sq.team, mios = this.squads.filter((q) => q.team === t), i = mios.indexOf(sq), n = mios.length, puesta = S.estado === 'puesta', m = sq.members.find((s) => s.alive), { x, z } = m?.pos ?? this.world.map.bases[t];
    const punto = (quiero) => { let b = null, bs = Infinity; for (const f of this.flags) if (quiero(f)) { const d = this.world.nav.dist(f.id, x, z) + this.rnd() * 22 + (mios.some((q) => q !== sq && q.goal === f.id) ? 45 : 0); if (d < bs) { bs = d; b = f.id; } } return b; };
    let g;
    if (t === this.sab.ataca) {
      const libre = this.libreDeRed(), blanco = puesta ? S.sitio : S.blanco, lleva = S.portador?.isBot && S.portador.squad === sq;
      if (puesta) g = n >= 3 && i % 3 === 2 && this.rnd() < 0.5 ? punto((f) => f.owner !== t) ?? S.sitio.id : S.sitio.id;
      else if (!libre) g = S.estado === 'suelo' && !S.enCasa && i % 3 === 0 ? 'bomba' : punto((f) => f.owner !== t || f.contested);
      else if (lleva || (blanco && i % 3 === 0)) g = blanco.id;
      else if (S.estado === 'suelo' && !S.enCasa && i % 3 === 0) g = 'bomba';
      else if (this.rnd() < 0.4) g = punto((f) => f.owner !== t || f.contested) ?? blanco?.id;
      else g = blanco?.id;
      g ??= punto(() => true);
    } else {
      const visto = this.time - S.vista < 9 && S.portador ? this._masCerca(S.portador.pos).id : null;
      const f = this.flags, amenaza = f.filter((q) => q.owner !== t || q.contested || q.count[S.ataca] > 0);
      if (puesta) g = S.sitio.id;
      else if (!this.libreDeRed()) {
        // con la interferencia en pie se pelea por las salas: un escuadrón en cada una y refuerzo a la que aprieten
        if (S.estado === 'suelo' && !S.enCasa && i % 3 === 2 && this.rnd() < 0.5) g = 'bomba';
        else g = amenaza.length && this.rnd() < 0.6 ? punto((q) => amenaza.includes(q)) : f[(i + (n < 3 ? (this.time / 30) | 0 : 0)) % f.length].id;
      } else if (n === 1) g = visto ?? (this.rnd() < 0.5 ? S.sitios[(this.time / 25 | 0) % 2].id : punto((f) => f.owner !== t || f.contested) ?? 'B');
      else if (i % 3 < 2) { g = S.sitios[i % 2].id; if (i >= 2 && this.rnd() < 0.5) g = punto((f) => f.owner !== t || f.contested) ?? g; }
      else if (S.estado === 'suelo' && !S.enCasa) g = 'bomba';
      else g = visto ?? punto((f) => f.owner !== t || f.contested) ?? (this.rnd() < 0.6 ? 'B' : punto(() => true));
    }
    sq.goal = g; sq.until = this.time + 6 + this.rnd() * 5;
    const r = this.rnd(); sq.ruta = S.portador?.squad === sq ? sq.ruta : r < 0.36 ? 'n' : r < 0.72 ? 's' : null;
  },

  /* ----------------------------------------------------------- jugador */

  /** Lo que el jugador puede hacer con la carga ahí donde está: { tipo, texto, mantener } o null. */
  accionSab() {
    const S = this.sab, m = this.me; if (!S || this.over || !m.alive || m.vehicle) return null;
    if (S.estado === 'suelo' && enRadio(m, S.pos, 2.3)) { if (m.team === this.sab.ataca) return { tipo: 'agarrar', texto: 'Agarrar la carga' }; return S.enCasa ? null : { tipo: 'devolver', texto: 'Devolver la carga al hangar', mantener: true }; }
    if (S.portador === m) { const L = S.sitios.find((s) => enRadio(m, s, s.r)); if (L && !this.libreDeRed()) return { tipo: 'nada', texto: 'Hay interferencia: tu bando tiene que dominar dos salas para armar la carga', aviso: true };
      if (L) return { tipo: 'plantar', texto: `Armar la carga en ${L.en}`, mantener: true }; }
    if (S.estado === 'puesta' && m.team === this.sab.defiende && enRadio(m, S.pos, 2.3)) return { tipo: 'desarmar', texto: 'Desarmar la carga', mantener: true };
    return null;
  },
  _sabJugador(dt) {
    const S = this.sab, m = this.me, input = this.ctx.input, A = (this.accion = this.accionSab()), W = this.weapons; let ocupa = false;
    if (S.portador === m && (input.pressed('KeyB') || this.touchSuelta)) { const s = Math.sin(m.yaw), c = Math.cos(m.yaw); this._cae(m, m.pos.x - s * 1.2, m.pos.z - c * 1.2); }
    this.touchSuelta = false; W.llevaCarga = S.portador === m;
    if (A && !A.aviso) {
      const firme = Math.hypot(m.vel.x, m.vel.z) < 1.4;
      if (!A.mantener) { if (input.pressed('KeyE') || this.touchUse) this._agarra(m); }
      else if ((input.held('KeyE') || this.touchHold) && firme) { ocupa = true; this._hacer(m, A.tipo, dt); }
    }
    this._ocSab = ocupa;
    return !!A && !A.aviso;
  },

  /* ------------------------------------------------------------ final */

  _cineInicio() {
    if (this._silent) return; const m = this.me; m.vehicle?.saca(m); this.setPlayerActive(false); this._ocupado = false; this._espCae(m); m.alive = false; m.deadT = 99;
    this.cine = { t: 0, gana: this.over.winner, motivo: this.over.motivo, prox: 0, n: 0, a: this.rnd() < 0.5 ? -1 : 1 }; const S = this.sab.sitio;
    if (S) this.cine.p = S.id === 's1' ? new THREE.Vector3(17.5, PISO + 6.4, -5) : new THREE.Vector3(3, PISO + 5.4, 15); if (this.over.motivo === 'bomba') this.player.addTrauma?.(1);
  },
  _boom(p, r, tipo = 'bomba') { this.ctx.events.emit('explosion', { position: p.clone(), radius: r, damage: 0, impulse: 0, tipo, suelo: 'metal', piso: p.y - 1, polvo: this.world.polvo }); },
  _cinePaso(dt) {
    const C = this.cine, cam = this.ctx.camera, I = this.world.interior, pie = I.F.patas, G = pie ? 0 : I.baseY; C.t += dt; const t = C.t, R = (a) => (Math.random() - 0.5) * 2 * a;
    I.alarma = C.gana === this.sab.ataca ? 1 : Math.max(0, I.alarma - dt);
    if (C.gana === this.sab.ataca) {
      if (t < 2.4 && C.p) {                              // adentro: el sitio revienta
        const S = this.sab.sitio, tr = 0.12 * (1 - t / 3); cam.position.copy(C.p).add(_v.set(R(tr), R(tr), R(tr))); cam.lookAt(S.mira[0], PISO + 2.5, S.mira[1]); this._setFov(74); I.falla = 1;
        if ((C.prox -= dt) < 0) { C.prox = 0.24; this._boom(_v.set(S.mira[0] + R(6), PISO + 1 + Math.random() * 6, S.mira[1] + R(6)), 5 + Math.random() * 4, C.n++ % 2 ? 'artilleria' : 'bomba'); }
        return;
      }
      const u = t - 2.4, k = smooth(0, 1, clamp01((u - 0.6) / 6.4)), a = 2.55 + u * 0.035; I.caer(k); I.falla = 1;
      const D = pie ? Math.max(112, 150 - u * 2) : Math.max(108, 132 - u * 2); cam.position.set(Math.cos(a) * D, pie ? Math.min(60, 26 + u * 1.6) : G + 20 + u * 1.5, Math.sin(a) * D); cam.position.x += R(0.35 * (1 - k)); cam.position.y += R(0.35 * (1 - k)); cam.lookAt(0, pie ? lerp(60, 30, k) : G + lerp(22, 17, k), 0); this._setFov(60);
      const baja = pie ? 36 * k * k : 4 * k * k, piso = pie ? 50 : G + 8, alza = pie ? 32 : I.alto * 0.6, s = Math.sin(a), c = Math.cos(a), cara = (alto) => (Math.random() < 0.5 ? _v.set(Math.sign(c) * 61, alto - baja, R(34)) : _v.set(R(54), alto - baja, Math.sign(s) * 42));   // un punto del casco del lado de la cámara
      if ((C.prox -= dt) < 0 && u < 9) {
        C.prox = u < 5 ? 0.12 : 0.3; this._boom(cara(piso + Math.random() * alza), 9 + Math.random() * 9, C.n++ % 3 ? 'bomba' : 'artilleria');
        for (let i = 0; i < 3; i++) this.humo(_w.copy(_v), 8 + Math.random() * 6, { vel: _d.set(R(3), 7 + Math.random() * 7, R(3)), gris: 0.09, vida: 6, alfa: 0.6, freno: 0.4, fuego: 0.9 });
      }
      if (u > 0.6 && Math.random() < dt * 12) this.humo(cara(pie ? 78 + Math.random() * 10 : G + I.alto * 0.7), 15, { vel: _d.set(2, 10, 0), gris: 0.07, vida: 9, alfa: 0.6, freno: 0.2, fuego: 0.35 });
      if (k > 0.86 && !C.piso) {                         // toca el suelo: polvo por todo el contorno
        C.piso = true; this.sound('retumbo', null); const y0 = this.world.terrain.height(0, 0);
        for (let i = 0; i < 34; i++) { const b = i / 34 * Math.PI * 2, x = Math.cos(b), z = Math.sin(b); this.humo(_w.set(x * 62, y0 + 3, z * 46), 20 + Math.random() * 10, { vel: _d.set(x * 16, 3 + Math.random() * 4, z * 16), gris: 0.62, vida: 7, alfa: 0.75, freno: 0.8 }); }
      }
      if (C.piso && (C.sac = (C.sac ?? 1) - dt) > 0) { cam.position.x += R(0.9 * C.sac); cam.position.y += R(0.9 * C.sac); }
    } else {                                             // la fortaleza sigue en pie y saluda con los cañones
      const a = 2.7 + t * 0.045 * C.a, D = Math.max(pie ? 140 : 118, (pie ? 172 : 146) - t * 3); cam.position.set(Math.cos(a) * D, pie ? Math.min(40, 9 + t * 1.1) : G + 10 + t, Math.sin(a) * D); cam.lookAt(0, pie ? 62 : G + I.alto * 0.42, 0); this._setFov(60);
      if ((C.prox -= dt) < 0 && t > 0.7) { C.prox = t < 9 ? 1.5 : 5; const z = [-16, 16, -8, 8][C.n++ % 4]; _v.set(pie ? -46 : -58, pie ? 92 : G + I.alto * 0.55, z); this.boca('obus', _v, _w.set(-0.9, 0.35, z * 0.01).normalize()); this._boom(_v, 2.2, 'obus'); this.sound('retumbo', null); }
    }
  },

  /** Tomas del menú y del despliegue: por afuera, y después sala por sala. */
  _tomas(dt) {
    const M = this.world.map, cam = this.ctx.camera; this._toT = (this._toT ?? 0) + dt; const L = 9, n = M.tomas.length * 2, i = Math.floor(this._toT / L) % n, u = (this._toT % L) / L;
    if (i % 2 === 0) { const a = 2.2 + i * 0.7 + u * 0.22; const I = this.world.interior, G = I.F.patas ? null : I.baseY, D = G == null ? 158 : 138; cam.position.set(Math.cos(a) * D, G == null ? 16 + 10 * u + (i % 4) * 9 : G + 14 + 8 * u + (i % 4) * 7, Math.sin(a) * D); cam.lookAt(0, G == null ? 48 : G + I.alto * 0.36, 0); this._setFov(56); return; }
    const [a, b] = M.tomas[(i - 1) / 2]; _v.set(b[0] - a[0], 0, b[2] - a[2]).normalize(); cam.position.set(a[0] - _v.z * (u - 0.5) * 2.6 + _v.x * u, PISO + a[1], a[2] + _v.x * (u - 0.5) * 2.6 + _v.z * u); cam.lookAt(b[0], PISO + b[1], b[2]); this._setFov(66);
  },
};
