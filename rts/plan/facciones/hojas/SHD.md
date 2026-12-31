# SHD · Directorio
> Tropa barata y rápida, que corre por los canales que cava.

(M) medido · (P) papel · (O) a ojo. Lo que acá no dice es igual a la común.

**Ventaja.** Toda la tropa sale 5 % menos y anda 10 % más rápido: el Fusilero, 43 c 14 h a 5,1 m/s (45, 15 y 4,6); el Tanque, 570 en total a 6,6 (600 y 6). Contra las otras nueve, 51 % (40 a 61) de 90 (M). Por la misma plata, sus Fusileros: 20 a favor contra los de la Federación, 25 en contra de los de Albión; a los Exploradores del Shogunato les ganan por 43 (M).

## Unidad única: Jiaolong
| Vida | Blindaje | Arma | Alcance | Velocidad | Precio | De dónde |
|---|---|---|---|---|---|---|
| 320 (O) | liviano | chorro de agua, 2 cada 0,5 s (O) | 30 m (O) | 7,7 m/s, con su ventaja (O) | 80 c 180 h, y con su ventaja 76 y 171; 2 lugares, 38 s (O) | Fábrica, desde Villa |

**Regla: al que moja, y a lo que tenga a menos de 9 m, lo frena a la mitad**, hasta 2 s después del último chorro (O). A las Naves, no. Dos no suman, y con el barro tampoco: manda el que más frena. Es un dron, no lleva a nadie. **Sirve** para que no se vayan: un Tanque mojado anda a 3 m/s, y hasta el Antitanque lo alcanza (P). Corriendo a los que se van:

| Se retiran, de a 160 m | Se salvan | Con un Jiaolong | Con dos Exploradores, que cuestan parecido |
|---|---|---|---|
| 3 Tanques | 100 % | 96 | 100 |
| 2 Tanques y 8 Fusileros | 92 | 83 | 81 |
| 14 Fusileros y 4 Antitanques | 70 | 54 | 38 |
| 3 Artillerías y 6 Fusileros | 59 | 19 | 16 |

(M, en plata, 8 veces cada una; los corren 8 Fusileros y 6 Antitanques.) Mojando de a una máquina, de esa Artillería se salvaba el 51 %: por eso son 9 m y moja todo. **De frente no sirve**: dos adentro de 2.400 de Fusileros y Antitanques empeoran la pelea, de 83 a 64 contra Tanques y de 44 a −21 contra Tanques con Fusileros, y ahí da lo mismo que mojen o no (M, 6 peleas cada una, con 6 m). Uno por ejército alcanza.

## Poder: los canales (W)
1. **Se arrastra** desde un Centro o desde otro tramo. Cada 12 m salen **20 h y 6 s de obrero**, con hasta 4 cavando. Va derecho; para doblar, se arrastra otra vez.
2. **Su gente corre por él la mitad más rápido**, obreros incluidos. La orden de ir lo toma sola si así llega antes. Al pueblo de al lado, 149 m: el Fusilero en 20 s y no en 29, el Tanque en 15 y no en 23 (P).
3. **La compuerta (J)**, desde 2:30: se rompen los tres tramos más cercanos, 36 m, y a 12 m para cada lado queda **barro 45 s**. El ajeno que no vuela anda ahí al 40 %; el propio, normal. Una por vez.
4. **Se tapa** con dos a pie ajenos quietos encima, 3 s: de ahí en adelante el canal no corre. A los 10 s de que se van, se destapa solo (O).
5. Entran 12 tramos en Campamento, 24 en Villa y 40 desde Ciudad (O). No pasa por edificios, campos ni cerros, ni por el círculo de casa del otro. Se pisa: no le cierra el paso a nadie.
6. **Nada depende del agua**: campos, cuarteles y pueblos andan igual sin canal.

**El barro no gana la pelea, compra tiempo.** Cruzar 24 m le lleva 13 s a un Fusilero y no 5; a un Tanque, 10 y no 4 (P). Con 1.800 plantados atrás de esa franja (M, 6 peleas cada una): contra 2.400 de Tanques y Fusileros, −29 y no −39; contra 1.800 de a pie, −49 y −48. Se abre para cortar un refuerzo, para irse, o cuando están adentro del alcance del Centro o de la Artillería.

## Mal momento y cómo se le gana
**Los 45 s después de abrir**: ahí no hay canal, y volver a cavarlo son 60 h. Es cuando conviene entrar por otro lado. Lo que pega a muchos juntos, Artillería y el Centro: vienen de a montones. Y dos Fusileros en el medio del canal.

**Qué ve el rival.** La raya en el suelo y en el radar desde que se marca, qué tramos corren y cuáles están tapados, el barro con su reloj, y las gotas arriba del que está mojado.

## La computadora (O)
- **La juega**: el primer canal, al pueblo propio de al lado, cuando ya tiene el Cuartel y le sobran 240 h; el segundo, al frente, en Villa. Abre si en la franja hay más de 300 del otro y su gente a tiro, o si se está yendo y la persiguen. Un Jiaolong por ejército, atrás, al que se escapa.
- **Contra ella**: manda dos Fusileros a tapar el canal a mitad de camino; no pelea parada en la franja; y en los 45 s va por donde no hay barro.

## Pantalla
- **Botones**: W, Canal (se arrastra; al lado del cursor, «6 tramos · 120 de chatarra · 0:18») · J, Compuerta: pinta los tres tramos y el barro antes del clic. **Contador**: «Canal 14 de 24».
- **Avisos**: Compuerta abierta: 45 segundos de barro · Te taparon el canal · El canal corre de nuevo · Al otro: abrieron la compuerta, ¡ahí no hay canal por 45 segundos!
- **Tarjeta nueva**: «Todo soldado sale menos y camina más. Arrastrás y los obreros cavan un canal: tu gente corre por ahí la mitad más rápido. Si te entran, abrís la compuerta y quedan en el barro.» Y lo que lee también el rival: «Se le gana con lo que pega a muchos juntos: Artillería y el Centro. Dos a pie parados encima le tapan el canal.»

**Dibujo.** *Hecho*: tropa, Bestia, edificios; el cordón de hormigón con agua, en chico (`tools/edificios/shd.mjs:63-64`); la pieza `camino`. *Falta*: la cinta de agua pegada al relieve, toda la red en una malla, y sus tres estados (corre, tapada, barro); la compuerta, con un sello de bronce; el Jiaolong, sólo la malla, con las texturas del Explorador: bajo, sin ventanillas, un cañón de agua. El mod no trae ninguno: se dibuja de cero. Sin pagodas, faroles ni letras.

## El código
Falta todo: hoy corre `SOLAS.SHD`. `src/nucleo/propio/SHD.js` nace de `COMUN` con `ventaja: VENTAJA.SHD`.
- **Canal**: `hace.canal` con `Ipl` y `circulo: 1`; cavar es `faena`; correr y barro, `freno` en `paso`; tapar, `segundo`; el mal momento, `P.ponMal` con hora.
- **Lo que falta en el núcleo**: que la orden de ir **use** el canal. Hoy el camino no lo conoce, y sin eso sólo corre el que justo pasa por encima. Es del paso 2b (`CONTRATO.md`, parte 19).
- **Jiaolong**: tipo `jia`, al final de `TIPOS`, y a mano en `TROPA` (`ventajas.js:10`), que no lo agarra solo. Mojar se anota en `golpe` y frena en `paso`, como en la prueba (`plan/simulador/facciones/persigue.mjs`).

## Está bien cuando
- Sin tocar la W, la partida sale igual, paso por paso, que con la ventaja sola. Usándola, 53 a 60 % contra la misma sin canales.
- A los 8:00 tiene un canal hasta un pueblo, y la mitad de su tropa llega al frente por ahí (O).
- Abre de 1 a 4 veces por partida, y el otro entra por otro lado en 8 de cada 10.
- El Jiaolong suma hasta 4 puntos y sale en más de la mitad de las partidas. De las diez es la más floja: hay que verla persiguiendo en una partida entera.

**Tornillo**: el precio de su tropa. Si lo que se pasa es el poder, cuánto corre: 1,5, de 1,3 a 1,6 (O).

## Lore
- «El Directorio compensa la falta de blindados con divisiones de infantería muy numerosas.» (`docs/enciclopedia/SHD.md:97`) · «Medio país trabaja en represas, canales y diques.» (`:93`) · «Suministro por barcaza, por canal, por río.» (`:194`)
- «El enemigo vadea; nuestras trincheras aguantan. El arroz también se ahoga.» (`:127`): es de la voz, acá no se ahoga ningún campo.
- **Choca**: el mod dice que su ejército es «el más numeroso del mundo y uno de los más lentos» (`militaria.yaml:55-57`). Que sea rápido lo pidió quien hace el juego: se cuenta por los canales, no por las piernas.
- **Nombres**: Jiaolong, el dron (`17_research.yaml:966`) · Hexie, Pojia, Qinglong, Hongshui, Yan y Dragón del Gran Canal, ya puestos · el Explorador sí tiene nombre, **Qingniao** (`:964`): `src/facciones/SHD.js:8` dice que no · en el agua, Meide, Hai Long y Chengshi.
