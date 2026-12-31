# Borradores de Alta Mar (HSN) y Roma (NRE)

Primera versión jugable de las dos, escrita para ver si la base alcanzaba. Son copias sueltas: no se cargan en el juego. Se borran cuando la facción de verdad esté en `src/`.

**Son de cuando a cada una le faltaba algo, y eso ya no va.** Hoy las dos tienen todo lo de las demás, su ventaja, su unidad única y su poder (`../hojas/NRE.md`, `../hojas/HSN.md`). No se arregla el borrador: se empieza de `COMUN` con `ventaja: VENTAJA.XXX`, y de acá se copian estos pedazos.

## Qué sirve todavía

**Roma**, para el águila (paso 2c):

| De dónde | Qué | Cómo queda |
|---|---|---|
| `NRE.src-nucleo-propio.js:21` | los números de legión, I, V y XII | igual |
| `:27`, `deCual` | de qué legión es ese soldado | igual |
| `:31`, `:41` | el cabo; cuándo tiró o recibió por última vez el grupo | igual |
| `:98-99` | sumar uno a la legión; dónde está el medio | sin el campamento |
| `:169` | sacar de la lista al que cae, y vaciarla si era el último | se le suma perder el águila |
| `NRE.src-facciones.js:48`, `:55` | una tarjeta por legión; el clic que agarra a todos | las frases son otras |
| `NRE.src-vista-propio.js:16` | el cartel con el número arriba del grupo | igual |
| `:115`, `hilera` | poner dos legiones una al lado de la otra | sólo si después se quiere |

**No sirve**: legiones de seis y nada más, plantarse con escudo de frente, acampar y comer, la tierra pelada, darle la tierra, la Colonia, la Famosa que no obedece, los precios y las cuentas de la computadora. El escudo de frente ahora es del **Testudo**, y es otra cosa: los tiros los recibe él.

**Alta Mar**, para el flete (paso 2c) y el peaje (con el agua):

| De dónde | Qué | Cómo queda |
|---|---|---|
| `HSN.src-nucleo-propio.js:26`, `flete` | la cuenta por metros al cuadrado | 3,5 y no 5,5 |
| `:29-33` | si tiene ruta, cuántos van a ese pueblo, cuánto se perdió ahí | el tope ya no es por pueblo: es por etapa |
| `:47-65` | dónde para, zarpar, navegar sin avisar, llegar y cobrar | sin la mitad para el pueblo ajeno, ni los de nadie: sólo pueblos propios |
| `:124-127` | le tiraron: al puerto más cercano, y sale a los 10 s | igual, con pueblo propio o Centro |
| `:134-141`, `cayo` | el que lo rompe se queda con la carga | sin las casillas |
| `:149` y `:154` | mandarlo a mano lo saca de la ruta; el verbo | la W se llama Flete |
| `:40`, `peaje`, y `ojo` en `HSN.src-facciones.js` | cuánto pagaría ese grupo si entra, dicho antes de entrar | **para los faros y el Leviatán**, que lo hace el agua: la quinta parte y no la décima |
| `HSN.src-vista-propio.js:10`, `:18`, `:21` | la ruta pintada según lo que se perdió, y en el radar | ahora la ve también el rival |

**No sirve**: no tener gente a pie, ocho obreros, la Barcaza y la Arponera, el Astillero en lugar del Cuartel, las aduanas de los pasos, no tomar pueblos, tapar los vacíos, comerciar con los del otro.

**De los hallazgos de abajo**, los que eran de los ganchos están arreglados (`../CONTRATO.md`, parte 13) y sirven a cualquiera. Los que discuten una regla de la hoja vieja (el señuelo, girar gratis, los dos cohetes, la comida, la Famosa, los pueblos vacíos, perder a los 21:00, el puerto) ya no tienen de qué. Queda uno para tener en cuenta: **el peaje pesaba poco para el lugar que ocupaba**, y hay que medirlo de nuevo en los faros.

Abajo, lo que encontró cada una en su momento.


## Roma (NRE)

- **No hay forma de que el gesto se quede con una unidad: el general y la facción se la pelean** (rompe; src/nucleo/estratega.js:637 (`ordena`) y src/nucleo/propio/comun.js:20 (`ia`)). Sumar `ia.ordena(E, ids, g)`, que devuelve a quiénes se les dice; null en la común. Está hecho en mi copia: comun.js:20 y estratega.js:637-638. viejas.mjs entera da igual. Falta ponerlo en CONTRATO parte 8 y en la lista `TODAS` de pruebas/propio/mentira.mjs:113, y que la orden de ir a curarse (estratega.js, en `reserva`, un `P.orden` directo) pase por el mismo lugar.
- **Un edificio que se levanta solo se ve y se avisa como si lo hubieran volado** (rompe; src/nucleo/partida.js:111 (`desarma`), src/mando/hud.js:146-148, src/vista/efectos.js:209, src/vista/sonido.js:132). `P.desarma(e, seVa = false)` que ponga `seVa: 1` en el evento `muere`, y que hud.js:146, efectos.js:209 y sonido.js:132 lo traten como a la unidad que se saca: sin derrumbe, sin mancha y sin aviso. `demoler` sigue como está.
- **Con el clic derecho, la pantalla no dice que la orden queda para después** (molesta; src/mando/entrada.js:112-119 (`ordena`)). En `entrada.ordena`, si `P.luego`, avisar en ámbar con `frasea` y callar la frase de «voy». Y con `P.conLey` y tropa elegida, preguntar `P.puede` del mover en lo que se apunta y poner el rótulo, como ya hace `verbo.js` en `mira()`.
- **Señuelo: una sola unidad cara y quieta atrás le da vuelta el escudo a la legión** (rompe; plan/facciones/FACCIONES.md, hoja NRE regla 2; src/nucleo/propio/NRE.js:79 (`gira`)). Que gire hacia el lado donde hay más tropa, y sólo si vale una vez y media lo que ya tiene de frente (más 100), sin contar a los que ya tapa otra legión a menos de 30 m. Lo probé en una copia aparte: con el mismo Explorador gana 20 de 20 contra 5, 6 y 7, y tres en hilera siguen perdiendo en dos puntas (15 de 20 contra 18, ninguna contra 20). En el borrador quedó como dice la hoja.
- **Girar de a poco es gratis: rodearla no la abre nunca** (molesta; FACCIONES.md, hoja NRE regla 2; src/nucleo/propio/NRE.js:79). Sumar lo girado en los últimos 3 s y abrirla cuando pasa de 45 grados, o ponerle un tope de giro por segundo. Que la hoja lo diga así.
- **Pasar a Villa empeora la legión: los dos cohetes obligados la hacen perder con seis fusileros** (molesta; FACCIONES.md, hoja NRE regla 1; `cosa` y `sale` en src/nucleo/propio/NRE.js). Decidirlo en la hoja: que los cohetes se elijan al encargarla (dos botones, `leg` y otra clave), o que desde Villa sean seis fusileros y dos cohetes, o que el cohete también tire algo contra la gente.
- **Sin Huertas y sin legiones no hay comida: el que pierde una no vuelve** (molesta; FACCIONES.md, hoja NRE reglas 1, 3 y 8; `manera` en src/nucleo/propio/NRE.js). Lo mínimo en la hoja: que perdida la última legión la siguiente salga más barata, o que el Foro dé un hilo de comida mientras no haya ninguna. Parte también es del general, que manda de a una.
- **La computadora casi nunca llega a tener una Famosa para darle la tierra** (molesta; FACCIONES.md, hoja NRE «Está bien cuando» y regla 7; `gesto` en src/nucleo/propio/NRE.js). Primero que las legiones le duren (hallazgos del señuelo y de la comida). Después volver a medir y recién ahí tocar 500 y 1.200, o la hora de las 22:00.
- **`contesta` anota antes de saber si el núcleo cumple la orden** (molesta; src/nucleo/propio/reglas.js (`manda`); src/nucleo/propio/NRE.js:112 (`saldra`)). Que `manda` pregunte primero `puede` con la orden ya cambiada, y llame a `contesta` con `deveras` sólo si va a salir; o un gancho `cumplida(P, b, o)` después.
- **`contesta` no ve las órdenes propias: la desobediencia se escribe dos veces** (detalle; src/nucleo/propio/reglas.js; `contesta` y `hace.planta` en src/nucleo/propio/NRE.js). Que las órdenes `propio` con `ids` pasen también por `contesta`, o decir en el CONTRATO que lo de la desobediencia va en una función que llaman los dos.
- **`_tropa` no deja decir para dónde se queda mirando un grupo, ni en qué filas** (molesta; src/nucleo/formacion.js (`_tropa`); src/nucleo/propio/NRE.js:63 (`forma`)). `P._tropa(b, { …, rumbo, filas, callada })`: `rumbo` dice para dónde miran, `filas` cuántas, `callada` no manda el aviso de llegada. La necesita cualquiera que se plante.
- **El motivo del botón grande sale cortado por abajo** (molesta; src/mando/propio.css:7-9). `.verbo .grande:has(small:not(:empty)) .ic{width:1.5rem;height:1.5rem}`. Probado en la página: pasa a 14, 16,6 y 19,1 px y se lee entero. Que pantalla.mjs mida también el alto, con `#dos`.
- **pruebas/facciones.mjs se pone en rojo con la primera facción que use los ganchos** (rompe; pruebas/facciones.mjs:44 y 70). En la 44, aceptar `arranca gesto propio mal` cuando la facción tiene `tarjeta`; en la 70, dejar afuera también `src/vista/propio`. Lo probé en una copia de la prueba, que después borré: «16 controles bien». Y dejar un solo tope de letras.
- **ley.mjs exige que cada verbo salga de una mano al voleo, y los que piden calma o fama no pueden** (molesta; pruebas/propio/ley.mjs, «los N verbos salieron por P.orden»). Que `XXX.mjs` pueda exportar `pone(P, b)`, un arranque preparado que se aplique igual al grabar y al repetir; o `aparte = ['tierra']`, y que ley.mjs corra ella misma la prueba de esos verbos.
- **todas.mjs no corre la prueba propia de cada facción** (detalle; pruebas/todas.mjs:4). Sumar a `TODAS` un `propio/XXX` por cada clave de `LEYES` que tenga su archivo.
- **Los textos de un «no» y de un «después» sólo aceptan {n}, y en el «después» sale siempre 1** (molesta; src/mando/razones.js:53 (`suNo`); src/mando/verbo.js:36 y 50). Pasar `this._d(P.noEn)` en los dos lugares, y que `suNo` complete con datos que deje la ley (`P.noDatos = { leg: 'XII' }`), con el mismo `llena` de los avisos.
- **La frase de «mal» no suena si la facción no tiene malos momentos con reloj** (detalle; src/mando/propio.js (`avisa`)). Un campo `frase` en cada aviso (`aguila: { mio, suyo, frase: 'mal' }`) que `avisa` pase a `habla`.
- **Faltan piezas: abanico, cartel con letras y tarjetas fijas** (molesta; src/vista/propio/piezas.js; `propio.cuenta` en src/mando/propio.js). Dos piezas, `abanico(x, z, giro, medio, r, { color })` y `cartel(x, z, 'XII', { color })`; y que `cuenta` pueda ser una lista de hasta tres, con un estado en palabras.
- **La losa gris tapa los anillos de los que están parados arriba** (detalle; src/vista/propio/gris.js:11 (`LOSA = 0.4`)). Para lo que se pisa, una losa de 0,05 m o dibujarla antes que las marcas del suelo.
- **`cupo` se llama antes de que exista `P.propio[b]`** (molesta; src/nucleo/partida.js:244 (`arranca`), src/nucleo/economia.js:31 (`poblacion`)). Una vuelta antes, sólo para que cada ley arme su `P.propio[b]`; o escribirlo en el CONTRATO al lado de `cupo`.
- **Otra orden de la hoja que hubo que decidir: qué es «irse»** (detalle; FACCIONES.md, hoja NRE regla 6; `noSeVa` en src/nucleo/propio/NRE.js). Escribir en la hoja las dos cosas como quedaron, o corregirlas.
- **La tarjeta del inicio le habla al rival** (detalle; FACCIONES.md:1098-1122, tarjeta de NRE; src/facciones/NRE.js). «Le entran por dos lados, o con Artillería. Y la del águila encendida no se va enseguida: que no te la cierren por atrás».
- **El «no» corto del botón chico no dice nada** (detalle; src/mando/propio.js:110-112 (`CORTO`)). Que `propio.no` acepte `[largo, corto]`, por ejemplo ['Eso lo pide una Famosa', 'Sin fama'].

## Alta Mar (HSN)

- **El general no juega para el que no toma pueblos: nunca sale, no pone otro Centro y no sabe dónde pararse** (rompe; src/nucleo/estratega.js:474 (atacar la base), 458-459 (a quién socorre y el frente), 245-257 y 266 (segundo Centro)). Dos ganchos en `ia`: `base(E)`, que contesta si ya se puede ir a la base (por defecto, la mayoría de pueblos), y `lugares(P, b)`, los sitios que cuentan como propios para el frente, el socorro y el segundo Centro (por defecto, los pueblos propios; para HSN, los pasos con aduana y los puertos con ruta).
- **No se le puede decir al general que una unidad ya tiene trabajo: se lleva las barcazas de la aduana** (rompe; src/nucleo/estratega.js:155 (`mira`) y 639 (`reserva`); el parche, en src/nucleo/propio/HSN.js, `APARTE` y `aparta`). Gancho `ia.aparte(P, b, i)` (sí o no) leído en `mira()`: a ésas las cuenta en `E.n` pero no entran en `ej`. O dos métodos públicos, `E.aparta(ids)` y `E.suelta(ids)`.
- **`P.sube` no acepta un pueblo de nadie: la regla 6 (puerto) no se puede hacer sin tocar el núcleo** (rompe; src/nucleo/partida.js:272 (`sube`)). Pasar ese cambio a unido, y que el núcleo baje solo a los que están adentro cuando el pueblo cambia de mano. Hoy lo hace mi ley en `cayo`, y el que se olvide deja unidades encerradas.
- **`contesta` con `deveras` corre antes de saber si la orden sale: la ley anota cosas de órdenes que nunca pasaron** (rompe; src/nucleo/propio/reglas.js:79 (`P.ley[b].contesta(P, b, o, deveras)`)). Llamar a `contesta` con `deveras` falso, dejar que el núcleo decida, y recién si la orden salió llamar a un gancho nuevo `hecho(P, b, o)`, que es el que puede anotar.
- **El panel dice «Le gana a: undefined / Le teme a: undefined» con una Barcaza elegida** (rompe; src/mando/panel.js:134). En panel.js:134, tomar primero `cosaDe(de, clave)`: `gana`, `pierde` y `mas` de `propio.cosas`, y si no hay, no poner el renglón. Documentar `gana` y `pierde` en src/facciones/index.js:55. Que ley.mjs o pantalla.mjs busque «undefined» en el panel con cada tipo de la facción.
- **El que no toma pueblos pierde solo a los 21:00** (molesta; plan/facciones/FACCIONES.md, HSN regla 11; src/nucleo/economia.js:103-106 (`domina`)). Una regla que la corte con lo suyo: mientras Alta Mar cobra en un paso que es pueblo (salar, ruinas, estación), ese pueblo no cuenta para la cuenta de los cinco. O decir en la hoja y en la tarjeta que contra esa cuenta hay que voltear uno.
- **El peaje pesa muy poco para el lugar que ocupa en la facción** (molesta; plan/facciones/FACCIONES.md, HSN regla 10). No subir todavía el porcentaje: primero arreglar lo del general (hallazgos de arriba), porque la aduana no dura. Si después sigue bajo, probar el tornillo que dice la hoja, hasta 15 %.
- **El rival no ve «Peaje: 134» antes de entrar: un verbo sólo lee los `clic` de su propia facción** (molesta; src/mando/verbo.js, constructor (`this.clics = suyo(this.P, this.b).clic`) y `mira()`). Campo `propio.ojo(P, b, ids, x, z)` que se le pregunta a la facción del otro y devuelve un texto que se suma al cartel del cursor. La cuenta ya está hecha: `peaje(P, b, ids)` en src/nucleo/propio/HSN.js.
- **El clic derecho en el radar no pasa por los verbos: con cargueros manda a mover y no a comerciar** (molesta; src/mando/radar.js, `pointerdown` con el botón derecho (`this.entrada.apunta(null, p.x, p.z, -1, …)`)). En el botón derecho del radar, preguntar primero por los `clic` con el pueblo o el edificio que haya a menos de `CERCA`, y sólo si ninguno contesta, mover.
- **facciones.mjs no conoce los textos ni la carpeta del modo, y da mal para cualquier facción que los use** (molesta; pruebas/facciones.mjs:44 y 71). Sumar a las claves conocidas arranca, gesto, propio y mal (con tope 80), aceptar en `tipos` cualquier tipo de TIPOS o de `propio.cosas`, y sacar src/vista/propio/ de la búsqueda igual que se saca src/nucleo/propio/.
- **Con el mouse encima, el botón del verbo ya apretado no se lee: letra oscura sobre verde oscuro** (molesta; src/mando/propio.css:12-13). `.verbo button:not([aria-pressed=true]):hover{…}`, como ya hace estilo.css:130 con `.ordenes`.
- **El renglón de abajo del botón grande sale cortado, y dice «Elegí quién»** (molesta; src/mando/propio.css:7-9 y 11; src/mando/propio.js:112). Darle al `.grande` lo que ya tiene `.otro:has(small:not(:empty))`: ícono más chico cuando hay renglón. Sumar al verbo un campo `elegi: 'Elegí cargueros'`. En pantalla.mjs, comparar también scrollHeight con clientHeight.
- **El cartel de un pueblo manda a tomarlo aunque la facción no pueda** (molesta; src/mando/razones.js:229 (`comoSeToma`) y src/mando/consejos.js:158). Campo `propio.pueblo(P, b, p)` con la frase propia («+40 por punta. Van 0 de 5»). Si la ley no toma nunca, que no salga ni ese texto ni el consejo de mandar a uno.
- **El nombre propio de un edificio sale en el botón pero no en su panel: el Astillero dice «Cuartel»** (molesta; src/mando/panel.js:76 (`_ficha`, `titulo = f.n`) y 134). Que esos títulos salgan de `nombre(clave, eco, fac)`, que ya mira `cosaDe`, y no de `f.n`. Revisar también las tarjetas de varios elegidos (143) y los avisos de perdida.
- **El puerto en un pueblo vacío casi no protege, y adentro el carguero no se puede mandar** (molesta; plan/facciones/FACCIONES.md, HSN regla 6). En la hoja: mientras haya un carguero adentro, ese pueblo tarda el doble en tomarse. En la pantalla: elegir el puerto y mostrar los de adentro, con un clic para sacarlos.
- **La ruta más larga cae al lado de la base del otro: gratis en la tregua y perdida entera al terminar** (molesta; plan/facciones/FACCIONES.md, HSN reglas 3 y 4). Que en la tregua no se pueda trazar a un pueblo que esté adentro del círculo de la casa del otro, o que ahí se pague la mitad hasta 2:30.
- **El aviso de «llegaron» suena en cada punta de cada ruta** (molesta; src/nucleo/partida.js:190; el parche, en src/nucleo/propio/HSN.js:52 (`navega`)). Que `P._tropa` acepte `callado: 1` y arranque el grupo con `avisado` en verdadero.
- **La computadora de las demás no sabe contestar a una aduana: no hay cómo decirle «pagá, rodeá o rompé»** (molesta; src/nucleo/estratega.js:400-406 y 494-495 (`presa`); ganchos `ia.trato` e `ia.flanco`). Gancho `ia.estorba(P, b)` que devuelva `[{ x, z, r, cuesta, id }]`. El general suma `cuesta` a los destinos de adentro, busca la vuelta si es corta, y pone `id` como objetivo del grupo grande cuando está solo. Que cruces.mjs cuente las tres respuestas.
- **No hay lugar para lo propio en el radar ni en la hoja del final, y en el campo van sólo números** (detalle; src/mando/radar.js (`_propio`), src/mando/final.js:55, src/vista/propio/piezas.js:43 (`numero`)). `Vista.radar(g, px)` opcional, llamado después de `_propio`. `propio.final(P, b) => [[nombre, valor]]` para sumar renglones. Y que `numero` acepte `de` para escribir «3/5».
- **En la repetición quedan los botones de los verbos, apagados y pidiendo «Elegí quién»** (detalle; src/mando/propio.js, constructor de `Propio` (la caja `.verbo`)). No armar la caja, o esconderla, cuando se está mirando una partida. Dejar el contador, que ahí sí sirve.
- **El que juega contra Alta Mar no lee cómo se le gana** (detalle; src/mando/propio.js, `opcion()`). Mostrar también la línea 3 de la tarjeta del rival, con un «Contra Alta Mar:» adelante.
- **`lazo` de una unidad nueva es el id del edificio, y no se sabe cuándo nació** (detalle; contrato, parte del estado por unidad (`lazo`); src/nucleo/propio/HSN.js (`conRuta`, `gen`)). Que nazca con `lazo` -1 y el edificio venga como dato de `entra`. O avisarlo en el contrato con un ejemplo, y agregar `P.nacio[i]` con la hora.
- **El paso del medio se llama «Campo abierto» y el pueblo de ahí, «Las ruinas»; y los pasos están 3 m corridos de la hoja** (detalle; src/nucleo/mapa.js:274). Nombre del paso 0: «Las ruinas». Corregir en la hoja los lugares y el 41.
- **Sobre un pueblo que es paso, el clic derecho con una barcaza no cobra: ataca** (detalle; src/facciones/HSN.js, `propio.clic` (aduana); hoja, «Una barcaza y clic en un paso»). Decidirlo en la hoja. Propongo que el clic derecho en el pueblo de un paso vaya a cobrar, y que para atacarlo se use la A.
