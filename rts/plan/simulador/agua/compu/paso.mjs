/**
 * Lo que cuesta un paso, computadora contra computadora, en un campo y en otro con las mismas semillas.
 *   node paso.mjs [--n 6] [--siempre] [--mapas estepa,estrecho]
 * Dice, por campo: milisegundos de procesador por paso (media, el 99 % y el peor), y lo mismo sólo de los pasos en que piensa la computadora.
 * Cuenta tiempo de procesador (process.cpuUsage), no de reloj: con la máquina ocupada el reloj miente. El primer paso de cada partida no entra (arma el mapa y las redes).
 */
import { juega } from '../../../../tools/cruces.mjs';
const A = process.argv.slice(2), dato = (k, si) => { const i = A.indexOf(k); return i < 0 ? si : A[i + 1]; }, n = +dato('--n', 6), mapas = dato('--mapas', 'estepa,estrecho').split(',');
for (const mapa of mapas) {
  const L = []; let pasos = 0, seg = 0;
  for (let k = 0; k < n; k++) { let a = null; const mira = () => { const b = process.cpuUsage(); if (a) L.push((b.user - a.user + b.system - a.system) / 1000); a = process.cpuUsage(); }; const r = await juega(['COMUN', 'COMUN'], { semilla: 1 + k, mapa, siempre: A.includes('--siempre'), mira }); pasos += r.t * 20; seg += r.t; }
  L.sort((x, y) => x - y); const med = L.reduce((x, y) => x + y, 0) / L.length;
  console.log(`${mapa}: ${n} partidas, ${L.length} pasos (${(seg / n / 60).toFixed(1)} min cada una): ${med.toFixed(2)} ms por paso de media, ${L[Math.floor(L.length * 0.5)].toFixed(2)} de mediana, ${L[Math.floor(L.length * 0.99)].toFixed(1)} el 99 %, ${L[Math.floor(L.length * 0.999)].toFixed(1)} el 99,9 % y ${L.at(-1).toFixed(1)} el peor`);
}
