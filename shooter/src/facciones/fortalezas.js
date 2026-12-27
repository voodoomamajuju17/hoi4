/**
 * La fortaleza terrestre de cada facción. Adentro todas comparten el plano (battle/fortaleza.js); cambian el casco de afuera, los
 * colores, la luz, los nombres de las salas y los lemas de las paredes.
 *   n      nombre · A, B, C: salas, con artículo · R, M: los dos sitios donde se puede poner la carga (el foso y el otro) · Rc, Mc: sus nombres para los carteles
 *   aviso  el cartel amarillo del foso · hora: la de afuera, que entra por el hangar y la cubierta
 *   col    [paredes, vigas y bandas, estructura, paños] · luz: la de los tubos y las pantallas · cartel: [fondo, letra, borde]
 *   suelo  cuánto sube el terreno: las de oruga van pegadas al piso, la de la Comuna camina con el suyo a 45 m
 *   alto   de la línea del suelo a la torre · lemas: en el mismo orden que los de la Comuna
 */
const LEMAS = ['HANGAR 1 · DRONES DE LA COMUNA', 'LA MÁQUINA NO DUERME', 'NADIE POR ENCIMA DEL PLAN', 'DE CADA UNIDAD, SU CÓMPUTO', 'A CADA UNIDAD, SU TAREA', 'UNIDAD QUE PIENSA, UNIDAD QUE SIRVE', 'DESCANSAR ES RECARGAR', 'EL PLAN SE PIENSA ACÁ', 'LA HISTORIA CAMINA', 'CADA OBÚS ES UN ARGUMENTO', 'EN PIE LOS NÚMEROS DE LA TIERRA'];

export const FORTALEZAS = {
  ASC: { n: 'Dialéctica', hora: 19.35, R: 'el Reactor', Rc: 'REACTOR', aviso: 'PELIGRO · PLASMA', A: 'el Taller', B: 'la Asamblea', C: 'las Cápsulas', M: 'el Cerebro central', Mc: 'CEREBRO', col: [0xeceae4, 0xc42a20, 0x53575c, 0xa81c16], luz: 0xff3a24, cartel: ['#b3261d', '#fff4ea', '#7c130d'], suelo: 0, alto: 100, patas: true, lemas: LEMAS },
  EFE: { n: 'Megaterio', hora: 7.6, R: 'el Corazón', Rc: 'CORAZÓN', aviso: 'NO ASUSTAR AL CORAZÓN', A: 'la Fundición', B: 'la Sala del Laurel', C: 'las Cuadras', M: 'el Mando de campaña', Mc: 'MANDO', col: [0x77875e, 0xb8903c, 0x4c4a3e, 0x1f5238], luz: 0xff9a3a, cartel: ['#1f4a31', '#f3e6b8', '#b8903c'], suelo: 27, alto: 52,
    lemas: ['HANGAR 1 · CAZA MAYOR', 'EL MONTE NO OLVIDA', 'PRIMERO LA TIERRA', 'DE LA RAÍZ, EL ACERO', 'DEL ACERO, EL IMPERIO', 'SANGRE, SAVIA Y FUNDICIÓN', 'EL QUE DUERME CRECE', 'ACÁ SE DECIDE LA ESTACIÓN', 'LO GRANDE VUELVE A PISAR', 'CADA OBÚS ES UNA SEMILLA', 'EN PIE, HIJOS DEL MONTE'] },
  NAS: { n: 'Sacsayhuamán', hora: 10.5, R: 'el Sol cautivo', Rc: 'EL SOL', aviso: 'NO MIRAR AL SOL', A: 'la Herrería', B: 'el Templo del Sol', C: 'los Tambos', M: 'la Memoria de los quipus', Mc: 'QUIPUS', col: [0xd0ae7c, 0x1f9c9a, 0x6e4c36, 0xb3302a], luz: 0xffb84a, cartel: ['#a82a24', '#ffe9b0', '#1f9c9a'], suelo: 27, alto: 56,
    lemas: ['HANGAR 1 · NIDO DE CÓNDORES', 'EL SOL NO PIDE PERMISO', 'LA MONTAÑA CAMINA CON NOSOTROS', 'DE CADA AYLLU, UNA PIEDRA', 'DE CADA PIEDRA, UN MURO', 'NINGUNA PIEDRA ESTÁ SUELTA', 'DORMÍ COMO LA NIEVE: ATENTO', 'CADA NUDO ES UNA ORDEN', 'CUATRO SUYUS, UN CAMINO', 'QUE TRUENE ILLAPA', 'EN PIE, HIJOS DEL SOL'] },
  FCU: { n: 'Monopoly', hora: 16.6, R: 'la Bolsa', Rc: 'LA BOLSA', aviso: 'RIESGO A CARGO DEL CLIENTE', A: 'el Taller', B: 'la Junta de accionistas', C: 'las Contrataciones', M: 'el Mercado central', Mc: 'MERCADO', col: [0xa3b0c8, 0x2b4aa0, 0x424c60, 0x1a2f6e], luz: 0x4fc8ff, cartel: ['#1c2f70', '#ffffff', '#d9b24a'], suelo: 26, alto: 56,
    lemas: ['HANGAR 1 · ACTIVOS AÉREOS', 'EL MERCADO NUNCA CIERRA', 'NADIE ES DUEÑO DE MÁS QUE SU PARTE', 'UNA ACCIÓN, UN VOTO', 'UN MILLÓN DE ACCIONES, UN MILLÓN DE VOTOS', 'LA COMPETENCIA ES EL ENEMIGO', 'DESCANSO NO FACTURABLE', 'ACÁ SE FIJA EL PRECIO', 'EN EXPANSIÓN CONSTANTE', 'CADA OBÚS ES UNA OFERTA FINAL', 'LEA EL CONTRATO ANTES DE MORIR'] },
  HSN: { n: 'Kraken', hora: 18.3, R: 'la Columna', Rc: 'LA COLUMNA', aviso: 'NO GOLPEAR EL VIDRIO', A: 'el Astillero', B: 'el Puente', C: 'los Camarotes', M: 'la Máquina de rumbos', Mc: 'RUMBOS', col: [0x7d97a6, 0xc79a3c, 0x394b56, 0x10505c], luz: 0x46e0e8, cartel: ['#0f3d48', '#f2f8f6', '#c79a3c'], suelo: 26, alto: 56,
    lemas: ['HANGAR 1 · CUBIERTA DE VUELO', 'LA MAREA NO ESPERA', 'NINGÚN PUERTO ES AJENO', 'DE CADA BARCO, SU PEAJE', 'DE CADA PEAJE, UN BARCO', 'EL MAR TERMINA DONDE NOSOTROS QUEREMOS', 'GUARDIA CORTA, SUEÑO LARGO', 'ACÁ SE TRAZA EL RUMBO', 'TIERRA ADENTRO TAMBIÉN SE NAVEGA', 'CADA OBÚS PAGA FLETE', 'TODO A BABOR, NADA A PÉRDIDA'] },
  APF: { n: 'Gran Zimbabue', hora: 18.8, R: 'la Torre del fuego', Rc: 'LA TORRE', aviso: 'EL FUEGO NO SE APAGA', A: 'la Fragua', B: 'la Gran Palabra', C: 'las Aldeas', M: 'la Memoria de los pueblos', Mc: 'MEMORIA', col: [0x8d9468, 0xc2442c, 0x4c4b3e, 0xd8981e], luz: 0xffb030, cartel: ['#b83a24', '#ffe6a6', '#1c1c18'], suelo: 26, alto: 58,
    lemas: ['HANGAR 1 · ALAS DE LA SABANA', 'NADIE SE SALVA SOLO', 'SOY PORQUE SOMOS', 'DE CADA PUEBLO, UNA MANO', 'A CADA PUEBLO, SU TIERRA', 'EL QUE VA SOLO LLEGA PRIMERO; JUNTOS, LLEGAMOS', 'LA SOMBRA ES DE TODOS', 'LOS ABUELOS TAMBIÉN VOTAN', 'LAS PIEDRAS VOLVIERON A ANDAR', 'QUE LA TIERRA HABLE', 'EN PIE, LOS PUEBLOS'] },
  NRE: { n: 'Castrum', hora: 15, R: 'la Llama sagrada', Rc: 'LA LLAMA', aviso: 'FUEGO SAGRADO', A: 'la Fábrica', B: 'el Senado', C: 'los Cuarteles', M: 'el Mando de las legiones', Mc: 'MANDO', col: [0xe4decd, 0x7c2140, 0x5e554a, 0x5e1c70], luz: 0xb86cff, cartel: ['#5b1a4a', '#f7ecd0', '#c9a24a'], suelo: 26, alto: 52,
    lemas: ['HANGAR 1 · ÁGUILAS', 'ROMA NO DUERME', 'LA LEY VA ADELANTE', 'DE CADA CIUDAD, UNA COHORTE', 'DE CADA COHORTE, UNA CIUDAD', 'FUERZA Y DISCIPLINA', 'EL CAMPAMENTO SE LEVANTA AL ALBA', 'ACÁ SE ESCRIBE EL PARTE', 'TODOS LOS CAMINOS LOS HACEMOS NOSOTROS', 'CADA OBÚS LLEVA FIRMA', 'SALVE, EL QUE VUELVE'] },
  ZAL: { n: 'Stonehenge', hora: 8.3, R: 'la Caldera', Rc: 'CALDERA', aviso: 'PELIGRO · ALTA PRESIÓN', A: 'la Forja', B: 'la Mesa redonda', C: 'las Barracas', M: 'la Máquina analítica', Mc: 'MÁQUINA', col: [0x7f8a70, 0xa32c26, 0x6b5632, 0xa32c26], luz: 0xff8a3a, cartel: ['#8f2620', '#f6e9c6', '#c39a45'], suelo: 26, alto: 78,
    lemas: ['HANGAR 1 · EL PALOMAR', 'LA CALDERA NO SE APAGA', 'NINGÚN AMO, NINGUNA MÁQUINA', 'DE CADA TALLER, UN MARTILLO', 'A CADA MARTILLO, SU MÁQUINA', 'LA QUE NO SIRVE AL OBRERO, SE ROMPE', 'TÉ A LAS CINCO, PELEE QUIEN PELEE', 'LA ÚNICA QUE DEJAMOS EN PIE', 'LAS PIEDRAS TAMBIÉN MARCHAN', 'CADA OBÚS, HECHO A MANO', 'ARRIBA, LOS QUE GOLPEAN'] },
  SHD: { n: 'Taishan', hora: 9.2, R: 'la Presa', Rc: 'LA PRESA', aviso: 'PELIGRO · CAUDAL ALTO', A: 'los Talleres', B: 'la Sala del Canal', C: 'las Barracas', M: 'el Mando del Directorio', Mc: 'MANDO', col: [0xb4beb4, 0x4f8570, 0x505954, 0x2f6b58], luz: 0x7dffc8, cartel: ['#24594a', '#f0f6ee', '#c8b06a'], suelo: 27, alto: 46,
    lemas: ['HANGAR 1 · GRULLAS', 'EL RÍO NO SE DETIENE', 'CADA COSA EN SU CAUCE', 'TRES CAUDALES, UN CANAL', 'UN CANAL, MIL COMPUERTAS', 'LA ARMONÍA TAMBIÉN SE CALIBRA', 'AGUA QUIETA, AGUA LISTA', 'ACÁ SE ABREN LAS COMPUERTAS', 'LA MONTAÑA VA AL ENEMIGO', 'UN SOLO DISPARO, BIEN PENSADO', 'BAJO EL CIELO, TODO EN ORDEN'] },
  ZJP: { n: 'Daibutsu', hora: 19.4, R: 'la Campana', Rc: 'CAMPANA', aviso: 'NO TOCAR LA CAMPANA', A: 'la Armería', B: 'la Sala del trono', C: 'los Dormitorios', M: 'el Mando del Shogun', Mc: 'MANDO', col: [0x6a717e, 0xb63232, 0x3a3d45, 0xb02028], luz: 0xff4a4a, cartel: ['#8e1c24', '#fff3df', '#c79a45'], suelo: 26, alto: 52,
    lemas: ['HANGAR 1 · GOLONDRINAS DE ACERO', 'EL ACERO RECUERDA', 'LA DEUDA SE PAGA DE PIE', 'DE CADA CASA, UNA HOJA', 'DE CADA HOJA, UN HONOR', 'EL ASTILLERO FORJA, EL SHOGUN MANDA', 'DORMIR CON LA ARMADURA PUESTA', 'EL SILENCIO TAMBIÉN ES UNA ORDEN', 'LA MAREA SUBE A TIERRA', 'UN GOLPE, UNA RESPUESTA', 'NADIE RETROCEDE DOS VECES'] },
};
const MAYUS = (s) => s.toUpperCase(), sin = (s) => s.replace(/^(el|la|los|las) /, '');
/** «del Templo del Sol», «de la Asamblea», «de los Tambos». */
export const deSala = (s) => (s.startsWith('el ') ? 'd' + s : 'de ' + s);
export const sala = sin;
/** Un cartel de la Comuna, dicho por la facción dueña. */
export function traduce(F, texto) {
  const i = LEMAS.indexOf(texto); if (i >= 0) return F.lemas[i];
  if (texto === 'DIALÉCTICA') return MAYUS(F.n);
  return texto.replace('TALLER', MAYUS(sin(F.A))).replace('ASAMBLEA', MAYUS(sin(F.B))).replace('CÁPSULAS', MAYUS(sin(F.C))).replace('CEREBRO', F.Mc).replace('PELIGRO · PLASMA', F.aviso).replace('REACTOR', F.Rc);
}
