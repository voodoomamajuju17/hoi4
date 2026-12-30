# La guerra en el mapa del mundo

**En una frase:** movés dos ejércitos y una flota por el mapa, elegís con qué atacar y qué dejar cuidando, y lo que mandaste es lo que aparece en el campo desde el primer segundo.

**Cómo se ve:** `maqueta-guerra.html`, al lado de este archivo. La primera vista es el mapa; con «Atacar el Altiplano» se abre la segunda.

**De dónde sale cada número.**
- `[M]` medido: batallas enteras del juego, computadora contra computadora, con las reglas comunes y en La Estepa. Son 12 por caso: cada porcentaje puede errarle por 28 puntos.
- `[G]` guerra simulada: entre 200 y 400 guerras que tiran las batallas con la fórmula de la regla 17, con la computadora en tu lugar. Sirve para el ritmo de la guerra, no para el combate.
- `[P]` papel. `[O]` a ojo, hasta que se pruebe.

Los guiones están en `simulador/guerra-mapa/`: `batalla/` (cómo arranca una batalla), `plan/` (batallas) y `cierre/` (`g4.mjs`, las guerras; `chance.mjs`, la fórmula; `tablas.mjs`, las tablas; `arma.mjs`, la maqueta). Las guerras del plan se corren con las perillas del cierre, no con las que trae el archivo: `node cierre/g4.mjs 400 '{"HUNDE":2,"P":{"base":1.7,"cas":0.45,"fab":0.5,"def":1,"pto":0,"cap":0}}' --corto`.

**Las ocho reglas, si se lee una sola parte:**
1. Todo se mide en **carga**: un Fusilero 1, un Tanque 12. Un ejército lleva 20. En el mapa, 1 de carga cuesta 1 de plata.
2. **Lo que mandás está desde el arranque**, al lado de la base de siempre: Centro y seis obreros.
3. **El que defiende siempre tiene** Cuartel, dos Nidos y milicia, más lo que hayas puesto.
4. Cada región tiene **dos lugares para obras**, y cada obra se ve en el campo.
5. **Ganar devuelve** lo que quedó vivo y la mitad de lo que cayó. **Perder**, sólo lo que se salvó.
6. La batalla **la jugás o la delegás**, con la chance a la vista.
7. La flota cruza ejércitos, bloquea y **pelea en la costa**. Flota contra flota se resuelve solo.
8. Elegís un rival. **Ganás cuando cae su capital, y perdés si cae la tuya.**

---

# 1. Qué se pidió y dónde está

| Lo que pediste | Regla |
|---|---|
| «Tipo Iron Harvest / los Total War. Hay guarnición y ejércitos» | 4 y 9 |
| «Muevo mi ejército, que tiene una capacidad de tropas, y elijo con qué atacar, cómo se refuerza» | 4 a 8, 12 y 13 |
| «Esas tropas están desde el inicio + construcción de bases» | 14 |
| «Reforzar las regiones sin ejército activo metiendo tropas en la guarnición» | 10 |
| «El que defiende tiene que empezar con algún edificio + defensas» | 15 |
| «Se puede ir mejorando eso en el juego» | 19 y 20 |
| Lo construido se pierde, con algún bonus por lo construido y por cómo peleaste | 23 |
| Superarma sólo en capitales | 31 |
| Batallas de media hora, y crecer a la Age of Empires 2 | 14 a 16 |
| En el mapa, ejército y guarnición iguales para las diez; a ninguna le falta nada | Todas. Lo propio, en la parte 5 |
| «Que al ganar se recupere una parte» | 21: la mitad |
| La flota lleva ejércitos y pelea en la costa; dos que se cruzan se resuelven solas, y el ejército se hunde en la misma parte | 25 a 30 |

---

# 2. Las reglas

## La cuenta de todo

**1. Carga** es lo que la unidad cuesta en la batalla, dividido 50 `[P]`: **Fusilero 1 · Antitanque 2 · Explorador 3 · Artillería 8 · Nave 9 · Tanque 12**. La única de cada facción, entre 3 y 7. **La bestia no viaja**: son 34, más que un ejército entero.

**2. Una sola plata.** Una región paga por turno la suma de su gente, su industria y su combustible (están en `mapa.js`) dividida 3 y redondeada: de 1 a 4. Tu capital, 4 más. Arrancás con 10 y entran unas 13 por turno; sobre el final, unas 22 `[G]`. No se juntan más de 40 `[O]`.

**3. No hay mantenimiento.** Un ejército cuesta lo que cuesta rellenarlo.

## El ejército

**4.** Es una ficha con un general, y va uno por región. **Tenés dos; con 7 regiones, un tercero, y nunca más** `[G: al turno 20 se tienen 7]`. El primero sale lleno de la capital: 7 Fusileros, 3 Antitanques y 2 Exploradores (19). El segundo, 4, 2 y 1 (11).

**5. Lleva 20 de carga.** Con 2 batallas ganadas lleva 23, y con 4, 26. No cuentan las cantadas (90 % o más). Si queda en cero se pierde el general; al turno siguiente sale otro de la capital, vacío. *Con 20 por lado la batalla dura media hora; con 34, 21 minutos* `[M]`.

**6. Una cosa por turno:** marchar (hasta 2 regiones propias), atacar (una propia y entrar a la ajena), reponerse (quieto) o embarcarse.

**7. Reponer.** Cada región te vende hasta **8 de carga por turno; con Fábrica, 16**. Artillería, Nave y Tanque salen sólo donde hay Fábrica `[O]`.

**8. Tierra recién tomada:** dos turnos sin comprar tropa ni hacer obras. La milicia vuelve de a un tercio por turno.

## La guarnición

**9. Milicia:** cada región tiene gratis 4 Fusileros y 2 Antitanques (8 de carga). La única sin milicia es la recién tomada.

**10. Puesto:** hasta **6 de carga más**, de lo que quieras. Se compra ahí, o lo deja un ejército al pasar, gratis. También lo puede levantar.

**11. Si hay un ejército parado ahí, pelean todos juntos** desde el arranque.

## Atacar

**12. La hoja de ataque.** Con − y + elegís qué va. Lo que no va se queda en el puesto de donde salís, y sólo se puede dejar lo que entra ahí. Ves enfrente todo lo que hay, sin niebla, y la chance se mueve mientras elegís.

**13. El apoyo.** Un ejército en otra región pegada **entra a los 6:00**, con reloj y flecha a la vista. Uno por lado, vale también para el que defiende, y cada ejército apoya una vez por turno. **El que apoyó sale gastado**: si después ataca, va con lo que le quedó. *Lleva al que ataca de 3 a 6 ganadas de 11* `[M]`.

## La batalla

**14. El que ataca** arranca con su Centro, 6 obreros, 330 y 330, **y su tropa entera al lado**. Ocupa lugares como cualquier tropa, y trae las Viviendas justas para que te queden 6 libres. El resto lo levantás.

**15. El que defiende** tiene lo mismo, más **un Cuartel y dos Nidos siempre**, la milicia, el puesto, las obras y el ejército si estaba. Todo desde los 0:00. Las defensas del mapa no gastan su tope de cuatro.

**16. Los relojes** son los de la partida suelta, con tres cambios:
- **Sin tregua**, que juega en contra del que defiende `[M]`. Los pueblos siguen cerrados hasta los 2:30.
- **La computadora se retira desde los 8:00** si está perdida, con los números de hoy salvo dos: `RINDE.desde` 480 y `RINDE.con` 700.
- **A los 45:00 se retira el que ataca.**

Los cinco pueblos cuentan desde los 16:00, como siempre. **La mitad de las batallas dura más de 31 minutos; si hay apoyos, más de 21** `[M]`.

Lo que traés compra los primeros diez minutos, los pueblos y los fierros, y no decide solo: *a los 5:00 quedan vivos dos tercios, y a los 10:00, uno de cada cinco* `[M]`.

**17. La chance,** una sola fórmula para las dos partes y para la computadora:

> **carga de cada lado** = la que está desde el arranque + 0,3 del apoyo + 3 por barco `[O]`; los barcos nunca suman más que la tropa de tierra
> **puntos** = raíz de la diferencia (si es menos de 4, la mitad de la diferencia), con su signo **− 1,7** por el Cuartel y los Nidos **− lo que restan las obras**
> **chance** = 1 ÷ (1 + e^−puntos)

| Contra lo medido `[M]` | Fórmula | Batallas |
|---|---|---|
| 19 contra la milicia sola | 83 % | 17 de 24 |
| 19 contra la milicia y 8 más | 45 | 6 de 12 |
| Lo mismo, con apoyo de 19 | 78 | 19 de 24 |
| 20 con un Tanque, contra 16 | 57 | 7 de 12 |
| Con apoyo, contra 16, dos Cañones y dos obreros más | 45 | 6 de 12 |

**18. Tres botones: Jugarla · Que la resuelvan · Dejar la región.** El último, sólo si defendés: tu ejército se va entero, y la región se pierde. Con 90 % o más, delegar es seguro. Con 10 % o menos, también, pero en contra. Las batallas entre rivales se resuelven solas y las leés en el parte.

## Las obras

**19. Dos lugares por región, cuatro en la capital**, sin repetir:

| Obra | Plata | En el mapa | En el campo, cuando defendés | Resta |
|---|---|---|---|---|
| **Casas** | 12 | +1 por turno | Una Vivienda y un obrero más | 0,45 `[M: un cuarto de lo que restaron cuatro obreros]` |
| **Fábrica** | 16 | Vende 16 y tropa pesada | La Fábrica en pie: apenas pasás a Villa salen Tanques | 0,5 `[O]` |
| **Defensas** | 12 | Dibujadas en la región | Dos Cañones | 1 `[M]` |
| **Puerto** | 12, sólo costa | +1 por turno, y barcos | El Astillero en pie | 0, hasta medirlo |

**20.** Una obra por región y por turno. **Lo que se rompe en el campo queda roto en el mapa**; lo sano es del que gana. Si se delegó y no era segura, caen las Defensas.

## Después

**21. El que gana** recupera lo vivo **y la mitad de la carga que cayó**; elige cuáles. *Al final de una batalla pareja, al que gana le queda vivo el 5 %: con la mitad vuelve cerca del 53* `[M, 118 batallas]`.

**22. El que pierde** recupera sólo lo vivo, que al final es nada: 117 de 118 terminaron en cero `[M]`. **Lo que salva es retirarse a tiempo**: el botón manda todo al borde, vuelve lo que llega en 2:50, y dice cuánto se salva ahora. *A los 5:00 al que va perdiendo le queda el 63 %; a los 10:00, el 11* `[M]`. El ejército va a la región de donde vino, o a otra propia pegada que esté libre, o a su flota. **Si no hay ninguna, se pierde entero.**

**23. Lo que levantaste** se queda en el campo, con dos premios si la jugaste:
- **Ganando, te queda una obra** de las que tengas en pie al final, si hay lugar: Vivienda es Casas, Fábrica es Fábrica, dos defensas son Defensas, Astillero es Puerto.
- **1 de plata por cada pueblo tuyo** a los 15:00, ganes o pierdas. Si terminó antes, sólo cobra el que ganó.

**24. Delegada:** el ganador se queda con el 55 % (75 si era segura) y el perdedor con el 10. El apoyo pierde la mitad que el que peleó, y la flota del que pierde, un barco. **El que gana nunca pierde más carga que la que trajo el otro.** Es más o menos lo que da jugarla; **lo que resignás son los dos premios y poder retirarte**.

## El mar

**25. Diez mares**, y cada región de costa da a uno o más. Cubren los 39 pasos del mapa y 52 de las 64 regiones; de punta a punta son cinco pasos `[P]`. Tres pasos tienen **llave**: por ahí no pasa el enemigo del dueño de la región.

| Mar | Regiones que dan ahí (con la clave de `mapa.js`) | Se pasa a |
|---|---|---|
| Atlántico Norte `atn` | nyc bor gro esc edi lon dub gal ber blt | atm |
| Caribe `car` | ant bog lla nyc tex mex | atm · pas, llave Nueva Granada |
| Atlántico Medio `atm` | ant nyc his dub gal mgb sah lag nor | atn · car · ats · med |
| Atlántico Sur `ats` | nor spa bue pat mag lag con cab | atm · ara · pas, llave Magallanes |
| Mediterráneo `med` | his mgb gal rom blc ana nil | atm · ara, llave El Nilo |
| Mar de Arabia `ara` | nil cue cab ara per ind dec | ats · ben · med, llave El Nilo |
| Bengala `ben` | dec gan sin jav aus | ara · chi · pas |
| Mares del Sur `chi` | sin ich can fil jav kyu | ben · pan |
| Pacífico Norte `pan` | tok kyu hok cor pek sib yuk oes | chi · pas |
| Pacífico Sur `pas` | oes mex bog cus stg mag aus | pan · ben · ats, llave Magallanes · car, llave Nueva Granada |

**26. La flota.** Una por facción, de 1 a 4 barcos; arranca con 2. Mueve dos mares por turno y lleva 10 de carga por barco. Un barco cuesta 8 y se hace de a uno por turno, en Puerto. En Puerto nadie la toca `[O]`.

**27. Choque.** Dos flotas enemigas en el mismo mar chocan solas. La chance es el cuadrado de los barcos: 3 contra 2, 69 %; 4 contra 2, 80 `[P]`. El que pierde deja la mitad, para arriba, y se va a un puerto o a un mar libre; si no hay, se hunde. El que gana pierde la mitad de lo que hundió, para abajo. **Ves la chance antes, y después dos filas de siluetas** y un renglón: «Se hundieron dos. Se ahogaron 10 de carga».

**28. El ejército a bordo pierde la misma parte que su flota**, gane o pierda.

**29. Bloqueo.** Donde está sola tu flota, el enemigo no pasa sin chocar, y las regiones suyas que dan sólo a ese mar pagan la mitad. La que está en Puerto no cuenta.

**30. La flota en la batalla.** Si la región es de costa y tu flota está en ese mar, o en su Puerto, **entra desde el arranque, ataques o defiendas: una Escolta por barco**, en los fondeaderos de `AGUA.md`. Las que se hunden, se hunden también en el mapa. Un barco no toma pueblos ni llega a un Centro: sin tropa de tierra no se gana.
**Desembarco:** un turno para embarcar y navegar, y al siguiente se baja; el otro te ve venir. El ejército arranca entero, a flote, al lado de la flota. Si perdés, vuelve a los barcos lo que llegue.

**El campo sale solo:** desembarco, Los Canales; si hay barcos o la región tiene Puerto, El Estrecho; si no, La Estepa. 43 de cada 100 batallas salen con barcos `[G]`.

## Capitales, anarquías y final

**31. La capital** tiene Fábrica, Defensas y Puerto, el puesto lleno, la **Fortaleza** y la **superarma ya puesta: tira a los 14:00** y después cada 5:30. En la chance no resta: en la etapa 3 se mide, y si le saca más de 10 puntos al que ataca se le atrasa el reloj `[O]`. Una capital nunca es segura: siempre se tira el dado o se juega.

**32. Cae la capital, cae la facción.** El que la tomó se queda con la capital sola; lo demás pasa a ser anarquía, con sus obras y su guarnición. **Si a tu rival lo voltea otro, ése pasa a ser tu rival**, y la capital que tenés que tomar es la misma.

**33. Las 16 anarquías** tienen milicia y hasta 6 de puesto, según lo que rinde la región; las ciudades, además, Defensas. No salen nunca. En la batalla juegan con las reglas comunes: sin ventaja, sin poder y sin bestia.

**34. Ganar y perder.** Elegís tu rival entre tres, de cerca a lejos. Ganás si la capital que buscás es tuya; perdés si cae la tuya. **A los 24 turnos se cuentan las regiones tomadas**: las que tenés y no eran tuyas al empezar. Gana el que tenga más, y empatar es perder. *Quedarse quieto en casa gana 0 de 200; tomar unas cuantas y plantarse en el turno 9, 38 de 200. El rival más lejano de los tres es un poco más difícil: se gana 43 de cada 100, contra 50 del cercano* `[G]`.

**35. Que el grande no se coma todo.** Tres ejércitos como mucho, del mismo tamaño que los del chico; la tierra nueva floja; la capital sin regalo; y al que pasa de 10 regiones los demás lo prefieren, y se le avisa. *La más grande termina con 11 de las 64; en 8 de cada 10 guerras, entre 9 y 14* `[G]`.

**36. Pactos**, los del shooter: seis turnos, uno nuevo por turno, nunca con tu rival. Romperlo son ocho turnos sin que nadie firme. **Y como mucho te atacan una vez por turno.** Jugás primero; las demás, en un orden que se sortea cada turno.

## La computadora

**37.** Cobra lo mismo, paga lo mismo y ve lo mismo que vos. Cada turno:
1. Elige **un blanco** y lo sostiene de 3 a 5 turnos. Prefiere lo que rinde, lo que lleva a su rival y al que ya es grande.
2. Ataca si la chance pasa **60 %**; una capital, 45, o 30 si tiene dos ejércitos llenos pegados.
3. Si no llega, repone y se arrima. Cada turno lleno y quieto baja 5 puntos lo que pide, hasta 45.
4. A los tres turnos trabada, cambia de blanco.
5. Junta la flota en puerto y sale sólo si no hay enfrente una más fuerte.
6. Pone puesto en las tres regiones más amenazadas, y con lo que sobra hace obras.

**La dificultad** es cómo pelea en la batalla y desde qué chance se anima (70, 60 o 50 `[O]`). Nunca le da plata.

---

# 3. Lo que hacés en el mapa y lo que aparece en la batalla

| En el mapa | En el campo |
|---|---|
| Mandás un Tanque, 5 Fusileros y 3 Antitanques | Esos nueve, al lado de tu Centro, a los 0:00 |
| Dejás algo de puesto | Esa tropa, desde el arranque, cuando ataquen ahí |
| Un segundo ejército pegado | Llega entero a los 6:00, por el borde de su lado |
| Casas · Fábrica · Defensas · Puerto | Vivienda y obrero · Fábrica · dos Cañones · Astillero, ya hechos |
| La flota en ese mar | Una Escolta por barco |
| Bajás de los barcos | Los Canales, y tu ejército a flote, cruzando |
| Atacás una capital | Fortaleza y superarma, con su reloj |
| Un general con galones | Más tropa. No pega más fuerte |

**Una región por dentro.** La chance es la de un ejército recién salido (19 de carga) que ataca; el apoyo también es de 19 `[P, con la fórmula]`:

| Nivel | Lo que hay | Solo | Con apoyo | Apoyo y 3 barcos |
|---|---|---|---|---|
| **0. Pelada** | Cuartel, 2 Nidos, 4 Fusileros y 2 Antitanques | 83 % | 92 | 97 |
| **1. Con puesto** | Lo mismo y 6 de carga | 63 | 83 | 94 |
| **2. Una obra** | Y Casas: Vivienda y un obrero más | 52 | 75 | 91 |
| **3. Llena** | Y Defensas: dos Cañones | 29 | 53 | 78 |
| **4. Con ejército** | Y 19 de carga más, parados ahí | menos de 1 | menos de 1 | 6 |
| **Capital, con su flota** | Puesto, Fábrica, Defensas, Puerto y 2 barcos | 2 | 26 | 62 |
| **Capital, sin su flota** | Lo mismo, con los barcos hundidos o en otro mar | 28 | 52 | 78 |

**Pelada cae, llena pide dos ejércitos, y con un ejército adentro no se entra de frente.** Contra una capital con 20 adentro, un ejército de 23 con apoyo de 20 y cuatro barcos entra con 6 %. Si falla, igual le rompe los Cañones y le come casi la mitad de la tropa. El que apoyó ya no sirve para rematar (1 %); **un tercer ejército entero entra con 45**.

Llenar una región entera sale 30 de plata: dos turnos de cobrar. No alcanza para todas.

---

# 4. Una guerra en tres turnos

Sos el **Imperio**, en Buenos Aires. Tu rival es el **Reino Celeste**: su capital es Cusco.

**Turno 1. La tierra.** Tenés 10 y entran 13. Hacés Casas en Buenos Aires (12) y un barco (8). El Primer Ejército pasa por Chile y ataca **el Altiplano**: 19 contra la milicia. El Segundo apoya desde Tierra Guaraní; al Reino lo apoya el ejército de Cusco. **77 %.** La jugás, y cae su Centro. Te quedan vivos 3: con la mitad de lo que cayó, volvés con 11. Tenías una Vivienda en pie y cuatro pueblos: el Altiplano queda **con Casas** y cobrás 4.

**Turno 2. El mar.** En el Atlántico Sur apareció una flota de la Federación, dos barcos con 19 de carga a bordo: el turno que viene bajan en la Patagonia, que está pelada. Podés llenarle el puesto y esperarlos, o salir. Salís con tres barcos: 3 contra 2, **69 %**, y ganás. Se hunde uno de los dos, **se ahogan 10 de los 19** y el resto se vuelve a su puerto. Con la plata reponés 8 en el Segundo y ponés 6 en la Patagonia. El Reino repone en Cusco, mira el Altiplano, ve 11 % y no se anima.

**Turno 3. El cerco.** El Segundo, con 17, entra a **la Amazonia**, que es anarquía: 84 % con el Primero apoyando. La delegás. Ganás y vuelve con 9; de haberla jugado, te quedaba además una obra. La flota pasa por Magallanes, que es tuya, al Pacífico Sur. Cusco da sólo a ese mar: **paga la mitad**.
Ya estás pegado a Cusco por dos lados. Con dos ejércitos de 20 y tres barcos tenés 66 % si su ejército salió, y menos de 1 si está adentro. La pregunta del turno 4 es **qué hacés para que ese ejército salga**.

---

# 5. Las diez

Las diez usan las mismas reglas, el mismo ejército, la misma guarnición y la misma flota. Cada una cambia **una** cosa del mapa, la que sale de su ventaja. Sus ventajas de batalla (`FACCIONES.md`) ya vienen puestas en el campo; los poderes son sólo de la batalla.

| | En el mapa del mundo | Su única viaja como |
|---|---|---|
| **EFE** · Imperio | **Taller de campaña.** Si gana, sus Tanques caídos vuelven todos | Carpincho, 4 |
| **NAS** · Reino Celeste | **Desde la montaña.** Un ejército con Nave apoya desde dos regiones | Hijos del Cóndor, 6 los cuatro |
| **FCU** · Unión | **La caja.** Su capital paga 3 más por turno `[O]`. Los mercenarios los compra en la batalla | Hard Asset, 3 |
| **HSN** · Alta Mar | **El mar es de ella.** Cada barco suyo vale 1,2, en los choques y en la costa `[P: de sus 20 y 15 %]` | Asegurador, 6 |
| **APF** · Federación | **Manos a la obra.** Las obras le salen la mitad | Kiboko, 5 |
| **NRE** · Roma | **Veteranos.** Sus generales crecen con 1 y 2 victorias, no con 2 y 4 | Testudo, 5 |
| **ZAL** · Albión | **No aflojan.** Cuando pierde, le vuelve igual un cuarto de lo que cayó | Tejón, 4 |
| **ASC** · Comuna | **Se arregla sola.** Lo que le rompen en una región que sigue siendo suya vuelve al turno siguiente | Vigía, 7 |
| **SHD** · Directorio | **Son más.** La tropa le cuesta un cuarto menos | Caballería flotante, 7 |
| **ZJP** · Shogunato | **Llegan primero.** Marcha tres regiones, no dos | Kitsune, 6 |

**Pesa más dónde arrancás que el don.** *Con el rival más cercano, la computadora en tu lugar gana entre 38 de cada 100 (Unión, Albión) y 58 (Alta Mar; sin su don, 49). Roma se va a 74, y no es por el don: sin él gana 70, y contra su segundo rival, 42* `[G, 200 guerras por caso: error de 7]`. Entonces **a Roma no se le ofrece el rival más cercano**, y el inicio dice, al lado de cada una, si es fácil o difícil. A la Unión el don no se le nota (40 sin él): se mira jugando.

---

# 6. Con qué se hace

**Del shooter, tal cual:** `src/mundo/mapa.js` (76 KB: 64 regiones con vecinos, pasos y contorno) y `src/facciones/fortalezas.js`.
**Del shooter, copiado y cambiado:** de `src/mundo/reglas.js`, el turno, el freno cuando te atacan, los pactos y el guardado; de `src/hud/mundo.js`, el mapa dibujado, el zoom, los rótulos y la hoja con − y +. La guerra del shooter no se toca.
**Del RTS, ya escrito y sin usar** (`src/nucleo/tablas.js:96-112`): `SUPER`, `RELOJ_CAPITAL`, `FUGA`, `LIMITE`, `VUELVE` y la hora de `BONO`. `BATALLON`, `CONVOY` y `GUARNICION` no hacen falta.

**Nuevo**, en `rts/src/guerra/`: `reglas.js` (el estado y el turno, sin pantalla), `chance.js` (la fórmula, una sola para todos), `maquina.js` (la regla 37), `armada.js` (del mapa al campo y vuelta) y `pantalla/`. Las regiones llevan nombres de una tabla propia: varios del mapa del shooter (Ucrania, Moscovia, Mesopotamia, Corea) suenan a guerras de hoy, y se cambian por otros del mod. El estado, entero en un texto:
- guerra `{ turno, yo, rival, meta, sorteo, peleando }` (`meta`, la capital a tomar)
- facción `{ plata, viva, blanco, pactos }`
- región `{ d, era, mil, puesto, obras, cap, nueva }` (`era`, de quién fue al empezar)
- ejército `{ id, d, en, viene, tropa, ganadas, hizo, apoyo }`
- flota `{ d, mar, puerto, n, lleva }`

**Guardar.** En `mag2100.rts.guerra`, al empezar cada turno y antes de cada batalla, con su sorteo ya hecho y la marca `peleando`. **Cerrar la pestaña no borra una derrota:** la partida ya se guarda sola cada 20 segundos (`src/mando/repetir.js`), y al volver se sigue desde ahí. Si esa cinta no se puede leer, la batalla se resuelve sola con el sorteo guardado.

**Lo que se toca del núcleo.** Un dato nuevo de la partida, `guerra`, vacío en la suelta, que la cinta guarda y la repetición lee. Adentro van la tregua, la hora en que la computadora se rinde, la de los cinco pueblos, el límite, lo que trae cada uno y los apoyos. Lo leen:
- `enTregua` (`src/nucleo/propio/reglas.js`), hoy atada a jugar con las diez. La Luz del Reino usa esa misma hora (`propio/NAS.js`).
- La rendición y los cinco pueblos (`src/nucleo/economia.js`): hoy salen de constantes que también son las de la partida suelta. El límite de 45:00 todavía no lo mira nadie.
- El arranque, en este orden: partida, `arranca()`, lo traído, computadora, cinta, primer paso (`src/main.js:93-110`, y lo mismo en `nace`, `src/nucleo/repeticion.js:91-93`), y lo que se deja pasar en una repetición (`cuerda`, `:245`).
- Plantar la tropa: `src/despliegue.js` sólo pone Tanque, Explorador, Fusilero y Antitanque; faltan Artillería, Nave y las únicas.
- El tope de defensas (`src/nucleo/edificios.js`), que no cuente las del mapa.
- Que lo traído no cuente como hecho, ni en la pantalla final (`src/mando/final.js:61`) ni para la computadora cuando decide su primer Tanque (`src/nucleo/estratega.js:294`); y el cartel «Los dos arrancan iguales» (`src/mando/hud.js:455`).

Retirarse y el apoyo son órdenes de la partida, para que la repetición salga igual. Al tocar el núcleo, **las repeticiones viejas dejan de verse**: conviene que caiga junto con las diez.

Cada etapa se juega y se mide antes de la que sigue:

| | Qué | Qué se puede jugar | No se sigue sin |
|---|---|---|---|
| **1** | **La batalla armada**, sin mapa: elegís tropa, obras y apoyo de cada lado | Atacar una región de la parte 3, y ver qué vuelve | Cada fila de esa tabla a menos de 10 puntos de la fórmula, con 100 batallas por fila. Si no, **se corrige la fórmula** |
| **2** | **El mapa**: ejércitos, guarnición, obras, hoja de ataque, delegar. Sin mar | Imperio contra Reino Celeste, por tierra | 500 guerras sin trabarse. Que alguien que no lo vio nunca ataque solo, sin explicarle |
| **3** | **La capital**: Fortaleza, superarma, ganar y perder | Una guerra corta con final | La superarma no decide sola: menos de 10 puntos entre tenerla y no |
| **4** | **El mar.** Pide de `AGUA.md` la Escolta y Los Canales | Las diez, con todo el mapa | **Cuánto vale un barco, medido**: de 1 a 4 Escoltas a los 0:00 en El Estrecho. Y las metas de la parte 7 |
| **5** | **Los dones, los pactos y la dificultad** | Lo que sale | Ninguna facción gana menos de 35 ni más de 60 de cada 100 |

**Sin mar no se publica:** hay facciones que no se tocan por tierra.

---

# 7. Cómo saber si está bien

| | Hoy `[G]` | Meta `[O]` |
|---|---|---|
| Batallas que tocan en una guerra | 11 (de 4 a 20) | 8 a 14 |
| De ésas, para jugar (de 20 a 80 %, o una capital) | 7 (de 2 a 13) | 5 a 9 |
| Batallas para jugar en la última mitad | tantas como en la primera | igual |
| Turnos | 17 (de 7 a 24) | 14 a 20 |
| Guerras que terminan en una capital | 70 de 100 | más de 60 |
| Gana la computadora en tu lugar | 50 de 100: 39 con la capital y 11 por regiones | 40 a 55 |
| Gana alguien que pelea mucho mejor (30 puntos más por batalla) | 77 de 100 | 65 a 80 |
| Choques de flotas tuyos | 6 | 3 a 8 |
| Mediana de una batalla pareja | 31 min; con apoyo, 21 `[M]` | 20 a 35 |
| Jugarla o delegarla, con la misma chance | sin medir | menos de 10 puntos |
| Un turno sin batalla, a mano | sin medir | menos de 2 minutos |

**Lo que decide la prueba, y no este papel:**
- **Cuánto vale un barco.** Es el número que más mueve la guerra, y es a ojo: con 3 terminan por tiempo 30 de cada 100; con 1, 61; con 5, 12 `[G]`. Se mide antes de cerrar la etapa 4.
- Si cuatro Escoltas a los 0:00 son demasiado contra una base recién nacida. Si se pasa, entran a los 6:00.
- Cuánto restan el Puerto y la superarma. *Si la superarma restara 0,5, terminarían por tiempo 45 de cada 100* `[G]`.
- El precio de las obras, y si «Dejar la región» no vuelve intocables a los ejércitos.

---

# 8. Qué queda abierto

**1. Si cae tu capital, ¿se termina la guerra?** **Recomiendo que sí.** Te obliga a dejar algo en casa, y nunca es de sorpresa: esa batalla se puede jugar siempre. A la computadora puesta en tu lugar le pasa en 32 de cada 100 guerras, y si siempre deja un ejército en casa, en ninguna de 200, pero gana menos: 34 y no 50 `[G]`. La otra es seguir con otra capital: más larga y más blanda.

**2. ¿Una guerra es un rival?** Son unas 7 batallas para jugar: unas tres horas de batallas `[7 por 26 minutos]`, en varios días. **Recomiendo que sí, y para empezar sólo eso.** La guerra larga, de tres capitales, se agrega después sin tocar ninguna regla.

**3. La bestia, ¿se queda en la batalla?** **Recomiendo que sí**: la fabricás ahí, como hoy, y no vuelve. La otra es que haya una sola en el mapa, como un tercer ejército que no lleva a nadie. Es más vistoso, y obliga a emparejar de nuevo todas las batallas donde aparezca.
