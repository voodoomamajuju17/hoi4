# Las diez facciones, para programar

Es el cierre de `DISENO.md` después de dos revisiones. **Si algo de acá no coincide con `DISENO.md`, vale esto.** El porqué del lore está en `LORE.md`; la versión para mostrar, en `../index.html`.

**Qué está probado y qué no.** Nada de esto corrió en el juego. Los números de crecer y de pelear salen de cuentas de papel (sin caminos, edificios ni pantalla) que están en `papel/`: `crecer.py`, `etapas.py`, `pelea.mjs`, `segunda.mjs`, `monte.mjs` y `cuarta.mjs`; corren en segundos. Sirven para no arrancar con un disparate. Donde un número no salió ni de ahí, dice **a ojo**.

**Cuándo.** Después de cerrar la economía nueva y de juntar los tres árboles que hoy están separados (`cosecha/rts`, `arbol/facciones/rts` y `arbol/repite/rts`): los tres tocan los mismos archivos.

**Cómo leer los números.** `c` comida, `h` chatarra, `l` litio. Las distancias van de centro a centro salvo que diga «del borde». «Obrero trabajando» son segundos de una persona; cada una de más suma la mitad, como hoy. Lo que una hoja no nombra queda como en `tablas.js`.

Índice: 1 Reglas de las diez · 2 Ganchos · 3 Pueblos · 4 Las hojas (EFE, ASC, FCU, ZJP, NRE, ZAL, NAS, SHD, APF, HSN) · 5 Cuánto tiene que juntar cada una · 6 Objeciones generales · 7 Orden · 8 Metas · 9 Para más adelante

---

# 1. Reglas iguales para las diez

Valen sólo en el modo con facciones. Con la ley común el juego queda como hoy, hasta la última cifra.

| Regla | Número | Qué arregla |
|---|---|---|
| **Tregua** | Hasta 2:30 nadie le saca vida a nadie. Se puede salir, construir y acomodarse. Contador arriba | Roma llegaba armada a la 1:49, Albión antes de los 2:00, la Unión a los 2:36 con quince |
| **Círculo de casa** | A menos de **110 m** del punto donde arrancó el rival (`P.mapa.bases[1-b]`, fijo aunque pierda el Centro) no se contrata, acampa, funda, cava ni construye. Pintado en el suelo. Única excepción: el monte del Imperio, hasta 60 m | Tropa, campamentos y torres que aparecían en la puerta |
| **Pueblos** | Nadie los toma antes de 2:30 (`PUEBLO.abre`, como hoy). El recién tomado arranca con **40 %** de la vida, 720, y se arregla con el tiempo como hoy | El que lo tocaba primero se lo quedaba hasta los tanques |
| **Sin sorpresa** | Al que recibió un tiro hace menos de 7 s su dueño no lo puede despedir. Lo que vence solo (una deuda, quedarse sin plata) sí se lo lleva | Negarle los restos o la deuda al otro apretando un botón |
| **Rendirse** | La computadora se rinde comparando `ley.pesa`, no sólo lo que lleva arma | La Unión sin tropa pero con plata, y Albión con puros obreros, se rendían ganando |
| **Bestia** | La común, con el modelo de cada una. Las reglas propias de bestia van después, junto con las superarmas | Sale a los 24:48: diez reglas para los últimos cinco minutos |
| **La tecla** | **W** y un botón grande fijo, el mismo lugar en las diez | En el celular el botón es la única manera |

**La base que avanza es de Roma y de Pueblos.** El Imperio al lado del monte levanta sólo el Cuartel. A la Unión los edificios le caen sólo cerca de un Centro o de un pueblo suyo.

---

# 2. Ganchos: lo que se hace una vez

Rutas desde `rts/src/`. Los renglones son de `cosecha/rts` y se van a correr al juntar los árboles.

| # | Gancho | Dónde | Exacto |
|---|---|---|---|
| 1 | **La ley** | `nucleo/propio/comun.js`, `XXX.js`, `index.js` | `COMUN` escribe lo que el juego hace hoy. Cada facción es `Object.freeze({ ...COMUN, lo suyo })`. El constructor de `partida.js` arma `P.ley = [ley0, ley1]` con `P.bandos[b].fac`. El núcleo llama a `P.ley[b].algo()` y **nunca pregunta la sigla** |
| 2 | **El estado** | `partida.js` | `P.propio = [{}, {}]`, sólo números, listas y mapas; nunca funciones, que la repetición las tira al copiar. Y tres arreglos por unidad que `_nueva` (67) pone en cero: `marca` (apagada, legión, oficio, contratado, prestado), `vence` (hora) y `lazo` (a quién está atado) |
| 3 | **Huella** | `partida.js:273` | Entran los tres arreglos y un recorrido de `P.propio` entero, sea lo que sea que tenga. En la cola va el número de tipo, no la primera letra: «bar» y «bes» darían igual |
| 4 | **Tres efectos** | `marcha.js` (`anda`, `revisa`), `combate.js` (`busca`, `apunta`, `defiende`), `economia.js:59` | `freno` (por cuánto se multiplica el paso; 0 es clavada), `mudo` (no tira ni produce), `visto` (desde cuántos metros se le puede tirar; `Infinity` si no hay nada). Se rehacen cada 4 pasos con `ley.pisa(P, b)` de los dos bandos. Con `freno` 0 no decide ni trabaja. **Es el que más paga: lo usan ocho de las diez** |
| 5 | **Una orden para todas** | `ordenes.js` (`HACE`:38, `puede`:11) | `{ q:'propio', v, ids, x, z, x2, z2, blanco, k, n }` → `ley.hace[v]` y `ley.puede[v]`. Metros redondeados al cuarto. Un arrastre manda **una** orden, al soltar. Adentro de una orden de la persona se llama a `P._tropa`, nunca a `P.orden`: si no, la repetición la graba dos veces |
| 6 | **Qué tiene y qué sale** | `economia.js` 27, 33, 37, 44, 69; `edificios.js` 31, 52 | `ley.tiene(k)`, `etapa(k)`, `cuesta(P,b,k)`, `tarda(k)`, `sale(P,e,k)`, `donde(P,b,k,x,z)` (vacío o el motivo), `cupo(P,b)` → `{ usa, hay, max }`. `nace` tiene que poder sacar varios de un encargo |
| 7 | **Juntar** | `obreros.js` 23, 28, 45, 121-141, 184, 195 | `sirve(c)`, `rinde(P,b,c)`, `gasta(P,b,c)`, `entra(k,n)`, `baja(P,b,c,i)`, `miedo`, `socorro(P,b)` |
| 8 | **Faena propia** | `obreros.js:117` | Oficio **4** → `ley.faena(P, i)`: plantar, cavar, martillar, armar, hablar |
| 9 | **Banderas de tipo** | `datos.js` y unas veinte comparaciones a mano | `casa` (con una en pie no se pierde; saca obreros; habilita al lado), `baja` (se descarga), `pisa` (no cierra el paso), `campo` (al terminarla deja uno). Tipos nuevos **después de `bes`**, para no correr los números: `age`, `car`, `bar`, `arp`; edificios `monte`, `campamento`, `espejo`, `andamio`, `aldea` |
| 10 | **Pueblos** | `pueblos.js:10` | `ley.toma` (tabla de la parte 3), `rendido(P,b,p)`, `da(P,b,p)`, `pueblos(P,b)`. Si dos suman a la vez, no avanza ninguno. Una sola ayuda para «¿el dueño tiene a alguien con arma a 24 m?» |
| 11 | **Cura y golpe** | `economia.js:89`, `combate.js:111` | `ley.cura(P,b,i)` por segundo; `ley.golpe(P,e,v,x0,z0,arma)`. El proyectil guarda de dónde salió: dos arreglos más, que también van a la huella |
| 12 | **Momentos** | `partida.js` | `ley.arranca`, `paso` (cada 4), `segundo`, `cayo(P,id,por)` a **las dos** leyes. `P.saca(i)`: se va sin contar como baja, con el evento marcado `propio:true` |
| 13 | **Computadora** | `estratega.js` | `pon()` ignora lo que `ley.tiene` niega (si no, junta plata para una Fábrica que nunca va a tener). La guerra deja de colgar de `hay.cuartel` (217, 227). Ejército es «lo que tiene arma y no es `SIN_PELEA`». `ley.ia.manera` corrige mezcla, reparto y obreros. `ley.ia.gesto(E)`, una vez por segundo, usa el verbo **por `P.orden`**, y se puede apagar |
| 14 | **Jugar contra cada una** | `estratega.js` | Cada facción se describe: `ley.pesa(P,i)` (cuánto vale ahora), `ley.flanco(P,b)` (blancos flojos con su valor) y `ley.trato = { puntas, abierto, congente, esperaHasta, noEntrar }`. Así no hay noventa casos |
| 15 | **Entrar por dos lados** | `estratega.js` | La maniobra que hoy no sabe. Parte el grueso en dos de valor parecido, los manda a dos puntos a 60 m del blanco con 90 a 150 grados entre medio, espera a que lleguen los dos (tolera 3 s) y entran juntos. La usa si `trato.puntas` es 2 |
| 16 | **Pantalla** | `mando/entrada.js`, `hud.js:43`, `razones.js`, `guia.js:11` | Un modo `propio` con tres formas: `ya`, `punto`, `linea`. El fantasma y el «no se puede» salen de `P.puede`. Nombre, dibujo y ayuda del verbo en `src/facciones/XXX.js`; lo que se pinta en el campo, en `src/vista/propio/XXX.js`. `TALLE` (`vista/marcas.js:17`) y `SIN_PELEA` (`mando/seleccion.js:9`) van por tipo y fallan calladas: ahí entran `age` y `car` |
| 17 | **Repetición** | `nucleo/repeticion.js` | `propio` entra en `LLEVA`, y sus claves nuevas (`v`, `x2`, `z2`) en `SIRVE` y `DICE`. Mientras tanto anda igual: lo desconocido va entero, en palabras. La computadora no se graba: su gesto sale sólo del estado y de `P.azar` |

**Reglas de la casa para `nucleo/propio`**: cuentas con `cuentas.js`, nada de `Math.sin`, `hypot`, `**` ni reloj, y las listas siempre en el mismo orden. Los lugares vacíos de `P.campos` se vuelven a usar: hoy no se sacan nunca y con el monte crecería sin parar.

**Descartado:** la «ficha por bando» (tocaba casi todo el núcleo; alcanza con precio, tiempo y etapa por ley) y el monte y el campamento como «campos con dueño» (no se les podía tirar; son edificios que se pisan, como la Huerta).

**Los ganchos están bien cuando:**
1. Con la ley común en los dos bandos, 20 semillas de 30 minutos dan la **misma huella** que antes de tocar nada (la vieja, sin los campos nuevos).
2. Un archivo de pruebas igual para las diez: misma semilla dos veces, misma huella; grabar, repetir y volver a la mitad, misma huella; todos los verbos usados por `P.orden` al menos una vez.
3. Paso medio abajo de 6 ms con esa facción en los dos bandos.
4. Con la ley común de los dos lados, la computadora que sabe entrar por dos lados no pierde con la de hoy: 50 % o más en 40 partidas.

---

# 3. Pueblos: una función y una tabla

`ley.toma = { quien, cuantos, radio, seg, ajeno }`. Lo que las separa no es cómo se llena la barra sino **qué les da**. Los pueblos no le tiran al que firma, habla o carga.

| | Vacío: quién y cuánto | Ajeno, si el dueño no tiene a nadie armado a 24 m | Rendido a tiros queda | Qué da |
|---|---|---|---|---|
| **EFE** | 3 montes crecidos a menos de 30 m | No: primero a tiros | Vacío | **Nada, a nadie**. Cuenta para ganar y sigue siendo puerto |
| **ASC** | 1 robot prendido, 15 s | No: a tiros | Suyo | **3 de Cómputo** |
| **FCU** | El Agente, 10 s y 200, +150 por cada uno que ya tenga | El Agente, 20 s y 500 más | Vacío | 30 por minuto |
| **ZJP** | 1 a pie, 15 s | No: a tiros | Suyo | 30 por minuto, y le paga a Akabane |
| **NRE** | Una legión acampada a 24 m, 15 s | La legión, 40 s | Vacío | Solo, nada; **una legión acampada al lado come sin pelar la tierra** |
| **ZAL** | 8 obreros, 15 s | No: a tiros | Vacío | 30 por minuto, y ahí **se arma** como al lado de unos fierros |
| **NAS** | El Sol quieto encima, 20 s, sin nadie armado al lado | No: a tiros | Vacío | 30 por minuto, y **hace de Espejo** (130 m) |
| **SHD** | El agua a tocarlo, 15 s | No: a tiros | Vacío | 30 por minuto **mientras le llegue**; aguanta 60 s seco |
| **APF** | 1 hablando, 20 s | 2 hablando, 40 s | Vacío | 30 por minuto, y **2 obreros** la primera vez que ese pueblo se suma |
| **HSN** | No toma | No toma | Vacío | **Es puerto**: ahí cobra y ahí arregla los barcos |

---

# 4. Las diez hojas

Todas las hojas tienen el mismo orden: la frase, las reglas, lo que se toca del núcleo, la computadora, la pantalla, el dibujo, cómo se sabe que está bien, qué objetaron y cómo quedó, y el lore. **Tornillo** es el único número que se mueve para emparejarla en los 45 cruces.

`MEZCLA` y `REPARTO` son las dos tablas de `estratega.js` (39 y 41). Los valores que doy para cada una son a ojo.

---

## EFE · Imperio — empujar el monte

> «Planta un bosque que se te viene encima, y mientras están entre los árboles no les podés tirar de lejos.»

**Qué se toca.** W y un clic en el campo: para ahí crece el monte. No se dibuja nada: se elige el rumbo y avanza solo.

**Reglas**
1. **Arranca** con 6 obreros, los 660 de siempre (como la común) y **4 montes crecidos**: dos hacia el pueblo propio (a 26 y a 44 m del Centro) y dos del lado de los fierros. Si un lugar está tapado, el libre más cercano.
2. **Monte**: edificio que se pisa, cuadrado de 12 m, vida **350**. Tres estados: plantín, a medias y crecido. Va a menos de 24 m de otro **crecido**, o a menos de 24 m del borde de un Centro propio. No va encima de campos, edificios ni canales, ni a menos de 60 m del arranque ajeno. Hasta 30, contando plantines.
3. **Rumbo** (W): el obrero libre o talador más cercano al borde, o los que tengas elegidos (hasta 4), quedan de **cuadrilla**. Cada plantín sale 30 c y 12 s de trabajo, y crece solo en 45 s. La cuadrilla planta siempre en el lugar permitido más cercano al punto, hasta quedar a menos de 14 m; ahí vuelve a talar. Hasta 3 rumbos a la vez. Sin comida, espera sin perder el rumbo.
4. **Talar**: un monte crecido es un campo de 400 h con 3 puestos. Al gastarse vuelve a plantín y **brota solo, gratis**, en 45 s. Mientras tanto no tapa. **No junta de los fierros ni de las Ruinas**; trigal, Huertas y litio, como todos.
5. **A cubierto**: al que está adentro de un monte crecido sólo le tiran desde menos de **6 m**. El ajeno camina ahí a la mitad. Los edificios nunca quedan tapados. La explosión lastima igual si el tiro cae cerca.
6. **Bioacero** son los montes crecidos en pie. Con **5** se tapa la gente a pie; con **10**, también los vehículos, pero **sólo quietos** (2 s parados); con **15**, el que sale sigue tapado 6 s.
7. Entre los árboles **no se cierran filas** (Roma) y los tanques propios pisan gente como afuera.
8. Al lado de un monte crecido (24 m) se levanta el **Cuartel** y nada más. Depósito, Nido y Cañón, cerca de un Centro o de un pueblo, como todos.
9. Se cura adentro del monte (1,5 % por segundo tras 7 s de calma) y **no** al lado del Centro.
10. Un vehículo ajeno que pasa por un plantín lo rompe. Un monte aislado de los demás sigue vivo.
11. **No tiene Artillería.**

**Núcleo.** `arranca`; `hace.rumbo` `{x,z,ids}`; `faena` = plantar; `paso` = crece, rebrota y niveles; `pisa` = `visto` 6 para el propio, `freno` .5 para el ajeno; `sirve` niega fierros y ruinas; `donde`, `cura`, `toma`. `P.propio[b] = { rumbos:[{x,z,ids}], nivel, sale:[] }`. Tipo `monte` con `pisa` y `campo`.

**La computadora.** *Para jugarla:* un rumbo siempre abierto hacia el pueblo que quiere, y desde los 6:00 un segundo; el ejército espera en el monte más adelantado y **recula 10 m hacia adentro** cuando lo tienen a menos de 9; no persigue afuera. `MEZCLA` sin `art`, y ese peso al `tan`. *Contra ella:* `pesa` × 1,25 al que está adentro; `flanco` = plantines (30) y monte del borde (120); `noEntrar` si el que está tapado vale más de 0,8 de lo propio y no hay Artillería.

**Pantalla.** Al apretar W, el campo muestra hasta dónde llega el rumbo y en cuánto (`llega en 2:10`). Contador de montes con marcas en 5, 10 y 15. Cartelito de hoja sobre cada unidad tapada, **para los dos bandos**, y aviso a los dos al pasar 5, 10 y 15 («El monte ya tapa a los tanques»). Avisos: «Pueblo desalojado», «Ahí no llega: queda muy cerca de su base».

**Dibujo.** Monte en tres tamaños con las plantas de `vista/campo/plantas.js`, todos en pocas llamadas. Garitas en el borde y cuadrillas con capataz: es una dictadura y se tiene que ver.

**Está bien cuando**
- A los 5:00 hay entre 8 y 11 montes; el primer pueblo cae entre 5:00 y 6:30.
- 8 fusileros adentro que reculan empatan con 11 (papel: ganan a 11, pierden con 12); quietos, con 9 o 10.
- Con el rumbo apagado se queda en 4 montes, no tapa a nadie y gana menos del 35 %.

**Tornillo:** la chatarra por monte, 400 (de 300 a 500).

**Qué objetaron y cómo quedó**
- *Depósitos como torres pegadas al monte* → el monte habilita sólo el Cuartel.
- *Dos tanques tapados que reculan no pierden nunca* → los vehículos se tapan sólo quietos. En papel, dos tanques quietos empatan con 8 Antitanques y pierden con 10 o con 3 tanques.
- *Entre 1:00 y 9:00 no hay cómo romperlo* → de 500 a 350 de vida: 10 fusileros lo voltean en 18 s, un tanque en 18, la Artillería en 3 tiros.
- *Plantar sesenta veces cansa* → la cuadrilla planta y el monte rebrota solo; la persona elige rumbos.
- *Es una Huerta de metal* → el quinto monte no viene regalado, y con cuatro no tapa: sin empujar no hay facción.
- *Es la misma idea que el canal* → acá no se dibuja, crece solo, vive aunque lo corten y no lleva nada.
- *A 8 m rendía poco* (lo encontré yo): quietos, 8 contra 9 perdían. A 6 m y a media marcha, ganan.

**Lore.** *Escrito:* el Bioacero y sus 5/10/15, la reforestación obligatoria, la Guardia Verde que cuida los árboles «como si fuera una frontera», el vivero. *Inventado:* que el Bioacero sean montes en pie, que tapen, el pueblo desalojado y que no tenga Artillería. **Tono:** los avisos son órdenes secas; nada de épica verde.

---

## ASC · Comuna — prender y apagar

> «Tiene más robots de los que puede prender: apaga a los que cosechan y prende a los que pelean.»

**Qué se toca.** Un grupo elegido y W: se apaga al instante; se prende en 2 s. Dos botones grandes, siempre a mano: **Todo a la guerra** y **Todo al trabajo**.

**Reglas**
1. **No come.** Todo lo que pide comida lo paga en chatarra al 85 %: obrero 43, Fusilero 53, Antitanque 91, Explorador 133, Tanque 419 h y 160 l, Artillería 271 h y 120 l. Villa, Ciudad y Meganación, igual.
2. **Cómputo**: el Centro da 10 (el segundo, 4), cada pueblo 3, y cada **Datacenter** 6 (120 h, 22 s, 900 de vida; reemplaza a la Vivienda). **Tope de Datacenters por etapa: 1, 3, 4 y 6.** Da para prender unos 19 a los 5:00, 34 a los 10:00, 40 a los 15:00 y 52 a los 24:00 (con uno o dos pueblos), contra 21, 37, 47 y 63 de gente en la economía común.
3. **Prendida** gasta su lugar de siempre (1, 2, 3 u 8). **Apagada** gasta cero: no anda, no junta, no tira, y le pegan igual. En total puede tener una vez y media lo que puede prender.
4. La que sale sin lugar nace apagada. Prender tropa sin lugar **apaga sola a los obreros más lejanos** a ella, los que hagan falta. Todo al trabajo hace lo contrario.
5. **Descansar es recargar**: apagada recupera 2 % por segundo tras 7 s sin tiros, esté donde esté. No se cura de otra manera.
6. Si le rompen Datacenters o pierde un pueblo y queda pasada, **se traban todas juntas** 1 s de cada 3, hasta que apague.
7. **Desguace** en lugar de la Huerta: 50 h, da 300 h, 3 puestos, se rehace solo por 50.
8. Los obreros no se asustan ni se esconden: no tiene campana.
9. Arranca con 6 obreros y 560 h. No junta comida.

**Núcleo.** `cuesta`, `entra`, `sirve` (niega trigal), `cupo`, `miedo:false`, `cura`, `da`, `socorro` (43 h). `marca` 1 = apagada → `freno` 0 y `mudo`. La trabada es un solo reloj: `P.n % 60 < 20`. `hace.luz` `{ids,n}` y `hace.todos` `{k}`. `P.propio[b] = { prende:[ids con hora] }`.

**La computadora.** *Para jugarla:* una vez por segundo prende la tropa más cercana hasta valer 1,2 veces lo que viene, y apaga a los obreros más lejanos; no cambia de idea antes de 6 s. **No prende por menos de 300 de valor ni por algo que no tira.** `REPARTO` con `c` 0 y esa parte pasada a `h`. *Contra ella:* `pesa` **entera** la apagada mientras le quepa en el Cómputo, y 0 la que sobra; `flanco` = Datacenters (200 cada uno); `puntas` 2.

**Pantalla.** La barra de Cómputo ocupa el lugar de la gente: prendidos, apagados y lugar; roja si está pasada. Al tocar «Todo a la guerra» dice antes cuántos obreros apaga y cuánto deja de entrar por minuto. La caja elige también a los apagados.

**Dibujo.** Ojo apagado y cuerpo caído (un dato por unidad en el material), chispazo parejo cuando se traban y el Datacenter sobre la Vivienda. Es lo que mejor se lee en gris y lo más barato.

**Está bien cuando**
- Entre 2:00 y 25:00 hay siempre **al menos un 10 % de sus robots apagados**. Si no, el límite no aprieta y hay que bajar el tope.
- Volarle dos Datacenters en una pelea pareja le da vuelta el resultado en más de la mitad de los casos.
- Un explorador ajeno que pasea no le mueve la economía más de 3 %.

**Tornillo:** el Cómputo de cada Datacenter, 6 (de 5 a 7).

**Qué objetaron y cómo quedó**
- *Es una skin: se podía no apagar nunca nada* → el tope por etapa. Es el cambio más importante de todo el cierre: siempre tiene más robots que nadie y siempre hay algunos dormidos.
- *No tiene dónde juntar* → Desguace. No toqué los puestos de los fierros de casa: la otra propuesta (18 puestos) los agotaba el doble de rápido.
- *Parece la mitad y te hace entrar* → la dormida se cuenta entera.
- *Dos exploradores la obligan a apagar obreros* → no prende por menos de 300 ni por lo que no tira.
- *Prender de a uno aburre* → prender tropa ya apaga obreros solo, y están los dos botones.

**Lore.** *Escrito:* capacidad, consumo y castigo por pasarse, el único circuito cerrado del canon; «De cada unidad, su cómputo», «Descansar es recargar», todas tartamudeando a la vez. *Inventado:* apagar a mano, que no coma, el tope por etapa y el Desguace (parecido a la recuperación de máquinas que hay de segunda mano). No se dice quién manda: el mod lo deja abierto.

---

## FCU · Unión — contratar y despedir

> «No tiene ejército: manda a uno en auto, y donde frena le caen soldados. Cuando ganó, los echa para no pagarles.»

**Qué se toca.** W y clic cerca de un **Agente**: se firma y a los 6 s caen. Terminada la pelea, Despedir.

**Reglas**
1. **Una sola caja, Plata.** Comida, chatarra y litio entran uno a uno y todo cuesta la suma. Arranca con 4 obreros y 800.
2. **Los edificios caen hechos** en 10 s, un 25 % más caros, cerca de un Centro o de un pueblo propio. No tiene Cuartel, Fábrica ni Pista.
3. **Agente** (`age`): 80, sale del Centro en 20 s, 10 m/s, 270 de vida, sin arma, un lugar. Hasta dos.
4. **Contratar**, desde 2:30: a menos de 25 m de un Agente o de un Centro propio. En un pueblo propio, sólo si el Agente está ahí. **Una tanda cada 15 s para todo el bando**, aunque haya dos Agentes: 2 a pie en Campamento; 5 a pie o un vehículo desde Villa. Respeta etapa y cupo. Nunca adentro del círculo de casa ajeno. La sombra se ve 6 s antes, para los dos.
5. Tanque, Artillería y Nave piden el **Arsenal** en pie (275): el primer tanque cae entre 6:30 y 7:00, no a los 5:40.
6. **Firma**, 60 % del precio; **sueldo**, 10 % del precio por minuto. Despedir lo corta. **Sin plata, a los 10 s se van todos juntos**, aunque estén peleando.
7. No se despide a quien recibió un tiro hace menos de 7 s. Tilde **despedir al terminar**, prendida de fábrica: se van solos tras 25 s sin enemigos a 120 m.
8. **La caja se ve**, también para el rival. Bóveda (Depósito) rota: el que la rompió se lleva un quinto de la caja, hasta 500.
9. La tropa no se cura: al herido se lo despide.

**Núcleo.** `entra` pasa todo a `h` y `cuesta` devuelve la suma en `h`: caja, pagos y botones andan sin tocarlos. `hace.firma` `{k,n,x,z}`, `hace.echa` `{ids}`, `hace.baja` `{k,x,z}`, `hace.compra` `{blanco,ids}`. `P.propio[b] = { envios:[{k,n,x,z,hora}], tanda:hora, quiebra:hora, tilde:1 }`. `marca` = contratado. `segundo` cobra; `cayo` reparte la Bóveda; se van con `P.saca`. `cura` 0.

**La computadora.** *Para jugarla:* guarda dos minutos de sueldo del ejército que quiere (esa plata no la gasta `paga()`), lleva al Agente 25 m detrás del choque, contrata al ver enemigo a 60 m y deja la tilde puesta. Compra el pueblo que se paga antes de 12 minutos; los demás, sólo si con eso llega a cinco. *Contra ella:* `pesa` suma la caja partida por 0,7, hasta dos tandas; `flanco` = Agente (400) y Bóveda; ataca con la caja ajena abajo de 150.

**Pantalla.** Tarjetas con firma y sueldo por separado. Arriba, la caja propia, cuánto se va por minuto y la caja del rival. Botón para ir al Agente. Reloj de 15 s sobre la W. Si faltan 20 s para quedarse sin plata, aviso rojo: «Se van todos en 20 segundos».

**Dibujo.** Agente: un autito limpio sobre el Explorador, sin arma ni logotipos. Paracaídas y polvo, que sirven para tropa y edificios.

**Está bien cuando**
- El primer tanque cae entre 6:30 y 7:15.
- Con 800 de caja y sin ingresos no puede tener más de 1.100 de tropa a la vez.
- Pasa más de la mitad de la partida con menos de 300 de tropa en el campo, y **no se rinde** por eso.
- En partidas largas no gana por cinco pueblos más de una de cada cinco veces.

**Tornillo:** el sueldo, 10 % (de 7 a 14).

**Qué objetaron y cómo quedó**
- *Quince fusileros en la puerta a los 2:36* → tregua, círculo de casa, tandas de 2 y una tanda por bando.
- *Quedarse sin plata convenía* → se van todos juntos a los 10 s.
- *Tanque a los 5:40 por 360* → pide el Arsenal.
- *Despedir al que está por morir* → la regla de los 7 s.
- *Ganar comprando los cinco pueblos* → de +100 a +150 por cada uno que ya tenga: los cinco vacíos salen 2.500; tres vacíos y dos ajenos, 3.500. Y para defenderlos hace falta el Agente ahí. Es lo primero a medir en partidas largas.
- *Olvidarse de despedir es un impuesto a la distracción* → la tilde.
- *El Agente moría antes de firmar* → los pueblos no le tiran al que firma.
- *Para el que mira, es igual al Shogunato* → acá **caen del cielo en el frente**; allá salen caminando de su Centro con bandera y reloj.

**Lore.** *Escrito:* que militarizarse tenga «un coste real sobre la economía civil», los contratistas, «No me pagan para eso», «Cuenta cerrada», el campo que se llena cuando se paga, la lealtad más baja de las diez. *Inventado:* el Agente, los edificios que caen hechos y la caja a la vista. Las Cuatro Corporaciones no se usan: no tienen nombre ni rubro.

---

## ZJP · Shogunato — pedir prestado

> «Le prestan todo, hasta los obreros. Si no paga a tiempo, se lo llevan con lo suyo.»

**Qué se toca.** Tres sellos, uno por Casa, siempre en el mismo lugar. Tocar pide; tocar de nuevo paga. W los abre para usar 1, 2 y 3.

**Reglas**
1. **Arranca** con 6 obreros, 50 c y 80 h. El Centro **no hace obreros**; no tiene Fábrica ni Pista. Cuartel, sí.
2. **Kanemura presta gente**, desde 0:00: 4 obreros. Pide 320 de lo que sea en 3:00, y 40 más cada vez, hasta 560. Se paga **tocando el sello**: pagar o gastar en otra cosa es la decisión.
3. **Sakaguchi presta máquinas**, desde **4:00**: en Campamento 2 Exploradores (deuda 280), en Villa 1 Tanque (600), en Ciudad 2 Tanques y 1 Artillería (1.600). Se paga rompiendo por ese valor en 2:30, con cualquier unidad propia. Obreros y cargueros cuentan la mitad; los edificios, enteros.
4. **Akabane presta soldados**, desde 2:30. Mientras queden pueblos vacíos: 2 Fusileros, y se paga sumando un pueblo en 1:30. Después: 3 Fusileros y 2 Antitanques, y se paga con un pueblo **ajeno** en 3:00.
5. Una deuda por Casa. Con otra abierta, Kanemura y Sakaguchi piden **un cuarto más**, y Akabane da **un cuarto menos de tiempo**.
6. Lo prestado **sale caminando de su Centro**, con bandera de la Casa y reloj que ven los dos. Nunca aparece en el frente.
7. **Si cumple**, es suyo y queda entero de vida. **Si no**: Kanemura se lleva esos 4 y otros 4; Sakaguchi, lo prestado y su vehículo más caro, o 2 obreros si no tiene; Akabane, lo prestado y otros tantos soldados. Esa Casa cierra 3:00.
8. Al que se queda **sin ningún obrero**, Kanemura le presta siempre, aunque esté cerrada.
9. El que **rompe algo prestado** cobra un cuarto de su precio en chatarra.

**Núcleo.** Entra casi entera en su archivo. `P.propio[b] = { kan, sak, aka }`, cada una `{ pide, van, vence, cierra, veces, ids }`. `marca` = Casa, `vence` = hora. Llega con `P.crea` en la puerta del Centro, se va con `P.saca`. Sakaguchi cuenta con `cayo`; Akabane, con el cambio de dueño en `pasaPueblos`. `hace.pide` y `hace.paga` `{k}`. `socorro` no da nada: lo reemplaza la regla 8.

**La computadora.** *Para jugarla*, tres preguntas por segundo: ¿pago Kanemura en 2:20 a como viene entrando?, ¿hay a menos de 200 m algo por 1,3 veces la deuda?, ¿hay un pueblo a menos de un minuto? Deja de pedir obreros a los 26. Con máquinas prestadas en la calle, **va a buscar**, no espera. *Contra ella:* `esperaHasta` = hora en que vence Sakaguchi, sólo si lo prestado vale más que lo propio cerca; si no, sale a romperlo, que paga. Contraataca apenas vence.

**Pantalla.** En cada sello: qué da, qué pide, cuánto falta y el tiempo, con un color por Casa. Aviso a los 30 y a los 10 s. Antes de pedir dice qué se lleva si no cumplís. Ningún cartel que tape el campo.

**Dibujo.** Casi nada: un banderín por Casa (sin letras reales) y el reloj, con lo que `vista/marcas.js` ya pinta. Un efecto corto cuando se llevan lo suyo.

**Está bien cuando**
- La computadora cumple **dos de cada tres** deudas (de 55 a 75 %).
- A los 5:00 tiene de 22 a 26 obreros y casi nada en la caja; a los 10:00, no más de 4.500 libres sin pelear.
- Tiene al menos una deuda corriendo el 70 % del tiempo hasta los 20:00.

**Tornillo:** cuánto hay que romper para Sakaguchi (1 vez el valor; de 0,8 a 1,3).

**Qué objetaron y cómo quedó**
- *Akabane pagaba por hacer lo que ibas a hacer igual: 1.200 gratis antes de 5:30* → 2 soldados mientras haya pueblos vacíos; después, uno ajeno.
- *Dos exploradores gratis a los 2:00* → Sakaguchi abre a los 4:00, y el obrero cuenta la mitad.
- *La respuesta era encerrarse, aburrida para los dos* → romper lo prestado paga.
- *No pagar salía gratis* → se lleva obreros si no hay vehículo, y Kanemura se lleva ocho.
- *Tres botones que se aprietan apenas se prenden* → con una deuda abierta las otras salen más caras, y Kanemura se paga a mano.
- *Quedarse sin obreros era morir en vida* → la regla 8.
- *¿Dónde aparece lo prestado?* → en su Centro, siempre.

**Lore.** *Escrito* (shooter): el Giri, las tres Casas, «La deuda se paga de pie», «{x} saldó su deuda». *De segunda mano:* que una Casa sea de economía, otra de asalto y otra de clones. *Inventado:* cuál es cuál, los obreros prestados, las tres maneras de pagar y el premio por romper lo prestado. No figura en el canon del repo: manda el shooter.

---

## NRE · Roma — plantar la legión

> «Tiene tres legiones. Donde se plantan, comen y construyen, y de frente les duele mucho menos.»

**Qué se toca.** Un clic agarra a los seis. W y arrastrar: el punto dice dónde se para; la flecha, para dónde mira.

**Reglas**
1. **Tres legiones y no más**: I, II y III. Seis hombres que salen juntos del Cuartel (270 c, 90 h, 60 s, 6 lugares). Desde Villa, dos pueden llevar cohete (80 h más). Si una muere entera, se encarga de nuevo.
2. **De frente**, 120 grados, entran **dos tercios** de balas, cohetes y cañonazos. Explosiones y martillos entran enteros. De costado y de atrás, todo. Vale con tres o más en pie, y **con la legión plantada** (W); marchando no hay escudo.
3. Plantada **gira sola** hacia el enemigo que más vale a menos de 60 m. Girar más de 45 grados deja **3 s sin escudo**. Con W la persona fija lugar y frente, y no gira hasta que la suelten. Se gana anticipando, no apretando rápido.
4. **Acampa** tras 10 s plantada y sin tiros. Ahí se descarga, se levanta a menos de 25 m cualquier edificio menos Centro, Nido y Cañón, y **come del lugar**: 80 c por minuto hasta 400. Después esa tierra queda pelada y no se come a menos de **90 m** de ahí nunca más: en su tercio del mapa entran unos 19 campamentos. Pegada a un pueblo propio (24 m) come sin pelar.
5. **Se repone** en el campamento: un hombre cada 10 s a 45 c y 15 h, **sólo tras 7 s sin tiros**. Los vivos se curan ahí (1,5 % por segundo) y en ningún otro lado.
6. No acampa ni construye adentro del círculo de casa ajeno, ni cierra filas entre los árboles del Imperio.
7. No tiene Huertas, Explorador ni soldados sueltos. Fábrica y Pista, sí.
8. Arranca con 5 obreros, la Legión I con cuatro hombres, 240 c y 240 h.

**Núcleo.** `sale('leg')` = 6. `P.propio[b] = { leg:[{ ids, x, z, giro, estado, desde, comio, fija }], pelada:[{x,z}] }`; `lazo` = número de legión. Se planta con `_entrega` y Guardia, que ya no persigue. `golpe` compara el origen del tiro con el giro **de la legión**. `campamento` es un edificio que se pisa, con `baja`, que aparece al acampar y se saca al irse. `hace.planta` `{ids,x,z,x2,z2}`, `hace.rompe` `{ids}`.

**La computadora.** *Para jugarla* se intercepta `ordena`: mueve tres bloques, no dieciocho soldados. Deja que giren solas; si le entran por dos lados, planta dos legiones espalda con espalda contra un edificio. En calma, cada legión busca tierra sin pelar hacia adelante, a menos de 60 m de otra. *Contra ella:* `puntas` 2 siempre; Artillería primero; `pesa` × 1,3 a la plantada si se le entra de frente.

**Pantalla.** Tres tarjetas fijas (I, II, III) con cuántos quedan y si marcha, está plantada o acampada. Abanico de 120 grados en el suelo, **también para el rival**. Chispas en el escudo de frente y golpe seco de costado. Al arrastrar: verde donde hay tierra, marrón donde está pelada.

**Dibujo.** Escudo rectangular adelante y pose cerrada, campamento bajo con empalizada y carpas, mancha de tierra pelada, estandarte propio. Sin siglas, haces de varas ni águilas.

**Está bien cuando**
- Una legión quieta de frente le gana a 7 fusileros y pierde con 8 (papel, y es la meta).
- Tres en triángulo pierden contra 22 fusileros en dos puntas (papel, sin reponerse, que ahora es lo que pasa en pelea).
- La computadora hace por lo menos una mudanza cada 3 minutos hasta los 20:00.
- Después de los 15:00, encerrada en su tercio, la comida por legión baja de verdad.

**Tornillo:** cuánto entra de frente, dos tercios (de 0,6 a 0,8).

**Qué objetaron y cómo quedó**
- *Se completa sola peleando* → sólo tras 7 s sin tiros.
- *Tres por 120 grados son 360: no hay costado* → sin reponerse pierde contra dos puntas, y la computadora aprende a entrar por dos lados antes de que exista Roma (gancho 15).
- *Gente armada en tu puerta a la 1:49, y se pone a construir* → tregua y círculo de casa.
- *La tierra no se acababa nunca* (42 campamentos) → 90 m entre uno y otro: 19.
- *Girar tres legiones cada 5 s cansa, y la computadora lo hace perfecto* → giran solas y pagan 3 s.
- *Dos tercios no se ve* → abanico, chispas y sangre. Si en la captura en gris no se entiende, este número no sirve.
- *¿El cañonazo tendría que pasar el escudo?* → no hace falta: probé las dos maneras y da lo mismo, porque a la gente ya le entra el 30 %.

**Lore.** *Escrito:* «El campamento se levanta al alba», «De cada ciudad, una cohorte», «Donde paran, levantan una ciudad», «Cerramos filas», el escudo de la lámina, tres ejércitos con nombre. *Inventado:* que coman del lugar, la tierra pelada y los números. El canon no define qué es una legión. La Gloria queda para la campaña.

---

## ZAL · Albión — martillar

> «Los obreros se te trepan al tanque, el tanque se para, lo rompen, y con los pedazos arman uno para ellos.»

**Qué se toca.** Obreros elegidos y clic derecho sobre cualquier cosa de hierro. Sobre restos o fierros, W y arman una máquina ahí mismo.

**Reglas**
1. **La única persona es el obrero** (50 c, 150 de vida, 25 s). Hace todo.
2. **Martillo**: 30 cada 1,2 s, a 2,5 m. Vehículos y barcos, entero; Nido, Cañón y Depósito, la mitad; gente y robots a pie, **30 %**; otros edificios, un cuarto; Centro, aldea y pueblo, un décimo; aire, nada. El escudo de Roma no lo para.
3. **Trepados**: tres paran cualquier vehículo o edificio (no anda, no tira, no produce). A un robot a pie lo para **uno**. La bestia pide seis. Centro, aldea y pueblo no se paran.
4. Los obreros que están a menos de 20 m de una máquina ajena **se trepan solos**, hasta cinco por máquina, y al terminar vuelven a lo suyo. De las máquinas no huyen; de la gente armada, sí, como todos.
5. **Armar en el campo**, a menos de 14 m de unos fierros, unas Ruinas o un pueblo propio: Explorador 50 c y 90 h, **150 s** de obrero (con tres, sale a eso de 1:35); Tanque (Villa) 140 c y 460 h, 160 s; Artillería (Ciudad) 60 c y 340 h, 130 s. A medio armar se puede romper.
6. **Restos**: todo Explorador, Tanque o Artillería roto, de cualquiera, deja un montón 90 s. Albión rearma **ese mismo** por el **40 %** del precio y un tercio del trabajo; sale con media vida, y el rearmado no vuelve a dejar restos. De naves, barcos, Agentes y bestias se saca un tercio del precio en chatarra. Si lo pisa un vehículo ajeno, se deshace.
7. No tiene Cuartel, Fábrica, Pista ni litio: lo que pide litio lo paga en chatarra. Desde Villa, el **Depósito** también saca obreros (35 s).
8. Se cura como todos. **No tiene campana de guerra**: la suya es la de siempre.

**Núcleo.** El martillo es una **faena** (oficio 4), no un arma: si fuera arma, `busca` y `fuerza` contarían a todos los obreros como tropa. `paso` cuenta trepados y pone `freno` 0 y `mudo`. `andamio` es un edificio en obra que al terminar se cambia por la máquina. Restos: una lista común `P.restos = [{ tipo, x, z, vence, usado }]` que llena `cayo`, y va a la huella. `hace.maza` `{ids,blanco}`, `hace.arma` `{ids,k,x,z}`, `hace.rearma` `{ids,n}`.

**La computadora.** *Para jugarla:* arma cuadrillas de 5 a 9 contra la máquina que tenga menos gente armada a 25 m; a gente sola le manda Exploradores y Artillería, nunca martillos en minoría. Ganado el lugar (nadie a 60 m), rearma primero lo más caro. *Contra ella:* `congente` (ningún vehículo sin 4 a pie a 20 m), pasa por encima de los restos, y `pesa` de cada obrero 25.

**Pantalla.** Arriba de la máquina trepada, cuántos hay y cuántos hacen falta (`2 de 3`). Cada resto, un aro con cuenta regresiva que ven los dos. El cursor sobre hierro ajeno es un martillo y dice en cuánto lo rompen esos obreros.

**Dibujo.** Obrero trepado que martilla (una pose), chispas, máquina a medio armar con el corte que ya usan las obras. Los restos duran en pantalla lo mismo que en el núcleo. Tapar los círculos blancos y rojos de la lámina.

**Está bien cuando**
- 4 obreros paran y rompen un tanque solo en 20 a 25 s; 9 obreros (450) le ganan a dos barcazas (600).
- 12 obreros (600) pierden con 10 fusileros (600). Contra robots a pie, 12 empatan con 12.
- Contra Roma y Comuna usa el martillo antes de los 5:00.
- Rearma como mucho el 40 % de lo que se rompe en toda la partida.

**Tornillo:** a cuánto sale rearmar, 40 % (de 30 a 60).

**Qué objetaron y cómo quedó**
- *Si el otro no saca máquinas, no hay facción* → el martillo sirve también contra Nidos, Cañones y Depósitos, contra robots a pie (uno lo para) y contra el escudo.
- *Explorador antes de los 2:00* → 150 s de trabajo y tregua.
- *Los restos eran una bola de nieve* → de un tercio a 40 %, una sola vez, y sólo lo que sabe armar.
- *Rearmar la bestia* → da chatarra.
- *El ejército es la economía* → es su gracia y su límite; los Depósitos que sacan obreros le aflojan la caída. Probé que el martillo le pegue 35 % a la gente: a igual gasto casi empataba con los fusileros, y el obrero además junta. Queda en 30.
- *Llamar a los obreros con la campana ya existe en otros juegos y pisa a la Comuna* → se sacó: se trepan solos.
- *La computadora no cuenta obreros y se rinde* → `pesa` 25.

**Lore.** *Escrito:* «Ningún amo, ninguna máquina», «La que no sirve al obrero, se rompe», «Remachado y listo», los soldados que ya son obreros, dura contra autómatas. *De segunda mano:* «No traigan fuego: los edificios son nuestros», y por eso los paran más de lo que los rompen. *Inventado:* armar en el campo, los restos y que no use litio. No figura en el canon del repo: es la República Obrera del shooter.

---

## NAS · Reino Celeste — mover el Sol

> «Tiene un solo Sol y lo mueve con el dedo: o hace rendir el trigo, o te deja ciego.»

**Qué se toca.** W y un punto, o agarrar el redondel y arrastrarlo. En el celular, tocar el Sol y tocar el destino.

**Reglas**
1. **Un solo Sol**: 10 m de radio, corre a 20 m/s y lo ven los dos. Llega hasta 110 m del Centro, 130 de un Espejo o de un pueblo propio, y 210 de un Espejo puesto en una de las **cuatro lomas**: (±104, −166) y (±98, 178).
2. **Sobre un campo propio** se junta más y el campo no se gasta: ×1,4 en Campamento, ×1,5 en Villa, ×1,6 en Ciudad y ×1,7 en Meganación. **Sólo el primer minuto**; después vuelve a lo común y ese campo descansa 60 s antes de volver a servir. Hay que pasearlo entre trigal, fierros, litio y Huertas.
3. **Encandila cuando se lo ordenan**: el enemigo que está adentro no tira, sea tropa o defensa. Dura **8 s** y después queda **nublado 20 s**: no hay Sol en ningún lado. El Centro, la aldea y el pueblo no se encandilan. No funciona antes de 2:30. Pasear el Sol por encima del enemigo no gasta ni hace nada.
4. Su tropa se cura **sólo ahí abajo**, 3 % por segundo tras 7 s de calma.
5. **Ceremonia**: ver la tabla de pueblos. Si llega alguien armado del otro lado a menos de 24 m, se corta.
6. **Espejo**: 90 h, 20 s, 700 de vida. Va donde se construye siempre y en las lomas aunque estén lejos.
7. **No tiene Herramientas.** Las Naves le llegan en Villa; el Tanque, recién en Ciudad.
8. Arranca con 5 obreros y los 660 de siempre.

**Núcleo.** `P.propio[b] = { sol:{ x, z, dx, dz, estado, hasta }, campo:{ cual, desde }, descansa:Map }`. `rinde`, `gasta` 0, `pisa` = `mudo` al ajeno de adentro, `cura`, `toma`, `etapa` cambiada, `tiene` sin Herramientas, `donde` acepta lomas. Hay que sacar las lomas del relieve (`mapa.js:75`) a `P.mapa.lomas` y comprobar que ahí entra un Espejo y que un obrero llega. `hace.sol` `{x,z}`, `hace.ciega` `{x,z}`.

**La computadora.** *Para jugarla:* cada segundo le pone puntaje a cada lugar (obreros en el campo por lo que le falta al minuto; enemigo junto a tiro de los suyos; pueblo vacío sin nadie) y lo muda si otro gana por 1,3. Encandila cuando **ya se están tirando** y adentro hay más de 300. *Contra ella:* marcha `abierto`; si le cae encima, los de adentro salen de costado y los demás siguen; ataca en los 20 s nublados; deja un soldado en el pueblo que quiere cuidar; `flanco` = Espejos.

**Pantalla.** Al agarrarlo se ve hasta dónde llega. Sobre el campo, un arco con lo que le queda al minuto; en el botón, la cuenta del nublado. El Sol va en el radar de los dos. Encandilar es un segundo toque sobre el enemigo, con el número de atrapados.

**Dibujo.** Un redondel pintado en el suelo con un poco de brillo arriba, no una luz de verdad: así no cuesta. Sombra de nube, y el Espejo nuevo. Con respeto: gente que junta luz con espejos; sin dioses, máscaras ni la bandera de cuadros.

**Está bien cuando**
- Mueve el Sol por lo menos una vez cada 75 s toda la partida, y lo usa en dos de cada tres peleas.
- Clavado en un campo, gana menos del 35 %.
- 15 contra 15 con un Sol lo gana casi siempre; contra 20, con dos Soles, la mitad (papel).
- A los 10:00, creciendo sin pelear, tiene entre 10 y 20 % más que la común; a los 20:00, no menos que la común con Herramientas.

**Tornillo:** los segundos que encandila, 8 (de 6 a 10).

**Qué objetaron y cómo quedó**
- *Dejarlo clavado en el trigal era lo mejor: +23 % por no hacer nada* → sólo el primer minuto. Además bajé la mitad más a 1,4: paseándolo bien, con 1,5 seguía 21 % arriba.
- *Desde los 17:30 se caía sin Herramientas* → sube con la etapa.
- *Los cuatro Nidos de una base, mudos ocho segundos* → se queda: hay 20 s de revancha y el Centro no se encandila.
- *Pueblos sin mandar a nadie* → recién desde 2:30, con 40 % de vida, y un soldado parado lo apaga.
- *Encandila a toda la Roma junta* → es un cruce a mirar, no a tocar: separadas las agarra de a una.
- *La compuerta del Directorio era el mismo botón* → ahora la compuerta cambia el terreno y le cuesta la red; el Sol es un momento y no deja nada.

**Lore.** *Escrito:* el nombre Inti-Soma, «El Sol no pide permiso», «Ese no llega al mediodía», la Ceremonia, el cóndor. *Inventado:* **casi todo**: que el Sol sea uno, que se mueva, que haga rendir y que encandile. Es la única que no conviene empezar sin preguntar (ver `TABLA.md`).

---

## SHD · Directorio — cavar y abrir

> «Dibuja canales y todo viaja por el agua. Si te metés, abre la compuerta y quedás en el barro.»

**Qué se toca.** W y arrastrar desde el Centro o desde un canal: los obreros lo cavan. Tocar un tramo: Abrir la compuerta.

**Reglas**
1. **Tramo**: 12 m de largo, 3 de ancho, **20 h y 6 s** de obrero. Sale del borde del Centro o de otro tramo con agua. En línea recta, hasta 12 tramos por orden; para doblar, se arrastra otra vez. Se pisa. No pasa por edificios, campos, agua ni cerros, ni adentro del círculo de casa ajeno.
2. **Donde toca el agua no camina nadie**: si un tramo llega a 3 m del borde de un campo o de una Huerta, lo juntado viaja solo. Rinde ×0,9: unos 31 por minuto y por obrero, sin caminar. **Sin agua no se junta.** Los primeros cuatro tramos (dos al trigal, dos a los fierros) salen 80 h.
3. Su tropa anda **al doble por el canal, sólo a menos de 150 m** del arranque propio. Se cura a menos de 12 m del agua, 1,5 % por segundo.
4. **Se corta con gente a pie** (o un barco anclado) quieta encima: 6 s uno, 3 s dos o más. Los vehículos no pueden. El tramo queda tapado y todo lo que sigue se seca. **Se destapa solo**: apenas no hay enemigos a 30 m va el obrero más cercano, 6 s, gratis.
5. **Pueblo**: suyo con el agua tocándolo 15 s, y mientras le llegue. Aguanta **75 s** seco, con aviso; después queda vacío.
6. **Compuerta**: se rompen los 3 tramos más cercanos al toque (36 m) y queda **barro 45 s**, 12 m para cada lado. El ajeno anda ahí al 40 %; el propio, normal. Todo lo de aguas abajo se seca. Cuando el barro se seca, los obreros los vuelven a cavar solos si hay 60 h. No se puede volver a abrir donde hay barro; en otro lado, cuando quiera.
7. **No tiene Depósito ni Explorador.** Las Herramientas se hacen en el Centro. Sus soldados son autómatas: contra Albión cuentan como robots.
8. Arranca con 6 obreros y los 660 de siempre.

**Núcleo.** `P.propio[b] = { red:Uint8Array de la grilla, tramos:[{x,z,x2,z2,padre,estado,hasta}], barro:[{…,hasta}] }`. Los tramos **no son unidades** (serían cientos de números y hay 1.024). Cuando algo cambia, y sólo entonces, se recorre la red desde el Centro. `faena` = cavar y destapar; `baja` = «por agua»; `rinde` .9; `pisa` = `freno` 2 propio en el canal y .4 ajeno en el barro; `segundo` mira quién está parado en qué tramo; `toma`, `cura`. `hace.cava` `{x,z,x2,z2,ids}`, `hace.abre` `{x,z}`.

**La computadora.** *Para jugarla:* a 0:00 cava al trigal y a los fierros; después, al campo o pueblo que más paga por tramo, siguiendo el camino que ya da `nav.pide`, partido en rectas; un obrero cada cuatro tramos. Abre si en la franja hay más de 300 de enemigo y tropa propia a tiro, y **si del tramo cuelga menos de un tercio de lo que entra**. *Contra ella:* `flanco` = tramo del que cuelga más agua: ahí van **dos a pie**; no pelea a menos de 12 m del canal si hay otra entrada.

**Pantalla.** Al arrastrar, precio y segundos al lado del dedo, en rojo donde no se puede. Al tocar un tramo se pinta la franja de barro y dice «Se queda sin agua: trigal, un pueblo». Tramo seco en otro color, aviso «Te taparon el canal» con salto. La red va en el radar. **En el celular** arrastrar mueve la cámara: el botón W cambia de modo y queda prendido hasta soltarlo.

**Dibujo.** Una cinta de agua pegada al relieve, toda la red en una sola malla que se rehace al cambiar; seca, zanja; desborde y barro. Es de lo más caro, junto con el monte. Sin pagodas, faroles ni letras.

**Está bien cuando**
- Junta desde los 0:20; el primer pueblo cae entre 2:45 y 3:45.
- A los 3:00 tiene juntado como mucho un cuarto más que la común.
- Un soldado que se le mete le cuesta menos de 10 % de lo que entra en ese minuto; dos en la raíz, sin que nadie vaya, un pueblo.
- Abre la compuerta de 2 a 6 veces por partida.

**Tornillo:** el precio del tramo, 20 h (de 14 a 28).

**Qué objetaron y cómo quedó**
- *Es un Depósito con otro dibujo* → sin agua no junta nada, y los tramos pesan: el arranque pasó de 48 a 80 h.
- *Arrancaba 44 % arriba* → rinde 31 y no 36, y cada tramo sale 20: en papel, 17 % arriba a los 3:00 y parejo a los 10:00.
- *Un explorador le secaba los campos* → los vehículos no cortan, y uno solo tarda 6 s.
- *Destapar era el juego del topo* → solo.
- *Los pueblos colgaban de un hilo: 24 s* → 75 s y aviso.
- *El canal como autopista hasta tu puerta* → el doble, sólo cerca de casa; y no entra al círculo.
- *La compuerta era el Sol* → deja barro y se lleva los tramos: cambia el lugar, no el momento.
- *Tramos de 6 m, más de cien* → de 12.
- *Se parece a Alta Mar: una línea que se corta* → acá cada metro **cuesta** y se quiere corto; allá cada metro **paga** y se quiere largo.

**Lore.** *Escrito:* «Cada cosa en su cauce», «Se abren las compuertas», «Voy a sellar la fuga», «Se secó {x}». *De segunda mano:* la inundación que ahogó a un ejército y el corte de agua «por mantenimiento» a los distritos que votaron en contra: es lo que siente el pueblo que se seca. *Inventado:* cavar a mano, el barro y el pueblo por agua. **No hay medidor de Armonía**: el documento del mod prohíbe leerla así.

---

## APF · Pueblos Africanos — fundar y llamar

> «No tiene base, tiene un montón de aldeas. Tocan los tambores y te llegan de todos lados a la vez.»

**Qué se toca.** Fundar: un obrero, un lugar y qué sabe hacer esa aldea. Llamar: W y un punto; cada uno sale a su hora para llegar juntos.

**Reglas**
1. **Arranca con tres aldeas**: una en el arranque (±240, 0), otra en (±179, 77), hacia su pueblo, y otra en (±190, −75). Dos de sembradores y una de tiradores. Seis obreros, 250 c y 250 h.
2. **Aldea**: 60 c y 150 h, **70 h más por cada una en pie de más de tres**; 35 s de obrero. Vida **2.000**. Tira como un Depósito, ahí se descarga, da 6 lugares y deja construir Huertas, Nido y Cañón al lado. A más de **80 m** de otra propia y afuera del círculo de casa ajeno.
3. **Oficio**, se elige al fundar y no cambia: **sembradores** (obreros y Herramientas), **tiradores** (Fusilero, Antitanque, Explorador), **herreros** (Tanque, Artillería, bestia y Armamento) y **pilotos** (Nave).
4. **Las etapas no se pagan**: 6, 9 y 12 **aldeas** en pie a la vez. Los pueblos no cuentan. Lo alcanzado no se pierde.
5. **Hablar** con un pueblo: ver la tabla. De a **uno por vez**. El que habla no tira ni junta.
6. **Tambores** (W): todos, o los elegidos. Cada uno sale según lo que tarda, con tope de 60 s de espera, y corren **30 % más** hasta el primer tiro que den o reciban. Vuelven a sonar a los 45 s.
7. **Pierde** cuando no le queda ninguna aldea; desde los 10:00, también si le quedan menos de 3 entre aldeas y pueblos.
8. No tiene Centro, Cuartel, Fábrica, Pista, Arsenal, Vivienda ni Depósito.

**Núcleo.** `aldea` con `casa` y `baja`: con eso perder, descargar, sacar obreros y construir al lado ya andan. `marca` = oficio; `sale(P,e,k)` lo mira. `cuesta` sube con las que hay; `segundo` da la etapa. `hace.funda` `{ids,k,x,z}`, `hace.habla` `{ids,blanco}`, `hace.tambor` `{ids,x,z}`. `P.propio[b] = { salidas:[{id,hora,x,z}], tambor:hora, dio:[pueblos que ya dieron gente] }`. `arranca()` tiene que poder fundar tres casas.

**La computadora.** Es lo caro: `estratega.js` supone una sola base (`B`, `plaza`, `enCasa`, `suCentro`, la alarma) y hay que pasarlo a «la casa propia más cercana». *Para jugarla:* funda donde haya campo sin usar; reparto 5 sembradores, 4 tiradores, 2 herreros y 1 piloto cada doce; tambores si lo que llega junto le gana por 1,2 a lo que hay. *Contra ella:* `flanco` = la aldea más floja entre las que más duelen (herreros 400, sembradores 250); un soldado en cada pueblo propio; dos grupos y no parar.

**Pantalla.** Fundar: fantasma con el círculo de 80 m y cuatro botones de oficio. Abajo, una tira con las aldeas: oficio, qué hace, si la atacan; tocar la elige, dos toques van. Lo que se encarga por tipo cae en la aldea que sabe y está más libre. En la W: `llegan en 0:24`. Contador «7 de 9 para Ciudad».

**Dibujo.** Una aldea con cuatro vestidos, hechos con piezas de Cuartel, Fábrica y Pista de Pueblos, que ya están dibujados. Onda del tambor en el suelo, para los dos. Aldeas prósperas y con taller: nada de chozas pobres, lanzas, huesos ni estampados; el rojo, amarillo y verde de la lámina se tapan.

**Está bien cuando**
- Llega a 6 aldeas entre 4:30 y 6:00, a 9 entre 8:00 y 10:30 y a 12 no antes de 12:00.
- A los 5:00 tiene como mucho dos pueblos.
- Las partidas duran menos de 38 minutos de mediana contra cualquiera.
- A los 10:00 hay alguna aldea a más de 150 m del arranque.

**Tornillo:** cuánto sube cada aldea, 70 h (de 50 a 90).

**Qué objetaron y cómo quedó**
- *Los cinco pueblos a la 1:50 y Meganación antes de los 4:00: lo más roto de las diez* → los pueblos no cuentan para la etapa, se habla desde 2:30 y de a uno. Con la mitad de la plata en tropa, el papel da 5:07, 8:19 y 12:18; la común, 4:50, 9:10 y 14:16.
- *Aldea = Centro + Cuartel + Depósito + Vivienda por 180* → de 180 a 210, sube 70 y no 50, y de 3.000 a 2.000 de vida.
- *Con 40 m se arma una base común* → 80 m: cerca de casa entran 7.
- *Los tambores eran «mandar a todos»* → la distancia obliga a salir de lados distintos, y corren 30 % más.
- *Terminarla era eterno* → menos vida y la regla de las 3 desde los 10:00. No antes: con tres aldeas al arrancar, perder una a los 4:00 sería perder la partida.
- *Cinco oficios* → cuatro.

**Lore.** *Escrito:* «Integración Regional», «extensa pero difícil de cohesionar», «A cada pueblo, su tierra», «Suenan los tambores», cada máquina pintada por su aldea, sumar a un vecino sin pelear, el Árbol de la Palabra. *Inventado:* los oficios, los números de etapa y la llegada junta. Los oficios no llevan nombre de pueblos reales.

---

## HSN · Alta Mar — trazar rutas

> «Vive de llevar carga: cuanto más lejos, más gana, y más fácil es que se la roben.»

**Qué se toca.** Cargueros elegidos y W (o clic derecho) en un pueblo: van y vienen solos. No hay tecla para el ancla: la barcaza ancla sola al frenar.

**Reglas**
1. **Arranca** con 4 obreros, 2 cargueros, 300 c y 300 h. Los obreros son 8 como mucho. Sin Huertas.
2. **Carguero** (`car`): 30 c y 60 h, 30 s, sale del Centro, un lugar, vida **450**, 6 m/s, sin arma.
3. **Flete**: en cada punta cobra **6 × (metros ÷ 100)²**, con los metros en línea recta entre el Centro y el pueblo. **En el pueblo cobra lo que da ese pueblo; en casa, comida o chatarra, la que menos tenga.** Por punta y por minuto: el pueblo de al lado (149 m) 13 y 28; Ruinas (240) 35 y 47; Salar o Estación (272) 44 y 54; la otra punta (404) 98 y 82. Un obrero junta de 24 a 31.
4. **Cinco cargueros por pueblo**: con los cinco abiertos, el techo es de unos 1.325 por minuto.
5. Comercia desde 0:00. **Con un pueblo del rival cobra la mitad, y la otra mitad es para él.** Con uno desalojado, la mitad y nada para nadie.
6. El que rompe un carguero se queda con el flete de esa punta.
7. **Puerto**: el carguero que recibe un tiro se mete en el puerto más cercano (Centro o pueblo que no sea del rival) y sale tras 10 s sin enemigos a 30 m. Con la campana, todos.
8. **Barcaza** (`bar`), del Astillero (reemplaza al Cuartel, 180): 100 c y 200 h, 35 s, 4 lugares, vida 480, 7 m/s, blindaje liviano. Tira **sólo anclada**, que es 2 s quieta: balas de 38 por segundo a 30 m.
9. **Arponera** (`arp`), desde Villa: 110 c y 210 h, el mismo casco, cohete de 130 cada 3 s a 38 m. Es la respuesta a los tanques.
10. **No tiene gente armada a pie.** Fábrica y Pista, sí.
11. **No toma pueblos** ni puede ganar por los cinco. Una barcaza anclada a 24 m de uno vacío no deja que lo tome nadie.
12. Los barcos se arreglan sólo quietos en un puerto, 1,5 % por segundo.

**Núcleo.** La ruta es una marcha que se repite: al llegar cobra y sale para la otra punta con `P._tropa`, nunca con `P.orden`. `lazo` = pueblo; `P.propio[b] = { rutas:Map, perdio:[{lugar,hora,valor}] }`. `cayo` paga el flete a quien rompió. Los pueblos no le tiran al carguero (`visto` 0 sólo para el pueblo). `anda:false` con 2 s de demora, como la Artillería. `toma` 0, `rendido` vacío, `pueblos` 0. `hace.ruta` `{ids,blanco}`.

**La computadora.** Es la que más hay que reescribir: el general vive de los pueblos. Para ella la vara es plata por minuto y tropa contra tropa. *Para jugarla:* elige rutas por lo que pagan menos lo perdido ahí en dos minutos; deja la escolta en el medio de la más larga; leva al perder un tercio del casco. *Contra ella:* la salida que hoy caza obreros va por los cargueros, **en el medio de la ruta**, lejos de las puntas.

**Pantalla.** Al trazar, el número grande: **«+44 por punta»**, con los dos dibujitos de lo que trae, y si el pueblo es ajeno, «la mitad es para él». Rutas pintadas según cuánto perdió ahí, `3 de 5` en cada puerto, aviso «Te asaltaron» con salto. Rutas en el radar.

**Dibujo.** Carguero, barcaza y arponera: cascos con orugas sacados del astillero de `tools/modelos/facciones/hsn.mjs`. Carga que se ve, ancla al plantarse, línea de ruta en el suelo. Mercantes, no piratas: sin calaveras.

**Está bien cuando**
- A los 3:00 tiene dos rutas distintas; a los 10:00, tres.
- 3 barcazas (900) quedan parejas con 9 Antitanques (900) y pierden con 10 fusileros y 3 Antitanques (900); 2 arponeras (640) le ganan a un tanque (600).
- Dos exploradores sueltos le sacan entre 15 y 30 % de lo que entra, no todo.
- Cambia de ruta por lo menos una vez cada 3 minutos.

**Tornillo:** el 6 del flete (de 5 a 7).

**Qué objetaron y cómo quedó**
- *Sin tope de cargueros juntaba el doble que cualquiera* → cinco por pueblo.
- *Con la barcaza a 220 nadie le ganaba* → 300. En papel, a igual gasto le gana justo a puros fusileros y pierde apenas hay tres Antitanques en el medio.
- *Un tanque la barría entre 5:40 y 9:00* → la arponera, y Shogunato y Unión ya no lo tienen tan temprano.
- *O gana por paliza o no existe* → 450 de vida, se mete en puerto al primer tiro, y con cinco por pueblo hay que abrir varias rutas.
- *Anclar barcaza por barcaza cansa* → solo. La decisión es cuándo irse.
- *El Imperio le apagaba las rutas con tres árboles* → el desalojado sigue siendo puerto.
- *Pueblos Africanos le partía todos los fletes a la 1:50* → arreglado con la tregua y el «de a uno».
- *Pagar por el cuadrado no se adivina* → el número grande en la línea.
- *Se iba a ahogar en litio* (lo encontré yo): Salar y Estación dan litio, y las dos rutas que convienen no traían ni para una casa → la mitad del viaje se cobra en casa, en comida o chatarra.

**Lore.** *Escrito:* «debe depender más del control de rutas y de la red mercantil que de la simple posesión territorial», «Ningún puerto es ajeno», «De cada barco, su peaje», «Tierra adentro también se navega». *Inventado:* los cargueros, la cuenta del flete, la barcaza y la arponera. No uso TFI: no está escrito qué es.

---

# 5. Cuánto tiene que juntar cada una

Papel, creciendo sin pelear y sin pagar etapas, con unos 24 obreros. La caja es la suma de los tres recursos. Sirve para la primera prueba de cada una: **si en el juego, sola y sin rival, da más de 15 % lejos de esto comparada con la común, hay algo mal puesto.** No sirve para decir quién gana.

| | Juntado a los 3:00 | Libre a los 5:00 | Libre a los 10:00 | Nota |
|---|---|---|---|---|
| **Común** | 683 | 1.508 | 4.797 | |
| EFE | 519 | 1.222 | 4.256 | Uno planta siempre. Lo recupera peleando tapada |
| ASC | 683 | 1.332 | 4.530 | Con obreros prendidos; la tropa dormida es aparte |
| FCU | 535 | 1.326 | 4.301 | Sin contar sueldos, ni los 800 de edificios que no paga |
| ZJP | 931 | 422 | 4.070 | Muchos obreros y la caja vacía hasta los 6:00 |
| NRE | 782 | 1.525 | 5.074 | Con una sola legión comiendo |
| ZAL | 683 | 1.508 | 4.813 | Igual que la común: lo suyo es la pelea |
| NAS | 810 | 1.784 | 5.578 | Paseando el Sol cada minuto. La más alta: mirar primero |
| SHD | 799 | 1.569 | 4.617 | Agrandando la red todo el tiempo |
| APF | 827 | 161 | 2.038 | Pero ya tiene las doce aldeas, que son las etapas, las casas y los cuarteles |
| HSN | 885 a 927 | 1.955 | 4.545 a 5.603 | Con uno y con dos puertos a 272 m, sin que nadie moleste |

---

# 6. Objeciones generales

Las de cada facción están en su hoja. Acá, las de los cruces, las de parecido y las de la primera revisión.

| Decían | Cómo quedó |
|---|---|
| Quien llega primero a un pueblo se lo queda hasta los tanques | 2:30 para todos y 40 % de vida: cinco fusileros lo rinden en 1:41 y no en 4:13 |
| Cuatro facciones tienen gente armada en tu puerta antes de que tengas con qué | Tregua hasta 2:30 y círculo de casa |
| APF le parte los fletes a HSN desde 1:50 | Se habla de a uno y desde 2:30: a los 5:00 tiene dos pueblos |
| EFE apaga a HSN vaciando pueblos | El desalojado sigue siendo puerto |
| ZJP o FCU con un tanque barren a HSN de 5:40 a 9:00 | Tanque de la Unión a eso de 7:00, y la arponera desde Villa |
| ZAL contra HSN: todo es máquina | **Queda a propósito**, y es el cruce más peligroso. A favor de HSN: la barcaza tira a 30 m y el martillo llega a 2,5; de lo que rompe Albión no rearma barcos, saca chatarra. Se mide primero |
| EFE contra NRE: nadie rompe a nadie | Entre los árboles no hay escudo, y los tanques del Imperio pisan legiones |
| ZAL contra NRE: el martillo no tiene a quién | El escudo no lo para: en papel, 16 obreros (800) pierden de frente con dos legiones (720) y 18 (900) ganan |
| ZAL contra ASC: el cruce del lore no pasaba | Un obrero para a un robot a pie. Quedan parejos con ventaja chica de Albión |
| ZJP no le puede cobrar a FCU | Los edificios de la Unión cuentan enteros, y no se despide bajo fuego |
| NAS calla a toda NRE junta | Se mira, no se toca: separadas hay juego |
| APF contra las lentas se pasa de los 30 minutos | Menos vida, y pierde con menos de 3 desde los 10:00. Se mide la duración |
| FCU compra los cinco y aguanta | Precio en escalera y Agente presente para defender. Se mide |
| EFE y SHD son la misma cadena | Una es una mancha que se empuja y vive cortada; la otra, una línea que se dibuja y se seca entera |
| El Sol y la compuerta son el mismo botón | Uno es un momento; la otra deja barro y se come la red |
| FCU y ZJP: aprieto y aparece tropa | Cae del cielo en el frente; sale caminando de casa, con reloj |
| Siete facciones toman pueblos igual | Cambia lo que el pueblo **da** (parte 3) |
| Cinco facciones construyen lejos de casa | Sólo Roma y Pueblos. Albión arma máquinas afuera, no edificios |
| ASC y ZAL paran la cosecha para pelear | La Comuna vive con un límite que aprieta; a Albión se le fue la campana |
| Reglas que recuerdan a otros juegos: el barco que ancla, el bosque que se extiende, el flete, la campana | La campana se fue. El barco ancla solo y no es un modo que se elige. El bosque se tala, se elige el rumbo y no deja construir una base. Los caminos comerciales son de muchos juegos; el nuestro no tiene mercado, reparte con el dueño, tiene cinco lugares por puerto y **se roba**. Nada de esto lleva nombre ni dibujo ajeno |
| Los Exploradores de cualquiera contra SHD y HSN | Al canal no lo cortan vehículos; el carguero se mete en puerto |
| Ficha por bando; monte como campo | Descartados (parte 2) |
| Diez bestias con regla propia | Más adelante |
| No sacarlas al público de a una | Modo aparte hasta que estén las diez |

**Lo que sigue abierto**, porque el papel no alcanza: si la computadora aprende a entrar por dos lados (sin eso Roma gana todo), cuánto cansa manejar las que más piden (NRE, SHD, HSN), y si la Comuna duerme robots de verdad o se queda sin plata antes de llenarse.

---

# 7. En qué orden

Los tamaños son una lectura del núcleo, no horas medidas.

| Vuelta | Qué | Tamaño | Por qué ahí | No se pasa a la siguiente sin |
|---|---|---|---|---|
| **0** | Juntar los tres árboles con la economía cerrada, los 17 ganchos y la entrada por dos lados | grande | Lo usan las diez | La misma huella de siempre con la ley común, en 20 semillas |
| **1** | **NAS y ZJP** | chico y chico | Se distinguen en diez segundos y casi no tocan el núcleo. Prueban efectos, pueblos, tropa que llega y se va | Los cruces entre las dos y contra la común |
| **2** | **ASC y FCU** | mediano y mediano | Interruptor y contrato: usan las marcas y `P.saca` que ya dejaron las primeras | Los 6 cruces entre las cuatro |
| **3** | **EFE y ZAL** | mediano y mediano | Cosas en el suelo: monte, restos, andamios. La faena propia se estrena acá | Los 15 cruces entre las seis |
| **4** | **SHD y NRE** | grande y grande | La faena ya anda, y la computadora ya sabe entrar por dos lados | Los 28 cruces entre las ocho |
| **5** | **APF y HSN** | grande y grande | Las que obligan a reescribir más de la computadora | Los 45 |

Si el Sol no va (es la primera pregunta del plan), la vuelta 1 es **ZJP y ASC**, la 2 **FCU y EFE** y la 3 **ZAL** con lo que reemplace a NAS.

Cada facción entra en este orden: la ley y sus pruebas, el gesto por `P.orden`, la computadora, la pantalla, el dibujo. Se juega en gris antes de dibujar nada. **Si hay que recortar**, lo caro es la computadora de APF, HSN y NRE y el dibujo de EFE y SHD.

Lo ya dibujado que no se usa como tal: Cuartel, Fábrica y Pista de la Unión y de Albión, Fábrica y Pista del Shogunato, Artillería del Imperio. Los de Pueblos visten los oficios; la Vivienda de la Comuna pasa a Datacenter y el Cuartel de Alta Mar, a Astillero.

---

# 8. Metas de equilibrio

**Las dos que mandan**
- Cada facción gana entre **42 y 58 %** contra el promedio de las otras nueve.
- **Ningún cruce peor que 35 a 65.**

**Cómo se mide**
1. Primera pasada: **40 partidas por cruce**, 20 de cada lado, en Normal contra Normal. Con 40, un cruce tiene un error de unos 15 puntos: sirve para encontrar lo roto. El promedio de una facción sale de 360 partidas y tiene unos 5.
2. Los cruces que dan peor que 40-60 se repiten con **200** (error de 7).
3. Se toca **un solo número por facción y por pasada**: su tornillo. Si con el tornillo en una punta no entra, está mal la regla y no el número.
4. Las 1.800 partidas de una pasada son un trabajo largo de máquina: de noche, y nunca con los otros equipos midiendo.

**Que además sean distintas y divertidas**

| Prueba | Meta |
|---|---|
| **El botón quieto**: la facción con su gesto apagado | Gana menos del 35 %. Si gana igual, el gesto es adorno |
| **Primer gesto** | Antes de 1:00 en EFE, ZJP, NRE, ZAL, NAS, SHD y HSN; antes de 2:00 en APF; antes de 3:00 en ASC, que es cuando se llena el Cómputo; en FCU, sacar al Agente antes de 1:00 |
| **Cada cuánto** | Nunca más de 2 minutos sin usarlo hasta los 20:00 (HSN y NRE, 3) |
| **No cansa** | La persona no necesita más de 12 gestos propios por minuto en la peor pelea |
| **La piel** | Diez capturas en gris a los 3:00, sin nombre ni color. Quien no las hizo tiene que acertar 8 de 10 |
| **Duración** | Mediana entre 25 y 38 minutos en todos los cruces |
| **Se entiende** | Alguien que nunca la jugó dice, después de un minuto, qué hace distinto |

**Cruces para mirar primero:** ZAL-HSN, NAS-NRE, EFE-NRE, SHD-APF, ZAL-ASC, APF-HSN, ZJP-HSN y FCU-HSN entre 5:00 y 9:00, FCU en partidas largas, y APF contra EFE, SHD y NRE por lo que duran.

---

# 9. Para más adelante

- **Con las superarmas**: la bestia propia de cada una (están en `DISENO.md`), comprar el tanque ajeno (Unión), el mediodía que quema (Reino Celeste), La Rotura (Albión).
- **Con la campaña**: la Gloria que amotina legiones, las Cuatro Corporaciones, las Casas peleadas entre sí.
- **Si falta decisión al probarlas**: separar corredores de tiradores en Pueblos; que el tanque de Albión lleve obreros adentro.
