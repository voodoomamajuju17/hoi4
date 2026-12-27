import { clamp, clamp01 } from '../battle/noise.js';
import { CAP } from '../battle/capital.js';
import { CAPITAL, deCap } from '../facciones/capitales.js';
import { FACCIONES, El } from '../facciones/index.js';
import { mmss } from './util.js';

/** Interfaz de la toma de una capital: en qué etapa va, qué falta para el final, marcas de los sitios, avisos y texto del cierre. Se mezcla con HudSystem. */
const min = (t) => t[0].toLowerCase() + t.slice(1);
const num = (v, u) => `${Math.floor(v)}${u ? ' ' + u : ''}`;

export const HUDCAPITAL = {
  _tomaAbiertos() { return this.war.flags.filter((f) => !f.cerrado).map((f) => f.id); },
  _tomaReloj() {
    const W = this.war, S = W.cap, R = this.$('reloj'), D = S.D, T = D.final, ataco = W.me.team === S.A, F = S.final; if (R.hidden) { R.hidden = false; this.$('ciega').style.opacity = 0; } R.classList.remove('ya');
    let a, b, k = 0;
    if (S.fase === 'etapas') {
      const L = W.flags.filter((f) => f.etapa === S.etapa), n = L.filter((f) => f.owner === S.A).length, ids = L.map((f) => f.id).join(' y '), firme = L.length > 1 ? L.find((f) => f.owner === S.A && !f.cerrado) : null, seg = firme ? Math.ceil(CAP.asegura - (firme.firme ?? 0)) : 0; a = `Etapa ${S.etapa + 1} de 3`; k = L.reduce((q, f) => q + clamp01((f.prog + 1) / 2), 0) / (L.length || 1);
      b = L.length === 1 ? (ataco ? `Tomá ${ids}: ${L[0].name}` : `Que no tomen ${ids}: ${L[0].name}`) : ataco ? (n ? `Falta ${L.find((f) => f.owner !== S.A)?.id ?? ''}${firme ? `. ${firme.id} asegurado en ${seg}` : ''}` : `Tomá ${ids}`) : firme ? `Recuperá ${firme.id} antes de ${seg} s` : `Defendé ${L.filter((f) => !f.cerrado).map((f) => f.id).join(' y ')}`;
    } else {
      k = S.k; b = ataco ? T.pide : T.cuida;
      a = T.tipo === 'llaves' ? `${F.hechos} de ${S.sitios.length}` : T.tipo === 'medidor' ? num(F.v, T.unidad) : T.tipo === 'jefe' ? `${Math.max(0, Math.ceil((1 - S.k) * 100))} %` : `${F.n} de ${T.n}`; if (k > 0.72) R.classList.add('ya');
    }
    this._set(R.children[0], a); this._set(R.children[1], b); const q = Math.round(k * 200) / 200; if (R._k !== q) { R._k = q; R.style.setProperty('--k', q); }
    const M = S.def, e = R.children[2], on = S.fase === 'etapas', act = M.act || !!S.rayo; this._set(e, !on ? `${M.D.n}: callada` : act ? M.D.n : `${M.D.n} en ${Math.max(1, Math.ceil(M.prox - W.time))}`); e.className = !on ? 'no' : act ? 'ya' : '';
  },
  _tomaMarcas(g, proj, w, h) {
    const W = this.war, S = W.cap, cam = this.ctx.camera, me = W.me; if (!S) return; const T = S.D.final;
    const texto = (t, x, y) => { g.font = '500 13px Saira,sans-serif'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(t, x, y); g.shadowBlur = 0; };
    const rombo = (p, r, col, l) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y - r * 1.3); g.lineTo(p.x + r * 1.3, p.y); g.lineTo(p.x, p.y + r * 1.3); g.lineTo(p.x - r * 1.3, p.y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '700 16px "Saira Condensed",sans-serif'; g.fillText(l, p.x, p.y + 1); };
    const barra = (x, y, r, k, col) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = r > 30 ? 9 : 7; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = r > 30 ? 5 : 4; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(k)); g.stroke(); g.lineCap = 'butt'; };
    if (S.fase === 'final') {
      S.sitios.forEach((o, i) => {
        if (o.hecho) return; const p = proj(o, 2.9); if (!p) return; p.x = clamp(p.x, 34, w - 34); p.y = clamp(p.y, 150, h - 150); const d = Math.hypot(o.x - cam.position.x, o.z - cam.position.z), cerca = Math.hypot(p.x - w / 2, p.y - h / 2) < 80, toca = o.quien && o.vivo > 0;
        g.globalAlpha = cerca ? 0.5 : 0.94; rombo(p, 12, T.tipo === 'medidor' ? FACCIONES[o.due].color : '#c8452f', i + 1); texto(Math.round(d) + ' m', p.x, p.y + 26); if (o.k > 0.02 && !(toca && o.quien === me)) barra(p.x, p.y, 21, o.k, FACCIONES[o.quien?.team ?? S.A].claro); g.globalAlpha = 1;
        if (toca && o.quien === me) { barra(w / 2, h / 2, 46, o.k, FACCIONES[me.team].claro); g.font = '600 18px "Saira Condensed",sans-serif'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(me.team === S.A ? T.haciendo : T.vuelve, w / 2, h / 2 + 72); g.shadowBlur = 0; }
      });
      const J = S.final.jefe; if (J?.alive) { const alto = J.isVehicle ? (J.def.hy ?? 4) * 2 + 2 : 2.7, p = proj(J.pos, alto); if (p) { p.x = clamp(p.x, 40, w - 40); p.y = clamp(p.y, 140, h - 150); rombo(p, 11, J.team === me.team ? FACCIONES[J.team].color : '#c8452f', '★'); const k = clamp01(J.hp / S.final.vida); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(p.x - 32, p.y + 18, 64, 6); g.fillStyle = J.team === me.team ? FACCIONES[J.team].claro : '#ff6a50'; g.fillRect(p.x - 31, p.y + 19, 62 * k, 4); texto(J.isVehicle ? J.name : T.nombre, p.x, p.y + 34); } }
    }
    const R = S.rayo; if (R && R.px != null) { const p = proj({ x: R.px, y: R.py, z: R.pz }, 0.4); if (p) { const r = clamp(1800 / Math.max(14, Math.hypot(R.px - cam.position.x, R.pz - cam.position.z)), 12, 90); g.strokeStyle = me.team === S.A ? '#ff5a3a' : '#ffd070'; g.lineWidth = 2.5; g.setLineDash([7, 5]); g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.45, 0, 0, 7); g.stroke(); g.setLineDash([]); } }
  },
  _tomaPrompt() { const A = this.war.accion, o = A?.sitio; return !A || (o.quien === this.war.me && o.vivo > 0) ? '' : `<kbd>E</kbd>Mantené para ${min(A.texto)}`; },
  _tomaMapa(g, X, Y, u, n) {
    const W = this.war, S = W.cap; if (!S || S.fase !== 'final') return; const T = S.D.final;
    const r0 = (x, y, r, col, t) => { x = clamp(x, 14 * u, n - 14 * u); y = clamp(y, 14 * u, n - 14 * u); g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${r}px "Saira Condensed",sans-serif`; g.fillText(t, x, y + 1); };
    S.sitios.forEach((o, i) => !o.hecho && r0(X(o.x), Y(o.z), 14 * u, T.tipo === 'medidor' ? FACCIONES[o.due].color : '#c8452f', i + 1)); const J = S.final.jefe; if (J?.alive) r0(X(J.pos.x), Y(J.pos.z), 14 * u, '#c8452f', '★');
  },

  _tomaAviso({ que, n, de, cayo, sigue, sitio, quien, v, punto }) {
    if (!this._live() || this.screen === 'cine') return; const W = this.war, S = W.cap, D = S.D, T = D.final, me = W.me, ataco = me.team === S.A, M = S.def.D, b = (t, s, c, seg) => { this.banner(t, s, c); if (seg) this._bT = seg; }, nota = (text) => this.note({ text });
    const ids = () => { const L = this._tomaAbiertos(); return L.join(' y '); };
    if (que === 'empieza') b(ataco ? `A la toma ${deCap(S.F)}` : `En defensa ${deCap(S.F)}`, `${ataco ? 'Primera etapa' : 'Vienen por la primera etapa'}: ${D.etapas[0]}. ${ataco ? `El punto que sostengas ${CAP.asegura} segundos queda asegurado.` : `El punto que sostengan ${CAP.asegura} segundos ya no se recupera.`}`, S.F, 6);
    else if (que === 'etapa') b(`Cayó: ${cayo}`, ataco ? `Ahora ${sigue}: ${ids()}. Llegaron refuerzos.` : `Retrocedan a ${ids()}: ${sigue}.`, S.A, 5.5);
    else if (que === 'seguro') b(`${punto.id} asegurado`, ataco ? `Falta ${ids()}` : `Queda ${ids()}`, S.A);
    else if (que === 'final') b(D.etapas[2], ataco ? T.pide : T.cuida, S.A, 6.5);
    else if (que === 'hecho') { const suyo = quien.team === S.A, yo = quien === me; b(suyo ? `${T.hecho}: ${sitio.n}` : `Recuperado: ${sitio.n}`, T.tipo === 'llaves' ? (n < de ? `Van ${n} de ${de}` : '') : `${El(S.A)} tiene ${n} de ${de}${yo ? ', gracias a vos' : ''}`, quien.team); }
    else if (que === 'toca') { if (quien.team !== me.team && quien.spotted !== -1) nota(`${quien.team === S.A ? T.haciendo : T.vuelve ?? ''}: ${sitio.n}`); }
    else if (que === 'avance') nota(`${num(v, T.unidad)} ${T.que}`);
    else if (que === 'campana') { nota(`Campanada ${n} de ${de}`); if (n === de - 2) b('Faltan dos campanadas', ataco ? 'Aguantá la plaza' : 'Ahora o nunca', S.A); }
    else if (que === 'para') b('El reloj se frenó', ataco ? 'Hay que volver a tomar la plaza' : `Quedó en ${n} de ${T.n}`, S.Q); else if (que === 'sigue') b('El reloj vuelve a andar', ataco ? 'Aguantá frente al Palacio' : 'Recuperá la plaza', S.A);
    else if (que === 'aviso') nota(`Atención: ${min(M.n)}`);
    else if (que === 'defensa') { if (this._tomaDicho !== S) { this._tomaDicho = S; b(M.n, `${M.d}${ataco ? ` Se termina cuando caiga E.` : ''}`, S.F, 6); } else nota(M.n); }
  },
  _tomaPista(f, owner) {
    const S = this.war.cap, L = this.war.flags.filter((q) => q.etapa === f.etapa), n = L.filter((q) => q.owner === S.A).length; if (f.etapa > 1) return owner === S.A ? 'Cayó la sede' : '';
    return owner === S.A ? (n < L.length ? `Falta ${L.find((q) => q.owner !== S.A).id} para que caiga la etapa` : '') : n || this.war.me.team === S.A ? '' : 'La etapa se sostiene';
  },
  _tomaFinal(o) {
    const S = this.war.cap, D = S.D, cayo = o.winner === S.A, m = D.g === 'f' ? 'a' : 'o';
    return { titulo: cayo ? `Cayó ${D.n}` : `${D.n} sigue en pie`, texto: `${o.motivo === 'final' && cayo ? D.gana : cayo ? `${El(S.Q)} se quedó sin gente. ${D.n} fue tomad${m} casa por casa.` : `${El(S.A)} se quedó sin refuerzos en la etapa ${Math.min(3, S.etapa + 1)}. ${D.aguanta}`} Duró ${mmss(o.time)}.` };
  },
};
