# Guerra mundial 2100: notas técnicas

El plan para leer está en `guerra.html`. Acá va lo que hay que tocar en el código, etapa por etapa. La batalla sigue siendo la de `src/battle/`; el mapa del mundo le pasa condiciones y recibe un resultado.

## 1. Cualquiera contra cualquiera (hecha)

Quedó en `src/facciones/`: una ficha por facción y `index.js` con la pareja que pelea. La etiqueta de la facción sigue siendo la del equipo (`s.team`), y dos facciones distintas siempre son enemigas; por eso en lugar de `A` y `B` hay oeste y este (`bandos()`). Una batalla entre dos ejércitos de la misma facción no está contemplada. Lo de abajo es el plan original.

Hoy `'EFE'` y `'ASC'` están escritos a mano en 27 archivos; los que más tienen son `war.js`, `sabotaje.js`, `campana.js`, `arsenal.js` y `hud/index.js`. Son dos cosas mezcladas: el **bando** (quién ataca, qué base usa, qué refuerzos gasta) y la **facción** (nombre, modelos, voces, sistema propio).

- Separarlas: `war.bandos = { A, B }`, y cada bando apunta a una ficha en `src/facciones/<TAG>.js`.
- La ficha lleva nombre y gentilicio, colores (hoy en CSS con `body.asc`), clases, modelos por tipo de vehículo, nombres del arsenal, rangos, voces, y el sistema propio como un objeto con `arranca`, `paso`, `muere` y `texto`. Bioacero y Cómputo pasan a ser los dos primeros.
- `modelos.js` y `weapons/models.js` cargan solo las facciones de la batalla y sueltan las de la anterior.
- Sabotaje queda con atacante y defensor en lugar de Imperio y Comuna.
- Red de seguridad: las pruebas de hoy tienen que dar igual antes y después, con los dos bandos.
- Tercera facción de prueba: Neo Imperio Romano. Sus tanques, blindados, caza, bombardero y fortaleza ya existen en `.blend`; pasan por `tools/modelos/convertir.py` y `lista.py`. Los nombres de los huesos de torreta y cañón cambian de una facción a otra, y algunos modelos del Directorio no tienen esqueleto.

## 2. Batallas con ejército (hecha)

- `cond.ejercito = { EFE: {…}, ASC: {…} }` y `cond.defiende` arman la batalla; `war.parteDe(t)` devuelve lo que pasó y `bajas()` lo convierte en lo que sobrevive. Las claves son las etiquetas de las facciones, no `A` y `B`.
- `ejercito.js` no toca pantalla ni mapa: `resolver()` y `chance()` sirven tal cual para las batallas que no se jueguen en el mundo.
- Los pesos de `chance()` salen de 553 batallas entre bots con ejércitos al azar en los tres mapas. Cuando dice 25, 65 u 84 %, ganaron el 25, el 70 y el 90 %.
- La unidad única (`uni`) entra desde la etapa 6: ver abajo.

Lo de abajo es el plan original.


`war.start({ cond })` ya recibe condiciones de la campaña (refuerzos, dueños de los puntos, niveles, vehículos presentes). Se amplía a un ejército por bando:

```js
cond = { A: { inf: 3, mot: 1, tan: 2, art: 1, avi: 1, flo: 0, uni: 0 }, B: { …, bun: 2, aa: 1 } }
parte = { gana: 'A', A: { tan: 1, … }, B: { … } }   // lo que sobrevivió, vuelve al mapa
```

Los números de arranque son los del simulador de `guerra.html`. Topes por bando: 4 tanques, 3 exploradores, 2 aviones a la vez; el resto espera como repuesto. Los búnkeres y las armas fijas ya se ubican solos en cada mapa: hay que poder pedir menos.

El mapa de mando reusa las órdenes del escuadrón (`escuadron.js`: ir a un punto, defender, atacar) aplicadas a los demás escuadrones del bando.

## 3. El mundo (hecha)

- `src/mundo/mapa.js` sale de `tools/mundo/partir.py`: 64 territorios con contorno, terreno, recursos, vecinos por tierra y pasos por mar.
- `src/mundo/reglas.js` tiene todo el juego de tablero. El estado `G` es un objeto que se guarda como texto, con versión. `terminar()` cierra el turno y `sigue()` avanza a los rivales; frena en `G.asalto` cuando atacan al jugador.
- Una batalla es `{ por, contra, de, a, E, D, mapa }`. `condiciones(G, B)` la convierte en el `cond` de `war.start`, con `cielo` (hora y clima del territorio ese turno, ver `src/battle/cielos.js`), `vuelta` (de qué punta sale cada bando) y `nombres` (los puntos, sin apellido de Magallanes). Vuelve por `peleada()` o `delegar()`.
- `src/facciones/ANA.js`: las anarquías, derivadas del Imperio con `derivar()`. `src/battle/modelos.js` las recolorea en la placa, sin bajar archivos nuevos. Las siete que empezaron así tienen modelos propios desde la etapa 4.
- Equilibrio medido jugando guerras solas, con el jugador manejado por la misma IA y una ayuda chica: gana cerca de seis de cada diez guerras cortas en Veterano.

Lo de abajo es el plan original.


- `src/mundo/reglas.js`, sin pantalla, igual que `campana.js`: así se pueden jugar cientos de guerras de prueba en segundos.
- Mapa: `docs/enciclopedia_universal/mapa_2100.json` del mod, en la rama `claude/youthful-carson-7d9r1t`. Trae 34 países con contorno, capitales y superficie; Japón está aparte, entre los que pueden nacer. Falta partir los grandes y armar la lista de vecinos y pasos por mar.
- Cada territorio: dueño, terreno (elige el mapa de batalla), recurso, construcciones y guarnición.
- La batalla que no se juega se resuelve con las mismas fuerzas. La fórmula se calibra contra batallas de bots.
- Rivales: puntaje por objetivo (debilidad, valor, distancia, tratados) más un rasgo por facción.
- Guardado con número de versión, como la campaña.

## 4. Facciones propias (hechas las diez)

- Las diez tienen lo suyo; las anarquías siguen con modelos del Imperio recoloreados (`src/facciones/ANA.js`).
- `tools/modelos/cuerpo.py` tiene lo que comparten los soldados con cuerpo de persona: tela, botas, guantes, medidas del esqueleto y armado por clases. Una facción nueva pone su armadura, cabezas, mochilas y armas (ver `fcu_contratistas.py`, sin faldones, y `zjp_samurais.py`, con faldones).
- Por facción: `<sig>_<soldados>.py`, `armas_<sig>.py` y `fijas_<sig>.py`, sus entradas en `lista.py` (`VEHICULOS`, `OBRAS`, `TEXTURAS`, `ART_FIJAS`, `ARMAS`) y su ficha `src/facciones/<SIG>.js` con `piezas` y `restos`. Con `piezas` propias, `derivar()` deja de prestarle modelos.
- Antes de cada tanda, traer la última versión de la rama del mod y comparar los modelos con los usados: `convertir.py` sobre los mismos archivos da lo mismo byte a byte, así que cualquier diferencia es un modelo rehecho.
- `hornear_shooter.py` endereza las piezas cerradas que quedaron con las caras para adentro. Sin eso el horneado las saca por invisibles (pasó con el estandarte del Shogunato).
- Una taza o tapa abierta de un solo lado (`torno` sin tapas) sale al revés si el perfil baja por el eje, y del lado izquierdo no se ve: usar `torno()` de `nas_yanakuna.py`, que la da vuelta. `Obra.caja(r=…)` gira alrededor del origen y no de la caja: usar `caja()` del mismo archivo.
- Los vehículos exportados desde glTF traen los huesos girados en reposo: `recto=True` en su línea de `VEHICULOS` los endereza. Si el `.blend` quedó en otra posición que la malla del mod, `convertir.py` se queda con la del mod.
- El `Visor` del Chasqui no trae cañón: `piezas.explorador.monta` le pone la torreta genérica encima.
- Los dibujos chicos (guardas, emblemas) son lo primero que se come la reducción: NAS y SHD llevan 22.000 triángulos de cerca en vez de 16.000.
- El juego levanta los colores: un azul que en la paleta parece correcto en pantalla sale chillón. En la paleta van apagados; en los vehículos del mod se bajan con `sat` en `TEXTURAS`.

- La torreta de artillero de las naves cuelga del origen del modelo: si la panza queda alta, `piezas.nave.vientre` la sube.

## 5. Terrenos y clima (hecha)

- Los mapas nuevos están en `src/battle/terrenos.js`. Lo que antes preguntaba por el nombre del mapa ahora es un rasgo: `nevado`, `suelo`, `agua`, `duro`, `sol`, `luz`, `flora`, `cultivos`, `pasto`, `mini`, `luci`, `ve`, `tanques`. Un mapa nuevo es un objeto más en esa lista.
- `src/battle/cielos.js`: `cieloPara(id, mapa)` da hora, clima, partículas, suelo mojado y cuánto se ve. `CLIMA` dice qué puede tocar en cada terreno de la guerra mundial. `cieloDe(G, k)` lo elige con el número de turno: es siempre el mismo para el mismo territorio y turno.
- El cielo cubierto (`weather.cubierto` y `manto`, en `src/sky/`) tapa el sol y le da su color a la niebla. Sin eso, una tormenta con muchas nubes seguía pareciendo un día de sol.
- Puentes: `kit.slabs` con `puente: true`. La navegación los usa para la infantería y los vehículos aunque abajo haya agua honda.
- `world.esconde(x, z)`: celdas de 2 m con trigo o follaje tupido.
- Bases: el suelo se empareja con `enBase`. Si no, los edificios de una base quedan en escalones y los vehículos no pueden salir.
- Medido con batallas de bots: los dos lados de cada mapa ganan seguido. Queda una ventaja chica del lado este que no llega a ser clara con 28 batallas, y como las puntas se sortean no beneficia a ninguna facción.

## 4 a 6. Facciones, terrenos y bestias

Por facción: cuatro soldados detallados (`efe_infantes.py` y `asc_automata.py` sirven de base), seis armas en primera persona (`armas_*.py`; la armería saca las 17), armas fijas, nombres y voces. Las bestias del mod tienen modelo, salvo la de Albión, que se hizo acá (`zal_martillo.py`).

**Bestias (hecho).** Los datos están en `src/facciones/bestias.js` y el comportamiento en `src/battle/bestias.js`, por `tipo`: `maneja`, `camina`, `barco`, `fija`, `pasada`, `descuelga` y `brigada`. `Bestia` hereda de `Vehicle` y arma lo suyo en `_nace()`, porque el constructor de `Vehicle` ya la ubica. `E.falta` es el reloj de la fase; `E.t` es el bando. La artillería de las bestias elige blanco con `_bestiaBlanco` y atraviesa en parte los techos (`PASA` en `war.js`).

**Fortalezas (hecho).** El plano de `fortaleza.js` es uno solo. `FORTALEZA.viste(t)` lo viste con `src/facciones/fortalezas.js` antes de armar el mapa, y `world.mat` guarda los colores por dueña (`chapaB@NRE`). La dueña es siempre el lado este: `cond.fort` dice quién es. Las de oruga suben el terreno (`suelo`) para que el casco quede apoyado; la de la Comuna camina a 45 m.

**Golpe a la fortaleza.** `golpear(G, k)` en `reglas.js` devuelve una batalla con `golpe: true`, que se cierra en `cierraGolpe`. `G.F[t].ruina` son los turnos que faltan para que vuelva.

Peso: cada facción ocupa entre 11 y 16 MB en `public/modelos`. Por batalla se bajan dos: entre 24 y 31 MB.
