import { clamp, clamp01 } from '../battle/noise.js';
import { MUROS, PUERTAS } from '../battle/fortaleza.js';
import { SAB } from '../battle/sabotaje.js';
import { FACCIONES, El, al, de } from '../facciones/index.js';
import { deSala } from '../facciones/fortalezas.js';
import { mmss } from './util.js';

/** Interfaz del modo Sabotaje: reloj, marcas de los sitios y de la carga, avisos, plano y textos del final. Se mezcla con HudSystem. */
const VERBO = { plantar: 'Armando la carga', desarmar: 'Desarmando la carga', devolver: 'Devolviendo la carga' };

const AVISO = { NAS: 'Se mueven los espejos del foso', SHD: 'Se abren las esclusas', ZJP: 'Están por cortar la luz' };

export const HUDSAB = {
  _sabReloj() {
    const W = this.war, S = W.sab, R = this.$('reloj'); if (R.hidden !== !S) { R.hidden = !S; this.$('ciega').style.opacity = 0; } if (!S) return;
    const yo = W.me.team === S.ataca, puesta = S.estado === 'puesta', n = W.held?.[S.ataca] ?? 0, p = S.portador;
    this._set(R.children[0], puesta ? `${S.sitio.name} ${S.t.toFixed(1)}` : mmss(S.rest)); R.classList.toggle('ya', puesta);
    let t;
    if (S.estado === 'rota') t = '';
    else if (puesta) t = yo ? 'Que no la desarmen' : 'Hay que desarmarla';
    else if (p) t = p === W.me ? (W.libreDeRed() ? 'Llevás la carga: armala en R o en M' : `Interferencia: falta${SAB.salas - n > 1 ? 'n' : ''} ${SAB.salas - n} sala${SAB.salas - n > 1 ? 's' : ''}`) : yo ? `${p.name} lleva la carga` : W.time - S.vista < 4 ? 'La carga está a la vista' : `${El(S.ataca)} lleva la carga`;
    else if (S.estado === 'nada') t = 'La carga quedó inutilizada';
    else if (!S.enCasa) t = `Carga en el suelo, vuelve en ${Math.ceil(SAB.vuelve - S.quieta)}`;
    else t = W.libreDeRed() ? 'Detonador libre, la carga está en el hangar' : `Interferencia: salas ${de(S.ataca)} ${n} de ${SAB.salas}`;
    this._set(R.children[1], t); const m = S.mana, D = m.D, e = R.children[2]; this._set(e, !m.on ? `${D.n}: cortada` : m.act ? D.n : D.cada ? `${D.n} en ${Math.max(1, Math.ceil(m.prox - W.time))}` : D.n); e.className = !m.on ? 'no' : m.act ? 'ya' : ''; const c = W.encandila(), q = this.$('ciega'); if (q._o !== c) { q._o = c; q.style.opacity = c; }
  },
  /** Qué ve cada bando de la carga: los que atacan, siempre; los que defienden, si está armada, tirada, o si alguien la vio. */
  _sabSeVe() { const W = this.war, S = W.sab; return S && S.estado !== 'nada' && S.estado !== 'rota' && S.portador !== W.me && (W.me.team === S.ataca || S.estado === 'puesta' || (S.estado === 'suelo' && !S.enCasa) || (S.estado === 'lleva' && W.time - S.vista < 4)); },

  _sabMarcas(g, proj, w, h) {
    const W = this.war, S = W.sab, cam = this.ctx.camera, me = W.me; if (!S) return;
    const borde = (p) => { p.x = clamp(p.x, 34, w - 34); p.y = clamp(p.y, 150, h - 150); return p; };
    const marca = (pos, alto, letra, col, k = 1, pulso = 0) => {
      const p = proj(pos, alto); if (!p) return; borde(p); const d = Math.hypot(pos.x - cam.position.x, pos.z - cam.position.z), cerca = Math.hypot(p.x - w / 2, p.y - h / 2) < 80, r = (12 + pulso * 4) * k;
      g.globalAlpha = cerca && !pulso ? 0.4 : 0.92; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y - r * 1.3); g.lineTo(p.x + r * 1.3, p.y); g.lineTo(p.x, p.y + r * 1.3); g.lineTo(p.x - r * 1.3, p.y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${16 * k}px "Saira Condensed",sans-serif`; g.fillText(letra, p.x, p.y + 1); g.font = '500 13px Saira,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(Math.round(d) + ' m', p.x, p.y + r * 1.3 + 10); g.shadowBlur = 0; g.globalAlpha = 1; return p;
    };
    const puesta = S.estado === 'puesta', H = S.hace;
    for (const s of S.sitios) if (!puesta) marca(s, 3, s.letra, me.team === S.ataca ? (W.libreDeRed() ? '#c8452f' : '#6f5a56') : '#a63328');
    let pb = null;
    if (this._sabSeVe()) pb = marca({ x: S.pos.x, y: S.pos.y, z: S.pos.z }, S.portador ? 2.7 : 1.5, puesta ? S.sitio.letra : '✦', puesta ? '#e0281a' : FACCIONES[S.ataca].color, 1, puesta ? S.brillo ?? 0 : 0);
    const barra = (x, y, r, k, col) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(k)); g.stroke(); g.lineCap = 'butt'; };
    if (H?.quien === me) { barra(w / 2, h / 2, 46, H.k, H.tipo === 'plantar' ? FACCIONES[S.ataca].claro : '#ffb39c'); g.fillStyle = '#fff'; g.font = '600 18px "Saira Condensed",sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(VERBO[H.tipo], w / 2, h / 2 + 72); g.shadowBlur = 0; }
    else if (H && pb) barra(pb.x, pb.y, 25, H.k, H.quien.team === S.ataca ? FACCIONES[S.ataca].claro : '#ffb39c');
  },
  _sabPrompt() { const A = this.war.accion; return !A || this.war.sab.hace?.quien === this.war.me ? '' : A.aviso ? A.texto : `<kbd>E</kbd>${A.mantener ? 'Mantené para ' : ''}${A.mantener ? A.texto[0].toLowerCase() + A.texto.slice(1) : A.texto}`; },

  _sabAviso({ tipo, quien, sitio, que, bando }) {
    if (!this._live() || this.screen === 'cine') return; const me = this.war.me, { ataca: A, defiende: D } = this.war.sab, efe = me.team === A, yo = quien === me, b = (t, s, c) => this.banner(t, s, c);
    if (tipo === 'agarra') yo ? b('Llevás la carga', `Hay que armarla en ${this.war.sab.sitios.map((s) => `${s.en} (${s.letra})`).join(' o en ')}${this.touch ? '' : '. B la suelta'}`, A) : efe && b(`${quien.name} lleva la carga`, 'Acompañala hasta el sitio', A);
    else if (tipo === 'cae') !yo && b('La carga quedó en el suelo', efe ? 'Hay que levantarla antes de que vuelva al hangar' : 'Mantené E al lado para devolverla', A);
    else if (tipo === 'vuelve') b('La carga volvió al hangar', quien ? `La devolvió ${yo ? 'tu mano' : quien.name}` : '', D);
    else if (tipo === 'nueva') b('Hay otra carga en el hangar', '', A);
    else if (tipo === 'planta') b(`Carga armada: ${sitio.name}`, efe ? `Defendela ${SAB.mecha} segundos` : `Quedan ${SAB.mecha} segundos para desarmarla`, A);
    else if (tipo === 'desarma') b('Carga desarmada', efe ? 'En unos segundos llega otra al hangar' : 'La fortaleza respira', D);
    else if (tipo === 'empieza' && !yo) { if (que === 'plantar' && !efe) b('Están armando la carga', '', A); else if (que === 'desarmar' && efe) b('Están desarmando la carga', '', D); }
    else if (tipo === 'camaras' && !(Math.abs(this.war.time - (this._camT ?? -99)) < 20) && ((this._camT = this.war.time), true)) this.note({ text: bando === me.team ? `Cámaras ${deSala(this.world.map.fort.B)}: enemigos marcados` : `Las cámaras ${deSala(this.world.map.fort.B)} te muestran` });
  },
  /** Avisos de la maña de la casa: la primera vez se explica, después alcanza con el nombre. */
  _manaAviso({ que, de: T, D }) {
    if (!this._live() || this.screen === 'cine') return; const mia = this.war.me.team === T, sb = this.world.map.fort.B;
    if (que === 'hay') this.banner(D.n, `${D.d} ${mia ? `Dura mientras tengan ${sb}.` : `Se corta si toman ${sb}.`}`, T);
    else if (que === 'corta') this.banner(`${D.n}: cortada`, mia ? `Hay que recuperar ${sb}` : `Mientras tengan ${sb}, no vuelve`, mia ? this.war.sab.ataca : T);
    else if (que === 'vuelve') this.banner(`Vuelve: ${D.n}`, mia ? '' : `Perdieron ${sb}`, T);
    else if (que === 'aviso') this.note({ text: AVISO[T] ?? D.n }); else if (que === 'empieza') this.note({ text: D.n });
  },
  _sabPista(f, owner) {
    const n = this.war.flags.filter((q) => q.owner === this.war.sab.ataca).length, u = f.uso[0].toUpperCase() + f.uso.slice(1);
    return owner === this.war.sab.ataca ? (n >= SAB.salas ? `Detonador libre. ${u}.` : `Falta otra sala para liberar el detonador. ${u}.`) : n < SAB.salas ? 'La red vuelve a interferir el detonador' : u + '.';
  },
  _sabFinal(o) {
    const A = this.war.sab.ataca, efe = o.winner === A;
    return { titulo: efe ? `Cayó la ${this.world.map.fort.n}` : `La ${this.world.map.fort.n} sigue en pie`, texto: `${{ bomba: `La carga explotó en ${o.sitio?.en}`, tiempo: `${al(A)[0].toUpperCase() + al(A).slice(1)} se le terminó el tiempo`, refuerzos: `${El(A)} se quedó sin refuerzos` }[o.motivo]} a los ${mmss(o.time)}.` };
  },

  /** Plano de la fortaleza para el minimapa: piso bajo oscuro, piso alto claro, rampas en degradé y los muros con sus puertas. */
  _planoImg() {
    const N = this.world.nav, H = this.world.map.half, n = 720, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), P = (v) => ((v + H) / (2 * H)) * n, u = n / (2 * H);
    g.fillStyle = '#15191b'; g.fillRect(0, 0, n, n); g.fillStyle = '#22292c'; g.fillRect(P(-62), P(-38), 120 * u, 76 * u);
    for (let j = 0; j < N.n; j++) for (let i = 0; i < N.n; i++) {
      const k = j * N.n + i, y = N.fy[k] - 45; if (y < -1 || y > 8) continue; const t = clamp01(y / 4.5), m = N.walk[k] ? 0.72 : 1;
      g.fillStyle = `rgb(${(62 + t * 74) * m},${(74 + t * 70) * m},${(80 + t * 62) * m})`; g.fillRect(P(i - H), P(j - H), u + 0.6, u + 0.6);
    }
    g.lineWidth = 3.4; g.lineCap = 'square'; g.strokeStyle = '#ece8dd';
    for (const [ax, az, bx, bz] of [...MUROS, [-58, -22, -58, -14], [-58, 14, -58, 22]]) { g.beginPath(); g.moveTo(P(ax), P(az)); g.lineTo(P(bx), P(bz)); g.stroke(); }
    g.lineCap = 'butt';
    for (const p of PUERTAS) { const a = p.w / 2, X = p.eje === 'x'; g.strokeStyle = '#4a585c'; g.lineWidth = 5; g.beginPath(); g.moveTo(P(X ? p.x : p.x - a), P(X ? p.z - a : p.z)); g.lineTo(P(X ? p.x : p.x + a), P(X ? p.z + a : p.z)); g.stroke(); if (p.hoja) { g.strokeStyle = '#d0453a'; g.lineWidth = 1.6; g.stroke(); } }
    g.strokeStyle = '#c8452f'; g.lineWidth = 2.4; for (const [x, z, r] of [[34, 0, 3.6], [14, 27, 2.6]]) { g.beginPath(); g.arc(P(x), P(z), r * u, 0, 7); g.stroke(); }
    return c;
  },
  _sabMapa(g, X, Y, u, n, big) {
    const W = this.war, S = W.sab; if (!S) return;
    const rombo = (x, y, r, col, t) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${r}px "Saira Condensed",sans-serif`; g.fillText(t, x, y + 1); };
    for (const s of S.sitios) { const x = clamp(X(s.x), 18 * u, n - 18 * u), y = clamp(Y(s.z), 18 * u, n - 18 * u); rombo(x, y, 17 * u, S.sitio === s ? '#ff3a24' : '#a63328', s.letra); if (big) { g.font = `500 ${17 * u}px Saira,sans-serif`; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(s.name, x, y - 27 * u); g.fillText(s.name, x, y - 27 * u); } }
    if (this._sabSeVe() || S.portador === W.me) { const k = S.estado === 'puesta' ? 1 + 0.4 * (S.brillo ?? 0) : 1; rombo(clamp(X(S.pos.x), 14 * u, n - 14 * u), clamp(Y(S.pos.z), 14 * u, n - 14 * u), 10 * u * k, '#5fc23a', '✦'); }
  },
};
