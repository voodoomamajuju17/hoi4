/** Banco de sonido: corre la misma clase Sonido adentro de un OfflineAudioContext y mide lo que sale. */
import { Sonido, suple } from '../../src/vista/sonido.js';
import { Horno } from '../../src/vista/son/recetas.js';
import { LISTA } from '../../src/facciones/index.js';
import { Falsa, az } from './falso.js';

/** Las dos que pelean en todo el banco; `timbres` recorre las diez. */
const FACS = LISTA.slice(0, 2), SUPLE = suple(FACS);
const RATE = 44100, DISPAROS = [['fusil', 'fusil_EFE'], ['fusil', 'fusil_ASC'], ['ametralla', 'ametralla_EFE'], ['ametralla', 'ametralla_ASC'], ['canon', 'canon_EFE'], ['canon', 'canon_ASC'], ['cohete', 'cohete'], ['reviento', 'reviento'], ['chapazo', 'chapazo'], ['terrazo', 'terrazo'], ['pared', 'pared'], ['explota', 'explota'], ['derrumbe', 'derrumbe'], ['centro', 'centro'], ['cae', 'cae_EFE'], ['cae', 'cae_ASC']]; let base = null;
const nuevo = async (ctx) => { const s = new Sonido({ ctx, hornear: false, facs: FACS }); s.M = base; s.arranca(); return s; };
const db = (v) => +(20 * Math.log10(Math.max(v, 1e-6))).toFixed(1);
const mide = (b, d = 0.5) => {
  const L = b.getChannelData(0), R = b.getChannelData(1), i0 = Math.floor(d * RATE), w = Math.floor(RATE * 0.4); let p = 0, s = 0, n = 0, corte = 0, m = 0, a = 0;
  for (let i = i0; i < L.length; i++) { const l = Math.abs(L[i]), r = Math.abs(R[i]), e = (L[i] ** 2 + R[i] ** 2) / 2; p = Math.max(p, l, r); if (l > 0.99 || r > 0.99) corte++; s += e; n++; a += e; if (n % w === 0) { m = Math.max(m, a / w); a = 0; } }
  return { pico: db(p), rms: db(Math.sqrt(s / n)), rms400ms: db(Math.sqrt(m)), cresta: +(db(p) - db(Math.sqrt(s / n))).toFixed(1), recortes: corte };
};
const wav = (b) => { const n = b.length, v = new DataView(new ArrayBuffer(44 + n * 4)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, b.getChannelData(c)[i])) * 32767, true); let s = ''; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };

/** Lo más fuerte en 400 ms, en dB: parecido a cómo lo juzga el oído. */
const fuerte = (d) => { const w = Math.floor(RATE * 0.4), h = Math.floor(RATE * 0.05); let m = 0; for (let i = 0; i < d.length; i += h) { let a = 0; for (let k = i; k < Math.min(d.length, i + w); k++) a += d[k] * d[k]; m = Math.max(m, a / w); } return db(Math.sqrt(m)); };
/** Qué parte de la energía está arriba de 2,5 kHz, en %. */
const agudo = (d) => { const k = Math.exp((-2 * Math.PI * 2500) / RATE); let a = 0, b = 0, y1 = 0, y2 = 0, x1 = 0, z1 = 0; for (const x of d) { const y = k * (y1 + x - x1); x1 = x; y1 = y; const z = k * (y2 + y - z1); z1 = y; y2 = z; a += z * z; b += x * x; } return +((100 * a) / (b || 1)).toFixed(1); };
/** Segundos hasta quedar 26 dB por debajo de lo más fuerte. */
const dura = (d) => { const w = Math.floor(RATE * 0.03), e = []; for (let i = 0; i + w <= d.length; i += w) { let a = 0; for (let k = i; k < i + w; k++) a += d[k] * d[k]; e.push(a / w); } const m = Math.max(...e); return +((e.findLastIndex((v) => v > m * 0.0025) * w) / RATE).toFixed(2); };

/** Corre `seg` segundos de partida de mentira; `arma(P)` la prepara y `hace(t, P, s)` agrega cosas. */
async function corre(seg, arma, { dist = 95, hace, dano = 0 } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seg * RATE), RATE), s = await nuevo(ctx), P = new Falsa(), cam = { foco: { x: 0, z: 0 }, dist, giro: Math.PI }; arma(P); let voces = 0, tiros = 0, largadas = 0; const oye = s._suena.bind(s); s._suena = (...a) => { const r = oye(...a); if (r) largadas++; return r; };
  const paso = (t) => { P.paso(0.05, dano); for (const e of P.eventos) { if (e.q === 'tiro') tiros++; s.evento(e, cam); } P.eventos.length = 0; s.actualiza(0.05, P, cam); hace?.(t, P, s); let v = 0; for (const f in s.voces) for (const w of s.voces[f]) if (w.fin > ctx.currentTime) v++; voces = Math.max(voces, v); };
  for (let t = 0; t < seg - 0.05; t += 0.05) ctx.suspend(t).then(() => { paso(t); ctx.resume(); });
  const b = await ctx.startRendering(); return { b, r: { ...mide(b), tirosPorSeg: Math.round(tiros / seg), vocesMax: voces, sonidosPorSeg: Math.round(largadas / seg) } };
}
const frente = (n, mezcla, ancho = 60) => (P) => { if (n === 1) { P.crea(0, mezcla(0), 0, -8, 0); P.crea(1, 'tan', 0, 10, Math.PI); P.cd[0] = 0.4; P.cd[1] = 1e9; return; } for (let b = 0; b < 2; b++) for (let i = 0; i < n / 2; i++) P.crea(b, mezcla(i), (az() - 0.5) * ancho, (b ? 1 : -1) * (8 + az() * 5), b ? Math.PI : 0); };
const MEZCLA = (i) => ['fus', 'fus', 'at', 'fus', 'exp', 'fus', 'tan', 'fus', 'at', 'tan'][i % 10];

window.S = {
  /** Fabrica todo y dice cuándo salió la primera de cada cosa. `desde`: el momento desde el que ningún disparo queda mudo (tiene lo suyo o un suplente). */
  async hornea() {
    const t = performance.now(), hecho = {}, s = new Sonido({ facs: FACS }), M = s.M, R = s.horno.R; let desde = -1, listos = 0; performance.mark('horno');
    s.M = new Proxy(M, { set: (o, k, v) => { const n = Math.round(performance.now() - t); hecho[k] ??= n; o[k] = v; if (desde < 0 && DISPAROS.every(([f, id]) => o[id] || SUPLE[f].some((q) => o[q]))) desde = n; return true; } });
    s.horno.pide('campana'); await s.listo; s.M = M; base = s.M; let seg = 0, n = 0; for (const q in base) for (const b of base[q]) { seg += b.duration; n++; } listos = Math.round(performance.now() - t);
    return { ms: listos, muestras: n, segundos: +seg.toFixed(1), megas: +(seg * RATE * 4 / 1e6).toFixed(1), desde, tanda: +s.horno.medida.tanda.toFixed(1), en: s.horno.medida.en, faltan: Object.keys(R).filter((k) => base[k]?.length !== (R[k].ronda ? 1 : R[k][0])), hecho };
  },
  /** Los tiros y la radio de cada facción, de a dos como en la partida: qué tan fuertes, qué tan agudos y cuánto duran. También dice qué quedó de la pareja anterior, que tiene que ser nada. */
  async timbres(facs = LISTA) {
    const r = {}, h = new Horno(RATE, null, []), queda = []; h.fila.length = 0;
    for (let i = 0; i < facs.length; i += 2) {
      const L = facs.slice(i, i + 2); h.cambia(L); h.fila = h.fila.filter(([id, n]) => !n && L.some((f) => id.includes(`_${f}`))); await h.listo; const sobra = Object.keys(h.hechas).filter((id) => LISTA.some((f) => !L.includes(f) && id.includes(`_${f}`))); if (sobra.length) queda.push(`${L}: ${sobra}`);
      for (const f of L) r[f] = Object.fromEntries(Object.entries(h.hechas).filter(([id]) => id.includes(`_${f}`)).map(([id, [b]]) => { const d = b.getChannelData(0); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); return [id.replace(`_${f}`, ''), { pico: db(p), fuerte: fuerte(d), agudo: agudo(d), dura: dura(d) }]; }));
    }
    return { r, queda };
  },
  /** El Centro se arma con otras dos: si ésas todavía esperan su eco y en el medio sale una seca, igual tiene que salir. */
  async apurado() { const h = new Horno(RATE); h.fila.splice(0, 1e9, ['explota', 0], ['derrumbe', 0], ['boton', 0], ['centro', 0]); try { await h.listo; return Object.keys(h.hechas).length === 4 ? '' : 'salieron ' + Object.keys(h.hechas); } catch (e) { return String(e); } },
  /** Con lo suyo todavía sin hacer, cada disparo y cada golpe tiene que sonar igual con lo que haya. Devuelve los que quedan mudos. */
  async mudos() { const r = []; for (const [f, id] of DISPAROS) { const s = await nuevo(new OfflineAudioContext(2, RATE, RATE)); s.M = { ...base }; delete s.M[id]; s.actualiza(0.1, null, { foco: { x: 0, z: 0 }, dist: 80, giro: Math.PI }); if (!s._suena(f, id, 0, 0)) r.push(id); } return r; },
  /** Cuántos golpes se despegan (suben 6 dB en 30 ms) y cuánto duran hasta caer 20 dB. */
  golpes(ids) { const r = {}; for (const q of ids) { const d = base[q][0].getChannelData(0), k = Math.floor(RATE * 0.006), e = []; let h = 0, x = 0; for (let i = 0; i + k < d.length; i += k) { let s = 0; for (let j = i; j < i + k; j++) { h = 0.965 * (h + d[j] - x); x = d[j]; s += h * h; } e.push(10 * Math.log10(s / k + 1e-9)); } const m = Math.max(...e); let n = 0, u = -9; e.forEach((v, i) => { const antes = Math.min(...e.slice(Math.max(0, i - 5), i), i ? 99 : -90); if (v > m - 12 && v - antes > 6 && i - u > 6) { n++; u = i; } }); r[q] = { golpes: n, cae20: +((e.findLastIndex((v) => v > m - 20) * k) / RATE).toFixed(2), env: e.slice(0, 60).map((v) => Math.round(v - m)).join(' ') }; } return r; },
  muestras() { const r = {}; for (const q in base) { const v = base[q].map((b) => { const d = b.getChannelData(0); let p = 0, s = 0, m = 0, a = 0; const w = Math.floor(RATE * 0.06); for (let i = 0; i < d.length; i++) { p = Math.max(p, Math.abs(d[i])); if (Number.isNaN(d[i])) p = NaN; a += d[i] ** 2; if (i % w === w - 1) { m = Math.max(m, a / w); a = 0; } } return [db(p), db(Math.sqrt(m))]; }); r[q] = v[0].join(' / '); } return r; },
  async armas(n, tipo, opt = {}) { const { b, r } = await corre(5, frente(n, tipo ? () => tipo : MEZCLA, Math.min(140, 20 + n)), opt); window.ult = b; return r; },
  async guion() {   // un minuto corto para escuchar: quietud, órdenes, una columna que llega y la batalla entera
    const { b, r } = await corre(24, (P) => { for (let i = 0; i < 6; i++) { const a = P.crea(0, 'tan', -30 + i * 8, -60, 0); P.va[a * 2 + 1] = -14; } for (let i = 0; i < 4; i++) { const a = P.crea(0, 'exp', -20 + i * 9, -70, 0); P.va[a * 2 + 1] = -10; } for (let i = 0; i < 40; i++) { const a = P.crea(0, i % 4 ? 'fus' : 'at', -40 + i * 2, -34, 0); P.va[a * 2 + 1] = -8 - (i % 3) * 2; } for (let i = 0; i < 50; i++) { const a = P.crea(1, MEZCLA(i), -45 + i * 1.8, 46, Math.PI); P.va[a * 2 + 1] = 12 + (i % 4) * 2; } }, { dano: 0.8, dist: 80, hace: (t, P, s) => { const en = (q) => Math.abs(t - q) < 0.02; if (en(0.6)) s.ui('elige', { fac: 'EFE', tipo: 'tan' }); if (en(1.2)) s.ui('mover', { fac: 'EFE', tipo: 'tan' }); if (en(2)) s.ui('elige', { fac: 'EFE', tipo: 'fus' }); if (en(2.6)) s.ui('atacar', { fac: 'EFE', tipo: 'fus' }); if (en(3.4)) s.ui('elige', { fac: 'ASC', tipo: 'exp' }); if (en(4)) s.ui('mover', { fac: 'ASC', tipo: 'exp' }); if (en(9)) s.aviso('atacan'); if (en(14)) s.aviso('perdida'); if (en(20)) s.ui('victoria'); } }); window.ult = b; return r;
  },
  /** Los avisos, uno por uno: qué tan fuertes salen, cuánta energía llevan arriba de 2,5 kHz (lo que cansa) y cuánto duran. */
  async uis() {
    const q = ['boton', 'elige', 'mover', 'atacar', 'parar', 'grupo', 'error', 'plata', 'cupo', 'edificio', 'levantado', 'lista', 'mejora', 'llega', 'galon', 'obreros', 'pueblo', 'perdido', 'campana', 'dominio', 'etapa', 'atacan', 'base', 'perdida', 'victoria', 'derrota'], cada = 3.2, ctx = new OfflineAudioContext(2, RATE * cada * q.length, RATE), s = await nuevo(ctx); q.forEach((n, i) => ctx.suspend(0.1 + i * cada).then(() => { s.ui(n); ctx.resume(); })); const b = await ctx.startRendering(); window.ult = b;
    const d = b.getChannelData(0); return Object.fromEntries(q.map((n, i) => { const i0 = Math.floor((0.1 + i * cada) * RATE), v = d.subarray(i0, i0 + Math.floor(3 * RATE)); let p = 0; for (const x of v) p = Math.max(p, Math.abs(x)); return [n, { pico: db(p), fuerte: fuerte(v), agudo: agudo(v), dura: dura(v) }]; }));
  },
  /** Cada sonido nuevo de la base, solo, a 80 m de cámara y en el centro. */
  async base() {
    const casos = { pala: { q: 'golpea', id: 0 }, martillo: { q: 'golpea', id: 1 }, bulto: { q: 'descarga', id: 0, k: 'c', n: 20, bando: 0 }, cimiento: { q: 'cimientos', id: 9, tipo: 'cuartel', bando: 0 }, 'cae depósito': { q: 'muere', tipo: 'deposito', bando: 0 }, 'cae nido': { q: 'muere', tipo: 'nido', bando: 0 }, 'cae fábrica': { q: 'muere', tipo: 'fabrica', bando: 0 }, 'cae Centro': { q: 'muere', tipo: 'centro', bando: 0 }, 'cae un tanque': { q: 'muere', tipo: 'tan', bando: 0 }, 'cañón a la pared': { q: 'tiro', de: 2, a: 5, arma: 'perforante', vuela: 0.2 }, 'artillería a la pared': { q: 'tiro', de: 3, a: 5, arma: 'explosivo', vuela: 0.8 }, 'bestia a la pared': { q: 'tiro', de: 4, a: 5, arma: 'demoledor', vuela: 0.2 } }, r = {}, P = { bandos: [{ fac: 'EFE' }, { fac: 'ASC' }], tipo: [6, 6, 3, 4, 7, 12], bando: [0, 0, 1, 1, 1, 0], oficio: [1, 2, 0, 0, 0, 0], campoDe_: [0, -1, -1, -1, -1, -1], campos: [{ k: 'c' }], vivo: [], x: [], z: [], vel: [], tope: 0 };
    for (const n in casos) { const ctx = new OfflineAudioContext(2, RATE * 9, RATE), s = await nuevo(ctx), azar = Math.random; s.P = P; s.capas = Object.fromEntries(Object.entries(s.capas).map(([k, c]) => { c.g.disconnect(); return [k, c]; })); ctx.suspend(0.1).then(() => { Math.random = () => 0.5; s.evento({ x: 3, z: 0, x0: -8, z0: 0, x1: 3, z1: 0, ...casos[n] }, { foco: { x: 0, z: 0 }, dist: 80, giro: Math.PI }); Math.random = azar; ctx.resume(); }); const b = await ctx.startRendering(), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i]), Math.abs(b.getChannelData(1)[i])); r[n] = { pico: db(p), fuerte: fuerte(d), agudo: agudo(d), dura: dura(d) }; }
    return r;
  },
  /**
   * Medio minuto de una base tranquila: 20 obreros golpeando y descargando, algo que sale cada tanto, una obra. Es lo que se oye casi toda la partida.
   * Con `solo` se apaga el viento, para medir el trabajo aparte.
   */
  async faena(solo = false, dist = 80) {
    const ctx = new OfflineAudioContext(2, RATE * 30, RATE), s = await nuevo(ctx), n = 20, P = { bandos: [{ fac: 'EFE' }, { fac: 'ASC' }], tipo: Array(n).fill(6), bando: Array(n).fill(0), oficio: Array.from({ length: n }, (_, i) => (i < 15 ? 1 : 2)), campoDe_: Array.from({ length: n }, (_, i) => i % 3), campos: [{ k: 'c' }, { k: 'h' }, { k: 'l' }], vivo: Array(n).fill(1), x: Array.from({ length: n }, (_, i) => Math.sin(i * 2.4) * 34), z: Array.from({ length: n }, (_, i) => Math.cos(i * 2.4) * 34), vel: Array(n).fill(0), tope: n }, cam = { foco: { x: 0, z: 0 }, dist, giro: Math.PI }; s.P = P; if (solo) s.capas.r_viento.g.disconnect(); let k = 0;
    for (let t = 0.1; t < 29.9; t += 0.05) { const j = k++; ctx.suspend(t).then(() => { for (let i = 0; i < n; i++) { if ((j + i * 7) % 20 === 0) s.evento({ q: 'golpea', id: i, x: P.x[i], z: P.z[i] }, cam); if (i < 15 && (j + i * 31) % 480 === 0) s.evento({ q: 'descarga', id: i, k: 'c', n: 20, x: 9, z: 0, bando: 0 }, cam); } if (j % 160 === 40) s.evento({ q: 'sale', tipo: 'fus', bando: 0 }, cam); if (j === 300) s.evento({ q: 'levantado', bando: 0 }, cam); s.actualiza(0.05, P, cam); ctx.resume(); }); }
    const b = await ctx.startRendering(); window.ult = b; return { ...mide(b), agudo: agudo(b.getChannelData(0)) };
  },
  wav: () => wav(window.ult),
};
window.listo = true;
