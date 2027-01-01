/**
 * El sonido de la batalla, oído desde donde mira la cámara. Las muestras se fabrican solas al construir (ver
 * son/recetas.js); acá se decide qué suena, cuánto y desde dónde.
 *
 *   const sonido = new Sonido();            // empieza a fabricar las muestras, sin pedir permiso: en un segundo hay una de cada cosa y en unos cuantos, todas las variantes
 *   sonido.facciones(['FCU', 'NRE']);       // quiénes pelean: fabrica sus tiros y sus radios, y tira los de las que se fueron
 *   boton.onclick = () => sonido.arranca(); // el navegador sólo deja sonar desde un clic
 *   for (const e of P.eventos) sonido.evento(e, camara);
 *   sonido.actualiza(dt, P, camara, seleccion);   // cada cuadro: motores, viento y batalla de fondo
 *   sonido.ui('mover');                     // contesta la tropa elegida, con el tono de su bando y tipo
 *   sonido.propio('XXX', 'prende', x, z);   // lo de las reglas de una facción, donde pasa; sólo si se hizo con `propias`
 *   sonido.no(P.no);                        // por qué no se pudo: falta plata, falta lugar o no va
 *
 * Con muchas armas a la vez cada familia tiene su cupo: suena lo más cercano, y lo que sobra alimenta un fondo de
 * batalla. Así 400 armas crecen en densidad y no en volumen.
 */
import { TIPOS, PROYECTIL, F } from '../nucleo/datos.js';
import { SUYAS, conSuyas, suCampo, comoQuien } from './suyas.js';
import { seLoVe } from '../nucleo/escondite.js';
import { FACCIONES } from '../facciones/index.js';
import { limiterCurve } from '../../../shooter/src/audio/dsp.js';
import { Horno } from './son/recetas.js';
export { FRASES, frase } from './son/frases.js';

/** cupo: voces a la vez · cada: segundos entre dos arranques · db: nivel · junta: a partir de cuántas en medio segundo empieza a agacharse */
const FAMILIAS = {
  fusil: { cupo: 9, cada: 0.026, db: -12, junta: 5 }, ametralla: { cupo: 7, cada: 0.034, db: -11.5, junta: 4 }, canon: { cupo: 6, cada: 0.045, db: -4, junta: 3 },
  cohete: { cupo: 5, cada: 0.06, db: -9, junta: 3 }, reviento: { cupo: 5, cada: 0.05, db: -6.5, junta: 3 }, chapazo: { cupo: 5, cada: 0.05, db: -9, junta: 3 }, terrazo: { cupo: 4, cada: 0.06, db: -10, junta: 3 },
  // el trabajo: muy bajo y sólo de cerca (`desde`), para que la base se oiga viva sin que nadie la escuche. El bulto, además, espaciado: con treinta obreros de a poca carga hay dos o tres descargas por segundo, y tiene que oírse una cada tanto y no una ametralladora
  pala: { cupo: 2, cada: 0.2, db: -29, junta: 1, desde: 0.5 }, martillo: { cupo: 3, cada: 0.17, db: -29, junta: 1, desde: 0.5 }, bulto: { cupo: 1, cada: 1.3, db: -30, junta: 1, desde: 0.5 }, cimiento: { cupo: 2, cada: 0.4, db: -15, junta: 2 },
  pared: { cupo: 5, cada: 0.06, db: -11, junta: 3 }, derrumbe: { cupo: 3, cada: 0.2, db: -3, junta: 2 }, centro: { cupo: 1, cada: 1, db: 5, junta: 9 },
  // lo del agua: el que entra o sale del mar y el barco que se va a pique. Bajo: cruzan de a muchos
  chapuzon: { cupo: 3, cada: 0.18, db: -16, junta: 2 }, torpedo: { cupo: 3, cada: 0.12, db: -13, junta: 2 }, sonar: { cupo: 1, cada: 0.9, db: -13, junta: 1 },
  ping: { cupo: 4, cada: 0.08, db: -21, junta: 3 }, pica: { cupo: 3, cada: 0.1, db: -23, junta: 3 }, explota: { cupo: 5, cada: 0.07, db: 0, junta: 2 }, cae: { cupo: 3, cada: 0.12, db: -19, junta: 2 },
};
/** Con qué suena una familia mientras lo suyo se está fabricando: lo primero que haya. */
const GOLPES = ['chapazo', 'terrazo', 'pared', 'reviento', 'explota'];
export const suple = (facs, de = (...ks) => ks.flatMap((k) => facs.map((f) => `${k}_${f}`)), TIROS = de('fusil', 'ametralla'), CANON = de('canon')) => ({
  fusil: TIROS, ametralla: TIROS, canon: [...CANON, 'reviento', 'explota'], cohete: ['reviento', ...CANON, 'explota'], reviento: ['explota', 'terrazo', ...CANON], chapazo: GOLPES, terrazo: GOLPES, pared: GOLPES,
  explota: ['reviento', ...CANON], derrumbe: ['explota', 'reviento', 'pared'], centro: ['explota', 'derrumbe', 'reviento'], cae: de('cae'),
});
const CAPAS = { r_viento: -28, r_batalla: -5, r_tanque: -18, r_explorador: -20, r_tropa: -27 };      // rondas y su nivel a pleno
/** Cada cuántos segundos, como mínimo, se repite cada aviso. */
const AVISOS = { atacan: 9, perdida: 2.5, llega: 4, nohaypaso: 1, base: 12, obreros: 12, cupo: 20, plata: 0.8, agotado: 6, sintrabajo: 20, lista: 5, levantado: 2.5, mejora: 1, etapa: 1, pueblo: 1, perdido: 1, dominio: 8, campana: 1.5 };
/** Los que se pisan entre sí: si acaba de sonar uno, el que sigue se calla. */
const ALARMA = new Set(['atacan', 'perdida', 'base', 'obreros']);
/** Los que bajan un poco la batalla mientras suenan. */
const MANDA = new Set(['atacan', 'perdida', 'victoria', 'derrota', 'base', 'etapa', 'perdido', 'dominio', 'campana']);
const ALIAS = {
  seleccionar: 'elige', seleccion: 'elige', clic: 'boton', click: 'boton', nohaypaso: 'error', ataque: 'atacar', alerta: 'atacan', gana: 'victoria', pierde: 'derrota', avanzar: 'atacar', parar: 'orden', guardia: 'orden', dispersar: 'orden',
  juntar: 'mover', ayudar: 'mover', ocupar: 'mover', salir: 'mover', girar: 'orden', construir: 'orden', reunion: 'orden', demoler: 'orden', producir: 'boton', cancelar: 'boton', encarga: 'boton', propio: 'orden', trueque: 'grupo', sale: 'lista', agotado: 'llega', sintrabajo: 'llega', c: 'plata', h: 'plata', l: 'plata',
};
const UI_DB = { boton: -20, grupo: -15, error: -15, orden: -15, llega: -17, galon: -13, atacan: -8, perdida: -9, victoria: -6, derrota: -6, radio: -11, plata: -14, cupo: -14, edificio: -16, levantado: -15, lista: -18, mejora: -13, etapa: -7, base: -8, obreros: -11, pueblo: -10, perdido: -9, campana: -11, dominio: -8 };
/** Con qué radio habla cada tipo, y a qué velocidad: el obrero es un fusilero más finito; la bestia, un tanque más lento. */
const RADIO = { fus: ['fus', 1], at: ['at', 1], aer: ['at', 1.05], exp: ['exp', 1], tan: ['tan', 1], art: ['tan', 1.1], nav: ['exp', 0.9], obr: ['fus', 1.18], bes: ['tan', 0.8], age: ['exp', 1.08], car: ['exp', 0.86], bar: ['tan', 0.92], arp: ['tan', 0.95], esc: ['exp', 0.95], sub: ['at', 0.9], cru: ['tan', 0.88] };
conSuyas(RADIO, 'radio');   // las de una sola facción, lo que diga cada una (suyas.js) o como la que se le parece
/** Con qué motor suena cada uno: 0, el del tanque; 4, el del explorador; 8, pasos. */
const MOTOR = TIPOS.map((t) => (['tan', 'art', 'bes', 'bar', 'arp', 'esc', 'sub', 'cru'].includes(SUYAS.includes(t) ? suCampo(t, 'motor') : t) ? 0 : ['exp', 'nav'].includes(SUYAS.includes(t) ? suCampo(t, 'motor') ?? comoQuien(t) : t) ? 4 : 8));
const dB = (v) => 10 ** (v / 20), lim = (v, a, b) => Math.min(b, Math.max(a, v)), az = (a, b) => a + (b - a) * Math.random();

export class Sonido {
  constructor({ ctx = null, bando = 0, hornear = true, facs = [], propias = false } = {}) {
    this.ctx = ctx; this.bando = bando; this.ojo = bando; this.P = null; this.seleccion = null; this.M = {}; this._v = 0.8; this._oido = { x: 0, z: 0, dist: 95, rx: 1, rz: 0 };
    this._sobra = 0; this._tic = 0; this._avisos = {}; this._armado = false; this._ultUi = -1; this._ultQ = ''; this._ultBala = new Map();
this.horno = hornear && globalThis.OfflineAudioContext ? new Horno(44100, (id, l) => { this.M[id] = l; if (id.startsWith('r_')) this._ronda(id); }, facs, propias) : null; this.facs = [...facs]; this.suple = suple(this.facs);
  }
  /** Se cumple cuando no falta fabricar nada. */
  get listo() { return this.horno?.listo.catch((e) => console.warn('Sin sonido:', e)) ?? Promise.resolve(); }
  /** Quiénes pelean. Lo de las que se van se suelta entero: muestras, rondas y lo que estuviera sonando. */
  facciones(facs) {
    this.facs = [...facs]; this.suple = suple(this.facs); const calla = (o) => { if (!o?.src) return; try { o.src.stop(); } catch { /* ya había terminado */ } o.src.disconnect(); o.src = null; o.fin = 0; }, fuera = this.horno?.cambia(facs) ?? []; if (!fuera.length) return;
    for (const id of fuera) { delete this.M[id]; calla(this.capas?.[id]); } for (const f in this.voces) for (const v of this.voces[f]) calla(v);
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
    if (!this._armado) return false; const l = this.M[id] ?? this._falta(id, this.suple[f]); if (!l) return false;
    const F = FAMILIAS[f], V = this.voces[f], t = this.ctx.currentTime, cerca = this._cerca(x, z), sobra = F.desde ? 0 : cerca;   // lo que no entra alimenta el fondo de batalla, menos el trabajo: una base con mucha gente no puede sonar a pelea
    V.densa = V.densa * Math.exp((V.ult - t) * 2) + 1; V.ult = t;
    if (cerca < (F.desde ?? 0.035)) return false;
    // lo que cae junto se reparte: nunca dos arranques pegados, que suenan a uno solo y más fuerte
    let cu = t + en + 0.004; if (cu < V.prox) cu = V.prox; if (cu - t - en > 0.14) { this._sobra += sobra; return false; }
    const vale = cerca * dB(F.db + db) * Math.max(0.66, (1 + V.densa / F.junta) ** -0.2); let v = null, menos = null;
    for (const w of V) { if (w.fin <= t) { v = w; break; } if (!menos || w.vale < menos.vale) menos = w; }
    if (!v) { if (menos.vale > vale * 0.72) { this._sobra += sobra; return false; } v = menos; }
    const g = v.nivel.gain;
    if (v.fin > t) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.004); cu = Math.max(cu, t + 0.02); try { v.src.stop(cu); } catch { /* ya había terminado */ } }
    V.prox = cu + F.cada * az(0.7, 1.4);
    const s = this.ctx.createBufferSource(), o = this._oido; V.i = (V.i + 1 + (Math.random() * (l.length - 1) | 0)) % l.length; s.buffer = l[V.i]; const r = (s.playbackRate.value = tono * az(0.94, 1.06)); s.connect(v.fil); s.start(cu);
    const d = Math.hypot(x - o.x, z - o.z); v.fil.frequency.setValueAtTime(lim(17000 / (1 + d / 75 + o.dist / 170), 900, 16000), cu); v.pan.pan.setValueAtTime(this._lado(x, z), cu); g.setValueAtTime(vale, cu);
    v.src = s; v.vale = vale; v.fin = cu + l[V.i].duration / r; this._sobra += sobra * 0.12; return true;
  }

  /** Todavía no está hecha: se adelanta en la cola y, mientras, va la primera de `suple` que haya. */
  _falta(id, suple = []) { this.horno?.pide(id); return this.M[suple.find((q) => this.M[q])]; }

  /* ---------- eventos del núcleo ---------- */
  evento(e, camara) {
    if (!this._armado) return; this._escucha(camara); const P = this.P;
    if (e.q === 'tiro') { const suya = P && suCampo(TIPOS[P.tipo[e.de]], 'tiro'); if (suya === 'propio') return;
      const tipo = P ? TIPOS[P.tipo[e.de]] : this._adivina(e), fac = P?.bandos?.[P.bando[e.de]]?.fac ?? this.facs[0], T = e.vuela > 0 ? e.vuela : Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / (PROYECTIL[e.arma]?.v ?? 200);
      const ta = P && e.a >= 0 ? P.tipo[e.a] : -1, casa = ta >= 0 && F.edif[ta] === 1, chapa = ta >= 0 ? !F.inf[ta] : e.arma !== 'bala', golpe = casa ? 'pared' : chapa ? 'chapazo' : 'terrazo';
      if (e.arma === 'torpedo') {                                                                           // el que no se ve no se oye salir; lo que pega, sí
        if (P && seLoVe(P, this.ojo, e.de)) this._suena('torpedo', 'torpedo', e.x0, e.z0); this._suena('explota', 'explota', e.x1, e.z1, { en: T, db: -5, tono: 0.86 }); this._suena('chapuzon', 'chapuzon', e.x1, e.z1, { en: T + 0.12, tono: 0.7, db: 4 }); return; }
      if (e.arma === 'bala' || e.arma === 'cubierta' || e.arma === 'antiaereo') { if (tipo === 'aer') { this._suena('cohete', 'cohete', e.x0, e.z0, { tono: 1.15 }); this._suena('reviento', 'reviento', e.x1, e.z1, { en: T, tono: 1.2, db: -4 }); return; } const f = tipo === 'fus' || tipo === 'con' || suya === 'fusil' ? 'fusil' : 'ametralla', b = chapa && !casa ? 'ping' : 'pica'; this._suena(f, `${f}_${fac}`, e.x0, e.z0); if (Math.random() < 0.4) this._suena(b, b, e.x1, e.z1, { en: T }); }
      else if (e.arma === 'cohete') { this._suena('cohete', 'cohete', e.x0, e.z0); this._suena('reviento', 'reviento', e.x1, e.z1, { en: T }); if (casa) this._suena('pared', 'pared', e.x1, e.z1, { en: T + 0.03, db: -5 }); }
      else if (e.arma === 'explosivo' || e.arma === 'naval' || e.arma === 'demoledor') {                                       // artillería, Centro y bestia: salen más graves que un tanque y lo que llega revienta
        const bes = e.arma === 'demoledor'; this._suena('canon', `canon_${fac}`, e.x0, e.z0, { tono: bes ? 0.62 : 0.76, db: bes ? 2.5 : 0 }); this._suena('reviento', 'reviento', e.x1, e.z1, { en: T, tono: 0.78, db: 1 }); this._suena(casa ? 'pared' : 'terrazo', casa ? 'pared' : 'terrazo', e.x1, e.z1, { en: T + 0.02, tono: 0.85 }); }
      else { this._suena('canon', `canon_${fac}`, e.x0, e.z0, tipo === 'fortin' ? { tono: 0.6, db: 3 } : { tono: tipo === 'canon' ? 0.86 : 1 }); this._suena(golpe, golpe, e.x1, e.z1, { en: T }); }
    } else if (e.q === 'muere') {
      const k = typeof e.tipo === 'number' ? e.tipo : TIPOS.indexOf(e.tipo), t = TIPOS[k], fac = P?.bandos?.[e.bando]?.fac ?? this.facs[0];
      if (e.seVa || (e.propio && !F.edif[k])) return; if (F.edif[k]) this._cae(t, e.x, e.z); else if (t === 'nav') { this._suena('explota', 'explota', e.x, e.z, { db: -6, tono: 1.25 }); this._suena('explota', 'explota', e.x, e.z, { en: 1.34, tono: 0.95 }); }     // revienta arriba y otra vez cuando toca el piso
      else if (F.inf[k]) this._suena('cae', `cae_${fac}`, e.x, e.z); else this._suena('explota', 'explota', e.x, e.z, t === 'exp' || SUYAS.includes(t) ? { db: -3, tono: 1.16 } : t === 'bes' ? { db: 2, tono: 0.72 } : {});
      if (F.red?.[k] === 2) this._suena('chapuzon', 'chapuzon', e.x, e.z, { en: 0.45, tono: 0.72, db: 2 });                                        // un barco: después del estallido, el agua que cae
    } else if (e.q === 'flota') { if (P && Math.random() < 0.6) this._suena('chapuzon', 'chapuzon', P.x[e.id], P.z[e.id], { tono: az(0.92, 1.18), db: e.si ? -5 : -9 }); }   // entra al agua o sale: no todos, que cruzan de a muchos
    else if (e.q === 'golpe' && e.arma === 'embiste') { const casa = P && e.a >= 0 && F.edif[P.tipo[e.a]] === 1, k = Math.min(1, e.v / 8); this._suena(casa ? 'pared' : 'chapazo', casa ? 'pared' : 'chapazo', e.x, e.z, { tono: 0.72, db: 1 + 4 * k }); this._suena('terrazo', 'terrazo', e.x, e.z, { en: 0.02, tono: 0.7, db: 2 * k }); }   // una embestida
    else if (e.q === 'avista') { if (P && e.si && e.bando !== this.ojo) this._suena('sonar', 'sonar', P.x[e.id], P.z[e.id]); }   // apareció uno que estaba escondido
    else if (e.q === 'golpea') { const j = P?.campoDe_?.[e.id], q = P?.oficio?.[e.id] === 2 || P?.encima?.[e.id] || P?.campos?.[j]?.k === 'h' ? 'martillo' : 'pala'; if (Math.random() < 0.7) this._suena(q, q, e.x, e.z, { tono: az(0.9, 1.1), db: az(-3, 0) }); }
    else if (e.q === 'descarga') { if (e.bando === this.bando) this._suena('bulto', 'bulto', e.x, e.z, { tono: az(0.92, 1.08) }); }
    else if (e.q === 'cimientos') this._suena('cimiento', 'cimiento', e.x, e.z);
    else if (e.q === 'levantado') { if (e.bando === this.bando) this.aviso('levantado'); }
    else if (e.q === 'sale') { if (e.bando === this.bando) { if (e.tipo === 'bes') this.aviso('mejora'); else if (e.tipo === 'obr') this.aviso('lista', 9, -6); else this.aviso('lista'); } }   // obreros salen toda la partida: apenas se oyen
    else if (e.q === 'muda') { if (e.bando === this.bando) this.aviso('mejora'); }
    else if (e.q === 'etapa' || e.q === 'mejora') { if (e.bando === this.bando) this.aviso(e.q); }
    else if (e.q === 'pueblo') { if (e.bando === this.bando) this.aviso('pueblo'); else if (e.antes === this.bando) this.aviso('perdido'); }
    else if (e.q === 'aviso') { if (e.bando === this.bando && !e.visto) this.aviso(e.corta ? 'llega' : e.clase); }
    else if (e.q === 'galon') { if (P?.bando?.[e.id] === this.bando) this.aviso('galon', 3); }
  }
  /** Un edificio que se viene abajo. El Centro se oye desde cualquier lado: con él se termina la batalla. */
  _cae(t, x, z) {
    if (t === 'centro') { const o = this._oido, d = Math.hypot(x - o.x, z - o.z), k = Math.min(1, 45 / (d + 1)); this._suena('centro', 'centro', o.x + (x - o.x) * k, o.z + (z - o.z) * k); return; }
    const g = F.radio[TIPOS.indexOf(t)], def = t === 'nido' || t === 'canon' || t === 'anti' || t === 'bunker' || t === 'caida'; if (t === 'barricada') return this._suena('pared', 'pared', x, z); this._suena('derrumbe', 'derrumbe', x, z, { db: g > 7 ? -1.5 : -3, tono: g > 7 ? 0.8 : g > 5 ? 0.92 : 1.1 }); if (g > 7 || def || t === 'arsenal') this._suena('explota', 'explota', x, z, { db: def ? -5 : -4, tono: def ? 1.05 : 0.86 });
  }
  /** Sin la partida a mano: quien tira balas dos veces en medio segundo es un explorador. */
  _adivina(e) { const t = this.ctx.currentTime, a = this._ultBala.get(e.de) ?? -9; this._ultBala.set(e.de, t); return e.arma === 'bala' && t - a < 0.5 ? 'exp' : 'fus'; }
  /** Aviso con espera propia, para que una emboscada no sea una sirena. */
  aviso(clase, cada = AVISOS[clase] ?? 2, db = 0) { if (!this._armado) return; const t = this.ctx.currentTime; if (t - (this._avisos[clase] ?? -99) < cada) return; this._avisos[clase] = t; if (ALARMA.has(clase) && t - (this._ultAviso ?? -9) < 1.5) return; this.ui(clase, null, db); }
  /** Una orden que no se pudo, con la clave de `P.no`: falta plata, falta lugar para la gente, o cualquier otra cosa. */
  no(por) { this.ui(por === 'c' || por === 'h' || por === 'l' ? 'plata' : por === 'cupo' ? 'cupo' : 'error'); }

  /* ---------- interfaz y radio ---------- */
  /**
   * elige, mover, atacar, avanzar, parar, guardia, dispersar, juntar, ayudar, construir, reunion, producir, cancelar, trueque, campana, demoler, boton, grupo, error, plata, cupo, edificio,
   * llega, galon, atacan, perdida, base, obreros, levantado, lista, mejora, etapa, pueblo, perdido, dominio, victoria, derrota. Con un edificio elegido, `elige` suena a edificio.
   * Las órdenes suenan con la voz de radio de lo elegido; `de` = { fac, tipo } la fija a mano.
   */
  ui(nombre, de = null, db = 0) {
    if (!this._armado) return; const t = this.ctx.currentTime; let q = ALIAS[nombre] ?? nombre; if (q === 'elige' && !de && this.seleccion?.edificio >= 0) q = 'edificio'; if (q === this._ultQ && t - this._ultUi < 0.05) return; this._ultQ = q; this._ultUi = t;
    if (nombre === 'alerta' && t - (this._ultAviso ?? -9) < 1.5) return; if (AVISOS[q]) { this._avisos[q] = t; if (ALARMA.has(q)) this._ultAviso = t; }   // el tablero y el núcleo avisan lo mismo: suena una vez
    const radio = q === 'elige' || q === 'mover' || q === 'atacar'; let id = q, tono = 1;
    if (radio) { const w = de ?? this._elegida(), [v, k] = RADIO[w.tipo] ?? RADIO.fus; tono = k; id = `radio_${w.fac ?? this.facs[0]}_${q}_${v}`; }
    const b = (this.M[id] ?? this._falta(id, ['boton']))?.[0]; if (!b) return;
    // la radio es una sola: la respuesta nueva corta la anterior
    if (radio && this._radio) { const r = this._radio; r.g.gain.setTargetAtTime(0, t, 0.006); r.s.stop(t + 0.04); this._radio = null; }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = radio ? tono : q === 'victoria' || q === 'derrota' || q === 'etapa' ? 1 : az(0.985, 1.015); g.gain.value = dB(radio ? UI_DB.radio : (UI_DB[q] ?? -15) + db); s.connect(g); g.connect(this.interfaz); s.start(t); s.onended = () => g.disconnect(); if (radio) this._radio = { s, g };
    if (MANDA.has(q)) { const a = this.agacha.gain; if (!this._pausa) { a.cancelScheduledValues(t); a.setTargetAtTime(0.55, t, 0.03); a.setTargetAtTime(1, t + b.duration * 0.8, 0.25); } }
  }
  /** Lo que suena con las reglas de esa facción (`propio.sonidos`). Es una señal para los dos: viene del lugar, y desde lejos baja pero no se pierde. */
  propio(fac, clave, x, z) {
    const id = `propia_${fac}_${clave}`, t = this.ctx?.currentTime ?? 0, b = this._armado && (this.M[id] ?? this._falta(id))?.[0]; if (!b || t - (this._avisos[id] ?? -9) < 0.6) return; this._avisos[id] = t; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    s.buffer = b; g.gain.value = dB(FACCIONES[fac].propio.sonidos[clave].db ?? -14) * lim(this._cerca(x, z), 0.4, 1); pan.pan.value = this._lado(x, z); s.connect(g); g.connect(pan); pan.connect(this.interfaz); s.start(t); s.onended = () => pan.disconnect();
  }
  /** El tipo que más hay en lo elegido. */
  _elegida() {
    const P = this.P, ids = this.seleccion?.ids; if (!P || !ids) return { fac: this.facs[0], tipo: 'fus' };
    const n = new Uint16Array(TIPOS.length); let m = 0; for (const i of ids) if (++n[P.tipo[i]] > n[m]) m = P.tipo[i];
    return { fac: P.bandos?.[this.bando]?.fac ?? this.facs[0], tipo: TIPOS[m] };
  }

  /* ---------- lo continuo ---------- */
  actualiza(dt, P, camara, seleccion) {
    if (P) this.P = P; if (seleccion) this.seleccion = seleccion; if (!this._armado) return; this._escucha(camara);
    if (this.P && this._mar !== this.P) { this._mar = this.P; if (this.P.mapa?.agua) for (const id of ['chapuzon', 'torpedo', 'sonar']) this.horno?.pide(id); }   // lo del agua se fabrica sólo donde hay agua, una vez por partida
    this._sobra *= Math.exp(-dt * 1.6); if ((this._tic -= dt) > 0) return; this._tic = 0.09;
    const t = this.ctx.currentTime, o = this._oido, alto = lim((o.dist - 35) / 125, 0, 1), pon = (q, v, pan = 0, tono = 1) => { const c = this.capas[q]; c.g.gain.setTargetAtTime(v * dB(CAPAS[q]), t, 0.18); c.pan.pan.setTargetAtTime(pan, t, 0.2); c.src?.playbackRate.setTargetAtTime(tono, t, 0.25); };
    const fondo = lim(Math.log2(1 + this._sobra * 0.22) / 5.2, 0, 1); pon('r_batalla', fondo);
    pon('r_viento', (0.55 + 0.45 * alto) * (0.8 + 0.2 * Math.sin(t * 0.23) + 0.12 * Math.sin(t * 0.61)) * (1 - fondo * 0.6));
    // motores: suma de energía de lo que se oye, así diez tanques no son diez veces uno
    const S = this._suma ??= new Float64Array(12); S.fill(0); const p = this.P; if (!p?.vivo) return;
    for (let i = 0, n = p.tope ?? p.vivo.length; i < n; i++) {
      const k = p.tipo[i]; if (!p.vivo[i] || F.edif[k] || p.oficio?.[i] === 5 || !seLoVe(p, this.ojo, i)) continue; const c = MOTOR[k], v = lim(p.vel[i] / (F.v[k] || 6), 0, 1); if (c === 8 && v < 0.1) continue;
      const g = this._cerca(p.x[i], p.z[i]) * (k === 6 ? v * 0.4 : c === 8 ? v : 0.16 + 0.84 * v) * (k === 7 ? 1.6 : 1), e = g * g; if (e < 0.001) continue; S[c] += e; S[c + 1] += e * this._lado(p.x[i], p.z[i]); S[c + 2] += e * v;
    }
    const capa = (q, c, r) => { const e = S[c], n = Math.sqrt(e); pon(q, n / (1 + n * 0.32), e > 0 ? S[c + 1] / e : 0, e > 0 ? r + 0.3 * (S[c + 2] / e) : r); };
    capa('r_tanque', 0, 0.8); capa('r_explorador', 4, 0.78); capa('r_tropa', 8, 0.85);
  }
}
