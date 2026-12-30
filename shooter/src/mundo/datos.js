/** GUERRA MUNDIAL — lo que hay en el mapa y lo que se puede hacer con los recursos. Solo datos; las reglas están en reglas.js. Recursos siempre en el orden industria, gente, combustible. */

/** Regiones: el que las tiene enteras cobra `da` por turno. Ninguna facción arranca con una completa. */
export const REGIONES = {
  sur: { n: 'Cono Sur', L: ['bue', 'stg', 'pat', 'mag', 'gua', 'spa'], da: [3, 2, 2], c: '#7fbf4d' },
  and: { n: 'Andes y Selva', L: ['cus', 'alt', 'bog', 'lla', 'ama', 'nor'], da: [3, 3, 2], c: '#e0b43c' },
  car: { n: 'Caribe y México', L: ['mex', 'ant', 'son'], p: [-138, -36], da: [2, 2, 0], c: '#e08a5a' },
  nor: { n: 'Norteamérica', L: ['nyc', 'tex', 'oes', 'bor', 'lln', 'yuk'], da: [4, 1, 3], c: '#6f8fe0' },
  atl: { n: 'Atlántico Norte', L: ['lon', 'edi', 'dub', 'gro'], p: [-32, -108], da: [2, 1, 2], c: '#74b7f0' },
  eur: { n: 'Europa Central', L: ['ber', 'blt', 'esc', 'gal'], p: [14, -100], da: [3, 1, 1], c: '#e0685a' },
  med: { n: 'Mediterráneo', L: ['rom', 'his', 'blc', 'ana', 'mgb'], p: [12, -66], da: [3, 2, 1], c: '#a578d8' },
  est: { n: 'Llanuras del Este', L: ['kie', 'mos', 'dac'], p: [50, -92], da: [1, 2, 1], c: '#b9a06a' },
  afr: { n: 'África', L: ['lag', 'con', 'cue', 'cab', 'sah'], da: [2, 3, 1], c: '#e39a3f' },
  ori: { n: 'Cercano Oriente', L: ['nil', 'ara', 'mes'], p: [56, -46], da: [1, 1, 2], c: '#d9c27a' },
  ind: { n: 'Persia y el Indo', L: ['per', 'ind', 'gan'], p: [101, -55], da: [1, 3, 1], c: '#d47fa6' },
  cen: { n: 'Asia Central y Siberia', L: ['est', 'sib', 'pon', 'vol'], p: [118, -92], da: [2, 1, 3], c: '#8fa9a0' },
  chi: { n: 'Extremo Oriente', L: ['pek', 'can', 'cor', 'ich'], p: [163, -52], da: [3, 3, 0], c: '#58c2a0' },
  pac: { n: 'Arco del Pacífico', L: ['tok', 'kyu', 'hok', 'fil'], p: [205, -78], da: [3, 1, 2], c: '#d6557a' },
  mar: { n: 'Rutas del Índico', L: ['sin', 'jav', 'aus', 'dec'], p: [178, 14], da: [3, 1, 2], c: '#3fb8c8' },
};
export const REGION = Object.fromEntries(Object.entries(REGIONES).flatMap(([r, R]) => R.L.map((k) => [k, r])));

/** Enclaves: un lugar único que le sirve al que tiene ese territorio. */
export const ENCLAVES = {
  alt: { id: 'salar', n: 'El Salar', d: 'Motorizadas y blindados te cuestan 1 de industria menos.' },
  bog: { id: 'canal', n: 'El Canal Abierto', d: 'Una orden más por turno.' },
  nil: { id: 'suez', n: 'El Canal de Suez', d: 'Cobra peaje: 3 de industria por turno.', da: [3, 0, 0] },
  ara: { id: 'pozos', n: 'Los Últimos Pozos', d: '3 de combustible más por turno.', da: [0, 0, 3] },
  ama: { id: 'semillas', n: 'El Banco de Semillas', d: '3 de gente más por turno.', da: [0, 3, 0] },
  kie: { id: 'granero', n: 'El Granero', d: 'Seis unidades más se mantienen gratis.' },
  sib: { id: 'raras', n: 'Las Tierras Raras', d: 'La aviación te cuesta 2 de industria y 1 de combustible menos.' },
  cor: { id: 'chips', n: 'Las Obleas de Seúl', d: 'Los proyectos te cuestan un cuarto menos.' },
  dec: { id: 'dique', n: 'Los Diques de Bombay', d: 'Tu tropa cruza el mar sin flota.' },
  cab: { id: 'oro', n: 'El Oro del Rand', d: 'En el mercado cambiás 2 por 1.' },
  lln: { id: 'silos', n: 'Los Silos de Minot', d: 'Un misil cada seis turnos: rompe hasta tres unidades en cualquier territorio enemigo.' },
};

/** Edificios. Cada territorio tiene lugar para uno, dos o tres. */
export const EDIFICIOS = {
  fab: { n: 'Fábrica', d: '2 de industria más por turno', da: [2, 0, 0], c: [8, 1, 0] },
  viv: { n: 'Viviendas', d: '2 de gente más por turno', da: [0, 2, 0], c: [6, 0, 0] },
  ref: { n: 'Refinería', d: '2 de combustible más por turno', da: [0, 0, 2], c: [7, 1, 0], si: (D) => D.c >= 2, no: 'Hace falta que el territorio dé 2 de combustible' },
  cua: { n: 'Cuartel', d: 'Recluta uno más por turno, y el ejército que los suma puede marchar enseguida', c: [5, 3, 0] },
  hos: { n: 'Hospital', d: 'Salva a la mitad de la infantería que cae acá o al lado', c: [4, 2, 0] },
  ast: { n: 'Astillero', d: 'Desde acá se cruza el mar sin flota', c: [6, 1, 1], si: (D) => D.m.length > 0, no: 'Hace falta una ruta por mar' },
};

/** Lo que cuesta mantener cada unidad por turno. */
export const SOSTEN = { inf: [0.25, 1, 0], mot: [0.5, 0.5, 1], tan: [1, 0.25, 1.25], art: [1.25, 0.5, 0], avi: [1, 0.5, 1.75], flo: [1, 0.5, 1.25], uni: [2, 1, 2] };
/** Un imperio grande cuesta más: cada territorio después del octavo encarece toda la tropa un 3 %. */
export const HOLGADO = 8, DISTANCIA = 0.03;
/** Unidades que todas las facciones mantienen gratis. */
export const GRATIS = 8;

/** Proyectos: tres ramas de tres. Cada uno pide el anterior de su rama. Uno por turno. */
export const RAMAS = { prod: 'Producción', logi: 'Logística', guer: 'Guerra' };
export const PROYECTOS = {
  auto: { r: 'prod', n: 'Automatización', d: 'Cada fábrica da 1 de industria más, y tenés 2 de industria más por turno.', c: [10, 4, 0] },
  cose: { r: 'prod', n: 'Cultivos de altura', d: '3 de gente más por turno, y los territorios ocupados rinden enteros en un turno.', c: [14, 6, 0] },
  guer: { r: 'prod', n: 'Economía de guerra', d: 'Mantener la tropa cuesta un cuarto menos.', c: [20, 8, 4] },
  tren: { r: 'logi', n: 'Ferrocarriles', d: 'Tus ejércitos marchan un paso más: tres por turno, o uno y después atacar.', c: [9, 4, 3] },
  mayo: { r: 'logi', n: 'Estado Mayor', d: 'Una orden más por turno.', c: [13, 7, 4] },
  punt: { r: 'logi', n: 'Puntas de lanza', d: 'Atacar no gasta combustible, y los ejércitos marchan el mismo turno que suman reclutas.', c: [18, 9, 8] },
  fort: { r: 'guer', n: 'Fortificación', d: 'Búnkeres, antiaéreos y mejoras de base a la mitad, y tu capital vale por un búnker más.', c: [9, 5, 0] },
  sani: { r: 'guer', n: 'Sanidad', d: 'Después de cada batalla se salva un cuarto de la infantería que cayó.', c: [12, 9, 0] },
  elit: { r: 'guer', n: 'Cuerpos de élite', d: 'Todos tus ejércitos pelean con 40 refuerzos más.', c: [18, 12, 4] },
};
export const deRama = (r) => Object.keys(PROYECTOS).filter((p) => PROYECTOS[p].r === r);

/** Lo que le pasa a una región entera por unos turnos. */
export const TIEMPOS = {
  sequia: { n: 'Sequía', d: 'rinde la mitad', x: 0.5 },
  cosecha: { n: 'Cosecha récord', d: 'rinde la mitad más', x: 1.5 },
  apagon: { n: 'Apagón', d: 'rinde la mitad', x: 0.5 },
};
