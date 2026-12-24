"""Dibuja un .mesh ya convertido en una pose de su .anim (sin Blender): prueba de lo que lee el juego.

    python3 revisar.py <carpeta de la unidad> <pieza> <salida.png>
"""
import pathlib
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3]))
from tools.arte.glb_pdx import trs  # noqa: E402
from tools.gen import pdxbin  # noqa: E402


def afin(tx):
    m = np.eye(4)
    m[:3, :] = np.array(tx).reshape(4, 3).T
    return m


def todos(n):
    yield n
    for h in n.hijos:
        yield from todos(h)


def main(carpeta, pieza, salida):
    raiz = pdxbin.leer((carpeta / f"{pieza}.mesh").read_bytes())
    dif = np.asarray(Image.open(carpeta / f"{pieza}_diffuse.dds").convert("RGB"))
    esq = next(n for n in todos(raiz) if n.nombre == "skeleton").hijos
    pa = [(b.props["pa"][1][0] if "pa" in b.props else None) for b in esq]
    inv = [afin(b.props["tx"][1]) for b in esq]
    mallas = [n for n in todos(raiz) if n.nombre == "mesh"]
    print("huesos", len(esq), "tris", sum(len(m.props["tri"][1]) // 3 for m in mallas),
          "vértices por malla", [len(m.props["p"][1]) // 3 for m in mallas])
    fotos = []
    for anim, f in (("idle", 0), ("idle", 12), ("move", 3), ("move", 18), ("attack", 5), ("attack", 16)):
        a = pdxbin.leer((carpeta / f"{pieza}_{anim}.anim").read_bytes())
        info = next(n for n in todos(a) if n.nombre == "info")
        smp = next(n for n in todos(a) if n.nombre == "samples")
        N = info.props["sa"][1][0]
        can = [j.props["sa"][1][0].rstrip(b"\0").decode() for j in info.hijos]
        W = []
        ct = cq = cs = 0
        nt, nq, ns = (sum(c in x for x in can) for c in "tqs")
        for k, (j, c) in enumerate(zip(info.hijos, can)):
            t, q, s = j.props["t"][1], j.props["q"][1], j.props["s"][1][0]
            if "t" in c:
                i = (f * nt + ct) * 3; t = smp.props["t"][1][i:i + 3]; ct += 1
            if "q" in c:
                i = (f * nq + cq) * 4; q = smp.props["q"][1][i:i + 4]; cq += 1
            if "s" in c:
                s = smp.props["s"][1][f * ns + cs]; cs += 1
            L = trs(t, q, [s] * 3)
            W.append(L if pa[k] is None else W[pa[k]] @ L)
        S = [w @ i for w, i in zip(W, inv)]
        P, C_ = [], []
        for m in mallas:
            p = np.array(m.props["p"][1]).reshape(-1, 3)
            uv = np.array(m.props["u0"][1]).reshape(-1, 2) % 1.0
            ix = np.array(m.hijos[-1].props["ix"][1]).reshape(-1, 4)[:, 0]
            nr = np.array(m.props["n"][1]).reshape(-1, 3)
            M = np.array(S)[ix]
            p = np.einsum("nij,nj->ni", M[:, :3, :3], p) + M[:, :3, 3]
            tri = np.array(m.props["tri"][1]).reshape(-1, 3)
            rng = np.random.default_rng(1)
            area = np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1)
            t = rng.choice(len(tri), 900000, p=area / area.sum())
            b = rng.dirichlet((1, 1, 1), len(t))
            q = np.einsum("nk,nkd->nd", b, p[tri[t]])
            u = np.einsum("nk,nkd->nd", b, uv[tri[t]])
            col = dif[np.clip((u[:, 1] * dif.shape[0]).astype(int), 0, dif.shape[0] - 1), np.clip((u[:, 0] * dif.shape[1]).astype(int), 0, dif.shape[1] - 1)]
            nn = np.einsum("nij,nj->ni", M[:, :3, :3], nr)[tri[t, 0]]
            luz = .45 + .75 * np.clip(nn @ np.array([.35, .8, .5]), 0, 1)
            P.append(q); C_.append(np.clip(col * luz[:, None], 0, 255))
        P, C_ = np.concatenate(P), np.concatenate(C_)
        # cámara: juego con Y arriba y frente +Z; se mira desde adelante, un costado y arriba
        z = np.array([.42, .42, .8]); z /= np.linalg.norm(z)
        x = np.cross([0, 1, 0], z); x /= np.linalg.norm(x)
        y = np.cross(z, x)
        e = 520 / max(46, 1.02 * max(np.ptp(np.concatenate([np.array(m.props["p"][1]).reshape(-1, 3) for m in mallas]), axis=0)))
        X = (300 + P @ x * e).astype(int); Y = (215 - (P @ y - 2) * e).astype(int)
        ok = (X >= 0) & (X < 600) & (Y >= 0) & (Y < 400)
        im = np.full((400, 600, 3), 70, np.uint8)
        o = np.argsort((P @ z)[ok])
        im[Y[ok][o], X[ok][o]] = C_[ok][o]
        fotos.append(Image.fromarray(im))
    h = Image.new("RGB", (1800, 800))
    for i, im in enumerate(fotos):
        h.paste(im, ((i % 3) * 600, (i // 3) * 400))
    h.save(salida)


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3])
