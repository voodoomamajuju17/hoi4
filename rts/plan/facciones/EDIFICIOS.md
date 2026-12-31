# Un edificio único por facción

**Las partes 1 y 2 están hechas y medidas** (falta «estar escondido»); **los diez edificios, sin programar.** La idea de cada edificio es de quien hace el juego (`plan/DECISIONES.md`, 8). **Los números de la parte 3 son a ojo**; los de la 1 y la 2, los que quedaron, y están en `src/nucleo/tablas.js`. Cómo está hecho, en `ARQUITECTURA.md` («Ocupar y apuntar»). Lo que dice «se agrega» lo propone este texto.

Salen en Ciudad, la tercera etapa. Se tiene uno solo de cada uno, salvo donde dice. El nombre va en castellano, y si el mod trae uno mejor, ése.

# 1. Dos reglas nuevas para las diez

**Ocupar.** Una construcción con lugares recibe gente a pie con clic derecho. El que está adentro tira desde ahí, no recibe tiros y no se cura. Si la rompen, sale con media vida.
- Ya existe algo parecido: los obreros se esconden en el Centro y en el Depósito, y suman daño. Se extiende eso.
- Vale para el búnker de Albión, las torres de la muralla y la vivienda parapetada.
- Vale también para los lugares vacíos del mapa: parte 2.
- Se le gana con Artillería, que a lo ocupado le pega 50 % más.
- Se sale con un botón (S), todos o de a uno. El que está adentro de una casa llega un poco más lejos que afuera: tira desde la pared.
- *Se agregó*: lo que tiene arma propia tira tan seguido como gente tenga adentro. Con la mitad, a la mitad. Si no, con uno solo alcanzaba y llenarlo no servía. **Decidido por quien hace el juego: más gente, más armas disparando.** Los que hacen falta sirven el arma del lugar (uno en el búnker y la nave, tres en la Fortaleza) y los que sobran tiran además con lo suyo, para cualquier lado. La Fortaleza queda como está.

**Apuntar las defensas.**
- El Cañón y los búnkers cubren un arco de 120 grados, dibujado en el suelo antes de ponerlos. El nido escondido, cuando esté, igual.
- Al ponerlo se arrastra para elegir hacia dónde mira; con un clic solo, mira a la casa del otro. Después se gira con un botón (G): tarda 4 s y mientras tanto no tira.
- A cambio del arco, el Cañón gana 15 % de alcance: de 47 a 54 m.
- Nido y torre antiaérea siguen tirando para todos lados.

**Estar escondido.** Una sola regla para el Submarino, el nido de la Federación y el sicario. Los ve un Explorador, un obrero o una Nave del otro a menos de 20 m (al Submarino, los que ya dice `AGUA.md`). Aunque no haya nadie, cada ataque tiene 30 % de dejarlos a la vista 6 s. Es la regla que ya se decidió para el Submarino.

# 2. Lo que trae el mapa para ocupar

De nadie al empezar. Es del que tiene gente adentro, y vuelve a ser de nadie cuando sale o cae. Cinco clases y no más; iguales de los dos lados, y ninguna a menos de 110 m de una casa.

| | Entran | Qué da | Cuántas |
|---|---|---|---|
| **Casa** | 4 | Cada uno tira con lo suyo, desde adentro. Es la más floja: 700 de vida | 4, cerca de los pueblos |
| **Búnker** | 2 | Una ametralladora fija, con arco de 120 grados hacia el camino. 1.500 de vida | 2, en los accesos |
| **Trinchera** | 8 | Cubre 30 % a los de adentro, sin arma propia. No se rompe | 2, en campo abierto |
| **Nave caída** | 2 | Se usa su lanzacohetes: bueno contra máquinas y Naves, con arco de 120 grados. 900 de vida | 2, una de cada lado del medio |
| **Fortaleza** | 6 | Un cañón de 60 m de alcance y 160 de daño, que tira sólo con 3 o más adentro. 5.000 de vida, y arranca con 1.750 | 1, en el medio |

- **No se reparan solos**: los arregla un obrero, como cualquier edificio, y sólo mientras son suyos.
- **Rotos, quedan rotos.** El que no quiere que el otro use uno, lo tira abajo.
- **No cuentan como pueblo**, no dan plata, no dejan construir al lado y no salvan de perder.
- **Los obreros también entran**: manejan el búnker, la nave y el cañón, pero en la casa no tiran.
- **En El Estrecho**, la nave caída es un barco encallado en cada playa, y la fortaleza mira al agua.
- **La fortaleza es la que más cuidado pide**: el que la agarra primero no puede ganar por eso solo. Su cañón no les tira a las Naves, de cerca de 24 m no alcanza, y la Artillería le pega más por estar ocupada.

**Qué cambió de lo que estaba a ojo.** Sólo la fortaleza. Con 70 m tiraba más lejos que la Artillería (58 m), que es lo que tiene que ganarle. Con 60, y su propia pared, la Artillería llega. Y regalada llena a los 10 minutos, con 200 de daño y media vida, ganaba 21 de 24 en La Estepa: por eso arranca con menos vida y pega menos.

**Qué dio**, de computadora a computadora en Normal:

| | La Estepa | El Estrecho |
|---|---|---|
| Partida del medio (antes: 32:24 y 31:55) | 33:31 (40 partidas) | 33:21 (100 partidas) |
| Entre 25 y 38 minutos | 29 de 40 | 77 de 100 |
| Gana la izquierda | 20 de 40 | 58 de 100 |
| El que recibe la fortaleza llena a los 10:00 gana | 26 de 30 | 21 de 30 |
| El que recibe esos mismos 6 fusileros en su casa | 21 de 30 | 19 de 30 |
| Con facciones, la del medio (20 partidas) | 33:16 | 32:05 |

- **La fortaleza sola no decide.** El que la toma primero gana seguido en La Estepa (26 de 29), pero en las mismas partidas jugadas sin fortaleza ese mismo ya ganaba 24: la toma el que viene ganando. En El Estrecho, 12 de 24, y 10 sin ella.
- **Meterse adentro vale la pena.** Cuánta plata más hace falta para sacar a los mismos, adentro en vez de al aire: con Fusileros, tres veces en una casa o en la nave y una y media en la trinchera; con tanques, el doble en la nave y el triple en la fortaleza; el búnker, con Fusileros solos, no se toma. **Con Artillería y unos Fusileros adelante, lo mismo adentro que afuera, en los cinco**: es la contra.
- **Todos se usan**: la casa, el búnker y la nave, en casi todas las partidas; la fortaleza y la trinchera, en cuatro de cada cinco, pero poco rato.

**La computadora** (`nucleo/guarnicion.js`) tiene a la vez uno, dos o tres lugares según el nivel, y la fortaleza aparte; nunca más de la quinta parte a un tercio de la tropa. Suelta el que le quedó lejos de la pelea, y en Normal y en Difícil saca a la gente antes de que se caiga. Pone los Cañones mirando por donde le vienen y los gira si le entran por otro lado: en Fácil tarda 9 segundos en darse cuenta, en Difícil uno y medio.

# 3. Los diez

| | Edificio | Precio | Qué hace |
|---|---|---|---|
| **ASC** | **Hangar de drones** | 300 h 150 l | Cada 2:00 sale un dron asesino gratis. Mejora (200 h 100 l): cada 1:45. *Se agrega*: hasta 6 vivos. Con seis, espera |
| **APF** | **Nido escondido** | 220 h 40 l cada uno | Ametralladora y antitanque juntos. No se lo ve. Ocupa lugar de defensa; hasta 4 |
| **EFE** | **Academia Espartana** | 350 h 100 l | Saca a la **Guardia Verde**: 3 fusileros de élite, 1 antitanque de élite y un Mecha de autocañón (bueno contra gente y Naves, algo contra tanques). Andan juntos y caen de a uno. De vuelta en la Academia, cada caído se repone por el 60 % de su precio. Un pelotón; 300 c 300 h 120 l |
| **FCU** | **Mercado Negro** | 300 h 150 l | Tres mejoras caras y el **sicario** |
| **SHD** | **Gran Muralla** | 300 h la obra; 60 h cada tramo de 10 m | Muralla con portones para los suyos, y torres que sólo van pegadas a ella |
| **NAS** | **Vivienda parapetada** | 60 h cada una | La vivienda aguanta 60 % más y recibe a uno, soldado u obrero, que tira con una ametralladora. Vacía no tira |
| **HSN** | **Escuela de Marines** | 300 h 100 l | **Marines** de a tres, un antitanque y dos fusiles: rápidos, duros, y van por agua y tierra sin Astillero. 180 c 160 h 50 l los tres. No llevan la contra de tierra de Alta Mar |
| **NRE** | **Gran Horno** | 450 h 200 l | Arma la **pieza gigante**: 90 m de alcance, un tiro cada 12 s, muy lenta, no tira de cerca. 200 c 700 h 450 l. *Se agrega*: una sola, y el otro ve en el suelo dónde va a caer 3 s antes |
| **ZAL** | **Sistema de trincheras** | 250 h 40 l; hasta 3 | Un arco de 90 grados: trinchera para 8 de a pie, búnker con ametralladora que maneja uno, soldado u obrero, y obstáculos que frenan a los tanques. Con el primero se abre el **Artillero**, un mecha de chapa remachada con caldera a la espalda, dibujo propio |
| **ZJP** | **Cuba de clones** | 400 h 200 l | Por cada soldado a pie que sale del Cuartel, sale otro gratis. Ocupa su lugar de población. Mejora (200 c 200 h): la infantería sale 25 % más rápido |

**El Mercado Negro**, *se agrega* qué vende. Cada cosa se compra una vez:
- *Munición de contrabando* (400 h 150 l): los Fusileros les pegan el doble a los blindados, que igual es poco.
- *Motores robados* (400 h 200 l): lo que rueda anda 10 % más rápido.
- *Seguro de guerra* (500 h): de cada máquina rota vuelve un quinto del precio.
- *El sicario* (120 c 100 h 80 l; hasta 3): escondido, 60 m de alcance, voltea a uno de a pie por tiro, cada 5 s. A las máquinas, casi nada.

**La muralla, «detiene cualquier ataque durante un tiempo».** Se lee así: al primer tiro, el tramo aguanta 20 s sin que le entre nada; después se rompe como cualquier pared. Vuelve a poder hacerlo con 3:00 sin que le tiren. Hasta 20 tramos. No puede cerrarle el paso del todo al otro ni ponerse cerca de su casa.

# 4. Lo que hay que cuidar

- **La Cuba da infantería a mitad de precio.** Es lo más fuerte de la lista. Por eso cuesta, los clones ocupan lugar, y no cuenta para la tropa prestada.
- **El dron gratis vale más que dos pueblos** si costara unos 90. Por eso el tope de seis, y lo bajan Fusileros y antiaéreos.
- **El Tejón y el sistema de trincheras se pisan.** Recomiendo que el Tejón sea el que cava el sistema, más rápido que los obreros, y conserve su trinchera chica desde Villa.
- **La Vigía y el Hangar** suman dos defensas a la que ya tiene las mejores torres. Si se pasa, se baja el Hangar.
- **La muralla y las trincheras pueden estirar las partidas.** Se mira que la del medio siga entre 25 y 38 minutos.
- **La computadora tiene que saber romper**: muralla, casas ocupadas y nidos escondidos, con Artillería y con un Explorador adelante.
- **Barricadas, monte, trincheras y casas** cubren a la gente a pie. No se suman: vale la mejor.

# 5. En qué orden

1. **Ocupar y apuntar**, para las diez, con los cinco lugares del mapa. **Hecho.** De eso cuelgan Albión, Reino Celeste, Federación y Directorio: un edificio que se ocupe o que apunte es poner `entran` o `arco` en su renglón de `tablas.js`.
2. **Los que sacan tropa**: Comuna, Shogunato, Roma, Imperio, Alta Mar.
3. **Los que construyen**: Reino Celeste, Federación, Albión, Directorio.
4. **El Mercado Negro**, con estar escondido.
5. Los 45 cruces de nuevo. Salen con las diez, no después.

Meta de cada uno: se hace en más de la mitad de las partidas que llegan a Ciudad, y suma hasta 5 puntos contra la misma sin su edificio.

# 6. Ya decidido

1. **La muralla** aguanta 20 segundos sin que le entre nada, y después se rompe como cualquier pared.
2. **El nido escondido y el sicario** tienen 30 % de quedar a la vista cada vez que tiran.
3. **El mapa trae lugares vacíos** que ocupa cualquiera, de varias clases y sin excesos.
