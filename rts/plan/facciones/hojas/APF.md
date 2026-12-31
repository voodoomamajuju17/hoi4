# APF · Federación
> Crece antes que nadie, y llama por radio para que lleguen todos juntos.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Todo edificio se levanta en tres cuartos del tiempo: Cuartel y Fábrica en 24 s y no 32, Nido en 18 y no 24, Astillero en 23 y no 30. El obrero sale en 20 s y no 25. A los 10:00 tiene 3 obreros y un edificio de más, y juntó 9 % más (M, 12 partidas). Contra las otras nueve, 46 % (36 a 56) de 90 (M). Su tropa es la de todos: pierde de frente con la de cualquiera que la tenga mejor.

## Unidad única: Kiboko
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 460 (O) | liviano | bala, 7 cada 0,5 s, la del Explorador (O) | 22 m | 9 m/s (O) | 60 c 180 h; 2 lugares, 38 s (O) | Fábrica, desde Villa |

**Regla: lleva hasta seis a pie, tropa u obreros, y los baja donde sea.** Con gente elegida, clic derecho en el Kiboko y suben; con él elegido, J y un punto: va y los baja en ronda, en 2 s (O). Adentro no tiran, y siguen ocupando su lugar de gente. Si lo rompen, bajan ahí mismo con la mitad de la vida que tenían. Donde haya agua cruza como cualquier máquina, con la gente adentro, y si lo hunden quedan a flote (O; se habla con el equipo del agua). **Sirve** para caer donde no hay nadie: seis Fusileros a la Estación, 272 m, en 30 s y no en 59 (P); o cuatro obreros a fundar una aldea. Seis Fusileros más el Kiboko son 600: de frente, un Tanque.

## Poder: la radio (W)
1. **W y un punto.** Van los elegidos con arma; sin ninguno elegido, todos los que no estén de guardia. Las Naves, no.
2. **Llegan juntos**: el de más lejos sale primero y cada uno a su hora. Nadie espera más de 60 s: el que está tan lejos que haría esperar más, no va.
3. **Corren 30 % más** hasta 30 m del punto, y **mientras corren no tiran**. El que recibe un tiro deja de correr y pelea (O).
4. Contestan hasta 8 en Campamento, 16 en Villa y todos desde Ciudad (O). Otra llamada, a los **60 s**.
5. **Aldeas**, desde Villa: J y un lugar. 60 c 150 h, 26 s de obrero con su ventaja, 2.000 de vida. Es un Depósito y una Vivienda de 6 en uno, y tira como un Depósito. Hasta tres, a más de 80 m de un Centro o de otra aldea, y fuera del círculo de casa del otro.
6. **Una aldea no es una casa**: no saca obreros, no cura, no deja poner Nidos ni Cañones al lado, y tenerla en pie no salva de perder. El que no funda ninguna usa Depósitos y Viviendas, como todos.

**Llegar juntos vale de 3 a 17 puntos** (M, 6 peleas cada una; Fusileros y Antitanques contra plantados; lo que queda de uno menos lo que queda del otro):

| Atacan | Todos juntos | Tres tandas, cada 10 s | Cada 20 s |
|---|---|---|---|
| 1.800 a 1.200 | 74 | 67 | 57 |
| 1.800 a 1.800 | 64 | 56 | 50 |
| 2.400 a 1.800 | 74 | 71 | 66 |

## Mal momento y cómo se le gana
**Recién llamó: su casa quedó sola**, y no puede volver a llamar por 60 s. Ir temprano: lo que levanta de más, al principio no pelea. Cruzársele a los que corren, que no tiran. Las aldeas, de a una: están lejos y nadie las cuida.

**Qué ve el rival.** Que sonó la radio, el punto de llegada en el suelo y en el radar, y en cuánto llegan. No dice cuántos. El Kiboko, con el número de los que lleva arriba.

## La computadora (O)
- **La juega**: llama si lo que llega junto vale 1,2 veces lo que hay en ese punto, y deja en casa a los que cuidan. Funda la primera aldea apenas tiene Villa, al lado del campo de más afuera. Un Kiboko, con seis Fusileros, al pueblo sin defensa.
- **Contra ella**: cuando suena la radio, si el punto es suyo junta a la gente ahí, y si no gana, se va; con lo que le sobra entra en la casa. Al Kiboko le tira primero si lleva a alguien.

## Pantalla
- **Botones**: W, Radio (punto; al lado del cursor, «14 vienen · llegan en 0:24») · J, Aldea, o Bajar con el Kiboko elegido. **Contador**: el reloj de la radio, «Radio en 0:41».
- **Avisos**: Van 14: llegan en 24 segundos · Uno se quedó peleando en el camino · La radio está lista · Aldea en pie · Al otro: sonó la radio, llegan en {n} segundos. ¡Su casa quedó sola!
- **Tarjeta nueva**: «Levanta todo en tres cuartos del tiempo y sus obreros salen antes. Marcás un punto y cada uno sale a su hora, corre y llegan juntos. Desde Villa funda aldeas lejos de casa.» Y lo que lee también el rival: «Se le gana yendo temprano: lo que levanta de más no pelea. Y cuando suena la radio, su casa quedó sola.»

**Dibujo.** *Hecho*: tropa, Bestia, edificios; el Kiboko, que es la bestia del shooter (`shooter/public/modelos/APF_bestia.json`): hay que achicarlo y ponerle las texturas del Explorador. *Falta*: la aldea, con piezas de `tools/edificios/apf.mjs` (un árbol solar, un pabellón, la antena, bancos en ronda); la ficha con los seis asomados. Nada de chozas, lanzas ni tambores: es el 2100 y tienen acerías.

## El código
Falta todo: hoy corre `SOLAS.APF`. `src/nucleo/propio/APF.js` nace de `COMUN` con `ventaja: VENTAJA.APF` y su general.
- **Primero**: `aldea` sale de `casa` en `datos.js:69` y en `src/mando/seleccion.js:10`. Si no, mientras quede una en pie no pierde nunca, y ahí salen obreros.
- **Radio**: `hace.radio` con `Ip`; la hora de cada uno, en `P.propio`; `segundo` los larga con `P._tropa`; `paso` pone `freno` por 1,3 y `mudo`; `P.ponMal` con 60 s.
- **Kiboko**: `P.sube`, `P.abordo` y `P.apea`, que ya están (`partida.js:273-287`); `cayo` los baja con la mitad. Tipo `kib`, al final de `TIPOS`.
- **Textos** (`src/facciones/APF.js`): la Bestia pasa de «Gran Zimbabue» a **Tembo** en `:9` y en `:63`, donde también sale «Donde paramos, hay muralla».

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola. Usándola, 53 a 60 % contra la misma sin radio.
- A los 10:00 tiene una aldea en pie en 8 de cada 10 partidas (O), y si se las rompen todas sigue siendo una partida.
- Llegan todos con 3 s de diferencia como mucho (O).
- El otro entra en la casa sola en 8 de cada 10 llamadas de más de la mitad del ejército.
- El Kiboko suma hasta 4 puntos y sale en más de la mitad de las partidas.

**Tornillo**: lo que tarda el obrero. Si lo que se pasa es el poder, cada cuánto se llama: 60 s, de 45 a 90 (O).

## Lore
- «Radios Comunitarias. Cada consejo tiene un micrófono.» (`docs/enciclopedia/APF.md:83`) · «Cada aldea se alimenta y se defiende sola.» (`:94`) · «Los consejos organizan trabajo comunitario para las obras públicas.» (`:129`) · «La Federación se construye mientras crece.» (`:98`)
- Kiboko «quiere decir hipopótamo en suajili»: «donde los demás necesitan un puente, los consejos mandan un Kiboko» (`:232`). Lleva doce infantes y va a 70 km/h (`militaria.yaml:366`); acá seis.
- **Nombres**: Kiboko (`17_research.yaml:990`) · Tembo, la Bestia (`:989`) · Uhuru, Nyati, Guepardo, Simba, Kilimanjaro y Tai, ya puestos · «la Federación» en botones y títulos · en el agua, Shujaa, Mamba y Ubuntu.
