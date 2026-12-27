import { esfera, cupula, cil, cono, aro, rueda, torno, manguera, hoja, da, TAU, PI } from '../formas.js';

/**
 * Megaterio: crecida, no construida. Paredes de corteza con raíces que suben al techo, savia ámbar en las venas, capullos en vez de camas y,
 * en el foso, un corazón vivo adentro de un costillar.
 */
const follaje = (O, Q, a, h, b, n, r, s = 0.34) => { const K = O.K; for (let i = 0; i < n; i++) Q.fc('hoja', hoja(), a + K.r(-r, r), h + K.r(-r, r) * 0.7, b + K.r(0, r * 0.5), K.r(-0.9, 0.5), K.r(0, TAU), K.r(-0.7, 0.7), s * K.r(0.7, 1.4)); };
const raiz = (O, P, r0, r1, mat = 'chapaG', tramos = 7, lados = 6) => O.D.fL(mat, manguera(P, (t) => r0 + (r1 - r0) * t, tramos, lados), 0, 0, 0);
const vaina = torno.bind(null, 'vainaEFE', [[0.02, -1], [0.34, -0.86], [0.7, -0.45], [0.78, 0], [0.62, 0.5], [0.3, 0.88], [0.02, 1]], 12);

export default {
  sup: 'wood', camaAlto: 2.3,
  brillo: 1.75, luces: { fria: 0xffd9a0, calida: 0xffb45e, blanca: 0xffe2b0, plasma: 0xff8a2e, afuera: 0xffd08a },
  mats: {
    carneE: { c: 0x6b2016, r: 0.35 },
    chapaB: ['bark', 0x9a9270], chapaG: ['bark', 0x7c6a48], chapaR: { c: 0x94692a, r: 0.42, m: 0.25 }, piso: ['wood', 0x86704e], pisoO: ['bark', 0x6a5a3e], negro: { c: 0x231c14, r: 0.7 }, filo: { c: 0xa9853c, r: 0.5, m: 0.3 },
    quitina: { c: 0x3a4a2b, r: 0.3, m: 0.25 }, quitina2: { c: 0x5a4524, r: 0.32, m: 0.25 }, oro: { c: 0xd8a93e, r: 0.32, m: 0.4 }, hoja: { c: 0x4f7f30, r: 0.75, doble: true }, hueso: { c: 0xd9ccaa, r: 0.55 },
    glowS: { c: 0x1a0d02, e: 0xff8a1e, i: 4.5, r: 0.3 }, glowH: { c: 0x0c140a, e: 0xa8ff8a, i: 1.6 }, glowF: { c: 0x140c04, e: 0xffc878, i: 6 }, glowC: { c: 0x140c04, e: 0xffb050, i: 6 },
  },
  junta(O, x0, z0, x1, z1, y) { const K = O.K; for (let i = 0, n = ((x1 - x0) * (z1 - z0)) / 46; i < n; i++) { const x = K.r(x0 + 1.5, x1 - 1.5), z = K.r(z0 + 1.5, z1 - 1.5), a = K.r(0, TAU), l = K.r(1, 2.4), c = Math.cos(a) * l, s = Math.sin(a) * l; O.D.fc('chapaG', manguera([[x - c, y - 0.12, z - s], [x - c * 0.3, y + 0.03, z - s * 0.5], [x + c * 0.4, y + 0.01, z + s * 0.3], [x + c, y - 0.12, z + s]], 0.07, 5, 5), 0, 0, 0); } },
  viga(O, p, L) { const P = [-0.5, -0.36, -0.14, 0.14, 0.36, 0.5].map((t, i) => p(t * L, i % 5 === 0 ? -1.5 : i === 1 || i === 4 ? -0.62 : -0.24)); O.D.fL('chapaG', manguera(P, (t) => 0.2 + 0.22 * Math.abs(t - 0.5) * 2, 12, 6), 0, 0, 0); O.D.fc('glowS', manguera(P.map(([x, y, z]) => [x, y - 0.24, z]), 0.025, 10, 4), 0, 0, 0); },
  lampara(O, x, y, z, L, eje, luz) { const n = Math.max(2, Math.round(L / 1.3)); for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * 1.05, a = eje === 'x' ? x + t : x, b = eje === 'x' ? z : z + t, h = y - 0.18 - (i % 2) * 0.34; O.D.fL(luz, esfera(10), a, h, b, 0, 0, 0, 0.17, 0.3, 0.17); O.D.fc('quitina', cupula(), a, h + 0.13, b, 0, 0, 0, 0.21, 0.24, 0.21); O.D.fc('chapaG', cil(0.03, 0.03, 1, 5), a, h + 0.75, b); } },
  aplique(O, x, y, z, yaw) { const Q = O.piezas(x, y, z, yaw); Q.f('glowS', esfera(10), 0, 0, 0.12, 0, 0, 0, 0.2, 0.32, 0.16); Q.f('quitina', aro(0.24, 0.07, 12), 0, 0.12, 0.1); },
  pared(O, W) {
    const K = O.K, { y, h, w, s, en } = W, pt = (t, a, d) => { const [x, z] = en(t, d); return [x, y + a, z]; };
    W.tira('chapaG', 0, 0.3, 0.16);
    W.cada(2.7, (t) => {                                 // raíces que suben y se abren contra el techo
      const j = K.r(-0.5, 0.5), k = K.r(-0.7, 0.7); raiz(O, [pt(t + j * 1.4, -0.1, 0.3), pt(t + j * 0.5, h * 0.16, 0.13), pt(t, h * 0.42, 0.06), pt(t + k * 0.6, h * 0.72, 0.09), pt(t + k * 1.5, h, 0.24)], 0.34, 0.13);
      if (h > 4) raiz(O, [pt(t + 0.05, h * 0.4, 0.05), pt(t - k, h * 0.62, 0.06), pt(t - k * 2.2, h * 0.94, 0.12)], 0.12, 0.05, 'chapaG', 5, 5);
      if (K.rnd() < 0.5) follaje(O, W.Q(t + k), 0, Math.min(h * 0.8, 4.2), 0.15, 7, 0.55);
    });
    const n = Math.max(2, Math.round(w / 1.5)), V = []; for (let i = 0; i <= n; i++) V.push(pt(s + (i / n) * w, 1.45 + (i % 2 ? 0.22 : -0.18) + K.r(-0.15, 0.15), 0.03)); if (w > 0.8) O.D.fL('glowS', manguera(V, 0.035, n * 2, 5), 0, 0, 0);   // la vena
    if (!W.rejas) return;
    W.cada(5.5, (t) => {
      const Q = W.Q(t + K.r(-1, 1)), u = K.rnd(); if (w < 2) return;
      if (u < 0.4) for (let i = 0; i < 4; i++) { const a = K.r(-0.6, 0.6), b = 0.4 + i * 0.24; Q.fc('hueso', cupula(10, 4), a, b, 0.05, 0.25, 0, 0, 0.22 - i * 0.02, 0.07, 0.2); Q.fc('glowH', cil(0.12, 0.12, 0.02, 8), a, b - 0.01, 0.12); }     // hongos de repisa
      else if (u < 0.75) for (let i = 0; i < 5; i++) Q.fc('glowS', esfera(8), K.r(-0.5, 0.5), K.r(0.7, 2.3), 0.03, 0, 0, 0, K.r(0.07, 0.2));                         // ampollas de savia
      else { Q.f('quitina', rueda(0.5, 0.1, 18, 6), 0, 2, 0.08); Q.f('oro', rueda(0.36, 0.03, 18, 5), 0, 2, 0.12); da(10, (a) => Q.fc('oro', hoja(), Math.cos(a) * 0.36, 2 + Math.sin(a) * 0.36, 0.13, PI / 2, 0, a, 0.16)); }   // laurel imperial
    });
  },
  columna(O, x, y, z, h) {
    O.D.fL('chapaB', torno('troncoEFE', [[0.95, 0], [0.66, 0.5], [0.52, 1.5], [0.46, 4], [0.52, 6], [0.8, 7.4], [1.2, 8]], 12), x, y, z);
    da(6, (a) => raiz(O, [[x + Math.cos(a) * 0.45, y + 1.5, z + Math.sin(a) * 0.45], [x + Math.cos(a + 0.2) * 0.72, y + 0.5, z + Math.sin(a + 0.2) * 0.72], [x + Math.cos(a + 0.3) * 1.25, y - 0.05, z + Math.sin(a + 0.3) * 1.25]], 0.16, 0.09, 'chapaB', 5, 5));
    da(5, (a) => raiz(O, [[x + Math.cos(a) * 0.4, y + 5.4, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 1.2, y + 6.9, z + Math.sin(a) * 1.2], [x + Math.cos(a) * 2.8, y + 7.8, z + Math.sin(a) * 2.8]], 0.2, 0.07, 'chapaB', 6, 5));
    da(3, (a, i) => O.D.fL('glowS', manguera([[x + Math.cos(a) * 0.68, y + 0.6, z + Math.sin(a) * 0.68], [x + Math.cos(a + 0.5) * 0.53, y + 2, z + Math.sin(a + 0.5) * 0.53], [x + Math.cos(a + 0.2) * 0.5, y + 3.6 + i * 0.4, z + Math.sin(a + 0.2) * 0.5]], 0.03, 6, 4), 0, 0, 0));
    da(4, (a) => follaje(O, O.piezas(x + Math.cos(a) * 1.7, y + 7, z + Math.sin(a) * 1.7), 0, 0, 0, 9, 0.8, 0.5)); O.luz(x, y + 3, z + (z > 0 ? -1.2 : 1.2), O.LUZ.roja, 1.6, 7);
  },
  mesa(O) {                                            // un tocón de anillos con el laurel encima
    const y = O.A, D = O.D; D.fL('chapaB', torno('toconEFE', [[2.7, 0], [2.3, 0.2], [2.12, 0.5], [2.2, 0.9], [2.14, 0.95], [0, 0.96]], 22), 0, y, 0); D.fL('chapaR', cil(2.06, 2.06, 0.03, 26), 0, y + 0.965, 0);
    for (const r of [0.5, 0.85, 1.2, 1.55, 1.9]) D.fc('negro', aro(r, 0.016, 30, 4), 0, y + 0.985, 0); D.fL('glowS', cil(0.34, 0.34, 0.03, 16), 0, y + 0.985, 0);
    da(26, (a) => { for (const k of [-1, 1]) D.fc('oro', hoja(), Math.cos(a) * (1.72 + k * 0.1), y + 1.02, Math.sin(a) * (1.72 + k * 0.1), -0.5, -a + (k > 0 ? 0.6 : 2.5), 0, 0.26); });
    da(7, (a) => raiz(O, [[Math.cos(a) * 2.1, y + 0.5, Math.sin(a) * 2.1], [Math.cos(a + 0.12) * 2.6, y + 0.12, Math.sin(a + 0.12) * 2.6], [Math.cos(a + 0.2) * 3.3, y - 0.1, Math.sin(a + 0.2) * 3.3]], 0.2, 0.08, 'chapaB', 5, 5));
  },
  banco(O, x, y, z, a, Q) { Q.f('chapaB', cil(0.42, 0.46, 2.6, 10), 0, 0.46, 0, 0, 0, PI / 2); for (const s of [-1, 1]) Q.f('chapaR', cil(0.4, 0.4, 0.02, 14), s * 1.31, 0.46, 0, 0, 0, PI / 2); Q.L('quitina', 0, 0.9, 0, 2.4, 0.08, 0.6); follaje(O, Q, -0.9, 0.95, 0, 6, 0.3, 0.24); },
  cajon(O, x, y, z, s, yaw, rojo) { const Q = O.piezas(x, y, z, yaw), m = rojo ? 'quitina2' : 'quitina'; Q.f(m, esfera(10), 0, s * 0.42, 0, 0, PI / 4, 0, s * 0.62, s * 0.46, s * 0.62); for (const k of [-0.5, 0, 0.5]) Q.fc('chapaG', rueda(0.62, 0.05, 14, 5, PI), k * s * 0.5, s * 0.36, 0, 0, PI / 2, 0, s * (1 - Math.abs(k) * 0.3)); Q.fc('glowS', cil(0.02, 0.02, 1, 5), 0, s * 0.87, 0, PI / 2, 0, 0, 1, s * 0.6, 1); },
  bulto(O, x, y, z, w, h, d, yaw, F, rojo) {           // semilla gigante, acostada en un nido de raíces
    const Q = O.piezas(x, y, z, yaw), m = rojo ? 'quitina2' : 'quitina'; Q.f(m, vaina(), 0, h * 0.5, 0, 0, 0, PI / 2, (h * 0.5) / 0.78, w * 0.56, (d * 0.55) / 0.78);
    for (const k of [-0.32, -0.1, 0.12, 0.34]) Q.f('chapaR', rueda(1, 0.045, 18, 5), k * w, h * 0.5, 0, 0, PI / 2, 0, d * 0.55 * (1 - Math.abs(k) * 0.55), h * 0.51 * (1 - Math.abs(k) * 0.55), 1);
    for (const s of [-1, 1]) { Q.fc('glowS', esfera(8), K0(O, w), h * K0(O, 0.5, 0.3), s * d * 0.46, 0, 0, 0, 0.16, 0.26, 0.08); for (const k of [-0.4, 0, 0.4]) { const [ax, ay, az] = Q.F(k * w, 0.02, s * d * 0.75), [bx, by, bz] = Q.F(k * w * 0.8, h * 0.42, s * d * 0.5); raiz(O, [[ax, ay - 0.1, az], [(ax + bx) / 2, ay + 0.24, (az + bz) / 2], [bx, by, bz]], 0.13, 0.05, 'chapaG', 4, 5); } }
  },
  tambor(O, x, y, z) { O.D.fL('quitina2', torno('odreEFE', [[0.26, 0], [0.4, 0.25], [0.38, 0.7], [0.2, 0.98], [0.24, 1.05]], 12), x, y, z); O.D.fL('glowS', cil(0.2, 0.2, 0.03, 10), x, y + 1.02, z); O.D.fc('chapaR', aro(0.4, 0.03, 14, 5), x, y + 0.42, z); },
  consola(O, x, y, z, yaw, w) {                        // bulbos que leen la savia
    const Q = O.piezas(x, y, z, yaw); Q.f('chapaB', esfera(12), 0, 0.35, 0, 0, 0, 0, w * 0.55, 0.62, 0.42); Q.f('chapaR', cil(0.5, 0.5, 0.05, 16), 0, 0.93, 0, 0.2, 0, 0, w, 1, 0.66);
    for (let i = 0, n = Math.round(w / 0.5); i < n; i++) { const a = -w / 2 + (w * (i + 0.5)) / n; Q.f(i % 2 ? 'glowS' : 'glowH', esfera(9), a, 1.18 + (i % 2) * 0.12, -0.12, 0, 0, 0, 0.15, 0.2, 0.15); Q.fc('quitina', cil(0.05, 0.09, 0.3, 7), a, 1.0, -0.12); }
  },
  rack(O, x, y, z, L, yaw, alto, F, n) {               // panales: la memoria del monte, en cera y savia
    const Q = O.piezas(x, y, z, yaw), K = O.K; Q.L('chapaG', 0, alto / 2, 0, L, alto, 0.62); for (const s of [-1, 1]) Q.f('chapaB', cil(0.24, 0.3, alto + 0.1, 8), s * L / 2, alto / 2, 0); Q.f('chapaB', cil(0.2, 0.2, L, 8), 0, alto, 0, 0, 0, PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < n * 2; i++) for (let k = 0; k < 4; k++) { const a = -L / 2 + (L * (i + 0.5 + (k % 2) * 0.5)) / (n * 2 + 0.5), u = K.rnd(); Q.fc(u < 0.55 ? 'glowS' : 'chapaR', cil(0.2, 0.2, 0.1, 6), a, 0.42 + k * 0.5, s * 0.33, PI / 2, 0, 0, 1, 1, 1); Q.fc('negro', aro(0.21, 0.03, 6, 4), a, 0.42 + k * 0.5, s * 0.38, PI / 2); }
  },
  cama(O, x, y, z, yaw, F, ocupada) {                  // capullo abierto: adentro crece un cazador
    const Q = O.piezas(x, y, z, yaw); Q.f('quitina', torno('capulloEFE', [[0.05, 0], [0.4, 0.06], [0.62, 0.5], [0.66, 1.2], [0.52, 1.9], [0.24, 2.3], [0.04, 2.42]], 12), 0, 0, -0.06, 0, 0, 0, 1, 1, 0.82); Q.f('glowS', esfera(12), 0, 1.15, 0.12, 0, 0, 0, 0.38, 0.86, 0.42); Q.f('chapaR', rueda(0.5, 0.05, 16, 5), 0, 1.15, 0.42, 0, 0, 0, 0.84, 1.82, 1);
    if (ocupada) { Q.fc('negro', esfera(8), 0, 1.62, 0.44, 0, 0, 0, 0.12); Q.fc('negro', esfera(8), 0, 1.16, 0.42, 0, 0, 0, 0.2, 0.36, 0.12); Q.fc('negro', esfera(8), 0, 0.7, 0.46, 0, 0, 0, 0.17, 0.24, 0.12); }
    const [a, b, c] = Q.F(0, 2.4, -0.06); raiz(O, [[a, b, c], [a + 0.1, b + 1.1, c], [a - 0.15, b + 2.8, c]], 0.09, 0.05, 'chapaG', 4, 5);
  },
  linea(O) {                                           // canteros de savia donde crecen las armas
    const D = O.D; for (const [x0, x1] of [[-22, -11.5], [-7.5, 1]]) {
      const x = (x0 + x1) / 2, L = x1 - x0; O.aire('chapaB', x, 0, -26, L, 0.62, 1.4); D.L('glowS', x, 0.68, -26, L - 0.3, 0.06, 1.1); for (const s of [-1, 1]) D.fL('chapaB', cil(0.2, 0.2, L, 9), x, 0.68, -26 + s * 0.66, 0, 0, PI / 2); for (const s of [-1, 1]) D.fL('chapaB', cil(0.2, 0.2, 1.4, 9), x + s * L / 2, 0.68, -26, PI / 2);
      for (let i = 0, n = Math.round(L / 1.6); i < n; i++) { const a = x0 + (L * (i + 0.5)) / n, k = (i + 1) / n; D.fL('quitina', vaina(), a, 0.72 + k * 0.5, -26, 0, 0, 0.12, 0.38 + k * 0.26, 0.4 + k * 0.6, 0.38 + k * 0.26); for (const q of [-0.3, 0, 0.3]) D.fc('chapaR', aro(0.5, 0.035, 12, 5), a, 0.72 + k * 0.5 + q * (0.6 + k * 0.6), -26, 0, 0, 0.12, (0.5 + k * 0.32) * (1 - Math.abs(q))); O.luz(a, 1.5, -26, O.LUZ.roja, 0.5, 5); }
    }
    for (const [x, z] of [[-18.5, -28.3], [-13, -23.7], [-5, -28.3], [-1.2, -23.7]]) { const s = z < -26 ? 1 : -1; D.fL('chapaB', torno('cepaEFE', [[0.62, 0], [0.4, 0.4], [0.3, 1.1], [0.2, 1.2]], 10), x, 0, z); raiz(O, [[x, 1, z], [x + 0.3, 2.6, z + s * 0.5], [x - 0.2, 3.4, z + s * 1.5], [x, 2.4, z + s * 2.2]], 0.2, 0.06, 'chapaB', 9, 6); D.fc('glowS', cono(8), x, 2.2, z + s * 2.2, PI, 0, 0, 0.1, 0.4, 0.1); }
  },
  /** Costillar de megaterio alrededor del corazón (el corazón lo mueve nucleos.js). */
  nucleo(O, cx, cz) {
    const D = O.D; D.fL('chapaB', torno('cunaEFE', [[4.6, 0], [4.1, 0.5], [3.7, 0.95], [2.6, 1.05], [1.8, 1.6], [0, 1.7]], 26), cx, 0, cz); D.fL('glowS', aro(3.3, 0.09, 36, 5), cx, 1.06, cz);
    da(10, (a, i) => { const q = (r, y, g = 0) => [cx + Math.cos(a + g) * r, y, cz + Math.sin(a + g) * r]; D.fL('hueso', manguera([q(2.9, 0.7), q(3.45, 2.6), q(3.6, 5), q(3.2, 7.6), q(2, 9.8), q(0.9, 10.7)], (t) => 0.27 - 0.13 * t, 12, 7), 0, 0, 0); if (i % 2) raiz(O, [q(4.1, 0.4), q(5, 0.2, 0.1), q(6.2, -0.1, 0.16)], 0.3, 0.1, 'chapaB', 5, 6); });
    D.fL('hueso', cil(0.5, 0.9, 1.6, 10), cx, 11.2, cz);                                  // vértebra
    da(9, (a, i) => { const R = 5 + (i % 3) * 3, y1 = 15.8; raiz(O, [[cx + Math.cos(a) * 0.4, 10.6, cz + Math.sin(a) * 0.4], [cx + Math.cos(a) * 1.6, 12.6, cz + Math.sin(a) * 1.6], [cx + Math.cos(a + 0.2) * R * 0.7, 14.4, cz + Math.sin(a + 0.2) * R * 0.7], [cx + Math.cos(a + 0.3) * R, y1, cz + Math.sin(a + 0.3) * R]], 0.42, 0.14, i % 3 ? 'chapaB' : 'chapaG', 9, 7); if (i % 2) D.fL('glowS', manguera([[cx + Math.cos(a) * 0.8, 10.8, cz + Math.sin(a) * 0.8], [cx + Math.cos(a) * 2, 12.4, cz + Math.sin(a) * 2], [cx + Math.cos(a + 0.2) * R * 0.7, 14.1, cz + Math.sin(a + 0.2) * R * 0.7]], 0.05, 7, 4), 0, 0, 0); });
  },
  /** Ganglio de raíces con el laurel del mando. */
  mando(O, cx, cz) {
    const D = O.D; D.fL('chapaB', torno('ganglioEFE', [[3.4, 0], [3, 0.4], [2.3, 0.8], [1.5, 1.4], [1.1, 2.4], [1.3, 3.4], [2.1, 4.4], [2.2, 5.4], [1.4, 6.5], [0.7, 7.4], [1, 8.4], [1.8, 9]], 18), cx, 0, cz);
    da(14, (a, i) => { const R = 3 + (i % 3) * 1.8, q = (r, y, g = 0) => [cx + Math.cos(a + g) * r, y, cz + Math.sin(a + g) * r]; raiz(O, [q(1.7, 5.8), q(2.6, 6.8, 0.1), q(R, 8.2, 0.2), q(R + 1.4, 9.1, 0.3)], 0.16, 0.06, 'chapaG', 6, 5); if (i % 2) raiz(O, [q(1.5, 1.2), q(2.6, 0.5, 0.1), q(3.6, 0, 0.2)], 0.2, 0.08, 'chapaB', 5, 5); });
    for (let k = 0; k < 4; k++) da(9, (a) => { const h = 3.9 + k * 0.55, r = [1.85, 2.18, 2.24, 2.0][k]; D.fL((k + Math.round(a * 3)) % 4 ? 'glowS' : 'glowH', esfera(8), cx + Math.cos(a + k * 0.35) * r, h, cz + Math.sin(a + k * 0.35) * r, 0, 0, 0, 0.2, 0.25, 0.2); });
    da(36, (a) => { for (const k of [-1, 1]) D.fL('oro', hoja(), cx + Math.cos(a) * (2.55 + k * 0.16), 2.7 + k * 0.14, cz + Math.sin(a) * (2.55 + k * 0.16), -0.7, -a + (k > 0 ? 0.6 : 2.5), 0, 0.42); }); D.fL('oro', aro(2.55, 0.05, 40, 5), cx, 2.66, cz);
  },
  dron(O, x, y, z, yaw, Q) {                           // langosta de bioacero, colgada a dormir
    Q.f('quitina', esfera(10), 0, 0, 0, 0, 0, 0, 0.24, 0.2, 0.75); Q.f('quitina2', esfera(9), 0, 0.03, 0.66, 0, 0, 0, 0.2, 0.18, 0.24); for (const s of [-1, 1]) { Q.fc('glowS', esfera(6), s * 0.12, 0.08, 0.82, 0, 0, 0, 0.06); for (const k of [0.25, -0.2]) Q.f('hoja', hoja(), s * 0.6, 0.12, k, 0.1, s * (1.4 + k * 0.6), s * 0.3, 1.1); for (const k of [0.4, 0.05, -0.3]) Q.fc('negro', cil(0.025, 0.04, 0.5, 5), s * 0.28, -0.22, k, 0, 0, s * 0.6); }
  },
  chimenea(O, x, y, z, h, r) { O.D.fL('chapaB', torno(`cuernoEFE${r}`, [[r * 1.5, 0], [r * 1.15, 0.8], [r, h * 0.4], [r * 0.85, h * 0.75], [r * 1.15, h], [r * 0.8, h], [r * 0.7, h - 0.8]], 14), x, y, z); for (const k of [0.3, 0.5, 0.7]) O.D.fL('chapaG', aro(r * 1.02, 0.16, 16, 5), x, y + h * k, z, 0.12); O.D.fL('glowS', cil(r * 0.7, r * 0.7, 0.1, 12), x, y + h - 0.7, z); },
  grua(O, x, y, z) { O.arbol(x, y + 0.7, z, 1.5, 'ceiba', 0); O.D.fL('chapaB', torno('macetaEFE', [[1.5, 0], [1.6, 0.6], [1.3, 0.9], [0, 0.9]], 14), x, y, z); },
  obuses(O) { for (let i = 0; i < 6; i++) O.D.fL(i % 2 ? 'quitina' : 'quitina2', vaina(), 34.7 + i * 1.05, 0.95, 36.9, 0, 0, 0, 0.42, 0.95, 0.42); },
  asamblea(O) { for (const [x, z] of [[-10.6, -9.6], [10.6, 9.6], [-10.6, 9.6], [10.6, -9.6]]) follaje(O, O.piezas(x, O.A, z), 0, 0.5, 0, 26, 0.7, 0.6); },
  hangar(O) { for (const [x, z] of [[-28.6, -20.6], [-56, 20.6], [-28.2, 20.8]]) follaje(O, O.piezas(x, 0, z), 0, 0.5, 0, 24, 0.8, 0.7); },
  taller(O) { O.unidad('este_explorador', -1.6, 0, -17.2, PI / 2, [2.2, 1.7, 4.6]); follaje(O, O.piezas(-24.8, 0, -36.8), 0, 0.6, 0, 26, 0.8, 0.7); },
  cerebro(O) { for (const [x, z] of [[-3, 36.8], [24.8, 15.2]]) follaje(O, O.piezas(x, 0, z), 0, 0.6, 0, 26, 0.8, 0.7); },
  cubierta(O) { for (const [x, z, s, t] of [[14.4, -20.6, 0.8, 'palmera'], [47.6, -37, 0.75, null], [56.6, -16, 0.7, null], [23.5, -36.6, 0.7, 'palmera']]) O.arbol(x, O.A, z, s, t); for (const [x, z] of [[14.4, -36.6], [39.6, -36.8], [29, -15.4], [56.4, -36.4]]) follaje(O, O.piezas(x, O.A, z), 0, 0.3, 0, 22, 0.9, 0.6); },
};
const K0 = (O, a, b = 0) => b + (O.K.rnd() - 0.5) * a * 0.5;
