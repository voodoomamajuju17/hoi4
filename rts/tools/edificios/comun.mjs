/** Lo que no es de ninguna facción: el pueblo, los andamios y la grúa de las obras, los escombros, y la defensa que es igual para todas (la torre antiaérea, la barricada) o que ya estaba en el campo (el muro roto, la hilera de piedras y, en lugares.mjs, lo que se ocupa). */
import { arbol, azar, baliza, cajon, lugar, mastil, parapeto, poli, reticulado, ronda, tambor, techo } from './muebles.mjs';
import { LUGARES } from './lugares.mjs';
const { sin, cos, PI } = Math;

/** Andamios de un edificio de lado `m` (metros): se arman hasta arriba y la vista los corta a la altura de la obra. */
function andamio(p, m) {
  const h = m / 2 - 0.32, n = Math.max(2, Math.round(m / 3)), paso = (2 * h) / n, pisos = m > 13 ? 6 : 4, R = azar(m * 7);
  for (let l = 0; l < 4; l++) p.en(lugar(0, 0, 0, { gy: (l * PI) / 2 }), (o) => {
    o.pone('cano'); for (let i = 0; i < n; i++) o.barra([-h + i * paso, -2.5, h], [-h + i * paso, pisos * 2 + 1, h], 0.07, 4, { puntas: false });
    for (let k = 1; k <= pisos; k++) { const y = k * 2; if ((k + l) % 3) o.pone('tablon').caja(-h, y - 0.06, h - 0.55, h, y + 0.03, h + 0.05, { sin: '' }); o.pone('cano'); o.fino(() => { o.barra([-h, y + 0.95, h], [h, y + 0.95, h], 0.05, 3, { puntas: false }); if ((k + l) & 1) for (let i = 0; i < n; i += 2) o.barra([-h + i * paso, y - 2, h], [-h + (i + 1) * paso, y, h], 0.045, 3, { puntas: false }); }); }
  });
  // tierra removida, pilas de material y estacas con cinta
  p.pone('tierra'); for (const [x, z, r] of [[-h * 0.55, h + 0.1, 1], [h + 0.1, -h * 0.4, 0.85]]) p.en(lugar(x, 0, z, { gy: R() * 6, e: [r, r, r * 0.7] }), (o) => o.torno([[1.35, -0.4], [0.9, 0.35], [0.35, 0.62], [0, 0.68]], 8)); p.pone('ladrillo').caja(h * 0.45, -0.3, h + 0.02, h * 0.45 + 1.1, 0.7, h + 0.7);
}
/** Montaña de cascotes con paredes rotas y vigas torcidas. r: medio lado. */
function escombro(p, r, semilla, trozos) {
  const R = azar(semilla), az = (a, b) => a + (b - a) * R(), n = 11, alto = 0.5 + r * 0.17, F = [[1, 0], [0.72, 0.55], [0.4, 0.95], [0, 1]], A = F.map(([k, y], q) => Array.from({ length: q === 3 ? 1 : n }, (_, i) => { const a = (i / n) * PI * 2, c = Math.min(1.25, 1 / Math.max(Math.abs(cos(a)), Math.abs(sin(a)))); return p.v([cos(a) * r * k * c * az(0.82, 1), q ? y * alto * az(0.65, 1.15) : -0.6, sin(a) * r * k * c * az(0.82, 1)]); }));
  p.pone('escombro'); for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (q === 2) p.t(A[2][i], A[3][0], A[2][j], 60); else p.q(A[q][i], A[q + 1][i], A[q + 1][j], A[q][j], 60); }
  for (let i = 0; i < trozos; i++) { const a = az(0, 6.28), d = r * az(0.15, 0.85), e = az(0.5, 1) * (0.6 + r * 0.13), y = alto * (1 - (d / r) ** 1.6) * 0.8; p.en(lugar(cos(a) * d, y, sin(a) * d, { gy: az(0, 6), gx: az(-0.9, 0.9), gz: az(-0.6, 0.6) }), (o) => { const k = i % 4; if (k === 0) o.pone('viga').caja(-e * 1.7, -0.12, -0.12, e * 1.7, 0.14, 0.12, { sin: '' }); else if (k === 1) o.pone('obra').caja(-e, -e * 0.5, -0.14, e, e * 0.7, 0.14, { sin: '' }); else if (k === 2) o.pone('bando', { tono: 0.8 }).caja(-e * 0.8, -0.05, -e * 0.6, e * 0.8, 0.08, e * 0.6, { sin: '' }); else o.pone('obra', { tono: 0.8 }).caja(-e * 0.6, -e * 0.4, -e * 0.5, e * 0.6, e * 0.35, e * 0.5, { sin: 'y-' }); }); }
  // una esquina que quedó en pie
  if (r > 3.5) for (const s of [1, -1]) p.en(lugar(-r * 0.72 * s, 0, -r * 0.72 * s, { gy: s > 0 ? 0 : PI }), (o) => { const h = alto + az(0.7, 1.6); o.pone('ladrillo'); for (const g of [0, PI / 2]) { const L = [[-0.2, -0.4], [r * 0.5, -0.4], [r * 0.46, h * 0.35], [r * 0.3, h * 0.45], [r * 0.22, h * 0.8], [r * 0.08, h * 0.85], [-0.2, h]].map(([x, y]) => (g ? [x, y] : [x, y])); o.en(lugar(0, 0, 0, { gy: -g }), (q) => q.perfil(L, -0.17, 0.17, { cerrado: true, suave: 0 })); } });
}

/** Una piedra grande, de `r` metros, medio enterrada. */
function piedra(p, x, z, r, R) {
  const n = 7, az = (a, b) => a + (b - a) * R(), A = [[1, -0.3], [1.02, 0.25], [0.72, 0.85], [0, 1.02]].map(([k, y], q) => Array.from({ length: q === 3 ? 1 : n }, (_, i) => { const a = (i / n) * PI * 2, d = r * k * az(0.8, 1.12); return p.v([x + cos(a) * d, y * r * az(0.85, 1.1), z + sin(a) * d * 0.85]); }));
  for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (q === 2) p.t(A[2][i], A[3][0], A[2][j], 20); else p.q(A[q][i], A[q + 1][i], A[q + 1][j], A[q][j], 20); }
}

export const PLANOS = {
  /** Torre antiaérea: zócalo de hormigón con bolsas, columna con el color del dueño y, arriba, cuatro caños al cielo con su radar. Se la reconoce por eso: ninguna otra defensa apunta para arriba. */
  anti(p) {
    p.pone('obra').losa(5.4, 5.4, 0.25, { n: 2, hondo: 2.5, bisel: 0.12, chaflan: 1.2 }); parapeto(p, poli(8, 2.62), 0.22, 0.75, 0.6);
    p.pone('obra', { tono: 0.9 }).tronco(poli(8, 1.75), [[0.2, 0], [3.1, 0.45]], { sin: 'y-y+' }); p.pone('bando').tronco(poli(8, 1.52), [[2.15, 0], [2.85, 0.06]], { sin: 'y-y+' }); p.pone('obra').tronco(poli(8, 2.15), [[3.05, 0.5], [3.35, 0], [3.6, 0]], { sin: 'y-' });
    p.pone('bando').tronco(poli(8, 2.2), [[3.38, 0], [3.58, 0]], { sin: 'y-y+' }); p.fino(() => { p.pone('viga', { tono: 1.4 }); ronda(8, (a) => p.barra([sin(a) * 2, 3.6, cos(a) * 2], [sin(a) * 2, 4.25, cos(a) * 2], 0.05, 4), PI / 8); for (const y of [0.9, 1.4, 1.9, 2.4, 2.9]) p.barra([-0.3, y, -1.75 + y * 0.13], [0.3, y, -1.75 + y * 0.13], 0.045, 4); });
    const e = [0, 3.6, 0]; p.parte('torre', e, () => {
      p.pone('viga', { tono: 1.5 }).en(lugar(0, 3.6, 0), (o) => o.torno([[1.15, 0], [1.1, 0.3], [0.7, 0.45], [0, 0.45]], 10)); for (const s of [-1, 1]) { p.pone('zinc', { tono: 0.8 }).caja(s * 0.62 - 0.14, 3.9, -0.7, s * 0.62 + 0.14, 5.25, 0.45, { bisel: 0.06 }); p.pone('bando').caja(s * 1.02 - 0.24, 4.05, -0.75, s * 1.02 + 0.24, 4.95, 0.35, { bisel: 0.06 }); }
    });
    p.parte('canon', e, () => { p.en(lugar(0, 4.95, 0, { gx: -0.92 }), (o) => { o.pone('zinc', { tono: 0.65 }).caja(-0.46, -0.34, -0.7, 0.46, 0.34, 0.7, { bisel: 0.07 }); for (const x of [-0.3, 0.3]) for (const y of [-0.2, 0.2]) { o.pone('viga', { tono: 1.25 }).barra([x, y, 0.6], [x, y, 3.3], 0.085, 6); o.pone('viga', { tono: 0.6 }).barra([x, y, 2.95], [x, y, 3.45], 0.14, 6); } }); });
    p.parte('gira', [0, 3.6, -1.35], () => { p.pone('viga', { tono: 1.4 }).barra([0, 3.6, -1.35], [0, 5.7, -1.35], 0.08, 5); p.en(lugar(0, 5.9, -1.35, { gx: -0.35 }), (o) => { o.pone('zinc', { tono: 1.25 }).caja(-1.05, -0.42, -0.05, 1.05, 0.42, 0.07, { bisel: 0.03 }); o.pone('bando').caja(-1.06, -0.12, 0.05, 1.06, 0.12, 0.1, { sin: 'z-' }); }); }, { eje: 1, v: 1.4 });
    p.boca(0, 7, 2.1); cajon(p, 1.75, 0.25, 1.15, 0.7, 0.5); cajon(p, -1.7, 0.25, -1.25, 0.8, 1.1);
  },
  /** Un tramo de barricada, de 8 m: bolsas y tablones con el color del dueño y, del lado de enfrente (+z), los caballetes de hierro y las púas. */
  barricada(p) {
    const R = azar(5); parapeto(p, [[-4, -0.05], [4, -0.05]], -0.3, 0.95, 1, { cerrado: false }); parapeto(p, [[-3.95, -0.1], [-1.45, -0.1]], 0.6, 0.5, 0.75, { cerrado: false }); parapeto(p, [[-0.75, -0.1], [1, -0.1]], 0.6, 0.45, 0.75, { cerrado: false }); parapeto(p, [[1.6, -0.1], [3.95, -0.1]], 0.6, 0.55, 0.75, { cerrado: false });
    for (const [x, w] of [[-2.7, 2.2], [0.15, 1.6], [2.8, 2.2]]) p.pone('bando').en(lugar(x, 0.25, 0.52, { gx: -0.16, gz: (R() - 0.5) * 0.06 }), (o) => { o.caja(-w / 2, 0, 0, w / 2, 0.32, 0.09); o.caja(-w / 2, 0.42, 0, w / 2, 0.74, 0.09); }); p.pone('tablon'); for (const x of [-3.5, -1.9, 0.15, 2.05, 3.6]) p.barra([x, -0.3, 0.75], [x, 1.15, 0.45], 0.09, 4);
    for (const [x, g] of [[-3, 0.3], [-1, 1.1], [1.15, 0.7], [3.15, 0.1]]) p.pone('viga', { tono: 1.5 }).en(lugar(x, 0.42, 1.5, { gy: g }), (o) => { for (const [a, b] of [[[-0.75, -0.6, -0.4], [0.75, 0.6, 0.4]], [[0.75, -0.6, -0.4], [-0.75, 0.6, 0.4]], [[0, -0.6, 0.85], [0, 0.6, -0.85]]]) o.barra(a, b, 0.09, 4); });
    p.fino(() => { p.pone('zinc', { tono: 0.7 }); for (let k = 0; k < 8; k++) p.barra([-4 + k, 0.75 + (k & 1) * 0.12, 1.5], [-3 + k, 0.75 + (k & 1 ? 0 : 1) * 0.12, 1.5], 0.035, 3, { puntas: false }); });
  },
  /** Muro roto: diez metros de pared de adobe y ladrillo, comida por arriba, con los cascotes al pie. */
  muro(p) {
    const R = azar(31), L = [[-5, -0.6], [5, -0.6], [5, 0.7], [4.3, 0.75], [4.2, 1.35], [3.1, 1.5], [2.8, 2.15], [1.6, 2.2], [1.3, 1.25], [0.2, 1.1], [-0.1, 0.65], [-1.1, 0.6], [-1.3, 1.5], [-2.2, 1.6], [-2.4, 2.35], [-3.8, 2.4], [-4, 1.7], [-5, 1.55]];
    p.pone('ladrillo').perfil(L, -0.26, 0.26, { cerrado: true, suave: 0 }); p.pone('revoque', { tono: 0.95 }); for (const [a, b, h] of [[-4.8, -2.5, 1.45], [1.5, 3, 1.2]]) for (const s of [1, -1]) p.caja(a, 0.25, s * 0.29 - 0.04, b, h, s * 0.29 + 0.04, { sin: 'y-' });
    p.pone('escombro'); for (const [x, z, e] of [[-0.6, 0.35, 1.1], [0.9, -0.5, 0.8], [4.5, 0.4, 0.8], [-3.2, -0.6, 0.7], [2.4, 0.6, 0.6]]) p.en(lugar(x, 0, z, { gy: R() * 6, e: [e, e * 0.7, e * 0.75] }), (o) => o.torno([[1.3, -0.4], [0.9, 0.3], [0.35, 0.6], [0, 0.66]], 7)); p.pone('ladrillo'); for (let i = 0; i < 9; i++) p.en(lugar((R() - 0.5) * 9, 0, (R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.9), { gy: R() * 6, gx: R() }), (o) => o.caja(-0.28, -0.1, -0.18, 0.28, 0.24, 0.18));
  },
  /** Hilera de piedras: lo mismo, sin mano de nadie. */
  piedras(p) { const R = azar(12); p.pone('obra', { tono: 0.72 }); for (const [x, z, r] of [[-4.3, 0.15, 0.95], [-2.75, -0.2, 1.2], [-0.95, 0.2, 0.9], [0.65, -0.1, 1.3], [2.45, 0.2, 1], [4, -0.15, 1.15], [-3.5, 0.95, 0.45], [1.6, -1, 0.5], [3.3, 0.95, 0.4]]) piedra(p, x, z, r, R); },

  /** Caserío de llanura: almacén de ochava, rancho de tejas, galpón, tanque de agua y, en la plaza, la bandera del dueño. */
  pueblo(p) {
    p.pone('tierra', { tono: 1.35 }).losa(11.6, 11.6, 0.12, { n: 7, hondo: 2.5, bisel: 0.3, chaflan: 1 }); const v = { ajusta: true };
    // almacén
    p.pone('postigo', v).tronco([[-5.4, 0.4], [-1, 0.4], [-1, 3.3], [-2.2, 4.5], [-5.4, 4.5]], [[0.1, 0], [3.4, 0]], { sin: 'y-y+' }); p.pone('revoque').tronco([[-5.5, 0.3], [-0.9, 0.3], [-0.9, 3.35], [-2.15, 4.6], [-5.5, 4.6]], [[3.35, 0], [3.95, 0], [3.95, 0.25], [3.55, 0.25]], { sin: 'y-' }); p.pone('bando').caja(-5.2, 2.55, 4.45, -2.4, 2.65, 5.7, { sin: '' }); p.fino(() => { p.pone('viga', { tono: 1.4 }); for (const x of [-5.1, -3.8, -2.5]) p.barra([x, 0.1, 5.6], [x, 2.6, 5.6], 0.06, 4); }); p.pone('bando').caja(-4.6, 3.56, 0.9, -1.8, 3.66, 2.6);
    // rancho y galpón
    p.pone('postigo', v).caja(-5.2, 0.1, -5.2, -0.6, 2.7, -2, { sin: 'y-y+' }); techo(p, -5.2, -0.6, -5.2, -2, 2.7, 1.5, { capa: 'colonial', timpano: 'ladrillo', alero: 0.5 }); p.pone('ladrillo').caja(-1.7, 3, -4.7, -1.1, 4.9, -4.1);
    p.pone('zinc').caja(2.2, 0.1, 1.9, 5.3, 2.3, 5.2, { sin: 'y-y+' }); techo(p, 2.2, 5.3, 1.9, 5.2, 2.3, 0.8, { eje: 'z', capa: 'zinc', timpano: 'zinc', alero: 0.3, grueso: 0.1, tono: 1.15, faja: [0, 1.3, 'bando'] });
    // tanque
    const X = 3.6, Z = -3.7; p.pone('viga', { tono: 1.6 }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.barra([X + a * 1.35, 0, Z + b * 1.35], [X + a * 0.95, 4.3, Z + b * 0.95], 0.12, 4, { puntas: false }); p.fino(() => { for (const s of [-1, 1]) { p.barra([X - 1.2, 0.8, Z + s * 1.25], [X + 1, 3.6, Z + s * 1.02], 0.05, 3); p.barra([X + s * 1.25, 0.8, Z - 1.2], [X + s * 1.02, 3.6, Z + 1], 0.05, 3); } });
    p.en(lugar(X, 0, Z), (o) => { o.pone('zinc').torno([[0, 4.2], [1.45, 4.3], [1.45, 6.4]], 14); o.pone('bando').torno([[1.48, 5], [1.48, 5.8]], 14); o.pone('zinc', { tono: 1.1 }).torno([[1.62, 6.36], [0, 7.2]], 14); });
    // plaza: bandera grande y puesto con cañón
    p.pone('revoque').en(lugar(0.7, 0, -0.6), (o) => o.torno([[1.1, 0], [1.1, 0.35], [0.8, 0.4], [0.75, 0.7], [0, 0.72]], 8, { suave: 0 })); mastil(p, 0.7, 0.7, -0.6, 7.6, { ancho: 3, caida: 1.9, palo: 'zinc', r: 0.1 });
    const T = [0.9, 2.9]; p.en(lugar(T[0], 0, T[1]), (o) => parapeto(o, poli(6, 1.35), 0.08, 0.8, 0.5)); p.pone('viga', { tono: 1.5 }).en(lugar(T[0], 0, T[1]), (o) => o.torno([[0.55, 0], [0.4, 0.8], [0, 0.8]], 8)); p.parte('torre', [T[0], 0, T[1]], () => { p.pone('bando'); p.caja(T[0] - 0.75, 0.75, T[1] + 0.25, T[0] + 0.75, 1.75, T[1] + 0.4, { sin: '' }); p.pone('zinc', { tono: 0.7 }).caja(T[0] - 0.3, 0.8, T[1] - 0.6, T[0] + 0.3, 1.4, T[1] + 0.4, { bisel: 0.1 }); }); p.parte('canon', [T[0], 0, T[1]], () => { p.pone('viga', { tono: 1.3 }).barra([T[0], 1.18, T[1] + 0.3], [T[0], 1.4, T[1] + 2.5], 0.11, 6); p.barra([T[0], 1.38, T[1] + 2.3], [T[0], 1.42, T[1] + 2.7], 0.17, 6); }); p.boca(0, 1.42, 2.75);
    arbol(p, 5, 0.1, -0.6, 1.15, 2); arbol(p, -0.2, 0.1, -4.9, 0.9, 7); arbol(p, 1.2, 0.1, -5.2, 0.7, 9); cajon(p, -0.2, 0.1, 4.9, 0.7, 0.2); tambor(p, 5.4, 0.1, 1.2, 'zinc', 0.35, 0.9); tambor(p, 4.7, 0.1, 1, 'cano', 0.35, 0.9);
  },
  andamio6: (p) => andamio(p, 6), andamio9: (p) => andamio(p, 9), andamio12: (p) => andamio(p, 12), andamio15: (p) => andamio(p, 15), andamio18: (p) => andamio(p, 18),
  /** Grúa de obra: gira despacio mientras dura la obra. */
  grua(p) {
    p.pone('obra').caja(-0.8, -2.5, -0.8, 0.8, 0.45, 0.8, { bisel: 0.1 }); p.pone('cano'); reticulado(p, [0, 0.4, 0], [0, 11, 0], 0.75, 1.3, 0.09);
    p.parte('gira', [0, 11, 0], () => { p.pone('cano'); reticulado(p, [0, 11.3, -2.6], [0, 11.5, 8.2], 0.6, 1.2, 0.07); p.barra([0, 11.4, 0], [0, 13, 0], 0.12, 4); p.barra([0, 12.9, 0], [0, 11.8, 6.4], 0.04, 3); p.barra([0, 12.9, 0], [0, 11.6, -2.4], 0.04, 3); p.pone('obra').caja(-0.6, 10.6, -3.1, 0.6, 11.7, -2, { sin: '' }); p.pone('bando').caja(-0.55, 10.7, 0.1, 0.55, 11.7, 1.1, { sin: '' }); p.pone('viga').barra([0, 11.3, 6.2], [0, 7.4, 6.2], 0.045, 3); p.pone('tablon').caja(-0.9, 6.9, 5.9, 0.9, 7.35, 6.5, { sin: '' }); }, { eje: 1, v: 0.22 });
  },
  ...LUGARES,
  escombro3: (p) => escombro(p, 4, 11, 12), escombro4: (p) => escombro(p, 5.5, 23, 18), escombro6: (p) => escombro(p, 8, 31, 30),
};
