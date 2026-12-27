import { RITMO, COSE, FABRICA_EXTRA, ENERGIA_BAJA, CONTRA, UNI, EDI, SUPER, BATALLON, CONVOY, DEFENSAS, REBROTE, GALON } from './datos.mjs';
export const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const DT = 0.25, D2 = (a, b) => { const x = a.x - b.x, y = a.y - b.y; return x * x + y * y; };
export const TIPOS = ['inf', 'mot', 'tan', 'art', 'avi', 'uni'];

export class Partida {
  constructor({ semilla = 1, largo = 540, ancho = 260 } = {}) { this.t = 0; this.rnd = azar(semilla); this.U = []; this.B = []; this.campos = []; this.L = []; this.largo = largo; this.ancho = ancho; this.lado = [null, null]; this.log = []; this.nid = 1; }
  bando(i, o = {}) {
    return (this.lado[i] = { i, $: o.caja ?? 8000, sx: i ? 1 : -1, base: { x: (i ? 1 : -1) * this.largo / 2, y: 0 }, cola: { edi: null, def: null, inf: null, veh: null, air: null }, pend: { edi: [] }, cosechado: 0, gastado: 0, hechas: {}, nhechas: 0, valorHecho: 0, valorTraido: 0, traidas: {}, matado: 0, ola: null, olas: 0, tOla: o.tOla ?? 210, plan: o.plan ?? [], ia: o.ia !== false, gusta: o.gusta ?? { tan: 3, exp: 1, art: 1 }, gInf: o.gInf ?? { fus: 5, at: 3 }, umbral: o.umbral ?? 5000, convoy: [], t1: {}, listoSuper: null, tiros: 0, cos: o.cos ?? 4, demora: o.demora ?? 5, libre: 0, sin: 0, apura: o.apura, ahorra: o.ahorra, guarda: o.guarda, tope: o.tope ?? 90, sinInd: o.sinInd, quieto: o.quieto, contra: o.contra, pide: o.pide, tope0: o.tope0 ?? 480, mana: o.mana ?? 1 });
  }
  campo(x, y, q, rico = 1) { this.campos.push({ x, y, q, rico, max: q }); }
  edif(i, k, listo = true, x = null, y = null) {
    const S = this.lado[i], E = EDI[k]; const n = this.B.filter((b) => b.i === i).length;
    if (x == null) { if (E.def) { const a = (this.B.filter((b) => b.i === i && b.def).length * 0.618 % 1 - 0.5) * 2.2; x = S.base.x - S.sx * 62 * Math.cos(a); y = 70 * Math.sin(a); } else { const a = n * 2.4; const r = 14 + 9 * Math.sqrt(n) * (n ? 1 : 0); x = S.base.x + (n ? r * Math.cos(a) : 0); y = n ? r * Math.sin(a) : 0; } }
    const b = { id: this.nid++, b: 1, i, k, x, y, hp: E.hp, max: E.hp, bl: E.def ? 'def' : 'edif', E, def: E.def, cd: 0, r: E.r }; this.B.push(b);
    S.t1[k] ??= this.t; if (k === 'refi') this.une(i, 'cos', b.x, b.y, false); if (k === 'super') S.carga = 0; return b;
  }
  une(i, k, x, y, traida) { const S = this.lado[i], d = UNI[k]; const u = { id: this.nid++, i, k, d, x: x + (this.rnd() - .5) * 8, y: y + (this.rnd() - .5) * 8, hp: d.hp, max: d.hp, bl: d.bl, cd: this.rnd() * d.cd, tr: traida, bla: null, tb: this.rnd() * .5, st: 'ir', q: 0, modo: 'casa', kill: 0, vet: traida ? 1 : 0, r: 2 }; this.U.push(u); if (traida) { S.valorTraido += d.$; S.traidas[k] = (S.traidas[k] ?? 0) + 1; } return u; }
  tiene(i, k) { return this.B.some((b) => b.i === i && b.k === k); }
  cuenta(i, k) { let n = 0; for (const b of this.B) if (b.i === i && b.k === k) n++; return n; }
  energia(i) { let p = 0, g = 0; for (const b of this.B) if (b.i === i) { if (b.E.e > 0) p += b.E.e * (0.5 + 0.5 * b.hp / b.max); else g -= b.E.e; } return [p, g]; }

  /* ---------------------------------------------------------------- colas */
  avanza(S, q, dt) {
    const c = S.cola[q]; if (!c) return; let v = 1; if (S.apagon < 1) v = Math.max(ENERGIA_BAJA[0], Math.min(ENERGIA_BAJA[1], S.apagon));
    const f = q === 'inf' ? 'cuartel' : q === 'veh' ? 'fabrica' : q === 'air' ? 'pista' : null; if (f) { const n = this.cuenta(S.i, f); if (!n) { S.$ += c.pago; S.cola[q] = null; return; } v /= FABRICA_EXTRA ** (n - 1 + (q === 'veh' && S.local ? 1 : 0)); }
    else if (!this.tiene(S.i, 'patio')) { S.cola[q] = null; return; }
    const falta = c.$ - c.pago, quiero = Math.min(falta, v * dt * 1000 / RITMO), pago = Math.min(quiero, S.$); S.$ -= pago; c.pago += pago; S.gastado += pago; if (pago < quiero - 1e-6) S.sin += dt;
    if (c.pago >= c.$ - 1e-6) { S.cola[q] = null; if (q === 'edi' || q === 'def') { this.edif(S.i, c.k); S.libre = this.t + S.demora; this.log.push([this.t, S.i, c.k]); } else { const b = this.B.find((x) => x.i === S.i && x.k === f), u = this.une(S.i, c.k, b.x - S.sx * 12, b.y, false); S.hechas[c.k] = (S.hechas[c.k] ?? 0) + 1; S.t1[c.k] ??= this.t; if (c.k !== 'cos') { S.nhechas++; S.valorHecho += u.d.$; } } }
  }
  pide(S, q, k) { if (S.cola[q]) return false; const d = UNI[k] ?? EDI[k]; const req = d.pide ? [].concat(d.pide) : []; if (!req.every((r) => this.tiene(S.i, r))) return false; S.cola[q] = { k, $: d.$, pago: 0 }; return true; }
  /* ----------------------------------------------------------------- IA */
  piensa(S) {
    const i = S.i, mias = this.U.filter((u) => u.i === i); const cos = mias.filter((u) => u.k === 'cos').length, ej = mias.filter((u) => u.d.arma), fab = ej.filter((u) => !u.tr).length;
    if (!S.cola.edi && this.t >= S.libre && this.tiene(i, 'patio')) {
      const [p, g] = this.energia(i); let k = null;
      // lo que falta del plan, en orden; si se cayó algo básico, se rehace
      const casaDef = this.B.filter((b) => b.i === i && b.def).length, hay = {}; for (const b of this.B) if (b.i === i) hay[b.k] = (hay[b.k] ?? 0) + 1; const pide = {};
      for (const x of S.plan) { pide[x] = (pide[x] ?? 0) + 1; if ((hay[x] ?? 0) < pide[x]) { k = x; break; } }
      if (k && k !== 'usina' && p + (EDI[k].e < 0 ? EDI[k].e : 0) < g) k = 'usina';
      if (k && EDI[k].def && casaDef >= DEFENSAS + (S.obras ?? 0)) k = null;
      if (k && (S.$ > EDI[k].$ * 0.25 || !S.cola.veh)) this.pide(S, 'edi', k);
    }
    if (!S.cola.veh && this.tiene(i, 'fabrica')) {
      const ref = this.cuenta(i, 'refi'); if (ref && (S.t1.tan || cos < 1) && cos < Math.min(S.cos, 2 * ref) && this.campos.some((c) => c.q > 0)) this.pide(S, 'veh', 'cos');
      else if (fab < S.tope && !S.sinInd && !(S.ahorra && S.cola.edi && S.$ < 1500)) { const n = {}; for (const u of ej) n[u.k] = (n[u.k] ?? 0) + 1; const muro = this.B.filter((b) => b.i !== i && b.def).length; if (S.art0 == null) S.art0 = S.gusta.art ?? 0; if (S.art0) S.gusta.art = S.art0 * (1 + Math.max(0, muro - 3) * .6); const k = Object.keys(S.gusta).filter((x) => !UNI[x].pide || this.tiene(i, UNI[x].pide)).sort((a, b) => ((n[a] ?? 0) + .5) / S.gusta[a] - ((n[b] ?? 0) + .5) / S.gusta[b])[0]; if (k && S.$ > 150) this.pide(S, 'veh', k); }
    }
    if (!S.cola.inf && this.tiene(i, 'cuartel') && fab < S.tope && (cos >= 2 || S.$ > 2600) && !(S.ahorra && S.cola.edi) && S.$ > (this.tiene(i, 'fabrica') ? 700 : 2600)) { const n = {}; for (const u of ej) n[u.k] = (n[u.k] ?? 0) + 1; const k = Object.keys(S.gInf).sort((a, b) => ((n[a] ?? 0) + .5) / S.gInf[a] - ((n[b] ?? 0) + .5) / S.gInf[b])[0]; this.pide(S, 'inf', k); }
    // defensa de casa
    const casa = this.B.filter((b) => b.i === i), otros = this.U.filter((u) => u.i !== i && u.d.arma); let alarma = null, md = 1e9;
    for (const e of otros) for (const b of casa) { const d = D2(e, b); if (d < 95 * 95 && d < md) { md = d; alarma = e; } }
    for (const e of otros) for (const c of mias) if (c.k === 'cos') { const d = D2(e, c); if (d < 45 * 45 && !alarma) alarma = e; }
    S.alarma = alarma;
    // olas: sale todo lo que está en casa cuando junta el umbral; se vuelve si la ola quedó en un tercio
    if (S.fuga) return;
    const enCasa = ej.filter((u) => u.modo === 'casa' && !(S.guarda && u.tr)), val = enCasa.reduce((s, u) => s + u.d.$ * (u.hp / u.max), 0);
    if (S.ola) { const L = ej.filter((u) => u.modo === 'ola'); const v = L.reduce((s, u) => s + u.d.$ * (u.hp / u.max), 0); let cerca = 0, ox = 0, oy = 0; for (const u of L) { ox += u.x / L.length; oy += u.y / L.length; } for (const e of this.U) if (e.i !== i && e.d.arma && D2(e, { x: ox, y: oy }) < 8100) cerca += e.d.$ * e.hp / e.max; for (const b of this.B) if (b.i !== i && b.def && D2(b, { x: ox, y: oy }) < 6400) cerca += b.E.$; if ((v < S.ola.v * 0.5 || (v < S.ola.v * 0.85 && v < cerca * .8)) && !(S.apura && this.t > 720)) { for (const u of L) { u.modo = 'casa'; u.huye = this.t + 25; } S.ola = null; S.fallo = (S.fallo ?? 0) + 1; S.tOla = this.t + 45; } else if (val > S.ola.v * 0.35) { for (const u of enCasa) u.modo = 'ola'; S.ola.v = v + val; } }
    else {
      // sale cuando le alcanza contra lo que hay enfrente (tropa y defensas); si no, cuando llenó el cupo o se acaba el tiempo
      const w = this.valor(1 - i), muro = this.B.reduce((s, b) => s + (b.i !== i && b.def ? b.E.$ : 0), 0), falta = (w + muro * .7) * (S.pide ?? 1.1), lleno = fab >= S.tope * .85, otro = this.lado[1 - i] ?? { convoy: [] };
      const flojo = this.t > 150 && !S.convoy.length && !otro.convoy.length && val > 3000 && val > (w + muro) * 1.5, vuelta = S.contra && (otro.fallo ?? 0) > (S.visto ?? 0) && val > (w + muro * .7) * .9;
      const sale = S.quieto ? false : S.contra ? flojo || vuelta : flojo || (this.t > S.tOla && val > 1800 && (val > falta || lleno || this.t > S.tope0));
      if (sale && (!alarma || val > S.umbral * 1.5)) { S.visto = otro.fallo ?? 0; for (const u of enCasa) u.modo = 'ola'; S.ola = { v: val }; S.olas++; S.t1.ola ??= this.t; }
    }
  }
  /* ------------------------------------------------------------- unidades */
  cosecha(u, S, dt) {
    if (u.st === 'ir') { if (!u.c || u.c.q <= 100) { let m = 1e18; u.c = null; for (const c of this.campos) if (c.q > 400) { const d = D2(c, S.base); if (d < m) { m = d; u.c = c; } } if (!u.c) return; } if (this.va(u, u.c, 7, dt)) u.st = 'carga'; }
    else if (u.st === 'carga') { const x = Math.min(COSE.ritmo * u.c.rico * dt, u.c.q, COSE.carga * u.c.rico - u.q); u.q += x; u.c.q -= x; if (u.q >= COSE.carga * u.c.rico - 1 || u.c.q <= 0) u.st = 'vuelve'; }
    else if (u.st === 'vuelve') { let r = null, m = 1e18; for (const b of this.B) if (b.i === S.i && b.k === 'refi') { const d = D2(b, u); if (d < m) { m = d; r = b; } } if (r && this.va(u, r, 9, dt)) { u.st = 'baja'; u.w = COSE.descarga; } }
    else { u.w -= dt; if (u.w <= 0) { S.$ += u.q; S.cosechado += u.q; u.q = 0; u.st = 'ir'; } }
  }
  va(u, p, a, dt) { const x = p.x - u.x, y = p.y - u.y, d = Math.hypot(x, y); if (d <= a) return true; const s = Math.min(u.d.v * dt, d - a + .01); u.x += x / d * s; u.y += y / d * s; return false; }
  busca(u, arma) {
    const R = arma.ran * 1.0, veo = u.b ? R : Math.max(R + 12, 46); let m = null, mp = 0; const T = CONTRA[arma.arma];
    const V2 = veo * veo; for (const e of this.U) { if (e.i === u.i) continue; const qx = e.x - u.x; if (qx > veo || qx < -veo) continue; const a = e.bl === 'aire'; if (a && !arma.aire) continue; if (!a && arma.soloAire) continue; const d2 = D2(u, e); if (d2 > veo * veo) continue; const d = Math.sqrt(d2); if (arma.min && d < arma.min) continue; const k = T[e.bl] / 100; if (!k) continue; const p = k * Math.min(1, arma.dmg * 3 / e.hp + .4) * (d <= R ? 1.6 : 1) * (1.4 - d / veo * .6) * (e.d.arma ? 1 : .5); if (p > mp) { mp = p; m = e; } }
    if (!m || mp < .25) if (!arma.soloAire && !u.b) for (const b of this.B) { if (b.i === u.i) continue; const d = Math.sqrt(D2(u, b)) - b.r; if (d > veo) continue; if (arma.min && d < arma.min) continue; const k = T[b.bl] / 100; const p = k * (b.def && b.E.arma ? .8 : .35) * (d <= R ? 1.6 : 1) * (1.4 - d / veo * .6); if (p > mp) { mp = p; m = b; } }
    return m;
  }
  pega(u, arma, e) {
    const S = this.lado[u.i], f = GALON.dano[u.vet ?? 0] * (0.9 + 0.2 * this.rnd()) * S.mana; const da = (x, m) => { const v = arma.dmg * m * f * CONTRA[arma.arma][x.bl] / 100 / GALON.aguante[x.vet ?? 0]; x.hp -= v; if (x.hp <= 0 && !x.fin) { x.fin = true; const c = (x.d ?? x.E).$; S.matado += c; if (!u.b) { u.kill += c; const q = u.kill / u.d.$; u.vet = Math.max(u.vet, q >= GALON.dos ? 2 : q >= GALON.uno ? 1 : 0); } } };
    da(e, 1); if (arma.area) for (const x of this.U) if (x !== e && x.i !== u.i && x.bl !== 'aire' && !x.fin) { const d2 = D2(x, e); if (d2 < arma.area * arma.area) da(x, 1 - .6 * Math.sqrt(d2) / arma.area); }
  }
  paso() {
    const dt = DT; this.t += dt; const n = Math.round(this.t / dt); for (const c of this.campos) if (c.q < c.max) c.q += REBROTE * dt;
    for (const S of this.lado) { if (!S) continue; const [p, g] = this.energia(S.i); S.apagon = g > p ? p / g : 1; for (const q in S.cola) if (!(S.cola.edi && S.$ < 300 && this.t > 300 && (q === 'inf'))) this.avanza(S, q, dt); if (n % 4 === S.i) this.piensa(S);
      while (S.convoy.length && S.convoy[0].t <= this.t) { const c = S.convoy.shift(); for (const k in BATALLON[c.u]) for (let j = 0; j < BATALLON[c.u][k]; j++) this.une(S.i, k, S.base.x + S.sx * 25, (this.rnd() - .5) * 40, true); }
      if (S.carga != null && this.tiene(S.i, 'super')) { if (S.apagon >= 1) S.carga += dt; if (S.carga >= SUPER.carga) { S.carga = 0; S.tiros++; S.t1.tiro ??= this.t; this.estalla(S); } }
      if (S.pozos) { S.$ += S.pozos * 5 * dt; S.cosechado += S.pozos * 5 * dt; } }
    const ola = [0, 1].map((i) => { const L = this.U.filter((u) => u.i === i && u.modo === 'ola'); if (!L.length) return null; let x = 0, y = 0; for (const u of L) { x += u.x; y += u.y; } return { x: x / L.length, y: y / L.length }; });
    for (const u of this.U) {
      const S = this.lado[u.i], d = u.d; if (u.k === 'cos') { if (S.fuga) continue; this.cosecha(u, S, dt); continue; } u.cd -= dt; u.tb -= dt;
      if (S.fuga && u.tr) { if (this.va(u, S.sale, 12, dt)) { u.salvo = true; u.fin = true; } continue; }
      if (!d.arma) continue; if (u.bla && (u.bla.fin || u.bla.hp <= 0)) u.bla = null; if (u.tb <= 0) { u.tb = .5; u.bla = this.busca(u, d); }
      const e = u.bla; if (u.huye > this.t && Math.abs(u.x - S.base.x) > 70) { this.va(u, S.base, 60, dt); continue; } if (e) { const D = Math.sqrt(D2(u, e)) - (e.b ? e.r : 0); if (D <= d.ran) { if (u.cd <= 0) { this.pega(u, d, e); u.cd += d.cd; if (u.cd < 0) u.cd = 0; } continue; } if (u.modo === 'ola' || D < 60) { this.va(u, e, d.ran * .95, dt); continue; } }
      if (u.k === 'avi' && u.cd > 6) { this.va(u, S.base, 40, dt); continue; }
      if (u.modo === 'ola') { const o = ola[u.i]; let m = null, md = 1e18; for (const b of this.B) if (b.i !== u.i) { const q = D2(b, o ?? u); if (q < md) { md = q; m = b; } } if (!m) { for (const x of this.U) if (x.i !== u.i) { const q = D2(x, u); if (q < md) { md = q; m = x; } } } if (m) { // la ola va junta: el rápido espera al lento
        const ad = o ? (u.x - o.x) * -S.sx : 0; if (ad > 22 && d.v > 4) this.va(u, m, d.ran * .9, dt * .35); else this.va(u, m, d.ran * .9, dt); } }
      else if (S.alarma) this.va(u, S.alarma, d.ran * .9, dt); else { const p = { x: S.base.x - S.sx * 48, y: ((u.id * 37) % 90) - 45 }; this.va(u, p, 6, dt); }
    }
    for (const b of this.B) if (b.E.arma && (b.k === 'nido' || b.k === 'fuerte' || this.lado[b.i].apagon >= 1)) { b.cd -= dt; b.tb = (b.tb ?? 0) - dt; if (b.bla && b.bla.fin) b.bla = null; if (b.tb <= 0) { b.tb = .5; b.bla = this.busca(b, b.E); } if (b.bla && b.cd <= 0 && D2(b, b.bla) <= b.E.ran ** 2) { this.pega(b, b.E, b.bla); b.cd += b.E.cd; if (b.cd < 0) b.cd = 0; } }
    // separación: barrido por x, para no mirar todos contra todos
    if (n % 2 === 0) { const L = this.U; for (let i = 1; i < L.length; i++) { const u = L[i]; let j = i - 1; while (j >= 0 && L[j].x > u.x) { L[j + 1] = L[j]; j--; } L[j + 1] = u; }
      for (let i = 0; i < L.length; i++) { const u = L[i], ui = u.bl === 'inf'; for (let j = i + 1; j < L.length; j++) { const v = L[j], x = u.x - v.x; if (x < -3) break; const y = u.y - v.y; if (y > 3 || y < -3) continue; const m = ui && v.bl === 'inf' ? 1.6 : 3, d = Math.hypot(x, y) || .1; if (d < m) { const p = (m - d) * .25; u.x += x / d * p; u.y += y / d * p; v.x -= x / d * p; v.y -= y / d * p; } } } }
    if (this.U.some((u) => u.fin || u.hp <= 0)) { for (const u of this.U) if (u.salvo) (this.lado[u.i].vuelven ??= {})[u.k] = (this.lado[u.i].vuelven[u.k] ?? 0) + 1; this.U = this.U.filter((u) => !u.fin && u.hp > 0); }
    if (this.B.some((b) => b.hp <= 0)) { this.B = this.B.filter((b) => b.hp > 0); }
  }
  estalla(S) { let m = null, mp = 0; for (const b of this.B) if (b.i !== S.i) { let p = 0; for (const x of this.B) if (x.i !== S.i && D2(x, b) < SUPER.area ** 2) p += x.E.$ + (['patio', 'fabrica', 'super'].includes(x.k) ? 1500 : 0); if (p > mp) { mp = p; m = b; } } if (!m) return; for (const x of [...this.B, ...this.U]) { const d = Math.sqrt(D2(x, m)); if (d < SUPER.area) { x.hp -= SUPER.dmg * (1 - .7 * d / SUPER.area); if (x.hp <= 0) { x.fin = true; } } } }
  produce(i) { return this.B.some((b) => b.i === i && ['patio', 'cuartel', 'fabrica', 'pista'].includes(b.k)); }
  valor(i) { let v = 0; for (const u of this.U) if (u.i === i && u.d.arma) v += u.d.$ * u.hp / u.max; return v; }
}
