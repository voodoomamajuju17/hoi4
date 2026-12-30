import { makeNoise, clamp01, lerp, smooth } from '../../../shooter/src/battle/noise.js';
import { CAMPOS, JUNTA } from './tablas.js';
import * as Cuentas from './cuentas.js';

/**
 * El campo de batalla. Puro: sin three, sin DOM, y repite igual con la misma semilla.
 *
 * Al norte (z negativa) un arroyo seco que muere en un salar, al sur un terraplén de tren que termina en la estación, y en el medio unas ruinas
 * en pleno cruce de caminos. De un lado al otro los vehículos cruzan por cualquiera de esos tres lugares, que son llanos, o más lejos por el vado
 * y por el paso a nivel; a pie se cruza por donde sea. Ahí están los cinco pueblos: uno al sur de cada base (la granja y el puesto) y los tres del medio.
 * Alrededor de cada base y de cada pueblo queda lugar llano y vacío para construir. Lo que estorba, y todo lo que se junta, está en espejo (x, -x)
 * para que ningún bando salga con ventaja; el resto varía con la semilla.
 */
const E = 1.5;                                          // cuánto se estira la Estepa del shooter
const MEDIO = 315, BORDE = 435;                         // lo que se juega y lo que se dibuja
const CELDA = 3, FINO = 1.5, GRUESO = 6;                // celda de paso, grilla de alturas de adentro y de afuera
const TAN_AUTO = Cuentas.tan((27 * Math.PI) / 180), TAN_PIE = Cuentas.tan((50 * Math.PI) / 180);

const VADO = -240, NIVEL = 240;                         // z de los pasos francos del arroyo y del terraplén
const FIN_ARROYO = -164, FIN_VIA = 166;                 // hasta dónde llegan: de ahí para el medio, salar y estación
const BASE = { x: 240, y: 7.6 };
/** Los pueblos, del lado de la derecha; `y`: a qué altura queda su llano. Cada centro cae en un cruce de la grilla, como pide un edificio de lado par. */
const LADO = { x: 147, z: 117, y: 7.2 }, NORTE = { x: 0, z: -123, y: 4.7 }, SUR = { x: 0, z: 129, y: 5.9 }, RUINAS = { x: 0, z: 0, y: 5.6 };
const PUEBLOS = [LADO, NORTE, SUR, RUINAS], LLANO = 47;  // metros sin nada alrededor de un pueblo
/** Dónde se junta y cuánto ocupa cada cosa; cuánto tiene y cuántos obreros entran, en tablas.js. Lo del pueblo de al lado se mide mirando hacia su base. */
export const RADIO = { trigal: 9, fierros: 8, chica: 5, veta: 6.5, ruinas: 7 };
export const EN_CASA = [[-6, 34, 'c', CAMPOS.trigal, JUNTA.campo, RADIO.trigal, 'trigal'], [-4, -33, 'h', CAMPOS.fierros, JUNTA.fierros, RADIO.fierros, 'fierros'], [-36, 6, 'l', CAMPOS.litio, JUNTA.chico, RADIO.chica, 'veta']];
export const AL_LADO = [[30, 24, 'c', CAMPOS.trigal2, JUNTA.afuera, RADIO.trigal, 'trigal'], [34, -24, 'h', CAMPOS.fierros2, JUNTA.afuera, RADIO.fierros, 'fierros']];

export const gauss = (x, z, cx, cz, r) => Cuentas.exp(-(Cuentas.cuad(x - cx) + Cuentas.cuad(z - cz)) / (r * r));
const cauceX = (z) => 19 * Cuentas.sin(z * 0.021 + 0.9) + 8 * Cuentas.sin(z * 0.047 + 2);
const cauceD = (z) => 19 * 0.021 * Cuentas.cos(z * 0.021 + 0.9) + 8 * 0.047 * Cuentas.cos(z * 0.047 + 2);
const viaX = (z) => 15 * Cuentas.sin((z - 60) * 0.0088) - 3;
const viaD = (z) => 15 * 0.0088 * Cuentas.cos((z - 60) * 0.0088);
/** 1 en el eje de un paso franco, 0 lejos. */
const franco = (z, c) => 1 - smooth(15, 29, Math.abs(z - c));
/** Metros hasta el pueblo más cercano. */
const aPueblo = (x, z) => { let m = 1e9; for (const p of PUEBLOS) m = Math.min(m, Cuentas.hypot(Math.abs(x) - p.x, z - p.z)); return m; };

/** Distancia a una línea quebrada. */
export function aLinea(P, x, z) {
  let m = 1e9;
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1], b = P[k], dx = b.x - a.x, dz = b.z - a.z, t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1));
    m = Math.min(m, Cuentas.cuad(x - a.x - dx * t) + Cuentas.cuad(z - a.z - dz * t));
  }
  return Math.sqrt(m);
}
/** Curva suave por los puntos dados, un punto cada `paso` metros, con un poco de vaivén. */
export function curva(P, N, vaiven = 1.6, paso = 4) {
  const out = [], p = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], n = Math.max(2, Math.round(Cuentas.hypot(c[0] - b[0], c[1] - b[1]) / paso));
    for (let k = 0; k < n + (i === P.length - 2 ? 1 : 0); k++) {
      const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      const x = f(0), z = f(1);
      out.push({ x: x + N.n2(x * 0.03, z * 0.03 + 7) * vaiven * 2, z: z + N.n2(x * 0.03 + 9, z * 0.03) * vaiven * 2 });
    }
  }
  return out;
}
/** Coordenadas locales de un rectángulo { x, z, giro }: ancho sobre la primera, largo sobre la segunda. */
export const enRecto = (r, x, z) => { const dx = x - r.x, dz = z - r.z, c = Cuentas.cos(r.giro), s = Cuentas.sin(r.giro); return [dx * c - dz * s, dx * s + dz * c]; };
/** Cuánto falta para llegar al borde de un rectángulo (negativo adentro). */
export const aRecto = (r, x, z) => { const [u, v] = enRecto(r, x, z); return Math.max(Math.abs(u) - r.ancho / 2, Math.abs(v) - r.largo / 2); };

export function estepa(semilla = 1) {
  const N = makeNoise(5022 + Math.imul(semilla, 1)), R = makeNoise(90001 + semilla * 7919), rnd = R.rnd, entre = (a, b) => a + (b - a) * rnd();

  /* ---------------------------------------------------------------- relieve */

  const llano = (x, z) => {
    const u = x / E, v = z / E;
    let h = 6 + N.fbm(u * 0.0065, v * 0.0065, 3) * 15 + N.fbm(u * 0.03, v * 0.03, 3) * 1.5;
    h = lerp(5.4 + N.fbm(u * 0.03, v * 0.03, 2) * 0.5, h, smooth(24, 96, Math.abs(x)));
    // kurganes: dos lomas por lado que miran a los pasos
    for (const s of [-1, 1]) h += 8.5 * gauss(x, z, s * 104, -166, 33) + 7 * gauss(x, z, s * 98, 178, 30);
    const b = Math.max(Math.abs(x), Math.abs(z)); h += (4 + N.fbm(u * 0.012, v * 0.012, 2) * 9) * smooth(MEDIO + 8, BORDE, b);
    // el llano de cada pueblo y las mesetas de las bases: apenas ondulado, para que cualquier edificio apoye
    for (const p of PUEBLOS) { const q = Cuentas.hypot(Math.abs(x) - p.x, z - p.z); if (q < 78) h = lerp(p.y + (h - p.y) * 0.05, h, smooth(LLANO + 1, 78, q)); }
    const q = Cuentas.hypot(Math.max(0, Math.abs(Math.abs(x) - BASE.x) - 14), Math.max(0, Math.abs(z) - 22));
    return lerp(BASE.y, h, smooth(50, 98, q));
  };
  const relieve = (x, z) => {
    let h = llano(x, z);
    if (z < FIN_ARROYO && Math.abs(x) < 80) {           // arroyo seco: lecho de grava y barrancas
      const d = Math.abs(x - cauceX(z)) / Cuentas.hypot(1, cauceD(z)), marco = smooth(-MEDIO + 14, -MEDIO - 8, z), v = Math.max(franco(z, VADO), marco * 0.6), hondo = (3.3 - 1.2 * marco) * smooth(FIN_ARROYO, -190, z);
      const lecho = 5.2 + N.n2(x * 0.03, z * 0.05) * 2.2, k = clamp01((d - lecho) / lerp(4.6 + N.n2(x * 0.06 + 3, z * 0.06) * 2, 22, v));
      h -= hondo * (1 - (0.35 * k + 0.65 * k * k * (3 - 2 * k)));
    }
    if (z > FIN_VIA - 6 && Math.abs(x) < 80) {          // terraplén: lomo parejo con la vía arriba
      const d = Math.abs(x - viaX(z)) / Cuentas.hypot(1, viaD(z)), v = Math.max(franco(z, NIVEL), smooth(MEDIO - 14, MEDIO + 8, z) * 0.35), cima = llano(viaX(z), z) + 2.7 * smooth(FIN_VIA, 190, z), k = clamp01((d - 3.3) / lerp(4.2, 24, v));
      h = lerp(cima, h, 0.35 * k + 0.65 * k * k * (3 - 2 * k));
    }
    return h;
  };

  // dos grillas: fina en lo que se juega, gruesa en el marco; en la costura la fina copia los tramos rectos de la gruesa
  const nf = (MEDIO * 2) / FINO + 1, ng = (BORDE * 2) / GRUESO + 1, HF = new Float32Array(nf * nf), HG = new Float32Array(ng * ng);
  for (let j = 0; j < ng; j++) for (let i = 0; i < ng; i++) {
    const x = i * GRUESO - BORDE, z = j * GRUESO - BORDE;
    if (Math.max(Math.abs(x), Math.abs(z)) >= MEDIO) HG[j * ng + i] = relieve(x, z);
  }
  const leer = (H, n, paso, medio, x, z) => {
    const fx = Math.min(Math.max((x + medio) / paso, 0), n - 1.0001), fz = Math.min(Math.max((z + medio) / paso, 0), n - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * n + i;
    // la misma diagonal que dibuja vista/terreno.js: de (i+1, j) a (i, j+1)
    return u + v <= 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + n] - H[k]) * v : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - u) + (H[k + 1] - H[k + n + 1]) * (1 - v);
  };
  for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) {
    const x = i * FINO - MEDIO, z = j * FINO - MEDIO, borde = i === 0 || j === 0 || i === nf - 1 || j === nf - 1;
    HF[j * nf + i] = borde ? leer(HG, ng, GRUESO, BORDE, x, z) : relieve(x, z);
  }
  const alto = (x, z) => (x >= -MEDIO && x <= MEDIO && z >= -MEDIO && z <= MEDIO ? leer(HF, nf, FINO, MEDIO, x, z) : x >= -BORDE && x <= BORDE && z >= -BORDE && z <= BORDE ? leer(HG, ng, GRUESO, BORDE, x, z) : relieve(x, z));
  /** Tangente de la pendiente. */
  const pendiente = (x, z, e = 1.5) => Cuentas.hypot(alto(x + e, z) - alto(x - e, z), alto(x, z + e) - alto(x, z - e)) / (2 * e);

  /* ---------------------------------------------------- caminos y lo que se construyó */

  const caminos = [
    [6.4, [[-BORDE, 22], [-360, 14], [-300, 4], [-240, 0], [-204, -10], [-160, 4], [-88, -4], [-34, 12], [0, 14], [34, 12], [88, -4], [160, 4], [204, -10], [240, 0], [300, 4], [360, 14], [BORDE, 22]]],
    [4.8, [[-240, 0], [-206, 50], [-168, 91], [-147, 103], [-124, 108], [-84, 114], [-34, 115], [0, 115], [34, 115], [84, 114], [124, 108], [147, 103], [168, 91], [206, 50], [240, 0]]],
    [4.8, [[-240, 0], [-200, -66], [-140, -76], [-76, -108], [-34, -111], [0, -111], [34, -111], [76, -108], [140, -76], [200, -66], [240, 0]]],
    [3.6, [[-124, 108], [-116, 140], [-128, 184], [-112, 226], [-50, 239], [viaX(NIVEL), NIVEL], [50, 239], [112, 226], [128, 184], [116, 140], [124, 108]]],
    [3.6, [[-140, -76], [-168, -150], [-122, -226], [-48, -237], [cauceX(VADO), VADO], [48, -237], [122, -226], [168, -150], [140, -76]]],
    [3.6, [[-34, 115], [-29, 70], [-30, 12], [-28, -56], [-34, -111]]],
  ].map(([ancho, P]) => { const c = curva(P, N); c.ancho = ancho; return c; });
  /** Distancia al borde del camino más cercano (negativa encima). */
  const aCamino = (x, z) => { let m = 1e9; for (const c of caminos) m = Math.min(m, aLinea(c, x, z) - c.ancho / 2); return m; };

  const C = (x, z, giro, tipo, ancho, largo, alto) => ({ x, z, giro, tipo, ancho, largo, alto });
  const casas = [
    // la granja del oeste, detrás de su pueblo
    C(-183, 160, 1.1, 'galpon', 11, 19, 6.6), C(-148, 173, 0.16, 'casa', 9, 11, 6), C(-164, 178, -0.1, 'cobertizo', 6, 9, 3.4),
    C(-206, 134, 0, 'silo', 7, 7, 13), C(-211, 142, 0, 'silo', 7, 7, 14.2), C(-216, 150, 0, 'silo', 7, 7, 13), C(-136, 171, 0, 'tanque', 5, 5, 9.5),
    // el puesto del este, con el vivero
    C(183, 160, -1.1, 'vivero', 13, 24, 5.6), C(148, 173, -0.2, 'casa', 8, 10, 5.8), C(210, 142, 0.35, 'galpon', 10, 14, 6), C(136, 171, 0, 'molino', 3, 3, 11),
    // caseríos del norte
    C(-134, -101, 0.35, 'casa', 9, 10, 5.8), C(-118, -90, 1.5, 'casa', 7, 9, 5.4), C(-150, -96, 0, 'molino', 3, 3, 11),
    C(134, -101, -0.3, 'casa', 9, 10, 5.8), C(150, -94, 1.62, 'galpon', 9, 13, 5.6), C(118, -92, 0, 'tanque', 5, 5, 9.5),
    // la estación, en la punta de la vía
    C(33, 176, 0.06, 'estacion', 8, 15, 7), C(-31, 176, 0.04, 'cobertizo', 6, 10, 3.6),
  ];
  for (const [z, tipo] of [[180, 'locomotora'], [194, 'vagon'], [207.5, 'tolva'], [270, 'cisterna'], [283.5, 'vagon'], [304, 'tolva']]) {
    const e = tipo === 'locomotora' ? 14 : 12.4; casas.push(C(viaX(z), z, Cuentas.atan(viaD(z)), tipo, 3.1, e, 3.9));
  }
  const vias = []; for (let z = FIN_VIA; z <= BORDE; z += 5) vias.push({ x: viaX(z), z });
  const arroyo = []; for (let z = -BORDE; z <= FIN_ARROYO; z += 5) arroyo.push({ x: cauceX(z), z });

  // rastrojos: lo que ya se segó. No se junta nada ahí; están para que el campo se vea trabajado
  const trigo = [];
  for (const [x, z, ancho, largo, giro] of [[-82, 48, 50, 34, 0.1], [82, 48, 50, 34, -0.1], [-78, -58, 46, 38, -0.08], [78, -58, 46, 38, 0.08], [-212, -122, 40, 44, 0.1], [212, -122, 40, 44, -0.1], [-66, 276, 44, 36, 0.04], [62, -276, 46, 36, 0.06]])
    trigo.push({ x, z, ancho, largo, giro: giro + entre(-0.05, 0.05) });

  /* -------------------------------------------------------- lo que se junta */

  const campos = [], junta = (x, z, [, , k, q, lug, r, clase], sitio) => campos.push({ x, z, k, q, lug, r, clase, sitio });
  for (const s of [-1, 1]) for (const f of EN_CASA) junta(s * (BASE.x + f[0]), f[1], f, `casa${s > 0 ? 1 : 0}`);
  { const d = Cuentas.hypot(BASE.x - LADO.x, LADO.z), ux = (BASE.x - LADO.x) / d, uz = -LADO.z / d; for (const s of [-1, 1]) for (const f of AL_LADO) junta(s * (LADO.x + ux * f[0] + uz * f[1]), LADO.z + uz * f[0] - ux * f[1], f, `lado${s > 0 ? 1 : 0}`); }
  for (const [p, hacia, k, q, r, clase, sitio] of [[NORTE, 26, 'l', CAMPOS.vetas, RADIO.veta, 'veta', 'norte'], [SUR, -26, 'l', CAMPOS.vetas, RADIO.veta, 'veta', 'sur'], [RUINAS, -26, 'h', CAMPOS.ruinas, RADIO.ruinas, 'ruinas', 'ruinas']])
    for (const s of [-1, 1]) junta(s * 14, p.z + hacia, [0, 0, k, q / 2, JUNTA.medio, r, clase], sitio);
  const pueblos = [{ x: -LADO.x, z: LADO.z, da: 'c', n: 'La granja' }, { x: LADO.x, z: LADO.z, da: 'c', n: 'El puesto' }, { x: NORTE.x, z: NORTE.z, da: 'l', n: 'El salar' }, { x: SUR.x, z: SUR.z, da: 'l', n: 'La estación' }, { x: RUINAS.x, z: RUINAS.z, da: 'h', n: 'Las ruinas' }];

  /* ------------------------------------------------------------- monte, piedras y rollos */

  const enBase = (x, z) => Cuentas.hypot(Math.abs(x) - BASE.x, z / 1.15);
  const aCasa = (x, z) => { let m = 1e9; for (const c of casas) m = Math.min(m, aRecto(c, x, z)); return m; };
  const aTrigo = (x, z) => { let m = 1e9; for (const c of trigo) m = Math.min(m, aRecto(c, x, z)); return m; };
  const aCauce = (x, z) => (z < FIN_ARROYO + 4 ? Math.abs(x - cauceX(z)) : 1e9), aVia = (x, z) => (z > FIN_VIA - 5 ? Math.abs(x - viaX(z)) : 1e9);
  const enPaso = (x, z) => Math.abs(z - (z < 0 ? VADO : NIVEL)) < 27 && Math.abs(x) < 62;
  const limpio = (x, z, m = 0) => aCamino(x, z) > 3.4 + m && aCasa(x, z) > 3 + m && aTrigo(x, z) > 2 + m && enBase(x, z) > 72 + m && aPueblo(x, z) > LLANO + m && aCauce(x, z) > 11 + m && aVia(x, z) > 9 + m && !enPaso(x, z);

  const arboles = [], montes = [];
  const planta = (x, z, tipo, monte) => arboles.push({ x, z, tipo, esc: entre(0.82, 1.24), giro: rnd() * 6.283, tono: clamp01(0.5 + N.fbm(x * 0.021 + 31, z * 0.021, 2) * 1.1 + (rnd() - 0.5) * 0.75), monte });
  const cubos = new Map(), cubo = (x, z) => Math.floor(x / 6) * 4096 + Math.floor(z / 6);
  const solo = (x, z, d) => { const I = Math.floor(x / 6), J = Math.floor(z / 6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of cubos.get((I + a) * 4096 + J + b) ?? []) if (Cuentas.hypot(t.x - x, t.z - z) < d) return false; return true; };
  const anota = () => { const t = arboles.at(-1), k = cubo(t.x, t.z); if (!cubos.has(k)) cubos.set(k, []); cubos.get(k).push(t); };
  const especie = () => { const q = rnd(); return q < 0.9 ? 'lenga' : q < 0.95 ? 'alamo' : 'seca'; };
  /** Qué tan adentro del monte está un punto: menos de 1 es adentro. */
  const dentro = (m, x, z) => { const [u, v] = enRecto(m, x, z); return Cuentas.hypot(u / m.a, v / m.b) + N.fbm(x * 0.055 + 13, z * 0.055, 2) * 0.75; };

  for (const [x, z, a, b, g] of [
    [96, -90, 15, 9, 0.4], [184, -100, 25, 15, 0.5], [58, -172, 17, 13, 0.2], [172, -208, 27, 17, -0.5], [256, -190, 24, 28, 0.2], [96, -272, 28, 16, 0.1], [210, -266, 24, 17, 0.7],
    [66, 84, 11, 12, 0.2], [202, 196, 24, 15, -0.5], [64, 186, 16, 15, 0.3], [94, 170, 12, 11, 1.1], [262, 172, 25, 26, 0.3], [116, 266, 28, 17, -0.2], [210, 256, 25, 16, -0.6], [292, 92, 13, 19, 0], [292, -92, 13, 19, 0], [52, -46, 7, 8, 0.3], [50, 46, 7, 7, -0.4],
  ]) { const dx = entre(-4, 4), dz = entre(-4, 4), ka = entre(0.92, 1.1), kb = entre(0.92, 1.1); for (const s of [-1, 1]) montes.push({ x: s * (x + dx), z: z + dz, a: a * ka, b: b * kb, giro: s * g }); }
  for (const m of montes) {
    const r = Math.max(m.a, m.b) * 1.5, intentos = Math.round(m.a * m.b * 1.3);
    for (let k = 0; k < intentos; k++) {
      const x = m.x + entre(-r, r), z = m.z + entre(-r, r);
      if (dentro(m, x, z) < 0.93 && Math.abs(x) < MEDIO - 1 && Math.abs(z) < MEDIO - 1 && limpio(x, z) && solo(x, z, 4.3)) { planta(x, z, especie(), true); anota(); }
    }
  }
  // alamedas al costado de los caminos de la granja y del puesto
  for (const [c, x0, x1] of [[1, -200, -108], [1, 108, 200], [2, -196, -108], [2, 108, 196]]) for (const lado of [-1, 1]) {
    let acum = 0; const P = caminos[c];
    for (let k = 1; k < P.length; k++) {
      const dx = P[k].x - P[k - 1].x, dz = P[k].z - P[k - 1].z, L = Cuentas.hypot(dx, dz); acum += L;
      if (acum < 7.5 || P[k].x < x0 || P[k].x > x1) continue; acum = 0;
      const x = P[k].x - (dz / L) * lado * 6.6, z = P[k].z + (dx / L) * lado * 6.6;
      if (rnd() > 0.16 && aCasa(x, z) > 2.5 && aTrigo(x, z) > 0.5 && aCamino(x, z) > 2.4 && enBase(x, z) > 72 && aPueblo(x, z) > LLANO && solo(x, z, 4)) { planta(x, z, 'alamo', false); anota(); }
    }
  }
  // sueltos: donde el ruido junta humedad; en el campo del medio, casi ninguno
  for (let k = 0, n = 0; k < 6000 && n < 170; k++) {
    const x = entre(-MEDIO + 3, MEDIO - 3), z = entre(-MEDIO + 3, MEDIO - 3), medio = Math.abs(z) < 62 && Math.abs(x) < 170;
    if (N.fbm(x * 0.012 + 9, z * 0.012, 3) < (medio ? 0.3 : 0.02) || !limpio(x, z, 1.5) || !solo(x, z, 6) || montes.some((m) => dentro(m, x, z) < 1.12)) continue;
    planta(x, z, rnd() < 0.8 ? 'lenga' : 'seca', false); anota(); n++;
  }
  // afuera de lo que se juega, para que el borde no quede pelado
  for (let k = 0, n = 0; k < 9000 && n < 420; k++) {
    const x = entre(-BORDE, BORDE), z = entre(-BORDE, BORDE), b = Math.max(Math.abs(x), Math.abs(z));
    if (b < MEDIO + 2 || N.fbm(x * 0.017 + 9, z * 0.017, 3) < 0.03 || aCamino(x, z) < 4 || aCauce(x, z) < 10 || aVia(x, z) < 9 || !solo(x, z, 4.6)) continue;
    planta(x, z, especie(), false); arboles.at(-1).fuera = true; anota(); n++;
  }

  const rocas = [], piedra = (x, z, esc) => rocas.push({ x, z, tipo: (rnd() * 4) | 0, esc, giro: rnd() * 6.283 });
  const lejosDeRoca = (x, z, d) => rocas.every((r) => Cuentas.hypot(r.x - x, r.z - z) > d + r.esc);
  const suelta = (x, z) => enBase(x, z) > 72 && aPueblo(x, z) > LLANO;       // donde se construye no hay piedras, ni chicas
  // peñascos en espejo: lo único que tapa en el campo del medio. Las dos mitades salen de la misma cuenta
  for (const [x, z, n] of [[58, 15, 3], [112, 30, 3], [116, -30, 4], [62, -20, 2], [20, -61, 3], [24, 66, 3], [66, -78, 3], [40, -196, 5], [62, 142, 3], [44, 278, 4], [160, -38, 3], [160, 46, 3], [104, -166, 4], [98, 196, 4], [236, -238, 5], [236, 236, 5], [150, -262, 3], [300, -58, 2]]) {
    const cx = x + entre(-3, 3), cz = z + entre(-3, 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = i ? entre(2, 5.5) : 0, px = cx + Cuentas.cos(a) * d, pz = cz + Cuentas.sin(a) * d, esc = i ? entre(0.7, 1.7) : entre(1.7, 2.7); if ([-px, px].every((q) => aCamino(q, pz) > 3.5 && aCasa(q, pz) > 4 && aVia(q, pz) > 9 && suelta(q, pz))) { piedra(-px, pz, esc); piedra(px, pz, esc); } }
  }
  // cantos grandes en el lecho y al pie de las barrancas
  for (let k = 0, n = 0; k < 900 && n < 150; k++) {
    const z = entre(-BORDE + 5, FIN_ARROYO - 6), lado = rnd() < 0.5 ? -1 : 1, x = cauceX(z) + lado * (3 + Cuentas.pow(rnd(), 0.6) * 6.5), e = 0.3 + Cuentas.pow(rnd(), 3) * 0.75;
    if (aCamino(x, z) < 1 || !suelta(x, z) || !lejosDeRoca(x, z, e * 0.9)) continue; piedra(x, z, e); n++;
  }
  // sueltas y chicas: no frenan a nadie
  for (let k = 0, n = 0; k < 4000 && n < 260; k++) {
    const x = entre(-BORDE + 5, BORDE - 5), z = entre(-BORDE + 5, BORDE - 5), cauce = aCauce(x, z) < 9;
    if (!cauce && (aCamino(x, z) < 1.5 || aCasa(x, z) < 1.5 || aTrigo(x, z) < 1 || aVia(x, z) < 8)) continue;
    if (!suelta(x, z) || !lejosDeRoca(x, z, 1.5)) continue; piedra(x, z, cauce ? entre(0.3, 0.75) : entre(0.25, 0.7)); n++;
  }

  // rollos de paja en el rastrojo de al lado de cada trigal
  const rollos = [];
  for (const t of trigo) for (let i = 0; i < 4; i++) {
    const s = Math.sign(t.x) || 1, u = s * (t.ancho / 2 + 5 + i * 1.5), v = (i - 1.5) * 9.5, c = Cuentas.cos(t.giro), q = Cuentas.sin(t.giro), x = t.x + u * c + v * q, z = t.z - u * q + v * c;
    if (aCamino(x, z) > 2.5 && aCasa(x, z) > 4 && solo(x, z, 3.4) && lejosDeRoca(x, z, 2) && enBase(x, z) > 80 && aPueblo(x, z) > LLANO && Math.max(Math.abs(x), Math.abs(z)) < MEDIO - 6) rollos.push({ x, z, giro: rnd() * 6.283 });
  }

  /* ------------------------------------------------------------------- paso */

  const n = (MEDIO * 2) / CELDA, paso = new Uint8Array(n * n), centro = (i) => -MEDIO + (i + 0.5) * CELDA, celdaDe = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + MEDIO) / CELDA)));
  const cierra = (x0, x1, z0, z1, fn, v) => { for (let j = celdaDe(z0); j <= celdaDe(z1); j++) for (let i = celdaDe(x0); i <= celdaDe(x1); i++) if (paso[j * n + i] < v && fn(centro(i), centro(j))) paso[j * n + i] = v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = centro(i), z = centro(j); let t = pendiente(x, z);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t = Math.max(t, pendiente(x + a, z + b, 0.9));
    paso[j * n + i] = t > TAN_PIE ? 2 : t > TAN_AUTO ? 1 : 0;
  }
  // el lomo de la vía es de a pie, salvo en los pasos a nivel
  for (let j = 0; j < n; j++) { const z = centro(j); if (z < 186) continue; for (let i = celdaDe(viaX(z) - 9); i <= celdaDe(viaX(z) + 9); i++) if (Math.abs(z - NIVEL) >= 19 && Math.abs(centro(i) - viaX(z)) < 4.6) paso[j * n + i] = Math.max(1, paso[j * n + i]); }
  for (const m of montes) { const r = Math.max(m.a, m.b) * 1.5; cierra(m.x - r, m.x + r, m.z - r, m.z + r, (x, z) => dentro(m, x, z) < 0.98 && aCamino(x, z) > 2.2 && !enPaso(x, z) && !solo(x, z, 4.6), 1); }
  for (const r of rocas) if (r.esc >= 1.1) { const d = r.esc * 1.05 + 0.7; cierra(r.x - d, r.x + d, r.z - d, r.z + d, (x, z) => Cuentas.hypot(x - r.x, z - r.z) < d, 2); }
  for (const r of rollos) cierra(r.x - 1, r.x + 1, r.z - 1, r.z + 1, (x, z) => Cuentas.hypot(x - r.x, z - r.z) < 1.9, 2);
  for (const c of campos) if (c.clase !== 'trigal') cierra(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r, (x, z) => Cuentas.hypot(x - c.x, z - c.z) < c.r, 1);   // entre los fierros, los cristales y las paredes caídas se pasa sólo a pie; el trigo se pisa
  for (const c of casas) { const d = Cuentas.hypot(c.ancho, c.largo) / 2 + 2; cierra(c.x - d, c.x + d, c.z - d, c.z + d, (x, z) => aRecto(c, x, z) < 1.3, 2); }

  // nada aislado: lo que no se alcanza desde la base 0 se cierra
  const alcanza = (max) => {
    const v = new Uint8Array(n * n), cola = new Int32Array(n * n); let c = 0, f = 1; cola[0] = celdaDe(0) * n + celdaDe(-BASE.x); v[cola[0]] = 1;
    while (c < f) { const k = cola[c++], i = k % n; for (const q of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (q >= 0 && q < n * n && !v[q] && paso[q] <= max) { v[q] = 1; cola[f++] = q; } }
    return v;
  };
  const enAuto = alcanza(0); for (let k = 0; k < n * n; k++) if (paso[k] === 0 && !enAuto[k]) paso[k] = 1;
  const aPie = alcanza(1); for (let k = 0; k < n * n; k++) if (paso[k] === 1 && !aPie[k]) paso[k] = 2;

  return {
    nombre: 'Estepa', medio: MEDIO, borde: BORDE, semilla, alto, pendiente,
    bases: [{ x: -BASE.x, z: 0 }, { x: BASE.x, z: 0 }],
    celda: CELDA, n, paso, arboles, rocas, casas, caminos, trigo, campos, pueblos,
    lomas: [[-104, -166], [-98, 178], [104, -166], [98, 178]].map(([x, z]) => ({ x, z, r: 13 })),   // las cuatro de `llano`; `r`: a cuántos metros de la punta algo todavía está arriba, que justo en la punta no entra un edificio, y con menos de 13 había mapas en los que no entraba en ningún lado
    rollos, montes, vias, arroyo,
    pasos: [{ x: 0, z: 4, nombre: 'Las ruinas' }, { x: 0, z: -126, nombre: 'El salar' }, { x: cauceX(VADO), z: VADO, nombre: 'Vado del norte' }, { x: 0, z: 132, nombre: 'La estación' }, { x: viaX(NIVEL), z: NIVEL, nombre: 'Paso del sur' }],
    /** ¿Es de los llanos donde se construye? Ahí no va nada que un edificio tenga que pisar. */
    llano: (x, z) => enBase(x, z) < 72 || aPueblo(x, z) < LLANO,
    /** Las alturas crudas, para armar la malla sin volver a interpolar. */
    grillas: { fino: { paso: FINO, n: nf, medio: MEDIO, h: HF }, grueso: { paso: GRUESO, n: ng, medio: BORDE, h: HG } },
  };
}
