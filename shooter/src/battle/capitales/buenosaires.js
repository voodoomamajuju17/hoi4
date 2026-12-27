import * as THREE from 'three';
import { mat4 } from '../kit.js';
import { capital, armas, canales } from './comun.js';
import { Urbe, columna, arco, Y0, PI2 } from './urbe.js';
import { grua } from '../obras.js';

/** Buenos Aires, la Gaia del Imperio: 9 de Julio con jacarandás, Puerto Madero al norte y la Plaza de Mayo al pie del Palacio del Agua. */
const SIN = { nav: false }, DARSENA = [-48, 88, 40, 108];

export default capital({
  fac: 'EFE', name: 'Buenos Aires', blurb: 'Del Obelisco a la Plaza de Mayo, por avenidas de tilos y jacarandás. Al fondo, el Palacio del Agua con sus cascadas y sus compuertas.', seed: 1810, hour: 15.2, sol: { latitudeDeg: -34.6, dayOfYear: 320 }, mini: [116, 122, 104], ...canales([DARSENA]),
  weather: { cloudCoverage: 0.36, cloudDensity: 1.4, turbidity: 2.2, fogDensity: 1.2 },
  mats: {
    calle: ['asphalt', 0x94948f], ace: ['concrete_floor', 0xb9b6a8], plaza: ['concrete_floor', 0xd2c8b0, { scale: 1.4 }], m1: ['plaster', 0xe2d8c0], m2: ['plaster', 0xd4c4a4], m3: ['plaster', 0xc2bfb2], m4: ['brick', 0xc07858], m5: ['plaster', 0xd8c9b4], corn: ['plaster', 0xf0e8d6], teja: ['metal_painted', 0x5c6c78], rosa: ['plaster', 0xd9a090], ocre: ['plaster', 0xd8a850], celeste: ['plaster', 0x90b0bc], verdec: ['plaster', 0x8aa882],
    post: ['wood', 0x3e5a48], pano: { c: 0x5f9ecb, r: 0.92, doble: 1 }, t1: { c: 0x2f6b52, r: 0.95 }, t2: { c: 0x7c2a26, r: 0.95 }, t3: { c: 0xe4dcc4, r: 0.95 }, a4: { c: 0x1c1e20, r: 0.3, m: 0.3 }, taxiA: { c: 0xe3b626, r: 0.35, m: 0.2 },
  },
  letreros: { textos: ['CAFÉ', 'BAR NOTABLE', 'PARRILLA', 'PIZZERÍA', 'KIOSCO', 'LIBRERÍA', 'FARMACIA', 'TANGO', 'HOTEL AUSTRAL', 'MERCERÍA', 'HELADERÍA', 'CONFITERÍA', 'EL IMPERIO', 'TEATRO', 'ALMACÉN', 'FERRETERÍA', 'SUBTE', 'CASA DE CAMBIO', 'MATE Y FACTURAS', 'PANADERÍA'], vert: ['HOTEL', 'TEATRO', 'CINE', 'BAR', 'TANGO', 'PIZZA', 'GARAGE'], estilos: [['#1f3b30', '#f0e2b0', '#c9a24a'], ['#7c2a26', '#f6ead0', '#d8b25a'], ['#23364a', '#f2ead8', '#d8b25a'], ['#efe4c8', '#5a1f1c', '#5a1f1c'], ['#111416', '#f3d68a', '#c9a24a']], letra: '"Playfair Display",Georgia,serif' },
  bases: { oeste: { x: -152, z: 0, yaw: -PI2 }, este: { x: 146, z: -134, yaw: PI2 } },
  flags: [{ id: 'A', name: 'Obelisco', x: -71, z: 0 }, { id: 'B', name: 'Puerto Madero', x: -8, z: 80 }, { id: 'C', name: 'San Telmo', x: -4, z: -60 }, { id: 'D', name: 'Cabildo', x: 36, z: 22 }, { id: 'E', name: 'Plaza de Mayo', x: 60, z: -6 }],
  build(K) {
    const U = new Urbe(K, { muros: ['m1', 'm2', 'm1', 'm5', 'm3'], casa: ['plaster', 'plasterY'], vano: ['frances', 'frances', 'arco'], postigos: ['post', 'made', 'corn'], w: 1.2, h: 2.25, sill: 0.25, pb: 4.2, piso: 3.4, pisos: [4, 6], techo: 'mansarda', tejado: 'teja', cupula: true, esquinaAlta: true, tienda: 0.75, toldo: 0.65, vidriera: ['vidriera', 'vidriera', 'persiana'], pilastra: 2, luces: 0.04, bandera: 0.12, vertical: 0.22, farol: 'doble', arbol: 'jacaranda', casas: 0.16, casaTecho: 'terrace' });
    const y = Y0; U.suelo([DARSENA]); U.calzada(-71, 0, 9, 360, 'plaza', 0, 0.08); U.calzada(64, 0, 44, 130, 'plaza', 0, 0.08); U.calzada(-4, -60, 30, 24, 'plaza', 0, 0.09);
    const telmo = { ...U.E, muros: ['rosa', 'ocre', 'celeste', 'verdec', 'm4', 'm2'], pisos: [2, 3], techo: 'plano', cupula: false, vano: ['frances', 'postigo'], tienda: 0.8, ropa: 0.5, azotea: ['tanque', 'antena', 'huerta'], pilastra: 0, casas: 0.35 };
    // Avenida de Mayo por z = 0; 9 de Julio por x = −71
    U.grilla([[-122, -93], [-49, -17], [-8, 30]], [[-176, -128], [-118, -78], [-68, -14], [14, 60]], (i, j) => (i === 1 && j === 1 ? { E: telmo } : i === 2 && j <= 1 ? { E: telmo } : i === 2 && j === 2 ? null : i === 2 && j === 3 ? null : j === 0 ? { casas: 0.08 } : true));
    U.fila(-4, -78, 34, 0, { E: telmo, esq: [1, 1], fondo: 10 }); U.fila(-4, -36, 34, Math.PI, { E: telmo, esq: [1, 1], fondo: 10 }); U.fila(-4, -21, 34, Math.PI, { E: U.E, esq: [1, 1], fondo: 11 }); U.edificio({ x: -4, z: -31, w: 34, d: 9, pisos: 3, caras: { e: 'calle', w: 'calle' } });
    U.grilla([[-122, -93]], [[72, 112], [122, 176]], () => true); U.grilla([[-49, -17], [-8, 30], [44, 80]], [[122, 176]], () => ({ casas: 0.08 })); U.grilla([[42, 76]], [[-176, -128], [-118, -80]], () => ({ casas: 0.1 })); U.grilla([[160, 182]], [[-104, -56], [-46, 20], [30, 96], [106, 176]], () => ({ casas: 0 })); U.grilla([[90, 124]], [[122, 176]], () => ({ casas: 0 })); U.grilla([[-178, -132]], [[-176, -130], [-118, -56], [58, 110], [122, 176]], () => ({ casas: 0.08 }));
    // Obelisco
    if (K.building) { K.box('zoc', -71, y, 0, 11, 0.5, 11, 0, SIN); K.box('m1', -71, y + 0.4, 0, 8, 1.6, 8); const g = new THREE.CylinderGeometry(2.4, 3.5, 46, 4).rotateY(Math.PI / 4), h = new THREE.CylinderGeometry(0.05, 2.4, 4.4, 4).rotateY(Math.PI / 4); K.geo('m1', g.toNonIndexed(), mat4(-71, y + 25, 0)); K.geo('m1', h.toNonIndexed(), mat4(-71, y + 50.2, 0), { collide: false }); const D = K.det.en(K.det.marco(-71, y, 0, 0)); for (let i = 0; i < 4; i++) { const a = i * PI2; D.L('somb', Math.cos(a) * 1.72, 45, Math.sin(a) * 1.72, 0.7, 1.2, 0.7, 0, a); } D.L('corn', 0, 2.1, 0, 8.4, 0.24, 8.4); }
    // Cabildo: arquería, balcón y torre
    const cx = 18, cz = 36; K.rects.push({ x: cx, z: cz, hx: 8, hz: 20, yaw: 0 }); if (K.building) {
      K.box('corn', cx - 2, y, cz, 9, 9.2, 38, 0); for (let i = 0; i < 9; i++) { const lz = cz - 16.9 + i * 4.22; for (const h of [0, 4.7]) { arco(K, 'corn', cx + 4.8, y + h, lz, PI2, 4.22, 4.5, 0.9, 2.9, 3.5); if (h) { K.nav.pop(); K.nav.pop(); } } } K.box('corn', cx + 3.2, y + 4.4, cz, 4.2, 0.4, 38, 0, SIN); K.box('teja', cx, y + 9.2, cz, 12.6, 0.5, 39, 0, SIN); U.fachada(K.det.marco(cx + 2.52, y, cz - 18.9, -PI2), 37.8, 2, { ...U.E, vano: 'postigo', pb: 4.7, piso: 4, tienda: 0, bandera: 0, cornisa: false, linea: false, pilastra: 0 });
      K.box('corn', cx, y + 9.4, cz, 6.4, 9, 6.4, 0, SIN); U.techo(K.det.marco(cx, y, cz, 0), 6.4, 6.4, 18.4, 'plano', { ...U.E, azotea: [] }, 'corn'); U.cupula(K.det.marco(cx, y, cz, 0), 0, 18.6, 0, 2.3, 'teja'); K.geo('dorado', K.det.cil(1, 1, 0.12, 20), mat4(cx + 3.24, y + 15.6, cz, 0, 0, PI2), { collide: false, nav: false }); }
    // Catedral, del otro lado de la plaza
    for (let i = 0; i < 8; i++) columna(K, 24.6, y + 0.3, -66 + i * 3.4, 10, 0.6, 'corn'); K.rects.push({ x: 25, z: -54, hx: 3, hz: 14, yaw: 0 });
    // Pirámide de Mayo, canteros y bancos
    K.cyl('corn', 60, y, -16, 1.8, 1.5, 1.4, 4); K.cyl('corn', 60, y + 1.4, -16, 1.1, 0.5, 9, 4, SIN); K.cyl('corn', 60, y + 10.4, -16, 0.4, 0.2, 2.4, 10, SIN); for (const [x, z] of [[50, -30], [70, -30], [50, 12], [70, 14], [50, 40], [70, 42], [50, -54], [70, -52]]) { U.cantero(x, z, 9, 5); U.arboles(x - 2, z, x + 2.5, z, 4.5, 'jacaranda', [0.7, 0.9], false); U.banco(x, z + 3.6); }
    U.monumento('EFE_monumento', 110, 0, { g: 0 });
    // Puerto Madero: dársena, docks de ladrillo y grúas
    U.muelle(40, 88, -48, 88, [[20, 3.2, true], [44, 12], [70, 3.2, true]]); U.muelle(-48, 108, 40, 108, [[18, 3.2, true], [44, 12], [68, 3.2, true]]); U.muelle(-48, 88, -48, 108); U.muelle(40, 108, 40, 88); U.puente(-4, 86.6, -4, 109.4, 11); const dock = { ...U.E, muros: ['m4'], techo: 'dos', tejado: 'chap', tejas: false, vano: 'arco', pisos: [3, 3], pilastra: 1, pilar: 'm4', tienda: 0.9, bandera: 0, cupula: false };
    U.edificio({ x: -34, z: 74.5, w: 24, d: 11, pisos: 3, E: dock, caras: { n: 'calle', s: 'calle', e: 'calle', w: 'calle' } }); U.edificio({ x: 22, z: 74.5, w: 24, d: 11, pisos: 3, E: dock, caras: { n: 'calle', s: 'calle', e: 'calle', w: 'calle' } }); if (K.building) { grua(K, -38, 84, 0, 'ocre'); grua(K, 30, 84, 0, 'ocre'); } K.crates(-14, 80, 5); K.crates(4, 82, 4); K.container(-34, 83.4, 0.02); K.container(8, 72, PI2);
    for (const [x, z] of [[-71, 26], [-71, 54], [-71, -26], [-71, -54], [-71, -84], [-71, 84], [-71, -114], [-71, 114]]) U.cantero(x, z, 5, 15, 0, 0.35); for (const x of [-78, -64]) { U.arboles(x, 14, x, 120, 11, 'jacaranda', [0.75, 1]); U.arboles(x, -14, x, -120, 11, 'jacaranda', [0.75, 1]); } for (const x of [-90, -52]) { U.farolas(x, 14, x, 110, 19); U.farolas(x, -14, x, -110, 19); }
    for (const s of [-1, 1]) { U.arboles(-120, s * 11.4, -96, s * 11.4, 8, 'alamo', [0.5, 0.62]); U.arboles(-46, s * 11.4, 26, s * 11.4, 9, 'alamo', [0.5, 0.62]); U.farolas(-118, s * 9.4, -96, s * 9.4, 14); U.farolas(-46, s * 9.4, 26, s * 9.4, 17); } U.raya(-126, 0, -80, 0); U.raya(-62, 0, 40, 0); for (const x of [-86, -56]) { U.raya(x, -170, x, -16); U.raya(x, 16, x, 170); } for (const z of [-11, 11]) { U.cebra(-86, z, 9); U.cebra(-56, z, 9); }
    U.autos(-88, 20, -88, 110, 6, ['auto', 'taxi', 'colectivo']); U.autos(-54, -20, -54, -110, 6, ['taxi', 'auto', 'auto']); U.autos(-12.6, 16, -12.6, 58, 3); U.autos(-12.6, -118, -12.6, -84, 3, ['auto', 'combi']); U.auto(-84, -30, 1.3, 'colectivo', 'a1'); U.auto(-40, 3, 0.35, 'colectivo', 'a3', true); U.auto(-58, 40, 1.5, 'taxi'); U.auto(12, -5, 2.7, 'taxi');
    U.barricada(-92, 2, PI2, 11); U.barricada(-50, -2, PI2, 11); U.barricada(-13, 3, PI2, 10); U.barricada(38, -4, PI2, 11); U.barricada(-71, 66, 0, 9); U.barricada(-13, -70, PI2, 8); U.barricada(36, 66, 0, 10); U.barricada(36, -74, 0, 9); for (const [x, z, r] of [[-60, 18, 2.6], [-82, -14, 2.2], [-30, 6, 2.2], [4, 9, 2.4], [44, -40, 2.4], [40, 50, 2]]) U.escombro(x, z, r, 'm2');
    for (const [x, z, a] of [[-64, 8, PI2], [-64, -9, PI2], [-4, -54, 0], [-10, -62, PI2], [44, 14, PI2], [44, 28, PI2], [66, 4, PI2], [66, -10, PI2]]) K.sandbags(x, z, 5, a); for (const [x, z, a, n] of [[-20, 66, 0, 2], [6, 66, 0, 2], [48, -8, PI2, 2], [30, -6, PI2, 2]]) K.jersey(x, z, a, n);
    for (const z of [-26, 30]) for (const x of [46, 74]) if (K.building) K.estandarte(x, z, PI2, 'pano'); for (const [a, b, c, d] of [[-14, -46, 6, -46], [-14, -70, 6, -70]]) U.guirnalda(a, b, c, d, 6);
    K.base('oeste', -152, 0, -PI2); K.base('este', 146, -134, PI2);
    armas(K, this, [['mg', -60, 4, PI2, 'este', 'A'], ['aa', -56, -24, PI2, 'este', 'A'], ['mg', -22, 80, PI2, 'este', 'B'], ['mg', -16, -58, PI2, 'este', 'C'], ['obus', 38, -36, PI2, 'este', 'C'], ['mg', 40, 8, PI2, 'este', 'D'], ['aa', 46, 60, PI2, 'este', 'D'], ['mg', 72, 0, PI2, 'este', 'E'], ['mg', 72, -20, PI2, 'este', 'E'], ['mg', 72, 24, PI2, 'este', 'E']]);
    U.horizonte('francesa', { tinte: [0xe8dcc4, 0xd8ccb8, 0xf0e8d8, 0xc8c0b4], alto: (x, z) => (Math.hypot(x, z) < 380 ? 0.55 : 0.3) });
  },
});
