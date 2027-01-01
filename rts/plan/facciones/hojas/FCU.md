# FCU · Unión
> Los pueblos le dan más y las etapas le salen menos. Y si tiene plata, tiene soldados: caen del cielo y cobran por minuto.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Cada pueblo le da **24 por minuto**, no 18. El trueque, **75** por cada 100, no 50. Etapas y mejoras, **2 % menos** (5 hasta la pasada 14): Villa 294 c 49 h, Ciudad 539 c 245 h, Meganación 686 c 392 h 245 l. Contra las otras nueve, 54 % (46 a 61) de 190 (M, pasada 14).

## Unidad única: Hard Asset
| Vida | Blindaje | Arma | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|
| 450 (O) | liviano | ninguna | 10 m/s | 160 h; 1 lugar, 25 s (O) | Centro, desde Villa. Uno solo |

**Regla: donde para, se descarga.** Quieto 3 s (O) es un Depósito: los campos a menos de 60 m dejan ahí. No tira ni da refugio. **Es el auto de los contratos**: donde está, cae gente. Reemplazó al Agente, de 80 h y 200 de vida. **Sirve** para abrir un campo lejos sin gastar en un edificio, y para tener dónde bajar.

## Poder: los contratos (W)
1. Se marca un punto **a menos de 25 m del Hard Asset o de un Centro**, y a los 6 s caen. En Campamento, 2 a pie. Desde Villa, 5 a pie; o una máquina, si ya tiene la Fábrica. No hay Nave ni Bestia.
2. Al firmar se paga el **60 % del precio**, de cada recurso su parte. Después, **13 % por minuto** mientras vivan, todo en chatarra.
3. **Una tanda por vez, y dos desde Ciudad**: no se firma otra hasta que de la anterior no quede nadie. Entre una y otra, 15 s.
4. **Sin plata, a los 10 s se van** todos los contratados. Los propios se quedan. También se los puede despedir (J), si no les están tirando.
5. Con el Hard Asset quieto al lado de un **pueblo vacío**, se compra: 200 de chatarra, y 150 más por cada pueblo propio. Tarda 10 s, y si llega alguien armado se cae y vuelve la plata.

| Tanda (P) | Firma | Por minuto |
|---|---|---|
| 2 Fusileros | 72 | 15,6 |
| 5 Fusileros · 5 Antitanques | 180 · 300 | 39 · 65 |
| Tanque (Villa) · Artillería (Ciudad) | 360 · 240 | 78 · 52 |

A los **3:05** ya salió lo mismo que hacerlos; si quedan, sale más caro (P). Contra la misma sin contratos, **47 % de 80** (36 a 58). Con 50 % al firmar, 49; con 8 % por minuto, 51; con más tandas a la vez, 38 (M, 80 cada una). Con el gesto simple de antes: sólo para defenderse, 50 % de 24; a cada rato, 42; sin tope, 17.

## Mal momento y cómo se le gana
**Los 10 s sin plata**, y el rato entre que rompen una tanda y cae la otra. **Sacarle los pueblos**, que es de lo que vive; **cazar el Hard Asset**, que hay uno y no tira; pegarle temprano. Aguantar: el que recula de una tanda le hace pagar el minuto.

**Qué ve el rival.** La sombra del avión en el punto desde 6 s antes, los paracaídas, el auto blanco, un redondel cortado a los pies de cada contratado, y cuánta chatarra le queda para pagarles.

## La computadora
- **Cuándo firma**: le entran a una casa y no le sobra gente (cuenta 180 de tropa ajena a menos de 160 m de un Centro; si lo propio que hay cerca es más de una vez y media eso, no), o el grueso sale a donde lo esperan y hay más de 400 entre los tres recursos y 120 de chatarra. Nunca sin un minuto de sueldos, ni con la plata de la etapa que sigue, salvo que le estén entrando.
- **Qué firma**: a lo que vuela, gente de a pie; a la gente, el Tanque (desde Ciudad); a los Tanques, Antitanques. Todo cae en el borde del Centro que mira para ese lado, y de ahí va con el grueso.
- **Cuándo los echa**: a los 150 s sin pelea, o si de una tanda quedan los restos (menos de 150) y hace falta otra. El que cobró la firma sale 13 % por minuto, y volver a firmarlo, 60: echarlos a los 40 s, como decía acá, salía peor (4 de 12) (M).
- **El Hard Asset**: uno desde Ciudad, al campo que más lejos camina. Sale en 78 de 80 partidas (M). Así, 10 de 20; desde Villa, cerca de la casa, 11 de 20; desde Villa, al campo más lejano, 5 de 20; atrás del grueso, 8 de 20 (M; con tan pocas no se separan, salvo quizás la del 5).
- **Contra ella**: el auto solo vale por cuatro; los pueblos, primero. Mientras compra un pueblo le corren dos al auto, y si no tiene con qué pagar, el asalto espera a que se le vayan.

## Pantalla
- **Botones**: W, Contratar (elige tanda y punto) · J, Despedir. L queda libre. **Contador**: el Libro Mayor, para cuántos minutos alcanza la chatarra con lo que se debe.
- **Avisos**: No alcanza para pagarles: echá a algunos o se van todos · Se fueron {n} · Pueblo comprado, a {por} · Perdiste el Hard Asset. Y un consejo, en la primera pelea en que hay con qué firmar, que enseña la W. *Al otro*: La Unión compra un pueblo, llevá a alguien armado · No les pudo pagar.
- **Tarjeta**: la del inicio, en `src/facciones/FCU.js`.

**Dibujo.** El auto, el avión y su sombra, los paracaídas y el que baja el arma y se va, como estaban. Al plantarse, el auto baja dos patas y abre una caja atrás (`FCU_caja`, 170 triángulos). Se sacó la gota de la firma ajena. `FCU_p.json`, 39 KB: igual que antes.

## El código
La ley, `src/nucleo/propio/FCU.js`, de 289 renglones a 165, con la cabeza de la computadora: parte de `SOLAS.FCU` y sólo dice lo de los contratos y el auto. Las palabras, `src/facciones/FCU.js`; el dibujo, `src/vista/propio/FCU.js`; los casos, `pruebas/propio/FCU.mjs`.
- **Salió**: la caja única, los edificios que caen, la válvula, comprar lo ajeno, que un pueblo a tiros quede de nadie, no curar, irse solos al terminar y su cabeza entera. El trueque, la cura, el Cuartel, la Fábrica y la Pista son los de todas.
- **Hard Asset**: `baja` contesta el auto si está plantado y queda más a mano que un edificio, y `rehaceCampos` cuando para, arranca o cae. No tocó el núcleo.
- **Los edificios**: el Centro, el Depósito, el Arsenal y el Cañón llevan el nombre de sus empresas; para Cuartel, Fábrica y Pista el mod no tiene uno, y van con el de todas.

## Está bien cuando
- Sin firmar nada, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándolos, 53 a 60 % contra la misma sin contratos. **No llega: 47 % de 80 (36 a 58)** (M). La cuenta y lo que se probó, en `EQUILIBRIO.md`.
- Firmar a cada rato no baja de 40 %.
- El Hard Asset sale en más de la mitad (**78 de 80**, M). Cuánto suma no se midió aparte. Nadie le compra un pueblo que tenga dueño.

**Tornillo**: el precio de etapas y mejoras.

## Lore
- «La Unión no tiene servicio militar: contrata.» (`militaria.yaml:140`) «Pocos soldados, el mejor equipo que se puede comprar.» (`docs/enciclopedia/FCU.md:204`)
- De los que traen: «vende un solo producto: la llegada» (`:240`). «Todo tiene precio. Hasta el silencio.» (su lema, en `src/facciones/FCU.js`)
- **Nombres**: Hard Asset (`19_unit_names.yaml:181`) · Obsidian Ledger lleva las cuentas; firman Meridian, Castellane y Halvorsen-Ito · Tanque Apex, Explorador Express Delivery, Nave Blue Chip, Artillería Dividend. No van Pathfinder, Bison ni Eagle Prime: son cosas de verdad.
