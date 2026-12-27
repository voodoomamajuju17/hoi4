#!/bin/bash
# Vuelve a medir todo lo que dice el plan y lo deja en salida/. En 4 hilos son unos 21 minutos.
cd "$(dirname "$0")"; mkdir -p salida; rm -f jugadas_*.json
[ -f muestra2.json ] || node muestra.mjs 60 9001 ./muestra2.json
node reales.mjs 0 460; node reales.mjs 460 911; node ajuste.mjs > salida/ajuste.txt
node reales.mjs 0 540 0 1 examen; node reales.mjs 540 1078 0 1 examen; node examen.mjs > salida/examen.txt
v=($(grep '^vuelve' salida/ajuste.txt | grep -o '0\.[0-9]*'))
node guerra.mjs 300 ${v[0]} ${v[1]} ${v[2]} ${v[3]} > salida/guerra.txt
node guerra.mjs 300 ${v[0]} ${v[1]} ${v[2]} ${v[3]} solo 777 umbrales > salida/guerra_umbrales.txt
for a in 1 2 3 4; do node guerra.mjs 120 ${v[0]} ${v[1]} ${v[2]} ${v[3]} maqueta $a > salida/guerra_maqueta_$a.txt & done; wait
node abiertas.mjs 200 300 > salida/abiertas.txt
node batalla.mjs 40 > salida/batalla.txt; node economia.mjs > salida/economia.txt; node combate.mjs > salida/combate.txt; node suelta.mjs 24 > salida/suelta.txt
node vivezas.mjs 160 > salida/vivezas.txt; node presets.mjs 200; node pruebas.mjs > salida/pruebas.txt
for d in 0 1 2; do node mano.mjs 60 $d; done > salida/mano.txt
echo listo
