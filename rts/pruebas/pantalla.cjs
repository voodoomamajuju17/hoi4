/**
 * Juega el juego terminado (dist/) con mouse y teclado de verdad, y mira que no falle nada.
 *   node tools/build.mjs && NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs [carpeta de capturas] [--partida] [--arenero] [--rendimiento] [--marco] [--calidad=baja|media|alta] [--en=carpeta]
 * Sin nombrar ninguna corre las cuatro partes: la partida con base, el arenero, la prueba de rendimiento y el juego adentro de un marco cerrado, sin red ni memoria.
 * Con `--en`, juega lo que haya en esa carpeta en vez de dist/ (la que se le dio a `node tools/build.mjs --en`): así se prueba un armado propio sin tocar el que está puesto.
 * Sin placa los cuadros por segundo no dicen nada, pero sí valen los dibujos, los triángulos y las imágenes.
 */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const DIST = path.resolve(process.argv.find((a) => a.startsWith('--en='))?.slice(5) || path.join(__dirname, '../dist')), SALE = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('-')) ?? '/tmp/rts-pantalla'), PARTES = ['partida', 'arenero', 'rendimiento', 'marco'].filter((k, _, L) => process.argv.includes('--' + k) || !L.some((q) => process.argv.includes('--' + q))), va = (k) => PARTES.includes(k), CAL = process.argv.find((a) => a.startsWith('--calidad='))?.slice(10) ?? 'media';
const TOPE = { dibujos: 150, triangulos: 1.3e6 }, MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
let bien = 0, mal = 0; const dice = (si, que, extra = '') => { si ? bien++ : mal++; console.log(`${si ? '  bien' : '  MAL '}  ${que}${extra !== '' ? '  (' + extra + ')' : ''}`); return si; };

(async () => {
  fs.mkdirSync(SALE, { recursive: true });
  const s = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(DIST, path.normalize(u === '/' ? '/index.html' : u)); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] ?? 'text/plain' }); r.end(b); }); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${s.address().port}/`, nav = await chromium.launch();
  try {
    const p = await (await nav.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(), quejas = [], afuera = [], maximo = { dibujos: 0, triangulos: 0 }; p.setDefaultTimeout(180000);   // sin placa, un cuadro con mucho humo tarda segundos, y un clic espera varios
    if (CAL) await p.addInitScript((c) => { try { if (!localStorage.getItem('mag2100.rts.calidad')) localStorage.setItem('mag2100.rts.calidad', c); } catch { /* una página en blanco no guarda */ } }, CAL);   // sin placa el juego elegiría baja
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver Message/i.test(m.text())) quejas.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => quejas.push(e.stack ?? String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) afuera.push(r.url()); }); p.on('response', (r) => { if (r.status() >= 400) quejas.push(r.status() + ' ' + r.url()); });
    const ve = (f, a) => p.evaluate(f, a), cuadros = (n = 2) => ve((n) => new Promise((k) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : k()); f(); }), n);
    const corre = (seg, dt) => ve(([a, b]) => arenero.corre(a, b), [seg, dt]);
    const mide = async () => { const m = await ve(() => arenero.motor.medida); maximo.dibujos = Math.max(maximo.dibujos, m.dibujos); maximo.triangulos = Math.max(maximo.triangulos, m.triangulos); return m; };
    const foto = async (n) => { await cuadros(); await mide(); await p.screenshot({ path: path.join(SALE, n + '.png') }); };
    const px = (x, z) => ve(([x, z]) => { const a = arenero, q = a.camara.pantalla(x, a.mapa.alto(x, z), z); return [q.x, q.y]; }, [x, z]);
    const cuenta = () => ve(() => { const { P, seleccion: s } = arenero.j, o = [0, 0, 0, 0, 0, 0, 0]; for (const i of s.ids) o[P.ord[i]]++; return { n: s.n, ord: o, propias: [...s.ids].every((i) => P.bando[i] === 0) }; });
    const mira = (x, z, dist) => ve(([x, z, dist]) => arenero.camara.va(x, z, { ya: true, dist }), [x, z, dist]);
    /** Medio de la pelea (o de toda la tropa, si nadie tira). */
    const pelea = () => ve(() => { const P = arenero.j.P, m = [0, 0, 0], t = [0, 0, 0]; for (let i = 0; i < P.tope; i++) if (P.vivo[i]) for (const v of P.estado[i] === 2 ? [m, t] : [t]) { v[0] += P.x[i]; v[1] += P.z[i]; v[2]++; } const v = m[2] ? m : t; return { x: v[0] / v[2], z: v[1] / v[2], n: m[2] }; });
    const empieza = async (tam) => { await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); await p.click(`[data-v=inicio] [data-op=juego] [data-v=${tam ? 'arenero' : 'base'}]`); if (tam) await p.click(`[data-v=inicio] [data-op=tamano] [data-v="${tam}"]`); else await p.click('[data-v=inicio] [data-op=nivel] [data-v="1"]'); await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto, null, { timeout: 180000 }); };
    // three sube cada malla recién cuando entra en cuadro: para comparar dos momentos hay que llegar al mismo segundo de batalla y haber mirado lo mismo
    const recorre = async () => { await ve(() => { const a = arenero; a.vuelve = { ...a.camara.foco, dist: a.camara.dist }; while (a.j.P.t < 8) a.corre(0.05); }); for (const x of [-200, 0, 200]) for (const z of [-200, 0, 200]) { await ve(([x, z]) => arenero.camara.va(x, z, { dist: 160 }), [x, z]); await corre(0.5); await cuadros(1); } for (const b of [0, 1]) { await ve((b) => { const a = arenero, i = a.j.P.lista[b][0]; a.camara.va(a.j.P.x[i], a.j.P.z[i], { dist: 40 }); }, b); await corre(0.5); await cuadros(1); } await ve(() => { const { x, z, dist } = arenero.vuelve; arenero.camara.va(x, z, { dist }); }); };
    const memoria = () => ve(() => { const { motor: m } = arenero, i = m.renderer.info; let caidos = 0; for (const s of arenero.terreno.plantas.arboles) for (const c of s.cosas) if (c.caido) caidos++; return { escena: m.escena.children.length, geometrias: i.memory.geometries, texturas: i.memory.textures, programas: i.programs.length, restos: arenero.j.unidades.restos.length, caidos }; });

    console.log('Inicio'); const t0 = Date.now(); await p.goto(base); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); const t1 = Date.now() - t0; await ve(() => arenero.lista); dice(true, 'abre', `inicio a los ${t1} ms, todo cargado a los ${Date.now() - t0} ms`); await foto('1-inicio');

    if (va('partida')) await require('./pantalla-partida.cjs')({ p, ve, cuadros, corre, mide, foto, px, mira, empieza, memoria, dice, maximo });

    if (va('arenero')) {
    console.log('Despliegue'); await empieza(60); await ve(() => { arenero.motor.escalaAuto = false; }); await foto('2-despliegue'); await p.keyboard.press('p');
    const d = await ve(() => { const P = arenero.j.P, r = [0, 1].map((b) => { let lejos = 0, mira = 0, n = 0; const c = arenero.mapa.bases[b]; for (let i = 0; i < P.tope; i++) if (P.bando[i] === b) { n++; lejos = Math.max(lejos, Math.hypot(P.x[i] - c.x, P.z[i] - c.z)); mira += Math.sin(P.giro[i]) * (b ? -1 : 1); } return { n, lejos: Math.round(lejos), mira: mira / n }; }); return r; });
    dice(d.every((q) => q.n === 60), '60 por bando', d.map((q) => q.n)); dice(d.every((q) => q.lejos < 90) && d[0].mira > 0.9, 'en su meseta, y la propia mirando al enemigo', `la más alejada, a ${d.map((q) => q.lejos)} m`);

    console.log('Elegir y mandar (con el reloj parado)'); const caja = async (a, b, c, e) => { await p.mouse.move(a, b); await p.mouse.down(); await p.mouse.move((a + c) / 2, (b + e) / 2, { steps: 3 }); await p.mouse.move(c, e, { steps: 3 }); await foto('3-caja'); await p.mouse.up(); };
    await caja(500, 120, 1500, 800); let c = await cuenta(); dice(c.n > 20 && c.propias, 'la caja elige sólo propias', c.n);
    await p.keyboard.press('Control+1'); await p.keyboard.press('Escape'); dice((await cuenta()).n === 0, 'Escape suelta lo elegido'); await p.keyboard.press('1'); dice((await cuenta()).n === c.n, 'el grupo 1 vuelve entero', c.n);
    await ve(() => { const P = arenero.j.P, o = P.orden; let q0 = 0; addEventListener('mousedown', () => { q0 = performance.now(); }, { capture: true, once: true }); P.orden = function (b, q) { delete P.orden; const r = o.call(P, b, q); arenero.demora = performance.now() - q0; return r; }; });
    await p.mouse.click(1500, 300, { button: 'right' }); const demora = await ve(() => arenero.demora);
    c = await cuenta(); dice(c.ord[1] === c.n, 'el clic derecho manda mover a todos', `orden dada ${demora?.toFixed(1)} ms después del clic`); await foto('4-orden');
    dice(await ve(() => { const P = arenero.j.P, t = P.t; return new Promise((k) => setTimeout(() => k(P.t === t), 900)); }), 'en pausa el reloj no corre');
    await p.keyboard.press('p'); await corre(3, 0.05); const an = await ve(() => { const { P, seleccion: s } = arenero.j; let v = 0; for (const i of s.ids) if (Math.abs(P.vel[i]) > 0.5) v++; return v / s.n; }); dice(an > 0.9, 'a los 3 s ya anda casi todo el grupo', Math.round(an * 100) + ' %'); await foto('5-marcha');

    console.log('Radar'); const r = await p.locator('.radar canvas').boundingBox(); const punto = await ve(() => { const r = arenero.hud.radar, c = r.canvas.getBoundingClientRect(), q = r.px(0, 0); return [c.left + (q[0] / r.canvas.width) * c.width, c.top + (q[1] / r.canvas.height) * c.height]; });
    await p.mouse.click(...punto); await corre(0.6); const f = await ve(() => ({ ...arenero.camara.foco })); dice(r && Math.hypot(f.x, f.z) < 14, 'clic en el medio del radar lleva al medio del campo', `${f.x.toFixed(0)}, ${f.z.toFixed(0)}`);
    await p.mouse.click(...punto, { button: 'right' }); const l = await ve(() => { const { P, seleccion: s } = arenero.j, i = [...s.ids][0]; return Math.hypot(P.lx[i], P.lz[i]); }); dice(l < 60, 'clic derecho en el radar manda ahí', Math.round(l) + ' m del centro');

    console.log('Pelea'); await p.keyboard.press('q'); dice((await cuenta()).n === 60, 'Q elige a los 60'); await mira(20, 0, 120); await cuadros(1); await p.keyboard.press('a'); await p.mouse.click(...(await px(20, 0))); c = await cuenta(); dice(c.ord[3] === c.n, 'A y clic: todos avanzan peleando');
    let q, espera = 0; do { await corre(2, 0.1); espera += 2; q = await pelea(); } while (q.n < 24 && espera < 240); dice(q.n >= 24, 'se encuentran', `${q.n} peleando a los ${await ve(() => Math.round(arenero.j.P.t))} s de partida`);
    await mira(q.x, q.z, 60); await corre(5); await foto('6-pelea-cerca'); await p.keyboard.press('Escape'); q = await pelea(); await mira(q.x, q.z, 125); await corre(3); await foto('7-pelea-lejos'); await mira(q.x, q.z, 160); await corre(1.5); await foto('8-pelea-160');
    await p.keyboard.press('Space'); await corre(0.5); dice(await ve(() => arenero.hud.lugares.length > 0), 'los avisos quedan anotados y Espacio lleva');
    // clic derecho sobre una enemiga a la vista
    await p.keyboard.press('p'); await p.keyboard.press('q'); q = await pelea(); await mira(q.x, q.z, 80); await cuadros(2);
    const en = await ve(() => { const { P, entrada: e } = arenero.j; e._escala(); for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === 1) { const s = e._pantalla(i); if (s.x > 500 && s.x < 1450 && s.y > 200 && s.y < 780 && e.bajo(s.x, s.y, 'enemiga') === i) return [i, s.x, s.y]; } return null; });
    if (dice(!!en, 'hay enemigas a la vista')) { await p.mouse.move(en[1], en[2]); await cuadros(2); dice(/crosshair|url/.test(await ve(() => document.getElementById('campo').style.cursor)), 'el cursor cambia sobre la enemiga'); await p.mouse.click(en[1], en[2], { button: 'right' }); const a = await ve((i) => { const { P, seleccion: s } = arenero.j; let n = 0; for (const k of s.ids) if (P.ord[k] === 2 && P.manda[k]?.blanco === i) n++; return n / s.n; }, en[0]); dice(a === 1, 'todos atacan a la marcada'); await foto('9-atacar'); }
    await p.keyboard.press('p');

    console.log('Final');
    // las huellas de la partida nueva no cuentan como sobra: la Comuna sale a marchar en el primer segundo
    await ve(() => { let n = 0; for (const s of arenero.terreno.plantas.arboles) for (const c of s.cosas) if (n < 40 && !c.a.monte && !c.caido) { arenero.terreno.voltea(c.x, c.z, 1, 3, 0); n++; } }); const antes = await memoria(); dice(antes.restos > 0 && antes.caidos > 0, 'quedan restos y árboles caídos para limpiar', `${antes.restos} y ${antes.caidos}`); await ve(() => { const P = arenero.j.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === 1) P.mata(i, -1); }); await p.waitForSelector('.velo[data-v=final]:not([hidden])', { timeout: 180000 }); dice((await p.textContent('.velo[data-v=final] h1')) === 'Victoria', 'sin enemigos: Victoria'); await foto('10-victoria');
    await p.click('[data-v=final] [data-a=otra]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto && arenero.j.P.t < 5, null, { timeout: 180000 }); await cuadros(3); const limpia = await ve(() => { const { P, seleccion: s, fx } = arenero.j, m = fx.medida(); return { n: P.cuantas.slice(), t: P.t, sel: s.n, grupos: s.grupos.reduce((a, g) => a + g.size, 0), sobra: m.humo + m.fuego + m.pedazos + m.estelas + m.trazas, huellas: m.suelo, avisos: document.querySelectorAll('.avisos .aviso').length, factor: arenero.hud.factor }; }); const recien = await memoria(); await recorre(); const m1 = await memoria();
    dice(limpia.n[0] === 60 && limpia.n[1] === 60 && !limpia.sel && !limpia.grupos && !limpia.avisos && limpia.factor === 1 && limpia.sobra === 0, 'otra vez: todo de cero', JSON.stringify(limpia)); dice(recien.restos === 0 && recien.caidos === 0, 'sin restos ni árboles caídos de la anterior', `${recien.restos} y ${recien.caidos}`);
    await ve(() => { const P = arenero.j.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === 0) P.mata(i, -1); }); await p.waitForSelector('.velo[data-v=final]:not([hidden])', { timeout: 180000 }); dice((await p.textContent('.velo[data-v=final] h1')) === 'Derrota', 'sin tropa propia: Derrota'); await foto('11-derrota');
    // irse justo antes de que salga el cartel del final no puede dejar a la próxima batalla sin el suyo
    const limpiar = (b) => ve((b) => { const P = arenero.j.P; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === b) P.mata(i, -1); arenero.corre(0.2); }, b);
    await p.click('[data-v=final] [data-a=inicio]'); await empieza(16); await limpiar(1); await ve(() => arenero.hud._hace('inicio')); await empieza(16); await limpiar(1); dice(await p.waitForSelector('.velo[data-v=final]:not([hidden])', { timeout: 60000 }).then(() => true, () => false), 'si te vas antes del cartel, la batalla siguiente igual termina');
    await p.click('[data-v=final] [data-a=inicio]'); await empieza(16); await cuadros(3); await p.keyboard.press('Escape'); await p.waitForSelector('.velo[data-v=menu]:not([hidden])'); await foto('12-menu'); await p.click('[data-v=menu] [data-a=inicio]'); await empieza(60); await recorre(); const m2 = await memoria();
    dice(m2.escena === m1.escena && m2.geometrias === m1.geometrias && m2.texturas === m1.texturas && m2.programas <= m1.programas, 'varias partidas después, mirando lo mismo, la memoria no crece', JSON.stringify([m1, m2]));
    // cambiar la calidad en plena batalla: lo que se puede, ya; el resto, al empezar la próxima
    const otra = CAL === 'baja' ? 'media' : 'baja', cal = () => ve(() => [arenero.motor.nivel, arenero.motor.nacio]); await p.keyboard.press('Escape'); await p.click(`[data-v=menu] [data-op=calidad] [data-v=${otra}]`); const c1 = await cal(), avisa = await p.isVisible('[data-v=menu] .nota'); await p.click('[data-v=menu] [data-a=inicio]'); await empieza(16); const c2 = await cal();
    dice(c1[0] === otra && c1[1] === CAL && avisa && c2[1] === otra, 'la calidad cambia en el momento y se completa en la próxima', JSON.stringify([c1, c2])); await p.keyboard.press('q'); await p.mouse.click(1400, 300, { button: 'right' }); dice((await cuenta()).ord[1] === 16, 'y con el campo rearmado se sigue mandando'); await corre(3); await foto('12-otra-calidad');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.click(`[data-v=menu] [data-op=calidad] [data-v=${CAL}]`); await p.click('[data-v=menu] [data-a=inicio]');
    }

    if (va('rendimiento')) {
      console.log('Prueba de rendimiento');
      // sin placa va un cuadro cada tanto, y en 43 s de reloj la batalla casi no avanza. Acá el reloj de la prueba sigue al de la batalla, como en una PC que va a tiempo, y termina por ése (si no, los cuadros que pasan mientras se saca la foto se la comen): de a 2 s de juego, con cuadros dibujados en el medio
      let pico = 0; const alDia = () => ve(() => { const h = arenero.hud, r = h.prueba, P = arenero.j.P; if (r && !r.listo) { if (arenero.desde === undefined) { arenero.desde = P.t; Object.defineProperty(r, 'listo', { get() { return this.t >= this.dura && P.t - arenero.desde - 3 >= this.dura; } }); } h.prueba = null; arenero.corre(2, 0.05); h.prueba = r; r.antes = 0; r.t = Math.min(r.dura - 0.01, P.t - arenero.desde - 3); } let n = 0; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.estado[i] === 2) n++; return n; }).then((n) => { pico = Math.max(pico, n); }); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); await p.click('[data-v=inicio] [data-a=prueba]'); await p.waitForFunction(() => arenero.hud.prueba, null, { timeout: 180000 }); while (await ve(() => arenero.hud.prueba?.t < 20)) { await alDia(); await cuadros(1); } await foto('13-prueba'); for (let k = 0; k < 120 && !(await p.isVisible('.velo[data-v=resultado]')); k++) { await alDia(); await cuadros(1); await mide(); }
      const pelean = await ve(() => arenero.j.P.cuantas[0] + arenero.j.P.cuantas[1]); dice(pelean < 150 && pico > 50, 'la prueba mide una pelea y no sólo la marcha', `hasta ${pico} peleando a la vez; quedan ${pelean} de 200 a los ${await ve(() => Math.round(arenero.j.P.t))} s de batalla`);
      const t = await p.inputValue('[data-v=resultado] textarea'); dice(/Promedio: .+cuadros/.test(t) && t.includes(`Unidades: 200 al empezar, ${pelean} al terminar`), 'llega al resultado, y cuenta las que quedaron de verdad'); console.log(t.replace(/^/gm, '    ')); await foto('14-resultado'); await p.click('[data-v=resultado] [data-a=inicio]'); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])');
    }

    if (va('marco')) { await p.goto('about:blank'); await require('./pantalla-marco.cjs')({ nav, base, foto: (q, n) => q.screenshot({ path: path.join(SALE, n + '.png') }), dice }); }   // la otra página sigue dibujando atrás: sin placa, le saca toda la máquina a ésta

    console.log('Cuentas'); dice(maximo.dibujos <= TOPE.dibujos, 'dibujos por cuadro', `${maximo.dibujos} de ${TOPE.dibujos}`); dice(maximo.triangulos <= TOPE.triangulos, 'triángulos por cuadro', `${(maximo.triangulos / 1e6).toFixed(2)} de ${TOPE.triangulos / 1e6} millones`);
    dice(!afuera.length, 'nada por red', afuera.slice(0, 3)); dice(!quejas.length, 'consola limpia', quejas.slice(0, 5).join(' | '));
  } finally { await nav.close(); s.closeAllConnections(); s.close(); }
  console.log(`\n${bien} bien, ${mal} mal. Capturas en ${SALE}`); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
