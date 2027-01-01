/**
 * Radar en canvas 2D. Arriba del radar es adelante de la cámara, para que «a la derecha» quiera decir lo mismo en los dos lados.
 * Con base se ven también los campos (del color de lo que dan), los edificios (cuadrados, de su tamaño) y los pueblos (rombos), y los lugares que se ocupan (casitas).
 * El color va por dueño y no por facción: lo tuyo verde y lo del otro rojo, juegues con quien juegues (se comparte con las barras y los aros: vista/fx/bandos.js).
 * Y como el tono solo no alcanza para quien no separa rojo de verde, lo ajeno lleva siempre filo claro: su tropa son triángulos con filo, sus edificios y pueblos, rojos con marco claro. Lo tuyo es liso.
 * Clic y arrastre para ir; clic derecho manda (con Mayús, a la cola); con A apretada antes, el clic izquierdo también manda.
 */
import { TIPOS, F, LADO, CELDA, BARRICADA } from '../nucleo/datos.js';
import { MARCA, FILO, TONO, TINTE, deQuien, marcaDe } from '../vista/fx/bandos.js';
import { tineMar } from './radarmar.js';
const CLARO = TONO.claro, NADIE = MARCA.nadie, CADA = 1 / 15, CAMPO = { c: '#e3bd55', h: '#d07a45', l: '#69dcf2' }, CERCA = 9, FORTIN = TIPOS.indexOf('fortin');   // CERCA: metros de más para acertarle a un campo con un clic en el radar

const PINTADOS = new WeakMap();                         // el dibujo del campo se hace una vez por mapa

export class Radar {
  /** `vistas`: lo propio de las facciones (vista/propio/todas.js), o null. */
  constructor(canvas, { P, mapa, camara, seleccion, entrada, vistas = null }) {
    Object.assign(this, { canvas, P, mapa, camara, seleccion, entrada, vistas }); this.g = canvas.getContext('2d'); this.destellos = []; this.t = 0; this.falta = 0; this.lleva = false;
    this.fondo = PINTADOS.get(mapa) ?? pinta(mapa); PINTADOS.set(mapa, this.fondo); this.quita = [];
    const on = (o, e, f) => { o.addEventListener(e, f); this.quita.push(() => o.removeEventListener(e, f)); };
    on(canvas, 'pointerdown', (e) => {
      e.preventDefault(); const p = this.entrada.alMar?.(this.mundo(e), CERCA) ?? this.mundo(e); if (e.button === 2) { if (this.entrada.modo === 'propio') return void this.entrada._modo(null); if (this.seleccion.n && !this.entrada.propio?.clicEn(p, CERCA)) this.entrada.apunta(null, p.x, p.z, -1, e.shiftKey, this.entrada.campoEn(p.x, p.z, CERCA)); return; } if (e.button !== 0) return;
      if (this.entrada.modo === 'construir' || this.entrada.modo === 'propio') return void this.entrada.va(p.x, p.z);
      if (this.entrada.modo === 'reunion') { this.entrada.reune(p.x, p.z, this.entrada.campoEn(p.x, p.z, CERCA)); this.entrada._modo(null); return; }
      if (this.entrada.modo) { this.entrada.apunta(this.entrada.modo, p.x, p.z, -1, e.shiftKey); if (!e.shiftKey) this.entrada._modo(null); return; }
      this.lleva = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* el puntero ya no está */ } this.entrada.va(p.x, p.z); this.falta = 0;
    });
    on(canvas, 'pointermove', (e) => { if (!this.lleva) return; if (e.pointerType === 'mouse' && !(e.buttons & 1)) { this.lleva = false; return; } const p = this.mundo(e); this.entrada.va(p.x, p.z); this.falta = 0; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, n, () => { this.lleva = false; });
  }

  /** Rumbo de la cámara y píxeles por metro para que el campo entre justo, esté como esté girado. El rumbo es el de la cámara y no el que va de un punto del suelo a otro: con un arroyo o una loma en el medio ése se tuerce, y el mismo clic llevaba a otro lado. */
  _ejes() {
    const w = this.canvas.width, h = this.canvas.height, g = this.camara.giro; let x = -Math.cos(g), z = Math.sin(g); if (Math.abs(x) < 1e-3) x = 0; if (Math.abs(z) < 1e-3) z = 0;
    this.e = { rx: x, rz: z, ax: z, az: -x, k: Math.min(w, h) / (2 * this.mapa.medio * (Math.abs(x) + Math.abs(z))) * 0.985, w, h }; return this.e;
  }
  px(x, z) { const e = this.e; return [e.w / 2 + (x * e.rx + z * e.rz) * e.k, e.h / 2 - (x * e.ax + z * e.az) * e.k]; }
  mundo(ev) {
    const r = this.canvas.getBoundingClientRect(), e = this.e ?? this._ejes(), u = ((ev.clientX - r.left) / r.width * e.w - e.w / 2) / e.k, v = -((ev.clientY - r.top) / r.height * e.h - e.h / 2) / e.k, m = this.mapa.medio - 2, c = (n) => Math.max(-m, Math.min(m, n));
    return { x: c(u * e.rx + v * e.ax), z: c(u * e.rz + v * e.az) };
  }
  /** Ondas donde pasó algo, durante `dura` segundos. */
  destello(x, z, color = MARCA.ajeno, dura = 2.4) { const d = this.destellos.find((o) => Math.hypot(o.x - x, o.z - z) < 25 && this.t - o.t < 1.5); if (d) return; this.destellos.push({ x, z, color, t: this.t, dura }); if (this.destellos.length > 12) this.destellos.shift(); }

  actualiza(dt) {
    this.t += dt; this.falta -= dt; if (this.falta > 0) return; this.falta = CADA;
    const c = this.canvas, d = Math.min(2, globalThis.devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const e = this._ejes(), g = this.g, m = this.mapa.medio, P = this.P, s = Math.max(2, Math.round(W / 105)); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0f07'; g.fillRect(0, 0, W, H);
    g.setTransform(e.k * e.rx, -e.k * e.ax, e.k * e.rz, -e.k * e.az, W / 2, H / 2); g.imageSmoothingEnabled = true; const b = this.fondo.m; g.drawImage(this.fondo.c, -b, -b, 2 * b, 2 * b); g.setTransform(1, 0, 0, 1, 0, 0);
    if (P.modo === 'base') this._base(d); if (this.vistas) this._propio(d);
    const yo = Math.max(0, this.seleccion.bando);
    for (const cual of [0, 1, 2]) {                                            // propias, enemigas y arriba de todo lo elegido
      g.fillStyle = cual === 2 ? CLARO : cual ? MARCA.ajeno : MARCA.propio; g.strokeStyle = FILO; g.lineWidth = 2.6 * d; g.lineJoin = 'round'; if (cual === 1) g.beginPath();
      for (let i = 0; i < P.tope; i++) {
        if (!P.vivo[i] || F.edif[P.tipo[i]] || P.oficio?.[i] === 3 || (P.oficio?.[i] === 5 && !P.encima?.[i]) || !this.seleccion.ve(i)) continue; const mia = P.bando[i] === yo, el = this.seleccion.ids.has(i); if (cual !== (el ? 2 : mia ? 0 : 1)) continue;
        const [x, y] = this.px(P.x[i], P.z[i]), a = P.tipo[i] > 1 ? s + 1 : s; if (cual !== 1) { g.fillRect(Math.round(x - a / 2), Math.round(y - a / 2), a, a); continue; }
        const r = a / 2 + 1.2 * d; g.moveTo(x, y - r * 1.1); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.closePath();
      }
      if (cual === 1) { g.stroke(); g.fill(); }                               // un solo contorno para todos: un montón se ve como una mancha con filo y no como una sopa de rayitas
    }
    this.destellos = this.destellos.filter((o) => this.t - o.t < o.dura);
    for (const o of this.destellos) { const f = ((this.t - o.t) * 1.25) % 1, [x, y] = this.px(o.x, o.z); g.strokeStyle = o.color; g.globalAlpha = 1 - f; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, (2 + f * 15) * d, 0, 6.29); g.stroke(); } g.globalAlpha = 1;
    const v = this.camara.vista()?.filter(Boolean); if (v?.length > 2) {
      const p = v.map((q) => this.px(q.x, q.z)), cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length; p.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
      g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.lineWidth = 3.2 * d; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke(); g.lineWidth = 1.4 * d; g.strokeStyle = '#eaffd8'; g.stroke();
    }
  }
  /** Mientras se apunta algo que no se puede hacer cerca de la base del otro, los dos círculos: el suyo, que es donde yo no puedo, y el mío, apagado. Y siempre, dónde hay que entrarle a cada uno. */
  _propio(d) {
    const P = this.P, g = this.g, yo = Math.max(0, this.seleccion.bando), R = this.vistas.cerca; if (R) for (const b of [yo, 1 - yo]) { const B = P.mapa.bases[b], [x, y] = this.px(B.x, B.z); g.beginPath(); g.arc(x, y, R * this.e.k, 0, 6.29); g.setLineDash([4 * d, 3 * d]); g.lineWidth = 1.5 * d; g.strokeStyle = b === yo ? MARCA.propio : MARCA.ajeno; g.globalAlpha = b === yo ? 0.4 : 1; g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
    for (const b of [0, 1]) for (const m of P.mal[b]) { const [x, y] = this.px(m.x, m.z), r = (4.5 + 1.5 * Math.sin(this.t * 5)) * d; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.lineWidth = 3.4 * d; g.strokeStyle = 'rgba(6,10,4,.85)'; g.stroke(); g.lineWidth = 1.8 * d; g.strokeStyle = b === yo ? MARCA.ajeno : MARCA.propio; g.stroke(); }
    const L = (this.lapiz ??= this._lapiz()); L.d = d; for (const v of this.vistas.v) v?.radar(L);
  }
  /** Con lo que la Vista de una facción pinta en el radar, en metros del campo: `linea([[x, z], …], { color, raya })` y `punto(x, z, { color, r })`, con `r` en píxeles. Los colores, los de piezas.js. */
  _lapiz() {
    const g = this.g, R = this, tinta = (c) => TINTE[c] ?? TINTE.ambar, dos = (color, ancho, f) => { g.lineWidth = ancho + 1.6 * f.d; g.strokeStyle = 'rgba(6,10,4,.8)'; g.stroke(); g.lineWidth = ancho; g.strokeStyle = color; g.stroke(); };
    return { d: 1,
      linea(L, { color, raya = false } = {}) { if (L.length < 2) return; if (raya) g.setLineDash([3 * this.d, 2.4 * this.d]); g.beginPath(); L.forEach(([x, z], k) => g[k ? 'lineTo' : 'moveTo'](...R.px(x, z))); dos(tinta(color), 1.3 * this.d, this); g.setLineDash([]); },
      punto(x, z, { color, r = 2.6 } = {}) { const [u, v] = R.px(x, z); g.beginPath(); g.arc(u, v, r * this.d, 0, 6.29); g.fillStyle = 'rgba(6,10,4,.55)'; g.fill(); dos(tinta(color), 1.4 * this.d, this); },
    };
  }
  /** Lo que no se mueve. Los edificios van a escala; un campo gastado se achica. */
  _base(d) {
    const P = this.P, g = this.g, k = this.e.k, yo = Math.max(0, this.seleccion.bando), color = (b) => marcaDe(b, yo), ajena = (b) => deQuien(b, yo) === 'ajeno';
    for (const c of P.campos) if (c.q > 0 && !(c.huerta >= 0)) { const [x, y] = this.px(c.x, c.z); g.fillStyle = CAMPO[c.k]; g.globalAlpha = 0.95; g.beginPath(); g.arc(x, y, Math.max(1.6 * d, c.r * k * (0.45 + 0.55 * Math.sqrt(c.q / (c.max || c.q)))), 0, 6.29); g.fill(); } g.globalAlpha = 1;
    for (const c of P.mares ?? []) if (c.q > 0) { const [x, y] = this.px(c.x, c.z); g.fillStyle = CAMPO[c.k]; g.globalAlpha = 0.95; g.beginPath(); g.arc(x, y, Math.max(1.6 * d, c.r * k * (0.45 + 0.55 * Math.sqrt(c.q / c.max))), 0, 6.29); g.fill(); g.lineWidth = d; g.strokeStyle = 'rgba(6,10,4,.7)'; g.stroke(); } g.globalAlpha = 1;   // los del mar, con un filo oscuro: sobre el agua clara el color solo se pierde
    for (const b of [1 - yo, yo]) for (const i of P.edis[b]) { if (P.pueblos.includes(i) || (P.escondidos && !this.seleccion.ve(i))) continue; const [x, y] = this.px(P.x[i], P.z[i]), a = Math.max(3 * d, LADO[TIPOS[P.tipo[i]]] * CELDA * k); g.fillStyle = b === yo ? 'rgba(6,10,4,.8)' : FILO; g.fillRect(x - a / 2 - d, y - a / 2 - d, a + 2 * d, a + 2 * d); if (b !== yo) { g.fillStyle = '#1a0805'; g.fillRect(x - a / 2, y - a / 2, a, a); } g.fillStyle = this.seleccion.ids.has(i) ? CLARO : color(b); g.globalAlpha = P.obra[i] < 1 ? 0.45 : 1; g.fillRect(x - a / 2, y - a / 2, a, a); g.globalAlpha = 1; }
    for (const b of [1 - yo, yo]) for (const i of P.vallas?.[b] ?? []) { const [x, y] = this.px(P.x[i], P.z[i]), m = BARRICADA.largo / 2 * k; g.beginPath(); g.moveTo(x - P.cos[i] * m, y + P.sen[i] * m); g.lineTo(x + P.cos[i] * m, y - P.sen[i] * m); g.lineWidth = 3.4 * d; g.strokeStyle = b === yo ? 'rgba(6,10,4,.8)' : FILO; g.stroke(); g.lineWidth = 1.8 * d; g.strokeStyle = color(b); g.stroke(); }
    // los lugares que se ocupan: casitas huecas mientras no hay nadie, llenas y del color de quien las tiene
    for (const i of P.sitios ?? []) { const b = P.bando[i], [x, y] = this.px(P.x[i], P.z[i]), a = (P.tipo[i] === FORTIN ? 4.4 : 3.2) * d; g.beginPath(); g.moveTo(x - a, y + a); g.lineTo(x - a, y - a * 0.2); g.lineTo(x, y - a * 1.15); g.lineTo(x + a, y - a * 0.2); g.lineTo(x + a, y + a); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.6 * d; g.strokeStyle = ajena(b) ? FILO : 'rgba(6,10,4,.85)'; g.stroke(); g.fillStyle = b === 2 ? 'rgba(20,28,14,.9)' : color(b); g.fill(); if (b === 2) { g.lineWidth = 1.2 * d; g.strokeStyle = NADIE; g.stroke(); } }
    for (const i of P.pueblos) { const [x, y] = this.px(P.x[i], P.z[i]), a = 5 * d; g.beginPath(); g.moveTo(x, y - a); g.lineTo(x + a, y); g.lineTo(x, y + a); g.lineTo(x - a, y); g.closePath(); g.lineWidth = 2.4 * d; g.strokeStyle = 'rgba(6,10,4,.85)'; g.stroke(); if (P.bando[i] === 2) { g.fillStyle = 'rgba(20,28,14,.9)'; g.fill(); g.lineWidth = 1.3 * d; g.strokeStyle = NADIE; g.stroke(); } else { g.fillStyle = color(P.bando[i]); g.fill(); if (ajena(P.bando[i])) { g.lineWidth = 1.3 * d; g.strokeStyle = FILO; g.stroke(); } } if (P.toma?.[i] > 0 && P.bando[i] === 2) { g.fillStyle = color(P.tomaDe[i]); g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(this.t * 4)); g.beginPath(); if (ajena(P.tomaDe[i])) { g.moveTo(x, y - 2.6 * d); g.lineTo(x + 2.6 * d, y + 2 * d); g.lineTo(x - 2.6 * d, y + 2 * d); } else g.arc(x, y, 2.2 * d, 0, 6.29); g.fill(); g.globalAlpha = 1; } }
  }
  suelta() { this.quita.forEach((f) => f()); }
}

/** El campo visto desde arriba, una sola vez: relieve con luz de costado, monte, agua, caminos y casas. x a la derecha, z hacia abajo. */
function pinta(mapa) {
  const L = 400, juega = mapa.medio, m = Math.max(juega, mapa.borde ?? 0), c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d'), im = g.createImageData(L, L), H = new Float32Array((L + 1) ** 2), k = (2 * m) / L; let lo = 1e9, hi = -1e9;
  for (let j = 0; j <= L; j++) for (let i = 0; i <= L; i++) { const h = mapa.alto(-m + i * k, -m + j * k); H[j * (L + 1) + i] = h; lo = Math.min(lo, h); hi = Math.max(hi, h); }
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const o = j * (L + 1) + i, fuera = Math.max(Math.abs((i + 0.5) * k - m), Math.abs((j + 0.5) * k - m)) > juega, h = (H[o] - lo) / (hi - lo || 1), l = Math.max(-0.5, Math.min(0.7, ((H[o] - H[o + 1]) + (H[o] - H[o + L + 1])) / k * 1.5)), ci = Math.floor((i * k - m + juega) / mapa.celda), cj = Math.floor((j * k - m + juega) / mapa.celda), p = fuera ? 0 : (mapa.paso?.[cj * mapa.n + ci] ?? 0), b = (0.72 + h * 0.5) * (1 + l) * (p === 2 ? 0.55 : p === 1 ? 0.78 : 1), q = (j * L + i) * 4;
    im.data[q] = 62 * b; im.data[q + 1] = 82 * b; im.data[q + 2] = 40 * b; im.data[q + 3] = 255;
  }
  tineMar(im, L, m, mapa); g.putImageData(im, 0, 0); g.setTransform(1 / k, 0, 0, 1 / k, L / 2, L / 2);
  for (const t of mapa.trigo ?? []) { g.save(); g.translate(t.x, t.z); g.rotate(-t.giro); g.fillStyle = 'rgba(190,170,80,.5)'; g.fillRect(-t.ancho / 2, -t.largo / 2, t.ancho, t.largo); g.restore(); }
  g.fillStyle = 'rgba(22,40,16,.75)'; for (const a of mapa.arboles ?? []) { g.beginPath(); g.arc(a.x, a.z, 1.9 * (a.esc ?? 1), 0, 6.29); g.fill(); }
  const via = (v, ancho, color) => { if (!v?.length) return; g.beginPath(); v.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.lineWidth = ancho; g.strokeStyle = color; g.stroke(); }, cada = (v, a, co) => { if (Array.isArray(v) && v.length) (Array.isArray(v[0]) ? v : [v]).forEach((x) => via(x, a, co)); };
  cada(mapa.arroyo, 9, 'rgba(120,140,140,.55)'); cada(mapa.vias, 3, 'rgba(30,30,24,.9)'); g.lineJoin = 'round'; cada(mapa.caminos, 7, 'rgba(168,150,108,.85)');
  for (const a of mapa.casas ?? []) { g.save(); g.translate(a.x, a.z); g.rotate(-a.giro); g.fillStyle = '#14180f'; g.fillRect(-a.ancho / 2 - 1.5, -a.largo / 2 - 1.5, a.ancho + 3, a.largo + 3); g.fillStyle = '#c9c4a8'; g.fillRect(-a.ancho / 2, -a.largo / 2, a.ancho, a.largo); g.restore(); }
  // lo de afuera del campo queda a media luz, con el límite marcado
  g.fillStyle = 'rgba(8,12,5,.62)'; g.beginPath(); g.rect(-m, -m, 2 * m, 2 * m); g.rect(-juega, -juega, 2 * juega, 2 * juega); g.fill('evenodd'); g.strokeStyle = 'rgba(140,255,74,.28)'; g.lineWidth = 2.5; g.strokeRect(-juega, -juega, 2 * juega, 2 * juega);
  return { c, m };
}
