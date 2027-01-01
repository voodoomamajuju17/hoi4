# Contrato de la Vuelta 0: los ganchos del modo con facciones

Para los que programan a la vez sin hablarse. Si algo no está acá, no se inventa: se anota y se pregunta. Rutas desde `rts/`. **N** = `src/nucleo/`. Los renglones `archivo:123` son los del juego de antes de los ganchos (los que cita `plan/facciones/FACCIONES.md` son de uno más viejo todavía): en el núcleo de ahora ya no coinciden, y se busca por el nombre de la función.

**Qué hay.** Los ganchos están **programados y probados**, los tres pedazos en una sola copia: el núcleo (partes 2 a 7), la computadora (8) y la pantalla (9). Las diez tienen su ley en la lista, con su ventaja puesta (los números, en `N propio/ventajas.js`). Seis son la común con eso y nada más (`EFE NRE ZAL SHD APF HSN`); `NAS`, `ZJP`, `ASC` y `FCU` ya se rehicieron: parten de `SOLAS.XXX` y suman su poder. Lo que manda hoy es `FACCIONES.md` y `hojas/XXX.md`; **donde este texto cite una regla de FACCIONES.md que ya no está ahí, es de la hoja vieja** (en git, `b61facb5`), y el gancho sigue valiendo. Si este texto y el código dicen cosas distintas, vale el código y está mal el texto. Los números que no salen de FACCIONES.md ni del código dicen «a ojo».

**El juego es sólo para PC**, con mouse y teclado, en pantallas de 1280×720 a 2560×1440. Nada de lo nuevo se piensa, se programa ni se prueba para los dedos ni para una pantalla chica. Lo que ya hay para teléfono queda como está, y no se toca.

**Dos facciones ya se escribieron en borrador contra estos ganchos**, Alta Mar y Roma, para ver si alcanzaban. No están en el juego; qué sirve todavía de cada una, en `borradores/LEEME.md`. Lo que les faltó o les estorbó se arregló, y lo que cambió desde la primera versión de este texto está junto en la parte 13.

Dónde está cada cosa: comparaciones a mano, 1 · modo, archivos, estado, huella y repetición, 2 · efectos, 3 · la ley función por función, 4 · la orden propia, 5 · tipos, faenas, pueblos y gris, 6 · reglas iguales, 7 · computadora, 8 · pantalla, 9 · hoja por hoja, 10 · lo que no entra limpio, 10.4 · pruebas, 11 · qué dijo la crítica y dónde quedó, 12 · qué cambió después de los dos borradores, 13 · la Comuna, la Unión y lo que salió al juntarlas, 15 a 17 · lo común de las únicas y de los seis poderes que faltan, 21 · las ventajas, 18 · **qué gancho nuevo hace falta, 19**.

## 0. Lo que no se negocia

1. **El juego público no cambia.** Sin el modo prendido, 37 partidas dan la **misma huella** que la base, minuto a minuto, y en la pantalla no hay ni una letra distinta.
2. **El núcleo no pregunta siglas.** Ni `fac === 'EFE'` ni nada parecido adentro de `src/nucleo`, salvo la lista de `N propio/index.js`.
3. **Una sola llave:** `P.conLey` (0 o 1). Lo nuevo que cuesta tiempo o cambia algo va detrás de ella. Lo que no va detrás tiene que dar **el mismo número, bit por bit**: ×1, `Infinity`, 0, o la misma cuenta escrita en otro archivo y en el mismo orden.
4. **La ley no guarda nada.** Es un objeto congelado de funciones y datos. Lo que cambia vive en `P`.
5. **Todo lo que manda una persona pasa por `P.orden`.** Adentro de una orden se usa `P._tropa`, nunca `P.orden`.
6. Cuentas con `cuentas.js`; azar sólo `P.azar` (la computadora, el suyo: `E.z`); listas siempre recorridas por número.
7. **A ninguna le falta nada.** Una ley nace de `COMUN`, suma lo suyo, y llama primero a la función común (`COMUN.cosa`, `COMUN.segundo`, `COMUN.toma`, `COMUN.cura`…). El que no aprieta su W juega la misma partida, paso por paso, que con la ventaja sola: es lo primero que mira su prueba.

### Quién hace qué

| | Archivos suyos, y de nadie más |
|---|---|
| **A · el núcleo** *(hecho)* | todo `src/nucleo`, `pruebas/propio/*`, `pruebas/siempre.mjs`, `pruebas/edificios.mjs`, `pruebas/todas.mjs`, `ARQUITECTURA.md`, `README.md`, y el mínimo de 9.0 |
| **B · la computadora** *(hecho)* | `N estratega.js`, el comentario de `trato` en `N propio/comun.js`, `pruebas/propio/escudo.mjs` y `puntas.mjs`, `tools/cruces.mjs`. Parte 8 |
| **C · la pantalla** *(hecho)* | `src/main.js src/mando/* src/vista/* src/facciones/index.js`, `pruebas/propio/entra.js`, `pantalla.mjs`, `pagina.js` e `igual.cjs`. Parte 9 |
| **Las hojas**, después | `N propio/XXX.js`, su renglón en `N propio/index.js`, `pruebas/propio/XXX.mjs`, y la pantalla de esa facción |

**El que toque algo de `src/nucleo`** vuelve a correr `node pruebas/propio/viejas.mjs todas`: las 41 (37 largas y 4 cortas) tienen que dar lo mismo. Entrar por dos lados **no va en el juego de siempre**: sin `conLey`, `puntas` es 1 y no se sortea ni se pregunta nada de más.

---

## 1. Lo que hoy decide a mano cada tipo de cosa

Son bastante más de veinte. Van agrupadas por la pregunta que hacen y con lo que las reemplaza. `F.x[t]` son arreglos por tipo (parte 6.1).

### 1.1 Núcleo *(hecho: queda para saber de dónde salió cada cosa)*

| Pregunta | Dónde está hoy (`N`) | Queda |
|---|---|---|
| ¿Unidad o edificio? | `partida.js`:82 (`tipo < UNIDADES`) · `repeticion.js`:59 (`t < UNIDADES`) · `datos.js`:9-10 | `F.edif[t]`. Ya preguntan bien: `partida.js`:60, 88, 90, 115, 124, 262 |
| ¿Con ésta en pie no se pierde? | `partida.js`:88 (`T.centro` → `_cayo`) · `economia.js`:116 `miraFin` | `F.casa` |
| ¿Cuántas casas, y hasta cuántas? | `economia.js`:26, 29 (techo) · `ordenes.js`:16, 30 · `edificios.js`:57 · `estratega.js`:277 (la reunión del Centro) | el tope de Centros queda por `'centro'` adentro de COMUN (`cupo`, `donde`); en `ordenes.js`:30 (no se demuele la última; el trueque y la campana piden una), `F.casa` |
| ¿Deja construir al lado? | `edificios.js`:34 (`CENTRO`/`PUEBLO` con `ALCE`) y 40-45 (defensas) · `estratega.js` (`lugar`) | `F.alce[t] > 0`, mirado por COMUN`.donde` y por `lugar` |
| ¿Se descarga ahí? | `obreros.js`:31, 95, 151 · `edificios.js`:53, 97 · `ordenes.js`:12 · `estratega.js`:164, 174, 202, 218, 222 | `F.baja[t]`; para cada campo, `ley.baja` |
| ¿Se pisa? | `edificios.js`:73, 106 (`HUERTA` no toca `nav`), 65 (no mira `tapa`) | `F.pisa[t]` |
| ¿Deja un campo? | `edificios.js`:96, 107 · `obreros.js`:95, 142, 146-149, 203 | `F.campo[t]` y el dato `ley.campo[k]` |
| ¿Se esconde gente adentro? | `obreros.js`:20 (6 y 4) · `combate.js`:21 (tira más con gente) | `F.caben[t]` |
| ¿Vuelve la vida al lado? | `economia.js`:101 (`CENTRO`/`PUEBLO`) | COMUN`.cura` |
| ¿Se repara distinto? | `obreros.js`:154, 156 (`CENTRO`) | `F.casa` |
| ¿Tira según la etapa? | `combate.js`:21 · `estratega.js`:114 (`CRECE`) | queda `T.centro`: es de ese edificio (la aldea tira como un Depósito) |
| ¿Es un pueblo? | `edificios.js`:38, 72, 95 · `combate.js`:116 · `pueblos.js` entero · `ordenes.js`:26, 30 · `estratega.js`:109, 288, 295, 307 | queda `T.pueblo`: hay uno solo y no es de nadie. Quién lo toma, `ley.toma` |
| ¿Es el obrero? | `partida.js`:24, 86, 159, 210-211 · `economia.js`:22, 45, 81-82, 93 · `obreros.js`:25, 112, 184, 205-206 · `combate.js`:57, 115 · `estratega.js`:49, 108, 118, 434, 483 | queda `T.obr`: el oficio es de él |
| ¿Está adentro de algo? | `obreros.js`:62, 106, 179-181, 191, 194 (oficio 3) · `ordenes.js`:39 (`=== 3`) · `estratega.js`:282 | 3 es refugio; **5 es subido** (parte 6.2) y hay que saltearlo ahí |
| ¿De qué edificio sale? | `economia.js`:48-49 (`U.de`, `M.de`, `'centro'` para la etapa) · `estratega.js`:214-239 y 299 (`UNI[k].de`) | `ley.sale` |
| ¿Desde qué etapa, cuánto sale, cuánto tarda? | `economia.js`:35-38, 51-53 · `ordenes.js`:16 · `edificios.js`:12 (`et < 9`) · `partida.js`:100 (`EDI.t`) | `ley.cosa` |
| ¿Cuánta gente entra? | `economia.js`:28-30, 55, 64-66 | `ley.cupo` |
| ¿Está bien ubicado? | `edificios.js`:57 (`centro`), 64 (`def`, `deposito`), 65 (`huerta`) | `ley.donde` |
| ¿Con qué se socorre? | `obreros.js`:206 (`UNI.obr`, `EDI.huerta`) | COMUN`.segundo` |
| ¿A quién le tienen miedo? | `obreros.js`:190 (`NAVE` cuenta 0,3) | dato `ley.miedo` |
| ¿Quién va adelante en la fila? | `formacion.js`:45 (`[7, 3, 2, 4]`, por número: al que no está le da −1 y lo pone **adelante de todos**) | `F.fila[t]` |
| ¿Quién caza artillería? | `combate.js`:13 (`exp`, `nav`) | queda |
| ¿Y el tanque en serie? | `economia.js`:36, 38, 61 (`'tan'`) | queda, adentro de COMUN`.cosa` y de `rehace` |
| Qué construye y qué quiere la computadora | `estratega.js`:40, 42, 44 (`DE_GUERRA`), 45, 163-170, 213-239, 276-278, 293-302, 335, 342, 354, 357, 363, 370, 377, 427, 473 | parte 8 |
| La computadora del arenero | `ia.js`:57 | no se toca |

### 1.2 Mando y vista *(hecho: queda para saber de dónde salió cada cosa)*

Lo que dice **(hecho)** entró con el núcleo, porque sin eso el juego público no abría o se veía distinto; lo demás, con la pantalla.

| Pregunta | Dónde | Queda |
|---|---|---|
| ¿Unidad o edificio? | `src/main.js`:152 · mando `fichas.js`:55 `hud.js`:145, 243 `panel.js`:36 `radar.js`:53 `razones.js`:237 `seleccion.js`:14 (`k in EDI`) · vista `marcas.js`:192, 288 `edificios.js`:83, 88 `efectos.js`:81, 208, 270 `sonido.js`:122, 130, 188 `unidades.js`:120, 315, 317, 321 | `F.edif[t]` |
| ¿Cuánto mide para el mouse? | vista `marcas.js`:18-27 (ocho a mano y `TIPOS.slice(8)` con `LADO`) | una tabla por clave: con una unidad después del 8, `LADO` da `undefined` y sale `NaN` **callado**. **(hecho)**, con tamaños a ojo |
| ¿Es el pueblo? | vista `marcas.js`:**325** (`tipo === TIPOS.length - 1`: **por ser el último**) | `T.pueblo`. Si no se cambia, en el juego público deja de verse la barra de toma. **(hecho)** |
| ¿Tiene ficha? | mando `fichas.js`:32-55 (`const { t, ...d } = D[k]` **revienta** si el tipo no está en `D`) | once fichas más, con `et: 9`. **(hecho)**: sin tecla, foto ni texto; el nombre bueno sale de `propio.cosas` |
| ¿Qué botones tiene? | mando `fichas.js`:65 (`SACA`), 67 (`OBRAS`) · `entrada.js`:392, 417 · `panel.js`:64, 73-80 | sin ley, igual que hoy; con ley, `ley.sale` y `ley.cosa` |
| ¿Quién le pega? | mando `razones.js`:228 (recorre **todo** `UNI`) · `fichas.js`:53, 102, 104 | filtrar `UNI[k].et < 9`: si no, la frase pública nombraría a la Barcaza. **(hecho)**, y `etapaDe` no cuenta el 9 como etapa |
| ¿Es de los que pelean? | mando `seleccion.js`:10 (`SIN_PELEA`) | `!F.arma[t]` |
| ¿Está adentro? | mando `seleccion.js`:23 `entrada.js`:80 `radar.js`:53 `panel.js`:149-157 (oficio 3) | 3 o 5 |
| ¿Es el Centro? | `src/main.js`:145 · mando `seleccion.js`:124 `entrada.js`:227-238 `hud.js`:169-178 `panel.js`:73-80, 116-122 `repetir.js`:140 · vista `fx/base.js`:90-104 | `F.casa` donde pregunta «dónde está mi casa»; el resto queda |
| ¿Es una Huerta? | mando `entrada.js`:96, 391, 459 `panel.js`:83-88 `final.js`:46 · vista `marcas.js`:317-323 `edificios.js`:20, 71, 118, 129, 135 `campos.js`:207, **213** | queda; en `edificios.js`:71 (apoyarse en la pendiente), `F.pisa`; en `entrada.js`:459, `F.campo[t]`; en `campos.js`:213, el rastrojo sólo si el edificio **es** una Huerta (hoy, a cualquier campo de un edificio: el monte saldría sembrado) |
| ¿Cuántos entran? | vista `marcas.js`:331 | `F.caben`. **(hecho)** |
| ¿Con qué se dibuja? | vista `edificios.js`:66 (`_modelo` da `undefined`) · `modelos.js`:9, 13 · `unidades.js`:100 (sin lote no se dibuja) · `efectos.js`:25-34 · `sonido.js`:49, 188 (índices 2, 3, 4, 5, 7) · mando `fotos.js`:11 | gris, parte 6.4 |

`pruebas/` y `tools/` que tocan tipos: `pruebas/siempre.mjs`:7 leía sólo el primer nivel de `src/nucleo`; ahora entra en `propio/` y su filtro ve `../../vista`. `pruebas/edificios.mjs` cambió por el Depósito (4.3). `tools/cuentas.mjs` **ya entraba en las carpetas de adentro**: acá decía que no, y no era cierto; no se tocó, y da «nada que cambiar» con `propio/`. Lo único: si algún día hay que *agregarle* el `import` a un archivo de `propio/`, escribe `./cuentas.js` y ahí es `../cuentas.js`. `tools/marca.mjs` **no hizo falta tocarla**: empaqueta, así que lo que `partida.js` importa de `propio/` ya entra en la marca. `pruebas/facciones.mjs`:54 y `efectos/modelos.mjs`:12 siguen bien con los tipos nuevos al final.

---

## 2. El modo, la ley y el estado

### 2.1 Cómo se prende

- **Un campo de la partida:** `new Partida({ mapa, semilla, bandos, modo, propio = 0 })`. `P.conLey = modo === 'base' && propio === 1 ? 1 : 0`. En el arenero no existe.
- **Dónde se pasa:** en el núcleo, `nace` (`N repeticion.js`) ya lo toma de `cab.propio`. En la página, `src/main.js`, con el mismo orden de siempre: constructor, `arranca()`, computadora, cinta.
- **Viaja en la repetición** como `cab.propio = 1`, y **sólo si es 1** (mando `repetir.js`, al armar la cabecera y al seguir una guardada). El formato del texto no cambió. `lee` acepta `propio` ausente, o 1 con `modo: 'base'`; cualquier otra cosa es `'roto'`.
- **Un texto de partida no puede abrir el modo escondido.** `sirve` (mando `repetir.js`) rechaza todo lo que traiga `cab.propio`, como si fuera de otra versión, **salvo que la página se haya abierto con `?propio=1`**.
- **Cómo se elige:** `?propio=1` en la dirección. Lo lee `src/main.js` una vez, al cargar (`PROPIO`). Con eso el inicio muestra «Reglas: Las de cada una | Iguales para todas» y las tres líneas de `tarjeta`; arranca en «Las de cada una» y no se guarda. Con otro valor, o sin él, no hay botón, ni texto, ni nada en la ayuda.
- La escena de atrás del inicio (`vidriera.js`) y la prueba de rendimiento **nunca** lo prenden.

### 2.2 Los archivos

| | |
|---|---|
| `N propio/index.js` | `LEYES = {}`, **la única lista**, sin congelar (la prueba le suma las suyas) · `leyDe(fac)`: la suya, o `COMUN` |
| `N propio/comun.js` | `COMUN`: lo que el juego hace siempre · `congela(ley)`: congela todo lo que cuelga y revienta, diciendo qué, si falta una clave, si sobra una (un nombre mal escrito) o si un verbo está mal declarado |
| `N propio/reglas.js` | lo de la parte 7, los efectos, la limpieza de órdenes y las ayudas para las hojas |
| `N propio/XXX.js` | una por facción, más adelante: `export default congela({ ...COMUN, clave: 'XXX', lo suyo })` |

`P.ley = P.conLey ? bandos.map((b) => leyDe(b.fac)) : [COMUN, COMUN]`. Una facción sin archivo juega con COMUN, pero con las reglas de la parte 7.

**Tiene que estar congelada**: la copia que se hace para volver atrás en una repetición devuelve tal cual lo congelado y le saca las funciones a todo lo demás. Un arreglo con tipo (`Uint8Array`) no se congela: `congela` lo rechaza; van listas comunes.

### 2.3 Lo que se agregó a `P`

**Datos.** Existen siempre, con su neutro; el que nace arranca con ellos.

| | Tipo | Neutro | Qué |
|---|---|---|---|
| `conLey` | número | 0 | la llave |
| `ley` | `[ley, ley]` | COMUN ×2 | |
| `propio` | `[{}, {}]` | vacíos | el cuaderno de cada ley. Lo devuelve entero `ley.anota`, con las claves siempre en el mismo orden, antes de que el núcleo pregunte nada. **El de la otra es de otra ley**: `P.propio[1 - b]` puede no tener ninguna de estas claves |
| `marca` | `Uint8Array` | 0 | apagada, Casa, legión, oficio de la aldea… 0 es «recién nacida, la ley no la miró» |
| `vence` | `Float32Array` | 0 | hora en segundos de `P.t`. 0, ninguna |
| `lazo` | `Int16Array` | −1 | a quién o a qué está atada. **La que sale de una cola nace con el número del edificio de donde salió**, sólo con `conLey`; la de `P.crea`, con −1. No es un dato de ella: la ley que quiere acordarse, lo copia, y después lo pisa si le sirve para otra cosa. **Si es recién nacida lo dice `marca` 0**, no `lazo`: `segundo` recorre las suyas, a la de `marca` 0 la anota donde vaya (`lazo` dice de qué Cuartel vino, y así se arman los seis de una legión que salieron juntos) y le pone la suya. Mientras no la miró, contesta por ella lo de siempre |
| `freno mudo visto parado` | parte 3 | 1, 0, `Infinity`, 0 | los efectos |
| `mudoA paradoA` | `Uint8Array` | 0 | los de la vuelta anterior, enteros: lo único de los efectos que puede leer un `paso` |
| `suben` | `Uint8Array` | 0 | cuántos lleva subidos. `gente` sigue siendo sólo los refugiados: son dos cuentas, porque un Centro o una aldea pueden tener de los dos |
| `restos` | lista | `[]` | `{ tipo, x, z, vence, usado }`, si alguna de las dos leyes pide `restos`. Duran `RESTOS` (90 s). El que los usa pone `usado` en 1 y se van solos |
| `mal` | `[[], []]` | | los malos momentos de cada bando: hasta **tres** a la vez, `{ clave, hasta, x, z }`, por orden de llegada |
| `suelo` | `Uint8Array` o `null` | `null` | una marca por celda, `n × n`, la misma para los dos, cuando una ley la pide con `P.pideSuelo()`. Bit 1: acá hay algo que no es un edificio y no se tapa (un canal). Lo mira `cabe` y contesta `'ocupado'` |
| `pOx pOz` | `Float32Array(1024)` | | de dónde salió cada proyectil |
| `noEn` | número | 0 | con el «no se puede» o el «queda para después»: en cuántos segundos se va a poder. No va a la huella |
| `noDatos` | objeto o `null` | `null` | lo mismo con palabras: `{ leg: 'XII' }`, y el texto de la pantalla dice `{leg}`. Se borra al empezar cada orden y cada pregunta. No va a la huella |
| `luego` | texto | `''` | la orden queda tomada para después, y por qué. Lo dejan `P.orden` **y `P.puede`** |

De adentro, para no pisarlos: `perdio seVan bajan _vuela`.

**Funciones**

| Firma | Qué hace |
|---|---|
| `P.entra(b, k, n)` → número | Todo lo que entra a una caja: cosecha, socorro, pueblos, fletes, válvulas. Suma en `r` y en `juntado`. Devuelve lo que sumó. Lo que se **devuelve** (cancelar) no pasa por acá |
| `P.cobra(de, a, n)` → número | Le saca hasta `n` al bando `de`, del recurso que más tenga (a igual cantidad, en el orden c, h, l), sin dejarlo bajo cero. Se lo da a `a` con `P.entra`. `a = -1`: a nadie. Devuelve lo que sacó |
| `P.paga(b, $)` → `''` o `'c' 'h' 'l'` | Cobra **justo ese precio**, o dice qué falta primero y no toca nada. Es lo que usa un verbo que cuesta |
| `P.saca(i)` → sí o no | Una unidad se va: no cuenta como baja, ni pérdida, ni mérito, y **no llama a `cayo`** (tampoco a la del dueño: el que la saca, que anote). Los que llevaba bajan ahí. Evento `{ q: 'muere', …, por: -1, propio: true }`. Un edificio se saca con `P.desarma(e, seVa = false)`, que sí llama a `cayo`, con `bd = -1`. `seVa: true`: no lo tiraron, se levantó solo (un campamento). El evento va con `seVa`, y la pantalla lo baja sin humo, ruido, escombros ni aviso |
| `P.crea(b, k, x, z, giro)` → id o −1 | la de siempre |
| `P.creaTodos(b, [k, k, …], x, z, giro)` → ids o `null` | Todos o ninguno: primero se busca el lugar de cada uno contando los que ya se eligieron, y que alcancen los números; recién después nacen, en orden. Sólo unidades |
| `P.sube(i, m)` → sí o no | La unidad `i` se mete en `m` (máquina o edificio suyos, **o un pueblo de nadie**): oficio 5, afuera del campo, `suben[m]++`, y suelta lo que hacía, también su lugar en el campo |
| `P.apea(i, x, z, vida = 0)` → sí o no | Sale en el lugar libre más cercano, sin orden. `vida`: con cuánta queda (0: la que tenía). **Si se la llama desde `cayo` mientras caen los tiros de ese paso, sale recién al final del paso**: si no, la explosión que rompió la máquina mata a los que saltan. Hasta entonces `fuera` sigue en 1 y `P.x, P.z` no valen. Una nave sin lugar libre sale igual, arriba de todos |
| `P.abordo(m)` → ids | los que lleva, por número |
| `P._tropa(b, orden, como)` → sí o no | la orden de tropa que da una ley. `como`, optativo: `{ rumbo, filas, callada }`. `rumbo`: para dónde quedan mirando al llegar, como `P.giro` · `filas`: en cuántas se para la gente de a pie; con 1, los seis de una legión tiran todos · `callada`: sin el aviso de «llegaron», para lo que va y viene solo |
| `P.encara(i, a)` → sí o no | la que está parada gira hasta mirar a ese ángulo. **Es para el dibujo**: el frente de una legión, que es el que cuenta para el escudo, se guarda en `P.propio` |
| `P.tomaFaena(i, tarea, x, z, sigue = false)` → sí o no | un obrero pasa a oficio 4 (6.2). `tarea`: lo que la ley quiera, de −1 a 32.767. `sigue: true`: es la continuación de la que tenía, y no le borra la cola |
| `P.aJuntar(i, campo = -1)` → sí o no | A juntar a ese campo; si no se puede, al mejor de los iguales; si no hay, a cualquiera |
| `P.sueltaPuesto(i)` → campo o −1 | Deja libre su lugar en el campo y dice cuál era: para el obrero que se apaga y no tiene que ocuparlo. Después, `aJuntar(i, ése)` |
| `P.ponLug(c, n)` | Cuántos pueden trabajar en ese campo. **Es la única puerta para cambiar `c.lug`**, para arriba y para abajo: nunca deja menos de los que ya están |
| `P.levanta(b, k, x, z, ids, $, cola)` → id o −1 | Funda, cobra `$` (que se devuelve si se cancela) y manda a los obreros. **No pregunta si se puede**: antes, `P.cabe` y `P.paga` sin deveras o `cosa`. Con −1 no cobró |
| `P.cambiaPueblo(p, b)` | cambia de mano; `b = 2`, queda de nadie |
| `P.pasaEtapa(b)` → sí o no | sube una etapa, con su evento |
| `P.pierde(b)` | ese bando perdió. Se resuelve al final del paso: si perdieron los dos, −1. Sale con `por: 'centro'` |
| `P.ponMal(b, clave, hasta, x, z)` → sí o no | Un mal momento: les avisa a los dos. `hasta`: la hora, y se va solo; **0: sin hora, hasta que lo saquen**. La misma clave se renueva en su lugar y no avisa otra vez. Con tres puestos no entra otro y devuelve `false` |
| `P.quitaMal(b, clave)` → sí o no | lo saca |
| `P.di(para, clave, de, x, z, mas)` | un aviso: `{ q: 'aviso', bando, clase: 'propio', clave, de, x, z, ...mas }`. `para`: 0, 1 o 2 (los dos: dos eventos, primero el 0) |
| `P.armado(b, x, z, r)` → sí o no | ¿hay alguien del bando `b` con arma, afuera, a menos de `r`? |
| `P.pesa(b, x, z, r)` → número | como `P.fuerza`, pero sumando `ley.pesa`; sin lugar, todo el bando más `ley.pesa(P, b, -1)` |
| `P.pideSuelo()` → `Uint8Array` | lo arma la primera vez |

Cambiaron de firma: `P.cuesta(b, k, en)`, `P.tarda(b, k, en)`, `P.cabe(b, k, x, z, salvo = -1)` (un edificio que se hace de cuenta que no está: la Cuba va encima de un monte), `P.computadora(b, { nivel, manera, gesto = 1 })`, `P.durObra(e)` (con `conLey`, por `ley.cosa(…, { e })`), `P.mata(i, por, bd, propio = false, seVa = false)`. Lo que se llamaba sin el último parámetro sigue igual.

El que marca algo como `propio` lo hace **al crear el evento**, por `mata`: nada de ir a buscar el último de `P.eventos`, que después de `cayo` ya puede ser otro.

### 2.4 Qué se puede guardar

En `P.propio` y `restos`: números (nunca `NaN`), textos cortos, sí o no, `null`, listas, objetos sueltos, arreglos con tipo, `Map` y `Set` con claves de número o texto. **Nunca** funciones, clases, ni la partida o una de sus partes. Ids, sí: pero un número se vuelve a usar a los 10 s de muerto, así que quien guarda un id lo suelta en `cayo` **y** guarda también `P.gen[id]`, porque `P.saca` no pasa por `cayo`.

### 2.5 Huella

`huella()` queda **igual** sin `conLey`. Con `conLey` sigue después de lo de siempre:
1. por unidad hasta `tope`: `tipo`, `marca`, `lazo`, `mudo`, `parado`, `mudoA`, `paradoA`, `suben`; y en las vivas, los bits de `vence`, `freno` y `visto`;
2. por proyectil: bits de `pOx`, `pOz`;
3. por cola: todas las letras de `q.k` (la de siempre sólo mira el largo y la primera: `bar` y `bes` daban igual);
4. por campo: `huerta`, `lug`, `gasta` y los bits de `rinde`;
5. `recorre(v)` de `restos`, `mal`, `propio` (los dos) y `suelo`: una letra por tipo de dato y después lo suyo, los números en doble precisión entera.

### 2.6 La repetición

- **Seguir y volver atrás:** la copia ya lleva todo lo de 2.4 y comparte la ley. Los mojones caen en múltiplos de 4 pasos: los efectos están recién hechos, y además se copian.
- **Lo que se graba** son las órdenes de la persona, y ahora también la de la parte 5. El gesto de la computadora no se graba: sale del estado.
- **Guardar a mitad y seguir** no necesita nada nuevo: se rehace desde el principio con `nace`, y `cab.propio` alcanza.
- Los hitos de la línea de tiempo pueden traer un pueblo con `b: 2` (quedó de nadie), sólo en este modo: `relato.js` lo sabe decir.

---

## 3. Los efectos

Cuatro arreglos por unidad. **Los escribe sólo `ley.paso`** y se rehacen enteros: nadie los deshace.

| | Tipo | Neutro | Cómo se escribe | Qué quiere decir |
|---|---|---|---|---|
| `freno` | `Float32Array` | 1 | `*=` | por cuánto se multiplica el paso. 0: clavada. Más de 1 apura; tope 2 |
| `mudo` | `Uint8Array` | 0 | `= 1` | no tira; si es un edificio, tampoco produce |
| `visto` | `Float32Array` | `Infinity` | el menor | desde cuántos metros se le puede tirar. 0: nadie la elige ni la puede atacar. Si no es 0, el núcleo lo sube a 4: con menos, el que la persigue no llega nunca |
| `parado` | `Uint8Array` | 0 | `\|=` | **1** no da lo suyo (cupo, renta, luz, peaje; un pueblo **cerrado**) · **2** pueblo **desalojado** · **4** pueblo **tapado**: vacío, no lo toma nadie · **8** en trato: los pueblos no le tiran, y ella no elige pueblos sola |

Las cuatro combinaciones dan lo mismo en cualquier orden (`freno`, salvo el último decimal), así que ningún bando sale favorecido por ir primero. Los topes los pone el núcleo después de las dos leyes.

**Cuándo.** Uno de cada cuatro pasos, con la partida arrancada, después de la computadora y antes de mover: `rehace(P)` guarda `parado` y `mudo` en `paradoA` y `mudoA`, vuelve los cuatro a su neutro, pone los `gasta` de los campos en `[1, 1]`, saca los restos y los malos momentos vencidos, y llama a `ley[0].paso(P, 0)` y a `ley[1].paso(P, 1)`. Entre una orden y su efecto pasan hasta 0,2 s.

**Qué hace cada uno** (leerlos no lleva llave: con el neutro da lo mismo)

| | |
|---|---|
| `freno` | multiplica el paso, el del obrero y el del grupo que va junto (a los de 0 no se los espera). Con 0 no decide, no trabaja y no se asusta: queda quieta **y conserva su orden, su oficio, su carga y su lugar en el campo**. Si estaba adentro de una pared, sale igual |
| `mudo` | no apunta, no tira y no promete daño, así que no le saca blancos a nadie · la cola del edificio espera sin perder nada |
| `visto` | nadie la elige sola de más lejos; el alcance contra ella es `Math.min(F.ran, visto)`, y **el que tiene orden de atacarla se arrima**. Con 0, `atacar` contesta `'nada'` y el que venía atacándola termina, como si hubiera caído. El que no puede tirar de tan cerca (la Artillería: `F.min >= visto`) ni la elige sola, ni va y viene si la mandan: avanza hasta ahí peleando con lo que se cruce |
| `parado` | COMUN`.cupo` y los pueblos (1, 2, 4) · 8: el pueblo saltea a la que está en trato, y ella saltea pueblos · las leyes, en `segundo`, `faena`, `cupo` y `toma` |

La explosión que cae al lado lastima igual al tapado.

**Adentro de `paso` no se leen `freno mudo visto parado`**: la ley 0 los vería limpios y la 1, con lo que ya puso la 0. **`paradoA` y `mudoA` sí**: son los de la vuelta anterior, iguales para las dos. Es lo que necesitan la válvula de la Federación, el agua del Shogunato y el peaje de Alta Mar.

**Cuánto cuesta.** Medido, en la parte 11.

---

## 4. La ley, clave por clave

FACCIONES.md nombra unas 35 funciones. Quedan **17 que llama el núcleo**, la tabla `hace` y 10 para la computadora: `pesa`, `flanco`, `trato` y las siete de `ia`. Dónde fue a parar cada nombre:

| En FACCIONES.md | Acá |
|---|---|
| `tiene`, `etapa`, `cuesta`, `tarda` | `cosa` |
| `sale` | `sale` |
| `sirve`, `elige`, `baja` | `baja` (−1: ese campo no se trabaja) y `rinde` (ordena) |
| `gasta` | `campo.gasta[b]`, un efecto que escribe `paso` |
| `entra`, `da`, `rendido`, `miedo` | datos: `da`, `seQueda`, `miedo` |
| `pueblos` | no hace falta: el desalojado es del Imperio (6.3) y Alta Mar no toma ninguno |
| `socorro` | adentro de `segundo` |
| `pisa` | adentro de `paso` |
| `golpe`, `aguanta` | `golpe` |
| `puede[v]`, `hace[v]` | `hace[v]`, con un sí o no de más |
| perder | `F.casa` y `P.pierde(b)` |

### 4.1 Qué puede tocar cada una

- **mira**: no cambia nada. Ni azar, ni avisos, ni «total es un contador». Dos excepciones, que son para el que pregunta: `P.noEn` y `P.luego`.
- **anota**: escribe `marca`, `vence`, `lazo`, `galon` de lo suyo y `propio[b]`; llama a `entra`, `cobra`, `apea`, `di`, `ponMal`, `quitaMal`. **No crea, saca, mata, funda, desarma ni cambia pueblos**: se la llama en el medio de un recorrido. Lo que quiera hacer lo deja anotado para `segundo`.
- **efectos**: lo de *anota*, más los cuatro arreglos y `campo.gasta`, de los dos bandos.
- **todo**: lo que haya en 2.3, `P._tropa` y `P.azar`.

**`P.propio[b]` está siempre**: lo pone `anota` antes de la primera pregunta. Pero mientras se ponen los pueblos y los Centros el núcleo ya pregunta `baja`, `rinde` y `cupo`: el cuaderno que devuelve `anota` tiene que servir así como sale. Y `cosa` y `donde` las pregunta también el botón de algo que esa facción no tiene.

**El que va a crear o a sacar copia primero los ids que está recorriendo.** `P.crea`, `P.saca` y `P.mata` cambian `P.lista[b]` y `P.edis[b]` en el momento: `const L = Array.from(P.lista[b].subarray(0, P.cuantas[b]))`, `P.edis[b].slice()`.

**De quién es cada cosa.** Cada ley escribe `marca`, `vence` y `lazo` **sólo en lo de su bando**. Lo que quiera recordar de un pueblo, o de alguien del otro, va en `P.propio[b]`, por id. Un pueblo es de quien lo tiene; cuando cambia de mano, el núcleo le borra las tres (después de llamar a `cayo`, que las alcanza a leer).

Nunca, ninguna: `P.orden` (salvo `ia.gesto`), llamar a la ley del otro (salvo `P.entra` y `P.cobra`, que la miran solas), preguntar `P.bandos[b].fac`, ni si ese bando lo juega la computadora. A lo ajeno se lo reconoce por **tipo**, `marca` y efectos.

### 4.2 Datos

| Clave | COMUN | Qué es |
|---|---|---|
| `clave` | `'COMUN'` | para las pruebas y los errores |
| `ventaja` | `null` | los números en los que ésta es mejor, ya armados: `ventaja: VENTAJA.XXX`, de `propio/ventajas.js`. Los leen el nacer (`vida`), el tiro (`pega`), el paso (`anda`), el grado (`grado`), el trueque, y la ley común: `COMUN.cosa` (`precio tarda et`) y `COMUN.segundo` (`entra regala`). **La que escribe su `cosa` o su `segundo` tiene que llamar a los de `COMUN`**, o pierde esa parte. Lo que da un pueblo va aparte, en `da: SOLAS.XXX.da` |
| `miedo` | `null` | `null`: la cuenta de siempre · `0`: no se asustan, no se esconden y la campana contesta `'nada'` · `{ fus: 1, at: 1 }`: cuánto cuenta cada tipo ajeno, también los edificios que tiran; el que no está, 0 |
| `viaja` | `true` | `false`: la carga llena entra sin caminar (6.2) |
| `campo` | `{ huerta: { k: 'c', siembra, resiembra, lug, rinde, clase: 'trigal' } }` | lo que deja cada tipo con `F.campo`. `clase`: la del campo (`trigal fierros veta ruinas`), que es de donde salen sus textos y su sonido. `resiembra: null`: al agotarse, el edificio se va solo. El que no figura no deja campo |
| `da` | `PUEBLO.da` | lo que da por segundo un pueblo suyo, del recurso de ese pueblo |
| `seQueda` | `true` | el pueblo que rinde a tiros: suyo, o vacío (`false`) |
| `restos` | `false` | pide que se anoten las máquinas rotas en `P.restos` |
| `motivos` | `[]` | sus propios «no se puede» |
| `hace` | `{}` | sus verbos (parte 5) |
| `ia` | `{ manera, gesto, sirve, ordena, aparte, base, lugares }`, todas `null` | parte 8 |

### 4.3 Funciones de la economía · todas *mira*

**`cosa(P, b, k, en)` → `{ et, $: { c, h, l }, t, verbo }` o `null`**
Todo de una vez: desde qué etapa, cuánto sale y cuánto tarda la unidad, el edificio, la mejora (la que sigue) o `'etapa'`. `null`: no la tiene, y entonces cuesta y tarda 0. **`verbo: true`: la tiene, pero sólo la pone un verbo suyo** (el monte de la W, el andamio, el campamento): `construir`, `producir`, los botones y la computadora la rechazan con `'nada'`; `cabe`, `durObra` y `P.cuesta` la aceptan. `en`: nada, `{ e }` (el edificio donde se encarga, o el que está en obra) o `{ x, z }` (donde se quiere poner). El objeto y `$` son nuevos cada vez: se guardan en la cola y en `P.pago`.
*COMUN*: `ETAPAS`, `MEJORAS`, `UNI`, `EDI`, con el tanque en serie. Lo que en la tabla tiene `et` 9 o más, `null`. `'etapa'` va con `et: 1`. Los `'maximo'`, `'ya'`, `'unico'` y `'cola'` los dice el núcleo, en este orden: maximo, etapa, unico, ya, cola, recurso, cupo.

**`sale(P, e, k)` → lista de tipos, `[]` o `null`**
¿El edificio `e` hace `k`, y qué sale? `null`: no lo hace. `[]`: lo hace y no sale nadie (etapa, mejora). `['fus','fus','fus','fus','at','at']`: un encargo, seis soldados. `k` no tiene que ser un tipo: `'leg'` vale. Listas congeladas y fijas: se llama mucho. **Al encargar se guarda en la cola, como `q.sale`**, y de ahí en más no se vuelve a preguntar: si el edificio cambia de oficio, lo pagado sale igual. Salen todos o ninguno: si en la puerta no entran los seis, la cola espera. Van al punto de reunión con **una sola orden**, que también pasa por `contesta`.
*COMUN*: `[k]` si `UNI[k].de` es ese tipo de edificio; `[]` para `MEJORAS[k].de` y para `'etapa'` en el Centro.

**`cupo(P, b)` → `{ usa, hay, max }`**
El núcleo lo copia en `pob`, `cupo` (el menor entre `hay` y `max`) y `techo`, cada vez que nace o cae alguien y, con `conLey`, además una vez por segundo.
*COMUN*: gente viva (con los subidos) más la que se está haciendo; `F.cupo` de los terminados sin `parado & 1`; `POB` más el segundo Centro. El que se quedó sin un obrero que trabaje —los subidos no cuentan— puede sacar uno aunque no haya lugar.

**`donde(P, b, k, x, z, fino)` → `''` o el motivo**
¿Se puede poner `k` ahí? La geometría (terreno, campo, ocupado, tapa) es del núcleo. Se la llama dos veces desde `cabe`: `fino` 0 antes de la geometría y `fino` 1 después. `x, z` ya están en la grilla. Y una más **sin lugar** (`x` sin definir, `fino` 0): ahí contesta sólo por topes, que es lo que prende o apaga el botón.
*COMUN*, 0: `'lejos'` y `'maximo'` (sin lugar, sólo `'maximo'`). «Cerca» es a menos de `F.alce[t]` de cualquier edificio suyo terminado que lo tenga: la aldea, el campamento y la colonia también sirven. 1: `'tope'`, `'sincampo'`, `'aparte'`, `'sindescarga'`.
Desde ahora, en los dos modos, **un Depósito entra al lado de un campo del mapa aunque esté agotado**: si no, en un pueblo con lo de alrededor gastado no se podía poner ni el Depósito ni la Huerta que lo usaría.

### 4.4 Juntar

**`baja(P, b, c)` → id del edificio o −1** · *mira*
Dónde se descarga el campo `c`. −1: ese bando no lo trabaja. Se pregunta cuando cambia un edificio; si a una ley le cambia por otra cosa (el agua, un monte que creció), llama a `rehaceCampos(P)`. **El campo de un edificio ajeno ya es −1 antes de preguntar**: la ley no tiene que acordarse. De acá sale también el orden de lo que hay que juntar primero: se abren los que tocan y los demás dan −1.
*COMUN*: el edificio terminado con `F.baja` más cercano a menos de `JUNTA.baja`.

**`rinde(P, b, c)` → número** · *mira*
Por cuánto se multiplica el ritmo, y si es más que `c.rinde`, también lo que trae en cada viaje (con la misma carga, la caminata se comía la mitad de la diferencia); también divide la distancia cuando el obrero elige campo. Para cerrar un campo se usa `baja`, no un 0 acá. Se llama por obrero y por paso: que sea una cuenta corta.
*COMUN*: `c.rinde`.

**`faena(P, i)` → sí o no** · *todo*, menos crear o sacar unidades
Un paso del obrero con oficio 4 (veinte por segundo). `false`: terminó, y el núcleo lo devuelve a lo próximo de su cola, a su campo o a quedarse. *COMUN*: `false`.

### 4.5 Pueblos, cura y golpe · *mira*

**`toma(P, b, p)` → cuánto avanza por segundo** (1 es todo; 0, nada; menos de 0, no lo toma pero tampoco deja que lo tome el otro)
Una vez por segundo y por bando, si el pueblo no es suyo. Sirve para el vacío y para el ajeno. Si suman los dos, no avanza nadie. Al tapado vacío y al desalojado no lo toma nadie: ahí no se pregunta.
*COMUN*: `1 / PUEBLO.toma` si está vacío y hay tropa suya a `PUEBLO.cerca`; 0 si es ajeno.

**`cura(P, b, i)` → qué parte de su vida recupera por segundo**
Una vez por segundo, para cada unidad golpeada que lleve `CURA.calma` sin tirar ni recibir.
*COMUN*: `CURA.ritmo` si tiene arma y está a `CURA.cerca` de un Centro o de un pueblo propio terminado.

**`golpe(P, b, v, g)` → cuánto entra**
Un solo gancho para el que pega y para el que recibe, **sólo con `conLey`**: primero la ley del que pega, después la del que recibe (con lo que devolvió la otra), y antes de dividir por el aguante. `v` ya trae el blindaje. `g` es siempre el mismo objeto, no se guarda: `{ e, de, bd, arma, x0, z0 }` (a quién, quién o −1, de qué bando, con qué arma —`'maza'` para los golpes a mano—, de dónde salió). **`P.bando[g.e] === b`: soy el que recibe**; si no, el que pega. Lo que lastima lo propio (un campo que se inunda) o no es de nadie (`bd` −1) se pregunta una sola vez, al que lo recibe. A un pueblo vacío no le entra ningún golpe; uno propio que se cae así queda vacío.
Para pegar a mano: `dana(P, e, v, de, bd, x0, z0, arma)`, de `combate.js`. El daño prometido, que reparte la puntería, se calcula sin este gancho.
*COMUN*: `v`.

### 4.6 Momentos

**`anota(P, b)` → objeto** · *mira*
Con qué cuaderno empieza: lo que devuelve queda en `P.propio[b]`, antes de fundar nada. Entero, con todas las claves y en su neutro: `{ rutas: [], aduana: [-1, -1, -1, -1, -1] }`. Las dos se llaman antes que el primer `arranca`.
*COMUN*: `{}`.

**`arranca(P, b, vuelta, con)`** · *todo*
Después de poner los pueblos: `vuelta` 0 para los dos bandos y después `vuelta` 1 para los dos. **El orden importa**: cada cosa que nace gasta un número del azar. `con`: `{ caja, obreros }`.
*COMUN*, 0: la caja y el Centro. 1: los obreros, ya trabajando.

**`paso(P, b)`** · *efectos* · cada 4 pasos (parte 3), sólo con `conLey`. *COMUN*: nada.

**`segundo(P, b)`** · *todo* · una vez por segundo, después de los pueblos y los campos y antes de la cura; sólo en la partida y arrancada.
*COMUN*: el socorro: con una casa en pie (`F.casa`), sin un obrero que trabaje ni uno encargado, comida para uno; sin ningún campo que juntar, chatarra para una Huerta. El que lo quiera además de lo suyo llama a `COMUN.segundo(P, b)`; el que no, no. Resembrar las Huertas secas lo hace el núcleo, y también le pregunta a `ley.campo`.

**`cayo(P, b, id, por, bd, de)` → sí o no** · *anota*
Cayó `id`, de cualquiera de los dos bandos, o un pueblo cambia de mano. Sólo con `conLey`, **a las dos leyes**, la 0 primero.

| | cayó algo | un pueblo cambia de mano |
|---|---|---|
| `por` | quién fue, o −1 | quién lo rindió a tiros, o −1 |
| `bd` | de qué bando fue; −1 si lo desarmó su dueño | **para quién queda**: 0, 1 o 2 |
| `de` | igual que `bd` | **quién lo rindió** a tiros, aunque no se lo quede; −1 si no fue a tiros |

En los dos casos `P.bando[id]` dice **de quién era**, y siguen puestos tipo, lugar, `marca`, `vence`, `lazo` y los que llevaba (`P.abordo(id)`); si cayó, `P.vivo[id]` ya es 0 y los restos ya están anotados. Los que iban adentro de un pueblo que cambia de mano, el núcleo los baja ahí mismo después de llamar a las dos leyes, salvo a los del que se lo queda. Si la ley **del que pegó** devuelve `true`, ese mérito ya lo contó ella y no hay galón. No se la llama por lo que se va con `P.saca`.
*COMUN*: `false`.

### 4.7 `contesta(P, b, o)` · *mira* — y `hecho(P, b, o, va, luego)` · *anota*

La ley también opina sobre las órdenes de siempre: las de la persona, las de la computadora y las que da el núcleo (ir al punto de reunión). Va después de las reglas comunes (parte 7). **`contesta` sólo dice qué va a pasar, nunca lo anota**: el núcleo todavía puede decir que no, y además es la misma que llama la pantalla para saber si se puede. Cuando la orden salió de verdad, o quedó para después, se le cuenta con `hecho`: ahí se saca al carguero de su ruta, se guarda lo que la Famosa va a hacer en veinte segundos y se avisa. `hecho` no se llama si la orden no salió.

**La orden ya le llega limpia**: `ids`, los vivos y propios que no van subidos, sin repetir y de menor a mayor (sólo si esa orden manda a alguien); lugares y números que lo son; textos que lo son; ninguna clave de más. Es siempre un objeto nuevo. **La de tropa que no iba a ningún lado no le llega**: sin nadie, sin lugar, o a un blanco que no está o que no pueden tocar, da `'nada'` antes. Las demás (`juntar`, `construir`, `ayudar`) pueden venir con `ids` vacío.

**No ve las órdenes propias.** El verbo que tiene que hacer caso a lo mismo (la Famosa que no se va tampoco con la W) llama a la misma función de su ley: en el borrador de Roma, `noSeVa` la usan `contesta`, `hecho` y `hace.planta`.

| Devuelve | |
|---|---|
| `''` | sigue como siempre |
| `'motivo'` | no se puede |
| `'~motivo'` | **tomada para después**: `P.orden` da `true`, la cinta la graba, `P.no` queda vacío y `P.luego = 'motivo'`. Se la guarda `hecho`, que la recibe con `va` en `null`. **Tiene que poder salir ahora**: si le falta el lugar o la plata, se dice eso. `P.puede` contesta `''` con el mismo `P.luego`: así se puede avisar antes |
| un objeto con `q` | la orden que vale en su lugar: con menos ids (los que no hacen caso), con más (la legión entera), o **otra**: `construir` puede volverse `{ q: 'propio', v: 'baja', … }`. No se vuelve a preguntar |
| `{ o, luego }` | las dos cosas: ésta vale ahora, y queda algo para después (una legión Famosa mezclada con otras) |

**Siempre contesta algo**: si no tiene nada que decir, `''`. Una que se olvida del `return` revienta en el acto, y `ley.mjs` la encuentra.

`hecho(P, b, o, va, luego)`: `o`, la que mandaron, ya limpia · `va`, la que se cumplió, o `null` si quedó entera para después · `luego`, el motivo, o `''`. Lo que diga no cambia nada: el que tenga que mandar tropa en el momento, lo hace en `segundo`.

**`construir` sin `x, z`, en `P.puede`, no llega a `contesta`**: es la pregunta de si va prendido el botón, y la contesta el núcleo por topes, etapa y precio. La ley que vuelve `construir` un verbo no tiene que pensar en eso.

*COMUN*: `contesta`, `''`; `hecho`, nada.

---

## 5. La orden propia

### 5.1 La forma

`{ q: 'propio', v, ids, x, z, x2, z2, blanco, k, n }`. Sobran todas menos `v`.

| | Vale | Si no |
|---|---|---|
| `v` | `/^[a-z]{1,12}$/`, y está en `ley.hace` | `'nada'` |
| `ids` | lista de hasta 1.024 enteros. Quedan los vivos, propios, que no son edificios ni van subidos (oficio 5), una vez cada uno y de menor a mayor | vacía |
| `x, z` · `x2, z2` | los dos o ninguno; finitos y adentro de `mapa.medio`; al cuarto de metro; `-0` pasa a `0` en los cuatro | `'nada'` |
| `blanco` | entero de 0 a 1.023, vivo | `'nada'` |
| `k` | `/^[a-z]{1,12}$/`, o entero de 0 a 99 | `'nada'` |
| `n` | entero de 0 a 999 | `'nada'` |

Cualquier otra clave se tira. Lo hace `limpia(P, b, o)`, **siempre**, venga de donde venga: un texto de partida es de cualquiera. Limpiar dos veces da lo mismo.

### 5.2 Un verbo

```js
hace: { rumbo: { lleva: 'Ip', circulo: 1, haz(P, b, o, deveras) { … return ''; } } }
```

`lleva`: qué pide. `i` ids, `p` lugar, `l` segundo lugar, `b` blanco, `k`, `n`. En minúscula, obligatorio (si falta, `'nada'` sin llamar a nadie); en mayúscula, puede faltar. Lo que no figura se tira.

Dos marcas que mira el núcleo antes de llamar a `haz`: **`circulo: 1`**, contesta `'circulo'` si alguno de sus lugares (o el blanco, si no lleva lugar) cae adentro de la casa del otro; **`tregua: 1`**, contesta `'tregua'` hasta las 2:30. El que tenga un círculo o una hora distintos los mira él.

`haz` hace las dos cosas: con `deveras` falso contesta si se puede y **no toca nada**; con verdadero, además lo hace. Tienen que decir lo mismo: las mismas preguntas primero, y recién después `if (!deveras) return '';`. Contesta `''`, un motivo, o `'~motivo'` si queda para después.

Sin `conLey`, `{ q: 'propio' }` da `'nada'` en `P.orden` y en `P.puede`, y no cambia nada.

### 5.3 Motivos

Los de siempre siguen iguales. Nuevos, para todas, en `MOTIVOS` de `reglas.js`: `tregua` (antes de 2:30; `P.noEn` dice cuánto falta) · `circulo` (la casa del otro) · `tiros` (recibió un tiro hace menos de 7 s) · `espera` (todavía no; `P.noEn` dice cuánto) · `quienes` (ninguno de los elegidos sirve) · `manda` (esa gente ahora no te hace caso). Los propios de una ley van en su dato `motivos`. Si hace falta decir cuál o cuánto, la ley deja en `P.noDatos` lo que va entre llaves en el texto; vale también para un `'~motivo'`. **Lo que falta para pagar se dice como siempre: `'c'`, `'h'` o `'l'`.** `ley.mjs` falla si una ley contesta algo que no está en ninguna de las tres listas; que cada uno tenga texto en la pantalla lo prueba C.

### 5.4 En la cinta *(hecho)*

El verbo va por su lugar entre los últimos quince usados, o con letras la primera vez; después, un «¿está?» por cada parte y su valor. Los números de las órdenes y de los tipos de antes no se corrieron: los once tipos van al final de la lista. `acomoda` redondea también `x2, z2` y pasa `-0` a `0` en los cuatro.

---

## 6. Tipos nuevos, oficios y pueblos

### 6.1 Los once tipos

**Al final de `TIPOS`**, para no correr ningún número: `age` 19, `car` 20, `bar` 21, `arp` 22, `monte` 23, `cuba` 24, `campamento` 25, `colonia` 26, `templo` 27, `andamio` 28, `aldea` 29. FACCIONES.md decía «después de `bes`»: eso correría los once edificios. `UNIDADES` sigue valiendo 8 y **sólo** sirve para la tira de fotos (`fotos.js`:11, `pruebas/facciones.mjs`:54): después del 18 hay unidades otra vez. **¿Es edificio? es `F.edif[t]`**.

Van en `tablas.js` con `et: 9` y `de: null`: en el juego común no se encargan, no se construyen, y no salen en ningún botón ni frase.

| | Precio | t | pob | vida | blindaje | arma | v |
|---|---|---|---|---|---|---|---|
| `age` Hard Asset (era el Agente: h 80, 20 s, 200 de vida) | h 160 | 25 | 1 | 450 | lig | — | 10 · `unico` |
| `car` Carguero | c 30 h 60 | 30 | 1 | 450 | lig | — | 6 |
| `bar` Barcaza | c 100 h 200 | 35 | 4 | 480 | lig | bala 19 cada 0,5 a 30 | 7 |
| `arp` Arponera | c 110 h 210 | 35 *a ojo* | 4 | 480 | lig | cohete 130 cada 3 a 38 | 7 |

**Con las hojas de hoy se usan cinco**: `age` (es el Hard Asset, y cambia), `car` (sale 90 h), `monte`, `templo` y `aldea` (que tiene que dejar de ser casa). Los otros seis no los usa ninguna. Los nuevos y los cambios, en la parte 19.

Precio, tiempo y etapa son un punto de partida: los que valen son los que diga `ley.cosa`. `bar` y `arp` van **sin** `aire`: `pruebas/siempre.mjs` exige que a las naves les tiren sólo cuatro. Si la hoja de Alta Mar lo cambia, cambia esa prueba con ella. Cuerpo, a ojo: `age` como el Explorador más chico (radio 1,2, eje 0,9); `car` radio 1,7 y eje 2,2; `bar` y `arp` radio 2,2, eje 2,6 y `anda: false`. Ninguno pasa el ancho de la Bestia, que es con el que se hacen los caminos.

| | Precio | `val` | t | vida | Lado | casa | baja | pisa | campo | caben | alce | cupo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `centro` | | | | | 6 | sí | sí | | | 6 | 66 | 12 |
| `deposito` | | | | | 3 | | sí | | | 4 | | |
| `huerta` | | | | | 4 | | | sí | sí | | | |
| `pueblo` | | | | | 4 | | | | | | 45 | |
| `monte` | c 20 | | 25 | 350 | 4 | | | sí | sí | | | |
| `cuba` | h 120 | | 22 | 700 | 4 *a ojo* | | sí | | | | | |
| `campamento` | 0 | 60 *a ojo* | 10 | 600 *a ojo* | 4 *a ojo* | | sí | sí | | | 25 | |
| `colonia` | 0 | 120 *a ojo* | 1 | 800 | 4 *a ojo* | | sí | sí | | | 25 | |
| `templo` | h 90 | | 20 | 700 | 4 *a ojo* | | | | | | | |
| `andamio` | 0 | 100 *a ojo* | 150 | 400 *a ojo* | 3 *a ojo* | | | sí | | | | |
| `aldea` | c 40 h 100 | | 35 | 2000 | 5 *a ojo* | sí | sí | | | 4 | 45 *a ojo* | 6 |

`val`: lo que vale para el que lo rompe y para lo que sale repararlo, cuando ponerlo no cuesta nada. Llena `F.precio`; lo que se cobra al construir sigue saliendo de `cosa`.

La aldea tira como el Depósito (bala 10 cada 0,5 a 45, `peso` 90), y gira su arma igual (`GIRA_EDIF.aldea` 7: sin eso no apuntaba nunca). El lado tiene que ir de 2 a 6 (vista `edificios.js`:24-27). `F.fila` (el menor va adelante): `bes` 0, `tan` 1, `arp` 2, `bar` 3, `exp` 4, `art` 5, `car` 6, `age` 7: entre los de siempre no cambia nada.

`andamio` es una sola cosa para las tres máquinas: `marca` dice cuál, y el tiempo sale de `ley.cosa(P, b, 'andamio', { e })`. **Se arma con oficio 4 (`faena`), no con el de levantar edificios**: así la ley sabe cuándo terminó. Lo que se levanta con oficio 2 avisa con el evento `levantado`, que es para la pantalla: si una ley necesita enterarse de que terminó una obra, mira en `segundo` las suyas con `P.obra[e] >= 1` y `marca` 0.

`monte`: `marca` 1, plantín; 2, a medias; 3, crecido (`PLANTIN`, `AMEDIAS`, `CRECIDO`). Es lo único de una facción que otra lee por `marca`: con `enMonte`.

**Las lomas:** `P.mapa.lomas` son cuatro, `{ x, z, r: 13 }`; con 10, en algunos mapas en una de las cuatro no entraba nada. **Justo en la punta no entra un Templo**: `cabe` da `'terreno'` en las cuatro. Entra adentro del círculo (a 5,1, 4,5, 5,4 y 7,3 m de la punta, probado), y a pie se llega a las cuatro. `donde` acepta el Templo en ese círculo, el rayo de 210 m vale si el Templo está ahí, y la computadora lo busca con `E.lugar(…)`.

### 6.2 Juntar y las dos faenas nuevas

- **`viaja: false`**: al llegar al tope de carga, entra ahí mismo y sigue trabajando.
- **Un campo de un edificio** sale de `ley.campo[k]`. Si se agota y `resiembra` es `null`, el núcleo desarma el edificio al final del paso (`cayo` con `bd` −1), y el obrero busca otro.
- **`c.gasta`**: `[1, 1]`, uno por bando: `paso` pone en 0 el **suyo** (`c.gasta[b] = 0`) y lo que saquen sus obreros no gasta el campo. Lo que saquen los del otro, sí.
- **`c.lug`** se cambia sólo con `P.ponLug`.
- **Los lugares vacíos de `P.campos` se vuelven a usar**, sólo con `conLey`: el primero que haya sido de un edificio, que ya no lo tenga, y sin nadie anotado. Los del mapa no se tocan.

**Oficio 4, faena propia** (`PROPIA`): plantar, cavar, martillar, hablar, armar. `P.tomaFaena(i, tarea, x, z)` lo pone; le guarda su lugar en el campo, como levantar. `ley.faena` usa lo que exporta `obreros.js`: `camina(P, i, x, z)`, `mira2`, `golpea`, `quieto`; `lx, lz` es el lugar, `espera` está en 0 al empezar y es de la ley. Una orden nueva lo saca. **Lo que se le encarga con Mayús espera a que termine**, también si la faena se sigue sola con `sigue: true`. Si se asusta, huye y después **vuelve a su faena**.

**Oficio 5, subido** (`SUBIDO`): está afuera del campo, sigue ocupando su lugar de gente, y se cura o no según `ley.cura`. No atiende ninguna orden ni la campana, no lo cuenta el socorro ni la computadora, y no sale en `ids`. `P.suben[m]` es cuántos lleva `m`. Su `x, z` queda donde subió: el que lo baja dice dónde. Si cae lo que lo lleva: primero `cayo`, por si la ley lo quiere bajar a su manera, y a los que queden los baja el núcleo ahí mismo, con la vida que tenían; **en los dos casos salen al final del paso**. Sirve también para una máquina en un puerto, aunque sea un pueblo de nadie: no es sólo de obreros. Si ese pueblo pasa a ser de alguien, los que no son del que se lo queda salen ahí mismo.

### 6.3 Pueblos

Con `conLey`, por pueblo y por segundo:
1. antes de `TREGUA`, nada;
2. `a0`, `a1` = `toma` de cada ley (0 si ya es suyo, si está tapado y vacío, o **si está desalojado**, sea de quien sea). Si suman los dos, `toma` vuelve a 0; si no suma ninguno, **también**. Si es uno: el mismo de antes suma; otro arranca con lo de este segundo. Al llegar a 1, cambia de mano;
3. si tiene dueño y no está cerrado ni desalojado: `P.entra(b, da, ley.da)`, y se arregla como siempre.

El primer segundo ya vale un `1 / seg`.

**El recién tomado queda con 40 %** de vida; el rendido a tiros, con lo de siempre. A tiros pasa al que lo rindió si su ley dice `seQueda`; si no, queda de nadie. El tiro que llega cuando ya quedó vacío se pierde.

Ayuda en `reglas.js`: `tomaPor({ quien(P, i), cuantos, radio, seg, ajeno })` → la función `toma` de una hoja. `ajeno`: segundos para tomar uno ajeno sin nadie armado a 24 m; 0, no se puede.

**Los tres estados:** *cerrado* y *tapado* los escribe `paso` en `parado`. *Desalojado* es un pueblo **del Imperio** (`P.bando[p] = b`), con `parado |= 2`, `mudo` 1 y `visto` 0: no da, no tira, no se le tira, no lo toma nadie, y cuenta para los cinco sin preguntarle a nadie. Cuando se va el monte, su ley hace `P.cambiaPueblo(p, 2)`.

### 6.4 Gris *(hecho)*

`src/vista/propio/gris.js`: todo en una sola malla de 512 cajas: una unidad lleva tres y un edificio dos, así que alcanza para unas 170 unidades en gris. Las que pasan de ahí no se ven. Dibuja **toda** unidad o edificio vivo sin modelo: el tamaño sale de `F.radio`, `F.eje` y `LADO`; el alto, de `TALLE` (`marcas.js`); color `#8a8f94` con una tapa del color del bando; las unidades, con una punta adelante para ver a dónde miran; en obra, crece con `P.obra`; con `F.pisa`, una losa de 5 cm, apoyada en la pendiente y por abajo de los aros de los que están parados arriba (para el clic y la barra de vida cuenta como de 0,4 m). Se elige, se apunta y tira como cualquiera. **El día que `modelos.js` o `modelosedi.js` traen el modelo, la caja no sale más: no hay que tocar nada.** En los botones, `gris()` de `iconos.js`, salvo que la facción dé un `dibujo`. Sonido y efectos: los del Explorador para `age` y `car`, los del Tanque para `bar` y `arp`, los del Depósito para los edificios.
**El monte no lleva rastrojo**: `campos.js` lo dibuja sólo si el edificio **es** una Huerta. El clic en un edificio para juntar en su campo mira `F.campo[t]`.
El `muere` con `propio: true` de una unidad no explota ni deja cuerpo: desaparece. No suena, no avisa y no cuenta en el final. Un edificio con `seVa: true`, lo mismo: baja enseguida, sin humo ni escombros.

---

## 7. Las reglas iguales para las diez

En `N propio/reglas.js`, con sus números, y **sólo con `conLey`**. Corren antes que la ley.

| Regla | Constante | Qué hace |
|---|---|---|
| **Tregua** | `TREGUA = 150` (tiene que ser igual a `PUEBLO.abre`) | nadie apunta ni tira; ningún golpe entra, tampoco los de `dana` a mano; un tanque que pasa por encima empuja en vez de pisar · `atacar` a algo que tiene dueño contesta `'tregua'` (a un pueblo vacío es ir, y se va) · los obreros no se asustan · nadie toma pueblos |
| **Sacar sin tirar** | la misma hora | es de cada hoja: `enTregua(P)`, o la marca `tregua: 1` del verbo. La marca en el campo la ven los dos **antes** |
| **Círculo de casa** | `CIRCULO = 110`, `CIRCULO_DE = { monte: 60 }` | `enCirculo(P, b, x, z, k)`: metros a donde **arrancó** el otro, fijo aunque pierda el Centro. `cabe` contesta `'circulo'` antes que `donde`; los verbos, con la marca `circulo: 1` o preguntando ellos. **Lo que nace con `P.crea`, `P.creaTodos` o `P.levanta` no lo mira nadie: lo pregunta el que lo pone** |
| **Recién tomado** | `RECIEN = 0.4` | 6.3 |
| **Sin sorpresa** | `TIROS = 7` | `conTiros(P, i)`: para despedir o retirar. Lo que vence solo no lo mira. `demoler` y desarmar lo que está a medio hacer contestan `'tiros'` ellos solos: no hay que preguntarlo |
| **Mal momento** | hasta 3 por bando | `P.ponMal`: les avisa a los dos, con hora |
| **Rendirse** | | la computadora mide las fuerzas con `P.pesa` |
| **Bestia** | | la común, sin nada |

También en `reglas.js`, para que nadie las escriba dos veces: `limpia`, `vivos(P, b, ids)`, `tomaPor`, `enMonte(P, x, z, margen = 0)` (¿ahí hay un monte crecido, de quien sea?), `quieta(P, i)`, `entre(x, z, x1, z1, x2, z2)` (metros a un tramo), `RESTOS = 90` y `MOTIVOS`.

**Ninguna de éstas pregunta por la facción.** El círculo se pinta y el reloj de la tregua se ve (parte 9).

---

## 8. La computadora

Todo con `conLey`. Sin eso, `estratega.js` hace exactamente lo de siempre: **ni un sorteo de más**.

### 8.1 Lo que pone cada ley *(hecho)*

| Clave | Firma | COMUN |
|---|---|---|
| `ia.manera` | `(E) → { mezcla, reparto, obr, et, … }` o `null`. Se llama al empezar y cada vez que cambia la etapa. `mezcla` y `reparto` son **los de esa etapa sola**: `mezcla: { leg: 3, bar: 2 }`, `reparto: { c, h, l }`. Lo demás pisa a `E.m`, con la forma de `MANERA` (`obr`, `et`, `etT`: una lista por etapa) | `null` |
| `ia.gesto` | `(E)`, una vez por segundo, cuando `(P.n + 7 * bando) % 20 === 0` y ya empezó, con la mirada recién hecha. Manda por `P.orden(E.bando, …)`, como una persona. Se apaga con `computadora(b, { gesto: 0 })` | `null` |
| `ia.sirve` | `(P, b, p)` → ¿con la tropa que tengo, me puedo quedar con ese pueblo? Con `false` no lo elige ni el grueso, ni las visitas, ni las partidas sueltas | `null`: todos |
| `ia.aparte` | `(E, i)` → ¿esa unidad ya tiene trabajo? Con `true` va a `E.otros`: el general no la cuenta, no la mueve ni la manda a curarse. La maneja `ia.gesto` (la barcaza anclada). Se pregunta por cada una, una vez por segundo | `null`: ninguna |
| `ia.ordena` | `(E, ids, g)` → a quiénes se les dice esa orden, de los `ids` que iban. Para la que es del general pero no obedece siempre, o se mueve sólo en bloque: el gesto y el general dejan de pelearse por ella | `null`: a todos |
| `ia.base` | `(E)` → ¿ya puedo ir a la base del otro? | `null`: con más de la mitad de los pueblos. **La que no los toma tiene que ponerla**, o no ataca nunca |
| `ia.lugares` | `(E)` → `[{ x, z }]`: qué cuida afuera además de sus pueblos. Hasta ahí llega el frente, ahí se da socorro, ahí se retira y ahí pone el segundo Centro; a menos de 60 m de un pueblo, vale como tenerlo | `null`: nada |
| `ia.guarda` | `(E)` → cuánto de lo que hay en la caja no se gasta ahora, sumados los tres recursos. No compra nada, ni junta para nada, ni cambia un recurso por otro si con eso queda menos: es la plata de un verbo (el sobre de Sakaguchi). Se apaga con el gesto | `null`: nada |
| `pesa` | `(P, b, i)` → cuánto vale ahora esa unidad propia. Con `i = -1`, lo que vale el bando fuera de su tropa. La llama también `P.pesa` | precio por la vida que le queda, si tiene arma; −1: 0 |
| `flanco` | `(P, b)` → `[{ x, z, id, vale }]`: por dónde **me** duele, mirado por el rival. Hasta 8. `id` de una unidad viva: algo que cazar mientras anda. `id` de un edificio, o −1: un lugar adonde ir a pegar; `vale` 1 es como un edificio cualquiera, y 1,4 como un Depósito | `[]` |
| `trato` | `(P, b)` → `{ puntas, abierto, congente, esperaHasta, noEntrar, recula, estorba, sale, deja, manda }`: cómo conviene jugar **contra mí**. Se puede decir sólo lo que cambia: `{ puntas: 2 }` | `{ puntas: 1, abierto: false, congente: 0, esperaHasta: 0, noEntrar: [], recula: null, estorba: [], sale: [], deja: 0, manda: [] }` |

`trato`, que el general lee cada vez que decide y deja en `E.tr`: `congente`: cuánto a pie por cada vehículo, en plata; si le falta, pide a pie · `esperaHasta`: hora hasta la que el grueso no empieza nada. **No espera** para defender su casa, ayudar a un pueblo suyo, cuando el otro tiene los cinco, ni si le sobra tropa para terminar la partida · `noEntrar`: `[{ x, z, r }]`, ahí no va ningún grupo salvo a defender · `recula`: `{ x, z, r, hasta }`, para el que pega de más por un rato: si el grueso ya está peleando ahí, se va hasta 100 m para atrás (`RECULA`, a ojo) y a esa hora vuelve a lo que estaba haciendo. El fácil no se da cuenta, y en su propia casa nadie recula · `estorba`: `[{ x, z, r, cuesta, id }]`, donde pasar sale caro pero se puede. `cuesta`: cuántos metros de rodeo valen la pena; `id`: lo que hay que romper para que deje de estorbar, o −1. Con eso el general da la vuelta si le conviene; si no hay por dónde, y a 120 m le sobra con qué (que alcance con el 60 % de lo que lleva), lo rompe; y si no, paga · `sale`: `[{ x, z, r }]`, lo que tienen encima y se esquiva caminando: el que quedó adentro **y mudo** camina de costado hasta salir y vuelve a lo suyo, y los demás siguen. Tarda en darse cuenta lo que diga su nivel: el fácil 3 s, el normal 1,5, el difícil 0,75 (`REFLEJO`) · `deja`: cuántos a pie deja parados al lado de cada pueblo suyo; salen del grueso, los que están más a mano, y al que cae lo repone a los 75 s (`PUESTO`). No cuentan como partida suelta · `manda`: `[{ id, n }]`, a qué unidad mía hay que correr **ya** y con cuántos: van los más cercanos, si ahí no hay tropa que los pare · `puntas`: con 2, le entra por dos lados a la vez: 8.2 · `abierto`: marcha en tres filas separadas 26 m, y se cierra al llegar o cuando hay con quién pelear. Los relojes del rival los sabe por `P.mal[1 - b]`, igual que una persona.

**Una mezcla con claves que no son tipos** (`leg`) o de tipos nuevos (`bar`) anda: lo que vale es lo que cuesta según `cosa`, el lugar es el de los que da `sale`, contra qué sirve sale del arma y el blindaje de los que salen, y es «de guerra» si sale alguno con arma. Lo prueba `ganchos.mjs`.

**Lo que hace distinto con leyes:**
- Lo que `cosa` da `null` o `verbo: true` no entra en la lista de lo que quiere, y no junta para eso. Lo que sale con un verbo es de `ia.gesto`.
- Pasa de etapa pidiendo el edificio de siempre (Cuartel, Fábrica, Arsenal) sólo si su ley lo tiene; si no, le alcanza con **tener de dónde sacar tropa**. Obreros, mejoras y Artillería, en cualquier edificio que `sale` diga. Y si su `manera` pide menos obreros que los que hacen falta para la etapa que sigue, pasa con los que pide.
- Busca dónde construir al lado de cualquier edificio con `F.alce`, y dónde descargar por `F.baja`.
- Su tropa es lo que tiene arma y no está `aparte`; el Hard Asset, el Carguero y los de `ia.aparte` van a `E.otros` y no los mueve; los subidos, a ninguno.
- No se queda parada en un pueblo que no avanza: al minuto al lado sin que se mueva `toma`, ni la vida, ni haya con quién pelear, lo deja, y por dos minutos no vuelve. A los tapados y los desalojados no va.
- **No mira `ley.cura`**: manda a los heridos a un Centro o a un pueblo suyo, como siempre. La facción que se cura en otro lado los lleva con `ia.gesto`.

La ley ve de `E`: `P bando z m W ej otros hay E obras alarma main tr` y las funciones `obra(k, cuantos, donde)`, `lugar(k, x, z, r, nota)`, `vale(i)`, `junta(q)`. No escribe en `E` más que en `E.suyo`, un objeto que es de ella.

### 8.2 Entrar por dos lados *(hecho)*

En `estratega.js`: `puntas`, `dosLados`, `mitad`, `dosPuntos`, `cuidaPunta`, `vuelve`, `aguardan` y `une`. Los números, en `DOS`, que dice qué es cada uno.

- **Por cuántos lados:** `E.m.puntas ?? E.tr.puntas`. Lo dice la ley del otro; `m.puntas` manda sobre eso y es para medir, y anda también sin `conLey`. En el juego de siempre es 1 y no corre nada.
- **Cuándo.** El grueso va a una base o a un pueblo cuidado, sin `prisa`. Van juntos hasta una vez y media la distancia de espera (125 m de un Centro, 95 de un pueblo); ahí se juntan, a lo sumo 20 s, y recién entonces se parten: así andan separados lo menos posible. Tienen que ser 8 o más, valer 900 o más y no tener enemigos encima. **Con dos piezas de Artillería y defensas que voltear no se parte**: eso es un sitio, y se hace de un solo lado y de lejos.
- **Los dos lugares**, a la distancia de espera, con 105 a 150 grados entre medio (menos no: al salir de ahí ya se cerraron 15 o 20), donde se pisa, donde ningún cañón llega, sin tropa de ellos y afuera de `noEntrar`. Se mide caminando, con los campos de `nav.js`: lo que está del otro lado de un arroyo no queda cerca. Si no hay dos, se entra por uno.
- **Partir.** Los tanques y la artillería con la primera, hasta la mitad de lo que valen todos; lo ligero con la segunda. No es la receta que decía acá (una mitad de cada clase): así cada una anda a un solo paso, y al que se cubre mirando a lo que más vale, la infantería le entra de costado. La segunda es **un grupo aparte** en `E.sqs`, de nombre `'punta'` (`E.punta`); el que reparte la tropa nueva y el que decide por cada grupo se la saltean.
- **Entrar juntas.** Llegó la que tiene tres cuartos de lo suyo a 22 m de su lugar. Si a la otra le faltan 3 s o menos, entran; la más ligera sale después, para que las dos lleguen a los tiros a la vez. A los 30 s de esperar, u 80 de haberse partido, se juntan y entran por un lado.
- **Si a una la agarran en el camino**, o se le viene tropa encima, la otra no la espera: le cae de costado al que la agarró. Si recién se separaban (menos de 60 m), vuelven a ser una.
- **Deshacer.** Si el grueso huye o cambia de blanco, o a la segunda le queda menos del 30 %, vuelve a ser uno. La segunda mitad no decide nada sola.
- `E.hizo` lleva la cuenta: `asaltos parte dos choque junta suelta`. La saca `tools/cruces.mjs`. También cuenta `rodea` y `rompe`, que son de `estorba`.

**Qué rinde, medido.**
- Pelea armada (`node pruebas/propio/escudo.mjs 90 1.1`), entrándole a gente plantada en un pueblo: contra el escudo gana 79 de 90 por dos lados y 72 por uno, y le queda 9 puntos más de lo que llevó (± 3); contra la misma gente sin escudo, 2 menos (± 2). Lo que rinde es el costado, no partirse.
- Partidas enteras contra la que entra por un lado, las dos con la ley común: gana 53 % de 200 (entre 46 y 60), o sea que empata. Se parte en uno de cada cinco asaltos, y en uno de cada dieciséis entran juntas de verdad: en el resto a una la agarran antes o se vuelven a juntar.
- **Partidas enteras contra un escudo que tapa de frente** (`ESF`, que juega con el general de siempre): 20 % de 80 por un lado y 19 % de 151 por dos. **No se nota, y ahí no hay de dónde.** En esas partidas (16, por un lado), de todo el daño que recibe el del escudo, un décimo es en asaltos a algo cuidado; tres cuartos es mientras el otro aguanta en su lugar o cuida lo suyo. Sacándole el escudo entero en cada asalto, que es más de lo que puede dar cualquier maniobra, se gana 23 % de 80. Y el general va a lo más flojo: en 20 partidas, de 42 salidas a algo cuidado, en 36 casi no había tropa en el blanco (menos de un cuarto de lo que iba), y en 24 iban menos de 8. De las 9 que se partió, en 7 no había nadie. Contra una que además se planta cuando aguanta, lo mismo: se partió 9 veces en 20 partidas, y con tropa enfrente ninguna.

**Para la hoja que lo necesite (NRE).** Contra una ley que pega o aguanta más de frente, `puntas: 2` sola no la empareja: la pelea grande es en campo abierto y defendiendo. Se probó de seis maneras mandar lo ligero de costado también ahí, 40 peleas armadas cada una: la mejor, +3 ± 5 puntos contra el escudo y −3 ± 3 sin él. No quedó ninguna. Lo que hay que mirar cuando exista la legión de verdad es que el general quiera ir adonde está plantada, y eso sale de cómo `pesa` cuenta a la plantada.

### 8.3 Medir un cruce *(hecho)*

`node tools/cruces.mjs A B --n 80 --en archivo.txt`: computadora contra computadora, la misma semilla de los dos lados. `A` y `B` son una ley de `LEYES` o `COMUN`, y con `+clave=valor` se le pisa algo al general (`COMUN+puntas=2`), se le apaga el verbo (`EFE+gesto=0`), o se juega con su ventaja y nada más, tenga o no su ley hecha (`NAS+solo=1`; con `+solo=2`, la ley común con el general de ésa: el control). Dice cuánto gana, con su error; por qué; cuánto dura; el verbo de cada una, cada cuánto y desde cuándo; y los asaltos. **Se corta y se sigue** con la misma línea, y con un `--n` más grande juega las que faltan. Cada partida anota con qué reglas se jugó: si cambió el núcleo, las de antes quedan en el archivo pero no se mezclan. Con 80 partidas el error es de unos 11 puntos.

---

## 9. La pantalla

*(hecho)* Nada de esto existe sin `P.conLey`: ni un elemento, ni una clase, ni un renglón de la ayuda; `entrada.propio`, `hud.propio` y `arenero.j.propio` son `null`. **Para PC, con mouse y teclado**, de 1280×720 a 2560×1440: nada de esto tiene versión con los dedos. **El ejemplo completo, con una de cada cosa, es `pruebas/propio/entra.js`**: conviene copiar de ahí.

### 9.0 Cómo se enchufa una facción

| | Archivo | Y su renglón en |
|---|---|---|
| La ley | `N propio/XXX.js` | `N propio/index.js` (`LEYES`) |
| Las palabras y qué se aprieta | `src/facciones/XXX.js`, que ya está | — |
| Lo que se pinta en el campo | `src/vista/propio/XXX.js` | `src/vista/propio/index.js` (`VISTAS`) |

La que no trae alguno, no pasa nada: sin ley juega con COMUN; sin `propio`, la W sigue siendo el grupo; sin vista, no pinta nada. Lo que lee lo declarado para la pantalla está en mando `ley.js`, sin DOM, así que se prueba en node.

### 9.1 Qué declara `src/facciones/XXX.js`

Cada campo está explicado arriba de `src/facciones/index.js`. Los de siempre siguen igual. Los nuevos, todos opcionales: `tarjeta` (tres líneas para el inicio, de hasta 80, 210 y 155 letras; la tercera también la lee el que juega contra ella), `lema` (una frase, al pie de la tarjeta), `propio.consejo` (lo que se le dice al final al que perdió, si lo de siempre nombra algo que ella no tiene), `avisos`, `voz` (quién habla por la radio: un nombre, o uno por clave y `todas`), y las claves de `frases` `arranca gesto gesto2 propio mal` (`gesto2`: lo que dice si el verbo principal sale dos veces seguidas; una vez sí y una no). Y uno que sólo se mira con `conLey`:

```js
propio: {
  verbo: { v, n, forma, quien, elegi, ayuda, dibujo, arma, dice, radio, ancho, tipo, circulo, mantiene, largo, k, frase, lee, dicho, opciones, fijos, segura, consejo },   // la W y el botón grande
  otros: [ … igual que el verbo, y con su `tecla` … ],                   // hasta tres, al lado
  clic: [{ v, cuando(P, yo, ids, blanco, p), dice }],                   // el clic derecho que es un verbo
  cuenta: { n, dice, dibujo, lee(P, b), ajena },                        // el único contador propio; `ajena`: el rival también lo ve. `lee` → { v, de, reloj, tono, dice, parte, raya }: `dice`, qué alcanza con eso, al lado; `parte` (0 a 1), una tira llena hasta ahí, con una marca en `raya`
  obra,                                                                 // lo que dice un edificio propio a medio hacer, si no lo levantan los obreros
  filas(P, b),                                                          // hasta tres tarjetas fijas a la izquierda: { n, dice, reloj, tono, ids, x, z }
  ajenas(P, b),                                                         // lo mismo, para el otro, en un renglón solo y con `dibujo` en vez del nombre
  cosas: { leg: { n, pl, f, dibujo, dice, mas, gana, pierde, tecla, calla } },           // lo que se encarga y no es un tipo, o lo que cambia en uno que sí; `calla: 1`, que perderlo ya lo dice un aviso suyo
  junto(P, i),                                                          // a quién más se elige con uno (la legión)
  no: { fama: ['La {leg} todavía no es Famosa', 'Sin fama'] },          // textos de los motivos: [entero, el del botón chico], o uno solo; o una función `(eco) =>` que da cualquiera de los dos
  pueblo(P, b, p, tropa),                                               // cómo se queda con ese pueblo, o que no los toma; `tropa`: hay soldados elegidos, y el clic los mandaría ahí
  tuyo, toma,                                                           // dos textos: la ficha de un pueblo propio, y quién lo está tomando
  ojo(P, b, ids, x, z),                                                 // lo que EL OTRO tiene que saber antes de mandar gente ahí: «Peaje: 84»
  final(P, b),                                                          // [[nombre, valor], …]: hasta tres, para la hoja del final
}
```

| | |
|---|---|
| `forma` | **`ya`**: sale al apretar · **`punto`**: se apunta y sale con un clic · **`linea`**: se aprieta, se arrastra y sale al soltar, en **una** orden |
| `quien` | `null` (no manda ids), `'obreros'`, `'tropa'`, `'todos'` o `(P, i) => sí o no`: se filtra lo elegido |
| `elegi` | lo que dice el botón si no hay ninguno elegido que sirva: «Elegí cargueros». Unas veinte letras |
| `solo` | 1: sin nadie elegido sale igual, porque la ley busca a quién mandar |
| `opta` | `'tropa'`: con `quien` en `null`, manda a los elegidos de esa clase si hay alguno; si no, sale sin `ids` |
| `funda` | el edificio que pasa a ubicar el mismo botón cuando no hay elegido ninguno de `quien`. El nombre, entonces, lo dice `lee` |
| `como` | qué hay que hacer con el mouse, si no alcanza con lo de su forma: «Clic en el lugar» |
| `arma(P, yo, o)` | completa la orden (`k`, `n`, `blanco`) a partir de `{ q, v, ids, x, z, x2, z2, blanco, largo }` |
| `dice(P, yo, o, no)` | el texto al lado del cursor mientras se apunta: precio, segundos, «5 aldeas dicen que sí» |
| `radio`, `ancho` | metros del redondel o del trazo que se apunta; si no dice, 3 |
| `tipo` | el edificio que pone: el fantasma es ese edificio |
| `circulo` | el tipo por el que se mide el círculo de la casa del otro (`'monte'`: 60 m), si lo prohíbe la ley por su cuenta y no el `circulo: 1` del verbo |
| `k` | una palabra o un número que va siempre en la orden: dos botones pueden ser del mismo `v`. En la repetición, el nombre que se dice es el del que tiene esa `k` |
| `frase` | la clave de `frases` que dice la radio al salir, si no es `gesto` o `propio` |
| `lee(P, yo, ids, k)`, en un verbo | el botón lleva su cuenta: `{ n, dice, pie, reloj, de, tono, globo, largo }`. `ids` son los elegidos que le sirven; `k`, la opción elegida, si tiene `opciones`; `n` y `largo`, su nombre y lo que hace mantenido, si ahora son otros que los de siempre («Prender 4», «Apagar 10»). `dice`, cómo va, hasta catorce letras; `reloj` y `de`, hasta qué hora y cuántos segundos eran, para el número y la vela que se achica; `pie`, lo que va abajo si no corre nada y se puede (si no se puede, va el motivo); `globo`, lo que dice con el mouse encima, en vez de `ayuda`. Con uno que lo tenga, los botones son todos del mismo tamaño |
| `dicho(o)`, en un verbo | cómo se llama esa orden en una repetición, si el mismo botón hace dos cosas |
| `opciones(P, yo)`, `fijos` | de qué se elige adentro del verbo, hasta ocho: `[{ k, n, $, antes, dice, globo }]`. Con el verbo en la mano salen de tarjetas donde va el panel; se elige con su número (sin Ctrl ni Mayús, que siguen siendo del grupo) o tocándola, y queda para la próxima. La `k` va en la orden, y la reciben `lee`, de cuarta, y `dice`, en `o.k`. `fijos`: los motivos **suyos** que apagan la tarjeta sin mirar el lugar |
| `segura(P, yo, ids)` | qué se pierde, o `''`. Si contesta algo, apretarlo una vez lo dice y no manda nada; la segunda, con los mismos elegidos y antes de tres segundos y medio, sale. Es lo de Demoler. Sólo en los `'ya'` |
| `dibujo` | trazos de SVG de 24 × 24. Un trazo con `class="papel"` y `style="--papel:color"` va relleno: apagado si no corre nada, vaciándose con el reloj de `lee` o de `ajenas` (que tiene que decir `de`), y rojo si es un mal momento |
| `tecla` | la de cada uno de los `otros`: si no dice, **J**, **L** y **Mayús+W**. Las tomadas: `A M S G X Q P W O C B Z H Y` y, en los botones, `F T E R N V U D I K` |
| `mantiene`, `largo` | segundos que hay que tenerlo apretado, con un anillo que se llena, y cómo se llama lo que hace. Un `ya` con `mantiene` y sin `largo` sale **sólo** apretado: el toque llega sin la `k` y la ley lo niega con un motivo que lo explica. El que se apunta queda en la mano al apretar, y el clic no espera a que suelten; el `ya` sale al soltar. Manda el mismo `v`; `arma` recibe `o.largo` y pone otra `k` |
| `consejo` | `(P, yo)` → una o dos frases, o nada: cuándo conviene usarlo. Sale una vez por partida entre los consejos, la primera vez que diga algo |
| `cuando` | contesta si ahora el clic derecho es ese verbo, o lo que se le suma a la orden. En el radar vale lo mismo, con el edificio o el pueblo que haya a menos de 9 m |
| `lee` | `{ v, de, reloj, tono }`: el número, sobre cuánto, hasta qué hora, y `'mal'` si va en rojo |
| `filas` | una por legión, por deuda, por aldea: `n`, un nombre corto; `dice`, cómo está, hasta doce letras; `reloj`, hasta qué hora. Tocarla elige a `ids` y lleva a `x, z` |
| `ajenas` | lo que el rival tiene que ver, hasta tres: con `dibujo` y `globo`. En una repetición, que no tiene botones, salen las de los dos bandos |
| `no` | los segundos son `{n}`, que en un `'~motivo'` también se ponen; lo demás que vaya entre llaves sale de `P.noDatos`. El corto, hasta doce letras; el que no lo trae usa el de todas, y si no hay, «Ahora no» |
| `gana`, `pierde` | contra quién va bien y contra quién mal una unidad de las nuevas. Sin eso ese renglón no sale |
| `pueblo` | una frase sin punto final. La dicen el panel y el aviso de las 2:30, cuando se abren. Sin ella, la pantalla dice cómo se toman siempre: hay que ponerla si la ley cambia `toma` |
| `tuyo`, `toma` | lo que dice la ficha de un pueblo propio, si ahí no se cura la tropa como en todas; y quién lo está tomando, si no es «tu tropa» («la luz»). Cuánto da sale de `ley.da` |
| `ojo` | `b` es el bando de esta facción, y los `ids` son del otro: se lee al lado del cursor del rival, con esa gente elegida. Mira el lugar adonde los manda, no el camino |

`avisos`: `{ clave: { mio, suyo, tono, va, frase } }`, el texto para el dueño y para el otro (el que falta, no se muestra), si el cartel lleva al lugar, y qué clave de `frases` dice la radio del dueño (un mal momento, si no dice otra, `mal`); `{n}` es un dato del aviso, y `{h}`, cómo le dice a la chatarra el que lo lee. Las frases del modo, hasta 80 letras. **El núcleo manda la clave; el texto es de acá**: cambiarlo no mueve la huella ni la marca.

### 9.2 Qué declara `src/vista/propio/XXX.js`

```js
import { Vista } from './piezas.js';
export default class extends Vista { actualiza(alfa, dt, camara) {}  evento(e) {}  fantasma(o, no) {}  obra(o) {}  radar(r) {}  suelta() {} }
```

La clase recibe `{ motor, P, mapa, yo, b, modelos, edificios, unidades, fx, sonido, piezas }`. Mira `P` y no escribe nunca. Con `edificios.guia.set(id, [giro, echado, carga, vuelta])` mueve las partes `espejo` y `carga` de un edificio (al irse, las borra); con `edificios.oscuro.set(id, 0 a 1)` lo deja a oscuras y con `unidades.apaga[i] = 1` le corta la luz a una unidad; con `sonido?.propio?.(fac, clave, x, z)` hace sonar lo de `propio.sonidos`; en `nubla`, de 0 a 1, dice cuánto sol se le va al campo (manda la que más pide); y en `senala`, un `Set`, a qué unidades mudas o quietas ya marca a su manera, para que no lleven además el aro gris. **Se arma una por bando que la juega** (`b`), la maneje quien la maneje: lo que el otro tiene que ver sale de la suya. `fantasma(o, no)` pinta la orden que se está apuntando, y con `null` la borra; si devuelve `true` ya pintó todo, y el fantasma de fábrica no va. `obra(o)`, sólo en la del que juega: el edificio que se está por ubicar, `{ tipo, x, z, no }`, en cada cuadro.

Se pinta con `this.piezas`, que se piden **en cada cuadro**: la que no se pide, no está. `circulo(x, z, r, { color, raya, parte })` · `camino([[x, z], …], { ancho, color, lleno })` · `marca(x, z, r)` («esto se toca») · `aro(i)` · `reloj(i, hasta, { parte })` · `numero(x, z, n, { alto, de })`, con `de`, «3/5» · `cartel(x, z, 'XII', { alto, talla })`, hasta doce letras · `abanico(x, z, giro, medio, r)`, para dónde mira y cuánto cubre · `precio(clave, { x, z, texto, $, o, no, dibujo })`, un cartelito que se toca y manda la orden `o`; `dibujo`, los trazos que lleva adelante. `piezas.elegido[v]` dice con cuál de sus `opciones` saldría un verbo. Van adentro de las mallas de `marcas.js` y no suman dibujos, menos `cartel`, que es uno por cada uno: tres o cuatro están bien, cuarenta no. El color es `'mio'`, `'suyo'` o uno suelto: el de la facción no va, que verde y rojo son de uno y del otro.

`solidos(alfa, dt)` se llama en cada cuadro, antes que `actualiza`, para lo que es un modelo y no una marca: `this.edificios.pieza('XXX_nombre', b, x, y, z, { giro, esc, color, corte, quema, golpe, sombra, alza })` pone uno de los de `PROPIOS` en el dibujo de los edificios; `alza`, a cuántos metros del suelo va, para que su sombra no se pierda si él queda fuera de cuadro. `this.edificios.otro[b] = { arsenal: 'XXX_nombre' }` cambia con cuál se dibuja un tipo; al soltar se devuelve en `{}`. `this.unidades.baja[i] = 1`: ése se va con el arma baja. Es lo que usa el Shogunato para sus faroles, su grúa y su cobro.

Y lo que agregó la Unión. Lo que se pone, se borra al soltar:
- `dibuja`, un `Set` de tipos que la vista deja puesto al crearse: a esas unidades las pinta ella con sus piezas, y la caja gris no sale. Su clave va en `propio.modelos`, y la foto del botón sale de ahí.
- `this.unidades.sueltas[b]`, en cada cuadro: tropa que se ve y no está en el campo, `{ t, x, y, z, g, ip, ir, paso }`. Son los que bajan en paracaídas y los que se fueron y siguen caminando. No llevan barra ni se tocan.
- `this.fx?._sale(fx.t, x, z)`, el polvo de siempre.
- Lo que baja del cielo, por el rayo del sol: `x + alto · SOL.x / SOL.y`, y lo mismo en z. Así la sombra está desde el principio en el lugar donde va a caer.

`radar(r)` pinta lo suyo en el radar, quince veces por segundo: `r.linea([[x, z], …], { color, raya })` y `r.punto(x, z, { color, r })`, en metros del campo.

Lo común a las diez, en `todas.js`: el fantasma de fábrica, el círculo de la casa del otro **sólo mientras se apunta un verbo que lo respeta o se ubica un edificio**, y el aro gris de lo quieto (`freno` menor que 0,35), lo mudo y lo cerrado, desalojado o tapado.

### 9.3 La W y el botón

- Sin el modo, la **W** hace un grupo. Con él, **es el verbo principal y el grupo pasa a la Y**, además de su botón y de Ctrl o Mayús y un número. Si la facción no declara un principal, la W sigue siendo el grupo.
- **El botón** (`.verbo`, en mando `propio.js` y `propio.css`) está fijo arriba de los de siempre. El de la W mide el doble con uno o dos verbos más al lado; con tres más, los cuatro miden igual. Muestra el nombre, la letra, el reloj si `P.puede` contesta `'espera'` (con `P.noEn`), y el motivo si no se puede.
- **Mientras se apunta**, el modo de `entrada.js` es `'propio'` (mando `verbo.js`). Lo sueltan Esc, el clic derecho y apretar de nuevo lo mismo; con Mayús queda en la mano para otro. La cámara se mueve igual, la caja de elegir no se abre y el panel de abajo se esconde, como al construir. Se cierra solo **sólo si el verbo tiene `quien` y de lo elegido no queda nadie que sirva**.

| | |
|---|---|
| `ya` | la tecla o el botón, y sale |
| `punto` | la tecla o el botón; el fantasma sigue al cursor; clic |
| `linea` | la tecla o el botón; apretar es la primera punta, soltar la segunda. Menos de 2 m no manda nada, y **soltar en el radar, en un botón, afuera de la ventana o con un cartel abierto, tampoco**: el verbo queda en la mano |

- **El fantasma, el cursor tachado y el «no se puede» salen de `P.puede(yo, o)`** en cada cuadro, con la misma orden que después se manda (`pide`, en `ley.js`), **ya redondeada al cuarto de metro**. Un verbo que no puede preguntarse 60 veces por segundo está mal hecho.
- Mientras se mira una repetición no se manda: los botones no están, y quedan el contador, las tarjetas y las franjas. Las repeticiones con `cab.propio` se abren sólo con `?propio=1`; sin él, el cartel dice «No se puede ver acá», y no que son de una versión vieja.

### 9.4 Lo demás

- **Arriba**, donde va el tiempo: hasta 2:30, «tregua» y lo que falta, y un aviso cuando termina. Al lado de la gente, el contador propio, y a la izquierda las tarjetas de `filas`; el del rival, sólo si su `cuenta` trae `ajena: true`, cuelga a la izquierda con su nombre.
- **Mal momento**: `P.mal[b]` es una **lista de hasta tres**: una franja por cada uno, para los dos, primero las propias, con clic que lleva al lugar y con reloj si `hasta` no es 0.
- **Motivos**: la lista de los de todas es `MOTIVOS` (`N propio/reglas.js`), y los de cada una, `P.ley[b].motivos`: la prueba recorre las dos y falla si a uno le falta texto. `frasea` (mando `razones.js`) mira primero `propio.no` de la facción, después los de todas.
- **`P.luego`** no es un error: el aviso va en ámbar. Lo deja también `P.puede`: el fantasma, y el cursor de un clic derecho común, lo dicen antes.
- **Elegir**: la caja toma a los de `freno` 0. El que va subido (5) no se elige. `junto` se aplica a todo lo que entra en la selección.
- **Los botones** de un edificio salen de `ley.sale` y `ley.cosa` (`sacaDe` y `obrasDe`, en mando `ley.js`); los que vienen con `verbo: true` no van: los pone el verbo.
- **F1** suma una sección con los verbos. **El radar** pinta los círculos, `P.mal` y lo que ponga la vista de cada una, y el clic derecho ahí pasa por `clic`. **La línea de tiempo** (`relato.js`) dice un pueblo que quedó de nadie.
- **La guía y los consejos** salen con `conLey` desde el paso 1, y le preguntan a la ley qué hay (`M ley.js`: `tiene`, `dondeSale`, `haceObreros`, `dosCajas`). Un paso de la guía lleva `si(P, b)` si hay leyes que no lo tienen, y `nom(P, b)` si el nombre cambia. El verbo lo enseña el consejo `poder`, con lo que diga `verbo.consejo(P, yo)`; además lo cuentan la tarjeta, la ayuda del botón y F1. En la hoja del final hay un renglón, «Lo suyo», con lo que diga `propio.final`; los consejos de esa hoja no miran las reglas de cada una.

---

## 10. Hoja por hoja

Las reglas y los números son los de `hojas/XXX.md`. **efectos** = lo que escribe `paso`. Los tipos nuevos y los ganchos que faltan, en la parte 19. La versión anterior de esta parte, con lo que a cada una le faltaba, está en git (`b61facb5`).

### 10.1 El poder

| | Con qué | De dónde sale |
|---|---|---|
| **EFE** · monte | `hace.bosque` `Ip`; plantar es `faena`; tipo `monte` con su `marca`; `segundo` lo hace crecer y lo pisa; efecto `freno` ×0,5 al ajeno; `golpe` con `x0, z0` y `arma` para lo que tapa | De cero. El `golpe` está probado en `plan/simulador/facciones/monte.mjs` |
| **ASC** · sobrecarga | `hace.carga` con `mantiene: 1`; `golpe` ×1,3; efectos `freno` 0 y `mudo` a los dormidos; `P.ponMal`; `trato.recula` | **Hecho**, en `ASC.js`, desde la común |
| **FCU** · contratos | `hace.firma` `kp` con `circulo: 1`, `hace.echa` `i` con `conTiros`, `hace.compra` `b`; `segundo` hace caer con `P.creaTodos`, cobra y saca con `P.saca`; `toma`, lo mejor entre la común y comprar | `FCU.js`, sin la caja única ni la válvula |
| **ZJP** · las Casas | `hace.pide` y `hace.paga` `k`; `cayo` cuenta lo roto y el cuarto que se lleva el otro; efecto `mudo` al que se va; `P.saca`; `P.ponMal`, uno por deuda; `propio.ajenas` | `ZJP.js`, arrancando como todos |
| **NRE** · el águila | `hace.aguila` con los elegidos; la legión en `P.propio[b].leg` y su número en `marca`; `segundo` escribe `P.galon`; `cayo` cuenta y pierde el águila. En la pantalla, `junto` y `filas` | De cero, con pedazos del borrador |
| **ZAL** · treparse | `hace.trepar` `ib` con `tregua: 1`; ir y martillar es `faena`, con `dana(…, 'maza')`; efectos `freno` 0 y `mudo` a la máquina con tres arriba | De cero. Probado en `plan/simulador/facciones/campo.mjs` |
| **NAS** · la luz | `hace.luz` `Pk`; `rinde` ×1,2; `cura` y `toma`, lo mejor entre la común y la luz; efecto `mudo` al ciego; `P.ponMal` en el fondo; tipo `templo` | `NAS.js`, sin lo que tapaba sus faltas |
| **SHD** · canal y compuerta | `hace.canal` `Ipl` con `circulo: 1`; cavar es `faena` con `sigue: true`; `hace.abre` `p`; efecto `freno` ×1,5 en el canal y ×0,4 en el barro; `segundo` mira quién lo tapa; `P.ponMal` con hora | De cero |
| **APF** · radio y aldeas | `hace.radio` `Ip`; `segundo` larga a cada uno a su hora con `P._tropa`; efectos `freno` ×1,3 y `mudo` al que corre; `P.ponMal`; `hace.funda` y tipo `aldea`, con `donde` | De cero |
| **HSN** · el flete | `hace.flete` `Ib`; el pueblo, en `lazo`; `segundo` cobra con `P.entra` y lo manda a la otra punta con `P._tropa`, `callada`; `P.sube` y `P.apea` para esconderse; `cayo` le paga al que rompió | De cero, con la ruta del borrador |

**`freno` se multiplica**, nunca se escribe encima: ya trae la ventaja de cada uno (parte 3).

### 10.2 La unidad única

| | Con qué | Le alcanza lo que hay |
|---|---|---|
| **Carpincho** | `segundo`: la propia más golpeada a menos de 8 m, con 3 s sin recibir. No `cura`, que espera 7 s y que no haya tirado | Sí |
| **Vigía** | `hace.planta`: efectos `freno` 0 plantada, `mudo` caminando | Falta que cuente como defensa: 19 |
| **Hard Asset** | tipo `age` con `unico`; quieto 3 s, es Depósito | Falta: 19 |
| **Ashigaru** | `golpe` con la velocidad | Falta el arma y que no frene: 19 |
| **Testudo** | | Falta `tapa`: 19 |
| **Tejón** | `hace.trinchera` `ipl`; la lista en `P.propio`; `golpe`, que ya le pregunta a las dos leyes, y así vale para cualquiera que esté adentro | Sí |
| **Hijos del Cóndor** | `hace.salto` `p` con `circulo: 1`, desde la Pista; caen como los de la Unión, con `P.creaTodos` a los 6 s | Sí |
| **Jiaolong** | `golpe` anota a quién moja y a los de al lado; efecto `freno` ×0,5, sin sumarse con el barro. Tira `bala`, con poco daño: el agua la pinta su vista | Sí. Probado en `plan/simulador/facciones/persigue.mjs` |
| **Kiboko** | `P.sube`, `P.abordo`, `P.apea`; `cayo` los baja con la mitad de la vida | Sí |
| **Contenedor** | `cayo` y `P.entra` | Sí |

### 10.3 Los pueblos

Las diez los toman igual: `toma` de la común, `seQueda: true`, `da: 0.3`. La Unión cobra 0,4 (`SOLAS.FCU.da`) y además puede comprar uno vacío; el Reino Celeste además toma uno vacío alumbrándolo 20 s. Ninguna los tapa, los desaloja ni comercia con ellos: `parado` 2, 4 y 8 ya no los usa ninguna.

### 10.4 Lo que no entra limpio

1. **El `golpe` no entra en el daño prometido**: contra lo que está tapado por un monte o una trinchera, algunos tiros se van a creer de más. Es puntería, no daño.
2. **La W cambia de dueño** sólo en este modo. El que viene del juego público aprieta W para agrupar y dispara el verbo: hay que decirlo al empezar.
3. **`P.suelo`** y la red de canales son 44.100 lugares cada una en la huella de cada minuto y en la copia. Medido con los 44.100 puestos: la huella pasa de 0,1–0,2 ms a 0,7–1,0 ms (una por minuto); en la copia, de 3 a 5 ms con o sin, no se nota.
4. **La marca del núcleo cambia** con cualquier toque a `src/nucleo`, y `repetir.js` no deja seguir ni mirar una partida de otra marca. Es lo único que la persona del juego público podría notar.
5. **La computadora no aprovecha sola lo que no es atacar**: que cure en el Centro, que siga una ruta, que espere al que tapa. Va en `ia.gesto`, con `ia.aparte` o `ia.ordena` para que el general no se los saque.
6. **`ojo` mira adónde los manda, no por dónde pasan**: el que cruza el redondel de un faro que cobra, de camino a otro lado, no lo lee antes. Se ve en el campo y en el radar.
7. **Los cinco pasos son los del mapa**: el salar en (0, −126), la estación en (0, 132), las ruinas en (0, 4), el vado del norte en (14,8, −240) y el paso del sur en (12, 240).
8. **Las cajas grises alcanzan para unas 170 unidades** sin modelo (6.4). Con ellas se prueba la regla, no la lectura.
9. **El nombre de los tipos de una sola** sale de `propio.cosas` de la facción (9.1). La que no lo escribe muestra el de la tabla.

---

## 11. Pruebas

| | Qué | Cómo | Estado |
|---|---|---|---|
| 1 | **La huella de siempre** | `node pruebas/propio/viejas.mjs todas`: la huella de cada minuto de 37 partidas contra `viejas.json`: 20 de computadora contra computadora (Normal, media hora, con distintas facciones), 10 con órdenes de una persona por la cinta, 5 de dos manos que mandan cualquier cosa con cola y sin cola, 2 de la pelea suelta. En `todas.mjs` van cuatro cortas. **Las huellas salen de la base, nunca del código nuevo** | las 37, iguales, con el código de ahora |
| 2 | **COMUN con el modo prendido** | `ley.mjs COMUN`: no dan la misma huella que sin el modo (hay tregua y otras reglas), pero terminan, repiten y dan dos veces lo mismo | bien |
| 3 | **El ritmo** | con la ley de mentira en los dos bandos y 300 unidades, menos de 6 ms de paso medio; y sin `conLey`, no más de 5 % más lento que la base, medidos uno detrás del otro | con `PRB` en los dos bandos, 0,2 ms entre computadoras y de 0,9 a 1,3 ms con unas 300 unidades peleando (`ley.mjs` falla con 6). Sin `conLey`, 18 pares de partidas contra la base, alternados: +1,2 % entre computadoras y −0,3 % con 290 unidades; de un par a otro va de −21 % a +22 %, así que es ruido de la máquina. Rehacer los efectos con `PRB`, 0,015 ms cada cuatro pasos |
| 4 | **La ley de mentira** | `pruebas/propio/mentira.mjs`: `PRB`, reglas tontas que usan **todas** las claves de la parte 4 y todas las formas de contestar. Sirve de ejemplo de cómo se escribe una. Cada gancho cuenta si lo llamaron: ninguno queda en cero | bien |
| 5 | **Repetir** | `ley.mjs`: dos veces la misma semilla, la misma huella; grabar, leer y volver a jugar; volver atrás tres veces y seguir; guardar a los 7:30, seguir y cerrar: siempre la misma, y el mismo texto | bien |
| 6 | **Preguntar no cambia nada** | `ley.mjs`: todos los verbos y las órdenes de siempre con `P.puede`: todo el estado de antes y de después es igual, y `puede` y `orden` contestan lo mismo. Una orden que dice que no, tampoco cambia nada | bien |
| 7 | **Textos hostiles** | `ley.mjs`: 20.000 órdenes con basura, **propias y de las de siempre**: `__proto__`, `NaN`, `-0`, ids repetidos y ajenos, textos largos, listas adentro de listas, lo que sólo sale con un verbo; por `P.orden` y por la cinta. Y 60 textos cortados o cambiados por `lee` | bien |
| 8 | **Ninguna sigla en el núcleo** | `ley.mjs`: un barrido de `src/nucleo` buscando las diez y `.fac`. Quedan afuera `propio/index.js`, los `propio/XXX.js`, los bandos de muestra del constructor y la repetición cuando escribe quiénes jugaron | bien |
| 9 | **Los efectos** | `ganchos.mjs`, uno por uno | bien |
| 10 | **Los pueblos** | `ganchos.mjs`: solo, los dos, ajeno con y sin guardia, vaciarlo, un tiro que llega tarde, tapado, cerrado y desalojado | bien |
| 11 | **Oficios 4 y 5** | `ganchos.mjs`: asustarse y volver; lo que espera en la cola detrás de una faena; morir subido, y que muera lo que lo lleva sin que la explosión alcance a los que bajan; campana; mandarle una orden al que va subido; el lugar de gente antes y después | bien |
| 12 | **Dos lados** | `pruebas/propio/puntas.mjs`: que se parta en dos parecidas, que lleguen a la vez, que nada la deje partida, que contra un escudo de frente rinda más, y que con `puntas` 1 no exista. En partidas enteras, `tools/cruces.mjs`: con la ley común, 50 % o más contra la de hoy | bien; en partidas enteras, 53 % de 200. **Lo que no se cumple:** se pedía que entrara por dos lados en más de la mitad de los asaltos, y es uno de cada cinco (juntas de verdad, uno de cada dieciséis): 8.2 dice por qué |
| 13 | **Nombres afuera** | `pantalla.mjs`: cambiar todos los textos de una facción no cambia la huella ni `tools/marca.mjs` | bien |
| 14 | **El juego público** | `todas.mjs` entera, `pantalla.cjs` con `--partida --marco --repetir --facciones` (**sin `--dedos`**), `clic.cjs`, y `node pruebas/propio/igual.cjs A B`: el armado de antes contra el de ahora, sin `?propio=1`: los mismos textos, botones, lugares y teclas. **Un texto con `cab.propio` se rechaza como de otra versión** | bien: `pantalla.cjs` 135 de 135, `clic.cjs` entero, `igual.cjs` 312 comparaciones y ni una diferencia |
| 15 | **El modo escondido** | `pruebas/propio/pantalla.mjs`: con `?propio=1` y dos facciones de mentira (`entra.js`), las tres formas con el mouse, con su tecla y con el botón, con gente elegida y sin nadie, cancelar, la cámara, la tregua, los malos momentos de los dos lados, el gris de los once tipos, F1, el final y la repetición, y ninguna letra que pise a otra, en ningún botón ni en el inicio con las tarjetas más largas que se admiten. En `todas.mjs` va a 1280×720; con `--medidas`, cuatro tamaños de 1280×720 a 2560×1440 | bien: 328 controles, y 844 con las cuatro medidas |

**La primera vez, en otra carpeta:** `rts/` no arranca sola. `src/nucleo/mapa.js`:1 usa el ruido de `shooter/`, que tiene que estar **al lado**: a una copia suelta hay que ponerle un enlace `shooter`. Recién ahí, `node pruebas/propio/viejas.mjs --saca CARPETA todas` puede sacar huellas de esa carpeta.

### Las pruebas de una facción

`pruebas/propio/ley.mjs` es **el mismo archivo para todas** y no nombra a ninguna: corre con la de mentira, con la común y con todo lo que haya en `LEYES`. `node pruebas/propio/ley.mjs EFE`, sólo ésa. Además de lo de arriba, mira en cada una las reglas de la parte 7 desde afuera, paso a paso y con partidas de quince minutos: que en la tregua nadie pierda vida ni caiga ni se tome un pueblo; que a nadie le aparezca ni construya nada adentro de la casa del otro; que ninguna orden se lleve a una unidad que recibió un tiro hace menos de 7 s; que cada mal momento se avise a los dos; que lo que guarda en `P.propio` se pueda guardar; que ninguna caja quede bajo cero; que las cuentas de refugiados, subidos y lugares en los campos cierren.

El que escribe `N propio/XXX.js` hace tres cosas:
1. suma su renglón en `N propio/index.js`;
2. deja `pruebas/propio/XXX.mjs` con lo que es sólo de ella, y ahí adentro `export const ejemplos = (P, b, azar) => [{ v, ids, … }]`: órdenes que alguna vez tienen que salir bien. `ley.mjs` manda al voleo, y sin eso un verbo difícil no sale nunca: **falla si alguno de sus verbos no se cumplió ni una vez**. Y si un verbo pide algo que a los manotazos no se junta en quince minutos (fama, un rato de calma), además `export const pone = (P, b) => { … }`, que deja la partida lista para ése: se juega aparte y con las mismas revisiones. Tienen que **poder** salir: si el verbo respeta el círculo, un blanco de afuera; si pide un edificio, va también la orden que lo levanta (`{ q: 'construir', … }`). Si no, la prueba queda librada a la suerte y se cae el día que alguien cambia otra cosa;
3. corre `ley.mjs XXX`, y `viejas.mjs todas` si tocó algo más que su archivo.

**Pruebas de antes que cambiaron, y por qué:** `siempre.mjs`:7 (entra en las carpetas de adentro de `src/nucleo`), `edificios.mjs` (el Depósito al lado de un campo agotado ahora entra: la regla cambió a propósito), `todas.mjs` (suma las cinco de `propio/`, y la de cada facción que esté en `LEYES`), `facciones.mjs` (conoce las frases, los textos y las carpetas del modo, y revisa que la tarjeta entre), `seleccion.mjs` (la ventana del teléfono ya no explica los gestos: dice que es para PC y deja seguir), `pantalla-repetir-cosecha.cjs` (la huella de después de un salto se pide en el mismo momento en que llega: con la máquina cargada entraba un cuadro en el medio y daba la del paso siguiente). Ninguna otra: si alguna falla, está mal el código y no la prueba.

---

## 12. Qué dijo la crítica, y dónde quedó

Lo que encontró el que leyó la primera versión de este texto. Todo era cierto, salvo donde dice.

**Rompía**

| | Qué | Dónde quedó |
|---|---|---|
| 1 | `desarma` marcaba `propio` en el último evento, que después de `cayo` podía ser otro | `mata(…, propio)` lo pone al crearlo: 2.3 |
| 2 | La base no arranca si no tiene `shooter/` al lado (`mapa.js`:1 usa su ruido) | 11, primer paso |
| 3 | El modo de la W se cerraba solo sin nada elegido | 9.3, y en la prueba 15 |
| 4 | La Federación, sin Centro, no podía trueque, campana ni socorro | los tres piden `F.casa` |
| 5 | La computadora de tres facciones no pasaba de etapa | 8.1 |
| 6 | No encontraba dónde construir al lado de aldeas, campamentos y colonias | `F.alce[t]`: 8.1 |
| 7 | Una mezcla con una clave nueva daba `NaN` | 8.1, probado con `leg`, `bar` y `arp` |
| 8 | Volver `construir` un verbo apagaba el botón | 4.7 |
| 9 | Faltaba cobrar un precio exacto, y mandar a juntar | `P.paga`, `P.aJuntar` |
| 10 | `cosa` mezclaba «cuánto sale» con «se puede construir» | `verbo: true`: 4.3 |
| 11 | Prohibir leer efectos en `paso` dejaba sin escribir tres hojas | `paradoA` y `mudoA`: parte 3 |

**Molestaba**

| | Qué | Dónde quedó |
|---|---|---|
| 12 | El grueso se quedaba parado en un pueblo que no puede tomar | `ia.sirve`, y el minuto de 8.1 |
| 13 | La prueba de huella no tocaba la mitad del núcleo | 5 partidas de manos locas y 2 de la pelea suelta |
| 14 | El Templo no entra en la punta de ninguna loma | 6.1 |
| 15 | `contesta` no alcanzaba para la Famosa mezclada, ni `P.puede` avisaba | `{ o, luego }` y `P.luego`: 4.7 |
| 16 | Un solo mal momento, y siempre con hora | hasta tres, `hasta: 0`, `P.quitaMal`: 2.3 |
| 17 | `gente` contaba juntos refugiados y subidos | `suben` |
| 18 | Albión sin salida con todos los obreros subidos | no cuentan ni en el socorro ni en «el que se quedó sin ninguno» |
| 19 | La explosión que rompe el tanque mataba a los que saltan | salen al final del paso: `P.apea` |
| 20 | La Artillería iba y venía frente a uno tapado | parte 3, `visto` |
| 21 | Lo encolado detrás de una faena la cortaba | 6.2 |
| 22 | Un texto de partida abría el modo escondido | 2.1 |
| 23 | A `contesta` le llegaban órdenes sin limpiar | 4.7 |
| 24 | Entrar por dos lados se peleaba con el centro del grupo | 8.2 |
| 25 | El pueblo desalojado se podía tomar | 6.3 |
| 26 | Crear o sacar gente cambia la lista mientras se recorre | 4.1 |
| 27 | «Salen todos o ninguno» no tenía con qué | `P.creaTodos` |
| 28 | Los otros verbos no tenían tecla | 9.1 y 9.3 |
| 29 | Había cosas pensadas para los dedos | se sacaron todas: el juego es sólo para PC |

**Detalles**

| | Qué | Dónde quedó |
|---|---|---|
| 30 | El monte salía con el rastrojo de la Huerta | 6.4 |
| 31 | Subir `c.lug` a mano dejaba obreros sin puesto | `P.ponLug` |
| 32 | Nadie decía que la Huerta ajena no se cosecha | lo resuelve el núcleo: 4.4 |
| 33 | La aldea no podía apuntar | 6.1 |
| 34 | Lo que cuesta 0 se reparaba gratis y romperlo no valía | `val`: 6.1 |
| 35 | `gasta` era de los dos bandos | uno por bando: 6.2 |
| 36 | No hay aviso de «terminó la obra» | **no se agregó un momento más**: el andamio se arma con `faena`, y el resto se mira en `segundo`: 6.1 |
| 37 | Un pueblo vaciado no decía quién lo rindió | sexto parámetro de `cayo`: 4.6 |
| 38 | De quién son `marca`, `vence` y `lazo` de un pueblo | 4.1 |
| 39 | El obrero apagado ocupaba su lugar en el campo | `P.sueltaPuesto` |
| 40 | Sobraban dos maneras de cerrar un campo, y el círculo y la tregua los escribía cada verbo | sólo `baja`; las marcas `circulo` y `tregua`: 5.2 |
| 41 | Renglones mal citados; qué contesta `cosa` cuando no la tiene; el `-0` del segundo lugar | 1.1, 4.3, 5.1 |

**No era cierto**, y lo decía este texto: que `tools/cuentas.mjs` leía un solo nivel de carpetas (1.2).

**Lo que apareció programando**, y no estaba en ningún lado:
- `P.puede` y `P.orden` con una clave cualquiera (`constructor`, un texto en vez de una lista) reventaban en la cinta. Se limpian en `acomoda` y antes de `contesta`.
- Un golpe a lo propio, o de nadie, le preguntaba dos veces a la misma ley, o a una que no existe: 4.5.
- El que pisa en la tregua se quedaba trabado contra el que no podía pisar: ahora lo empuja.
- Una `manera` con menos obreros que los de la etapa dejaba a la computadora en Villa para siempre: 8.1.

---

## 13. Qué cambió después de los dos borradores

Se escribieron Alta Mar y Roma contra la primera versión de estos ganchos, y otro leyó el código entero. Lo que salió corto se cambió; el resto de este texto ya lo dice como quedó. Para el que ya había leído la versión de antes:

**El núcleo**

| | Antes | Ahora | Parte |
|---|---|---|---|
| `contesta` | con `deveras` anotaba, antes de saber si la orden salía: un carguero perdía su ruta por una orden rechazada | sólo mira, y pierde el cuarto parámetro. Anota **`hecho(P, b, o, va, luego)`**, cuando la orden ya salió o quedó para después | 4.7 |
| Lo que queda para después | se guardaba aunque no pudiera hacerse nunca | tiene que poder hacerse ahora; y la orden de tropa sin gente, sin lugar o sin blanco da `'nada'` antes de llegar a la ley | 4.7 |
| `P.propio[b]` | vacío hasta `arranca`, y cada pregunta tenía que cuidarse | lo devuelve **`anota(P, b)`**, antes de la primera pregunta | 4.6 |
| `P.noDatos` | no estaba: el «no se puede» sólo llevaba segundos | cualquier palabra, `{ leg: 'XII' }` | 2.3, 5.3 |
| `P._tropa` | no se le podía decir para dónde quedan mirando, en cuántas filas, ni que fuera callada | tercer parámetro, `{ rumbo, filas, callada }`. Va aparte de la orden, así nadie lo pide desde afuera | 2.3 |
| `P.desarma` | siempre se veía y se oía como un derrumbe | `P.desarma(e, true)`: se levantó solo | 2.3, 6.4 |
| `P.sube` | sólo a lo propio | también a un pueblo de nadie | 2.3, 6.2 |
| Un pueblo que cambia de mano con gente adentro | quedaban presos | los baja el núcleo | 4.6 |
| `P.apea` con una nave y todo ocupado | reventaba | sale igual | 2.3 |
| `-0` en `n`, `k` o `blanco` | pasaba, y la repetición daba otra huella | se vuelve 0 | 5.1 |
| El paso del medio | «Campo abierto» | «Las ruinas», como su pueblo | 10.4 |

**La computadora:** cuatro claves más en `ia`, porque el general y la facción se peleaban por la misma gente, y el que no toma pueblos no salía nunca de su base: `aparte`, `ordena`, `base` y `lugares`. Una más en `trato`, `estorba`, para que la del otro sepa rodear, romper o pagar. Y `trato` puede decir sólo lo que cambia (8.1).

**La pantalla:** `elegi`, `filas`, `pueblo`, `ojo`, `final`, el «no» en dos largos, `frase` en los avisos, y `f`, `gana` y `pierde` en `cosas` (9.1). Las piezas `cartel` y `abanico`, `numero` con `de`, y `radar` en la vista (9.2). Soltar un trazo afuera del campo no lo manda (9.3). El clic derecho del radar pasa por `clic`, «queda para después» se lee en ámbar también con el clic derecho de siempre, y el inicio dice cómo se le gana al otro (9.4).

**Las pruebas:** `ley.mjs` acepta `pone`; `todas.mjs` corre sola la de cada facción de `LEYES`; `facciones.mjs` conoce los textos del modo.

**Lo que ya no hace falta escribir en una ley:** cuidarse de `P.propio[b]` vacío, copiar `trato` entero, deshacer lo anotado cuando la orden no salió, sacarle la gente al general cada segundo, y bajar a los de adentro de un pueblo que se perdió. Los dos borradores se pasaron a esto y quedaron más cortos: Alta Mar, de 25.036 a 24.527 letras; Roma, de 29.438 a 28.735, y las dos con más cosas dichas en la pantalla.

**Una trampa que queda:** `P.propio[1 - b]` es el cuaderno de **otra** ley. El que pregunta algo de los dos lados (¿hay una aduana ahí, de quien sea?) tiene que contar con que esa clave no esté.

---

## 14. Qué cambió al hacer las dos primeras

El Reino Celeste (`NAS`) y el Shogunato (`ZJP`) ya están enteros. Lo que les faltó a los ganchos se sumó para cualquiera, y con la ley común da lo mismo que antes. Todo está dicho en su parte; esto es para el que ya la había leído.

| | Antes | Ahora | Parte |
|---|---|---|---|
| `rinde` | sólo el ritmo de juntar | si es más que lo de siempre, también lo que trae cada viaje | 4 |
| `toma` | de 0 para arriba | menos de 0: no lo toma, pero no deja que lo tome el otro | 4 |
| Demoler, y desarmar a medio hacer | siempre se podía | con un tiro de hace menos de 7 s, `'tiros'` | 7 |
| `ia.guarda` | no estaba | lo que la computadora no gasta, porque es para un verbo | 8.1 |
| `trato.sale` | no estaba | de dónde tiene que salir ya la gente de la computadora de enfrente | 8.1 |
| Lo primero de peso | siempre un tanque | si su ley trae antes las naves, una nave | 8.1 |
| Las lomas | 10 m | 13 m: en una no entraba nada | 6.1 |
| Un verbo que se apunta y se mantiene | no se podía tener las dos cosas | queda en la mano al apretar, y el fondo sale igual si se llena el anillo | 9.1 |
| `k`, `frase` y `lee` en un verbo; `ajenas`; `parte` y `raya` en `cuenta`; `tuyo` y `toma` | no estaban | la cuenta en el botón, lo que ve el otro, y las fichas de un pueblo | 9.1 |
| `solidos`, `edificios.pieza`, `otro` y `guia`, `unidades.baja`, `nubla`, `senala`, `obra` | no estaban | una vista puede poner modelos, mover partes de un edificio, y bajarle el arma a uno | 9.2 |

**Lo que se vio jugando, para las que siguen:**
- **Un aviso se da cuando la cosa pasa, no cuando se pide.** El de la luz salía con el clic y llegaba dos segundos después, a un lugar vacío.
- **Lo que la hoja manda a pantalla con dos números no entra en 1280×720.** El contador dice una cosa sola, en doce letras.
- **Si una regla promete un apuro, hay que medir cuánto le sobra a la computadora**: Sakaguchi daba 3:00 y se pagaba a los 1:08.
- **Lo que se paga rompiendo se puede aprovechar desde los dos lados**: el que rompe cimientos y el que demuele lo que le rompen.
- **El general de la computadora no aprovecha un mal momento de 20 s.** No sale más seguido, y hacerlo arriesgarse más no le rinde (medido, en `EQUILIBRIO.md`): lo aprovecha el que ya está encima.

## 15. Qué cambió al hacer la Comuna

**Esto es de la primera Comuna, la del Cómputo, y de esa ley no queda nada**: la de hoy es la común, su ventaja y la Sobrecarga (10.1). Los ganchos siguen, y sirven para otra. Lo que se sumó sirve para cualquiera, y con la ley común da lo mismo que antes.

| | Antes | Ahora | Parte |
|---|---|---|---|
| Huertas de la computadora | desde los 8:00, y si faltaba comida | `ia.manera` puede decir desde cuándo (`hue0`), y miran el recurso que da su campo | 8.1 |
| La Herramienta de la computadora | cuando ya le sobra | `herr1: 1` en su `manera`: con la misma prisa que un obrero | 8.1 |
| La computadora, «sobran obreros» | los que no tienen campo | tampoco cuenta a los que la ley no deja andar | 8.1 |
| `miedo: 0` | la campana contestaba que hacía falta un Centro | no hay botón ni renglón en la ayuda, y la Z dice por qué | 9.4 |
| `cuenta.gente`, `lee().globo` | el contador iba al lado de la gente | puede ir en su lugar, con un cartel que cambia | 9.1 |
| `como`, `da`, `cosas.huerta.otra` | «No se mueve», «Da 0 de comida», «Se siembra sola» | lo dice cada una | 9.1 |
| El gesto de la computadora | sólo da órdenes | también puede hablarle al general, que es suyo: `E.tNo` (hasta cuándo no empieza nada), `E.aguanta(E.main, x, z)` y `E.huye(E.main, { x, z })` | 8.1 |
| Un verbo `ya` con `mantiene` | apagado si el toque no hacía nada | va prendido si mantenerlo sí hace, o dice cuánto falta para eso | 9.1 |
| `lee(P, yo, ids)` en un verbo | siempre el mismo nombre en el botón | recibe a los elegidos y puede cambiar `n` y `largo`; y `dicho(o)`, para la repetición | 9.1 |
| `propio.no` | un texto fijo por motivo | puede ser una función de `eco`: «no entran más» se arregla de otra manera cuando ya están todos los de la etapa | 9.1 |
| El cartel del contador | con `lee().globo` se perdía el nombre | va siempre adelante: «Cómputo: 19 prendidos de 22» | 9.1 |

**Lo que se vio jugando:**
- **Un límite que no aprieta desde el principio es una skin.** Con los números de la hoja había de tres a ocho lugares de sobra hasta los 15:00: la cuenta suponía uno o dos pueblos, y se tienen tres.
- **Un gesto que se paga con plata tiene que ganar más plata que eso.** Cada sobrecarga cuesta unos 150 de cosecha, así que en las peleas chicas se pierde aunque se gane. Se jugó la misma partida con y sin, desde el mismo segundo: para saber si un gesto de la computadora sirve, eso dice más que cuarenta partidas enteras.
- **Lo que la computadora rehace sola cada segundo, a la persona hay que hacérselo la ley.** Al volver la luz media tropa seguía dormida, y los refuerzos salían dormidos: en las partidas medidas no se veía, porque la computadora los prendía. Si un botón abre algo («Guerra»), la ley tiene que saber que sigue abierto y decir cuándo se terminó.
- **Un botón que hace dos cosas dice cuál va a hacer, y a cuántos.**

**Cómo quedó dibujada, y qué sirve para otra.** Todo en `src/vista/propio/ASC.js`; no hay luces de verdad ni sombras de más.
- **Una unidad sin luz**: `unidades.apaga[i] = 1`. Es un dato por unidad en el material: se va el color y el brillo, y la figura se vence desde las rodillas (los vehículos bajan el caño y se asientan). Va y vuelve sola: se cae en medio segundo y tarda en levantarse los 2 s que tarda en prenderse, parpadeando. Sus ids van a `this.senala`, para que no lleve además el aro gris.
- **Un edificio a oscuras**: `edificios.oscuro.set(id, 0 a 1)`.
- **El Datacenter y el Desguace** se sacaron, con sus archivos (en git, `86266a6`). Los montones y la grúa eran piezas sueltas (`edificios.pieza`).
- **Lo que trabaja a tope**: `edificios.oscuro` en negativo, de 0 a -1, prende todas las ventanas. Es el Centro al rojo.
- **El vapor** sale de `fx`, que ahora recibe cada vista, y sólo de lo que está en cuadro.
- **El corte** apaga la mitad de adelante de los edificios. El Centro, lo que tira y lo que está fabricando nunca se ven a oscuras: andan igual, y mentiría.
- **Un aviso con número en la frase**: si `avisos` lleva `frase`, la frase puede usar los mismos `{n}`. Y `cosas.XXX.cae`: qué dice la radio cuando le tiran uno. Las de `pueblo`, `perdido`, `perdida` y `sintrabajo` que estén en `propio.frases` ahora también se leen cuando pasan, una vez cada minuto y medio a lo sumo y sin tapar a otra.

## 16. Qué cambió al hacer la Unión

| | Antes | Ahora | Parte |
|---|---|---|---|
| `trato.deja` y `trato.manda` | no estaban | uno parado en cada pueblo, y unos pocos que corren ya a una unidad del otro | 8.1 |
| `opciones` y `fijos` en un verbo; `lee(P, yo, ids, k)` | un verbo hacía una cosa | se elige cuál con el verbo en la mano, por número o por tarjeta | 9.1 |
| `{h}` en un aviso | «+150 de chatarra», también al que no tiene chatarra | cómo la llama el que lee: «+150 de dividendos» | 9.1 |
| `propio.obra` | «Está parado: mandale obreros», aunque no los levanten ellos | lo que diga la facción | 9.1 |
| `dibujo` en `piezas.precio`, y `piezas.elegido` | sólo texto y precio | la marca adelante | 9.2 |
| `dibuja`, `unidades.sueltas`, `alza`, `fx` | una unidad sin modelo era una caja, y lo que caía aparecía de golpe | la vista pinta la suya, y pone lo que baja y lo que se va | 9.2 |
| `gesto2`, `calla` | la radio repetía la misma frase; el auto roto salía dos veces | una segunda frase, y un solo aviso | 9.1 |
| Reusar un lugar de `P` | `gente` quedaba con lo del muerto de antes | con leyes empieza en 0 (`_nueva`) | 2.3 |
| `segura` en un verbo; `propio.pueblo(…, tropa)` | un `'ya'` salía siempre a la primera; el rótulo del pueblo no sabía qué había elegido | pide dos veces si hay mucho que perder; y al que lleva soldados se le dice que no lo toman | 9.1 |

**Lo que se vio, para las que siguen:**
- **`propio.no` pisa también las frases de siempre.** Un motivo suyo que se llame igual que uno de todas (`h`, `unico`, `aparte`) le cambia el texto al Depósito y a Demoler. Los propios, con nombre propio.
- **Los datos de un aviso, con letras**: `llena` no reemplaza `{$}`. El precio va en `{por}`.
- **Una frase que ya se oye en el juego de siempre y con sus reglas se dice en otro momento va en `propio.frases`**, no repetida en `frases`: la prueba de las facciones no deja que una frase esté dos veces.
- **La que no tiene ejército a la vista le gana a una computadora que no la entiende, y pierde sola con una suya que no gasta en mejoras.** `ia.guarda` las frena: si la guarda es para un verbo, las mejoras las pide el gesto.
- **Las figuras chatas y las juntas de la pintura no se llevan.** La pintura se reparte por metros: un cartel o un capó que cruza el borde de un paño sale con una raya al medio. Se arma corrido o achicado adentro de un paño, y se lo lleva a su lugar con `p.en` (`costado`, `luna` y `chata`, en `tools/edificios/fcu.mjs`).
- **A una computadora que se defiende de más se la gana sin pelear.** Tres exploradores que se asoman y se van la tenían firmando y encerrada. Lo mide `pruebas/propio/amague.mjs`, que sirve para cualquiera (`node pruebas/propio/amague.mjs XXX --n 20`, y con `--sin` las mismas partidas sin nadie que se asome).
- **Al otro se le pide algo sólo si puede.** Un aviso que dice qué hacer tiene que mirar antes si llega, o si la amenaza se puede cumplir: si no, dice qué pasa y dónde.
- **Un cartel arriba de un pueblo lo tapa el techo o lo tapa a él.** El de la válvula va plantado afuera, del lado del que mira.

**Los contratos, rehechos sobre la común** (hoy). La Unión hace su tropa como todas y además la contrata. De esta parte salieron `caja`, la válvula, los edificios que caen, `trato.deja` y su cabeza entera; `ley.caja`, `propio.caja` y `propio.obra`, que ya no usaba ninguna de las diez, se borraron con los edificios únicos (parte 22). Lo que se aprendió:
- **Lo que está por llegar ocupa lugar**: después de sumar a `envios` hay que llamar a `poblacion(P)`, que si no la caja de población queda vieja por un paso y entra uno de más.
- **La regla de oro se prueba con la huella**: `LEYES.X = SOLAS.XXX`, la misma partida con `gesto: 0`, y se comparan las dos con `P.propio` vacío (`pruebas/propio/FCU.mjs`, `raros`).

## 17. Qué salió al juntarlas

La Comuna y la Unión se hicieron por separado y con el mismo punto de partida. Donde las dos habían tocado lo mismo quedó una sola manera, para las cuatro:

| | La Comuna | La Unión | Quedó | Parte |
|---|---|---|---|---|
| El tercer dato de `lee`, en un verbo | los elegidos | la opción elegida | `lee(P, yo, ids, k)`, siempre los cuatro | 9.1 |
| Lo que da un pueblo | `dicePueblo`, con el recurso que ella junta | «Cerrado: ahora no da nada», y el nombre de su caja | `dicePueblo(P, b, k, p, pone)`: si se le da el pueblo `p`, mira si está cerrado | 9.4 |
| La radio | dice sola las de `pueblo`, `perdido`, `perdida` y `sintrabajo` | la compra de un pueblo ya la dice su aviso | las dos; la que tiene un aviso para eso no pone además esa clave en `propio.frases`, o se oyen dos seguidas | 9.1 |

Y lo que una le rompía a la otra, o a las demás, y sólo se veía con las dos adentro:

- **El que cuida un pueblo tiene que poder llegar.** `trato.deja` elige al que está más a mano, y en la Comuna suele estar dormido en la base: ahí se quedaba, con el lugar ya ocupado, y nadie más iba. Su `ia.gesto` lo prendía hasta que llegaba; hoy duerme 25 s y sigue solo, porque la orden le queda. La que frene o duerma gente (`P.freno`) mira a los grupos con `pt` y hace lo mismo.
- **Mirando una repetición**, lo que da un pueblo se cuenta desde el que lo tiene, y de quién es lo dice `Hud._deQuien`, que ahí se cambia entero: antes se buscaba «por minuto» en la frase, y ni «Suma 2 de Cómputo» ni «Cerrado: ahora no da nada» lo dicen. El renglón del panel es `Panel._da_pueblo`, también para el que mira. Y la caja que se nombra en una Huerta seca es la de su dueño.
- **Un número se vuelve a usar.** Si cae un edificio a oscuras, `Edificios` le borra lo de `oscuro`: si no, el próximo que nace con ese número, sea de quien sea, nace sin luz.

La cuenta de las dos no se movió por juntarlas, con una excepción: `gente` empieza en 0 con las leyes (parte 16). Es un arreglo del núcleo que hizo la Unión y la Comuna no tenía, así que alguna partida suya con la misma semilla ya no es idéntica a la de `EQUILIBRIO.md`. Entre la Comuna y la Unión no se midió nada: sólo se jugó para ver que ande.

## 18. Qué cambió con las ventajas

Los números de las diez están juntos en `N propio/ventajas.js`, son los de `FACCIONES.md`, parte 2, y se midieron en `EQUILIBRIO.md`, pasadas 9 y 12. Con la ley común, y con las de `NAS` y `ZJP` como estaban, da la misma partida, huella por huella.

| | Antes | Ahora | Parte |
|---|---|---|---|
| `ventaja` | no estaba | un dato de la ley, `null` en la común | 4.2 |
| `freno` | arrancaba cada vuelta en 1 | arranca en lo que esa unidad anda siempre: por eso se **multiplica**, y nunca se escribe encima | 3 |
| La Pista de la computadora | recién en Ciudad | en la etapa en que su ley se la deje; en Villa, con la mitad de tropa | 8.1 |
| `nace`, de `economia.js` | de adentro | la usa la ley común para el obrero que sale de regalo | 4.6 |

Las diez están en `LEYES` y parten de `SOLAS.XXX`: seis son `congela({ ...SOLAS.XXX })` y nada más, y `NAS`, `ZJP`, `ASC` y `FCU` le suman su poder. La que escribe su `segundo` sin llamar al de `COMUN` tiene que llamar a `deVentaja(P, b, casa)`, de `comun.js`, que es lo que entra solo y el obrero de regalo; ese obrero avisa con `P.di(b, 'regalo', …)`, y el texto va en `avisos.regalo` de su facción. Lo que mira cada número es `pruebas/propio/ventajas.mjs`; que la hoja, la ficha y la tarjeta digan lo mismo, `pruebas/propio/XXX.mjs`.

## 19. Qué gancho nuevo hace falta

Para las diez de `FACCIONES.md`, con su poder y su unidad única. **Con la ley común todo esto da lo mismo que antes**, huella por huella; lo que toca el núcleo pasa `viejas.mjs todas`.

### 19.1 Los ganchos, en el orden en que se necesitan

| | Qué | Para quién | Dónde no alcanza hoy | Cómo | Paso |
|---|---|---|---|---|---|
| 1 | **La ficha dice los números de su facción**: **hecho** | las diez | `src/mando/fichas.js` leía `tablas.js` | `M ventaja.js`: `suFicha` (la ficha con sus números), `veces` (por cuánto cambia cada cosa) y `dicho`, `que`, `suVentaja` (las frases). En el campo, `src/vista/propio/ventaja.js` | 1 |
| 2 | **`aldea` deja de ser casa**: **hecho** | APF | `ES.casa` (`datos.js:69`) y `CASA` (`src/mando/seleccion.js:10`) | se saca de las dos. Ahí `alcance` la cuenta sola en `otro`: deja construir al lado, y no Nidos ni Cañones, que es lo que pide la hoja | 2b |
| 3 | **Un camino que a un bando le conviene**: **hecho**, parte 21.3 | SHD | `nav.js` tiene un costo por celda para los dos | el agua ya hizo una red por bando, `P.anf` con `P.red(i)` (`N agua/cruce.js`, en el repositorio de quien hace el agua): la del canal es otra igual, con las celdas del canal a 3 y no a 5, que es lo que cuesta un paso en tierra, y `cambia` cuando se cava, se tapa o se abre. Falta ver con ellos cómo conviven las dos en un campo con agua | 2b |
| 4 | **Un Depósito que camina**: **hecho** | FCU | `COMUN.baja` (`comun.js:48`) y `descarga` (`obreros.js:158`) recorren sólo edificios | **no toca el núcleo, y tampoco hizo falta el `campamento`**: `baja` de la ley devuelve el id del auto si está plantado y queda más a mano que un edificio, y cuando para, arranca o cae, la ley llama a `rehaceCampos(P)`, que ya existía. Lo que lee `campo.baja` y `alBorde` anda igual con una unidad. Queda sin `campamento`: no se le tira aparte ni se construye al lado. En `N propio/FCU.js`, `baja`, `paso` y `cayo` | 3a |
| 5 | **La Vigía cuenta como defensa** | ASC | `guardias` y `cuentaDe` (`edificios.js:39-46`) cuentan `P.edis` | no hace falta tocarlas: `hace.planta` pregunta `guardias` más las Vigías ya plantadas ahí, y el `donde` de la Comuna suma lo mismo a los Nidos y Cañones. La computadora llama a `guardias` directo (`estratega.js:324-328`): va a pedir de más y le van a decir que no | 3a |
| 6 | **`tapa(P, b, g)`**: a quién le pega: **hecho**, parte 21.5 | NRE | `golpe` cambia cuánto entra, no a quién (`combate.js:119`) | en `dana`, antes del `golpe`, sólo con `conLey`: devuelve el id del que se lo come, o `g.e`. `g` ya trae de dónde vino (`x0, z0`), de quién y con qué arma. Lo que explota no pregunta. La común devuelve al mismo | 3b |
| 7 | **El que embiste**: **hecho**, parte 21.6. La cuenta quedó en el núcleo (`EMBISTE`, en `tablas.js`) y no en `golpe`: así la hace igual la pantalla | ZJP | no hay un arma que pegue por la velocidad, y el que ataca frena al llegar (`marcha.js`) | un renglón `embiste` en `CONTRA` (`tablas.js:23`); la cuenta de la velocidad, en `golpe`; y un dato del tipo, `F.pasa`, para que `marcha.js` no lo frene contra su blanco | 3b |

Son **siete**, y cuatro no tocan el paso del juego (1, 2, 4 y 5). Los que sí, 3, 6 y 7, van detrás de `P.conLey`, y se compara cuánto tarda el paso antes y después.

### 19.2 Los tipos nuevos: hecho

Al final de `TIPOS`, **después de los que haya sumado el agua** (`pesq`, `astillero` y los que sigan), con `et: 9`. En la tabla va el número **sin** la ventaja, y la hoja dice el que se ve con ella, y cuáles están medidos.

| Clave | Qué es | Precio | Vida | Paso | Arma | Lista de `ventajas.js:10` |
|---|---|---|---|---|---|---|
| `cpi` | Carpincho, EFE | 60 c 140 h | 380 | 7 | bala 7 cada 0,5 a 22 | |
| `vig` | Vigía, ASC | 60 c 220 h 60 l | 400 | 3,5 | bala 23 cada 0,4 a 35, `aire` | |
| `age` | Hard Asset, FCU: **hecho** | 160 h | 450 | 10 | ninguna | |
| `ash` | Ashigaru, ZJP | 60 c 140 h 60 l | 654, y 719 con la ventaja | 7,4, y 8,5 | embiste | `RUEDA` |
| `tes` | Testudo, NRE | 60 c 180 h | 1.050 | 4,8 | bala 7 cada 1 a 22 | `TROPA`, para que suba de grado |
| `tej` | Tejón, ZAL | 60 c 160 h | 420 | 7 | bala 7 cada 0,5 a 22 | |
| `con` | Hijo del Cóndor, NAS: a pie, como el Fusilero | 150 c 60 h 90 l los cuatro | 165 | 4,6 | bala 9,5 cada 1 a 27 | |
| `jia` | Jiaolong, SHD | 60 c 120 h, y 54 y 108 | 420 | 7, y 7,7 | bala 2 cada 0,5 a 30 | `TROPA` |
| `kib` | Kiboko, APF | 60 c 180 h | 460 | 9 | bala 7 cada 0,5 a 22 | |
| `ctn` | Contenedor, HSN | 80 c 200 h | 540, y 502 con su contra | 6 | bala 7 cada 0,5 a 22 | `TIERRA` |
| `car` | Carguero, HSN: **ya está**, cambia | 90 h (30 c 60 h) | 450 | 6 | ninguna | |

Las que ruedan son `lig`, menos el Ashigaru, que es `pes`. **El Contenedor también va `lig`**: pesado, con una bala de 14 por segundo, les ganaba de frente a Fusileros y Exploradores (medido, `EQUILIBRIO.md`, pasada 10). Las listas se escriben a mano a propósito: si uno no está en ninguna, no lleva la ventaja, y nadie avisa. **`pruebas/propio/ventajas.mjs` tiene que mirarlo** cuando entren.

### 19.3 Lo que ya no usa ninguna

`viaja: false`, `miedo` 0, `restos`, `seQueda: false`, `cosa` que vuelve `null` para sacarle algo a una, el efecto `parado` en 2, 4 y 8, y los tipos `bar arp cuba colonia andamio` (y `campamento`, si no va lo del Hard Asset). **No se borran ahora**: `mentira.mjs` los prueba, y sacar un tipo del medio corre los números de los que siguen. Cuando estén las diez, se saca todo junto y una sola vez. `visto` sí se usa: es lo que necesita el Submarino. `P.cobra`, el peaje de los faros.

## 20. Qué cambió con los barcos (etapa 2 del agua)

Sólo en un mapa con `mapa.agua`; en la Estepa nada de esto corre. El detalle, en `ARQUITECTURA.md` («Barcos, cruzar y pescar») y en `plan/AGUA.md`.

- **`freno` y `mudo`, a flote, no son de la ley.** `flotan` (`agua/cruce.js`) corre en todos los pasos, después de `rehace`: al que va a flote le pone `freno` en 4 m/s y `mudo` en 1, y al que sube o baja del gomón, `freno` 0 durante 2 s. Lo único que respeta es el `freno` 0 de la ley: el que su ley frenó del todo no se mueve, tampoco en el agua. `P.flota[i]` dice quién va a flote; una ley que quiera otra cosa ahí lo mira en su `paso`, pero lo que escriba en `freno` y `mudo` se pisa.
- **A los barcos la ley no los frena ni los calla**: `flotan` les deja `freno` en 1 y `mudo` en 0 en cada paso («lo de tierra no sube al barco», `plan/AGUA.md`, parte 9). `visto` y `parado` siguen siendo de la ley.
- **La mitad del daño** a flote se saca en `aguante` (`combate.js`), cuando el tiro llega y después del `golpe` de las dos leyes: la ley no la ve.
- **`cosa` y `sale`**: el Astillero y el Pesquero los da `COMUN.cosa` a todas (`et: 9` con `mar: 1`), así que la ley que pasa por ahí los tiene a su precio. La que arme su lista sin pasar por `COMUN` se queda sin agua.
- **`donde`**: el motivo `'orilla'` del Astillero está en `COMUN.donde`. La ley que no delegue ahí tiene que preguntarlo (`enLaOrilla`).
- **Lo que se junta**: la pesca entra por `P.entra`, como lo que trae un obrero. El Pesquero no es obrero: no usa `rinde`, `baja`, `viaja` ni las Herramientas.
- **`cura`**: a los barcos no los cura la ley; los arregla el Astillero (`economia.js`, `arreglo`).
- **`toma`**: ni un barco ni el que va a flote cuentan para tomar un pueblo (`tomaPor`), y el pueblo que rinde un barco queda vacío aunque la ley diga `seQueda`.
- **`pesa`**: `P.pesa` no le pregunta a la ley por los barcos, ni por el que va a flote cuando la cuenta es de un lugar; en el total sí.
- **Órdenes**: `pescar` está en `LLEVAN` (`propio/reglas.js`): pasa por `manda` y `limpia` como `juntar`.

Lo que se decidió de cada una, con lo más simple que no rompe su regla, y queda para quien las rehaga:

| | Qué pasa hoy | Lo que queda abierto |
|---|---|---|
| Comuna | El robot apagado no se mueve: no cruza dormido, y el que se apaga a flote queda a flote, quieto, recibiendo la mitad | Si conviene despertarlo, o no dejar que se apague en el agua |
| Unión | El auto cruza como cualquier vehículo; a flote no compra (`alLado`) | Si compra el faro al pisar la isla, es lo de siempre: no se tocó |
| Reino Celeste | Nada propio | |
| Shogunato | Nada propio: lo prestado cruza con el permiso del bando que lo manda | |

## 21. Lo común de las únicas y de los poderes que faltan

Lo que usa más de una facción, ya puesto y probado (`pruebas/propio/comunes.mjs`; `mentira.mjs` lo usa todo; en la pantalla, `node pruebas/propio/unicas.mjs XXX`). Cada equipo toca **lo suyo y nada más**: `N propio/XXX.js`, `src/facciones/XXX.js`, `src/vista/propio/XXX.js`, `tools/edificios/xxx.mjs`, `tools/modelos/facciones/xxx.mjs`, `pruebas/propio/XXX.mjs` y sus modelos. Si falta algo común, se pide: no se agrega de a siete. Con la ley común nada de esto corre.

### 21.1 El tipo y el botón: `suyas`

Los diez tipos están al final de `TIPOS`, con sus números y en su lista de `ventajas.js` (el Carguero también, con los nuevos). **La única ya se puede encargar**, con su precio, su traba por etapa y la U; lo que hace cada una es lo que falta. Si se quita `suyas`, no existe.

```js
suyas: { kib: { de: 'fabrica', et: 2 } },                       // también `tope: 3`, o uno por etapa: [2, 3, 5, 5]
suyas: { con: { de: 'pista', et: 3, salen: 4, verbo: 'salto' } } // la que sale con un verbo: no hay botón en el edificio, lo pone `hace.salto`
```

Un edificio único va igual, sin `de`: `{ templo: { et: 2, tope: 3 } }`. El que pasa del tope lee `'notantos'`, con el número en `P.noDatos`.

### 21.2 La computadora: `ia.unica`, `ia.maneja` y lo que sabe el otro

```js
ia: { ...SOLAS.APF.ia, unica: { k: 'kib', cuantas: 1, desde: 0, parte: .2 }, maneja: (E, ids) => { E.mandale(ids, E.detras(12)); } },
trato: (P, b) => ({ ...COMUN.trato(P, b), primero: deTipo(P, b, T.kib), manda: [{ x, z, n: 2, con: 'pie', r: 3, hasta: P.t + 12 }] }),
```

- `cuantas`: un número, uno por etapa, o `(E) => …`. `parte`: cuánto de la plata de su tropa puede ser de ésas. **0,2 es a ojo.** Con eso, en cuatro partidas de 20 minutos, siete de los ocho bandos hicieron 2 o 3, la primera entre los 9,7 y los 14,8 minutos; el Imperio, ninguna. Subilo si no llega a usarse.
- `maneja(E, ids)`: una vez por segundo, con las suyas. La ley que lo trae las saca de la tropa del general. Sin él, van con la tropa como una más. `E.mandale(ids, orden)` no repite lo ya dicho; `E.detras(metros, costado)` es el lugar atrás del grueso.
- `primero`: a quiénes de los tuyos les tira antes el otro, cuando los tiene a tiro (el fácil no). `manda` con un punto: que vaya alguien a pararse ahí, `con` 'pie' o 'rueda'. Lo demás de `trato`, `flanco` y `contesta` es lo de siempre.
- Para medir sin la única: `P.computadora(b, { unica: 0 })`, o `+unica=0` en `cruces.mjs`. La prueba de «el que no toca la W juega la ventaja sola» va con `gesto: 0, unica: 0`.

### 21.3 Algo en el suelo: `P.tiende` (`N propio/piso.js`)

El monte, el barro, el canal, la trinchera. Por celdas; no es un edificio y no se rompe: si se tiene que romper, se cuelga de uno y se levanta con `cayo`.

```js
const id = P.tiende(b, { que: 'canal', celdas: franja(P, x, z, x2, z2, 4), frena: .6, conviene: true, x, z, x2, z2, ancho: 4 });
P.tiende(b, { que: 'zanja', celdas, tapa: { k: .3, de: 'todos' }, hasta: P.t + 120 });   P.apagaPiso(id);   P.destiende(id);
```

- **Dos frenos no se suman**: manda el que más frena, contando la barricada y lo que ponga la ley con `P.frena(i, .5)`, desde su `paso`. Igual para apurar, con `P.apura`. **Dos coberturas tampoco**: vale la mejor, sea del mapa, de la barricada o de acá. Lo que explota pasa igual.
- `conviene`: la red del canal (`P.can[b]`, al lado de `P.anf`). Al que se le ordena ir lejos entra y sale solo, si así llega antes. Convive con el agua: el que sabe cruzar tiene una red con las dos cosas. Quien cierre o abra celdas a mano usa **`P.cierra(celdas, si)`**, que toca todas las redes.
- Con cuánto se marca: `propio.pisos` (21.7). Evento: `{ q: 'piso', id, que, bando, si, x, z }`.

### 21.4 Subirse y trepar

`P.sube(i, m)` es adentro, como a una casa: no se lo ve ni se le tira. **`P.trepa(i, m)`** es arriba, a la vista, de lo propio o de lo ajeno: le pueden tirar, y va con la máquina.

```js
P.trepa(i, m);   P.trepan[m];   P.arribaDe(m);   P.encima[i];   P.apea(i, x, z);
```

`P.trepan[m]`, cuántos tiene; lo que le hace eso a la máquina lo dice la ley. Si la máquina cae, bajan solos. No se trepa a lo que vuela, a un barco, a lo que va a flote ni a un edificio.

### 21.5 A quién le pega: `tapa`, y los de cerca

```js
tapa: (P, b, g) => cercano(P, b, T.tes, P.x[g.e], P.z[g.e], 10, (t) => deFrente(P, t, g)) ,   // -1: a nadie más
cadaCerca(P, b, T.jia, 9, 1 - b, (j) => P.frena(j, .5));                                       // f(j, i, d²) por cada uno a menos de 9 m
```

`deTipo`, `cercano` y `cadaCerca` están en `N propio/reglas.js`, van por número y no miran a los que están adentro de algo. `tapa` se pregunta en cada tiro que llega, antes del `golpe`, y no por lo que explota ni por lo que embiste. Lo que se come el otro no se vuelve a pasar. Evento: `{ q: 'tapa', id, a, x0, z0 }`.

### 21.6 El que embiste

`arma: 'embiste'` en la tabla y listo: no frena contra su blanco (`F.pasa`), pega una vez según la velocidad **con que se acerca**, y se queda con un cuarto de la que traía. Los números, en `EMBISTE`. Medido: a 7,4 m/s le saca 220 a un Tanque o a un Explorador, 287 a un Nido y 55 a un Fusilero; a 5,2, 120. Evento, el `golpe` de siempre con `arma: 'embiste'` y `v`.

### 21.7 La pantalla: todo en lo tuyo

En `src/facciones/XXX.js` ya están `unica` (la línea del inicio, hasta 90 letras) y `propio.cosas.<k>` con el nombre, la tecla, `dice`, `mas` y `contra` (lo que lee el otro la primera vez que la ve). La guía la nombra sola al pasar a Villa, y un consejo avisa cuando ya se puede: con `consejo(P, b)` decís vos cuándo y qué. **El que cambie un número de la regla cambia el texto.**

```js
propio: { unidades: ['kib'], pisos: { zanja: { tapa: 'en la trinchera' } },
  cosas: { kib: { …, campo: { como: 'exp', talle: { r: 2.2, alto: 3 }, tiro: 'ametralla', motor: 'tan', oruga: true } } } }
```

- **El modelo**: `public/unidades/XXX_kib.json`, y en `unidades` la clave. Mientras no esté, se dibuja con el Explorador de tu facción (la de a pie, con el Fusilero), sin bajar nada. El retrato: `retrato.cjs --suyas` saca `img/XXX_u.webp`. El armado y el peso ya lo cuentan. La que se dibuja con piezas de edificio, como el Hard Asset, va en `propio.modelos` y con `dibuja` en su vista.
- **Cómo se hace el modelo**: un renglón en `tools/modelos/facciones/xxx.mjs`, y dos órdenes. Ya hay siete hechos así, para arrancar: `cpi`, `vig`, `ash`, `tes`, `tej`, `kib` y `ctn` (de 93 a 137 KB); faltan `con` y `jia`, que no están en el mod. Si el de uno no lo convence, corrige su renglón y lo convierte de nuevo. `leer('mod:NOMBRE@metros')` trae uno del mod, con sus huesos y su marcha; `leer('APF_bestia@6.6')`, uno del shooter, achicado; y se puede armar uno con `injerto.mjs`. Si falta caño de lejos, o el tiro no sale de la punta, lo dice al convertir (`meta: [3000, 1500]`, `boca`). **No suma textura**: se pinta con retazos de la hoja del Tanque o del Explorador, los que más se parecen a la pintura que traía (`prestar.mjs`), y atrás, en el techo, el color del bando.

```js
export const UNICA = { k: 'cpi', arma: () => leer('mod:EFE_mecanizada@6.6'), tex: 'tan', piezas: { casco: 'hull', torre: 'torre', canon: 'canon', boca: [['canon', 0, 0, -2]], rueda: 'rueda_D0' } };
// MOD=<carpeta de los modelos del mod> node tools/modelos/convertir.mjs EFE --tipos cpi
// NODE_PATH=$(npm root -g) node tools/modelos/retrato.cjs EFE cpi --suyas --a mira.png      y después, 'cpi' en `unidades`
```

- **La vista**: las seis que faltaban tienen su `src/vista/propio/XXX.js` vacío y anotado. Lo tendido en el suelo sale con un borde común hasta que su nombre esté en `pisos` de tu vista: `this.pisos = new Set(['zanja'])`.
- **Los avisos**: `P.di(b, 'cavo', { x, z })` en la ley y `avisos.cavo` en tu facción, como siempre. La ficha de la única no se compara con «lo común», que no hay.
- **Teclas**: la U es de la única en su edificio, y por eso los Hijos del Cóndor, que son un verbo, van con Mayús+U. W, J, L y Mayús+W, de los verbos.

## 22. El edificio único: lo común

Lo que usa más de uno de los diez edificios de `EDIFICIOS.md`, ya puesto y probado: `pruebas/propio/unico.mjs` (cada gancho), `cabeza.mjs` (la computadora) y `edificio.mjs` (la pantalla, con mouse y teclado). `mentira.mjs` lo usa casi todo. Con el modo común nada de esto corre.

**Para arrancar.** Los renglones de las diez están escritos en `pruebas/propio/filas.mjs`, con los números de la parte 3 de EDIFICIOS, y las palabras de prueba en `palabras.mjs`. Se copian, `suyas` y `mejoras` a `N propio/XXX.js`, `edificio` a su `ia`, `edificio` y `cosas` a `src/facciones/XXX.js`, y el edificio ya anda: se levanta, saca lo suyo, la computadora lo hace y el otro lo sabe romper. Lo que es sólo de ella se escribe arriba de eso. Mientras no estén en su ley se prueban con una U atrás: `node tools/cruces.mjs ASCU ASC --n 20 --con pruebas/propio/filas.mjs`; en el navegador, `TOMAS=carpeta node pruebas/propio/edificio.mjs --con=ASC`. Cada equipo toca lo suyo y nada más, como en la 21: si falta algo común, se pide.

### 22.1 Los tipos

Están al final de `TIPOS`, todos con `et: 9`, en este orden. El precio sale de EDIFICIOS, parte 3; **la vida, el tiempo y las armas, a ojo**: nadie midió ninguno en partidas. Los números de verdad están en `N tablas.js`; lo que cambia la ventaja de cada una, en sus listas de `ventajas.js`.

| De quién | Edificio | Precio | t | Vida | Lo demás |
|---|---|---|---|---|---|
| ASC | `hangar` | 300 h 150 l | 45 | 2000 | |
| APF | `guarida` | 220 h 40 l | 30 | 1400 | se pisa; mira 120°; bala 20 cada 0,4 s a 38 m, también al aire, y perforante 150 cada 2,6 s |
| EFE | `academia` | 350 h 100 l | 45 | 2200 | |
| FCU | `mercado` | 300 h 150 l | 45 | 1800 | |
| SHD | `muralla` | 300 h | 40 | 2400 | |
| | `tramo` | 60 h | 10 | 1500 | portón |
| | `torreon` | 180 h 20 l | 24 | 1700 | entran 2, y tira también sola; bala 26 cada 0,4 s a 42 m |
| NAS | `parapeto` | 60 h | 12 | 1280 | da 8 lugares; entra 1; bala 14 cada 0,4 s a 32 m |
| HSN | `escuela` | 300 h 100 l | 45 | 2000 | |
| NRE | `horno` | 450 h 200 l | 60 | 2600 | 5 celdas; los demás grandes, 4 |
| ZAL | `foso` | 250 h 40 l | 40 | 1600 | se pisa; entran 8 y siguen tirando; 90°, fijo |
| | `casamata` | con el foso | | 1500 | entra 1; 90°, fijo; bala 26 cada 0,4 s a 40 m |
| | `erizo` | con el foso | | 600 | se pisa |
| ZJP | `clonera` | 400 h 200 l | 50 | 2000 | |

| De quién | Unidad | Precio | t | Gente | Vida | Lo demás |
|---|---|---|---|---|---|---|
| ASC | `dro` | gratis (vale 90) | 120 | 0 | 70 | vuela a 13 m/s; bala 8 cada 0,5 s a 22 m |
| EFE | `gvf` ×3, `gva`, `gvm`, juntos | 300 c 300 h 120 l | 75 | 6 | 260, 235, 620 | a 4,8 m/s; 15 a 29 m; cohete 62 a 40 m; autocañón 16 cada 0,4 s a 34 m, también al aire |
| HSN | `maf` ×2, `maa`, juntos | 180 c 160 h 50 l | 36 | 3 | 240, 225 | a 5,6 m/s; 14 a 28 m; cohete 58 a 38 m; **van por agua y por tierra** |
| NRE | `gig` | 200 c 700 h 450 l | 90 | 6 | 900 | a 2 m/s; 420 en 10 m de radio cada 12 s, de 35 a 90 m; avisa 3 s antes |
| ZAL | `atl` | 80 c 220 h 40 l | 45 | 3 | 760 | a 4 m/s; 62 en 4 m de radio cada 3 s, de 10 a 42 m |
| FCU | `sic` | 120 c 100 h 80 l | 35 | 2 | 140 | 280 cada 5 s a 60 m; no se lo ve |

`EDIFICIOS_UNICOS` y `SACADAS` (`N datos.js`) son esas dos listas por clave. Un arma nueva: `certero`. Datos nuevos en `F`: `aviso`, `anfibio`, `fijo`, `porton`, `otra`.

### 22.2 En la ley

Todo va en `suyas`, menos las mejoras. El comentario de arriba de `N propio/unico.js` tiene cada clave con su detalle, y `congela` no deja pasar una mal escrita.

```js
suyas: { hangar: { et: 3, tope: 1, saca: { k: 'dro', cada: 120, tope: 6 } }, dro: { de: 'hangar', et: 3, con: 'hangar' } },   // saca solo y gratis. `con`: no se encarga
suyas: { clonera: { et: 3, tope: 1, clona: 'cuartel' } },                          // por cada uno a pie que sale de la cola del Cuartel, otro gratis, si hay lugar
mejoras: { turno: { en: 'hangar', et: 3, $: { c: 0, h: 200, l: 100 }, t: 40, cada: { dro: 105 } } },   // de una sola vez. También `anda`, `tarda` y `precio` por tipo; para lo demás, tieneMejora(P, b, 'turno')
```
```js
suyas: { academia: { et: 3, tope: 1 }, gvf: { de: 'academia', et: 3, salen: ['gvf', 'gvf', 'gvf', 'gva', 'gvm'], grupo: 1, tope: 1, repone: .6 }, gva: { de: 'academia', et: 3, con: 'gvf' }, gvm: { de: 'academia', et: 3, con: 'gvf' } },
P.orden(b, { q: 'producir', edif, k: 'gvf' });                                     // sale el pelotón entero. Lo que se le manda a uno lo hacen todos, y van al paso del más lento
P.orden(b, { q: 'reponer', blanco: unoDelPeloton });                               // los caídos, a 0,6 de su precio; con alguno a menos de 25 m de su edificio
```
```js
suyas: { muralla: { et: 3, tope: 1 }, tramo: { et: 3, tope: 20, pide: 'muralla', linea: 1, junta: ['tramo', 'torreon'], sucasa: 110, aguanta: { seg: 20, calma: 180 } }, torreon: { et: 3, tope: 4, pegado: ['tramo'] } },
P.orden(b, { q: 'linea', tipo: 'tramo', ids, x, z, x2, z2 });                      // los que entran y alcanza la plata; planeaLinea(P, b, o) dice cuáles, para el fantasma
aguante(P, e);                                                                     // segundos que le quedan sin que le entre nada, o 0
```
```js
suyas: { parapeto: { et: 3, sobre: 'vivienda' } },                                 // una mejora a UN edificio ya puesto: se encarga en él, `producir`, y se vuelve el otro con el mismo número
suyas: { foso: { et: 3, tope: 3, trae: [{ k: 'casamata', a: 180, r: 10.5, si: 1 }, { k: 'erizo', a: 0, r: 15 }] }, casamata: { et: 3, con: 'foso' }, erizo: { et: 3, con: 'foso', piso: { que: 'erizo', frena: .35, mas: 1 } } },
P.orden(b, { q: 'construir', tipo: 'foso', ids, x, z, giro });                     // las piezas nacen cuando termina y caen con él. `a`: grados desde para donde mira
```

- **Estar escondido** es una tabla, `ESCONDE` (`N tablas.js`), y una regla, `escondite.js`: el Submarino, `guarida` y `sic`. No se dibuja, no sale en el radar, no se elige ni se apunta mientras el otro no lo vea; lo ven a 20 m un Explorador, una Nave o un obrero, y 6 s después de tirar. Se pregunta con `seLoVe(P, b, i)`.
- **El tiro que avisa** (`aviso` en la tabla): al disparar entra en `P.caen` y sale `{ q: 'cae', … }`; a los 3 s pega donde se marcó, estén o no. El aro lo dibuja la pantalla común para los dos.
- **Lo construido que se ocupa** (`entran`, `desde`) es lo de `ocupa.js`: órdenes `ocupar` y `salir`. Entran a pie armados y obreros, y mientras hay uno adentro lo suyo tira. Si cae, salen vivos.
- **Andar por el agua sin Astillero** (`anfibio`): a flote va al 80 % de su paso (a ojo) y no al de todos, sin parar en la orilla. En lo demás es como los que cruzan: no tira y recibe la mitad.
- Motivos: `pide` y `pegado` (con `P.noDatos.k`), `sucasa`, `sincasa` (`reponer` lejos de su edificio), `maximo` (la mejora ya comprada).
- Eventos: `mejora`, `clona` (`n: 0`, no hubo lugar), `convierte`, `aguanta`, `cae`, y `P.di(b, 'brota')` cuando sale uno solo: con `avisos: { brota: { mio: 'Salió un dron.' } }` en `src/facciones/XXX.js`, se lee.

### 22.3 La computadora

```js
ia: { ...SOLAS.ASC.ia, edificio: { k: 'hangar', desde: 600, mejora: ['turno'] } },
ia: { …, edificio: { k: 'academia', desde: 600, cuantos: 1, parte: .3, donde: 'atras', saca: { k: 'gvf', cuantas: 1, parte: .5 } } },
ia: { …, edificio: [{ k: 'muralla', desde: 600 }, { k: 'tramo', cuantos: 4, donde: 'frente', largo: 36 }, { k: 'torreon', cuantos: 1 }] },
```

`parte` es el freno: lo gastado en eso no pasa de esa parte de lo que pesa su tropa. Con plata y en la Ciudad las diez hacen todo lo suyo en menos de tres minutos (`cabeza.mjs`). En la partida de verdad lo hacen casi siempre: en diez partidas por facción, 10 de 10, salvo NRE con el Horno (7, y la `gig` en 2), ZJP (7) y HSN (9). **Subilo, o bajá `desde`, si no llega a usarse**: la meta de EDIFICIOS es más de la mitad de las partidas que llegan a Ciudad. También ocupa lo suyo que se ocupa (`guarnece`) y repone pelotones, sin pedírselo.

La del otro no necesita nada de la ley: rodea una muralla de frente, abre una cerrada, manda Artillería a lo ocupado y a los tramos, lleva un Explorador adelante si puede haber un nido, no se olvida del que vio, le tira primero a `gig` y a `sic`, y se corre del aro (el Fácil llega tarde). Lo propio se suma por `trato`, como siempre. `P.computadora(b, { unica: 0 })` apaga también el edificio.

### 22.4 La pantalla

```js
edificio: 'Hangar de drones: cada dos minutos sale un dron asesino, gratis.',      // la tarjeta del inicio, hasta 90 letras
propio: { cosas: { hangar: { n, pl, dice, mas, contra }, dro: { n, pl, mas, gana, pierde, campo }, turno: { n, dice, mas, dibujo } } },
propio: { cosas: { gvf: { n: 'Fusilero de la Guardia', pl, boton: { n: 'Guardia Verde', dice: 'Cinco que van juntos', mas } } } },   // cómo lo dice el botón, si no es como se llama uno solo
```

- **Ya está, sin escribir nada:** el botón con su traba y su motivo; las teclas (Mayús+E el edificio, Mayús+R el tramo, Mayús+T la torre; adentro, E R T V por orden); cuánto falta para el que sale solo y cuántos hay; lo que aguanta; si está escondido; el pelotón que se elige entero y su botón de reponer; el fantasma de la línea; quiénes están adentro; el consejo cuando ya se puede levantar y el de qué hacer cuando se lo ve (`contra`). En `mando/unico.js`.
- **Mejoras propias**: el botón sale solo; sin `cosas.clave` se ve la clave pelada y un cuadrado gris, y `facciones.mjs` se queja.
- **La vista** de la facción recibe todos los eventos de arriba en `evento(e)`; los avisos van en `avisos`. Ningún archivo común se toca.
- Un tipo sin modelo es una caja gris (edificio) o se dibuja con el que diga `campo.como` (unidad).

### 22.5 El dibujo

`tools/edificios/asc.mjs` tiene el ejemplo, el Hangar: `export const PROPIOS = { hangar(p) { … } }`, con las pinturas que la facción ya baja. Las medidas de los catorce están en `reglas.mjs` (`REGLA`), a ojo.

```sh
ln -s /home/user/hoi4/shooter ../shooter                           # una vez por copia, al lado de rts/: convertir.mjs lee de ahí la boca de las armas
node tools/edificios/convertir.mjs ASC --solo hangar --en /tmp/x   # sólo las cuentas; sin --solo, graba public/edificios/ASC_p.json
node tools/edificios/tira.cjs ASC                                  # la foto del botón, con `propio.modelos: ['hangar']`
```

El Hangar: 1646 triángulos, 32 KB de malla y 8 KB de foto. `TOPE.propios` pasó de 110 a 200 KB, porque el Estado de Nas ya iba por 103; el que manda es el de la partida entera (`build.mjs`). Hoy la más pesada baja 8,57 MB de 9,00 (HSN contra ZJP), ya con el Hangar: la letra se bajaba dos veces y ahora una. En una hoja de estilos la angosta se pide `font:600 condensed 1rem/1 var(--fc)`; sin `condensed` sale ancha.
