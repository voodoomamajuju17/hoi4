"""Contratistas de la Unión Libre Corporativa (FCU) para el shooter: traje azul marino, placas de cerámica blanca con la doble franja,
hombreras laqueadas, cascos con visor turquesa y todo lo que lleva el catálogo: tableta en el brazo, dron en la mochila, armas de riel.
Mismas ideas que FCU_infanteria, FCU_marina y FCU_montana del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import interp, punto, suave, trapo, ribete, placa, bolsillo, mira, TRONCO, CRANEO
from nre_legionarios import cara as cara_base
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO

MATS = {
    "tela": dict(c=(47, 53, 67), c2=(37, 42, 55), cm=.5, cu=.5, cb=.25, r=.88, me=0., g=.12, s=.85, ba=.06, fi=(92, 106, 134)),
    "azul": dict(c=(36, 47, 74), c2=(30, 39, 62), cm=.45, cu=.5, cb=.15, r=.34, me=.18, g=.5, s=.8, ba=.04, pan=1.1, pl=.25, fi=(132, 150, 190)),
    "azul2": dict(c=(25, 31, 46), r=.42, me=.2, g=.5, s=.8, ba=.05, fi=(92, 106, 144)),
    "ceramica": dict(c=(204, 209, 214), c2=(190, 196, 203), cm=.7, cu=.5, cb=.15, r=.36, me=.02, g=.55, s=.85, ba=.06, pan=1.15, pl=.28, fi=(120, 128, 142)),
    "ceramica2": dict(c=(150, 158, 170), r=.42, me=.1, g=.5, s=.8, ba=.05, fi=(96, 104, 120)),
    "acolchado": dict(c=(196, 200, 206), c2=(178, 183, 192), cm=.4, cu=.5, cb=.2, r=.86, me=0., g=.35, s=.9, ba=.08, fi=(222, 226, 232)),
    "plata": dict(c=(158, 165, 175), r=.26, me=.85, g=.4, s=.8, ba=0., fi=(220, 226, 236)),
    "acero": dict(c=(112, 118, 126), r=.32, me=.88, g=.45, s=.6, ba=0.),
    "grafito": dict(c=(42, 46, 54), r=.44, me=.5, g=.6, s=.6, ba=0., fi=(124, 132, 144)),
    "cobre": dict(c=(186, 104, 60), r=.3, me=.9, g=.35, s=.7, ba=0., fi=(236, 170, 124)),
    "oro": dict(c=(186, 142, 66), r=.34, me=.8, g=.4, s=.8, ba=0., fi=(236, 202, 124)),
    "cuero": dict(c=(28, 30, 36), r=.42, me=.05, g=.5, s=.9, ba=.22, fi=(86, 92, 104)),
    "correa": dict(c=(28, 35, 50), r=.8, me=0., g=.3, s=.6, ba=0., fi=(74, 86, 110)),
    "goma": dict(c=(24, 26, 30), r=.82, me=0., g=.25, s=.8, ba=.3, fi=(60, 64, 72)),
    "guante": dict(c=(32, 36, 46), r=.8, me=0., g=.3, s=.8, ba=0., fi=(80, 88, 104)),
    "tez": dict(c=(176, 130, 104), r=.56, me=0., g=0., s=.35, ba=0.),
    "visor": dict(c=(8, 74, 88), r=.06, me=.55, g=0., s=0., ba=0.),
    "ambar": dict(c=(224, 128, 26), r=.08, me=.5, g=0., s=0., ba=0.),
    "vidrio": dict(c=(12, 26, 38), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(134, 232, 255), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(126, 220, 250), r=.3, g=0., s=0., ba=0., em=.5),
    "naranja": dict(c=(214, 98, 36), r=.5, g=.2, s=.6, ba=0., fi=(240, 160, 110)),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "marca": dict(c=(28, 38, 62), r=.45, g=0., s=.5, ba=0., pin=True),
    "blanco": dict(c=(222, 226, 230), r=.45, g=0., s=.5, ba=0., pin=True),
    "sello": dict(c=(198, 152, 72), r=.38, me=.6, g=0., s=.4, ba=0., pin=True),
    "negro": dict(c=(10, 12, 16), r=.85, g=0., s=0., ba=0.),
}
MATS["bronce"] = MATS["plata"]           # así lo llaman las piezas compartidas
SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "7": "abc", "8": "abcdefg"}


def torno(o, c, perfil, m, eje="z", n=16):
    """Torno abierto con las caras siempre para afuera, vaya el perfil para donde vaya."""
    o.torno(c, perfil if perfil[-1][1] >= perfil[0][1] else perfil[::-1], m, eje, n, tapas=False)


def caja(o, c, d, m, b=0., r=None):
    """Caja girada sobre su propio centro (la de base.py gira alrededor del origen)."""
    o.caja((0, 0, 0), d, m, b=b, r=r, t=c)


def sello(o, c, ux, uy, R, e=.003, m="sello"):
    """El aro de la Unión partido en cuatro cuarteles, uno por corporación."""
    c, a, b = V(c, float), V(ux, float), V(uy, float); n = np.cross(a, b); n /= np.linalg.norm(n); k = 26; P = lambda r, t, z=0.: c + (a * math.cos(t) + b * math.sin(t)) * r * R + n * e * (1 + z)
    T = [2 * math.pi * i / k for i in range(k)]; o.malla([P(q, t) for q in (.8, 1.) for t in T], [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)], m)
    for j in range(4):
        w = j * math.pi / 2; u, v = a * math.cos(w) + b * math.sin(w), -a * math.sin(w) + b * math.cos(w); q = c + n * e
        o.malla([q + v * R * s * .06 + u * R * t for t, s in ((.0, -1), (.82, -1), (.82, 1), (.0, 1))], [(0, 1, 2, 3)], m); d = q + (u + v) * R * .37; o.malla([d + u * R * .15, d + v * R * .15, d - u * R * .15, d - v * R * .15], [(0, 1, 2, 3)], m)


def numero(o, c, ux, uy, h, txt, m="marca", e=.002):
    """Dígitos de siete segmentos, centrados en c sobre el plano ux-uy."""
    c, a, b = V(c, float), V(ux, float), V(uy, float); n = np.cross(a, b); n /= np.linalg.norm(n); w, t, p = h * .5, h * .07, h * .72; x0 = -(len(txt) - 1) * p / 2
    for i, d in enumerate(txt):
        X = x0 + i * p; H, L = h / 2, w / 2
        for s in SEG[d]:
            (x1, z1), (x2, z2) = dict(a=((-L, H), (L, H)), b=((L, H), (L, 0)), c=((L, 0), (L, -H)), d=((L, -H), (-L, -H)), e=((-L, -H), (-L, 0)), f=((-L, 0), (-L, H)), g=((-L, 0), (L, 0)))[s]
            lo, hi = (min(x1, x2) - t, min(z1, z2) - t), (max(x1, x2) + t, max(z1, z2) + t); o.malla([c + a * (X + q) + b * z + n * e for q, z in (lo, (hi[0], lo[1]), hi, (lo[0], hi[1]))], [(0, 1, 2, 3)], m)


def franjas(o, S, a, g, m="azul", w=5., sep=8., n=4, e=2.5, espejo=False):
    """La doble franja de la casa, sobre una chapa."""
    for s in (1, -1): b = a + s * sep / 2; cascara(o, S, m, b - w / 2, b + w / 2, g, n, e, labio=.0008)


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.222, 1.262, 1.315, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .004, a + .003, b + .007) for z, x, y, a, b in PETO]


def torso(o):
    o.en("pecho", "chest"); P = PETO
    placa(o, P, "ceramica", 26, 154, .016, 30, 2.5, "plata", .003); franjas(o, P, 90, .0178, w=6.5, sep=11.5)
    cascara(o, tramo(P, 1.224, 1.245, 1.266), "azul", 27, 153, .0195, 28, 2.5)                       # faja baja
    # parrilla de radiador en el esternón
    for i in range(6): z = 1.286 + i * .0125; p = punto(P, z, 90, .019, 2.5); o.caja(p, (.074 - .003 * i, .008, .0052), "plata", b=.0015)
    o.caja(V(punto(P, 1.317, 90, .0165, 2.5)), (.082, .004, .086), "azul2", b=.004)
    for s in (1, -1):       # paneles hundidos con filete y luz
        L = [punto(P, z, 90 - s * g, .0165, 2.5) for z, g in ((1.275, 24), (1.36, 27), (1.412, 34), (1.405, 50), (1.33, 52), (1.28, 46), (1.275, 24))]; o.tubo(L, .0019, "plata", 6)
        o.tubo([punto(P, z, 90 - s * g, .0172, 2.5) for z, g in ((1.29, 49), (1.335, 49.5), (1.38, 48))], .0022, "luz", 6)
        for z, g in ((1.262, 58), (1.42, 56)): o.bulon(punto(P, z, 90 - s * g, .016, 2.5), normal(90 - s * g), "acero", .0062, .003)
    sello(o, punto(P, 1.386, 57, .0185, 2.5), (-math.sin(math.radians(57)), math.cos(math.radians(57)), 0), (0, 0, 1), .019, .001); g = 180 - 56; numero(o, punto(P, 1.386, g, .0185, 2.5), (-math.sin(math.radians(g)), math.cos(math.radians(g)), 0), (0, 0, 1), .024, "31", e=.0012)
    placa(o, P, "ceramica", 206, 334, .015, 28, 2.5, "plata", .003); franjas(o, P, 270, .0168, w=6.5, sep=11.5)
    for i in range(5): z = 1.25 + i * .036; p = punto(P, z, 270, .017, 2.5); o.caja(p, (.05, .008, .012), "grafito", b=.003)
    # vientre: tres bandas azules con junta
    for i, (z, w) in enumerate(((1.108, 58), (1.146, 60), (1.184, 62))):
        S = [(q, x, y, a + .004 + i * .002, b + .004 + i * .002) for q, x, y, a, b in tramo(TRONCO, z - .021, z, z + .021)]; cascara(o, S, "azul", 90 - w, 90 + w, .01, 20, 2.5); ribete(o, S, z - .019, 90 - w, 90 + w, .002, "plata", .008, 2.5, 20); cascara(o, S, "azul2", 270 - w, 270 + w, .009, 18, 2.5)
    for s in (1, -1):       # mangueras de refrigeración de la cintura a la espalda
        q = [(s * .136, .06, 1.075), (s * .172, .03, 1.13), (s * .188, -.03, 1.2), (s * .162, -.096, 1.27)]; o.tubo(suave(q, 5), .0085, "goma", 8); [tor(o, V(p), .0095, .0028, "plata", "z", 12, 6) for p in suave(q, 5)[2:-2:4]]
        o.tubo(suave([(s * .088, .142, 1.436), (s * .094, .104, 1.486), (s * .098, .03, 1.503), (s * .094, -.05, 1.492), (s * .084, -.12, 1.43)], 4), .0125, "correa", 6); o.caja((s * .09, .15, 1.44), (.032, .012, .022), "plata", b=.003)
    o.en("pecho_l", "chest"); o.caja((-.126, .142, 1.41), (.036, .024, .05), "grafito", b=.006); o.cil((-.136, .14, 1.462), .004, .062, "goma", "z", 8); o.caja((-.126, .1555, 1.418), (.022, .003, .012), "luz"); [o.caja((-.126, .155, 1.392 + i * .006), (.022, .003, .0025), "negro") for i in range(3)]
    # cuello: aro de sellado
    o.en("cuello", "chest"); trapo(o, [(1.462, 0, -.004, .1, .084), (1.49, 0, -.002, .082, .076), (1.52, 0, .0, .068, .068), (1.556, 0, .002, .062, .062)], "azul2", 28, 2.1, .008, [(1.52, .002, .03)])
    G = [(1.458, 0, -.003, .118, .096), (1.476, 0, -.003, .112, .092), (1.492, 0, -.003, .1, .084)]; cascara(o, G, "ceramica", -52, 232, .012, 32, 2.3, labio=.004); ribete(o, G, 1.49, -52, 232, .0032, "plata", .011, 2.3, 30)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o)
    o.caja((0, .124, 1.031), (.062, .014, .046), "grafito", b=.005); o.caja((0, .132, 1.031), (.05, .004, .034), "plata", b=.002); sello(o, (0, .1345, 1.031), (-1, 0, 0), (0, 0, 1), .013, .0008)
    for g in (36, 58, 122, 144): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .998), (.042, .03, .07), "azul", g - 90, "plata")
    for s in (1, -1): cascara(o, [(.9, 0, 0, .152, .112), (.95, 0, 0, .154, .116), (.995, 0, 0, .15, .114)], "azul", 90 - s * 90 - 26, 90 - s * 90 + 26, .012, 10, 2.5, labio=.004)
    bolsillo(o, (0, -.112, .995), (.13, .05, .09), "azul2", 180, "plata"); o.cil((0, -.142, .93), .03, .15, "acolchado", "x", 18, b=.01); [o.cil((s * .045, -.142, .93), .0315, .014, "correa", "x", 18, b=.002) for s in (1, -1)]


def pierna(o):
    x = .1; o.en("muslo", "thR")
    cascara(o, tramo(MUSLO, .66, .7, .75, .8), "azul", 22, 116, .011, 16, 2.4); ribete(o, MUSLO, .662, 22, 116, .0024, "plata", .01, 2.4, 14); cascara(o, tramo(MUSLO, .68, .73, .78), "ceramica", 44, 92, .0145, 10, 2.4); franjas(o, tramo(MUSLO, .681, .73, .779), 68, .0158, w=5, sep=9, e=2.4)
    for z in (.645, .765): cascara(o, tramo(MUSLO, z - .009, z + .009), "correa", 0, 359.9, .004, 26, 2.4); o.caja(punto(MUSLO, z, 124, .008, 2.4), (.016, .016, .022), "plata", b=.003)
    o.en("rodilla", "shR"); R = RODILLA
    cascara(o, R, "ceramica", 20, 160, .014, 18, 2.4, labio=.005); cascara(o, tramo(R, .492, .522, .552), "azul", 58, 122, .0175, 8, 2.4); [o.tubo([punto(R, z, g, .0185, 2.4) for g, z in ((66, .505 + k), (90, .522 + k), (114, .505 + k))], .003, "blanco", 6) for k in (-.004, .012)]
    for z in (.478, .562): cascara(o, tramo(R, z - .007, z + .007), "correa", 160, 380, .004, 18, 2.3)
    S = CANILLA; cascara(o, S, "ceramica", 22, 158, .012, 20, 2.4, labio=.004); franjas(o, tramo(S, .204, .25, .3, .37, .434), 90, .0138, w=9, sep=16, e=2.4); cascara(o, tramo(S, .3, .34, .38), "azul2", 116, 146, .0135, 6, 2.4)
    [o.caja(punto(S, .315 + i * .013, 131, .0145, 2.4), (.024, .022, .0045), "plata", b=.001) for i in range(5)]
    for z in (.262, .372): cascara(o, tramo(S, z - .01, z + .01), "correa", 158, 382, .004, 18, 2.3); o.caja(punto(S, z, 172, .007, 2.4), (.012, .018, .022), "plata", b=.003)
    C.bota(o, "cuero", "goma", None, "azul", "correa", "plata")
    piel(o, [(.142, x, .041, .0555, .0295), (.176, x, .036, .049, .0235), (.1965, x, .0285, .0355, .0145)], "plata", 20, 2.6, "y")


def brazo(o):
    x = .2
    # hombrera: cúpula laqueada con canto de plata y la franja blanca
    o.en("hombro", "uaR"); H = HOMBRO; T = [(z, a, b, c + .017, d + .017) for z, a, b, c, d in tramo(H, 1.325, 1.36, 1.4, 1.44, 1.47, 1.494)] + [(1.512, x - .05, 0, .014, .02)]
    piel(o, T, "azul", 30, 2.5); ribete(o, T, 1.328, 0, 359, .0045, "plata", .0005, 2.5, 32); cascara(o, T[1:5], "ceramica", -13, 13, .004, 6, 2.5, labio=.0015); cascara(o, tramo(T, 1.36, 1.372), "blanco", 20, 74, .0008, 8, 2.5, labio=.0002); cascara(o, tramo(T, 1.38, 1.392), "blanco", 20, 74, .0008, 8, 2.5, labio=.0002)
    cascara(o, tramo(H, 1.268, 1.3, 1.335, d=.004), "ceramica2", -72, 72, .01, 16, 2.4)
    for g in (-54, 54): o.bulon(punto(H, 1.29, g, .0145, 2.4), normal(g), "acero", .0062, .003)
    o.en("ruedo", "uaR"); BR = [(1.17, x, 0, .049, .054), (1.2, x, 0, .053, .058), (1.23, x, 0, .054, .06)]; cascara(o, BR, "azul2", 0, 359.9, .006, 26, 2.3)
    o.en("codo", "laR"); A = CODO
    cascara(o, A, "ceramica", -96, 96, .0105, 22, 2.4, labio=.004); ribete(o, A, .917, -96, 96, .0024, "plata", .009, 2.4, 20); franjas(o, tramo(A, .93, .98, 1.03, 1.075), -36, .012, w=8, sep=15, e=2.4)
    for z in (.94, 1.05): cascara(o, tramo(A, z - .008, z + .008), "correa", 96, 264, .004, 14, 2.3)
    o.torno((x, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.012, -.022)], "azul", "y", 18); torno(o, (x, -.066, 1.135), [(.014, .0), (.012, -.003), (.0005, -.004)], "plata", "y", 14)
    tor(o, (x, 0, .9), .042, .0045, "goma", n=20); C.mano(o, "guante", "azul", "azul2")


def unicos(o):
    """Pistolera a la derecha, contratos a la izquierda y la tableta en el antebrazo izquierdo."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.2, .01, .72))); o.caja((0, 0, 0), (.036, .07, .15), "grafito", b=.01); o.caja((.004, -.004, .085), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .05), (.042, .076, .014), "correa", b=.003); o.caja((.02, .0, -.02), (.004, .04, .06), "azul", b=.002); o.volver()
    o.en("carpeta", "thL"); o.mover(mat(rot("x", -5), (-.198, .006, .73))); o.caja((0, 0, 0), (.03, .095, .13), "azul", b=.008); o.caja((-.004, 0, .034), (.032, .1, .062), "azul2", b=.007); o.caja((-.0205, 0, .004), (.004, .03, .02), "plata", b=.002); [o.cil((.0, .03 - i * .03, .072), .005, .03, "plata" if i else "naranja", "z", 8) for i in range(3)]; o.volver()
    o.en("tableta", "laL"); o.mover(mat(rot("y", -90) @ rot("z", 0), (-.262, 0, .995))); o.caja((0, 0, 0), (.125, .078, .014), "grafito", b=.004); o.caja((0, 0, .0076), (.108, .062, .002), "vidrio", b=.0006); [o.caja((-.042 + i * .016, -.018 + (.004 + .006 * i) / 2, .009), (.009, .008 + .006 * i, .001), "luz") for i in range(5)]; o.tubo([(-.045, .012, .0095), (-.02, .018, .0095), (.0, .008, .0095), (.03, .024, .0095)], .0014, "luz", 5); [o.caja((s * .046, 0, -.01), (.014, .1, .012), "correa", b=.003) for s in (1, -1)]; o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(-.012, 0, -.026, .082, .098), (.02, 0, -.018, .092, .108), (.06, 0, -.008, .099, .116), (.1, 0, -.006, .102, .12), (.14, 0, -.008, .102, .12), (.18, 0, -.012, .094, .111), (.212, 0, -.016, .074, .089), (.234, 0, -.018, .044, .054), (.244, 0, -.018, .013, .017)]


def casco(o, m="ceramica", f="azul"):
    """Casco cerrado con la doble franja sobre la coronilla y orejeras."""
    piel(o, CASCO[3:], m, 36, 2.25); cascara(o, CASCO[:4], m, 156, 384, .004, 32, 2.25)
    for s in (1, -1): o.tubo([(s * .017, y, z) for y, z in [(punto(CASCO, z, 90, .001, 2.25)[1], z) for z in (.142, .17, .2, .222)] + [(q, .2475) for q in (.03, -.02, -.055)] + [(punto(CASCO, z, 270, .001, 2.25)[1], z) for z in (.222, .19, .15, .1, .05, .01)]], .0062, f, 6)
    ribete(o, CASCO, -.01, 156, 384, .0036, "plata", .003, 2.25, 28)
    for s in (1, -1): torno(o, (s * .1, -.006, .082), [(.0005, s * .02), (.012, s * .019), (.02, s * .015), (.025, s * .006), (.026, 0)], "azul2" if m != "azul" else "grafito", "x", 22); tor(o, (s * .1155, -.006, .082), .0195, .0022, "plata", "x", 20, 6); o.cil((s * .12, -.006, .082), .006, .004, "luz", "x", 12)


def visor(o, z0=.048, z1=.128, m="visor", a=70, marco="plata", g=.0085):
    q = (z1 - z0); Z = [corte(CASCO, z0 + q * k, .001) for k in (0, .33, .66, 1.)]; cascara(o, Z, m, 90 - a, 90 + a, g, 34, 2.25, labio=.004)
    for z in (z0, z1): ribete(o, Z, z, 90 - a, 90 + a, .0036, marco, g * .5, 2.25, 32)


def boquera(o, m="ceramica", f="azul"):
    """Mentonera con salida de aire."""
    K = [(-.032, 0, .01, .05, .072), (-.012, 0, .008, .066, .092), (.018, 0, .002, .08, .107), (.05, 0, -.003, .092, .117)]; cascara(o, K, m, 34, 146, .012, 22, 2.3, labio=.005); piel(o, CRANEO, "azul2", 24, 2.2)
    [o.caja(punto(K, -.006 + i * .0105, 90, .0125, 2.3), (.03 - .004 * abs(i - 1), .006, .0052), "negro", b=.001) for i in range(3)]
    for s in (1, -1): o.mover(mat(rot("z", -s * 36), (s * .047, .083, .004))); o.cil((0, .012, 0), .0165, .022, "grafito", "y", 18, b=.003); tor(o, (0, .0235, 0), .0125, .002, "plata", "y", 16, 6); [o.caja((0, .024, -.006 + i * .006), (.018, .002, .0022), "negro") for i in range(3)]; o.volver()


def cab_asalto(o): casco(o); boquera(o); visor(o); o.caja((.092, .075, .152), (.018, .05, .022), "grafito", b=.005); o.cil((.092, .102, .152), .0078, .01, "luz", "y", 14)


def cab_antitanque(o):
    """Casco azul con telémetro sobre un ojo."""
    casco(o, "azul", "ceramica"); boquera(o, "azul", "ceramica"); visor(o)
    o.caja((.045, .137, .098), (.062, .03, .044), "grafito", b=.007); o.torno((.036, .15, .098), [(.017, 0), (.019, .004), (.019, .024), (.0165, .03)], "grafito", "y", 20); torno(o, (.036, .176, .098), [(.0155, .0), (.008, .003), (.0005, .004)], "luz", "y", 18); o.cil((.066, .152, .106), .008, .03, "grafito", "y", 14); o.cil((.066, .1675, .106), .006, .002, "naranja", "y", 12); o.tubo(suave([(.076, .13, .098), (.1, .09, .1), (.11, .04, .09)], 4), .005, "goma", 6)


def cab_apoyo(o):
    """Casco de buzo de la infantería de marina: burbuja, aro abulonado y lámpara."""
    piel(o, CRANEO, "azul2", 24, 2.2); B = [(-.02, 0, -.004, .108, .112), (.03, 0, -.004, .124, .128), (.08, 0, -.004, .131, .135), (.13, 0, -.006, .128, .131), (.18, 0, -.01, .111, .114), (.222, 0, -.014, .078, .08), (.248, 0, -.016, .04, .042), (.256, 0, -.016, .012, .012)]
    cascara(o, B[:6], "ceramica", 148, 392, .003, 34, 2.05); piel(o, B[4:], "ceramica", 36, 2.05); V0 = [corte(B, z, -.004) for z in (.0, .05, .1, .15, .192)]; cascara(o, V0, "visor", 24, 156, .006, 30, 2.05, labio=.002)
    for a in (28, 152): o.tubo([punto(B, z, a, .002, 2.05) for z in np.linspace(-.004, .194, 12)], .0068, "plata", 8)
    for z in (.0, .192): ribete(o, B, z, 28, 152, .0068, "plata", .002, 2.05, 30)
    for z, g in ((.05, 25), (.1, 25), (.15, 26), (.05, 155), (.1, 155), (.15, 154)): o.bulon(punto(B, z, g, .008, 2.05), normal(g), "acero", .006, .004)
    A = [(-.036, 0, -.006, .122, .124), (-.022, 0, -.006, .126, .128), (-.008, 0, -.005, .12, .123)]; piel(o, A, "ceramica2", 40, 2.05); [o.bulon(punto(A, -.022, i * 30 + 15, .0, 2.05), normal(i * 30 + 15), "plata", .0085, .005) for i in range(12)]
    for s in (1, -1): o.tubo([(s * .017, y, z) for y, z in ((.098, .2), (.066, .234), (.02, .2585), (-.03, .2595), (-.075, .244), (-.112, .2), (-.134, .14), (-.137, .07), (-.13, .01))], .0066, "azul", 6)
    o.caja((-.128, .03, .15), (.03, .05, .04), "ceramica2", b=.006); o.torno((-.134, .06, .15), [(.022, -.02), (.028, .0), (.028, .012), (.024, .014)], "plata", "y", 20); torno(o, (-.134, .072, .15), [(.0235, 0), (.012, .003), (.0005, .004)], "luz", "y", 20)
    for s in (1, -1): P = suave([(s * .112, .05, -.02), (s * .15, .02, -.05), (s * .15, -.05, -.07), (s * .1, -.12, -.08)], 5); o.tubo(P, .013, "goma", 8); [tor(o, p, .0135, .0028, "grafito", "z", 12, 6) for p in P[2:-1:3]]


def cab_tirador(o):
    """Tropa de altura: pasamontañas, antiparras ámbar y capucha blanca."""
    piel(o, CRANEO, "azul2", 26, 2.2); [cascara(o, [(z - .006, *corte(CRANEO, z - .006, .001)[1:]), (z + .006, *corte(CRANEO, z + .006, .001)[1:])], "tela", -10, 190, .0045, 22, 2.2, labio=.002) for z in (-.008, .012, .032)]
    piel(o, [(.03, 0, .098, .03, .012), (.048, 0, .108, .022, .016), (.062, 0, .106, .014, .014)], "azul2", 14, 2.)
    Z = [(.066, 0, .008, .079, .098), (.086, 0, .006, .084, .105), (.108, 0, .003, .087, .105), (.122, 0, .0, .086, .1)]; cascara(o, Z, "ambar", 28, 152, .009, 26, 2.3, labio=.003); [ribete(o, Z, z, 26, 154, .0048, "goma", .005, 2.3, 26) for z in (.067, .121)]; [o.tubo([punto(Z, z, a, .005, 2.3) for z in (.067, .085, .105, .121)], .0048, "goma", 6) for a in (26, 154)]
    H = [(-.075, 0, -.034, .15, .122), (-.04, 0, -.028, .126, .116), (.0, 0, -.018, .112, .116), (.05, 0, -.008, .112, .122), (.1, 0, -.006, .115, .126), (.15, 0, -.01, .113, .124), (.19, 0, -.016, .1, .112), (.226, 0, -.022, .072, .084), (.25, 0, -.026, .034, .042), (.257, 0, -.026, .01, .014)]
    I = [corte(H, z) for z in np.linspace(-.075, .16, 15)]; r = np.random.default_rng(3); I = [(z, x, y, a + .003 * math.sin(z * 90), b + .004 * math.sin(z * 70 + 1)) for z, x, y, a, b in I]
    cascara(o, I, "acolchado", 142, 398, .01, 40, 2.15); piel(o, [corte(H, z, .01) for z in (.158, .19, .226)] + [(.252, 0, -.026, .045, .053), (.266, 0, -.026, .012, .016)], "acolchado", 36, 2.15)
    F = [punto(I, z, 38, .008, 2.15) for z in np.linspace(-.072, .15, 12)]; G = [punto(H, .163, a, .008, 2.15) for a in np.linspace(48, 132, 9)]; D = [(-x, y, z) for x, y, z in F[::-1]]; o.tubo(suave([V(p) for p in F + G + D], 2), .0125, "acolchado", 10)
    for s in (1, -1): o.tubo([(s * .06, .112, -.03), (s * .056, .13, -.07), (s * .05, .134, -.11)], .003, "correa", 6); o.cil((s * .05, .134, -.115), .0055, .018, "plata", "z", 10)
    o.caja((.118, .02, .16), (.02, .06, .03), "grafito", b=.005); o.cil((.118, .054, .16), .009, .014, "luz", "y", 14)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def mochila(o, W=.125, h0=-.17, h1=.12, p=.07, m="azul"):
    S = [(h0, 0, -p - .006, W * .9, p * .82), (h0 + .02, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .88, p * .8)]; piel(o, S, m, 30, 4.4); return S


def moc_asalto(o):
    """Mochila con el dron de reparto plegado arriba."""
    S = mochila(o); cascara(o, tramo(S, -.13, -.03, .07), "ceramica", 214, 326, .008, 18, 4.4); franjas(o, tramo(S, -.128, -.03, .068), 270, .0095, w=9, sep=16, e=4.4); [o.caja((s * .13, -.075, -.06), (.05, .08, .12), "azul2", b=.012) for s in (1, -1)]; [o.caja((s * .156, -.075, -.03), (.006, .03, .02), "plata", b=.002) for s in (1, -1)]
    # dron
    z = .165; o.caja((0, -.07, .13), (.15, .09, .02), "grafito", b=.005); piel(o, [(-.13, 0, z, .03, .02), (-.11, 0, z, .045, .032), (-.02, 0, z + .002, .05, .034), (.0, 0, z, .036, .024)], "ceramica", 22, 3., "y"); cascara(o, [(-.1, 0, z, .0455, .033), (-.03, 0, z + .002, .05, .034)], "azul", 66, 78, .001, 4, 3., "y", .0003); cascara(o, [(-.1, 0, z, .0455, .033), (-.03, 0, z + .002, .05, .034)], "azul", 102, 114, .001, 4, 3., "y", .0003); o.caja((0, -.131, z), (.04, .008, .014), "luz", b=.002)
    for s in (1, -1):
        for y in (-.115, -.02): o.tubo([(s * .04, y, z), (s * .1, y - .008 * (1 if y < -.05 else -1), z + .012)], .0075, "azul", 8); c = (s * .125, y - .01 * (1 if y < -.05 else -1), z + .014); tor(o, c, .042, .0052, "azul", n=26, k=7); o.cil(c, .011, .022, "grafito", "z", 14, b=.002); [caja(o, c, (.078, .008, .0022), "plata", r=rot("z", 25 + 90 * k)) for k in (0, 1)]


def moc_antitanque(o):
    """Tres misiles en tubos sellados, con su número de inventario."""
    o.caja((0, -.022, -.01), (.23, .044, .29), "azul2", b=.014)
    for i, x in enumerate((-.078, 0, .078)):
        z = .05 + (.03 if not i % 2 == 0 else 0.); o.cil((x, -.088, z), .034, .44, "ceramica", "z", 24, b=.004); [o.cil((x, -.088, z + q), .0372, .022, "azul", "z", 24, b=.003) for q in (-.19, .06)]; torno(o, (x, -.088, z + .22), [(.034, 0), (.036, .006), (.036, .03), (.03, .04), (.0005, .042)], "azul", "z", 24); o.cil((x, -.123, z - .06), .006, .006, "naranja", "y", 10); numero(o, (x, -.1222, z + .0), (1, 0, 0), (0, 0, 1), .032, "704"[i] + "3", e=.001); o.torno((x, -.088, z - .222), [(.03, 0), (.024, -.014), (.012, -.016)], "grafito", "z", 20)
    for z in (-.1, .13): o.caja((0, -.085, z), (.252, .094, .018), "correa", b=.004); o.caja((.09, -.134, z), (.028, .006, .024), "plata", b=.002)


def moc_apoyo(o):
    """Generador de la ametralladora de riel: bobinas de cobre a la vista y aletas."""
    S = mochila(o, .14, -.19, .13, .078, "ceramica"); [cascara(o, tramo(S, z - .012, z + .012), "azul", 0, 359.9, .004, 34, 4.4) for z in (-.15, .09)]
    o.caja((0, -.158, -.03), (.17, .024, .17), "grafito", b=.008)
    for i in range(8): z = -.098 + i * .0195; o.cil((-.028, -.17, z), .032, .0135, "cobre", "z", 22, b=.004)
    o.cil((-.028, -.17, -.03), .019, .19, "acero", "z", 16); [o.caja((.048, -.172, -.095 + i * .0165), (.05, .02, .007), "plata", b=.0015) for i in range(9)]
    for s in (1, -1): o.cil((s * .152, -.07, -.04), .03, .22, "plata", "z", 22, b=.012); [o.cil((s * .152, -.07, z), .0325, .016, "azul", "z", 22, b=.002) for z in (-.1, .02)]
    o.caja((0, -.1, .15), (.1, .06, .05), "azul2", b=.01); o.cil((.0, -.1, .186), .014, .028, "luz", "z", 16, b=.004); P = suave([(.13, -.07, -.1), (.2, -.03, -.16), (.215, .06, -.2), (.17, .16, -.17), (.115, .24, -.08)], 5); o.tubo(P, .0165, "goma", 8); [tor(o, p, .0172, .003, "plata", "y", 12, 6) for p in P[3:-2:3]]


def moc_tirador(o):
    """Mochila de altura, con esquís cortos cruzados y antena."""
    S = mochila(o, .12, -.17, .13, .062, "acolchado"); cascara(o, tramo(S, .05, .09, .125), "azul", 190, 350, .009, 20, 4.4); [o.caja((s * .055, -.137, -.03), (.02, .008, .24), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .055, -.143, .0), (.028, .006, .018), "plata", b=.002) for s in (1, -1)]
    for s in (1, -1):
        o.mover(mat(rot("y", s * 24), (0, -.152 - .012 * (s > 0), .02))); K = [(-.3, 0, 0, .021, .0045), (-.28, 0, 0, .027, .005), (.24, 0, 0, .026, .005), (.32, 0, .006, .028, .0045), (.38, 0, .024, .022, .004), (.4, 0, .036, .008, .003)]; piel(o, K, "ceramica", 18, 3.4); [o.caja((k * .009, -.0056, .02), (.0055, .0012, .5), "azul") for k in (1, -1)]; o.caja((0, -.004, .0), (.046, .02, .1), "grafito", b=.004); o.volver()
    o.cil((.1, -.05, .3), .003, .36, "grafito", "z", 8); o.cil((.1, -.05, .15), .008, .05, "goma", "z", 10); o.cil((0, -.075, -.195), .045, .27, "azul2", "x", 20, b=.012); [o.cil((s * .08, -.075, -.195), .0465, .014, "correa", "x", 20, b=.002) for s in (1, -1)]


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 16), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], "goma", 14, 3.); piel(o, [(-.112, 0, 0, .017, .0235), (-.1, 0, 0, .0185, .0255)], "azul", 14, 3.); o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "grafito", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def carcasa(o, S, n=22, m="ceramica", f="azul", g=.8):
    """Cuerpo del arma: cáscara de cerámica con la doble franja a lo largo, tornillería y testigos."""
    piel(o, S, m, n, 4., "y"); y0, y1 = S[0][0], S[-1][0]; P = lambda y, a, d: (lambda p: (p[0], y, p[1]))(punto(S, y, a, d, 4.)); I = lambda y: corte(S, y)
    L = [I(y0 + (y1 - y0) * k) for k in np.linspace(.1, g, 6)]
    for a in (18, -2): cascara(o, L, f, a, a + 10, .0018, 3, 4., "y", .0005); cascara(o, L, f, 170 - a, 180 - a, .0018, 3, 4., "y", .0005)
    for s in (1, -1): [o.bulon(P(y0 + (y1 - y0) * k, -22 if s > 0 else 202, .0005), (s, 0, 0), "acero", .0045, .002) for k in (.15, .45, .75)]; [o.caja(P(y0 + (y1 - y0) * (.5 + i * .06), -16 if s > 0 else 196, .001), (.003, .01, .006), "luz", b=.001) for i in range(3)]


def rieles(o, y0, y1, z, r=.011, sep=.021, n=6, cobre=True):
    """Caño de riel: dos guías paralelas, bobinas de cobre y boca partida."""
    for s in (1, -1): o.caja((0, (y0 + y1) / 2, z + s * sep / 2), (r * 1.25, y1 - y0, r * .95), "acero", b=.002)
    L = (y1 - y0) * .62
    for i in range(n): y = y0 + .012 + L * i / n; o.cil((0, y, z), sep * .92, L / n * .56, "cobre" if cobre else "grafito", "y", 20, b=.0025)
    o.caja((0, y0 + L + .012, z), (r * 1.9, .02, sep * 2.05), "grafito", b=.004); o.caja((0, y1 - .012, z), (r * 1.9, .026, sep * 2.05), "grafito", b=.004); o.caja((0, y1 + .002, z), (r * .7, .004, sep * .55), "luz", b=.001)


def arma_asalto(o):
    carcasa(o, [(-.245, 0, -.006, .018, .05), (-.2, 0, -.001, .022, .05), (-.12, 0, .008, .021, .033), (-.05, 0, .01, .0235, .038), (.1, 0, .012, .025, .042), (.2, 0, .012, .0235, .036), (.33, 0, .012, .0205, .028), (.36, 0, .012, .015, .021)]); o.caja((0, -.25, -.008), (.036, .014, .104), "goma", b=.005); mango(o); rieles(o, .355, .53, .012, .0095, .0165, 5)
    o.mover(mat(rot("x", -8), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0135, .031), (-.03, 0, 0, .0135, .031), (.01, 0, 0, .0135, .031)], "azul", 14, 4.4), piel(o, [(-.16, 0, .009, .0155, .034), (-.145, 0, .008, .0155, .034)], "plata", 14, 4.4), [o.caja((s * .0136, .008, -.12 + i * .02), (.0015, .03, .006), "luz") for i in range(4) for s in (1, -1)])); o.volver()
    o.caja((0, .06, .057), (.017, .22, .012), "grafito", b=.003); mira(o, .03, .092); [o.caja((s * .022, .24 + i * .028, .006), (.003, .016, .012), "negro", b=.001) for i in range(4) for s in (1, -1)]; o.caja((0, .26, -.026), (.028, .08, .022), "goma", b=.006)


def arma_antitanque(o):
    """Lanzador de misiles de dos tubos, de caja."""
    z = .07; octo_ = [(-.4, 0, z, .05, .075), (-.38, 0, z, .058, .083), (.42, 0, z, .058, .083), (.44, 0, z, .052, .077)]; piel(o, octo_, "ceramica", 28, 6., "y"); [cascara(o, [(a, 0, z, .058, .083), (b, 0, z, .058, .083)], m, 0, 359.9, g, 30, 6., "y", .001) for a, b, m, g in ((-.36, -.33, "azul", .004), (-.12, .05, "azul", .002), (.3, .33, "azul", .004), (.385, .415, "plata", .005))]
    for k in (1, -1): o.cil((0, .443, z + k * .038), .034, .01, "grafito", "y", 24, hueco=.029); suelto(o, lambda k=k: (o.torno((0, .43, z + k * .038), [(.028, -.02), (.028, .01), (.022, .034), (.01, .048), (.0005, .051)], "grafito" if k > 0 else "naranja", "y", 22),)); o.torno((0, -.4, z + k * .038), [(.033, 0), (.037, -.03), (.031, -.032), (.02, -.004)], "grafito", "y", 24)
    for s in (1, -1): numero(o, (s * .0595, .16, z + .02), (0, s, 0), (0, 0, 1), .05, "407", e=.0016); sello(o, (s * .0605, -.035, z), (0, s, 0), (0, 0, 1), .036, .002, "blanco")
    mango(o); o.caja((0, .0, -.012), (.034, .15, .026), "grafito", b=.007); o.caja((0, .25, -.045), (.03, .04, .075), "goma", b=.008); o.caja((0, -.2, -.02), (.05, .15, .028), "goma", b=.01); o.caja((-.09, .06, .1), (.05, .13, .085), "azul", b=.012); lente(o, (-.09, .13, .108), .024, .02, "plata", "visor"); o.caja((-.09, .02, .152), (.036, .05, .022), "grafito", b=.004); o.caja((-.09, -.006, .152), (.026, .003, .014), "luz")


def arma_apoyo(o):
    carcasa(o, [(-.27, 0, -.012, .022, .052), (-.2, 0, -.004, .032, .06), (-.08, 0, .002, .04, .058), (.1, 0, .004, .042, .06), (.2, 0, .006, .036, .048), (.23, 0, .008, .028, .036)], 24); o.caja((0, -.276, -.014), (.042, .014, .112), "goma", b=.005); mango(o, -.06)
    rieles(o, .22, .64, .01, .0135, .03, 11); [o.tubo([(s * .036, .23, .01 + k * .026), (s * .036, .5, .01 + k * .026)], .0052, "ceramica", 8) for s in (1, -1) for k in (1, -1)]; [o.caja((0, y, .01), (.086, .018, .076), "azul", b=.008) for y in (.24, .5)]
    o.caja((-.062, .04, -.02), (.06, .16, .1), "azul", b=.012); suelto(o, lambda: (o.caja((0, .03, -.095), (.085, .14, .1), "ceramica", b=.014), o.caja((0, .03, -.07), (.089, .144, .02), "azul", b=.004), *(o.caja((s * .0435, .03, -.11), (.002, .08, .012), "luz") for s in (1, -1))))
    pie = [(s * .012, .52, -.03) for s in (1, -1)]; [o.tubo([(s * .014, .5, -.03), (s * .03, .4, -.046), (s * .034, .3, -.046)], .0058, "acero", 8) for s in (1, -1)]
    o.tubo(suave([(0, .02, .06), (0, .03, .104), (0, .14, .104), (0, .15, .06)], 4), .0095, "grafito", 8); mira(o, -.05, .096, .015, .07); o.caja((0, -.05, .072), (.018, .05, .02), "grafito", b=.003)


def arma_tirador(o):
    carcasa(o, [(-.32, 0, -.016, .019, .054), (-.26, 0, -.01, .022, .053), (-.16, 0, .004, .02, .03), (-.05, 0, .01, .022, .034), (.1, 0, .012, .0235, .036), (.24, 0, .012, .021, .028), (.38, 0, .012, .017, .021)], g=.66); o.caja((0, -.326, -.016), (.036, .014, .114), "goma", b=.005); o.caja((0, -.2, .036), (.027, .11, .022), "azul", b=.007); mango(o)
    rieles(o, .37, .82, .012, .0085, .015, 9); o.cil((0, .875, .012), .019, .13, "grafito", "y", 22, b=.004); [o.caja((s * .0185, .84 + i * .022, .012), (.003, .012, .014), "negro", b=.001) for i in range(4) for s in (1, -1)]; o.cil((0, .941, .012), .008, .003, "negro", "y", 14)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "azul", b=.006), o.caja((0, .09, -.084), (.027, .064, .012), "plata", b=.003))); o.caja((0, .03, .053), (.017, .24, .012), "grafito", b=.003); mira(o, .03, .094, .022, .2); [o.caja((0, y, .069), (.02, .022, .026), "azul", b=.003) for y in (-.02, .08)]; o.caja((0, .3, .036), (.02, .06, .016), "grafito", b=.003)
    for s in (1, -1): o.tubo([(s * .014, .43, -.012), (s * .026, .55, -.026), (s * .028, .64, -.028)], .0055, "acero", 8)


def construir(): return C.armar(globals(), (C.tela, torso, cadera, pierna, brazo, unicos), ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"))
