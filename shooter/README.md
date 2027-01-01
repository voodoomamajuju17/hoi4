# Magallanes 2100

Shooter de conquista en el navegador, al estilo Battlefield 1942, ambientado en el mundo del mod **2100 Meganations**. Diez facciones pelean por el mapa del 2100, territorio por territorio, y cinco pueblos libres defienden lo suyo con sus caudillos. Hay infantería, tanques, exploradores, naves, aviones, armas fijas y una bestia por facción. Además se puede volar la fortaleza terrestre de cualquiera, desde adentro. Y se puede tomar la capital de cada una, calle por calle. Jugás contra bots, sin conexión.

## Cómo correrlo

```bash
cd shooter
npm install
npm run dev      # servidor de desarrollo
npm run build    # deja el juego listo en dist/ (index.html, game.js, style.css, modelos/, arte/)
node tools/zip.mjs   # después de compilar: dist/Magallanes-2100.zip, que se juega sin servidor
bash tools/pages.sh  # después de compilar: sube dist/ a la rama gh-pages, que sirve GitHub Pages
```

`dist/` se puede subir a cualquier hosting estático. Hace falta un navegador con WebGL2 y conviene una placa de video dedicada.

## Reglas

- Estas son las reglas de conquista, el modo de los siete mapas abiertos. Cinco puntos por mapa. Se toman parándose cerca, y sirven para salir de nuevo.
- Pelean 20 por bando a la vez; en el menú se puede bajar a 16, 12 u 8. Cada bando arranca con 360 refuerzos (250 si son 12), o con los que dé su ejército. Se pierden con cada muerte y mientras el rival tenga más puntos. El que llega a cero pierde. Una batalla dura entre 6 y 12 minutos.
- **Bioacero (Imperio).** Crece solo de a poco, y mucho más rápido con el vivero. A los 5, 10 y 15 la tropa gana blindaje (8, 13 y 18 %), y desde 10 también se cura sola.
- **Gloria (Roma).** La dan las bajas y los puntos tomados, y se pierde con cada punto que cae. Tres legionarios de pie y a pocos metros están en formación y se cubren (la cobertura dura unos segundos después de abrirse). A más Gloria (25, 50 y 75), más daño atajan, mejor apunta toda la tropa y más rápido toman puntos. Adentro de una fortaleza la formación ataja la cuarta parte que afuera y hay que estar más juntos. Si no siguen ganando, la Gloria se va apagando.
- **Cómputo (Comuna).** Los autómatas y los vehículos lo consumen, y los puntos y el datacenter lo dan. Si se satura, todos disparan peor. Si sobra, disparan mejor.

En la batalla suelta se eligen el bando y el rival entre las diez facciones y los cinco pueblos libres. El modo carrera es siempre de las Tierras Sin Ley contra la Unión. En una prueba se puede forzar la pareja con `?bandos=NRE,ASC`.

| Mapa | Terreno |
| --- | --- |
| Estrecho de Magallanes | Costa abierta, bosque de lengas. Tanque y nave. |
| Paso del Viento | Nieve, lago helado y torres de granito. |
| Punta Arenas | Ciudad en ruinas. Infantería, sin naves. |
| Desierto | Dunas, caravasar, pozos y un oasis. Tanque y largo alcance. |
| Selva | Un río con dos puentes y un vado, y mucho follaje donde esconderse. |
| Estepa | Llanura, trigo alto y un tren parado que parte el mapa en dos. |
| Puerto | Grúas, un carguero y calles entre contenedores. De cerca, sin naves. |
| Fortaleza terrestre | Interior de la fortaleza de una de las dos facciones. Modo sabotaje. |

### Hora y clima

En la batalla suelta se elige el **cielo**: el de siempre del mapa, mañana, mediodía, atardecer, nublado, niebla, tormenta, noche o al azar. La tormenta cambia con el lugar: ventisca en el Paso, tormenta de arena en el desierto, aguacero en la selva. No es sólo para mirar: con niebla, tormenta o de noche los soldados de los dos bandos ven menos lejos.

En la batalla suelta, además, la mitad de las veces se sale de la otra punta del mapa.

Agachado en el trigo o entre el follaje tupido, a más de 20 metros los bots no te ven, salvo que hayas disparado recién o alguien te haya marcado. A ellos los tapa igual. El trigo no frena balas.

### Sabotaje en una fortaleza

Cada facción tiene su fortaleza terrestre, y cualquiera puede entrar a volar la de otra. Uno aborda por el hangar con una bomba; la dueña lo tiene que evitar. En la batalla suelta elegís si volás la del rival o defendés la tuya.

El plano es el mismo para las diez; todo lo demás es de la casa: muros, pisos, columnas, muebles, lámparas, el corazón del foso, la máquina del segundo sitio, la alarma y una **maña** que juega a favor de la dueña mientras tenga la sala de mando (la B). Si el que ataca la toma, la maña se corta.

| Fortaleza | Cómo es por dentro | En el foso | Maña |
|---|---|---|---|
| Dialéctica (Comuna) | Cerámica blanca, marcos rojos, ojos que siguen | Plasma en anillos | **Mil ojos**: las cámaras marcan al que ataca cada 8 segundos |
| Megaterio (Imperio) | Corteza, costillas y savia: crecida, no construida | Un corazón que late | **Paredes vivas**: los de la casa se curan a los 2 segundos |
| Sacsayhuamán (Reino Celeste) | Piedra encastrada, tejidos, oro | El sol en andas bajo un óculo | **Espejos del sol**: encandilan al que esté en el foso |
| Monopoly (Unión) | Vidrio, mármol negro y pantallas | La cinta de cotizaciones | **Seguridad contratada**: cuatro torretas de techo, que se rompen |
| Kraken (Alta Mar) | Casco de barco: contenedores, ojos de buey, cubierta | Algo vivo en una columna de agua | **Mamparos estancos**: las puertas hacen esperar al que ataca |
| Gran Zimbabue (Pueblos Africanos) | Barro, piedra seca, telas, un baobab | Una torre cónica con fuego | **Tambores de guerra**: con la carga armada, todos vuelven y corren más |
| Castrum (Roma) | Mármol, rojo pompeyano, águilas | La llama sagrada en su templo | **Guardia pretoriana**: uno de cada tres aguanta la mitad más |
| Stonehenge (Albión) | Ladrillo, roble, bronce y caños | Una caldera con dos volantes | **Purga de calderas**: vapor que quema y tapa la vista |
| Taishan (Directorio) | Hormigón, jade, laca roja y agua | Una presa con sus turbinas | **Esclusas**: se inunda el piso de abajo y el que ataca va más lento |
| Daibutsu (Shogunato) | Madera, papel, laca y neón | Un sol de neón bajo una campana | **Apagón**: el que ataca apunta peor, y la casa lo ve igual |

1. La carga está en el hangar. La agarra cualquiera de los que atacan; si lo matan queda en el piso, y a los 40 segundos vuelve sola al hangar. La dueña la puede devolver antes.
2. La red de la fortaleza interfiere el detonador. Para armar la carga hay que dominar dos de las tres salas.
3. La carga se arma en el **reactor (R)** o en el **segundo sitio (M)**, que cambia de nombre en cada una. Explota a los 50 segundos, y en ese tiempo la dueña la puede desarmar. Si la desarma, aparece otra en el hangar.

| Sala | Qué da |
| --- | --- |
| A | El que ataca arma la carga en la mitad de tiempo |
| B | Las cámaras marcan cada tanto a los enemigos |
| C | Los refuerzos de la dueña tardan más en volver |

Gana el que ataca si la carga explota. Gana la dueña si al otro se le acaban los refuerzos o los 13 minutos; ella tiene refuerzos sin límite. Roma ataca con un tercio menos de refuerzos, porque su formación rinde de más en los pasillos. Hay dos niveles unidos por rampas, puertas automáticas que tapan la vista y las balas, un ducto que se cruza agachado y una cubierta al aire libre. El que se cae de la fortaleza muere.

El plano de adentro es el mismo en las diez. Cambian el casco, los colores, la luz, los nombres de las salas y los lemas de las paredes.

| Facción | Fortaleza | A, B, C | M |
| --- | --- | --- | --- |
| Imperio | Megaterio | Fundición, Sala del Laurel, Cuadras | Mando de campaña |
| Comuna | Dialéctica | Taller, Asamblea, Cápsulas | Cerebro central |
| Unión | Monopoly | Taller, Junta de accionistas, Contrataciones | Mercado central |
| Alta Mar | Kraken | Astillero, Puente, Camarotes | Máquina de rumbos |
| Reino Celeste | Sacsayhuamán | Herrería, Templo del Sol, Tambos | Memoria de los quipus |
| Directorio | Taishan | Talleres, Sala del Canal, Barracas | Mando del Directorio |
| Pueblos Africanos | Gran Zimbabue | Fragua, Gran Palabra, Aldeas | Memoria de los pueblos |
| Roma | Castrum | Fábrica, Senado, Cuarteles | Mando de las legiones |
| Albión | Stonehenge | Forja, Mesa redonda, Barracas | Máquina analítica |
| Shogunato | Daibutsu | Armería, Sala del trono, Dormitorios | Mando del Shogun |

### Toma de una capital

Cada facción tiene su capital, con mapa propio: calles, techos, monumento y armas fijas de la ciudad. En la batalla suelta se elige el mapa Capital y si tomás la del rival o defendés la tuya. En la guerra mundial, atacar una capital que sigue en manos de su dueña se pelea ahí.

Se pelea en tres etapas. Los puntos de la próxima están cerrados hasta que cae la anterior.

1. **A y B.** Hay que tomar los dos. El punto que el que ataca sostiene 40 segundos sin pelea queda asegurado y ya no se recupera.
2. **C y D.** Lo mismo.
3. **E**, la sede. Cuando cae empieza el **final**, distinto en cada ciudad.

Con cada etapa que cae, al que ataca le llega un 20 % más de refuerzos, y a la dueña un 10 %. Tener más puntos acá no le saca refuerzos a nadie. Gana el que ataca si cumple el final o deja a la dueña sin refuerzos. Gana la dueña si al que ataca se le acaban. Dos minutos después de empezar el final, la dueña empieza a perder refuerzos de a poco.

En la última etapa los que atacan vuelven en oleadas, y la dueña no se encierra: dos escuadrones salen a cortar el paso. Si la sede aguanta más de dos minutos, a la dueña le cuesta cada vez más traer gente.

Hasta que cae la sede, cada tanto la ciudad **se defiende** sola.

| Capital | De quién | El final | La defensa |
| --- | --- | --- | --- |
| Buenos Aires | Imperio | Cerrar las tres compuertas del Palacio del Agua | Crece el acuífero: el que ataca avanza lento por las calles |
| Cusco | Reino Celeste | Girar los tres espejos para apagar el disco | El Rayo de Inti quema una calle; bajo techo no llega |
| Nueva York | Unión | Tomar las terminales y juntar el 51 % de las acciones | Contratistas: los caídos de la dueña vuelven en el acto |
| Singapur | Alta Mar | Cortar las cuatro amarras de la flota | Andanada de los barcos; antes suena la bocina |
| Tokio | Shogunato | Derribar al mecha del Shogun | Drones que marcan a todos los que atacan |
| Pekín | Directorio | Abrir las dos turbinas de la represa | La represa inunda las avenidas |
| Lagos | Pueblos Africanos | Convencer a los consejos: 601 votos | Sale el barrio: los caídos vuelven en el acto |
| Roma | Roma | Vencer al Prefecto y su guardia en la arena | Ruge el Coliseo: los de la casa corren y apuntan mejor |
| Berlín | Comuna | Cortar la refrigeración hasta los 100 °C | Las cámaras marcan a todos los que atacan |
| Londres | Albión | Aguantar la plaza doce campanadas | El dirigible bombardea donde se junta el ataque |

Compuertas, espejos, amarras, turbinas, terminales, consejos y circuitos se operan manteniendo **E** al lado. Las terminales, los consejos y los circuitos se pueden recuperar.

### Bestias

La unidad única de cada facción. Entra con la batalla ya empezada, con aviso a los dos lados, y no se repone.

| Facción | Bestia | Qué hace |
| --- | --- | --- |
| Imperio | Gliptodonte | Tanque enorme. Se cura si nadie le pega por ocho segundos |
| Comuna | Centinela III | Caminante de seis patas con dos cañones. Marca a los enemigos cercanos |
| Unión | Ala de Obsidiana | Cruza el frente y larga tanques en paracaídas. Vuelve mientras no la bajen |
| Alta Mar | Leviatán | Acorazado que tira desde el mar. Tierra adentro son ocho andanadas |
| Reino Celeste | Hijos del Cóndor | Una nave descuelga soldados de élite detrás del frente |
| Directorio | Dragón del Canal | Un solo tiro enorme cada cuarenta segundos. Se ve dónde va a caer |
| Pueblos Africanos | Kiboko | Anfibio de ocho ruedas. Los que vuelven pueden salir de ahí |
| Roma | Onagro | Doce cohetes seguidos sobre un lugar, y medio minuto para recargar |
| Albión | Brigada del Martillo | Cinco obreros con coraza que rompen tanques a mazazos |
| Shogunato | Mecha III | Nueve metros de alto, cañones de riel y katana |

El Gliptodonte, el Centinela III, el Kiboko y el Mecha se manejan: están en la base, con una marca. Al Leviatán, el Dragón y el Onagro les elegís el blanco en el mapa de mando (tecla F). Las otras van solas. Arriba, debajo del marcador, está la vida de cada una. En la batalla suelta sin ejércitos se pueden sacar.

### Ejércitos

Una batalla se puede jugar con ejércitos, y lo que llevás es lo que aparece. El límite de unidades por ejército se elige con un deslizador, de 8 a 20, en la batalla suelta y al empezar una guerra mundial. En la batalla suelta se arman a mano o se elige una de las seis ya hechas; en la guerra mundial son los que tenés. El que defiende siempre arranca con algo construido en uno de sus puntos: por lo menos un puesto de mando con su ametralladora, y más en la guerra mundial si mejoró la base.

| Unidad | Qué da en la batalla |
| --- | --- |
| Infantería | 35 refuerzos (la base son 60) |
| Motorizada | Un explorador, otro de repuesto y 15 refuerzos |
| Blindados | Un tanque y otro de repuesto |
| Artillería | Cuatro andanadas si atacás; un obús fijo si defendés |
| Aviación | Un avión, una nave donde entran, sus repuestos y 20 refuerzos |
| Flota | Cinco andanadas desde el mar, solo en la costa |
| Unidad única | 40 refuerzos y la bestia de la facción. Una sola |
| Búnker, antiaéreo | Solo del que defiende. El búnker suma 20 refuerzos |

Entran hasta 4 tanques y 3 exploradores a la vez por bando; el resto espera en la base. Cuando se terminan los repuestos, ese vehículo no vuelve. El que defiende empieza con los tres puntos más cercanos a su base. El rival usa su artillería y su flota, y te avisa el silbido.

**Mapa de mando (M).** Seguís siendo un soldado, pero con M se abre el mapa, el tiempo va más lento y das órdenes a grupos enteros: escuadrones, tanques, exploradores, naves y aviones. Se eligen con un toque, con una caja o con los números, y se los manda a un punto, a un lugar cualquiera o contra un enemigo a la vista. Desde ahí también se pide la artillería y la flota. En el celular es el botón Mapa.

### Guerra mundial

Un mapa táctico de 64 territorios con las diez facciones. Jugás una; las otras nueve juegan solas. Se guarda sola en el navegador.

- **Cada turno** cobrás industria, gente y combustible, pagás el mantenimiento de la tropa, reclutás y construís, y gastás órdenes (4, más una cada seis territorios) en marchar, atacar, formar ejércitos o hacer diplomacia. Después juegan los demás. Si te atacan, el turno se frena: peleás vos o lo delegás en los oficiales.
- **Mantener la tropa cuesta.** No hay un máximo de unidades: cada una gasta por turno, y las primeras van gratis (cuántas, depende de la facción). Desde el noveno territorio, cada uno encarece toda la tropa un 3 %. Si algo no alcanza, deserta una unidad por turno. La hoja **Economía** muestra las cuentas y tiene un **mercado**: tres cambios por turno, 3 por 1.
- **Los ejércitos** son las banderas del mapa y lo único que se mueve y ataca. Llevan de 8 a 20 unidades, según el límite que elegiste al empezar la guerra, y un general. Arrancás con dos y podés tener uno más cada cinco territorios, hasta cinco. Marchan dos pasos por turno por tierra propia, o atacan; con los ferrocarriles tienen un paso más. Al atacar elegís qué unidades pelean: el resto queda en reserva y entra si ganás. Se refuerzan donde están, reclutando o tomando tropa de la guarnición, pero el turno que suman reclutas no marchan. Formar uno gasta una orden, y si dos se juntan y entran, se unen.
- **Las guarniciones** cuidan el territorio y no salen: el número del círculo. Mantenerlas cuesta la mitad. Si atacan, pelean junto con el ejército que esté ahí, y todas desde el arranque. Si se pierde el lugar, la guarnición cae con él y el ejército se repliega a un territorio vecino.
- **La base** existe en todos los territorios, y se mejora de a un nivel por turno. Cada nivel suma refuerzos al que defiende y cambia lo que hay construido en la batalla. Una conquista la baja un nivel.

| Base | Guarnición | Búnkeres y antiaéreos | Refuerzos | En la batalla |
| --- | --- | --- | --- | --- |
| Puesto | 4 | 1 y 1 | +20 | Puesto de mando con bolsas y una ametralladora |
| Base (6 de industria y 2 de gente) | 5 | 2 y 1 | +40 | Cuartel cercado, dos ametralladoras y una trinchera |
| Bastión (11 de industria y 3 de gente) | 6 | 3 y 2 | +60 | Cuartel de hormigón de dos pisos, tres ametralladoras y un obús |

- **Los edificios** son uno, dos o tres por territorio: fábrica, viviendas, refinería, cuartel, hospital y astillero. Lo que hay en el territorio es lo que aparece en la batalla, de los dos lados.
- **Las regiones** son 15. El que tiene una entera cobra un premio todos los turnos. Nadie arranca con una completa.
- **Los enclaves** son once lugares únicos (rombos celestes): El Salar abarata los vehículos, el Canal de Suez cobra peaje, los Silos de Minot tiran un misil cada seis turnos.
- **Lo recién conquistado** rinde la mitad por tres turnos. Lo que queda **cortado de la capital** rinde la mitad y solo recluta infantería. Las dos cosas se suman.
- **Los proyectos** son nueve, en tres ramas: producción, logística y guerra. Uno por turno, y quedan para siempre.
- **Los sucesos** aparecen cada tres turnos y piden una decisión. Además, los rivales pueden ofrecerte un pacto o exigirte tributo, y cada tanto una región entera tiene sequía, apagón o cosecha récord.
- **El mar** se cruza con flota o desde un territorio con astillero. Alta Mar no los necesita.
- **Atacar gasta combustible**: uno por cada motorizada y blindado, dos por la aviación y la unidad única.
- **La unidad única** cuesta 7 de industria, 2 de gente y 2 de combustible. Cada facción puede tener una a la vez.
- **La fortaleza** cuida la capital de su dueña: vale por un búnker más. Con dos de infantería en un territorio vecino se le puede dar un **golpe**: se juega el sabotaje. Si sale, cae la mitad de la guarnición y por 6 turnos no hay fortaleza. Los rivales también lo intentan con la tuya.
- **Las tierras libres** son los 16 territorios rayados. Cada una es de uno de los cinco pueblos libres y tiene su caudillo. Su guarnición se repone de a poco, y nunca atacan ni se mueven.
- **Los caudillos** pelean con los suyos cuando atacás una tierra libre. Si derrotás a uno y tomás su tierra, te quedás con 2 de cada recurso. Si cae y la tierra resiste, esa guarnición ya no se repone y no vuelve a tener jefe.
- **Los generales** son seis por facción (ver abajo). Arrancás con dos y hay un puesto más cada cinco territorios, hasta cinco. Van con un ejército o cuidan un territorio, de a uno: suman cuando atacan y cuando los atacan. Viajar no gasta órdenes, pero el que viaja no ataca ese turno. Con las batallas aprenden y ascienden, y en cada ascenso elegís uno de dos rasgos. Si caen y ganaste, vuelven en tres turnos; si perdiste, pueden quedar presos o morir. A los presos se los rescata o se los canjea, y cada turno pueden escaparse.
- **Los pactos** duran 6 turnos, y mientras duran los dos comercian: cada uno cobra 2 de lo que al otro le sobra. Un regalo ayuda a que acepten. A un socio se le puede pedir que ataque a otro. Se pueden romper, pero por 8 turnos nadie firma con vos.
- **La coalición**: si una facción pasa los 12 territorios y le saca dos o más a la segunda, las demás la atacan más y firman entre ellas. También si sos vos.
- **Cada facción** tiene un don en el mapa y un objetivo propio. La guerra corta dura 25 turnos y se gana con ese objetivo, o terminando primero en puntos (uno por territorio, tres por capital ajena, dos por región). La larga no tiene límite: gana el primero que llega a 16 territorios o a 4 capitales.
- **Las capitales** que siguen en manos de su dueña se pelean en su ciudad, por etapas (ver Toma de una capital). Ahí la artillería del que defiende también tira andanadas.
- **El terreno** decide el mapa de las demás: costa, montaña, ciudad, desierto, selva, estepa o puerto. La hora y el clima cambian cada turno, y la ficha del territorio los dice antes de que ataques.

Las diez facciones tienen modelos propios: soldados, armas en la mano, armas fijas y vehículos.

**El mapa** tiene tres capas: dueños, regiones y recursos. Un círculo rojo marca un territorio tuyo que un vecino podría ganar hoy.

### Generales

Los sesenta tienen retrato, historia, una especialidad (refuerzos, tanques, aviones o andanadas para su ejército) y una orden propia. En la batalla son un cuerpo más: visten el uniforme de oficial de su facción, aguantan el triple que un soldado y mientras viven los que tienen cerca pelean mejor. Si caen, su lado pierde un décimo de los refuerzos que le quedan.

**La orden** se da con **N**, dos o tres veces por batalla según el nivel. Las que caen en un lugar se apuntan: mantenés N, mirás al suelo y soltás. También se dan desde el mapa de mando (M). El rival usa la suya cuando le conviene. Hay doce: barrera rodante, pasada aérea, cortina de humo, terreno imposible, golpe por atrás, carga, ni un paso atrás, segunda ola, hospital de campaña, todo a la vista, apagón y reserva blindada.

En la batalla suelta con ejércitos se elige el general de cada lado, o ninguno. El sabotaje y las batallas sin límite van sin generales.

| Facción | Generales y su orden |
| --- | --- |
| Imperio Ecofascista | Irupé (terreno imposible), Ybarra (reserva blindada), Potiguara (todo a la vista), Arandú (hospital de campaña), Etchegaray (ni un paso atrás), Ferrero (segunda ola) |
| Reino Celeste Neoandino | Huamán (golpe por atrás), Condori (carga), Huallpa (ni un paso atrás), Ccori (cortina de humo), Rímac (segunda ola), Soto (barrera rodante) |
| Unión Libre Corporativa | Osei (carga), Navarro (reserva blindada), Burke (terreno imposible), Quintero (segunda ola), Harrington (apagón), Kowalski (pasada aérea) |
| Pueblos Africanos | Dube (carga), Tesfaye (golpe por atrás), Wanjiru (terreno imposible), Ba (barrera rodante), Bello (segunda ola), Zulu (ni un paso atrás) |
| Nación de Alta Mar | Kealoha (segunda ola), Nguyen-Strand (golpe por atrás), Te Rangi (ni un paso atrás), Arriaga (barrera rodante), Arakawa (cortina de humo), Walker (pasada aérea) |
| Neo Imperio Romano | Ardeatino (ni un paso atrás), Valli (reserva blindada), Kallistos (segunda ola), Corvino (golpe por atrás), Arbogast (carga), Vasilescu (barrera rodante) |
| República de Albión | Pryce (barrera rodante), Sutherland (carga), Okoro (apagón), Penderyn (hospital de campaña), Kelly (ni un paso atrás), Pritchard (cortina de humo) |
| Comuna Socialista Automatizada | Vogt (todo a la vista), Mirković (pasada aérea), Kroes (terreno imposible), Saarinen (apagón), Kraus (segunda ola), Fabre (cortina de humo) |
| Directorio Sino-Armónico | Lu (barrera rodante), Bayar (reserva blindada), Qiu (terreno imposible), Zheng (pasada aérea), Yunfeng (ni un paso atrás), Lihua (segunda ola) |
| Shogunato de los Astilleros | Amano (ni un paso atrás), Ōtsuka (reserva blindada), Kirishima (barrera rodante), Minase (apagón), Kuze (carga), Yamada (golpe por atrás) |

### Tierras libres

Cinco pueblos que no son de ninguna facción. En la guerra mundial defienden sus territorios; en la batalla suelta se pueden elegir de los dos lados, en la fila de abajo. No tienen bestia ni fortaleza. Los soldados, el tanque y el vehículo liviano son de cada uno; las armas de mano y las fijas son las mismas para todos, con trapos del color de cada pueblo.

| Pueblo | Dónde | Su sistema |
| --- | --- | --- |
| Eurasia de los Atamanes | Ucrania, Moscovia, el Volga | El peaje: en sus puntos aguantan más, y cada punto que les sacan cuesta 4 refuerzos |
| Principados del Raj | El Indo, el Ganges, el Decán | La Leva Incontable: vuelven antes, y cada tanto llega otra aldea con refuerzos |
| El Néyed | Arabia, Mesopotamia, Persia, el Sahel | La tormenta de arena: cada poco más de un minuto se levanta una de 20 segundos, y el rival ve menos y apunta peor |
| Amazonia del Coronel | Amazonia, el Nordeste, San Pablo | La selva resiste: trampas alrededor de sus puntos. A los 90, 210 y 360 segundos pegan más y llegan refuerzos por el río |
| Las Tierras Sin Ley | El Yukón, Las Llanuras, Sonora | Emboscada y chatarra: el primer tiro pega más fuerte, y con lo que se rompe arreglan sus máquinas |

**Los caudillos.** Cada pueblo pelea con el suyo en el campo: lleva un estandarte a la espalda, aguanta casi tres veces más que un soldado y, si los suyos tienen más de la mitad de los puntos, se queda cuidándolos; si no, sale al frente con ellos, pero no entra primero: espera a tener gente por delante. Mientras vive, los que tiene cerca aguantan más, tiran mejor, corren más o se curan, según quién sea. Si cae no vuelve: los suyos pierden refuerzos y por un rato apuntan peor. Su cara, su vida y el punto donde está se ven arriba. En la batalla suelta sale el caudillo de la tierra que se parece al mapa.

### Modo carrera: la conquista de Los Ángeles

Reemplaza a la vieja campaña de Magallanes. Peleás para las Tierras Sin Ley contra la Unión. Empezás de recluta con $60, que alcanzan para una pistola y unas balas, y terminás de comandante, con un ejército propio. Son ocho niveles, de Mexicali al centro de Los Ángeles, y se guarda sola.

| Nivel | Misión | Cómo entrás | Qué hay que hacer |
| --- | --- | --- | --- |
| 1 | El primer jornal, Mexicali | En camión | Seguir a un sargento, tomar los pozos y el parador, aguantar un minuto |
| 2 | Que no pasen, Valle Imperial | En un blindado, bajo artillería | Defender dos posiciones con 75 hombres y ni uno más |
| 3 | La batería de Punta Loma, San Diego | En lancha | Tomar la terminal y volar tres cañones |
| 4 | Salto nocturno, Paso del Cajón | En paracaídas | Volar los antiaéreos, tomar el relevo y aguantarlo. Los refuerzos también saltan |
| 5 | La Monopoly, desierto de Mojave | A la par, en una camioneta | Correr a la fortaleza en marcha, abordarla y volarla desde adentro |
| 6 | Long Beach bajo el agua | Arriba de un tanque | Abrirse camino con blindados por la ciudad inundada |
| 7 | Luces de Hollywood | En una nave | Tomar el bulevar, volar los antiaéreos y aguantar el contraataque |
| 8 | La toma de Los Ángeles | Con la columna | La ciudad entera, en tres etapas, con el ejército que armaste |

- **Revanchas.** Si perdés en 1 o 2 te toca la A; en 3 o 4, la B; en 5 o 6, la C; en 7 u 8, la D. Si la ganás, pasás al nivel siguiente. Si la perdés, se termina la campaña. A cada una podés ir tres veces: la cuarta también la termina.
- **Grados.** Con cada nivel ascendés, y cada grado abre algo: usar armas fijas y camionetas, mandar un escuadrón, equiparlo, subir a los tanques, volar, el mapa de mando, pedir artillería, elegir la fuerza. En el último elegís el tamaño del ejército (hasta 20 unidades), las unidades y el equipo.
- **Plata y balas.** Te pagan por misión y por encargo, y al que cae lo podés revisar (E) para sacarle plata, balas y el arma. Las balas son contadas y lo que gastás no vuelve. En el almacén hay armas, accesorios, granadas y ropa; más adelante, equipo para tu gente y para todo el ejército. Si te quedás sin nada, te prestan una pistola.
- **Las entradas** duran entre 12 y 20 segundos y se pueden saltear con Espacio.

**La persecución.** La fortaleza cruza un lago seco a 70 km/h y no frena. Vos vas en una camioneta con ametralladora, con otras siete. Primero hay que sacarse de encima a la escolta, después volar cuatro de las ocho torretas, clavarle un arpón al portón y tirar hasta que cede, y subir por la rampa. Si te revientan el auto, saltás a otro mientras queden. Se pierde si no quedan autos o si se termina el salar (8,4 km). Los que llegan a la rampa son los refuerzos que vas a tener adentro. W acelera, S frena, Shift da nitro, Espacio derrapa, el mouse apunta, G tira la lanza explosiva y E el arpón; con 2 pasás a la torreta y maneja otro.

### Tu escuadrón

Tres bots van con vos: asalto, apoyo y antitanque. Te siguen en formación, se cubren cuando parás, suben al vehículo que manejás y reaparecen a tu lado. Si te alejás más de 85 metros pelean por su cuenta hasta que vuelvas.

Con un toque de **Z** les das la orden según lo que mirás. Si la mantenés, elegís en una rueda.

| Orden | Qué hacen |
| --- | --- |
| Síganme | Van con vos |
| Tomen o defiendan | Van a ese punto o a ese lugar de la bomba y se quedan |
| Cubran acá | Se cubren alrededor de donde apuntás |
| Ataquen | Concentran el fuego en ese enemigo o vehículo |
| Suban o bajen | Usan un vehículo cercano; si no hay conductor, lo manejan |
| A su criterio | Pelean solos, como cualquier otro escuadrón |

**Heridos.** El que cae por una bala, una granada chica o un golpe queda en el piso unos segundos, y un compañero lo puede levantar manteniendo **E**. El refuerzo perdido se devuelve. Los de Apoyo lo hacen en la mitad de tiempo y devuelven toda la vida. Vale para los dos bandos y también para vos: tu escuadrón viene a buscarte. Las explosiones grandes y los choques matan en el acto.

**Golpe.** Con **F** pegás un culatazo. De frente saca 75 de vida, por la espalda mata.

### Rangos y armería

Cada batalla da experiencia, también en la guerra mundial y en la carrera: los puntos que hacés, un extra por ganar y más si la dificultad es Élite. Hay 16 rangos por facción, y cada uno desbloquea algo. Los accesorios se ganan aparte, con bajas de cada familia de armas. Todo queda guardado en el navegador.

Se entra desde el menú, desde el despliegue (**Cambiar equipo**) o desde la pantalla final.

| Se elige | Opciones |
| --- | --- |
| Arma principal y secundaria | 17 armas por facción: dos o tres variantes de cada una de las seis de base |
| Accesorios | Mira (abierta, tubo, x3), boca (corta, larga, silenciador, compensador, cañón largo, choque), cargador (ampliado, rápido), agarre (vertical, angular, contrapeso, láser, bípode). Cada uno mejora algo y empeora otra cosa. |
| Equipo (tecla G) | Granadas de fragmentación, incendiarias o de pulso, minas antitanque, carga adhesiva |
| Mejora | Mochila, placas, botas livianas, camillero, temple, técnico |
| Acabado | De fábrica, nocturno, condecorado |

En Sabotaje no hay vehículos: si llevás minas o carga adhesiva, salís con granadas de fragmentación.

### Aviones, armas fijas y vehículos

Cada bando tiene su aeródromo cerca de la base, en todos los mapas y capitales: pista pintada y con luces, hangar, torre de control, manga de viento y carros de bombas. Ahí esperan los aviones. En los puntos y las bases hay armas fijas. Las usan los dos bandos: también las del enemigo.

| Avión | Armas |
| --- | --- |
| Carancho (Imperio), bimotor de hélices | Cañones y trece bombas por salida. Un círculo marca dónde caen, techos incluidos. |
| Saeta (Comuna), caza a reacción | Cañones y trece misiles por salida, que siguen al blanco marcado. |

Con W el avión carretea y despega solo. Los cañones no se terminan, pero las bombas y los misiles se recargan únicamente en la pista. Es fácil: con R el avión vuelve, se alinea, aterriza y rueda hasta la cabecera sin ayuda; otra vez R y seguís volando vos. En la pista los mecánicos lo reparan y lo recargan en unos segundos, y con W sale de nuevo. También se puede aterrizar a mano: alcanza con bajar despacio y alineado sobre la pista. Los bots hacen lo mismo cuando se quedan sin bombas o el avión está muy golpeado. Mientras vuelve, es un blanco fácil.

Si se van lejos del frente pegan la vuelta solos. Llegan a unos 240 km/h y pegan fuerte: con un bot adentro bajan entre tres y cuatro soldados por minuto, más o menos como un tanque. A cambio aguantan poco.

| Arma fija | Para qué |
| --- | --- |
| Ametralladora pesada | Contra infantería y vehículos livianos. Se recalienta. |
| Antiaéreo | Contra naves y aviones. Los proyectiles estallan cerca del blanco. |
| Obús | Tiro curvo de hasta 340 m, con vista desde arriba. |

Alrededor de los puntos hay trincheras y búnkeres con ametralladora, mirando hacia donde llega el enemigo. También los usan los dos bandos.

| Vehículo | Puestos |
| --- | --- |
| Tanque | Conductor con el cañón, ametralladora de techo |
| Explorador | Conductor, torreta, dos acompañantes. Sin artillero, la torreta la usa el conductor. |
| Nave | Piloto, torreta de panza, dos acompañantes |

Un tanque aguanta el doble de daño que en las primeras versiones, y el soplete le devuelve un cuarto de la vida. Los bots ocupan los puestos libres, y si un tanque o un avión queda vacío, se le sube el que ande cerca sin nada que hacer; en tu bando esperan un rato, por si lo querés vos. Si entrás a un vehículo que maneja un bot, tomás el mando y el bot pasa a otro puesto o se baja. Los vehículos de tierra y las naves se reparan solos quietos en su base.

| Arma | Munición (tecla T) |
| --- | --- |
| Fusil y carabina | Común o perforante (atraviesa paredes finas, daña blindaje liviano) |
| Subfusil | Común o expansiva (más daño, no atraviesa nada) |
| Ametralladora | Común o incendiaria |
| Lanzacohetes | Antitanque o fragmentación |
| Tanque | Perforante, explosiva o metralla |
| Nave | Cohetes explosivos o perforantes |
| Avión | Carancho: bomba común o de racimo. Saeta: misil guiado o de fragmentación. |
| Obús | Explosiva o humo |
| Antiaéreo | Proximidad o perforante |

| Clase | Armas | Habilidad |
| --- | --- | --- |
| Asalto | Fusil y pistola | Se cura |
| Antitanque | Subfusil y lanzacohetes | Repara un vehículo |
| Apoyo | Ametralladora y pistola | Deja una caja de cura y munición |
| Tirador | Carabina con mira y pistola | Marca enemigos |

### Blindaje y averías

Un vehículo no aguanta lo mismo por todos lados. El frente es duro, los costados son medianos, y atrás y el techo son blandos. La torre cuenta aparte y mira a donde apunta.

| Dónde pega | Qué pasa en un tanque |
| --- | --- |
| Frente | Entra algo más de la mitad del daño |
| Costado | Entra casi todo. Un tiro bajo puede cortar la oruga |
| Atrás | Entra una vez y media, y puede prender el motor |
| Techo | Entra más que de costado: por ahí llegan las bombas y la artillería |

- **Ángulo.** El proyectil perforante rinde menos si pega cruzado. Pasado cierto ángulo rebota, y puede terminar en otro lado. Los cohetes casi no rebotan.
- **Oruga cortada o rueda rota.** El vehículo renguea hacia ese lado. Si se queda quieto, la dotación la arregla en unos trece segundos; andando tarda mucho más.
- **Torre trabada.** Gira muy despacio por diez segundos.
- **Motor en llamas.** Pierde vida y velocidad por nueve segundos. El agua lo apaga.
- El soplete del Antitanque (**Q**) y la base arreglan todo.

Nada de esto agrega cosas a la pantalla: se nota en las chispas, el sonido, el humo y en cómo anda el vehículo. Los bots lo saben: los tanques dan el frente, se retiran marcha atrás y a veces buscan el costado, y los antitanques esperan a que el blindado lo muestre.

### Unidades de cada facción

Los vehículos y la tropa de cada facción tienen lo suyo, sacado de las doctrinas y las fichas técnicas del mod. Lo que una unidad tiene de más en algo lo paga en otra cosa.

| Facción | Tanque | Explorador | Tropa |
| --- | --- | --- | --- |
| Imperio | Yaguareté: se cura si no le pegan por seis segundos; recarga más lento | Ñandú: rápido y frágil | Se esconde mejor en el follaje y aguanta algo más |
| Comuna | T-90 Comunal: tira más seguido con menos daño, y marca lo que tiene cerca | Centinela: marca a 60 metros | Apunta bien y casi no se agacha; tarda más en volver |
| Unión | Dividendo: cada cara absorbe el primer golpe fuerte; tarda más en volver | Cobrador: ametralladora más pesada | Mejor equipo y recarga rápida; tarda más en volver |
| Alta Mar | Rompeolas: cruza el agua; liviano | Cangrejo: cruza el agua | No pierde paso en el agua y aguanta algo más |
| Reino Celeste | Rumi Ñahui: sube sin perder velocidad, tiro casi recto; poca chapa | Chasqui: sube a fondo | Rápida, y más en subida |
| Directorio | Represa: el frente más grueso; lento y blando de atrás | Compuerta: lenta y dura | Aguanta menos, vuelve antes y una de cada veinte bajas no gasta refuerzos |
| Pueblos Africanos | Kifaru: vuelve pronto, se arregla en la mitad del tiempo y embiste | Duma: el más rápido, frágil, vuelve pronto | Aguanta más, vuelve antes, y sus antitanques recargan antes y apuntan mejor |
| Roma | Legionario: costados duros y orugas protegidas; lento | Cursus: anda igual con una rueda rota | Aguanta más, camina más despacio, pega fuerte de cerca |
| Shogunato | Kabuto: frente muy duro y arranque rápido; el motor es de papel | Kitsune: lo ven tarde | Rápida y de reflejos cortos |
| Albión | Yunque: el que más pega, la torre no se traba; lento | Carbonero: duro | No se asusta y aguanta |
| Tierras Sin Ley | Tres en Uno: el lado derecho es más duro que el izquierdo | Technical: rápida y descartable | Conoce el terreno |
| Amazonia del Coronel | Mapinguari: cruza el agua y dobla en poco lugar | Bugre: cruza el agua | Desaparece en el follaje, aguanta más y una de cada doce bajas no le cuesta refuerzos |
| Eurasia de los Atamanes | Reaktor: pega fuerte, y al reventar lastima a todos alrededor | Orda 08: más chapa que motor | Aguanta y apunta peor |
| El Néyed | Pozo Negro: larga humo cuando le pegan | Yamal: duro | Lenta y dura |
| Principados del Raj | Hathi: enorme, de chapa fina | Mototaxi artillado: dura poco y vuelve enseguida | Frágil, vuelve enseguida y una de cada siete bajas no gasta refuerzos |

Las naves, los aviones y las armas fijas también cambian un poco: el Directorio tira el obús más seguido, la Comuna tiene el antiaéreo más rápido, y el Reino Celeste manda en el aire: el Relámpago Illapa corre, dobla y aguanta más que cualquier otro avión, vuelve antes, y sus pilotos salen primero a bajar a los del enemigo. En 72 batallas de bots de prueba derribó 88 aviones y perdió 9 en duelo; desde tierra cae como cualquiera. En la guerra mundial su aviación cuesta 1 de industria y 1 de combustible menos, y pesa más en las batallas delegadas.

### Armas de cada facción

Las armas de mano no son las mismas con otra pintura: cada facción tira a su manera, según cómo las describe el mod. Vale igual para vos y para los bots. El lanzacohetes y las armas fijas no cambian.

| Facción | Arma | Qué hace | Qué paga |
| --- | --- | --- | --- |
| Imperio | Espinas | Quedan clavadas y siguen lastimando casi tres segundos; se oyen menos | El impacto pega menos y viaja más lento |
| Comuna | Tiro corregido | Cada acierto seguido cierra la dispersión, y el que lo recibe queda marcado | Pega un poco menos |
| Roma | Pilum | Frena al que lo recibe | Tira más lento y patea |
| Unión | Arma de riel | Llega derecho y en el acto, y atraviesa a uno para pegarle al de atrás | Pega algo menos |
| Reino Celeste | Pulsos de sol | No pierde fuerza con la distancia, casi no patea y se carga sola | De noche o bajo techo se carga despacio, y el humo la apaga |
| Directorio | Caudal | Mientras no soltás, tira cada vez más rápido y más junto | Arranca lento |
| Alta Mar | Bala que pica | Pica en hormigón y chapa y sigue hacia el enemigo cercano | En tierra o pasto casi no pica |
| Pueblos Africanos | Cargadores encintados | Una recarga de cada dos tarda menos de la mitad | Nada especial de cerca ni de lejos |
| Shogunato | Primer corte | El primer tiro después de una pausa sale derecho y pega mucho más | Los que siguen pegan menos |
| Albión | Remaches | Al que le dan apunta mal por unos segundos; contra chapa liviana pegan el doble | Tira más lento |
| Tierras Sin Ley | Caños y chatarra | Terribles de cerca | Flojas de lejos, y se traban |
| Amazonia del Coronel | Cañón envuelto | Se oye recién de cerca y no deja trazadora | Se traba |
| Eurasia de los Atamanes | Cartucho de depósito | Hay tiros que pegan como un cañón | Hay tiros que no hacen nada, y se traba |
| El Néyed | Mira importada | Apunta mejor que ninguna | Lleva menos munición |
| Principados del Raj | Pólvora de fiesta | El estruendo agacha a cualquiera | Se traba |

Se reconocen de lejos por el color de la trazadora y por el sonido. El Estimulante del asalto también saca las espinas, el pilum y la mira rota. La ficha de cada arma, en la armería, dice cómo tira.

### Armas especiales y drones

Cada facción tiene un arma especial y un dron que no se eligen: **bajan en cajones** cerca del frente de cada bando, pocos por batalla. La luz ámbar es un arma; la celeste, un dron. Son del primero que llega, también si es del otro bando. Nadie puede tener más de dos armas y dos drones por bando a la vez, y lo que nadie agarra desaparece al rato.

- El arma va en la ranura 3 y no se recarga: cuando se termina, se termina. El que la lleva **la suelta al caer** con lo que le quedaba, así que se la podés sacar a un enemigo, y el enemigo a vos.
- Los bots las van a buscar y las usan. Si andás cerca de un cajón de los tuyos, te lo dejan un rato.
- En la armería, en «En el campo», están las dos de tu facción para mirarlas de cerca.

| Facción | Arma especial | Qué hace |
| --- | --- | --- |
| Imperio | Lanzallamas Ceibo | Savia prendida: quema al que toca y deja el piso ardiendo |
| Comuna | Lanzaenjambre Asamblea | Fija hasta ocho enemigos y les manda ocho cohetitos que caen de arriba |
| Roma | Fulminata | Un rayo que salta de uno a otro y apaga vehículos y drones |
| Unión | Rotativa Superávit | Seis caños: tarda en arrancar y después no para, hasta que se calienta |
| Reino Celeste | Intihuatana | Rayo de sol que calienta: cuanto más lo sostenés en el mismo lugar, más corta |
| Directorio | Ariete Pojia | Agua a presión: voltea, apaga fuegos y deja barro. Hacia el piso, te hace saltar |
| Alta Mar | Arpón de Cabrestante | Trae al enemigo hasta vos, o te lleva a vos hasta la pared |
| Pueblos Africanos | Nyati | Dos misiles que se abren y se cierran en pinza sobre los costados del blanco |
| Shogunato | Katana de Vibración | Tajo, estocada larga y guardia que para balas; corta chapa |
| Albión | Ballesta de Vagón | Clavos de vía en silencio: atraviesan, y se pueden juntar |
| Tierras Sin Ley | Electroimán de Desguace | Le saca el arma al enemigo, junta chatarra y la devuelve de un tiro |
| Amazonia del Coronel | Dona Fátima | Motosierra: corta gente, chapa y orugas |
| Eurasia de los Atamanes | Cañón del Desolador | Radiación: atraviesa paredes y deja los tanques vacíos y enteros |
| El Néyed | Motor del Espejismo | Proyecta soldados de luz que corren, distraen y encandilan al reventar |
| Principados del Raj | Lanzador Chakra | Un disco que corta a la ida, corta a la vuelta y se ataja |

**El dron** vuela solo y te sigue. V le cambia la tarea; dejándola apretada, lo mandás a un lugar o contra un enemigo.

- **Explorar:** va adelante y marca a los enemigos que ve, para todo el bando.
- **Atacar:** le tira al que tengas en la mira, o al más cercano.
- **Cuidar:** da vueltas alrededor tuyo, baja granadas y cohetes en el aire y le tira al que te tira.

Se lo puede bajar a tiros, y los pulsos lo dejan tonto un rato. Si caés, te espera donde está hasta que vuelvas. Cada facción tiene el suyo:

| Facción | Dron | En qué se distingue |
| --- | --- | --- |
| Imperio | Torito | Se cura solo si nadie le pega |
| Comuna | Relé | Son tres; hay que bajarlos de a uno |
| Roma | Umbo | Un escudo que vuela: de frente ataja balas |
| Unión | Cadete | El más rápido y el que tira más seguido, pero frágil |
| Reino Celeste | Cóndor de montaña | Vuela alto y callado: descubre mucho más lejos |
| Directorio | Tongxin | Lo que marca queda marcado mucho más tiempo |
| Alta Mar | Pardela | No se queda quieta; cada tanto trae munición |
| Pueblos Africanos | Ndege | Si lo bajan, al rato llega otro |
| Shogunato | Orizuru | Suelda los vehículos del bando que tenga cerca |
| Albión | Frailecillo | A cuerda: aguanta mucho y no lo apagan los pulsos |
| Tierras Sin Ley | El Ventilador | El que más aguanta; larga humo |
| Amazonia del Coronel | Carapanã | Se lo descubre tarde, y pica con veneno |
| Eurasia de los Atamanes | Igrushka | No tira: suelta granadas desde arriba |
| El Néyed | Sacre | Un halcón que se tira en picada |
| Principados del Raj | Nazar | Los enemigos que lo ven le tiran primero a él |

### El comandante de cada bando

Cuando decide la máquina, cada bando tiene quien lo mande. Sabe solamente lo que su gente ve: lo que deja de verse lo recuerda un rato y después lo supone. Cada par de segundos mira los puntos, elige un objetivo principal, manda a cada lado los escuadrones que hacen falta y corrige.

- **Elige bien dónde.** Evita los puntos llenos de gente y va a los flojos. Si un ataque no sale, prueba en otro lado.
- **No duda.** Cambiar de objetivo le cuesta, así los escuadrones no andan yendo y viniendo. Los tanques, los exploradores y las naves eligen por su cuenta adónde ir.
- **Defiende lo que peligra.** Si se están juntando cerca de un punto propio, manda gente antes de perderlo.
- **Guarda lo pesado.** La artillería y la orden del general esperan al ataque, salvo que la batalla se esté terminando.
- **Te busca.** Si matás a muchos sin caer, te mandan un escuadrón por medio minuto y sale «Te están buscando».
- **Puede faltar.** Si el que manda es un general o un caudillo y cae, su bando pelea 24 segundos sin plan.

En tu bando el comandante habla por radio de vez en cuando, y en el mapa de mando se ve el plan, con flechas y un anillo dorado en el objetivo. Los escuadrones a los que les diste una orden no le hacen caso. En el sabotaje y en las capitales mandan las reglas de cada modo.

Cada facción manda a su manera: la Legión junta a todos y entra por un solo lado, el Imperio rodea, la Unión va a lo barato y esquiva la pelea pareja, los Pueblos Africanos atacan varios puntos a la vez, la Horda se tira de cabeza. La especialidad del general también cambia algo. En recluta el comandante rival piensa más lento y ve menos.

## Controles

| Tecla | Acción |
| --- | --- |
| WASD, Shift, C, Espacio | moverse, correr, agacharse, saltar |
| Mouse, clic derecho | disparar, apuntar |
| R, 1, 2, 3 o rueda | recargar, cambiar de arma (3 es el arma especial) |
| G, H, Q | equipo (granada, mina o carga), granada de humo, habilidad de la clase |
| Z | orden al escuadrón según lo que mirás; mantenida, rueda de órdenes |
| Mantener E, F | levantar a un herido, golpe cuerpo a cuerpo |
| M | mapa de mando: órdenes a todas tus unidades |
| N | la orden del general; las que se apuntan, mantener, mirar al suelo y soltar |
| T | cambiar de munición, a pie o en un vehículo |
| B | automático, ráfaga o tiro a tiro, en las armas que lo permiten |
| 1 a 4 en un vehículo | cambiar de puesto |
| E | subir o bajar de un vehículo, un avión o un arma fija; agarrar un cajón o un arma del piso |
| V a pie; mantenida | cambiarle la tarea al dron; mandarlo a donde mirás |
| V en un vehículo | cambiar la cámara |
| Espacio y C en la nave | subir y bajar |
| Avión: mouse, W y S, A y D | dirigir el morro, acelerador, ladear |
| Avión: clic, clic derecho | cañones, bombas o misiles |
| Avión: R | volver a la pista y aterrizar solo para recargar; otra vez R, seguir volando |
| Obús: mouse o W y S, clic derecho | rumbo y alcance, ver el blanco desde arriba |
| Sabotaje: E, mantener E, B | agarrar la carga; armarla, desarmarla o devolverla; soltarla |
| Tab, Esc, F3 | marcador, pausa (también al desplegar), cuadros por segundo con la resolución y la placa |

## Interfaz

- El juego está pensado para computadora. Los controles táctiles que había siguen andando, pero ya no se trabajan.
- Todo mide en `rem` y el `rem` crece con el alto de la pantalla, así que se lee igual en 1280×720 que en 4K. Las marcas que se dibujan sobre la escena usan la misma escala.
- Cada color significa una sola cosa. El de tu facción marca lo elegido y el botón principal. El dorado es lo tuyo: escuadrón, objetivos, novedades. El rojo es peligro. Lo demás es neutro.
- Tu bando va siempre a la izquierda: refuerzos, sistema propio y bestia.
- Los puntos son hexágonos en todos lados: arriba, en el minimapa, en el mapa de despliegue y sobre la escena.
- La tipografía es Saira, incluida en `src/hud/fuentes/` (licencia OFL). El juego no pide nada a otros sitios.
- Los retratos, las fotos de los mapas y la portada (`public/arte/`) salen del mismo juego, con lo que hay en `tools/arte/`. Si cambia el modelo de un soldado, hay que volver a sacarlos.

## Rendimiento

En un navegador lo que frena casi nunca es la placa: es la cantidad de órdenes que recibe y, sobre todo, **compilar sombreadores en plena partida**. En Windows, Chrome pasa cada uno por Direct3D y puede tardar décimas de segundo.

- **La cantidad de luces no cambia nunca.** Es parte de la clave de todos los sombreadores: si una luz se prende o se apaga con `visible`, se recompilan todos los materiales. Una luz que no se usa queda en intensidad cero (`_cullLights` en `src/render/index.js`, `src/fx/lights.js`). Cuando las luces lejanas se apagaban, un minuto de batalla compilaba 113 programas; ahora, menos de diez.
- **Todo compilado antes de entrar.** Con la pantalla de carga puesta, `calienta()` compila los materiales de la batalla, sube las texturas y dibuja un cuadro sin descartar nada. Lo compilado se conserva al cambiar de mapa.
- **Menos dibujos.** En las pasadas de profundidad el mapa va en una sola malla por sector (`hondos` en `src/battle/kit.js`), los materiales con poca geometría van en una sola malla (`juntas`), las sombras lejanas se redibujan cada dos o cuatro cuadros (`src/render/csm.js`) y los huesos de cada soldado se suben una vez por cuadro.

- **Niveles.** Mínimos, Bajos, Medios, Altos y Máximos (`src/core/config.js`). Al entrar se elige uno según la placa; las integradas arrancan en Bajos.
- **Tope de píxeles.** Cada nivel, menos Máximos, dibuja como mucho `topePx` píxeles, así una pantalla 4K no multiplica el trabajo.
- **No pintar lo que no se ve.** Antes del color, `HonduraPrevia` (`src/render/subida.js`) copia la hondura ya calculada, y las superficies tapadas se descartan sin sombrear. Las luces en intensidad cero no se calculan, y las texturas de grano no se leen donde ya no se notan. En Medios, el sombreado de contacto se calcula a media resolución y se lleva a la entera respetando los bordes, y el filtrado fuerte queda solo en el color de las texturas. Medido por software desde los ojos del soldado, el dibujo entero baja un 35 % dentro de la fortaleza y en Punta Arenas, y entre 16 y 25 % en campo abierto.
- **Ajuste solo.** Si el navegador deja medir la placa, `_perf` en `src/hud/index.js` busca que termine cada cuadro en unos 13 ms: baja la resolución lo justo, sin pasar de tres cuartos salvo que ni así alcance, y la vuelve a subir cuando sobra. Si no se puede medir, baja cuando no se llega a unos 45 cuadros por segundo, y si bajarla no acorta el cuadro vuelve a la resolución entera: achicar la imagen ahí solo la deja borrosa.
- **F3.** Cuadros por segundo, resolución, placa y nivel de sonido; abajo, en qué se va el cuadro: lógica del juego, armado del dibujo, y la placa por etapa (`src/render/medidor.js`), más la cantidad de dibujos y de programas compilados.
- **Máquina de referencia.** Core i5-7400 (4 núcleos, 4 hilos), GeForce GTX 1660 de 6 GB, 32 GB de RAM, monitor 1080p a 60 Hz, Windows 10 y Chrome. Ahí el juego arranca en Medios.
- **Sonido.** En Mínimos y Bajos los sonidos se ubican con un paneo simple en vez de HRTF. Dos veces por segundo el juego se fija si de verdad sale sonido (`_vigila` en `src/audio/index.js`): si el dispositivo se traba, el contexto no vuelve o se piden sonidos y no sale nada, arma todo de nuevo. El otro modo de quedar mudo era más disimulado: en pleno combate el hilo de audio no llegaba a calcular todo, y Chrome entregaba huecos aunque el reloj siguiera andando y la mezcla tuviera nivel. Por eso las posiciones y los filtros se mueven a paso de bloque (`aBloques` en `src/audio/dsp.js`), los sonidos ubicados en el espacio van en un canal, hay hasta 24 a la vez y el colchón es de 40 ms. Si igual aparecen huecos (`playbackStats`), el juego baja escalones (`_alivia`) y F3 los muestra. El fondo (viento, lluvia, ciudad) no pasa por la reverberación: un ruido parejo se acumulaba en la cola y tapaba los disparos. En Opciones, Ambiente regula cuánto se oye.
- **Sin placa.** Si el navegador dibuja por software, la pantalla de entrada lo dice y explica cómo prender la aceleración de gráficos.

## Qué sale del lore y qué es inventado

Del mod (`../spec/`) salen los dos países, los umbrales de Bioacero (5, 10 y 15) y la mecánica de Poder de Cómputo con su saturación. La guerra entre ambos por Magallanes, la conquista de Los Ángeles, los mapas, los nombres de armas y vehículos y los nombres de los puntos son inventados para el juego. De los sesenta generales, el nombre y el retrato son del mod; la historia también, menos la de quince que en el mod solo tenían rasgos, y sus órdenes en batalla son inventadas.

## Código

- `src/battle/`: mapas, terreno, navegación, soldados, vehículos, bots y reglas.
- `src/battle/bots.js`: a quién mira cada bot y cuándo tira; manejo de tanques, exploradores y naves.
- `src/battle/escuadron.js`: órdenes, formación, heridos y golpe. `src/hud/escuadron.js`: panel, rueda y marcas.
- `src/battle/ejercito.js`: qué da cada unidad en la batalla, qué se pierde y la probabilidad de ganar; sin nada de pantalla. `src/hud/ejercito.js`: el armado en el menú.
- `src/battle/comandante.js`: lo que ve, elige y reparte el comandante de cada bando. `src/facciones/comandantes.js`: la manera de mandar de cada facción y lo que dice por radio, solo datos.
- `src/battle/mando.js`: repuestos, andanadas de los dos bandos y órdenes a grupos. `src/hud/mando.js`: el mapa de mando.
- `src/carrera/reglas.js`: el modo carrera (niveles, revanchas, grados, plata, precios, encargos), sin nada de pantalla. `src/carrera/misiones.js`: las doce misiones, solo datos. `src/hud/carrera.js`: mapa, almacén, tu gente y legajo.
- `src/battle/mision.js`: órdenes paso por paso (tomar, volar, aguantar, romper, cazar), caídos que se revisan y refuerzos en paracaídas. `src/hud/mision.js`: el reloj y las marcas.
- `src/battle/entrada.js`: las entradas en cinemática. `src/battle/transportes.js`: el camión, el blindado, la lancha, la nave y el carguero.
- `src/battle/caza.js`: la persecución de la fortaleza. `src/battle/salar.js`: el salar que corre, el casco y el portón. `src/hud/caza.js`: su HUD. La fortaleza no se mueve: se mueve el desierto, en tramos que se reciclan, y los autos se manejan respecto de ella.
- `src/mundo/reglas.js`: la guerra mundial entera (economía, órdenes, pactos, rivales), sin nada de pantalla. `src/mundo/ejercitos.js`: ejércitos, guarniciones y bases, y cómo se pasan a estas reglas las guerras guardadas de antes. `src/mundo/mapa.js`: los 64 territorios, generado con `tools/mundo/partir.py` a partir del mapa del mod. `src/hud/mundo.js`: el mapa, las hojas y los partes.
- `src/battle/arsenal.js`: rangos, armas, accesorios, equipo y mejoras, con sus números; sin nada de pantalla. `src/hud/armeria.js`: la pantalla, las insignias y el aviso de ascenso.
- `src/battle/equipo.js`: qué hacen las granadas incendiarias y de pulso, las minas, la carga adhesiva y el misil guiado.
- `src/weapons/taller.js`: arma las variantes y los accesorios deformando las seis armas de base.
- `src/battle/tactica.js`: cubrirse y asomarse, caminar sin trabarse, habilidades de clase, esquivar vehículos.
- `src/battle/nav.js`: caminos por mapa de distancias, con dos rodeos por punto y qué celdas dan cobertura.
- `src/battle/maps.js` y `terrenos.js`: los mapas. `obras.js` tiene las construcciones de los cuatro terrenos nuevos y `cielos.js` las horas y climas.
- `src/battle/cuartel.js`: el edificio y las defensas con los que arranca el que defiende, según el nivel de su base, y dónde entran.
- `src/battle/fortificaciones.js`: trincheras (cavadas en el terreno) y búnkeres, y dónde se ubican.
- `src/battle/puestos.js`: puestos de los vehículos, torretas de los artilleros y sus bots.
- `src/battle/blindaje.js`: en qué placa pega cada tiro, rebotes, averías y sus efectos. Todo el daño a un vehículo pasa por `golpear`. `src/facciones/unidades.js`: en qué se aparta cada facción del vehículo y del soldado comunes, solo datos.
- `src/facciones/armas.js`: cómo tira cada facción (rasgo, números, color y timbre), solo datos. `src/battle/rasgos.js`: qué le pasa al que recibe y las balas que pican.
- `src/especiales/`: las armas especiales y los drones. `index.js`: cajones, quién agarra qué y el arma en la mano; `armas/<sigla>.js`: qué hace cada una, para el jugador y los bots; `formas/<sigla>.js`: medidas y piezas que se mueven de cada modelo; `dron.js`: el dron; `ayuda.js`, `cintas.js` y `bucles.js`: apuntar, empujar, aturdir, rayos, cables y sonidos sostenidos. Los `index.js` de `armas/` y `formas/` los genera `tools/especiales.mjs`. `src/hud/especiales.js`: panel del dron, avisos y miras. `src/audio/especiales.js`: sus sonidos.
- `src/battle/municion.js`: munición de vehículos, humo, racimo y fuego. La de infantería está en `src/weapons/defs.js`.
- `src/battle/fijas.js`: armas fijas, dónde se ubican en cada mapa y cómo las usan los bots. El ojo del que las usa es `mira`, en la ficha de cada facción: va colgado del cañón, a la altura justa para que ni el escudo ni la rueda de puntería tapen el centro de la pantalla en todo el recorrido.
- `src/battle/bestias.js`: las diez bestias: llegada, tiro, paracaidistas, brigada y bots. `src/facciones/bestias.js`: sus números y textos. `src/hud/bestias.js`: barras, avisos y marcas.
- `src/battle/fortaleza.js`: el plano de la fortaleza, sala por sala. `src/facciones/fortalezas.js`: qué cambia en la de cada facción. `src/battle/interior.js`: su luz, puertas, carteles y casco.
- `src/battle/estilos/<sigla>.js`: con qué está hecha por dentro cada una (materiales, muros, columnas, muebles); `formas.js` y `paneles.js` son las formas y los dibujos que comparten. `nucleos.js`: lo que se mueve en el foso y en el segundo sitio. `manas.js`: la maña de cada casa. `src/audio/casas.js`: su alarma, su núcleo y lo que se oye por los pasillos.
- `src/facciones/`: una ficha por facción con sus colores, nombres, voces, armas, vehículos, sistema propio y qué hueso mueve cada cosa. `index.js` arma la pareja que pelea (oeste y este) y el juego carga sólo los modelos de esas dos. `ANA.js` es el nombre que tienen en el mapa todas las tierras libres juntas; `ZWE`, `ZWI`, `ZWM`, `ZWB` y `ZAN` son los cinco pueblos (`libre: true`), y `caudillos.js` dice de quién es cada tierra y quién la defiende. Una ficha puede tomar prestadas piezas de otra sigla (`presta`) y teñirlas (`tinte`): así comparten las armas `GEN` y las aeronaves `COM`. `derivar.js` arma una ficha a partir de otra: si trae sus propias `piezas`, usa sus propios modelos.
- `src/battle/caudillos.js`: quién es el caudillo, su estandarte, lo que les da a los suyos y qué pasa cuando cae. `src/hud/caudillos.js`: su cara, su vida y sus marcas.
- `src/facciones/generales.js`: los sesenta generales, sus especialidades, órdenes y rasgos, solo datos. `src/mundo/generales.js`: su carrera (puestos, viajes, ascensos, heridas, prisioneros) y cómo los usan los rivales. `src/battle/generales.js`: las doce órdenes y cuándo las da la computadora; el cuerpo en el campo lo lleva `caudillos.js`. `src/hud/generales.js`: la orden en pantalla. `src/hud/estadomayor.js`: la hoja, el legajo y lo que aparece en las demás hojas de la guerra mundial.
- `src/battle/sabotaje.js`: reglas del modo, órdenes a los bots y escena del final. `src/hud/sabotaje.js`: reloj, marcas y plano.
- `src/facciones/capitales.js`: qué se pelea en cada capital, su final y su defensa, solo datos. `src/battle/capital.js`: las reglas de la toma, las órdenes a los bots y el cierre. `src/hud/capital.js`: reloj, marcas y avisos.
- `src/battle/capitales/<ciudad>.js`: el mapa de cada capital. `urbe.js` arma cuadras, fachadas, veredas y autos; `piezas.js`, el mobiliario; `mundo.js` pone el monumento, los edificios del fondo y los letreros; `final.js` anima lo que se opera y cada monumento.
- `src/battle/aviones.js`: despegue, vuelo, aterrizaje, recarga, bombas, misiles y pilotos.
- `src/battle/pista.js`: aeródromos: dónde va cada pista, y su hangar, torre, manga de viento y luces.
- `src/battle/efectos.js`: fogonazos, humo, vainas y sonidos de las armas pesadas.
- `src/fx/explosions.js`: explosiones según el arma (granada, cohete, obús, bomba, vehículo, avión) y el piso (tierra, nieve, agua, metal, piedra).
- `src/audio/`: todos los sonidos se sintetizan en el momento, no hay archivos de audio. `pesadas.js` y `weapons.js` tienen los de las armas.
- `src/hud/`: toda la interfaz. `index.js` es el HUD de combate y el paso de una pantalla a otra; `menu.js`, el menú, las opciones y la carga; `pantallas.js`, despliegue, marcador, pausa y final; `iconos.js`, los íconos; `util.js`, lo que comparten; `style.css`, los colores y medidas. Cada archivo se mezcla en la misma clase, y si dos usan el mismo nombre de método el juego avisa al arrancar.
- `src/battle/soldiers.js`: los dos bandos comparten esqueleto y toda la animación sale por código: pisadas con cinemática inversa, inercia, rodilla en tierra, recarga con cargador suelto, granada, sacudón al recibir un tiro, faldones con resorte.
- `src/battle/muneco.js`: cuerpo que cae al morir (15 puntos unidos por varillas), empujado por el tiro o la explosión. Es solo visual.
- `src/battle/modelos.js`: lee los modelos de `public/modelos/` y los pone en escena.
- `src/weapons/models.js`: las seis armas de cada bando y dónde van las manos, el cargador y la mira. `PROPIO` guarda lo que cambia de lugar en el fusil y la ametralladora de cada facción (el cargador de la Lenga-31 va detrás de la empuñadura, por ejemplo) y tiene que coincidir con `NODOS` en `tools/modelos/fusiles_<sigla>.py`. `porArriba` es para el cargador que va acostado encima: la mano lo agarra del borde y lo pone desde arriba.
- `tools/modelos/`: con qué se hacen los modelos (ver abajo). `tools/arte/`: retratos (`retratos.cjs` y `recortar.py`), fotos de los mapas y portada (`mapas.cjs` y `achicar.py`).
- El resto (`core`, `render`, `sky`, `physics`, `player`, `weapons`, `fx`, `audio`, `materials`) es el motor de [Claude-of-Duty](https://github.com/mshumer/Claude-of-Duty), de mshumer, con cambios. Licencia MIT, en `LICENSE-claude-of-duty`.

## Lo que sigue

`plan/guerra.html` es el plan de la guerra mundial por turnos con las diez facciones: se abre en el navegador y trae un simulador de cómo las fuerzas del mapa arman la batalla. `plan/tecnico.md` dice qué hay que tocar en el código.

## Modelos

Las unidades son las del mod, en versión sin reducir y con sus texturas horneadas:

| En el juego | Pieza del mod |
| --- | --- |
| Infantería del Imperio | modelada de cero sobre la estética de `EFE_infanteria` y `EFE_montana` (`efe_infantes.py`) |
| Yaguareté, Ñandú, Cóndor | `EFE_tanque_medio`, `EFE_motorizada`, `EFE_caza` |
| Tractor T-90 Comunal, Centinela, Vector | `ASC_tanque_medio`, `ASC_centinela`, `ASC_apoyo_cercano` |
| Carancho, Saeta | `EFE_apoyo_cercano`, `ASC_caza` |
| Legionario, Cursus, Aquila, Fulmen | `NRE_tanque_medio`, `NRE_motorizada`, `NRE_apoyo_cercano`, `NRE_caza` |
| Dividendo, Cobrador, Bono, Mercado Negro | `FCU_tanque_medio`, `FCU_motorizada`, `FCU_apoyo_cercano`, `FCU_caza` |
| Kabuto, Kitsune, Tonbo, Hayabusa | `ZJP_tanque_medio`, `ZJP_blindado_ligero`, `ZJP_apoyo_cercano`, `ZJP_caza` |
| Rumi Ñahui, Chasqui, Kuntur, Relámpago Illapa | `NAS_mecanizada`, `NAS_motorizada`, `NAS_apoyo_cercano`, `NAS_caza` |
| Represa, Compuerta, Grulla, Garza | `SHD_tanque_medio`, `SHD_tanque_ligero`, `SHD_apoyo_cercano`, `SHD_caza` |
| Rompeolas, Cangrejo, Albatros, Fragata | `HSN_mecanizada`, `HSN_motorizada`, `HSN_apoyo_cercano`, `HSN_caza` |
| Kifaru, Duma, Tai, Mwewe | `APF_tanque_medio`, `APF_motorizada`, `APF_caza`, `APF_apoyo_cercano` |
| Yunque, Carbonero, Cernícalo, Tormenta | `ZAL_tanque_ligero`, `ZAL_blindado_ligero`, `ZAL_caza`, `ZAL_apoyo_cercano` |
| Contratistas de la Unión | modelados de cero sobre `FCU_infanteria`, `FCU_marina` y `FCU_montana` (`fcu_contratistas.py`) |
| Samuráis del Shogunato | modelados de cero sobre `ZJP_infanteria` y `ZJP_montana` (`zjp_samurais.py`) |
| Yanakuna del Reino Celeste | modelados de cero sobre `NAS_infanteria`, `NAS_marina` y `NAS_montana` (`nas_yanakuna.py`) |
| Autómatas del Directorio | modelados de cero sobre `SHD_infanteria`, `SHD_marina` y `SHD_montana` (`shd_caudales.py`) |
| Marinería de Alta Mar | modelada de cero sobre `HSN_infanteria`, `HSN_marina` y `HSN_montana` (`hsn_marineros.py`) |
| Milicia de los Pueblos Africanos | modelada de cero sobre `APF_infanteria` y `APF_marina` (`apf_federados.py`) |
| Brigadas obreras de Albión | modeladas de cero sobre `ZAL_infanteria`, `ZAL_marina`, `ZAL_montana` y la gorra de la enciclopedia (`zal_obreros.py`) |
| Legionarios de Roma | modelados de cero sobre `NRE_infanteria` y `NRE_montana` (`nre_legionarios.py`) |
| Reaktor, Orda 08, Baba Yagá, Sokol | `ZWE_tanque_medio`, `ZWE_motorizada`, `ZWE_apoyo_cercano`, `ZWE_caza` |
| Hathi, Mototaxi artillado, Garuda, Vayu | `ZWI_tanque_medio`, `ZWI_motorizada`, `ZWI_apoyo_cercano`, `ZWI_caza` |
| Pozo Negro, Yamal | `ZWM_tanque_medio`, `ZWM_motorizada` |
| Mapinguari, Bugre | `ZWB_tanque_medio`, `ZWB_movil` |
| Tres en Uno, Technical | `ANARQUIA_tanque_chatarra`, `ANARQUIA_technical` |
| Aeronaves compradas (las usan tres pueblos libres) | `COMUN_apoyo_cercano`, `COMUN_caza` |
| Gente de los pueblos libres | modelada de cero sobre las infanterías del mod, con las piezas de `gente.py` (`zwe_atamanes.py`, `zwi_raj.py`, `zwm_neyed.py`, `zwb_amazonia.py`, `zan_sinley.py`) |
| Armas de los pueblos libres | nuevas (`armas_gen.py` y `fijas_gen.py`) |
| Retratos de los caudillos y los generales | los del mod, `assets/<sigla>/leaders/` |
| Oficiales de las diez facciones | un soldado propio de cada una con piezas nuevas encima: gorra o casco, charreteras, capa, insignias (`generales.py`) |
| Máscaras, caretas y visores | nuevos (`mascaras.py` y las funciones `cab_*` de cada módulo). Regla de la casa: a ningún soldado ni oficial se le ve la cara. Debajo va siempre un pasamontañas (`tapada`) y encima algo que cubra los ojos. Albión usa careta de tanquista con cota, lona con manguera y cobre con lentes de relojero; los Pueblos Africanos, visor dorado, bronce acanalado, velo turquesa y velo de cuentas; las Tierras Sin Ley, chapa, pañuelo, goma con cresta y arpillera cosida; los Atamanes, acero de la estepa, bashlyk y antiparras de nieve; el Raj, escamas doradas, laca de tigre y cota cerrada; el Néyed, pañuelo, respirador de arena y lentes; la Amazonia, malla de motosierrista, respirador, careta de soldador y la boca del yaguareté |
| Fortalezas por afuera | `<sigla>_fortaleza`, las diez |
| Bestias | `EFE_gliptodonte`, `ASC_centinela_3`, `FCU_ala_de_obsidiana`, `HSN_leviatan`, `NAS_hijos_del_condor`, `SHD_dragon_del_canal`, `APF_kiboko`, `NRE_onagro`, `ZJP_mecha_3` |
| Brigada del Martillo | modelada de cero sobre las brigadas obreras (`zal_martillo.py`) |
| Armas especiales y drones | nuevos, según lo que cuenta el mod de cada facción (`especial.py` y un `especial_<sigla>.py` por facción) |
| Armas fijas | nuevas, con las formas de cada bando (`fijas.py` y un `fijas_<sigla>.py` por facción) |
| Autómatas de la Comuna | rehechos con más detalle a partir de `ASC_infanteria` y `ASC_marina` (`asc_automata.py`) |
| Armas y brazos en primera persona | nuevos, con las formas y colores de cada bando (`armas.py` y un `armas_<sigla>.py` por facción) |
| Fusil avanzado y ametralladora de cada facción | nuevos, a partir del fusil avanzado que dibuja el mod (`assets/<sigla>/weapons/`), cada uno con su silueta y su forma de cargar: Roma con funda de lorica y un tambor redondo como la parma, la Unión con rieles y celdas de energía, el Shogunato laqueado con el tambor de un taiko, el Reino Celeste con acumuladores en gradas, el Directorio con refrigeración por agua y un bidón, Alta Mar con un contenedor y dos botellas de buceo, los Pueblos Africanos con cargadores atados y una bolsa de cuero, y Albión con cerrojo y un plato que se carga por arriba (`fusiles.py`, materiales en `fusiles_mats.py` y un `fusiles_<sigla>.py` por facción). El mismo modelo va en la mano del jugador y, sin el detalle fino, en la de los soldados |

El tren de aterrizaje de las naves se agrega en el juego porque en el mod siempre vuelan. Los vehículos quemados del mapa usan los mismos modelos. Terreno, edificios, árboles y sonidos se generan por código:

- `src/battle/naturaleza.js`: lengas (bandera, altas y secas), matas, troncos caídos y rocas, con tres niveles de detalle por distancia.
- `src/battle/detalles.js`: terminaciones de los edificios (marcos, vidrios rotos, postigos, cornisas, chimeneas, tanques, escombros), contenedores, faro, pesquero y datacenter. Lo chico se apaga por distancia; no cambia la navegación de los bots.
- `src/render/recorte.js`: hace que la sombra y el prepaso recorten las hojas igual que la imagen.

En `public/modelos/` cada modelo tiene tres texturas (`_c`, `_n`, `_m`); `tools/build.mjs` las junta en un solo WebP en `dist/`, porque el sitio donde vive el juego admite 512 archivos.

Para rehacer `public/modelos/` hace falta el mod completo (rama `claude/youthful-carson-7d9r1t`) y Python con `bpy numpy pillow meshoptimizer`:

```bash
cd tools/modelos
python volcar_blend.py <mod> <volcado> ASC_tanque_medio ASC_centinela FCU_tanque_medio FCU_motorizada FCU_caza ZJP_tanque_medio ZJP_blindado_ligero ZJP_caza NAS_mecanizada NAS_motorizada NAS_apoyo_cercano NAS_caza SHD_tanque_medio SHD_tanque_ligero SHD_apoyo_cercano SHD_caza HSN_mecanizada HSN_motorizada HSN_apoyo_cercano HSN_caza APF_tanque_medio APF_kiboko APF_caza APF_apoyo_cercano ZAL_tanque_ligero ZAL_blindado_ligero ZAL_caza ZAL_apoyo_cercano ZWE_tanque_medio ZWE_motorizada ZWE_apoyo_cercano ZWE_caza ZWI_tanque_medio ZWI_motorizada ZWI_apoyo_cercano ZWI_caza ZWM_tanque_medio ZWM_motorizada ZWB_tanque_medio ZWB_movil ANARQUIA_tanque_chatarra ANARQUIA_technical COMUN_apoyo_cercano COMUN_caza
python hornear_shooter.py <mod> asc_automata <volcado>/ASC_automata 2048 4
python hornear_shooter.py <mod> efe_infantes <volcado>/EFE_infantes 2048 4
python hornear_shooter.py <mod> armas_efe <volcado>/EFE_armas 2048 4
python hornear_shooter.py <mod> armas_asc <volcado>/ASC_armas 2048 4
python hornear_shooter.py <mod> fijas_efe <volcado>/EFE_fijas 2048 4
python hornear_shooter.py <mod> fijas_asc <volcado>/ASC_fijas 2048 4
python hornear_shooter.py <mod> nre_legionarios <volcado>/NRE_legionarios 2048 4
python hornear_shooter.py <mod> armas_nre <volcado>/NRE_armas 2048 4
python hornear_shooter.py <mod> fijas_nre <volcado>/NRE_fijas 2048 4
python hornear_shooter.py <mod> fcu_contratistas <volcado>/FCU_contratistas 2048 4
python hornear_shooter.py <mod> armas_fcu <volcado>/FCU_armas 2048 4
python hornear_shooter.py <mod> fijas_fcu <volcado>/FCU_fijas 2048 4
python hornear_shooter.py <mod> zjp_samurais <volcado>/ZJP_samurais 2048 4
python hornear_shooter.py <mod> armas_zjp <volcado>/ZJP_armas 2048 4
python hornear_shooter.py <mod> fijas_zjp <volcado>/ZJP_fijas 2048 4
python hornear_shooter.py <mod> nas_yanakuna <volcado>/NAS_yanakuna 2048 4
python hornear_shooter.py <mod> armas_nas <volcado>/NAS_armas 2048 4
python hornear_shooter.py <mod> fijas_nas <volcado>/NAS_fijas 2048 4
python hornear_shooter.py <mod> shd_caudales <volcado>/SHD_caudales 2048 4
python hornear_shooter.py <mod> armas_shd <volcado>/SHD_armas 2048 4
python hornear_shooter.py <mod> fijas_shd <volcado>/SHD_fijas 2048 4
python hornear_shooter.py <mod> hsn_marineros <volcado>/HSN_marineros 2048 4
python hornear_shooter.py <mod> armas_hsn <volcado>/HSN_armas 2048 4
python hornear_shooter.py <mod> fijas_hsn <volcado>/HSN_fijas 2048 4
python hornear_shooter.py <mod> apf_federados <volcado>/APF_federados 2048 4
python hornear_shooter.py <mod> armas_apf <volcado>/APF_armas 2048 4
python hornear_shooter.py <mod> fijas_apf <volcado>/APF_fijas 2048 4
python hornear_shooter.py <mod> zal_obreros <volcado>/ZAL_obreros 2048 4
python hornear_shooter.py <mod> zal_martillo <volcado>/ZAL_martillo 2048 4
python hornear_shooter.py <mod> armas_zal <volcado>/ZAL_armas 2048 4
python hornear_shooter.py <mod> fijas_zal <volcado>/ZAL_fijas 2048 4
python hornear_shooter.py <mod> zwe_atamanes <volcado>/ZWE_atamanes 2048 4
python hornear_shooter.py <mod> zwi_raj <volcado>/ZWI_raj 2048 4
python hornear_shooter.py <mod> zwm_neyed <volcado>/ZWM_neyed 2048 4
python hornear_shooter.py <mod> zwb_amazonia <volcado>/ZWB_amazonia 2048 4
python hornear_shooter.py <mod> zan_sinley <volcado>/ZAN_sinley 2048 4
python hornear_shooter.py <mod> armas_gen <volcado>/GEN_armas 2048 4
python hornear_shooter.py <mod> fijas_gen <volcado>/GEN_fijas 2048 4
for f in APF ASC EFE FCU HSN NAS NRE SHD ZAL ZAN ZJP ZWB ZWE ZWI ZWM; do python hornear_shooter.py <mod> especial_${f,,} <volcado>/${f}_especial 1536 4; done
python convertir.py <mod> ../../public/modelos --volcado <volcado>
```

`lista.py` dice qué pieza usa cada unidad y cuántos triángulos lleva cada nivel de detalle.
En las cabezas, `convertir.py` deja enteras de cerca las piezas de menos de 3 cm (anillos de cota, cuentas, dientes pintados, escudos): si no, la poda se las lleva. El juego no dibuja las caras de atrás: una pieza plana dada vuelta se ve en el taller y no en la partida.

Algunas piezas del `.blend` vienen giradas un cuarto de vuelta respecto de la malla del mod. `convertir.py` lo detecta comparando dónde queda cada hueso y las endereza (avisa con «.blend girado»). Así venían el Carancho y la Saeta.

Parámetros de prueba en la URL: `?auto=1` arranca sin clic, `?map=estrecho|paso|punta|desierto|selva|estepa|puerto|fortaleza`, `?q=low|medium|high|ultra`.
