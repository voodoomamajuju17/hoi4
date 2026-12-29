/**
 * Las cuentas que cada navegador hace a su manera. El lenguaje sólo promete que `Math.sin`, `cos`, `atan2`, `exp`, `hypot`, `**` y compañía den «parecido»: con la última cifra distinta,
 * a los pocos minutos dos navegadores están mirando partidas distintas. Acá está todo hecho con sumas, productos, divisiones, `Math.sqrt` y redondeos, que dan lo mismo hasta la última cifra en todos lados.
 * Por eso en src/nucleo no se usan las otras: `tools/cuentas.mjs` las cambia solo, y pruebas/cuentas.mjs avisa si vuelve a aparecer una.
 *
 * Los nombres son los de Math, así el cambio es cambiar una palabra. La diferencia con las de Math no pasa de unas pocas unidades en la cifra dieciséis (en `pow` con un exponente quebrado, de unas cuarenta); lo que importa no es eso sino que sea siempre la misma.
 */
const PI = Math.PI, MEDIO = PI / 2, CUARTO = PI / 4, DOS_PI = 2 * PI;
// π/2 en tres pedazos: los dos primeros tienen pocas cifras y multiplicados por un entero dan exacto; el tercero es lo que a π/2 le falta en un número de la máquina
const A = Math.fround(MEDIO), B = MEDIO - A, C = 6.123233995736766e-17;
/** 1/n!, que es todo lo que hace falta para el seno, el coseno y la exponencial. */
const f = [1]; for (let n = 1; n < 20; n++) f.push(f[n - 1] / n);
const [, , f2, f3, f4, f5, f6, f7, f8, f9, f10, f11, f12, f13, f14, f15, f16, f17] = f;

/** Entre -π/4 y π/4. */
const seno = (r, q) => r - r * q * (f3 - q * (f5 - q * (f7 - q * (f9 - q * (f11 - q * (f13 - q * (f15 - q * f17)))))));
const coseno = (q) => 1 - q * (f2 - q * (f4 - q * (f6 - q * (f8 - q * (f10 - q * (f12 - q * (f14 - q * f16)))))));
/** `cuarto`: 0 para el seno, 1 para el coseno, que es el seno corrido un cuarto de vuelta. */
function onda(x, cuarto) {
  if (!(x < 1e7 && x > -1e7)) x %= DOS_PI;                                    // hasta ahí los pedazos de π/2 dan exacto. Más lejos esto ya no es el seno de Math, ni parecido: es un número entre -1 y 1, siempre el mismo
  const k = Math.round(x / MEDIO), r = x - k * A - k * B - k * C, q = r * r, n = (k + cuarto) & 3, v = n & 1 ? coseno(q) : seno(r, q); return n & 2 ? -v : v;
}
export const sin = (x) => onda(x, 0);
export const cos = (x) => onda(x, 1);
export const tan = (x) => onda(x, 0) / onda(x, 1);

/* El arco tangente parte de una tabla de 17 valores, uno cada 1/16: desde el más cercano falta tan poco que con seis términos sobra. */
const serie = (t) => { let s = 0; const q = t * t; for (let n = 41; n > 0; n -= 2) s = 1 / n - q * s; return t * s; }, mitad = (t) => t / (1 + Math.sqrt(1 + t * t));   // despacio, una sola vez: el arco de t es el doble del de `mitad(t)`
const ARCO = Float64Array.from({ length: 17 }, (_, i) => 4 * serie(mitad(mitad(i / 16))));
/** Entre 0 y 1. */
function arco(v) { const i = Math.round(v * 16), c = i / 16, t = (v - c) / (1 + v * c), q = t * t; return ARCO[i] + t * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q / 11))))); }
export function atan(x) { const v = x < 0 ? -x : x, a = v <= 1 ? arco(v) : v > 1 ? MEDIO - arco(1 / v) : NaN; return x < 0 ? -a : a; }
export function atan2(y, x) {
  const v = y < 0 ? -y : y, u = x < 0 ? -x : x; if (v === 0 && u === 0) return x < 0 || Object.is(x, -0) ? (y < 0 || Object.is(y, -0) ? -PI : PI) : y;
  let a = v === u ? CUARTO : v < u ? arco(v / u) : MEDIO - arco(u / v); if (x < 0) a = PI - a; return y < 0 || Object.is(y, -0) ? -a : a;
}
export const asin = (x) => atan2(x, Math.sqrt((1 - x) * (1 + x)));
export const acos = (x) => atan2(Math.sqrt((1 - x) * (1 + x)), x);

const LN2 = 0.6931471805599453, LA = Math.fround(LN2), LB = LN2 - LA, LC = 2.3190468138462996e-17;
/** 2 a la n, de -1022 a 1023: duplicar y partir al medio es exacto. */
const DOS = new Float64Array(2046); DOS[1022] = 1; for (let n = 1; n <= 1023; n++) { DOS[1022 + n] = 2 * DOS[1021 + n]; if (n < 1023) DOS[1022 - n] = DOS[1023 - n] / 2; }
export function exp(x) {
  if (x > 710) return Infinity; if (x < -746) return 0; if (x !== x) return NaN; const k = Math.round(x / LN2), r = x - k * LA - k * LB - k * LC;
  const e = 1 + r * (1 + r * (f2 + r * (f3 + r * (f4 + r * (f5 + r * (f6 + r * (f7 + r * (f8 + r * (f9 + r * (f10 + r * (f11 + r * (f12 + r * f13)))))))))))); return k < -1000 ? e * DOS[k + 1122] * DOS[922] : k > 1023 ? e * DOS[k + 1021] * 2 : e * DOS[k + 1022];   // en las dos puntas, en dos veces: 2 a la k sola no entra
}
export function log(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let k = 0; while (x >= 4294967296) { x /= 4294967296; k += 32; } while (x < 1 / 4294967296) { x *= 4294967296; k -= 32; } while (x > 1.5) { x /= 2; k++; } while (x < 0.75) { x *= 2; k--; }
  const s = (x - 1) / (x + 1), q = s * s; let v = 0; for (let n = 25; n > 1; n -= 2) v = q * (1 / n + v); return k * LA + (2 * s * (1 + v) + k * LB + k * LC);
}
export const log2 = (x) => log(x) / LN2, log10 = (x) => log(x) / 2.302585092994046;

/** x·x. Es lo que queda de `x ** 2`, que es casi todo lo que se eleva en el juego. */
export const cuad = (x) => x * x;
export function pow(x, y) {
  if (y === 0) return 1; if (y !== y) return NaN; const e = Math.abs(y), n = Math.floor(e);
  if (e <= 1024 && (e === n || (e - n === 0.5 && x >= 0))) { let v = e === n ? 1 : Math.sqrt(x), b = x; for (let k = n; k; k >>>= 1) { if (k & 1) v *= b; b *= b; } return y < 0 ? 1 / v : v; }   // enteros y «y medio»: con productos y una raíz, sin pasar por la exponencial
  return x > 0 ? exp(y * log(x)) : x === 0 ? (y > 0 ? 0 : Infinity) : e === n ? (e % 2 === 1 ? -1 : 1) * exp(y * log(-x)) : NaN;
}
export const cbrt = (x) => (x < 0 ? -pow(-x, 1 / 3) : pow(x, 1 / 3));
export function hypot(x, y = 0, ...mas) { let s = x * x + y * y; for (let i = 0; i < mas.length; i++) s += mas[i] * mas[i]; return Math.sqrt(s); }
