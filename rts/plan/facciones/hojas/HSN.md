# HSN · Alta Mar
> La mejor en el agua, y la plata le entra sola.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Le entran solos **36 por minuto**, mitad comida y mitad chatarra. Sus barcos aguantan 20 % más y pegan 15 % más: con la misma plata, a la flota le quedan 34 puntos más de vida que a la otra (M, `AGUA.md` parte 8). **Paga**, y es la única: su tropa de tierra aguanta 7 % menos (Fusilero 153 y no 165, Tanque 1.070 y no 1.150). A los 10:00 juntó 11 % más, llegó a Villa 14 s antes y al primer Tanque 32 s antes (M, 12 partidas). En seco, contra las otras nueve, 49 % (39 a 59) de 90 (M). Con agua falta medirla.

## Unidad única: Contenedor
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 502, con su contra puesta; en la tabla, 540 (O) | liviano (O) | bala, 7 cada 0,5 s, la del Explorador (O) | 22 m | 6 m/s (O) | 80 c 200 h; 3 lugares, 45 s (O) | Fábrica, desde Villa |

**Regla: asegura lo que tiene al lado.** De cada cosa suya que le rompan a menos de 30 m vuelve en el acto **un cuarto de lo que salió**, en lo mismo que costó: tropa, obreros, Cargueros, edificios, y barcos si están cerca de la orilla. Ni él mismo ni otro Contenedor. Dos juntos no suman. Lo que se demuele no se paga (O). **Sirve** en la pelea grande: se paga cuando le rompieron 1.120 al lado, menos de dos Tanques; un ejército de 2.400 que cae entero devuelve 600 (P). No hace ganar la pelea: hace que perderla duela menos. Solo y por la misma plata pierde con Fusileros por 68, con Antitanques por 70 y con Exploradores por 57. Iba pesado, y así les ganaba de frente a Fusileros por 67 y a Exploradores por 73: era un tanque barato (M, 6 peleas cada una).

En el mar, en lugar del Kraken, puede sacar el **Leviatán** (`AGUA.md`, parte 8).

## Poder: el flete (W)
1. **Carguero**: sale del Centro, 90 h, 30 s, un lugar, 450 de vida, 6 m/s, sin arma. Dos en Campamento, tres en Villa y cinco desde Ciudad (O).
2. **W y un pueblo propio.** El Carguero va y viene solo entre ahí y el Centro, hasta que se le mande otra cosa. Si el pueblo se pierde, vuelve a casa y avisa.
3. **En cada punta cobra 3,5 × (metros ÷ 100)²**, en línea recta (O). En el pueblo, lo que da ese pueblo; en casa, comida o chatarra, la que menos tenga.
4. Al primer tiro se mete en la punta que le quede más cerca, y sale a los 10 s sin enemigos a 30 m (O).
5. **El que rompe uno se queda con la carga de esa punta.**
6. Los pueblos y los obreros le rinden lo mismo que a todos: el flete se suma.

| Un Carguero a… (P) | El de al lado, 149 m | Ruinas, 240 | Salar, 270 | La otra punta, 404 |
|---|---|---|---|---|
| Por punta | 8 | 20 | 26 | 57 |
| Por minuto | 19 | 30 | 34 | 51 |
| Se paga en | 4:45 | 3:00 | 2:40 | 1:45 |

El de las Ruinas rinde como un obrero con el Depósito pegado, y no gasta el campo; pero hay que cuidar 240 m de camino.

## Mal momento y cómo se le gana
**El Carguero a mitad de camino**, lejos de las dos puntas: va despacio, sin arma y con la plata encima. Dos Exploradores sueltos alcanzan. En seco, pelearle en tierra, donde aguanta un poco menos. Con agua, no dejarle los faros.

**Qué ve el rival.** El camino de cada Carguero, en el suelo y en el radar, desde la segunda vuelta; cuánto lleva, arriba de cada uno; el redondel de 30 m del Contenedor. Con agua, el precio del peaje al lado del cursor.

## La computadora (O)
- **La juega**: elige la ruta que más paga menos lo que ahí perdió en dos minutos. Dos Cargueros apenas tiene el segundo pueblo, y otro cada vez que sube de etapa. Manda dos Exploradores a la ruta que le asaltaron. Un Contenedor cuando el ejército pasa de 1.500, atrás y al medio.
- **Contra ella**: la salida que hoy caza obreros va por los Cargueros, en el medio de la ruta. En la pelea le tira al Contenedor antes que a lo que asegura.

## Pantalla
- **Botón**: W, Flete; sobre un pueblo, el número grande: «+20 por punta · 30 por minuto». Sin Cargueros: «Elegí Cargueros». **Contador**: «Entró sola: 66 en el último minuto», lo de siempre y el flete juntos, que es lo que hoy no se le ve.
- **Avisos**: Te asaltaron un Carguero: se llevaron {n} · Ese puerto ya no es nuestro: los Cargueros vuelven · Estaba asegurado: vuelven {n} · Al otro: carga ajena, {n} para vos.
- **Tarjeta nueva**: «Sus barcos aguantan y pegan más, y le entran 36 por minuto sin hacer nada. Mandás Cargueros a un pueblo tuyo: van y vienen solos, y cuanto más lejos, más pagan.» Y lo que lee también el rival: «Se le gana en tierra, donde aguanta un poco menos. Y el que rompe un Carguero se queda con la carga.»
- **Al final**, el Libro de Fletes: cuánto entró por carga, cuánto por seguros y cuánto por peaje.

**Dibujo.** *Hecho*: tropa, Kraken, edificios; el Leviatán, que es la bestia del shooter (`shooter/public/modelos/HSN_bestia.json`). *Falta*: el Contenedor, que el mod tiene hecho (`assets/modelos/HSN_mecanizada`). Se achica y se pasa al formato del shooter, como dice el marco, parte 3. Y el Carguero, que se dibuja de cero: el casco de `tools/modelos/facciones/hsn.mjs` y las cajas de `tools/edificios/hsn.mjs:57`. Los dos con las texturas de la Orca; el que lleva la carga va abierto y sin arma, y el que asegura, cerrado, con sello y ametralladora. Máquinas pesadas de puerto, no juguetes. Mercantes, no piratas: sin calaveras.

## El código
Falta todo menos lo que entra solo, que ya corre en `SOLAS.HSN`. `src/nucleo/propio/HSN.js` nace de `COMUN` con `ventaja: VENTAJA.HSN`, y llama a `COMUN.segundo`, que es el que da los 36.
- **Flete**: `hace.flete` con `Ib`; el pueblo, en `lazo`; `segundo` cobra con `P.entra` y lo manda a la otra punta con `P._tropa`; `cayo` le paga al que rompió. El tipo `car` ya está, a 30 c y 60 h (`tablas.js:45`): pasa a 90 h.
- **Contenedor**: `cayo` y `P.entra`. Tipo `ctn`, al final de `TIPOS`, y a mano en `TIERRA` (`ventajas.js:10`), que es la que lleva la contra.
- **Nombres** (`src/facciones/HSN.js:8-9`): faltan Fusilero, Antitanque, Explorador y Cuartel.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola. Usándola, 53 a 60 % contra la misma sin fletes.
- En seco gana de 45 a 55 %; con agua, de 50 a 60.
- A los 10:00 tiene dos rutas, y el flete es entre el 10 y el 25 % de lo que le entra (O).
- Dos Exploradores sueltos le sacan del 15 al 30 % del flete, no todo (O).
- El Contenedor suma hasta 4 puntos y sale en más de la mitad de las partidas.

**Tornillo**: la plata que entra sola; con agua, la vida de los barcos. Si lo que se pasa es el poder, el 3,5 del flete, de 2,5 a 4,5 (O).

## Lore
- «La mitad del presupuesto sale de los peajes y la otra mitad, de los seguros.» (`docs/enciclopedia/HSN.md:81`): el peaje, en el agua; los seguros, el Contenedor. «Nadie ataca dos veces un convoy asegurado.» (`:202`)
- El Libro de Fletes: «Qué lleva quién, a dónde y quién lo pagó» (`:136`). Lo lleva Kofi Aldana, el que manda.
- «La Alta Mar pelea en el mar y casi nunca en tierra.» (`militaria.yaml:43`): de ahí el 7 %.
- **Nombres**: Contenedor, el Blindado (`17_research.yaml:917`) · Orca, Tifón, Petrel y Kraken, ya puestos · faltan Fusil Monzón, Lanzador Arpón y Corredor de Muelle (`:909-916`) · en el agua, Alisio, Corsario, Estrecho y Leviatán.
