import { clamp, clamp01 } from '../battle/noise.js';
import { PISO_SAL, PORTON } from '../battle/salar.js';
import { JEFA } from '../carrera/misiones.js';
import * as REGLAS from '../carrera/reglas.js';
import { lee } from './util.js';

/** Interfaz de la persecución: la orden con los kilómetros que faltan, a quién tirarle, el arpón, el plano de la fortaleza y el paso del salar al hangar. Se mezcla con HudSystem. */
const ROJO = '#e5452f', ORO = '#ffc53d', { max, min, PI, hypot, round, sin, cos } = Math;
const ORDEN = ['Sacate de encima a la escolta', 'Volá las torretas', 'Arrancale el portón', 'Subí por la rampa'];
const DICE = ['Los blindados azules vienen por vos. Tirales o sacalos del camino', 'Andá por los costados y tirales a las que te apuntan', 'Ponete atrás, cerca de la popa, y disparale el arpón con E', 'Está abierto. Metete derecho, a fondo'];
const km = (m) => (m / 1000).toFixed(1).replace('.', ',');

export const HUDCAZA = {
  _cazaReloj() {
    const W = this.war, S = W.caza, R = this.$('reloj'), v = W.me.vehicle, i = S.paso; if (R.hidden) { R.hidden = false; this.$('ciega').style.opacity = 0; }
    const T = i === 0 ? `Quedan ${max(0, S.D.cobradores - S.cob)}` : i === 1 ? `${min(S.tor, S.D.torretas)} de ${S.D.torretas}` : i === 2 ? (S.jala > 0.01 ? `Portón al ${round(S.jala * 100)} %` : 'Arpón: E') : '', k = i === 0 ? S.cob / S.D.cobradores : i === 1 ? S.tor / S.D.torretas : i === 2 ? S.jala : 1, poco = S.faltan < 1500;
    this._set(R.children[0], `${km(S.faltan)} km`); this._set(R.children[1], v?.cable ? 'Frená con S: tirá del portón' : ORDEN[i]); this._set(R.children[2], T); R.children[2].className = ''; R.classList.toggle('ya', poco); const q = round(clamp01(k) * 200) / 200; if (R._k !== q) { R._k = q; R.style.setProperty('--k', q); }
    if (!this._cazaH) { this._cazaH = true; this.$('hud').classList.add('caza'); }
  },
  /** Autos nuestros a la izquierda, torretas que quedan a la derecha. */
  _cazaTop(yo) {
    const W = this.war, S = W.caza, $ = this.$, a = W.tickets[yo], b = S.torres.length - S.tor; this._set($('tkY'), a); this._ancho($('tkY').nextElementSibling.firstElementChild, a / S.D.autos); this._set($('tkR'), b); this._ancho($('tkR').nextElementSibling.firstElementChild, b / S.torres.length);
  },
  _cazaKit(v) {
    const n = round(v.nitro * 20), k = `caza${v.lanzas}|${n}|${v.lanzaT > 0}`; if (this._kitK === k) return; this._kitK = k;
    this.$('kit').innerHTML = this._fichas([['especial', 'G', v.lanzas, !v.lanzas, 'Lanza explosiva'], ['motor', 'Shift', '', v.nitro < 0.05, 'Nitro']]); const i = this.$('kit').lastElementChild.querySelector('i'); i.classList.add('cd'); i.style.height = (1 - n / 20) * 100 + '%';
  },
  _cazaPrompt() {
    const W = this.war, S = W.caza, v = W.me.vehicle; if (!v || W.over) return ''; if (v.cable) return S.jala > 0.02 && v.cable.fuerza > 0.3 ? '' : '<kbd>S</kbd>Frená para tirar del portón<em class="s">E lo suelta</em>';
    return S.apunta ? '<kbd>E</kbd>Disparar el arpón al portón' : '';
  },
  _cazaMarcas(g, proj, w, h) {
    const W = this.war, S = W.caza; if (!S || W.over) return; const cam = this.ctx.camera, yo = W.me.vehicle; g.textAlign = 'center';
    const txt = (t, x, y) => { g.font = '600 13px Saira,sans-serif'; g.fillStyle = '#fff'; lee(g, t, x, y); };
    /** Una marca; si queda fuera de la vista, se vuelve flecha en el borde. */
    const marca = (p, alto, col, dibuja, nombre) => {
      const q = proj(p, alto), d = hypot(p.x - cam.position.x, p.z - cam.position.z), fuera = !q || q.x < 46 || q.x > w - 46 || q.y < 90 || q.y > h - 90;
      if (!fuera) { g.globalAlpha = hypot(q.x - w / 2, q.y - h / 2) < 46 ? 0.45 : 0.95; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.8; dibuja(q.x, q.y); if (nombre) txt(nombre, q.x, q.y - 21); txt(`${round(d)} m`, q.x, q.y + 25); g.globalAlpha = 1; return; }
      const e = cam.matrixWorldInverse.elements, x = e[0] * p.x + e[4] * (p.y + alto) + e[8] * p.z + e[12], y = e[1] * p.x + e[5] * (p.y + alto) + e[9] * p.z + e[13], z = e[2] * p.x + e[6] * (p.y + alto) + e[10] * p.z + e[14], a = z > 0 ? Math.atan2(-0.35, x) : Math.atan2(-y, x), rx = w * 0.36, ry = h * 0.33;
      g.save(); g.translate(w / 2 + cos(a) * rx, h / 2 + sin(a) * ry); g.rotate(a); g.globalAlpha = 0.9; g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(15, 0); g.lineTo(-7, -11); g.lineTo(-2, 0); g.lineTo(-7, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); txt(`${round(d)} m`, w / 2 + cos(a) * (rx - 27), h / 2 + sin(a) * (ry - 24)); g.globalAlpha = 1;
    };
    const rombo = (x, y) => { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 8, y); g.lineTo(x, y + 9); g.lineTo(x - 8, y); g.closePath(); g.fill(); g.stroke(); }, vida = (v) => (x, y) => { g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = 'rgba(20,10,8,.55)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = ROJO; g.beginPath(); g.arc(x, y, 9, -PI / 2, -PI / 2 + 2 * PI * clamp01(v.hp / v.def.hp)); g.stroke(); };
    for (const v of W.vehicles) if (v.alive && v.bando === S.Q && !v.def.fija && v.driver) marca(v.pos, 2.6, ROJO, rombo);
    if (S.paso === 1) { const L = S.torres.filter((v) => v.alive).sort((a, b) => a.pos.distanceToSquared(cam.position) - b.pos.distanceToSquared(cam.position)); const ve = (v) => { const q = proj(v.pos, 4.6); return q && q.x > 46 && q.x < w - 46 && q.y > 90 && q.y < h - 90; }, alguna = L.some(ve); L.forEach((v, i) => { if (alguna ? ve(v) : !i) marca(v.pos, 4.6, ROJO, vida(v)); }); }
    if (S.paso === 2 && yo && !yo.cable) marca({ x: PORTON.x, y: PISO_SAL + PORTON.y, z: 0 }, 4, ORO, (x, y) => { g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y - 9); g.lineTo(x, y + 6); g.closePath(); g.fill(); g.stroke(); }, 'El portón');
    if (S.paso === 3) marca({ x: PORTON.x + 11, y: PISO_SAL, z: 0 }, 1, ORO, (x, y) => { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y + 6); g.lineTo(x - 10, y + 6); g.closePath(); g.fill(); g.stroke(); }, 'La rampa');
    if (yo?.cable || (S.paso === 2 && S.jala > 0.02)) { const x = w / 2, y = h * 0.27, r = 30; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = ORO; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, -PI / 2, -PI / 2 + 2 * PI * S.jala); g.stroke(); g.lineCap = 'butt'; g.fillStyle = '#fff'; g.font = '700 19px "Saira Condensed",sans-serif'; lee(g, `${round(S.jala * 100)} %`, x, y + 1); }
    for (const b of S.barriles) if (b.alive && yo && b.pos.x < yo.pos.x + 4 && b.pos.distanceTo(yo.pos) < 40) { const q = proj(b.pos, 1.5); if (q) { g.fillStyle = ORO; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, q.y - 9); g.lineTo(q.x + 8, q.y + 5); g.lineTo(q.x - 8, q.y + 5); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#1a1204'; g.font = '700 11px Saira,sans-serif'; g.fillText('!', q.x, q.y + 1); } }
  },
  /** Plano: la marcha va hacia arriba, y la fortaleza siempre a la vista. */
  _cazaMapa(cv, big) {
    const W = this.war, S = W.caza, g = cv.getContext('2d'), n = cv.width, u = cv._u ?? n / 392, me = W.me.vehicle ?? W.me, k = n / (big ? 420 : 250), cx = big ? 40 : clamp(me.pos.x * 0.55 + 20, -20, 110), cz = big ? 0 : clamp(me.pos.z * 0.55, -50, 50), X = (z) => n / 2 - (z - cz) * k, Y = (x) => n / 2 + (x - cx) * k;
    g.fillStyle = '#8d8270'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(255,250,235,.16)'; g.lineWidth = 2 * u; const paso = 40, o = (W.world.salar?.metros ?? 0) % paso; for (let x = -240 + o; x < 320; x += paso) { g.beginPath(); g.moveTo(0, Y(x)); g.lineTo(n, Y(x)); g.stroke(); }
    const caja = (x, z, hx, hz, c) => { g.fillStyle = c; g.fillRect(X(z + hz), Y(x - hx), hz * 2 * k, hx * 2 * k); }; for (const x of [-37.3, 37.3]) for (const z of [-23, 23]) caja(x, z, 21.6, 7.1, '#20272c'); caja(0, 0, 68, 21, '#2f4f7d'); caja(6, 0, 34, 12, '#46699c'); caja(-52, 0, 7, 15, '#46699c');
    if (S.paso >= 2) { g.fillStyle = ORO; g.fillRect(X(5.4), Y(PORTON.x - 1), 10.8 * k, (S.paso === 3 ? 13.5 : 2.4) * k); }
    for (const v of S.torres) { g.fillStyle = v.alive ? ROJO : '#15181a'; g.strokeStyle = v.alive ? '#fff' : '#0008'; g.lineWidth = 1.6 * u; g.beginPath(); g.arc(X(v.pos.z), Y(v.pos.x), 6 * u, 0, 7); g.fill(); g.stroke(); }
    for (const a of S.anillos) if (a.t > 0) { g.strokeStyle = ROJO; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(X(a.z), Y(a.x), 7 * k, 0, 7); g.stroke(); }
    for (const v of W.vehicles) { if (v.def.fija || !v.alive) continue; const yo = v === W.me.vehicle, r = (yo ? 11 : 8) * u; g.save(); g.translate(clamp(X(v.pos.z), r, n - r), clamp(Y(v.pos.x), r, n - r)); g.rotate(-(v.yaw - PI / 2)); g.fillStyle = yo ? '#fff' : v.bando === S.A ? ORO : ROJO; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.7, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.7, r * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  },
  _cazaAviso({ que, i, v, faltan }) {
    if (!this._live()) { if (que === 'paso') this._cazaPend = i; return; } const W = this.war, S = W.caza, A = S.A;
    if (que === 'paso') { this.banner(ORDEN[i], DICE[i], A, JEFA); this._bT = 4.6; this._bF = 2.4; }
    else if (que === 'torreta') { if (this.enCarrera && this._cazaMia(v)) this._mTorre++; if (faltan > 0 && S.paso === 1) this.aviso(faltan === 1 ? 'Queda una torreta' : `Voló. Quedan ${faltan} torretas`, '', A); }
    else if (que === 'cobrador') { if (S.paso === 0 && S.cob < S.D.cobradores) this.note({ text: `Uno menos. Quedan ${S.D.cobradores - S.cob}` }); }
    else if (que === 'cruje') this.note({ text: i === 1 ? 'El portón cede' : 'Las bisagras no dan más' }); else if (que === 'corto') this.note({ text: 'Se cortó el cable. Volvé a engancharte' });
  },
  /** ¿La volaste vos, o tu artillero desde tu auto? */
  _cazaMia(v) { const b = v.lastBy; return !!b && (b.isPlayer || (!!b.vehicle && b.vehicle === this.war.me.vehicle)); },
  _cazaCierre(o) {
    const M = REGLAS.mision(this.C ?? { nivel: 5 }), g = o.winner === this.war.me.team;
    return { titulo: g ? 'Adentro' : M.pierde[0], sub: g ? (o.autos === 1 ? 'Llegó un solo auto: vamos a ser pocos' : `Llegaron ${o.autos ?? 5} autos. ${(o.autos ?? 5) > 4 ? 'Viene toda la banda' : 'Somos los que somos'}`) : '', texto: `${o.motivo === 'autos' ? 'Nos quedamos sin autos. ' : o.motivo === 'ruta' ? 'Se terminó el salar y no la abordamos. ' : ''}${g ? '' : M.pierde[1] + ' '}Duró ${Math.floor(o.time / 60)}:${String(Math.floor(o.time % 60)).padStart(2, '0')}.` };
  },
  /** Adentro: guarda lo hecho afuera y arma la segunda parte en el hangar. */
  _cazaAborda() {
    const a = this._carR(null); this._cazaR = { bajas: a.bajas, muertes: a.muertes, tiempo: a.tiempo }; const o = REGLAS.dentro(this.C, this.war.caza?.autos ?? 5); this._arranca(o, o.cond.titulo.n, o.cond.titulo.n);
  },
};
