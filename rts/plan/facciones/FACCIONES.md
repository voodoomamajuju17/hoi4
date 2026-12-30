# Las diez facciones, para programar

Segunda versión, del 28 de diciembre de 2026. Entró el lore verdadero del mod, comprobado cita por cita: la nota «Lore de 2100 Meganations para la sesión del RTS» y la enciclopedia, que están en la rama `claude/youthful-carson-7d9r1t` (`docs/desarrollo/RTS_lore_para_la_otra_sesion.md` y `docs/enciclopedia/`). **Si algo de acá no coincide con `DISENO.md` o `LORE.md`, vale esto.** Las hojas que tocan lore dicen qué está escrito en el mod, qué es del shooter y qué inventamos nosotros.

**Qué está probado y qué no.** Nada de esto corrió en el juego. Los números de crecer y de pelear salen de cuentas de papel (sin caminos, edificios ni pantalla) que están en `papel/` y corren en segundos: `crecer.py`, `crecer2.py` y `crecer3.py` (la tabla de la parte 5), `etapas.py`, `pelea.mjs`, `segunda.mjs`, `monte.mjs`, `cuarta.mjs`, `linea.mjs`, `peaje.mjs`, `recula2.mjs` (la sobrecarga contra el que recula) y `famosa.mjs` (la fama); en `papel/efe_nas/`, las cubas y la luz; en `papel/asc_shd/`, la sobrecarga y la compuerta; en `papel/nre_zal/`, la fama y el tanque con gente. Las que usan el núcleo (`recula2`, `famosa`) se midieron con la economía nueva: hasta que entre al repo pueden dar otro número. Sirven para no arrancar con un disparate. Donde un número no salió ni de ahí, dice **a ojo**.

**Cuándo.** Después de cerrar la economía nueva y de juntar los tres árboles que hoy están separados (`cosecha/rts`, `arbol/facciones/rts` y `arbol/repite/rts`): los tres tocan los mismos archivos.

**Sólo para PC.** Decidido el 29 de diciembre de 2026 por quien hace el juego: mouse y teclado, y nada pensado para el teléfono. Lo que ya andaba con los dedos queda como está, sin sumarle nada ni probarlo más. Donde una hoja diga celular o dedo, no se hace.

**Cómo leer los números.** `c` comida, `h` chatarra, `l` litio. Las distancias van de centro a centro salvo que diga «del borde». «Obrero trabajando» son segundos de una persona; cada una de más suma la mitad, como hoy. Lo que una hoja no nombra queda como en `tablas.js`.

**Cómo se cierra cada cosa.** Al final de cada hoja hay una lista, **Qué queda abierto**, con tres marcas:
- **Va**: es una de las cinco que preguntaba la nota. Están contestadas que sí (consta en la conversación del 28 de diciembre) y no se vuelven a preguntar. Queda escrito cómo se saca, por si un día se saca.
- **Decidido**: lo contestó quien hace el juego el 28 de diciembre. No se vuelve a preguntar; queda escrito cómo se vuelve atrás.
- **Decide la prueba**: no se pregunta, se mide. Dice qué se saca si sobra.

Todo lo marcado se puede sacar sin romper el resto. Están juntas al final de la parte 6.

Índice: 1 Reglas de las diez · 2 Ganchos · 3 Pueblos · 4 Las hojas (EFE, ASC, FCU, ZJP, NRE, ZAL, NAS, SHD, APF, HSN) · 5 Cuánto tiene que juntar cada una · 6 Las diez juntas: objeciones, cruces y lo que queda abierto · 7 Orden · 8 Metas · 9 Para más adelante · 10 Nombres

---

# 1. Reglas iguales para las diez

Valen sólo en el modo con facciones. Con la ley común el juego queda como hoy, hasta la última cifra.

| Regla | Número | Qué arregla |
|---|---|---|
| **Tregua** | Hasta 2:30 nadie le saca vida a nadie. Se puede salir, construir y acomodarse. Contador arriba | Roma llegaba armada a la 1:49, Albión antes de los 2:00, la Unión a los 2:36 con quince |
| **Sacar sin tirar** | Lo que una facción le quita a la otra sin disparar (la válvula de la Unión, el peaje de Alta Mar, la ceguera del Reino Celeste, el barro del Directorio) **empieza a las 2:30** y **se ve antes de que pase**, en el campo de los dos: la marca del auto, el círculo de boyas con su precio, el redondel, la franja pintada | Perder algo y no saber qué fue |
| **Círculo de casa** | A menos de **110 m** del punto donde arrancó el rival (`P.mapa.bases[1-b]`, fijo aunque pierda el Centro) no se contrata, acampa, funda, cava ni construye, y no se le cierra la válvula a nadie. Pintado en el suelo. Única excepción: el monte del Imperio, hasta 60 m | Tropa, campamentos y torres que aparecían en la puerta |
| **Pueblos** | Nadie los toma antes de 2:30 (`PUEBLO.abre`, como hoy). El recién tomado arranca con **40 %** de la vida, 720, y se arregla con el tiempo como hoy | El que lo tocaba primero se lo quedaba hasta los tanques |
| **Sin sorpresa** | Al que recibió un tiro hace menos de 7 s su dueño no lo puede despedir; al edificio, ni demolerlo ni desarmarlo a medio hacer. Lo que vence solo (una deuda, quedarse sin plata) sí se lo lleva | Negarle los restos o la deuda al otro apretando un botón |
| **El mal momento** | Cada facción tiene uno (la tabla está en la parte 6). Los **cinco que duran poco se les avisan a los dos** cuando empiezan, con su reloj: la cuba apagada, el apagón, el cobro, el Sol Hambriento y el Desborde. Los otros cinco se ven en el campo y están en la ayuda de esa facción | El que juega contra ella no se enteraba de cuándo entrar |
| **Rendirse** | La computadora se rinde comparando `ley.pesa`, no sólo lo que lleva arma | La Unión sin tropa pero con plata, y Albión con puros obreros, se rendían ganando |
| **Bestia** | La común, con el modelo de cada una. Las reglas propias de bestia van después, junto con las superarmas | Sale a los 24:48: diez reglas para los últimos cinco minutos |
| **La tecla** | **W** y un botón grande fijo, el mismo lugar en las diez | El botón sirve para descubrirlo; el que ya sabe usa la tecla |

**La base que avanza es de Roma y de la Federación.** El Imperio al lado del monte levanta sólo el Cuartel. A la Unión los edificios le caen sólo cerca de un Centro o de un pueblo suyo. Alta Mar ancla barcazas en los pasos, que no son edificios y se pueden ir.

**Una cosa que mirar por facción.** Cada una tiene un solo contador propio en la pantalla (cubas, Cómputo, caja, faroles, fama, trepados, luz, Armonía, aldeas, lo que entró por fletes y peaje). Si una idea nueva pide un segundo, no entra. Un reloj que sale arriba de una unidad o de un edificio y se va solo no cuenta.

---

# 2. Ganchos: lo que se hace una vez

Rutas desde `rts/src/`. Los renglones son de `cosecha/rts` y se van a correr al juntar los árboles.

| # | Gancho | Dónde | Exacto |
|---|---|---|---|
| 1 | **La ley** | `nucleo/propio/comun.js`, `XXX.js`, `index.js` | `COMUN` escribe lo que el juego hace hoy. Cada facción es `Object.freeze({ ...COMUN, lo suyo })`. El constructor de `partida.js` arma `P.ley = [ley0, ley1]` con `P.bandos[b].fac`. El núcleo llama a `P.ley[b].algo()` y **nunca pregunta la sigla** |
| 2 | **El estado** | `partida.js` | `P.propio = [{}, {}]`, sólo números, listas y mapas; nunca funciones, que la repetición las tira al copiar. Y tres arreglos por unidad que `_nueva` (67) pone en cero: `marca` (apagada, legión, oficio, contratado, prestado), `vence` (hora) y `lazo` (a quién está atado) |
| 3 | **Huella** | `partida.js:273` | Entran los tres arreglos y un recorrido de `P.propio` entero, sea lo que sea que tenga. En la cola va el número de tipo, no la primera letra: «bar» y «bes» darían igual |
| 4 | **Cuatro efectos** | `marcha.js` (`anda`, `revisa`), `combate.js` (`busca`, `apunta`, `defiende`), `economia.js:59` | `freno` (por cuánto se multiplica el paso; 0 es clavada; **más de 1 apura**: la Federación que corre a la llamada y el canal del Directorio), `mudo` (no tira ni produce), `visto` (desde cuántos metros se le puede tirar; `Infinity` si no hay nada) y `parado` (un edificio que no da lo suyo: Cómputo, luz, peaje, comida, hachar). Se rehacen cada 4 pasos con `ley.pisa(P, b)` de los dos bandos. Con `freno` 0 no decide ni trabaja. **Es el que más paga: lo usan nueve de las diez** |
| 5 | **Una orden para todas** | `ordenes.js` (`HACE`:38, `puede`:11) | `{ q:'propio', v, ids, x, z, x2, z2, blanco, k, n }` → `ley.hace[v]` y `ley.puede[v]`. Metros redondeados al cuarto. Un arrastre manda **una** orden, al soltar. Adentro de una orden de la persona se llama a `P._tropa`, nunca a `P.orden`: si no, la repetición la graba dos veces. `puede` contesta también por las órdenes de siempre: así una legión famosa puede contestar «en 20 s» y la pantalla lo sabe **antes** del clic |
| 6 | **Qué tiene y qué sale** | `economia.js` 27, 33, 37, 44, 69; `edificios.js` 31, 52 | `ley.tiene(k)`, `etapa(k)`, `cuesta(P,b,k)`, `tarda(k)`, `sale(P,e,k)`, `donde(P,b,k,x,z)` (vacío o el motivo), `cupo(P,b)` → `{ usa, hay, max }`. `nace` tiene que poder sacar varios de un encargo |
| 7 | **Juntar** | `obreros.js` 23, 28, 45, 121-141, 184, 195 | `sirve(c)`, `rinde(P,b,c)`, `gasta(P,b,c)`, `entra(k,n)`, `elige(P,b,i,L)` (hoy ordena por distancia; el Imperio, del monte más viejo al más nuevo), `baja(P,b,c,i)`, `miedo`, `socorro(P,b)`. El campo que un bando no puede tocar se marca en `c.mal[b]`, que `miraCampos` ya rehace una vez por segundo y que ya hace esperar a los obreros |
| 8 | **Faena propia** | `obreros.js:117` | Oficio **4** → `ley.faena(P, i)`: plantar, cavar, martillar, armar, hablar. Oficio **5** → **subido a una máquina**: el obrero sale del mapa como el que está en el refugio (`P.fuera`), sigue ocupando su lugar y vuelve cuando se la rompen |
| 9 | **Banderas de tipo** | `datos.js` y unas veinte comparaciones a mano | `casa` (con una en pie no se pierde; saca obreros; habilita al lado), `baja` (se descarga), `pisa` (no cierra el paso), `campo` (al terminarla deja uno). Tipos nuevos **después de `bes`**, para no correr los números: `age`, `car`, `bar`, `arp`; edificios `monte`, `cuba`, `campamento`, `colonia`, `templo`, `andamio`, `aldea` |
| 10 | **Pueblos** | `pueblos.js:10` | `ley.toma` (tabla de la parte 3), `rendido(P,b,p)`, `da(P,b,p)`, `pueblos(P,b)`. Si dos suman a la vez, no avanza ninguno. Una sola ayuda para «¿el dueño tiene a alguien con arma a 24 m?». Y un pueblo puede estar **cerrado** (`p.cerrado = hora`): no le da al dueño **nada de la última columna** de la tabla |
| 11 | **Cura y golpe** | `economia.js:89`, `combate.js:111` | `ley.cura(P,b,i)` por segundo; `ley.golpe(P,e,v,x0,z0,arma)` y `ley.aguanta(P,i)`. El proyectil guarda de dónde salió: dos arreglos más, que también van a la huella. Pegan más con esto la Comuna (sobrecarga) y Roma (la fama, que son los galones de hoy pero de la legión entera) |
| 12 | **Momentos** | `partida.js` | `ley.arranca`, `paso` (cada 4), `segundo`, `cayo(P,id,por)` a **las dos** leyes. `P.saca(i)`: se va sin contar como baja, con el evento marcado `propio:true`. `P.cobra(de, a, cuanto)`: pasa plata de una caja a la otra, del recurso que más tenga el que paga, y nunca lo deja abajo de cero (peaje, premio por romper lo prestado, flete asaltado) |
| 13 | **Computadora** | `estratega.js` | `pon()` ignora lo que `ley.tiene` niega (si no, junta plata para una Fábrica que nunca va a tener). La guerra deja de colgar de `hay.cuartel` (217, 227). Ejército es «lo que tiene arma y no es `SIN_PELEA`». `ley.ia.manera` corrige mezcla, reparto y obreros. `ley.ia.gesto(E)`, una vez por segundo, usa el verbo **por `P.orden`**, y se puede apagar |
| 14 | **Jugar contra cada una** | `estratega.js` | Cada facción se describe: `ley.pesa(P,i)` (cuánto vale ahora), `ley.flanco(P,b)` (blancos flojos con su valor) y `ley.trato = { puntas, abierto, congente, esperaHasta, noEntrar }`. Así no hay noventa casos. `esperaHasta` y `noEntrar` salen de la tabla «el mal momento» de la parte 6 |
| 15 | **Entrar por dos lados** | `estratega.js` | La maniobra que hoy no sabe. Parte el grueso en dos de valor parecido, los manda a dos puntos a 60 m del blanco con 90 a 150 grados entre medio, espera a que lleguen los dos (tolera 3 s) y entran juntos. La usa si `trato.puntas` es 2 |
| 16 | **Pantalla** | `mando/entrada.js`, `hud.js:43`, `razones.js`, `guia.js:11` | Un modo `propio` con tres formas: `ya`, `punto`, `linea`. El fantasma, el cursor tachado y el «no se puede» salen de `P.puede`. Nombre, dibujo y ayuda del verbo en `src/facciones/XXX.js`; lo que se pinta en el campo, en `src/vista/propio/XXX.js`. `TALLE` (`vista/marcas.js:17`) y `SIN_PELEA` (`mando/seleccion.js:9`) van por tipo y fallan calladas: ahí entran `age` y `car` |
| 17 | **Repetición** | `nucleo/repeticion.js` | `propio` entra en `LLEVA`, y sus claves nuevas (`v`, `x2`, `z2`) en `SIRVE` y `DICE`. Mientras tanto anda igual: lo desconocido va entero, en palabras. La computadora no se graba: su gesto sale sólo del estado y de `P.azar` |
| 18 | **Nombres y voces** | `src/facciones/XXX.js`, `hud.js` | Los nombres propios, los avisos y las frases de radio salen de la parte 10 y viven **afuera del núcleo**: cambiarlos no mueve la huella. Un aviso es `{ clave, para: 0, 1 o los dos, x, z }`; el núcleo manda la clave y la pantalla pone el texto de esa facción |

**Reglas de la casa para `nucleo/propio`**: cuentas con `cuentas.js`, nada de `Math.sin`, `hypot`, `**` ni reloj, y las listas siempre en el mismo orden. Los lugares vacíos de `P.campos` se vuelven a usar: hoy no se sacan nunca y con el monte crecería sin parar.

**Descartado:** la «ficha por bando» (tocaba casi todo el núcleo; alcanza con precio, tiempo y etapa por ley) y el monte y el campamento como «campos con dueño» (no se les podía tirar; son edificios que se pisan, como la Huerta).

**Los ganchos están bien cuando:**
1. Con la ley común en los dos bandos, 20 semillas de 30 minutos dan la **misma huella** que antes de tocar nada (la vieja, sin los campos nuevos).
2. Un archivo de pruebas igual para las diez: misma semilla dos veces, misma huella; grabar, repetir y volver a la mitad, misma huella; todos los verbos usados por `P.orden` al menos una vez.
3. Paso medio abajo de 6 ms con esa facción en los dos bandos.
4. Con la ley común de los dos lados, la computadora que sabe entrar por dos lados no pierde con la de hoy: 50 % o más en 40 partidas.
5. Cambiar todos los nombres y las frases de una facción no cambia la huella.

---

# 3. Pueblos: una función y una tabla

`ley.toma = { quien, cuantos, radio, seg, ajeno }`. Lo que las separa no es cómo se llena la barra sino **qué les da**. Los pueblos no le tiran al que firma, habla o carga.

| | Vacío: quién y cuánto | Ajeno, si el dueño no tiene a nadie armado a 24 m | Rendido a tiros queda | Qué da |
|---|---|---|---|---|
| **EFE** | 3 montes crecidos a menos de 30 m | No: primero a tiros | Vacío | **Nada, a nadie**; una sola vez por pueblo, **2 personas que sólo plantan**. Cuenta para ganar y sigue siendo puerto |
| **ASC** | 1 robot prendido, 15 s | No: a tiros | Suyo | **2 de Cómputo** |
| **FCU** | El Agente al lado y tocar el precio: 200, +150 por cada uno que ya tenga. A los 10 s es suyo | El Agente con la **válvula cerrada** 20 s, y tocar el precio: el de un vacío más 300 | Vacío | 30 por minuto |
| **ZJP** | 1 a pie, 15 s | No: a tiros | Suyo | 30 por minuto, y le paga a Akabane |
| **NRE** | Una legión acampada a 24 m, 15 s | La legión, 40 s | Vacío | Solo, nada; **una legión acampada al lado come sin pelar la tierra** |
| **ZAL** | 8 obreros, 15 s | No: a tiros | Vacío | 30 por minuto, y ahí **se arma** como al lado de unos fierros |
| **NAS** | La luz quieta encima, 20 s, sin nadie armado del otro lado | No: a tiros | Vacío | 30 por minuto, y **desde ahí llegan los espejos** (130 m). No guarda luz |
| **SHD** | El agua a tocarlo, 15 s | No: a tiros | Vacío | 30 por minuto **mientras le llegue**; aguanta 75 s seco |
| **APF** | 1 hablando, 20 s | 2 hablando, 40 s | Vacío | 30 por minuto, y **2 obreros** la primera vez que ese pueblo se suma |
| **HSN** | No toma | No toma | Vacío | **Es puerto**: ahí cobra y ahí arregla los barcos. No gana por pueblos: gana volteando Centros |

**Tres estados que se cruzan entre facciones**, escritos una vez para que no se pisen:
- **Desalojado** (Imperio): mientras queden 3 montes crecidos al lado, no da nada, no se compra, no se habla con él y no se le cierra la válvula, porque adentro no hay nadie. Primero hay que despejar el monte. Sigue siendo puerto de Alta Mar.
- **Cerrado** (Unión): mientras el auto siga quieto, **el dueño no recibe nada** de la última columna y a la Unión le entran 30 por minuto. Al Directorio no le corta el canal, pero ese pueblo **cuenta como seco para la Armonía**; a Roma, la legión de al lado deja de comer; al Reino Celeste, los espejos no llegan desde ahí; a la Comuna le faltan 2 de Cómputo y se le apaga lo que sobre; Albión no puede armar en ese pueblo; **a Alta Mar, el puerto no le paga esa punta**, sea el pueblo de quien sea. Contra el Imperio, que no tiene pueblos que cerrar, lo mismo vale para una **cuba**: ni metal ni tapa.
- **Tapado por una aduana** (Alta Mar): con una barcaza anclada a menos de 24 m, el vacío no lo toma nadie. Las aldeas de la Federación **no son pueblos**: no se compran, no se cierran y no son puerto.

---

# 4. Las diez hojas

Todas las hojas tienen el mismo orden: la frase, las reglas, lo que se toca del núcleo, la computadora, la pantalla, el dibujo, cómo se sabe que está bien, qué objetaron y cómo quedó, qué queda abierto y el lore. **Tornillo** es el único número que se mueve para emparejarla en los 45 cruces. Los nombres propios y la radio están en la parte 10.

`MEZCLA` y `REPARTO` son las dos tablas de `estratega.js` (39 y 41). Los valores que doy para cada una son a ojo.

**Ninguna hoja tiene más reglas que en la primera versión**: por cada una que entró, salió otra. Lo que salió está en «Qué objetaron y cómo quedó», y lo que hay que tocar antes y ahora, en la parte 6.

---

## EFE · Imperio — empujar el monte y elegir qué se come

> «Planta un bosque que se te viene encima, y entre los árboles no le podés tirar de lejos.»

**Qué se toca.** W y un clic en el campo: para ahí crece el monte. Y la **Cuba**, que se pone encima de un monte propio: da todo el metal, hace que el monte de al lado **tape**, y se va comiendo esos mismos árboles. Dónde va cada cuba es la decisión: en casa rinde tranquila, en el frente esconde.

**Reglas**
1. **Arranca** con 6 obreros, los 660 de siempre (como la común) y **4 montes crecidos**: dos hacia el pueblo propio (a 26 y a 44 m del Centro) y dos del lado de los fierros. Si un lugar está tapado, el libre más cercano.
2. **Monte**: edificio que se pisa, cuadrado de 12 m, vida **350**. Tres estados: plantín, a medias y crecido. Va a menos de 24 m de otro **crecido**, o a menos de 24 m del borde de un Centro propio. No va encima de campos, edificios ni canales, ni a menos de 60 m del arranque ajeno. Hasta 30, contando plantines. **No rebrota solo.**
3. **Rumbo** (W): el obrero libre o talador más cercano al borde, o los que tengas elegidos (hasta 4), quedan de **cuadrilla**. Cada plantín sale **20 c y 25 s** de trabajo, y crece solo en 45 s: uno solo planta unos dos por minuto. La cuadrilla planta siempre en el lugar permitido más cercano al punto, hasta quedar a menos de 14 m; ahí **repone los montes que se comieron las cubas**, empezando por la más cercana. El Rumbo se llama **El Bosque que Marcha**. Hasta 3 rumbos a la vez. Sin comida, espera sin perder el rumbo.
4. **Cuba**: se elige un monte crecido propio y ese monte se pierde. 120 h, 22 s, vida **700**; no tira y no da refugio. Hasta **5 obreros** hachan ahí los montes crecidos a menos de 30 m, **el más viejo primero**, tres por monte. Cada monte da **250** de metal y desaparece. En la cuba se descarga todo y se hacen las Herramientas: reemplaza al Depósito, y como él pide 30 m hasta la otra. **No junta de los fierros ni de las Ruinas**; trigal, Huertas y litio, como todos. En pantalla, su chatarra se llama **Bioacero**.
5. **A cubierto**: al que está adentro de un monte crecido sólo le tiran desde menos de **6 m**. El ajeno camina ahí a la mitad. Los edificios nunca quedan tapados. La explosión lastima igual si el tiro cae cerca.
6. **El monte tapa sólo cerca de una cuba que ande**: a menos de **90 m** de ella, y ese redondel se pinta en el suelo para los dos. Con **una** a tiro se tapa la gente a pie (**Raíces Hondas**); con **dos** a la vez, también los vehículos, pero **sólo quietos**, 2 s parados (**Armadura Viviente**). Anda la que tiene **4 o 5 obreros hachando**, y se apaga a los 10 s de quedarse con menos, sin árboles o rota. El monte sin cuba cerca frena igual al que entra, pero no esconde a nadie. Aviso a los dos cuando una se apaga.
7. Entre los árboles **no se cierran filas** (Roma) y los tanques propios pisan gente como afuera.
8. Al lado de un monte crecido (24 m) se levanta el **Cuartel** y nada más. Nido y Cañón, cerca de un Centro o de un pueblo suyo, como todos.
9. Se cura adentro del monte (1,5 % por segundo tras 7 s de calma) y **no** al lado del Centro.
10. Un vehículo ajeno que pasa por un plantín lo rompe. Un monte aislado de los demás sigue vivo.
11. **No tiene Artillería.**

**Pueblos**: 3 montes crecidos a menos de 30 m y el pueblo queda **desalojado**. No le da nada a nadie, y una sola vez salen **2 personas que sólo plantan** (ocupan lugar y entran aunque no haya cupo). Si no queda ningún monte crecido a 30 m, la gente vuelve, esos dos se van y el pueblo queda vacío.

**Núcleo.** `arranca`; `hace.rumbo` `{x,z,ids}`; `hace.cuba` `{ids,blanco}`; `faena` = plantar; `paso` = crece y mira cuáles cubas andan; `pisa` = `visto` 6 para el propio que tenga una o dos a menos de 90 m, `freno` .5 para el ajeno; `sirve` niega fierros y ruinas, y del monte sólo deja el que tiene una cuba propia a 30 m; `elige` = por edad; `entra('cuba')` = 5; `donde`, `cura`, `toma`. Si no hay ninguna cuba ni 120 h para otra, `socorro` junta solo hasta esos 120. `P.propio[b] = { rumbos:[{x,z,ids}], cubas:[{id,anda:hora}], gente:[{pueblo,ids}] }`. Tipo `monte` con `pisa` y `campo`; tipo `cuba` con `baja`.

**La computadora.** *Para jugarla:* un rumbo siempre abierto hacia el pueblo que quiere, y desde los 6:00 un segundo; la primera cuba va en casa, antes de 1:00; la segunda, a eso de los 5:00, **atrás de donde pelea y a menos de 90 m del monte más adelantado**; la tercera, cuando la segunda se queda sin árboles o el frente se corrió. Siempre en el monte más viejo que tenga otros 3 crecidos a 30 m, y a más de 45 m de un pueblo, así no se come lo que lo desaloja; el ejército espera en el monte más adelantado y **recula 10 m hacia adentro** cuando lo tienen a menos de 9; no persigue afuera. `MEZCLA` sin `art`, y ese peso al `tan`. *Contra ella:* `pesa` × 1,25 al que está adentro; `flanco` = cuba (150; **350 si es la que tapa a los que tiene enfrente**: va primero a ella y después entra), plantines (30) y monte del borde (120); `noEntrar` si el que está tapado vale más de 0,8 de lo propio y no hay Artillería.

**Pantalla.** Al apretar W, el campo muestra hasta dónde llega el rumbo y en cuánto (`llega en 2:10`). Arriba, un solo número: cuántas cubas andan. Al elegir lugar para una se ve **su redondel de 90 m**, los montes que se va a comer y para cuánto alcanzan (`4 montes: 6:20`). Un monte que tapa se ve cerrado y oscuro; el que no, ralo. La cuba que anda burbujea; la apagada queda oscura. Cartelito de hoja sobre cada unidad tapada, **para los dos bandos**. Avisos: «La cuba se queda sin monte en 1:00», «Cuba apagada: ese monte ya no tapa» (a los dos, con salto al lugar), «Pueblo desalojado», «Ahí no llega: queda muy cerca de su base».

**Dibujo.** Monte en tres tamaños con las plantas de `vista/campo/plantas.js`, todos en pocas llamadas. Cuba: tanques de vidrio grandes como una catedral, con el metal creciendo adentro, una garita y un camión de plantines al lado; alrededor, los tocones de lo que ya se comió. Cuadrillas con capataz: es una dictadura y se tiene que ver.

**Está bien cuando**
- A los 5:00 hay entre 7 y 10 montes y una o dos cubas; el primer pueblo cae entre 5:00 y 6:30.
- Antes de los 15:00 se le apagó o tuvo que replantar alrededor de por lo menos una cuba. Si nunca pasa, el monte da de más.
- El que pelea en el monte tiene una cuba suya a menos de 90 m en más de la mitad de las peleas, y cuando se la rompen esa pelea se da vuelta más veces que no (a ojo).
- 8 fusileros adentro que reculan empatan con 11 (papel: ganan a 11, pierden con 12); quietos, con 9 o 10.
- Con el rumbo apagado las cubas se comen todo antes de los 8:00 (papel), no tapa a nadie y gana menos del 35 %.
- Entre 2:30 y 6:00 vive con una sola cuba: si perderla es perder la partida en más de una de cada cuatro, sube la vida de la cuba.

**Tornillo:** el metal por monte, 250 (de 200 a 400).

**Qué objetaron y cómo quedó**
- *El metal no sale del bosque: sale de las cubas, y el bosque es lo que se comen* (nota de lore) → la cuba. Se fueron talar suelto, el Depósito, el rebrote gratis y los escalones contando montes.
- *Las cubas tapaban todo el mapa: cuatro escondidas en casa y el frente era intocable, y con un obrero en cada una alcanzaba* → cada cuba tapa **sólo a 90 m** y pide 4 o 5 hachando. La que esconde al ejército está a mano del que ataca, y con diez obreros se esconden los tanques de un lugar, no de todos.
- *Tres escalones con número son una cuenta que nadie sigue* → dos, y se cuentan mirando el suelo: una cuba cerca, o dos. Salió el de cuatro cubas, y con él los 6 s de seguir tapado afuera.
- *Depósitos como torres pegadas al monte* → no hay Depósito, y el monte habilita sólo el Cuartel.
- *Dos tanques tapados que reculan no pierden nunca* → los vehículos se tapan sólo quietos. En papel, dos tanques quietos empatan con 8 Antitanques y pierden con 10 o con 3 tanques.
- *Entre 1:00 y 9:00 no hay cómo romperlo* → de 500 a 350 de vida: 10 fusileros lo voltean en 18 s, un tanque en 18, la Artillería en 3 tiros. Y ahora hay un blanco que duele: la cuba.
- *Plantar sesenta veces cansa* → la cuadrilla planta y repone sola; la persona elige rumbos y dónde va la próxima cuba, una cada cuatro minutos.
- *El pueblo vacío es gente que desaparece* (nota) → los ponen a plantar, y si se despeja el monte vuelven.
- *Es la misma idea que el canal* → acá no se dibuja, crece solo, vive aunque lo corten y no lleva nada.
- *A 8 m rendía poco*: quietos, 8 contra 9 perdían. A 6 m y a media marcha, ganan.

**Qué queda abierto**
- **Va: la cuba se come el monte que la tapa.** Si un día se saca: la cuba es un depósito adentro del monte, el talado rebrota gratis en 45 s y da 400, y tapa a 90 m igual.
- **Decidido: sin Artillería.** El mod le da una, el Obús Quebracho; acá se la saco para que el monte sea su manera de llegar. Si la quiere: llega en Ciudad y **nunca queda tapada**.
- Decide la prueba: los 90 m (de 70 a 110) y los 4 obreros. Si la segunda cuba no se pone nunca, los vehículos no se tapan y listo.
- Contestado por el mod, no se pregunta: que los desalojados planten («media Gaia marcha a las plantaciones»).

**Lore.** *Del mod:* el Bioacero es metal vivo que se cultiva en cubas, en la Llanura de las Cubas, y gasta el agua de las ciudades; juró cuidar el bosque y sus cubas se lo comen («Talar el Bosque Viejo»); «La reforestación y la restauración ecológica son trabajo obligatorio», y la Guardia Verde cuida la línea de árboles «como si fuera una frontera»; el que vació ciudades para plantar (Evacuar los Centros Urbanos). La que lo discute de adentro es Anahí Quiroga: el Imperio traicionó al bosque «el día que puso cubas donde había árboles». *Nombres del mod, puestos así por nosotros:* Raíces Hondas y El Bosque que Marcha son premios de su cosecha; Armadura Viviente, el tercer escalón de su Bioacero. *Nuestro:* que el monte tape, los números y que no tenga Artillería. **Tono:** los avisos son órdenes secas; nada de épica verde. También está el muro de Rosario: «MENOS CUBAS, MÁS PAN».

---

## ASC · Comuna — prender, apagar y pasarse

> «Tiene más robots de los que puede prender: apaga a los que cosechan y prende a los que pelean.»

**Qué se toca.** Un grupo elegido y W: si alguno duerme, los prende; si ya están todos prendidos, los apaga. El botón dice cuál de las dos y a cuántos: «Prender 4» o «Apagar 10». Se apaga al instante; se prende en 2 s. Dos botones, siempre a mano: **Todo a la guerra** («Guerra», J) y **Todo al trabajo** («Trabajo», L). Y con la mitad de la tropa prendida, o más, el mismo botón **mantenido apretado un segundo** sobrecarga; si todavía duerme, mantenerlo es lo mismo que tocarlo.

**Reglas**
1. **No come.** Todo lo que pide comida lo paga en chatarra al **52 %**: obrero 26, Fusilero 38, Antitanque 71, Explorador 116, Tanque 373 h y 160 l, Artillería 251 h y 120 l. Villa, Ciudad y Meganación, igual: 206, 536, y 764 h y 250 l.
2. **Cómputo**: el Centro da 7 (el segundo, 4), cada pueblo 2, y cada **Datacenter** 5 (120 h, 22 s, 900 de vida; reemplaza a la Vivienda). **Tope de Datacenters por etapa: 1, 3, 5 y 7.** Con tres pueblos y un Centro da para prender 18 en Campamento, 28 en Villa, 38 en Ciudad y 48 en Meganación, contra 21, 37, 47 y 63 de gente en la economía común a los 5:00, 10:00, 15:00 y 24:00.
3. **Prendida** gasta su lugar de siempre (1, 2, 3 u 8). **Apagada** gasta cero: no anda, no junta, no tira, y le pegan igual. En total puede tener una vez y media lo que puede prender.
4. **Lo que no entra, se apaga solo.** La que sale sin lugar nace apagada. Prender tropa sin lugar apaga a los obreros más lejanos a ella, los que hagan falta; todo al trabajo hace lo contrario. Si pierde un Datacenter o un pueblo, se apagan los que sobran: primero los obreros, después la tropa que está más lejos de la pelea. **Lo que se apagó solo se prende solo** cuando vuelve a haber lugar, la tropa primero; lo que apagaste vos queda apagado. **La guerra dura hasta que toques Trabajo, o hasta que haga 8 s que no queda nadie cerca**: mientras tanto, la tropa que sale o que durmió el apagón se prende sola, aunque haya que dormir obreros.
5. **Descansar es recargar**: apagada recupera 2 % por segundo tras 7 s sin tiros, esté donde esté. No se cura de otra manera.
6. **Sobrecargar**: con la mitad de la tropa prendida, o más, el mismo botón pide **un segundo entero apretado**, con un anillo que se llena: un toque de más no la dispara. Durante **20 s** está todo prendido aunque no entre, y **la tropa pega la mitad más**; no camina más rápido. Después, **25 s de apagón: se duermen la mitad de la tropa y la mitad de los obreros, empezando por los que están más adelante**. Cuando termina, se prende sola la tropa, y los obreros que entren. Se puede repetir **90 s** después de que vuelve la luz. Si en esos 20 s le rompen un Datacenter, el apagón empieza ahí.
7. **Desguace** en lugar de la Huerta: 50 h, da 300 h, 3 puestos, se rehace solo por 50.
8. Los obreros no se asustan ni se esconden: no tiene campana.
9. Arranca con 6 obreros y 560 h. No junta comida.

**Núcleo.** `cuesta`, `entra`, `sirve` (niega trigal), `cupo`, `miedo:false`, `cura`, `da`, `socorro` (lo que cuesta un obrero) y `golpe` 1,5 durante la sobrecarga. `marca` 1 = apagada a mano, 2 = apagada por falta de lugar o por el apagón → `freno` 0 y `mudo`; 3 = prendida; `vence`, hasta cuándo se está prendiendo; `lazo`, el campo que dejó el obrero. `segundo` prende las de `marca` 2 mientras entren y no haya apagón. `hace.luz` `{ids,n}` y `hace.todos` `{k}`, donde `k` es 0 trabajo, 1 guerra, 2 sobrecarga. `P.propio[b]`: tres horas (`carga`, `apagon`, `vuelve`), si está en guerra y desde cuándo no ve a nadie (`guerra`, `cerca`), y las cuentas para la tabla del final.

**La computadora.** *Para jugarla:* una vez por segundo prende la tropa más cercana hasta valer 1,3 veces lo que viene (3 veces, si ya le tiran), y apaga a los obreros más lejanos; no cambia de idea antes de 6 s. **No prende por menos de 300 de valor ni por algo que no tira**; una nave que da vueltas sin tirar cuenta un tercio. A los golpeados los manda a dormir donde no haya nadie cerca. Sobrecarga en **una pelea de verdad**: casi toda su tropa está ahí, se están tirando a menos de 36 m, enfrente hay **más de 500** y lo suyo vale **entre 0,9 y 1,8 veces** lo del otro. Contra un pueblo o un Centro sin gente, nunca. Al rojo no empieza nada nuevo, y si el otro reculó, usa los últimos segundos para irse 80 m atrás: donde esté cuando se corta se le duerme la mitad. El primer Cuartel, a los 0:45: antes de eso, con la tropa barata, a los 3:00 tenía el triple que el Shogunato y se quedaba con el mapa. `REPARTO` con `c` 0 y esa parte pasada a `h`; Herramientas antes que nadie (desde los 7:00), que con obreros dormidos rinden más. *Contra ella:* `pesa` **entera** la apagada mientras le quepa en el Cómputo, y 0 la que sobra; `flanco` = Datacenters (200 cada uno; 400 en plena sobrecarga si hay uno a tiro); `puntas` 2; cuando se pone al rojo, `noEntrar` 20 s, recula y `esperaHasta` el apagón: ahí vuelve y le pega a los que quedaron dormidos adelante.

**Pantalla.** La barra de Cómputo ocupa el lugar de la gente: prendidos, apagados y lugar; **en la sobrecarga y en el apagón la misma barra hace de reloj**. El sistema propone y la persona aprueba: antes de tocar «Todo a la guerra» el botón dice «PLAN-41 propone: 14 a la guerra, 9 obreros a dormir», y cuánto deja de entrar por minuto. Propone dos cosas y ninguna más: **la guerra**, cuando algo de más de 300 llega a 90 m de algo construido o de un pueblo suyo («Vienen: tocá Guerra, 6 a la pelea»), y **la vuelta**, cuando hace 8 s que no queda nadie («No queda nadie cerca: tocá Trabajo, 12 a la cosecha», con el botón en verde). La sobrecarga avisa el precio: «20 s con todo. Después se duerme la mitad, los de adelante primero»; el botón va en verde sólo en una pelea de las que rinden, con la misma cuenta que hace la computadora, y al empezar avisa qué hacer: «Antes de que se corte, traé a los de adelante». En la tabla del final: «Aprobaste el 97 % de lo que propuso». La caja elige también a los apagados.

**Dibujo.** Luz apagada y cuerpo caído (un dato por unidad en el material) y el Datacenter sobre la Vivienda. En la sobrecarga, los Datacenters al rojo y echando vapor; en el apagón, media base a oscuras. Es lo que mejor se lee en gris y lo más barato. Las máquinas son herramientas de una fábrica, no villanos: sin ojos rojos, hoces ni estrellas.

**Está bien cuando**
- Entre 2:00 y 25:00 hay siempre **al menos un 10 % de sus robots apagados**. Si no, el límite no aprieta y hay que bajar el tope.
- Volarle dos Datacenters en una pelea pareja le da vuelta el resultado en más de la mitad de los casos.
- Un explorador ajeno que pasea no le mueve la economía más de 3 %.
- Sobrecarga de 3 a 8 veces por partida. En peleas parejas gana con eso entre 55 y 65 %; **contra el que recula 20 s y vuelve, 35 % o menos** (papel: 8 robots sobrecargados les ganan siempre a 9 fusileros que se quedan y pierden siempre con 10; si reculan y vuelven, 8 pierden hasta con 8).
- Sobrecargar le cuesta unos 80 de cosecha a los 5:00, 130 a los 10:00 y 140 a los 15:00 (papel; jugado, 38, 132 y 183), y media tropa dormida adelante, que es lo que duele.

**Tornillo:** el Cómputo de cada Datacenter, 5 (de 5 a 7): ya está en la punta. Si se pasa de fuerte, lo que se mueve es el tope por etapa. Si lo que sobra es la sobrecarga, su número es el 50 % (de 35 a 60).

**Qué objetaron y cómo quedó**
- *Falta el calor* (nota de lore: «Sobrecarga Controlada») → la sobrecarga. Se fueron trabarse todas juntas 1 s de cada 3, el chispazo y la barra roja por pasarse: ahora lo que no entra se apaga.
- *Sobrecargada corría y pegaba: no se le podía escapar nadie* → pega más y nada más. El que recula 20 s la deja mirando.
- *El apagón apagaba obreros en casa y no se notaba* → se duerme también la mitad de la tropa, y la de adelante primero. Sobrecargar en medio del campo y no ganar en 20 s es dejarle la mitad del ejército servida al otro.
- *Se sobrecargaba de casualidad con el segundo toque* → un segundo apretado, con anillo.
- *Después del apagón había que volver a prender todo a mano* → lo que se apagó solo se prende solo.
- *Es una skin: se podía no apagar nunca nada* → el tope por etapa. Siempre tiene más robots que nadie y siempre hay algunos dormidos.
- *No tiene dónde juntar* → Desguace. No toqué los puestos de los fierros de casa: la otra propuesta (18 puestos) los agotaba el doble de rápido.
- *Parece la mitad y te hace entrar* → la dormida se cuenta entera.
- *Dos exploradores la obligan a apagar obreros* → no prende por menos de 300 ni por lo que no tira.
- *Prender de a uno aburre* → prender tropa ya apaga obreros solo, y están los dos botones.
- *Un tercer botón es uno más para mirar* → es el mismo, en el mismo lugar, y sólo cuando ya está todo a la guerra.
- *Cuando volvía la luz, media tropa seguía dormida* (los obreros despiertos le ocupaban el lugar), *los refuerzos salían dormidos en medio de la pelea, y al irse el otro nadie decía que la cosecha seguía durmiendo* → «Guerra» era un toque y ahora es un estado, con su final (regla 4). De casi tres toques por minuto de pelea a uno cada dos minutos.
- *La W iba por mayoría: querías despertar a 4 y dormías a 10* → primero prende, y el botón dice qué va a hacer.
- *«Vienen» salía cuando el que había ido eras vos*, más de la mitad de las veces → mira sólo lo construido.

**Qué cambió al jugarla** (los números, en `EQUILIBRIO.md`)
- *El límite no apretaba*: decía Centro 10, pueblo 3 y Datacenter 6, contando uno o dos pueblos. Se tienen tres, y le sobraban de tres a ocho lugares hasta los 15:00: casi nadie dormía → 7, 2 y 5. El tope por etapa era 1, 3, 4 y 6; con Datacenters más chicos quedó en 1, 3, 5 y 7, que en Ciudad y Meganación da casi lo mismo que antes.
- *Se quedaba sin plata antes de llenarse*: al 85 % ganaba 1 de 12 contra la común → la comida, al 52 % en chatarra. Tiene muchos robots y baratos, y no los puede prender a todos: es la hoja.
- *Sobrecargar contra lo que no puede retroceder*: la hoja lo pedía «por más de 300: un pueblo, un Nido, el Centro». Se jugó cada partida dos veces desde ahí, con y sin, y se miró un minuto después: contra un pueblo sin gente se perdían 226 de valor en promedio (veinte veces), y con más de 1,6 veces lo del otro, casi siempre en la puerta de un Centro, 255 (dieciocho veces). En las peleas chicas se pierde más de cosecha que lo que se gana, y de lejos el otro recula y vuelve. Rinde cuando se juega casi todo de una vez, y de cerca: ahí la computadora se pasa, y en ningún otro lado. Es de cómo la juega; la regla no cambió.
- *«Con todo a la guerra» no era cierto*: se podía sobrecargar con la mitad de la tropa prendida. Quedó en la mitad y lo dice, porque pidiéndola toda, uno recién salido o uno que apagaste para curar no te dejaba.

**Qué queda abierto**
- Decide la prueba: **la sobrecarga**. Si sobra, sale la regla 6 y la hoja queda en ocho; todo lo demás igual. Entre computadoras mueve dos puntos y medio (se pedían cuatro), porque la de enfrente recula y vuelve, que es como se le gana; contra el que se queda da vuelta la pelea. Falta verla con gente.
- *Detalle:* que PLAN-41 le proponga a la persona. Si molesta, el botón muestra sólo los números.

**Lore.** *Del mod:* el Cómputo, que el ejército lo gasta y que pasarse se paga; «Los datacenters funcionan al rojo. Todo va más rápido, hasta que algo se funde», y el Apagón de la Red; el Consejo de 41 sorteados y PLAN-41, que «no decide nada: propone»; el Consejo que «casi nunca dice que no» (aprobó el 99,6 %) y la que sí votó en contra, Anneliese Brandt, a lápiz; las fábricas tomadas sin romper nada en Brandeburgo, 2058; «el Plan quedó tuerto» cuando pierde un núcleo. *Del shooter:* «De cada unidad, su cómputo», «Descansar es recargar». *Nuestro:* apagar a mano, que no coma, el tope por etapa y el Desguace. Centinela es el nombre de su unidad propia: acá, su Explorador y su bestia (parte 10). Tono de oficina que funciona bien, no de máquina mala.

---

## FCU · Unión — un auto y cuatro empresas

> «No tiene ejército: tiene cuatro empresas y un solo auto. Donde frena, firma.»

**Qué se toca.** El auto. **El lugar donde frena dice qué empresa firma**: en campo abierto, soldados que caen del cielo (W); al lado de un pueblo vacío, aparece el precio y tocarlo lo compra; al lado de un pueblo ajeno, le cierra la válvula solo. **Nunca se gasta plata sin tocar.** Terminada la pelea, Despedir.

**Reglas**
1. **Una sola caja, Dividendos.** Comida, chatarra y litio entran uno a uno y todo cuesta la suma. Arranca con 4 obreros y 800.
2. **Los edificios caen hechos** en 10 s, un 25 % más caros, cerca de un Centro o de un pueblo propio. No tiene Cuartel, Fábrica ni Pista. Tanque, Artillería y Nave piden el **Arsenal** en pie (275): el primer tanque cae entre 6:30 y 7:00.
3. **Agente** (`age`): 80, sale del Centro en 20 s, 10 m/s, **200** de vida, sin arma, un lugar. **Uno solo.** Si lo rompen, se encarga otro.
4. **Meridian, las armas — contratar** (W), desde 2:30: a menos de 25 m del Agente o de un Centro propio. **Una tanda cada 15 s**: 2 a pie en Campamento; 5 a pie o un vehículo desde Villa. Respeta etapa y cupo. Nunca adentro del círculo de casa ajeno. La sombra del avión se ve 6 s antes, para los dos.
5. **Halvorsen-Ito, la comida — comprar**: con el Agente quieto al lado de un pueblo vacío sale la marca con el precio, 200 y 150 más por cada uno que ya tenga. **Tocarla firma**; sin tocarla no se cobra nada. A los 10 s es suyo. Es la única manera: el que se le rinde a tiros queda de nadie, y también se compra. Si el auto se va o aparece alguien armado antes de los 10 s, la plata vuelve entera.
6. **Castellane, el agua — cerrar la válvula**, desde 2:30: **gratis y sola**, con el Agente quieto a menos de 25 m de un **pueblo ajeno**, de un pueblo donde descarga Alta Mar, sea de quien sea, o de una **cuba** del Imperio. Mientras siga ahí, ese lugar **no le da nada al dueño** y a la Unión le entran **30 por minuto**. A los **20 s** sin nadie armado del dueño a 24 m, el pueblo se puede comprar: sale el precio, el de un vacío más **300**, y tocarlo firma. Se abre en el momento en que el auto se mueve o se rompe. No va adentro del círculo de casa ajeno, ni en aldeas ni en pueblos desalojados.
7. **Firma**, 60 % del precio; **sueldo**, 13 % del precio por minuto. Despedir lo corta. **Sin plata, a los 10 s se van todos juntos**, aunque estén peleando. No se despide a quien recibió un tiro hace menos de 7 s. Tilde **despedir al terminar**, prendida de fábrica: se van solos tras 25 s quietos sin enemigos a 120 m. **Cada tanda que cae les renueva el plazo a todos, y los que están de Guardia no se van.** Despedir de un golpe a más de una tanda pide tocarlo dos veces.
8. **La caja se ve**, también para el rival. La lleva **Obsidian Ledger**, la de la plata y los datos: es la dueña del avión y del **Libro Mayor**, el dibujito que aparece al lado del número.
9. La tropa no se cura: al herido se lo despide.

**Núcleo.** `entra` pasa todo a `h` y `cuesta` devuelve la suma en `h`: caja, pagos y botones andan sin tocarlos. `hace.firma` `{k,n,x,z}`, `hace.echa` `{ids}`, `hace.baja` `{k,x,z}`. `hace.compra` `{p}` es el toque que firma. Cerrar **no es una orden**: `segundo` mira dónde está quieto el Agente, pone `p.cerrado` (o `parado` en la cuba) y suma los 30 por minuto. No toca los campos ni a los obreros. `P.propio[b] = { envios:[{k,n,x,z,hora}], tanda:hora, quiebra:hora, tilde:1, auto:{ p, desde } }`. `marca` = contratado. `segundo` cobra; se van con `P.saca`. `cura` 0.

**La computadora.** *Para jugarla:* guarda una parte de todo lo que juntó (esa plata no la gasta `paga()`) y con eso hace salidas: elige un pueblo, algo suelto o la base, lleva al Agente cerca, contrata ahí lo que hace falta para ganarle a lo que hay, pelea con el auto 28 m detrás del choque y al terminar los echa. Con más de 2.200 en la caja saca la tilde y se los guarda de una pelea para la otra, hasta que le quedan 440. Si le tiran a un obrero o a un edificio de su casa, o le entra tropa por más de 700, deja todo y contrata en la puerta del Centro. Si son menos y no tiran, contrata una **ronda**: se planta de Guardia 55 m adelante, corre al que se queda más de 15 s, y se queda 90 s después del último que vio; todo lo demás sigue. Si en ese rato hay adónde ir, la ronda va con la salida. A los obreros que quedan sin campo les pide Huertas, antes de guardar para contratar; y junta menos que las otras, hasta 14, 22, 26 y 30 según la etapa. Un pueblo vacío que conviene va antes que otra pelea. Sin pelea, va al pueblo ajeno (o puerto, o cuba) que no tenga guardia, le cierra la válvula, y se va si aparece alguien armado a 40 m. Compra el pueblo que se paga antes de 12 minutos, contando en el ajeno lo que deja de darle al otro, y desde el segundo sólo si después le quedan 100 para contratar; los demás, si con eso llega a cinco, si al otro le quedan cuatro o cinco o si le sobran 1.100. Las Herramientas, el Armamento y la producción en serie los pide ella misma, según lo que ya gastó en contratos. Pone un Nido al lado de cada pueblo suyo, que no tiene quién lo cuide. *Contra ella:* `pesa` suma la caja partida por 0,7, hasta dos tandas; `flanco` = el Agente; `trato` = un soldado parado en cada pueblo propio (`deja`), y dos al auto apenas cierra algo (`manda`).

**Pantalla.** Con la W en la mano, siete tarjetas en un renglón, con firma y sueldo por separado: se elige con el 1 al 7 o tocándola, y queda para la próxima. Arriba, **un solo número: la caja, con «alcanza para 2:10» al lado**; la del rival, chica, en el rincón de él. El reloj de tanda va en la W, no aparte. Dos tarjetas a la izquierda: **Agente**, en qué anda, y tocarla lo elige y va; y **Nómina**, cuántos hay y cuánto cobran, y tocarla los elige a todos, para echarlos con la J: si son más de una tanda, la primera vez dice cuántos se van y cuánto sale volver a llamarlos. Diez segundos antes de que se vayan solos, la Nómina lo dice, con reloj. Sobre el auto, **la marca grande de la empresa que está por firmar** y su precio: fusil, espiga o gota; se toca ahí mismo. El pueblo cerrado se pone gris con la gota tachada. Avisos: «Válvula cerrada» y, **recién cuando a ella le alcanza la plata**, «Tu pueblo se vende» al dueño, que ve el precio y sabe que echando al auto se termina. Cuando firma, al otro le dice que lleve a alguien armado sólo si tiene uno que llega en los 10 s; si no, que está comprando un pueblo, y dónde. Con soldados elegidos, el rótulo de un pueblo vacío dice «Tus soldados no lo toman» y cómo se compra; y si los mandan igual, lo dice un aviso, una vez. Si faltan 20 s para quedarse sin plata, en rojo, «No alcanza para pagarles: echá a algunos o se van todos».

**Dibujo.** Agente: un autito limpio sobre el Explorador, sin arma, con la marca de la empresa en el techo. Paracaídas y polvo, que sirven para tropa y edificios. La válvula se ve en el auto y en el pueblo; **nunca se dibuja agua corriendo**: eso es del Directorio.
*Hecho:* el auto lleva pintadas las cinco barras, y cuando frena levanta un disco con el fusil, la espiga o la gota tachada; andando, lo baja. El Ala de Obsidiana entra desde su casa con la sombra ya puesta en el lugar, frena, suelta y sigue. El soldado baja en un paracaídas, el vehículo en tres y el edificio en cuatro, y al pisar queda la tela que se desinfla. Al que echan se lo ve irse caminando. El pueblo cerrado pierde el color, con el disco de la gota plantado delante.

**Está bien cuando**
- El primer tanque cae entre 6:30 y 7:15.
- Con 800 de caja y sin ingresos no puede tener más de 1.200 de tropa a la vez: dos Tanques, y a los dos minutos ninguno.
- Pasa más de la mitad de la partida con menos de 300 de tropa en el campo, y **no se rinde** por eso.
- Desde los 4:00 cierra una válvula cada tres minutos más o menos; al que está atento le lleva menos de 25 s echar el auto (papel: dos fusileros lo rompen en 21); **un soldado en cada pueblo la obliga a pelear para comprarlo**.
- En partidas largas no gana por cinco pueblos más de una de cada cinco veces.

**Tornillo:** el sueldo, 13 % (de 7 a 14). Empezó en 10 y estuvo en 12; los que se probaron, en `EQUILIBRIO.md`.

**Qué objetaron y cómo quedó**
- *Faltan las cuatro corporaciones, que son la facción* (nota de lore) → las cuatro están y ninguna es un botón nuevo: el lugar dice cuál. Se fueron el segundo Agente, el premio por romper la Bóveda, comprar el pueblo ajeno como acción aparte y «sin logotipos».
- *Frenaba al lado de un pueblo para mirar y le cobraban 500* → nada se compra solo: sale el precio y hay que tocarlo.
- *La válvula costaba 60, la caja no crecía y convenía más contratar* → es gratis y paga 30 por minuto. Y comprar el ajeno baja de +500 a **+300**: así, cuatro soldados y un sitio de verdad salen parecido (papel: 500, 650 y 800 contra 470, 620 y 770), pero sin ruido.
- *Echar a los obreros de los campos a 25 m del auto era una regla escondida* → salió.
- *A Alta Mar y al Imperio no tenía a quién cerrarle nada* → le cierra el puerto donde descarga y la cuba.
- *Castellane «corta o abre el agua» pisa al Directorio* → cierra un pueblo ajeno por un rato, con el auto ahí parado; no inunda, no riega y no dibuja nada en el suelo.
- *Quince fusileros en la puerta a los 2:36* → tregua, círculo de casa y tandas de 2.
- *Quedarse sin plata convenía* → se van todos juntos a los 10 s.
- *Tanque a los 5:40 por 360* → pide el Arsenal.
- *Despedir al que está por morir* → la regla de los 7 s.
- *Ganar comprando los cinco pueblos* → +150 por cada uno que ya tenga: los cinco vacíos salen 2.500; tres vacíos y dos ajenos, 3.100. Y hay un solo auto. Es lo primero a medir en partidas largas.
- *Olvidarse de despedir es un impuesto a la distracción* → la tilde.
- *El Agente moría antes de firmar* → los pueblos no le tiran al que firma.
- *Para el que mira, es igual al Shogunato* → acá **paga antes, contrata ella y caen del cielo en el frente**; allá recibe primero, queda debiendo y salen caminando de su Centro.

*Al hacerla y jugarla:*
- *Con el sueldo en 10 % le ganaba 72 de 100 al Reino Celeste, y 68 ya con la computadora arreglada* → **12 %**. Los números, en `EQUILIBRIO.md`.
- *El tope de 1.100 de tropa con 800 no lo cumplía ni el papel: dos Tanques son 720 de firma y valen 1.200* → el tope es 1.200.
- *«Contra ella, un soldado en cada pueblo» lo decía la hoja y la computadora no sabía hacerlo* → `trato.deja` y `trato.manda`, que sirven para cualquiera. Sin eso le compraban los pueblos vacíos de gente.
- *La computadora guardaba para contratar y no pagaba ninguna mejora: al Shogunato le ganaba 26 de 100* → las pide su gesto, según lo gastado en contratos.
- *Comprar sólo lo que se paga en 12 minutos la dejaba con uno o dos pueblos, mirando cómo el otro juntaba cinco* → con cuatro del otro lado, compra a cualquier precio.
- *Y gastarse hasta lo último en el segundo pueblo la dejaba sin con qué defenderlo: a la común le ganaba 39 de 100* → lo compra si le quedan 100.
- *Se quedaba siete minutos encerrada, con 3.300 en la caja y quince contratados, porque el otro andaba cerca sin atacar; y así perdía por los cinco pueblos* → si le alcanza, sale a buscarlo. Y con mucha plata deja de echar a los que va a volver a contratar: la firma se paga de nuevo, el sueldo no llega a eso en cinco minutos.
- *Una sola W y siete cosas para contratar* → tarjetas con número, que se cambian sin soltar el verbo. No es un botón más: es de qué se elige adentro de ése.
- *Comprado el pueblo, al dueño de antes le decía que «vuelve a dar»* → «se abrió» se dice sólo si sigue siendo suyo.

*En la mirada, jugándola de nuevo:*
- *Tres exploradores que sólo se asomaban a la casa le ganaban a la computadora: firmaba para defenderse, los echaba a los 12 s, volvía a firmar, y mientras tanto ni salía ni pagaba las Huertas, con veinte obreros parados* → la ronda, y las Huertas antes que la guarda. El amague quedó de prueba: `pruebas/propio/amague.mjs`. **La regla no cambió**, sólo la computadora.
- *La tilde desarmaba el ejército mientras se lo juntaba, aun de Guardia, y nada avisaba* → decía «se van solos tras 25 s quietos sin enemigos a 120 m», cada uno por su cuenta. Ahora cada tanda renueva el plazo de todos, los de Guardia se quedan, y la Nómina muestra el reloj.
- *Con los obreros trabajando, que antes estaban parados, le ganaba 74 de 100 a la común* → la computadora junta menos obreros (16, 27, 30 y 35 pide la común; ella, 14, 22, 26 y 30).
- *Y al Reino Celeste, 81 de 100 en las primeras 16* → el sueldo, de 12 a **13 %**, que es el que mueve esa cuenta. Los números, en `EQUILIBRIO.md`.
- *«Rompele el auto» en diez segundos, a quien no tenía a nadie cerca: se podía en 3 de 40* → se le pide algo sólo si llega.
- *«Tu pueblo se vende por 650», y a la Unión no le alcanzaba* → al dueño se le avisa cuando le alcanza; a ella, a los 20 s, como antes.
- *Una J de más echaba a los ocho Tanques* → más de una tanda pide dos toques, como Demoler.
- *Mandar soldados a un pueblo vacío no hacía nada, y nadie decía por qué* → lo dice el rótulo, y la tarjeta del inicio dice cómo se compra.
- *«Se van todos en 20 segundos», y eran 30: a los 20 se acaba la plata, y ahí arranca el reloj de diez* → sin número: el número lo lleva el reloj.

*Al dibujarla:*
- *La gota tachada arriba del pueblo la tapaba el tanque de agua, y el número le caía encima* → va plantada afuera, del lado del que mira, con el número arriba.
- *Un empujón de otra unidad hacía titilar el disco del auto* → espera un tercio de segundo antes de bajarlo.
- *La ficha del pueblo cerrado seguía diciendo «Da 30»* → «Cerrado: ahora no da nada».
- *«Perdiste un agente» salía junto con «Perdiste el auto: pedí otro»* → queda el que dice qué hacer.

**Qué queda abierto**
- **Va: las cuatro corporaciones**, en versión simple. Si un día se sacan: una sola empresa sin nombre; se contrata y se compra igual, el pueblo ajeno se compra con 20 s de Agente al lado, y no hay válvula.
- Decide la prueba: **la válvula**. Si sobra, quedan las cuatro como marcas y el pueblo ajeno se compra igual, sin que se corte nada antes. Entre dos computadoras no mueve nada (`EQUILIBRIO.md`, pasada 6); falta verla entre personas.
- Decide la prueba: **un solo auto**. Si aburre esperarlo, el segundo llega en Ciudad, con la misma tanda cada 15 s para los dos.

**Lore.** *Del mod:* las Cuatro —Castellane el agua, Halvorsen-Ito la comida, Meridian las armas, Obsidian Ledger las finanzas— en una sola mesa; los Dividendos; «No hace falta un ejército. Se cierra la válvula y se espera»; el Libro Mayor de Obsidian, que «sabe lo que debe cada uno»; que militarizarse le cueste a la economía de todos los días; el agua que «se factura por litro»; el Ala de Obsidiana, que aterriza donde diga el contrato; los agentes con nombre de papel de banco (Escrow, Short Seller). *Del shooter:* «No me pagan para eso», «Cuenta cerrada». *Nuestro:* el auto, los edificios que caen hechos y la caja a la vista. El humor de cada empresa y el precio que sube si llamás siempre a la misma quedan para la campaña.

---

## ZJP · Shogunato — deberle a tres

> «Le prestan todo, hasta los obreros, y siempre está debiendo.»

**Qué se toca.** Tres **faroles**, uno por Casa, siempre en el mismo lugar. Tocar pide; en el de Sakaguchi, tocar de nuevo paga. Cada uno con su letra: **W** Sakaguchi, **J** Kanemura, **L** Akabane. **La vela de cada farol es el reloj.**

**Reglas**
1. **Arranca** con 6 obreros, 50 c y 80 h. El Centro **no hace obreros**; no tiene Fábrica ni Pista. Cuartel, sí. La Bestia, que es de todas, le sale del Arsenal.
2. **Sakaguchi presta gente**, desde 0:00: 4 obreros. Pide 320 de lo que sea en 2:00, y 40 más cada vez, hasta 560. Se paga **tocando el farol**, todo junto y de lo que más haya: pagar o gastar en otra cosa es la decisión.
3. **Kanemura presta máquinas**, desde **4:00**: en Campamento 2 Exploradores (deuda 360), en Villa 1 Tanque (780), en Ciudad 2 Tanques y 1 Artillería (2.080): 1,3 veces lo que valen. Se paga rompiendo por eso en 2:30, con cualquier cosa propia. Obreros y cargueros cuentan la mitad; los edificios, enteros, y el que se está levantando, la parte que ya está.
4. **Akabane presta soldados**, desde 2:30. Mientras quede un pueblo vacío que se pueda tomar: 2 Fusileros, y se paga sumando un pueblo en 1:30. Después: 3 Fusileros y 2 Antitanques, y se paga con un pueblo **ajeno** en 3:00. No cuentan los desalojados ni los tapados por una aduana; si no hay ninguno que se pueda tomar, su farol no se prende. Contra Alta Mar, que no tiene pueblos, romperle una **barcaza anclada** vale como tomarle uno.
5. **Si cumple**, lo prestado es suyo y queda entero de vida; sigue con la marquita de la Casa. Una deuda por Casa a la vez. Todo **sale caminando de su Centro**; nunca aparece en el frente.
6. **Si no cumple, cobran: Deudas de Sangre.** Durante **25 s**, todo lo que esa Casa le dio alguna vez, lo debido y lo ya pagado, **deja de tirar, da media vuelta y camina hacia su Centro** (los 6 obreros del principio son suyos y no cuentan). Al terminar, la Casa se lleva **todo lo prestado que no se terminó de pagar** —lo que había pagado a cuenta se pierde— y cierra 2:30. Lo pagado vuelve a hacer caso. Si de esa Casa no queda nadie, cierra igual y no se avisa: no hay a quién ver irse.
7. Los faroles y sus velas **los ve también el rival**, con aviso a los 30 y a los 10 s, si queda alguien a quien ver irse.
8. Al que se queda **sin ningún obrero**, Sakaguchi le presta siempre, aunque esté cerrado, no haya lugar o se le deba: la deuda nueva reemplaza a la vieja. El que **rompe algo prestado y sin pagar** cobra un cuarto de su precio en chatarra.

**Núcleo.** Entra casi entera en su archivo. `P.propio[b] = { sak, kan, aka }`, cada una `{ pide, van, vence, cierra, veces, ids, para }`. `marca` = Casa (queda después de pagar), `vence` = hora. El cobro es `mudo` y una marcha al Centro para los que tienen esa marca hasta `para`; mientras tanto `puede` les niega cualquier otra orden. Llega con `P.crea` en la puerta del Centro, se va con `P.saca`. Kanemura cuenta con `cayo`; Akabane, con el cambio de dueño en `pasaPueblos` (o con la barcaza anclada que cae). `hace.pide` y `hace.paga` `{k}`. `socorro` no da nada: lo reemplaza la regla 8.

**La computadora.** *Para jugarla*, tres preguntas por segundo: ¿pago a Sakaguchi a tiempo, a como viene entrando?, ¿hay a menos de 200 m, de la tropa o de la puerta, algo por 1,3 veces la deuda?, ¿hay un pueblo a menos de un minuto, de la puerta si está vacío y de la tropa si es ajeno? **No abre una deuda nueva si alguna de las que tiene no llega a cumplirse al ritmo que viene**; eso se mira recién pasada la mitad del plazo, que antes todas parecen perdidas. Deja de pedir obreros a los 26. Con máquinas prestadas en la calle, **va a buscar**, no espera. Si un cobro empieza en medio de una pelea, lo demás recula con ellos. *Contra ella:* `esperaHasta` = la hora en que vence lo más caro, sólo si lo prestado vale más que lo propio cerca; ahí **entra en los 25 s del cobro**. Si no, sale a romper lo prestado, que paga.

**Pantalla.** En cada farol: qué da, qué pide, cuánto va (`500 de 600`) y la vela. Antes de pedir dice qué pasa si no cumplís («Si fallás: 12 obreros dan media vuelta 25 s»). Habla siempre la misma persona, el que lleva el Libro del Giri: nunca amenaza, recuerda. Ningún cartel que tape el campo.

**Dibujo.** Tres faroles que se distinguen por la forma, no sólo por el color: Kanemura cuadrado y verde, Sakaguchi redondo y rojo, Akabane alto y violeta. Lo prestado lleva el farol chico arriba; lo pagado, una marquita. En el cobro, el farol se pone rojo y **todo lo de esa Casa baja el arma, da media vuelta y se va caminando a casa**: se lee desde lejos y sin cartel. La grúa grande del astillero es el Mecha arrodillado: al que se entera a los 24:00 le tiene que cerrar.

**Está bien cuando**
- La computadora cumple **dos de cada tres** deudas (de 55 a 75 %).
- A los 5:00 tiene de 22 a 26 obreros y casi nada en la caja; a los 10:00, no más de 4.500 libres sin pelear.
- Tiene al menos una deuda corriendo el 70 % del tiempo hasta los 20:00.
- El que entra en los 25 s del cobro gana esa pelea más de 6 de cada 10 veces.

**Tornillo:** cuánto hay que romper para Kanemura (**1,3** veces el valor; de 0,8 a 1,3: está en la punta). Si el cobro pesa mucho o poco, su número son los **25 s** (de 12 a 25: también en la punta).

**Medido**, computadora contra computadora: contra la común gana 57 % de 80; contra el Reino Celeste, 36 % de 160 (entra por un punto); con el gesto quieto, 0 de 40. Cumple 73 de cada 100 deudas: Sakaguchi todas (a los 1:07, y nunca más de 1:39), Akabane 64, Kanemura 55. Es más fuerte tarde: entre los 15:00 y los 20:00 tiene uno o dos pueblos y entre la mitad y dos tercios de la tropa del otro, y a los 25:00, en Meganación, lo pasa. Cada pasada, en `EQUILIBRIO.md`.

**Qué objetaron y cómo quedó**
- *Las Casas estaban cruzadas* (nota de lore) → Sakaguchi, la gente; Kanemura, las máquinas; Akabane, los soldados.
- *Tres castigos distintos no se aprenden, y al rival no le dicen cuándo entrar* → un solo cobro para las tres. Se fueron el recargo de un cuarto por tener otra deuda abierta, que se llevaran lo tuyo, y el sello, el banderín y el reloj por separado.
- *Quedarse quietos 20 s en medio de la pelea era regalar el ejército, y raro de mirar* → dan media vuelta y se van a casa: el que ataca gana el lugar, no todo.
- *La regla de la tercera deuda era una cuenta más* («si debés a las tres y fallás una, cobran las tres») → salió. Cada deuda vence sola; el nombre Deudas de Sangre queda para el cobro.
- *¿Lo que ya pagó de esa deuda se devuelve?* → no. Se llevan lo prestado y lo pagado a cuenta se pierde; el farol dice todo el tiempo cuánto va.
- *Que se vayan también los pagados suena injusto* → es lo que hace que deber siga importando a los 15:00; y a los 25 s vuelven, enteros.
- *Akabane pagaba por hacer lo que ibas a hacer igual: 1.200 gratis antes de 5:30* → 2 soldados mientras haya pueblos vacíos; después, uno ajeno.
- *Dos exploradores gratis a los 2:00* → Kanemura abre a los 4:00, y el obrero cuenta la mitad.
- *La respuesta era encerrarse, aburrida para los dos* → romper lo prestado paga, y los faroles dicen cuándo se le va la tropa.
- *Tres botones que se aprietan apenas se prenden* → Sakaguchi se paga a mano, y una deuda que no se cumple se lleva a los viejos de paseo.
- *Quedarse sin obreros era morir en vida* → la regla 8.
- *W y después 1, 2 o 3 son dos teclas, y del 1 al 9 son los grupos de tropa* (Vuelta 1, al jugarla) → una letra para cada Casa: W, J y L, que son las que el juego ya tiene para los verbos.
- *Pagar de a poco pide otro botón y otra cuenta* (Vuelta 1) → el sobre va entero y de una vez.
- *Sin Fábrica no hay de dónde sacar la Bestia* (Vuelta 1) → del Arsenal, que acá es el astillero: la grúa grande es el Mecha.
- *Sakaguchi nunca apretaba* (la mirada de la Vuelta 1) → la regla daba 3:00, y la computadora le paga a los 1:08, y como mucho a los 1:39, en los tres niveles: la vela no decía nada. Ahora son **2:00**.
- *La computadora de enfrente espera a que le cobren pero no entra* (la mirada) → medido: durante un cobro sale a atacar el doble de seguido que en el resto de la partida. Lo que sí se vio es que contra el Reino Celeste perdía de más (34 % de 80): ahí se aflojó Kanemura, de 1,3 a **1,2** veces. Las cuentas, en `EQUILIBRIO.md`.
- *El otro demolía lo que le estaban rompiendo, y a Kanemura no se le pagaba* (la mirada) → es la «Sin sorpresa» de todas, que hablaba sólo de despedir gente: con tiros encima tampoco se demuele ni se desarma.
- *Un cimiento recién marcado pagaba como el edificio entero* (la mirada) → paga la parte que ya está levantada.
- *Los cobros sin nadie a quien cobrarle se avisaban igual, y la franja llevaba a un lugar vacío* (la mirada) → sin gente no hay cobro: esa Casa cierra y listo. Con gente, la franja lleva adonde están yéndose, y al terminar dice que los pagados ya hacen caso.
- *El rojo de Sakaguchi y el rojo del cobro eran el mismo* (la mirada) → en el cobro el farol chico se apaga y se prende.
- *Con romper 1 vez lo prestado ganaba dos de cada tres* (Vuelta 1, medido) → 1,3 veces, y el cobro, 25 s en lugar de 20. Contra el Reino Celeste eso era de menos (34 % de 80): quedó en **1,2**, que da 36 % de 160.

**Qué queda abierto**
- Decide la prueba: **el cobro**. Si sobra, la Casa se lleva lo que se debía y cierra 2:30, sin que nadie más dé media vuelta. Quedan las mismas ocho reglas, más cortas.
- **Cuánto cierra la Casa que cobró:** resuelto, 2:30 y no 3:00, con Kanemura en 1,3 veces. Con 3:00 pasaba demasiado rato sin a quién pedirle: `EQUILIBRIO.md`, pasada 5.
- **La W se queda sin uso**: con 26 obreros ya no se le pide más gente a Sakaguchi, y a veces pasan más de 5 minutos sin tocar un farol (la mitad de las partidas), cuando la meta son 2. Falta decidir qué más presta, o si a esa altura la W pasa a otra Casa: es una regla nueva, no un número.
- Decide la prueba: que se vayan también los pagados. Si pesa mucho, sólo lo debido, y la Casa cierra 4:00.

**Lore.** *Del mod:* las tres Casas y quién es quién («La plata de los Zaibatsu, el músculo de la Yakuza, la ciencia de SRS»), Kanemura, Sakaguchi y Akabane; el Giri y el Libro del Giri, que lleva Tadashi Mori: «Nunca cobra una deuda. Solo le recuerda a la gente, muy amablemente, que existe»; los faroles; Las Casas Afilan los Cuchillos, Laboratorios Cerrados, Deudas de Sangre; el Mecha construido en secreto: «No eran grúas»; la que manda, la Shōgun Almirante Kaede Mori: «Desde hoy, los astilleros responden a mí». *Del shooter:* «La deuda se paga de pie», «{x} saldó su deuda». *Nuestro:* las tres maneras de pagar, los plazos, los segundos del cobro y el premio por romper lo prestado.

---

## NRE · Roma — la legión y su fama

> «Tres legiones y ningún soldado suelto. De frente les duele mucho menos.»

**Qué se toca.** Un clic agarra a los seis. W y arrastrar: el punto dice dónde se para; la flecha, para dónde mira. Y a la legión que ganó mucho, **Darle la tierra**.

**Reglas**
1. **Tres legiones y no más**: **I Italica**, **V Macedonica** y **XII Fulminata**. Seis hombres que salen juntos del Cuartel (270 c, 90 h, 60 s, 6 lugares). Desde Villa, dos llevan cohete siempre y la legión sale 270 c y 170 h. Si una muere entera, se encarga de nuevo.
2. **De frente**, 120 grados, entran **dos tercios** de balas, cohetes y cañonazos. Explosiones y martillos entran enteros. De costado y de atrás, todo. Vale con tres o más en pie, y **con la legión plantada** (W); marchando no hay escudo. Plantada gira sola hacia el enemigo que más vale a menos de 60 m; girar más de 45 grados deja **3 s sin escudo**.
3. **Acampa** tras 10 s plantada y sin tiros. Ahí se descarga, se levanta a menos de 25 m cualquier edificio menos Centro, Nido y Cañón, y **come del lugar**: 80 c por minuto hasta 400. Después esa tierra queda pelada y no se come a menos de **90 m** de ahí nunca más: en su tercio del mapa entran unos 19 campamentos. Pegada a un pueblo propio (24 m) come sin pelar.
4. **Se repone** en el campamento: un hombre cada 10 s a 45 c y 15 h, **sólo tras 7 s sin tiros**. Los vivos se curan ahí (1,5 % por segundo) y en ningún otro lado. No acampa ni construye adentro del círculo de casa ajeno, ni cierra filas entre los árboles del Imperio.
5. **Fama**: los galones de siempre, pero **de la legión entera**: suma lo que rompe, y el que entra a reponer los hereda. Con **500** es **Veterana**: pega 20 % más y aguanta 15. Con **1.200**, **Famosa**: 40 y 30. Si muere entera, se pierde: el águila queda en el pasto.
6. **La Famosa no se va de una pelea.** Si le pedís que se vaya en el medio, dice que no, **aguanta 20 s más y recién ahí sale**, o antes si la pelea se termina. «En el medio» es que tiró o le tiraron hace menos de 7 s y enfrente, a menos de 60 m, hay **tropa por más de 300**: edificios y obreros no cuentan. El reloj de 20 s se ve al lado de su águila, **para los dos**. Una vez por pelea. Cegada, o con el otro tapado por el monte, hace caso como las demás. Todo lo demás lo obedece siempre: adónde ir, dónde plantarse, para dónde mirar.
7. **Darle la tierra**: una **Famosa** acampada y sin tiros se retira para siempre y su campamento queda como **Colonia de Veteranos** (800 de vida): da **60 c por minuto** sin obreros y sin pelar la tierra, y al lado se construye igual que en un campamento. **Tres como mucho**, una por nombre de legión. No tira, y no va en el círculo de casa ajeno. Libera los 6 lugares y la legión se puede encargar otra vez, sin fama.
8. No tiene Huertas, Explorador ni soldados sueltos. Fábrica y Pista, sí. Arranca con 5 obreros, la Legión I con cuatro hombres, 240 c y 240 h.

**Núcleo.** `sale('leg')` = 6. `P.propio[b] = { leg:[{ ids, x, z, giro, estado, desde, comio, roto, noVa:hora }], pelada:[{x,z}], colonias:[id] }`; `lazo` = número de legión; `roto` = la fama. Se planta con `_entrega` y Guardia, que ya no persigue. `golpe` compara el origen del tiro con el giro **de la legión**; la fama es la tabla `GALON` que ya está (`tablas.js:99`), contada con `roto` y con 500 y 1.200 en lugar de 2 y 5. `puede` contesta «en 20 s» a los pasos que alejan a una Famosa de la pelea, y la orden queda guardada con su hora. `campamento` es un edificio que se pisa, con `baja`, que aparece al acampar y se saca al irse; `colonia` es el mismo, fijo. `hace.planta` `{ids,x,z,x2,z2}`, `hace.tierra` `{ids}`.

**La computadora.** *Para jugarla* se intercepta `ordena`: mueve tres bloques, no dieciocho soldados. Deja que giren solas; si le entran por dos lados, planta dos legiones espalda con espalda contra un edificio. En calma, cada legión busca tierra sin pelar hacia adelante, a menos de 60 m de otra. **Al próximo pueblo manda a la de menos fama**, y a la Famosa la planta donde quiere quedarse, no de paso. Le da la tierra a una Famosa sin enemigos a 120 m si todavía no son los 22:00, y nunca queda con menos de dos legiones. *Contra ella:* `puntas` 2 siempre; Artillería primero; `pesa` × 1,3 a la plantada si se le entra de frente; a la Famosa, **cerrarla**: la agarra de frente con poco más de 300 y mete el resto por el otro lado; tiene 20 s en los que no se va.

**Pantalla.** Tres tarjetas fijas (I, V, XII) con cuántos quedan, si marcha, está plantada o acampada, y un **águila** chica que se enciende al pasar 500 y 1.200. Abanico de 120 grados en el suelo, **también para el rival**. Chispas en el escudo de frente y golpe seco de costado. Al arrastrar: verde donde hay tierra, marrón donde está pelada. Con una Famosa en medio de una pelea, el cursor dice **antes del clic** «La XII no se va: 20 s», y después el reloj corre al lado del águila. Avisos: «Aydın no firma la retirada», «Se perdió el águila de la I».

**Dibujo.** Escudo rectangular adelante y pose cerrada, campamento bajo con empalizada y carpas; la Colonia, el mismo campamento con techos y sembrado; mancha de tierra pelada. **El águila es de aluminio, chica, de perfil y con las alas cerradas**, en un palo de campaña. Sin siglas, haces de varas, brazos en alto ni penachos.

**Está bien cuando**
- Una legión quieta de frente le gana a 7 fusileros y pierde con 8 (papel, y es la meta). La Veterana le gana a 9 y pierde con 10; la Famosa le gana a 10, a 11 siete de cada diez, y pierde con 12.
- Tres en triángulo pierden contra 22 fusileros en dos puntas (papel, sin reponerse, que ahora es lo que pasa en pelea).
- La computadora hace por lo menos una mudanza cada 3 minutos hasta los 20:00.
- La primera Veterana aparece cerca de los 9:00 y la primera Famosa cerca de los 14:15 si todo lo rompe la misma (papel); repartiendo entre las tres, 15:30 y 21:00. **Repartir las victorias tiene que rendir parecido** a inflar a una.
- Da tierra de 1 a 3 veces por partida, y más de una vez prefiere no darla.
- Quien la juega por primera vez entiende por qué la XII no volvió enseguida, sin leer nada: lo dicen el cursor y el reloj.

**Tornillo:** cuánto entra de frente, dos tercios (de 0,6 a 0,8). Si lo que sobra es la fama, el 40 y 30 de la Famosa baja a 30 y 25 (papel: le gana a 10 y pierde con 11).

**Qué objetaron y cómo quedó**
- *Faltan los nombres y que la que gana se ponga menos obediente* (nota de lore) → I, V y XII, fama y una que no se quiere ir, **con límite**: 20 s y sale. Se fueron fijar el frente a mano, elegir cuántos cohetes y el botón de romper filas.
- *Que además saliera a perseguir la perdía sola contra dos soldados que reculan* → salió. Una facción que castiga por ganar no la elige nadie: la famosa aguanta donde la pusiste, no se manda sola.
- *«No retrocede» sin fin era quedarse sin la legión, y con un obrero cerca se trababa* → 20 s, una vez por pelea, y sólo con más de 300 de tropa enfrente.
- *La fama daba menos que los galones de todos* (10 y 20 contra 20 y 40) → son los mismos galones, de la legión entera y heredados.
- *Colonias al lado de colonias: 60 por minuto y además se comía ahí* → sólo la Famosa pide tierra, tres como mucho, y al lado se construye pero no se come.
- *Una regla más para la que ya cansa* → la fama no se maneja, se mira; darle la tierra es una vez cada diez minutos, y saca una legión de encima.
- *Se completa sola peleando* → sólo tras 7 s sin tiros.
- *Tres por 120 grados son 360: no hay costado* → sin reponerse pierde contra dos puntas, y la computadora aprende a entrar por dos lados antes de que exista Roma (gancho 15).
- *Gente armada en tu puerta a la 1:49, y se pone a construir* → tregua y círculo de casa.
- *La tierra no se acababa nunca* (42 campamentos) → 90 m entre uno y otro: 19.
- *Girar tres legiones cada 5 s cansa, y la computadora lo hace perfecto* → giran solas y pagan 3 s.
- *Dos tercios no se ve* → abanico, chispas y sangre. Si en la captura en gris no se entiende, este número no sirve.
- *¿El cañonazo tendría que pasar el escudo?* → no hace falta: probé las dos maneras y da lo mismo, porque a la gente ya le entra el 30 %.

**Qué queda abierto**
- **Va: la legión famosa que deja de obedecer**, con límite: 20 s y sale. Si un día se saca: la fama sólo hace pelear mejor y la regla 6 sale entera.
- Decide la prueba: **darle la tierra**. Si sobra, salen el botón y la Colonia; lo demás no se mueve.
- *Detalle:* el águila. Si no se ve, el número de la legión que se enciende.

**Lore.** *Del mod:* las tres legiones con nombre y legado; el prestigio de cada una («Su águila da miedo») y que las que ganan mucho quieren su parte; «Las legiones obedecen primero a sus legados y después a Roma»; el Testudo, las formaciones cerradas con escudos; «Colonias de Veteranos: cada veterano recibe tierra, y se acuerda de quién se la dio»; «Roma come más de lo que cosecha»; el Águila de Oro, «y perderla es la peor deshonra»; «Ustedes me hicieron. Ustedes me pueden deshacer»; y el águila de campaña, que «es de aluminio y pesa menos que mi mochila. Igual nadie quiere ser el que la pierda». *Del shooter:* «El campamento se levanta al alba», «Donde paran, levantan una ciudad», «Cerramos filas», «Nadie retrocede dos veces». *Nuestro:* que coman del lugar, la tierra pelada, los números y el límite de la desobediencia. El motín y la legión que aclama a su propio emperador quedan para la campaña.

---

## ZAL · Albión — martillar y subirse

> «Los obreros se te trepan al tanque, lo paran y lo rompen a martillazos.»

**Qué se toca.** Obreros elegidos y clic derecho sobre cualquier cosa de hierro. Sobre restos o fierros, W y arman una máquina ahí mismo, **y se suben a manejarla**.

**Reglas**
1. **La única persona es el obrero** (50 c, 150 de vida, 25 s). Hace todo.
2. **Martillo**: 30 cada 1,2 s, a 2,5 m. **Hierro, entero** (vehículos y barcos; Nido, Cañón y Depósito, la mitad). **Gente y robots a pie, 30 %.** **Lo demás, poco**: edificios, un cuarto; Centro, aldea y pueblo, un décimo; aire, nada. El escudo de Roma no lo para.
3. **Trepados**: tres paran cualquier vehículo o edificio: no anda, no tira, no produce **ni da lo suyo** (el Datacenter no da Cómputo, el Templo no junta luz, la cuba no hacha, la aduana no cobra). A un robot a pie lo para **uno**. La bestia pide seis. Centro, aldea y pueblo no se paran. Los obreros que están a menos de 20 m de una máquina ajena **quieta**, o a menos de 6 de una que anda, **se trepan solos**, hasta cinco por máquina, y al terminar vuelven a lo suyo; **a correr una los mandás vos**. De las máquinas no huyen; de la gente armada, sí, como todos.
4. **Armar en el campo**, a menos de 14 m de unos fierros, unas Ruinas o un pueblo propio, **sólo en chatarra**: Explorador **40** y 150 s de obrero (con tres, sale a eso de 1:35), lo manejan **2**; Tanque (Villa) **450** y 160 s, **3**; Artillería (Ciudad) **250** y 130 s, **3**. **Los que lo arman se suben**: ya no cosechan, no se bajan y siguen ocupando su lugar; la máquina no ocupa otro. Si al terminar no hay gente al lado, queda quieta y vacía hasta que lleguen. A medio armar se puede romper.
5. **Si se la rompen, saltan** los que iban arriba, con **media vida** (75) y el martillo en la mano.
6. **Restos**: todo Explorador, Tanque o Artillería roto, de cualquiera, deja un montón 90 s. Albión rearma **ese mismo** por el **40 %** (el tanque, 180) y un tercio del trabajo; se suben los que lo rearman, sale con media vida y no vuelve a dejar restos. Si lo pisa un vehículo ajeno, se deshace.
7. No tiene Cuartel, Fábrica, Pista ni litio. Desde Villa, el **Depósito** también saca obreros (35 s).

**Núcleo.** El martillo es una **faena** (oficio 4), no un arma: si fuera arma, `busca` y `fuerza` contarían a todos los obreros como tropa. `paso` cuenta trepados y pone `freno` 0, `mudo` y `parado`. El que maneja es oficio **5**: sale del mapa como el que está en el refugio, con `lazo` = la máquina; `cayo` lo devuelve en un lugar libre a menos de 5 m. `cupo` de la máquina tripulada = 0. `andamio` es un edificio en obra que al terminar se cambia por la máquina. Restos: una lista común `P.restos = [{ tipo, x, z, vence, usado }]` que llena `cayo`, y va a la huella. `hace.maza` `{ids,blanco}`, `hace.arma` `{ids,k,x,z}`, `hace.rearma` `{ids,n}`.

**La computadora.** *Para jugarla:* arma cuadrillas de 5 a 9 contra la máquina que tenga menos gente armada a 25 m; a gente sola le manda Exploradores y Artillería, nunca martillos en minoría. **Nunca más del 40 % de los obreros arriba de máquinas, y ningún tanque con menos de 12 cosechando.** Ganado el lugar (nadie a 60 m), rearma primero lo más caro. *Contra ella:* `congente` (ningún vehículo sin 4 a pie a 20 m), después de romper una máquina **le tira a los que saltan**, pasa por encima de los restos, y `pesa` de cada obrero 25.

**Pantalla.** Arriba de la máquina trepada, cuántos hay y cuántos hacen falta (`2 de 3`). Arriba de la propia, cuántos van adentro. Antes de armar, el costo entero: «450, y 3 dejan de cosechar». Cada resto, un aro con cuenta regresiva que ven los dos. El cursor sobre hierro ajeno es un martillo y dice en cuánto lo rompen esos obreros. Avisos: «Dos adentro y falta uno», «Saltaron los tres».

**Dibujo.** Gente con delantal de cuero, tweed y martillo; máquinas remachadas a mano, hechas con la chapa de lo que rompieron: el rearmado **conserva el color y una pieza ajena** (una hélice, una puerta), de trofeo. Una cabeza que asoma por la escotilla. Máquina a medio armar con el corte que ya usan las obras. Es Manchester en el 2100: **nada de vapor, galeras ni engranajes de adorno**, que son la otra Albión. Tapar los círculos blancos y rojos de la lámina.

**Está bien cuando**
- 4 obreros paran y rompen un tanque solo en 20 a 25 s; 9 obreros (450) le ganan a dos barcazas (600).
- 12 obreros (600) pierden con 10 fusileros (600). Contra robots a pie, 12 empatan con 12.
- Contra Roma y Comuna usa el martillo antes de los 5:00.
- A los 10:00 tiene arriba de máquinas entre el 20 y el 40 % de su gente.
- A los que saltan los barren más o menos la mitad de las veces. En papel, un tanque de Albión solo le gana a otro tanque gracias a los que saltan, pierde si el otro trae un fusilero, y contra 5 Antitanques gana una de cada cuatro.
- Rearma como mucho el 40 % de lo que se rompe en toda la partida.
- El primer Explorador no la deja más atrás que a la común el suyo: cuesta 40 y dos obreros, que son los mismos 140.

**Tornillo:** a cuánto sale rearmar, 40 % (de 30 a 60).

**Qué objetaron y cómo quedó**
- *¿Los que odian las máquinas arman tanques?* (nota de lore) → no las odian: odian que tengan otro dueño. Y ninguna anda sola: adentro van los que la armaron. Se fueron la comida en el precio de las máquinas, la chatarra de naves, barcos, Agentes y bestias, y la mitad de la tabla del martillo.
- *Se trepaban solos a una máquina que pasaba y la seguían hasta la base ajena, dejando la cosecha* → solos, sólo si está quieta o la tienen encima. Correrla es una orden.
- *El ejército es la economía* → ahora se ve: cada tanque son tres que no cosechan. Es su gracia y su límite; los Depósitos que sacan obreros le aflojan la caída.
- *Si el otro no saca máquinas, no hay facción* → el martillo sirve también contra Nidos, Cañones, cubas y Datacenters, contra robots a pie (uno lo para) y contra el escudo.
- *Explorador antes de los 2:00* → 150 s de trabajo y tregua.
- *Los restos eran una bola de nieve* → 40 %, una sola vez, sólo lo que sabe armar, y con gente propia adentro.
- *Que el martillo le pegue 35 % a la gente* → a igual gasto casi empataba con los fusileros, y el obrero además junta. Queda en 30.
- *Llamar a los obreros con la campana ya existe en otros juegos y pisa a la Comuna* → se trepan solos.
- *La computadora no cuenta obreros y se rinde* → `pesa` 25.

**Qué queda abierto**
- **Decidido: sin gente con fusil.** El mod se los da entero —Fusiles sin Circuitos: «Nada que interferir, nada que hackear, nada que se rompa con la lluvia»— y es de lo que más los define, junto con el martillo. Acá se los saco para que pelear sea martillar. Si los quiere: Fusileros del Depósito, desde Villa, al doble de tiempo.
- **Decidido: la bestia se llama Percherón**, como uno de sus tanques pesados; el mod no le define una.
- Decide la prueba: **los que arman se suben y dejan de cosechar**. Si pesa, la persona va dibujada pero no cuenta, las máquinas vuelven a costar comida (50, 140 y 60) y ocupar lugar, y nadie salta cuando se rompen.

**Lore.** *Del mod:* la Noche de los Servidores Rotos, Manchester, 2086; «Traigan martillos. No traigan fuego: los edificios son nuestros», y por eso los paran más de lo que los rompen; las Brigadas del Martillo; «Ninguna máquina decide por una persona»; la Comuna del otro lado del agua, que «todavía maneja medio continente con robots», y los obreros del Ruhr «que nunca pidieron que los reemplacen»: por eso ése es su cruce; Ashworth: «Rompimos las máquinas porque eran del dueño y el dueño vivía en Zúrich». *Del shooter:* «La que no sirve al obrero, se rompe», «Remachado y listo», «Con vos, compañera», dura contra autómatas. *Nuestro:* armar en el campo, los restos, que salten con el martillo y que no use litio. Que sus tanques lleven gente adentro se deduce de la regla del mod y así lo pide la nota; textual no está.

---

## NAS · Reino Celeste — juntar luz y apuntarla

> «Sus templos guardan luz y la apuntan con espejos, todos a un mismo lugar.»

**Qué se toca.** W y un punto: ahí apuntan todos los espejos. **Prendido gasta; apagado junta.** La W ya deja apuntando: no hay que soltarla. Otro clic ahí mismo, ya encima del enemigo, lo encandila. J, o el botón «Apagar», lo apaga.

**Reglas**
1. **Luz (Inti-Soma)**: cada **Templo** guarda **20**. El Centro es el primero, y hasta cuatro más: 100. Con el rayo apagado se llena entera en **40 s**, tenga los que tenga; prendido no junta. Arranca con 20. Si le rompen un Templo baja el techo y se pierde la misma parte de lo guardado: con tres, un tercio.
2. **Un solo rayo**: 10 m de radio, corre a 20 m/s y lo ven los dos. Llega hasta **130 m** de un Templo, del Centro o de un pueblo propio, y a **210** desde un Templo puesto en una de las **dos lomas de su lado**: (±104, −166) y (±98, 178), con el signo de su base. Un segundo Centro y los pueblos dan alcance, pero no guardan luz.
3. **Alumbrar, 1 de luz por segundo.** Sobre un **campo propio**, uno solo por vez, se junta **×1,6** (el obrero trae también más en cada viaje) y el campo no se gasta. Su **tropa** se cura ahí 3 % por segundo tras 7 s de calma, y en ningún otro lado. Un **pueblo vacío** es suyo tras 20 s quieto encima, si no llega nadie armado del otro lado a menos de 24 m: **pide dos templos llenos**. Su tropa no los toma, pero, como la de cualquiera, al lado de uno vacío no deja que lo tome el otro. Se apaga solo al llegar a 10; si estaba sobre un campo, se vuelve a prender solo cuando se llena.
4. **Cegar, 10 de luz por segundo.** Es un segundo toque sobre el enemigo, con 30 de luz como mínimo. El que está adentro del redondel no tira, sea tropa o defensa, hasta que salga, el rayo se mueva o se corte. **Encandila, y empieza a gastar así, cuando llega**: si al llegar ya no queda nadie, sigue alumbrando. **Se corta solo al llegar a 10**, como alumbrar. El Centro, la aldea y el pueblo no se encandilan. No funciona antes de 2:30. Pasear el rayo por encima del enemigo sin cegar no hace nada.
5. **El Sol Hambriento**: para gastar también el fondo hay que **mantener apretado** la W o el botón «Luz» un segundo, mientras ciega. Es un segundo más de ceguera, y si la luz llega a **cero** quedan **20 s sin rayo, sin cura y sin juntar**, con aviso a los dos. Es una decisión: sin mantener apretado nunca se llega, y mientras quede luz se puede cortar.
6. **Templo**: 90 h, 20 s, 700 de vida. Va donde se construye siempre y en las lomas aunque estén lejos.
7. **No tiene Herramientas.** Las Naves le llegan en Villa; el Tanque, recién en Ciudad.
8. Arranca con 5 obreros y los 660 de siempre.

| Templos | Luz | En el campo: prende | y junta | Cegando de punta a punta (con el fondo, 1 s más) |
|---|---|---|---|---|
| 1 (el Centro) | 20 | 10 s | 20 s | no llega al mínimo |
| 2 | 40 | 30 s | 30 s | 3 s |
| 3 | 60 | 50 s | 33 s | 5 s |
| 4 | 80 | 70 s | 35 s | 7 s |
| 5 | 100 | 90 s | 36 s | 9 s |

**Núcleo.** `P.propio[b] = { luz, x, z, dx, dz, modo, campo, hasta }`: `modo` es 0 apagado, 1 alumbra, 2 ciega; `campo` = cuál vuelve a prender; `hasta` = fin del Sol Hambriento. `rinde` ×1,6, `gasta` 0, `pisa` = `mudo` al ajeno de adentro, `cura`, `toma`, `etapa` cambiada, `tiene` sin Herramientas, `donde` acepta lomas; el techo cuenta los `templo` sin `parado`. Hay que sacar las lomas del relieve (`mapa.js:75`) a `P.mapa.lomas` y comprobar que ahí entra un Templo y que un obrero llega. `hace.luz` `{x,z,modo}`; `modo` 3 es gastar el fondo.

**La computadora.** *Para jugarla:* deja marcado el campo con más obreros; construye el segundo Templo apenas puede, en casa, y otro a los 1:35 en la loma del pueblo del costado; pasada la tregua no gasta en el campo más de dos quintos de lo que entra, así la pelea la encuentra con luz; si ve tropa ajena cerca de la suya, apunta ahí antes de que empiecen; al que se queda parado cerca sin tirar lo espera 10 s, y después sigue en lo suyo sin bajar de la reserva; ciega cuando **ya se están tirando** y adentro hay más de 300; sólo gasta el fondo si con ese segundo la gana. Alumbra el pueblo vacío sin nadie. *Contra ella:* marcha `abierto`; si le cae encima, los de adentro salen de costado y los demás siguen; **`flanco` = Templos (150; 250 el de la loma)**; con el disco abajo de 30, y en el Sol Hambriento, entra.

**Pantalla.** El contador, con una tira que se llena, una marca en 30, y al lado para qué alcanza, una cosa sola: «ciega 5 s», o «campo 15 s» si no llega a 30; mientras ciega, lo que le queda, con un decimal. Lo ven los dos. Al apuntar se ve hasta dónde llega. **De cada Templo sale un hilo de luz hacia el redondel**: se ve cuáles están apuntando y cuál falta. En el botón, la cuenta del Sol Hambriento. El redondel va en el radar de los dos. Al poner uno en una loma: «Templo en la altura: llega más lejos». Al cegar, el número de atrapados.

**Dibujo.** Un redondel pintado en el suelo con un poco de brillo arriba, no una luz de verdad: así no cuesta. Templo: muros de piedra en escalera, un disco de espejos que gira y baterías adentro; el que está en la loma se ve de lejos. En el Sol Hambriento, los espejos bajan y el campo se opaca. Gente que junta luz con ingeniería, sin máscaras, sin plumas y sin la bandera de cuadros.

*Cómo quedó.* El Templo: tres terrazas de piedra con las esquinas en escalera, andén verde en la primera, escalinata con un canal de luz, cuatro baterías de vidrio en las puntas y el disco arriba, en su horquilla. El disco se mueve de verdad por lo que pasa: juntando mira al sol y da vueltas; apuntando se pone a mitad de camino entre el sol y el redondel; en el Sol Hambriento cae boca abajo, con el dorso oscuro. Las baterías y el canal suben y bajan con la luz guardada. El disco del Trono del Sol hace lo mismo, que es el primero que guarda. El redondel lleva los gajos del disco: **dorado y quieto si alumbra, blanco y revuelto si ciega**, con un destello sobre cada encandilado y cuántos son; el aro dice de quién es, y el fino de afuera, cuánta luz queda. Hay un hilo por cada espejo que apunta; el que no llega no tiene, y su disco sigue con el sol. En el Sol Hambriento, donde estaba queda un manchón oscuro y a todo el campo se le va la mitad del sol, para los dos. Se oye en los dos lados: se prende, encandila, se corta, caen los espejos. Cada Templo dice su nombre al elegirlo.

**Está bien cuando**
- Nunca pasan más de 2 minutos sin que la persona toque la luz, y la usa en dos de cada tres peleas.
- Con el rayo clavado en un campo y sin cegar nunca, gana menos del 40 %.
- 15 contra 15 con 40 de luz o más gana (papel, gastando el fondo: siempre; por eso se mira primero); contra 17 necesita 60; contra 20, los 100, y si el otro sale del redondel, pierde.
- **Se nota perder dos Templos**: de 100 a 60 de luz, la ceguera baja de 9 a 5 segundos.
- A los 5:00 y a los 10:00, creciendo sin pelear, tiene como mucho 12 % más que la común; a los 20:00, más o menos lo mismo que la común con Herramientas (papel).

**Tornillo:** lo que gasta cegar, 10 por segundo (de 8 a 14). Si 15 contra 15 se gana siempre también en el juego, a 12. Si lo que sobra es el campo, el ×1,6 (de 1,5 a 1,8).

**Medido**, computadora contra computadora: contra la común gana 47 % de 80; contra el Shogunato, 64 % de 160 (entra por un punto); con el gesto quieto, 0 de 40: sin la luz no toma pueblos y pierde por los cinco. Prende la primera vez en el primer segundo, unas 9 órdenes por minuto, y no la deja más de un minuto (mediana). **Quince contra quince se gana siempre con 40 o más, y a 12 por segundo también**: lo que se pierde a 12 es el quince contra diecisiete (con 60 de luz baja de 12 a 6 de 12) y la partida entera (35 % de 40). Queda en **10**. Cada pasada, en `EQUILIBRIO.md`.

**Qué objetaron y cómo quedó**
- *El Inti-Soma está completo: es luz guardada en templos, que se junta y se gasta* (nota de lore) → una sola cuenta de luz. Se fueron el minuto por campo con su descanso, el ×1,4 a ×1,7 por etapa, los 8 s fijos y el nublado: cuatro relojes, por un disco.
- *Un clic de más y quedaba a oscuras 20 s sin querer* → cegar se corta solo en 10; llegar a cero es mantener apretado.
- *Con las cuatro lomas llegaba a la casa del otro* → sólo las dos de su lado.
- *Un Sol que se mueve con el dedo no es del mundo* → se mueven los espejos; los hilos muestran quién apunta.
- *Dejarlo clavado en el trigal era lo mejor* → se gasta, se apaga y se llena; y la luz que va al campo no está para la pelea.
- *No tenía punto débil hasta que apuntaba* → los Templos: 700 de vida, a la vista, y el mejor está solo en una loma.
- *Los cuatro Nidos de una base, mudos* → se queda: cuesta toda la luz, después vienen 20 s de revancha y el Centro no se encandila.
- *Pueblos sin mandar a nadie* → recién desde 2:30, con dos templos llenos, con 40 % de vida, y un soldado parado lo apaga.
- *Agarrar el redondel con el mouse* (jugándola) → no: arrastrar en el campo es elegir tropa, y el redondel casi siempre está encima de la propia. W y clic hacen lo mismo.
- *Mantener apretado el disco* (jugándola) → el disco está arriba, lejos de la pelea: se mantiene la W, que es donde ya está el dedo.
- *El ×1,6 era un ×1,3* (medido) → la caminata se comía la mitad; ahora crece también lo que trae el obrero en cada viaje. Creciendo sola queda en −12 % a los 3:00, −7 % a los 5:00, +12 % a los 10:00 y a los 15:00, y +10 % a los 20:00; de eso, casi todo son los cuatro pueblos que la luz se queda si nadie los pelea.
- *En la punta de una loma no entraba el Templo en todos los mapas* → el círculo de cada loma, de 10 a 13 m.
- *El segundo Templo, desde Villa* (medido) → la computadora perdía los pueblos del costado; con él en la loma a los 1:35 pasó de ganar 1 de 12 a 4 de 12.
- *Que el rival deje un soldado en el pueblo que quiere cuidar* → no hace falta: la luz sólo se queda con los vacíos, y el que va a tomarlo a pie ya la corta.
- *Encandila a toda la Roma junta* → es un cruce a mirar, no a tocar: separadas las agarra de a una.
- *La tira del contador era una barra más arriba, al lado de otras* (mirándola) → es un disco que se prende dando la vuelta, con la marca de 30 en el borde; pasada la marca arde más claro. Los números y para qué alcanza siguen al lado.
- *Cada mudo con su aro gris, adentro del redondel blanco, ensuciaba* (mirándola) → los encandilados llevan el destello en lugar del aro.
- *«El Sol no cede nada.», «Mi padre contaba papas.» y el cóndor de las Naves cambiaban el juego de siempre* → se dicen sólo con sus reglas.
- *El Depósito decía que hace las Herramientas, y la ficha de Villa anunciaba el Tanque* (leyendo todos los carteles) → el Depósito no las nombra, y cada etapa anuncia lo que abre para el Reino: las Naves en Villa, el Tanque en Ciudad.
- *Con la W y un clic rápido no salía nada, y se perdía lo elegido* (la mirada de la Vuelta 1) → decía que el botón esperaba a que lo soltaran, por si era el de mantener apretado. Ahora la W deja apuntando apenas se aprieta, y el fondo sale igual al llenarse el anillo.
- *Dos clics seguidos avisaban «Encandilaste a 9» con la luz todavía en camino, y si se corrían quemaba la carga en el pasto* (la mirada) → el aviso, la cuenta y el gasto de cegar empiezan al llegar.
- *Con una guardia propia al lado de un pueblo vacío, el otro lo tomaba igual* (la mirada) → la regla decía sólo que su tropa no los toma, y de paso había dejado de estorbar. Estorba, como la de todas.
- *El cartel prometía un pueblo que no iba a salir* (la mirada) → dice que se abren a las 2:30, que hay uno de ellos cerca, o que a ese campo le falta un Depósito.
- *Un solo soldado parado a 60 metros le tenía la luz guardada para siempre a la computadora* (la mirada) → lo espera 10 s.
- *La computadora de enfrente no aprovecha el Sol Hambriento* (la mirada) → es cierto: no salió a atacar ninguna vez en 19. Se probó que se arriesgue más y no le rinde: en 20 s el que está lejos no llega. Queda para el que ya está encima, que es lo que hace una persona. Las cuentas, en `EQUILIBRIO.md`.
- *Con menos de 30 de luz y uno de ellos adentro no se la podía correr para curar* (la mirada) → si no alcanza para cegar, otro clic la corre.
- *La ficha del pueblo decía 18 por minuto y que ahí la tropa se cura* (la mirada) → 30, y que desde ahí llegan los espejos.
- *La compuerta del Directorio era el mismo botón* → la compuerta cambia el terreno y le cuesta la red; la luz es un momento, sale de una cuenta y no deja nada en el suelo.

**Qué queda abierto**
- **Va: mueve espejos, no el Sol.** Si un día se saca: es un Sol que se pasea, sin hilos y con el Templo llamado Espejo; las reglas y los números quedan iguales.
- Gastar el fondo: la computadora lo usa una vez por partida. Falta ver si lo usa la gente; si no, el rayo se corta en 10 y salen el botón apretado y el Sol Hambriento.

**Lore.** *Del mod:* el Inti-Soma, luz guardada en templos, de 0 a 100, que se junta y se gasta en ceremonias; los templos son plantas solares con baterías y los sacerdotes, sus ingenieros; **el Sol Hambriento** cuando se vacía y la Noche del Sol cuando se sobrecarga; los cinco templos con nombre; «La luz se puede guardar»; «Los templos les prestan su luz a las fábricas», que es de donde sale que el campo rinda más; la altura («El que sube a buscarnos primero pelea contra la altura»); las sectas que rompen espejos de noche. *Del shooter:* «El Sol no pide permiso», «Ese no llega al mediodía», «Se le apagó el día». *Nuestro:* apuntarla a un lugar y que ciegue.

---

## SHD · Directorio — repartir el agua

> «Dibuja canales y todo viaja por el agua.»

**Qué se toca.** W y arrastrar desde el Centro o desde un canal: los obreros y sus excavadoras lo cavan. Tocar un tramo: Abrir la compuerta. **El agua tiene que llegar a tres lados: al metal, a un cuartel y a un pueblo.** Al trigo también, para juntarlo, pero ése lo tiene al lado.

**Reglas**
1. **Tramo**: 12 m de largo, 3 de ancho, **20 h y 6 s** de obrero. Sale del borde del Centro o de otro tramo con agua. En línea recta, hasta 12 tramos por orden; para doblar, se arrastra otra vez. Se pisa. No pasa por edificios, campos, agua ni cerros, ni adentro del círculo de casa ajeno.
2. **Donde no llega el agua no se trabaja**: los campos, las Huertas, el Cuartel, la Fábrica y la Pista necesitan un tramo a menos de 3 m del borde. En el campo con agua no camina nadie: lo juntado viaja solo, unos **27 por minuto y por obrero**. El cuartel seco no pierde lo encargado: espera. **Al ubicar un edificio, el fantasma se pega al canal**; si queda lejos, los tramos que faltan se suman al precio y los cava el mismo obrero. El Centro, los muros y las defensas no piden agua. Los primeros cuatro tramos (dos al trigal, dos a los fierros) salen 80 h.
3. **Armonía**: con el agua llegando a la vez a un campo de **metal**, a un **edificio de tropa** y a un **pueblo suyo**, se junta **33 por minuto** y no 27, y su tropa anda **al doble por el canal**, sólo a menos de 150 m del arranque propio. Si uno de los tres se seca, hay **Desborde**: vuelve a lo común hasta que se arregle. Un pueblo con la válvula cerrada cuenta como seco.
4. **Se corta con gente a pie** (o un barco anclado) quieta encima: 6 s uno, 3 s dos o más. Los vehículos no pueden. El tramo queda tapado y todo lo que sigue se seca. **Se destapa solo**: apenas no hay enemigos a 30 m va el obrero más cercano, 6 s, gratis.
5. **Pueblo**: suyo con el agua tocándolo 15 s, y mientras le llegue. Aguanta **75 s** seco, con aviso; después queda vacío.
6. **Compuerta**, desde 2:30: se rompen los 3 tramos más cercanos al toque (36 m) y queda **barro 45 s**, 12 m para cada lado. El ajeno anda ahí al 40 %; el propio, normal. Todo lo de aguas abajo se seca. **Y el arroz también se ahoga**: el campo propio que quede en el barro no se trabaja esos 45 s, la Huerta pierde la siembra y el trigal, 150. Cuando el barro se seca, los obreros vuelven a cavar solos si hay 60 h.
7. **No tiene Depósito ni Explorador.** Las Herramientas se hacen en el Centro.
8. Arranca con 6 obreros y los 660 de siempre.

**Núcleo.** `P.propio[b] = { red:Uint8Array de la grilla, tramos:[{x,z,x2,z2,padre,estado,hasta}], barro:[{…,hasta}], corre:[h,t,p] }`; `corre` son los tres caudales (metal, cuartel, pueblo): cuántos de cada clase tienen agua. Los tramos **no son unidades** (serían cientos de números y hay 1.024). Cuando algo cambia, y sólo entonces, se recorre la red desde el Centro y se rehace `corre`. `faena` = cavar y destapar; `baja` = «por agua»; `rinde` .78, y .95 con Armonía; `mudo` al cuartel seco; `pisa` = `freno` 2 propio en el canal con Armonía y .4 ajeno en el barro; `segundo` mira quién está parado en qué tramo; `toma`. `hace.cava` `{x,z,x2,z2,ids}`, `hace.abre` `{x,z}`.

**La computadora.** *Para jugarla:* a 0:00 cava al trigal y a los fierros, y pone el Cuartel **pegado a un tramo que ya está**; desde los 2:30, al pueblo de al lado (149 m, 12 tramos, 240 h), que le da la Armonía a eso de los 4:15; después, al campo o pueblo que más paga por tramo, siguiendo el camino que ya da `nav.pide`, partido en rectas; a los 6:00, un segundo ramal al pueblo del que cuelga la Armonía; un obrero cada cuatro tramos. Abre si en la franja hay más de 300 de enemigo y tropa propia a tiro, y **si eso vale más que lo que se seca y se ahoga**. *Contra ella:* `flanco` = el tramo del que cuelga un caudal con un solo ramal, casi siempre el del pueblo: ahí van **dos a pie**; no pelea a menos de 12 m del canal si hay otra entrada.

**Pantalla.** Tres dibujitos fijos: **metal, cuartel, pueblo**, con agua o secos; con los tres, una sola palabra, «Armonía», y **se oye un zumbido parejo** que se corta con el Desborde. Al arrastrar, precio y segundos al lado del mouse, en rojo donde no se puede. Al tocar un tramo se pinta la franja de barro y dice qué se pierde: «Se queda sin agua: trigal, un pueblo. Se ahoga una Huerta. Se corta la Armonía». Tramo seco en otro color, aviso «Te taparon el canal» con salto. La red va en el radar. **En el celular** arrastrar mueve la cámara: el botón W cambia de modo y queda prendido hasta soltarlo.

**Dibujo.** Una cinta de agua pegada al relieve, toda la red en una sola malla que se rehace al cambiar; seca, zanja; desborde y barro. Cuadrillas con excavadoras, sensores con una lucecita en cada cruce, y en la compuerta un sello de bronce numerado con un pez que nada a contracorriente. Es de lo más caro, junto con el monte. Su tropa es gente. Sin pagodas, faroles ni letras.

**Está bien cuando**
- Junta desde los 0:20; el primer pueblo cae entre 2:45 y 3:45.
- Tiene **Armonía entre el 65 y el 85 %** del tiempo de 4:15 a 20:00. Si nunca se le corta, el rival no tiene qué romper; si vive cortada, es la más floja de las diez (papel: sin Armonía nunca, 18 % menos que la común a los 10:00).
- A los 3:00 tiene juntado como mucho un cuarto más que la común.
- Un soldado que se le mete le cuesta menos de 10 % de lo que entra en ese minuto; dos en la raíz, sin que nadie vaya, un pueblo. Secarle el cuartel no la deja sin sacar tropa más de 20 s si va alguien.
- Abre la compuerta de 2 a 6 veces por partida.

**Tornillo:** el precio del tramo, 20 h (de 14 a 28). Si lo que falla es la Armonía, los 33 por minuto (de 31 a 35).

**Qué objetaron y cómo quedó**
- *La Armonía sí está definida: tres caudales parejos* (nota de lore) → metal, cuartel y pueblo, que son la Producción, el Orden y el Pueblo del mod, sin número ni barra: tres dibujitos. Entró en lugar de otras cosas: se fueron la tropa al doble gratis, curarse al lado del agua, los soldados autómatas y no poder abrir dos veces en el mismo lugar.
- *Con trigo, metal y cuartel los tres estaban en casa: se prendía al minuto y nadie la podía cortar* → el tercero es un **pueblo**, que está afuera, colgado de doce tramos: la Armonía es algo que se sale a buscar y se cuida, y el rival sabe adónde ir.
- *Un cuartel levantado a dos metros del agua quedaba seco sin que se entendiera por qué* → el fantasma se pega al canal, y si no llega, el precio ya trae los tramos.
- *El arroz también se ahoga* (nota) → lo propio que queda en el barro se pierde.
- *Es un Depósito con otro dibujo* → sin agua no junta nada, y los tramos pesan: el arranque pasó de 48 a 80 h.
- *Arrancaba 44 % arriba* → 27 por minuto, 33 con Armonía: en papel, 8 % arriba a los 3:00, 9 % abajo a los 5:00 mientras paga el canal al pueblo, y 7 % abajo a los 10:00, con sus soldados que llegan antes.
- *Un explorador le secaba los campos* → los vehículos no cortan, y uno solo tarda 6 s.
- *Destapar era el juego del topo* → solo.
- *Los pueblos colgaban de un hilo: 24 s* → 75 s y aviso.
- *El canal como autopista hasta tu puerta* → el doble, sólo cerca de casa y con Armonía; y no entra al círculo.
- *La compuerta era el Sol* → deja barro y se lleva los tramos: cambia el lugar, no el momento.
- *Tramos de 6 m, más de cien* → de 12.
- *Se parece a Alta Mar: una línea que se corta* → acá cada metro **cuesta** y se quiere corto; allá cada metro **paga** y se quiere largo.

**Qué queda abierto**
- Decide la prueba: **la Armonía**. Si sobra: 31 por minuto parejo, tropa al doble por el canal sin condición, y el Cuartel no pide agua.
- *Detalle:* el campo que se ahoga. Si nadie abre la compuerta por eso, que cueste sólo los tramos.
- Contestado por el mod, no se pregunta: **sus soldados son gente**. Los «autómatas de jade» eran del shooter.

**Lore.** *Del mod:* la Armonía es «Producción, Orden y Pueblo los tres estables (50 o más). El sistema zumba»; Desborde es cuando uno se seca; la compuerta tiene un precio: «el arroz también se ahoga»; la mariscala Lu Wenjing, La Compuerta, que ahogó a un ejército «y lo había calculado un año antes», y la generala Qiu Yanmei, la Muralla de Agua, que fue inundando cada valle «en el orden exacto que había escrito en una sola hoja»; sus soldados, «divisiones de infantería muy numerosas»; las Brigadas del Río; cada decisión con cuarenta sellos; el corte de agua «por mantenimiento» a los distritos que votaron en contra del plan: es lo que siente el pueblo que se seca. *Del shooter:* «Cada cosa en su cauce», «Tres caudales, un canal», «Se secó {x}», «Voy a sellar la fuga». *Nuestro:* cavar a mano, el barro y el pueblo por agua. **La pantalla dice metal, cuartel y pueblo**, no Producción y Orden: se tocan, no se estudian. Y la Armonía no se llama Mandato del Cielo, que es otro recurso.

---

## APF · Federación — fundar, votar y llegar juntos

> «No tiene base: tiene un montón de aldeas.»

**Qué se toca.** Fundar: un obrero, un lugar y qué sabe hacer esa aldea. Llamar por **Radio**: W y un punto; las aldeas votan y las que dicen que sí mandan a su gente para llegar todas juntas.

**Reglas**
1. **Arranca con tres aldeas**: una en el arranque (±240, 0), otra en (±179, 77), hacia su pueblo, y otra en (±190, −75). Dos de Granero y una de Milicia. Seis obreros, 250 c y 250 h.
2. **Aldea**: 60 c y 150 h, **70 h más por cada una en pie de más de tres**; 35 s de obrero. Vida **2.000**. Tira como un Depósito, ahí se descarga, da 6 lugares y deja construir Huertas, Nido y Cañón al lado. A más de **80 m** de otra propia y afuera del círculo de casa ajeno.
3. **Oficio**, se elige al fundar y no cambia: **Granero** (obreros y Herramientas), **Milicia** (Fusilero, Antitanque, Explorador), **Acería** (Tanque, Artillería, bestia y Armamento) y **Aeródromo** (Nave).
4. **Las etapas no se pagan**: 6, 9 y 12 **aldeas** en pie a la vez. Los pueblos no cuentan. Lo alcanzado no se pierde.
5. **Hablar** con un pueblo: ver la tabla. De a **uno por vez**. El que habla no tira ni junta.
6. **Radio** (W): se llama a todos los que llevan arma, o a los elegidos, y **cada aldea vota por los suyos** (los que salieron de ella). Dice que sí, **salvo que esté bajo fuego** (le pegaron a la aldea en los últimos 7 s): ésa los deja en casa, a menos que la llamada sea para defenderla (el punto a menos de 60 m). Cada uno sale a su hora para **llegar juntos**, con tope de 60 s de espera, y **corre 30 % más hasta el primer tiro**, suyo o ajeno. Se puede volver a llamar a los **45 s**. **Ubuntu** es el número que va arriba de la llegada: cuántas aldeas vienen.
7. **Pierde** cuando no le queda ninguna aldea; desde los 10:00, también si le quedan menos de 3 entre aldeas y pueblos.
8. No tiene Centro, Cuartel, Fábrica, Pista, Arsenal, Vivienda ni Depósito.

**Núcleo.** `aldea` con `casa` y `baja`: con eso perder, descargar, sacar obreros y construir al lado ya andan. `marca` = oficio en la aldea; `lazo` = aldea natal en la gente (si cae, pasan a la más cercana); `sale(P,e,k)` mira el oficio. `cuesta` sube con las que hay; `segundo` da la etapa. El voto sale de la hora del último golpe a la aldea, que el combate ya guarda. `freno` 1,3 a los llamados hasta el primer tiro. `hace.funda` `{ids,k,x,z}`, `hace.habla` `{ids,blanco}`, `hace.radio` `{ids,x,z}`. `P.propio[b] = { radio:{ hora, hasta, x, z, aldeas:[id], ids:[] }, dio:[pueblos que ya dieron gente] }`. `arranca()` tiene que poder fundar tres casas.

**La computadora.** Es lo caro: `estratega.js` supone una sola base (`B`, `plaza`, `enCasa`, `suCentro`, la alarma) y hay que pasarlo a «la casa propia más cercana». *Para jugarla:* funda donde haya campo sin usar; reparto 5 Graneros, 4 Milicias, 2 Acerías y 1 Aeródromo cada doce; **reparte los encargos entre todas las Milicias**, no en la más cercana, así votan más; llama si lo que llega junto le gana por 1,2 a lo que hay. *Contra ella:* `flanco` = la aldea más floja entre las que más duelen (Acería 400, Granero 250); pega en la aldea que más gente tiene, o en dos a la vez, **antes** de la llegada; un soldado en cada pueblo propio; si suena la Radio y la llegada le gana, `noEntrar` donde llegan, y va a la aldea de la que salieron más.

**Pantalla.** Fundar: fantasma con el círculo de 80 m y cuatro botones de oficio. Abajo, una tira con las aldeas: oficio, qué hace, si la atacan; tocar la elige, dos toques van. Lo que se encarga por tipo cae en la aldea que sabe y está más libre. En la W, antes de soltar, el voto ya contado: **«5 aldeas dicen que sí · 18 soldados · llegan en 0:24»**. Sobre cada aldea, una mano o un tachado. Al rival se le avisa que sonó la Radio, dónde y en cuánto llegan. Contador «7 de 9 para Ciudad».

**Dibujo.** Una aldea con cuatro vestidos, hechos con piezas de Cuartel, Fábrica y Pista que ya están dibujados: un árbol grande con una ronda de bancos, antena, tanque de agua, paneles, y contra la pared una chapa con los turnos escritos en tiza. **Cada aldea pinta lo suyo**: el que mira ve llegar cinco pinturas distintas al mismo tiempo. Nada de chozas pobres, lanzas, huesos ni estampados; el rojo, amarillo y verde de la lámina se tapan.

**Está bien cuando**
- Llega a 6 aldeas entre 4:30 y 6:00, a 9 entre 8:00 y 10:30 y a 12 no antes de 12:00.
- A los 5:00 tiene como mucho dos pueblos, y en una llamada típica vienen dos o tres aldeas; a los 15:00, cinco o más.
- En una de cada cinco llamadas (a ojo) hay por lo menos una aldea que dice que no. Si nunca pasa, el voto es adorno.
- Las partidas duran menos de 38 minutos de mediana contra cualquiera.
- A los 10:00 hay alguna aldea a más de 150 m del arranque.

**Tornillo:** cuánto sube cada aldea, 70 h (de 50 a 90). Si lo que sobra es la llegada, el 30 % de correr baja a 15.

**Qué objetaron y cómo quedó**
- *El tambor es un lugar común sobre África, y lo que une a los consejos es la radio* (nota de lore) → la Radio. En el mod el tambor aparece dos veces —uno que devuelve un museo y los que le contestan a la mariscala Dube—, nunca para llamar a los consejos.
- *Los consejos votan* (nota) → el voto se ve en el campo: la aldea que está bajo fuego no manda a nadie. Es también la manera de frenarla.
- *Pegar 5 % más por aldea era un premio que nadie veía, y la hacía igual a la Comuna* → salió. Vuelve lo que se ve: corren hasta el primer tiro, y se puede volver a llamar a los 45 s.
- *Un solo tiro a un soldado perdido y su aldea votaba que no* → el no es sólo de la aldea que tiene el fuego encima.
- *Llegar juntos era «mandar a todos»* → la distancia obliga a salir de lados distintos y a su hora: aparecen todos en el mismo momento, corriendo, de cinco lados.
- *Los cinco pueblos a la 1:50 y Meganación antes de los 4:00: lo más roto de las diez* → los pueblos no cuentan para la etapa, se habla desde 2:30 y de a uno. Con la mitad de la plata en tropa, el papel da 5:07, 8:19 y 12:18; la común, 4:50, 9:10 y 14:16.
- *Aldea = Centro + Cuartel + Depósito + Vivienda por 180* → de 180 a 210, sube 70 y no 50, y de 3.000 a 2.000 de vida.
- *Con 40 m se arma una base común* → 80 m: cerca de casa entran 7.
- *Terminarla era eterno* → menos vida y la regla de las 3 desde los 10:00. No antes: con tres aldeas al arrancar, perder una a los 4:00 sería perder la partida.
- *Cinco oficios* → cuatro. *Nombres de pueblos reales para los oficios* → se llaman por lo que hacen, no por un pueblo ni una etnia.

**Qué queda abierto**
- **Va: la radio en lugar de los tambores.** Si un día se saca: la misma regla con golpe de tambor.
- Decide la prueba: **el voto**. Si nunca pasa que una diga que no, van todas siempre y queda igual todo lo demás.
- *Detalle:* los nombres de los oficios y de las etapas (parte 10).

**Lore.** *Del mod:* «Radios Comunitarias: cada consejo tiene un micrófono»; los 1.200 consejos y el turno de agua que votó Tillabéri con tiza en una pared; «cada aldea se alimenta y se defiende sola»; el Ubuntu, «soy porque somos»; los Bancos de Granos, las Milicias de Aldea, las Acerías de Katanga y la Red de Aeródromos, que son los cuatro oficios; «Mil consejos no se asignan»; los «consejos que contestan la radio pero no las órdenes», y la Portavoz con novecientos ochenta y uno a favor: «Los otros doscientos diecinueve también son la Federación». De ahí sale que una aldea pueda decir que no y siga siendo de las tuyas. *Del shooter:* «A cada pueblo, su tierra», «El que va solo llega primero; juntos, llegamos», cada máquina pintada por su aldea, sumar a un vecino sin pelear. *Nuestro:* fundar en el campo, los números de etapa y la llegada junta. Los oficios no llevan nombre de pueblos reales.

---

## HSN · Alta Mar — llevar carga y cobrar el paso

> «Vive de llevar carga y de cobrarte el paso.»

**Qué se toca.** Cargueros elegidos y W (o clic derecho) en un pueblo: van y vienen solos. Una barcaza y clic en un **paso**: va, ancla y desde ahí cobra. No hay tecla para el ancla: ancla sola al frenar, y **el punto de reunión del Astillero puede ser un paso**: la que sale va y se planta.

**Reglas**
1. **Arranca** con 4 obreros, 2 cargueros, 300 c y 300 h. Los obreros son 8 como mucho. Sin Huertas, sin Explorador y **sin gente armada a pie**. Fábrica y Pista, sí.
2. **Carguero** (`car`): 30 c y 60 h, 30 s, sale del Centro, un lugar, vida **450**, 6 m/s, sin arma. **Cinco por pueblo.**
3. **Flete**: en cada punta cobra **5,5 × (metros ÷ 100)²**, con los metros en línea recta entre el Centro y el pueblo. **En el pueblo cobra lo que da ese pueblo; en casa, comida o chatarra, la que menos tenga.** Por punta y por minuto: el pueblo de al lado (149 m) 12 y 25; Ruinas (240) 32 y 43; Salar (270) 40 y 49; Estación (272) 41 y 49; la otra punta (404) 90 y 76. Un obrero junta de 24 a 31. Con los cinco pueblos llenos, el techo es de unos 1.215 por minuto.
4. Comercia desde 0:00. **Con un pueblo del rival, mitad y mitad**: la otra mitad es para él. Con uno vacío o desalojado, entero.
5. El que rompe un carguero se queda con el flete de esa punta.
6. **Puerto**: el carguero que recibe un tiro se mete en el puerto más cercano (Centro o pueblo que no sea del rival) y sale tras 10 s sin enemigos a 30 m.
7. **Barcaza** (`bar`), del Astillero (reemplaza al Cuartel, 180; saca sólo barcos): 100 c y 200 h, 35 s, 4 lugares, vida 480, 7 m/s, blindaje liviano. Tira **sólo anclada**, que es 2 s quieta: balas de 38 por segundo a 30 m.
8. **Arponera** (`arp`), desde Villa: 110 c y 210 h, el mismo casco, cohete de 130 cada 3 s a 38 m. Es la respuesta a los tanques. No cobra peaje.
9. **Aduana**: la barcaza anclada a menos de 24 m de uno de los **cinco pasos** tiende un **redondel de boyas de 65 m** alrededor. Los pasos son los del mapa (`P.mapa.pasos`): el vado (15, −240), el salar (0, −126), las ruinas (0, 4), la estación (0, 132) y el paso a nivel (12, 240); los tres del medio, a 3 o 4 m del pueblo de ahí; en el vado y en el paso a nivel el redondel llega hasta el borde del mapa. **Mientras cobra, el pueblo de ahí no le tira a ella ni ella al pueblo**; si la mandás a atacarlo, se terminó el trato.
10. **Peaje**, desde 2:30: todo lo ajeno que **entra** al redondel **por tierra** deja **la décima parte de lo que vale** en la tabla común (tanque 60, Explorador 14, Antitanque 10, Agente 8, Fusilero 6, obrero 5), del recurso que más tenga su dueño; si no le alcanza, lo que tenga. Cada uno paga **una sola vez por minuto**, entre donde entre. No pagan las naves ni lo que cae del cielo. La gente que va adentro de una máquina no paga aparte.
11. **No toma pueblos**: toma pasos. Gana volteando Centros. Con una barcaza anclada a 24 m de un pueblo vacío, no lo toma nadie.
12. Los barcos se arreglan sólo quietos en un puerto, 1,5 % por segundo.

**Núcleo.** La ruta es una marcha que se repite: al llegar cobra y sale para la otra punta con `P._tropa`, nunca con `P.orden`. `lazo` = pueblo en el carguero, paso en la barcaza. `P.propio[b] = { rutas:Map, perdio:[{lugar,hora,valor}], aduana:[5 ids o 0], pago:Map(id → hora) }`. **Entrar es un sí o no por unidad**: cada 4 pasos se mira si está a menos de 65 m de un paso con aduana, y si antes no estaba, paga con `P.cobra`. Si las dos son Alta Mar, en cada paso vale la primera que ancló. `cayo` paga el flete a quien rompió. Los pueblos no le tiran al carguero ni a la barcaza que cobra (`visto` 0 sólo para el pueblo). `anda:false` con 2 s de demora, como la Artillería. `toma` 0, `rendido` vacío, `pueblos` 0. `hace.ruta` `{ids,blanco}`, `hace.aduana` `{ids,n}`.

**La computadora.** Es la que más hay que reescribir: el general vive de los pueblos. Para ella la vara es plata por minuto y tropa contra tropa. *Para jugarla:* elige rutas por lo que pagan menos lo perdido ahí en dos minutos; ancla la primera barcaza en el paso por donde más cruzó el rival, o, si no cruzó nadie, en el de su ruta más larga; una arponera cerca apenas hay Villa; leva al perder un tercio del casco. *Contra ella:* la salida que hoy caza obreros va por los cargueros, **en el medio de la ruta**, lejos de las puntas; contra la aduana, tres cuentas: **si adonde va queda adentro del redondel, paga o la rompe**; si queda afuera y rodear son menos de 60 m, rodea; si está sola y tiene con qué, la rompe con tres Antitanques o un tanque.

**Pantalla.** Al trazar, el número grande: **«+41 por punta»**, con los dos dibujitos de lo que trae, y si el pueblo es ajeno, «la mitad es para él». Rutas pintadas según cuánto perdió ahí, `3 de 5` en cada puerto, aviso «Te asaltaron» con salto. Los cinco pasos marcados en el suelo, con su círculo de boyas cuando hay aduana. **El rival ve el precio antes de entrar**: al mandar gente por ahí, al lado del cursor dice «Peaje: 134». Del lado de Alta Mar, **un solo número: lo que entró en el último minuto**, fletes y peaje juntos. Rutas y aduanas en el radar. Al final de la partida, la hoja del Libro de Fletes: cuánto entró por carga y cuánto por peaje.

**Dibujo.** Carguero, barcaza y arponera: cascos con orugas sacados del astillero de `tools/modelos/facciones/hsn.mjs`, máquinas pesadas de puerto y no juguetes. Carga que se ve, ancla al plantarse, línea de ruta en el suelo, círculo de boyas con luz en la aduana. En la barcaza, marines en la baranda: son los que tiran. Mercantes, no piratas: sin calaveras.

**Está bien cuando**
- A los 3:00 tiene dos rutas distintas; a los 10:00, tres, y por lo menos una aduana cobrando.
- El peaje es entre el 5 y el 15 % de lo que le entra (papel: unos 36 por minuto de 5:00 a 15:00, 70 hasta los 20:00 y 100 después, contra 460 de dos rutas llenas y 250 de sus obreros). Vale más por la decisión que le pone al otro que por la plata.
- **El rival contesta de las tres maneras** —paga, rodea, rompe— y ninguna pasa del 60 %.
- Una aduana sola aguanta a 5 fusileros o a 2 Exploradores y cae con 6 fusileros, 2 Antitanques o un tanque (papel).
- 3 barcazas (900) quedan parejas con 9 Antitanques (900) y pierden con 10 fusileros y 3 Antitanques (900); 2 arponeras (640) le ganan a un tanque (600).
- Dos exploradores sueltos le sacan entre 15 y 30 % de lo que entra, no todo.
- Cambia de ruta o muda una aduana por lo menos una vez cada 3 minutos.

**Tornillo:** el 5,5 del flete (de 5 a 6,5). Si lo que molesta es el peaje, la décima parte (de 8 a 15 %).

**Qué objetaron y cómo quedó**
- *Vive del flete y del peaje: le falta esa mitad* (nota de lore) → la aduana, en versión simple: una barcaza anclada en un paso, sin edificio ni botón nuevo. Para que no pese más, el flete bajó de 6 a 5,5, y se fueron esconderse con la campana y el pueblo desalojado a la mitad.
- *Si el otro da la vuelta, no paga nunca* → el redondel tiene 130 m de lado a lado: esquivar el de las ruinas son 55 m más (papel). Tres aduanas en el medio cuestan casi 200 m de rodeo; con las cinco no hay por dónde.
- *Con una línea, el que peleaba encima pagaba cada vez que la pisaba, y el que venía por arriba no pagaba nada* → un redondel: se paga al entrar, una vez por minuto, vengas de donde vengas.
- *Tres pasos son pueblos con guardia: la barcaza se anclaba y se la comían a tiros* → mientras cobra hay trato con ese pueblo.
- *Ganar por tener las cinco aduanas era otra manera de ganar para aprender, y con el rival encerrado* → salió. Gana como todos, volteando Centros; las aduanas son plata y estorbo.
- *Y si no paga, ¿qué?* → no hay barrera: se cruza y se descuenta. Nadie queda trabado contra una boya.
- *Le cobra a la Federación por juntarse* → sólo si vienen de los dos lados; fundar una aldea del otro lado es la manera de no pagar.
- *Sin tope de cargueros juntaba el doble que cualquiera* → cinco por pueblo.
- *Con la barcaza a 220 nadie le ganaba* → 300. En papel, a igual gasto le gana justo a puros fusileros y pierde apenas hay tres Antitanques en el medio.
- *Un tanque la barría entre 5:40 y 9:00* → la arponera, y Shogunato y Unión ya no lo tienen tan temprano.
- *O gana por paliza o no existe* → 450 de vida, se mete en puerto al primer tiro, y con cinco por pueblo hay que abrir varias rutas.
- *Anclar barcaza por barcaza cansa* → solo. La decisión es cuándo irse.
- *El Imperio le apagaba las rutas con tres árboles* → el desalojado sigue siendo puerto, y paga entero.
- *Pagar por el cuadrado no se adivina* → el número grande en la línea.
- *Se iba a ahogar en litio*: Salar y Estación dan litio, y las dos rutas que convienen no traían ni para una casa → la mitad del viaje se cobra en casa, en comida o chatarra.

**Qué queda abierto**
- **Va: el peaje**, en versión simple. Si un día se saca: salen las reglas 9 y 10, el flete vuelve a 6, y la barcaza anclada queda para cuidar. Nada más cuelga de ahí.
- **Decidido: sin gente armada a pie.** El mod le da una rama entera, la Infantería de Cubierta («pelean del barco a la playa y de vuelta»). Acá van arriba de la barcaza, asomados a la baranda. Si los quiere sueltos: dos bajan de la barcaza anclada y vuelven a subir cuando leva.

**Lore.** *Del mod:* el Libro de Fletes y la cámara de compensación, los Nodos, «Cada barco que pasa, paga», «No tenemos frontera: tenemos una ruta. Y cobramos el paso», los seguros («La Alta Mar no conquista: asegura»; de ahí sale lo que dicen cuando les rompen un carguero), las Aduanas Flotantes («barcos aduaneros anclados en cada estrecho»), los marines, y el Leviatán, que fondea en un estrecho y lo vuelve un peaje; y que la facción dependa «más del control de rutas y de la red mercantil que de la simple posesión territorial», que por eso no toma pueblos. *Del shooter:* «Ningún puerto es ajeno», «De cada barco, su peaje», «Tierra adentro también se navega». *Nuestro:* los barcos con orugas, la cuenta del flete, los precios del peaje y que el mapa tenga cinco pasos. La sigla vieja de su recurso no se usa: nadie sabe qué quiere decir.

---

# 5. Cuánto tiene que juntar cada una

Papel, creciendo sin pelear y sin pagar etapas, con unos 24 obreros. La caja es la suma de los tres recursos. Sale de `papel/crecer2.py` y `papel/crecer3.py`. Sirve para la primera prueba de cada una: **si en el juego, sola y sin rival, da más de 15 % lejos de esto comparada con la común, hay algo mal puesto.** No sirve para decir quién gana.

| | Juntado a los 3:00 | Libre a los 5:00 | Libre a los 10:00 | Nota |
|---|---|---|---|---|
| **Común** | 683 | 1.508 | 4.797 | |
| EFE | 748 | 1.212 | 3.871 | **Cambió.** Uno planta siempre y dos desde 6:00; la primera cuba antes de 1:00 y otras a los 5:00 y 9:00, 250 por monte. En pie: 9 montes a los 5:00 y 16 a los 10:00. Con dos cubas y no tres, 3.991 a los 10:00. Lo que le falta lo recupera peleando tapada |
| ASC | 683 | 1.332 | 4.530 | Igual que antes. Con obreros prendidos; la tropa dormida es aparte. Cada sobrecarga resta unos 80 a los 5:00 y 130 a los 10:00 |
| FCU | 535 | 1.326 | 4.301 | Igual que antes. Sin contar sueldos, ni los 800 de edificios que no paga, ni los 30 por minuto de la válvula |
| ZJP | 931 | 422 | 4.070 | Igual que antes: el cobro sólo se siente si falla (con una fallada, 13.700 y no 14.900 juntados a los 20:00) |
| NRE | 782 | 1.525 | 5.074 | Igual que antes, con una sola legión comiendo. Una Colonia desde los 11:00 suma 240 a los 15:00 y 540 a los 20:00 |
| ZAL | 683 | 1.508 | 4.797 | **Cambió: ahora depende de cuántos suban.** Con el Explorador a 1:35 (2 adentro), 611, 1.312 y 4.291; con dos tanques más a los 7:00 y 9:00 (y hasta 30 personas), 3.682 a los 10:00. Los 40 y 450 que salen las máquinas se descuentan aparte |
| NAS | 756 | 1.524 | 5.107 | **Cambió: bajó.** ×1,6, se llena en 40 s, templos a 1:00, 4:00, 8:00 y 13:00. Sólo con el Centro: 716, 1.590 y 5.018. Ya no es la más alta |
| SHD | 738 | 1.372 | 4.471 | **Cambió.** 27 por minuto y 33 con Armonía, que ahora pide un pueblo: recién desde 4:15, y tres cuartos del tiempo. Sin Armonía nunca: 738, 1.339 y 3.942 |
| APF | 827 | 161 | 2.038 | Igual que antes. Pero ya tiene las doce aldeas, que son las etapas, las casas y los cuarteles |
| HSN | 839 a 875 | 1.754 a 1.864 | 4.342 a 5.242 | **Cambió: flete de 5,5.** Con uno y con dos puertos a 272 m, sin que nadie moleste. Con las dos rutas más cómodas (240 y 272): 821, 1.637 y 4.968. El peaje es aparte: unos 36 por minuto |

**Lo que dice la tabla puesta junta.** A los 5:00 casi todas están entre 12 % abajo y 1 % arriba de la común. Se salen cuatro, y las cuatro por algo que se ve: Shogunato y la Federación tienen la plata puesta en obreros y en aldeas, el Imperio está 20 % abajo porque planta, y Alta Mar 16 a 24 % arriba porque nadie le toca un carguero. A los 10:00 la más alta es Alta Mar con dos rutas largas que nadie toca, y es la que más fácil pierde lo que junta. El Imperio queda 19 % abajo a propósito: si en el juego además pierde las peleas adentro del monte, el primer número a subir es su tornillo.

---

# 6. Las diez juntas

## Que ninguna pise a otra

Los cuatro cruces de ideas que preocupaban, y con qué se separan.

| Se parecen en | Una | La otra | Cómo se nota en gris |
|---|---|---|---|
| **Pedirle a un tercero** (Unión y Shogunato) | La **Unión contrata**: elige, **paga antes**, le caen del cielo en el frente y los echa cuando quiere. Tiene **un** auto y lo que importa es **dónde frena** | El **Shogunato debe**: **recibe antes**, salen caminando de su casa, se los queda si cumple y si no se los llevan. Tiene **tres** relojes y lo que importa es **cuándo vencen** | Un autito y paracaídas; faroles con velas arriba de la gente |
| **El agua** (Unión y Directorio) | Castellane **cierra** el agua de un pueblo **ajeno**, con el auto ahí, por un rato: cobra mientras, y lo que quiere es comprarlo | El Directorio **lleva** agua a lo **propio**, la dibuja en el suelo, y la suelta para frenar al que entra | Un auto y un pueblo gris; rayas que salen de la base |
| **Que el campo rinda por algo que llega** (Directorio y Reino Celeste) | El **agua** es un camino fijo: se cava, se corta parándose arriba, y sin agua **no se trabaja** | La **luz** es una cuenta: se junta, se apunta a cualquier lado a tiro y se gasta; sin luz se trabaja **como todos** | Rayas en el suelo; un redondel con hilos que lo alumbran |
| **Estar en los pueblos del medio** (Alta Mar y la Federación) | Alta Mar no los toma: los **usa** de puerto, y con una barcaza al lado **no deja** que los tome otro | La Federación los **suma hablando** y le dan gente; lo suyo son las aldeas, que se fundan y no son pueblos | Barcos anclados con boyas; bancos alrededor de un árbol |

Y entre las que **pegan más**, que quedaron dos: la Comuna la mitad más durante 20 s, y después se le duerme la mitad; Roma hasta 40 % para siempre, pero esa legión tarda 20 s en irse cuando la llaman. A una se la espera, a la otra se la encierra. La Federación ya no pega más por juntarse: llega corriendo y toda a la vez.

## Quién le saca qué a quién, sin tirar

| | Cómo | Se frena con | No vale contra |
|---|---|---|---|
| **Válvula** (Unión) | El lugar no le da nada al dueño, a la Unión le entran 30 por minuto, y a los 20 s sale el precio | Dos soldados al auto, o uno parado en el pueblo | Aldeas y desalojados. A Alta Mar le cierra **el puerto donde descarga**; al Imperio, **la cuba** |
| **Peaje** (Alta Mar) | La décima parte de lo que entra al redondel, una vez por minuto | Rodear, romper la barcaza, o venir del cielo | Naves, paracaidistas; la Federación que funda del otro lado |
| **Rayo** (Reino Celeste) | Los de adentro no tiran | Salir del redondel, o hacerle gastar la luz | Centro, aldea y pueblo. **La aduana ciega sigue cobrando**: cobrar no es tirar |
| **Compuerta** (Directorio) | Barro 45 s | Esperar, o entrar por donde no hay canal | Naves |
| **Trepados** (Albión) | Tres lo paran y deja de dar lo suyo | Gente a pie al lado | Centro, aldea y pueblo |
| **Desalojo** (Imperio) | El pueblo no le da nada a nadie | Despejar el monte | Alta Mar, que lo sigue usando de puerto |

## El mal momento de cada una

Lo que el otro espera. De acá salen `esperaHasta` y `noEntrar` para la computadora. **Los cinco en negrita duran poco y se avisan a los dos, con reloj**; los otros cinco se ven en el campo y están en la ayuda. La última columna es con qué se queda el rival si la prueba dice que esa regla sobra: ninguna se queda sin punto flojo.

| | Cuándo | Qué hacer | Dura | Si esa regla se saca |
|---|---|---|---|---|
| **EFE** | Se apagó la cuba que tapaba ese monte | Entrar con todo: ahí ya no se esconde nadie | Hasta que hachen de nuevo o ponga otra: 0:30 o más | Los plantines, antes de los 5:00 |
| **ASC** | El apagón, después de la sobrecarga | Haber reculado 20 s, y volver sobre los dormidos de adelante | 25 s | Todo a la guerra: nadie cosecha |
| FCU | La caja abajo de 150, o en quiebra | Alargar la pelea: el sueldo corre | Hasta que junte | El auto solo, lejos de su tropa |
| **ZJP** | Una Casa vino a cobrar | Entrar: esa gente se está yendo de espaldas | 25 s | Los 10 s antes de que venza lo más caro: juega apurada |
| NRE | Una Famosa dijo que no se va | Cerrarla por el otro lado | 20 s | Los 3 s sin escudo al girar, o una legión en marcha |
| ZAL | Tres tanques recién armados: nadie cosecha | Ir a los que quedaron en los campos | Hasta que saque obreros | Igual |
| **NAS** | El Sol Hambriento, o el disco abajo de 30 | Entrar todos juntos | 20 s | El disco abajo de 30 |
| **SHD** | Desborde: uno de los tres caudales está seco | Atacar mientras su tropa no corre por el canal | Hasta que lo destape | La compuerta recién abierta: se quedó sin tres tramos |
| APF | Recién llamó: están todos lejos y no hay radio por 45 s | Ir a la aldea que quedó sola | 45 s, y el camino de vuelta | Igual |
| HSN | Una barcaza levó: 2 s sin tirar y sin boyas | Pasar, o romperla andando | Hasta que ancle | Los cargueros, a mitad de camino |

## Que ninguna canse más que antes

Lo que se cuenta es lo que **la mano tiene que hacer**, además de lo de siempre (elegir, mover, construir, encargar).

| | Cosas propias que se tocan, antes → ahora | Lo que la persona decide | Entró | Se fue |
|---|---|---|---|---|
| EFE | 3 (rumbo, talar a mano, Depósitos) → **2** (rumbo, cuba) | Hacia dónde crece y qué monte se sacrifica | La cuba, que tapa cerca; el pueblo que planta | Talar suelto, Depósito, rebrote, contar montes, el escalón de cuatro |
| ASC | 3 (apagar un grupo, dos botones) → **3** (lo mismo; uno se mantiene apretado) | Quién está prendido, y cuándo pasarse | Sobrecarga y apagón, PLAN-41 | Trabarse, chispazo, prender de nuevo a mano |
| FCU | 4 (dos Agentes, contratar, comprar ajeno, despedir) → **4** (un Agente, contratar, tocar el precio, despedir) | Dónde frena **un** auto | Las cuatro empresas, la válvula | El segundo Agente, el premio de la Bóveda, la compra ajena aparte |
| ZJP | 3 (tres sellos) → **3** (tres faroles) | A quién deberle | El cobro parejo | Tres castigos, recargos, la tercera deuda |
| NRE | 5 (agarrar, plantar, fijar frente, elegir cohetes, romper filas) → **3** (agarrar, plantar, dar la tierra) | Dónde se planta cada una, y quién se lleva la victoria | Fama, la que tarda en irse, darle la tierra | Fijar el frente, elegir cohetes, romper filas, perseguir |
| ZAL | 2 (martillar, armar) → **2** | A qué se trepan y quién se sube | Tripulación que salta | Comida en las máquinas, chatarra de todo lo demás, la tabla larga |
| NAS | 2 (pasear el Sol, encandilar) → **3** (mover, cegar, apagar) | Prendido o apagado, campo o enemigo | Una cuenta de luz, los Templos como blanco | Cuatro relojes, y pasearlo campo por campo una vez por minuto |
| SHD | 2 (cavar, compuerta) → **2** | A quién le llega el agua | Tres caudales, el arroz que se ahoga, el edificio que trae sus tramos | Doble gratis, cura en el agua, autómatas |
| APF | 3 (fundar, hablar, llamar) → **3** | Dónde se funda y cuándo se llama | El voto | Tambores |
| HSN | 3 (ruta, barcaza, campana) → **2** (ruta, barcaza) | Qué ruta y qué paso | Aduana y peaje | Campana, desalojado a la mitad |

Las reglas escritas tampoco subieron: EFE 11, ASC 9, FCU 9, **ZJP 8** (eran 9), NRE 8, **ZAL 7** (eran 8), NAS 8, SHD 8, APF 8, HSN 12. **Siete cosas de la primera vuelta de esta versión salieron** porque cargaban más de lo que daban: que la Famosa persiguiera, el 5 % por aldea, ganar con las cinco aduanas, la tercera deuda, el escalón de cuatro cubas, la válvula sobre los campos y comer al lado de una Colonia. Las dos que más piden siguen siendo Alta Mar y Roma: se miran con gente jugando. Si Alta Mar cansa, se achica la cantidad de barcazas antes que el peaje; si Roma cansa, sale darle la tierra.

## Objeciones de los cruces

| Decían | Cómo quedó |
|---|---|
| Quien llega primero a un pueblo se lo queda hasta los tanques | 2:30 para todos y 40 % de vida: cinco fusileros lo rinden en 1:41 y no en 4:13 |
| Cuatro facciones tienen gente armada en tu puerta antes de que tengas con qué | Tregua hasta 2:30 y círculo de casa |
| APF le parte los fletes a HSN desde 1:50 | Se habla de a uno y desde 2:30: a los 5:00 tiene dos pueblos |
| EFE apaga a HSN vaciando pueblos | El desalojado sigue siendo puerto y paga entero |
| ZJP o FCU con un tanque barren a HSN de 5:40 a 9:00 | Tanque de la Unión a eso de 7:00, y la arponera desde Villa |
| ZAL contra HSN: todo es máquina | **Queda a propósito**, y es el cruce más peligroso. A favor de HSN: la barcaza tira a 30 m y el martillo llega a 2,5; de lo que rompe, Albión ya no saca nada de los barcos. En contra: tres trepados apagan una aduana. Se mide primero |
| EFE contra NRE: nadie rompe a nadie | Entre los árboles no hay escudo, y los tanques del Imperio pisan legiones. Y ahora hay adónde ir: la cuba que tapa ese monte está a menos de 90 m, a la vista |
| ZAL contra NRE: el martillo no tiene a quién | El escudo no lo para: en papel, 16 obreros (800) pierden de frente con dos legiones (720) y 18 (900) ganan |
| ZAL contra ASC: el cruce del lore no pasaba | Un obrero para a un robot a pie, y tres apagan un Datacenter. Quedan parejos con ventaja chica de Albión: mirar que no sea grande |
| ZJP no le puede cobrar a FCU | Los edificios de la Unión cuentan enteros, y no se despide bajo fuego |
| ZJP contra HSN: Akabane no tiene pueblo que pedir | Romper una barcaza anclada vale como pueblo ajeno |
| FCU contra HSN: no hay a quién cerrarle la válvula | Le cierra el **puerto**: con el auto al lado, esa punta no paga, y a la Unión le entran 30 por minuto. Alta Mar lo echa con una barcaza |
| FCU contra EFE: los desalojados no se venden | Contrata, despeja el monte y ahí compra; y al lado de una **cuba**, la cierra: ni metal ni tapa mientras el auto aguante |
| EFE contra HSN: Alta Mar no tiene nadie a pie que entre al monte a buscar | La cuba nunca queda tapada: la barcaza le tira a 30 m y la arponera a 38. **Es de los primeros que se miran**, entre 4:00 y 13:00, que es cuando el monte ya tapa y Alta Mar todavía no tiene tanques con qué abrirse paso |
| NAS calla a toda NRE junta | Se mira, no se toca: separadas hay juego, y una Famosa cegada obedece y sale enseguida |
| Una Famosa contra SHD: no se va y termina en el barro | Bien: son 20 s y el barro dura 45. Es la trampa que le corresponde |
| APF junta a cuarenta y HSN le cobra a los cuarenta | Unos 250 por entrar con todo. Paga, rompe la barcaza o funda del otro lado |
| ASC sobrecargada contra APF recién llegada | La sobrecarga dura 20 s: si la Federación frena a los que corren, la encuentra medio dormida. Mirar quién espera a quién |
| APF contra las lentas se pasa de los 30 minutos | Menos vida, y pierde con menos de 3 desde los 10:00. Se mide la duración |
| FCU compra los cinco y aguanta | Precio en escalera, un solo auto, y un soldado por pueblo alcanza. Se mide |
| EFE y SHD son la misma cadena | Una es una mancha que se empuja y vive cortada; la otra, una línea que se dibuja y se seca entera |
| EFE y ASC: las dos tienen un edificio que sostiene todo | La cuba se come lo que la tapa, sirve a 90 m y hay que mudarla con el frente; el Datacenter está en casa y lo que se mueve es quién está prendido |
| La luz y la compuerta son el mismo botón | Una es un momento y sale de una cuenta; la otra deja barro y se come la red |
| Siete facciones toman pueblos igual | Cambia lo que el pueblo **da** (parte 3) |
| Cinco facciones construyen lejos de casa | Sólo Roma y la Federación. Albión arma máquinas afuera, no edificios |
| ASC y ZAL paran la cosecha para pelear | En la Comuna los que pelean son otros, y se prenden y apagan; en Albión son **los mismos**, y el que se subió no vuelve |
| Reglas que recuerdan a otros juegos: el barco que ancla, el bosque que se extiende, el flete, la campana | La campana se fue. El barco ancla solo y no es un modo que se elige. El bosque se lo comen las propias cubas, se elige el rumbo y no deja construir una base. Los caminos comerciales son de muchos juegos; el nuestro no tiene mercado, reparte con el dueño, tiene cinco lugares por puerto, **se roba** y cobra el paso. Nada de esto lleva nombre ni dibujo ajeno |
| Los Exploradores de cualquiera contra SHD y HSN | Al canal no lo cortan vehículos; el carguero se mete en puerto |
| Ficha por bando; monte como campo | Descartados (parte 2) |
| Diez bestias con regla propia | Más adelante |
| No sacarlas al público de a una | Modo aparte hasta que estén las diez |

**Lo que sigue abierto**, porque el papel no alcanza: si la computadora aprende a entrar por dos lados (sin eso Roma gana todo), cuánto cansa manejar las que más piden (NRE, SHD, HSN), si la Comuna duerme robots de verdad o se queda sin plata antes de llenarse, si el Imperio sobrevive de 2:30 a 6:00 con una sola cuba y si de verdad la lleva al frente, y si el rival de Alta Mar de verdad paga, rodea y rompe, o hace siempre lo mismo. Todo el papel de esta versión es de peleas de frente y de cosecha sin rival: lo primero que diga el juego vale más que cualquier número de acá.

## Qué queda abierto, todo junto

**Las cinco de la nota de lore: van.** Consta en la conversación del 28 de diciembre, con dos límites que ya están en las hojas: el peaje y las cuatro empresas en versión simple, y la legión famosa que no se pierde del todo. No se vuelven a preguntar. Si un día se saca una, el resto no se mueve:

| | Qué | Si se saca |
|---|---|---|
| 1 | NAS: se mueven los **espejos**, no el Sol | Un Sol que se pasea; mismas reglas y números, sin hilos |
| 2 | EFE: la **cuba se come el monte** | La cuba es un depósito; el talado rebrota gratis y da 400; tapa a 90 m igual |
| 3 | APF: la **radio** en lugar de los tambores | La misma regla, con tambor |
| 4 | HSN: el **peaje** | Salen las reglas 9 y 10; flete de 6. Nada más cuelga de ahí |
| 4 | FCU: las **cuatro corporaciones** | Una sola empresa sin nombre, y sin válvula |
| 5 | NRE: la legión famosa **deja de obedecer** | La fama sólo hace pelear mejor |

**Lo que ya decidió quien hace el juego** (28 de diciembre: van las seis; la columna es cómo se vuelve atrás). Las tres primeras las contestó; de los apodos, el nombre y la salida se le avisó y no dijo nada en contra:

| | Qué | Para volver atrás |
|---|---|---|
| 6 | ZAL **sin gente con fusil**, aunque el mod se lo da entero | Fusileros del Depósito desde Villa, al doble de tiempo |
| 7 | EFE **sin Artillería**, aunque el mod le da una | Llega en Ciudad y nunca queda tapada |
| 8 | HSN **sin gente armada a pie**, aunque el mod le da una rama entera | Dos bajan de la barcaza anclada y vuelven a subir |
| 9 | **Los apodos de la tropa** pasan a ser los del mod | Quedan los que hoy tiene el juego |
| 10 | **El nombre de la bestia de Albión**, que el mod no define: Percherón | Queda sin nombre propio, «la máquina grande», hasta que elija otro. «La Brigada del Martillo», que es el de hoy, no puede ser: en el mod es gente |
| 11 | Salen al público **las diez juntas** | De a pares, en el orden de la parte 7 |

**Lo que decide la prueba.** Se miden apagadas de a una (parte 8). Si sobran, salen solas:

| | Qué | Si sobra |
|---|---|---|
| 12 | ASC: la **sobrecarga** | Sale entera; quedan ocho reglas |
| 13 | FCU: la **válvula** y **un solo auto** | El pueblo ajeno se compra con 20 s de Agente al lado y nada se corta; el segundo auto llega en Ciudad |
| 14 | ZJP: **el cobro de 25 s** | Se llevan lo prestado y cierran 2:30 |
| 15 | NRE: **darle la tierra** | Salen el botón y la Colonia |
| 16 | ZAL: los que arman **se suben** y no cosechan más | Van dibujados y no cuentan; las máquinas vuelven a costar comida |
| 17 | SHD: la **Armonía** como tres cosas con agua | 31 por minuto parejo y el Cuartel no pide agua |
| 18 | APF: el **voto** | Van todas siempre |

**Lo que contesta el mod y no se pregunta**: que los desalojados del Imperio planten, que los soldados del Directorio sean gente, que la Comuna no tenga un jefe con cara, y que TFI y EPI no se usen porque nadie sabe qué quieren decir.

**Detalles**, que se sacan sin tocar ninguna regla: que PLAN-41 le hable a la persona, que en el cobro del Shogunato se vayan también los pagados, el águila de aluminio, el arroz que se ahoga, los nombres de oficios y etapas de la Federación y la parte 10 entera.

---

# 7. En qué orden

Los tamaños son una lectura del núcleo, no horas medidas.

| Vuelta | Qué | Tamaño | Por qué ahí | No se pasa a la siguiente sin |
|---|---|---|---|---|
| **0** | Juntar los tres árboles con la economía cerrada, los 18 ganchos y la entrada por dos lados | grande | Lo usan las diez | La misma huella de siempre con la ley común, en 20 semillas |
| **1** | **NAS y ZJP** | chico y chico | Se distinguen en diez segundos y casi no tocan el núcleo. Prueban efectos, pueblos, tropa que llega y se va, y el primer «mal momento» avisado a los dos | Los cruces entre las dos y contra la común |
| **2** | **ASC y FCU** | mediano y mediano | Interruptor y contrato: usan las marcas y `P.saca` que ya dejaron las primeras. La válvula estrena el pueblo cerrado | Los 6 cruces entre las cuatro |
| **3** | **EFE y ZAL** | mediano y mediano | Cosas en el suelo: monte, cubas, restos, andamios. La faena propia y el obrero subido se estrenan acá | Los 15 cruces entre las seis |
| **4** | **SHD y NRE** | grande y grande | La faena ya anda, y la computadora ya sabe entrar por dos lados | Los 28 cruces entre las ocho |
| **5** | **APF y HSN** | grande y grande | Las que obligan a reescribir más de la computadora: muchas casas, y ninguna | Los 45 |

Cada facción entra en este orden: la ley y sus pruebas, el gesto por `P.orden`, la computadora, la pantalla, el dibujo, y al final los nombres y las voces de la parte 10. Se juega en gris antes de dibujar nada.

**Adentro de cada facción, primero la hoja sin lo que decide la prueba** cuando se puede separar: la Comuna sin sobrecarga, la Unión sin válvula, Roma sin fama, Alta Mar sin peaje. Se miden así, y después se suma eso solo. Se sabe qué aportó, y si sobra no hay que desarmar nada.

**Los pares de programar no son los de probar.** Para verlas pelear, los rivales que tienen motivo en el mod: Imperio y Reino Celeste (el litio y los glaciares), Imperio y Unión (el Acuífero), Comuna y Roma (el Rin), Comuna y Federación (el cobalto), **Comuna y Albión (los robots del Ruhr)**, Unión y Alta Mar (Malaca y un seguro impago), Alta Mar y Shogunato (los diques de Kanto), Alta Mar y Directorio (Malaca y Hong Kong), Federación y Roma (Suez), Roma y Albión (el Canal). Cuando está la segunda de un par, ése se juega primero.

**Si hay que recortar**, lo caro es la computadora de APF, HSN y NRE y el dibujo de EFE y SHD.

Lo ya dibujado que no se usa como tal: Cuartel, Fábrica y Pista de la Unión y de Albión, Fábrica y Pista del Shogunato, Artillería del Imperio, Depósito del Imperio, del Directorio y de la Federación. Los de la Federación visten los oficios; la Vivienda de la Comuna pasa a Datacenter y el Cuartel de Alta Mar, a Astillero.

---

# 8. Metas de equilibrio

**Las dos que mandan**
- Cada facción gana entre **42 y 58 %** contra el promedio de las otras nueve.
- **Ningún cruce peor que 35 a 65.**

**Cómo se mide**
1. Primera pasada: **40 partidas por cruce**, 20 de cada lado, en Normal contra Normal. Con 40, un cruce tiene un error de unos 15 puntos: sirve para encontrar lo roto. El promedio de una facción sale de 360 partidas y tiene unos 5.
2. Los cruces que dan peor que 40-60 se repiten con **200** (error de 7).
3. Se toca **un solo número por facción y por pasada**: su tornillo. El segundo que nombran algunas hojas es sólo para cuando se sabe que el problema es esa regla. Si con el tornillo en una punta no entra, está mal la regla y no el número.
4. Las 1.800 partidas de una pasada son un trabajo largo de máquina: de noche, y nunca con los otros equipos midiendo.

**Que además sean distintas y divertidas**

| Prueba | Meta |
|---|---|
| **El botón quieto**: la facción con su gesto apagado | Gana menos del 35 % (el Reino Celeste con el rayo clavado en un campo, menos del 40). Si gana igual, el gesto es adorno |
| **La regla nueva quieta**: sobrecarga, válvula, cobro, fama, Armonía, voto y peaje, apagadas de a una | Tiene que mover su resultado entre 4 y 12 puntos. Menos, sobra; más, tapa al gesto principal |
| **Primer gesto** | Antes de 1:00 en EFE, ZJP, NRE, ZAL, NAS, SHD y HSN; antes de 2:00 en APF; antes de 3:00 en ASC, que es cuando se llena el Cómputo; en FCU, sacar al Agente antes de 1:00 |
| **La segunda mitad del gesto** | La primera cuba, antes de 1:00; la primera compra o válvula, antes de 4:00; la primera aduana, antes de 6:00; la primera sobrecarga, antes de 8:00; la primera Veterana, antes de 10:30; la primera Armonía, antes de 5:00 |
| **Cada cuánto** | Nunca más de 2 minutos sin usarlo hasta los 20:00 (HSN y NRE, 3) |
| **No cansa** | La persona no necesita más de 12 gestos propios por minuto en la peor pelea |
| **El rival se entera** | En 8 de cada 10 partidas, la computadora que juega en contra aprovecha al menos un «mal momento» (parte 6) |
| **La piel** | Diez capturas en gris a los 3:00, sin nombre ni color. Quien no las hizo tiene que acertar 8 de 10 |
| **Duración** | Mediana entre 25 y 38 minutos en todos los cruces |
| **Se entiende** | Alguien que nunca la jugó dice, después de un minuto, qué hace distinto |

**Cruces para mirar primero:** ZAL-HSN, **EFE-HSN de 4:00 a 13:00**, ZAL-ASC (tres trepados a un Datacenter), NAS-NRE, NAS contra cualquiera de 15 contra 15, EFE-NRE, SHD-APF, APF-HSN por los pueblos del medio y el peaje, FCU-HSN y FCU-EFE cerrando puertos y cubas, ZJP-HSN y FCU-HSN entre 5:00 y 9:00, EFE contra todos entre 2:30 y 6:00 con una sola cuba, NRE contra la computadora que todavía no entra por dos lados, FCU en partidas largas, y APF contra EFE, SHD y NRE por lo que duran.

---

# 9. Para más adelante

- **Con las superarmas, la bestia propia de cada una** (el borrador está en `DISENO.md`, y hay cuatro que corregir por el mod): el **Dragón del Gran Canal** va sobre un riel al costado del canal, no navega; el **Onagro** tira 120 cohetes en nueve segundos, no doce en seis (y no es una catapulta: nada de cuerdas); los **Hijos del Cóndor** son tropa que cae del cielo y planta un Templo, no un Espejo; y «Brigada del Martillo», en el mod, es **gente**: para la bestia de Albión propongo **Percherón**.
- **Superarmas**: comprar el tanque ajeno, la OPA hostil (Unión); la Noche del Sol, los templos cargados de más (Reino Celeste); la Gran Rotura (Albión).
- **Con la campaña**: el humor de 0 a 100 de las cuatro empresas, el precio que sube si llamás siempre a la misma, espionaje y provisiones, y que alguna deje de pagar (Unión); el favor de cada Casa, Las Casas Afilan los Cuchillos y Las Tres Casas en Paz (Shogunato); el motín y la legión con 85 de prestigio que aclama a su emperador (Roma); la saturación de las cubas y la plaga del micelio (Imperio); el Mandato del Cielo (Directorio); los barcos de las tripulaciones, el camino de Inés Tavake, y los seguros (Alta Mar); los otros dos caminos de Albión.
- **Si falta decisión al probarlas**: separar corredores de tiradores en la Federación; que la legión famosa además salga a perseguir; ganar por tener las cinco aduanas; la tercera deuda que arrastra a las otras dos. Estuvieron en esta hoja y salieron por peso, no por malas.

---

# 10. Nombres

Cómo se llama cada cosa en cada facción, para la pantalla y la radio. Todo lo que dice **M** se buscó y está en el mod (`docs/` y `spec/` de esa rama); **S** sale del shooter o de lo que ya tiene escrito `src/facciones/XXX.js` (árbol `arbol/facciones/rts`); **N** es nuestro y se puede cambiar.

## 10.1 Cómo se enchufa

El archivo de cada facción ya existe, `src/facciones/XXX.js`, con `n`, `el`, `largo`, `quienes`, `apodo`, `automata`, `timbre` y `frases`. Entran cuatro campos: **`edificios`** (nombre propio por tipo), **`tarjeta`** (tres líneas), **`avisos`** (los de su hoja, por clave) y **`voz`** (quién habla). Nada de esto toca el núcleo ni la huella.

**Cuatro reglas para no confundir**
1. **El botón dice siempre la palabra común** —Cuartel, Tanque, Antitanque— y abajo, chico, el nombre propio. El que cambia de facción no aprende diez vocabularios.
2. **Lo que es propio de verdad lleva su nombre solo**: Cuba, Datacenter, Agente, farol, legión, martillo, Templo, compuerta, aldea, aduana.
3. Una frase de radio, hasta 80 letras, y **la dice quien la diría**: una frase de un personaje no va en boca de otro. Una orden, una frase; nunca dos seguidas de la misma clave en menos de 8 s. Los avisos que ven los dos los dice la pantalla, en tono neutro, no la radio de nadie.
4. Los nombres en quechua, chino, japonés, suajili y latín van **como los escribe el mod**, con sus tildes, y no se traducen ni se explican en el botón.

**Claves nuevas de `frases`**, además de las que ya hay: `arranca` (al empezar), `gesto` (al usar la W), `propio` (la otra mitad de lo suyo) y `mal` (su mal momento).

## 10.2 La nación

| | `largo` | `n` · `el` | Gentilicio | Manda | Al pie de su ficha (M) | Su recurso, en pantalla |
|---|---|---|---|---|---|---|
| EFE | Imperio Ecofascista | Imperio · el Imperio (también «Imperio Verde») | ecofascista | Emperador Aurelio IV, desde Gaia (Buenos Aires) | «El monte no pregunta quién manda. Yo tampoco.» | La chatarra se llama **Bioacero** |
| ASC | Comuna Socialista Automatizada | Comuna · la Comuna | comunal | El Consejo de Asignación, 41 sorteados, con PLAN-41, desde Berlín (Kommune Berlin) | «Nadie sobra. Nada se pierde.» | **Cómputo** en lugar de gente |
| FCU | **Unión Libre de Capital Corporativo** (hoy dice «Unión Libre Corporativa») | Unión · la Unión | corporativa | Presidenta Valeria Castellane, desde Gran Manhattan (Nueva York); la junta de accionistas es en Filadelfia | «Todo tiene precio. Hasta el silencio.» | La caja se llama **Dividendos** |
| ZJP | Shogunato de los Astilleros | Shogunato · el Shogunato | del Shogunato | Shōgun Almirante Kaede Mori, desde la base de Yokosuka; la capital es Edo de los Diques | «La deuda se paga. Con acero o con sangre.» | **Giri**, sólo en la ayuda: en el campo son faroles |
| NRE | Neo Imperio Romano | Roma · Roma | neorromana | Imperator Lucius Varro, desde Roma | «Roma no se pide. Se toma.» | **Fama** de cada legión (en el mod, prestigio) |
| ZAL | **República Obrera de Albión** (hoy dice «República de Albión») | Albión · Albión | albionense | Presidente Tom Ashworth, desde la Ciudad de los Telares; la Noche fue en Manchester | «Dios salve a lo que quede.» | — |
| NAS | Reino Celeste Neoandino | Reino Celeste · el Reino Celeste | neoandina | El Sapa Inti Amaru Quispe II, desde Qosqo (Cusco) | «El Sol no se negocia.» | **Luz**; Inti-Soma en la ayuda |
| SHD | Directorio Sino-Armónico | Directorio · el Directorio | directorial | Director de la Armonía Lin Wenzhao, desde Hexie Jing (Pekín) | «Cuando los ríos obedecen, el Cielo calla.» | **Armonía**, una palabra, sin número |
| APF | Federación de los Pueblos Africanos | **Federación** (hoy «Pueblos Africanos») · **la Federación** (hoy «la Federación Africana») | panafricana | Portavoz Amara Nwosu-Keïta, desde Èkó (Lagos) | «Nadie se salva solo.» | **Ubuntu**: cuántas aldeas vienen |
| HSN | **Nación de Mercado de Alta Mar** (hoy dice «Nación de Alta Mar») | Alta Mar · **la Alta Mar**, que es como la nombra el mod | altamarina | Capitán General de Puertos Kofi Aldana. **No tiene capital fija**: tiene una Cámara de Compensación, en Singapur (Nodo Cero) | «Cada barco que pasa, paga.» | **Fletes**, un solo número con el peaje adentro |

Las etapas se llaman igual para todas (Campamento, Villa, Ciudad, Meganación), menos la Federación, que no las compra: **Consejos Locales, Congresos Regionales, Congreso Continental y La Federación Plena** (M). Como el edificio de Roma también se diría «campamento», en pantalla se llama **Castra** (M).

Las etapas de la Federación llevan nombre del mod en un orden que pusimos nosotros. **Los nombres de las capitales son los del mapa del mod**, que rebautizó casi todas; entre paréntesis, la ciudad de siempre. En pantalla alcanza con el del mapa.

## 10.3 La tropa

`apodo` de cada una. Los que cambian respecto de lo que hoy tiene el archivo van en **negrita**, con el de hoy entre paréntesis cuando había otro. Todos son M: los pesos medios de cada familia del mod.

| | Fusilero | Antitanque | Explorador | Tanque | Artillería | Nave | Bestia |
|---|---|---|---|---|---|---|---|
| EFE | **Fusil Espina** | **Lanzador Tábano** | **Tatú** (Ñandú) | Yaguareté | no tiene (si va: Quebracho) | **Harpía** (Cóndor) | Gliptodonte |
| ASC | **Fusil Comuna** | **Lanzador Huelga** | Centinela | **Consejo** (Tractorista) | **Plenario** (Plan Quinquenal) | **Enjambre** (Vector) | Centinela III, «La Araña Aniquiladora» |
| FCU | **Fusil Liberty** | **Hostile Takeover** | **Pathfinder** (Cobrador) | **Bison** (Dividendo) | **Dividend** (Embargo) | **Eagle Prime** (Bono) | Ala de Obsidiana |
| ZJP | **Fusil Tachi** | **Lanzador Yari** | **Tanuki** (Kitsune) | **Komainu** (Kabuto) | Raijin | **Tsubame** (Tonbo) | **Mecha** (Mecha III) |
| NRE | **Fusil Pilum** | **Lanzador Scorpio** | no tiene | Legionario | **Ballista** (Vulcano) | Aquila | Onagro |
| ZAL | no tiene | no tiene | **Terrier** (Carbonero) | **Mastín** (Yunque) | **Penino** (Big Ned) | no tiene | **Percherón** (Brigada del Martillo) |
| NAS | **Fusil Inti** | **Lanzador Waraka** | Chasqui | **Uturunku** (Rumi Ñahui) | Illapa | Kuntur | Hijos del Cóndor |
| SHD | **Fusil Hexie** | **Lanzador Pojia** | no tiene | **Qinglong** (Represa) | **Leiting** (Crecida) | **Yan** (Grulla) | **Dragón del Gran Canal** (Dragón del Canal) |
| APF | **Fusil Uhuru** | **Lanzador Nyati** | **Guepardo** (Duma) | **Simba** (Kifaru) | **Kilimanjaro** (Radi) | Tai | Kiboko |
| HSN | no tiene | no tiene | no tiene | **Orca** (Rompeolas) | **Tifón** (Marejada) | **Petrel** (Albatros) | Leviatán |

**Por qué cambiar los que ya había.** Varios son otra cosa en el mod: el Ñandú es un camión, el Cóndor un portadrones, el Kitsune y el Duma son tanques livianos, el Plan Quinquenal un tanque pesado, el Albatros un bombardero. Al cambiar un apodo **hay que cambiar también las frases de `tipos` que lo nombran** («El Ñandú no se cansa», «Kifaru escucha», «Rompeolas firme», «Big Ned está despierto»). **Van los del mod.** Donde la tabla dice «no tiene» y esa facción todavía juega con las reglas comunes, esa tropa va sin apodo hasta que se programe la suya.

**Tres avisos.** La artillería romana del mod se llama Onager, y **Ballista**, que es del mod, allá es un lanzacohetes: la usamos igual porque la bestia ya es Onagro y dos iguales se confunden. El **Percherón** es un tanque pesado de Albión en el mod; que sea su bestia es propuesta. Los **Hijos del Cóndor** y el **Ala de Obsidiana** no son bestias que caminan: uno es tropa que cae del cielo y el otro, un avión; hasta que lleguen las bestias propias (parte 9) quedan como nombre del modelo que ya está.

**El obrero**: EFE **Sembrador** (M) · ASC **Autómata** (M) · FCU Subcontratista (S) · ZJP **Soldador** (M) · NRE Constructor (S) · ZAL, el común: Obrero, que en Albión es el mejor nombre posible (**Brigada del Martillo**, M, es cómo se llama el grupo que va con la orden de martillar) · NAS, el común · SHD **Brigada del Río** (M) · APF, el común · HSN Estibador (M).

## 10.4 Los edificios

La raya quiere decir que ahí queda el nombre común: no hay uno en el mod y no hace falta inventarlo.

| | Centro | Cuartel | Fábrica | Pista | Arsenal | Cañón | Lo propio | Fortaleza |
|---|---|---|---|---|---|---|---|---|
| EFE | Custodia de la Tierra M | Armería Verde de Gaia (en el mod, «Arsenal Verde de Gaia») M | Bioforjas de la Pampa M | Aeroforjas Cóndor M | Laboratorio de Gaia M | Cañones del Monte M | **Monte**, **Cuba** M | Megaterio M |
| ASC | Núcleo del Plan M | Armería Colectiva de Lieja (en el mod, «Arsenal Colectivo de Lieja») M | Kombinat Panzerwerk 7 M | Aerokombinat Automático M | — | Kombinat de Artillería del Ruhr M | **Datacenter** M, **Desguace** N | Dialéctica M |
| FCU | Casa central S | no tiene | no tiene | no tiene | Meridian Armor Systems M | Meridian Ordnance M | **Agente** N; el Depósito, Bóveda S | Monopoly M |
| ZJP | — | Armería de Sendai (en el mod, «Arsenal de Sendai») M | no tiene | no tiene | Kurogane Jūkō M | Raijin Hōjutsu M | **Farol** M | Daibutsu M |
| NRE | Foro M | Armería Pretoriana M | Blindados Legio M | Águilas de Júpiter M | Forjas Imperiales M | Tormenta de Marte M | **Castra** M, **Colonia de Veteranos** M; el Depósito, La Annona M | Castrum M |
| ZAL | Parlamento Obrero M | no tiene | no tiene | no tiene | Brunel & Hale Ironworks M | Woolwich Ordnance (en el mod, con «Royal»; es una república obrera) M | **Martillo**, **restos** N | Stonehenge M |
| NAS | El Trono del Sol M | Armería de Cusco M | Forjas del Inti M | Cóndores del Sol M | Observatorio del Sol M | Cañones de la Cordillera M | **Templo** M; la Huerta, Andenes M | Sacsayhuamán M |
| SHD | Sala de Control M | Armería del Directorio M | Talleres del Río Amarillo M | Alas de Jade M | — | Artillería de las Compuertas M | **Canal**, **compuerta** M | Taishan M |
| APF | no tiene | Milicia: Milicias de Aldea M | Acería: Acerías de Katanga M | Aeródromo: Red de Aeródromos M | en la Acería | Artillería del Sahel M | **Aldea** M; Granero: Bancos de Granos M | Gran Zimbabue M |
| HSN | Cámara de Compensación M | Astillero: Astilleros Flotantes M | Kaiyo Armor Works M | Pacific Wing M | Harbor Arms M | Straits Ordnance M | **Carguero** N, **barcaza** N, **Aduana** M | Kraken M |

**Los Templos del Reino Celeste se llaman por orden**: el Centro es El Trono del Sol y los demás, a medida que se levantan, **Templo del Lago**, **Templo de la Costa**, **Templo del Ecuador** y **Templo Blanco** (M); el quinto nombre, **Templo del Desierto** (M), queda para el que se levanta después de perder uno. Así el aviso dice cuál cayó. **Las aduanas de Alta Mar se llaman por el paso**: el vado, el salar, las ruinas, la estación, el paso a nivel. **Las legiones**, siempre con su número romano: la I (Italica, legado Flavius Arbogast), la V (Macedonica, legada Irina Vasilescu), la XII (Fulminata, legado Kerem Aydın).

## 10.5 Qué dice cada una

La tarjeta son las tres líneas del inicio. Las frases van en `frases` con su clave. **Sale** es lo que hoy está en el archivo y no va más, con el porqué.

### EFE · el Imperio
**Tarjeta**
1. Planta un bosque que se te viene encima, y entre los árboles no le podés tirar de lejos.
2. Elegís para dónde crece el monte y dónde van las cubas. Cada cuba da metal y hace que los árboles de al lado te escondan, pero se los va comiendo.
3. Rompele los plantines temprano. Después, Artillería a la cuba: sin una cerca, el monte no tapa a nadie.

**Voz:** dos que no se quieren. El Monte, los guardaparques de Anahí Quiroga, cuando se planta; la corte, el Maestro de Cubas Ramiro Vidal, cuando se pone una cuba. Secos los dos. Con una cuba cerca, el aviso dice **Raíces Hondas**; con dos, **Armadura Viviente**; el rumbo se llama **El Bosque que Marcha** (M).

| Clave | Frases |
|---|---|
| `arranca` | «Primero la Tierra. Siempre.» M |
| `gesto` (rumbo) | «El monte se acuerda de quién lo plantó.» M |
| `propio` (cuba) | «La cuba 7 de Zárate rinde cuarenta toneladas de Bioacero por mes.» M, que la dice Vidal |
| `atacan`, adentro del monte | «Que entren. El monte se cierra atrás.» M |
| `atacar`, con tanques | «¡Caparazón arriba y adelante!» M |
| `pueblo` | «Que se vacíen las ciudades.» M |
| `perdido` | «La gente volvió al pueblo.» N |
| `mal` | «La cuba se queda sin monte.» N · «Cuba apagada. Se ve todo.» N |
| `derrota` | «MENOS CUBAS, MÁS PAN.» M, como pintada en la pantalla final |

**Sale:** «Gente del monte con armadura de oro» en `quienes` → «Cuidan el monte a la fuerza. Las cubas se lo comen igual.» N

### ASC · la Comuna
**Tarjeta**
1. Tiene más robots de los que puede prender.
2. Apagás a los que cosechan para prender a los que pelean, y al revés. En un apuro sobrecargás la red: veinte segundos pegando la mitad más, y después se te duerme la mitad de todo.
3. Volale los Datacenters, o atacala en dos lugares: no le alcanza para los dos. Si se pone al rojo, retrocedé y volvé cuando se le corte la luz.

**Voz:** PLAN-41 propone y el Consejo contesta «Aprobado» casi siempre. El sistema habla como un aviso de oficina. La única que vota en contra es la delegada Anneliese Brandt, y lo escribe a lápiz: de ella es la frase de la derrota.

| Clave | Frases |
|---|---|
| `arranca` | «Las llaves las teníamos nosotros.» M |
| `gesto` (a la guerra) | «PLAN-41 propone: 14 a la guerra.» N · «Aprobado. Cuarenta a uno.» N · «Enjambre, despierten.» M |
| `gesto` (al trabajo) | «Cada uno recibe lo que necesita. Exactamente.» M |
| `propio` (sobrecarga) | «Todo va más rápido, hasta que algo se funde.» M |
| `mal` (apagón) | «Corte por prioridad de cómputo. Duración estimada: 25 segundos.» N, sobre un aviso del mod |
| `perdido`, Datacenter o pueblo | «El Plan quedó tuerto.» M |
| `sintrabajo` | «Ocupación: ninguna requerida.» M |
| `perdida` | «Me preguntan si el sistema puede equivocarse. Sí. Lo que no hace es avisar.» M |
| `victoria` | «Plan cumplido. Fin del turno.» S |
| `derrota` | «Voté que no dos veces.» M |

*En el juego, tres van con una palabra más* («Buen turno. Las llaves…», «Queda aprobado. Cuarenta a uno.», «Al turno. Cada uno recibe…»): ya estaban en la lista de siempre, y ahí no se repite ninguna. «Vienen: tocá Guerra y despiertan {n}» es el aviso; PLAN-41 dice «Propone: {n} a la guerra.».

**Sale:** «Hacen falta viviendas» (`cupo`) → «Falta Cómputo.» N; «Personal al Centro» (`campana`), que no tiene.

### FCU · la Unión
**Tarjeta**
1. No tiene ejército: tiene cuatro empresas y un solo auto. Donde frena, firma.
2. En la pelea le caen soldados del cielo. Al lado de un pueblo ajeno le cierra el agua y cobra ella, hasta que se lo venden. Cuando ganaste, echás a los soldados para no pagarles más.
3. Cazá al del auto, que hay uno solo. Mirale la caja, que está a la vista, y dejá un soldado en cada pueblo.

**Voz:** el del auto, que cambia de empresa según dónde frena: **Meridian** las armas, **Halvorsen-Ito** la comida, **Castellane** el agua, **Obsidian Ledger** la plata. Cada Agente nuevo tiene otro apodo: Escrow, Short Seller, Golden Parachute, Due Diligence, Non-Compete (M). Cortesía de contrato, nunca amenaza.

| Clave | Frases |
|---|---|
| `arranca` | «El dividendo primero.» M |
| `gesto` (contratar) | «Resultados garantizados, o le devolvemos su dinero.» M |
| `sale` (caen) | «Te sigo. Va a la factura.» S |
| `propio` (válvula) | «El que bebe, paga.» M |
| `propio` (compra) | «Adquirir. Fusionar. Repetir.» M |
| llama dos veces seguidas a la misma | «Halvorsen-Ito pregunta por qué otra vez Meridian.» N |
| `atacar` | «Eso va a salir caro. Para ellos.» M |
| echar | «Cuenta cerrada.» S |
| `mal` (sin plata) | «No llego. No me pagan para eso.» S |
| `perdido` | «Hablemos de números.» M |
| `victoria` | «Mercado cerrado. Cobramos.» S |
| `derrota` | «Se vende en el estado en que se encuentra.» M |

**Avisos al dueño del pueblo, en la pantalla:** «Válvula cerrada: el pueblo no da nada.» «Tu pueblo está en venta.» **Sale:** nada; este archivo ya habla bien. El libro que se ve al lado de la caja es el **Libro Mayor** de Obsidian, no un «libro negro». Las frases con `Cobrador`, `Bono` y `Embargo`, si cambian los apodos.

### ZJP · el Shogunato
**Tarjeta**
1. Le prestan todo, hasta los obreros, y siempre está debiendo.
2. Le pedís gente a Sakaguchi, máquinas a Kanemura y soldados a Akabane, y pagás a tiempo: con cosecha, rompiendo cosas o tomando un pueblo. Si no llegás, esa Casa te cobra: todo lo que te dio se da vuelta y se va.
3. Mirale los faroles. Rompele lo prestado, que además te paga, y entrá cuando una Casa le viene a cobrar: son veinticinco segundos en que esa gente se va de espaldas.

**Voz:** el Gran Chambelán **Tadashi Mori**, que lleva el Libro del Giri. Siempre amable, nunca levanta la voz. En pantalla: **Sakaguchi** (la Yakuza), **Kanemura** (los Zaibatsu), **Akabane** (SRS). La victoria la dice la Shōgun, Kaede Mori; a la bestia le habla su piloto.

| Clave | Frases |
|---|---|
| `arranca` | «Nadie se olvida de lo que debe. Yo me ocupo.» M |
| `gesto`, Sakaguchi | «El sobre de Sakaguchi, si es tan amable.» N |
| `gesto`, Kanemura | «Construimos para el que pague.» M |
| `gesto`, Akabane | «Vienen de Sendai. No improvisan.» N |
| paga | «Con Kanemura, la deuda está saldada.» N. *Decía «{x} saldó su deuda.» S, que en el shooter lo dice del que se muere: acá parecía que pagaba la Casa* |
| faltan 30 s | «Disculpe que lo moleste: a Kanemura le quedan treinta segundos de paciencia.» N |
| `mal` (cobro) | «Los cuarteles de Sendai no contestan.» N · «La deuda se paga de pie.» S |
| `perdido` | «Primero, pagarles a las viudas.» M |
| la bestia | «¡Mecha, de pie!» M, del piloto |
| `victoria` | «Desde hoy, los astilleros responden a mí.» M, de la Shōgun |
| `derrota` | «No volvió ninguno.» M |

**Sale:** «La deuda se paga. Con acero o con sangre.» como frase de radio: es el lema, va al pie de la ficha. «Siete metros de deuda»: el mod da dos alturas distintas para el Mecha, no decimos ninguna. «¡Fuego en el castillo!» → «¡Fuego en los diques!» N

### NRE · Roma
**Tarjeta**
1. Tres legiones y ningún soldado suelto. De frente les duele mucho menos.
2. Elegís dónde se planta cada una: ahí come, se repone y construye. La que más gana se hace famosa: pelea mejor, pero si la sacás de una pelea tarda veinte segundos en hacerte caso. Le das tierra y se queda a cosechar, o la seguís usando y te la bancás.
3. Entrando por dos lados, o con Artillería. Y la del águila encendida no se va enseguida: cerrala por atrás.

**Voz:** el legado de cada legión: **Arbogast** en la I, **Vasilescu** en la V, **Aydın** en la XII. Más corta cuanto más famosa: la recién llegada pide órdenes, la Famosa informa.

| Clave | Frases |
|---|---|
| `arranca` | «Marchamos con el águila adelante.» M |
| `gesto` (plantar) | «¡Formen la tortuga!» M · «Cerramos filas.» S |
| acampar | «Donde paran, levantan una ciudad.» S |
| `mover` | «Ave, Imperator.» M, la que todavía obedece sin chistar · «Agua para cuatro días. Del enemigo, solamente huellas.» M, la Veterana |
| `propio` (la Famosa) | «Aydın no firma la retirada.» N, con el legado de esa legión |
| darle la tierra | «La V tiene su tierra.» N |
| `ayudar` (se repone) | «Faltan vendas y sobran estandartes.» M |
| `plata`, sin comida | «Roma come catorce mil toneladas de trigo por día.» M |
| `mal`, muere una legión | «Se perdió el águila de la I.» N |
| `pueblo` | «Un pueblo más en el camino.» S |
| `victoria` | «Roma no se pide. Se toma.» M |
| `derrota` | «Ustedes me hicieron. Ustedes me pueden deshacer.» M |

**Sale:** «Ajusten las sandalias», «Se llenan las ánforas», «Mejor bronce, mejor filo»: son legiones del 2100, no una película. «Rompemos filas», que ya no es una orden.

### ZAL · Albión
**Tarjeta**
1. Los obreros se te trepan al tanque, lo paran y lo rompen a martillazos.
2. Con los pedazos arman uno propio, y los que lo armaron se suben a manejarlo: ésos ya no cosechan. Si se lo rompen, saltan con el martillo en la mano.
3. Con gente a pie y fusil, nunca con un tanque solo. Barré a los que saltan y pasale por encima a los restos.

**Voz:** la cuadrilla, sin jefe: contesta el que está más cerca. Humor de taller. Al grupo que va con la orden de martillar se le dice **Brigada del Martillo** (M).

| Clave | Frases |
|---|---|
| `arranca` | «Traigan martillos. No traigan fuego: los edificios son nuestros.» M |
| `gesto` (martillo) | «A martillazos con ese.» S |
| faltan trepados | «Dos arriba y falta uno.» N |
| `propio` (armar) | «Remachado y listo.» S |
| rearmar | «Ése lo rearmamos.» N |
| le rompen la máquina | «Saltaron los tres.» N |
| `elige` | «Con vos, compañera.» S |
| `sintrabajo` | «Dos tazas por día. ¿Quién se tomó la mía?» N: el té está racionado, lo dice el mod |
| `perdida` | «Queda un gancho vacío.» S |
| `mal`, nadie cosecha | «No quedó nadie en los campos.» N |
| `victoria` | «Ninguna máquina decide por una persona.» M |
| `derrota` | «Dios salve a lo que quede.» M |

**Sale:** todo lo de vapor y caldera («Sube el vapor», «La Brigada, con presión llena», «Sube la presión», «Prendan la caldera», «Se apagó la caldera», «Hacé lugar en la caldera»), y «Gente de taller y caldera» en `quienes`: son la otra Albión del mod, la de la reina. «¿Quién trajo té?» se cambia por la de arriba. «Fusil y delantal», porque no hay fusileros. `quienes` nuevo: «Gente de taller. Las máquinas, sí; pero con uno de ellos adentro.» N

### NAS · el Reino Celeste
**Tarjeta**
1. Sus templos guardan luz y la apuntan con espejos, todos a un mismo lugar.
2. En el campo, la luz rinde más. A un pueblo vacío lo hace tuyo, que la tropa no los toma; a los tuyos los cura, y al enemigo lo deja ciego. Si la gastás hasta el fondo, quedás 20 segundos a oscuras.
3. Salí del redondel apenas te encandila, rompele los templos y entrá cuando se queda sin luz.

**Voz:** los sacerdotes de los templos, que son ingenieros: miden, cuentan y avisan. El que lleva la cuenta, el quipucamayoc Atoc Yupanqui.

| Clave | Frases |
|---|---|
| `arranca` | «Que el Sol nos vea.» M |
| `gesto` (alumbrar) | «El Sol no pide permiso.» S |
| se llenó | «La luz se puede guardar.» M |
| `propio` (cegar) | «Ese no llega al mediodía.» S · «Se le apagó el día.» S |
| atacan el Templo de la altura | «Que suban.» M · «El que sube, pelea contra la altura.» M («La montaña pelea con nosotros» ya la dice el Coloso) |
| `sale`, naves | «¡Desde el cielo, como el cóndor!» M |
| le rompen un Templo | «Cayó el Templo del Lago.» M, y así con los otros cuatro |
| `mal` (Sol Hambriento) | «Templos vacíos. Veinte segundos a oscuras.» N. En la pantalla, para los dos: «Los sacerdotes hablan de castigo.» M |
| vuelve la luz | «El Sol va a volver a salir.» M |
| `perdido` | «Se apagó un pueblo.» S |
| `victoria` | «El Sol no cede nada.» M |
| `derrota` | «Mi padre contaba papas.» M |

**Sale:** nada (la frase del castigo pasó a la pantalla porque los que hablan por radio son justamente los sacerdotes). «Rumi Ñahui», si cambian los apodos.

### SHD · el Directorio
**Tarjeta**
1. Dibuja canales y todo viaja por el agua.
2. Llevás el agua al metal, a un cuartel y a un pueblo: con los tres corriendo hay Armonía y todo va más rápido. Si te invaden, abrís la compuerta: ellos quedan en el barro y vos perdés el arroz.
3. Dos soldados parados arriba del canal, cerca de su base. Con secarle el pueblo, que es lo que está más lejos, se le va la Armonía.

**Voz:** la Dirección de Caudales, en avisos numerados. Nunca grita: «ajuste», «mantenimiento», «interrupción». Lo que tarda algo lo cuenta en sellos: cada decisión necesita cuarenta.

| Clave | Frases |
|---|---|
| `arranca` | «Ajuste aprobado.» M |
| `gesto` (cavar) | «Cauce trazado.» S · «Cada cosa en su cauce.» S |
| cavando · termina | «Sello 12 de 40.» N · «Obra autorizada. Sello 40 de 40.» N |
| Armonía | «El sistema zumba.» M · «Cuando los ríos obedecen, el Cielo calla.» M |
| `mal` (Desborde) | «Se secó una unidad.» S |
| destapar | «Voy a sellar la fuga.» S |
| `propio` (compuerta) | «Abran las compuertas.» M · «El arroz también se ahoga.» M |
| `pueblo` | «Pueblo conectado al canal.» S |
| `perdido` | «Por mantenimiento, se interrumpe el agua.» M |
| `victoria` | «Nadie en Wuhan lo notó. Ese es nuestro trabajo.» M |
| `derrota` | «¿Y quién decide cuándo hace falta?» M |

**Sale:** `automata: true` y «Autómatas de jade que piensan como el agua», porque en el mod sus soldados son gente. «Decide el agua. El agua la decido yo.» es de una generala con nombre: no va en boca de una oficina. `quienes` nuevo: «Ingenieros que manejan el agua, y con el agua todo lo demás.» N

### APF · la Federación
**Tarjeta**
1. No tiene base: tiene un montón de aldeas.
2. Fundás aldeas, elegís qué hace cada una y las llamás por radio. Votan, y las que dicen que sí salen corriendo para llegar todas juntas.
3. Una aldea por vez, empezando por la que hace los tanques. La que está bajo fuego no manda a nadie, y las que mandaron quedan solas.

**Voz:** una radio distinta por aldea, cada una con otra persona al micrófono. Es la única facción donde nunca contesta dos veces seguidas la misma voz.

| Clave | Frases |
|---|---|
| `arranca` | «Nadie se salva solo.» M |
| `propio` (fundar) | «Donde se levanta un consejo, se levantan todos.» M · «Aldea nueva. Turnos en la pared.» N |
| `gesto` (Radio) | «Cinco aldeas dicen que sí.» N |
| la que dice que no | «Acá nos están tirando. No podemos ir.» N |
| llegan | «Adelante, juntos.» M · «Hacé lugar, que somos varios.» S |
| `pueblo` | «Vamos juntos.» S |
| cae una aldea | «Se calló una radio.» N |
| atacan una aldea | «El calor que mata a los invasores para nosotros es casa.» M · «Evacuar el consejo.» M |
| `mal`, todos lejos | «No quedó nadie en casa.» N |
| `perdido` | «Vamos a volver a preguntar.» M |
| `victoria` | «Soy porque somos.» M |
| `derrota` | «Volveremos. El baobab sigue ahí.» S |

**Sale:** todo lo de barro y tambor: «Traigan barro y paja», «Barro seco, puerta abierta», «Pisen fuerte ese barro», «¡Suena el tambor, a los muros!», «El fuego ya está prendido». Construyen con chapa, paneles y antenas.

### HSN · Alta Mar
**Tarjeta**
1. Vive de llevar carga y de cobrarte el paso.
2. Trazás rutas: cuanto más largas, más dan y más fácil es que te las roben. Y anclás barcazas en los pasos para que el otro pague al entrar. No tomás pueblos: comerciás.
3. Asaltale los cargueros a mitad de camino, que lo que llevan te lo quedás vos. Y rompele las aduanas que estén solas.

**Voz:** los capitanes de puerto y el que anota en el **Libro de Fletes**. Comerciantes con cañones, no piratas.

| Clave | Frases |
|---|---|
| `arranca` | «No tenemos frontera: tenemos una ruta. Y cobramos el paso.» M |
| `gesto` (ruta) | «Suelten amarras.» S |
| ancla | «Anclados acá.» S |
| `propio` (aduana) | «Casillas nuevas, los mismos precios.» M |
| cobra | «Entró un tanque. Sesenta.» N |
| `obreros`, asaltan un carguero | «Nos asaltan en la mitad.» N · si lo rompen, «Estaba asegurado.» N |
| `atacar` | «Todos pagan. Con gusto.» M |
| leva | «Levamos.» N |
| `mal`, pierde una aduana | «Perdimos una casilla.» N · «Salvar los libros contables.» M |
| `perdido`, un pueblo que era puerto | «Un puerto menos.» S |
| `victoria` | «Cada barco que pasa, paga.» M |
| `derrota` | «El mar se acuerda de las deudas.» M |

**Aviso al que cruza, en la pantalla:** «Peaje: 134». **Sale:** «Al abordaje» y «Ron para todos»: mercantes. «Marinos de la red y del peaje» en `quienes` queda.

## 10.6 Lo que no se dice en ninguna

- **TFI** y **EPI**: nadie sabe qué quieren decir, tampoco en el mod. No se usan ni se les inventa un significado.
- **«El que no paga no pasa»** y **«Pagar o hundirse»** (Alta Mar): son del mod, pero en este juego el que no paga pasa igual.
- **«Puerto Libre»** para el Centro de Alta Mar: en el mod es la política contraria, la de no cobrar.
- **«Mandato del Cielo»** por la Armonía; y **«Producción»** y **«Orden»** en la pantalla del Directorio, donde dice metal y cuartel.
- **Reina, vapor, Pompa, Sincronía y red de mentes** en Albión: son sus otros dos caminos.
- **Diezmo** por el peaje: es otra cosa. **Tambor**, **tribu** y **choza** en la Federación.
- **El Sol se mueve**, como si fuera el de verdad: se mueven los espejos.
- Alturas del Mecha, años y cantidades que el mod dé de dos maneras.
- Marcas o personas de verdad, y personajes nuevos: los que hablan son los de arriba, o nadie.
