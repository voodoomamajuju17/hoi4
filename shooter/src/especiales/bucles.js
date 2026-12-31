import { clamp } from '../battle/noise.js';
import { aBloques } from '../audio/dsp.js';

/**
 * BUCLES — sonidos sostenidos de las armas especiales y los drones (motores, chorros, zumbidos). Igual que las cintas: se piden en cada cuadro con una
 * clave, y el que nadie pide se apaga solo. Una receta dice de qué está hecho:
 *   { ruido: { tipo: 'bandpass', f, q, g }, osc: [{ t: 'sawtooth', f, g }], lp: corte del paso bajo de los osciladores, am: { f, k } trémolo }
 */
let _buf = null;
const ruido = (ac) => { if (_buf) return _buf; const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (_buf = b); };

export class Bucles {
  constructor(audio) { this.a = audio; this.uso = new Map(); this.max = 7; }
  /** `nivel` 0..1, `dist` en metros (0: en la mano), `pan` -1..1, `f` multiplica las frecuencias. */
  poner(clave, R, nivel, { dist = 0, pan = 0, f = 1, lejos = 60 } = {}) {
    const A = this.a, ac = A.actx; if (!A.running || !ac) return; this._mismo(ac); const T = ac.currentTime, vol = nivel * (dist ? clamp(1 - dist / lejos, 0, 1) / (1 + dist * 0.07) : 1);
    let e = this.uso.get(clave); if (e && e.R !== R) { this._corta(clave, e); e = null; }
    if (!e) { if (vol < 0.01 || (dist && this.uso.size >= this.max)) return; e = this._arma(ac, R); this.uso.set(clave, e); }
    e.hasta = T + 0.16; const t = T + 0.05;
    e.g.gain.cancelScheduledValues(T); e.g.gain.setTargetAtTime(vol, T, 0.035); e.g.gain.setTargetAtTime(0, T + 0.18, 0.05); e.pan.pan.setTargetAtTime(clamp(pan, -0.85, 0.85), T, 0.05);
    for (const [p, base] of e.fs) p.linearRampToValueAtTime(base * f, t);
  }
  _arma(ac, R) {
    const g = ac.createGain(), pan = aBloques(ac.createStereoPanner(), 'pan'), fs = [], src = []; g.gain.value = 0; let sal = g;
    if (R.am) { const m = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); m.gain.value = 1 - R.am.k * 0.5; l.frequency.value = R.am.f; l.type = R.am.t ?? 'sine'; lg.gain.value = R.am.k * 0.5; l.connect(lg).connect(m.gain); m.connect(g); l.start(); src.push(l); fs.push([l.frequency, R.am.f]); sal = m; }
    for (const q of [R.ruido].flat()) if (q) { const n = ac.createBufferSource(), bf = aBloques(ac.createBiquadFilter(), 'frequency'), ng = ac.createGain(); n.buffer = ruido(ac); n.loop = true; n.loopStart = Math.random(); bf.type = q.tipo ?? 'bandpass'; bf.frequency.value = q.f; bf.Q.value = q.q ?? 0.7; ng.gain.value = q.g; n.connect(bf).connect(ng).connect(sal); n.start(0, Math.random()); src.push(n); fs.push([bf.frequency, q.f]); }
    if (R.osc) { const lp = aBloques(ac.createBiquadFilter(), 'frequency'); lp.type = 'lowpass'; lp.frequency.value = R.lp ?? 1400; lp.connect(sal); fs.push([lp.frequency, R.lp ?? 1400]); for (const o of R.osc) { const w = aBloques(ac.createOscillator(), 'frequency'), og = ac.createGain(); w.type = o.t ?? 'sawtooth'; w.frequency.value = o.f; og.gain.value = o.g; w.connect(og).connect(lp); w.start(); src.push(w); fs.push([w.frequency, o.f]); } }
    g.connect(pan).connect(this._salida(ac)); return { R, g, pan, fs, src, hasta: 0 };
  }
  _salida(ac) { return (this.out ??= (() => { const g = ac.createGain(); g.gain.value = 0.55; g.connect(this.a.mixer?.buses?.weapons?.input ?? this.a.mixer?.buses?.foley?.input ?? ac.destination); return g; })()); }
  _corta(k, e) { const T = this.a.actx.currentTime; e.g.gain.cancelScheduledValues(T); e.g.gain.setTargetAtTime(0, T, 0.05); for (const s of e.src) s.stop(T + 0.4); setTimeout(() => e.pan.disconnect(), 700); this.uso.delete(k); }
  /** Si el audio se armó de nuevo, lo que había quedó en el grafo viejo: se olvida. */
  _mismo(ac) { if (this.ac !== ac) { this.ac = ac; this.uso.clear(); this.out = null; } }
  barre(todo = false) { const ac = this.a.actx; if (!ac) return; this._mismo(ac); const T = ac.currentTime; for (const [k, e] of this.uso) if (todo || T > e.hasta) this._corta(k, e); }
}
