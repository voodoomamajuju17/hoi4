"""Armas fijas del NRE: Escorpión (ametralladora), Vulcano (obús) e Ícaro (antiaéreo doble). Siguen la guía de los vehículos de
tierra del mod (nre_tierra.py): ingeniería de Roma y no su disfraz. El blindaje es una lorica de bandas que montan una sobre otra,
la proa del obús es una cuña de travertino como la del tanque Legionario, el bronce va sólo en los cantos y los números, en romanos.
Mismos huesos que fijas.py; los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, lente
from nre_legionarios import MATS as MATS0, aguila
from armas import prisma, octo
from fijas import ESC, CLASES, PIEZAS, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, caja_municion, cinta, escudo, hoja, nudo

EJE = dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.44, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
# como los blindados nuevos: chapa de grafito, tableros carmesí y paños crema con filete de oro viejo
MATS["crema"] = dict(MATS["marfil"], c=(178, 167, 145), c2=(158, 146, 124), pan=1.2, ba=.2, cm=.5)
MATS["marfil"] = dict(c=(64, 60, 62), c2=(52, 48, 51), cm=.4, cu=.5, cb=.1, r=.5, me=.25, g=.75, s=1., ba=.25, pan=1., pl=.4, fi=(128, 120, 114)); MATS["marfil2"] = dict(c=(44, 41, 44), r=.52, me=.3, g=.6, s=.9, ba=.2, pan=1., pl=.4, fi=(104, 98, 95)); MATS["goma"].update(ba=.8); MATS["laca"].update(cm=.5, pan=1.2); MATS["oro"] = dict(c=(136, 98, 52), r=.42, me=.75, g=.45, s=1., ba=.15, fi=(200, 158, 96))


def romanos(o, c, ux, uy, h, txt, m="linea", k=.004):
    """Numerales pintados, centrados en c sobre el plano ux-uy (ux va hacia la derecha de quien mira)."""
    c, ux, uy = V(c, float), V(ux, float), V(uy, float); ux /= np.linalg.norm(ux); uy /= np.linalg.norm(uy); n = np.cross(ux, uy); A = dict(I=.3, X=.72, V=.72); T = sum(A[q] for q in txt); x = -T / 2
    def trazo(a, b, w):
        P = [c + (ux * u + uy * v) * h + n * k for u, v in ((a[0] - w, a[1]), (a[0] + w, a[1]), (b[0] + w, b[1]), (b[0] - w, b[1]))]; o.malla(P, [(0, 1, 2, 3)], m)
    for q in txt:
        l, r = x + .1, x + A[q] - .1
        if q == "I": trazo(((l + r) / 2, -.5), ((l + r) / 2, .5), .07)
        elif q == "X": trazo((r, -.5), (l, .5), .08); trazo((l, -.5), (r, .5), .045)
        else: trazo(((l + r) / 2, -.5), (l, .5), .08); trazo(((l + r) / 2, -.5), (r, .5), .045)
        for u in ((l, r) if q == "X" else ((l + r) / 2,)): trazo((u, -.5), (u, -.44), .13)
        for u in ((l, r) if q != "I" else ((l + r) / 2,)): trazo((u, .44), (u, .5), .13)
        x += A[q]


def lorica(o, x0, x1, z0, z1, y, n=5, inclina=8., comba=.45, mats="laca", g=.026, lados=(1, -1), recorte=0.):
    """Escudo de bandas horizontales encimadas, a cada lado del arma: cada una pisa a la de abajo y se cambia de a una. Devuelve el
    punto (u, v) de su cara de afuera."""
    t = math.tan(math.radians(inclina)); H = (z1 - z0) / n; xm = x0 + (x1 - x0) * .56
    f = lambda s, x, z, d=0.: V([s * x, y - comba * max(0., x - xm) ** 1.4 - (z - z0) * t + d, z])
    for s in lados:
        for i in range(n):
            a, b = z0 + i * H - .014 * (i > 0), z0 + (i + 1) * H + .012; X = x1 - recorte * (abs(i - (n - 1) / 2) / ((n - 1) / 2)) ** 2; m = mats if isinstance(mats, str) else mats[i]
            for u0, u1 in ((x0, xm), (xm, X)): hoja(o, [f(s, u0, a, .016), f(s, u1, a, .016), f(s, u1, b, -.004), f(s, u0, b, -.004)], m, g, .006)
            o.tubo([f(s, u, a + .003, .016 + g * .5) for u in (x0, xm, X)], g * .2, "oro", 6)
            for u in (x0 + .03, X - .03): o.bulon(f(s, u, (a + b) / 2, .006 + g * .5), (0, 1, 0), "acero", .011, .008)
        o.tubo([f(s, x0, z0, -.02), f(s, x0, z1, -.02)], .016, "marfil2", 8); o.tubo([f(s, x1 - .05, z0 + H * .4, -.03), f(s, x1 - .05, z1 - H * .4, -.03)], .013, "marfil2", 8)
    return f


def pie(o, r, a, w):
    """Zapata con dos uñas y su estaca."""
    with en(o, giro(a)): o.caja((r, 0, .035), (w * 1.2, w * 1.35, .05), "grafito", b=.014); o.caja((r, 0, .075), (w * .7, w * .8, .05), "marfil2", b=.014); [o.caja((r + w * .66, k * w * .42, .03), (w * .3, w * .22, .05), "acero", b=.008) for k in (-1, 1)]


def rueda_n(o, s, x, y, z, R, w):
    """Rueda de camión, la del Cursus: goma con tacos y llanta ciega abulonada."""
    rueda(o, x, y, z, R, w, "goma", "marfil2", 0, s); o.cil((x, y, z), R * .79, w * .5, "marfil2", "x", 32); o.cil((x + s * w * .22, y, z), R * .45, w * .5, "marfil", "x", 28, b=.015); o.torno((x + s * w * .3, y, z), [(R * .78, 0), (R * .74, s * w * .12), (R * .5, s * w * .16), (R * .42, s * w * .3), (.0005, s * w * .3)], "marfil", "x", 32, tapas=False); o.torno((x - s * w * .3, y, z), [(R * .78, 0), (.0005, -s * w * .06)], "marfil2", "x", 32, tapas=False)
    for i in range(8): a = math.pi * i / 4; o.bulon((x + s * w * .455, y + math.cos(a) * R * .6, z + math.sin(a) * R * .6), (s, 0, 0), "acero", .024, .02)


def nre_mg(E):
    o = E("base")
    for a in (90, 215, 325): pata(o, a, (.1, .62), (.84, .09), .1, "marfil", (.16, .16, .05), "grafito"); pie(o, .84, a, .15)
    o.torno((0, 0, .42), [(.09, 0), (.15, .06), (.17, .18), (.12, .3), (.11, .42), (.15, .46), (.15, .5)], "marfil", "z", 28); tor(o, (0, 0, .62), .165, .016, "marfil2", "z", 28); cascara(o, [(.47, 0, 0, .152, .152), (.57, 0, 0, .168, .168)], "laca", 0, 359.9, .008, 30, 2.)
    for i in range(10):
        with en(o, giro(i * 36)): o.caja((.128, 0, .83), (.012, .02, .11), "marfil2", b=.004)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .93), [(.14, 0), (.15, .03), (.12, .06), (.1, .08)], "grafito", "z", 24); o.caja((0, 0, 1.0), (.3, .2, .05), "marfil2", b=.012)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.2), (.06, 1.27), (-.02, 1.27), (-.1, 1.14)], .034, "marfil", .006, s * .135); o.cil((s * .16, .06, 1.18), .052, .03, "oro", "x", 20, b=.008)
    f = lorica(o, .125, .62, .8, 1.68, .46, 5, 8, .5, ("laca", "laca", "laca", "crema", "laca"), .024, recorte=.09)
    o.caja((0, .345, 1.62), (.26, .03, .13), "marfil", b=.01); o.caja((0, .455, .88), (.26, .035, .15), "marfil", b=.01); romanos(o, f(-1, .29, 1.42, .028), (-1, 0, 0), (0, -.14, 1), .115, "XII", "negro")
    aguila(o, f(1, .28, 1.24, .03), (-1, 0, 0), (0, -.14, 1), .05, "insignia", .003)
    for s in (1, -1):
        for y0, z0, x, z in ((.03, 1.02, .34, .98), (0., 1.2, .38, 1.44)): p = f(s, x, z, -.03); o.tubo([(s * .13, y0, z0), (p[0] * .85, p[1] * .7, p[2]), p], .015, "grafito", 8)
    o = E("canon")
    octo(o, [(-.42, Z + .005, .062, .074), (-.4, Z + .005, .072, .086), (-.05, Z + .005, .076, .09), (.2, Z, .072, .082), (.28, Z, .056, .062)], "marfil", .24); o.cil((0, Y, Z), .045, .29, "grafito", "x", 18); o.caja((0, -.12, Z + .1), (.05, .4, .02), "oro", b=.006)
    for s in (1, -1): o.caja((s * .0745, -.12, Z + .004), (.01, .36, .07), "laca", b=.004); [o.caja((s * .0735, .16 + i * .03, Z), (.006, .012, .06), "negro", b=.002) for i in range(3)]
    o.tubo([(0, .16, Z + .09), (0, .16, Z + .17)], .007, "grafito", 8); tor(o, (0, .16, Z + .23), .058, .005, "oro", "y", 28); tor(o, (0, .16, Z + .23), .026, .004, "grafito", "y", 22)
    for a in (0, 90): d = V([math.cos(math.radians(a)), 0, math.sin(math.radians(a))]) * .058; o.tubo([V((0, .16, Z + .23)) - d, V((0, .16, Z + .23)) + d], .0025, "grafito", 6)
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "oro", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "marfil2", b=.012)
    for s in (1, -1): o.tubo([(s * .07, -.45, Z + .05), (s * .1, -.52, Z + .055)], .011, "oro", 8); o.tubo([(s * .07, -.45, Z - .05), (s * .1, -.52, Z - .065)], .011, "oro", 8); manija(o, s * .1, -.525, Z - .005, .13, "cuero")
    o.caja((0, -.49, Z), (.05, .03, .035), "oro", b=.006); o.caja((-.17, .0, Z - .12), (.1, .24, .02), "grafito", b=.004); caja_municion(o, (-.21, .0, Z - .02), (.17, .26, .2), "laca", "oro", 0); cinta(o, [(-.2, .06, Z + .09), (-.17, .06, Z + .125), (-.12, .06, Z + .1), (-.09, .06, Z + .05)], .0115, .15)
    o = E("culata"); cano(o, .24, [(.034, 0), (.034, .1), (.027, .12), (.024, .86), (.024, .9)], "acero", 24, 0, Z)
    # camisa ranurada, en tramos que se encastran
    for i in range(4): y = .32 + i * .135; octo(o, [(y, Z, .046, .046), (y + .012, Z, .05, .05), (y + .118, Z, .044, .044), (y + .126, Z, .04, .04)], "laca" if i == 1 else "marfil", .28); tor(o, (0, y + .012, Z), .05, .004, "oro", "y", 24, 6); [o.caja((k * .046, y + .066, Z), (.012, .062, .022), "negro", b=.003) for k in (1, -1)]; o.caja((0, y + .066, Z + .046), (.022, .062, .012), "negro", b=.003)
    octo(o, [(1.02, Z, .03, .03), (1.03, Z, .042, .042), (1.18, Z, .042, .042), (1.19, Z, .036, .036)], "grafito", .28); o.cil((0, 1.192, Z), .017, .004, "negro", "y", 16); [o.caja((s * .041, 1.06 + i * .035, Z), (.012, .016, .044), "negro", b=.002) for i in range(3) for s in (1, -1)]


def nre_obus(E):
    o = E("base"); plato(o, 1.5, .1, "marfil", "marfil2", 48, 12); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); o.torno((0, 0, .112), [(.9, 0), (1.32, 0), (1.32, .008), (.9, .008)], "marfil2", "z", 48, cerrado=True)
    for i in range(24):
        with en(o, giro(i * 15)): o.caja((1.11, 0, .124), (.34, .05, .014), "crema", b=.004) if i % 6 == 0 else o.bulon((1.11, 0, .12), (0, 0, 1), "acero", .03, .018)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            octo(o, [(-2.25, .2, .07, .07), (-2.1, .24, .085, .085), (-1.1, .44, .09, .11), (-.1, .62, .1, .13), (.15, .64, .09, .11)], "marfil", .22)
            for y in (-.4, -1.05, -1.7): z = .62 + (y + .1) * .2; octo(o, [(y - .16, z - .03, .108, .123 + y * .008), (y + .16, z + .03, .108, .13 + y * .008)], "laca", .22); o.tubo([(q * .109, y + .16, z + .03 + v) for q, v in ((-1, -.08), (-1, .08))], .005, "oro", 6)
            prisma(o, [(-2.45, -.02), (-2.2, .02), (-2.12, .3), (-2.26, .34)], .34, "acero", .01); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda_n(o, s, s * .96, .1, .62, .58, .24); o.caja((s * .6, .1, .68), (.5, .16, .14), "marfil2", b=.03)
        prisma(o, [(-.3, .62), (.42, .62), (.38, 1.12), (.24, Z + .12), (.02, Z + .14), (-.16, 1.14)], .09, "marfil", .014, s * .32); prisma(o, [(-.16, .74), (.3, .74), (.26, 1.08), (.12, 1.2), (.0, 1.1)], .012, "laca", .004, s * .368); o.cil((s * .4, Y, Z), .1, .09, "oro", "x", 26, b=.02)
    o.caja((0, .05, .6), (.62, .7, .16), "marfil2", b=.04); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05)
    # escudo de bandas; abajo, la cuña de travertino con el filo de bronce
    f = lorica(o, .25, .84, .78, 1.96, .58, 6, 13, .4, ("laca", "laca", "laca", "laca", "crema", "laca"), .036, recorte=.14)
    for s in (1, -1): hoja(o, [(0, .92, .7), (s * .56, .6, .66), (s * .5, .56, .98), (0, .7, 1.0)], "crema", .035, .012); hoja(o, [(0, .9, .69), (s * .56, .59, .65), (s * .44, .52, .5), (0, .7, .5)], "marfil", .035, .01); o.tubo([(s * .4, .1, 1.05), f(s, .5, 1.24, -.03)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .56, 1.7, -.03)], .02, "grafito", 8)
    o.tubo([(0, .945, .7), (0, .725, 1.0)], .013, "oro", 8); romanos(o, f(-1, .5, 1.665, .042), (-1, 0, 0), (0, -.23, .97), .15, "XII", "negro"); aguila(o, f(1, .5, 1.27, .044), (-1, 0, 0), (0, -.23, .97), .085, "insignia", .004)
    volante(o, (-.46, -.16, 1.12), .15, m="acero"); volante(o, (.46, -.16, 1.02), .12, m="acero"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8)
    o.caja((.56, -.06, 1.44), (.1, .16, .12), "marfil2", b=.015); o.torno((.56, -.16, 1.46), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "marfil2", "y", 18); o.cil((.56, -.165, 1.46), .026, .01, "vidrio", "y", 16)
    [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, eje="z") for i in range(4)]
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); C = [(-.42, Z, .17, .19), (-.38, Z, .19, .21), (.3, Z, .19, .21), (.72, Z, .165, .185), (.78, Z, .15, .17)]; octo(o, C, "marfil", .24)
    for y0, y1, a0, a1, m in ((-.4, -.1, .206, .2, "marfil"), (-.14, .16, .212, .204, "laca"), (.1, .4, .212, .2, "laca"), (.36, .74, .206, .178, "marfil")): octo(o, [(y0, Z, a0 - .004, a0 + .016), (y0 + .01, Z, a0, a0 + .02), (y1, Z, a1, a1 + .02)], m, .24); octo(o, [(y0 - .006, Z, a0 + .002, a0 + .022), (y0 + .008, Z, a0 + .002, a0 + .022)], "oro", .24)
    for s in (1, -1): o.cil((s * .07, .62, Z + .245), .05, 1.3, "acero", "y", 20, b=.01); [o.caja((s * .07, y, Z + .245), (.12, .06, .12), "marfil2", b=.02) for y in (.02, .6, 1.2)]
    o.caja((0, .2, Z + .2), (.2, .4, .05), "marfil2", b=.012)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "acero", b=.03); o.caja((0, -.6, Z), (.2, .14, .24), "grafito", b=.02); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "cuero", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.1, 1.9), (.092, 2.35)], "marfil2", 32, 0, Z)
    for y0, y1, r0, r1, m in ((.98, 1.32, .15, .138, "marfil"), (1.28, 1.6, .144, .13, "laca"), (1.56, 1.86, .136, .122, "laca")): o.torno((0, 0, Z), [(r0 - .014, y0), (r0, y0 + .008), (r1, y1), (.1, y1 + .01)], m, "y", 32, tapas=False); tor(o, (0, y0 + .008, Z), r0, .006, "oro", "y", 32, 6)
    o.cil((0, 2.12, Z), .128, .2, "marfil", "y", 28, b=.016); [tor(o, (0, y, Z), .128, .006, "oro", "y", 28, 6) for y in (2.03, 2.21)]
    octo(o, [(2.54, Z, .1, .1), (2.58, Z, .15, .125), (2.96, Z, .15, .125), (3.0, Z, .125, .105)], "grafito", .24); o.cil((0, 3.002, Z), .064, .008, "negro", "y", 24)
    for i in range(3): [o.caja((s * .146, 2.66 + i * .1, Z), (.03, .055, .15), "negro", b=.005) for s in (1, -1)]


def nre_aa(E):
    o = E("base")
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.4, .1), .16, "marfil", (.2, .22, .06), "grafito"); pie(o, 1.4, a, .24)
    o.torno((0, 0, .1), [(.4, -.1), (.46, 0), (.46, .16), (.38, .26), (.38, .34)], "marfil", "z", 36); [cascara(o, [(z, 0, 0, r, r), (z + .1, 0, 0, r - .008, r - .008)], "laca", 0, 359.9, .012, 40, 2.) for z, r in ((.1, .464), (.19, .47))]; tor(o, (0, 0, .1), .474, .007, "oro", "z", 40, 6)
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "marfil", 30, 3.6); cascara(o, [(.57, 0, 0, .474, .354), (.67, 0, 0, .462, .338)], "crema", 0, 359.9, .012, 36, 3.6); romanos(o, (0, .366, .622), (-1, 0, 0), (0, 0, 1), .07, "XII", "negro", .004)
    for s in (1, -1):
        prisma(o, [(-.3, .7), (.3, .7), (.2, 1.3), (.1, Z + .14), (-.1, Z + .14), (-.2, 1.3)], .09, "marfil", .014, s * .4); prisma(o, [(-.2, .78), (.2, .78), (.13, 1.22), (-.13, 1.22)], .012, "laca", .004, s * .448); o.cil((s * .47, Y, Z), .11, .08, "oro", "x", 28, b=.02)
        o.tubo([(s * .44, .1, 1.0), (s * .66, .36, 1.1)], .022, "grafito", 8); o.tubo([(s * .44, .08, 1.3), (s * .66, .32, 1.36)], .022, "grafito", 8)
        o.caja((s * .62, -.12, .86), (.3, .4, .26), "laca", b=.03); o.caja((s * .62, -.12, .96), (.32, .42, .03), "marfil2", b=.008); [vaina(o, (s * .62 - .1 + .067 * i, -.12, .98), .028, .3, eje="z") for i in range(4)]
    f = lorica(o, .5, .94, .8, 1.76, .43, 5, 10, .5, ("laca", "laca", "crema", "laca", "laca"), .028, recorte=.12); aguila(o, f(1, .7, 1.27, .034), (-1, 0, 0), (0, -.17, .98), .062, "negro", .003)
    # asiento, pedales y volantes
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "cuero", 24, 2.6); cascara(o, [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)], "cuero", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006); volante(o, (s * .22, -.56, 1.12), .11, "y", "acero"); o.tubo([(s * .22, -.54, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8)
    o = E("canon"); o.cil((0, Y, Z), .06, .88, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "marfil2", b=.02)
    for s in (1, -1):
        x = s * .24
        with en(o, None, (x, 0, 0)): octo(o, [(-.46, Z, .08, .1), (-.42, Z, .1, .12), (.28, Z, .1, .12), (.4, Z, .08, .09)], "marfil", .24); [(octo(o, [(y, Z, .105, .125), (y + .2, Z, .1015, .1215)], "laca", .24), octo(o, [(y - .005, Z, .107, .127), (y + .005, Z, .107, .127)], "oro", .24)) for y in (-.12, .06)]
        o.caja((x, -.12, Z + .16), (.1, .24, .12), "grafito", b=.015); [vaina(o, (x, -.24, Z + .24 + i * .062), .026, .34) for i in range(4)]; [o.caja((x + q * .045, -.12, Z + .32), (.012, .2, .24), "marfil2", b=.004) for q in (1, -1)]; o.cil((x, .52, Z - .1), .032, .5, "acero", "y", 16, b=.006)
    o.tubo([(0, .1, Z + .04), (0, .1, Z + .3)], .012, "grafito", 8); [tor(o, (0, .1, Z + .43), R, .005, "oro" if R > .1 else "grafito", "y", 30) for R in (.13, .075, .025)]
    for a in (0, 45, 90, 135): d = V([math.cos(math.radians(a)), 0, math.sin(math.radians(a))]) * .13; o.tubo([V((0, .1, Z + .43)) - d, V((0, .1, Z + .43)) + d], .003, "grafito", 6)
    o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "oro", "y", 18)
    o = E("culata")
    for s in (1, -1):
        x = s * .24; cano(o, .36, [(.05, 0), (.05, .16), (.04, .2), (.033, 1.5), (.031, 1.62)], "acero", 24, x, Z); o.torno((x, .42, Z), [(.055, 0), (.062, .02), (.062, .2), (.05, .22)], "marfil", "y", 22); tor(o, (x, .44, Z), .0625, .005, "oro", "y", 24, 6)
        for i in range(10): o.torno((x, .68 + i * .036, Z), [(.036, -.011), (.047, -.008), (.047, .008), (.036, .011)], "marfil2", "y", 20)
        o.torno((x, 1.92, Z), [(.034, 0), (.044, .012), (.05, .05), (.066, .24), (.068, .27), (.058, .275), (.03, .06)], "grafito", "y", 24, tapas=False); tor(o, (x, 2.185, Z), .067, .004, "oro", "y", 24, 6); [o.caja((x + q * .05, 1.985 + i * .045, Z), (.022, .02, .05), "negro", b=.002) for i in range(3) for q in (1, -1)]


def construir(): return armar("NRE", dict(mg=nre_mg, obus=nre_obus, aa=nre_aa))
