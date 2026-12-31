# Magallanes desde arriba

Juego de estrategia en tiempo real para PC, con mouse y teclado, que corre en el navegador, en el mundo de Magallanes 2100. Convive con el shooter (`../shooter`): son dos juegos distintos.

Se juega **una partida entera** contra la computadora, con cualquiera de las diez facciones de Magallanes contra cualquiera de las otras nueve, en uno de dos campos que se eligen en el inicio (la Estepa, toda de tierra firme, o El Estrecho, con costa y mar: con un Astillero se pesca y la tropa cruza sola a El faro, su quinto pueblo, en una isla; y de ahí salen también la Escolta, el Submarino, que no se ve hasta que alguien lo descubre, y el Crucero, que castiga la costa desde lejos): arrancás con un Centro y seis obreros, juntás comida, chatarra y litio, levantás la base, pasás de etapa (Campamento, Villa, Ciudad, Meganación), tomás los pueblos del medio y sacás tropa, tanques, artillería y naves. Hay pocas unidades a la vez y cada tanque cuesta. Gana el que deja al otro sin Centros o el que aguanta los cinco pueblos. Dura alrededor de media hora. Por ahora las diez juegan con las mismas reglas: cambia cómo se ven, cómo hablan y cómo suenan. Lo que viene es que cada una haga algo mejor que las demás, tenga una unidad que las otras no y un poder suyo, sin que a ninguna le falte nada: `plan/facciones/FACCIONES.md`.

También está la **pelea suelta** (el arenero): tropa contra tropa, sin base, de 8 a 60 por bando. La computadora tiene tres niveles y nunca hace trampa. La partida se guarda sola: se puede cerrar y seguir otro día, y volver a verla cuando termina. Todavía no hay superarma, niebla, campaña ni voces grabadas: por ahora los avisos son texto y tonos. Lo que viene está en `plan/`.

## Correrlo

Hace falta Node 20 o más. Se empaqueta y se sirve la carpeta (abrir el archivo a mano no anda: el navegador no deja leer los modelos):

```
npm install
node tools/build.mjs            # deja el juego en dist/
python3 -m http.server -d dist 8080
```

y abrir http://localhost:8080. `dist/` se sube tal cual a cualquier hosting de archivos: rutas relativas y nada por red. Entero pesa unos 32 MB, pero cada quien baja sólo las dos facciones que pelean: hasta unos 8, y el empaquetado falla si pasan de 9. La primera vez puede sumarse la que se ve atrás del inicio, unos 3 más. Con `--chico no` el código queda legible para depurar, y con `--en carpeta` sale en otro lado sin tocar `dist/`.

Para pasárselo a alguien en un solo archivo que se abre con doble clic, sin servidor ni red: `node tools/suelto.mjs JUGAR.html` después de empaquetar (unos 38 MB: van las diez facciones, con sus modelos adentro).

La primera vez el juego elige la calidad según la placa de video. «Prueba de rendimiento», en el inicio, pone 200 unidades, más de las que va a tener una batalla, mide 40 segundos y deja un texto para copiar.

## Mandar

Clic o caja para elegir; clic derecho para mover, atacar, juntar, levantar o reparar, según lo que haya abajo. Una guía de siete pasos acompaña la primera partida hasta que se llega a la Villa, y después queda algún consejo suelto: de a uno, sólo si lo que dice se puede hacer, y cuando ya se le hizo caso no insiste, salvo que algo se vuelva a trabar (una Huerta seca, plata parada). Las dos cosas se apagan ahí mismo o en el menú.

- **La base**: **B** construir (cada edificio tiene su letra), **C** el Centro, **O** o el punto el próximo obrero sin trabajo, **Z** la campana (todos a resguardo). El Cañón tira para un solo lado: se elige arrastrando al ponerlo y se gira con **G**. Con un edificio elegido, clic derecho pone a dónde va lo que sale; sobre un campo, los obreros nuevos van derecho a juntar.
- **La tropa**: **Q** toda menos la que está de guardia (dos veces, toda), **Inicio** va a donde está, de a un grupo, **A** y clic para avanzar peleando, **S** para, **G** se planta en el lugar, clic derecho en una casa vacía, un búnker o una trinchera los mete adentro (**S**, con el lugar elegido, los saca), **X** se dispersa, clic derecho arrastrando forma en línea, Mayús suma a la cola. **W** (o «+ Grupo») hace un grupo con lo elegido; el número lo elige, Mayús + número le suma y Ctrl + número lo arma de nuevo.
- **Es para PC, con mouse y teclado.** En un teléfono lo dice al entrar y deja seguir igual, tocando, pero no está pensado para eso.
- **Espacio** lleva al último aviso, **P** pausa, **F2** y **F3** cambian la velocidad. **F1** muestra todas las teclas.

## Guardar y volver a ver

- **Se guarda sola**, cada tanto y al cerrar la página. Si quedó una sin terminar, el inicio ofrece «Seguir la partida» y arranca en pausa donde estaba. «Partidas guardadas» tiene las últimas ocho.
- **Volver a verla**, desde el final o desde la lista: pausa, ×1 a ×8, una línea de tiempo con las etapas, los pueblos, los Centros caídos y las peleas grandes, y se puede ir a cualquier momento. Se elige cualquier cosa de los dos, pero no se manda.
- **Pasarla**: «Copiar la partida» (en el final, en la pausa y en la lista) deja un texto de unos pocos miles de letras; «Pegar una partida», en el inicio, la abre. En la pausa el texto va hasta ese momento: sirve para contar algo raro en el acto.
- Una partida sólo se puede ver con la versión del juego en que se jugó. Si es de otra, lo dice.

Cuando alguien pega una, se la mira sin abrir el juego:

```
node tools/repite.mjs partida.txt                          # la vuelve a jugar, dice si coincide y la cuenta minuto a minuto, con cada orden que dio la persona
node tools/repite.mjs partida.txt --hasta 12:30            # para ahí y muestra todo lo que hay: qué, dónde, cuánta vida, en qué anda
node tools/repite.mjs partida.txt --hasta 12:30 --json estado.json
node tools/repite.mjs partida.txt --reglas ../viejo/rts    # una de otra versión, con la copia del juego de aquel día
```

## Probarlo

```
node pruebas/todas.mjs                       # el núcleo y el mando: unos ocho minutos
node pruebas/todas.mjs obreros pueblos       # sólo algunas
node pruebas/facciones.mjs                   # las diez facciones, y qué le falta hacer a cada una
node pruebas/propio/viejas.mjs todas         # 37 partidas enteras dan lo mismo que antes, minuto a minuto: después de tocar `src/nucleo` sin querer cambiar el juego. Unos cuatro minutos; con `--parte 1/2` y `2/2` se reparten en dos procesos
node pruebas/propio/ley.mjs                  # las leyes de `LEYES`, la común y una de mentira: textos hostiles, repetir, volver atrás, y que ninguna regla del modo se salte. `ley.mjs XXX`, sólo ésa
node pruebas/propio/ventajas.mjs             # lo que cada una de las diez hace mejor, número por número, y que a ninguna le falte nada de lo de siempre. Unos 40 segundos
node pruebas/defensa.mjs                     # cobertura, barricadas, antiaéreos y torre: lo que hacen, que el mapa cubra igual de los dos lados y que se repita igual. Unos 20 segundos
node pruebas/ocupa.mjs                       # ocupar lugares y apuntar el Cañón: quién entra y quién tira, los cinco lugares de cada mapa en espejo, la computadora en los tres niveles y que se repita igual. Un minuto y medio
node pruebas/rueda.mjs --medidas             # los barcos: Escolta le gana a Submarino, Submarino a Crucero y Crucero a Escolta, por la misma plata, y lo que hacen contra naves, tropa y defensas
node pruebas/escondite.mjs --medidas         # la regla de estar escondido: a cuántos metros lo ve cada uno, la suerte cuando tira, y que grabada y guardada dé lo mismo
node pruebas/propio/escudo.mjs 90 1.1         # 90 peleas armadas contra una ley de mentira con un escudo que sólo tapa de frente: cuánto rinde entrarle por dos lados
node pruebas/propio/pantalla.mjs --medidas    # la pantalla del verbo propio, con una facción de mentira, en cuatro medidas de 1280×720 a 2560×1440; sin nada, sólo 1280×720 (así va en todas.mjs); con `--rapida`, sólo lo de node
NODE_PATH=$(npm root -g) node pruebas/propio/igual.cjs A B   # dos juegos armados, el de antes y el de ahora: sin `?propio=1`, los mismos textos, botones, lugares y teclas
node tools/build.mjs && NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs /tmp/capturas    # juega dist/ entero con mouse y teclado y saca capturas; necesita Playwright
NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs /tmp/capturas --en=/tmp/armado        # lo mismo, sobre otro armado: el de `node tools/build.mjs --en /tmp/armado`
NODE_PATH=$(npm root -g) node pruebas/clic.cjs        # el clic justo sobre cada unidad y edificio, propio y enemigo, con la cámara a varias distancias. También con una carpeta armada y `--cruce=`
```

`pantalla.cjs` corre ocho partes, y se puede pedir una sola: `--facciones` (elegir entre las diez, cambiar de rival y mirar que no quede nada del anterior), `--partida` (con base, de los primeros obreros al primer tanque, más dos bases enormes para contar dibujos y triángulos), `--arenero`, `--rendimiento`, `--marco` (adentro de un marco cerrado, y con una carga que falla), `--dedos` (jugar tocando, en un teléfono acostado y parado), `--mapa` (elegir el campo en el inicio: jugar en El Estrecho, volver a la Estepa sin que quede agua, guardar en uno y abrir desde el otro, e ir y volver cinco veces sin que crezca lo que tiene la placa; `pantalla-mapa.cjs`) y `--repetir` (guardar, seguir, copiar, pegar y volver a ver; los casos que alguna vez se rompieron, `pantalla-repetir-casos.cjs`; y una partida de otras dos facciones con las Huertas a medio gastar, `pantalla-repetir-cosecha.cjs`). También `--calidad=baja|media|alta` y `--cruce=NRE-ZAL`, para jugar la partida y el arenero con otras dos: la propia y la rival. Sin placa de video tarda cerca de media hora, y valen los dibujos, los triángulos y las imágenes, no los cuadros por segundo.

Cuánto le gana una facción a otra, de computadora a computadora (el modo con las reglas de cada una está escondido, en `?propio=1`; por ahora las tienen el Reino Celeste, `NAS`, el Shogunato, `ZJP`, la Comuna, `ASC`, y la Unión, `FCU`; las ventajas de las diez, solas, se miden con `+solo=1`, y lo medido está en `plan/facciones/EQUILIBRIO.md`):

```
node tools/cruces.mjs EFE NAS --n 80 --en efe-nas.txt        # 80 partidas, la misma semilla de los dos lados. Se corta y se sigue con la misma línea; con un --n más grande, juega las que faltan
node tools/cruces.mjs EFE+solo=1 NAS+solo=1 --n 40           # cada una con su ventaja y nada más: sin poder, anda con las diez
node tools/cruces.mjs --cuenta efe-nas.txt                   # sólo la cuenta de lo que ya se jugó
```

Una partida lleva de 5 a 30 segundos de máquina, según qué más esté corriendo, y van de a dos. Con 80, el error es de unos 11 puntos: con menos diferencia que eso no hay nada que decir. Lo demás está arriba de todo en el archivo.

Después de tocar `src/nucleo`, `node tools/cuentas.mjs` deja las cuentas de manera que den lo mismo en cualquier navegador; si hace falta y no se hizo, `todas.mjs` avisa.

Los `pruebas/efectos/*.cjs` dibujan una base o una batalla de mentira para mirarlas de cerca (`base.cjs`, `real.cjs`, `captura.cjs`) y miden el sonido sin parlantes (`oido.cjs`); cada uno dice arriba cómo se usa.

Cómo está armado por dentro: `ARQUITECTURA.md`. Por qué la cosecha es lenta y cuánto alcanza en cada momento: `plan/ECONOMIA.md`.
