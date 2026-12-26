"""Armas fijas de la FCU: Cláusula (ametralladora de riel), Embargo (obús) y Póliza (antiaéreo doble). Mercadería de catálogo: pies de
aluminio que se enroscan, escudos de cerámica de una pieza con la doble franja, bobinas de cobre a la vista y número de inventario.
Mismos huesos que fijas.py; los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, lente
from fcu_contratistas import MATS as MATS0, sello, numero
from armas import prisma, octo
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, cano, vaina, volante, manija, caja_municion, hoja

EJE = dict(mg=(1.2, .05), obus=(1.36, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["ceramica"].update(ba=.18, pan=1., pl=.4, c=(186, 192, 198), c2=(168, 175, 184)); MATS["azul"].update(ba=.12); MATS["goma"].update(ba=.8); MATS["plata"].update(c=(140, 147, 157), ba=.1, r=.34); MATS["cobre"].update(r=.36)


def pie(o, a, r0, z0, r1, w):
    """Pata de aluminio con el tornillo que la clava."""
    with en(o, giro(a)):
        for s in (1, -1): o.tubo([(r0, s * w * .9, z0), (r1 - .1, s * w * .35, .12), (r1, 0, .07)], w * .34, "plata", 12)
        o.tubo([(r0 + .02, 0, z0 - .16), ((r0 + r1) * .5, 0, .17)], w * .24, "azul", 10); o.torno((r1, 0, 0), [(w * 1.9, -.05), (w * 1.9, .02), (w * 1.5, .05), (w * .8, .07), (w * .8, .16), (w * .5, .18)], "azul", "z", 24); o.cil((r1, 0, .24), w * .34, .18, "acero", "z", 14); o.caja((r1, 0, .33), (w * .5, w * 2., .03), "naranja", b=.008)


def pantalla(o, x0, x1, z0, z1, y, inclina=10., comba=.5, g=.03, corta=.16, franja=.62, num="31", lados=(1, -1)):
    """Escudo curvo de cerámica, una hoja por lado, con la esquina de abajo cortada. Devuelve el punto (lado, x, z) de su cara."""
    t = math.tan(math.radians(inclina)); xm = x0 + (x1 - x0) * .45; N = 6
    f = lambda s, x, z, d=0.: V([s * x, y - comba * max(0., x - xm) ** 1.5 - (z - z0) * t + d, z]); lo = lambda x: z0 + corta * max(0., (x - xm) / (x1 - xm)) ** 1.6; hi = lambda x: z1 - corta * .6 * max(0., (x - xm) / (x1 - xm)) ** 2
    for s in lados:
        X = np.linspace(x0, x1, N + 1); r = lambda x, k, d: f(s, x, lo(x) + (hi(x) - lo(x)) * k, d); C = [(r(a, 0, 0), r(b, 0, 0), r(b, 1, 0), r(a, 1, 0)) for a, b in zip(X, X[1:])]
        for q in C: hoja(o, q, "ceramica", g, .0008)
        E = [r(x, 0, 0) for x in X] + [r(x, 1, 0) for x in X[::-1]]; o.tubo(E + E[:1], g * .66, "plata", 8)
        for k in (0, 1):
            z = franja + k * .075; F = [(f(s, a, z0 + (z1 - z0) * z, g * .56), f(s, b, z0 + (z1 - z0) * z, g * .56), f(s, b, z0 + (z1 - z0) * (z + .045), g * .56), f(s, a, z0 + (z1 - z0) * (z + .045), g * .56)) for a, b in zip(X, X[1:])]; [hoja(o, q, "azul", .006, .0006) for q in F]
        for k in (.12, .9): o.bulon(r(x0 + .04, k, g * .5), (0, 1, 0), "acero", .013, .01); o.bulon(r(x1 - .05, k, g * .5), (0, 1, 0), "acero", .013, .01)
        o.tubo([f(s, x0 + .03, z0 + .03, -g), f(s, x0 + .03, z1 - .03, -g)], .016, "azul2", 8)
    n = (0, -t, 1); numero(o, f(-1, (x0 + x1) * .5, z0 + (z1 - z0) * .4, g * .6), (-1, 0, 0), n, (z1 - z0) * .2, num, e=.004); sello(o, f(1, (x0 + x1) * .5, z0 + (z1 - z0) * .4, g * .6), (-1, 0, 0), n, (z1 - z0) * .1, .004); return f


def bobinas(o, x, z, y0, y1, r, n, m="cobre"):
    P = (y1 - y0) / n; [o.torno((x, y0 + P * (i + .5), z), [(r * .6, -P * .38), (r, -P * .3), (r * 1.05, 0), (r, P * .3), (r * .6, P * .38)], m, "y", 26) for i in range(n)]


def rieles(o, x, z, y0, y1, a, b):
    """Las dos guías del caño (a: medio ancho, b: a qué altura) y la boca."""
    for s in (1, -1): o.caja((x, (y0 + y1) / 2, z + s * b), (a * 2, y1 - y0, b * .8), "acero", b=b * .12)
    o.cil((x, (y0 + y1) / 2, z), b * .5, y1 - y0 - .03, "negro", "y", 14); q = b * 1.9; octo(o, [(y, Z, A, B) for y, Z, A, B in ((y1 - q * 1.2, z, a * 1.3, b * 1.5), (y1 - q * 1.1, z, a * 1.7, b * 1.75), (y1 - q * .1, z, a * 1.7, b * 1.75), (y1, z, a * 1.4, b * 1.5))], "grafito", .22) if not x else [o.caja((x, y1 - q * .55, z), (a * 3.2, q * 1.1, b * 3.3), "grafito", b=b * .2)]
    for s in (1, -1): o.caja((x + s * a * 1.62, y1 - q * .6, z), (a * .3, q * .55, b * 1.1), "negro", b=.002)
    o.caja((x, y1 + .001, z), (a * .9, .008, b * .95), "brasa", b=.002)


def tablero(o, c, w=.16, h=.11):
    """Pantallita del artillero, mirando hacia atrás."""
    o.mover(mat(rot("x", 14), c)); o.caja((0, 0, 0), (w, .03, h), "grafito", b=.008); o.caja((0, -.0155, 0), (w * .86, .004, h * .8), "vidrio", b=.001); [o.caja((-w * .3 + i * w * .11, -.0185, -h * .3 + h * .06 * (i + 1) / 2), (w * .07, .002, h * .06 * (i + 1)), "luz") for i in range(6)]; o.volver()


def fcu_mg(E):
    o = E("base"); [pie(o, a, .1, .62, .84, .05) for a in (90, 215, 325)]; o.torno((0, 0, .36), [(.08, 0), (.13, .04), (.13, .3), (.1, .36), (.1, .5), (.14, .54), (.14, .57)], "ceramica", "z", 28); [cascara(o, [(z, 0, 0, .131, .131), (z + .03, 0, 0, .131, .131)], "azul", 0, 359.9, .004, 30, 2.) for z in (.5, .55)]; tor(o, (0, 0, .92), .14, .01, "plata", "z", 28)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .93), [(.13, 0), (.14, .03), (.11, .06), (.09, .08)], "grafito", "z", 24); o.caja((0, 0, 1.0), (.29, .2, .05), "azul2", b=.014)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.2), (.06, 1.28), (-.03, 1.28), (-.1, 1.14)], .034, "ceramica", .008, s * .135); o.cil((s * .16, Y, Z), .05, .03, "azul", "x", 22, b=.008); o.cil((s * .177, Y, Z), .02, .006, "luz", "x", 14)
    f = pantalla(o, .12, .6, .82, 1.68, .46, 9, .55, .024, .2)
    for s in (1, -1): [o.tubo([(s * .14, .02, z0), f(s, .3, z, -.03)], .014, "plata", 8) for z0, z in ((1.02, .98), (1.22, 1.42))]
    o.caja((0, .41, .88), (.26, .03, .14), "azul", b=.012); o.caja((0, .335, 1.64), (.26, .028, .08), "azul", b=.012); tablero(o, (-.24, .2, 1.36))
    o = E("canon"); C = [(-.42, 0, Z + .005, .058, .07), (-.4, 0, Z + .005, .07, .084), (-.05, 0, Z + .005, .074, .088), (.2, 0, Z, .07, .08), (.27, 0, Z, .056, .064)]; piel(o, C, "ceramica", 34, 4.5, "y"); o.cil((0, Y, Z), .045, .28, "grafito", "x", 18)
    for a in (22, 32, 148, 158): cascara(o, [C[1], C[2], C[3]], "azul", a - 3, a + 3, .002, 3, 4.5, "y", .0005)
    for s in (1, -1): [o.caja((s * .0745, -.3 + i * .035, Z - .012), (.006, .02, .02), "luz" if i < 4 else "grafito", b=.002) for i in range(6)]; [o.caja((s * .0715, .14 + i * .03, Z - .02), (.006, .012, .05), "negro", b=.002) for i in range(3)]
    o.tubo([(0, .14, Z + .08), (0, .14, Z + .17)], .008, "grafito", 8); o.caja((0, .14, Z + .25), (.17, .02, .15), "grafito", b=.012); o.caja((0, .1405, Z + .25), (.145, .024, .125), "visor", b=.004); o.caja((0, -.34, Z + .12), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .19), .02, .005, "naranja", "y", 18)
    o.caja((0, -.44, Z), (.17, .05, .13), "azul2", b=.014)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "plata", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "goma")
    o.caja((0, -.49, Z), (.05, .03, .035), "naranja", b=.006); o.caja((-.2, .0, Z - .02), (.16, .26, .22), "azul", b=.03); o.caja((-.2, .0, Z + .05), (.164, .264, .02), "ceramica", b=.004); [o.caja((-.2 + (i - 1.5) * .033, .131, Z - .05), (.02, .006, .08), "luz" if i < 3 else "grafito", b=.002) for i in range(4)]; o.tubo([(-.2, -.13, Z + .02), (-.19, -.22, Z + .0), (-.12, -.26, Z - .02), (-.06, -.22, Z - .02)], .018, "goma", 10)
    o = E("culata"); rieles(o, 0, Z, .24, 1.25, .017, .026); bobinas(o, 0, Z, .27, .95, .052, 9)
    for k in range(4): a = math.pi * (k + .5) / 2; o.tubo([(math.cos(a) * .054, .26, Z + math.sin(a) * .054), (math.cos(a) * .054, .97, Z + math.sin(a) * .054)], .009, "ceramica", 8)
    piel(o, [(.94, 0, Z, .06, .062), (.95, 0, Z, .068, .07), (1.0, 0, Z, .062, .066), (1.01, 0, Z, .05, .054)], "azul", 28, 4.5, "y")


def fcu_obus(E):
    o = E("base"); plato(o, 1.5, .1, "ceramica2", "azul2", 48, 12); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); [o.torno((0, 0, .112), [(r, 0), (r + .07, 0), (r + .07, .006), (r, .006)], "azul", "z", 48, cerrado=True) for r in (1.1, 1.22)]
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            piel(o, [(-2.25, 0, .2, .06, .07), (-2.1, 0, .24, .08, .085), (-1.1, 0, .44, .088, .11), (-.1, 0, .62, .1, .13), (.15, 0, .64, .09, .11)], "ceramica", 24, 4.5, "y"); [cascara(o, [(y, 0, .62 + (y + .1) * .185, .098 + y * .006, .126 + y * .02), (y + .07, 0, .633 + (y + .1) * .185, .099 + y * .006, .127 + y * .02)], "azul", 0, 359.9, .006, 26, 4.5, "y") for y in (-.5, -.62, -1.6, -1.72)]
            prisma(o, [(-2.45, -.02), (-2.2, .02), (-2.12, .3), (-2.26, .34)], .34, "acero", .01); o.caja((0, -2.12, .4), (.2, .04, .04), "naranja", b=.01); o.caja((0, -2.12, .35), (.03, .03, .1), "grafito", b=.006)
        rueda(o, s * .96, .1, .62, .58, .24, "goma", "azul2", 0, s); o.cil((s * .96, .1, .62), .45, .13, "azul2", "x", 32); o.torno((s * (.96 + .06), .1, .62), [(.45, 0), (.43, s * .03), (.3, s * .05), (.2, s * .04), (.16, s * .08), (.0005, s * .085)], "ceramica", "x", 36, tapas=False); [o.cil((s * 1.062, .1 + math.cos(a) * .33, .62 + math.sin(a) * .33), .05, .02, "azul", "x", 18, b=.004) for a in (math.pi * i / 4 for i in range(8))]; o.caja((s * .6, .1, .68), (.5, .16, .14), "azul2", b=.03)
        prisma(o, [(-.3, .62), (.42, .62), (.38, 1.12), (.24, Z + .12), (.02, Z + .14), (-.16, 1.14)], .09, "ceramica", .02, s * .32); prisma(o, [(-.14, .76), (.28, .76), (.25, 1.08), (.12, 1.2), (.0, 1.1)], .01, "azul", .004, s * .367); o.cil((s * .4, Y, Z), .1, .09, "azul", "x", 28, b=.02); o.cil((s * .449, Y, Z), .035, .008, "luz", "x", 18)
    o.caja((0, .05, .6), (.62, .7, .16), "azul2", b=.05); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.06)
    f = pantalla(o, .25, .86, .74, 1.96, .6, 13, .45, .038, .22, .66, "407")
    for s in (1, -1): hoja(o, [(0, .82, .62), (s * .27, .64, .6), (s * .27, .56, 1.0), (0, .66, 1.02)], "azul", .035, .012); o.tubo([(s * .4, .1, 1.05), f(s, .5, 1.24, -.04)], .022, "plata", 8); o.tubo([(s * .4, .06, 1.24), f(s, .56, 1.7, -.04)], .02, "plata", 8)
    volante(o, (-.46, -.16, 1.12), .15, m="acero"); volante(o, (.46, -.16, 1.02), .12, m="acero"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); tablero(o, (.56, -.1, 1.5), .22, .16); o.tubo([(.56, -.08, 1.42), (.42, .0, 1.24)], .016, "grafito", 8); [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "plata", "azul", eje="z") for i in range(4)]
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); C = [(-.42, 0, Z, .16, .18), (-.38, 0, Z, .19, .21), (.4, 0, Z, .19, .21), (.72, 0, Z, .16, .18), (.78, 0, Z, .13, .15)]; piel(o, C, "ceramica", 40, 4.5, "y"); [cascara(o, [(y, 0, Z, .19, .21), (y + .05, 0, Z, .19, .21)], "azul", 0, 359.9, .006, 42, 4.5, "y") for y in (.22, .31)]; [o.caja((s * .192, -.2 + i * .07, Z - .06), (.012, .04, .05), "luz" if i < 3 else "grafito", b=.004) for i in range(4) for s in (1, -1)]
    for s in (1, -1): o.cil((s * .07, .62, Z + .245), .045, 1.3, "acero", "y", 20, b=.01); [o.caja((s * .07, y, Z + .245), (.12, .06, .12), "azul2", b=.02) for y in (.02, .6, 1.2)]
    o.caja((0, .2, Z + .2), (.2, .4, .05), "azul2", b=.012); [o.tubo([(s * .15, -.3, Z - .16), (s * .22, .1, Z - .26), (s * .16, .6, Z - .2), (s * .1, .95, Z - .1)], .024, "goma", 10) for s in (1, -1)]
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "acero", b=.03); o.caja((0, -.6, Z), (.2, .14, .24), "grafito", b=.02); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.cil((.265, -.605, Z + .235), .026, .07, "naranja", "z", 14, b=.008)
    rieles(o, 0, Z, .3, 3.05, .055, .075); bobinas(o, 0, Z, .84, 2.3, .15, 9); [o.torno((0, y, Z), [(.12, -.05), (.168, -.045), (.172, 0), (.168, .045), (.12, .05)], "azul", "y", 32) for y in (.82, 2.36)]
    for k in range(4): a = math.pi * (k + .5) / 2; o.tubo([(math.cos(a) * .155, .84, Z + math.sin(a) * .155), (math.cos(a) * .155, 2.36, Z + math.sin(a) * .155)], .022, "ceramica", 10)


def fcu_aa(E):
    o = E("base"); [pie(o, a, .3, .34, 1.4, .08) for a in (45, 135, 225, 315)]; o.torno((0, 0, .1), [(.4, -.1), (.46, 0), (.46, .16), (.38, .26), (.38, .34)], "ceramica", "z", 36); [cascara(o, [(z, 0, 0, .461, .461), (z + .04, 0, 0, .461, .461)], "azul", 0, 359.9, .006, 42, 2.) for z in (.12, .19)]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "ceramica", 34, 4.); [cascara(o, [(z, 0, 0, .481, .361), (z + .03, 0, 0, .478, .358)], "azul", 0, 359.9, .005, 38, 4.) for z in (.59, .64)]
    for s in (1, -1):
        prisma(o, [(-.3, .7), (.3, .7), (.2, 1.3), (.1, Z + .14), (-.1, Z + .14), (-.2, 1.3)], .09, "ceramica", .02, s * .4); prisma(o, [(-.2, .8), (.2, .8), (.13, 1.22), (-.13, 1.22)], .01, "azul", .004, s * .447); o.cil((s * .47, Y, Z), .11, .08, "azul", "x", 28, b=.02); o.cil((s * .513, Y, Z), .04, .008, "luz", "x", 18)
        [o.tubo([(s * .44, .1, z), (s * .66, .33, z + .08)], .02, "plata", 8) for z in (1.0, 1.3)]; o.caja((s * .62, -.12, .86), (.28, .4, .28), "azul", b=.05); o.caja((s * .62, -.12, .92), (.286, .406, .03), "ceramica", b=.008); [o.caja((s * .765, -.24 + i * .06, .82), (.008, .035, .07), "luz" if i < 3 else "grafito", b=.003) for i in range(5)]; o.tubo([(s * .6, .05, .98), (s * .56, .1, 1.2), (s * .46, .04, 1.32)], .03, "goma", 10)
    f = pantalla(o, .5, .94, .8, 1.78, .42, 10, .6, .028, .2, .64, "88"); o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "plata", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "goma", 24, 2.8); cascara(o, [(.86, 0, -.95, .2, .18), (1.14, 0, -.97, .2, .2)], "ceramica", 205, 335, .03, 14, 2.6); tablero(o, (0, -.4, 1.14), .26, .16)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006); manija(o, s * .22, -.6, 1.12, .13, "goma"); o.tubo([(s * .22, -.58, 1.1), (s * .3, -.2, 1.0)], .018, "plata", 8)
    o = E("canon"); o.cil((0, Y, Z), .06, .88, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "azul2", b=.025)
    for s in (1, -1):
        x = s * .24; C = [(-.46, x, Z, .078, .098), (-.42, x, Z, .1, .12), (.28, x, Z, .1, .12), (.4, x, Z, .078, .09)]; piel(o, C, "ceramica", 34, 4.5, "y"); [cascara(o, [(y, x, Z, .1, .12), (y + .035, x, Z, .1, .12)], "azul", 0, 359.9, .004, 36, 4.5, "y") for y in (.12, .18)]; o.caja((x, -.18, Z + .17), (.13, .36, .12), "azul", b=.03); [o.caja((x + s * .067, -.3 + i * .06, Z + .17), (.006, .035, .05), "luz", b=.002) for i in range(5)]
    o.tubo([(0, .1, Z + .04), (0, .1, Z + .32)], .012, "grafito", 8); o.caja((0, .1, Z + .44), (.3, .024, .24), "grafito", b=.02); o.caja((0, .1005, Z + .44), (.26, .028, .2), "visor", b=.006); [tor(o, (0, .084, Z + .43), R, .003, "luz", "y", 28, 5) for R in (.075, .03)]
    o = E("culata")
    for s in (1, -1):
        x = s * .24; rieles(o, x, Z, .36, 2.2, .024, .036); bobinas(o, x, Z, .44, 1.5, .066, 12); [o.torno((x, y, Z), [(.05, -.03), (.076, -.026), (.078, 0), (.076, .026), (.05, .03)], "azul", "y", 26) for y in (.42, 1.53)]
        for k in range(4): a = math.pi * (k + .5) / 2; o.tubo([(x + math.cos(a) * .07, .42, Z + math.sin(a) * .07), (x + math.cos(a) * .07, 1.53, Z + math.sin(a) * .07)], .011, "ceramica", 8)


def construir(): return armar("FCU", dict(mg=fcu_mg, obus=fcu_obus, aa=fcu_aa))
