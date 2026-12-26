"""Armas fijas del ZJP: Taiko (ametralladora de seis caños), Raijin (obús) y Tengu (antiaéreo cuádruple). Hechas en el astillero: chapa
índigo remachada, escudos de láminas laqueadas atadas con cordón, cuernos de bronce y el sol de la Casa. Mismos huesos que fijas.py;
los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from zjp_samurais import MATS as MATS0, mon, cuerno, escama
from armas import prisma, octo
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, caja_municion, cinta, hoja

EJE = dict(mg=(1.16, .06), obus=(1.32, .1), aa=(1.44, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["indigo"].update(c=(43, 51, 69), c2=(35, 42, 57), ba=.2, pan=1., pl=.4, r=.42); MATS["indigo2"].update(ba=.15); MATS["rojo"].update(ba=.1); MATS["hueso"].update(ba=.2, c=(178, 172, 158), c2=(160, 153, 138)); MATS["goma"].update(ba=.8); MATS["oro"].update(c=(152, 110, 54), r=.38)


def armadura(o, x0, x1, z0, z1, y, n=6, inclina=9., comba=.5, mats="rojo", g=.024, lados=(1, -1), punta=.1, atados=4):
    """Escudo de láminas, una hilera sobre la otra, con el cordón a la vista y el borde de abajo en punta. Devuelve su cara."""
    t = math.tan(math.radians(inclina)); H = (z1 - z0) / n; xm = x0 + (x1 - x0) * .4; N = 5
    f = lambda s, x, z, d=0.: V([s * x, y - comba * max(0., x - xm) ** 1.4 - (z - z0) * t + d, z])
    for s in lados:
        for i in range(n):
            X1 = x1 - punta * abs(i - (n - 1) * .6) / n; X = np.linspace(x0, X1, N + 1); a, b = z0 + i * H, z0 + (i + 1) * H + H * .3 * (i < n - 1); m = mats if isinstance(mats, str) else mats[i]; cae = lambda x: -.35 * H * ((x - x0) / (x1 - x0)) ** 2 * (i < n - 2)
            for u, v in zip(X, X[1:]): hoja(o, [f(s, u, a + cae(u), .02), f(s, v, a + cae(v), .02), f(s, v, b, -.003), f(s, u, b, -.003)], m, g, .003)
            o.tubo([f(s, u, a + cae(u) + .004, .02 + g * .5) for u in X], g * .24, "oro", 6)
            for k in range(atados):
                u = x0 + (X1 - x0) * (k + .5) / atados
                for q in (-1, 1): o.tubo([f(s, u + q * .008, a + cae(u) + H * h, .02 - .02 * h + g * .58) for h in (.22, .7)], .0055, "cordon2" if m != "hueso" else "cordon", 5)
        o.tubo([f(s, x0, z0, -.024), f(s, x0, z1, -.024)], .016, "indigo2", 8); o.tubo([f(s, x1 - .12, z0 + H * .5, -.034), f(s, x1 - .12, z1 - H * .3, -.034)], .013, "indigo2", 8)
    return f


def pie(o, r, a, w):
    """Garra de tres uñas."""
    with en(o, giro(a)): o.caja((r, 0, .05), (w * 1.1, w * 1.2, .08), "bronce", b=.02); [cuerno(o, [(r + w * .3, k * w * .4, .07), (r + w * .75, k * w * .62, .08), (r + w * 1.05, k * w * .72, -.02)], [w * .2, w * .17, w * .04], "acero", 8) for k in (-1, 0, 1)]; o.bulon((r, 0, .09), (0, 0, 1), "oro", w * .2, .02)


def remaches(o, P, n, m="oro", r=.012): [o.bulon(p, n, m, r, r * .7) for p in P]


def zjp_mg(E):
    o = E("base")
    for a in (90, 215, 325): pata(o, a, (.1, .6), (.82, .09), .1, "indigo", (.14, .14, .05), "grafito", garra=False); pie(o, .82, a, .13)
    o.torno((0, 0, .4), [(.09, 0), (.15, .06), (.16, .2), (.12, .3), (.11, .42), (.15, .46), (.15, .5)], "indigo", "z", 8); [tor(o, (0, 0, .84 + i * .02), .113, .009, "cordon", "z", 26, 6) for i in range(-3, 1)]; tor(o, (0, 0, .6), .163, .014, "oro", "z", 8)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.14, 0), (.15, .03), (.12, .06), (.1, .08)], "grafito", "z", 24); o.caja((0, 0, .98), (.3, .2, .05), "indigo2", b=.012)
    for s in (1, -1): prisma(o, [(-.1, .96), (.12, .96), (.14, 1.12), (.08, 1.25), (-.02, 1.25), (-.1, 1.12)], .034, "indigo", .006, s * .15); o.cil((s * .175, Y, Z), .05, .03, "oro", "x", 8, b=.008); prisma(o, [(-.06, 1.0), (.09, 1.0), (.1, 1.08), (.02, 1.12), (-.06, 1.07)], .008, "rojo", .003, s * .169)
    f = armadura(o, .14, .64, .78, 1.62, .46, 6, 9, .5, ("rojo", "rojo", "rojo", "rojo", "hueso", "indigo"), .022)
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .32, z, -.034)], .014, "grafito", 8) for z0, z in ((1.0, .96), (1.18, 1.4))]
    o.caja((0, .42, .85), (.3, .03, .13), "indigo", b=.01); o.caja((0, .335, 1.6), (.32, .03, .09), "indigo", b=.01); mon(o, (0, .352, 1.6), (-1, 0, 0), (0, 0, 1), .036, "insignia", .002)
    for s in (1, -1): cuerno(o, [(s * .06, .34, 1.63), (s * .15, .36, 1.68), (s * .22, .35, 1.77), (s * .22, .33, 1.87)], [.018, .022, .016, .002], "oro", 10, .6)
    o = E("canon"); octo(o, [(-.42, Z, .062, .072), (-.4, Z, .076, .088), (-.05, Z, .082, .094), (.16, Z, .082, .094), (.22, Z, .066, .074)], "indigo", .27); o.cil((0, Y, Z), .045, .31, "grafito", "x", 18); [octo(o, [(y - .008, Z, .086, .098), (y + .008, Z, .086, .098)], "oro", .27) for y in (-.33, .13)]
    for s in (1, -1): P = [(-.29, Z - .045), (.06, Z - .045), (.1, Z), (.06, Z + .045), (-.29, Z + .045), (-.26, Z)]; prisma(o, P, .012, "rojo", .004, s * .083); o.tubo([(s * .09, *p) for p in P + P[:1]], .004, "oro", 6)
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "grafito", 8); tor(o, (0, .12, Z + .23), .058, .005, "oro", "y", 28); mon(o, (0, .12, Z + .23), (1, 0, 0), (0, 0, 1), .022, "sol", 0.); [o.tubo([V((0, .12, Z + .23)) - d, V((0, .12, Z + .23)) + d], .0022, "grafito", 6) for d in (V([.058, 0, 0]), V([0, 0, .058]))]
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "oro", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "indigo2", b=.012)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "oro", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "cuero"); [tor(o, (s * .1, -.525, Z - .005 + i * .018), .0215, .004, "cordon2", "z", 14, 5) for i in range(-2, 3)]
    o.caja((0, -.49, Z), (.05, .03, .035), "rojo", b=.006); o.cil((-.2, .0, Z - .04), .125, .16, "rojo", "x", 12, b=.014); [tor(o, (-.2 + k * .078, 0, Z - .04), .122, .008, "oro", "x", 12) for k in (1, -1)]; mon(o, (-.2815, 0, Z - .04), (0, -1, 0), (0, 0, 1), .07, "insignia", .002); cinta(o, [(-.2, .05, Z + .09), (-.16, .05, Z + .12), (-.11, .05, Z + .09), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); q = .036
    for k in range(6): a = math.pi * (k + .5) / 3; x, z = q * math.cos(a), Z + q * math.sin(a); o.cil((x, .72, z), .0145, 1.0, "acero", "y", 14); o.cil((x, 1.221, z), .0088, .004, "negro", "y", 12)
    o.cil((0, .7, Z), .016, 1.0, "grafito", "y", 12); [o.torno((0, y, Z), [(.02, -.016), (r - .004, -.016), (r, -.01), (r, .01), (r - .004, .016), (.02, .016)], m, "y", 28) for y, r, m in ((.27, .068, "indigo2"), (.45, .06, "bronce"), (.68, .06, "bronce"), (.91, .06, "bronce"), (1.17, .064, "oro"))]


def zjp_obus(E):
    o = E("base"); plato(o, 1.5, .1, "indigo", "bronce", 48, 12); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); mon(o, (0, 0, .116), (1, 0, 0), (0, 1, 0), 1.32, "insignia", .002, 16)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            octo(o, [(-2.25, .2, .07, .07), (-2.1, .24, .085, .085), (-1.1, .44, .09, .11), (-.1, .62, .1, .13), (.15, .64, .09, .11)], "indigo", .24)
            for y in (-.45, -1.1, -1.75): z = .62 + (y + .1) * .2; octo(o, [(y - .05, z - .01, .106, .124 + y * .01), (y + .05, z + .01, .106, .128 + y * .01)], "oro", .24); [o.caja((k * .097, y + .33, z + .062), (.012, .36, .07), "rojo", b=.004) for k in (1, -1)]
            [tor(o, (0, -.86 - i * .028, .47 - i * .0055), .108, .011, "cordon", "y", 22, 6) for i in range(5)]; cuerno(o, [(0, -2.15, .2), (0, -2.35, .2), (0, -2.46, .06), (0, -2.44, -.08)], [.09, .08, .05, .012], "acero", 10); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda(o, s * .96, .1, .62, .58, .22, "goma", "bronce", 0, s); o.cil((s * .96, .1, .62), .45, .1, "indigo2", "x", 32); o.torno((s * 1.01, .1, .62), [(.45, 0), (.44, s * .025), (.2, s * .05), (.16, s * .1), (.0005, s * .11)], "indigo", "x", 32, tapas=False)
        for i in range(8): a = math.pi * i / 4; o.mover(mat(rot("x", 45 * i), (s * 1.045, .1, .62))); prisma(o, [(-.05, .19), (.05, .19), (.036, .38), (0, .42), (-.036, .38)], .016, "rojo", .004); o.volver()
        o.caja((s * .6, .1, .68), (.5, .16, .14), "indigo2", b=.03); prisma(o, [(-.3, .62), (.42, .62), (.4, 1.08), (.24, Z + .13), (.02, Z + .15), (-.18, 1.1)], .09, "indigo", .014, s * .32); P = [(-.16, .74), (.3, .74), (.27, 1.04), (.12, 1.17), (-.02, 1.07)]; prisma(o, P, .014, "rojo", .004, s * .368); o.tubo([(s * .376, *p) for p in P + P[:1]], .008, "oro", 6); o.cil((s * .4, Y, Z), .1, .09, "oro", "x", 8, b=.02)
    o.caja((0, .05, .6), (.62, .7, .16), "indigo2", b=.04); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05)
    f = armadura(o, .26, .92, .72, 1.94, .6, 7, 13, .42, ("rojo", "rojo", "rojo", "rojo", "rojo", "hueso", "indigo"), .034, punta=.16, atados=5)
    for s in (1, -1):
        hoja(o, [(0, .9, .72), (s * .3, .64, .66), (s * .3, .58, 1.0), (0, .7, 1.02)], "indigo", .04, .012); o.tubo([(s * .4, .1, 1.05), f(s, .52, 1.2, -.05)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .58, 1.66, -.05)], .02, "grafito", 8)
        cuerno(o, [f(s, .3, 1.88, .03), f(s, .42, 1.98, .06), f(s, .6, 2.14, .05), f(s, .66, 2.34, .0)], [.045, .055, .036, .004], "oro", 12, .6)
    o.tubo([(0, .92, .72), (0, .72, 1.02)], .014, "oro", 8); volante(o, (-.46, -.16, 1.12), .15, m="acero"); volante(o, (.46, -.16, 1.02), .12, m="acero"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); o.caja((.56, -.06, 1.44), (.1, .16, .12), "indigo2", b=.015); o.torno((.56, -.16, 1.46), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "bronce", "y", 18); o.cil((.56, -.165, 1.46), .026, .01, "vidrio", "y", 16); [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "laton", "rojo", eje="z") for i in range(4)]
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); octo(o, [(-.42, Z, .17, .19), (-.38, Z, .195, .215), (.5, Z, .195, .215), (.72, Z, .165, .185), (.78, Z, .14, .16)], "indigo", .27); [octo(o, [(y - .014, Z, .202, .222), (y + .014, Z, .202, .222)], "oro", .27) for y in (-.3, .1, .46)]
    for s in (1, -1): [prisma(o, [(y, Z - .1), (y + .28, Z - .1), (y + .33, Z), (y + .28, Z + .1), (y, Z + .1), (y + .04, Z)], .018, "rojo", .005, s * .197) for y in (-.27, .13)]; o.cil((s * .07, .62, Z + .25), .05, 1.3, "acero", "y", 20, b=.01); [o.caja((s * .07, y, Z + .25), (.12, .06, .12), "bronce", b=.02) for y in (.02, .6, 1.2)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "indigo2", b=.012)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "acero", b=.03); o.caja((0, -.6, Z), (.2, .14, .24), "grafito", b=.02); mon(o, (0, -.672, Z), (1, 0, 0), (0, 0, 1), .08, "insignia", .002); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "rojo", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.1, 1.9), (.092, 2.3)], "grafito", 32, 0, Z)
    for i in range(5): y0 = .98 + i * .2; r = .15 - i * .008; o.torno((0, 0, Z), [(r - .016, y0), (r, y0 + .01), (r - .008, y0 + .215), (.1, y0 + .222)], "indigo" if i % 2 else "rojo", "y", 8, tapas=False); tor(o, (0, y0 + .01, Z), r + .002, .009, "oro", "y", 32, 6)
    [tor(o, (0, 2.08 + i * .03, Z), .108, .013, "cordon", "y", 26, 6) for i in range(5)]           # boca de dragón
    octo(o, [(2.4, Z, .1, .1), (2.45, Z, .15, .14), (2.75, Z, .15, .14), (2.86, Z, .19, .17), (2.98, Z, .19, .17), (3.0, Z, .165, .145)], "bronce", .27); o.cil((0, 3.002, Z), .075, .01, "negro", "y", 24)
    for s in (1, -1): [o.caja((s * .147, 2.5 + i * .08, Z), (.03, .045, .15), "negro", b=.005) for i in range(3)]; cuerno(o, [(s * .12, 2.74, Z + .11), (s * .2, 2.68, Z + .19), (s * .25, 2.52, Z + .25), (s * .25, 2.36, Z + .25)], [.036, .034, .022, .003], "oro", 10); o.caja((s * .172, 2.82, Z + .085), (.05, .06, .03), "brasa", b=.008)
    for i in range(6): a = math.pi * (i + .5) / 3; c, s = math.cos(a) * .118, math.sin(a) * .108; cuerno(o, [(c, 2.98, Z + s), (c, 3.05, Z + s), (c * .82, 3.1, Z + s * .82)], [.026, .018, .002], "hueso", 8)


def zjp_aa(E):
    o = E("base")
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.36, .1), .16, "indigo", (.2, .22, .06), "grafito", garra=False); pie(o, 1.38, a, .2)
    o.torno((0, 0, .1), [(.4, -.1), (.46, 0), (.46, .16), (.38, .26), (.38, .34)], "indigo", "z", 12); [tor(o, (0, 0, .13 + i * .035), .468, .016, "cordon", "z", 40, 6) for i in range(4)]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "indigo", 8, 3.); mon(o, (0, .372, .63), (-1, 0, 0), (0, 0, 1), .075, "insignia", .004)
    for s in (1, -1):
        prisma(o, [(-.3, .7), (.3, .7), (.2, 1.3), (.1, Z + .14), (-.1, Z + .14), (-.2, 1.3)], .09, "indigo", .014, s * .42); P = [(-.2, .78), (.2, .78), (.13, 1.2), (0, 1.27), (-.13, 1.2)]; prisma(o, P, .014, "rojo", .004, s * .468); o.tubo([(s * .476, *p) for p in P + P[:1]], .007, "oro", 6); o.cil((s * .49, Y, Z), .11, .08, "oro", "x", 8, b=.02)
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "grafito", 8) for z in (1.0, 1.3)]; o.caja((s * .64, -.12, .84), (.28, .4, .24), "rojo", b=.03); [o.caja((s * .64, -.12, z), (.3, .42, .025), "oro", b=.006) for z in (.75, .93)]; [vaina(o, (s * .64 - .1 + .067 * i, -.12, .95), .028, .3, "laton", "rojo", eje="z") for i in range(4)]
    f = armadura(o, .52, .98, .78, 1.74, .43, 6, 10, .5, ("rojo", "rojo", "rojo", "rojo", "hueso", "indigo"), .026, punta=.12)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "cuero", 24, 2.6); cascara(o, [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)], "rojo", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006); volante(o, (s * .22, -.56, 1.12), .11, "y", "acero"); o.tubo([(s * .22, -.54, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8)
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "indigo2", b=.02)
    for s in (1, -1):
        x = s * .24
        with en(o, None, (x, 0, 0)): octo(o, [(-.46, Z, .085, .16), (-.42, Z, .1, .185), (.28, Z, .1, .185), (.4, Z, .08, .165)], "indigo", .24); [octo(o, [(y - .012, Z, .105, .19), (y + .012, Z, .105, .19)], "oro", .24) for y in (-.36, .22)]
        P = [(-.3, Z - .1), (.12, Z - .1), (.18, Z), (.12, Z + .1), (-.3, Z + .1), (-.25, Z)]; prisma(o, P, .014, "rojo", .004, x + s * .103); o.caja((x, -.12, Z + .22), (.1, .24, .1), "grafito", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "laton", "rojo") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "indigo2", b=.004) for q in (1, -1)]
    o.tubo([(0, .1, Z + .04), (0, .1, Z + .3)], .012, "grafito", 8); [tor(o, (0, .1, Z + .43), R, .005, m, "y", 30) for R, m in ((.13, "oro"), (.075, "grafito"))]; mon(o, (0, .102, Z + .43), (1, 0, 0), (0, 0, 1), .026, "sol", 0.); [o.tubo([V((0, .1, Z + .43)) - d, V((0, .1, Z + .43)) + d], .003, "grafito", 6) for d in (V([math.cos(a), 0, math.sin(a)]) * .13 for a in (0, math.pi / 2))]; o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "oro", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); o.torno((x, .42, z), [(.048, 0), (.056, .02), (.056, .2), (.046, .22)], "indigo", "y", 8); [o.torno((x, .7 + i * .07, z), [(.032, -.016), (.043, -.012), (.043, .012), (.032, .016)], "bronce", "y", 18) for i in range(5)]
            o.torno((x, 1.88, z), [(.03, 0), (.044, .02), (.044, .12), (.056, .16), (.056, .2), (.046, .21), (.028, .08)], "bronce", "y", 8, tapas=False); [o.caja((x + q * .042, 1.93 + i * .035, z), (.012, .016, .04), "negro", b=.002) for i in range(2) for q in (1, -1)]
        for y in (.98, 1.4): o.caja((s * .24, y, Z), (.05, .05, .26), "oro", b=.01)


def construir(): return armar("ZJP", dict(mg=zjp_mg, obus=zjp_obus, aa=zjp_aa))
