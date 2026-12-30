// Borrador de los dos campos con agua (El Estrecho y Los Canales), planos, para medir distancias y para jugar con la computadora de hoy. Sólo lee el núcleo.
export const R = new URL('../../../..', import.meta.url).pathname.replace(/\/$/, '');
const { estepa } = await import(R + '/src/nucleo/mapa.js');
export const E1 = estepa(1);
const pol = (P, v) => { if (v <= P[0][0]) return P[0][1]; for (let k = 1; k < P.length; k++) if (v <= P[k][0]) { const t = (v - P[k - 1][0]) / (P[k][0] - P[k - 1][0]), s = t * t * (3 - 2 * t); return P[k - 1][1] + (P[k][1] - P[k - 1][1]) * s; } return P.at(-1)[1]; };
const hyp = Math.hypot;
const SUR = [[0, -44], [45, -37], [70, -27], [130, -27], [165, -46], [190, -68], [240, -75], [315, -78]];
const CASA = [[-78, 215], [-60, 190], [0, 172], [60, 132], [117, 100], [165, 128], [192, 200]];
export const FORMAS = {
  estrecho: { agua: (x, z) => { const u = Math.abs(x); if (hyp(u / 50, (z + 130) / 46) < 1) return false; return z < pol(SUR, u) && z > -262; }, cerro: (x, z) => z <= -262, vetaNorte: -26, boyas: [[-145, -75], [145, -75]], ruta: [[-315, -140], [-145, -75], [0, -64], [145, -75], [315, -140]] },
  canales: { agua: (x, z) => { const u = Math.abs(x); if (hyp(x, z + 118) < 40 || hyp(x, z + 6) < 38 || hyp(x, z - 124) < 40) return false; return !(z > -78 && z < 192 && u > pol(CASA, z)); }, cerro: () => false, vetaNorte: 26, boyas: [[-136, 0], [136, 0]], ruta: [[-105, -315], [-136, 0], [-70, 180], [-105, 315]] },
};
export function arma(nombre, { mojado = 0 } = {}) {   // mojado: qué paso se le pone al agua (0: se cruza como si fuera suelo; 2: cerrada)
  const f = FORMAS[nombre], { n, medio } = E1, c = (i) => -medio + (i + 0.5) * 3, paso = new Uint8Array(n * n), agua = new Uint8Array(n * n);
  const campos = E1.campos.map((q) => ({ ...q, z: q.sitio === 'norte' ? E1.pueblos[2].z + f.vetaNorte : q.z }));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = c(i), z = c(j), k = j * n + i; if (f.cerro(x, z)) paso[k] = 2; else if (f.agua(x, z)) { agua[k] = 1; paso[k] = mojado; } }
  for (const q of campos) if (q.clase !== 'trigal') for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (hyp(c(i) - q.x, c(j) - q.z) < q.r && !agua[k]) paso[k] = Math.max(1, paso[k]); }
  const cel = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + medio) / 3)));
  return { ...E1, nombre, campos, paso, agua, arboles: [], rocas: [], casas: [], rollos: [], montes: [], caminos: E1.caminos.filter((_, q) => nombre === 'estrecho' && q < 2), trigo: [], alto: (x, z) => { const i = cel(x), j = cel(z); return agua[j * n + i] ? ((i + j) & 1 ? 0 : 9) : 7; }, boyas: f.boyas, ruta: f.ruta, forma: f };
}
