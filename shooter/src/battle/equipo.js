import * as THREE from 'three';
import { clamp } from './noise.js';
import { armado, EQUIPO } from './arsenal.js';
import { FACCIONES } from '../facciones/index.js';

/**
 * Lo que el jugador trae de la armería a la batalla: armas con accesorios, granadas especiales, minas y mejoras.
 * Las reglas y los números están en arsenal.js; acá se aplican. Se mezcla con WarSystem.
 */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
const FUEGO = { r: 4.4, dura: 8 }, PULSO = { r: 10, dura: 5 }, MINA = { dmg: 520, arma: 1.2 };

export const EQUIPAMIENTO = {
  /** Viste al jugador para salir. `kitDe` lo pone la interfaz; sin él (pruebas) sale con lo de siempre. */
  _equipar(cls, sigue = false) {
    const me = this.me, E = this.cond?.equipo, K = E ?? this.kitDe?.(cls, me.team) ?? armado(null, cls, me.team);
    // adentro de la fortaleza no hay vehículos: las minas y la carga adhesiva se cambian por granadas comunes
    me.eq = this.sab && (K.eq === 'mina' || K.eq === 'adhesiva') ? 'fragmentacion' : K.eq; me.mej = K.M;
    me.nades = me.nadesMax = EQUIPO[me.eq].n0 + (K.M.granadas ?? 0);
    if (E) { if (!sigue && E.salio) this._repartoBalas(); E.salio = true; me.nades = Math.min(me.nadesMax = Math.max(E.nades ?? 0, 2 + (K.M.granadas ?? 0)), E.nades ?? 0); me.humos = E.humos ?? 0; }
    this.weapons.setLoadout(K.slots, null, me.team, K.defs, K.acabado); this._ponBalas(); this.weapons.setTeam?.(me.team);
  },

  _limpiaEquipo() { for (const m of this.minas ?? []) m.mesh.removeFromParent(); this.minas = []; this.fuegos = []; this._barreChatarra(); },

  /** Lo que sale de la mano con G. */
  _tiraEquipo(pos, dir) {
    const me = this.me, e = me.eq;
    if (e === 'mina') return this._ponMina();
    this.launch({ kind: 'granada', pos, dir, speed: 19, dmg: 135, r: 7.5, team: me.team, owner: me, grav: 14, fuse: { incendiaria: 1.5, aturdidora: 1.7, adhesiva: 6 }[e] ?? 2.8, efecto: e === 'fragmentacion' ? null : e, inherit: this.player.movement.velocity });
  },

  /* ------------------------------------------------------------- minas */

  _ponMina() {
    const me = this.me, x = me.pos.x - Math.sin(this.player.movement.yaw) * 0.9, z = me.pos.z - Math.cos(this.player.movement.yaw) * 0.9, y = this.world.floor(x, z);
    const g = new THREE.Group(), M = (k) => this.world.mat(k);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.075, 18).translate(0, 0.04, 0), M('metal') ?? M('green')), new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12).translate(0, 0.085, 0), M(FACCIONES[me.team].helipuerto)));
    g.position.set(x, y, z); this.group.add(g); this.minas.push({ mesh: g, x, y, z, team: me.team, owner: me, t: 0 });
    const mias = this.minas.filter((m) => m.owner === me); if (mias.length > 6) this._sacaMina(mias[0]);
    this.audio.play?.('impact', g.position, { surface: 'metal', energy: 0.4 }); this.note('Mina puesta', '');
  },
  _sacaMina(m) { m.mesh.removeFromParent(); this.minas.splice(this.minas.indexOf(m), 1); },

  /* ------------------------------------------------------- por cuadro */

  _equipoPaso(dt) {
    for (const m of [...this.minas]) {
      if ((m.t += dt) < MINA.arma) continue;
      for (const v of this.vehicles) {
        if (!v.alive || v.def.fly || v.def.avion || v.def.fija || v.team === m.team || Math.abs(v.pos.y - m.y) > 1.6) continue;
        const dx = m.x - v.pos.x, dz = m.z - v.pos.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
        if (Math.abs(dx * c - dz * s) > v.def.hx + 0.25 || Math.abs(dx * s + dz * c) > v.def.hz + 0.35) continue;
        this._sacaMina(m); v.golpear(MINA.dmg, 'mina', m.owner, null, _d.set(m.x, m.y, m.z)); if (m.owner.isPlayer) this.ctx.events.emit('war:hit', { vehicle: true, kill: !v.alive });
        this.explode(_v.set(m.x, m.y + 0.2, m.z).clone(), 4, 140, m.owner, m.team, { direct: v, how: 'Mina', tipo: 'obus' }); break;
      }
    }
    for (let i = this.fuegos.length - 1; i >= 0; i--) {
      const f = this.fuegos[i]; if ((f.t += dt) > (f.dura ?? FUEGO.dura)) { this.fuegos.splice(i, 1); continue; }
      if ((f.q -= dt) <= 0) {
        f.q = 0.25;
        for (const s of this.soldiers) if (s.alive && (!s.vehicle || s.vehicle.def.fija) && (s.team !== f.team || s === f.owner) && Math.abs(s.pos.y - f.y) < 2 && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < f.r) { s.fuego = Math.max(s.fuego ?? 0, 1.4); s.fuegoDe = f.owner; s.fuegoHow = f.how ?? null; this.hurt(s, s.isPlayer ? 4 : 7, f.owner, f.how ?? 'Granada incendiaria'); }
      }
      if (this._silent || (f.h -= dt) > 0) continue; f.h = 0.045 * Math.max(1, FUEGO.r / f.r);
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * f.r * 0.92, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d;
      this.humo(_v.set(x, Math.max(f.y - 1, Math.min(f.y + 1, this.world.floor(x, z))) + 0.35, z), 0.7 + Math.random() * 0.6, { fuego: 1, gris: 0.1, vida: 0.9, alfa: 0.3 * clamp(((f.dura ?? FUEGO.dura) - f.t) / 2, 0.2, 1), sube: 2 });
    }
  },
  /** ¿El paso que va a dar lo mete en un fuego? */
  _hayFuego(s, dx, dz) {
    for (const f of this.fuegos) {
      if (f.t < 0.25 || Math.abs(s.pos.y - f.y) > 2) continue; const d = Math.hypot(s.pos.x - f.x, s.pos.z - f.z);
      if (d > f.r && d < f.r + 3 && (f.x - s.pos.x) * dx + (f.z - s.pos.z) * dz > 0.35 * d) return true;
    }
    return false;
  },

  /** Las que no son de fragmentación. Devuelve true si no hay que hacer la explosión de siempre. */
  _efectoGranada(p) {
    if (p.efecto === 'incendiaria') {
      const y = this.world.floor(p.pos.x, p.pos.z);
      this.fuegos.push({ x: p.pos.x, y, z: p.pos.z, r: FUEGO.r, t: 0, q: 0, h: 0, owner: p.owner, team: p.team });
      this.explode(p.pos.clone(), 3, 45, p.owner, p.team, { how: 'Granada incendiaria', tipo: 'granada' }); this.audio.play?.('vapor', p.pos, { level: 0.8, maxDist: 90 });
      for (const s of this.soldiers) if (s.isBot && s.alive && s.team !== p.team && s.pos.distanceTo(p.pos) < 14) s.alerta(p.pos, 0.5);
      return true;
    }
    if (p.efecto === 'aturdidora') {
      let n = 0; _w.copy(p.pos); _w.y += 0.4;
      for (const s of this.soldiers) {
        if (!s.isBot || !s.alive || s.team === p.team || (s.vehicle && !s.vehicle.def.fija)) continue; const d = s.pos.distanceTo(p.pos); if (d > PULSO.r) continue;
        if (d > 2 && !this.phys.lineOfSight(_w, _v.copy(s.pos).setY(s.pos.y + 1.2), this.phys.MASK.WORLD)) continue;
        s.aturT = this.time + PULSO.dura * (1 - 0.4 * d / PULSO.r); s.seenT = 0; s.view?.golpe?.(0, 0, 1.4); n++;
      }
      if (!this._silent) {
        this.ctx.events.emit('explosion', { position: p.pos.clone(), radius: 2.5, damage: 0, impulse: 20, tipo: 'granada', suelo: null, piso: p.pos.y, polvo: this.world.polvo });
        for (let i = 0; i < 12; i++) { const a = i * 0.524; this.humo(_v.copy(p.pos), 0.6, { vel: _d.set(Math.cos(a) * 9, 0.6, Math.sin(a) * 9), gris: 0.95, vida: 0.5, alfa: 0.5, freno: 3 }); }
      }
      if (n && p.owner?.isPlayer) { p.owner.score += n * 20; this.note(n === 1 ? 'Un enemigo aturdido' : `${n} enemigos aturdidos`, `+${n * 20}`); }
      return true;
    }
    if (p.efecto === 'adhesiva') {
      const v = p.pega?.v; if (v?.alive) { v.golpear(480, 'pegada', p.owner, null, p.pos); if (p.owner?.isPlayer) this.ctx.events.emit('war:hit', { vehicle: true, kill: !v.alive }); }
      this.explode(p.pos.clone(), 5, 220, p.owner, p.team, { direct: v, how: 'Carga adhesiva', tipo: 'obus' }); return true;
    }
    return false;
  },

  /** La carga adhesiva se queda donde pegó y viaja con el vehículo. Devuelve true mientras está pegada. */
  _pegada(p, h) {
    if (p.efecto !== 'adhesiva') return false;
    if (h?.hit && !p.pega) {
      const v = h.actor?.isVehicle ? h.actor : null; p.pega = { v, o: null }; p.pos.copy(h.point).addScaledVector(h.normal, 0.05); p.vel.set(0, 0, 0); p.grav = 0; p.t = 0; p.fuse = 1.7;
      if (v) p.pega.o = p.pos.clone().sub(v.pos).applyAxisAngle(_v.set(0, 1, 0), -v.yaw);
      this.audio.play?.('impact', p.pos, { surface: 'metal', energy: 0.8 }); if (p.owner?.isPlayer) this.note(v ? 'Carga pegada' : 'No pegó en un vehículo', '', v?.name);
    }
    if (p.pega?.o) p.pos.copy(p.pega.o).applyAxisAngle(_v.set(0, 1, 0), p.pega.v.yaw).add(p.pega.v.pos);
    return !!p.pega;
  },

  /** El misil filoguiado dobla hacia donde mira el jugador. */
  _guia(p, dt) {
    const W = this.weapons; if (!this.me.alive || this.me.vehicle || W.activeId !== 'launcher' || p.t < 0.12) return;
    const cam = this.ctx.camera, P = this.phys; if (this._guT !== this.time) { this._guT = this.time; _d.set(0, 0, -1).applyQuaternion(cam.quaternion); const h = P.raycast(cam.position, _d, 400, P.MASK.WORLD | P.LAYER.ACTOR); (this._guP ??= new THREE.Vector3()).copy(cam.position).addScaledVector(_d, h.hit ? h.distance : 400); }
    const s = p.vel.length(), ya = p.pos.distanceTo(cam.position) + 12; _d.copy(this._guP);
    // si algo tapa la mira más cerca que el misil, sigue la línea de la mira
    if (_d.distanceTo(cam.position) < ya) _d.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(ya).add(cam.position);
    _d.sub(p.pos); const L = _d.length(); if (L < 3) return; _d.multiplyScalar(1 / L); _w.copy(p.vel).multiplyScalar(1 / s);
    const a = Math.acos(clamp(_w.dot(_d), -1, 1)); if (a > 1.8 || a < 1e-3) return; p.vel.copy(_w.lerp(_d, Math.min(1, (2.6 * dt) / a)).normalize()).multiplyScalar(s);
  },
};
