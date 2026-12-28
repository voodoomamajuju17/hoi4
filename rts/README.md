# Magallanes desde arriba

Juego de estrategia en tiempo real para el navegador, en el mundo de Magallanes 2100. Convive con el shooter (`../shooter`): son dos juegos distintos.

Se juega **una partida entera** contra la computadora, Imperio o Comuna, en la Estepa: arrancás con un Centro y seis obreros, juntás comida, chatarra y litio, levantás la base, pasás de etapa (Campamento, Villa, Ciudad, Meganación), tomás los pueblos del medio y sacás tropa, tanques, artillería y naves. Hay pocas unidades a la vez y cada tanque cuesta. Gana el que deja al otro sin Centros o el que aguanta los cinco pueblos. Dura alrededor de media hora.

También está la **pelea suelta** (el arenero): tropa contra tropa, sin base, de 8 a 60 por bando. La computadora tiene tres niveles y nunca hace trampa. Todavía no hay superarma, niebla, campaña ni voces grabadas: por ahora los avisos son texto y tonos. Lo que viene está en `plan/`.

## Correrlo

Hace falta Node 20 o más. Se empaqueta y se sirve la carpeta (abrir el archivo a mano no anda: el navegador no deja leer los modelos):

```
npm install
node tools/build.mjs            # deja el juego en dist/
python3 -m http.server -d dist 8080
```

y abrir http://localhost:8080. `dist/` (unos 7,7 MB; el empaquetado falla si pasa de 9) se sube tal cual a cualquier hosting de archivos: rutas relativas y nada por red. Con `--chico no` el código queda legible para depurar, y con `--en carpeta` sale en otro lado sin tocar `dist/`.

Para pasárselo a alguien en un solo archivo que se abre con doble clic, sin servidor ni red: `node tools/suelto.mjs JUGAR.html` después de empaquetar (unos 9 MB, con los modelos adentro).

La primera vez el juego elige la calidad según la placa de video. «Prueba de rendimiento», en el inicio, pone 200 unidades, más de las que va a tener una batalla, mide 40 segundos y deja un texto para copiar.

## Mandar

Clic o caja para elegir; clic derecho para mover, atacar, juntar, levantar o reparar, según lo que haya abajo. Una guía de seis pasos acompaña la primera partida, y después queda algún consejo suelto: de a uno, sólo si lo que dice se puede hacer, y nunca más cuando ya se le hizo caso. Las dos cosas se apagan ahí mismo o en el menú.

- **La base**: **B** construir (cada edificio tiene su letra), **C** el Centro, **O** o el punto el próximo obrero sin trabajo, **Z** la campana (todos a resguardo). Con un edificio elegido, clic derecho pone a dónde va lo que sale; sobre un campo, los obreros nuevos van derecho a juntar.
- **La tropa**: **Q** toda, **A** y clic para avanzar peleando, **S** para, **G** se planta en el lugar, **X** se dispersa, clic derecho arrastrando forma en línea, Mayús suma a la cola. **W** (o «+ Grupo») hace un grupo con lo elegido; el número lo elige, Mayús + número le suma y Ctrl + número lo arma de nuevo.
- **Espacio** lleva al último aviso, **P** pausa, **F2** y **F3** cambian la velocidad. **F1** muestra todas las teclas.

## Probarlo

```
node pruebas/todas.mjs                       # el núcleo y el mando: unos cuatro minutos
node pruebas/todas.mjs obreros pueblos       # sólo algunas
node tools/build.mjs && NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs /tmp/capturas    # juega dist/ entero con mouse y teclado y saca capturas; necesita Playwright
NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs /tmp/capturas --en=/tmp/armado        # lo mismo, sobre otro armado: el de `node tools/build.mjs --en /tmp/armado`
NODE_PATH=$(npm root -g) node pruebas/clic.cjs        # el clic justo sobre cada unidad y edificio, propio y enemigo, con la cámara a varias distancias
```

`pantalla.cjs` corre cuatro partes, y se puede pedir una sola: `--partida` (con base, de los primeros obreros al primer tanque, más dos bases enormes para contar dibujos y triángulos), `--arenero`, `--rendimiento` y `--marco` (adentro de un marco cerrado, y con una carga que falla). También `--calidad=baja|media|alta`. Sin placa de video tarda cerca de media hora, y valen los dibujos, los triángulos y las imágenes, no los cuadros por segundo.

Los `pruebas/efectos/*.cjs` dibujan una base o una batalla de mentira para mirarlas de cerca (`base.cjs`, `real.cjs`, `captura.cjs`) y miden el sonido sin parlantes (`oido.cjs`); cada uno dice arriba cómo se usa.

Cómo está armado por dentro: `ARQUITECTURA.md`.
