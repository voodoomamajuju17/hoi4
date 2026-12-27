import { esfera, cil, cono, aro, rueda, torno, recorte, chakana, estrella, da, PI } from '../formas.js';

/**
 * Sacsayhuamán: piedra encastrada, oro y turquesa. Muros de bloques con hornacinas, soles por lámparas, mantas de aguayo, quipus que cuelgan
 * del techo y, en el foso, el disco de Inti juntando la luz que baja por el óculo.
 */
const TELA = ['aguR', 'oro', 'aguT', 'aguN', 'aguR', 'aguB'];
const sol = (Q, a, h, b, r, mat = 'oro', n = 16) => { Q.f(mat, recorte(`sol${n}`, estrella(n, 1, 0.68), 0.06), a, h, b, 0, 0, 0, r, r, 1); Q.f(mat, cil(1, 1, 0.1, 24), a, h, b + 0.05, PI / 2, 0, 0, r * 0.56, 1, r * 0.56); Q.fc('oro2', rueda(1, 0.08, 24, 5), a, h, b + 0.11, 0, 0, 0, r * 0.5, r * 0.5, 0.6); for (const s of [-1, 1]) Q.fc('oro2', esfera(6), a + s * r * 0.17, h + r * 0.1, b + 0.11, 0, 0, 0, r * 0.07, r * 0.04, 0.03); Q.fc('oro2', cil(1, 1, 1, 6), a, h - r * 0.17, b + 0.11, 0, 0, PI / 2, r * 0.03, r * 0.24, 0.03); };
const CHA = () => recorte('cha', chakana(1), 0.08), NICHO = [[-0.42, 0], [0.42, 0], [0.32, 1.15], [-0.32, 1.15]];
const cantaro = (Q, a, h, b, s = 1, m = 'barro') => { Q.f(m, torno('aribalo', [[0.05, 0], [0.2, 0.14], [0.3, 0.36], [0.22, 0.6], [0.09, 0.74], [0.08, 0.9], [0.17, 1]], 12), a, h, b, 0, 0, 0, s); Q.fc('aguN', aro(0.29, 0.025, 14, 4), a, h + 0.4 * s, b, 0, 0, 0, s); };
const manta = (Q, a, h, b, w, d, capa = 'L') => { const n = TELA.length; for (let i = 0; i < n; i++) Q[capa](TELA[i], a - w / 2 + (w * (i + 0.5)) / n, h, b, w / n, 0.05, d); };

export default {
  sup: 'concrete', camaAlto: 1.5,
  brillo: 1.75, luces: { fria: 0xffecc4, calida: 0xffd28a, blanca: 0xfff0cc, plasma: 0xffc24a, afuera: 0xfff0c8 },
  mats: {
    chapaB: ['plaster', 0xe6cfa2], chapaG: ['rock', 0xd2b48c], chapaR: { c: 0x2fa7a2, r: 0.45, m: 0.1 }, piso: ['concrete', 0xe0c698], pisoO: ['concrete', 0xc4aa80], filo: { c: 0xd6a63c, r: 0.4, m: 0.3 }, negro: { c: 0x3a2e26, r: 0.8 },
    piedraA: ['rock', 0xe6d3b0], madera: ['wood', 0x9a6f46], piedraB: ['rock', 0xc7ab84], oro: { c: 0xe2ad35, r: 0.3, m: 0.42 }, oro2: { c: 0xa8741c, r: 0.4, m: 0.4 }, barro: { c: 0xa5502f, r: 0.7 },
    aguR: { c: 0xb3252a, r: 0.95 }, aguT: { c: 0x1f9f98, r: 0.95 }, aguN: { c: 0x2a2126, r: 0.95 }, aguB: { c: 0xeee2c8, r: 0.95 }, cristal: { c: 0x39c9c2, r: 0.12, m: 0.1, e: 0x0f7f7c, i: 0.7 }, solar: { c: 0x1d2f6a, r: 0.15, m: 0.3 }, cuero: { c: 0x7a5230, r: 0.8 },
    glowF: { c: 0x140e04, e: 0xffdf9a, i: 6 }, glowC: { c: 0x140c04, e: 0xffc25a, i: 6 }, glowT: { c: 0x041010, e: 0x3ff0e0, i: 2.6 },
  },
  junta(O, x0, z0, x1, z1, y) {                        // losas de distinto ancho, encastradas
    const K = O.K, D = O.D; for (let z = z0; z < z1 - 0.3; ) { const l = Math.min(K.r(1.7, 2.6), z1 - z); if (z > z0) D.c('surco', (x0 + x1) / 2, y, z, x1 - x0, 0.02, 0.05); for (let x = x0 + K.r(1, 3); x < x1 - 0.5; x += K.r(1.6, 3.6)) D.c('surco', x, y, z + l / 2, 0.05, 0.02, l); z += l; }
  },
  viga(O, p, L, yaw) { const [x, y, z] = p(0); O.D.L('madera', x, y - 0.24, z, L, 0.36, 0.4, 0, yaw, 0); O.D.c('oro', x, y - 0.44, z, L, 0.04, 0.24, 0, yaw, 0); for (const s of [-1, 1]) { const [a, b, c] = p(s * (L / 2 - 0.35)); O.D.L('piedraB', a, b - 0.5, c, 0.7, 0.9, 0.7, 0, yaw, 0); O.D.L('piedraA', a, b - 1.05, c, 0.5, 0.3, 0.5, 0, yaw, 0); } },
  lampara(O, x, y, z, L, eje, luz) { const Q = O.piezas(x, y, z); Q.f('oro', recorte('sol16', estrella(16, 1, 0.68), 0.06), 0, 0.02, 0, PI / 2, 0, 0, 0.85, 0.85, 1); Q.f(luz, cil(0.42, 0.42, 0.06, 20), 0, -0.05, 0); Q.fc('oro2', cil(0.03, 0.03, 0.5, 5), 0, 0.28, 0); if (L > 2.8) for (const s of [-1, 1]) { const q = eje === 'x' ? [s * 1.3, 0] : [0, s * 1.3]; Q.f(luz, esfera(8), q[0], -0.02, q[1], 0, 0, 0, 0.13); Q.fc('oro', aro(0.2, 0.03, 12, 5), q[0], -0.02, q[1]); } },
  aplique(O, x, y, z, yaw) { sol(O.piezas(x, y, z, yaw), 0, 0, 0.06, 0.45); O.D.L('glowC', x + Math.sin(yaw) * 0.12, y - 0.55, z + Math.cos(yaw) * 0.12, 0.2, 0.1, 0.1, 0, yaw, 0); },
  pared(O, W) {
    const K = O.K, { h, w, s } = W, filas = h > 4.2 ? 3 : 2, al = 0.92;
    for (let f = 0; f < filas; f++) for (let t = 0; t < w - 0.05; ) { const l = Math.min(K.r(0.8, 1.9), w - t), r = w - t - l < 0.4 ? w - t : l, Q = W.Q(s + t + r / 2), g = K.r(0.06, 0.13); Q.c(K.rnd() < 0.6 ? 'piedraA' : 'piedraB', 0, f * al + al / 2, g / 2, r - 0.045, al - 0.045, g); t += r; }
    const b = filas * al + 0.03; W.tira('aguR', b, 0.09, 0.05); W.tira('oro', b + 0.09, 0.05, 0.06); W.tira('aguT', b + 0.14, 0.09, 0.05); W.tira('aguN', b + 0.23, 0.04, 0.05); W.tira('aguB', b + 0.27, 0.05, 0.05);
    if (h > 4.2) { W.tira('piedraB', h - 0.45, 0.45, 0.3); W.tira('oro', h - 0.52, 0.07, 0.34); }
    if (h > 3 && W.costilla) W.cada(h > 6 ? 6.5 : 5, (t, i) => {
      const Q = W.Q(t), n = h > 6 ? 4.1 : 1.35; if (w < 2.2) return;
      if (i % 3 === 2) { Q.f('chapaR', CHA(), 0, n + 0.6, 0.06, 0, 0, 0, 0.62, 0.62, 1); Q.f('oro', CHA(), 0, n + 0.6, 0.12, 0, 0, 0, 0.34, 0.34, 1); return; }
      Q.f('piedraB', recorte('marcoN', [[-0.62, -0.18], [0.62, -0.18], [0.48, 1.4], [-0.48, 1.4]], 0.16, [NICHO]), 0, n, 0.09); Q.L('negro', 0, n + 0.57, 0.015, 0.74, 1.13, 0.02); Q.c('glowC', 0, n + 0.03, 0.05, 0.5, 0.04, 0.05);   // hornacina
      if (i % 3) cantaro(Q, 0, n + 0.05, 0.12, 0.95); else { Q.f('oro', cil(0.12, 0.2, 0.5, 8), 0, n + 0.3, 0.12); Q.f('oro', esfera(8), 0, n + 0.68, 0.12, 0, 0, 0, 0.14, 0.17, 0.12); Q.f('oro', cil(0.2, 0.26, 0.12, 6), 0, n + 0.88, 0.12); }
    });
  },
  columna(O, x, y, z, h) { const Q = O.piezas(x, y, z); [[1.3, 0, 0.9], [1.12, 0.9, 1.2], [0.94, 2.1, 3.7], [1.12, 5.8, 0.9], [1.34, 6.7, 1.3]].forEach(([l, a, k], i) => Q.L(i % 2 ? 'piedraB' : 'piedraA', 0, a + k / 2, 0, l, k - 0.02, l)); for (const a of [0.9, 2.1, 5.8]) Q.L('oro', 0, a, 0, 1.18, 0.08, 1.18); da(4, (a) => { Q.f('chapaR', CHA(), Math.sin(a) * 0.49, 4, Math.cos(a) * 0.49, 0, a, 0, 0.32, 0.32, 1); Q.fc('glowT', cil(0.09, 0.09, 0.05, 6), Math.sin(a) * 0.55, 4, Math.cos(a) * 0.55, PI / 2, a); }); },
  mesa(O) {                                            // altar escalonado con la chakana de oro
    const y = O.A, D = O.D; for (const [r, a, h, m] of [[2.35, 0, 0.32, 'piedraB'], [2.05, 0.32, 0.32, 'piedraA'], [1.8, 0.64, 0.3, 'piedraB']]) D.fL(m, recorte('chaM', chakana(1), 1), 0, y + a + h / 2, 0, PI / 2, 0, 0, r, r, h); D.fL('oro', recorte('cha', chakana(1), 0.08), 0, y + 0.97, 0, PI / 2, 0, 0, 1.55, 1.55, 1); D.fL('glowC', cil(0.5, 0.5, 0.05, 24), 0, y + 1.0, 0);
    da(4, (a) => cantaro(O.piezas(Math.cos(a + PI / 4) * 1.75, y, Math.sin(a + PI / 4) * 1.75), 0, 0, 0, 0.9)); da(4, (a) => D.fL('glowT', cil(0.12, 0.12, 0.05, 6), Math.cos(a) * 1.2, y + 1.03, Math.sin(a) * 1.2));
  },
  banco(O, x, y, z, a, Q) { Q.L('piedraA', 0, 0.4, 0, 2.6, 0.8, 0.8); Q.L('piedraB', 0, 0.1, 0, 2.7, 0.2, 0.9); manta(Q, 0, 0.83, 0, 2.2, 0.86); },
  cajon(O, x, y, z, s, yaw, rojo) { const Q = O.piezas(x, y, z, yaw); if (rojo) { Q.L('cuero', 0, s * 0.4, 0, s * 0.96, s * 0.8, s * 0.96); manta(Q, 0, s * 0.82, 0, s * 0.98, s * 0.5); for (const k of [-1, 1]) Q.c('oro', k * s * 0.3, s * 0.42, 0, 0.06, s * 0.86, s); } else { Q.L('piedraA', 0, s * 0.42, 0, s * 0.98, s * 0.84, s * 0.98); Q.c('piedraB', 0, s * 0.1, 0, s * 1.04, s * 0.16, s * 1.04); for (const k of [-1, 1]) Q.fc('chapaR', CHA(), 0, s * 0.45, k * s * 0.5, 0, 0, 0, s * 0.2, s * 0.2, 0.6); } },
  bulto(O, x, y, z, w, h, d, yaw, F, rojo) {           // tres piedras encastradas, o un fardo de lana con su manta
    const Q = O.piezas(x, y, z, yaw); if (rojo) { for (const [a, b] of [[-w * 0.26, 0], [w * 0.26, 0], [0, h * 0.5]]) { Q.f('aguB', cil(1, 1, w * 0.46, 10), a, b + h * 0.25, 0, 0, 0, PI / 2, h * 0.27, 1, d * 0.5); for (const k of [-0.16, 0.16]) Q.fc('aguR', cil(1, 1, 0.12, 10), a + k * w, b + h * 0.25, 0, 0, 0, PI / 2, h * 0.28, 1, d * 0.51); } return; }
    Q.L('piedraA', -w * 0.2, h * 0.27, 0, w * 0.6 - 0.03, h * 0.54, d); Q.L('piedraB', w * 0.3, h * 0.36, 0, w * 0.4 - 0.03, h * 0.72, d * 0.96); Q.L('piedraB', -w * 0.29, h * 0.77, 0, w * 0.4 - 0.03, h * 0.45, d * 0.97); Q.L('piedraA', w * 0.09, h * 0.77, 0, w * 0.35, h * 0.45, d); Q.L('piedraA', w * 0.38, h * 0.86, 0, w * 0.24 - 0.02, h * 0.28, d * 0.94);
    for (const k of [-1, 1]) { Q.fc('chapaR', CHA(), 0, h * 0.5, k * d * 0.5, 0, 0, 0, 0.42, 0.42, 1); Q.fc('oro', CHA(), 0, h * 0.5, k * d * 0.53, 0, 0, 0, 0.2, 0.2, 1); }
  },
  tambor(O, x, y, z) { cantaro(O.piezas(x, y, z), 0, 0, 0, 1.12); },
  consola(O, x, y, z, yaw, w) { const Q = O.piezas(x, y, z, yaw); Q.L('piedraA', 0, 0.44, 0, w, 0.88, 0.7); Q.L('oro', 0, 0.92, 0, w + 0.06, 0.07, 0.78, 0.12); for (let i = 0, n = Math.round(w / 0.45); i < n; i++) { const a = -w / 2 + (w * (i + 0.5)) / n; Q.f(i % 3 ? 'cristal' : 'glowT', cono(4), a, 1.16 + (i % 2) * 0.08, -0.16, 0, PI / 4, 0, 0.1, 0.4 + (i % 2) * 0.16, 0.1); Q.fc('barro', cil(0.09, 0.11, 0.09, 8), a, 1, 0.14); } sol(Q, 0, 0.5, 0.36, 0.26, 'oro', 16); },
  rack(O, x, y, z, L, yaw, alto, F, n) {               // el archivo: quipus colgados de varas de oro
    const Q = O.piezas(x, y, z, yaw), K = O.K; for (const s of [-1, 1]) { Q.L('piedraB', s * (L / 2 - 0.25), alto / 2, 0, 0.5, alto, 0.9); } Q.L('piedraA', 0, 0.2, 0, L, 0.4, 0.95); Q.L('piedraA', 0, alto - 0.1, 0, L, 0.24, 0.98); Q.L('negro', 0, alto / 2, 0, L - 0.9, alto - 0.5, 0.1);
    for (const s of [-1, 1]) { Q.fc('oro', cil(0.035, 0.035, L - 0.9, 6), 0, alto - 0.34, s * 0.34, 0, 0, PI / 2); for (let i = 0, m = n * 4; i < m; i++) { const a = -L / 2 + 0.55 + ((L - 1.1) * (i + 0.5)) / m, l = K.r(0.7, 1.45), t = TELA[(i * 5 + (s > 0 ? 2 : 0)) % 6]; Q.c(t, a, alto - 0.34 - l / 2, s * 0.34, 0.03, l, 0.03); for (let q = 0; q < 2; q++) Q.c(t, a, alto - 0.5 - K.r(0.1, l - 0.15), s * 0.34, 0.075, 0.06, 0.075); } }
  },
  cama(O, x, y, z, yaw, F, ocupada) {                  // tambo: nicho bajo de piedra con mantas y cántaro
    const Q = O.piezas(x, y, z, yaw); Q.L('piedraA', 0, 0.28, -0.02, 1.32, 0.56, 1.06); for (const s of [-1, 1]) Q.L('piedraB', s * 0.6, 0.72, 0, 0.14, 1.44, 1.08); Q.L('piedraB', 0, 0.75, -0.5, 1.3, 1.5, 0.12); Q.L('piedraA', 0, 1.46, -0.3, 1.36, 0.14, 0.62); manta(Q, 0, 0.6, 0.1, 1.04, 0.86); Q.f('aguB', cil(0.13, 0.13, 0.9, 8), 0, 0.72, -0.3, 0, 0, PI / 2); if (ocupada) cantaro(Q, 0.3, 1.52, -0.3, 0.5); else Q.f('oro', CHA(), 0, 1.1, -0.42, 0, 0, 0, 0.24, 0.24, 1);
  },
  linea(O) {                                           // se arman alas de cóndor: paneles solares como plumas
    const D = O.D; for (const [x0, x1] of [[-22, -11.5], [-7.5, 1]]) { const x = (x0 + x1) / 2, L = x1 - x0; D.L('piedraB', x, 0.35, -26, L, 0.7, 1.5); D.L('piedraA', x, 0.77, -26, L + 0.1, 0.16, 1.66); for (let i = 0, n = Math.round(L / 3.4); i < n; i++) { const a = x0 + (L * (i + 0.5)) / n, Q = O.piezas(a, 0.86, -26, i % 2 ? 0.1 : -0.1); for (let k = 0; k < 7; k++) { const q = (k - 3) * 0.24; Q.L('solar', q * 1.6, 0.06 + k * 0.012, -Math.abs(q) * 0.3, 0.32, 0.03, 1.3 - Math.abs(q) * 0.5, 0, -q * 0.7, 0); Q.c('oro', q * 1.6, 0.08 + k * 0.012, -Math.abs(q) * 0.3, 0.04, 0.03, 1.32 - Math.abs(q) * 0.5, 0, -q * 0.7, 0); } Q.f('oro', cil(0.16, 0.22, 0.3, 10), 0, 0.16, 0.5); } }
    for (const [x, z] of [[-18.5, -28.3], [-13, -23.7], [-5, -28.3], [-1.2, -23.7]]) { const Q = O.piezas(x, 0, z); Q.f('piedraA', cil(0.55, 0.42, 0.8, 8), 0, 0.4, 0); Q.f('glowC', cil(0.34, 0.34, 0.08, 12), 0, 0.82, 0); Q.f('oro', aro(0.38, 0.06, 16, 6), 0, 0.84, 0); O.luz(x, 1.6, z, O.LUZ.calida, 1.1, 7); O.K.vapores.push([x, 1.1, z]); }
  },
  /** Cuatro pilares escalonados y espejos que juntan el sol en el disco (el disco gira en nucleos.js). */
  nucleo(O, cx, cz) {
    const D = O.D; for (const [r, a, h, m] of [[4.4, 0, 0.45, 'piedraB'], [3.9, 0.45, 0.45, 'piedraA'], [2.9, 0.9, 0.5, 'piedraB'], [2, 1.4, 0.4, 'piedraA']]) D.fL(m, cil(r, r, h, 8), cx, a + h / 2, cz, 0, PI / 8); D.fL('oro', aro(2.9, 0.08, 40, 5), cx, 1.42, cz); D.fL('glowC', cil(1.4, 1.4, 0.06, 24), cx, 1.83, cz);
    da(4, (a) => { const q = a + PI / 4, x = cx + Math.cos(q) * 3.15, z = cz + Math.sin(q) * 3.15, Q = O.piezas(x, 0.9, z, PI / 2 - q); [[1, 0, 2.2], [0.84, 2.2, 3], [0.68, 5.2, 2.6]].forEach(([l, b, k], i) => Q.L(i % 2 ? 'piedraB' : 'piedraA', 0, b + k / 2, 0, l, k, l)); for (const b of [2.2, 5.2, 7.8]) Q.L('oro', 0, b, 0, 1, 0.1, 1); Q.f('oro', recorte('sol16', estrella(16, 1, 0.68), 0.06), 0, 8.7, 0, -0.5, 0, 0, 0.95, 0.95, 1); Q.f('cristal', cil(0.5, 0.5, 0.06, 20), 0, 8.7, 0.05, PI / 2 - 0.5); Q.fc('glowT', cil(0.12, 0.12, 0.05, 6), 0, 1.3, 0.52, PI / 2); });
    D.fL('oro', aro(3.4, 0.16, 40, 6), cx, 15.4, cz); D.fL('oro', aro(2.6, 0.1, 40, 6), cx, 15.5, cz); D.fL('glowF', cil(2.5, 2.5, 0.05, 30), cx, 15.68, cz); O.luz(cx, 14.6, cz, 0xfff0c0, 26, 18, true);
    da(8, (a) => { const Q = O.piezas(cx + Math.cos(a) * 5.6, 0, cz + Math.sin(a) * 5.6, PI / 2 - a); if (Math.round(a * 4 / PI) % 2) Q.fc('oro', CHA(), 0, 0.03, 0, PI / 2, 0, 0, 0.5, 0.5, 0.3); });
  },
  /** La memoria: un pilar con el sol arriba; las cuerdas de alrededor se mecen (nucleos.js). */
  mando(O, cx, cz) { const D = O.D; for (const [r, a, h, m] of [[3.2, 0, 0.36, 'piedraB'], [2.8, 0.36, 0.38, 'piedraA']]) D.fL(m, cil(r, r, h, 12), cx, a + h / 2, cz); for (let i = 0; i < 6; i++) D.fL(i % 2 ? 'piedraA' : 'piedraB', cil(1.05 - i * 0.06, 1.0 - i * 0.06, 0.96, 8), cx, 1.24 + i, cz, 0, i * 0.4); D.fL('oro', aro(2.5, 0.12, 44, 6), cx, 6.7, cz); D.fL('oro', aro(1.8, 0.07, 36, 5), cx, 6.95, cz); da(6, (a) => D.fL('oro', cil(0.05, 0.05, 2.4, 6), cx + Math.cos(a) * 1.25, 6.8, cz + Math.sin(a) * 1.25, 0, -a, PI / 2)); sol(O.piezas(cx, 7.9, cz, -PI / 2), 0, 0, 0, 0.95); sol(O.piezas(cx, 7.9, cz, PI / 2), 0, 0, 0.02, 0.95); D.fL('glowC', aro(2.3, 0.04, 40, 5), cx, 0.78, cz); },
  dron(O, x, y, z, yaw, Q) { Q.f('chapaR', esfera(9), 0, 0, 0, 0, 0, 0, 0.16, 0.16, 0.55); Q.f('oro', cono(6), 0, 0, 0.62, PI / 2, 0, 0, 0.1, 0.22, 0.1); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) Q.L(i % 2 ? 'oro' : 'solar', s * (0.34 + i * 0.27), 0.05 + i * 0.03, -0.1 - i * 0.07, 0.24, 0.03, 0.7 - i * 0.06, 0, s * i * 0.12, s * 0.08); for (const k of [-0.12, 0, 0.12]) Q.c('aguR', k, 0, -0.75, 0.1, 0.02, 0.4, 0, k * 2, 0); },   // cóndor de planeo
  chimenea(O, x, y, z, h, r) { const Q = O.piezas(x, y, z); let a = 0; for (let i = 0; i < 5; i++) { const l = r * (2.3 - i * 0.26), k = h * 0.2; Q.L(i % 2 ? 'piedraB' : 'piedraA', 0, a + k / 2, 0, l, k, l); Q.L('oro', 0, a + k, 0, l + 0.06, 0.12, l + 0.06); a += k; } Q.f('glowC', cil(r * 0.5, r * 0.5, 0.1, 12), 0, h + 0.06, 0); },
  grua(O, x, y, z) {                                   // heliostato: abanico de paneles
    const Q = O.piezas(x, y, z, 0.6); Q.L('piedraA', 0, 0.6, 0, 2.4, 1.2, 2.4); Q.L('piedraB', 0, 1.6, 0, 1.6, 0.8, 1.6); Q.f('oro', cil(0.18, 0.24, 3.4, 10), 0, 3.6, 0); for (let i = 0; i < 13; i++) { const a = (i / 12) * PI, c = Math.cos(a), s = Math.sin(a); Q.L('solar', c * 2.4, 5.2 + s * 2.4, 0.1, 0.62, 2.6, 0.06, -0.25, 0, a - PI / 2); Q.c('oro', c * 2.4, 5.2 + s * 2.4, 0.15, 0.06, 2.7, 0.06, -0.25, 0, a - PI / 2); } sol(Q, 0, 5.2, 0.2, 1.3);
  },
  obuses(O) { for (let i = 0; i < 7; i++) { const x = 34.6 + i * 0.9; O.D.fL('barro', cil(0.26, 0.26, 1.2, 8), x, 0.6, 36.9); O.D.fL('oro', cono(8), x, 1.55, 36.9, 0, 0, 0, 0.27, 0.7, 0.27); O.D.fc('aguT', aro(0.27, 0.03, 12, 4), x, 0.9, 36.9); } },
  asamblea(O) { const y = O.A; sol(O.piezas(-11.7, y + 6, 0, PI / 2), 0, 0, 0.1, 1.35); sol(O.piezas(11.7, y + 6, 0, -PI / 2), 0, 0, 0.1, 1.35); for (const [x, z] of [[-11, -9.8], [11, 9.8], [-11, 9.8]]) { const Q = O.piezas(x, y, z); cantaro(Q, 0, 0, 0, 1.5); cantaro(Q, 0.5, 0, 0.3, 0.9, 'piedraA'); } O.luz(-10.6, y + 5.4, 0, O.LUZ.calida, 3, 9); O.luz(10.6, y + 5.4, 0, O.LUZ.calida, 3, 9); },
  bandera(O, x, y, z, yaw, w, h, Q) { const n = 12; for (let i = 0; i < n; i++) Q.L(TELA[(i * 7 + 1) % 6], 0, -(i + 0.5) * (h / n), 0.03, w, h / n, 0.04); Q.L('oro', 0, 0.05, 0.04, w + 0.4, 0.12, 0.12); for (let i = 0; i < 7; i++) Q.c('aguR', -w / 2 + (w * (i + 0.5)) / 7, -h - 0.15, 0.03, 0.05, 0.32, 0.03); Q.f('oro', CHA(), 0, -h * 0.4, 0.07, 0, 0, 0, w * 0.32, w * 0.32, 0.8); },
  taller(O) { O.unidad('este_explorador', -1.6, 0, -17.2, PI / 2, [2.2, 1.7, 4.6]); },
  cubierta(O) { for (const [x, z] of [[15, -20], [40, -36.4], [56, -36]]) { const Q = O.piezas(x, O.A, z, 0.4); Q.L('piedraA', 0, 0.3, 0, 1.4, 0.6, 1.4); cantaro(Q, 0, 0.6, 0, 1.4); } },
};
