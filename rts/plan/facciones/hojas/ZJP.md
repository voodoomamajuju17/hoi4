# ZJP · Shogunato
> Lo que rueda corre y aguanta más, y tres Casas prestan gente que se cobra después.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Lo que rueda y la Bestia andan 15 % más rápido y aguantan 12 % más. Contra las otras nueve, 47 % (37 a 57) de 90 (M).

| | Explorador | Tanque | Artillería | Bestia |
|---|---|---|---|---|
| Vida | 302 (270) | 1.288 (1.150) | 381 (340) | 6.272 (5.600) |
| Paso, m/s | 10,35 (9) | 6,9 (6) | 5,06 (4,4) | 5,75 (5) |

## Unidad única: Ashigaru
| Vida | Blindaje | Arma | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|
| 700 (O) | pesado | la embestida; no tiene cañón | 8,5 m/s (O) | 80 c 160 h 80 l; 2 lugares, 40 s (O) | Fábrica, desde Villa |

**Regla: pega según la velocidad con que choca.** 45 por cada m/s arriba de 2,5: a fondo, 270, lo que aguanta un Explorador común (O). Para llegar a fondo precisa 15 m de carrera (P), y choca una vez cada 9 s. A máquinas y edificios les entra entero; a gente a pie, un cuarto y sólo al que toca. No pisa a nadie y al aire no llega. **Sirve** contra Exploradores (93) y Artillería (83); pierde con Tanques (44) y Antitanques (95), siempre por la misma plata (P). Sus números ya traen la ventaja: en la tabla van 625 de vida y 7,4 m/s.

## Poder: las tres Casas
Llegan ya por el Centro, y se cobran después. Si no hay lugar para todos, no prestan. Una deuda por Casa.
1. **Sakaguchi (W)**: 4 obreros. Se le devuelven 320 de una vez, de lo que más haya, antes de 2:00. Cada préstamo pide 40 más, hasta 560.
2. **Akabane (L)**, desde 2:30: mientras queden pueblos vacíos, 1 Fusilero, y se paga tomando uno en 1:30. Después, 2 Fusileros y 1 Antitanque, y se paga sacándole uno al otro en 3:00.
3. **Kanemura (J)**, desde 4:00: se paga rompiendo 1,3 veces lo que vale, en 2:30. Presta 1 Explorador (180), 2 en Villa (360), 1 Tanque en Ciudad (780), Tanque y Artillería en Meganación (1.300) (P). Obreros y cargueros rotos cuentan la mitad.
4. **Si se paga**, se quedan para siempre y con la vida entera.
5. **Si vence**, sólo los que se deben se vuelven caminando 25 s sin tirar, y se van. Lo ya pagado no se toca.
6. Se pague o no, esa Casa **cierra 2:30**. Y el que rompe algo que todavía se debe se lleva un cuarto de su precio en chatarra.

Contra la misma sin préstamos, 47 % de 64 (35 a 59): con el gesto simple da lo mismo que sin usarlo (M).

## Mal momento y cómo se le gana
Los **25 s en que una Casa cobra**: esa gente va de espaldas. Romperle lo prestado antes de que pague, que además deja chatarra. **Antitanques plantados** contra lo que rueda: a sus Tanques, los de Albión les ganan por 84 (M). Y aguantar hasta que vence.

**Qué ve el rival.** Los tres faroles, con la cuenta corriendo; un farolito arriba de cada prestado; aviso a los 30 y a los 10 s de vencer.

## La computadora
- **La juega**: pide a Sakaguchi apenas puede, a Akabane si hay un pueblo a menos de un minuto, y a Kanemura si tiene cerca para romper 1,3 veces la deuda. Son 0,6 pedidos por minuto y 14 por partida (M). Los Ashigarus, contra campos y cañones, nunca de frente a Antitanques (O).
- **Contra ella**: durante un cobro ataca el doble de seguido, 0,50 contra 0,24 veces por minuto (M).

## Pantalla
- **Botones**: W, J y L, un farol cada uno; el mismo botón paga antes a Sakaguchi. Sin contador aparte: la cuenta va en el farol.
- **Avisos**: Sakaguchi prestó {n} obreros: son {pide} · Kanemura ya está en la puerta: diez segundos · Vino a cobrar: su gente se va · Al otro: esa gente no tira, ¡entrale!
- **Tarjeta nueva**: «Pide prestado cuando hace falta: obreros, soldados o máquinas, que llegan ya. Se pagan juntando, con un pueblo o rompiendo. Si no llega a tiempo, los que debe se van.»

**Dibujo.** *Hecho*: faroles, vela, marcas, el que se va de espaldas (`src/vista/propio/ZJP.js`, `ZJP_p.json`). *Falta*: el Ashigaru, sólo la malla, unos 110 KB, con las texturas del Tanque: dos piernas cortas, un hombro de proa de barco y polvo cuando agarra carrera. El mod tiene uno de dos piernas con ese nombre, `assets/modelos/ZJP_mecha`; se le saca el cañón. Se achica y se pasa al formato del shooter, como dice el marco, parte 3. Al Mecha se le parece, pero le llega a la cintura.

## El código
`Z` es `src/nucleo/propio/ZJP.js` y `V` es `src/facciones/ZJP.js`, de este árbol. Lo medido es la variante `plan/simulador/facciones/poderes/ZH.js`.
- **Sale**: la caja pobre y `da` `Z:16`; no tener Fábrica, Tanque ni Pista `Z:22`, `Z:104-105`; la barcaza `Z:29`, `Z:33`, `Z:125`; arrancar pobre `Z:107`; tomar distinto `Z:109`; el pozo de Sakaguchi `Z:134-136`; mezcla propia `Z:150`.
- **Queda**: prestar, llegar, saldar, cobrar `Z:26-74`; el gesto `Z:85-99`; pedir y pagar `Z:133-143`; romper lo prestado `Z:122-127`; lo que lee la otra `Z:159-166`.
- **Cambia**: la gente, un escalón abajo `Z:18-19`; al cobrar se van sólo los que se deben `Z:46`, `Z:65`; saldar también cierra 2:30 `Z:62`; `segundo` llama primero a la común `Z:114`; textos `V:41-45` y `V:70`, y «Si fallás» deja de contar a los pagados `V:15`.
- **Entra**: `ventaja: VENTAJA.ZJP` y su general (`ventajas.js:23`); el tipo `ash`; el arma de embestir, con su renglón en `CONTRA` (`tablas.js:23-32`) y la cuenta de la velocidad en `golpe`. Ojo: hoy el que ataca frena al llegar, y él no tiene que frenar (`marcha.js`).

## Está bien cuando
- Sin pedir nada, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándolo, 53 a 60 % contra la misma sin préstamos. **Hoy no llega**: se busca con la cabeza de la computadora, no subiendo lo que prestan.
- El Ashigaru suma hasta 4 puntos y sale en más de la mitad de las partidas.
- Ningún pagado se va nunca con un cobro, y en un cobro el otro entra 8 de cada 10 veces.

**Tornillo**: la vida de lo que rueda.

## Lore
- Del que lleva el Libro del Giri: «Nunca cobra una deuda. Solo le recuerda a la gente, muy amablemente, que existe.» (`docs/enciclopedia/ZJP.md:45`)
- «Demasiado Giri debido y nunca pagado: los clanes empiezan a cobrar por su cuenta.» (`:81`)
- **Nombres**: Ashigaru, el Blindado (`17_research.yaml:797`) · Sakaguchi, Akabane y Kanemura, las Casas · por la radio, Tadashi Mori · Kaze Motors, la Fábrica; Tsubame Aero, la Pista (`13_military.yaml:324`).
