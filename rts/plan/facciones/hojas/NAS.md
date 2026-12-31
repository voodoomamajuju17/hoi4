# NAS · Reino Celeste
> Naves antes y a mitad de precio, y una luz que ayuda a los suyos y encandila a los otros.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Pista y Nave desde **Villa**, no Ciudad, y a mitad de precio: Pista 120 h 40 l (240 y 80), Nave 25 c 100 h 100 l (50, 200 y 200). La Nave aguanta 25 % más: 788 de vida, no 630. Contra las otras nueve, 49 % (39 a 59) de 90 (M).

## Unidad única: Hijos del Cóndor
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 165 cada uno | a pie | bala, 9,5 cada 1 s | 27 m | 4,6 m/s | 150 c 60 h 90 l los cuatro; 4 lugares | Pista, desde Ciudad |

Son cuatro Fusileros (O), un cuarto más caros. **Regla**: con la Pista elegida se marca un punto, se paga, y a los 6 s caen ahí. Tiene que ser **fuera de los 110 m de la casa del otro**; en el resto del campo, donde sea: hoy se ve todo, no hay niebla. Esa Pista queda 45 s sin sacar nada (O). Si no hay lugar, vuelve la plata. **Sirven** para cortar obreros, bajar cañones y tomar el pueblo de atrás: por la misma plata le ganan a Antitanques por 88 y pierden con Fusileros por 49 (M, 6 peleas cada una).

## Poder: la luz (W)
1. El Centro y cada **Templo** (90 h, 20 s, 700 de vida) guardan 20 de luz. Llenarse tarda 40 s. Entran 2 Templos en Campamento, 3 en Villa y 4 desde Ciudad (O).
2. Se marca un punto y **todos los espejos van ahí**: un solo redondel de 10 m de radio, que corre a 20 m/s. Llega a 130 m de un espejo, y a 210 si el Templo está en una loma.
3. **Alumbrar** gasta 1 por segundo: el campo propio rinde ×1,3, la tropa propia se cura 3 % por segundo, y un pueblo vacío se toma en 20 s.
4. **Cegar**, con otro clic encima del enemigo: adentro no tira nadie de ellos. Pide 30 y gasta 10 por segundo; con todos los Templos de cada etapa son 5, 7 y 9 s. No ciega Centros ni pueblos, y en la tregua (2:30) no se puede.
5. Se corta sola en 10. Con la W apretada 1 s usa también ese fondo, un segundo más, y después quedan **20 s sin luz: el Sol Hambriento**.
6. Si cae un Templo, se va con su parte de la luz.

Contra la misma sin luz, 58 % de 24 (39 a 76) (M).

## Mal momento y cómo se le gana
El Sol Hambriento, y todo rato con menos de 30, que no ciega. **Salir del redondel**, que se ve venir. Romper dos Templos: la ceguera baja de 9 a 5 s (M). **A las Naves, Fusileros** al lado de la tropa y un Nido en casa: pierden por 66, y con Antitanques en el grupo por 82; a Tanques con Fusileros solos les ganan por 50 (M).

**Qué ve el rival.** Los hilos de luz, el redondel, el disco con lo que queda, los espejos apagados. De los que caen, la sombra en el punto 6 s antes.

## La computadora
- **La juega**: Templos a 0:25, 1:35, 5:30 y 10:00, si la etapa deja. La luz vive en su mejor campo; en la pelea ciega al grupo que más plata junta; el fondo no lo usa. Son 9 gestos por minuto (M, con la ley vieja); el tope es 12. Cóndores, a un campo o un pueblo sin defensa (O).
- **Contra ella**: sale del redondel y va primero a los Templos. Falta que entre en el Sol Hambriento: hoy, 0 de 19 (M).

## Pantalla
- **Botones**: W, Luz (punto; apretada, el fondo) · J, Apagar · L, Templo. **Contador**: el disco, con la raya en 30.
- **Avisos**: Encandilaste a {n} · Te encandilan a {n}: sacalos del redondel · Están a oscuras, es ahora · Cayó el Templo del Lago.
- **Tarjeta nueva**: «En su campo la luz rinde más, a su tropa la cura y al enemigo lo deja ciego. Si la gasta hasta el fondo, 20 segundos a oscuras.»

**Dibujo.** *Hecho*: Templo, espejos, hilos, redondel, Sol Hambriento (`src/vista/propio/NAS.js`, `public/edificios/NAS_p.json`). *Falta*: la bajada. La nave del shooter pesa 393 KB de malla y 510 de texturas (M) y no entra. Lo más barato: los trae la Nave de hoy, que ya se llama Kuntur y ya está cargada, con cuatro sogas, y los cuatro son el Fusilero con una capa clara.

## El código
`N` es `src/nucleo/propio/NAS.js` y `V` es `src/facciones/NAS.js`, de este árbol.
- **Sale**: `menos` y `da` `N:18`; mezcla y reparto propios `N:139-140`; `da` y `seQueda: false` `N:144`; `manera` y `sirve` `N:146`; sin Herramientas y Tanque en Ciudad `N:149-150`; el obrero menos `N:154`.
- **Queda**: espejos y rayo `N:32-74`; gesto `N:101-137`; lomas `N:151`; gasto, ceguera y Sol Hambriento `N:163-176`; caída `N:180-182`; `pesa`, `flanco` y `trato` `N:186-188`.
- **Cambia**: `rinde` 1,6 a 1,3 `N:16`; tope de Templos por etapa `N:14` y `N:151`; curar `N:158` y tomar `N:160`, lo mejor entre la común y la luz: la tropa vuelve a hacer las dos cosas; textos `V:102-104`, `V:134-136`.
- **Entra**: `ventaja: VENTAJA.NAS` y su general (`ventajas.js:26`, `:44-45`); el tipo `con`, al final de `TIPOS`, y su orden desde la Pista. Así, sin los Cóndores, ya se midió.

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándola, 53 a 60 % contra la misma sin luz, en 60 partidas o más; contra las otras, 42 a 58.
- Los Cóndores suman hasta 4 puntos y la computadora los saca en más de la mitad.
- En el Sol Hambriento, el otro entra 8 de cada 10 veces.

**Tornillo**: el precio de la Nave. Ojo con el agua: la Nave común le gana por 100 a Submarino y Crucero, y pierde con la Escolta por 77 (M, `rts/plan/AGUA.md:77-88` del repositorio). Acá cuesta la mitad: hay que medirlo.

## Lore
- «Los tiltrotores del Sol los dejan del otro lado de cualquier cordillera: caen en silencio desde seis mil metros, cortan el camino y se van antes de que el enemigo entienda dónde terminaba la montaña.» (`docs/enciclopedia/NAS.md:233`)
- «Los templos están vacíos de luz. Los sacerdotes hablan de castigo.» (`:78`). Su aviación «es la mejor de Sudamérica» (`militaria.yaml:171-172`).
- **Nombres**: Kuntur, la Nave · Templos del Lago, de la Costa, del Ecuador, Blanco y del Desierto · por la radio, Atoc Yupanqui. No se dibuja un cóndor con las alas abiertas.
