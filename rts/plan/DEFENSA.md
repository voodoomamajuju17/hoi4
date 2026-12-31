# Defenderse: cobertura, barricadas, Antiaéreo y torre

Pedido del 31 de diciembre (`DECISIONES.md`, 7). Va en el juego de siempre y en el de facciones, en los dos mapas. Los números están en `src/nucleo/tablas.js`; cómo está hecho, en `ARQUITECTURA.md` («A cubierto»).

## Qué hay

| | Números | Por qué |
|---|---|---|
| **Infantería** | Fusilero 181,5 de vida y 10,45 de daño; Antitanque 165 y 44 | Los de antes, ×1,1. Los Obreros, igual |
| **Lugares que cubren** | 25 % menos de cada tiro directo, a la gente armada de a pie y quieta | Montes, rocas y casas que el mapa ya dibujaba, más 22 muros rotos e hileras de piedras por mapa, en espejo exacto |
| **Barricada** | 20 de chatarra, 6 s y 300 de vida el tramo de 8 m; hasta 12. Cubre 35 % de lo que viene de enfrente | Más que lo natural, pero de un solo lado. Los pesados la aplastan, a los livianos los frena a 40 % |
| **Antiaéreo** | Un Antitanque, por 20 de comida y 30 de chatarra, 6 s quieto. Tira a 46 m, 40 de daño cada 1,5 s | No vuelve atrás. A lo de tierra, entre 3 y 10 % |
| **Antitanque** | No les tira más a las Naves | Antes les ganaba por 96 y la mejora no servía para nada |
| **Torre antiaérea** | 200 de chatarra, 28 s, 1.100 de vida, 40 de daño cada 0,7 s, a 50 m; desde Villa | Ocupa lugar de defensa. En la tabla tenía más alcance del que hacía falta |
| **Fusilero, Explorador y Nido contra Naves** | 15 % en vez de 40 % | Con 40, seis Fusileros hacían el trabajo del Antiaéreo |

**Dos reglas que no estaban en el pedido, y sin las que no andaba.** Al que está a cubierto hay que tirarle de no más de 18 m (salvo lo que explota y los edificios): si no, el Tanque lo desarma parado a 34, y 25 % menos no cambia nada. Y el que está a cubierto y sin órdenes no sale a buscar a nadie. Lo que explota entra entero; de menos de 8 m no se cubre nadie; dos coberturas no se suman, vale la mejor.

## Qué dio

**Quién le gana a quién**, por 2.400 de cada lado, en campo pelado: lo que le queda a la fila menos lo que le queda a la columna, en %. Cada cruce, 24 peleas (8 la de antes).

| Antes → ahora | Fusilero | Antitanque | Explorador | Tanque | Artillería | Nave | Antiaéreo |
|---|---|---|---|---|---|---|---|
| **Fusilero** | · | 91 → 91 | 47 → 58 | −40 → **−22** | −60 → −47 | 93 → 86 | 93 |
| **Antitanque** | | · | 35 → 53 | 83 → 87 | −52 → −43 | 96 → **−100** | 57 |
| **Explorador** | | | · | −94 → −94 | 20 → 19 | −30 → −77 | 88 |
| **Tanque** | | | | · | 67 → 67 | −100 → −100 | 90 |
| **Artillería** | | | | | · | −100 → −100 | 91 |
| **Nave** | | | | | | · | **−96** |

Los Tanques les siguen ganando de frente a los Fusileros, por la mitad que antes.

**Fusileros quietos contra Tanques que vienen**, por la misma plata, 16 peleas cada uno (a favor de los Fusileros, en %):

| | Campo raso | Monte grande | Muro del medio | Muro de la base | Piedras | 4 barricadas |
|---|---|---|---|---|---|---|
| 10 contra 1 | −31 | −21 | −13 | −26 | −11 | −7 |
| 20 contra 2 | −11 | 29 | 30 | 2 | 0 | 13 |
| 30 contra 3 | −19 | 28 | 23 | −2 | −16 | 5 |

A cubierto sale parejo o casi, y en un lugar grande lo gana la infantería. Las piedras son chicas: no entran todos.

**Naves**, 2.400 de cada lado, 24 peleas (a favor del que se defiende, en %). La del Reino Celeste sale la mitad y aguanta 25 % más, así que son 11 contra 5:

| Contra | Naves comunes | Del Reino Celeste |
|---|---|---|
| Fusileros, Antitanques y Tanques, sin prepararse | 22 | −87 |
| Lo mismo con la mitad en Tanques | −44 | −91 |
| Lo mismo con tres Antiaéreos | **86** | **36** |
| Todo Fusileros | 86 | −2 |
| Todo Antiaéreos | 96 | 80 |
| Antiaéreos por la mitad de la plata | 85 | 7 |

A una Nave sola la bajan un Antiaéreo (8 de 8, con 37 % de vida), 6 Fusileros (8 de 8) u 8 Exploradores.

**La torre**, 8 ataques cada uno: una sola para a 3 Naves (le queda 38 %) y cae con 4; dos paran a 5. Un Nido para a una y cae con 2. De las del Reino Celeste, una torre también para a 3 y cae con 4; dos, a 6.

**Computadora contra computadora**, en Normal:

| | Partidas | La del medio | De … a … | Ganan izquierda y derecha |
|---|---|---|---|---|
| Estepa, antes | 20 | 31,6 min | 21,0 a 43,9 | 11 y 9 |
| Estepa, ahora | 20 | **33,8** | 21,4 a 51,3 | 10 y 10 |
| El Estrecho, antes | 10 | 32,4 | 29,9 a 35,8 | 5 y 5 |
| El Estrecho, ahora | 50 | **32,0** | 25,3 a 39,0 | 21 y 29 |

Terminan todas. En El Estrecho las primeras diez dieron 2 y 8; por eso se jugaron cuarenta más, y con 50 la diferencia entra en la suerte.

**Lo que cuesta.** El paso, con 388 unidades y 24 barricadas peleando: 3,95 ms de media en la Estepa (antes 3,62) y 2,08 en El Estrecho (antes 2,33). En las partidas de arriba, 0,2 de media, y los picos de siempre. El peor cuadro de una partida con dos bases grandes: 103 dibujos y 0,43 millones de triángulos (topes, 150 y 1,3). Una partida baja 8,68 MB (antes 8,61; tope, 9,00).

**Con las reglas de cada facción** se miró poco: diez partidas en la Estepa, con las cuatro que ya tienen las suyas. La Unión contra el Reino Celeste se estira (de 48, 31, 42 y 37 minutos a dos sin terminar en 60, y 55 y 38); sin cobertura dio 40 y 33, y sin torre 32 y 44, así que no se sabe cuál pesa, y son pocas; las otras seis promedian 32 minutos (antes, 39). Hay que medirlo con el equilibrio de las diez.
