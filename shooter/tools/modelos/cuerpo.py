"""Lo que comparten los soldados con cuerpo de persona: tela, botas, guantes y el armado por clases sobre el esqueleto común.
Cada facción pone encima su armadura, sus cabezas, sus mochilas y sus armas (fcu_contratistas.py, zjp_samurais.py).
"""
import math
import numpy as np
from base import Obra, V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, CLASES, SITIO
from efe_infantes import interp, punto, suave, trapo, ribete, placa, dedo, TRONCO, CRANEO

ESC = 8.
PIERNA = [(.17, .1, 0, .05, .054), (.2, .1, 0, .058, .064), (.34, .1, -.004, .058, .069), (.42, .1, -.006, .06, .07), (.5, .1, .002, .057, .063), (.56, .1, .004, .061, .067), (.68, .1, .004, .071, .08), (.82, .102, .002, .079, .091), (.92, .102, 0, .077, .091), (.975, .096, 0, .062, .08)]
BRAZO = [(.895, .2, 0, .034, .038), (.94, .2, 0, .038, .043), (1.02, .2, 0, .043, .048), (1.1, .2, 0, .045, .049), (1.14, .2, 0, .046, .049), (1.2, .2, 0, .052, .057), (1.33, .197, 0, .055, .062), (1.4, .19, 0, .057, .066), (1.45, .176, -.002, .053, .061), (1.485, .156, -.004, .036, .046)]
MUSLO = [(.6, .104, .004, .068, .077), (.69, .104, .004, .077, .086), (.75, .104, .004, .08, .09), (.79, .104, .003, .082, .092), (.85, .104, .002, .083, .094)]
RODILLA = [(.45, .1, .012, .056, .066), (.485, .1, .016, .062, .075), (.525, .1, .018, .064, .08), (.562, .1, .014, .06, .074), (.592, .1, .008, .05, .06)]
CANILLA = [(.2, .1, .006, .058, .071), (.24, .1, .004, .061, .075), (.3, .1, .003, .063, .077), (.37, .1, .002, .066, .08), (.438, .1, .004, .062, .075)]
HOMBRO = [(1.3, .208, 0, .064, .078), (1.35, .208, 0, .07, .085), (1.4, .204, 0, .072, .087), (1.44, .194, 0, .066, .081), (1.47, .178, 0, .052, .067), (1.494, .158, 0, .03, .044)]
CODO = [(.915, .2, .002, .039, .045), (.96, .2, .002, .045, .051), (1.03, .2, .002, .049, .055), (1.08, .2, 0, .049, .054)]
FALDA = [(q, 0, 0, a, b) for q, a, b in ((.6, .2, .166), (.7, .186, .152), (.82, .17, .134), (.93, .154, .116), (1.02, .146, .108))]


def corte(S, z, d=0.):
    """La sección de S a la altura z, d más afuera."""
    t, x, y, a, b = interp(S, z); return (z, x, y, a + d, b + d)


def tramo(S, *zs, d=0.): return [corte(S, z, d) for z in zs]


def normal(g): w = math.radians(g); return (math.cos(w), math.sin(w), 0.)


def tela(o, m="tela", manga=None, cadera=None):
    """Traje de una pieza: tronco, cadera, perneras y mangas, con arrugas donde dobla."""
    o.en("tronco", "torso~"); trapo(o, TRONCO, m, 34, 2.5, .016, [(1.1, .003, .05), (1.4, .0015, .06)])
    o.en("cadera", "hips"); piel(o, [(.86, 0, 0, .05, .06), (.89, 0, 0, .1, .088), (.94, 0, 0, .142, .104), (1.0, 0, 0, .143, .105), (1.04, 0, 0, .134, .1)], cadera or m, 30, 2.4)
    o.en("pernera", "pierna~R"); trapo(o, PIERNA, m, 24, 2.2, .015, [(.21, .002, .04), (.5, .0034, .06), (.88, .0028, .07), (.6, .002, .05)])
    o.en("manga", "brazo~R"); trapo(o, BRAZO, manga or m, 22, 2.2, .014, [(1.14, .0034, .055), (.94, .002, .04), (1.3, .0024, .06)], fase=1.)


def cinto(o, m="correa", g=.008):
    """Cinturón: devuelve la superficie para colgarle cosas."""
    B = [(1.006, 0, 0, .15, .112), (1.03, 0, 0, .152, .114), (1.056, 0, 0, .149, .111)]; cascara(o, B, m, 0, 359.9, g, 36, 2.5); return B


def bota(o, m="cuero", suela="goma", puntera=None, vuelta=None, correas=None, hebilla=None):
    x = .1; o.en("cana", "shR"); piel(o, [(.085, x, -.004, .046, .056), (.12, x, -.006, .047, .054), (.17, x, -.006, .052, .059), (.22, x, -.006, .058, .065)], m, 22, 2.3)
    if vuelta: cascara(o, [(.198, x, -.006, .056, .063), (.228, x, -.006, .06, .067)], vuelta, 0, 359.9, .007, 24, 2.3)
    o.en("bota", "ftR")
    piel(o, [(-.078, x, .052, .036, .034), (-.06, x, .06, .044, .05), (-.02, x, .066, .047, .056), (.03, x, .064, .049, .052), (.08, x, .052, .052, .038), (.13, x, .044, .054, .03), (.17, x, .038, .048, .024), (.193, x, .03, .034, .014)], m, 22, 2.5, "y")
    if puntera: piel(o, [(.128, x, .042, .056, .031), (.172, x, .037, .05, .025), (.197, x, .029, .036, .015)], puntera, 20, 2.6, "y")
    for i in range(4):
        y = -.01 + i * .034; S = [(y - .008, x, .06 - i * .006, .0495 + .001 * i, .056 - i * .0075), (y + .008, x, .058 - i * .006, .05 + .001 * i, .054 - i * .0075)]
        cascara(o, S, correas or "correa", -10, 190, .004, 14, 2.4, "y", .001)
        if hebilla: o.caja((x + .05, y, .05 - i * .004), (.008, .014, .016), hebilla, b=.002)
    piel(o, [(-.086, x, .012, .04, .012), (-.05, x, .012, .05, .013), (.02, x, .012, .05, .013), (.1, x, .012, .058, .013), (.165, x, .012, .052, .013), (.202, x, .014, .032, .011)], suela, 20, 4., "y"); [o.caja((x, -.07 + i * .035, .007), (.1 + .012 * (2 < i < 7), .014, .014), suela, b=.003) for i in range(8)]


def mano(o, m="guante", dorso=None, puno=None):
    """Guante cerrado sobre la empuñadura; va en el juego del codo."""
    x = .2; piel(o, [(.862, x, 0, .027, .03), (.88, x, 0, .034, .038), (.905, x, 0, .04, .045), (.912, x, 0, .038, .042)], puno or m, 18, 2.3)
    piel(o, [(.802, x + .004, 0, .02, .034), (.815, x + .004, 0, .024, .039), (.84, x + .003, 0, .025, .038), (.868, x, 0, .024, .03)], m, 18, 2.7)
    if dorso: piel(o, [(.812, x + .024, 0, .006, .034), (.835, x + .026, 0, .008, .035), (.856, x + .022, 0, .006, .026)], dorso, 14, 3.); [o.caja((x + .026, dy, .811), (.014, .0125, .014), dorso, b=.004) for dy in (.027, .009, -.009, -.027)]
    for i, dy in enumerate((.027, .009, -.009, -.027)): dedo(o, (x + .012, dy, .808), (0, 0, -1), (-1, 0, 0), .078 - .004 * abs(i - 1), .0096, m)
    dedo(o, (x - .008, .036, .842), (-.4, .25, -1), (-1, 0, -.2), .066, .0105, m)


def pie_de_mago(o, y, a, b, m="acero"):
    """Bípode plegado bajo el caño."""
    for s in (1, -1): o.tubo([(s * .014, y, a), (s * .028, y + .12, a - .016), (s * .03, y + .22, a - .018)], b, m, 8)


# espejado de un lado al otro
ESX = np.diag([-1., 1, 1, 1])
def izq(h): return h.replace("R~", "L~") if h.endswith("R~") else h[:-2] + "~L" if h.endswith("~R") else h[:-1] + "L" if h.endswith("R") else h


def armar(mod, comunes, espejo, libres=()):
    """comunes: funciones del cuerpo; en `mod`, cab_/moc_/arma_ de cada clase."""
    o = Obra(); o.mover(mat(np.eye(3) * ESC))
    for f in comunes: f(o)
    for j in espejo: o.copias[j] = [(np.eye(4), lambda h: h), (ESX, izq)]
    o.corre = {}; o.libres = {"tronco", "cadera", "pernera", "manga", "cana", *libres, *(f"carg_{c}" for c in CLASES)}
    for c in CLASES:
        for k, b, z in (("cab", "head", (0, 0, 1.54)), ("moc", "chest", (0, -.15, 1.36)), ("arma", "gun", (.1, .2, 1.34))):
            t = V(SITIO[c]) + V([0, {"cab": 0, "moc": 2.5, "arma": 5.}[k], z[2]])
            o.en(f"{k}_{c}", f"{b}@{c}"); o.mover(mat(None, t)); mod[f"{k}_{c}"](o); o.volver()
            for h in (b, "carg") if b == "gun" else (b,): o.corre[f"{h}@{c}"] = (V(z) - t).tolist()
    return o
