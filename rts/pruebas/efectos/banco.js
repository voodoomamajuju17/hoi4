/** Banco de efectos: arma escenas, corre el tiempo a mano y deja capturar. Lo maneja captura.cjs. */
import { Efectos } from '../../src/vista/efectos.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { suelo } from 'suelo';                          // el terreno de verdad si está; si no, un pasto (lo resuelve captura.cjs)
import { Falsa, Cajas, az } from './falso.js';

const lienzo = document.querySelector('canvas'), mapa = estepa(1), m = new Motor(lienzo, { calidad: 'media', escalaAuto: false }); let P, u, fx, cam = new Camara(m, mapa); suelo(m, mapa);
const limpia = () => { P = new Falsa(); if (u) { [...u.m, u.t].forEach((x) => m.escena.remove(x)); fx.capas.forEach((c) => m.escena.remove(c.malla)); } u = new Cajas(m, P, mapa); fx = new Efectos(m, P, u, mapa); };
const dibuja = () => { u.actualiza(); m.cuadro(); };
let ms = 0, cuadros = 0;
window.B = {
  corre(seg, { pelea = true, dano = 1, dt = 1 / 60 } = {}) {
    let j = 0; for (let t = 0; t < seg - 1e-6; t += dt) { j += dt; if (j >= 0.05) { j -= 0.05; if (pelea) P.paso(0.05, dano); } cam.actualiza(dt); const a = performance.now(); for (const e of P.eventos) fx.evento(e); P.eventos.length = 0; fx.actualiza(dt, cam); ms += performance.now() - a; cuadros++; }
    dibuja();
  },
  mira(x, z, dist, giro = 0.7) { cam._meta.giro = cam.giro = giro; cam.va(x, z, { ya: true, dist }); },
  /** Una fila de duelos: cada arma contra su blanco, separados. */
  duelos() { limpia(); [['fus', 'fus'], ['exp', 'fus'], ['at', 'tan'], ['tan', 'tan']].forEach(([a, b], k) => { const x = -36 + k * 22; P.crea(k % 2, a, x, -13, 0); P.crea(1 - k % 2, b, x, 13, Math.PI); }); },
  tiro(i, j) { P.tira(i, j); }, mata(i) { P.mata(i); }, P: () => P, fx: () => fx,
  marcha() { limpia(); for (let i = 0; i < 6; i++) { const a = P.crea(0, 'tan', -40 + i * 9, -40, 0); P.va[a * 2] = -40 + i * 9 + 20; P.va[a * 2 + 1] = 60; } for (let i = 0; i < 5; i++) { const a = P.crea(1, 'exp', 20 + i * 7, 60, 0); P.va[a * 2] = i * 7; P.va[a * 2 + 1] = -60; } },
  /** n por bando, mezclados como en una batalla de verdad. */
  batalla(n, ancho = 90) { limpia(); for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) { const r = i / n, t = r < 0.5 ? 'fus' : r < 0.65 ? 'at' : r < 0.8 ? 'exp' : 'tan', f = t === 'tan' ? 0 : t === 'exp' ? 1 : t === 'fus' ? 1 : 2; const z = (b ? 1 : -1) * (12 + f * 5 + az() * 6), a = P.crea(b, t, (az() - 0.5) * ancho, z + (b ? 40 : -40), b ? Math.PI : 0); P.va[a * 2 + 1] = z; } },
  /** Lo peor: 400 unidades en rango, tirando todas sin parar y sin que caiga nadie. */
  todos(n) { limpia(); for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) { const r = i / n, t = r < 0.5 ? 'fus' : r < 0.65 ? 'at' : r < 0.8 ? 'exp' : 'tan'; P.crea(b, t, (az() - 0.5) * 150, (b ? 1 : -1) * ({ fus: 8, at: 13, exp: 11, tan: 15 }[t] + az() * 4), b ? Math.PI : 0); } },
  /** Un minuto de tiroteo de 400 repetido de memoria: cuántos KB por segundo deja tirados el código de efectos. */
  basura() { B.todos(200); const L = []; for (let i = 0; i < 20; i++) { P.paso(0.05, 0); L.push(P.eventos.splice(0)); } const da = (n) => { for (let i = 0; i < n; i++) { if (i % 3 === 0) for (const e of L[(i / 3) % 20]) fx.evento(e); fx.actualiza(1 / 60, null); } }; da(1200); globalThis.gc?.(); const a = performance.memory.usedJSHeapSize; da(3600); const b = performance.memory.usedJSHeapSize; return { conGc: !!globalThis.gc, eventosPorSeg: L.flat().length, KBporSeg: +((b - a) / 1024 / 60).toFixed(1) }; },
  cuenta() { let quads = 0; for (const c of fx.capas) if (c.malla.visible) quads++; m.cuadro(); const antes = m.medida.dibujos; fx.capas.forEach((c) => (c.malla.userData.v = c.malla.visible, c.malla.visible = false)); m.cuadro(); const sin = m.medida.dibujos; fx.capas.forEach((c) => (c.malla.visible = c.malla.userData.v)); m.cuadro(); return { dibujosEfectos: antes - sin, capas: quads, triangulos: fx.capas.reduce((s, c) => s + (c.malla.visible ? c.geo.instanceCount * (c.geo.index ? c.geo.index.count : 36) / 3 : 0), 0), msPorCuadro: +(ms / cuadros).toFixed(3), ...fx.medida() }; },
};
limpia(); dibuja(); window.listo = true;
