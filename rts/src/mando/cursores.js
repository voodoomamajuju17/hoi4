/** Cursores del campo, dibujados acá mismo: cada uno dice qué haría el clic. Todos tienen borde oscuro para leerse sobre pasto, nieve o humo. */
const N = '#0b1206';
const svg = (d, x, y, si) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke-linecap="square">${d}</svg>`)}") ${x} ${y}, ${si}`;
/** El mismo trazo dos veces: abajo oscuro y grueso, arriba de color. */
const doble = (d, c, g = 2.2) => `<path d="${d}" stroke="${N}" stroke-width="${g + 2.6}"/><path d="${d}" stroke="${c}" stroke-width="${g}"/>`;
const flecha = (g) => svg(`<g transform="rotate(${g} 16 16)">${doble('M16 27V7M8.500 14.500L16 7l7.500 7.500', '#8cff4a', 2.6)}</g>`, 16, 16, 'move');

export const CURSOR = {
  normal: svg(`<path d="M4 3l18.500 9.300-8 2.600-3.300 8.100z" fill="#dfffc8" stroke="${N}" stroke-width="1.800" stroke-linejoin="round"/>`, 4, 3, 'default'),
  elige: svg(doble('M5 11V5h6M21 5h6v6M27 21v6h-6M11 27H5v-6', '#e9ffd6') + `<circle cx="16" cy="16" r="2.200" fill="#e9ffd6" stroke="${N}" stroke-width="1.200"/>`, 16, 16, 'pointer'),
  mover: svg(doble('M16 3v7M12.500 7l3.500 3.500L19.500 7M16 29v-7M12.500 25l3.500-3.500 3.500 3.500M3 16h7M7 12.500l3.500 3.500L7 19.500M29 16h-7M25 12.500L21.500 16l3.500 3.500', '#8cff4a', 2), 16, 16, 'move'),
  atacar: svg(`<circle cx="16" cy="16" r="8.500" stroke="${N}" stroke-width="5"/><circle cx="16" cy="16" r="8.500" stroke="#ff5136" stroke-width="2.400"/>` + doble('M16 2.500v8M16 21.500v8M2.500 16h8M21.500 16h8', '#ff5136', 2.4) + '<circle cx="16" cy="16" r="1.500" fill="#ffd9d0"/>', 16, 16, 'crosshair'),
  avanzar: svg(`<circle cx="16" cy="16" r="9.500" stroke="${N}" stroke-width="5" stroke-dasharray="9.900 5"/><circle cx="16" cy="16" r="9.500" stroke="#ff9a2e" stroke-width="2.400" stroke-dasharray="9.900 5"/>` + doble('M11.500 18l4.500-4.500 4.500 4.500M11.500 23l4.500-4.500 4.500 4.500', '#ff9a2e'), 16, 16, 'crosshair'),
  nada: svg(`<circle cx="16" cy="16" r="9" stroke="${N}" stroke-width="5"/><circle cx="16" cy="16" r="9" stroke="#ffc53d" stroke-width="2.400"/>` + doble('M10 10l12 12', '#ffc53d', 2.4), 16, 16, 'not-allowed'),
  bandera: svg(doble('M9 28V5M9 6h14l-4 5 4 5H9', '#8cff4a', 2.4), 9, 28, 'crosshair'),
  junta: svg(doble('M7 27L22 10', '#c9a06a', 2.6) + doble('M12 5c6-1.500 13 2 15.500 9', '#f0c659', 3), 8, 26, 'crosshair'),
  obra: svg(doble('M6 27L18 13', '#c9a06a', 2.6) + doble('M13 8l5-3 9 8-3.500 4.500-3-2.500-2.500 1z', '#e9ffd6', 2.2), 7, 26, 'crosshair'),
  // donde hay agua: lo elegido cruza a flote · los pesqueros pescan ahí · el barco va al muelle
  cruza: svg(doble('M16 3v11M11.500 9.500l4.500 4.500 4.500-4.500', '#8cff4a', 2.4) + doble('M3 21c3-3.500 5.500-3.500 8.700 0s5.600 3.500 8.700 0 5.600-3.500 8.600 0', '#8fdcee', 2.2) + doble('M3 27.500c3-3.500 5.500-3.500 8.700 0s5.600 3.500 8.700 0 5.600-3.500 8.600 0', '#8fdcee', 2.2), 16, 16, 'move'),
  pesca: svg(doble('M21 3v15c0 4.500-3 8-7 8s-6.500-3-6.500-6.500V17', '#f0c659', 2.4) + doble('M4.500 20.500l3-3.500 3 3.500', '#f0c659', 2.4) + `<circle cx="21" cy="4.500" r="2.200" fill="#f0c659" stroke="${N}" stroke-width="1.200"/>`, 8, 17, 'crosshair'),
  amarra: svg(`<circle cx="16" cy="6" r="3" stroke="${N}" stroke-width="5"/><circle cx="16" cy="6" r="3" stroke="#8cff4a" stroke-width="2.200"/>` + doble('M16 9.500v18M10.500 14h11M6 19c1 5.500 5 8.500 10 8.500s9-3 10-8.500', '#8cff4a', 2.4), 16, 27, 'crosshair'),
  agarra: svg(doble('M16 4v24M4 16h24M12.500 7.500L16 4l3.500 3.500M12.500 24.500L16 28l3.500-3.500M7.500 12.500L4 16l3.500 3.500M24.500 12.500L28 16l-3.500 3.500', '#e9ffd6', 2), 16, 16, 'grabbing'),
  entra: svg(doble('M15 5h12v22H15', '#e9ffd6', 2.2) + doble('M4 16h14M13.500 11l5 5-5 5', '#8cff4a', 2.6), 18, 16, 'pointer'),
  gira: svg(doble('M26 16a10 10 0 1 1-3.500-7.600M23.500 3.500v5.500H18', '#ffc53d', 2.4) + `<circle cx="16" cy="16" r="1.800" fill="#ffe9b8" stroke="${N}" stroke-width="1.200"/>`, 16, 16, 'crosshair'),
  // borde de pantalla: x derecha, y abajo
  borde: (x, y) => BORDES[`${Math.sign(x)},${Math.sign(y)}`],
};
const BORDES = { '0,-1': flecha(0), '1,-1': flecha(45), '1,0': flecha(90), '1,1': flecha(135), '0,1': flecha(180), '-1,1': flecha(225), '-1,0': flecha(270), '-1,-1': flecha(315) };
