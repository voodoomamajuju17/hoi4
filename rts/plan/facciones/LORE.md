> **Primera lectura, hecha sin los textos del mod.** Tiene cosas que resultaron falsas (qué presta cada Casa, de dónde sale el Bioacero, qué es la Armonía). Vale `FACCIONES.md`, que se comprobó contra la enciclopedia. Queda por las perillas: qué cuesta tocar cada parte del juego.

# Las diez facciones: qué hay escrito, qué se ve y qué se puede tocar

Para quien diseñe lo propio de cada facción del RTS. Junta lo escrito hasta el 28 de diciembre, dice de dónde sale cada cosa y marca lo que falta. No propone reglas: la última parte es la lista de **perillas**, con lo que cuesta cada una.

## Lo primero que hay que saber

1. **Los diez sistemas del shooter son diez nombres para cuatro efectos.** Si se copian tal cual, salen las diez pinturas que no se quieren.

   | Efecto real | Quiénes |
   |---|---|
   | «Mi tropa recibe menos daño» | EFE (−8/−13/−18 %), NRE (formación), NAS (−20 %, 25 s), SHD (−5 o −14 %) |
   | «Me llegan refuerzos» | FCU (+6), ZJP (+9, con deuda), APF (+7 y +2) |
   | «Apunto mejor o peor según una cuenta» | ASC (carga del Cómputo), HSN (puntos en la mano). SHD, NRE y NAS también lo llevan de yapa |
   | «Le arruino algo al otro» | ZAL, la única |

   Además se curan solas tres (EFE, HSN, APF). Lo que las separa está en el lore, en las bestias y en los dones del mapa del mundo, no en esos números.
2. **Nueve de las diez láminas son el mismo cuerpo vestido distinto**: misma pose, misma altura, el mismo molde de fusil. La única silueta diferente es la de la Comuna. Sólo Albión y la Federación muestran la cara.
3. **El núcleo de hoy no sabe qué facción sos.** `partida.js` guarda `fac` y no lo lee ningún archivo de `nucleo/`. Todo lo distinto está por hacer, y se puede hacer sin deshacer nada.
4. **El mod del repo casi no define mecánicas.** De las ocho naciones del spec, una sola (la Comuna) tiene un sistema cerrado. Shogunato y Albión ni figuran. Casi todo lo jugable lo puso el shooter.

## De dónde sale cada cosa

| Marca | Qué es | Cuánto manda |
|---|---|---|
| **[canon]** | `spec/*.yaml` con fuente en el documento del mod | Manda |
| **[spec, inventado]** | Mismo lugar, marcado ahí como inferido o inventado | Se puede cambiar |
| **[shooter]** | `shooter/`. Su README (línea 269) sólo reconoce como del mod los dos primeros países, los umbrales 5/10/15 y el Cómputo; el resto es inventado para el juego | Es lo ya publicado: cambiarlo se nota |
| **[2ª mano]** | una nota de trabajo que no está en el repo: resumen de una versión mucho más grande del mod (enciclopedia, crónicas) que **no está en disco**. Las citas entre comillas son del mod, pero no las pude cotejar | Buen material, sin verificar |
| **[RTS]** | Planes y hojas de estilo nuestros | Es nuestro |
| **[lámina]** | Lo que vi en `shooter/public/arte/<XXX>.webp` | Lo que se ve |
| **[lectura]** | Conclusión mía a partir de lo anterior | Discutible |

Rutas que se repiten:
- **FAC** = `shooter/src/facciones/` (`<XXX>.js`, `bestias.js`, `fortalezas.js`)
- **SPEC** = `spec/`
- **MUNDO** = `shooter/src/mundo/reglas.js`, líneas 24-35 (dones, objetivos y lealtad)
- **GUERRA** = `shooter/plan/guerra.html`, líneas 86-98
- **ESTILOS** = una nota de trabajo que no está en el repo
- **QUIENES** = `rts/src/facciones/<XXX>.js`, línea 5 (en obra, de otro equipo)
- **MAQUETA** = una nota de trabajo que no está en el repo, con resultados en una nota de trabajo que no está en el repo
- **NÚCLEO** = `rts/src/nucleo/`

`SPEC/10_legacy_lore.yaml` **no es canon**: Augustus Valerius, New Roman Axis, el manifiesto FASK, la República Ultracapitalista, el Pacto de Bosques Eternos, la capital Gaia. No usar.

---

## EFE · Imperio

*Imperio Ecofascista. Personas. El villano que se cree jardinero.*

- **De qué vive.** Del monte y del metal que hace con él. El Bioacero es su recurso exclusivo [canon, `SPEC/06_mechanics.yaml`]. Prefiere «fabricarlo mal antes que comprarlo bien»: autarquía [spec, inventado, `05_ideas.yaml`]. Las cubas de Bioacero le sacan agua a las ciudades [2ª mano]. En el shooter crece con el tiempo y más rápido con un **vivero** propio [shooter, `FAC/EFE.js`].
- **Qué cree.** Que el colapso ecológico se arregla mandando. «Conservación coercitiva» [canon §3.2]. «La obediencia no se pide; se da por supuesta.» La reforestación es trabajo obligatorio y la Guardia Verde cuida la línea de árboles «como si fuera una frontera». «Los nacimientos, las calorías y los kilómetros los asigna el mismo ministerio.» [spec, texto inventado sobre conceptos canon]. En las paredes: «PRIMERO LA TIERRA», «EL MONTE NO OLVIDA», «DE LA RAÍZ, EL ACERO», «SANGRE, SAVIA Y FUNDICIÓN» [shooter, `FAC/fortalezas.js:14`].
- **Cómo habla.** Rioplatense seco, de pocas palabras: «Aguantamos {x}.», «{x} no se entrega.», «Arriba, que falta.», «Te debo una.» [shooter]. Ojo: es la radio **más neutra de las diez** y no se le oye la ideología [lectura].
- **Soldados y máquinas.** Guardias, gente («Gdia.» Quiroga, Oyarzún, Cayún, Mamani). Vehículos con nombre de bicho o árbol: Yaguareté, Ñandú, Cóndor, Carancho, Quebracho, Tero, Volcán. **Bestia:** Gliptodonte, el tanque más grande, que se cura si nadie le pega por 8 s.
- **Sistema propio.** Bioacero 5/10/15: Fundiciones, Industria, Armadura Viviente [umbrales canon «por ejemplo»; **no está escrito qué se acumula**, Q021]. Don en el mapa: Vivero, una infantería gratis por turno [MUNDO]. En la versión grande del mod es «metal vivo» que rebrota, y guardar de más lo pudre [2ª mano].
- **Defecto.** Arranca blando y depende de los viveros [`res/disenos_diez.md`]. Industria chica y sed [2ª mano]. El canon pide que lleve «ventajas claras y también cuellos de botella propios» [§1].
- **Lámina.** Armadura verde con filos de cobre y **vetas doradas que la recorren como raíces**. Casco cerrado con cresta baja y respirador de cobre: no se le ve la cara. Faldón verde de abrigo, pantalón camuflado rasgado, botas marrones.
- **Tres imágenes que no son de nadie más.** (1) El monte que avanza y se come el campo. (2) Un caparazón enorme que se retira lastimado y vuelve sano. (3) Cúpulas verde oliva con nervios dorados y garitas de guardia: un vivero que parece un cuartel [ESTILOS].
- **Cuidado.** Es una dictadura ecofascista. Se cuenta como lo que es: disciplina, racionamiento, trabajo obligatorio. Nada de épica verde.
- **Sin escribir.** Qué acumula el Bioacero (Q021). Qué es EPI (Q022). Si la Guardia Verde y las Milicias Verdes son lo mismo (Q041). Los umbrales se contradicen: 5/10/15 acá, 8/16/24 en la versión grande.

## ASC · Comuna

*Comuna Socialista Automatizada. Autómatas. La oficina que ganó la revolución.*

- **De qué vive.** De la capacidad de sus datacenters. Es **el único circuito cerrado del canon**: los datacenters dan capacidad, los ejércitos autónomos la consumen y, si se pasa, pierde organización y suministro [canon §4.1].
- **Qué cree.** «DE CADA UNIDAD, SU CÓMPUTO / A CADA UNIDAD, SU TAREA», «LA MÁQUINA NO DUERME», «DESCANSAR ES RECARGAR» [shooter, `fortalezas.js`]. «Autómatas sin patrón. Hay un plan para cada cosa, y el plan no duerme.» [QUIENES]. El lado oscuro: corta la calefacción por «prioridad de cómputo. Duración estimada: once días»; «QUÓRUM HUMANO: NO REQUERIDO» [2ª mano].
- **Cómo habla.** Burocracia de máquina, sin emoción: «Blanco asignado.», «Agradecimiento registrado.», «Criterio propio habilitado.», «Unidad repuesta.» [shooter].
- **Soldados y máquinas.** Robots con número («U-1040»). Vehículos con nombre de fábrica: Tractor T-90 Comunal, Centinela, Vector, Saeta, Doble Turno, Cuádruple, Plan Quinquenal. **Bestia:** Centinela III, seis patas y dos cañones; marca a los de cerca, y «lo que ve lo ven todos» [GUERRA].
- **Sistema propio.** Cada autómata usa 1 de Cómputo, 2 si maneja. Pasada la capacidad, **todos** fallan hasta 70 % más; con lugar de sobra, apuntan mejor [shooter]. Don: Línea de montaje, vehículos más baratos. Recupera sus máquinas caídas del campo [2ª mano].
- **Defecto.** El apagón: le volás los datacenters y se frena el ejército entero.
- **Lámina.** La única que **no es una persona con armadura**. Robot blanco hueso, gastado, con pintura roja saltada. Un solo ojo, una lente roja. Cuello y cintura de fuelle negro con pistones, tan finos que ahí no entra nadie. Antena.
- **Tres imágenes.** (1) Un ejército sin nadie adentro que sale de una línea de montaje sin parar. (2) Cápsulas blancas de seis lados paradas sobre patas, con radar [ESTILOS]. (3) Todos tartamudeando a la vez cuando se satura la red.
- **Sin escribir.** Quién manda: puede ser un consejo, una IA o rotativo, y el spec pide no inventarlo (Q016). Los números del Cómputo (Q023).

## FCU · Unión

*Unión Libre Corporativa. Personas contratadas. La guerra como servicio.*

- **De qué vive.** De la plata que trabaja: cada punto tomado paga dividendos y, con la caja llena, llegan refuerzos contratados [shooter]. En el canon tiene dos cosas: el **equilibrio civil-militar** («que militarizarse tenga un coste real sobre la economía civil, y viceversa») y **Cuatro Corporaciones** «con influencia propia», sin nombre ni rubro [canon §5].
- **Qué cree.** «EL MERCADO NUNCA CIERRA», «UNA ACCIÓN, UN VOTO», «LA COMPETENCIA ES EL ENEMIGO», «CADA OBÚS ES UNA OFERTA FINAL», «LEA EL CONTRATO ANTES DE MORIR» [shooter]. «El mar sube, y no logramos ponerle precio.» [2ª mano].
- **Cómo habla.** Como una oficina de cobranzas armada; es la más graciosa: «Te sigo. Va a la factura.», «Se abre la licitación por {x}.», «Sucursal abierta.», «Cuenta cerrada.», «¡Voy! ¡No firmes nada!», «No llego. No me pagan para eso.» [shooter].
- **Soldados y máquinas.** Contratistas («Ctta.» Rourke, Osei, Navarro). Dividendo, Cobrador, Bono, Mercado Negro, Cláusula, Póliza, Embargo. **Bestia:** Ala de Obsidiana, que pasa y larga tanques en paracaídas detrás del frente.
- **Sistema propio.** Dividendos. Variante del plan de guerra: «Las Cuatro: contratás refuerzos en plena batalla. Se paga con dividendos **y suma escándalo**» [GUERRA]. Don: Contratistas, lo que recluta pelea en el mismo turno. En la versión grande, la corporación hostil te sabotea [2ª mano].
- **Defecto.** Plata guardada es tropa que no está. Es cara y nadie le es fiel: lealtad 0,3, la más baja de las diez [MUNDO].
- **Lámina.** Cerámica **blanca brillante y azul marino, limpia, sin un raspón**. Visor ancho verde azulado, galones en hombros y rodillas, bobinas de cobre en la punta del fusil. Parece recién entregado.
- **Tres imágenes.** (1) Un edificio que es un gráfico de barras que subió, con cartel de cotizaciones encendido [ESTILOS]. (2) Un campo vacío que se llena de tropa de golpe cuando se paga. (3) Tanques con paracaídas cayendo a tus espaldas.
- **Cuidado** [ESTILOS:65]. Sin águilas, estrellas y barras ni logotipos que recuerden a una empresa de verdad.
- **Sin escribir.** Nombre y rubro de las Cuatro (Q017). Qué mueve la barra civil-militar (Q024).

## ZJP · Shogunato

*Shogunato de los Astilleros. Personas. Honor a crédito.*

- **De qué vive.** De prestado. Las Casas (Kanemura, Sakaguchi, Akabane) le adelantan tropa; si no cumple a tiempo, se la cobran [shooter]. Y de los astilleros, que forjan todo.
- **Qué cree.** «LA DEUDA SE PAGA DE PIE», «DE CADA CASA, UNA HOJA», «EL ASTILLERO FORJA, EL SHOGUN MANDA», «DORMIR CON LA ARMADURA PUESTA», «NADIE RETROCEDE DOS VECES» [shooter].
- **Cómo habla.** Formal, de usted, casi sin emoción: «Mi sable es suyo.», «Por {x} y por la Casa.», «Un corte.», «{x} saldó su deuda.», «Sin señor, sin rumbo.» Es la única de carne y hueso que trata de usted; las otras dos son las de autómatas.
- **Soldados y máquinas.** Personas (`vivo: true`), «los samuráis de acero» («Ronin» Mori, Kanemura). Kabuto, Kitsune, Tonbo, Hayabusa, Hachi, Tsuru, Raijin. Los rangos terminan en «Brazo de **la** Shōgun»: el shooter ya la hizo mujer; el lema de la pared dice «el Shogun». **Bestia:** Mecha III, nueve metros, cañones de riel y katana; de cerca corta tanques. Es la única que se para en dos pies.
- **Sistema propio.** Giri: +9 refuerzos y 70 s para tomar un punto; si no, −11 [shooter]. Versión probada en maqueta: 3 tanques prestados, 90 s para romper el doble de lo que valen. Don: las Casas adelantan industria y cobran si perdés territorio.
- **Defecto.** El reloj. Si el otro se encierra y no le regala nada, se queda debiendo. Casas enfrentadas entre sí [2ª mano]. Lealtad 0,45.
- **Lámina.** Casco azul noche con **dos cuernos rojos**, máscara roja con bigote negro y ojos encendidos. Hombreras y faldón de láminas rojas, dos sables a la cintura y uno a la espalda, cordón rojo con moño, paño a cuadros.
- **Tres imágenes.** (1) Tanques ajenos que llegan con un reloj encima, y las Casas que vienen a buscarlos. (2) Un castillo de teja azul noche que se cierra como una armadura [ESTILOS]. (3) Una figura de dos pies que saca la espada contra un tanque.
- **Cuidado** [ESTILOS:77]. Sin sol naciente, templos ni figuras sagradas, letras reales ni decorado de restaurante.
- **Sin escribir.** **No figura en el spec del repo**, y en la versión grande tampoco existe al empezar 2100 [2ª mano]. Qué distingue a cada Casa: de segunda mano, una es de economía, otra de asalto y otra de clones.

## NRE · Roma

*Neo Imperio Romano. Personas. Un ejército que lleva la ciudad a cuestas.*

- **De qué vive.** De ganar. La Gloria la dan los puntos tomados y las bajas, y se apaga sola [shooter]. El canon sólo dice Legiones y Oficiales: «ejército potente condicionado por mando/estructura» [canon].
- **Qué cree.** «LA LEY VA ADELANTE», «DE CADA CIUDAD, UNA COHORTE / DE CADA COHORTE, UNA CIUDAD», «EL CAMPAMENTO SE LEVANTA AL ALBA», «TODOS LOS CAMINOS LOS HACEMOS NOSOTROS» [shooter]. El águila «es de aluminio y pesa menos que mi mochila. Igual nadie quiere ser el que la pierda» [2ª mano].
- **Cómo habla.** Camarada y solemne: «Cerramos filas.», «Escudos acá.», «Rompemos filas.», «¡Nadie queda atrás, voy!», «{x} ya cruzó el río.», «Júpiter contesta.» [shooter].
- **Soldados y máquinas.** Legionarios («Leg.»). Legionario, Cursus, Aquila, Fulmen, Escorpión, Ícaro, Vulcano. **Bestia:** Onagro, doce cohetes en seis segundos sobre un lugar.
- **Sistema propio.** Formación: tres o más juntos a pie se cubren; cuanta más Gloria, más atajan. **El que va adelante espera a los suyos** y el que quedó atrás apura [shooter, `marcha()` en `NRE.js`]. Don: la legión que gana atacando suma infantería. Variante: «tres ejércitos con nombre y prestigio. **Si ganan mucho, empiezan a pedir**» [GUERRA].
- **Defecto.** La artillería, porque va apretada. Legiones que se amotinan si tienen demasiada fama; falta de grano [2ª mano]. En la maqueta fue la que peor defendió: aguanta 18 %.
- **Lámina.** Casco hueso con **cresta roja parada**, dos ojos encendidos, respirador de filtros dorados. **Un escudo rectangular bordó en la espalda**, faldón de tiras de cuero, un emblema dorado en forma de alas en el pecho.
- **Tres imágenes.** (1) Un bloque que avanza al paso, todos juntos, y no se rompe. (2) Donde para, planta un campamento. Está escrito tres veces: en el lema, en QUIENES («Donde paran, levantan una ciudad») y en ESTILOS («Un campamento que decidió quedarse»). (3) Doce estelas que salen a la vez.
- **Cuidado** [ESTILOS:89]. Sin siglas del ejército romano, haz de varas, saludos ni águila de frente con alas abiertas. La lámina trae alas en el pecho: revisar.
- **Sin escribir.** Qué es una legión en reglas (Q028). El spec dice que es «la facción con más distancia entre concepto y sistema».

## ZAL · Albión

*República Obrera de Albión. Personas. Un taller en huelga contra las máquinas ajenas.*

- **De qué vive.** Del trabajo de taller: carbón, vapor y martillo [shooter; carbón y lana son inventados en 2ª mano]. **No tiene recurso propio escrito en ningún lado.**
- **Qué cree.** «NINGÚN AMO, NINGUNA MÁQUINA», «LA QUE NO SIRVE AL OBRERO, SE ROMPE», «DE CADA TALLER, UN MARTILLO», «LA CALDERA NO SE APAGA», «TÉ A LAS CINCO, PELEE QUIEN PELEE» [shooter]. «TRAIGAN MARTILLOS. NO TRAIGAN FUEGO: LOS EDIFICIOS SON NUESTROS» [2ª mano]. Una excepción cariñosa: la máquina analítica es «LA ÚNICA QUE DEJAMOS EN PIE».
- **Cómo habla.** Compañeros de turno: «Con vos, compañera.», «A {x}, sin apuro y sin pausa.», «Barricada en {x}.», «A martillazos con ese.», «Chatarra.», «Remachado y listo.», «Te debo una pinta.» [shooter].
- **Soldados y máquinas.** Obreros («Ob.» Ashworth, Penderyn, Ludd), brigadas de tweed y delantal, máquinas remachadas que se arreglan a martillo. Yunque, Carbonero, Cernícalo, Tormenta, Remachadora, Chimenea, Big Ned. **Bestia:** Brigada del Martillo, cinco que rompen tanques a mazazos **y no tiran**.
- **Sistema propio.** La Rotura: junta bronca rompiendo cosas y con el tiempo; a 100, 12 s en que las máquinas del rival fallan. Pega más a máquinas y vehículos siempre [shooter]. Don: el que lo ataca pierde un vehículo antes de empezar. «Débil en vehículos, dura contra autómatas» [GUERRA]. No se le puede cortar la luz [2ª mano].
- **Defecto.** Contra infantería no tiene nada especial. Alcance corto [2ª mano].
- **Lámina.** De las dos con **cara**: bigote y piel a la vista. Casco verde de ala ancha, pañuelo rojo, brazalete, tweed a cuadros, delantal de cuero partido con herramientas, fusil de madera y bronce. Es la que menos parece un soldado del 2100.
- **Tres imágenes.** (1) Obreros con maza que corren hacia un tanque. (2) Chimeneas de ladrillo, rueda de hierro contra la pared y un reloj sin números [ESTILOS]. (3) Todas las máquinas del otro tartamudeando mientras las suyas largan vapor.
- **Cuidado** [ESTILOS:101]. Sin escarapela de aviación, cruces de bandera ni corona. La lámina trae círculos blancos y rojos en casco, brazalete y hebilla: hay que taparlos.
- **Sin escribir.** **No figura en el spec del repo.** Sin unidad única ni recurso en el mod. Hay tres Albiones incompatibles según la época [2ª mano]; el shooter eligió la República Obrera.

## NAS · Reino Celeste

*Reino Celeste Neoandino. Personas. Gente de altura que espera su hora.*

- **De qué vive.** De la luz guardada, Inti-Soma [en el canon es **sólo el nombre**, §7]. «Junta luz de día y la gasta en ceremonias. De noche va corto.» [GUERRA].
- **Qué cree.** «EL SOL NO PIDE PERMISO», «LA MONTAÑA CAMINA CON NOSOTROS», «DE CADA AYLLU, UNA PIEDRA», «NINGUNA PIEDRA ESTÁ SUELTA», «CUATRO SUYUS, UN CAMINO» [shooter]. Se abren las nubes, todos se arrodillan, y los meteorólogos «dicen que pasaba un frente» [2ª mano].
- **Cómo habla.** Calma de camino y de montaña: «Bajamos a {x}.», «{x} es piedra. No se mueve.», «Nos hacemos cerro.», «Ese no llega al mediodía.», «Se le apagó el día.», «Truena la montaña.», «Te debo una chicha.» [shooter].
- **Soldados y máquinas.** «Runa» Quispe, Huamán, Condori; poncho y casco de oro. Rumi Ñahui, Chasqui, Kuntur, Relámpago Illapa, Waraka, Wayra, Pachakutik. Rangos en quechua. **Bestia:** Hijos del Cóndor, nave que baja cuatro de élite detrás del frente, «en silencio».
- **Sistema propio.** Barra que se llena sola y con puntos; llena, **Ceremonia** de 25 s. En el shooter se larga sola; en la maqueta la elige el jugador, y el juez de sensación la prefirió así (una nota de trabajo que no está en el repo). Don: en la nieve defiende con un búnker de más. Si se pasa de carga, viene La Noche del Sol [2ª mano].
- **Defecto.** Entre ceremonia y ceremonia no tiene nada: alcanza con retroceder y volver. Débil de noche y en valles aislados [2ª mano].
- **Lámina.** Casco rojo con **placa de oro en la frente y dos plumas**. Capa turquesa con flecos, faja y cintas tejidas en rojo, blanco y oro, pectoral de oro. La única con tela tejida a la vista.
- **Tres imágenes.** (1) Un disco de sol dorado que se enciende y todo el ejército con él. (2) Andenes: la montaña ordenada a mano, con un hilo de agua turquesa [ESTILOS]. (3) Cuatro figuras que bajan de un cóndor a tus espaldas.
- **Cuidado** [ESTILOS:113]. Sin la bandera de cuadros de colores, líneas de Nazca, máscaras ni llamas de adorno. La religión se cuenta con respeto.
- **Sin escribir.** Todo Inti-Soma (Q009): el spec pidió reconstruirlo antes de completarlo y no está. La frontera con el Imperio (Q037).

## SHD · Directorio

*Directorio Sino-Armónico. Autómatas. El agua como administración.*

- **De qué vive.** De represas y canales. Cinco represas y una sola red eléctrica [2ª mano]. Tres Caudales: «producción, orden y pueblo. En equilibrio rinde todo; si uno cae, se desborda» [GUERRA].
- **Qué cree.** «CADA COSA EN SU CAUCE», «TRES CAUDALES, UN CANAL», «LA ARMONÍA TAMBIÉN SE CALIBRA», «AGUA QUIETA, AGUA LISTA», «UN SOLO DISPARO, BIEN PENSADO» [shooter]. El lado oscuro: corta el agua «por mantenimiento» en los distritos que «votaron en contra del plan de canales» [2ª mano].
- **Cómo habla.** Técnico de presa, todo en hidráulica: «Caudal alineado.», «{x} es dique.», «Fuga.», «Voy a sellar la fuga.», «Desborde corregido.», «Se secó {x}.», «Se abren las compuertas.» [shooter]. Es máquina como la Comuna, pero la Comuna habla de turnos y ésta de agua.
- **Soldados y máquinas.** Autómatas de jade («Caudal 1040») que «se mueven como el agua de una represa, todos juntos o ninguno». Represa, Compuerta, Grulla, Garza, Goteo, Llovizna, Crecida. **Bestia:** Dragón del Canal, un solo cañonazo enorme cada 40 s, avisado.
- **Sistema propio.** Manda el más bajo de los tres. Arriba de 65 % rinde; abajo de 30 %, Desborde. Don: si le sobra de los tres recursos, cobra más de los tres (el texto dice 2 de cada uno).
- **Defecto.** Rígido: alcanza con romperle una cosa. En la maqueta defendió mal (aguanta 20 %).
- **Lámina.** Armadura jade sobre cuerpo gris oscuro, casco liso, **dos rayitas verde agua por ojos**, mandíbula de metal con rejilla, antena larga, escamas de jade en los muslos. **No se nota que es un autómata**: parece un soldado con casco, y se confunde con el de Alta Mar.
- **Tres imágenes.** (1) Una presa en medialuna con agua encendida que cruza los edificios [ESTILOS]. (2) Un solo cañonazo que se anuncia y todos corren. (3) Un ejército que arranca y para a la vez.
- **Cuidado** [ESTILOS:125]. Sin pagodas, faroles, dragón de fiesta ni letras reales.
- **Sin escribir.** Qué es la Armonía (Q026). **El documento prohíbe asumir que es un medidor**, y el shooter hizo justo eso con Tres Caudales: es decisión de juego, no canon.

## APF · Pueblos Africanos

*La Federación. Personas. Muchos pueblos que decidieron juntos.*

- **De qué vive.** De la gente que se suma. «Integración Regional: convertir una federación amplia en un actor cada vez más cohesionado» [canon]. Cada punto nuevo trae un pueblo [shooter].
- **Qué cree.** «NADIE SE SALVA SOLO», «SOY PORQUE SOMOS», «A CADA PUEBLO, SU TIERRA», «LOS ABUELOS TAMBIÉN VOTAN», «EL QUE VA SOLO LLEGA PRIMERO; JUNTOS, LLEGAMOS» [shooter]. Y se ríe de sí misma: «EL CONGRESO SE REÚNE LOS VIERNES. LAS GRÚAS ESTÁN PARADAS DESDE EL LUNES» [2ª mano].
- **Cómo habla.** Cálida y en plural: «Vamos juntos.», «{x} es casa.», «Nos quedamos como el baobab.», «El consejo decide.», «Hacé lugar, que somos varios.», «¡Nadie sobra, voy!», «{x} ya camina con los abuelos.», «Suenan los tambores.» [shooter].
- **Soldados y máquinas.** Milicia («Cra.» Nwosu, Diallo, Alemu). Kifaru, Duma, Tai, Mwewe, Ngoma, Korongo, Radi, **cada máquina pintada por su aldea**. **Bestia:** Kiboko, anfibio de ocho ruedas que lleva a los refuerzos al frente.
- **Sistema propio.** La primera vez que toma un punto, +7 refuerzos; las otras, +2. Don: suma una anarquía vecina **sin pelear**, pagando gente. Sin red central: no hay apagón general [2ª mano]. Es la que más gente tiene en el mapa (13) y la más leal (0,95) [MUNDO].
- **Defecto.** «Federación extensa pero difícil de cohesionar» [canon]. Arranca pobre y desparramada: se le sacan los pueblos de a uno.
- **Lámina.** La otra con **cara**. Casco ocre con una placa azul (sol, olas y campo), pañuelo turquesa, coraza rojo tierra en rollos, hombreras de bronce, paños de dibujo geométrico, pulseras doradas.
- **Tres imágenes.** (1) Una columna donde cada vehículo tiene la pintura de otra aldea. (2) Muros curvos, conos de paja, toldos naranja y un árbol de metal en el medio, el Árbol de la Palabra [ESTILOS]. (3) Un pueblo que abre la puerta en vez de rendirse.
- **Cuidado** [ESTILOS:137]. Sin chozas pobres, huesos, lanzas ni estampado de animal. Tampoco rojo, amarillo y verde juntos en franjas: **la lámina y los vehículos los traen**, hay que taparlos.
- **Sin escribir.** Su ideología es la asignación más débil del spec (Q008). Los niveles de integración (Q027). El nombre baila entre «Federación» y «Pueblos Africanos».

## HSN · Alta Mar

*Nación de Alta Mar. Personas. El que no paga no pasa.*

- **De qué vive.** De las rutas y del peaje. «Debe depender más del control de rutas y de la red mercantil que de la simple posesión territorial» [canon §6]. «Cada puerto cobra peaje y te deja desembarcar en cualquier costa» [GUERRA].
- **Qué cree.** «NINGÚN PUERTO ES AJENO», «DE CADA BARCO, SU PEAJE / DE CADA PEAJE, UN BARCO», «TIERRA ADENTRO TAMBIÉN SE NAVEGA», «CADA OBÚS PAGA FLETE», «TODO A BABOR, NADA A PÉRDIDA» [shooter]. «El que no paga no pasa» [2ª mano].
- **Cómo habla.** Marinero hasta en el desierto: «En tu estela.», «Rumbo a {x}.», «Echamos ancla en {x}.», «Al abordaje de {x}.», «¡Hago agua!», «¡Te tiro un cabo!», «Suelten amarras.», «Te debo un ron.» [shooter].
- **Soldados y máquinas.** Marinería de todos los puertos (Tavake, Nguyen, Strand, Okoro, Lim). Rompeolas, Cangrejo, Albatros, Fragata, Arpón, Gaviota, Marejada, pintados como cascos. **Bestia:** Leviatán, acorazado; tierra adentro tiene 8 andanadas y se va.
- **Sistema propio.** Red de Nodos: más puntos unidos, más rápido toma los siguientes; con tres, se cura [shooter]. En la maqueta **no tenía cosechadora**. Don: cruza el mar sin flota. Base móvil: astilleros flotantes [2ª mano].
- **Defecto.** Cortarle la red. Sin mar pierde la mitad de la gracia, y **es la más floja medida**: 44 % de media, pierde 83 % con la Unión y 85 % con la Federación. Y «cortar el del medio» nunca estuvo programado, según el juez de alcance (una nota de trabajo que no está en el repo).
- **Lámina.** Blanco y verde agua con **pintura cortada en escalones**, como la que se usaba para que no se leyera la forma de un barco. Visor con dos rayitas celestes, medallón dorado, olas en los muslos. Sin cara.
- **Tres imágenes.** (1) Barcos varados que son la base, con la proa para un costado y mástiles [ESTILOS]. (2) Una hilera de carga que cruza el mapa y se puede asaltar. (3) Levar anclas: la base que se va.
- **Cuidado** [ESTILOS:149]. Sin calaveras ni sirenas: es una nación mercante, no piratas.
- **Sin escribir.** Qué significa TFI y cómo se crean, toman o pierden los nodos (Q025).

---

## Parecidos que hay que romper

| Se pisan | En qué | Con qué se separan, según lo escrito |
|---|---|---|
| Comuna y Directorio | Las dos son autómatas con una cuenta que castiga | La Comuna es **cantidad y tope**; el Directorio es **parejo y rígido**. Una se pasa a propósito, el otro no puede |
| Federación y Alta Mar | Las dos viven de los puntos del mapa | A la Federación le importan **los lugares** (la gente); a Alta Mar, **lo que va entre los lugares** |
| Unión y Shogunato | Tropa que aparece de golpe | La Unión ya la pagó; el Shogunato la debe. Una espera, el otro corre |
| Imperio y Roma | Las dos aguantan más | El Imperio, **donde plantó**; Roma, **donde está junta**. Una tiene lugar y la otra tiene forma |
| Reino Celeste y Albión | Una barra que se llena y unos segundos fuertes | El Reino se mejora a sí mismo; Albión **arruina al otro** y hace falta romper cosas |

Los colores y las láminas también se confunden: Unión, Albión y Roma entre sí; Comuna y Shogunato; Directorio y Alta Mar.

## Lo que ya se midió

En la **MAQUETA**, con otra economía (cosechadoras, energía, batallas de 9 minutos). Sirve para saber qué falla, no para copiar números.

| | EFE | ASC | FCU | ZJP | NRE | ZAL | NAS | SHD | APF | HSN |
|---|---|---|---|---|---|---|---|---|---|---|
| Gana, promedio contra las otras (%) | 53 | 48 | 58 | 44 | 52 | 52 | 50 | 51 | 47 | 44 |
| Aguanta defendiendo 4 contra 6 con búnker (%) | 35 | 73 | 58 | 28 | 18 | 53 | 45 | 20 | 83 | 53 |

Son 40 partidas por cruce: cada uno baila unos 8 puntos. Cruces fuera de 30-70: APF-HSN 85, FCU-HSN 83, ASC-HSN 75, EFE-ZJP 75.

Trampas que ya aparecieron:
- **Comuna sin tope duro**: con 1 contra 3, la base común gana 0 % y la Comuna 43 % si se queda fabricando pasada su capacidad (una nota de trabajo que no está en el repo).
- **La deuda fácil no es deuda**: pidiendo romper 240, la máquina saldaba el 99 %; con 480, el 89 %. En otra propuesta de la misma tanda («fiel»), pedir prestado en los últimos 3 minutos salía gratis, porque el reloj no llegaba a vencer.
- **Tener sistema pesa mucho**: contra una facción sin nada propio, cualquiera gana entre 70 y 93 %. No conviene mezclar facciones con y sin sistema.
- **Una persona no juega como la máquina**: Unión, Reino Celeste y Albión dependen de elegir el momento y en manos de alguien pueden rendir bastante más.
- En la maqueta los nodos se contaban sin mirar si estaban unidos, y los pueblos de la Federación nunca se perdían.

## Lo que ya se dijo de cada una para el RTS (nuestro, no lore)

El plan publicado (`rts/plan/index.html`, «Diez facciones, diez maneras de jugar») y `(un borrador anterior, no guardado)` dicen casi lo mismo: el monte avanza (EFE), máquinas que no comen (ASC), la plata trabaja (FCU), tanques prestados (ZJP), legiones que acampan (NRE), obreros que pelean (ZAL), lo alto y la Ceremonia (NAS), todo parejo (SHD), pueblos que se suman (APF), caravanas (HSN). Es un borrador. Cuánto apoyo tiene cada idea en lo escrito:

| Idea | Apoyo |
|---|---|
| EFE, el monte avanza | Bueno: canon de reforestación, vivero, «La selva vuelve a crecer» |
| ASC, sin comida, con Cómputo | El límite es canon; que no coma es deducción de que son robots |
| FCU, la plata trabaja | Bueno en el shooter; no usa lo que sí es canon, el costo civil de armarse |
| ZJP, préstamo con reloj | Muy bueno, todo del shooter |
| NRE, cohortes que acampan | Muy bueno: lema, estilo y QUIENES coinciden |
| ZAL, obreros que pelean | Muy bueno: los soldados **ya son** obreros. Sacar chatarra de máquinas rotas es deducción («Chatarra.») |
| NAS, naves antes que nadie | Flojo: hay cóndor y altura, no hay nada sobre llegar antes al aire |
| SHD, tres recursos parejos | Bueno: es casi textual el don del mapa. Pisa la advertencia del canon |
| APF, los pueblos se unen | Muy bueno: canon, shooter y don dicen lo mismo |
| HSN, caravanas y base que se muda | Las rutas son canon; las caravanas son inventadas; la base móvil es de 2ª mano |

---

# Perillas

Qué puede ser distinto por facción **sobre el NÚCLEO de hoy**. Leí `tablas`, `obreros`, `edificios`, `pueblos`, `combate`, `partida`, `economia` y `datos`; de `estratega.js`, `marcha.js` y `nav.js` miré partes.

## Tres cosas que mandan

1. **Lo propio tiene que pasar por lo que existe antes del minuto 3**: Centro, Vivienda, Huerta, Depósito, Cuartel, Nido; obrero, fusilero, antitanque, explorador. A los 3:00 hay unos 12 obreros y 3 de tropa, los pueblos abren a los 2:30 y el primer choque es a las 4:17 (`rts/plan/ECONOMIA.md`). El primer tanque sale a los 9:00: **una idea que viva en los tanques llega tarde**.
2. **El costo grande no es la regla, es la computadora.** `estratega.js` son 70 KB y lee `UNI`, `JUNTA`, `POB` y `CENTROS` directo de las tablas. Cada regla nueva hay que enseñársela dos veces: a usarla y a jugar en contra. Y son 45 cruces.
3. **Todo estado nuevo entra en `huella()`** (`partida.js`) y en el guardado, o la repetición deja de dar lo mismo.

## Baratas: un número o un multiplicador por bando

Ya hay embudos que reciben el bando `b`; se toca un solo lugar.

| Perilla | Dónde | A quién le pega por lore |
|---|---|---|
| Caja y obreros del arranque | `partida.js`, `arranca({caja, obreros})` | Federación, pobre y con más gente; Unión, con plata y pocos |
| Ritmo y carga al juntar | `obreros.js:23`, `provecho(P, b)`. Por recurso, hay que pasarle cuál | Alta Mar, mala en el campo |
| Precio y tiempo de cualquier cosa | `economia.js`, `cuesta(P, b, k)` y `tarda(P, b, k)` | Comuna, en serie; Unión, cara |
| Que algo no use un recurso | Mismo `cuesta` | Comuna, sin comida. **Ojo:** la resiembra, el socorro y el trueque dan por hecho que se come |
| Qué edificios y unidades **no tiene** | `economia.js` `puedeProducir`, `edificios.js` `cabe` | Es lo que más se nota: Comuna sin Vivienda, Alta Mar sin Huerta |
| Cupo por edificio, techo de gente, cuántos Centros | `economia.js`, `poblacion(P)` | Comuna, cupo por datacenter; Federación, cupo por pueblo |
| Etapas: costo, tiempo, qué abre cada una | `ETAPAS`, `UNI.et`, `EDI.et` | Reino Celeste, naves antes |
| Daño y aguante según una condición | `combate.js:18` `aguante`, `:20` `empuje`. Todo golpe pasa por ahí | Imperio cerca de lo suyo, Roma formada, Reino en Ceremonia, Albión contra máquinas |
| Curación: dónde, cuánto, a quién | `economia.js`, `cura(P)`, y tabla `CURA` | Imperio, al lado de cualquier edificio propio |
| Plata por segundo según algo | `economia.js`, `segundo(P)` | Unión, interés sobre la caja; Directorio, premio por parejo |
| Cuánto da un pueblo, cuánto tarda en tomarse, qué más regala | `pueblos.js`, `pasaPueblos(P)` | Federación, gente; Alta Mar, peaje |
| Trueque: precio y qué se cambia | `TRUEQUE` y `ordenes.js` | Unión y Alta Mar |
| Defensas: cuántas y dónde; hasta dónde se construye | `DEFENSAS`, `ALCE`, `edificios.js` `cabe` | Roma, defensas donde acampa |
| Huerta: lo que da, resiembra gratis, lugar para más gente | `obreros.js` `siembra`, `edificios.js` `termina` | Imperio |
| Miedo y refugio del obrero | `REFUGIO`, `MIEDO`, `obreros.js` `peligro` | Albión, que no corre |
| Vida de cada tipo al nacer | `partida.js`, `_nueva` (un lugar) | Comuna, muchas y frágiles |

## Medias: una regla nueva y chica

| Perilla | Qué hay que hacer | A quién |
|---|---|---|
| Botón con barra propia | Una orden más en `ordenes.js`, un número en `P.eco[b]`, un botón en el panel. **Es lo que da verbo propio** | Reino, Albión, Shogunato, Unión |
| Tropa que aparece de golpe | `P.crea()` ya sabe encontrar lugar. Falta por dónde entra, el aviso y quitarla si vence | Shogunato, Unión, Federación |
| Préstamo con reloj | Marca por unidad, `S.roto` ya cuenta lo destruido en precio. Falta cobrar y que no convenga esconderlas | Shogunato |
| Salir de a varios | `nace()` saca de a uno; la cola ya paga por encargo | Roma |
| Pelear formado | `formacion.js` arma el dibujo al llegar, `_grupos()` ya frena al que se adelanta. Falta contar vecinos con `Rejilla` | Roma |
| Obrero que pelea | Quitar el salto en `combate.js:56`, darle arma y miedo propio. `P.tropa` y `fuerza()` cuentan por arma: si no se separa, **la computadora ve cada obrero como tropa** | Albión |
| Pueblo que se une solo | En `pasaPueblos`: otra forma de llenar `P.toma`, y elegir qué pasa si ya es del otro | Federación, Unión (comprar) |
| Zona alrededor de lo propio (monte, luz, taller) | Un círculo por edificio, sin tocar los caminos. El dibujo del monte es lo caro | Imperio, Reino |
| Restos que se juntan | **Hoy no existen en el núcleo.** `mata()` puede sumar un campo chico a `P.campos`, como ya hace la Huerta. Hay que ver que no llene el mapa | Albión, Comuna |
| Ventaja por altura | `P.mapa.alto(x, z)` existe y **el combate hoy no lo mira**. Entra en `empuje` o en el alcance | Reino Celeste |
| Unidad distinta por facción | `F` es por tipo, no por bando. O un tipo nuevo en `TIPOS` (con su modelo) o un ajuste por bando en vida, daño y paso | Todas |
| Tope blando: pasarse y pagar | Cambiar el corte por cupo en `arranca()` de la cola. **Poner tope duro** (el juez de sensación propuso 130 % de la capacidad) | Comuna |

## Caras: tocan el corazón del núcleo

| Perilla | Por qué | A quién le haría falta |
|---|---|---|
| Caravanas con ruta y robo | Unidad que va y viene sola, se asalta y paga. Se puede empezar por el obrero, que ya sabe ir y volver, pero la escolta y el asalto hay que enseñárselos a la máquina | Alta Mar |
| Base que se muda | El edificio cierra celdas, tiene cola, gente adentro y es lo que define quién pierde | Alta Mar |
| Monte que traba el paso | Los caminos cambian con los edificios, pero un bosque que crece rehace campos todo el tiempo | Imperio |
| Mar y barcos | No hay agua en el mapa ni capa para eso | Alta Mar |
| Pasar edificios o unidades de bando | Los pueblos ya cambian de dueño; una fábrica con cola, no | Unión (OPA), Roma (superarma) |
| Bajar tropa detrás del frente | No hay transporte. Aparecer por sorpresa es media; llevarla y soltarla, cara | Reino, Unión, Federación |
| Niebla, marcar enemigos | Hoy se ve todo, así que «lo que ve uno lo ven todos» **no vale nada** hasta que haya niebla | Comuna |
| Día y noche | No existe, y la vista tiene una sola luz | Reino Celeste |
| Tres bandos o aliados | El «1 − b» está en todos lados | Nadie por ahora |

## Lo que conviene no usar para diferenciar

- **Porcentajes que no se ven.** «Recibe 14 % menos de daño» ya lo tienen cuatro y nadie lo nota mirando.
- **Una barra más, si no hay nada que decidir con ella.**
- **La bestia.** Aparece cerca del 24:48 de una partida que termina en 30: es el postre, no la identidad.
- **El color y el nombre.** Es justo lo que se pidió que no alcance.

# Huecos

1. **Shogunato y Albión no están en el spec del repo.** Todo lo suyo es del shooter o de segunda mano.
2. **Armonía, Inti-Soma, TFI, EPI, Legiones y Oficiales son sólo nombres** en el canon.
3. **La Armonía tiene una prohibición expresa** de leerse como medidor. Usar «los tres parejos» es decisión nuestra y conviene decirlo.
4. **No se sabe qué acumula el Bioacero**, y los umbrales se contradicen (5/10/15 y 8/16/24).
5. **Las Cuatro Corporaciones no tienen nombre ni rubro.**
6. **Ninguna facción salvo el Imperio tiene líder ni territorio en el canon** (Q010, Q016). El mapa del shooter los reparte, inventado.
7. **No hay diplomacia escrita**: ni amigos ni enemigos. Los motivos de pelea son de segunda mano.
8. **La enciclopedia grande del mod no está en disco.** Está en otra rama del repositorio y no la abrí. Es donde más lore por facción habría.
9. **Defectos.** Casi ninguno está en el lore: salen de «cómo se le gana», del plan o de la maqueta.
10. **Frases del RTS completas** sólo hay para Imperio y Comuna. La radio del Imperio, además, no suena a nada en particular.
11. **La infantería no tiene nombre por facción**: en los vehículos sí hay siete por bando; a pie son todos «Fusilero» y «Antitanque».
12. **Contradicciones chicas**: el Mecha mide 9, 10 o 12 metros; la Shogun es mujer en los rangos y «el Shogun» en la pared; la Federación tiene dos nombres.
