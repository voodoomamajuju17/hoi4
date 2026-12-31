# Magallanes desde arriba: cómo está armado

RTS para el navegador, separado del shooter. **De `../shooter` se lee, nunca se escribe**: sus módulos puros se importan si están limpios, y sus modelos se convierten a una versión liviana propia que queda en `rts/public/`.

Capas, de abajo hacia arriba. Una capa no importa a la de arriba.

| Carpeta | Qué es | Regla |
|---|---|---|
| `src/nucleo/` | La partida: mapa, caminos, unidades, armas, edificios, obreros, economía, pueblos, computadoras | Sin three, sin DOM, sin `Math.random` ni reloj, y sin las cuentas que cada navegador hace distinto (`cuentas.js`): corre en node y repite igual con la misma semilla, acá y en cualquier lado. `propio/`: las reglas de cada facción, escondidas por ahora |
| `src/vista/` | Dibujo y sonido | Lee el núcleo, no lo cambia |
| `src/mando/` | Mouse, teclado, paneles, radar, guía, consejos y final | Convierte lo que hace la persona en órdenes al núcleo |
| `src/facciones/` | Las diez: un archivo por facción (nombres, colores, escudo, timbre, frases) y `index.js`, la única lista | Sin three ni DOM. Fuera de ahí nadie nombra una facción para decidir algo |
| `src/main.js` | Junta todo y lleva el reloj | |
| `src/surtido.js` | Trae modelos, edificios y sonidos de las facciones en juego y suelta los de las que se van | |
| `src/despliegue.js`, `src/vidriera.js` | Por dónde se empieza a mirar, dónde arranca cada ejército del arenero y la base en marcha de atrás del inicio | Usan el núcleo; las pruebas también |
| `pruebas/` | De node (`todas.mjs`), del juego terminado en Chromium (`pantalla.cjs`) y de la vista y el sonido por separado, también en Chromium (`efectos/*.cjs`) | Ver `README.md` |
| `tools/` | Empaquetado, conversión de modelos, las cuentas del núcleo y leer una partida que alguien pegó | |

Medidas en metros y segundos. El suelo es el plano `x, z`; la altura es `y`. Ángulos en radianes, `giro` 0 mira hacia **+z** y crece hacia **+x** (`dx = sin(giro)`, `dz = cos(giro)`). Bando 0 es el jugador, 1 el rival, 2 nadie (sólo pueblos). Nombres, comentarios y textos en castellano; textos de pantalla en rioplatense, cortos.

## Dos maneras de jugar

| `P.modo` | Qué es |
|---|---|
| `'base'` | **La partida.** Los dos desde cero e iguales: un Centro, los obreros y la caja de las tablas, y cinco pueblos de nadie. Es lo primero que ofrece el inicio. Hay que llamar a `P.arranca()` |
| `'arenero'` | «Pelea suelta»: tropa contra tropa, sin base. Lo usa también la prueba de rendimiento |

Todavía no entran: superarma, niebla, convoy, capitales, bonus, fortaleza ni antiaérea del territorio. Las reglas y sus porqués están en `plan/`.

## Números

`src/nucleo/tablas.js` **manda**: los números de balance se cambian ahí (`plan/simulador/` quedó con las reglas de la primera versión y ya no se copia). Las cuentas que hay atrás de la cosecha (cuánto entra por minuto, qué alcanza y qué no, en cuánto se paga cada cosa) están en `plan/ECONOMIA.md`: si se toca un número, se vuelven a medir. Para probar una variante sin tocarla, `globalThis.AJ = { 'JUNTA.ritmo': .7 }` antes de importar el núcleo. Todo lo demás sale de ahí o de `src/nucleo/datos.js` (cuerpos, proyectiles, tamaños en celdas y los arreglos `F`). **Ningún número de balance se escribe a mano en otro lado, ni en un texto de pantalla.**

Costos `$`: `{ c, h, l }` = comida, chatarra, litio. `REC = ['c','h','l']`.

`TIPOS` (el índice es `P.tipo`): `fus at exp tan art nav obr bes` (0 a 7, unidades) y después los edificios `centro vivienda huerta deposito cuartel fabrica arsenal pista nido canon pueblo` (8 a 18); al final de la lista van los de una sola facción y los que vinieron después: `aer` (unidad), `anti` y `barricada`. `UNIDADES = 8`: de ahí para arriba es edificio (`F.edif[t]`). `COSA[clave]` junta las dos tablas. `LADO[clave]`: lado en celdas de `CELDA` = 3 m.

| | centro | vivienda | huerta | deposito | cuartel | fabrica | arsenal | pista | nido | canon | pueblo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Lado (celdas) | 6 | 3 | 4 | 3 | 4 | 5 | 4 | 5 | 2 | 2 | 4 |

`PULSO` (`datos.js`) multiplica el daño de todas las armas; las tablas ya están pensadas para pocas unidades y va en 1. Un duelo de tanques dura de 12 a 20 s y ocho contra ocho, de 30 a 60: lo mide `pruebas/contras.mjs`. Si algún día no da, se corrige ahí y no en las tablas.

## Mapa (`nucleo/mapa.js`)

```js
export function estepa(semilla = 1) => {
  nombre, medio,                    // el campo va de -medio a +medio en x y en z (estepa: 315)
  alto(x, z),                       // altura del suelo; pura, vale en cualquier punto
  bases: [{x, z}, {x, z}],          // bando 0 y bando 1
  celda: 3, n,                      // grilla de n × n celdas; celda (i, j) = fila j (z), columna i (x), índice j*n+i; centro x = -medio + (i+.5)*celda
  paso: Uint8Array(n*n),            // 0 libre, 1 sólo a pie, 2 cerrado
  arboles: [{x, z, tipo, esc, giro}], rocas: [{x, z, tipo, esc, giro}], casas: [{x, z, giro, tipo, ancho, largo, alto}],
  caminos: [[{x, z}, ...]], trigo: [{x, z, ancho, largo, giro}],
  llano(x, z),                      // ¿es de los llanos donde se construye? Ahí la vista no pone nada que un edificio tenga que pisar
  campos: [{ x, z, k: 'c'|'h'|'l', q, lug, r, clase: 'trigal'|'fierros'|'veta'|'ruinas', sitio }],   // q y lug salen de CAMPOS y JUNTA
  pueblos: [{ x, z, da: 'c'|'h'|'l', n }],
}
```

Los campos y los pueblos van en espejo (x, -x). `sitio`: `'casa0' 'casa1' 'lado0' 'lado1' 'norte' 'sur' 'ruinas'`. Los cinco pueblos, en orden: La granja y El puesto (uno al lado de cada base), El salar (norte), La estación (sur) y Las ruinas (medio). Un vehículo cruza de un lado al otro por cualquiera de los tres del medio, o más lejos por el vado o por el paso a nivel; a pie se cruza por donde sea.

### Los otros mapas, y el agua

`nucleo/mapas.js` es la lista (`MAPAS`, `arma(nombre, semilla)`). El campo se elige en el inicio, como cualquier otra opción (`hud.op.mapa`, que se recuerda), y `?mapa=estrecho` manda al cargar; sin nada, la Estepa. Cómo se cambia sin recargar, en «Cambiar de campo», más abajo. Cada mapa es un archivo en `nucleo/mapas/` que devuelve lo mismo que `estepa`, y uno con costa trae además:

```js
clave: 'estrecho',                  // la Estepa no la trae; va en la cabeza de la repetición como `cual`
fondo(x, z),                        // el suelo de verdad, también abajo del agua. alto() es dónde se para algo: arriba del agua, el nivel
agua: { nivel, orilla(x, z),        // metros a la orilla: positivo en el agua, negativo en tierra
  hondo: Uint8Array(n*n),           // 0 tierra · 1 agua donde no entra ningún barco · 2 entran los chicos · 3 entran todos
  flota: Uint8Array(n*n),           // 1 donde la gente va a flote: toda el agua, menos las piedras y los cascos hundidos
  cruce: 4,                         // cuánto más caro que la tierra es cruzarla (Los Canales dirá 1)
  fondeaderos: [{x, z}, {x, z}],    // dónde arrancan los barcos que ya vienen con la batalla
  campos }                          // lo que se junta en el mar: { x, z, k, q, r, clase, sitio: 'mar' }. No están en `campos`: en la partida son `P.mares`
```

Las celdas de agua van con `paso` 2, así que la tierra no necesita saber nada. `nucleo/agua/red.js` arma con `hondo` la red de los barcos, que es otro `Nav`. **Todo lo del agua pregunta por `mapa.agua`**: en un mapa seco no corre ni se dibuja nada. La vista son `campo/agua.js` (el mar), `campo/playa.js` (arena y barranca, adentro del sombreador del suelo), `campo/costa.js` (faro, muelle, botes, barcos hundidos) y `mando/radarmar.js`. `nucleo/agua/orilla.js` contesta qué queda del otro lado: `cabe` y `ayudar` dicen `'agua'` o `'isla'` (en palabras, en `razones.js`), y al que lo mandan a atacar algo que no alcanza se arrima, avisa `'nohaypaso'` y espera. `vista/fx/salpica.js` envuelve las capas de Efectos: lo que nace de tierra o polvo sobre el agua sale de espuma, y no queda quemado. La prueba es `pruebas/agua.mjs`; con `--medidas` cuenta las distancias. El plan entero, en `plan/AGUA.md`.

La computadora sabe a qué pueblos no se llega a pie (`islas`, en `estratega.js`; vacío en un mapa seco): no manda para ahí al grueso y prueba con dos o tres Naves (`vuelan`). Eso vale hasta que termina su Astillero: desde ahí cruza (más abajo, «La computadora en el mar»). Tampoco va a pie a curarse ahí ni a socorrerlo, ni le deja guardia o le pide defensas; las leyes que mandan gente por su cuenta miran lo mismo (`E.islas`, en `propio/FCU.js` y `propio/ZJP.js`). En la pantalla, lo que dice cómo se toma un pueblo, la guía y los consejos preguntan con `enIsla`: al que quedó en una isla no mandan a nadie a pie.

### Barcos, cruzar y pescar (etapa 2 del agua)

Sólo con `mapa.agua`. En un mapa seco `P.anf` y `P.mar` son `null`, `P.mares` está vacío, el Astillero y el Pesquero no existen (`et: 9` con `mar: 1` en `tablas.js`: la etapa vale sólo donde hay agua) y la huella es la de siempre. La prueba es `pruebas/mar.mjs` (`--medidas` cuenta; `--partes a,b` corre algunas).

**Tres redes.** `P.nav`, la tierra de siempre (el agua cerrada). `P.anf` (`agua/cruce.js`), la misma con el agua abierta: `moja` dice dónde se va a flote, ese paso cuesta `agua.cruce` veces el de tierra, no se entra ni se sale en diagonal y `ve` no corta camino por la orilla; ahí tierra e islas son una sola zona. `P.mar` (`agua/red.js`), la de los barcos: clase 0 los chicos, 1 los grandes. **`P.red(i)` dice por cuál anda cada uno**: el barco por `P.mar`, la gente y los vehículos por `P.anf` si su bando ya sabe cruzar y por `P.nav` si no. `F.red[tipo]` es `A_PIE`, `VEHICULO`, `BARCO` o `AIRE`; `F.cr[tipo]`, su clase en esa red; `F.surco[tipo]`, en cuál de los campos de una orden va (`o.campo`: 0 a pie, 1 vehículo, 3 y 4 barcos; `o.cruza` dice si los de tierra se pidieron en `P.anf`). `F.clase` sigue siendo el cuerpo (cómo dobla, cuánto ocupa). Las tres redes comparten el cupo de celdas por paso (`CUPO`, y nunca menos de `CUPO_MAR` cada una de las del agua). `P.pisa(clase, celda)` es «acá se para uno de tierra»: en seco, la tierra grande; con agua, también las islas.

**El permiso.** `P.cruza[b]` pasa a 1 cuando el bando termina su primer Astillero (`aprende`, evento `{ q: 'cruza', bando }`) y no se pierde. Sin permiso todo es como en la etapa 1 (`agua/orilla.js`), y el aviso `'nohaypaso'` trae `astillero: true` si ahí se llega cruzando: es el «Para cruzar hace falta un Astillero».

**A flote.** `P.flota[i]` es 1 mientras pisa agua (evento `{ q: 'flota', id, si }` al entrar y al salir) y `P.bote[i]` cuenta los pasos que le quedan quieto, inflando el gomón o dejándolo (`MAR.sube` segundos de cada lado). `flotan(P)` corre en todos los pasos, después de las leyes: a flote `freno` es `MAR.lento / v` (todos a 4 m/s) y `mudo` es 1 (no tira); con leyes respeta al que su ley frenó del todo, y a los barcos les deja los dos en su neutro: la ley no los frena ni los calla. Recibe la mitad (`aguante`, en `combate.js`), no se frena con el blanco a tiro ni esquiva ni empuja (`marcha.js`: `aFlote`, `esquiva`, `par`), y el que queda sin orden sale por la orilla más cercana (`orillaDe`). El que no tiene orden no se mete al agua a perseguir, y a lo que está en el agua se le tira desde la orilla (`enAgua`, `otraTierra`). El que está en seco y no va para el agua no se cae adentro: lo sostiene la orilla (`pared`, en `marcha.js`). Para la fuerza (`fuerza`, `P.pesa`, `P.armado`): los barcos no cuentan nunca; lo que va a flote no cuenta en ningún lugar y sí en el total, que es con lo que la computadora decide rendirse. Para tomar un pueblo no cuentan ni unos ni otros (`tomaPor`), y el que rinde un barco queda vacío (`dana`, con el tipo del que tiró).

**El Astillero** (`F.muelle`, `F.alMar`). Va entero en tierra, con `MAR.frente` celdas de agua navegable a `MAR.orilla` celdas o menos de un costado (`enLaOrilla`; si no, `cabe` dice `'orilla'`). Bota los barcos en su `atraque` (la celda navegable más cercana), recibe la pesca, guarda pesqueros, arregla al barco propio quieto a `MAR.cerca` o menos (`MAR.arregla` por segundo, con la misma espera que la cura) y tira sólo a lo que está en el agua.

**El Pesquero y los campos de mar** (`agua/pesca.js`, `F.pesca`, `F.tope`). `P.mares[j]` es `{ x, z, k, q, max, r, clase, sitio: 'mar', lug, g, quien[], dicho }`: `q` lo que queda, `g` cuántos lo trabajan. Del Pesquero: `P.oficio` 6 (`PESCA`) o 7 (`GUARDADO`, adentro del Astillero, con `fuera` en 1), `P.marDe[i]` (en qué campo, o -1), `P.fase` (0 va, 1 pesca, 2 lleva), `P.carga` y `P.cargaDe` como el obrero. Sale del Astillero pescando solo; descarga en el Astillero propio o en el pueblo propio con agua navegable a `MAR.atraca` o menos (el faro) que le quede más cerca, por `P.entra` y con el evento `'descarga'` de siempre (lo pescado queda además por recurso en `eco[b].pescado`, que nace con la primera descarga y no entra en la huella: es para el cartel del final); se guarda solo si le pegan o tiene tropa enemiga enfrente; si el campo se agota avisa `'agotado'` (con `k` y `mar: j`, sin `campo`) y sigue en otro; sin dónde dejar, espera cargado. No ocupa lugar y hay hasta `tope` (cuatro). Cualquier orden de tropa lo saca de la pesca; `atacar`, `juntar`, `construir` y `ayudar` no lo toman.

**Órdenes y motivos nuevos.** `{ q: 'pescar', ids, campo? }` (`campo`: índice en `P.mares`; sin él, el mejor) contesta `'nada'` (no hay pesqueros en `ids`, mapa seco o campo agotado), `'sinmuelle'` (no hay dónde descargar) u `'ocupado'`. `construir` con `tipo: 'astillero'` contesta además `'orilla'`; `producir` con `k: 'pesq'`, `'topemar'`. Con leyes `pescar` pasa por `manda` como las demás (`LLEVAN`, en `propio/reglas.js`), y en la cinta va corta (`LLEVA`, en `repeticion.js`).

**Cómo se ve.** Todo lo que flota lo dibuja `vista/barcos.js` (`Barcos`, que crea `Unidades` sólo en un mapa con agua y llama `Edificios` en cada cuadro): el Pesquero (cabecea, se tizna, muestra lo que lleva, saca la red y se va a pique), el gomón de la gente y el pontón de los vehículos (se inflan en lo que el núcleo los tiene quietos, `MAR.sube`) y los campos de mar, que se achican con `q / max`. No suma dibujos: son piezas de la malla de los edificios (`edificios.pieza`). Los modelos (Astillero con un remate por facción, que cada una trae en su archivo de `tools/edificios` como `REMATE`; muelle, pesquero, gomón, pontón, cardumen, rezagos, salina, boya) salen de `tools/edificios/mar.mjs` a `public/campo/mar.json` con `node tools/edificios/convertir.mjs mar --sin-pinturas`, y bajan aparte y sólo con agua (`modelosedi.js`, `conMar`). Un barco nuevo: su plano ahí, y anotarlo en `CASCO` (`barcos.js`) y en `CUERPO` (`efectos.js`); `pruebas/efectos/mar.mjs` falla si un barco del núcleo no tiene casco. La estela es una marca del suelo (`MARCA.estela`, en `fx/capas.js`; la deja `efectos.js`), y el chapuzón, una receta de sonido que se fabrica sólo con agua. Si `mar.json` no llega a bajar, el Astillero y el Pesquero salen en caja gris (`vista/propio/gris.js`; sin leyes, `Unidades.cajas`).

**Lo que decidió cada ley** (lo más simple que no rompe la suya; ver `plan/AGUA.md`, parte 12): el Astillero y el Pesquero los tienen todas por `COMUN.cosa`, al precio de cada una; la pesca entra por la `caja` de la ley. Comuna: el robot apagado no se mueve, tampoco para cruzar, y el que se apaga a flote queda a flote. Unión: el auto cruza como cualquier vehículo y a flote no compra (`alLado`). Reino Celeste y Shogunato: nada propio.

**La computadora en el mar** (`agua/flota.js`: es `Estratega.mar`, y existe sólo con `mapa.agua`; sus perillas son `QUIERE`, por nivel, `CRUZA` y `PESCAR`, y cada una se pisa desde `m`). No tiene plata aparte: va por las listas de la base y manda con `P.orden`. `base` pone el Astillero en la caleta (`sitio`) desde `m.mar0` y encarga los pesqueros; `pesca` los manda al campo que más rinde (el naufragio y la salmuera cuando se acaba lo de casa, y contra el faro propio, que es muelle), los saca del que los corrieron y los reparte por lo que falta; `suma` los cuenta como manos en `lugares`. Con el permiso de cruzar `islas` se vacía (`Estratega.mira`: las leyes que la leen dejan de saltearse el faro) y lo que queda es `lejanas`: cada pueblo del otro lado del agua con su isla, la `playa` donde se junta el que va y dónde `baja`. Ahí va una partida y no el grueso (`alFaro`); `cruce`, que `lleva` llama por cada grupo que va a uno de ésos, lo junta en la playa y lo deja cruzar sólo si vale `CRUZA.pide` veces lo que hay parado enfrente (`pide`, que cuenta toda la isla; `Estratega.hayQue` da lo mismo de más para cualquier lugar de una isla, con `caro`), nunca con el enemigo en casa, y si no da lo veda un rato, cada vez más largo (`no`, `fallos`, `vuelta`). El grueso cruza nada más que por el quinto pueblo o en el apuro. El grupo que arma una ley por su cuenta (los contratados de la Unión) se junta y cruza con la cuenta de su ley. La guardia (`guarda`) y el Nido del faro, sólo si el otro puede llegar (`vienen`: sabe cruzar o tiene naves). `seco` corre a tierra toda orden de caminar que termine en el agua. `m.mar = 0` es la que ignora el agua, para medir: `node tools/cruces.mjs COMUN COMUN+mar=0 --mapa estrecho --siempre`. Lo cuida `pruebas/flota.mjs`; los guiones para mirarla jugar, en `plan/simulador/agua/compu`. La flota armada, abajo.

### La flota (etapas 3 a 5 del agua)

**Tres tipos más, al final de `TIPOS`:** `esc`, `sub` y `cru`, iguales para las diez y sin nada de las leyes encima (`BARCO` en `F.red`). Salen del Astillero (`SACA`), ocupan lugar, se arreglan quietos al lado de uno, y no toman pueblos: el que rinden queda de nadie. El Crucero usa la red de los grandes (`F.cr`), la que no entra en los bajos. Armas nuevas en `tablas.js`: `cubierta` (Escolta), `torpedo` y el blindaje `casco`. `desdeElAgua` (`agua/orilla.js`) contesta si un barco llega a tirarle a algo de tierra y desde dónde; al que no, el tablero le dice por qué. A quién apuntan solos: a lo que está en el agua primero, y a tierra sólo con un arma que ahí haga algo. La rueda (Escolta, Submarino, Crucero) y lo que le hace la playa están en `pruebas/rueda.mjs`; que ninguno llegue al Centro del arranque, en `pruebas/mar.mjs`.

**Estar escondido** (`nucleo/escondite.js`) es una regla de todos y no del Submarino: `ESCONDE[tipo] = { ven: { tipo: metros }, todos, tira, queda }`, en `tablas.js`. Sumar otro, unidad o edificio, es un renglón ahí. `P.oculto[i]` en 1 es que el otro no lo ve, y arrastra `P.visto[i] = 0`, que en todo el núcleo ya quería decir «ni se elige ni se le tira». Todo el que dibuje, elija, suene o piense pregunta `seLoVe(P, quien, i)`; con `quien` en -1 (mirar, o una repetición) se ve todo. El tablero lo pregunta por `seleccion.ve(i)`, que usa `seleccion.ojo`; `efectos` y `sonido` tienen el suyo. Cada tiro prueba la suerte `tira` con `P.azar`. Al cambiar sale `{ q: 'avista', id, bando, si }`. Mientras no haya nacido ninguno (`P.escondidos` en 0) no corre nada, no gasta azar y no entra en la huella: por eso la Estepa no se movió. `pruebas/escondite.mjs`.

**Cómo se ven.** Un casco por tipo, hecho por código en `tools/edificios/flota.mjs` y convertido a `mar.json` junto con lo demás del agua; el color es el del bando. Van por `barcos.js`, como el Pesquero, así que no suman dibujos: torres que siguen a `P.torre`, el plato de la Escolta que da vueltas, el Submarino que baja (`HONDO`) y al que el dueño ve a medias (`ve`, en `edificios._pon`: de a puntitos, sin ordenar nada por transparencia), y el que se hunde, de costado o de proa. El torpedo es un bicho de `barcos.js` y su hilo de espuma, de `efectos.js`; al que no vio quién lo tiró se le muestran los últimos `ASOMA` metros. Cada tramo de estela se pisa con el de al lado (`PISA`, en `fx/capas.js`) para que en las curvas no se vean los cortes.

**La computadora** (`agua/armada.js`, `Flota.armada`; perillas en `ARMADA` y, por nivel, `flota`, `flota0`, `escolta` y `crucero` de `QUIERE`). Es un grupo aparte del ejército: no está en `E.ej`, no suma para asaltos ni para rendirse. Sólo cuenta los barcos que ve o vio hace poco (`mira`). `compra` va con lo de la guerra: contra el que no anda en el agua, ninguna Escolta; una si pesca o cruza; más si se arma; un Submarino por Crucero que vea; Cruceros a castigar la costa si en tierra no va perdiendo; y nada si el otro ya tiene cuatro pueblos o el mar está perdido (`perdio`: Nido, Artillería y Naves). `tarea` elige una cosa por vez: volverse, cuidar lo propio, los que cruzan, ir adelante de los suyos, la flota del otro, la costa, los pesqueros del otro, taparle el campo donde pesca, y esperar. `m.flota = 0` pesca y no se arma: `node tools/cruces.mjs COMUN COMUN+flota=0 --mapa estrecho --siempre`. `tools/cruces.mjs` anota además el primer choque en el mar y cuánto gana el que lo pierde.

## Núcleo (`nucleo/partida.js`)

```js
export const DT = 1/20, MAX = 1024;
const P = new Partida({ mapa, semilla, bandos: [{ fac: 'EFE' }, { fac: 'ASC' }], modo: 'base' });   // sin `modo`, arenero. `propio: 1`, con las leyes de cada facción: ver «Las leyes»
P.arranca()                                       // sólo en base: Centros, obreros, pueblos y caja
P.computadora(bando, { nivel, manera })           // lo maneja la máquina: nucleo/estratega.js en base, nucleo/ia.js en el arenero
P.crea(bando, 'tan', x, z, giro) => id            // o -1 si no hay lugar. Con un edificio, lo pone terminado y sin mirar las reglas: para pruebas y escenas
P.orden(bando, {...}) => true | false             // si es false, P.no dice por qué
P.paso()                                          // avanza DT
P.t, P.n                                          // segundos y pasos
P.fin                                             // null | { gana: 0 | 1 | -1, por }. -1: los dos a la vez. `por`, sólo en base: 'centro' | 'pueblos' | 'rinde'
P.seRinde(bando)                                  // la persona se retira
```

`estratega.js` se engancha solo al importarlo (`Partida.Estratega = ...`), para que el núcleo no dependa de él: `main.js` lo importa. Una clase con `new (P, bando, { nivel, manera })` y `paso()` sirve en su lugar.

**Por unidad**, en arreglos de largo `MAX` con `id` como índice; `P.tope` es el mayor id usado + 1:
`vivo` (0/1), `bando`, `tipo`, `x`, `z`, `px`, `pz` (paso anterior, para interpolar), `giro`, `pgiro`, `torre`, `ptorre` (ángulo absoluto de la torreta; en infantería, hacia dónde apunta), `vel` (m/s de verdad en este paso), `hp`, `hpMax`, `cd` (segundos para volver a tirar), `blanco` (id o -1), `estado` (0 quieta, 1 anda, 2 pelea), `galon` (0-2), `ord`, `gen` (cambia cuando el id se vuelve a usar). La altura de vuelo de las aéreas la pone la vista.

`P.lista[b]` y `P.cuantas[b]` son sólo unidades, obreros incluidos; `P.tropa[b]`, cuántas de esas pelean; `P.edis[b]` (0, 1 y 2), los edificios vivos.

Qué hace cada orden cuando hay enemigos:

| `ord` | Orden | Con el enemigo |
|---|---|---|
| 0 | nada (o parada, o ya llegó) | Se defiende y persigue hasta 12 m más allá de su alcance. Si le pegan a uno propio a menos de 70 m, va a ayudar hasta 110 m, y después vuelve a su lugar. El que tiene menos de media vida no va, y el que acaba de llegar de un `mover` tampoco sigue la pelea que dejó |
| 1 | mover | La infantería no se distrae; el vehículo tira andando |
| 2 | atacar | Va por ese blanco hasta que cae |
| 3 | avanzar | Pelea con lo que se cruza y sigue |
| 4 | guardia | Tira a lo que entra en su alcance y no se mueve |

`parar` no es un estado: frena, vacía la cola y deja a la unidad en 0. El número 5 (`PARAR`) existe sólo como pedido.

El que persigue y no llega a tirar porque los propios le tapan el paso se abre hacia el costado con menos gente (`flanco` y `persigue`, en `nucleo/marcha.js`): así el frente se ensancha solo. Los caminos de `nav.js` cambian en plena partida: un edificio cierra sus celdas y al caer las devuelve.

### Edificios

Un edificio es una unidad más, quieta y con `F.clase` 3: mismo `id` y mismos arreglos.

- `P.obra[id]`: 0 a 1, cuánto lleva levantado; 1 = terminado. Un obrero solo tarda `EDI[k].t` segundos y cada uno más suma `OBRA.ayuda`. Sin terminar no hace nada, se puede romper y su vida crece con la obra.
- Van alineados a la grilla, sin girar. `P.ajusta(tipo, x, z)` => `{ x, z }` ya acomodado. Ocupan `LADO × LADO` celdas, que quedan cerradas al paso (la Huerta no: se pisa). La distancia a un edificio se mide a su pared: `P.alBorde(id, x, z)`. `P.enPunto(x, z)` => el que hay ahí, o -1.
- `P.cabe(bando, tipo, x, z)` => `''` si va, o por qué no: `'lejos' 'terreno' 'agua' 'isla' 'orilla' 'ocupado' 'campo' 'tapa' 'tope'`, `'maximo'` (ya tiene `CENTROS.tope` Centros), `'sincampo'` (un Depósito sin ningún campo a menos de `JUNTA.baja`; uno del mapa vale aunque esté agotado, que ahí al lado puede ir una Huerta, y la computadora igual no los pone donde no queda nada), `'aparte'` (un Depósito a menos de `JUNTA.aparte` de otro propio), `'sindescarga'` (una Huerta sin un Centro ni un Depósito propio, aunque esté en obra, a menos de `JUNTA.baja`), o `'nada'` si eso no se construye. Se construye a menos de `ALCE.centro` de un Centro propio terminado o de `ALCE.pueblo` de un pueblo propio; siempre queda una celda libre alrededor; no se tapa un campo ni se encierra un lugar grande (menos de 60 celdas, sí: es la esquina entre dos edificios). A la tropa propia que está en el medio se le pide que se corra; la enemiga lo impide.
- Defensas: hasta `DEFENSAS.casa` en la base y `DEFENSAS.pueblo` al lado de cada pueblo, y sólo cerca de lo propio (`lejosCasa`, `lejosPueblo`): no se arrima un Cañón a la base del otro. Son `nido`, `canon` y `anti`, la torre que tira sólo al aire (`F.soloAire`).
- `P.cola[id]`: lo que está haciendo, `[{ k, t, T, $, va }]` (`t` segundos hechos de `T`), hasta `COLA`. Se paga al encargar y al cancelar vuelve todo. Si no hay cupo, lo primero de la cola espera; salvo el primer obrero del que se quedó sin ninguno, que sale igual. Al terminar la Producción en serie, los tanques que esperaban en alguna cola pasan al precio y al tiempo nuevos y vuelve la diferencia. Si el edificio cae, lo que estaba en marcha se pierde y lo que no había empezado vuelve a la caja.
- `P.reune[id]`: `null` o `{ x, z, campo }`, a dónde va lo que sale. El del Centro arranca apuntando al trigal de casa.
- `P.gente[id]`: obreros adentro de un Centro (hasta `REFUGIO.caben`) o de un Depósito (`REFUGIO.depo`). Cada uno lo hace pegar `REFUGIO.tira` más: el Depósito también tira. `P.toma[id]` (0 a 1) y `P.tomaDe[id]` (bando): cuánto lleva la toma de un pueblo vacío.

### Órdenes

Todo pasa por `P.orden(bando, {...})`, igual para la persona y para las computadoras. De la tropa: `{ q, ids, x, z, blanco, cola }` con `q` `'mover' 'atacar' 'avanzar' 'parar' 'guardia' 'dispersar'`; `cola: true` la suma al final (Mayús). A los que no le hacen nada al blanco (un tanque contra una nave), `'atacar'` los manda avanzando peleando hasta ahí. Valen también para obreros, que dejan lo que estaban haciendo. De la base (`nucleo/ordenes.js`):

| `q` | Qué lleva | Qué hace |
|---|---|---|
| `'juntar'` | `ids, campo` (índice en `P.campos`), `cola` | Esos obreros trabajan ahí. Si está lleno, van al más cercano del mismo recurso. Sin dónde descargar cerca es `'lejos'`, salvo con `cola` y si alguno de ellos ya tiene encargado el Depósito o el Centro que va a servirle |
| `'construir'` | `ids, tipo, x, z, x2, z2, cola` | Paga, pone los cimientos y esos obreros van a levantarlo. `x2, z2`: hacia dónde mira, si tiene arco; sin eso, a la casa del otro. Con `cola`, después de la obra o la marcha en que estén; al que junta lo saca ya mismo |
| `'ayudar'` | `ids, blanco, cola` | Esos obreros terminan de levantar o reparan un edificio propio. Reparar sin nada de chatarra se rechaza con `'h'`. Al que acaban de golpear no se lo repara hasta que pasan `calma(tipo)` segundos sin otro golpe (`REPARAR`): la orden vale igual y esperan al lado. El Centro espera más y va más lento |
| `'producir'` | `edif, k` | Encarga `k`: una unidad, `'etapa'`, `'herr'`, `'armas'` o `'serie'`. Sin `edif`, en el más desocupado |
| `'cancelar'` | `edif, n` | Saca el lugar `n` de la cola. Si el edificio está sin terminar, lo desarma y devuelve lo pagado, menos la parte que le hayan roto |
| `'reunion'` | `edif, x, z, campo` | Cambia el punto de reunión |
| `'trueque'` | `de, a` | Cambia `TRUEQUE.da` de uno por `TRUEQUE.recibe` de otro. Pide un Centro |
| `'campana'` | `si` | `true`: todos los obreros al Centro o al Depósito que tengan más cerca. `false`: vuelven a lo suyo. Al que se le da una orden con la campana sonando, sale y la cumple |
| `'demoler'` | `edif` | Lo tira abajo. No devuelve nada. El último Centro no se puede |
| `'ocupar'` | `ids, blanco, cola` | Los de a pie entran a ese lugar hasta llenarlo; los demás y las máquinas se arriman. Se rechaza con `'deotro'`, `'lleno'` o `'apie'` (no hay nadie de a pie) |
| `'salir'` | `edif, blanco` | Sale ése, o todos sin `blanco`. Sin nadie adentro, `'vacio'` |
| `'girar'` | `edif, x, z` | Lo que tira para un solo lado pasa a mirar hacia ese punto: `OCUPA.gira` segundos sin tirar (`P.vira[id]`) |
| `'barricada'` | `ids, x, z, x2, z2, cola` | Los tramos que entren en esa línea y alcance a pagar, mirando a la izquierda del que va de la primera punta a la segunda. `planea` (`cobijo.js`) dice antes cuáles van y cuánto salen |
| `'mejorar'` | `ids` | De ésos, los Antitanques que alcance a pagar se vuelven Antiaéreos: `P.muda[id]` son los segundos que faltan, quieto y sin tirar. Es el mismo `id`, con la misma parte de vida y el mismo grado (evento `muda`) |

`P.puede(bando, o)` => `''` o por qué no se puede dar esa orden ahora: `'etapa' 'c' 'h' 'l' 'cupo' 'cola' 'ya' 'unico' 'maximo' 'nada'`, las del agua (`'topemar' 'sinmuelle'`) o lo que diga `cabe`. No cambia nada: la pantalla lo usa para apagar botones y explicar (`mando/razones.js` tiene la frase de cada una). `P.cuesta(bando, clave)` => `{ c, h, l }` y `P.tarda(bando, clave)` => segundos, de una unidad, un edificio, `'etapa'` o una mejora, con los descuentos puestos.

### A cubierto (`nucleo/cobijo.js`)

La gente armada de a pie, quieta, recibe menos de los tiros directos si está en un lugar que cubre. **`cubre(P, e, x0, z0, arma)` es la única que dice cuánto, con qué y de dónde**: `{ k, que, de }`; sin lugar, si está a cubierto de algún lado. Recorre `FUENTES` y vale lo que más cubre: lo que venga después (un monte, una trinchera, un escudo) se agrega ahí. No cubre a menos de `COBIJO.cerca` metros ni de lo que explota. Los números, `COBIJO` y `BARRICADA`, en `tablas.js`; de dónde salen, en `plan/DEFENSA.md`.

- **Natural.** `mapa.cobijo` = `{ v: Uint8Array(n*n), muros }`, armado una vez por mapa con lo que ya está dibujado (montes, rocas, casas) y 22 muros rotos e hileras de piedras que se suman cerca de las bases y los pueblos. Todo en espejo exacto: una celda cubre sólo si cubre también la de enfrente. No cierran el paso. Donde se construye, deja de cubrir. Los dibuja `Edificios`, también en el arenero.
- **Al cubierto hay que arrimársele**: de más lejos que `COBIJO.lejos` no se le puede tirar (`alcanza`), salvo con lo que explota o desde un edificio. Y él, sin orden, no sale a buscar a nadie (`espera`). El que avanza tirando y tiene un puesto a mano desde donde llega, tira desde ahí (`arrimado`). Mandados a un lugar que cubre, `formacion.js` reparte primero los puestos cubiertos (`puesto`).
- **La barricada** (`F.linea`) va girada (`P.giro`), no ocupa celdas y no está en `P.edis` sino en `P.vallas[b]`: por eso no cuenta como defensa, no da dónde construir, no salva de perder y no traba ningún camino. La pone `clava`. Cubre a los que están pegados atrás, de lo que viene de enfrente. Cada cuatro pasos `cruzan` mira qué vehículos ajenos la pisan: los pesados la aplastan y a los livianos los frena (`P.traba`). Si se construye encima, se levanta sola.

### Ocupar y apuntar (`nucleo/ocupa.js`)

Las dos reglas son de cualquier construcción que lo diga en su renglón de `tablas.js`, no de una lista: así se enganchan las de las facciones.

- **Ocupar.** `entran` es cuántos caben. Con `suyo`, cada uno tira lo que lleva, desde una ventana; con `desde`, tira el arma de la construcción si hay por lo menos ésos adentro, y tanto más seguido cuantos más sean (`ritmo`); con las dos cosas, los que sobran tiran lo suyo (`asomados`); con `zanja`, no se entra: se está encima y tapa de cualquier lado (es otra de las `FUENTES` de `cobijo.js`). El que entra queda subido (`P.sube`, lo mismo que en una máquina): `P.oficio` 5, `P.tarea` el lugar, fuera del campo, sin recibir tiros ni curarse. Al romperse la construcción salen con media vida (`OCUPA.sale`). Lo explosivo le pega `OCUPA.art` a lo que tenga gente (`recargo`). `P.suben[id]`, cuántos hay; `adentroDe(P, id)`, quiénes; `libres`, cuántos faltan; `pueden(P, b, ids)`, de ésos, los que podrían entrar.
- **Apuntar.** `arco`, en grados: `P.mira[id]` es hacia dónde y `enArco(P, id, dx, dz)` dice si algo cae adentro. Hoy lo tienen el Cañón, el Búnker y la Nave caída; sin `arco`, tira para todos lados.
- **Los lugares del mapa** (`F.lugar`; `LUGARES`) son `casona`, `bunker`, `trinchera`, `caida` y `fortin`. Dónde van lo dice `nucleo/lugares.js` a mano, un lado y su espejo, y `mapa.lugares` los trae ya puestos. Viven en `P.sitios`, no en `P.edis`: por eso no son una casa, no dejan construir al lado ni cuentan como defensa. `P.bando` es 2 mientras no hay nadie y pasa a ser el del que entra. Rotos, no están más. Los arregla un obrero mientras son suyos.
- **La computadora** los usa desde `nucleo/guarnicion.js`: `G` dice por nivel cuántos lugares, qué parte de la tropa y cuándo sacarla; `GUSTA`, cuánto le sirve cada uno. `estratega.js` la llama en pocos lugares. Con lo que ocupó el otro hace lo mismo que con una defensa: lo cuenta (`conLugares`, `amenaza`) y le pone la Artillería.
- **Apagado** da el juego de antes, huella por huella: `AJ = { 'OCUPA.si': 0, 'EDI.canon.ran': 47, 'EDI.canon.arco': 0 }`.

### Obreros

`F.clase` 0, sin arma. `P.oficio` (0 sin trabajo, 1 junta, 2 levanta o repara, 3 adentro de un Centro o de un Depósito), `P.fase` (en oficio 1: 0 va, 1 junta, 2 lleva), `P.campoDe_[id]` (índice o -1), `P.carga` (cuánto lleva), `P.cargaDe` (0 c, 1 h, 2 l), `P.tarea` (id del edificio o -1). El que está adentro no se dibuja, no se elige, no choca y no le pegan.

- Van y vienen con un campo de flujo por lugar de descarga y por campo, que se guardan y se comparten. Trabajando pasan a través de los propios: una fila no se puede trabar nunca. Cada campo tiene sus lugares contados (`lug`) y cada obrero el suyo (`puestos`, en `obreros.js`: filas curvas del lado de donde se descarga), y deja la carga en la parte de la pared que le queda enfrente. Con treinta por base juntan lo que da la cuenta: lo mide `pruebas/obreros.mjs`.
- Un explorador que pasea no los espanta, y una nave sola tampoco: corren cuando hay a menos de `REFUGIO.susto` metros un grupo que vale más de `REFUGIO.grupo` (las naves cuentan `REFUGIO.nave` de lo que valen, porque a la gente casi no le hacen nada), cuando le acaban de pegar a ese obrero, o cuando un edificio ajeno con cañón llega hasta ahí; salvo que haya tropa propia que alcance (`MIEDO`, en `datos.js`). Van al Centro o al Depósito más cercano con lugar y vuelven solos cuando se despeja; si su campo sigue tomado, se mudan a otro. Un obrero al que la persona le da una orden cerca del enemigo la cumple.
- El que termina una obra sigue con la próxima de su cola; si no hay, un Depósito o un Centro lo deja juntando al lado, una Huerta lo deja trabajándola, y lo demás lo devuelve a lo que hacía antes.
- Cuando su campo se agota busca otro igual que ya tenga dónde descargar; si no hay, queda sin trabajo y se avisa.

`P.campos[j]`: lo del mapa más `max`, `g` (obreros trabajando), `baja` ([id, id]: dónde descarga cada bando, o -1), `mal` ([0/1, 0/1]: tomado por el enemigo) y `huerta` (id del edificio, o -1). Una Huerta agrega el suyo y lo saca al caer (`q` 0). Los índices no cambian nunca. Lo que rinde un campo por segundo y por obrero es `JUNTA.ritmo * c.rinde`.

**La Huerta se gasta.** Da `JUNTA.siembra` y se resiembra sola por `JUNTA.resiembra` de chatarra (evento `siembra`). Si no alcanza queda seca (`c.seca` 1, aviso `resembrar` una vez) y rinde `JUNTA.rastrojo` de lo normal, sin acabarse, hasta que haya: nadie se queda sin comida por no tener chatarra.

**Nadie se queda sin salida** (`SOCORRO`, una vez por segundo en `socorre`): con un Centro en pie, al que no tiene ningún obrero ni en la cola le entra comida de a poco hasta que alcanza para uno; y al que no tiene ningún campo donde juntar, chatarra hasta que alcanza para una Huerta. Ni uno más.

`P.pueblos`: ids de los cinco, en el orden del mapa. `P.mejorCampo(bando, x, z, k)` => índice del mejor lugar para juntar `k` (o cualquiera, con `null`), o -1.

### La cuenta de cada bando

`P.eco[b]` = `{ r: {c,h,l}, et: 1..4, mej: {herr, armas, serie}, pob, cupo, techo (hasta dónde puede llegar el cupo: `POB`, y `CENTROS.techo` más con el segundo Centro), siembras (cuántas Huertas resembró), juntado: {c,h,l}, entra: {c,h,l} (por minuto, medido en los últimos 60 s), dom (segundos seguidos con los cinco pueblos), campana, hechas: {}, perdidas: {}, roto (valor), historia: [{ t, juntado (los tres sumados), obreros, tropa, valor, et, pueblos }] cada 10 s }`. `P.fuerza(bando, x, z, r)`: lo que vale su tropa cerca de un lugar, o toda.

### Eventos

`P.eventos`: lista que `main.js` vacía en cada cuadro, después de pasársela a la vista y al mando.

- De siempre: `{q:'tiro', de, a, x0, z0, x1, z1, arma}` · `{q:'muere', id, tipo, bando, x, z, giro, por}` (también edificios; con `propio`, lo tiró su dueño) · `{q:'galon', id}` · `{q:'aviso', bando, clase, x, z}`.
- De la base: `{q:'cimientos' | 'levantado', id, tipo, bando, x, z}` · `{q:'sale', id, edif, tipo, bando}` · `{q:'etapa', bando, et}` · `{q:'mejora', bando, k, nivel}` · `{q:'descarga', id, k, n, x, z, bando}` · `{q:'pueblo', id, antes, bando, x, z}` · `{q:'siembra', id, bando, x, z}` (la Huerta `id` se volvió a sembrar) · `{q:'golpea', id, x, z}` (un martillazo o un palazo, a lo sumo uno por segundo por obrero) · `{q:'muda', id, bando}` (un Antitanque terminó de volverse Antiaéreo).
- De los lugares: `{q:'ocupa' | 'desocupa', id, tipo, bando, x, z}`, cuando entra el primero y cuando sale el último (`bando`, el que se fue). Rotos, `muere`.
- `visto` en un `aviso` lo pone `main.js` si el lugar está en pantalla: entonces «Atacan a tu tropa» sólo hace el destello del radar.
- Clases de `aviso`: `'atacan' 'perdida' 'llega' 'nohaypaso'`; `'base'` (le pegan a un edificio), `'obreros'`, `'cupo'`, `'agotado'` (`k`, y `campo` o, si era de mar, `mar`), `'sintrabajo'`, `'resembrar'` (`id`: la Huerta que se quedó sin chatarra para la siembra), `'pueblosabren'` (a los dos, a los `PUEBLO.abre` segundos: antes, los pueblos vacíos no se pueden tomar) y `'dominio'` (`de`: bando, `falta`: segundos, `corta`: se cortó; sale al empezar, a la mitad, a los cuatro quintos y a los nueve décimos de `DOMINIO.aguante`, y al cortarse).

Otras consultas: `P.cerca(x, z, r, bando = -1)` => ids de unidades; `P.ruta(id)` => puntos que faltan (para dibujarlos); `P.huella()` => número que cambia con cualquier diferencia de estado.

### Las leyes (`nucleo/propio/`)

Lo que cambia de una facción a otra. **Escondido:** corre sólo con `new Partida({ …, modo: 'base', propio: 1 })`, que prende `P.conLey`; en la página, sólo si se la abre con `?propio=1` (ver «Lo propio de cada facción», en Mando). Sin eso el juego es el de siempre, número por número: lo cuida `pruebas/propio/viejas.mjs`, que compara la huella de cada minuto de 37 partidas con las de antes.

Una ley es un objeto congelado, sin estado, con lo que el núcleo pregunta: qué tiene y cuánto sale (`cosa`), qué hace cada edificio (`sale`), cuánta gente entra (`cupo`), dónde se construye (`donde`), dónde se descarga (`baja`), cómo toma un pueblo (`toma`), qué hace con una orden de siempre (`contesta`, que sólo mira; cuando la orden salió, se lo cuenta `hecho`)… Lo que ella recuerda vive en `P.propio[b]`, el cuaderno que devuelve `anota` al empezar. `comun.js` es la de todos y hace lo de siempre; una facción copia ésa y cambia lo suyo. `reglas.js` tiene lo que vale para las diez en ese modo (los dos minutos y medio sin tiros, el círculo de casa) y limpia las órdenes propias, `{ q: 'propio', v, … }`. `ventajas.js` tiene, en una tabla, lo que cada una de las diez hace mejor (`ley.ventaja`, que leen el nacer, el tiro, el paso, el grado y la ley común); todavía no la lleva puesta ninguna ley de las que se juegan, y se mide con `+solo=1` en `tools/cruces.mjs`. `index.js` y esa tabla son los únicos lugares del núcleo donde se escribe una sigla. En `index.js` están el Reino Celeste (`NAS`), el Shogunato (`ZJP`), la Comuna (`ASC`) y la Unión (`FCU`), y las otras seis juegan con la común. Las cuatro son de cuando a cada una le faltaba algo, y eso se les saca: **a ninguna le falta nada, y cada una suma su ventaja, su poder y su unidad única**. El diseño que manda es `plan/facciones/FACCIONES.md`, con una hoja por facción en `plan/facciones/hojas/`.

El núcleo no pregunta qué tipo es cada cosa sino qué hace: `F.edif`, `F.casa`, `F.baja`, `F.pisa`, `F.campo`, `F.caben`, `F.alce`. Después de `pueblo`, en `TIPOS`, hay once que son de una sola facción (`et: 9`): en el juego de siempre no aparecen. Con el diseño de hoy se usan cinco; los que se suman, y los ganchos que faltan, en `CONTRATO.md`, parte 19.

Qué recibe, qué contesta y qué puede tocar cada función está en el contrato (`plan/facciones/CONTRATO.md`), y lo que se midió de cada una, con qué números, en `plan/facciones/EQUILIBRIO.md`. Las pruebas de una ley son las mismas para todas: `pruebas/propio/ley.mjs`. Cómo la juega la computadora, y cómo le juegan en contra, también lo dice la ley: ver «Con las leyes», en las dos computadoras.

### Las cuentas (`nucleo/cuentas.js`)

`Math.sin`, `cos`, `atan2`, `exp`, `hypot`, `pow` y `**` pueden dar la última cifra distinta en otro navegador, y con una cifra distinta a los pocos minutos es otra partida. En `src/nucleo` se usan las de `cuentas.js`, con los mismos nombres (`Cuentas.sin(a)`, y `Cuentas.cuad(a)` por `a ** 2`): están hechas con sumas, productos, divisiones y `Math.sqrt`, que son iguales en todos lados. No frenan el paso.

No hay que acordarse: se escribe con `Math` como siempre y después `node tools/cuentas.mjs [carpeta]` cambia lo que haga falta y agrega el import; volver a pasarlo no hace nada. `pruebas/cuentas.mjs` falla si queda alguna, también en lo que el núcleo trae de afuera. **Si se junta con un núcleo tocado en otra copia, se junta primero y se pasa la herramienta después**; no hace falta resolver a mano esas líneas.

### Grabar y repetir (`nucleo/repeticion.js`)

No se guarda lo que pasó sino lo que mandó la persona: con la misma semilla y las mismas órdenes en el mismo paso, sale la misma partida. La computadora no se graba, se vuelve a calcular.

```js
const c = new Cinta(P, cab)                 // con la partida recién armada y la computadora puesta, antes del primer paso. Anota sola: pisa P.orden, P.paso y P.seRinde en ESA partida; el núcleo no se entera
c.texto()                                   // la partida hasta ahora, en letras y números. Se va escribiendo mientras se juega: tarda milésimas, y sirve al cerrar la página
c.para() ; c.alTerminar = () => {}          // hasta acá · terminó
lee(texto) => { cab, n, fin, huella, huellas, hitos, ordenes: [{ n, b, o }] }   // o un error con `que`: 'nada' 'formato' 'cortado' ({ hay, van }) 'roto'. lee(texto, true): sólo el principio, para una lista
const V = new Repite(datos, { mapa, planta, mojones })   // V.P es una partida como cualquiera, que no acepta órdenes de afuera
V.avanza(n, sigue) ; V.acerca(n)            // para adelante, mientras `sigue()` diga que sí · se pone lo más cerca que puede antes de `n`: si devuelve true, V.P es otra y hay que volver a armar lo que la dibuja
V.desvio                                    // null, o en qué paso dejó de dar lo mismo y por qué: { n, por: 'huella' | 'orden' | 'arranque' }
V.recorta() ; V.suelta()                    // deja sólo lo que se sabe que pasó · la suelta para seguir jugándola: new Cinta(P, null, datos, V.testigo, V.bravos)
```

- `cab`: `{ semilla, bandos, nivel, modo, mapa, marca, cuando, ejercito, tamano }`. `nace(cab)` arma la partida **en el mismo orden que `empieza` en `main.js`**: si se cambia uno, se cambia el otro.
- **Una orden se acomoda antes de cumplirse** (`acomoda`): el lugar a un cuarto de metro, sin ids repetidos ni muertos, sin lo que esa orden no usa. Así lo que se cumplió y lo que se escribe son lo mismo.
- Lo que el núcleo reparte solo (`atacar` una nave con todos: los tanques van avanzando) se anota una vez, como la mandó la persona. Lo que hace solo, como sembrar de nuevo una Huerta, no se anota.
- Si se agrega una orden, o un campo a una que ya está, **no hay que tocar nada**: va en palabras y ocupa un poco más. Para que ocupe poco se la suma a `LLEVA`.
- Cada minuto (`MINUTO` pasos) va la huella: 16 bits por minuto y la entera al final. Aparte van los `hitos` que se marcan en la línea de tiempo: etapas, pueblos, Centros caídos y peleas grandes (`PELEA`).
- `mojones`: copias enteras del estado, una por minuto y después más ralas, para volver atrás sin empezar de cero. `copia` recorre todo lo que cuelga de `P`; comparte lo del mapa y los arreglos grandes que no cambiaron. **Nada que cambie durante la partida puede vivir afuera de `P`**: ni en el módulo, ni en el mapa, ni en una función guardada.
- El texto: `MAG`, el formato (`FORMATO`), cuántas letras siguen y las letras, con un control de 32 bits. Sólo letras y números, que en un chat no se vuelven otra cosa; se lee aunque venga cortado en renglones, citado o con algo alrededor. Lo comprime un codificador propio (`Caja`) que aprende qué orden viene después de cuál: unas 5 a 6 letras por orden, la mitad de lo que ocupa con el del navegador, y contesta en el acto.

**La marca.** Una partida sólo vale con las reglas con que se jugó. `tools/marca.mjs` saca ocho letras de todo lo que decide una partida (el núcleo, el despliegue y lo que traen de afuera) ya achicado, así que un comentario no la cambia y un número sí; el armado la deja en `__MARCA__` y va en cada partida. Si no coincide, no se muestra. `repeticion.js` queda afuera: tiene su propio número.

**El texto es de cualquiera.** El control dice que llegó como lo escribieron, no quién lo escribió. `lee` no deja pasar lo que no pudo salir de una partida (facciones que no son una palabra corta, duraciones o ejércitos imposibles, órdenes después del final: `cuerda` y `sana`), `conoce` (`mando/relato.js`) rechaza la gente y los niveles que este juego no tiene, y en la pantalla nada de lo que trae va como HTML. Una orden que hace fallar al núcleo vale como una que no se puede cumplir. Si se agregan niveles más allá del 9 o ejércitos de más de 512, hay que correr esos topes. `TOPE` (en `repeticion.js`) dice cuántas órdenes, y cuántos elegidos en una sola y en todas, puede traer un texto: lo que se repite casi no ocupa, y unas mil letras podían pedir más memoria de la que hay.

**Las cuentas del final** (`cinta.cuentas`, `repite.cuentas`) se toman en el paso en que termina, porque el campo sigue ardiendo atrás del cartel: así dicen lo mismo jugándola, mirándola a ×8 o a los saltos. Las bajas de cada uno se cuentan en el núcleo, no en la pantalla, que en un salto no ve nada.

### Las dos computadoras

`nucleo/estratega.js` juega la partida y `nucleo/ia.js` el arenero. Las dos mandan con `P.orden` y no hacen trampa: ni plata, ni tiempos, ni nada que la persona no pueda hacer. Los niveles (`NIVELES`, en cada una) sólo cambian cuánto atiende y qué tan bien piensa. En la partida, además, cada vez toca otro general: `MANERA` tiene las cuatro maneras de jugar (`normal`, `apurar`, `crecer`, `tecno`) y cada uno es la normal corrida hacia alguna. Las horas y las cantidades de `MANERA` (cuántos obreros antes de cada etapa, cuándo el segundo Centro y las Herramientas) están afinadas con la cosecha de `tablas.js`: si cambia una, se vuelve a medir la otra. En el arenero, Difícil lleva los tanques detrás de la infantería (`RODEO.escolta`), porque el antitanque llega más lejos que el tanque.

Lo que distingue a un general está todo en `caracter()`: cada cosa que sabe hacer tiene su número en `this.m`, y con ese número se apaga o se mide (`P.ias[k].m.corta = 1e9`). Los que más cambian entre niveles: `toma` (a cuántos pueblos vacíos manda apenas se abren: Fácil 0, Normal uno o dos según el general, Difícil los cinco; de a uno a los de su lado y de a dos a los que están más allá de `lejos`), `obr`, `otro` (cuántos obreros más con el segundo Centro, en cada etapa) y `tropa` (cuánto crece y cuánta tropa se permite; Fácil tiene tope), `corta` (cada cuánto sale a molestar lo suelto del otro aunque no tenga la mayoría de los pueblos; Fácil no sale), `quinto` (con cuatro pueblos va por el que falta y después aguanta la cuenta; sólo Difícil), `espera` (en cada etapa, hasta cuántos segundos guarda para algo que todavía no alcanza en vez de gastar en otra cosa: el Normal guarda más hasta Villa y menos desde Ciudad), `flaco` y `vuelve` (con qué parte de la tropa del otro se junta en casa y con cuánta más vuelve a salir), `corre` y `firme` (cuándo se va de una pelea a campo abierto que pierde, y cuándo de una base que está asaltando), `salva` (cuándo manda a curar) y `armas0` (con cuánta tropa empieza el Armamento). Sólo el Fácil tiene `visita` y `visita0` (cada cuánto sale con dos o tres, tenga la tropa que tenga, y desde cuándo), `cansa` (desde cuándo repone cada vez menos) y `cierra` (desde cuándo va por los cinco pueblos, para que la partida no quede sin terminar).

Lo que viene a molestar no la para. Hasta `MOLESTA` (uno solo, a lo sumo dos) la base sigue construyendo y repartiendo gente, y ni los refuerzos ni el grueso se quedan en casa por eso; al que corre más que el grupo y es poco no se lo persigue (`encima`). Las naves se cuentan aparte (`aire`, `alarma.aire`): se quedan los justos de los que tiran para arriba (`general`, `arriba`) y el resto sigue en lo suyo.

**Con las leyes** de cada facción (`P.conLey`) es la misma computadora y no sabe ninguna sigla. Qué tiene, qué sale de dónde y cuánto vale se lo pregunta a su ley (`cosa`, `sale`, `pesa`), y hay diez enganches más. De la suya: `ia.manera` (qué quiere en cada etapa), `ia.gesto` (su verbo, una vez por segundo y por `P.orden`; se apaga con `computadora(b, { gesto: 0 })`), `ia.sirve` (qué pueblos se puede quedar), `ia.aparte` (quién ya tiene trabajo y no es tropa del general), `ia.ordena` (a quién no se le dice esa orden), `ia.base` (cuándo puede ir a la base del otro), `ia.lugares` (qué cuida afuera además de sus pueblos) e `ia.guarda` (cuánto de la caja no se gasta, porque es para pagar un verbo). De la del otro: `flanco` (por dónde le duele) y `trato` (cómo conviene jugarle: `puntas`, `abierto`, `congente`, `esperaHasta`, `noEntrar`, `estorba`, `sale`, lo que tienen encima y se esquiva caminando, `deja`, cuántos parar en cada pueblo, y `manda`, a quién correr ya y con cuántos), que queda en `E.tr`. Con la ley común los diez dicen que nada.

**A cubierto, la computadora** (`CUBRE`, por nivel): planta en un lugar que cubra a la tropa que espera o defiende (`abrigo`, `cubrete`), pone barricadas en su acceso y en un pueblo cuando le sobra, vuelve Antiaéreos a los que hagan falta recién cuando ve Naves, y si las sigue viendo levanta una torre. Al salir a atacar no usa nada de eso: va con `avanzar`.

**Entrar por dos lados** (`dosLados`, `cuidaPunta`; los números, en `DOS`). Sólo si `trato.puntas` es 2, o si se lo fuerza con `m.puntas` para medir: en el juego de siempre no existe. El grueso va junto hasta cerca de algo cuidado, ahí se junta y recién entonces se parte en dos de valor parecido: los tanques y la artillería con la primera, lo ligero con la segunda, que es un grupo aparte de nombre `'punta'` (`E.punta`). Se esperan en dos lugares con 105 a 150 grados entre medio y salen de manera que lleguen a la vez. La segunda no decide nada sola. Si a una la agarran en el camino, la otra le cae de costado al que la agarró; si no llega, si el grueso huye o cambia de blanco, vuelven a ser uno. Con poca gente, o para sitiar con artillería, no se parte. `E.hizo` lleva la cuenta. **Marchar abierto** (`trato.abierto`, `filas`): en tres filas a 26 m, hasta que hay con quién pelear.

`node tools/cruces.mjs A B` mide un cruce: computadora contra computadora, cada una con la ley que se le diga, la misma semilla de los dos lados. Dice cuánto gana cada una con su error, por qué, cuánto dura y qué hizo cada una con su verbo. Se corta y se sigue, y no mezcla partidas jugadas con reglas distintas. `node pruebas/propio/amague.mjs XXX` mide si a la computadora de esa facción la engañan tres exploradores que sólo se asoman a su casa; con `--sin`, las mismas partidas sin ellos. No va en `todas.mjs`: tarda un cuarto de hora.

Cómo juega la partida entera lo cuida `pruebas/estratega.mjs`; lo que decide el general con la tropa (retirarse, contestar a las naves, no salir a correr a uno solo, ir de a dos a los pueblos del medio), `pruebas/general.mjs`; entrar por dos lados y marchar abierto, `pruebas/propio/puntas.mjs`; y que dos computadoras se pasen cinco minutos sin nadie clavado ni una cuenta que no cierre, `pruebas/siempre.mjs`.

La computadora se va sola de dos maneras. `RINDE` (en `tablas.js`, lo revisa `economia.js`): aplastada, desde los 16:00. Y `P.seRinde`, que decide ella: pasada la hora `m.harta` (entre los 25:00 y los 30:00), si durante `m.aguante` segundos tuvo a lo sumo un pueblo, menos de tres cuartos de la tropa del otro y a lo sumo dos obreros más que él; `m.porfia` segundos después de esa hora, los obreros dejan de contar. Las dos sortean cuánto aguantan, así no pasa siempre a la misma hora. Ninguna de las dos corre mientras el otro tiene en marcha la cuenta de los cinco pueblos (`P.eco[o].dom`): esa partida termina por los pueblos o sigue.

## Vista

```js
// vista/motor.js — render liviano propio: WebGLRenderer + una sombra ajustada a lo visible + luz de día. Sin prepaso ni posproceso caro.
new Motor(canvas, { calidad: 'baja'|'media'|'alta' }) => { escena, camara, renderer, sol, U, cuadro(), tamano(), medida: {dibujos, triangulos, ms, fps}, calidad(c), nivel, nacio, suelta() }
sugiere() => 'baja' | 'media'   // la calidad para la primera vez, por el nombre de la placa: integradas y dibujo por programa, baja
// vista/camara.js
new Camara(motor, mapa) => { foco:{x,z}, dist, giro, mueve(dx,dz), acerca(f, px, py), va(x,z,{ya,dist}), actualiza(dt), suelo(px, py) => {x,y,z}|null, pantalla(x,y,z) => {x,y,z}, vista() => 4 esquinas en el suelo }
// vista/terreno.js
new Terreno(motor, mapa) ; .actualiza(t, camara) ; .voltea(x, z, radio, dx, dz) ; .despeja(x, z, lado) ; .levanta()   // `despeja` saca matas y árboles de donde se construye; `levanta` deja el campo como al principio
// vista/campos.js — trigales, fierros, vetas y ruinas, que se van gastando a la vista
new Campos(motor, P, mapa, { modelos }) ; .actualiza(dt, camara) ; .suelta()
// vista/edificios.js — edificios, pueblos y obras en marcha; el estado dañado, el derrumbe y los escombros: new Edificios(motor, modelosEdi, P, mapa, yo)
// vista/etapas.js — lo que se le suma al Centro con cada etapa (mástiles y reflectores en las esquinas), armado en el momento y adentro de la misma malla
await ModelosEdi.traer(['EFE','ASC'], alProgresar)      // las que haya en juego; `.prestados` dice qué edificios van con los de otra
new Edificios(motor, modelosEdi, P, mapa) ; .actualiza(alfa, dt, camara) ; .evento(e) ; .boca(id, vec3) ; .alto(id) ; .fantasma(null | { tipo, bando, x, z, no } | { tipo: 'barricada', bando, L }) ; .suelta()   // fantasma: el que se está por poner, con sus celdas en verde o rojo; `no` es lo que dijo cabe()
// vista/unidades.js
await Modelos.traer(['EFE','ASC'], alProgresar) ; new Unidades(motor, modelos, P, mapa, { edificios }) ; .actualiza(alfa, dt, camara)   // alfa: 0-1 entre el paso anterior y el actual
unidades.altura(id) ; unidades.alto(id) ; unidades.boca(id, vec3)   // para efectos y barras
unidades.alHundir = (x, z) => {}   // un vehículo pisó un resto y lo hundió antes de tiempo; Efectos lo usa para apagarle el humo
unidades.alCaer = (x, z) => {}     // una nave derribada tocó el suelo
// vista/efectos.js
new Efectos(motor, P, unidades, mapa, { edificios, bando }) ; .evento(e) ; .actualiza(dt, camara) ; .apaga(x, z)
// vista/marcas.js — aros y marcos de selección, barras de vida, de obra y de producción, puntos de reunión, tomas, alcances, destino de las órdenes, caja
new Marcas(motor, P, unidades, mapa, { edificios }) ; .actualiza(alfa, seleccion, sobre) ; .orden(q, x, z, blanco) ; .campo(j) ; .ubica(null | { tipo, x, z, no, bando } | { tipo: 'barricada', L, no }) ; .abrigo(null | { x, z, v })   // abrigo: marca el lugar que cubre, bajo el cursor
// vista/sonido.js
new Sonido({ facs }) ; .facciones(facs) ; .arranca() (desde un clic) ; .evento(e, camara) ; .ui(nombre) ; .no(razon) ; .aviso(clase) ; .volumen(v) ; .pausa(si)
```

`Terreno` se crea antes que `Campos`: deja en `motor.U` las texturas del suelo que los campos vuelven a usar. En el arenero los campos también se dibujan, porque fierros, vetas y ruinas cortan el paso a los vehículos, y `Edificios` se arma igual, por los muros rotos y las piedras.

**Todo lo repetido va en mallas instanciadas** que se arman una vez por partida y se sueltan con ella; `main.js` arma lo nuevo antes de soltar lo viejo, así los sombreadores quedan compilados.

**Cambiar la calidad.** `motor.calidad(c)` cambia en el momento la sombra, los reflejos, la resolución y la cantidad de humo (`motor.nivel`). El antialias y las texturas del campo quedan como al crear el motor (`motor.nacio`): si no coinciden, `main.js` arma motor, cámara y terreno nuevos, con otro canvas, al empezar la próxima partida (`remonta`). Por eso nadie debe guardarse el canvas ni el motor entre partidas; desde la consola, `arenero.motor` siempre es el actual.

**Cambiar de campo.** El mapa no se lee una sola vez: `campo(k)`, en `main.js`, lo cambia sin recargar la página. Es el mismo camino que la calidad (`remonta(calidad, otro)`): se arma el mapa nuevo y, con otro canvas, motor, cámara y terreno nuevos, así que del campo anterior no queda nada, ni el agua ni la costa ni lo que tenía la placa; después va la base de atrás del inicio, que en un campo con mar se corre hasta que la costa asome (`alMar`, en `vidriera.js`). Mientras tanto queda a la vista la última imagen del campo que se va (`quieta`: un lienzo plano encima, que se saca cuando el nuevo ya dibujó) y el renglón del inicio dice «Preparando…». Los pedidos van en fila detrás de la carga (`lista`, que `empieza` y las partidas guardadas esperan), y cada uno mira qué se quiere cuando le toca. Lo piden el inicio (`alMapa`) y `repetir.js`: «Seguir» y «Ver» abren cada partida en su campo (`cab.cual`; la que no lo dice es de la Estepa) y dejan marcado ése. Con una partida a la vista no hay botón que lo pida; si llega igual (`arenero.campo`, por la consola), `muda` la desarma en el acto, antes de armar el otro. Los nombres y el renglón que dice qué es cada uno están en `mando/mapas.js` (`LUGAR`): **mientras El Estrecho no tenga barcos, su renglón lo dice**, y el día que los tenga se cambia ahí. Lo mira `pruebas/pantalla-mapa.cjs`.

**Soltar un motor.** three le deja a cada geometría, material y textura que dibuja un aviso de `dispose`, y ese aviso agarra al renderer entero. Los modelos viven más que un motor, así que cada cambio de calidad dejaba en la memoria un renderer viejo con su contexto; con el cambio de campo eso pasaría a cada rato. `Motor` anota quién se enganchó mientras él dibujaba (`_anota`, con referencias flojas) y `suelta()` los desengancha. La prueba cuenta, con la basura ya juntada, que quede un solo renderer y un solo contexto. Por lo mismo, al cambiar de campo `hud.olvida()` suelta el mapa, la cámara y el motor que el tablero guardaba de la última partida.

**Sombra de las unidades.** Cada modelo trae dos mallas (cerca y lejos). Al cargarlo se arma una tercera, sólo para la sombra, juntando vértices (`agrupa` en `modelos.js`): va en el mismo índice que la de lejos, y `Unidades` corre el `drawRange` en la pasada de sombra. En baja, la infantería no tira sombra propia: le queda la mancha del suelo.

**Color.** Hay dos, y no se mezclan. Lo que dice **de quién es** (aros, barras, tomas, trazadoras, bengalas, radar, pueblos —los de arriba y los del campo, con su bandera y sus techos—, gráficos del final) va por dueño: lo tuyo verde y lo del otro rojo, juegues con quien juegues. Sale todo de `vista/fx/bandos.js` (`deQuien`, `marcaDe`); escribir esos colores en otro archivo de la vista es un error que `pruebas/efectos/vista.mjs` busca. El de la **facción** queda en uniformes, techos, banderas y escudos: cada una el suyo (`color`, en su archivo). Como uno de cada doce varones no separa rojo de verde, lo ajeno lleva siempre otra señal: filo claro en barras, radar y pueblos, aro cortado en el campo, línea cortada en los gráficos. El obrero lleva en cada facción su propio sombrero, siempre de un color que se despegue del trigo.

**El suelo** es lo que más pantalla ocupa y se dibuja último, así no se pinta lo que otra cosa tapa. Tiene dos versiones del mismo dibujo: una corta, para donde sólo hay pasto y tierra, y la entera; `esLlano` (`campo/suelo.js`) dice cuál alcanza en cada pedazo. La sombra se lee de una textura de profundidad con la comparación hecha por la placa.

**El sonido** se fabrica en el navegador al construir `Sonido`, mientras ya se juega. `Horno` (`son/recetas.js`) saca primero lo que contesta un clic o una orden, después una variante de cada cosa y al final las repeticiones; suelta el hilo cada `TANDA` milisegundos, y lo que hace falta ya se adelanta (`pide`). Si algo todavía no está, suena lo más parecido que haya. Los tiros y la radio son de cada facción (`recetasDe`), con dos maneras de disparar, `sucio` y `seco`, corridas por el `timbre` de su archivo; se fabrican sólo las que pelean, y `cambia` tira las que se van. Lo que suena con las reglas de cada una (`propio.sonidos`: datos, tocados con las mismas piezas) se fabrica sólo si `Sonido` se armó con `propias`, y lo larga su vista con `sonido.propio`: lo oyen los dos, desde donde pasa.

**Los modelos** convertidos se miden antes de guardarlos (`tools/modelos/medir.mjs`, que usan `convertir.mjs` y `pruebas/efectos/modelos.mjs`): que a ningún cañón le falte un pedazo ni de lejos ni en la sombra, que el tiro salga de la punta del arma como está dibujada (`punta`: el que salió sin arma, o con el caño para otro lado, no pasa) y que las herramientas vayan en la mano. Lo que la malla liviana pierde debajo de un vehículo lo tapa el zócalo (`pisada`, en `vista/modelos.js`), que en una bestia va sólo donde hay oruga tocando el piso: su ficha declara `rueda`, y `paso` queda para la que camina.

### Las diez facciones

En el juego de siempre juegan todas con las mismas reglas y números: cambia lo que se ve, se lee y se oye. Con `?propio=1`, además, lo suyo (ver «Las leyes»). Sumar o terminar una es llenar archivos suyos, sin tocar los compartidos:

| Archivo | Qué lleva |
|---|---|
| `src/facciones/XXX.js` | nombres, apodos, nombres propios de sus edificios, colores, escudo, timbre y frases |
| `tools/edificios/xxx.mjs` | pinturas y planos de sus diez edificios |
| `tools/modelos/facciones/xxx.mjs` | la ropa del obrero, la bestia, `RETOCA` para tapar insignias e `INJERTA` para colgarle algo a otra unidad (la ametralladora de los exploradores que en el shooter la llevan aparte: `tools/modelos/afuste.mjs`) |
| `public/img/XXX.webp` | diez retratos de 184×138, en fila: la tropa (`tools/modelos/retrato.cjs --tira`) |
| `public/img/XXX_e.webp` | sus diez edificios, igual, en el orden de `TIPOS`: los saca del modelo del juego `tools/edificios/tira.cjs`, y hay que volver a correrlo cuando se convierte un edificio. Si en una facción un edificio sale tapado o de espaldas, su `tools/edificios/xxx.mjs` exporta `FOTO` con el giro y el encuadre de ése |

El apodo (`apodo`) y el nombre propio de un edificio (`edificios`) salen siempre **al lado del nombre común y nunca en su lugar**: el botón dice «Fábrica», y el cartel de ayuda y el panel agregan, más chico, «Bioforjas de la Pampa». Los da `propio(fac, clave)`, en `src/mando/fichas.js`. En la radio habla la máquina por su apodo, y a pie, el fusilero: ahí el apodo es el del arma.

Lo que cada edificio tiene que cumplir (planta, alto, triángulos, qué se le mueve) está en `tools/edificios/reglas.mjs`. **Lo que a una le falta no rompe nada:** el edificio va con el de `PRESTA`, con el color propio; la bestia, con el tanque agrandado; la frase, con una neutra; la unidad sin apodo y el edificio sin nombre propio, con el nombre común. No pasa callado: lo dice `node pruebas/facciones.mjs` (con `--terminada`, es error). Las bestias que en el shooter no andan por tierra se arman con pedazos de modelos y piezas por programa (`tools/modelos/injerto.mjs`).

**Qué se carga.** En el inicio, sólo la facción de la vidriera, y recién cuando la persona se queda en una (450 ms); al empezar, las dos que pelean (`src/surtido.js`). Al cambiar, lo de las que se van se suelta entero: mallas, texturas y sonidos. Nadie pelea contra su misma facción (`rivales`), y «Al azar» se sortea al empezar. Con ella bajan sus dos tiras de fotos (`src/mando/fotos.js`): mientras la de los edificios no llegó, o si no llega, los botones usan el dibujo de `src/mando/iconos.js`, que es también el de los pueblos. Con el modo escondido abierto baja además lo que esa facción sólo tiene con sus reglas (`propio.modelos`): `edificios/XXX_p.json`, con mallas nuevas o que pisan a una de siempre y usan las mismas pinturas, e `img/XXX_p.webp`. Sin el modo no se pide ninguno.

## Mando

```js
// mando/seleccion.js — sin DOM: unidades o edificios de una clase, nunca mezclados; `edificio` => id o -1; grupos 0-9, por tipo, `libres()`, filtra muertos
// mando/entrada.js — mouse, teclado y dedos: new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios })
// mando/hud.js — barra de arriba, órdenes, avisos, pausa, ventanas. Le pide a main.js: alEmpezar(op), alInicio(), alBando(), alMapa(k), alCalidad(c) => true si algo queda para la próxima batalla, sugiere()
//                op: { juego: 'base'|'arenero', modo: 'partida'|'prueba'|'mirar', tamano, bando, rival, nivel, calidad, ejercito }
// mando/panel.js — lo elegido y lo que se puede hacer con eso: construir, fabricar, la cola, mejoras, trueque
// mando/fotos.js — las tiras de fotos de la tropa y de los edificios, y cuál va en cada botón
// mando/fichas.js — nombres, teclas y consejos de cada cosa; los números, siempre de datos.js · mando/razones.js — cada «no se puede», en palabras · mando/dedos.js — `conDedos()` y `di(mouse, dedos)`: ¿se juega tocando?
// mando/guia.js — los siete pasos del principio, hasta la Villa o los diez minutos; cuántos obreros pide sale de MANERA.normal, la misma cuenta que se hace la computadora · mando/consejos.js — los consejos sueltos y el aviso de obra sola · mando/final.js — por qué terminó y cómo creció cada uno
// mando/repetir.js — guardar la partida, seguirla, pasarla y volver a verla: new Repetir(hud, {...}) · mando/relato.js — una partida guardada, dicha con palabras; sin DOM, lo usa también tools/repite.mjs
// mando/mapas.js — los campos con palabras: nombre, artículo y el renglón del inicio (`LUGAR`), y de cuál es un mapa o una partida guardada; sin DOM
// mando/ley.js — con las reglas de cada facción: qué verbos, qué botones y qué letras le tocan a cada una; sin DOM · mando/verbo.js — apuntar y mandar un verbo · mando/propio.js — el botón de la W, el contador, los malos momentos y los precios que se tocan, con su propio propio.css
// mando/radar.js — radar en canvas 2D: terreno, unidades, edificios, campos y pueblos, recuadro de la cámara, clic para ir, clic derecho para mandar
```

- La caja toma primero tropa y, si no hay, obreros. Elegir obreros abre los edificios que se pueden levantar; elegir un edificio, lo que fabrica, su cola y sus mejoras. Cada botón muestra costo, tecla y, si está apagado, por qué.
- Clic derecho con obreros: campo => juntar; obra o edificio propio golpeado => ayudar; suelo => mover. Con un edificio que fabrica cambia el punto de reunión, y si es un campo los obreros que salgan van derecho a trabajar.
- **Con los dedos** (`_dedos` y `_toque`, en `entrada.js`). Un dedo mueve el campo y dos lo acercan; un toque corto hace lo de los dos botones del mouse: lo propio se elige y, con gente elegida, lo demás es una orden (suelo, enemigo, campo, obra), siempre por `P.orden`. Para construir, el edificio va pegado al dedo y queda donde se lo suelta. «Varios» encierra con el dedo. A uno parado contra un edificio que fabrica hay que tocarlo justo (`PISO`), sin la ayuda de `YEMA`, o tocar otra vez con el edificio ya elegido. Si el primer toque cambió los botones de la derecha, el segundo en el mismo lugar es para el que había (`_recien` y `RECIEN`, en `hud.js`): dos toques en «Centro» son dos veces «Centro». En un teléfono, acostado o parado, se ve un aviso por vez (`_frente`: el más grave, y cuántos hay atrás), la velocidad está en el menú, y la cámara arranca donde entran el Centro, el trigal y los fierros (`encuadra`). `lleva` va a un lugar dejándolo donde no lo tapa ningún panel. `.hud.tactil` (la pone `hud.js`) agranda todo a 40 px, esconde teclas y carteles de mouse y trae otra botonera; los textos que nombran una tecla o el clic derecho se escriben con `di()`. De 568×320 a una tableta nada se tapa; en el más chico, acostado, la guía se esconde mientras hay algo elegido. Lo mira `pruebas/pantalla-dedos.cjs`.
- «Mirar una batalla» lleva la vista sola al montón más grande (`_sigue`, en `entrada.js`); si la persona la mueve, la deja quieta `SUELTA` segundos.
- Una mejora o una etapa pagada puede no haber arrancado, porque la cola es de a uno: `P.puede` contesta `'ya'` igual, y `espera(P, b, k)` (`razones.js`) dice si todavía espera.
- «Todos» (Q) deja a los que están de guardia; repetido, los lleva. «Ejército» va al montón que pelea o al más grande, y repetido, al que sigue (`montones`, en `seleccion.js`).
- **Barricadas y antiaéreos.** La barricada se marca apretando y arrastrando (`_fantasmaValla`, en `entrada.js`); su letra, apretada de nuevo, la da vuelta. «Volverlo antiaéreo» es un botón al lado de lo elegido (`_muda`, en `panel.js`). Si con las reglas de una facción esas letras ya son de otra cosa, van con Mayús (`CON_MAYUS`, en `ley.js`). El Antiaéreo se dibuja con el modelo del Antitanque echado para atrás, con dos puntas celestes arriba.
- **Ocupar y girar.** Clic derecho en un lugar con gente de a pie es `ocupar`; en el del otro, atacar. Con un lugar propio elegido, el panel `lugar` muestra quién está adentro: S saca a todos y los deja elegidos, clic en una figura saca a ésa. Lo que tiene arco se pone al soltar el botón: arrastrando se elige hacia dónde mira, y un clic solo lo deja mirando a la casa del otro. Con él elegido, G lo gira. El arco lo dibuja `marcas.apuntando`.
- Las teclas de los botones no pisan las de siempre (`teclaDe`, en `fichas.js`).
- **Donde hay mar** (todo pregunta por `P.mares` o `mapa.agua`; en un mapa seco no aparece nada). El obrero levanta además el Astillero (`OBRAS_MAR`, Mayús+F: las letras solas ya están todas repartidas). La selección tiene tres clases que no se mezclan (`clase`: tierra y aire, barcos, edificios): la caja prefiere tropa, después obreros, después barcos; «Todos» y «Ejército» no llevan barcos; «Libres» cuenta también pesqueros parados (`botesLibres`). Clic derecho con barcos (`_barcos`, en `entrada.js`): campo de mar => `pescar`; Astillero o faro propio => al muelle; agua => navegar; tierra => «Un barco no sale del agua». Con el Astillero elegido, clic derecho en un campo de mar es su punto de reunión (`reunion` con `campo: -1` y el centro del campo). Un clic en un campo de mar lo muestra (`seleccion.mar`, panel `mar`). Si lo elegido tendría que cruzar el agua para llegar a donde apunta el mouse lo dice `_cruza` ('si' / 'no' según `P.cruza`), con su cursor y su rótulo; `alOtroLado(P, b, e)` (`ley.js`) contesta lo mismo de un edificio y de ahí salen las frases del faro. Lo que trae un pesquero por minuto es una cuenta de pantalla (`pesca`, en `razones.js`), no del núcleo. La guía suma tres pasos antes de la Villa (`pasosDe`), y los consejos `astillero`, `pesqueros`, `botes`, `cruzar` y `marlejos`. **Los barcos de guerra** (Escolta E, Submarino T, Crucero F, desde el Astillero) tienen los verbos de la tropa y el panel dice contra qué van; el Submarino, además, si está escondido. Avisos `barcos` («Atacan a tus barcos») y `avista` («Submarino a la vista»); consejos `escondido`, `crucero` y `escolta`; «El mar» en F1; y los que se hicieron y se perdieron, en el final. Al escondido del otro no se lo elige, no se lo mira, no sale en el radar y no cambia el cursor (`seleccion.ve`). `pruebas/mando/flota.mjs`.
- **Consejos.** `CONSEJOS` es una lista, en orden de urgencia, de `{ k, ya, tras, vuelve, paso, mira(P, b) }`: `mira` contesta null o el texto, el lugar y el botón; `tras` son los segundos que tiene que seguir siendo cierto antes de salir. Uno por vez, ninguno en plena pelea (salvo los que tienen `ya`, como con qué se baja la primera Nave, que además corren al que esté), ninguno de lo que la guía todavía está enseñando, y cada uno una sola vez por partida, salvo que una pelea lo haya sacado antes de poder leerse. Al que se le hace caso no sale nunca más en ninguna (`sabe`, que `hud.js` guarda en el navegador). Los que traen `vuelve` hablan de algo que se repite (la Huerta seca, la plata parada, el campo que se termina): salen otra vez después de esos segundos, cada vez más espaciados, y al que ya los sabe le esperan `INSISTE` segundos más. Lo que un consejo manda a hacer se le pregunta antes al núcleo: `paraDeposito`, `abreCampo` y `masCampo` (`razones.js`) prueban con `P.cabe` antes de nombrar un Depósito. A atacar el Centro del otro sólo se manda si la tropa puede más que la de él **y** que lo que se defiende solo (`muro`, en `razones.js`, la misma cuenta que saca la computadora) y si lo voltea en menos de `VOLTEA` segundos; si no, a un pueblo que sí se pueda sacar, y si no, a ningún lado. Perdiendo (`apurado`), la plata se aconseja gastar en tropa.
- **El final.** Si cayó un Centro, la cámara va hasta ahí y el cartel espera a que termine de volar (`CAE`, en `hud.js`); un clic o Entrar lo adelantan. Si terminó de otra manera, sale enseguida (`CIERRA`).
- **Guardar y volver a ver** (`repetir.js`, con su propio `repetir.css`). Se agrega desde afuera: envuelve los métodos del Hud que hacen falta (`inicio`, `menu`, `_deja`, `_final`, `velocidad`, `evento`, `actualiza`, `apoya`, `_cuentas`, `_pueblos`, `_explica`) y mete sus botones donde ya hay botones; `hud.js` y `final.js` no lo conocen. En `main.js` son cuatro líneas propias: crearlo, `repite.graba(P, op, semilla)` al empezar, `repite.calcula` en `cuadro` y `repite.apura(j)` en `avanza`. Antes de armar llama a `prepara(facs)`, que espera a que esté todo lo de esas dos facciones: si no sale, lo dice y vuelve al inicio.
  - Guarda sola cada `CADA` segundos, al esconder y al cerrar la página: `mag2100.rts.curso` (la que está por la mitad), `curso.vista` (cámara, grupos, por dónde iba la guía y qué consejos ya salieron) y `mag2100.rts.partidas` (las últimas `ULTIMAS`, un renglón cada una). Al empezar otra, la que estaba por la mitad pasa a la lista; y también si la había dejado ahí otra pestaña. Si no hay lugar se van las más viejas; si ni así entra, quedan las que estaban. `curso.vista` se revisa parte por parte al leerla (`vistaDe`): rota, se sigue igual y se mira la base. Si el navegador no deja guardar, duran mientras la página esté abierta, y la lista lo dice.
  - **Mirar** es una partida con `op.modo` `'repite'`: `main.js` la arma con `yo` = -1, así todo lo que va por dueño queda verde para el que jugó y rojo para el otro. Lo elegido se ve en `Vidrio`, que es el `Panel` sin botones. `ojo` es de quién son los números de arriba.
  - A quien mira nadie le dice «vos» ni qué hacer: `Vidrio.mira` le saca los consejos al panel, y lo que `hud.js` cuenta de un campo (`_delCampo`) vale para la Huerta de cualquiera de los dos. Los avisos que en la partida son del que juega no salen (`hud.yo` es -1): los que importan los dice `Repetir._avisa` con el nombre de cada uno (etapas, pueblos, edificios caídos, cuándo se abren los pueblos, la primera siembra de cada uno y las Huertas que se secan). Un aviso nuevo se suma en los dos lados.
  - Los saltos se rehacen de a tandas de `TANDA` milisegundos y mientras tanto no se dibuja: queda la última imagen con el aviso. Al llegar se arma la vista de cero (`_escena`).
  - Si se separa de lo que se grabó, vuelve al último minuto que coincidió, se queda ahí y lo dice: nunca se muestra algo que no pasó.
  - `navigator.clipboard` puede estar prohibido adentro de un marco: entonces se muestra el texto, ya elegido.

### Lo propio de cada facción

**Escondido:** `main.js` mira `?propio=1` una vez, al cargar. Con eso el inicio deja elegir las reglas; sin eso no hay un elemento, una clase, un texto ni una tecla de más, y lo cuidan `pruebas/propio/pantalla.mjs` y, contra una copia de antes, `pruebas/propio/igual.cjs`. Todo cuelga de `P.conLey`: `entrada.propio`, `hud.propio` y `arenero.j.propio` son `null` en el juego de siempre. Es para PC: nada de esto tiene versión con los dedos.

Una facción se enchufa en cuatro lugares, y ninguno más: la ley en `nucleo/propio/XXX.js`, las palabras y qué se aprieta en `facciones/XXX.js` (los campos están en su `index.js`), lo que se pinta en `vista/propio/XXX.js`, y su renglón en los `index.js` de `nucleo/propio` y `vista/propio`. La que no trae nada juega con las reglas de todas. El ejemplo completo, con una de cada cosa, es `pruebas/propio/entra.js`.

- **Un verbo** es `ya` (sale al apretar), `punto` (se apunta y un clic) o `linea` (apretar, arrastrar, soltar: una sola orden). La **W** es el principal, con el botón grande fijo arriba de los de siempre, y al lado hasta tres más: J, L y Mayús+W. El que además se mantiene apretado (`mantiene`, el fondo de los espejos) se puede apuntar apenas se aprieta: el anillo se llena mientras tanto, y si se llega a hacer clic antes, sale lo que se apuntó. El grupo pasa a la **Y**. Si la facción no declara un principal, la W sigue siendo el grupo.
- Mientras se apunta, el modo de `entrada.js` es `'propio'`: el fantasma, el cursor, el motivo y la orden que sale se arman con la misma función (`pide`, en `ley.js`) y se preguntan con `P.puede`, ya redondeados al cuarto de metro. La cámara se mueve igual (flechas, borde, botón del medio, rueda, radar) y la caja de elegir no se abre. Lo cancelan Esc, el clic derecho y apretar de nuevo lo mismo; con Mayús queda para otro. Un trazo que se suelta en el radar, en un botón o afuera de la ventana no manda nada, y el verbo queda en la mano. Se cierra solo si el verbo manda gente y ya no queda nadie elegido que sirva.
- **En el campo** (`vista/propio/`): `piezas.js` tiene lo que se declara y nada más (`circulo`, `camino`, `abanico`, `marca`, `aro`, `reloj`, `numero`, `cartel`, `precio`) y la clase `Vista`, de la que sale la de cada una; `todas.js` pone lo común: el fantasma de lo que se apunta, el círculo de la casa del otro sólo mientras se apunta algo que ahí no va (o un edificio), y el aro gris de lo que está quieto, tapado o mudo. Las piezas se piden en cada cuadro: la que no se pide, no está. Van adentro de las mallas de `marcas.js`, así que no suman dibujos, menos `cartel`, que es uno por cartel, y `precio`, que es de la página. En el radar cada una pinta lo suyo con `radar(r)`.
- **Lo gris** (`gris.js`): un tipo sin modelo se ve como una caja con la tapa del color del bando, de la medida que tiene en el núcleo y el alto de `TALLE`, y se elige como cualquiera. El día que `modelos.js` o `modelosedi.js` traen el modelo, la caja no sale más. En los botones es `gris()`, de `iconos.js`, salvo que la facción dé un `dibujo` o ya tenga la foto.
- **Lo que se abre con cada etapa** lo dice la ley de ese bando (`abreEn`, en `mando/ley.js`, que le pregunta a `cosa`): lo que la facción no tiene no se nombra, y lo que le llega antes o después sale en su etapa. Un texto de siempre que nombre algo que ella no tiene se pisa en `propio.cosas` (`mas`).
- **Lo que una facción no usa no se nombra.** `mando/ley.js`: `noUsa(P, b, k)` dice si un recurso no es de ella (su `caja` lo cambia por otro, como la comida de la Comuna) y entonces no va arriba, ni en el trueque, ni en la ayuda; `conMiedo(P, b)`, si sus obreros se guardan, o sea si hay campana; `dicePueblo`, qué le da un pueblo. La Unión también tiene `caja`, pero a la par y para los tres: eso es una sola caja, no algo que no usa, y sigue juntando todo (`E.usa`, en `estratega.js`, mira cuánto rinde). `suHuerta(P, b)`, en `razones.js`, cómo se llama lo que tiene en lugar de la Huerta y qué recurso da.
- **Un edificio con modelo propio**: su plano va en `PROPIOS`, en `tools/edificios/xxx.mjs`, y su clave en `propio.modelos`; `convertir.mjs` lo mide y escribe `XXX_p.json`, y `tira.cjs` le saca la foto. Si algo se le mueve por lo que pasa en la regla, sus partes son `espejo` (gira y se echa) o `carga` (se prende de abajo para arriba), y su vista las lleva con `edificios.guia`: id → [para dónde mira, cuánto está echado, carga, vuelta]. Con la carga en negativo prende en brasa, y `edificios.oscuro` (id → 0 a 1) le corta la luz al edificio entero; a una unidad, `unidades.apaga[i] = 1`. Son un dato por instancia: no cuestan una llamada más. Es lo que usa el Reino Celeste para sus discos y sus baterías.
- **Un verbo con de qué elegir** (`opciones`; la W de la Unión, que contrata siete cosas) lleva una en la mano: sus tarjetas salen donde va el panel, y se cambia con su número o tocándola, sin soltarlo. La última queda elegida.
- **Una sola caja** (`propio.caja`): arriba queda un número, y su dibujo y su nombre van en todos los precios y en todas las frases que dirían «chatarra» (`deQue`, en `mando/fichas.js`).
- Los **avisos** del núcleo traen una clave; el texto está en la facción, y cada bando lee el suyo. Los malos momentos son franjas a la izquierda, primero las propias, con reloj y clic para ir. El contador va al lado de la gente; el del otro, si se ve, cuelga del costado con su nombre, y a la izquierda van hasta tres tarjetas fijas (`propio.filas`), y en un renglón las que deja ver el otro (`propio.ajenas`). Un verbo con `lee` lleva su cuenta en el botón, con su reloj y una vela que se achica.
- **Piezas sueltas en el campo** (los faroles del Shogunato): van en el mismo dibujo que los edificios, así que no suman ninguno. El modelo es otra entrada de `PROPIOS`, sin lugar en `REGLA`: lo único que se le mide son los triángulos (`PIEZA`, en `tools/edificios/reglas.mjs`). La vista las pone en cada cuadro desde `solidos(alfa, dt)`, con `edificios.pieza('ZJP_sak', bando, x, y, z, { giro, esc, color, corte, golpe, sombra })`. Para que algo alumbre no hay luces: el papel va dos veces, y la parte prendida se corta con `corte` y brilla con `golpe`. Con `edificios.otro[bando] = { arsenal: 'ZJP_grua' }` un tipo se dibuja con otro modelo.
- **Lo que cae del cielo y lo que se fue** (la Unión): la vista pone en cada cuadro la tropa que se ve y no está en el campo (`unidades.sueltas`), y dice a qué altura viene un edificio que baja hecho (`edificios.aire`); el que no da nada pierde el color (`edificios.apagados`). Todo baja por el rayo del sol, así la sombra está desde el primer momento en el lugar. Una unidad que se pinta con piezas (el auto) va en `dibuja`, y entonces no sale la caja gris.
- **El que se va con el arma baja** (el cobro): su vista pone `unidades.baja[i] = 1` y camina derecho, sin apuntar, a la velocidad que diga el núcleo; el blindado deja el caño al frente y abajo.
- La guía y los consejos no salen con estas reglas: hablan de edificios que varias todavía no tienen; cuando las diez tengan todo pueden volver, y a cada una le falta sólo lo de su W. El fondo del inicio (`vidriera.js`), con el modo, no muestra lo que esa facción con las suyas no tiene, ni una obra con gente si a los edificios no los levantan ellos (`propio.obra`).

`window.arenero` (consola y pruebas): `j` (la partida en curso: `P`, `seleccion`, `entrada`, `marcas`...), `motor`, `camara`, `terreno`, `mapa`, `hud`, `sonido`, `TIPOS`, `lista` (promesa de la carga y de cada cambio de campo: la de ahora), `surtido`, `repite`, `campo(k)`, que cambia de campo, y `corre(seg)`, que adelanta el tiempo sin dibujar.

## Límites

Con dos bases enteras de 50 edificios por bando y la gente completa, y también con las 200 unidades de la prueba de rendimiento: **no más de 150 dibujos y 1,3 millones de triángulos por cuadro** contando la sombra (lo mira `pruebas/pantalla.cjs`), y **no más de 6 ms de media por paso** del núcleo en node (`pruebas/ritmo.mjs`, con 200 unidades y 100 edificios). **Lo que baja una partida no pasa de 9 MB**, tomando las dos facciones más pesadas: si pasa, `tools/build.mjs` termina con error. No cuenta la facción que se ve atrás del inicio cuando no es una de las dos: eso, y lo que pesa `dist/` entero con las diez, lo dice pero no lo limita.

En baja, además, tiene que andar en una placa integrada: el humo es lo que más cuesta ahí, porque se pisa a sí mismo en la pantalla. `Efectos` suelta la mitad de los copos y los hace más tapados; trazas, fogonazos y bolas de fuego quedan igual en todas las calidades.

La página pública corre dentro de un marco cerrado, sin red a otros sitios y a veces sin poder guardar nada: nada de CDN; los modelos van en `.json` (hay hosts que no sirven `.bin`) y las imágenes en `.webp`; lo que se recuerda de una vez a la otra se pide siempre con `try`.
