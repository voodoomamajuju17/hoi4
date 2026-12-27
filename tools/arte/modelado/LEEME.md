# Fortalezas modeladas por código

Cada fortaleza es un módulo (`construir`, `huesos`, `pose`, `ANIMS`, `DISPAROS`, `ESCAPES` y sus `MATS`). `base.py` tiene
las formas, `comun.py` las piezas compartidas (orugas, torretas, grúas, banderas).

Hace falta Blender como módulo de Python (solo para modelar; el build del mod no lo usa):

    /usr/bin/python3 -m venv b3d && b3d/bin/pip install bpy pillow numpy

    cd tools/arte/modelado
    b3d/bin/python hornear.py fcu_monopoly SALIDA borrador tres_cuartos,arriba   # un minuto
    b3d/bin/python hornear.py fcu_monopoly SALIDA final                          # unos seis minutos
    cd ../../..
    b3d/bin/python -m tools.arte.modelado.empaquetar SALIDA fcu_monopoly FCU_fortaleza FCU_land_cruiser_entity .
    python3 tools/arte/modelado/revisar.py assets/modelos/FCU_fortaleza/gfx/models/units/FCU_fortaleza FCU_fortaleza poses.png

Módulos: nre_castrum, fcu_monopoly, hsn_kraken, apf_zimbabue, zwe_hetman, zwm_pozo, zal_stonehenge, zwb_sumauma, lib_motorizada, lib_mecanizada,
rep_motorizada, csl_mecanizada, ori_mecanizada, zsl_mecanizada, zsl_tanque_ligero, zsl_motorizada, zsl_movil, zsl_blindado_ligero, zsl_marina, zsl_montana, zsl_artilleria,
zsl_antitanque, zsl_antiaereo, zsl_fortaleza, efe_tanque_ligero, efe_tanque_medio, efe_mecanizada, efe_motorizada, efe_movil, efe_gliptodonte.
`reexportar.py <blend> <glb>` saca el GLB de nuevo sin hornear.
Topes: 50 huesos con la raíz, 65.535 vértices por malla (el exportador la parte solo). Si una chapa no se ve, `hornear.py` avisa la línea.

## Qué unidades lleva cada facción

Lista fija pedida por el usuario (2026-12-25): de ahora en adelante toda facción lleva las mismas que las naciones principales.

- Tierra: infantería, marina, montaña, caballería ("móvil"), motorizada, mecanizada, tanque ligero, tanque medio y fortaleza.
- Mar: destructor, crucero, acorazado, portaaviones y submarino.
- Aire: caza, apoyo cercano y un bombardero (estratégico, naval o táctico, el que mejor le quede a la facción).

Artillería, antitanque, antiaéreo y blindado ligero no son obligatorios: Nueva Seleucia los tiene porque se pidieron aparte.
El blindado ligero (auto blindado) no se hace más: su batallón es solo de la ASC y es el Centinela (`ASC_centinela` lleva la entidad
`ASC_armored_car_entity`). Los demás `*_blindado_ligero` quedan guardados, pero ninguna otra nación puede investigar esa unidad.

## Barcos

`naval.py` es el kit de las flotas: `Casco` (cuadernas con arista, proa lanzada o invertida), `Bloque` (superestructura
facetada: ventanas, rejillas, radares planos y barandas sobre cada pared), `mastil`, `torre_naval`, `ciws`, `celdas`,
`helipuerto`, `dron`, `matricula` y `pose_nave` (mecida, retroceso, radar).

La vara de estilo es `SHD_portaaviones`: buques de guerra creíbles de 2100, detalle chico, nada de caricatura (los juncos con
velas y dragones se probaron y el usuario los rechazó, 2026-12-24).

- Un módulo de barco define `MAR = True` (el horneado lo muestra sobre el agua) y `TEXTURAS = (2048, 1024, 1024)`
  (color, relieve y brillo: 5,6 MB por barco en vez de 14).
- `ba=0.` en un material le saca el barro de las unidades de tierra.
- El largo va en unidades de taller: el build lleva cada barco a la medida de su tipo (`ESCALA` en `emitters/modelos.py`).
- Lo que se copia espejado no puede tener piezas centradas en x = 0: quedan dos caras en el mismo lugar y el horneado sale negro.
- `duplicadas.py <modulo>` avisa si pasa.
- Flota del SHD: `shd_estilo.py` (materiales) y `shd_<barco>.py`.
- Flota de la ASC: `asc_estilo.py` (paleta hueso, grafito y carmesí; `torre_ojo`, `torre_cuna`, `blindaje`, `panelear`, `chimenea`,
  `celosia`, `plato`, `ala` y `ronda`) y un módulo `asc_*` por barco. Son barcos sin tripulación: nada de ventanas de puente. Ojo con
  morros claros más lentes rojas: el primer submarino parecía un tiburón de dibujitos.
- EFE: `efe_estilo.py` (bioacero camuflado, bronce y laurel; `aleta` es el mástil de familia, `base`, `escamas`, `contenedores`,
  `escotilla`, `torre_caparazon`, `tiltrotor`) y un módulo `efe_*` por pieza.
- Misiles que salen de verdad: `misil` + `Salva` (en `efe_estilo.py`). Se abre la tapa, el misil acelera, se vuelca hacia proa y se achica
  cuando ya está lejos. Un hueso puede llevar escala: tercer valor de la pose. Los juegos de `obra.libres` se hornean aparte porque en
  reposo están guardados en su tubo.
- Aviones: `aereo.py` (`fuselaje`, `plano`, `barquilla`, `cabina`, `pose_avion`); `PISO` baja el mar en la foto. Modelo: `efe_bombardero_naval.py`.
- FCU: `fcu_estilo.py` (plata y azul marino; `caseta`, `puente_mando`, `torre_prisma`, `laser`, `sello`, `caza`, `Huso` para submarinos;
  `diamante` es el mástil de familia) y un módulo `fcu_*` por barco. Los anteriores parecían yates por las terrazas blancas con ventanales:
  no volver a eso. En `fcu_portaaviones` los cazas despegan (`despegue`) y en `fcu_transporte` un dron acomoda contenedores.
- HSN: `hsn_estilo.py` (petróleo, bronce, crema y teca: cargueros blindados; `torreon`, `puente_mando`, `torre_cupula`, `chimenea`, `grua`,
  `contenedor`; `tridente` es el mástil de familia) y un módulo `hsn_*` por barco. Los misiles viajan en contenedores: `estiba` arma las pilas y
  `salva_contenedores` dice cuáles son lanzadores. En `hsn_portaaviones` los cazas salen por la rampa y en `hsn_transporte` trabaja un pórtico.
- En un `loft` propio, revisar que la cara mire hacia afuera (el juego no dibuja el revés; el borrador apenas lo muestra más oscuro):
  `python reves.py modulo...` lista los sospechosos (menos de -0,3 es seguro). `python roce.py modulo...` avisa si un misil atraviesa al que lo tira, con la pose de cada cuadro.
- NRE: `nre_estilo.py` (hierro negro, cinturón rojo sangre, travertino y bronce apagado: ingeniería romana, no disfraz; `arco` es el mástil de la
  familia, `vano`/`arqueria`/`arcada_doble`/`galeria` para arcos con algo adentro, `bastion`, `torre_lorica`, `onagro` + `salva_onagros`, `corvus`,
  `texto`/`matricula` en números romanos, `aguila`, `aquila` el caza). Nada de templos, picos dorados, remos ni escudos.
- ZJP: `zjp_estilo.py` (casco índigo por bloques con chapas en antióxido, gris de Kure, linóleo con tiras de latón; `pagoda` es el mástil de la familia:
  plataformas apiladas a la manera del Fuso, no techos de templo; `grua_martillo` es la grúa de la bandera, `torre_riel`, `sol`, `peligro`, numerales
  kanji en `letra`/`texto`/`matricula`, `Torpedos` saltan por la banda y corren hundidos, `tsubame` el caza, `seiran` el dron). Un cuarto de cada barco es
  herencia de la HSN: `bloques(..., hsn={...})` deja tramos en petróleo con fleje de bronce, `tachado` el tridente cruzado con dos brochazos, y alguna
  pieza traída de `hsn_estilo` (puente crema, tridente, contenedores). Nada de dragones, volcanes, faroles ni aleros.
- Liberculto (terrestres): `lib_estilo.py` (negro mate y violeta, ámbar gastado de los tranvías, tira de neón magenta en la frente; `rayos` y
  `emblema` pintan el sol, la cruz y la serpiente sobre cualquier plano, `estandarte` es la bandera pintada, `ventanal`/`ojiva` las bocas de fuego
  ojivales, `rotativa` y `pesada` las armas, `contrato` las tiras del Evangelio, `campana`, `bocina`, `dron`, `creyente` la gente). `plano_q(p, a, b)`
  mira hacia a x b: si la pintura no aparece, está del revés. Los fogonazos los pone el juego en los huesos `muzzle_*` y `boca_*`.
- Tanques del Liberculto: `lib_tierra.py` (los herrajes del EFE y de Nueva Seleucia con la paleta del Liberculto; `ladrillos` + `mezcla` el blindaje
  reactivo de lotes distintos, `boveda` la jaula antidrón ojival, `sol_en` el sol de la bandera sobre una `Cara`, `tambor`, `tronco`). La numeración es
  un artículo del Evangelio del Contrato (§ 33). Van a la misma escala entre sí por `ESCALA_PAIS["MN_LIBERCULTO"]`.
- República Última (terrestres): `rep_tierra.py`, el estilo de la Muralla: hormigón en losas, contrafuertes, troneras, camuflaje de cuadraditos (`pixeles`), chapa de
  silo (`ondas`) y amarillo trigo. Todo lleva su `bobina` de Tesla con condensadores y aisladores. Los rayos (`rayo`, `corona`) son juegos con hueso propio
  que `chispas` agranda un cuadro y achica al otro; van en `o.libres` y no en `DISPAROS`. `alambrado` es la cerca electrificada.
  `Trenes` arma varias orugas iguales (vagones, motos); `silo` y `portal` son el depósito y el portón de chapa. La fortaleza (`rep_fortaleza.py`) es un elevador de granos.
- Liberculto, las cuatro que faltaban: `lib_movil.py` (motos; `jinete` es quien maneja, encapuchado), `lib_marina.py`, `lib_montana.py` (las patas se resuelven con
  `pata(dy, dz)`: la rueda queda quieta aunque el casco se mueva) y `lib_fortaleza.py` (la Catedral; `gloria` es el ventanal encendido). `vuelo` mueve el dron de la Fe.
- Facciones que nacen en la partida (terrestres): `fac_estilo.py`, sobre `lib_estilo.py`. Emblemas de sus banderas (`columna`, `sol_mayo`, `flor`, `ancla`), frisos
  (`guarda_pampa`, `meandro`), `carroceria` (caja por secciones de cinco puntos), `Pared` (franja plana del costado: punto, chapa y pintura), `persona` (casco, gorra,
  chambergo, `cupula` o `cresta`), `motriz` y `fuego` (chorro de lenguas sueltas). Cada una tiene su oficio: la República Última arma con lo que hay en el campo, el Cono Sur
  cruza montañas, el Imperio de Oriente quema y Nueva Seleucia pelea en falange y a la carga.
- Nueva Seleucia: `zsl_estilo.py` junta lo que comparten sus unidades de tierra y tres reglas de diseño. La primera versión
  (animales mecánicos, dorados, columnas) volvió con "están re caricaturas todas": la identidad va en la pintura, no en la forma. Uno: la silueta tiene que explicarse
  como máquina militar del 2100. Dos: arena en tres tonos, herrajes grafito, y una sola chapa violeta con el ancla de Seleuco (`Cara.sello`). Tres: la escala la dan
  las cosas chicas y cotidianas (puertas, manijas, rejillas, bulones, barandas, herramientas), todas en `Cara`, que trabaja apoyada sobre una chapa ya puesta.
  No llevan gente a la vista (pedido del usuario, 2026-12-25). Las matrículas salen de `rotulo` ("ΣΛ 07").
- EFE en tierra: `efe_tierra.py`. Los viejos (2026-11) eran autos deportivos con huecos y cuatro orugas sueltas: no volver a eso. Ahora mandan la fortaleza y los barcos: casco y torre
  de una sola pieza lisa (`Piel`: pocas secciones que se redondean solas; todo se ubica con (y, b) o con `techo`), escamas encimadas con el canto de bronce (`Piel.escama`, `escama_x`,
  `faldon`), laurel pintado y el nombre del tanque en la chapa de abajo. `Cadena` es la oruga de verdad: rodea ruedas de distinto tamaño, con motriz y tensora levantadas, y las ruedas
  de apoyo giran. Cada tanque tiene una razón local: el Yaguareté viene del TAM (motor adelante, puerta en la popa) y el Yacaré es anfibio, para el Iberá.
  El Carpincho (mecanizado) es el VCTP de esa familia y lleva en el lomo el Picabuey, un dron que despega en reposo y en combate; el Ñandú (motorizado) es zancudo, con escamas chicas
  como plumaje y un mástil de tramos que se guarda para correr. Para vidrios y rótulos sobre la piel curva: `Piel.ventana`, `ventana_x` y `rotulo_c` (`rotulo` se hunde en el medio).
  El Aguará (móvil, `efe_movil.py`) es caballería con montas robot: dos bestias de cuatro patas y tres articulaciones por pata, guardamontes blindados y jinete de poncho y casco
  cerrado. La cabeza es la ametralladora con su óptica, a propósito: con el cuello alto parecía una llama. `Manga` hace cuerpos lisos alrededor de una línea (patas, cuello, brazos,
  casco) y `coraza` les apoya una chapa curva; `pata` resuelve los cuatro huesos de cada pata a partir de dónde pisa y cuánto se inclina la canilla.
  El Gliptodonte (unidad única, `efe_gliptodonte.py`) reemplazó a un domo de hexágonos lisos que se leía como tortuga. `Mosaico` siembra puntos sobre cualquier `Piel`, los acomoda
  hasta que quedan parejos y le da a cada uno su placa; `roseta` la levanta y `borde` + `escudete` arman la fila en punta. Las placas nuevas (color hueso, a medio crecer) van solo a la
  izquierda de la torre, por eso esas se modelan aparte del juego espejado. El camuflaje se reparte por placa con `tono`, para que los manchones agarren varias a la vez.
  Lo que va en un juego espejado comparte textura con el otro lado: si de un solo lado hay algo apoyado, su sombra aparece también del otro.
- Lo que sale lejos del vehículo solo en una animación (una llama, un chorro) se modela metido adentro del casco y la pose lo corre a su lugar: el juego mide la malla
  en reposo para darle tamaño, y un chorro dibujado afuera lo achica todo.
- Pintura (`linea`, o material con `pin=True`): se hornea aparte para que no deje sombra. Los números van centrados en una chapa, no
  sobre una junta.

`catalogo.py <salida> <pieza> ...` fotografía las piezas ya instaladas, todas con la misma luz, para compararlas.

## Apoyo cercano

Los ocho aviones de apoyo cercano (`<facción>_apoyo_cercano.py`) están pensados para reconocerse por la silueta desde el mapa, que es de donde se ven:
ocho motores chicos (APF), cuatro ventiladores en ducto (ASC), hidroavión parasol (EFE), ala en rombo (FCU), convertiplano (NAS), cola en arco (NRE),
flecha invertida con hélices a popa (SHD) y doble fuselaje con cañón naval (ZJP). Si se hace otro avión, que no repita ninguna de estas plantas.

- En `aereo.py`: `helice`, `cohetera`, `pilon`, `bola_optica`, `en_v`; para pintar sobre la chapa curva, `faja` y `en_piel` (fuselaje),
  `pano`, `en_ala` y `marco_ala` (ala). Lo que se ve de un avión en el mapa es el lomo: los signos van arriba del ala.
- `apf_estilo.py` (sabana, `kente`, `acacia`, `celdas_solares`) y `nas_estilo.py` (altura, `greca`, `inti`) son nuevos y sirven para las flotas que faltan.
- Los planos que se copian espejados llevan la u de las guardas hacia popa y la v hacia la punta; si quedan al revés no se ven.

## Cazas y bombarderos

Quince aviones más (`<facción>_caza.py`, `<facción>_bombardero_medio.py`, `<facción>_bombardero_naval.py`), con la misma regla: una planta por avión, sin repetir.

- NRE: doble delta con tomas en arco; ala en media luna con seis motores en arcada y cola en T; trimotor jorobado con torpedos pesados.
- ASC: caza sin arriba ni abajo, igual de los dos lados, porque no lleva a nadie adentro; ala volante en W con doce celdas en el lomo; alas en tándem con dos ventiladores en ducto a popa.
- EFE (solo el caza): despegue vertical, con un motor en cada punta del ala que gira sobre su eje y un ventilador en el lomo.
- SHD: hoja de ginkgo sin cola, con tres motores en la muesca y puntas de ala que giran enteras; alas unidas que dibujan un rombo hueco, con proa de vidrio; flecha
  supersónica que baja las puntas en `move` y lanza hacia arriba el planeador que lleva en el lomo (`Salva` con `caida` negativa).
- ZJP (los dos bombarderos): ala larguísima sostenida por riostras de reticulado, con puente de barco y un contenedor de la HSN como bodega; ala oblicua, una sola hoja
  que gira entera sobre el lomo (hueso `ala`) y casco pintado con línea de flotación.
- NAS: delta con el borde de fuga en terrazas; ala en media luna con cola fina, celdas solares y cuatro hélices que empujan; geometría variable, con las alas más plegadas en vuelo que en reposo.

- En `aereo.py`: `tobera`, `tobera_plana`, `conducto` (toma y barquilla de una pieza), `cifra_ala` y `cifra_deriva` (números), `Bombas` y `bomba` (bodega que se abre y suelta).
- En `nre_estilo.py`: `toma` (boca en arco) y `lorica` (bandas del lomo). El caza del ASC da una vuelta de tonel cada diez segundos de vuelo, por eso su `move` dura 240 cuadros.
- Las ventanas sobre una proa curva van con `faja(..., "vidrio", t0, t1)`: una `chapa` es plana y se mete adentro del fuselaje.
- El caza y el bombardero medio llevan dos entidades cada uno (`_fighter` y `_light_plane`; `_tactical_bomber` y `_medium_plane`): el empaquetado conserva las dos.

## Fuerza aérea del Liberculto

Tres drones, con `lib_aire.py` de kit común. La imaginería va en la pintura y en la función, no en la forma: la ranura de sensores es una cruz, los rótulos dicen NO PISAR
(con la serpiente enroscada) y PROPIEDAD PRIVADA, y cada avión lleva el parágrafo del Evangelio del Contrato que le toca.

- `lib_caza.py`, el Milei: cápsula en gota entre dos paneles radiadores en forma de patilla, que se inclinan al virar. Dos rotativas y cuatro misiles.
- `lib_apoyo_cercano.py`, el Sembrador: doble larguero con hélices contrarrotativas atrás y cola en ojiva. Rotativa pesada abajo y ocho drones de un solo uso colgados del ala (`Salva`).
- `lib_bombardero_medio.py`, la Mano Invisible: ala volante furtiva; cada punta se abre en cinco plumas, un hueso por pluma. Es su único bombardero y lleva cuatro entidades
  (`_tactical_bomber`, `_medium_plane`, `_naval_bomber`, `_heavy_plane`).
- `lib_aire.py`: `leyenda` (texto en esténcil), `no_pisar`, `cruz_sensor`, `boca_ojival`, `pegar` y las superficies `en_punta`, `en_lado`, `en_plano`, `en_alas`. Los rótulos van en el juego
  `letras`, sin espejar, y su pintura lleva `pin=True`: si no, al hornear dejan la sombra del texto en el ala de enfrente.

## Fuerza aérea de la República Última

Los hace la cooperativa en el galpón de las cosechadoras: chapa de silo (`acanalar`), pintura gris de la milicia, amarillo trigo y una bobina de Tesla en cada uno. Kit: `rep_aire.py`.

- `rep_caza.py`, el Gorgojo: ala anular; el labio del aro junta la carga, el fuselaje lleva el bobinado y la trompa la suelta. Se guarda parado adentro de un silo, apoyado en las cuatro patas.
- `rep_apoyo_cercano.py`, el Fumigador: biplano de fumigar; el barral de atrás del ala baja tira rayos al suelo (huesos `rayo_*`) y la bobina va sobre el ala alta.
- `rep_bombardero_medio.py`, la Cosechadora: cuerpo ancho que sustenta, cuatro hélices, dos largueros y dos bobinas en el lomo que se descargan una en la otra. Es su único bombardero
  y lleva las mismas cuatro entidades que la Mano Invisible.
- `rep_aire.py`: `manchas` (camuflaje de cuadraditos en chapa curva), `insignia` (la columna, en pedazos chicos), `acanalar`, `medio_torno`, `bobinado`, `rueda`, `turbohelice` y `gruesa`
  (una `losa` sola queda abierta del lado de x0: en una deriva se ve para adentro).
- Los huesos `chispa_*`, `rayo_*` y `cielo_*` no cuentan para el encuadre de la foto.

## Flota del Liberculto

Cinco barcos no tripulados, con `lib_mar.py` de kit común: casco con líneas de ámbar, bocas ojivales, torres de riel, rotativas navales y la pirámide de la familia, que es el mástil
(la punta de bronce está separada del cuerpo y es el radar que gira; hueso `radar`).

- `lib_destructor.py`, el Caminante: al navegar, el casco sale del agua sobre aletas sumergidas (`SUBE`). Una torre, dos rotativas y ocho misiles inclinados.
- `lib_crucero.py`, el Pescador: doce lanchas no tripuladas en rampas (`Lanchas`), que en el ataque caen al agua y salen adelante. Lleva dos entidades (`_light_cruiser`, `_heavy_cruiser`).
- `lib_acorazado.py`, el Patrón Oro: cuatro torres triples en cruz alrededor de la pirámide. El crucero de batalla usa este modelo de respaldo.
- `lib_portaaviones.py`, el Arca: trimarán con la cubierta en cruz latina; el travesaño se apoya en los patines con arcos ojivales. Tres `milei` despegan en el ataque.
- `lib_submarino.py`, el Jonás: sin hélice; la cola son tres tramos articulados y una aleta que bate (`cola1`, `cola2`, `cola3`, `aleta`).

## Flota de la República Última

Cinco barcos con `rep_mar.py` de kit común: casco de placas de hormigón con contrafuertes y banda trigo, búnkeres, torres silo, bobinas y casquetes de Wardenclyffe, cañones de arco
(`Arcos`, contra misiles y aviones) y rayos (`cielo`, `rayo_m`). Los barcos son construcciones de tierra adentro que flotan.

- `rep_destructor.py`, el Arado: proa con reja y vertederas, que al navegar carga y levanta. Dos hormigoneras lanzacohetes que giran entre tiro y tiro (`tambor_D`, `tambor_I`).
- `rep_crucero.py`, el Granelero: puente a proa, máquinas a popa y doce bodegas en el medio; de cuatro salen misiles. La bobina viaja en la grúa pórtico (`grua`). Dos entidades
  (`_light_cruiser`, `_heavy_cruiser`).
- `rep_acorazado.py`, la Represa: un muro de contrafuertes con dos torres de toma, y un arco que salta entre ellas. El crucero de batalla usa este modelo de respaldo.
- `rep_portaaviones.py`, la Cosecha: cubierta pintada como lotes vistos desde el aire, elevador de granos de isla y tres fumigadores que despegan en el ataque.
- `rep_submarino.py`, el Bagre: casco de dovelas con espiras de cobre, ocho silos y cuatro barbas que son electrodos (`barba1_*`, `barba2_*`): tantean quietas, se pegan navegando.

## Vehículos del Kongo

La República Libre del Kongo es el cosmético `ZCO_LIBRE`. Ocho vehículos con `kgo_tierra.py` de kit común: verde de selva, barro de laterita, guardas de tela kuba (`kuba`), cobre a la
vista en cruces de Katanga (`cruceta`), clavos de nkisi nkondi que además frenan drones (`nkondi`), el ojo de vidrio (`nkisi`), pantógrafo para cargar de la línea de Inga
(`pantografo`, `huesos_pant`, `pose_pant`), bidones, bultos, tambor `lokole` y lámparas de minero.

- `kgo_motorizada.py`, el Fula-Fula: camión colectivo de seis ruedas, con la milicia tirando por las ventanillas y dos cañones de 23 mm.
- `kgo_mecanizada.py`, el Creuseur: cargadora de mina articulada (`frente` gira en la articulación). El balde (`balde`) es el escudo y se levanta en el ataque.
- `kgo_tanque_ligero.py`, la Mami Wata: casco de piragua con dos hélices, cañón de 57 mm y el espejo del láser (`espejo`, `haz`).
- `kgo_tanque_medio.py`, el Nkondi: cañón de riel de cobre, proa y torre cubiertas de clavos.
- `kgo_marina.py`, el Pousseur: empujador del río sobre dos tornillos huecos (`tornillo_D`, `tornillo_I`), que flotan y empujan en el agua y en el barro. Cañón de 90 en la proa.
- `kgo_montana.py`, el Nyiragongo: cuatro orugas triangulares que cabecean cada una por su cuenta (`carro_F`, `carro_T`, de a pares) y dos morteros de 120 que salen por la boca de la
  torre. Los arados de atrás (`arado`) van levantados al andar.
- `kgo_movil.py`, los Chukudu: tres monopatines de madera del Kivu con motor en las ruedas. Uno lleva cohetes, otro una ametralladora con una persona más y el tercero un dron (`dron`) que
  despega en el ataque.
- `kgo_fortaleza.py`, el Mokele-Mbembe: excavadora de rodete a 1,5 unidades por metro. `cuello`, `cabeza` y `rodete` bajan a morder en el ataque; `tensar` gira y estira los cables del
  mástil (tercer valor de la pose: la escala del hueso) para que sigan enganchados.

El color del barro es por material: `bc` en `MATS` (si falta, el marrón de siempre).

## Hijos del Cóndor

`nas_hijos_del_condor.py` es el transporte de los paracaidistas del NAS y también su avión de transporte (`NAS_transport_plane_entity`). Cuatro rotores basculantes y seis
paracaidistas con hueso propio, cada uno con otro para el ala rígida: en `idle` bajan por las sogas, en `move` vuelan en formación y en `attack` saltan por la rampa
(`salto(t, lado)` da el punto, el giro y cuánto se abrió el ala). Lo que no se usa en una animación queda achicado adentro de la bodega.

## Vehículos de Eurasia

Los Señores de la Guerra de Eurasia son `ZWE` (y también en su etapa atómica, que es el mismo país). Siete vehículos con `zwe_tierra.py` de kit común: blanco de invierno gastado sobre oliva,
remiendos rojos y negros como los de la Fortaleza del Hetman (`remiendos`), durmientes de vía como blindaje (`durmientes`), reja quitanieves (`reja`), topes, ganchos y faro de locomotora
(`tope`, `gancho`, `farola`), estufa con caño (`estufa`), reactor y torre de enfriamiento (`reactor`, `torre_fria`) y el ícono dorado del Culto del Átomo (`icono`, `atomo`). La escarcha de los
materiales sale de `mu` + `muc` en `hornear.py`. No se ve ninguna persona: fue el pedido.

- `zwe_tanque_medio.py`, el Kurchátov: casco de plato con cuatro orugas, como el Obyekt 279 soviético; reactor y torre de enfriamiento atrás, ícono en la torre.
- `zwe_tanque_ligero.py`, la Drezina: cazador de trenes. Lleva levantadas cuatro ruedas de vía (`riel_F`, `riel_T`).
- `zwe_mecanizada.py`, la Teplushka: vagón con estufa sobre dos bogies de orugas, puerta corrediza y torre de 30 mm.
- `zwe_motorizada.py`, el Tópol: camión de diez ruedas que llevaba un misil; en el tubo va la tropa.
- `zwe_marina.py`, el Burlak: anfibio sobre dos tornillos de Arquímedes (`tornillo_*`, 360 grados por vuelta de marcha), dos torres navales y cohetes.
- `zwe_montana.py`, el Vítiaz: dos vagones de orugas articulados (`cola`) con ocho cohetes sobre rieles que salen de verdad (`cohete_*`, `llama_*`, apartados con `o.libres`).
- `zwe_movil.py`, la Troika: tres aerosanes sin tripulación, con hélice, esquíes y oruga.

## Flota de Eurasia

Cinco barcos con `zwe_mar.py` de kit común: cubiertas de minio rojo, banda blanca con remiendos (`chapas`, que deja lisos los tramos del nombre), casetas con ojos de buey, algunos
encendidos (`caseta`), torres de enfriamiento por chimeneas, radomos dorados en forma de cúpula (`cupula`) y el ícono del Culto en la frente del puente. Sin nadie a la vista.

- `zwe_destructor.py`, el Lun: un ekranoplano. Quieto flota; al moverse y al atacar vuela a ras del agua (lo levanta `pose`). Seis tubos de misiles en el lomo, ocho turbinas (`fan_*`).
- `zwe_crucero.py`, el Yermak: rompehielos nuclear con la roda de fundición, doce escotillones de misiles y dos torres dobles. Dos entidades (`_light_cruiser`, `_heavy_cruiser`).
- `zwe_acorazado.py`, el Batiushka: dieciséis contenedores de misiles en las bandas, tres torres triples y dos torres de enfriamiento.
- `zwe_portaaviones.py`, el Baikonur: rampa a proa y plataforma de lanzamiento a popa. En el ataque se abren los cuatro brazos (`brazo_*`), sube el `cohete` y salen tres aviones.
- `zwe_submarino.py`, el Vodianói: casco ancho de dos hélices, témpanos en el lomo, diez silos y el torpedo atómico trincado en la cubierta de popa.

## Fuerza aérea de Eurasia

Salen de los cementerios de aviones de la estepa: chapa blanca de invierno, oliva y minio remachados encima, un reactor chico en vez de combustible y ningún piloto. Kit: `zwe_aire.py`, que suma los de la flota y `aereo.py`.

- `zwe_caza.py`, el Halcón: un tubo con la toma y el cono en la trompa, alas en flecha invertida y canard. El reactor queda a la vista atrás del ala (`aletas_reactor`).
- `zwe_apoyo_cercano.py`, la Baba Yagá: helicóptero de dos rotores contrarrotativos (`rotor`), patas de tres dedos que se recogen (`pata_*`) y durmientes en los flancos.
- `zwe_bombardero_medio.py`, el Cuervo: cuatro ejes con ocho hélices, reactor en el lomo y torreta de cola. Es su único bombardero y lleva las cuatro entidades, como la Mano Invisible.
- `parches` y `parches_ala`: chapas de otros aviones. Hay que dejar libre con `vale` o `libre` donde va un nombre o un número: el parche queda más alto que la pintura y se come las letras.

## Vehículos de la NRE

Reemplazan a los cuatro de noviembre, rojos y blancos con cresta de casco. Salen del mismo arsenal que su flota y la Castrum. El kit es `nre_tierra.py`: hierro negro, rojo sangre, travertino y
bronce solo en los cantos. Nadie a la vista.

- `banda`: blindaje de lorica. Cada banda sigue las aristas de la `Piel` del casco; los cortes (`Y_`) tienen que caer en las secciones, o el casco asoma por abajo. Devuelve `faceta`, para pintar encima.
- `capital`: letras romanas (se agregaron A, B, D, E, F, G, M, N, O y T al abecedario de la flota). `arco_vidrio` y `reja_arco`: ventanas y salidas de motor de medio punto. `vexillum`: el estandarte.
- `nre_tanque_medio.py`, el Legionario: proa en cuña, torre sin dotación con seis bandas, cañón de 130 mm y ametralladora aparte (`arma`).
- `nre_tanque_ligero.py`, el Vélite: cuatro ruedas grandes por lado, cañón de 60 mm y dos pares de misiles; dos salen de verdad (`misil_*`, `llama_*`, apartados con `o.libres`).
- `nre_motorizada.py`, el Cursus: ocho por ocho con la arquería de ventanas y el portal con rampa.
- `nre_movil.py`, la Biga: tres máquinas de dos ruedas con giróscopo. En marcha se inclinan y levantan la colita; para tirar, apoyan la rueda de cola (`cola_*`).
- `nre_onagro.py`, el Onagro (cohetes): dos haces hexagonales de sesenta tubos sobre las orugas del Legionario. La cuna sube empujada por dos pistones que siguen el ángulo (`cilindro`, `vastago`) y
  baja dos gatos. Diez huesos `misil_*` hacen veintiún disparos: cada uno se usa dos o tres veces. Lleva dos entidades (`NRE_onagro_entity` y `NRE_rocket_artillery_entity`): el empaquetado conserva las dos.
- `nre_mecanizada.py`, el Testudo: caparazón de tres hileras de chapas encimadas y corridas medio paso, cañón de 40 mm y cuatro misiles que salen. `partir` corta igual las caras del casco y las de
  las bandas; sin eso el casco asoma en las esquinas.
- Una cara de cuatro puntas muy alabeada, al espejarse, puede hornearse negra de un lado: se parte en triángulos antes de `espejar` (como en la cabina del Onagro).

## Vehículos del Indostán

Los Señores de la Guerra del Indostán son `ZWI`. Siete vehículos con `zwi_tierra.py` de kit común. La primera versión tenía flores, borlas, colmillos, ojos pintados y amarillo de taxi, y se rehizo
el 2026-12-26 porque parecía de juguete. Ahora llevan la pintura de la flota y los aviones: rosa del desierto gastado y herrajes gris azulado. Lo indio queda en tres cosas: la celosía de fleje
contra cohetes (`jali`), el nombre en hindi (`hindi`) y la rueda de la bandera (`bandera_i`). No volver a sumar adornos. No se ve ninguna persona.

- `zwi_letras.py` genera `zwi_letras.json` con las palabras en devanagari ya en triángulos. Blender no ordena sílabas: solo sirven palabras sin letras unidas ni la i corta.
- `zwi_tanque_medio.py`, el Hathi (Elefante de Guerra): pala topadora, dos radiadores con bisagra (`oreja_D`, `oreja_I`) que se abren después de tirar, y torreta de techo doble (`chico`).
- `zwi_tanque_ligero.py`, el Nag (Cobra): la torre sube 4,4 unidades sobre un cuello de dos tramos (`tramo` sube la mitad). Techo separado contra drones y cuatro misiles que salen de verdad.
- `zwi_mecanizada.py`, el Rajput: seis puestos de tiro salientes por lado y ladrillos reactivos en el techo (`ladrillos`).
- `zwi_motorizada.py`: tres triciclos blindados.
- `zwi_marina.py`, el Magar (Gavial): ocho ruedas, dos hélices y un cañón de 76 mm fijo en la proa (`grande`).
- `zwi_montana.py`, el Palki: un obús de 122 que camina. Las patas se resuelven con `doblar`; para tirar se agacha y apoya las patas cortas.
- `zwi_movil.py`, los Sowar: tres autos de caños sin nadie al volante, con cohetes, rotativa y lanzagranadas.
- Dos caras pegadas una contra la otra se hornean negras (cada una le tapa la luz a la otra): hay que separarlas unas centésimas, como hace `arco_rueda`.

## Flota del Indostán

Barcos desguazados en la playa de Alang y vueltos a armar. Kit: `zwi_mar.py`, que toma las piezas de la flota de Eurasia (`zwe_mar`) con otros colores y suma pisos con troneras de arco
(`palacio`), aleros (`chajja`), radomos sobre columnas (`chhatri`), balcones blindados (`jharokha`), la rueda de la bandera (`insignia`) y la torre de riel (`torre_i`). Nadie a la vista.

- La primera versión tenía ojos en la proa, guirnaldas, flores, lona a rayas y un submarino con forma de tortuga. El dueño la frenó: "demasiado caricatura". Lo indio va en la arquitectura, el
  nombre y la pintura gastada, nunca en la silueta.
- `zwi_acorazado.py`, el Rath: ocho volantes de inercia en tambores cerrados (`volante_*`) que giran más rápido al tirar, y torre de sensores escalonada.
- `zwi_portaaviones.py`, el Baori: a popa, un hangar abierto y escalonado (`pozo`) con drones en las gradas (`lugar`). En el ataque suben seis (`sube_*`) y salen dos por la catapulta (`vuelo_*`).
- `zwi_crucero.py`, el Alang: tres barcos soldados, con las costuras a la vista. Cuatro contenedores sin techo esconden lanzadores que se paran (`lanza_*`). Dos entidades (`_light_cruiser`, `_heavy_cruiser`).
- `zwi_destructor.py`, el Chundan: casco finito con dos flotadores y doce pares de tubos inclinados hacia proa.
- `zwi_submarino.py`, el Kachhua: losetas de goma a juntas corridas (faltan algunas), doce silos, timones en X, propulsor carenado y dos torpedos-dron en el lomo.
- `nombre` pone la palabra en un plano: si sigue la curva del casco, la sombra se mete adelante de la letra.
- Los abanicos de triángulos van en una sola `malla`: sueltos, cada triángulo ocupa su lugar en la textura y baja la resolución de todo (pasó con `arco_p`).

## Fuerza aérea del Indostán

Aviones de guerra sin adornos: rosa del desierto gastado con manchas gris azulado, deriva ladrillo con la rueda y nombre en hindi. Kit: `zwi_aire.py`, sobre el de Eurasia.

- `zwi_caza.py`, el Talwar: ala de un solo borde curvo, pelado hasta el metal (`filo`), dos derivas inclinadas y dos motores.
- `zwi_apoyo_cercano.py`, el Gidh: carguero de montaña con los motores arriba del ala, blindaje atornillado y cañón rotativo (`canon`) que gira al tirar.
- `zwi_bombardero_medio.py`, el Vimana: jumbo de pasajeros con los arcos pintados alrededor de las ventanillas tapadas (`ventanillas`). Es su único bombardero y lleva las cuatro entidades.
- `manchas_ala` y `alerones` cortan en las estaciones del ala (`_cortes`): si no, la pintura se hunde donde la chapa quiebra.
- Blender no acomoda el devanagari: la i breve se escribe delante de su consonante (ver `zwi_letras.py`).

## Vehículos del Néyed

El Néyed es `ZWM`. Siete vehículos con `zwm_tierra.py` de kit común, que toma piezas del Indostán y cambia pintura y fierro. La idea es una sola: el petróleo se terminó y quedaron caños, torres de
vidrio vacías y arena. De ahí salen los caños colgados como blindaje (`caneria`, `tuberia`), el techo solar de vidrio negro (`vidrios`, `techo_solar`), el respiradero de triángulos de las casas de
barro (`furjat`) y la torre de viento como toma de aire (`barjil`). El camuflaje es el del uniforme de su infantería. Sin adornos y sin nadie a la vista.

- `zwm_letras.py` genera `zwm_letras.json`. Blender no une el árabe ni lo escribe al revés: el script elige la forma de cada letra (inicial, media, final) y da vuelta la palabra. Se dibuja con `arabe`.
- `zwm_tanque_medio.py`, el Masmak: torre sin dotación, cañón de 130 mm y una pesada en el techo (`mg`).
- `zwm_tanque_ligero.py`, el Dhib (Lobo): cuatro orugas triangulares (`Trenes`, una por hueso `carro_A` y `carro_P`) y misiles que salen de verdad.
- `zwm_mecanizada.py`, la Qafila (Caravana): dos cuerpos articulados; el de atrás es el hueso `vagon`.
- `zwm_motorizada.py`, el Jamal (Camello): camión de los campos petroleros con una doble de 23 mm.
- `zwm_marina.py`, el Sanbuk: aerodeslizador. La pollera tiene hueso propio y las hélices giran siempre.
- `zwm_montana.py`, el Wa'l (Íbice): seis ruedas en brazos (`brazo`) y balancines (`balancin`), como los robots de Marte.
- `zwm_movil.py`, los Wanit: tres camionetas sin nadie al volante, cada una con otra arma.
- La bandera va por franjas (`CAMPOS`): un paño grande de una sola pieza queda plano y la onda de la tela lo tapa.

## Vehículos del Amazonas

El Amazonas es `ZWB`. Cinco vehículos (por pedido, marina y montaña no se hacen más) con `zwb_tierra.py` de kit común. La idea: el ejército de un coronel que manda desde una cañonera es lo que había
en los aserraderos y en los puertos. Máquinas forestales amarillas repintadas de verde, troncos de ipê y planchas de caucho de blindaje, tomas de aire altas para cruzar ríos y barro rojo.

- `troncos` y `leno` hacen los rollizos zunchados; `borracha`, las planchas de caucho; `cuchilla`, la cuña de abrir picada; `tumbarramas`, los caños que levantan las ramas.
- `nombre` escribe a plantilla en portugués (alfabeto propio, con É y Ú). `hacha_p` y `bandera_b` dibujan la bandera; los campos se cortan en tiras (`_tira`) para seguir la onda del paño.
- `zwb_tanque_medio.py`, el Mapinguari: cañón corto de 152 mm, porque en la selva se pelea a cien metros.
- `zwb_tanque_ligero.py`, el Jacaré: casco de barco con orugas y dos chorros de popa.
- `zwb_mecanizada.py`, la Boiúna: dos tornillos de Arquímedes (`tornillo`), espejados y girando al revés uno del otro.
- `zwb_motorizada.py`, el Toreiro: camión forestal articulado de ocho ruedas; la caja y la grúa van en `vagon`.
- `zwb_movil.py`, los Queixada: tres todoterrenos de pantano con ruedas de baja presión.

**Huecos en el casco (2026-12-27).** `tapadas` sacaba cuadrados torcidos que sí se veían: según por qué diagonal se parta, el rayo sale de atrás del propio doblez. Partirlos siempre por
la misma diagonal arreglaba unos y perdía otros. Ahora se miden enteros y con las dos diagonales, y solo sale lo tapado en las tres. Los modelos que perdían 2 unidades cuadradas o más se hornearon de nuevo.