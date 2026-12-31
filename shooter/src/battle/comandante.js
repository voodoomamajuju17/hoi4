import { FACCIONES, bandos, other } from '../facciones/index.js';
import { DICE, MANDOS, estiloDe } from '../facciones/comandantes.js';

/**
 * COMANDANTE — uno por bando. Mira el campo con lo que su gente ve, elige dónde atacar y qué defender, reparte escuadrones y
 * vehículos, y guarda la artillería y la orden del general para cuando hacen falta. Se mezcla con WarSystem.
 * Los escuadrones a los que el jugador les dio una orden no le hacen caso, y en el sabotaje y en las capitales manda la regla propia del modo.
 *   C = { t, S estilo, M nivel, vista Map(enemigo → dónde y cuándo se lo vio), parte { punto → fuerzas }, plan, falla }
 *   plan = { f, fase 'junta' | 'asalto', t0, sq [escuadrones], n0 }
 * Si es un general o un caudillo el que manda y cae, su bando pelea un rato sin plan.
 */
const CERCA = 42, LISTOS = 78, MUDO = 24;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const COMANDANTE = {
  _cmdInicio(K, id) {
    this.cmd = null; this._caza = null; this._cazaT = this._cazaK = 0; if (this.sab || this.cap || this.cond?.mision || !this.flags.length || !this.squads.length) return;
    const mio = this.esc ? this.me.team : null;
    this.cmd = {};
    for (const t of bandos()) {
      if (this.sinCmd?.[t]) continue; const gen = this.ejer?.[t]?.gen?.id ?? null, nivel = t === mio && id === 'recluta' ? 'veterano' : id;
      this.cmd[t] = { t, S: { ...estiloDe(t, gen), ...this.ajCmd?.[t] }, M: MANDOS[nivel] ?? MANDOS.veterano, vista: new Map(), parte: {}, plan: null, falla: {}, T: 0.5 + this.rnd(), mudo: 0, dijo: -99, T0: this.tickets[t], defiende: K?.defiende === t };
    }
  },
  _cmdPaso(dt) {
    if (!this.cmd || this.over) return;
    for (const t in this.cmd) { const C = this.cmd[t]; if ((C.T -= dt) > 0) continue; C.T = 2.4 * C.M.ritmo * (0.85 + this.rnd() * 0.3); this._cmdPiensa(C); }
    if (this.esc) this._cmdCaza();
  },
  /** Cayó el que mandaba. */
  _cmdCae(t) { const C = this.cmd?.[t]; if (!C) return; C.mudo = this.time + MUDO; C.plan = null; this._cmdSuelta(C); },
  _cmdSuelta(C) {
    for (const q of this.squads) if (q.team === C.t && q.cmd) { q.cmd = null; q.espera = 0; q.until = Math.min(q.until, this.time + this.rnd() * 3); }
    for (const v of this.vehicles) if (v.bando === C.t) { v.meta = null; v.espera = 0; v.empuja = false; }
  },

  /* ------------------------------------------------------ qué se sabe */

  /** Anota a los enemigos a la vista y calcula cuánta gente hay en cada punto. Lo que no se ve se recuerda un rato y después se supone. */
  _cmdMira(C) {
    const t = C.t, r = other(t), now = this.time, V = C.vista, ve = new Set();
    for (const s of this.soldiers) if (s.isBot && s.alive && s.team === t && s.target && s.visible) ve.add(s.target);
    for (const f of this.flags) if (f.count[t] > 0 && f.count[r] > 0) for (const s of this.soldiers) if (s.alive && s.team === r && dist(s.pos, f) < (f.r ?? 14)) ve.add(s);
    let vivos = 0, vistos = 0;
    for (const s of this.soldiers) {
      if (s.team !== r) continue; if (!s.alive) { V.delete(s); continue; } vivos++;
      if (ve.has(s) || s.spotted > now || (s.vehicle && ve.has(s.vehicle))) { const m = V.get(s) ?? {}; m.x = s.pos.x; m.z = s.pos.z; m.t = now; m.k = s.vehicle && !s.vehicle.def.fija && !s.asiento ? (s.vehicle.pesado ? 3 : 2) : 1; V.set(s, m); }
    }
    const memo = 24 * C.M.ve; for (const [s, m] of V) if (now - m.t > memo) V.delete(s); else vistos++;
    const suyos = this.flags.filter((f) => f.owner === r).length, supone = suyos ? ((vivos - vistos) * 0.3) / suyos : 0;
    for (const f of this.flags) {
      const P = (C.parte[f.id] ??= { f }); P.mio = P.el = P.viene = P.cerca = 0;
      for (const s of this.soldiers) if (s.alive && s.team === t && !(s.vehicle?.def.fly && !s.vehicle.ground)) { const d = dist(s.pos, f); if (d < 34) P.mio += s.vehicle?.pesado && !s.asiento ? 3 : 1; }
      for (const m of V.values()) { const d = dist(m, f), k = m.k * (1 - (now - m.t) / (memo * 1.6)); if (d < 34) P.el += k; if (d < 46) P.cerca += k; if (d < 62) P.viene += k; }
      if (f.owner === r) P.el += supone;
    }
  },
  _cmdDonde(q, B) { let x = 0, z = 0, n = 0; for (const m of q.members) if (m.alive) { x += m.pos.x; z += m.pos.z; n++; } return n ? { x: x / n, z: z / n, n } : { x: B.x, z: B.z, n: 0 }; },

  /* ------------------------------------------------------- qué se hace */

  _cmdPiensa(C) {
    const t = C.t, r = other(t), now = this.time, S = C.S, N = this.world.nav, B = this.world.map.bases[t], O = this.world.map.bases[r];
    if (now < C.mudo) return; this._cmdMira(C);
    const Q = this.squads.filter((q) => q.team === t && !q.unico && !q.mando && !q.caza && !(q.fijo > now) && q.members.length && !(q.mia && q.orden.tipo !== 'libre' && !q.lejos));
    for (const q of this.squads) if (q.team === t && q.cmd && !Q.includes(q)) { q.cmd = null; q.espera = 0; }
    if (!Q.length) { C.plan = null; return this._cmdMotor(C, []); }
    const D = new Map(Q.map((q) => [q, this._cmdDonde(q, B)])), lejos = (q, f) => { const p = D.get(q); return Math.min(600, N.dist(f.id, p.x, p.z)); };
    const F = this.flags, dif = this.held[t] - this.held[r];
    const T0r = this.cmd[r]?.T0 ?? C.T0, ventaja = this.tickets[t] / C.T0 - this.tickets[r] / T0r;
    C.postura = dif >= S.sost && ventaja > -0.1 ? 'sostiene' : dif < 0 && (ventaja < -0.14 || this.tickets[t] < C.T0 * 0.3) ? 'todo' : 'avanza';

    // ---- el ataque principal: sigue, o no salió y hay que buscar otro
    let P = C.plan;
    if (P) {
      const p = C.parte[P.f.id], en = now - P.t0; if (P.f.owner === t || P.f.cerrado || !P.sq.length) P = null;
      else {
        const caidos = P.sq.reduce((a, q) => a + q.members.filter((m) => !m.alive).length, 0), van = P.sq.reduce((a, q) => a + q.members.length, 0) || 1;
        if (P.fase === 'asalto' && en > 18 && Math.abs(P.f.prog) > 0.85 && (en > S.terco || (caidos > van * 0.72 && p.mio < p.el * 0.6))) { C.falla[P.f.id] = now + 30; this._cmdDice(C, 'cambia', P.f); P = null; }
      }
    }
    // ---- cuánto vale cada punto y cuántos escuadrones pide
    const L = F.filter((f) => !f.cerrado || f.owner === t).map((f) => {
      const p = C.parte[f.id], mio = f.owner === t, peligra = mio && (f.contested || f.count[r] > 0 || p.cerca - p.mio > 1.5); let v, pide;
      if (peligra) { v = 46 + 8 * S.guarda + Math.min(p.viene, 8); pide = Math.min(3, Math.max(1, Math.ceil((p.viene - p.mio * 0.35) / S.ficha))); }
      else if (mio) { // plantarse rinde más que atacar: con ventaja, la gente va a los puntos propios que dan al enemigo
        const planta = C.postura === 'sostiene', frente = planta ? F.reduce((a, q) => (q.owner === t ? a : Math.min(a, dist(q, f))), 400) : 0;
        v = S.quieto + (planta ? S.planta * S.guarda - frente * 0.18 : 0) - dist(f, O) * 0.03; pide = planta && S.planta > 50 && frente < 170 ? 2 : 1; }
      else { v = 60 + (f.owner ? 5 : 0) - p.el * S.miedo * 0.4 + (P?.f === f ? 40 * S.masa : 0) - (C.falla[f.id] > now ? 22 : 0); pide = Math.max(1, Math.ceil((p.el + 1) / S.ficha)) + (P?.f === f ? 1 : 0); }
      if (f.kind) v += f.kind === FACCIONES[t].prefiere ? 16 : 6;
      return { f, v, pide, n: 0, sq: [], peligra, que: peligra ? 'defiende' : mio ? 'guarda' : 'toma' };
    });
    // ---- quién va adónde: de a uno, la mejor pareja que quede. El caudillo cuida lo suyo cuando tienen más de la mitad de los puntos
    const cuida = this.held[t] * 2 > F.length;
    const libre = [...Q], azar = (q, f) => { if (!(q.gustoT > now)) { q.gustoT = now + 25 + this.rnd() * 10; q.gusto = {}; } return (q.gusto[f.id] ??= this.rnd() * 14); };       // un gusto que dura: sin dudar a cada rato
    while (libre.length && L.length) {
      let bq = 0, bl = 0, bs = -1e9;
      libre.forEach((q, i) => L.forEach((T, j) => { const s = T.v - lejos(q, T.f) * S.paso - (T.n < T.pide ? T.n * 7 : (T.n - T.pide + 1) * (T.que === 'toma' ? 26 : 58)) + (q.cmd?.f === T.f ? S.fijo : 0) + azar(q, T.f) + (cuida && q.cau && !q.cau.gen ? (T.que === 'toma' ? -70 : 50) : 0); if (s > bs) { bs = s; bq = i; bl = j; } }));
      const q = libre.splice(bq, 1)[0], T = L[bl], viejo = q.cmd; T.n++; T.sq.push(q);
      if (viejo?.f !== T.f) { const k = this.rnd(); q.ruta = k < S.rodeo ? (this.rnd() < 0.5 ? 'n' : 's') : null; }
      q.cmd = { f: T.f, que: T.que }; q.goal = T.f.id; q.until = now + 9 * C.M.ritmo; q.espera = 0;
    }
    const peligra = L.filter((T) => T.peligra).map((T) => ({ f: T.f, P: C.parte[T.f.id] })).sort((a, b) => b.P.viene - a.P.viene), def = peligra.length;
    // el ataque principal es el que más gente se llevó
    const A = L.filter((T) => T.que === 'toma' && T.n > 0).sort((a, b) => b.n + (b.f === P?.f ? 1.5 : 0) - a.n - (a.f === P?.f ? 1.5 : 0))[0];
    if (!A) P = null; else if (P?.f !== A.f) P = { f: A.f, fase: 'nada', t0: now, sq: [] };
    if (P) {
      const p = C.parte[P.f.id], van = (P.sq = A.sq); A.que = 'plan'; for (const q of van) q.cmd.que = 'plan';
      // junta: los que llegan primero esperan a los que vienen atrás, si hay con quién pelear y vienen cerca
      if (P.fase === 'nada') { P.fase = van.length > 1 && p.el >= 2.5 && S.junta > 0 ? 'junta' : 'asalto'; P.t0 = now; this._cmdDice(C, C.postura === 'todo' ? 'todo' : P.fase === 'junta' ? 'junta' : 'asalto', P.f, true); }
      if (P.fase === 'junta') {
        let ya = 0, atras = 0; for (const q of van) for (const m of q.members) if (m.alive && !(m.vehicle && !m.vehicle.def.fija)) { const d = N.dist(P.f.id, m.pos.x, m.pos.z); if (d < LISTOS) ya++; else if (d < LISTOS + 75) atras++; }
        if (ya) P.t1 ??= now; if ((P.t1 && now - P.t1 > S.junta * C.M.junta) || (ya > 3 && atras < 2) || P.f.count[t] > 1 || now - P.t0 > 45) { P.fase = 'asalto'; P.t0 = now; P.va = true; } else for (const q of van) q.espera = CERCA;
      }
      if (P.va) { P.va = false; for (const q of van) for (const m of q.members) if (m.alive && !m.vehicle && S.empuje) { m.cub = null; m.cubT = m.avanzaT = now + S.empuje; } this._cmdDice(C, 'asalto', P.f); this.ctx.events.emit('war:plan', { team: t, que: 'asalto', f: P.f }); }
    }
    if (C.plan !== P) { C.plan = P; if (P) this.ctx.events.emit('war:plan', { team: t, que: 'plan', f: P.f }); }
    if (def && peligra[0] && C.parte[peligra[0].f.id].viene > 3.4 && peligra[0].f !== C.cuido) { C.cuido = peligra[0].f; this._cmdDice(C, 'defiende', C.cuido); } else if (!peligra.length) C.cuido = null;
    C.tareas = L.filter((T) => T.n); this._cmdMotor(C, peligra);
  },

  /** Tanques, exploradores y naves: con el ataque, o adonde estén por perder un punto. El último tanque pelea de lejos. */
  _cmdMotor(C, peligra) {
    const t = C.t, S = C.S, P = C.plan, J = this.ejer?.[t]?.vidas, urge = peligra.find(({ P: p }) => p.viene > 3)?.f; let i = 0;
    for (const v of this.vehicles) {
      if (v.team !== t || v.def.fija || v.def.avion || v.kind === 'bestia') continue; const d = v.driver;
      if (C.S.motor === 0 || !v.alive || !d?.isBot || v.mando || d.squad.mando || (d.squad.mia && d.squad.orden.tipo !== 'libre') || !C.tareas) { v.meta = null; v.espera = 0; v.empuja = false; continue; }
      let f = null, asalta = false;
      if (v.kind === 'explorador') f = (C.tareas.find((q) => q.que === 'toma') ?? C.tareas.find((q) => q.que === 'plan'))?.f;
      else { const def = urge && (i++ % 2 === 1 || !P || dist(v.pos, urge) < dist(v.pos, P.f) * 0.6); f = def ? urge : P?.f; asalta = !def && P?.fase === 'asalto'; }
      if (!f) { v.meta = null; v.espera = 0; v.empuja = false; continue; }
      const ultimo = v.kind === 'tanque' && J && J.tanque <= C.S.cuida && C.postura !== 'todo';
      v.meta = f.id; v.empuja = asalta && !ultimo; v.espera = v.kind === 'explorador' || f.owner === t ? 0 : v.pesado && S.lejos ? S.lejos : ultimo ? 50 : asalta ? 0 : 58; v.cuida = S.taller;
    }
  },

  /** Artillería: antes de entrar, para frenar una concentración sobre lo propio, o porque la batalla se termina y sobra. */
  _cmdFuego(C, A) {
    const t = C.t, B = this.world.map.bases[t], P = C.plan, junto = (f, R) => { let x = 0, z = 0, n = 0; for (const [s, m] of C.vista) if (this.time - m.t < 7 && dist(m, f) < R) { x += m.x * m.k; z += m.z * m.k; n += m.k; } return n ? { x: x / n, z: z / n, n } : null; };
    const limpio = (p) => p && !this.soldiers.some((s) => s.alive && s.team === t && dist(s.pos, p) < 17) && dist(p, this.world.map.bases[other(t)]) > 38 ? p : null, pide = 3.2 / C.S.fuego;
    if (P && (P.fase === 'junta' || this.time - P.t0 < 9)) { const p = limpio(junto(P.f, 26)); if (p && p.n >= pide) return p; }
    for (const k in C.parte) { const f = C.parte[k].f; if (f.owner !== t) continue; const p = junto(f, 55); if (p && p.n >= pide + 1.2 && limpio(p)) return p; }
    const resta = Math.min(this.tickets[t] / C.T0, this.tickets[other(t)] / (this.cmd[other(t)]?.T0 ?? C.T0)), balas = (A.tiros + A.mar) / (C.B0 ??= A.tiros + A.mar);
    return balas > resta * 1.05 / C.S.fuego || resta < 0.2 ? this.blancoObus((A.ojo ??= { pos: { x: B.x, z: B.z } }), t) : null;
  },

  /** La orden del general espera al ataque: null si no opina, false si conviene aguantarla, o el punto donde va. */
  _cmdOrden(t) { const P = this.cmd?.[t]?.plan; return !P || P.sq.length < 2 ? null : P.fase === 'junta' ? false : this.time - P.t0 < 11 ? P.f : null; },

  /* ------------------------------------------------------ el jugador */

  /** Al que viene matando sin caer le mandan un escuadrón. */
  _cmdCaza() {
    const me = this.me, Z = this._caza, now = this.time, r = other(me.team), C = this.cmd[r]; this._cazaK ??= 0; if (me.kills < this._cazaK || (!me.alive && !me.caido)) this._cazaK = me.kills;
    if (Z) { if (now < Z.t && me.alive) { const m = C?.vista.get(me); if (m) this._cmdRastro(Z, m); return; } Z.sq.caza = null; if (Z.sq.blanco === me) Z.sq.blanco = null; Z.sq.until = 0; this._caza = null; this._cazaT = now + 70; return; }
    if (!C || now < Math.max(C.mudo, this._cazaT ?? 0) || !me.alive || me.kills - this._cazaK < (this.skillId === 'elite' ? 7 : this.skillId === 'recluta' ? 14 : 9)) return;
    const m = C.vista.get(me); if (!m || now - m.t > 5) return; let b = null, bd = 190;
    for (const q of this.squads) { if (q.team !== r || q.unico || q.cau || q.mando || q.cmd?.que === 'defiende') continue; const p = this._cmdDonde(q, me.pos), d = dist(p, me.pos); if (p.n > 1 && d < bd) { bd = d; b = q; } }
    if (!b) return; b.cmd = null; b.espera = 0; b.caza = true; b.blanco = me; this._caza = { sq: b, t: now + 32 }; this._cmdRastro(this._caza, m);
    this.anuncia(r, 'Te están buscando', 'Venís matando demasiado: mandaron un escuadrón por vos');
  },
  _cmdRastro(Z, m) { const f = this.flags.reduce((a, q) => (dist(q, m) < dist(a, m) ? q : a)); Z.sq.goal = f.id; Z.sq.until = this.time + 6; },

  /** Una línea por radio a los del jugador, muy de vez en cuando. */
  _cmdDice(C, que, f, nuevo = false) {
    if (!this.esc || C.t !== this.me.team || this._silent || this.time < 14 || this.time - C.dijo < (que === 'asalto' && !nuevo && C.dijoF === f ? 6 : 34)) return;
    if (que === 'asalto' && !nuevo && C.dijoF !== f) return; const L = DICE[que], E = this.caudillos?.[C.t];
    C.dijo = this.time; C.dijoF = f; this.ctx.events.emit('war:radio', { quien: { name: E?.vivo ? E.C.n : 'Comando', team: C.t }, texto: L[(this.rnd() * L.length) | 0].replace('{x}', f.name), comando: true });
    this.audio.play?.('tonos', null, { level: 0.14, sube: que !== 'cambia', bus: 'ui' });
  },
  /** Qué le toca a un grupo que no tiene una orden del jugador. */
  _cmdPalabras(g) {
    const f = g.sq ? g.sq.cmd?.f : this.flagById[g.v.meta]; if (!f || !this.cmd?.[this.me.team]) return null; const t = this.me.team;
    return f.owner === t ? `Cuida ${f.name}` : (g.sq?.espera ?? 0) > 0 ? `Se junta cerca de ${f.name}` : `Va a tomar ${f.name}`;
  },
  /** El plan del bando del jugador, para el mapa: { f, texto } o null. */
  planEnPalabras(t = this.me.team) {
    const C = this.cmd?.[t]; if (!C) return null; if (this.time < C.mudo) return { f: null, texto: 'Cayó el que mandaba: cada uno pelea por su cuenta' };
    const P = C.plan, D = C.tareas?.filter((q) => q.que === 'defiende').map((q) => q.f.name) ?? [], y = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0]);
    const a = P ? (P.fase === 'junta' ? `Juntarse y entrar en ${P.f.name}` : `Tomar ${P.f.name}`) : '', b = D.length ? `${a ? 'aguantar en' : 'Aguantar en'} ${y([...new Set(D)])}` : '';
    return a || b ? { f: P?.f ?? null, texto: a && b ? `${a}, y ${b}` : a || b } : null;
  },
};
