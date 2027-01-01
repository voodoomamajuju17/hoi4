# NAS · Reino Celeste
> Naves antes y más baratas, y una luz que ayuda a los suyos y encandila a los otros.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Pista y Nave desde **Villa**, no Ciudad. La Pista sale la mitad, 120 h 40 l (240 y 80); la Nave, 30 % menos, 35 c 140 h 140 l (50, 200 y 200). La Nave aguanta 25 % más: 788 de vida, no 630. Contra las otras nueve, 54 % (47 a 61) de 270 (M, pasada 14).

## Unidad única: Hijos del Cóndor
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 165 cada uno | a pie | bala, 9,5 cada 1 s | 27 m | 4,6 m/s | 150 c 60 h 90 l los cuatro; 4 lugares | Pista, desde Ciudad |

Son cuatro Fusileros (O), un cuarto más caros. **Regla**: con Mayús+U (la U sola es de la Huerta) se marca un punto, se paga, y a los 6 s caen ahí; salen de la Pista libre más cercana. Tiene que ser **fuera de los 110 m de la casa del otro**; en el resto del campo, donde sea: hoy se ve todo, no hay niebla. Esa Pista queda 45 s sin sacar nada (O). Si no hay lugar, vuelve la plata. **Sirven** para cortar obreros, bajar cañones y tomar el pueblo de atrás: por la misma plata le ganan a Antitanques por 85, y pierden con Exploradores por 23, Fusileros por 59, Tanques por 65 y Artillería por 87 (M, 6 peleas cada una).

## Poder: la luz (W)
1. El Centro y cada **Templo** (90 h, 20 s, 700 de vida) guardan 20 de luz. Llenarse tarda 40 s. Entran 2 Templos en Campamento, 3 en Villa y 4 desde Ciudad (O).
2. Se marca un punto y **todos los espejos van ahí**: un solo redondel de 10 m de radio, que corre a 20 m/s. Llega a 130 m de un espejo, y a 210 si el Templo está en una loma.
3. **Alumbrar** gasta 1 por segundo: el campo propio rinde ×1,2 (era 1,3 hasta la pasada 14), la tropa propia se cura 3 % por segundo, y un pueblo vacío se toma en 20 s.
4. **Cegar**, con otro clic encima del enemigo: adentro no tira nadie de ellos. Pide 30 y gasta 10 por segundo; con todos los Templos de cada etapa son 5, 7 y 9 s. No ciega Centros ni pueblos, y en la tregua (2:30) no se puede.
5. Se corta sola en 10. Con la W apretada 1 s usa también ese fondo, un segundo más, y después quedan **20 s sin luz: el Sol Hambriento**.
6. Si cae un Templo, se va con su parte de la luz.

Contra la misma sin luz, 56 % de 80 (45 a 66) (M, pasada 11).

## Mal momento y cómo se le gana
El Sol Hambriento, y todo rato con menos de 30, que no ciega. **Salir del redondel**, que se ve venir. Romper dos Templos: la ceguera baja de 9 a 5 s (M). **A las Naves, Fusileros** al lado de la tropa y un Nido en casa: pierden por 81, y con Antitanques de Albión, por 89; con Tanques y Fusileros, por 19 (M).

**Qué ve el rival.** Los hilos de luz, el redondel, el disco con lo que queda, los espejos apagados. De los que caen, la sombra en el punto 6 s antes.

## La computadora
- **La juega**: Templos a 0:25, 1:35, 5:30 y 10:00, si la etapa deja. La luz vive en su mejor campo; en la pelea ciega al grupo que más plata junta; el fondo no lo usa. Son 6,3 gestos por minuto (M, 80 partidas); el tope es 12. Cóndores: a un campo del otro lejos de su casa y con obreros, a la Artillería que nos tira, al pueblo vacío al que no va nadie o al lado del grueso que está peleando. Los que cayeron solos rompen obreros y Artillería 45 s y vuelven con los suyos (O). Después de la primera tanda, espera a tener dos Artillerías.
- **Contra ella**: sale del redondel y va primero a los Templos. En el Sol Hambriento la tropa del Reino le pesa 0,7 (O): se queda peleando o avanza en 19 de 20, y sin eso en 24 de 32 (M). Como la computadora del Reino no usa el fondo, se midió gastándoselo a propósito.

## Pantalla
- **Botones**: W, Luz (punto; apretada, el fondo) · J, Apagar · L, Templo · Mayús+U, Cóndores (punto), con el reloj de los 6 s y el de la Pista. **Contador**: el disco, con la raya en 30.
- **Avisos**: Encandilaste a {n} · Te encandilan a {n}: sacalos del redondel · Están a oscuras, es ahora · Cayó el Templo del Lago.
- **Tarjeta**: la que está en `src/facciones/NAS.js`. **Consejo**: si a los 20 s no tocó la W, uno le dice qué hace.

**Dibujo.** *Hecho*: Templo, espejos, hilos, redondel, Sol Hambriento (`src/vista/propio/NAS.js`, `public/edificios/NAS_p.json`). Los Cóndores: la Nave de hoy llega de la Pista y larga cuatro sogas; en el suelo, el círculo que se llena y los segundos. Los cuatro son el Fusilero con una capa verde de franja del bando y cuello blanco: 4 KB (M).

## El código
`src/nucleo/propio/NAS.js` es la ley: `SOLAS.NAS` (la común con su ventaja y su general) y la luz encima. Los textos, en `src/facciones/NAS.js`; el dibujo, en `src/vista/propio/NAS.js`.
- **Salieron** el obrero de menos, las Herramientas que faltaban, el Tanque en Ciudad, la mezcla y el reparto propios, los pueblos que rendían la mitad y que la tropa no tomara ni se curara.
- **Curar y tomar**: lo mejor entre la común y la luz, sin sumarse. Con tropa al lado el pueblo sale en 15 s; con la luz sola, en 20.
- **El campo alumbrado se gasta como cualquiera**: baja lo que se le saca. Antes no se gastaba, y con eso la luz ganaba de más (70 % de 40, pasada 11 de `EQUILIBRIO.md`).
- **Los Hijos del Cóndor**: `hace.salto` y el tipo `con`. Los que están cayendo, en `X.caen`, y ya cuentan para el lugar; la Pista, muda hasta `P.vence`. En la computadora, `adonde`, `tira` y `mandados`.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándola, 53 a 60 % contra la misma sin luz, en 60 partidas o más; contra las otras, 42 a 58.
- Los Cóndores suman hasta 4 puntos y la computadora los saca en más de la mitad. **Hoy** (M): 51 % de 40 en la Estepa (36 a 66) y 5 de 10 en El Estrecho, contra la misma sin ellos: no se nota; salen en 37 de 50, seis soldados por partida.
- En el Sol Hambriento, el otro entra 8 de cada 10 veces.

**Tornillo**: el precio de la Nave, y **casi no mueve nada**: con la luz puesta, contra las otras nueve, a mitad de precio daba 61, a 0,6 dio 57 y 66, y a 0,7 da 58 (M, 90 a 180 partidas cada una, pasada 12). Lo que hay que tocar es la luz: de ×1,3 a ×1,2 lo que rinde el campo, de 64 a 59 (M, 90 y 90, pasada 14), que es menos que el error. Si hay que bajarla más, ×1,1, o un Templo menos. Ojo con el agua: la Nave común le gana por 100 a Submarino y Crucero, y pierde con la Escolta por 77 (M, `rts/plan/AGUA.md:77-88` del repositorio). Acá sale 30 % menos: hay que medirlo.

## Lore
- «Los tiltrotores del Sol los dejan del otro lado de cualquier cordillera: caen en silencio desde seis mil metros, cortan el camino y se van antes de que el enemigo entienda dónde terminaba la montaña.» (`docs/enciclopedia/NAS.md:233`)
- «Los templos están vacíos de luz. Los sacerdotes hablan de castigo.» (`:78`). Su aviación «es la mejor de Sudamérica» (`militaria.yaml:171-172`).
- **Nombres**: Kuntur, la Nave · Templos del Lago, de la Costa, del Ecuador, Blanco y del Desierto · por la radio, Atoc Yupanqui. No se dibuja un cóndor con las alas abiertas.
