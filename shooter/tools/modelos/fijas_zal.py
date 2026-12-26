"""Armas fijas de ZAL: máquinas de taller sin un solo circuito. Planchas de caldera remachadas con la rueda dentada pintada, zunchos de latón,
ruedas de tren con rayos, volantes de válvula, manómetros y las bocas en forma de chimenea. Mismos huesos que fijas.py; los ejes están
repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from zal_obreros import MATS as MATS0, engranaje, tartan, reloj, rollo
from nas_yanakuna import caja, torno, disco, en_plano, lienzo
from efe_infantes import suave
from armas import prisma
from fijas import ESC, CLASES, armar, en, giro, rueda, plato, pata, cano, vaina, volante, manija, caja_municion, cinta, hoja
from fijas_shd import brida

EJE = dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}
MATS["chapa"] = dict(c=(78, 88, 66), c2=(60, 69, 52), cm=.3, cu=.52, cb=.05, r=.52, me=.15, g=.7, s=1., ba=.25, pan=1., pl=.4, fi=(134, 108, 80)); MATS["roja"] = dict(c=(132, 34, 32), c2=(108, 27, 27), cm=.3, cu=.5, cb=.06, r=.5, me=.1, g=.6, s=.95, ba=.2, pan=1., pl=.35, fi=(150, 112, 92))
MATS["bronce"] = MATS["laton"]; MATS["hierro"].update(ba=.25, pan=1., pl=.35, g=.6); MATS["goma"].update(ba=.8); MATS["madera"].update(ba=.12); MATS["cobre"].update(pan=1.4, pl=.3)


def anillo(o, c, R, n, m="laton", r=.012, eje="z", a0=0.):
    """Bulones en ronda, mirando para afuera."""
    x, y, z = c
    for a in np.linspace(0, 2 * math.pi, n + 1)[:-1] + a0: d = V([math.cos(a), math.sin(a), 0]) if eje == "z" else V([math.cos(a), 0, math.sin(a)]) if eje == "y" else V([0, math.cos(a), math.sin(a)]); o.bulon(V(c) + d * R, d, m, r, r * .7)


def zuncho(o, y, z, r, w, x=0., n=12, m="laton", b="hierro"): torno(o, (x, y, z), [(r * .97, -w / 2), (r * 1.06, -w * .42), (r * 1.06, w * .42), (r * .97, w / 2)], m, "y", 32); anillo(o, (x, y, z), r * 1.055, n, b, w * .2, "y")


def blindaje(o, x0, x1, z0, z1, y, abre=.45, inclina=.12, g=.03, R=.13):
    """Escudo de planchas de caldera: dos hojas plegadas por lado, tapajuntas y remaches. Devuelve su cara f(s, u, k, d)."""
    f = lambda s, u, k, d=0.: V([s * (x0 + (x1 - x0) * u * (1 - .1 * max(0., k - .7) / .3)), y - abre * max(0., u - .52) * (x1 - x0) - inclina * k + d, z0 + (z1 - z0) * (k * (1 - .13 * max(0., u - .52) / .48) + .1 * max(0., u - .52) / .48 * (1 - k))]); U, K = (0., .52, 1.), (0., .42, 1.)
    for s in (1, -1):
        for i in range(2):
            for j in range(2): hoja(o, [f(s, U[i], K[j]), f(s, U[i + 1], K[j]), f(s, U[i + 1], K[j + 1]), f(s, U[i], K[j + 1])], "chapa" if (i + j) % 2 == 0 or j else "roja", g, .003)
        for a, b in (((.52, 0), (.52, 1)), ((0, .42), (.52, .42)), ((.52, .42), (1, .42))): P, Q = (f(s, *a, g * .6), f(s, *b, g * .6)); o.tubo([P, Q], g * .55, "hierro", 6)
        L = [f(s, u, 0) for u in U] + [f(s, 1, k) for k in K[1:]] + [f(s, u, 1) for u in (.52, 0.)] + [f(s, 0, 0)]; o.tubo(L, g * .62, "laton", 8)
        for u, k in [(u, k) for u in (.07, .19, .31, .43, .6, .72, .84, .94) for k in (.06, .36, .48, .94)] + [(u, k) for u in (.05, .47, .57, .95) for k in (.16, .26, .58, .68, .78, .87)]: p = f(s, u, k, g * .5); o.bulon(p, (0, 1, 0), "laton", g * .4, g * .3)
        q = f(s, .26, .71, g * .5 + .002); t = f(s, .26, .72) - f(s, .26, .7); t /= np.linalg.norm(t); engranaje(o, disco(q, (-1, 0, 0), t, R), 0., .0012); [o.malla([f(s, a, b, g * .5 + .0015), f(s, a + .1, b, g * .5 + .0015), f(s, a + .1 + .09, b + .24, g * .5 + .0015), f(s, a + .09, b + .24, g * .5 + .0015)][::1 if s < 0 else -1], [(0, 1, 2, 3)], "k_blanco") for a, b in ((.6, .1), (.76, .1))]
        for u in (.12, .8): o.tubo([f(s, u, k, -g) for k in (.05, .95)], g * .6, "hierro", 7)
    return f


def zal_mg(E):
    o = E("base"); o.torno((0, 0, 0), [(.26, -.05), (.26, .05), (.2, .09), (.12, .12), (.1, .3), (.095, .5), (.13, .58), (.15, .9)], "hierro", "z", 30); [torno(o, (0, 0, z), [(r, -.022), (r + .014, -.018), (r + .014, .018), (r, .022)], "laton", "z", 30) for z, r in ((.6, .134), (.87, .148), (.34, .1))]; anillo(o, (0, 0, .05), .255, 12, r=.014); [anillo(o, (0, 0, z), r, 10, "hierro", .008) for z, r in ((.6, .147), (.87, .161))]
    for a in (90, 210, 330): pata(o, a, (.12, .56), (.82, .1), .1, "chapa", (.22, .22, .06), "hierro"); o.mover(mat(giro(a))); [o.bulon((.25 + i * .12, s * (.056 - i * .003), .46 - i * .079), (0, s, 0), "laton", .012, .009) for i in range(5) for s in (1, -1)]; o.volver()
    engranaje(o, lambda x, y, d: V([math.sin(-x * .6) * (.146 + d), math.cos(x * .6) * (.146 + d), .735 + y * .085]), .0, .0012); engranaje(o, lambda x, y, d: V([math.sin(x * .6) * (.146 + d), -math.cos(x * .6) * (.146 + d), .735 + y * .085]), .0, .0012)
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.15, 0), (.16, .03), (.13, .06), (.1, .08)], "grafito", "z", 26); o.caja((0, 0, .985), (.32, .22, .05), "hierro", b=.014)
    for s in (1, -1): prisma(o, [(-.1, .98), (.12, .98), (.13, 1.08), (.1, 1.22), (.06, 1.27), (-.0, 1.27), (-.06, 1.22), (-.11, 1.08)], .036, "roja", .01, s * .15); o.cil((s * .176, Y, Z), .054, .03, "laton", "x", 24, b=.01); [o.bulon((s * .191, Y + math.cos(a) * .038, Z + math.sin(a) * .038), (s, 0, 0), "hierro", .008, .005) for a in (math.pi * k / 3 for k in range(6))]; [o.bulon((s * .168, y, 1.03), (s, 0, 0), "laton", .009, .006) for y in (-.07, .01, .09)]
    f = blindaje(o, .12, .66, .7, 1.7, .46, .5, .12, .026, .115)
    for s in (1, -1): [o.tubo([(s * .15, .02, z0), f(s, .12, k, -.03)], .015, "hierro", 8) for z0, k in ((1.02, .3), (1.2, .55))]
    o.caja((0, .44, .82), (.25, .034, .2), "roja", b=.012); [o.bulon((x, .458, z), (0, 1, 0), "laton", .011, .008) for x in (-.09, 0, .09) for z in (.75, .89)]; volante(o, (.215, -.02, 1.02), .055, "x", "roja", .007, 5)
    o = E("canon"); piel(o, [(-.42, 0, Z, .058, .07), (-.4, 0, Z, .074, .086), (-.05, 0, Z, .08, .092), (.16, 0, Z, .08, .092), (.22, 0, Z, .062, .07)], "hierro", 28, 3.8, "y"); o.cil((0, Y, Z), .045, .31, "laton", "x", 18); [cascara(o, [(y - .01, 0, Z, .079, .091), (y + .01, 0, Z, .079, .091)], "laton", 0, 359.9, .005, 28, 3.8, "y", .001) for y in (-.35, -.02, .15)]
    for s in (1, -1): [o.bulon((s * .0795, y, Z + q), (s, 0, 0), "laton", .0075, .0055) for y in (-.3, -.24, -.18, -.12, -.06) for q in (.05, -.05)]; engranaje(o, disco((s * .0805, -.18, Z), (0, s, 0), (0, 0, 1), .034), .0002, .0006, "laton", None)
    o.caja((0, -.12, Z + .096), (.08, .26, .016), "hierro", b=.004); reloj(o, (.045, -.27, Z + .135), .03, "y", -1); o.tubo([(.045, -.26, Z + .11), (.045, -.24, Z + .08)], .007, "cobre", 7)
    o.tubo([(0, .12, Z + .09), (0, .12, Z + .17)], .007, "hierro", 8); tor(o, (0, .12, Z + .23), .058, .005, "laton", "y", 28); [o.tubo([V((0, .12, Z + .23)) + d * .012, V((0, .12, Z + .23)) + d * .058], .0022, "hierro", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno((0, .12, Z + .23), [(.0005, -.002), (.005, 0), (.0005, .002)], "luz", "y", 10)
    o.caja((0, -.34, Z + .13), (.03, .03, .06), "hierro", b=.006); tor(o, (0, -.34, Z + .2), .022, .006, "laton", "y", 18); o.caja((0, -.44, Z), (.17, .05, .13), "roja", b=.016)
    for s in (1, -1): [o.tubo([(s * .07, -.45, Z + q), (s * .1, -.52, Z + q * 1.25)], .011, "laton", 8) for q in (.05, -.05)]; manija(o, s * .1, -.525, Z - .005, .13, "madera")
    o.caja((0, -.49, Z), (.05, .03, .035), "laton", b=.008)
    c = (-.26, .0, Z - .05); torno(o, c, [(.0005, -.075), (.13, -.074), (.142, -.06), (.142, .06), (.13, .074), (.0005, .075)], "laton", "x", 36); [tor(o, (c[0] + q, c[1], c[2]), .14, .007, "hierro", "x", 36, 7) for q in (.055, -.055)]; engranaje(o, disco((c[0] - .076, c[1], c[2]), (0, -1, 0), (0, 0, 1), .085), 0., .0012); [o.bulon((c[0] - .074, c[1] + math.cos(a) * .115, c[2] + math.sin(a) * .115), (-1, 0, 0), "hierro", .009, .006) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]; o.tubo([(-.08, -.02, Z - .07), (-.19, -.01, Z - .05)], .018, "hierro", 8); cinta(o, [(-.21, .02, Z + .085), (-.17, .03, Z + .12), (-.12, .04, Z + .1), (-.08, .05, Z + .04)], .0115, .15)
    o = E("culata"); o.torno((0, 0, Z), [(.044, .22), (.066, .24), (.068, .28), (.068, .88), (.058, .92), (.026, .93)], "chapa", "y", 30); [o.tubo([(math.cos(a) * .0685, .3, Z + math.sin(a) * .0685), (math.cos(a) * .0685, .86, Z + math.sin(a) * .0685)], .0055, "hierro", 6) for a in np.linspace(0, 2 * math.pi, 15)[:-1]]; [zuncho(o, y, Z, .0725, .03, 0., 10) for y in (.29, .48, .67, .86)]
    torno(o, (0, .38, Z + .066), [(.014, 0), (.014, .02), (.009, .026), (.009, .036), (.016, .04), (.016, .05), (.0005, .052)], "laton", "z", 14); o.tubo(suave([(0, .8, Z - .068), (.03, .74, Z - .13), (.05, .5, Z - .15), (.07, .3, Z - .11)], 5), .011, "goma", 8)
    cano(o, .92, [(.026, 0), (.026, .06), (.019, .08), (.018, .23)], "acero", 20, 0, Z); torno(o, (0, 1.13, Z), [(.018, -.02), (.038, -.016), (.038, -.002), (.028, .002), (.028, .05), (.036, .056), (.05, .1), (.046, .112), (.014, .112), (.012, .05)], "laton", "y", 26); o.cil((0, 1.215, Z), .013, .004, "negro", "y", 16); [o.caja((s * .0275, 1.14 + i * .015, Z), (.005, .008, .024), "negro", b=.002) for i in range(3) for s in (1, -1)]


def rueda_tren(o, x, y, z, R, w, s):
    """Rueda de locomotora: llanta de acero con pestaña, rayos y contrapeso."""
    o.torno((x, y, z), [(R * .8, -w / 2), (R * .94, -w / 2), (R, -w * .4), (R, w * .4), (R * .94, w / 2), (R * .8, w / 2)], "goma", "x", 40, cerrado=True)
    for i in range(24): o.mover(mat(giro(15 * i, "x"), (x, y, z))); o.caja((0, 0, R), (w * .9, R * .1, .03), "goma", b=.01); o.volver()
    torno(o, (x, y, z), [(R * .82, -w * .42), (R * .82, w * .42)], "hierro", "x", 40); o.torno((x, y, z), [(R * .72, -w * .36), (R * .83, -w * .4), (R * .83, w * .4), (R * .72, w * .36)], "roja", "x", 40, cerrado=True)
    for i in range(12): a = 2 * math.pi * i / 12; c, q = math.cos(a), math.sin(a); o.tubo([(x, y + c * R * .16, z + q * R * .16), (x, y + c * R * .75, z + q * R * .75)], w * .13, "roja", 8)
    A = [math.radians(g) for g in np.linspace(236, 304, 8)]; hoja_ = [(math.cos(a) * R * .76, math.sin(a) * R * .76) for a in A] + [(math.cos(a) * R * .5, math.sin(a) * R * .5) for a in A[::-1]]; prisma(o, [(y + p, z + q) for p, q in hoja_], w * .5, "roja", .01, x)
    torno(o, (x, y, z), [(R * .26, -s * w * .4), (R * .26, s * w * .45), (R * .2, s * w * .6), (R * .09, s * w * .68), (.0005, s * w * .7)], "laton", "x", 26); [o.bulon((x + s * w * .55, y + math.cos(a) * R * .225, z + math.sin(a) * R * .225), (s, 0, 0), "hierro", .018, .014) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]


def zal_obus(E):
    o = E("base"); plato(o, 1.5, .1, "chapa", "hierro", 48, 12); o.torno((0, 0, .1), [(1.2, -.02), (1.2, .04), (1.14, .06), (1.06, .06), (1.04, .02)], "hierro", "z", 48, cerrado=True); o.torno((0, 0, .1), [(.5, 0), (.5, .05), (.4, .08)], "grafito", "z", 32); engranaje(o, disco((0, -.77, .113), (1, 0, 0), (0, 1, 0), .24), .001, .0015); [o.bulon((math.cos(a) * 1.35, math.sin(a) * 1.35, .108), (0, 0, 1), "laton", .024, .015) for a in np.linspace(0, 2 * math.pi, 37)[:-1]]
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)):
            z = lambda y: .62 + (y + .1) * .2; L = [(-2.25, 0, .2, .07, .07), (-2.1, 0, .24, .085, .085), (-1.1, 0, .44, .09, .11), (-.1, 0, .62, .1, .13), (.15, 0, .64, .09, .11)]; piel(o, L, "chapa", 24, 5., "y")
            for y in (-.45, -1.1, -1.75): piel(o, [(y - .05, 0, z(y) - .01, .104, .122 + y * .01), (y + .05, 0, z(y) + .01, .104, .126 + y * .01)], "laton", 24, 5., "y"); [o.bulon((k * .105, y, z(y) + q), (k, 0, 0), "hierro", .016, .01) for k in (1, -1) for q in (.05, -.05)]
            for k in (1, -1): [o.bulon((k * .097, y, z(y) + q), (k, 0, 0), "laton", .013, .009) for y in np.arange(-1.62, -.12, .13) if min(abs(y - c) for c in (-.45, -1.1)) > .08 for q in (.055, -.055)]
            o.caja((0, -2.2, .02), (.34, .16, .12), "hierro", b=.03); hoja(o, [(-.2, -2.3, -.1), (.2, -2.3, -.1), (.2, -2.24, .26), (-.2, -2.24, .26)], "acero", .03, .01); o.tubo([(0, -2.0, .32), (s * .16, -2.05, .4), (s * .16, -2.2, .38)], .016, "madera", 8)
        rueda_tren(o, s * .96, .1, .62, .58, .2, s); o.caja((s * .6, .1, .68), (.5, .16, .14), "hierro", b=.04); [torno(o, (s * x, .1, .62), [(.07, -.02), (.085, -.014), (.085, .014), (.07, .02)], "laton", "x", 22) for x in (.82,)]
        prisma(o, [(-.32, .62), (.44, .62), (.42, .98), (.3, 1.2), (.24, Z + .13), (.1, Z + .19), (-.04, Z + .13), (-.12, 1.18), (-.24, .98)], .09, "roja", .02, s * .32); [o.bulon((s * .365, y, zz), (s, 0, 0), "laton", .017, .011) for y, zz in ((-.24, .7), (-.1, .7), (.06, .7), (.22, .7), (.36, .7), (-.19, .96), (.35, .96), (-.08, 1.16), (.26, 1.18))]; engranaje(o, disco((s * .3655, .07, .92), (0, s, 0), (0, 0, 1), .13), .001, .0012, "k_blanco", None)
        o.cil((s * .4, Y, Z), .11, .09, "laton", "x", 32, b=.02); [o.bulon((s * .445, Y + math.cos(a) * .08, Z + math.sin(a) * .08), (s, 0, 0), "hierro", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
    o.caja((0, .05, .6), (.62, .7, .16), "hierro", b=.05); o.caja((0, .05, .3), (.5, .5, .5), "grafito", b=.05); f = blindaje(o, .28, 1.06, .68, 1.94, .74, .55, .22, .036, .16)
    for s in (1, -1): hoja(o, [(0, .92, .7), (s * .32, .72, .64), (s * .32, .68, 1.0), (0, .76, 1.02)], "chapa", .04, .012); [o.bulon((s * x, .925 - x * .625 + .004 - (zz - .7) * .42, zz), (0, 1, .1), "laton", .015, .01) for x in (.07, .17, .27) for zz in (.75, .93)]; o.tubo([(s * .4, .1, 1.05), f(s, .12, .3, -.055)], .022, "hierro", 8); o.tubo([(s * .4, .06, 1.2), f(s, .12, .62, -.055)], .02, "hierro", 8)
    volante(o, (-.46, -.16, 1.12), .17, "x", "roja", .016, 5); volante(o, (.46, -.16, 1.02), .13, "x", "roja", .014, 5); o.tubo([(-.44, -.16, 1.12), (-.33, -.1, 1.1)], .02, "hierro", 8); o.tubo([(.44, -.16, 1.02), (.33, -.1, 1.04)], .02, "hierro", 8); o.caja((.56, -.06, 1.46), (.1, .16, .12), "hierro", b=.02); torno(o, (.56, -.16, 1.48), [(.03, 0), (.034, .02), (.034, .22), (.042, .25), (.042, .3)], "laton", "y", 18); o.cil((.56, -.165, 1.48), .026, .01, "vidrio", "y", 16)
    [vaina(o, (-.68 - (i % 2) * .15 + .075, -1.1 - (i // 2) * .16, .12), .06, .56, "laton", "hierro", eje="z") for i in range(4)]; rollo(o, (0, -.46, .82), .5, .09)
    # caldera chica al costado, con manómetro y brasas
    c = (.72, -1.18, .12); o.torno(c, [(.0005, 0), (.17, .002), (.18, .02), (.18, .44), (.15, .52), (.07, .57), (.06, .6), (.06, .8), (.075, .82), (.075, .86), (.045, .86), (.04, .7)], "cobre", "z", 34, tapas=False); [(torno(o, (c[0], c[1], q), [(.176, -.02), (.19, -.016), (.19, .016), (.176, .02)], "laton", "z", 34), anillo(o, (c[0], c[1], q), .189, 14, "hierro", .009)) for q in (.16, .34, .54)]; reloj(o, (c[0] - .06, c[1] - .183, .45), .045, "y", -1); o.caja((c[0], c[1] - .176, .25), (.15, .03, .09), "hierro", b=.01); [o.caja((c[0], c[1] - .1925, .225 + i * .02), (.11, .004, .011), "brasa", b=.002) for i in range(3)]
    o.tubo(suave([(c[0] - .12, c[1] + .13, .42), (.5, -.8, .42), (.38, -.45, .6), (.3, -.3, .9)], 6), .022, "cobre", 9)
    o = E("canon"); o.cil((0, Y, Z), .075, .78, "hierro", "x", 24); piel(o, [(-.42, 0, Z, .165, .185), (-.37, 0, Z, .195, .215), (.5, 0, Z, .195, .215), (.72, 0, Z, .165, .185), (.78, 0, Z, .14, .16)], "chapa", 30, 4.4, "y")
    for y in (-.34, .06, .47): cascara(o, [(y - .022, 0, Z, .194, .214), (y + .022, 0, Z, .194, .214)], "laton", 0, 359.9, .008, 34, 4.4, "y", .002); [o.bulon((s * .202, y, Z + q), (s, 0, 0), "hierro", .013, .009) for s in (1, -1) for q in (-.13, 0, .13)]
    for s in (1, -1): engranaje(o, disco((s * .196, .265, Z), (0, s, 0), (0, 0, 1), .12), .001, .0012); [o.bulon((s * .195, y, Z + q), (s, 0, 0), "laton", .012, .009) for y in (-.27, -.18, -.09, 0.) for q in (.13, -.13)]; o.torno((s * .075, 0, Z + .26), [(.03, -.02), (.056, -.0), (.056, 1.2), (.03, 1.23)], "cobre", "y", 24); o.cil((s * .075, 1.32, Z + .26), .034, .3, "acero", "y", 18); [brida(o, y, Z + .26, .05, .076, .035, 8, s * .075, "laton") for y in (.02, .6, 1.17)]
    o.caja((0, .2, Z + .21), (.2, .4, .05), "hierro", b=.016); reloj(o, (0, -.13, Z + .3), .05, "y", -1); o.tubo([(0, -.11, Z + .26), (0, -.06, Z + .2)], .012, "cobre", 8)
    o = E("culata"); o.caja((0, -.52, Z), (.3, .26, .32), "hierro", b=.04); [o.bulon((x, -.652, Z + q), (0, -1, 0), "laton", .017, .011) for x in (-.115, .115) for q in (.12, -.12)]; o.caja((0, -.6, Z), (.2, .14, .24), "acero", b=.02); volante(o, (0, -.7, Z), .1, "y", "roja", .012, 5); o.tubo([(.15, -.52, Z + .06), (.24, -.55, Z + .08), (.26, -.6, Z + .2)], .015, "acero", 8); o.torno((.265, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "madera", "z", 14)
    cano(o, .3, [(.15, 0), (.15, .72), (.128, .76), (.118, 1.4), (.108, 1.44), (.1, 2.3)], "chapa", 34, 0, Z); brida(o, 1.02, Z, .12, .172, .045, 12, 0, "laton"); [zuncho(o, y, Z, r, .05, 0., 12) for y, r in ((1.28, .123), (1.72, .108), (1.98, .106), (2.24, .104))]; [o.cil((0, y, Z), r, .07, m, "y", 32, b=.003) for y, r, m in ((1.42, .1235, "k_rojo"), (1.49, .1235, "k_blanco"), (1.56, .1235, "k_rojo"))]
    torno(o, (0, 0, Z), [(.1, 2.36), (.15, 2.38), (.15, 2.44), (.125, 2.46), (.125, 2.72), (.15, 2.75), (.2, 2.9), (.205, 2.98), (.1, 2.98), (.09, 2.8)], "laton", "y", 34); o.cil((0, 2.9, Z), .1, .01, "negro", "y", 24); tor(o, (0, 2.965, Z), .195, .016, "hierro", "y", 36, 8); anillo(o, (0, 2.41, Z), .149, 12, "hierro", .013, "y")
    [caja(o, (math.cos(a) * .121, 2.515 + i * .075, Z + math.sin(a) * .121), (.016, .042, .055), "negro", b=.006, r=rot("y", -math.degrees(a))) for i in range(3) for a in (math.pi * (k + .5) / 4 for k in range(8))]


def zal_aa(E):
    o = E("base"); o.torno((0, 0, 0), [(.72, -.08), (.72, .06), (.66, .11), (.5, .13)], "hierro", "z", 40); [o.bulon((math.cos(a) * .6, math.sin(a) * .6, .118), (0, 0, 1), "laton", .022, .014) for a in np.linspace(0, 2 * math.pi, 21)[:-1]]
    for a in (45, 135, 225, 315): pata(o, a, (.3, .3), (1.36, .12), .17, "chapa", (.32, .32, .07), "hierro"); o.mover(mat(giro(a))); [o.bulon((.5 + i * .16, s * (.096 - i * .007), .275 - i * .027), (0, s, 0), "laton", .016, .011) for i in range(5) for s in (1, -1)]; o.volver()
    o.torno((0, 0, .1), [(.46, 0), (.48, .06), (.42, .18), (.38, .24), (.38, .34)], "roja", "z", 36); [(torno(o, (0, 0, z), [(r - .01, -.022), (r + .012, -.016), (r + .012, .016), (r - .01, .022)], "laton", "z", 40), anillo(o, (0, 0, z), r + .011, 20, "hierro", .009)) for z, r in ((.17, .478), (.41, .382))]
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .44), [(.42, 0), (.44, .03), (.44, .09), (.36, .13)], "grafito", "z", 36); piel(o, [(.52, 0, 0, .46, .34), (.6, 0, 0, .48, .36), (.74, 0, 0, .44, .3)], "chapa", 28, 4.4)
    for s in (1, -1):
        prisma(o, [(-.32, .7), (.32, .7), (.28, 1.0), (.18, 1.26), (.14, Z + .1), (.07, Z + .16), (-.07, Z + .16), (-.14, Z + .1), (-.18, 1.26), (-.28, 1.0)], .09, "roja", .018, s * .42); engranaje(o, disco((s * .4655, 0, .97), (0, s, 0), (0, 0, 1), .15), .001, .0014, "k_blanco", None); [o.bulon((s * .465, y, z), (s, 0, 0), "laton", .017, .011) for y, z in ((-.25, .77), (-.08, .77), (.08, .77), (.25, .77), (-.2, 1.1), (.2, 1.1), (-.13, 1.28), (.13, 1.28))]; o.cil((s * .49, Y, Z), .115, .08, "laton", "x", 32, b=.02); [o.bulon((s * .53, Y + math.cos(a) * .085, Z + math.sin(a) * .085), (s, 0, 0), "hierro", .016, .01) for a in (math.pi * k / 4 for k in range(8))]
        [o.tubo([(s * .46, .1, z), (s * .68, .33, z + .08)], .022, "hierro", 8) for z in (1.0, 1.3)]; o.caja((s * .66, -.12, .84), (.24, .38, .22), "madera", b=.012); [o.caja((s * .66, -.12, z), (.25, .39, .026), "laton", b=.005) for z in (.76, .92)]; [vaina(o, (s * .66 - .1 + .067 * i, -.12, .95), .028, .3, "laton", "hierro", eje="z") for i in range(4)]
    f = blindaje(o, .52, 1.1, .76, 1.76, .48, .55, .16, .03, .12)
    o.tubo([(0, -.3, .66), (0, -.72, .62), (0, -.92, .8)], .04, "hierro", 10); piel(o, [(.8, 0, -.95, .19, .17), (.83, 0, -.95, .21, .19), (.86, 0, -.95, .19, .17)], "cuero", 24, 2.6); G = [(.86, 0, -.95, .2, .18), (1.12, 0, -.97, .2, .2)]; cascara(o, G, "madera", 205, 335, .03, 14, 2.4); o.tubo([(math.cos(math.radians(a)) * .205, -.96 + math.sin(math.radians(a)) * .205, 1.13) for a in np.linspace(205, 335, 12)], .02, "laton", 7)
    for s in (1, -1): o.tubo([(0, -.7, .64), (s * .2, -.62, .5), (s * .2, -.5, .46)], .02, "hierro", 8); o.caja((s * .2, -.5, .46), (.1, .2, .02), "acero", b=.006)
    volante(o, (.2, -.6, 1.12), .11, "y", "roja", .012, 5); volante(o, (-.2, -.6, 1.12), .11, "y", "roja", .012, 5); [o.tubo([(s * .2, -.58, 1.12), (s * .3, -.2, 1.02)], .018, "hierro", 8) for s in (1, -1)]; o.caja((0, -.36, .82), (.3, .06, .16), "hierro", b=.014); [reloj(o, (x, -.395, .83), .05, "y", -1) for x in (-.075, .075)]
    o = E("canon"); o.cil((0, Y, Z), .06, .9, "hierro", "x", 24); o.caja((0, -.1, Z), (.3, .5, .1), "hierro", b=.03)
    for s in (1, -1):
        x = s * .24; piel(o, [(-.46, x, Z, .08, .155), (-.41, x, Z, .1, .185), (.28, x, Z, .1, .185), (.4, x, Z, .08, .165)], "chapa", 26, 4.6, "y"); [cascara(o, [(y - .016, x, Z, .1, .185), (y + .016, x, Z, .1, .185)], "laton", 0, 359.9, .006, 30, 4.6, "y", .001) for y in (-.37, -.07, .24)]; [o.bulon((x + s * .1, y, Z + q), (s, 0, 0), "laton", .012, .009) for y in (-.31, -.22, -.13, .0, .09, .18) for q in (.13, -.13)]; engranaje(o, disco((x + s * .101, .085, Z), (0, s, 0), (0, 0, 1), .095), .001, .001)
        o.caja((x, -.12, Z + .22), (.1, .24, .1), "hierro", b=.015); [vaina(o, (x, -.24, Z + .29 + i * .062), .026, .34, "laton", "hierro") for i in range(3)]; [o.caja((x + q * .045, -.12, Z + .35), (.012, .2, .19), "laton", b=.004) for q in (1, -1)]
    c = V((0, .1, Z + .43)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .13])], .012, "hierro", 8); [tor(o, c, R, .005, m, "y", 30) for R, m in ((.13, "laton"), (.075, "hierro"))]; [o.tubo([c + d * .02, c + d * .13], .003, "hierro", 6) for d in (V([1., 0, 0]), V([-1., 0, 0]), V([0, 0, 1.]), V([0, 0, -1.]))]; o.torno(c, [(.0005, -.004), (.009, 0), (.0005, .004)], "luz", "y", 12); o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .42)], .01, "hierro", 8); tor(o, (0, -.4, Z + .45), .022, .006, "laton", "y", 18)
    o = E("culata")
    for s in (1, -1):
        for k in (1, -1):
            x, z = s * .24, Z + k * .1; cano(o, .36, [(.046, 0), (.046, .16), (.036, .2), (.029, 1.4), (.027, 1.56)], "acero", 20, x, z); torno(o, (x, .42, z), [(.044, 0), (.062, .02), (.062, .56), (.04, .6)], "roja" if k > 0 else "chapa", "y", 22); [torno(o, (x, y, z), [(.06, -.013), (.068, -.01), (.068, .01), (.06, .013)], "laton", "y", 22) for y in (.46, .72, .97)]; [o.tubo([(x + math.cos(a) * .0625, .49, z + math.sin(a) * .0625), (x + math.cos(a) * .0625, .94, z + math.sin(a) * .0625)], .005, "hierro", 5) for a in np.linspace(0, 2 * math.pi, 11)[:-1]]
            torno(o, (x, 1.84, z), [(.03, 0), (.05, .004), (.05, .03), (.038, .036), (.038, .15), (.046, .16), (.066, .22), (.064, .245), (.028, .245), (.026, .1)], "laton", "y", 22); o.cil((x, 2.05, z), .027, .004, "negro", "y", 14); [o.caja((x + q * .0375, 1.9 + i * .03, z), (.006, .014, .03), "negro", b=.002) for i in range(3) for q in (1, -1)]
        for y in (1.12, 1.5): o.caja((s * .24, y, Z), (.05, .05, .26), "hierro", b=.012); [o.bulon((s * .24 + q * .025, y, Z + e), (q, 0, 0), "laton", .011, .008) for q in (1, -1) for e in (.06, -.06)]


def construir(): return armar("ZAL", dict(mg=zal_mg, obus=zal_obus, aa=zal_aa))
