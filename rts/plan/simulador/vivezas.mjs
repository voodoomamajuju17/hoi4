/** Las vivezas: ¿alguna rompe el juego? Uso: node vivezas.mjs [semillas] */
import { reparte, linea, CAB } from './batalla.mjs'; const N = +process.argv[2] || 24;
const A3 = { inf: 2, tan: 1 }, A6 = { inf: 2, tan: 2, mot: 1, art: 1 }, A8 = { inf: 3, tan: 2, mot: 1, art: 1, avi: 1 }, D3 = { inf: 2, tan: 1, bun: 1 }, D4 = { inf: 2, tan: 1, art: 1, bun: 1 }, A5 = { inf: 2, tan: 2, mot: 1 }, D5 = { inf: 2, mot: 1, tan: 1, art: 1, bun: 1 }, D6b = { inf: 2, tan: 2, mot: 1, art: 1 }, D6 = { inf: 3, mot: 1, tan: 1, art: 1, bun: 2, aa: 1 };
const pac = { tOla: 540, pide: 9, tope0: 540, demora: 3, cos: 8, plan: ['usina', 'refi', 'cuartel', 'fabrica', 'refi', 'fabrica', 'usina', 'refi', 'radar', 'fabrica'] };
const enc = { plan: ['usina', 'refi', 'cuartel', 'canon', 'nido', 'usina', 'canon', 'canon', 'refi', 'fabrica', 'usina', 'canon', 'canon', 'canon', 'usina', 'canon', 'canon'], quieto: true, demora: 2 };
const C = [
  ['Paciente: 3 contra 6, normal', A3, D6, {}], ['Paciente: 3 contra 6, espera a los 9:00', A3, D6, { A: pac }], ['Paciente: 3 contra 3 y búnker, normal', A3, D3, {}], ['Paciente: 3 contra 3 y búnker, espera', A3, D3, { A: pac }], ['Paciente: 1 contra 3, espera', { inf: 1 }, D3, { A: pac }],
  ['El que defiende sale ya: 6 contra 4', A6, D4, { B: { tOla: 1, contra: false, pide: 0, tope0: 1 } }], ['   normal', A6, D4, {}], ['El que defiende sale ya: 8 contra 6', A8, D6, { B: { tOla: 1, contra: false, pide: 0, tope0: 1 } }], ['   normal', A8, D6, {}],
  ['Encerrado: 6 contra 4', A6, D4, { B: enc }], ['Encerrado: 8 contra 6', A8, D6, { B: enc }],
  ['Escondo lo traído: 6 contra 4', A6, D4, { A: { guarda: true } }], ['Escondo lo traído: 8 contra 6', A8, D6, { A: { guarda: true } }], ...[[A5, D5, '5 contra 5 y búnker'], [A6, D6b, '6 contra 6'], [A8, D6, '8 contra 6']].flatMap(([a, d, t]) => [[`Desgasto con lo fabricado y me retiro a los 8:00: ${t}`, a, d, { ret: 480, A: { guarda: true, tOla: 200, pide: .001 } }], [`   normal: ${t}`, a, d, {}]]),
  ['Sin base: 8 contra 6', A8, D6, { sinPatio: true }], ['Uno de cada tipo: 6 contra 4', { inf: 1, mot: 1, tan: 1, art: 1, avi: 1, uni: 1 }, D4, {}],
];
const R = await reparte(C.map((c) => c.slice(1)), N); console.log(CAB); C.forEach((c, i) => console.log(linea(c[0], R[i])));
