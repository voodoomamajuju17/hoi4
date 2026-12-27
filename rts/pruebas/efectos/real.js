/** La cadena entera con las piezas de verdad: Partida, Terreno, Unidades, Efectos y Sonido en vivo. Lo maneja real.cjs. */
import { Efectos } from '../../src/vista/efectos.js';
import { Sonido } from '../../src/vista/sonido.js';
import { Motor } from '../../src/vista/motor.js';
import { Camara } from '../../src/vista/camara.js';
import { Terreno } from '../../src/vista/terreno.js';
import { Unidades } from '../../src/vista/unidades.js';
import { Modelos } from '../../src/vista/modelos.js';
import { estepa } from '../../src/nucleo/mapa.js';
import { Partida, DT } from '../../src/nucleo/partida.js';

const mapa = estepa(1), motor = new Motor(document.querySelector('canvas'), { calidad: 'media', escalaAuto: false }), camara = new Camara(motor, mapa), sonido = new Sonido();
let P, uni, fx, terreno, modelos, junta = 0, reloj = 0; const ms = { fx: [], son: [] }, vistos = {}, corte = (v, q) => +([...v].sort((a, b) => a - b)[Math.floor(v.length * q)] ?? 0).toFixed(3);
document.onclick = () => sonido.arranca();
const gente = (n) => (i) => (i < n * 0.5 ? 'fus' : i < n * 0.65 ? 'at' : i < n * 0.82 ? 'exp' : 'tan');
window.B = {
  async trae() { modelos = await Modelos.traer(['EFE', 'ASC'], null, { base: '/public/unidades/' }); terreno = new Terreno(motor, mapa); await sonido.listo; return Object.keys(sonido.M).length; },
  /** n por bando, enfrentados alrededor de (x, z), que avanzan uno contra el otro. */
  batalla(n, x = 0, z = 0, lejos = 55, ancho = 80) {
    if (uni) { motor.escena.remove(uni.grupo); fx.capas.forEach((c) => motor.escena.remove(c.malla)); }
    ms.fx.length = ms.son.length = 0; for (const q in vistos) delete vistos[q]; P = new Partida({ mapa, semilla: 7 }); const q = gente(n), ids = [[], []];
    for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) { const t = q(i), a = P.crea(b, t, x + ((i * 0.618) % 1 - 0.5) * ancho, z + (b ? 1 : -1) * (lejos + (t === 'tan' ? 0 : t === 'exp' ? 6 : 12)), b ? Math.PI : 0); if (a >= 0) ids[b].push(a); }
    uni = new Unidades(motor, modelos, P, mapa); fx = new Efectos(motor, P, uni, mapa); for (let b = 0; b < 2; b++) P.orden(b, { q: 'avanzar', ids: ids[b], x, z }); return ids.map((v) => v.length);
  },
  /** Una columna que cruza el campo sin pelear: para mirar huellas y polvo. */
  columna() { this.batalla(1, 0, 0, 200); const ids = []; for (let i = 0; i < 12; i++) ids.push(P.crea(0, i < 6 ? 'tan' : 'exp', -46 + (i % 6) * 9, i < 6 ? -36 : -52, Math.PI / 2)); P.orden(0, { q: 'mover', ids, x: 70, z: 0 }); },
  mira(x, z, dist, giro = Math.PI) { camara._meta.giro = camara.giro = giro; camara.va(x, z, { ya: true, dist }); },
  /** El bucle del juego, con el reloj a mano. */
  corre(seg, dt = 1 / 30) {
    for (let k = Math.round(seg / dt); k--;) {
      junta += dt; reloj += dt; while (junta >= DT) { junta -= DT; P.paso(); } camara.actualiza(dt); const a = performance.now(); for (const e of P.eventos) { vistos[e.q] = (vistos[e.q] ?? 0) + 1; fx.evento(e); } const b = performance.now(); for (const e of P.eventos) sonido.evento(e, camara); sonido.actualiza(dt, P, camara); const c = performance.now();
      uni.actualiza(junta / DT, dt, camara); P.eventos.length = 0; const d = performance.now(); fx.actualiza(dt, camara); const f = performance.now() - d + b - a; ms.fx.push(f); ms.son.push(c - b);
    }
    terreno.actualiza(reloj, camara); motor.cuadro();
  },
  /** Sin el reloj congelado: `seg` segundos de verdad, para oír en vivo y medir lo que sale. */
  async vivo(seg) {
    const c = sonido.ctx, an = c.createAnalyser(); an.fftSize = 32768; sonido.sale.connect(an); const d = new Float32Array(an.fftSize); let pico = 0, voces = 0, antes = performance.now(); const fin = antes + seg * 1000;
    while (performance.now() < fin) { await new Promise((r) => setTimeout(r, 30)); const t = performance.now(), dt = Math.min(0.1, (t - antes) / 1000); antes = t; junta += dt; while (junta >= DT) { junta -= DT; P.paso(); } for (const e of P.eventos) sonido.evento(e, camara); P.eventos.length = 0; sonido.actualiza(dt, P, camara); let v = 0; for (const f in sonido.voces) for (const w of sonido.voces[f]) if (w.fin > c.currentTime) v++; voces = Math.max(voces, v); an.getFloatTimeDomainData(d); for (const x of d) pico = Math.max(pico, Math.abs(x)); }
    return { estado: c.state, pico: +(20 * Math.log10(pico + 1e-6)).toFixed(1), vocesMax: voces };
  },
  cuenta() { motor.cuadro(); const con = motor.medida.dibujos; fx.capas.forEach((c) => (c.malla.userData.v = c.malla.visible, c.malla.visible = false)); motor.cuadro(); const sin = motor.medida.dibujos; fx.capas.forEach((c) => (c.malla.visible = c.malla.userData.v)); motor.cuadro(); return { vivas: P.cuantas.slice(), bajas: P.bajas.slice(), dibujosTotal: con, dibujosEfectos: con - sin, 'ms por cuadro (mitad, 95 %)': { efectos: [corte(ms.fx, 0.5), corte(ms.fx, 0.95)], sonido: [corte(ms.son, 0.5), corte(ms.son, 0.95)] }, vistos, ...fx.medida() }; },
};
window.listo = true;
