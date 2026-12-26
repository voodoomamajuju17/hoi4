"""Armas fijas de HSN: sacadas de la cubierta de un barco. Escudos con forma de proa, blancos con la línea de flotación verde agua y
baranda de oro, ojos de buey, timones para apuntar, anclas por patas, cabos y salvavidas. Mismos huesos que fijas.py; los ejes están
repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from hsn_marineros import MATS as MATS0, gaviota, tridente, salvavidas, rollo, torpedo
from nas_yanakuna import caja, torno, disco
from shd_caudales import manguera
from efe_infantes import suave
from armas import prisma
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, manija, caja_municion, cinta, hoja
from fijas_shd import brida

EJE = dict(mg=(1.18, .06), obus=(1.36, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["blanca"].update(ba=.2, pan=1., pl=.4, r=.36, c=(188, 194, 187), c2=(172, 180, 173)); MATS["mar"].update(ba=.18, pan=1., pl=.35); MATS["mar2"].update(ba=.15); MATS["gris"].update(ba=.25, pan=1., pl=.35); MATS["goma"].update(ba=.8); MATS["oro"].update(ba=.05); MATS["agua"].update(em=.25)


def ojo(o, q, s=0, r=.05, n=(0, 1, 0)):
    """Ojo de buey sobre un plano que mira a n (±x o +y)."""
    q = V(q, float); n = V(n, float); e = "x" if abs(n[0]) > .5 else "y"; k = n[0] if e == "x" else n[1]
    torno(o, q, [(r * .7, k * .003), (r * .72, k * r * .22), (r * .96, k * r * .22), (r * 1.06, 0)], "oro", e, 26); o.cil(q + n * r * .06, r * .73, r * .1, "agua", e, 22); a1, a2 = (V([0, 1., 0]), V([0, 0, 1.])) if e == "x" else (V([1., 0, 0]), V([0, 0, 1.]))
    [o.bulon(q + n * r * .22 + (a1 * math.cos(a) + a2 * math.sin(a)) * r * .84, n, "acero", r * .1, r * .07) for a in (math.pi * k / 4 for k in range(8))]


def timon(o, c, R, eje, n=8):
    """Rueda de timón: aro doble, rayos con mango y cubo de oro."""
    c = V(c, float); u, w = (V([0, 1., 0]), V([0, 0, 1.])) if eje == "x" else (V([1., 0, 0]), V([0, 0, 1.])); tor(o, c, R, R * .085, "cabo", eje, 34, 9); tor(o, c, R * .9, R * .03, "oro", eje, 30, 6); o.cil(c, R * .24, R * .3, "oro", eje, 18, b=R * .05)
    for i in range(n): a = 2 * math.pi * i / n; d = u * math.cos(a) + w * math.sin(a); o.tubo([c + d * R * .2, c + d * R * .95], R * .04, "gris", 7); o.tubo([c + d * R * 1.04, c + d * R * 1.16, c + d * R * 1.4], R * .062, "cabo", 7)


def ancla(o, c, k, az):
    """Uña de ancla en la punta de una pata: cruz hacia afuera y dos brazos con pala."""
    o.mover(mat(giro(az), c)); o.tubo(suave([(.06, -k, .06), (.1, -k * .6, -.0), (.12, 0, -.02), (.1, k * .6, -.0), (.06, k, .06)], 3), k * .16, "gris", 9)
    for s in (1, -1): cerrada = [(.1, s * k * .72, .03), (.0, s * k * 1.05, .1), (.02, s * k * 1.32, .02)]; hoja(o, [cerrada[0], cerrada[2], cerrada[1], (.04, s * k * .8, .07)][::s], "gris", .018, .004)
    o.volver()


def proa(o, x0, x1, z0, z1, y, abre=.5, vuelo=.16, g=.024, barra=True, flot=.3):
    """Escudo de dos bandas que se abren como la proa de un barco: flotación de color, cinta de oro, obra blanca, amura baja y baranda."""
    H = z1 - z0; top = lambda u: z1 - H * .2 * u * u; f = lambda s, u, k, d=0.: V([s * (x0 + (x1 - x0) * u * (.8 + .2 * k)), y - abre * u ** 1.35 * (x1 - x0) + vuelo * k * k * (1 - .4 * u) + d, z0 + (top(u) - z0) * k + H * .1 * u * (1 - k)]); U = np.linspace(0, 1, 6)
    for s in (1, -1):
        for a, b in zip(U, U[1:]):
            for p, q, m in ((0., flot, "mar"), (flot, .66, "blanca"), (.66, 1., "blanca")): hoja(o, [f(s, a, p), f(s, b, p), f(s, b, q), f(s, a, q)], m, g, .002)
        o.tubo([f(s, u, flot, g * .62) for u in U], g * .24, "oro", 7); o.tubo([f(s, u, 0.) for u in U], g * .7, "gris", 8); o.tubo([f(s, 1, k) for k in (0, .3, .66, 1)], g * .7, "gris", 8); o.tubo([f(s, u, 1.) for u in U], g * .8, "gris", 8)
        for k in (0., .55): o.tubo([f(s, k + .1, p, -g) for p in (0, .3, .66, 1)], g * .65, "gris", 7)
        if barra: h = V([0, -.01, H * .14]); o.tubo(suave([f(s, .04, 1.)] + [f(s, u, 1.) + h for u in (.08, .4, .75, .94)] + [f(s, 1, 1.)], 2), g * .34, "oro", 7); [o.tubo([f(s, u, 1.), f(s, u, 1.) + h], g * .3, "oro", 6) for u in (.4, .7)]
    return f


def botella(o, x, y, z, r, L, m="blanca"): torno(o, (x, y, z), [(.0005, -L / 2), (r * .7, -L / 2 + r * .15), (r, -L / 2 + r * .5), (r, L / 2 - r * .8), (r * .6, L / 2 - r * .15), (r * .24, L / 2), (r * .24, L / 2 + r * .3)], m, "z", 24); [tor(o, (x, y, z + k * L), r, r * .1, "oro", "z", 24, 7) for k in (-.24, .16)]; o.cil((x, y, z + L / 2 + r * .45), r * .34, r * .34, "naranja", "z", 8, b=r * .06)


def aro(o, y, Z, r, m, L=.05, x=0.): o.torno((x, y, Z), [(r * .92, -L / 2), (r * 1.06, -L / 2 + L * .15), (r * 1.06, L / 2 - L * .15), (r * .92, L / 2)], m, "y", 28)


def hsn_mg(E):
    o = E("base"); o.torno((0, 0, 0), [(.28, -.05), (.28, .05), (.24, .09), (.13, .12), (.115, .3), (.1, .5), (.14, .58), (.15, .9)], "blanca", "z", 30); o.torno((0, 0, 0), [(.118, .16), (.121, .17), (.112, .4), (.108, .41)], "mar", "z", 30); [tor(o, (0, 0, z), r, .012, "oro", "z", 28, 8) for z, r in ((.14, .124), (.43, .108), (.6, .144), (.86, .152))]
    for a in (90, 210, 330): pata(o, a, (.12, .56), (.78, .1), .1, "blanca", (.16, .16, .06), "grafito"); r = math.radians(a); ancla(o, (math.cos(r) * .82, math.sin(r) * .82, .02), .13, a)
    for i in range(5): tor(o, (0, 0, .465 + i * .021), .107 + i * .004, .0112, "cabo", "z", 26, 7)
    salvavidas(o, (0, -.17, .32), .1, .026)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.15, 0), (.16, .03), (.13, .06), (.1, .08)], "grafito", "z", 26); o.caja((0, 0, .985), (.32, .22, .05), "gris", b=.014)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.08), (.1, 1.22), (.06, 1.27), (-.0, 1.27), (-.06, 1.22), (-.11, 1.08)], .036, "mar", .01, s * .15); o.cil((s * .176, Y, Z), .054, .03, "oro", "x", 24, b=.01); tridente(o, disco((s * .1692, .015, 1.055), (0, s, 0), (0, 0, 1), .045), "blanco", .001)
    f = proa(o, .14, .66, .74, 1.6, .4, .5, .16)
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .3, k, -.036)], .014, "grafito", 8) for z0, k in ((1.02, .3), (1.2, .7))]; ojo(o, f(s, .6, .82, .016), r=.045); gaviota(o, lambda x, y, d, s=s: f(s, .48 + s * x * .2, .5 + y * .13, .015 + d), "marca", .001)
    o.caja((0, .395, .83), (.3, .034, .16), "mar", b=.014); [o.tubo([(s * .13, .41, .74), (s * .13, .54, 1.58)], .015, "gris", 8) for s in (1, -1)]; o.caja((0, .55, 1.6), (.28, .03, .06), "gris", b=.01); timon(o, (.225, -.03, 1.06), .062, "x"); o.tubo([(.16, -.03, 1.06), (.225, -.03, 1.06)], .012, "grafito", 8)
    o = E("canon"); piel(o, [(-.42, 0, Z, .058, .07), (-.4, 0, Z, .074, .086), (-.05, 0, Z, .084, .096), (.16, 0, Z, .084, .096), (.24, 0, Z, .06, .068)], "blanca", 28, 3., "y"); cascara(o, [(-.36, 0, Z, .075, .087), (-.05, 0, Z, .084, .096), (.14, 0, Z, .084, .096)], "mar", 48, 132, .004, 14, 3., "y", .002); o.cil((0, Y, Z), .045, .31, "grafito", "x", 18); [cascara(o, [(y - .008, 0, Z, .079, .091), (y + .008, 0, Z, .079, .091)], "oro", 0, 359.9, .005, 28, 3., "y", .001) for y in (-.37, .17)]
    for s in (1, -1): [caja(o, (s * .083, -.3 + i * .034, Z), (.008, .013, .07), "negro", b=.002, r=rot("x", -24)) for i in range(6)]; ojo(o, (s * .083, .005 - .04, Z), r=.034, n=(s, 0, 0))
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "grafito", 8); tor(o, (0, .12, Z + .23), .058, .005, "oro", "y", 28); [o.tubo([V((0, .12, Z + .23)) + d * .012, V((0, .12, Z + .23)) + d * .058], .0022, "grafito", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno((0, .12, Z + .23), [(.0005, -.002), (.005, 0), (.0005, .002)], "luz", "y", 10)
    o.caja((0, -.34, Z + .13), (.05, .03, .06), "grafito", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "acero", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "gris", b=.016)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "acero", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "goma")
    o.caja((0, -.49, Z), (.05, .03, .035), "naranja", b=.008)
    o.torno((-.2, .0, Z - .05), [(.04, -.08), (.12, -.076), (.14, -.055), (.14, .055), (.12, .076), (.04, .08)], "naranja", "x", 32); [o.torno((-.2, 0, Z - .05), [(.137, a - .011), (.1435, a - .008), (.1435, a + .008), (.137, a + .011)], "blanca", "x", 32) for a in (-.03, .03)]; o.cil((-.281, 0, Z - .05), .085, .012, "blanca", "x", 28, b=.004); gaviota(o, disco((-.2875, 0, Z - .055), (0, -1, 0), (0, 0, 1), .06), "marca", .001); cinta(o, [(-.2, .05, Z + .085), (-.16, .05, Z + .12), (-.11, .05, Z + .09), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); o.torno((0, 0, Z), [(.044, .22), (.066, .24), (.068, .28), (.056, .92), (.05, .94), (.026, .95)], "gris", "y", 30); [aro(o, .31 + i * .068, Z, .0665 - .0012 * i, ("mar", "blanca")[i % 2], .046) for i in range(9)]; [brida(o, y, Z, .055, .086, .022, 8, 0, "oro") for y in (.265, .93)]
    cano(o, .95, [(.026, 0), (.026, .08), (.019, .1), (.018, .2)], "acero", 20, 0, Z); o.torno((0, 1.13, Z), [(.018, -.03), (.034, -.02), (.034, .03), (.05, .055), (.05, .1), (.043, .112), (.014, .112), (.012, .06)], "gris", "y", 8); o.cil((0, 1.21, Z), .013, .004, "negro", "y", 16); tor(o, (0, 1.105, Z), .034, .006, "oro", "y", 22, 7)
    hoja(o, [(-.012, .98, Z - .03), (.012, .98, Z - .03), (.012, 1.1, Z - .06), (-.012, 1.1, Z - .06)], "oro", .016, .004)


def hsn_obus(E):
    o = E("base"); plato(o, 1.5, .1, "blanca2", "mar2", 48, 12); o.torno((0, 0, .1), [(1.2, -.02), (1.2, .04), (1.14, .06), (1.06, .06), (1.04, .02)], "mar", "z", 48, cerrado=True); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); q0 = disco((0, -.76, .114), (1, 0, 0), (0, 1, 0), .24); gaviota(o, q0, "marca", .002); [o.tubo([(math.cos(a) * 1.4, math.sin(a) * 1.4, .1), (math.cos(a) * 1.4, math.sin(a) * 1.4, .2)], .02, "oro", 8) for a in (math.pi * k / 4 for k in (-1, 0, 1, 2, 3, 4, 5))]
    o.tubo([(math.cos(a) * 1.4, math.sin(a) * 1.4, .19 - .035 * abs(math.sin(a * 4)) + .01) for a in np.linspace(-math.pi / 4, math.pi * 5 / 4, 61)], .014, "cabo", 6)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            z = lambda y: .62 + (y + .1) * .2; L = [(-2.25, 0, .2, .07, .07), (-2.1, 0, .24, .085, .085), (-1.1, 0, .44, .09, .11), (-.1, 0, .62, .1, .13), (.15, 0, .64, .09, .11)]; piel(o, L, "blanca", 26, 3.4, "y"); cascara(o, L[1:4], "mar", 215, 325, .006, 14, 3.4, "y", .003)
            for y in (-.45, -1.1, -1.75): piel(o, [(y - .05, 0, z(y) - .01, .106, .124 + y * .01), (y + .05, 0, z(y) + .01, .106, .128 + y * .01)], "gris", 26, 3.4, "y"); [o.bulon((k * .107, y, z(y) + q), (k, 0, 0), "oro", .016, .01) for k in (1, -1) for q in (.05, -.05)]
            [ojo(o, (k * .098, y, z(y)), r=.05, n=(k, 0, 0)) for k in (1, -1) for y in (-.62, -.78, -.94)]
            o.caja((0, -2.2, .02), (.3, .16, .1), "grafito", b=.03); ancla(o, (0, -2.16, .02), .24, -90); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "grafito", 8)
        rueda(o, s * .96, .1, .62, .58, .22, "goma", "gris", 0, s); o.cil((s * .96, .1, .62), .45, .1, "mar2", "x", 32); torno(o, (s * 1.01, .1, .62), [(.45, 0), (.44, s * .03), (.36, s * .034)], "naranja", "x", 36); torno(o, (s * 1.01, .1, .62), [(.36, s * .02), (.3, s * .05), (.16, s * .09), (.0005, s * .1)], "blanca", "x", 32); [caja(o, (s * 1.034, .1 + math.cos(a) * .405, .62 + math.sin(a) * .405), (.016, .1, .092), "blanca", b=.004, r=rot("x", math.degrees(a) + 90)) for a in (math.pi * (k + .5) / 2 for k in range(4))]; gaviota(o, disco((s * 1.104, .1, .61), (0, s, 0), (0, 0, 1), .13), "marca", .001); [o.bulon((s * 1.075, .1 + math.cos(a) * .23, .62 + math.sin(a) * .23), (s, 0, 0), "oro", .02, .014) for a in (math.pi * k / 4 for k in range(8))]
        o.caja((s * .6, .1, .68), (.5, .16, .14), "gris", b=.04); prisma(o, [(-.32, .62), (.44, .62), (.42, .98), (.3, 1.2), (.24, Z + .13), (.1, Z + .19), (-.04, Z + .13), (-.12, 1.18), (-.24, .98)], .09, "mar", .02, s * .32); prisma(o, [(-.2, .7), (.34, .7), (.32, .94), (.18, 1.1), (-.0, 1.1), (-.16, .94)], .014, "blanca", .006, s * .368); tridente(o, disco((s * .3755, .07, .87), (0, s, 0), (0, 0, 1), .13), "marca", .002); o.cil((s * .4, Y, Z), .11, .09, "oro", "x", 32, b=.02); [o.bulon((s * .445, Y + math.cos(a) * .08, Z + math.sin(a) * .08), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
    o.caja((0, .05, .6), (.62, .7, .16), "gris", b=.05); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05); f = proa(o, .28, 1.02, .66, 1.94, .6, .5, .26, .036, True, .28)
    for s in (1, -1):
        hoja(o, [(0, .92, .7), (s * .32, .66, .64), (s * .32, .6, 1.0), (0, .74, 1.02)], "mar", .04, .012); o.tubo([(s * .4, .1, 1.05), f(s, .35, .4, -.055)], .022, "grafito", 8); o.tubo([(s * .4, .06, 1.2), f(s, .42, .78, -.055)], .02, "grafito", 8); ojo(o, f(s, .62, .84, .024), r=.062); gaviota(o, lambda x, y, d, s=s: f(s, .5 + s * x * .22, .49 + y * .13, .022 + d), "marca", .002)
        o.caja(f(s, .16, .84, .04), (.09, .05, .12), "oro", b=.02); o.caja(f(s, .16, .84, .067), (.06, .006, .085), "luz", b=.002)
    o.tubo([(0, .945, .7), (0, .765, 1.02)], .02, "oro", 8); timon(o, (-.46, -.16, 1.12), .15, "x"); timon(o, (.46, -.16, 1.02), .115, "x"); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "grafito", 8); o.tubo([(.44, -.16, 1.02), (.33, -.1, 1.04)], .02, "grafito", 8); o.caja((.56, -.06, 1.46), (.1, .16, .12), "gris", b=.02); torno(o, (.56, -.16, 1.48), [(.028, 0), (.034, .01), (.034, .14), (.04, .15), (.04, .3), (.046, .31), (.046, .34), (.03, .34)], "oro", "y", 20); o.cil((.56, -.158, 1.48), .026, .01, "vidrio", "y", 16)
    [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "oro", "blanca", eje="z") for i in range(4)]; salvavidas(o, (.0, -.52, .82), .17, .042); rollo(o, (.72, -1.2, .29), .17, .022, 5, "y")
    for s in (1, -1): botella(o, s * .28, -.42, .9, .085, .42)
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "grafito", "x", 24); S = [(-.42, 0, Z, .165, .185), (-.37, 0, Z, .195, .215), (.5, 0, Z, .195, .215), (.72, 0, Z, .165, .185), (.78, 0, Z, .14, .16)]; piel(o, S, "blanca", 32, 3.2, "y"); cascara(o, [(-.34, 0, Z, .195, .215), (.46, 0, Z, .195, .215)], "mar", 225, 315, .007, 16, 3.2, "y", .003); [cascara(o, [(y - .014, 0, Z, .194, .214), (y + .014, 0, Z, .194, .214)], "oro", 0, 359.9, .009, 34, 3.2, "y", .002) for y in (-.35, .48)]
    for s in (1, -1): [ojo(o, (s * .195, y, Z), r=.056, n=(s, 0, 0)) for y in (-.12, .06, .24)]; o.torno((s * .075, 0, Z + .26), [(.03, -.02), (.056, -.0), (.056, 1.2), (.03, 1.23)], "blanca", "y", 22); o.cil((s * .075, 1.32, Z + .26), .034, .3, "acero", "y", 18); [brida(o, y, Z + .26, .05, .072, .03, 8, s * .075, "oro") for y in (.02, 1.17)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "gris", b=.016)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "gris", b=.04); o.caja((0, -.6, Z), (.2, .14, .24), "acero", b=.02); timon(o, (0, -.7, Z), .09, "y"); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "naranja", "z", 14)
    cano(o, .3, [(.13, 0), (.13, .7), (.115, .74), (.104, 1.9), (.098, 2.3)], "blanca", 32, 0, Z); [aro(o, y, Z, r, m, w) for y, r, m, w in ((.92, .124, "mar", .16), (1.06, .121, "oro", .03), (1.5, .117, "mar", .12), (1.6, .116, "oro", .03), (1.4, .118, "oro", .03), (2.0, .112, "mar", .12), (2.1, .111, "oro", .03), (1.9, .113, "oro", .03))]
    o.torno((0, 0, Z), [(.1, 2.4), (.13, 2.42), (.13, 2.62), (.185, 2.7), (.185, 2.92), (.165, 2.98), (.1, 2.98), (.09, 2.8)], "gris", "y", 8); o.cil((0, 2.9, Z), .1, .01, "negro", "y", 24); aro(o, 2.44, Z, .135, "oro", .06)
    [caja(o, (math.cos(a) * .172, 2.81, Z + math.sin(a) * .172), (.012, .12, .05), "oro", b=.004, r=rot("y", -math.degrees(a))) for a in (math.pi * (k + .5) / 4 for k in range(8))]; [caja(o, (math.cos(a) * .122, 2.5 + i * .045, Z + math.sin(a) * .122), (.02, .02, .06), "negro", b=.004, r=rot("y", -math.degrees(a))) for i in range(3) for a in (0, math.pi, math.pi / 2, -math.pi / 2, math.pi / 4, math.pi * .75)]


def hsn_aa(E):
    o = E("base"); o.torno((0, 0, 0), [(.72, -.08), (.72, .06), (.66, .11), (.5, .13)], "blanca", "z", 40); tor(o, (0, 0, .06), .722, .016, "oro", "z", 44, 8)
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.3, .12), .17, "blanca", (.22, .22, .07), "grafito"); r = math.radians(a); ancla(o, (math.cos(r) * 1.33, math.sin(r) * 1.33, .02), .22, a)
    o.torno((0, 0, .1), [(.46, 0), (.48, .06), (.42, .18), (.38, .24), (.38, .34)], "mar", "z", 36); [tor(o, (0, 0, z), r, .014, "oro", "z", 40, 8) for z, r in ((.17, .482), (.36, .384))]; [tor(o, (0, 0, .385 + i * .03), .385, .016, "cabo", "z", 40, 7) for i in range(2)]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "blanca", 30, 3.2); cascara(o, [(.54, 0, 0, .466, .346), (.6, 0, 0, .48, .36), (.64, 0, 0, .47, .347)], "mar", 0, 359.9, .005, 36, 3.2, "z", .002)
    for s in (1, -1):
        prisma(o, [(-.32, .7), (.32, .7), (.28, 1.0), (.18, 1.26), (.14, Z + .1), (.07, Z + .16), (-.07, Z + .16), (-.14, Z + .1), (-.18, 1.26), (-.28, 1.0)], .09, "blanca", .018, s * .42); prisma(o, [(-.2, .78), (.2, .78), (.17, 1.0), (.08, 1.16), (-.08, 1.16), (-.17, 1.0)], .014, "mar", .005, s * .468); gaviota(o, disco((s * .4755, 0, .94), (0, s, 0), (0, 0, 1), .13), "blanco", .002); o.cil((s * .49, Y, Z), .115, .08, "oro", "x", 32, b=.02); [o.bulon((s * .53, Y + math.cos(a) * .085, Z + math.sin(a) * .085), (s, 0, 0), "acero", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "grafito", 8) for z in (1.0, 1.3)]; o.caja((s * .66, -.12, .84), (.28, .4, .24), "naranja", b=.04); [o.caja((s * .66, -.12, z), (.3, .42, .025), "blanca", b=.006) for z in (.75, .93)]; [vaina(o, (s * .66 - .1 + .067 * i, -.12, .95), .028, .3, "oro", "blanca", eje="z") for i in range(4)]; botella(o, s * .34, -.42, .86, .08, .42)
    f = proa(o, .52, 1.04, .72, 1.76, .43, .62, .2, .028, True, .28)
    for s in (1, -1): ojo(o, f(s, .55, .8, .018), r=.055); tridente(o, lambda x, y, d, s=s: f(s, .48 + s * x * .22, .48 + y * .13, .018 + d), "marca", .001)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "grafito", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "goma", 24, 2.6); cascara(o, [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)], "mar", 205, 335, .03, 14, 2.4)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "grafito", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006)
    timon(o, (.2, -.6, 1.12), .095, "y"); timon(o, (-.2, -.6, 1.12), .095, "y"); [o.tubo([(s * .2, -.58, 1.12), (s * .3, -.2, 1.02)], .018, "grafito", 8) for s in (1, -1)]
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "grafito", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "gris", b=.03)
    for s in (1, -1):
        x = s * .24; S = [(-.46, x, Z, .08, .155), (-.41, x, Z, .1, .185), (.28, x, Z, .1, .185), (.4, x, Z, .08, .165)]; piel(o, S, "blanca", 28, 3.4, "y"); cascara(o, S[1:3], "mar", 40, 140, .005, 16, 3.4, "y", .002); [cascara(o, [(y - .012, x, Z, .1, .185), (y + .012, x, Z, .1, .185)], "oro", 0, 359.9, .007, 30, 3.4, "y", .001) for y in (-.38, .25)]; [ojo(o, (x + s * .1, y, Z), r=.045, n=(s, 0, 0)) for y in (-.24, -.08, .08)]
        o.caja((x, -.12, Z + .22), (.1, .24, .1), "grafito", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "oro", "blanca") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "gris", b=.004) for q in (1, -1)]
    c = V((0, .1, Z + .43)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .13])], .012, "grafito", 8); [tor(o, c, R, .005, m, "y", 30) for R, m in ((.13, "oro"), (.075, "grafito"))]; [o.tubo([c + d * .02, c + d * .13], .003, "grafito", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno(c, [(.0005, -.004), (.009, 0), (.0005, .004)], "luz", "y", 12); o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "grafito", 8); tor(o, (0, -.4, Z + .45), .022, .006, "acero", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); [aro(o, .45 + i * .062, z, .046 - .0008 * i, ("mar", "blanca")[i % 2], .044, x) for i in range(9)]; aro(o, 1.02, z, .038, "oro", .03, x)
            o.torno((x, 1.88, z), [(.028, 0), (.04, .015), (.04, .08), (.058, .11), (.058, .19), (.05, .21), (.028, .21), (.026, .08)], "gris", "y", 8); aro(o, 1.885, z, .037, "oro", .02, x); o.cil((x, 2.06, z), .027, .004, "negro", "y", 14)
        for y in (1.1, 1.5): o.caja((s * .24, y, Z), (.05, .05, .26), "mar2", b=.012)


def construir(): return armar("HSN", dict(mg=hsn_mg, obus=hsn_obus, aa=hsn_aa))
