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

Módulos: nre_castrum, fcu_monopoly, hsn_kraken, apf_zimbabue, zwe_hetman, zwm_pozo, zal_stonehenge, zwb_sumauma.
`reexportar.py <blend> <glb>` saca el GLB de nuevo sin hornear.
Topes: 50 huesos con la raíz, 65.535 vértices por malla (el exportador la parte solo). Si una chapa no se ve, `hornear.py` avisa la línea.
