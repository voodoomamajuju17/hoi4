import { MAPA } from '../../../../../shooter/src/mundo/mapa.js';
export const ZONAS = {
  atn: ['Atlántico Norte', 'nyc bor gro esc edi lon dub gal ber blt'],
  car: ['Caribe', 'ant bog lla nyc tex mex'],
  atm: ['Atlántico Medio', 'ant nyc his dub gal mgb sah lag nor'],
  ats: ['Atlántico Sur', 'nor spa bue pat mag lag con cab'],
  med: ['Mediterráneo', 'his mgb gal rom blc ana nil'],
  ara: ['Mar de Arabia', 'nil cue cab ara per ind dec'],
  ben: ['Bengala', 'dec gan sin jav aus'],
  chi: ['Mares del Sur', 'sin ich can fil jav kyu'],
  pan: ['Pacífico Norte', 'tok kyu hok cor pek sib yuk oes'],
  pas: ['Pacífico Sur', 'oes mex bog cus stg mag aus'],
};
export const PASO = [['atn', 'atm'], ['atm', 'car'], ['atm', 'ats'], ['atm', 'med'], ['ats', 'ara'], ['ara', 'ben'], ['ben', 'chi'], ['chi', 'pan'], ['pan', 'pas'], ['ben', 'pas'], ['ats', 'pas', 'mag'], ['med', 'ara', 'nil'], ['car', 'pas', 'bog']];
export const Z = Object.fromEntries(Object.entries(ZONAS).map(([k, [n, l]]) => [k, new Set(l.split(' '))]));
export const zonasDe = (r) => Object.keys(Z).filter((z) => Z[z].has(r));
if (process.argv[1].endsWith('zonas.mjs')) {
  const D = Object.fromEntries(MAPA.map((m) => [m.id, m]));
  for (const z in Z) for (const r of Z[z]) if (!D[r]) console.log('no existe', r);
  let mal = 0; for (const m of MAPA) for (const x of m.m) if (m.id < x && !zonasDe(m.id).some((z) => Z[z].has(x))) { mal++; console.log('paso sin zona', m.id, x); }
  const costa = MAPA.filter((m) => zonasDe(m.id).length); console.log('de costa', costa.length, 'adentro', MAPA.filter((m) => !zonasDe(m.id).length).map((m) => m.id).join(' '), 'pasos mal', mal, 'en dos zonas', costa.filter((m) => zonasDe(m.id).length > 1).map((m) => m.id).join(' '));
  const V = {}; for (const [a, b] of PASO) { (V[a] ??= []).push(b); (V[b] ??= []).push(a); } let max = 0, sum = 0, n = 0; for (const a in Z) { const d = { [a]: 0 }, q = [a]; while (q.length) { const k = q.shift(); for (const x of V[k]) if (d[x] == null) { d[x] = d[k] + 1; q.push(x); } } for (const x in d) { max = Math.max(max, d[x]); sum += d[x]; n++; } } console.log('más lejos', max, 'media', (sum / (n - 10)).toFixed(1));
  const F = {}; for (const m of MAPA) (F[m.de ?? 'ANA'] ??= []).push(m); for (const f in F) console.log(f, F[f].length, 'costa', F[f].filter((m) => zonasDe(m.id).length).length, 'g+i+c', F[f].reduce((s, m) => s + m.g + m.i + m.c, 0), 'capital', F[f][0].id, zonasDe(F[f][0].id).join('/'));
}
