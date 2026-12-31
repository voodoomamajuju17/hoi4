/** Edificios de la Comuna: chapa blanca, pizarra y rojo; todo en planos rectos, sobre patas o plataformas. El frente mira a +z. */
import { azar, baliza, cajon, cano, escalera, lugar, mastil, parapeto, poli, reticulado, ronda, tambor, ventilador } from './muebles.mjs';
import { aviso, chorrea, COMUN, dado, grilla, hex, linea, mezcla, mod, nubes, por, saltada, suave } from './pintura.mjs';
const { abs, min, max, sin, cos, hypot, PI } = Math;

/** Engranaje de seis lados con ventana al medio. */
const engrane = (x, y) => { const r = hypot(x, y), a = Math.atan2(y, x), d = suave(-0.25, 0.25, cos(a * 9)) * 0.16, h = max(abs(x) * 0.866 + abs(y) * 0.5, abs(y)); return (1 - suave(0.84 + d, 0.88 + d, r)) * suave(0.5, 0.54, h) + (1 - suave(0.24, 0.28, h)); };
const BLANCO = hex(0xe2ded5), GRISC = hex(0xbdbcb5), PIZARRA = hex(0x3a4149), PIZARRA2 = hex(0x262b31), ACERO = hex(0x7d8388), NARANJO = hex(0xd8782a), CIAN = hex(0xbfeaf2);
/** Chapas de distinto tamaño: la grilla grande partida al azar. */
const chapon = (x, y, p, s) => { let g = grilla(x, y, p, p), t = dado(g.i, g.j, s); if (t > 0.45) { const q = t > 0.75 ? grilla(x, y, p / 2, p) : grilla(x, y, p, p / 2); g = q; } return { ...g, t: dado(g.i + 31, g.j + 7, s) }; };
const blanca = (x, y, p, s, c = BLANCO) => { const g = chapon(x, y, p, s), n = nubes(x, y, 9, 9, s), j = linea(g.d, 0.022), rem = 1 - suave(0.025, 0.045, hypot(min(g.u, 1 - g.u) - 0.1, min(g.v, 1 - g.v) - 0.1)); return { g, j, c: por(mezcla(c, GRISC, g.t * 0.5 + n * 0.35), 1 - j * 0.62 - chorrea(x, y, s + 5) * 0.13), h: suave(0, 0.04, g.d) * 0.04 + rem * 0.02 }; };
/** Pinturas de la Comuna: ver pintura.mjs. */
export const PINTURAS = {
  panel: [4, (x, y) => { const b = blanca(x, y, 2, 3), m = b.g.t > 0.86 && b.g.u > 0.7 && b.g.u < 0.85 && b.g.v > 0.6 && b.g.v < 0.8; return { c: m ? [0.8, 0.8, 0.8] : b.c, h: b.h, r: 0.55, b: m ? 1 : 0 }; }],
  pizarra: [3, (x, y) => { const g = chapon(x, y, 1.5, 6), n = nubes(x, y, 9, 9, 6), s = saltada(g.d, x, y, 9, 0.05); return { c: mezcla(por(mezcla(PIZARRA2, PIZARRA, 0.35 + g.t * 0.6 + n * 0.3), 1 - linea(g.d, 0.025) * 0.5), ACERO, s * 0.6), h: suave(0, 0.04, g.d) * 0.04, r: 0.6 }; }],
  gajo: [3, (x, y) => { const b = blanca(x, y, 3, 8), t = linea(mod(x, 0.75) - 0.375, 0.012) * 0.25; return { c: por(b.c, 1 - t), h: b.h - t * 0.05, r: 0.5 }; }],
  cubierta: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 10, 10, 4), o = abs(sin(x * 8 * PI)) * abs(sin(y * 8 * PI)), e = dado(g.i, g.j, 2) > 0.7 && g.d > 0.3; return { c: mezcla(mezcla(hex(0xa3a39c), hex(0xc4c3bb), n), PIZARRA, max(linea(g.d, 0.02) * 0.75, e ? 0.55 : 0)), h: suave(0, 0.04, g.d) * 0.03 + o * 0.012 + (e ? 0.05 : 0), r: 0.75 }; }],
  rojo: [2, (x, y) => { const n = nubes(x, y, 8, 8, 5), d = min(mod(x, 1), 1 - mod(x, 1)), s = saltada(d, x, y, 2, 0.08), c = 0.58 + n * 0.25; return { c: s > 0.45 ? ACERO : [c, c, c], h: suave(0, 0.03, d) * 0.03, r: 0.5, b: s > 0.45 ? 0 : 1 }; }],
  aviso: [2, (x, y) => { const a = aviso(x, y, 0.5), n = nubes(x, y, 8, 8, 5); return { c: mezcla(por(hex(0xe0b52a), 0.8 + n * 0.3), PIZARRA2, a), h: 0, r: 0.7 }; }],
  bando: COMUN.bando,
  ventana: [3, (x, y) => {     // tira corrida de vidrio negro con luces de a ratos
    const b = blanca(x, y, 1.5, 12), v = y > 1.25 && y < 2.15, ma = !v && y > 1.13 && y < 2.27, g = grilla(x, y, 0.75, 3), pal = g.d < 0.04, t = dado(g.i, 1, 7), lin = y > 2.62 && y < 2.8; return { c: v ? (pal ? PIZARRA : t > 0.45 ? CIAN : hex(0x1d2d38)) : ma ? PIZARRA2 : lin ? [0.85, 0.85, 0.85] : b.c, h: v ? (pal ? 0 : -0.06) : ma ? 0.08 : b.h, r: v ? 0.2 : 0.55, e: v && !pal && t > 0.45 ? 0.66 : 0, b: lin ? 1 : 0 };
  }],
  porton: [1, (x, y) => {      // justo: persiana gris con rayas del bando y marco de aviso
    const m = min(min(x, 1 - x), 1 - y), marco = m < 0.075, k = mod(y, 0.125) / 0.125, n = nubes(x, y, 8, 8, 4), r = !marco && abs(x - 0.5) > 0.16 && abs(x - 0.5) < 0.27; return { c: marco ? mezcla(hex(0xe0b52a), PIZARRA2, aviso(x, y, 0.1)) : r ? [0.85, 0.85, 0.85] : por(mezcla(ACERO, GRISC, 0.3 + n * 0.5), k < 0.1 ? 0.5 : 1), h: marco ? 0.02 : suave(0, 0.2, k) * 0.012, r: 0.6, b: r ? (k < 0.1 ? 0.6 : 1) : 0 };
  }],
  piso: [3, (x, y) => { const g = grilla(x, y, 1.5, 1.5), n = nubes(x, y, 10, 10, 7), t = dado(g.i, g.j, 4); return { c: por(mezcla(hex(0x9d9b92), hex(0xb9b7ad), n * 0.7 + t * 0.4), 1 - linea(g.d, 0.03) * 0.45), h: suave(0, 0.05, g.d) * 0.025 + n * 0.01, r: 0.9 }; }],
  metal: [2, (x, y) => { const g = grilla(x, y, 1, 1), n = nubes(x, y, 8, 8, 6), rej = g.d > 0.14 && mod(g.i + g.j, 2) === 0, o = rej ? 0.5 + 0.5 * cos((y / 0.125) * 2 * PI) : 1; return { c: mezcla(por(ACERO, 0.65 + n * 0.5), PIZARRA2, rej ? 0.85 - o * 0.8 : linea(g.d, 0.02) * 0.6), h: o * 0.05 + suave(0, 0.03, g.d) * 0.03, r: 0.5 }; }],
  estandarte: [1, (x, y) => { const pl = 0.86 + 0.14 * cos(x * 6 * PI) + 0.1 * (nubes(x, y, 6, 6, 3) - 0.5), E = engrane((x - 0.5) / 0.3, (y - 0.66) / 0.15), fr = y < 0.3 && y > 0.25 || y < 0.2 && y > 0.17, f = E > 0.5 || fr; return { c: f ? por(BLANCO, pl) : [pl * 0.9, pl * 0.9, pl * 0.9], h: 0, r: 0.9, b: f ? 0 : 1 }; }],
  solar: [2, (x, y) => { const g = grilla(x, y, 1, 1), c = grilla(x, y, 0.1667, 0.1667), n = nubes(x, y, 3, 3, 4); return { c: g.d < 0.035 ? GRISC : por(mezcla(hex(0x16294f), hex(0x2f5596), n * 0.8 + 0.1), c.d < 0.008 ? 1.5 : 1), h: g.d < 0.035 ? 0.05 : 0, r: g.d < 0.035 ? 0.5 : 0.22 }; }],
  vidriera: [2, (x, y) => { const g = grilla(x, y, 0.5, 0.5), n = nubes(x, y, 4, 4, 9), f = g.d < 0.03, t = dado(g.i, g.j, 13); return { c: f ? PIZARRA : mezcla(hex(0x6fa9bd), CIAN, n * 0.6 + t * 0.4), h: f ? 0.05 : 0, r: f ? 0.5 : 0.18, e: f ? 0 : 0.56 + t * 0.1 }; }],
};


/** Módulo de seis u ocho lados acostado sobre x, con aros en las puntas. */
function capsula(p, x0, x1, y, z, w, h, { capa = 'gajo', aro = 'bando', frente = 'ventana', chanfle = 0.7, tapa = 'pizarra' } = {}) {
  const c = chanfle, L = [[-w / 2, y + c * 0.5], [-w / 2, y + h - c], [-w / 2 + c, y + h], [w / 2 - c, y + h], [w / 2, y + h - c], [w / 2, y + c * 0.5], [w / 2 - c * 0.5, y], [-w / 2 + c * 0.5, y]], M = (d) => { const cy = y + h / 2; return L.map(([a, b]) => [a * (1 + (2 * d) / w), cy + (b - cy) * (1 + (2 * d) / h)]); };
  p.en(lugar(0, 0, z, { gy: PI / 2 }), (o) => { o.pone(capa).perfil(L, x0, x1, { cerrado: true, tapas: false, suave: 0 }); o.pone(tapa); o.tapa(M(-0.12).map(([a, b]) => [a, b, x0 + 0.1])); o.tapa(M(-0.12).map(([a, b]) => [a, b, x1 - 0.1]).reverse()); o.pone(aro); for (const q of [x0, x1]) { o.perfil(M(0.12), q - 0.22, q + 0.22, { cerrado: true, tapas: false, suave: 0 }); o.tapa(M(0.12).map(([a, b]) => [a, b, q - 0.22])); o.tapa(M(0.12).map(([a, b]) => [a, b, q + 0.22]).reverse()); } });
  if (frente) for (const s of [1, -1]) p.pone(frente, { ajusta: true }).en(lugar((x0 + x1) / 2, 0, z, { gy: s > 0 ? 0 : PI }), (o) => { const a = (x1 - x0) / 2 - 0.35, y0 = y + c * 0.55, y1 = y + h - c * 1.05, q = [[-a, y0, w / 2 + 0.03], [a, y0, w / 2 + 0.03], [a, y1, w / 2 + 0.03], [-a, y1, w / 2 + 0.03]].map((v) => o.v(v)); o.q(...q, 0); });
}
const placa = (p, x0, z0, x1, z1, y, capa = 'bando', e = 0.08) => p.pone(capa).caja(x0, y, z0, x1, y + e, z1);
/** Chimenea blanca con aros rojos y boca negra. */
function chimenea(p, x, y, z, r, alto) { p.en(lugar(x, y, z), (o) => { o.pone('pizarra').tronco(poli(8, r * 1.7), [[0, 0], [0.5, 0], [0.9, r * 0.6]]); o.pone('gajo').torno([[r, 0.7], [r * 0.86, alto]], 12); o.pone('bando').torno([[r * 0.96, alto * 0.72], [r * 0.93, alto * 0.86]].map(([a, b]) => [a + 0.03, b]), 12); o.pone('pizarra').torno([[r * 0.88, alto - 0.35], [r * 1.12, alto - 0.2], [r * 1.12, alto + 0.12], [r * 0.7, alto + 0.12], [r * 0.7, alto - 0.3], [0, alto - 0.3]], 12, { suave: 20 }); }); }
/** Plato de seis lados con celdas, sobre un pie que gira. */
function plato(p, x, y, z, r, { v = 0.5, clase = 'gira', alza = 0.7 } = {}) { p.parte(clase, [x, y, z], () => { p.pone('pizarra').barra([x, y, z], [x, y + r * 0.6, z], 0.18, 6); p.en(lugar(x, y + r * 0.7, z, { gx: alza }), (o) => { o.pone('solar').torno([[0, 0.02], [r, 0.32]].reverse(), 6, { suave: 0 }); o.pone('bando').torno([[r, 0.32], [r * 1.1, 0.34], [r * 1.06, 0.1], [r * 0.3, -0.12], [0, -0.12]].reverse(), 6, { suave: 0 }); o.torno([[r * 1.02, 0.3], [r * 1.1, 0.42], [r * 1.12, 0.28]].reverse(), 6, { suave: 0 }); o.pone('pizarra').barra([0, 0, 0], [0, r * 0.7, 0], 0.07, 4); }); }, { eje: 1, v }); }

export const PLANOS = {
  /** El Centro: la fortaleza caminante echada, con las patas afirmadas en las esquinas, chimeneas, radar, grúa y estandartes. */
  centro(p) {
    p.pone('piso').losa(17.5, 17.5, 0.35, { n: 9, chaflan: 1.6, borde: 'pizarra' });
    const pl = (a, b, c) => [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
    p.pone('pizarra').tronco(pl(6.2, 5.8, 1), [[0.3, 0], [1.5, 0]], { sin: 'y-y+' }); p.pone('metal').tronco(pl(7, 6.6, 1.2), [[1.4, 0.7], [1.9, 0]], { sin: 'y+' }); p.pone('ventana', { ajusta: true }).tronco(pl(7, 6.6, 1.2), [[1.9, 0], [4.9, 0]], { sin: 'y-y+' }); p.pone('pizarra').tronco(pl(7.25, 6.85, 1.2), [[4.8, 0.2], [5, 0], [5.45, 0], [5.6, 0.15]], { sin: 'y+' });
    p.en(lugar(0, 5.55, 0), (o) => o.pone('cubierta').losa(14.1, 13.3, 0.02, { n: 8, hondo: 0.1, chaflan: 1.15 })); placa(p, -6.2, 3.7, 6.2, 5.9, 5.58); placa(p, -6.9, -4.2, -5.9, 3.2, 5.58); placa(p, 5.9, -4.2, 6.9, 3.2, 5.58);
    // patas: el perfil mira para afuera; abajo la zapata y arriba el hombro, del color del bando
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.en(lugar(a * 6.6, 0, b * 6.3, { gy: Math.atan2(-b, a) }), (o) => { o.pone('gajo').perfil([[-1.2, 5.7], [0.3, 6.35], [1.9, 4.7], [2.2, 0.9], [1.3, 0.9], [0.6, 3.6]], -0.85, 0.85, { cerrado: true, suave: 0 }); o.pone('bando').caja(0.95, 0.2, -1.05, 2.55, 1.1, 1.05, { bisel: 0.2 }); o.perfil([[0.28, 6.43], [1.95, 4.75]], -0.6, 0.6, { tapas: false }); });
    p.pone('porton').cartel([-1.7, 0.4, 6.72], [1.7, 0.4, 6.72], [1.7, 3.8, 6.66], [-1.7, 3.8, 6.66]); p.pone('pizarra'); for (const s of [-1, 1]) p.caja(s * 2 - 0.3, 0.3, 6.2, s * 2 + 0.3, 4.2, 7.1); p.pone('bando').caja(-2.3, 4.1, 6.2, 2.3, 4.7, 7.25); p.pone('piso').caja(-2.2, 0.3, 6.7, 2.2, 0.55, 8.3, { bisel: 0.1 });
    for (const x of [-4.1, 4.1]) p.pone('estandarte').cartel([x - 0.75, 1.15, 6.75], [x + 0.75, 1.15, 6.75], [x + 0.75, 5.2, 6.92], [x - 0.75, 5.2, 6.92]); for (const s of [-1, 1]) p.en(lugar(0, 0, 0, { gy: s * PI / 2 }), (o) => { for (const x of [-2.6, 2.6]) o.pone('estandarte').cartel([x - 0.75, 1.15, 7.15], [x + 0.75, 1.15, 7.15], [x + 0.75, 5.2, 7.32], [x - 0.75, 5.2, 7.32]); });
    chimenea(p, -5, 5.55, -4.6, 0.72, 7.6); chimenea(p, -2.9, 5.55, -5.1, 0.6, 5.8); chimenea(p, -5.1, 5.55, -2.5, 0.5, 4.4);
    // casa de mando con la torreta
    p.pone('ventana', { ajusta: true }).tronco(pl(2.5, 2.1, 0.6), [[5.6, 0], [8.1, 0.12]], { sin: 'y-y+' }); p.pone('pizarra').tronco(pl(2.7, 2.3, 0.65), [[8, 0], [8.35, 0]], { sin: '' });
    p.parte('torre', [0, 8.35, 0], () => { p.pone('gajo').tronco([[-1.3, -1.6], [1.3, -1.6], [1.6, -0.4], [1.15, 1.3], [-1.15, 1.3], [-1.6, -0.4]], [[8.45, 0], [9.1, 0], [9.6, 0.45]]); placa(p, -0.65, -1.05, 0.65, 0.75, 9.58); p.pone('pizarra').torno([[1.2, 8.3], [1.2, 8.5]], 10); });
    p.parte('canon', [0, 8.35, 0], () => { for (const s of [-0.45, 0.45]) { p.pone('metal').barra([s, 9, 1], [s, 9.35, 4], 0.17, 7); p.pone('bando').barra([s, 9.08, 1.7], [s, 9.2, 2.6], 0.23, 7); p.pone('pizarra').barra([s, 9.3, 3.6], [s, 9.37, 4.25], 0.25, 7); } }); p.boca(0, 9.4, 4.3);
    p.en(lugar(4.4, 0, -4), (o) => { o.pone('gajo').tronco(poli(6, 1.35), [[5.55, 0], [7.5, 0.5]]); o.pone('pizarra').tronco(poli(6, 0.95), [[7.4, 0], [7.8, 0.1]]); }); plato(p, 4.4, 7.7, -4, 1.9);
    // grúa: gira mientras hay gente en la cola
    p.pone('pizarra').en(lugar(5.2, 5.55, 2), (o) => o.torno([[0.75, 0], [0.7, 0.5], [0, 0.5]], 8)); p.parte('trabaja', [5.2, 6, 2], () => { p.pone('bando'); reticulado(p, [5.2, 6, 2], [5.2, 9.4, 2], 0.55, 1.1, 0.07); reticulado(p, [5.2, 9.3, 0.9], [5.2, 10.2, 6.2], 0.45, 1.2, 0.06); p.pone('metal').barra([5.2, 10.1, 6], [5.2, 7.6, 6], 0.04, 3); p.pone('pizarra').caja(4.9, 7.2, 5.7, 5.5, 7.65, 6.3, { sin: '' }); p.caja(4.8, 9, 0.5, 5.6, 9.7, 1.1, { sin: '' }); }, { eje: 1, v: 0.5 });
    ventilador(p, -2.2, 5.57, 2.6, 0.65, { aro: 'pizarra' }); ventilador(p, 2.4, 5.57, -3.3, 0.65, { aro: 'pizarra' }); p.fino(() => { p.pone('metal').caja(-0.8, 5.57, -5.2, 1, 6.2, -3.9); p.caja(-4.6, 5.57, 0.4, -3.4, 6, 2.2); }); mastil(p, -6, 5.6, 5.4, 4.6, { ancho: 2.6, caida: 1.6, palo: 'gajo', r: 0.09, tela: 'estandarte' }); baliza(p, -6.2, 5.6, 3.3, 0.2); baliza(p, 6.2, 5.6, 5.5, 0.2);
  },

  /** Tres cápsulas encimadas con aros rojos, paneles al sol y escalera de servicio. */
  vivienda(p) {
    p.pone('piso').losa(8.5, 8.5, 0.2, { n: 5, borde: 'pizarra' }); p.pone('pizarra'); for (const x of [-3, 0, 3]) p.caja(x - 0.3, 0.15, -3.2, x + 0.3, 0.6, 1.4);
    capsula(p, -3.75, 3.75, 0.5, -0.9, 3.5, 2.7); p.en(lugar(1.9, 0, 0, { gy: PI / 2 }), (o) => capsula(o, -3.7, 2.9, 3.2, 0, 3, 2.5)); p.en(lugar(-2.2, 0, 2.6), (o) => capsula(o, -1.6, 1.7, 0.4, 0, 2.3, 2.2, { chanfle: 0.55 }));
    p.pone('pizarra').caja(-3.3, 3.15, -2.2, -0.2, 3.35, 0.3); p.pone('solar').en(lugar(-1.75, 3.5, -0.95, { gx: 0.35 }), (o) => o.caja(-1.5, 0, -1.2, 1.5, 0.12, 1.2, { sin: '' })); p.pone('solar').en(lugar(1.9, 5.75, 0.2), (o) => o.caja(-0.75, 0, -2.3, 0.75, 0.1, 2.1)); placa(p, 1.05, 2.5, 2.75, 3.3, 5.7);
    p.fino(() => { p.pone('rojo'); reticulado(p, [-0.15, 0.2, 2.2], [-0.15, 3.3, 0.9], 0.6, 0.7, 0.05); p.pone('metal').barra([-3.2, 3.2, 0.1], [-3.2, 6.4, 0.1], 0.05, 4); }); p.pone('metal').en(lugar(-3.1, 0.2, -3.5), (o) => o.torno([[0.55, 0], [0.55, 1.7], [0.2, 2], [0, 2]], 9, { suave: 40 })); cajon(p, 3.4, 0.2, 3.4, 0.8, 0.3, 'panel'); mastil(p, -3.9, 0.2, 3.9, 4.6, { ancho: 1.2, caida: 0.7, tela: 'bando', palo: 'metal', r: 0.05 });
  },

  /** Tubos de algas en bandejas, con su bomba y su tanque. */
  huerta(p) {
    p.pone('piso').losa(11.7, 11.7, 0.1, { n: 5, hondo: 0.8, bisel: 0.2, borde: 'pizarra' });
    for (let i = 0; i < 6; i++) { const z = -3.6 + i * 1.72, x1 = i < 2 ? 3 : 5.1; p.en(lugar(0, 0.72, z, { gy: PI / 2 }), (o) => o.en(lugar(0, 0, 0, { gx: PI / 2 }), (q) => { q.pone('algas').torno([[0.44, -5], [0.44, x1 - 0.1]], 8); q.pone('pizarra'); for (const [a, b] of [[-5.25, -4.85], [x1 - 0.25, x1 + 0.15]]) q.torno([[0, a], [0.52, a], [0.52, b], [0, b]], 8, { suave: 20 }); })); p.fino(() => { p.pone('gajo'); for (const x of [-3.6, -0.8, 2]) p.caja(x - 0.1, 0.05, z - 0.5, x + 0.1, 0.62, z + 0.5); }); }
    p.pone('rojo'); cano(p, [[-5.35, 0.72, -3.7], [-5.35, 0.72, 5]], 0.16); cano(p, [[5.4, 0.72, -0.2], [5.4, 0.72, 5]], 0.16);
    p.pone('gajo').caja(3.3, 0.05, -5.5, 5.6, 1.7, -3.6, { bisel: 0.2 }); placa(p, 3.6, -5.2, 5.3, -3.9, 1.7); p.en(lugar(-0.2, 0.05, -5), (o) => { for (const x of [0, 1.7]) o.en(lugar(x, 0, 0), (q) => { q.pone('gajo').torno([[0.68, 0], [0.68, 1.9], [0.3, 2.3], [0, 2.3]], 10, { suave: 40 }); q.pone('bando').torno([[0.7, 1.15], [0.7, 1.6]], 10); }); }); p.pone('solar').en(lugar(-3.4, 0.9, -5, { gx: 0.5 }), (o) => o.caja(-1.6, 0, -0.75, 1.6, 0.1, 0.75, { sin: '' })); p.pone('pizarra').caja(-3.6, 0.05, -5.1, -3.2, 0.95, -4.9);
    ventilador(p, 4.45, 1.76, -4.55, 0.55, { aro: 'pizarra', alto: 0.3 }); for (const [x, z] of [[-5.6, 5.6], [5.6, 5.6], [-5.6, -5.6]]) mastil(p, x, 0, z, 2.3, { ancho: 0.9, caida: 0.55, tela: 'bando', palo: 'gajo', r: 0.05 });
  },

  /** Dos esferas de gas sobre patas negras, un tanque alto y la plataforma de descarga con rayas de aviso. */
  deposito(p) {
    p.pone('piso').losa(8.5, 8.5, 0.2, { n: 5, borde: 'pizarra' });
    const bola = (x, z, r, y) => { p.pone('pizarra'); ronda(5, (a) => p.barra([x + sin(a) * r * 1.02, 0.1, z + cos(a) * r * 1.02], [x + sin(a) * r * 0.86, y, z + cos(a) * r * 0.86], 0.13, 4, { puntas: false })); p.en(lugar(x, y, z), (o) => { const f = (a, d = 0) => [Math.max(0, cos(a)) * (r + d) < 1e-3 ? 0 : cos(a) * (r + d), sin(a) * (r + d)]; o.pone('gajo').torno(Array.from({ length: 9 }, (_, i) => f(-1.2 + ((PI / 2 + 1.2) * i) / 8)), 14); o.pone('bando').torno([f(0.05, 0.04), f(0.2, 0.05), f(0.38, 0.04)], 14); o.pone('pizarra').torno([[0.5, r - 0.12], [0.45, r + 0.22], [0, r + 0.22]], 8, { suave: 20 }); }); };
    bola(-2.2, -2, 1.85, 2.9); bola(1.9, -2.2, 1.7, 2.7); p.en(lugar(-2.9, 0.2, 2.2), (o) => { o.pone('pizarra').torno([[1.1, 0], [1.1, 0.4]], 12); o.pone('gajo').torno([[1, 0.3], [1, 5], [0.75, 5.5], [0, 5.75]], 12, { suave: 45 }); o.pone('bando').torno([[1.03, 3.7], [1.03, 4.6]], 12); }); p.fino(() => reticulado(p.pone('rojo'), [-1.75, 0.2, 2.2], [-1.75, 5.4, 2.2], 0.4, 0.6, 0.04));
    p.pone('rojo'); cano(p, [[-2.2, 1, -2], [-2.2, 0.55, 0.4], [1.9, 0.55, 0.4], [1.9, 1, -2.2]], 0.15); cano(p, [[-0.2, 0.55, 0.4], [-0.2, 0.55, 2.2], [-1.9, 0.55, 2.2]], 0.15);
    p.pone('aviso').caja(0.3, 0.15, 1.1, 4, 0.75, 4, { bisel: 0.05 }); p.pone('cubierta').caja(0.5, 0.75, 1.3, 3.8, 0.8, 3.8); for (const [x, z, a, c] of [[1.2, 1.9, 0.95, 'rojo'], [2.35, 1.9, 0.95, 'panel'], [1.3, 3.1, 0.85, 'panel'], [2.6, 3, 1, 'pizarra']]) cajon(p, x, 0.8, z, a, 0, c); cajon(p, 1.8, 1.56, 1.9, 0.8, 0.2, 'rojo');
    p.parte('trabaja', [3.5, 0.8, 1.6], () => { p.pone('bando').caja(3.2, 0.8, 1.3, 3.8, 1.3, 1.9); p.barra([3.5, 1.3, 1.6], [3.5, 3.2, 1.6], 0.14, 5); p.barra([3.5, 3.1, 1.6], [2.2, 3.6, 3.1], 0.11, 5); p.pone('pizarra').barra([2.2, 3.6, 3.1], [2.2, 2.5, 3.1], 0.05, 4); }, { eje: 1, v: 0.7 });
  },

  /** Nave facetada con costillas negras, faja roja en el lomo y portón de persiana. */
  cuartel(p) {
    p.pone('piso').losa(11.5, 11.5, 0.22, { n: 7, borde: 'pizarra' }); const z = -1.7, L = (d) => [[-3.7 - d, 0.2], [-3.7 - d, 2.1 + d * 0.4], [-2 - d * 0.4, 4.5 + d], [2 + d * 0.4, 4.5 + d], [3.7 + d, 2.1 + d * 0.4], [3.7 + d, 0.2]];
    p.en(lugar(0, 0, z, { gy: PI / 2 }), (o) => { o.pone('gajo').perfil(L(0), -5.1, 5.1, { tapas: false, suave: 0 }); o.pone('panel').tapa(L(-0.05).map(([x, y]) => [x, y, -4.95])); o.tapa(L(-0.05).map(([x, y]) => [x, y, 4.95]).reverse()); o.pone('pizarra'); for (const q of [-5.1, -1.7, 1.7, 5.1]) o.perfil(L(0.2), q - 0.25, q + 0.25, { tapas: true, suave: 0 }); o.pone('bando').perfil([[-1.1, 4.56], [-1.05, 4.64], [1.05, 4.64], [1.1, 4.56]], -4.8, 4.8, { tapas: false, suave: 0 }); for (const s of [-1, 1]) for (const q of [-3.4, 0, 3.4]) o.pone('ventana').cartel([s * 3.74, 0.35, q + s * 1.3], [s * 3.74, 0.35, q - s * 1.3], [s * 3.74, 2.05, q - s * 1.3], [s * 3.74, 2.05, q + s * 1.3]); });
    p.pone('panel').caja(-2.1, 0.2, 1, 2.1, 3.5, 3, { bisel: 0.25 }); p.pone('porton').cartel([-1.55, 0.25, 3.04], [1.55, 0.25, 3.04], [1.55, 3, 3.04], [-1.55, 3, 3.04]); p.pone('bando').caja(-2.25, 3.2, 1.1, 2.25, 3.62, 3.2, { bisel: 0.1 }); p.pone('aviso').caja(-1.55, 0.2, 3.1, 1.55, 0.27, 4.2);
    for (const x of [-3.4, 0, 3.4]) ventilador(p, x, 4.6, z, 0.7, { aro: 'pizarra', aspas: 'gajo' }); p.pone('porton').en(lugar(-5.12, 0, z, { gy: -PI / 2 }), (o) => o.cartel([-1.3, 0.25, 0.02], [1.3, 0.25, 0.02], [1.3, 2.9, 0.02], [-1.3, 2.9, 0.02]));
    parapeto(p, [[-5.2, 3], [-5.2, 5.2], [-2.9, 5.2]], 0.2, 0.95, 0.5, { cerrado: false, capa: 'panel', arriba: 'rojo' }); parapeto(p, [[2.9, 5.2], [5.2, 5.2], [5.2, 3]], 0.2, 0.95, 0.5, { cerrado: false, capa: 'panel', arriba: 'rojo' }); mastil(p, 4.4, 0.2, 4.2, 6.6, { ancho: 1.9, caida: 1.25, palo: 'gajo', tela: 'estandarte' });
    cajon(p, -4.2, 0.22, 4.1, 0.9, 0.2, 'panel'); cajon(p, -3.2, 0.22, 4.3, 0.7, 0.8, 'rojo'); p.pone('metal').barra([4.6, 2.9, -4.6], [4.6, 7.4, -4.6], 0.06, 4); baliza(p, -1.9, 3.6, 2.9); baliza(p, 1.9, 3.6, 2.9);
  },

  /** Taller de techo solar con la boca abierta, brazo de montaje y pórtico rojo sobre el patio. */
  fabrica(p) {
    p.pone('piso').losa(14.5, 14.5, 0.22, { n: 8, borde: 'pizarra' });
    p.pone('ventana', { ajusta: true }).caja(-6.9, 0.2, -6.7, 2.2, 3.2, 2.4, { sin: 'y-y+z+' }); p.pone('panel').caja(-6.9, 3.2, -6.7, 2.2, 5.3, 2.4, { sin: 'y-y+z+' }); p.pone('panel').caja(-6.9, 0.2, 1.6, -5.6, 5.3, 2.4, { sin: 'y-y+' }); p.caja(0.9, 0.2, 1.6, 2.2, 5.3, 2.4, { sin: 'y-y+' }); p.pone('aviso').caja(-5.6, 4.3, 1.8, 0.9, 5.3, 2.4, { sin: 'y+' }); p.pone('viga', { tono: 0.35 }).cartel([-5.6, 0.25, 0.6], [0.9, 0.25, 0.6], [0.9, 4.4, 0.6], [-5.6, 4.4, 0.6]);
    p.pone('pizarra').caja(-7.1, 5.2, -6.9, 2.4, 5.65, 2.6, { sin: 'y-y+' }); p.en(lugar(-2.35, 5.6, -2.15), (o) => o.pone('cubierta').losa(9.5, 9.5, 0.03, { n: 5, hondo: 0.1 })); for (const z of [-5.2, -3, -0.8]) p.pone('solar').en(lugar(-3.5, 6.05, z, { gx: 0.38 }), (o) => o.caja(-3, 0, -0.9, 3, 0.14, 0.9, { sin: '' })); placa(p, -7, 0.75, 2.3, 2.5, 5.64); placa(p, 0.2, -6.7, 2.2, 0.4, 5.64);
    ventilador(p, 1.2, 5.75, -5.4, 0.75, { aro: 'pizarra', aspas: 'gajo' }); ventilador(p, 1.2, 5.75, -3.2, 0.75, { aro: 'pizarra', aspas: 'gajo' }); ventilador(p, 1.2, 5.75, -1, 0.75, { aro: 'pizarra', aspas: 'gajo' });
    // escapes
    for (const [x, z, h] of [[3.5, -5.8, 8.6], [5, -5.8, 7.4], [6.4, -5.8, 6.2]]) chimenea(p, x, 0.2, z, 0.55, h); p.pone('metal').caja(2.2, 0.2, -4.6, 6.6, 2.4, -2.6, { bisel: 0.2 }); p.pone('rojo'); cano(p, [[3.4, 2.3, -3.6], [3.4, 3.2, -5.8]], 0.2); cano(p, [[5, 2.3, -3.6], [5, 3.2, -5.8]], 0.2);
    // pórtico
    for (const x of [-6.4, 6.4]) { p.pone('aviso').caja(x - 0.3, 0.2, 3.1, x + 0.3, 0.5, 6.9); } p.parte('vaiven', [0, 0, 0], () => { p.pone('bando'); for (const x of [-6.4, 6.4]) { p.barra([x, 0.5, 4], [x, 5, 4.9], 0.17, 4, { puntas: false }); p.barra([x, 0.5, 6], [x, 5, 5.1], 0.17, 4, { puntas: false }); } p.caja(-6.8, 4.9, 4.65, 6.8, 5.45, 5.35, { sin: '' }); p.pone('pizarra').caja(-1, 4.5, 4.4, 0.6, 5.75, 5.6, { sin: '' }); p.pone('metal').barra([-0.2, 2.2, 5], [-0.2, 4.6, 5], 0.06, 4); p.pone('pizarra').caja(-0.6, 1.95, 4.7, 0.2, 2.3, 5.3, { sin: '' }); }, { eje: 2, v: 0.75 });
    // brazo y lo que se está armando
    p.pone('pizarra').en(lugar(3.6, 0.2, 1.4), (o) => o.torno([[0.9, 0], [0.8, 0.6], [0, 0.6]], 8, { suave: 20 })); p.parte('trabaja', [3.6, 0.8, 1.4], () => { p.pone('bando').barra([3.6, 0.7, 1.4], [3.2, 3.2, 1.9], 0.3, 6); p.pone('gajo').barra([3.2, 3.1, 1.9], [1.9, 2.3, 3.6], 0.22, 6); p.pone('pizarra').en(lugar(3.2, 3.15, 1.9), (o) => o.torno([[0, -0.42], [0.42, 0], [0, 0.42]], 8)); p.barra([1.9, 2.35, 3.6], [1.9, 1.7, 3.8], 0.14, 5); }, { eje: 1, v: 0.9 });
    p.pone('pizarra').caja(-2.6, 0.22, 3.9, 1.6, 0.85, 6.1); p.pone('panel').tronco([[-2.4, 4.1], [1.2, 4.1], [1.8, 5], [1.2, 5.9], [-2.4, 5.9]], [[0.8, 0], [1.4, 0.35]]); cajon(p, 4.5, 0.22, 4.2, 1, 0.2, 'panel'); cajon(p, 5.3, 0.22, 5.4, 0.9, 0.5, 'rojo'); tambor(p, 3.8, 0.22, 5.6, 'rojo'); baliza(p, -6.3, 5.7, 2.2, 0.2); baliza(p, 1.6, 5.7, 2.2, 0.2);
  },

  /** El laboratorio: domo facetado, anillo que gira alrededor y dos torres de enfriamiento. */
  arsenal(p) {
    p.pone('piso').losa(11.5, 11.5, 0.25, { n: 7, chaflan: 2.6, borde: 'pizarra' }); const X = 0.9, Z = 0.6;
    p.en(lugar(X, 0, Z), (o) => { o.pone('pizarra').torno([[4, 0.2], [4, 0.9], [3.7, 1.1]], 12, { suave: 0 }); o.pone('ventana', { ajusta: true }).torno([[3.6, 1], [3.6, 2.4]], 12, { suave: 0, veces: 8 }); const f = (a) => [cos(a) * 3.6, 2.4 + sin(a) * 3.3]; o.pone('gajo').torno([f(0), f(0.42), f(0.82)], 12, { suave: 0 }); o.pone('bando').torno([f(0.82), f(1.14)], 12, { suave: 0 }); o.pone('vidriera').torno([f(1.14), [0, 5.75]], 12, { suave: 0 }); });
    p.parte('trabaja', [X, 0, Z], () => { p.en(lugar(X, 3.05, Z, { gx: 0.09 }), (o) => { o.pone('pizarra').torno([[4.15, -0.12], [4.45, -0.12], [4.45, 0.16], [4.15, 0.16], [4.15, -0.12]], 20, { suave: 20 }); o.pone('bando'); ronda(4, (a) => o.en(lugar(0, 0, 0, { gy: a }), (q) => q.caja(-0.45, -0.25, 4.05, 0.45, 0.32, 4.65, { sin: '' }))); }); }, { eje: 1, v: 1.6 }); p.pone('pizarra'); ronda(3, (a) => p.barra([X + sin(a) * 4.3, 0.2, Z + cos(a) * 4.3], [X + sin(a) * 4.3, 2.75, Z + cos(a) * 4.3], 0.12, 5), 0.5);
    const torre = (x, z, r, h) => p.en(lugar(x, 0.2, z), (o) => { o.pone('gajo').torno([[r, 0], [r * 0.72, h * 0.55], [r * 0.7, h * 0.75], [r * 0.82, h]], 12); o.pone('bando').torno([[r * 0.73, h * 0.72], [r * 0.83, h * 0.93]], 12); o.pone('pizarra').torno([[r * 0.82, h - 0.02], [r * 0.9, h + 0.12], [r * 0.68, h + 0.12], [r * 0.6, h * 0.8], [0, h * 0.78]], 12, { suave: 20 }); }); torre(-3.9, -3.6, 1.6, 5.4); torre(-0.7, -4.4, 1.25, 4.3);
    p.pone('panel').caja(-5.2, 0.2, 1.4, -3.2, 2.5, 5, { bisel: 0.2 }); placa(p, -5, 1.7, -3.4, 4.7, 2.5); p.pone('porton').cartel([-4.9, 0.25, 5.04], [-3.5, 0.25, 5.04], [-3.5, 2, 5.04], [-4.9, 2, 5.04]); p.pone('rojo'); cano(p, [[-3.9, 1, -2.2], [-3.9, 1.2, 1.5]], 0.2); cano(p, [[-3.2, 1.2, 2.4], [-2.4, 1.2, 1.8]], 0.2);
    p.pone('metal').barra([4.6, 0.2, -4.2], [4.6, 8, -4.2], 0.09, 5); p.fino(() => reticulado(p.pone('rojo'), [4.6, 0.2, -4.2], [4.6, 5.4, -4.2], 0.6, 1, 0.05)); baliza(p, 4.6, 8, -4.2, 0.18); p.pone('solar').en(lugar(4.2, 0.8, 4.4, { gx: 0.4, gy: 0.6 }), (o) => o.caja(-0.9, 0, -0.7, 0.9, 0.1, 0.7, { sin: '' })); tambor(p, -2.4, 0.22, 4.7, 'rojo', 0.4, 1.1); tambor(p, -1.5, 0.22, 4.9, 'panel', 0.4, 1.1);
  },

  /** Plataforma de seis lados con anillo rojo, torre de control negra y hangar facetado. */
  pista(p) {
    p.pone('piso').losa(14.5, 14.5, 0.3, { n: 8, chaflan: 1.4, borde: 'pizarra' }); p.en(lugar(-0.8, 0, 1.1), (o) => { o.pone('pizarra').tronco(poli(12, 6.05), [[0.25, 0], [0.75, 0], [0.9, 0.15]]); o.pone('cubierta').torno([[5.7, 0.92], [0, 0.92]], 12, { suave: 0 }); o.pone('bando').torno([[5.35, 0.92], [5.3, 0.98], [4.1, 0.98], [4.05, 0.92]], 12, { suave: 0 }); o.pone('gajo'); o.caja(-2, 0.92, -2.3, -1.15, 0.98, 2.3); o.caja(1.15, 0.92, -2.3, 2, 0.98, 2.3); o.caja(-1.15, 0.92, -0.42, 1.15, 0.98, 0.42); ronda(12, (a, i) => i % 2 || baliza(p, sin(a) * 5.75, 0.92, cos(a) * 5.75, 0.17), PI / 12); });
    p.en(lugar(5.2, 0, -5), (o) => { o.pone('gajo').tronco(poli(6, 1.25), [[0.2, 0], [5, 0.45]]); o.pone('bando').tronco(poli(6, 1.0), [[2.6, -0.08], [3.4, 0]], { sin: '' }); o.pone('pizarra').tronco(poli(6, 1.8), [[4.6, 0.8], [5.1, 0]], { sin: 'y+' }); o.pone('vidriera').tronco(poli(6, 1.75), [[5.1, 0], [6.1, -0.15]], { sin: 'y-y+' }); o.pone('bando').tronco(poli(6, 2), [[6.1, 0], [6.4, 0], [6.6, 0.4]]); }); plato(p, 5.2, 6.55, -5, 0.85, { v: 1.1, alza: 1 });
    p.en(lugar(-4.2, 0.25, -5.3, { gy: PI / 2 }), (o) => { const L = (d) => [[-1.65 - d, 0], [-1.65 - d, 1.6], [-0.8, 2.7 + d], [0.8, 2.7 + d], [1.65 + d, 1.6], [1.65 + d, 0]]; o.pone('gajo').perfil(L(0), -2.7, 2.7, { tapas: false, suave: 0 }); o.pone('pizarra').tapa(L(-0.05).map(([x, y]) => [x, y, -2.55])); o.tapa(L(-0.05).map(([x, y]) => [x, y, 2.55]).reverse()); for (const q of [-2.7, 2.7]) o.perfil(L(0.14), q - 0.18, q + 0.18, { suave: 0 }); o.pone('bando').perfil([[-0.75, 2.76], [-0.7, 2.82], [0.7, 2.82], [0.75, 2.76]], -2.4, 2.4, { tapas: false, suave: 0 }); });
    for (const x of [0.5, 2]) p.en(lugar(x, 0.95, -6), (o) => { o.pone('gajo').torno([[0, -0.62], [0.62, 0], [0, 0.62]].flatMap((q, i, A) => (i < 2 ? [q, [(q[0] + A[i + 1][0]) / 2 * 1.42, (q[1] + A[i + 1][1]) / 2 * 1.42]] : [q])), 9, { suave: 60 }); o.pone('bando').torno([[0.65, -0.12], [0.65, 0.12]], 9); }); cajon(p, 3.4, 0.3, -4.2, 0.9, 0.2, 'panel'); mastil(p, -6.6, 0.3, 6.6, 4.2, { ancho: 1.5, caida: 0.9, tela: 'bando', palo: 'gajo', r: 0.06 });
  },

  /** Puesto alto de seis lados con aleta blindada y la ametralladora arriba. */
  nido(p, { arma }) {
    p.pone('piso').losa(5.4, 5.4, 0.2, { n: 3, chaflan: 1.2, borde: 'pizarra' }); const y = 2.7; p.pone('gajo').tronco(poli(6, 1.75), [[0.15, 0], [2.3, 0.6]], { sin: 'y-y+' }); p.pone('pizarra'); ronda(3, (a) => p.en(lugar(0, 0, 0, { gy: a }), (o) => o.perfil([[-2.5, 0.15], [-1.6, 0.15], [-0.7, 2.3], [-1.3, 2.3]], -0.2, 0.2, { cerrado: true, suave: 0 })), 0.52);
    p.pone('pizarra').tronco(poli(6, 2.1), [[2.1, 0.7], [y, 0]], { sin: '' }); p.pone('cubierta').tronco(poli(6, 2), [[y, 0], [y + 0.03, 0]]); parapeto(p, poli(6, 1.95), y, 0.72, 0.32, { capa: 'panel', arriba: 'bando', mete: 0.05 }); p.pone('porton').cartel([-0.5, 0.2, 1.56], [0.5, 0.2, 1.56], [0.42, 1.8, 1.18], [-0.42, 1.8, 1.18]);
    p.fino(() => { p.pone('rojo'); reticulado(p, [1.9, 0.2, -1.2], [1.75, y + 0.5, -1.1], 0.4, 0.5, 0.04); }); cajon(p, -1.7, 0.2, 1.7, 0.7, 0.4, 'rojo'); arma('mg', [0, y, 0], 1.75);
  },

  /** Batería: explanada blindada de ocho lados con placas inclinadas y el cañón pesado al medio. */
  canon(p, { arma }) {
    p.pone('piso').losa(5.7, 5.7, 0.15, { n: 3, chaflan: 1.6, borde: 'pizarra' }); p.pone('pizarra').tronco(poli(8, 2.95), [[0.1, 0], [0.95, 0.3]]); p.pone('gajo'); ronda(8, (a, i) => p.en(lugar(0, 0, 0, { gy: a }), (o) => { o.pone(i % 2 ? 'gajo' : 'panel').tronco([[-0.92, 2.1], [0.92, 2.1], [1.05, 2.72], [-1.05, 2.72]], [[0.4, 0], [1.35, 0.1]]); o.pone('bando').caja(-0.82, 1.33, 2.16, 0.82, 1.42, 2.6); }));
    for (const s of [-1, 1]) p.en(lugar(s * 2.45, 0, -1.9), (o) => { o.pone('pizarra').caja(-0.3, 0.1, -0.3, 0.3, 1.7, 0.3); baliza(p, 0, 1.7, 0, 0.15); }); arma('obus', [0, 1, 0], 1.18);
  },
};

/** Un armario de cómputo acostado sobre z: el lomo oscuro con aros blancos y, en cada tramo, las rejas por donde se ve si está al rojo. `rejas` junta lo que se prende, para que vaya todo en una parte. */
function armario(p, x, z0, z1, w, y, h, rejas) {
  const a = w / 2, c = 0.42, L = (d) => [[-a - d, y], [-a - d, y + h - c], [-a + c - d * 0.4, y + h + d], [a - c + d * 0.4, y + h + d], [a + d, y + h - c], [a + d, y]], n = 4, q = (i) => z0 + ((z1 - z0) * i) / n;
  p.en(lugar(x, 0, 0), (o) => { o.pone('pizarra', { tono: 0.9 }).perfil(L(0), z0, z1, { suave: 0 }); for (let i = 0; i <= n; i++) o.pone(i % n ? 'gajo' : 'bando').perfil(L(i % n ? 0.09 : 0.14), q(i) - (i % n ? 0.11 : 0.2), q(i) + (i % n ? 0.11 : 0.2), { suave: 0 }); o.pone('pizarra', { tono: 0.75 }).tapa(L(-0.13).map(([a, b]) => [a, Math.max(b, y + 0.12), z1 + 0.215]).reverse()); });
  // las rejas del lomo y las de la cara de adelante, de a tres listones
  rejas.push(() => p.en(lugar(x, 0, 0), (o) => { for (let i = 0; i < n; i++) { const b = q(i) + 0.3, e = (q(i + 1) - q(i) - 0.6) / 3; for (let k = 0; k < 3; k++) { const s = b + e * k + 0.05, t = b + e * (k + 1) - 0.05, u = y + h + 0.025; o.cartel([-a + c + 0.04, u, t], [a - c - 0.04, u, t], [a - c - 0.04, u, s], [-a + c + 0.04, u, s]); for (const m of [-1, 1]) { const A = [m * (a + 0.02), y + h - c - 0.02], B = [m * (a + 0.02), y + h - c - 1.5], r = m > 0 ? [t, s] : [s, t]; o.cartel([B[0], B[1], r[0]], [B[0], B[1], r[1]], [A[0], A[1], r[1]], [A[0], A[1], r[0]]); } } }
    for (let k = 0; k < 7; k++) { const u = y + 0.35 + k * 0.42; o.cartel([-a + 0.3, u, z1 + 0.235], [a - 0.3, u, z1 + 0.235], [a - 0.3, u + 0.27, z1 + 0.235], [-a + 0.3, u + 0.27, z1 + 0.235]); } }));
}
/** Aspas que no paran, haya cola o no: el aire de los armarios. */
function aspas(p, x, y, z, r, v) {
  p.en(lugar(x, y, z), (o) => { o.pone('bando').torno([[r * 1.14, 0], [r * 1.14, 0.34], [r * 0.94, 0.34], [r * 0.94, 0.1]], 10, { suave: 20 }); o.pone('viga', { tono: 0.5 }).torno([[r * 0.94, 0.12], [0, 0.12]], 10); });
  p.parte('gira', [x, y, z], () => p.en(lugar(x, y + 0.22, z), (o) => { o.pone('gajo', { tono: 1.2 }); for (let i = 0; i < 4; i++) o.en(lugar(0, 0, 0, { gy: (i * PI) / 2 }), (q) => q.en(lugar(r * 0.47, 0, 0, { gx: 0.42 }), (w) => w.caja(-r * 0.4, -0.02, -r * 0.18, r * 0.4, 0.03, r * 0.18))); }), { eje: 1, v });
}

/** Los que sólo salen con sus reglas (convertir.mjs los guarda aparte, en ASC_p.json, con las mismas pinturas). Los dos primeros pisan a los de siempre: donde iría una Vivienda va el Datacenter, y donde iría una Huerta, el Desguace. */
export const PROPIOS = {
  /** El Datacenter: tres armarios de cómputo en fila, dos torres de enfriamiento y la cabina del turno. Lo que se prende son las rejas: al rojo, se ve de arriba y de costado. */
  vivienda(p) {
    p.pone('piso').losa(8.5, 8.5, 0.2, { n: 4, borde: 'pizarra' }); p.pone('metal').caja(-3.95, 0.15, -3.9, 2.05, 0.6, 2.35, { bisel: 0.08, sin: 'y-' });
    const R = []; for (const x of [-3.1, -0.95, 1.2]) armario(p, x, -3.45, 2, 1.36, 0.6, 3.75, R); p.parte('carga', [0, 0.5, 0], () => { p.pone('vidriera', { tono: 0.8 }); R.forEach((f) => f()); }, { v: 4 });
    // el conducto de atrás, con sus aspas, que junta a los tres
    p.pone('gajo').caja(-3.7, 3.1, -4.05, 1.8, 4.75, -2.95, { bisel: 0.16 }); for (const x of [-2.75, -0.95, 0.85]) aspas(p, x, 4.75, -3.5, 0.48, 6 + x * 0.3);
    // torres de enfriamiento: de acá sale el vapor
    const torre = (x, z, r, h) => p.en(lugar(x, 0.2, z), (o) => { o.pone('gajo').torno([[r, 0], [r * 0.74, h * 0.55], [r * 0.72, h * 0.75], [r * 0.84, h]], 10); o.pone('bando').torno([[r * 0.75, h * 0.7], [r * 0.85, h * 0.9]], 10); o.pone('pizarra').torno([[r * 0.84, h - 0.02], [r * 0.93, h + 0.12], [r * 0.7, h + 0.12], [r * 0.62, h * 0.82], [0, h * 0.8]], 10, { suave: 20 }); }); torre(3.1, -2.75, 1.15, 6.2); torre(3.2, -0.35, 1, 5);
    p.pone('rojo'); cano(p, [[2, 1.1, -2.75], [3.1, 1.1, -2.75]], 0.17, 5); cano(p, [[2, 1.1, -0.35], [3.2, 1.1, -0.35]], 0.17, 5);
    // la cabina: una persona de turno, y la puerta
    p.pone('ventana', { ajusta: true }).caja(2.45, 0.2, 1.5, 4.05, 2.4, 3.7, { sin: 'y-y+' }); p.pone('pizarra').caja(2.35, 2.35, 1.4, 4.15, 2.6, 3.8); placa(p, 2.65, 1.7, 3.85, 3.5, 2.6); p.pone('porton').cartel([2.75, 0.22, 3.73], [3.75, 0.22, 3.73], [3.75, 1.9, 3.73], [2.75, 1.9, 3.73]); baliza(p, 2.55, 2.6, 1.6, 0.17); baliza(p, 1.2, 4.42, 1.75, 0.15);
    p.pone('aviso').caja(-3.9, 0.18, 2.75, 2, 0.24, 3.3); mastil(p, -3.8, 0.2, 3.8, 5, { ancho: 1.4, caida: 0.85, tela: 'estandarte', palo: 'gajo', r: 0.06 });
  },
  /** El Desguace: un patio con su prensa y los cubos ya hechos. La chatarra del medio y la grúa van sueltas, porque una se gasta y la otra trabaja: ver `chatarra` y `pluma`. */
  huerta(p) {
    p.pone('piso', { tono: 0.72 }).losa(11.7, 11.7, 0.12, { n: 5, hondo: 0.8, bisel: 0.15, borde: 'pizarra' }); p.pone('aviso'); for (const [a, b, c, d] of [[-3.1, 5.3, 3.1, 5.62], [-3.1, -5.62, 3.1, -5.3], [5.3, -3.1, 5.62, 3.1], [-5.62, -3.1, -5.3, 3.1]]) p.caja(a, 0.1, b, c, 0.17, d, { sin: 'y-' });
    p.pone('metal', { tono: 0.6 }).tronco(poli(12, 3.3), [[0.1, 0], [0.18, 0.08]], { sin: 'y-' });          // la chapa gastada donde se tira todo
    // la prensa: boca negra, pistón y la cinta con los cubos
    p.en(lugar(-4.5, 0, -4.5, { gy: PI / 4 }), (o) => { o.pone('gajo').caja(-1.12, 0.1, -1, 1.12, 2.7, 0.8, { bisel: 0.2 }); o.pone('pizarra').caja(-0.8, 0.5, 0.66, 0.8, 1.9, 0.95); o.pone('aviso').caja(-0.94, 1.9, 0.7, 0.94, 2.2, 1.02); o.pone('bando').caja(-1, 2.7, -0.88, 1, 2.86, 0.45); o.pone('metal'); for (const s of [-0.6, 0.6]) o.barra([s, 2.8, -0.3], [s, 4.1, -0.3], 0.15, 6); o.pone('pizarra').caja(-0.95, 4, -0.7, 0.95, 4.4, 0.1); });
    aspas(p, -5.2, 2.86, -4.55, 0.36, 5);
    const cubo = (x, y, z, a, gy, c) => p.en(lugar(x, y, z, { gy }), (o) => o.pone(c, { tono: 0.85 }).caja(-a / 2, 0, -a / 2, a / 2, a * 0.8, a / 2, { bisel: 0.06 })); cubo(-4.9, 0.12, 4.2, 1.1, 0.1, 'metal'); cubo(-3.8, 0.12, 4.75, 1.05, -0.15, 'rojo'); cubo(-4.75, 0.12, 5.15, 0.8, 0.5, 'zinc'); cubo(-4.45, 0.97, 4.5, 1, 0.3, 'zinc');
    // el pie de la grúa y su tablero
    p.en(lugar(4.4, 0.1, -4.4), (o) => { o.pone('pizarra').tronco(poli(8, 1.15), [[0, 0], [0.5, 0.15]]); o.pone('bando').tronco(poli(8, 0.8), [[0.5, 0], [0.85, 0.1]]); }); p.pone('panel').caja(4.2, 0.1, 4.1, 5.4, 1.5, 5.2, { bisel: 0.12 }); placa(p, 4.35, 4.25, 5.25, 5.05, 1.5); baliza(p, 4.8, 1.58, 4.65, 0.15);
    for (const [x, z] of [[-5.6, 5.6], [5.6, 5.6], [5.6, -5.6]]) mastil(p, x, 0, z, 2.6, { ancho: 0.95, caida: 0.6, tela: 'bando', palo: 'gajo', r: 0.05 });
  },
  /** Un montón de chatarra, de dos metros y medio: máquinas rotas de las que se reconoce algo. Va en tres, que se achican de a uno a medida que se saca. */
  chatarra(p) {
    const r = azar(2041), en = (a, b) => a + r() * (b - a), CH = ['zinc', 'metal', 'panel', 'pizarra', 'rojo', 'zinc', 'viga']; p.pone('metal', { tono: 0.5 }).torno([[2.1, -0.1], [1.75, 0.5], [1, 1.05], [0, 1.3]], 9, { suave: 0 });
    for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.6) / 34) * 1.95, y = 1.4 - q * 0.7, c = CH[i % 7]; p.en(lugar(sin(a) * q, Math.max(0.05, y), cos(a) * q, { gy: r() * 6, gx: en(-0.6, 0.6), gz: en(-0.6, 0.6) }), (o) => { o.pone(c, { tono: en(0.75, 1.1) }); if (i % 3) o.caja(-en(0.35, 0.8), -0.05, -en(0.3, 0.6), en(0.35, 0.8), en(0.03, 0.26), en(0.3, 0.6), { sin: 'y-' }); else o.barra([-en(0.5, 1), 0, 0], [en(0.5, 1), 0.1, 0], en(0.07, 0.15), 5); }); }
    for (const [x, y, z, gx, gz] of [[1.35, 0.45, 0.9, 1.2, 0.2], [-1.5, 0.4, 0.5, 0.4, 1.1], [0.2, 0.55, -1.7, 1.5, 0.4]]) p.en(lugar(x, y, z, { gx, gz }), (o) => o.pone('pizarra', { tono: 0.6 }).torno([[0.24, -0.16], [0.5, -0.16], [0.55, 0], [0.5, 0.16], [0.24, 0.16], [0.24, -0.16]], 9, { suave: 40 }));
    // una torreta con su caño y dos vigas que asoman: la silueta
    p.en(lugar(-0.3, 1.3, 0.2, { gx: -0.35, gy: 0.7, gz: 0.25 }), (o) => { o.pone('panel', { tono: 0.62 }).tronco(poli(6, 0.85), [[-0.1, 0], [0.45, 0.22]]); o.pone('metal').barra([0, 0.2, 0.5], [0, 0.35, 2.1], 0.11, 6); }); p.pone('rojo'); p.barra([0.7, 0.3, -0.6], [1.15, 2.45, -0.95], 0.1, 4); p.barra([-0.9, 0.3, -0.8], [-1.5, 2.1, -1], 0.09, 4);
  },
  /** La pluma de la grúa, con el imán colgando a 4 m del eje. Mira a +z y apoya en su pie. */
  pluma(p) {
    p.pone('bando').tronco([[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]], [[0.8, 0], [4.6, 0.12]]); p.pone('gajo').caja(-0.62, 3.1, -0.15, 0.62, 4.2, 0.95, { bisel: 0.12 }); p.pone('vidriera').cartel([-0.45, 3.3, 0.97], [0.45, 3.3, 0.97], [0.45, 4, 0.97], [-0.45, 4, 0.97]); p.pone('rojo'); reticulado(p, [0, 4.55, -1.3], [0, 5.9, 5.5], 0.5, 1, 0.06); p.pone('pizarra').caja(-0.5, 4, -1.9, 0.5, 4.9, -1.1);
    p.pone('metal').barra([0, 4.6, 0], [0, 6.35, 0.6], 0.07, 4); p.barra([0, 6.35, 0.6], [0, 5.95, 5.3], 0.03, 3); p.barra([0, 3.1, 5.3], [0, 5.85, 5.3], 0.04, 3); p.en(lugar(0, 2.75, 5.3), (o) => { o.pone('pizarra').torno([[0.75, 0], [0.75, 0.22], [0.35, 0.42], [0, 0.42]], 9, { suave: 20 }); o.pone('metal').torno([[0, 0.01], [0.72, 0.01]], 9); }); p.pone('zinc', { tono: 0.9 }).en(lugar(0.1, 2.5, 5.3, { gx: 0.3, gz: 0.2, gy: 0.5 }), (o) => o.caja(-0.5, -0.12, -0.35, 0.55, 0.16, 0.4)); baliza(p, 0, 5.95, 5.5, 0.12);
  },
};
/** Desde dónde se saca la foto de cada uno (tira.cjs). El Desguace, con lo que en el juego le pone vista/propio/ASC.js. */
const MONTON = [[0.3, 0.1, -1.35, 1.08], [2.3, -1.4, 0.75, 1], [4.4, 1.35, 0.85, 0.94]];
export const FOTO = { vivienda_p: { giro: 0.55, alza: 0.55 }, huerta_p: { giro: 0.6, alza: 0.62, con: [...MONTON.map(([giro, x, z, esc]) => ['chatarra', x, z, { giro, esc }]), ['pluma', 4.4, -4.4, { giro: -0.8 }]] } };

/** Lo que le pone al Astillero, que es común (tools/edificios/mar.mjs lo planta en la casilla del capataz): caja blanca de paneles con la franja roja y el panel solar. Medidas a ojo. */
export const REMATE = (o) => { o.pone('panel').caja(-1.5, 0, -1.5, 1.5, 3.4, 1.5, { bisel: 0.25 }); o.pone('rojo').caja(-1.56, 2.3, -1.56, 1.56, 2.85, 1.56, { sin: 'y-y+' }); o.pone('solar').en(lugar(0, 3.55, 0, { gx: 0.35 }), (q) => q.caja(-1.2, 0, -1.0, 1.2, 0.08, 1.0, { sin: '' })); o.pone('metal').barra([1.1, 3.4, -1.1], [1.1, 6.0, -1.1], 0.05, 4); o.fino(() => o.pone('porton').cartel([-0.5, 0, 1.52], [0.5, 0, 1.52], [0.5, 1.9, 1.52], [-0.5, 1.9, 1.52])); };
