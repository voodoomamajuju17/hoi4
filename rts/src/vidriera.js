/**
 * Lo que se ve detrás de la pantalla de inicio: una base propia trabajando. Los obreros van y vienen, crece una obra, la Fábrica arma un tanque que no termina nunca y una patrulla da vueltas.
 * Es una partida de verdad que nadie juega: el otro bando no hace nada y está lejos, así que es de la misma facción y no hay que bajar otra.
 */
import { Partida } from './nucleo/partida.js';
import { LEYES } from './nucleo/propio/index.js';
import { FACCIONES } from './facciones/index.js';
import { GIRO } from './vista/camara.js';

/** Corridos del Centro, en metros: el inicio tapa la izquierda, así que lo lindo va del medio a la derecha. */
const BASE = [['fabrica', 28, -20], ['cuartel', 27, 24], ['deposito', -14, -33], ['arsenal', 24, -45], ['vivienda', 24, 42], ['vivienda', 36, 42], ['vivienda', 48, 42], ['vivienda', 60, 42], ['pista', 60, 16], ['huerta', -24, 24], ['canon', 63, -9], ['nido', 63, 30]], OBRA = ['vivienda', 42, 27];
const TROPA = [['tan', 52, -34, 2, 8], ['tan', 64, -34, 1, 8], ['fus', 46, -8, 8, 2.4], ['at', 49.5, -8, 4, 2.4], ['exp', 66, 4, 2, 7]], RONDA = [[78, 30], [92, -34], [60, -62]];

/**
 * Con mar, el cuadro se corre hacia la costa más cercana y se aleja un poco, hasta que el agua asome: el que elige un campo con mar lo tiene que ver apenas lo elige. Sin agua cerca, nada.
 * Devuelve [x, z, dist] para sumarle al foco.
 */
function alMar(mapa, c) {
  const o = mapa.agua?.orilla; let d = 130, s = 0, q = 0; if (!o) return [0, 0, 0];
  for (let a = 0; a < 36; a++) { const u = Math.sin(a * Math.PI / 18), v = Math.cos(a * Math.PI / 18); for (let r = 10; r < d; r += 5) if (o(c.x + u * r, c.z + v * r) > 0) { d = r; s = u; q = v; break; } }
  const k = Math.min(40, Math.max(0, d - 42)); return d < 130 ? [s * k, q * k, 22] : [0, 0, 0];
}

/** Devuelve { P, foco } para main.js. `fac`: la facción elegida, que es la que se ve. `propias`: la página se abrió con las reglas de cada una, y no se muestra lo que con las suyas no tiene. */
export function vidriera(mapa, fac, propias = false) {
  const P = new Partida({ mapa, semilla: 3, modo: 'base', bandos: [{ fac }, { fac }] }), c = mapa.bases[0], S = P.eco[0]; P.arranca(); S.et = 3; Object.assign(S.r, { c: 9000, h: 9000, l: 9000 });
  const ley = propias && Object.hasOwn(LEYES, fac) ? LEYES[fac] : null, tiene = ([k]) => !ley || !!ley.cosa(P, 0, k);
  const pone = (k, x, z) => (P.cabe(0, k, c.x + x, c.z + z) ? -1 : P.crea(0, k, c.x + x, c.z + z)), edif = Object.fromEntries(BASE.filter(tiene).map(([k, x, z]) => [k, pone(k, x, z)])), van = [];
  for (const [k, x, z, n, sep] of TROPA.filter(tiene)) for (let i = 0; i < n; i++) { const id = P.crea(0, k, c.x + x, c.z + z + i * sep, Math.PI / 2); if (k === 'exp') van.push(id); }
  const mas = []; for (let i = 0; i < 9; i++) mas.push(P.crea(0, 'obr', c.x + 8 + (i % 3) * 3, c.z - 14 + i * 3)); const cerca = (k) => P.mejorCampo(0, c.x, c.z, k); for (const [k, n] of [['h', 4], ['l', 2]]) P.orden(0, { q: 'juntar', ids: mas.splice(0, n), campo: cerca(k) });
  if (ley?.caja?.c?.[1] < 1) for (const i of Array.from(P.lista[0].subarray(0, P.cuantas[0]))) if (P.campos[P.campoDe_[i]]?.k === 'c') P.orden(0, { q: 'juntar', ids: [i], campo: cerca('h') });   // la que no come no va al trigal. La que junta todo en una sola caja, sí
  const levantan = !(propias && FACCIONES[fac].propio?.obra); let obra = -1;   // con las suyas, puede que no los levanten ellos: entonces no hay obra, y van a juntar todos
  if (levantan) { P.orden(0, { q: 'construir', ids: mas, tipo: OBRA[0], x: c.x + OBRA[1], z: c.z + OBRA[2] }); obra = P.edis[0].at(-1); if (P.obra[obra] < 1) P.obra[obra] = 0.3; } else { pone(...OBRA); P.orden(0, { q: 'juntar', ids: mas, campo: cerca('c') }); }
  for (const [e, k] of [[edif.fabrica, 'tan'], [edif.cuartel, 'fus']]) if (e >= 0) { P.orden(0, { q: 'producir', edif: e, k }); const q = P.cola[e][0]; if (q) q.T = 1e9; }
  let turno = 0; const paso = P.paso.bind(P); P.paso = () => {
    const antes = P.obra[obra]; paso(); if (levantan && P.vivo[obra] && antes < 1) P.obra[obra] = Math.min(0.97, antes + (P.obra[obra] - antes) * 0.06);   // en cámara lenta: nadie espera a que termine
    if (P.n % 280 === 1) { const [x, z] = RONDA[turno++ % RONDA.length]; P.orden(0, { q: 'mover', ids: van, x: c.x + x, z: c.z + z }); }
  };
  for (let i = 0; i < 240; i++) P.paso(); P.eventos.length = 0;                // que ya haya gente en camino
  const mar = alMar(mapa, c); return { P, foco: { x: c.x + 5 + mar[0], z: c.z - 4 + mar[1], dist: 128 + mar[2] }, giro: GIRO };
}
