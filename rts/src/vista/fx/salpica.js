/**
 * Lo que pega en el agua no levanta tierra ni deja quemado: levanta espuma, deja un redondel que se abre y se va. Se engancha a Efectos una sola vez, y sólo en un mapa con agua:
 * se fija dónde nace cada partícula y, si es de tierra o de polvo y cae en el mar, la cambia por agua. Así ningún efecto de los que ya hay, ni de los que vengan, tiene que enterarse. Los números son a ojo.
 */
import { MARCA } from './capas.js';
import { C } from './texturas.js';
import { lineal } from './colores.js';
import { az, HUELLA, POLVO, POLVO2, POLVAREDA, TIERRA, R } from './paleta.js';

const ESPUMA = lineal(0xdfe8e6), ROCIO = lineal(0xb4c6c6), GOTA = lineal(0xc3d2d1), CHORRO = [0.3, 0.37, 0.38];
const ENTERO = 1.4;                                                         // metros de agua desde los que un resto se hunde del todo. Con menos, se queda apoyado en el fondo
const hondura = (mapa, x, z) => (mapa.agua ? mapa.agua.nivel - mapa.agua.fondo(x, z) : 0);

export function salpica(fx) {
  const mapa = fx.mapa, { humo, fuego, pedazos, suelo } = fx, en = (x, z) => hondura(mapa, x, z) > 0.12, H = humo.pon.bind(humo), F = fuego.pon.bind(fuego), P = pedazos.pon.bind(pedazos), S = suelo.pon.bind(suelo);
  const barro = new Set([TIERRA, POLVO, POLVO2, POLVAREDA]);
  humo.pon = (t, x, y, z, vx, vy, vz, vida, s0, s1, freno, sube, celda, calor, col, alfa) => barro.has(col) && en(x, z) ? H(t, x, y, z, vx * 0.7, vy * (col === TIERRA ? 1.5 : 1), vz * 0.7, vida * 0.75, s0 * 0.8, s1 * 0.8, freno, Math.min(sube, 0) - 1.2, celda, 0, col === TIERRA ? ESPUMA : ROCIO, alfa * (col === TIERRA ? 0.8 : 0.6)) : H(t, x, y, z, vx, vy, vz, vida, s0, s1, freno, sube, celda, calor, col, alfa);
  fuego.pon = (t, x, y, z, vx, vy, vz, vida, s0, s1, freno, cae, celda, largo, corre, col, alfa) => (col === TIERRA && en(x, z) ? F(t, x, y, z, vx, vy * 1.6, vz, vida * 1.7, s0, s1 * 1.25, freno, cae, celda, largo, corre, CHORRO, alfa) : F(t, x, y, z, vx, vy, vz, vida, s0, s1, freno, cae, celda, largo, corre, col, alfa));
  // el pedazo que cae al mar se hunde ahí mismo y deja su redondel; los de tierra, además, son gotas
  pedazos.pon = (t, x, y, z, vx, vy, vz, cae, tam, vida, calor, col) => {
    const X = x + vx * cae, Z = z + vz * cae; if (!en(X, Z)) return P(t, x, y, z, vx, vy, vz, cae, tam, vida, calor, col); const agua = col === TIERRA;
    P(t, x, y, z, vx, vy, vz, cae, agua ? tam * 0.7 : tam, cae + 0.04, agua ? 0 : calor, agua ? GOTA : col); if (!agua && tam > 0.08) S(0, MARCA.aro, t + cae, X, Z, 0.7 + tam * 3, 0.7 + tam * 3, R() * 6, 0.9, ESPUMA, 0.6);
  };
  // en el agua no queda quemado. Al borde tampoco, si se metería: la marca se apoya en la superficie y quedaría flotando
  suelo.pon = (anillo, tipo, t, x, z, ma, ml, giro, vida, col, alfa, corrida) => { if (tipo === MARCA.quemadura && hondura(mapa, x, z) > -0.03 * ma) return; if (col === HUELLA && en(x, z)) return; return S(anillo, tipo, t, x, z, ma, ml, giro, vida, barro.has(col) && en(x, z) ? ESPUMA : col, alfa, corrida); };

  const terron = fx._terron, estrella = fx._estrella;
  fx._terron = function (t, x, g, z, k) {
    terron.call(this, t, x, g, z, k); if (!en(x, z)) return;
    for (let i = 0; i < 3; i++) H(t + 0.03 * i, x + az(-0.2, 0.2), g + 0.2, z + az(-0.2, 0.2), az(-0.5, 0.5), az(8, 13) * k, az(-0.5, 0.5), az(0.7, 1), 0.35 * k, az(0.8, 1.2) * k, 2.6, -4, C.polvo + (R() * 2 | 0), 0, ESPUMA, 0.85);   // la columna
    S(0, MARCA.aro, t, x, z, 3.4 * k, 3.4 * k, R() * 6, 1.5, ESPUMA, 0.9); S(0, MARCA.aro, t + 0.22, x, z, 5.2 * k, 5.2 * k, R() * 6, 2.1, ESPUMA, 0.5); S(0, MARCA.quemadura, t + 0.12, x, z, 1.5 * k, 1.5 * k, R() * 6, 4.5, ROCIO, 0.45);
  };
  /** La Nave que cae en lo hondo humea un par de segundos y se va a pique. */
  fx._estrella = function (x, z) {
    estrella.call(this, x, z); if (!en(x, z)) return; const r = this.restos, t = this.t; if (this.enCuadro(x, mapa.alto(x, z), z, 0.35)) this._terron(t, x, mapa.alto(x, z), z, 2);
    if (hondura(mapa, x, z) > ENTERO) for (let o = 0; o < r.length; o += 6) if (Math.abs(r[o] - x) < 0.1 && Math.abs(r[o + 1] - z) < 0.1 && r[o + 3] > 0) r[o + 3] = Math.min(r[o + 3], t - r[o + 2] + 2.6);
  };
}
/** El resto de una Nave que acaba de tocar el agua: en lo hondo se hunde enseguida; en lo playo se apoya en el fondo y se queda, como en tierra. `dura`: a los cuántos segundos se empieza a hundir un resto. */
export function alAgua(mapa, r, dura) { const h = hondura(mapa, r.x, r.z); if (h > ENTERO) r.t = Math.max(r.t, dura - 0.8); else if (h > 0) r.hu = h * 0.85; }
