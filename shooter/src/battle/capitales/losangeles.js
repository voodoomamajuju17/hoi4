import * as THREE from 'three';
import { mat4 } from '../kit.js';
import { capital, armas } from './comun.js';
import { Urbe, columna, arco, Y0, PI2 } from './urbe.js';

/**
 * Los Ángeles, la segunda ciudad de la Unión. No es capital, pero se pelea igual: tres etapas y su propio final (ver CAPITAL.LAX). Es donde termina el modo carrera.
 * El río es un canal de hormigón casi seco: se cruza por los puentes o bajando por los taludes. Al norte, la loma con el cartel; se puede subir.
 */
const SIN = { nav: false }, NADA = { nav: false, collide: false }, C = (h) => new THREE.Color(h);
const RIO = [-121, -132, -97, 230], LOMA = -132, HONDO = 2.7;
const cauce = (x, z) => { const d = Math.min(x - RIO[0], RIO[2] - x); if (d <= 0) return 0; const t = Math.min(1, d / 6.4), c = Math.abs(x + 109) < 2.6 ? 0.34 : 0; return (HONDO * t + c) * Math.min(1, Math.max(0, (z + 150) / 16)); };
/** Las lomas de Hollywood: suben desde el borde norte; al fondo, la sierra. */
const loma = (x, z, N) => { const t = LOMA - z + Math.sin(x * 0.021) * 5; if (t <= 0) return 0; const k = Math.min(1, t / 26), n = N ? N.fbm(x * 0.016 + 3, z * 0.016, 3) : 0; return k * k * (3 - 2 * k) * (t * 0.36 + n * Math.min(15, t * 0.17)) + (t > 130 ? (t - 130) * (0.05 + 0.3 * (N ? N.ridge(x * 0.0031, z * 0.0031) : 0)) : 0); };
/** Llano hasta que se pierde de vista, con cerros bajos al este y al sur. */
const lejos = (x, z) => { const d = Math.max(Math.abs(x), z); return d < 420 ? 0 : (d - 420) * 0.09; };

/** Las letras del cartel, en trazos [x0, y0, x1, y1] sobre un casillero de 1 × 1. */
const TRAZO = { H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], O: [[0, 0.16, 0, 0.84], [1, 0.16, 1, 0.84], [0.16, 0, 0.84, 0], [0.16, 1, 0.84, 1], [0, 0.16, 0.16, 0], [0.84, 0, 1, 0.16], [0, 0.84, 0.16, 1], [0.84, 1, 1, 0.84]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], Y: [[0.5, 0, 0.5, 0.48], [0.5, 0.48, 0, 1], [0.5, 0.48, 1, 1]], W: [[0, 1, 0.24, 0], [0.24, 0, 0.5, 0.62], [0.5, 0.62, 0.76, 0], [0.76, 0, 1, 1]], D: [[0, 0, 0, 1], [0, 0, 0.7, 0], [0, 1, 0.7, 1], [0.7, 0, 1, 0.26], [1, 0.26, 1, 0.74], [1, 0.74, 0.7, 1]] };
function cartel(K, x0, z, h = 9.5) {
  if (!K.building) return; const w = h * 0.62, sep = h * 0.27, caida = { 4: -0.2, 7: 0.13 }; [...'HOLLYWOOD'].forEach((l, i) => {
    const x = x0 + i * (w + sep), y = K.y(x + w / 2, z) + 0.6, a = caida[i] ?? 0, B = new THREE.Matrix4().makeTranslation(x + w / 2, y, z).multiply(new THREE.Matrix4().makeRotationZ(a));
    for (const [ax, ay, bx, by] of TRAZO[l]) { const X = (bx - ax) * w, Y = (by - ay) * h, L = Math.hypot(X, Y); K.geo('blanca', new THREE.BoxGeometry(L + h * 0.13, h * 0.15, 0.35), B.clone().multiply(mat4(((ax + bx) / 2 - 0.5) * w, ((ay + by) / 2) * h, 0, 0, 0, Math.atan2(Y, X))), { surface: 'metal' }); }
    for (const s of [0.12, 0.88]) { K.beam('reja', new THREE.Vector3(x + w * s, y + h * 0.9, z - 0.3), new THREE.Vector3(x + w * s, K.y(x + w * s, z - 4) - 0.4, z - 4), 0.1, false); K.beam('reja', new THREE.Vector3(x + w * s, y + h * 0.5, z - 0.3), new THREE.Vector3(x + w * s, K.y(x + w * s, z - 2.4) - 0.4, z - 2.4), 0.08, false); }
    K.nav.push({ x: x + w / 2, z, hx: w / 2, hz: 0.5, yaw: 0, y0: y - 1, y1: y + h });
  });
}
const estrella = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI2 + (i * Math.PI) / 5, r = i % 2 ? 0.26 : 0.62; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s).rotateX(-PI2); };

export default capital({
  fac: 'LAX', duena: 'FCU', name: 'Los Ángeles', blurb: 'El río de hormigón, la autopista, las estrellas del bulevar y el Ayuntamiento desde donde la Unión transmite para toda la costa.', seed: 1781, hour: 15.9, sol: { latitudeDeg: 34, dayOfYear: 285 }, mini: [138, 122, 100], horizonte: 'occidental',
  sea: Y0 - HONDO - 0.12, agua: { color: 0x3a4a3a, calma: true, fondo: 0.8 }, height: (x, z, N) => Y0 - cauce(x, z) + loma(x, z, N) * (0.12 + 0.88 * Math.min(1, Math.max(0, (Math.abs(x + 109) - 14) / 26))) + lejos(x, z),
  weather: { cloudCoverage: 0.2, cloudDensity: 1.1, turbidity: 3, fogDensity: 1.5 }, palette: { a: C(0x86805c), b: C(0x6e7048), dirt: C(0x8f7f66), rock: C(0x9a9890), beach: C(0x9a9890), path: C(0x8c8a84) },
  mats: {
    calle: ['asphalt', 0xb4b4b2], ace: ['concrete_floor', 0xc4bcae], plaza: ['concrete_floor', 0xd4c8b4, { scale: 1.5 }], m1: ['plaster', 0xeadfc8], m2: ['plaster', 0xdcae86], m3: ['plaster', 0xd89a8c], m4: ['brick', 0xc08a6a], m5: ['plaster', 0x9cc0b4], m6: ['concrete', 0xd6cdba], corn: ['plaster', 0xf2ead8], zoc: ['concrete', 0xa8a398], ayto: ['concrete', 0xe8e0ce], teja: ['corrugated', 0xb0583a], hormi: ['concrete', 0xb4b0a6],
    vid: { c: 0x1e3640, r: 0.08, m: 0.45 }, pano: { c: 0x243c74, r: 0.92, doble: 1 }, t1: { c: 0xc8502e, r: 0.95 }, t2: { c: 0x2a7a86, r: 0.95 }, t3: { c: 0xe6b84a, r: 0.95 }, blanca: { c: 0xf4f2ec, r: 0.6 }, lacre: { c: 0xa82a1e, r: 0.55 }, jade: ['corrugated', 0x3c6a58], rosada: { c: 0xd8647a, r: 0.5 }, masa: { c: 0xb8783a, r: 0.75 }, glase: { c: 0xf08ab0, r: 0.3 }, purp: ['plaster', 0x7a4a9a], verdeS: { c: 0x1d6a42, r: 0.6 }, estr: { c: 0xc87068, r: 0.4, m: 0.2 },
  },
  letreros: { textos: ['DONUTS 24 HRS', 'STAR TOURS', 'TACOS', 'LIQUOR', 'MOTEL', 'STUDIO 9', 'CASTING HOY', 'PAWN & GUNS', 'SURF SHOP', 'UNION RECRUITS', 'BUY WATER', 'CHECKS CASHED', 'PALM READER', 'AUTO PARTS', 'BURGERS', 'VINYL', 'LA LUZ DEL VALLE', 'TATTOO', 'BAIL BONDS', 'YOGA'], vert: ['THEATRE', 'HOTEL', 'MOTEL', 'BAR', 'TACOS', 'LIVE', 'PARKING'], estilos: [['#c8302a', '#ffffff', '#ffe08a'], ['#0e3a5a', '#ffd06a', '#ffd06a'], ['#f2e6c8', '#c8302a', '#1a5a6a'], ['#ff7ab0', '#3a0a2a', '#ffffff'], ['#101418', '#5af0ff', '#5af0ff'], ['#1d6a42', '#ffffff', '#ffffff']], brillo: 0.7 },
  bases: { oeste: { x: -154, z: 0, yaw: -PI2 }, este: { x: 146, z: 132, yaw: PI2 } },
  flags: [{ id: 'A', name: 'Viaducto de la Sexta', x: -80, z: 0 }, { id: 'B', name: 'Estación Unión', x: -80, z: 78 }, { id: 'C', name: 'Bulevar Hollywood', x: -8, z: -62 }, { id: 'D', name: 'Pershing Square', x: -12, z: 72 }, { id: 'E', name: 'Grand Park', x: 58, z: 0 }],
  build(K) {
    const U = new Urbe(K, { muros: ['m1', 'm2', 'm3', 'm5', 'm1', 'm4'], casa: ['plaster', 'plasterY', 'plasterR'], vano: ['moderno', 'guillotina'], vanoP: 'guillotina', w: 1.5, h: 1.5, sill: 0.9, pb: 4, piso: 3.3, paso: 3.2, pisos: [2, 3], techo: 'plano', cornisa: true, linea: false, tienda: 0.85, toldo: 0.55, vidriera: ['vidriera', 'vidriera', 'persiana'], cartel: 0.8, vertical: 0.16, luces: 0.12, bandera: 0.04, azotea: ['aire', 'banda', 'antena', 'solar'], farol: 'led', arbol: 'palmera', casas: 0.3, clima: 0.16, frente: [10, 17], fondo: 11 });
    const y = Y0, on = K.building, teja = { ...U.E, techo: 'cuatro', tejado: 'teja', muros: ['m1', 'm2', 'm1'], vano: ['postigo', 'moderno'], tienda: 0.5 }, deco = { ...U.E, muros: ['m6', 'm4', 'm1'], vano: 'guillotina', w: 1.2, h: 2, paso: 2.7, pisos: [5, 7], pilastra: 2, linea: true, escape: 0.4, azotea: ['tanque', 'aire', 'banda'], casas: 0.1 }, vidrio = { ...U.E, muros: ['m6'], vano: 'cortina', paso: 3.2, piso: 3.6, cornisa: false, tienda: 0.5, vertical: 0 }, cinta = { ...vidrio, vano: 'cinta', muros: ['m1', 'm6'] };
    U.suelo([RIO, [-222, -222, 222, LOMA]]); U.calzada(-12, 72, 38, 38, 'plaza', 0, 0.09); U.calzada(66, 0, 28, 84, 'plaza', 0, 0.09); U.calzada(-80, 78, 18, 40, 'plaza', 0, 0.09);

    /* --- el río y sus puentes --- */
    U.puente(-124, 0, -94, 0, 19.4, { mat: 'hormi', arcos: 1 }); for (const z of [-74, 78]) U.puente(-124, z, -94, z, 11, { mat: 'hormi', arcos: 1, baranda: 0.9 });
    if (on) { // los arcos inclinados del viaducto
      for (const s of [-1, 1]) for (const [x0, x1, h] of [[-128, -109, 11], [-109, -90, 11], [-90, -74, 8]]) { let p = null; for (let i = 0; i <= 18; i++) { const t = i / 18, q = new THREE.Vector3(x0 + (x1 - x0) * t, y + 0.2 + Math.sin(t * Math.PI) * h, s * (9.9 + Math.sin(t * Math.PI) * 2.2)); if (p) K.beam('blanca', p, q, 0.5, i < 3 || i > 16); if (i && i < 18 && i % 2 === 0 && x0 < -91) K.beam('reja', q, new THREE.Vector3(q.x, y + 0.9, s * 9.5), 0.035, false); p = q; } }
      for (let z = -120; z < 176; z += 9) for (const [x, k] of [[-96.4, 1], [-121.6, -1]]) if (![0, -74, 78].some((q) => Math.abs(z + 4 - q) < 13) && (z / 9) % 5 > -3) { const D = K.det.en(K.det.marco(x, y, z + 4, PI2)); D.L('reja', 0, 0.95, 0, 8.6, 0.06, 0.06); D.L('reja', 0, 0.5, 0, 8.6, 0.05, 0.05); for (const a of [-4, -1.4, 1.4, 4]) D.L('reja', a, 0.5, 0, 0.07, 1, 0.07); }
      // desagües y pintadas en el talud
      for (const [x, z] of [[-99.6, -40], [-118.4, 34], [-99.6, 120]]) { const k = x > -109 ? -1 : 1; K.geo('neg', new THREE.CylinderGeometry(1.1, 1.1, 0.3, 24), mat4(x + k * 0.6, y - 1.1, z, 0, 0, PI2 - k * 0.4), { surface: 'concrete' }); K.geo('hormi', new THREE.TorusGeometry(1.2, 0.22, 10, 28), mat4(x + k * 0.5, y - 1.1, z, 0, PI2, 0), { surface: 'concrete' }); }
    }
    U.auto(-111, -30, 1.3, 'auto', null, true); U.auto(-105.5, 40, 0.4, 'combi', null, true); U.auto(-111.8, 132, 2, 'taxi', null, true); U.escombro(-112, 22, 2.2, 'hormi'); U.escombro(-106, -52, 2, 'hormi');

    /* --- autopista elevada --- */
    const FX = -44, FH = 8.4; for (let z = -122; z <= 178; z += 20) { if (Math.abs(z) < 11) continue; if (on) { K.cyl('hormi', FX, y, z, 1.05, 1.05, FH - 1.6, 20); K.box('hormi', FX, y + FH - 1.8, z, 11, 1.2, 1.9, 0, SIN); } K.rects.push({ x: FX, z, hx: 1.2, hz: 1.2, yaw: 0 }); if (on) K.nav.push({ x: FX, z, hx: 1.1, hz: 1.1, yaw: 0, y0: y, y1: y + 6 }); }
    if (on) {
      const L = 312, zc = 26; K.box('hormi', FX, y + FH - 0.6, zc, 15, 0.9, L, 0, SIN); K.box('calle', FX, y + FH + 0.3, zc, 14, 0.06, L, 0, { ...SIN }); for (const s of [-1, 1]) { K.box('hormi', FX + s * 7.3, y + FH + 0.3, zc, 0.35, 1, L, 0, SIN); K.box('corn', FX + s * 7.55, y + FH - 0.5, zc, 0.12, 0.5, L, 0, NADA); } K.box('hormi', FX, y + FH + 0.3, zc, 0.3, 0.8, L, 0, SIN);
      const y0 = U.y; U.y = y + FH + 0.31; for (const s of [-1, 1]) { U.raya(FX + s * 3.6, -128, FX + s * 3.6, 180, { paso: 9, l: 3 }); U.autos(FX + s * 2, -120, FX + s * 2, 172, 13, ['auto', 'auto', 'combi', 'colectivo', 'taxi'], { quemados: 0.35 }); U.autos(FX + s * 5.3, -110, FX + s * 5.3, 165, 11, ['auto', 'combi', 'auto'], { quemados: 0.3 }); } U.y = y0;
      for (const [z, t, k] of [[-30, 'HOLLYWOOD FWY', 0], [46, 'DOWNTOWN · EXIT 3', Math.PI], [120, 'SAN PEDRO', 0]]) { K.beam('reja', new THREE.Vector3(FX - 7.2, y + FH + 6.6, z), new THREE.Vector3(FX + 7.2, y + FH + 6.6, z), 0.16, false); for (const s of [-1, 1]) K.beam('reja', new THREE.Vector3(FX + s * 7.2, y + FH, z), new THREE.Vector3(FX + s * 7.2, y + FH + 6.8, z), 0.15, false); const M = K.det.marco(FX, y, z, k); K.det.en(M).L('verdeS', 0, FH + 5.4, -0.2, 8.4, 2.4, 0.14); U.letrero(M, 0, FH + 5.4, -0.42, 7.8, 1.9, t); }
    }

    /* --- manzanas --- */
    const f = { fondo: 11 }; U.grilla([[-90, -56]], [[-128, -86], [-62, -14], [14, 50], [118, 178]], (i, j) => ({ ...f, E: j === 1 ? teja : U.E, casas: 0.24, pasos: 'nsew' }));
    U.grilla([[-32, 8]], [[-50, -14], [14, 46], [98, 134], [146, 178]], (i, j) => ({ ...f, E: j < 2 ? { ...deco, pisos: [3, 5] } : U.E, casas: j === 0 || j === 1 ? 0.2 : 0.12, pasos: 'nsew' }));
    U.grilla([[20, 46]], [[-128, -76], [26, 56], [68, 104], [116, 150]], (i, j) => ({ ...f, fondo: 12, E: j === 1 || j === 2 ? deco : U.E, casas: 0.05 }));
    U.grilla([[20, 60], [70, 104]], [[158, 180]], () => ({ casas: 0 })); U.grilla([[-180, -148]], [[-128, -98], [-88, -54], [-44, -18], [18, 46], [58, 96], [108, 140], [150, 178]], () => ({ E: teja, casas: 0.2, pisos: [1, 2] }));

    /* --- Bulevar Hollywood: el teatro chino, las estrellas, los carteles --- */
    U.vereda(-12, -94, 40, 42); U.fila(-26, -80, 11, Math.PI, { esq: [1, 1], pisos: [2, 3] }); U.fila(3, -80, 10, Math.PI, { esq: [1, 1], pisos: [3, 4], E: deco }); K.rects.push({ x: -11.5, z: -100, hx: 15, hz: 8, yaw: 0 });
    if (on) {
      const M = K.det.marco(-11.5, y, -92, Math.PI), D = K.det.en(M); K.box('m1', -11.5, y - 0.3, -101, 30, 10, 17, 0); K.box('lacre', -11.5, y, -94, 14, 13.4, 5, 0); for (const s of [-1, 1]) { K.cyl('lacre', -11.5 + s * 4.6, y, -90.6, 0.62, 0.55, 10.6, 18); D.L('dorado', s * 4.6, 10.9, -1.4, 1.7, 0.6, 1.7); for (const h of [0.3, 9.9]) D.L('dorado', s * 4.6, h, -1.4, 1.5, 0.5, 1.5); K.box('m1', -11.5 + s * 10.8, y, -92.8, 7.4, 6.6, 3.4, 0); U.techo(K.det.marco(-11.5 + s * 10.8, y, -92.8, 0), 7.4, 3.4, 6.6, 'pagoda', { ...U.E, tejado: 'jade' }, 'm1'); }
      U.techo(K.det.marco(-11.5, y, -93.4, 0), 16, 9, 13.3, 'pagoda', { ...U.E, tejado: 'jade' }, 'm1'); D.L('neg', 0, 2.3, 0.36 - 0.9, 6, 4.6, 0.2); D.L('dorado', 0, 7.4, -0.62, 5.2, 3.4, 0.3); D.L('lacre', 0, 7.4, -0.82, 4.2, 2.6, 0.2); for (let i = 0; i < 5; i++) D.L('dorado', -1.6 + i * 0.8, 7.4, -0.95, 0.12, 2.2, 0.08); U.letrero(M, 0, 5.4, -0.85, 5.6, 0.9, 'THEATRE');
      const e = estrella(); for (let i = 0; i < 26; i++) for (const z of [-70.6, -53.2]) K.det.pieza('cerca', 'estr', e, new THREE.Matrix4().makeTranslation(-30 + i * 1.62, y + (z < -60 ? 0.196 : 0.196), z)); for (const [x, z, w, a, k, t] of [[-37.6, -62, 9, 3, PI2, 'STAR TOURS'], [21, -90, 15, 5.4, PI2, 'STUDIO 9'], [21, -108, 12, 4, PI2]]) { const B = K.det.marco(x, y, z, k); K.box('neg', x, y + 7, z, 0.5, a + 0.4, w + 0.4, 0, NADA); U.letrero(B, 0, 7.2 + a / 2, -0.42, w, a, t ?? null); }
    }
    U.raya(-34, -62, 46, -62); U.cebra(-33, -62, 13, PI2); U.cebra(9, -62, 13, PI2);
    // la rosquilla gigante de la esquina
    U.vereda(33, -40, 26, 27); K.rects.push({ x: 35, z: -38, hx: 5.5, hz: 4.5, yaw: 0 }); if (on) { K.box('m1', 35, y, -38, 11, 4.1, 9, 0); K.box('t3', 35, y + 4.1, -38, 11.8, 0.4, 9.8, 0, SIN); const M = K.det.marco(35, y, -42.5, 0), D = K.det.en(M); D.L('vid', 0, 1.9, -0.05, 9.4, 1.9, 0.08); D.L('t1', 0, 3.2, -0.5, 10.4, 0.1, 1); U.letrero(M, 0, 3.7, -0.12, 9, 0.8, 'DONUTS 24 HRS'); K.geo('masa', new THREE.TorusGeometry(3.6, 1.45, 20, 48), mat4(35, y + 9.4, -38, 0, 0.5, 0), { surface: 'concrete', nav: false }); K.det.pieza('lejos', 'glase', new THREE.TorusGeometry(3.6, 1.5, 18, 48, Math.PI * 2).scale(1, 1, 0.72).translate(0, 0, -0.52).deleteAttribute('uv'), mat4(35, y + 9.4, -38, 0, 0.5, 0)); for (const s of [-1.4, 1.4]) K.beam('reja', new THREE.Vector3(35 + s, y + 4.3, -38 - s * 0.5), new THREE.Vector3(35 + s, y + 5.6, -38 - s * 0.5), 0.14, false); }
    U.auto(25, -31, 0.2, 'auto'); U.auto(25, -35, 0.1, 'combi'); U.auto(26, -47, 1.5, 'auto', null, true);

    /* --- Estación Unión: galpón colonial con torre del reloj --- */
    U.vereda(-62.6, 84, 15, 58); K.rects.push({ x: -62, z: 86, hx: 6, hz: 23, yaw: 0 }, { x: -62.4, z: 60, hx: 3.4, hz: 3.4, yaw: 0 });
    if (on) {
      const M = K.det.marco(-62, y, 86, PI2); K.box('blanca', -62, y - 0.3, 86, 12, 9.6, 46, 0); U.techo(M, 46, 12, 9.3, 'dos', { ...U.E, tejado: 'teja', pendiente: 0.34 }, 'blanca'); const D = K.det.en(M); for (let i = 0; i < 7; i++) { const x = -19.8 + i * 6.6; D.L('corn', x, 3.6, -6.06, 3.9, 6.6, 0.2); D.L(i === 3 ? 'puer' : 'vid', x, 3.2, -6.16, 3.1, 5.8, 0.12); for (const q of [-0.75, 0, 0.75]) D.L('made', x + q, 3.2, -6.24, 0.09, 5.8, 0.06); D.L('made', x, 4.6, -6.24, 3.1, 0.1, 0.06); } D.L('teja', 0, 0.5, -6.1, 46, 1, 0.12); U.letrero(M, 0, 7.9, -6.2, 14, 1.3, 'UNION STATION');
      K.box('blanca', -62.4, y, 60, 6.8, 25, 6.8, 0); const T = K.det.en(K.det.marco(-62.4, y, 60, 0)); for (const [dx, dz, w, d] of [[0, -3.45, 3.6, 0.1], [0, 3.45, 3.6, 0.1], [-3.45, 0, 0.1, 3.6], [3.45, 0, 0.1, 3.6]]) { T.L('neg', dx, 21.6, dz, w, 4.4, d); K.geo('corn', new THREE.CylinderGeometry(1.55, 1.55, 0.16, 32), mat4(-62.4 + dx * 1.01, y + 16, 60 + dz * 1.01, dz ? PI2 : 0, 0, dx ? PI2 : 0), { surface: 'concrete', nav: false }); T.L('neg', dx * 1.06, 16.5, dz * 1.06, dx ? 0.05 : 0.12, 1.1, dz ? 0.05 : 0.12); T.L('neg', dx * 1.06 + (dz ? 0.35 : 0), 16, dz * 1.06 + (dx ? 0.35 : 0), dx ? 0.05 : 0.8, 0.12, dz ? 0.05 : 0.8); } T.L('corn', 0, 19, 0, 7.4, 0.5, 7.4); T.L('corn', 0, 25, 0, 7.8, 0.7, 7.8); U.techo(K.det.marco(-62.4, y, 60, 0), 6.8, 6.8, 25.3, 'cuatro', { ...U.E, tejado: 'teja', pendiente: 0.5, tejas: false }, 'blanca'); T.L('reja', 0, 31, 0, 0.12, 5, 0.12);
    }
    U.arboles(-72, 62, -72, 108, 11, 'palmera', [0.95, 1.2]); U.autos(-92.5, 56, -92.5, 112, 4, ['taxi', 'auto']); K.crates(-74, 92, 4); U.puestoFeria(-86, 98, 0); U.puestoFeria(-80, 98, 0);

    /* --- Pershing Square: el campanario violeta y la fuente seca --- */
    K.rects.push({ x: -26, z: 86, hx: 2.6, hz: 2.6, yaw: 0 }); if (on) { K.box('purp', -26, y, 86, 4.6, 30, 4.6, 0); const T = K.det.en(K.det.marco(-26, y, 86, 0)); for (const h of [23, 26]) for (const [a, b] of [[0, -2.33], [0, 2.33], [-2.33, 0], [2.33, 0]]) T.L('neg', a, h, b, a ? 0.08 : 2.4, 2.2, b ? 0.08 : 2.4); K.geo('rosada', new THREE.SphereGeometry(1.5, 24, 16), mat4(-26, y + 24.6, 86), { surface: 'concrete', nav: false }); K.box('purp', -20, y, 88.4, 8, 5, 0.7, 0); K.box('t3', -4, y, 88.6, 14, 3.2, 0.7, 0); for (const [x, z] of [[-24, 60], [-2, 60], [2, 84]]) { K.geo('rosada', new THREE.SphereGeometry(0.9, 20, 14), mat4(x, y + 0.75, z), { surface: 'concrete' }); K.nav.push({ x, z, hx: 0.9, hz: 0.9, yaw: 0, y0: y, y1: y + 1.6 }); } }
    U.cantero(-24, 72, 5, 9); U.cantero(1, 72, 5, 9); U.arboles(-30, 55, 6, 55, 9, 'palmera', [1, 1.25]); U.arboles(-30, 90, 6, 90, 12, 'palmera', [1, 1.25]); for (const [x, z, a] of [[-16, 60, 0], [-8, 60, 0], [-19, 80, PI2]]) U.banco(x, z, a);

    /* --- Grand Park y el Ayuntamiento --- */
    for (const [a, b, c, d] of [[56, -36, 56, -14], [56, 14, 56, 36], [78, -36, 78, 36]]) U.arboles(a, b, c, d, 8, 'palmera', [1.05, 1.35]); K.rects.push({ x: 70, z: 0, hx: 4.4, hz: 4.4, yaw: 0 }); if (on) { K.cyl('zoc', 70, y, 0, 4.4, 4.4, 0.75, 36); K.cyl('agua', 70, y + 0.7, 0, 4, 4, 0.08, 36, NADA); K.cyl('ayto', 70, y, 0, 0.8, 0.5, 2.4, 20); K.cyl('ayto', 70, y + 2.3, 0, 0.6, 2, 0.4, 28, NADA); } for (const z of [-22, 22]) U.cantero(67, z, 9, 5); for (const z of [-30, -15, 15, 30]) if (on) K.estandarte(82, z, PI2, 'pano');
    U.vereda(112, 0, 56, 48, 0, 'plaza'); const ay = { ...U.E, muros: ['ayto'], vano: 'guillotina', w: 1.2, h: 2.1, paso: 2.6, pilastra: 1, pilar: 'ayto', tienda: 0, linea: false, techo: 'retiro', vertical: 0, bandera: 0, clima: 0, luces: 0.25 }, todas = { n: 'calle', s: 'calle', e: 'calle', w: 'calle' };
    let h = U.edificio({ x: 112, z: 0, w: 40, d: 34, pisos: 4, E: ay, caras: todas, mat: 'ayto' }); h += U.edificio({ x: 112, z: 0, w: 25, d: 23, pisos: 3, E: ay, caras: todas, mat: 'ayto', yb: h }); h += U.edificio({ x: 112, z: 0, w: 15, d: 15, pisos: 12, E: ay, caras: todas, mat: 'ayto', yb: h });
    if (on) {
      const D = K.det.en(K.det.marco(112, y + h, 0, 0)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = -4.8 + i * 3.2; D.L('ayto', a, 2.6, s * 6, 0.8, 5.2, 0.8); D.L('ayto', s * 6, 2.6, a, 0.8, 5.2, 0.8); } D.L('ayto', 0, 2.6, 0, 9.6, 5.2, 9.6); D.L('corn', 0, 5.5, 0, 14, 0.7, 14); for (let i = 0; i < 9; i++) D.L('ayto', 0, 6.3 + i * 0.85, 0, 12 - i * 1.2, 0.86, 12 - i * 1.2); D.L('luzF', 0, 14.4, 0, 1.6, 1.6, 1.6); D.L('reja', 0, 18, 0, 0.16, 6, 0.16);
      for (let i = 0; i < 6; i++) columna(K, 90.4, y, -10 + i * 4, 9, 0.6, 'ayto'); K.box('ayto', 90.4, y + 9, 0, 2.2, 1.5, 24, 0, SIN); K.slab(88.8, y, 0, 6, 27, 0, 'plaza', 0.3); U.letrero(K.det.marco(89.2, y, 0, PI2), 0, 9.8, -0.05, 12, 1.1, 'CITY HALL');
    }
    // el centro: torres de vidrio alrededor y la corona redonda
    for (const [x, z, w, d, p, E, c, r] of [[76, -68, 26, 24, 24, vidrio, 2, 'corona'], [72, -98, 28, 22, 15, cinta, 1, 'plano'], [108, -88, 28, 24, 19, vidrio, 1, 'plano'], [142, -84, 24, 28, 14, deco, 3, 'plano'], [76, 104, 26, 24, 13, cinta, 1, 'plano'], [108, 80, 24, 22, 20, vidrio, 2, 'plano'], [168, -40, 20, 30, 17, vidrio, 1, 'plano'], [168, 2, 20, 34, 12, deco, 3, 'plano'], [168, 44, 20, 30, 16, cinta, 1, 'plano'], [140, 60, 18, 20, 9, deco, 2, 'plano']]) { U.vereda(x, z, w + 5, d + 5); U.torre({ x, z, w, d, pisos: p, E: { ...E, pisos: [p, p] }, cuerpos: c, remate: r }); }
    U.vereda(74, 68, 30, 30); K.rects.push({ x: 74, z: 68, hx: 12, hz: 12, yaw: 0 }); if (on) { let yb = y; for (const [r, a] of [[12.2, 34], [11.2, 22], [9.8, 14]]) { K.cyl('ayto', 74, yb, 68, r, r, a, 40, yb > y ? SIN : {}); for (let i = 0; i < a / 3.6 - 1; i++) K.cyl('vid', 74, yb + 1.1 + i * 3.6, 68, r + 0.06, r + 0.06, 2.1, 40, NADA); yb += a; } for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; K.det.en(K.det.marco(74, yb, 68, a)).L('luzF', 0, 2.2, 9, 1.1, 4.4, 0.3); } }

    /* --- la loma: el cartel, el observatorio y la antena --- */
    cartel(K, -36, -166); if (on) {
      const ox = 92, oz = -196, oy = K.y(ox, oz); K.box('blanca', ox, oy - 6, oz, 34, 11, 14, 0, NADA); for (const [dx, r] of [[0, 6.4], [-14, 3.6], [14, 3.6]]) { K.cyl('blanca', ox + dx, oy + 5, oz, r, r, r * 0.7, 28, NADA); K.geo('jade', new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, PI2), mat4(ox + dx, oy + 5 + r * 0.7, oz), { collide: false, nav: false }); }
      const ax = 10, az = -262, ah = K.y(ax, az); for (const s of [-1, 1]) for (const q of [-1, 1]) K.beam('reja', new THREE.Vector3(ax + s * 3, ah - 1, az + q * 3), new THREE.Vector3(ax + s * 0.3, ah + 46, az + q * 0.3), 0.22, false); for (let i = 1; i < 10; i++) { const r = 3 - i * 0.27, yy = ah + i * 4.6; K.box('reja', ax, yy, az, r * 2, 0.16, 0.16, 0, NADA); K.box('reja', ax, yy, az, 0.16, 0.16, r * 2, 0, NADA); } K.cyl('t1', ax, ah + 46, az, 0.2, 0.12, 12, 8, NADA);
    }
    for (const [x, z, s] of [[-70, -142, 0.8], [-44, -150, 0.7], [54, -146, 0.8], [70, -158, 0.75], [120, -148, 0.8], [150, -160, 0.7], [-86, -156, 0.7], [30, -178, 0.6]]) K.tree(x, z, s, 'alta'); for (const [x, z, s] of [[-58, -146, 1.3], [64, -150, 1.6], [104, -154, 1.2], [140, -146, 1.5], [18, -150, 1.1], [-20, -152, 1.2]]) K.boulder?.(x, z, s);

    /* --- calle: palmeras, faroles, autos, defensas --- */
    U.arboles(-88, -9.4, -58, -9.4, 10, 'palmera', [1.05, 1.35]); U.arboles(-88, 9.4, -58, 9.4, 10, 'palmera', [1.05, 1.35]); U.arboles(-30, -9.4, 44, -9.4, 11, 'palmera', [1.05, 1.35]); U.arboles(-30, 9.4, 44, 9.4, 11, 'palmera', [1.05, 1.35]); U.arboles(-30, -53, 6, -53, 9, 'palmera', [1.1, 1.4]); U.arboles(13.9, 100, 13.9, 176, 13, 'palmera', [1, 1.3]); U.arboles(-176, -10, -130, -10, 9, 'palmera', [1, 1.3]); U.arboles(-176, 10, -130, 10, 9, 'palmera', [1, 1.3]);
    for (const x of [-36.5, 11]) { U.farolas(x, -48, x, -16, 15); U.farolas(x, 16, x, 48, 15); U.farolas(x, 98, x, 170, 18); } U.farolas(-90, -8, -58, -8, 15); for (const s of [-1, 1]) U.farolas(52, s * 44, 80, s * 44, 13);
    U.raya(-92, 0, 54, 0); U.raya(14, -52, 14, 176); U.raya(-36, -124, -36, 170); U.raya(-94, -124, -94, 170); for (const z of [-12.4, 12.4]) U.cebra(14, z, 10); U.cebra(9, 0, 18, PI2); U.cebra(-33, 0, 18, PI2);
    U.autos(-52.6, -120, -52.6, -66, 5, ['auto', 'combi']); U.autos(-35, 100, -35, 174, 6, ['auto', 'taxi', 'combi']); U.autos(16.8, 20, 16.8, 110, 6, ['auto', 'taxi']); U.auto(-68, 3.6, 0.1, 'colectivo', 't1', true); U.auto(-24, -3.4, 3.2, 'auto', null, true); U.auto(26, 4, 0.5, 'taxi'); U.auto(-20, -58, 0.9, 'auto'); U.auto(6, -66, 2.2, 'combi', null, true); U.auto(-93, 34, 1.5, 'combi'); U.auto(-93, -46, 1.6, 'auto');
    U.barricada(-90, 4, PI2, 10); U.barricada(-64, -4, PI2, 9); U.barricada(-36, -40, 0, 9); U.barricada(14, 3, PI2, 10); U.barricada(14, -46, 0, 9); U.barricada(47, -10, PI2, 9); U.barricada(-36, 52, 0, 9); U.barricada(50, 42, PI2, 9); for (const [x, z, r] of [[-86, -16, 2.2], [-44, 6, 2.6], [30, -4, 2.2], [48, -30, 2.2], [14, 58, 2.2], [-54, 112, 2]]) U.escombro(x, z, r, 'hormi');
    for (const [x, z, a] of [[-74, 10.5, PI2], [-88, 64, 0], [-74, 70, PI2], [-18, -56, PI2], [2, -58, PI2], [-24, 62, PI2], [2, 64, 0.4], [62, 12, PI2], [62, -14, PI2]]) K.sandbags(x, z, 5, a); for (const [x, z, a, n] of [[-92, -12, PI2, 2], [-10, -50.5, 0, 3], [-8, 52, 0, 2], [55, 0, PI2, 2]]) K.jersey(x, z, a, n);
    K.base('oeste', -154, 0, -PI2); K.base('este', 146, 132, PI2);
    armas(K, this, [['mg', -68, 5, PI2, 'este', 'A'], ['aa', -92.6, -34, PI2, 'este', 'A'], ['mg', -74, 60, PI2, 'este', 'B'], ['mg', 4, -62, PI2, 'este', 'C'], ['aa', 14, -60, PI2, 'este', 'C'], ['mg', -2, 78, PI2, 'este', 'D'], ['obus', 12, 90, PI2, 'este', 'D'], ['mg', 50, 9, PI2, 'este', 'E'], ['mg', 50, -11, PI2, 'este', 'E'], ['aa', 50, -36, PI2, 'este', 'E']]);
    U.horizonte('occidental', { alto: (x, z) => (x > 20 && Math.abs(z) < 260 && x < 420 ? 0.62 : 0.08), hueco: (x, z) => z < -150 || (x > -165 && x < -55 && Math.abs(z) < 640) });
  },
});
