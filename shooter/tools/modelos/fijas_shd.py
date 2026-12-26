"""Armas fijas del SHD: ametralladora de camisa de agua, obús de compuerta y antiaéreo cuádruple. Laca jade sobre bastidor gris, escudos
de lamas curvas como el paramento de una represa, tanques con visor de nivel, volantes de válvula naranja y mangueras. Mismos huesos
que fijas.py; los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from efe_infantes import suave
from shd_caudales import MATS as MATS0, caja, torno, presa, rombo, disco, visor_nivel, manguera, tanque, escama
from armas import prisma, octo
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, caja_municion, cinta, hoja

EJE = dict(mg=(1.18, .06), obus=(1.36, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["jade"].update(ba=.2, pan=1., pl=.4, r=.32, c=(38, 92, 75)); MATS["jade2"].update(ba=.15); MATS["marfil"].update(ba=.25, pan=1., pl=.35, c=(174, 182, 170), c2=(158, 167, 154)); MATS["gris"].update(ba=.25, pan=1., pl=.35); MATS["goma"].update(ba=.8)


def paramento(o, x0, x1, z0, z1, y, n=5, inclina=9., comba=.6, g=.024, mats=("jade",), lados=(1, -1), panza=.05):
    """Escudo de lamas horizontales curvas: cada una hace panza y monta sobre la de abajo. Devuelve su cara."""
    t = math.tan(math.radians(inclina)); H = (z1 - z0) / n; xm = x0 + (x1 - x0) * .3; f = lambda s, x, z, d=0.: V([s * x, y - comba * max(0., x - xm) ** 1.6 - (z - z0) * t + d, z])
    for s in lados:
        for i in range(n):
            a, b = z0 + i * H, z0 + (i + 1) * H + H * .16 * (i < n - 1); e = abs(i - (n - 1) / 2) / n; X = np.linspace(x0, x1 - (x1 - x0) * .22 * e * e * 4, 6); K = ((0., .3), (.3, .75), (.75, 1.)); D = lambda k: panza * math.sin(math.pi * (k * .8 + .12)) * .6 + panza * .35 * (1 - k); m = mats[i % len(mats)]
            for u, v in zip(X, X[1:]):
                for p, q in K: hoja(o, [f(s, u, a + (b - a) * p, D(p)), f(s, v, a + (b - a) * p, D(p)), f(s, v, a + (b - a) * q, D(q)), f(s, u, a + (b - a) * q, D(q))], m, g, .002)
            o.tubo([f(s, u, a, D(0) + g * .4) for u in X], g * .22, "laton", 6); o.tubo([f(s, X[-1], a + (b - a) * k, D(k)) for k in (0, .3, .75, 1)], g * .62, "gris", 7)
        o.tubo([f(s, x0, z0, -.03), f(s, x0, z1, -.03)], .018, "gris", 8); o.tubo([f(s, x0 + (x1 - x0) * .6, z0, -.034), f(s, x0 + (x1 - x0) * .6, z1, -.034)], .016, "gris", 8)
    return f


def valvula(o, c, R, eje, m="naranja"):
    """Volante de compuerta."""
    c = V(c, float); volante(o, c, R, eje, m, R * .1, 5); d = {"x": V([1., 0, 0]), "y": V([0, 1., 0])}[eje]; o.cil(c, R * .24, .07, "acero", eje, 8, b=.01)


def brida(o, y, z, r, R, w, n=10, x=0., m="gris"):
    """Unión de caños con sus bulones."""
    o.torno((x, y, z), [(r, -w / 2), (R, -w / 2 + w * .1), (R, w / 2 - w * .1), (r, w / 2)], m, "y", 32); [o.bulon((x + math.cos(a) * (R + r) / 2, y + s * w / 2, z + math.sin(a) * (R + r) / 2), (0, s, 0), "acero", (R - r) * .24, (R - r) * .2) for a in (2 * math.pi * i / n for i in range(n)) for s in (1, -1)]


def tubo_agua(o, P, r=.022, m="goma"): manguera(o, P, r, 5, "laton", m)


def shd_mg(E):
    o = E("base"); o.torno((0, 0, 0), [(.3, -.05), (.3, .05), (.26, .09), (.14, .12), (.13, .3), (.105, .34), (.105, .54), (.14, .58), (.15, .9)], "gris", "z", 28); [tor(o, (0, 0, z), r, .012, "laton", "z", 28, 8) for z, r in ((.32, .125), (.58, .145), (.86, .152))]
    for a in (90, 210, 330): pata(o, a, (.12, .56), (.82, .1), .1, "jade", (.22, .22, .06), "grafito")
    with en(o, giro(270)): tanque(o, .33, 0, .22, .09, .24, "jade", .7)
    tubo_agua(o, [(0, -.33, .42), (.05, -.3, .55), (.1, -.2, .7), (.09, -.08, .86)], .02)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.15, 0), (.16, .03), (.13, .06), (.1, .08)], "grafito", "z", 26); o.caja((0, 0, .985), (.32, .22, .05), "gris", b=.014)
    for s in (1, -1): prisma(o, [(-.12, .98), (.14, .98), (.15, 1.06), (.12, 1.2), (.06, 1.27), (-.02, 1.27), (-.09, 1.2), (-.13, 1.06)], .036, "jade", .01, s * .15); o.cil((s * .176, Y, Z), .054, .03, "gris", "x", 24, b=.01); [o.bulon((s * .191, Y + math.cos(a) * .038, Z + math.sin(a) * .038), (s, 0, 0), "acero", .008, .005) for a in (math.pi * k / 3 for k in range(6))]
    f = paramento(o, .15, .64, .78, 1.62, .46, 6, 9, .55, .022, ("jade", "jade", "jade2", "jade", "jade", "marfil"))
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .32, z, -.036)], .014, "grafito", 8) for z0, z in ((1.02, .98), (1.2, 1.42))]; q = f(s, .33, 1.115, .055); [(o.torno(q, [(.1, -.02), (.104, .0), (.09, .012), (.0005, .014)], "marfil", "y", 28), presa(o, disco(q + V([0, .0145, 0]), (-1, 0, 0), (0, 0, 1), .07), "marca", .001))]
    o.caja((0, .435, .86), (.32, .034, .15), "gris", b=.014); o.caja((0, .345, 1.585), (.34, .034, .09), "gris", b=.014); rombo(o, disco((0, .3625, 1.585), (-1, 0, 0), (0, 0, 1), .034), "luz", .001, "marca")
    visor_nivel(o, (-.13, -.115, 1.02), (-.13, -.115, 1.24), .012, .6); valvula(o, (.215, -.02, 1.0), .05, "x")
    o = E("canon"); piel(o, [(-.42, 0, Z, .06, .072), (-.4, 0, Z, .076, .088), (-.05, 0, Z, .082, .094), (.16, 0, Z, .082, .094), (.22, 0, Z, .066, .074)], "jade", 28, 3.2, "y"); o.cil((0, Y, Z), .045, .31, "grafito", "x", 18); [cascara(o, [(y - .008, 0, Z, .081, .093), (y + .008, 0, Z, .081, .093)], "laton", 0, 359.9, .004, 28, 3.2, "y", .001) for y in (-.33, .13)]
    for s in (1, -1): visor_nivel(o, (s * .086, -.24, Z + .01), (s * .086, .06, Z + .01), .014, .66); [o.caja((s * .0805, -.22 + i * .05, Z - .045), (.006, .03, .012), "negro", b=.002) for i in range(5)]
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "grafito", 8); tor(o, (0, .12, Z + .23), .058, .005, "acero", "y", 28); q = disco((0, .12, Z + .23), (1, 0, 0), (0, 0, 1), .024); o.tubo([q(*p, 0) for p in ((0, -1), (.8, 0), (0, 1), (-.8, 0), (0, -1))], .0025, "luz", 6); [o.tubo([V((0, .12, Z + .23)) + d * .024, V((0, .12, Z + .23)) + d * .058], .0022, "grafito", 6) for d in (V([.8, 0, 0]), V([-.8, 0, 0]), V([0, 0, 1]), V([0, 0, -1]))]
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "acero", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "gris", b=.016)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "acero", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "goma")
    o.caja((0, -.49, Z), (.05, .03, .035), "marfil", b=.008); caja_municion(o, (-.21, .0, Z - .05), (.16, .3, .2), "jade", "gris", 5); rombo(o, disco((-.2915, 0, Z - .05), (0, -1, 0), (0, 0, 1), .06), "blanco", .001, "marca"); cinta(o, [(-.2, .05, Z + .09), (-.16, .05, Z + .12), (-.11, .05, Z + .09), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); o.torno((0, 0, Z), [(.05, .22), (.072, .24), (.074, .28), (.074, .94), (.066, .98), (.03, 1.0)], "gris", "y", 32); [o.torno((0, .32 + i * .065, Z), [(.073, -.012), (.08, -.006), (.08, .006), (.073, .012)], "jade", "y", 30) for i in range(10)]; [brida(o, y, Z, .07, .098, .024, 8) for y in (.27, .95)]     # la camisa de agua
    for s in (1, -1): visor_nivel(o, (s * .086, .36, Z + .012), (s * .086, .86, Z + .012), .012, .72)
    o.cil((0, .62, Z + .092), .016, .03, "laton", "z", 16, b=.004); o.cil((0, .62, Z + .115), .022, .014, "naranja", "z", 8, b=.004); tubo_agua(o, [(.0, .84, Z - .08), (.05, .78, Z - .16), (.07, .6, Z - .2), (.06, .42, Z - .17), (.0, .34, Z - .08)], .016)
    cano(o, .98, [(.024, 0), (.024, .08), (.018, .1), (.017, .2)], "acero", 20, 0, Z); torno(o, (0, 1.15, Z), [(.018, -.02), (.034, -.01), (.036, .05), (.042, .08), (.038, .1), (.014, .1), (.012, .03)], "grafito", "y", 24); o.cil((0, 1.21, Z), .013, .004, "negro", "y", 16); [o.caja((s * .034, 1.15 + i * .02, Z), (.01, .01, .04), "negro", b=.002) for i in range(3) for s in (1, -1)]


def shd_obus(E):
    o = E("base"); plato(o, 1.5, .1, "gris", "jade2", 48, 12); o.torno((0, 0, .1), [(1.2, -.02), (1.2, .04), (1.14, .06), (1.06, .06), (1.04, .02)], "jade", "z", 48, cerrado=True); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); presa(o, disco((0, -.78, .117), (1, 0, 0), (0, 1, 0), .22), "blanco", .002)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            piel(o, [(-2.25, 0, .2, .07, .07), (-2.1, 0, .24, .085, .085), (-1.1, 0, .44, .09, .11), (-.1, 0, .62, .1, .13), (.15, 0, .64, .09, .11)], "jade", 26, 3.6, "y")
            for y in (-.45, -1.1, -1.75): z = .62 + (y + .1) * .2; piel(o, [(y - .05, 0, z - .01, .106, .124 + y * .01), (y + .05, 0, z + .01, .106, .128 + y * .01)], "gris", 26, 3.6, "y"); [o.bulon((k * .107, y, z + q), (k, 0, 0), "acero", .016, .01) for k in (1, -1) for q in (.05, -.05)]
            z = lambda y: .62 + (y + .1) * .2; [visor_nivel(o, (k * .1, -1.0, z(-1.0) + .01), (k * .1, -.56, z(-.56) + .01), .016, .6) for k in (1, -1)]
            o.caja((0, -2.2, .02), (.34, .16, .12), "grafito", b=.03); hoja(o, [(-.2, -2.3, -.1), (.2, -2.3, -.1), (.2, -2.24, .26), (-.2, -2.24, .26)], "acero", .03, .01); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda(o, s * .96, .1, .62, .58, .22, "goma", "gris", 0, s); o.cil((s * .96, .1, .62), .45, .1, "jade2", "x", 32); torno(o, (s * 1.01, .1, .62), [(.45, 0), (.44, s * .025), (.3, s * .06), (.16, s * .1), (.0005, s * .11)], "jade", "x", 32); tor(o, (s * 1.062, .1, .62), .31, .014, "laton", "x", 32, 8)
        for i in range(7): a = 2 * math.pi * i / 7; torno(o, (s * 1.03, .1 + math.cos(a) * .37, .62 + math.sin(a) * .37), [(.04, 0), (.036, s * .012), (.0005, s * .012)], "negro", "x", 14)
        o.caja((s * .6, .1, .68), (.5, .16, .14), "gris", b=.04); prisma(o, [(-.32, .62), (.44, .62), (.42, .98), (.3, 1.2), (.24, Z + .13), (.1, Z + .19), (-.04, Z + .13), (-.12, 1.18), (-.24, .98)], .09, "jade", .02, s * .32); prisma(o, [(-.18, .7), (.32, .7), (.3, .94), (.18, 1.08), (-.0, 1.08), (-.14, .94)], .014, "marfil", .006, s * .368); presa(o, disco((s * .3755, .07, .87), (0, s, 0), (0, 0, 1), .13), "marca", .002); o.cil((s * .4, Y, Z), .11, .09, "gris", "x", 32, b=.02); [o.bulon((s * .445, Y + math.cos(a) * .08, Z + math.sin(a) * .08), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
    o.caja((0, .05, .6), (.62, .7, .16), "gris", b=.05); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05); f = paramento(o, .28, .98, .7, 1.96, .62, 6, 12, .5, .036, ("jade", "jade", "marfil", "jade", "jade", "jade2"), panza=.09)
    for s in (1, -1):
        hoja(o, [(0, .92, .7), (s * .32, .66, .64), (s * .32, .6, 1.0), (0, .72, 1.02)], "gris", .04, .012); o.tubo([(s * .4, .1, 1.05), f(s, .54, 1.2, -.055)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .6, 1.72, -.055)], .02, "grafito", 8); q = f(s, .62, 1.43, .1); rombo(o, disco(q, (-1, 0, 0), (0, 0, 1), .095), "blanco", .001, "marca")
        [o.tubo([f(s, .4 + .1 * i, 1.96, -.02), f(s, .4 + .1 * i, 1.96, -.02) + V([0, 0, .12 - .03 * i])], .016, "acero", 8) for i in range(4)]; o.tubo([f(s, .36 + .0, 1.96, -.02) + V([0, 0, .12]), f(s, .74, 1.96, -.02) + V([0, 0, .025])], .014, "acero", 8)
    o.tubo([(0, .94, .7), (0, .74, 1.02)], .014, "laton", 8); valvula(o, (-.46, -.16, 1.12), .17, "x"); valvula(o, (.46, -.16, 1.02), .13, "x"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); o.caja((.56, -.06, 1.46), (.1, .16, .12), "gris", b=.02); o.torno((.56, -.16, 1.48), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "grafito", "y", 18); o.cil((.56, -.165, 1.48), .026, .01, "agua", "y", 16); [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "laton", "marfil", eje="z") for i in range(4)]
    for s in (1, -1): tanque(o, s * .2, -.44, .78, .1, .3, "jade", .75 if s > 0 else .4); tubo_agua(o, [(s * .2, -.44, 1.02), (s * .24, -.4, 1.14), (s * .27, -.24, 1.22), (s * .24, -.1, 1.26)], .02)
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); piel(o, [(-.42, 0, Z, .165, .185), (-.37, 0, Z, .195, .215), (.5, 0, Z, .195, .215), (.72, 0, Z, .165, .185), (.78, 0, Z, .14, .16)], "jade", 32, 3.4, "y"); [cascara(o, [(y - .014, 0, Z, .194, .214), (y + .014, 0, Z, .194, .214)], "laton", 0, 359.9, .008, 34, 3.4, "y", .002) for y in (-.3, .1, .46)]
    for s in (1, -1): visor_nivel(o, (s * .2, -.2, Z), (s * .2, .36, Z), .028, .7); o.torno((s * .075, 0, Z + .26), [(.03, -.02), (.056, -.0), (.056, 1.2), (.03, 1.23)], "gris", "y", 22); o.cil((s * .075, 1.32, Z + .26), .034, .3, "acero", "y", 18); [brida(o, y, Z + .26, .05, .072, .03, 8, s * .075) for y in (.02, 1.17)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "gris", b=.016)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "gris", b=.04); o.caja((0, -.6, Z), (.2, .14, .24), "acero", b=.02); valvula(o, (0, -.7, Z), .11, "y"); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "goma", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.1, 1.9), (.092, 2.3)], "grafito", 32, 0, Z); o.torno((0, 0, Z), [(.12, .84), (.15, .87), (.15, 1.86), (.12, 1.9)], "jade", "y", 34); o.cil((0, 1.36, Z), .1515, .3, "marfil", "y", 34, b=.002); [brida(o, y, Z, .145, .185, .036, 12) for y in (.9, 1.18, 1.54, 1.84)]
    for s in (1, -1): presa(o, disco((s * .1535, 1.36, Z), (0, s, 0), (0, 0, 1), .085), "marca", .004); visor_nivel(o, (s * .156, 1.6, Z), (s * .156, 1.8, Z), .014, .5); visor_nivel(o, (s * .156, .94, Z), (s * .156, 1.14, Z), .014, .8)
    # boca de vertedero
    torno(o, (0, 0, Z), [(.1, 2.4), (.14, 2.43), (.145, 2.7), (.16, 2.82), (.185, 2.93), (.18, 2.98), (.1, 2.98), (.09, 2.8)], "gris", "y", 34); o.cil((0, 2.9, Z), .1, .01, "negro", "y", 24); tor(o, (0, 2.95, Z), .184, .01, "laton", "y", 34, 8); brida(o, 2.45, Z, .13, .17, .034, 10)
    [caja(o, (math.cos(a) * .146, 2.54 + i * .08, Z + math.sin(a) * .146), (.03, .045, .06), "negro", b=.01, r=rot("y", -math.degrees(a))) for i in range(3) for a in (math.pi * (k + .5) / 4 for k in range(8))]


def shd_aa(E):
    o = E("base"); o.torno((0, 0, 0), [(.72, -.08), (.72, .06), (.66, .11), (.5, .13)], "gris", "z", 40)
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.36, .12), .17, "jade", (.32, .32, .07), "grafito"); o.mover(mat(giro(a))); visor_nivel(o, (.7, .075, .3), (1.05, .07, .225), .014, .6); o.volver()
    o.torno((0, 0, .1), [(.46, 0), (.48, .06), (.42, .18), (.38, .24), (.38, .34)], "jade", "z", 36); [tor(o, (0, 0, z), r, .014, "laton", "z", 40, 8) for z, r in ((.17, .482), (.36, .384))]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "jade", 30, 3.4); o.torno((0, .35, .63), [(.02, .0), (.1, .0), (.1, .02), (.02, .024)], "marfil", "y", 28); presa(o, disco((0, .3745, .63), (-1, 0, 0), (0, 0, 1), .07), "marca", .001)
    for s in (1, -1):
        prisma(o, [(-.32, .7), (.32, .7), (.28, 1.0), (.18, 1.26), (.14, Z + .1), (.07, Z + .16), (-.07, Z + .16), (-.14, Z + .1), (-.18, 1.26), (-.28, 1.0)], .09, "jade", .018, s * .42); prisma(o, [(-.2, .78), (.2, .78), (.17, 1.0), (.08, 1.16), (-.08, 1.16), (-.17, 1.0)], .014, "jade2", .005, s * .468); rombo(o, disco((s * .4755, 0, .96), (0, s, 0), (0, 0, 1), .12), "blanco", .002, "marca"); o.cil((s * .49, Y, Z), .115, .08, "gris", "x", 32, b=.02); [o.bulon((s * .53, Y + math.cos(a) * .085, Z + math.sin(a) * .085), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "grafito", 8) for z in (1.0, 1.3)]; o.caja((s * .66, -.12, .84), (.28, .4, .24), "gris", b=.04); [o.caja((s * .66, -.12, z), (.3, .42, .025), "laton", b=.006) for z in (.75, .93)]; [vaina(o, (s * .66 - .1 + .067 * i, -.12, .95), .028, .3, "laton", "marfil", eje="z") for i in range(4)]
        tanque(o, s * .34, -.42, .82, .085, .34, "jade", .7 if s > 0 else .45); tubo_agua(o, [(s * .34, -.42, 1.08), (s * .36, -.38, 1.24), (s * .33, -.28, 1.36), (s * .27, -.2, Z - .1)], .02)
    f = paramento(o, .52, 1.0, .78, 1.74, .43, 5, 10, .6, .028, ("jade", "jade", "marfil", "jade", "jade2"), panza=.07)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "goma", 24, 2.6); cascara(o, [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)], "jade2", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006)
    valvula(o, (.2, -.6, 1.12), .11, "y"); valvula(o, (-.2, -.6, 1.12), .11, "y"); [o.tubo([(s * .2, -.58, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8) for s in (1, -1)]
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "gris", b=.03)
    for s in (1, -1):
        x = s * .24; piel(o, [(-.46, x, Z, .08, .155), (-.41, x, Z, .1, .185), (.28, x, Z, .1, .185), (.4, x, Z, .08, .165)], "jade", 28, 3.6, "y"); [cascara(o, [(y - .012, x, Z, .1, .185), (y + .012, x, Z, .1, .185)], "laton", 0, 359.9, .006, 30, 3.6, "y", .001) for y in (-.36, .22)]; visor_nivel(o, (x + s * .104, -.28, Z), (x + s * .104, .14, Z), .02, .66)
        o.caja((x, -.12, Z + .22), (.1, .24, .1), "grafito", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "laton", "marfil") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "gris", b=.004) for q in (1, -1)]
    c = V((0, .1, Z + .43)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .13])], .012, "grafito", 8); [tor(o, c, R, .005, m, "y", 30) for R, m in ((.13, "acero"), (.075, "grafito"))]; q = disco(c, (1, 0, 0), (0, 0, 1), .03); o.tubo([q(*p, 0) for p in ((0, -1), (.8, 0), (0, 1), (-.8, 0), (0, -1))], .003, "luz", 6); [o.tubo([c + d * .03, c + d * .13], .003, "grafito", 6) for d in (V([.8, 0, 0]) / .8, V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "acero", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); o.torno((x, .42, z), [(.044, 0), (.056, .02), (.056, .5), (.044, .52)], "gris", "y", 22); [o.torno((x, .47 + i * .055, z), [(.055, -.01), (.061, -.005), (.061, .005), (.055, .01)], "jade", "y", 20) for i in range(8)]; [o.torno((x, y, z), [(.05, -.012), (.068, -.009), (.068, .009), (.05, .012)], "laton", "y", 22) for y in (.43, .93)]
            torno(o, (x, 1.88, z), [(.03, 0), (.042, .02), (.044, .12), (.054, .18), (.05, .21), (.028, .21), (.026, .08)], "grafito", "y", 20); [o.caja((x + q * .042, 1.93 + i * .035, z), (.012, .016, .04), "negro", b=.002) for i in range(3) for q in (1, -1)]
        for y in (1.1, 1.5): o.caja((s * .24, y, Z), (.05, .05, .26), "gris", b=.012)


def construir(): return armar("SHD", dict(mg=shd_mg, obus=shd_obus, aa=shd_aa))
