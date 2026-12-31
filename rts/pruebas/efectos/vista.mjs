/**
 * Lo de la vista que se puede mirar sin dibujar: de quién es cada color y qué placas arrancan en baja. Uso: node pruebas/efectos/vista.mjs
 * Las marcas van por dueño y no por facción: lo tuyo verde y lo ajeno rojo, juegues con quien juegues, y para quien no distingue esos dos tonos el filo claro de lo ajeno tiene que alcanzar.
 */
import { FILO, MARCA, deQuien, marcaDe } from '../../src/vista/fx/bandos.js';
import { esFloja } from '../../src/vista/motor.js';
import { BASE, JUNTOS } from '../../src/vista/fx/base.js';
import { OBREROS } from '../../src/nucleo/tablas.js';
import { readFileSync } from 'node:fs';
let mal = 0, n = 0; const mira = (que, si, mas = '') => { n++; if (!si) mal++; console.log(`${si ? '  ' : 'NO'} ${que}${mas ? ': ' + mas : ''}`); };

// ---- de quién es
mira('lo propio es propio y lo ajeno, ajeno, desde los dos lados', [0, 1].every((yo) => deQuien(yo, yo) === 'propio' && deQuien(1 - yo, yo) === 'ajeno' && deQuien(2, yo) === 'nadie' && marcaDe(yo, yo) === MARCA.propio && marcaDe(1 - yo, yo) === MARCA.ajeno));
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), rgb = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)), luz = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], contra = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const OJOS = {   // cómo ve quien no distingue rojo de verde: matrices de Machado y otros (2009), severidad completa, sobre luz lineal
  'vista común': [[1, 0, 0], [0, 1, 0], [0, 0, 1]], protanopía: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]], deuteranopía: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const PASTO = rgb('#847436'), TIERRA = rgb('#8b7356');   // la mediana de los pedazos más claros de pasto y de camino, medida en capturas del juego a pleno sol
for (const ojo in OJOS) {
  const ve = (c) => luz(OJOS[ojo].map((f) => f[0] * c[0] + f[1] * c[1] + f[2] * c[2])), p = ve(rgb(MARCA.propio)), f = ve(rgb(FILO)), a = ve(rgb(MARCA.ajeno)), fondo = [PASTO, TIERRA].map(ve);
  mira(`${ojo}: lo propio y el filo de lo ajeno se despegan del suelo`, fondo.every((q) => contra(p, q) > 3 && contra(f, q) > 3), `propio ${fondo.map((q) => contra(p, q).toFixed(1)).join(' y ')}, filo ${fondo.map((q) => contra(f, q).toFixed(1)).join(' y ')}`);
  mira(`${ojo}: el verde y el rojo tienen distinta luz`, contra(p, a) > 1.6, contra(p, a).toFixed(1));
}
{ // nadie más escribe esos colores a mano: si no, se vuelven a separar
  const L = ['marcas', 'efectos', 'edificios', 'unidades', 'fx/base', 'fx/colores', '../mando/radar', '../mando/final', '../mando/hud'].filter((k) => { const s = readFileSync(new URL(`../../src/vista/${k}.js`, import.meta.url), 'utf8').toLowerCase(); return [MARCA.propio, MARCA.ajeno].some((c) => s.includes(c.slice(1))); });
  mira('los colores de las marcas salen todos de fx/bandos.js', !L.length, L.join(', '));
}

{ // y arriba igual que en el campo: con la Comuna, un pueblo propio salía en rojo arriba y en verde en el radar
  const css = readFileSync(new URL('../../src/mando/estilo.css', import.meta.url), 'utf8'), con = (k) => css.includes(`.pueblos [data-${k}=propio]`) && css.includes(`.pueblos [data-${k}=ajeno]`);
  mira('los pueblos de arriba y sus tomas, por dueño y no por facción', con('de') && con('toma') && !/\.(pueblos|fuerza)[^{,]*\[?data-(fac|toma)=[A-Z]{3}/.test(css) && css.includes(MARCA.propio) && css.includes(MARCA.ajeno));
}

// ---- los carteles de lo que se junta: treinta obreros descargando no son treinta carteles, y no se pierde nada en la cuenta
{
  const v = [], fx = Object.assign(Object.create(BASE), { monton: [], bando: 0, lejos: 40, mapa: { alto: () => 0 }, enCuadro: () => true, numeros: { pon: (t, x, y, z, n) => v.push({ t, x, n }) } }), cada = 14 / 30; let dejo = 0, sig = 0, k = 0;
  for (let t = 0; t < 61; t += 1 / 30) { if (t < 56 && t >= sig) { fx._descarga(t, { bando: 0, k: 'h', n: OBREROS, x: (k % 5) - 2, z: k % 3 }); dejo += OBREROS; sig += cada; k++; } fx._montones(t); }
  const suma = v.reduce((s, c) => s + c.n, 0), entre = Math.min(...v.slice(1).map((c, i) => c.t - v[i].t));
  mira(`${k} descargas en un lugar dan ${v.length} carteles, uno cada ${JUNTOS.cada} s`, v[0].t === 0 && v.length <= 56 / JUNTOS.cada + 2 && entre >= JUNTOS.cada - 0.05); mira('y entre todos suman lo que entró', Math.abs(suma - dejo) < 1e-6, `${suma} y ${dejo}`); mira('de un lugar donde no descarga nadie no queda nada', !fx.monton.length);
  v.length = 0; fx._descarga(100, { bando: 0, k: 'h', n: 6, x: 0, z: 0 }); fx._descarga(100, { bando: 0, k: 'c', n: 6, x: 0, z: 0 }); fx._descarga(100, { bando: 0, k: 'h', n: 6, x: JUNTOS.cerca * 3, z: 0 }); fx._descarga(100, { bando: 1, k: 'h', n: 6, x: 0, z: 0 }); mira('otro recurso u otro Depósito van aparte, y lo del otro no se cuenta', v.length === 3, v.length);
}

// ---- la barricada que se cae: no deja escombros. Una vez los pidió, no hay de su tamaño, y se trababa la pantalla
{ const { Edificios } = await import('../../src/vista/edificios.js'), { TIPOS } = await import('../../src/nucleo/datos.js'), E = Object.assign(Object.create(Edificios.prototype), { t: 0, caen: [], escombros: [], modelos: { m: {} }, _pon() {} });
  let mal = ''; try { for (const roto of [true, false]) { E._cae({ id: 1, tipo: TIPOS.indexOf('barricada'), lado: 1, obra: 1, quema: 0, semilla: 0.3, m: { alto: 1 }, x: 0, y: 0, z: 0, suelo: 0 }, roto); for (let k = 0; k < 120; k++) E._cayendo(1 / 60); } } catch (e) { mal = String(e); } mira('la barricada volteada se va sin escombros', !mal && !E.caen.length && !E.escombros.length, mal); }

// ---- la placa: con estos nombres se arranca en baja, con los otros no
const FLOJAS = ['Intel UHD 620', 'AMD Radeon(TM) Graphics', 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'AMD Radeon(TM) Vega 8 Graphics', 'AMD Radeon(TM) RX Vega 10 Graphics', 'AMD Radeon(TM) R5 Graphics', 'AMD Radeon Graphics (radeonsi, renoir, LLVM 15.0.7, DRM 3.49)', 'AMD Radeon 780M Graphics', 'NVIDIA GeForce MX150', 'ANGLE (NVIDIA, NVIDIA GeForce MX450 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel(R) UHD Graphics 620', 'Intel(R) HD Graphics 4000', 'Mesa Intel(R) Iris(R) Xe Graphics (TGL GT2)', 'Google SwiftShader', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Mali-G57'];
const FUERTES = ['AMD Radeon RX 6600', 'ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Radeon RX Vega 64', 'AMD Radeon RX Vega', 'Radeon (TM) RX 480 Graphics', 'NVIDIA GeForce GTX 1060 6GB', 'NVIDIA GeForce RTX 3060/PCIe/SSE2', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4050 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel(R) Arc(TM) A750 Graphics', 'Apple M1', ''];
{ const L = FLOJAS.filter((k) => !esFloja(k)); mira(`${FLOJAS.length} placas flojas arrancan en baja`, !L.length, L.join(' | ')); } { const L = FUERTES.filter((k) => esFloja(k)); mira(`${FUERTES.length} que no lo son, en media`, !L.length, L.join(' | ')); }

console.log(mal ? `\n${mal} de ${n} controles mal` : `\n${n} controles bien`); process.exitCode = mal ? 1 : 0;
