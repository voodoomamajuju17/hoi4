/**
 * AUDIO / CASAS — cómo suena cada fortaleza: su alarma, su núcleo, lo que se oye de fondo en los pasillos y su maña.
 * Todo sintetizado, con cinco instrumentos: nota sostenida, golpe de parche, campana, cuerda y soplido.
 */
import { ad, biquad, gain, osc, series, shaper, saturationCurve, struckResonator, sweep } from './dsp.js';

class Banda {
  constructor(actx, bank, rng, o, trim) { this.c = actx; this.b = bank; this.r = rng; this.t = o.when; this.out = gain(actx, trim * (o.level ?? 1)); this.fin = o.when + 0.3; }
  _fin(t) { if (t > this.fin) this.fin = t; }
  /** Nota sostenida con filtro que se abre. `a`: a qué frecuencia llega. */
  nota(tipo, f, t, dur, n, { a = f, corte = 1800, q = 0.8, at = 0.06, vib = 0, vf = 5.5, des = 0, forma = 'lowpass' } = {}) {
    const c = this.c, t0 = this.t + t, w = osc(c, tipo, f, des), l = biquad(c, forma, corte, q), g = gain(c, 0); series(w, l, g).connect(this.out);
    if (a !== f) { w.frequency.setValueAtTime(f, t0); w.frequency.linearRampToValueAtTime(a, t0 + dur * 0.8); }
    if (vib) { const v = osc(c, 'sine', vf), vg = gain(c, vib); v.connect(vg); vg.connect(w.frequency); v.start(t0); v.stop(t0 + dur + 0.2); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(n, t0 + at); g.gain.setValueAtTime(n, t0 + Math.max(at, dur * 0.72)); g.gain.linearRampToValueAtTime(0.0001, t0 + dur); w.start(t0); w.stop(t0 + dur + 0.05); this._fin(t0 + dur + 0.05); return this;
  }
  parche(f0, f1, t, dur, n, chasquido = 0.3) { const c = this.c, t0 = this.t + t, w = osc(c, 'sine', f0), g = gain(c, 0); w.connect(g); g.connect(this.out); sweep(w.frequency, t0, f0, f1, dur * 0.5); ad(g.gain, t0, n, 0.003, dur); w.start(t0); w.stop(t0 + dur * 2.4); if (chasquido) this.soplo(f0 * 11, t, 0.05, n * chasquido, { q: 0.9, at: 0.002 }); this._fin(t0 + dur * 2); return this; }
  campana(f, t, dec, n, P = [[0.5, 0.5, 1.3], [1, 1, 1], [1.19, 0.6, 0.8], [1.5, 0.3, 0.6], [2, 0.5, 0.45], [2.74, 0.28, 0.25], [4.07, 0.16, 0.12]]) { const c = this.c, t0 = this.t + t; for (const [k, a, d] of P) { const w = osc(c, 'sine', f * k), g = gain(c, 0); w.connect(g); g.connect(this.out); g.gain.setValueAtTime(n * a, t0); g.gain.exponentialRampToValueAtTime(0.0002, t0 + dec * d); w.start(t0); w.stop(t0 + dec * d + 0.02); } this._fin(t0 + dec * 1.3); return this; }
  cuerda(f, t, n, dec = 0.9, brillo = 5) { const c = this.c, t0 = this.t + t; for (const [tipo, k, a] of [['sawtooth', 1, 0.5], ['triangle', 1.003, 0.8]]) { const w = osc(c, tipo, f * k), l = biquad(c, 'lowpass', f * brillo, 1.2), g = gain(c, 0); series(w, l, g).connect(this.out); sweep(l.frequency, t0, f * brillo, f * 1.3, dec * 0.5); ad(g.gain, t0, n * a, 0.003, dec * 0.6); w.start(t0); w.stop(t0 + dec * 2); } this._fin(t0 + dec * 1.6); return this; }
  soplo(f, t, dur, n, { q = 1.2, at = 0.05, a = f, color = 'white', tipo = 'bandpass' } = {}) { const c = this.c, t0 = this.t + t, s = this.b.source(color, this.r, this.r.range(0.92, 1.08), true), l = biquad(c, tipo, f, q), g = gain(c, 0); series(s, l, g).connect(this.out); if (a !== f) sweep(l.frequency, t0, f, a, dur); ad(g.gain, t0, n, at, dur * 0.6); s.start(t0, s._offset); s.stop(t0 + dur * 1.8 + at + 0.05); this._fin(t0 + dur * 1.5 + at); return this; }
  flauta(f, t, dur, n) { this.nota('triangle', f, t, dur, n, { corte: f * 3, at: 0.05, vib: f * 0.012, vf: 4.8 }); return this.soplo(f, t, dur * 0.7, n * 1.5, { q: 7, at: 0.03 }); }
  chapa(t, n, L) { struckResonator(this.c, this.b, this.r, this.t + t, L.map(([f, q, g, d]) => ({ f, q, g: g * n, decay: d })), 0.004).connect(this.out); this._fin(this.t + t + 0.6); return this; }
  bronce(f, t, dur, n) { for (const d of [-7, 6]) this.nota('sawtooth', f, t, dur, n * 0.5, { corte: Math.min(2600, f * 5), q: 1.4, at: 0.07, vib: f * 0.006, des: d }); return this; }
}
const PENTA = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5];

/** La alarma que salta con la carga armada. Suena entera cada 4,6 s. */
const ALARMA = {
  EFE: (B) => { for (const [f, t, d] of [[98, 0, 1.1], [123, 1, 1], [147, 1.9, 1.5]]) B.bronce(f, t, d, 0.6).nota('sawtooth', f / 2, t, d, 0.4, { corte: 320, vib: 2.4, vf: 23 }); B.soplo(240, 0, 3, 0.35, { color: 'brown', tipo: 'lowpass', at: 0.6 }); },
  NAS: (B) => { B.bronce(174, 0, 1.3, 0.5).bronce(174, 1.5, 0.5, 0.45).bronce(233, 2, 1.4, 0.55); [0, 0.5, 1, 1.5, 2, 2.25, 2.5, 3].forEach((t) => B.parche(92, 58, t, 0.22, 0.7, 0.15)); },
  FCU: (B) => { for (let i = 0; i < 38; i++) B.campana(1480, i * 0.052, 0.3, 0.12, [[1, 1, 1], [2.76, 0.5, 0.5], [5.4, 0.25, 0.25]]); B.campana(784, 2.35, 1, 0.34, [[1, 1, 1], [2, 0.25, 0.4]]).campana(622, 2.85, 1.3, 0.34, [[1, 1, 1], [2, 0.25, 0.4]]); },
  HSN: (B) => { for (let i = 0; i < 4; i++) B.nota('sawtooth', 330, i * 0.62, 0.56, 0.42, { a: 920, corte: 1500, at: 0.03 }); B.bronce(82, 2.5, 1.2, 0.8).bronce(110, 2.5, 1.2, 0.4); },
  APF: (B) => { const P = 'S.t.SS.t.S.tSS.t.SStS.ttS'; [...P].forEach((c, i) => { const t = i * 0.135; if (c === 'S') B.parche(128, 62, t, 0.24, 0.85, 0.2); else if (c === 't') B.parche(330, 250, t, 0.09, 0.45, 0.6); }); for (const t of [0.9, 2.5]) B.nota('sawtooth', 300, t, 0.5, 0.2, { a: 430, corte: 1100, q: 4, forma: 'bandpass', vib: 9, vf: 7 }); },
  NRE: (B) => { for (const [f, t, d] of [[196, 0, 0.28], [196, 0.34, 0.16], [196, 0.52, 0.16], [262, 0.72, 0.55], [196, 1.34, 0.28], [262, 1.66, 0.28], [330, 1.98, 1.35]]) B.bronce(f, t, d, 0.5).bronce(f * 0.75, t, d, 0.22); for (const t of [0, 0.72, 1.34, 1.98, 2.3, 2.62]) B.parche(110, 52, t, 0.3, 0.6, 0.3); },
  ZAL: (B) => { for (const [f, n] of [[466, 0.3], [587, 0.26], [698, 0.22]]) B.nota('triangle', f * 0.94, 0, 2.3, n, { a: f, corte: 3200, at: 0.14, vib: 3 }); B.soplo(2900, 0, 1.9, 0.3, { q: 0.7, at: 0.12 }); for (let i = 0; i < 7; i++) B.campana(988, 2.2 + i * 0.17, 0.6, 0.22, [[1, 1, 1], [2.4, 0.5, 0.6], [4.5, 0.3, 0.3]]); },
  SHD: (B) => { B.campana(74, 0, 3.4, 0.8, [[1, 1, 1], [1.41, 0.8, 0.9], [2.13, 0.7, 0.8], [2.9, 0.6, 0.6], [3.77, 0.5, 0.5], [5.2, 0.4, 0.35], [7.1, 0.3, 0.25]]).soplo(1500, 0.05, 1.6, 0.35, { a: 3400, q: 0.5, at: 0.5 }); for (const t of [1.5, 1.8, 2.1, 2.7]) B.chapa(t, 7, [[1650, 30, 0.8, 0.09], [2480, 26, 0.4, 0.06]]); },
  ZJP: (B) => { B.campana(98, 0, 3.6, 0.75).soplo(300, 0, 0.12, 0.5, { at: 0.002 }); for (let i = 0; i < 12; i++) B.nota('square', i % 2 ? 740 : 988, 0.7 + i * 0.22, 0.12, 0.09, { corte: 2600, at: 0.005 }); for (const [t, n] of [[2.2, 0.5], [2.5, 0.5], [2.75, 0.55], [2.95, 0.6], [3.1, 0.7], [3.22, 0.9]]) B.parche(84, 44, t, 0.34, n, 0.12); },
};
/** Lo que se oye de vez en cuando por los pasillos. */
const FONDO = {
  ASC: (B) => { const n = 8 + (B.r.u32() % 14); for (let i = 0; i < n; i++) B.chapa(i * 0.09 + B.r.range(0, 0.02), 4, [[2300, 26, 0.5, 0.02], [3900, 22, 0.3, 0.014]]); B.nota('sawtooth', 210, n * 0.09, 0.5, 0.05, { a: 330, corte: 900 }); },
  EFE: (B) => { B.nota('sawtooth', 58, 0, 2.2, 0.5, { a: 41, corte: 260, vib: 5, vf: 19, at: 0.5 }).soplo(420, 0, 1.6, 0.35, { color: 'pink', a: 180, at: 0.5 }); for (let i = 0; i < 5; i++) B.chapa(1.5 + i * B.r.range(0.09, 0.2), 2, [[310, 9, 0.6, 0.06], [720, 10, 0.4, 0.04]]); },
  NAS: (B) => { let t = 0; for (let i = 0; i < 5; i++) { const d = B.r.range(0.35, 0.9); B.flauta(440 * B.r.pick([1, 1.189, 1.335, 1.498, 1.782]), t, d, 0.16); t += d * 0.95; } },
  FCU: (B) => { B.campana(1047, 0, 0.9, 0.14, [[1, 1, 1], [2, 0.2, 0.4]]).campana(1319, 0.28, 0.9, 0.14, [[1, 1, 1], [2, 0.2, 0.4]]); for (const [k, i] of [[1, 0], [1.25, 1], [1.5, 2], [1.875, 3], [1.5, 4], [1.25, 5]]) B.nota('sine', 262 * k, 0.9 + i * 0.23, 0.34, 0.07, { corte: 900, at: 0.02 }); },
  HSN: (B) => { if (B.r.u32() % 2) B.campana(1180, 0, 2.2, 0.13, [[1, 1, 1], [1.004, 0.6, 1]]); else B.nota('sine', 190, 0, 1.7, 0.3, { a: 105, vib: 6, vf: 3, at: 0.4 }).nota('sine', 120, 1.6, 1.9, 0.3, { a: 215, vib: 5, vf: 3.4, at: 0.5 }); B.nota('sawtooth', 96, 0.6, 1.2, 0.07, { a: 74, corte: 700, q: 9, forma: 'bandpass' }); },
  APF: (B) => { let t = 0; const n = 7 + (B.r.u32() % 5); for (let i = 0; i < n; i++) { const f = 294 * B.r.pick(PENTA); B.campana(f, t, 0.8, 0.17, [[1, 1, 1], [2.01, 0.3, 0.5], [5.4, 0.12, 0.12]]); if (i % 3 === 0) B.campana(147, t, 0.9, 0.18, [[1, 1, 1], [2, 0.3, 0.5]]); t += B.r.pick([0.17, 0.17, 0.34]); } },
  NRE: (B) => { if (B.r.u32() % 2) { let t = 0; for (const k of [1, 1.333, 1.5, 2, 1.5, 1.78, 1.333]) { B.cuerda(196 * k, t, 0.2, 1, 6); t += 0.26; } } else for (const k of [1, 1.5, 2]) B.nota('sawtooth', 98 * k, 0, 3, 0.11 / k, { corte: 640, q: 5, forma: 'bandpass', vib: 1.4, at: 0.7 }); },
  ZAL: (B) => { for (let i = 0; i < 6; i++) B.soplo(1500, i * 0.34, 0.16, 0.2, { q: 0.7, at: 0.02 }).chapa(i * 0.34 + 0.17, 3, [[420, 14, 0.6, 0.07], [1230, 18, 0.35, 0.05]]); },
  SHD: (B) => { if (B.r.u32() % 2) for (let i = 0; i < 5; i++) { const t = i * B.r.range(0.35, 0.5); B.nota('sine', B.r.range(900, 1500), t, 0.07, 0.2, { a: 2300, at: 0.004 }); } else { let t = 0; for (let i = 0; i < 5; i++) { B.cuerda(131 * B.r.pick(PENTA), t, 0.24, 1.5, 7); t += B.r.pick([0.22, 0.45, 0.8]); } } },
  ZJP: (B) => { if (B.r.u32() % 3 === 0) B.campana(2350, 0, 1.6, 0.09, [[1, 1, 1], [2.7, 0.4, 0.4]]); else { let t = 0; for (let i = 0; i < 6; i++) { B.cuerda(294 * B.r.pick([1, 1.067, 1.333, 1.5, 1.6, 2]), t, 0.2, 0.9, 9); t += B.r.pick([0.14, 0.14, 0.42, 0.6]); } } },
};
/** El corazón del foso, de cerca. `cada`: cuántos segundos entre uno y otro. */
const NUCLEO = {
  ASC: [2.6, (B) => { for (const f of [55, 110.6, 164]) B.nota('sawtooth', f, 0, 3, 0.14, { corte: 420, at: 0.5 }); }],
  EFE: [1.15, (B) => B.parche(74, 40, 0, 0.17, 0.95, 0).parche(62, 36, 0.24, 0.2, 0.7, 0)],
  NAS: [3.4, (B) => { for (const f of [220, 330.6, 441.5, 660]) B.nota('sine', f, 0, 3.8, 0.07, { at: 1.2 }); }],
  FCU: [1.9, (B) => { for (let i = 0; i < 5; i++) B.nota('square', B.r.pick([880, 1175, 1568]), i * 0.11, 0.05, 0.05, { corte: 2400, at: 0.004 }); }],
  HSN: [1.5, (B) => { B.soplo(420, 0, 1.4, 0.3, { color: 'brown', tipo: 'lowpass', at: 0.4 }); for (let i = 0; i < 4; i++) B.nota('sine', B.r.range(260, 520), B.r.range(0, 1.2), 0.08, 0.16, { a: 900, at: 0.01 }); }],
  APF: [1.1, (B) => { B.soplo(300, 0, 1, 0.4, { color: 'brown', tipo: 'lowpass', at: 0.2 }); for (let i = 0; i < 5; i++) B.soplo(B.r.range(1800, 4200), B.r.range(0, 1), 0.02, 0.4, { at: 0.001 }); }],
  NRE: [1.1, (B) => { B.soplo(340, 0, 1, 0.35, { color: 'brown', tipo: 'lowpass', at: 0.2 }); for (let i = 0; i < 3; i++) B.soplo(B.r.range(1800, 4200), B.r.range(0, 1), 0.02, 0.3, { at: 0.001 }); }],
  ZAL: [0.84, (B) => B.soplo(900, 0, 0.24, 0.45, { q: 0.6, a: 500, at: 0.03 }).soplo(700, 0.42, 0.2, 0.32, { q: 0.6, a: 420, at: 0.03 }).chapa(0.4, 3, [[240, 10, 0.7, 0.06], [890, 14, 0.25, 0.04]])],
  SHD: [1.6, (B) => B.soplo(1100, 0, 1.5, 0.3, { color: 'pink', q: 0.4, at: 0.5 }).soplo(260, 0, 1.5, 0.3, { color: 'brown', tipo: 'lowpass', at: 0.5 })],
  ZJP: [8, (B) => B.campana(131, 0, 5, 0.42)],
};
/** La maña, cuando arranca. */
const MANIA = {
  ASC: (B) => { for (let i = 0; i < 3; i++) B.nota('square', 1900, i * 0.09, 0.05, 0.12, { corte: 3600, at: 0.004 }); B.soplo(3200, 0.28, 0.12, 0.4, { at: 0.004 }); },
  NAS: (B) => { for (const [k, i] of [[1, 0], [1.5, 1], [2, 2], [3, 3]]) B.nota('sine', 440 * k, i * 0.14, 1.9 - i * 0.14, 0.13, { at: 0.12, corte: 5000 }); B.chapa(0, 3, [[620, 18, 0.5, 0.16]]); },
  FCU: (B) => { B.campana(1319, 0, 0.6, 0.26, [[1, 1, 1], [2, 0.3, 0.4]]).campana(1047, 0.2, 0.8, 0.26, [[1, 1, 1], [2, 0.3, 0.4]]); B.nota('sawtooth', 160, 0.45, 0.5, 0.18, { a: 420, corte: 1300 }); },
  HSN: (B) => { B.chapa(0, 9, [[140, 9, 0.9, 0.3], [410, 14, 0.5, 0.18], [980, 18, 0.25, 0.1]]).soplo(420, 0.1, 0.8, 0.5, { a: 180, color: 'brown' }); },
  APF: (B) => { for (const [t, k] of [[0, 1], [0.16, 0.6], [0.32, 1], [0.64, 1], [0.8, 0.6], [0.96, 1]]) B.parche(125, 60, t, 0.26, 0.9 * k, 0.25); },
  ZAL: (B) => { B.chapa(0, 6, [[520, 16, 0.6, 0.12], [1300, 18, 0.4, 0.07]]).soplo(3400, 0.12, 2.6, 0.55, { q: 0.5, a: 5200, at: 0.1 }).nota('triangle', 880, 0.15, 1.1, 0.12, { a: 930, at: 0.1 }); },
  SHD: (B) => { B.campana(147, 0, 1.6, 0.4).chapa(0.1, 6, [[180, 9, 0.8, 0.3]]).soplo(320, 0.2, 4.5, 0.9, { color: 'brown', tipo: 'lowpass', a: 900, at: 1.2 }).soplo(1700, 0.5, 4, 0.3, { color: 'pink', q: 0.4, at: 1.4 }); },
  ZJP: (B) => { B.chapa(0, 9, [[95, 8, 0.9, 0.25], [330, 14, 0.4, 0.1]]).nota('sawtooth', 240, 0.03, 1.5, 0.3, { a: 32, corte: 900, at: 0.01 }); },
  EFE: (B) => B.nota('sawtooth', 70, 0, 1.6, 0.6, { a: 96, corte: 420, vib: 4, vf: 17, at: 0.3 }), NRE: (B) => B.bronce(196, 0, 0.3, 0.5).bronce(262, 0.34, 0.8, 0.5),
};
/** Para que todas suenen parejo: por cuánto se multiplica cada una, medido. */
const PAREJO = {
  alarma: { EFE: 0.61, NAS: 0.94, FCU: 1.75, HSN: 0.69, APF: 1.3, NRE: 1.01, ZAL: 0.87, SHD: 0.44, ZJP: 0.5 },
  fondo: { ASC: 1.67, EFE: 0.18, NAS: 0.45, FCU: 0.71, HSN: 0.58, APF: 0.45, NRE: 0.71, ZAL: 4.17, SHD: 0.61, ZJP: 0.61 },
  nucleo: { ASC: 0.64, EFE: 0.56, NAS: 0.88, FCU: 3.21, HSN: 0.8, APF: 1.15, NRE: 1.29, ZAL: 6, SHD: 1.05, ZJP: 0.27 },
  mania: { ASC: 3.04, EFE: 0.68, NAS: 1.08, FCU: 2.02, HSN: 6, APF: 1.25, NRE: 1.04, ZAL: 2.02, SHD: 0.34, ZJP: 1.35 },
};
/** La campana grande del reloj, una por hora. */
const HORA = { ASC: (B) => { B.campana(98, 0, 4.6, 0.75).soplo(900, 0, 0.05, 0.35, { at: 0.001 }).soplo(180, 0, 0.5, 0.4, { color: 'brown', tipo: 'lowpass', at: 0.002 }); } };
const TOCA = { hora: [HORA, 0.5, 0.8], alarma: [ALARMA, 0.3, 0.7], fondo: [FONDO, 0.5, 0.8], nucleo: [NUCLEO, 0.5, 0.35], mania: [MANIA, 0.42, 0.5] };
export const cadaNucleo = (t) => (NUCLEO[t] ?? NUCLEO.ASC)[0];
export const tieneAlarma = (t) => !!ALARMA[t];

/** `que`: alarma, fondo, nucleo, mania u hora. `de`: de quién es la fortaleza. */
export function casa(actx, bank, rng, o) {
  const [L, trim, send] = TOCA[o.que] ?? TOCA.fondo, f = L[o.de] ?? L.ASC, B = new Banda(actx, bank, rng, o, trim * (PAREJO[o.que]?.[o.de] ?? 1)); (Array.isArray(f) ? f[1] : f)(B);
  let node = B.out; if (o.que === 'alarma') { const s = shaper(actx, saturationCurve(2.2, 0.1), '2x'), k = gain(actx, 0.8); series(B.out, s, k); node = k; }     // pasa por los parlantes viejos del pasillo
  return { node, end: B.fin + 0.1, send };
}
