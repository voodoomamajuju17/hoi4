"""Armas fijas del NAS: ametralladora solar, obús y antiaéreo cuádruple del Reino Celeste. Chapa turquesa y marfil en escalones, como un
muro inca, con el Sol de oro en el escudo, guardas tejidas y bases de piedra encajada. Mismos huesos que fijas.py; los ejes están
repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from nas_yanakuna import MATS as MATS0, caja, torno, guarda, en_plano, chakana, disco, inti, condor, pluma, lienzo, flecos
from armas import prisma, octo
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, caja_municion, cinta, hoja

EJE = dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["turq"].update(ba=.2, pan=1., pl=.4, r=.44, c=(36, 88, 90)); MATS["crema"].update(ba=.25, pan=1., pl=.35, c=(178, 169, 148), c2=(160, 151, 130)); MATS["goma"].update(ba=.8); MATS["oro"].update(c=(158, 116, 54), r=.36)
MATS["piedra"] = dict(c=(118, 114, 106), c2=(98, 95, 88), cm=.6, cu=.5, cb=.3, r=.9, me=0., g=.6, s=1., ba=.25, fi=(160, 156, 146))


def andenes(o, x0, x1, z0, z1, y, n=5, inclina=9., comba=.5, g=.03, mats=("turq",), lados=(1, -1)):
    """Escudo en terrazas: cada hilada más angosta que la de abajo, con canto de oro. Devuelve su cara."""
    t = math.tan(math.radians(inclina)); H = (z1 - z0) / n; xm = x0 + (x1 - x0) * .4; f = lambda s, x, z, d=0.: V([s * x, y - comba * max(0., x - xm) ** 1.4 - (z - z0) * t + d, z])
    for s in lados:
        for i in range(n):
            a, b = z0 + i * H, z0 + (i + 1) * H; X1 = x1 - (x1 - x0) * .13 * max(0, i - n // 3); X = np.linspace(x0, X1, 5); m = mats[i % len(mats)]
            for u, v in zip(X, X[1:]): hoja(o, [f(s, u, a), f(s, v, a), f(s, v, b), f(s, u, b)], m, g, .004)
            P = [f(s, u, b, g * .3) for u in X] + [f(s, X1, a, g * .3)]; o.tubo(P, g * .3, "oro", 6)
            for u in X[1:-1:2]: o.bulon(f(s, u, a + H * .2, g * .5), (0, 1, .1), "bronce", .013, .008)
        o.tubo([f(s, x0, z0, -.03), f(s, x0, z1, -.03)], .016, "turq2", 8); o.tubo([f(s, x0 + (x1 - x0) * .62, z0, -.036), f(s, x0 + (x1 - x0) * .55, z1, -.036)], .014, "turq2", 8)
    return f


def sillares(o, R, r, h, n, m="piedra"):
    """Corona de piedras encajadas, ninguna igual a la otra."""
    for i in range(n): a = 360 * i / n; k = .9 + .1 * math.sin(i * 2.4); o.mover(mat(giro(a), (0, 0, 0))); caja(o, ((R + r) / 2, 0, h * k * .5 - .03), (R - r, 2 * math.pi * R / n * (.94 + .05 * math.sin(i * 3.7)), h * k + .06), m, b=h * .16, r=giro(3 * math.sin(i * 5.1))); o.volver()


def tapiz(o, c, ux, uy, w, h, n, a="t_oro", b="t_crema", m="lana", e=.006):
    q = en_plano(c, ux, uy, w, h); lienzo(o, lambda u, v, d: q(u, v, d), m, 1, 1, e); guarda(o, lambda u, v, d: q(.03 + .94 * u, .06 + .88 * v, d + e / 2), n, a, b, "t_oro", .001, .001)


def nas_mg(E):
    o = E("base"); sillares(o, .52, .3, .16, 9)
    for a in (90, 210, 330): pata(o, a, (.1, .62), (.8, .12), .1, "turq", (.18, .2, .06), "grafito"); [o.tubo([(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r, z) for r, z in ((.14, .34), (.46, .14))], .018, "bronce", 8)]
    o.torno((0, 0, .1), [(.2, 0), (.2, .1), (.15, .1), (.15, .24), (.12, .24), (.12, .5), (.15, .52), (.17, .56), (.17, .8)], "turq", "z", 12); [tor(o, (0, 0, z), r, .012, "oro", "z", 28, 8) for z, r in ((.2, .2), (.34, .15), (.64, .16), (.88, .17))]
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.15, 0), (.16, .03), (.13, .06), (.1, .08)], "grafito", "z", 26); o.caja((0, 0, .985), (.32, .22, .05), "turq2", b=.012)
    for s in (1, -1): prisma(o, [(-.12, .98), (.14, .98), (.14, 1.08), (.1, 1.08), (.1, 1.18), (.07, 1.18), (.07, 1.27), (-.04, 1.27), (-.04, 1.18), (-.08, 1.18), (-.08, 1.08), (-.12, 1.08)], .034, "turq", .006, s * .15); o.cil((s * .175, Y, Z), .052, .03, "oro", "x", 20, b=.008); chakana(o, disco((s * .1905, Y, Z), (0, s, 0), (0, 0, 1), .036), "t_negro", .001)
    f = andenes(o, .15, .66, .78, 1.64, .47, 6, 9, .5, .026, ("turq", "turq", "crema", "turq", "turq", "crema"))
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .34, z, -.036)], .014, "grafito", 8) for z0, z in ((1.02, .98), (1.2, 1.42))]; q = f(s, .3, 1.135, .017); tapiz(o, q, (-1, 0, 0), (0, -.158, .987), .26, .1, 5); chakana(o, disco(f(s, .33, .99, .0145), (-1, 0, 0), (0, -.158, .987), .055), "insignia", .001)
    o.caja((0, .43, .86), (.32, .03, .15), "crema", b=.01); o.caja((0, .338, 1.61), (.34, .032, .1), "turq", b=.01)
    c = V((0, .33, 1.76)); o.torno(c, [(.02, .012), (.1, .012), (.106, .0), (.1, -.012), (.02, -.012)], "oro", "y", 30); inti(o, c + V([0, .0125, 0]), (-1, 0, 0), (0, 0, 1), .094, "insignia", .001); [o.mover(mat(rot("y", 22.5 * i), c)) or prisma(o, [(-.008, .1), (.008, .1), (.002, .16 - .02 * (i % 2)), (-.002, .16 - .02 * (i % 2))], .02, "oro", .002) or o.volver() for i in range(-5, 6)]; o.caja((0, .334, 1.665), (.05, .025, .05), "bronce", b=.006)
    o = E("canon"); octo(o, [(-.42, Z, .062, .072), (-.4, Z, .076, .088), (-.05, Z, .082, .094), (.16, Z, .082, .094), (.22, Z, .066, .074)], "grafito", .27); o.cil((0, Y, Z), .045, .31, "grafito", "x", 18); [octo(o, [(y - .008, Z, .086, .098), (y + .008, Z, .086, .098)], "oro", .27) for y in (-.33, .13)]
    for s in (1, -1): prisma(o, [(-.29, Z - .025), (-.26, Z - .025), (-.26, Z - .055), (.06, Z - .055), (.06, Z - .025), (.09, Z - .025), (.09, Z + .025), (.06, Z + .025), (.06, Z + .055), (-.26, Z + .055), (-.26, Z + .025), (-.29, Z + .025)], .012, "turq", .004, s * .083); guarda(o, en_plano((s * .0895, -.1, Z), (0, s, 0), (0, 0, 1), .29, .062), 5, "t_oro", "t_crema", "t_oro", .001, .001)
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "grafito", 8); tor(o, (0, .12, Z + .23), .058, .005, "oro", "y", 28); tor(o, (0, .12, Z + .23), .024, .004, "oro", "y", 18); [o.tubo([V((0, .12, Z + .23)) + d * .024, V((0, .12, Z + .23)) + d * .058], .0022, "grafito", 6) for d in (V([1, 0, 0]), V([-1, 0, 0]), V([0, 0, 1]), V([0, 0, -1]))]
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "oro", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "turq2", b=.012)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "oro", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "cuero")
    o.caja((0, -.49, Z), (.05, .03, .035), "lana", b=.006); caja_municion(o, (-.21, .0, Z - .05), (.16, .3, .2), "turq", "oro", 5); chakana(o, disco((-.2915, 0, Z - .05), (0, -1, 0), (0, 0, 1), .06), "insignia", .001); cinta(o, [(-.2, .05, Z + .09), (-.16, .05, Z + .12), (-.11, .05, Z + .09), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); cano(o, .2, [(.03, 0), (.03, .1), (.02, .12), (.018, 1.02)], "acero", 20, 0, Z); o.torno((0, 0, Z), [(.04, .26), (.052, .27), (.052, .86), (.04, .88)], "grafito", "y", 24); [caja(o, (math.cos(a) * .0505, .36 + i * .083, Z + math.sin(a) * .0505), (.008, .05, .022), "negro", b=.002, r=rot("y", -math.degrees(a))) for i in range(6) for a in (math.pi * k / 4 for k in range(8))]; [o.torno((0, y, Z), [(.05, -.012), (.062, -.009), (.062, .009), (.05, .012)], "oro", "y", 28) for y in (.3, .57, .85)]
    o.torno((0, .24, Z), [(.05, -.02), (.118, .012), (.124, .026), (.116, .026), (.05, .0)], "oro", "y", 36, cerrado=True); [caja(o, (math.cos(a) * .086, .2495, Z + math.sin(a) * .086), (.034, .006, .014), "luz", b=.002, r=rot("y", -math.degrees(a))) for a in (2 * math.pi * k / 12 for k in range(12))]
    torno(o, (0, 1.15, Z), [(.019, -.02), (.034, -.012), (.034, .05), (.046, .066), (.046, .086), (.032, .1), (.014, .1), (.012, .03)], "oro", "y", 24); o.cil((0, 1.21, Z), .013, .004, "negro", "y", 16); [o.mover(mat(rot("y", 45 * i + 22), (0, 1.225, Z))) or prisma(o, [(-.008, .042), (.008, .042), (.002, .066), (-.002, .066)], .012, "oro", .001) or o.volver() for i in range(8)]


def nas_obus(E):
    o = E("base"); plato(o, 1.5, .1, "turq", "bronce", 48, 12); sillares(o, 1.36, .98, .17, 18); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); inti(o, (0, 0, .116), (1, 0, 0), (0, 1, 0), .92, "insignia", .002, 24, "t_negro")
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            octo(o, [(-2.25, .2, .07, .07), (-2.1, .24, .085, .085), (-1.1, .44, .09, .11), (-.1, .62, .1, .13), (.15, .64, .09, .11)], "turq", .24)
            for y in (-.45, -1.1, -1.75): z = .62 + (y + .1) * .2; octo(o, [(y - .05, z - .01, .106, .124 + y * .01), (y + .05, z + .01, .106, .128 + y * .01)], "oro", .24)
            for y in (-.78, -1.42): z = .62 + (y + .1) * .2; [guarda(o, en_plano((k * (.097 + .0045 * (y > -1.)), y, z - .004), (0, k, .2 * k), (0, 0, 1), .44, .1), 6, "t_oro", "t_crema", "t_oro", .003, .002) for k in (1, -1)]
            o.caja((0, -2.2, .02), (.34, .16, .12), "grafito", b=.03); hoja(o, [(-.2, -2.3, -.1), (.2, -2.3, -.1), (.2, -2.24, .26), (-.2, -2.24, .26)], "acero", .03, .01); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda(o, s * .96, .1, .62, .58, .22, "goma", "bronce", 0, s); o.cil((s * .96, .1, .62), .45, .1, "turq2", "x", 32); torno(o, (s * 1.01, .1, .62), [(.45, 0), (.44, s * .025), (.2, s * .05), (.16, s * .1), (.0005, s * .11)], "turq", "x", 32)
        for i in range(8): o.mover(mat(rot("x", 45 * i), (s * 1.045, .1, .62))); prisma(o, [(-.06, .19), (.06, .19), (.06, .27), (.035, .27), (.035, .35), (.012, .35), (.012, .42), (-.012, .42), (-.012, .35), (-.035, .35), (-.035, .27), (-.06, .27)], .016, "oro", .003); o.volver()
        o.caja((s * .6, .1, .68), (.5, .16, .14), "turq2", b=.03); prisma(o, [(-.32, .62), (.44, .62), (.44, .8), (.36, .8), (.36, .98), (.28, .98), (.28, 1.16), (.22, 1.16), (.22, Z + .15), (-.02, Z + .15), (-.02, 1.16), (-.1, 1.16), (-.1, .98), (-.2, .98), (-.2, .8), (-.32, .8)], .09, "turq", .012, s * .32); prisma(o, [(-.14, .7), (.32, .7), (.32, .82), (.25, .82), (.25, .96), (-.05, .96), (-.05, .82), (-.14, .82)], .014, "crema", .004, s * .368); chakana(o, disco((s * .3755, .1, .83), (0, s, 0), (0, 0, 1), .1), "insignia", .002); o.cil((s * .4, Y, Z), .1, .09, "oro", "x", 28, b=.02); inti(o, (s * .4455, Y, Z), (0, s, 0), (0, 0, 1), .082, "insignia", .001)
    o.caja((0, .05, .6), (.62, .7, .16), "turq2", b=.04); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05); f = andenes(o, .28, 1.0, .7, 1.98, .62, 7, 12, .42, .04, ("turq", "turq", "crema", "turq", "crema", "turq", "turq"))
    for s in (1, -1):
        q = f(s, .54, 1.157, .022); tapiz(o, q, (-1, 0, 0), (0, -.208, .978), .4, .14, 6); q = f(s, .53, 1.52, .022); tapiz(o, q, (-1, 0, 0), (0, -.208, .978), .34, .13, 5, "t_oro", "t_turq", "lana2")
        hoja(o, [(0, .92, .7), (s * .32, .66, .64), (s * .32, .6, 1.0), (0, .72, 1.02)], "crema", .04, .012); o.tubo([(s * .4, .1, 1.05), f(s, .54, 1.2, -.055)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .6, 1.72, -.055)], .02, "grafito", 8); c = f(s, .36, 2.0, .0); [pluma(o, c + V([s * .05 * i, 0, 0]), (s * (.1 + .16 * i), -.1, 1), (0, -1, 0), .34 - .05 * i, .032, "pluma" if i % 2 else "lana2", "lana") for i in range(3)]; o.caja(c + V([s * .05, 0, -.005]), (.18, .05, .05), "oro", b=.01)
        lienzo(o, F := (lambda u, v, d, s=s: f(s, .5 + .4 * (u if s < 0 else 1 - u), .72 + .0 * v, .05 + d + .012 * math.sin(u * 9)) - V([0, 0, .34 * (1 - v)])), "lana", 6, 5, .008); guarda(o, lambda u, v, d: F(.04 + .92 * u, .12 + .34 * v, .004 + d), 7, "t_oro", "t_crema", "t_oro", .003, .002); guarda(o, lambda u, v, d: F(.04 + .92 * u, .55 + .34 * v, .004 + d), 7, "t_turq", "t_oro", "t_crema", .003, .002); flecos(o, F, 14, .05)
    o.tubo([(0, .94, .7), (0, .74, 1.02)], .014, "oro", 8); volante(o, (-.46, -.16, 1.12), .15, m="oro"); volante(o, (.46, -.16, 1.02), .12, m="oro"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); o.caja((.56, -.06, 1.46), (.1, .16, .12), "turq2", b=.015); o.torno((.56, -.16, 1.48), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "oro", "y", 18); o.cil((.56, -.165, 1.48), .026, .01, "vidrio", "y", 16); [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "laton", "lana", eje="z") for i in range(4)]
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); octo(o, [(-.42, Z, .17, .19), (-.38, Z, .195, .215), (.5, Z, .195, .215), (.72, Z, .165, .185), (.78, Z, .14, .16)], "turq", .27); [octo(o, [(y - .014, Z, .202, .222), (y + .014, Z, .202, .222)], "oro", .27) for y in (-.3, .1, .46)]
    for s in (1, -1): [guarda(o, en_plano((s * .1955, y, Z), (0, s, 0), (0, 0, 1), .32, .15), 4, "t_oro", "t_crema", "t_oro", .002, .002) for y in (-.1, .28)]; o.cil((s * .07, .62, Z + .25), .05, 1.3, "acero", "y", 20, b=.01); [o.caja((s * .07, y, Z + .25), (.12, .06, .12), "bronce", b=.02) for y in (.02, .6, 1.2)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "turq2", b=.012)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "acero", b=.03); o.caja((0, -.6, Z), (.2, .14, .24), "grafito", b=.02); inti(o, (0, -.671, Z), (1, 0, 0), (0, 0, 1), .09, "insignia", .001); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "lana", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.112, .74), (.1, 1.9), (.092, 2.3)], "grafito", 32, 0, Z)
    for i in range(4): y0 = .98 + i * .24; r = .152 - i * .012; o.torno((0, 0, Z), [(r - .02, y0), (r, y0 + .006), (r, y0 + .2), (r - .02, y0 + .206)], "crema" if i % 2 else "turq", "y", 30); [tor(o, (0, y0 + q, Z), r, .008, "oro", "y", 32, 6) for q in (.02, .186)]; guarda(o, lambda u, v, d, r=r, y0=y0: V([math.sin(-2 * math.pi * u) * (r + d), y0 + .04 + .125 * v, Z + math.cos(-2 * math.pi * u) * (r + d)]), 9, "t_oro" if i % 2 == 0 else "t_rojo", "t_crema" if i % 2 == 0 else "t_turq", "t_oro", .001, .001)
    torno(o, (0, 0, Z), [(.1, 2.4), (.15, 2.44), (.15, 2.72), (.19, 2.84), (.2, 2.94), (.18, 2.98), (.1, 2.98), (.09, 2.8)], "oro", "y", 32); o.cil((0, 2.9, Z), .1, .01, "negro", "y", 24); [caja(o, (math.cos(a) * .148, 2.5 + i * .08, Z + math.sin(a) * .148), (.03, .045, .06), "negro", b=.005, r=rot("y", -math.degrees(a))) for i in range(3) for a in (math.pi * k / 4 for k in range(8))]
    for i in range(12): o.mover(mat(rot("y", 30 * i + 15), (0, 2.92, Z))); prisma(o, [(-.04, .18), (.04, .18), (.075, .28 - .03 * (i % 2)), (.045, .27 - .03 * (i % 2))], .034, "oro", .005); o.volver()


def nas_aa(E):
    o = E("base"); sillares(o, 1.0, .62, .18, 14)
    for a in (45, 135, 225, 315): pata(o, a, (.3, .32), (1.36, .12), .16, "turq", (.28, .32, .07), "grafito")
    o.torno((0, 0, .1), [(.5, -.1), (.5, .08), (.44, .08), (.44, .2), (.38, .2), (.38, .34)], "turq", "z", 12); [tor(o, (0, 0, z), r, .016, "oro", "z", 40, 8) for z, r in ((.17, .5), (.29, .44), (.41, .39))]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "turq", 26, 4.); o.torno((0, .355, .63), [(.02, .0), (.1, .0), (.1, .02), (.02, .024)], "oro", "y", 26); inti(o, (0, .3795, .63), (-1, 0, 0), (0, 0, 1), .09, "insignia", .001)
    for s in (1, -1):
        prisma(o, [(-.32, .7), (.32, .7), (.32, .9), (.24, .9), (.24, 1.1), (.17, 1.1), (.17, 1.3), (.11, 1.3), (.11, Z + .14), (-.11, Z + .14), (-.11, 1.3), (-.17, 1.3), (-.17, 1.1), (-.24, 1.1), (-.24, .9), (-.32, .9)], .09, "turq", .012, s * .42); prisma(o, [(-.2, .76), (.2, .76), (.2, .92), (.12, .92), (.12, 1.1), (-.12, 1.1), (-.12, .92), (-.2, .92)], .014, "crema", .004, s * .468); chakana(o, disco((s * .4755, 0, .92), (0, s, 0), (0, 0, 1), .1), "insignia", .002); o.cil((s * .49, Y, Z), .11, .08, "oro", "x", 28, b=.02); inti(o, (s * .5305, Y, Z), (0, s, 0), (0, 0, 1), .092, "insignia", .001)
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "grafito", 8) for z in (1.0, 1.3)]; o.caja((s * .66, -.12, .84), (.28, .4, .24), "crema", b=.03); [o.caja((s * .66, -.12, z), (.3, .42, .025), "oro", b=.006) for z in (.75, .93)]; [vaina(o, (s * .66 - .1 + .067 * i, -.12, .95), .028, .3, "laton", "lana", eje="z") for i in range(4)]
    f = andenes(o, .52, 1.02, .78, 1.76, .43, 6, 10, .5, .03, ("turq", "turq", "crema", "turq", "crema", "turq"))
    for s in (1, -1): tapiz(o, f(s, .7, 1.188, .016), (-1, 0, 0), (0, -.174, .985), .3, .125, 5)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "cuero", 24, 2.6); R = [(.86, 0, -.95, .2, .18), (1.14, 0, -.97, .2, .2)]; cascara(o, R, "lana", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006); volante(o, (s * .22, -.56, 1.12), .11, "y", "oro"); o.tubo([(s * .22, -.54, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8)
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "turq2", b=.02)
    for s in (1, -1):
        x = s * .24
        with en(o, None, (x, 0, 0)): octo(o, [(-.46, Z, .085, .16), (-.42, Z, .1, .185), (.28, Z, .1, .185), (.4, Z, .08, .165)], "turq", .24); [octo(o, [(y - .012, Z, .105, .19), (y + .012, Z, .105, .19)], "oro", .24) for y in (-.36, .22)]
        guarda(o, en_plano((x + s * .1005, -.07, Z), (0, s, 0), (0, 0, 1), .5, .15), 6, "t_oro", "t_crema", "t_oro", .002, .002); o.caja((x, -.12, Z + .22), (.1, .24, .1), "grafito", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "laton", "lana") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "turq2", b=.004) for q in (1, -1)]
    # la mira es un disco solar calado
    c = V((0, .1, Z + .43)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .13])], .012, "grafito", 8); [tor(o, c, R, .005, m, "y", 30) for R, m in ((.13, "oro"), (.075, "grafito"), (.03, "oro"))]; [o.tubo([c + V([math.cos(a), 0, math.sin(a)]) * .03, c + V([math.cos(a), 0, math.sin(a)]) * .13], .003, "grafito", 6) for a in (math.pi * k / 4 for k in range(8))]; o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "oro", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); o.torno((x, .42, z), [(.048, 0), (.056, .02), (.056, .26), (.046, .28)], "crema" if k > 0 else "turq", "y", 20); [o.torno((x, .76 + i * .16, z), [(.032, -.012), (.043, -.008), (.043, .008), (.032, .012)], "oro", "y", 18) for i in range(4)]
            torno(o, (x, 1.88, z), [(.03, 0), (.042, .02), (.042, .12), (.058, .17), (.058, .2), (.044, .21), (.028, .08)], "oro", "y", 20); [o.mover(mat(rot("y", 45 * i + 22), (x, 2.07, z))) or prisma(o, [(-.01, .052), (.01, .052), (.003, .078), (-.003, .078)], .014, "oro", .002) or o.volver() for i in range(8)]; [o.caja((x + q * .042, 1.93 + i * .035, z), (.012, .016, .04), "negro", b=.002) for i in range(2) for q in (1, -1)]
        for y in (.98, 1.4): o.caja((s * .24, y, Z), (.05, .05, .26), "bronce", b=.01)


def construir(): return armar("NAS", dict(mg=nas_mg, obus=nas_obus, aa=nas_aa))
