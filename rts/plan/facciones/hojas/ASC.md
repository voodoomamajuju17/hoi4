# ASC · Comuna
> Un obrero robot de regalo cada tres minutos, torres que pegan más, y una sobrecarga que se paga durmiendo.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Cada **150 s** sale solo un obrero robot del Centro; sin lugar, espera en la puerta. **Nido y Cañón** aguantan y pegan 25 % más: el Nido, 1.500 de vida (1.200) y 28,75 cada 0,4 s (23); el Cañón, 2.500 (2.000) y 287,5 cada 2,2 s (230). Contra las otras nueve, 49 % (42 a 56) de 250 (M, pasada 14). A los 10:00 tiene 27 obreros, 3 más que las otras (M, 90 partidas).

## Unidad única: Vigía
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 400 (O) | liviano | bala, 23 cada 0,4 s, también al aire | 35 m | 3,5 m/s (O) | 60 c 220 h 60 l; 2 lugares, 40 s (O) | Fábrica, desde Villa |

**Regla: caminando no tira; plantada, es un Nido.** Con la J, tarda 3 s en plantarse y 3 en levantarse (O); la que va a atacar o avanza y se cruza con alguien se planta sola, y la que se manda a otro lado se levanta sola. Plantada en casa o en un pueblo **ocupa un lugar de defensa** (hay 4 y 2); en campo abierto entran dos en total. No lleva el 25 % de la ventaja. **Sirve** para tener pueblos y correr a las Naves. Por la misma plata, ya plantada: les gana a Fusileros por 43 y a Exploradores por 52; pierde con Antitanques por 75, con Tanques por 94 y con Artillería, que le tira de más lejos, por 100 (M, 6 peleas cada una).

## Poder: la Sobrecarga (W apretada 1 s)
1. **20 s**: toda la tropa pega **30 % más**. Obreros y edificios, no.
2. Después, **25 s de apagón**: se duerme la mitad de la tropa, contando lugares, empezando por **la que está más cerca de la casa del otro**. Dormida no anda ni tira, y le pegan igual.
3. Una vez prendida, no se corta.
4. Se puede desde los 2:30, y otra vez **90 s después de que vuelve la luz**.

No se paga con plata, y crece sola: con más tropa pega más y se duerme más. En una pelea pareja de 2.400 por lado, a pie y con Tanques, termina **26 a favor** si se aprieta cuando conviene (29 al primer tiro); sin usarla, 4. Si el otro recula 20 s y vuelve, **46 en contra** (M, 12 peleas por renglón, con la ley de hoy; el papel daba 30, 9 y 24 en contra).

**Lo que se les manda a los dormidos vale**: lo hacen cuando vuelve la luz. Negarlo, como decía esta hoja, era un cartel rojo por cada clic, y al despertar había que mandar todo de nuevo. La mitad se redondea para arriba: con uno solo, se duerme ése.

## Mal momento y cómo se le gana
**El apagón.** Recular los 20 s y volver cuando se duermen: es lo que da 46 en contra. En la economía, **los pueblos y los campos de afuera**, que las torres de casa no cuidan. A torres y Vigías, Artillería.

**Qué ve el rival.** La tropa al rojo y con vapor desde el primer segundo, y un reloj en el Centro. Después, media base a oscuras y los dormidos caídos y grises.

## La computadora
- **La juega**: sólo en pelea de verdad: más de 500 enfrente, entre 0,9 y 1,8 veces lo suyo, a menos de 36 m, y con el 85 % de su tropa ahí. Fuera de eso no rinde (M, ley vieja). En los últimos segundos trae para atrás a los de adelante. Vigías: una por pueblo propio, del más lejano al más cercano, plantada 10 m adelante; la que sobra, en casa; con poca vida vuelve (O). Con menos de dos Artillerías hace una sola.
- **Contra ella**: si la ve al rojo y puede, recula 20 s, hasta 100 m, y vuelve a lo que estaba (`trato.recula`): reculó en 21 de 28 (M). El Fácil no se da cuenta, y en su casa nadie recula.

## Pantalla
- **Botón**: W, Sobrecarga, apretada 1 s para que no salga sin querer. J, Plantar o Levantar, apagado mientras no haya una Vigía elegida; L no se usa. **Sin contador**: el botón lleva el reloj, 20, 25 y 90, y se pone verde cuando es el momento. La primera vez que conviene, un consejo la enseña.
- **Avisos**: Al rojo 20 s: antes de que se corte, traé a los de adelante · Se cortó la luz: duerme la mitad · Volvió la luz. *Al otro*: Retrocedé 20 s y se le corta · Pegales a los dormidos.
- **Tarjeta nueva**: «Cada tres minutos le sale un robot gratis, y sus torres aguantan y pegan más. En un apuro sobrecarga la red: 20 segundos pegando más, y después se le duerme media tropa.»

**Dibujo.** *Hecho*: el Centro con las ventanas prendidas, fuego y vapor en las chimeneas y el reloj arriba; la tropa con brasa, vapor y un aro naranja; cuerpo caído y gris, y las luces que se cortan de adentro para afuera (`src/vista/propio/ASC.js`). La Vigía: la malla del mod con sus seis patas, dos niveles de 2.500 y 1.000 triángulos y las texturas del Explorador, 137 KB con el retrato (M). Plantándose, un anillo a los pies que se cierra en 3 s; plantada, el anillo entero; caminando no apunta. Al escudo se le sacan los cuatro brazos.

## El código
`A` es `src/nucleo/propio/ASC.js` y `V` es `src/facciones/ASC.js`.
- **Hecho**, rehecho desde la común: la ventaja (`SOLAS.ASC`), y encima `golpe`, `paso`, `segundo`, `contesta`, `hace.carga`, `pesa`, `trato` y el gesto de su general. Los números, en `HOJA` y en `IA`, arriba de todo de `A`. Lo que tenía antes (Cómputo, Datacenters, Desguace) está en git, `86266a6`.
- **La Vigía**: el tipo `vig`; `hace.planta` la planta o la levanta; `usados` y `cuentaVig` la cuentan con los Nidos; `maneja` y `va`, la computadora. Dormida sigue plantada.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándola, 53 a 60 % contra la misma sin ella (hoy, 56 % de 80, 45 a 67); en la pelea pareja, cerca de 30 a favor, y bien en contra si el otro recula.
- La Vigía suma hasta 4 puntos y sale en más de la mitad. **Hoy** (M): 45 % de 40 en la Estepa (31 a 60) y 6 de 10 en El Estrecho, contra la misma sin ella: no se nota; sale en las 50, 3 por partida. Nunca hay más de 4 en casa, 2 por pueblo y 2 afuera, contando los Nidos y Cañones.
- En el apagón, el otro entra 8 de cada 10 veces (hoy, 20 de 28).

**Tornillo**: cada cuánto sale el robot.

## Lore
- «Los datacenters funcionan al rojo. Todo va más rápido, hasta que algo se funde.» Es la *Sobrecarga Controlada* (`docs/enciclopedia/ASC.md:99`).
- «Los drones caminan la primera línea, las torretas sostienen las trincheras…» (`:77`). Tiene «una de las mejores defensas aéreas del mundo» (`militaria.yaml:129`).
- **Nombres**: Vigía (`17_research.yaml:864`) · el robot, Autómata · por la radio, PLAN-41, que «no decide nada: propone» (`ASC.md:272`) · «Nadie sobra. Nada se pierde.»
