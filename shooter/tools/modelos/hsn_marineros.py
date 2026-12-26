"""Infantería de marina de la Nación de Alta Mar (HSN) para el shooter: coraza blanca y verde agua con filete de oro sobre traje de
neopreno, casco cerrado con la gaviota y las olas en la frente, y cosas de a bordo: salvavidas, cabos, torpedos y una gaviota mecánica.
Mismas ideas que HSN_marina, HSN_infanteria y HSN_montana del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import punto, suave, trapo, ribete, bolsillo, mira, TRONCO, CRANEO
from nre_legionarios import cara
from armas import prisma
from nas_yanakuna import caja, torno, disco, antiojos, orejera
from shd_caudales import segmento, manguera, escama, mango as mango_shd
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO

MATS = {
    "tela": dict(c=(32, 56, 64), c2=(26, 47, 55), cm=.5, cu=.5, cb=.25, r=.82, me=0., g=.12, s=.85, ba=.06, fi=(74, 104, 110)),
    "tela2": dict(c=(23, 38, 45), c2=(19, 32, 38), cm=.5, cu=.5, cb=.2, r=.8, me=0., g=.12, s=.85, ba=.05, fi=(62, 86, 94)),
    "blanca": dict(c=(200, 205, 198), c2=(186, 193, 186), cm=.7, cu=.5, cb=.2, r=.32, me=.02, g=.6, s=.9, ba=.07, pan=1.1, pl=.22, fi=(122, 134, 132)),
    "blanca2": dict(c=(150, 158, 153), r=.44, me=.06, g=.55, s=.85, ba=.05, fi=(98, 110, 108)),
    "mar": dict(c=(30, 106, 104), c2=(24, 90, 90), cm=.5, cu=.5, cb=.2, r=.28, me=.12, g=.6, s=.9, ba=.05, pan=1.1, pl=.22, fi=(142, 176, 170)),
    "mar2": dict(c=(20, 58, 64), c2=(16, 49, 55), cm=.5, cu=.5, cb=.15, r=.36, me=.16, g=.55, s=.85, ba=.05, fi=(96, 130, 132)),
    "gris": dict(c=(84, 92, 96), c2=(72, 80, 84), cm=.5, cu=.5, cb=.15, r=.48, me=.35, g=.6, s=.8, ba=.05, pan=1., pl=.25, fi=(148, 156, 158)),
    "grafito": dict(c=(40, 45, 50), r=.44, me=.5, g=.6, s=.65, ba=0., fi=(118, 128, 134)),
    "acero": dict(c=(126, 132, 134), r=.28, me=.9, g=.45, s=.6, ba=0.),
    "oro": dict(c=(186, 140, 62), c2=(160, 118, 52), cm=.6, cu=.5, cb=.15, r=.32, me=.85, g=.4, s=.8, ba=0., fi=(240, 204, 128)),
    "lona": dict(c=(116, 132, 128), c2=(98, 114, 112), cm=.8, cu=.5, cb=.2, r=.92, me=0., g=.3, s=.9, ba=.1, fi=(162, 176, 170)),
    "capucha": dict(c=(38, 92, 92), c2=(30, 78, 80), cm=.6, cu=.5, cb=.25, r=.92, me=0., g=.3, s=.9, ba=.08, fi=(110, 150, 146)),
    "lana": dict(c=(40, 50, 60), c2=(33, 42, 51), cm=.4, cu=.5, cb=.25, r=.95, me=0., g=.3, s=.9, ba=.04, fi=(88, 102, 114)),
    "cabo": dict(c=(196, 160, 86), c2=(172, 138, 72), cm=.4, cu=.5, cb=.3, r=.9, me=0., g=.35, s=.9, ba=.05, fi=(230, 204, 146)),
    "correa": dict(c=(62, 58, 50), r=.78, me=0., g=.35, s=.7, ba=.04, fi=(112, 106, 92)),
    "cuero": dict(c=(46, 44, 42), c2=(38, 37, 36), cm=1., cu=.5, cb=.15, r=.5, me=.05, g=.45, s=.9, ba=.25, fi=(100, 98, 92)),
    "goma": dict(c=(26, 30, 33), r=.82, me=0., g=.25, s=.8, ba=.3, fi=(62, 70, 74)),
    "guante": dict(c=(30, 38, 44), r=.76, me=0., g=.3, s=.8, ba=0., fi=(80, 94, 102)),
    "naranja": dict(c=(212, 94, 34), c2=(194, 82, 28), cm=.5, cu=.5, cb=.2, r=.6, me=0., g=.35, s=.8, ba=.04, fi=(244, 170, 118)),
    "tez": dict(c=(158, 108, 80), r=.58, me=0., g=0., s=.35, ba=0.),
    "barba": dict(c=(38, 32, 30), r=.95, me=0., g=.1, s=.6, ba=0.),
    "visor": dict(c=(8, 24, 30), r=.05, me=.6, g=0., s=0., ba=0.),
    "vidrio": dict(c=(12, 34, 40), r=.07, me=.4, g=0., s=0., ba=0.),
    "ojo": dict(c=(20, 128, 140), r=.07, me=.5, g=0., s=0., ba=0.),
    "agua": dict(c=(60, 176, 184), r=.1, me=.1, g=0., s=0., ba=0., em=.3),
    "luz": dict(c=(136, 240, 255), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(112, 220, 236), r=.3, g=0., s=0., ba=0., em=.5),
    "insignia": dict(c=(214, 164, 76), r=.32, me=.75, g=0., s=.4, ba=0., pin=True),
    "marca": dict(c=(16, 52, 60), r=.5, g=0., s=.5, ba=0., pin=True),
    "blanco": dict(c=(214, 220, 212), r=.5, g=0., s=.5, ba=0., pin=True),
    "negro": dict(c=(10, 12, 14), r=.85, g=0., s=0., ba=0.),
}
MATS["laton"] = MATS["bronce"] = MATS["oro"]; MATS["jade2"] = MATS["mar2"]; MATS["marfil"] = MATS["blanca"]          # así los llaman las piezas compartidas


# -- emblemas ----------------------------------------------------------------------------------------------------
def olas(o, q, m, d=0., filas=(-.44, -.8), w=1.):
    P = lambda *p: o.malla([q(x, y, d) for x, y in p], [tuple(range(len(p)))], m)
    for k, y0 in enumerate(filas): f = lambda x: y0 + .09 * math.sin(x * 5.4 + 1.1); X = np.linspace(-w + .14 * k, w - .14 * k, 11); [P((a, f(a) - .075), (b, f(b) - .075), (b, f(b) + .075), (a, f(a) + .075)) for a, b in zip(X, X[1:])]


def gaviota(o, q, m="insignia", d=0., agua=True):
    """La gaviota sobre dos olas. q(x, y, d), en un cuadro de -1 a 1 (x hacia la derecha del que mira)."""
    P = lambda *p: o.malla([q(x, y, d) for x, y in p], [tuple(range(len(p)))], m)
    P((-.55, 0), (.1, -.12), (.62, .12), (.5, .22), (0, .14)); P((.6, .1), (.86, .14), (.6, .2)); P((-.92, .02), (-.86, -.1), (-.5, -.04), (-.5, .04)); P((-.1, .08), (.2, .14), (-.1, .62), (-.62, .86), (-.42, .5)); P((.12, .12), (.34, .16), (.42, .6), (.2, .92), (.1, .5))
    if agua: olas(o, q, m, d)


def tridente(o, q, m="insignia", d=0.):
    """El tridente que termina en ancla, de la bandera."""
    k = [0]; c = lambda *L: (k.__setitem__(0, k[0] + 1), o.malla([q(x, y, d + .0001 * k[0]) for x, y in L], [tuple(range(len(L)))], m))
    c((-.07, -.82), (.07, -.82), (.07, .62), (-.07, .62)); c((-.46, .1), (.46, .1), (.46, .23), (-.46, .23)); c((-.19, .58), (.19, .58), (0, 1.05))
    for s in (1, -1):
        c((s * .46 - .06, .2), (s * .46 + .06, .2), (s * .46 + .06, .56), (s * .46 - .06, .56)); c((s * .46 - .15, .52), (s * .46 + .15, .52), (s * .46, .9))
        for L in ([(0, -1.), (s * .42, -.86), (s * .36, -.68), (0, -.8)], [(s * .42, -.86), (s * .72, -.5), (s * .62, -.42), (s * .36, -.68)], [(s * .48, -.5), (s * .84, -.58), (s * .78, -.14)]): c(*(L if s > 0 else L[::-1]))


def salvavidas(o, c, R, r, eje="y"):
    """Aro salvavidas naranja con sus cuatro vendas y el cabo alrededor."""
    c = V(c, float); tor(o, c, R, r, "naranja", eje, 32, 12); u, w = {"y": (V([1., 0, 0]), V([0, 0, 1.])), "x": (V([0, 1., 0]), V([0, 0, 1.]))}[eje]
    for i in range(4):
        a = math.pi * (i / 2 + .25); D = [c + (u * math.cos(b) + w * math.sin(b)) * R for b in np.linspace(a - .16, a + .16, 4)]; o.tubo(D, r * 1.07, "blanca", 12)
    P = [c + (u * math.cos(b) + w * math.sin(b)) * (R + r * (1.1 + .55 * abs(math.sin(2 * b)))) for b in np.linspace(0, 2 * math.pi, 33)]; o.tubo(P, r * .16, "cabo", 5)


def rollo(o, c, R, r, n, eje="x", m="cabo"):
    """Cabo adujado."""
    c = V(c, float); d = {"x": V([1., 0, 0]), "y": V([0, 1., 0]), "z": V([0, 0, 1.])}[eje]
    for i in range(n): tor(o, c + d * r * 1.75 * (i - (n - 1) / 2), R * (1 + .04 * (i % 2)), r, m, eje, 26, 7)
    o.caja(c + V([0, 0, R]), (r * 2 * n + .006 if eje == "x" else r * 6, r * 6 if eje == "x" else r * 2 * n + .006, r * 3.4), "correa", b=.002)


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.2, 1.25, 1.31, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .003, a + .002, b + .006) for z, x, y, a, b in PETO]


def torso(o):
    o.en("pecho", "chest"); P = PETO; cascara(o, P, "tela2", 0, 359.9, .008, 44, 2.5, labio=.003)
    # peto: arriba blanco en dos hojas, abajo la banda verde agua que cruza
    for s in (1, -1):
        a, b = sorted((90 - s * 6, 90 - s * 72)); L = [corte(P, z, d) for z, d in ((1.348, .004), (1.366, .0085), (1.4, .006), (1.438, .0))]; cascara(o, L, "blanca", a, b, .013, 18, 2.5, labio=.005); ribete(o, L, 1.351, a, b, .0026, "oro", .0115, 2.5, 16)
        c, e = sorted((90 - s * 58, 90 - s * 71)); cascara(o, tramo(L, 1.368, 1.4, 1.432), "mar", c, e, .0146, 4, 2.5, labio=.002)
        a, b = sorted((90 - s * 74, 90 - s * 102)); segmento(o, P, 1.23, 1.35, a, b, "mar2", .011, .003, 8); [caja(o, punto(P, 1.262 + i * .016, 90 - s * 88, .0145, 2.5), (.004, .022, .0052), "negro", r=rot("z", 90 - 90 * s - s * 0)) for i in range(4)]
        o.bulon(punto(L, 1.42, 90 - s * 52, .0135, 2.5), normal(90 - s * 52), "oro", .0055, .003)
    B = [corte(P, z, d) for z, d in ((1.268, .004), (1.285, .0115), (1.318, .0115), (1.346, .004))]; cascara(o, B, "mar", 26, 154, .0125, 30, 2.5, labio=.005); ribete(o, B, 1.271, 26, 154, .0028, "oro", .011, 2.5, 28)
    [cascara(o, [corte(B, 1.297 + .009 * i), corte(B, 1.3005 + .009 * i)], "blanco", 40 + 5 * i, 62, .0133, 6, 2.5, labio=.0006) for i in range(3)]          # rayas de grado
    cascara(o, tramo(P, 1.35, 1.38, 1.41, 1.434), "gris", 84, 96, .0165, 4, 2.5, labio=.003); q = punto(P, 1.392, 90, .0176, 2.5); tridente(o, disco(q, (-1, 0, 0), (0, 0, 1), .0215), "luz", .0004)
    # abdomen: lamas que alternan
    S = [(z, x, y, a + .003, b + .003) for z, x, y, a, b in TRONCO]
    for i, z in enumerate((1.076, 1.12, 1.164, 1.208)): w = 60 + i * 2; segmento(o, S, z, z + .056, 90 - w, 90 + w, ("mar", "blanca")[i % 2], .0095 + .0008 * i, .004, 22, 2.5); segmento(o, S, z, z + .056, 270 - w + 8, 270 + w - 8, "mar2", .009, .003, 18)
    cerrar(o, [V(punto(S, z, a, d, 2.5)) for d in (.0135, .019) for z, a in ((1.262, 80), (1.262, 100), (1.214, 90))], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], "blanca")
    # espalda
    for s in (1, -1): a, b = sorted((270 + s * 9, 270 + s * 64)); segmento(o, P, 1.316, 1.44, a, b, "blanca", .0125, .004, 14, 2.5, "oro"); a, b = sorted((270 + s * 9, 270 + s * 52)); segmento(o, P, 1.258, 1.322, a, b, "mar", .0105, .004, 12, 2.5)
    for i in range(6): z = 1.1 + i * .058; p = V(punto(P if z > 1.2 else S, z, 270, .012, 2.5)); o.caja(p, (.04, .02, .042), "gris", b=.008); o.caja(p + V([0, -.0105, 0]), (.012, .003, .02), "agua" if i % 2 else "grafito", b=.001)
    for s in (1, -1):                   # tirantes del chaleco, con mosquetón
        L = [punto(P, 1.36, 90 - s * 46, .02, 2.5), (s * .098, .134, 1.44), (s * .1, .09, 1.488), (s * .1, .02, 1.501), (s * .094, -.06, 1.488), punto(P, 1.41, 270 + s * 36, .019, 2.5)]; o.tubo(suave(L, 4), .0112, "correa", 6); caja(o, V(L[1]) + V([0, .008, -.012]), (.034, .012, .026), "mar", b=.004, r=rot("x", 18)); caja(o, V(L[1]) + V([0, .015, -.014]), (.016, .004, .01), "oro", b=.001, r=rot("x", 18))
        manguera(o, [(s * .13, .066, 1.07), (s * .168, .03, 1.12), (s * .188, -.03, 1.2), (s * .172, -.09, 1.29), (s * .12, -.128, 1.34)], .0078)
    # cuello: gola de goma y pañuelo de marinero al costado
    o.en("cuello", "chest"); trapo(o, [(1.446, 0, -.002, .12, .098), (1.47, 0, .0, .112, .099), (1.496, 0, .004, .094, .092), (1.522, 0, .006, .078, .082), (1.55, 0, .004, .067, .069)], "tela", 30, 2.2, .009, [(1.475, .005, .03), (1.515, .004, .024)]); cascara(o, [(1.462, 0, -.001, .121, .101), (1.474, 0, .0, .115, .1), (1.486, 0, .002, .106, .097)], "blanca", 128, 412, .008, 30, 2.3, labio=.003)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "correa", .009); q = V((0, .125, 1.031)); o.cil(q, .031, .014, "oro", "y", 26, b=.004); tor(o, q + V([0, .0065, 0]), .026, .0024, "oro", "y", 26, 6); gaviota(o, disco(q + V([0, .0076, .002]), (-1, 0, 0), (0, 0, 1), .021), "marca", .0002, False)
    for g in (40, 58, 122, 140): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .998), (.042, .03, .066), "mar2", g - 90, "oro")
    for s in (1, -1): o.cil((s * .154, -.02, .99), .024, .1, "mar2", "z", 18, b=.009); [tor(o, (s * .154, -.02, z), .0242, .0026, "oro", "z", 16, 6) for z in (.96, 1.02)]; o.cil((s * .154, -.02, 1.046), .011, .016, "grafito", "z", 12); o.caja((s * .176, -.02, .99), (.004, .014, .034), "blanca", b=.001)
    bolsillo(o, (0, -.112, .99), (.15, .052, .1), "mar2", 180, "oro"); H = [(.9, 0, 0, .147, .107), (.94, 0, 0, .15, .111), (.985, 0, 0, .148, .11)]; segmento(o, H, .9, .985, 68, 112, "blanca", .012, .002, 10, 2.5, "oro")
    for s in (1, -1): a, b = sorted((90 - s * 30, 90 - s * 62)); segmento(o, H, .915, .982, a, b, "mar", .009, .003, 8, 2.5)


def pierna(o):
    x = .1; o.en("muslo", "thR"); M = MUSLO
    L = [corte(M, z, d) for z, d in ((.628, .003), (.66, .008), (.74, .009), (.81, .006), (.856, .001))]; cascara(o, L, "blanca", 20, 142, .0105, 22, 2.4, labio=.005); ribete(o, L, .631, 20, 142, .0027, "oro", .009, 2.4, 20); cascara(o, L[1:], "mar", -58, 14, .0095, 12, 2.4, labio=.004); cascara(o, tramo(L, .79, .806), "mar2", 22, 140, .0112, 18, 2.4, labio=.001)
    q = V(punto(L, .722, 60, .0112, 2.4)); n = normal(60); q0 = disco(q, (-n[1], n[0], 0), (0, 0, 1), .026); o.malla([q0(*p, .0002) for p in ((-.8, -1), (.8, -1), (.8, 1), (-.8, 1))], [(0, 1, 2, 3)], "marca"); gaviota(o, lambda x, y, d: q0(x * .72, y * .62 + .1, d), "blanco", .0005)
    for z in (.65, .846): cascara(o, tramo(M, z - .008, z + .008), "correa", 144, 380, .006, 20, 2.4)
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, "mar", 14, 166, .009, 18, 2.4, labio=.004); p = V(punto(R, .522, 90, .011, 2.4)); escama(o, p, (0, 1, 0), .045, .046, .021, "blanca"); [o.bulon(p + V([sx * .026, .017, z]), (0, 1, 0), "oro", .004, .002) for sx in (1, -1) for z in (.018, -.02)]
    for z in (.47, .572): cascara(o, tramo(R, z - .007, z + .007), "correa", 160, 380, .004, 18, 2.3)
    S = CANILLA; cascara(o, S, "mar", 8, 172, .0112, 22, 2.4, labio=.005); cascara(o, [corte(S, .226, .01), corte(S, .3, .013), corte(S, .37, .012), corte(S, .424, .006)], "blanca", 56, 124, .01, 12, 2.4, labio=.006); [ribete(o, S, z, 8, 172, .0025, "oro", .0098, 2.4, 20) for z in (.204, .434)]; cascara(o, tramo(S, .24, .3, .37, .42), "mar2", 196, 344, .008, 16, 2.4, labio=.003)
    [cascara(o, [corte(S, .262 + i * .011), corte(S, .2662 + i * .011)], "marca", 74, 106 - 8 * i, .0232, 5, 2.4, labio=.0006) for i in range(3)]
    C.bota(o, "cuero", "goma", "blanca", "tela2", "correa", "oro"); cascara(o, [(.118, x, -.004, .052, .06), (.16, x, -.005, .053, .06), (.196, x, -.005, .056, .063)], "mar", 200, 340, .007, 12, 2.3, labio=.003)


def brazo(o):
    x = .2; H = HOMBRO; o.en("hombro", "uaR")
    T = [(z, a, b, c + .014, d + .014) for z, a, b, c, d in tramo(H, 1.35, 1.38, 1.415, 1.448, 1.474, 1.494)] + [(1.51, x - .05, 0, .014, .02)]; piel(o, T, "blanca", 30, 2.5); ribete(o, T, 1.353, 0, 359, .0044, "oro", .0005, 2.5, 32)
    cascara(o, T[1:5], "mar", -34, 34, .0045, 12, 2.5, labio=.002); q = V(punto(T, 1.412, 0, .0052, 2.5)); gaviota(o, disco(q, (0, 1, 0), (.12, 0, 1), .022), "insignia", .001)
    [o.tubo([punto(T, z, g, .0035, 2.5) for z in (1.38, 1.415, 1.448, 1.472)], .0021, "oro", 5) for g in (-34, 34)]
    for i, z in enumerate((1.306, 1.262)): L = [(1.24, x + .008, 0, .066, .079)] + [(q, a + .003, b, c + .002, d + .004) for q, a, b, c, d in H]; segmento(o, L, z, z + .054, -74 + i * 6, 74 - i * 6, ("mar", "blanca")[i], .0112 - .001 * i, .009, 16, 2.5, "oro" if i else None)
    A = [(1.448, x - .024, 0, .062, .078), (1.476, x - .034, 0, .06, .078), (1.502, x - .044, 0, .058, .076)]; cascara(o, A, "blanca", 112, 248, .007, 14, 2.4, labio=.003); ribete(o, A, 1.5, 112, 248, .003, "oro", .004, 2.4, 14)
    o.en("ruedo", "uaR"); BR = [(1.17, x, 0, .049, .054), (1.2, x, 0, .053, .058), (1.23, x, 0, .054, .06)]; cascara(o, BR, "tela2", 0, 359.9, .005, 26, 2.3); manguera(o, [(x + .058, .012, 1.25), (x + .064, .016, 1.19), (x + .056, .014, 1.12), (x + .055, .008, 1.07)], .0058, 5)
    o.en("codo", "laR"); A = CODO; cascara(o, A, "mar2", 0, 359.9, .006, 26, 2.4, labio=.002); segmento(o, A, .92, 1.076, -92, 92, "blanca", .0118, .003, 20, 2.4, "oro"); cascara(o, [corte(A, .935, .006), corte(A, .97, .006), corte(A, 1.05, .004), corte(A, 1.07, .002)], "mar", -40, 40, .0112, 10, 2.4, labio=.003)
    o.caja(punto(A, 1.0, 0, .019, 2.4), (.006, .024, .052), "vidrio", b=.002); [o.caja(V(punto(A, .984 + i * .011, 0, .0226, 2.4)), (.0012, .006 + .005 * i, .0045), "luz", b=.0004) for i in range(4)]
    for z in (.94, 1.055): cascara(o, tramo(A, z - .007, z + .007), "correa", 104, 256, .009, 14, 2.4)
    torno(o, (x, -.045, 1.135), [(.035, .014), (.038, .0), (.028, -.016), (.0005, -.026)], "blanca", "y", 9); tor(o, (x, 0, .9), .042, .0045, "goma", n=20); C.mano(o, "guante", "mar", "tela2")


def unicos(o):
    """Pistolera a la derecha; cuchillo de buzo y bengalas a la izquierda."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.212, .012, .67))); o.caja((0, 0, 0), (.036, .07, .14), "grafito", b=.01); o.caja((.004, -.004, .08), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .045), (.042, .076, .014), "correa", b=.003); o.caja((.02, .0, -.02), (.004, .04, .05), "mar", b=.002); o.volver()
    o.en("cuchillo", "thL"); o.mover(mat(rot("x", -5), (-.206, .012, .7))); o.caja((0, 0, -.02), (.022, .046, .15), "mar2", b=.008); [o.caja((0, 0, z), (.027, .05, .011), "oro", b=.002) for z in (-.06, .045)]; o.cil((0, 0, .1), .0125, .085, "naranja", "z", 12, b=.003); o.caja((0, 0, .058), (.016, .06, .009), "acero", b=.002); [o.cil((-.004, -.046, -.03 + 0 * i), .0105, .1, "naranja", "z", 12, b=.003) for i in (0,)]; o.cil((-.004, -.046, .03), .0112, .018, "blanca", "z", 12); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(-.034, 0, -.03, .078, .09), (.01, 0, -.02, .092, .107), (.055, 0, -.01, .1, .117), (.1, 0, -.004, .106, .124), (.14, 0, -.006, .107, .125), (.18, 0, -.01, .099, .116), (.214, 0, -.014, .078, .093), (.238, 0, -.016, .046, .056), (.248, 0, -.016, .013, .017)]


def casco(o, m="blanca", f="mar", canto="oro"):
    """Calota lisa con la pala de color que baja en punta al medio y dos aletas a los costados."""
    piel(o, CASCO[3:], m, 40, 2.1); cascara(o, CASCO[:4], m, 150, 390, .004, 32, 2.1); ribete(o, CASCO, -.03, 150, 390, .0036, canto, .003, 2.1, 26)
    for z0, z1, w in ((.112, .13, 40), (.128, .15, 31), (.148, .172, 22), (.17, .196, 15), (.194, .22, 12), (.218, .24, 13)): cascara(o, [corte(CASCO, z0), corte(CASCO, z1)], f, 90 - w, 90 + w, .0032, 12, 2.1, labio=.0008)
    for z0, z1, w in ((.16, .196, 11), (.19, .224, 12), (.218, .242, 16), (.06, .11, 13), (.105, .165, 11)): cascara(o, [corte(CASCO, z0), corte(CASCO, z1)], f, 270 - w, 270 + w, .0032, 8, 2.1, labio=.0008)
    for s in (1, -1):
        for z0, z1, a, b in ((.1, .118, 46, 80), (.116, .136, 54, 92), (.134, .156, 66, 106), (.154, .176, 80, 120), (.174, .196, 96, 132)): cascara(o, [corte(CASCO, z0), corte(CASCO, z1)], f, *sorted((90 - s * a, 90 - s * b)), .003, 8, 2.1, labio=.0008)
        torno(o, (s * .104, -.01, .066), [(.0005, s * .02), (.017, s * .019), (.026, s * .014), (.031, s * .005), (.032, -s * .006)], m, "x", 24); tor(o, (s * .1212, -.01, .066), .022, .0026, canto, "x", 22, 6); torno(o, (s * .1235, -.01, .066), [(.0005, s * .002), (.013, s * .001), (.014, 0)], f, "x", 18)
    gaviota(o, lambda x, y, d: punto(CASCO, .146 + y * .027, 90 + x * 17, .0038 + d, 2.1))


def careta(o, m="blanca", f="mar", canto="oro", a=70):
    """Visor panorámico con marco de oro y la mentonera del uniforme: quilla clara al medio y mejillas de color."""
    piel(o, CRANEO, "tela2", 24, 2.2); Z = [corte(CASCO, z, .002) for z in (.044, .058, .076, .092, .104)]; cascara(o, Z, "visor", 90 - a, 90 + a, .006, 34, 2.1, labio=.002)
    for z in (.045, .105): ribete(o, Z, z, 90 - a, 90 + a, .0046, canto, .005, 2.1, 34)
    [o.tubo([punto(Z, z, 90 + s * a, .005, 2.1) for z in (.045, .065, .085, .105)], .0046, canto, 7) for s in (1, -1)]; [o.tubo([punto(Z, z, 90 - s * g, .0068, 2.1) for z, g in ((.066, 11), (.069, 24), (.075, 40))], .0028, "luz", 6) for s in (1, -1)]
    K = [(-.044, 0, .016, .036, .066), (-.024, 0, .014, .056, .086), (.01, 0, .006, .079, .106), (.044, 0, -.002, .093, .119)]; cascara(o, K, f, 12, 168, .008, 30, 2.2, labio=.004)
    for z0, z1, w in ((-.042, -.018, 30), (-.02, .004, 27), (.002, .024, 32), (.022, .041, 44)): cascara(o, [corte(K, z0), corte(K, (z0 + z1) / 2), corte(K, z1)], m, 90 - w, 90 + w, .0125, 12, 2.2, labio=.002)
    ribete(o, K, -.042, 14, 166, .0032, canto, .009, 2.2, 24); [caja(o, punto(K, z, 90 - s * g, .0098, 2.2), (.024, .005, .0042), "negro", r=rot("z", -s * g) @ rot("y", s * 28)) for s in (1, -1) for z, g in ((-.004, 48), (.008, 53))]
    return K


def cab_asalto(o): careta(o); casco(o)


def cab_antitanque(o):
    """Gente de cubierta de vuelo: casco verde agua, orejeras grandes, antiparras y micrófono."""
    cara(o); piel(o, CASCO[3:], "mar", 36, 2.15); cascara(o, CASCO[1:4], "mar", 158, 382, .004, 30, 2.15); ribete(o, CASCO, .104, 0, 360, .005, "goma", .003, 2.15, 36)
    for w, d in ((13, .0034),): cascara(o, tramo(CASCO, .112, .14, .18, .214, .238), "blanca", 90 - w, 90 + w, d, 8, 2.15, labio=.001); cascara(o, tramo(CASCO, .112, .14, .18, .214, .238), "blanca", 270 - w, 270 + w, d, 8, 2.15, labio=.001)
    tridente(o, lambda x, y, d: punto(CASCO, .166 + y * .028, 90 + x * 15, .0042 + d, 2.15), "marca"); antiojos(o, None, "ojo", "oro", .148 - .036, .027)
    for s in (1, -1):
        torno(o, (s * .094, -.004, .05), [(.0005, s * .04), (.024, s * .038), (.034, s * .03), (.038, s * .012), (.037, -s * .004)], "blanca", "x", 24); tor(o, (s * .132, -.004, .05), .024, .003, "mar", "x", 22, 6); o.caja((s * .1, -.004, .1), (.014, .03, .05), "grafito", b=.004)
        o.tubo(suave([(s * .09, .012, .02), (s * .076, .05, -.02), (s * .04, .078, -.046), (0, .086, -.05)], 4), .0048, "correa", 6)
    o.tubo(suave([(-.122, .02, .03), (-.108, .075, .012), (-.06, .112, .014), (-.026, .121, .022)], 4), .0034, "grafito", 6); o.cil((-.018, .122, .023), .0085, .02, "goma", "x", 12, b=.003)
    o.caja((.0, -.118, .13), (.05, .02, .036), "grafito", b=.004); o.caja((.0, -.129, .13), (.03, .003, .014), "luz", b=.001)


def cab_apoyo(o):
    """Contramaestre: gorro de lana doblado, barba y auricular."""
    cara(o); K = [(.1, 0, -.006, .089, .107), (.14, 0, -.008, .089, .107), (.176, 0, -.012, .08, .097), (.206, 0, -.018, .061, .074), (.228, 0, -.024, .036, .044), (.238, 0, -.026, .012, .014)]; piel(o, K, "lana", 38, 2.1)
    for i in range(38): g = i * 360 / 38; o.tubo([punto(K, z, g, .0004, 2.1) for z in (.15, .176, .206, .228)], .0016, "lana", 4)
    B = [(.092, 0, -.005, .0905, .1085), (.114, 0, -.006, .0925, .1105), (.138, 0, -.007, .0905, .1085)]; cascara(o, B, "lana", 0, 359.9, .006, 40, 2.1, labio=.003); [o.tubo([punto(B, z, i * 8, .0062, 2.1) for z in (.096, .115, .134)], .0018, "lana", 4) for i in range(45)]; tridente(o, lambda x, y, d: punto(B, .1155 + y * .0165, 90 + x * 8.5, .0078 + d, 2.1))
    piel(o, [(-.01, 0, -.03, .066, .074), (.03, 0, -.026, .072, .082), (.075, 0, -.018, .084, .097), (.1, 0, -.006, .087, .105)], "barba", 26, 2.1)
    J = [corte(CRANEO, z) for z in (-.032, -.016, .004, .024, .046)]; cascara(o, J[:4], "barba", 18, 162, .006, 26, 2.2, labio=.004); [cascara(o, J[2:], "barba", *sorted((90 - s * 34, 90 - s * 76)), .0045, 10, 2.2, labio=.003) for s in (1, -1)]; o.tubo(suave([(-.03, .098, .034), (-.014, .109, .0485), (0, .112, .05), (.014, .109, .0485), (.03, .098, .034)], 3), .0055, "barba", 7)
    [torno(o, (s * .09, -.002, .062), [(.0005, s * .026), (.02, s * .025), (.028, s * .018), (.03, -s * .004)], "blanca" if s > 0 else "mar", "x", 22) for s in (1, -1)]; o.tubo([(math.cos(a) * .1, -.004, .062 + math.sin(a) * .186) for a in np.linspace(.2, math.pi - .2, 15)], .0055, "grafito", 7); o.tubo(suave([(.112, .01, .05), (.1, .07, .018), (.058, .108, .012), (.026, .121, .02)], 4), .0032, "grafito", 6); o.cil((.018, .123, .021), .008, .018, "goma", "x", 12, b=.003)


def cab_tirador(o):
    """Vigía: capucha de lona sobre el casco y el catalejo en un ojo."""
    careta(o, "blanca2", "mar2", "grafito", 66); piel(o, CASCO[3:], "mar2", 36, 2.1)
    H = [(-.075, 0, -.034, .15, .122), (-.04, 0, -.028, .126, .117), (.0, 0, -.018, .114, .118), (.05, 0, -.008, .114, .125), (.1, 0, -.004, .116, .13), (.15, 0, -.008, .114, .128), (.19, 0, -.014, .102, .116), (.226, 0, -.022, .074, .088), (.256, 0, -.032, .038, .048), (.272, 0, -.038, .01, .014)]
    I = [corte(H, z) for z in np.linspace(-.075, .16, 15)]; I = [(z, x, y, a + .003 * math.sin(z * 90), b + .004 * math.sin(z * 70 + 1)) for z, x, y, a, b in I]; cascara(o, I, "capucha", 138, 402, .009, 40, 2.1); piel(o, [corte(H, z, .009) for z in (.158, .19, .226)] + [(.26, 0, -.033, .046, .056), (.278, 0, -.038, .012, .016)], "capucha", 36, 2.1)
    F = [punto(I, z, 42, .007, 2.1) for z in np.linspace(-.072, .15, 12)]; G = [punto(H, .163, a, .008, 2.1) for a in np.linspace(52, 128, 9)]; D = [(-x, y, z) for x, y, z in F[::-1]]; o.tubo(suave([V(p) for p in F + G + D], 2), .0095, "capucha", 9); o.tubo([punto(H, z, 270, .0098, 2.1) for z in (-.06, .0, .06, .12, .16, .19, .226)] , .003, "blanca2", 5)
    torno(o, (.034, .112, .074), [(.026, -.012), (.029, .004), (.029, .016), (.024, .018), (.024, .034), (.0265, .036), (.0265, .048), (.022, .05), (.021, .044)], "oro", "y", 26); torno(o, (.034, .154, .074), [(.0215, .0), (.013, .004), (.0005, .0055)], "luz", "y", 22); torno(o, (-.034, .118, .072), [(.016, -.004), (.016, .006), (.0005, .008)], "ojo", "y", 18)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def mochila(o, W=.115, h0=-.17, h1=.1, p=.055, m="blanca", e=3.6):
    S = [(h0, 0, -p - .006, W * .84, p * .78), (h0 + .025, 0, -p - .006, W, p), (h1 - .035, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .8, p * .74)]; piel(o, S, m, 28, e); return S


def moc_asalto(o):
    """Mochila estanca con el salvavidas colgado y un cabo."""
    S = mochila(o); cascara(o, tramo(S, .02, .05, .08), "mar", 196, 344, .007, 18, 3.6); cascara(o, tramo(S, -.155, -.12), "mar", 196, 344, .007, 18, 3.6); salvavidas(o, (0, -.134, -.045), .066, .0165); o.caja((0, -.13, .045), (.03, .016, .05), "correa", b=.004); o.caja((0, -.14, .04), (.02, .004, .014), "oro", b=.001)
    o.cil((0, -.06, .135), .036, .25, "mar2", "x", 22, b=.01); [tor(o, (s * .08, -.06, .135), .037, .005, "correa", "x", 22, 6) for s in (1, -1)]; [tor(o, (s * .125, -.06, .135), .024, .0024, "oro", "x", 18, 6) for s in (1, -1)]
    rollo(o, (.137, -.06, -.06), .05, .0062, 4); o.cil((-.125, -.05, .02), .008, .09, "goma", "z", 12); o.cil((-.125, -.05, .24), .0026, .4, "grafito", "z", 6); o.cil((-.125, -.05, .445), .006, .02, "naranja", "z", 8)


def torpedo(o, x, y, z, L=.36, r=.03, m="mar", ojiva="oro"):
    """Torpedo corto: ojiva, cuerpo con franja, timones y hélice."""
    torno(o, (x, y, z), [(.012, -L * .5), (r * .72, -L * .42), (r, -L * .28), (r, L * .3), (r * .92, L * .38), (r * .62, L * .46), (.0005, L * .5)], m, "z", 22); torno(o, (x, y, z), [(r + .0008, L * .3), (r * .94, L * .385), (r * .64, L * .465), (.0005, L * .506)], ojiva, "z", 22); o.cil((x, y, z + L * .16), r + .0008, .03, "blanca", "z", 22); tor(o, (x, y, z - L * .26), r, .0026, "oro", "z", 20, 6)
    for k in (0, 1): caja(o, (x, y, z - L * .4), (r * 2.5, .003, L * .12), "acero", r=rot("z", 45 + 90 * k))
    for k in range(3): a = 2 * math.pi * k / 3; caja(o, (x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, z - L * .505), (r * .9, .004, .012), "oro", b=.001, r=rot("z", math.degrees(a)))


def moc_antitanque(o):
    """Tres torpedos en su cuna."""
    o.caja((0, -.024, -.01), (.225, .046, .28), "blanca", b=.014); o.caja((0, -.048, -.01), (.06, .006, .2), "mar", b=.002)
    for x in (-.074, 0, .074): torpedo(o, x, -.09, .015 if x else .04, .39, .032, "mar" if x else "blanca2", "oro" if x else "naranja")
    for z in (-.085, .066): o.caja((0, -.086, z), (.242, .082, .018), "correa", b=.004); o.caja((.05, -.129, z), (.03, .006, .026), "oro", b=.002)
    for s in (1, -1): o.cil((s * .122, -.03, -.02), .02, .15, "gris", "z", 16, b=.005); tor(o, (s * .122, -.03, .04), .0205, .003, "oro", "z", 16, 6)


def moc_apoyo(o):
    """Boya de munición: tambor naranja con franja blanca, ojal arriba y la cinta que va al arma."""
    o.caja((0, -.026, -.03), (.2, .044, .27), "mar2", b=.014); z = -.04
    o.torno((0, -.12, z), [(.03, -.155), (.07, -.145), (.086, -.12), (.09, -.08), (.09, .08), (.086, .12), (.07, .145), (.03, .155)], "naranja", "z", 32); [o.torno((0, -.12, z), [(.0895, a - .022), (.0935, a - .02), (.0935, a + .02), (.0895, a + .022)], "blanca", "z", 32) for a in (-.05, .05)]; [tor(o, (0, -.12, z + a), .087, .0036, "oro", "z", 32, 6) for a in (-.115, .115)]
    o.cil((0, -.12, z + .165), .034, .022, "grafito", "z", 20, b=.004); tor(o, (0, -.12, z + .195), .02, .0055, "acero", "y", 20, 7); gaviota(o, lambda x, y, d: V([x * .034, -.12 - math.sqrt(.0937 ** 2 - (x * .034) ** 2) - d, z + y * .034]), "blanco", .0004, False)
    P = suave([(.07, -.1, -.14), (.15, -.06, -.18), (.215, .04, -.2), (.175, .16, -.17), (.115, .24, -.09)], 5); o.tubo(P, .0165, "goma", 8); [tor(o, p, .0172, .003, "oro", "y", 12, 6) for p in P[3:-2:3]]; rollo(o, (-.135, -.05, .03), .042, .006, 4)


def gaviota_mecanica(o, c, k=1.):
    """La gaviota explorador posada, con las alas a medio plegar. Mira hacia +Y."""
    o.mover(mat(rot("x", 8), c)); P = lambda *p: tuple(q * k for q in p)
    piel(o, [P(-.1, 0, .012, .008, .006), P(-.07, 0, .008, .022, .018), P(-.02, 0, .0, .034, .03), P(.03, 0, .004, .03, .03), P(.065, 0, .02, .02, .022), P(.085, 0, .03, .019, .02), P(.108, 0, .031, .015, .015), P(.118, 0, .03, .006, .006)], "blanca", 20, 2.2, "y"); piel(o, [P(.112, 0, .029, .007, .007), P(.135, 0, .025, .005, .005), P(.148, 0, .019, .0015, .002)], "oro", 10, 2., "y")
    for s in (1, -1):
        o.cil(P(s * .0165, .097, .036), .0045 * k, .005 * k, "luz", "x", 10, b=.001)
        A = [(.03, .03, .022, .0), (.08, .02, .044, .01), (.125, -.03, .036, .02), (.13, -.13, .012, .02)]; B = [(.03, -.05, .012), (.075, -.07, .03), (.105, -.1, .024), (.125, -.15, .008)]          # borde de ataque y de fuga
        for i in range(3):
            a, b = A[i], A[i + 1]; c0, d0 = B[i], B[i + 1]; v = [V(P(s * p[0], p[1], p[2])) for p in (a, b, d0, c0)]; n = np.cross(v[1] - v[0], v[3] - v[0]); n = n / np.linalg.norm(n) * .004 * k; cerrar(o, [q + n for q in v] + [q - n for q in v], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], ("blanca", "mar", "mar2")[i])
        o.tubo([V(P(s * a[0], a[1], a[2])) for a in A], .0042 * k, "oro", 6); o.tubo([P(s * .012, .0, -.026), P(s * .014, .01, -.055)], .003 * k, "oro", 6)
    cerrar(o, [V(P(*p)) for p in ((.012, -.085, .016), (-.012, -.085, .016), (-.04, -.15, .01), (.04, -.15, .01), (.012, -.085, .008), (-.012, -.085, .008), (-.04, -.15, .004), (.04, -.15, .004))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "mar"); o.volver()


def moc_tirador(o):
    """Carga de vigía: la gaviota mecánica posada sobre la mochila, un cabo y el mortero de bengalas."""
    S = mochila(o, .115, -.18, .07, .06, "lona"); [o.caja((s * .055, -.128, -.05), (.02, .008, .23), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .055, -.134, -.01), (.028, .006, .018), "oro", b=.002) for s in (1, -1)]; o.caja((0, -.138, -.09), (.13, .04, .1), "capucha", b=.016); o.caja((0, -.062, .078), (.15, .1, .012), "grafito", b=.004); o.caja((0, -.06, .1), (.05, .06, .03), "mar2", b=.006); gaviota_mecanica(o, (0, -.06, .172), 1.)
    rollo(o, (.148, -.07, -.06), .058, .0068, 5); o.cil((-.14, -.066, -.03), .026, .26, "oro", "z", 20, b=.004); [o.cil((-.14, -.066, z), .0275, .016, "grafito", "z", 20, b=.002) for z in (-.13, .06)]; o.cil((-.14, -.066, .1005), .02, .002, "negro", "z", 16)


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03): mango_shd(o, y)


def carcasa(o, S, n=24, e=3.2, corte_=.16):
    """Cuerpo blanco con el lomo verde agua, juntas de oro y cinco branquias."""
    piel(o, S, "blanca", n, e, "y"); T = [s[:5] for s in S]; y0, y1 = S[0][0], S[-1][0]; Y = lambda k: y0 + (y1 - y0) * k; q = [Y(k) for k in np.linspace(corte_, .9, 6)]
    cascara(o, [corte(T, y) for y in q], "mar", 28, 152, .0016, 16, e, "y", .0008); cascara(o, [corte(T, y) for y in q[:4]], "mar2", 222, 318, .0014, 12, e, "y", .0007)
    for k in (corte_ - .01, .905): cascara(o, [corte(T, Y(k) - .003), corte(T, Y(k) + .003)], "oro", 0, 359.9, .0014, 28, e, "y", .0004)
    for s in (1, -1):
        for i in range(5): p = punto(T, Y(.5) + i * .0135, 4 if s > 0 else 176, .0006, e); caja(o, (p[0], p[2], p[1]), (.003, .006, .013), "negro", b=.001, r=rot("x", -24))
def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.6, -.045), (r * 1.6, .0), (r * 2., .008), (r * 2., .022), (r * 1.6, .026), (r * .85, .026), (r * .8, .01)], "grafito", "y", 8); [o.caja((s * r * 1.5, y - .034 + i * .012, z), (.004, .006, r * 1.5), "negro", b=.001) for i in range(3) for s in (1, -1)]; tor(o, (0, y - .046, z), r * 1.55, .0016, "oro", "y", 18, 6)


def arma_asalto(o):
    carcasa(o, [(-.25, 0, -.006, .015, .04), (-.2, 0, .0, .021, .047), (-.12, 0, .008, .02, .034), (-.05, 0, .01, .0235, .04), (.1, 0, .012, .0255, .043), (.2, 0, .012, .0235, .035), (.33, 0, .012, .019, .025), (.36, 0, .012, .013, .018)]); o.caja((0, -.256, -.008), (.034, .014, .094), "goma", b=.005); mango(o); o.cil((0, .41, .012), .0095, .12, "acero", "y", 14); boca(o, .48, .0095)
    o.mover(mat(rot("x", -9), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0135, .031), (-.03, 0, 0, .0135, .031), (.01, 0, 0, .0135, .031)], "grafito", 14, 4.), piel(o, [(-.16, 0, .009, .0155, .034), (-.145, 0, .008, .0155, .034)], "mar", 14, 4.), [o.caja((s * .0137, .003, -.07), (.002, .012, .08), "agua", b=.0008) for s in (1, -1)])); o.volver()
    o.caja((0, .07, .061), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .094); piel(o, [(.18, 0, -.024, .012, .01), (.2, 0, -.026, .015, .014), (.28, 0, -.022, .015, .013), (.3, 0, -.018, .011, .009)], "goma", 14, 3., "y")


def arma_antitanque(o):
    """Lanzador de borda: tubo blanco con la boca octogonal de acero."""
    z = .07; torno(o, (0, 0, z), [(.05, -.4), (.057, -.39), (.057, .34), (.062, .37)], "blanca", "y", 30); torno(o, (0, 0, z), [(.058, -.3), (.0605, -.296), (.0605, -.1), (.058, -.096)], "mar", "y", 30); torno(o, (0, 0, z), [(.058, .08), (.0605, .084), (.0605, .3), (.058, .304)], "mar", "y", 30); o.torno((0, .42, z), [(.052, -.05), (.066, -.05), (.076, -.03), (.076, .03), (.068, .044), (.052, .044), (.05, .0)], "acero", "y", 8, cerrado=True); o.torno((0, -.39, z), [(.044, .02), (.06, .0), (.066, -.05), (.056, -.052)], "grafito", "y", 8, cerrado=True); o.cil((0, .4, z), .054, .006, "negro", "y", 24)
    for y in (-.302, -.094, .078, .306): tor(o, (0, y, z), .0585, .0036, "oro", "y", 30, 6)
    for s in (1, -1): gaviota(o, disco((s * .0585, -.008, z), (0, s, 0), (0, 0, 1), .032), "marca", .001); [o.caja((s * .0608, .13 + i * .022, z), (.002, .009, .034), "blanca", b=.0006) for i in range(5)]
    suelto(o, lambda: (torno(o, (0, .41, z), [(.03, -.06), (.043, -.03), (.043, .03), (.034, .075), (.016, .1), (.0005, .106)], "oro", "y", 22), torno(o, (0, .41, z), [(.0438, .0), (.0438, .014)], "naranja", "y", 22)))
    o.tubo(suave([(0, -.16, z + .055), (0, -.155, z + .1), (0, .02, z + .1), (0, .03, z + .055)], 4), .0095, "grafito", 8); mango(o); o.caja((0, .0, .008), (.034, .15, .026), "grafito", b=.007); o.caja((0, .25, -.02), (.03, .04, .075), "goma", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "goma", b=.01); o.caja((-.092, .06, .1), (.05, .13, .075), "mar2", b=.01); lente(o, (-.092, .13, .106), .022, .02, "oro", "ojo"); o.caja((-.092, .06, .143), (.03, .08, .012), "blanca", b=.003)


def arma_apoyo(o):
    """Tifón: caño con camisa calada y tambor redondo como una boya."""
    carcasa(o, [(-.28, 0, -.012, .02, .046), (-.2, 0, -.004, .031, .055), (-.08, 0, .002, .038, .056), (.1, 0, .004, .04, .058), (.2, 0, .008, .032, .044), (.22, 0, .01, .026, .034)], 26, 3.2, .3); o.caja((0, -.286, -.014), (.04, .014, .104), "goma", b=.005); mango(o, -.06); z = .012
    o.cil((0, .37, z), .021, .32, "grafito", "y", 18); [o.torno((0, .24 + i * .036, z), [(.02, -.012), (.029, -.01), (.029, .01), (.02, .012)], "blanca" if i % 2 else "mar", "y", 20) for i in range(8)]; tor(o, (0, .52, z), .026, .004, "oro", "y", 22, 6); o.cil((0, .57, z), .0135, .1, "acero", "y", 16); boca(o, .64, .0135, z)
    def tambor():
        o.cil((-.0, .05, -.105), .072, .075, "naranja", "x", 30, b=.012); [o.cil((s * .031, .05, -.105), .05, .02, "blanca", "x", 26, b=.004) for s in (1, -1)]; [tor(o, (s * .041, .05, -.105), .034, .003, "oro", "x", 24, 6) for s in (1, -1)]; o.caja((0, .05, -.04), (.04, .07, .05), "grafito", b=.008)
    suelto(o, tambor)
    for s in (1, -1): o.tubo([(s * .02, .54, -.014), (s * .036, .42, -.04), (s * .04, .3, -.044)], .0056, "acero", 8)
    o.tubo(suave([(0, .0, .06), (0, .01, .106), (0, .13, .106), (0, .14, .058)], 4), .0095, "goma", 8); mira(o, -.07, .1, .015, .06); o.caja((0, -.07, .074), (.018, .05, .02), "grafito", b=.003)


def arma_tirador(o):
    """Catalejo: caño largo y un anteojo de latón de tres tramos."""
    carcasa(o, [(-.33, 0, -.02, .016, .044), (-.27, 0, -.014, .021, .049), (-.17, 0, .003, .019, .028), (-.05, 0, .01, .022, .036), (.1, 0, .012, .0235, .038), (.24, 0, .012, .021, .029), (.4, 0, .012, .0165, .02), (.42, 0, .012, .012, .015)], 24, 3.2, .3); o.caja((0, -.336, -.02), (.034, .014, .1), "goma", b=.005); o.caja((0, -.21, .034), (.026, .1, .022), "goma", b=.007); mango(o)
    o.cil((0, .63, .012), .0102, .44, "acero", "y", 16); [o.torno((0, y, .012), [(.0105, -.012), (.015, -.01), (.015, .01), (.0105, .012)], "mar", "y", 18) for y in (.5, .62, .74)]; boca(o, .87, .0102); suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "grafito", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "mar", b=.003)))
    o.caja((0, .03, .054), (.016, .24, .012), "grafito", b=.003); z = .098
    torno(o, (0, 0, z), [(.0005, -.13), (.016, -.129), (.0185, -.124), (.0185, -.1), (.0155, -.096), (.0155, -.03)], "grafito", "y", 24); torno(o, (0, 0, z), [(.0155, -.032), (.019, -.03), (.019, .05), (.0175, .052)], "oro", "y", 24); torno(o, (0, 0, z), [(.0175, .05), (.0225, .054), (.0225, .15), (.021, .152)], "oro", "y", 24); torno(o, (0, 0, z), [(.021, .15), (.0275, .156), (.0275, .2), (.024, .202), (.0225, .19)], "oro", "y", 24); o.cil((0, .19, z), .0232, .002, "vidrio", "y", 22); [tor(o, (0, y, z), r, .0026, "grafito", "y", 24, 6) for y, r in ((.05, .0195), (.151, .0232))]
    [o.caja((0, y, .072), (.02, .022, .024), "gris", b=.003) for y in (-.01, .1)]
    for s in (1, -1): o.tubo([(s * .014, .4, -.01), (s * .026, .53, -.026), (s * .028, .62, -.028)], .0052, "acero", 8)


def construir(): return C.armar(globals(), (C.tela, torso, cadera, pierna, brazo, unicos), ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"))
