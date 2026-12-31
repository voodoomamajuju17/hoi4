# EFE · Imperio
> El mejor tanque, y un monte que avanza para tapar a los de a pie.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** El Tanque aguanta 20 % más, 1.380 de vida y no 1.150, y sube de grado al romper 600 y 1.800, no 1.200 y 3.000. Contra las otras nueve, 52 % (42 a 62) de 90 (M). Por la misma plata, sus Tanques: 34 a favor contra los de la Federación, 22 contra los del Shogunato; 79 a 83 en contra de Antitanques y 100 en contra de Naves (M).

## Unidad única: Carpincho
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 380 (O) | liviano | bala, 7 cada 0,5 s, la del Explorador (O) | 22 m | 7 m/s (O) | 60 c 140 h; 2 lugares, 35 s (O) | Fábrica, desde Villa |

**Regla: arregla máquinas en pleno campo.** Quieto, a menos de 8 m, le devuelve 1,5 % de su vida por segundo a la propia más golpeada que lleve 3 s sin recibir un tiro. Es gratis y de a una, y mientras arregla no tira. Dos sobre la misma no suman. A otro Carpincho, a las Naves y a los barcos, no (O). **Sirve** para no volver: un Tanque a la mitad queda entero en 33 s; ir desde las Ruinas hasta casa, curarse y volver son 97 (P). Se paga al devolver 460 de vida, 22 s de trabajo (P). Bajo fuego no hace nada: hay que sacar al herido y arreglarlo atrás.

## Poder: El Bosque que Marcha (W)
1. Se marca un punto. Van los obreros elegidos, hasta 4; si no hay ninguno, el más cercano. Al llegar a 14 m del punto, vuelven solos a lo suyo.
2. Cada plantín sale **20 c y 25 s de un obrero**, y crece solo en 45 s. Va a menos de 24 m de un monte crecido suyo, de un Centro o de un pueblo propio: avanza 24 m cada 1:10 (P).
3. **Tapa**: a su gente a pie con arma, quieta entre árboles crecidos, le entra la mitad de lo que le tiran de más de 12 m. La Artillería y el Centro entran enteros.
4. **Frena**: el ajeno que no vuela camina ahí a la mitad. El propio, normal.
5. **Se rompe**: una máquina ajena que pasa deshace el plantín. El crecido tiene 350 de vida: 18 s de diez Fusileros o de un Tanque, tres tiros de Artillería (P).
6. Entran 8 montes en Campamento, 16 en Villa y 30 desde Ciudad (O). No va encima de campos ni edificios, ni a menos de 60 m de donde arrancó el otro.

1.200 de Fusileros y Antitanques plantados: lo que les queda menos lo que le queda al otro, en % (M, 3 peleas cada una).

| Contra | 1.200 iguales | 1.800 | 2.400 | 2.400 de Tanques | 2.400 de Artillería y Fusileros |
|---|---|---|---|---|---|
| Con monte | 10 | −40 | −64 | 31 | −91 |
| Sin monte | −37 | −72 | −83 | −29 | −93 |

## Mal momento y cómo se le gana
**Los 45 s en que el plantín crece**: ya se pagó y todavía no tapa. Antitanques y Naves a los Tanques, Artillería al monte, y pelearle afuera de los árboles.

**Qué ve el rival.** Los plantines desde que se ponen, y un aviso con reloj si uno queda a menos de 60 m de algo suyo o de un pueblo. El monte que tapa, cerrado y oscuro, y una hoja arriba de cada tapado. El Carpincho, con la manguera puesta.

## La computadora (O)
- **La juega**: un rumbo por vez, 2 obreros, y sólo si quedan 12 juntando: al pueblo propio de más afuera, y de ahí 24 m para el lado del otro. Los de a pie que cuidan esperan quietos adentro. Un Carpincho cada tres Tanques, 10 m atrás; el Tanque con menos del 40 % va a él.
- **Contra ella**: cuenta por 1,4 al que está tapado; si así no gana, no entra y manda Artillería. Un Explorador suelto pisa plantines. Al Carpincho le tira antes que al Tanque que arregla.

## Pantalla
- **Botón**: W, Bosque (punto); al lado del cursor, «80 de comida · tapa en 1:10». **Contador**: «Montes 7 de 16».
- **Avisos**: Plantado: en 45 segundos tapa · Nos voltearon un monte · La cuadrilla espera: falta comida · Ahí no: queda muy cerca de su base · Al otro: están plantando un monte, ¡pisalo antes de que crezca!
- **Tarjeta nueva**: «Sus Tanques aguantan más y suben de grado antes. Marcás un punto y los obreros plantan un monte hasta ahí: a tu gente a pie, quieta entre los árboles, de lejos le entra la mitad.» Y lo que lee también el rival: «Se le gana con Antitanques y Naves. Al monte, Artillería; y el plantín se pisa con cualquier máquina antes de los 45 segundos.»

**Dibujo.** *Hecho*: tropa, Bestia, edificios, escudo. *Falta*: el monte en tres tamaños, con las plantas de `vista/campo/plantas.js` y en pocas llamadas; el Carpincho, sólo la malla, con las texturas del Tatú: el mod lo tiene hecho (`assets/modelos/EFE_mecanizada`), y se le agregan un tanque de agua y dos mangueras. Se achica y se pasa al formato del shooter, como dice el marco, parte 3. Hoy son cajas grises. Un capataz al lado de la cuadrilla: es una dictadura y se tiene que ver.

## El código
Falta todo: hoy corre `SOLAS.EFE`. `src/nucleo/propio/EFE.js` nace de `COMUN` con `ventaja: VENTAJA.EFE` y su general.
- **Monte**: `hace.bosque` con `Ip`; plantar es `faena`; crecer y pisar, `segundo`; frenar, `paso`; tapar, `golpe`: blanco propio, quieto, con `x0, z0` a más de 12 m y arma que no sea `explosivo`. Ya está escrito para la prueba, en `plan/simulador/facciones/monte.mjs`. El tipo `monte` y sus 60 m también (`tablas.js`, `reglas.js:10`).
- **Carpincho**: tipo `cpi`, al final de `TIPOS`. Arregla en `segundo` y no en `cura`, que espera 7 s y que no haya tirado (`economia.js:99`).
- **Textos** (`src/facciones/EFE.js:9`): la Pista, «Aeroforjas Harpía». Sale «Que se vacíen las ciudades» (`:48`), de una regla que ya no está.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola. Usándola, 53 a 60 % contra la misma sin monte.
- A los 10:00 tiene 6 montes crecidos y uno tapa un pueblo de afuera (O).
- 1.200 en el monte pierden siempre contra 1.800, y contra Artillería no hay monte que valga.
- Al otro le alcanza el tiempo: pisa o voltea alguno en 8 de cada 10 partidas.
- El Carpincho suma hasta 4 puntos y sale en más de la mitad de las partidas.

**Tornillo**: la vida del Tanque. Si lo que se pasa es el poder, cuánto entra de lejos: 0,5; con 0,7, a la misma plata queda en −22 y no en 10 (M).

## Lore
- «El ejército imperial se organiza alrededor de sus blindados de Bioacero.» (`militaria.yaml:25`)
- «La Guardia Verde custodia la línea de árboles como si fuera una frontera.» (`docs/enciclopedia/EFE.md:107`) · «Cada guardaparques es un soldado y cada árbol es una trinchera.» (`:122`) · El Bosque que Marcha: «La Guardia replanta en cada región que ocupa.» (`:147`)
- Las placas se regeneran «si el vehículo recibe agua» (`militaria.yaml:295`): eso trae el Carpincho. Que el monte tape es nuestro.
- **Nombres**: Carpincho, el Blindado (`17_research.yaml:845`) · Espina, Tábano, Tatú, Yaguareté, Quebracho, Harpía, Gliptodonte y Sembrador, ya puestos · en el agua, Río, Surubí y Pampa. La voz da órdenes secas, sin épica verde.
