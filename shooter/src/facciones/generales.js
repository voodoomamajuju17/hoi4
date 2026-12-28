/**
 * GENERALES — seis por facción. Los nombres, los retratos y las historias salen del mod 2100 Meganations: las cuatro leyendas militares de cada facción y dos mandos más.
 *   f: facción · n: como lo nombran en la batalla · t: con su grado · a: como le dicen · q: quién es
 *   es: en qué es bueno (ESPECIAL) · o: su orden en el campo (ORDEN) · on: cómo se llama la suya · da: lo que les da a los que tiene cerca (DONES) · cls: con qué pelea
 * Acá están los datos y las cuentas que no dependen de nadie más; la carrera de cada uno (ascensos, heridas, prisión) la lleva mundo/generales.js.
 */
export const ESPECIAL = {
  inf: { n: 'Infantería', d: 'Más refuerzos por cada unidad de infantería que lleve' },
  tan: { n: 'Blindados', d: 'Tanques de repuesto para su ejército' },
  art: { n: 'Artillería', d: 'Trae andanadas propias, aunque no lleve artillería' },
  aer: { n: 'Aviación', d: 'Siempre tiene un avión en el campo, y más repuestos' },
  mar: { n: 'Guerra de costa', d: 'En la costa trae refuerzos y andanadas desde el mar' },
  def: { n: 'Defensa', d: 'Muchos refuerzos cuando defiende' },
  atq: { n: 'Ataque', d: 'Muchos refuerzos cuando ataca' },
  log: { n: 'Logística', d: 'Atacar le cuesta la mitad de combustible, y trae refuerzos siempre' },
};
/**
 * Las órdenes: una por general, con pocas cargas. `apunta`: hay que decirle dónde. `cd`: segundos entre una y otra.
 */
export const ORDEN = {
  barrera: { n: 'Barrera rodante', d: 'Una cortina de artillería que avanza hacia donde marques', apunta: true, cd: 70, r: 26 },
  avion: { n: 'Pasada aérea', d: 'Un avión cruza el campo y deja una hilera de bombas donde marques', apunta: true, cd: 70, r: 24 },
  humo: { n: 'Cortina de humo', d: 'Una pared de humo delante de donde marques, para cruzar a cubierto', apunta: true, cd: 50, r: 22 },
  freno: { n: 'Terreno imposible', d: 'Durante medio minuto, los que pisen la zona van a la rastra y se lastiman', apunta: true, cd: 65, r: 19 },
  comando: { n: 'Golpe por atrás', d: 'Cuatro de los tuyos aparecen detrás del punto que marques', apunta: true, cd: 75, r: 14 },
  carga: { n: 'Carga', d: 'Por veinte segundos todos corren más, pegan más y toman los puntos más rápido', cd: 75 },
  muro: { n: 'Ni un paso atrás', d: 'Por veinticinco segundos, los que estén en un punto propio o cerca del general aguantan casi el doble', cd: 75 },
  refuerzo: { n: 'Segunda ola', d: 'Llegan refuerzos y los que esperaban para volver salen ya mismo', cd: 80 },
  cura: { n: 'Hospital de campaña', d: 'Cura a todos, levanta a los que cayeron y repara un tercio de cada vehículo', cd: 70 },
  ojos: { n: 'Todo a la vista', d: 'Por veinte segundos se ve a cada enemigo, y los tuyos tiran mejor', cd: 65 },
  apagon: { n: 'Apagón', d: 'Por dieciocho segundos les falla todo: pierden el mapa, tiran peor y los vehículos se frenan', cd: 75 },
  blindados: { n: 'Reserva blindada', d: 'Llega un tanque con su tripulación, además de los del ejército', cd: 95 },
};

const L = (f, ...X) => X.map(([id, n, t, a, es, o, on, da, cls, q]) => [id, { f, n, t, a, es, o, on, da, cls, q }]);
export const GENERALES = Object.fromEntries([
  ...L('EFE',
    ['irupe', 'Irupé', 'Mariscala Irupé Valdivia', 'Madre de las Raíces', 'def', 'freno', 'Las raíces', 'firme', 'apoyo', 'A los quince años sostuvo el puente de Iguazú con cuarenta milicianos y un camión de plantines. El puente cayó; el monte que plantó sobre las ruinas sigue ahí, y desde entonces nadie lo cruzó.'],
    ['ybarra', 'Ybarra', 'General Ceferino Ybarra', 'El Gliptodonte', 'tan', 'blindados', 'Despertar a la bestia', 'corre', 'antitanque', 'Le dicen como los tanques vivos que maneja. Metió uno por la pared del viejo Congreso y salió del otro lado con los archivos en el lomo. Sus tripulaciones dicen que les habla a las bestias antes de cada carga, y que le contestan.'],
    ['potiguara', 'Potiguara', 'Generala Jacy Potiguara', 'La Selva Ve', 'atq', 'ojos', 'La selva ve', 'punteria', 'tirador', 'Jefa de los guardaparques del Xingú. Cuando los mercenarios de la Unión cruzaron la frontera, los dejó caminar nueve días monte adentro. Al décimo, ninguno sabía dónde quedaba el norte.'],
    ['arandu', 'Arandú', 'Almirante Tomás Arandú', 'El Casco que Cicatriza', 'mar', 'cura', 'El casco cicatriza', 'cura', 'apoyo', 'Se crió en las barcazas del Paraná y aprendió a navegar por el olor del agua. Las aseguradoras tienen una lista de barcos que le pegaron a su flota y se hundieron; no tienen ninguna de barcos suyos que se hayan quedado en el fondo.'],
    ['etchegaray', 'Etchegaray', 'Mariscal Bruno Etchegaray', 'La Guardia Verde', 'inf', 'muro', 'El puente de Iguazú', 'firme', 'asalto', 'Comandante de la Guardia Verde. Peleó en Iguazú cuando las Milicias todavía usaban fusiles de caza. Es el único oficial que tutea al Emperador en público, y el único al que el Emperador no se atreve a retirar.'],
    ['ferrero', 'Ferrero', 'General Joaquín Ferrero', 'El Tren de Medianoche', 'log', 'refuerzo', 'El tren de medianoche', 'corre', 'asalto', 'Nunca ganó una batalla famosa: ganó las que nadie contó, porque la munición había llegado antes que el enemigo. Sabe de memoria cada balsa y cada vía entre el Plata y el Amazonas.']),
  ...L('NAS',
    ['huaman', 'Huamán', 'Mariscal Huamán Quispe', 'El Puma de Vilcabamba', 'def', 'comando', 'Bajan del monte', 'firme', 'tirador', 'Peleó contra las mineras veinte años desde la selva de nubes y nunca lo agarraron, porque nunca bajó. Ahora baja con el Ejército del Sol detrás, y los pasos que lo protegieron veinte años protegen al Reino.'],
    ['condori', 'Condori', 'General Amaru Condori', 'La Serpiente Amaru', 'atq', 'carga', 'La serpiente', 'corre', 'asalto', 'Amaru es la serpiente de los cuentos viejos, y pega como ella. Recuperó La Paz con los mineros de Potosí y su dinamita, y el Sapa Inti le dio la cresta de cóndor que nadie había usado en quinientos años.'],
    ['huallpa', 'Huallpa', 'Generala Sisa Huallpa', 'La Escalera de Piedra', 'def', 'muro', 'La escalera de piedra', 'firme', 'apoyo', 'Reconstruyó las terrazas del Valle Sagrado piedra por piedra, y después las volvió a construir como fortalezas. Cada valle bajo su mando es una escalera que el enemigo tiene que subir bajo fuego.'],
    ['ccori', 'Ccori', 'Almiranta Killa Ccori', 'Hermana de la Luna', 'mar', 'humo', 'Noche de luna', 'punteria', 'tirador', 'Killa quiere decir luna, y navega por ella: su flota sale del Callao solo las noches que elige el Templo, y en esas noches ningún enemigo la encontró nunca.'],
    ['rimac', 'Rímac', 'Mariscal Túpac Yupanqui Rímac', 'Señor de los Relevos', 'log', 'refuerzo', 'El relevo de los chasquis', 'corre', 'apoyo', 'Organizó el ejército del Reino como los viejos caminos: en postas. En su frente nadie pelea más de dos días seguidos, y nadie espera más de uno para comer caliente.'],
    ['soto', 'Soto', 'General Mayta Cápac Soto', 'El Trueno de Potosí', 'art', 'barrera', 'El trueno de Potosí', 'punteria', 'antitanque', 'Dinamitero de mina antes que soldado. Avanza detrás de sus propias explosiones, tan cerca que a la tropa le caen las piedritas, y dice que ahí es donde menos se muere la gente.']),
  ...L('FCU',
    ['osei', 'Osei', 'Mariscal Harlan «Blue Chip» Osei', 'Resultados Garantizados', 'atq', 'carga', 'Bono por resultados', 'corre', 'asalto', 'El general privado más caro del planeta: su contrato tiene un bono por región tomada y una multa por día de atraso, y nunca pagó una multa. Los accionistas lo adoran; sus soldados más, porque siempre paga a tiempo.'],
    ['navarro', 'Navarro', 'Generala Brooke Navarro', 'OPA Hostil', 'tan', 'blindados', 'OPA hostil', 'punteria', 'antitanque', 'Tenía una empresa de blindados que se especializaba en adquisiciones: de refinerías, de puertos, una vez del gobierno entero de un estado. Tomó Chicago en un fin de semana y el lunes les mandó a los accionistas una presentación.'],
    ['burke', 'Burke', 'General Wes Tanaka-Burke', 'Cláusula de Fuerza Mayor', 'def', 'freno', 'Fuerza mayor', 'firme', 'tirador', 'Treinta años de liquidador de siniestros. Cuando llegó la guerra hizo lo que siempre había hecho: calculó el costo de cada metro y se lo hizo pagar completo al enemigo.'],
    ['quintero', 'Quintero', 'Almirante Marisol Quintero-Price', 'Póliza Total', 'mar', 'refuerzo', 'Póliza total', 'cura', 'apoyo', 'Empezó de práctica en las esclusas del Canal y terminó dueña de la aseguradora de cada barco que lo cruza. Cuando la Alta Mar amenazó el Canal no llamó a la marina: le compró una mejor y tomó el mando ella misma.'],
    ['harrington', 'Harrington', 'Mariscal Douglas Harrington', 'Corte de Servicio', 'log', 'apagon', 'Corte de servicio', 'firme', 'apoyo', 'Dirigió la red eléctrica de media costa antes de dirigir un ejército. Sostiene que una guerra es un problema de suministro: que al otro le falte todo antes de que te falte algo a vos.'],
    ['kowalski', 'Kowalski', 'General Grace Kowalski', 'Entrega Inmediata', 'aer', 'avion', 'Entrega inmediata', 'corre', 'asalto', 'De la familia que armó las divisiones de seguridad de Chicago. Mide la guerra en minutos desde que pide un ataque hasta que cae la primera bomba, y despide al que se pasa de cuatro.']),
  ...L('APF',
    ['dube', 'Dube', 'Mariscala Nomvula Dube', 'La Leona del Congreso', 'inf', 'carga', 'Contestan los tambores', 'firme', 'asalto', 'Encabezó la marcha de Durban a Kinsasa sin otra cosa que milicias y una promesa, y llegó con un ejército. Cada consejo le mandó un hijo o una hija; ella sabe el nombre de todos.'],
    ['tesfaye', 'Tesfaye', 'General Tesfaye Alemu', 'La Marcha sin Luces', 'atq', 'comando', 'La marcha sin luces', 'corre', 'tirador', 'Aprendió la guerra en las montañas del Tigray y la estrategia en los libros viejos de los monasterios. Recuperó Adís en una sola marcha desde la montaña, de noche, sin luces, y llegó cantando.'],
    ['wanjiru', 'Wanjiru', 'Generala Amani Wanjiru', 'La Lluvia Larga', 'def', 'freno', 'La lluvia larga', 'cura', 'apoyo', 'No gana batallas, gana estaciones. Cuando las legiones cruzaron el Sahel las dejó avanzar un año entero, no quemó nada y no peleó en ningún lado. Cuando llegaron las lluvias, no quedaban legiones para volver a casa.'],
    ['ba', 'Ba', 'Almirante Ousmane Ba', 'La Piragua del Padre', 'mar', 'barrera', 'Los cañones del Golfo', 'punteria', 'apoyo', 'Armó la Armada del Golfo con piraguas con motor y una fragata prestada. Hoy tiene portaaviones. Todavía sale cada año en la piragua de su padre el día de los muertos, y toda la flota lo espera en la boca del río.'],
    ['bello', 'Bello', 'Mariscal Oluwaseun Bello', 'La Columna del Congreso', 'log', 'refuerzo', 'La columna del Congreso', 'cura', 'antitanque', 'Movió doce mil personas de Lagos a Jartum sin perder un camión. En el Congreso dicen que si Bello no figura en el plan, el plan es un deseo.'],
    ['zulu', 'Zulu', 'General Thandiwe Zulu', 'Los Cuernos del Búfalo', 'def', 'muro', 'Los cuernos del búfalo', 'firme', 'asalto', 'Enseña una formación de trescientos años a gente con fusiles nuevos: el pecho aguanta, los cuernos rodean. Le toca siempre el pecho, y lo pide.']),
  ...L('HSN',
    ['kealoha', 'Kealoha', 'Mariscal Ikaika Kealoha', 'Hijo de la Marea', 'atq', 'refuerzo', 'La ola de la mañana', 'corre', 'asalto', 'Nunca mandó un barco, solo a los que saltan de ellos. Tomó Guam desde la playa con una ola que llegó con la marea exactamente cuando dijo, al minuto. Las mareas las aprendió de su abuela, que las aprendió de la suya.'],
    ['nguyen', 'Nguyen-Strand', 'General Bao Nguyen-Strand', 'Corsario de Malaca', 'inf', 'comando', 'Por el costado', 'corre', 'asalto', 'Abordó cuarenta petroleros antes de que el Mercado le diera un nombramiento en vez de una soga. Pelea en tierra igual que en el mar: por el costado que nadie mira.'],
    ['terangi', 'Te Rangi', 'Generala Mere Te Rangi', 'La Ciudad que no Cae', 'def', 'muro', 'El haka en el muelle', 'firme', 'apoyo', 'Manda las guarniciones de las ciudades flotantes. En treinta años no cayó ninguna mientras ella la sostuvo. Cuando viene el enemigo baila el haka en el muelle, y sus soldados le contestan desde cada cubierta.'],
    ['arriaga', 'Arriaga', 'Almirante Soledad Arriaga', 'La Aseguradora', 'mar', 'barrera', 'Cobrar la prima', 'punteria', 'tirador', 'Sabe el precio de cada barco que flota, y hunde solo los caros. Perdió el ojo en Malaca en 2088 y se lo cobró a la Unión, con intereses, durante doce años.'],
    ['arakawa', 'Arakawa', 'Mariscal Kenji Arakawa', 'Niebla de Puerto', 'log', 'humo', 'Niebla de puerto', 'cura', 'apoyo', 'Carga y descarga ejércitos enteros antes de que aclare. Dice que un desembarco se gana en el muelle de salida, y que el enemigo solo tiene que enterarse de la segunda mitad.'],
    ['walker', 'Walker', 'General Hemi Walker', 'La Bandada', 'aer', 'avion', 'La bandada', 'punteria', 'antitanque', 'Comando de playa. Se acostumbró a pelear con los drones tan cerca que les conoce el zumbido, y a cada escuadrilla la llama con un silbido distinto.']),
  ...L('NRE',
    ['ardeatino', 'Ardeatino', 'Mariscal Lucio Valerio Ardeatino', 'Primus Pilus', 'inf', 'muro', 'Testudo', 'firme', 'asalto', 'Empezó como legionario raso en la Legio X y subió cada grado, uno por uno, en treinta años de guerra. Todavía lleva la vara de centurión y todavía duerme en el campamento con su gente. Ninguna legión suya se quebró nunca.'],
    ['valli', 'Valli', 'Legado Ettore Valli', 'El Rayo de Júpiter', 'tan', 'blindados', 'El rayo de Júpiter', 'corre', 'antitanque', 'Manda las legiones blindadas, los tanques con el rayo pintado en el casco. Cruzó los Alpes en cuatro días, como Aníbal nunca pudo, y le escribió al Imperator desde Lyon.'],
    ['kallistos', 'Kallistos', 'Legada Teodora Kallistos', 'La Basilissa del Limes', 'def', 'refuerzo', 'Las guarniciones del Limes', 'firme', 'apoyo', 'Sostiene la línea del Danubio al Bósforo con las guarniciones que el Imperator no podía darle, y nunca perdió una fortaleza. Los soldados del este le dicen la Basilissa.'],
    ['corvino', 'Corvino', 'Navarca Giulia Corvino', 'El Cuervo', 'mar', 'comando', 'El corvus', 'corre', 'tirador', 'Resucitó el puente de abordaje de las galeras en destructores modernos, y se rió de cada almirante que le dijo pieza de museo hasta que abordó la nave insignia de la Federación frente a Sicilia.'],
    ['arbogast', 'Arbogast', 'Legado Flavius Arbogast', 'El Aclamado', 'atq', 'carga', 'La legión decide', 'punteria', 'asalto', 'Legado de la Legio I Italica. Lo mandaron a pelear al desierto para sacárselo de encima; volvió con la legión entera detrás y la convicción de que el Senado es un lujo que Roma no puede pagar.'],
    ['vasilescu', 'Vasilescu', 'Legada Irina Vasilescu', 'La Hija de los Búnkeres', 'art', 'barrera', 'Los cañones del Danubio', 'firme', 'tirador', 'Legada de la Legio V Macedonica, acuartelada en el Danubio. Hija de la junta de los búnkeres de Dacia; la primera provincial que las legiones podrían aclamar.']),
  ...L('ZAL',
    ['pryce', 'Pryce', 'Mariscala Eleanor Pryce-Mortimer', 'La Duquesa de Hierro', 'def', 'barrera', 'Las baterías de Dover', 'firme', 'tirador', 'Fortificó los acantilados blancos de Dover a Beachy Head cuando nadie creía que Albión fuera a durar un año. Una vez le preguntaron por qué Albión peleaba, y contestó: por la que sigue en pie.'],
    ['sutherland', 'Sutherland', 'General Morag Sutherland', 'La Carga de las Highlands', 'atq', 'carga', 'Las gaitas', 'corre', 'asalto', 'Bajó con los regimientos de las Highlands desde las montañas el año de la Rotura y nunca volvió a subir. Todos los bandos de Albión dijeron que era suya. Ella solo dice que es de su clan, y de las gaitas.'],
    ['okoro', 'Okoro', 'General Abel Okoro-Finch', 'Capitán del Martillo', 'inf', 'apagon', 'A martillazos', 'firme', 'antitanque', 'Capataz de hilandería de Manchester que organizó las Brigadas del Martillo: sin circuitos, sin drones, nada que se pueda hackear. La única máquina en la que confía es la que puede arreglar con un martillo.'],
    ['penderyn', 'Penderyn', 'Almirante Rhys Penderyn', 'El Coro del Clyde', 'mar', 'cura', 'El coro del Clyde', 'cura', 'apoyo', 'Capitán de pesquero que reabrió los astilleros del Clyde con sus ahorros y un coro de soldadores jubilados. Canta en galés cuando entra en combate, y toda la flota canta con él.'],
    ['kelly', 'Kelly', 'General Siobhan Kelly', 'Instrucción Rigurosa', 'inf', 'muro', 'Ni un paso', 'punteria', 'asalto', 'Convierte obreros en soldados en seis semanas, a los gritos y con las botas mojadas. Los que se quejaban de la instrucción dejan de quejarse la primera vez que les tiran.'],
    ['pritchard', 'Pritchard', 'General Owen Pritchard', 'Niebla del Canal', 'log', 'humo', 'Niebla del Canal', 'cura', 'apoyo', 'Lleva el Estado Mayor en una caja de zapatos: fichas, horarios de tren y tablas de marea. Le ganó dos veces a la Red del Plan con una regla de cálculo.']),
  ...L('ASC',
    ['vogt', 'Vogt', 'Mariscala Ilse Vogt-Kamińska', 'Diez Mil Simulaciones', 'atq', 'ojos', 'Diez mil simulaciones', 'punteria', 'tirador', 'Antes de cada campaña corre la guerra diez mil veces en el Núcleo del Plan. De la última perdió las primeras nueve mil. La de verdad la ganó en once días, y quedó desilusionada: la simulación decía nueve.'],
    ['mirkovic', 'Mirković', 'General Dragan Mirković', 'Mando del Enjambre', 'aer', 'avion', 'Operario Siete', 'corre', 'apoyo', 'Manda seis mil drones desde un rack de servidores y una taza de café negro. Los hizo volar con la forma de la estrella roja sobre Viena una noche entera, y la ciudad abrió las puertas a la mañana.'],
    ['kroes', 'Kroes', 'Generala Sanne Kroes', 'La Línea del Dique', 'def', 'freno', 'La línea del dique', 'firme', 'antitanque', 'Construyó los diques de Róterdam dos veces, una contra el mar y otra contra una flota. Trata cada frente como una costa: no se pregunta si va a llegar el agua, solo por dónde.'],
    ['saarinen', 'Saarinen', 'Almirante Eino Saarinen', 'Hielo del Báltico', 'mar', 'apagon', 'Silencio de radio', 'cura', 'apoyo', 'Mantuvo abierto el Báltico el invierno en que el mar se congeló hasta Gotland. Sus submarinos no tienen tripulación: tienen números, y vuelven. El Plan le dio una medalla; la colgó en la estufa de su camarote.'],
    ['kraus', 'Kraus', 'Mariscala Wilhelmina Kraus', 'El Turno Noche', 'log', 'refuerzo', 'El turno noche', 'firme', 'asalto', 'Pasó de dirigir una línea de montaje a dirigir un frente y no le pareció tan distinto: la gente entra por turnos, y la línea no para nunca.'],
    ['fabre', 'Fabre', 'General Élodie Fabre', 'La División que no Existe', 'inf', 'humo', 'La división que no existe', 'corre', 'tirador', 'Su mejor división no existe: son parlantes, siluetas y tráfico de radio inventado. Tres ejércitos distintos dicen haberla derrotado.']),
  ...L('SHD',
    ['lu', 'Lu', 'Mariscala Lu Wenjing', 'La Compuerta', 'art', 'barrera', 'La compuerta', 'punteria', 'apoyo', 'En la Gran Crecida de 2089 abrió las represas del Río Amarillo a la hora exacta que ahogó al ejército rebelde y salvó a las ciudades. Planea cada ofensiva como una suelta de agua: despacio, al litro, y después de golpe.'],
    ['bayar', 'Bayar', 'General Bayar Ochirbat', 'La Caballería Flotante', 'tan', 'blindados', 'La caballería flotante', 'corre', 'antitanque', 'Rodeó a todo un ejército en Siberia en una sola noche, y al amanecer estaba desayunando detrás de su cuartel general. Todavía les canta a sus máquinas como se hacía antes.'],
    ['qiu', 'Qiu', 'Generala Qiu Yanmei', 'La Muralla de Agua', 'def', 'freno', 'La muralla de agua', 'firme', 'apoyo', 'Defendió las Tres Gargantas seis meses contra un ejército cuatro veces más grande, inundando cada valle delante de él en el orden exacto que había escrito en una sola hoja. La hoja está en un museo. Ella se guardó una copia.'],
    ['zheng', 'Zheng', 'Almirante Zheng Lianhua', 'La Flota del Tesoro', 'mar', 'avion', 'La flota del tesoro', 'punteria', 'tirador', 'Dice que desciende del almirante de las flotas del tesoro, y las reconstruyó, cinco veces más grandes. Navega con una biblioteca a bordo. El Directorio le dio el mar; él quiere los océanos.'],
    ['yunfeng', 'Yunfeng', 'Mariscal Zhao Yunfeng', 'La Presa de Hombres', 'inf', 'muro', 'La presa', 'cura', 'asalto', 'Ordena los frentes como si fueran presas: primero que no pase nada, después se abre lo que haga falta. Lleva veinte años sin ceder un turno de guardia.'],
    ['lihua', 'Lihua', 'General Sun Lihua', 'Un Puente en una Noche', 'log', 'refuerzo', 'Un puente en una noche', 'corre', 'asalto', 'Oficial de ingenieros. Puso un puente sobre el Yangtsé en una noche, a oscuras y bajo la lluvia, y a la mañana siguiente lo hizo desarmar porque estaba dos grados torcido.']),
  ...L('ZJP',
    ['amano', 'Amano', 'Mariscal Ryūnosuke Amano', 'El Último Daimyō', 'inf', 'muro', 'Once días en Yokosuka', 'firme', 'tirador', 'Heredero de una familia que mandó ejércitos seiscientos años y después vendió seguros durante cien. Cuando la Alta Mar vino por Yokosuka sostuvo los diques once días con los obreros del puerto. No habla del ojo que dejó ahí.'],
    ['otsuka', 'Ōtsuka', 'General Kenji Ōtsuka', 'El Mecha Rojo', 'tan', 'blindados', 'El mecha rojo', 'corre', 'antitanque', 'Piloto de pruebas de las primeras máquinas de doce metros de Kanto, el único que sobrevivió a los doce prototipos. Metió la suya en el mar en Osaka y salió del otro lado en Kobe, y todo el Shogunato lo vio en vivo.'],
    ['kirishima', 'Kirishima', 'Generala Aoi Kirishima', 'La Muralla de Kanto', 'def', 'barrera', 'Cada grúa es una torre', 'firme', 'apoyo', 'Convirtió los muelles, las grúas y los diques secos de la bahía de Tokio en una fortaleza. Dijo que cada grúa era una torre, y que cada torre se iba a tener que tomar a mano. No se tomó ninguna.'],
    ['minase', 'Minase', 'Almirante Hotaru Minase', 'La Luciérnaga de Kure', 'mar', 'apagon', 'El Festival', 'punteria', 'tirador', 'Su flota navega solo de noche, sin una sola luz, guiada por faroles de papel que flotan en el agua. La Alta Mar le perdió tres cruceros en una noche que todavía llaman el Festival. Prende un farol por cada barco que hunde.'],
    ['kuze', 'Kuze', 'Mariscal Shōta Kuze', 'El Dragón de Kobe', 'atq', 'carga', 'El dragón de Kobe', 'corre', 'asalto', 'Tomó el puerto con trescientos hombres y ningún plan escrito. Su clan le tatuó la batalla en la espalda, cuadra por cuadra.'],
    ['yamada', 'Yamada', 'Generala Rin Yamada', 'La Playa que Nadie Esperaba', 'mar', 'comando', 'Siempre en otra playa', 'corre', 'asalto', 'Infante de marina de Yokosuka. Desembarca con la ola de la mañana y siempre en la playa que nadie esperaba.']),
]);
{ const n = {}; for (const id in GENERALES) { const g = GENERALES[id]; g.i = n[g.f] = (n[g.f] ?? -1) + 1; } }
/** Los de una facción, en orden: primero las leyendas. */
export const generalesDe = (t) => Object.keys(GENERALES).filter((id) => GENERALES[id].f === t);

/* ---------------------------------------------------------- experiencia */

export const NIVELES = [0, 3, 8, 15, 24], TOPE = NIVELES.length;
export const nivelDe = (xp) => { let n = 1; while (n < TOPE && xp >= NIVELES[n]) n++; return n; };
/** Lo que se aprende en cada ascenso: se elige uno de dos. Los nombres son los rasgos de mando del mod. */
export const RASGOS = {
  trinchera: { n: 'Trinchera', d: '20 refuerzos más cuando defiende' },
  ruptura: { n: 'Ruptura', d: '20 refuerzos más cuando ataca' },
  tanquista: { n: 'Tanquista', d: 'Un tanque de repuesto más' },
  artillero: { n: 'Rompemurallas', d: 'Dos andanadas de artillería más' },
  naval: { n: 'Enlace naval', d: 'En la costa, cuatro andanadas más desde el mar' },
  urbano: { n: 'Combate urbano', d: '25 refuerzos más en ciudades, puertos y capitales' },
  monte: { n: 'Alta montaña', d: '30 refuerzos más en la nieve' },
  selva: { n: 'Guerra de selva', d: '30 refuerzos más en la selva' },
  arena: { n: 'Guerra de desierto', d: '25 refuerzos más en desiertos y estepas' },
  mando: { n: 'Mando visible', d: 'Su don llega mucho más lejos en el campo' },
  exo: { n: 'Exoesqueletos', d: 'Cuesta mucho más voltearlo' },
  reserva: { n: 'Estado Mayor', d: 'Una carga más de su orden' },
  ciclo: { n: 'Ciclo corto', d: 'Su orden vuelve a estar lista en la mitad del tiempo' },
  firma: { n: 'Baja firma', d: 'No lo toman prisionero, y cae menos en las batallas delegadas' },
  recupera: { n: 'Recuperador', d: 'Después de cada batalla vuelve una unidad de infantería de las perdidas' },
  maniobra: { n: 'Maniobra', d: 'Puede viajar y pelear en el mismo turno' },
  logistica: { n: 'Logística autónoma', d: 'Atacar con su ejército no gasta combustible' },
};
const AFIN = { inf: ['trinchera', 'ruptura', 'mando', 'recupera'], tan: ['tanquista', 'ruptura', 'arena', 'maniobra'], art: ['artillero', 'reserva', 'trinchera', 'urbano'], aer: ['maniobra', 'ciclo', 'mando', 'reserva'], mar: ['naval', 'firma', 'maniobra', 'ruptura'], def: ['trinchera', 'exo', 'urbano', 'monte'], atq: ['ruptura', 'maniobra', 'exo', 'mando'], log: ['logistica', 'recupera', 'reserva', 'ciclo'] };
/** Los dos rasgos que se le ofrecen a un general en su próximo ascenso: uno de lo suyo y uno de afuera. Siempre los mismos para el mismo general. */
export function ofrece(id, ras) {
  const g = GENERALES[id]; let h = 2166136261; for (const c of id + ras.length) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const mio = AFIN[g.es].filter((r) => !ras.includes(r)), otros = Object.keys(RASGOS).filter((r) => !ras.includes(r) && !mio.includes(r)); const a = mio[h % mio.length] ?? otros[h % otros.length], b = otros.filter((r) => r !== a)[(h >>> 7) % (otros.length - 1)]; return [a, b];
}

/* ------------------------------------------------- lo que pone en campo */

const NIEVE = new Set(['paso', 'cap_NAS']), ARENA = new Set(['desierto', 'estepa']), COSTAS = new Set(['estrecho', 'punta', 'puerto', 'cap_EFE', 'cap_FCU', 'cap_HSN', 'cap_ZJP', 'cap_APF', 'cap_ZAL']);
/**
 * Lo que un general le suma a su ejército en una batalla. gen = { id, n: nivel, ras: [rasgos] }.
 * { ref: refuerzos, art y mar: andanadas, tan y avi: vehículos de repuesto, ala: tiene un avión aunque no haya aviación }
 */
export function efecto(gen, E, mapa, defiende) {
  const g = GENERALES[gen.id], n = gen.n, R = new Set(gen.ras ?? []), x = { ref: 0, art: 0, mar: 0, tan: 0, avi: 0, ala: 0 }, costa = COSTAS.has(mapa);
  if (g.es === 'inf') x.ref += (2 + n) * Math.min(4, E.inf ?? 0);
  if (g.es === 'tan') { x.tan += 1 + (n >= 4 ? 1 : 0); x.ref += 3 * n; }
  if (g.es === 'art') { x.art += 1 + Math.ceil(n / 2); x.ref += 2 * n; }
  if (g.es === 'aer') { x.ala = 1; x.avi += n >= 4 ? 2 : 1; x.ref += 3 * n; }
  if (g.es === 'mar') { if (costa) { x.mar += 1 + Math.ceil(n / 2); x.ref += 4 + 3 * n; } else x.ref += 2 * n; }
  if (g.es === (defiende ? 'def' : 'atq')) x.ref += 10 + 5 * n; else if (g.es === 'def' || g.es === 'atq') x.ref += 2 * n;
  if (g.es === 'log') x.ref += 6 + 3 * n;
  if (R.has(defiende ? 'trinchera' : 'ruptura')) x.ref += 20; if (R.has('tanquista')) x.tan++; if (R.has('artillero')) x.art += 2; if (R.has('naval') && costa) x.mar += 4;
  if (R.has('urbano') && (mapa === 'punta' || mapa === 'puerto' || mapa.startsWith('cap_'))) x.ref += 25; if (R.has('monte') && NIEVE.has(mapa)) x.ref += 30; if (R.has('selva') && mapa === 'selva') x.ref += 30; if (R.has('arena') && ARENA.has(mapa)) x.ref += 25;
  return x;
}
/** Cuántas veces puede dar su orden en una batalla, y cada cuánto. */
export const cargas = (gen) => 2 + (gen.n >= 3 ? 1 : 0) + (gen.n >= 5 ? 1 : 0) + (gen.ras?.includes('reserva') ? 1 : 0);
export const espera = (gen) => ORDEN[GENERALES[gen.id].o].cd * (gen.ras?.includes('ciclo') ? 0.5 : 1);
/** Lo que vale tenerlo ahí, en refuerzos equivalentes: su gente alrededor y su orden. */
export const presencia = (gen) => 8 + 2 * gen.n + (gen.ras?.some((r) => r === 'mando' || r === 'exo' || r === 'reserva' || r === 'ciclo') ? 5 : 0);
/** Lo que hay que escribir para mostrar un efecto: «+21 refuerzos, 2 andanadas». */
export function enSuma(x) {
  const p = (n, a, b) => `${n} ${n === 1 ? a : b}`, L = []; if (x.ref) L.push(`+${x.ref} refuerzos`); if (x.art) L.push(p(x.art, 'andanada', 'andanadas')); if (x.mar) L.push(p(x.mar, 'andanada desde el mar', 'andanadas desde el mar'));
  if (x.tan) L.push(p(x.tan, 'tanque de repuesto', 'tanques de repuesto')); if (x.avi) L.push(p(x.avi, 'avión de repuesto', 'aviones de repuesto')); return L.join(', ');
}
