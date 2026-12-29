# La cosecha lenta, en cuentas

Medido con el juego de verdad: Normal contra Normal, en la Estepa. Los números sueltos son medianas. Las metas se midieron con 200 partidas del juego como quedó (semillas 97001 a 97100 y 100001 a 100100; las segundas, después de cerrar todos los números) y las tablas de minuto a minuto, con las 60 primeras. Cuando se cambió cuánto tarda en repararse el Centro y dónde entra una Huerta, las metas se midieron otra vez con las mismas 200, y son las que están acá; las tablas de minuto a minuto son de antes de ese cambio. Y otra vez, con las mismas, cuando la computadora dejó de rendirse mientras le cuentan los cinco pueblos: lo único que se movió es el final, medio minuto más tarde y muchas más veces por el Centro o por los pueblos. Los números del juego viven en `src/nucleo/tablas.js`: si cambia alguno, esto se vuelve a medir.

## Cómo se juega

- **Cada obrero junta poco y trae de a poco.** Lleva 6 por viaje. Descargando en el Centro junta 20 por minuto; con un Depósito pegado al campo, 34. Ese Depósito cuesta 100 y con diez obreros se paga en 45 segundos: es la primera decisión que se nota.
- **Crecer es sacar obreros sin parar.** Cuestan 50 de comida y salen cada 25 segundos. La computadora tiene 14 a los 5:00, 24 a los 10:00 y 34 a los 15:00. Tener el Centro parado dos minutos al principio se paga toda la partida.
- **La comida fácil se termina** a los 12:00. De ahí en más sale de las Huertas, que se gastan: cada siembra da 300 de comida, y la que sigue cuesta 50 de chatarra. Se resiembran solas si alcanza.
- **Pasar de etapa duele.** Se junta para eso, y mientras tanto el Centro no saca obreros. Desde Ciudad, cada etapa mejora a toda la tropa.
- **El segundo Centro** saca otra fila de obreros y sube el techo de gente de 60 a 80. No hay un tercero.
- **Los pueblos vacíos se abren a los 2:30.** Cada uno da 18 por minuto. Lo que valen es el lugar: los campos de al lado, y poder construir ahí.
- **La plata alcanza justo** para el Centro y un edificio de guerra trabajando. El segundo edificio de guerra, la etapa y las mejoras se eligen.

## Antes y ahora

| Qué | Antes | Ahora |
|---|---|---|
| Lo que junta un obrero por segundo de trabajo | 1,4 | 0,64 |
| Carga por viaje | 20 | 6 |
| Obrero | 70 de comida, 46 s, 60 de vida | 50, 25 s, 150 de vida |
| Lugares en el trigal, los fierros y la veta de casa | 4, 6 y 2 | 10, 10 y 4 |
| Lugares en los campos de afuera | 4 | 6 los de los costados, 5 los del medio |
| Trigal y fierros de casa | 6.000 y 8.000 | 2.400 y 6.000 |
| Campos de afuera | 5.000 a 8.000 | 3.000 a 6.000 |
| Huerta | 90, comida sin fin, 2 obreros | 50, da 300, resembrar cuesta 50, 3 obreros |
| Herramientas | +25 % cada una; 200, 450 y 800 | +15 %; 300, 500 y 800, y la tercera pide Meganación |
| Lo que juntan de más por etapa | 15 % | 1 % |
| Lo que mejora la tropa por etapa | nada | 10 % en Ciudad, 30 % en Meganación |
| Centro | 300 de comida y 400 de chatarra, sin tope | 100 y 250, hasta dos |
| Techo de gente | 60 | 60, y 80 con el segundo Centro |
| Vivienda | 100 | 80 |
| Depósito | 120 | 100; además tira y esconde a 4 obreros |
| Ciudad | 700 de comida y 300 de chatarra | 550 y 250 |
| Meganación | 1.100, 700 y 400 de litio | 700, 400 y 250 |
| Tanque | 600, 60 s | 600, 65 s |
| Producción en serie | el tanque sale 62 % | sale 70 % |
| Pueblo vacío | se toma desde el principio, en 10 s | desde los 2:30, en 15 s |
| Lo que da un pueblo | 60 por minuto | 18 por minuto |
| Ganar por los cinco pueblos | desde los 10:00, 10 minutos | desde los 16:00, 5 minutos |
| Explorador | pega 6 y llega a 28 m; uno solo espanta a los obreros | pega 7 y llega a 22 m; uno solo no espanta |
| Antitanque | llega a 34 m | a 38 m |
| Defensas | en todo lo que se puede construir | a menos de 66 m del Centro o de 34 m de un pueblo propio |
| Reparar el Centro del 10 al 100 % | 90 s con un obrero, 45 con tres; empieza a los 8 s sin golpes | 225 y 112; empieza a los 20 s |
| Dónde entra una Huerta | en cualquier lugar donde se construye | a menos de 60 m de un Centro o un Depósito propio, aunque esté en obra |

Y lo que resulta (lo de antes, con 30 partidas del juego viejo, semillas 63001 a 63030):

| Qué | Antes | Ahora |
|---|---|---|
| Obreros a los 5:00, 10:00, 15:00 y 20:00 | 10, 14, 20 y 20 | 14, 24, 34 y 34 |
| Entra por minuto a esas horas | 784, 1.266, 1.985 y 2.049 | 426, 721, 994 y 1.284 |
| Tropa a esas horas | 5, 7, 11 y 12 | 4, 7, 9 y 12 |
| Villa, Ciudad y Meganación | 4:17, 10:37 y 18:51 | 5:17, 12:51 y 21:37 |
| Primer tanque | 6:18 | 8:51 |
| Tanques en toda la partida, entre los dos | 35 | 14 |
| Caja desde los 10:00 | 1.357; una de cada diez veces, más de 10.500 | 872; una de cada diez, más de 2.350 |
| Duración | 34:03; 24 de 30 antes de los 45:00 | 31:54; 194 de 200 |

## Minuto a minuto

| Min | Obreros | Entra | Caja (comida, chatarra, litio) | Gente / cupo | Tropa | Pueblos | Etapa |
|---|---|---|---|---|---|---|---|
| 1 | 8 | 84 | 334 (228, 100, 6) | 9 / 20 | 0 | 0 | Campamento |
| 2 | 10 | 162 | 190 (105, 79, 12) | 14 / 20 | 1 | 0 | Campamento |
| 3 | 12 | 245 | 120 (46, 56, 12) | 18 / 20 | 4 | 1 | Campamento |
| 4 | 14 | 366 | 263 (145, 81, 28) | 20 / 28 | 4 | 2 | Campamento |
| 5 | 14 | 424 | 203 (63, 70, 57) | 20 / 28 | 4 | 2 | Campamento |
| 6 | 15 | 467 | 333 (43, 212, 96) | 22 / 28 | 5 | 2 | Villa |
| 7 | 17 | 510 | 336 (73, 122, 142) | 25 / 28 | 5 | 2 | Villa |
| 8 | 20 | 594 | 216 (52, 85, 89) | 29 / 36 | 5 | 2 | Villa |
| 9 | 22 | 636 | 307 (68, 124, 98) | 33 / 44 | 6 | 2 | Villa |
| 10 | 24 | 715 | 398 (102, 155, 140) | 36 / 44 | 7 | 2 | Villa |
| 11 | 26 | 793 | 629 (258, 170, 169) | 38 / 52 | 8 | 2 | Villa |
| 12 | 26 | 838 | 599 (174, 163, 222) | 37 / 52 | 7 | 2 | Villa |
| 13 | 27 | 817 | 498 (109, 130, 184) | 40 / 56 | 8 | 2 | Ciudad (60 %) |
| 14 | 29 | 872 | 540 (106, 197, 200) | 45 / 56 | 8 | 2 | Ciudad (90 %) |
| 15 | 34 | 993 | 576 (155, 159, 187) | 49 / 64 | 10 | 2 | Ciudad |
| 16 | 34 | 1.108 | 593 (217, 147, 165) | 51 / 64 | 10 | 2 | Ciudad |
| 17 | 34 | 1.190 | 663 (349, 161, 109) | 54 / 64 | 11 | 2 | Ciudad |
| 18 | 34 | 1.231 | 792 (459, 225, 110) | 55 / 64 | 12 | 2 | Ciudad |
| 19 | 34 | 1.269 | 975 (571, 310, 113) | 56 / 72 | 12 | 2 | Ciudad |
| 20 | 34 | 1.270 | 864 (358, 369, 94) | 56 / 72 | 12 | 2 | Ciudad (87 %) |
| 22 | 36 | 1.310 | 1.067 (373, 426, 144) | 60 / 72 | 12 | 2 | Meganación (61 %) |
| 24 | 41 | 1.452 | 1.097 (631, 243, 126) | 66 / 80 | 11 | 2 | Meganación (73 %) |
| 26 | 44 | 1.680 | 1.267 (773, 267, 194) | 70 / 80 | 13 | 2 | Meganación (78 %) |
| 28 | 45 | 1.626 | 1.322 (816, 268, 293) | 73 / 80 | 12 | 2 | Meganación (80 %) |
| 30 | 45 | 1.603 | 1.189 (685, 230, 419) | 74 / 80 | 12 | 2 | Meganación (88 %) |

«Entra» es lo juntado en el último minuto. Ruido de la mediana (95 %, con las 200): a los 10:00, de 715 a 726 de entrada y de 7 a 8 de tropa; a los 15:00, de 980 a 1.004 y de 8 a 9; a los 20:00, de 1.266 a 1.299 y de 11 a 13; el final, de 31:08 a 32:19. Los obreros se mueven uno, a lo sumo.

Cuándo pasa cada cosa (entre paréntesis, la mitad del medio): Cuartel 1:05 · Depósito 2:39 · primer tiro entre tropas 3:45 · Villa 5:17 (5:12 a 5:32) · primer choque de dos contra dos 5:57 · Fábrica 6:35 · primer tanque 8:51 (8:33 a 9:09) · primera Huerta 9:23 · se acaba el trigal de casa 12:01 · segundo Centro 12:50 (10:56 a 13:49) · Ciudad 12:51 (12:30 a 13:11) · Herramientas 14:34, 18:00 y 24:46 · Arsenal 15:06 · Meganación 21:37, contando a los que no llegan · se acaban los fierros de casa 22:24 · Bestia 26:56 · cupo lleno 27:17 · final 31:54 (29:47 a 33:58). De las 200, 90 terminan sin Centros, 70 porque una se rinde, 39 por los cinco pueblos, y una no termina en una hora; antes, 51, 126, 22 y una.

## En qué se va, sumado hasta cada hora

| Hasta | Juntó | Obreros y Viviendas | Depósitos y Huertas | Centro | Etapas | Herramientas | Fábricas y demás | Defensas | Armamento | Tropa | Tropa viva |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 5:00 | 1.274 | 575 | 197 | 0 | 18 | 0 | 180 | 0 | 0 | 396 | 267 |
| 10:00 | 4.198 | 1.221 | 348 | 6 | 350 | 68 | 480 | 0 | 0 | 1.595 | 994 |
| 15:00 | 8.489 | 1.713 | 657 | 303 | 1.137 | 169 | 617 | 218 | 113 | 2.932 | 1.500 |
| 20:00 | 14.495 | 1.959 | 775 | 335 | 1.330 | 719 | 973 | 287 | 868 | 5.159 | 2.318 |
| 25:00 | 21.487 | 2.475 | 1.026 | 350 | 2.187 | 1.231 | 1.105 | 578 | 1.112 | 8.126 | 2.685 |
| 30:00 | 29.579 | 2.750 | 1.246 | 350 | 2.331 | 1.460 | 1.368 | 889 | 1.600 | 11.421 | 2.767 |

Son promedios. Lo que falta para cerrar es la caja, las resiembras (50 cada una) y lo que se pierde en el trueque. Hasta los 10:00, casi un tercio va a gente y Viviendas; de ahí a los 20:00, la tropa se lleva la tercera parte.

## ¿Alcanza justo?

Lo que gasta por minuto un edificio que no para: Centro 120, Cuartel 210, Fábrica con tanques 554 (775 con la producción en serie). Las Viviendas para esa gente, unos 25 por cada uno.

| Min | Entra | Alcanza para | No alcanza para |
|---|---|---|---|
| 3 | 245 | Centro y medio Cuartel | los dos sin parar (380) |
| 5 | 426 | Centro y Cuartel (380) | eso y juntar para Villa |
| 10 | 721 | Centro y Fábrica (724, con lo justo), o Centro, Cuartel y Herramientas | las tres cosas (960) |
| 15 | 994 | un Centro, Fábrica y Cuartel (959) | eso y el segundo Centro (1.100), las mejoras y las resiembras |
| 20 | 1.283 | Centro, Fábrica en serie y Cuartel (1.180), con las resiembras | eso y juntar para Meganación |

## ¿Se paga?

- **Un obrero más.** Cuesta 50, más 10 de su parte de Vivienda, y 25 s de Centro. Se paga en tres minutos si descarga en el Centro, y en 1:45 con el Depósito pegado. A los 20:00 cada uno trae 37 por minuto. Lo que lo frena es el techo de gente, no el precio.
- **Un Depósito** (100). Pegado al campo, esos obreros juntan 66 a 72 % más: 34 por minuto cada uno en vez de 20, medido con cuatro y con diez en el trigal y en los fierros. Con diez se paga en 45 segundos; con cuatro, en menos de dos minutos.
- **Herramientas** (+15 % cada nivel). La primera (300) da unos 100 por minuto a los 10:00 y vuelve en tres minutos; a los 15:00, en dos. La segunda (500), a los 18:00, en poco más de tres. La tercera (800), a los 24:45, en casi cinco.
- **Una Huerta** (50, y 50 cada siembra). Da 300 de comida, en unos tres minutos y medio con tres obreros: cada resiembra devuelve seis por uno, pero saca chatarra. Sin resembrar rinde la tercera parte.
- **El segundo Centro** (350, siete obreros). Otra fila de obreros, 12 lugares, 20 más de techo, y sirve de Depósito. A un jugador bueno le cambia la partida: contra él mismo sin segundo Centro, el que no lo hace gana 4 de cada 100 (± 3, 50 partidas, semillas 99001 a 99025 de los dos lados). La computadora no lo sabe aprovechar: le deja más plata, pero gana lo mismo con él que sin él.

## ¿Duele pasar de etapa?

Villa son 350 y 40 s sin sacar obreros: 50 segundos de todo lo que entra. Ciudad, 800 y 60 s: un minuto. Meganación, 1.350 y 90 s: un minuto y tres. Se ve en la línea de tiempo: de los 10:00 a los 13:00 la tropa casi no crece, porque se junta para Ciudad y a la vez hay que levantar las Huertas; y de los 19:00 a los 24:00 tampoco, por Meganación.

## ¿Cambia el resultado?

La misma partida seguida dos veces, con el problema y sin él, primero de un lado y después del otro. Con el problema, lo parejo sería ganar 50 de cada 100. Entre paréntesis, el error; la que no termina en una hora cuenta media. Semillas 93001 a 93030.

| Qué | Gana | Partidas |
|---|---|---|
| Pierde 5 obreros a los 8:00 | 23 de cada 100 (± 5) | 60 |
| Tiene el Centro parado de 1:00 a 3:00 | 25 de cada 100 (± 5) | 60 |
| Pierde 10 obreros a los 16:00 | 37 de cada 100 (± 4) | 60 |
| Pierde 10 obreros a los 22:00 | 48 de cada 100 (± 2) | 54 |
| Nunca pega un Depósito a un campo de casa | 3 de cada 100 (± 2) | 60 |
| Nunca hace Herramientas | 37 de cada 100 (± 5) | 60 |
| Nunca hace el segundo Centro | 50 de cada 100 (± 5) | 60 |
| Nunca pasa a Ciudad | 2 de cada 100 (± 2) | 60 |
| Nunca pasa a Meganación | 31 de cada 100 (± 4) | 60 |

## Cómo le va a cada quien

Cuatro jugadores de mentira contra cada nivel. Son programas que mandan con las mismas órdenes que una persona; miden si un nivel quedó más duro o más blando, no cómo le va a ir a alguien de verdad. Al correcto y al bueno hubo que enseñarles a poner primero los Depósitos pegados a los campos de casa: con 6 de carga, el que no lo hace no es bueno. Entre paréntesis, el error. Las dos filas de «todas» son de antes del último cambio.

| Quién | Contra | Gana | Partidas | Duración |
|---|---|---|---|---|
| Torpe (mira cada 8 s, se olvida de la mitad) | Fácil | 68 de cada 100 (± 4); 1 no terminó en una hora | 120 | 31:07 |
| Correcto (mira cada 3 s) | Fácil | todas | 30 | 20:04 |
| Correcto | Normal | 58 de cada 100 (± 5); 1 no terminó en una hora | 120 | 33:19 |
| Bueno (mira cada segundo, cura los tanques) | Normal | 78 de cada 100 (± 5) | 60 | 30:17 |
| Otro bueno, escrito aparte | Normal | 85 de cada 100 (± 6); 1 no terminó en una hora | 40 | 32:38 |
| Bueno | Difícil | 47 de cada 100 (± 6) | 60 | 31:00 |
| Difícil | Normal | 90 de cada 100 (± 5); 1 no terminó en una hora | 40 | 31:30 |
| Normal | Fácil | todas | 30 | 20:52 |

Antes no terminaban en una hora 15 de 120 entre el torpe y el Fácil, 4 de 60 entre el correcto y el Normal y 4 de 40 entre el otro bueno y el Normal. Eran tres cosas. El Fácil se quedaba quieto con sus cuatro pueblos frente a uno que ya no podía: ahora cierra a los 45:00. El Normal arrinconado no se rendía por tener más obreros que el otro: ahora eso deja de contar a los diez minutos. Y el Centro golpeado amanecía entero: el otro bueno, que pega y vuelve, no llegaba a voltearlo. Con la reparación de antes y todo lo demás igual, esas 4 partidas siguen sin terminar y gana 65 de cada 100; con la de ahora, 83, que después quedó en 85.

La caja de los dos buenos queda por debajo de 1.700 hasta los 22:00. Después se separan: el que está escrito aparte no pasa nunca de 2.100 de mediana, y al otro le sobra desde los 25:00: 2.709 a esa hora, 3.265 a los 30:00 y más de 4.000 en las partidas que siguen a los 33:00.

## Cómo juega el Fácil

Es el nivel de quien recién empieza, y tiene que sentirse vivo sin ser duro. Todo sale de `caracter()` en `src/nucleo/estratega.js`.

- **Crece despacio.** 10 obreros, y uno más en cada etapa: 11, 12 y 13. Antes se quedaba en 10 toda la partida.
- **Tropa, poca.** Hasta 3, 4, 5 y 6 según la etapa, y hasta 2, 3, 3 y 4 pueblos. Una sola artillería.
- **Sale a pelear con poco.** Desde los 6:00 a 7:30, cada dos minutos y medio a tres y medio, van dos o tres: al pueblo que menos les cueste; si no hay ninguno, a algo suelto del otro o a asomarse a su base. Antes, con menos tropa que el otro no salía nunca más.
- **Afloja.** Entre los 26:00 y los 30:00 empieza a reponer cada vez menos, hasta quedar en 2: el que juega distraído termina ganando.
- **Y si nadie cierra, cierra él.** A los 45:00 vuelve a su tropa de siempre y va por los cinco pueblos.
- Para ir a la base del otro pide más ventaja que antes: 2,4 veces lo que hay enfrente, y no 1,8.

Contra alguien que junta y toma pueblos pero no ataca (el torpe, con la orden de atacar apagada; semillas 1 a 8, hasta los 20:00): sale 5 veces y toma algún pueblo en las 8 después de los 5:00. Con las reglas de antes salía 1,3 veces y tomaba alguno en 2 de las 8. Contra el torpe entero, de los 0 a los 10:00 llega a lo del otro 1,2 veces; antes, 0,3.

## Nadie se queda sin salida

- Sin un solo obrero, o sin ningún lugar donde juntar, el Centro junta solo 0,5 por segundo hasta tener para un obrero o para una Huerta. Y el primer obrero sale aunque la tropa ocupe todos los lugares.
- La computadora Normal que ya no puede volver se rinde: desde los 25:00 a 30:00 según el general, con un pueblo o ninguno, menos de tres cuartos de la tropa del otro y a lo sumo dos obreros más, durante dos minutos y medio a cinco (diez minutos después de esa hora los obreros ya no cuentan: ella tiene 45, y contra una persona que juega con 38 no se rendía nunca); o desde los 16:00 si no le queda casi nada (menos del 27 % de la tropa del otro). No se rinde mientras el otro tiene en marcha la cuenta de los cinco pueblos: el que la está mirando la ve terminar. En 60 partidas (semillas 100001 a 100060) se rinde 25 veces, nunca antes de los 24:10. Tampoco estando pareja: cuando todavía se rendía con la cuenta en marcha fueron 38 de esas 60, en la más pareja tenía el 64 % de la tropa del otro, y seguidas desde ahí sin dejarla rendirse perdió las 38.
- Si no hay chatarra para resembrar, la Huerta queda en rastrojo y rinde un tercio. Con 100 de comida, el trueque da justo una siembra.
- Si se acaban todos los fierros del mapa, el trueque cambia comida por chatarra a mitad de precio.

## Lo que no llegó

- **A un jugador bueno le sobra plata al final.** La meta era menos de 2.400 a cualquier hora. Uno de los dos cumple (2.082 en su peor minuto) y el otro no: pasa a los 25:00, tiene 3.265 a los 30:00 y sigue subiendo, casi todo comida y litio. Entre dos computadoras pasa algo parecido, más chico: la caja está en 872 de mediana desde los 10:00 (la meta es menos de 1.200), pero entre los 25:00 y los 35:00 anda por 1.450.
- **Volver de atrás cuesta.** El que a los 15:00 tiene dos pueblos menos gana 11 de cada 100 (± 3), y 15 de cada 100 (± 2) si se suman las 640 partidas que se jugaron con versiones casi iguales. Se buscaban 20 a 25. Con menos del 70 % de la tropa del otro a esa hora gana 21 de cada 100 (± 4); antes, 14. A los 20:00, con dos pueblos menos, ya casi no se da vuelta.
- **La primera pelea en grupo llega a los 5:57.** El primer tiro entre tropas es a los 3:45, pero son soldados sueltos que se cruzan yendo a los pueblos; dos contra dos antes de los 5:00 hay en 41 de cada 100 partidas.
- **Los primeros 26 segundos no traen nada nuevo**: hasta que sale el primer obrero, lo que hay para hacer es gastar la caja del arranque. Es la única espera de más de 20 segundos.
- **La tropa está en el borde de abajo.** A los 15:00 la meta es 9 a 14: con las 200 partidas da 9, pero en la segunda tanda sola dio 8. A los 20:00 la meta es 12 a 18 y da 12, con ruido de 11 a 13.
- **El segundo Centro no le mejora la chance a la computadora**: sin él gana 50 de cada 100 (± 5). La regla sirve, porque a un jugador bueno sí se la mejora; lo que falta es que ella sepa usarlo.
- **Lo que se probó para estas dos cosas y no sirvió.** Para volver de atrás, dos cosas, desde los 15:00 con dos pueblos menos (38 partidas, semillas 101001 a 101070, cada una seguida de las tres maneras): que el de atrás junte igual para Meganación, 21 de cada 100 contra 18 sin cambios (diferencia de 3, ± 5); que salga por un pueblo flojo en vez de esperar en casa, 21 contra 18 (3, ± 6). Para el segundo Centro, cuatro, desde los 20:00 y de un solo lado: ningún obrero de más en Meganación, 54 de cada 100 (± 4, 14 semillas de los dos lados); 3 en vez de 10, 42 (± 5, 13 semillas); 16, 48 (± 8, 13 semillas); cambiar antes en el trueque lo que sobra, 51 (± 2, 50 semillas). Ninguna pasa de dos errores: quedó como estaba.
- **Perder 10 obreros a los 22:00 ya no cambia nada** (48 de cada 100, ± 2). A los 8:00 y a los 16:00, que es lo que pide COSECHA.md, sí.
