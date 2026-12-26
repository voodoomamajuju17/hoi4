import * as THREE from 'three';
import { clamp, clamp01, lerp, angDiff } from './noise.js';

/**
 * TU ESCUADRÓN — tres bots que van con el jugador y le hacen caso, los heridos que se pueden levantar y el golpe cuerpo a cuerpo.
 *   órdenes   sigue · punto (tomar o defender) · aca (cubrir un lugar) · ataca (un blanco) · sube (a un vehículo) · libre
 *   heridos   el que cae por una bala queda en el suelo un rato: un compañero lo levanta y no se pierde el refuerzo
 * Los dos bandos levantan a los suyos con los de Apoyo, así que nadie sale con ventaja. Se mezcla con WarSystem.
 */
export const HERIDO = { jugador: 18, espera: 20, cura: 3.2, apoyo: 1.7, vida: 55, alcance: 2.3 };
/** De esto no se vuelve: explosiones grandes, choques y las defensas de la base. */
const SIN_VUELTA = new Set(['Cañón', 'Cohete', 'Explosión', 'Vehículo', 'Artillería', 'Bomba', 'Misil', 'Atropello', 'Accidente', 'Defensa de la base', 'Repliegue', 'Carga de Bioacero', 'Caída de la fortaleza']);
const LEJOS = 85, CERCA = 55;                          // a partir de acá el escuadrón pelea por su cuenta hasta que te acerques
const PUESTO = [[-2.8, 2.2], [2.9, 2.6], [0.5, 5.2]];  // formación en marcha: al costado y atrás
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _q = { x: 0, z: 0 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Lo que contestan por radio. {x} es el nombre del lugar o del blanco. */
const RADIO = {
  EFE: {
    sigue: ['Vamos con vos.', 'Detrás tuyo.', 'Te seguimos.'], punto: ['Vamos a {x}.', 'Tomamos {x}.', 'En marcha a {x}.'], defiende: ['Aguantamos {x}.', '{x} no se entrega.'],
    aca: ['Cubrimos acá.', 'Nos quedamos.', 'Posición tomada.'], ataca: ['Lo tengo.', 'A ese.', 'Fuego sobre {x}.'], sube: ['Subimos.', 'A bordo.'], baja: ['Bajamos.'], libre: ['Nos arreglamos.', 'Vamos por la nuestra.'],
    abatido: ['Cayó.', 'Uno menos.', 'Blanco abatido.'], cae: ['¡Me dieron!', '¡Estoy en el suelo!'], voy: ['¡Aguantá, voy!', '¡Ya llego, no te duermas!'], arriba: ['Arriba, que falta.', 'Listo, seguí.'], gracias: ['Te debo una.', 'Gracias.'], muerto: ['Perdimos a {x}.'], vuelve: ['Me reincorporo.', 'Ya estoy con ustedes.'], nadie: ['No llego, hay demasiado fuego.'], artilleria: ['Fuego en camino.'],
  },
  ASC: {
    sigue: ['Seguimiento activo.', 'Unidad en formación.'], punto: ['Trayecto a {x}.', 'Objetivo: {x}.'], defiende: ['Defensa de {x}.', '{x}: posición asignada.'],
    aca: ['Posición fijada.', 'Cobertura en curso.'], ataca: ['Blanco asignado.', 'Prioridad: {x}.'], sube: ['Embarcando.'], baja: ['Descenso.'], libre: ['Criterio propio habilitado.'],
    abatido: ['Blanco eliminado.', 'Tarea cumplida.'], cae: ['Chasis dañado.', 'Unidad fuera de servicio.'], voy: ['Reparación en camino.', 'Mantenga la posición.'], arriba: ['Reparación completa.', 'Unidad operativa.'], gracias: ['Agradecimiento registrado.'], muerto: ['Se perdió a {x}.'], vuelve: ['Unidad repuesta.', 'Reincorporado al turno.'], nadie: ['Ruta bloqueada.'], artilleria: ['Tiro confirmado.'],
  },
};

export const ESCUADRON = {
  _escInicio(sq) {
    this.esc = sq; if (!sq) return;
    const B = this.world.map.bases[sq.team], y = this.world.floor(B.x, B.z), nada = { EFE: 0, ASC: 0 };
    Object.assign(sq, { mia: true, orden: { tipo: 'sigue', t: 0 }, visto: this.time, lejos: false, blanco: null });
    this.flagById.yo = { id: 'yo', name: 'vos', x: B.x, z: B.z, y, owner: null, count: nada, propio: true };
    this.flagById.ord = { id: 'ord', name: 'ahí', x: B.x, z: B.z, y, owner: sq.team, count: nada, propio: true };
    const N = this.world.nav; for (const k of ['yo', 'ord']) { delete N.fields[k]; delete N.vfields[k]; }
    this._campoT = { yo: 0, ord: 0 }; this._mandoT = 0; this._radioT = -9; this.auxilio = null;
  },

  /* ----------------------------------------------------------- órdenes */

  /** Orden al escuadrón. `o`: { f } el punto, { pos } el lugar, { blanco } a quién, { v } el vehículo. */
  ordenar(tipo, o = {}) {
    const q = this.esc, me = this.me; if (!q || this.over) return false;
    const vivos = q.members.filter((m) => m.alive), O = this.flagById.ord;
    if (tipo === 'baja') { let n = 0; for (const m of vivos) if (m.vehicle) { m.subeT = this.time + 20; this.exitVehicle(m); n++; } if (!n) return false; this._contesta('baja'); q.orden = { tipo: 'sigue', t: this.time, pie: true }; q.until = 0; return true; }
    q.orden = { tipo, t: this.time, ...o }; q.until = 0; q.blanco = tipo === 'ataca' ? o.blanco : null; q.lejos = false;
    if (tipo === 'aca') {
      _q.x = o.pos.x; _q.z = o.pos.z; if (this.world.nav.blocked(_q.x, _q.z)) this.world.nav.libreCerca(q.team, _q.x, _q.z, 6, _q);
      this._mueveOrden(_q.x, _q.z, 'ahí');
    } else if (tipo === 'ataca') this._mueveOrden(o.blanco.pos.x, o.blanco.pos.z, o.blanco.name);
    else if (tipo === 'sube') this._mueveOrden(o.v.pos.x, o.v.pos.z, o.v.name);
    O.owner = tipo === 'aca' ? q.team : null;
    if (tipo === 'ataca') o.blanco.spotted = Math.max(o.blanco.spotted ?? 0, this.time + 6);
    for (const m of vivos) {
      m.cub = m.quiere = m.subeA = null; m.wander.t = 0; m.form = null; m.cubT = this.time + 0.6;
      if (tipo === 'sube') { if (!m.vehicle) { m.subeA = o.v; m.subeFin = this.time + 22; } }
      else if (m.vehicle && !m.vehicle.def.fija && m.vehicle.driver === me && tipo !== 'sigue' && tipo !== 'libre' && this._enTierra(m.vehicle)) { m.subeT = this.time + 20; this.exitVehicle(m); }
      else if (m.vehicle?.def.fija && tipo !== 'libre') this.exitVehicle(m);
    }
    const f = o.f; this._contesta(tipo === 'punto' && f.owner === q.team ? 'defiende' : tipo, tipo === 'punto' ? (f.sitio ? 'el ' : '') + f.name : tipo === 'ataca' ? o.blanco.name : '');
    this.ctx.events.emit('war:orden', { orden: q.orden });
    return true;
  },
  _mueveOrden(x, z, name) { const O = this.flagById.ord; O.x = x; O.z = z; O.y = this.world.floor(x, z); O.name = name ?? O.name; this._campoEsc('ord'); },
  _enTierra(v) { return !v.def.fly || v.ground || v.alt < 2.5; },

  /** Qué orden corresponde a lo que el jugador está mirando. */
  contexto() {
    const me = this.me, cam = this.ctx.camera, P = this.phys, t = me.team, dir = _d.set(0, 0, -1).applyQuaternion(cam.quaternion).clone(), o = cam.position;
    const ang = (x, y, z) => { _v.set(x, y, z).sub(o); const d = _v.length(); return [Math.acos(clamp(_v.dot(dir) / d, -1, 1)), d]; };
    let b = null, bs = 1;
    const ve = (x, y, z, v) => { if (v) v.collider.enabled = false; const r = P.lineOfSight(o, _w.set(x, y, z), P.MASK.WORLD); if (v) v.collider.enabled = true; return r; };
    const prueba = (x, y, z, radio, max, hecho, v) => { const [a, d] = ang(x, y, z); if (d > max) return; const s = a / Math.max(0.028, radio / d); if (s < bs && ve(x, y, z, v)) { bs = s; b = hecho; } };
    for (const s of this.soldiers) if (s.alive && s.team !== t && !(s.vehicle && !s.vehicle.def.fija)) prueba(s.pos.x, s.pos.y + 1.1, s.pos.z, 1.1, 200, { tipo: 'ataca', blanco: s });
    for (const v of this.vehicles) {
      if (!v.alive || v === me.vehicle) continue;
      if (v.team !== t) { if (v.driver) prueba(v.pos.x, v.pos.y + 1.2, v.pos.z, 3, 300, { tipo: 'ataca', blanco: v }, v); }
      else if (!v.def.fija && !v.def.avion && this._enTierra(v) && this._plaza(v) >= 0) prueba(v.pos.x, v.pos.y + 1.2, v.pos.z, 2.6, 60, { tipo: 'sube', v }, v);
    }
    if (b) return b;
    if (me.vehicle) me.vehicle.collider.enabled = false; const h = P.raycast(o, dir, 260, P.MASK.WORLD); if (me.vehicle) me.vehicle.collider.enabled = true;
    const px = h.hit ? h.point.x + h.normal.x * 0.7 : 0, pz = h.hit ? h.point.z + h.normal.z * 0.7 : 0, dp = h.hit ? Math.hypot(px - me.pos.x, pz - me.pos.z) : 0;
    for (const f of [...this.flags, ...(this.sab?.sitios ?? [])]) {
      const [a, d] = ang(f.x, f.y + (f.r ? 2 : 6), f.z), dentro = h.hit && Math.hypot(px - f.x, pz - f.z) < (f.r ?? 14), s = a / Math.max(0.05, 7 / d);
      if ((dentro && dist(me.pos, f) > (f.r ?? 14)) || s < bs) { b = { tipo: 'punto', f }; bs = Math.min(bs, s); }
    }
    if (b) return b;
    if (!h.hit || dp < 3.5 || dp > 150) return { tipo: 'sigue' };
    return { tipo: 'aca', pos: { x: px, z: pz } };
  },
  /** Punto más parecido a hacia donde mira el jugador, para la rueda. */
  puntoMirado() {
    const cam = this.ctx.camera, me = this.me; _d.set(0, 0, -1).applyQuaternion(cam.quaternion); let b = null, bs = 1e9;
    for (const f of [...this.flags, ...(this.sab?.sitios ?? [])]) { const d = dist(f, me.pos), a = Math.abs(angDiff(Math.atan2(-(f.x - cam.position.x), -(f.z - cam.position.z)), Math.atan2(-_d.x, -_d.z))), s = a * 60 + d * 0.12; if (s < bs) { bs = s; b = f; } }
    return b;
  },
  _plaza(v) { return !v.driver ? 0 : v.vacante(); },

  /** Objetivo del escuadrón del jugador, o null si va por su cuenta. */
  _metaEsc(q) {
    const o = q.orden, me = this.me;
    if (o.tipo === 'libre') return null;
    if (o.tipo === 'punto') return o.f.id;
    if (o.tipo === 'aca' || o.tipo === 'ataca' || o.tipo === 'sube') return 'ord';
    if (this.time - q.visto > 20 || q.lejos) return null;
    if (me.vehicle && !me.vehicle.def.fija && !this._enTierra(me.vehicle) && !q.members.some((m) => m.alive && m.vehicle === me.vehicle)) return null;
    if (!this.world.nav.fields.yo) this._campoEsc('yo');
    return 'yo';
  },

  /** Recalcula el camino hacia el jugador o hacia la orden, solo hasta donde está el escuadrón. */
  _campoEsc(k) {
    const N = this.world.nav, O = this.flagById[k], q = this.esc, L = q.members.filter((m) => m.alive); let maneja = false;
    for (const m of L) if (m.vehicle && !m.asiento && !m.vehicle.def.fly && !m.vehicle.def.fija) maneja = true;
    const n = N.campoHasta(k, O.x, O.z, L.map((m) => m.pos), 16, maneja);
    this._campoT[k] = this.time + 0.35 + n / 90000; O.fx = O.x; O.fz = O.z;
  },

  _escPaso(dt) {
    this._heridos(dt);
    const q = this.esc; if (!q || this.over) return;
    const me = this.me, N = this.world.nav, Y = this.flagById.yo, O = this.flagById.ord, vivos = q.members.filter((m) => m.alive);
    if (me.alive || me.caido) { q.visto = this.time; Y.x = me.pos.x; Y.z = me.pos.z; Y.y = this.world.floor(me.pos.x, me.pos.z); }
    const falta = (k) => vivos.some((m) => N.dist(k, m.pos.x, m.pos.z) > 1e8 && !N.blocked(m.pos.x, m.pos.z)) || vivos.some((m) => m.vehicle && !m.asiento && !m.vehicle.def.fly && !m.vehicle.def.fija && !N.vfields[k] && !this.world.map.interior);
    if ((q.goal === 'yo' || me.caido) && this.time > this._campoT.yo && (!N.fields.yo || Math.hypot(Y.x - Y.fx, Y.z - Y.fz) > 2 || falta('yo'))) this._campoEsc('yo');
    if (q.goal === 'ord' && this.time > this._campoT.ord && (!N.fields.ord || Math.hypot(O.x - O.fx, O.z - O.fz) > 1 || falta('ord'))) this._campoEsc('ord');
    if ((this._mandoT -= dt) > 0) return; this._mandoT = 0.4;
    // lejos del jugador, o si hace rato que no está, pelean solos; al acercarse vuelven a seguirlo
    if (this.time - q.visto > 20) { if (!q.lejos && q.orden.tipo === 'sigue') { q.lejos = true; q.until = 0; } }
    else if (vivos.length && q.orden.tipo === 'sigue') { let x = 0, z = 0; for (const m of vivos) { x += m.pos.x / vivos.length; z += m.pos.z / vivos.length; } const d = Math.hypot(x - Y.x, z - Y.z), antes = q.lejos; q.lejos = this.time - q.orden.t < 25 ? false : antes ? d > CERCA : d > LEJOS; if (antes !== q.lejos) q.until = 0; }
    const v = me.vehicle && !me.vehicle.def.fija ? me.vehicle : null, o = q.orden;
    for (const m of vivos) {
      if (q.goal === 'yo' && !m.vehicle && dist(m.pos, Y) > 19) { m.cub = null; m.cubT = m.avanzaT = this.time + 0.9; }       // que no se queden cubiertos allá atrás
      // si el jugador maneja, se suben; si se baja, se bajan
      if (o.tipo === 'sigue' && !o.pie && v && !m.vehicle && !m.subeA && !v.def.avion && this._enTierra(v) && Math.abs(v.speed) < 4 && dist(m.pos, v.pos) < 32 && !(m.target && m.lostT < 0.6) && this._plaza(v) >= 0) { m.subeA = v; m.subeFin = this.time + 14; }
      if (o.tipo === 'sigue' && m.vehicle && !m.vehicle.def.fija && m.vehicle.conJefe && m.vehicle !== v && this._enTierra(m.vehicle) && me.alive) { m.subeT = this.time + 8; this.exitVehicle(m); }
    }
    for (const x of this.vehicles) x.conJefe = x === v || (x.conJefe && vivos.some((m) => m.vehicle === x));
    if (!v) o.pie = false;
    if (o.tipo === 'sube' && (!o.v.alive || this.time - o.t > 25 || vivos.every((m) => m.vehicle === o.v) || (this._plaza(o.v) < 0 && !vivos.some((m) => m.subeA)))) { q.orden = { tipo: 'sigue', t: this.time }; q.until = 0; }
    if (o.tipo === 'ataca') {
      const b = o.blanco;
      if (!b.alive) { this._contesta('abatido'); q.orden = { tipo: 'sigue', t: this.time }; q.blanco = null; q.until = 0; }
      else if (this.time - o.t > 60) { q.orden = { tipo: 'sigue', t: this.time }; q.blanco = null; q.until = 0; }
      else if (vivos.some((m) => m.target === b && m.visible) || b.spotted > this.time) { b.spotted = Math.max(b.spotted ?? 0, this.time + 1); if (Math.hypot(b.pos.x - O.x, b.pos.z - O.z) > 4) { O.x = b.pos.x; O.z = b.pos.z; O.y = this.world.floor(O.x, O.z); } }
    }
  },

  /** Artillería de la campaña: ocho proyectiles sobre el lugar marcado, cuatro segundos después. */
  pideFuego(pos) {
    const A = this.apoyo; if (!A || A.tiros <= 0 || this.over || this._fuego.length) return false;
    A.tiros--; this._radioT = -9; this._contesta('artilleria'); this._fuego.push({ x: pos.x, z: pos.z, y: this.world.floor(pos.x, pos.z), t: 4, n: 8 }); return true;
  },
  _fuegoPaso(dt) {
    for (const F of this._fuego) {
      if ((F.t -= dt) > 0) continue; F.t = 0.3 + this.rnd() * 0.45; F.n--;
      const a = this.rnd() * 6.283, r = Math.sqrt(this.rnd()) * 12, x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r, B = this.world.map.bases[this.me.team], l = Math.hypot(F.x - B.x, F.z - B.z) || 1;
      _v.set(((F.x - B.x) / l) * 0.42, -1, ((F.z - B.z) / l) * 0.42).normalize(); const y = this.world.floor(x, z), h = 130; _w.set(x + (_v.x / _v.y) * h, y + h, z + (_v.z / _v.y) * h);
      this.launch({ kind: 'proyectil', pos: _w, dir: _v, speed: 85, dmg: 170, r: 8, team: this.me.team, owner: this.me, fuse: 6, how: 'Artillería', caida: _p.set(x, y, z), vuelo: h / (-_v.y * 85) });
    }
    this._fuego = this._fuego.filter((F) => F.n > 0);
  },

  /** Radio: corto y sin pisarse. */
  _contesta(que, x = '', quien = null, prob = 1) {
    if (this._silent || this.time - this._radioT < 1.6 || this.rnd() > prob) return;
    const q = this.esc; quien ??= q?.members.filter((m) => m.alive).sort((a, b) => dist(a.pos, this.me.pos) - dist(b.pos, this.me.pos))[0]; if (!quien) return;
    const L = RADIO[quien.team][que]; if (!L) return; this._radioT = this.time;
    const t = L[(this.rnd() * L.length) | 0].replace('{x}', x); this.ctx.events.emit('war:radio', { quien, texto: t[0].toUpperCase() + t.slice(1) });
    if (quien.team === 'EFE') this.audio.bark?.(que === 'cae' ? 'hurt' : que === 'punto' || que === 'voy' ? 'advance' : 'copy', null, { radio: true, level: 0.55, voice: quien.name.length * 7 + quien.name.charCodeAt(6) });
    else this.audio.play?.('tonos', null, { level: 0.16, sube: que !== 'cae' && que !== 'muerto', bus: 'ui' });
  },

  /* ----------------------------------------------- reaparecer con el jugador */

  /** El que vuelve sale cerca del jugador si está tranquilo. Devuelve true si ya se resolvió (o si conviene esperar un poco). */
  _salirConJefe(b) {
    const me = this.me, N = this.world.nav, o = b.squad.orden.tipo; if (!me.alive || o === 'punto' || o === 'aca') return false;
    const v = me.vehicle && !me.vehicle.def.fija ? me.vehicle : null;
    if (v) { const i = this._plaza(v); if (i < 0 || v.def.avion || v.age < 2) return false; b.spawn(v.pos.x, v.pos.z, v.yaw); if (this.enterVehicle(b, v, i)) { this._contesta('vuelve', '', b); return true; } }
    const espera = (b.esperaJ = (b.esperaJ ?? 0) + 1) < 9;
    if (this.time - (me.golpeT ?? -9) < 3.5 || this.soldiers.some((s) => s.alive && s.team !== b.team && s.pos.distanceToSquared(me.pos) < 380)) { if (!espera) return false; b.respawnT = 1; return true; }
    for (let i = 0; i < 26; i++) {
      const a = me.yaw + Math.PI + (this.rnd() - 0.5) * 2.6, r = 6 + this.rnd() * 9, x = me.pos.x - Math.sin(a) * r, z = me.pos.z - Math.cos(a) * r;
      if (N.blocked(x, z) || !N.clear(x, z, me.pos.x, me.pos.z) || Math.abs(this.world.floor(x, z) - me.pos.y) > 4) continue;
      b.spawn(x, z, me.yaw); this._contesta('vuelve', '', b); return true;
    }
    return false;
  },
  /** Compañero con el que puede salir el jugador: { m, ok }. */
  _salidaEsc() {
    const q = this.esc; if (!q) return null; let b = null, bs = -1;
    for (const m of q.members) {
      if (!m.alive || m.vehicle?.def.fija) continue; const v = m.vehicle;
      const ok = v ? !v.def.avion && (this._plaza(v) >= 0 || v.driver?.isBot) : !(m.target && m.lostT < 2) && !(m.peligro && this.time - m.peligro.t < 3), s = (ok ? 10 : 0) + (v ? 0 : 2) + m.hp / 100;
      if (s > bs) { bs = s; b = { m, ok }; }
    }
    return b;
  },
  _lugarJunto(m, out) {
    const N = this.world.nav;
    for (let i = 0; i < 30; i++) { const a = this.rnd() * 6.283, r = 2.2 + this.rnd() * 3.5, x = m.pos.x + Math.cos(a) * r, z = m.pos.z + Math.sin(a) * r; if (!N.blocked(x, z) && N.clear(x, z, m.pos.x, m.pos.z)) { out.x = x; out.z = z; return true; } }
    out.x = m.pos.x; out.z = m.pos.z; return false;
  },

  /* ------------------------------------------------------------ heridos */

  _puedeCaer(t, how) { return !SIN_VUELTA.has(how) && !(this.world.map.interior && t.pos.y < 30) && !this.over; },
  /** ¿Hay alguien que pueda venir a levantar al jugador? */
  _hayAyuda() { const m = this.me; return this.soldiers.some((s) => s.isBot && s.alive && s.team === m.team && !(s.vehicle && !s.vehicle.def.fija) && dist(s.pos, m.pos) < (s.squad.mia ? 60 : s.cls === 'apoyo' ? 24 : 12)); },
  /** ¿Se queda esperando en el suelo en vez de volver a la base? */
  _aguanta(s) {
    const C = s.caido, me = this.me; if (!C) return false; if (C.t > HERIDO.espera) { s.caido = null; return false; }
    return this.time - (C.kt ?? -9) < 0.4 || !!C.ayuda || (s.squad.mia && me.alive && !me.vehicle && dist(me.pos, C) < 32);
  },
  _heridos(dt) {
    const me = this.me; let hay = false;
    for (const s of this.soldiers) {
      const C = s.caido; if (!C) continue; hay = true; C.t += dt;
      const M = s.view?.muneco; if (M) { C.x = s.view.mesh.position.x; C.z = s.view.mesh.position.z; C.y = s.view.mesh.position.y; M.espera = true; } else { C.x = s.pos.x; C.y = s.pos.y; C.z = s.pos.z; }
      if (C.k > 0 && this.time - C.kt > 0.3) C.k = 0;
      if (s.isPlayer && C.t > HERIDO.jugador) this._rendirse();
    }
    if (!hay || (this._auxT = (this._auxT ?? 0) - dt) > 0) return; this._auxT = 0.4;
    const N = this.world.nav;
    for (const c of this.soldiers) {
      const C = c.caido; if (!C) continue;
      if (C.ayuda && (!C.ayuda.alive || C.ayuda.auxilia?.quien !== c)) C.ayuda = null; if (C.ayuda) continue;
      let b = null, bd = 1e9;
      for (const s of this.soldiers) {
        if (!s.isBot || !s.alive || s === c || s.team !== c.team || s.tarea || s.auxilia || (s.vehicle && !(c.isPlayer && s.vehicle.def.fija && s.squad.mia))) continue;
        const d = dist(s.pos, C), al = c.isPlayer ? (s.squad.mia ? 60 : s.cls === 'apoyo' ? 24 : 12) : c.squad.mia && s.squad.mia ? 22 : s.cls === 'apoyo' ? 15 : 0; if (d > al) continue;
        const pelea = s.target && s.lostT < 1; if (pelea && !(c.isPlayer && s.squad.mia && (d < 9 || C.t > 2.5))) continue;
        if (!N.clear(s.pos.x, s.pos.z, C.x, C.z) && !(c.isPlayer && N.fields.yo && N.dist('yo', s.pos.x, s.pos.z) < 90)) continue;
        const k = d + (pelea ? 12 : 0) - (s.cls === 'apoyo' ? 6 : 0); if (k < bd) { bd = k; b = s; }
      }
      if (!b) continue;
      if (b.vehicle) this.exitVehicle(b);
      C.ayuda = b; b.auxilia = { tipo: 'levantar', quien: c, x: C.x, z: C.z, campo: c.isPlayer && N.fields.yo ? 'yo' : undefined, ya: !!c.isPlayer, t: this.time }; b.cub = b.quiere = b.subeA = null;
      if (c.isPlayer) {
        this._contesta('voy', '', b);
        // tapa al herido con humo si el que le tiró sigue a la vista
        const q = this.esc, e = me.killer; if (q && this.time > (q.humoT ?? 0) && e?.alive && bd > 7 && dist(b.pos, C) < 36) { q.humoT = this.time + 40; const l = dist(e.pos, C) || 1; b.lanza('humo', C.x + (e.pos.x - C.x) / l * 5, C.y + 0.2, C.z + (e.pos.z - C.z) / l * 5); }
      }
    }
    for (const s of this.soldiers) { const A = s.auxilia; if (!A) continue; if (!A.quien.caido || this.time - A.t > 16) { if (A.quien.caido?.ayuda === s) A.quien.caido.ayuda = null; s.auxilia = null; } else { A.x = A.quien.caido.x; A.z = A.quien.caido.z; } }
  },
  /** Un paso de la curación: hay que llamarla en cada cuadro. */
  _levantar(quien, c, dt) {
    const C = c.caido; if (!C || this.over) return; if (C.por !== quien) { if (this.time - (C.kt ?? -9) < 0.2) return; C.k = 0; C.por = quien; }
    C.k += (dt * (quien.mej?.auxilio ?? 1)) / (quien.cls === 'apoyo' ? HERIDO.apoyo : HERIDO.cura); C.kt = this.time;
    if ((C.tic = (C.tic ?? 0) - dt) < 0) { C.tic = 0.55; if (quien.isPlayer || c.isPlayer || quien.pos.distanceToSquared(this.ctx.camera.position) < 400) this.audio.play?.('cloth', quien.isPlayer || c.isPlayer ? null : quien.pos, { level: 0.9 }); }
    if (C.k >= 1) this._revive(c, quien);
  },
  _revive(c, by) {
    const C = c.caido, N = this.world.nav, medico = by.cls === 'apoyo'; c.caido = null; if (by.auxilia?.quien === c) by.auxilia = null;
    c.deaths = Math.max(0, c.deaths - 1); if (C.desc) this.tickets[c.team]++;
    by.score += 100; by.levanto = (by.levanto ?? 0) + 1;
    if (c.isPlayer) {
      c.alive = true; c.killer = null; c.safeUntil = this.time + 1.6; this._lastBy = null;
      this.player.health.reset(true); this.player.health.value = medico ? 100 : HERIDO.vida;
      this.setPlayerActive(true); this.player.teleport(_v.set(c.pos.x, this.world.floor(c.pos.x, c.pos.z) + 1.72, c.pos.z), C.yaw ?? c.yaw); this.player.movement.pitch = 0;
      if (by.squad?.mia) this._radioT = -9; this._contesta('arriba', '', by); this.ctx.events.emit('war:revivido', { por: by }); return;
    }
    const p = { x: C.x, z: C.z }; if (N.blocked(p.x, p.z)) N.libreCerca(c.team, p.x, p.z, 4, p);
    const yaw = c.yaw; c.spawn(p.x, p.z, yaw); c.hp = medico ? 100 : HERIDO.vida; c.view.crouch = 1; c.view.agacha = 0.7; c.cd = 1;
    if (by.isPlayer) { this.note('Compañero levantado', '+100', c.name); this._contesta('gracias', '', c); }
  },
  _rendirse() { const m = this.me, C = m.caido; if (!C) return; if (C.ayuda?.auxilia) C.ayuda.auxilia = null; m.caido = null; m.deadT = 1.4; this._dead = { p: this.ctx.camera.position.clone(), yaw: C.yaw }; this.ctx.events.emit('war:rendido', {}); },

  /** Tirado en el piso: cámara baja, de costado; se puede mirar alrededor. */
  _camCaido(dt) {
    const me = this.me, C = me.caido, cam = this.ctx.camera, I = this.ctx.input;
    me.respawnT = Math.max(0, me.respawnT - dt);
    C.yaw0 ??= C.yaw = this._dead.yaw; C.pitch ??= 0.12;
    C.yaw = C.yaw0 + clamp(angDiff(C.yaw - I.look.x * 0.6 - I.stick.lookX * 1.4 * dt, C.yaw0), -1.5, 1.5); C.pitch = clamp(C.pitch - I.look.y * 0.6 - I.stick.lookY * dt, -0.35, 0.8);
    const k = clamp01(C.t / 0.55), s = k * k * (3 - 2 * k), f = this.world.floor(me.pos.x, me.pos.z), h = 0.34 + Math.sin(this.time * 1.5) * 0.012;
    _v.set(me.pos.x + Math.cos(C.yaw0) * 0.25, f + h, me.pos.z - Math.sin(C.yaw0) * 0.25);
    cam.position.lerpVectors(this._dead.p, _v, s); cam.position.y += Math.sin(k * Math.PI) * 0.06;
    cam.quaternion.setFromEuler(_e.set(lerp(-0.1, C.pitch, s) + Math.sin(this.time * 1.5) * 0.008, C.yaw, 0.62 * s, 'YXZ')); this._setFov(this.ctx.config.fov); cam.updateMatrixWorld();
    C.suelta = I.held('Space') && C.t > 0.8 && I.enabled !== false && !I.frozen ? (C.suelta ?? 0) + dt : 0;
    if (C.suelta > 0.7) this._rendirse();
  },

  /** El jugador levanta a un compañero. Devuelve si hay alguien a mano. */
  _auxJugador(dt) {
    const m = this.me, I = this.ctx.input; let b = null, bd = HERIDO.alcance;
    for (const s of this.soldiers) if (s.caido && s.isBot && s.team === m.team) { const d = dist(s.caido, m.pos); if (d < bd && Math.abs(s.caido.y - m.pos.y) < 1.7) { bd = d; b = s; } }
    this.auxilio = b; let oc = false;
    if (b && (I.held('KeyE') || this.touchHold) && Math.hypot(m.vel.x, m.vel.z) < 1.6) { oc = true; this._levantar(m, b, dt); }
    this._ocAux = oc; return !!b;
  },

  /* ------------------------------------------------------------- golpes */

  _golpeJugador(dt) {
    const I = this.ctx.input, W = this.weapons, vm = W.viewmodel, me = this.me; this._golT = Math.max(0, (this._golT ?? 0) - dt);
    if ((I.pressed('KeyF') || this.touchGolpe) && this._golT <= 0 && !(this._tira > 0) && !W.switching) {
      this._golT = 0.78; if (W.reloading) vm.stopClip(); vm.play('golpe'); W._fireTimer = Math.max(W._fireTimer, 0.42); this._gol = 0.13;
      this.audio.play?.('cloth', null, { level: 1.6 });
    }
    this.touchGolpe = false;
    if (!(this._gol > 0) || (this._gol -= dt) > 0) return;
    const cam = this.ctx.camera, P = this.phys, dir = _d.set(0, 0, -1).applyQuaternion(cam.quaternion); let b = null, bs = 0.62;
    for (const s of this.soldiers) {
      if (!s.alive || s.team === me.team || (s.vehicle && !s.vehicle.def.fija)) continue;
      _v.copy(s.pos); _v.y += s.crouched ? 0.8 : 1.2; _v.sub(cam.position); const d = _v.length(); if (d > 2.5) continue;
      const a = _v.dot(dir) / d; if (a > bs && P.lineOfSight(cam.position, _w.copy(s.pos).setY(s.pos.y + 1.1), P.MASK.WORLD)) { bs = a; b = s; }
    }
    if (b) {
      const atras = Math.cos(angDiff(b.yaw, Math.atan2(-(b.pos.x - me.pos.x), -(b.pos.z - me.pos.z)))) > 0.35 && !(b.target === me && b.lostT < 0.6), x = b.pos.x, y = b.pos.y + 1.2, z = b.pos.z;
      this.audio.play?.('impact', _w.set(x, y, z), { surface: b.team === 'EFE' ? 'flesh' : 'metal', energy: 1.3 }); this.player.addKick?.(0.02, -0.03, 0);
      this.hurt(b, atras ? 400 : 75, me, atras ? 'Golpe por la espalda' : 'Golpe'); this.audio.ui?.('hitmarker', 1);
    } else { const h = P.raycast(cam.position, dir, 1.9, P.MASK.WORLD); if (h.hit) { this.audio.play?.('impact', h.point, { surface: h.surface, energy: 0.9 }); this.player.addKick?.(0.015, 0.02, 0); } }
  },
  _golpeBot(b, T) {
    b.golT = 1.35; b.view.culatazo(); this.audio.play?.('impact', T.pos, { surface: T.team === 'EFE' ? 'flesh' : 'metal', energy: 1 });
    this.hurt(T, 48 * (0.7 + this.niveles[b.team].dmg * 0.4), b, 'Golpe', false, b.pos);
  },
};

/* ================================================================== bots */

/** Dónde se para cada uno cuando siguen al jugador. Deja en `out` { x, z, vel, corre, bajo }. */
export function formar(bot, w, dt, out) {
  const me = w.me, N = w.world.nav, q = bot.squad, F = (bot.form ??= { x: 0, z: 0, t: 0, quieto: 0, ax: 1e9, az: 1e9 });
  let i = 0; for (const m of q.members) { if (m === bot) break; if (m.alive && !m.vehicle) i++; }
  const v = Math.hypot(me.vel.x, me.vel.z); F.quieto = v < 0.7 || me.caido ? F.quieto + dt : 0;
  if (F.quieto < 0.7) {
    const a = v > 0.7 ? Math.atan2(-me.vel.x, -me.vel.z) : me.yaw, [l, b] = PUESTO[i % 3], c = Math.cos(a), s = Math.sin(a), mas = me.vehicle ? 3 : 0, lx = l + Math.sign(l) * mas, lb = b + mas;
    F.x = me.pos.x + c * lx + s * lb + me.vel.x * 0.4; F.z = me.pos.z - s * lx + c * lb + me.vel.z * 0.4; F.t = 0;
    // pasillo angosto: en fila, por el mismo camino
    if (N.blocked(F.x, F.z) || !N.clear(me.pos.x, me.pos.z, F.x, F.z)) { const d = Math.hypot(me.pos.x - bot.pos.x, me.pos.z - bot.pos.z); out.fila = true; out.para = d < 2.4 + i * 1.7; out.vel = clamp(v * 1.05 + (d - 3) * 0.6, 2.6, 7.4); out.corre = d > 7; out.bajo = false; return out; }
  } else if ((F.t -= dt) <= 0 || Math.hypot(me.pos.x - F.ax, me.pos.z - F.az) > 4) {
    // el jugador se quedó: cada uno cubre un lado, sin taparle la vista
    const C = q.contact, E = w.world.map.bases[bot.enemy], hay = C && w.time - C.t < 20, tx = hay ? C.x : E.x, tz = hay ? C.z : E.z; let bs = -9; F.t = 7 + w.rnd() * 6; F.ax = me.pos.x; F.az = me.pos.z;
    for (let k = 0; k < 10; k++) {
      const a = w.rnd() * 6.283, r = 2.6 + w.rnd() * 5, x = me.pos.x - Math.sin(a) * r, z = me.pos.z - Math.cos(a) * r; if (N.blocked(x, z) || !N.clear(me.pos.x, me.pos.z, x, z)) continue;
      let s = N.cubre(x, z, tx, tz) * 0.9 + w.rnd() * 0.6 - Math.hypot(x - bot.pos.x, z - bot.pos.z) * 0.06; if (Math.abs(angDiff(a, me.yaw)) < 0.65) s -= 2.5;
      for (const m of q.members) if (m !== bot && m.alive && m.form && Math.hypot(m.form.x - x, m.form.z - z) < 2.6) s -= 1.6;
      if (s > bs) { bs = s; F.x = x; F.z = z; }
    }
    if (bs === -9) { F.x = bot.pos.x; F.z = bot.pos.z; }
    bot.mira = hay ? Math.atan2(-(tx - F.x), -(tz - F.z)) : me.yaw + [1.1, -1.1, Math.PI][i % 3];
  }
  const d = Math.hypot(F.x - bot.pos.x, F.z - bot.pos.z), lejos = Math.hypot(me.pos.x - bot.pos.x, me.pos.z - bot.pos.z);
  out.fila = false; out.x = F.x; out.z = F.z; out.para = d < 0.55; out.corre = d > 6.5; out.bajo = me.crouched && lejos < 9 ? true : out.para && F.quieto > 2.5 && i % 2 === 1;
  out.vel = me.crouched && lejos < 9 ? 2.8 : d > 9 ? 7.4 : d > 4 ? 6 : clamp(v + d * 0.8, 2.2, 6.4);
  return out;
}
