#!/bin/bash
# Prueba otros repartos de plata, cupo y tamaño de batallón en 460 batallas y 200 guerras cada uno. Deja la tabla en salida/variantes.txt. No toca datos.mjs: trabaja en copia/.
cd "$(dirname "$0")"; export SRC="$(cd ../../../shooter/src && pwd)/"; mkdir -p salida copia
C='s/fus: 7, at: 3/fus: 5, at: 2/;s/{ exp: 4 }/{ exp: 3 }/;s/tan: { tan: 4 }/tan: { tan: 3 }/;s/{ nav: 3 }/{ nav: 2 }/'
prueba() { d=copia/var_$1; rm -rf $d; mkdir -p $d; cp *.mjs muestra.json pesos.json $d/; sed -i "$2" $d/datos.mjs; (cd $d; node reales.mjs 0 460 > /dev/null; node ajuste.mjs > a.txt; v=($(grep '^vuelve' a.txt | grep -o '0\.[0-9]*')); echo "== $3"; grep '^reales\|^reñidas' a.txt; node guerra.mjs 200 ${v[0]} ${v[1]} ${v[2]} ${v[3]} solo | grep -v '^$' | head -2); }
{ prueba 0 '' 'elegido: caja 8.000 y 2.000, cupo 10 + 5'
prueba 1 "$C" 'batallones más chicos'
prueba 2 's/defiende: 2000/defiende: 3000/' 'defiende con 3.000'
prueba 3 's/defiende: 2000/defiende: 4000/' 'defiende con 4.000'
prueba 4 's/defiende: 2000/defiende: 4000/;s/base: 10, por: 5/base: 16, por: 4/' 'defiende con 4.000, cupo 16 + 4'
prueba 5 's/ataca: 8000, defiende: 2000/ataca: 10000, defiende: 5000/;s/base: 10, por: 5/base: 20, por: 4/' '10.000 y 5.000, cupo 20 + 4'
prueba 6 "$C;s/ataca: 8000, defiende: 2000/ataca: 12000, defiende: 8000/;s/base: 10, por: 5/base: 25, por: 3/" '12.000 y 8.000, cupo 25 + 3, batallones más chicos'; } > salida/variantes.txt
