/**
 * Junta las piezas y lleva el reloj.
 *
 * El núcleo avanza de a pasos fijos de 1/20 de segundo y el dibujo va aparte, a lo que dé la pantalla: cada cuadro se dibuja entre el paso anterior y el último.
 * Si la máquina no llega, se dan hasta cinco pasos por cuadro y lo que falte se descarta: el juego va más lento, pero no se cuelga persiguiendo al reloj.
 */
import { estepa } from './nucleo/mapa.js';
import { TIPOS } from './nucleo/datos.js';
import { Partida, DT } from './nucleo/partida.js';
import { Motor, sugiere } from './vista/motor.js';
import { Camara, GIRO } from './vista/camara.js';
import { Terreno } from './vista/terreno.js';
import { Unidades } from './vista/unidades.js';
import { Modelos } from './vista/modelos.js';
import { Efectos } from './vista/efectos.js';
import { Marcas } from './vista/marcas.js';
import { Sonido } from './vista/sonido.js';
import { Seleccion } from './mando/seleccion.js';
import { Entrada } from './mando/entrada.js';
import { Hud } from './mando/hud.js';
import { despliega, encuadre } from './despliegue.js';
import { vidriera } from './vidriera.js';

const PASOS = 5;                                        // por cuadro, como mucho
const MARCHA = 80;                                      // la prueba de rendimiento se saltea la marcha: hasta el primer tiro, o hasta estos segundos
let canvas = document.getElementById('campo'); const respiro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));

const hud = new Hud(document.getElementById('hud'), { alEmpezar: empieza, alInicio: vuelve, alBando: () => { if (j && !j.op) arma(vidriera(mapa, hud.op.bando), null); }, alCalidad: (c) => { motor.calidad(c); return c !== motor.nacio; }, sugiere });
const sonido = new Sonido({ bando: 0 }), alPerder = (si) => { if (si) hud.pausa(true); };
let motor = new Motor(canvas, { calidad: hud.op.calidad }); motor.alPerder = alPerder;
let mapa, camara, terreno, modelos, j = null, turno = 0, viento = 0, callado = false;
hud.sonido = sonido;                                    // los botones del inicio también suenan
addEventListener('pointerdown', () => sonido.arranca(), { once: true });

/* ---------------------------------------------------------------- carga */
let avance = 0, dice = 'Preparando el campo', cayo = false;
const progresa = (f, texto) => { avance = Math.max(avance, f); dice = texto ?? dice; if (!cayo && hud.raiz.dataset.ventana === 'carga') hud.carga(avance, dice); };   // si algo no bajó, lo que sigue llegando no tapa el aviso

/** Lo pesado de una sola vez, mientras la persona elige ejército. Cada tramo deja respirar a la página. */
async function carga() {
  const bajan = Modelos.traer(['EFE', 'ASC'], (f) => progresa(0.45 + f * 0.4, 'Trayendo la tropa'));
  bajan.catch(() => {});                                // el error se mira más abajo, cuando toca esperarla
  await respiro(); mapa = estepa(1); progresa(0.12);
  await respiro(); camara = new Camara(motor, mapa, { x: -60, z: 0, dist: 110 }); terreno = new Terreno(motor, mapa); progresa(0.42);
  await respiro(); modelos = await bajan; progresa(0.86, 'Últimos aprestos');
  await respiro(); Partida.calienta(mapa); progresa(0.94);
  await respiro(); arma(vidriera(mapa, hud.op.bando), null); motor.renderer.compile(motor.escena, motor.camara); progresa(1);
  requestAnimationFrame(cuadro);
}

/** El antialias y las texturas del campo se eligen al nacer el motor: para cambiar de calidad del todo hay que armar otro, con otro canvas. El mapa y los modelos sirven igual. */
async function remonta(calidad) {
  const viejo = motor, foco = { ...camara.foco, dist: camara.dist }; if (j) { j.entrada?.suelta(); desarma(j); j = null; }
  const nuevo = canvas.cloneNode(false); canvas.replaceWith(nuevo); canvas = nuevo; viejo.suelta();
  motor = new Motor(canvas, { calidad }); motor.alPerder = alPerder; camara = new Camara(motor, mapa, foco); await respiro(); terreno = new Terreno(motor, mapa); await respiro();
}

/* ---------------------------------------------------------------- partidas */
/** Todo lo que vive lo que dura una partida. `op` null: la escena de atrás del inicio, sin mando. */
function arma({ P, foco, giro = GIRO }, op) {
  const antes = j; antes?.entrada?.suelta();
  terreno.levanta(); const unidades = new Unidades(motor, modelos, P, mapa), fx = new Efectos(motor, P, unidades, mapa), marcas = new Marcas(motor, P, unidades, mapa);
  j = { P, op, unidades, fx, marcas, acu: 0, n: 0, tanda: 0, ms: 0 };
  if (antes) desarma(antes);                            // después de armar la nueva: así los sombreadores quedan compilados
  camara._meta.giro = camara.giro = giro; camara.va(foco.x, foco.z, { ya: true, dist: foco.dist }); sonido.P = P; sonido.seleccion = null;
  if (!op) return;
  const yo = op.modo === 'partida' ? 0 : -1, seleccion = (j.seleccion = new Seleccion(P, { bando: yo, tipos: TIPOS })); sonido.bando = yo;
  j.entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud });
  hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada: j.entrada });
}
function desarma(o) { o.marcas.suelta(); o.fx.suelta(); o.unidades.suelta(); }

async function empieza(op) {
  const este = ++turno; sonido.arranca(); hud.carga(avance, dice);
  try { await lista; } catch { return; } if (este !== turno) return;
  hud.carga(1, 'A sus puestos'); await respiro(); if (este !== turno) return;
  if (motor.nacio !== op.calidad) { hud.carga(0.5, 'Cambiando la calidad'); await respiro(); await remonta(op.calidad); hud.carga(1, 'A sus puestos'); }
  // la prueba de rendimiento es siempre la misma batalla: si no, dos máquinas no se pueden comparar
  const semilla = op.modo === 'prueba' ? 7 : (op.semilla ?? (Date.now() ^ (Math.random() * 1e9)) >>> 0), P = new Partida({ mapa, semilla, bandos: [{ fac: op.bando }, { fac: op.rival }] });
  const ids = [0, 1].map((b) => despliega(P, b, op.ejercito));
  if (op.modo !== 'partida') P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: op.nivel });
  // la prueba mide 40 s: si arrancara en las mesetas terminaría antes del primer tiro, y diría cómo anda la marcha y no la pelea
  if (op.modo === 'prueba') for (let tiro = false; P.t < MARCHA && !tiro;) { for (let k = 0; k < 100 && !tiro; k++) { P.paso(); tiro = P.eventos.some((e) => e.q === 'tiro'); P.eventos.length = 0; } hud.carga(P.t / MARCHA, 'Llevando la tropa al frente'); await respiro(); if (este !== turno) return; }
  arma({ P, foco: encuadre(P, ids[0]) }, op);
}
/** De vuelta al inicio. */
function vuelve() { turno++; hud.desconecta(); if (mapa && modelos) arma(vidriera(mapa, hud.op.bando), null); }

/* ---------------------------------------------------------------- reloj */
let antes = performance.now();
function cuadro(ya) {
  requestAnimationFrame(cuadro); const dt = Math.min(0.25, Math.max(0, (ya - antes) / 1000)); antes = ya; if (!j || motor.perdido) return;
  avanza(dt); motor.cuadro();
}
/** Todo lo de un cuadro menos dibujarlo. `dt`: segundos de reloj de pared. */
function avanza(dt) {
  const { P, op, unidades, fx, marcas, entrada, seleccion } = j, sigue = !op || (hud.termino && op.modo !== 'prueba'), factor = sigue ? 1 : hud.factor, anda = dt * factor;   // detrás del cartel del final el campo sigue ardiendo
  if ((factor === 0) !== callado) { callado = factor === 0; sonido.pausa(callado); }
  if (op && sigue && !j.mostro) { j.mostro = true; const u = j.ultima; if (u && Math.hypot(u.x - camara.foco.x, u.z - camara.foco.z) > camara.dist * 0.4) camara.va(u.x, u.z, { dist: 90 }); }   // el final se ve donde fue

  j.acu += anda; let n = 0;
  if (j.acu >= DT) {
    const t0 = performance.now(); while (j.acu >= DT && n < PASOS) { P.paso(); j.acu -= DT; n++; } if (j.acu >= DT) j.acu = 0;
    const ms = (performance.now() - t0) / n; j.ms = j.ms ? j.ms + (ms - j.ms) * 0.05 : ms; hud.msNucleo = j.ms;
  }
  const alfa = j.acu / DT; viento += factor ? dt : 0; j.n++;

  entrada?.actualiza(dt); camara.actualiza(Math.min(dt, 0.1));
  for (const e of P.eventos) { hud.evento(e); unidades.evento(e); fx.evento(e); sonido.evento(e, camara); if (e.q === 'muere') j.ultima = e; }
  unidades.actualiza(alfa, anda, camara); P.eventos.length = 0; if (n) voltean(P);
  fx.actualiza(Math.min(anda, 0.1), camara); sonido.actualiza(dt, P, camara, seleccion);
  terreno.actualiza(viento, camara); marcas.actualiza(alfa, seleccion, entrada ? entrada.sobre : -1); hud.actualiza(dt);
}
/** Los vehículos que andan se llevan por delante los árboles sueltos. Se miran por tandas: uno de cada seis por vez. La cuenta es propia: con la de cuadros, a 40 por segundo siempre tocaban los mismos. */
function voltean(P) {
  j.tanda = (j.tanda + 1) % 6; for (let i = j.tanda; i < P.tope; i += 6) { const t = P.tipo[i]; if (!P.vivo[i] || (t !== 2 && t !== 3 && t !== 4) || Math.abs(P.vel[i]) < 1) continue; terreno.voltea(P.x[i], P.z[i], t === 2 ? 1.9 : 2.5, Math.sin(P.giro[i]) * P.vel[i], Math.cos(P.giro[i]) * P.vel[i]); }
}

/* ---------------------------------------------------------------- arranque */
hud.inicio();
const lista = carga();
lista.catch((e) => { cayo = true; console.error(e); hud.falla?.('No se pudo cargar el campo. Revisá la conexión y volvé a abrir la página.'); });
/** Para las pruebas y para mirar por dentro desde la consola. */
window.arenero = { get j() { return j; }, get mapa() { return mapa; }, get terreno() { return terreno; }, get motor() { return motor; }, hud, sonido, get camara() { return camara; }, lista,
  /** Adelanta `seg` segundos sin dibujar, de a cuadros de `dt`. */
  corre(seg, dt = 1 / 30) { for (let k = Math.round(seg / dt); k > 0; k--) avanza(dt); antes = performance.now(); } };
