# NRE · Neo Imperio Romano
> Los cañones pegan más, la tropa sube de grado antes, y una legión con águila no pierde lo que aprendió.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común. No tiene nada programado: todo entra de cero.

**Ventaja.** La **Artillería** pega 35 % más: 148,5 cada 5 s (110), en 7 m, de 24 a 58 m. **Toda la tropa sube de grado** al romper 1 y 3 veces lo que cuesta, no 2 y 5: el Fusilero, a los 60 y 180; el Antitanque, 100 y 300; el Tanque, 600 y 1.800. Cada grado vale lo de siempre: pega 20 y 40 % más, y le entra 1,15 y 1,3 veces menos. Contra las otras nueve, 48 % (38 a 58) de 90 (M).

## Unidad única: Testudo
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 900 (O) | liviano (O) | bala, 7 cada 1 s (O) | 22 m | 5,5 m/s (O) | 60 c 180 h; 2 lugares, 34 s (O) | Fábrica, desde Villa |

**Regla: los tiros de frente a los que van atrás le pegan a él.** Cubre a la gente a pie propia que esté atrás a menos de 10 m, de lo que venga en 60 grados para cada lado de donde mira: bala, cohete y perforante (O). Le entra lo mismo que le iba a entrar al otro. **De costado, de atrás, de arriba y lo que explota, no lo cubre.** Dos no se suman: cubre el más cercano. Sube de grado como los demás.
**Sirve** para arrimar a la gente. Por la misma plata: solo, pierde con Fusileros por 72 y con Antitanques por 65. Con ocho Fusileros atrás les gana a Fusileros por 33 si todo viene de frente; si la mitad le entra de costado, pierde por 21 (P).

## Poder: el águila (W)
1. Con **6 a 12 a pie** elegidos y juntos se forma una **legión**, con número y águila: I, V y XII. Cuesta 100 c y **8 s plantados sin tirar**. Si se mueven, no se forma y vuelve la plata.
2. Una en el Campamento, dos en Villa y tres desde Ciudad (O).
3. **Todos tienen el grado que ya alcanzó la mitad.** Ese grado es del águila: aunque mueran los que lo ganaron, no baja mientras quede uno.
4. **Reponer**: con la legión elegida, la W suma a los de a pie que estén al lado, hasta 12. El nuevo recibe el grado a los 60 s.
5. Un clic los agarra a todos y van al paso del más lento. No se separan.
6. **Si cae entera se pierde el águila, con su grado.** Se puede formar otra, desde cero.

Con el primer grado, 6 pelean como 7 y 12 como 14; con el segundo, como 8 y 16 (P). **Sin medir.**

## Mal momento y cómo se le gana
**Los 8 s mientras se forma**: están juntos, quietos y no tiran; ahí, Artillería. **Contra los cañones, Naves y Tanques**, que se les meten abajo de los 24 m: los Tanques del Imperio les ganan por 63 (M). Y **no darle peleas de a poco**, que es como sube de grado: o todo junto o nada. A la legión, matarla entera; dejar dos vivos le guarda el grado. Al Testudo, por el costado.

**Qué ve el rival.** El águila en su palo arriba del grupo, con el número y los galones; un aro que se cierra en el piso mientras se forma; el aviso cuando sube y cuando cae.

## La computadora
- **La juega**: forma la primera con los ocho primeros de a pie, en casa y sin nadie a 60 m. Repone después de cada pelea. Cuando a una le quedan tres, la trae para atrás: vale más el águila que los tres. La Artillería va atrás de la legión, y el Testudo adelante (O).
- **Contra ella**: al que se está formando le entra; entre dos grupos, primero termina la legión que ya está por caer.

## Pantalla
- **Botón**: W, Águila; con una legión elegida, dice Reponer. J y L no se usan. **Contador**: una tarjeta por legión, con número, cuántos quedan y el grado.
- **Avisos**: Legión {n} formada · La {n} es veterana · Le quedan {k} a la {n}: sacala · Cayó el águila de la {n}. *Al otro*: Roma está formando una legión, ¡entrale! · Le tiraste el águila.
- **Tarjeta**: «Sus cañones pegan más y su tropa aprende antes. Un grupo a pie con águila guarda lo aprendido: el nuevo que entra sabe lo que ya sabe la mitad. Si cae entera, se pierde todo.»

**Dibujo.** *Hecho*: nada suelto; sirven el cartel con el número de los borradores (`borradores/NRE.src-vista-propio.js:16`) y el color de los galones. *Falta*: el águila, chica, de aluminio, de perfil y con las alas cerradas, en un palo de campaña; el aro que se cierra; y el Testudo, sólo la malla, unos 110 KB, con las texturas del Tanque: el mod lo tiene hecho (`assets/modelos/NRE_mecanizada`), un caparazón de chapas encimadas, y se le agrega una pared de escudos adelante, que se abre al parar. Se achica y se pasa al formato del shooter, como dice el marco, parte 3. Sin siglas, haces de varas, brazos en alto ni penachos.

## El código
Los borradores son de la Roma vieja. **No va** nada de lo que sacaba: sin Huertas ni Explorador, sólo legiones, acampar, tierra pelada, Colonia, y la Famosa que no obedece.
- **Sirve** de `borradores/NRE.src-nucleo-propio.js`: los números `:21`, de quién es cada uno `:27`, sacar al que cae `:168-169`. De `borradores/NRE.src-facciones.js`: las tarjetas `:48` y el clic que agarra a todos `:55`.
- **Entra** en `src/nucleo/propio/NRE.js`: `ventaja: VENTAJA.NRE` y su general (`ventajas.js:24`); el verbo `aguila` con los elegidos; la legión en `P.propio[b].leg` y su número en `P.marca`; el grado, escrito en `P.galon` una vez por segundo, sin tocar lo que cada uno lleva ganado (`partida.js:105-107`).
- **Gancho nuevo para el Testudo**: `golpe` sólo cambia cuánto entra, no a quién (`combate.js:119`). Hace falta uno más, `tapa(P, b, g)`, que devuelva a quién le pega; el de las otras nueve devuelve al mismo. El Testudo es el tipo `tes`, al final de `TIPOS`, y a mano en `TROPA` (`ventajas.js:10`), para que suba de grado como los demás.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola; y con `tapa` puesto, las otras nueve también.
- Usándola, 53 a 60 % contra la misma sin águila, en 60 partidas o más.
- El Testudo solo pierde con lo mismo de plata; con gente atrás gana de frente y pierde de costado. Suma hasta 4 puntos y sale en más de la mitad.
- Mientras se forma, el otro entra 8 de cada 10 veces.

**Tornillo**: lo que pega la Artillería.

## Lore
- «Cada legión vuelve a tener su águila, y perderla es la peor deshonra.» (`docs/enciclopedia/NRE.md:212`)
- «Marchamos con el águila adelante. Es de aluminio y pesa menos que mi mochila. Igual nadie quiere ser el que la pierda.» (`:286`)
- «Las legiones vuelven a entrenar formaciones cerradas con escudos.» (`:142`) Las legiones «son infantería pesada con mucha artillería de cohetes» (`militaria.yaml:67`).
- **Nombres**: Testudo (`17_research.yaml:1013`) · I Italica, de Flavius Arbogast; V Macedonica, de Irina Vasilescu; XII Fulminata, de Kerem Aydın · Explorador Speculator, que hoy no tiene nombre (`:1012`).
