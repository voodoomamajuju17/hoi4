import { makeNoise, clamp01, lerp, smooth } from '../../../../shooter/src/battle/noise.js';
import { CAMPOS, JUNTA } from '../tablas.js';
import { aRecto, enRecto, aLinea, curva, gauss, EN_CASA, AL_LADO, RADIO } from '../mapa.js';
import * as Cuentas from '../cuentas.js';

/**
 * El Estrecho: el agua es media partida. Puro, sin three ni DOM, y repite igual con la misma semilla.
 *
 * El mar entra por todo el norte (z negativa): una caleta frente a cada base, una punta con barrancas que sale entre la caleta y el medio, y al medio una bahía
 * que baja hasta Las ruinas. En el mar, la isla del faro, con su pueblo; un banco largo que cierra cada caleta y cuatro peñones. El sur es tierra entera: por ahí
 * se camina de Centro a Centro, y cuatro de los cinco pueblos se toman a pie. Al del faro se cruza con un Astillero, o se va con Naves.
 *
 * Está hecho de una sola mitad y su reflejo (x, -x): orilla, alturas, montes, piedras y paso son iguales celda por celda. Cambian los edificios, el tono y el tamaño de cada árbol.
 *
 * Lo del agua va en `mapa.agua` (abajo, en lo que devuelve). La tierra no la pisa: esas celdas tienen `paso` 2. Los caminos de los barcos los arma agua/red.js.
 */
const MEDIO = 315, BORDE = 435, CELDA = 3, FINO = 1.5, GRUESO = 6, E = 1.5;   // las medidas de la Estepa: lo que se juega, lo que se dibuja y las grillas
const TAN_AUTO = Cuentas.tan((27 * Math.PI) / 180), TAN_PIE = Cuentas.tan((50 * Math.PI) / 180);
export const MAR = 4.4;                                                       // altura del agua: las bases quedan 3,2 m más arriba
/** Metros de orilla a los que ya pasa un barco: 4,2 los chicos y 7 los grandes. A ojo: el casco más ancho del plan mide 9. */
export const CALADO = [4.2, 7];

/** La orilla del continente, de la mitad derecha: [x, z]. Al norte de la línea hay agua. */
const COSTA = [[0, -37], [34, -40], [62, -64], [88, -106], [116, -127], [144, -115], [168, -88], [196, -77], [240, -76], [288, -78], [315, -84], [372, -97], [450, -88]];
/** Islas: centro, medio largo, medio ancho y giro. `alta`: peñón de barrancas, no lo pisa nadie. */
const FARO = { x: 0, z: -190, a: 38, b: 29, giro: 0 }, BANCO = { x: 232, z: -128, a: 54, b: 11, giro: 0.02 };
const ISLAS = [FARO, BANCO, { x: 96, z: -214, a: 19, b: 12, giro: 0.5, alta: 1 }, { x: 160, z: -238, a: 21, b: 13, giro: -0.4, alta: 1 }, { x: 350, z: -210, a: 40, b: 19, giro: 0.9, alta: 1 }, { x: 196, z: -372, a: 52, b: 24, giro: 0.25, alta: 1 }];

const BASE = { x: 240, y: 7.6 }, LADO = { x: 147, z: 117, y: 7.2 }, NORTE = { x: 0, z: -189, y: 7 }, SUR = { x: 0, z: 129, y: 6.9 }, RUINAS = { x: 0, z: 0, y: 6.8 };
const PUEBLOS = [LADO, NORTE, SUR, RUINAS], LLANO = 47, FIN_VIA = 166, NIVEL = 240, MONTONES = 26;
const LOMAS = [[112, -88, 5.5, 31], [98, 178, 7, 30]];                         // x, z, cuánto suben y qué tan anchas
const MUELLE = { z0: -34, z1: -63, ancho: 4 };                                // el muelle viejo, en el eje: de donde salía el bote del faro
/**
 * Lo que se junta en el mar, de cada lado. Todavía no hay con qué: queda acá, y no en `mapa.campos`, hasta que haya Pesquero (etapa 2 de plan/AGUA.md, y de ahí salen las cantidades).
 * El cardumen y el pecio están pegados a la costa y con el banco cerca, para que una Escolta no tenga desde dónde tirarles sin quedar a tiro de tierra.
 */
const DE_MAR = [[206, -96, 'c', 700, 8, 'cardumen'], [262, -96, 'h', 700, 8, 'pecio'], [92, -164, 'h', 3500, 8, 'naufragio'], [52, -236, 'l', 3000, 7, 'salmuera']];

const franco = (z, c) => 1 - smooth(15, 29, Math.abs(z - c));
const aPueblo = (x, z) => { let m = 1e9; for (const p of PUEBLOS) m = Math.min(m, Cuentas.hypot(Math.abs(x) - p.x, z - p.z)); return m; };
const enBase = (x, z) => Cuentas.hypot(Math.abs(x) - BASE.x, z / 1.15);
/** Metros hasta la orilla de una isla, para afuera (negativo adentro). Buena aproximación cerca del borde, que es donde importa. */
function aIsla(I, x, z) { const c = Cuentas.cos(I.giro), s = Cuentas.sin(I.giro), dx = x - I.x, dz = z - I.z, u = dx * c - dz * s, v = dx * s + dz * c, k = Cuentas.hypot(u / I.a, v / I.b); return k < 1e-6 ? -I.b : (k * (k - 1)) / Cuentas.hypot(u / (I.a * I.a), v / (I.b * I.b)); }

export function estrecho(semilla = 1) {
  const N = makeNoise(7310 + Math.imul(semilla, 1)), R = makeNoise(70001 + semilla * 7919), rnd = R.rnd, entre = (a, b) => a + (b - a) * rnd();
  /** Ruido que da lo mismo de los dos lados, sin arruga en el medio. */
  const par = (x, z, oct) => (N.fbm(x, z, oct) + N.fbm(-x, z, oct)) * 0.64;

  /* ---------------------------------------------------------------- la orilla */

  const quieta = makeNoise(1), costa = curva([...COSTA.slice(1).reverse().map(([x, z]) => [-x, z]), ...COSTA], quieta, 0).filter((p) => p.x > -70);
  const zCosta = (x) => { let k = 1; while (k < costa.length - 1 && costa[k].x < x) k++; const a = costa[k - 1], b = costa[k]; return a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x || 1); };
  /** Metros hasta la orilla: más que cero en el agua, menos que cero en tierra. */
  const mide = (X, z) => {
    const x = Math.abs(X), d = z > zCosta(x) + 90 ? 90 : aLinea(costa, x, z); let s = z < zCosta(x) ? d : -d;
    for (const I of ISLAS) s = Math.min(s, aIsla(I, x, z));
    // la orilla no es una regla: entra y sale, menos en la caleta y en la bahía, que tienen las medidas justas
    if (s > -40 && s < 40) { const calma = Math.min(smooth(20, 60, Cuentas.hypot(Math.max(0, 178 - x), Math.max(0, -z - 118))), smooth(30, 80, Cuentas.hypot(x, z + 40))); s += (par(x * 0.036 + 4, z * 0.036, 3) * 13 * lerp(0.16, 1, calma) + par(x * 0.12, z * 0.12 + 9, 2) * lerp(1.3, 2.6, calma)) * (1 - smooth(18, 40, Math.abs(s))); }
    return s;
  };

  /* ---------------------------------------------------------------- relieve */

  const llano = (x, z) => {
    const u = x / E, v = z / E; let h = 7.2 + par(u * 0.0068, v * 0.0068, 3) * 13 + par(u * 0.03, v * 0.03, 3) * 1.5;
    h = lerp(6.9 + par(u * 0.03, v * 0.03, 2) * 0.5, h, smooth(24, 96, Math.abs(x)));
    for (const [cx, cz, alza, r] of LOMAS) h += alza * gauss(Math.abs(x), z, cx, cz, r);
    { const a = h - MAR - 2.4; h = MAR + 2.4 + 0.5 * (a + Math.sqrt(a * a + 1)); }   // tierra adentro nunca baja a la altura de la playa
    const b = Math.max(Math.abs(x), Math.abs(z)); h += (4 + par(u * 0.012, v * 0.012, 2) * 9) * smooth(MEDIO + 8, BORDE, b);
    for (const p of PUEBLOS) { const q = Cuentas.hypot(Math.abs(x) - p.x, z - p.z); if (q < 78) h = lerp(p.y + (h - p.y) * 0.05, h, smooth(LLANO + 1, 78, q)); }
    const q = Cuentas.hypot(Math.max(0, Math.abs(Math.abs(x) - BASE.x) - 14), Math.max(0, Math.abs(z) - 22)); return lerp(BASE.y, h, smooth(50, 98, q));
  };
  /** 1 donde la costa cae a pique: la punta, los peñones y el lado de afuera de la isla del faro. */
  const pique = (x, z) => { const u = Math.abs(x); let p = smooth(-100, -112, z) * (1 - smooth(20, 46, Math.abs(u - 116))) * (z > -150 ? 1 : 0); for (const I of ISLAS) if (I.alta && aIsla(I, u, z) < 14) p = 1; if (u < 60 && z < -150 && z > -240) p = Math.max(p, smooth(-201, -207, z)); return p; };
  const suelo = (x, z, s) => {
    if (s >= 0) return MAR - 0.9 * smooth(0, 5, s) - 7 * smooth(3, 30, s) - (1 + par(x * 0.05, z * 0.05, 2)) * 0.7 * smooth(2, 12, s);
    const d = -s, h = llano(x, z), p = pique(x, z); let y = lerp(MAR + 0.03 + 0.1 * d, h, smooth(5, 25, d));
    if (p > 0) { let alto = h; for (const I of ISLAS) if (I.alta) alto += 6 * smooth(1, I.b, -aIsla(I, Math.abs(x), z)); const e = d + par(x * 0.2, z * 0.2, 2) * 2.2; y = lerp(y, lerp(MAR - 0.2, alto + 1.1, smooth(-0.6, 3.4, e)), p); }
    return y;
  };
  const conVia = (x, z, h) => {
    if (z < FIN_VIA - 6 || Math.abs(x) > 80) return h;                       // terraplén: lomo parejo con la vía arriba, derecho por el medio
    const d = Math.abs(x), v = Math.max(franco(z, NIVEL), smooth(MEDIO - 14, MEDIO + 8, z) * 0.35), cima = llano(0, z) + 2.7 * smooth(FIN_VIA, 190, z), k = clamp01((d - 3.3) / lerp(4.2, 24, v));
    return lerp(cima, h, 0.35 * k + 0.65 * k * k * (3 - 2 * k));
  };

  // dos grillas, como en la Estepa, y al lado las mismas dos con los metros a la orilla. Se hace la mitad y se copia dada vuelta
  const nf = (MEDIO * 2) / FINO + 1, ng = (BORDE * 2) / GRUESO + 1, HF = new Float32Array(nf * nf), HG = new Float32Array(ng * ng), SF = new Float32Array(nf * nf), SG = new Float32Array(ng * ng);
  const leer = (H, n, paso, medio, x, z) => {
    const fx = Math.min(Math.max((x + medio) / paso, 0), n - 1.0001), fz = Math.min(Math.max((z + medio) / paso, 0), n - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * n + i;
    return u + v <= 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + n] - H[k]) * v : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - u) + (H[k + 1] - H[k + n + 1]) * (1 - v);
  };
  for (let j = 0; j < ng; j++) for (let i = ng / 2; i < ng; i++) {
    const x = i * GRUESO - BORDE, z = j * GRUESO - BORDE, k = j * ng + i, m = j * ng + ng - 1 - i, s = mide(x, z); SG[k] = SG[m] = s;
    if (Math.max(Math.abs(x), Math.abs(z)) >= MEDIO) HG[k] = HG[m] = conVia(x, z, suelo(x, z, s));
  }
  for (let j = 0; j < nf; j++) for (let i = (nf - 1) / 2; i < nf; i++) {
    const x = i * FINO - MEDIO, z = j * FINO - MEDIO, k = j * nf + i, m = j * nf + nf - 1 - i, borde = i === nf - 1 || j === 0 || j === nf - 1;
    if (borde) { HF[k] = HF[m] = leer(HG, ng, GRUESO, BORDE, x, z); SF[k] = SF[m] = leer(SG, ng, GRUESO, BORDE, x, z); } else { const s = mide(x, z); SF[k] = SF[m] = s; HF[k] = HF[m] = conVia(x, z, suelo(x, z, s)); }
  }
  const lee = (F, G, x, z) => (x >= -MEDIO && x <= MEDIO && z >= -MEDIO && z <= MEDIO ? leer(F, nf, FINO, MEDIO, x, z) : leer(G, ng, GRUESO, BORDE, x, z));
  /** El suelo de verdad, también debajo del agua. */
  const fondo = (x, z) => lee(HF, HG, x, z), orilla = (x, z) => lee(SF, SG, x, z);
  /** Donde se apoya algo: el suelo, o el agua si la hay. Así cámara, marcas, tiros y humo andan sin enterarse. */
  const alto = (x, z) => Math.max(MAR, fondo(x, z));
  const pendiente = (x, z, e = 1.5) => Cuentas.hypot(alto(x + e, z) - alto(x - e, z), alto(x, z + e) - alto(x, z - e)) / (2 * e);

  /* ---------------------------------------------------- caminos y lo que se construyó */

  /** Un camino que cruza de lado a lado: la mitad derecha, desde el medio, y su reflejo. `P`: de x 0 para afuera. */
  const cruza = (P) => { const L = curva([...P.slice(1).reverse().map(([x, z]) => [-x, z]), ...P], quieta, 0).filter((p) => p.x > 1).map((p) => { const w = smooth(0, 24, p.x) * 3.2; return { x: p.x + N.n2(p.x * 0.03, p.z * 0.03 + 7) * w, z: p.z + N.n2(p.x * 0.03 + 9, p.z * 0.03) * w }; }); return [...L.map((p) => ({ x: -p.x, z: p.z })).reverse(), { x: 0, z: P[0][1] }, ...L]; };
  const ramal = (P) => { const L = curva(P, N); return [L, L.map((p) => ({ x: -p.x, z: p.z }))]; };
  const caminos = [
    [6.4, [cruza([[0, 14], [34, 12], [88, -2], [160, 4], [204, -10], [240, 0], [300, 4], [360, 14], [BORDE, 22]])]],
    [4.8, [cruza([[0, 115], [34, 115], [84, 114], [124, 108], [147, 103], [168, 91], [206, 50], [240, 0]])]],
    [4.8, ramal([[240, 0], [204, -40], [172, -58], [148, -84], [116, -98], [92, -76], [70, -44], [46, -14], [34, 12]])],     // la costanera: de la base al mirador de la punta y a la bahía
    [3.6, [cruza([[0, NIVEL], [50, 239], [112, 226], [128, 184], [116, 140], [124, 108]])]],
    [3.6, ramal([[34, 12], [27, -10], [14, -25], [0, -34]])],                 // al muelle
    [3.6, ramal([[34, 115], [29, 70], [32, 40], [34, 12]])],
  ].flatMap(([ancho, L]) => L.map((c) => { c.ancho = ancho; return c; }));
  const aCamino = (x, z) => { let m = 1e9; for (const c of caminos) m = Math.min(m, aLinea(c, x, z) - c.ancho / 2); return m; };

  // en pares de la misma planta: cambia qué es, no cuánto tapa
  const casas = [], C = (x, z, giro, tipo, ancho, largo, alto) => casas.push({ x, z, giro, tipo, ancho, largo, alto }), dos = (x, z, giro, [a, b], ancho, largo, alto, alto2 = alto) => { C(-x, z, -giro, a, ancho, largo, alto); C(x, z, giro, b, ancho, largo, alto2); };
  dos(183, 160, -1.1, ['galpon', 'vivero'], 12, 20, 6.6, 5.6); dos(148, 173, -0.16, ['casa', 'casa'], 9, 11, 6); dos(164, 178, 0.1, ['cobertizo', 'casa'], 7, 9, 3.4, 5.4); dos(210, 142, 0.35, ['cobertizo', 'galpon'], 10, 14, 4, 6); dos(136, 171, 0, ['tanque', 'molino'], 4, 4, 9.5, 11);
  dos(222, 128, 0, ['silo', 'silo'], 7, 7, 13); dos(33, 176, 0.06, ['estacion', 'galpon'], 8, 15, 7, 5.8);
  // los de la costanera: casas de pescadores mirando a la caleta
  dos(152, -66, 0.5, ['casa', 'casa'], 9, 10, 5.8); dos(133, -74, -0.7, ['cobertizo', 'casa'], 7, 9, 3.6, 5.4); dos(84, -54, 0.55, ['casa', 'galpon'], 8, 11, 5.6);
  for (const [z, tipo] of [[180, 'locomotora'], [194, 'vagon'], [207.5, 'tolva'], [270, 'cisterna'], [283.5, 'vagon'], [304, 'tolva']]) C(0, z, 0, tipo, 3.1, tipo === 'locomotora' ? 14 : 12.4, 3.9);
  // y lo que está en el agua o en la orilla. Lo dibuja vista/campo/costa.js
  C(0, -209.5, 0, 'faro', 6, 6, 19); C(0, (MUELLE.z0 + MUELLE.z1) / 2, 0, 'muelle', MUELLE.ancho, MUELLE.z0 - MUELLE.z1, 1.7);
  for (const [x, z, , , , que] of DE_MAR) if (que === 'naufragio') dos(x, z, 0.62, ['naufragio', 'naufragio'], 8, 30, 9); else if (que === 'pecio') dos(x, z, -0.9, ['pecio', 'pecio'], 5, 13, 3);
  for (const [x, z, giro] of [[176, -73, 0.4], [294, -70, -0.8], [40, -35, 1.2]]) dos(x, z, giro, ['bote', 'bote'], 2, 5.4, 1.2);
  for (const [x, z] of [[166, -122], [44, -96], [20, -146]]) dos(x, z, 0, ['boya', 'boya'], 1.4, 1.4, 2.6);
  const vias = []; for (let z = FIN_VIA; z <= BORDE; z += 5) vias.push({ x: 0, z });
  const trigo = []; for (const [x, z, ancho, largo, giro] of [[82, 48, 50, 34, -0.1], [66, 276, 44, 36, -0.04], [116, -34, 34, 26, 0.12]]) { const g = giro + entre(-0.05, 0.05); trigo.push({ x: -x, z, ancho, largo, giro: -g }, { x, z, ancho, largo, giro: g }); }

  /* -------------------------------------------------------- lo que se junta */

  const campos = [], junta = (x, z, [, , k, q, lug, r, clase], sitio) => campos.push({ x, z, k, q, lug, r, clase, sitio });
  for (const s of [-1, 1]) for (const f of EN_CASA) junta(s * (BASE.x + f[0]), f[1], f, `casa${s > 0 ? 1 : 0}`);
  { const d = Cuentas.hypot(BASE.x - LADO.x, LADO.z), ux = (BASE.x - LADO.x) / d, uz = -LADO.z / d; for (const s of [-1, 1]) for (const f of AL_LADO) junta(s * (LADO.x + ux * f[0] + uz * f[1]), LADO.z + uz * f[0] - ux * f[1], f, `lado${s > 0 ? 1 : 0}`); }
  for (const [p, hacia, k, q, r, clase, sitio] of [[SUR, -26, 'l', CAMPOS.vetas, RADIO.veta, 'veta', 'sur'], [RUINAS, MONTONES, 'h', CAMPOS.ruinas, RADIO.ruinas, 'ruinas', 'ruinas']]) for (const s of [-1, 1]) junta(s * 14, p.z + hacia, [0, 0, k, q / 2, JUNTA.medio, r, clase], sitio);
  const pueblos = [{ x: -LADO.x, z: LADO.z, da: 'c', n: 'La granja' }, { x: LADO.x, z: LADO.z, da: 'c', n: 'El puesto' }, { x: NORTE.x, z: NORTE.z, da: 'l', n: 'El faro' }, { x: SUR.x, z: SUR.z, da: 'l', n: 'La estación' }, { x: RUINAS.x, z: RUINAS.z, da: 'h', n: 'Las ruinas' }];

  /* ------------------------------------------------------------- monte, piedras y rollos */

  const aCasa = (x, z) => { let m = 1e9; for (const c of casas) m = Math.min(m, aRecto(c, x, z)); return m; }, aTrigo = (x, z) => { let m = 1e9; for (const c of trigo) m = Math.min(m, aRecto(c, x, z)); return m; };
  const aVia = (x, z) => (z > FIN_VIA - 5 ? Math.abs(x) : 1e9), enPaso = (x, z) => Math.abs(z - NIVEL) < 27 && Math.abs(x) < 62, aLoma = (x, z) => Math.min(...LOMAS.map((l) => Cuentas.hypot(Math.abs(x) - l[0], z - l[1])));
  const libreUno = (x, z, m) => aCamino(x, z) > 3.4 + m && aCasa(x, z) > 3 + m && aTrigo(x, z) > 2 + m && enBase(x, z) > 72 + m && aPueblo(x, z) > LLANO + m && aVia(x, z) > 9 + m && !enPaso(x, z) && aLoma(x, z) > 15 && pendiente(x, z) < 1;
  /** Los dos lados a la vez, a `seco` metros o más de la orilla. */
  const limpio = (x, z, m = 0, seco = 11) => orilla(x, z) < -seco && libreUno(x, z, m) && libreUno(-x, z, m);

  const arboles = [], montes = [], cubos = new Map();
  const solo = (x, z, d) => { const I = Math.floor(x / 6), J = Math.floor(z / 6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of cubos.get((I + a) * 4096 + J + b) ?? []) if (Cuentas.hypot(t.x - x, t.z - z) < d) return false; return true; };
  const planta = (x, z, tipo, monte, mas) => {                                // de a dos: el mismo lugar y la misma especie, otro tamaño y otro tono
    for (const X of [x, -x]) { const t = { x: X, z, tipo, esc: entre(0.82, 1.24), giro: rnd() * 6.283, tono: clamp01(0.5 + N.fbm(X * 0.021 + 31, z * 0.021, 2) * 1.1 + (rnd() - 0.5) * 0.75), monte, ...mas }, k = Math.floor(X / 6) * 4096 + Math.floor(z / 6); arboles.push(t); if (!cubos.has(k)) cubos.set(k, []); cubos.get(k).push(t); }
  };
  const especie = () => { const q = rnd(); return q < 0.9 ? 'lenga' : q < 0.95 ? 'alamo' : 'seca'; };
  const dentro = (m, x, z) => { const [u, v] = enRecto(m, x * m.lado, z); return Cuentas.hypot(u / m.a, v / m.b) + N.fbm(Math.abs(x) * 0.055 + 13, z * 0.055, 2) * 0.75; };
  for (const [x, z, a, b, g] of [
    [166, -30, 12, 9, 0.5], [92, -26, 11, 9, 0.3], [66, 84, 11, 12, 0.2], [202, 196, 24, 15, -0.5], [64, 186, 16, 15, 0.3], [94, 146, 12, 11, 1.1], [262, 172, 25, 26, 0.3], [116, 266, 28, 17, -0.2], [210, 256, 25, 16, -0.6], [292, 92, 13, 19, 0], [50, 46, 7, 7, -0.4],
    [154, -100, 13, 8, 0.8], [84, -88, 8, 7, 0.4], [208, -128, 13, 6, 0], [262, -129, 11, 5, 0], [96, -214, 11, 7, 0.5], [160, -238, 13, 8, -0.4], [28, -200, 7, 9, 0],
  ]) { const q = Math.abs(z) > 190 || z > 60 ? 4 : 1, m = { x: x + entre(-q, q), z: z + entre(-q, q), a: a * entre(0.92, 1.1), b: b * entre(0.92, 1.1), giro: g, lado: 1 }; montes.push(m, { ...m, lado: -1 }); }   // `lado`: el reflejo se pregunta dado vuelta, así los dos dan lo mismo
  for (const m of montes.filter((m) => m.lado > 0)) {
    const r = Math.max(m.a, m.b) * 1.5, intentos = Math.round(m.a * m.b * 1.3), isla = m.z < -110;
    for (let k = 0; k < intentos; k++) {
      const x = m.x + entre(-r, r), z = m.z + entre(-r, r); if (x < 2 || x > MEDIO - 1 || Math.abs(z) > MEDIO - 1 || dentro(m, x, z) > 0.93 || !solo(x, z, 4.3)) continue;
      if (isla ? orilla(x, z) < -3.5 && aCasa(x, z) > 3 && (aPueblo(x, z) > 24) : limpio(x, z, 0, 9)) planta(x, z, isla && rnd() < 0.2 ? 'seca' : especie(), true);
    }
  }
  // alamedas al costado de los caminos de la granja y del puesto
  { let acum = 0; const P = caminos[1]; for (const lado of [-1, 1]) for (let k = 1; k < P.length; k++) { const dx = P[k].x - P[k - 1].x, dz = P[k].z - P[k - 1].z, L = Cuentas.hypot(dx, dz); acum += L; if (acum < 7.5 || P[k].x < 108 || P[k].x > 200) continue; acum = 0; const x = P[k].x - (dz / L) * lado * 6.6, z = P[k].z + (dx / L) * lado * 6.6; if (rnd() > 0.16 && [x, -x].every((q) => aCasa(q, z) > 2.5 && aTrigo(q, z) > 0.5 && aCamino(q, z) > 2.4 && enBase(q, z) > 72 && aPueblo(q, z) > LLANO) && solo(x, z, 4)) planta(x, z, 'alamo', false); } }
  for (let k = 0, n = 0; k < 4000 && n < 85; k++) {
    const x = entre(3, MEDIO - 3), z = entre(-MEDIO + 3, MEDIO - 3), medio = Math.abs(z) < 62 && x < 170;
    if (N.fbm(x * 0.012 + 9, z * 0.012, 3) < (medio ? 0.3 : 0.02) || !limpio(x, z, 1.5) || !solo(x, z, 6) || montes.some((m) => m.lado > 0 && dentro(m, x, z) < 1.12)) continue; planta(x, z, rnd() < 0.8 ? 'lenga' : 'seca', false); n++;
  }
  // afuera de lo que se juega, para que el borde no quede pelado. En los peñones de afuera también
  for (let k = 0, n = 0; k < 9000 && n < 190; k++) {
    const x = entre(6, BORDE), z = entre(-BORDE, BORDE), b = Math.max(x, Math.abs(z)), s = b < MEDIO + 2 ? 1 : orilla(x, z);
    if (s > (z < -110 ? -4 : -12) || (z > -110 && N.fbm(x * 0.017 + 9, z * 0.017, 3) < 0.03) || aCamino(x, z) < 4 || aCamino(-x, z) < 4 || aVia(x, z) < 9 || !solo(x, z, 4.6)) continue; planta(x, z, especie(), false, { fuera: true }); n++;
  }

  const rocas = [], piedra = (x, z, esc) => { for (const X of [x, -x]) rocas.push({ x: X, z, tipo: (rnd() * 4) | 0, esc, giro: rnd() * 6.283 }); };
  const lejosDeRoca = (x, z, d) => rocas.every((r) => Cuentas.hypot(r.x - x, r.z - z) > d + r.esc), suelta = (x, z) => enBase(x, z) > 72 && aPueblo(x, z) > LLANO;
  for (const [x, z, n] of [[58, 15, 3], [112, 30, 3], [130, -8, 4], [62, -20, 2], [24, 66, 3], [62, 142, 3], [44, 278, 4], [160, -44, 3], [160, 46, 3], [98, 210, 4], [236, 236, 5], [300, -58, 2], [100, -108, 4]]) {
    const cx = x + entre(-3, 3), cz = z + entre(-3, 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = i ? entre(2, 5.5) : 0, px = cx + Cuentas.cos(a) * d, pz = cz + Cuentas.sin(a) * d, esc = i ? entre(0.7, 1.7) : entre(1.7, 2.7); if ([-px, px].every((q) => aCamino(q, pz) > 3.5 && aCasa(q, pz) > 4 && aVia(q, pz) > 9 && suelta(q, pz))) piedra(px, pz, esc); }
  }
  // al pie de las barrancas, medio adentro del agua: ahí rompe la ola. Las más grandes, sueltas mar adentro de cada punta
  for (let k = 0, n = 0; k < 12000 && n < 130; k++) {
    const x = entre(4, BORDE - 6), z = entre(-BORDE + 6, -70), s = orilla(x, z); if (s < -1.5 || s > 3.6 || pique(x, z) < 0.6 || aCasa(x, z) < 3) continue; const e = 0.55 + Cuentas.pow(rnd(), 2.2) * 1.9; if (!lejosDeRoca(x, z, e * 0.75)) continue; piedra(x, z, e); n++;
  }
  // sueltas y chicas: en el campo y en la playa. No frenan a nadie
  for (let k = 0, n = 0; k < 4000 && n < 190; k++) {
    const x = entre(1, BORDE - 5), z = entre(-BORDE + 5, BORDE - 5), s = orilla(x, z); if (s > 0.5 || aCamino(x, z) < 1.5 || aCamino(-x, z) < 1.5 || aCasa(x, z) < 1.5 || aCasa(-x, z) < 1.5 || aTrigo(x, z) < 1 || aVia(x, z) < 8 || !suelta(x, z) || !lejosDeRoca(x, z, 1.5)) continue; piedra(x, z, entre(0.25, 0.7)); n++;
  }
  const rollos = [];
  for (const t of trigo) if (t.x > 0) for (let i = 0; i < 4; i++) {
    const u = t.ancho / 2 + 5 + i * 1.5, v = (i - 1.5) * 9.5, c = Cuentas.cos(t.giro), q = Cuentas.sin(t.giro), x = t.x + u * c + v * q, z = t.z - u * q + v * c;
    if ([x, -x].every((X) => aCamino(X, z) > 2.5 && aCasa(X, z) > 4 && solo(X, z, 3.4) && enBase(X, z) > 80 && aPueblo(X, z) > LLANO) && lejosDeRoca(x, z, 2) && lejosDeRoca(-x, z, 2)) for (const X of [x, -x]) rollos.push({ x: X, z, giro: rnd() * 6.283 });
  }

  /* ------------------------------------------------------------------- paso */

  const n = (MEDIO * 2) / CELDA, paso = new Uint8Array(n * n), hondo = new Uint8Array(n * n), flota = new Uint8Array(n * n), centro = (i) => -MEDIO + (i + 0.5) * CELDA, celdaDe = (v) => Math.min(n - 1, Math.max(0, Math.floor((v + MEDIO) / CELDA)));
  const recorre = (x0, x1, z0, z1, fn) => { for (let j = celdaDe(z0); j <= celdaDe(z1); j++) for (let i = celdaDe(x0); i <= celdaDe(x1); i++) fn(j * n + i, centro(i), centro(j)); }, cierra = (x0, x1, z0, z1, fn, v) => recorre(x0, x1, z0, z1, (k, x, z) => { if (paso[k] < v && fn(x, z)) paso[k] = v; });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = centro(i), z = centro(j), s = orilla(x, z), k = j * n + i; if (s > 0) { paso[k] = 2; flota[k] = 1; hondo[k] = s > CALADO[1] ? 3 : s > CALADO[0] ? 2 : 1; continue; }
    let t = pendiente(x, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t = Math.max(t, pendiente(x + a, z + b, 0.9)); paso[k] = t > TAN_PIE ? 2 : t > TAN_AUTO ? 1 : 0;
  }
  for (let j = 0; j < n; j++) { const z = centro(j); if (z >= 186 && Math.abs(z - NIVEL) >= 19) for (let i = celdaDe(-9); i <= celdaDe(9); i++) if (Math.abs(centro(i)) < 4.6) paso[j * n + i] = Math.max(1, paso[j * n + i]); }
  for (const m of montes) { const r = Math.max(m.a, m.b) * 1.5, X = m.x * m.lado; cierra(X - r, X + r, m.z - r, m.z + r, (x, z) => dentro(m, x, z) < 0.98 && aCamino(x, z) > 2.2 && !enPaso(x, z) && !solo(x, z, 4.6), 1); }
  for (const r of rocas) if (r.esc >= 1.1) { const d = r.esc * 1.05 + 0.7; recorre(r.x - d, r.x + d, r.z - d, r.z + d, (k, x, z) => { if (Cuentas.hypot(x - r.x, z - r.z) < d) { paso[k] = 2; flota[k] = 0; if (hondo[k]) hondo[k] = 1; } }); }
  for (const r of rollos) cierra(r.x - 1, r.x + 1, r.z - 1, r.z + 1, (x, z) => Cuentas.hypot(x - r.x, z - r.z) < 1.9, 2);
  for (const c of campos) if (c.clase !== 'trigal') cierra(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r, (x, z) => Cuentas.hypot(x - c.x, z - c.z) < c.r, 1);
  for (const c of casas) { const d = Cuentas.hypot(c.ancho, c.largo) / 2 + 3; if (c.tipo !== 'boya') recorre(c.x - d, c.x + d, c.z - d, c.z + d, (k, x, z) => { const q = aRecto(c, x, z); if (q < 1.3) { paso[k] = 2; flota[k] = 0; } if (q < 3 && hondo[k]) hondo[k] = 1; }); }
  for (const I of ISLAS) if (I.alta) for (const s of [-1, 1]) cierra(s * I.x - I.a - 6, s * I.x + I.a + 6, I.z - I.a - 6, I.z + I.a + 6, () => true, 2);   // a los peñones no se sube
  // espejo justo: si un lado quedó cerrado, el otro también
  for (let j = 0; j < n; j++) for (let i = 0; i < n / 2; i++) { const a = j * n + i, b = j * n + n - 1 - i; paso[a] = paso[b] = Math.max(paso[a], paso[b]); hondo[a] = hondo[b] = Math.min(hondo[a], hondo[b]); flota[a] = flota[b] = Math.min(flota[a], flota[b]); }

  // nada aislado: lo que no se alcanza desde la base, ni desde el medio de su isla, se cierra. En el agua, lo que no se une con el fondeadero
  const fondeaderos = [{ x: -270, z: -205 }, { x: 270, z: -205 }];
  const llega = (desde, vale) => { const v = new Uint8Array(n * n), cola = new Int32Array(n * n); let c = 0, f = 0; for (const [x, z] of desde) { const k = celdaDe(z) * n + celdaDe(x); if (vale(k) && !v[k]) { v[k] = 1; cola[f++] = k; } } while (c < f) { const k = cola[c++], i = k % n; for (const q of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (q >= 0 && q < n * n && !v[q] && vale(q)) { v[q] = 1; cola[f++] = q; } } return v; };
  const TIERRAS = [[-BASE.x, 0], [0, FARO.z + 14], [-BANCO.x, BANCO.z], [BANCO.x, BANCO.z]], enAuto = llega(TIERRAS, (k) => paso[k] === 0); for (let k = 0; k < n * n; k++) if (paso[k] === 0 && !enAuto[k]) paso[k] = 1;
  const aPie = llega(TIERRAS, (k) => paso[k] < 2); for (let k = 0; k < n * n; k++) if (paso[k] === 1 && !aPie[k]) paso[k] = 2;
  for (const v of [3, 2]) { const L = llega(fondeaderos.map((p) => [p.x, p.z]), (k) => hondo[k] >= v); for (let k = 0; k < n * n; k++) if (hondo[k] === v && !L[k]) hondo[k] = v - 1; }

  return {
    nombre: 'El Estrecho', clave: 'estrecho', medio: MEDIO, borde: BORDE, semilla, alto, pendiente, fondo,
    bases: [{ x: -BASE.x, z: 0 }, { x: BASE.x, z: 0 }], celda: CELDA, n, paso, arboles, rocas, casas, caminos, trigo, campos, pueblos,
    lomas: LOMAS.flatMap(([x, z]) => [{ x: -x, z, r: 13 }, { x, z, r: 13 }]), rollos, montes: montes.map(({ lado, ...m }) => ({ ...m, x: m.x * lado, giro: m.giro * lado })), vias, arroyo: [],
    pasos: [{ x: 0, z: 4, nombre: 'Las ruinas' }, { x: 0, z: 132, nombre: 'La estación' }, { x: 0, z: NIVEL, nombre: 'Paso del sur' }],
    llano: (x, z) => orilla(x, z) < -4 && (enBase(x, z) < 72 || aPueblo(x, z) < LLANO),
    grillas: { fino: { paso: FINO, n: nf, medio: MEDIO, h: HF, orilla: SF }, grueso: { paso: GRUESO, n: ng, medio: BORDE, h: HG, orilla: SG } },
    /**
     * El agua. Sin esto, un mapa es seco y nada de lo del mar corre.
     *   nivel      altura de la superficie · `orilla(x, z)`: metros hasta la orilla, más que cero en el agua · `fondo(x, z)`: el suelo de verdad
     *   hondo      por celda: 0 seco · 1 agua donde no entra un barco (la orilla, las piedras, el muelle) · 2 entran los chicos · 3 entran todos
     *   flota      por celda: 1 donde la tropa que sabe cruzar va a flote (toda el agua, menos las piedras, el muelle y los barcos hundidos) · cruce: cuánto más caro que la tierra es ese paso (acá 4: también se llega caminando)
     *   campos     lo que se junta en el mar · fondeaderos: dónde arranca la flota de cada bando
     */
    agua: { nivel: MAR, orilla, fondo, hondo, flota, cruce: 4, fondeaderos, campos: DE_MAR.flatMap(([x, z, k, q, r, clase]) => [-1, 1].map((s) => ({ x: s * x, z, k, q, r, clase, sitio: 'mar' }))) },
  };
}
