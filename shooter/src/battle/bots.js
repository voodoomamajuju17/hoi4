import * as THREE from 'three';
import { clamp, clamp01, damp, angDiff, lerp } from './noise.js';
import { buscarPuesto, servir } from './fijas.js';
import { pilotear } from './aviones.js';
import { planear, enCubierta, caminar, atropello, oficio, guardia, esquivar } from './tactica.js';
import { artillero, acompanante, subirse } from './puestos.js';
import { formar } from './escuadron.js';
import { FACCIONES, other } from '../facciones/index.js';
import { gente } from '../facciones/unidades.js';
import { armaDe } from '../facciones/armas.js';

/**
 * Cerebro de los bots. Se piensa a baja frecuencia (objetivo, blanco) y se
 * actúa por cuadro (moverse, apuntar, disparar). Nadie ve a través de paredes:
 * todo blanco pasa por línea de visión contra la geometría real.
 */
export const SKILL = {
  recluta: { sigma: 0.05, react: 0.75, dmg: 0.62, turn: 5, name: 'Recluta' },
  veterano: { sigma: 0.033, react: 0.42, dmg: 0.85, turn: 7.5, name: 'Veterano' },
  elite: { sigma: 0.021, react: 0.24, dmg: 1.0, turn: 10, name: 'Élite' },
};

export const BOT_GUNS = {
  asalto: { dmg: 19, rpm: 620, burst: [3, 7], pause: [0.35, 0.9], range: 95, audio: 'rifle', k: 1 },
  antitanque: { dmg: 14, rpm: 800, burst: [4, 9], pause: [0.4, 1], range: 70, audio: 'smg', k: 1.25 },
  apoyo: { dmg: 16, rpm: 700, burst: [7, 16], pause: [0.6, 1.3], range: 105, audio: 'lmg', k: 1.2 },
  tirador: { dmg: 62, rpm: 42, burst: [1, 1], pause: [1.1, 2.2], range: 170, audio: 'sniper', k: 0.42 },
  martillo: { range: 55, audio: 'rifle' },                 // la Brigada del Martillo de Albión: no tira (ver _maza)
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = { x: 0, z: 0 }, _F = {};

/** Cuántos del mismo bando tiene cerca. */
const junto = (w, q) => { let n = 0; for (const s of w.soldiers) if (s !== q && s.alive && s.team === q.team && Math.hypot(s.pos.x - q.pos.x, s.pos.z - q.pos.z) < 10) n++; return n; };

export class Bot {
  constructor(war, team, cls, name, squad) {
    this.war = war; this.team = team; this.cls = cls; this.name = name; this.squad = squad;
    this.isBot = true;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.aim = new THREE.Vector3();
    this.hp = 100; this.alive = false; this.vehicle = null;
    this.kills = 0; this.deaths = 0; this.score = 0;
    this.yaw = 0; this.aimPitch = 0; this.respawnT = war.rnd() * 2;
    this.view = war.factory.make(team, cls);
    war.group.add(this.view.mesh);
    this.view.mesh.visible = false;
    const P = war.phys, surface = FACCIONES[team].vivo ? 'flesh' : 'metal';
    this.cBody = P.addCollider({ shape: 'capsule', layer: P.LAYER.ACTOR, surface, owner: this, part: 'torso', radius: 0.3, enabled: false });
    this.cHead = P.addCollider({ shape: 'sphere', layer: P.LAYER.ACTOR, surface, owner: this, part: 'head', radius: 0.17, damageScale: 2.3, enabled: false });
    this.thinkT = war.rnd() * 0.3;
    this.wander = { x: 0, z: 0, t: 0 };
    this.id = name;
  }

  get enemy() { return other(this.team); }
  eye(out) { return out.set(this.pos.x, this.pos.y + (this.crouched ? 1.12 : 1.6), this.pos.z); }

  spawn(x, z, yaw) {
    const w = this.war;
    this.pos.set(x, w.world.floor(x, z), z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw; this.aimPitch = 0; this.hp = 100; this.alive = true;
    this.target = null; this.seenT = 0; this.lostT = 9; this.burst = 0; this.cd = 0.5; this.reloadT = 0; this.mag = 30; this.tira = 0;
    this.stuck = 0; this.crouched = false; this.rocketCd = 2 + w.rnd() * 4; this.nadeCd = 6 + w.rnd() * 14; this.strafe = 0; this.strafeT = 0;
    this.lastPos = { x, z }; this.regenT = 0; this.spotted = 0; this.quiere = null; this.puestoT = w.time + 4;
    this.traba = this.finoT = this.medT = this.quiso = this.supr = 0; this.medX = x; this.medZ = z; this.cub = this.peligro = this.rodea = null; this.asiento = 0; this.taller = false; this.lane = undefined; this.wander.t = 0; this.fuego = 0; w._sanaArma(this); this.caud = 0; this.vuelta = true;
    this.caido = this.auxilia = this.subeA = this.form = null; this.golT = 0.5; this.golD = this.cuelga = 0; this.esperaJ = 0; this.curaT = 0;
    this.view.reset();
    this.view.mesh.visible = true;
    this.cBody.enabled = this.cHead.enabled = true;
    this.stand = 0.9 + w.rnd() * 0.25;
  }

  die() {
    this.alive = false; this.deadT = 0; this.vehicle = null; this.target = null;
    this.cBody.enabled = this.cHead.enabled = false;
  }

  /** Algo pasó en ese lugar (le tiraron, oyó un disparo): lo tiene en cuenta para mirar y cubrirse. */
  alerta(p, t = 0) { const w = this.war; if (this.peligro && t && w.time - this.peligro.t < 1) return; (this.peligro ??= { x: 0, y: 0, z: 0, t: 0 }); this.peligro.x = p.x; this.peligro.y = p.y; this.peligro.z = p.z; this.peligro.t = w.time - t; }

  /** Tira una granada al punto dado; sale de la mano cuando el brazo pasa adelante. */
  lanza(kind, x, y, z) { this.view.lanzar(); this.tira = 0.24; this.tiraK = kind; (this.tiraA ??= new THREE.Vector3()).set(x, y, z); this.cd = 0.8; }

  noticed(by) {
    if (!by?.alive || by.team === this.team) return;
    this.alerta(by.pos);
    if (!this.target || this.lostT > 1) { this.target = by; this.seenT = Math.max(this.seenT, 0.15); this.lostT = 0.4; }
  }

  /** El rumbo que dejó el último `_camino`. */
  get rumbo() { return _p; }

  update(dt, animate) {
    const w = this.war; if (w.caza) return w._cazaBot(this, dt);
    if (!this.alive) {
      this.deadT = (this.deadT ?? 99) + dt;
      if (this.view.mesh.visible) {
        if (this.deadT > 12 && !this.caido) this.view.mesh.visible = false;
        else if (animate) this.view.update(dt, this);
      }
      return;
    }
    if (this.cuelga > 0) { this.cuelga = Math.max(0, this.cuelga - dt * 6.5); this.pos.y = w.world.floor(this.pos.x, this.pos.z) + this.cuelga; this.vel.set(0, 0, 0); this.cBody.setSegment(this.pos.x, this.pos.y + 0.3, this.pos.z, this.pos.x, this.pos.y + 1.2, this.pos.z, 0.3); this.cHead.setSphere(this.pos.x, this.pos.y + 1.62, this.pos.z, 0.17); if (animate) this.view.update(dt, this); return; }      // baja por la soga
    if (this.tira > 0 && (this.tira -= dt) <= 0 && !this.vehicle) { this.eye(_a); w.throwGrenade(this, _a, this.tiraA, this.tiraK); }
    this.thinkT -= dt;
    if (this.thinkT <= 0) { this.thinkT = 0.16 + w.rnd() * 0.1; this._think(); }
    if (this.vehicle?.def.fija) servir(this, dt);
    else if (this.vehicle) { if (!this.asiento) this._drive(dt); else if (this.vehicle.def.puestos[this.asiento].arma) artillero(this, dt); else acompanante(this, dt); return; }
    else this._act(dt);
    const p = this.pos;
    this.cBody.setSegment(p.x, p.y + 0.3, p.z, p.x, p.y + (this.crouched ? 0.8 : 1.2), p.z, 0.3);
    const f = this.crouched ? 1.18 : 1.62;
    this.cHead.setSphere(p.x - Math.sin(this.yaw) * 0.1, p.y + f, p.z - Math.cos(this.yaw) * 0.1, 0.17);
    if (animate) this.view.update(dt, this);
  }

  /* --------------------------------------------------------- decisiones */

  _think() {
    const w = this.war;
    // objetivo: lo elige el escuadrón
    const sq = this.squad;
    if (w.time > sq.until || !sq.goal) w.assignGoal(sq);
    // blanco
    const veh = this.vehicle, art = veh && this.asiento ? veh.art : null;
    if (veh && this.asiento && !veh.def.puestos[this.asiento].arma) { this.target = null; return; }
    const range = veh ? (veh.def.avion ? 300 : veh.def.fly ? 210 : veh.kind === 'aa' ? 200 : 170) : BOT_GUNS[this.cls].range * w.world.sight * (1 - w.sis[this.enemy].tapa());
    const from = art ? veh.ojoArt(_a) : veh ? _a.copy(veh.pos).setY(veh.pos.y + veh.def.eye) : this.eye(_a);
    const cand = [];
    const fwdYaw = art ? art.yaw : veh ? (veh.def.fly ? veh.yaw : veh.turretYaw) : this.yaw;
    for (const s of w.soldiers) {
      if (!s.alive || s.team === this.team || (s.vehicle && !s.vehicle.def.fija) || (s.isPlayer && w.time < s.safeUntil)) continue;
      const dx = s.pos.x - from.x, dz = s.pos.z - from.z, d = Math.hypot(dx, dz);
      if (d > range) continue;
      if (d > 20 * gente(s.team).verde && s.crouched && s !== this.target && w.time - (s.tiroT ?? -9) > 3 && !(s.spotted > w.time) && w.world.esconde(s.pos.x, s.pos.z)) continue; // agachado en el trigo o el follaje
      if (s.cuelga > 0 && d > 26 && w.mis?.D.salta) continue;      // una tela oscura en el cielo de la noche
      if (s.velado > w.time && d > 10 && !(s.spotted > w.time)) continue;      // quieto detrás de sus dobles de luz
      const off = Math.abs(angDiff(Math.atan2(-dx, -dz), fwdYaw));
      if (off > 1.15 && d > 14 && s !== this.target && !(s.spotted > w.time)) continue;
      const hide = s.crouched && d > 45 ? 1.5 : 1;
      // prefiere al que le está tirando y al que nadie más tiene en la mira
      let n = 0; for (const q of this.squad.members) if (q !== this && q.alive && q.target === s) n++;
      cand.push([d * hide * (s === this.target ? 0.6 : 1) * (1 + off * 0.25) * (1 + n * 0.12) * (s.target === this ? 0.7 : 1) * (s === sq.blanco || (veh && s === veh.mando?.blanco) ? 0.3 : 1), s]);
    }
    for (const v of w.vehicles) {
      if (!v.alive || v.team === this.team || !v.viva || v.def.fija) continue;
      const d = v.pos.distanceTo(from);
      if (d > range * 1.35 * (v.def.sigilo && v !== this.target ? v.def.sigilo : 1)) continue;
      let k = 1;
      if (veh?.kind === 'aa' && v.def.fly) k = 0.2; else if (veh?.def.fija) k = v.pesado ? 4 : 0.8; else if (veh?.def.avion) k = v.def.avion ? 0.4 : 0.6; else if (veh) k = v.def.avion && v.alt > 4 ? 2.5 : 0.45; else if (v.def.avion && v.alt > 4) k = 5; else if (this.cls === 'antitanque' || (this.esp?.A.bot.caza && d > this.esp.A.bot.de && d < this.esp.A.bot.a)) k = 0.35; else if (v.pesado) k = 4; else k = 1.6;
      if (v === sq.blanco || v === veh?.mando?.blanco) k *= 0.3; else if (this.cls === 'antitanque' || veh?.pesado) k *= v.expone(this.pos) < 0.8 ? 1.2 : 0.85;       // antes el que muestra el costado
      cand.push([d * k * (v === this.target ? 0.7 : 1), v]);
    }
    if (!veh && w.sab) for (const v of w.manaBlancos(this.team) ?? []) { const d = v.boca.distanceTo(from); if (v.alive && d < 22) cand.push([d * (v === this.target ? 0.8 : 1.15), v]); }
    if (w.drones.length && (!veh || veh.kind === 'aa' || veh.kind === 'mg')) w.dronBlancos(this, from, range, cand);
    // desde el avión conviene lo que está adelante y a distancia de pasada, no lo más cercano
    if (veh?.def.avion) for (const c of cand) { const q = c[1], dx = q.pos.x - from.x, dz = q.pos.z - from.z, off = Math.abs(angDiff(Math.atan2(-dx, -dz), fwdYaw)), aire = q.def?.fly; c[0] = (Math.abs(Math.hypot(dx, dz) - (aire ? 90 : 165)) * 0.5 + 40) * (1 + off * 2.2) * (q === this.target ? 0.55 : 1) * (q.def?.avion ? veh.def.caza ?? 0.85 : q.isVehicle ? (q.pesado ? 0.62 : 0.8) : 1 - 0.09 * Math.min(4, junto(w, q))); }
    cand.sort((a, b) => a[0] - b[0]);
    let found = null;
    for (let i = 0; i < Math.min(cand.length, 3); i++) {
      const s = cand[i][1];
      if (this._sees(from, s, veh)) { found = s; break; }
    }
    if (found) {
      if (found !== this.target) { this.target = found; this.seenT = 0; }
      this.lostT = 0;
      if (!found.isVehicle && this.squad.members.length) this.squad.contact = { x: found.pos.x, z: found.pos.z, t: w.time };
    } else {
      this.lostT += 0.21;
      if (this.lostT > 3.5 || !this.target?.alive) this.target = null;
    }
    this.visible = !!found;
    if (found) this.alerta(found.pos);
    if (!veh && this.cls !== 'martillo') { planear(this); oficio(this); if (!found) subirse(this); }
  }

  _sees(from, s, veh) {
    const P = this.war.phys;
    _b.copy(s.pos);
    _b.y += s.isVehicle ? 1.3 : s.crouched ? 0.85 : 1.35;
    if (veh) veh.collider.enabled = false;
    const own = s.isVehicle ? s.collider : null;
    if (own) own.enabled = false;
    const ok = P.lineOfSight(from, _b, P.MASK.WORLD) && !this.war.tapaHumo(from, _b);
    if (veh) veh.collider.enabled = true;
    if (own) own.enabled = true;
    return ok;
  }

  /** A dónde va: lo propio, si le tocó algo con la carga, o lo del escuadrón. */
  /** Lo mismo cuando maneja: la orden del vehículo manda sobre la del escuadrón. */
  get metaV() { return this._hay(this.vehicle?.mando?.campo ?? this.vehicle?.meta ?? this.squad.goal); }
  get goal() { return this._hay(this.tarea?.campo ?? this.auxilia?.campo ?? this.squad.goal); }
  /** Una orden recién terminada ya no tiene lugar en el mapa: mientras llega otra, vale el primer punto. */
  _hay(g) { const w = this.war; return w.flagById[g] || !w.flags.length ? g : w.flags[0].id; }

  /* --------------------------------------------------------- infantería */

  _act(dt) {
    const w = this.war, nav = w.world.nav, sq = this.squad, gun = BOT_GUNS[this.cls];
    const sk = w.niveles[this.team], over = Math.max(-0.45, w.errorDe(this.team) - (this.aura === 'punteria' ? 0.2 : 0));
    const bio = w.sis[this.team].cura;
    this.regenT += dt;
    if (this.regenT > 5 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * (7 + (bio >= 2 ? 8 : 0) + (bio >= 3 ? 10 : 0)));
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.mag = this.cls === 'apoyo' ? 80 : this.cls === 'tirador' ? 5 : 30; }

    if (this.cls === 'martillo') return w._maza(this, dt);

    const T = this.target;
    const goal = this.goal, G = w.flagById[goal], J = this.tarea ?? this.auxilia, cura = J?.tipo === 'levantar', rJ = cura ? 1.35 : 0.9;
    const dGoal = G ? Math.hypot(G.x - this.pos.x, G.z - this.pos.z) : 0;
    const engaged = T && this.lostT < 1.2, junta = sq.espera > 0 && goal === sq.goal && dGoal > 18 && !J && nav.dist(goal, this.pos.x, this.pos.z) < sq.espera, atras = junta || (this.caudillo && w.genEspera(this, goal, dGoal));
    const dT = T ? Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z) : 0;

    // ---- a dónde camino
    this.supr = Math.max(0, this.supr - dt * 0.5);
    let mx = 0, mz = 0, speed = 5.5, clave = goal, llega = null;
    this.sprinting = false; this.crouched = false;
    const arremete = this.esp?.A.bot.busca && this.hp > 30 && this.esp.tiros > 0; if (arremete && this.cub && (engaged || !this.cub.llego)) this.cub = null;      // con un arma de cerca no se esconde: va
    const C = this.cub, salto = (this.saltoT = (this.saltoT ?? 0) - dt) > 0 ? this.salto : atropello(this);
    if (salto && this.saltoT <= 0) { this.salto = salto; this.saltoT = 0.6; }
    let U = this.subeA; if (U && (this.caudillo || !U.alive || U.team !== this.team || w.time > this.subeFin || w._plaza(U) < 0 || !w._enTierra(U))) U = this.subeA = null;
    const O = sq.mia ? sq.orden : null, enOrden = O && O.tipo !== 'libre' && (sq.goal === 'yo' || (O.tipo === 'punto' && Math.hypot(O.f.x - this.pos.x, O.f.z - this.pos.z) > 32));   // camino a lo que le mandaste no se queda en una ametralladora
    if (!this.quiere && !this.caudillo && !C && !J && !U && !enOrden && (this.quiere = buscarPuesto(this))) this.quiereT = 0;
    // la carga manda: el que la agarra, la planta o la desarma sigue derecho salvo que tenga a alguien encima
    const dJ = J ? Math.hypot(J.x - this.pos.x, J.z - this.pos.z) : 0, hace = J && dJ < (cura && !J.campo ? 24 : 14) && (J.ya || dJ < 1.2 || !engaged || dT > 13);
    if (cura && J.ya) { this.cub = null; this.avanzaT = w.time + 0.5; }
    if (J) { if (this.quiere) this.quiere = null; if (hace && C) this.cub = null; this.puestoT = w.time + 3; }
    const Q = this.quiere;
    if (salto && !U && !(hace && salto === this.esp?.S.rumbo)) { mx = salto.x; mz = salto.z; speed = 6.3; }
    else if (U && !hace) {                             // le toca subirse a un vehículo
      if (C) this.cub = null;
      if (Math.hypot(U.pos.x - this.pos.x, U.pos.z - this.pos.z) < U.def.hz + 1.9) { this.subeA = null; this.viaje = 0; w.enterVehicle(this, U, w._plaza(U)); if (this.vehicle) return; } else { llega = U.pos; speed = 6.6; this.sprinting = true; }
    }
    else if (Q) {                                      // un arma fija libre a mano
      Q.acceso(_a); const d = Math.hypot(_a.x - this.pos.x, _a.z - this.pos.z);
      if (!Q.alive || Q.driver || (this.quiereT += dt) > 6) { this.quiere = null; this.puestoT = w.time + 12; }
      else if (d < 0.9) { w.enterVehicle(this, Q); return; }
      else { llega = _a; speed = 5.8; this.sprinting = d > 5; }
    } else if (C && !hace) {
      const d = Math.hypot(C.x - this.pos.x, C.z - this.pos.z);
      if (C.llego || d < 0.35) { C.llego = true; this.crouched = enCubierta(this, dt); if (d > 0.5) { mx = (C.x - this.pos.x) * 0.8; mz = (C.z - this.pos.z) * 0.8; speed = 3; } }
      else if ((C.t += dt) > 3.5) { this.cub = null; this.cubT = w.time + 1.5; }
      else { llega = C; speed = 6.2; this.sprinting = d > 3; }
    } else if (hace) {
      if (J.tipo === 'cajon' && dJ < 1.3) { this.tarea = null; w._espAgarra(this, J.item); return; }
      if (dJ < rJ) { this.crouched = true; if (cura) { w._levantar(this, J.quien, dt); this.curaT = 0.25; } else if (J.tipo === 'sitio') w._capHacer(this, J.campo, dt); else w._hacer(this, J.tipo, dt); } else { llega = J; speed = dJ < 3 ? 4 : 5.8; }
    } else if (goal === 'yo' && !engaged && dGoal < 34) {              // con el jugador, en formación
      formar(this, w, dt, _F);
      if (_F.fila) { if (!_F.para) { this._camino(goal, sq, 0); mx = _p.x; mz = _p.z; } }
      else if (!_F.para) llega = _F;
      speed = _F.vel; this.sprinting = _F.corre; this.crouched = _F.bajo;
    } else if (this.esp && engaged && !J && !atras && w._espVa(this, T, dT)) {          // con un arma de cerca hay que arrimarse
      llega = T.pos; speed = 6; this.sprinting = dT > 26;
    } else if (arremete && engaged && !this.esp.usa && !atras && dGoal > 6) {
      this._camino(goal, sq, dGoal); mx = _p.x; mz = _p.z; speed = 6; this.sprinting = dT > 34;
    } else if (engaged && (atras || !(w.time < (this.avanzaT ?? 0) && dGoal > 12))) {
      const wantStop = this.cls === 'tirador' || this.cls === 'apoyo' ? 0.85 : dT > 45 ? 0.35 : 0.5;
      this.strafeT -= dt;
      if (this.strafeT <= 0) {
        this.strafeT = 0.7 + w.rnd() * 1.6;
        const r = w.rnd();
        this.mode = r < wantStop ? (w.rnd() < 0.55 && dT > 14 ? 'agachado' : 'costado') : 'avanza';
        this.strafe = w.rnd() < 0.5 ? -1 : 1; if (this.cls === 'antitanque' && T.isVehicle && !T.def.fly && w.rnd() < 0.8) { this.strafe = this._haciaAtras(T); if (this.mode === 'agachado' && T.expone?.(this.pos) < 0.8) this.mode = 'costado'; }
      }
      if (atras && this.mode === 'avanza') this.mode = 'agachado';
      const tx = (T.pos.x - this.pos.x) / (dT || 1), tz = (T.pos.z - this.pos.z) / (dT || 1);
      if (this.mode === 'costado' || (this.mode === 'avanza' && dGoal < 3)) { mx = -tz * this.strafe; mz = tx * this.strafe; speed = T.isVehicle && this.cls === 'antitanque' ? 4.4 : 2.7; clave = null; }
      else if (this.mode === 'avanza') { speed = 3.7; this._camino(goal, sq, dGoal); mx = _p.x; mz = _p.z; }
      this.crouched = this.mode === 'agachado';
    } else if (dGoal < 10 && Math.abs(this.pos.y - (G?.y ?? this.pos.y)) < 3) {
      // dentro del punto: cambia de puesto cada tanto y vigila por donde puede venir el enemigo
      this.wander.t -= dt;
      if (this.wander.t <= 0) { guardia(this, G, this.wander); this.wander.t = 5 + w.rnd() * 7; }
      const d = Math.hypot(this.wander.x - this.pos.x, this.wander.z - this.pos.z);
      if (d > 0.8) { llega = this.wander; speed = 3.4; } else this.crouched = this.wander.t % 5 > 3.4 && (this.id.length & 1) === 0;
    } else if (atras) this.crouched = true;
    else {
      this._camino(goal, sq, dGoal); mx = _p.x; mz = _p.z;
      if (dGoal > 16 || w.time < (this.avanzaT ?? 0)) { const v = goal === 'yo' ? 8 : 6.1; this.sprinting = true; speed = w.sis[this.team]?.marcha?.(this, v) ?? v; }      // el que te sigue y se quedó atrás aprieta el paso
      if (J?.lento) { this.sprinting = false; speed = 3.1; }
    }
    if (llega) {
      // derecho si se puede; si algo se interpone, por el camino general
      const dx = llega.x - this.pos.x, dz = llega.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      if (nav.clear(this.pos.x, this.pos.z, llega.x, llega.z)) { mx = dx / d; mz = dz / d; clave = null; }
      else if (C && llega === C) { this.cub = null; this.cubT = w.time + 1; }
      else if (Q && !U) { this.quiere = null; this.puestoT = w.time + 10; }
      else {
        this.wander.t = Math.min(this.wander.t, 0.6); this._camino(goal, sq, 0); mx = _p.x; mz = _p.z;
        if (llega === this.wander && nav.dist(goal, this.pos.x, this.pos.z) < 3) { this.wander.t = 0; mx = mz = 0; } // ya está en el centro: que elija otro puesto
      }
      const f = Math.min(1, d / 0.5 + 0.25); mx *= f; mz *= f;
    }
    speed *= this.stand * (this.reloadT > 0 ? 0.85 : 1) * (w.sab ? w.manaVel(this) : 1) * w.paso(this);
    caminar(this, dt, mx, mz, speed, clave);
    this.pos.y = damp(this.pos.y, w.world.floor(this.pos.x, this.pos.z), 16, dt);

    // ---- a dónde miro
    let wy = this.yaw, wp = 0; this.curaT -= dt; this.golT -= dt;
    if (cura && hace && dJ < rJ) { wy = Math.atan2(-(J.x - this.pos.x), -(J.z - this.pos.z)); wp = -0.5; }
    else if (T && this.lostT < 3) {
      if (this.lostT < 0.3) this.aim.copy(T.pos), (this.aim.y += T.isVehicle ? 1.2 : T.crouched ? 0.75 : 1.22);
      this.eye(_a);
      const dx = this.aim.x - _a.x, dy = this.aim.y - _a.y, dz = this.aim.z - _a.z;
      wy = Math.atan2(-dx, -dz); wp = Math.atan2(dy, Math.hypot(dx, dz));
    } else if (this.peligro && w.time - this.peligro.t < 3) wy = Math.atan2(-(this.peligro.x - this.pos.x), -(this.peligro.z - this.pos.z));
    else if (Math.hypot(this.vel.x, this.vel.z) > 0.6) wy = Math.atan2(-this.vel.x, -this.vel.z) + (this.sprinting ? 0 : Math.sin(w.time * 1.3 + this.stand * 40) * 0.5);
    else if (dGoal < 10 || goal === 'yo') wy = (this.mira ?? this.yaw) + Math.sin(w.time * 0.5 + this.stand * 40) * 0.9;
    const da = angDiff(wy, this.yaw), tr = sk.turn * (1 - over * 0.4);
    this.yaw += clamp(da * Math.min(1, tr * dt * 1.4), -tr * dt, tr * dt);
    this.aimPitch = damp(this.aimPitch, wp, 9, dt);

    // ---- disparo
    this.cd -= dt; this.rocketCd -= dt; this.nadeCd -= dt;
    if (hace && dJ < rJ) return;                         // tiene las manos ocupadas
    if (!T || !T.alive || w.time < (this.aturT ?? 0)) return;
    if (!T.isVehicle && dT < 1.9 && this.lostT < 0.3 && this.golT <= 0 && Math.abs(da) < 0.6 && Math.abs(T.pos.y - this.pos.y) < 1.2 && !(T.vehicle && !T.vehicle.def.fija)) { w._golpeBot(this, T); this.cd = 0.5; return; }
    if (this.lostT < 0.3) this.seenT += dt; else if (this.lostT > 1) this.seenT = 0;
    const ready = this.seenT > sk.react * (1 + over) * (T.isPlayer ? 1.15 : 1) && Math.abs(da) < 0.12;
    if (this.esp && w._espBot(this, T, dT, dt, ready)) return;
    const AT = gente(this.team).cohete;
    if (this.cls === 'antitanque' && T.isVehicle && !T.torreta && ready && this.rocketCd <= 0 && dT > 8 && this.lostT < 0.3 && !this._esperaCostado(T, dT, dt)) {
      this.rocketCd = (6.5 + w.rnd() * 3) * AT.cd; this.espC = 0;
      this.eye(_a);
      const t = dT / 90;
      _b.copy(T.pos).addScaledVector(T.vel, t).sub(_a); _b.y += 1 + 0.5 * 4 * t * t;
      _b.normalize();
      const e = sk.sigma * 0.55 * (1 + over) * AT.pulso;
      _b.x += (w.rnd() - 0.5) * 2 * e; _b.y += (w.rnd() - 0.5) * 1.4 * e; _b.z += (w.rnd() - 0.5) * 2 * e; _b.normalize();
      w.launch({ kind: 'cohete', pos: _a.addScaledVector(_b, 0.9), dir: _b, speed: 90, dmg: 330 * AT.dano, r: 4.2, team: this.team, owner: this, grav: 4 });
      w.sound('rocket', this.pos, false);
      return;
    }
    if (this.nadeCd <= 0 && !T.isVehicle && dT > 11 && dT < 32 && (this.lostT > 0.8 || T.crouched || T.vehicle || w.rnd() < 0.002)) {
      this.nadeCd = 16 + w.rnd() * 18;
      this.lanza('granada', this.aim.x, this.aim.y, this.aim.z);
      return;
    }
    const R = armaDe(this.team), X = R.x, lleno = this.cls === 'apoyo' ? 80 : this.cls === 'tirador' ? 5 : 30, callado = w.time - (this.tiroT ?? -9);
    if (R.sol && callado > R.sol.espera && this.mag < lleno && this.reloadT <= 0) this.mag = Math.min(lleno, this.mag + (dt * lleno * w.sol) / R.sol.llena);
    if (this.mag < 1 && this.reloadT <= 0) {
      this.reloadT = (this.cls === 'apoyo' ? 3.6 : 2.3) * gente(this.team).recarga * (X.reload ?? 1) * (R.cinta && this.vuelta ? R.cinta : 1) / (R.sol ? 0.5 + w.sol : 1); this.vuelta = !this.vuelta; return;
    }
    // lo perdió de vista: el de apoyo y el de asalto siguen batiendo el lugar para que no se asome
    const ciego = this.lostT > 0.55;
    if (this.lostT > (this.cls === 'apoyo' ? 2.8 : this.cls === 'asalto' ? 1.5 : 0.55) || (ciego ? Math.abs(da) > 0.1 || this.crouched || T.isVehicle : !ready) || this.cd > 0 || this.reloadT > 0 || this.sprinting) return;
    if (T.isVehicle && T.pesado) return;
    if (this.burst <= 0) { this.burst = gun.burst[0] + ((w.rnd() * (gun.burst[1] - gun.burst[0] + 1)) | 0); if (this.cls !== 'tirador') this.burst = Math.max(2, Math.round(this.burst * (dT < 16 ? 1.5 : dT > 60 ? 0.7 : 1))); w.ruido(this.pos, this.team, 62 * (R.mudo ?? 1)); }
    if (R.traba && w.rnd() < R.traba) { this.burst = 0; this.cd = 1.2; w._ruidoTraba(this); return; }
    const corte = R.corte && callado >= R.corte.espera; let prisa = X.rpm ?? 1, k = 1;
    if (corte) k = this.cls === 'tirador' ? R.corte.lento : R.corte.k;
    if (R.caudal) { if (callado > 1.4) this.caud = 0; const q = Math.min(1, this.caud++ / R.caudal.tiros); prisa *= lerp(R.caudal.de, R.caudal.a, q); k = -q; }
    this.burst--; this.mag--; this.tiroT = w.time;
    this.cd = this.burst > 0 ? 60 / (gun.rpm * prisa) : lerp(gun.pause[0], gun.pause[1], w.rnd()) * (dT > 60 ? 1.25 : dT < 16 ? 0.7 : 1) / (this.cls === 'tirador' ? prisa : 1);
    // error: baja con el tiempo de puntería, sube con la velocidad del blanco y la propia
    this.eye(_a);
    const tv = Math.hypot(T.vel.x, T.vel.z), mv = Math.hypot(this.vel.x, this.vel.z);
    let s = sk.sigma * gun.k * lerp(1.5, 0.75, clamp01(this.seenT / 2.2)) * (1 + tv * (R.recto ? 0.03 : 0.09) + mv * 0.08) * (this.crouched ? 0.8 : 1) * (1 + over * 0.9) * (1 + this.supr * 0.7) * (ciego ? 1.7 : 1);
    s *= w.sis[this.team].pulso * gente(this.team).pulso * w._pulsoArma(this, R) * (X.spread ?? 1) * (corte ? 0.5 : k < 0 ? 1 + R.caudal.cierra * k : 1); if (k <= 0) k = 1;
    if (T.isPlayer) s *= 1.18;
    if (this.vet) s *= 1 - 0.09 * this.vet;
    const g = () => (w.rnd() + w.rnd() + w.rnd() - 1.5) * 1.15;
    _b.copy(this.aim).sub(_a).normalize();
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), e1 = g() * s, e2 = g() * s * 0.75;
    _b.x += rx * e1; _b.z += rz * e1; _b.y += e2; _b.normalize();
    this.view.kick = 1; this.view.culata = { tirador: 2.1, apoyo: 0.8, antitanque: 0.7 }[this.cls] ?? 1;
    w.bullet({ origin: _a, dir: _b, dmg: gun.dmg * sk.dmg * (X.damage ?? 1) * k, rasgo: R, range: gun.range * 1.6, shooter: this, team: this.team, bot: this, weapon: w.gunName(this), fuego: this.cls === 'apoyo' && this.stand > 1.04 ? 1.5 : 0, tracer: !R.sinTraza && (w.rnd() < (R.rayo || R.traza ? 0.8 : 0.4) || this.cls === 'tirador') });
    w.botShotFx(this, gun, _b);
  }

  /** De frente un cohete casi no entra: si el blindado no lo está mirando, espera un poco a que muestre el costado. */
  _esperaCostado(T, d, dt) {
    if (d < 26 || !T.pesado || T.def.fly || T.expone(this.pos) >= 0.8) { this.espC = 0; return false; }
    return (this.espC = (this.espC ?? 0) + dt) < 3 + this.stand * 1.5 && !(T.hp < T.def.hp * 0.25);
  }
  /** Para qué lado hay que correrse para verle la espalda al blindado: -1 o 1. */
  _haciaAtras(T) { const dx = T.pos.x - this.pos.x, dz = T.pos.z - this.pos.z; return dx * Math.cos(T.yaw) - dz * Math.sin(T.yaw) > 0 ? 1 : -1; }

  /** Rumbo por el camino al objetivo, por la ruta que le tocó al escuadrón y con su propio carril. Queda en _p. */
  _camino(goal, sq, dGoal) {
    const nav = this.war.world.nav, key = dGoal > 26 && sq.ruta && nav.fields[goal + sq.ruta] ? goal + sq.ruta : goal, x = this.pos.x, z = this.pos.z;
    if (!nav.ahead(key, x, z, 5, _p)) { _p.x = _p.z = 0; return; }
    let dx = _p.x - x, dz = _p.z - z, d = Math.hypot(dx, dz) || 1;
    const lane = (this.lane ??= (this.war.rnd() - 0.5) * 1.6), lx = _p.x - (dz / d) * lane, lz = _p.z + (dx / d) * lane;
    if (d > 2.5 && nav.clear(x, z, lx, lz)) { dx = lx - x; dz = lz - z; d = Math.hypot(dx, dz) || 1; }
    _p.x = dx / d; _p.z = dz / d;
    if (this.war.fuegos.length && this.war._hayFuego(this, _p.x, _p.z)) _p.x = _p.z = 0;      // no se mete en el fuego: espera
  }

  /* ---------------------------------------------------------- vehículos */

  _drive(dt) {
    const v = this.vehicle, w = this.war, c = v.ctrl;
    this.pos.copy(v.pos); this.vel.copy(v.vel); this.yaw = v.yaw;
    const T = this.target?.alive ? this.target : null;
    const sk = w.niveles[this.team], over = w.errorDe(this.team);
    if (T && this.lostT < 0.3) this.seenT += dt; else if (this.lostT > 1.5) this.seenT = 0;
    if (v.def.avion) return pilotear(this, dt, v, c, T, sk, over);
    if (v.def.fly) return this._pilot(dt, v, c, T, sk, over);

    const nav = w.world.nav, base = w.world.map.bases[this.team], dB = Math.hypot(base.x - v.pos.x, base.z - v.pos.z);
    // muy golpeado y la base a mano: vuelve a que lo reparen
    if (v.kind === 'bestia') this.taller = false; else if (this.taller ? v.hp > v.def.hp * 0.85 : v.hp < v.def.hp * (v.cuida ?? 0.36) && dB < 190 && v.hp > v.def.hp * 0.13 && this.stand > 0.92) this.taller = !this.taller;
    const goal = this.taller ? this.team : this.metaV, G = this.taller ? base : w.flagById[goal];
    const dG = Math.hypot(G.x - v.pos.x, G.z - v.pos.z);
    c.fwd = 0; c.steer = 0;
    // el tanque mantiene distancia de la infantería y pelea desde donde ve; con gente a bordo se acerca a dejarla
    const hold = v.pesado && !this.taller && T && this.lostT < 1 && dG < 70;
    const lleva = v.asientos.some((s, i) => s && !v.def.puestos[i].arma);
    const ruta = dG > (this.taller ? 14 : 9) && nav.ahead(goal, v.pos.x, v.pos.z, this.vFails > 1 ? 1 : 3, _p, true);
    if (ruta) {
      const want = Math.atan2(-(_p.x - v.pos.x), -(_p.z - v.pos.z)), da = angDiff(want, v.yaw);
      c.steer = clamp(da * 2.2, -1, 1);
      c.fwd = Math.abs(da) > 1.2 ? (v.pesado && !v.P.ruedas ? 0 : 0.35) : (Math.abs(da) > 0.5 ? 0.5 : 1);
      if (hold) c.fwd *= dG > 24 && (v.mando || this.squad.mando || v.empuja) ? 0.65 : 0.25;            // con una orden desde el mapa o en un asalto, avanza tirando
      if (v.espera > dG && dG > 26 && !v.mando) c.fwd = 0;       // espera a los demás, o pelea de lejos
    } else if (v.kind === 'explorador' && !this.taller && !lleva && !v.mando && !this.squad.mando) { c.fwd = 0.4; c.steer = 0.7; }
    if (v.pesado && v.kind !== 'bestia') this._comoTanque(dt, v, c, T, hold, ruta, dG, nav);
    else if (v.mal.oruga > 0 && !v.P.ruedas) c.fwd = 0;
    if (lleva && dG < 26) c.fwd = 0;
    if (c.fwd > 0) esquivar(this, dt, v, c);
    // atasco: marcha atrás un rato
    this.vStuck = v.anda < 0.8 && Math.abs(c.fwd) > 0.3 ? (this.vStuck ?? 0) + dt : Math.max(0, (this.vStuck ?? 0) - dt * 0.5);
    if (this.vStuck > 1.6) { this.vRev = 1.7; this.vStuck = 0; this.vDir = w.rnd() < 0.5 ? -1 : 1; this.vFails = (this.vFails ?? 0) + 1; if (this.vFails > 1) v.pasaT = w.time + 6; }
    if (this.vFails > 4 && !v.asientos.some((q) => q?.isPlayer) && w.ctx.camera.position.distanceToSquared(v.pos) > 8100 && nav.ahead(goal, v.pos.x, v.pos.z, 3, _p, true) && v._cabe(_p.x, _p.z)) { v.pos.x = _p.x; v.pos.z = _p.z; this.vFails = 0; w.rescatesV = (w.rescatesV ?? 0) + 1; }
    if (this.vRev > 0) { this.vRev -= dt; c.fwd = this.vFails % 3 === 2 ? 1 : -1; c.steer = this.vDir; }
    else if ((this.vBien = v.anda > 3 ? (this.vBien ?? 0) + dt : 0) > 2.5) this.vFails = 0;
    c.fire = c.alt = false;
    if (T && this.lostT < 2) {
      _a.copy(v.pos); _a.y += v.def.eye;
      const d = T.pos.distanceTo(_a), B = v.bala, t = v.pesado && !B.perdigones ? d / B.speed : 0;
      _b.copy(T.pos).addScaledVector(T.vel, t);
      _b.y += (T.isVehicle ? 1.1 : 0.7) + (B.grav ?? 6) * 0.5 * t * t;
      const e = sk.sigma * (1 + over) * (T.isPlayer ? 1.3 : 1) * 0.6;
      this.errT = (this.errT ?? 0) - dt;
      if (this.errT <= 0) { this.errT = 0.7; this.ex = (w.rnd() - 0.5) * 2 * e; this.ey = (w.rnd() - 0.5) * e; }
      c.aimYaw = Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)) + this.ex;
      c.aimPitch = Math.atan2(_b.y - _a.y, Math.hypot(_b.x - _a.x, _b.z - _a.z)) + this.ey;
      const on = Math.abs(angDiff(c.aimYaw, v.turretYaw)) < 0.035 && this.seenT > sk.react * 1.6 * (1 + over) && this.lostT < 0.3;
      const mg = !T.isVehicle || !T.pesado;
      if (v.kind === 'tanque' && w.time > (this.muT ?? 0)) {
        const ligero = T.isVehicle && !T.pesado, quiere = !T.isVehicle ? (d < 45 ? 2 : 1) : ligero && T.def.fija ? 1 : 0; this.muT = w.time + 5; if (quiere !== v.muni && !(T.isVehicle === undefined && v.cdShell > 1)) v.cambiaMuni(quiere);
      }
      if (v.pesado) { c.fire = on && (T.isVehicle || d > 12 ? w.rnd() < dt * 1.4 : false); c.alt = on && mg && d < 90 && Math.sin(w.time * 2.6 + this.stand * 9) > 0; }
      else c.fire = on && mg && Math.sin(w.time * 3 + this.stand * 9) > -0.2;
    } else { c.aimYaw = v.yaw; c.aimPitch = 0; }
    if (v.hp < v.def.hp * 0.13 && w.rnd() < dt * 0.35 && v.kind !== 'nave' && v.kind !== 'bestia') w.exitVehicle(this);
  }

  /** Lo que sabe el que maneja un blindado: da el frente a lo que lo puede romper, busca el costado del otro, se va marcha atrás y con la oruga cortada no camina. */
  _comoTanque(dt, v, c, T, hold, ruta, dG, nav) {
    const w = this.war, reciente = w.time - v.golpeT < 4.5, blindado = T?.isVehicle && T.pesado, malo = T && this.lostT < 2 && (blindado || T.cls === 'antitanque') ? T.pos : reciente ? v.golpeDe : null;
    const hacia = (x, z) => Math.atan2(-(x - v.pos.x), -(z - v.pos.z)), gira = (y) => clamp(angDiff(y, v.yaw) * 2.4, -1, 1);
    if (v.mal.oruga > 0) { this.flanco = null; c.fwd = 0; c.steer = malo ? gira(hacia(malo.x, malo.z)) : 0; return; }
    if (!malo) { this.flanco = null; return; }
    const yM = hacia(malo.x, malo.z);
    if (this.taller) {                                 // se retira sin darle la espalda, si la base queda para atrás
      if (ruta) { const y = hacia(_p.x, _p.z); if (Math.abs(angDiff(y, yM)) > 1.8) { const da = angDiff(y + Math.PI, v.yaw); c.steer = clamp(da * 2.2, -1, 1); c.fwd = Math.abs(da) > 0.9 ? 0 : -1; } }
      return;
    }
    // un rodeo corto para pegarle donde es blando
    const F = this.flanco;
    if (F) {
      const d = Math.hypot(F.x - v.pos.x, F.z - v.pos.z);
      if (d < 5 && F.sigue) { F.x = F.sigue.x; F.z = F.sigue.z; F.sigue = null; F.t = 8; return; }
      if ((F.t -= dt) < 0 || d < 5 || !T || T !== F.de || T.expone(v.pos) > 1.2) this.flanco = null;
      else { const da = angDiff(hacia(F.x, F.z), v.yaw); c.steer = clamp(da * 2.2, -1, 1); c.fwd = Math.abs(da) > 1.1 ? 0 : 1; return; }
    } else if (blindado && w.time > (this.flancoT ?? 0)) {
      this.flancoT = w.time + 3 + w.rnd() * 3; const dx = v.pos.x - T.pos.x, dz = v.pos.z - T.pos.z, d = Math.hypot(dx, dz);
      if (this.stand > 0.95 && !v.mando && d > 22 && d < 105 && v.hp > v.def.hp * 0.45 && T.expone(v.pos) < 0.8) {
        const b = Math.atan2(dx, dz), R = clamp(d * 0.75, 18, 55), H = w.world.map.half - 8, l = w.rnd() < 0.5 ? 1 : -1;
        for (const s of [l, -l]) for (const a of [1.2, 0.9, 0.6]) {
          const x = T.pos.x + Math.sin(b + s * a) * R, z = T.pos.z + Math.cos(b + s * a) * R; if (this.flanco || Math.abs(x) > H || Math.abs(z) > H) continue;
          if (nav.clear(v.pos.x, v.pos.z, x, z, true)) { this.flanco = { x, z, t: 8, de: T }; continue; }
          // derecho no se puede: en dos tramos, abriéndose primero
          const L = d * 0.98, mx = T.pos.x + Math.sin(b + s * a * 0.55) * L, mz = T.pos.z + Math.cos(b + s * a * 0.55) * L;
          if (Math.abs(mx) < H && Math.abs(mz) < H && nav.clear(v.pos.x, v.pos.z, mx, mz, true) && nav.clear(mx, mz, x, z, true)) this.flanco = { x: mx, z: mz, sigue: { x, z }, t: 8, de: T };
        }
      }
    }
    // peleando parado o despacio: el casco mira a la amenaza. Cada tanto empuja, para no quedarse a vivir ahí
    const c0 = w.time % 15 + this.stand * 7;
    if ((hold || reciente) && c0 % 15 < 10 && !(v.mando || this.squad.mando || v.empuja)) { c.steer = gira(yM); c.fwd = Math.abs(angDiff(yM, v.yaw)) < 0.5 && blindado && Math.hypot(malo.x - v.pos.x, malo.z - v.pos.z) > 75 && dG > 24 ? 0.35 : 0; }
  }

  _pilot(dt, v, c, T, sk, over) {
    const w = this.war, H = w.world.map.half;
    const ground = w.world.height(clamp(v.pos.x + v.vel.x * 1.6, -H, H), clamp(v.pos.z + v.vel.z * 1.6, -H, H));
    const alt = v.pos.y - Math.max(ground, w.world.height(clamp(v.pos.x, -H, H), clamp(v.pos.z, -H, H)));
    this.runT = (this.runT ?? 0) - dt;
    const G = w.flagById[this.metaV];
    const tx = T ? T.pos.x : G.x, tz = T ? T.pos.z : G.z, ty = T ? T.pos.y + 1 : G.y;
    const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz);
    c.fire = c.alt = false; c.side = 0;
    if (this.brk > 0) {
      // se abre para otra pasada
      this.brk -= dt;
      c.aimYaw = this.brkYaw; c.aimPitch = 0.12; c.fwd = 1; c.up = alt < 34 ? 1 : 0;
      if (Math.hypot(v.pos.x, v.pos.z) > H * 0.95) this.brkYaw = Math.atan2(v.pos.x, v.pos.z);
      return;
    }
    const want = T ? 26 : 34;
    c.aimYaw = Math.atan2(-dx, -dz);
    const lead = d / 150;
    if (T && alt > 10) {
      c.aimYaw = Math.atan2(-(dx + T.vel.x * lead), -(dz + T.vel.z * lead));
      c.aimPitch = clamp(Math.atan2(ty - v.pos.y, d), -0.6, 0.2);
    } else c.aimPitch = alt < 12 ? 0.2 : 0;
    c.up = clamp((want - alt) * 0.12, -0.5, 1);
    c.fwd = alt < 9 ? 0.1 : d < 60 ? 0.45 : 0.85;
    if (T && w.time > (this.muT ?? 0)) { this.muT = w.time + 6; v.cambiaMuni(T.isVehicle ? 1 : 0); }
    if (T && this.lostT < 0.4 && this.seenT > sk.react * 1.5 * (1 + over)) {
      const off = Math.abs(angDiff(c.aimYaw, v.yaw)) + Math.abs(c.aimPitch - v.pitch) * 0.7;
      c.fire = off < 0.07 && d < 180;
      c.alt = off < 0.05 && d < 130 && w.rnd() < dt * 1.6;
    }
    if (d < 34 || alt < 6 && this.age > 6) { this.brk = 3.2 + w.rnd() * 2; this.brkYaw = v.yaw + (w.rnd() - 0.5) * 1.2; }
  }

  dispose() {
    this.war.phys.removeCollider(this.cBody); this.war.phys.removeCollider(this.cHead);
    this.view.mesh.removeFromParent();
    this.view.mesh.skeleton.dispose();
  }
}
