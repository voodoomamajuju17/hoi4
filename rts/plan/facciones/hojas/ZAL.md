# ZAL · Albión
> Gente dura, y obreros que se te trepan al tanque y lo rompen.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** La gente a pie aguanta 20 % más: el Fusilero 198 y no 165, el Antitanque 180 y no 150. El obrero camina 17 % más rápido, a 5,4 m/s y no 4,6. Contra las otras nueve, 52 % (41 a 62) de 90; daba 63 y se la bajó mirando esas mismas (M). Por la misma plata, sus Fusileros: 25 a favor contra los del Directorio y 35 contra los de la Federación; la Artillería de Roma les gana por 67 (M).

## Unidad única: Tejón
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 420 (O) | liviano | bala, 7 cada 0,5 s, la del Explorador (O) | 22 m | 7 m/s (O) | 60 c 160 h; 2 lugares, 36 s (O) | Fábrica, desde Villa |

**Regla: cava una trinchera que queda.** Se arrastra una raya y, quieto 20 s, deja una de 24 × 5 m, para doce a pie (O). Al que está adentro, **de quien sea**, le entra 30 % menos de balas, cohetes y cañón (O). La Artillería, el Centro y las Naves entran enteros, y un Tanque la cruza y pisa. No se rompe. Son tres como mucho: la cuarta borra la más vieja. No va en el círculo de casa del otro.
1.200 de a pie plantados adentro, y entre paréntesis sin trinchera (M, 6 peleas cada una): contra la misma plata, −16 (−30); contra 1.800, −47 (−65); contra 1.800 de Tanques y Fusileros, −13 (−42); contra 1.800 de Artillería y Fusileros, −77 (−81). Con 40 % menos le ganaba por 11 a la misma plata: es mucho para algo que se cava una vez y queda.

## Poder: Treparse (W)
1. Con obreros elegidos, W o clic derecho **sobre una máquina ajena**: corren y se le suben, hasta seis. A Naves, barcos y edificios, no. Desde el Campamento, pero no en la tregua (2:30).
2. **Con tres arriba no anda ni tira.** La Bestia pide seis.
3. La rompen a martillazos: 15 cada 1,2 s cada uno, sin importar el blindaje (O).
4. Arriba siguen siendo obreros: 150 de vida, y cualquiera les puede tirar.
5. Al terminar vuelven solos a lo que hacían. Mientras tanto no juntan, y de esa máquina no se escapan.
6. Van 4 a la vez en Campamento, 8 en Villa y 12 desde Ciudad (O).

Saliendo de 30 m contra una máquina parada (M, 12 peleas cada una):

| | La paran a los | La rompen a los | Caen |
|---|---|---|---|
| 4 obreros a un Explorador, desde 20 m | 3,5 s | 9 s | ninguno |
| 4 a una Artillería · a un Tanque | 5 s | 12 s · 28 s | ninguno |
| 6 a un Tanque con 2 Fusileros al lado | 5 s | 28 s | 3 |
| 6 a un Tanque con 4 Fusileros al lado | 5 s | **no la rompen** | los 6 |
| 10 a la Bestia sola | 5,5 s | 6 de cada 10 veces | 6 |

En una pelea ya armada no cambian nada: de −7 a 10 contra los mismos seis quedándose atrás, y esa plata en gente con arma rinde mucho más (M). Es para la máquina que quedó sola.

## Mal momento y cómo se le gana
**Los 20 o 30 s que están arriba**: no se defienden, y no juntan. Cuatro a pie al lado de los Tanques alcanzan. La que se mueve se les va: un Tanque anda a 6 m/s. Lo demás, Artillería y Tanques: lo suyo es la gente a pie.

**Qué ve el rival.** Un martillo arriba de cada obrero que viene, «2 de 3» arriba de su máquina, y un aviso con lo que falta para que se rompa. La trinchera, en el suelo y en el radar; y se puede meter.

## La computadora (O)
- **La juega**: cuadrillas de 4 a 6, sólo a una máquina a menos de 60 m, parada o peleando, y con un armado a pie o ninguno a 25 m. Nunca más de tres de cada diez obreros, ni con menos de 12 juntando. Un Tejón, y una trinchera adelante de cada pueblo de afuera.
- **Contra ella**: ningún Tanque sale sin 4 a pie a 20 m. Al que se le vienen, se va para atrás; y a los de arriba les tira primero. A la trinchera, Artillería.

## Pantalla
- **Botón**: W, Treparse, sobre una máquina; el cursor es un martillo y dice «la rompen en 0:28». Con el Tejón, J, Trinchera (se arrastra). **Contador**: «Trepados 4 de 8».
- **Avisos**: Están arriba: en {n} segundos la rompen · Hay dos arriba y falta uno · A ésa no se trepa: vuela · Al otro: se te treparon, ¡mandá gente a pie!
- **Tarjeta nueva**: «Su gente a pie aguanta más y sus obreros caminan más rápido. Elegís obreros, marcás una máquina y se le suben: con tres no anda ni tira, y la rompen a martillazos.» Y lo que lee también el rival: «Se le gana con Artillería, y con Tanques que no vayan solos: cuatro a pie bajan a los que se trepan, y a la que se mueve no la alcanzan.»

**Dibujo.** *Hecho*: tropa, Bestia, edificios. *Falta*: el obrero agachado arriba del techo, martillando; la trinchera, con la pieza `camino` y tierra a los lados; el Tejón, con las texturas del Terrier: el mod lo tiene hecho, con la pala (`assets/modelos/ZAL_mecanizada`). Se achica y se pasa al formato del shooter, como dice el marco, parte 3. El escudo, un martillo solo y parado (`src/facciones/ZAL.js:7`). Todo remachado y mecánico: nada de vapor ni galeras, que son otra Albión.

## El código
Falta todo: hoy corre `SOLAS.ZAL`. `src/nucleo/propio/ZAL.js` nace de `COMUN` con `ventaja: VENTAJA.ZAL` y su general.
- **Treparse**: `hace.trepar` con `ib` y `tregua: 1`; ir y martillar es `faena`, con `dana(…, 'maza')`; `paso` cuenta los que están pegados y pone `freno` 0 y `mudo`. No sirve `P.sube`: es sólo para una máquina propia (`partida.js:274`). Así se midió, en `plan/simulador/facciones/campo.mjs`.
- **Trinchera**: una lista en `P.propio`, y `golpe`, que ya le pregunta a las dos leyes: así vale para el que esté adentro, de cualquier bando. El Tejón es el tipo `tej`, al final de `TIPOS`.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola. Usándola, 53 a 60 % contra la misma sin treparse.
- Rompe así de 2 a 6 máquinas por partida, y más de la mitad estaban solas (O).
- Contra Tanques con 4 a pie no conviene nunca, y se ve antes de probar.
- El Tejón suma hasta 4 puntos y sale en más de la mitad de las partidas.

**Tornillo**: la vida de la gente a pie. Si lo que se pasa es el poder, el martillo: con 30 y no 15, cuatro obreros solos rompen un Tanque en 17 s (M).

## Lore
- Las Brigadas del Martillo: «Mineros, tejedores y estibadores que ya saben romper una máquina. Ahora aprenden a hacerlo bajo fuego.» (`docs/enciclopedia/ZAL.md:180`)
- «Traigan martillos. No traigan fuego: los edificios son nuestros.» (`:222`): por eso a los edificios no se trepan. «Ninguna máquina decide por una persona.» (`:126`): adentro de las suyas va siempre alguien.
- El Tejón, «con pala frontal y controles mecánicos» (`militaria.yaml:452`). El obrero más rápido no tiene apoyo en el mod: es nuestro.
- **Nombres**: Tejón, el Blindado (`17_research.yaml:821`) · Terrier, Mastín, Penino y Percherón, ya puestos · faltan en el juego Fusil Arco Largo, Lanzador Pica y Caza Vencejo (`:813-833`), y los de obrero, Cuartel, Fábrica y Pista · en el agua, Telar, Selkie y Páramo.
