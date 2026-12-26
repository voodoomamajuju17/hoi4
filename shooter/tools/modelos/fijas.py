"""Armas fijas del shooter: ametralladora pesada, obús y antiaéreo, una versión por bando.

Metros, X derecha, Y frente, Z arriba, el piso en z = 0. Huesos: base (lo clavado al suelo), torre (gira), canon (sube y
baja) y culata (lo que retrocede al tirar). EFE: bioacero verde con bronce, madera viva y laureles. ASC: carcasas hueso
sobre bastidor de grafito, carmesí y ojo rojo. Los ejes de giro están repetidos en lista.py (ART_FIJAS).
"""
import math
from contextlib import contextmanager
import numpy as np
from base import Obra, V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, lente, piston, MATS as MATS_ASC
from efe_infantes import MATS as MATS_EFE0
from armas import prisma, marco, octo, antih

ESC = 3.
PIEZAS = CLASES = ("mg", "obus", "aa")
SITIO = {"mg": 0., "obus": 7., "aa": 14.}
EJE = dict(EFE=dict(mg=(1.18, .06), obus=(1.3, .12), aa=(1.42, .0)), ASC=dict(mg=(1.2, .06), obus=(1.42, .05), aa=(1.5, .0)))   # altura y avance del muñón

MATS_EFE = {k: dict(v) for k, v in MATS_EFE0.items()}
MATS_EFE["verde"].update(cm=.42, pan=1.25); MATS_EFE["verde2"].update(ba=.35); MATS_EFE["goma"].update(ba=.9); MATS_EFE["corteza"].update(cm=.8)
MATS_EFE["chapa"] = dict(c=(56, 78, 50), c2=(38, 58, 40), cm=.36, cu=.5, cb=.03, r=.5, me=.15, g=.75, s=1., ba=.5, pan=1.5, pl=.4, fi=(170, 158, 110))
MATS_ASC2 = {k: dict(v) for k, v in MATS_ASC.items()}
MATS_ASC2["hueso"].update(ba=.25, pan=1.1); MATS_ASC2["goma"].update(ba=.8); MATS_ASC2["laton"] = MATS_EFE0["laton"]; MATS_ASC2["bronce"] = MATS_EFE0["bronce"]


@contextmanager
def en(o, r=None, t=(0, 0, 0)):
    o.mover(mat(r, t)); yield; o.volver()


def giro(g, eje="z"): return rot(eje, g)


def rueda(o, x, y, z, R, w, m1="goma", m2="bronce", rayos=8, lado=1):
    """Rueda de costado, con dibujo en la banda y rayos."""
    o.torno((x, y, z), [(R * .8, -w / 2), (R * .95, -w / 2), (R, -w * .34), (R, w * .34), (R * .95, w / 2), (R * .8, w / 2)], m1, "x", 32, cerrado=True)
    for i in range(20):
        a = 2 * math.pi * i / 20
        with en(o, giro(math.degrees(a), "x"), (x, y, z)): o.caja((0, 0, R), (w * .92, R * .11, .035), m1, b=.01)
    tor(o, (x, y, z), R * .78, w * .16, m2, "x", 32, 8)
    for i in range(rayos):
        a = 2 * math.pi * i / rayos; c, s = math.cos(a), math.sin(a); o.tubo([(x, y + c * R * .16, z + s * R * .16), (x, y + c * R * .78, z + s * R * .78)], w * .13, m2, 8)
    o.torno((x, y, z), [(R * .24, -w * .5), (R * .26, -w * .4), (R * .26, w * .4), (R * .2, w * .56), (R * .08, w * .62)], "grafito", "x", 18)
    for i in range(6): a = 2 * math.pi * i / 6; o.bulon((x + lado * w * .56, y + math.cos(a) * R * .15, z + math.sin(a) * R * .15), (lado, 0, 0), "acero", .018, .014)


def plato(o, R, h, m, borde, n=40, tacos=12):
    """Plataforma redonda clavada al piso."""
    o.torno((0, 0, 0), [(R * 1.04, -.12), (R * 1.04, h * .5), (R, h), (R * .9, h * 1.15), (R * .72, h * 1.15)], m, "z", n); tor(o, (0, 0, h * .9), R * .97, h * .22, borde, "z", n, 8)
    for i in range(tacos):
        a = 360 * (i + .5) / tacos
        with en(o, giro(a), (0, 0, 0)): o.caja((R * 1.08, 0, h * .25), (.16, .12, h * .9), borde, b=.02); o.cil((R * 1.1, 0, h * .8), .024, .09, "acero", "z", 10); o.bulon((R * 1.1, 0, h * .8 + .045), (0, 0, 1), "acero", .034, .02)


def pata(o, a, p0, p1, w, m, pie=(.3, .34, .05), mp="grafito", garra=True):
    """Brazo que sale en el ángulo a desde p0 (r, z) hasta p1 y termina en un pie con estaca."""
    with en(o, giro(a)):
        d = V([p1[0] - p0[0], p1[1] - p0[1]]); L = float(np.hypot(*d)); g = math.degrees(math.atan2(d[1], d[0]))
        with en(o, giro(-g, "y"), (p0[0], 0, p0[1])):
            octo(o2 := _girado(o), [(0, 0, w * .62, w * .62), (L * .12, 0, w * .56, w * .62), (L * .88, 0, w * .4, w * .42), (L, 0, w * .36, w * .36)], m); o2.volver()
        o.caja((p1[0], 0, p1[1] * .5), (pie[0], pie[1], max(pie[2], .04)), mp, b=.015); o.cil((p1[0], 0, p1[1] * .5 + .02), w * .5, .07, mp, "z", 16, b=.01)
        if garra: o.tubo([(p1[0] + pie[0] * .32, 0, .3), (p1[0] + pie[0] * .32, 0, -.1)], .022, "acero", 8); o.cil((p1[0] + pie[0] * .32, 0, .31), .034, .03, "acero", "z", 10)


def _girado(o): o.mover(mat(giro(-90))); return o          # octo corre a lo largo de y: acá, a lo largo de x


def cano(o, y0, perfil, m="acero", n=28, x=0., z=0.):
    """Caño: perfil [(radio, y)], con el ánima hueca y negra."""
    P = [(r, y) for r, y in perfil]; r = P[-1][0] * .62; P += [(r, P[-1][1]), (r, P[-1][1] - .22)]; o.torno((x, y0, z), P, m, "y", n, tapas=False); o.cil((x, y0 + P[-1][1], z), r, .01, "negro", "y", n)


def vaina(o, c, r, L, m="laton", punta="bronce", eje="y"):
    k = lambda P, q: o.torno(c, P, q, eje, 16)
    k([(r * .84, 0), (r * 1.05, L * .008), (r * 1.05, L * .025), (r * .94, L * .035), (r, L * .06), (r * .94, L * .62), (r * .72, L * .7), (r * .72, L * .74)], m); k([(r * .7, L * .73), (r * .72, L * .8), (r * .52, L * .92), (r * .16, L)], punta)


def volante(o, c, R, eje="x", m="bronce", r=.014, giros=5):
    tor(o, c, R, r, m, eje, 28, 8); x, y, z = c
    for i in range(giros):
        a = 2 * math.pi * i / giros; p = (0, math.cos(a) * R, math.sin(a) * R) if eje == "x" else (math.cos(a) * R, 0, math.sin(a) * R); o.tubo([c, V(c) + V(p)], r * .7, m, 6)
    o.cil(c, R * .16, .05, "grafito", eje, 14, b=.008)


def manija(o, x, y, z, L=.12, m="goma"): o.tubo([(x, y, z - L / 2), (x, y, z + L / 2)], .021, m, 12); [o.cil((x, y, z + s * L * .52), .026, .014, "grafito", "z", 12) for s in (1, -1)]


def caja_municion(o, c, d, m, borde, vainas=6, r=.016, L=.16):
    x, y, z = c; w, l, h = d; o.caja(c, d, m, b=.02); o.caja((x, y, z + h * .42), (w * 1.06, l * 1.03, .03), borde, b=.008); o.caja((x, y, z - h * .3), (w * 1.04, l * 1.02, .025), borde, b=.006)
    for s in (1, -1): o.tubo([(x + s * w * .5, y - l * .2, z + h * .1), (x + s * (w * .5 + .03), y - l * .2, z + h * .14), (x + s * (w * .5 + .03), y + l * .2, z + h * .14), (x + s * w * .5, y + l * .2, z + h * .1)], .008, "grafito", 6)
    for i in range(vainas): vaina(o, (x - w * .36 + w * .72 * i / max(1, vainas - 1), y - L * .5, z + h * .5 + r), r, L)


def cinta(o, pts, r=.0125, L=.14):
    """Cinta de munición por una curva (x, z) en el plano transversal; las balas miran al frente."""
    P = V(pts, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = int(d[-1] / (r * 2.25))
    for i in range(n + 1): s = i * r * 2.25; q = [np.interp(s, d, P[:, k]) for k in range(3)]; vaina(o, (q[0], q[1] - L * .4, q[2]), r, L)


def escudo(o, poli, y, g, m, canto, hueco=None, inclina=0., x=0.):
    """Chapa vertical (x, z) en y, inclinada hacia atrás, con canto. poli antihorario visto de frente; espeja en x."""
    for s in (1, -1):
        P = [(p[0] * s, p[1]) for p in poli]; P = P if s < 0 else P[::-1]
        z0 = min(p[1] for p in poli); f = lambda p, d: (p[0] + x, y + d - (p[1] - z0) * math.tan(math.radians(inclina)), p[1])
        a = [f(p, 0) for p in P]; k = len(P); c = V(P).mean(0); q = [f((p[0] + (c[0] - p[0]) * .06, p[1] + (c[1] - p[1]) * .06), g) for p in P]; b = [f(p, g * .6) for p in P]
        cerrar(o, a + b + q, [tuple(range(k)), tuple(2 * k + i for i in range(k))[::-1]] + [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in (0, 1) for i in range(k)], m)
        o.tubo([f(p, g * .3) for p in P + P[:1]], g * .62, canto, 8)


def hoja(o, q, m, e=.03, ch=.01):
    """Chapa maciza sobre un cuadrilátero, con espesor e hacia los dos lados y la cara de afuera achaflanada."""
    q = V(q, float); n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n); c = q.mean(0); k = len(q); d = q - c; d = d * (1 - ch / np.linalg.norm(d, axis=1, keepdims=True))
    v = np.concatenate([c + d - n * e / 2, q - n * e * .2, q + n * e * .2, c + d + n * e / 2]); cerrar(o, v, [tuple(range(k)), tuple(3 * k + i for i in range(k))[::-1]] + [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in range(3) for i in range(k)], m)


# == EFE ====================================================================================================
def nudo(o, pts, r, m="bronce", n=6):
    P = V(pts, float); t = np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1); q = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    o.tubo(q, r, m, 8)


def efe_mg(E):
    o = E("base")
    for a in (90, 215, 325): pata(o, a, (.1, .62), (.86 if a == 90 else .92, .07), .1, "corteza", (.26, .3, .05), "bronce")
    for a in (90, 215, 325):
        with en(o, giro(a)): nudo(o, [(.14, 0, .7), (.4, .03, .52), (.62, -.02, .36), (.84, 0, .16)], .014)
    o.torno((0, 0, .42), [(.09, 0), (.15, .06), (.17, .18), (.12, .3), (.11, .42), (.15, .46), (.15, .5)], "verde", "z", 28); tor(o, (0, 0, .62), .165, .02, "bronce", "z", 28); tor(o, (0, 0, .9), .15, .018, "bronce", "z", 28)
    o = E("torre")
    o.torno((0, 0, .93), [(.14, 0), (.15, .03), (.12, .06), (.1, .08)], "grafito", "z", 24)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.2), (.06, 1.27), (-.02, 1.27), (-.1, 1.14)], .034, "verde", .006, s * .135); o.cil((s * .16, .06, 1.18), .052, .03, "bronce", "x", 20, b=.008)
    o.caja((0, 0, 1.0), (.3, .2, .05), "verde2", b=.012)
    # escudo de bioacero con ventana, nervios y laurel
    escudo(o, [(.11, .9), (.3, .82), (.56, .92), (.64, 1.22), (.56, 1.56), (.34, 1.7), (.11, 1.62)], .46, .035, "chapa", "bronce", inclina=9)
    o.caja((0, .37, 1.63), (.26, .035, .16), "chapa", b=.01); o.caja((0, .46, .93), (.26, .035, .12), "chapa", b=.01)
    for s in (1, -1):
        nudo(o, [(s * .16, .505, .92), (s * .34, .485, 1.08), (s * .42, .455, 1.3), (s * .5, .41, 1.52)], .011); nudo(o, [(s * .58, .49, 1.0), (s * .46, .465, 1.14), (s * .36, .43, 1.36), (s * .3, .395, 1.62)], .007, "savia")
        o.laurel((s * .39, .468, 1.24), (-1, 0, 0), (0, -.158, .987), .1, "insignia", e=.012, hojas=7); o.tubo([(s * .13, .03, 1.02), (s * .3, .3, 1.0), (s * .36, .45, 1.0)], .016, "grafito", 8); o.tubo([(s * .13, .0, 1.2), (s * .3, .25, 1.4), (s * .36, .4, 1.42)], .013, "grafito", 8)
        for z in (.98, 1.12, 1.42, 1.56): o.bulon((s * .575, .49 - (z - .82) * .158, z), (0, 1, 0), "bronce", .017, .014)
    o = E("canon"); Z = EJE["EFE"]["mg"][0]; Y = EJE["EFE"]["mg"][1]
    octo(o, [(-.42, Z + .005, .062, .072), (-.4, Z + .005, .07, .082), (-.05, Z + .005, .074, .086), (.2, Z, .07, .08), (.28, Z, .056, .062)], "verde2", .24)
    cascara(o, [(-.36, 0, Z + .005, .072, .086), (-.05, 0, Z + .005, .077, .09), (.18, 0, Z, .073, .083)], "verde", 20, 160, .012, 16, 3.4, "y", .004); o.caja((0, -.12, Z + .1), (.05, .4, .02), "bronce", b=.006)
    for y in (-.3, -.12, .06): o.caja((0, y, Z + .107), (.12, .03, .022), "bronce", b=.006)
    o.cil((0, Y, Z), .045, .29, "grafito", "x", 18)
    for i in range(3): o.caja((.08, -.2 + i * .1, Z - .02), (.012, .05, .04), "negro", b=.003)
    # mira de aro y alza
    o.tubo([(0, .16, Z + .09), (0, .16, Z + .17)], .007, "grafito", 8); tor(o, (0, .16, Z + .23), .058, .005, "grafito", "y", 28); tor(o, (0, .16, Z + .23), .026, .004, "grafito", "y", 22)
    for a in (0, 90): d = V([math.cos(math.radians(a)), 0, math.sin(math.radians(a))]) * .058; o.tubo([V((0, .16, Z + .23)) - d, V((0, .16, Z + .23)) + d], .0025, "grafito", 6)
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "bronce", "y", 18)
    # doble manija y gatillo
    o.caja((0, -.44, Z), (.17, .05, .13), "verde2", b=.012)
    for s in (1, -1): o.tubo([(s * .07, -.45, Z + .05), (s * .1, -.52, Z + .055)], .011, "grafito", 8); o.tubo([(s * .07, -.45, Z - .05), (s * .1, -.52, Z - .065)], .011, "grafito", 8); manija(o, s * .1, -.525, Z - .005, .13, "corteza")
    o.caja((0, -.49, Z), (.05, .03, .035), "bronce", b=.006)
    # munición: cajón a la izquierda y cinta
    o.caja((-.17, .0, Z - .12), (.1, .24, .02), "grafito", b=.004); caja_municion(o, (-.21, .0, Z - .02), (.17, .26, .2), "chapa", "bronce", 0); cinta(o, [(-.2, .06, Z + .09), (-.17, .06, Z + .125), (-.12, .06, Z + .1), (-.09, .06, Z + .05)], .0115, .15)
    o = E("culata")
    cano(o, .24, [(.03, 0), (.03, .1), (.027, .12), (.024, .86), (.024, .9)], "acero", 24, 0, Z); o.torno((0, .26, Z), [(.05, 0), (.056, .02), (.056, .05), (.046, .06)], "bronce", "y", 24)
    for i in range(7): tor(o, (0, .36 + i * .07, Z), .05, .0075, "bronce", "y", 24, 8)
    for i in range(6): a = math.pi * (i + .5) / 3; o.tubo([(.05 * math.cos(a), .31, Z + .05 * math.sin(a)), (.05 * math.cos(a), .8, Z + .05 * math.sin(a))], .0065, "bronce", 6)
    o.torno((0, 1.02, Z), [(.03, 0), (.036, .02), (.036, .05), (.05, .15), (.052, .19), (.044, .19), (.026, .06)], "bronce", "y", 24, tapas=False)
    for i in range(3):
        for s in (1, -1): o.caja((s * .036, 1.05 + i * .028, Z), (.02, .014, .036), "negro", b=.002)


def efe_obus(E):
    o = E("base"); plato(o, 1.55, .1, "chapa", "bronce", 48, 14); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32)
    for i in range(24):
        with en(o, giro(i * 15)): o.caja((1.24, 0, .118), (.34, .05, .014), "bronce" if i % 6 == 0 else "grafito", b=.004)
    o = E("torre"); Z, Y = EJE["EFE"]["obus"]
    # colas abiertas, eje y ruedas
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            octo(o, [(-2.25, .2, .07, .06), (-2.1, .24, .08, .075), (-1.1, .44, .085, .1), (-.1, .62, .1, .13), (.15, .64, .09, .11)], "corteza", .22)
            nudo(o, [(s * .09, -.05, .7), (s * .1, -.7, .52), (s * .095, -1.4, .42), (s * .08, -2.05, .25)], .017); nudo(o, [(s * .1, -.2, .56), (s * .1, -.9, .56), (s * .1, -1.6, .34)], .01, "savia")
            for y in (-.35, -.95, -1.55, -2.05): z = .62 + (y + .1) * .2; tor(o, (0, y, z), .115, .014, "bronce", "y", 20)
            prisma(o, [(-2.45, -.02), (-2.2, .02), (-2.12, .3), (-2.26, .34)], .34, "bronce", .01); o.tubo([(s * .0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda(o, s * .92, .1, .62, .56, .2, "goma", "bronce", 10, s); o.caja((s * .6, .1, .66), (.5, .16, .14), "verde2", b=.03)
        prisma(o, [(-.3, .62), (.42, .62), (.38, 1.12), (.24, Z + .12), (.02, Z + .14), (-.16, 1.14)], .09, "verde", .014, s * .32); o.cil((s * .4, Y, Z), .1, .09, "bronce", "x", 26, b=.02); nudo(o, [(s * .375, -.24, .7), (s * .378, .0, .86), (s * .378, .26, .82), (s * .374, .32, 1.1)], .013)
    o.caja((0, .05, .6), (.62, .7, .16), "verde2", b=.04); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05)
    # escudo
    escudo(o, [(.24, .72), (.66, .72), (.78, .8), (.8, 1.42), (.68, 1.78), (.4, 1.92), (.24, 1.9)], .54, .05, "chapa", "bronce", inclina=14)
    o.caja((0, .54, .8), (.52, .05, .2), "chapa", b=.012)
    for s in (1, -1):
        nudo(o, [(s * .3, .6, .78), (s * .42, .56, 1.1), (s * .58, .48, 1.4), (s * .6, .39, 1.72)], .018); nudo(o, [(s * .74, .58, .86), (s * .62, .53, 1.12), (s * .46, .45, 1.44), (s * .36, .36, 1.82)], .011, "savia"); nudo(o, [(s * .74, .55, 1.06), (s * .66, .5, 1.3), (s * .7, .42, 1.6)], .011)
        o.laurel((s * .55, .533, 1.16), (-1, 0, 0), (0, -.242, .97), .15, "insignia", e=.016, hojas=9); o.tubo([(s * .4, .1, 1.05), (s * .6, .42, 1.2)], .022, "grafito", 8)
        for z in (.8, 1.0, 1.3, 1.6): o.bulon((s * .72, .6 - (z - .72) * .249, z), (0, 1, -.0), "bronce", .024, .02)
    volante(o, (-.44, -.16, 1.12), .15); volante(o, (.44, -.16, 1.02), .12); o.tubo([(-.42, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8)
    o.caja((.5, -.06, 1.4), (.1, .16, .12), "verde2", b=.015); o.torno((.5, -.16, 1.42), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "grafito", "y", 18); o.cil((.5, -.165, 1.42), .026, .01, "vidrio", "y", 16)
    for i in range(4): vaina(o, (-.62 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, eje="z")
    o = E("canon")
    o.cil((0, Y, Z), .075, .78, "grafito", "x", 24)
    piel(o, [(-.42, 0, Z + .0, .17, .19), (-.38, 0, Z, .19, .21), (.3, 0, Z, .19, .21), (.72, 0, Z, .165, .185), (.78, 0, Z, .15, .17)], "verde", 30, 3.4, "y")
    cascara(o, [(.66, 0, Z, .17, .19), (.8, 0, Z, .152, .172)], "bronce", -90, 270, .012, 30, 3.4, "y", .004); cascara(o, [(-.41, 0, Z, .182, .202), (-.33, 0, Z, .192, .212)], "bronce", -90, 270, .012, 30, 3.4, "y", .004)
    for s in (1, -1): nudo(o, [(s * .19, -.34, Z - .1), (s * .2, .0, Z + .03), (s * .195, .3, Z + .1), (s * .17, .66, Z + .05)], .014); nudo(o, [(s * .19, -.34, Z + .08), (s * .2, .05, Z - .06), (s * .185, .5, Z - .05)], .008, "savia")
    for s in (1, -1): o.cil((s * .07, .62, Z + .235), .05, 1.3, "acero", "y", 20, b=.01); [o.caja((s * .07, y, Z + .235), (.12, .06, .12), "bronce", b=.02) for y in (.02, .6, 1.2)]
    o.caja((0, .2, Z + .19), (.2, .4, .05), "verde2", b=.012)
    o = E("culata")
    o.caja((0, -.52, Z), (.3, .26, .32), "acero", b=.03); o.caja((0, -.6, Z), (.2, .14, .24), "grafito", b=.02); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "corteza", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.1, 1.9), (.092, 2.35)], "verde2", 32, 0, Z)
    for y, r in ((1.04, .128), (1.6, .118), (2.2, .108)): o.torno((0, y, Z), [(r * .9, -.05), (r * 1.12, -.035), (r * 1.12, .035), (r * .9, .05)], "bronce", "y", 28, tapas=False)
    o.torno((0, 2.6, Z), [(.096, 0), (.15, .03), (.16, .08), (.16, .36), (.14, .42), (.075, .42), (.07, .2)], "bronce", "y", 28, tapas=False)
    for i in range(3):
        for s in (1, -1): o.caja((s * .155, 2.7 + i * .09, Z), (.05, .045, .15), "negro", b=.006)


def efe_aa(E):
    o = E("base")
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.42, .1), .16, "corteza", (.34, .38, .06), "bronce")
    for a in (45, 135, 225, 315):
        with en(o, giro(a)): nudo(o, [(.3, .0, .44), (.7, .05, .36), (1.05, -.04, .28), (1.4, 0, .18)], .02)
    o.torno((0, 0, .1), [(.4, -.1), (.46, 0), (.46, .16), (.38, .26), (.38, .34)], "chapa", "z", 36); tor(o, (0, 0, .3), .44, .035, "bronce", "z", 36)
    o = E("torre"); Z, Y = EJE["EFE"]["aa"]
    o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "verde", 30, 3.6)
    for s in (1, -1):
        prisma(o, [(-.3, .7), (.3, .7), (.2, 1.3), (.1, Z + .14), (-.1, Z + .14), (-.2, 1.3)], .09, "verde", .014, s * .4); o.cil((s * .47, Y, Z), .11, .08, "bronce", "x", 28, b=.02); nudo(o, [(s * .455, -.24, .76), (s * .458, .02, .96), (s * .458, .14, 1.2)], .014); nudo(o, [(s * .455, .24, .76), (s * .458, .1, .9), (s * .458, -.1, 1.24)], .009, "savia")
        escudo(o, [(.5, .82), (.86, .9), (.94, 1.2), (.86, 1.62), (.6, 1.76), (.5, 1.7)], .4, .04, "chapa", "bronce", inclina=10) if s > 0 else None
        o.tubo([(s * .44, .1, 1.0), (s * .66, .37, 1.05)], .022, "grafito", 8); o.laurel((s * .72, .4, 1.26), (-1, 0, 0), (0, -.176, .984), .12, "insignia", e=.014, hojas=8)
        nudo(o, [(s * .54, .445, .88), (s * .66, .43, 1.0), (s * .84, .38, 1.12)], .013); nudo(o, [(s * .86, .36, 1.46), (s * .74, .34, 1.5), (s * .6, .29, 1.66)], .013)
        # cajones de peines a los costados
        o.caja((s * .62, -.12, .86), (.3, .4, .26), "chapa", b=.03); [vaina(o, (s * .62 - .1 + .067 * i, -.12, .98), .028, .3, eje="z") for i in range(4)]
    # asiento, pedales y volantes
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "corteza", 24, 2.6); cascara(o, [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)], "corteza", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "bronce", b=.006); volante(o, (s * .22, -.56, 1.12), .11, "y")
    o.tubo([(-.22, -.54, 1.12), (-.3, -.2, 1.02)], .018, "grafito", 8); o.tubo([(.22, -.54, 1.12), (.3, -.2, 1.02)], .018, "grafito", 8)
    o = E("canon"); o.cil((0, Y, Z), .06, .88, "grafito", "x", 24)
    for s in (1, -1):
        x = s * .19
        with en(o, None, (x, 0, 0)): octo(o, [(-.46, Z, .08, .1), (-.42, Z, .1, .12), (.28, Z, .1, .12), (.4, Z, .08, .09)], "verde", .24)
        o.caja((x, -.12, Z + .16), (.1, .24, .12), "grafito", b=.015); [vaina(o, (x, -.24, Z + .24 + i * .062), .026, .34) for i in range(4)]; [o.caja((x + q * .045, -.12, Z + .32), (.012, .2, .24), "bronce", b=.004) for q in (1, -1)]
        nudo(o, [(x + s * .1, -.36, Z - .04), (x + s * .103, 0, Z + .05), (x + s * .095, .3, Z)], .01); o.cil((x, .52, Z - .1), .032, .5, "acero", "y", 16, b=.006)
    o.caja((0, -.1, Z), (.2, .5, .1), "verde2", b=.02)
    # mira de araña
    o.tubo([(0, .1, Z + .04), (0, .1, Z + .3)], .012, "grafito", 8)
    for R in (.13, .075, .025): tor(o, (0, .1, Z + .43), R, .005, "grafito", "y", 30)
    for a in (0, 45, 90, 135): d = V([math.cos(math.radians(a)), 0, math.sin(math.radians(a))]) * .13; o.tubo([V((0, .1, Z + .43)) - d, V((0, .1, Z + .43)) + d], .003, "grafito", 6)
    o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "bronce", "y", 18)
    o = E("culata")
    for s in (1, -1):
        x = s * .19; cano(o, .36, [(.05, 0), (.05, .16), (.04, .2), (.033, 1.5), (.031, 1.62)], "acero", 24, x, Z); o.torno((x, .42, Z), [(.055, 0), (.062, .02), (.062, .2), (.05, .22)], "bronce", "y", 22)
        for i in range(10): tor(o, (x, .7 + i * .035, Z), .043, .008, "grafito", "y", 20, 6)
        o.torno((x, 1.92, Z), [(.034, 0), (.042, .02), (.042, .05), (.075, .26), (.078, .3), (.068, .3), (.032, .06)], "bronce", "y", 24, tapas=False)


# == ASC ====================================================================================================
def tapa(o, c, d, m="carmesi"): o.caja(c, d, m, b=.012); [o.bulon((c[0] + sx * d[0] * .4, c[1] + sy * d[1] * .4, c[2] + d[2] / 2), (0, 0, 1), "acero", .011, .008) for sx in (1, -1) for sy in (1, -1)]


def numero(o, x, y, z, n=3, h=.05, s=1):
    """Banda roja con rayas de lote, en un costado."""
    o.caja((x, y, z), (.006, h * 3.2, h * 1.5), "carmesi", b=.002); [o.caja((x + s * .003, y - h + i * h * .6, z), (.004, h * .22, h), "linea", b=.001) for i in range(n)]


def asc_mg(E):
    o = E("base")
    for a in (45, 135, 225, 315): pata(o, a, (.12, .34), (.72, .08), .1, "hueso", (.22, .26, .05), "grafito")
    o.caja((0, 0, .38), (.34, .34, .2), "grafito", b=.05); o.cil((0, 0, .66), .085, .5, "hueso2", "z", 8, b=.01); [o.cil((0, 0, z), .11, .04, "carmesi", "z", 8, b=.008) for z in (.5, .86)]; o.tubo([(.1, .02, .4), (.2, .02, .5), (.17, .02, .72), (.1, .0, .84)], .014, "goma", 8)
    o = E("torre"); Z, Y = EJE["ASC"]["mg"]
    o.cil((0, 0, .93), .15, .07, "grafito", "z", 24, b=.012); o.caja((0, 0, .99), (.34, .24, .07), "hueso", b=.02)
    for s in (1, -1): prisma(o, [(-.1, 1.0), (.14, 1.0), (.14, 1.22), (.08, 1.29), (0, 1.29), (-.1, 1.18)], .036, "hueso", .008, s * .165); o.cil((s * .19, Y, Z), .045, .03, "carmesi", "x", 20, b=.008)
    # escudo de dos hojas facetadas
    for s in (1, -1):
        P = [(s * .13, .44, .86), (s * .42, .34, .8), (s * .62, .2, .98), (s * .62, .16, 1.44), (s * .46, .24, 1.66), (s * .13, .34, 1.7)]
        for (a, b, c, d), m in (((P[0], P[1], P[4], P[5]), "hueso"), ((P[1], P[2], P[3], P[4]), "hueso2")): hoja(o, [a, b, c, d], m, 0.03, 0.012)
        o.tubo([(s * .15, .06, 1.02), (s * .3, .3, 1.05)], .016, "grafito", 8); o.tubo([(s * .15, .05, 1.2), (s * .32, .24, 1.42)], .014, "grafito", 8); hoja(o, [(s * .2, .455, .98), (s * .34, .405, .96), (s * .34, .375, 1.06), (s * .2, .42, 1.08)], "carmesi", 0.012, 0.004)
    o.caja((0, .36, 1.62), (.28, .03, .13), "hueso", b=.01); o.caja((0, .43, .9), (.28, .03, .1), "hueso", b=.01); lente(o, (.36, .3, 1.52), .035, .03)
    o = E("canon")
    o.cil((0, Y, Z), .04, .34, "grafito", "x", 18); octo(o, [(-.44, Z, .1, .075), (-.41, Z, .115, .09), (.16, Z, .115, .09), (.26, Z, .09, .07)], "hueso", .2); o.caja((0, -.12, Z + .092), (.16, .42, .025), "carmesi", b=.008); o.caja((0, -.12, Z - .09), (.17, .44, .03), "grafito", b=.008)
    for s in (1, -1): numero(o, s * .117, -.2, Z + .01, 3, .04, s); [o.caja((s * .116, .02 + i * .045, Z), (.008, .024, .07), "negro", b=.002) for i in range(4)]
    # mira electrónica
    o.caja((0, -.2, Z + .14), (.07, .16, .07), "grafito", b=.012); o.torno((0, -.28, Z + .19), [(.03, 0), (.034, .01), (.034, .17), (.04, .19), (.04, .22)], "hueso2", "y", 22); lente(o, (0, -.05, Z + .19), .03, .02); o.cil((0, -.285, Z + .19), .026, .01, "vidrio", "y", 18)
    o.caja((0, -.46, Z), (.2, .05, .12), "grafito", b=.012)
    for s in (1, -1): o.tubo([(s * .08, -.47, Z + .045), (s * .11, -.54, Z + .055), (s * .11, -.54, Z + .06)], .012, "acero", 8); o.tubo([(s * .08, -.47, Z - .045), (s * .11, -.54, Z - .06)], .012, "acero", 8); manija(o, s * .11, -.545, Z, .13)
    o.caja((0, -.5, Z + .01), (.06, .03, .03), "carmesi", b=.006)
    for s in (1, -1): caja_municion(o, (s * .24, -.04, Z - .05), (.15, .3, .22), "hueso2", "carmesi", 0); cinta(o, [(s * .24, .02, Z + .075), (s * .22, .02, Z + .11), (s * .17, .02, Z + .1), (s * .13, .02, Z + .05)], .0115, .15)
    o = E("culata")
    for s in (1, -1):
        x = s * .055; cano(o, .22, [(.032, 0), (.032, .3), (.024, .33), (.022, .84), (.022, .86)], "acero", 22, x, Z); o.torno((x, .26, Z), [(.036, 0), (.042, .01), (.042, .28), (.034, .3)], "grafito", "y", 12)
        for i in range(6):
            for k in range(4): a = math.pi * k / 2 + .785; o.caja((x + .04 * math.cos(a), .3 + i * .042, Z + .04 * math.sin(a)), (.012, .02, .012), "negro", b=.002)
        o.caja((x, 1.1, Z), (.07, .14, .07), "grafito", b=.012); [o.caja((x, 1.065 + i * .035, Z), (.074, .014, .04), "negro", b=.002) for i in range(3)]; o.cil((x, 1.172, Z), .018, .006, "negro", "y", 16)
    o.caja((0, .62, Z), (.16, .05, .05), "carmesi", b=.012)


def asc_obus(E):
    o = E("base"); plato(o, 1.35, .1, "hueso2", "grafito", 8, 8)
    for a in (22.5 + 45 * i for i in range(8)):
        with en(o, giro(a)): o.caja((1.02, 0, .13), (.3, .2, .03), "carmesi" if a % 90 < 45 else "grafito", b=.008)
    o.torno((0, 0, .1), [(.72, 0), (.72, .1), (.6, .18), (.6, .26)], "grafito", "z", 40)
    for a in (60, 180, 300): piston(o, (1.1 * math.cos(math.radians(a)), 1.1 * math.sin(math.radians(a)), .12), (.62 * math.cos(math.radians(a)), .62 * math.sin(math.radians(a)), .34), .04)
    o = E("torre"); Z, Y = EJE["ASC"]["obus"]
    o.torno((0, 0, .36), [(.62, 0), (.66, .03), (.66, .1), (.56, .14)], "hueso", "z", 40); o.caja((0, -.12, .56), (.9, 1.2, .16), "hueso", b=.05); o.caja((0, -.7, .7), (.7, .5, .34), "hueso2", b=.06)
    for s in (1, -1):
        prisma(o, [(-.42, .6), (.34, .6), (.3, 1.1), (.18, Z + .16), (-.08, Z + .16), (-.3, 1.2)], .13, "hueso", .02, s * .42); prisma(o, [(-.24, .72), (.2, .72), (.16, 1.08), (.06, 1.22), (-.06, 1.22), (-.18, 1.1)], .02, "carmesi", .006, s * .492)
        o.cil((s * .5, Y, Z), .13, .08, "grafito", "x", 28, b=.02); lente(o, (s * .55, Y, Z), .06, .03, eje="x") if s > 0 else o.cil((s * .55, Y, Z), .07, .03, "acero", "x", 20, b=.008)
        numero(o, s * .488, -.32, .72, 4, .07, s); o.tubo([(s * .44, -.5, .62), (s * .56, -.46, .8), (s * .52, -.3, 1.05), (s * .4, -.12, 1.2)], .022, "goma", 10)
        hoja(o, [(s * .5, .42, .62), (s * .86, .22, .66), (s * .86, .12, 1.5), (s * .5, .3, 1.74)], "hueso", 0.045, 0.016); hoja(o, [(s * .58, .405, .86), (s * .78, .3, .86), (s * .78, .27, 1.06), (s * .58, .37, 1.06)], "carmesi", 0.02, 0.006)
        o.tubo([(s * .5, .1, .8), (s * .7, .26, .9)], .025, "grafito", 8)
    # tambor de carga con los proyectiles a la vista
    o.cil((0, -.86, 1.02), .36, .1, "grafito", "y", 28, b=.02); o.cil((0, -.8, 1.02), .08, .5, "acero", "y", 18)
    for i in range(6):
        a = math.pi * (i + .5) / 3; x, z = .25 * math.cos(a), 1.02 + .25 * math.sin(a); vaina(o, (x, -1.12, z), .072, .62, "acero", "carmesi"); tor(o, (x, -.86, z), .08, .014, "hueso", "y", 20)
    # sensor
    o.tubo([(-.42, -.3, 1.5), (-.46, -.34, 1.86)], .03, "hueso2", 10); o.caja((-.46, -.34, 1.94), (.2, .2, .16), "hueso", b=.03); lente(o, (-.46, -.23, 1.94), .05, .04); o.tubo([(-.52, -.4, 2.0), (-.54, -.42, 2.5)], .007, "acero", 6)
    o = E("canon"); o.cil((0, Y, Z), .08, .9, "grafito", "x", 24)
    octo(o, [(-.5, Z, .2, .18), (-.44, Z, .24, .22), (.34, Z, .24, .22), (.62, Z, .18, .17), (.7, Z, .16, .15)], "hueso", .2); o.caja((0, -.05, Z + .23), (.3, .6, .06), "carmesi", b=.018); o.caja((0, -.05, Z - .23), (.3, .6, .06), "grafito", b=.018)
    for s in (1, -1): o.cil((s * .14, 1.0, Z - .15), .042, .9, "acero", "y", 18, b=.008); o.caja((s * .14, .72, Z - .15), (.1, .14, .1), "grafito", b=.016); [o.caja((s * .242, -.3 + i * .09, Z), (.012, .05, .2), "negro", b=.003) for i in range(5)]
    o = E("culata")
    o.caja((0, -.56, Z), (.32, .2, .3), "grafito", b=.03); o.caja((0, -.66, Z), (.2, .06, .2), "carmesi", b=.016)
    octo(o, [(.5, Z, .13, .13), (1.5, Z, .12, .12), (1.56, Z, .1, .1)], "hueso2", .22); cano(o, 1.5, [(.088, 0), (.08, .9), (.08, .96)], "acero", 28, 0, Z)
    for y in (.82, 1.12, 1.42): octo(o, [(y - .035, Z, .142, .142), (y + .035, Z, .142, .142)], "carmesi", .22)
    for i in range(6):
        for s in (1, -1): o.caja((s * .128, .92 + i * .09, Z), (.012, .04, .12), "negro", b=.003)
    octo(o, [(2.36, Z, .1, .1), (2.4, Z, .16, .13), (2.74, Z, .16, .13), (2.8, Z, .13, .11)], "grafito", .24); o.cil((0, 2.802, Z), .06, .01, "negro", "y", 24)
    for i in range(3):
        for s in (1, -1): o.caja((s * .155, 2.46 + i * .1, Z), (.03, .05, .16), "negro", b=.005)


def asc_aa(E):
    o = E("base")
    for a in (0, 90, 180, 270): pata(o, a + 45, (.32, .32), (1.3, .1), .16, "hueso", (.32, .36, .06), "grafito")
    for a in (45, 135, 225, 315):
        with en(o, giro(a)): piston(o, (.36, 0, .52), (1.05, 0, .3), .03)
    o.cil((0, 0, .22), .5, .4, "hueso2", "z", 8, b=.04); o.cil((0, 0, .45), .42, .08, "grafito", "z", 36, b=.01)
    o = E("torre"); Z, Y = EJE["ASC"]["aa"]
    o.cil((0, 0, .53), .44, .08, "hueso", "z", 36, b=.016); o.caja((0, -.02, .74), (.44, .6, .36), "hueso", b=.05); o.caja((0, .29, .76), (.3, .04, .2), "carmesi", b=.012); [o.caja((0, -.325, .64 + i * .05), (.3, .02, .024), "negro", b=.004) for i in range(5)]
    for s in (1, -1): prisma(o, [(-.2, .86), (.2, .86), (.14, Z + .1), (.06, Z + .16), (-.06, Z + .16), (-.14, Z + .1)], .08, "hueso2", .014, s * .17); numero(o, s * .222, -.02, .76, 4, .07, s)
    o.tubo([(0, -.26, .9), (0, -.42, 1.2), (0, -.34, 1.9)], .04, "grafito", 10)          # cabeza con antena
    o.caja((0, -.3, 1.98), (.26, .26, .2), "hueso", b=.04); lente(o, (.06, -.16, 1.98), .05, .04); o.cil((-.07, -.165, 1.98), .03, .02, "vidrio", "y", 16)
    with en(o, rot("x", 24), (0, -.3, 2.3)): o.torno((0, 0, 0), [(.03, -.1), (.12, -.07), (.24, .0), (.29, .07), (.27, .075), (.2, .02), (.04, -.03)], "hueso2", "y", 28); o.tubo([(0, -.04, 0), (0, .16, 0)], .01, "acero", 6); o.cil((0, .17, 0), .026, .03, "carmesi", "y", 14, b=.005)
    o.tubo([(0, -.3, 2.08), (0, -.3, 2.26)], .03, "grafito", 8)
    # puesto del artillero
    o.tubo([(0, -.3, .62), (0, -.8, .6), (0, -.94, .78)], .045, "grafito", 10); o.caja((0, -.96, .84), (.36, .34, .06), "goma", b=.02); o.caja((0, -1.13, 1.04), (.36, .05, .34), "goma", b=.02)
    for s in (1, -1): o.tubo([(s * .12, -.34, .9), (s * .2, -.5, 1.05), (s * .2, -.58, 1.12)], .018, "acero", 8); manija(o, s * .2, -.59, 1.15, .13)
    o = E("canon"); o.cil((0, Y, Z), .07, .62, "grafito", "x", 24)
    for s in (1, -1):
        x = s * .48
        with en(o, None, (x, 0, 0)): octo(o, [(-.52, Z, .13, .18), (-.46, Z, .17, .22), (.34, Z, .17, .22), (.48, Z, .12, .17)], "hueso", .2); o.caja((0, -.06, Z + .23), (.22, .6, .05), "carmesi", b=.014); o.caja((0, -.06, Z - .24), (.24, .5, .1), "hueso2", b=.02); o.caja((0, -.53, Z), (.2, .04, .28), "grafito", b=.012); [o.caja((s * .172, -.34 + i * .07, Z + .02), (.01, .036, .18), "negro", b=.003) for i in range(6)]; [vaina(o, (-.075 + i * .05, -.06, Z - .32), .02, .24) for i in range(4)]
        o.tubo([(s * .3, -.3, Z - .06), (s * .22, -.4, Z - .12), (s * .12, -.3, Z - .06)], .02, "goma", 8)
    o = E("culata")
    for s in (1, -1):
        for q in (1, -1):
            x, z = s * .48, Z + q * .09; cano(o, .44, [(.042, 0), (.042, .4), (.032, .44), (.028, 1.3), (.028, 1.36)], "acero", 20, x, z); o.torno((x, .5, z), [(.048, 0), (.054, .01), (.054, .3), (.044, .32)], "grafito", "y", 16)
            for i in range(5): o.caja((x + s * .05, .54 + i * .055, z), (.014, .03, .03), "negro", b=.003)
            o.caja((x, 1.76, z), (.085, .18, .085), "grafito", b=.014); [o.caja((x, 1.71 + i * .045, z), (.09, .018, .05), "negro", b=.002) for i in range(3)]; o.cil((x, 1.852, z), .02, .006, "negro", "y", 14)
        o.caja((s * .48, 1.05, Z), (.08, .07, .3), "carmesi", b=.014)


def armar(bando, juego):
    o = Obra(); o.mover(mat(np.eye(3) * ESC)); o.corre = {}
    for p in PIEZAS:
        t = V([SITIO[p], 0., 0.])
        def E(h, p=p, t=t):
            while len(o.pila) > 2: o.volver()
            o.en(f"{p}_{h}", f"{h}@{p}"); o.mover(mat(None, t)); o.corre[f"{h}@{p}"] = (-t).tolist(); return o
        juego[p](E)
    return o


def EFE(): return armar("EFE", dict(mg=efe_mg, obus=efe_obus, aa=efe_aa))
def ASC(): return armar("ASC", dict(mg=asc_mg, obus=asc_obus, aa=asc_aa))
