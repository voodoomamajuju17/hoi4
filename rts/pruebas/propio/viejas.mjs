/**
 * Que el juego de siempre siga siendo el de siempre: la huella de cada minuto de 37 partidas, sacada del núcleo de antes de los ganchos y vuelta a sacar con el de ahora.
 *   node pruebas/propio/viejas.mjs [nombres]                        compara contra viejas.json. Sin nombres, las cortas de `todas.mjs`; con `todas`, las 37
 *   node pruebas/propio/viejas.mjs --saca CARPETA todas             las saca de otro rts/ (con su shooter/ al lado: el mapa usa su ruido) y escribe viejas.json. Nunca del código nuevo
 *   --parte 1/2                                                     una de cada dos, para repartirlas en dos procesos · --json ARCHIVO: dónde escribe
 * Cuando el juego de siempre cambia porque se pidió, van a cambiar todas: primero se comprueba que, con lo nuevo apagado (`globalThis.AJ`, los números de antes), dan idénticas, y recién ahí se sacan de nuevo. La última vez: ocupar lugares y apuntar el Cañón (plan/facciones/EDIFICIOS.md; apagado: `{ 'OCUPA.si': 0, 'EDI.canon.ran': 47, 'EDI.canon.arco': 0 }`; y después, que tiren todos los que están adentro: `{ 'EDI.bunker.suyo': 0, 'EDI.caida.suyo': 0, 'EDI.fortin.suyo': 0, 'OCUPA.achica': Infinity }`).
 * La cuenta es la huella de siempre. Con `P.conLey` en 0, `huella()` hace exactamente esa cuenta y en ese orden; lo nuevo se suma sólo en el modo con facciones. Por eso se comparan los números tal cual.
 * Son: 20 de computadora contra computadora (Normal, media hora, con distintas facciones: el núcleo no tiene que enterarse); 10 de `Persona` contra Normal, por la cinta; 5 de dos manos locas que mandan de todo, con cola y sin cola; 2 de la pelea suelta.
 */
import { readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const A = process.argv.slice(2), dato = (k) => { const i = A.indexOf(k); return i < 0 ? null : A.splice(i, 2)[1]; }, SACA = dato('--saca'), PARTE = (dato('--parte') ?? '1/1').split('/').map(Number), JSON_ = dato('--json') ?? new URL('viejas.json', import.meta.url);
const RAIZ = SACA ? pathToFileURL(resolve(SACA) + '/') : new URL('../../', import.meta.url), trae = (f) => import(new URL(f, RAIZ));
const { Partida } = await trae('src/nucleo/partida.js'), { estepa } = await trae('src/nucleo/mapa.js'), { nace, Cinta } = await trae('src/nucleo/repeticion.js'), { Azar } = await trae('src/nucleo/azar.js'), { graba } = await trae('pruebas/persona.mjs'), { T, UNIDADES } = await trae('src/nucleo/datos.js'), { despliega } = await trae('src/despliegue.js'); await trae('src/nucleo/estratega.js');
export const SIGLAS = ['ASC', 'EFE', 'FCU', 'ZJP', 'NRE', 'ZAL', 'NAS', 'SHD', 'APF', 'HSN'], mapas = new Map(), mapa = (s) => mapas.get(s) ?? (mapas.set(s, estepa(s)), mapas.get(s));
const minuto = (P, H) => { P.eventos.length = 0; if (P.n % 1200 === 0) H.push(P.huella()); };

/** Computadora contra computadora, armadas como las arma el juego. */
function solas(s, tope) {
  const M = mapa(1 + (s % 3)), P = nace({ semilla: s * 7919 + 13, bandos: [{ fac: SIGLAS[s % 10] }, { fac: SIGLAS[(s * 3 + 1) % 10] }], nivel: 2, modo: 'base', mapa: M.semilla, marca: 'vieja', cuando: 0 }, { mapa: M }), H = []; P.computadora(0, { nivel: 2 });
  while (P.t < tope && !P.fin) { P.paso(); minuto(P, H); } H.push(P.huella()); return H;
}
/** Una persona de mentira contra la computadora, con la cinta puesta: los guiones de persona.mjs. */
function persona(s, tope) { const H = []; const { P } = graba({ semilla: 30 + s, facs: [SIGLAS[s % 10], SIGLAS[(s + 4) % 10]], hasta: tope, cada: (P) => { if (P.n % 1200 === 0) H.push(P.huella()); } }, { mapa: mapa(1 + (s % 3)), nace, Cinta }); H.push(P.huella()); return H; }

const KE = ['vivienda', 'deposito', 'huerta', 'cuartel', 'nido', 'canon', 'arsenal', 'fabrica', 'pista', 'centro'], KU = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'bes', 'obr', 'obr', 'obr', 'etapa', 'herr', 'armas', 'serie'], REC = ['c', 'h', 'l'];
/** Los dos bandos manejados al voleo: las quince órdenes que hay, con cola y sin cola, y cada tanto plata y refuerzos para que no se frene. */
function locas(s, tope) {
  const M = mapa(1 + (s % 3)), P = new Partida({ mapa: M, semilla: s * 31 + 7, modo: 'base' }).arranca(), A = new Azar(s * 101 + 9), H = [], uno = (L) => L[A.entero(L.length)];
  while (P.t < tope && !P.fin) {
    if (P.n % 2400 === 0) for (const b of [0, 1]) { for (const k of REC) P.eco[b].r[k] += 2500; const B = M.bases[b], x = B.x * 0.7; for (const k of ['fus', 'fus', 'fus', 'fus', 'at', 'at', 'exp', 'tan', 'nav', 'art']) P.crea(b, k, x + A.entre(-15, 15), A.entre(-20, 20), 0); }
    if (P.n % 4 === 0) {
      const b = A.entero(2), L = [...P.lista[b].subarray(0, P.cuantas[b])], O = L.filter((i) => P.tipo[i] === T.obr), Z = L.filter((i) => P.tipo[i] !== T.obr), E = P.edis[b], B = M.bases[b], q = A.num(), cola = A.num() < 0.3, algunos = (V) => V.filter(() => A.num() < 0.4), cerca = A.num() < 0.7, x = cerca ? B.x + A.entre(-70, 70) : A.entre(-280, 280), z = cerca ? B.z + A.entre(-70, 70) : A.entre(-280, 280), otro = [...P.lista[1 - b].subarray(0, P.cuantas[1 - b]), ...P.edis[1 - b], ...P.edis[2]];
      const o = q < 0.16 ? { q: 'construir', ids: algunos(O).slice(0, 3), tipo: uno(KE), x, z, cola } : q < 0.42 ? { q: 'producir', edif: uno(E), k: uno(KU) } : q < 0.54 ? { q: 'juntar', ids: algunos(O), campo: A.entero(P.campos.length), cola } : q < 0.59 ? { q: 'ayudar', ids: algunos(O), blanco: uno(E), cola } : q < 0.62 ? { q: 'cancelar', edif: uno(E), n: A.entero(3) } : q < 0.65 ? { q: 'reunion', edif: uno(E), x, z, campo: A.num() < 0.5 ? A.entero(P.campos.length) : undefined } : q < 0.67 ? { q: 'trueque', de: uno(REC), a: uno(REC) }
        : q < 0.69 ? { q: 'campana', si: A.num() < 0.4 } : q < 0.695 ? { q: 'demoler', edif: uno(E) } : q < 0.72 ? { q: 'mover', ids: algunos(O).slice(0, 4), x, z, cola } : q < 0.87 ? { q: uno(['avanzar', 'mover', 'dispersar', 'guardia', 'parar']), ids: algunos(Z), x, z, cola } : { q: 'atacar', ids: algunos(Z), blanco: uno(otro), cola };
      P.orden(b, o);
    }
    P.paso(); minuto(P, H);
  }
  H.push(P.huella()); return H;
}
/** La pelea suelta, con la computadora del arenero. */
function suelta(s, tope) {
  const M = mapa(1 + s), P = nace({ semilla: s * 77 + 5, bandos: [{ fac: 'ASC' }, { fac: 'EFE' }], nivel: 1 + s, modo: 'arenero', mapa: M.semilla, marca: 'vieja', cuando: 0, ejercito: { fus: 24, at: 8, exp: 4, tan: 6, art: 2, nav: 2 }, tamano: 46 }, { mapa: M, planta: despliega }), A = new Azar(s + 6), H = [];
  while (P.t < tope && !P.fin) { if (P.n % 60 === 0) { const L = [...P.lista[0].subarray(0, P.cuantas[0])].filter(() => A.num() < 0.4); if (L.length) P.orden(0, { q: ['mover', 'avanzar', 'atacar', 'dispersar', 'guardia'][A.entero(5)], ids: L, x: A.entre(-150, 60), z: A.entre(-90, 90), blanco: P.lista[1][0], cola: A.num() < 0.2 }); } P.paso(); P.eventos.length = 0; if (P.n % 200 === 0) H.push(P.huella()); }
  H.push(P.huella()); return H;
}
const CASOS = { ...Object.fromEntries(Array.from({ length: 20 }, (_, k) => [`solas${k + 1}`, () => solas(k + 1, 1800)])), ...Object.fromEntries(Array.from({ length: 10 }, (_, k) => [`persona${k + 1}`, () => persona(k + 1, 1800)])), ...Object.fromEntries(Array.from({ length: 5 }, (_, k) => [`locas${k + 1}`, () => locas(k + 1, 720)])), suelta1: () => suelta(1, 420), suelta2: () => suelta(2, 420), corta1: () => solas(1, 600), corta2: () => persona(1, 480), corta3: () => locas(1, 240), corta4: () => suelta(1, 120) };

const cuales = A.includes('todas') ? Object.keys(CASOS) : A.length ? A : ['corta1', 'corta2', 'corta3', 'corta4'], van = cuales.filter((_, k) => k % PARTE[1] === PARTE[0] - 1);
const hex = (n) => n.toString(16).padStart(8, '0');
if (SACA) { const R = {}; for (const c of van) { const t = performance.now(), H = CASOS[c](); R[c] = H.map(hex).join(' '); console.log(`${c}: ${H.length} huellas, ${((performance.now() - t) / 1000).toFixed(1)} s`); writeFileSync(JSON_, JSON.stringify(R, null, 1) + '\n'); } }
else {
  const V = JSON.parse(readFileSync(JSON_, 'utf8')); let mal = 0;
  for (const c of van) { const H = CASOS[c]().map(hex), W = V[c]?.split(' ') ?? [], k = H.findIndex((h, i) => h !== W[i]), bien = k < 0 && H.length === W.length; if (!bien) { mal++; process.exitCode = 1; } console.log(`${bien ? '  bien ' : '  MAL  '} ${c}: ${bien ? `${H.length} huellas iguales, la última ${H.at(-1)}` : W.length ? `distinta desde la ${k < 0 ? Math.min(H.length, W.length) : k} de ${W.length} (${H[k]} y era ${W[k]})` : 'no está en viejas.json'}`); }
  console.log(mal ? `viejas: ${mal} mal` : `viejas: todo bien`);
}
