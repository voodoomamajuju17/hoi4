/**
 * El sonido de la batalla, oído desde donde mira la cámara. Las muestras se fabrican solas al construir (ver
 * son/recetas.js); acá se decide qué suena, cuánto y desde dónde.
 *
 *   const sonido = new Sonido();            // empieza a fabricar las muestras, sin pedir permiso
 *   boton.onclick = () => sonido.arranca(); // el navegador sólo deja sonar desde un clic
 *   for (const e of P.eventos) sonido.evento(e, camara);
 *   sonido.actualiza(dt, P, camara, seleccion);   // cada cuadro: motores, viento y batalla de fondo
 *   sonido.ui('mover');                     // contesta la tropa elegida, con el tono de su bando y tipo
 *
 * Con muchas armas a la vez cada familia tiene su cupo: suena lo más cercano, y lo que sobra alimenta un fondo de
 * batalla. Así 400 armas crecen en densidad y no en volumen.
 */
import { TIPOS, PROYECTIL, UNI } from '../nucleo/datos.js';
import { limiterCurve } from '../../../shooter/src/audio/dsp.js';
import { hornea } from './son/recetas.js';
export { FRASES, frase } from './son/frases.js';

/** cupo: voces a la vez · cada: segundos entre dos arranques · db: nivel · junta: a partir de cuántas en medio segundo empieza a agacharse */
const FAMILIAS = {
  fusil: { cupo: 9, cada: 0.026, db: -12, junta: 5 }, ametralla: { cupo: 7, cada: 0.034, db: -11.5, junta: 4 }, canon: { cupo: 6, cada: 0.045, db: -4, junta: 3 },
  cohete: { cupo: 5, cada: 0.06, db: -9, junta: 3 }, reviento: { cupo: 5, cada: 0.05, db: -6.5, junta: 3 }, chapazo: { cupo: 5, cada: 0.05, db: -9, junta: 3 }, terrazo: { cupo: 4, cada: 0.06, db: -10, junta: 3 },
  ping: { cupo: 4, cada: 0.08, db: -21, junta: 3 }, pica: { cupo: 3, cada: 0.1, db: -23, junta: 3 }, explota: { cupo: 5, cada: 0.07, db: 0, junta: 2 }, cae: { cupo: 3, cada: 0.12, db: -19, junta: 2 },
};
const CAPAS = { r_viento: -28, r_batalla: -5, r_tanque: -18, r_explorador: -20, r_tropa: -27 };      // rondas y su nivel a pleno
const AVISOS = { atacan: 9, perdida: 2.5, llega: 4, nohaypaso: 1 };                                     // cada cuántos segundos se repite uno
const ALIAS = { seleccionar: 'elige', seleccion: 'elige', clic: 'boton', click: 'boton', nohaypaso: 'error', ataque: 'atacar', alerta: 'atacan', gana: 'victoria', pierde: 'derrota', avanzar: 'atacar', parar: 'orden', guardia: 'orden', dispersar: 'orden' };
const UI_DB = { boton: -20, grupo: -15, error: -15, orden: -15, llega: -17, galon: -13, atacan: -8, perdida: -9, victoria: -6, derrota: -6, radio: -11 };
const dB = (v) => 10 ** (v / 20), lim = (v, a, b) => Math.min(b, Math.max(a, v)), az = (a, b) => a + (b - a) * Math.random();

export class Sonido {
  constructor({ ctx = null, bando = 0, hornear = true } = {}) {
    this.ctx = ctx; this.bando = bando; this.P = null; this.seleccion = null; this.M = {}; this._v = 0.8; this._oido = { x: 0, z: 0, dist: 95, rx: 1, rz: 0 };
    this._sobra = 0; this._tic = 0; this._avisos = {}; this._armado = false; this._ultUi = -1; this._ultQ = ''; this._ultBala = new Map();
    this.listo = hornear && globalThis.OfflineAudioContext ? hornea(44100, (id, l) => { this.M[id] = l; if (id.startsWith('r_')) this._ronda(id); }).catch((e) => console.warn('Sin sonido:', e)) : Promise.resolve();
  }

  /** Desde un clic o una tecla. Se puede llamar más de una vez. */
  arranca() {
    if (!this.ctx) { const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return false; try { this.ctx = new A({ latencyHint: 'interactive' }); } catch (e) { console.warn('Sin sonido:', e); return false; } globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); }); }
    if (!this._armado) this._arma(); if (this.ctx.state === 'suspended' && this.ctx.resume && !this.ctx.startRendering) this.ctx.resume();
    return true;
  }
  _arma() {
    const c = this.ctx, g = (v, a) => { const n = c.createGain(); n.gain.value = v; n.connect(a); return n; }, comp = (umbral, codo, razon, ataque, suelta, a) => { const n = c.createDynamicsCompressor(); n.threshold.value = umbral; n.knee.value = codo; n.ratio.value = razon; n.attack.value = ataque; n.release.value = suelta; n.connect(a); return n; };
    // salida: volumen de la persona <- recorte suave <- tope <- (mundo comprimido + interfaz)
    this.sale = g(this._v ** 2, c.destination); const corta = c.createWaveShaper(); corta.curve = limiterCurve(); corta.connect(this.sale);
    const tope = comp(-4, 3, 20, 0.002, 0.09, g(0.86, corta)); this.interfaz = g(1.9, tope); this.agacha = g(1, tope); const baja = c.createBiquadFilter(); baja.type = 'lowshelf'; baja.frequency.value = 170; baja.gain.value = -7; baja.connect(comp(-20, 14, 3.2, 0.009, 0.2, this.agacha));   // los graves no aprietan el compresor ni tapan al resto
    this.mundo = g(1.7, baja);
    this.voces = {};
    for (const f in FAMILIAS) this.voces[f] = Object.assign(Array.from({ length: FAMILIAS[f].cupo }, () => { const pan = c.createStereoPanner(); pan.connect(this.mundo); const nivel = g(0, pan), fil = c.createBiquadFilter(); fil.type = 'lowpass'; fil.Q.value = 0.4; fil.connect(nivel); return { pan, nivel, fil, fin: 0, vale: 0, src: null }; }), { prox: 0, densa: 0, ult: 0, i: 0 });
    this.capas = {}; for (const q in CAPAS) { const pan = c.createStereoPanner(); pan.connect(this.mundo); this.capas[q] = { pan, g: g(0, pan), src: null }; }
    this._armado = true; for (const q in CAPAS) this._ronda(q);
  }
  _ronda(q) { const k = this._armado && this.capas[q], b = this.M[q]?.[0]; if (!k || k.src || !b) return; k.src = this.ctx.createBufferSource(); k.src.buffer = b; k.src.loop = true; k.src.connect(k.g); k.src.start(0, Math.random() * b.duration * 0.9); }

  volumen(v) { this._v = lim(v, 0, 1); if (this._armado) this.sale.gain.setTargetAtTime(this._v ** 2, this.ctx.currentTime, 0.03); }
  /** En pausa se calla el campo; la interfaz sigue. */
  pausa(si) { if (this._armado) this.agacha.gain.setTargetAtTime(si ? 0 : 1, this.ctx.currentTime, 0.08); this._pausa = si; }

  /* ---------- de dónde viene ---------- */
  /** El oído está en el foco. Cuanto más alta la cámara, más campo abarca y más lejos queda todo. */
  _escucha(cam) { const o = this._oido; if (!cam) return; o.x = cam.foco.x; o.z = cam.foco.z; o.dist = cam.dist; const g = cam.giro ?? Math.PI; o.rx = -Math.cos(g); o.rz = Math.sin(g); }
  _cerca(x, z) { const o = this._oido, d2 = (x - o.x) ** 2 + (z - o.z) ** 2, r = 20 + o.dist * 0.34; return lim(1.18 - (o.dist - 35) * 0.0046, 0.55, 1.2) / (1 + d2 / (r * r)); }
  _lado(x, z) { const o = this._oido; return lim(((x - o.x) * o.rx + (z - o.z) * o.rz) / (o.dist * 0.56), -1, 1) * 0.8; }

  /** Larga una muestra si hay lugar en su familia; si no, la suma al fondo. */
  _suena(f, id, x, z, { en = 0, db = 0, tono = 1 } = {}) {
    const l = this.M[id]; if (!l || !this._armado) return false;
    const F = FAMILIAS[f], V = this.voces[f], t = this.ctx.currentTime, cerca = this._cerca(x, z);
    V.densa = V.densa * Math.exp((V.ult - t) * 2) + 1; V.ult = t;
    if (cerca < 0.035) return false;
    // lo que cae junto se reparte: nunca dos arranques pegados, que suenan a uno solo y más fuerte
    let cu = t + en + 0.004; if (cu < V.prox) cu = V.prox; if (cu - t - en > 0.14) { this._sobra += cerca; return false; }
    const vale = cerca * dB(F.db + db) * Math.max(0.66, (1 + V.densa / F.junta) ** -0.2); let v = null, menos = null;
    for (const w of V) { if (w.fin <= t) { v = w; break; } if (!menos || w.vale < menos.vale) menos = w; }
    if (!v) { if (menos.vale > vale * 0.72) { this._sobra += cerca; return false; } v = menos; }
    const g = v.nivel.gain;
    if (v.fin > t) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.004); cu = Math.max(cu, t + 0.02); try { v.src.stop(cu); } catch { /* ya había terminado */ } }
    V.prox = cu + F.cada * az(0.7, 1.4);
    const s = this.ctx.createBufferSource(), o = this._oido; V.i = (V.i + 1 + (Math.random() * (l.length - 1) | 0)) % l.length; s.buffer = l[V.i]; const r = (s.playbackRate.value = tono * az(0.94, 1.06)); s.connect(v.fil); s.start(cu);
    const d = Math.hypot(x - o.x, z - o.z); v.fil.frequency.setValueAtTime(lim(17000 / (1 + d / 75 + o.dist / 170), 900, 16000), cu); v.pan.pan.setValueAtTime(this._lado(x, z), cu); g.setValueAtTime(vale, cu);
    v.src = s; v.vale = vale; v.fin = cu + l[V.i].duration / r; this._sobra += cerca * 0.12; return true;
  }

  /* ---------- eventos del núcleo ---------- */
  evento(e, camara) {
    if (!this._armado) return; this._escucha(camara); const P = this.P;
    if (e.q === 'tiro') {
      const tipo = P ? TIPOS[P.tipo[e.de]] : this._adivina(e), fac = P?.bandos?.[P.bando[e.de]]?.fac === 'ASC' ? 'ASC' : 'EFE', T = e.vuela > 0 ? e.vuela : Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / (PROYECTIL[e.arma]?.v ?? 200);
      const chapa = P && e.a >= 0 ? UNI[TIPOS[P.tipo[e.a]]]?.bl !== 'inf' : e.arma !== 'bala';
      if (e.arma === 'bala' || e.arma === 'antiaereo') { const f = tipo === 'exp' ? 'ametralla' : 'fusil'; this._suena(f, `${f}_${fac}`, e.x0, e.z0); if (Math.random() < 0.4) this._suena(chapa ? 'ping' : 'pica', chapa ? 'ping' : 'pica', e.x1, e.z1, { en: T }); }
      else if (e.arma === 'cohete') { this._suena('cohete', 'cohete', e.x0, e.z0); this._suena('reviento', 'reviento', e.x1, e.z1, { en: T }); }
      else { this._suena('canon', `canon_${fac}`, e.x0, e.z0, { tono: e.arma === 'explosivo' ? 0.82 : 1 }); this._suena(chapa ? 'chapazo' : 'terrazo', chapa ? 'chapazo' : 'terrazo', e.x1, e.z1, { en: T }); }
    } else if (e.q === 'muere') {
      const t = TIPOS[e.tipo] ?? e.tipo, fac = P?.bandos?.[e.bando]?.fac === 'ASC' ? 'ASC' : 'EFE';
      if (UNI[t]?.bl === 'inf') this._suena('cae', `cae_${fac}`, e.x, e.z); else this._suena('explota', 'explota', e.x, e.z, { db: t === 'exp' ? -3 : 0, tono: t === 'exp' ? 1.16 : 1 });
    } else if (e.q === 'aviso') { if (e.bando === this.bando) this.aviso(e.clase); }
    else if (e.q === 'galon') { if (P?.bando?.[e.id] === this.bando) this.aviso('galon', 3); }
  }
  /** Sin la partida a mano: quien tira balas dos veces en medio segundo es un explorador. */
  _adivina(e) { const t = this.ctx.currentTime, a = this._ultBala.get(e.de) ?? -9; this._ultBala.set(e.de, t); return e.arma === 'bala' && t - a < 0.5 ? 'exp' : 'fus'; }
  /** Aviso con espera propia, para que una emboscada no sea una sirena. */
  aviso(clase, cada = AVISOS[clase] ?? 2) { if (!this._armado) return; const t = this.ctx.currentTime; if (t - (this._avisos[clase] ?? -99) < cada) return; this._avisos[clase] = t; if ((clase === 'atacan' || clase === 'perdida') && t - (this._ultAviso ?? -9) < 1.5) return; this.ui(clase); }

  /* ---------- interfaz y radio ---------- */
  /**
   * elige, mover, atacar, avanzar, parar, guardia, dispersar, boton, grupo, error, llega, galon, atacan, perdida, victoria, derrota.
   * Las órdenes suenan con la voz de radio de lo elegido; `de` = { fac, tipo } la fija a mano.
   */
  ui(nombre, de = null) {
    if (!this._armado) return; const t = this.ctx.currentTime, q = ALIAS[nombre] ?? nombre; if (q === this._ultQ && t - this._ultUi < 0.05) return; this._ultQ = q; this._ultUi = t;
    if (nombre === 'alerta' && t - (this._ultAviso ?? -9) < 1.5) return; if (AVISOS[q]) { this._avisos[q] = t; if (q === 'atacan' || q === 'perdida') this._ultAviso = t; }   // el tablero y el núcleo avisan lo mismo: suena una vez
    const radio = q === 'elige' || q === 'mover' || q === 'atacar'; let id = q;
    if (radio) { const w = de ?? this._elegida(); id = `radio_${w.fac === 'ASC' ? 'ASC' : 'EFE'}_${q}_${{ fus: 'fus', at: 'at', exp: 'exp', tan: 'tan', art: 'tan', nav: 'exp' }[w.tipo] ?? 'fus'}`; }
    const b = (this.M[id] ?? this.M.boton)?.[0]; if (!b) return;
    // la radio es una sola: la respuesta nueva corta la anterior
    if (radio && this._radio) { const r = this._radio; r.g.gain.setTargetAtTime(0, t, 0.006); r.s.stop(t + 0.04); this._radio = null; }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; if (!radio && q !== 'victoria' && q !== 'derrota') s.playbackRate.value = az(0.985, 1.015); g.gain.value = dB(radio ? UI_DB.radio : UI_DB[q] ?? -15); s.connect(g); g.connect(this.interfaz); s.start(t); s.onended = () => g.disconnect(); if (radio) this._radio = { s, g };
    if (q === 'atacan' || q === 'perdida' || q === 'victoria' || q === 'derrota') { const a = this.agacha.gain; if (!this._pausa) { a.cancelScheduledValues(t); a.setTargetAtTime(0.55, t, 0.03); a.setTargetAtTime(1, t + b.duration * 0.8, 0.25); } }
  }
  /** El tipo que más hay en lo elegido. */
  _elegida() {
    const P = this.P, ids = this.seleccion?.ids; if (!P || !ids) return { fac: 'EFE', tipo: 'fus' };
    const n = [0, 0, 0, 0, 0, 0]; let m = 0; for (const i of ids) if (++n[P.tipo[i]] > n[m]) m = P.tipo[i];
    return { fac: P.bandos?.[this.bando]?.fac ?? 'EFE', tipo: TIPOS[m] };
  }

  /* ---------- lo continuo ---------- */
  actualiza(dt, P, camara, seleccion) {
    if (P) this.P = P; if (seleccion) this.seleccion = seleccion; if (!this._armado) return; this._escucha(camara);
    this._sobra *= Math.exp(-dt * 1.6); if ((this._tic -= dt) > 0) return; this._tic = 0.09;
    const t = this.ctx.currentTime, o = this._oido, alto = lim((o.dist - 35) / 125, 0, 1), pon = (q, v, pan = 0, tono = 1) => { const c = this.capas[q]; c.g.gain.setTargetAtTime(v * dB(CAPAS[q]), t, 0.18); c.pan.pan.setTargetAtTime(pan, t, 0.2); c.src?.playbackRate.setTargetAtTime(tono, t, 0.25); };
    const fondo = lim(Math.log2(1 + this._sobra * 0.22) / 5.2, 0, 1); pon('r_batalla', fondo);
    pon('r_viento', (0.55 + 0.45 * alto) * (0.8 + 0.2 * Math.sin(t * 0.23) + 0.12 * Math.sin(t * 0.61)) * (1 - fondo * 0.6));
    // motores: suma de energía de lo que se oye, así diez tanques no son diez veces uno
    const S = this._suma ??= new Float64Array(12); S.fill(0); const p = this.P; if (!p?.vivo) return;
    for (let i = 0, n = p.tope ?? p.vivo.length; i < n; i++) {
      if (!p.vivo[i]) continue; const k = p.tipo[i], c = k === 3 || k === 4 ? 0 : k === 2 || k === 5 ? 4 : 8, v = lim(p.vel[i] / (UNI[TIPOS[k]]?.v ?? 6), 0, 1); if (c === 8 && v < 0.1) continue;
      const g = this._cerca(p.x[i], p.z[i]) * (c === 8 ? v : 0.16 + 0.84 * v), e = g * g; if (e < 0.001) continue; S[c] += e; S[c + 1] += e * this._lado(p.x[i], p.z[i]); S[c + 2] += e * v;
    }
    const capa = (q, c, r) => { const e = S[c], n = Math.sqrt(e); pon(q, n / (1 + n * 0.32), e > 0 ? S[c + 1] / e : 0, e > 0 ? r + 0.3 * (S[c + 2] / e) : r); };
    capa('r_tanque', 0, 0.8); capa('r_explorador', 4, 0.78); capa('r_tropa', 8, 0.85);
  }
}
