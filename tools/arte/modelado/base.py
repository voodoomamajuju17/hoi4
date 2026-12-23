"""Modelado por código en Blender (bpy, `pip install bpy`): piezas duras (chapas, cilindros, orugas) para las
fortalezas terrestres (2026-12-23, "Probar una fortaleza").

Una `Obra` junta partes en "juegos". Cada juego se modela una vez y se copia (espejada o corrida) compartiendo
textura: el atlas de 2048 rinde mucho más. Cada copia dice a qué hueso va cada parte.
Ejes de trabajo: X derecha, Y frente, Z arriba, en metros.
"""
from __future__ import annotations

import math
import sys

import numpy as np

V = np.array


def rot(eje: str, grados: float) -> np.ndarray:
    a = math.radians(grados)
    c, s = math.cos(a), math.sin(a)
    m = {"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]],
         "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[eje]
    return V(m, dtype=float)


def mat(r=None, t=(0, 0, 0)) -> np.ndarray:
    m = np.eye(4)
    if r is not None:
        m[:3, :3] = r
    m[:3, 3] = t
    return m


class Obra:
    def __init__(self):
        self.partes = []          # dict(juego, hueso, v, f, m)
        self.copias = {}          # juego -> [(matriz 4x4, función hueso->hueso)]
        self.juego, self.hueso = "", "hull"
        self.pila = [np.eye(4)]
        self.linea = None         # línea de la chapa que se está haciendo (para avisar las dadas vuelta)

    # -- estado
    def en(self, juego, hueso="hull"):
        self.juego, self.hueso = juego, hueso
        self.copias.setdefault(juego, [(np.eye(4), lambda h: h)])
        return self

    def mover(self, m):
        self.pila.append(self.pila[-1] @ m)

    def volver(self):
        self.pila.pop()

    def malla(self, v, f, m, r=None, t=(0, 0, 0)):
        v = V(v, dtype=float)
        if r is not None:
            v = v @ r.T
        v = v + V(t, dtype=float)
        M = self.pila[-1]
        v = v @ M[:3, :3].T + M[:3, 3]
        self.partes.append(dict(juego=self.juego, hueso=self.hueso, v=v, f=[list(x) for x in f], m=m, linea=self.linea))

    # -- formas
    def caja(self, c, d, m, b=0.0, r=None, t=(0, 0, 0), afina=(1, 1)):
        """Caja de centro c y medidas d, con chaflán b en todas las aristas de arriba y verticales."""
        x, y, z = (k / 2 for k in d)
        ax, ay = afina
        if b <= 0:
            v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
                 (-x * ax, -y * ay, z), (x * ax, -y * ay, z), (x * ax, y * ay, z), (-x * ax, y * ay, z)]
            f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        else:
            b = min(b, x * 0.9, y * 0.9, z * 1.8)
            def anillo(X, Y, B, Z):
                return [(-X + B, -Y, Z), (X - B, -Y, Z), (X, -Y + B, Z), (X, Y - B, Z),
                        (X - B, Y, Z), (-X + B, Y, Z), (-X, Y - B, Z), (-X, -Y + B, Z)]
            v = anillo(x, y, b, -z) + anillo(x * ax, y * ay, b, z - b) + anillo(x * ax - b, y * ay - b, b * .6, z)
            f = [tuple(range(7, -1, -1)), tuple(range(16, 24))]
            for k in (0, 8):
                for i in range(8):
                    j = (i + 1) % 8
                    f.append((k + i, k + j, k + 8 + j, k + 8 + i))
        self.malla(V(v) + V(c), f, m, r, t)

    def cil(self, c, r1, h, m, eje="z", n=16, r2=None, hueco=None, b=0.0, r=None, t=(0, 0, 0), tapas=True):
        """Cilindro o cono centrado en c. b: chaflán en las dos bocas. hueco: radio interior (tubo)."""
        r2 = r1 if r2 is None else r2
        perfil = []                      # (radio, z)
        if hueco is not None:
            perfil.append((hueco, -h / 2))
        if b:
            perfil += [(r1 - b, -h / 2), (r1, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2)]
        else:
            perfil += [(r1, -h / 2), (r2, h / 2)]
        if hueco is not None:
            perfil.append((hueco, h / 2))
        self.torno(c, perfil, m, eje, n, cerrado=hueco is not None, tapas=tapas, r=r, t=t)

    def torno(self, c, perfil, m, eje="z", n=16, cerrado=False, tapas=True, r=None, t=(0, 0, 0), fase=0.5):
        ang = [2 * math.pi * (i + fase) / n for i in range(n)]
        v = [(R * math.cos(a), R * math.sin(a), Z) for R, Z in perfil for a in ang]
        f = []
        K = len(perfil)
        for k in range(K if cerrado else K - 1):
            k2 = (k + 1) % K
            for i in range(n):
                j = (i + 1) % n
                f.append((k * n + i, k * n + j, k2 * n + j, k2 * n + i))
        if not cerrado and tapas:
            f.append(tuple(range(n - 1, -1, -1)))
            f.append(tuple((K - 1) * n + i for i in range(n)))
        v = V(v)
        if eje == "x":
            v = v[:, [2, 0, 1]]
        elif eje == "y":
            v = v[:, [1, 2, 0]]
        self.malla(v + V(c), f, m, r, t)

    def chapa(self, q, m, e=0.12, junta=0.04, ch=0.06, fondo=0.0):
        """Chapa blindada sobre un polígono plano convexo q (antihorario visto de afuera): se achica `junta`,
        sale `e` hacia afuera y lleva chaflán `ch`."""
        q = V(q, dtype=float)
        n = np.zeros(3)
        for i in range(len(q)):
            n += np.cross(q[i], q[(i + 1) % len(q)])
        n /= np.linalg.norm(n)

        def achicar(p, d):
            out = []
            k = len(p)
            for i in range(k):
                a, o, b = p[i - 1], p[i], p[(i + 1) % k]
                d1, d2 = o - a, b - o
                d1, d2 = d1 / np.linalg.norm(d1), d2 / np.linalg.norm(d2)
                n1, n2 = np.cross(n, d1), np.cross(n, d2)
                s = 1 + float(np.dot(n1, n2))
                out.append(o + (n1 + n2) / max(s, .25) * d)
            return V(out)
        a = achicar(q, junta) - n * fondo
        bb = achicar(q, junta) + n * (e - ch * .8)
        c = achicar(q, junta + ch) + n * e
        k = len(q)
        v = np.concatenate([a, bb, c])
        f = [tuple(range(2 * k, 3 * k))]
        for z in (0, k):
            for i in range(k):
                j = (i + 1) % k
                f.append((z + i, z + j, z + k + j, z + k + i))
        fr = sys._getframe(1)
        while fr.f_code.co_filename.endswith("base.py"):
            fr = fr.f_back
        self.linea = fr.f_lineno
        self.malla(v, f, m)
        self.linea = None

    def tablero(self, a, b, c, d, cortes, m, **k):
        """Fila de chapas sobre el cuadrilátero a-b-c-d (a->b y d->c a lo largo). cortes: fracciones 0..1.
        m puede ser una lista (una por chapa; None = se saltea)."""
        a, b, c, d = (V(x, dtype=float) for x in (a, b, c, d))
        for i in range(len(cortes) - 1):
            mm = m[i % len(m)] if isinstance(m, (list, tuple)) else m
            if mm is None:
                continue
            u, w = cortes[i], cortes[i + 1]
            self.chapa([a + (b - a) * u, a + (b - a) * w, d + (c - d) * w, d + (c - d) * u], mm, **k)

    def losa(self, poli, x0, x1, m, ch=0.08):
        """Prisma: polígono en (y, z), antihorario visto desde +X, de x0 a x1, con chaflán del lado de x1."""
        p = V([(0, y, z) for y, z in poli], dtype=float)
        self.chapa(p + V([x0, 0, 0]), m, e=x1 - x0, junta=0, ch=ch)

    def loft(self, secciones, m, tapas=True):
        """Secciones (listas de puntos 3D con el mismo largo), abiertas o cerradas en el plano x=0."""
        k = len(secciones[0])
        v = [p for s in secciones for p in s]
        f = []
        for s in range(len(secciones) - 1):
            for i in range(k - 1):
                f.append((s * k + i, s * k + i + 1, (s + 1) * k + i + 1, (s + 1) * k + i))
        if tapas:
            f.append(tuple(range(k - 1, -1, -1)))
            f.append(tuple((len(secciones) - 1) * k + i for i in range(k)))
        self.malla(v, f, m)

    def tubo(self, pts, r, m, n=6):
        """Caño por una lista de puntos."""
        pts = V(pts, dtype=float)
        v, f = [], []
        up = V([0, 0, 1.0])
        for i, p in enumerate(pts):
            d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            d /= np.linalg.norm(d)
            a = np.cross(up if abs(d[2]) < .9 else V([1.0, 0, 0]), d)
            a /= np.linalg.norm(a)
            b = np.cross(d, a)
            for k in range(n):
                w = 2 * math.pi * (k + .5) / n
                v.append(p + r * (math.cos(w) * a + math.sin(w) * b))
        for i in range(len(pts) - 1):
            for k in range(n):
                j = (k + 1) % n
                f.append((i * n + k, i * n + j, (i + 1) * n + j, (i + 1) * n + k))
        f.append(tuple(range(n - 1, -1, -1)))
        f.append(tuple((len(pts) - 1) * n + k for k in range(n)))
        self.malla(v, f, m)

    def bulon(self, p, n, m, r=0.07, h=0.05):
        """Bulón de cuatro lados sobre la normal n."""
        n = V(n, dtype=float)
        n /= np.linalg.norm(n)
        a = np.cross(n, [0, 0, 1.0] if abs(n[2]) < .9 else [1.0, 0, 0])
        a /= np.linalg.norm(a)
        b = np.cross(n, a)
        p = V(p, dtype=float)
        k = 4
        ang = [2 * math.pi * i / k for i in range(k)]
        v = [p + r * (math.cos(w) * a + math.sin(w) * b) for w in ang]
        v += [p + n * h + r * .7 * (math.cos(w) * a + math.sin(w) * b) for w in ang]
        f = [tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        self.malla(v, f, m)

    def laurel(self, c, ux, uy, R, m, e=0.05, hojas=8):
        """Corona de laurel plana, con centro c, en el plano ux-uy (la normal es ux x uy)."""
        c, ux, uy = V(c, dtype=float), V(ux, dtype=float), V(uy, dtype=float)
        n = np.cross(ux, uy)

        def hoja(o, ang, largo, ancho):
            d = math.cos(ang) * ux + math.sin(ang) * uy
            s = -math.sin(ang) * ux + math.cos(ang) * uy
            pts = [o, o + d * largo * .4 - s * ancho, o + d * largo, o + d * largo * .4 + s * ancho]
            v = [p + n * .005 for p in pts] + [o + d * largo * .45 + n * e]
            self.malla(v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m)
        for lado in (1, -1):
            for i in range(hojas):
                a = math.radians(-90 + lado * (14 + i * 142 / (hojas - 1)))
                o = c + R * (math.cos(a) * ux + math.sin(a) * uy)
                for dd in (30, -34):
                    hoja(o, a + lado * math.pi / 2 + math.radians(dd), R * .42, R * .1)

    # -- armado
    def juntar(self):
        """Malla maestra: vértices, caras, material, juego y hueso por cara."""
        v, f, m, j, h = [], [], [], [], []
        k = 0
        for p in self.partes:
            v.append(p["v"])
            for c in p["f"]:
                f.append([i + k for i in c])
                m.append(p["m"])
                j.append(p["juego"])
                h.append(p["hueso"])
            k += len(p["v"])
        return np.concatenate(v), f, m, j, h
