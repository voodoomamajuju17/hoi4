# Contrato de la Vuelta 0: los ganchos del modo con facciones

Para los que programan a la vez sin hablarse. Si algo no está acá, no se inventa: se anota y se pregunta. Rutas desde `rts/`. **N** = `src/nucleo/`. Los renglones `archivo:123` son los de `ganchos/base/rts` (los que cita `plan/facciones/FACCIONES.md` son de un árbol más viejo): en el núcleo de ahora ya no coinciden, y se busca por el nombre de la función.

**Qué hay y qué no.** El núcleo **está programado y probado** en `ganchos/nucleo/rts`: las partes 2 a 8, **menos entrar por dos lados** (8.2). **De la pantalla no hay nada** de la parte 9; sólo lo mínimo para que el juego público ande igual con once tipos más (9.0). Si este texto y el núcleo dicen cosas distintas, vale el núcleo y está mal el texto. Los números que no salen de FACCIONES.md ni del código dicen «a ojo».

**El juego es sólo para PC**, con mouse y teclado, en pantallas de 1280×720 a 2560×1440. Nada de lo nuevo se piensa, se programa ni se prueba para los dedos ni para una pantalla chica. Lo que ya hay para teléfono queda como está, y no se toca.

Dónde está cada cosa: comparaciones a mano, 1 · modo, archivos, estado, huella y repetición, 2 · efectos, 3 · la ley función por función, 4 · la orden propia, 5 · tipos, faenas, pueblos y gris, 6 · reglas iguales, 7 · computadora, 8 · pantalla, 9 · hoja por hoja, 10 · lo que no entra limpio, 10.12 · pruebas, 11 · qué dijo la crítica y dónde quedó, 12.

## 0. Lo que no se negocia

1. **El juego público no cambia.** Sin el modo prendido, 37 partidas dan la **misma huella** que la base, minuto a minuto, y en la pantalla no hay ni una letra distinta.
2. **El núcleo no pregunta siglas.** Ni `fac === 'EFE'` ni nada parecido adentro de `src/nucleo`, salvo la lista de `N propio/index.js`.
3. **Una sola llave:** `P.conLey` (0 o 1). Lo nuevo que cuesta tiempo o cambia algo va detrás de ella. Lo que no va detrás tiene que dar **el mismo número, bit por bit**: ×1, `Infinity`, 0, o la misma cuenta escrita en otro archivo y en el mismo orden.
4. **La ley no guarda nada.** Es un objeto congelado de funciones y datos. Lo que cambia vive en `P`.
5. **Todo lo que manda una persona pasa por `P.orden`.** Adentro de una orden se usa `P._tropa`, nunca `P.orden`.
6. Cuentas con `cuentas.js`; azar sólo `P.azar` (la computadora, el suyo: `E.z`); listas siempre recorridas por número.
7. En la Vuelta 0 **no entra ninguna facción**: la lista de leyes queda vacía y todo se prueba con una ley de mentira (parte 11).

### Quién hace qué

| | Archivos suyos, y de nadie más |
|---|---|
| **A · el núcleo** *(hecho)* | todo `src/nucleo`, `pruebas/propio/*`, `pruebas/siempre.mjs`, `pruebas/edificios.mjs`, `pruebas/todas.mjs`, `ARQUITECTURA.md`, `README.md`, y el mínimo de 9.0 |
| **B · entrar por dos lados** | `N estratega.js`, de `junta` para abajo, y su prueba (la 12). Parte de los enganches que ya están: 8.2 |
| **C · la pantalla** | `src/main.js src/mando/* src/vista/* src/facciones/*`. Parte 9 |
| **Las hojas**, después | `N propio/XXX.js`, su renglón en `N propio/index.js`, `pruebas/propio/XXX.mjs`, y la pantalla de esa facción |

**Orden de juntar:** A, después B, después C. El que toque algo de `src/nucleo` vuelve a correr `node pruebas/propio/viejas.mjs todas`: las 37 tienen que dar lo mismo. **Excepto** B, si decide que entrar por dos lados también vaya en el juego de siempre: eso cambia las partidas a propósito, se decide midiendo y se dice.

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

### 1.2 Mando y vista *(C)*

Lo que dice **(hecho)** ya está en `ganchos/nucleo/rts`, porque sin eso el juego público no abría o se veía distinto.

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
- **Dónde se pasa:** en el núcleo, `nace` (`N repeticion.js`) ya lo toma de `cab.propio`. **Falta** en `src/main.js`:97 (C), con el mismo orden de siempre: constructor, `arranca()`, computadora, cinta.
- **Viaja en la repetición** como `cab.propio = 1`, y **sólo si es 1**: C lo agrega en mando `repetir.js`:78 (`...(P.conLey ? { propio: 1 } : {})`) y, al seguir una guardada, en :121 (`propio: c.propio` en `op`). El formato del texto no cambió. `lee` acepta `propio` ausente, o 1 con `modo: 'base'`; cualquier otra cosa es `'roto'`.
- **Un texto de partida no puede abrir el modo escondido.** Hoy `sirve` (mando `repetir.js`:45) rechaza todo lo que traiga `cab.propio`, como si fuera de otra versión: ni se sigue ni se mira. C lo afloja **sólo cuando la página se abrió con `?propio=1`**.
- **Cómo se elige:** `?propio=1` en la dirección. Lo lee `src/main.js` una vez, al cargar, y va en `op.propio` de `empieza` sólo si `op.modo === 'partida'` y `op.juego === 'base'`. No se guarda en la memoria del navegador, no hay botón, no hay texto en el inicio y no sale en la ayuda. Con otro valor, o sin él, 0.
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
| `propio` | `[{}, {}]` | vacíos | lo de cada ley. Lo llena entero `ley.arranca`, con las claves siempre en el mismo orden |
| `marca` | `Uint8Array` | 0 | apagada, Casa, legión, oficio de la aldea… 0 es «recién nacida, la ley no la miró» |
| `vence` | `Float32Array` | 0 | hora en segundos de `P.t`. 0, ninguna |
| `lazo` | `Int16Array` | −1 | a quién o a qué está atada. **La que sale de una cola nace con el número del edificio de donde salió**, sólo con `conLey` |
| `freno mudo visto parado` | parte 3 | 1, 0, `Infinity`, 0 | los efectos |
| `mudoA paradoA` | `Uint8Array` | 0 | los de la vuelta anterior, enteros: lo único de los efectos que puede leer un `paso` |
| `suben` | `Uint8Array` | 0 | cuántos lleva subidos. `gente` sigue siendo sólo los refugiados: son dos cuentas, porque un Centro o una aldea pueden tener de los dos |
| `restos` | lista | `[]` | `{ tipo, x, z, vence, usado }`, si alguna de las dos leyes pide `restos`. Duran `RESTOS` (90 s). El que los usa pone `usado` en 1 y se van solos |
| `mal` | `[[], []]` | | los malos momentos de cada bando: hasta **tres** a la vez, `{ clave, hasta, x, z }`, por orden de llegada |
| `suelo` | `Uint8Array` o `null` | `null` | una marca por celda, `n × n`, la misma para los dos, cuando una ley la pide con `P.pideSuelo()`. Bit 1: acá hay algo que no es un edificio y no se tapa (un canal). Lo mira `cabe` y contesta `'ocupado'` |
| `pOx pOz` | `Float32Array(1024)` | | de dónde salió cada proyectil |
| `noEn` | número | 0 | con el «no se puede»: en cuántos segundos se va a poder. No va a la huella |
| `luego` | texto | `''` | la orden queda tomada para después, y por qué. Lo dejan `P.orden` **y `P.puede`** |

De adentro, para no pisarlos: `perdio seVan bajan _vuela`.

**Funciones**

| Firma | Qué hace |
|---|---|
| `P.entra(b, k, n)` → número | Todo lo que entra a una caja: cosecha, socorro, pueblos, fletes, válvulas. Pasa por el dato `ley.caja` y suma en `r` y en `juntado`. Devuelve lo que sumó. Lo que se **devuelve** (cancelar) no pasa por acá |
| `P.cobra(de, a, n)` → número | Le saca hasta `n` al bando `de`, del recurso que más tenga (a igual cantidad, en el orden c, h, l), sin dejarlo bajo cero. Se lo da a `a` con `P.entra`. `a = -1`: a nadie. Devuelve lo que sacó |
| `P.paga(b, $)` → `''` o `'c' 'h' 'l'` | Cobra **justo ese precio**, o dice qué falta primero y no toca nada. Es lo que usa un verbo que cuesta |
| `P.saca(i)` → sí o no | Una unidad se va: no cuenta como baja, ni pérdida, ni mérito, y **no llama a `cayo`** (tampoco a la del dueño: el que la saca, que anote). Los que llevaba bajan ahí. Evento `{ q: 'muere', …, por: -1, propio: true }`. Un edificio se saca con `P.desarma(e)`, que sí llama a `cayo`, con `bd = -1` |
| `P.crea(b, k, x, z, giro)` → id o −1 | la de siempre |
| `P.creaTodos(b, [k, k, …], x, z, giro)` → ids o `null` | Todos o ninguno: primero se busca el lugar de cada uno contando los que ya se eligieron, y que alcancen los números; recién después nacen, en orden. Sólo unidades |
| `P.sube(i, m)` → sí o no | La unidad `i` se mete en `m` (máquina o edificio suyos): oficio 5, afuera del campo, `suben[m]++`, y suelta lo que hacía, también su lugar en el campo |
| `P.apea(i, x, z, vida = 0)` → sí o no | Sale en el lugar libre más cercano, sin orden. `vida`: con cuánta queda (0: la que tenía). **Si se la llama desde `cayo` mientras caen los tiros de ese paso, sale recién al final del paso**: si no, la explosión que rompió la máquina mata a los que saltan. Hasta entonces `fuera` sigue en 1 y `P.x, P.z` no valen |
| `P.abordo(m)` → ids | los que lleva, por número |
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

Cambiaron de firma: `P.cuesta(b, k, en)`, `P.tarda(b, k, en)`, `P.cabe(b, k, x, z, salvo = -1)` (un edificio que se hace de cuenta que no está: la Cuba va encima de un monte), `P.computadora(b, { nivel, manera, gesto = 1 })`, `P.durObra(e)` (con `conLey`, por `ley.cosa(…, { e })`), `P.mata(i, por, bd, propio = false)`. Lo que se llamaba sin el último parámetro sigue igual.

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
- Los hitos de la línea de tiempo pueden traer un pueblo con `b: 2` (quedó de nadie), sólo en este modo: `relato.js` tiene que saber decirlo (C).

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

FACCIONES.md nombra unas 35 funciones. Quedan **15 que llama el núcleo**, la tabla `hace` y 6 para la computadora. Dónde fue a parar cada nombre:

| En FACCIONES.md | Acá |
|---|---|
| `tiene`, `etapa`, `cuesta`, `tarda` | `cosa` |
| `sale` | `sale` |
| `sirve`, `elige`, `baja` | `baja` (−1: ese campo no se trabaja) y `rinde` (ordena) |
| `gasta` | `campo.gasta[b]`, un efecto que escribe `paso` |
| `entra`, `da`, `rendido`, `miedo` | datos: `caja`, `da`, `seQueda`, `miedo` |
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

**Las de *mira* tienen que aguantar `P.propio[b]` vacío**: mientras se ponen los pueblos y los Centros, antes de que `arranca` haya llenado nada, el núcleo ya pregunta `baja`, `rinde` y `cupo`. Y `cosa` y `donde` las pregunta también el botón de algo que esa facción no tiene.

**El que va a crear o a sacar copia primero los ids que está recorriendo.** `P.crea`, `P.saca` y `P.mata` cambian `P.lista[b]` y `P.edis[b]` en el momento: `const L = Array.from(P.lista[b].subarray(0, P.cuantas[b]))`, `P.edis[b].slice()`.

**De quién es cada cosa.** Cada ley escribe `marca`, `vence` y `lazo` **sólo en lo de su bando**. Lo que quiera recordar de un pueblo, o de alguien del otro, va en `P.propio[b]`, por id. Un pueblo es de quien lo tiene; cuando cambia de mano, el núcleo le borra las tres (después de llamar a `cayo`, que las alcanza a leer).

Nunca, ninguna: `P.orden` (salvo `ia.gesto`), llamar a la ley del otro (salvo `P.entra` y `P.cobra`, que la miran solas), preguntar `P.bandos[b].fac`, ni si ese bando lo juega la computadora. A lo ajeno se lo reconoce por **tipo**, `marca` y efectos.

### 4.2 Datos

| Clave | COMUN | Qué es |
|---|---|---|
| `clave` | `'COMUN'` | para las pruebas y los errores |
| `miedo` | `null` | `null`: la cuenta de siempre · `0`: no se asustan, no se esconden y la campana contesta `'nada'` · `{ fus: 1, at: 1 }`: cuánto cuenta cada tipo ajeno, también los edificios que tiran; el que no está, 0 |
| `viaja` | `true` | `false`: la carga llena entra sin caminar (6.2) |
| `caja` | `null` | `{ c: ['h', 0.85] }`: en qué entra cada recurso y a cuánto. El que no está entra igual |
| `campo` | `{ huerta: { k: 'c', siembra, resiembra, lug, rinde, clase: 'trigal' } }` | lo que deja cada tipo con `F.campo`. `clase`: la del campo (`trigal fierros veta ruinas`), que es de donde salen sus textos y su sonido. `resiembra: null`: al agotarse, el edificio se va solo. El que no figura no deja campo |
| `da` | `PUEBLO.da` | lo que da por segundo un pueblo suyo, del recurso de ese pueblo |
| `seQueda` | `true` | el pueblo que rinde a tiros: suyo, o vacío (`false`) |
| `restos` | `false` | pide que se anoten las máquinas rotas en `P.restos` |
| `motivos` | `[]` | sus propios «no se puede» |
| `hace` | `{}` | sus verbos (parte 5) |
| `ia` | `{ manera: null, gesto: null, sirve: null }` | parte 8 |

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
Por cuánto se multiplica el ritmo; también divide la distancia cuando el obrero elige campo. Para cerrar un campo se usa `baja`, no un 0 acá. Se llama por obrero y por paso: que sea una cuenta corta.
*COMUN*: `c.rinde`.

**`faena(P, i)` → sí o no** · *todo*, menos crear o sacar unidades
Un paso del obrero con oficio 4 (veinte por segundo). `false`: terminó, y el núcleo lo devuelve a lo próximo de su cola, a su campo o a quedarse. *COMUN*: `false`.

### 4.5 Pueblos, cura y golpe · *mira*

**`toma(P, b, p)` → cuánto avanza por segundo** (1 es todo; 0, nada)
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

En los dos casos `P.bando[id]` dice **de quién era**, y siguen puestos tipo, lugar, `marca`, `vence`, `lazo` y los que llevaba (`P.abordo(id)`); si cayó, `P.vivo[id]` ya es 0 y los restos ya están anotados. Si la ley **del que pegó** devuelve `true`, ese mérito ya lo contó ella y no hay galón. No se la llama por lo que se va con `P.saca`.
*COMUN*: `false`.

### 4.7 `contesta(P, b, o, deveras)` · con `deveras`, *anota*; si no, *mira*

La ley también opina sobre las órdenes de siempre: las de la persona, las de la computadora y las que da el núcleo (ir al punto de reunión). Va después de las reglas comunes (parte 7). **La orden ya le llega limpia**: `ids`, los vivos y propios que no van subidos, sin repetir y de menor a mayor (sólo si esa orden manda a alguien); lugares y números que lo son; textos que lo son; ninguna clave de más. Puede venir con `ids` vacío. Es siempre un objeto nuevo.

| Devuelve | |
|---|---|
| `''` | sigue como siempre |
| `'motivo'` | no se puede |
| `'~motivo'` | **tomada para después**: `P.orden` da `true`, la cinta la graba, `P.no` queda vacío y `P.luego = 'motivo'`. La ley ya se la guardó. `P.puede` contesta `''` con el mismo `P.luego`: así se puede avisar antes |
| un objeto con `q` | la orden que vale en su lugar: con menos ids (los que no hacen caso), con más (la legión entera), o **otra**: `construir` puede volverse `{ q: 'propio', v: 'baja', … }`. No se vuelve a preguntar |
| `{ o, luego }` | las dos cosas: ésta vale ahora, y queda algo para después (una legión Famosa mezclada con otras) |

**`construir` sin `x, z`, en `P.puede`, no llega a `contesta`**: es la pregunta de si va prendido el botón, y la contesta el núcleo por topes, etapa y precio. La ley que vuelve `construir` un verbo no tiene que pensar en eso.

*COMUN*: `''`.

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

Los de siempre siguen iguales. Nuevos, para todas, en `MOTIVOS` de `reglas.js`: `tregua` (antes de 2:30; `P.noEn` dice cuánto falta) · `circulo` (la casa del otro) · `tiros` (recibió un tiro hace menos de 7 s) · `espera` (todavía no; `P.noEn` dice cuánto) · `quienes` (ninguno de los elegidos sirve) · `manda` (esa gente ahora no te hace caso). Los propios de una ley van en su dato `motivos`. **Lo que falta para pagar se dice como siempre: `'c'`, `'h'` o `'l'`.** `ley.mjs` falla si una ley contesta algo que no está en ninguna de las tres listas; que cada uno tenga texto en la pantalla lo prueba C.

### 5.4 En la cinta *(hecho)*

El verbo va por su lugar entre los últimos quince usados, o con letras la primera vez; después, un «¿está?» por cada parte y su valor. Los números de las órdenes y de los tipos de antes no se corrieron: los once tipos van al final de la lista. `acomoda` redondea también `x2, z2` y pasa `-0` a `0` en los cuatro.

---

## 6. Tipos nuevos, oficios y pueblos

### 6.1 Los once tipos

**Al final de `TIPOS`**, para no correr ningún número: `age` 19, `car` 20, `bar` 21, `arp` 22, `monte` 23, `cuba` 24, `campamento` 25, `colonia` 26, `templo` 27, `andamio` 28, `aldea` 29. FACCIONES.md decía «después de `bes`»: eso correría los once edificios. `UNIDADES` sigue valiendo 8 y **sólo** sirve para la tira de fotos (`fotos.js`:11, `pruebas/facciones.mjs`:54): después del 18 hay unidades otra vez. **¿Es edificio? es `F.edif[t]`**.

Van en `tablas.js` con `et: 9` y `de: null`: en el juego común no se encargan, no se construyen, y no salen en ningún botón ni frase.

| | Precio | t | pob | vida | blindaje | arma | v |
|---|---|---|---|---|---|---|---|
| `age` Agente | h 80 | 20 | 1 | 200 | lig | — | 10 · `unico` |
| `car` Carguero | c 30 h 60 | 30 | 1 | 450 | lig | — | 6 |
| `bar` Barcaza | c 100 h 200 | 35 | 4 | 480 | lig | bala 19 cada 0,5 a 30 | 7 |
| `arp` Arponera | c 110 h 210 | 35 *a ojo* | 4 | 480 | lig | cohete 130 cada 3 a 38 | 7 |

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
| `aldea` | c 60 h 150 | | 35 | 2000 | 5 *a ojo* | sí | sí | | | 4 | 45 *a ojo* | 6 |

`val`: lo que vale para el que lo rompe y para lo que sale repararlo, cuando ponerlo no cuesta nada. Llena `F.precio`; lo que se cobra al construir sigue saliendo de `cosa`.

La aldea tira como el Depósito (bala 10 cada 0,5 a 45, `peso` 90), y gira su arma igual (`GIRA_EDIF.aldea` 7: sin eso no apuntaba nunca). El lado tiene que ir de 2 a 6 (vista `edificios.js`:24-27). `F.fila` (el menor va adelante): `bes` 0, `tan` 1, `arp` 2, `bar` 3, `exp` 4, `art` 5, `car` 6, `age` 7: entre los de siempre no cambia nada.

`andamio` es una sola cosa para las tres máquinas: `marca` dice cuál, y el tiempo sale de `ley.cosa(P, b, 'andamio', { e })`. **Se arma con oficio 4 (`faena`), no con el de levantar edificios**: así la ley sabe cuándo terminó. Lo que se levanta con oficio 2 avisa con el evento `levantado`, que es para la pantalla: si una ley necesita enterarse de que terminó una obra, mira en `segundo` las suyas con `P.obra[e] >= 1` y `marca` 0.

`monte`: `marca` 1, plantín; 2, a medias; 3, crecido (`PLANTIN`, `AMEDIAS`, `CRECIDO`). Es lo único de una facción que otra lee por `marca`: con `enMonte`.

**Las lomas:** `P.mapa.lomas` son cuatro, `{ x, z, r: 10 }`. **Justo en la punta no entra un Templo**: `cabe` da `'terreno'` en las cuatro. Entra adentro del círculo de 10 m (a 5,1, 4,5, 5,4 y 7,3 m de la punta, probado), y a pie se llega a las cuatro. `donde` acepta el Templo en ese círculo, el rayo de 210 m vale si el Templo está ahí, y la computadora lo busca con `E.lugar(…)`.

### 6.2 Juntar y las dos faenas nuevas

- **`viaja: false`**: al llegar al tope de carga, entra ahí mismo y sigue trabajando.
- **Un campo de un edificio** sale de `ley.campo[k]`. Si se agota y `resiembra` es `null`, el núcleo desarma el edificio al final del paso (`cayo` con `bd` −1), y el obrero busca otro.
- **`c.gasta`**: `[1, 1]`, uno por bando: `paso` pone en 0 el **suyo** (`c.gasta[b] = 0`) y lo que saquen sus obreros no gasta el campo. Lo que saquen los del otro, sí.
- **`c.lug`** se cambia sólo con `P.ponLug`.
- **Los lugares vacíos de `P.campos` se vuelven a usar**, sólo con `conLey`: el primero que haya sido de un edificio, que ya no lo tenga, y sin nadie anotado. Los del mapa no se tocan.

**Oficio 4, faena propia** (`PROPIA`): plantar, cavar, martillar, hablar, armar. `P.tomaFaena(i, tarea, x, z)` lo pone; le guarda su lugar en el campo, como levantar. `ley.faena` usa lo que exporta `obreros.js`: `camina(P, i, x, z)`, `mira2`, `golpea`, `quieto`; `lx, lz` es el lugar, `espera` está en 0 al empezar y es de la ley. Una orden nueva lo saca. **Lo que se le encarga con Mayús espera a que termine**, también si la faena se sigue sola con `sigue: true`. Si se asusta, huye y después **vuelve a su faena**.

**Oficio 5, subido** (`SUBIDO`): está afuera del campo, sigue ocupando su lugar de gente, y se cura o no según `ley.cura`. No atiende ninguna orden ni la campana, no lo cuenta el socorro ni la computadora, y no sale en `ids`. `P.suben[m]` es cuántos lleva `m`. Su `x, z` queda donde subió: el que lo baja dice dónde. Si cae lo que lo lleva: primero `cayo`, por si la ley lo quiere bajar a su manera, y a los que queden los baja el núcleo ahí mismo, con la vida que tenían; **en los dos casos salen al final del paso**. Sirve también para una máquina en un puerto: no es sólo de obreros.

### 6.3 Pueblos

Con `conLey`, por pueblo y por segundo:
1. antes de `TREGUA`, nada;
2. `a0`, `a1` = `toma` de cada ley (0 si ya es suyo, si está tapado y vacío, o **si está desalojado**, sea de quien sea). Si suman los dos, `toma` vuelve a 0; si no suma ninguno, **también**. Si es uno: el mismo de antes suma; otro arranca con lo de este segundo. Al llegar a 1, cambia de mano;
3. si tiene dueño y no está cerrado ni desalojado: `P.entra(b, da, ley.da)`, y se arregla como siempre.

El primer segundo ya vale un `1 / seg`.

**El recién tomado queda con 40 %** de vida; el rendido a tiros, con lo de siempre. A tiros pasa al que lo rindió si su ley dice `seQueda`; si no, queda de nadie. El tiro que llega cuando ya quedó vacío se pierde.

Ayuda en `reglas.js`: `tomaPor({ quien(P, i), cuantos, radio, seg, ajeno })` → la función `toma` de una hoja. `ajeno`: segundos para tomar uno ajeno sin nadie armado a 24 m; 0, no se puede.

**Los tres estados:** *cerrado* y *tapado* los escribe `paso` en `parado`. *Desalojado* es un pueblo **del Imperio** (`P.bando[p] = b`), con `parado |= 2`, `mudo` 1 y `visto` 0: no da, no tira, no se le tira, no lo toma nadie, y cuenta para los cinco sin preguntarle a nadie. Cuando se va el monte, su ley hace `P.cambiaPueblo(p, 2)`.

### 6.4 Gris *(C)*

Nuevo `src/vista/propio/gris.js`: una malla de cajas por bando. Dibuja **toda** unidad o edificio vivo sin modelo: el tamaño sale de `F.radio`, `F.eje` y `LADO`; el alto, de la tabla de `marcas.js`; color `#8a8f94` con una tapa del color del bando; en obra, crece con `P.obra`; con `F.pisa`, una losa de 0,4 m. Se tocan las dos puntas: vista `edificios.js`:66 devuelve `null` y todo el que use `r.m` lo mira (`_nuevo`, `_uno`, `fantasma`, `boca`, `alto`); vista `unidades.js`:100 deja el lote vacío y nadie lo pide. En el panel, el botón sin foto usa un dibujo de respaldo de `iconos.js`. Sonido y efectos: los del Explorador para `age` y `car`, los del Tanque para `bar` y `arp`, los del Depósito para los edificios.
**El monte no lleva rastrojo**: vista `campos.js`:213 dibuja el de la Huerta para todo campo que sea de un edificio, así que tiene que preguntar si ese edificio es una Huerta; mando `entrada.js`:459 (clic en el edificio para juntar en su campo), `F.campo[t]`.
El `muere` con `propio: true` de una unidad no explota ni deja cuerpo: desaparece. No suena, no avisa y no cuenta en el final.

---

## 7. Las reglas iguales para las diez

En `N propio/reglas.js`, con sus números, y **sólo con `conLey`**. Corren antes que la ley.

| Regla | Constante | Qué hace |
|---|---|---|
| **Tregua** | `TREGUA = 150` (tiene que ser igual a `PUEBLO.abre`) | nadie apunta ni tira; ningún golpe entra, tampoco los de `dana` a mano; un tanque que pasa por encima empuja en vez de pisar · `atacar` a algo que tiene dueño contesta `'tregua'` (a un pueblo vacío es ir, y se va) · los obreros no se asustan · nadie toma pueblos |
| **Sacar sin tirar** | la misma hora | es de cada hoja: `enTregua(P)`, o la marca `tregua: 1` del verbo. La marca en el campo la ven los dos **antes** |
| **Círculo de casa** | `CIRCULO = 110`, `CIRCULO_DE = { monte: 60 }` | `enCirculo(P, b, x, z, k)`: metros a donde **arrancó** el otro, fijo aunque pierda el Centro. `cabe` contesta `'circulo'` antes que `donde`; los verbos, con la marca `circulo: 1` o preguntando ellos. **Lo que nace con `P.crea`, `P.creaTodos` o `P.levanta` no lo mira nadie: lo pregunta el que lo pone** |
| **Recién tomado** | `RECIEN = 0.4` | 6.3 |
| **Sin sorpresa** | `TIROS = 7` | `conTiros(P, i)`: para despedir o retirar. Lo que vence solo no lo mira |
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
| `pesa` | `(P, b, i)` → cuánto vale ahora esa unidad propia. Con `i = -1`, lo que vale el bando fuera de su tropa. La llama también `P.pesa` | precio por la vida que le queda, si tiene arma; −1: 0 |
| `flanco` | `(P, b)` → `[{ x, z, id, vale }]`: por dónde **me** duele, mirado por el rival. Hasta 8. `id` de una unidad viva: algo que cazar mientras anda. `id` de un edificio, o −1: un lugar adonde ir a pegar; `vale` 1 es como un edificio cualquiera, y 1,4 como un Depósito | `[]` |
| `trato` | `(P, b)` → `{ puntas, abierto, congente, esperaHasta, noEntrar }`: cómo conviene jugar **contra mí** | `{ puntas: 1, abierto: false, congente: 0, esperaHasta: 0, noEntrar: [] }` |

`trato`, que el general lee cada vez que decide y deja en `E.tr`: `congente`: cuánto a pie por cada vehículo, en plata; si le falta, pide a pie · `esperaHasta`: hora hasta la que el grueso no empieza nada. **No espera** para defender su casa, ayudar a un pueblo suyo, cuando el otro tiene los cinco, ni si le sobra tropa para terminar la partida · `noEntrar`: `[{ x, z, r }]`, ahí no va ningún grupo salvo a defender · `puntas` (1 o 2) y `abierto` (marchar separados): **se leen y todavía no los usa nadie**: 8.2. Los relojes del rival los sabe por `P.mal[1 - b]`, igual que una persona.

**Una mezcla con claves que no son tipos** (`leg`) o de tipos nuevos (`bar`) anda: lo que vale es lo que cuesta según `cosa`, el lugar es el de los que da `sale`, contra qué sirve sale del arma y el blindaje de los que salen, y es «de guerra» si sale alguno con arma. Lo prueba `ganchos.mjs`.

**Lo que hace distinto con leyes:**
- Lo que `cosa` da `null` o `verbo: true` no entra en la lista de lo que quiere, y no junta para eso. Lo que sale con un verbo es de `ia.gesto`.
- Pasa de etapa pidiendo el edificio de siempre (Cuartel, Fábrica, Arsenal) sólo si su ley lo tiene; si no, le alcanza con **tener de dónde sacar tropa**. Obreros, mejoras y Artillería, en cualquier edificio que `sale` diga. Y si su `manera` pide menos obreros que los que hacen falta para la etapa que sigue, pasa con los que pide.
- Busca dónde construir al lado de cualquier edificio con `F.alce`, y dónde descargar por `F.baja`.
- Su tropa es lo que tiene arma; el Agente y el Carguero van a `E.otros` y no los mueve; los subidos, a ninguno.
- No se queda parada en un pueblo que no avanza: al minuto al lado sin que se mueva `toma`, ni la vida, ni haya con quién pelear, lo deja, y por dos minutos no vuelve. A los tapados y los desalojados no va.
- **No mira `ley.cura`**: manda a los heridos a un Centro o a un pueblo suyo, como siempre. La facción que se cura en otro lado los lleva con `ia.gesto`.

La ley ve de `E`: `P bando z m W ej otros hay E obras alarma main tr` y las funciones `obra(k, cuantos, donde)`, `lugar(k, x, z, r, nota)`, `vale(i)`, `junta(q)`. No escribe en `E` más que en `E.suyo`, un objeto que es de ella.

### 8.2 Entrar por dos lados *(B, sin hacer)*

Lo único que ya está: `E.tr.puntas` y `E.tr.abierto`, con lo que pide la ley del otro (sin `conLey`, siempre 1 y `false`). Falta leer además `E.m.puntas`, para forzarlo en la prueba: `puntas = max(E.m.puntas ?? 1, E.tr.puntas)`, con `P.ias[k].m.puntas = 2`, también sin `conLey`.

1. *Cuándo:* el grueso va a una base o a un pueblo cuidado (donde hoy corre `espera`, adentro de `meta`), sin `prisa`, con 8 o más y 900 de valor o más (a ojo).
2. *Los dos puntos:* se eligen a 60 m del blanco, y **los 60 m son sólo para elegir por dónde se entra**. El primero, el de `entrada`. El segundo, el más barato de los otros con entre 90° y 150° respecto del primero. Si no hay, se entra por uno, como hoy. **Se espera más atrás**, en esa misma dirección, donde se espera hoy: a 125 m de un Centro o a 95 m de un pueblo; a 60 m ya les tira un Cañón.
3. *Partir:* la segunda mitad es **un grupo aparte** en `E.sqs`, de nombre `'punta'`. La artillería, toda con el primero. Los demás, de más caro a más barato y a igual precio por número, cada uno a la mitad que menos vale.
   **El centro del grueso es el de la primera mitad.** Con las dos en un solo grupo, `junta` pone el centro en el medio de las dos, que es arriba del blanco, y se rompen `espera` (ya llegó), `hayQue`, `encima` y `lleva` (quedaron lejos: que vuelvan). El que reparte la tropa nueva (`general`) y el que decide por cada grupo tienen que **saltearse a `'punta'`**: su blanco y su retirada son los del grueso.
4. *Esperar:* llegó la mitad que tiene el 60 % de su valor (a ojo) a 32 m de su punto, el mismo radio de hoy. Cuando llegó una y a la otra le faltan 3 s o menos, entran las dos en el mismo paso. A los 30 s, el tope de hoy, se juntan y entran por un lado.
5. *Deshacer:* si el grueso huye, cambia de blanco, o a la segunda mitad le queda menos del 30 %, vuelve a ser uno (`disuelve`). La segunda mitad no decide huir sola.

---

## 9. La pantalla

Nada de esto existe sin `P.conLey`: ni un elemento, ni una clase, ni un renglón de la ayuda. **Para PC, con mouse y teclado**, de 1280×720 a 2560×1440.

### 9.0 Lo que ya está

En `ganchos/nucleo/rts`, y sólo para que el juego público no cambie: las once fichas (`fichas.js`), la frase de qué le pega a qué y la etapa (`razones.js`), los tamaños, la barra de toma y la de refugiados (`marcas.js`), y el rechazo de las partidas con `cab.propio` (`repetir.js`). **El modo todavía no se puede abrir desde la página**: `main.js` no pasa `propio`, y un edificio de los nuevos no tiene con qué dibujarse.

### 9.1 Qué declara `src/facciones/XXX.js`

Los campos de hoy siguen igual. Nuevos, todos opcionales: `tarjeta` (tres líneas), `avisos`, `voz`, y las claves de `frases` `arranca gesto propio mal`. Y uno que sólo se mira con `conLey`:

```js
propio: {
  verbo: { v, n, forma, quien, ayuda, dibujo, arma, dice, mantiene },   // la W y el botón grande
  otros: [ … igual que el verbo, y con su `tecla` … ],                   // hasta tres, al lado
  clic: [{ v, cuando(P, yo, ids, blanco, p) }],                         // el clic derecho que es un verbo
  cuenta: { n, dibujo, lee(P, b), ajena },                              // el único contador propio; `ajena`: el rival también lo ve
  cosas: { leg: { n, pl, dibujo, dice } },                              // lo que se encarga y no es un tipo
  junto(P, i),                                                          // a quién más se elige con uno (la legión)
  no: { circulo: 'Ahí no llega: queda muy cerca de su base' },          // textos de los motivos
}
```

| | |
|---|---|
| `forma` | **`ya`**: sale al apretar · **`punto`**: se apunta y sale con un clic · **`linea`**: se aprieta, se arrastra y sale al soltar, en **una** orden |
| `quien` | `null` (no manda ids), `'obreros'`, `'tropa'`, `'todos'` o `(P, i) => sí o no`: se filtra lo elegido |
| `arma(P, yo, base)` | opcional: completa la orden (`k`, `n`, `blanco`) a partir de `{ q, v, ids, x, z, x2, z2 }` |
| `dice(P, yo, o, no)` | el texto al lado del cursor mientras se apunta: precio, segundos, «5 aldeas dicen que sí» |
| `tecla` | la de cada uno de los `otros`: **J** el primero, **L** el segundo, **Mayús+W** el tercero. Son las libres (la Y pasa a ser el grupo). Las tomadas hoy: `A M S G X Q P W O C B Z H` y, en los botones, `F T E R N V U D I K` |
| `mantiene` | segundos que hay que tenerlo apretado, con un anillo que se llena. Manda el mismo `v` con otra `k` |
| `lee` | `{ v, de, reloj, tono }`: el número, sobre cuánto, hasta qué hora, y si va en rojo |

`avisos`: `{ clave: { mio, suyo, tono, va } }`, el texto para el dueño y para el otro (el que falta, no se muestra), y si el cartel lleva al lugar. **El núcleo manda la clave; el texto es de acá**: cambiarlo no mueve la huella.

### 9.2 Qué declara `src/vista/propio/XXX.js`

```js
export default class { constructor({ motor, P, mapa, yo, modelos }) {}  actualiza(alfa, dt, camara) {}  evento(e) {}  fantasma(o, no) {}  suelta() {} }
```

Mira `P` y no escribe nunca. `fantasma(o, no)` pinta la orden que se está apuntando y si se puede; con `null`, la borra. Se crea una **por facción que juega**, la use o no la persona: lo que el otro tiene que ver sale de la suya. La arma `arma()` en `src/main.js`:74, la suelta `desarma()` (:85), y sin archivo no pasa nada. La lista, en `src/vista/propio/index.js`, vacía en la Vuelta 0.

Lo común a las diez va en `src/vista/propio/todas.js`: los dos círculos de casa pintados, y en gris el `freno`, el tapado y el mudo.

### 9.3 La W y el botón

- **La W ya está tomada**: es «hace un grupo» (`entrada.js`:23, 214; `hud.js`:73-79, 387). Con `conLey`, la **W es el verbo y el grupo pasa a la Y**, que está libre, además de su botón y de Ctrl o Mayús y un número. Sin `conLey` sigue todo donde está, y los textos también.
- **El botón**: un elemento propio, `.verbo`, afuera de `.ordenes` (que cambia con lo elegido, `hud.js`:48-61). Fijo, siempre en el mismo lugar en las diez, del tamaño de los de `.ordenes`. Muestra el nombre, la letra, el reloj si `P.puede` contesta `'espera'` (con `P.noEn`), y el motivo si no se puede. Los `otros` van pegados, cada uno con su letra. **Una prueba falla si una letra pisa a otra que ande en el mismo momento.**
- **Un modo más**, `'propio'`, en `_modo` (`entrada.js`:241), con `this.gesto` = el verbo elegido. `escape`, el clic derecho o apretar de nuevo el botón lo sueltan. **Cuidado:** hoy `actualiza` (`entrada.js`) cierra cualquier modo cuando no hay nada elegido. `'propio'` se cierra por eso **sólo si el verbo tiene `quien` y de lo elegido no queda nadie que sirva**; con `quien: null` (el rayo, la compuerta) no mira la selección.

| | |
|---|---|
| `ya` | la tecla o el botón, y sale |
| `punto` | la tecla o el botón; el fantasma sigue al cursor; clic (`_bajaIzq`, :255). Con Mayús, queda para otro |
| `linea` | la tecla o el botón; apretar es la primera punta, soltar la segunda. Menos de 2 m no manda nada |

- **El fantasma, el cursor tachado y el «no se puede» salen de `P.puede(yo, o)`** en cada cuadro, con la orden **ya redondeada al cuarto de metro**: si no, en el borde el fantasma dice una cosa y la orden otra. Un verbo que no puede preguntarse 60 veces por segundo está mal hecho.
- Mientras se mira una repetición no se manda: `'propio'` no está en `ANDAN` (`repetir.js`:30), así que ya contesta `MIRANDO`. El botón se ve y no anda. Al cumplirse una orden propia, `_marca` (:172) pinta su punto con el nombre del verbo.

### 9.4 Lo demás

- **Arriba**, donde va el tiempo: hasta 2:30, «Tregua» y lo que falta. Al lado de la gente, el contador propio; el del rival, sólo si su `cuenta` trae `ajena: true` (la caja de la Unión, los faroles).
- **Mal momento**: `P.mal[b]` es una **lista de hasta tres**, por orden de llegada: una franja por cada uno, para los dos, con el salto al lugar y con reloj si `hasta` no es 0. En rojo si es mío; en verde si es del otro.
- **Avisos**: `hud._avisa` (:151) con `clase: 'propio'` busca en `avisos` de la facción de `e.de`. Siguen saliendo hasta tres a la vez.
- **Motivos**: la lista de los de todas es `MOTIVOS` (`N propio/reglas.js`), y los de cada una, `P.ley[b].motivos`: la prueba recorre las dos y falla si a uno le falta texto. `razones.js`:51-73 (`frasea`) mira primero `propio.no` de la facción, después los de todas. Los nuevos, en llano: «Hasta las 2:30 no se tira», «Está muy cerca de su base», «Le están tirando: ahora no», «En {n} s», «Nadie de los elegidos sabe hacer eso», «Ahora no te hacen caso».
- **`P.luego`** no es un error: el aviso va en tono neutro. Lo deja también `P.puede`: el fantasma puede decirlo antes del clic.
- **Elegir**: la caja toma a los de `freno` 0. El que va subido (5) no se elige. `junto` se aplica a todo lo que entra en la selección.
- **Guía y consejos** (`guia.js`, `consejos.js`): apagados con `conLey`. Hablan de Vivienda y Huerta, y varias no las tienen.
- **El radar** pinta los círculos y `P.mal`.
- **La línea de tiempo** (`relato.js`:29) tiene que decir un pueblo que quedó de nadie (`b: 2`).
- **Los botones** de un edificio salen de `ley.sale` y `ley.cosa`; los que vienen con `verbo: true` no van: los pone el verbo.

---

## 10. Hoja por hoja

Los números son los de cada hoja en FACCIONES.md. **efectos** = lo que escribe `paso`. Lo que queda flojo, en 10.12.

### 10.1 EFE
| | Regla | Con qué |
|---|---|---|
| 1 | Arranque, 4 montes crecidos | `arranca` (0: Centro y montes; 1: obreros) |
| 2 | Monte: tres estados, 24 m, 60 m, hasta 30 | tipo `monte`; `marca` estado, `vence` cuándo crece; `donde`; `CIRCULO_DE` |
| 3 | Rumbo, cuadrilla hasta 4, repone | `hace.rumbo` `Ip`; `faena`; la caja en `faena`; `P.propio` |
| 4 | Cuba sobre un monte, 5 hachando, el más viejo primero, 250 | `hace.cuba` `Ib` con `P.cabe(…, salvo)`; `cosa('monte')` con `verbo: true`; `campo.monte` con `resiembra: null`; `baja` abre los dos más viejos y `P.ponLug` reparte 3 y 2; fierros y ruinas, `baja` −1; `sale(cuba, 'herr')` |
| 5 | A cubierto a 6 m; el ajeno, a la mitad | efectos `visto`, `freno` |
| 6 | Tapa a 90 m de una cuba que ande; con dos, los vehículos quietos 2 s | efectos; en `P.propio`, por id, desde cuándo está quieta cada una; `P.ponMal` |
| 7 | Entre árboles Roma no cierra filas | `enMonte`, que lo pregunta el `golpe` de Roma por tipo |
| 8 | El Cuartel, al lado de un monte | `donde` |
| 9 | Cura en el monte y no al lado del Centro | `cura` |
| 10 | El vehículo ajeno rompe el plantín | `paso` lo anota, `segundo` lo desarma |
| 11 | Sin Artillería | `cosa('art')` = `null` |
| | Pueblo desalojado, 2 que sólo plantan | `toma`; efectos; `P.crea` con `marca`; `contesta` les niega lo demás |

### 10.2 ASC
| | Regla | Con qué |
|---|---|---|
| 1 | No come: todo en chatarra al 85 % | `cosa`; `caja`; `baja` −1 en los trigales; socorro propio en `segundo` |
| 2 | Cómputo, Datacenter con tope por etapa | `cupo`; Vivienda con otro precio en `cosa`; tope en `donde` y en `contesta` |
| 3 | Prendida y apagada; una vez y media | `marca` 1 o 2 → efectos `freno` 0, `mudo`; `cupo`; el obrero que se apaga, `P.sueltaPuesto(i)`, y al prenderse `P.aJuntar(i, el que tenía)` |
| 4 | Se apaga y se prende sola | `segundo`, `cayo` |
| 5 | Descansar es recargar | `cura` |
| 6 | Sobrecarga y apagón | `hace.todos` `k` con `mantiene: 1`; `golpe` ×1,5; `P.ponMal` |
| 7 | Desguace | `campo.huerta = { k: 'h', … }` |
| 8 | No se asustan, sin campana | `miedo: 0` |
| 9 | Arranque | `arranca` |
| | W: apagar un grupo | `hace.luz` `in` |

### 10.3 FCU
| | Regla | Con qué |
|---|---|---|
| 1 | Una sola caja | `caja`, `cosa`, `arranca` |
| 2 | Los edificios caen hechos; sin Cuartel, Fábrica ni Pista | `contesta` vuelve `construir` en `hace.baja` `kp`; la obra la suma `segundo`; `cosa` pide el Arsenal |
| 3 | Agente, uno solo | tipo `age` con `unico`; `sale(centro)` |
| 4 | Contratar: tanda, sombra, círculo | `hace.firma` `knp` con `circulo: 1`; `P.paga`; `segundo` hace caer el envío con `P.creaTodos` |
| 5 | Comprar un vacío | `hace.compra` `b`; `toma` avanza un décimo por segundo |
| 6 | Válvula | efectos `parado` 1 (también en la cuba y en el puerto de Alta Mar); si otro lo cerró antes, por `paradoA`; `segundo` cobra con `P.entra`; el Agente, `parado` 8 |
| 7 | Firma, sueldo, se van; despedir al terminar | `segundo` + `P.saca`; `hace.echa` `i` con `conTiros`; `hace.tilde` `k` |
| 8 | La caja se ve | pantalla: `cuenta` con `ajena` |
| 9 | No se cura | `cura` 0 |

### 10.4 ZJP
| | Regla | Con qué |
|---|---|---|
| 1 | Arranque; el Centro no hace obreros; sin Fábrica ni Pista | `arranca`, `sale`, `cosa` |
| 2 | Sakaguchi | `hace.pide` `k`, `hace.paga` `k`; `P.crea`; `vence` |
| 3 | Kanemura: romper por ese valor | `cayo` |
| 4 | Akabane: sumar un pueblo, o una barcaza anclada | `cayo` (con el id del pueblo, o por tipo y `marca`); los desalojados y tapados, por `parado` |
| 5 | El que cumple se lo queda; salen del Centro | `segundo` |
| 6 | El cobro, 20 s | efectos `mudo`; `P._tropa` al Centro; `contesta` les niega lo demás (`'manda'`) o acorta los ids; `P.saca`; `P.ponMal`, uno por deuda, hasta tres |
| 7 | Los faroles los ve el rival, con aviso a 30 y 10 s | `cuenta` con `ajena`; `P.di` |
| 8 | Sin obreros prestan siempre; romper lo prestado paga un cuarto | `segundo` sin `COMUN.segundo`; `cayo` + `P.entra` al que rompió |

### 10.5 NRE
| | Regla | Con qué |
|---|---|---|
| 1 | Tres legiones de seis | `sale(cuartel, 'leg')` con seis; `cosa('leg')`; `contesta` dice `'maximo'` a la cuarta; `lazo` de recién nacidas las agrupa |
| 2 | De frente, dos tercios; gira sola; 3 s sin escudo | `golpe` con `x0, z0` y el giro **de la legión**, que se guarda en `P.propio`; `hace.planta` `ipl`; `P.encara` desde `segundo`, sólo para que se vea |
| 3 | Acampa, descarga, construye al lado, come, pelada | `segundo` pone el `campamento` (`verbo: true`, mirando `enCirculo`) y lo desarma; `donde`; `P.entra`; `P.propio.pelada` |
| 4 | Se repone; se cura sólo ahí | `segundo` + `P.crea` y `P.paga`; `cura` |
| 5 | Fama | `cayo` cuenta y devuelve `true`; escribe `galon` a los seis |
| 6 | La Famosa no se va | `contesta` → `'~noseva'`, o `{ o, luego: 'noseva' }` si va mezclada con otras; `segundo` cumple lo guardado con `P._tropa` |
| 7 | Darle la tierra | `hace.tierra` `i` con `conTiros`; `P.saca`; `colonia`; `P.entra` |
| 8 | Sin Huertas, Explorador ni soldados sueltos | `cosa`, `sale`, `arranca` |
| | Un clic agarra a seis | `junto` en la pantalla; y `contesta` completa los ids, así la computadora también mueve bloques |

### 10.6 ZAL
| | Regla | Con qué |
|---|---|---|
| 1 | Sólo obreros | `cosa` |
| 2 | Martillo | `hace.maza` `ib`; `faena` llama a `dana(…, 'maza')`; la tabla por blanco es suya |
| 3 | Trepados: 3, 1 o 6; se trepan solos | `faena`; efectos `freno` 0, `mudo`, `parado` 1; `segundo` los manda; `miedo` por tipo |
| 4 | Armar en el campo y subirse | `hace.arma` `ikp`; `andamio` (`verbo: true`), que se arma con `faena`; `P.sube`; `cupo` no cuenta a la máquina con gente; vacía, efecto `freno` 0 |
| 5 | Saltan con media vida | `cayo` + `P.apea(i, x, z, 75)`: salen al final del paso, y la explosión no los alcanza |
| 6 | Restos y rearmar | `restos: true`; `hace.rearma` `in`, `n` = cuál |
| 7 | Sin Cuartel, Fábrica, Pista ni litio; el Depósito saca obreros en 35 s | `cosa` con `en.e`; `sale`; `baja` −1 en las vetas |

### 10.7 NAS
| | Regla | Con qué |
|---|---|---|
| 1 | Luz: 20 por Templo, llena en 40 s | `segundo` (o cada 4 en `paso`), `P.propio`; `cayo` |
| 2 | Un rayo, 20 m/s, 130 m o 210 | `hace.luz` `Pk`, `k` 0 apaga, 1 alumbra, 2 ciega, 3 el fondo; `P.mapa.lomas` |
| 3 | Alumbrar: ×1,6 sin gastar, cura, pueblo | `rinde`; `c.gasta` 0; `cura`; `toma` |
| 4 | Cegar | efectos `mudo`; `enTregua` |
| 5 | Sol Hambriento | `k` 3 con `mantiene`; `P.ponMal` con hora 0, y `P.quitaMal` |
| 6 | Templo, también en las lomas | `donde`, adentro de los 10 m de una (`P.mapa.lomas`); `cupo` no; el techo de luz, `templo` sin `parado & 1` |
| 7 | Sin Herramientas; Naves en Villa, Tanque en Ciudad | `cosa` |
| 8 | Arranque | `arranca` |

`P.mapa.lomas` ya está: `{ x, z, r: 10 }` por cada una de las cuatro. En la punta justa no entra; adentro del círculo, sí (6.1).

### 10.8 SHD
| | Regla | Con qué |
|---|---|---|
| 1 | Tramo de 12 m, hasta 12 por orden | `hace.cava` `Ipl`; `faena`; `P.pideSuelo()` para que nadie construya encima; con `sigue: true`, un tramo atrás del otro |
| 2 | Sin agua no se trabaja; lo juntado viaja solo; el cuartel seco espera | `baja` −1; `viaja: false`; `rinde`; efecto `mudo` |
| | Los tramos que faltan se suman al precio | `cosa(…, { x, z })`; `contesta` vuelve `construir` en un verbo suyo que usa `P.levanta` (el botón lo contesta el núcleo: 4.7) |
| 3 | Armonía y Desborde | `rinde`; efecto `freno` 2; `P.ponMal` |
| 4 | La cortan parándose encima; se destapa sola | `segundo`; `P.tomaFaena` |
| 5 | Pueblo con agua, 75 s seco | `toma`; efecto `parado` 1 si está seco; en `P.propio`, desde cuándo; `P.cambiaPueblo(p, 2)` |
| 6 | Compuerta y barro; se ahoga lo propio | `hace.abre` `p`; efecto `freno` 0,4; `segundo` le saca a los campos |
| 7 | Sin Depósito ni Explorador; Herramientas en el Centro | `cosa`, `sale` |
| 8 | Arranque | `arranca` |

### 10.9 APF
| | Regla | Con qué |
|---|---|---|
| 1 | Tres aldeas | `arranca` 0 funda tres |
| 2 | Aldea, 70 h más por cada una; 80 m | tipo `aldea`; `cosa`, `donde` |
| 3 | Oficio | `marca`; `hace.funda` `ikp` con `circulo: 1`; `P.paga` y `P.levanta`; `sale` por `marca` |
| 4 | Etapas por aldeas | `cosa('etapa')` = `null`; `segundo` + `P.pasaEtapa` |
| 5 | Hablar con un pueblo | `hace.habla` `ib`; `faena`; `toma`; efecto `parado` 8 |
| 6 | Radio y voto | `hace.radio` `Ip`; `lazo` = aldea natal, que ya viene puesta; `segundo` larga a cada uno a su hora con `P._tropa`; efecto `freno` 1,3; `golpeT` de la aldea |
| 7 | Cuándo pierde | `F.casa`; desde 10:00, `segundo` + `P.pierde` |
| 8 | Sin los edificios comunes | `cosa` |

### 10.10 HSN
| | Regla | Con qué |
|---|---|---|
| 1 | Arranque; 8 obreros; nadie a pie | `arranca`; `contesta` `'maximo'`; `cosa` |
| 2 | Carguero, cinco por pueblo | tipo `car`; `hace.ruta` |
| 3 | Flete por metros al cuadrado | `hace.ruta` `ib`; `lazo` = pueblo; `paso` ve que llegó y cobra con `P.entra`; `segundo` lo manda de vuelta con `P._tropa` |
| 4 | Con un pueblo del rival, a medias | `P.entra` en los dos bandos |
| 5 | El que lo rompe se queda el flete | `cayo` + `P.entra(bd, …)` |
| 6 | Se mete en el puerto | `segundo`: `P.sube(i, puerto)` y `P.apea` |
| 7 | Barcaza: tira sólo anclada 2 s; Astillero | efecto `mudo`; `vence`; `sale(cuartel)` |
| 8 | Arponera | tipo `arp`; `cosa` |
| 9 | Aduana en cinco pasos; trato con el pueblo | `P.mapa.pasos`; `hace.aduana` `in`; efecto `parado` 8; `contesta` corta el trato si la mandan a atacarlo |
| 10 | Peaje | `paso` ve quién entró (si la barcaza está anclada, por `mudoA`); `P.cobra(rival, yo, F.precio / 10)` |
| 11 | No toma pueblos; tapa el vacío | `toma` 0; `seQueda: false`; efecto `parado` 4 |
| 12 | Se arreglan en un puerto | `cura` |

### 10.11 Los pueblos, facción por facción

Los minutos de FACCIONES.md, pasados a segundos: 30 por minuto es `da: 0.5` (hoy, 0,3).

| | Vacío (`toma`) | Ajeno sin guardia a 24 m (`toma`) | `seQueda` | `da` |
|---|---|---|---|---|
| EFE | tres montes crecidos a menos de 30 m | no | `false` | 0 |
| ASC | un robot prendido, 15 s | no | `true` | 0; suma 3 en `cupo` |
| FCU | comprado, 10 s | el Agente con la válvula cerrada, 20 s, y 300 más | `false` | 0,5 |
| ZJP | uno a pie, 15 s | no | `true` | 0,5 |
| NRE | legión acampada a 24 m, 15 s | la misma, 40 s | `false` | 0 |
| ZAL | ocho obreros, 15 s | no | `false` | 0,5 |
| NAS | luz quieta, 20 s, sin nadie armado del otro | no | `false` | 0,5 |
| SHD | agua, 15 s | no | `false` | 0,5; seco, `parado` 1 |
| APF | uno hablando, 20 s | dos hablando, 40 s | `false` | 0,5 |
| HSN | 0 | 0 | `false` | 0 |

### 10.12 Lo que no entra limpio

Los ganchos que usa cada una están programados y probados con reglas de mentira. **Las reglas de las diez, no**: ninguna está escrita. Esto es lo que va a costar o quedó sin cerrar:

1. **La computadora supone una sola base** (`B`, `plaza`, `enCasa`, `suCentro`, `estratega.js`:89-139). Para la Federación `ia.gesto` no alcanza: hay que pasarla a «la casa propia más cercana». No entra en la Vuelta 0.
2. **El general vive de los pueblos** (:356-424). Alta Mar no los toma: con `trato` y `gesto` juega, pero mal. Pide otra vara en `grueso`.
3. **El Imperio y el Reino Celeste no se pueden ver bien en gris** hasta tener lo suyo en `vista/propio`: con cajas se prueba la regla, no la lectura.
4. **La barra de `aire` de `bar` y `arp`** la decide su hoja, y cambia una prueba.
5. **Los cinco pasos del mapa** (`mapa.js`:273) no están exactamente donde dice la hoja de Alta Mar: el salar está en (0, −126), la estación en (0, 132) y el del medio en (0, 4); los del norte y el sur dependen del cauce y de la vía. **Valen los del mapa.** Las vueltas de papel de la hoja hay que rehacerlas.
6. **La legión que gira y las seis que no caben** en la puerta del Cuartel: salen todas o ninguna, y la cola espera. Con la puerta llena puede trabarse; se mira cuando llegue.
7. **El `golpe` no entra en el daño prometido**: contra una legión plantada, algunos tiros se van a creer de más. Es puntería, no daño.
8. **La W cambia de dueño** sólo en este modo. El que viene del juego público aprieta W para agrupar y dispara el verbo: hay que decirlo al empezar.
9. **`P.suelo`** y la red del Directorio son 44.100 lugares cada una en la huella de cada minuto y en la copia. Medido con los 44.100 puestos: la huella pasa de 0,1–0,2 ms a 0,7–1,0 ms (una por minuto); en la copia, de 3 a 5 ms con o sin, no se nota.
10. Lados, cuerpos y vidas marcados «a ojo».
11. **La marca del núcleo cambia** con cualquier toque a `src/nucleo`, y `repetir.js` no deja seguir ni mirar una partida de otra marca. Al publicar la Vuelta 0, las guardadas de antes quedan así, como en cada cambio del núcleo. Es lo único que la persona del juego público podría notar.
12. **La computadora no entra por dos lados** (8.2) ni lleva a curar a otro lado que un Centro o un pueblo.
13. **`ia.manera` con `obr` corto**: si pide menos obreros que los que hacen falta para la etapa, ahora pasa con los que pide. Pero también tiene un tope por lugares donde trabajar: la que cierra muchos campos con `baja` −1 puede quedarse sin crecer. Se mira con cada hoja.
14. **Un aviso o un nombre** de los once tipos sale todavía con el de la tabla, no con el de la facción: es de C.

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
| 12 | **Dos lados** | ley común, `m.puntas = 2` contra la de hoy: 50 % o más en 40 partidas, 20 de cada lado. Y que entre por dos lados de verdad en más de la mitad de los asaltos: si no, no se midió nada | *(B)* |
| 13 | **Nombres afuera** | cambiar todos los textos de una facción no cambia la huella ni `tools/marca.mjs` | *(C)* |
| 14 | **El juego público** | `todas.mjs` entera, `pantalla.cjs` con `--partida --marco --repetir --facciones` (**sin `--dedos`**), y `clic.cjs`. Además: sin `?propio=1` no existe `.verbo`, la lista de teclas es la de la base letra por letra, la W hace un grupo, la barra de toma de un pueblo se ve, y **un texto con `cab.propio` se rechaza como de otra versión** | Con el código de ahora: `todas.mjs`, las 28 bien; `pantalla.cjs`, 135 bien y 0 mal; `clic.cjs`, bien; el armado, 8,27 MB de 9. Lo de «además», *(C)* |
| 15 | **El modo escondido** | con `?propio=1` y una facción de mentira, a 1280×720, 1920×1080 y 2560×1440: las tres formas con el mouse y con su tecla, **con gente elegida y sin nadie elegido**, el fantasma igual a lo que después pasa, la tregua, los malos momentos de los dos lados (tres a la vez), el gris de los once tipos, y ninguna letra que pise a otra | *(C)* |

**La primera vez, en otra carpeta:** `rts/` no arranca sola. `src/nucleo/mapa.js`:1 usa el ruido de `shooter/`, que tiene que estar **al lado** (`ganchos/base/` no lo trae: hay que ponerle un enlace `shooter`). Recién ahí, `node pruebas/propio/viejas.mjs --saca CARPETA todas` puede sacar huellas de esa carpeta.

### Las pruebas de una facción

`pruebas/propio/ley.mjs` es **el mismo archivo para todas** y no nombra a ninguna: corre con la de mentira, con la común y con todo lo que haya en `LEYES`. `node pruebas/propio/ley.mjs EFE`, sólo ésa. Además de lo de arriba, mira en cada una las reglas de la parte 7 desde afuera, paso a paso y con partidas de quince minutos: que en la tregua nadie pierda vida ni caiga ni se tome un pueblo; que a nadie le aparezca ni construya nada adentro de la casa del otro; que ninguna orden se lleve a una unidad que recibió un tiro hace menos de 7 s; que cada mal momento se avise a los dos; que lo que guarda en `P.propio` se pueda guardar; que ninguna caja quede bajo cero; que las cuentas de refugiados, subidos y lugares en los campos cierren.

El que escribe `N propio/XXX.js` hace tres cosas:
1. suma su renglón en `N propio/index.js`;
2. deja `pruebas/propio/XXX.mjs` con lo que es sólo de ella, y ahí adentro `export const ejemplos = (P, b, azar) => [{ v, ids, … }]`: órdenes que alguna vez tienen que salir bien. `ley.mjs` manda al voleo, y sin eso un verbo difícil no sale nunca: **falla si alguno de sus verbos no se cumplió ni una vez**;
3. corre `ley.mjs XXX`, y `viejas.mjs todas` si tocó algo más que su archivo.

**Pruebas de antes que cambiaron, y por qué:** `siempre.mjs`:7 (entra en las carpetas de adentro de `src/nucleo`), `edificios.mjs` (el Depósito al lado de un campo agotado ahora entra: la regla cambió a propósito), `todas.mjs` (suma las tres de `propio/`). Ninguna otra: si alguna falla, está mal el código y no la prueba.

---

## 12. Qué dijo la crítica, y dónde quedó

Lo que encontró el que leyó la primera versión de este texto. Todo era cierto, salvo donde dice.

**Rompía**

| | Qué | Dónde quedó |
|---|---|---|
| 1 | `desarma` marcaba `propio` en el último evento, que después de `cayo` podía ser otro | `mata(…, propio)` lo pone al crearlo: 2.3 |
| 2 | La base no arranca si no tiene `shooter/` al lado (`mapa.js`:1 usa su ruido) | 11, primer paso |
| 3 | El modo de la W se cerraba solo sin nada elegido | 9.3 *(C)*, y en la prueba 15 |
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
| 24 | Entrar por dos lados se peleaba con el centro del grupo | 8.2 *(B)* |
| 25 | El pueblo desalojado se podía tomar | 6.3 |
| 26 | Crear o sacar gente cambia la lista mientras se recorre | 4.1 |
| 27 | «Salen todos o ninguno» no tenía con qué | `P.creaTodos` |
| 28 | Los otros verbos no tenían tecla | 9.1 y 9.3 *(C)* |
| 29 | Había cosas pensadas para los dedos | se sacaron todas: el juego es sólo para PC |

**Detalles**

| | Qué | Dónde quedó |
|---|---|---|
| 30 | El monte salía con el rastrojo de la Huerta | 6.4 *(C)* |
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
