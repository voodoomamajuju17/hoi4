import * as THREE from 'three';
import { Assembly, box, blob, latheZ, tubeZ, extrude, roundRect } from './geometry.js';
import { buildOptic, buildMiniReflex, addScrew } from './parts.js';

/**
 * TALLER — de seis chasis salen todas las armas. La malla de cada chasis se deforma (cañón más largo, corto o grueso, culata recogida) y
 * encima se le arman las piezas compartidas: silenciador, empuñaduras, miras, láser, bípode. Sirve igual para cualquier facción
 * mientras respete los puntos de ARMAS (models.js).
 *
 * corte: a partir de qué z es solo caño (lo de atrás no se toca) · eje: altura del ánima · r: radio de la boca
 * abajo / lado: dónde van la empuñadura y el láser · caja: bloque del visor de fábrica, que se saca si se pone otro
 */
const P = {
  rifle: { corte: -0.41, eje: 0.075, r: 0.0165, abajo: [0.044, -0.345], lado: [0.033, 0.078, -0.33], riel: 0.1036, caja: [0.109, -0.075, 0.04], tubo: [0.142, -0.022, 0.0155, 0.052, 0.007], abierta: [0.1212, -0.022, 0.0486, 0.041, 0.034] },
  lmg: { corte: -0.4, eje: 0.075, r: 0.0175, abajo: [0.044, -0.345], lado: [0.034, 0.078, -0.3], riel: 0.1036, caja: [0.109, -0.08, 0.04], tubo: [0.142, -0.022, 0.0155, 0.052, 0.007], abierta: [0.1212, -0.022, 0.0486, 0.041, 0.034] },
  sniper: { corte: -0.452, eje: 0.075, r: 0.0205, abajo: [0.046, -0.36], lado: [0.036, 0.078, -0.33], riel: 0.1036 },
  smg: { corte: -0.272, eje: 0.068, r: 0.014, abajo: [0.044, -0.268], lado: [0.03, 0.07, -0.225], riel: 0.0925, caja: [0.0965, -0.055, 0.04], tubo: [0.13, -0.004, 0.0142, 0.046, 0.006], abierta: [0.1066, -0.004, 0.0366, 0.031, 0.03] },
  launcher: { corte: -0.42, eje: 0.07, r: 0.05, abajo: [0.02, -0.3], lado: [0.05, 0.08, -0.3], riel: 0.0925 },
  pistol: { corte: -9, eje: 0.036, r: 0.011, abajo: [-0.006, -0.096], lado: [0, -0.016, -0.09], riel: 0 },
};
const CULATA = 0.045;                      // de acá para atrás es culata (cada facción puede traer la suya: PROPIO en models.js)
const CAJON = new Map();                 // geometrías ya deformadas

/** Copia deformada de la malla del chasis; `propio`: lo que la facción tiene distinto (corte, culata). Comparte uv, normales e índices con la original. */
export function deformar(base, id, forma, quitaVisor, propio = null) {
  const c = propio ? { ...P[id], ...propio } : P[id], culata = c.culata ?? CULATA, k = [base.uuid, forma.canon, forma.grueso, forma.culata, quitaVisor].join('|'); let g = CAJON.get(k); if (g) return g;
  const a = base.attributes.position.array, p = new Float32Array(a); g = new THREE.BufferGeometry();
  if (forma.canon || forma.grueso !== 1) for (let i = 0; i < p.length; i += 3) if (p[i + 2] < c.corte) {
    const q = Math.min(1, (c.corte - p[i + 2]) / 0.09 + 0.3), e = 1 + (forma.grueso - 1) * q;
    p[i] *= e; p[i + 1] = c.eje + (p[i + 1] - c.eje) * e; p[i + 2] -= forma.canon * (forma.canon > 0 ? Math.min(1, (c.corte - p[i + 2]) / 0.03) : 1);
  }
  if (forma.culata !== 1) for (let i = 2; i < p.length; i += 3) if (p[i] > culata) p[i] = culata + (p[i] - culata) * forma.culata;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', base.attributes.uv); g.setAttribute('normal', base.attributes.normal);
  if (quitaVisor && c.caja) {
    const I = base.index.array, n = [], [y0, z0, z1] = c.caja, dentro = (v) => a[v * 3 + 1] > y0 && a[v * 3 + 2] > z0 && a[v * 3 + 2] < z1;
    for (let i = 0; i < I.length; i += 3) if (!(dentro(I[i]) || dentro(I[i + 1]) || dentro(I[i + 2]))) n.push(I[i], I[i + 1], I[i + 2]);
    g.setIndex(new THREE.BufferAttribute(new I.constructor(n), 1));
  } else g.setIndex(base.index);
  CAJON.set(k, g); return g;
}

/** Visor alternativo. Devuelve lo mismo que armarVisor. */
export function otroVisor(id, que) {
  const c = P[id], asm = new Assembly(id + '-visor-' + que);
  if (que === 'abierta') {
    const [y, z, w, h, len] = c.abierta, b = box(0.026, y - c.riel + 0.001, len * 0.9, 0.002, 1); asm.add(b, 'alu_fine', { y: (y + c.riel) / 2, z }); b.dispose();
    const o = buildMiniReflex(asm, { w, h, len, y, z, fino: true, matBody: 'alu_fine' }); return { asm, optica: o, sight: [0, y + h * 0.56, z + len * 0.14] };
  }
  const [y, z, r, len, hood] = c.tubo, x3 = que === 'x3';
  const o = buildOptic(asm, { rTube: x3 ? r * 1.06 : r, len: x3 ? 0.125 : len, hood: x3 ? 0.012 : hood, y, z: x3 ? z - 0.03 : z, railTop: c.riel, matBody: 'alu_fine', matSteel: 'steel' });
  if (x3) for (const [dz, e] of [[0.022, 1.42], [-0.05, 1.3]]) { const t = tubeZ(r * e, r * 0.98, 0.014, 32); asm.add(t, 'steel', { y, z: z - 0.03 + dz }); t.dispose(); }
  return { asm, optica: o, sight: [0, y, o.lensZ] };
}

/** Piezas que se cuelgan del chasis. `boca` es la z de la boca ya deformada. Devuelve { asm, avance } (cuánto se corrió la boca). */
export function piezas(id, lista, boca, grueso = 1, propio = null) {
  const c = propio ? { ...P[id], ...propio } : P[id], asm = new Assembly(id + '-piezas'), pon = (g, m, t) => { asm.add(g, m, t); g.dispose(); }, R = c.r * grueso; let avance = 0;
  for (const q of lista) {
    const [ay, az] = c.abajo, [lx, ly, lz] = c.lado;
    if (q === 'silenciador') {
      const r = id === 'pistol' ? 0.0152 : Math.max(0.0195, R + 0.0035), L = id === 'pistol' ? 0.115 : id === 'sniper' ? 0.19 : 0.15, z0 = boca + (id === 'pistol' ? 0.002 : 0.022);
      pon(latheZ([[z0, r * 0.72], [z0 - 0.004, r * 0.9], [z0 - 0.012, r * 0.9], [z0 - 0.014, r], [z0 - L + 0.004, r], [z0 - L, r - 0.003], [z0 - L, 0.0062], [z0 - L + 0.02, 0.0058]], 40), 'pieza', { y: c.eje });
      for (let i = 0; i < 3; i++) pon(tubeZ(r + 0.0009, r - 0.002, 0.004, 40), 'steel', { y: c.eje, z: z0 - L * (0.3 + i * 0.22) });
      avance = Math.max(avance, L - (boca - z0) * -1);
    } else if (q === 'compensador') {
      const r = R + 0.004, z0 = boca + 0.012, L = 0.062;
      pon(latheZ([[z0, R * 0.9], [z0 - 0.003, r], [z0 - 0.014, r], [z0 - 0.016, r * 0.82], [z0 - 0.024, r * 0.82], [z0 - 0.026, r], [z0 - 0.034, r], [z0 - 0.036, r * 0.82], [z0 - 0.044, r * 0.82], [z0 - 0.046, r], [z0 - L + 0.002, r], [z0 - L, r - 0.002], [z0 - L, 0.007], [z0 - L + 0.02, 0.006]], 36), 'steel', { y: c.eje });
      for (const s of [-1, 1]) pon(box(0.004, r * 1.5, L * 0.72, 0.0012, 1), 'steel', { x: s * r * 0.96, y: c.eje, z: z0 - L * 0.52 });
      avance = Math.max(avance, L - 0.012);
    } else if (q === 'choque') {
      const r = R + 0.002; pon(latheZ([[boca + 0.012, R * 0.9], [boca + 0.008, r], [boca - 0.018, r], [boca - 0.026, r * 0.8], [boca - 0.026, r * 0.52], [boca, r * 0.5]], 36), 'steel_bright', { y: c.eje }); avance = Math.max(avance, 0.026);
    } else if (q === 'vertical') {
      pon(box(0.024, 0.01, 0.05, 0.002, 1), 'pieza', { y: ay, z: az });
      pon(latheZ([[0, 0.0001], [0, 0.0125], [0.012, 0.0138], [0.03, 0.0122], [0.055, 0.0128], [0.074, 0.0146], [0.08, 0.0135], [0.082, 0.0001]], 22), 'rubber', { y: ay - 0.002, z: az, rx: Math.PI / 2 });
      for (let i = 0; i < 4; i++) pon(tubeZ(0.0142, 0.011, 0.003, 22), 'pieza', { y: ay - 0.022 - i * 0.012, z: az, rx: Math.PI / 2 });
    } else if (q === 'angular') {
      pon(extrude([[-0.045, 0], [0.036, 0], [0.036, -0.007], [0.012, -0.034], [-0.004, -0.037], [-0.045, -0.008]], 0.021, { bevel: 0.003, bevelSegments: 2 }), 'pieza', { y: ay + 0.002, z: az, ry: -Math.PI / 2 });
    } else if (q === 'peso' || q === 'contrapeso') {
      const y = id === 'pistol' ? ay - 0.006 : ay - 0.008, L = id === 'pistol' ? 0.062 : 0.07;
      pon(extrude(roundRect(0.0225, 0.017, 0.0035, 3), L, { bevel: 0.0014 }), 'pieza', { y, z: az }); for (const s of [-1, 1]) addScrew(asm, 'steel_bright', s * 0.0115, y, az + L * 0.28 * s, 0.003, 'x', 0.005);
    } else if (q === 'laser') {
      const y = id === 'pistol' && lista.includes('contrapeso') ? ly - 0.016 : ly;
      pon(box(id === 'pistol' ? 0.021 : 0.017, 0.019, 0.052, 0.0028, 2), 'pieza', { x: lx, y, z: lz }); pon(latheZ([[0, 0.0062], [-0.006, 0.0062], [-0.006, 0.0036], [-0.002, 0.0034], [-0.002, 0.0001]], 20), 'steel', { x: lx, y, z: lz - 0.026 });
      pon(blob(0.006, 0.005, 0.006, 0.0014, 2), 'rubber', { x: lx, y: y + 0.0105, z: lz + 0.012 });
    } else if (q === 'bipode') {
      pon(box(0.03, 0.013, 0.026, 0.002, 1), 'pieza', { y: ay, z: az - 0.045 });
      for (const s of [-1, 1]) { pon(tubeZ(0.0046, 0.001, 0.15, 14), 'steel', { x: s * 0.015, y: ay - 0.008, z: az + 0.03, rx: 0.05 }); pon(tubeZ(0.0062, 0.001, 0.07, 14), 'pieza', { x: s * 0.015, y: ay - 0.0065, z: az - 0.005, rx: 0.05 }); pon(blob(0.013, 0.013, 0.016, 0.004, 2), 'rubber', { x: s * 0.015, y: ay - 0.013, z: az + 0.11 }); }
    } else if (q === 'guia') {
      pon(box(0.038, 0.05, 0.12, 0.004, 2), 'pieza', { x: 0.066, y: 0.092, z: -0.2 }); pon(latheZ([[0, 0.0145], [-0.012, 0.0155], [-0.012, 0.0115], [-0.003, 0.011]], 28), 'steel', { x: 0.066, y: 0.098, z: -0.26 });
      pon(latheZ([[0, 0.011], [-0.0012, 0.0001]], 28), 'glass', { x: 0.066, y: 0.098, z: -0.263 }); pon(box(0.012, 0.01, 0.07, 0.002, 1), 'steel', { x: 0.05, y: 0.066, z: -0.2 });
    } else if (q === 'tirador') continue;
  }
  return { asm, avance };
}
