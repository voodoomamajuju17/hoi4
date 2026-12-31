
/**
 * La prueba de rendimiento: 40 segundos de una batalla entre dos computadoras, con la cámara siempre en el mismo recorrido.
 * Mide con su propio reloj el tiempo entre cuadros; los primeros segundos no cuentan, porque la placa todavía está preparando los sombreadores.
 */
import { lugarDe } from './mapas.js';

const CALIENTA = 3;
/** Lo que mide, en segundos, y de a cuántos por bando: el inicio lo cuenta y main.js lo planta. */
export const DURA = 40, TAMANO = 100;
const suave = (t) => t * t * (3 - 2 * t), num = (v, d = 1) => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });

export class Rendimiento {
  constructor({ P, camara, motor, dura = DURA }) {
    Object.assign(this, { P, camara, motor, dura }); this.t = -CALIENTA; this.ms = []; this.antes = 0; this.cortes = 0; this.dib = 0; this.tri = 0; this.empezo = vivas(P); this.x = this.z = null;
    this.tapa = () => { if (document.hidden) this.tapada = true; }; document.addEventListener('visibilitychange', this.tapa); this.d0 = camara.dist; this.auto = motor?.escalaAuto; if (motor) { motor.escalaAuto = false; motor.escala = 1; motor._sucio = true; }   // resolución fija: si no, el motor la baja solo y el número miente
  }
  get listo() { return this.t >= this.dura; }
  /** Segundos que faltan, para mostrar. */
  get falta() { return Math.ceil(this.t < 0 ? this.dura : this.dura - this.t); }

  actualiza() {
    const ya = performance.now(), dt = this.antes ? ya - this.antes : 0; this.antes = ya; if (this.listo) return;
    if (this.tapada && !document.hidden) { this.cortes++; this.tapada = false; }   // la pestaña quedó tapada: ese cuadro no dice nada de la máquina
    else { if (this.t >= 0 && dt > 0) { this.ms.push(dt); const m = this.motor?.medida; if (m) { this.dib = Math.max(this.dib, m.dibujos || 0); this.tri = Math.max(this.tri, m.triangulos || 0); } } this.t += dt / 1000; }
    this._camara(Math.min(dt, 100) / 1000); if (this.listo) this.suelta();
  }
  suelta() { document.removeEventListener('visibilitychange', this.tapa); this.quedan = vivas(this.P); if (this.motor) this.motor.escalaAuto = this.auto; }
  /** Sigue a la tropa propia, se mete en la pelea, sube para verla entera y la recorre de costado. */
  _camara(dt) {
    const P = this.P, c = this.camara, t = Math.max(0, this.t), v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < P.tope; i++) if (P.vivo[i]) for (const k of P.estado[i] === 2 ? [P.bando[i], 2] : [P.bando[i]]) { v[k][0] += P.x[i]; v[k][1] += P.z[i]; v[k][2]++; }
    const [a, b, f] = v.map(([x, z, n]) => (n ? { x: x / n, z: z / n } : null)), medio = f ?? (a && b ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : a ?? b ?? { x: 0, z: 0 });
    let q = t < 8 ? a ?? medio : medio, d = t < 8 ? 62 : t < 20 ? 44 : t < 30 ? 125 : 72, l = t < 20 ? Math.sin(t * 0.5) * 12 : t < 30 ? 0 : Math.sin((t - 30) * 0.62) * 42; const e = a && b ? Math.hypot(b.x - a.x, b.z - a.z) || 1 : 1, ux = a && b ? (b.x - a.x) / e : 1, uz = a && b ? (b.z - a.z) / e : 0;
    const m = { x: q.x - uz * l, z: q.z + ux * l }, k = 1 - Math.exp(-dt * 1.5); this.x = this.x == null ? m.x : this.x + (m.x - this.x) * k; this.z = this.z == null ? m.z : this.z + (m.z - this.z) * k; this.d = (this.d ?? this.d0) + (d - (this.d ?? this.d0)) * suave(Math.min(1, k * 1.6));
    c.va(this.x, this.z, { dist: this.d });
  }

  cuentas() {
    const v = [...this.ms].sort((a, b) => b - a), s = v.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(v.length * 0.01)), p = v.slice(0, n).reduce((a, b) => a + b, 0) / n;
    return { promedio: v.length ? 1000 / (s / v.length) : 0, lento: p ? 1000 / p : 0, peor: v[0] ?? 0, cuadros: v.length };
  }
  /** Para copiar y pegar en un mensaje. */
  texto({ calidad = '?', nucleo } = {}) {
    const c = this.cuentas(), m = this.motor, el = m?.canvas ?? m?.renderer?.domElement, L = ['Magallanes desde arriba, prueba de rendimiento',
      `Promedio: ${num(c.promedio)} cuadros por segundo`, `1 % más lento: ${num(c.lento)}`, `Peor cuadro: ${num(c.peor, 0)} ms`, `Placa: ${placa(m)}`,
      `Pantalla: ${el?.clientWidth ?? innerWidth} × ${el?.clientHeight ?? innerHeight}, dibujada a ${el?.width ?? '?'} × ${el?.height ?? '?'}`, `Calidad: ${calidad}`, `Campo: ${lugarDe(this.P.mapa).n}`, `Unidades: ${this.empezo} al empezar, ${this.quedan ?? vivas(this.P)} al terminar`];   // el campo también: con mar no cuesta lo mismo, y dos medidas en campos distintos no se comparan
    if (this.dib) L.push(`Por cuadro, como mucho: ${this.dib} dibujos y ${num(this.tri / 1e6, 2)} millones de triángulos`);
    if (nucleo) L.push(`Cuentas de la batalla: ${num(nucleo)} ms por paso`);
    L.push(`Navegador: ${navegador()}`); if (this.cortes) L.push('Ojo: la ventana quedó tapada un rato. Conviene repetirla.'); return L.join('\n');
  }
}
const vivas = (P) => { let n = 0; for (let i = 0; i < P.tope; i++) n += P.vivo[i]; return n; };
export function placa(motor) {
  try { const gl = motor.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), s = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); return String(s).replace(/^ANGLE \((.*)\)$/, '$1').replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/ Direct3D.*$/i, '').trim(); } catch { return 'no la dice el navegador'; }
}
function navegador() {
  const u = navigator.userAgent, v = /Edg\/(\d+)/.exec(u) ? `Edge ${/Edg\/(\d+)/.exec(u)[1]}` : /Firefox\/(\d+)/.exec(u) ? `Firefox ${RegExp.$1}` : /Chrome\/(\d+)/.exec(u) ? `Chrome ${RegExp.$1}` : /Version\/([\d.]+).*Safari/.exec(u) ? `Safari ${RegExp.$1}` : 'otro';
  return `${v} en ${/Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac OS/.test(u) ? 'Mac' : 'Linux'}`;
}
