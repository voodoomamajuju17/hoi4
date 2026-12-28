/**
 * Pruebas del mando. Primero la selección sola, en node; después la entrada con mouse y teclado de verdad, en Chromium con Playwright.
 *   node pruebas/seleccion.mjs            todo (si Playwright no está, avisa y corre sólo la primera parte)
 *   node pruebas/seleccion.mjs --rapida   sólo la selección
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Seleccion } from '../src/mando/seleccion.js';
import { TIPOS as TODOS } from '../src/nucleo/datos.js';

let mal = 0, bien = 0;
const ve = (que, ok, dato) => { if (ok) bien++; else { mal++; console.log('MAL  ' + que + (dato === undefined ? '' : '  ' + JSON.stringify(dato))); } };
const igual = (que, a, b) => ve(que, JSON.stringify(a) === JSON.stringify(b), { salio: a, esperaba: b });

/* ------------------------------------------------ selección, sin navegador */
{
  const TIPOS = ['fus', 'at', 'exp', 'tan', 'art', 'nav', 'obr'], P = { tope: 0, vivo: [], bando: [], tipo: [], x: [], z: [] };
  const crea = (b, t, x = 0, z = 0) => { const i = P.tope++; P.vivo[i] = 1; P.bando[i] = b; P.tipo[i] = TIPOS.indexOf(t); P.x[i] = x; P.z[i] = z; return i; };
  const f1 = crea(0, 'fus', 0, 0), f2 = crea(0, 'fus', 2, 0), t1 = crea(0, 'tan', 10, 0), c1 = crea(0, 'obr', 5, 5), e1 = crea(1, 'tan', 50, 0), e2 = crea(1, 'fus', 52, 0), s = new Seleccion(P, { bando: 0, tipos: TIPOS });
  igual('la caja toma sólo propias', (s.caja([f1, e1, e2, t1]), s.lista()), [f1, t1]);
  igual('la caja prefiere las de pelea', (s.caja([c1, f1]), s.lista()), [f1]);
  igual('si no hay de pelea, toma lo que haya', (s.caja([c1]), s.lista()), [c1]);
  igual('caja vacía deselecciona', (s.caja([]), s.n), 0);
  igual('caja vacía con Mayús no toca nada', (s.pon([f1]), s.caja([], true), s.lista()), [f1]);
  igual('Mayús suma lo que falta', (s.pon([f1]), s.caja([f1, f2], true), s.lista()), [f1, f2]);
  igual('Mayús saca si ya estaban todas', (s.caja([f2], true), s.lista()), [f1]);
  igual('una enemiga sola se mira, no se manda', (s.pon([e1]), [s.n, s.mira]), [0, e1]);
  igual('del tipo, sólo a la vista y propias', (s.delTipo(f1, [f1, f2, e2, t1]), s.lista()), [f1, f2]);
  igual('todas las de pelea', (s.todas(), s.lista()), [f1, f2, t1]);
  s.pon([f1, t1]); s.guarda(3); s.pon([f2]); igual('llama al grupo', [s.llama(3), s.lista()], [2, [f1, t1]]); igual('grupo vacío no cambia nada', [s.llama(7), s.lista()], [0, [f1, t1]]);
  s.pon([f2]); igual('Mayús llama sumando', (s.llama(3, true), s.n), 3);
  s.pon([f2]); igual('un grupo se engrosa sin perder a los que tenía', [s.engrosa(3), s.grupo(3)], [3, [f1, t1, f2]]); s.pon([f1, t1]); s.guarda(3); igual('lo elegido se reconoce', [s.cualGrupo(), s.numeroLibre()], [3, 1]); s.guarda(1); s.pon([f2]); igual('y el próximo libre es el que sigue', [s.cualGrupo(), s.numeroLibre()], [-1, 2]); s.pon([f1, t1]);
  const v = s.version; P.vivo[t1] = 0; igual('filtra las muertas', [s.filtra(), s.ids.has(t1), s.grupos[3].has(t1), s.version > v], [true, false, false, true]); igual('sin muertas no cambia la versión', s.filtra(), false);
  s.pon([f1, f2]); s.murio(f1); igual('murio saca de la selección y del grupo', [s.lista(), s.grupo(3)], [[f2], []]);
  P.vivo[f1] = P.vivo[t1] = 1; s.pon([t1, f1, f2]); igual('por tipo, en orden', [...s.porTipo()], [[0, [f1, f2]], [3, [t1]]]); igual('el centro cae sobre una unidad', s.centro().id, f2);
  s.limpia(); igual('sin nada no hay centro', s.centro(), null);
}

{ /* con base: edificios y obreros */
  const P = { tope: 0, vivo: [], bando: [], tipo: [], x: [], z: [], oficio: [], ord: [], obra: [] }, crea = (b, t, x = 0, z = 0) => { const i = P.tope++; Object.assign(P.vivo, { [i]: 1 }); P.bando[i] = b; P.tipo[i] = TODOS.indexOf(t); P.x[i] = x; P.z[i] = z; P.oficio[i] = P.ord[i] = 0; P.obra[i] = 1; return i; };
  const f = crea(0, 'fus', 3), o1 = crea(0, 'obr', 5), o2 = crea(0, 'obr', 6), o3 = crea(0, 'obr', 7), c = crea(0, 'centro'), q1 = crea(0, 'cuartel', 30), q2 = crea(0, 'cuartel', 50), pu = crea(2, 'pueblo', 90), s = new Seleccion(P, { bando: 0, tipos: TODOS });
  igual('un edificio elegido', (s.pon([c]), [s.edificio, s.lista()]), [c, [c]]); igual('mezclados, manda la gente', (s.pon([c, f, o1]), [s.edificio, s.lista()]), [-1, [f, o1]]);
  igual('de los edificios quedan los de una clase', (s.pon([q1, c, q2]), s.edificios), [q1, q2]); igual('la caja no toma edificios', (s.caja([c, q1, o1]), s.lista()), [o1]); igual('ni obreros si hay tropa', (s.caja([c, o1, o2, f]), s.lista()), [f]);
  igual('Mayús no suma un edificio a la tropa: la cambia', (s.pon([f]), s.alterna([c]), s.lista()), [c]); igual('Mayús suma otro igual', (s.pon([q1]), s.alterna([q2]), s.lista()), [q1, q2]);
  igual('doble clic toma todos los de su clase', (s.delTipo(q1, [q1, q2, c, f]), s.lista()), [q1, q2]); s.guarda(5); s.pon([f]); igual('un grupo de edificios', (s.llama(5), s.edificio), q1); igual('tropa y edificios no se mezclan en un grupo', [(s.pon([f]), s.engrosa(5)), s.grupo(5)], [0, [q1, q2]]); s.pon([f]);
  igual('Q deja afuera obreros y edificios', (s.todas(), s.lista()), [f]); P.oficio[o1] = 1; P.ord[o2] = 1; igual('sin trabajo: ni oficio ni orden', s.libres(), [o3]);
  s.pon([o1, o2, o3]); s.guarda(6); igual('todos obreros', s.soloObreros, true); P.oficio[o2] = 3; s.filtra(); igual('el que entra al Centro se suelta', s.lista(), [o1, o3]); P.oficio[o2] = 0; igual('y sigue en su grupo', s.grupo(6), [o1, o2, o3]);
  igual('un pueblo de nadie se mira', (s.pon([pu]), [s.n, s.mira]), [0, pu]); P.bando[pu] = 0; s.filtra(); igual('y si pasa a ser propio, queda elegido', [s.edificio, s.mira], [pu, -1]); igual('sin tropa, el ejército es el Centro', (P.vivo[f] = 0, s.ejercito()), [c]);
}

/* ------------------------------------------------ entrada, en el navegador */
let chromium; if (!process.argv.includes('--rapida')) try { chromium = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright').chromium; } catch { console.log('Sin Playwright: se saltean las pruebas de mouse y teclado.'); }
if (chromium) {
  const { sirve } = await import('./mando/servir.mjs'), web = await sirve(), b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    await p.goto(web.url); await p.waitForFunction(() => window.J, null, { timeout: 60000 }); await p.evaluate(() => { window.CERCA = window.QUIETOS = window.CIEGO = 1; J().motor.escalaAuto = false; J().motor.escala = 0.5; });
    ve('arranca en la pantalla de inicio', await p.isVisible('[data-v=inicio]')); await p.click('[data-op=juego] [data-v=arenero]'); await p.click('[data-op=tamano] [data-v="30"]'); await p.click('[data-v=inicio] [data-op=calidad] [data-v=baja]'); await p.click('[data-a=partida]'); await p.waitForFunction(() => J().P); await p.keyboard.press('p');   // en pausa nadie se mueve, y las órdenes igual tienen que salir
    /* ayudas: todo se mide con la cámara de verdad */
    await p.evaluate(() => {
      window.Q = { de: (b, t) => { const P = J().P, v = []; for (let i = 0; i < P.tope; i++) if (P.vivo[i] && P.bando[i] === b && (t == null || P.tipo[i] === t)) v.push(i); return v; },
        px: (i) => { const { P, camara, mapa } = J(), q = camara.pantalla(P.x[i], mapa.alto(P.x[i], P.z[i]) + 1.3, P.z[i]); return { x: q.x, y: q.y }; }, va: (i, d = 95) => { const { P, camara } = J(); camara.va(P.x[i], P.z[i], { ya: true, dist: d }); }, sel: () => J().seleccion.lista(), ords: () => J().ordenes.length, ult: (n = 1) => J().ordenes.slice(-n) };
    });
    const e = (f, a) => p.evaluate(f, a), cuadros = (n = 2) => e((n) => new Promise((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); }), n), sel = () => e(() => Q.sel()), foco = () => e(() => ({ ...J().camara.foco })), M = p.mouse;
    const [tq] = await e(() => Q.de(0, 3)), [en] = await e(() => Q.de(1, 3)), donde = async (i) => { await e((i) => Q.va(i), i); await cuadros(3); return e((i) => Q.px(i), i); }, vacio = { x: 1020, y: 330 };

    let q = await donde(tq); await M.click(q.x, q.y); igual('clic elige una', await sel(), [tq]); await M.click(vacio.x, vacio.y); igual('clic en el suelo suelta', await sel(), []);
    await M.move(q.x, q.y); await cuadros(); ve('el cursor avisa que se puede elegir', await e(() => J().entrada.uno >= 0));
    await M.dblclick(q.x, q.y); const tanques = await e(() => Q.de(0, 3).filter((i) => J().entrada.visibles().includes(i))); igual('doble clic toma las del tipo a la vista', (await sel()).sort(), tanques.sort()); await M.click(vacio.x, vacio.y); await p.waitForTimeout(400);
    await p.keyboard.down('Control'); await M.click(q.x, q.y); await p.keyboard.up('Control'); igual('Ctrl+clic también', (await sel()).length, tanques.length);
    await p.keyboard.down('Shift'); await M.click(q.x, q.y); igual('Mayús+clic saca', (await sel()).includes(tq), false); await p.waitForTimeout(400); await M.click(q.x, q.y); await p.keyboard.up('Shift'); igual('Mayús+clic suma', (await sel()).includes(tq), true);
    await p.waitForTimeout(450); await M.click(q.x, q.y, { clickCount: 3, delay: 15 }); igual('tres clics seguidos no dejan una sola', (await sel()).length, tanques.length); await M.click(vacio.x, vacio.y); await p.waitForTimeout(450);
    await M.move(q.x, q.y); await M.down(); await M.move(q.x + 7, q.y + 5); await M.up(); igual('un clic con temblor elige igual', await sel(), [tq]); await p.waitForTimeout(450);
    await M.move(5 + 300, 60); await M.down(); await M.move(700, 300, { steps: 4 }); await cuadros(); ve('la caja se dibuja y muestra lo que tomaría', await e(() => J().marcas.marco.visible && Array.isArray(J().entrada.sobre))); await M.move(1000, 480, { steps: 3 }); await M.up(); const caja = await sel(); ve('la caja elige', caja.length > 5, caja.length); ve('la caja se borra', !(await e(() => J().marcas.marco.visible)));
    await e(() => { const { P, camara } = J(), a = Q.de(0, 3)[0], b = Q.de(1, 3)[0]; camara.va((P.x[a] + P.x[b]) / 2, 0, { ya: true, dist: 150 }); }); await cuadros(3); await M.move(20, 60); await M.down(); await M.move(1260, 470, { steps: 5 }); await M.up(); ve('la caja no toma enemigos aunque estén adentro', await e(() => { const s = Q.sel(); return s.length > 0 && s.every((i) => J().P.bando[i] === 0); }));

    q = await donde(tq); await M.click(q.x, q.y); await e(() => { window.PREV = null; window.addEventListener('keydown', (ev) => { window.PREV = ev.defaultPrevented; }); }); await p.keyboard.press('Control+Digit1'); ve('Ctrl+número no llega al navegador', await e(() => window.PREV === true)); await p.keyboard.press('q'); igual('Q toma toda la de pelea', (await sel()).length, 30); await p.keyboard.press('Shift+Digit2'); await p.keyboard.press('Digit1'); igual('el número llama', await sel(), [tq]); await p.keyboard.press('Digit2'); igual('Mayús+número guardó', (await sel()).length, 30); await p.keyboard.press('Escape'); await M.click(q.x, q.y); await p.keyboard.press('Shift+Digit2'); igual('Mayús+número suma, no reemplaza', await e(() => J().seleccion.grupo(2).length), 30); await e((i) => J().seleccion.pon(Q.de(0, 3).filter((x) => x !== i).slice(0, 2)), tq); await p.keyboard.press('w'); igual('W arma el que sigue', await e(() => J().seleccion.grupo(3).length), 2); await p.keyboard.press('Digit2');
    await e(() => J().camara.va(150, 150, { ya: true })); await cuadros(); await p.waitForTimeout(450); await p.keyboard.press('Digit1'); await p.keyboard.press('Digit1'); await cuadros(4); const cg = await foco(), pt = await e((i) => [J().P.x[i], J().P.z[i]], tq); ve('doble número centra', Math.hypot(cg.x - pt[0], cg.z - pt[1]) < 8, cg);

    /* órdenes */
    await cuadros(8); let n = await e(() => Q.ords()); const s0 = await e((v) => J().camara.suelo(v.x, v.y), vacio);
    await e(() => { window.TOQUE = null; document.getElementById('campo').addEventListener('mousedown', () => { window.TOQUE = { o: Q.ords(), m: J().marcas.destinos.length, s: J().sonido.dichos.at(-1) }; }); });
    await M.move(vacio.x, vacio.y); await M.down({ button: 'right' }); igual('la orden, la marca y el sonido salen en el mismo toque', await e(() => window.TOQUE), { o: n + 1, m: 1, s: 'mover' }); await M.up({ button: 'right' }); let o = (await e(() => Q.ult()))[0]; ve('clic derecho mueve a ese lugar', o.q === 'mover' && Math.hypot(o.x - s0.x, o.z - s0.z) < 0.6 && !o.cola, o); ve('soltar no manda de nuevo', (await e(() => Q.ords())) === n + 1);
    ve('en pausa la orden queda dada', (await e((i) => J().P.ord[i], tq)) === 1); await p.keyboard.down('Shift'); await M.click(vacio.x, 200, { button: 'right' }); await p.keyboard.up('Shift'); ve('Mayús suma a la cola, una sola vez', (await e(() => Q.ords())) === n + 2 && (await e(() => Q.ult()))[0].cola === true);
    q = await donde(en); await M.click(q.x, q.y, { button: 'right' }); o = (await e(() => Q.ult()))[0]; ve('clic derecho en un enemigo ataca', o.q === 'atacar' && o.blanco === en, o); await cuadros(); ve('cursor de ataque', await e(() => document.getElementById('campo').style.cursor.includes('ff5136')));
    await p.keyboard.press('a'); igual('A espera el clic', await e(() => J().entrada.modo), 'avanzar'); ve('y lo dice en pantalla', await p.isVisible('.modo')); await M.click(vacio.x, vacio.y); o = (await e(() => Q.ult()))[0]; igual('A + clic avanza', [o.q, await e(() => J().entrada.modo)], ['avanzar', null]); await p.keyboard.press('a'); await M.click(q.x, q.y); igual('A + clic en un enemigo lo ataca', (await e(() => Q.ult()))[0].q, 'atacar');
    n = await e(() => Q.ords()); await p.keyboard.press('a'); await p.keyboard.press('Escape'); ve('Esc cancela sin soltar la tropa', (await e(() => Q.ords() === J().ordenes.length && J().entrada.modo === null)) && (await sel()).length === 1); await p.keyboard.press('a'); await M.click(vacio.x, vacio.y, { button: 'right' }); igual('el clic derecho también cancela, sin mandar', [await e(() => Q.ords()), await e(() => J().entrada.modo)], [n, null]);
    for (const [k, w] of [['s', 'parar'], ['g', 'guardia'], ['x', 'dispersar']]) { await p.keyboard.press(k); igual(k.toUpperCase() + ' manda ' + w, (await e(() => Q.ult()))[0].q, w); } await p.click('.ordenes [data-q=guardia]'); igual('el botón hace lo mismo', (await e(() => Q.ult()))[0].q, 'guardia');
    await p.keyboard.press('Escape'); n = await e(() => Q.ords()); await M.click(vacio.x, vacio.y, { button: 'right' }); await p.keyboard.press('s'); igual('sin nada elegido no manda', await e(() => Q.ords()), n);
    await donde(tq); await p.keyboard.press('q'); n = await e(() => Q.ords()); await M.move(900, 120); await M.down({ button: 'right' }); await M.move(930, 460, { steps: 5 }); await cuadros(); ve('muestra la línea de formación', await e(() => J().marcas.puestos?.puntos.length === 30)); await M.up({ button: 'right' }); const L = await e((n) => J().ordenes.slice(n + 1), n), ids = L.flatMap((x) => x.ids); ve('la línea manda a cada uno a su puesto', L.length > 5 && new Set(ids).size === 30 && ids.length === 30 && new Set(L.map((x) => x.z.toFixed(1))).size > 4, L.length); ve('la vista previa se va', await e(() => J().marcas.puestos === null));
    n = await e(() => Q.ords()); await M.move(900, 200); await M.down({ button: 'right' }); await M.move(918, 204); await M.up({ button: 'right' }); igual('mover el mouse un pelo con el derecho sigue siendo un clic', await e(() => Q.ords()), n + 1);
    n = await e(() => Q.ords()); await M.move(900, 200); await M.down({ button: 'right' }); await M.move(950, 215, { steps: 3 }); await M.move(1000, 230, { steps: 3 }); await M.up({ button: 'right' }); const F = (await e((n) => J().ordenes.slice(n + 1), n)).flatMap((x) => Array(x.ids.length).fill([x.x, x.z])), an = (k) => Math.max(...F.map((v) => v[k])) - Math.min(...F.map((v) => v[k])); ve('una línea corta no los pone en fila india', F.length === 30 && an(0) < 45 && an(1) < 45, [an(0), an(1)]);

    /* cámara */
    await e(() => J().camara.va(0, 0, { ya: true, dist: 95 })); await cuadros(3); const mueve = async (f, t = 300) => { const a = await foco(); await f(); await p.waitForTimeout(t); await cuadros(2); const c = await foco(); return [c.x - a.x, c.z - a.z]; };
    let d = await mueve(async () => { await M.move(640, 300); await p.keyboard.down('ArrowRight'); }); await p.keyboard.up('ArrowRight'); ve('flecha derecha', d[0] > 3 && Math.abs(d[1]) < 1, d); await p.waitForTimeout(300); d = await mueve(async () => {}); ve('soltar la flecha frena', Math.hypot(...d) < 1.5, d); d = await mueve(() => p.keyboard.press('w')); ve('W no mueve la cámara', Math.hypot(...d) < 0.5, d);
    d = await mueve(() => M.move(640, 2)); ve('borde de arriba', d[1] < -3, d); await M.move(640, 300); await p.waitForTimeout(400); d = await mueve(() => M.move(1278, 300)); ve('borde derecho', d[0] > 3, d); await e(() => document.documentElement.dispatchEvent(new MouseEvent('mouseleave'))); await p.waitForTimeout(300); d = await mueve(async () => {}); ve('si el mouse sale del marco, para', Math.hypot(...d) < 0.5, d); await M.move(640, 300);
    await p.keyboard.down('ArrowLeft'); await cuadros(); await e(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(400); d = await mueve(async () => {}); ve('perder el foco no deja la tecla trabada', Math.hypot(...d) < 0.5, d); await p.keyboard.up('ArrowLeft');
    await e(() => J().camara.va(0, 0, { ya: true, dist: 95 })); await cuadros(3); const a = await e(() => J().camara.suelo(900, 200)); await M.move(900, 200); await M.wheel(0, -120); await M.wheel(0, -120); await p.waitForTimeout(900); const c = await e(() => ({ s: J().camara.suelo(900, 200), d: J().camara.dist })); ve('la rueda acerca hacia el cursor', c.d < 80 && Math.hypot(a.x - c.s.x, a.z - c.s.z) < 1.5, [a, c]);
    d = await mueve(() => e(() => { for (let i = 0; i < 6; i++) document.getElementById('campo').dispatchEvent(new WheelEvent('wheel', { deltaX: 12, deltaY: 3, clientX: 600, clientY: 300, cancelable: true })); }), 500); ve('dos dedos en el trackpad mueven', d[0] > 2, d); const d0 = await e(() => J().camara.dist); await e(() => { for (let i = 0; i < 6; i++) document.getElementById('campo').dispatchEvent(new WheelEvent('wheel', { deltaY: 6, ctrlKey: true, clientX: 600, clientY: 300, cancelable: true })); }); await p.waitForTimeout(500); ve('el pellizco acerca y aleja', (await e(() => J().camara.dist)) > d0 * 1.1);
    await e(() => J().camara.va(0, 0, { ya: true, dist: 95 })); await cuadros(4); await M.move(500, 300); const g = await e(() => J().camara.suelo(500, 300)); await M.down({ button: 'middle' }); await M.move(700, 380, { steps: 6 }); await p.waitForTimeout(600); const h = await e(() => J().camara.suelo(700, 380)); await M.up({ button: 'middle' }); ve('el botón del medio agarra el campo', Math.hypot(g.x - h.x, g.z - h.z) < 4, [g, h]);
    q = await donde(tq); await M.move(300, 60); await M.down(); await M.move(600, 300, { steps: 3 }); await e(() => window.dispatchEvent(new MouseEvent('mousemove', { buttons: 0, clientX: 640, clientY: 320 }))); ve('soltar afuera del marco cierra la caja', await e(() => !J().entrada.izq && !J().marcas.marco.visible)); await M.up();

    /* avisos, radar y barra */
    await e(() => J().P.eventos.push({ q: 'aviso', bando: 0, clase: 'atacan', x: 60, z: -40 })); await cuadros(3); ve('el aviso se lee', await p.isVisible('.aviso.mal')); await p.keyboard.press(' '); await cuadros(3); const av = await foco(); ve('Espacio va al último aviso', Math.hypot(av.x - 60, av.z + 40) < 3, av); await p.keyboard.press('Home'); await cuadros(4); const ho = await foco(); ve('Inicio vuelve a la tropa', ho.x < -150, ho);
    const r = await p.locator('.radar canvas').boundingBox(); await M.click(r.x + r.width * 0.75, r.y + r.height / 2); await cuadros(4); const fr = await foco(); ve('clic en el radar va', fr.x > 120 && Math.abs(fr.z) < 20, fr); await p.keyboard.press('q'); await M.click(r.x + r.width * 0.5, r.y + r.height * 0.5, { button: 'right' }); o = (await e(() => Q.ult()))[0]; ve('clic derecho en el radar manda', o.q === 'mover' && Math.abs(o.x) < 8 && Math.abs(o.z) < 8, o);
    await p.click('.tarjeta[data-t="3"]'); igual('la tarjeta deja sólo ese tipo', (await sel()).length, (await e(() => Q.de(0, 3))).length); const t0 = await e(() => J().P.t); await p.waitForTimeout(300); igual('la pausa frena el reloj', await e(() => J().P.t), t0); await p.keyboard.press('p'); await p.waitForTimeout(500); ve('y al seguir, anda', (await e(() => J().P.t)) > t0); await p.keyboard.press('F3'); igual('F3 acelera', await e(() => J().hud.factor), 2); await p.keyboard.press('.'); igual('y el punto no, que con base busca un obrero', await e(() => J().hud.factor), 2);
    const entra = () => e(() => { const v = ['.radar', '.elegido', '.ordenes', '.arriba', '.mandos'].map((s) => document.querySelector(s).getBoundingClientRect()); const c = (a, b) => a.right > b.left + 0.5 && b.right > a.left + 0.5 && a.bottom > b.top + 0.5 && b.bottom > a.top + 0.5; return v.every((r) => r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5) && !v.some((a, i) => v.some((b, j) => i < j && c(a, b))); });
    await p.keyboard.press('q'); await cuadros(); ve('todo entra en 1280×720', await entra()); await p.setViewportSize({ width: 2560, height: 1440 }); await cuadros(3); ve('todo entra en 2560×1440', await entra()); await p.setViewportSize({ width: 1024, height: 700 }); await cuadros(3); ve('todo entra en 1024×700', await entra());
    /* prueba de rendimiento y final */
    await p.setViewportSize({ width: 800, height: 450 }); await e(() => { J().hud._empieza('prueba'); }); await cuadros(2); ve('la prueba pone 200 y las manejan dos computadoras', await e(() => J().P.tope === 200 && J().P.ias.length === 2)); await e(() => { const r = J().hud.prueba; r.dura = 1; r.t = 0; }); await p.waitForSelector('[data-v=resultado]:not([hidden])', { timeout: 60000 }); const txt = await p.inputValue('[data-v=resultado] textarea'); ve('el texto trae lo que hace falta', ['Promedio', '1 % más lento', 'Placa', 'Pantalla', 'Calidad: Baja'].every((x) => txt.includes(x)), txt);
    await p.setViewportSize({ width: 1280, height: 720 }); await e(() => J().hud._empieza('partida')); await cuadros(2); await e(() => { const P = J().P; for (const i of Q.de(1)) P.mata(i, 0); }); await p.waitForSelector('[data-v=final]:not([hidden])', { timeout: 30000 }); igual('ganar se dice', await p.textContent('[data-v=final] h1'), 'Victoria'); await p.click('[data-a=otra]'); await cuadros(2); ve('Otra vez arranca de nuevo', await e(() => J().P.t < 3 && !J().hud.abierto && Q.de(1).length === 30));
    igual('sin errores en la página', errores, []); await p.close();

    /* celular */
    const cel = await (await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })).newPage(); await cel.goto(web.url); await cel.waitForFunction(() => window.J, null, { timeout: 60000 }); ve('en el celular avisa que es para PC', await cel.isVisible('[data-v=celular]')); await cel.tap('[data-a=mirar]'); await cel.waitForFunction(() => J().P); ve('y deja mirar', await cel.evaluate(() => J().op.modo === 'mirar' && !J().hud.abierto && J().P.ias.length === 2));
    const f0 = await cel.evaluate(() => ({ ...J().camara.foco })); await cel.evaluate(() => { const c = document.getElementById('campo'), t = (x, y) => new Touch({ identifier: 1, target: c, clientX: x, clientY: y }), d = (n, v) => c.dispatchEvent(new TouchEvent(n, { touches: v, changedTouches: v, cancelable: true, bubbles: true })); d('touchstart', [t(200, 400)]); d('touchmove', [t(150, 400)]); d('touchmove', [t(90, 400)]); d('touchend', []); }); await cel.waitForTimeout(500); ve('un dedo mueve la cámara', (await cel.evaluate(() => J().camara.foco.x)) > f0.x + 3);
  } finally { await b.close(); web.cierra(); }
}
console.log(`${mal ? 'MAL' : 'bien'}  mando: ${bien} de ${bien + mal}`); process.exitCode = mal ? 1 : 0;
