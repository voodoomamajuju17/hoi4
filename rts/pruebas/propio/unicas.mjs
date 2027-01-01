/**
 * La unidad que no tiene nadie más, en la pantalla de verdad y con la ley de verdad, facción por facción: la línea del inicio, el botón con su tecla y su traba, encargarla con la U, y verla en el campo de los dos lados, con su nombre y sin quejas de la página.
 *   node pruebas/propio/unicas.mjs [EFE NRE …]        esas; sin nada, las diez
 *   TOMAS=carpeta node pruebas/propio/unicas.mjs      además deja capturas
 */
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { tmpdir } from 'node:os';
import { UNICAS, UNI } from '../../src/nucleo/datos.js'; import { LEYES } from '../../src/nucleo/propio/index.js'; import { FACCIONES, LISTA } from '../../src/facciones/index.js';
let mal = 0, bien = 0; const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } }, igual = (que, a, b) => ve(que, JSON.stringify(a) === JSON.stringify(b), { salio: a, esperaba: b });
let chromium; try { chromium = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright').chromium; } catch { console.log('Sin Playwright: se saltea.'); process.exit(0); }
const SALE = process.env.TOMAS, pide = process.argv.slice(2).filter((k) => LISTA.includes(k)), SON = pide.length ? pide : LISTA, suya = (f) => UNICAS.find((k) => LEYES[f].suyas[k]); if (SALE) mkdirSync(SALE, { recursive: true });
const { sirve } = await import('../mando/servir.mjs'), web = await sirve({ pagina: 'src/main.js', sale: tmpdir() + '/rts-unicas' }), nav = await chromium.launch(), cuadro = (p, n = 4) => p.evaluate((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), n);
try {
  for (const f of SON) {
    const otra = LISTA[(LISTA.indexOf(f) + 1) % LISTA.length], k = suya(f), C = FACCIONES[f].propio.cosas[k], L = LEYES[f].suyas[k], errores = [], p = await (await nav.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(60000);
    p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) errores.push(m.text().slice(0, 200)); });
    await p.addInitScript(([b, r]) => { for (const [k, v] of Object.entries({ calidad: 'baja', bando: b, rival: r, borde: 'no' })) localStorage.setItem('mag2100.rts.' + k, v); }, [f, otra]); await p.goto(web.url + '?propio=1'); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])');
    ve(`${f}: el inicio dice cuál es la suya`, (await p.textContent('.tarjeta-fac .unica')).includes(FACCIONES[f].unica)); { const h = await p.evaluate(() => document.querySelector('.velo[data-v=inicio] [data-a=prueba]').getBoundingClientRect().bottom); ve(`${f}: y entra entero en 1280×720`, h <= 720, h); } if (SALE) await p.screenshot({ path: `${SALE}/${f}-inicio.png` });
    await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto);
    await p.evaluate(() => { const P = arenero.j.P; P.ias.length = 0; for (const b of [0, 1]) Object.assign(P.eco[b].r, { c: 3000, h: 3000, l: 3000 }); globalThis.T_ = (k) => arenero.TIPOS.indexOf(k); globalThis.elige = (L) => { arenero.j.seleccion.pon(L); }; const B = arenero.mapa.bases[0], s = B.x < 0 ? 1 : -1; globalThis.POR = {}; for (const [k, z] of [['fabrica', 50], ['pista', -50]]) { const e = P.crea(0, k, B.x + s * 20, B.z + z); P.obra[e] = 1; POR[k] = e; } P._listas(); POR.centro = P.edis[0].find((i) => P.tipo[i] === T_('centro')); });
    const boton = () => p.evaluate((k) => { const b = document.querySelector(`.elegido [data-que="${k}"], .elegido [data-k="${k}"], .acciones [data-k="${k}"]`) ?? [...document.querySelectorAll('button')].find((b) => b.offsetWidth && Object.values(b.dataset).includes(k)); return b ? [b.querySelector('b')?.textContent.trim(), b.querySelector('kbd')?.textContent ?? '', /no\b/.test(b.className) || b.getAttribute('aria-disabled') === 'true' || b.disabled, b.textContent.replace(/\s+/g, ' ')] : null; }, k);
    await p.evaluate((de) => elige([POR[de]]), L.de); await cuadro(p, 14);
    if (L.verbo) igual(`${f}: la que sale con un verbo no tiene botón en el edificio`, await boton(), null);
    else {
      const b0 = await boton(); ve(`${f}: el botón está, con su nombre y la U, y en Pueblo dice qué falta`, b0 && b0[3].includes(C.n) && b0[1] === 'U' && /Villa|etapa/i.test(b0[3]), b0); await p.keyboard.press('u'); await cuadro(p, 3); igual(`${f}: y no la encarga`, await p.evaluate((de) => arenero.j.P.cola[POR[de]].length, L.de), 0);
      await p.evaluate(() => { arenero.j.P.eco[0].et = 3; }); await cuadro(p, 14); await p.keyboard.press('u'); await cuadro(p, 3); igual(`${f}: en Villa, la U la encarga`, await p.evaluate((de) => arenero.j.P.cola[POR[de]].map((q) => q.k), L.de), [k]); if (SALE) await p.screenshot({ path: `${SALE}/${f}-boton.png` });
    }
    const D = await p.evaluate(([a, b]) => { const P = arenero.j.P, B = arenero.mapa.bases[0], s = B.x < 0 ? 1 : -1, x = B.x + s * 75, z = B.z + 12, i = P.crea(0, a, x, z), j = P.crea(1, b, x + s * 9, z); P._listas(); arenero.camara.va(x + s * 4, z, { ya: true, dist: 45 }); arenero.corre(0.4); elige([i]); return [i, j]; }, [k, suya(otra)]); await cuadro(p, 14);
    const V = await p.evaluate(([i, j]) => { const U = arenero.j.unidades ?? arenero.unidades, g = arenero.j.propio?.gris, suyas = (n) => g?.suyas?.[arenero.j.P.bando[n]]?.has(arenero.j.P.tipo[n]); return [i, j].map((n) => suyas(n) || !!U._lote(n)); }, D); igual(`${f}: la suya y la de ${otra} se dibujan, y no con una caja gris`, V, [true, true]);
    const panel = await p.textContent('.elegido'); ve(`${f}: el panel la nombra`, panel.includes(C.n) && !/undefined|NaN/.test(panel), panel.slice(0, 200)); if (SALE) await p.screenshot({ path: `${SALE}/${f}-campo.png` });
    await p.evaluate(([i, j]) => { const P = arenero.j.P; for (const n of [i, j]) P.mata(n, -1, -1); arenero.corre(1); }, D); await cuadro(p, 6); igual(`${f}: cae, y la página no se quejó`, errores, []); await p.context().close();
  }
} finally { await nav.close(); web.cierra(); }
console.log(mal ? `las únicas en la pantalla: ${mal} mal, ${bien} bien` : `las únicas en la pantalla: ${bien} bien`); process.exitCode = mal ? 1 : 0; void UNI;
