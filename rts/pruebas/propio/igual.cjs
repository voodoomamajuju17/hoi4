/**
 * Sin el modo escondido, ¿la pantalla es la de antes? Compara dos juegos armados, sin `?propio=1`: el de referencia y éste.
 *   node tools/build.mjs --en A   en la copia de antes, y lo mismo con B en ésta
 *   NODE_PATH=$(npm root -g) node pruebas/propio/igual.cjs A B [1280x720] [capturas]
 * Con el azar y el reloj clavados, juega lo mismo en los dos: el inicio, el menú, la ayuda, cada cosa elegida, y cada letra del teclado una por una, con obreros, tropa, un edificio y nada. Tienen que dar el mismo texto, los mismos botones en el mismo lugar y las mismas órdenes.
 * Lo único que cambió a propósito es la ventana que ve un teléfono: ésa se saca de los dos.
 */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const L = process.argv.slice(2), [A, B] = L, [W, H] = (L.find((a) => /^\d+x\d+$/.test(a)) ?? '1280x720').split('x').map(Number), SALE = L.slice(2).find((a) => !/^\d+x\d+$/.test(a)), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const sirve = (de) => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(de, path.normalize(u === '/' ? '/index.html' : u)); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => ok(s)); });
const LETRAS = [...'abcdefghijklmnopqrstuvwxyz'].filter((k) => k !== 'p'), OTRAS = ['Escape', 'Home', ' ', '.', '1', 'F2', 'F3'];

async function recorre(nav, de, n) {
  const s = await sirve(path.resolve(de)), V = [], p = await (await nav.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(90000); p.on('pageerror', (e) => V.push(['la página se quejó', e.message]));
  await p.addInitScript(() => { let a = 12345; Math.random = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; const d = Date.now; const t0 = d(); Date.now = () => 1.8e12 + (d() - t0) * 0; try { for (const [k, v] of Object.entries({ calidad: 'baja', bando: 'EFE', rival: 'ASC', borde: 'no', guia: 'hecha', consejos: 'no' })) if (localStorage.getItem('mag2100.rts.' + k) == null) localStorage.setItem('mag2100.rts.' + k, v); } catch { /* sin guardar */ } });
  const mira = async (que) => { await p.evaluate(() => new Promise((ok) => { let n = 22; const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); })); V.push([que, await p.evaluate(() => {
    const h = document.querySelector('#hud').cloneNode(true); h.querySelectorAll('[data-v=celular],style,.cps,.avisos,.dice').forEach((e) => e.remove()); const texto = h.innerHTML.replace(/<!--.*?-->/g, '').replace(/\/marca:[^"]*/g, '');
    const lugares = [...document.querySelectorAll('#hud button,#hud .pz,#hud .rec,#hud .hoja,#hud .velo tr')].filter((e) => !e.closest('[data-v=celular],.avisos') && e.checkVisibility()).map((e) => { const r = e.getBoundingClientRect(); return [e.className.toString().slice(0, 24), e.dataset.q ?? e.dataset.a ?? e.dataset.k ?? '', ...[r.left, r.top, r.width, r.height].map(Math.round)].join(' '); }).join('\n');
    return { texto, lugares, estado: arenero.j?.entrada ? JSON.stringify([arenero.j.entrada.modo, arenero.j.entrada.canvas.style.cursor.slice(0, 40), arenero.j.seleccion.lista(), globalThis.ORD]) : '' }; })]); if (SALE) await p.screenshot({ path: path.join(SALE, `${n}-${V.length}.png`) }); };
  await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector('.velo[data-v=inicio]:not([hidden])'); await p.evaluate(() => arenero.lista); await mira('el inicio'); await p.click('[data-v=inicio] [data-op=juego] [data-v=arenero]'); await mira('el inicio, pelea suelta'); await p.click('[data-v=inicio] [data-op=juego] [data-v=base]');
  await p.click('[data-v=inicio] [data-a=partida]'); await p.waitForFunction(() => arenero.j?.op && !arenero.hud.abierto); if (!(await p.evaluate(() => arenero.hud.pausada))) await p.keyboard.press('p');
  await p.evaluate(() => {   // quieta y en el mismo paso en los dos
    arenero.motor.escalaAuto = false; arenero.motor.escala = 0.25; arenero.motor._sucio = true; const P = arenero.j.P, B = arenero.mapa.bases[0], va = P.orden; P.ias.length = 0; while (P.n < 40) P.paso(); globalThis.ORD = []; P.orden = function (b, o) { const r = va.call(P, b, o); if (b === 0) ORD.push([o, r !== false]); return r; };
    for (const b of [0, 1]) Object.assign(P.eco[b].r, { c: 900, h: 900, l: 300 }); const s = B.x < 0 ? 1 : -1; globalThis.TROPA = [0, 1, 2].map((k) => P.crea(0, ['fus', 'at', 'tan'][k], B.x + s * 40, B.z + k * 9)); const c = P.crea(0, 'cuartel', B.x, B.z + 72); P.obra[c] = 1; P._listas(); globalThis.CUARTEL = c; arenero.camara.va(B.x, B.z, { ya: true });
  });
  const QUE = { nada: () => arenero.j.seleccion.pon([]), obreros: () => { const P = arenero.j.P; arenero.j.seleccion.pon(Array.from(P.lista[0].subarray(0, P.cuantas[0])).filter((i) => arenero.TIPOS[P.tipo[i]] === 'obr')); }, tropa: () => arenero.j.seleccion.pon(TROPA), 'un Cuartel': () => arenero.j.seleccion.pon([CUARTEL]), 'el Centro': () => arenero.j.seleccion.pon([arenero.j.P.edis[0].find((e) => arenero.TIPOS[arenero.j.P.tipo[e]] === 'centro')]) };
  for (const [q, f] of Object.entries(QUE)) {
    await p.mouse.move(W * 0.62, H * 0.3); await p.evaluate(f); await mira(`con ${q}`);
    for (const k of [...LETRAS, ...LETRAS.map((x) => 'Shift+' + x.toUpperCase()), ...OTRAS]) {   // cada tecla desde el mismo lugar: qué manda, en qué modo queda, y a quién deja elegido
      await p.evaluate(() => { ORD.length = 0; const s = arenero.j.seleccion; arenero.j.entrada._modo(null); s.grupos.forEach((g) => g?.clear?.()); arenero.j.P.eco[0].campana = false; arenero.hud.vel = 1; }); await p.evaluate(f); await p.keyboard.press(k); V.push([`con ${q}, la tecla ${k}`, await p.evaluate(() => { const e = arenero.j.entrada, r = { estado: JSON.stringify([e.modo, e.obra?.tipo ?? '', arenero.j.seleccion.lista(), arenero.j.seleccion.cualGrupo(), ORD, arenero.hud.vel, arenero.hud.raiz.dataset.ventana ?? '']) }; if (arenero.hud.raiz.dataset.ventana) arenero.hud._ventana(null), arenero.hud.enMenu = false; e._modo(null); return r; })]);
    }
  }
  await p.evaluate(() => { arenero.j.entrada._modo(null); arenero.j.seleccion.pon([]); }); await p.keyboard.press('F1'); await mira('la ayuda'); await p.keyboard.press('Escape'); await p.click('.mandos [data-a=menu]'); await mira('el menú');
  await p.context().close(); s.close(); return V;
}
(async () => {
  if (!A || !B) { console.error('Faltan las dos carpetas armadas.'); process.exit(2); } if (SALE) fs.mkdirSync(SALE, { recursive: true }); const nav = await chromium.launch(); let mal = 0, n = 0;
  try {
    const [X, Y] = [await recorre(nav, A, 'antes'), await recorre(nav, B, 'ahora')]; if (X.length !== Y.length) { mal++; console.log(`  MAL   ${X.length} pasos contra ${Y.length}`); }
    X.forEach(([q, a], i) => { const b = Y[i]?.[1]; if (typeof a === 'string' || typeof b === 'string') { mal++; console.log('  MAL  ', q, a, b); return; } for (const k of Object.keys(a)) { n++; if (a[k] === b[k]) continue; mal++; let j = 0; while (a[k][j] === b[k][j]) j++; console.log(`  MAL   ${q}, ${k}:\n     antes  …${a[k].slice(Math.max(0, j - 60), j + 160)}\n     ahora  …${b[k].slice(Math.max(0, j - 60), j + 160)}`); } });
  } finally { await nav.close(); }
  console.log(mal ? `igual: ${mal} diferencias de ${n}` : `igual: ${n} comparaciones, ni una diferencia`); process.exitCode = mal ? 1 : 0;
})();
