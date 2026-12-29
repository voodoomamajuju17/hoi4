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
const CERCA = 42, LISTOS = 78, MUDO = 24, FICHA = 4;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const COMANDANTE = {
  _cmdInicio(K, id) {
    this.cmd = null; this._caza = null; if (this.sab || this.cap || !this.flags.length || !this.squads.length) return;
    const mio = this.esc ? this.me.team : null;
    this.cmd = {};
    for (const t of bandos()) {
      if (this.sinCmd?.[t]) continue; const gen = this.ejer?.[t]?.gen?.id ?? null, nivel = t === mio && id === 'recluta' ? 'veterano' : id;
      this.cmd[t] = { t, S: estiloDe(t, gen), M: MANDOS[nivel] ?? MANDOS.veterano, vista: new Map(), parte: {}, plan: null, falla: {}, T: 0.5 + this.rnd(), mudo: 0, dijo: -99, T0: this.tickets[t], defiende: K?.defiende === t };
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
      const P = (C.parte[f.id] ??= { f }); P.mio = P.el = P.viene = 0;
      for (const s of this.soldiers) if (s.alive && s.team === t && !(s.vehicle?.def.fly && !s.vehicle.ground)) { const d = dist(s.pos, f); if (d < 34) P.mio += s.vehicle?.pesado && !s.asiento ? 3 : 1; }
      for (const m of V.values()) { const d = dist(m, f), k = m.k * (1 - (now - m.t) / (memo * 1.6)); if (d < 34) P.el += k; if (d < 62) P.viene += k; }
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
    const F = this.flags, mias = F.filter((f) => f.owner === t), otras = F.filter((f) => f.owner !== t && !f.cerrado), dif = this.held[t] - this.held[r];
    const T0r = this.cmd[r]?.T0 ?? C.T0, ventaja = this.tickets[t] / C.T0 - this.tickets[r] / T0r;
    C.postura = dif >= 2 || (dif >= 1 && ventaja >= -0.06) ? 'sostiene' : dif < 0 && (ventaja < -0.14 || this.tickets[t] < C.T0 * 0.3) ? 'todo' : 'avanza';

    // ---- tareas, de la más urgente a la que menos: { f, n escuadrones, que }
    const L = [], libre = [...Q]; let quedan = Q.length;
    const pide = (f, n, que) => { n = Math.min(n, quedan); if (n > 0) { L.push({ f, n, que }); quedan -= n; } };
    // lo propio que está por caer
    const peligra = mias.map((f) => ({ f, P: C.parte[f.id] })).filter(({ f, P }) => f.contested || f.count[r] > 0 || P.viene > 2.2).sort((a, b) => b.P.viene - a.P.viene);
    const tope = Math.max(1, Math.round(Q.length * (C.postura === 'todo' ? 0.25 : 0.45) * S.guarda)); let def = 0;
    for (const { f, P } of peligra) {
      const n = Math.min(3, Math.ceil((P.viene * S.guarda) / FICHA)), k = Math.min(n, tope - def); if (k <= 0) break;
      if (P.viene > P.mio + Q.length * FICHA * 0.8 && C.postura !== 'sostiene') continue;                    // eso ya está perdido: no se tira gente
      def += k; pide(f, k, 'defiende');
    }
    // puntos sin dueño ni gente que quedan más a mano propia que ajena
    for (const f of otras.filter((f) => !f.owner && C.parte[f.id].el < 1.2 && N.dist(t, f.x, f.z) < N.dist(r, f.x, f.z) * 1.12).sort((a, b) => N.dist(t, a.x, a.z) - N.dist(t, b.x, b.z))) if (quedan > 1 || !L.length) pide(f, 1, 'toma');
    // el ataque principal
    let P = C.plan; const tomados = new Set(L.map((q) => q.f));
    if (P) {
      const p = C.parte[P.f.id], en = now - P.t0; if (P.f.owner === t || P.f.cerrado) { P = null; }
      else {
        const caidos = P.sq.reduce((a, q) => a + q.members.filter((m) => !m.alive).length, 0), van = P.sq.reduce((a, q) => a + q.members.length, 0) || 1;
        if (P.fase === 'asalto' && en > 16 && (en > S.terco * (P.f.prog && Math.abs(P.f.prog) < 0.85 ? 1.5 : 1) || (caidos > van * 0.72 && p.mio < p.el * 0.6))) { C.falla[P.f.id] = now + 38; this._cmdDice(C, 'cambia', P.f); P = null; }
      }
    }
    if (quedan > 0 && (!P || tomados.has(P.f))) {
      P = null; let b = null, bs = -1e9;
      for (const f of otras) {
        if (tomados.has(f)) continue; const p = C.parte[f.id]; let d = 0; for (const q of Q) d += lejos(q, f) / Q.length;
        const s = (f.owner ? 32 : 24) - p.el * S.miedo + p.mio * 2.5 - d * 0.13 + (f.kind && f.kind === FACCIONES[t].prefiere ? 10 : 0) + (f.count[t] > 0 ? 12 : 0) - (C.falla[f.id] > now ? 34 : 0) - dist(f, B) * 0.05 + this.rnd() * 9;
        if (s > bs) { bs = s; b = f; }
      }
      if (b) P = { f: b, fase: 'junta', t0: now, sq: [], amaga: this.rnd() < S.finta };
    }
    let suelto = null;
    if (P && quedan > 0) {
      const p = C.parte[P.f.id], quiere = C.postura === 'sostiene' ? 0.42 : C.postura === 'todo' ? 0.95 : S.masa, n = Math.max(Math.min(quedan, Math.ceil(p.el / FICHA)), Math.round(Q.length * quiere));
      const antes = quedan; pide(P.f, Math.max(1, Math.min(n, quedan - (C.postura !== 'todo' && P.amaga && quedan > 2 ? 1 : 0))), 'plan'); if (quedan === antes) P = null;
    }
    // el resto: cuidar lo que está más expuesto, o probar suerte donde no hay nadie
    const expuesta = mias.filter((f) => !tomados.has(f)).sort((a, b) => dist(a, O) - dist(b, O)), flojas = otras.filter((f) => f !== P?.f && !tomados.has(f)).sort((a, b) => C.parte[a.id].el - C.parte[b.id].el || dist(b, P?.f ?? b) - dist(a, P?.f ?? a));
    while (quedan > 0) {
      const cuida = expuesta.length && (C.postura === 'sostiene' || (S.guarda >= 1 && !flojas.length) || (P?.amaga ? !flojas.length : this._cmdDado(C, S.guarda * 0.5)));
      if (cuida) pide(expuesta.shift(), 1, 'guarda'); else if (flojas.length) { suelto = flojas.shift(); pide(suelto, 1, 'suelto'); } else if (expuesta.length) pide(expuesta.shift(), 1, 'guarda'); else if (P) { L.find((q) => q.que === 'plan').n += quedan; quedan = 0; } else { pide(peligra[0]?.f ?? mias[0] ?? F[0], quedan, 'guarda'); }
    }

    // ---- quién va: el que está más cerca, y mejor si ya iba
    const van = []; for (const q of L) for (let i = 0; i < q.n && libre.length; i++) {
      let b = 0, bs = 1e9; libre.forEach((sq, j) => { const s = lejos(sq, q.f) - (sq.cmd?.f === q.f ? 45 : 0) - (sq.cmd?.f === q.f && sq.cmd.que === q.que ? 20 : 0) + (sq.cau && q.que === 'plan' ? 15 : 0); if (s < bs) { bs = s; b = j; } });
      const sq = libre.splice(b, 1)[0], viejo = sq.cmd; if (q.que === 'plan') van.push(sq);
      if (viejo?.f !== q.f) { const k = this.rnd(); sq.ruta = k < S.rodeo ? (this.rnd() < 0.5 ? 'n' : 's') : null; }
      sq.cmd = { f: q.f, que: q.que }; sq.goal = q.f.id; sq.until = now + 9 * C.M.ritmo; if (q.que !== 'plan') sq.espera = 0;
    }
    // un plan nuevo contra un punto vacío no espera a nadie
    if (P) {
      const p = C.parte[P.f.id], nuevo = P !== C.plan; P.sq = van; if (nuevo && (p.el < 1.5 || van.length < 2 || S.junta < 1)) { P.fase = 'asalto'; }
      if (nuevo && P.fase === 'junta') this._cmdDice(C, C.postura === 'todo' ? 'todo' : 'junta', P.f);
      if (P.fase === 'junta') {
        let ya = 0, hay = 0; for (const q of van) for (const m of q.members) if (m.alive && !(m.vehicle && !m.vehicle.def.fija)) { hay++; if (N.dist(P.f.id, m.pos.x, m.pos.z) < LISTOS) ya++; }
        const en = now - P.t0, pac = S.junta * C.M.junta + (P.amaga ? 5 : 0);
        if (en > pac || (en > 3 && ya >= 4 && ya >= hay * 0.7 && !(P.amaga && en < 9)) || P.f.count[t] > 1) { P.fase = 'asalto'; P.t0 = now; P.va = true; }
        for (const q of van) q.espera = P.fase === 'junta' ? CERCA : 0;
      } else for (const q of van) q.espera = 0;
      if (P.va) { P.va = false; for (const q of van) for (const m of q.members) if (m.alive && !m.vehicle) { m.cub = null; m.cubT = m.avanzaT = now + 7; } this._cmdDice(C, 'asalto', P.f); this.ctx.events.emit('war:plan', { team: t, que: 'asalto', f: P.f }); }
    }
    if (C.plan !== P) { C.plan = P; if (P) this.ctx.events.emit('war:plan', { team: t, que: 'plan', f: P.f }); }
    if (def && peligra[0] && C.parte[peligra[0].f.id].viene > 3.4 && peligra[0].f !== C.cuido) { C.cuido = peligra[0].f; this._cmdDice(C, 'defiende', C.cuido); } else if (!peligra.length) C.cuido = null;
    C.tareas = L; this._cmdMotor(C, peligra);
  },
  /** Un sí o no que no cambia a cada rato. */
  _cmdDado(C, p) { if (this.time > (C.dadoT ?? 0)) { C.dadoT = this.time + 20; C.dado = this.rnd(); } return C.dado < p; },

  /** Tanques, exploradores y naves: con el ataque, o adonde estén por perder un punto. El último tanque pelea de lejos. */
  _cmdMotor(C, peligra) {
    const t = C.t, P = C.plan, J = this.ejer?.[t]?.vidas, urge = peligra.find(({ P: p }) => p.viene > 3)?.f; let i = 0;
    for (const v of this.vehicles) {
      if (v.bando !== t || v.def.fija || v.def.avion || v.kind === 'bestia') continue; const d = v.driver;
      if (!v.alive || !d?.isBot || v.mando || d.squad.mando || (d.squad.mia && d.squad.orden.tipo !== 'libre') || !C.tareas) { v.meta = null; v.espera = 0; v.empuja = false; continue; }
      let f = null, asalta = false;
      if (v.kind === 'explorador') f = (C.tareas.find((q) => q.que === 'toma') ?? C.tareas.find((q) => q.que === 'suelto') ?? C.tareas.find((q) => q.que === 'plan'))?.f;
      else { const def = urge && (i++ % 2 === 1 || !P || dist(v.pos, urge) < dist(v.pos, P.f) * 0.6); f = def ? urge : P?.f; asalta = !def && P?.fase === 'asalto'; }
      if (!f) { v.meta = null; v.espera = 0; v.empuja = false; continue; }
      const ultimo = v.kind === 'tanque' && J && J.tanque <= C.S.cuida && C.postura !== 'todo';
      v.meta = f.id; v.empuja = asalta && !ultimo; v.espera = v.kind === 'explorador' || f.owner === t ? 0 : ultimo ? 50 : asalta ? 0 : 58;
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
  _cmdDice(C, que, f) {
    if (!this.esc || C.t !== this.me.team || this._silent || this.time < 14 || this.time - C.dijo < (que === 'asalto' && C.dijoF === f ? 6 : 34)) return;
    if (que === 'asalto' && C.dijoF !== f) return; const L = DICE[que], E = this.caudillos?.[C.t];
    C.dijo = this.time; C.dijoF = f; this.ctx.events.emit('war:radio', { quien: { name: E?.vivo ? E.C.n : 'Comando', team: C.t }, texto: L[(this.rnd() * L.length) | 0].replace('{x}', f.name), comando: true });
    this.audio.play?.('tonos', null, { level: 0.14, sube: que !== 'cambia', bus: 'ui' });
  },
  /** El plan del bando del jugador, para el mapa: { f, texto } o null. */
  planEnPalabras(t = this.me.team) {
    const C = this.cmd?.[t]; if (!C) return null; if (this.time < C.mudo) return { f: null, texto: 'Cayó el que mandaba: cada uno pelea por su cuenta' };
    const P = C.plan, D = C.tareas?.filter((q) => q.que === 'defiende').map((q) => q.f.name) ?? [], y = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0]);
    const a = P ? (P.fase === 'junta' ? `Juntarse y entrar en ${P.f.name}` : `Tomar ${P.f.name}`) : '', b = D.length ? `${a ? 'aguantar en' : 'Aguantar en'} ${y([...new Set(D)])}` : '';
    return a || b ? { f: P?.f ?? null, texto: a && b ? `${a}, y ${b}` : a || b } : null;
  },
};
