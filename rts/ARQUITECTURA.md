# Magallanes desde arriba: cómo está armado

RTS para el navegador, separado del shooter. **De `../shooter` se lee, nunca se escribe**: sus módulos puros se importan si están limpios, y sus modelos se convierten a una versión liviana propia que queda en `rts/public/`.

Capas, de abajo hacia arriba. Una capa no importa a la de arriba.

| Carpeta | Qué es | Regla |
|---|---|---|
| `src/nucleo/` | La partida: mapa, caminos, unidades, armas, edificios, obreros, economía, pueblos, computadoras | Sin three, sin DOM, sin `Math.random` ni reloj: corre en node y repite igual con la misma semilla |
| `src/vista/` | Dibujo y sonido | Lee el núcleo, no lo cambia |
| `src/mando/` | Mouse, teclado, paneles, radar, guía, consejos y final | Convierte lo que hace la persona en órdenes al núcleo |
| `src/main.js` | Junta todo y lleva el reloj | |
| `src/despliegue.js`, `src/vidriera.js` | Por dónde se empieza a mirar, dónde arranca cada ejército del arenero y la base en marcha de atrás del inicio | Usan el núcleo; las pruebas también |
| `pruebas/` | De node (`todas.mjs`), del juego terminado en Chromium (`pantalla.cjs`) y de la vista y el sonido por separado, también en Chromium (`efectos/*.cjs`) | Ver `README.md` |
| `tools/` | Empaquetado y conversión de modelos | |

Medidas en metros y segundos. El suelo es el plano `x, z`; la altura es `y`. Ángulos en radianes, `giro` 0 mira hacia **+z** y crece hacia **+x** (`dx = sin(giro)`, `dz = cos(giro)`). Bando 0 es el jugador, 1 el rival, 2 nadie (sólo pueblos). Nombres, comentarios y textos en castellano; textos de pantalla en rioplatense, cortos.

## Dos maneras de jugar

| `P.modo` | Qué es |
|---|---|
| `'base'` | **La partida.** Los dos desde cero e iguales: un Centro, los obreros y la caja de las tablas, y cinco pueblos de nadie. Es lo primero que ofrece el inicio. Hay que llamar a `P.arranca()` |
| `'arenero'` | «Pelea suelta»: tropa contra tropa, sin base. Lo usa también la prueba de rendimiento |

Todavía no entran: superarma, niebla, convoy, capitales, bonus, fortaleza ni antiaérea del territorio. Las reglas y sus porqués están en `plan/`.

## Números

`src/nucleo/tablas.js` es donde viven los números del juego (`plan/simulador/` quedó con las reglas de la primera versión). Todo lo demás sale de ahí o de `src/nucleo/datos.js` (cuerpos, proyectiles, tamaños en celdas y los arreglos `F`). **Ningún número de balance se escribe a mano en otro lado, ni en un texto de pantalla.**

Costos `$`: `{ c, h, l }` = comida, chatarra, litio. `REC = ['c','h','l']`.

`TIPOS` (el índice es `P.tipo`): `fus at exp tan art nav obr bes` (0 a 7, unidades) y después los edificios `centro vivienda huerta deposito cuartel fabrica arsenal pista nido canon pueblo` (8 a 18). `UNIDADES = 8`: de ahí para arriba es edificio (`F.edif[t]`). `COSA[clave]` junta las dos tablas. `LADO[clave]`: lado en celdas de `CELDA` = 3 m.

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

## Núcleo (`nucleo/partida.js`)

```js
export const DT = 1/20, MAX = 1024;
const P = new Partida({ mapa, semilla, bandos: [{ fac: 'EFE' }, { fac: 'ASC' }], modo: 'base' });   // sin `modo`, arenero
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

- `P.obra[id]`: 0 a 1, cuánto lleva levantado; 1 = terminado. Sin terminar no hace nada, se puede romper y su vida crece con la obra.
- Van alineados a la grilla, sin girar. `P.ajusta(tipo, x, z)` => `{ x, z }` ya acomodado. Ocupan `LADO × LADO` celdas, que quedan cerradas al paso (la Huerta no: se pisa). La distancia a un edificio se mide a su pared: `P.alBorde(id, x, z)`. `P.enPunto(x, z)` => el que hay ahí, o -1.
- `P.cabe(bando, tipo, x, z)` => `''` si va, o por qué no: `'lejos' 'terreno' 'ocupado' 'campo' 'tapa' 'tope'` (`'nada'` si eso no se construye). Se construye a menos de `ALCE.centro` de un Centro propio terminado o de `ALCE.pueblo` de un pueblo propio; siempre queda una celda libre alrededor; no se tapa un campo ni se encierra un lugar grande (menos de 60 celdas, sí: es la esquina entre dos edificios). A la tropa propia que está en el medio se le pide que se corra; la enemiga lo impide.
- Defensas: hasta `DEFENSAS.casa` en la base y `DEFENSAS.pueblo` al lado de cada pueblo.
- `P.cola[id]`: lo que está haciendo, `[{ k, t, T, $, va }]` (`t` segundos hechos de `T`), hasta `COLA`. Se paga al encargar y al cancelar vuelve todo. Si no hay cupo, lo primero de la cola espera. Si el edificio cae, lo que estaba en marcha se pierde y lo que no había empezado vuelve a la caja.
- `P.reune[id]`: `null` o `{ x, z, campo }`, a dónde va lo que sale. El del Centro arranca apuntando al trigal de casa.
- `P.gente[id]`: obreros adentro del Centro. `P.toma[id]` (0 a 1) y `P.tomaDe[id]` (bando): cuánto lleva la toma de un pueblo vacío.

### Órdenes

Todo pasa por `P.orden(bando, {...})`, igual para la persona y para las computadoras. De la tropa: `{ q, ids, x, z, blanco, cola }` con `q` `'mover' 'atacar' 'avanzar' 'parar' 'guardia' 'dispersar'`; `cola: true` la suma al final (Mayús). A los que no le hacen nada al blanco (un tanque contra una nave), `'atacar'` los manda avanzando peleando hasta ahí. Valen también para obreros, que dejan lo que estaban haciendo. De la base (`nucleo/ordenes.js`):

| `q` | Qué lleva | Qué hace |
|---|---|---|
| `'juntar'` | `ids, campo` (índice en `P.campos`), `cola` | Esos obreros trabajan ahí. Si está lleno, van al más cercano del mismo recurso |
| `'construir'` | `ids, tipo, x, z, cola` | Paga, pone los cimientos y esos obreros van a levantarlo. Con `cola`, después de la obra o la marcha en que estén; al que junta lo saca ya mismo |
| `'ayudar'` | `ids, blanco, cola` | Esos obreros terminan de levantar o reparan un edificio propio. Reparar sin nada de chatarra se rechaza con `'h'` |
| `'producir'` | `edif, k` | Encarga `k`: una unidad, `'etapa'`, `'herr'`, `'armas'` o `'serie'`. Sin `edif`, en el más desocupado |
| `'cancelar'` | `edif, n` | Saca el lugar `n` de la cola. Si el edificio está sin terminar, lo desarma y devuelve lo pagado, menos la parte que le hayan roto |
| `'reunion'` | `edif, x, z, campo` | Cambia el punto de reunión |
| `'trueque'` | `de, a` | Cambia `TRUEQUE.da` de uno por `TRUEQUE.recibe` de otro. Pide un Centro |
| `'campana'` | `si` | `true`: todos los obreros al Centro. `false`: vuelven a lo suyo |
| `'demoler'` | `edif` | Lo tira abajo. No devuelve nada. El último Centro no se puede |

`P.puede(bando, o)` => `''` o por qué no se puede dar esa orden ahora: `'etapa' 'c' 'h' 'l' 'cupo' 'cola' 'ya' 'unico' 'maximo' 'nada'` o lo que diga `cabe`. No cambia nada: la pantalla lo usa para apagar botones y explicar (`mando/razones.js` tiene la frase de cada una). `P.cuesta(bando, clave)` => `{ c, h, l }` y `P.tarda(bando, clave)` => segundos, de una unidad, un edificio, `'etapa'` o una mejora, con los descuentos puestos.

### Obreros

`F.clase` 0, sin arma. `P.oficio` (0 sin trabajo, 1 junta, 2 levanta o repara, 3 adentro de un Centro), `P.fase` (en oficio 1: 0 va, 1 junta, 2 lleva), `P.campoDe_[id]` (índice o -1), `P.carga` (cuánto lleva), `P.cargaDe` (0 c, 1 h, 2 l), `P.tarea` (id del edificio o -1). El que está adentro no se dibuja, no se elige, no choca y no le pegan.

- Van y vienen con un campo de flujo por lugar de descarga y por campo, que se guardan y se comparten. Trabajando pasan a través de los propios: una fila de seis no se puede trabar nunca. Cada uno tiene su puesto en el campo y su lado en la descarga.
- Al ver un enemigo armado a menos de `REFUGIO.susto` metros corren al Centro más cercano, salvo que haya tropa propia que alcance (`MIEDO`, en `datos.js`); vuelven solos cuando se despeja. Un obrero al que la persona le da una orden cerca del enemigo la cumple.
- El que termina una obra sigue con la próxima de su cola; si no hay, un Depósito o un Centro lo deja juntando al lado, una Huerta lo deja trabajándola, y lo demás lo devuelve a lo que hacía antes.
- Cuando su campo se agota busca otro igual que ya tenga dónde descargar; si no hay, queda sin trabajo y se avisa.

`P.campos[j]`: lo del mapa más `max`, `g` (obreros trabajando), `baja` ([id, id]: dónde descarga cada bando, o -1), `mal` ([0/1, 0/1]: tomado por el enemigo) y `huerta` (id del edificio, o -1). Una Huerta agrega el suyo y lo saca al caer (`q` 0). Los índices no cambian nunca. `P.pueblos`: ids de los cinco, en el orden del mapa. `P.mejorCampo(bando, x, z, k)` => índice del mejor lugar para juntar `k` (o cualquiera, con `null`), o -1.

### La cuenta de cada bando

`P.eco[b]` = `{ r: {c,h,l}, et: 1..4, mej: {herr, armas, serie}, pob, cupo, juntado: {c,h,l}, entra: {c,h,l} (por minuto, medido en los últimos 30 s), dom (segundos seguidos con los cinco pueblos), campana, hechas: {}, perdidas: {}, roto (valor), historia: [{ t, juntado (los tres sumados), obreros, tropa, valor, et, pueblos }] cada 10 s }`. `P.fuerza(bando, x, z, r)`: lo que vale su tropa cerca de un lugar, o toda.

### Eventos

`P.eventos`: lista que `main.js` vacía en cada cuadro, después de pasársela a la vista y al mando.

- De siempre: `{q:'tiro', de, a, x0, z0, x1, z1, arma}` · `{q:'muere', id, tipo, bando, x, z, giro, por}` (también edificios; con `propio`, lo tiró su dueño) · `{q:'galon', id}` · `{q:'aviso', bando, clase, x, z}`.
- De la base: `{q:'cimientos' | 'levantado', id, tipo, bando, x, z}` · `{q:'sale', id, edif, tipo, bando}` · `{q:'etapa', bando, et}` · `{q:'mejora', bando, k, nivel}` · `{q:'descarga', id, k, n, x, z, bando}` · `{q:'pueblo', id, antes, bando, x, z}` · `{q:'golpea', id, x, z}` (un martillazo o un palazo, a lo sumo uno por segundo por obrero).
- `visto` en un `aviso` lo pone `main.js` si el lugar está en pantalla: entonces «Atacan a tu tropa» sólo hace el destello del radar.
- Clases de `aviso`: `'atacan' 'perdida' 'llega' 'nohaypaso'`; `'base'` (le pegan a un edificio), `'obreros'`, `'cupo'`, `'agotado'` (`k`, `campo`), `'sintrabajo'` y `'dominio'` (`de`: bando, `falta`: segundos, `corta`: se cortó; sale a los 0, 5, 8 y 9 minutos y al cortarse).

Otras consultas: `P.cerca(x, z, r, bando = -1)` => ids de unidades; `P.ruta(id)` => puntos que faltan (para dibujarlos); `P.huella()` => número que cambia con cualquier diferencia de estado.

### Las dos computadoras

`nucleo/estratega.js` juega la partida y `nucleo/ia.js` el arenero. Las dos mandan con `P.orden` y no hacen trampa: ni plata, ni tiempos, ni nada que la persona no pueda hacer. Los niveles (`NIVELES`, en cada una) sólo cambian cuánto atiende y qué tan bien piensa. En la partida, además, cada vez toca otro general: `MANERA` tiene las cuatro maneras de jugar (`normal`, `apurar`, `crecer`, `tecno`) y cada uno es la normal corrida hacia alguna.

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
new Campos(motor, P, mapa) ; .actualiza(dt, camara) ; .suelta()
// vista/edificios.js — edificios, pueblos y obras en marcha; el estado dañado, el derrumbe y los escombros
await ModelosEdi.traer(['EFE','ASC'], alProgresar)
new Edificios(motor, modelosEdi, P, mapa) ; .actualiza(alfa, dt, camara) ; .evento(e) ; .boca(id, vec3) ; .alto(id) ; .fantasma(null | { tipo, bando, x, z, no }) ; .suelta()   // fantasma: el que se está por poner, con sus celdas en verde o rojo; `no` es lo que dijo cabe()
// vista/unidades.js
await Modelos.traer(['EFE','ASC'], alProgresar) ; new Unidades(motor, modelos, P, mapa, { edificios }) ; .actualiza(alfa, dt, camara)   // alfa: 0-1 entre el paso anterior y el actual
unidades.altura(id) ; unidades.alto(id) ; unidades.boca(id, vec3)   // para efectos y barras
unidades.alHundir = (x, z) => {}   // un vehículo pisó un resto y lo hundió antes de tiempo; Efectos lo usa para apagarle el humo
unidades.alCaer = (x, z) => {}     // una nave derribada tocó el suelo
// vista/efectos.js
new Efectos(motor, P, unidades, mapa, { edificios, bando }) ; .evento(e) ; .actualiza(dt, camara) ; .apaga(x, z)
// vista/marcas.js — aros y marcos de selección, barras de vida, de obra y de producción, puntos de reunión, tomas, alcances, destino de las órdenes, caja
new Marcas(motor, P, unidades, mapa, { edificios }) ; .actualiza(alfa, seleccion, sobre) ; .orden(q, x, z, blanco) ; .campo(j) ; .ubica(null | { tipo, x, z, no, bando })
// vista/sonido.js
new Sonido() ; .arranca() (desde un clic) ; .evento(e, camara) ; .ui(nombre) ; .no(razon) ; .aviso(clase) ; .volumen(v) ; .pausa(si)
```

`Terreno` se crea antes que `Campos`: deja en `motor.U` las texturas del suelo que los campos vuelven a usar. En el arenero los campos también se dibujan, porque fierros, vetas y ruinas cortan el paso a los vehículos; `Edificios` se arma sólo en la partida.

**Todo lo repetido va en mallas instanciadas** que se arman una vez por partida y se sueltan con ella; `main.js` arma lo nuevo antes de soltar lo viejo, así los sombreadores quedan compilados.

**Cambiar la calidad.** `motor.calidad(c)` cambia en el momento la sombra, los reflejos, la resolución y la cantidad de humo (`motor.nivel`). El antialias y las texturas del campo quedan como al crear el motor (`motor.nacio`): si no coinciden, `main.js` arma motor, cámara y terreno nuevos, con otro canvas, al empezar la próxima partida (`remonta`). Por eso nadie debe guardarse el canvas ni el motor entre partidas; desde la consola, `arenero.motor` siempre es el actual.

**Sombra de las unidades.** Cada modelo trae dos mallas (cerca y lejos). Al cargarlo se arma una tercera, sólo para la sombra, juntando vértices (`agrupa` en `modelos.js`): va en el mismo índice que la de lejos, y `Unidades` corre el `drawRange` en la pasada de sombra. En baja, la infantería no tira sombra propia: le queda la mancha del suelo.

**Color.** Hay dos, y no se mezclan. Lo que dice **de quién es** (aros, barras, tomas, trazadoras, bengalas, radar, pueblos de arriba, gráficos del final) va por dueño: lo tuyo verde y lo del otro rojo, juegues con quien juegues. Sale todo de `vista/fx/bandos.js` (`deQuien`, `marcaDe`); escribir esos colores en otro archivo de la vista es un error que `pruebas/efectos/vista.mjs` busca. El de la **facción** queda en uniformes, techos, banderas y escudos: Imperio verde, Comuna roja. Como uno de cada doce varones no separa rojo de verde, lo ajeno lleva siempre otra señal: filo claro en barras, radar y pueblos, aro cortado en el campo, línea cortada en los gráficos. El obrero va de casco blanco, para que se vea sobre el trigo.

**El suelo** es lo que más pantalla ocupa y se dibuja último, así no se pinta lo que otra cosa tapa. Tiene dos versiones del mismo dibujo: una corta, para donde sólo hay pasto y tierra, y la entera; `esLlano` (`campo/suelo.js`) dice cuál alcanza en cada pedazo. La sombra se lee de una textura de profundidad con la comparación hecha por la placa.

**El sonido** se fabrica en el navegador al construir `Sonido`, mientras ya se juega. `Horno` (`son/recetas.js`) saca primero lo que contesta un clic o una orden, después una variante de cada cosa y al final las repeticiones; suelta el hilo cada `TANDA` milisegundos, y lo que hace falta ya se adelanta (`pide`). Si algo todavía no está, suena lo más parecido que haya.

**Los modelos** convertidos se miden antes de guardarlos (`tools/modelos/medir.mjs`, que usan `convertir.mjs` y `pruebas/efectos/modelos.mjs`): que a ningún cañón le falte un pedazo ni de lejos ni en la sombra, y que las herramientas vayan en la mano.

## Mando

```js
// mando/seleccion.js — sin DOM: unidades o edificios de una clase, nunca mezclados; `edificio` => id o -1; grupos 0-9, por tipo, `libres()`, filtra muertos
// mando/entrada.js — mouse y teclado: new Entrada(canvas, { P, mapa, camara, seleccion, marcas, sonido, hud, edificios })
// mando/hud.js — barra de arriba, órdenes, avisos, pausa, ventanas. Le pide a main.js: alEmpezar(op), alInicio(), alBando(), alCalidad(c) => true si algo queda para la próxima batalla, sugiere()
//                op: { juego: 'base'|'arenero', modo: 'partida'|'prueba'|'mirar', tamano, bando, rival, nivel, calidad, ejercito }
// mando/panel.js — lo elegido y lo que se puede hacer con eso: construir, fabricar, la cola, mejoras, trueque
// mando/fichas.js — nombres, teclas y consejos de cada cosa; los números, siempre de datos.js · mando/razones.js — cada «no se puede», en palabras
// mando/guia.js — los seis pasos del principio · mando/consejos.js — los consejos sueltos y el aviso de obra sola · mando/final.js — por qué terminó y cómo creció cada uno
// mando/radar.js — radar en canvas 2D: terreno, unidades, edificios, campos y pueblos, recuadro de la cámara, clic para ir, clic derecho para mandar
```

- La caja toma primero tropa y, si no hay, obreros. Elegir obreros abre los edificios que se pueden levantar; elegir un edificio, lo que fabrica, su cola y sus mejoras. Cada botón muestra costo, tecla y, si está apagado, por qué.
- Clic derecho con obreros: campo => juntar; obra o edificio propio golpeado => ayudar; suelo => mover. Con un edificio que fabrica cambia el punto de reunión, y si es un campo los obreros que salgan van derecho a trabajar.
- Las teclas de los botones no pisan las de siempre (`teclaDe`, en `fichas.js`).
- **Consejos.** `CONSEJOS` es una lista, en orden de urgencia, de `{ k, tras, paso, mira(P, b) }`: `mira` contesta null o el texto, el lugar y el botón; `tras` son los segundos que tiene que seguir siendo cierto antes de salir. Uno por vez, ninguno en plena pelea, ninguno de lo que la guía todavía está enseñando, y cada uno una sola vez por partida, salvo que una pelea lo haya sacado antes de poder leerse. Al que se le hace caso no sale nunca más en ninguna (`sabe`, que `hud.js` guarda en el navegador). Lo que un consejo manda a hacer se le pregunta antes al núcleo: `paraDeposito`, `abreCampo` y `masCampo` (`razones.js`) prueban con `P.cabe` antes de nombrar un Depósito.
- **El final.** Si cayó un Centro, la cámara va hasta ahí y el cartel espera a que termine de volar (`CAE`, en `hud.js`); un clic o Entrar lo adelantan. Si terminó de otra manera, sale enseguida (`CIERRA`).

`window.arenero` (consola y pruebas): `j` (la partida en curso: `P`, `seleccion`, `entrada`, `marcas`...), `motor`, `camara`, `terreno`, `mapa`, `hud`, `sonido`, `TIPOS`, `lista` (promesa de la carga) y `corre(seg)`, que adelanta el tiempo sin dibujar.

## Límites

Con dos bases enteras de 50 edificios por bando y la gente completa, y también con las 200 unidades de la prueba de rendimiento: **no más de 150 dibujos y 1,3 millones de triángulos por cuadro** contando la sombra (lo mira `pruebas/pantalla.cjs`), y **no más de 6 ms de media por paso** del núcleo en node (`pruebas/ritmo.mjs`, con 200 unidades y 100 edificios). `dist/` no pasa de 9 MB: si pasa, `tools/build.mjs` termina con error.

En baja, además, tiene que andar en una placa integrada: el humo es lo que más cuesta ahí, porque se pisa a sí mismo en la pantalla. `Efectos` suelta la mitad de los copos y los hace más tapados; trazas, fogonazos y bolas de fuego quedan igual en todas las calidades.

La página pública corre dentro de un marco cerrado, sin red a otros sitios y a veces sin poder guardar nada: nada de CDN; los modelos van en `.json` (hay hosts que no sirven `.bin`) y las imágenes en `.webp`; lo que se recuerda de una vez a la otra se pide siempre con `try`.
