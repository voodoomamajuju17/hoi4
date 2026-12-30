/**
 * AUDIO / ARMAS PESADAS — lo que pasa por el aire y lo que hacen los fierros: cohete, silbido de lo que cae, estallido
 * antiaéreo, bomba que se suelta, arma recalentada, tono de misil y salto en paracaídas. Todo sintetizado.
 */
import { ad, biquad, clamp, gain, hit, osc, saturationCurve, series, shaper, struckResonator, sweep } from './dsp.js';

const ruido = (actx, bank, rng, out, t0, { color = 'white', tipo = 'bandpass', f0, f1, q = 0.8, nivel, ataque = 0.01, dur, vel = 1 }) => {
  const s = bank.source(color, rng, vel * rng.range(0.9, 1.1)), f = biquad(actx, tipo, f0, q), g = gain(actx, 0);
  series(s, f, g).connect(out); if (f1) sweep(f.frequency, t0, f0, f1, dur); ad(g.gain, t0, nivel, ataque, dur); s.start(t0, s._offset, dur * 1.5 + ataque + 0.05);
  return t0 + dur * 1.5 + ataque + 0.05;
};

/** Lanzamiento: golpe seco, chorro que se aleja y cola grave. */
export function cohete(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.5 * (o.level ?? 1)), lejos = clamp((o.distance ?? 0) / 90, 0, 1);
  const b = osc(actx, 'sine', 120), bg = gain(actx, 0); b.connect(bg); bg.connect(out); sweep(b.frequency, t0, 170, 42, 0.16); ad(bg.gain, t0, 0.8, 0.003, 0.2); b.start(t0); b.stop(t0 + 0.5);
  ruido(actx, bank, rng, out, t0, { f0: 3400, f1: 700, q: 0.6, nivel: 0.8 * (1 - lejos * 0.7), ataque: 0.004, dur: 0.16 });
  const e = ruido(actx, bank, rng, out, t0 + 0.04, { color: 'pink', f0: 1500, f1: 330, q: 0.7, nivel: 1.05, ataque: 0.07, dur: 1.1 });
  ruido(actx, bank, rng, out, t0 + 0.02, { color: 'brown', tipo: 'lowpass', f0: 520, f1: 130, nivel: 0.8, ataque: 0.03, dur: 0.9 });
  return { node: out, end: e, send: 0.7 };
}

/** Silbido descendente de un obús o una bomba: el tono baja y crece hasta el impacto. */
export function silbido(actx, bank, rng, o) {
  const t0 = o.when, dur = clamp(o.dur ?? 1.2, 0.35, 1.8), out = gain(actx, 0.34 * (o.level ?? 1)), f = rng.range(1750, 2150), fin = t0 + dur;
  const g = gain(actx, 0); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.55, fin - 0.05); g.gain.linearRampToValueAtTime(0.0001, fin); g.connect(out);
  for (const [tipo, k, n] of [['sine', 1, 0.8], ['sine', 1.507, 0.25], ['triangle', 0.5, 0.2]]) { const w = osc(actx, tipo, f * k), wg = gain(actx, n); w.connect(wg); wg.connect(g); w.frequency.setValueAtTime(f * k, t0); w.frequency.exponentialRampToValueAtTime(f * k * 0.42, fin); w.start(t0); w.stop(fin + 0.02); }
  const s = bank.source('pink', rng, 1), bp = biquad(actx, 'bandpass', 1300, 1.4), sg = gain(actx, 1.5); series(s, bp, sg).connect(g); bp.frequency.setValueAtTime(1900, t0); bp.frequency.exponentialRampToValueAtTime(620, fin); s.start(t0, s._offset, dur + 0.05);
  return { node: out, end: fin + 0.05, send: 0.35 };
}

/** Granada antiaérea que revienta en el cielo: «pum» hueco. */
export function estallido(actx, bank, rng, o) {
  const t0 = o.when, near = clamp(1 - (o.distance ?? 0) / 200, 0.15, 1), out = gain(actx, 0.5 * (o.level ?? 1));
  const b = osc(actx, 'triangle', 100), g = gain(actx, 0), d = shaper(actx, saturationCurve(5, 0.4), '2x'); series(b, g, d).connect(out); sweep(b.frequency, t0, rng.range(140, 175), 44, 0.18); ad(g.gain, t0, 0.75, 0.002, 0.18); b.start(t0); b.stop(t0 + 0.5);
  ruido(actx, bank, rng, out, t0, { f0: 1500, f1: 380, q: 0.7, nivel: 0.8 * near, ataque: 0.002, dur: 0.16 });
  const e = ruido(actx, bank, rng, out, t0, { color: 'brown', tipo: 'lowpass', f0: 700, f1: 150, nivel: 0.65, ataque: 0.012, dur: 0.75 });
  return { node: out, end: e, send: 0.9 };
}

/** Cierre que suelta la bomba. */
export function suelta(actx, bank, rng, o) {
  const t0 = o.when, L = o.level ?? 1, out = gain(actx, 11 * L);
  struckResonator(actx, bank, rng, t0, [{ f: 420, q: 16, g: 0.7, decay: 0.09 }, { f: 1130, q: 20, g: 0.4, decay: 0.05 }, { f: 2700, q: 16, g: 0.2, decay: 0.025 }], 0.004).connect(out);
  struckResonator(actx, bank, rng, t0 + 0.07, [{ f: 300, q: 14, g: 0.6, decay: 0.12 }, { f: 860, q: 18, g: 0.3, decay: 0.06 }], 0.004).connect(out);
  return { node: out, end: t0 + 0.5, send: 0.2 };
}

/** Arma recalentada: chistido de vapor y chapa que se contrae. */
export function vapor(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.64 * (o.level ?? 1));
  const e = ruido(actx, bank, rng, out, t0, { tipo: 'highpass', f0: 3600, f1: 5600, nivel: 0.42, ataque: 0.05, dur: 1.3 });
  for (let i = 0; i < 6; i++) struckResonator(actx, bank, rng, t0 + 0.15 + i * rng.range(0.14, 0.24), [{ f: rng.range(1700, 3600), q: 34, g: 0.16, decay: 0.06 }], 0.002).connect(out);
  return { node: out, end: e + 0.3, send: 0.15 };
}

/** Dos tonos cortos: el misil tiene blanco. */
export function fijado(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.5 * (o.level ?? 1));
  for (let i = 0; i < 3; i++) { const w = osc(actx, 'square', i < 2 ? 1180 : 1570), g = gain(actx, 0), l = biquad(actx, 'lowpass', 3200, 0.7); series(w, l, g).connect(out); hit(g.gain, t0 + i * 0.085, 0.4, 0.06); w.start(t0 + i * 0.085); w.stop(t0 + i * 0.085 + 0.09); }
  return { node: out, end: t0 + 0.4, send: 0 };
}

/** Cúpula que vuela, viento y el tirón del paracaídas. */
export function salta(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.176 * (o.level ?? 1));
  struckResonator(actx, bank, rng, t0, [{ f: 260, q: 9, g: 0.9, decay: 0.1 }, { f: 1500, q: 12, g: 0.4, decay: 0.04 }], 0.006).connect(out);
  ruido(actx, bank, rng, out, t0 + 0.02, { color: 'pink', f0: 700, f1: 1500, q: 0.6, nivel: 0.9, ataque: 0.1, dur: 0.6 });
  ruido(actx, bank, rng, out, t0 + 0.62, { color: 'brown', tipo: 'lowpass', f0: 900, f1: 160, nivel: 1, ataque: 0.012, dur: 0.22 });
  const e = ruido(actx, bank, rng, out, t0 + 0.75, { color: 'pink', f0: 420, f1: 260, q: 0.6, nivel: 0.4, ataque: 0.2, dur: 1.6 });
  return { node: out, end: e, send: 0.2 };
}

/** Las ruedas tocan la pista: dos chirridos cortos, el golpe del tren y el rodar. */
export function goma(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.3 * (o.level ?? 1));
  for (const [d, f] of [[0, 1500], [0.09, 1240]]) ruido(actx, bank, rng, out, t0 + d, { color: 'white', f0: f, f1: f * 0.72, q: 7, nivel: 1.5, ataque: 0.008, dur: 0.15 });
  struckResonator(actx, bank, rng, t0 + 0.03, [{ f: 92, q: 6, g: 1.2, decay: 0.16 }, { f: 230, q: 8, g: 0.5, decay: 0.09 }], 0.01).connect(out);
  const e = ruido(actx, bank, rng, out, t0 + 0.08, { color: 'brown', tipo: 'lowpass', f0: 520, f1: 130, nivel: 0.8, ataque: 0.06, dur: 1.9 });
  return { node: out, end: e, send: 0.2 };
}

/** Puerta automática: soplido neumático, motor corto y golpe al trabar. */
export function puerta(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.8 * (o.level ?? 1)), d = o.cierra ? 0.36 : 0.24;
  ruido(actx, bank, rng, out, t0, { tipo: 'highpass', f0: 2600, f1: 4200, nivel: 0.3, ataque: 0.015, dur: 0.16 });
  const w = osc(actx, 'sawtooth', 74), l = biquad(actx, 'lowpass', 420, 1.2), g = gain(actx, 0); series(w, l, g).connect(out); sweep(w.frequency, t0, o.cierra ? 104 : 66, o.cierra ? 62 : 118, d); ad(g.gain, t0, 0.34, 0.03, d); w.start(t0); w.stop(t0 + d + 0.4);
  struckResonator(actx, bank, rng, t0 + d, [{ f: 128, q: 9, g: 0.9, decay: 0.12 }, { f: 415, q: 13, g: 0.35, decay: 0.06 }], 0.006).connect(out);
  return { node: out, end: t0 + d + 0.6, send: 0.4 };
}

/** Pitido de la carga armada. */
export function pitido(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.42 * (o.level ?? 1)), f = o.agudo ? 2350 : 1760;
  for (const [k, n] of [[1, 0.6], [2.01, 0.16]]) { const w = osc(actx, 'square', f * k), g = gain(actx, 0), l = biquad(actx, 'lowpass', 5200, 0.7); series(w, l, g).connect(out); hit(g.gain, t0, n, 0.075); w.start(t0); w.stop(t0 + 0.2); }
  return { node: out, end: t0 + 0.22, send: 0.5 };
}

/** Una tecla del panel de la carga. */
export function tecla(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.5 * (o.level ?? 1)), w = osc(actx, 'square', rng.pick?.([941, 1209, 1336, 1477]) ?? 1336), g = gain(actx, 0), l = biquad(actx, 'lowpass', 3600, 0.7);
  series(w, l, g).connect(out); hit(g.gain, t0 + 0.02, 0.3, 0.05); w.start(t0); w.stop(t0 + 0.16);
  struckResonator(actx, bank, rng, t0, [{ f: 2300, q: 18, g: 0.5, decay: 0.02 }], 0.002).connect(out);
  return { node: out, end: t0 + 0.2, send: 0.2 };
}

/** Tres tonos: suben cuando se arma, bajan cuando se desarma. */
export function tonos(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.5 * (o.level ?? 1)), F = o.sube ? [880, 1175, 1760] : [1480, 1110, 740];
  F.forEach((f, i) => { const w = osc(actx, 'square', f), g = gain(actx, 0), l = biquad(actx, 'lowpass', 4200, 0.7); series(w, l, g).connect(out); hit(g.gain, t0 + i * 0.13, 0.45, i === 2 ? 0.3 : 0.1); w.start(t0 + i * 0.13); w.stop(t0 + i * 0.13 + 0.7); });
  return { node: out, end: t0 + 1.1, send: 0.6 };
}

/** Sirena de la fortaleza: dos bocinas desafinadas que suben y bajan. */
export function sirena(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.34 * (o.level ?? 1)), g = gain(actx, 0), l = biquad(actx, 'bandpass', 900, 0.8), fin = t0 + 3.4; series(l, g).connect(out);
  for (const k of [1, 1.012, 0.5]) { const w = osc(actx, 'sawtooth', 300 * k); w.connect(l); w.frequency.setValueAtTime(290 * k, t0); w.frequency.linearRampToValueAtTime(560 * k, t0 + 1.1); w.frequency.setValueAtTime(560 * k, t0 + 2); w.frequency.linearRampToValueAtTime(290 * k, fin); w.start(t0); w.stop(fin + 0.1); }
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.8, t0 + 0.25); g.gain.setValueAtTime(0.8, t0 + 2.4); g.gain.linearRampToValueAtTime(0.0001, fin);
  return { node: out, end: fin + 0.15, send: 0.8 };
}

/** Los cañones del techo, oídos desde adentro: golpe sordo y chapa que vibra. */
export function retumbo(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.9 * (o.level ?? 1)), b = osc(actx, 'sine', 60), g = gain(actx, 0); b.connect(g); g.connect(out); sweep(b.frequency, t0, 78, 27, 0.5); ad(g.gain, t0, 0.95, 0.006, 0.7); b.start(t0); b.stop(t0 + 2);
  const e = ruido(actx, bank, rng, out, t0, { color: 'brown', tipo: 'lowpass', f0: 260, f1: 60, nivel: 0.9, ataque: 0.02, dur: 1.6 });
  for (let i = 0; i < 5; i++) struckResonator(actx, bank, rng, t0 + 0.12 + i * rng.range(0.07, 0.13), [{ f: rng.range(180, 520), q: 22, g: 0.35 / (i + 1), decay: 0.12 }], 0.004).connect(out);
  return { node: out, end: e + 0.4, send: 0.5 };
}

/** Una pata de varias toneladas que apoya: golpe grave, tierra y fierro. */
export function pisada(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.8 * (o.level ?? 1)), b = osc(actx, 'sine', 60), g = gain(actx, 0); b.connect(g); g.connect(out); sweep(b.frequency, t0, 92, 34, 0.16); ad(g.gain, t0, 0.9, 0.004, 0.22); b.start(t0); b.stop(t0 + 0.7);
  const e = ruido(actx, bank, rng, out, t0, { color: 'brown', tipo: 'lowpass', f0: 480, f1: 110, nivel: 0.8, ataque: 0.005, dur: 0.32 });
  struckResonator(actx, bank, rng, t0 + 0.02, [{ f: rng.range(210, 330), q: 16, g: 0.3, decay: 0.14 }, { f: rng.range(640, 860), q: 20, g: 0.12, decay: 0.08 }], 0.004).connect(out);
  return { node: out, end: e + 0.2, send: 0.35 };
}

/** Bocina grave y larga: entra una bestia. */
export function bocina(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.42 * (o.level ?? 1)), l = biquad(actx, 'lowpass', 520, 1.1), g = gain(actx, 0), fin = t0 + 3.2; series(l, g).connect(out);
  for (const [k, d] of [[1, 0], [1.007, 0], [1.498, 0], [0.5, 0], [2.005, 0.05]]) { const w = osc(actx, 'sawtooth', 73 * k); w.connect(l); w.frequency.setValueAtTime(69 * k, t0); w.frequency.linearRampToValueAtTime(73 * k, t0 + 0.35); w.frequency.setValueAtTime(73 * k, t0 + 2.3); w.frequency.linearRampToValueAtTime(66 * k, fin); w.start(t0 + d); w.stop(fin + 0.1); }
  l.frequency.setValueAtTime(260, t0); l.frequency.linearRampToValueAtTime(900, t0 + 0.7); l.frequency.linearRampToValueAtTime(300, fin);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.9, t0 + 0.22); g.gain.setValueAtTime(0.9, t0 + 2.2); g.gain.linearRampToValueAtTime(0.0001, fin);
  return { node: out, end: fin + 0.15, send: 0.8 };
}

/* ------------------------------------------------- chapa: cómo suena un blindado al que le pegan */

/** El proyectil que resbala en el blindaje: campanazo seco y, si es grande, el silbido del que sigue de largo. */
export function rebote(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.8 * (o.level ?? 1)), f = rng.range(0.88, 1.14);
  struckResonator(actx, bank, rng, t0, [{ f: 640 * f, q: 40, g: 0.8, decay: 0.34 }, { f: 1510 * f, q: 55, g: 0.55, decay: 0.26 }, { f: 2740 * f, q: 60, g: 0.34, decay: 0.16 }, { f: 4300 * f, q: 50, g: 0.18, decay: 0.08 }], 0.003).connect(out);
  const b = osc(actx, 'sine', 150), g = gain(actx, 0); b.connect(g); g.connect(out); sweep(b.frequency, t0, 190, 70, 0.08); ad(g.gain, t0, 0.7, 0.002, 0.09); b.start(t0); b.stop(t0 + 0.3);
  let fin = t0 + 0.6;
  if (o.silba) {
    const w = osc(actx, 'triangle', 2400), v = gain(actx, 0), l = biquad(actx, 'bandpass', 1900, 2.4), d = rng.range(0.5, 0.8); w.connect(l); series(l, v).connect(out); sweep(w.frequency, t0 + 0.02, 2500 * f, 620 * f, d);
    const vib = osc(actx, 'sine', rng.range(24, 36)), vg = gain(actx, 90); vib.connect(vg); vg.connect(w.frequency); ad(v.gain, t0 + 0.02, 0.2, 0.02, d * 0.7); w.start(t0); vib.start(t0); w.stop(t0 + d + 0.1); vib.stop(t0 + d + 0.1); fin = t0 + d + 0.15;
  }
  return { node: out, end: fin, send: 0.5 };
}

/** La chapa aguantó: golpe grave de portón. */
export function chapa(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.85 * (o.level ?? 1)), f = rng.range(0.9, 1.1);
  struckResonator(actx, bank, rng, t0, [{ f: 210 * f, q: 18, g: 0.9, decay: 0.3 }, { f: 520 * f, q: 26, g: 0.5, decay: 0.2 }, { f: 1240 * f, q: 30, g: 0.2, decay: 0.09 }], 0.004).connect(out);
  const b = osc(actx, 'sine', 90), g = gain(actx, 0); b.connect(g); g.connect(out); sweep(b.frequency, t0, 120, 44, 0.12); ad(g.gain, t0, 0.9, 0.002, 0.16); b.start(t0); b.stop(t0 + 0.5);
  return { node: out, end: t0 + 0.7, send: 0.35 };
}

/** Entró: el crujido de la chapa que se abre y lo que revienta adentro. */
export function perfora(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.9 * (o.level ?? 1));
  ruido(actx, bank, rng, out, t0, { color: 'white', tipo: 'bandpass', f0: 3200, f1: 700, nivel: 0.8, ataque: 0.001, dur: 0.14 });
  const e = ruido(actx, bank, rng, out, t0 + 0.05, { color: 'brown', tipo: 'lowpass', f0: 900, f1: 120, nivel: 1, ataque: 0.004, dur: 0.5 });
  const b = osc(actx, 'sine', 80), g = gain(actx, 0); b.connect(g); g.connect(out); sweep(b.frequency, t0 + 0.04, 105, 32, 0.24); ad(g.gain, t0 + 0.04, 0.95, 0.003, 0.3); b.start(t0); b.stop(t0 + 0.9);
  for (let i = 0; i < 6; i++) struckResonator(actx, bank, rng, t0 + 0.06 + i * rng.range(0.04, 0.09), [{ f: rng.range(700, 2600), q: 28, g: 0.22 / (1 + i * 0.4), decay: 0.07 }], 0.002).connect(out);
  return { node: out, end: e + 0.3, send: 0.45 };
}

/** Engranajes que muerden y no giran. */
export function traba(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 3.6 * (o.level ?? 1)), n = o.corto ? 4 : 9; let t = t0 + (o.corto ? 0.18 : 0);
  for (let i = 0; i < n; i++) { ruido(actx, bank, rng, out, t, { color: 'pink', tipo: 'bandpass', f0: rng.range(500, 1100), f1: rng.range(300, 700), nivel: 0.7, ataque: 0.006, dur: 0.09 }); struckResonator(actx, bank, rng, t, [{ f: rng.range(320, 900), q: 20, g: 0.4, decay: 0.09 }], 0.004).connect(out); t += rng.range(0.07, 0.14); }
  return { node: out, end: t + 0.3, send: 0.25 };
}

/** Prende el combustible: soplido que crece y queda crepitando. */
export function prende(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 0.75 * (o.level ?? 1));
  ruido(actx, bank, rng, out, t0, { color: 'brown', tipo: 'lowpass', f0: 240, f1: 1300, nivel: 1, ataque: 0.16, dur: 0.5 });
  const e = ruido(actx, bank, rng, out, t0 + 0.3, { color: 'pink', tipo: 'bandpass', f0: 700, f1: 420, nivel: 0.4, ataque: 0.1, dur: 1.3 });
  for (let i = 0; i < 12; i++) ruido(actx, bank, rng, out, t0 + 0.4 + rng.range(0, 1.3), { color: 'white', tipo: 'highpass', f0: 2600, f1: 2000, nivel: rng.range(0.1, 0.35), ataque: 0.001, dur: 0.014 });
  return { node: out, end: e + 0.2, send: 0.3 };
}

/** La dotación terminó: llave de criquet, dos mazazos y listo. */
export function arregla(actx, bank, rng, o) {
  const t0 = o.when, out = gain(actx, 13 * (o.level ?? 1)); let t = t0;
  for (let i = 0; i < 6; i++) { struckResonator(actx, bank, rng, t, [{ f: rng.range(1900, 2300), q: 26, g: 0.35, decay: 0.03 }], 0.002).connect(out); t += 0.055; }
  t += 0.12; for (let i = 0; i < 2; i++) { struckResonator(actx, bank, rng, t, [{ f: 430, q: 22, g: 0.8, decay: 0.16 }, { f: 1180, q: 30, g: 0.35, decay: 0.09 }], 0.003).connect(out); t += 0.24; }
  return { node: out, end: t + 0.2, send: 0.2 };
}
