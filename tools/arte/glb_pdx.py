"""Modelos 3D que llegan en GLB (Blender) -> formato del juego (2026-12-22, "Unidades posteriores": ASC
motorizada, NAS motorizada y mecanizada, SHD Dragón del Canal, entregados sin exportar al motor).

Lee el GLB (malla, piel, esqueleto, animaciones y texturas) y escribe la pieza en assets/modelos/<pieza>/:
  gfx/models/units/<pieza>/<pieza>.mesh, <pieza>_<idle|move|attack|die>.anim, _diffuse/_normal/_specular.dds
  gfx/entities/<pieza>.asset (con el nombre de entidad que ya tenía la pieza), vista.png y el .blend.

Ejes: el GLB viene con Y arriba y el frente hacia -X de Blender; la malla del juego queda con Y arriba y el
frente hacia +Z, como las que salen de Blender con io_pdx_mesh (el armado la gira 180 grados, modelo3d.girar).
Lo que no tiene esqueleto (piezas animadas como objetos) pasa a un hueso por objeto. Sin texturas (colores
de material), se arma una paleta: cada material un cuadro, y sus vértices apuntan al centro de su cuadro.
El tamaño lo ajusta el armado (modelo3d: medida mayor de la malla).

    python3 -m tools.arte.glb_pdx <archivo.glb> <pieza> [vista.png] [archivo.blend]
"""
from __future__ import annotations

import io
import json
import pathlib
import re
import shutil
import struct
import sys

import numpy as np
from PIL import Image

REPO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO))
from tools.gen import pdxbin  # noqa: E402
from tools.arte.materiales_modelos import a_paradox  # noqa: E402

FPS = 24.0
# GLB (x, y, z) -> juego (-z, y, -x): frente -X de Blender -> +Z. Es impropia (cambia la mano): se invierte el
# orden de los triángulos y el signo de la tangente.
C = np.array([[0, 0, -1], [0, 1, 0], [-1, 0, 0]], dtype=float)
C4 = np.eye(4)
C4[:3, :3] = C
ANIMS = ("idle", "move", "attack", "die")


# -- GLB -------------------------------------------------------------------------------------------

def leer_glb(path: pathlib.Path):
    b = path.read_bytes()
    if b[:4] != b"glTF":
        raise ValueError(f"{path}: no es un GLB")
    j = b""
    binario = b""
    i = 12
    while i < len(b):
        largo, tipo = struct.unpack_from("<II", b, i)
        trozo = b[i + 8:i + 8 + largo]
        if tipo == 0x4E4F534A:
            j = trozo
        elif tipo == 0x004E4942:
            binario = trozo
        i += 8 + largo
    return json.loads(j), binario


_TIPOS = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_ANCHO = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def accesor(g, binario, i) -> np.ndarray:
    a = g["accessors"][i]
    v = g["bufferViews"][a["bufferView"]]
    dt = np.dtype(_TIPOS[a["componentType"]])
    n, w = a["count"], _ANCHO[a["type"]]
    base = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    paso = v.get("byteStride") or dt.itemsize * w
    out = np.empty((n, w), dtype=dt)
    for k in range(n):
        out[k] = np.frombuffer(binario, dtype=dt, count=w, offset=base + k * paso)
    if a.get("normalized") and dt != np.float32:
        out = out.astype(float) / np.iinfo(dt).max
    return out


def imagen(g, binario, tex) -> Image.Image | None:
    if tex is None:
        return None
    src = g["textures"][tex["index"]]["source"]
    v = g["bufferViews"][g["images"][src]["bufferView"]]
    datos = binario[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]
    return Image.open(io.BytesIO(datos)).convert("RGB")


# -- matrices --------------------------------------------------------------------------------------

def q_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def mat_q(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1.0) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        q = [0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        q = [(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else:
        s = np.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s]
    q = np.array(q)
    return q / np.linalg.norm(q)


def trs(t, q, s) -> np.ndarray:
    m = np.eye(4)
    m[:3, :3] = q_mat(q) * np.asarray(s)[None, :]
    m[:3, 3] = t
    return m


def descomponer(m):
    t = m[:3, 3].copy()
    r = m[:3, :3]
    esc = np.linalg.norm(r, axis=0)
    esc[esc == 0] = 1
    return t, mat_q(r / esc[None, :]), float(esc.mean())


def al_juego(m):
    return C4 @ m @ C4.T


def tx_de(m):
    """Afín del juego 3x4 en columnas (como guarda el .mesh la inversa de bind)."""
    return [float(x) for x in np.concatenate([m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3]])]


# -- escena ----------------------------------------------------------------------------------------

def local_reposo(nd):
    if "matrix" in nd:
        return np.array(nd["matrix"], dtype=float).reshape(4, 4).T
    return trs(nd.get("translation", [0, 0, 0]), nd.get("rotation", [0, 0, 0, 1]), nd.get("scale", [1, 1, 1]))


def padres(g):
    pa = {}
    for i, nd in enumerate(g["nodes"]):
        for c in nd.get("children", []):
            pa[c] = i
    return pa


def mundo(g, pa, locales):
    out = {}

    def w(i):
        if i not in out:
            out[i] = (w(pa[i]) @ locales[i]) if i in pa else locales[i]
        return out[i]
    for i in range(len(g["nodes"])):
        w(i)
    return out


def muestrear(g, binario, anim):
    """{nodo: {canal: (tiempos, valores, interp)}}, duración."""
    out, dur = {}, 0.0
    for ch in anim["channels"]:
        smp = anim["samplers"][ch["sampler"]]
        t = accesor(g, binario, smp["input"])[:, 0].astype(float)
        v = accesor(g, binario, smp["output"]).astype(float)
        interp = smp.get("interpolation", "LINEAR")
        if interp == "CUBICSPLINE":
            v = v[1::3]
        out.setdefault(ch["target"]["node"], {})[ch["target"]["path"]] = (t, v, interp)
        dur = max(dur, float(t[-1]))
    return out, dur


def valor(pista, tiempo):
    t, v, interp = pista
    if tiempo <= t[0]:
        return v[0]
    if tiempo >= t[-1]:
        return v[-1]
    k = int(np.searchsorted(t, tiempo, side="right")) - 1
    if interp == "STEP":
        return v[k]
    f = (tiempo - t[k]) / max(t[k + 1] - t[k], 1e-9)
    a, b = v[k], v[k + 1]
    if len(a) == 4 and np.dot(a, b) < 0:
        b = -b
    r = a * (1 - f) + b * f
    return r / np.linalg.norm(r) if len(a) == 4 else r


# -- conversión ------------------------------------------------------------------------------------

def tangentes(p, n, uv, tri):
    t1 = np.zeros_like(p)
    t2 = np.zeros_like(p)
    for a, b, c in tri:
        e1, e2 = p[b] - p[a], p[c] - p[a]
        d1, d2 = uv[b] - uv[a], uv[c] - uv[a]
        r = d1[0] * d2[1] - d2[0] * d1[1]
        if abs(r) < 1e-12:
            continue
        r = 1.0 / r
        sd = (e1 * d2[1] - e2 * d1[1]) * r
        td = (e2 * d1[0] - e1 * d2[0]) * r
        for i in (a, b, c):
            t1[i] += sd
            t2[i] += td
    t = t1 - n * np.sum(n * t1, axis=1, keepdims=True)
    largo = np.linalg.norm(t, axis=1, keepdims=True)
    falta = largo[:, 0] < 1e-9
    t[falta] = np.array([1.0, 0, 0])
    largo[falta] = 1
    t = t / largo
    w = np.where(np.sum(np.cross(n, t) * t2, axis=1) < 0, -1.0, 1.0)
    return np.concatenate([t, w[:, None]], axis=1)


def convertir(glb: pathlib.Path, pieza: str, vista: pathlib.Path | None, blend: pathlib.Path | None) -> list[str]:
    g, binario = leer_glb(glb)
    pa = padres(g)
    locales = {i: local_reposo(nd) for i, nd in enumerate(g["nodes"])}
    w_reposo = mundo(g, pa, locales)
    nombres_nodo = {i: re.sub(r"[^A-Za-z0-9_]", "_", nd.get("name") or f"hueso_{i}") for i, nd in enumerate(g["nodes"])}
    avisos = []

    # huesos: "root" fijo + las juntas de la piel o, sin piel, un hueso por objeto con malla
    con_piel = [i for i, nd in enumerate(g["nodes"]) if "mesh" in nd and "skin" in nd]
    if con_piel:
        juntas = list(dict.fromkeys(j for i in con_piel for j in g["skins"][g["nodes"][i]["skin"]]["joints"]))
    else:
        juntas = [i for i, nd in enumerate(g["nodes"]) if "mesh" in nd]
    huesos = [None] + juntas                     # None = root
    ix = {n: k for k, n in enumerate(huesos)}

    def padre_hueso(n):
        p = pa.get(n)
        while p is not None and p not in ix:
            p = pa.get(p)
        return ix[p] if p is not None else 0

    bind = {n: w_reposo[n] for n in juntas}
    if con_piel:
        for i in con_piel:
            s = g["skins"][g["nodes"][i]["skin"]]
            if "inverseBindMatrices" in s:
                ibm = accesor(g, binario, s["inverseBindMatrices"]).astype(float)
                for k, j in enumerate(s["joints"]):
                    bind[j] = np.linalg.inv(ibm[k].reshape(4, 4).T)

    # texturas
    mats = g.get("materials", [])
    paleta = None
    if not any("baseColorTexture" in (m.get("pbrMetallicRoughness") or {}) for m in mats):
        lado = int(np.ceil(np.sqrt(max(1, len(mats)))))
        cel = 32
        col = Image.new("RGB", (lado * cel, lado * cel), (128, 128, 128))
        rug = Image.new("L", col.size, 150)
        met = Image.new("L", col.size, 0)
        paleta = {}
        for k, m in enumerate(mats):
            pbr = m.get("pbrMetallicRoughness") or {}
            lin = np.clip(np.array(pbr.get("baseColorFactor", [0.5, 0.5, 0.5, 1])[:3]), 0, 1)
            srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
            em = np.array(m.get("emissiveFactor", [0, 0, 0]))
            srgb = np.clip(srgb + em * 0.5, 0, 1)
            x, y = (k % lado) * cel, (k // lado) * cel
            col.paste(tuple(int(c * 255) for c in srgb), (x, y, x + cel, y + cel))
            rug.paste(int(pbr.get("roughnessFactor", 0.5) * 255), (x, y, x + cel, y + cel))
            met.paste(int(pbr.get("metallicFactor", 0.0) * 255), (x, y, x + cel, y + cel))
            paleta[k] = ((x + cel / 2) / col.width, (y + cel / 2) / col.height)
        color, rough, metal = col.resize((512, 512), Image.NEAREST), rug.resize((512, 512), Image.NEAREST), \
            met.resize((512, 512), Image.NEAREST)
    else:
        m = next(m for m in mats if "baseColorTexture" in (m.get("pbrMetallicRoughness") or {}))
        pbr = m["pbrMetallicRoughness"]
        color = imagen(g, binario, pbr["baseColorTexture"])
        orm = imagen(g, binario, pbr.get("metallicRoughnessTexture"))
        rough = orm.getchannel("G") if orm else None
        metal = orm.getchannel("B") if orm else None
        em = imagen(g, binario, m.get("emissiveTexture"))
        if em is not None:
            from PIL import ImageChops
            color = ImageChops.add(color, em.resize(color.size))

    # mallas
    raiz = pdxbin.Nodo("")
    raiz.props["pdxasset"] = ("i", [1, 0])
    obj = pdxbin.Nodo("object")
    raiz.hijos.append(obj)
    esqueleto = []
    for k, n in enumerate(huesos):
        b = pdxbin.Nodo("root" if n is None else nombres_nodo[n])
        b.props["ix"] = ("i", [k])
        if n is not None:
            b.props["pa"] = ("i", [padre_hueso(n)])
        m = np.eye(4) if n is None else al_juego(np.linalg.inv(bind[n]))
        b.props["tx"] = ("f", tx_de(m))
        esqueleto.append(b)
    nombres_vistos = set()
    tris_total = 0
    for i, nd in enumerate(g["nodes"]):
        if "mesh" not in nd:
            continue
        nombre = nombres_nodo[i]
        while nombre in nombres_vistos:
            nombre += "_b"
        nombres_vistos.add(nombre)
        forma = pdxbin.Nodo(nombre)
        for prim in g["meshes"][nd["mesh"]]["primitives"]:
            at = prim["attributes"]
            p = accesor(g, binario, at["POSITION"]).astype(float)
            nrm = accesor(g, binario, at["NORMAL"]).astype(float)
            uv = accesor(g, binario, at["TEXCOORD_0"]).astype(float) if "TEXCOORD_0" in at else np.zeros((len(p), 2))
            tri = accesor(g, binario, prim["indices"])[:, 0].astype(int).reshape(-1, 3)
            if "skin" in nd:
                s = g["skins"][nd["skin"]]
                jj = accesor(g, binario, at["JOINTS_0"]).astype(int)
                ww = accesor(g, binario, at["WEIGHTS_0"]).astype(float)
                jj = np.vectorize(lambda x: ix[s["joints"][x]])(jj)
            else:
                # sin piel: la malla al espacio del modelo (reposo) y toda rígida a su hueso
                w = w_reposo[i]
                p = (w[:3, :3] @ p.T).T + w[:3, 3]
                nrm = (np.linalg.inv(w[:3, :3]).T @ nrm.T).T
                jj = np.tile([ix[i], 0, 0, 0], (len(p), 1))
                ww = np.tile([1.0, 0, 0, 0], (len(p), 1))
            if paleta is not None:
                uv = np.tile(paleta.get(prim.get("material", 0), (0.5, 0.5)), (len(p), 1))
            p = (C @ p.T).T
            nrm = (C @ nrm.T).T
            nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
            tri = tri[:, ::-1]                          # C es impropia
            ta = tangentes(p, nrm, uv * np.array([1, -1]), tri)
            ww = ww / np.maximum(ww.sum(axis=1, keepdims=True), 1e-9)
            jj = np.where(ww > 0, jj, -1)
            mesh = pdxbin.Nodo("mesh")
            mesh.props["p"] = ("f", [float(x) for x in p.ravel()])
            mesh.props["n"] = ("f", [float(x) for x in nrm.ravel()])
            mesh.props["ta"] = ("f", [float(x) for x in ta.ravel()])
            mesh.props["u0"] = ("f", [float(x) for x in uv.ravel()])
            mesh.props["tri"] = ("i", [int(x) for x in tri.ravel()])
            centro = (p.min(axis=0) + p.max(axis=0)) / 2
            mesh.props["boundingsphere"] = ("f", [*map(float, centro), float(np.linalg.norm(p - centro, axis=1).max())])
            caja = pdxbin.Nodo("aabb")
            caja.props["min"] = ("f", [float(x) for x in p.min(axis=0)])
            caja.props["max"] = ("f", [float(x) for x in p.max(axis=0)])
            mat = pdxbin.Nodo("material")
            mat.props["shader"] = ("s", [b"PdxMeshAdvanced\0"])
            mat.props["diff"] = ("s", [f"{pieza}_diffuse.dds\0".encode()])
            mat.props["n"] = ("s", [f"{pieza}_normal.dds\0".encode()])
            mat.props["spec"] = ("s", [f"{pieza}_specular.dds\0".encode()])
            piel = pdxbin.Nodo("skin")
            piel.props["bones"] = ("i", [4])
            piel.props["ix"] = ("i", [int(x) for x in jj.ravel()])
            piel.props["w"] = ("f", [float(x) for x in ww.ravel()])
            mesh.hijos += [caja, mat, piel]
            forma.hijos.append(mesh)
            tris_total += len(tri)
        esq = pdxbin.Nodo("skeleton")
        for b in esqueleto:
            c = pdxbin.Nodo(b.nombre)
            c.props = dict(b.props)
            esq.hijos.append(c)
        forma.hijos.append(esq)
        obj.hijos.append(forma)

    out = REPO / "assets" / "modelos" / pieza
    unidades = out / "gfx" / "models" / "units" / pieza
    if not out.exists():
        raise SystemExit(f"{out}: la pieza no existe (este conversor reemplaza piezas existentes)")
    viejo = (out / "gfx" / "entities").glob("*.asset")
    entidades = []
    for a in viejo:
        entidades += re.findall(r'entity\s*=\s*\{\s*name\s*=\s*"([A-Za-z0-9_]+)"', a.read_text(encoding="utf-8"))
    entidades = list(dict.fromkeys(entidades)) or [f"{pieza}_entity"]
    for sub in (out / "gfx").iterdir():      # la lista del diseñador (gfx/interface) no sale del GLB: se conserva
        if sub.name != "interface":
            shutil.rmtree(sub)
    unidades.mkdir(parents=True)
    (unidades / f"{pieza}.mesh").write_bytes(pdxbin.escribir(raiz))

    # animaciones
    hechas = []
    por_nombre = {a.get("name", "").lower(): a for a in g.get("animations", [])}
    for nombre in ANIMS:
        a = por_nombre.get(nombre)
        if a is None:
            avisos.append(f"{pieza}: el GLB no trae la animación {nombre}")
            continue
        pistas, dur = muestrear(g, binario, a)
        cuadros = max(1, int(round(dur * FPS)) + (1 if nombre == "die" else 0))
        por_cuadro = []
        for f in range(cuadros):
            loc = {}
            for i, nd in enumerate(g["nodes"]):
                pi = pistas.get(i)
                if not pi:
                    loc[i] = locales[i]
                    continue
                t = valor(pi["translation"], f / FPS) if "translation" in pi else np.array(nd.get("translation", [0, 0, 0]))
                q = valor(pi["rotation"], f / FPS) if "rotation" in pi else np.array(nd.get("rotation", [0, 0, 0, 1]))
                s = valor(pi["scale"], f / FPS) if "scale" in pi else np.array(nd.get("scale", [1, 1, 1]))
                loc[i] = trs(t, q, s)
            wm = mundo(g, pa, loc)
            fila = []
            for k, n in enumerate(huesos):
                if n is None:
                    fila.append((np.zeros(3), np.array([0, 0, 0, 1.0]), 1.0))
                    continue
                pw = np.eye(4)
                pk = padre_hueso(n)
                if pk:
                    pw = wm[huesos[pk]]
                fila.append(descomponer(al_juego(np.linalg.inv(pw) @ wm[n])))
            por_cuadro.append(fila)
        an = pdxbin.Nodo("")
        an.props["pdxasset"] = ("i", [1, 0])
        info = pdxbin.Nodo("info")
        info.props["fps"] = ("f", [FPS])
        info.props["sa"] = ("i", [cuadros])
        info.props["j"] = ("i", [len(huesos)])
        canales = []
        for k, n in enumerate(huesos):
            t0, q0, s0 = por_cuadro[0][k]
            sa = ""
            if any(np.abs(fr[k][0] - t0).max() > 1e-5 for fr in por_cuadro):
                sa += "t"
            if any(abs(abs(float(np.dot(fr[k][1], q0))) - 1) > 1e-7 for fr in por_cuadro):
                sa += "q"
            if any(abs(fr[k][2] - s0) > 1e-5 for fr in por_cuadro):
                sa += "s"
            canales.append(sa)
            j = pdxbin.Nodo("root" if n is None else nombres_nodo[n])
            j.props["sa"] = ("s", [sa.encode() + b"\0"])
            j.props["t"] = ("f", [float(x) for x in t0])
            j.props["q"] = ("f", [float(x) for x in q0])
            j.props["s"] = ("f", [float(s0)])
            info.hijos.append(j)
        an.hijos.append(info)
        smp = pdxbin.Nodo("samples")
        tt, qq, ss = [], [], []
        for fr in por_cuadro:
            for k, sa in enumerate(canales):
                if "t" in sa:
                    tt += [float(x) for x in fr[k][0]]
                if "q" in sa:
                    qq += [float(x) for x in fr[k][1]]
                if "s" in sa:
                    ss.append(float(fr[k][2]))
        for clave, v in (("t", tt), ("q", qq), ("s", ss)):
            if v:
                smp.props[clave] = ("f", v)
        an.hijos.append(smp)
        (unidades / f"{pieza}_{nombre}.anim").write_bytes(pdxbin.escribir(an))
        hechas.append(nombre)

    a_paradox(color, None, rough, metal, unidades, pieza)

    lineas = [f"# {glb.name} -> formato del juego (tools/arte/glb_pdx.py)"]
    for nombre in hechas:
        lineas += ["animation = {", f'    name = "{pieza}_{nombre}_animation"',
                   f'    file = "gfx/models/units/{pieza}/{pieza}_{nombre}.anim"', "}", ""]
    lineas += ["pdxmesh = {", f'    name = "{pieza}_mesh"', f'    file = "gfx/models/units/{pieza}/{pieza}.mesh"',
               "    scale = 1.0"]
    lineas += [f'    animation = {{ id = "{n}" type = "{pieza}_{n}_animation" }}' for n in hechas]
    lineas += ["}", ""]
    for ent in entidades:
        lineas += ["entity = {", f'    name = "{ent}"', f'    pdxmesh = "{pieza}_mesh"', '    default_state = "idle"']
        for n in ("idle", "move", "attack", "die"):
            if n in hechas:
                lineas.append(f'    state = {{ name = "{n}" animation = "{n}" looping = {"no" if n == "die" else "yes"} }}')
            elif n != "die":
                lineas.append(f'    state = {{ name = "{n}" }}')
        lineas += ["}", ""]
    (out / "gfx" / "entities").mkdir(parents=True, exist_ok=True)
    (out / "gfx" / "entities" / f"{pieza}.asset").write_text("\n".join(lineas), encoding="utf-8")

    if vista is not None and vista.exists():
        v = Image.open(vista).convert("RGB")
        v.thumbnail((800, 800))
        v.save(out / "vista.png", optimize=True)
    for b in out.glob("*.blend"):
        b.unlink()
    if blend is not None and blend.exists():
        shutil.copy2(blend, out / f"{pieza}.blend")
    print(f"{pieza}: {len(huesos)} huesos, {tris_total} triángulos, animaciones {', '.join(hechas) or 'ninguna'}, "
          f"entidades {', '.join(entidades)}")
    for a in avisos:
        print("  !", a)
    return avisos


if __name__ == "__main__":
    args = [pathlib.Path(a) if k != 1 else a for k, a in enumerate(sys.argv[1:])]
    convertir(args[0], args[1], args[2] if len(args) > 2 else None, args[3] if len(args) > 3 else None)
