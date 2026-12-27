import * as THREE from 'three';
import { mat4 } from '../kit.js';
import { esfera, cono, hoja, torno } from '../formas.js';
import { capital, armas } from './comun.js';
import { Urbe, columna, arco, Y0, PI2 } from './urbe.js';

/** Roma, capital de la Nueva Roma. Se entra por el Arco de Triunfo, se cruza el Foro y se termina en la arena del Nuevo Coliseo. */
const SIN = { nav: false }, NADA = { nav: false, collide: false }, UNO = new THREE.Matrix4();
const aguila = (K, x, y, z, s, yaw = 0) => { if (!K.building) return; const B = K.det.marco(x, y, z, yaw), D = K.det.en(B), m = 'dorado'; D.fL(m, esfera(10), 0, 0, 0, 0, 0, 0, 0.18 * s, 0.34 * s, 0.16 * s); D.fL(m, esfera(8), 0, 0.4 * s, -0.05 * s, 0, 0, 0, 0.11 * s); D.fL(m, cono(6), 0, 0.38 * s, -0.18 * s, -PI2, 0, 0, 0.04 * s, 0.14 * s, 0.04 * s); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) D.fL(m, hoja(), k * 0.14 * s, 0.16 * s, 0, PI2, 0, k * (-1.9 + i * 0.26), (1.05 - i * 0.12) * s); };
const fronton = (K, mat, x, y, z, yaw, w, h, d) => { if (!K.building) return; const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(([a, b]) => new THREE.Vector2(a, b))); K.geo(mat, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), mat4(x, y, z, 0, yaw)); };

export default capital({
  fac: 'NRE', name: 'Roma', blurb: 'La Vía Sacra pasa por el Arco de Triunfo, cruza el Foro y termina en la arena del Nuevo Coliseo. Ahí espera el Prefecto con su guardia.', seed: 7531, hour: 16.4, sol: { latitudeDeg: 41.9, dayOfYear: 250 }, mini: [150, 136, 112],
  weather: { cloudCoverage: 0.3, cloudDensity: 1.3, turbidity: 2.9, fogDensity: 1.3 },
  mats: {
    calle: ['concrete_floor', 0x8e867a, { scale: 1.6 }], ace: ['concrete_floor', 0xcabda2], plaza: ['brick', 0xd8ccb8, { scale: 1.9 }], m1: ['plaster', 0xd9a066], m2: ['plaster', 0xcf8258], m3: ['plaster', 0xe0c79a], m4: ['brick', 0xd0a078], m5: ['plaster', 0xc0694c], zoc: ['concrete', 0xc9bda2], corn: ['plaster', 0xeee4cc], marmol: ['plaster', 0xeee6d6], teja: ['corrugated', 0x9c4f30],
    pano: { c: 0x6a1c5e, r: 0.92, doble: 1 }, dorado: { c: 0xe0ac40, r: 0.28, m: 0.75 }, arena: ['sand', 0xe0c494], t1: { c: 0x7a1f2c, r: 0.95 }, t2: { c: 0x5a2468, r: 0.95 }, t3: { c: 0xe0cfa0, r: 0.95 }, a1: { c: 0x5a1d28, r: 0.35, m: 0.3 }, traver: ['concrete', 0xe6dcc4],
  },
  letreros: { textos: ['TABERNA', 'THERMAE', 'PISTOR', 'CAFFÈ AUGUSTO', 'SPQR', 'TRATTORIA', 'GLADIVS', 'ARGENTARIVS', 'LIBRARIVS', 'VINVM ET OLEVM', 'FORNO', 'AVE CAESAR', 'LEGIO X', 'PONTIFEX', 'FARMACIA', 'BARBIERE'], estilos: [['#e8dcc0', '#7a1f2c', '#7a1f2c'], ['#6a1c5e', '#f0d890', '#d8a83c'], ['#7a1f2c', '#f4e8cc', '#d8a83c'], ['#d9c49a', '#3a2a20', '#3a2a20']], letra: '"Trajan Pro","Times New Roman",serif' },
  bases: { oeste: { x: -152, z: 0, yaw: -PI2 }, este: { x: 146, z: 132, yaw: PI2 } },
  flags: [{ id: 'A', name: 'Arco de Triunfo', x: -68, z: -3 }, { id: 'B', name: 'Acueducto', x: -66, z: 66 }, { id: 'C', name: 'Foro', x: 8, z: -40 }, { id: 'D', name: 'Mercado de Trajano', x: 8, z: 44 }, { id: 'E', name: 'Coliseo', x: 104, z: 0 }],
  build(K) {
    const U = new Urbe(K, { muros: ['m1', 'm2', 'm3', 'm5', 'm1', 'm4'], casa: ['plasterY', 'plasterR', 'plaster'], vano: ['arco', 'postigo', 'postigo'], vanoP: 'postigo', postigos: ['post', 'made', 'verd'], w: 1.15, h: 1.95, sill: 0.75, pb: 4, piso: 3.3, pisos: [3, 4], techo: 'cuatro', tejado: 'teja', vidriera: ['vidriera', 'persiana'], toldo: 0.6, hiedra: 0.16, ropa: 0.4, luces: 0.03, bandera: 0.1, farol: 'gas', arbol: 'pino', casaTecho: 'terrace', zocalo: true });
    const y = Y0; U.calzada(0, 0, 440, 440, 'calle'); U.calzada(-14, 0, 230, 11, 'plaza', 0, 0.07); U.calzada(-70, -2, 26, 44, 'plaza', 0, 0.09); U.calzada(48, 0, 24, 120, 'plaza', 0, 0.09); U.calzada(8, -42, 44, 56, 'plaza', 0, 0.09); U.calzada(8, 44, 44, 52, 'ace', 0, 0.09);
    // manzanas
    for (const [x, z, w, d, yaw, o] of [
      [-103, -34, 34, 38, 0.02, {}], [-103, 34, 34, 36, -0.02, {}], [-103, -88, 32, 40, 0.05, {}], [-101, 90, 30, 42, -0.06, {}], [-104, -146, 34, 44, 0, { casas: 0.1 }], [-104, 150, 34, 40, 0, { casas: 0.1 }],
      [-37, -37, 30, 40, 0, {}], [-35, 40, 30, 38, 0.05, {}], [-37, -92, 34, 40, -0.04, {}], [-35, 98, 32, 42, 0.03, {}], [-40, -148, 40, 40, 0, { casas: 0.1 }], [-38, 152, 40, 36, 0, { casas: 0.1 }],
      [10, -98, 38, 28, 0.02, {}], [10, 96, 40, 34, 0, {}], [14, -148, 46, 40, 0, { casas: 0.1 }], [16, 150, 44, 36, 0, { casas: 0.1 }],
      [66, -98, 40, 38, 0.06, {}], [64, 98, 36, 38, -0.04, {}], [74, -150, 44, 38, 0, { casas: 0.1 }], [70, 152, 40, 36, 0, { casas: 0.1 }], [124, -102, 44, 36, -0.05, {}], [136, -150, 50, 38, 0, { casas: 0.1 }], [172, -60, 20, 74, 0, { casas: 0 }], [172, 44, 18, 66, 0, { casas: 0 }], [172, -112, 16, 24, 0, { casas: 0 }],
      [-158, -96, 34, 40, 0.03, { casas: 0.1 }], [-160, 96, 32, 44, 0, { casas: 0.1 }], [-160, -150, 34, 40, 0, { casas: 0.1 }], [-160, 152, 32, 36, 0, { casas: 0.1 }],
    ]) U.manzana(x, z, w, d, yaw, { pasos: 'nsew', ...o });

    // Arco de Triunfo, a caballo de la Vía Sacra
    const ax = -70, F = K.frame(ax, 0, PI2);
    arco(K, 'marmol', ax, y, 0, PI2, 12.5, 18, 7.5, 7.4, 11.5); for (const s of [-1, 1]) arco(K, 'marmol', ...((q) => [q[0], y, q[1]])(F(s * 9.2, 0)), PI2, 6, 18, 7.5, 3.4, 6.4);
    if (K.building) {
      const P = K.det.en(K.det.marco(ax, y, 0, PI2)); for (const s of [-1, 1]) { P.L('zoc', 0, 13.2, 0, 25.2, 0.8, 8.8); P.L('zoc', 0, 17.9, 0, 25, 0.7, 8.6); P.L('dorado', 0, 12.3, s * 4, 23, 0.5, 0.2); for (const a of [-10.9, -7, -5.3, 5.3, 7, 10.9].filter((_, i) => i % 5 && i % 5 !== 0 || i === 0 || i === 5)) { const [cx, cz] = F(a, s * 4.4); columna(K, cx, y, cz, 12.8, 0.52, 'traver', { nav: Math.abs(a) > 5 }); } P.L('m5', -9.2, 9.2, s * 3.82, 3.6, 2.6, 0.1); P.L('m5', 9.2, 9.2, s * 3.82, 3.6, 2.6, 0.1); }
      const B = K.det.marco(ax, y, 0, PI2); U.letrero(B, 0, 15.6, -3.9, 15, 2.6, 'SENATVS POPVLVSQVE ROMANVS'); U.letrero(new THREE.Matrix4().multiplyMatrices(B, K.det.marco(0, 0, 0, Math.PI)), 0, 15.6, -3.9, 15, 2.6, 'ROMA INVICTA MMC');
      K.box('zoc', ax, y + 18.2, 0, 4, 1.6, 6, 0, SIN); aguila(K, ax, y + 22, 0, 5.4, PI2); for (const s of [-9, 9]) aguila(K, ax, y + 19.4, s, 2.2, PI2);
    }
    // Acueducto: baja del norte, cruza la plaza y sigue al este
    const agua = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 8.4), a = Math.atan2(-(z1 - z0), x1 - x0), p = L / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; arco(K, 'm4', x, y, z, a, p, 11, 2.6, p - 1.9, 8.8); if (K.building) for (const s of [-1, 1]) { const [ux, uz] = K.frame(x, z, a)((s * p) / 4, 0); arco(K, 'm4', ux, y + 11.5, uz, a, p / 2, 4.4, 2, p / 2 - 1.1, 3.4); K.nav.pop(); K.nav.pop(); } if (K.building) { const P = K.det.en(K.det.marco(x, y, z, a)); P.L('traver', 0, 11.25, 0, p, 0.5, 3.1); P.L('traver', 0, 16.1, 0, p, 0.45, 2.7); P.L('m4', 0, 16.8, 1.05, p, 1, 0.4); P.L('m4', 0, 16.8, -1.05, p, 1, 0.4); } } };
    agua(-81, 118, -81, 76); agua(-78, 70, -54, 70.2); agua(-81, -180, -81, -58);
    // Foro: templo, curia, columnas y tribuna
    const templo = (x, z, yaw, w, d, h) => {
      const T = K.frame(x, z, yaw); K.box('traver', x, y - 0.2, z, w + 1.6, 1.5, d + 1.6, yaw); if (!K.building) return; const P = K.det.en(K.det.marco(x, y, z, yaw)); for (let i = 0; i < 5; i++) K.box('traver', ...((q) => [q[0], y - 0.2, q[1]])(T(0, -d / 2 - 1 - i * 0.42)), w * 0.7, 1.5 - (i + 1) * 0.25, 0.44, yaw, SIN);
      const n = 6; for (let i = 0; i < n; i++) columna(K, ...((q) => [q[0], y + 1.3, q[1]])(T(-w / 2 + 0.8 + (i * (w - 1.6)) / (n - 1), -d / 2 + 0.8)), h, 0.5, 'marmol', { nav: false }); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) columna(K, ...((q) => [q[0], y + 1.3, q[1]])(T(s * (w / 2 - 0.8), -d / 2 + 0.8 + (i * (d - 1.6)) / 4)), h, 0.5, 'marmol', { nav: false });
      K.box('m3', ...((q) => [q[0], y + 1.3, q[1]])(T(0, d * 0.13)), w - 3.6, h, d * 0.62, yaw, SIN); P.L('puer', 0, 1.3 + h * 0.34, d * 0.13 - d * 0.31 - 0.05, 2.6, h * 0.68, 0.12); P.L('corn', 0, 1.3 + h + 0.5, 0, w + 0.6, 1, d + 0.6); P.L('dorado', 0, 1.3 + h + 0.5, -d / 2 - 0.32, w * 0.9, 0.34, 0.06); fronton(K, 'marmol', x, y + 2.3 + h, z, yaw, w + 1.2, w * 0.2, d + 1); aguila(K, x, y + 2.3 + h + w * 0.2 + 0.9, z, 2, yaw);
    };
    templo(26, -60, 0.0, 15, 17, 8.2); templo(-6, -61, 0, 11, 15, 7); U.casa(28.5, -29, 9, 14, PI2, 2, { ...U.E, casa: ['plaster'], casaTecho: 'gable' });
    for (const [x, z, h] of [[-9, -34, 7.4], [-4, -34, 7.4], [1, -34, 3.1], [6, -34, 7.4], [11, -34, 5], [-9, -26, 2.4], [15, -46, 7], [15, -22, 7]]) { columna(K, x, y, z, h, 0.5, 'marmol'); if (h > 7 && K.building) K.box('zoc', x, y + h, z, 1.7, 0.6, 1.7, 0, SIN); } K.box('traver', -1.5, y + 8, -34, 7, 0.9, 1.6, 0, SIN);
    if (K.building) { for (const [x, z, a] of [[3, -30, 0.7], [-3, -28, 2.1], [12, -40, 1.2]]) { K.geo('marmol', K.det.cil(0.5, 0.46, 3.4, 14), mat4(x, y + 0.5, z, 0, a, PI2)); K.nav.push({ x, z, hx: 1.7, hz: 0.5, yaw: a, y0: y, y1: y + 1 }); } K.cyl('zoc', 8, y, -47, 1.5, 1.4, 2.6, 16); K.geo('dorado', torno('estatua', [[0.5, 0], [0.42, 0.9], [0.5, 1.6], [0.34, 2.1], [0.16, 2.3], [0.22, 2.55], [0.16, 2.8], [0, 2.86]], 14), mat4(8, y + 2.6, -47), { collide: false }); }
    // Columna historiada y Mercado
    columna(K, 27, y, 22, 24, 1.5, 'marmol'); aguila(K, 27, y + 26.4, 22, 4, PI2); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, x = 34 - Math.cos(a) * 9.5, z = 50 + Math.sin(a) * 26; U.edificio({ x: x - 4, z, w: 8.2, d: 8, yaw: PI2 - a * 0.5 + Math.PI, pisos: 3, mat: 'm4', caras: { n: 'calle', s: 'patio', e: 'patio', w: 'patio' }, E: { ...U.E, vano: 'arco', techo: 'plano', cornisa: true, azotea: [], tienda: 0.8 } }); }
    for (const [x, z, a] of [[-8, 26, 0], [-1, 26, 0], [6, 26, 0], [-8, 36, Math.PI], [-1, 36, Math.PI], [-9, 52, 0.1], [-2, 53, 0], [5, 52, -0.1], [-9, 62, Math.PI], [-1, 62, Math.PI]]) U.puestoFeria(x, z, a);
    // Plaza del Coliseo y la arena
    U.monumento('NRE_monumento', 104, 0, { g: 5.42, corta: [[-46, 5.3, -3.6, -18, 12.6, 3.6], [18, 5.3, -3.6, 40, 11.6, 3.6], [-3.4, 5.3, 26, 3.4, 11.6, 54], [-3.4, 5.3, -54, 3.4, 11.6, -26]] });
    K.slabs.push({ x: 104, z: 0, hx: 20, hz: 28, yaw: 0, y: y + 0.14 }); if (K.building) {
      K.geo('arena', new THREE.CircleGeometry(1, 40).rotateX(-PI2), mat4(104, y + 0.14, 0, 0, 0, 0, 20.4, 1, 28.4), { surface: 'sand' });
      const alto = (d) => 1.2 + d * 0.68; for (const [dx, dz, ini, fin] of [[-1, 0, 20.5, 38], [1, 0, 20.5, 38], [0, 1, 28.5, 46], [0, -1, 28.5, 46]]) for (let k = 0; k < 6; k++) { const l = (fin - ini) / 6, q = ini + (k + 0.5) * l, h = Math.min(7.2, alto(q - ini)); for (const s of [-1, 1]) K.box('m4', 104 + dx * q + dz * s * 3.9, y - 0.1, dz * q + dx * s * 3.9, dx ? l : 0.5, h, dx ? 0.5 : l, 0); }
      for (const [x, z, h] of [[96, -14, 3.2], [112, 13, 2.6], [95, 12, 1.5], [113, -12, 1.4]]) columna(K, x, y + 0.1, z, h, 0.62, 'marmol');
    }
    for (const [x, z, a, l] of [[98, 0, PI2, 5], [110, 4, PI2, 5], [104, 16, 0, 5], [104, -17, 0, 5], [92, 6, 0.6, 4], [115, -4, 0.4, 4]]) K.sandbags(x, z, l, a); K.crates(108, -8, 4); K.crates(100, 9, 4);
    // árboles, faroles, autos y defensas
    for (const s of [-1, 1]) { U.arboles(-120, s * 8.6, -86, s * 8.6, 9, 'pino'); U.arboles(-54, s * 8.2, -20, s * 8.2, 9, 'pino'); U.arboles(40, s * 20, 40, s * 74, 8, 'cipres', [0.75, 1]); U.farolas(-122, s * 6.6, -20, s * 6.6, 17); U.farolas(-14, s * 6.8, 34, s * 6.8, 16, 'antorcha'); }
    U.autos(-84, -116, -84, -62, 5, ['auto', 'auto', 'combi']); U.autos(-62, -112, -62, -62, 4, ['auto']); U.autos(-12, 78, 28, 78, 3); U.autos(34, 118, 34, 82, 3); U.autos(-122, 62, -90, 62, 3); U.autos(-18, -120, 32, -120, 4); U.autos(42, -118, 42, -76, 3);
    U.barricada(-92, 0, PI2, 10); U.barricada(-52, 2, PI2, 10); U.barricada(-14, -4, PI2, 9); U.barricada(40, 4, PI2, 10); U.barricada(-66, 44, 0, 9); U.barricada(-66, -58, 0, 9); U.barricada(34, -74, 0, 8); for (const [x, z, r] of [[-58, 12, 2.6], [-80, -20, 2], [20, 6, 2.2], [-20, 62, 2.4], [44, -34, 2.4], [48, 40, 2], [-18, -66, 2.2]]) U.escombro(x, z, r, 'm3');
    for (const [x, z, a] of [[-74, -14, PI2], [-60, -14, PI2], [2, -48, 0.2], [18, 36, 1.2], [14, 58, 0.3]]) K.sandbags(x, z, 5, a); for (const [x, z, a, n] of [[-68, 56, 0, 2], [6, 12, 0, 2], [48, -16, PI2, 2], [48, 18, PI2, 2]]) K.jersey(x, z, a, n);
    for (const x of [-57, 40]) for (const s of [-1, 1]) if (K.building) K.estandarte(x, s * 11, PI2, 'pano');
    K.base('oeste', -152, 0, -PI2); K.base('este', 146, 132, PI2);
    armas(K, this, [['mg', -62, -11, PI2, 'este', 'A'], ['mg', -58, 60, PI2 + 0.2, 'este', 'B'], ['aa', -60, 82, PI2, 'este', 'B'], ['mg', 2, -18, PI2, 'este', 'C'], ['mg', 16, 30, PI2, 'este', 'D'], ['aa', 20, -46, PI2, 'este', 'C'], ['obus', 58, 62, PI2, 'este', 'D'], ['mg', 56, -8, PI2, 'este', 'E'], ['mg', 56, 9, PI2, 'este', 'E'], ['mg', 116, 0, PI2, 'este', 'E']]);
    U.horizonte('francesa', { tinte: [0xf2c89a, 0xe8b088, 0xf6dcb4, 0xd89a78], alto: (x, z) => (x > 0 ? 0.42 : 0.28) });
  },
});
