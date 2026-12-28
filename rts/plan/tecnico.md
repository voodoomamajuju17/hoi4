# Magallanes desde arriba: notas técnicas

> **Ojo: estas notas son de la primera versión del plan (27 de diciembre),** con créditos, energía, cosechadoras y batallas de 4 a 15 minutos. El juego cambió: obreros, tres recursos, etapas, pueblos y partidas de media hora. Lo que manda hoy es `index.html` (el plan), `../ARQUITECTURA.md` (cómo está hecho) y `../src/nucleo/tablas.js` (los números). De acá sigue valiendo el contrato con el mapa, para cuando llegue la guerra mundial; los números de la batalla y el `simulador/` son de las reglas viejas.
>
> **Lo propio de cada facción** es una etapa del plan: ya está diseñado, en `facciones/FACCIONES.md`, y se programa después de la cosecha lenta y del aspecto de las diez. Lo que se probó de los sistemas de cada una está en «Lo medido» y «Las bestias», y sirve de antecedente.

Acompaña a `index.html`, que es el plan para leer. Acá está lo que hace falta para construirlo: arquitectura, contrato con el mapa, números y pruebas. Lo que dice «medido» sale de correr código; el resto es propuesta.

## La regla

- **Lo traído** entra como batallón con un galón (daño ×1,25, daño recibido ÷1,2). Dos batallones a los 0:00 y uno más cada 45 s. La bestia, nunca antes de los 4:00. El que defiende tiene toda su guarnición desde el arranque, bestia incluida.
- **Lo fabricado** tiene un cupo de vivas a la vez: `10 + 5 × batallones traídos` (en las anarquías, `5 + 5 ×`). Cosechadoras e ingenieros no ocupan. Al terminar se disuelve.
- **Lo que vuelve**, por tipo y contando cabezas: los vivos, más la mitad de los caídos si ganó, sobre el total, por la cantidad de batallones. Se redondea; la mitad justa va para abajo, salvo para el que defiende y aguanta, que va para arriba. Lo que no llegó a entrar vuelve intacto.
- **Mínimo**: si alguien gana y no le quedó nadie, queda 1 de infantería. Hoy `cierra()` lo hace para el que ataca y para las anarquías; falta el que defiende.
- **Nunca vuelve más de lo que entró**, con dos excepciones: ese mínimo, y Roma, que ya suma 1 de infantería cuando gana atacando.
- **Retirada**: botón en cualquier momento. Lo traído corre a su borde y vuelve el que llega. Plazo de 170 s: del borde de enfrente al propio hay hasta 600 m y el antitanque hace 3,8 m/s.
- **Pierde** el que se queda sin patio, cuartel, fábrica ni pista. La computadora afloja antes. Si defiende, se rinde desde los 4:00 cuando el otro tiene más de 5.000 créditos de tropa y a ella le queda menos de un cuarto. Si ataca, se retira cuando ya entró todo lo suyo, le fracasó una ola y le queda menos del 70 % de lo que suman la tropa enemiga y 0,7 veces el precio de sus defensas. El jugador puede elegir seguir y demoler.
- **A los 15:00** el que ataca entra en retirada, con el mismo plazo.
- Para atacar un territorio con tropa, con búnkeres o que sea capital hacen falta 3 batallones, sin contar la flota. Sin nada de eso, se ocupa sin batalla.
- **La flota** no cuenta para el mínimo ni para el cupo, no suma en la chance y vuelve siempre, salvo que el que defiende pierda el territorio y no tenga otro donde meterla. Si al que gana sólo le queda la flota, se agrega 1 de infantería.
- **El patio** es la fortaleza rodante en chico. La del mapa es otra cosa y se queda en la capital: perder un patio no la toca.
- Cerrar la página retoma la batalla desde el último guardado (cada 30 s). Abandonarla cuenta como retirada.

| Unidad del mapa | Batallón | Créditos |
|---|---|---|
| Infantería | 7 fusileros, 3 antitanque | 1.450 |
| Motorizada | 4 exploradores | 1.800 |
| Blindados | 4 tanques | 3.000 |
| Artillería | 2 piezas | 1.800 |
| Aviación | 3 naves | 3.300 |
| Única | la bestia de la facción | 4.500 |
| Flota | no baja a tierra; vuelve igual que entró | – |

## Contrato con el mapa

Entrada, desde `condiciones(G, B)` en `src/mundo/reglas.js`, agregando campos sin tocar los que usa el shooter:

```js
cond.terr = { id, de, t, g, i, c, fab, capital, fort, bun, aa }   // fort: 'pie' | 'ruina' | null
cond.caja = { ataca, defiende }
```

Salida, una puerta nueva al lado de `peleada()`:

```js
cerrar(G, B, { gana, A, B: D, obras: { bun, aa, fab } })   // A y D: batallones por tipo que vuelven, ya contados
```

Cuidados que salieron de revisar el código:

- **Hay que cambiar `cierra()` por dentro.** Hoy, si gana el que ataca, resta siempre 1 búnker y 1 antiaéreo; si gana el que defiende, no rompe nada; la fábrica no se toca nunca. Con `R.obras` presente usa esos valores; sin `R.obras`, hace lo de hoy. Así el shooter no cambia.
- `cierra()` arma el ejército con `tropa(R.A)`: si el resultado no trae `flo`, la flota desaparece. Además, el mínimo tiene que mirar la tropa sin la flota, porque hoy la flota cuenta y no se agrega la infantería. Y la del que defiende y pierde se repliega primero, a cualquier territorio propio con lugar: hoy va última y se pierde si el vecino está lleno.
- `guardia()` suma un búnker si la fortaleza está en pie y otro al Reino Celeste en nieve, con tope de 3. No están en el territorio: al cerrar, los búnkeres son el menor entre los que quedaron en pie y `cond.terr.bun`, que sale de `G.T[B.a]` y no de `B.D`. Nunca restar 1 a ciegas. En las capitales no se suma el de la fortaleza, porque la fortaleza está en el campo.
- Se cuentan sólo las obras que vinieron del mapa, marcadas al empezar; lo construido en la batalla no queda. Un búnker se pierde si cae su cañón o su nido. El mismo tope vale para `aa` y `fab`.
- Hospital: no está en el campo. Sigue salvando a la mitad de la infantería caída, dentro de `cierra()`.
- El que defiende y pierde se repliega a un vecino propio por tierra que tenga lugar; si no hay, se pierde todo. Es la regla de hoy. Filipinas, las Antillas, Hokkaido, Groenlandia e Irlanda no tienen vecino por tierra.
- `_ataque()` de la IA acepta 2 unidades: subir a 3 junto con `traba()`. Son cerca del 1 % de los ataques.
- `atacar()` siempre arma una batalla, también contra un territorio vacío: sin tropa, búnkeres ni capital, se cierra ahí mismo sin perder nada.
- La IA compara `fuerza()` contra números fijos (160, `d / 420`, `ya / 900`, `p > 200`). Con los pesos nuevos la guarnición típica pesa más y parecía que había que subirlos. Lo probé (230, 600, 1050, 235) y la guerra se frenó: 26 % ganadas contra 34. **Quedan como están** hasta medir con el juego.
- La IA no construye hospitales ni antiaéreos: 0 en 150 guerras. Hasta que lo haga, esas obras sólo las va a tener el jugador.
- `costa` vale 1 en los 64 territorios. Corregirlo en `tools/mundo/partir.py` antes de darle uso a la flota, en un campo nuevo que sólo lea el RTS: `mapa.js` lo comparte el shooter.
- **El modo de la guerra se guarda** (`G.modo`: adentro o arriba), porque `reglas.js` lo comparten los dos juegos. Sólo con «arriba» valen la chance y el delegar nuevos, el mínimo de 1 para el que defiende, los tres batallones en `traba()` y `_ataque()`, el territorio vacío, la flota aparte y `guardia()` sin el búnker de la fortaleza. Con «adentro» no cambia nada. Sin ese cuidado la prueba del shooter falla: con el mínimo del que defiende sólo 85 de 100 guerras terminan igual que hoy; con los tres batallones, 19.
- Guardado propio, no `mag2100.mundo`. Con versión.
- El golpe a la fortaleza no se juega desde arriba en la primera versión: se delega.

## Chance y batallas delegadas

Hay dos cuentas, para dos usos.

**La que ve el jugador y la que resuelve lo delegado: jugar la maqueta.** `simulador/pelea.mjs` no usa nada de node y juega una batalla en 0,1 a 0,25 s en un núcleo. El mapa la juega 20 veces en segundo plano y muestra cuántas ganó; delegar es jugarla una vez más y aplicar ese resultado. Es lo que hace `index.html` con `maqueta.js`. `pelea()` devuelve también las obras que quedaron enteras (`obras`), y hay que pasárselas a `cierra()`: así jugar y delegar dejan el mapa igual. Con 20 batallas el error típico es de unos 10 puntos.

**La que usa la IA para elegir a quién atacar: una fórmula**, porque la consulta miles de veces por turno.

`p = 1 / (1 + (b/a)^9,6)`, con `a = 60 + Σ peso × unidades` y `b = 52,3 + 1,5 × Σ peso × unidades + obras`.

| infantería | motorizada | blindados | artillería | aviación | única | búnker | fábrica | capital | por defender |
|---|---|---|---|---|---|---|---|---|---|
| 35 | 43 | 55 | 48 | 41 | 105 | 15 | 25 | 85 | cada unidad ×1,5 |

Ajustada con 900 batallas sacadas de 60 guerras simuladas con las reglas de hoy (`muestra.json`), y examinada con 1.070 batallas de otras 60 guerras:

| Dice | 5 | 19 | 41 | 60 | 81 | 97 |
|---|---|---|---|---|---|---|
| Pasó | 16 | 19 | 30 | 64 | 83 | 97 |

Acierta por tramo con hasta 11 puntos de error, pero **en un cruce puntual falla mucho**: 3 de infantería y 2 de blindados contra 2, 1, un búnker y una fábrica daba 54 % y la maqueta lo gana 57 de 60. No mira qué arma le gana a cuál. Por eso no se le muestra al jugador.

La fórmula actual, en esas batallas, dice 65 y pasa 40; dice 79 y pasa 75. El antiaéreo quedó sin peso porque ninguna de esas batallas lo tenía. Ninguna de las dos cuentas mira la facción: cuando entren los sistemas propios hay que sumarla.

## Números de arranque

Todos en `simulador/datos.mjs`. El juego tiene que leer el mismo archivo, para que no se separen.

- **Colas:** cinco a la vez: edificios, defensas, infantería, vehículos y naves.
- **Ritmo:** 20 s cada 1.000 créditos, pagados a medida que avanza. Cada fábrica de más, ×0,8.
- **Caja:** ataca 8.000; defiende 2.000 con patio, usina, refinería y cuartel; capital 5.000; anarquía 1.000; partida suelta 10.000.
- **Cosechadora:** 1.000 por viaje, 40 por segundo cargando, 6 s en la rampa.
- **Litio:** dos campos de 4.000 en cada casa y dos en el medio de `4.000 + 2.500 × industria`. Rebrota 2 por segundo y campo. Desde industria 3, uno del medio es de cobalto y rinde el doble.
- **Energía:** la usina da 100, menos si está dañada. Con déficit se fabrica entre 0,5 y 0,8 y se apagan radar, cañones, antiaéreas y el reloj de la superarma. El nido no.
- **Defensas:** hasta 4 construidas, además de las del territorio. Con el primer búnker viene una usina más, porque el cañón gasta 30 y la base arranca justa.
- **Superarma:** 210 s de carga. En una capital ya está puesta y tira a los 5:00.
- **Vender** devuelve la mitad; **reparar** entero cuesta 15 %. La maqueta todavía no vende ni repara. Un galón al romper 3 veces lo que costás, dos a las 6.
- **Dificultad de la batalla** (propuesta, sin medir): en fácil la computadora decide cada 12 s, no busca el contra y se retira tarde; en difícil decide cada 2 s, elige el contra de lo que ve y va a las cosechadoras. La plata y el daño no cambian. En el mapa los rivales siguen cobrando 0,8 o 1,2 de renta según la dificultad, como hoy.

Daño según blindaje, en %:

| | Infantería | Ligero | Pesado | Aire | Edificio | Defensa |
|---|---|---|---|---|---|---|
| Bala | 100 | 35 | 5 | 35 | 15 | 10 |
| Perforante | 30 | 100 | 100 | 0 | 45 | 45 |
| Cohete | 10 | 50 | 110 | 90 | 35 | 35 |
| Explosivo | 80 | 50 | 35 | 0 | 110 | 110 |
| Antiaéreo | 40 | 30 | 10 | 100 | 5 | 5 |

## Lo medido

Computadora contra computadora, `simulador/`; las salidas están en `simulador/salida/`.

**Batallas de guerra** (900): mediana 5:30; 10 % más corto 4:01, 10 % más largo 9:48. Primera ola, 3:01. Reñidas (20 a 80 % según la fórmula), 6:25. Capitales (71), 9:27, y el que ataca gana 32 %; en la otra muestra son 81, 8:42 y 28 %. Se fabrican 24 unidades atacando y 14 defendiendo. Pico en pantalla: 84 de mediana, 116 en el 10 % más grande, 175 como máximo. La superarma tira en todas las capitales y en ninguna de las otras 829.

**Cuándo termina.** Casi siempre porque la computadora afloja, no porque se quede sin base: de 620 derrotas del que defiende, 615 fueron con el patio en pie. Si la que defiende no se rinde, la mediana pasa de 5:28 a 6:45 (324 batallas).

**El mineral del medio** no se toca en 61 % de las batallas: terminan antes. Falta probar menos litio en casa o el campo del medio más cerca.

**Vuelve**, de lo que entró: ataca y gana 80 %; ataca y pierde 10 %; defiende y aguanta 85 %; defiende y pierde 6 %. Los que pierden vuelven tan poco porque la computadora se retira tarde.

**Obras.** Cada búnker enfrente le baja la chance al que ataca: 33 % sin búnkeres, 25 con uno, 19 con dos (8 cruces parejos, 150 veces cada uno). La fortaleza todavía pesa poco: con la misma guarnición, el que ataca una capital gana 24 % si está en pie y 34 % si está en ruinas (152 asaltos). Lo que más ayuda del golpe es que se lleva la mitad de la guarnición. Hay que subirle alcance o daño antes de la etapa del mapa.

**Cuánto pesa jugar bien.** 180 batallas del jugador, 8 veces cada una, cambiando el daño de su tropa: con ×0,8 gana 44 %, igual 52 % y con ×1,25, 59 %. Jugando igual, en 85 % el resultado es casi siempre el mismo (0-1 o 7-8 de 8). Cambiando el daño, en 20 % la chance se mueve 30 puntos o más.

**Guerras cortas** con la IA en el lugar del jugador:

| | Reglas de hoy (300) | RTS, decide la fórmula (300) | RTS, las del jugador las decide la maqueta (480) |
|---|---|---|---|
| Gana | 40 % | 34 % | 33 % |
| Batallas del jugador por guerra | 16,6 | 14,0 | 15,1 |
| Reñidas o de capital, según la fórmula | 9,3 | 3,5 | 3,9 |
| Facción peor y mejor | 1 y 24 de 30 | 3 y 18 de 30 | 6 y 29 de 48 |

El error de cada porcentaje es de 2 a 3 puntos: la guerra se pone algo más difícil. Contadas jugando la maqueta 20 veces (200 batallas al azar), **las reñidas o de capital son 2,2 por guerra**: la fórmula las infla.

**El problema abierto: pocas batallas reñidas.** La pelea entre ejércitos es muy empinada: una ventaja chica decide. Probé seis repartos de plata, cupo y tamaño de batallón (`variantes.sh`: 454 batallas y 200 guerras cada uno; todo contado con la fórmula, así que sirve para comparar entre filas):

| Reparto | Reñidas, de las mismas batallas | Batallas por guerra | Para jugar por guerra | Gana la guerra |
|---|---|---|---|---|
| El elegido: caja 8.000 y 2.000, cupo 10 + 5 | 25 % | 15,8 | 3,4 | 36 % |
| Batallones de 7 soldados, 3 vehículos, 2 naves | 27 % | 14,9 | 3,6 | 33 % |
| Caja del que defiende, 3.000 | 35 % | 10,5 | 3,0 | 24 % |
| Caja del que defiende, 4.000 | 44 % | 7,8 | 3,3 | 20 % |
| Lo mismo y cupo 16 + 4 | 43 % | 7,3 | 2,8 | 19 % |
| Caja 10.000 y 5.000, cupo 20 + 4 | 40 % | 9,0 | 3,3 | 19 % |
| Caja 12.000 y 8.000, cupo 25 + 3, batallones chicos | 36 % | 5,5 | 2,3 | 25 % |

Emparejar las batallas las hace menos convenientes para el que ataca, y la guerra se frena. Ninguno pasa de cuatro para jugar. Falta probar lo que no es de la batalla: que los rivales junten más antes de atacar o más turnos de guerra con la caja de 4.000. Queda para afinar con personas, que varían mucho más que la maqueta.

**Vivezas** (`vivezas.mjs`, 160 veces cada caso). Son prueba fija: se repiten en cada etapa.

- Desgastar con lo fabricado y retirarse a los 8:00 cuesta más de lo que saca: en 5 contra 5 pierde 1,4 y le saca 0,9; en 6 contra 6, 3,3 y 1,7. Antes del redondeo a favor del que aguanta convenía. Pero contra atacar en serio sigue ganando, porque ahí se pierde casi todo (4,4 y 5,8): **abierta**. Falta ver si la computadora, retirándose antes, lo empareja.
- Encerrarse conviene cuando el que defiende es mucho más débil: 4 contra 6 aguanta 33 % en vez de 6. Con 6 contra 8, no: 26 en vez de 57. **Abierta.**

**Qué más cambió por los resultados.** Sin cupo, sentarse a fabricar rendía. El que defendía ganaba con sólo quedarse quieto: ahora la máquina que ataca espera a tener con qué, la que defiende contraataca cuando una ola fracasa, y su caja bajó de 4.000 a 2.000. La fábrica del territorio pasó a estar en pie; antes sólo aceleraba y no pesaba nada.

**Límites de la maqueta:** línea recta, 4 pasos por segundo, sin obstáculos, niebla, casas, ingenieros, pozos, ventas, reparaciones, aplastar infantería, clima ni flota, y una sola bestia para todos. Los sistemas de las facciones se probaron en otra maqueta, con otra economía, así que sus números hay que rehacerlos.

## Las bestias

En `src/facciones/bestias.js` no son todas un tanque grande. Para la etapa del mapa:

| Bestia | En el campo |
|---|---|
| Gliptodonte, Centinela III, Mecha III, Kiboko | entran por el borde y se manejan |
| Onagro, Dragón del Canal | se despliegan al lado del patio y tiran de lejos |
| Ala de Obsidiana, Hijos del Cóndor | pasan volando y dejan tropa detrás del frente, hasta que las derriban |
| Brigada del Martillo | cinco de infantería pesada |
| Leviatán | no entra: tira andanadas contadas desde afuera, como ya hace en el shooter |

La maqueta y la fórmula necesitan un peso por facción.

## Arquitectura

Carpeta `shooter/rts/`, segunda entrada del mismo paquete y del mismo `dist` (`rts.html`), para no subir de nuevo los 162 MB de modelos. JS estimado: 1,2 a 1,6 MB.

```
shooter/rts/
  rts.html  main.js  rts.css
  nucleo/     partida datos grilla campos unidades armas edificios economia vision superarmas ordenes guardado   (sin three, corre en node)
  ia/         general planes delegado   (delegado = simulador/pelea.mjs)
  mapa/       pantalla convoy parte   (sale de src/hud/mundo.js, sin HudSystem ni war)
  puente/     entrada convoy salida
  facciones/  una por bando: números y ganchos, con una perilla de fuerza
  vista/      camara instancias poses bases litio niebla efectos sonido
  mando/      raton seleccion barra radar avisos
  pruebas/    *.mjs
```

| Se importa tal cual | Con cambios | No se usa |
|---|---|---|
| core (menos input), physics, materials, sky, `cielos.js`, `noise.js`, fichas de facción | `mundo/mapa.js` (costa), `reglas.js`, `ejercito.js`, `hud/mundo.js`, `hud/ejercito.js`, `hud/util.js`, `hud/iconos.js`, render, audio, fx, world, maps, terrain, terrenos, naturaleza, detalles, kit, obras, nav, modelos, soldiers, vehicles, fijas, bestias | war, bots, el resto del hud, player, weapons, puestos, escuadron, input |

**La pantalla del mapa es el trabajo escondido más grande.** Las reglas son aparte, pero lo que se toca (mapa con zoom, hoja del territorio, reclutar, elegir con qué atacar, pactos, parte) vive en `src/hud/mundo.js`, que es un pedazo de `HudSystem`. Es lo primero de la etapa del mapa.

Para el arenero:

- `engine.input.enabled = false` antes de `engine.init()`: si no, el primer clic captura el mouse.
- La resolución que baja sola cuando va lento (`_perf`) vive en el HUD: pasarla a core.
- El oyente del audio va en el punto que mira la cámara, no en la cámara.
- `tools/build.mjs` tiene una sola entrada y borra `dist`: agregar la segunda.
- Los edificios nuevos no se agregan con `addStatic`, que rehace todo el árbol de colisión (240 a 555 ms medidos).

Los cambios sólo agregan, con el valor de hoy por defecto, para no romper el shooter publicado. Si conviven, se le suma un botón a su menú.

- **Simulación:** 20 Hz fijo, azar con semilla, órdenes como datos. De ahí salen el guardado, la repetición y las pruebas. Fijar el paso antes de balancear.
- **Caminos:** campo de flujo en grilla de 3 m, uno por orden de grupo (medido: 2,4 a 7,3 ms en los campos de hoy; estirados tienen 2,25 veces más celdas), repartido entre pasos. Marcar un edificio cuesta 0,06 ms. Obras en grilla de 6 m.
- **Blancos y separación:** 400 unidades, 1,0 y 0,6 ms por paso (medido).
- **Mando:** atacar en movimiento con una tecla y con clic derecho sobre el enemigo, guardia, patrulla, cola con Mayús, dispersar, saltar al último aviso, cosechadora quieta. Grupos con Ctrl+número, frenando la tecla (probado en Chrome; falta en Firefox, Safari y dentro del artifact), y Mayús+número como respaldo. Ctrl+W no se puede frenar: no usarlo.

### Dibujo

Hoy, sumar 400 unidades lleva la escena de 285 a 1.085 dibujos en calidad baja y de 430 a 1.630 en alta (6,7 millones de triángulos). La imagen de la tapa usa 676 dibujos y 5,76 millones de triángulos. Meta: 150 dibujos y 1,3 millones. **La velocidad en una placa de verdad no está medida.**

- Cuarto nivel de detalle: 500 triángulos por soldado, 2.000 a 2.500 por vehículo, 4.000 por bestia y 6.000 a 8.000 por fortaleza. La fortaleza hace falta en la primera batalla, porque es el patio, y hoy no baja de 22.600 a 47.500. Hoy el nivel más bajo es de 1.500 y 8.700, y el tanque del Reino Celeste tiene 18.500. Texturas de 512.
- Instancias, con las poses de `soldiers.js` grabadas en una textura de huesos. Torreta y retroceso por instancia.
- Preset «desde arriba»: sin prepaso, oclusión, reflejos ni desenfoque; una sola sombra ajustada a lo visible.
- Infantería dibujada 1,5 a 2 veces más grande. Anillo y forma por bando: Unión, Albión y Roma, y Comuna y Shogunato, tienen colores parecidos.
- Modelos sin las armas en primera persona: 24 a 28 % menos de bajada por facción.

- **Edificios del mod.** Son 20 y no están en el shooter: están en la rama del mod. `tools/modelos/convertir.py` necesita otra ruta, aceptar mallas sin huesos y el nombre `_normal_pdx`. Salen a medida de la grilla de 6 m, con tinte por bando y un estado dañado. Es la primera tarea de la primera batalla.
- **Modelos nuevos:** cosechadora, cuartel, mineral, ingeniero (el soldado de apoyo sin arma y con otro casco) y artillería móvil (el obús de hoy está clavado en una plataforma: va sobre el chasis del explorador).

### Terreno

| Territorio | Campo | Cantidad | Hasta que esté |
|---|---|---|---|
| estepa | Estepa | 9 | primera etapa |
| puerto | Puerto | 8 | etapa del mapa |
| desierto | Desierto | 10 | etapa del mapa |
| nieve | Paso | 13 | Estepa con cielo de nieve |
| selva | Selva | 10 | Estepa con lluvia |
| ciudad | Punta | 10 | Puerto |
| costa | Estrecho | 4 | Puerto |

- Más de la mitad de las batallas caen en campos que llegan después: entre 51 y 59 % según la muestra. Por eso los reemplazos se avisan en el mapa.
- Se estira la función de altura 1,5 veces (`h(x/1,5, z/1,5)`): 224 a 420 celdas edificables por base y 72 a 109 s para cruzar en tanque (medido). Los conjuntos de edificios no se estiran: cada `build(K)` se rehace.
- `flushKit()` funde los edificios por material y sector: no tienen vida ni dueño. Sacarlos como entidades es una tarea de la primera batalla.
- Punta sola tiene 952 mil triángulos en obras y sus vehículos alcanzan el 44 % del campo: podarla o reemplazarla.

### Sin verificar

Que se pueda pasar de una página a otra dentro del artifact, y las teclas ahí adentro. Se prueba en el arenero. Si no se puede, un solo `index.html` que elija la entrada por `#nombre`.

## Superarmas en cuatro moldes

Golpe (Fuego de Prometeo, Solsticio de Guerra en trazo, Compuertas en franja), mancha que queda (Selva de Acero, Lluvia Larga), robo (OPA Hostil, Águila de Arbogast; CyberShogun aparece) y apagón (Gran Rotura, Estrechos Cerrados). La Lluvia Larga frena y no tira rayos, para no copiar la tormenta del Red Alert 2.

## Pruebas automáticas

| Prueba | Pasa si |
|---|---|
| repite | misma semilla y mismas órdenes dan el mismo final |
| ritmo | primer tanque entre 1:45 y 2:15 |
| contras | se mantiene cada signo de la tabla de unidades |
| batallas | 200 partidas sin trabarse, menos de 10 % por reloj |
| vivezas | ninguna le gana a jugar normal (hoy fallan dos: desgastar y retirarse, y encerrarse siendo mucho menos) |
| obras | con un búnker más, el que ataca no gana más: 8 cruces, 150 veces |
| puente | 10.000 finales al azar, con flota, hospital y Roma: no vuelve más de lo que entró, salvo las dos excepciones |
| chance | la maqueta contra el juego en 30 cruces fijos: no más de 10 puntos de error de promedio |
| delegar | delegar y la batalla entre computadoras devuelven lo mismo, tropa y obras, con 5 puntos de margen |
| guerra | 200 guerras, 13 a 20 batallas por guerra, gana entre 30 y 50 % |
| base llena | un grupo de 40 cruza una base completa sin trabarse |
| shooter | 100 guerras con la misma semilla terminan igual que antes, y los siete campos abren sin errores |

El repo hoy no tiene pruebas: `package.json` sólo trae `dev` y `build`.

## Legal

Las reglas de un juego son libres. No se usan nombres, dibujos, sonidos, música, voces ni siluetas de EA, y no se copia código de EA ni de OpenRA, porque su licencia obligaría a publicar todo el juego con la misma.

## Simulador

Con node 22, desde `simulador/`. `./todo.sh` vuelve a medir y lo deja en `salida/`: unos 21 minutos con cuatro núcleos. `./variantes.sh` prueba los otros repartos.

```
node batalla.mjs 40        # batallas armadas
node vivezas.mjs 160       # las trampas
node economia.mjs          # ritmo de una base sin enemigo
node combate.mjs           # quién le gana a quién
node suelta.mjs 24         # partida sin guerra
node presets.mjs 200       # los cuatro ejemplos de la página
node mano.mjs 60 0         # cuánto pesa jugar bien
node guerra.mjs 300        # guerras enteras
node abiertas.mjs 200 300  # cuántas de esas batallas quedan abiertas, con la maqueta
node pruebas.mjs           # búnker de más, fortaleza en ruinas, sin rendición
./variantes.sh             # otros repartos de plata y cupo
```

`reales.mjs`, `ajuste.mjs` y `examen.mjs` ajustan y examinan la fórmula; el orden está en `todo.sh`. Después de tocar `datos.mjs`, `motor.mjs` o `pelea.mjs` hay que empaquetar de nuevo lo que usa la página y correr `presets.mjs` (sus números van copiados en `index.html`):

```
npx esbuild pelea.mjs --bundle --minify --format=iife --global-name=Maqueta --outfile=../maqueta.js
```
