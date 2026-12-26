# Magallanes 2100

Shooter de conquista en el navegador, al estilo Battlefield 1942, ambientado en el mundo del mod **2100 Meganations**. El Imperio Ecofascista y la Comuna Socialista Automatizada pelean por la Patagonia austral con infantería, tanques, exploradores y naves. Jugás contra bots, sin conexión.

## Cómo correrlo

```bash
cd shooter
npm install
npm run dev      # servidor de desarrollo
npm run build    # deja el juego listo en dist/ (index.html, game.js, style.css)
```

`dist/` se puede subir a cualquier hosting estático. Hace falta un navegador con WebGL2 y conviene una placa de video dedicada.

## Reglas

- Cinco puntos por mapa. Se toman parándose cerca, y sirven para salir de nuevo.
- Cada bando arranca con 250 refuerzos. Se pierden con cada muerte y mientras el rival tenga más puntos. El que llega a cero pierde. Una batalla dura entre 9 y 16 minutos.
- **Bioacero (Imperio).** Se junta con el vivero. A los 5, 10 y 15 la tropa gana blindaje, y desde 10 también se cura sola.
- **Cómputo (Comuna).** Los autómatas y los vehículos lo consumen, y los puntos y el datacenter lo dan. Si se satura, todos disparan peor. Si sobra, disparan mejor.

| Mapa | Terreno |
| --- | --- |
| Estrecho de Magallanes | Costa abierta, bosque de lengas. Tanque y nave. |
| Paso del Viento | Nieve, lago helado y torres de granito. |
| Punta Arenas | Ciudad en ruinas. Infantería, sin naves. |

| Clase | Armas | Habilidad |
| --- | --- | --- |
| Asalto | Fusil y pistola | Se cura |
| Antitanque | Subfusil y lanzacohetes | Repara un vehículo |
| Apoyo | Ametralladora y pistola | Deja una caja de cura y munición |
| Tirador | Carabina con mira y pistola | Marca enemigos |

## Controles

| Tecla | Acción |
| --- | --- |
| WASD, Shift, C, Espacio | moverse, correr, agacharse, saltar |
| Mouse, clic derecho | disparar, apuntar |
| R, 1, 2 o rueda | recargar, cambiar de arma |
| G, Q | granada, habilidad de la clase |
| E, V | subir o bajar de un vehículo, cambiar la cámara |
| Espacio y C en la nave | subir y bajar |
| Tab, Esc, F3 | marcador, pausa, cuadros por segundo |

En el celular aparecen controles táctiles.

## Qué sale del lore y qué es inventado

Del mod (`../spec/`) salen los dos países, los umbrales de Bioacero (5, 10 y 15) y la mecánica de Poder de Cómputo con su saturación. La guerra entre ambos por Magallanes, los mapas, los nombres de armas y vehículos y los nombres de los puntos son inventados para el juego.

## Código

- `src/battle/`: mapas, terreno, navegación, soldados, vehículos, bots y reglas.
- `src/hud/`: menú, pantallas, marcadores y controles táctiles.
- `src/weapons/models/variants.js`: ametralladora, carabina y lanzacohetes.
- El resto (`core`, `render`, `sky`, `physics`, `player`, `weapons`, `fx`, `audio`, `materials`) es el motor de [Claude-of-Duty](https://github.com/mshumer/Claude-of-Duty), de mshumer, con cambios. Licencia MIT, en `LICENSE-claude-of-duty`.

Todo se genera por código: no hay modelos, texturas ni sonidos descargados.

Parámetros de prueba en la URL: `?auto=1` arranca sin clic, `?map=estrecho|paso|punta`, `?q=low|medium|high|ultra`.
