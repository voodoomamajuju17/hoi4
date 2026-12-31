# El agua

Mapas de costa, barcos para las diez y Alta Mar como la mejor en el mar. **En una frase: el mar es el otro frente. Con barcos se pesca, se cuida el cruce y se le tira a la costa; los pueblos y los Centros los sigue tomando la gente.**

**De dónde sale cada número.** `[M]` medido, en una copia aparte del juego: dice cuántas partidas o peleas. `[P]` papel. `[O]` a ojo, hasta que se pruebe. **El campo de El Estrecho ya está en el motor** (`?mapa=estrecho`), y desde la etapa 2 también el Astillero, el Pesquero, la pesca y el cruce: lo que dice «con el juego de verdad» o «como quedó hecho» sale de ahí. Los barcos armados también, desde las etapas 3 a 5: donde dice «con los barcos de verdad» es del juego; lo que no lo dice es de antes, con vehículos haciendo de barcos en campo llano y una flota simulada. En los precios, `c` es comida, `h` chatarra y `l` litio. Los guiones están en `simulador/agua/` (`plan`, `frente`, `camino` y `critico`, el de quien intentó romperlo).

**Las siete reglas, si se lee una sola parte:**
1. Hay un edificio nuevo, el **Astillero**. En un campo seco no aparece.
2. Con el primer Astillero, **toda tu tropa cruza el agua sola**, para siempre: clic del otro lado, y van.
3. A flote se va despacio y no se tira. Es un peaje, no una pared.
4. Cuatro barcos: **Pesquero, Escolta, Submarino y Crucero**. Los mismos y con los mismos números para las diez.
5. La Escolta le gana al Submarino, el Submarino al Crucero y el Crucero a la Escolta.
6. **Un barco no toma pueblos**: los vacía. Los toma el que pisa.
7. **Ningún barco llega al Centro con el que se arranca.** Uno nuevo, puesto al lado del agua, sí queda a tiro.

---

# 1. Los mapas

Dos para empezar. Los dos son costas, miden lo que la Estepa (630 m), tienen las bases en (±240, 0) y cinco pueblos en el orden de siempre, y son un espejo exacto, x → −x (0 celdas distintas [M]). Donde dice ±, hay uno de cada lado. Las distancias de El Estrecho son del mapa hecho [M: `pruebas/agua.mjs --medidas`]; las de Los Canales, del borrador [M: `plan/mide.mjs`]. Las cantidades, [O].

## El Estrecho: el agua es media partida

El mar entra por todo el norte: 34 % de agua. El sur es tierra entera, y de Centro a Centro se camina, 459 m.

- **La orilla.** Una caleta frente a cada base (z −76), después una punta con barranca que sale (±116, −125) y en el medio una bahía que baja hasta z −37, con un muelle viejo.
- **Las islas.** La del faro, al medio: centro (0, −190), de 76 × 58 m, donde entran el pueblo y algo para defenderlo. Un banco de arena delante de cada caleta, (±232, −128), de 108 × 22 m, que se puede pisar. Y de estorbo y reparo, peñones que no se pisan: (±96, −214) y (±160, −238).
- **Pueblos.** La granja y El puesto (±147, 117), **El faro** (0, −189), La estación (0, 129) y Las ruinas (0, 0), que quedan a 38 m de la bahía.
- **Para juntar.** En tierra, lo de la Estepa menos las vetas del norte, y las ruinas corridas a z 26. En el mar, de cada lado: cardumen (206, −96) y pecio (262, −96) en la caleta, naufragio (92, −164) y salmuera (52, −236) al lado del faro.
- **El cruce.** De la bahía al faro, 122 m de agua.

Cuatro pueblos se toman a pie. El quinto y casi la mitad del litio están en el mar.

**La caleta se puede cuidar, y en el borrador no se podía.** Ahí el cardumen y el pecio estaban a z −106 y los reparos muy afuera: de los 334 lugares de donde una Escolta le tiraba a un pesquero, 164 quedaban fuera del alcance de cualquier Astillero y 83 fuera de todo lo que se levanta en la playa [M]. En el mapa hecho se arrimaron los campos y el banco tapa por afuera: de unos 220 lugares, un solo Cañón bien puesto deja afuera 5 y un Astillero 60 [M, el peor de cinco semillas]. En Los Canales quedan 40 de 272: se arregla igual cuando se haga.

## Los Canales: sin Astillero no se llega

Dos costas y un canal de norte a sur: 33 % de agua. De una base a la otra no hay camino por tierra.

- **La orilla.** En |x| de 90 a 112. De cada lado entra una ría por el norte, que pasa por (±190, −110) y termina atrás de la base, en (±270, −103).
- **Las islas.** **La isla**, al medio, de 80 × 120 m, con lo mejor del mapa: el pueblo, las ruinas (±14, 26) y las vetas (±14, −30). Un faro al norte y otro al sur, (0, ±190), de 56 × 46 m. Y dos pares de reparo: (±52, −254) y (±50, 112).
- **Pueblos.** La granja y El puesto (±147, 117), El faro del norte (0, −189), El faro del sur (0, 189) y La isla (0, 0).
- **En el mar, de cada lado.** Cardumen (206, −106) y pecio (262, −102) en la ría, naufragio (68, −98) y una salmuera al lado de cada faro, (60, ±196).
- **El cruce.** De la costa a La isla, 53 m; de ahí a la otra costa, 53 más. A los faros, 93 y 80.

Cada uno tiene un pueblo a pie; los otros tres son del que cruza.

## Lo que se cumple en los dos, y va como prueba

| | El Estrecho, hecho | Los Canales, borrador |
|---|---|---|
| De donde anda un barco a la pared del Centro | 72 m | 74 m |
| Al borde de los fierros de casa | 42 m | 42 m |
| La boca de la caleta | 25 m | 22 m |
| De fondeadero a fondeadero | 557 m | 514 m, de muelle a muelle |
| Lugares para el Astillero, en casa | 44 | 15 |
| Parte de todo lo que se junta que está en el mar | 27 % | 27 % |

En El Estrecho, además, hay 14 lugares para un Astillero en la bahía, al lado de Las ruinas, y 23 en la isla del faro. El barco que más lejos tira llega a 54 m: al Centro del arranque le faltan 18.

**El tercero, después: El Delta.** Dos brazos de agua de 40 m con tres pasos a cada lado (z −108, 4 y 114). Siempre se cruza a pie, y el barco amenaza los puentes. El lago chico en el medio de la Estepa queda descartado: con 6 % de agua, nadie haría un barco.

---

# 2. Los barcos

| | Precio | Etapa | Tarda | Vida | Arma | Alcance | Paso | Lugares |
|---|---|---|---|---|---|---|---|---|
| **Pesquero** | 80 h | Campamento | 25 s | 260 | no | – | 7 | **0**, hasta cuatro |
| **Escolta** | 70 c 190 h (260) | Villa | 32 s | 520 | antiaéreo, 28 cada 0,5 s | 32 | 9 | 2 |
| **Submarino** | 60 c 160 h 80 l (300) | Ciudad | 36 s | 360 | torpedo, 170 cada 5 s; sólo a lo que está en el agua y al Astillero | 34 | 6 | 2 |
| **Crucero** | 90 c 300 h 150 l (540) | Ciudad | 50 s | 1.100 | explosivo, 120 cada 4,5 s, área 4 | 52, mínimo 16 | 5 | 3 |

En una línea cada uno: el Pesquero junta. La **Escolta** es rápida, baja Naves, descubre submarinos y caza al que cruza. El **Submarino** no se ve y hunde lo grande. El **Crucero** es lento y castiga la costa.

**Esconderse.** Al Submarino se lo ve entero si tiene a menos de 38 m una Escolta, una Nave o un Astillero del otro. Si no, sólo desde 12 m. **Y cada vez que ataca tiene 30 % de quedar descubierto, aunque no haya Escoltas cerca** (decidido por quien hace el juego; reemplaza a «se ve si tiró hace menos de 2,5 s»). La suerte sale del azar de la partida (`P.azar`), para que repita igual. Descubierto, queda a la vista 6 s `[O]`. **Hecho, escondido de verdad:** el otro no lo dibuja, no lo oye, no le sale en el radar y no lo puede elegir ni apuntar; el dueño lo ve a medias, y en una repetición se ve todo. La regla es general (`nucleo/escondite.js`; quién ve a cuántos metros, en `ESCONDE`, de `tablas.js`): un nido de tierra o un francotirador son un renglón más. Medido: 154 de 480 torpedos lo delataron, 32 % [M].

**Quién le gana a quién, con los barcos de verdad** [M: `node pruebas/rueda.mjs --medidas`, en agua abierta y con las reglas de hoy, o sea con la infantería 10 % más fuerte y el Antitanque común que no les tira a las Naves]. A igual plata; el número es la vida que le queda al que gana, en %:

| Barco contra barco | 1.600 por lado | con 540 | con 1.100 | con 2.400 |
|---|---|---|---|---|
| Escolta a Submarino | **52** (22 s) | 15 | 30 | 45 |
| Submarino a Crucero | **71** (16 s) | 87 | 81 | 79 |
| Crucero a Escolta | **62** (70 s) | 61 | 63 | 55 |
| Escolta a Nave | 76 | 86 | 86 | 82 |

La rueda gira para el mismo lado con cualquier plata. La Nave les gana a Submarinos y Cruceros sin perder nada (100 y 100). Desde la playa, 1.100 por lado (la vida que le queda a la tierra; con el menos, a los barcos):

| | contra Escoltas | contra Cruceros |
|---|---|---|
| Tanque | 100 | −100 |
| Antitanque | 41 | −100 |
| Artillería | −56 | 27 |
| Fusilero | −84 | −100 |
| Explorador | −100 | −100 |
| Dos Nidos | 100 | −100 |
| Dos Cañones | 100 | −100 (los voltea en 138 s) |
| Dos torres antiaéreas | 0 | −100 |
| Un Astillero | 100 | −100 |

Contra Submarinos el Astillero también gana (94), y nada de lo demás de tierra los ve ni ellos le tiran a la tierra. Lo que cambió respecto de la tabla vieja: el Antitanque aguanta más (28 a 41), y lo demás quedó donde estaba.

**La tabla de antes, con vehículos haciendo de barcos** [M: a igual plata, 1.600 por lado, 16 peleas por cruce]. El número es la vida que le queda al que gana, en %:

| Barco contra barco | | Con el aire | | Desde la playa, plantado a 14 m del agua [M: 1.100 por lado, 8 peleas] | |
|---|---|---|---|---|---|
| Escolta a Submarino | 48 | Escolta a Nave | 77 | Tanque a Escolta | 89 |
| Submarino a Crucero | 75 | Nave a Submarino | 100 | Antitanque a Escolta | 28 |
| Crucero a Escolta | 63 | Nave a Crucero | 100 | Artillería a Crucero | 38 |

Y al revés: la Escolta les gana a Fusileros (43) y a Artillería (64); el Crucero, a Antitanques y a Tanques (100), porque tira de más lejos. **Defensas**, por la misma plata: dos Nidos o dos Cañones frenan a las Escoltas; un Crucero voltea dos Cañones en 138 s, desde afuera.

**En criollo:** a la Escolta la para cualquier costa barata. Al Crucero, la Nave, el Submarino o la Artillería, que con el doble de plata de cada lado ya queda pareja (5). Y ninguna flota sirve sin Escoltas, que son los únicos barcos que bajan Naves.

**En las tablas** van un blindaje y un arma:

| Contra… | bala | perforante | cohete | explosivo | demoledor | antiaéreo | torpedo |
|---|---|---|---|---|---|---|---|
| `casco` (Crucero y Leviatán) | 10 | 90 | 100 | 130 | 110 | 8 | 140 |

Los otros tres barcos son livianos. El torpedo contra liviano, 55; contra el Astillero, 40; contra todo lo demás que está en tierra, nada.

**A flote se recibe la mitad de lo que ese mismo recibiría en tierra**, con cualquier arma. Es una regla y no una columna: la columna que había le hacía a un Tanque a flote ocho veces el daño de bala que en tierra (12 de cada 100, `tablas.js:26`, contra 100).

El mod trae dos más para las diez, acorazado y portadrones. Quedan para después: es la pregunta 3 de la parte 13.

---

# 3. El Astillero

150 h, 30 s, desde Campamento, 2.400 de vida, 4 × 4 celdas. **Entero en tierra y con un costado a 2 celdas o menos de agua navegable**, cerca de un Centro o de un pueblo propio, como cualquier edificio. Sin tope: se puede tener uno en casa y otro en el faro. Hace cinco cosas:

1. **Enseña a cruzar**, la primera vez que se termina uno.
2. **Bota los barcos.**
3. **Recibe la pesca.** Si aparece el enemigo, los pesqueros se meten adentro solos, como los obreros en el Centro.
4. **Arregla** los barcos quietos a 40 m o menos: 1,5 % por segundo, lo mismo que cura hoy un Centro [O].
5. **Tira, pero sólo a lo que está en el agua**: perforante, 70 cada 2 s, a 40 m. Uno solo echa a dos Escoltas; a un Crucero no lo paran ni dos [M]. A lo que está en tierra no le hace nada, porque si no sería la torre más barata del juego y sin tope: con 1.200 de cada lado, ocho Astilleros les ganaban a Fusileros (les quedaba 93 % de la vida), a Exploradores (99) y a Tanques (93) [M, 4 peleas por cruce].

**Como quedó hecho (etapa 2):** «un costado a 2 celdas o menos de agua navegable» son tres celdas seguidas de agua por donde pasa un barco chico, en línea con ese costado y a 2 celdas o menos (`MAR.orilla`, `MAR.frente`, a ojo: con una sola celda entraba en una punta de piedra donde el barco no sale). En casa hay 27 lugares válidos mirando cada 3 m [M, semilla 1]. Los barcos salen por la celda navegable más cercana al edificio. Hunde a un Pesquero (260 de vida) en 9 s o menos [M]. Los pesqueros guardados adentro no le suman fuerza.

En la orilla, además, lo de siempre: Nido, Cañón y Depósito, con sus topes. **Ningún otro edificio nuevo.** Si cae el Astillero, la tropa no se olvida de cruzar: perder el mar no encierra a nadie.

---

# 4. Qué se junta en el agua

Lo mismo que en tierra: comida, chatarra y litio. No hay recurso nuevo. El Pesquero va y viene solo, como un obrero: carga 20, a **0,45** por segundo. (Fue 0,6 en el papel y 0,53 hasta que la computadora aprendió a usar los barcos: con 0,53 el que va al mar ganaba 77 de 100 contra el que no va, y la meta es de 60 a 70. Lo medido, más abajo.)

| El Estrecho, de cada lado | Qué da | Cuánto tiene | Por minuto y Pesquero [M] |
|---|---|---|---|
| **Cardumen y pecio**, en la caleta | comida y chatarra | 700 y 700 | **21** |
| **Naufragio** | chatarra | 3.500 | 12 desde casa, **16 a 18 desde el faro** |
| **Salmuera** | litio | 3.000 | 8 desde casa, **16 desde el faro** |

[M]: cuatro pesqueros en ese campo, un minuto para llegar y cinco contados, tres semillas del mapa, con el Astillero en la caleta (−266, −71) (`node pruebas/mar.mjs --partes m --medidas`). El barco no va derecho: dobla, frena para arrimarse y descarga en el agua navegable más cercana al muelle, que en el faro queda a unos 25 m. Con 21 el Pesquero queda apenas arriba del obrero sin Depósito (20) y lejos del que lo tiene pegado (34).

**El faro es muelle desde la etapa 2**, y no desde la 3: el pueblo propio con agua navegable a 30 m o menos recibe la pesca (`MAR.atraca`; medido en 5 semillas, el faro tiene agua navegable a entre 22,9 y 25,5 m, y Las ruinas, el pueblo que le sigue, a 37,5: con 30 entra el faro y ninguno más).

Un obrero junta 20 por minuto desde el Centro y 34 con el Depósito pegado (`ECONOMIA.md`). Las cantidades son a ojo.

- **Por qué ir temprano.** Un Pesquero rinde entre un obrero con Depósito y uno sin, y **no ocupa lugar**: es crecer por encima del techo de 60. Por eso hay tope, cuatro.
- **Cuánto pesa.** Astillero y cuatro pesqueros, 470: vuelve en unos cinco minutos y medio [P, con los 21 medidos]. Los cuatro traen 84 por minuto; a los 7:00 todo lo demás trae unos 510 [P].
- **Por qué salir.** Lo de la caleta alcanza hasta cerca de los 22:00 [P]. Después hay que ir al medio.
- **El faro es muelle.** El que lo tiene descarga ahí: el naufragio le rinde casi la mitad más, y la salmuera el doble. Además da su litio, como todo pueblo.

**Cuánto cambia la partida.** El que pesca tranquilo contra uno que ni pesca ni lo molesta, en El Estrecho. Se busca que gane de 60 a 70 % [M: pesca simulada, 40 partidas cada vez, más o menos 15 puntos]:

| Pesqueros | Cada uno, por minuto | Gana |
|---|---|---|
| seis | 35 | 79 % |
| cuatro | 35 | 78 % |
| **cuatro** | **27** | **65 %** |

Son pocas partidas, así que es un indicio y no una certeza: bajar de seis a cuatro no movió nada, y que cada uno junte menos, sí. **La perilla es cuánto junta cada uno.**

**Con el juego de verdad, antes de los barcos de guerra** [M, etapa 2, con el ritmo en 0,53: la computadora que va al mar contra la misma computadora con `m.mar = 0`, que ni hace Astillero, ni pesca, ni cruza. El Estrecho, Normal contra Normal, sin leyes, 50 semillas jugadas de los dos lados: `node tools/cruces.mjs COMUN COMUN+mar=0 --mapa estrecho --siempre --n 100`]: la que va al mar **gana 65 de 100 (entre 55 y 74)**; 62 % de la izquierda y 68 % de la derecha. Está en la meta **con la perilla donde estaba: carga 20 y ritmo 0,53, sin tocar**. Las mismas 100, antes del último retoque a cómo cruza (pedía 2,5 veces lo de enfrente y no 3), habían dado 66 (entre 56 y 75); y 40, con una computadora menos afinada, 65 (entre 50 y 78). Lo que la pesca simulada no veía:

- **Pesa el faro tanto como la pesca.** La que ignora el agua no llega al faro si no es con Naves. La otra lo toma a pie a los 7:44 (mediana; en las 100) y lo tiene al final en 88. De sus 65 victorias, 16 son por los cinco pueblos; de las 35 de la otra, 3.
- **La pesca sola es poca**: 1.922 por partida (los 1.400 de la caleta y unos 500 de afuera), contra los 470 del Astillero y los cuatro, y un pesquero más que hay que reponer (se hacen 5,0 y hunden 1,2). Deja unos 1.400 en una partida de 32 minutos.
- **Ir a los 2:30 a la computadora no le sirve** (parte 10): con el Astillero a esa hora pierde la carrera por los pueblos y a los 20:00 todavía no recuperó lo que puso. Va a los 5:30, y los cuatro pesqueros están cerca de los 9:45: lo de la caleta no se acaba a los 17:00 sino entre los 21:00 y los 23:00 [una partida mirada].
- Si un día hay que mover la perilla, lo prolijo es **subir o bajar la carga y el ritmo juntos**: el barco hace los mismos viajes y trae más o menos, y la tabla de arriba se multiplica entera. Tocar sólo el ritmo mueve la caleta y casi no mueve lo de afuera, que es casi todo viaje.

**Con los barcos de guerra** [M: el juego entero, con obstáculos, casas para ocupar y las cuatro clases de barco; Normal contra Normal, sin leyes. Entre paréntesis, dónde cae la verdad 95 de cada 100 veces]. Con el ritmo en 0,53, la que va al mar le ganaba **77 de 100** (68 a 85) a la que lo ignora, y sobraba. Para saber de dónde salía se probó cada cosa sola:

| La que va al mar | Gana contra la que lo ignora | Partidas |
|---|---|---|
| Pesca y va al faro, sin barcos de guerra | 78 % (66 a 87) | 60 |
| Sólo pesca | 63 % (51 a 74) | 60 |
| Sólo va al faro | 57 % (44 a 68) | 60 |
| Todo, con el Crucero pegándole menos a la orilla | 60 a 67 % | 120 |
| Todo, con el ritmo en 0,40 | 58 % (46 a 70) | 60 |
| **Todo, con el ritmo en 0,45** | **63 % (53 a 72)** ✓ | 100 |

Lo que sobraba era pesca más faro, no el Crucero: si se le baja a él, armarse rinde menos que pescar solo. Quedó el ritmo en 0,45 y el Crucero con los números de antes, pero con **arma propia** (`naval`), así se lo puede tocar sin mover la Artillería.

---

# 5. Llevar tropa

**Una sola orden, la de siempre: elegir y clic en la otra orilla.** No hay barco de transporte, ni subir, ni bajar.

- La gente infla un gomón y las máquinas se suben a un pontón. Se dibuja una vez para las diez.
- A flote todos van a **4 m/s**, no tiran, y tardan 2 s en subir y 2 en bajar [O]. Cruzan también los obreros y la Bestia.
- **Si se llega por tierra, van por tierra.** Para obligarlos a cruzar: Mayús y clic en el agua, y después en la playa. El cursor dice por dónde van a ir.
- **A flote nadie se para a pelear, ni con orden de atacar:** sigue hasta pisar tierra, y el que se queda sin orden sale por la orilla más cercana. Sin esto la tropa se frena apenas tiene el pueblo a tiro, no puede tirar, y se queda ahí para siempre: dos ejércitos enteros, media hora, cada uno al lado de un faro [M].
- El que persigue no se mete al agua solo, y a un barco que no alcanza no lo sigue. A flote no se empujan.
- Sin Astillero, el clic contesta: «Para cruzar hace falta un Astillero».

**Como quedó hecho (etapa 2):** a flote van a 3,99 m/s, el más rápido y el más lento [M, un cruce de cada tipo]; los que en tierra fueran a menos de 4 (hoy no hay ninguno en `UNI`) irían más rápido en el agua, que es lo que dice «todos a 4». El cruce de la playa de casa al faro son 97 m de agua [M]. El agua cuesta 4 veces la tierra al elegir camino (`agua.cruce`): con eso, si se llega por tierra van por tierra. Lo de Mayús es la cola de órdenes de siempre, y el cursor dice si cruzan (parte 12, «La pantalla de la etapa 2»). **La fuerza:** lo que va a flote no cuenta para un asalto ni para medir un lugar, pero sí en el total del bando, porque con ese total la computadora decide rendirse y se rendía con el ejército entero en el agua.

**Cada uno va en lo suyo, así que nunca se pierde todo de un tiro:** se hunden los que se hunden y llega el resto. Con la regla de la mitad [M, 6 cruces cada uno, en llano y con barcos simulados]:

| Cruzan | Enfrente | Hasta La isla, 54 m | Hasta un faro, 100 m |
|---|---|---|---|
| 8 Fusileros | un Nido o un Cañón | – | 8 de 8 |
| 8 Fusileros | 2 o 3 Escoltas | – | 7 de 8 |
| 2 Tanques y 6 Fusileros | 3 Escoltas | – | 6 de 8 |
| 8 Fusileros con 2 Escoltas propias | 2 Escoltas | – | 8 de 8 |
| 8 Fusileros | 6 Escoltas, que llegan de 70 m | 7,7 de 8 | 4,5 de 8 |
| 8 Fusileros | 6 Escoltas, ya paradas en el paso | 5,7 de 8 | 2 de 8 |
| 8 Fusileros | 3 Escoltas y 2 Cruceros, que llegan de 70 m | 8 de 8 | 4,3 de 8 |
| 8 Fusileros | 3 Escoltas y 2 Cruceros, ya en el paso | 4,8 de 8 | 2,2 de 8 |

O sea: **a una isla cerca de la costa se llega igual, con el mar perdido. A un faro con la flota del otro encima, no:** hace falta escolta propia o una Nave. El desembarco se decide en la playa.

---

# 6. Que el mar no gane solo

**Para que no se decida a los cinco minutos:**
- **No hay barcos armados hasta Villa** (5:17). Antes se pesca y se corre al faro en gomón.
- **De Villa a Ciudad (12:51) sólo hay Escoltas**, y a un edificio casi no le hacen nada (5 %). Pelean por la pesca y el faro, no por la partida. La caleta la cuida **un Cañón** en la playa, que llega a 47 m, y casi tan bien el Astillero. El Nido (35) y el Antitanque (38) no alcanzan a todo.
- **En Ciudad se da vuelta la rueda.** Al que mandaba con Escoltas lo sacan los Cruceros, que salen al amparo del Astillero.
- **Hasta Ciudad, volver cuesta 150:** contra tres Escoltas, el Astillero nuevo sigue en pie a los 200 s [M, 4 veces].
- **Desde Ciudad, no.** Con un Crucero enfrente se termina a los 30 s y cae a los 84; con dos, a los 39 a 43, y un Crucero propio tarda 50 en salir; con tres ni se termina [M, 4 veces cada uno, con un obrero que no se muere]. **Primero Naves o Artillería, que los corren, y después el Astillero.** El Centro del arranque nunca queda a tiro.

**Para que el que gana el mar no gane todo:**
- Los barcos armados **ocupan los mismos lugares** que la tropa: cada Crucero es un Tanque menos.
- Un barco vacía un pueblo; para tenerlo hay que bajar.
- El que cruza recibe la mitad del daño. Con el daño entero, el que manda en el mar ganaba 13 de 16; con la columna de antes, que venía a ser la mitad, 10 de 16 [M: en otro mapa de islas, contra uno que nunca hace un barco].

**Para que ganarlo sirva:** el Crucero llega a los fierros de casa, a Las ruinas y a todo el camino de la bahía; la pesca del medio; el faro, y cruzar tranquilo.

**Con los barcos de verdad la flota suma** [M: etapa 5]: el que pesca y se arma le gana al que sólo pesca el 60 % de las veces (47 a 71). No hizo falta tocar ningún precio: la primera computadora perdía (33 %) porque compraba dos Escoltas de gusto y las dejaba esperando. Lo que la dio vuelta fue mandarlas a los pesqueros del otro (le hunden 11 por partida y pesca 1.113 contra 1.949) y los Cruceros a la costa. El detalle, en la parte 11.

**Lo que avisaba la simulación, antes: la flota resta** [M: pesca y tres Escoltas de mentira, que se reponen cada vez que se hunden, contra uno que ignora el mar pero cruza gratis]:

| | Sólo pesca | Pesca y se arma |
|---|---|---|
| **El Estrecho**, 40 partidas | gana 26 (65 %) | gana 20 (50 %) |
| **Los Canales**, 32 partidas | gana 22 (69 %) | gana 14,5 (45 %) |

En los dos mapas armarse cuesta de 15 a 23 puntos. Son pocas partidas, y esa flota juega mal: no tiene barcos enfrente, no le tira a la costa, no caza pesqueros y se mete sola a tiro de los Cañones. Quiere decir dos cosas:
- El mar no gana solo. Armarse de más ahí se paga en tierra: con flota, 15 de 40 partidas de El Estrecho terminan por los cinco pueblos y 10 las pierde el de la flota; sin flota, 5 y 3.
- **Una flota bien usada tiene que valer lo que cuesta, y es condición para seguir** (etapa 5): el que pesca y se arma le tiene que ganar al que sólo pesca. Lo tienen que dar el Crucero contra la costa, el faro y hundir la pesca ajena. Si no lo dan, lo primero que se toca es el precio de la Escolta.

---

# 7. Cómo se gana

Igual que siempre: pierde el que se queda sin Centros. Desde los 16:00, gana el que tiene los cinco pueblos cinco minutos. **No hay victoria naval.**

- Con agua, tener los cinco obliga a cruzar, y el que aguanta una isla frena esa derrota. Pero la plata que se va a barcos deja solos los de tierra (parte 6): antes de un barco, mirar cuántos pueblos tiene el otro.
- La Nave toma pueblos, como hoy: es la salida del que no hizo marina.
- En El Estrecho el Centro cae como en la Estepa. En Los Canales hay que desembarcar.

**Duración** [M: la computadora de hoy, sin tocarla, con el cruce solo y sin barcos; 12 partidas por mapa, sobre los borradores]:

| El agua cuesta, para el camino | El Estrecho | Los Canales |
|---|---|---|
| lo mismo que la tierra | 32:36 de mediana, 12 de 12 terminan | **36:30, 12 de 12** |
| cuatro veces más | **34:20, 12 de 12** | 39:07, 11 de 12, y otra dura 50:43 |

**Más cara se cobra sólo donde también se llega por tierra**, que es El Estrecho: ahí hace falta para que no se metan al agua por acortar. En Los Canales no hay otro camino, así que cuesta lo mismo que la tierra. Con eso los dos quedan dentro de los 25 a 38 minutos que se buscan; la Estepa da 31:54 (`ECONOMIA.md`). Falta sumar los 2 s de subir y los 2 de bajar, y volver a medir con la regla definitiva. **Ojo con Los Canales:** con un lado pescando, 2 de 32 llegaron a la hora sin ganador; pescando y con flota, 3 de 32. Por eso la etapa 6 tiene su propio tope.

**El mapa hecho, por tierra** [M: computadora contra computadora, sin barcos y sin que nadie cruce, 24 partidas]: **terminan las 24 antes de la hora, con 32:50 de mediana**, de 26:47 a 45:16. En la Estepa, con las mismas semillas, 32:36 y también las 24. El faro lo toman las Naves, desde los 20:24, y en 10 de las 24 no lo toma nadie.

Hizo falta avisarle una cosa a la computadora. Sin eso mandaba el ejército entero al faro, que por tierra no se alcanza, y se quedaba parada el resto de la partida: 4 de 24 llegaban a la hora sin ganador y la mediana se iba a 39:50 [M]. Ahora a un pueblo del otro lado del agua van sólo las Naves, de a dos o tres (`estratega.js`, `islas`).

---

# 8. Alta Mar

**La mejor en el agua, por cuatro cosas:**

1. **Barcos:** aguantan 20 % más y pegan 15 % más. Con la misma plata, a la flota le quedan 34 puntos más de vida que a la otra; pierde recién cuando enfrente hay entre 10 y 40 % más de plata [M]. La rueda no se da vuelta: su Escolta sigue perdiendo con el Crucero.
2. **Leviatán**, su única de mar. Sale del Astillero desde **Ciudad**: 200 c 500 h 300 l (1.000), 70 s, 6 lugares, uno solo, 3.000 de vida, blindaje casco, 260 cada 4,5 s con área 7, a 54 m, 4,5 m/s. **Donde fondea, cobra**: quieto 2 s, tiende un redondel de 65 m, y todo lo ajeno que entra a flote deja la quinta parte de su precio [O], una vez por minuto cada uno. Un Fusilero 12, un Tanque 120, un Crucero 108. Con la décima parte rendía menos que cuatro pesqueros: 65 por minuto en El Estrecho y 104 en Los Canales, y eso eligiendo el mejor fondeadero después de ver la partida entera [M, 8 partidas por mapa].
   - Ocupa el lugar de la Bestia: es **uno u otro**, el Leviatán en el mar o el Kraken en tierra. No le falta nada, y el modelo es el mismo.
   - Por la misma plata les gana a Escoltas (83), Cruceros (43) y Submarinos (21); pierde con cinco Submarinos, y solo, **dos Naves lo hunden sin perder nada**. Con dos Escoltas al lado les gana a cuatro (73) [M]. Es un barco grande: va acompañado o no va.
3. **Peaje en los faros**, desde que salen las diez (etapa 8) y no con los poderes: es lo que la distingue antes de Ciudad, se entiende solo y no pide modelo nuevo. Cada faro suyo cobra igual que el Leviatán. Antes de cruzar, el rival ve el precio al lado del cursor. Las Naves no pagan.
4. **Flete por agua**, con los poderes. Sus Cargueros van del Astillero al faro a 6 m/s, como en tierra. Con la cuenta de su hoja, 3,5 × (metros ÷ 100)² en cada punta, son unos 33 por minuto cada uno [P]. Van sin arma y son la presa de las Escoltas.

Y lo de siempre, de `FACCIONES.md`: 18 por minuto que le entran solos, y 7 % menos de vida en la tropa de tierra.

**En seco** no aparece nada de esto y **tiene todo lo que tienen las otras**: la misma tropa, su Kraken, su Asegurador, los 18 por minuto y los Cargueros con orugas. Así, con la ventaja sola, ya gana 10 de 20 en la Estepa [M, de `FACCIONES.md`]. La contra es chica a propósito: con 10 % menos de vida y nada a cambio ganaba 8 de 32 [M].

**Hasta los 12:51 lo suyo en el agua son una Escolta un poco mejor y el peaje de los faros**; el Leviatán es de Ciudad. Si al medirla queda floja temprano, se mira ahí antes que en la vida de los barcos.

**Metas** (de `FACCIONES.md`): de 45 a 55 % en seco, de 50 a 60 con agua; las otras nueve entre ellas, con agua, lo mismo que en seco. **Con agua está sin medir.** Si se pasa, se baja la vida de los barcos y nada más.

---

# 9. Las otras nueve en el agua

Una regla para todas: **lo de tierra no sube al barco.** Ni la ventaja, ni el grado rápido, ni el poder. Sí vale lo que ayuda a pagarlo o a levantarlo, y la tropa a flote conserva su vida.

| | En un mapa con agua | Escolta · Submarino · Crucero |
|---|---|---|
| **EFE** | Sus Tanques son la mejor guardia de playa contra Escoltas. El monte llega hasta la orilla y también tapa de los barcos | Río · Surubí · Pampa |
| **ASC** | Sus Nidos y Cañones, la costa más dura. La sobrecarga no toca a los barcos: ni pegan más ni se duermen | Igualdad · Autogestión · Solidaridad |
| **FCU** | Paga antes la Ciudad, y con ella el Crucero y el Submarino. Un faro le rinde 27. Los mercenarios caen del otro lado sin cruzar, si ahí está el auto | Ledger · Silent Partner · Merger |
| **ZJP** | Sus vehículos llegan antes a la playa donde está bajando el otro. Lo prestado cruza como todo; barcos no le prestan | Kaze · Loba de Kure · Yokosuka |
| **NRE** | Su Artillería es lo que más temen los Cruceros. La legión cruza junta y no pierde el águila | Liburna · Neptuno · Trirreme |
| **ZAL** | Su gente a pie es la que más llega viva, y a flote no va más lento que las otras. A un barco no se trepa | Telar · Selkie · Páramo |
| **NAS** | Sus Naves salen antes y más baratas, y son la respuesta a Cruceros y Submarinos; a las Escoltas, no. La luz ciega a un barco igual que a un Tanque | Chaski · Mama Cocha · Pachacútec |
| **SHD** | Cruzan más por la misma plata, y se hunden antes. A flote va como todas, y el canal termina en la orilla | Meide · Hai Long · Chengshi |
| **APF** | Levanta el Astillero en 23 s y no en 30, y así las defensas. El Pesquero no es obrero: tarda lo de todos. Una aldea en la isla es Depósito y Vivienda del otro lado | Shujaa · Mamba · Ubuntu |
| **HSN** | La parte 8 | Alisio · Corsario · Estrecho |

Los nombres son del mod (`17_research.yaml`). El destructor de Alta Mar ahí se llama Asegurador, que en `FACCIONES.md` ya es su única de tierra: por eso Alisio. Las siluetas están en el borrador de quien las juntó (no quedaron en el repositorio). **No pasan** el sol rojo de los barcos del Shogunato ni la escarapela de los de Albión.

---

# 10. La computadora

**La de hoy ya juega con agua que se cruza sola, sin tocarle una línea** (parte 7). Donde no se cruza, ya sabe no mandar a pie a una isla: es la mitad del punto 1, y `islas` se vacía cuando aprende a cruzar. Los puntos 1 y 2 y el cruce a pie **ya están** (etapa 2, `src/nucleo/agua/flota.js`; lo cuida `pruebas/flota.mjs`); y del 3 al 7, la flota armada, también (etapa 5, `src/nucleo/agua/armada.js`), con los cambios que dice cada uno:

1. **Astillero a los 5:30** (hecho; el Fácil, a los 9:20). Acá decía 2:30 y **con el juego de verdad no da**: a esa hora abren los pueblos, y los 150 del Astillero son los dos fusileros con los que se ganan. [M: en El Estrecho contra la que ignora el agua, 16 partidas por horario; lo que le lleva a los 20:00 en lo juntado y en lo que vale la tropa: a las 2:30, +88 y −111; a las 4:30, +454 y −117; **a las 5:30, +697 y +61**; a las 6:40, +650 y +187 (`plan/simulador/agua/compu/eco.mjs`; medido antes de los últimos retoques a cómo cruza, y no se volvió a medir)]. Lo pone en su caleta, con el atraque lo más cerca que se pueda del cardumen y del pecio y sin pisar una calle; en la partida queda listo a los 6:07 [M, mediana]. Hasta tenerlo, los pueblos de las islas le quedan vedados.
2. **Pesca** (hecho): cuatro pesqueros (el Fácil, dos), que salen cerca de los 9:45 y no a los 5:00 [M, mediana de 16]: los dos primeros van con lo urgente y los otros dos esperan su turno, porque se pagan con la misma chatarra que los Depósitos. Los repone si no se los están hundiendo, los pasa al naufragio y a la salmuera cuando se acaba lo de casa (entre los 21:00 y los 23:00 en una partida mirada) y descarga en el faro si es suyo. **No hizo falta contarlos como obreros para pasar de etapa**: no ocupan lugar y la computadora de verdad hace los mismos obreros con pesqueros que sin ellos, así que a los 20:00 va por la misma etapa que la que no pesca [M, las mismas 16]. Sí se cuentan como manos (0,8 de obrero en casa y 0,5 afuera) para repartir a los obreros entre comida, chatarra y litio.
2 bis. **Cruzar a pie** (hecho; no estaba en la lista porque cuando se escribió sólo cruzaban las Naves). Al pueblo del otro lado va **una partida y no el grueso**: los menos que hagan falta, sin artillería ni nada que vuele; si está vacío, los de a pie, y si lo cuidan, adelante lo que aguanta. Se junta en la playa más cercana a la isla (medio minuto), y cruza sólo si vale **3 veces** lo que hay parado enfrente, contando lo que anda por toda la isla y los Astilleros del otro que tiran al agua: va medio minuto a flote sin tirar. [O, mirando partidas: con 1,5, cuatro partidas seguidas de 600 a 800 contra un Nido y un guardia cruzaron y no volvió ninguna; con 2,5, diez de a pie contra un Nido y dos fusileros, tampoco; con 2,8 y 3,1 y tanques adelante, lo tomaron]. Con el enemigo en casa no empieza a cruzar. Si no le da, espera 45 s y lo deja por dos minutos y medio; cada vez que cruza y vuelve sin el pueblo espera más y pide la mitad más. El grueso cruza nada más que por el quinto pueblo o cuando el otro ya tiene los cinco. Al faro tomado le deja dos guardias y un Nido **sólo si el otro puede llegar** (sabe cruzar o tiene naves). Con las leyes de `?propio=1`: lo que cada una sabía de «islas» se le va al aprender a cruzar; la cuenta de cuánto hay que llevar a un lugar (`hayQue`) da el triple si el lugar está en una isla, así que la ley que hace sus cuentas con eso (la Unión, para contratar) pide de más sin saber nada del agua; y el grupo que arma una ley por su cuenta se junta en la playa y cruza.
3. **Dos cuentas de fuerza**, mar y tierra. Un barco no cuenta para un asalto, ni para rendirse, ni para tomar un pueblo. (Hecho. En el mar cuenta sólo los que ve o vio hace menos de 75 s, y cuánto puede una flota contra la otra lo dice la rueda.)
4. **Una flota, un solo grupo, tres tareas en este orden:** cuidar los pesqueros, ir 40 m adelante del que cruza, y tirarle a lo que esté cerca del agua. A los barcos va el 25 % de la plata de guerra en El Estrecho y el 35 % en Los Canales [O]. Escoltas siempre; Cruceros si ve Escoltas; Submarinos si ve Cruceros. **Como quedó:** el 25 % es lo que valen los barcos contra lo que vale todo, con un tope de 42 % si el otro tiene más; un Submarino por cada Crucero que ve; y las tareas son más y en este orden: volverse si no le da (los averiados se arreglan en el Astillero), cuidar lo propio, agarrar a los que cruzan, ir delante de los suyos, la flota del otro, tirarle a la costa, sus pesqueros, y taparle el campo donde pesca. El Crucero sigue con el mismo blanco hasta que cae, y primero los del pueblo de la isla: así se vacía y va la partida a sacárselo.
5. **La flota no entra a tiro de un Cañón persiguiendo gomones, y no se compra de gusto.** Si el otro no tiene nada en el agua, dos Escoltas y basta. Si el otro tiene cuatro pueblos, ningún barco. En la simulación hacía las dos cosas mal, y en Los Canales perdía casi cuatro flotas por partida [M]. **Como quedó:** contra el que no anda en el agua, ninguna Escolta, y no dos: con dos le ganaba 38 de 100 y sin ellas le gana 62 de 100. Una si el otro pesca o cruza; dos cuando ya sacó un barco de guerra o tiene Naves. Sí hace Cruceros contra el que ignora el agua, si en tierra no va muy abajo (0,7 de lo que vale la tropa del otro): es lo que hace que ignorar el agua se sienta. El Fácil, una Escolta desde los 18:00 y ningún Crucero.
6. **Playa:** de una lista que trae el mapa, la que tenga menos defensas y menos tropa. Cruzan de a ocho lugares o más. (En la etapa 2 el mapa no trae lista y hay una sola: la orilla del continente con menos agua hasta la isla, del lado de cada uno.)
7. **Si perdió el mar:** Artillería y un Nido al lado del Astillero, y Naves. (Hecho; por dos minutos no compra barcos.)
8. **El faro del otro** (agregado): si le da la cuenta del punto 2 bis, va a sacárselo; con el agua limpia, antes le tiran los Cruceros. En la prueba, a uno que lo perdió a los 11:00 le lleva dos minutos.

---

# 11. Las etapas

Cada una se juega y se mide antes de la que sigue. En gris hasta la 6.

| | Qué | Qué se puede jugar | No se sigue sin |
|---|---|---|---|
| **1** | El Estrecho (**el campo ya está**), y la tropa que cruza sola desde el arranque | Una partida entera con islas | Estepa **exactamente** igual (`viejas.mjs`). Terminan 20 de 20 antes de la hora |
| **2** | Astillero, el permiso de cruzar, la red de barcos y el Pesquero. De la computadora, los puntos 1 y 2 y cruzar a pie | Ir al mar temprano | El que pesca tranquilo gana de 60 a 70 % contra el que no. Si se pasa, que junten más despacio. **Medido: 65 de 100** (abajo); con los barcos se pasó, y ahora juntan más despacio (parte 4) |
| **3** | Escolta (el faro como muelle ya salió con la 2). **Hecha** | La pelea por la pesca | Los cruces de la parte 2, con orilla de verdad. 6 ms por paso, como hoy |
| **4** | Submarino y Crucero. **Hecha** | La marina entera | La rueda, en una prueba como `contras.mjs`. El Centro del arranque, fuera de tiro. El Submarino, escondido de verdad o a la vista siempre |
| **5** | La computadora, puntos 1 a 7. **Hecha** (medida abajo) | Contra ella, en El Estrecho | **El que pesca y se arma le gana al que sólo pesca. Ignorar el agua: gana de 30 a 40 %. Perder el primer choque: 35 o más**, también con dos Cruceros enfrente. 200 partidas, y cuántas se pierden por los cinco pueblos |
| **6** | Los Canales | El segundo mapa | Con el agua a costo 1, mediana de 25 a 38 minutos; menos de 5 % llega a los 50:00 |
| **7** | Los modelos (el agua de El Estrecho ya está dibujada) | Con su cara | Una partida baja menos de 9 MB, contando también las unidades únicas. Cuadros por segundo en una máquina floja, medidos |
| **8** | Alta Mar: números, Leviatán y peaje de los faros. Elegir mapa en el inicio | **Todo lo que sale con las diez** | Las metas de la parte 8, lo que rinde el peaje, y los 45 cruces en El Estrecho |
| **9** | Con los poderes: flete por agua | | De 50 a 60 % con agua |
| **10** | La flota que llega del mapa del mundo. El Delta | | |

**Medido al cerrar la etapa 2** [M: computadora contra computadora en Normal, con el juego de verdad, versión `dinwy1yd` del núcleo. Un renglón por partida, de a un proceso; los guiones están en `plan/simulador/agua/compu` y `tanda.sh` los corre todos. `tools/cruces.mjs` lleva `--mapa estrecho` y cuenta el mar de cada bando.]

- **(a) Terminan.** En El Estrecho, sin leyes, **20 de 20 antes de la hora** (la más larga, 49:21). También las 100 de (b) (52:57 la más larga) y las 24 con leyes (49:05).
- **(b) El que pesca tranquilo contra el que ni pesca ni lo molesta: 65 de 100 (entre 55 y 74).** En la meta, con la carga en 20 y el ritmo en 0,53. El detalle, en la parte 4.
- **(c) Cuánto dura y cómo termina**, las mismas 20 semillas en los dos campos:

| | El Estrecho | La Estepa |
|---|---|---|
| Mediana | 32:45 | 31:35 |
| De cuánto a cuánto | 20:59 a 49:21 | 20:59 a 43:56 |
| Entre 25:00 y 38:00 | 16 de 20 | 15 de 20 |
| Por rendición | 10 | 7 |
| Volteando los Centros | 4 | 9 |
| Por los cinco pueblos | 6 | 4 |

  Dura un minuto más y se decide menos en los Centros: con el faro del otro lado del agua, los cinco pueblos y la rendición pasan de 11 a 16 de 20. Con 20 partidas es un indicio. En El Estrecho, cada bando: Astillero a los 6:07 (en las 20), entre 4,1 y 5,2 pesqueros hechos, entre 0,1 y 1,4 hundidos, unos 1.900 pescados, 1,1 cruces y 0,4 veces que no se animó a cruzar; el faro lo tuvo cada uno alguna vez en 16 de las 20 (la primera, cerca de los 7:45 de mediana) y al final siempre es de alguno (11 y 9).
- **(d) Costo por paso** [4 partidas por campo, tiempo de procesador y no de reloj, sin contar el paso que arma el mapa; `compu/paso.mjs`]: en la Estepa 0,20 ms de media (0,07 de mediana; 1,8 el 99 %; 5,7 el 99,9 %; 36 el peor) y en El Estrecho 0,31 (0,19; 2,1; 5,1; 27). **El agua cuesta 0,11 ms por paso de media**: las redes de más, los pesqueros y la orilla. La cola, que es lo que se nota, es la misma, y queda debajo de los 6 ms de la etapa 3.
- **Con las cuatro leyes** (`?propio=1`), cada una contra la común en El Estrecho, 6 partidas: la Comuna gana 2, la Unión 4, el Reino Celeste 4 y el Shogunato 2. Terminan las 24, todas hacen Astillero (entre 6:21 y 8:37) y pescan (de 1.458 a 1.928). **Con 6 no se puede decir quién es más**; lo que se ve: el Shogunato pierde 3 de 4 por los cinco pueblos, porque su Astillero sale a los 7:45, el faro ya es del otro (7:44) y con Nido y guardias no lo saca. Eso es de los 45 cruces de la etapa 8.
- **La Estepa, idéntica**: `pruebas/propio/viejas.mjs todas`, las dos partes, todo bien con el código final.

**Medido al cerrar la etapa 5, con el ritmo todavía en 0,53** [M: Normal contra Normal, sin leyes, con los barcos de verdad y las defensas de `DEFENSA.md`; `tools/cruces.mjs --mapa estrecho --siempre`]. Entre paréntesis, dónde cae la verdad 95 de cada 100 veces.

| Meta | Dio | Partidas |
|---|---|---|
| El que pesca y se arma le gana al que sólo pesca | **60 %** (47 a 71) ✓ | 60 |
| El que ignora el agua del todo gana de 30 a 40 % | **38 %** (29 a 48) ✓ | 100 |
| Perder el primer choque en el mar deja 35 % o más | **39 %** (29 a 51) ✓ | 71, de 80 |
| La mediana, de 25 a 38 minutos | **33:47**, **31:44** y **31:55** ✓ | las 240 |
| Casi todas, antes de la hora | **todas**; la más larga, 58:44 ✓ | las 240 |

De esas 240, 56 se ganaron por los cinco pueblos. Entre dos iguales la izquierda ganó 33 de 80, pero en las 343 medidas antes, con casi las mismas reglas, ganó 173: no hay lado. **No se tocó ningún número de la tabla de barcos**: con la primera computadora el que se arma ganaba 33 % contra el que sólo pesca y 38 % contra el que ignora el agua, y lo que se arregló fue cómo los usa. Por partida hace 2,3 Escoltas, 0,5 Submarinos y 1 Crucero contra uno que también se arma. La cuenta de cada una se repite con `COMUN COMUN+flota=0`, `COMUN COMUN+mar=0` y `COMUN COMUN`.

**Medido otra vez, con el juego entero y el ritmo en 0,45** [M: las mismas metas, ahora con obstáculos, casas para ocupar, defensas que apuntan y el Crucero con arma propia. Son los números que valen]:

| Meta | Dio | Partidas |
|---|---|---|
| El que pesca y se arma le gana al que sólo pesca | **56 %** (49 a 62) ✓ | 200 |
| El que ignora el agua del todo gana de 30 a 40 % | **37 %** (28 a 47) ✓ | 100 |
| Perder el primer choque en el mar deja 35 % o más | **39 %** (28 a 52) ✓ | 56, de 60 |
| Entre dos iguales, ningún lado gana más | **50 %** la izquierda (38 a 62) ✓ | 60 |
| La mediana, de 25 a 38 minutos | **33:01**, **34:03** y **33:18** ✓ | las 360 |

Por los cinco pueblos se ganaron 75 de las 360, y 4 llegaron a la hora sin ganador. Entre dos iguales, cada uno hace 2,6 Escoltas, 0,5 Submarinos y 0,9 Cruceros, y le hunden casi 6 pesqueros: pesca 1.450 contra los 1.925 del que pesca solo.

**Por paso** [M: `paso.mjs --n 4 --siempre`, con la máquina quieta]: 5,3 ms el 99,9 % en El Estrecho (4,9 antes de la flota) y 5,6 en la Estepa (5,2): entra en los 6 que se piden, pero queda poco.

**Lo flojo.** Con estas partidas, el que pierde el primer choque puede estar un poco abajo de la meta. No se midió aparte con dos Cruceros enfrente. La computadora hace pocos Submarinos: sólo cuando ve un Crucero. Y con ley propia los barcos se juegan y no se rompen, pero los 45 cruces en El Estrecho son de la etapa 8.

**Los tres cascos** entraron con lo que quedaba: `mar.json` pasó de 81 a 150 KB (tope propio, 160) y la partida más pesada, de 8,83 a 8,92 MB (tope 9,00). Escolta 1.089 triángulos, Submarino 417, Crucero 1.453; no suman dibujos.

**Los nombres por facción de la parte 9 no se pusieron:** en el juego dicen Escolta, Submarino y Crucero para las diez. Varios de la lista son nombres de lugares o de barcos de verdad (los del Shogunato, por ejemplo) y hay que elegirlos de nuevo.

**Modelos.** Escolta, Submarino, Crucero y Astillero por diez facciones serían 40, y ocho no tienen ningún barco de donde partir. En la primera tanda, **un casco común por tipo, con el remate y el color de cada una**; propios enteros, sólo los de Alta Mar. Más Pesquero, gomón y pontón, comunes para todas.

**Peso** [P]: por la fábrica de edificios cada modelo son unos 39 KB, así que cuatro por facción, dos facciones por partida, y los tres comunes daban unos 430 KB de los 520 que quedan libres. **Pero esos mismos 520 los pide también la unidad única de cada facción**: dos por partida, a unos 365 KB cada una según el crítico del plan (ese número no lo encontré escrito en ningún lado), son 730 más. Las dos cosas no entran. Con el casco común el agua baja a siete modelos, unos 270 KB, y los remates [P]. Antes de la etapa 7 hay que hacer una sola cuenta y decidir cuál va primero, o si cambia el tope de 9 MB. Lo del agua va en archivos aparte, que bajan sólo con agua. Medido con el mapa ya hecho: la partida más pesada pasó de 8,48 a 8,51 MB (el mapa, el mar y la costa son 0,03, todo código), así que de los 520 quedan unos 490.

**La flota del mapa del mundo.** Cada mapa trae dos fondeaderos, uno por bando: (±270, −205) en El Estrecho y (±60, −298) en Los Canales. Ahí arrancan los barcos que entran a la batalla, sin necesitar Astillero, y si es un desembarco el ejército arranca al lado, ya a flote y con el cruce sabido. Cuántos barcos son, lo dice el plan de la guerra.

---

# 12. Dónde se toca

**Lo que ya está hecho** (el campo, sin barcos). Cada mapa con agua trae `mapa.agua`: a qué altura está, metros a la orilla, fondo, una grilla de hondura, fondeaderos y campos de mar. **La Estepa no lo trae, y sin eso no corre nada de lo nuevo.**

| Archivo nuevo | Qué es |
|---|---|
| `nucleo/mapas/estrecho.js` | El generador |
| `nucleo/mapas.js` | La lista de mapas; `?mapa=estrecho`. En `src/nucleo` y no más adentro para que entre en la marca de las repeticiones |
| `nucleo/agua/red.js` | La red de caminos de los barcos, chicos y grandes |
| `vista/campo/agua.js`, `playa.js`, `costa.js` | El mar, la arena y la barranca, y el faro, el muelle, los botes y los barcos hundidos. `casco()` sirve para los barcos |
| `mando/radarmar.js` | El agua en el radar |
| `nucleo/agua/orilla.js` | Lo que queda del otro lado: `esIsla`, `enIsla` (el que construye o arregla) y `otraTierra` (el que ataca) |
| `vista/fx/salpica.js` | Lo que pega en el agua levanta espuma y no deja quemado; la Nave que cae en lo hondo se va a pique |
| `pruebas/agua.mjs` | Espejo, qué se alcanza y qué no, mar comunicado, distancias, que repita igual, y que nadie se trabe en la orilla ni pague por algo que no puede levantar |

Tocado de los comunes: `mapa.js:26-28, 30, 41, 50` (sólo `export`), `main.js:7, 35, 46, 60`, `repetir.js:45-50, 77, 84, 258`, `tools/repite.mjs:18-31`, `nucleo/estratega.js:124, 154, 437, 450-454` (las islas), `vista/terreno.js:4, 17, 33`, `vista/campo/suelo.js:5, 104, 143, 228-241, 274-277`, `obras.js:4, 11, 13, 181`, `plantas.js:5, 245`, `radar.js:10, 100`. Y al mirarlo de afuera: `nucleo/marcha.js:8, 38-40, 42, 56-63`, `partida.js:21, 162, 165`, `edificios.js:9, 65`, `ordenes.js:7, 32`, `mando/razones.js:15, 58, 75`, `vista/efectos.js:17, 54`, `vista/unidades.js:4, 279`.

**Mirado de afuera, y arreglado.** Al que lo mandaban a atacar algo de la isla iba y venía por la playa para siempre (26 de 27 [M]): ahora avisa que no hay paso, se arrima y espera (0 de 27). Con el faro propio se podía encargar un Nido en la isla: se cobraban los 130 y los obreros no llegaban nunca; ahora no se puede y dice por qué. Los tiros al agua levantaban tierra y dejaban quemado, y las Naves caídas ardían apoyadas en la superficie. De lejos, los brillos del mar parecían arroz.

**Lo que cuesta dibujarlo** [M: diez tomas iguales en los dos campos, calidad alta, sin pelea]: El Estrecho, de 34 a 62 dibujos y de 66 a 239 mil triángulos; la Estepa, de 32 a 66 y de 109 a 283 mil. El tope es 150 y 1,3 millones. Cuadros por segundo en una placa de verdad, sin medir.

**En la etapa 2 hay que volver a mirarlo:** cuando tierra e islas sean una sola zona, `orilla.js` va a contestar solo que se llega, y lo de «todavía no sabés cruzar» tiene que preguntarlo `cruce.js` en los mismos tres lugares.

**Lo que se hizo en la etapa 2**: las reglas en el núcleo, la pantalla, los modelos y la computadora que pesca y cruza. El mapa de todo, en `ARQUITECTURA.md`, «Barcos, cruzar y pescar».

| Archivo | Qué es |
|---|---|
| `nucleo/agua/cruce.js` | La red que cruza (`anfibia`), el permiso (`aprende`), quién va a flote (`flotan`), por dónde sale (`orillaDe`) y la regla de orilla del Astillero (`enLaOrilla`) |
| `nucleo/agua/pesca.js` | Los campos de mar (`P.mares`) y el Pesquero entero: ir, cargar, volver, descargar, guardarse y salir |
| `nucleo/agua/flota.js` | La computadora en el mar (parte 10, puntos 1, 2 y 2 bis); la cuida `pruebas/flota.mjs` |
| `vista/barcos.js`, `tools/edificios/mar.mjs`, `public/campo/mar.json` | Lo que flota y sus modelos: Astillero con un remate por facción, Pesquero, gomón, pontón y campos de mar. Bajan sólo con agua (81 KB); `pruebas/efectos/mar.mjs` |
| `pruebas/mar.mjs` | Diez partes, de la `a` a la `j`, y las medidas del plan en la `m` |
| `pruebas/mando/mar.mjs` | La pantalla del mar, en node y con mouse y teclado |

**No es una red sola con un número por tierra, como decía esta parte: son dos de tierra.** `P.nav` quedó como estaba (el agua cerrada) y la usan el bando sin permiso, el nacer y todo lo de edificios; `P.anf` es la misma con el agua abierta y la usa el bando que ya sabe cruzar. Así la Estepa y el que no tiene Astillero no cambian en nada, y no hubo que cambiar lo que mira `zona`. Cuesta memoria (otra red, 2,2 MB al arrancar en El Estrecho, más los campos de las órdenes que crucen [M]) y no tiempo: con 40 cruzando y 4 pesqueros, 0,15 ms por paso de media (el tope es 6) y el paso más lento entre 4,4 y 7,4 ms según la corrida [M, 100 s de juego, varias corridas en una máquina compartida]. La de los barcos, `P.mar`, ya estaba.

Lo de «todavía no sabés cruzar» quedó en los mismos tres lugares: `esIsla` contesta que no hay isla para el que tiene permiso, el aviso `'nohaypaso'` trae `astillero: true` cuando cruzando se llega, y `cabe` sigue diciendo `'isla'` al que no puede.

**Números a ojo de esta etapa**, en `tablas.js` (`MAR`) y `datos.js`: el cuerpo del Pesquero (radio 1,5 m, gira 1,8, acelera 6 y frena 10), cuatro lugares por campo de mar (en ronda a `c.r` del medio donde el medio se navega, cardumen y salmuera: a la mitad, cuatro barcos de 6,6 m se encimaban por la proa; en pecio y naufragio, como estaban), a 4 m de su lugar ya pesca o ya descarga, y `orilla` y `frente` del Astillero. Del plan: todo lo demás. Medido: `atraca`.

**Las leyes** (parte 9: lo de tierra no sube al barco). A los barcos la ley no los frena ni los calla. A flote todos van a 4 m/s y sin tirar, diga lo que diga la ley, salvo el que su ley paró del todo: el robot dormido de la Comuna no cruza, y el que se duerme a flote queda ahí. El auto de la Unión cruza como vehículo y a flote no compra. La pesca entra por la caja de cada ley (20 de pecio anotan 20 de chatarra en las cuatro [M]). Lo demás, en `plan/facciones/CONTRATO.md`, parte 18.

**Queda para las que siguen.** Para Los Canales: `P.pisa` da por buena cualquier isla de más de 60 celdas para pararse, la gente nace siempre en tierra firme del lado del edificio, y `alOtroLado` (`mando/ley.js`) da por «este lado» la tierra más grande; con el agua a costo 1 y bases en islas hay que mirar las tres cosas. Del núcleo: el Pesquero al que se le acaba el campo busca primero otro del mismo recurso aunque sea el de la caleta de enfrente (sólo si ahí no hay un Astillero ajeno que le tire; la computadora lo corrige sola).

**La pantalla de la etapa 2, hecha** (`src/mando`, pruebas en `pruebas/mando/mar.mjs`): el botón del Astillero (Mayús+F) y del Pesquero (R), el fantasma con «va en la orilla», los paneles del Astillero, del Pesquero, de varios pesqueros y de un campo de mar, el clic derecho de los barcos, los cursores de cruzar, pescar y amarrar, «Para cruzar hace falta un Astillero», los avisos (`sinpesca`, campo de mar agotado, «Atacan a tus pesqueros», «ya cruza el agua»), tres pasos más en la guía (después de la Villa: el Astillero se pide a la hora de la computadora, `QUIERE[2].mar0`, y la guía en un mapa con mar no se despide hasta terminar con el mar) y cinco consejos. **Lo de «Mayús y clic en el agua, y después en la playa»** (parte 5) no pidió nada: es la cola de órdenes de siempre. **Un número a ojo:** `MANIOBRA = 6` s por viaje (`mando/razones.js`), lo que un pesquero pierde en arrimarse y girar; con eso la pantalla dice 25,8 por minuto por pesquero en el pecio de casa y del campo salen 25,9 [M, 3 pesqueros, 3 minutos, una partida: `node pruebas/mando/mar.mjs --rapida --medidas`]. Lo pescado por bando ya lo lleva el núcleo (`eco.pescado`) y el final lo dice: «Pescó N con 4 pesqueros».

**Medida junto con las defensas** (`DEFENSA.md`: infantería 10 % más fuerte, cobertura, barricadas, Antiaéreo y torre), Normal contra Normal, en el juego de siempre. La que va al mar le gana a la que ignora el agua 57 de 100 (60 partidas, entre 44 y 68; antes de juntarlas, 65). La del medio dura 32:56 en El Estrecho (40 partidas) y 32:23 en la Estepa (30). Quién toma primero el faro es suerte: en 8 miradas, 5 la izquierda y 3 la derecha.

**Revisada de afuera, con las cuatro partes juntas.** Lo que se cambió: el rótulo del faro con ley propia (Comuna, Unión, Shogunato) ahora pregunta por el bando que mira (`esIsla`) y no por el dueño del pueblo, que si no decía «no se cruza» aunque ya hubiera Astillero; la ronda del cardumen y la salmuera se abrió a `c.r`; el núcleo lleva `eco.pescado` y el final lo dice; y el remate del Astillero de cada facción pasó a su archivo de `tools/edificios` (la regla de que nadie más las nombra: `pruebas/facciones.mjs`), con `mar.json` igual byte a byte. `pruebas/propio/FCU.mjs` mira lo del auto y el faro antes de los 5:30, que es cuando la computadora pide el Astillero, y suma el caso con Astillero. Los dos cambios de `pesca.js` mueven la marca de las repeticiones.

**Visto jugando, sin medir** (son observaciones de una o dos partidas, no números para el plan): con el arranque de siempre se puede poner el Astillero en el segundo 0, y un fusilero solo llega a tomar el faro a los 2:44, catorce segundos después de que abren los pueblos. Con ley propia, una partida de cada una: la Comuna llega igual a los 2:44, y el Shogunato, que arranca con 80 de chatarra, recién puede pagar el Astillero a 1:44. La computadora en Normal pide su Astillero a los 5:30 y en una de dos partidas miradas no fue nunca a sacarlo. Los 18 de litio por minuto desde el minuto 3 con 150 de chatarra y un fusilero es la jugada más barata del mapa: si está bien así, queda preguntado a quien hace el juego. El Astillero no sirve de torre adelantada (sólo le tira a lo que está en el agua) y los pesqueros no tapan el paso (a flote no se empuja). Desembarcar contra un Nido y cinco de tropa cuesta de 10 a 12 de cada 14, como quería la parte 4.

**Lo que se hizo en las etapas 3 a 5** (el mapa, en `ARQUITECTURA.md`, «La flota»):

| Archivo | Qué es |
|---|---|
| `nucleo/escondite.js` | Estar escondido, para cualquier tipo: quién ve a cuántos metros, la suerte cuando tira |
| `nucleo/agua/armada.js` | La flota de la computadora (parte 10, puntos 3 a 8) |
| `tools/edificios/flota.mjs` | Los tres cascos, el periscopio y el torpedo |
| `pruebas/rueda.mjs`, `escondite.mjs`, `mando/flota.mjs` | La rueda y la playa; la regla de esconderse, guardada y repetida; el tablero con mouse y teclado |

Tocado de los comunes: en el núcleo `tablas.js`, `datos.js`, `partida.js`, `combate.js`, `marcha.js`, `estratega.js`, `agua/cruce.js`, `agua/orilla.js`, `agua/flota.js` y una línea en `propio/ASC.js`, `NAS.js`, `FCU.js` y `ventajas.js` (lo de tierra no sube al barco); en el mando `fichas.js`, `ley.js`, `seleccion.js`, `entrada.js`, `radar.js`, `panel.js`, `hud.js`, `mapas.js`, `final.js`, `consejos.js`, `iconos.js` y `estilo.css`; en la vista `barcos.js`, `edificios.js`, `modelosedi.js`, `unidades.js`, `marcas.js`, `efectos.js`, `fx/capas.js`, `sonido.js` y `son/recetas.js`.

**Los tres archivos que pedía esta parte ya están**, en `src/nucleo/agua/`: `cruce.js`, `pesca.js` (el Carguero usará lo mismo) y `flota.js`. **Todo cuelga de `mapa.agua`**: sin eso no corre nada y la Estepa no cambia. Lo que sigue es la lista de dónde se tocó, como se escribió antes de hacerlo:

**De los comunes, lo mínimo:**
- **Caminos** (`nav.js:41, 55, 67-69, 109, 135`): la red de barcos ya está y no hizo falta tocar nada (`agua/red.js`). Falta que en las dos de siempre el agua pase a ser suelo que se cruza: cuatro veces más caro donde también se llega por tierra, igual que la tierra donde no (lo dice el mapa), y que `ve` no corte camino por ella. Así tierra e islas son **una sola zona**: con dos redes secas, el bando que quedaba en la mitad más chica no podía sacar ni un obrero [M]. **Ningún paso puede costar más de 63**: el buscador tiene 64 casilleros (`nav.js:19`) y con el agua a cuatro llegaba a 180 en una punta [M].
- **Permiso**: cada tierra lleva un número; si el destino es otra y no hay permiso, no se va. **No es un solo lugar:** `_campos` (`partida.js:158-166`) sólo lo usa la tropa con orden de moverse. Los obreros que juntan, levantan o reparan, y el que persigue, piden camino por `flujoDe` (`partida.js:198`, `marcha.js:110`, `obreros.js:208`): se pregunta también ahí, o un obrero mandado a la chatarra de La isla cruza sin Astillero.
- **Lo que se borra solo** (`propio/reglas.js:90-95`): con facciones, `rehace` devuelve `freno`, `mudo` y `visto` a su neutro cada 4 pasos y después los escriben las dos leyes. Lo de ir a flote y el Submarino escondido van ahí adentro, después de las leyes.
- **No verlo** (vista, radar y selección): `visto` no lo mira nadie en `src/vista`, `src/mando` ni `main.js`. Un filtro en `unidades.js`, `radar.js` y `seleccion.js`.
- **Nacer** (`partida.js:86-96`, `edificios.js:93-94`): la gente no nace en el agua, y el barco sí.
- **A flote no se frena** (`marcha.js:35-37`): hoy, con el blanco a tiro, se planta. A flote sigue hasta pisar.
- **Clase:** una tabla `F.red[tipo]` y que pregunten ahí `partida.js`, `marcha.js` y `formacion.js`. Es lo más delicado: hace falta una prueba que ponga un barco en cada orden y mire que nunca pise tierra.
- **Tablas:** `tablas.js:24-47`, `datos.js:9-13, 35-71, 77, 87`. Los tipos, al final de la lista y con claves nuevas: `car`, `bar` y `arp` son del plan viejo.
- **Golpe:** `combate.js:26, 109-110` parte al medio el daño del que está a flote; `:124`, el pueblo que rinde un barco queda vacío.
- **Computadora** (`estratega.js`): los siete puntos de la parte 10. A qué pueblos va se decide en `queda` (`:154`).
- **Vista de las unidades** (`vista/unidades.js`): elige el modelo por el lugar en la lista de tipos; hay que mirarla al sumar los barcos.
- **Fuerza** (`economia.js:18-21`): no suma barcos ni lo que va a flote. Con eso salen bien solas la toma, los asaltos y la rendición.
- **Construir:** `propio/comun.js:36-39`, el motivo «orilla».
- **Pantalla:** `fichas.js:70`.

---

# 13. Lo que estaba abierto, ya decidido

Quien hace el juego contestó que sí a las tres recomendaciones, con un agregado en la segunda:

1. **En El Estrecho, el que ignora el agua gana de 30 a 40 de cada 100**: se siente, y todavía se puede jugar por tierra. En Los Canales el agua es obligatoria siempre: sin Astillero no se cruza.
2. **El Submarino va escondido**, y lo descubren una Escolta, una Nave o un Astillero cerca. **Además, sin Escoltas enemigas, tiene 30 % de probabilidad de ser descubierto después de cada ataque.**
3. **Salimos con cuatro barcos**: Pesquero, Escolta, Submarino y Crucero. Acorazado y portadrones, después.
