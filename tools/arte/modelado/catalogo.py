"""Láminas con todos los modelos del mod tal como están convertidos (malla del juego en reposo, textura de color).

    python catalogo.py <carpeta de salida> <pieza> [<pieza> ...]     -> <salida>/<pieza>.png y una línea de datos por pieza
"""
import math
import pathlib
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageOps

RAIZ = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ))
from tools.gen import pdxbin  # noqa: E402

TAM = (640, 330)


def todos(n):
    yield n
    for h in n.hijos:
        yield from todos(h)


def foto(pieza, salida, desde=(-.62, .8, .46)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = RAIZ / "assets/modelos" / pieza
    ruta = next(iter(sorted(base.rglob("*.mesh"))))
    raiz = pdxbin.leer(ruta.read_bytes())
    tris, P = 0, []
    lado = None
    for k, m in enumerate(n for n in todos(raiz) if n.nombre == "mesh"):
        if "p" not in m.props:
            continue
        p = np.array(m.props["p"][1]).reshape(-1, 3)
        tri = np.array(m.props["tri"][1]).reshape(-1, 3)
        uv = np.array(m.props["u0"][1]).reshape(-1, 2) if "u0" in m.props else np.zeros((len(p), 2))
        tris += len(tri)
        p = np.stack([-p[:, 0], p[:, 2], p[:, 1]], 1)          # Y arriba, frente +Z -> Z arriba, frente +Y
        me = bpy.data.meshes.new(f"m{k}")
        me.from_pydata(p.tolist(), [], tri[:, ::-1].tolist())
        l = me.uv_layers.new()
        v = np.empty(len(me.loops), int)
        me.loops.foreach_get("vertex_index", v)
        q = uv[v].copy()
        q[:, 1] = 1 - q[:, 1]
        l.data.foreach_set("uv", q.ravel())
        ob = bpy.data.objects.new(f"m{k}", me)
        bpy.context.collection.objects.link(ob)
        mat_ = next((n for n in todos(m) if n.nombre == "material"), None)
        d = None
        if mat_ is not None and "diff" in mat_.props:
            x = mat_.props["diff"][1]
            x = x[0] if isinstance(x, (list, tuple)) else x
            x = x.rstrip(b"\0").decode() if isinstance(x, bytes) else str(x)
            d = next((f for f in base.rglob(pathlib.Path(x).name)), None)
        d = d or next(iter(base.rglob("*_diffuse.dds")), None)
        mt = bpy.data.materials.new(f"t{k}")
        mt.use_nodes = True
        b = mt.node_tree.nodes["Principled BSDF"]
        b.inputs["Roughness"].default_value = .55
        if d:
            im = Image.open(d).convert("RGB")
            lado = im.size[0]
            im.thumbnail((1024, 1024))
            png = pathlib.Path(salida) / f"_{pieza}_{k}.png"
            im.save(png)
            t = mt.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = bpy.data.images.load(str(png))
            t.image.pack()
            png.unlink()
            mt.node_tree.links.new(t.outputs[0], b.inputs["Base Color"])
        me.materials.append(mt)
        P.append(p)
    P = np.concatenate(P)
    a, z = P.min(0), P.max(0)
    d = z - a
    g = max(d)
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.36, .4, .46, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .9
    s = bpy.data.lights.new("s", "SUN")
    s.energy, s.angle = 3.6, .1
    so = bpy.data.objects.new("s", s)
    so.rotation_euler = Vector((.55, -.35, -1)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(so)
    cam = bpy.data.cameras.new("c")
    cam.type = "ORTHO"
    co = bpy.data.objects.new("c", cam)
    bpy.context.collection.objects.link(co)
    sc.camera = co
    dire = Vector(desde).normalized()
    giro = (-dire).to_track_quat("-Z", "Y")
    co.rotation_euler = giro.to_euler()
    R = np.array(giro.to_matrix())
    q = P @ R
    cx, cy = (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 1].min() + q[:, 1].max()) / 2
    an, al = np.ptp(q[:, 0]), np.ptp(q[:, 1])
    cam.ortho_scale = max(an, al * TAM[0] / TAM[1]) * 1.06
    cam.clip_end = 100 * g
    co.location = Vector(R @ np.array([cx, cy, q[:, 2].max() + g]))
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 2
    sc.view_settings.view_transform = "Standard"
    sc.render.film_transparent = False
    sc.render.resolution_x, sc.render.resolution_y = TAM
    sc.render.filepath = str(pathlib.Path(salida) / f"{pieza}.png")
    bpy.ops.render.render(write_still=True)
    # el juego usa los ejes al revés que Blender (mano izquierda): sin dar vuelta la foto, los números salen espejados
    f = Image.open(sc.render.filepath)
    f.load()
    ImageOps.mirror(f).save(sc.render.filepath)
    print(f"DATO {pieza} tris={tris} textura={lado} medida={d[0]:.1f}x{d[1]:.1f}x{d[2]:.1f}", flush=True)


if __name__ == "__main__":
    pathlib.Path(sys.argv[1]).mkdir(parents=True, exist_ok=True)
    for x in sys.argv[2:]:
        try:
            foto(x, sys.argv[1])
        except Exception as e:  # noqa: BLE001 - una pieza rota no corta la lámina
            print(f"FALLO {x}: {e!r}", flush=True)
