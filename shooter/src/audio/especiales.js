/**
 * AUDIO / ARMAS ESPECIALES — sonidos sueltos descritos como capas, para que cada arma traiga los suyos en su propio archivo (especiales/armas).
 * Una voz es una lista de capas (o { capas, eco }), y cada capa es una de estas:
 *   { ruido: 'white' | 'pink' | 'brown', tipo: 'bandpass' | 'lowpass' | 'highpass', f, f1, q, n, a, d, t }   soplo que va de f a f1 Hz
 *   { onda: 'sine' | 'triangle' | 'square' | 'sawtooth', f, f1, n, a, d, t, lp }                             tono que va de f a f1 Hz (lp: paso bajo)
 *   { golpe: [[f, q, g, d], …], t, n, dur }                                                                  metal, madera o vidrio que suena al pegarle
 * n: nivel · a: ataque · d: cuánto dura · t: cuándo arranca (segundos)
 */
import { ad, biquad, gain, osc, series, struckResonator, sweep } from './dsp.js';

export const VOCES = {
  agarra: [{ golpe: [[340, 14, 0.7, 0.09], [920, 18, 0.4, 0.05], [2300, 20, 0.2, 0.03]], n: 11 }, { ruido: 'pink', f: 900, f1: 2200, q: 0.7, n: 0.5, a: 0.02, d: 0.14, t: 0.05 }, { golpe: [[520, 16, 0.6, 0.1], [1500, 18, 0.35, 0.05]], t: 0.16, n: 10 }],
  cajon: { eco: 0.6, capas: [{ onda: 'sine', f: 120, f1: 42, n: 0.9, a: 0.003, d: 0.22 }, { golpe: [[190, 9, 0.8, 0.16], [430, 12, 0.5, 0.1], [1100, 14, 0.25, 0.05]], n: 14 }, { ruido: 'brown', tipo: 'lowpass', f: 900, f1: 200, n: 0.8, a: 0.004, d: 0.3 }, { golpe: [[260, 12, 0.5, 0.12], [700, 16, 0.3, 0.06]], t: 0.42, n: 9 }] },
  dron_nace: [{ onda: 'sawtooth', f: 60, f1: 230, n: 0.16, a: 0.25, d: 0.5, lp: 1200 }, { onda: 'sine', f: 880, n: 0.22, a: 0.01, d: 0.08, t: 0.35 }, { onda: 'sine', f: 1320, n: 0.22, a: 0.01, d: 0.12, t: 0.46 }],
  dron_tira: [{ ruido: 'white', f: 2600, f1: 900, q: 0.8, n: 0.75, a: 0.001, d: 0.045 }, { onda: 'triangle', f: 520, f1: 160, n: 0.5, a: 0.001, d: 0.05 }, { golpe: [[1900, 16, 0.4, 0.03]], n: 6 }],
  halcon: [{ onda: 'sawtooth', f: 2700, f1: 1500, n: 0.12, a: 0.02, d: 0.5, lp: 4200 }, { onda: 'square', f: 2730, f1: 1480, n: 0.05, a: 0.02, d: 0.5, lp: 5000 }, { ruido: 'white', f: 3000, f1: 1800, q: 3, n: 0.4, a: 0.02, d: 0.45 }],
};
/** Suma los sonidos de un arma. */
export const registra = (V) => Object.assign(VOCES, V);

export function capas(actx, bank, rng, R, o) {
  const L = Array.isArray(R) ? R : R.capas, t0 = o.when, out = gain(actx, 0.5 * (o.level ?? 1)); let fin = t0;
  for (const c of L) {
    const t = t0 + (c.t ?? 0), k = 1 + (rng.range(0, 1) - 0.5) * 0.06, n = c.n ?? 0.6, a = c.a ?? 0.003, d = c.d ?? 0.2; let e = t + d * 1.6 + a + 0.05;
    if (c.golpe) { const g = gain(actx, n); struckResonator(actx, bank, rng, t, c.golpe.map(([f, q, gg, decay]) => ({ f: f * k, q, g: gg, decay })), c.dur ?? 0.004).connect(g); g.connect(out); e = t + 0.05 + Math.max(...c.golpe.map((x) => x[3])) * 6; }
    else if (c.ruido) { const s = bank.source(c.ruido, rng, rng.range(0.92, 1.08)), f = biquad(actx, c.tipo ?? 'bandpass', c.f * k, c.q ?? 0.8), g = gain(actx, 0); series(s, f, g).connect(out); if (c.f1) sweep(f.frequency, t, c.f * k, c.f1 * k, d); ad(g.gain, t, n, a, d); s.start(t, s._offset, d * 1.6 + a + 0.05); }
    else { const w = osc(actx, c.onda, c.f * k), g = gain(actx, 0); if (c.lp) { const f = biquad(actx, 'lowpass', c.lp, 0.7); series(w, f, g).connect(out); } else series(w, g).connect(out); if (c.f1) sweep(w.frequency, t, c.f * k, c.f1 * k, d); ad(g.gain, t, n, a, d); w.start(t); w.stop(e); }
    fin = Math.max(fin, e);
  }
  return { node: out, end: fin, send: R.eco ?? 0.35 };
}
