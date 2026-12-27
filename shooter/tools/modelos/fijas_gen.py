"""Armas fijas de los pueblos sin gobierno (GEN): lo que se pudo soldar. Cubiertas de tractor, carteles de ruta por escudo, bolsas de arena,
cajones y una butaca de auto. Mismos huesos que fijas.py; los ejes están repetidos en lista.py (ART_FIJAS)."""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor
from gente import MATS as MATS0
from nas_yanakuna import caja, torno, disco, lienzo
from efe_infantes import suave
from armas import prisma
from fijas import ESC, CLASES, armar, en, giro, pata, cano, vaina, volante, manija, cinta, hoja

EJE = dict(mg=(1.18, .06), obus=(1.32, .1), aa=(1.44, .0))
MATS = {k: dict(v) for k, v in MATS0.items()}; _p = dict(cm=.3, cu=.5, cb=.06, r=.6, me=.15, g=.8, s=1., ba=.3, pan=1., pl=.4, fi=(136, 92, 64))
MATS["chapa"] = dict(c=(122, 118, 100), c2=(102, 99, 84), **_p); MATS["chapa2"] = dict(c=(92, 96, 92), c2=(78, 82, 78), **_p); MATS["cartel"] = dict(c=(176, 172, 158), c2=(160, 156, 142), **_p); MATS["bronce"] = MATS["laton"]
MATS["oxido"].update(ba=.2, pan=1., pl=.35); MATS["hierro"].update(ba=.25, pan=1., pl=.35, g=.7); MATS["goma"].update(ba=.9); MATS["madera"].update(ba=.15, c=(134, 98, 62), c2=(110, 78, 48)); MATS["bolsa"] = dict(c=(142, 124, 90), c2=(124, 106, 76), cm=.5, cu=.5, cb=.12, r=.96, me=0., g=.3, s=1., ba=.3, fi=(178, 160, 122)); MATS["carmesi"] = MATS["pano"]


def cubierta(o, c, R, r, eje="z", n=26, llanta="oxido", tacos=True):
    """Goma con taco en V; acostada (z) o parada (x)."""
    c = V(c, float); tor(o, c, R, r, "goma", eje, 40, 14); ax = {"z": (V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])), "x": (V([0, 1., 0]), V([0, 0, 1.]), V([1., 0, 0]))}[eje]
    for i in range(n if tacos else 0):
        a = 2 * math.pi * i / n; d, t, w = ax[0] * math.cos(a) + ax[1] * math.sin(a), -ax[0] * math.sin(a) + ax[1] * math.cos(a), ax[2]
        for s in (1, -1): p = c + d * (R + r * .86); M = np.stack([t, w * s, d], 1); M = M @ rot("z", 34); o.mover(mat(None, p + w * s * r * .42)); caja(o, (0, 0, 0), (R * .1, r * .95, r * .42), "goma", b=r * .06, r=M); o.volver()
    if llanta: torno(o, c, [(R - r * .8, -r * .7), (R - r * .7, -r * .74), (R - r * .75, -r * .3), (R * .4, -r * .1), (R * .14, -r * .3), (.0005, -r * .3)], llanta, eje, 32); torno(o, c, [(R - r * .8, r * .7), (R - r * .7, r * .74), (R - r * .75, r * .3), (R * .4, r * .1), (R * .14, r * .3), (.0005, r * .3)], llanta, eje, 32)
def bolsa(o, c, g=0., d=(.52, .27, .17), t=0.):
    o.mover(mat(rot("z", g) @ rot("x", t), c)); a, b, h = (x / 2 for x in d); piel(o, [(-a, 0, 0, b * .5, h * .3), (-a * .88, 0, 0, b * .86, h * .74), (-a * .4, 0, 0, b, h), (a * .4, 0, .006, b, h * .96), (a * .88, 0, 0, b * .86, h * .72), (a, 0, 0, b * .5, h * .28)], "bolsa", 18, 2.7, "x"); o.tubo([(a * .97, -b * .5, 0), (a * 1.0, 0, h * .3), (a * .97, b * .5, 0)], .011, "bolsa", 6); [o.caja((x, 0, 0), (.006, b * 2.02, h * 1.98), "bolsa", b=.002) for x in (0,)]; o.volver()
def trapo(o, y, z, r, n=5, x=0., cola=.3, w=.035, m="pano"):
    """Paño atado al caño, con las puntas al viento."""
    [o.tubo([(x + math.cos(a) * r * 1.04, y + i * w * .8 + r * .12 * math.sin(a + i * 1.6), z + math.sin(a) * r * 1.04) for a in np.linspace(0, 2 * math.pi, 23)], w * .5, m, 7) for i in range(n)]
    [lienzo(o, lambda u, v, d, k=k: V([x - r * 1.05 - .02 * math.sin(v * 5 + k) - d, y + w * (1 + k * .8) + (u - .5) * w * 2 * (1.3 - .3 * v) - .1 * cola * (1 - v), z - cola * (1 - .2 * k) * (1 - v)]), m, 4, 9, .006) for k in (0, 1)]
def bulones(o, P, d, m="acero", r=.012): [o.bulon(p, d, m, r, r * .7) for p in P]
def soldado_(o, a, b, n=14, r=.009): a, b = V(a, float), V(b, float); [o.torno(a + (b - a) * i / (n - 1), [(.0005, -r), (r, 0), (.0005, r)], "acero", "y", 7, tapas=False) for i in range(n)]
def acanalada(o, x0, x1, z0, z1, y, m="oxido", n=7, a=.018, tuerce=0.):
    """Chapa de techo."""
    lienzo(o, lambda u, v, d: V([x0 + (x1 - x0) * u, y + a * math.cos(u * n * 2 * math.pi) + d - tuerce * u, z0 + (z1 - z0) * v]), m, n * 6, 3, .014)
def senal(o, c, R, lados=8, inc=0., borde="cartel", fondo="k_rojo", signo=True):
    """Cartel de ruta por escudo: un PARE a los tiros."""
    x, y, z = c; o.mover(mat(rot("x", inc), c)); P = [(math.cos(a) * R, math.sin(a) * R) for a in np.linspace(0, 2 * math.pi, lados + 1)[:-1] + math.pi / lados]; k = len(P); from asc_automata import cerrar
    cerrar(o, [(a, s * .014, b) for s in (-1, 1) for a, b in P], [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], borde); q = lambda s, d: [(a * s, .0145 + d, b * s) for a, b in P][::-1]; o.malla(q(.92, 0), [tuple(range(k))], fondo)
    if signo: [o.malla([(a, .016, b) for a, b in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))], [(0, 1, 2, 3)], "k_blanco") for x0, x1, z0, z1 in ((-R * .66, R * .66, -R * .15, R * .15),)]
    [torno(o, (R * a, .015, R * b), [(R * .075, -.002), (R * .05, .004), (R * .035, .002), (.0005, .0005)], "negro", "y", 12) for a, b in ((.4, .5), (-.55, -.3), (.1, -.6), (-.2, .55), (.62, -.12))]; o.volver()


def gen_mg(E):
    o = E("base"); cubierta(o, (0, 0, .13), .42, .13, "z", 22); bolsa(o, (.5, .34, .09), 48); bolsa(o, (-.5, .34, .09), -48); bolsa(o, (0, -.56, .09), 4); bolsa(o, (.56, -.24, .09), -66); bolsa(o, (-.56, -.24, .09), 66)
    o.cil((0, 0, .45), .055, .9, "hierro", "z", 22); o.torno((0, 0, .2), [(.2, 0), (.2, .03), (.075, .07)], "oxido", "z", 26); [(o.tubo([(math.cos(a) * .24, math.sin(a) * .24, .2), (math.cos(a) * .05, math.sin(a) * .05, .62)], .022, "hierro", 8), soldado_(o, (math.cos(a) * .056, math.sin(a) * .056, .56), (math.cos(a) * .056, math.sin(a) * .056, .66), 6)) for a in (.5, 2.6, 4.71)]; o.torno((0, 0, .84), [(.056, 0), (.1, .02), (.1, .05), (.056, .06)], "hierro", "z", 24)
    [o.tubo([(math.cos(a) * .062, math.sin(a) * .062, .42 + .012 * i + .004 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 19)], .0085, "pano", 6) for i in range(5)]
    o = E("torre"); Z, Y = EJE["mg"]; o.torno((0, 0, .91), [(.1, 0), (.13, .02), (.13, .05), (.09, .08)], "grafito", "z", 24); o.caja((0, 0, .99), (.32, .16, .05), "hierro", b=.012)
    for s in (1, -1): o.caja((s * .15, Y - .02, 1.1), (.03, .13, .27), "oxido", b=.008); o.cil((s * .168, Y, Z), .04, .03, "acero", "x", 18, b=.006); bulones(o, [(s * .166, Y - .06, 1.0), (s * .166, Y + .02, 1.0)], (s, 0, 0)); o.tubo([(s * .15, .06, 1.02), (s * .3, .4, .98)], .018, "hierro", 8); o.tubo([(s * .15, .08, 1.2), (s * .3, .4, 1.3)], .016, "hierro", 8)
    senal(o, (-.36, .45, 1.2), .33, 8, 6); acanalada(o, .1, .72, .8, 1.62, .44, "oxido", 6, .017, -.05); hoja(o, [(-.62, .42, .74), (.7, .42, .74), (.7, .43, .96), (-.62, .43, .96)], "chapa", .022, .004); bulones(o, [(x, .434, z) for x in (-.55, -.3, .2, .42, .62) for z in (.78, .92)], (0, 1, 0)); soldado_(o, (.1, .465, .97), (.7, .465, .97), 20); o.tubo([(-.66, .4, .74), (-.66, .4, 1.52)], .015, "hierro", 8)
    [caja(o, (.14 + .15 * i, .468, 1.36), (.075, .004, .2), "k_amarillo" if i % 2 == 0 else "k_negro", r=rot("y", 0)) for i in range(4)]
    o = E("canon"); piel(o, [(-.4, 0, Z, .05, .062), (-.38, 0, Z, .064, .078), (.1, 0, Z, .068, .082), (.2, 0, Z, .068, .08), (.24, 0, Z, .054, .06)], "hierro", 26, 5., "y"); o.cil((0, Y, Z), .038, .31, "acero", "x", 16); o.caja((.069, -.1, Z + .01), (.008, .18, .07), "oxido", b=.003); bulones(o, [(.074, y, Z + q) for y in (-.17, -.03) for q in (-.015, .035)], (1, 0, 0), r=.007); o.caja((0, -.1, Z + .086), (.07, .24, .016), "grafito", b=.004)
    [o.tubo([(math.cos(a) * .07, -.3 + i * .014, Z + math.sin(a) * .084) for a in np.linspace(0, 2 * math.pi, 21)], .0085, "cinta", 6) for i in range(3)]; o.caja((0, -.42, Z), (.13, .04, .1), "madera", b=.012); [manija(o, s * .085, -.48, Z - .01, .13, "madera") for s in (1, -1)]; [o.tubo([(s * .05, -.42, Z + q), (s * .085, -.48, Z + q * 1.7)], .011, "hierro", 8) for s in (1, -1) for q in (.04, -.05)]
    o.tubo([(0, .1, Z + .08), (0, .1, Z + .17)], .007, "hierro", 8); tor(o, (0, .1, Z + .225), .055, .006, "hierro", "y", 26); o.tubo([(-.055, .1, Z + .225), (.055, .1, Z + .225)], .0025, "hierro", 5); o.tubo([(0, .1, Z + .17), (0, .1, Z + .28)], .0025, "hierro", 5); tor(o, (0, -.32, Z + .2), .02, .006, "hierro", "y", 16); o.tubo([(0, -.32, Z + .08), (0, -.32, Z + .18)], .006, "hierro", 6)
    c = (-.21, -.02, Z - .1); o.caja(c, (.2, .3, .24), "chapa2", b=.012); [o.caja((c[0], c[1], c[2] + q), (.21, .31, .02), "oxido", b=.004) for q in (.1, -.09)]; o.caja((c[0] - .102, c[1], c[2]), (.004, .17, .08), "k_amarillo", b=.001); o.tubo([(-.06, -.02, Z - .05), (-.13, -.02, Z - .08)], .016, "hierro", 8); cinta(o, [(-.2, .0, Z + .03), (-.18, .0, Z + .1), (-.12, .0, Z + .1), (-.06, .0, Z + .04)], .0115, .15)
    o = E("culata"); o.torno((0, 0, Z), [(.04, .2), (.056, .22), (.056, .8), (.044, .84), (.024, .85)], "hierro", "y", 26); [[caja(o, (math.cos(a) * .0555, .3 + i * .11, Z + math.sin(a) * .0555), (.012, .06, .026), "negro", b=.004, r=rot("y", -math.degrees(a))) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + .3 * (i % 2)] for i in range(5)]; trapo(o, .52, Z, .056, 4, 0., .22, .026); cano(o, .84, [(.024, 0), (.024, .06), (.019, .08), (.018, .26)], "acero", 20, 0, Z); torno(o, (0, 1.08, Z), [(.018, 0), (.034, .004), (.034, .1), (.014, .1), (.012, .05)], "grafito", "y", 24); o.cil((0, 1.165, Z), .013, .004, "negro", "y", 14); [o.caja((s * .033, 1.1 + i * .026, Z), (.006, .012, .034), "negro", b=.002) for i in range(3) for s in (1, -1)]


def gen_obus(E):
    o = E("base"); o.torno((0, 0, 0), [(1.3, -.06), (1.3, .05), (1.24, .07), (.3, .07)], "madera", "z", 40)
    for i in range(9): o.caja((0, -1.12 + i * .28, .085), (2 * math.sqrt(max(.2, 1.3 ** 2 - (-1.12 + i * .28) ** 2)) * .98, .26, .04), "madera", b=.01)
    for i in range(9): a = math.radians(24 + i * 16.5); bolsa(o, (math.cos(a) * 1.62, math.sin(a) * 1.62, .1), math.degrees(a) + 90); 
    for i in range(8): a = math.radians(32 + i * 16.5); bolsa(o, (math.cos(a) * 1.6, math.sin(a) * 1.6, .26), math.degrees(a) + 90)
    o = E("torre"); Z, Y = EJE["obus"]
    for s in (1, -1):
        with en(o, giro(s * 13), (s * .3, -.1, 0)): piel(o, [(-2.2, 0, .2, .06, .07), (-2.05, 0, .23, .075, .09), (-.1, 0, .6, .09, .13), (.15, 0, .62, .08, .11)], "chapa", 22, 6., "y"); [o.caja((0, y, .62 + (y + .1) * .2), (.19, .07, .24), "oxido", b=.01) for y in (-.5, -1.3)]; [o.tubo([(math.cos(a) * .1, -.9 + i * .03, .46 + math.sin(a) * .125) for a in np.linspace(0, 2 * math.pi, 21)], .016, "pano", 6) for i in range(4)]; hoja(o, [(-.2, -2.24, -.1), (.2, -2.24, -.1), (.2, -2.18, .26), (-.2, -2.18, .26)], "acero", .03, .01); o.caja((0, -2.12, .06), (.3, .14, .12), "hierro", b=.02)
        cubierta(o, (s * .96, .1, .6), .46, .15, "x", 22, "chapa2" if s > 0 else "oxido"); o.caja((s * .56, .1, .64), (.6, .14, .12), "hierro", b=.02); [o.bulon((s * 1.03, .1 + math.cos(a) * .1, .6 + math.sin(a) * .1), (s, 0, 0), "acero", .02, .014) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
        prisma(o, [(-.3, .62), (.4, .62), (.36, 1.0), (.22, Z + .12), (.0, Z + .12), (-.12, 1.1)], .07, "chapa2", .012, s * .32); o.cil((s * .38, Y, Z), .1, .08, "acero", "x", 28, b=.015); bulones(o, [(s * .357, y, z) for y, z in ((-.2, .7), (.0, .7), (.18, .7), (.32, .7), (-.06, 1.05), (.26, 1.05))], (s, 0, 0), r=.017)
    o.caja((0, .05, .58), (.62, .6, .16), "hierro", b=.03); o.caja((0, .05, .3), (.44, .44, .5), "grafito", b=.03)
    # escudo: puerta de camión, chapa de techo y dos carteles
    hoja(o, [(.26, .76, .72), (1.02, .56, .72), (1.0, .5, 1.76), (.26, .66, 1.86)], "chapa", .035, .008); acanalada(o, -1.06, -.27, .7, 1.72, .7, "oxido", 7, .022, -.12); hoja(o, [(-.3, .74, .68), (.3, .74, .68), (.3, .71, 1.04), (-.3, .71, 1.04)], "chapa2", .035, .006); bulones(o, [(x, .752 - .02 * (z > .9), z) for x in (-.22, -.07, .07, .22) for z in (.75, .97)], (0, 1, 0), r=.015); senal(o, (-.68, .8, 1.44), .36, 8, 5); senal(o, (.66, .69, 1.36), .27, 3, 5, "k_amarillo", "cartel", False)
    bulones(o, [(.26 + .74 * u, .775 - .2 * u - .1 * k, .74 + 1.08 * k) for u, k in ((.06, .04), (.35, .03), (.65, .03), (.94, .04), (.06, .5), (.94, .5), (.06, .94), (.94, .92))], (.2, 1, .1), r=.016); [o.tubo([(s * .36, .1, 1.05), (s * .6, .64, 1.3)], .024, "hierro", 8) for s in (1, -1)]; [o.tubo([(s * .36, .1, .75), (s * .6, .64, .85)], .024, "hierro", 8) for s in (1, -1)]
    volante(o, (-.46, -.16, 1.1), .16, "x", "oxido", .016, 5); o.tubo([(-.44, -.16, 1.1), (-.33, -.1, 1.08)], .02, "hierro", 8); volante(o, (.46, -.16, 1.0), .13, "x", "oxido", .014, 5); o.tubo([(.44, -.16, 1.0), (.33, -.1, 1.02)], .02, "hierro", 8)
    for i in range(3): vaina(o, (-.7 + .16 * i, -1.1 - .1 * (i % 2), .12), .058, .56, "laton", "hierro", eje="z")
    c = (.72, -1.12, .26); o.caja(c, (.62, .42, .3), "madera", b=.012); [o.caja((c[0] + x, c[1], c[2]), (.06, .44, .32), "madera", b=.006) for x in (-.24, .24)]; o.caja((c[0], c[1] - .222, c[2]), (.26, .004, .09), "k_blanco", b=.001); vaina(o, (c[0] - .1, c[1] - .28, .47), .058, .54, "laton", "hierro"); vaina(o, (c[0] + .1, c[1] - .28, .47), .058, .54, "laton", "hierro")
    o = E("canon"); o.cil((0, Y, Z), .07, .76, "hierro", "x", 22); piel(o, [(-.42, 0, Z, .15, .16), (-.38, 0, Z, .175, .19), (.5, 0, Z, .175, .19), (.6, 0, Z, .15, .16)], "chapa2", 28, 5., "y"); o.caja((0, .1, Z + .2), (.24, .7, .04), "oxido", b=.008); bulones(o, [(x, y, Z + .222) for x in (-.09, .09) for y in (-.18, .1, .38)], (0, 0, 1), r=.014)
    for s in (1, -1): o.torno((s * .08, 0, Z + .27), [(.03, -.1), (.052, -.08), (.052, 1.0), (.03, 1.03)], "oxido" if s > 0 else "chapa", "y", 22); o.cil((s * .08, 1.12, Z + .27), .03, .3, "acero", "y", 16); [tor(o, (s * .08, y, Z + .27), .054, .009, "hierro", "y", 22, 6) for y in (.0, .45, .9)]; o.caja((s * .178, .1, Z), (.012, .34, .2), "oxido", b=.004); bulones(o, [(s * .186, y, Z + q) for y in (-.02, .22) for q in (.07, -.07)], (s, 0, 0), r=.013)
    [o.tubo([(math.cos(a) * .15, .52 + .035 * i, Z + .06 + math.sin(a) * .28) for a in np.linspace(0, 2 * math.pi, 27)], .019, "cinta", 6) for i in range(3)]
    o = E("culata"); o.caja((0, -.52, Z), (.28, .24, .3), "hierro", b=.03); bulones(o, [(x, -.642, Z + q) for x in (-.1, .1) for q in (.11, -.11)], (0, -1, 0), r=.017); o.caja((0, -.6, Z), (.18, .14, .22), "acero", b=.02); o.tubo([(.13, -.52, Z + .06), (.23, -.55, Z + .08), (.25, -.6, Z + .2)], .015, "acero", 8); o.torno((.255, -.605, Z + .2), [(.012, 0), (.026, .02), (.026, .05), (.012, .07)], "madera", "z", 14)
    cano(o, .3, [(.135, 0), (.135, .6), (.115, .64), (.108, 1.3), (.1, 1.34), (.092, 2.3)], "hierro", 32, 0, Z); trapo(o, 1.5, Z, .106, 5, 0., .5, .06); [tor(o, (0, y, Z), r, .013, "acero", "y", 30, 6) for y, r in ((.94, .124), (1.3, .112), (2.2, .098))]; [o.cil((0, 1.9 + .1 * i, Z), .102, .05, "k_blanco", "y", 30, b=.003) for i in range(3)]
    torno(o, (0, 0, Z), [(.092, 2.4), (.15, 2.43), (.16, 2.5), (.16, 2.84), (.14, 2.88), (.085, 2.88), (.085, 2.7)], "oxido", "y", 32); o.cil((0, 2.82, Z), .086, .01, "negro", "y", 22); [caja(o, (s * .15, 2.54 + i * .1, Z), (.03, .05, .17), "negro", b=.01) for i in range(3) for s in (1, -1)]


def gen_aa(E):
    o = E("base"); cubierta(o, (0, 0, .2), .74, .2, "z", 30, "oxido"); [bolsa(o, (math.cos(a) * 1.18, math.sin(a) * 1.18, .1), math.degrees(a) + 90) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]; [bolsa(o, (math.cos(a) * 1.16, math.sin(a) * 1.16, .26), math.degrees(a) + 90) for a in np.linspace(0, 2 * math.pi, 13)[1:9]]; o.torno((0, 0, .3), [(.42, 0), (.42, .06), (.3, .1), (.28, .2)], "hierro", "z", 32); bulones(o, [(math.cos(a) * .37, math.sin(a) * .37, .36) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], (0, 0, 1), r=.022)
    o = E("torre"); Z, Y = EJE["aa"]; o.torno((0, 0, .46), [(.36, 0), (.38, .03), (.38, .08), (.3, .12)], "grafito", "z", 32); o.caja((0, 0, .64), (.92, .62, .16), "chapa2", b=.03); soldado_(o, (-.44, .315, .72), (.44, .315, .72), 26, .012)
    for s in (1, -1):
        prisma(o, [(-.26, .68), (.26, .68), (.12, Z + .12), (-.12, Z + .12)], .07, "chapa", .014, s * .42); o.cil((s * .48, Y, Z), .1, .07, "acero", "x", 28, b=.015); bulones(o, [(s * .457, y, z) for y, z in ((-.18, .76), (.18, .76), (-.12, 1.0), (.12, 1.0), (0, 1.16))], (s, 0, 0), r=.017); o.caja((s * .72, -.06, .82), (.3, .44, .26), "madera", b=.012); [o.caja((s * .72, -.06, z), (.31, .45, .03), "madera", b=.005) for z in (.74, .9)]; [vaina(o, (s * .72 - .1 + .067 * i, -.06, .95), .028, .3, "laton", "hierro", eje="z") for i in range(4)]; o.caja((s * .56, -.06, .7), (.2, .36, .05), "hierro", b=.01)
        o.tubo([(s * .44, .2, .74), (s * .72, .5, .9)], .022, "hierro", 8)
    senal(o, (.76, .56, 1.18), .34, 8, 5); acanalada(o, -1.08, -.5, .74, 1.62, .54, "oxido", 5, .02, -.06); hoja(o, [(-.5, .54, .72), (.5, .54, .72), (.5, .52, .98), (-.5, .52, .98)], "chapa", .03, .006); bulones(o, [(x, .556, z) for x in (-.4, -.14, .14, .4) for z in (.77, .93)], (0, 1, 0), r=.015); [o.caja((-.4 + .2 * i, .548, .85), (.09, .02, .2), "k_amarillo" if i % 2 else "k_negro") for i in range(5)]
    # butaca de auto
    o.tubo([(0, -.3, .66), (0, -.62, .6), (0, -.86, .72)], .04, "hierro", 10); piel(o, [(.74, 0, -.86, .2, .19), (.78, 0, -.86, .24, .22), (.86, 0, -.86, .25, .23), (.9, 0, -.86, .22, .2)], "cuero", 24, 4.); o.mover(mat(rot("x", 12), (0, -1.06, .86))); piel(o, [(0, 0, 0, .22, .05), (.06, 0, 0, .25, .07), (.46, 0, 0, .23, .07), (.54, 0, 0, .19, .05)], "cuero", 24, 4.); [o.caja((x, .072, .27), (.1, .02, .36), "pano", b=.009) for x in (-.1, .1)]; piel(o, [(.6, 0, 0, .11, .04), (.63, 0, 0, .13, .05), (.74, 0, 0, .12, .05), (.77, 0, 0, .1, .035)], "cuero", 20, 4.); [o.tubo([(x, 0, .5), (x, 0, .62)], .012, "acero", 8) for x in (-.05, .05)]; o.volver()
    for s in (1, -1): o.tubo([(0, -.64, .6), (s * .2, -.58, .48), (s * .2, -.46, .44)], .02, "hierro", 8); o.caja((s * .2, -.46, .44), (.1, .2, .02), "acero", b=.006)
    volante(o, (.2, -.5, 1.1), .13, "y", "goma", .014, 3); volante(o, (-.2, -.5, 1.1), .1, "y", "oxido", .012, 5); [o.tubo([(s * .2, -.48, 1.1), (s * .3, -.15, 1.0)], .018, "hierro", 8) for s in (1, -1)]
    o = E("canon"); o.cil((0, Y, Z), .055, .9, "hierro", "x", 22); o.caja((0, -.08, Z), (.34, .46, .09), "oxido", b=.02)
    for s in (1, -1):
        x = s * .24; piel(o, [(-.44, x, Z, .075, .09), (-.4, x, Z, .092, .108), (.3, x, Z, .092, .108), (.38, x, Z, .07, .08)], "hierro" if s > 0 else "chapa2", 24, 5., "y"); [o.tubo([(x + math.cos(a) * .095, -.02 + .024 * i, Z + math.sin(a) * .112) for a in np.linspace(0, 2 * math.pi, 23)], .013, "cinta" if s > 0 else "pano", 6) for i in range(3)]; o.caja((x + s * .1, -.12, Z + .02), (.08, .26, .24), "chapa", b=.012); o.caja((x + s * .142, -.12, Z + .02), (.004, .14, .08), "k_amarillo", b=.001); [vaina(o, (x, -.2, Z + .13 + i * .055), .024, .32, "laton", "hierro") for i in range(2)]
    c = V((0, .1, Z + .4)); o.tubo([(0, .1, Z + .04), c - V([0, 0, .12])], .012, "hierro", 8); [tor(o, c, R, .006, "hierro", "y", 28) for R in (.12, .065)]; [o.tubo([c - d * .12, c + d * .12], .003, "hierro", 5) for d in (V([1., 0, 0]), V([0, 0, 1.]))]; o.tubo([(0, -.4, Z + .05), (0, -.4, Z + .39)], .01, "hierro", 8); tor(o, (0, -.4, Z + .42), .022, .006, "hierro", "y", 16)
    o = E("culata")
    for s in (1, -1):
        x = s * .24; cano(o, .34, [(.05, 0), (.05, .2), (.038, .24), (.032, 1.4), (.03, 1.62)], "acero", 20, x, Z); torno(o, (x, .5, Z), [(.045, 0), (.066, .02), (.066, .5), (.042, .54)], "hierro", "y", 24); [[caja(o, (x + math.cos(a) * .0655, .6 + i * .11, Z + math.sin(a) * .0655), (.012, .06, .03), "negro", b=.004, r=rot("y", -math.degrees(a))) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + .3 * (i % 2)] for i in range(4)]; trapo(o, 1.26 + .1 * (s > 0), Z, .035, 4, x, .26, .03)
        torno(o, (x, 1.86, Z), [(.032, 0), (.055, .006), (.075, .16), (.078, .2), (.03, .2), (.028, .08)], "oxido", "y", 24); o.cil((x, 2.03, Z), .03, .004, "negro", "y", 14); tor(o, (x, 2.055, Z), .077, .005, "hierro", "y", 24, 6)


def construir(): return armar("GEN", dict(mg=gen_mg, obus=gen_obus, aa=gen_aa))
