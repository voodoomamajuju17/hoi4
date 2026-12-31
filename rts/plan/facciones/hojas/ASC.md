# ASC · Comuna
> Un obrero robot de regalo cada tres minutos, torres que pegan más, y una sobrecarga que se paga durmiendo.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Cada **180 s** sale solo un obrero robot del Centro; sin lugar, espera en la puerta. **Nido y Cañón** aguantan y pegan 25 % más: el Nido, 1.500 de vida (1.200) y 28,75 cada 0,4 s (23); el Cañón, 2.500 (2.000) y 287,5 cada 2,2 s (230). Contra las otras nueve, 48 % (38 a 59) de 90. A los 10:00 tiene 2,5 obreros más (M).

## Unidad única: Vigía
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 400 (O) | liviano | bala, 23 cada 0,4 s, también al aire | 35 m | 3,5 m/s (O) | 60 c 220 h 60 l; 2 lugares, 40 s (O) | Fábrica, desde Villa |

**Regla: caminando no tira; plantada, es un Nido.** Tarda 3 s en plantarse y 3 en levantarse (O). Plantada en casa o en un pueblo **ocupa un lugar de defensa** (hay 4 y 2); en campo abierto entran dos en total. No lleva el 25 % de la ventaja. **Sirve** para tener pueblos y correr a las Naves. Por la misma plata, ya plantada: les gana por 53 a Fusileros y a Exploradores; pierde con Antitanques por 70, con Tanques por 94 y con Artillería, que le tira de más lejos, por 100 (M, 6 peleas cada una).

## Poder: la Sobrecarga (W apretada 1 s)
1. **20 s**: toda la tropa pega **30 % más**. Obreros y edificios, no.
2. Después, **25 s de apagón**: se duerme la mitad de la tropa, contando lugares, empezando por **la que está más cerca de la casa del otro**. Dormida no anda ni tira, y le pegan igual.
3. Una vez prendida, no se corta.
4. Se puede desde los 2:30, y otra vez **90 s después de que vuelve la luz**.

No se paga con plata, y crece sola: con más tropa pega más y se duerme más. En una pelea pareja de 2.400 por lado, a pie y con Tanques, termina 30 a favor; sin usarla, 9. Si el otro recula 20 s y vuelve, 24 en contra (M). Con la mitad más, como está programada, daba 43 (M).

## Mal momento y cómo se le gana
**El apagón.** Recular los 20 s y volver cuando se duermen: es lo que da 24 en contra. En la economía, **los pueblos y los campos de afuera**, que las torres de casa no cuidan. A torres y Vigías, Artillería.

**Qué ve el rival.** La tropa al rojo y con vapor desde el primer segundo, y un reloj en el Centro. Después, media base a oscuras y los dormidos caídos y grises.

## La computadora
- **La juega**: sólo en pelea de verdad: más de 500 enfrente, entre 0,9 y 1,8 veces lo suyo, a menos de 36 m, y con el 85 % de su tropa ahí. Fuera de eso no rinde (M, ley vieja). En los últimos segundos trae para atrás a los de adelante. Vigías: una por pueblo propio que esté lejos (O).
- **Contra ella**: si la ve al rojo y puede, recula 20 s y vuelve con todo.

## Pantalla
- **Botón**: W, Sobrecarga, apretada 1 s para que no salga sin querer. J y L no se usan. **Sin contador**: el botón lleva el reloj, 20, 25 y 90.
- **Avisos**: Al rojo 20 s: antes de que se corte, traé a los de adelante · Se cortó la luz: duerme la mitad · Volvió la luz. *Al otro*: Retrocedé 20 s y se le corta · Pegales a los dormidos.
- **Tarjeta nueva**: «Cada tres minutos le sale un robot gratis, y sus torres aguantan y pegan más. En un apuro sobrecarga la red: 20 segundos pegando más, y después se le duerme media tropa.»

**Dibujo.** *Hecho*: rojo, vapor, cuerpo caído y gris, luces que se cortan de adentro para afuera (`v2/ASC/rts/src/vista/propio/ASC.js`). Hoy el reloj y el rojo salen de los Datacenters: **pasan al Centro**. *Falta*: la Vigía, sólo la malla, unos 110 KB, con las texturas del Tanque: camina en patas y se sienta para tirar. El mod tiene hecho uno así, `assets/modelos/ASC_mecanizada`. Se achica y se pasa al formato del shooter, como dice el marco, parte 3. Al escudo se le sacan los cuatro brazos.

## El código
`A` es `src/nucleo/propio/ASC.js` y `V` es `src/facciones/ASC.js`.
- **Sale** el Cómputo entero: la cuenta `A:34-37`; prender y apagar `A:58-102`; caja, cosas, cupo, Desguace y arranque `A:148-162`; `da` y `miedo` en 0 `A:146`; tomar y curar distinto `A:164`, `A:189`; romper un Datacenter `A:191`, `A:225`; trueque sin comida `A:196`; guerra, trabajo y todos `A:201-211`; mezcla propia `A:218`. De la pantalla, `V:104-105`, `V:109`, los botones y el contador `V:112-129`, `V:131-137`, y PLAN-41 proponiendo.
- **Queda**: `enCarga` y `enApagon` `A:45`; la pelea que la justifica `A:47`, `A:117-122`; el corte `A:108-112`; el reloj `A:173-175`; las órdenes a dormidos `A:195-197`, `A:220`; retirarse al final `A:127-129`; dormidos quietos y sin tirar `A:170`; `pesa` `A:223` y que la otra espere `A:227`; avisos `V:106-108`.
- **Cambia**: `golpe` 1,5 a 1,3 `A:22`, y sólo para tropa `A:192`; prenderla no despierta a nadie `A:104-106`; el corte duerme tropa y no obreros `A:110`; `segundo` llama primero a la común `A:173`; el botón pasa de la J apretada a la W `V:119-120`.
- **Entra**: `ventaja: VENTAJA.ASC` y su general (`ventajas.js:21`); el robot ya lo hace `COMUN.segundo` (`comun.js:69`); el tipo `vig`, con su orden de plantarse, y que `guardias` y `cuentaDe` la cuenten (`edificios.js:39-46`).

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándola, 53 a 60 % contra la misma sin ella; en la pelea pareja, cerca de 30 a favor y 24 en contra.
- La Vigía suma hasta 4 puntos y sale en más de la mitad. Nunca hay más de 4 en casa, 2 por pueblo y 2 afuera, contando los Nidos y Cañones.
- En el apagón, el otro entra 8 de cada 10 veces.

**Tornillo**: cada cuánto sale el robot.

## Lore
- «Los datacenters funcionan al rojo. Todo va más rápido, hasta que algo se funde.» Es la *Sobrecarga Controlada* (`docs/enciclopedia/ASC.md:99`).
- «Los drones caminan la primera línea, las torretas sostienen las trincheras…» (`:77`). Tiene «una de las mejores defensas aéreas del mundo» (`militaria.yaml:129`).
- **Nombres**: Vigía (`17_research.yaml:864`) · el robot, Autómata · por la radio, PLAN-41, que «no decide nada: propone» (`ASC.md:272`) · «Nadie sobra. Nada se pierde.»
