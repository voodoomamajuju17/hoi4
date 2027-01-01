/**
 * El mando en el mar (plan/AGUA.md, etapa 2): el Astillero, los pesqueros, los campos de mar y cruzar al faro, en El Estrecho. Lo del mapa seco está en panel.mjs y no cambia.
 *   node pruebas/mando/mar.mjs            todo: primero las cuentas en node, después mouse y teclado de verdad en Chromium (si Playwright no está, avisa y hace sólo lo primero)
 *   node pruebas/mando/mar.mjs --rapida   sólo node
 *   TOMAS=/una/carpeta node pruebas/mando/mar.mjs   además deja capturas
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Partida } from '../../src/nucleo/partida.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { arma as mapaDe } from '../../src/nucleo/mapas.js';
import '../../src/nucleo/estratega.js';
import { TIPOS, UNI, EDI, MAR, REC, PUEBLO } from '../../src/nucleo/datos.js';
import { cambia } from '../../src/nucleo/pueblos.js';
import { LEYES } from '../../src/nucleo/propio/index.js';
import { OBRAS, OBRAS_MAR, SACA, teclaDe, da, esBarco, POR } from '../../src/mando/fichas.js';
import { frasea, traba, ociosos, comoSeToma, haceBote, pesca, duraMar, CAMPO } from '../../src/mando/razones.js';
import { obrasDe, sacaDe, teclaEn, verbos, alOtroLado, comoToma } from '../../src/mando/ley.js';
import { Seleccion } from '../../src/mando/seleccion.js';
import { PASOS, pasosDe, MAR0, BOTES, Guia } from '../../src/mando/guia.js';
import { QUIERE } from '../../src/nucleo/agua/flota.js';
import { CONSEJOS } from '../../src/mando/consejos.js';
import { arma as cartelFinal } from '../../src/mando/final.js';

let mal = 0, bien = 0;
const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } };
const igual = (que, a, b) => ve(que, JSON.stringify(a) === JSON.stringify(b), { salio: a, esperaba: b });
const M = mapaDe('estrecho', 1), ASTI = { x: -266, z: -71 }, nueva = (o = {}) => new Partida({ mapa: M, semilla: 3, modo: 'base', ...o }).arranca(), seca = () => new Partida({ mapa: estepa(1), semilla: 3, modo: 'base' }).arranca();
const corre = (P, s) => { for (let k = 0; k < s * 20; k++) { P.paso(); P.eventos.length = 0; } }, rica = (P) => { for (const k of REC) P.eco[0].r[k] += 5000; return P; }, mira = (P, k) => CONSEJOS.find((c) => c.k === k).mira(P, 0);
const sano = (t) => typeof t === 'string' && t.length > 8 && !/undefined|NaN|null|\[object/.test(t);

/* ------------------------------------------------ fichas y teclas */
{
  const T = OBRAS_MAR.map(teclaDe); igual('donde hay mar, el obrero levanta lo de siempre y al final el Astillero', OBRAS_MAR, [...OBRAS, 'astillero']); igual('ninguna letra de lo que se levanta se pisa', new Set(T).size, T.length); igual('el Astillero es Mayús+F y el Pesquero la R', [teclaDe('astillero'), teclaDe('pesq')], ['Mayús+F', 'R']);
  igual('del Astillero salen el Pesquero y los tres de guerra', SACA.astillero, ['pesq', 'esc', 'sub', 'cru']); ve('el Pesquero es un barco y el fusilero no', esBarco('pesq') && !esBarco('fus') && !esBarco('astillero'));
  for (const k of ['astillero', 'pesq']) { const d = da(k, { et: 1, mej: {} }); ve(`la ficha de ${k} dice qué hace y lo explica`, sano(d.hace) && sano(d.mas) && d.hace.length < 26, d); }
  ve('la del Astillero dice la orilla, cruzar y arreglar, con el número de la tabla', new RegExp(`orilla.*cruza el agua sola.*${MAR.cerca}\\sm`).test(da('astillero', { et: 1, mej: {} }).mas), da('astillero', { et: 1, mej: {} }).mas);
  ve('la del Pesquero dice cuánto trae y que son cuatro', new RegExp(`${MAR.carga} por viaje.*cuatro`).test(da('pesq', { et: 1, mej: {} }).mas) && UNI.pesq.tope === 4, da('pesq', { et: 1, mej: {} }).mas);
  const S = seca(), P = nueva(); igual('en la Estepa el obrero no tiene Astillero', obrasDe(S, 0), OBRAS); igual('en El Estrecho sí, al final', obrasDe(P, 0), OBRAS_MAR); igual('y cuesta lo de la tabla', [P.cuesta(0, 'astillero').h, P.cuesta(0, 'pesq').h], [EDI.astillero.$.h, UNI.pesq.$.h]);
}
/* ------------------------------------------------ los «no se puede», en palabras */
{
  const P = rica(nueva()), B = M.bases[0];
  ve('lejos del agua dice orilla', /va en la orilla.*pegado al agua/.test(frasea('orilla', { k: 'astillero' })), frasea('orilla', { k: 'astillero' })); igual('y el núcleo lo dice así', P.cabe(0, 'astillero', B.x + 30, B.z + 20), 'orilla'); igual('en la caleta entra', P.cabe(0, 'astillero', ASTI.x, ASTI.z), '');
  ve('lo que queda del otro lado del agua dice que con un Astillero cruzan', /otro lado del agua.*Astillero/.test(frasea('isla', { k: 'nido' })), frasea('isla', { k: 'nido' }));
  const a = P.crea(0, 'astillero', ASTI.x, ASTI.z); for (let k = 0; k < UNI.pesq.tope; k++) igual(`el pesquero ${k + 1} se encarga`, P.orden(0, { q: 'producir', edif: a, k: 'pesq' }), true);
  const t = traba(P, 0, { q: 'producir', edif: a, k: 'pesq' }); ve('el quinto no: dice que ya son cuatro', t && /cuatro/.test(t.largo) && sano(t.corto) && t.corto.length < 22, t);
  for (const [k, re] of [['sinmuelle', /descargar.*Astillero.*faro/], ['ocupado', /No hay dónde pescar/], ['nada', /no queda nada/]]) ve(`pescar, «${k}»`, re.test(frasea(k, { q: 'pescar' })), frasea(k, { q: 'pescar' }));
  igual('los que no hacen nada, contados', [ociosos(0, 0), ociosos(2, 0), ociosos(0, 1), ociosos(2, 1), ociosos(1, 3)], ['', '2 obreros sin trabajo', 'un pesquero sin trabajo', '2 obreros y un pesquero sin trabajo', '1 obrero y 3 pesqueros sin trabajo']);
}
/* ------------------------------------------------ el otro lado del agua */
{
  const P = nueva(), [granja, , faro] = P.pueblos; igual('el faro queda del otro lado y la granja no', [alOtroLado(P, 0, faro), alOtroLado(P, 1, faro), alOtroLado(P, 0, granja)], [true, true, false]);
  ve('sin Astillero, del faro dice que hace falta', /^Del otro lado del agua: hacé un Astillero y tu tropa cruza sola\. .*Las Naves llegan volando$/.test(comoToma(P, 0, faro)), comoToma(P, 0, faro)); igual('de la granja, lo de siempre', comoToma(P, 0, granja), comoSeToma(2, P.t, false));
  P.crea(0, 'astillero', ASTI.x, ASTI.z); igual('con el Astillero, ese bando ya cruza y el otro no', [alOtroLado(P, 0, faro), alOtroLado(P, 1, faro)], ['cruza', true]); ve('y el rótulo lo dice', /^Del otro lado del agua: tu tropa cruza sola\. /.test(comoToma(P, 0, faro)) && !/Naves|hacé/.test(comoToma(P, 0, faro)), comoToma(P, 0, faro));
  cambia(P, faro, 1); igual('en manos del otro, con qué se rinde', comoToma(P, 0, faro), `Del otro lado del agua: tu tropa cruza sola. ${comoSeToma(1)}`);
  const S = seca(); igual('en la Estepa nada queda del otro lado', S.pueblos.map((p) => alOtroLado(S, 0, p)), S.pueblos.map(() => false));
}
/* ------------------------------------------------ elegir: barcos y tropa no se mezclan */
{
  const P = rica(nueva()), B = M.bases[0], a = P.crea(0, 'astillero', ASTI.x, ASTI.z), f = [0, 1].map((q) => P.crea(0, 'fus', B.x + 20 + q * 3, B.z + 20)), o = P.crea(0, 'obr', B.x + 24, B.z + 24), b = [0, 1, 2].map((q) => P.crea(0, 'pesq', -262 + q * 4, -93)), s = new Seleccion(P, { bando: 0, tipos: TIPOS }); corre(P, 0.1);
  igual('la caja con tropa y barcos se queda con la tropa', (s.caja([...b, ...f, o]), s.lista()), f); igual('con obreros y barcos, con los obreros', (s.caja([...b, o]), s.lista()), [o]); igual('sólo barcos, los barcos', (s.caja(b), [s.lista(), s.soloBarcos]), [b, true]);
  igual('Mayús con un fusilero sobre barcos: no se mezclan, queda el fusilero', (s.pon(b), s.suma([f[0]]), s.lista()), [f[0]]); igual('Mayús con un barco sobre tropa: queda el barco', (s.pon(f), s.suma([b[0]]), s.lista()), [b[0]]);
  igual('doble clic en un pesquero: los pesqueros a la vista', (s.delTipo(b[0], [...b, ...f, o]), s.lista()), b); igual('«todos» es la tropa, sin barcos', (s.todas(), s.lista()), f); igual('y el ejército también', s.ejercito(), f);
  s.pon(f); s.guarda(1); s.pon(b); igual('un grupo de tropa no se engrosa con barcos', [s.engrosa(1), s.grupo(1)], [0, f]); s.guarda(2); igual('el grupo de barcos se llama con su número', (s.pon([]), s.llama(2), s.lista()), b);
  P.orden(0, { q: 'pescar', ids: b }); corre(P, 1); igual('pescando no están libres', [s.libres().length, s.botesLibres().length], [1, 0]); P.orden(0, { q: 'parar', ids: [b[0]] }); corre(P, 0.2); igual('el que se paró cuenta entre los libres, con el obrero', [s.libres().length, s.botesLibres()], [2, [b[0]]]);
  ve('lo que hace cada uno, dicho', /^(Va al|Pesca en el) (pecio|cardumen)/.test(haceBote(P, b[1])) && haceBote(P, b[0]) === 'Sin trabajo', [haceBote(P, b[0]), haceBote(P, b[1])]);
  const E = seca(), se = new Seleccion(E, { bando: 0, tipos: TIPOS }); igual('en la Estepa «libres» son los obreros de siempre', [se.botesLibres().length, se.libres().every((i) => TIPOS[E.tipo[i]] === 'obr')], [0, true]); void a;
}
/* ------------------------------------------------ lo que rinde un pesquero: la cuenta contra el juego */
{
  const P = rica(nueva()), a = P.crea(0, 'astillero', ASTI.x, ASTI.z), b = [0, 1, 2].map((q) => P.crea(0, 'pesq', -262 + q * 4, -93)), pecio = P.mares.findIndex((c) => c.clase === 'pecio' && c.x < 0); corre(P, 0.1); P.orden(0, { q: 'pescar', ids: b, campo: pecio }); corre(P, 30);
  const c = P.mares[pecio], q0 = c.q, dice = pesca(P, 0, c) * 60 * 3; corre(P, 180); const fue = (q0 - c.q) / 3;   // lo que sacaron del campo por minuto entre los tres: lo que entra a la caja es eso, y de la chatarra además juntan los obreros
  ve('la cuenta de pantalla no se aparta más de un cuarto de lo que entra de verdad', Math.abs(dice - fue) < 0.25 * fue, { dice: +dice.toFixed(1), entra: +fue.toFixed(1) }); ve('y lo que le queda al campo, tampoco', Math.abs(duraMar(P, 0, c) - c.q / ((q0 - c.q) / 180)) < 0.3 * duraMar(P, 0, c), [duraMar(P, 0, c), c.q / ((q0 - c.q) / 180)]);
  if (process.argv.includes('--medidas')) console.log(`  un pesquero en el pecio, descargando en el Astillero de la caleta: la pantalla dice ${(dice / 3).toFixed(1)} por minuto y saca ${(fue / 3).toFixed(1)} (3 pesqueros, 3 minutos, una partida)`); void a;
}
/* ------------------------------------------------ la guía y los consejos */
{
  const S = seca(); ve('en un mapa seco la guía es la de siempre, la misma lista', pasosDe(S) === PASOS); igual('y ningún consejo del mar mira nada', ['astillero', 'pesqueros', 'botes', 'cruzar', 'marlejos'].map((k) => mira(rica(S), k)), [null, null, null, null, null]);
  let P = nueva(); corre(P, PUEBLO.abre + 5); const pasos = pasosDe(P), paso = (k) => pasos.find((p) => p.k === k); igual('en El Estrecho son tres más, al final', pasos.map((p) => p.k), [...PASOS.map((p) => p.k), 'astillero', 'pesqueros', 'faro']);
  ve('con sus textos enteros', ['astillero', 'pesqueros', 'faro'].every((k) => [paso(k).t, paso(k).c(P, 0), paso(k).en(P, 0)].every(sano)), ['astillero', 'pesqueros', 'faro'].map((k) => [paso(k).t, paso(k).c(P, 0), paso(k).en(P, 0)])); igual('el del faro lo nombra', paso('faro').t, 'Cruzá al faro');
  igual('el Astillero se pide a la hora en que lo levanta la computadora, y los pesqueros que ella encarga', [paso('astillero').desde, MAR0, BOTES], [QUIERE[2].mar0, QUIERE[2].mar0, QUIERE[2].pesqYa]); ve('y antes de hora dice desde cuándo conviene', /^Conviene desde los \d:\d\d/.test(paso('astillero').pronto(P)), paso('astillero').pronto(P));
  { /* la guía entera: al llegar a la Villa no se despide, espera la hora del mar y lo dice; en la Estepa se despide como siempre */
    const falso = () => { const h = {}; return { dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, querySelector: (q) => (h[q] ??= falso()), firstChild: {} }; }, prueba = (Q) => { let fin = 0; const g = new Guia({ P: Q }, falso(), () => { fin++; }); g.actualiza(1); Q.eco[0].et = 2; g.actualiza(1); const r = [g.toca, !!g.chau, fin]; Q.eco[0].et = 1; return r; };
    igual('en El Estrecho, ya en la Villa y antes de hora: el paso del Astillero, sin despedirse', prueba(nueva()), ['astillero', false, 0]); igual('en la Estepa, en la Villa se despide', prueba(seca()), [null, true, 1]);
  } igual('de entrada no hay nada hecho', ['astillero', 'pesqueros', 'faro'].map((k) => paso(k).listo(P, 0)), [false, false, false]);
  igual('antes de hora, el consejo del Astillero no sale', mira(rica(P), 'astillero'), null); P.t = MAR0 + 1; const ca = mira(P, 'astillero'); ve('a su hora y con plata, sí: dice pescar, cruzar y el faro', ca && /junta.*cruza el agua sola.*al faro/.test(ca.t) && ca.t.length < 190 && sano(ca.va[0]), ca?.t);
  const a = P.crea(0, 'astillero', ASTI.x, ASTI.z); corre(P, 0.1); igual('con el Astillero, ese paso está y el consejo calla', [paso('astillero').listo(P, 0), mira(P, 'astillero')], [true, null]); const cp = mira(P, 'pesqueros'); ve('y sale el de los pesqueros, con lo que trae cada uno', cp && /entran cuatro.*trae unos \d+ de (chatarra|comida) por minuto/.test(cp.t) && cp.t.length < 190, cp?.t);
  P.orden(0, { q: 'producir', edif: a, k: 'pesq' }); P.orden(0, { q: 'producir', edif: a, k: 'pesq' }); igual('con dos encargados el paso ya anda', [paso('pesqueros').listo(P, 0), paso('pesqueros').anda(P, 0), paso('pesqueros').lleva(P, 0)], [false, true, [0, 2]]); corre(P, 60); igual('y cuando salen, está', [paso('pesqueros').listo(P, 0), paso('pesqueros').lleva(P, 0)], [true, [2, 2]]);
  const B = M.bases[0], f = [0, 1].map((q) => P.crea(0, 'fus', B.x + 26 + q * 3, B.z)), faro = P.pueblos[2]; corre(P, 0.1); const cc = mira(P, 'cruzar'); ve('con tropa quieta y el faro vacío, el consejo de cruzar', cc && /cruza el agua sola, y el faro sigue vacío.*A flote va despacio y no tira/.test(cc.t) && cc.x === P.x[faro] && cc.t.length < 190, cc?.t);
  ve('el de los pueblos de este lado no manda a nadie al faro', !/faro/.test(mira(P, 'pueblo')?.t ?? ''), mira(P, 'pueblo')?.t); P.orden(0, { q: 'mover', ids: f, x: P.x[faro] - 9, z: P.z[faro] + 9 }); corre(P, 1); igual('con la tropa en camino, el paso anda y el consejo calla', [paso('faro').anda(P, 0), mira(P, 'cruzar')], [true, null]);
  let mojados = 0; for (let k = 0; k < 20 * 150 && P.bando[faro] === 2; k++) { P.paso(); P.eventos.length = 0; mojados += P.flota[f[0]]; } igual('cruzan a flote y lo toman: el paso está', [P.bando[faro], mojados > 100, paso('faro').listo(P, 0)], [0, true, true]);
  const pes = []; for (let q = 0; q < P.cuantas[0]; q++) if (TIPOS[P.tipo[P.lista[0][q]]] === 'pesq') pes.push(P.lista[0][q]); cambia(P, faro, 1); const nau = P.mares.findIndex((c) => c.clase === 'naufragio' && c.x < 0); P.orden(0, { q: 'pescar', ids: pes, campo: nau }); corre(P, 40);
  const ml = mira(P, 'marlejos'); ve('pescando lejos del Astillero, dice cuánto más traerían con el faro', ml && /pesqueros del naufragio descargan a \d+ m\. Con el faro tuyo.*traen \d+\s% más\. Hoy es del otro/.test(ml.t) && ml.t.length < 190, ml?.t); cambia(P, faro, 0); igual('con el faro propio ya no', mira(P, 'marlejos'), null);
  P.orden(0, { q: 'parar', ids: pes }); corre(P, 0.5); const cb = mira(P, 'botes'); ve('los que quedaron parados, y dónde entran', cb && /Hay 2 pesqueros sin hacer nada, y en el .* queda lugar/.test(cb.t) && /Elegir 2 y ver/.test(cb.va[0]), cb && [cb.t, cb.va[0]]);
  P = nueva(); cambia(P, P.pueblos[2], 1); igual('si el faro ya es del otro, la guía lo dice en vez de pedirlo', pasosDe(P).find((p) => p.k === 'faro').fuera(P, 0), 'El faro ya tiene dueño: se saca a tiros, más adelante');
}
/* ------------------------------------------------ el final: un renglón más, sólo si alguien salió al mar */
{
  const renglon = (P) => (cartelFinal(P, ['EFE', 'ASC'], false).match(/<tr[^>]*><th>En el mar<\/th>.*?<\/tr>/s)?.[0] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const S = seca(); corre(S, 3); igual('en la Estepa el final no nombra el mar', renglon(S), ''); const P = rica(nueva()); corre(P, 3); igual('en El Estrecho, sin pesqueros, tampoco', renglon(P), '');
  const a = P.crea(0, 'astillero', ASTI.x, ASTI.z); corre(P, 0.1); for (let k = 0; k < 3; k++) P.orden(0, { q: 'producir', edif: a, k: 'pesq' }); corre(P, 90); const q = () => { const e = P.eco[0].pescado; return e.c + e.h + e.l; }; igual('con tres pesqueros lo dice, con lo que pescaron, y del otro, que no salió', renglon(P), `En el mar Pescó ${q()} con 3 pesqueros No salió a pescar`); ve('… y lo pescado es lo que descargaron, ni más ni menos', q() > 0 && q() % 20 === 0 && q() <= P.eco[0].juntado.c + P.eco[0].juntado.h + P.eco[0].juntado.l, q());
  P.mata(P.lista[0].slice(0, P.cuantas[0]).find((i) => TIPOS[P.tipo[i]] === 'pesq'), -1, 1); corre(P, 1); igual('y los que le hundieron', renglon(P), `En el mar Pescó ${q()} con 3 pesqueros le hundieron uno No salió a pescar`);
}
/* ------------------------------------------------ con leyes propias: las letras no se pisan y las palabras siguen */
for (const fac of Object.keys(LEYES)) {
  const P = rica(nueva({ bandos: [{ fac }, { fac: fac === 'ASC' ? 'EFE' : 'ASC' }], propio: 1 })), a = P.crea(0, 'astillero', ASTI.x, ASTI.z), O = obrasDe(P, 0), W = verbos(P, 0), V = W.map((v) => v.tecla), T = O.map((k) => teclaEn(P, 0, k)).filter(Boolean), suya = (t) => W.some((v) => v.tecla === t && v.funda && teclaEn(P, 0, v.funda) === t);   // `suya`: el botón que pone ese mismo edificio, como la Aldea
  ve(`${fac}: el obrero tiene el Astillero y del Astillero salen los cuatro barcos`, O.includes('astillero') && sacaDe(P, 0, a).join() === 'pesq,esc,sub,cru', [O, sacaDe(P, 0, a)]); igual(`${fac}: ninguna letra de lo que levanta se repite ni pisa un verbo`, [new Set(T).size, T.filter((t) => V.includes(t) && !suya(t))], [T.length, []]);
  ve(`${fac}: el Pesquero conserva la R, que en el Astillero no pisa nada`, teclaEn(P, 0, 'pesq') === 'R' && !V.includes('R'), [teclaEn(P, 0, 'pesq'), V]); ve(`${fac}: del faro dice el agua con sus palabras o con las de todas`, sano(comoToma(P, 0, P.pueblos[2])), comoToma(P, 0, P.pueblos[2]));
  igual(`${fac}: nada traba el Astillero con plata`, traba(P, 0, { q: 'construir', tipo: 'astillero' }), null);
}

/* ------------------------------------------------ pantalla */
let chromium; if (!process.argv.includes('--rapida')) try { chromium = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright').chromium; } catch { console.log('Sin Playwright: se saltean las pruebas de pantalla.'); }
if (chromium) {
  const { sirve } = await import('./servir.mjs'), web = await sirve({ puerto: 20000 + Math.floor(Math.random() * 40000), sale: (await import('node:os')).tmpdir() + '/rts-mando-mar' }), nav = await chromium.launch(), T = process.env.TOMAS;
  try {
    const p = await nav.newPage({ viewport: { width: 1280, height: 720 } }), errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    const e = (f, a) => p.evaluate(f, a), cuadros = (n = 2) => e((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), n), Mo = p.mouse, K = p.keyboard, toma = (n) => T && p.screenshot({ path: `${T}/mar-${n}.png` });
    const ult = (n = 1) => e((n) => J().ordenes.slice(-n).map(({ t, b, ids, ...o }) => ({ ...o, cuantos: ids?.length })), n), cuantas = () => e(() => J().ordenes.length), cursor = () => e(() => Object.keys(CURSOR).find((k) => CURSOR[k] === J().entrada._c) ?? ''), avisos = () => e(() => [...document.querySelectorAll('.avisos > *')].map((a) => a.textContent.trim())), rotulo = () => e(() => { const r = document.querySelector('.rotulo'); return r.hidden ? '' : r.textContent.trim(); });
    /** Lleva la vista a un punto del mundo y deja el mouse encima; espera a que el rótulo tenga tiempo de salir. */
    const sobre = async (x, z, espera = 0) => { const q = await e(([x, z]) => { const { camara, mapa } = J(); camara.va(x, z, { ya: true, dist: 95 }); camara.actualiza(0); const q = camara.pantalla(x, mapa.alto(x, z), z); return [q.x, q.y]; }, [x, z]); await cuadros(2); await Mo.move(q[0] + 3, q[1] + 3); await Mo.move(q[0], q[1]); await cuadros(2); if (espera) { await p.waitForTimeout(espera); await cuadros(3); } return q; };
    const clic = async (x, z, o) => { const q = await sobre(x, z); await Mo.click(q[0], q[1], o); await cuadros(2); return q; }, der = (x, z, o = {}) => clic(x, z, { button: 'right', ...o }), elige = (ids) => e((ids) => J().seleccion.pon(ids), ids);
    await p.goto(web.url + '?mapa=estrecho'); await p.waitForFunction(() => window.J); await e((ciego) => { window.CIEGO = ciego; window.QUIETOS = 1; J().motor.escalaAuto = false; J().motor.escala = 0.35; }, !T);
    await e(() => { const j = J(); j.hud.ultima = 'partida'; j.hud.aj.guia = 'si'; j.hud.aj.consejos = 'no'; j.hud.cb.alEmpezar({ juego: 'base', modo: 'partida', bando: 'EFE', rival: 'ASC', nivel: 2, ejercito: {} }); }); await p.waitForFunction(() => J().P); await cuadros(3);
    igual('la página abrió El Estrecho', await e(() => [J().P.mapa.clave ?? J().mapa.clave, J().P.mares.length]), ['estrecho', 8]); igual('la guía trae los diez pasos, sin cortarse ni salirse', [await e(() => [...document.querySelectorAll('.guia [data-paso]')].map((b) => b.dataset.paso).slice(6)), await e(() => FUERA())], [['etapa', 'astillero', 'pesqueros', 'faro'], []]); await toma('guia');

    /* el obrero y el Astillero */
    await e(() => { const { P } = J(); Object.assign(P.eco[0].r, { c: 900, h: 900, l: 0 }); }); await K.press('b'); await cuadros(3); igual('B: trece cartas, la última el Astillero con su Mayús+F', await e(() => { const c = [...document.querySelectorAll('.elegido .carta')]; return [c.length, c.at(-1).dataset.k ?? c.at(-1).querySelector('.nom').textContent, c.at(-1).querySelector('kbd').textContent]; }), [13, 'astillero', 'Mayús+F']); igual('y entran en el panel', await e(() => FUERA()), []); await toma('obras');
    await K.press('Shift+F'); await cuadros(2); igual('Mayús+F empieza a ubicarlo', await e(() => [J().entrada.modo, J().entrada.obra.tipo]), ['construir', 'astillero']); ve('y dice que va en la orilla', /^Astillero.*en la orilla/.test(await e(() => document.querySelector('.modo').textContent)), await e(() => document.querySelector('.modo').textContent));
    const B = await e(() => J().mapa.bases[0]); await sobre(B.x + 30, B.z + 22, 500); igual('tierra adentro, rojo y dice por qué', [await e(() => J().entrada.obra.no), /va en la orilla/.test(await rotulo())], ['orilla', true]); let n = await cuantas(); await Mo.down(); await Mo.up(); await cuadros(2); igual('y el clic no da la orden', await cuantas() - n, 0);
    const q = await e(() => { const { P } = J(); for (let r = 0; r < 30; r += 3) for (let a = 0; a < 12; a++) { const x = -266 + r * Math.cos(a * 0.524), z = -71 + r * Math.sin(a * 0.524); if (!P.cabe(0, 'astillero', x, z)) return { x, z }; } }); await sobre(q.x, q.z, 300); igual('en la orilla, verde', await e(() => J().entrada.obra.no), ''); await toma('orilla'); await Mo.down(); await Mo.up(); await cuadros(2);
    igual('y el clic la da', (await ult())[0].q + ' ' + (await ult())[0].tipo, 'construir astillero'); const A = await e(() => { const { P } = J(), a = P.edis[0].find((i) => TIPO(i) === 'astillero'); return { i: a, x: P.x[a], z: P.z[a] }; }); await e((a) => { const j = J(); for (let k = 0; k < 20 * 150 && j.P.obra[a] < 1; k++) { j.P.paso(); for (const ev of j.P.eventos) j.hud.evento(ev); j.P.eventos.length = 0; } for (let k = 0; k < 5; k++) { j.P.paso(); for (const ev of j.P.eventos) j.hud.evento(ev); j.P.eventos.length = 0; } }, A.i); await cuadros(3);   // el obrero camina hasta la caleta y lo levanta
    igual('terminado, ese bando ya cruza', await e(() => [J().P.obra[J().P.edis[0].find((i) => TIPO(i) === 'astillero')] >= 1, J().P.cruza[0]]), [true, 1]); ve('y se avisa', (await avisos()).some((a) => /ya cruza el agua sola/.test(a)), await avisos());

    /* el panel del Astillero */
    await K.press('Escape'); await clic(A.x, A.z); await cuadros(3); igual('un clic lo elige y muestra su panel', await e(() => [document.querySelector('.elegido').dataset.n, document.querySelector('.elegido .carta')?.dataset.k ?? '', document.querySelector('.delmar .cuantos').textContent]), ['edificio', 'pesq', `Pesqueros: 0 de ${UNI.pesq.tope}`]); ve('dice que salen a pescar solos y que arregla', /Salen a pescar solos.*Arregla al barco/.test(await e(() => document.querySelector('.delmar .nota').textContent)), await e(() => document.querySelector('.delmar .nota').textContent));
    n = await cuantas(); for (let k = 0; k < 5; k++) { await K.press('r'); await cuadros(1); } igual('R cinco veces: cuatro encargados', [await e(() => J().P.cola[J().seleccion.edificio].length), (await ult())[0].k], [4, 'pesq']); ve('y el quinto dice por qué no', (await avisos()).some((a) => /cuatro/.test(a)), await avisos()); igual('nada se sale del panel', await e(() => FUERA()), []); await toma('astillero');
    const C = await e(() => J().P.mares.map((c, j) => ({ j, x: c.x, z: c.z, clase: c.clase })).filter((c) => c.x < 0)), card = C.find((c) => c.clase === 'cardumen'), pecio = C.find((c) => c.clase === 'pecio');
    await sobre(card.x, card.z, 600); ve('apoyado en el cardumen, dice qué es y cuánto queda', /^Cardumen: quedan 700 de comida.*0 de 4 pesqueros/.test(await rotulo()), await rotulo()); await Mo.click(...(await sobre(card.x, card.z)), { button: 'right' }); await cuadros(2);
    igual('clic derecho en el cardumen: ahí van a pescar los que salgan', [(await ult())[0], await e((a) => J().P.reune[a], A.i)], [{ q: 'reunion', edif: A.i, x: card.x, z: card.z, campo: -1 }, { x: card.x, z: card.z, campo: -1 }]); ve('y el panel lo dice', await p.waitForFunction(() => /Los que salen van al cardumen/.test(document.querySelector('.delmar .nota')?.textContent ?? ''), null, { timeout: 8000 }).then(() => true, () => false), await e(() => document.querySelector('.delmar .nota')?.textContent));   // el panel se repinta cada tanto, no en cada cuadro
    n = await cuantas(); await der(B.x + 30, B.z + 22); igual('en tierra no: no da la orden y dice que va en el agua', [await cuantas() - n, (await avisos()).some((a) => /va en el agua/.test(a))], [0, true]);

    /* los pesqueros */
    const bo = await e(() => { const { P } = J(), v = [0, 1, 2].map((q) => P.crea(0, 'pesq', -262 + q * 5, -86)); P._listas(); return v.map((i) => ({ i, x: P.x[i], z: P.z[i] })); }); await cuadros(3); await K.press('Escape');
    await clic(bo[0].x, bo[0].z); igual('un clic elige un pesquero, con su panel', await e(() => [J().seleccion.lista().map(TIPO), document.querySelector('.elegido').dataset.n, document.querySelector('.elegido .estado, .elegido .que, .elegido h2')?.textContent.includes('Pesquero') ?? false]), [['pesq'], 'uno', true]); ve('que dice en qué anda y cómo mandarlo', /Sin trabajo/.test(await e(() => document.querySelector('.elegido').textContent)) && /campo de mar: pescar/.test(await e(() => document.querySelector('.elegido').textContent)), await e(() => document.querySelector('.elegido').textContent));
    igual('sus botones: mover, parar y pescar, sin avanzar ni guardia', await e(() => [...document.querySelectorAll('.ordenes button')].map((b) => b.dataset.q ?? b.dataset.a).slice(0, 3)), ['mover', 'parar', 'pescar']);
    { const z = await sobre(bo[0].x, bo[0].z); await Mo.dblclick(z[0], z[1]); await cuadros(3); } igual('doble clic: los tres, y el panel de los pesqueros', await e(() => [J().seleccion.lista().map(TIPO), document.querySelector('.elegido').dataset.n, document.querySelector('.elegido .cab b').textContent, document.querySelectorAll('.elegido .lugar').length]), [['pesq', 'pesq', 'pesq'], 'botes', '3 pesqueros', 3]); igual('que no se sale', await e(() => FUERA()), []); await toma('pesqueros');
    await sobre(pecio.x, pecio.z, 600); igual('sobre el pecio: el anzuelo, y dice que el clic derecho pesca', [await cursor(), /^Pecio: quedan 700 de chatarra.*Clic derecho: pescar/.test(await rotulo())], ['pesca', true]); await Mo.click(...(await sobre(pecio.x, pecio.z)), { button: 'right' }); await cuadros(2); igual('y el clic derecho los manda ahí', (await ult())[0], { q: 'pescar', campo: pecio.j, cuantos: 3 });
    await sobre(B.x + 30, B.z + 22, 300); igual('sobre la tierra, el cursor de «no»', await cursor(), 'nada'); n = await cuantas(); await Mo.click(...(await sobre(B.x + 30, B.z + 22)), { button: 'right' }); await cuadros(2); igual('y el clic no manda nada: un barco no sale del agua', [await cuantas() - n, (await avisos()).some((a) => /no sale del agua/.test(a))], [0, true]);
    await sobre(A.x, A.z, 600); igual('sobre el Astillero: el ancla, y dice que ahí se arreglan', [await cursor(), /van al muelle.*arregla/.test(await rotulo())], ['amarra', true]); await Mo.click(...(await sobre(A.x, A.z)), { button: 'right' }); await cuadros(2); igual('el clic derecho los lleva al muelle', (await ult())[0].q, 'mover');
    await K.press('e'); await cuadros(2); igual('E: a pescar, cada uno a lo suyo', (await ult())[0], { q: 'pescar', cuantos: 3 }); await K.press('s'); await cuadros(2); igual('S los para', (await ult())[0].q, 'parar');
    const agua = await e(() => { const { P } = J(), N = P.mar; for (let z = -100; z > -140; z -= 4) if (N.zona[0][N.celdaDe(-230, z)] === N.mayor[0] && !P.mares.some((c) => Math.hypot(c.x + 230, c.z - z) < c.r + 6)) return { x: -230, z }; }); await sobre(agua.x, agua.z, 300); igual('en el agua abierta, el cursor de mover', await cursor(), 'mover'); await Mo.click(...(await sobre(agua.x, agua.z)), { button: 'right' }); await cuadros(2); igual('y navegan', (await ult())[0].q, 'mover');
    await e(() => { const j = J(); for (let k = 0; k < 30; k++) j.P.paso(); j.P.eventos.length = 0; j.P.orden(0, { q: 'parar', ids: j.seleccion.lista() }); for (let k = 0; k < 4; k++) j.P.paso(); j.P.eventos.length = 0; j.hud._cuentas(); }); await cuadros(3); ve('arriba, los libres cuentan a los pesqueros parados', /3 pesqueros sin trabajo/.test(await e(() => document.querySelector('.libres').getAttribute('aria-label'))), await e(() => document.querySelector('.libres').getAttribute('aria-label')));

    /* un campo de mar, mirado */
    await K.press('Escape'); await clic(pecio.x, pecio.z); igual('un clic en el pecio lo muestra', await e(() => [J().seleccion.mar, document.querySelector('.elegido').dataset.n, document.querySelector('.elegido h2').textContent]), [pecio.j, 'mar', 'Pecio']); ve('con lo que queda, quién pesca y dónde se descarga', /\d+ de 700 de chatarra.*Nadie pesca acá: entran 4 pesqueros.*trae unos.*por minuto.*Se descarga en el Astillero/.test(await e(() => document.querySelector('.elegido').textContent)), await e(() => document.querySelector('.elegido').textContent)); igual('y entra en la pantalla', await e(() => FUERA()), []); await toma('campo'); await K.press('Escape'); igual('Esc lo suelta', await e(() => J().seleccion.mar), -1);

    /* la tropa y el otro lado del agua */
    const F = await e(() => { const { P } = J(), f = P.pueblos[2]; return { i: f, x: P.x[f], z: P.z[f] }; }), tr = await e(() => { const { P } = J(), v = [0, 1, 2].map((q) => P.crea(0, 'fus', -84 + q * 3, -68)); P._listas(); return v; });
    await e(() => { J().P.cruza[0] = 0; }); await elige(tr); await sobre(F.x + 14, F.z + 14, 600); igual('sin saber cruzar, al lado del faro: el cursor de «no» y lo que falta', [await cursor(), await rotulo()], ['nada', 'Del otro lado del agua: hacé un Astillero y tu tropa cruza sola']); n = await cuantas(); await Mo.click(...(await sobre(F.x + 14, F.z + 14)), { button: 'right' }); await cuadros(3);
    ve('y el clic derecho contesta que hace falta un Astillero', (await avisos()).some((a) => a === 'Para cruzar hace falta un Astillero'), await avisos()); await sobre(F.x, F.z, 600); igual('sobre el faro mismo, igual', [await cursor(), /hacé un Astillero y tu tropa cruza sola/.test(await rotulo())], ['nada', true]);
    await e(() => { J().P.cruza[0] = 1; }); await sobre(F.x + 14, F.z + 14, 600); igual('sabiendo cruzar: el cursor de cruzar, y cómo van a flote', [await cursor(), /^Cruzan a flote: van despacio, no tiran/.test(await rotulo())], ['cruza', true]); await Mo.click(...(await sobre(F.x + 14, F.z + 14)), { button: 'right' }); await cuadros(2); igual('y el clic derecho los manda', (await ult())[0].q, 'mover');
    await sobre(F.x, F.z, 600); igual('sobre el faro, la bandera de tomarlo', [await cursor(), /tu tropa cruza sola/.test(await rotulo())], ['bandera', true]); await sobre(-110, -40, 300); igual('de este lado del agua, el cursor de siempre', await cursor(), 'mover');
    { /* un pesquero en el muelle y dos fusileros en la playa de al lado, y una caja que los agarra a los tres */
      const z0 = await e((a) => { const { P, camara, mapa } = J(), N = P.nav, b = [...Array(P.cuantas[0]).keys()].map((q) => P.lista[0][q]).filter((i) => TIPO(i) === 'pesq')[0]; P.orden(0, { q: 'parar', ids: [b] }); const w = { x: P.x[b], z: P.z[b] }; let l = null;
        for (let r = 6; r < 60 && !l; r += 2) for (let t = 0; t < 16 && !l; t++) { const x = w.x + r * Math.cos(t * 0.393), z = w.z + r * Math.sin(t * 0.393), k = N.celdaDe(x, z); if (N.zona[0][k] === N.mayor[0] && !mapa.agua.flota[k]) l = { x, z }; }
        window.EN_CASA = [0, 1].map((q) => P.crea(0, 'fus', l.x + q * 1.5, l.z)); P._listas(); const c = { x: (w.x + l.x) / 2, z: (w.z + l.z) / 2 }, d = Math.hypot(w.x - l.x, w.z - l.z) / 2 + 5; camara.va(c.x, c.z, { ya: true, dist: 95 }); camara.actualiza(0);
        const v = [[-d, -d], [d, -d], [d, d], [-d, d]].map(([dx, dz]) => { const q = camara.pantalla(c.x + dx, mapa.alto(c.x + dx, c.z + dz), c.z + dz); return [q.x, q.y]; }); return [[Math.max(250, Math.min(...v.map((q) => q[0]))), Math.max(70, Math.min(...v.map((q) => q[1])))], [Math.min(1000, Math.max(...v.map((q) => q[0]))), Math.min(520, Math.max(...v.map((q) => q[1])))]]; });
      await cuadros(3); await K.press('Escape'); await Mo.move(...z0[0]); await Mo.down(); await Mo.move((z0[0][0] + z0[1][0]) / 2, (z0[0][1] + z0[1][1]) / 2, { steps: 4 }); await Mo.move(...z0[1], { steps: 4 }); await cuadros(2); await toma('caja'); await Mo.up(); await cuadros(3); }
    ve('una caja con un pesquero y dos fusileros adentro se queda con los fusileros', await e(() => { const s = J().seleccion.lista(); return s.length >= 2 && s.every((i) => TIPO(i) === 'fus') && EN_CASA.every((i) => s.includes(i)); }), await e(() => [J().seleccion.lista().map(TIPO), EN_CASA.map((i) => [Math.round(J().P.x[i]), Math.round(J().P.z[i])])]));
    await K.press('q'); await cuadros(2); igual('Q, todos: la tropa, sin un solo barco', await e(() => [...new Set(J().seleccion.lista().map(TIPO))]), ['fus']);

    /* avisos */
    const dice = async (ev) => { await e((ev) => { const h = J().hud; for (const a of [...J().hud.lista]) J().hud._quita(a); h.evento(ev); }, ev); await cuadros(2); return (await avisos()).join(' | '); };
    ve('aviso: un campo de mar se agotó', /cardumen.*(siguen solos en otro|ya no queda)/i.test(await dice({ q: 'aviso', clase: 'agotado', bando: 0, k: 'c', mar: card.j, x: card.x, z: card.z })), await avisos());
    ve('aviso: un pesquero sin dónde pescar', /pesquero se quedó sin trabajo/.test(await dice({ q: 'aviso', clase: 'sinpesca', bando: 0, id: bo[0].i, x: bo[0].x, z: bo[0].z })), await avisos());
    await e((i) => { const { P } = J(); P.golpeT[i] = P.t; }, bo[1].i); const bx = await e((i) => [J().P.x[i], J().P.z[i]], bo[1].i); ve('aviso: atacan a tus pesqueros', /^Atacan a tus pesqueros$/.test(await dice({ q: 'aviso', clase: 'atacan', bando: 0, x: bx[0], z: bx[1] })), await avisos()); ve('y a la tropa, el de siempre', !/pesqueros/.test(await dice({ q: 'aviso', clase: 'atacan', bando: 0, x: B.x, z: B.z })), await avisos());
    { /* y con el núcleo andando: un campo que se termina, y la alarma de un golpe */
      const paso = (seg) => e((seg) => { const j = J(); for (let k = 0; k < seg * 20; k++) { j.P.paso(); for (const ev of j.P.eventos) j.hud.evento(ev); j.P.eventos.length = 0; } }, seg);
      await e(() => { const j = J(), P = j.P; for (const a of [...J().hud.lista]) J().hud._quita(a); const b = [...Array(P.cuantas[0]).keys()].map((a) => P.lista[0][a]).filter((i) => TIPO(i) === 'pesq'); P.orden(0, { q: 'pescar', ids: b }); }); await paso(25);
      const v = await e(() => { const j = J(), P = j.P, b = [...Array(P.cuantas[0]).keys()].map((a) => P.lista[0][a]).filter((i) => TIPO(i) === 'pesq' && P.oficio[i] === 6), c = P.mares[P.marDe[b[0]]]; c.q = Math.min(c.q, 8); return { n: b.length, clase: c.clase }; }); await paso(30); ve(`el campo donde pescan se termina de verdad, y se avisa`, (await avisos()).some((a) => /Se (agotó|terminó|acabó)/i.test(a) || new RegExp(v.clase, 'i').test(a)), [v, await avisos()]);
      await e(() => { const j = J(), P = j.P; for (const a of [...J().hud.lista]) J().hud._quita(a); const b = [...Array(P.cuantas[0]).keys()].map((a) => P.lista[0][a]).filter((i) => TIPO(i) === 'pesq'); P.avisos[0].atacan = { t: -99, x: 0, z: 0 }; P.golpeT[b[0]] = P.t; P.alarma(0, 'atacan', P.x[b[0]], P.z[b[0]]); for (const ev of P.eventos) j.hud.evento(ev); P.eventos.length = 0; }); await cuadros(2);   // lo que hace combate.js con cada golpe: la hora en `golpeT` y la alarma del núcleo, con su freno
      ve('le pegan a uno, y la alarma del núcleo sale nombrándolos', (await avisos()).some((a) => a === 'Atacan a tus pesqueros'), await avisos());
    }
    ve('aviso: el otro ya cruza', /ya cruza el agua: cuidá la costa/.test(await dice({ q: 'cruza', bando: 1 })), await avisos());
    await e(() => J().hud._cuentas()); ve('arriba, la chatarra explica quién la trae', await e(() => { const j = J(); j.P.orden(0, { q: 'pescar', ids: [...Array(j.P.cuantas[0]).keys()].map((a) => j.P.lista[0][a]).filter((i) => TIPO(i) === 'pesq') }); for (let k = 0; k < 20; k++) j.P.paso(); j.P.eventos.length = 0; j.hud._cuentas(); return /pesqueros? l[ao] traen? del mar/.test(j.hud._explica('r:h') + j.hud._explica('r:c')) && /no ocupan lugar/.test(j.hud._explica('gente')); }), await e(() => [J().hud._explica('r:h'), J().hud._explica('r:c'), J().hud._explica('gente')]));
    igual('y la página no se quejó', errores, []);
  } finally { await nav.close(); web.cierra(); }
}
console.log(mal ? `\n  mando en el mar: ${mal} mal, ${bien} bien` : `  mando en el mar: ${bien} bien`); process.exitCode = mal ? 1 : 0;
