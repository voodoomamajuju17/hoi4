/**
 * Estados de una partida con base para mirar y probar la pantalla: cada uno deja la partida (la de verdad) como si hubieran pasado minutos, y dice qué elegir.
 * Tocan los arreglos por adentro a propósito: acá no se prueba el juego, se prueba lo que se ve.
 */
import { TIPOS, UNI, EDI, T, LADO } from '../../src/nucleo/datos.js';
import { funda } from '../../src/nucleo/edificios.js';
import { poblacion } from '../../src/nucleo/economia.js';
import { cambia } from '../../src/nucleo/pueblos.js';

const rico = (P, c = 9999, h = 9999, l = 9999, b = 0) => Object.assign(P.eco[b].r, { c, h, l });
const de = (P, k, b = 0) => P.edis[b].filter((i) => TIPOS[P.tipo[i]] === k), gente = (P, k, b = 0) => { const v = []; for (let a = 0; a < P.cuantas[b]; a++) if (TIPOS[P.tipo[P.lista[b][a]]] === k) v.push(P.lista[b][a]); return v; };
/** Pone un edificio cerca del Centro, donde quepa. */
export function pone(P, k, b = 0, listo = true) {
  const c = P.mapa.bases[b]; for (let r = 24; r < 64; r += 6) for (let a = 0; a < 12; a++) { const x = c.x + Math.sin(a * 0.524 + b * 3.14) * r, z = c.z + Math.cos(a * 0.524) * r; if (P.cabe(b, k, x, z) === '') return funda(P, b, k, x, z, listo); }
  return -1;
}
const tropa = (P, b, o, x, z) => { let n = 0; for (const k in o) for (let i = 0; i < o[k]; i++, n++) P.crea(b, k, x + (n % 8) * 5 - 18, z + ((n / 8) | 0) * 7, 0); poblacion(P); };
const obreros = (P, b, n) => { const c = P.mapa.bases[b]; for (let i = 0; i < n; i++) P.crea(b, 'obr', c.x + 16 + (i % 4) * 2, c.z + 14 + ((i / 4) | 0) * 2, 0); poblacion(P); };
const enc = (P, e, k, t = 0) => { P.orden(0, { q: 'producir', edif: e, k }); const q = P.cola[e].at(-1); if (q && t) q.t = q.T * t; };

/** El lugar de esa clase que está más cerca de la casa de cada uno, y gente adentro. */
const sitio = (P, k, b = 0) => P.sitios.filter((i) => TIPOS[P.tipo[i]] === k).sort((i, j) => Math.abs(P.x[i] - P.mapa.bases[b].x) - Math.abs(P.x[j] - P.mapa.bases[b].x))[0];
const mete = (P, b, o, e) => { const ids = []; for (const k in o) for (let i = 0; i < o[k]; i++) ids.push(P.crea(b, k, P.x[e] + (b ? 1 : -1) * 12, P.z[e] + ids.length * 2 - 5, 0)); poblacion(P); P.orden(b, { q: 'ocupar', ids, blanco: e }); for (let i = 0; i < 200; i++) P.paso(); };

export const ESTADOS = {
  arranque: () => [],
  obrero: (P) => gente(P, 'obr').slice(0, 1),
  obreros: (P) => gente(P, 'obr').slice(0, 4),
  obreros_pobre: (P) => { rico(P, 12, 34, 5); return gente(P, 'obr'); },
  obreros_ricos: (P) => { rico(P, 12345, 23456, 34567); P.eco[0].et = 4; P.paso(); obreros(P, 0, 3); return gente(P, 'obr'); },
  centro: (P) => { rico(P, 640, 420, 130); const e = de(P, 'centro')[0]; enc(P, e, 'obr', 0.4); enc(P, e, 'obr'); enc(P, e, 'obr'); return [e]; },
  centro_pobre: (P) => { rico(P, 20, 0, 0); return de(P, 'centro'); },
  centro_etapa: (P) => { rico(P, 25000, 18750, 12600); const e = de(P, 'centro')[0]; for (let i = 0; i < 2; i++) pone(P, 'vivienda'); P.eco[0].et = 3; enc(P, e, 'etapa', 0.55); for (let i = 0; i < 4; i++) enc(P, e, 'obr'); return [e]; },
  centro_tope: (P) => { rico(P); P.eco[0].et = 4; return de(P, 'centro'); },
  sin_lugar: (P) => { rico(P); obreros(P, 0, 6); const e = de(P, 'centro')[0]; return [e]; },
  espera: (P) => { rico(P); const e = de(P, 'centro')[0]; for (let i = 0; i < 3; i++) enc(P, e, 'obr'); obreros(P, 0, 6); for (const q of P.cola[e]) q.va = false; return [e]; },
  cuartel: (P) => { rico(P, 230, 95, 20); const e = pone(P, 'cuartel'); pone(P, 'vivienda'); enc(P, e, 'fus', 0.7); return [e]; },
  cuarteles: (P) => { rico(P); P.eco[0].et = 2; for (let i = 0; i < 3; i++) pone(P, 'vivienda'); const v = [pone(P, 'cuartel'), pone(P, 'cuartel'), pone(P, 'cuartel')]; enc(P, v[0], 'fus', 0.3); enc(P, v[0], 'at'); enc(P, v[1], 'exp', 0.8); return v; },
  fabrica: (P) => { rico(P, 900, 700, 90); P.eco[0].et = 3; const e = pone(P, 'fabrica'); for (let i = 0; i < 3; i++) pone(P, 'vivienda'); return [e]; },
  fabrica_llena: (P) => { rico(P, 60000, 60000, 60000); P.eco[0].et = 4; const e = pone(P, 'fabrica'); for (let i = 0; i < 6; i++) pone(P, 'vivienda'); enc(P, e, 'bes', 0.2); for (let i = 0; i < 4; i++) enc(P, e, i % 2 ? 'tan' : 'art'); return [e]; },
  arsenal: (P) => { rico(P, 480, 2000, 20); P.eco[0].et = 2; return [pone(P, 'arsenal')]; },
  arsenal_hecho: (P) => { rico(P); P.eco[0].et = 4; Object.assign(P.eco[0].mej, { armas: 3, serie: 1 }); return [pone(P, 'arsenal')]; },
  deposito: (P) => { rico(P, 330, 330, 0); const e = pone(P, 'deposito'); enc(P, e, 'herr', 0.5); return [e]; },
  pista: (P) => { rico(P); P.eco[0].et = 3; return [pone(P, 'pista')]; },
  vivienda: (P) => [pone(P, 'vivienda')],
  huerta: (P) => { const e = pone(P, 'huerta'); P.orden(0, { q: 'juntar', ids: gente(P, 'obr').slice(0, 1), campo: P.campos.findIndex((c) => c.huerta === e) }); return [e]; },
  huerta_poca: (P) => { rico(P, 40, 20, 0); const e = pone(P, 'huerta'), j = P.campos.findIndex((c) => c.huerta === e); P.campos[j].q = 74; P.orden(0, { q: 'juntar', ids: gente(P, 'obr').slice(0, 3), campo: j }); return [e]; },
  huerta_seca: (P) => { rico(P, 40, 20, 0); const e = pone(P, 'huerta'), c = P.campos.find((c) => c.huerta === e); Object.assign(c, { q: 1, seca: 1 }); P.orden(0, { q: 'juntar', ids: gente(P, 'obr').slice(0, 3), campo: P.campos.indexOf(c) }); return [e]; },
  dos_centros: (P) => { rico(P); P.eco[0].et = 2; pone(P, 'centro'); P.paso(); return gente(P, 'obr'); },
  tope_gente: (P) => { rico(P); P.eco[0].et = 2; for (let i = 0; i < 6; i++) pone(P, 'vivienda'); obreros(P, 0, P.eco[0].cupo - P.eco[0].pob); P.paso(); const e = de(P, 'centro')[0]; enc(P, e, 'obr'); for (const q of P.cola[e]) q.va = false; return [e]; },
  deposito_lleno: (P) => { rico(P, 330, 330, 0); const e = pone(P, 'deposito'); P.gente[e] = 3; return [e]; },
  naves: (P) => { P.t = 700; P.crea(1, 'nav', P.mapa.bases[0].x + 46, P.mapa.bases[0].z - 6, 0); tropa(P, 0, { tan: 3, art: 2 }, P.mapa.bases[0].x + 40, P.mapa.bases[0].z + 12); return ['tan', 'art'].flatMap((k) => gente(P, k)); },
  nido: (P) => { const e = pone(P, 'nido'); P.hp[e] *= 0.4; return [e]; },
  obra: (P) => { rico(P, 330, 900, 100); const e = pone(P, 'fabrica', 0, false); P.obra[e] = 0.46; P.hp[e] = P.hpMax[e] * 0.5; return [e]; },
  todo: (P) => { rico(P); P.eco[0].et = 4; for (const k of ['cuartel', 'fabrica', 'arsenal', 'pista', 'huerta', 'huerta', 'vivienda', 'deposito', 'vivienda', 'nido', 'canon']) pone(P, k); return de(P, 'cuartel'); },
  tropa: (P) => { tropa(P, 0, { fus: 14, at: 6, exp: 3, tan: 4 }, P.mapa.bases[0].x + 40, P.mapa.bases[0].z); return ['fus', 'at', 'exp', 'tan'].flatMap((k) => gente(P, k)); },
  tropa_toda: (P) => { tropa(P, 0, { fus: 14, at: 6, exp: 3, tan: 4, art: 3, nav: 2, bes: 1 }, P.mapa.bases[0].x + 40, P.mapa.bases[0].z); return [...['fus', 'at', 'exp', 'tan', 'art', 'nav', 'bes', 'obr'].flatMap((k) => gente(P, k))]; },
  bestia: (P) => { tropa(P, 0, { bes: 1 }, P.mapa.bases[0].x + 40, P.mapa.bases[0].z); return gente(P, 'bes'); },
  pueblo_vacio: (P) => { tropa(P, 0, { fus: 3 }, P.x[P.pueblos[0]] + 14, P.z[P.pueblos[0]] + 12); for (let i = 0; i < 80; i++) P.paso(); return { mira: P.pueblos[0] }; },
  pueblo_mio: (P) => { cambia(P, P.pueblos[0], 0); return [P.pueblos[0]]; },
  pueblo_ajeno: (P) => { cambia(P, P.pueblos[4], 1); return { mira: P.pueblos[4] }; },
  ajeno: (P) => ({ mira: de(P, 'centro', 1)[0] }),
  lugar_vacio: (P) => ({ mira: sitio(P, 'casona') }),
  casa: (P) => { const e = sitio(P, 'casona'); mete(P, 0, { fus: 2, at: 1 }, e); return [e]; },
  bunker: (P) => { const e = sitio(P, 'bunker'); mete(P, 0, { fus: 2 }, e); return [e]; },
  trinchera: (P) => { const e = sitio(P, 'trinchera'); mete(P, 0, { fus: 5, at: 2 }, e); return [e]; },
  nave_caida: (P) => { const e = sitio(P, 'caida'); mete(P, 0, { at: 1 }, e); return [e]; },
  fortaleza_ajena: (P) => { const e = sitio(P, 'fortin'); mete(P, 1, { fus: 4 }, e); return { mira: e }; },
  canon: (P) => [pone(P, 'canon')],
  dominio: (P) => { for (const p of P.pueblos) cambia(P, p, 0); P.n = 14000; P.t = 700; P.eco[0].dom = 100; return []; },
  dominio_mal: (P) => { for (const p of P.pueblos) cambia(P, p, 1); P.n = 22000; P.t = 1100; P.eco[1].dom = 540; return []; },
};
/** Una partida entera inventada, para la pantalla del final: `minutos` de historia de los dos y sus cuentas. */
export function vivida(P, minutos = 24, gana = 0, por = 'centro') {
  for (const b of [0, 1]) {
    const e = P.eco[b], k = b ? 0.82 : 1; e.historia = []; let j = 0; const n = minutos * 6;
    for (let i = 1; i <= n; i++) { const t = i * 10, u = i / n, o = Math.round(Math.min(26 * k, 6 + i * (b ? 0.16 : 0.2)) - (u > 0.8 && b ? (u - 0.8) * 60 : 0)), tr = Math.max(0, Math.round((b ? 30 : 26) * Math.min(1, u * 1.6) * (0.75 + 0.25 * Math.sin(u * 19 + b * 2)) - (b && u > 0.85 ? (u - 0.85) * 140 : 0))); j += Math.max(1, o) * 6.6 * (1 + 0.15 * (u > 0.25) + 0.15 * (u > 0.55)) * (0.9 + 0.1 * Math.sin(i * 0.7 + b)); e.historia.push({ t, juntado: Math.round(j), obreros: Math.max(0, o), tropa: tr, valor: tr * 150, et: u < 0.24 + b * 0.05 ? 1 : u < 0.55 + b * 0.08 ? 2 : u < 0.86 || b ? 3 : 4, pueblos: b ? 1 : 3 }); }
    Object.assign(e, { juntado: { c: Math.round(j * 0.45), h: Math.round(j * 0.42), l: Math.round(j * 0.13) }, hechas: { obr: 22 - b * 3, fus: 41, at: 18, exp: 7, tan: 9 - b * 2, art: 3, vivienda: 5, cuartel: 2, fabrica: 1, deposito: 3, huerta: 4, arsenal: 1 }, perdidas: { obr: 3 + b * 9, fus: 27 + b * 9, at: 11, tan: 4 + b * 2, vivienda: b * 4, cuartel: b * 2, centro: b }, roto: 13450 - b * 4200 }); e.et = b ? 3 : 4;
  }
  P.t = minutos * 60 + 23; P.fin = { gana, por };
}
export { T, UNI, EDI, LADO, rico, de, gente, obreros, tropa };
