import * as THREE from 'three';
import { mat4 } from '../kit.js';
import { capital, armas } from './comun.js';
import { Urbe, columna, arco, Y0, PI2 } from './urbe.js';
import { azar } from '../naturaleza.js';

/** Cusco, la Qosqo del Reino Celeste: callejones de piedra inca con balcones azules, la Haukaypata y el Qorikancha con su espejo del Sol sobre la loma. */
const SIN = { nav: false }, CX = 112, ALTO = 14.9, R0 = 50, R1 = 84, C = (h) => new THREE.Color(h);
const loma = (x, z) => { const d = Math.hypot(x - CX, z), t = Math.min(1, Math.max(0, (R1 - d) / (R1 - R0))); return Y0 + ALTO * t; };
const lejos = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)); return d < 236 ? 0 : (d - 236) * 0.16 + Math.sin(x * 0.011) * Math.cos(z * 0.013) * 16 * Math.min(1, (d - 236) / 160); };

/** Muro inca: hiladas de piedras de distinto ancho, apenas inclinadas. */
function inca(K, x, z, L, yaw, h = 3, esp = 1.2, mat = 'inca') {
  K.box('incaF', x, Y0 - 0.3, z, L - 0.1, h + 0.2, esp - 0.16, yaw); if (!K.building) return; const r = azar(((x * 73 + z * 31) | 0) + 9000), D = K.det.en(K.det.marco(x, Y0, z, yaw)); let y = 0;
  for (let f = 0; y < h - 0.1; f++) { const a = Math.min(h - y, Math.max(0.45, 1.05 - f * 0.12) + r() * 0.12), s = -L / 2; let u = s; while (u < L / 2 - 0.05) { const w = Math.min(L / 2 - u, 0.8 + r() * 1.1), b = esp - (y / h) * 0.24; D.L(mat, u + w / 2, y + a / 2, 0, w - 0.05, a - 0.05, b + (r() - 0.5) * 0.08, 0, 0, (r() - 0.5) * 0.02); u += w; } y += a; }
}

export default capital({
  fac: 'NAS', name: 'Cusco', blurb: 'Callejones de piedra inca, la Haukaypata en el medio y el Qorikancha en la loma. Su espejo del Sol manda sobre toda la ciudad.', seed: 1533, hour: 15.3, sol: { latitudeDeg: -13.5, dayOfYear: 175 }, mini: [142, 118, 88], horizonte: 'periferia',
  weather: { cloudCoverage: 0.42, cloudDensity: 1.4, turbidity: 1.6, fogDensity: 0.9 }, height: (x, z) => Math.max(loma(x, z), Y0 + lejos(x, z)),
  palette: { a: C(0x7d7a44), b: C(0x6c6a3a), dirt: C(0x86643e), rock: C(0x8a7660) },
  mats: {
    calle: ['brick', 0xb4b4ae, { scale: 1.5 }], ace: ['concrete_floor', 0xb7a890], plaza: ['brick', 0xd4d0c0, { scale: 2.1 }], m1: ['plaster', 0xe9e1cf], m2: ['plaster', 0xe4d5b4], m3: ['plaster', 0xd9b98c], m4: ['plaster', 0xb8754a], m5: ['plaster', 0xe6dccb], corn: ['wood', 0x6a4a30], zoc: ['rock', 0xb4a894], inca: ['concrete', 0xb3a68e], incaF: { c: 0x3d352b, r: 0.95 }, teja: ['corrugated', 0xa65a36],
    post: ['wood', 0x2f6f9c], made: ['wood', 0x74502f], puer: ['wood', 0x2a628c], pano: { c: 0xd9a024, r: 0.92, doble: 1 }, t1: { c: 0xb2322a, r: 0.95 }, t2: { c: 0x2c7a8c, r: 0.95 }, t3: { c: 0xe2a92e, r: 0.95 }, anden: ['rock', 0xa79a82], pasto: { c: 0x72793c, r: 0.98 }, dorado: { c: 0xf0b83a, r: 0.22, m: 0.8 },
  },
  letreros: { textos: ['CHICHERÍA', 'PICANTERÍA', 'TEJIDOS INTI', 'QORI WASI', 'TAMBO', 'HIERBAS', 'PLATERÍA', 'TUMI', 'PAPAS NATIVAS', 'SAN BLAS', 'CERÁMICA', 'KALLPA', 'WASI SOL'], estilos: [['#2a628c', '#f4e3b4', '#e0b040'], ['#8c2c22', '#f6e2b0', '#e0b040'], ['#e9dcc0', '#7a2c1c', '#7a2c1c'], ['#3a2618', '#f0c050', '#f0c050']], letra: '"Cinzel",Georgia,serif' },
  bases: { oeste: { x: -152, z: 0, yaw: -PI2 }, este: { x: 146, z: 134, yaw: PI2 } },
  flags: [{ id: 'A', name: 'Sacsayhuamán', x: -76, z: -74 }, { id: 'B', name: 'San Blas', x: -74, z: 34 }, { id: 'C', name: 'Haukaypata', x: 2, z: -6 }, { id: 'D', name: 'Mercado de San Pedro', x: 14, z: 86 }, { id: 'E', name: 'Qorikancha', x: 72, z: 0 }],
  build(K) {
    const U = new Urbe(K, { muros: ['m1', 'm1', 'm2', 'm3', 'm4', 'm5'], casa: ['plaster', 'plasterY'], vano: ['postigo', 'inca'], vanoP: 'chico', postigos: ['post', 'post', 'made'], w: 1.05, h: 1.55, sill: 0.95, pb: 3.7, piso: 3.1, paso: 3.2, pisos: [2, 3], fondo: 9, frente: [9, 15], techo: 'dos', tejado: 'teja', alero: 0.85, cornisa: false, linea: false, tienda: 0.4, toldo: 0.4, vidriera: ['persiana', 'vidriera'], ropa: 0.3, luces: 0.02, bandera: 0.06, farol: 'piedra', arbol: 'alamo', casas: 0.3, casaTecho: 'gable' });
    const y = Y0; U.suelo([[CX - R1 - 1, -R1 - 1, 181, R1 + 1], [181, -R1 - 1, 222, R1 + 1]]); U.calzada(1, -4, 62, 74, 'plaza', 0, 0.09); U.calzada(-60, 0, 60, 10, 'plaza', 0, 0.07);
    // barrios: manzanas chicas, torcidas, con callejones
    for (const [x, z, w, d, a, o] of [
      [-106, 26, 26, 30, 0.1, {}], [-108, 66, 28, 34, -0.06, {}], [-104, 112, 30, 36, 0.08, {}], [-108, 156, 32, 34, 0, { casas: 0.1 }], [-52, 30, 24, 32, -0.12, {}], [-56, 72, 28, 32, 0.1, {}], [-60, 114, 30, 34, -0.07, {}], [-62, 156, 32, 32, 0, { casas: 0.1 }], [-104, -26, 28, 30, -0.08, {}], [-50, -28, 24, 32, 0.1, {}],
      [-16, 50, 24, 22, 0.04, {}], [18, 50, 22, 22, -0.05, {}], [-18, 118, 30, 28, 0.06, {}], [22, 122, 30, 28, -0.06, {}], [-18, 158, 32, 30, 0, { casas: 0.1 }], [24, 160, 32, 28, 0, { casas: 0.1 }], [-10, -66, 30, 26, 0.05, {}], [26, -72, 24, 26, -0.08, {}], [-14, -108, 30, 32, -0.05, {}], [28, -114, 32, 32, 0.07, {}], [-16, -156, 34, 34, 0, { casas: 0.1 }], [28, -158, 34, 32, 0, { casas: 0.1 }],
      [72, -122, 32, 32, 0.1, {}], [76, 120, 32, 30, -0.1, {}], [74, -160, 36, 28, 0, { casas: 0.1 }], [72, 160, 34, 28, 0, { casas: 0.1 }], [120, -118, 34, 28, -0.05, {}], [122, -158, 40, 28, 0, { casas: 0.1 }], [166, -112, 22, 40, 0, { casas: 0 }], [166, -160, 24, 30, 0, { casas: 0 }], [-158, -90, 32, 36, 0.05, { casas: 0.1 }], [-158, 88, 32, 36, -0.05, { casas: 0.1 }], [-158, 140, 32, 40, 0, { casas: 0.1 }], [-158, -142, 32, 40, 0, { casas: 0.1 }], [-108, -152, 34, 36, 0, { casas: 0.1 }], [-60, -156, 34, 34, 0, { casas: 0.1 }],
    ]) U.manzana(x, z, w, d, a, { vereda: 1.6, pasos: 'nsew', ...o });

    // Sacsayhuamán: tres murallas en zigzag
    for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) { const x = -110 + i * 8.2, z = -66 - f * 13 - (f === 0 ? 0 : 2), s = i % 2 ? 1 : -1; if ((f === 0 && (i === 2 || i === 5)) || (f === 1 && (i === 4 || i === 7)) || (f === 2 && i === 3)) continue; inca(K, x, z - 2, 9, s * 0.5, 3.6 + f * 0.8, 1.5); }
    for (const [x, z, h] of [[-92, -72, 2.2], [-62, -74, 2.4], [-80, -86, 1.6], [-58, -98, 2]]) inca(K, x, z, 4, x, h, 1.6); for (let i = 0; i < 3; i++) { inca(K, -76 + i * 3.4 - 3.4, -62, 1.2, 0, 2.6, 1); } if (K.building) K.box('inca', -76, y + 2.6, -62, 9, 0.7, 1.3, 0, SIN);
    // Haukaypata: catedral con dos torres, arquería, usnu y fuente
    const cat = (x, z) => { K.rects.push({ x, z, hx: 13, hz: 9, yaw: 0 }); if (!K.building) return; K.box('m4', x, y - 0.3, z, 22, 11, 16); U.techo(K.det.marco(x, y, z, 0), 22, 16, 10.6, 'dos', { ...U.E, tejas: true }, 'm4'); for (const s of [-1, 1]) { K.box('inca', x + s * 10, y - 0.3, z + 7.4, 5.4, 15.4, 5.4); K.box('inca', x + s * 10, y + 15, z + 7.4, 6, 0.5, 6, 0, SIN); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.box('inca', x + s * 10 + a * 2, y + 15.5, z + 7.4 + b * 2, 1.1, 3.6, 1.1, 0, SIN); U.cupula(K.det.marco(x + s * 10, y + 16.8, z + 7.4, 0), 0, 0, 0, 2.2, 'teja'); K.geo('bron', K.det.cil(0.35, 0.9, 1.2, 12), mat4(x + s * 10, y + 17.2, z + 7.4), { collide: false, nav: false }); }
      const P = K.det.en(K.det.marco(x, y, z + 8, Math.PI)); P.L('inca', 0, 5.2, -0.3, 7, 10.4, 0.8); P.L('puer', 0, 2.2, -0.75, 3, 4.4, 0.16); for (const s of [-1, 1]) for (const h of [0, 5]) P.L('zoc', s * 2.4, h + 2.4, -0.85, 0.6, 4.4, 0.5); P.L('dorado', 0, 7.6, -0.75, 1.9, 1.9, 0.12, 0, 0, Math.PI / 4); P.L('corn', 0, 10.6, -0.4, 7.6, 0.4, 1.3); };
    cat(2, -50); for (let i = 0; i < 6; i++) { arco(K, 'inca', -28, y, 4 + i * 4.6, PI2, 4.6, 4.6, 0.9, 3.2, 3.7); } if (K.building) K.box('teja', -28, y + 4.6, 15.5, 3, 0.24, 28.6, 0, SIN);
    for (const [w, h] of [[9, 0.9], [6.6, 1.7], [4.2, 2.5]]) K.box('inca', 2, y - 0.1, -2, w, h, w, 0, w === 9 ? {} : SIN); if (K.building) { K.cyl('inca', 2, y + 2.4, -2, 0.5, 0.36, 2.4, 8, SIN); K.geo('dorado', K.det.cil(1.5, 1.5, 0.16, 28), mat4(2, y + 5.6, -2, 0, 0, PI2), { collide: false, nav: false }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; K.geo('dorado', new THREE.ConeGeometry(0.18, 0.9, 5), mat4(2, y + 5.6 + Math.cos(a) * 1.9, -2 + Math.sin(a) * 1.9, a, 0, 0), { collide: false, nav: false }); } }
    K.cyl('inca', 20, y, 18, 3, 3, 0.8, 18); K.cyl('agua', 20, y + 0.72, 18, 2.7, 2.7, 0.1, 18, SIN); K.cyl('inca', 20, y + 0.7, 18, 0.4, 0.3, 2, 10, SIN); K.cyl('inca', 20, y + 2.6, 18, 1.1, 0.4, 0.4, 14, SIN);
    // Mercado de San Pedro
    for (const [x, z, a] of [[-2, 76, 0], [5, 76, 0], [12, 76, 0], [20, 77, 0], [28, 76, 0], [-3, 88, Math.PI], [4, 89, Math.PI], [24, 90, Math.PI], [31, 88, Math.PI], [-4, 98, 0], [20, 99, 0]]) U.puestoFeria(x, z, a); for (const [a, b, c, d] of [[-14, 74, 34, 74], [-14, 92, 34, 92], [-26, -26, 30, -26], [-26, 30, 30, 30], [-86, 14, -86, 44], [-66, 48, -90, 48]]) U.guirnalda(a, b, c, d, 6.4);
    // la loma: andenes, escalinatas y el templo
    for (let k = 0; k < 4; k++) { const r = R1 - 7 - k * 8.4, h = loma(CX - r, 0), n = Math.round((r * 6.283) / 7); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, ca = Math.cos(a), sa = Math.sin(a), paso = Math.min(Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))), Math.abs(Math.atan2(Math.sin(a - PI2), Math.cos(a - PI2))), Math.abs(Math.atan2(Math.sin(a + PI2), Math.cos(a + PI2))), Math.abs(Math.atan2(Math.sin(a - 2.36), Math.cos(a - 2.36))), Math.abs(Math.atan2(Math.sin(a + 2.36), Math.cos(a + 2.36)))) * r; const x = CX + ca * r, z = sa * r; if (x > 178) continue; if (paso < 5.4) continue; K.box('anden', x, h - 1.4, z, 7.4, 2.5, 1, -a + PI2 + Math.PI); } }
    if (K.building) for (const a of [Math.PI, PI2, -PI2, 2.36, -2.36]) for (let i = 0; i < 26; i++) { const r = R1 - 1 - i * 1.3, x = CX + Math.cos(a) * r, z = Math.sin(a) * r; K.box('inca', x, loma(x, z) - 0.42, z, 6.6, 0.5, 1.36, -a + PI2, SIN); }
    U.monumento('NAS_monumento', CX, 0, { g: 0 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3; U.pon(K.det.marco(CX + Math.cos(a) * 47, y + ALTO, Math.sin(a) * 47, 0), []); K.box('inca', CX + Math.cos(a) * 46, y + ALTO - 0.3, Math.sin(a) * 46, 2.6, 1.5, 1.1, -a + PI2); }
    // árboles, banderas y defensas
    U.arboles(-36, -78, 34, -92, 14, 'alamo', [0.7, 1]); U.arboles(-120, -108, -40, -112, 9, 'alamo', [0.8, 1.1], false); for (const s of [-1, 1]) { U.arboles(36, s * 90, 86, s * 98, 9, 'alamo', [0.75, 1], false); U.farolas(-92, s * 6.4, -34, s * 6.4, 15); } for (const [x, z] of [[-26, -30], [28, -30], [-22, 34], [30, 34]]) { U.cantero(x, z, 7, 5); if (K.building) K.estandarte(x, z + 5, 0, 'pano'); } U.farolas(-24, -36, 28, -36, 13, 'antorcha');
    U.auto(-84, 6, 0.4, 'tuk'); U.auto(-30, 42, 1.7, 'tuk', null, true); U.auto(-86, 90, 1.5, 'combi', 'a3'); U.auto(38, 48, 0.8, 'tuk'); U.auto(-36, -50, 1.4, 'carro'); U.auto(8, 66, 0.1, 'carro'); U.auto(44, -52, 1.2, 'combi', null, true); U.auto(-34, 100, 1.3, 'tuk');
    U.barricada(-84, 0, PI2, 9); U.barricada(-34, 2, PI2, 9); U.barricada(34, -10, PI2, 9); U.barricada(-34, 62, PI2, 7); U.barricada(-2, 32, 0, 8); for (const [x, z, r] of [[-70, 52, 2], [-82, 14, 2.2], [-34, -12, 2.4], [22, -20, 2], [36, 30, 2.2], [-30, 90, 2]]) U.escombro(x, z, r, 'inca');
    for (const [x, z, a] of [[-68, 18, 0.2], [-80, 30, PI2], [-72, -80, 0], [-8, 8, PI2], [14, -14, PI2], [6, 84, PI2], [18, 92, 0], [54, 12, PI2], [54, -12, PI2]]) K.sandbags(x, z, 5, a, 4);
    K.base('oeste', -152, 0, -PI2); K.base('este', 146, 134, PI2);
    armas(K, this, [['mg', -66, -82, PI2, 'este', 'A'], ['mg', -64, 50, 2.2, 'este', 'B'], ['aa', -34, 24, PI2, 'este', 'B'], ['mg', 16, 6, PI2, 'este', 'C'], ['obus', 30, -46, PI2, 'este', 'C'], ['mg', 36, 82, PI2, 'este', 'D'], ['aa', 0, 94, PI2, 'este', 'D']]); for (const [x, z] of [[64, 9], [64, -9], [71, 26]]) this.fijas.push({ kind: 'mg', x, z, yaw: PI2, bando: 'este', clave: 'E' });
    U.horizonte('periferia', { tinte: [0xf4dcc0, 0xe8c8a0, 0xf8e8d4], alto: () => 0.18, hueco: (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 430 });
  },
});
