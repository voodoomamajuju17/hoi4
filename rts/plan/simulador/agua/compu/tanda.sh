#!/bin/bash
# Lo que se midió al cerrar la etapa 2 (plan/AGUA.md, partes 4, 10 y 11). Desde rts/, de a un proceso: bash plan/simulador/agua/compu/tanda.sh CARPETA
# Cada cruce deja un renglón por partida en su archivo y se puede cortar y seguir; la cuenta sale al final de cada .sal (o con: node tools/cruces.mjs --cuenta CARPETA/b.txt)
S=${1:-/tmp/agua-compu}; mkdir -p $S
nice -n 10 node tools/cruces.mjs COMUN COMUN+mar=0 --n 100 --mapa estrecho --siempre --procesos 1 --en $S/b.txt > $S/b.sal 2>&1               # (b) la que pesca contra la que ignora el agua
nice -n 10 node tools/cruces.mjs COMUN COMUN --n 20 --mapa estrecho --siempre --procesos 1 --en $S/a_estrecho.txt > $S/a_estrecho.sal 2>&1  # (a) y (c) terminan, cuánto duran y cómo
nice -n 10 node tools/cruces.mjs COMUN COMUN --n 20 --siempre --procesos 1 --en $S/c_estepa.txt > $S/c_estepa.sal 2>&1                      # (c) las mismas semillas en la Estepa
for l in ASC FCU NAS ZJP; do nice -n 10 node tools/cruces.mjs $l COMUN --n 6 --mapa estrecho --procesos 1 --en $S/le_$l.txt > $S/le_$l.sal 2>&1; done   # las cuatro leyes de ?propio=1
nice -n 10 node plan/simulador/agua/compu/paso.mjs --n 4 --siempre > $S/paso.txt 2>&1                                                         # (d) el costo por paso
# una partida seguida de cerca: cada cruce con lo que llevaba y cómo le fue, y lo que había en la isla
nice -n 10 node plan/simulador/agua/compu/cruza.mjs --a FCU --b COMUN --semilla 1 > $S/cruza_FCU.txt 2>&1
nice -n 10 node plan/simulador/agua/compu/cruza.mjs --a COMUN --b ZJP --semilla 1 > $S/cruza_ZJP.txt 2>&1
# el horario del Astillero (la tabla de la parte 10): 16 partidas por horario, hasta los 20:00
for v in 150 270 330 400; do nice -n 10 node plan/simulador/agua/compu/eco.mjs "COMUN+mar0=$v" --n 16 --hasta 20 --siempre >> $S/eco.txt 2>&1; done
