/** Tablas del RTS. Todo número de balance vive acá y ésta es la que manda: el simulador del plan la copia, no al revés. Si algo cambia, se cambia acá y se vuelve a medir con el juego de verdad.
 *  La cosecha es lenta: cada obrero rinde poco, crecer es sumar obreros sin parar, y lo que entra alcanza justo. Las cuentas y las metas están en ECONOMIA.md.
 *  Los costos van en tres recursos: c comida, h chatarra, l litio. */
export const REC = ['c', 'h', 'l'];
/** Con qué arranca cada uno, además de sus obreros. */
export const CAJA = {
  ataca: { c: 120, h: 120, l: 0 }, defiende: { c: 180, h: 160, l: 0 }, capital: { c: 60, h: 60, l: 0 }, anarquia: { c: 100, h: 100, l: 0 }, suelta: { c: 330, h: 330, l: 0 },
};
export const OBREROS = 6;                       // con cuántos se empieza
/**
 * Juntar. carga: lo que lleva un obrero de una vez; de a poco, para que se los vea ir y venir (con 10 caminaban 4 de cada 33) · ritmo: lo que junta por segundo de trabajo; con el viaje quedan unos 0,34 desde el Centro y 0,57 con el Depósito pegado al campo.
 * Cuántos obreros entran, cada uno con su puesto: campo (trigal de casa), fierros (los de casa), chico (la veta de casa), afuera (los dos campos al lado de cada pueblo del costado), medio (cada montón de las vetas y de las ruinas) y huerta.
 * rindeHuerta: a qué parte del ritmo se trabaja la Huerta · siembra: lo que da cada siembra (la primera viene con la Huerta) · resiembra: la chatarra que cuesta cada una de las que siguen, que se paga sola
 * rastrojo: si no hay con qué resembrar no queda en cero, rinde esta parte: así siempre hay cómo volver, porque con 100 de comida el trueque da justo una siembra
 * baja: hasta cuántos metros del campo puede estar donde se descarga · aparte: metros entre un Depósito y otro propio · etapa: lo que junta y carga de más por cada etapa
 */
export const JUNTA = { carga: 6, ritmo: .64, campo: 10, fierros: 10, chico: 4, afuera: 6, medio: 5, huerta: 3, rindeHuerta: .85, siembra: 300, resiembra: 50, rastrojo: .3, baja: 60, aparte: 30, etapa: .01 };
export const CAMPOS = { trigal: 2400, fierros: 6000, litio: 1000, trigal2: 3000, fierros2: 4000, vetas: 5000, porIndustria: 600, ruinas: 6000 };   // lo que tiene cada campo: tres en casa, dos en el pueblo de cada lado, dos vetas y las ruinas en el medio. El trigal de casa se acaba a los 12:00 y ahí se pasa a Huertas; los fierros de casa, cerca de los 22:00: con más, las partidas se estiran (con 8.000, una de cada cuatro pasaba los 49:00)
export const HERR = globalThis.AJ?.HERR ?? .15;                         // cuánto más rápido junta y cuánto más carga cada obrero por nivel de herramientas
/** El que se quedó sin nada: con un Centro en pie y ni un obrero, o sin ningún lugar donde juntar, el Centro junta solo esto por segundo hasta tener para un obrero o para una Huerta. */
export const SOCORRO = .5;

/* arma -> blindaje, en % */
export const CONTRA = {
  //            inf  lig  pes  aire edif def · casco: lo grande que flota (el Crucero)
  bala:       { inf: 100, lig: 50, pes: 12, aire: 15, edif: 20, def: 15, casco: 10 },
  perforante: { inf: 30, lig: 100, pes: 100, aire: 0, edif: 35, def: 35, casco: 90 },
  cohete:     { inf: 15, lig: 80, pes: 125, aire: 100, edif: 25, def: 35, casco: 100 },
  explosivo:  { inf: 80, lig: 60, pes: 60, aire: 0, edif: 110, def: 110, casco: 130 },
  demoledor:  { inf: 40, lig: 100, pes: 100, aire: 0, edif: 130, def: 130, casco: 110 },      // la bestia: la que voltea bases
  antiaereo:  { inf: 10, lig: 10, pes: 4, aire: 100, edif: 3, def: 3, casco: 8 },
  cubierta:   { inf: 40, lig: 30, pes: 10, aire: 100, edif: 5, def: 5, casco: 8 },         // la de la Escolta: antiaérea que también barre la playa. Es la fila con la que se midió el plan del agua; la de arriba bajó después, para la torre y el Antiaéreo
  naval:      { inf: 80, lig: 60, pes: 60, aire: 0, edif: 110, def: 110, casco: 130 },     // la del Crucero: la de la Artillería, desde el agua
  torpedo:    { inf: 55, lig: 55, pes: 100, aire: 0, edif: 40, def: 0, casco: 140 },       // sólo a lo que está en el agua y al Astillero (`alMar`, en datos.js): lo de `inf` y `pes` es para el que va a flote
  autocanon:  { inf: 100, lig: 60, pes: 30, aire: 90, edif: 25, def: 20, casco: 15 },      // la del Mecha de la Guardia Verde: buena contra gente y naves, algo contra tanques (a ojo)
  certero:    { inf: 100, lig: 6, pes: 2, aire: 0, edif: 2, def: 2, casco: 2 },            // la del sicario: uno de a pie por tiro; a las máquinas, casi nada (a ojo)
  embiste:    { inf: 25, lig: 100, pes: 100, aire: 0, edif: 100, def: 100, casco: 0 },     // la del Ashigaru: el cuerpo. Pega según la velocidad con que choca (EMBISTE), y sólo al que toca. A un barco no llega (datos.js)
};
/* de: edificio del que sale · t: segundos · pob: lugar que ocupa · et: etapa desde la que se puede */
export const UNI = {
  obr: { n: 'Obrero', de: 'centro', $: { c: 50 }, t: 25, pob: 1, et: 1, hp: 150, bl: 'inf', arma: null, v: 4.6 },
  fus: { n: 'Fusilero', de: 'cuartel', $: { c: 45, h: 15 }, t: 20, pob: 1, et: 1, hp: 181.5, bl: 'inf', arma: 'bala', dmg: 10.45, cd: 1, ran: 27, v: 4.6, aire: 1 },
  at:  { n: 'Antitanque', de: 'cuartel', $: { c: 60, h: 40 }, t: 25, pob: 1, et: 1, hp: 165, bl: 'inf', arma: 'cohete', dmg: 44, cd: 3, ran: 38, v: 4.2, aire: 0 },       // a las naves no les tira: para eso hay que volverlo Antiaéreo (`aer`, más abajo)
  exp: { n: 'Explorador', de: 'cuartel', $: { c: 50, h: 90 }, t: 34, pob: 2, et: 1, hp: 270, bl: 'lig', arma: 'bala', dmg: 7, cd: .5, ran: 22, v: 9, aire: 1 },
  tan: { n: 'Tanque', de: 'fabrica', $: { c: 140, h: 300, l: 160 }, t: 65, pob: 3, et: 2, hp: 1150, bl: 'pes', arma: 'perforante', dmg: 135, cd: 2.4, ran: 36, v: 6 },
  art: { n: 'Artillería', de: 'fabrica', $: { c: 60, h: 220, l: 120 }, t: 45, pob: 3, et: 3, hp: 340, bl: 'lig', arma: 'explosivo', dmg: 110, cd: 5, ran: 58, min: 24, area: 7, v: 4.4 },
  nav: { n: 'Nave', de: 'pista', $: { c: 50, h: 200, l: 200 }, t: 45, pob: 3, et: 3, hp: 630, bl: 'aire', arma: 'cohete', dmg: 62, cd: 2, ran: 32, v: 14 },
  bes: { n: 'Bestia', de: 'fabrica', $: { c: 300, h: 800, l: 600 }, t: 80, pob: 8, et: 4, unico: 1, hp: 5600, bl: 'pes', arma: 'demoledor', dmg: 300, cd: 2.4, ran: 40, area: 5, v: 5 },
  /* las de una sola facción (plan/facciones): con et 9 y sin edificio de donde salgan, en el juego de siempre no existen. El precio y desde cuándo lo dice cada ley (nucleo/propio) */
  age: { n: 'Hard Asset', de: null, $: { h: 160 }, t: 25, pob: 1, et: 9, unico: 1, hp: 450, bl: 'lig', arma: null, v: 10 },
  car: { n: 'Carguero', de: null, $: { h: 90 }, t: 30, pob: 1, et: 9, hp: 450, bl: 'lig', arma: null, v: 6 },
  bar: { n: 'Barcaza', de: null, $: { c: 100, h: 200 }, t: 35, pob: 4, et: 9, hp: 480, bl: 'lig', arma: 'bala', dmg: 19, cd: .5, ran: 30, v: 7 },
  arp: { n: 'Arponera', de: null, $: { c: 110, h: 210 }, t: 35, pob: 4, et: 9, hp: 480, bl: 'lig', arma: 'cohete', dmg: 130, cd: 3, ran: 38, v: 7 },
  /* los del mar (plan/AGUA.md, parte 2). `et: 9`: en un mapa seco no existen; `mar`: la etapa desde la que salen donde hay agua · `tope`: cuántos se pueden tener */
  pesq: { n: 'Pesquero', de: 'astillero', $: { h: 80 }, t: 25, pob: 0, et: 9, mar: 1, tope: 4, hp: 260, bl: 'lig', arma: null, v: 7 },
};
/* la flota, igual para las diez (plan/AGUA.md, parte 2) */
UNI.esc = { n: 'Escolta', de: 'astillero', $: { c: 70, h: 190 }, t: 32, pob: 2, et: 9, mar: 2, hp: 520, bl: 'lig', arma: 'cubierta', dmg: 28, cd: .5, ran: 32, v: 9, aire: 1 };
UNI.sub = { n: 'Submarino', de: 'astillero', $: { c: 60, h: 160, l: 80 }, t: 36, pob: 2, et: 9, mar: 3, hp: 360, bl: 'lig', arma: 'torpedo', dmg: 170, cd: 5, ran: 34, v: 6 };
UNI.cru = { n: 'Crucero', de: 'astillero', $: { c: 90, h: 300, l: 150 }, t: 50, pob: 3, et: 9, mar: 3, hp: 1100, bl: 'casco', arma: 'naval', dmg: 120, cd: 4.5, ran: 52, min: 16, area: 4, v: 5 };
/* el Antitanque que se volvió antiaéreo (orden `mejorar`): no sale de ningún edificio, así que `$` y `t` son lo que cuesta y tarda el cambio, y `val` lo que vale entero */
UNI.aer = { n: 'Antiaéreo', de: null, $: { c: 20, h: 30 }, val: 150, t: 6, pob: 1, et: 2, hp: 165, bl: 'inf', arma: 'antiaereo', dmg: 40, cd: 1.5, ran: 46, v: 4.2, aire: 1 };
/* La unidad única de cada facción (plan/facciones/CONTRATO.md, 19.2; las hojas dicen el número con su ventaja puesta, acá va sin ella). `de: null` y `et: 9`: de dónde salen y desde cuándo lo dice la ley, en `suyas`. Todos los números, a ojo, salvo el blindaje del Contenedor: pesado, les ganaba de frente a Fusileros y Exploradores (EQUILIBRIO.md, pasada 10) */
Object.assign(UNI, {
  cpi: { n: 'Carpincho', de: null, $: { c: 60, h: 140 }, t: 35, pob: 2, et: 9, hp: 380, bl: 'lig', arma: 'bala', dmg: 7, cd: .5, ran: 22, v: 7 },
  vig: { n: 'Vigía', de: null, $: { c: 60, h: 220, l: 60 }, t: 40, pob: 2, et: 9, hp: 400, bl: 'lig', arma: 'bala', dmg: 23, cd: .4, ran: 35, v: 3.5, aire: 1 },   // la del Nido, y como él también al aire
  ash: { n: 'Ashigaru', de: null, $: { c: 60, h: 140, l: 60 }, t: 40, pob: 2, et: 9, hp: 654, bl: 'pes', arma: 'embiste', dmg: 270, cd: 9, ran: 4, v: 7.4 },   // `dmg`: a fondo, a los 8,5 m/s que anda con su ventaja. `ran`: hasta dónde llega la trompa; si tocó o no se mide con los cuerpos
  tes: { n: 'Testudo', de: null, $: { c: 60, h: 180 }, t: 34, pob: 2, et: 9, hp: 1050, bl: 'lig', arma: 'bala', dmg: 7, cd: 1, ran: 22, v: 4.8 },   // la vida y el paso, medidos en peleas chicas (pruebas/propio/NRE.mjs): con 900, seis Fusileros y tres Antitanques atrás de él todavía perdían; a 5,5 los dejaba atrás en el camino y llegaba solo
  tej: { n: 'Tejón', de: null, $: { c: 60, h: 160 }, t: 36, pob: 2, et: 9, hp: 420, bl: 'lig', arma: 'bala', dmg: 7, cd: .5, ran: 22, v: 7 },
  con: { n: 'Hijo del Cóndor', de: null, $: { c: 37.5, h: 15, l: 22.5 }, t: 20, pob: 1, et: 9, hp: 165, bl: 'inf', arma: 'bala', dmg: 9.5, cd: 1, ran: 27, v: 4.6 },   // vienen de a cuatro: 150, 60 y 90
  jia: { n: 'Jiaolong', de: null, $: { c: 60, h: 120 }, t: 38, pob: 2, et: 9, hp: 420, bl: 'lig', arma: 'bala', dmg: 2, cd: .5, ran: 30, v: 7 },   // un chorro de agua: cuenta como bala
  kib: { n: 'Kiboko', de: null, $: { c: 60, h: 180 }, t: 38, pob: 2, et: 9, hp: 460, bl: 'lig', arma: 'bala', dmg: 7, cd: .5, ran: 22, v: 9 },
  ctn: { n: 'Contenedor', de: null, $: { c: 80, h: 200 }, t: 45, pob: 3, et: 9, hp: 540, bl: 'lig', arma: 'bala', dmg: 7, cd: .5, ran: 22, v: 6 },
});
/* Lo que saca el edificio único de cada facción (plan/facciones/EDIFICIOS.md, parte 3). `de: null` y `et: 9`: de dónde y desde cuándo lo dice la ley, en `suyas`. El precio de cada uno suma, entre todos los del pelotón, el de esa parte; la vida, el daño y el paso son a ojo.
   `aviso`: segundos antes de caer en que el tiro se ve en el suelo, para los dos · `anfibio`: va por agua y por tierra aunque su bando no tenga Astillero */
Object.assign(UNI, {
  dro: { n: 'Dron asesino', de: null, $: {}, val: 90, t: 120, pob: 0, et: 9, hp: 70, bl: 'aire', arma: 'bala', dmg: 8, cd: .5, ran: 22, v: 13 },   // gratis: lo que vale (90) es de EDIFICIOS.md, 4. Con 70 de vida, seis Fusileros lo bajan en unos 7 s
  gvf: { n: 'Fusilero de la Guardia', de: null, $: { c: 60, h: 30 }, t: 15, pob: 1, et: 9, hp: 260, bl: 'inf', arma: 'bala', dmg: 15, cd: 1, ran: 29, v: 4.8, aire: 1 },
  gva: { n: 'Antitanque de la Guardia', de: null, $: { c: 70, h: 60 }, t: 15, pob: 1, et: 9, hp: 235, bl: 'inf', arma: 'cohete', dmg: 62, cd: 3, ran: 40, v: 4.8, aire: 0 },
  gvm: { n: 'Mecha de la Guardia', de: null, $: { c: 50, h: 150, l: 120 }, t: 15, pob: 2, et: 9, hp: 620, bl: 'lig', arma: 'autocanon', dmg: 16, cd: .4, ran: 34, v: 4.8, aire: 1 },   // los cinco: 300 c 300 h 120 l
  maf: { n: 'Marine', de: null, $: { c: 55, h: 45, l: 15 }, t: 12, pob: 1, et: 9, hp: 240, bl: 'inf', arma: 'bala', dmg: 14, cd: 1, ran: 28, v: 5.6, aire: 1, anfibio: 1 },
  maa: { n: 'Marine antitanque', de: null, $: { c: 70, h: 70, l: 20 }, t: 12, pob: 1, et: 9, hp: 225, bl: 'inf', arma: 'cohete', dmg: 58, cd: 3, ran: 38, v: 5.6, aire: 0, anfibio: 1 },   // dos y uno: 180 c 160 h 50 l
  gig: { n: 'Pieza gigante', de: null, $: { c: 200, h: 700, l: 450 }, t: 90, pob: 6, et: 9, hp: 900, bl: 'lig', arma: 'explosivo', dmg: 420, cd: 12, ran: 90, min: 35, area: 10, v: 2, aviso: 3 },
  atl: { n: 'Artillero', de: null, $: { c: 80, h: 220, l: 40 }, t: 45, pob: 3, et: 9, hp: 760, bl: 'lig', arma: 'explosivo', dmg: 62, cd: 3, ran: 42, min: 10, area: 4, v: 4 },
  sic: { n: 'Sicario', de: null, $: { c: 120, h: 100, l: 80 }, t: 35, pob: 2, et: 9, hp: 140, bl: 'inf', arma: 'certero', dmg: 280, cd: 5, ran: 60, v: 4.6 },   // 280: voltea a un Fusilero entero con todo el armamento encima (181,5 × 1,43)
});
/**
 * El que embiste (`F.pasa`). desde: m/s con los que un choque ya hace algo · por: lo que pega por cada m/s arriba de eso: a 8,5, 270, lo que aguanta un Explorador (los tres, de la hoja del Shogunato) · toca: metros entre los dos cuerpos con los que ya chocó · queda: con qué parte de la velocidad sigue
 * lejos: hasta cuántos metros se aparta para volver a tomar carrera, contando desde la pared del otro: con lo que tarda en agarrar velocidad (`acel`, 2,4) precisa 15 m. Las tres últimas, a ojo
 */
export const EMBISTE = { desde: 2.5, por: 45, toca: .6, queda: .25, lejos: 19 };
export const OBRA = { ayuda: .5 };              // lo que suma a una obra cada obrero después del primero
/* t: segundos con un obrero; cada obrero más suma OBRA.ayuda · pob: cupo que da */
export const EDI = {
  centro:  { n: 'Centro', $: { c: 100, h: 250 }, t: 70, et: 2, pob: 12, hp: 14000, r: 9, arma: 'explosivo', dmg: 155, cd: 1.5, ran: 46, area: 4, peso: 1300 },
  vivienda:{ n: 'Vivienda', $: { h: 80 }, t: 22, et: 1, pob: 8, hp: 800, r: 4 },
  huerta:  { n: 'Huerta', $: { h: 50 }, t: 16, et: 1, hp: 400, r: 6 },
  deposito:{ n: 'Depósito', $: { h: 100 }, t: 22, et: 1, hp: 1100, r: 5, arma: 'bala', dmg: 10, cd: .5, ran: 45, peso: 90 },
  cuartel: { n: 'Cuartel', $: { h: 180 }, t: 32, et: 1, hp: 1900, r: 6 },
  fabrica: { n: 'Fábrica', $: { h: 300 }, t: 32, et: 2, hp: 2600, r: 8 },
  arsenal: { n: 'Arsenal', $: { h: 220 }, t: 35, et: 2, hp: 1600, r: 6 },
  pista:   { n: 'Pista', $: { h: 240, l: 80 }, t: 40, et: 3, hp: 1800, r: 8 },
  super:   { n: 'Superarma', $: { h: 900, l: 700 }, t: 90, et: 4, hp: 3000, r: 8, solo: 1 },
  nido:    { n: 'Nido', $: { h: 130 }, t: 24, et: 1, def: 1, hp: 1200, r: 3, arma: 'bala', dmg: 23, cd: .4, ran: 35, aire: 1, peso: 260 },
  canon:   { n: 'Cañón', $: { h: 240, l: 60 }, t: 34, et: 2, def: 1, hp: 2000, r: 3, arma: 'perforante', dmg: 230, cd: 2.2, ran: 54, arco: 120, peso: 500 },   // para un lado solo, y a cambio 15 % más de alcance (eran 47): ver OCUPA
  anti:    { n: 'Torre antiaérea', $: { h: 200 }, t: 28, et: 2, def: 1, hp: 1100, r: 3, arma: 'antiaereo', dmg: 40, cd: .7, ran: 50, aire: 1, soloAire: 1, peso: 60 },
  /* no va a la grilla ni cuenta como edificio: ver BARRICADA y cobijo.js */
  barricada: { n: 'Barricada', $: { h: 20 }, t: 6, et: 1, hp: 300, r: 4, bl: 'def' },
  /* los que ya están en el territorio: no se construyen */
  fuerte:  { n: 'Fortaleza', $: { h: 2500 }, t: 1, et: 9, def: 1, hp: 12000, r: 14, arma: 'perforante', dmg: 180, cd: 3, ran: 108, area: 6, peso: 1100 },
  pueblo:  { n: 'Pueblo', $: { h: 400 }, t: 1, et: 9, def: 1, hp: 1800, r: 6, arma: 'perforante', dmg: 38, cd: 1.6, ran: 40, peso: 150 },
  /* los lugares del mapa (nucleo/ocupa.js). No se construyen; son del que tiene gente adentro. entran: cuántos · desde: con cuántos adentro tira su arma, que va más seguido cuanta más gente la sirve · suyo: cada uno tira con lo que lleva · zanja: no se entra, se está encima, y tapa · nace: con qué parte de la vida arranca · arco: en grados, para dónde tira. `val`: lo que vale para repararlo y para el que lo rompe con gente adentro */
  casona:  { n: 'Casa', $: {}, val: 150, t: 1, et: 9, lugar: 1, hp: 700, r: 5, entran: 4, suyo: 1 },
  bunker:  { n: 'Búnker', $: {}, val: 250, t: 1, et: 9, lugar: 1, bl: 'def', hp: 1500, r: 5, entran: 2, desde: 1, suyo: 1, arco: 120, arma: 'bala', dmg: 26, cd: .4, ran: 40, aire: 1, peso: 280 },
  trinchera: { n: 'Trinchera', $: {}, val: 0, t: 1, et: 9, lugar: 1, bl: 'def', hp: 1000, r: 6, entran: 8, zanja: 1 },
  caida:   { n: 'Nave caída', $: {}, val: 250, t: 1, et: 9, lugar: 1, hp: 900, r: 6, entran: 2, desde: 1, suyo: 1, arco: 120, arma: 'cohete', dmg: 120, cd: 2.4, ran: 46, aire: 1, peso: 300 },
  fortin:  { n: 'Fortaleza', $: {}, val: 900, t: 1, et: 9, lugar: 1, bl: 'def', hp: 5000, nace: .35, r: 9, entran: 6, desde: 3, suyo: 1, arma: 'perforante', dmg: 160, cd: 2.6, ran: 60, min: 24, peso: 300 },
  /* los de una sola facción. `val`: lo que vale para repararlo y para el que lo rompe, si ponerlo no cuesta nada (a ojo) */
  monte:   { n: 'Monte', $: { c: 20 }, t: 25, et: 9, hp: 350, r: 6 },
  cuba:    { n: 'Cuba', $: { h: 120 }, t: 22, et: 9, hp: 700, r: 6 },
  campamento: { n: 'Campamento', $: {}, val: 60, t: 10, et: 9, hp: 600, r: 6 },
  colonia: { n: 'Colonia', $: {}, val: 120, t: 1, et: 9, hp: 800, r: 6 },
  templo:  { n: 'Templo', $: { h: 90 }, t: 20, et: 9, hp: 700, r: 6 },
  andamio: { n: 'Andamio', $: {}, val: 100, t: 150, et: 9, hp: 400, r: 5 },
  aldea:   { n: 'Aldea', $: { c: 40, h: 100 }, t: 35, et: 9, pob: 6, hp: 2000, r: 7, arma: 'bala', dmg: 10, cd: .5, ran: 45, peso: 90 },
  /* el edificio único de cada facción y sus piezas (plan/facciones/EDIFICIOS.md, parte 3): el precio, de ahí; la vida, el tiempo y las armas, a ojo. `et: 9`: desde cuándo, cuántos y qué más hace lo dice cada ley, en `suyas` (propio/unico.js)
     `otra`: una segunda arma; a cada uno le tira con la que más le hace · `fijo`: mira para donde se lo puso y no se gira · `porton`: cierra el paso a todos menos a los suyos */
  hangar:  { n: 'Hangar de drones', $: { h: 300, l: 150 }, t: 45, et: 9, hp: 2000, r: 6 },
  guarida: { n: 'Nido escondido', $: { h: 220, l: 40 }, t: 30, et: 9, def: 1, hp: 1400, r: 3, arma: 'bala', dmg: 20, cd: .4, ran: 38, aire: 1, arco: 120, otra: { arma: 'perforante', dmg: 150, cd: 2.6 }, peso: 420 },
  academia: { n: 'Academia Espartana', $: { h: 350, l: 100 }, t: 45, et: 9, hp: 2200, r: 6 },
  mercado: { n: 'Mercado Negro', $: { h: 300, l: 150 }, t: 45, et: 9, hp: 1800, r: 6 },
  muralla: { n: 'Gran Muralla', $: { h: 300 }, t: 40, et: 9, hp: 2400, r: 6 },
  tramo:   { n: 'Tramo de muralla', $: { h: 60 }, t: 10, et: 9, bl: 'def', hp: 1500, r: 5, porton: 1 },
  torreon: { n: 'Torre de la muralla', $: { h: 180, l: 20 }, t: 24, et: 9, bl: 'def', hp: 1700, r: 5, entran: 2, desde: 1, suyo: 1, arma: 'bala', dmg: 26, cd: .4, ran: 42, aire: 1, peso: 280 },
  parapeto: { n: 'Vivienda parapetada', $: { h: 60 }, t: 12, et: 9, pob: 8, hp: 1280, r: 4, entran: 1, desde: 1, arma: 'bala', dmg: 14, cd: .4, ran: 32, aire: 1, peso: 130 },   // 1280: la Vivienda y 60 % más
  escuela: { n: 'Escuela de Marines', $: { h: 300, l: 100 }, t: 45, et: 9, hp: 2000, r: 6 },
  horno:   { n: 'Gran Horno', $: { h: 450, l: 200 }, t: 60, et: 9, hp: 2600, r: 8 },
  foso:    { n: 'Sistema de trincheras', $: { h: 250, l: 40 }, t: 40, et: 9, bl: 'def', hp: 1600, r: 6, entran: 8, zanja: 1, arco: 90, fijo: 1 },
  casamata: { n: 'Búnker de las trincheras', $: {}, val: 150, t: 1, et: 9, bl: 'def', hp: 1500, r: 5, entran: 1, desde: 1, arco: 90, fijo: 1, arma: 'bala', dmg: 26, cd: .4, ran: 40, aire: 1, peso: 260 },
  erizo:   { n: 'Obstáculo', $: {}, val: 30, t: 1, et: 9, bl: 'def', hp: 600, r: 3 },
  clonera: { n: 'Cuba de clones', $: { h: 400, l: 200 }, t: 50, et: 9, hp: 2000, r: 6 },
  /* el del mar (plan/AGUA.md, parte 3): sólo donde hay agua (`mar`, la etapa), y le tira nada más que a lo que está en el agua. Sin `peso`: a la tropa de tierra no le hace nada */
  astillero: { n: 'Astillero', $: { h: 150 }, t: 30, et: 9, mar: 1, hp: 2400, r: 6, arma: 'perforante', dmg: 70, cd: 2, ran: 40 },
};
/** Las etapas: lo que cuesta pasar a cada una y cuánto tarda. Mientras tanto ese Centro no saca obreros. */
export const ETAPAS = [null, { n: 'Campamento' }, { n: 'Villa', $: { c: 300, h: 50 }, t: 40 }, { n: 'Ciudad', $: { c: 550, h: 250 }, t: 60 }, { n: 'Meganación', $: { c: 700, h: 400, l: 250 }, t: 90 }];
/** Mejoras: tres niveles de herramientas (Depósito), tres de armamento (Arsenal) y la producción en serie (Arsenal). et: etapa desde la que se puede cada nivel. */
export const MEJORAS = {
  herr: { n: 'Herramientas', de: 'deposito', et: [1, 2, 4], $: [{ c: 150, h: 150 }, { c: 280, h: 220 }, { c: 450, h: 350 }], t: [30, 40, 50] },
  armas: { n: 'Armamento', de: 'arsenal', et: [2, 3, 4], $: [{ c: 150, h: 250, l: 50 }, { c: 300, h: 600, l: 150 }, { c: 500, h: 1000, l: 350 }], t: [45, 55, 65] },
  serie: { n: 'Producción en serie', de: 'arsenal', et: [3], $: [{ c: 200, h: 250 }], t: [35] },
};
export const SUBE = { armas: .1, etapa: [0, 0, .1, .3], serie: { precio: .7, t: .5 } };   // cada nivel de armamento: la tropa pega y aguanta esa parte más; lo que suma estar en cada etapa, igual; y a cuánto quedan el precio y el tiempo del tanque con la producción en serie
export const TRUEQUE = { da: 100, recibe: 50 };  // en el Centro se cambia un recurso por otro, a mitad de precio
export const CRECE = { tiro: [.4, .7, 1, 1.05], peso: [.4, .7, 1, 1.05] };   // lo que pega el Centro en cada etapa, y lo que la computadora calcula que pesan
export const POB = globalThis.AJ?.POB ?? 60;     // techo de población con un solo Centro: alcanza hasta cerca de los 27:00
export const CENTROS = { tope: 2, techo: 20 };  // cuántos Centros se pueden tener, y cuánto sube el techo el segundo: con los dos, la mitad son obreros
/** Un pueblo es del que lo tomó: vacío se toma parándose al lado; ajeno, tirándole hasta que se rinde. Da un poco del recurso de su lugar, tira por vos y deja construir al lado.
 *  Los vacíos no se pueden tomar hasta los `abre` segundos: si no, gana el que sale medio minuto antes. */
export const PUEBLO = { abre: 150, toma: 15, cerca: 24, da: .3, nuevo: 1, queda: .4, arregla: 8 };   // segundos parado, metros, unidades por segundo, vida que tiene el recién tomado que estaba vacío, vida con la que cambia de mano, vida por segundo que recupera
/** caben y depo: obreros que entran al Centro y al Depósito · susto: metros a los que huyen · grupo: lo que tiene que valer el enemigo para que corran sin que les hayan pegado (el explorador que pasea no espanta a nadie) · nave: qué parte de eso cuenta la que vuela, para que una sola no pare la cosecha
 *  pegado: segundos que se acuerda el que recibió un tiro, y ése corre por poco que sea · calma: segundos sin nadie cerca para salir · tira: cuánto más pega el edificio por cada uno que tiene adentro */
export const REFUGIO = { caben: 6, depo: 4, susto: 36, grupo: 300, nave: .3, pegado: 5, calma: 5, tira: .05 };
export const CURA = { cerca: 48, ritmo: .015, calma: 7 };    // al lado de un Centro o de un pueblo propio, la tropa sin combate recupera esta parte de su vida por segundo
/**
 * El agua (plan/AGUA.md, partes 3 a 5). Los números son del plan, salvo los que dicen otra cosa.
 * lento: m/s de todo lo que va a flote · sube: segundos quieto al subir al gomón y al bajar [a ojo del plan] · mitad: qué parte del daño recibe el que va a flote · cruce: cuánto más caro que la tierra es el paso por el agua, si el mapa no dice otra cosa
 * carga y ritmo: lo que trae un Pesquero por viaje y lo que saca por segundo · lug: cuántos pescan a la vez en un campo de mar (a ojo: los cuatro de un bando) · mano: a cuántos metros de su lugar ya pesca, o ya descarga (a ojo)
 * arregla y cerca: la parte de su vida que el Astillero le devuelve por segundo al barco quieto, y hasta cuántos metros
 * orilla y frente: el Astillero va con un costado a `orilla` celdas o menos del agua navegable, y con `frente` celdas de esa agua por lo menos (la misma cuenta que hace pruebas/agua.mjs para decir cuántos lugares hay)
 * atraca: hasta cuántos metros de su pared puede estar el agua donde anda un barco para que un pueblo propio sirva de muelle. Medido en El Estrecho, cinco semillas: el faro la tiene a entre 22,9 y 25,5 m
 *   y Las ruinas a 37,5; con 30 el faro es muelle y Las ruinas no. El Astillero la tiene siempre a menos, por su regla de orilla
 */
export const MAR = { lento: 4, sube: 2, mitad: .5, cruce: 4, carga: 20, ritmo: .45, lug: 4, mano: 4, arregla: .015, cerca: 40, orilla: 2, frente: 3, atraca: 30 };
/**
 * Los que se esconden (escondite.js). ven: a cuántos metros los descubre cada tipo del otro, si está terminado · todos: a cuántos cualquiera, unidad o edificio · tira: la suerte de quedar a la vista cada vez que ataca, aunque no haya nadie cerca · queda: segundos a la vista después de eso
 * El que se agregue acá queda escondido en todo el juego: no se dibuja, no sale en el radar y no se elige ni se apunta mientras el otro no lo vea. Vale para unidades y para edificios.
 */
export const ESCONDE = { sub: { ven: { esc: 38, nav: 38, astillero: 38 }, todos: 12, tira: .3, queda: 6 } };
/* El nido de la Federación y el sicario (EDIFICIOS.md, parte 1): los ve el que tiene buen ojo a menos de 20 m, y nadie más */
for (const k of ['guarida', 'sic']) ESCONDE[k] = { ven: { exp: 20, obr: 20, nav: 20 }, todos: 0, tira: .3, queda: 6 };
export const SUPER = { carga: 330, dmg: 2500, area: 28 };
export const RELOJ_CAPITAL = 840;               // en una capital la superarma ya está puesta: tira a los 14:00
/** Batallón: lo que aparece por cada unidad del mapa. */
export const BATALLON = { inf: { fus: 2, at: 1 }, mot: { exp: 2 }, tan: { tan: 1 }, art: { art: 1 }, avi: { nav: 1 }, uni: { bes: 1 } };
export const CONVOY = { trae: { c: 40, h: 40 }, segundo: 310, cada: 210, entra: 950, desde: { inf: 0, mot: 0, tan: 300, art: 480, avi: 480, uni: 900 } };   // uno al empezar, el segundo a esta hora y después otro cada tantos segundos (o más seguido, para que todos hayan entrado en `entra` segundos); lo pesado no entra antes de estos segundos; cada batallón suma provisiones a la caja del arranque
export const CAMPO = { largo: [520, 580], ancho: 320 };   // metros entre bases y de lado a lado
export const DEFENSAS = { casa: 4, pueblo: 2, lejosCasa: 66, lejosPueblo: 34 };        // cuántas defensas se pueden tener en la base y al lado de cada pueblo propio, y a cuántos metros de su pared, como mucho
/**
 * Dónde se cubre la gente de a pie. natural y barricada: qué parte de un tiro directo no le entra (no se suman, vale la mejor); lo que explota entra entero · cerca: metros adentro de los que no hay cubierta que valga
 * lejos: al que está cubierto le tienen que tirar desde no más lejos que esto: el tanque, que tira a 36, se tiene que arrimar hasta donde el fusilero le contesta. No vale para lo que explota ni para los edificios · corre: hasta a cuántos metros de donde está se cambia solo a un puesto cubierto desde donde le llegue al otro
 * atras: hasta cuántos metros de la barricada cubre, del lado de atrás · abre: coseno de cuánto de costado puede venir el tiro para que la barricada todavía lo tape · busca: hasta cuántos metros del lugar pedido se reparten los puestos cubiertos · ia: 0, la computadora no usa nada de esto
 */
export const COBIJO = { natural: .25, barricada: .35, cerca: 8, lejos: 18, corre: 12, atras: 3.6, abre: .42, busca: 20, ia: 1 };
/** Las barricadas. largo: metros de cada tramo · tope: tramos en pie por bando · lejos: metros a la pared de una casa del otro, como mínimo · frena: a cuánto de su paso queda el blindado liviano del otro que la cruza (el pesado la aplasta; los propios y la gente de a pie pasan) */
export const BARRICADA = { largo: 8, tope: 12, lejos: 110, frena: .4 };
/**
 * Ocupar y apuntar (nucleo/ocupa.js). si: 0, el mapa no trae lugares · art: por cuánto pega la Artillería a lo que tiene gente adentro · sale: con qué parte de su vida, como mucho, sale el que estaba adentro cuando lo rompen · cubre: lo que tapa la trinchera, de cualquier lado
 * gira: segundos que tarda una defensa con arco en mirar para otro lado, y no tira · puerta: a cuántos metros de la pared ya entra · achica: la computadora, cuántas veces su parte puede quedar adentro antes de llamar a alguno
 */
export const OCUPA = { si: 1, art: 1.5, sale: .5, cubre: .3, gira: 4, puerta: 3.2, achica: 1.4 };
/** Cómo se gana: el que se queda sin ningún Centro pierde; y desde esta hora, el que tiene los cinco pueblos tantos segundos seguidos gana. */
export const DOMINIO = { desde: 960, aguante: 300 };
export const FUGA = 170;                        // segundos para que lo traído llegue al borde
export const LIMITE = 2700;                     // a los 45:00 el que ataca se tiene que retirar
export const RINDE = { desde: 960, con: 1200, parte: .27, pueblos: 1, aguante: 120, varia: 180 };   // la computadora afloja si, desde esta hora, tiene menos de esa parte de la tropa del otro y a lo sumo un pueblo durante tantos segundos, más algo hasta `varia` que se sortea la primera vez: así no se rinde siempre a la misma hora
export const VUELVE = { gana: 0.5 };            // parte de los batallones caídos que recupera el que gana
export const BUNKER = { sitios: 'ELM', suyo: 1, tiene: [['canon', 8]] };           // cada búnker del mapa: un pueblo que ya empieza siendo del que defiende (el de su lado, y las dos vetas) con un cañón
export const GENERAL = { varia: 1, remata: 1.15, sobra: 1, castiga: 1.8 };            // 1: cada batalla la maneja un general distinto; 0: siempre el mismo
export const GUARNICION = { fus: 3 };      // la tropa que ya está en la capital mientras su fortaleza siga en pie en el mapa
export const BONO = { hora: 900, minimo: 180, ind: 1, tope: 4, bunker: 3 };   // lo que queda en el mapa (bonus.mjs): a esta hora cada pueblo elige al que más tiempo lo tuvo con algo construido al lado (y como mínimo tantos segundos) y le manda `ind` de industria, hasta `tope` pueblos; el que gana con tantos pueblos deja además un búnker
export const GALON = { dano: [1, 1.2, 1.4], aguante: [1, 1.15, 1.3], uno: 2, dos: 5 };   // se gana rompiendo 2 y 5 veces lo que cuesta la unidad; lo traído del mapa ya viene con uno
export const REPARAR = { cuesta: .15, ritmo: .01, calma: 8, centro: { ritmo: .4, calma: 20 } };      // lo que cuesta reparar entero, vida por segundo por obrero, segundos sin que le peguen para empezar · centro: el Centro va a esa parte del ritmo y espera más: si no, al que lo golpea y se va lo recibe entero en minuto y medio

/** Para probar variantes sin tocar el archivo: AJ='{"CONVOY.cada":90}' por entorno. */
const TODO = { OBRA, CRECE, CENTROS, TRUEQUE, CAJA, JUNTA, CAMPOS, CONTRA, UNI, EDI, ETAPAS, MEJORAS, SUBE, PUEBLO, REFUGIO, CURA, SUPER, BATALLON, CONVOY, DEFENSAS, COBIJO, BARRICADA, OCUPA, DOMINIO, CAMPO, RINDE, VUELVE, BONO, BUNKER, GUARNICION, GENERAL, GALON, REPARAR, MAR, ESCONDE, EMBISTE };
for (const [k, v] of Object.entries(globalThis.AJ ?? {})) { if (k === 'POB' || k === 'HERR') continue; const p = k.split('.'); let o = TODO; while (p.length > 1) o = o[p.shift()]; if (o === TODO || !(p[0] in o)) throw new Error('no existe ' + k); o[p[0]] = v; }
/** Lo que vale cada cosa: la suma de lo que cuesta. */
export const vale = (d) => (d.c ?? 0) + (d.h ?? 0) + (d.l ?? 0);
for (const T of [UNI, EDI]) for (const k in T) { T[k].val ??= vale(T[k].$); for (const r of REC) T[k].$[r] ??= 0; }
for (const E of ETAPAS) if (E?.$) for (const r of REC) E.$[r] ??= 0;
for (const k in MEJORAS) for (const d of MEJORAS[k].$) for (const r of REC) d[r] ??= 0;
