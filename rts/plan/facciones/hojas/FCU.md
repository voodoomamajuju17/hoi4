# FCU · Unión
> Los pueblos le dan más y las etapas le salen menos. Y si tiene plata, tiene soldados: caen del cielo y cobran por minuto.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Cada pueblo le da **24 por minuto**, no 18. El trueque, **75** por cada 100, no 50. Etapas y mejoras, **5 % menos**: Villa 285 c 48 h, Ciudad 523 c 238 h, Meganación 665 c 380 h 238 l. Contra las otras nueve, 59 % (49 a 68) de 90; con todo lo que se jugó, 55 % de 226 (48 a 61) (M). Es la que más cerca del borde quedó.

## Unidad única: Hard Asset
| Vida | Blindaje | Arma | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|
| 450 (O) | liviano | ninguna | 10 m/s | 160 h; 1 lugar, 25 s (O) | Centro, desde Villa. Uno solo |

**Regla: donde para, se descarga.** Quieto 3 s (O) es un Depósito: los campos a menos de 60 m dejan ahí. No tira ni da refugio. **Es el auto de los contratos**: donde está, cae gente. Reemplaza al Agente de hoy, de 80 h y 200 de vida. **Sirve** para abrir un campo lejos sin gastar en un edificio, y para tener dónde bajar.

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

A los **3:05** ya salió lo mismo que hacerlos; si quedan, sale más caro (P). Contra la misma sin contratos: sólo para defenderse, 50 % de 24 (31 a 69); a cada rato, 42 % de 24 (24 a 61); sin el tope de tandas, 17 % (M).

## Mal momento y cómo se le gana
**Los 10 s sin plata**, y el rato entre que rompen una tanda y cae la otra. **Sacarle los pueblos**, que es de lo que vive; **cazar el Hard Asset**, que hay uno y no tira; pegarle temprano. Aguantar: el que recula de una tanda le hace pagar el minuto.

**Qué ve el rival.** La sombra del avión en el punto desde 6 s antes, los paracaídas, el auto blanco, un cartelito arriba de cada contratado, y cuánta chatarra le queda para pagarles.

## La computadora
- **La juega**: firma cuando le atacan la casa o cuando sale el asalto, y sólo si le sobra para dos minutos de sueldo. A pie en Campamento y Villa, Tanque desde Ciudad (así se midió). A los 40 s sin pelea los despide. El Hard Asset va al campo más lejos que esté juntando, y se esconde si le tiran.
- **Contra ella**: el auto solo vale por cuatro; los pueblos, primero.

## Pantalla
- **Botones**: W, Contratar (elige tanda y punto) · J, Despedir. L queda libre. **Contador**: el Libro Mayor, para cuántos minutos alcanza la chatarra con lo que se debe.
- **Avisos**: No alcanza para pagarles: echá a algunos o se van todos · Se fueron {n} · Pueblo comprado, a {por} · Perdiste el Hard Asset. *Al otro*: La Unión compra un pueblo, llevá a alguien armado · No les pudo pagar.
- **Tarjeta nueva**: «Sus pueblos dan más. Además de hacer tropa, la contrata: cae del cielo en seis segundos y cobra por minuto. Sin plata, se va.»

**Dibujo.** *Hecho*: el auto, el avión y su sombra, los paracaídas, el que baja el arma y se va (`v2/FCU/rts/src/vista/propio/FCU.js`, `FCU_p.json`, 39 KB). *Falta*: que el auto parezca Depósito al parar: baja dos patas y abre una caja atrás. Entra en el mismo modelo.

## El código
`F` es `src/nucleo/propio/FCU.js` y `V` es `src/facciones/FCU.js`.
- **Sale**: lo que no tiene `F:27`; caja única, precios y arranque `F:219-226`, `F:230`; edificios que caen `F:76`, `F:246`, `F:262`; la válvula y comprar lo ajeno `F:50-54`, `F:63`, `F:85-89`, `F:236`; que un pueblo a tiros quede de nadie `F:219`; no curar `F:234`; irse solos al terminar `F:99-103`, `F:268-269`; su propia cabeza entera `F:136-216`, `F:276-280`. De la pantalla, `V:48-50`, `V:64`, L `V:73`.
- **Queda**: tanda y sueldo `F:39-48`; quién cae y cómo llega `F:78-81`; cobrar el sueldo `F:93-98`; firmar y despedir `F:251-260`; comprar un vacío `F:90`, `F:264-267`; un solo auto `F:228`; lo que lee la otra `F:283-287`.
- **Cambia**: `segundo` llama primero a la común y deja lo suyo de los contratos `F:237-242`; tandas `F:21`; la firma sale de cada recurso en su parte `F:22`; las máquinas piden Fábrica y no Arsenal `F:34`, `F:252`; tomar, lo mejor entre la común y comprar `F:232`; el Agente pasa a Hard Asset (`tablas.js:44`, de este árbol).
- **Entra**: el tope de tandas vivas; `ventaja: VENTAJA.FCU` y su general (`ventajas.js:22`); el gesto simple que se midió (`plan/simulador/facciones/poderes/contratos3.mjs`); `age` en `ES.baja` (`datos.js:69`) y en `COMUN.baja`, que hoy sólo mira edificios (`comun.js:48`).

## Está bien cuando
- Sin firmar nada, la partida sale igual, paso por paso, que con la ventaja sola.
- Usándolos, 53 a 60 % contra la misma sin contratos. **Hoy no llega**: se busca con la cabeza de la computadora, no bajando la firma.
- Firmar a cada rato no baja de 40 %.
- El Hard Asset suma hasta 4 puntos y sale en más de la mitad. Nadie le compra un pueblo que tenga dueño.

**Tornillo**: el precio de etapas y mejoras.

## Lore
- «La Unión no tiene servicio militar: contrata.» (`militaria.yaml:140`) «Pocos soldados, el mejor equipo que se puede comprar.» (`docs/enciclopedia/FCU.md:204`)
- De los que traen: «vende un solo producto: la llegada» (`:240`). «Todo tiene precio. Hasta el silencio.» (`V:46`)
- **Nombres**: Hard Asset (`19_unit_names.yaml:181`) · Obsidian Ledger lleva las cuentas; firman Meridian, Castellane y Halvorsen-Ito · Tanque Apex, Explorador Express Delivery, Nave Blue Chip, Artillería Dividend. No van Pathfinder, Bison ni Eagle Prime: son cosas de verdad.
