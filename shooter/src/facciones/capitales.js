/**
 * Las diez capitales como datos: lo que se pelea en cada etapa, el final propio y con qué se defiende la ciudad. Nada de Three acá.
 *   etapas   nombre de cada etapa y qué hay que lograr
 *   final    { tipo, ... } la última etapa, después de tomar el punto E:
 *            llaves    hay que operar todos los `sitios` (mantener E); lo hecho no se deshace
 *            medidor   cada sitio en manos del que ataca suma por segundo; el que defiende los puede recuperar
 *            jefe      hay que bajar a uno: `quien` 'bestia' (la máquina de la facción) o 'hombre' (con su guardia)
 *            campanas  con el punto E tomado suena una campanada cada tanto; a las doce, se terminó
 *   k        cuánta gente trae el que ataca comparado con lo normal (para emparejar)
 *   vuelve   cuánto tardan en volver los que la defienden, comparado con lo normal
 *   defensa  lo que hace la ciudad cada tanto mientras el punto E no cae: { t: lluvia|rayo|agua|gente|ojos|animo, ... }
 */
export const CAPITAL = {
  EFE: {
    vuelve: 1.1, k: 1.15, n: 'Buenos Aires', g: 'f', lema: 'La ciudad del agua no se rinde', etapas: ['La 9 de Julio', 'Camino a la Plaza', 'El Palacio del Agua'],
    final: { tipo: 'llaves', T: 7, mira: [84, 26, 12], sitios: [{ id: 'k1', n: 'Compuerta central', x: 74, z: 18 }, { id: 'k2', n: 'Compuerta norte', x: 108, z: -72 }, { id: 'k3', n: 'Compuerta sur', x: 108, z: 53 }], verbo: 'Cerrar la compuerta', haciendo: 'Cerrando la compuerta', hecho: 'Compuerta cerrada', pide: 'Cerrá las tres compuertas del Palacio', cuida: 'Que no cierren las compuertas' },
    defensa: { t: 'agua', n: 'Crece el acuífero', d: 'El Imperio suelta el agua por las calles bajas: el que ataca avanza a los tumbos.', cada: 62, dura: 13 },
    gana: 'Las cascadas se callaron y sonaron las campanas. Buenos Aires se entrega.', aguanta: 'El agua sigue corriendo. La Plaza de Mayo canta.',
  },
  NAS: {
    vuelve: .84, k: 1.0, n: 'Cusco', g: 'm', lema: 'Inti mira', etapas: ['Sacsayhuamán y San Blas', 'La Haukaypata', 'El Qorikancha'],
    final: { tipo: 'llaves', T: 7, mira: [112, 34, 0], sitios: [{ id: 'k1', n: 'Espejo del poniente', x: 68, z: 0 }, { id: 'k2', n: 'Espejo del norte', x: 100, z: -46 }, { id: 'k3', n: 'Espejo del sur', x: 100, z: 46 }], verbo: 'Girar el espejo', haciendo: 'Girando el espejo', hecho: 'Espejo girado', pide: 'Girá los tres espejos para apagar el disco', cuida: 'Que no toquen los espejos' },
    defensa: { t: 'rayo', n: 'El Rayo de Inti', d: 'El disco junta la luz y quema una calle entera. Cuando brille, buscá sombra.', cada: 58 },
    gana: 'El disco se apagó a pleno día. El Sapa Inti baja la escalinata sin corona.', aguanta: 'Inti sigue arriba. El Qorikancha arde de luz.',
  },
  FCU: {
    vuelve: .52, k: .95, n: 'Nueva York', g: 'f', lema: 'Todo tiene precio', etapas: ['El puente', 'Times Square y Wall Street', 'La Bolsa'],
    final: { tipo: 'medidor', T: 4, ritmo: 0.36, meta: 51, unidad: '%', que: 'de las acciones', mira: [112, 40, 0], sitios: [{ id: 'k1', n: 'Terminal 1', x: 85, z: -27 }, { id: 'k2', n: 'Terminal 2', x: 85, z: 27 }, { id: 'k3', n: 'Terminal 3', x: 139, z: -27 }, { id: 'k4', n: 'Terminal 4', x: 139, z: 27 }], verbo: 'Entrar en la terminal', haciendo: 'Comprando acciones', hecho: 'Terminal tomada', vuelve: 'Echarlos de la terminal', pide: 'Tomá las terminales y juntá el 51 % de las acciones', cuida: 'Recuperá las terminales antes de que lleguen al 51 %' },
    defensa: { t: 'gente', n: 'Contrato de urgencia', d: 'La ciudad paga y llegan contratistas: sus caídos vuelven en el acto y suman refuerzos.', cada: 74, suma: 0.05 },
    gana: 'Cincuenta y uno por ciento. La Gran Manhattan cambió de dueño sin que cerrara la rueda.', aguanta: 'La oferta fue rechazada. La campana de cierre la toca la Unión.',
  },
  /** Segunda ciudad de la Unión: no es capital, solo se pelea en el modo carrera. */
  LAX: {
    de: 'FCU', vuelve: .55, k: 1.05, n: 'Los Ángeles', g: 'f', lema: 'El show continúa', etapas: ['El Viaducto y la Estación Unión', 'El Bulevar y Pershing Square', 'Grand Park'],
    final: { tipo: 'medidor', T: 4, ritmo: 0.4, meta: 100, unidad: '%', que: 'de la señal', mira: [112, 44, 0], sitios: [{ id: 'k1', n: 'Antena norte', x: 86, z: -28 }, { id: 'k2', n: 'Antena sur', x: 86, z: 28 }, { id: 'k3', n: 'Antena de Spring', x: 137, z: -32 }, { id: 'k4', n: 'Antena de Main', x: 137, z: 32 }], verbo: 'Girar la antena', haciendo: 'Girando la antena', hecho: 'Antena tomada', vuelve: 'Devolver la antena a la Unión', pide: 'Tomá las antenas y mantenelas hasta que la señal llegue al 100 %', cuida: 'Recuperá las antenas antes de que la señal llegue al 100 %' },
    defensa: { t: 'gente', n: 'Contratan extras', d: 'La Unión paga doble por día y se llena de voluntarios: sus caídos vuelven en el acto y suman refuerzos.', cada: 74, suma: 0.05 },
    gana: 'Toda la costa vio lo mismo a la misma hora: Rosario Valenzuela en la escalera del Ayuntamiento, y la Unión yéndose por la autopista.', aguanta: 'La transmisión se cortó. En su lugar pasaron un aviso de dentífrico.',
  },
  HSN: {
    vuelve: .53, k: .95, n: 'Singapur', g: 'f', lema: 'El mar cobra sus deudas', etapas: ['Barrio Chino y Clarke Quay', 'El río', 'La Cámara de Compensación'],
    final: { tipo: 'llaves', T: 5.5, mira: [114, 30, 0], sitios: [{ id: 'k1', n: 'Amarra noroeste', x: 97, z: -16 }, { id: 'k2', n: 'Amarra suroeste', x: 97, z: 16 }, { id: 'k3', n: 'Amarra noreste', x: 131, z: -16 }, { id: 'k4', n: 'Amarra sureste', x: 131, z: 16 }], verbo: 'Cortar la amarra', haciendo: 'Cortando la amarra', hecho: 'Amarra cortada', pide: 'Cortá las cuatro amarras de la flota', cuida: 'Que no corten las amarras' },
    defensa: { t: 'lluvia', n: 'Andanada de la flota', d: 'Los barcos amarrados tiran por encima de los techos. Si suena la bocina, no te quedes quieto.', cada: 56, tiros: 9, r: 17, bocina: true },
    gana: 'La flota se va con la corriente y el faro se apagó. No queda nada que compensar.', aguanta: 'El faro sigue girando. Las cuentas cierran.',
  },
  ZJP: {
    vuelve: .5, k: .96, n: 'Tokio', g: 'm', lema: 'El acero recuerda', etapas: ['Shibuya y el santuario', 'El Gran Torii y Akihabara', 'El dique de Yokosuka'],
    final: { tipo: 'jefe', quien: 'bestia', aguante: 2.4, x: 98, z: 0, yaw: Math.PI / 2, mira: [116, 24, 0], pide: 'El mecha del Shogun salió del dique: hay que derribarlo', cuida: 'Cubrí al mecha del Shogun' },
    defensa: { t: 'ojos', n: 'Enjambre de drones', d: 'Los drones de la ciudad marcan a todos los que atacan y afinan la puntería de la guardia.', cada: 54, dura: 11, punteria: true },
    gana: 'Cayó el mecha y atrás se vino abajo el gigante del dique. El Shogun ordena envainar.', aguanta: 'El mecha vuelve caminando a su dique. Tokio prende las luces.',
  },
  SHD: {
    vuelve: 1.05, k: 1.1, n: 'Pekín', g: 'm', lema: 'La armonía se mantiene', etapas: ['La Puerta del Sur y los hutong', 'La Avenida de la Armonía', 'La Gran Represa'],
    final: { tipo: 'llaves', T: 9, mira: [106, 26, 0], sitios: [{ id: 'k1', n: 'Turbina norte', x: 92, z: -37 }, { id: 'k2', n: 'Turbina sur', x: 92, z: 37 }], verbo: 'Abrir la turbina', haciendo: 'Abriendo la turbina', hecho: 'Turbina abierta', pide: 'Abrí las dos turbinas para vaciar la represa', cuida: 'Que no abran las turbinas' },
    defensa: { t: 'agua', n: 'Vertido controlado', d: 'La represa abre un vertedero y el agua corre por las avenidas: el que ataca queda en el barro.', cada: 66, dura: 14 },
    gana: 'El agua bajó por el canal y apagó las pantallas una por una. El Directorio firma.', aguanta: 'La represa sigue cerrada. Las pantallas dicen que hoy no pasó nada.',
  },
  APF: {
    vuelve: .45, k: .9, n: 'Lagos', g: 'f', lema: 'Acá decidimos entre todos', etapas: ['Balogun y la Estación', 'La avenida y Makoko', 'El Congreso Continental'],
    final: { tipo: 'medidor', T: 4, ritmo: 4.3, meta: 601, unidad: '', que: 'votos', mira: [112, 30, 0], sitios: [{ id: 'k1', n: 'Consejo del Sahel', x: 86, z: -22 }, { id: 'k2', n: 'Consejo del Golfo', x: 86, z: 22 }, { id: 'k3', n: 'Consejo del Valle', x: 138, z: -22 }, { id: 'k4', n: 'Consejo del Cabo', x: 138, z: 22 }], verbo: 'Hablar en el consejo', haciendo: 'Convenciendo al consejo', hecho: 'El consejo votó', vuelve: 'Dar vuelta el voto', pide: 'Ganá los consejos hasta juntar 601 votos por la paz', cuida: 'Dales vuelta los votos antes de los 601' },
    defensa: { t: 'gente', n: 'Sale el barrio', d: 'Suenan los tambores y el barrio entero sale a la calle: sus caídos vuelven en el acto.', cada: 68, suma: 0.05 },
    gana: 'Seiscientos uno. El Congreso votó la paz y nadie discute un voto en Lagos.', aguanta: 'La moción no pasó. Se baila en Balogun.',
  },
  NRE: {
    vuelve: .95, k: 1.22, n: 'Roma', g: 'f', lema: 'Senatus Populusque Romanus', etapas: ['El Arco y el acueducto', 'El Foro y el mercado', 'El Nuevo Coliseo'],
    final: { tipo: 'jefe', quien: 'hombre', nombre: 'Prefecto Cayo Druso', guardia: 5, x: 116, z: 0, yaw: Math.PI / 2, mira: [104, 14, 0], pide: 'El Prefecto salió a la arena: hay que vencerlo', cuida: 'Que no caiga el Prefecto' },
    defensa: { t: 'animo', n: 'Ruge el Coliseo', d: 'La multitud grita y se oye en toda Roma: los que defienden corren más y tiran mejor.', cada: 60, dura: 11 },
    gana: 'El Prefecto dejó el gladio en la arena. El público, de pie, no sabe a quién aplaudir.', aguanta: 'Pulgar arriba. Roma sigue siendo Roma.',
  },
  ASC: {
    vuelve: .5, k: .85, n: 'Berlín', g: 'f', lema: 'Cada uno según su capacidad de cálculo', etapas: ['La Puerta y el Muro', 'La Alexanderplatz y la Allee', 'La Planta de Brandeburgo'],
    final: { tipo: 'medidor', T: 5, ritmo: 0.42, base: 38, meta: 100, unidad: '°C', que: 'en el núcleo', enfria: 0.5, mira: [116, 30, 0], sitios: [{ id: 'k1', n: 'Circuito oeste', x: 86, z: 0 }, { id: 'k2', n: 'Circuito norte', x: 116, z: -28 }, { id: 'k3', n: 'Circuito sur', x: 116, z: 28 }], verbo: 'Cortar el circuito', haciendo: 'Cortando la refrigeración', hecho: 'Circuito cortado', vuelve: 'Reabrir el circuito', pide: 'Cortá la refrigeración hasta que el núcleo pase los 100 °C', cuida: 'Reabrí los circuitos antes de los 100 °C' },
    defensa: { t: 'ojos', n: 'Barrido de cámaras', d: 'Las cámaras de toda la ciudad cruzan datos: por unos segundos los que atacan no tienen dónde esconderse.', cada: 50, dura: 9 },
    gana: 'El núcleo se apagó para no fundirse. Por primera vez en años, alguien tiene que decidir a mano.', aguanta: 'Temperatura normal. La asamblea sigue mañana a las nueve.',
  },
  ZAL: {
    vuelve: .8, k: 1.05, n: 'Londres', g: 'f', lema: 'Dios y el Rey, en ese orden', etapas: ['Docklands y Peckham', 'Horse Guards y Whitehall', 'El Palacio'],
    final: { tipo: 'campanas', n: 12, cada: 5.6, mira: [118, 34, 0], sitios: [], pide: 'Aguantá frente al Palacio: a la duodécima campanada, el Rey capitula', cuida: 'Recuperá la plaza antes de la duodécima campanada' },
    defensa: { t: 'lluvia', n: 'El dirigible pasa', d: 'El dirigible de la corona suelta bombas sobre las calles donde se junta el ataque.', cada: 60, tiros: 7, r: 14, dirigible: true },
    gana: 'Doce campanadas y silencio. El Rey firma con la pluma del abuelo.', aguanta: 'El reloj no se paró. Té a las cinco.',
  },
};
/** De qué facción es una ciudad: casi siempre la clave es la misma, salvo las que no son capital (`de`). */
export const duenaDe = (c) => CAPITAL[c]?.de ?? c;
/** "de Buenos Aires", "de Lagos". */
export const deCap = (f) => 'de ' + CAPITAL[f].n;
