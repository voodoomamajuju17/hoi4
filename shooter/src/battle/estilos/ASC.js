import { esfera, cil, rueda, da, PI } from '../formas.js';

/**
 * Dialéctica: nadie adentro, y todo mirando. El plano y las piezas son los de siempre; se suman los ojos en fila por las paredes, los murales
 * constructivistas y las máquinas que cuelgan apagadas hasta que hace falta otra.
 */
const ojo = (Q, a, h, b, r) => { Q.f('negro', cil(1.25, 1.1, 0.5, 18), a, h, b, PI / 2, 0, 0, r, r, r); Q.f('chapaR', rueda(1.15, 0.12, 22, 5), a, h, b + r * 0.24, 0, 0, 0, r); Q.f('glowR', esfera(12), a, h, b + r * 0.1, 0, 0, 0, r * 0.62, r * 0.62, r * 0.42); Q.f('blancoC', esfera(6), a + r * 0.2, h + r * 0.24, b + r * 0.48, 0, 0, 0, r * 0.1); };
/** Autómata colgado del riel, con los brazos caídos: faltan órdenes. */
const automata = (Q, a, h, b, k) => { Q.f('chapaG', cil(0.03, 0.03, 0.7, 5), a, h + 0.5, b); Q.L('chapaB', a, h - 0.12, b, 0.46, 0.5, 0.26); Q.L('chapaR', a, h - 0.02, b + 0.135, 0.3, 0.07, 0.02); Q.f('chapaB', esfera(10), a, h + 0.27, b, 0, 0, 0, 0.15, 0.13, 0.15); Q.c(k % 4 ? 'negro' : 'glowR', a, h + 0.27, b + 0.13, 0.18, 0.05, 0.05); Q.L('chapaG', a, h - 0.44, b, 0.24, 0.18, 0.2); for (const s of [-1, 1]) { Q.f('chapaG', esfera(7), a + s * 0.29, h + 0.06, b, 0, 0, 0, 0.09); Q.L('chapaB', a + s * 0.31, h - 0.2, b, 0.1, 0.36, 0.12); Q.L('negro', a + s * 0.32, h - 0.56, b + 0.03, 0.07, 0.36, 0.08, 0.12); Q.L('chapaB', a + s * 0.12, h - 0.72, b, 0.13, 0.42, 0.15); Q.L('negro', a + s * 0.12, h - 1.12, b - 0.02, 0.09, 0.42, 0.1); Q.L('chapaG', a + s * 0.12, h - 1.36, b + 0.04, 0.13, 0.07, 0.24, 0.4); } };

export default {
  brillo: 1.35,
  mats: { blancoC: { c: 0xffffff, r: 0.2, e: 0xffffff, i: 1 } },
  encima(O, W) {
    const { h, w } = W; if (w < 2.6) return;
    W.cada(7, (t, i, l) => { if (l < 3) return; const Q = W.Q(t); if (h > 5.5 && i % 2) for (const k of [-0.7, 0, 0.7]) ojo(Q, k, h - 1.9, 0.08, k ? 0.16 : 0.26); else ojo(Q, 0, Math.min(h - 0.45, 3.1), 0.06, 0.15); });
  },
  asamblea(O) {                                        // el ojo grande, arriba de todo, y los murales
    const y = O.A, Q = O.piezas(11.7, y, 0, -PI / 2); ojo(Q, 0, 5.4, 0.1, 1.15); da(12, (a) => Q.L(Math.round(a * 6) % 2 ? 'chapaR' : 'negro', Math.cos(a) * 1.95, 5.4 + Math.sin(a) * 1.95, 0.08, 0.7, 0.14, 0.1, 0, 0, a));
    for (const [x, z, yaw, k] of [[-3.4, -11.7, 0, 1], [4.2, 11.7, PI, 2]]) O.dibujo(x, y + 5.3, z, yaw, 5.2, 2.6, 'mural' + k);
  },
  hangar(O) { for (const s of [-1, 1]) { O.dibujo(-49, 6, s * 21.75, s > 0 ? PI : 0, 7, 3.5, s > 0 ? 'mural3' : 'mural2'); } for (let i = 0; i < 9; i++) automata(O.piezas(-31.5, 0, 0), -21 + i * 2.2, 8.6, -19.6, i); O.D.L('chapaG', -44, 9.5, -19.6, 20, 0.16, 0.3); },
  taller(O) { O.D.L('chapaG', -16, 6.4, -36.6, 13, 0.16, 0.3); for (let i = 0; i < 6; i++) automata(O.piezas(-21.4 + i * 2.1, 0, -36.6), 0, 5.4, 0, i); O.dibujo(-1.5, 5.4, -37.85, 0, 6, 3, 'mural3'); },
  reactor(O) { O.dibujo(24, 9.4, -13.7, 0, 6, 3, 'mural1'); },
};
