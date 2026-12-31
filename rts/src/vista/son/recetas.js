/**
 * Todos los sonidos, fabricados al arrancar: cada receta se dibuja una vez sin conexión y queda como muestra. En la
 * batalla sonar es sólo largar una muestra, que cuesta casi nada. Las piezas de base son las del shooter.
 *
 * Fabricar todo lleva varios segundos, y pasa mientras ya se juega. Por eso hay un `Horno`: saca primero lo que contesta al que manda, una variante de cada cosa antes que las
 * repeticiones, adelanta lo que se le pide y nunca ocupa el hilo principal más que unos milisegundos seguidos.
 */
import { ad, biquad, fillNoise, gain, NoiseBank, osc, saturationCurve, series, shaper, struckResonator, sweep } from '../../../../shooter/src/audio/dsp.js';
import { WEAPON_PROFILES, weaponShot } from '../../../../shooter/src/audio/weapons.js';
import { bodyFall, explosion, surfaceImpact } from '../../../../shooter/src/audio/foley.js';
import { cohete } from '../../../../shooter/src/audio/pesadas.js';
import { Rng } from '../../../../shooter/src/core/rng.js';
import { FACCIONES } from '../../facciones/index.js';

/** Soplo de ruido con filtro que barre. */
const soplo = (c, out, t, { color = 'white', tipo = 'bandpass', f0, f1 = f0, q = 0.8, nivel, ataque = 0.004, dur }) => {
  const s = c.bank.source(color, c.rng, c.rng.range(0.9, 1.1)), f = biquad(c.actx, tipo, f0, q), g = gain(c.actx, 0);
  series(s, f, g).connect(out); sweep(f.frequency, t, f0, f1, dur); ad(g.gain, t, nivel, ataque, dur); s.start(t, s._offset, dur * 1.4 + ataque + 0.05);
};
const nota = (c, out, t, { tipo = 'triangle', f, f1 = f, nivel = 0.4, ataque = 0.004, dur, corte }) => {
  const w = osc(c.actx, tipo, f), g = gain(c.actx, 0); if (corte) series(w, biquad(c.actx, 'lowpass', corte, 0.7), g).connect(out); else series(w, g).connect(out);
  if (f1 !== f) sweep(w.frequency, t, f, f1, dur); ad(g.gain, t, nivel, ataque, dur); w.start(t); w.stop(t + ataque + dur + 0.05);
};
/** Ecualiza: corta por debajo de `hp` y levanta `pico` = [Hz, dB, Q]. Devuelve la entrada. */
const eq = (c, out, hp, ...picos) => { const h = biquad(c.actx, 'highpass', hp, 0.6); let u = h; for (const [f, g, q = 0.7] of picos) { const n = biquad(c.actx, 'peaking', f, q, g); u.connect(n); u = n; } u.connect(out); return h; };
/** Hace que algo pegue de entrada: arranca `k` veces más fuerte y cae a `cola`. */
const pega = (c, out, t, k, tau, cola = 1) => { const g = gain(c.actx, k); g.gain.setTargetAtTime(cola, t + tau * 0.4, tau); g.connect(out); return g; };
const golpe = (c, out, t, f, dur, nivel) => nota(c, out, t, { tipo: 'sine', f: f * 1.9, f1: f, nivel, ataque: 0.003, dur });
/** Un disparo. El último dato es [segundos de golpe, cuánto queda de cola]: con la caída propia, los tiros de una ráfaga se cuentan. */
const tiro = (c, out, t, perfil, distance, nivel = 1, [corta, cola] = [0.016, 0.1]) => { const r = weaponShot(c.actx, c.bank, c.rng, perfil, { when: t, distance }), g = gain(c.actx, nivel); g.gain.setValueAtTime(nivel, t + corta * 0.5); g.gain.setTargetAtTime(nivel * cola, t + corta * 0.5, corta); r.node.connect(g); g.connect(out); };

/*
 * El timbre de cada facción. Hay dos maneras de disparar, afinadas para oírse desde arriba (menos chasquido, más cuerpo): `sucio`, grave y desparejo, y `seco`, corto y exacto. Cada
 * facción elige una y la corre con `tono` y `cola` (ver src/facciones/index.js); así diez timbres se distinguen y ninguno se sale del nivel de los demás.
 *   perfil del arma, segundos, filtros (graves que se cortan y picos), y en las ráfagas: tiros, paso entre uno y otro, cuánto se corre cada uno, cuánto baja · eco
 */
const TIRO = {
  sucio: {
    fusil: { p: { ...WEAPON_PROFILES.ak, crackDecay: 0.05, tailDecay: 0.17 }, dur: 0.5, hp: 210, picos: [[1500, 7], [3200, 4]], n: 3, paso: 0.078, corre: 0.008, baja: 0.12, lejos: 6, eco: 0.22 },
    ametralla: { p: { ...WEAPON_PROFILES.lmg, tailDecay: 0.2 }, dur: 0.52, hp: 120, picos: [[420, 4], [1200, 5], [2600, 3]], n: 2, paso: 0.115, corre: 0.006, baja: 0, lejos: 7, eco: 0.24 },
    canon: { p: { ...WEAPON_PROFILES.canon, level: 1.7 }, dur: 2.1, hp: 48, picos: [[280, 4], [900, 6], [2400, 4]], cae: [0.07, 0.28], golpe: [44, 0.3, 0.3], eco: 0.7 },
  },
  seco: {
    fusil: { p: { ...WEAPON_PROFILES.rifle, bodyF: 176, crackF: 2900, crackDecay: 0.036, tailDecay: 0.12, midF: 1050 }, dur: 0.42, hp: 290, picos: [[2300, 8], [4500, 3]], n: 3, paso: 0.072, corre: 0, baja: 0.1, lejos: 6, eco: 0.16 },
    ametralla: { p: { ...WEAPON_PROFILES.avion, tailDecay: 0.14, crackF: 2500 }, dur: 0.42, hp: 170, picos: [[700, 5], [2100, 6]], n: 2, paso: 0.11, corre: 0, baja: 0, lejos: 6, eco: 0.18 },
    canon: { p: { ...WEAPON_PROFILES.canon, bodyF: 88, crackF: 1250, tailDecay: 1.15, mechPartials: [560, 1210, 2350] }, dur: 1.8, hp: 60, picos: [[360, 4], [1250, 7], [3000, 4]], cae: [0.05, 0.22], golpe: [52, 0.24, 0.26], eco: 0.6 },
  },
};
for (const m of Object.values(TIRO)) for (const a of Object.values(m)) delete a.p._rr;
/** Una de esas armas, corrida: `tono` sube o baja todo lo que tiene altura y `cola` estira o corta lo que queda sonando. */
function afina(a, { tono: k, cola }) {
  const p = { ...a.p, tailDecay: a.p.tailDecay * cola, mechPartials: a.p.mechPartials.map((f) => f * k) }; for (const q of ['bodyF', 'bodyF2', 'subF', 'crackF', 'midF', 'tailF', 'tailEndF']) p[q] = a.p[q] * k;
  return { ...a, p, dur: a.dur * Math.max(1, cola), picos: a.picos.map(([f, g]) => [Math.min(6000, f * k), g]), golpe: a.golpe && [a.golpe[0] * k, a.golpe[1] * cola, a.golpe[2]] };
}

/** Tonos de radio, por tipo de tropa. `aire` va de máquina exacta (0) a radio vieja con soplo (1): notas más largas, ataque más redondo, más filtro. */
const ALTO = { fus: 1, at: 0.84, exp: 1.26, tan: 0.667 }, ONDA = { square: [0.26, 3600], sawtooth: [0.24, 2800], triangle: [0.42], sine: [0.42] };
function radio(c, out, timbre, tipo, que) {
  const { onda, nota: hz, aire, brillo } = timbre.radio, m = (maquina, vieja) => maquina * (1 - aire) + vieja * aire, [nivel, corte] = ONDA[onda];
  const k = ALTO[tipo] ?? 1, bp = biquad(c.actx, 'bandpass', m(1900, 1250), 0.55), dr = shaper(c.actx, saturationCurve(m(1.5, 3), 0.3), '2x'), g = gain(c.actx, 1); series(g, dr, bp).connect(out);
  const N = timbre[que], fin = N.at(-1)[0];
  soplo(c, g, 0, { f0: 2600, f1: 1500, q: 0.7, nivel: m(0.12, 0.3), dur: 0.035 });                    // aprieta el botón
  for (const [t, s] of N) {
    nota(c, g, m(0.01, 0.02) + t, { tipo: onda, f: hz * k * s, nivel, ataque: m(0.001, 0.008), dur: t === fin ? m(0.055, 0.15) : m(0.032, 0.085), corte });
    if (brillo) nota(c, g, m(0.01, 0.02) + t, { tipo: 'sine', f: hz * 2 * k * s * 1.004, nivel: brillo, ataque: 0.008, dur: 0.07 });
  }
  if (tipo === 'tan' || tipo === 'exp') { const f = tipo === 'tan' ? 58 : 96; nota(c, g, 0, { tipo: 'sawtooth', f, f1: que === 'elige' ? f * 1.15 : f * 1.7, nivel: 0.4, ataque: 0.05, dur: 0.24, corte: 700 }); }
  soplo(c, g, 0.05 + fin + m(0.05, 0.14), { f0: 1900, f1: 2700, q: 0.8, nivel: m(0.14, 0.34), dur: m(0.025, 0.05) });   // y lo suelta
}

/** Un motor diésel: pulsos con golpeteo, ruido de escape y chapa. */
function* motor(c, out, dur, { f, corte, oruga, silba }) {
  const a = c.actx, lp = biquad(a, 'lowpass', corte, 0.8), dr = shaper(a, saturationCurve(5, 0.5), '2x'), g = gain(a, 0.5); series(g, dr, lp).connect(out);
  for (const [m, n, d] of [[1, 0.5, 0], [0.5, 0.45, 4], [1.5, 0.25, -6], [2.01, 0.16, 3], [3.02, 0.08, 0]]) { const w = osc(a, 'sawtooth', f * m, d), v = gain(a, n); series(w, v).connect(g); const l = osc(a, 'sine', 5.3 * m), lg = gain(a, f * m * 0.012); series(l, lg).connect(w.frequency); w.start(0); l.start(0); yield; }
  const s = c.bank.source('pink', c.rng, 0.8, true), bp = biquad(a, 'bandpass', f * 7, 0.7), sg = gain(a, 0.9), am = osc(a, 'square', f * 0.5), ag = gain(a, 0.5); series(s, bp, sg).connect(out); series(am, ag).connect(sg.gain); s.start(0, 0.1); am.start(0);
  if (silba) { const w = osc(a, 'sine', silba), v = gain(a, 0.035); series(w, v).connect(out); w.start(0); }
  // eslabones: un golpecito de fierro por zapata, parejo pero no igual
  if (oruga) for (let t = 0, i = 0; t < dur; t += 1 / oruga) { if (i++ % 4 === 0) yield; struckResonator(a, c.bank, c.rng, t + c.rng.range(0, 0.012), [{ f: c.rng.range(520, 760), q: 7, g: c.rng.range(0.1, 0.24), decay: 0.045 }, { f: c.rng.range(1500, 2300), q: 9, g: c.rng.range(0.03, 0.09), decay: 0.03 }], 0.004).connect(out); }
}

/** id: [cuántas variantes, segundos, dibujo(c, salida, variante), eco]. Las que se repiten en ronda llevan `ronda`. Las que arman muchos nodos son generadores: en cada `yield` el horno puede soltar el hilo. */
const T = 0.004;
export const RECETAS = {
  cohete: [4, 1.6, (c, o) => cohete(c.actx, c.bank, c.rng, { when: T, level: 1.2, distance: 5 }).node.connect(eq(c, o, 130, [900, 5], [2600, 6])), 0.4],
  reviento: [4, 1.6, function* (c, o) { const e = eq(c, o, 60, [600, 5], [1700, 5]); explosion(c.actx, c.bank, c.rng, { when: T, radius: 3.5, distance: 8, tipo: 'cohete' }).node.connect(pega(c, e, T, 1.5, 0.05, 0.4)); yield; soplo(c, e, T, { f0: 2600, f1: 420, q: 0.5, nivel: 1.7, ataque: 0.002, dur: 0.12 }); golpe(c, o, T, 62, 0.16, 0.5); }, 0.5],
  // golpe seco del cañón: fierro contra fierro, corto
  chapazo: [4, 0.8, (c, o) => { surfaceImpact(c.actx, c.bank, c.rng, { when: T, surface: 'metal', energy: 1.5 }).node.connect(o); golpe(c, o, T, 70, 0.13, 0.55); struckResonator(c.actx, c.bank, c.rng, T, [{ f: c.rng.range(230, 310), q: 14, g: 0.4, decay: 0.24 }, { f: c.rng.range(640, 820), q: 18, g: 0.24, decay: 0.16 }], 0.006).connect(o); soplo(c, o, T, { f0: 2400, f1: 500, nivel: 0.5, dur: 0.06 }); }, 0.4],
  terrazo: [4, 1.2, (c, o) => { golpe(c, o, T, 48, 0.24, 0.6); soplo(c, o, T, { color: 'brown', tipo: 'lowpass', f0: 1500, f1: 180, nivel: 0.9, dur: 0.34 }); soplo(c, o, T + 0.07, { color: 'crackle', f0: 1700, f1: 900, q: 0.5, nivel: 0.35, ataque: 0.03, dur: 0.5 }); }, 0.35],
  ping: [5, 0.4, (c, o) => surfaceImpact(c.actx, c.bank, c.rng, { when: T, surface: 'metal', energy: 0.8 }).node.connect(o), 0.3],
  pica: [4, 0.3, (c, o) => surfaceImpact(c.actx, c.bank, c.rng, { when: T, surface: 'dirt', energy: 0.9 }).node.connect(o), 0.15],
  explota: [4, 3.4, function* (c, o) { const e = eq(c, o, 42, [450, 5], [1300, 6], [3200, 3]); explosion(c.actx, c.bank, c.rng, { when: T, radius: 8.5, distance: 8, tipo: 'vehiculo' }).node.connect(pega(c, e, T, 2.2, 0.09, 0.5)); yield; soplo(c, e, T, { f0: 2100, f1: 260, q: 0.45, nivel: 2.2, ataque: 0.002, dur: 0.26 }); golpe(c, o, T, 38, 0.5, 0.35); }, 0.8],
  // la base. Lo que se repite sin parar (pala, martillo, bulto) es apagado y sin nada arriba de 2 kHz: treinta minutos de fondo no pueden cansar
  /** Algo entra al agua: el golpe sordo y la espuma que cae. */
  chapuzon: [4, 0.7, (c, o) => { const e = biquad(c.actx, 'lowpass', 2600, 0.4); e.connect(o); golpe(c, e, T, c.rng.range(70, 90), 0.12, 0.3); soplo(c, e, T + 0.01, { color: 'pink', f0: c.rng.range(1500, 1900), f1: 520, q: 0.5, nivel: 0.55, ataque: 0.03, dur: 0.3 }); soplo(c, e, T + 0.16, { color: 'white', tipo: 'highpass', f0: 2300, f1: 3400, q: 0.4, nivel: 0.16, ataque: 0.08, dur: 0.42 }); }, 0.1],
  /** El torpedo que sale: el soplo de aire del tubo, el agua que se cierra y la hélice que se va. */
  torpedo: [3, 1.1, (c, o) => { const e = biquad(c.actx, 'lowpass', 1700, 0.5); e.connect(o); golpe(c, e, T, c.rng.range(58, 70), 0.14, 0.45); soplo(c, e, T, { color: 'white', f0: 900, f1: 260, q: 0.7, nivel: 0.8, ataque: 0.012, dur: 0.22 }); soplo(c, e, T + 0.12, { color: 'crackle', f0: 620, f1: 380, q: 0.6, nivel: 0.4, ataque: 0.05, dur: 0.6 }); nota(c, e, T + 0.1, { tipo: 'sawtooth', f: 128, f1: 176, nivel: 0.12, ataque: 0.08, dur: 0.75, corte: 620 }); }, 0.25],
  /** El eco que descubre a uno abajo del agua: un pitido limpio que se apaga despacio, y su rebote. */
  sonar: [1, 1.6, (c, o) => { for (const [t, n] of [[0, 0.42], [0.46, 0.12]]) { nota(c, o, T + t, { tipo: 'sine', f: 1180, f1: 1150, nivel: n, ataque: 0.006, dur: 0.75 }); nota(c, o, T + t, { tipo: 'sine', f: 590, nivel: n * 0.35, ataque: 0.01, dur: 0.4 }); } }, 0.6],
  pala: [5, 0.34, (c, o) => { const e = biquad(c.actx, 'lowpass', 1500, 0.4); e.connect(o); soplo(c, e, T, { color: 'pink', f0: c.rng.range(780, 980), f1: 380, q: 0.6, nivel: 0.5, ataque: 0.018, dur: 0.1 }); soplo(c, e, T + 0.09, { color: 'brown', tipo: 'lowpass', f0: 620, f1: 200, nivel: 0.6, ataque: 0.012, dur: 0.14 }); golpe(c, e, T + 0.01, c.rng.range(88, 104), 0.06, 0.22); }, 0.12],
  martillo: [5, 0.4, (c, o) => { const e = biquad(c.actx, 'lowpass', 1900, 0.5), f = c.rng.range(300, 370); e.connect(o); golpe(c, e, T, c.rng.range(118, 138), 0.05, 0.5); struckResonator(c.actx, c.bank, c.rng, T, [{ f, q: 9, g: 0.42, decay: 0.07 }, { f: f * 2.4, q: 10, g: 0.13, decay: 0.045 }], 0.006).connect(e); soplo(c, e, T, { color: 'pink', f0: 900, f1: 420, nivel: 0.3, dur: 0.03 }); }, 0.2],
  bulto: [4, 0.4, (c, o) => { const e = biquad(c.actx, 'lowpass', 1200, 0.4); e.connect(o); golpe(c, e, T, c.rng.range(66, 80), 0.09, 0.5); soplo(c, e, T, { color: 'brown', tipo: 'lowpass', f0: 760, f1: 240, nivel: 0.55, ataque: 0.008, dur: 0.12 }); soplo(c, e, T + 0.07, { color: 'crackle', f0: 900, f1: 600, q: 0.5, nivel: 0.12, ataque: 0.02, dur: 0.12 }); }, 0.15],
  // estacas y zanja, al mismo paso que las nubes de tierra
  cimiento: [3, 1.1, function* (c, o) { for (let i = 0; i < 6; i++) { const t = T + i * 0.095 + c.rng.range(0, 0.02); golpe(c, o, t, c.rng.range(70, 96), 0.1, 0.5 - i * 0.04); soplo(c, o, t, { color: 'brown', tipo: 'lowpass', f0: 1100, f1: 240, nivel: 0.5, dur: 0.1 }); if (i % 2) struckResonator(c.actx, c.bank, c.rng, t, [{ f: c.rng.range(420, 560), q: 10, g: 0.16, decay: 0.06 }], 0.005).connect(o); else yield; } }, 0.3],
  // un golpe contra la pared: ladrillo que se parte y cascotes que caen, sin el campanazo de la chapa
  pared: [5, 1.1, function* (c, o) { const e = eq(c, o, 70, [520, 4], [1500, 3]); golpe(c, o, T, 58, 0.16, 0.5); soplo(c, e, T, { color: 'pink', f0: 1900, f1: 420, q: 0.5, nivel: 1, ataque: 0.002, dur: 0.11 }); soplo(c, e, T + 0.03, { color: 'crackle', f0: 1400, f1: 700, q: 0.4, nivel: 0.55, ataque: 0.03, dur: 0.4 }); yield; for (let i = 0; i < 6; i++) struckResonator(c.actx, c.bank, c.rng, T + c.rng.range(0.1, 0.65), [{ f: c.rng.range(500, 1300), q: 7, g: c.rng.range(0.05, 0.14), decay: 0.03 }], 0.003).connect(e); }, 0.4],
  // se viene abajo: crujido, el peso que cae y el ripio que sigue corriendo
  derrumbe: [3, 2.6, function* (c, o) { const e = eq(c, o, 46, [380, 4], [1200, 4]); golpe(c, o, T, 46, 0.4, 0.5); soplo(c, e, T, { color: 'pink', f0: 1500, f1: 300, q: 0.5, nivel: 1.1, ataque: 0.01, dur: 0.3 }); for (let i = 0; i < 5; i++) { const t = T + 0.12 + i * 0.13 + c.rng.range(0, 0.07); golpe(c, o, t, c.rng.range(52, 84), 0.16, 0.34 - i * 0.04); soplo(c, e, t, { color: 'brown', tipo: 'lowpass', f0: 1500, f1: 260, nivel: 0.8 - i * 0.1, dur: 0.22 }); yield; } soplo(c, e, T + 0.2, { color: 'crackle', f0: 1500, f1: 620, q: 0.4, nivel: 0.7, ataque: 0.15, dur: 1.5 }); for (let i = 0; i < 14; i++) { if (i % 5 === 0) yield; struckResonator(c.actx, c.bank, c.rng, T + c.rng.range(0.25, 1.9), [{ f: c.rng.range(350, 1300), q: 7, g: c.rng.range(0.04, 0.16), decay: 0.04 }], 0.003).connect(e); } }, 0.6],
  // el Centro: revienta por partes durante un segundo, después todo junto, y el ruido se va rodando. Los tiempos son los de fx/base.js
  centro: [1, 9, function* (c, o) {
    const e = eq(c, o, 34, [220, 3], [900, 4]), larga = (id, t, g, r) => { const l = c.hechas[id], s = c.actx.createBufferSource(), v = gain(c.actx, g); s.buffer = l[c.rng.u32() % l.length]; s.playbackRate.value = r; series(s, v, e); s.start(t); };
    for (let i = 0; i < 7; i++) larga('explota', T + i * 0.145, 0.4 + i * 0.04, c.rng.range(0.95, 1.25)); yield; const b = T + 1.05;
    larga('explota', b, 1.7, 0.62); larga('explota', b + 0.02, 1.3, 0.82); golpe(c, o, b, 30, 1.6, 0.9); golpe(c, o, b, 52, 0.5, 0.7); soplo(c, e, b, { f0: 3000, f1: 160, q: 0.4, nivel: 2.6, ataque: 0.002, dur: 0.7 });
    soplo(c, e, b + 0.1, { color: 'brown', tipo: 'lowpass', f0: 900, f1: 90, nivel: 3, ataque: 0.2, dur: 4.6 }); yield; larga('derrumbe', b + 0.35, 0.9, 0.7); larga('derrumbe', b + 1.3, 0.6, 0.8); for (let i = 0; i < 6; i++) larga('explota', b + 0.6 + i * 0.42 + c.rng.range(0, 0.2), 0.3 - i * 0.03, c.rng.range(0.9, 1.2)); larga('derrumbe', b + 2.8, 0.4, 0.75);
  }, 0.9],
  // rondas
  r_tanque: { ronda: 3, hace: (c, o, d) => motor(c, eq(c, o, 75, [240, 5], [700, 5]), d, { f: 41, corte: 900, oruga: 15 }) },
  r_explorador: { ronda: 2.6, hace: (c, o, d) => motor(c, eq(c, o, 110, [420, 5], [1100, 4]), d, { f: 68, corte: 1500, silba: 860 }) },
  r_tropa: { ronda: 3.2, hace: function* (c, o, d) { for (let i = 0; i < d * 11; i++) { const t = c.rng.range(0, d - 0.1); soplo(c, o, t, { color: 'brown', tipo: 'lowpass', f0: 620, f1: 220, nivel: c.rng.range(0.1, 0.3), dur: 0.05 }); if (i % 3 === 0) soplo(c, o, t + 0.03, { color: 'crackle', f0: 2200, nivel: 0.06, dur: 0.05 }); else yield; } } },
  r_viento: { ronda: 9, hace: (c, sal, d) => { const o = eq(c, sal, 130); for (const [q, f, a, v] of [['brown', 260, 0.9, 0.11], ['pink', 620, 0.4, 0.17], ['pink', 1500, 0.1, 0.23]]) { const s = c.bank.source(q, c.rng, 0.7, true), bp = biquad(c.actx, 'bandpass', f, 0.6), g = gain(c.actx, a), l = osc(c.actx, 'sine', v), lg = gain(c.actx, a * 0.5), lf = gain(c.actx, f * 0.3); series(s, bp, g).connect(o); series(l, lg).connect(g.gain); series(l, lf).connect(bp.frequency); s.start(0, c.rng.range(0, 1)); l.start(0); } } },
  // interfaz
  boton: [1, 0.12, (c, o) => { nota(c, o, 0, { f: 1500, f1: 1100, nivel: 0.4, ataque: 0.001, dur: 0.03 }); soplo(c, o, 0, { f0: 3800, nivel: 0.2, dur: 0.012 }); }, 0],
  grupo: [1, 0.25, (c, o) => { nota(c, o, 0, { f: 880, nivel: 0.35, dur: 0.05 }); nota(c, o, 0.06, { f: 1320, nivel: 0.35, dur: 0.09 }); }, 0],
  error: [1, 0.3, (c, o) => { for (const t of [0, 0.09]) nota(c, o, t, { tipo: 'square', f: 196, f1: 175, nivel: 0.35, dur: 0.06, corte: 1500 }); }, 0],
  orden: [1, 0.2, (c, o) => { nota(c, o, 0, { f: 700, f1: 940, nivel: 0.36, dur: 0.07 }); }, 0],
  llega: [1, 0.35, (c, o) => { nota(c, o, 0, { tipo: 'sine', f: 990, nivel: 0.3, dur: 0.09 }); nota(c, o, 0.1, { tipo: 'sine', f: 742, nivel: 0.3, dur: 0.14 }); }, 0],
  galon: [1, 0.7, (c, o) => { [784, 988, 1175, 1568].forEach((f, i) => nota(c, o, i * 0.07, { f, nivel: 0.3, dur: i === 3 ? 0.35 : 0.1 })); }, 0.2],
  // te atacan: dos bocinazos cortos, el sonido que más tiene que atravesar la batalla
  atacan: [1, 0.95, (c, o) => { for (const t of [0, 0.3]) for (const f of [440, 554, 660]) nota(c, o, t, { tipo: 'sawtooth', f: f * 0.94, f1: f, nivel: 0.24, ataque: 0.012, dur: 0.2, corte: 2600 }); }, 0.15],
  perdida: [1, 0.8, (c, o) => { [[0, 392], [0.16, 311], [0.32, 233]].forEach(([t, f]) => nota(c, o, t, { tipo: 'triangle', f, nivel: 0.42, ataque: 0.01, dur: t > 0.3 ? 0.35 : 0.14 })); soplo(c, o, 0, { f0: 1800, f1: 700, nivel: 0.16, dur: 0.12 }); }, 0.2],
  // avisos de la base. Todos por debajo de 1,3 kHz y con ataque redondo menos los tres de alarma
  plata: [1, 0.35, (c, o) => { for (const [t, f] of [[0, 330], [0.1, 262]]) { nota(c, o, t, { tipo: 'sine', f, nivel: 0.42, dur: 0.09 }); nota(c, o, t, { f: f * 2, nivel: 0.1, dur: 0.04 }); } }, 0],
  cupo: [1, 0.35, (c, o) => { for (const t of [0, 0.12]) { nota(c, o, t, { tipo: 'sine', f: 294, nivel: 0.42, dur: 0.08 }); soplo(c, o, t, { color: 'brown', tipo: 'lowpass', f0: 800, f1: 300, nivel: 0.3, dur: 0.05 }); } }, 0],
  edificio: [1, 0.3, (c, o) => { golpe(c, o, 0, 120, 0.06, 0.4); struckResonator(c.actx, c.bank, c.rng, 0, [{ f: 430, q: 12, g: 0.3, decay: 0.08 }, { f: 1010, q: 14, g: 0.1, decay: 0.05 }], 0.004).connect(o); }, 0.1],
  levantado: [1, 0.7, (c, o) => { for (const [t, f] of [[0, 392], [0.11, 494], [0.22, 587]]) { nota(c, o, t, { f, nivel: 0.36, ataque: 0.004, dur: t > 0.2 ? 0.3 : 0.11 }); nota(c, o, t, { tipo: 'sine', f: f / 2, nivel: 0.2, dur: 0.12 }); } }, 0.2],
  lista: [1, 0.4, (c, o) => { for (const [t, f] of [[0, 440], [0.09, 587]]) nota(c, o, t, { f, nivel: 0.34, ataque: 0.008, dur: t ? 0.16 : 0.08, corte: 1800 }); }, 0.1],
  mejora: [1, 0.9, (c, o) => { [[0, 440], [0.1, 554], [0.2, 659], [0.32, 880]].forEach(([t, f]) => { nota(c, o, t, { f, nivel: 0.28, ataque: 0.01, dur: t > 0.3 ? 0.4 : 0.13 }); nota(c, o, t, { tipo: 'sine', f: f / 2, nivel: 0.18, ataque: 0.01, dur: 0.15 }); }); }, 0.3],
  // etapa nueva: metales que suben una quinta por vez sobre un golpe de bombo. Dura dos segundos y medio y pasa tres veces por batalla
  etapa: [1, 2.9, function* (c, o) { for (const [t, f] of [[0, 196], [0.24, 294], [0.48, 392], [0.78, 494]]) { const l = t > 0.7; golpe(c, o, t, l ? 46 : 62, l ? 0.7 : 0.18, l ? 0.5 : 0.28); for (const [m, n] of l ? [[1, 0.2], [1.19, 0.15], [1.5, 0.17], [0.5, 0.16], [2, 0.05]] : [[1, 0.24], [1.5, 0.1], [0.5, 0.12]]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: n, ataque: 0.03, dur: l ? 1.6 : 0.22, corte: l ? 1900 : 1500 }); yield; } }, 0.6],
  // le pegan a la base: tres campanazos roncos y seguidos; a los obreros: dos silbatos cortos, más chicos
  base: [1, 1.3, function* (c, o) { for (const t of [0, 0.24, 0.48]) { for (const [f, n] of [[262, 0.26], [370, 0.2], [525, 0.12]]) nota(c, o, t, { tipo: 'sawtooth', f: f * 1.02, f1: f, nivel: n, ataque: 0.006, dur: t > 0.4 ? 0.5 : 0.17, corte: 1900 }); golpe(c, o, t, 66, 0.12, 0.3); yield; } }, 0.3],
  obreros: [1, 0.8, (c, o) => { for (const t of [0, 0.2]) { nota(c, o, t, { f: 620, f1: 840, nivel: 0.34, ataque: 0.012, dur: 0.12 }); nota(c, o, t, { tipo: 'sine', f: 1240, f1: 1680, nivel: 0.08, ataque: 0.012, dur: 0.1 }); } }, 0.15],
  pueblo: [1, 1.4, function* (c, o) { for (const [t, f] of [[0, 330], [0.13, 440], [0.26, 554], [0.42, 659]]) { for (const [m, n] of [[1, 0.24], [0.5, 0.12]]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: n, ataque: 0.02, dur: t > 0.4 ? 0.7 : 0.14, corte: 2000 }); yield; } }, 0.4],
  perdido: [1, 1.4, function* (c, o) { for (const [t, f] of [[0, 440], [0.18, 392], [0.36, 294]]) { for (const [m, n] of [[1, 0.24], [0.5, 0.16]]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: n, ataque: 0.02, dur: t > 0.3 ? 0.7 : 0.17, corte: 1300 }); yield; } golpe(c, o, 0.36, 55, 0.4, 0.3); }, 0.4],
  // la campana de la base: bronce golpeado, con los parciales corridos que tiene una campana de verdad
  campana: [1, 3, function* (c, o) { for (const t of [0, 0.42, 0.84, 1.26]) { yield; for (const [m, n, d] of [[0.5, 0.2, 1.2], [1, 0.3, 0.9], [1.19, 0.17, 0.7], [1.5, 0.12, 0.5], [2, 0.14, 0.4], [2.74, 0.06, 0.2]]) nota(c, o, t, { tipo: 'sine', f: 415 * m, nivel: n, ataque: 0.003, dur: t > 1 ? d * 1.3 : d * 0.7 }); } }, 0.3],
  // corre la cuenta de los cinco pueblos: un latido grave y dos notas que no cierran
  dominio: [1, 2.4, (c, o) => { for (const t of [0, 0.2, 0.9, 1.1]) golpe(c, o, t, 50, 0.16, t % 0.9 < 0.1 ? 0.6 : 0.4); for (const [t, f] of [[0, 220], [0.9, 233]]) for (const [m, n] of [[1, 0.2], [1.5, 0.12], [0.5, 0.14]]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: n, ataque: 0.08, dur: 0.7, corte: 1100 }); }, 0.4],
  victoria: [1, 2.6, function* (c, o) { for (const [t, f] of [[0, 392], [0.18, 523], [0.36, 659], [0.62, 784]]) { for (const m of [1, 0.5, 1.5]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: m === 1 ? 0.24 : 0.1, ataque: 0.03, dur: t > 0.6 ? 1.5 : 0.26, corte: 2200 }); yield; } golpe(c, o, 0.62, 49, 0.7, 0.4); }, 0.6],
  derrota: [1, 2.6, function* (c, o) { for (const [t, f] of [[0, 392], [0.3, 349], [0.6, 311], [0.95, 262]]) { for (const m of [1, 0.5]) nota(c, o, t, { tipo: 'sawtooth', f: f * m, nivel: m === 1 ? 0.24 : 0.16, ataque: 0.05, dur: t > 0.9 ? 1.4 : 0.32, corte: 1300 }); yield; } golpe(c, o, 0.95, 41, 0.9, 0.4); }, 0.6],
};
/** Las que cada facción tiene a su manera: `fusil_XXX`, `ametralla_XXX`, `canon_XXX`, `cae_XXX` y `radio_XXX_orden_tipo`. */
export const ORDENES = ['elige', 'mover', 'atacar'], VOCES = ['fus', 'at', 'exp', 'tan'];
export function recetasDe(fac) {
  const { timbre, automata } = FACCIONES[fac], arma = (k) => afina(TIRO[timbre.tiro.de][k], timbre.tiro), R = {};
  // fusilería: cada evento es una ráfaga corta, igual que las tres trazas que se ven. Sin graves: los graves son del cañón
  for (const k of ['fusil', 'ametralla']) { const a = arma(k); R[`${k}_${fac}`] = [5, a.dur, function* (c, o) { const e = eq(c, o, a.hp, ...a.picos); for (let i = 0; i < a.n; i++) { tiro(c, e, T + i * a.paso + (a.corre ? c.rng.range(0, a.corre) : 0), a.p, a.lejos, 1 - i * a.baja); yield; } }, a.eco]; }
  const a = arma('canon'); R[`canon_${fac}`] = [4, a.dur, function* (c, o) { const e = eq(c, o, a.hp, ...a.picos); tiro(c, e, T, a.p, 7, 1, a.cae); yield; golpe(c, o, T, ...a.golpe); }, a.eco];
  // al autómata que cae se le oyen los fierros
  R[`cae_${fac}`] = automata ? [3, 0.7, (c, o) => { bodyFall(c.actx, c.bank, c.rng, { when: T, level: 0.7 }).node.connect(o); for (let i = 0; i < 4; i++) struckResonator(c.actx, c.bank, c.rng, T + i * c.rng.range(0.04, 0.09), [{ f: c.rng.range(700, 1500), q: 20, g: 0.16, decay: 0.09 }], 0.003).connect(o); nota(c, o, T, { tipo: 'square', f: 900, f1: 120, nivel: 0.07, dur: 0.3, corte: 2400 }); }, 0.15]
    : [3, 0.6, (c, o) => bodyFall(c.actx, c.bank, c.rng, { when: T }).node.connect(o), 0.1];
  for (const q of ORDENES) for (const t of VOCES) R[`radio_${fac}_${q}_${t}`] = [1, 0.55, (c, o) => radio(c, o, timbre, t, q), 0];
  return R;
}
/** Lo que suena con las reglas de cada una (`propio.sonidos`, en su archivo): datos, tocados con las mismas piezas que el resto. `propia_XXX_clave`. Sólo se fabrican con el modo. */
const PIEZAS = { soplo, nota, golpe: (c, o, t, { f, dur, nivel }) => golpe(c, o, t, f, dur, nivel), chapa: (c, o, t, { partes, roce = 0.004 }) => struckResonator(c.actx, c.bank, c.rng, t, partes, roce).connect(o) };
export const propiasDe = (fac) => Object.fromEntries(Object.entries(FACCIONES[fac].propio?.sonidos ?? {}).map(([k, s]) => [`propia_${fac}_${k}`, [1, s.dur, (c, o) => { for (const [q, t, d] of s.toca) PIEZAS[q](c, o, T + t, d); }, s.eco ?? 0]]));
/** La batalla de fondo: lo que no entra en los cupos se oye acá, lejos y junto. Se arma con las muestras ya hechas de los dos que pelean, apagadas por la distancia. */
const batalla = (facs) => ({ ronda: 7, hace: function* (c, o, d) {
  const lej = biquad(c.actx, 'lowpass', 1500, 0.5), gra = biquad(c.actx, 'lowpass', 520, 0.6), e = eq(c, o, 85, [700, 4]), A = facs[0], B = facs.at(-1); lej.connect(e); gra.connect(e);
  const larga = (id, t, g, r, a) => { const l = c.hechas[id]; if (!l) return; const s = c.actx.createBufferSource(), v = gain(c.actx, g); s.buffer = l[c.rng.u32() % l.length]; s.playbackRate.value = r; series(s, v, a); s.start(t); };   // si cambió el par mientras se hacía, faltan: ésta igual se tira
  for (let i = 0; i < d * 11; i++) { if (i % 16 === 0) yield; larga([`fusil_${A}`, `fusil_${B}`, `ametralla_${A}`, `ametralla_${B}`][i % 4], c.rng.range(0, d - 0.5), c.rng.range(0.15, 0.6), c.rng.range(0.7, 0.95), lej); }
  for (let i = 0; i < d * 1.6; i++) larga([`canon_${A}`, 'reviento', `canon_${B}`][i % 3], c.rng.range(0, d - 1.2), c.rng.range(0.6, 1.3), c.rng.range(0.6, 0.85), gra);
} });

/** Eco de campo abierto: un rebote lejano y una cola oscura. */
function eco(rate, rng) {
  const n = Math.floor(rate * 0.75), b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: rate }), d = b.getChannelData(0); let lp = 0;      // más largo no se oye (a los 0,75 s queda el 2 %) y armar el convolucionador sale en proporción
  for (let i = 0; i < n; i++) { const t = i / rate, k = 0.5 * Math.exp(-t * 3.2); lp += (rng.signed() - lp) * k; d[i] = lp * Math.exp(-t * 5.2) * Math.min(1, t * 60, (0.75 - t) * 12) * 1.4; }
  for (const [t, g] of [[0.071, 0.5], [0.118, 0.34], [0.19, 0.25]]) { const j = Math.floor(t * rate); for (let k = 0; k < 90; k++) d[j + k] += g * Math.exp(-k / 26); }
  let e = 0; for (const v of d) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e;   // energía 1: `eco` en cada receta es cuánto vuelve, y nunca tapa al golpe
  return b;
}
/* ---------- el horno ---------- */
const NODOS = ['createGain', 'createBiquadFilter', 'createOscillator', 'createBufferSource', 'createWaveShaper', 'createConvolver', 'createDelay', 'createStereoPanner'];
/** Milisegundos seguidos de hilo principal: pasado esto se le deja el lugar al dibujo y a los clics. Y segundos de muestras que esperan juntas su eco. */
const TANDA = 3, TANDA_ECO = 14;
let canal = null; const esperan = [], turno = () => new Promise((ok) => { if (!canal) { canal = new MessageChannel(); canal.port1.onmessage = () => esperan.shift()(); } esperan.push(ok); canal.port2.postMessage(0); });

/**
 * En qué orden salen. Primero lo que contesta un clic o una orden, después los avisos, el trabajo, una variante de cada tiro y cada golpe, y las rondas; las repeticiones, que sólo dan
 * variedad, al final. `r_batalla` y `centro` se arman con otras ya hechas.
 */
const FILA = (facs) => {
  const de = (...ks) => ks.flatMap((k) => facs.map((f) => `${k}_${f}`)), RADIOS = (que) => facs.flatMap((f) => ORDENES.flatMap((q) => que.map((t) => `radio_${f}_${q}_${t}`)));
  return ['boton', 'grupo', 'error', 'orden', ...RADIOS(['fus']), 'edificio', 'plata', 'cupo', 'lista', 'levantado', 'llega', 'atacan', 'base', 'obreros', 'perdida', ...RADIOS(['at', 'exp', 'tan']),
    'pala', 'martillo', 'bulto', 'cimiento', ...de('fusil', 'ametralla', 'canon'), 'reviento', 'chapazo', 'terrazo', 'cohete', 'pared', 'explota', ...de('cae'), 'ping', 'pica', 'derrumbe',
    'galon', 'mejora', 'campana', 'pueblo', 'perdido', 'etapa', 'r_viento', 'r_tropa', 'r_tanque', 'r_explorador', ...(facs.length ? ['r_batalla'] : []), 'dominio', 'centro', 'victoria', 'derrota'];
};
const NECESITA = (facs) => ({ centro: ['explota', 'derrumbe'], r_batalla: [...facs.flatMap((f) => [`fusil_${f}`, `ametralla_${f}`, `canon_${f}`]), 'reviento'] });

/**
 * `alHacer(id, muestras)` avisa cada vez que sale una variante (la lista es siempre la misma y crece). `listo` se cumple cuando no falta nada; `medida` guarda cuánto llevó.
 * El azar de cada variante sale de su nombre: da lo mismo en qué orden se hagan.
 * `propias`: además, lo que suena con las reglas de cada una. `facs`: las facciones que se van a oír. `cambia(facs)` las reemplaza en cualquier momento: tira lo de las que se van, fabrica sólo lo que falta y devuelve qué se tiró.
 */
export class Horno {
  constructor(rate, alHacer, facs = [], propias = false) {
    this.rate = rate; this.propias = propias; this.alHacer = alHacer; this.hechas = {}; this.medida = { tanda: 0, en: '', total: 0 }; this.secas = []; this.largo = 0; this.apuro = false; this.viejos = []; this.de = {}; this.R = {}; this.van = {}; this.anda = false;
    this.cambia(facs);
  }
  cambia(facs) {
    facs = [...new Set(facs)]; if (this.facs?.join() === facs.join()) return []; const antes = this.R; this.facs = facs;
    this.de = Object.fromEntries(facs.map((f) => [f, this.de[f] ?? { ...recetasDe(f), ...(this.propias ? propiasDe(f) : null) }])); this.R = Object.assign({}, RECETAS, ...Object.values(this.de), facs.length ? { r_batalla: batalla(facs) } : null); this.necesita = NECESITA(facs);
    const fuera = Object.keys(antes).filter((id) => antes[id] !== this.R[id]); for (const id of fuera) { delete this.hechas[id]; delete this.van[id]; } this.secas = this.secas.filter((q) => this.R[q.id] === q.r); this.largo = this.secas.reduce((a, q) => a + q.r[1], 0);
    // la fila de nuevo, sin lo que ya salió o está en el fuego (`van`: cuántas variantes se empezaron de cada una)
    const F = FILA(facs), n = (id) => (this.R[id].ronda ? 1 : this.R[id][0]); if (this.propias) F.splice(F.indexOf('edificio'), 0, ...Object.keys(this.R).filter((id) => id.startsWith('propia_'))); this.fila = []; for (let i = 0; i < 5; i++) for (const id of F) if (i < n(id) && i >= (this.van[id] ?? 0)) this.fila.push([id, i]);
    if (!this.anda && this.fila.length) this.listo = this._trabaja(); return fuera;
  }
  /** Adelanta una que hace falta ya. La que no está en la fila de siempre (lo del agua, que en un mapa seco no se hace nunca) entra recién acá. */
  pide(id) {
    for (const q of [id, ...(this.necesita[id] ?? [])]) { const k = this.fila.findIndex((f) => f[0] === q && !f[1]); if (k > 0) this.fila.unshift(...this.fila.splice(k, 1)); if (k >= 0) this.apuro = true; else if (this.R[q] && !this.van[q] && !this.fila.some((f) => f[0] === q)) { this.fila.unshift(...Array.from({ length: this.R[q].ronda ? 1 : this.R[q][0] }, (_, i) => [q, i])); this.apuro = true; } }
    if (!this.anda && this.fila.length) this.listo = this._trabaja();
  }

  /** Suelta el hilo si ya lo tuvo bastante; `ya`, siempre. */
  async _cede(ya) { const t = performance.now() - this._t0; if (t < TANDA && !ya) return; this._anota(t); await turno(); this._t0 = performance.now(); }
  _anota(t) { if (t > this.medida.tanda) { this.medida.tanda = t; this.medida.en = this._hace; } }
  _bufer(n, canales = 1) { return new AudioBuffer({ length: n, numberOfChannels: canales, sampleRate: this.rate }); }

  async _trabaja() {
    this.anda = true; const t = performance.now(); this._t0 = t; if (!this.ir) await this._ruido();
    while (this.fila.length || this.secas.length) {
      if (!this.fila.length) { await this._moja(); continue; }
      const [id, i] = this.fila.shift(), r = this.R[id], necesita = this.necesita; this.van[id] = i + 1; if (necesita[id] && this.secas.length) await this._moja();   // se hace con otras, que pueden estar esperando su eco
      this._hace = id; await this._cede(true);
      let q = 2100 + i * 7919; for (const c of id) q = Math.imul(q ^ c.charCodeAt(0), 16777619); const azar = new Rng(q >>> 0);
      if (r.ronda) { this._sale(id, await this._ronda(r, azar), r); continue; }
      const [, dur, hace, humedo] = r, b = await this._cuece(dur, (c, o) => hace(c, o, i), azar);
      if (!humedo) { await this._remata(b); this._sale(id, b, r); continue; }
      if (this.R[id] === r) { this.secas.push({ id, b, humedo, r }); this.largo += dur; } if (this.secas.length && (this.largo > TANDA_ECO || this.secas.length > 11 || !this.fila.length || this.apuro || this.necesita[this.fila[0][0]])) await this._moja();
    }
    this.anda = false; this.medida.total = performance.now() - t; this._barre(); return this.hechas;
  }
  /** Los ruidos de los que sale todo, y el eco. Quedan guardados (1,4 MB) para cuando cambie el rival. */
  async _ruido() {
    const R = this.rate, rng = new Rng(2100), bank = (this.bank = Object.assign(Object.create(NoiseBank.prototype), { actx: null, buffers: {} })); this._hace = 'ruido';
    // las muestras son de un solo canal: donde el banco del shooter lleva dos ruidos distintos acá va uno, a 0,707, que es lo que daban los dos juntos. Los granos sí se suman, que no es lo mismo
    for (const k of ['white', 'pink', 'brown', 'crackle']) {
      const n = Math.floor(R * 1.8), b = this._bufer(n), d = b.getChannelData(0), m = k === 'crackle' ? 4 : 1, p = Math.ceil(n / 2);
      if (m === 1) { await this._cede(true); fillNoise(d, k, rng); for (let i = 0; i < n; i++) d[i] *= Math.SQRT1_2; }
      else for (let q = 0; q < m; q++) { await this._cede(true); const e = new Float32Array(p), i0 = (q & 1) * p; fillNoise(e, k, rng); for (let i = 0; i < p && i0 + i < n; i++) d[i0 + i] += e[i] * 0.5; }
      bank.buffers[k] = b;
    }
    await this._cede(true); this.ir = eco(R, rng);
  }
  /**
   * Los nodos usados se guardan y se sueltan de a poco. Fabricar todo deja unos diez mil, y si se sueltan solos el navegador los barre juntos, en el hilo principal y en medio de la partida:
   * eran 25 ms de tirón. Así, en cada barrida hay los de unos segundos.
   */
  _barre() { const r = setInterval(() => { this.viejos.splice(0, 60); if (!this.viejos.length) clearInterval(r); }, 1000); }
  _sale(id, b, r) { if (this.R[id] !== r) return; const l = (this.hechas[id] ??= []); l.push(b); this.alHacer?.(id, l); }

  /**
   * El eco de varias muestras a la vez, puestas en fila en una sola cinta y separadas por lo que dura el rebote. Cada convolucionador cuesta 4 ms de hilo al armarlo y uno más cuando
   * el navegador lo barre: con uno por muestra, cada barrida juntaba cuarenta y trababa el dibujo de 50 a 90 ms.
   */
  async _moja() {
    const L = this.secas, R = this.rate, cola = this.ir.length; let n = 0; for (const q of L) { q.en = n; n += q.b.length + cola; } this.secas = []; this.largo = 0; this.apuro = false; this._hace = 'eco';
    const w = await this._cuece(n / R, function* (c, o) {
      const junta = gain(c.actx, 1); for (const q of L) { const s = c.actx.createBufferSource(); s.buffer = q.b; s.connect(junta); s.start(q.en / R); }
      yield true; const cv = c.actx.createConvolver(); cv.normalize = false; cv.buffer = c.ir; series(junta, cv).connect(o); yield true;
    }, null), W = w.getChannelData(0);
    for (const q of L) { const d = q.b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] += W[q.en + i] * q.humedo; await this._cede(); await this._remata(q.b); this._sale(q.id, q.b, q.r); }
  }

  /** Dibuja una muestra: `hace` arma los nodos (si es un generador, de a partes: `yield true` suelta el hilo sí o sí) y el resto lo cuece el navegador en otro hilo. */
  async _cuece(dur, hace, rng) {
    const a = new OfflineAudioContext(1, Math.ceil(dur * this.rate), this.rate), V = this.viejos; V.push(a);
    for (const k of NODOS) { const f = a[k]; a[k] = (...x) => { const n = f.apply(a, x); V.push(n); return n; }; }
    const out = gain(a, 1); out.connect(a.destination); this.bank.actx = a;
    const partes = hace({ actx: a, bank: this.bank, rng, hechas: this.hechas, ir: this.ir }, out); if (partes?.next) for (let p; !(p = partes.next()).done; ) await this._cede(p.value);
    await this._cede(); const p = a.startRendering(); this._anota(performance.now() - this._t0); const b = await p; this._t0 = performance.now(); return b;
  }
  async _ronda(r, rng) {
    const cola = 0.35, R = this.rate, b = await this._cuece(r.ronda + cola, (c, o) => r.hace(c, o, r.ronda + cola), rng), d = b.getChannelData(0), n = Math.floor(r.ronda * R), k = b.length - n, s = this._bufer(n), e = s.getChannelData(0);
    e.set(d.subarray(0, n)); for (let j = 0; j < k; j++) { const f = j / k; e[j] = d[j] * Math.sin(f * 1.5708) + d[n + j] * Math.cos(f * 1.5708); }   // la cola se funde con el principio: da la vuelta sin corte
    await this._empareja(e, 0.13); return s;
  }
  /** Apaga la punta y empareja el volumen. */
  async _remata(b) { const d = b.getChannelData(0), f = Math.min(d.length, Math.floor(this.rate * 0.06)); for (let k = 0; k < f; k++) d[d.length - 1 - k] *= k / f; await this._empareja(d, 0.22); }

  /**
   * Lleva la muestra a un volumen parejo: la ventana de 60 ms más fuerte queda en `meta`, sin pasar el pico de 0,97. Se mide
   * como oye el oído, casi sin contar lo de abajo de 250 Hz: si no, lo grave queda «fuerte» en el número y apagado en el parlante.
   */
  async _empareja(d, meta) {
    const w = Math.floor(this.rate * 0.06), k1 = Math.exp((-2 * Math.PI * 250) / this.rate), h = new Float32Array(d.length), T = 16384; let s = 0, m = 1e-9, p = 1e-9, lp = 0;
    for (let i0 = 0; i0 < d.length; i0 += T) { for (let i = i0, z = Math.min(d.length, i0 + T); i < z; i++) { lp = d[i] + (lp - d[i]) * k1; h[i] = d[i] - lp * 0.9; s += h[i] * h[i]; if (i >= w) s -= h[i - w] * h[i - w]; if (s > m) m = s; const a = Math.abs(d[i]); if (a > p) p = a; } await this._cede(); }
    const k = Math.min(meta / Math.sqrt(m / w), 0.97 / p); for (let i = 0; i < d.length; i++) d[i] *= k;
  }
}
