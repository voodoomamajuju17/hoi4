"""Vuelve a sacar el GLB de un .blend ya horneado, sin hornear de nuevo: python reexportar.py <blend> <glb>."""
import sys
import pathlib

import bpy

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import esqueleto  # noqa: E402

bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
esqueleto.exportar(bpy.data.objects["modelo"], bpy.data.objects["esqueleto"], sys.argv[2])
