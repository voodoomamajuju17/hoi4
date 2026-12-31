/**
 * MISIONES DEL MODO CARRERA — la conquista de Los Ángeles, de las Tierras Sin Ley contra la Unión. Datos puros.
 *   Ocho niveles y cuatro revanchas (A a D). Cada una: dónde, con qué entrada, qué órdenes (ver battle/mision.js) y con qué gente.
 *   ej        [nosotros, ellos] en unidades de ejército; `casa` es quién defiende y tiene base
 *   el        cuántos de ellos hay en el campo por cada uno nuestro
 *   salida    por dónde entra el personaje, si no es por la base: { x, z, yaw } (yaw 0 mira al norte, a -z)
 *   charla    lo que se oye por radio en la entrada; `quien` lo dice, o el guía
 *   l         el lugar de cada orden, dicho con su artículo
 *   encargos  lo que te pagan aparte; las cuentas están en reglas.js
 */
const N = 'nosotros', E = 'ellos';
export const YO = 'ZAN', RIVAL = 'FCU', JEFA = 'arte/cau_son.webp';

export const MISIONES = {
  1: {
    n: 'El primer jornal', lugar: 'Mexicali, Baja California', px: [-115.47, 32.62], mapa: 'desierto', cielo: 'manana', hora: '07:10', size: 10, el: 0.7, tk: [90, 70], skill: -1,
    nombres: { Pozos: 'Pozos de Mexicali', Caravasar: 'Parador de la Ruta 2', Oasis: 'Canal Todo Americano' }, casa: E, ej: [{ inf: 2, mot: 1 }, { inf: 2, mot: 1 }],
    entrada: { tipo: 'camion', de: [-206, 30], a: [-150, 26] }, guia: 'Sargento Alambre',
    charla: ['Si nunca tiraste, hoy aprendés', 'Los pozos primero. Quedate cerca y no te adelantes'],
    parte: 'La Unión cerró los pozos y puso un guardia en cada canilla. Vos necesitás un jornal y nosotros necesitamos agua. Subite al camión, seguí al sargento Alambre y hacé lo que te diga.',
    pasos: [{ tipo: 'tomar', l: 'los pozos', flags: ['A'], dice: 'Seguí al sargento Alambre hasta los pozos' }, { tipo: 'tomar', l: 'el parador', flags: ['C'], dice: 'Ahora el parador. Ahí duermen los guardias', suma: [12, 6] }, { tipo: 'aguantar', l: 'el parador', flags: ['C'], seg: 60, ola: 25, dice: 'Van a querer recuperarlo. Un minuto y se cansan' }],
    encargos: [['bajas', 4], ['revisar', 3]], paga: 190,
    gana: ['Hay agua', 'Los pozos cambiaron de dueño y a la noche corrió agua en todo Mexicali.'], pierde: ['Siguen secos', 'El camión volvió con la mitad de la gente y sin una gota.'],
  },
  2: {
    n: 'Que no pasen', lugar: 'Valle Imperial', px: [-115.55, 32.98], mapa: 'estepa', cielo: 'mapa', hora: '18:20', size: 14, el: 1, tk: [75, 260], skill: -1,
    nombres: { Granja: 'Granja Brawley', Estación: 'Estación Calipatria', Kurgán: 'Loma del Obsidiana' }, casa: N, ej: [{ inf: 3, mot: 1, bun: 2, base: 1 }, { inf: 3, mot: 2, tan: 1 }],
    entrada: { tipo: 'blindado', de: [-120, 10], a: [-52, 8] }, salida: { x: -46, z: 8, yaw: -1.57 }, guia: 'Sargento Alambre',
    charla: ['Esa artillería no es nuestra', 'Cuando baje la rampa, derecho a la estación'],
    parte: 'Nos siguieron. Vienen por la vía con el doble de gente y hay setenta y cinco de los nuestros, ni uno más. No hay refuerzos: cada uno que cae es uno menos. Aguanten el trigo hasta que oscurezca.',
    pasos: [{ tipo: 'aguantar', l: 'la estación', flags: ['C'], seg: 110, ola: 35, dice: 'No hay refuerzos: cada baja cuenta' }, { tipo: 'aguantar', l: 'la granja', flags: ['A'], seg: 110, ola: 30, fuego: 6, dice: 'Atrás, a la granja. Acá se decide' }, { tipo: 'tomar', l: 'la estación', flags: ['C'], dice: 'Se quedaron sin aire. ¡Todos a la estación!' }],
    encargos: [['muertes', 2], ['fija', 4]], paga: 270,
    gana: ['No pasaron', 'Oscureció y las luces de la Unión dieron la vuelta. El trigo sigue en pie, casi todo.'], pierde: ['Pasaron', 'Las columnas de la Unión durmieron en la granja.'],
  },
  3: {
    n: 'La batería de Punta Loma', lugar: 'Bahía de San Diego', px: [-117.24, 32.68], mapa: 'puerto', cielo: 'nublado', hora: '05:50', size: 16, el: 0.8, tk: [130, 130], skill: -0.5,
    nombres: { Terminal: 'Terminal B', Muelle: 'Muelle Broadway', Aduana: 'Aduana de San Diego', Combustible: 'Tanques de Coronado', Datacenter: 'Datacenter Pacífico' }, casa: E, ej: [{ inf: 4, mot: 1, tan: 1 }, { inf: 4, mot: 1, tan: 1, art: 2 }],
    entrada: { tipo: 'lancha', de: [-150, 200], a: [-74, 73.6] }, salida: { x: -74, z: 56, yaw: 0 }, guia: 'Sargento Alambre',
    charla: ['La cabeza abajo hasta que caiga la rampa', 'Los cañones están del otro lado de la terminal'],
    parte: 'Cada barco que trae comida pasa a tiro de tres cañones. Hoy no van a tirar más. Entrás por el agua, tomás la terminal para que baje el resto y le ponés una carga a cada uno.',
    pasos: [{ tipo: 'tomar', l: 'la terminal', flags: ['B'], dice: 'La terminal primero: ahí baja la gente' }, { tipo: 'volar', que: 'obus', n: 3, cerca: ['C', 'D', 'E'], dice: 'Arrimate, mantené E y salí corriendo', suma: [10, 10] }, { tipo: 'tomar', l: 'la aduana', flags: ['D'], dice: 'Queda la aduana y el puerto es nuestro' }],
    encargos: [['volar', 1], ['bajas', 8]], paga: 380,
    gana: ['La bahía, abierta', 'Esa tarde entraron once barcos con las luces prendidas.'], pierde: ['Los cañones siguen ahí', 'Hubo que volver nadando, los que sabían.'],
  },
  4: {
    n: 'Salto nocturno', lugar: 'Paso del Cajón', px: [-117.45, 34.31], mapa: 'paso', cielo: 'noche', hora: '01:30', size: 14, el: 0.72, tk: [80, 150], skill: 0,
    nombres: { 'Puente de hielo': 'Puente de la 138', 'Datacenter Glaciar': 'Relevo del Cajón', 'Mina vieja': 'Mina del Cajón', 'Refugio Las Torres': 'Parador Summit' }, casa: E, ej: [{ inf: 4 }, { inf: 4, mot: 1, tan: 1, aa: 2 }],
    entrada: { tipo: 'paracaidas', de: [-60, -40], a: [34, 40] }, salida: { x: 34, z: 40, yaw: -2.4 },
    quien: 'Despachador', charla: ['Luz roja. Todos de pie', 'Con la verde salen de a uno. Nadie frena en la rampa'],
    parte: 'Ahora mandás vos, sargento. Los antiaéreos del paso no dejan volar ni a los pájaros. Saltás de noche, atrás de ellos, con tu escuadrón y sin ningún blindado. Volalos, tomá el relevo y aguantá hasta que pase la columna.',
    pasos: [{ tipo: 'volar', que: 'aa', n: 3, cerca: ['C', 'E', 'D'], dice: 'Tu escuadrón cayó con vos. Con Z le das órdenes' }, { tipo: 'tomar', l: 'el relevo', flags: ['D'], dice: 'El relevo: ahí está la radio del paso' }, { tipo: 'aguantar', l: 'el relevo', flags: ['D'], seg: 90, ola: 30, dice: 'La columna viene subiendo. Que encuentre la puerta abierta' }],
    encargos: [['volar', 2], ['levantar', 1]], paga: 520,
    gana: ['El paso es nuestro', 'La columna cruzó el Cajón con las luces apagadas. Nadie le tiró un tiro.'], pierde: ['El paso sigue cerrado', 'La nieve tapó los paracaídas antes de que amaneciera.'],
  },
  5: {
    n: 'La Monopoly', lugar: 'Lago seco del Mirage, Mojave', px: [-117.6, 34.63], mapa: 'salar', cielo: null, hora: '16:45', size: 12, tk: [120, 100], skill: 0, caza: true, casa: E, ej: [{ inf: 4, mot: 3 }, { inf: 4 }],
    entrada: { tipo: 'caza' }, adentro: { tipo: 'abordaje', de: [-61, 1.5], a: [-53, 0.5] },
    quien: 'Rosario', charla: ['Ahí la tienen. No frena por nadie', 'Primero la escolta, después las torretas', 'El que se quede sin nafta, que salte al de al lado'], charlaB: ['Estamos adentro. Dos salas y ponés la carga'],
    parte: 'La Unión mandó su fortaleza: doscientos metros de acero que no frenan nunca. Bueno, nosotros tampoco. La corremos por el salar, le volamos las torretas, la abordás en marcha y le dejás un regalo adentro.',
    encargos: [['torretas', 2], ['bomba', 1]], paga: 740,
    gana: ['La Monopoly no anda más', 'Se la vio arder desde Barstow. Los chicos venden pedazos en la ruta.'], pierde: ['Siguió de largo', 'Una nube de sal en el horizonte, y nada más.'],
  },
  6: {
    n: 'Long Beach bajo el agua', lugar: 'Long Beach', px: [-118.19, 33.77], mapa: 'punta', cielo: 'mediodia', hora: '12:00', size: 18, el: 0.95, tk: [190, 190], skill: 0,
    nombres: { 'Zona Franca': 'Signal Hill', 'Costanera inundada': 'Shoreline inundada', 'Plaza de Armas': 'Pine Avenue', Aduana: 'Terminal Island', 'Datacenter Sur': 'Datacenter Long Beach' }, casa: E, ej: [{ inf: 5, mot: 1, tan: 3, art: 1 }, { inf: 5, mot: 1, tan: 3, bun: 2 }],
    entrada: { tipo: 'columna', de: [-150, -13], a: [-101, -13] },
    quien: 'Conductor', charla: ['El agua llega a las orugas. Pasamos', 'La infantería baja antes del cruce'],
    parte: 'Capitán: tres tanques, dos escuadrones y una ciudad a medio hundir. Abrí el camino por las avenidas, que la infantería te cuide los costados. Del otro lado están los blindados de Harrington.',
    pasos: [{ tipo: 'tomar', l: 'Signal Hill y la costanera', flags: ['A', 'B'], dice: 'Las dos a la vez, o aguantá una medio minuto' }, { tipo: 'tomar', l: 'Pine Avenue', flags: ['C'], suma: [22, 14], dice: 'Pine Avenue: de ahí salen todas las calles' }, { tipo: 'romper', que: 'tanque', n: 2, dice: 'Mandaron los blindados. Que no vuelvan' }, { tipo: 'tomar', l: 'Terminal Island y el datacenter', flags: ['D', 'E'], suma: [22, 14], dice: 'Terminal Island y el datacenter, y se abre la ruta a Los Ángeles' }],
    encargos: [['vehiculos', 1], ['capturas', 2]], paga: 1050,
    gana: ['Ruta abierta', 'Los tanques cruzaron Long Beach con el agua por las orugas. Adelante ya se ven las torres.'], pierde: ['Nos frenaron en la orilla', 'La marea subió sobre los tanques que quedaron.'],
  },
  7: {
    n: 'Luces de Hollywood', lugar: 'Hollywood, Los Ángeles', px: [-118.33, 34.1], mapa: 'cap_LAX', cielo: 'noche', hora: '23:15', size: 20, el: 0.85, tk: [230, 230], skill: 0.5, casa: E, arma: true, ej: [null, { inf: 6, mot: 1, tan: 2, art: 2, avi: 1 }],
    entrada: { tipo: 'nave', de: [30, -270], a: [14, -98] }, salida: { x: 17, z: -98, yaw: 3.14 },
    quien: 'Piloto', charla: ['Ese es el cartel. Los dejo atrás', 'Apenas toque, salten: no me puedo quedar'],
    parte: 'Coronel, esta vez elegís vos parte de la fuerza. Bajás atrás del cartel, tomás el bulevar y volás los antiaéreos: sin eso, mañana no entra nadie. Harrington va a mandar todo lo que tenga prendido.',
    pasos: [{ tipo: 'tomar', l: 'el bulevar', flags: ['C'], dice: 'El bulevar, de vereda a vereda' }, { tipo: 'volar', que: 'aa', n: 2, cerca: ['C', 'D'], suma: [20, 10], dice: 'Sin antiaéreos, el cielo es nuestro' }, { tipo: 'aguantar', l: 'el bulevar', flags: ['C'], seg: 120, ola: 35, fuego: 7, dice: 'Contraatacan. Que se rompan contra el bulevar' }, { tipo: 'tomar', l: 'Pershing Square', flags: ['D'], suma: [25, 15], dice: 'Pershing Square: la puerta del centro' }],
    encargos: [['volar', 1], ['vehiculos', 1]], paga: 1500,
    gana: ['Hollywood es de la frontera', 'Alguien subió al cerro y cambió dos letras del cartel.'], pierde: ['Se apagaron las luces', 'Harrington cortó la corriente y salimos a tientas.'],
  },
  8: {
    n: 'La toma de Los Ángeles', lugar: 'Centro de Los Ángeles', px: [-118.24, 34.05], mapa: 'cap_LAX', cielo: 'mapa', hora: '15:55', size: 20, el: 0.9, skill: 0.5, casa: E, arma: true, toma: true, ej: [null, { inf: 7, mot: 2, tan: 3, art: 3, avi: 2, gen: 'harrington' }],
    entrada: { tipo: 'columna', de: [-188, 1], a: [-136, 1] },
    quien: 'Conductor', charla: ['El viaducto está libre hasta la mitad', 'Mire atrás, comandante. Esa es toda la frontera'],
    parte: 'Comandante. El ejército es tuyo: vos lo armás, vos lo equipás y vos decidís. Cruzá el viaducto, tomá la ciudad cuadra por cuadra y poné nuestra señal en las cuatro antenas de Harrington. Yo te espero en el Ayuntamiento.',
    encargos: [['capturas', 3], ['bajas', 15]], paga: 2600,
    gana: ['Los Ángeles no tiene dueño', 'A las seis de la tarde la señal cambió en todas las pantallas de la ciudad.'], pierde: ['Harrington cobró la cuenta', 'La ciudad volvió a prenderse cuadra por cuadra, del lado de ellos.'],
  },
  A: {
    n: 'Contrabando', lugar: 'Tecate', px: [-116.63, 32.57], mapa: 'desierto', cielo: 'noche', hora: '03:20', size: 10, el: 0.85, tk: [85, 75], skill: -1, rev: true,
    nombres: { Vivero: 'Depósito de Tecate', Datacenter: 'Peaje de la Unión', Caravasar: 'Cervecería vieja' }, casa: E, ej: [{ inf: 2, mot: 1 }, { inf: 2, mot: 2 }],
    entrada: { tipo: 'camion', de: [-204, -40], a: [-148, -40] }, guia: 'Sargento Alambre',
    charla: ['Luces apagadas. El que fuma, baja', 'Al frente está el depósito. Despacio'],
    parte: 'Mala noche la de ayer. Esta puede ser peor o puede ser la que cuente. Hay un depósito lleno en Tecate y un peaje que estorba. Entramos sin luces.',
    pasos: [{ tipo: 'tomar', l: 'el depósito', flags: ['B'], dice: 'El depósito, sin hacer ruido de más' }, { tipo: 'romper', que: 'explorador', n: 1, dice: 'La patrulla vuelve. Que no avise' }, { tipo: 'tomar', l: 'el peaje', flags: ['D'], suma: [10, 5], dice: 'El peaje, y a casa' }],
    encargos: [['bajas', 4], ['revisar', 3]], paga: 110,
    gana: ['Otra oportunidad', 'El camión volvió lleno. Rosario te hizo un lugar en la mesa.'], pierde: ['Hasta acá', 'Nadie preguntó por vos en el campamento.'],
  },
  B: {
    n: 'El puente del Colorado', lugar: 'Delta del Colorado', px: [-114.75, 32.2], mapa: 'selva', cielo: 'nublado', hora: '09:05', size: 14, el: 0.72, tk: [85, 220], skill: -0.5, rev: true,
    nombres: { 'Puente viejo': 'Puente de San Luis', Aldea: 'Campamento Cucapá', Pirámide: 'Represa Morelos' }, casa: N, ej: [{ inf: 3, mot: 1, bun: 2, base: 1 }, { inf: 4, mot: 2, tan: 1 }],
    entrada: { tipo: 'blindado', de: [-110, 6], a: [-44, 4] }, salida: { x: -40, z: 3, yaw: -1.57 }, guia: 'Sargento Alambre',
    charla: ['Suena feo, pero la chapa aguanta', 'El puente está al frente. Nadie cruza'],
    parte: 'Venimos golpeados y ellos lo saben. Si cruzan el puente, llegan a las casas. No hay refuerzos. Aguantalo y te vuelvo a poner al frente.',
    pasos: [{ tipo: 'aguantar', l: 'el puente', flags: ['C'], seg: 130, ola: 32, fuego: 5, dice: 'El puente, y nadie más que nosotros' }, { tipo: 'tomar', l: 'la represa', flags: ['D'], suma: [14, 0], dice: 'Ahora crucen ustedes: a la represa' }],
    encargos: [['muertes', 3], ['bajas', 8]], paga: 230,
    gana: ['El puente aguantó', 'Del otro lado quedaron los camiones de la Unión, con las puertas abiertas.'], pierde: ['Cruzaron', 'El campamento se fue de noche, río abajo.'],
  },
  C: {
    n: 'Tormenta en Barstow', lugar: 'Barstow, Mojave', px: [-117.02, 34.9], mapa: 'desierto', cielo: 'tormenta', hora: '14:35', size: 16, el: 0.75, tk: [140, 140], skill: 0, rev: true,
    nombres: { Datacenter: 'Datacenter Barstow', Oasis: 'Estación Harvey', Caravasar: 'Parador de la 66' }, casa: E, ej: [{ inf: 4, mot: 2, tan: 1 }, { inf: 4, mot: 1, tan: 2, art: 2 }],
    entrada: { tipo: 'nave', de: [-190, -150], a: [-112, 6] }, salida: { x: -112, z: 6, yaw: -1.57 },
    quien: 'Piloto', charla: ['No veo el piso. Avisen si lo tocamos', 'Un minuto. Tápense la cara'],
    parte: 'Con esta arena no ven a diez metros, y nosotros nacimos acá adentro. Tres cañones apuntan a la ruta. Entrá con la tormenta y salí antes que ella.',
    pasos: [{ tipo: 'tomar', l: 'el parador', flags: ['C'], dice: 'El parador, para no perderse' }, { tipo: 'volar', que: 'obus', n: 3, cerca: ['D', 'E', 'C'], suma: [14, 8], dice: 'Los tres cañones, a mano si hace falta' }],
    encargos: [['volar', 2], ['vehiculos', 1]], paga: 520,
    gana: ['La tormenta era nuestra', 'Cuando bajó la arena, los cañones apuntaban al piso.'], pierde: ['Se levantó el viento', 'La arena tapó todo, también a los nuestros.'],
  },
  D: {
    n: 'Lluvia en Anaheim', lugar: 'Anaheim', px: [-117.91, 33.83], mapa: 'punta', cielo: 'tormenta', hora: '20:40', size: 18, el: 1, tk: [190, 190], skill: 0.5, rev: true, arma: true,
    nombres: { 'Zona Franca': 'Harbor Boulevard', 'Costanera inundada': 'Santa Ana inundada', 'Plaza de Armas': 'El parque', Aduana: 'Estacionamiento norte', 'Datacenter Sur': 'Datacenter Anaheim' }, casa: E, ej: [null, { inf: 6, mot: 1, tan: 2, art: 1, gen: 'burke' }],
    entrada: { tipo: 'blindado', de: [-148, -30], a: [-98, -30] },
    quien: 'Conductor', charla: ['Llueve adentro también, disculpen', 'El parque está a tres cuadras'],
    parte: 'Perdimos una, no la guerra. El general Burke puso su puesto de mando en un parque de diversiones cerrado. Si cae él, el camino a Los Ángeles se abre de nuevo. Es la última bala: apuntá bien.',
    pasos: [{ tipo: 'tomar', l: 'el parque', flags: ['C'], dice: 'El parque, entre los juegos' }, { tipo: 'cazar', flags: ['D', 'E'], suma: [20, 10], dice: 'Está cerca. Seguí a su guardia' }, { tipo: 'aguantar', l: 'el parque', flags: ['C'], seg: 70, ola: 25, fuego: 7, dice: 'Quieren llevárselo. Que vengan' }],
    encargos: [['bajas', 10], ['capturas', 1]], paga: 900,
    gana: ['Burke firmó', 'La cláusula de fuerza mayor no cubría esto.'], pierde: ['No quedan balas', 'La lluvia apagó los fuegos del campamento, y nadie los volvió a prender.'],
  },
};
export const RUTA = [1, 2, 3, 4, 5, 6, 7, 8], DE_REVANCHA = { 1: 'A', 2: 'A', 3: 'B', 4: 'B', 5: 'C', 6: 'C', 7: 'D', 8: 'D' };
