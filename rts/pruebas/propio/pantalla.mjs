/**
 * La pantalla del verbo propio, con la facción de mentira de entra.js puesta sólo acá: mouse y teclado de verdad, en Chromium.
 *   node pruebas/propio/pantalla.mjs                      todo, en 1280×720, que es la más justa: así corre en todas.mjs
 *   node pruebas/propio/pantalla.mjs --medidas            todo, en 1280×720, 1366×768, 1920×1080 y 2560×1440
 *   node pruebas/propio/pantalla.mjs --rapida             sólo lo que se prueba en node: las letras, los textos de los motivos, y que los textos no cambien ni la huella ni la marca
 *   node pruebas/propio/pantalla.mjs --en=1920x1080       sólo el modo, en esa medida
 *   TOMAS=carpeta node pruebas/propio/pantalla.mjs        además deja capturas
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { Partida } from '../../src/nucleo/partida.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { TIPOS, EDI } from '../../src/nucleo/datos.js';
import { Cinta, lee } from '../../src/nucleo/repeticion.js';
import { LEYES } from '../../src/nucleo/propio/index.js';
import { MOTIVOS } from '../../src/nucleo/propio/reglas.js';
import { FACCIONES, LISTA } from '../../src/facciones/index.js';
import { SACA, OBRAS } from '../../src/mando/fichas.js';
import { frasea } from '../../src/mando/razones.js';
import { sacaDe, obrasDe, teclaEn, verbos, pide, LETRAS } from '../../src/mando/ley.js';
import { marca } from '../../tools/marca.mjs';

let mal = 0, bien = 0; const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, igual = (que, a, b) => ve(que, JSON.stringify(a) === JSON.stringify(b), { salio: a, esperaba: b });
const mapa = estepa(1), nueva = (propio, facs = ['EFE', 'ASC']) => { const P = new Partida({ mapa, semilla: 7, bandos: facs.map((fac) => ({ fac })), modo: 'base', propio }); P.arranca(); return P; };

/* ------------------------------------------------ en node */
const FIJAS = 'AMSGXQPOCBZHY';                         // las letras de siempre, con la Y del grupo
/** Todo lo que se puede apretar en el mismo momento, para cada edificio y para los obreros: ninguna letra dos veces. */
function letras(P, b, quien) {
  const V = verbos(P, b).map((v) => v.tecla), ve1 = (de, L) => { const K = [...FIJAS, ...V, ...L.map((k) => teclaEn(P, b, k)).filter(Boolean)], R = K.filter((x, i) => K.indexOf(x) !== i); igual(`${quien}, ${de}: ninguna letra pisa a otra`, R, []); };
  ve1('con obreros', obrasDe(P, b)); for (const k of Object.keys(EDI)) if (TIPOS.includes(k)) { const e = P.crea(b, k, P.mapa.bases[b].x + 40, P.mapa.bases[b].z + 40); P.obra[e] = 1; ve1(`con ${k}`, sacaDe(P, b, e)); P.vivo[e] = 0; P._listas?.(); }
}
{
  const P = nueva(1); igual('con la ley común, los edificios de siempre', obrasDe(P, 0), OBRAS); const Q = nueva(0); igual('sin el modo no hay verbos', verbos(Q, 0), []);
  for (const k of TIPOS) if (EDI[k] && !['pueblo'].includes(k)) { const e = P.crea(0, k, 0, 0); P.obra[e] = 1; igual(`y de ${k} sale lo de siempre`, sacaDe(P, 0, e), SACA[k] ?? []); P.vivo[e] = 0; }
  letras(nueva(1), 0, 'la común');
}
const MARCA = await marca(), ANTES = JSON.stringify(FACCIONES.EFE); const { ley } = await import('./mentira.mjs');
const juega = () => { const P = nueva(1), H = []; for (let i = 0; i < 20 * 240; i++) { P.paso(); if (i % 1200 === 0) H.push(P.huella()); } return H; };
LEYES.EFE = LEYES.ASC = ley; const huella = juega(); await import('./entra.js'); ve('la de prueba suma textos', JSON.stringify(FACCIONES.EFE) !== ANTES); igual('cambiar todos los textos no cambia la huella', juega(), huella); igual('ni la marca de las reglas', await marca(), MARCA);
for (const fac of Object.keys(LEYES).filter((f) => LISTA.includes(f))) {
  const P = nueva(1, [fac, fac === 'ASC' ? 'EFE' : 'ASC']), F_ = FACCIONES[fac], L = verbos(P, 0); letras(P, 0, fac); const no = (m) => frasea(m, { q: 'propio', fac, en: 7 }), DICE = no('esto no existe');
  for (const m of [...MOTIVOS, ...(P.ley[0].motivos ?? [])]) ve(`${fac}: el motivo «${m}» tiene su texto`, no(m) && no(m) !== DICE, no(m)); ve(`${fac}: cada verbo de la pantalla está en la ley`, L.length === [F_.propio?.verbo, ...(F_.propio?.otros ?? [])].filter(Boolean).length, L.map((v) => v.v));
  for (const V of L) ve(`${fac}, ${V.n}: nombre corto, forma que existe y ayuda`, V.n.length <= 12 && ['ya', 'punto', 'linea'].includes(V.forma) && !!V.ayuda, V); ve(`${fac}: cuatro verbos como mucho`, L.length <= LETRAS.length);
  igual(`${fac}: la tarjeta tiene tres líneas`, F_.tarjeta?.length, 3); for (const k of ['arranca', 'gesto', 'propio', 'mal']) for (const t of F_.frases[k] ?? []) ve(`${fac}: la frase entra en 80 letras`, t.length <= 80, t);
}
{ /* lo que arma la pantalla es lo que guarda el núcleo */
  const P = nueva(1), V = verbos(P, 0), W = Array.from(P.lista[0].subarray(0, P.cuantas[0])); igual('los lugares van al cuarto de metro y los que no sirven, afuera', pide(P, 0, V[0], { ids: [...W, 9999], x: 10.13, z: -0.05, x2: 20, z2: 3.9 }), { q: 'propio', v: 'cava', ids: W, x: 10.25, z: 0, x2: 20, z2: 4 }); igual('mantenerlo apretado manda otra clave', [pide(P, 0, V[2]), pide(P, 0, V[2], { largo: true })], [{ q: 'propio', v: 'apura', k: 'ya' }, { q: 'propio', v: 'apura', k: 1 }]);
}

/** El texto de una partida con leyes, como lo guarda el juego: sirve para ver que sin el modo no se abre. */
const TEXTO = (() => { const P = nueva(1), C = new Cinta(P, { semilla: 7, nivel: 2, modo: 'base', mapa: 1, marca: '', cuando: 1, propio: 1, bandos: P.bandos.map(({ fac }) => ({ fac })) }); for (let i = 0; i < 1300; i++) P.paso(); const t = C.texto(); let d; try { d = lee(t); } catch (e) { d = e; } ve('el texto de una partida con leyes se lee, y lo dice', d.cab?.propio === 1, d.que); return t; })();

/* ------------------------------------------------ en el navegador */
let chromium; if (!process.argv.includes('--rapida')) try { chromium = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright').chromium; } catch { console.log('Sin Playwright: se saltean las pruebas de mouse y teclado.'); }
const SALE = process.env.TOMAS, UNA = process.argv.find((a) => a.startsWith('--en='))?.slice(5), MEDIDAS = (UNA ? [UNA] : process.argv.includes('--medidas') ? ['1280x720', '1366x768', '1920x1080', '2560x1440'] : ['1280x720']).map((m) => m.split('x').map(Number)); if (SALE) mkdirSync(SALE, { recursive: true });

async function abre(nav, url, [W, H], errores) {
  const p = await (await nav.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  // los avisos que salieron, anotados al salir: uno dura unos segundos, y con la máquina cargada el primer cuadro puede llegar cuando ya se fue
  await p.addInitScript(() => { globalThis.ANOTA = []; new MutationObserver((L) => { for (const m of L) if (m.target.classList?.contains('avisos')) for (const e of m.addedNodes) ANOTA.push(e.textContent); }).observe(document, { childList: true, subtree: true }); });
  await p.addInitScript(() => { try { for (const [k, v] of Object.entries({ calidad: 'baja', bando: 'EFE', rival: 'ASC', borde: 'no' })) localStorage.setItem('mag2100.rts.' + k, v); } catch { /* sin guardar */ } }); await p.goto(url); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); return p;
}
/** Empieza, saca a la computadora, y anota cada orden propia que manda la persona. */
async function empieza(p, plata = 900) {
  await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto);
  await p.evaluate((n) => {
    arenero.motor.escalaAuto = false; arenero.motor.escala = 0.4; arenero.motor._sucio = true; const P = arenero.j.P, va = P.orden; P.ias.length = 0; for (const b of [0, 1]) Object.assign(P.eco[b].r, { c: n, h: n, l: n });
    globalThis.O = []; P.orden = function (b, o) { const r = va.call(P, b, o); if (o.q === 'propio' && b === 0) O.push({ v: o.v, k: o.k, ids: o.ids?.length, x: o.x, z: o.z, x2: o.x2, z2: o.z2, blanco: o.blanco, si: r !== false, no: r === false ? P.no : '' }); return r; };
    globalThis.OBR = () => Array.from(P.lista[0].subarray(0, P.cuantas[0])).filter((i) => arenero.TIPOS[P.tipo[i]] === 'obr' && !P.fuera[i]); globalThis.CUARTEL = () => { let e = P.edis[0].find((i) => arenero.TIPOS[P.tipo[i]] === 'cuartel'); if (e === undefined) { const B = arenero.mapa.bases[0]; e = P.crea(0, 'cuartel', B.x, B.z + 70); P.obra[e] = 1; P._listas(); } return e; }; globalThis.elige = (L) => { arenero.j.seleccion.pon(L); }; globalThis.saca = () => O.splice(0);
    /** Un lugar de la pantalla que es campo pelado y donde ese verbo se puede. `dx`: metros hasta la otra punta. */
    globalThis.sitio = (v, dx = 0) => {
      const c = arenero.camara, V = arenero.j.entrada.propio.L.find((q) => q.v === v), q4 = (n) => Math.round(n * 4) / 4 || 0, libre = (s) => document.elementFromPoint(s.x, s.y)?.id === 'campo'; for (let y = 0.2; y < 0.8; y += 0.03) for (let x = 0.15; x < 0.85; x += 0.03) {
        const px = Math.round(innerWidth * x), py = Math.round(innerHeight * y), s = c.suelo(px, py); if (!s || !libre({ x: px, y: py }) || arenero.j.entrada.bajo(px, py) >= 0) continue; const f = c.pantalla(s.x + dx, 0, s.z), f2 = { x: Math.round(f.x), y: Math.round(f.y) }; if (dx && (!libre(f2) || f2.x < 20 || f2.y < 60)) continue; const g = dx ? c.suelo(f2.x, f2.y) : null;
        if (P.puede(0, { q: 'propio', v, ids: OBR(), x: q4(s.x), z: q4(s.z), ...(g ? { x2: q4(g.x), z2: q4(g.z) } : {}) }) === '') return { x: px, y: py, a: f2 };
      } return null;
    };
  }, plata);
}
const cuadro = (p, n = 2) => p.evaluate((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), n);
const modo = (p) => p.evaluate(() => arenero.j.entrada.modo), saca = (p) => p.evaluate(() => saca()), caja = (p, s) => p.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && r.width ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, s);
const pisa = (a, b) => a && b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1, VERBO = (q) => `.verbo [data-verbo=${q}]`;

async function conModo(nav, web, M) {
  const [W, H] = M, a = `${W}×${H}: `, errores = [], p = await abre(nav, web.url + '?propio=1', M, errores), foto = async (n) => { if (SALE) await p.screenshot({ path: `${SALE}/${W}-${n}.png` }); };
  /* el inicio */
  igual(a + 'en el inicio se elige con qué reglas, y arranca en las de cada una', await p.$$eval('[data-op=propio] button', (L) => L.map((b) => [b.textContent, b.getAttribute('aria-checked')])), [['Las de cada una', 'true'], ['Iguales para todas', 'false']]); igual(a + 'y la tarjeta de la facción, en tres líneas', await p.locator('.tarjeta-fac li').count(), 3);
  { const h = await caja(p, '.velo[data-v=inicio] .hoja'), b = await caja(p, '.velo[data-v=inicio] [data-a=prueba]'); ve(a + 'el inicio entra entero', h && b && b[3] <= H, [h, b]); } await foto('inicio');
  await p.click('[data-op=propio] [data-v="0"]'); ve(a + 'con las iguales, el inicio dice lo de siempre', await p.isVisible('[data-v=inicio] .reglas') && !(await p.isVisible('.tarjeta-fac'))); await p.click('[data-op=propio] [data-v="1"]'); ve(a + 'y se puede volver', await p.isVisible('.tarjeta-fac'));
  await empieza(p); igual(a + 'la partida va con las leyes', await p.evaluate(() => arenero.j.P.conLey), 1); await cuadro(p, 4);
  /* al empezar */
  ve(a + 'arriba, lo que falta de tregua', /^tregua 2:\d\d$/.test(await p.getAttribute('.hora', 'data-abren')), await p.getAttribute('.hora', 'data-abren')); { const S = await p.evaluate(() => ANOTA); ve(a + 'y lo dice un aviso', S.some((t) => t.includes('Tregua: hasta las 2:30')), S); } igual(a + 'la radio saluda, con quien la dice', await p.textContent('.dice'), 'El puesto Cuadrillas listas. A cavar.'); ve(a + 'sin guía ni consejos', !(await p.isVisible('.guia')) && !(await p.isVisible('.consejo')));
  await p.evaluate(() => { for (const x of arenero.hud.lista) x.e.style.transition = ''; }); await foto('arranca');
  await p.keyboard.press('p'); await p.evaluate(() => { arenero.hud.lista.forEach((a) => a.e.remove()); arenero.hud.lista.length = 0; });   // en pausa se manda igual, y nada se mueve mientras se mide
  /* el lugar del botón: siempre el mismo, sin tapar nada */
  const lugares = []; for (const [n, L] of [['nada', '[]'], ['obreros', 'OBR()'], ['el Centro', '[arenero.j.P.edis[0].find((e) => arenero.TIPOS[arenero.j.P.tipo[e]] === "centro")]'], ['un Cuartel', '[CUARTEL()]']]) {
    await p.evaluate((L) => elige((0, eval)(L)), L); await cuadro(p, 14); const v = await caja(p, '.verbo'); lugares.push(await caja(p, VERBO('propio'))); ve(`${a}el botón entra en la pantalla, con ${n}`, v && v[0] >= 0 && v[1] >= 0 && v[2] <= W && v[3] <= H, v); for (const s of ['.ordenes', '.elegido', '.grupos', '.mandos', '.radar', '.cuenta', '.arriba']) ve(`${a}y no pisa ${s}, con ${n}`, !pisa(v, await caja(p, s)), [v, await caja(p, s)]); await foto(`con-${n.replace(' ', '-')}`);
    ve(`${a}y adentro del panel nada se sale ni se encima, con ${n}`, await p.evaluate(() => { const R = (e) => e.getBoundingClientRect(), E = document.querySelector('.elegido'), t = E.querySelector('.trueque'); return [...E.querySelectorAll('.carta')].every((c) => R(c).right <= R(E).right && R(c).top >= R(E).top && (!t || R(c).right <= R(t).left)); }));
  }
  ve(a + 'el botón de la W está siempre en el mismo lugar', lugares.every((l) => JSON.stringify(l) === JSON.stringify(lugares[0])), lugares); { const [c, m, d] = [await caja(p, '.cuenta'), await caja(p, '.arriba'), await caja(p, '.mandos')]; ve(a + 'la barra de arriba no se pisa con el contador puesto', !pisa(c, m) && !pisa(m, d) && d[2] <= W, [c, m, d]); }
  { const T_ = await p.$$eval('.verbo button', (L) => L.map((b) => [...b.querySelectorAll('span,small')].every((s) => s.scrollWidth <= s.clientWidth + 1 && s.getBoundingClientRect().right <= b.getBoundingClientRect().right + 1))); ve(a + 'los textos del botón entran', T_.every(Boolean), T_); }
  /* sin nadie que sirva */
  await p.evaluate(() => elige([])); await saca(p); await p.mouse.move(W / 2, H * 0.3); await p.keyboard.press('w'); await cuadro(p); igual(a + 'sin obreros la W no apunta: dice por qué', [await modo(p), (await saca(p)).length, (await p.textContent('.avisos')).includes('Nadie de los elegidos sabe hacer eso')], [null, 0, true]);
  ve(a + 'y el botón ya lo decía', (await p.getAttribute(VERBO('propio'), 'aria-disabled')) === 'true' && (await p.textContent(VERBO('propio') + ' small')) === 'Elegí obreros', await p.textContent(VERBO('propio')));
  /* línea: con la tecla y con el botón */
  for (const con of ['tecla', 'boton']) {
    await p.evaluate(() => elige(OBR())); await p.mouse.move(W / 2, 4); await saca(p); if (con === 'tecla') await p.keyboard.press('w'); else await p.click(VERBO('propio')); await cuadro(p); igual(`${a}línea, con ${con}: apunta`, await modo(p), 'propio');
    await cuadro(p, 14); igual(`${a}y el botón queda apretado`, await p.getAttribute(VERBO('propio'), 'aria-pressed'), 'true'); const S = await p.evaluate(() => sitio('cava', 24)); ve(`${a}hay dónde trazar`, !!S); if (!S) return;
    await p.mouse.move(S.x, S.y); await cuadro(p); await p.mouse.down(); await p.mouse.move((S.x + S.a.x) / 2, (S.y + S.a.y) / 2, { steps: 4 }); await p.mouse.move(S.a.x, S.a.y, { steps: 4 }); await cuadro(p);
    const m = await p.evaluate(() => { const v = arenero.j.entrada.propio, g = arenero.j.propio.apunta; return { no: v.no, corta: g?.corta, largo: Math.round(Math.hypot(g.o.x2 - g.o.x, g.o.z2 - g.o.z)), o: { ...v.o }, puede: arenero.j.P.puede(0, v.o), izq: arenero.j.entrada.izq, sel: arenero.j.seleccion.n, texto: document.querySelector('.rotulo').textContent, cartel: document.querySelector('.modo').textContent }; });
    ve(`${a}línea, con ${con}: el fantasma dice lo mismo que el núcleo`, m.no === '' && m.puede === '' && m.corta === false && Math.abs(m.largo - 24) <= 3, m); igual(`${a}al lado del cursor, el largo`, m.texto, `${m.largo} m`); ve(`${a}y sin abrir la caja de elegir`, !m.izq && m.sel > 0, m); ve(`${a}abajo, cómo se hace`, m.cartel.startsWith('Cavar Apretá en una punta, arrastrá y soltá en la otra.'), m.cartel); igual(`${a}arrastrando no se manda nada`, await saca(p), []); await foto(`linea-${con}`);
    await p.mouse.up(); await cuadro(p); const o = await saca(p); ve(`${a}línea, con ${con}: al soltar, una sola orden, y es la que mostraba`, o.length === 1 && o[0].si && ['x', 'z', 'x2', 'z2'].every((k) => o[0][k] === m.o[k]) && o[0].ids === m.sel, [o, m.o]); igual(`${a}y vuelve a lo de siempre`, await modo(p), null);
  }
  { /* cancelar, el trazo corto, Mayús y la cámara */
    const S = await p.evaluate(() => { elige(OBR()); return sitio('cava', 24); }), traza = async () => { await p.keyboard.press('w'); await p.mouse.move(S.x, S.y); await cuadro(p); await p.mouse.down(); await p.mouse.move(S.a.x, S.a.y, { steps: 3 }); await cuadro(p); }; await saca(p);
    await traza(); await p.keyboard.press('Escape'); await cuadro(p); igual(a + 'Esc a mitad del trazo lo cancela', [await modo(p), await p.evaluate(() => arenero.j.propio.apunta)], [null, null]); await p.mouse.up(); await cuadro(p); igual(a + 'y al soltar no sale nada ni se pierde lo elegido', [(await saca(p)).length, await p.evaluate(() => arenero.j.seleccion.n > 0)], [0, true]);
    await traza(); await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); await cuadro(p); igual(a + 'el clic derecho también', await modo(p), null); await p.mouse.up(); await cuadro(p); igual(a + 'sin mandar nada', await saca(p), []);
    await p.keyboard.press('w'); await p.keyboard.press('w'); await cuadro(p); igual(a + 'apretar de nuevo la W lo suelta', await modo(p), null);
    await p.keyboard.press('w'); await p.mouse.move(S.x, S.y); await cuadro(p); await p.mouse.down(); await p.mouse.up(); await cuadro(p); igual(a + 'un clic sin arrastrar no manda nada y queda en la mano', [await saca(p), await modo(p)], [[], 'propio']);
    const f0 = await p.evaluate(() => [arenero.camara.foco.x, arenero.camara.foco.z]); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(350); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(300); const f1 = await p.evaluate(() => [arenero.camara.foco.x, arenero.camara.foco.z]); ve(a + 'apuntando, la cámara se mueve con las flechas', Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) > 2, [f0, f1]); igual(a + 'y sigue apuntando', await modo(p), 'propio');
    await p.mouse.move(W * 0.4, H * 0.3); await p.mouse.down({ button: 'middle' }); await p.mouse.move(W * 0.5, H * 0.4, { steps: 4 }); await p.mouse.up({ button: 'middle' }); await p.waitForTimeout(300); const f2 = await p.evaluate(() => [arenero.camara.foco.x, arenero.camara.foco.z]); ve(a + 'y con el botón del medio', Math.hypot(f2[0] - f1[0], f2[1] - f1[1]) > 2, [f1, f2]); igual(a + 'sin mandar nada', [await saca(p), await modo(p)], [[], 'propio']);
    const S2 = await p.evaluate(() => sitio('cava', 24)); if (S2) { await p.keyboard.down('Shift'); await p.mouse.move(S2.x, S2.y); await cuadro(p); await p.mouse.down(); await p.mouse.move(S2.a.x, S2.a.y, { steps: 3 }); await p.mouse.up(); await cuadro(p); await p.keyboard.up('Shift'); igual(a + 'con Mayús queda para otro', [(await saca(p)).length, await modo(p)], [1, 'propio']); } else ve(a + 'hay dónde trazar con la cámara corrida', false); await p.keyboard.press('Escape');
  }
  /* punto */
  for (const con of ['tecla', 'boton']) {
    await p.evaluate(() => { const B = arenero.mapa.bases[0]; arenero.camara.va(B.x, B.z, { ya: true }); elige(OBR()); }); await cuadro(p, 3); if (con === 'tecla') await p.keyboard.press('j'); else await p.click(VERBO('propio1')); const S = await p.evaluate(() => sitio('planta')); ve(`${a}hay dónde plantar`, !!S); if (!S) return;
    await p.mouse.move(S.x, S.y); await cuadro(p, 3); const m = await p.evaluate(() => ({ no: arenero.j.entrada.propio.no, fan: arenero.j.edificios.fan?.tipo, gris: arenero.j.propio.gris.mano.count, texto: document.querySelector('.rotulo').textContent })); igual(`${a}punto, con ${con}: el fantasma es el edificio`, m, { no: '', fan: TIPOS.indexOf('monte'), gris: 1, texto: '20 de comida' }); await foto(`punto-${con}`);
    await p.mouse.click(S.x, S.y); await cuadro(p); const o = await saca(p); ve(`${a}punto, con ${con}: un clic, una orden, y se cierra`, o.length === 1 && o[0].si && o[0].v === 'planta' && (await modo(p)) === null && !(await p.evaluate(() => arenero.j.edificios.fan)), o);
  }
  { /* donde no se puede: cerca de la base del otro */
    await p.evaluate(() => { const B = arenero.mapa.bases[1]; arenero.camara.va(B.x * 0.62, B.z * 0.62, { ya: true, dist: 150 }); elige(OBR()); }); await cuadro(p, 3); await p.keyboard.press('j'); const q = await p.evaluate(() => { const B = arenero.mapa.bases[1], d = Math.hypot(B.x, B.z), s = arenero.camara.pantalla(B.x - (B.x / d) * 95, 0, B.z - (B.z / d) * 95); return [Math.round(s.x), Math.round(s.y)]; });
    await p.mouse.move(...q); await cuadro(p, 3); const m = await p.evaluate(() => ({ no: arenero.j.entrada.propio.no, cursor: arenero.j.entrada.canvas.style.cursor, rojo: document.querySelector('.rotulo').classList.contains('mal'), texto: document.querySelector('.rotulo').textContent, cerca: arenero.j.propio.cerca })); await foto('no-se-puede');
    ve(a + 'cerca de su base: cursor tachado, en rojo y con el motivo de la facción', m.no === 'circulo' && m.rojo && m.texto === 'Ahí no se cava: queda muy cerca de su base' && m.cursor.length > 10, m); igual(a + 'y el círculo pintado', m.cerca, 110); await p.mouse.click(...q); await cuadro(p); const o = await saca(p); ve(a + 'el clic no hace nada, lo dice, y queda en la mano', o.every((x) => !x.si) && (await modo(p)) === 'propio' && (await p.textContent('.avisos')).includes('Ahí no se cava'), o); await p.keyboard.press('Escape'); await cuadro(p, 3); igual(a + 'sin apuntar, no hay círculo', await p.evaluate(() => arenero.j.propio.cerca), 0);
  }
  /* ya: tecla, botón y apretado */
  await p.evaluate(() => { const B = arenero.mapa.bases[0]; arenero.camara.va(B.x, B.z, { ya: true, dist: 95 }); elige([]); }); await cuadro(p, 3); await p.keyboard.press('l'); await cuadro(p); igual(a + 'ya, con la tecla y sin nadie elegido: sale al apretar', (await saca(p)).map((o) => [o.v, o.k, o.si]), [['apura', 'ya', true]]);
  await cuadro(p, 14); { const s = await p.textContent(VERBO('propio2') + ' small'); ve(a + 'y el botón muestra en cuánto se puede de nuevo', /^0:(4|5)\d$/.test(s), s); } await foto('espera'); await p.keyboard.press('l'); await cuadro(p); { const t = await p.textContent('.avisos'); ve(a + 'apretarlo antes contesta en cuántos segundos', /En \d+ s/.test(t), t); } await saca(p);
  const otra = () => p.evaluate(() => { arenero.j.P.propio[0].turbo = 0; }); await otra(); await p.click(VERBO('propio2')); await cuadro(p); igual(a + 'ya, con el botón', (await saca(p)).map((o) => [o.v, o.k, o.si]), [['apura', 'ya', true]]);
  for (const con of ['tecla', 'boton']) { await otra(); if (con === 'tecla') await p.keyboard.down('l'); else { const r = await caja(p, VERBO('propio2')); await p.mouse.move((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); await p.mouse.down(); } await p.waitForTimeout(700); if (con === 'boton') await foto('anillo'); igual(`${a}mantenido con ${con}: todavía no salió`, await saca(p), []); await p.waitForFunction(() => O.length, null, { timeout: 15000 }); if (con === 'tecla') await p.keyboard.up('l'); else await p.mouse.up(); await cuadro(p); igual(`${a}y al llenarse el anillo sale lo otro, una vez`, (await saca(p)).map((o) => [o.k, o.si]), [[1, true]]); }
  await otra(); await p.keyboard.down('l'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.keyboard.up('l'); await cuadro(p); igual(a + 'Esc también corta el apretado', await saca(p), []);
  /* el precio que se toca */
  { await cuadro(p, 3); const r = await caja(p, '.precio'); ve(a + 'el cartelito con precio está en el campo', !!r && (await p.textContent('.precio')).includes('Apurar'), r); if (r) { await p.mouse.click((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); await cuadro(p); igual(a + 'y tocarlo manda la orden', (await saca(p)).map((o) => [o.v, o.k, o.si]), [['apura', 'ya', true]]); } }
  /* clic derecho que es un verbo, y las letras de siempre */
  { const q = await p.evaluate(() => { const P = arenero.j.P, e = P.edis[0].find((i) => arenero.TIPOS[P.tipo[i]] === 'templo'); if (e === undefined) return null; const W = OBR().sort((a, b) => Math.hypot(P.x[a] - P.x[e], P.z[a] - P.z[e]) - Math.hypot(P.x[b] - P.x[e], P.z[b] - P.z[e])).slice(0, 1); arenero.camara.va(P.x[e], P.z[e], { ya: true, dist: 80 }); elige(W); const s = arenero.camara.pantalla(P.x[e], arenero.mapa.alto(P.x[e], P.z[e]) + 5, P.z[e]); return { e, x: Math.round(s.x), y: Math.round(s.y) }; }); ve(a + 'hay un Templo', !!q);
    if (q) { await cuadro(p, 3); await p.mouse.move(q.x, q.y); await cuadro(p, 3); const t = await p.textContent('.rotulo'); await foto('clic-derecho'); await p.mouse.click(q.x, q.y, { button: 'right' }); await cuadro(p); const o = await saca(p); ve(a + 'clic derecho en lo nuestro: avisa qué va a hacer y manda el verbo', t === 'Que se suban' && o.length === 1 && o[0].v === 'sube' && o[0].blanco === q.e && o[0].si, [t, o]); } }
  await p.evaluate(() => { const s = arenero.j.seleccion; for (let n = 1; n < 10; n++) s.grupos[n]?.clear?.(); elige(OBR().slice(0, 2)); }); await p.keyboard.press('y'); await cuadro(p); igual(a + 'la Y hace un grupo', await p.evaluate(() => arenero.j.seleccion.cualGrupo()), 1); await cuadro(p, 14); igual(a + 'y el botón de abajo lo dice', await p.evaluate(() => { elige(OBR().slice(0, 1)); return null; }), null);
  /* lo gris, con tamaño y elegible */
  { const L = await p.evaluate(() => { const P = arenero.j.P, B = arenero.mapa.bases[0], s = B.x < 0 ? 1 : -1, X = B.x + s * 78, Z = B.z + 10, L = []; ['age', 'car', 'bar', 'arp'].forEach((k, i) => L.push([k, P.crea(0, k, X + (i % 2) * 16, Z + (i >> 1) * 16)])); ['monte', 'cuba', 'campamento', 'colonia', 'templo', 'andamio', 'aldea'].forEach((k, i) => { const e = P.crea(0, k, X + 40 + (i % 3) * 26, Z - 26 + ((i / 3) | 0) * 26); P.obra[e] = 1; L.push([k, e]); }); P._listas(); arenero.corre(0.1); return L; });
    for (const [k, i] of L) { const s = await p.evaluate(([k, i]) => { const P = arenero.j.P, ed = arenero.j.P.edis[0].includes(i); arenero.camara.va(P.x[i], P.z[i], { ya: true, dist: 80 }); arenero.corre(0.05); elige([]); const y = arenero.mapa.alto(P.x[i], P.z[i]) + arenero.j.propio.gris.alto(i) * 0.6, s = arenero.camara.pantalla(P.x[i], y, P.z[i]); return { x: Math.round(s.x), y: Math.round(s.y), alto: arenero.j.propio.gris.alto(i), n: arenero.j.propio.gris.malla.count, ed }; }, [k, i]); await p.mouse.click(s.x, s.y); await p.waitForTimeout(330); await cuadro(p); const si = await p.evaluate((i) => arenero.j.seleccion.ids.has(i), i); ve(`${a}${k} se ve en gris, con su alto, y se elige con un clic`, si && s.alto > 0.2 && s.n > 3, [s, si, await p.textContent('.elegido')]); }
    await p.evaluate((L) => { const P = arenero.j.P; arenero.camara.va(P.x[L[5][1]], P.z[L[5][1]] + 6, { ya: true, dist: 130 }); elige(L.slice(0, 4).map(([, i]) => i)); }, L); await cuadro(p, 14); await foto('gris'); { const v = await caja(p, '.verbo'), e = await caja(p, '.elegido'); ve(a + 'con tropa elegida, el panel no pisa el botón', !pisa(v, e), [v, e]); } }
  /* los malos momentos y los avisos: con el juego andando */
  await p.evaluate(() => { const P = arenero.j.P, B = P.mapa.bases; P.mal[0].length = P.mal[1].length = 0; for (const b of [0, 1]) P.propio[b].turbo = P.t + 19; for (const b of [0, 1]) { for (const k of ['flojera', 'uno', 'dos']) P.ponMal(b, k, k === 'uno' ? 0 : P.t + 40, B[b].x, B[b].z); } P.di(0, 'ronda', 0, B[0].x, B[0].z, { n: 3 }); arenero.corre(0.1); }); await cuadro(p, 14);
  { const M = await p.$$eval('.malo', (L) => L.map((b) => [b.className, b.textContent])); ve(a + 'una franja por mal momento, los míos primero, cada una con su reloj si lo tiene', M.length === 6 && M.slice(0, 3).every((m) => m[0].includes('mio')) && M.slice(3).every((m) => m[0].includes('suyo')) && /0:\d\d/.test(M[0][1]) && !/\d:\d\d/.test(M[1][1]), M); ve(a + 'y el aviso propio, con su número', (await p.textContent('.avisos')).includes('Cobraste la ronda: van 3 legiones'), await p.textContent('.avisos')); ve(a + 'el contador se pone en rojo', await p.locator('.rec.suya.mal').count() >= 1); await foto('males');
    await p.evaluate(() => { const P = arenero.j.P; Object.assign(P.eco[0].r, { c: 1250, h: 2480, l: 1100 }); }); await cuadro(p, 14); await foto('todo'); const x0 = await p.evaluate(() => arenero.camara.foco.x); await p.click('.malo.suyo'); await p.waitForTimeout(700); const x1 = await p.evaluate(() => [arenero.camara.foco.x, arenero.mapa.bases[1].x]); ve(a + 'tocar la franja lleva al lugar', Math.abs(x1[0] - x1[1]) < 25, [x0, x1]); }
  igual(a + 'los que tienen ley, con contador', await p.locator('.rec.suya,.costado>.delotro').count(), 2); { const [c, m, d] = [await caja(p, '.cuenta'), await caja(p, '.arriba'), await caja(p, '.mandos')]; ve(a + 'y con todos los números largos, la barra de arriba tampoco se pisa', !pisa(c, m) && !pisa(m, d) && d[2] <= W, [c, m, d]); }
  /* la ayuda, y que al salir no quede nada */
  await p.keyboard.press('F1'); { const K = await p.$$eval('[data-v=teclas] tr', (L) => L.map((r) => [...r.querySelectorAll('td')].map((d) => d.textContent).join('|'))); ve(a + 'la ayuda dice la W del verbo y la Y del grupo', K.includes('W|Cavar: tres obreros abren una zanja de punta a punta') && K.includes('Y|hace un grupo con lo elegido') && !K.includes('W|hace un grupo con lo elegido'), K.slice(0, 14)); const h = await caja(p, '[data-v=teclas] .hoja'); ve(a + 'y entra', h[1] >= 0 && h[3] <= H, h); } await foto('teclas'); await p.keyboard.press('Escape');
  await p.evaluate(() => { arenero.hud.inicio(); }); await cuadro(p, 3); igual(a + 'al volver al inicio no queda nada', await p.evaluate(() => [document.querySelectorAll('.verbo,.males,.precios,.rec.suya,.delotro,.malo,.precio').length, document.querySelector('.hud').classList.contains('conley'), [...document.querySelectorAll('[data-v=teclas] tr')].some((r) => r.textContent.startsWith('W') && r.textContent.includes('grupo'))]), [0, false, true]);
  if (W === MEDIDAS[0][0]) {   // mirarla después: se ve el botón, pero no manda
    await p.click('[data-op=propio] [data-v="1"]'); await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && arenero.repite.cinta && !arenero.hud.abierto);
    const t = await p.evaluate(() => { const P = arenero.j.P, B = P.mapa.bases[0], s = B.x < 0 ? 1 : -1; arenero.corre(8); globalThis.SALIO = P.orden(0, { q: 'propio', v: 'cava', ids: Array.from(P.lista[0].subarray(0, P.cuantas[0])), x: B.x + s * 14, z: B.z + 14, x2: B.x + s * 30, z2: B.z + 14 }) !== false; arenero.corre(40); return SALIO && arenero.repite.cinta.texto(); }); ve(a + 'una partida con leyes se graba', !!t); await p.evaluate(() => arenero.hud.inicio());
    await p.evaluate((t) => { arenero.repite.mira(t); }, t); await p.waitForFunction(() => arenero.repite.V && arenero.j?.P.conLey && !arenero.hud.abierto).catch(async (e) => { throw new Error('no se abrió: ' + await p.evaluate(() => [...document.querySelectorAll('.velo:not([hidden])')].map((v) => v.textContent.slice(0, 200)).join())); }); await cuadro(p, 20); ve(a + 'la repetición de una partida con leyes se mira acá', await p.isVisible('.verbo')); const v = await caja(p, '.verbo'), c = await caja(p, '.cinta'); ve(a + 'y el botón no pisa la barra', !pisa(v, c), [v, c]);
    const n = await p.evaluate(() => arenero.j.P.ordenes?.length ?? 0); await p.keyboard.press('l'); await cuadro(p); await p.click('.verbo [data-verbo=propio2]'); await cuadro(p); igual(a + 'ahí no manda', [await modo(p), (await p.textContent('.avisos')).includes('se mira, no se manda'), await p.evaluate(() => arenero.j.P.ordenes?.length ?? 0)], [null, true, n]); await p.waitForFunction(() => arenero.j.P.t > 9, null, { timeout: 60000 }); await cuadro(p, 3); ve(a + 'y cada verbo se nombra al pasar', (await p.textContent('.avisos')).includes('Cavar'), await p.textContent('.avisos')); await foto('repeticion'); await p.evaluate(() => { arenero.repite.sale?.(); arenero.hud.inicio(); }); await cuadro(p, 3);
  }
  /* iguales para todas: con la página abierta igual, es el juego de siempre */
  await p.click('[data-op=propio] [data-v="0"]'); await empieza(p); await cuadro(p, 3); igual(a + '«Iguales para todas» no prende nada', await p.evaluate(() => [arenero.j.P.conLey, arenero.j.propio, arenero.hud.propio, document.querySelectorAll('.verbo').length]), [0, null, null, 0]);
  igual(a + 'la página no se quejó', errores, []); await p.context().close();
}

/** Sin `?propio=1`, aunque la facción tenga ley, textos y vista: el juego de siempre. */
async function sinModo(nav, web) {
  const errores = [], p = await abre(nav, web.url, [1280, 720], errores), a = 'sin el modo: '; igual(a + 'el inicio no lo nombra', await p.evaluate(() => [document.querySelectorAll('[data-op=propio],.tarjeta-fac').length, /Las de cada una/.test(document.body.textContent), 'propio' in arenero.hud.op]), [0, false, false]); await empieza(p); await cuadro(p, 14);
  igual(a + 'nada en la pantalla', await p.evaluate(() => [arenero.j.P.conLey, arenero.j.propio, arenero.j.entrada.propio, arenero.hud.propio, document.querySelectorAll('.verbo,.males,.precios,.rec.suya').length, document.querySelector('.hud').classList.contains('conley')]), [0, null, null, null, 0, false]);
  igual(a + 'los botones de siempre, en su orden y con sus letras', await p.$$eval('.ordenes button', (L) => L.map((b) => b.dataset.q + ' ' + (b.querySelector('kbd')?.textContent ?? ''))), ['construir B', 'obrero O', 'centro C', 'campana Z', 'todas Q', 'aviso Espacio', 'ejercito Inicio', 'pausa P']);
  const TECLAS = ['Clic', 'Arrastrar', 'Doble clicCtrl + clic', 'Mayús + clic', 'Q', 'W', '1…9', 'Mayús + 1…9', 'Ctrl + 1…9']; igual(a + 'la ayuda, letra por letra', (await p.$$eval('[data-v=teclas] tr', (L) => L.map((r) => r.cells[0].textContent.replace(/\s+/g, ' ').trim()))).slice(0, 9).map((t) => t.replace(/ o /g, '')), TECLAS); ve(a + 'y la W es el grupo', await p.$$eval('[data-v=teclas] tr', (L) => L.some((r) => r.cells[0].textContent === 'W' && r.cells[1].textContent === 'hace un grupo con lo elegido')));
  await p.evaluate(() => elige(OBR())); await cuadro(p, 14); ve(a + 'el botón de grupo dice W', /\+ Grupo W/.test(await p.textContent('.grupos'))); for (const t of ['y', 'j', 'l']) await p.keyboard.press(t); await cuadro(p); igual(a + 'la Y, la J y la L no hacen nada', [await modo(p), await p.evaluate(() => arenero.j.seleccion.cualGrupo()), await saca(p)], [null, -1, []]); await p.keyboard.press('w'); await cuadro(p); igual(a + 'la W hace un grupo', await p.evaluate(() => arenero.j.seleccion.cualGrupo()), 1);
  ve(a + 'arriba no dice tregua', !/tregua/.test((await p.getAttribute('.hora', 'data-abren')) ?? '')); igual(a + 'una orden propia no entra', await p.evaluate(() => arenero.j.P.orden(0, { q: 'propio', v: 'apura', k: 'ya' })), false);
  /* un texto de una partida con leyes no la abre */
  await p.evaluate(() => arenero.hud.inicio()); await p.evaluate((t) => arenero.repite.mira(t), TEXTO); await cuadro(p, 3); ve(a + 'el texto de una partida con leyes no la abre', !(await p.evaluate(() => arenero.repite.V)) && (await p.evaluate(() => [...document.querySelectorAll('.velo:not([hidden])')].some((v) => v.textContent.startsWith('De otra versión')))), await p.evaluate(() => [...document.querySelectorAll('.velo:not([hidden])')].map((v) => v.textContent.slice(0, 90))));
  igual(a + 'la página no se quejó', errores, []); await p.context().close();
}

/** Con el principal y dos más, el de la W es el grande; y sin ninguno, no hay botón y la W sigue haciendo grupos. */
async function otras(nav, web, M) {
  const a = `${M.join('×')}: `, e = []; let p = await abre(nav, web.url + '?propio=1#dos', M, e); await empieza(p); await p.keyboard.press('p'); await p.evaluate(() => elige(OBR())); await cuadro(p, 14);
  const g = await caja(p, VERBO('propio')), o = await caja(p, VERBO('propio1')), v = await caja(p, '.verbo'), b = await caja(p, '.ordenes'); ve(a + 'con tres verbos, el de la W es el doble de ancho, contra el borde', g[2] - g[0] > 1.9 * (o[2] - o[0]) && g[0] > o[2] && Math.abs(v[0] - b[0]) <= 1 && v[2] === b[2], [g, o, v, b]); if (SALE) await p.screenshot({ path: `${SALE}/${M[0]}-tres-verbos.png` });
  await p.evaluate(() => elige([])); await cuadro(p, 14); const no = await p.evaluate(() => { const s = document.querySelector('.verbo .grande small'); return [s.textContent, s.scrollWidth <= s.clientWidth + 1]; }); igual(a + 'y dice qué le falta, entero', no, ['Elegí obreros', true]); await p.click(VERBO('propio'), { force: true }); await cuadro(p); igual(a + 'apretado así no apunta', await modo(p), null);
  await p.evaluate(() => elige(OBR())); await p.keyboard.press('v'); await p.mouse.move(M[0] / 2, M[1] * 0.3); await cuadro(p, 3); igual(a + 'ubicando un edificio también se ve el círculo de su casa', await p.evaluate(() => [arenero.j.entrada.obra?.tipo, arenero.j.propio.cerca]), ['vivienda', 110]); await p.keyboard.press('Escape'); igual(a + 'sin quejas', e, []); await p.context().close();
  p = await abre(nav, web.url + '?propio=1#sin', M, e); await empieza(p); await p.evaluate(() => elige(OBR())); await cuadro(p, 14); const texto = await p.textContent('.grupos'); await p.keyboard.press('w'); await cuadro(p); igual(a + 'sin verbos no hay botón, y la W hace un grupo', [await p.locator('.verbo').count(), await p.evaluate(() => arenero.j.seleccion.cualGrupo()), /W/.test(texto)], [0, 1, true]); await p.evaluate(() => { arenero.corre(30); arenero.j.P.pierde(1); arenero.corre(12); }); await p.waitForSelector('[data-v=final]:not([hidden])'); ve(a + 'al final sale el cartel de siempre', /Ganaste|Victoria|ganaste/i.test(await p.textContent('[data-v=final]')), (await p.textContent('[data-v=final]')).slice(0, 200)); if (SALE) await p.screenshot({ path: `${SALE}/${M[0]}-final.png` }); igual(a + 'tampoco se queja', e, []); await p.context().close();
}

if (chromium) {
  const { sirve } = await import('../mando/servir.mjs'), web = await sirve({ pagina: 'pruebas/propio/pagina.js', sale: (process.env.TMPDIR ?? '/tmp') + '/rts-propio' }), nav = await chromium.launch(), t0 = performance.now();
  try { if (!UNA) await sinModo(nav, web); await otras(nav, web, MEDIDAS[0]); for (const M of MEDIDAS) await conModo(nav, web, M); } finally { await nav.close(); web.cierra(); } console.log(`navegador: ${Math.round((performance.now() - t0) / 1000)} s`);
}
console.log(mal ? `pantalla del verbo propio: ${mal} mal, ${bien} bien` : `pantalla del verbo propio: ${bien} bien`); process.exitCode = mal ? 1 : 0;
