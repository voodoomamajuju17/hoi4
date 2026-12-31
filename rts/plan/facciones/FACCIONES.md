# Las diez facciones: el marco

**A ninguna le falta nada, y cada una hace algo mejor.** Es el pedido de quien hace el juego, y manda sobre todo lo demás. La hoja de cada una, regla por regla, está en `hojas/XXX.md`, y si dice otra cosa que este marco, manda el marco. El agua, en `plan/AGUA.md`, que escribe otro equipo; los ganchos del núcleo, en `CONTRATO.md`; todo lo medido, en `EQUILIBRIO.md`. Lo de antes (`DISENO.md`, `LORE.md`, `NOMBRES.json`, `papel/`) no lo usa nada: es de cuando a cada una le faltaba algo.

**De dónde sale cada número.** *Medido*: computadora contra computadora en Normal, la misma semilla de los dos lados; dice cuántas partidas y, entre paréntesis, de dónde a dónde puede estar la verdad. *Papel*: una cuenta. *A ojo*: hasta que se pruebe. Lo que no dice nada es de `tablas.js`. En los precios, `c` es comida, `h` chatarra y `l` litio.

---

# 1. Las cuatro capas

| | Qué es | Desde cuándo | Cuánto pesa |
|---|---|---|---|
| **Base** | La misma para las diez | Siempre | |
| **Ventaja** | Números mejores, siempre puestos. Se dice en una frase | El arranque | Lo que da la tabla de la parte 2 |
| **Poder** | Un verbo propio, en la W. Se suma a lo que ya hay | **El Campamento**, a las 2:30 a más tardar | Quieto, cero. Bien usado, de 3 a 10 puntos (a ojo) |
| **Unidad única** | Una más, además de la bestia. Hace **algo que ninguna otra del juego hace** | Villa | Hasta 4 puntos (a ojo) |

**La base.** Un Centro, 6 obreros, 330 c y 330 h. Infantería (Fusilero y Antitanque), mecanizado (Explorador), Tanque, Artillería, Nave, la Bestia de cada una y la marina entera donde haya agua. Los mismos edificios, etapas, mejoras, trueque, campana y socorro. Todas toman pueblos, y todas se curan al lado de un Centro o de un pueblo propio.

**Las reglas del modo**, iguales para todas (`nucleo/propio/reglas.js`): hasta las 2:30 nadie le saca vida a nadie; a menos de 110 m de donde arrancó el otro no se construye ni cae nadie del cielo; el pueblo recién tomado arranca con el 40 % de la vida; con tiros en los últimos 7 s no se demuele ni se despide; y el mal momento de cada poder se les avisa a los dos, con reloj.

---

# 2. Las ventajas

Son los números de `src/nucleo/propio/ventajas.js`. **Nadie paga nada, salvo Alta Mar**, que es la única a la que se le pidió una contra. La vara es **ganarles a las otras nueve por igual**: contra las reglas comunes ganan de más, de 53 a 80 % y 68 de promedio (medido, 40 partidas cada una), y está bien, porque nadie juega con ésas.

| | Lo que hace mejor | Contra las otras nueve |
|---|---|---|
| **EFE** · Imperio | **Tanques.** Aguantan 20 % más, y suben de grado al romper 1 y 3 veces lo que cuestan (las demás, 2 y 5) | **52 %** (42 a 62) |
| **ASC** · Comuna | **Obreros de regalo y defensas.** Cada 3:00 le sale un obrero robot gratis. Nido y Cañón aguantan y pegan 25 % más | **48 %** (38 a 59) |
| **FCU** · Unión | **Plata y tecnología.** Un pueblo le da un tercio más, 24 por minuto y no 18; el trueque, 75 y no 50. Etapas y mejoras salen 5 % menos | **59 %** (49 a 68) |
| **ZJP** · Shogunato | **Vehículos.** Explorador, Tanque, Artillería y Bestia andan 15 % más rápido y aguantan 12 % más | **47 %** (37 a 57) |
| **NRE** · Roma | **Artillería y veteranos.** La Artillería pega 35 % más. Toda su tropa sube de grado al romper 1 y 3 veces lo que cuesta | **48 %** (38 a 58) |
| **ZAL** · Albión | **Gente dura y obreros rápidos.** La gente a pie aguanta 20 % más. Los obreros caminan 17 % más rápido | **52 %** (41 a 62) |
| **NAS** · Reino Celeste | **El aire.** Pista y Nave desde Villa, y no desde Ciudad, y **a mitad de precio**. La Nave aguanta 25 % más | **49 %** (39 a 59) |
| **SHD** · Directorio | **Tropa barata y rápida.** Toda sale 5 % menos y anda 10 % más rápido | **51 %** (40 a 61) |
| **APF** · Federación | **Obreros y obra.** Todo edificio se levanta en tres cuartos del tiempo. El obrero sale en 20 s, y no en 25 | **46 %** (36 a 56) |
| **HSN** · Alta Mar | **Barcos y plata.** Sus barcos aguantan 20 % más y pegan 15 % más. Le entran solos 36 por minuto, mitad comida y mitad chatarra. *Paga:* su tropa de tierra aguanta 7 % menos | **49 %** (39 a 59), en seco |

*Medido*: 45 cruces, 90 partidas cada una, con semillas nuevas; a Albión y a Alta Mar se las retocó mirando éstas. Los barcos, con barcos de mentira: por la misma plata, a la flota de Alta Mar le quedan 34 puntos más de vida que a la otra. Con ese error no hay una mejor que otra. La Unión es la que más cerca del borde quedó: con todo lo que se jugó con sus números da 55 % de 226 (48 a 61). Los dos cruces más torcidos, repetidos a 40, dieron 60 y 55 %. La mitad de las partidas dura menos de 32:06.

**Un tornillo por facción**, el único número que se toca para emparejarla: EFE, la vida del Tanque · ASC, cada cuánto sale el robot · FCU, el precio de etapas y mejoras · ZJP, la vida de lo que rueda · NRE, lo que pega la Artillería · ZAL, la vida de la gente a pie · NAS, el precio de la Nave · SHD, el precio de su tropa · APF, lo que tarda el obrero · HSN, la plata que entra sola (y con agua, la vida de los barcos). Se mueve uno solo por pasada, y si en la punta no entra, está mal la ventaja.

**La ficha de cada unidad muestra los números de su facción**, no los de la tabla: si no, la ventaja no se ve.

---

# 3. Las unidades únicas

De Villa, salvo donde dice. Precios y números, a ojo. **Son de apoyo o de maña, no una tropa mejor**: solas, de frente y por la misma plata, Carpincho, Tejón, Kiboko, Testudo y Contenedor pierden con Fusileros, Antitanques y Exploradores por 38 a 70, y con Tanques por 95 o más (medido, 6 peleas cada una). Dos sí ganan algo, y cada una tiene con qué se la para: la **Vigía** plantada les gana por 53 a Fusileros y a Exploradores, y pierde con Antitanques (70), Tanques (94) y Artillería (100); el **Ashigaru**, a Exploradores (93) y Artillería (83), y pierde con Tanques y Antitanques (papel).

| | Unidad | Precio | Lo único que hace | Hasta dónde |
|---|---|---|---|---|
| **EFE** | **Carpincho** | 60 c 140 h | Arregla máquinas en pleno campo | Quieto, y de a una |
| **ASC** | **Vigía** | 60 c 220 h 60 l | Una torre que camina: plantada, tira como un Nido | En casa o en un pueblo ocupa un lugar de defensa (4 y 2); en campo abierto, dos |
| **FCU** | **Hard Asset** | 160 h | Un Depósito con ruedas: donde para, se descarga. Es el auto de los contratos | Uno. No tira |
| **ZJP** | **Ashigaru** | 80 c 160 h 80 l | Embiste: pega según la velocidad con que choca | Contra gente a pie desparramada, casi nada |
| **NRE** | **Testudo** | 60 c 180 h | Los tiros de frente a los que van atrás le pegan a él | De costado y de arriba no cubre |
| **ZAL** | **Tejón** | 60 c 160 h | Cava una trinchera que queda: adentro, a la gente le entra menos | Tres trincheras. Las usa cualquiera |
| **NAS** | **Hijos del Cóndor** · Ciudad | 150 c 60 h 90 l los cuatro | Caen del cielo donde se marque | Fuera de los 110 m de la casa del otro. Esa Pista queda 45 s sin sacar nada |
| **SHD** | **Jiaolong** | 80 c 180 h | Tira agua: al que moja, y a lo que tenga a menos de 9 m, lo frena a la mitad | Casi no lastima: sirve para que no se vayan, no para la pelea de frente |
| **APF** | **Kiboko** | 60 c 180 h | Lleva hasta seis a pie, tropa u obreros, y los baja donde sea | Los de adentro no tiran; si lo rompen, bajan con media vida |
| **HSN** | **Contenedor** | 80 c 200 h | De lo suyo que se rompa a menos de 30 m, vuelve un cuarto del precio | De una sola: dos juntos no suman |

- **En el mar, Alta Mar tiene otra más**: el Leviatán, desde Ciudad, en lugar de su Bestia (`AGUA.md`).
- **Nombres**: todos son del mod. Kiboko e Hijos del Cóndor son los mismos del shooter. La Bestia de la Federación pasa de «Gran Zimbabue», que es un símbolo de hoy, a **Tembo**.
- **Peso**: una máquina de hoy pesa unos 290 KB, 110 de malla y 180 de texturas (medido, la mitad de cincuenta). Van dos únicas por partida y quedan unos 490 KB libres, que también pide el agua. Por eso **cada única usa las texturas del Tanque o del Explorador de su facción** y suma sólo la malla. El Carguero, igual.
- **De dónde sale el dibujo**: el Kiboko es la bestia del shooter (185 KB de malla; hay que achicarlo), y el auto de la Unión ya está hecho. A los Hijos del Cóndor los baja la Nave de hoy, y son su Fusilero con una capa. **El mod ya tiene modelado casi todo el resto**, en `assets/modelos` (medido: de 0,8 a 4,7 MB, hay que achicarlos y pasarlos al formato del shooter, que es el que lee `tools/modelos/convertir.mjs`): Carpincho (`EFE_mecanizada`), Testudo (`NRE_mecanizada`), Tejón, con su pala (`ZAL_mecanizada`), Contenedor (`HSN_mecanizada`), Ashigaru, de dos piernas (`ZJP_mecha`), y para la Vigía el de patas de la Comuna (`ASC_mecanizada`). Se dibujan de cero dos: el **Jiaolong** y el **Carguero**.

---

# 4. Los poderes

**Las diez salen con el suyo.** La ventaja sola no alcanza para que se sientan distintas: a los diez minutos, ninguna hizo nada que se vea distinto (medido: lo más grande son 3 obreros de más, o el Tanque medio minuto antes). Por eso todos abren en el Campamento, con un tope chico que crece con las etapas.

| | Qué hace | Qué cuesta | El mal momento | Número |
|---|---|---|---|---|
| **EFE** · El Bosque que Marcha | Un punto, y hasta 4 obreros plantan un monte que avanza hasta ahí. A su gente a pie, quieta entre los árboles, de más de 12 m **le entra la mitad**; el ajeno camina ahí a la mitad | 20 c y 25 s de obrero cada plantín | Tardan 45 s en crecer y una máquina los pisa. La Artillería entra entera | Plantados, por la misma plata: 10 a favor, y sin monte, 37 en contra. Contra la mitad más de plata, pierden por 40 |
| **ASC** · Sobrecarga | 20 s en que la tropa pega **30 % más** | Después, 25 s con media tropa dormida, la de adelante primero. Otra, 90 s después de que vuelve la luz | Ese apagón: el otro recula 20 s y vuelve | Pelea pareja, a pie y con Tanques: 30 a favor, y si el otro recula, 24 en contra |
| **FCU** · Contratos | Un punto cerca del Hard Asset o de un Centro, y a los 6 s caen: 2 a pie en el Campamento, 5 desde Villa, o una máquina, si ya tiene Fábrica. Con el auto al lado de un pueblo vacío, también lo compra | 60 % del precio al firmar, y 13 % por minuto mientras estén. **Una tanda por vez, y dos desde Ciudad**; entre una y otra, 15 s | Sin plata, a los 10 s se van los contratados. Los propios se quedan | Firmando sólo para defenderse, 50 % de 24 (31 a 69) contra la misma sin contratos; a cada rato, 42 % de 24 (24 a 61); a cada rato y sin ese tope, 17 % de 24 |
| **ZJP** · Las tres Casas | Llegan ya y se cobran después. **Sakaguchi**, 4 obreros, y se le paga con lo juntado. **Akabane**, soldados, con un pueblo. **Kanemura**, máquinas, rompiendo | **Sakaguchi**: 320 juntados, y 40 más cada vez, hasta 560; en 2:00. **Akabane**: 1 Fusilero mientras queden pueblos vacíos, y se paga con uno en 1:30; después, 2 Fusileros y 1 Antitanque, en 3:00. **Kanemura**, desde 4:00: 1 Explorador, 2 en Villa, 1 Tanque en Ciudad, y Tanque y Artillería en Meganación; se paga rompiendo 1,3 veces lo que valen, en 2:30 | Si vence sin pagar, los que se deben se vuelven caminando 25 s sin tirar, y se van. Se pague o no, esa Casa cierra 2:30. Y el que rompe algo prestado se lleva un cuarto de lo que vale | 47 % de 64 (35 a 59), contra la misma sin préstamos |
| **NRE** · El águila | Un grupo a pie, de 6 a 12, pasa a ser una legión con número y águila. **Todos tienen el grado que ya alcanzó la mitad**, y el que entra a reponer lo recibe a los 60 s. Una en el Campamento, hasta tres | 100 c, y 8 s plantados sin tirar | Mientras se forma. Si cae entera se pierde el águila, con su grado | A ojo |
| **ZAL** · Treparse | Obreros elegidos se le suben a una máquina ajena. Con tres no anda ni tira, y la rompen a martillazos. **La Bestia pide seis**; las Naves, no | Esos obreros, que mientras tanto no juntan | Van a mano limpia: la gente a pie los baja | A ojo |
| **NAS** · La luz | Un punto, y ahí apuntan los espejos: el campo propio rinde **×1,3**, la tropa propia se cura, un pueblo vacío se toma en 20 s, y el enemigo queda ciego y no tira | La luz tarda 40 s en juntarse, y se gasta. Cada Templo de más, 90 h | Si llega a cero, 20 s sin luz: el Sol Hambriento | 58 % de 24 (39 a 76), contra la misma sin luz |
| **SHD** · Los canales | Se arrastra, y los obreros cavan un canal desde el Centro. Su tropa corre por él la mitad más rápido. Abrir la compuerta deja 45 s de barro, y ahí el ajeno anda al 40 % | 20 h y 6 s de obrero cada 12 m. Abrir rompe tres tramos | Recién abierta, ahí no hay canal. Y dos a pie, parados encima, lo tapan | A ojo |
| **APF** · La radio | Un punto: los elegidos salen cada uno a su hora, corren 30 % más y llegan juntos. Desde Villa funda **aldeas**: un Depósito y una Vivienda en uno, lejos de casa, hasta tres | Mientras corren no tiran, y 60 s hasta la próxima. La aldea, 60 c y 150 h | Recién llamó: su casa quedó sola | A ojo |
| **HSN** · El flete | Cargueros a un pueblo propio: van y vienen solos, y cada punta paga según lo lejos | 90 h y un lugar cada uno | Van sin arma. El que rompe uno se queda con esa carga | A ojo |

**Hasta dónde, por etapa** (a ojo): abren chicos en el Campamento y crecen solos.

| | Campamento | Villa | Desde Ciudad |
|---|---|---|---|
| **EFE**, montes | 8 | 16 | 30 |
| **ASC** | Crece con la tropa que haya: pega más y se duerme más | | |
| **FCU**, por tanda | 2 a pie | 5 a pie o una máquina | Dos tandas a la vez |
| **ZJP**, Kanemura | 1 Explorador | 2 | 1 Tanque; en Meganación, también 1 Artillería |
| **NRE**, legiones | 1 | 2 | 3 |
| **ZAL**, trepados a la vez | 4 | 8 | 12 |
| **NAS**, Templos | 2 | 3 | 4 |
| **SHD**, tramos de 12 m | 12 | 24 | 40 |
| **APF**, los que contestan | 8 | 16, y hasta tres aldeas | Todos |
| **HSN**, Cargueros | 2 | 3 | 5 |

**Lo medido es con un gesto simple.** Ninguno decide la partida. El Shogunato y la Unión dan lo mismo que sin usarlo, y para la meta (parte 8) les falta: se busca enseñándole a la computadora, en el paso 2a, y no subiendo el número.

**Lo que un poder cumple:**
1. **Se suma.** No reemplaza edificios, tropa ni cosecha, y el que no lo toca juega una partida entera.
2. **Lo que llega ya, si dura, sale más caro que lo que se hace.** Vale para los préstamos, los contratos (empatan a los 3:05; papel) y los que caen del cielo.
3. **Tiene un mal momento**, corto, y ahí el otro entra.
4. **El rival lo ve venir**: los árboles creciendo, la tropa al rojo, la sombra del avión 6 s antes, los faroles, el águila arriba del grupo, los obreros corriendo, el redondel de luz, la raya en el suelo, el punto de llegada, el camino del carguero.
5. **Usarlo mal cuesta lo que se puso, no la partida.** Un número propio en pantalla, como mucho.

**Son de la batalla**: en el mapa del mundo, ejército, guarnición y flota son iguales para las diez, y al Shogunato ahí no le presta nadie.

**De lo ya programado, sale:** *Comuna*, el Cómputo entero, los Datacenters y el Desguace. *Unión*, la caja única, los edificios caros que caen hechos y la válvula. *Shogunato*, arrancar pobre, y que al cobrar se vayan también los pagados. *Reino Celeste*, no tener obreros de noche y todo lo que le tapaba esa falta.

---

# 5. El agua

Los campos con agua y la marina **entran antes de salir**. Son costas, nunca mar abierto. Cómo son los barcos, el Leviatán y el peaje de los faros lo dice `AGUA.md`. De este lado queda fijo:
- **Las diez tienen Astillero y la marina entera**, con los mismos barcos y los mismos números. En un campo seco, el Astillero no aparece.
- **Alta Mar es la mejor en el agua**: sus barcos aguantan 20 % más y pegan 15 % más, y eso son 34 puntos por la misma plata (medido, con barcos de mentira). Lo que se mide de nuevo cuando naveguen es la partida entera. La plata que entra sola es para que en seco también se elija.
- **Las ventajas de tierra no suben al barco**: ni los tanques, ni los cañones, ni los grados, ni la tropa barata. Sí las que ayudan a pagarlo o a levantarlo.
- Metas: Alta Mar, de 45 a 55 % en seco y de 50 a 60 con agua. Las otras nueve entre ellas, lo mismo que en seco.

---

# 6. Quién le gana a quién

**De frente y por la misma plata** (medido, 2.400 de cada lado, sin ventajas). Lo que le queda al de la fila menos lo que le queda al de la columna, en %.

| | Fusilero | Antitanque | Explorador | Tanque | Artillería | Nave |
|---|---|---|---|---|---|---|
| **Fusilero** | | 91 | 47 | −40 | −60 | 93 |
| **Antitanque** | −91 | | 35 | 83 | −52 | 96 |
| **Explorador** | −47 | −35 | | −94 | 20 | −30 |
| **Tanque** | 40 | −83 | 94 | | 67 | −100 |
| **Artillería** | 60 | 52 | −20 | −67 | | −100 |
| **Nave** | −93 | −96 | 30 | 100 | 100 | |

**Con las ventajas puestas se siguen parando igual** (medido, por la misma plata y con los números de la parte 2). A los Tanques del Imperio, cualquier Antitanque les gana por 79 a 83, y la Nave por 100. A las Naves del Reino Celeste, que por la misma plata son más del doble, los Fusileros les ganan por 66 y los Antitanques de Albión por 82. **Cambian de lado dos**: la Artillería de Roma le gana por 32 a los Exploradores, que a la común la corren; y las Naves del Reino Celeste le ganan por 50 a Tanques con Fusileros, cuando las comunes pierden por 43. Con Antitanques en el grupo, vuelven a perder.

**A cada una se le gana con la tropa de siempre:**

| | Con qué |
|---|---|
| **EFE** | Antitanques y Naves. Al monte, Artillería |
| **ASC** | Pueblos y campos de afuera, lejos de las torres. Si se sobrecarga, recular 20 s y volver |
| **FCU** | Sacarle pueblos, y pegarle antes de que la plata se note |
| **ZJP** | Antitanques plantados, y aguantar hasta que vence lo prestado |
| **NRE** | Naves y Tanques contra los cañones. No darle peleas de a poco |
| **ZAL** | Artillería y Tanques: lo suyo es la gente a pie |
| **NAS** | Fusileros con la tropa, y un Nido en casa |
| **SHD** | Lo que le pega a muchos juntos: Artillería y el Centro |
| **APF** | Ir temprano: lo que levanta de más, al principio no pelea |
| **HSN** | En seco, pelearle en tierra. Con agua, no dejarle los faros |

**Las que se parecen, y qué las separa:**
- *Imperio y Shogunato*: uno tiene **el mejor tanque**, y lento; el otro, **todo lo que rueda, y rápido**.
- *Unión y Alta Mar*: a una **le cuesta menos crecer**; a la otra **le entra plata sola**.
- *Comuna, Federación y Albión*: a una **le regalan** obreros, otra **los saca y construye** más rápido, y en la otra **caminan** más rápido.
- *Unión y Shogunato*: una **paga antes** y sigue pagando; el otro **no paga nada**, y después debe.
- *Unión y Reino Celeste*, que tiran gente del cielo: los contratados caen **cerca del auto o de casa**, desde el Campamento, y cobran por minuto; los Hijos del Cóndor, **en cualquier lado**, de a cuatro, recién en Ciudad, y se quedan.
- *Imperio, Albión y Roma*, que tapan a la gente a pie: el monte tapa **sólo a los suyos y de lejos**, frena al que entra, y se rompe; la trinchera, **a cualquiera** y de cerca también, no se rompe, y son tres; el Testudo **camina con ellos**, y los tiros se los come él, sólo de frente.
- *Directorio y Federación*, que llegan antes: el canal es **un camino fijo** que se paga por metro y también es un lugar para pelear; la radio, **una llamada** a cualquier lado, sin tirar mientras corren.
- *Lo que frena al otro*: el monte y el Jiaolong, a la mitad; el barro, al 40 %; los trepados, del todo y a una sola máquina. Dos frenos no se suman: manda el más fuerte.
- *Lo que descarga lejos de casa*: el Hard Asset es un **Depósito que se muda**, uno solo y que no tira; la aldea, **Depósito y Vivienda**, fija y hasta tres.

---

# 7. En qué orden

Cada paso se juega y se mide antes del que sigue. Todo queda escondido hasta la salida.

| | Qué | Qué se puede jugar al terminarlo |
|---|---|---|
| **1** | Las diez ventajas, y las leyes de NAS, ZJP, FCU y ASC sin sus faltas. Las cuatro ya están juntas en el repositorio, con el campo con mar, y las ventajas entran ahí sin chocar un renglón (medido). La ficha muestra los números de cada una | Las diez completas, con su ventaja |
| **2a** | Los poderes de esas cuatro, con los números de la parte 4. A cada una se le rehace la computadora: la partida la juega el general de siempre, y el poder es de más | Cuatro con poder |
| **2b** | EFE, SHD y APF, que ponen algo en el suelo. El canal pide que la tropa propia encuentre un camino que le conviene a ella sola: es la misma cuenta que ya hizo el equipo del agua para lo anfibio, y se usa ésa. *La aldea tiene que salir de `casa`* (`datos.js` y `mando/seleccion.js`): si no, mientras quede una en pie la Federación no pierde nunca, y ahí salen obreros | Siete |
| **2c** | ZAL, NRE y HSN | Las diez con poder |
| **3a** | Las únicas que menos regla piden: Kiboko, Carpincho, Hard Asset, Contenedor y Vigía | Cinco con su unidad |
| **3b** | Hijos del Cóndor, Testudo, Tejón, Ashigaru y Jiaolong. Cada gancho que piden está en `CONTRATO.md`, parte 19 | Las diez con su unidad |
| **3c** | Un edificio único por facción, y ocupar y apuntar construcciones: `EDIFICIOS.md` | Las diez con su edificio |
| **4** | El agua, a la par del 2 y del 3, con otra gente. Al final, el Leviatán y el peaje | Las diez, con y sin agua |
| **►** | **Salen las diez juntas** | |

**No se pasa** del 1, del 2c, del 3b ni del 4 sin los 45 cruces.

**Con el 1 van también los textos y dibujos**: la frase y la tarjeta de cada una, que hoy cuentan lo que le falta; la Pista del Imperio, «Aeroforjas Cóndor», pasa a **Aeroforjas Harpía**; el escudo de Albión queda con un martillo solo y parado, y al de la Comuna se le sacan los cuatro brazos, que parecen una mira.

---

# 8. Metas

| Meta | Número | Cómo se mira |
|---|---|---|
| Ninguna se pasa ni se queda | De **42 a 58 %** contra el promedio de las otras nueve | Los 45 cruces |
| Ningún cruce es una condena | Ninguno peor que 35 a 65 | 40 partidas el que se vea torcido |
| El poder, sin tocarlo, no molesta | Lo mismo que sin poder | La misma facción con y sin, 40 |
| El poder, usado, se nota y no decide | De **53 a 60 %** contra la misma que no lo usa | Igual |
| La única se hace y no decide | Hasta 4 puntos, y la computadora la saca en más de la mitad | Igual |
| Quién le gana a quién no se da vuelta | La tabla de la parte 6, clase contra clase | Peleas en el campo |
| Se sienten distintas de entrada | A los diez minutos cada una hizo algo que las otras no, y se puede contar | Mirando las partidas |
| No falta nada | Las diez tienen todo lo de la base | `pruebas/propio/ventajas.mjs` |
| Dura lo que tiene que durar | La del medio, de 25 a 38 minutos | Los 45 cruces |
| No hace falta ser pulpo | Hasta 12 gestos por minuto para el poder | Una persona jugando |
| El rival puede entrar | Aprovecha el mal momento en 8 de cada 10 | Una persona jugando |
| Se distinguen de lejos | 8 de 10 capturas bien adivinadas, sin leyendas | Alguien de afuera |
| Se entiende rápido | En un minuto, y se dice en una frase | Alguien de afuera |

**Cómo se mide.** Con `tools/cruces.mjs`. **Lo que se toca se mira en la vuelta entera**, 45 cruces a 10 partidas (450, unos 35 a 75 minutos con dos procesos; medido): cada facción junta 90, y el error es de unos 10 puntos. Un cruce suelto necesita 40, y ahí son 15. La computadora contra sí misma agranda lo chico, porque juega igual de los dos lados, y casi no usa el trueque: esa parte de la Unión está sin medir.

---

# 9. Qué queda abierto para quien hace el juego

1. **¿Salen con los diez poderes?** **Recomiendo que sí.** Los préstamos y los mercenarios los pediste, y sin poder los primeros diez minutos son iguales para las diez. La otra es salir antes con ventaja, unidad única y agua: llega antes, y se parecen más.
2. **Las diez unidades únicas de la parte 3, ¿van?** **Recomiendo que sí.** Si alguna no te cierra, se cambia esa sola.
3. **Las ventajas van grandes y nadie paga nada**, salvo Alta Mar. **Recomiendo dejarlo así**: es lo que pediste, y entre ellas quedan parejas. La otra era achicarlas y ponerle una contra a cuatro: se notaban menos.
4. **El Jiaolong del Directorio es la única más floja.** Corriendo a los que se van, dos Exploradores hacen lo mismo o más (medido, `EQUILIBRIO.md`, pasada 10). **Recomiendo hacerlo así, verlo en partidas enteras, y si no se nota, que lo mojado además reciba un poco más de daño.**
