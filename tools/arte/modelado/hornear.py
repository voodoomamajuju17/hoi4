"""Arma la malla final de una Obra en Blender, hace el atlas, hornea color/normal/rugosidad/metal y saca vistas.

    python hornear.py <modulo> <carpeta de salida> [borrador|final]
"""
from __future__ import annotations

import importlib
import math
import pathlib
import sys

import bpy
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).parent))

# base (sRGB), rugosidad, metal, desgaste de aristas, suciedad, paneles
MATS = {
    "marfil": dict(c=(208, 191, 156), r=.54, me=0., g=.95, s=1.15),
    "carmesi": dict(c=(108, 18, 23), r=.46, me=0., g=.85, s=1.),
    "oro": dict(c=(176, 124, 50), r=.36, me=.9, g=.4, s=1.1, fi=(236, 196, 112)),
    "acero": dict(c=(66, 66, 68), r=.5, me=.7, g=.5, s=.8),
    "claro": dict(c=(176, 178, 180), r=.25, me=1., g=.2, s=.4),
    "oruga": dict(c=(38, 38, 40), r=.55, me=.6, g=.45, s=.7),
    "tubo": dict(c=(40, 41, 44), r=.38, me=.75, g=.4, s=.4),
    "goma": dict(c=(46, 44, 42), r=.62, me=.5, g=.38, s=1.3, fi=(112, 104, 94)),
    "vidrio": dict(c=(30, 48, 58), r=.12, me=.3, g=0., s=.1),
    "luz": dict(c=(255, 236, 190), r=.2, me=0., g=0., s=.0),
    "negro": dict(c=(9, 9, 10), r=.8, me=0., g=0., s=0.),
}
CANALES = ("color", "orm")          # orm: G rugosidad, B metal (como el GLB)


def lin(c):
    c = np.array(c) / 255
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1.0,)


class Nodos:
    def __init__(self, nt):
        self.nt = nt

    def n(self, tipo, ent=None, **props):
        k = self.nt.nodes.new(tipo)
        for a, b in props.items():
            setattr(k, a, b)
        for a, b in (ent or {}).items():
            s = k.inputs[a]
            if isinstance(b, bpy.types.NodeSocket):
                self.nt.links.new(b, s)
            else:
                s.default_value = b
        return k

    def m(self, op, a, b=0., c=0., sat=False):
        k = self.n("ShaderNodeMath", operation=op, use_clamp=sat)
        for i, x in enumerate((a, b, c)):
            if isinstance(x, bpy.types.NodeSocket):
                self.nt.links.new(x, k.inputs[i])
            else:
                k.inputs[i].default_value = x
        return k.outputs[0]

    def paso(self, x, a, b):
        """0 en a, 1 en b, suave."""
        k = self.n("ShaderNodeMapRange", {"Value": x, "From Min": a, "From Max": b}, interpolation_type="SMOOTHSTEP")
        return k.outputs["Result"]

    def mezcla(self, f, a, b):
        k = self.n("ShaderNodeMix", data_type="RGBA")
        ent = [s for s in k.inputs if s.enabled or True]
        pares = ((k.inputs[0], f), (k.inputs[6], a), (k.inputs[7], b))
        for s, x in pares:
            if isinstance(x, bpy.types.NodeSocket):
                self.nt.links.new(x, s)
            else:
                s.default_value = x
        return k.outputs[2]

    def ruido(self, pos, escala, det=4., rug=.6):
        return self.n("ShaderNodeTexNoise", {"Vector": pos, "Scale": escala, "Detail": det, "Roughness": rug}).outputs[0]


def material(nombre, d):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    N = Nodos(m.node_tree)
    geo = N.n("ShaderNodeNewGeometry")
    pos, nor = geo.outputs["Position"], geo.outputs["Normal"]
    sep = N.n("ShaderNodeSeparateXYZ", {"Vector": pos}).outputs
    sn = N.n("ShaderNodeSeparateXYZ", {"Vector": nor}).outputs
    bis = N.n("ShaderNodeBevel", {"Radius": .05}, samples=8).outputs[0]
    bis2 = N.n("ShaderNodeBevel", {"Radius": .16}, samples=8).outputs[0]
    canto = N.m("SUBTRACT", 1., N.n("ShaderNodeVectorMath", {0: bis2, 1: nor}, operation="DOT_PRODUCT").outputs["Value"])
    grueso, medio, fino = N.ruido(pos, .35, 3), N.ruido(pos, 2.2, 6, .65), N.ruido(pos, 11., 4)
    ao = N.n("ShaderNodeAmbientOcclusion", {"Distance": 1.6}, samples=12).outputs["AO"]
    # paneles: líneas de chapa cada ~1,3 m sobre los tres ejes y tono propio de cada chapa
    lineas, celdas = None, []
    pan = d.get("pan", 1. if nombre in ("marfil", "carmesi") else 0.)
    if pan:
        for eje, tam in ((0, 1.15 * pan), (1, 1.45 * pan), (2, 1.05 * pan)):
            u = N.m("ADD", N.m("DIVIDE", sep[eje], tam), 40.37)
            fr = N.m("ABSOLUTE", N.m("SUBTRACT", N.m("FRACT", u), .5))
            ln = N.m("MULTIPLY", N.paso(fr, .5 - .022 / tam, .5 - .008 / tam), N.paso(N.m("ABSOLUTE", sn[eje]), .8, .6))
            lineas = ln if lineas is None else N.m("MAXIMUM", lineas, ln)
            celdas.append(N.m("FLOOR", u))
        cel = N.n("ShaderNodeCombineXYZ", dict(zip("XYZ", celdas))).outputs[0]
        tono_celda = N.n("ShaderNodeTexWhiteNoise", {"Vector": cel}).outputs["Value"]
    # chorreras verticales en los costados
    vert = N.n("ShaderNodeVectorMath", {0: pos, 1: (4.5, 4.5, .35)}, operation="MULTIPLY").outputs[0]
    chorro = N.m("MULTIPLY", N.paso(N.ruido(vert, 1.3, 3), .55, .75), N.paso(N.m("ABSOLUTE", sn[2]), .75, .4))
    # barro: abajo y en las orugas
    barro = N.m("MULTIPLY", N.paso(N.m("ADD", sep[2], N.m("MULTIPLY", medio, 2.2)), 3.4, 1.1), N.m("MULTIPLY", N.paso(fino, .3, .6), d.get("ba", 1.)))
    s = d["s"]
    base = lin(d["c"])
    oscuro = tuple(x * .62 for x in base[:3]) + (1,)
    col = N.mezcla(N.paso(grueso, .3, .7), base, tuple(x * .84 for x in base[:3]) + (1,))
    if "c2" in d:                    # camuflaje o manchas: segundo color por ruido (cm = escala, cu = cuánto)
        manchas = N.ruido(N.n("ShaderNodeVectorMath", {0: pos, 1: (31.7, 11.3, 5.1)}).outputs[0], d.get("cm", .55), d.get("cd", 2.))
        corte = .5 + .22 * (.5 - d.get("cu", .5))
        mm = N.paso(manchas, corte, corte + d.get("cb", .012))
        col = N.mezcla(mm, col, lin(d["c2"]))
    if lineas is not None:
        col = N.mezcla(N.m("MULTIPLY", tono_celda, .3 if "pl" not in d else .16), col, oscuro)
        col = N.mezcla(N.m("MULTIPLY", lineas, d.get("pl", .75)), col, tuple(x * .22 for x in base[:3]) + (1,))
    # hollín en los rincones
    rincon = N.m("MULTIPLY", N.paso(ao, .85, .25), .85 * min(s, 1.), sat=True)
    col = N.mezcla(rincon, col, lin((24, 21, 18)))
    col = N.mezcla(N.m("MULTIPLY", chorro, .42 * s, sat=True), col, lin((58, 42, 30)))
    col = N.mezcla(N.m("MULTIPLY", N.paso(medio, .56, .72), .3 * s, sat=True), col, lin((70, 54, 40)))
    if d.get("ox"):                 # óxido en placas y chorreado
        ox = N.m("MAXIMUM", N.paso(N.m("ADD", N.m("MULTIPLY", medio, .6), N.m("MULTIPLY", grueso, .5)), .68 - .2 * d["ox"], .78 - .2 * d["ox"]),
                 N.m("MULTIPLY", chorro, .8 * d["ox"]))
        oxc = N.mezcla(N.paso(fino, .35, .65), lin((104, 52, 26)), lin((66, 38, 26)))
        col = N.mezcla(N.m("MULTIPLY", ox, .9), col, oxc)
    if d.get("mu"):                 # musgo (o nieve, con `muc`) en lo que mira para arriba
        mus = N.m("MULTIPLY", N.paso(sn[2], .1, .7), N.paso(medio, .62 - .25 * d["mu"], .7 - .25 * d["mu"]))
        if "muc" in d:              # la nieve se junta por zonas
            mus = N.m("MULTIPLY", mus, N.paso(grueso, .46, .56))
        col = N.mezcla(mus, col, N.mezcla(fino, *(lin(c) for c in d.get("muc", ((44, 66, 22), (86, 108, 38))))))
    # aristas peladas
    raya = N.m("ADD", N.m("MULTIPLY", medio, .7), N.m("MULTIPLY", fino, .5))
    pelado = N.m("MULTIPLY", N.m("MULTIPLY", N.paso(canto, .02, .14), N.paso(raya, .52, .66)), d["g"] * 1.25, sat=True)
    picado = N.m("MULTIPLY", N.paso(N.ruido(pos, 5.5, 5, .7), .67, .71), d["g"] * .8)
    pelado = N.m("MAXIMUM", pelado, picado)
    col = N.mezcla(pelado, col, lin(d.get("fi", (128, 124, 118))))
    col = N.mezcla(N.m("MULTIPLY", barro, .62 * s, sat=True), col, lin(d.get("bc", (92, 72, 50))))
    mugre = N.m("MAXIMUM", N.m("MULTIPLY", barro, .7 * s, sat=True), N.m("MULTIPLY", rincon, .8))
    rug = N.m("ADD", N.m("ADD", d["r"], N.m("MULTIPLY", N.m("SUBTRACT", medio, .5), .3)), N.m("MULTIPLY", mugre, .4), sat=True)
    met = N.m("MULTIPLY", N.m("MAXIMUM", d["me"], N.m("MULTIPLY", pelado, .8)), N.m("SUBTRACT", 1., mugre, sat=True))
    # relieve
    alto = N.m("ADD", N.m("MULTIPLY", medio, .010), N.m("MULTIPLY", fino, .004))
    alto = N.m("SUBTRACT", alto, N.m("MULTIPLY", pelado, .006))
    if lineas is not None:
        alto = N.m("SUBTRACT", alto, N.m("MULTIPLY", lineas, .035 * d.get("pl", 1.)))
    bump = N.n("ShaderNodeBump", {"Height": alto, "Normal": bis, "Strength": .8, "Distance": 1.0}).outputs[0]
    dif = N.n("ShaderNodeBsdfPrincipled", {"Normal": bump})
    emi = N.n("ShaderNodeEmission", name="EMI")
    sal = N.n("ShaderNodeOutputMaterial", name="SAL")
    img = N.n("ShaderNodeTexImage", name="IMG")
    orm = N.n("ShaderNodeCombineXYZ", {"X": 1., "Y": rug, "Z": met}).outputs[0]
    return m, dict(color=col, orm=orm, emi=emi, dif=dif, sal=sal, img=img)


def torcida(P, tol=.004):
    """Un cuadrado que no es plano (y no es una astilla)."""
    n = np.cross(P[2] - P[0], P[3] - P[1])
    l = np.linalg.norm(n)
    return l > 1e-6 and abs(float((P[1] - P[0]) @ n)) / l > tol


def tapadas(obra, v, f, j):
    """Caras maestras que no se ven desde ningún lado en ninguna copia.

    Un cuadrado torcido cambia de forma según por qué diagonal se parta: medido de una sola manera se perdían chapas que se ven.
    Se mide entero y con las dos diagonales, y solo sale lo que está tapado en las tres."""
    fuera = tapadas_con(obra, v, f, j, None)
    if any(len(q) == 4 and torcida(v[q]) for q in f):
        fuera &= tapadas_con(obra, v, f, j, 0) & tapadas_con(obra, v, f, j, 1)
    return fuera


def tapadas_con(obra, v, f, j, diagonal):
    """Las tapadas (todos los rayos chocan enseguida), con los cuadrados torcidos enteros (None) o partidos por esa diagonal (0 o 1)."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    por = {}
    for i, k in enumerate(j):
        por.setdefault(k, []).append(i)
    VV, FF, orig, base = [], [], [], 0
    for juego, caras in por.items():
        for c, (T, _) in enumerate(obra.copias[juego]):
            w = v @ T[:3, :3].T + T[:3, 3]
            us = sorted({i for k in caras for i in f[k]})
            idx = {a: b + base for b, a in enumerate(us)}
            VV += w[us].tolist()
            esp = np.linalg.det(T[:3, :3]) < 0
            for k in caras:
                q = [idx[i] for i in f[k]]
                q = q[::-1] if esp else q
                partes = (q,)
                if diagonal is not None and len(q) == 4 and torcida(w[f[k]]):
                    r = q[diagonal:] + q[:diagonal]
                    partes = (r[:3], [r[0], r[2], r[3]])
                for x in partes:
                    FF.append(x)
                    orig.append((k, c))
            base += len(us)
    arbol = BVHTree.FromPolygons(VV, FF)
    oro = (1 + 5 ** .5) / 2
    esf = [Vector((math.cos(2 * math.pi * i / oro) * math.sqrt(1 - z * z), math.sin(2 * math.pi * i / oro) * math.sqrt(1 - z * z), z))
           for i in range(40) for z in [1 - (2 * i + 1) / 40]]
    vista_ = set()
    rep_ = {}
    for q, (k, c) in zip(FF, orig):
        if k in vista_ or c > 4 and c % 4:           # los eslabones: alcanza con uno de cada cuatro
            continue
        P = [Vector(VV[i]) for i in q]
        cen = sum(P, Vector()) / len(P)
        n = Vector()
        for a in range(len(P)):
            n += (P[a] - cen).cross(P[(a + 1) % len(P)] - cen)
        if n.length < 1e-9:
            continue
        n.normalize()
        for o_ in [cen] + [x.lerp(cen, u) for u in (.12, .4, .7) for x in P] + [((x + y) / 2).lerp(cen, u) for u in (.1, .5) for x, y in zip(P, P[1:])]:
            libre = False
            for d in esf:
                if d.dot(n) > .08 and arbol.ray_cast(o_ + n * .004, d, .9)[0] is None:
                    libre = True
                    break
            if libre:
                vista_.add(k)
                break
    return set(range(len(f))) - vista_


def armar(obra):
    """Malla maestra -> UV -> copias. Devuelve el objeto final (con grupos de vértices por hueso)."""
    v, f, m, j, h = obra.juntar()
    fuera = tapadas(obra, v, f, j)
    libres = getattr(obra, "libres", set())            # misiles guardados en su tubo: no se ven en reposo pero salen al atacar
    fuera = {i for i in fuera if j[i] not in libres}
    print(f"caras tapadas que se sacan: {len(fuera)} de {len(f)}", flush=True)
    i, vueltas = 0, {}
    for p in obra.partes:
        if p.get("linea") and i in fuera:
            vueltas[p["linea"]] = vueltas.get(p["linea"], 0) + 1
        i += len(p["f"])
    print("chapas tapadas o al revés (línea: cuántas):", vueltas, flush=True)
    f, m, j, h = ([x for i, x in enumerate(l) if i not in fuera] for l in (f, m, j, h))
    nombres = list(MATS)
    me = bpy.data.meshes.new("maestra")
    me.from_pydata(v.tolist(), [], f)
    ob = bpy.data.objects.new("maestra", me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    chico = getattr(obra, "uv_chico", {})              # material -> factor: lo que casi no se ve ocupa menos textura (sus piezas no comparten isla con otras)
    if chico:
        bpy.ops.object.mode_set(mode="OBJECT")
        uv = np.empty(len(me.loops) * 2)
        me.uv_layers.active.data.foreach_get("uv", uv)
        for i, p in enumerate(me.polygons):
            if m[i] in chico:
                uv[2 * p.loop_start:2 * (p.loop_start + p.loop_total)] *= chico[m[i]]
        me.uv_layers.active.data.foreach_set("uv", uv)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=0.0007, rotate=True, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    ocup = 0.
    ini = [p.loop_start for p in me.polygons]
    for p in me.polygons:
        q = uv[p.loop_start:p.loop_start + p.loop_total]
        x, y = q[:, 0], q[:, 1]
        ocup += abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2
    por_juego = {}
    for i, k in enumerate(j):
        por_juego.setdefault(k, []).append(i)
    V2, F2, U2, M2, H2 = [], [], [], [], []
    base = 0
    for juego, caras in por_juego.items():
        for c, (T, hueso) in enumerate(obra.copias[juego]):
            usados = sorted({i for k in caras for i in f[k]})
            idx = {a: b + base for b, a in enumerate(usados)}
            w = v[usados] @ T[:3, :3].T + T[:3, 3]
            espejo = np.linalg.det(T[:3, :3]) < 0
            V2.append(w)
            hv = [None] * len(usados)
            for k in caras:
                ids = [idx[i] for i in f[k]]
                us = [uv[ini[k] + a] + (1.0 if c else 0.0, 0) for a in range(len(ids))]
                if espejo:
                    ids, us = ids[::-1], us[::-1]
                F2.append(ids); U2 += us; M2.append(nombres.index(m[k]))
                g = hueso(h[k])
                for i in f[k]:
                    hv[idx[i] - base] = g
            H2 += hv
            base += len(usados)
    bpy.data.objects.remove(ob)
    me = bpy.data.meshes.new("modelo")
    me.from_pydata(np.concatenate(V2).tolist(), [], F2)
    capa = me.uv_layers.new(name="UVMap")
    capa.data.foreach_set("uv", np.array(U2).ravel())
    me.polygons.foreach_set("material_index", M2)
    me.polygons.foreach_set("use_smooth", [True] * len(F2))
    me.set_sharp_from_angle(angle=math.radians(33))
    ob = bpy.data.objects.new("modelo", me)
    bpy.context.collection.objects.link(ob)
    grupos = {}
    for i, g in enumerate(H2):
        grupos.setdefault(g, []).append(i)
    for g, ids in grupos.items():
        ob.vertex_groups.new(name=g).add(ids, 1.0, "REPLACE")
    tris = sum(len(x) - 2 for x in F2)
    print(f"MALLA {tris} triángulos, {len(F2)} caras, atlas ocupado {ocup:.0%}, {len(grupos)} huesos con malla", flush=True)
    return ob


def hornear(ob, salida, lado, muestras, libres=()):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    mats = {}
    for n, d in MATS.items():
        m, k = material(n, d)
        ob.data.materials.append(m)
        mats[n] = (m, k)
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    sc.render.bake.margin = 4
    # la pintura (material "linea" o con pin=True) se aparta mientras se hornea: si no, su sombra queda en la chapa y, como las dos
    # bandas del casco comparten textura, aparece el número del otro lado como un fantasma
    pintura = {i for i, (n, d) in enumerate(MATS.items()) if n == "linea" or d.get("pin")}
    aparte = sorted({i for q in ob.data.polygons if q.material_index in pintura for i in q.vertices})
    for i in aparte:
        ob.data.vertices[i].co.z += 200.
    # lo que en reposo está guardado (misiles en sus tubos) también se aparta, para que no se hornee a oscuras
    gr = {g.index for g in ob.vertex_groups if g.name.split("_")[0] in libres}
    guardado = [x.index for x in ob.data.vertices if x.groups and x.groups[0].group in gr]
    for i in guardado:
        ob.data.vertices[i].co.z += 100.
    imgs = {}
    for canal in (*CANALES, "normal"):
        img = bpy.data.images.new(canal, lado, lado, alpha=False)
        img.colorspace_settings.name = "sRGB" if canal == "color" else "Non-Color"
        for m, k in mats.values():
            nt = m.node_tree
            k["img"].image = img
            nt.nodes.active = k["img"]
            if canal == "normal":
                nt.links.new(k["dif"].outputs[0], k["sal"].inputs[0])
            else:
                nt.links.new(k[canal], k["emi"].inputs[0])
                nt.links.new(k["emi"].outputs[0], k["sal"].inputs[0])
        sc.cycles.samples = muestras
        bpy.ops.object.bake(type="NORMAL" if canal == "normal" else "EMIT")
        img.filepath_raw = str(salida / f"{canal}.png")
        img.file_format = "PNG"
        img.save()
        imgs[canal] = img
        print("horneado", canal, flush=True)
    for i in aparte:
        ob.data.vertices[i].co.z -= 200.
    for i in guardado:
        ob.data.vertices[i].co.z -= 100.
    # material final con lo horneado (lo mismo que va al juego)
    m = bpy.data.materials.new("final")
    m.use_nodes = True
    N = Nodos(m.node_tree)
    p = next(k for k in m.node_tree.nodes if k.type == "BSDF_PRINCIPLED")
    def tex(c):
        return N.n("ShaderNodeTexImage", image=imgs[c]).outputs[0]
    m.node_tree.links.new(tex("color"), p.inputs["Base Color"])
    orm = N.n("ShaderNodeSeparateColor", {0: tex("orm")}).outputs
    m.node_tree.links.new(orm[1], p.inputs["Roughness"])
    m.node_tree.links.new(orm[2], p.inputs["Metallic"])
    m.node_tree.links.new(N.n("ShaderNodeNormalMap", {"Color": tex("normal")}).outputs[0], p.inputs["Normal"])
    ob.data.materials.clear()
    ob.data.materials.append(m)
    ob.data.polygons.foreach_set("material_index", [0] * len(ob.data.polygons))


def estudio(piso_z=0.):
    """Fondo oscuro con un foco cálido grande, uno frío de contraluz y relleno suave: la chapa se lee como chapa y no como plástico."""
    from mathutils import Vector
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.1, .12, .16, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .55
    ob = bpy.data.objects["modelo"]
    q = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get("co", q)
    q = q.reshape(-1, 3)
    c, R = (q.min(0) + q.max(0)) / 2, float(np.linalg.norm(q.max(0) - q.min(0))) / 2
    for (x, y, z), e, tam, col in (((-1.5, -2.2, 2.6), 84, 1.5, (1, .93, .83)), ((2.6, 1.6, 2.0), 40, 1.2, (.72, .83, 1)), ((-2.4, 2.2, 1.3), 24, 2.2, (1, .92, .84))):
        l = bpy.data.lights.new("foco", "AREA")
        l.shape, l.size, l.energy, l.color = "DISK", tam * R, e * R * R, col
        o = bpy.data.objects.new("foco", l)
        o.location = Vector(c) + Vector((x, y, z)) * R
        o.rotation_euler = (Vector(c) - o.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(o)
    poner_piso((.075, .078, .08, 1), .62, piso_z)


def escena(mar=False, piso_z=0.):
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .19, .25, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .9
    for ang, e, tam, col in (((50, 0, 140), 4.2, 6, (1, .95, .86)), ((62, 0, -120), 1.6, 20, (.75, .85, 1)), ((75, 0, 20), 1.8, 20, (1, .9, .8))):
        l = bpy.data.lights.new("sol", "SUN")
        l.energy, l.angle, l.color = e, math.radians(tam), col
        o = bpy.data.objects.new("sol", l)
        o.rotation_euler = [math.radians(a) for a in ang]
        bpy.context.collection.objects.link(o)
    poner_piso((.02, .055, .075, 1) if mar else (.07, .08, .095, 1), .3 if mar else .7, piso_z)


def poner_piso(color, rug, piso_z):
    me = bpy.data.meshes.new("piso")
    me.from_pydata([(-400, -400, piso_z), (400, -400, piso_z), (400, 400, piso_z), (-400, 400, piso_z)], [], [(0, 1, 2, 3)])
    piso = bpy.data.objects.new("piso", me)
    mt = bpy.data.materials.new("piso")
    mt.use_nodes = True
    b = next(k for k in mt.node_tree.nodes if k.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rug
    me.materials.append(mt)
    bpy.context.collection.objects.link(piso)


def vista(ruta, desde, hacia, lente=60, tam=(1200, 800), muestras=48, ajustar=True):
    from mathutils import Vector
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    cam.lens = lente
    cam.clip_end = 2000
    o = bpy.data.objects.new("c", cam)
    o.location = desde
    # encuadre automático: se acerca o aleja hasta que entra todo
    giro = (Vector(hacia) - Vector(desde)).to_track_quat("-Z", "Y")
    o.rotation_euler = giro.to_euler()
    if ajustar:
        ob = bpy.data.objects["modelo"]
        q = np.empty(len(ob.data.vertices) * 3)
        ob.data.vertices.foreach_get("co", q)
        m = np.array(giro.to_matrix())
        gr = {g.index for g in ob.vertex_groups if g.name.split("_")[0] in ob.get("escondido", "").split(",")}      # rayos apagados en reposo: no cuentan para el encuadre
        q = q.reshape(-1, 3)[[not (x.groups and x.groups[0].group in gr) for x in ob.data.vertices]] @ m                     # ejes de cámara: x derecha, y arriba, z hacia atrás
        tx = 18 / lente * .94
        ty = tx * tam[1] / tam[0]
        dist = lambda cx, cy: max(np.max(np.abs(q[:, 0] - cx) / tx + q[:, 2]), np.max(np.abs(q[:, 1] - cy) / ty + q[:, 2]))
        cx, cy, z = 0., 0., None
        for _ in range(60):                          # centra por mitades sobre lo proyectado
            z = dist(cx, cy)
            u, w = (q[:, 0] - cx) / (z - q[:, 2]), (q[:, 1] - cy) / (z - q[:, 2])
            cx += (u.max() + u.min()) / 2 * z * .5
            cy += (w.max() + w.min()) / 2 * z * .5
        o.location = Vector(m @ np.array([cx, cy, dist(cx, cy)]))
    bpy.context.collection.objects.link(o)
    sc.camera = o
    sc.render.engine = "CYCLES"
    sc.cycles.samples = muestras
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = .55
    sc.render.resolution_x, sc.render.resolution_y = tam
    sc.render.filepath = str(ruta)
    bpy.ops.render.render(write_still=True)


VISTAS = {"tres_cuartos": ((-31, 55, 24), (0, .6, 2.4), 60), "arriba": ((-16, 34, 66), (0, 0, 2), 55),
          "costado": ((62, 9, 12), (0, -.5, 3), 62), "atras": ((30, -46, 22), (0, 0, 2.6), 62),
          "detalle": ((17, 27, 11), (4.5, 8.5, 3.2), 50)}

if __name__ == "__main__":
    mod, salida, modo = sys.argv[1], pathlib.Path(sys.argv[2]), (sys.argv[3] if len(sys.argv) > 3 else "borrador")
    salida.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    modulo = importlib.import_module(mod)
    for k, x in getattr(modulo, "MATS", {}).items():
        MATS[k] = {**dict(g=.6, s=1., me=0., r=.5), **MATS.get(k, {}), **x}
    obra = modulo.construir()
    ob = armar(obra)
    fin = modo == "final"
    bpy.context.scene.render.threads_mode = "FIXED"
    bpy.context.scene.render.threads = 4 if fin else 2
    hornear(ob, salida, 2048 if fin else 1024, 8 if fin else 2, getattr(obra, "libres", ()))
    ob["escondido"] = "chispa,rayo,cielo"
    import esqueleto
    arm = esqueleto.poner(ob, importlib.import_module(mod))
    if fin or modo == "glb":
        esqueleto.exportar(ob, arm, salida / f"{mod}.glb")
    VISTAS.update(getattr(modulo, "VISTAS", {}))
    if getattr(modulo, "ESTUDIO", False):
        estudio(getattr(modulo, "PISO", 0.))
    else:
        escena(getattr(modulo, "MAR", False), getattr(modulo, "PISO", 0.))
    bpy.ops.wm.save_as_mainfile(filepath=str(salida / f"{mod}.blend"))
    pedidas = sys.argv[4].split(",") if len(sys.argv) > 4 else ["tres_cuartos"]
    # la foto, con el primer cuadro de reposo puesto (los misiles escondidos y sin llama)
    arm.animation_data.action = bpy.data.actions["idle"]
    if arm.animation_data.action_slot is None:
        arm.animation_data.action_slot = bpy.data.actions["idle"].slots[0]
    bpy.context.scene.frame_set(0)
    for n in pedidas:
        d, h, l = VISTAS[n]
        d, h = (-d[1], d[0], d[2]), (-h[1], h[0], h[2])
        vista(salida / f"{n}.png", d, h, l, (1200, 800) if fin else (750, 500), 24 if fin else 6)
