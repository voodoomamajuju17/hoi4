# Simulador de La Red: ¿muy chica, muy grande o a la medida?

2000 partidas por fila, semilla 2113, desde que nace (2113) hasta el 1/1/2120. Los números de diseño están en `tools/simulador_red/parametros.yaml`; lo que decide el juego (el mapa, las batallas, cuánto manda la IA) está simplificado y marcado como SUPUESTO. Es un dado cargado, no el juego: sirve para comparar diseños, no para predecir una partida.

**Cómo se clasifica una partida.** *Trámite*: muere antes de 9 meses o nunca pasa de 10 regiones. *Se come el mundo*: llega a 80 regiones o sigue en 2120 con 40 o más. *A la medida*: todo lo demás.

## Cuántas veces nace

Con la IA eligiendo al azar en El Despertar (spec/37), cada potencia termina en La Fuga el 10% de las veces. Con las ocho, más la ASC de PLAN-41 con la red caliente (12%), **La Red nace en el 64% de las partidas**. En el resto llega "La Noche que No Pasó".

## El diseño propuesto

Con los parámetros del archivo (la IA que limita con La Red manda el 30% de su ejército):

| | |
|---|---|
| Trámite | 13% |
| A la medida | 85% |
| Se come el mundo | 2% |
| Regiones en su mejor momento (10% / mitad / 90%) | 9 / 17 / 35 |
| Muere (10% / mitad / 90% de las que mueren) | dic 2114 / sep 2115 / jun 2117 |
| Sigue viva el 1/1/2120 | 9% |
| Le terminan al menos un Código de Apagado | 84% (el primero, la mitad antes de jun 2115) |
| Códigos por partida (media) | 1.0 |
| Depósito más grande (mitad de las partidas) | 46 divisiones esperando suministro |
| Brotes por partida (prenden / los aplasta la guarnición) | 4.6 / 0.7 |

**Hasta qué etapa llega:**

| Etapa | llega | la mitad la abre antes de |
|---|---|---|
| 0. El Nodo | 100% | al nacer |
| 1. La Red se Extiende | 100% | mar 2114 |
| 2. Conciencia Distribuida | 57% | feb 2115 |
| 3. El Enjambre | 12% | jul 2115 |
| 4. La Singularidad | 9% | oct 2116 |

## Los tres caminos

Cada camino forzado en todas las partidas (la IA real elige al azar, como el caso de arriba). La regla del mod: ningún camino vale más de 1,3 veces otro. Se compara por las regiones en su mejor momento y por cuánto vive.

| Camino | trámite / medida / se come | regiones en su mejor momento (media / mitad) | sigue viva en 2120 | Códigos (media) |
|---|---|---|---|---|
| Sin camino (versión 3) | 14% / 85% / 1% | 19 / 17 | 7% | 1.0 |
| La Plaga | 12% / 85% / 2% | 20 / 17 | 9% | 0.9 |
| La Marea | 14% / 85% / 1% | 20 / 17 | 6% | 1.0 |
| El Susurro | 7% / 90% / 3% | 21 / 18 | 14% | 1.0 |

**Balance:** el más fuerte (El Susurro) llega en su mejor momento a 1.08 veces las regiones del más débil (La Plaga); dentro de la regla de 1,3.

## El riesgo grande: cuánto manda la IA contra La Red

Es lo que el simulador no puede saber y lo que más cambia el resultado. *Rígida*: el diseño sin los dos resortes (los brotes de desesperación cuando es chica, la sobrecarga y la Emergencia cuando es grande, las etapas que se abren también con el tiempo). *Elástica*: con ellos.

| La IA vecina manda | Rígida: trámite / medida / se come | Elástica: trámite / medida / se come | Elástica: llega a La Singularidad |
|---|---|---|---|
| 10% de su ejército | 1% / 89% / 11% | 0% / 94% / 6% | 30% |
| 20% de su ejército | 6% / 89% / 5% | 4% / 93% / 3% | 14% |
| 30% de su ejército | 21% / 75% / 3% | 13% / 85% / 2% | 9% |
| 40% de su ejército | 27% / 71% / 2% | 15% / 83% / 1% | 6% |
| 50% de su ejército | 43% / 56% / 1% | 26% / 73% / 1% | 4% |

## Lugar fijo o al azar

Qué parte de todas las regiones que toma La Red le saca a una sola nación (la más castigada de cada partida), y cuántas partidas castigan a cada una. Fijo = nace siempre en el Báltico de la ASC.

| | se lleva la más castigada | la más castigada es |
|---|---|---|
| Al azar entre 12 lugares | 59% de lo que toma | APF 14%, SHD 10%, ZAN 10%, HSN 9% |
| Siempre en el mismo lugar | 55% de lo que toma | ASC 70%, SHD 14%, FCU 5%, EFE 2% |

**Dónde nace** (con el lugar al azar):

| Lugar | trámite / medida / se come |
|---|---|
| Islandia y la costa de Noruega | 32% / 67% / 1% |
| Azores y Portugal | 0% / 97% / 3% |
| Sicilia y Túnez | 0% / 99% / 1% |
| Madagascar y Mozambique | 0% / 100% / 0% |
| Socotra y Adén | 0% / 99% / 1% |
| Sri Lanka y el sur de la India | 0% / 93% / 7% |
| Taiwán y Fujian | 80% / 20% / 0% |
| Tasmania y Victoria | 0% / 96% / 4% |
| Hawái y Baja California | 11% / 89% / 0% |
| Cuba y Florida | 25% / 75% / 0% |
| Galápagos y Guayaquil | 0% / 97% / 3% |
| Malvinas y la Patagonia | 0% / 99% / 1% |

## Con plaga o sin plaga

| | trámite / medida / se come | regiones en su mejor momento (mitad) |
|---|---|---|
| Con brotes (una región al azar con divisiones) | 13% / 85% / 2% | 17 |
| Sin brotes | 25% / 75% / 0% | 16 |

## Si sale más fuerte o más débil

Divisiones y calidad del arranque (la calidad es cuánto pelea una división de La Red contra una de una potencia). Cada celda: trámite / se come el mundo. Con suministro, las divisiones de más esperan en el depósito: lo que cambia el resultado es la calidad.

| divisiones \ calidad | 2.4 | 2.7 | 3.0 | 3.3 |
|---|---|---|---|---|
| 45 | 3% / 9% | 2% / 17% | 1% / 27% | 2% / 33% |
| 70 | 2% / 15% | 2% / 18% | 2% / 33% | 2% / 42% |
| 90 | 5% / 18% | 2% / 27% | 2% / 38% | 2% / 48% |
| 120 | 5% / 23% | 1% / 34% | 2% / 45% | 2% / 55% |

