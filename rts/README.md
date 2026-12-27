# Magallanes desde arriba

Juego de estrategia en tiempo real para el navegador, en el mundo de Magallanes 2100. Convive con el shooter (`../shooter`): son dos juegos distintos.

Hoy se puede jugar **el arenero**: Imperio contra Comuna en la Estepa, de 8 a 60 unidades por bando (lo normal, 16), con cuatro tipos (fusilero, antitanque, explorador y tanque), contra la computadora en tres niveles. Todavía no hay base, economía, superarma ni voces; desde el primer tiro, la pelea dura cerca de un minuto con cualquiera de los tamaños. Lo que viene está en `plan/`.

## Correrlo

Hace falta Node 20 o más. Se empaqueta y se sirve la carpeta (abrir el archivo a mano no anda: el navegador no deja leer los modelos):

```
npm install
node tools/build.mjs            # deja el juego en dist/
python3 -m http.server -d dist 8080
```

y abrir http://localhost:8080. `dist/` (unos 3,7 MB) se sube tal cual a cualquier hosting de archivos: rutas relativas y nada por red. Con `node tools/build.mjs --chico no` el código queda legible para depurar.

La primera vez el juego elige la calidad según la placa de video. «Prueba de rendimiento», en el inicio, pone 200 unidades, más de las que va a tener una batalla, mide 40 segundos y deja un texto para copiar.

## Mandar

Clic o caja para elegir, clic derecho para mover o atacar, **A** y clic para avanzar peleando, **S** para, **G** se planta en el lugar, **X** se dispersa, clic derecho arrastrando forma en línea, Mayús suma a la cola, Ctrl + número guarda un grupo. **F1** muestra todas las teclas.

## Probarlo

```
node pruebas/todas.mjs                  # el núcleo y el mando: unos cuatro minutos
node pruebas/todas.mjs ordenes cruce    # sólo algunas
NODE_PATH=$(npm root -g) node pruebas/pantalla.cjs /tmp/capturas    # juega dist/ entero y saca capturas; necesita Playwright
```

`pantalla.cjs` acepta `--rapida`, `--rendimiento` y `--calidad=baja|media|alta`. Sin placa de video tarda unos quince minutos, y valen los dibujos, los triángulos y las imágenes, no los cuadros por segundo.

Cómo está armado por dentro: `ARQUITECTURA.md`.
