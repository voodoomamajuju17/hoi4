/**
 * Junta las piezas y lleva el reloj.
 *
 * El núcleo avanza de a pasos fijos de 1/20 de segundo y el dibujo va aparte, a lo que dé la pantalla: cada cuadro se dibuja entre el paso anterior y el último.
 * Si la máquina no llega, se dan hasta cinco pasos por cuadro y lo que falte se descarta: el juego va más lento, pero no se cuelga persiguiendo al reloj.
 */
import { arma as armaMapa } from './nucleo/mapas.js';
import { TIPOS, F, LADO, CELDA } from './nucleo/datos.js';
import { Partida, DT } from './nucleo/partida.js';
import { pelotonDe, vivosDe } from './nucleo/propio/unico.js';
import './nucleo/estratega.js';                         // la computadora de la partida: se engancha sola en Partida.Estratega
import { Motor, sugiere } from './vista/motor.js';
import { Camara, GIRO } from './vista/camara.js';
import { Terreno } from './vista/terreno.js';
import { Unidades } from './vista/unidades.js';
import { Edificios } from './vista/edificios.js';
import { Campos } from './vista/campos.js';
import { Efectos } from './vista/efectos.js';
import { Marcas } from './vista/marcas.js';
import { Sonido } from './vista/sonido.js';
import { Seleccion } from './mando/seleccion.js';
import { Entrada } from './mando/entrada.js';
import { Hud } from './mando/hud.js';
import { conDedos } from './mando/dedos.js';
import { despliega, encuadre, primera } from './despliegue.js';
import { vidriera } from './vidriera.js';
import { Surtido } from './surtido.js';
import { Propias } from './vista/propio/todas.js';
import { suyo } from './mando/ley.js';
import { AZAR, sortea } from './facciones/index.js';
import { Repetir } from './mando/repetir.js';        // guardar la partida, seguirla y volver a verla
import { esLugar, LUGAR } from './mando/mapas.js';

const PASOS = 5;                                        // por cuadro, como mucho
const MARCHA = 80;                                      // la prueba de rendimiento se saltea la marcha: hasta el primer tiro, o hasta estos segundos
const PROPIO = new URLSearchParams(location.search).get('propio') === '1';   // el modo escondido: cada facción con sus reglas. Se mira una vez, al cargar; no se guarda, y sin esto nada lo nombra
const PIDE = new URLSearchParams(location.search).get('mapa');                // ?mapa=estrecho: con qué campo se abre, diga lo que diga la memoria. Después se cambia en el inicio, como cualquier otra opción
const NO_BAJO = 'No se pudo cargar el campo. Revisá la conexión y volvé a abrir la página.';
let canvas = document.getElementById('campo'); const respiro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));

const hud = new Hud(document.getElementById('hud'), { alEmpezar: empieza, alInicio: vuelve, alBando: () => { if (j && !j.op) asoma(); }, alCalidad: (c) => { motor.calidad(c); return c !== motor.nacio; }, sugiere, propio: PROPIO, mapa: PIDE, alMapa: campo });
const sonido = new Sonido({ bando: 0, propias: PROPIO }), alPerder = (si) => { if (si) hud.pausa(true); };
let motor = new Motor(canvas, { calidad: hud.op.calidad }); motor.alPerder = alPerder;
let mapa, camara, terreno, modelos, modelosEdi, j = null, turno = 0, viento = 0, callado = false;
let cual = hud.op.mapa, quiere = cual, mudando = false;   // en qué campo se está (el de la dirección; si no, el de la última vez; si no, la Estepa) · el que se pidió · se está armando otro
const surtido = new Surtido((m, e) => { modelos = m; modelosEdi = e; }, PROPIO);   // sólo las facciones que se están viendo
hud.sonido = sonido;                                    // los botones del inicio también suenan
const repite = new Repetir(hud, {
  propio: PROPIO,
  listo: () => lista, campo, mapa: () => mapa, camara: () => camara, juego: () => j, planta: despliega, inicio: vuelve, arma: (P, foco, op) => arma({ P, foco, giro: foco.giro }, op),
  foco: (P) => (P.modo === 'base' ? primera(P) : encuadre(P, [...P.lista[0].subarray(0, P.cuantas[0])])), prepara: async (facs) => { const este = ++turno; sonido.facciones(facs); await surtido.trae(facs, (f) => este === turno && hud.carga(f * 0.95, 'Trayendo la tropa')); if (este === turno && motor.nacio !== hud.op.calidad) await remonta(hud.op.calidad); },
});
addEventListener('pointerdown', () => sonido.arranca(), { once: true });

/* ---------------------------------------------------------------- carga */
let avance = 0, dice = 'Preparando el campo', cayo = false;
const progresa = (f, texto) => { avance = Math.max(avance, f); dice = texto ?? dice; if (!cayo && hud.raiz.dataset.ventana === 'carga') hud.carga(avance, dice); };   // si algo no bajó, lo que sigue llegando no tapa el aviso

/** Lo pesado de una sola vez, mientras la persona elige ejército. Cada tramo deja respirar a la página. */
async function carga() {
  const bajan = surtido.trae([hud.op.bando], (f) => progresa(0.45 + f * 0.4, 'Trayendo la tropa'));
  bajan.catch(() => {});                                // el error se mira más abajo, cuando toca esperarla
  await respiro(); mapa = armaMapa(cual); progresa(0.12);
  await respiro(); camara = new Camara(motor, mapa, { x: -60, z: 0, dist: 110 }); terreno = new Terreno(motor, mapa); progresa(0.42);
  await respiro(); await bajan; progresa(0.86, 'Últimos aprestos');
  await respiro(); Partida.calienta(mapa); progresa(0.94);
  await respiro(); arma(vidriera(mapa, surtido.facs[0], PROPIO), null); motor.renderer.compile(motor.escena, motor.camara); progresa(1);
  requestAnimationFrame(cuadro);
}

/**
 * El antialias y las texturas del campo se eligen al nacer el motor: para cambiar de calidad del todo hay que armar otro, con otro canvas. El mapa y los modelos sirven igual.
 * Con `otro`, además cambia el campo: el mapa nuevo se arma con el viejo todavía a la vista, y del viejo no queda nada, porque el suelo, el agua y la costa se van con su motor.
 */
async function remonta(calidad, otro = cual) {
  const viejo = motor, foco = { ...camara.foco, dist: camara.dist }, nace = otro === cual ? mapa : armaMapa(otro); if (j) { j.entrada?.suelta(); desarma(j); j = null; }
  const nuevo = canvas.cloneNode(false); canvas.replaceWith(nuevo); canvas = nuevo; viejo.suelta(); mapa = nace; cual = otro;
  motor = new Motor(canvas, { calidad }); motor.alPerder = alPerder; camara = new Camara(motor, mapa, foco); await respiro(); terreno = new Terreno(motor, mapa); await respiro();
}

/* ---------------------------------------------------------------- el campo */
/**
 * Cambiar de campo sin volver a abrir la página: lo pide el inicio (`alMapa`) o una partida guardada en otro. Devuelve la promesa de que ya está.
 * Los pedidos van en fila detrás de la carga, y cada uno mira qué se quiere cuando le toca: el que elige dos veces seguidas no arma el del medio. `lista` pasa a ser esa fila, así que `empieza` y las guardadas, que la esperan, nunca arman sobre un campo a medio hacer.
 */
function campo(k) {
  if (!esLugar(k)) return lista; quiere = k; hud.campo(k, k !== cual || mudando); if (k === cual && !mudando) return lista;
  const va = lista.then(muda); lista = va; va.catch((e) => { if (cayo) return; cayo = true; console.error(e); hud.falla?.(NO_BAJO); }); return va;
}
async function muda() {
  if (quiere === cual) return hud.campo(cual); const este = turno, k = quiere; mudando = true; avance = 0; progresa(0.08, `Preparando ${LUGAR[k].el}`);
  const foto = quieta(); if (j?.op) { hud.desconecta(); j.entrada?.suelta(); desarma(j); j = null; } hud.olvida();   // nadie lo pide con una partida a la vista (no hay botón); si pasara, se desarma ya mismo, que en el respiro que sigue no corra un cuadro con el tablero suelto. Y lo que el tablero guardaba de la última, afuera
  try { await respiro(); await remonta(hud.op.calidad, k); progresa(0.8); arma(vidriera(mapa, surtido.facs[0], PROPIO), null); motor.renderer.compile(motor.escena, motor.camara); progresa(1, 'Últimos aprestos'); }
  finally { mudando = false; hud.campo(quiere, quiere !== cual); if (foto) requestAnimationFrame(() => requestAnimationFrame(() => foto.remove())); }   // la foto se va cuando el campo nuevo ya se dibujó
  if (este === turno) asoma();                          // si mientras tanto eligió otra facción, ahora
}
/** La última imagen del campo que se va, quieta y encima del lienzo: mientras se arma el otro se ve eso y no un hueco. Es un dibujo plano: de la placa no guarda nada. */
function quieta() {
  if (!j || motor.perdido || !canvas.width) return null; const f = document.createElement('canvas'); f.width = canvas.width; f.height = canvas.height; f.className = 'quieto'; f.setAttribute('aria-hidden', 'true');
  try { motor.cuadro(); f.getContext('2d').drawImage(canvas, 0, 0); } catch { return null; } canvas.after(f); return f;   // recién dibujado y en la misma vuelta: después, el lienzo de la placa ya no se puede copiar
}

/* ---------------------------------------------------------------- partidas */
/** Todo lo que vive lo que dura una partida. `op` null: la escena de atrás del inicio, sin mando. Los campos se ven siempre (en el arenero también cortan el paso a los vehículos); los edificios también: sin base quedan los muros rotos y las piedras, que cubren igual. */
function arma({ P, foco, giro = GIRO }, op) {
  const antes = j, yo = op && op.modo !== 'partida' ? -1 : 0; antes?.entrada?.suelta();
  terreno.levanta(); const campos = new Campos(motor, P, mapa, { modelos: modelosEdi }), edificios = new Edificios(motor, modelosEdi, P, mapa, yo), unidades = new Unidades(motor, modelos, P, mapa, { edificios }), fx = new Efectos(motor, P, unidades, mapa, { edificios, bando: yo }), marcas = new Marcas(motor, P, unidades, mapa, { edificios });
  for (const L of [...P.edis, P.sitios]) for (const i of L) despeja(TIPOS[P.tipo[i]], P.x[i], P.z[i]);   // los que ya estaban al empezar no avisan
  j = { P, op, campos, edificios, unidades, fx, marcas, propio: P.conLey ? new Propias({ motor, P, mapa, yo: Math.max(0, yo), modelos: modelosEdi, marcas, edificios, unidades, fx, sonido, terreno }) : null, acu: 0, n: 0, tanda: 0, ms: 0 };
  if (antes) desarma(antes);                            // después de armar la nueva: así los sombreadores quedan compilados
  surtido.limpia();
  camara._meta.giro = camara.giro = giro; camara.va(foco.x, foco.z, { ya: true, dist: foco.dist }); sonido.P = P; sonido.seleccion = null;
  if (!op) return;
  const seleccion = (j.seleccion = new Seleccion(P, { bando: yo, tipos: TIPOS })); sonido.bando = sonido.ojo = yo; seleccion.junto = suyo(P, 0).junto ?? (P.conLey ? (P, i) => { const p = pelotonDe(P, i); return p && vivosDe(p); } : null);   // un pelotón se elige entero
  j.entrada = new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios, vistas: j.propio });
  hud.conecta({ P, mapa, camara, seleccion, motor, sonido, marcas, entrada: j.entrada, vistas: j.propio });
}
function desarma(o) { o.propio?.suelta(); o.marcas.suelta(); o.fx.suelta(); o.unidades.suelta(); o.edificios?.suelta(); o.campos.suelta(); }
/** Donde se pone un edificio no pueden quedar matas ni árboles asomando por el piso. */
function despeja(tipo, x, z) { terreno.despeja(x, z, LADO[tipo] * CELDA); }

async function empieza(op) {
  const este = ++turno; sonido.arranca(); hud.carga(avance, dice);
  try { await lista; } catch { return; } if (este !== turno) return;
  const rival = op.rival === AZAR ? sortea(op.bando) : op.rival, pelean = [op.bando, rival]; sonido.facciones(pelean); if (!surtido.tiene(pelean)) hud.carga(0, 'Trayendo la tropa');
  try { if (!(await surtido.trae(pelean, (f) => este === turno && hud.carga(f * 0.95, 'Trayendo la tropa')))) return; } catch (e) { if (este === turno) { console.warn(e); vuelve(); hud.inicio(); repite._dice('No se puede empezar', 'No bajó lo que hace falta para dibujarla. Revisá la conexión y probá otra vez.'); } return; }
  hud.carga(1, 'A sus puestos', true); await respiro(); if (este !== turno) return;
  if (motor.nacio !== op.calidad) { hud.carga(0.5, 'Cambiando la calidad', true); await respiro(); await remonta(op.calidad); if (este !== turno) return; hud.carga(1, 'A sus puestos', true); }
  // la prueba de rendimiento es siempre la misma batalla: si no, dos máquinas no se pueden comparar
  const semilla = op.modo === 'prueba' ? 7 : (op.semilla ?? (Date.now() ^ (Math.random() * 1e9)) >>> 0), base = op.juego === 'base', P = new Partida({ mapa, semilla, bandos: pelean.map((fac) => ({ fac })), modo: base ? 'base' : 'arenero', propio: PROPIO && op.propio && base && op.modo === 'partida' ? 1 : 0 });
  let foco; if (base) { P.arranca(); foco = primera(P); } else { const ids = [0, 1].map((b) => despliega(P, b, op.ejercito)); foco = encuadre(P, ids[0]); }
  if (op.modo !== 'partida') P.computadora(0, { nivel: 2 }); P.computadora(1, { nivel: op.nivel });
  // la prueba mide 40 s: si arrancara en las mesetas terminaría antes del primer tiro, y diría cómo anda la marcha y no la pelea
  if (op.modo === 'prueba') for (let tiro = false; P.t < MARCHA && !tiro;) { for (let k = 0; k < 100 && !tiro; k++) { P.paso(); tiro = P.eventos.some((e) => e.q === 'tiro'); P.eventos.length = 0; } hud.carga(P.t / MARCHA, 'Llevando la tropa al frente'); await respiro(); if (este !== turno) return; }
  if (op.modo === 'partida') repite.graba(P, op, semilla);   // antes del primer paso: de acá en más se anota todo lo que mande
  arma({ P, foco }, op); if (base && op.modo === 'partida' && conDedos()) hud.encuadra([{ ...mapa.bases[0], r: 9 }, ...P.campos.filter((c) => c.sitio === 'casa0' && c.k !== 'l')]);   // en un teléfono, lo que pide la guía (el trigal y los fierros) quedaba abajo de las barras
}
/** De vuelta al inicio. */
function vuelve() { turno++; hud.desconecta(); if (mapa && modelos) asoma(); }
/** La base de atrás del inicio, con la facción elegida. Si no se puede bajar, queda la que estaba: el aviso va al empezar, que es cuando hace falta. */
async function asoma() {
  let f = hud.op.bando; const este = turno;
  if (!j?.op && !surtido.tiene([f])) { await new Promise((k) => setTimeout(k, 450)); if (este !== turno || hud.op.bando !== f) return; }   // el que las recorre rápido no baja una por clic: son 2 o 3 MB cada una
  try { if (!(await surtido.trae([f]))) return; } catch (e) { console.info('no se pudo traer', f, e); if (!j?.op) return; f = surtido.facs[0]; }
  if (este === turno && !mudando && (j?.op || j?.P.bandos[0].fac !== f)) arma(vidriera(mapa, f, PROPIO), null);   // con el campo a medio cambiar no: `muda` la llama al terminar
}

/* ---------------------------------------------------------------- reloj */
let antes = performance.now();
function cuadro(ya) {
  requestAnimationFrame(cuadro); const dt = Math.min(0.25, Math.max(0, (ya - antes) / 1000)); antes = ya; if (!j || motor.perdido) return;
  if (repite.calcula) return;                           // está rehaciendo un tramo de una repetición: queda la última imagen
  avanza(dt); motor.cuadro();
}
/** Todo lo de un cuadro menos dibujarlo. `dt`: segundos de reloj de pared. */
function avanza(dt) {
  const { P, op, campos, edificios, unidades, fx, marcas, entrada, seleccion, propio } = j, sigue = !op || (hud.termino && op.modo !== 'prueba'), factor = sigue ? 1 : hud.factor, anda = dt * factor;   // detrás del cartel del final el campo sigue ardiendo
  if ((factor === 0) !== callado) { callado = factor === 0; sonido.pausa(callado); }
  j.acu += anda; let n = 0;
  repite.apura(j);                                      // a ×4 y ×8, cinco pasos por cuadro no alcanzan
  if (j.acu >= DT) {
    const t0 = performance.now(); while (j.acu >= DT && n < PASOS) { P.paso(); j.acu -= DT; n++; } if (j.acu >= DT) j.acu = 0;
    const ms = (performance.now() - t0) / n; j.ms = j.ms ? j.ms + (ms - j.ms) * 0.05 : ms; hud.msNucleo = j.ms;
  }
  const alfa = j.acu / DT; viento += factor ? dt : 0; j.n++;

  entrada?.actualiza(dt); camara.actualiza(Math.min(dt, 0.1)); if (op && P.fin && !j.mostro) muestra();
  for (const e of P.eventos) if (e.clase === 'atacan') { const s = camara.pantalla(e.x, mapa.alto(e.x, e.z), e.z), r = canvas.getBoundingClientRect(); e.visto = s.z <= 1 && s.x > 0 && s.x < r.width && s.y > 0 && s.y < r.height; }   // la pelea que se está mirando no necesita sirena
  for (const e of P.eventos) { hud.evento(e); unidades.evento(e); edificios?.evento(e); fx.evento(e); sonido.evento(e, camara); propio?.evento(e); if (e.q === 'cimientos') despeja(e.tipo, e.x, e.z); else if (e.q === 'muere' && (P.modo !== 'base' || esCentro(e))) j.ultima = e; }
  campos.actualiza(dt, camara); unidades.actualiza(alfa, anda, camara); edificios?.actualiza(alfa, anda, camara); P.eventos.length = 0; if (n) voltean(P);
  fx.actualiza(Math.min(anda, 0.1), camara); sonido.actualiza(dt, P, camara, seleccion);
  terreno.actualiza(viento, camara); if (entrada) marcas.actualiza(alfa, seleccion, entrada.sobre, propio && (() => propio.actualiza(alfa, anda, camara, entrada.obra))); hud.actualiza(dt);   // detrás del inicio, ni barras ni aros
}
/**
 * El final se ve donde fue: apenas cae lo último, la cámara va para allá. Antes de repartir los eventos, porque los efectos no hacen la explosión de lo que está fuera de cuadro; por eso, si está lejos, salta en vez de deslizarse,
 * y se le pasa la cámara nueva a los efectos (con tiempo cero). El cartel espera: ver Hud._cierre.
 */
const esCentro = (e) => F.casa[typeof e.tipo === 'string' ? TIPOS.indexOf(e.tipo) : e.tipo] === 1;
function muestra() {
  j.mostro = true; const { P, fx } = j, cae = P.fin.por === 'centro' ? esCentro : P.fin.por ? () => false : () => true, u = P.eventos.findLast((e) => e.q === 'muere' && cae(e)) ?? (P.fin.por === 'pueblos' || P.fin.por === 'rinde' ? null : j.ultima); if (!u) return; const visto = u !== j.ultima || fx.enCuadro(u.x, mapa.alto(u.x, u.z), u.z, 0.6);
  const lejos = Math.hypot(u.x - camara.foco.x, u.z - camara.foco.z); if (lejos > camara.dist * 0.15 || camara.dist < 75) camara.va(u.x, u.z, { dist: 90, ya: lejos > camara.dist * 0.4 }); fx.actualiza(0, camara); if (!visto) fx.evento(u);   // cayó un paso antes de darse por terminada, fuera de cuadro: la explosión todavía no se hizo
}
/** Los vehículos que andan se llevan por delante los árboles sueltos. Se miran por tandas: uno de cada seis por vez. La cuenta es propia: con la de cuadros, a 40 por segundo siempre tocaban los mismos. */
function voltean(P) {
  j.tanda = (j.tanda + 1) % 6; for (let i = j.tanda; i < P.tope; i += 6) { const t = P.tipo[i]; if (!P.vivo[i] || F.clase[t] !== 1 || Math.abs(P.vel[i]) < 1) continue; terreno.voltea(P.x[i], P.z[i], F.radio[t] + 0.65, Math.sin(P.giro[i]) * P.vel[i], Math.cos(P.giro[i]) * P.vel[i]); }
}

/* ---------------------------------------------------------------- arranque */
hud.inicio();
let lista = carga();
lista.catch((e) => { cayo = true; console.error(e); hud.falla?.(NO_BAJO); });
/** Para las pruebas y para mirar por dentro desde la consola. */
window.arenero = { get j() { return j; }, get mapa() { return mapa; }, get terreno() { return terreno; }, get motor() { return motor; }, hud, sonido, TIPOS, get camara() { return camara; }, get lista() { return lista; }, surtido, campo,
  /** Adelanta `seg` segundos sin dibujar, de a cuadros de `dt`. */
  corre(seg, dt = 1 / 30) { for (let k = Math.round(seg / dt); k > 0; k--) avanza(dt); antes = performance.now(); } };
window.arenero.repite = repite;
