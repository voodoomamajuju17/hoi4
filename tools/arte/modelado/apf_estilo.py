"""Aviación (y a futuro marina) de la APF, la Federación de los Pueblos Africanos: máquinas de camino de tierra que cualquier consejo puede
arreglar. Camuflaje de sabana en ocre y laterita, tela kente pintada en las puntas, celdas solares en el lomo y la acacia de la bandera."""
from naval import *
from aereo import *
from efe_estilo import Salva, misil

MATS = {
    "casco": dict(c=(140, 104, 58), c2=(94, 46, 33), cm=.17, cu=.5, cb=.012, r=.58, me=.05, g=.6, s=1.05, ba=0., pan=.85, pl=.3, fi=(120, 112, 98)),
    "casco2": dict(c=(70, 72, 48), r=.6, me=.1, g=.5, s=1., ba=0., pan=.62, pl=.42, fi=(128, 126, 104)),
    "panza": dict(c=(172, 162, 136), r=.6, me=.05, g=.5, s=1.05, ba=0., pan=.85, pl=.28, fi=(128, 122, 108)),
    "tierra": dict(c=(118, 50, 34), r=.56, me=.05, g=.6, s=1., ba=0., pan=.62, pl=.42, fi=(150, 116, 96)),
    "acero": dict(c=(112, 110, 104), r=.42, me=.5, g=.5, s=1., ba=0.), "grafito": dict(c=(40, 39, 37), r=.5, me=.4, g=.4, s=.8, ba=0.),
    "goma": dict(c=(34, 32, 30), r=.9, g=.2, s=1.3, ba=0.), "tubo": dict(c=(52, 51, 50), r=.36, me=.65, g=.4, s=.7, ba=0.),
    "oro": dict(c=(164, 120, 56), r=.42, me=.7, g=.4, s=.9, ba=0., fi=(214, 178, 112)),
    "solar": dict(c=(24, 38, 78), r=.14, me=.3, g=0., s=.3, ba=0.), "celda": dict(c=(108, 122, 150), r=.3, me=.3, g=0., s=.3, ba=0., pin=True),
    "misil": dict(c=(186, 178, 152), r=.45, g=.3, s=.7, ba=0.), "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.),
    "k_oro": dict(c=(208, 150, 46), r=.6, g=0., s=.9, ba=0., pin=True), "k_rojo": dict(c=(150, 38, 30), r=.6, g=0., s=.9, ba=0., pin=True),
    "k_verde": dict(c=(38, 88, 56), r=.6, g=0., s=.9, ba=0., pin=True), "k_negro": dict(c=(22, 20, 19), r=.6, g=0., s=.7, ba=0., pin=True),
    "marca": dict(c=(216, 206, 180), r=.6, g=0., s=.9, ba=0., pin=True), "ambar": dict(c=(210, 152, 48), r=.6, g=.2, s=.7, ba=0.),
    "rojo": dict(c=(150, 42, 32), r=.5, g=.3, s=.7, ba=0.), "naranja": dict(c=(200, 92, 38), r=.6, g=.2, s=.7, ba=0.),
    "luz": dict(c=(255, 208, 132), r=.2, g=0., s=0., ba=0.), "vidrio": dict(c=(24, 30, 32), r=.08, me=.4, g=0., s=.1, ba=0.), "negro": dict(c=(13, 13, 13), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)


def kente(o, q, n, g=.03):
    """Tira de kente. q(u, v, g) lleva el rectángulo unidad a la superficie (u a lo largo, v a lo ancho, mirado desde afuera); n paños."""
    def c(L, m, k):
        o.malla([q(*p, g + .004 * k) for p in L], [tuple(range(len(L)))], m)
    for i in range(n):
        a, b = i / n, (i + 1) / n
        w = b - a
        if i % 2:                                               # tres listas a lo largo del paño
            for j, m in enumerate(("k_verde", "k_oro", "k_rojo", "k_oro", "k_verde")):
                c([(a + w * j / 5, 0), (a + w * (j + 1) / 5, 0), (a + w * (j + 1) / 5, 1), (a + w * j / 5, 1)], m, 0)
        else:                                                   # reloj de arena negro sobre oro, con rojo a los costados
            c([(a, 0), (b, 0), (b, 1), (a, 1)], "k_oro", 0)
            m = (a + b) / 2
            c([(a + w * .1, .04), (b - w * .1, .04), (m, .5)], "k_negro", 1); c([(b - w * .1, .96), (a + w * .1, .96), (m, .5)], "k_negro", 1)
            c([(a, .22), (a + w * .36, .5), (a, .78)], "k_rojo", 1); c([(b, .78), (b - w * .36, .5), (b, .22)], "k_rojo", 1)


def acacia(o, q, g=.03):
    """La acacia de la bandera delante del sol. q(x, y, g): el círculo unidad llevado a la superficie."""
    n = 26
    D = lambda R, m, k: o.malla([q(R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n), g + .004 * k) for i in range(n)], [tuple(range(n))], m)
    D(1.14, "k_negro", 0); D(1., "k_oro", 1)
    for L in ([(-.13, -.96), (.13, -.96), (.07, -.2), (-.07, -.2)], [(-.6, .36), (.6, .36), (.42, .58), (-.42, .58)], [(-.05, -.3), (.05, -.3), (.05, .4), (-.05, .4)]):
        o.malla([q(x, y, g + .008) for x, y in L], [(0, 1, 2, 3)], "k_negro")
    for s in (1, -1):
        for L in ([(0, -.36), (.52, .1), (.46, .18), (0, -.18)], [(.22, .1), (.93, .08), (.76, .28), (.32, .28)], [(0, -.1), (.34, .38), (.24, .4), (-.02, .06)]):
            L = [(s * x, y) for x, y in L][::s]
            o.malla([q(x, y, g + .012) for x, y in L], [(0, 1, 2, 3)], "k_negro")


def celdas_solares(o, A, x0, x1, f0, f1, nx, nf):
    """Paño de celdas solares embutido en el lomo del ala."""
    pano(o, A, x0, x1, f0, f1, "solar", g=.025, nx=nx)
    for i in range(nx + 1):
        x = x0 + (x1 - x0) * i / nx
        pano(o, A, x - .02, x + .02, f0, f1, "celda", g=.04)
    for i in range(nf + 1):
        f = f0 + (f1 - f0) * i / nf
        pano(o, A, x0, x1, f - .004, f + .004, "celda", g=.04)
