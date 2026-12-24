"""Esqueleto rígido, animaciones por cuadro y GLB (frente hacia -X, como pide tools/arte/glb_pdx.py)."""
from __future__ import annotations

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

GIRO = np.array([[0, -1.0, 0, 0], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])      # +Y -> -X


def _t(p):
    m = np.eye(4)
    m[:3, 3] = p
    return m


def poner(ob, mod):
    H = mod.huesos()
    ob.data.transform(Matrix(GIRO))
    ad = bpy.data.armatures.new("esqueleto")
    arm = bpy.data.objects.new("esqueleto", ad)
    bpy.context.collection.objects.link(arm)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for n, (pa, piv) in H.items():
        b = ad.edit_bones.new(n)
        q = (GIRO @ np.array([*piv, 1]))[:3]
        b.head = q
        b.tail = q + np.array([0, 0, .6])
        if pa:
            b.parent = ad.edit_bones[pa]
    bpy.ops.object.mode_set(mode="OBJECT")
    faltan = {g.name for g in ob.vertex_groups} - set(H)
    if faltan:
        raise SystemExit(f"partes sin hueso: {faltan}")
    ob.parent = arm
    ob.modifiers.new("Armature", "ARMATURE").object = arm
    R = {n: np.array(ad.bones[n].matrix_local) for n in H}
    G1 = np.linalg.inv(GIRO)
    arm.animation_data_create()
    conescala = {n for a in mod.ANIMS for n, x in mod.pose(a, 0).items() if len(x) > 2}
    for a, N in mod.ANIMS.items():
        act = bpy.data.actions.new(a)
        act.use_fake_user = True
        arm.animation_data.action = act
        for f in range(N + 1):
            P = mod.pose(a, f % N if a != "move" else f)
            D = {}
            for n, (pa, piv) in H.items():
                r, t, *s = P.get(n, (np.eye(3), (0, 0, 0)))      # el tercer valor, si está, es la escala (misiles que se pierden de vista)
                m = np.eye(4)
                m[:3, :3] = r * (s[0] if s else 1.)
                L = GIRO @ _t(np.array(piv) + np.array(t)) @ m @ _t(-np.array(piv)) @ G1
                D[n] = (D[pa] if pa else np.eye(4)) @ L
                M = D[n] @ R[n]
                if pa:
                    base = np.linalg.inv(np.linalg.inv(R[pa]) @ R[n]) @ np.linalg.inv(D[pa] @ R[pa]) @ M
                else:
                    base = np.linalg.inv(R[n]) @ M
                pb = arm.pose.bones[n]
                pb.rotation_mode = "QUATERNION"
                pb.matrix_basis = Matrix(base)
                pb.keyframe_insert("location", frame=f)
                pb.keyframe_insert("rotation_quaternion", frame=f)
                if n in conescala:
                    pb.keyframe_insert("scale", frame=f)
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix()
    print("huesos", len(H), flush=True)
    return arm


def exportar(ob, arm, ruta):
    bpy.context.scene.render.fps = 24
    # el juego no pasa de 65.535 vértices por malla: los carros de oruga van aparte y cada mitad se parte si hace falta
    nombres = {g.index: g.name for g in ob.vertex_groups}
    def de_carro(p):
        n = nombres[ob.data.vertices[p.vertices[0]].groups[0].group]
        return n.split("_")[0] in ("pod", "sube", "baja", "curva", "rueda", "carro", "curvaf", "curvar", "pata")
    marca = [de_carro(p) for p in ob.data.polygons]
    grupos = []
    for nom, cual in (("casco", False), ("orugas", True)):
        caras = [i for i, x in enumerate(marca) if x == cual]
        total = sum(ob.data.polygons[i].loop_total for i in caras)
        partes = max(1, -(-total // 60000))
        acum, listas = 0, [set() for _ in range(partes)]
        for i in caras:
            listas[min(acum * partes // max(total, 1), partes - 1)].add(i)
            acum += ob.data.polygons[i].loop_total
        grupos += [(nom + (f"_{k}" if k else ""), l) for k, l in enumerate(listas) if l]
    trozos = []
    for nom, caras in grupos:
        c = ob.copy()
        c.data = ob.data.copy()
        c.name = c.data.name = nom
        bpy.context.collection.objects.link(c)
        bm = bmesh.new()
        bm.from_mesh(c.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[x for i, x in enumerate(bm.faces) if i not in caras], context="FACES")
        bm.to_mesh(c.data)
        bm.free()
        trozos.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for c in trozos:
        c.select_set(True)
    arm.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(ruta), export_format="GLB", use_selection=True, export_animations=True,
                              export_animation_mode="ACTIONS", export_skins=True, export_yup=True, export_tangents=False,
                              export_force_sampling=True, export_optimize_animation_size=False, export_def_bones=False)
    for c in trozos:
        bpy.data.objects.remove(c)
