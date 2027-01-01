/** Texturas de los efectos, hechas al arrancar: nada que bajar. Un atlas de 4 × 4 celdas y un ruido que se repite. */
import * as THREE from 'three';

/** Celdas del atlas. Las de humo guardan rg = normal, b = detalle (come el humo al morir), a = forma. */
export const C = { humo: 0, humos: 4, polvo: 4, polvos: 2, brillo: 6, estrella: 7, lengua: 8, chispa: 9, aro: 10, tierra: 11 };
const LADO = 128, FILAS = 4;

const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const suave = (a, b, v) => { const k = lim((v - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Ruido de valor que se repite cada `per` unidades. */
function ruidoDe(semilla, per) {
  const g = new Float32Array(per * per);
  let s = semilla >>> 0;
  for (let i = 0; i < g.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = (s >>> 8) / 16777216; }
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), u = x - ix, v = y - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    const m = (n) => ((n % per) + per) % per, x0 = m(ix), x1 = m(ix + 1), y0 = m(iy) * per, y1 = m(iy + 1) * per;
    return (g[y0 + x0] * (1 - a) + g[y0 + x1] * a) * (1 - b) + (g[y1 + x0] * (1 - a) + g[y1 + x1] * a) * b;
  };
}
function nubes(semilla, base, octavas) {
  const capas = []; for (let o = 0; o < octavas; o++) capas.push(ruidoDe(semilla + o * 77, base << o));
  return (x, y) => { let v = 0, a = 0.5, t = 0; for (let o = 0; o < octavas; o++) { v += capas[o](x * (1 << o), y * (1 << o)) * a; t += a; a *= 0.55; } return v / t; };
}

/** Un copo de humo: bolas juntas, deformadas con ruido, de las que se saca la normal. */
function copo(px, ox, oy, semilla, flojo) {
  const f = nubes(semilla, 4, 5), h = new Float32Array(LADO * LADO), bolas = [];
  let s = semilla * 9301 + 49297; const az = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 9; i++) { const a = az() * 6.283, r = Math.sqrt(az()) * 0.5; bolas.push([Math.cos(a) * r, Math.sin(a) * r, 0.24 + az() * 0.22]); }
  bolas.push([0, 0, 0.5]);
  for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
    let x = (i + 0.5) / LADO * 2 - 1, y = (j + 0.5) / LADO * 2 - 1;
    const n1 = f(i / LADO * 4, j / LADO * 4) - 0.5, n2 = f(i / LADO * 4 + 1.7, j / LADO * 4 + 2.3) - 0.5;
    x += n1 * (flojo ? 0.7 : 0.42); y += n2 * (flojo ? 0.7 : 0.42);
    let v = 0; for (const b of bolas) { const d = b[2] * b[2] - (x - b[0]) ** 2 - (y - b[1]) ** 2; if (d > 0) v += d * 2.4; }
    h[j * LADO + i] = Math.sqrt(v);
  }
  for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
    const k = j * LADO + i, x = (i + 0.5) / LADO * 2 - 1, y = (j + 0.5) / LADO * 2 - 1, r = Math.hypot(x, y);
    const g = (a, b) => h[lim(b, 0, LADO - 1) * LADO + lim(a, 0, LADO - 1)];
    let nx = (g(i - 2, j) - g(i + 2, j)) * 5, ny = (g(i, j - 2) - g(i, j + 2)) * 5;
    nx = nx * 0.6 + x * 0.75; ny = ny * 0.6 + y * 0.75;
    const l = Math.max(1, Math.hypot(nx, ny) / 0.96), borde = 1 - suave(0.72, 0.97, r);
    const forma = (flojo ? suave(0.02, 0.85, h[k]) * 0.8 : suave(0.03, 0.5, h[k])) * borde;
    pon(px, ox + i, oy + j, (nx / l) * 0.5 + 0.5, (ny / l) * 0.5 + 0.5, lim(f(i / LADO * 4 + 0.6, j / LADO * 4) * 1.5 - 0.25), forma);
  }
}
function pon(px, x, y, r, g, b, a) { const k = (y * LADO * FILAS + x) * 4; px[k] = r * 255; px[k + 1] = g * 255; px[k + 2] = b * 255; px[k + 3] = lim(a) * 255; }

/** Celdas de brillo: sólo importa a. */
const FORMAS = {
  brillo: (x, y, r) => Math.pow(lim(1 - r), 2.4),
  estrella: (x, y, r, a, f) => { const p = Math.pow(Math.abs(Math.cos(a * 4.5 + 0.4)), 12) * lim(f(a * 1.4 + 9, 3.5) * 2.2 - 0.6); return lim(suave(0.14 + p * 0.8, 0.02, r) * 0.8 + Math.pow(lim(1 - r * 2.2), 1.6)) * (1 - suave(0.8, 0.98, r)); },
  // lengua de fuego: nace a la izquierda y se abre hacia +x
  lengua: (x, y, r, a, f) => { const u = (x + 0.92) / 1.8; if (u < 0 || u > 1) return 0; const an = 0.1 + 0.5 * Math.sin(Math.pow(u, 0.62) * 3.1416) * (0.3 + f(u * 6, y * 3 + 2) * 1.3); return lim(suave(an, an * 0.1, Math.abs(y + (f(u * 5 + 3, 1) - 0.5) * 0.8 * u))) * suave(1, 0.55, u) * suave(0, 0.05, u); },
  chispa: (x, y) => suave(0.42, 0, Math.abs(y)) * suave(1, 0.1, Math.abs(x)),
  aro: (x, y, r, a, f) => suave(0.62, 0.86, r) * suave(0.98, 0.88, r) * (0.55 + f(a * 1.9 + 6, r * 2) * 0.7),
  // salpicada de tierra: chorros que se abren desde el centro
  tierra: (x, y, r, a, f) => { const p = f(a * 2.55 + 8, 0.5); return lim(suave(0.45 + p * 0.65, 0.1, r) * (0.35 + 0.9 * f(a * 5.1 + 16, r * 5))) * (1 - suave(0.82, 0.98, r)); },
};

/* Las dos texturas son siempre las mismas: se hacen una vez y las comparten todas las partidas. */
let elAtlas, elRuido, lasCifras;
export const atlas = () => (elAtlas ??= haceAtlas()), ruido = () => (elRuido ??= haceRuido()), cifras = () => (lasCifras ??= haceCifras());

function haceAtlas() {
  const N = LADO * FILAS, px = new Uint8Array(N * N * 4);
  for (let c = 0; c < C.humos; c++) copo(px, c * LADO, 0, 11 + c * 31, false);
  for (let c = 0; c < C.polvos; c++) copo(px, c * LADO, LADO, 211 + c * 53, true);
  const f = nubes(5, 4, 4);
  for (const q in FORMAS) {
    const c = C[q], ox = (c % FILAS) * LADO, oy = (c / FILAS | 0) * LADO;
    for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
      const x = (i + 0.5) / LADO * 2 - 1, y = (j + 0.5) / LADO * 2 - 1, r = Math.hypot(x, y);
      pon(px, ox + i, oy + j, 0.5, 0.5, lim(f(i / 32, j / 32) * 1.4 - 0.2), FORMAS[q](x, y, r, Math.atan2(y, x), f));
    }
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Ruido que se repite: r grueso, g fino, b muy fino. */
function haceRuido() {
  const N = 128, px = new Uint8Array(N * N * 4), a = nubes(3, 4, 4), b = nubes(91, 8, 4), c = nubes(17, 32, 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4; px[k] = lim(a(i / 32, j / 32) * 1.5 - 0.25) * 255; px[k + 1] = lim(b(i / 16, j / 16) * 1.5 - 0.25) * 255; px[k + 2] = c(i / 4, j / 4) * 255; px[k + 3] = 255; }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Los diez números y el más, en fila: r la cifra, g la cifra con su borde. Con eso cualquier número sale de un solo cuadrado. */
export const CIFRAS = 11;
function haceCifras() {
  const W = 28, H = 40, c = document.createElement('canvas'); c.width = W * CIFRAS; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, H);
  x.font = '700 condensed 38px "Saira", "Arial Narrow", "Liberation Sans Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#0f0'; x.fillStyle = '#ff0';
  [...'0123456789+'].forEach((t, i) => { const a = x.measureText(t).width, k = Math.min(1, (W - 7) / a); x.save(); x.beginPath(); x.rect(i * W, 0, W, H); x.clip(); x.translate((i + 0.5) * W, H / 2 + 2); x.scale(k, 1); x.strokeText(t, 0, 0); x.fillText(t, 0, 0); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; return t;
}
