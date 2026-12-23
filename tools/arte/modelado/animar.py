"""Cuadros de una animación desde el .blend: python animar.py <blend> <anim> <salida> <desde> <hasta> <paso>"""
import pathlib
import sys

import bpy

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import hornear  # noqa: E402

blend, anim, sal, a, b, paso = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3]), *map(int, sys.argv[4:7])
bpy.ops.wm.open_mainfile(filepath=blend)
arm = bpy.data.objects["esqueleto"]
act = bpy.data.actions[anim]
arm.animation_data.action = act
if arm.animation_data.action_slot is None:
    arm.animation_data.action_slot = act.slots[0]
sal.mkdir(parents=True, exist_ok=True)
bpy.context.scene.render.threads_mode = "FIXED"
bpy.context.scene.render.threads = 2
d, h, l = hornear.VISTAS["tres_cuartos"]
d, h = (-d[1], d[0], d[2]), (-h[1], h[0], h[2])
for f in range(a, b, paso):
    bpy.context.scene.frame_set(f)
    hornear.vista(sal / f"{anim}_{f:03d}.png", d, h, l, (600, 400), 8)
