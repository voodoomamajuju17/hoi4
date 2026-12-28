/** La cadena entera con las piezas de verdad: Partida, Terreno, Unidades, Efectos, Marcas y Sonido en vivo; Edificios y Campos. Lo maneja real.cjs. */
import { Efectos } from '../../src/vista/efectos.js';
import { Sonido } from '../../src/vista/sonido.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Terreno } from '../../src/vista/terreno.js';
import { Unidades } from '../../src/vista/unidades.js';
import { Modelos } from '../../src/vista/modelos.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { TIPOS } from '../../src/nucleo/datos.js';
import { Partida, DT } from '../../src/nucleo/partida.js';
import { Marcas } from '../../src/vista/marcas.js';
import { Campos } from '../../src/vista/campos.js';
import { Edificios } from '../../src/vista/edificios.js';
import { ModelosEdi } from '../../src/vista/modelosedi.js';

const mapa = estepa(1), motor = new Motor(document.querySelector('canvas'), { calidad: 'media', escalaAuto: false }), camara = new Camara(motor, mapa), sonido = new Sonido();
let P, uni, fx, edi, marcas, matas, terreno, modelos, medi, sel = { ids: new Set(), mira: -1, edificio: -1, version: 0 }, junta = 0, reloj = 0; const ms = { fx: [], son: [] }, vistos = {}, corte = (v, q) => +([...v].sort((a, b) => a - b)[Math.floor(v.length * q)] ?? 0).toFixed(3);
document.onclick = () => sonido.arranca();
const gente = (n) => (i) => (i < n * 0.5 ? 'fus' : i < n * 0.65 ? 'at' : i < n * 0.82 ? 'exp' : 'tan');
window.B = {
  async trae() { medi = await ModelosEdi.traer(['EFE', 'ASC'], null, { base: '/public/edificios/' }); modelos = await Modelos.traer(['EFE', 'ASC'], null, { base: '/public/unidades/' }); terreno = new Terreno(motor, mapa); await sonido.listo; return Object.keys(sonido.M).length; },
  /** n por bando, enfrentados alrededor de (x, z), que avanzan uno contra el otro. */
  batalla(n, x = 0, z = 0, lejos = 55, ancho = 80) {
    this.limpia(); P = new Partida({ mapa, semilla: 7 }); const q = gente(n), ids = [[], []];
    for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) { const t = q(i), a = P.crea(b, t, x + ((i * 0.618) % 1 - 0.5) * ancho, z + (b ? 1 : -1) * (lejos + (t === 'tan' ? 0 : t === 'exp' ? 6 : 12)), b ? Math.PI : 0); if (a >= 0) ids[b].push(a); }
    uni = new Unidades(motor, modelos, P, mapa); fx = new Efectos(motor, P, uni, mapa); for (let b = 0; b < 2; b++) P.orden(b, { q: 'avanzar', ids: ids[b], x, z }); return ids.map((v) => v.length);
  },
  limpia() { for (const o of [uni, fx, edi, marcas, matas]) o?.suelta(); edi = marcas = matas = null; ms.fx.length = ms.son.length = 0; for (const q in vistos) delete vistos[q]; },
  /**
   * Una partida con base de verdad, jugada por un guion: los dos bandos juntan, levantan y sacan tropa, con plata de regalo para llegar rápido a donde hay de todo.
   * `seg`: cuántos segundos se adelantan antes de mirar.
   */
  base(seg) {
    this.limpia(); P = new Partida({ mapa, semilla: 5, modo: 'base' }); P.arranca(); for (const b of [0, 1]) P.eco[b].et = 3;
    edi = new Edificios(motor, medi, P, mapa); matas = new Campos(motor, P, mapa); uni = new Unidades(motor, modelos, P, mapa, { edificios: edi }); fx = new Efectos(motor, P, uni, mapa, { edificios: edi, bando: 0 }); marcas = new Marcas(motor, P, uni, mapa, { edificios: edi }); sonido.P = P;
    const plan = ['vivienda', 'cuartel', 'deposito', 'vivienda', 'fabrica', 'huerta', 'nido', 'vivienda', 'arsenal', 'pista', 'canon', 'vivienda', 'vivienda'], van = [0, 0], saca = { centro: ['obr'], cuartel: ['fus', 'at'], fabrica: ['tan', 'exp', 'art'], pista: ['nav'] }, r = { niega: {} };
    this.guion = () => { for (const b of [0, 1]) { const E = P.eco[b]; for (const k of ['c', 'h', 'l']) E.r[k] = Math.max(E.r[k], 900); const G = []; for (let a = 0; a < P.cuantas[b]; a++) { const i = P.lista[b][a]; if (TIPOS[P.tipo[i]] === 'obr') G.push(i); }
      const obra = P.edis[b].some((e) => P.obra[e] < 1), C = P.edis[b].find((e) => TIPOS[P.tipo[e]] === 'centro'); if (C === undefined) continue; if (!obra && van[b] < plan.length && G.length > 4) { const s = b ? -1 : 1; for (let n = 0; n < 60; n++) { const a = n * 0.7, R = 18 + n * 0.8, x = P.x[C] + Math.sin(a) * R * s, z = P.z[C] + Math.cos(a) * R; if (P.cabe(b, plan[van[b]], x, z) !== '') continue; if (P.orden(b, { q: 'construir', tipo: plan[van[b]], x, z, ids: G.slice(0, 3) }) !== false) van[b]++; else r.niega[P.no] = (r.niega[P.no] ?? 0) + 1; break; } }
      for (const e of P.edis[b]) { const L = saca[TIPOS[P.tipo[e]]]; if (L && P.obra[e] >= 1 && P.cola[e].length < 2 && !(L[0] === 'obr' && G.length > 20)) P.orden(b, { q: 'producir', edif: e, k: L[(P.n / 20 + e) % L.length | 0], n: 1 }); } } };
    for (let k = 0; k < seg * 20; k++) { if (k % 20 === 0) this.guion(); P.paso(); P.eventos.length = 0; } r.t = P.t; r.edis = P.edis.map((L) => L.map((e) => TIPOS[P.tipo[e]]).join(' ')); r.tropa = P.cuantas.slice(); return r;
  },
  /** La tropa de los dos se cita al lado de la base del bando 0. */
  asalto() { const C = P.edis[0][0], tropa = (b) => Array.from(P.lista[b].slice(0, P.cuantas[b])).filter((i) => TIPOS[P.tipo[i]] !== 'obr'), x = P.x[C], z = P.z[C]; const v = tropa(1); let k = 0; for (const i of v) { P.x[i] = P.px[i] = x + 62 + (k % 5) * 6; P.z[i] = P.pz[i] = z - 14 + ((k / 5) | 0) * 6; k++; } P.orden(1, { q: 'avanzar', ids: v, x, z }); P.orden(0, { q: 'avanzar', ids: tropa(0), x: x + 40, z }); return v.length; },
  P: () => P, sel, marcas: () => marcas, fx: () => fx, ve: (dx, dz, dist, giro) => { const C = P.edis[0][0]; B.mira(P.x[C] + dx, P.z[C] + dz, dist, giro); },
  /** Una columna que cruza el campo sin pelear: para mirar huellas y polvo. */
  columna() { this.batalla(1, 0, 0, 200); const ids = []; for (let i = 0; i < 12; i++) ids.push(P.crea(0, i < 6 ? 'tan' : 'exp', -46 + (i % 6) * 9, i < 6 ? -36 : -52, Math.PI / 2)); P.orden(0, { q: 'mover', ids, x: 70, z: 0 }); },
  mira(x, z, dist, giro = Math.PI) { camara._meta.giro = camara.giro = giro; camara.va(x, z, { ya: true, dist }); },
  /** El bucle del juego, con el reloj a mano. */
  corre(seg, dt = 1 / 30) {
    for (let k = Math.round(seg / dt); k--;) {
      junta += dt; reloj += dt; while (junta >= DT) { junta -= DT; if (edi && P.n % 20 === 0) this.guion(); P.paso(); } camara.actualiza(dt); const a = performance.now(); for (const e of P.eventos) { vistos[e.q] = (vistos[e.q] ?? 0) + 1; uni.evento(e); edi?.evento(e); fx.evento(e); } const b = performance.now(); for (const e of P.eventos) sonido.evento(e, camara); sonido.actualiza(dt, P, camara); const c = performance.now(); matas?.actualiza();
      uni.actualiza(junta / DT, dt, camara); edi?.actualiza(junta / DT, dt, camara); P.eventos.length = 0; const d = performance.now(); fx.actualiza(dt, camara); const f = performance.now() - d + b - a; marcas?.actualiza(junta / DT, sel, -1); ms.fx.push(f); ms.son.push(c - b);
    }
    terreno.actualiza(reloj, camara); motor.cuadro();
  },
  /** Sin el reloj congelado: `seg` segundos de verdad, para oír en vivo y medir lo que sale. */
  async vivo(seg) {
    const c = sonido.ctx, an = c.createAnalyser(); an.fftSize = 32768; sonido.sale.connect(an); const d = new Float32Array(an.fftSize); let pico = 0, voces = 0, antes = performance.now(); const fin = antes + seg * 1000;
    while (performance.now() < fin) { await new Promise((r) => setTimeout(r, 30)); const t = performance.now(), dt = Math.min(0.1, (t - antes) / 1000); antes = t; junta += dt; while (junta >= DT) { junta -= DT; P.paso(); } for (const e of P.eventos) sonido.evento(e, camara); P.eventos.length = 0; sonido.actualiza(dt, P, camara); let v = 0; for (const f in sonido.voces) for (const w of sonido.voces[f]) if (w.fin > c.currentTime) v++; voces = Math.max(voces, v); an.getFloatTimeDomainData(d); for (const x of d) pico = Math.max(pico, Math.abs(x)); }
    return { estado: c.state, pico: +(20 * Math.log10(pico + 1e-6)).toFixed(1), vocesMax: voces };
  },
  cuenta() { motor.cuadro(); const con = motor.medida.dibujos; fx.capas.forEach((c) => (c.malla.userData.v = c.malla.visible, c.malla.visible = false)); motor.cuadro(); const sin = motor.medida.dibujos; fx.capas.forEach((c) => (c.malla.visible = c.malla.userData.v)); motor.cuadro(); return { vivas: P.cuantas.slice(), bajas: P.bajas.slice(), dibujosTotal: con, triangulos: motor.medida.triangulos, dibujosEfectos: con - sin, 'ms por cuadro (mitad, 95 %)': { efectos: [corte(ms.fx, 0.5), corte(ms.fx, 0.95)], sonido: [corte(ms.son, 0.5), corte(ms.son, 0.95)] }, vistos, ...fx.medida() }; },
};
window.listo = true;
