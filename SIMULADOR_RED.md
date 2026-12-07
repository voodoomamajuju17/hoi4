# Simulador de La Red: ¿muy chica, muy grande o a la medida?

2000 partidas por fila, semilla 2113, desde que nace (2110) hasta el 1/1/2120. Los números de diseño están en `tools/simulador_red/parametros.yaml`; lo que decide el juego (el mapa, las batallas, cuánto manda la IA) está simplificado y marcado como SUPUESTO. Es un dado cargado, no el juego: sirve para comparar diseños, no para predecir una partida.

**Cómo se clasifica una partida.** *Trámite*: muere antes de 9 meses o nunca pasa de 10 regiones. *Se come el mundo*: llega a 80 regiones o sigue en 2120 con 40 o más. *A la medida*: todo lo demás.

## Cuántas veces nace

Con la IA eligiendo al azar en El Despertar (spec/37), cada potencia termina en La Fuga el 10% de las veces. Con las ocho, más la ASC de PLAN-41 con la red caliente (12%), **La Red nace en el 64% de las partidas**. En el resto llega "La Noche que No Pasó".

## El diseño propuesto

Con los parámetros del archivo (la IA que limita con La Red manda el 30% de su ejército):

| | |
|---|---|
| Trámite | 7% |
| A la medida | 88% |
| Se come el mundo | 5% |
| Regiones en su mejor momento (10% / mitad / 90%) | 10 / 18 / 43 |
| Muere (10% / mitad / 90% de las que mueren) | dic 2111 / nov 2112 / sep 2115 |
| Sigue viva el 1/1/2120 | 9% |
| Le terminan al menos un Código de Apagado | 85% (el primero, la mitad antes de jun 2112) |
| Códigos por partida (media) | 1.1 |
| Depósito más grande (mitad de las partidas) | 50 divisiones esperando suministro |
| Brotes por partida (prenden / los aplasta la guarnición) | 6.8 / 1.8 |

**Hasta qué etapa llega:**

| Etapa | llega | la mitad la abre antes de |
|---|---|---|
| 0. El Nodo | 100% | al nacer |
| 1. La Red se Extiende | 100% | feb 2111 |
| 2. Conciencia Distribuida | 62% | mar 2112 |
| 3. El Enjambre | 14% | ago 2112 |
| 4. La Singularidad | 12% | jul 2114 |

## Los tres caminos

Cada camino forzado en todas las partidas (la IA real elige al azar, como el caso de arriba). La regla del mod: ningún camino vale más de 1,3 veces otro. Se compara por las regiones en su mejor momento y por cuánto vive.

| Camino | trámite / medida / se come | regiones en su mejor momento (media / mitad) | sigue viva en 2120 | Códigos (media) |
|---|---|---|---|---|
| Sin camino (versión 3) | 11% / 86% / 3% | 20 / 17 | 6% | 1.0 |
| La Plaga | 9% / 86% / 5% | 22 / 17 | 8% | 1.0 |
| La Marea | 10% / 89% / 1% | 21 / 17 | 4% | 1.1 |
| El Susurro | 7% / 88% / 5% | 23 / 18 | 10% | 1.1 |

**Balance:** el más fuerte (El Susurro) llega en su mejor momento a 1.08 veces las regiones del más débil (La Marea); dentro de la regla de 1,3.

## El riesgo grande: cuánto manda la IA contra La Red

Es lo que el simulador no puede saber y lo que más cambia el resultado. *Rígida*: el diseño sin los dos resortes (los brotes de desesperación cuando es chica, la sobrecarga y la Emergencia cuando es grande, las etapas que se abren también con el tiempo). *Elástica*: con ellos.

| La IA vecina manda | Rígida: trámite / medida / se come | Elástica: trámite / medida / se come | Elástica: llega a La Singularidad |
|---|---|---|---|
| 10% de su ejército | 1% / 79% / 20% | 0% / 85% / 15% | 39% |
| 20% de su ejército | 7% / 81% / 12% | 4% / 88% / 8% | 22% |
| 30% de su ejército | 17% / 79% / 4% | 7% / 88% / 5% | 12% |
| 40% de su ejército | 33% / 64% / 3% | 16% / 81% / 3% | 8% |
| 50% de su ejército | 39% / 59% / 3% | 24% / 74% / 2% | 5% |

## Lugar fijo o al azar

Qué parte de todas las regiones que toma La Red le saca a una sola nación (la más castigada de cada partida), y cuántas partidas castigan a cada una. Fijo = nace siempre en el Báltico de la ASC.

| | se lleva la más castigada | la más castigada es |
|---|---|---|
| Al azar entre 12 lugares | 58% de lo que toma | APF 16%, ZAN 10%, EFE 10%, ASC 9% |
| Siempre en el mismo lugar | 64% de lo que toma | ASC 94%, ZWB 2%, SHD 1%, ZAN 1% |

**Dónde nace** (con el lugar al azar):

| Lugar | trámite / medida / se come |
|---|---|
| Islandia y la costa de Noruega | 1% / 97% / 3% |
| Azores y Portugal | 0% / 88% / 12% |
| Sicilia y Túnez | 1% / 95% / 4% |
| Madagascar y Mozambique | 1% / 94% / 6% |
| Socotra y Adén | 0% / 97% / 3% |
| Sri Lanka y el sur de la India | 0% / 83% / 17% |
| Taiwán y Fujian | 69% / 31% / 0% |
| Tasmania y Victoria | 0% / 97% / 3% |
| Hawái y Baja California | 5% / 94% / 1% |
| Cuba y Florida | 19% / 80% / 1% |
| Galápagos y Guayaquil | 0% / 94% / 6% |
| Malvinas y la Patagonia | 0% / 95% / 5% |

## Con plaga o sin plaga

| | trámite / medida / se come | regiones en su mejor momento (mitad) |
|---|---|---|
| Con brotes (una región al azar con divisiones) | 7% / 88% / 5% | 18 |
| Sin brotes | 19% / 81% / 0% | 16 |

## Si sale más fuerte o más débil

Divisiones y calidad del arranque (la calidad es cuánto pelea una división de La Red contra una de una potencia). Cada celda: trámite / se come el mundo. Con suministro, las divisiones de más esperan en el depósito: lo que cambia el resultado es la calidad.

| divisiones \ calidad | 2.4 | 2.7 | 3.0 | 3.3 |
|---|---|---|---|---|
| 45 | 2% / 19% | 2% / 32% | 1% / 42% | 2% / 56% |
| 70 | 4% / 25% | 1% / 38% | 3% / 47% | 1% / 67% |
| 90 | 5% / 29% | 3% / 43% | 3% / 53% | 3% / 66% |
| 120 | 4% / 31% | 3% / 48% | 2% / 64% | 0% / 71% |

