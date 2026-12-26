"""Saca de los .blend del mod la malla sin reducir (partes.npz) y las texturas horneadas en PNG, para convertir.py.

    python volcar_blend.py <raíz del mod> <carpeta del volcado> pieza [pieza ...]        (pip install bpy numpy)
"""
import os, sys
import bpy, numpy as np
MOD, VOL = sys.argv[1:3]
TIPOS = ('color', 'base', 'metallic', 'roughness', 'normal', 'emissive', 'emision', 'emit', 'luz', 'orm')
def lista(col, campo, n, k, tipo='f4'): a = np.empty(n * k, tipo); col.foreach_get(campo, a); return a.reshape(-1, k) if k > 1 else a
for d in sys.argv[3:]:
    bpy.ops.wm.open_mainfile(filepath=f'{MOD}/assets/modelos/{d}/{d}.blend', load_ui=False, use_scripts=False)
    sal = f'{VOL}/{d}'; os.makedirs(sal, exist_ok=True)
    for i in bpy.data.images:
        if i.size[0]:
            n = i.name.split('.')[0].lower(); i.filepath_raw = f'{sal}/{next((k for k in TIPOS if n.endswith(k)), n)}.png'; i.file_format = 'PNG'
            try: i.save()
            except RuntimeError as e: print('imagen', i.name, e)
    for o in bpy.data.objects:
        if o.type == 'ARMATURE': o.data.pose_position = 'REST'
    bpy.context.view_layer.update(); partes = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.vertex_groups: continue
        me = o.data; me.calc_loop_triangles(); W = np.array(o.matrix_world); nv, nt = len(me.vertices), len(me.loop_triangles)
        P = lista(me.vertices, 'co', nv, 3); T = lista(me.loop_triangles, 'vertices', nt * 3, 1, 'i4'); L = lista(me.loop_triangles, 'loops', nt * 3, 1, 'i4')
        N = np.array([c.vector[:] for c in me.corner_normals], 'f4'); U = lista(me.uv_layers.active.data, 'uv', len(me.loops), 2)
        J, K = np.zeros((nv, 4), 'i4'), np.zeros((nv, 4), 'f4')
        for v in me.vertices:
            for k, e in enumerate(sorted(v.groups, key=lambda e: -e.weight)[:4]): J[v.index, k] = e.group; K[v.index, k] = e.weight
        P = P @ W[:3, :3].T + W[:3, 3]; N = N @ np.linalg.inv(W[:3, :3])
        partes[o.name] = dict(p=P[T], n=N[L], u=U[L], j=J[T], w=K[T], g=np.array([x.name for x in o.vertex_groups])); print(d, o.name, nt, 'triángulos')
    np.savez_compressed(f'{sal}/partes.npz', **{f'{k}|{a}': v for k, x in partes.items() for a, v in x.items()})
