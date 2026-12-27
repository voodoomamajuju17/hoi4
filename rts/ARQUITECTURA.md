# Magallanes desde arriba: cómo está armado

RTS para el navegador, separado del shooter. **De `../shooter` se lee, nunca se escribe**: sus módulos puros se importan si están limpios, y sus modelos se convierten a una versión liviana propia que queda en `rts/public/`.

Capas, de abajo hacia arriba. Una capa no importa a la de arriba.

| Carpeta | Qué es | Regla |
|---|---|---|
| `src/nucleo/` | La batalla: mapa, caminos, unidades, armas, órdenes, computadora | Sin three, sin DOM, sin `Math.random` ni reloj: corre en node y repite igual con la misma semilla |
| `src/vista/` | Dibujo y sonido | Lee el núcleo, no lo cambia |
| `src/mando/` | Mouse, teclado, barra, radar | Convierte lo que hace la persona en órdenes al núcleo |
| `src/main.js` | Junta todo y lleva el reloj | |
| `src/despliegue.js`, `src/vidriera.js` | Dónde arranca cada ejército y la escena de atrás del inicio | Usan el núcleo; las pruebas también |
| `pruebas/` | De node (`todas.mjs`) y del juego terminado en Chromium (`pantalla.cjs`) | Ver `README.md` |
| `tools/` | Empaquetado y conversión de modelos | |

Medidas en metros y segundos. El suelo es el plano `x, z`; la altura es `y`. Ángulos en radianes, `giro` 0 mira hacia **+z** y crece hacia **+x** (`dx = sin(giro)`, `dz = cos(giro)`). Bando 0 es el jugador. Nombres, comentarios y textos en castellano; textos de pantalla en rioplatense, cortos.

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
}
```

## Núcleo (`nucleo/partida.js`)

```js
export const DT = 1/20, MAX = 1024;
export const TIPOS = ['fus','at','exp','tan','art','nav'];      // P.tipo guarda el índice; números en nucleo/datos.js
const P = new Partida({ mapa, semilla, bandos: [{ fac: 'EFE' }, { fac: 'ASC' }] });
P.crea(bando, 'tan', x, z, giro) => id            // o -1 si no hay lugar
P.orden(bando, { q, ids, x, z, blanco, cola })    // q: 'mover' | 'atacar' (blanco) | 'avanzar' (mover atacando) | 'parar' | 'guardia' | 'dispersar'. cola: true la suma al final (Mayús)
P.computadora(bando, { nivel })                   // ese bando lo maneja la máquina
P.paso()                                          // avanza DT
P.t, P.n                                          // segundos y pasos
P.fin                                             // null | { gana: 0 | 1 | -1 }. -1: cayeron los dos en el mismo paso, empate
```

Qué hace cada orden cuando hay enemigos:

| `ord` | Orden | Con el enemigo |
|---|---|---|
| 0 | nada (o parada, o ya llegó) | Se defiende y persigue hasta 12 m más allá de su alcance. Si le pegan a uno propio a menos de 70 m, va a ayudar hasta 110 m, y después vuelve a su lugar |
| 1 | mover | La infantería no se distrae; el vehículo tira andando |
| 2 | atacar | Va por ese blanco hasta que cae |
| 3 | avanzar | Pelea con lo que se cruza y sigue |
| 4 | guardia | Tira a lo que entra en su alcance y no se mueve |

`parar` no es un estado: frena, vacía la cola y deja a la unidad en 0. El número 5 (`PARAR`) existe sólo como pedido.

El daño de la tabla `UNI` es el del plan. La pelea usa `F.dmg`, que es ese daño por `PULSO` (0,45; la artillería, 0,7): es la perilla del ritmo. Con 1, cincuenta contra cincuenta termina unos 20 a 30 s después del primer tiro; con 0,45, en 33 a 49 s. **Las defensas, la Bestia y la superarma todavía no pasan por `F`: cuando lleguen hay que darles el mismo pulso.**

El que persigue y no llega a tirar porque los propios le tapan el paso se abre hacia el costado con menos gente (`flanco` y `persigue`, en `nucleo/marcha.js`): así el frente se ensancha solo.

Niveles de la computadora en `NIVELES` (`nucleo/ia.js`). Sólo cambian cada cuánto piensa, en cuántos grupos va, cuánto se demora cada uno (`tarde`, que crece con el ejército), si rodea y si se retira: ninguno hace trampa. Fácil se gana jugando simple, Normal es parejo y Difícil castiga; lo cuida `pruebas/niveles.mjs`.

Datos por unidad en arreglos de largo `MAX`, con `id` como índice; `P.tope` es el mayor id usado + 1:
`vivo` (0/1), `bando`, `tipo`, `x`, `z`, `px`, `pz` (paso anterior, para interpolar), `giro`, `pgiro`, `torre`, `ptorre` (ángulo absoluto de la torreta; en infantería, hacia dónde apunta), `vel` (m/s de verdad en este paso), `hp`, `hpMax`, `cd` (segundos para volver a tirar), `blanco` (id o -1), `estado` (0 quieta, 1 anda, 2 pelea), `galon` (0-2), `ord` (0 nada, 1 mover, 2 atacar, 3 avanzar, 4 guardia).
Aéreas: la altura de vuelo la pone la vista.

`P.eventos`: lista que la vista vacía en cada cuadro.
`{q:'tiro', de, a, x0, z0, x1, z1, arma}` · `{q:'muere', id, tipo, bando, x, z, giro, por}` · `{q:'aviso', bando, clase, x, z}` (clase: 'atacan', 'perdida', 'llega', 'nohaypaso') · `{q:'galon', id}`

Consultas: `P.cerca(x, z, r, bando = -1)` => ids; `P.ruta(id)` => puntos que faltan (para dibujarlos); `P.huella()` => número que cambia con cualquier diferencia de estado.

## Vista

```js
// vista/motor.js — render liviano propio: WebGLRenderer + una sombra ajustada a lo visible + luz de día. Sin prepaso ni posproceso caro.
new Motor(canvas, { calidad: 'baja'|'media'|'alta' }) => { escena, camara, renderer, sol, cuadro(), tamano(), medida: {dibujos, triangulos, ms, fps}, calidad(c), nivel, nacio, suelta() }
sugiere() => 'baja' | 'media'   // la calidad para la primera vez, por el nombre de la placa: integradas y dibujo por programa, baja
// vista/camara.js
new Camara(motor, mapa) => { foco:{x,z}, dist, giro, mueve(dx,dz), acerca(f, px, py), va(x,z), actualiza(dt), suelo(px, py) => {x,y,z}|null, pantalla(x,y,z) => {x,y,z}, vista() => 4 esquinas en el suelo }
// vista/terreno.js
new Terreno(motor, mapa) ; .actualiza(t, camara)
// vista/unidades.js
await Modelos.traer(['EFE','ASC'], alProgresar) ; new Unidades(motor, modelos, P, mapa) ; .actualiza(alfa, dt, camara)   // alfa: 0-1 entre el paso anterior y el actual
unidades.altura(id) ; unidades.boca(id, vec3)   // para efectos y barras
unidades.alHundir = (x, z) => {}                // un vehículo pisó un resto y lo hundió antes de tiempo; Efectos lo usa para apagarle el humo
// vista/efectos.js
new Efectos(motor, P, unidades, mapa) ; .evento(e) ; .actualiza(dt, camara) ; .apaga(x, z)
// vista/marcas.js — anillos de selección, barras de vida, destino de las órdenes, caja
new Marcas(motor, P, unidades, mapa) ; .actualiza(alfa, seleccion, sobre) ; .orden(q, x, z)
// vista/sonido.js
new Sonido() ; .arranca() (desde un clic) ; .evento(e, camara) ; .ui(nombre) ; .volumen(v)
```

**Cambiar la calidad.** `motor.calidad(c)` cambia en el momento la sombra, los reflejos, la resolución y la cantidad de humo (`motor.nivel`). El antialias y las texturas del campo quedan como al crear el motor (`motor.nacio`): si no coinciden, `main.js` arma motor, cámara y terreno nuevos, con otro canvas, al empezar la próxima batalla (`remonta`). Por eso nadie debe guardarse el canvas ni el motor entre partidas; desde la consola, `arenero.motor` siempre es el actual.

**Sombra de las unidades.** Cada modelo trae dos mallas (cerca y lejos). Al cargarlo se arma una tercera, sólo para la sombra, juntando vértices (`agrupa` en `modelos.js`): va en el mismo índice que la de lejos, y `Unidades` corre el `drawRange` en la pasada de sombra. En baja, la infantería no tira sombra propia: le queda la mancha del suelo.

**Color.** Todo lo que distingue ejércitos (radar, marcador de arriba, barras, trazadoras) va con el color de la facción, no con «yo verde, el otro rojo»: Imperio verde, Comuna roja. Lo propio se reconoce por el aro de selección, que siempre es verde, y porque sus barras viran a ámbar al bajar.

## Mando

```js
// mando/seleccion.js — sin DOM: Set de ids, grupos 0-9, por tipo, filtra muertos
// mando/entrada.js — mouse y teclado: new Entrada(canvas, { P, camara, seleccion, marcas, sonido, hud })
// mando/hud.js — barra de arriba, panel de selección, avisos, pausa, prueba de rendimiento. Le pide a main.js: alEmpezar(op), alInicio(), alBando(), alCalidad(c) => true si algo queda para la próxima batalla, sugiere()
// mando/radar.js — radar en canvas 2D: terreno, unidades, recuadro de la cámara, clic para ir, clic derecho para mandar
```

## Límites

400 unidades en pantalla (el doble de la prueba de rendimiento y varias veces una batalla normal): no más de 150 dibujos y 1,3 millones de triángulos por cuadro contando la sombra, y no más de 6 ms de media por paso del núcleo en node (12 ms el peor).
En baja, además, tiene que andar en una placa integrada: el humo es lo que más cuesta ahí, porque se pisa a sí mismo en la pantalla. `Efectos` suelta la mitad de los copos y los hace más tapados; trazas, fogonazos y bolas de fuego quedan igual en todas las calidades.
La página pública corre dentro de un marco sin red a otros sitios: nada de CDN; los modelos van en `.json` (hay hosts que no sirven `.bin`) y las imágenes en `.webp`.
