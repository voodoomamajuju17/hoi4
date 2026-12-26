"""Armas fijas de APF: hierro color arena que cualquier taller de aldea puede arreglar. Escudos de cuero en punta con nervio de madera,
chapas pintadas con las tres olas de la Federación y paños de kente, tambores por cajas de munición, paneles solares y sogas. Mismos
huesos que fijas.py; los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from apf_federados import MATS as MATS0, kente, acacia, paneles, djembe, rollo
from nas_yanakuna import caja, torno, disco, en_plano
from efe_infantes import suave
from armas import prisma
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, cinta, hoja
from fijas_shd import brida

EJE = dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["arena"] = dict(c=(186, 134, 64), c2=(150, 100, 46), cm=.2, cu=.52, cb=.03, r=.56, me=.08, g=.7, s=1., ba=.25, pan=1., pl=.4, fi=(126, 110, 88)); MATS["tierra"] = dict(c=(126, 52, 34), c2=(106, 43, 29), cm=.3, cu=.5, cb=.06, r=.58, me=.08, g=.6, s=.95, ba=.2, pan=1., pl=.35, fi=(160, 118, 94))
MATS["gris"] = dict(c=(76, 73, 66), c2=(64, 62, 56), cm=.4, cu=.5, cb=.15, r=.52, me=.4, g=.6, s=.9, ba=.25, pan=1., pl=.35, fi=(140, 132, 116)); MATS["goma"].update(ba=.8); MATS["madera"].update(ba=.12)


def tres(o, q, n=8, d=.001, y0=.2, y1=.8, a=.05, fase=0.):
    """Las tres olas de la bandera sobre un rectángulo q(u, v, d): verde abajo, oro, rojo arriba, filete negro."""
    f = lambda u: a * math.sin(u * 6.5 + fase); h = (y1 - y0) / 3; U = np.linspace(0, 1, n + 1); B = lambda c, e, m, k: [o.malla([q(p, c + f(p), d + k), q(r, c + f(r), d + k), q(r, e + f(r), d + k), q(p, e + f(p), d + k)], [(0, 1, 2, 3)], m) for p, r in zip(U, U[1:])]
    B(y0 - .035, y1 + .035, "k_negro", 0); [B(y0 + h * i, y0 + h * (i + 1), m, .0008) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]


def lado(s, F):
    """Pasa u de afuera hacia adentro o al revés para que el dibujo quede mirando al frente en los dos costados."""
    return (lambda u, v, d: F(s, 1 - u, v, d)) if s > 0 else (lambda u, v, d: F(s, u, v, d))


def adarga(o, x0, x1, z0, z1, y, abre=.4, g=.02):
    """Dos escudos de cuero en punta, uno por lado, con nervio de madera y faja de kente. Devuelve su cara."""
    zc, H = (z0 + z1) / 2, (z1 - z0) / 2; w = lambda k: math.sqrt(max(.0, 1 - abs(2 * k - 1) ** 2.2)) * .92 + .08
    f = lambda s, u, k, d=0.: V([s * ((x0 + x1) / 2 + (u - .5) * (x1 - x0) * w(k)), y - abre * (u - .5) * (x1 - x0) * w(k) - .3 * abs(u - .5) ** 2 * (x1 - x0) - (k - .5) * H * .22 + d, zc + (2 * k - 1) * H]); K = np.linspace(0, 1, 10); U = np.linspace(0, 1, 5)
    for s in (1, -1):
        for a, b in zip(K, K[1:]):
            for p, q in zip(U, U[1:]): hoja(o, [f(s, p, a), f(s, q, a), f(s, q, b), f(s, p, b)], "tierra" if .3 < (a + b) / 2 < .7 else "cuero", g, .002)
        o.tubo([f(s, 0, k) for k in K] + [f(s, 1, k) for k in K[::-1]] + [f(s, 0, 0)], g * .62, "correa", 7); o.tubo([f(s, .5, k, g * .8) for k in np.linspace(-.05, 1.05, 12)], g * .62, "madera", 8)
        for a, b in ((.33, .42), (.58, .67)): F = lado(s, lambda s, u, v, d: f(s, .03 + .94 * u, a + (b - a) * v, g * .5 + .001 + d)); [kente(o, lambda u, v, d, i=i, F=F: F((i + u) / 2, v, d), 4, .0006, .0004) for i in (0, 1)]
        for k in (.18, .26, .74, .82): [o.tubo([f(s, .5 + e * .06, k, g * .7), f(s, .5 + e * .3, k + (.03 if k < .5 else -.03), g * .7)], g * .22, "mimbre", 5) for e in (1, -1)]
        q = f(s, .5, .5, g * 1.3); torno(o, q, [(.074, -.012), (.076, .0), (.066, .012), (.0005, .015)], "bronce", "y", 26); acacia(o, disco(q + V([0, .0155, 0]), (-1, 0, 0), (0, 0, 1), .053), .0004, .0006)
    return f


def chapa(o, x0, x1, z0, z1, y, abre=.45, inclina=.12, g=.026):
    """Escudo de tres chapas plegadas por lado con la pintura de la aldea. Devuelve su cara f(s, u, k, d)."""
    f = lambda s, u, k, d=0.: V([s * (x0 + (x1 - x0) * u * (1 - .12 * k * u)), y - abre * max(0., u - .35) * (x1 - x0) - inclina * k + .05 * min(k, .3) + d, z0 + (z1 - z0) * k * (1 - .1 * u * u)]); U = (0., .35, .7, 1.); K = (0., .3, .72, 1.)
    for s in (1, -1):
        for i in range(3):
            for j in range(3): hoja(o, [f(s, U[i], K[j]), f(s, U[i + 1], K[j]), f(s, U[i + 1], K[j + 1]), f(s, U[i], K[j + 1])], "arena" if j else "gris", g, .003)
        for i in range(3): F = lado(s, lambda s, u, v, d, i=i: f(s, U[i] + (U[i + 1] - U[i]) * (.03 + .94 * u), .34 + .34 * v, g * .5 + .001 + d)); (kente(o, F, 3, .001, .0006, True) if i == 1 else tres(o, F, 6, .001, .12, .88, .04, i))
        for k in (0., .3, .72, 1.): o.tubo([f(s, u, k, g * .5 if 0 < k < 1 else 0) for u in U], g * (.6 if k in (0., 1.) else .3), "gris", 7)
        o.tubo([f(s, 1, k) for k in K], g * .6, "gris", 7); [o.bulon(f(s, u, k, g * .5), (0, 1, 0), "acero", g * .42, g * .3) for u in (.08, .27, .43, .62, .78, .93) for k in (.27, .77, .95)]
        for u in (.15, .75): o.tubo([f(s, u, k, -g) for k in K], g * .6, "gris", 7)
    return f


def panel(o, c, w, h, ang, n=5):
    """Panel solar sobre un pie, inclinado hacia arriba."""
    o.mover(mat(rot("x", ang), c)); o.caja((0, 0, 0), (w + .03, .022, h + .03), "madera", b=.006); paneles(o, en_plano((0, -.0115, 0), (1, 0, 0), (0, 0, 1), w, h), n, 3, .0004); o.volver()


def apf_mg(E):
    o = E("base"); o.torno((0, 0, 0), [(.26, -.05), (.26, .05), (.2, .09), (.12, .12), (.1, .3), (.095, .5), (.13, .58), (.15, .9)], "arena", "z", 28); [tor(o, (0, 0, z), r, .012, "gris", "z", 28, 8) for z, r in ((.58, .135), (.86, .152))]
    for a in (90, 210, 330): pata(o, a, (.12, .56), (.82, .1), .1, "arena", (.22, .22, .06), "gris"); o.mover(mat(giro(a))); kente(o, lambda u, v, d: V([.28 + .3 * u, .0, 0]) + V([0, (.5 - v) * -.07, .45 - .2 * u + .055 + d]), 5, .004, .0008); o.volver()
    for i in range(8): tor(o, (0, 0, .3 + i * .022), .1 - .0004 * i, .0115, "mimbre", "z", 24, 7)
    for i, m in enumerate(("k_verde", "k_oro", "k_rojo")): o.cil((0, 0, .66 + i * .045), .147, .045, m, "z", 28, b=.002)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.15, 0), (.16, .03), (.13, .06), (.1, .08)], "grafito", "z", 26); o.caja((0, 0, .985), (.32, .22, .05), "gris", b=.014)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.08), (.1, 1.22), (.06, 1.27), (-.0, 1.27), (-.06, 1.22), (-.11, 1.08)], .036, "arena", .01, s * .15); o.cil((s * .176, Y, Z), .054, .03, "bronce", "x", 24, b=.01); [o.bulon((s * .191, Y + math.cos(a) * .038, Z + math.sin(a) * .038), (s, 0, 0), "acero", .008, .005) for a in (math.pi * k / 3 for k in range(6))]
    f = adarga(o, .12, .62, .62, 1.72, .44, .5)
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .5, k, -.03)], .014, "grafito", 8) for z0, k in ((1.02, .36), (1.2, .64))]
    o.caja((0, .42, .86), (.26, .034, .16), "arena", b=.014); kente(o, en_plano((0, .4372, .86), (-1, 0, 0), (0, 0, 1), .23, .09), 5, .0006, .0005); o.tubo([(-.15, .43, .84), (-.3, .42, .84)], .012, "gris", 7); o.tubo([(.15, .43, .84), (.3, .42, .84)], .012, "gris", 7); volante(o, (.215, -.02, 1.02), .05, "x", "madera", .006, 5)
    o = E("canon"); piel(o, [(-.42, 0, Z, .058, .07), (-.4, 0, Z, .074, .086), (-.05, 0, Z, .08, .092), (.16, 0, Z, .08, .092), (.22, 0, Z, .062, .07)], "grafito", 26, 3.8, "y"); o.cil((0, Y, Z), .045, .31, "bronce", "x", 18); [cascara(o, [(y - .008, 0, Z, .079, .091), (y + .008, 0, Z, .079, .091)], "bronce", 0, 359.9, .004, 28, 3.8, "y", .001) for y in (-.35, .15)]
    for s in (1, -1): kente(o, en_plano((s * .0805, -.16, Z + .012), (0, s, 0), (0, 0, 1), .3, .075), 5, .0012, .0006)
    o.caja((0, -.12, Z + .096), (.08, .26, .014), "bronce", b=.004); paneles(o, en_plano((0, -.12, Z + .1035), (0, 1, 0), (-1, 0, 0), .24, .066), 7, 2)
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "grafito", 8); tor(o, (0, .12, Z + .23), .058, .005, "bronce", "y", 28); [o.tubo([V((0, .12, Z + .23)) + d * .012, V((0, .12, Z + .23)) + d * .058], .0022, "grafito", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno((0, .12, Z + .23), [(.0005, -.002), (.005, 0), (.0005, .002)], "luz", "y", 10)
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "acero", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "gris", b=.016)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "acero", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "madera")
    o.caja((0, -.49, Z), (.05, .03, .035), "tierra", b=.008)
    djembe(o, (-.215, .0, Z - .08), .105, .3); o.tubo([(-.08, -.02, Z - .07), (-.17, -.02, Z - .09)], .014, "grafito", 8); cinta(o, [(-.2, .02, Z + .075), (-.17, .03, Z + .12), (-.12, .04, Z + .1), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); o.torno((0, 0, Z), [(.044, .22), (.058, .24), (.06, .28), (.056, .92), (.05, .94), (.026, .95)], "grafito", "y", 28); [caja(o, (math.cos(a) * .0585, .33 + i * .062, Z + math.sin(a) * .0585), (.008, .04, .018), "negro", b=.003, r=rot("y", -math.degrees(a))) for i in range(6) for a in (math.pi * (k + .5) / 4 for k in range(8))]; [brida(o, y, Z, .05, .076, .02, 8, 0, "bronce") for y in (.262, .925)]
    [o.cil((0, .73 + i * .05, Z), .0605, .05, m, "y", 28, b=.002) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]; cano(o, .95, [(.026, 0), (.026, .06), (.019, .08), (.018, .2)], "acero", 20, 0, Z); torno(o, (0, 1.13, Z), [(.018, -.02), (.034, -.01), (.034, .03), (.04, .06), (.052, .1), (.048, .112), (.014, .112), (.012, .05)], "bronce", "y", 24); o.cil((0, 1.215, Z), .013, .004, "negro", "y", 16); [o.caja((s * .032, 1.13 + i * .018, Z), (.01, .009, .036), "negro", b=.002) for i in range(3) for s in (1, -1)]


def apf_obus(E):
    o = E("base"); plato(o, 1.5, .1, "tierra", "gris", 48, 12); o.torno((0, 0, .1), [(1.2, -.02), (1.2, .04), (1.14, .06), (1.06, .06), (1.04, .02)], "arena", "z", 48, cerrado=True); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); acacia(o, disco((0, -.77, .112), (1, 0, 0), (0, 1, 0), .2), .001, .0012)
    kente(o, lambda u, v, d: V([math.cos(2 * math.pi * u) * (1.4 - .14 * v), math.sin(2 * math.pi * u) * (1.4 - .14 * v), .1005 + d]), 44, .002, .001)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            z = lambda y: .62 + (y + .1) * .2; L = [(-2.25, 0, .2, .07, .07), (-2.1, 0, .24, .085, .085), (-1.1, 0, .44, .09, .11), (-.1, 0, .62, .1, .13), (.15, 0, .64, .09, .11)]; piel(o, L, "arena", 24, 5., "y")
            for y in (-.45, -1.1, -1.75): piel(o, [(y - .05, 0, z(y) - .01, .104, .122 + y * .01), (y + .05, 0, z(y) + .01, .104, .126 + y * .01)], "gris", 24, 5., "y"); [o.bulon((k * .105, y, z(y) + q), (k, 0, 0), "acero", .016, .01) for k in (1, -1) for q in (.05, -.05)]
            for k in (1, -1): [kente(o, lambda u, v, d, y0=y0, y1=y1, k=k: V([k * (.0985 + d), y0 + (y1 - y0) * (u if k > 0 else 1 - u), z(y0 + (y1 - y0) * (u if k > 0 else 1 - u)) + (v - .5) * .13]), 5, .001, .001) for y0, y1 in ((-1.02, -.53), (-1.67, -1.18))]
            o.caja((0, -2.2, .02), (.34, .16, .12), "gris", b=.03); hoja(o, [(-.2, -2.3, -.1), (.2, -2.3, -.1), (.2, -2.24, .26), (-.2, -2.24, .26)], "acero", .03, .01); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "madera", 8)
            for i in range(7): tor(o, (0, -1.88 - i * .024, z(-1.88 - i * .024)), .1, .013, "mimbre", "y", 20, 6)
        rueda(o, s * .96, .1, .62, .58, .22, "goma", "gris", 0, s); o.cil((s * .96, .1, .62), .45, .1, "tierra", "x", 32); torno(o, (s * 1.01, .1, .62), [(.45, 0), (.44, s * .025), (.3, s * .05), (.17, s * .08), (.0005, s * .09)], "arena", "x", 32)
        kente(o, lambda u, v, d, s=s: V([s * (1.0365 + .023 * (1 - v) + d), .1 + math.cos(-s * 2 * math.pi * u) * (.42 - .1 * (1 - v)) * -1, .62 + math.sin(-s * 2 * math.pi * u) * (.42 - .1 * (1 - v))]), 22, .004, .001); acacia(o, disco((s * 1.0985, .1, .62), (0, s, 0), (0, 0, 1), .11), .002, .001); [o.bulon((s * 1.076, .1 + math.cos(a) * .225, .62 + math.sin(a) * .225), (s, 0, 0), "acero", .02, .014) for a in (math.pi * k / 4 for k in range(8))]
        o.caja((s * .6, .1, .68), (.5, .16, .14), "gris", b=.04); prisma(o, [(-.32, .62), (.44, .62), (.42, .98), (.3, 1.2), (.24, Z + .13), (.1, Z + .19), (-.04, Z + .13), (-.12, 1.18), (-.24, .98)], .09, "arena", .02, s * .32); kente(o, en_plano((s * .3655, .07, .82), (0, s, 0), (0, 0, 1), .48, .16), 6, .001, .001, True); o.cil((s * .4, Y, Z), .11, .09, "bronce", "x", 32, b=.02); [o.bulon((s * .445, Y + math.cos(a) * .08, Z + math.sin(a) * .08), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
    o.caja((0, .05, .6), (.62, .7, .16), "gris", b=.05); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05); f = chapa(o, .28, 1.02, .66, 1.94, .7, .5, .2, .034)
    for s in (1, -1): hoja(o, [(0, .92, .7), (s * .32, .72, .64), (s * .32, .68, 1.0), (0, .76, 1.02)], "arena", .04, .012); o.tubo([(s * .4, .1, 1.05), f(s, .4, .3, -.055)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .46, .78, -.055)], .02, "grafito", 8); q = f(s, .175, .86, .026); acacia(o, disco(q, (-1, 0, 0), (0, 0, 1), .075), .002, .001)
    kente(o, lambda u, v, d: V([.2 - .4 * u, (.92 - abs(.2 - .4 * u) * .625) * (1 - v) + (.76 - abs(.2 - .4 * u) * .25) * v + .022 + d, .74 + .22 * v]) , 6, .002, .001)
    volante(o, (-.46, -.16, 1.12), .17, "x", "madera", .016, 5); volante(o, (.46, -.16, 1.02), .13, "x", "madera", .014, 5); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); o.tubo([(.44, -.16, 1.02), (.33, -.1, 1.04)], .02, "grafito", 8); o.caja((.56, -.06, 1.46), (.1, .16, .12), "gris", b=.02); o.torno((.56, -.16, 1.48), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "bronce", "y", 18); o.cil((.56, -.165, 1.48), .026, .01, "vidrio", "y", 16)
    [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "laton", "tierra", eje="z") for i in range(4)]; djembe(o, (.74, -1.18, .4), .15, .56); rollo(o, (0, -.46, .82), .5, .09); panel(o, (-.68, -.3, .9), .3, .26, -35)
    o.tubo([(-.68, -.28, .88), (-.5, .0, .7)], .016, "grafito", 7)
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); piel(o, [(-.42, 0, Z, .165, .185), (-.37, 0, Z, .195, .215), (.5, 0, Z, .195, .215), (.72, 0, Z, .165, .185), (.78, 0, Z, .14, .16)], "arena", 30, 4.4, "y"); [cascara(o, [(y - .014, 0, Z, .194, .214), (y + .014, 0, Z, .194, .214)], "bronce", 0, 359.9, .008, 34, 4.4, "y", .002) for y in (-.34, .47)]
    for s in (1, -1): tres(o, lambda u, v, d, s=s: V([s * (.1965 + d), -.3 + .74 * (u if s > 0 else 1 - u), Z - .16 + .32 * v]), 10, .001, .2, .8, .07); o.torno((s * .075, 0, Z + .26), [(.03, -.02), (.056, -.0), (.056, 1.2), (.03, 1.23)], "gris", "y", 22); o.cil((s * .075, 1.32, Z + .26), .034, .3, "acero", "y", 18); [brida(o, y, Z + .26, .05, .072, .03, 8, s * .075, "bronce") for y in (.02, 1.17)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "gris", b=.016)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "gris", b=.04); o.caja((0, -.6, Z), (.2, .14, .24), "acero", b=.02); volante(o, (0, -.7, Z), .1, "y", "madera", .012, 5); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "madera", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.102, 1.9), (.094, 2.3)], "arena", 32, 0, Z); [brida(o, y, Z, .1, .15, .034, 10, 0, "bronce") for y in (.98, 1.72)]
    for y0, r0, r1, rm in ((1.04, .1125, .1105, False), (1.4, .1095, .108, True)): kente(o, lambda u, v, d, y0=y0, r0=r0, r1=r1: V([math.cos(-2 * math.pi * u) * (r0 + (r1 - r0) * v + d), y0 + .26 * v, Z + math.sin(-2 * math.pi * u) * (r0 + (r1 - r0) * v + d)]), 11, .003, .001, rm)
    [o.cil((0, 1.86 + i * .09, Z), .1075 - .001 * i, .09, m, "y", 30, b=.003) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]
    torno(o, (0, 0, Z), [(.098, 2.36), (.135, 2.39), (.135, 2.62), (.15, 2.76), (.19, 2.92), (.18, 2.98), (.1, 2.98), (.09, 2.8)], "bronce", "y", 32); o.cil((0, 2.9, Z), .1, .01, "negro", "y", 24); tor(o, (0, 2.95, Z), .185, .012, "oro", "y", 34, 8)
    [caja(o, (math.cos(a) * .136, 2.45 + i * .075, Z + math.sin(a) * .136), (.03, .04, .055), "negro", b=.01, r=rot("y", -math.degrees(a))) for i in range(3) for a in (math.pi * (k + .5) / 4 for k in range(8))]


def apf_aa(E):
    o = E("base"); o.torno((0, 0, 0), [(.72, -.08), (.72, .06), (.66, .11), (.5, .13)], "tierra", "z", 40)
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.36, .12), .17, "arena", (.32, .32, .07), "gris"); o.mover(mat(giro(a))); kente(o, lambda u, v, d: V([.62 + .46 * u, (v - .5) * .12, .393 - .17 * ((.62 + .46 * u) - .3) / 1.06 * 1. + d]), 5, .004, .001); o.volver()
    o.torno((0, 0, .1), [(.46, 0), (.48, .06), (.42, .18), (.38, .24), (.38, .34)], "arena", "z", 36); [tor(o, (0, 0, z), r, .014, "bronce", "z", 40, 8) for z, r in ((.17, .482), (.42, .384))]; kente(o, lambda u, v, d: V([math.cos(2 * math.pi * u) * (.3805 + d), math.sin(2 * math.pi * u) * (.3805 + d), .345 + .065 * v]), 26, .001, .001)
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "arena", 28, 4.4)
    for s in (1, -1):
        prisma(o, [(-.32, .7), (.32, .7), (.28, 1.0), (.18, 1.26), (.14, Z + .1), (.07, Z + .16), (-.07, Z + .16), (-.14, Z + .1), (-.18, 1.26), (-.28, 1.0)], .09, "arena", .018, s * .42); kente(o, en_plano((s * .4655, 0, .8), (0, s, 0), (0, 0, 1), .48, .13), 6, .001, .001, True); acacia(o, disco((s * .4655, 0, 1.04), (0, s, 0), (0, 0, 1), .11), .001, .001); o.cil((s * .49, Y, Z), .115, .08, "bronce", "x", 32, b=.02); [o.bulon((s * .53, Y + math.cos(a) * .085, Z + math.sin(a) * .085), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "grafito", 8) for z in (1.0, 1.3)]; W = [(.72, s * .66, -.12, .13, .19), (.84, s * .66, -.12, .15, .21), (.95, s * .66, -.12, .155, .215)]; piel(o, W, "mimbre", 28, 3.4); [cascara(o, [(z - .014, *W[1][1:3], .144 + .012 * (z - .72) / .2, .204 + .012 * (z - .72) / .2), (z + .014, *W[1][1:3], .144 + .012 * (z - .72) / .2, .204 + .012 * (z - .72) / .2)], m, 0, 359.9, .008, 28, 3.4, "z", .003) for z, m in ((.74, "mimbre"), (.775, "tierra"), (.81, "mimbre"), (.845, "turq"), (.88, "mimbre"), (.925, "cuero"))]; [vaina(o, (s * .66 - .1 + .067 * i, -.12, .95), .028, .3, "laton", "tierra", eje="z") for i in range(4)]
    f = chapa(o, .52, 1.06, .74, 1.76, .46, .55, .16, .028)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "cuero", 24, 2.6); G = [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)]; cascara(o, G, "madera", 205, 335, .03, 14, 2.4); [o.tubo([(math.cos(math.radians(a)) * .205, -.96 + math.sin(math.radians(a)) * .205, 1.13) for a in np.linspace(205, 335, 12)], .02, "correa", 7)]
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006)
    volante(o, (.2, -.6, 1.12), .11, "y", "madera", .012, 5); volante(o, (-.2, -.6, 1.12), .11, "y", "madera", .012, 5); [o.tubo([(s * .2, -.58, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8) for s in (1, -1)]; panel(o, (.0, -.4, .86), .36, .2, -40)
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "gris", b=.03)
    for s in (1, -1):
        x = s * .24; piel(o, [(-.46, x, Z, .08, .155), (-.41, x, Z, .1, .185), (.28, x, Z, .1, .185), (.4, x, Z, .08, .165)], "arena", 26, 4.6, "y"); [cascara(o, [(y - .012, x, Z, .1, .185), (y + .012, x, Z, .1, .185)], "bronce", 0, 359.9, .006, 30, 4.6, "y", .001) for y in (-.37, .24)]; tres(o, lambda u, v, d, s=s, x=x: V([x + s * (.1015 + d), -.34 + .56 * (u if s > 0 else 1 - u), Z - .13 + .26 * v]), 9, .001, .2, .8, .06)
        o.caja((x, -.12, Z + .22), (.1, .24, .1), "grafito", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "laton", "tierra") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "gris", b=.004) for q in (1, -1)]
    c = V((0, .1, Z + .43)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .13])], .012, "grafito", 8); [tor(o, c, R, .005, m, "y", 30) for R, m in ((.13, "bronce"), (.075, "grafito"))]; [o.tubo([c + d * .02, c + d * .13], .003, "grafito", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno(c, [(.0005, -.004), (.009, 0), (.0005, .004)], "luz", "y", 12); o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "acero", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); o.torno((x, .42, z), [(.044, 0), (.054, .02), (.05, .5), (.04, .52)], "grafito", "y", 20); [caja(o, (x + math.cos(a) * .0525, .49 + i * .075, z + math.sin(a) * .0525), (.008, .05, .016), "negro", b=.003, r=rot("y", -math.degrees(a))) for i in range(5) for a in (math.pi * (q + .5) / 3 for q in range(6))]; [o.cil((x, 1.02 + i * .06, z), .0375, .06, m, "y", 20, b=.002) for i, m in enumerate(("k_verde", "k_oro", "k_rojo"))]
            torno(o, (x, 1.88, z), [(.03, 0), (.042, .02), (.044, .1), (.05, .15), (.062, .19), (.056, .21), (.028, .21), (.026, .08)], "bronce", "y", 20); [o.caja((x + q * .042, 1.92 + i * .03, z), (.012, .014, .04), "negro", b=.002) for i in range(3) for q in (1, -1)]
        for y in (.98, 1.5): o.caja((s * .24, y, Z), (.05, .05, .26), "gris", b=.012)


def construir(): return armar("APF", dict(mg=apf_mg, obus=apf_obus, aa=apf_aa))
