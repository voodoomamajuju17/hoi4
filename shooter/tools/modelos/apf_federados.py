"""Milicia de la Federación de los Pueblos Africanos (APF) para el shooter: chaqueta acolchada color laterita, chaleco de lona, bufanda
turquesa y la banda de kente cruzada; hombreras de bronce, rodilleras tejidas y botas de caminar. Cada clase con su cabeza: casco azul de la
Federación, casco de bronce con antiparras, turbante y sombrero de ala. Mismas ideas que APF_infanteria y APF_marina del mod, modeladas
para verlas de cerca sobre el esqueleto común.
"""
import fusiles_mats
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import punto, suave, trapo, ribete, bolsillo, mira, TRONCO, CRANEO
from mascaras import *
from armas import octo, prisma
from nas_yanakuna import caja, torno, disco, lienzo, flecos, en_tela, en_plano, antiojos
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO

MATS = {
    "tela": dict(c=(146, 66, 46), c2=(126, 55, 39), cm=.5, cu=.5, cb=.25, r=.92, me=0., g=.2, s=.9, ba=.1, fi=(192, 120, 92)),
    "tela2": dict(c=(104, 45, 34), c2=(90, 38, 29), cm=.5, cu=.5, cb=.2, r=.92, me=0., g=.2, s=.9, ba=.08, fi=(158, 92, 72)),
    "pantalon": dict(c=(100, 74, 50), c2=(74, 53, 36), cm=.22, cu=.52, cb=.03, r=.92, me=0., g=.2, s=.9, ba=.16, fi=(150, 120, 88)),
    "lona": dict(c=(72, 70, 60), c2=(60, 58, 50), cm=.6, cu=.5, cb=.2, r=.9, me=0., g=.35, s=.9, ba=.1, fi=(122, 118, 102)),
    "lona2": dict(c=(50, 49, 43), c2=(42, 41, 36), cm=.6, cu=.5, cb=.2, r=.9, me=0., g=.35, s=.9, ba=.08, fi=(98, 95, 84)),
    "turq": dict(c=(34, 116, 108), c2=(28, 98, 92), cm=.45, cu=.5, cb=.2, r=.88, me=0., g=.25, s=.9, ba=.05, fi=(104, 172, 160)),
    "turq2": dict(c=(22, 74, 72), r=.8, me=0., g=.3, s=.85, ba=.05, fi=(82, 130, 124)),
    "ocre": dict(c=(186, 134, 62), c2=(164, 114, 50), cm=.6, cu=.5, cb=.2, r=.86, me=0., g=.3, s=.9, ba=.08, fi=(224, 186, 118)),
    "azul": dict(c=(26, 74, 140), c2=(22, 62, 120), cm=.5, cu=.5, cb=.15, r=.4, me=.1, g=.5, s=.85, ba=.04, fi=(110, 146, 188)),
    "cuero": dict(c=(104, 66, 42), c2=(84, 52, 34), cm=1., cu=.5, cb=.15, r=.62, me=0., g=.5, s=.95, ba=.28, fi=(164, 118, 82)),
    "fieltro": dict(c=(92, 68, 48), c2=(78, 57, 40), cm=.8, cu=.5, cb=.2, r=.94, me=0., g=.4, s=.95, ba=.1, fi=(148, 118, 88)),
    "correa": dict(c=(76, 52, 35), r=.74, me=0., g=.4, s=.8, ba=.05, fi=(138, 104, 74)),
    "madera": dict(c=(126, 78, 42), c2=(96, 57, 31), cm=.3, cu=.5, cb=.08, r=.5, me=0., g=.5, s=.95, ba=.05, fi=(182, 130, 82)),
    "mimbre": dict(c=(184, 146, 88), c2=(158, 120, 68), cm=.3, cu=.5, cb=.25, r=.88, me=0., g=.4, s=.95, ba=.08, fi=(220, 188, 134)),
    "bronce": dict(c=(112, 86, 58), c2=(92, 70, 48), cm=.6, cu=.5, cb=.2, r=.38, me=.75, g=.6, s=.9, ba=.03, fi=(190, 152, 108)),
    "oro": dict(c=(176, 128, 56), r=.36, me=.8, g=.4, s=.8, ba=0., fi=(230, 190, 114)),
    "acero": dict(c=(116, 116, 112), r=.36, me=.85, g=.5, s=.6, ba=0.),
    "grafito": dict(c=(46, 45, 43), r=.5, me=.4, g=.6, s=.7, ba=0., fi=(126, 122, 112)),
    "goma": dict(c=(32, 30, 28), r=.86, me=0., g=.25, s=.8, ba=.3, fi=(68, 64, 60)),
    "guante": dict(c=(30, 86, 82), r=.86, me=0., g=.35, s=.85, ba=0., fi=(92, 146, 138)),
    "solar": dict(c=(22, 38, 84), r=.12, me=.35, g=0., s=.2, ba=0.),
    "sombra": dict(c=(28, 26, 25), c2=(23, 21, 20), cm=.6, cu=.5, cb=.2, r=.92, me=0., g=.15, s=.8, ba=.05, fi=(62, 58, 52)),
    "dorado": dict(c=(228, 150, 44), r=.09, me=.75, g=0., s=.1, ba=0.),
    "visor": dict(c=(30, 22, 16), r=.06, me=.55, g=0., s=0., ba=0.),
    "ambar": dict(c=(206, 118, 28), r=.08, me=.5, g=0., s=0., ba=0.),
    "vidrio": dict(c=(22, 30, 32), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 200, 104), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(255, 184, 88), r=.3, g=0., s=0., ba=0., em=.5),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "celda": dict(c=(116, 132, 162), r=.3, me=.4, g=0., s=.2, ba=0., pin=True),
    "k_oro": dict(c=(214, 150, 40), r=.88, g=0., s=.7, ba=0., pin=True), "k_rojo": dict(c=(158, 38, 28), r=.88, g=0., s=.7, ba=0., pin=True),
    "k_verde": dict(c=(34, 94, 56), r=.88, g=0., s=.7, ba=0., pin=True), "k_negro": dict(c=(22, 20, 19), r=.88, g=0., s=.7, ba=0., pin=True),
    "blanco": dict(c=(216, 206, 182), r=.8, g=0., s=.6, ba=0., pin=True), "insignia": dict(c=(214, 150, 52), r=.6, me=.2, g=0., s=.5, ba=0., pin=True),
    "negro": dict(c=(13, 12, 12), r=.85, g=0., s=0., ba=0.),
}
fusiles_mats.sumar(MATS, fusiles_mats.APF)
MATS["marca"] = dict(MATS["k_negro"])


# -- tejidos y emblemas ------------------------------------------------------------------------------------------
def kente(o, q, n, g=.0006, k=.00045, rombos=False):
    """Tira de kente: q(u, v, d) lleva el rectángulo unidad a la superficie, u a lo largo. Un paño de listas y uno de relojes de arena."""
    def c(L, m, h): o.malla([q(*p, g + k * h) for p in L], [tuple(range(len(L)))], m)
    for i in range(n):
        a, w = i / n, 1 / n; b, m = a + w, a + w / 2
        if i % 2 and not rombos:
            for j, t in enumerate(("k_verde", "k_oro", "k_rojo", "k_oro", "k_verde")): c([(a + w * j / 5, 0), (a + w * (j + 1) / 5, 0), (a + w * (j + 1) / 5, 1), (a + w * j / 5, 1)], t, 0)
        elif rombos:
            c([(a, 0), (b, 0), (b, 1), (a, 1)], ("k_rojo", "k_verde")[i % 2], 0); c([(m, .04), (b - w * .03, .5), (m, .96), (a + w * .03, .5)], "k_oro", 1); c([(m, .3), (m + w * .24, .5), (m, .7), (m - w * .24, .5)], "k_negro", 2)
        else:
            c([(a, 0), (b, 0), (b, 1), (a, 1)], "k_oro", 0); c([(a + w * .1, .04), (b - w * .1, .04), (m, .5)], "k_negro", 1); c([(b - w * .1, .96), (a + w * .1, .96), (m, .5)], "k_negro", 1); c([(a, .22), (a + w * .36, .5), (a, .78)], "k_rojo", 1); c([(b, .78), (b - w * .36, .5), (b, .22)], "k_rojo", 1)


def acacia(o, q, d=0., k=.0004):
    """La acacia de la bandera delante del sol. q(x, y, d): el círculo unidad llevado a la superficie."""
    n = 26; D = lambda R, m, h: o.malla([q(R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n), d + k * h) for i in range(n)], [tuple(range(n))], m); D(1.14, "k_negro", 0); D(1., "k_oro", 1)
    for h, L in enumerate(([(-.13, -.96), (.13, -.96), (.07, -.2), (-.07, -.2)], [(-.6, .36), (.6, .36), (.42, .58), (-.42, .58)], [(-.05, -.3), (.05, -.3), (.05, .4), (-.05, .4)])): o.malla([q(x, y, d + k * (2 + h * .2)) for x, y in L], [(0, 1, 2, 3)], "k_negro")
    for s in (1, -1):
        for L in ([(0, -.36), (.52, .1), (.46, .18), (0, -.18)], [(.22, .1), (.93, .08), (.76, .28), (.32, .28)], [(0, -.1), (.34, .38), (.24, .4), (-.02, .06)]): L = [(s * x, y) for x, y in L][::s]; o.malla([q(x, y, d + k * 3) for x, y in L], [(0, 1, 2, 3)], "k_negro")


def paneles(o, q, nu, nv, d=0.):
    """Celdas solares sobre un rectángulo q(u, v, d)."""
    r = lambda a, b, c, e, m, h: o.malla([q(a, c, d + h), q(b, c, d + h), q(b, e, d + h), q(a, e, d + h)], [(0, 1, 2, 3)], m); r(0, 1, 0, 1, "solar", 0)
    for i in range(nu + 1): u = i / nu; r(max(0, u - .008), min(1, u + .008), 0, 1, "celda", .0004)
    for i in range(nv + 1): v = i / nv; r(0, 1, max(0, v - .015), min(1, v + .015), "celda", .0005)


def cuentas(o, P, r, ms=("k_rojo", "k_oro", "turq", "blanco")): [o.cil(p, r, r * 1.7, ms[i % len(ms)], "z", 8, b=r * .3) for i, p in enumerate(P)]


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.2, 1.25, 1.31, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .003, a + .002, b + .006) for z, x, y, a, b in PETO]
def ropa(o): C.tela(o, "pantalon", "tela", "pantalon")


def torso(o):
    o.en("pecho", "chest"); P = PETO; S = [(z, x, y + .001, a + .005, b + .007) for z, x, y, a, b in TRONCO]
    # chaqueta acolchada: rollos horizontales y el cierre
    for i, z in enumerate(np.arange(1.075, 1.2, .032)): cascara(o, [corte(S, z, -.003), corte(S, z + .008, .003), corte(S, z + .016, .0045), corte(S, z + .024, .003), corte(S, z + .032, -.003)], "tela", 0, 359.9, .006, 40, 2.5, labio=.001)
    cascara(o, P, "tela", 0, 359.9, .006, 44, 2.5, labio=.003)
    # chaleco de lona: dos hojas, cinchas y cuatro portacargadores
    for s in (1, -1):
        a, b = sorted((90 - s * 9, 90 - s * 78)); cascara(o, tramo(P, 1.212, 1.25, 1.31, 1.355), "lona", a, b, .012, 16, 2.5, labio=.003); a, b = sorted((270 + s * 4, 270 + s * 74)); cascara(o, tramo(P, 1.212, 1.26, 1.32, 1.4), "lona", a, b, .012, 16, 2.5, labio=.003)
        for g, h in ((30, .085), (55, .078)): p = punto(P, 1.268, 90 - s * g, .011, 2.5); bolsillo(o, p, (.05, .026, h), "lona", -s * g, "oro")
        L = [punto(P, 1.35, 90 - s * 44, .015, 2.5), (s * .1, .132, 1.44), (s * .102, .09, 1.488), (s * .104, .02, 1.5), (s * .098, -.06, 1.486), punto(P, 1.4, 270 + s * 38, .015, 2.5)]; o.tubo(suave(L, 4), .0125, "lona2", 6); caja(o, V(L[1]) + V([0, .007, -.02]), (.032, .01, .022), "oro", b=.003, r=rot("x", 20))
    for z in (1.222, 1.335): cascara(o, tramo(P, z - .006, z + .006), "correa", 82, 98, .016, 4, 2.5, labio=.001)
    # la banda de kente: de la clavícula derecha a la cadera izquierda, y sube por la espalda
    n = V([.66, .75]); ancho = .062
    def banda(z0, z1, g0, g1, k):
        f = lambda u, v, d: punto(P, z0 + (z1 - z0) * u + n[1] * ancho * (v - .5), g0 + (g1 - g0) * u + k * math.degrees(n[0] * ancho * (v - .5) / .155), .031 - .01 * abs(2 * u - 1) ** 2 + d, 2.5); H = lienzo(o, lambda u, v, d: f(v, u, d), "k_negro", 2, 14, .004); kente(o, lambda u, v, d: H(v, u, d), 9)
    banda(1.43, 1.225, 48, 142, 1); banda(1.225, 1.43, 216, 312, -1); H = suave([punto(P, 1.43, 46, .026, 2.5), (.118, .09, 1.495), (.12, .02, 1.512), (.112, -.06, 1.496), punto(P, 1.43, 314, .024, 2.5)], 4)
    for i, (a, b) in enumerate(zip(H, H[1:])): o.tubo([a, a + (b - a) * 1.04], .0185, ("k_oro", "k_rojo", "k_verde", "k_oro", "k_negro")[i % 5], 8)
    q = V(punto(P, 1.36, 72, .036, 2.5)); torno(o, q, [(.0225, -.004), (.0235, .0), (.021, .0025), (.0005, .003)], "oro", "y", 26); o.mover(mat(rot("z", -14), q)); acacia(o, disco((0, .0032, 0), (-1, 0, 0), (0, 0, 1), .0175)); o.volver()
    o.en("pecho_l", "chest"); o.caja((-.112, .142, 1.41), (.044, .026, .07), "grafito", b=.007); o.cil((-.126, .14, 1.476), .0038, .08, "goma", "z", 8); paneles(o, en_plano((-.112, .1553, 1.425), (-1, 0, 0), (0, 0, 1), .034, .024), 3, 2); o.caja((-.112, .1555, 1.396), (.02, .002, .007), "luz")
    # cuello: bufanda turquesa con la punta al costado y un collar de cuentas
    o.en("cuello", "chest"); trapo(o, [(1.44, 0, .0, .13, .108), (1.462, 0, .002, .127, .11), (1.49, 0, .004, .106, .1), (1.516, 0, .006, .084, .086), (1.546, 0, .004, .067, .069)], "turq", 30, 2.2, .009, [(1.47, .007, .03), (1.515, .005, .025)]); F = lambda u, v, d: punto(P, 1.45 - .1 * (1 - v), 116 + 24 * u, .019 + .004 * math.sin(u * 9) + d, 2.5); H = lienzo(o, F, "turq", 5, 5); flecos(o, F, 6, .018, "turq"); kente(o, lambda u, v, d: H(u, .06 + .2 * v, d), 3, rombos=True)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "correa", .009); q = V((0, .1255, 1.031)); o.cil(q, .0285, .012, "oro", "y", 26, b=.003); acacia(o, disco(q + V([0, .0063, 0]), (-1, 0, 0), (0, 0, 1), .0205))
    for g in (142, 160, 38): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .994), (.046, .032, .07), "turq2", g - 90, "oro")
    bolsillo(o, (.034, -.112, .99), (.1, .05, .09), "lona", 180, "oro"); torno(o, (-.08, -.135, .985), [(.0005, -.052), (.026, -.046), (.037, -.02), (.034, .01), (.018, .03), (.011, .044), (.012, .052)], "madera", "z", 20); [tor(o, (-.08, -.135, z), r, .0026, m, "z", 18, 6) for z, r, m in ((.975, .037, "k_rojo"), (.982, .0366, "k_oro"), (.989, .036, "k_verde"))]; o.cil((-.08, -.135, 1.041), .0095, .016, "cuero", "z", 10, b=.003)
    # paño de kente que cae del cinto, a la izquierda
    H = [(.86, 0, 0, .152, .112), (.92, 0, 0, .15, .111), (1.012, 0, 0, .149, .111)]; F = lambda u, v, d: punto(H, .868 + .142 * v, 104 + 28 * u, .006 + .003 * math.sin(u * 7) + d, 2.5); K = lienzo(o, F, "k_negro", 6, 5); [kente(o, lambda u, v, d, i=i: K(u, .06 + .3 * i + .28 * v, d), 5, rombos=i == 1) for i in range(3)]; flecos(o, F, 8, .02, "k_oro")


def pierna(o):
    x = .1; o.en("muslo", "thR"); bolsillo(o, (.184, .0, .735), (.1, .026, .115), "pantalon", -90, "oro"); [cascara(o, tramo(MUSLO, z - .007, z + .007), "correa", 0, 359.9, .0045, 26, 2.4) for z in (.645,)]; cascara(o, tramo(MUSLO, .66, .72, .79, .84), "cuero", 50, 122, .006, 10, 2.4, labio=.002)
    for z in (.67, .83): ribete(o, MUSLO, z, 51, 121, .0018, "mimbre", .0062, 2.4, 9)
    o.en("rodilla", "shR"); R = RODILLA; L = [(z, a, b, c + .002, d + .003) for z, a, b, c, d in R]
    # rodillera: rombo tejido sobre cuero
    for z0, z1, w in ((.452, .478, 16), (.476, .5, 30), (.498, .546, 40), (.544, .568, 30), (.566, .592, 16)): cascara(o, [corte(L, z0), corte(L, (z0 + z1) / 2), corte(L, z1)], "cuero", 90 - w, 90 + w, .0125, 10, 2.4, labio=.003)
    q = lambda a, b, d: punto(L, .522 + b * .062, 90 + a * 34, .0132 + d, 2.4)
    for k, (r, m) in enumerate(((1., "k_negro"), (.84, "k_oro"), (.6, "k_rojo"), (.4, "k_oro"), (.2, "k_verde"))): o.malla([q(0, -r, .0006 * k), q(r, 0, .0006 * k), q(0, r, .0006 * k), q(-r, 0, .0006 * k)], [(0, 1, 2, 3)], m)
    for z in (.47, .572): cascara(o, tramo(R, z - .007, z + .007), "correa", 130, 410, .004, 22, 2.3)
    S = CANILLA; cascara(o, tramo(S, .25, .31, .37, .42), "lona2", 0, 359.9, .0055, 26, 2.4, labio=.002)
    for i in range(9): z = .262 + i * .0175; o.tubo([punto(S, z + .007 * math.sin(math.radians(a)), a, .0062, 2.4) for a in np.linspace(0, 360, 21)], .0042, "lona", 6)     # vendas
    cascara(o, tramo(S, .415, .437), "k_negro", 0, 359.9, .008, 28, 2.4, labio=.002); kente(o, en_tela(S, .4165, .4355, 0, 360, 2.4, .0082), 13)
    C.bota(o, "cuero", "goma", "correa", "cuero", "correa", "oro"); [o.tubo([(x - .024, .046 + i * .02, .098 - i * .014), (x, .05 + i * .02, .106 - i * .0135), (x + .024, .046 + i * .02, .098 - i * .014)], .0024, "mimbre", 5) for i in range(5)]


def brazo(o):
    x = .2; H = HOMBRO; o.en("hombro", "uaR")
    L = [(z, a, b, c + .006, d + .006) for z, a, b, c, d in tramo(H, 1.29 + .01, 1.33, 1.36, 1.39)]; cascara(o, L, "k_negro", -88, 88, .0075, 18, 2.4, labio=.002); kente(o, en_tela(L, 1.302, 1.388, -86, 86, 2.4, .0077), 7)
    T = [(z, a, b, c + .015, d + .015) for z, a, b, c, d in tramo(H, 1.372, 1.4, 1.43, 1.455, 1.476, 1.494)] + [(1.51, x - .05, 0, .014, .02)]; piel(o, T, "bronce", 30, 2.4); ribete(o, T, 1.375, 0, 359, .0046, "oro", .0005, 2.4, 32); [o.tubo([punto(T, z, g, .001, 2.4) for z in (1.38, 1.41, 1.44, 1.47, 1.488)], .0026, "bronce", 5) for g in (-60, -30, 30, 60)]
    acacia(o, lambda u, v, d: punto(T, 1.428 + v * .021, u * 15, .002 + d, 2.4))
    for z in (1.262, 1.232): cascara(o, [(z, x + .002, 0, .0555, .062), (z + .012, x + .002, 0, .0565, .063), (z + .024, x + .002, 0, .0555, .062)], "tela", 0, 359.9, .005, 24, 2.3, labio=.001)
    o.en("ruedo", "uaR"); BR = [(1.186, x, 0, .051, .056), (1.2, x, 0, .053, .058), (1.216, x, 0, .054, .059)]; cascara(o, BR, "turq", 0, 359.9, .007, 26, 2.3, labio=.002)
    o.en("codo", "laR"); A = CODO; cascara(o, A, "turq2", 0, 359.9, .005, 26, 2.4, labio=.002); cascara(o, tramo(A, .94, .98, 1.02, 1.055), "cuero", -74, 74, .011, 18, 2.4, labio=.003); [ribete(o, A, z, -74, 74, .002, "mimbre", .0108, 2.4, 14) for z in (.948, 1.047)]
    kente(o, en_tela(A, .975, 1.02, -50, 50, 2.4, .0112), 5, rombos=True)
    for i, z in enumerate((.926, .934, 1.066, 1.074)): tor(o, (x, .002, z), .0505 + .003 * (i > 1), .0042, ("oro", "bronce")[i % 2], "z", 22, 7) if i > 1 else cascara(o, tramo(A, z - .0035, z + .0035), ("oro", "bronce")[i % 2], 0, 359.9, .0085, 22, 2.4, labio=.0012)
    torno(o, (x, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.0005, -.024)], "cuero", "y", 18); C.mano(o, "guante", "cuero", "turq2")


def unicos(o):
    """Panga en vaina tejida al muslo izquierdo, pistolera a la derecha."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.214, .012, .69))); o.caja((0, 0, 0), (.036, .07, .14), "cuero", b=.01); o.caja((.004, -.004, .08), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .045), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .047), (1, 0, 0), "oro", .006, .003); o.volver()
    o.en("panga", "thL"); o.mover(mat(rot("x", -9), (-.2, .008, .7))); prisma(o, [(-.026, .1), (.024, .1), (.03, -.08), (.018, -.15), (-.03, -.12)], .02, "cuero", .004); [kente(o, en_plano((s * .0104, .0, .0), (0, s, 0), (0, 0, 1), .04, .1), 2) for s in (1, -1)]; o.caja((0, 0, .104), (.026, .06, .014), "oro", b=.003); o.cil((0, .002, .16), .0125, .1, "madera", "z", 12, b=.004); o.cil((0, .002, .214), .015, .012, "oro", "z", 14, b=.003); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(.04, 0, -.012, .097, .115), (.1, 0, -.006, .102, .121), (.14, 0, -.008, .102, .12), (.18, 0, -.012, .094, .111), (.212, 0, -.016, .074, .089), (.234, 0, -.018, .044, .054), (.244, 0, -.018, .013, .017)]
PELO = [(-.01, 0, -.03, .064, .072), (.03, 0, -.026, .07, .08), (.075, 0, -.018, .083, .096), (.112, 0, -.006, .087, .105)]
def cab_asalto(o):
    """Casco forrado en tela ocre con la placa azul de la Federación (sol, dos olas y el campo sembrado), visor dorado de astronauta y mentonera de bronce."""
    tapada(o, "sombra"); piel(o, CASCO[1:], "ocre", 36, 2.15); cascara(o, CASCO[:2], "ocre", 162, 378, .005, 28, 2.15); ribete(o, CASCO, .102, 0, 360, .0054, "k_verde", .003, 2.15, 38); ribete(o, CASCO, .043, 162, 378, .005, "k_verde", .003, 2.15, 26)
    for g in (30, 150, 205, 270, 335): o.tubo([punto(CASCO, z, g, .001, 2.15) for z in (.106, .14, .18, .212, .234, .242)], .0024, "ocre", 5)
    B = tramo(CASCO, .108, .124); cascara(o, B, "k_negro", 128, 412, .003, 34, 2.15, labio=.001); kente(o, en_tela(B, .109, .123, 130, 410, 2.15, .0033), 17)
    F = tramo(CASCO, .106, .135, .165, .196); cascara(o, F, "azul", 54, 126, .0085, 20, 2.15, labio=.003); q = lambda x, y, d: punto(CASCO, .151 + y * .04, 90 + x * 31, .0088 + d, 2.15); R = lambda a, b, c, e, m, d: [o.malla([q(u, c, d), q(v, c, d), q(v, e, d), q(u, e, d)], [(0, 1, 2, 3)], m) for u, v in zip(np.linspace(a, b, 7), np.linspace(a, b, 7)[1:])]
    R(-1, 1, -1, -.42, "k_verde", .0002); [R(-1, 1, y - .035, y + .035, "k_oro", .0005) for y in (-.62, -.82)]; [o.malla([q(x - .025, -1, .0007), q(x + .025, -1, .0007), q(x * .8 + .02, -.42, .0007), q(x * .8 - .02, -.42, .0007)], [(0, 1, 2, 3)], "k_oro") for x in (-.75, -.45, -.15, .15, .45, .75)]
    o.malla([q(.3 * math.cos(a), .42 + .46 * math.sin(a), .0005) for a in np.linspace(0, 2 * math.pi, 21)[:-1]], [tuple(range(20))], "k_oro"); X = np.linspace(-.9, .9, 13); f = lambda x, k: -.12 - .2 * k + .06 * math.sin(x * 8 + k); [o.malla([q(a, f(a, k) - .05, .0008), q(b, f(b, k) - .05, .0008), q(b, f(b, k) + .05, .0008), q(a, f(a, k) + .05, .0008)], [(0, 1, 2, 3)], "blanco") for k in (0, 1) for a, b in zip(X, X[1:])]
    for s in (1, -1): ribete(o, F, .107 if s > 0 else .195, 54, 126, .003, "oro", .008, 2.15, 18); o.tubo([punto(F, z, 90 + s * 36, .008, 2.15) for z in (.107, .135, .165, .195)], .003, "oro", 6); o.tubo(suave([(s * .1, .012, .05), (s * .084, .04, -.004), (s * .046, .072, -.034), (0, .082, -.038)], 4), .0052, "correa", 6); o.cil((s * .104, -.004, .078), .02, .018, "lona2", "x", 18, b=.004); o.cil((s * .114, -.004, .078), .011, .004, "oro", "x", 16)
    o.tubo(suave([(-.112, .02, .06), (-.1, .072, .018), (-.058, .108, .014), (-.026, .12, .022)], 4), .0032, "grafito", 6); o.cil((-.018, .121, .023), .0078, .018, "goma", "x", 12, b=.003)
    visor_corrido(o, ROSTRO, .046, .1, 72, "dorado", "bronce", .0075, .0046); K = ROSTRO[:3] + [corte(ROSTRO, .03), corte(ROSTRO, .046)]; cascara(o, K, "bronce", 16, 164, .011, 30, 2.2, labio=.004); ribete(o, K, -.043, 16, 164, .0034, "oro", .011, 2.2, 26)
    for j, z in enumerate((-.03, -.013, .004, .021)): o.tubo([punto(K, z + .0085 * (1 - abs(((g - 90) / 9.) % 2 - 1)), g, .0118, 2.2) for g in np.arange(27, 154, 9.)], .0022, "oro" if j % 2 else "k_rojo", 5)
    o.caja((0, .1355, .006), (.03, .012, .046), "lona2", b=.005); [o.caja((0, .142, -.01 + i * .0082), (.02, .002, .0034), "negro") for i in range(5)]; [o.cil(punto(K, .038, g, .011, 2.2), .0085, .012, "oro", "z", 12, b=.002) for g in (20, 160)]


def cab_antitanque(o):
    """Casco de bronce repujado y careta acanalada del mismo bronce, con una ranura encendida de sien a sien."""
    tapada(o, "sombra"); piel(o, CASCO[1:], "bronce", 36, 2.15); cascara(o, CASCO[:2], "bronce", 158, 382, .005, 28, 2.15); ribete(o, CASCO, .102, 0, 360, .0062, "bronce", .003, 2.15, 38); [ribete(o, CASCO, z, 0, 360, .0024, "oro", .001, 2.15, 36) for z in (.152, .196)]
    for i in range(18): g = i * 20 + 10; o.tubo([punto(CASCO, z, g, .001, 2.15) for z in (.156, .175, .192)], .0026, "oro", 5)
    [o.bulon(punto(CASCO, .127, i * 22.5, .001, 2.15), normal(i * 22.5), "oro", .0046, .003) for i in range(16)]; o.cil((0, -.018, .246), .013, .012, "oro", "z", 18, b=.003); tor(o, (0, -.018, .243), .022, .003, "oro", "z", 20, 6)
    K = ROSTRO[:4] + tramo(ROSTRO, .062); F = tramo(ROSTRO, .084, .094, .106); cascara(o, K, "bronce", 12, 168, .0085, 34, 2.2, labio=.004); cascara(o, F, "bronce", 12, 168, .0085, 34, 2.2, labio=.002); cascara(o, tramo(ROSTRO, .058, .073, .088), "negro", 12, 168, .003, 30, 2.2)
    for i in range(-6, 7): g0, g1 = 90 + i * 11.4, 90 + i * 7.6; o.tubo([punto(ROSTRO, z, g0 + (g1 - g0) * min(1, max(0, (.06 - z) / .1)) ** 1.4, .0085 + (.0035 if i == 0 else 0), 2.2) for z in np.linspace(.059, -.042, 8)], .0036 if i % 3 else .0046, "bronce" if i % 3 else "oro", 6)
    [ribete(o, ROSTRO, z, 12, 168, .0044, "oro", .0082, 2.2, 30) for z in (.061, .085)]; ribete(o, ROSTRO, -.044, 12, 168, .0038, "oro", .008, 2.2, 26); [o.tubo([punto(ROSTRO, .073, 90 - s * g, .0055, 2.2) for g in np.linspace(12, 52, 8)], .0044, "luz", 6) for s in (1, -1)]
    for s in (1, -1): torno(o, (s * .093, .012, .03), [(.0005, s * .02), (.012, s * .019), (.021, s * .014), (.026, s * .004), (.026, -s * .006)], "bronce", "x", 24); tor(o, (s * .107, .012, .03), .0185, .0026, "oro", "x", 22, 6); torno(o, (s * .113, .012, .03), [(.0005, s * .002), (.0085, s * .001), (.009, -s * .002)], "k_rojo", "x", 16)
    piel(o, [(.06, 0, .131, .0055, .006), (.09, 0, .1315, .0065, .0065), (.112, 0, .13, .004, .006)], "oro", 10, 2.2)


def cab_apoyo(o):
    """Turbante de kente con la vincha turquesa, el velo del desierto hasta los ojos y anteojos de ámbar."""
    tapada(o, "turq2"); K = [(.098, 0, -.006, .09, .108), (.125, 0, -.008, .1, .119), (.16, 0, -.012, .104, .123), (.195, 0, -.018, .096, .112), (.222, 0, -.024, .072, .085), (.24, 0, -.028, .04, .048), (.248, 0, -.03, .012, .015)]; piel(o, K, "k_negro", 40, 2.1)
    for i, (a, b, n) in enumerate(((.128, .158, 15), (.16, .19, 15), (.192, .216, 13), (.218, .238, 9))): kente(o, lambda u, v, d, a=a, b=b: punto(K, a + (b - a) * v + .005 * math.sin(2 * math.pi * u), 360 * u, .0006 + d, 2.1), n, rombos=bool(i % 2))
    for i, z in enumerate((.1, .111, .122)): o.tubo([punto(K, z + .006 * math.sin(math.radians(a) - .6), a, .002, 2.1) for a in np.linspace(0, 360, 37)], .0074, "turq", 8)
    for i in range(3): z = .159 + i * .031; o.tubo([punto(K, z + .005 * math.sin(math.radians(a)), a, .0004, 2.1) for a in np.linspace(0, 360, 37)], .0034, ("turq", "k_rojo", "turq")[i], 6)
    c = V((-.098, -.03, .124)); piel(o, [(-.02, c[0], c[1], .008, .01), (-.008, c[0] - .002, c[1], .017, .02), (.008, c[0] - .002, c[1], .017, .02), (.02, c[0], c[1], .008, .01)] and [(c[2] + q, c[0] - .004, c[1], a, b) for q, a, b in ((-.022, .008, .01), (-.009, .018, .021), (.009, .018, .021), (.022, .008, .01))], "turq", 16, 2.1)
    for i, (dy, L) in enumerate(((-.026, .13), (.004, .1))): F = lambda u, v, d, dy=dy, L=L: V([-.104 - .02 * (1 - v) - .004 * math.sin(u * 5) - d, -.03 + dy + (.5 - u) * (.026 + .016 * (1 - v)) - .02 * (1 - v), .118 - L * (1 - v)]); H = lienzo(o, F, "turq", 3, 6, .004); kente(o, lambda u, v, d: H(u, .05 + .3 * v, d), 2, rombos=True)
    T = embozo(o, "turq", .062, -.07, .004); kente(o, lambda u, v, d: punto(T, .036 + .02 * v, 14 + 152 * u, .0042 + d, 2.15), 11, rombos=True); [o.tubo([punto(T, z + .014 * math.cos(math.radians(g * 1.5 + f)), g, .0035, 2.15) for g in range(-20, 201, 11)], .005, "turq", 6) for z, f in ((.012, 10), (-.012, 60), (-.036, 120))]
    lienzo(o, lambda u, v, d: V([-.035 + (u - .5) * (.075 + .03 * (1 - v)), .102 + .01 * math.sin(u * 7 + v * 3) + .012 * (1 - v) + d, -.052 - .1 * (1 - v)]), "turq", 5, 6, .005); [o.tubo([(-.035 + x * (.1 - .02 * v), .116 + .01 * math.sin((x + .5) * 7 + v * 3) - .012 * v, -.15 + .1 * v) for x in np.linspace(-.48, .48, 9)], .0022, "k_oro", 5) for v in (.06, .14)]
    visor_corrido(o, ROSTRO, .07, .1, 64, "ambar", "oro", .011, .0042); o.tubo([punto(ROSTRO, z, 90, .013, 2.2) for z in (.07, .085, .1)], .0034, "oro", 6); [o.caja(punto(ROSTRO, .085, 90 - s * 66, .008, 2.2), (.012, .012, .036), "bronce", r=rot("z", -s * 66), b=.003) for s in (1, -1)]
    cuentas(o, [punto([(-.075, 0, .004, .088, .094), (-.06, 0, .006, .084, .092)], -.066 - .012 * max(0, math.sin(math.radians(a))) ** 2, a, .003, 2.1) for a in range(-20, 201, 10)], .0056)


def cab_tirador(o):
    """Rastreador: sombrero de ala ancha con cinta de kente, capucha oscura, un ojo de vidrio y el velo de cuentas que cuelga del ala."""
    tapada(o, "sombra"); embozo(o, "sombra", .058, -.066, .002); K = [(.104, 0, -.006, .094, .112), (.14, 0, -.008, .092, .11), (.18, 0, -.012, .086, .102), (.21, 0, -.016, .077, .092), (.226, 0, -.018, .062, .074), (.222, 0, -.018, .03, .04), (.218, 0, -.018, .008, .01)]; piel(o, K, "fieltro", 36, 2.1); [o.tubo([punto(K, .216, a, .001, 2.1) for a in np.linspace(g - 26, g + 26, 7)], .0034, "fieltro", 6) for g in (62, 118)]
    def ala(u, v, d): a = 2 * math.pi * u; r = .088 + .088 * v; return V([math.cos(a) * r, -.006 + math.sin(a) * (r + .02), .11 + .034 * v * v * abs(math.cos(a)) ** 1.5 - .016 * v * v * abs(math.sin(a)) - d])
    lienzo(o, ala, "fieltro", 40, 6, .0055); o.tubo([ala(u, 1., 0) for u in np.linspace(0, 1, 49)], .0044, "correa", 7); kente(o, en_tela(K, .113, .14, 0, 360, 2.1, .0008), 17); [ribete(o, K, z, 0, 360, .0024, "correa", .001, 2.1, 34) for z in (.111, .142)]
    for i in range(2): o.mover(mat(rot("x", 24 + 10 * i) @ rot("y", 26), (.094, -.03, .13))); piel(o, [(0, 0, 0, .003, .002), (.03, 0, 0, .011, .002), (.075, 0, 0, .012, .002), (.105, 0, 0, .003, .0015)], ("blanco", "k_rojo")[i], 10, 2.); o.volver()
    for s in (1, -1): o.tubo(suave([(s * .088, .012, .1), (s * .08, .04, .02), (s * .044, .072, -.034), (0, .08, -.04)], 4), .0036, "correa", 6)
    cascara(o, [(.082, 0, .0, .0835, .1), (.098, 0, -.002, .0855, .103)], "correa", 0, 359.9, .003, 30, 2.1); torno(o, (.034, .108, .088), [(.02, -.012), (.0225, .002), (.0225, .02), (.019, .022), (.019, .034), (.021, .036), (.021, .042), (.017, .042)], "bronce", "y", 22); torno(o, (.034, .146, .088), [(.017, 0), (.009, .003), (.0005, .004)], "luz", "y", 18); ocular(o, (-.034, .104, .086), -17, .018, "vidrio", "bronce", "correa")
    H = [(-.06, 0, .02, .086, .105), (.0, 0, .018, .094, .116), (.06, 0, .01, .104, .13), (.104, 0, .004, .112, .136)]      # el velo: hilos de cuentas en punta, más largos al medio
    for i in range(19):
        g = 20 + i * 140 / 18; n = 9 + round(5 * math.sin(math.pi * i / 18)); lejos = abs(g - 75) < 9
        for k in range(n):
            z = .1 - k * .0108
            if lejos and .062 < z < .112: continue
            c = V(punto(H, z, g, .0, 2.1)); o.torno(c, [(.0008, -.0052), (.0042, 0), (.0008, .0052)], ("k_oro", "turq", "k_rojo", "blanco")[(k + abs(i - 9)) // 2 % 4] if k < n - 1 else "oro", "z", 5, tapas=False)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def mochila(o, W=.115, h0=-.17, h1=.1, p=.055, m="lona"):
    S = [(h0, 0, -p - .006, W * .9, p * .82), (h0 + .02, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .86, p * .78)]; piel(o, S, m, 26, 3.8); return S


def rollo(o, c, L, r, eje="x"):
    """Manta de kente enrollada."""
    x, y, z = c; o.cil(c, r, L, "k_negro", "x", 24, b=.006); f = lambda u, v, d: V([x + (v - .5) * L * .94, y + math.cos(-2 * math.pi * u) * (r + d), z + math.sin(-2 * math.pi * u) * (r + d)])
    for i in range(5): kente(o, lambda u, v, d, i=i: f(u, (i + v) / 5, d), 6, rombos=bool(i % 2))
    [tor(o, (x + s * L * .3, y, z), r + .002, .0055, "correa", "x", 24, 6) for s in (1, -1)]
    for s in (1, -1): [tor(o, (x + s * L * .5, y, z), r * k, .0035, "k_oro" if j % 2 else "k_rojo", "x", 20, 6) for j, k in enumerate((.82, .55, .28))]


def moc_asalto(o):
    """Radio de la aldea con su panel solar volcado sobre la espalda."""
    S = mochila(o, .115, -.18, .06, .05); [o.caja((s * .06, -.112, -.06), (.022, .008, .2), "correa", b=.002) for s in (1, -1)]; o.caja((0, -.06, .1), (.2, .085, .09), "grafito", b=.012); [o.cil((x, -.104, .115), .012, .006, m, "y", 16, b=.002) for x, m in ((-.07, "oro"), (-.04, "oro"))]; o.caja((.035, -.1035, .108), (.075, .004, .045), "bronce", b=.002); [o.caja((.035, -.106, .092 + i * .008), (.06, .002, .003), "negro") for i in range(5)]
    o.mover(mat(rot("x", -20), (0, -.142, -.035))); o.caja((0, 0, 0), (.235, .012, .2), "madera", b=.004); paneles(o, en_plano((0, -.0064, 0), (1, 0, 0), (0, 0, 1), .212, .178), 4, 4); [o.caja((s * .108, -.007, z), (.018, .006, .018), "oro", b=.002) for s in (1, -1) for z in (.09, -.09)]; o.volver()
    o.tubo(suave([(-.09, -.05, .13), (-.09, -.05, .24), (-.094, -.064, .4), (-.104, -.1, .52)], 4), .0032, "grafito", 6); [o.cil((-.09, -.05, .16 + i * .012), .0062, .011, m, "z", 8) for i, m in enumerate(("k_rojo", "k_oro", "k_verde"))]; F = lambda u, v, d: V([-.092 - .055 * u, -.056 - .012 * math.sin(u * 5) - d, .25 + .034 * v]); H = lienzo(o, lambda u, v, d: F(1 - u, v, -d), "k_negro", 4, 1, .003); [o.malla([H(1 - u, v, .0006) for u, v in ((a, c), (a, e), (b, e), (b, c))], [(0, 1, 2, 3)], m) for a, b in ((.02, .5), (.5, .98)) for c, e, m in ((.05, .34, "k_verde"), (.36, .64, "k_oro"), (.66, .95, "k_rojo"))]
    torno(o, (.15, -.06, -.07), [(.0005, -.07), (.03, -.062), (.04, -.03), (.036, .0), (.016, .03), (.011, .06), (.013, .068), (.0005, .069)], "madera", "z", 20); tor(o, (.15, -.06, -.02), .0265, .004, "k_rojo", "z", 18, 6); tor(o, (.15, -.06, -.028), .031, .004, "k_oro", "z", 18, 6)


def moc_antitanque(o):
    """Tres cohetes en una cesta tejida."""
    o.caja((0, -.018, -.02), (.2, .034, .26), "lona2", b=.012); W = [(-.17, 0, -.088, .098, .05), (-.12, 0, -.088, .108, .056), (.03, 0, -.088, .118, .062)]; piel(o, W, "mimbre", 30, 3.)
    for i in range(14): ribete(o, W, -.164 + i * .0145, 0, 360, .0056, "mimbre" if i % 4 != 2 else ("k_rojo", "turq", "k_verde")[i // 4 % 3], .001, 3., 34)
    ribete(o, W, .029, 0, 360, .0095, "cuero", .002, 3., 34); kente(o, lambda u, v, d: punto(W, -.075 + .05 * v, 200 + 140 * u, .0072 + d, 3.), 7)
    for x, m, t in ((-.066, "turq", .02), (0, "ocre", .055), (.066, "tela", .03)):
        o.cil((x, -.088, .06 + t), .0285, .2, m, "z", 20, b=.004); [o.cil((x, -.088, .06 + t + q), .0305, .012, n, "z", 20, b=.002) for q, n in ((.05, "k_negro"), (.063, "k_oro"), (.076, "k_negro"))]; torno(o, (x, -.088, .16 + t), [(.027, 0), (.033, .018), (.033, .05), (.024, .088), (.01, .112), (.0005, .117)], "bronce", "z", 22); torno(o, (x, -.088, .16 + t), [(.0332, .02), (.0332, .03)], "k_rojo", "z", 22)
    for s in (1, -1): o.tubo(suave([(s * .1, -.03, -.13), (s * .134, -.04, -.04), (s * .126, -.03, .06), (s * .09, .0, .1)], 4), .007, "correa", 7)


def djembe(o, c, R, L, m="madera"):
    """Tambor con sogas: copa, pie y parche."""
    x, y, z = c; o.torno(c, [(R * .5, -L * .5), (R * .62, -L * .49), (R * .52, -L * .3), (R * .44, -L * .12), (R * .62, .0), (R * .92, L * .16), (R, L * .34), (R * .97, L * .46), (R * .5, L * .47)], m, "z", 30); o.torno(c, [(R * .5, L * .465), (R * .96, L * .48), (R * .9, L * .5), (.0005, L * .5)], "blanco", "z", 28, tapas=False); [tor(o, (x, y, z + L * k), R * q, R * .055, n, "z", 30, 7) for k, q, n in ((.46, .99, "grafito"), (.4, 1.01, "cuero"), (-.08, .47, "grafito"), (-.47, .6, "bronce"))]
    n = 14
    for i in range(n): a, b = 2 * math.pi * i / n, 2 * math.pi * (i + .5) / n; f = lambda w, r, k: (x + math.cos(w) * R * r, y + math.sin(w) * R * r, z + L * k); o.tubo([f(a, 1.03, .42), f((a + b) / 2, .98, .18), f(b, .5, -.07)], R * .022, "mimbre", 5); o.tubo([f(b, .5, -.07), f(b + math.pi / n / 2, .98, .18), f(b + math.pi / n, 1.03, .42)], R * .022, "mimbre", 5)


def moc_apoyo(o):
    """El djembé que lleva la cinta: la munición viaja adentro."""
    o.caja((0, -.022, -.03), (.19, .04, .28), "lona2", b=.013); djembe(o, (0, -.126, -.03), .094, .36); kente(o, lambda u, v, d: V([math.sin(2 * math.pi * u) * (.0555 + d), -.126 - math.cos(2 * math.pi * u) * (.0555 + d), -.158 + .03 * v]), 9); [o.caja((0, -.07, z), (.2, .06, .02), "correa", b=.004) for z in (.06, -.1)]
    P = suave([(.06, -.1, -.14), (.15, -.06, -.18), (.215, .04, -.2), (.175, .16, -.17), (.115, .24, -.09)], 5); o.tubo(P, .0165, "lona2", 8); [tor(o, p, .0172, .003, ("oro", "k_rojo", "k_verde")[i % 3], "y", 12, 6) for i, p in enumerate(P[3:-2:2])]
    [o.tubo([(-.13, -.05, .12), (-.13, -.05, -.02), (-.128, -.052, -.12)], .0085, "madera", 8), o.torno((-.13, -.05, .14), [(.0005, -.03), (.014, -.02), (.018, .0), (.014, .02), (.0005, .028)], "cuero", "z", 14, tapas=False)]


def moc_tirador(o):
    """Carga de rastreador: manta de kente, calabaza de agua y la piqueta."""
    S = mochila(o, .11, -.18, .07, .056, "cuero"); cascara(o, tramo(S, .0, .035, .066), "fieltro", 188, 352, .009, 20, 3.8); [o.caja((s * .05, -.12, -.06), (.02, .008, .22), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .05, -.127, -.02), (.028, .006, .018), "oro", b=.002) for s in (1, -1)]; rollo(o, (0, -.064, .118), .3, .046)
    torno(o, (-.142, -.07, -.05), [(.0005, -.078), (.036, -.068), (.05, -.034), (.046, .0), (.024, .026), (.022, .044), (.026, .062), (.014, .078), (.0005, .084)], "mimbre", "z", 22); [tor(o, (-.142, -.07, z), r, .0036, m, "z", 20, 6) for z, r, m in ((-.05, .046, "k_rojo"), (-.058, .047, "k_negro"), (-.022, .0245, "cuero"))]
    o.mover(mat(rot("y", 14), (.085, -.14, -.03))); o.cil((0, 0, .02), .0095, .46, "madera", "z", 12); prisma(o, [(-.1, .21), (-.0, .245), (.1, .225), (.125, .2), (.0, .222), (-.09, .2)], .012, "acero", .003); [o.cil((0, 0, z), .0108, .018, m, "z", 12) for z, m in ((-.12, "k_rojo"), (-.1, "k_oro"), (-.08, "k_verde"))]; o.volver()


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], "madera", 14, 2.8); piel(o, [(-.112, 0, 0, .017, .0235), (-.1, 0, 0, .0185, .0255)], "bronce", 14, 2.8); [ribete(o, [(-.1, 0, 0, .0175, .0235), (0, 0, 0, .015, .021)], z, 0, 360, .0024, "correa", .0, 2.8, 14) for z in (-.08, -.068, -.056)]; o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "acero", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def cuerpo(o, S, m="grafito", telas=(), placas=(), sol=None, c=.3):
    """Cuerpo facetado oscuro. telas = (y0, y1, alto, n, rombos) a los dos costados; placas = (y0, y1, material); sol = (y0, y1, n) en el lomo."""
    octo(o, S, m, c); I = lambda y: tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))
    for y0, y1, q in placas: L = [(y, *I(y)) for y in np.linspace(y0, y1, 3)]; octo(o, [(y, z + .001, a + .003, b + .002) for y, z, a, b in L], q, c); [octo(o, [(y - .003, I(y)[0] + .001, I(y)[1] + .0042, I(y)[2] + .0032), (y + .003, I(y)[0] + .001, I(y)[1] + .0042, I(y)[2] + .0032)], "bronce", c) for y in (y0, y1)]
    for y0, y1, h, n, r, d in telas:
        for s in (1, -1):
            A, B = I(y0), I(y1); kente(o, lambda u, v, e, s=s: V([s * ((A[1] + (B[1] - A[1]) * (u if s > 0 else 1 - u)) + d + e), y0 + (y1 - y0) * (u if s > 0 else 1 - u), (A[0] + (B[0] - A[0]) * (u if s > 0 else 1 - u)) + h * (v - .5) * (A[2] + (B[2] - A[2]) * (u if s > 0 else 1 - u)) / max(A[2], B[2])]), n, rombos=r)
    if sol: y0, y1, n = sol; z = max(I(y0)[0] + I(y0)[2], I(y1)[0] + I(y1)[2]) + .002; o.caja((0, (y0 + y1) / 2, z), (.026, y1 - y0 + .008, .006), "bronce", b=.0015); paneles(o, en_plano((0, (y0 + y1) / 2, z + .0032), (0, 1, 0), (-1, 0, 0), y1 - y0, .0215), n, 2)


def bandas(o, y, r, z, ms=("k_verde", "k_oro", "k_rojo"), w=.012): [o.cil((0, y + i * w, z), r, w, m, "y", 20, b=.0008) for i, m in enumerate(ms)]
def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.6, -.045), (r * 1.6, .0), (r * 1.9, .02), (r * 1.9, .028), (r * 1.1, .028), (r * .8, .01)], "bronce", "y", 16); [o.caja((s * r * 1.55, y - .036 + i * .012, z), (.004, .006, r * 1.4), "negro", b=.001) for i in range(3) for s in (1, -1)]


def arma_asalto(o):
    """El mismo que se ve en la mano del jugador (fusiles_apf.py)."""
    import fusiles_apf as F; F.al_hombro_(o, "rifle", suelto, k=1.08)


def arma_antitanque(o):
    """Warthog: tubo forrado en madera tallada, con paneles y la boca de bronce."""
    z = .07; torno(o, (0, 0, z), [(.05, -.38), (.056, -.36), (.056, .4), (.06, .42), (.07, .47), (.07, .49), (.056, .49), (.052, .44)], "grafito", "y", 30); o.torno((0, -.36, z), [(.066, -.06), (.072, -.06), (.05, .0), (.044, .02)], "bronce", "y", 26, cerrado=True); o.cil((0, .47, z), .054, .006, "negro", "y", 24); tor(o, (0, .488, z), .066, .007, "bronce", "y", 30, 8)
    for y0, y1 in ((-.29, -.12), (.12, .3)): torno(o, (0, 0, z), [(.056, y0), (.061, y0 + .004), (.0615, (y0 + y1) / 2), (.061, y1 - .004), (.056, y1)], "madera", "y", 30); [tor(o, (0, y, z), .0605, .0042, "bronce", "y", 30, 7) for y in (y0, y1)]
    f = lambda a, y, d: V([math.cos(a) * (.0617 + d), y, z + math.sin(a) * (.0617 + d)])
    for y0, y1 in ((-.27, -.14), (.14, .28)):
        kente(o, lambda u, v, d, y0=y0, y1=y1: f(-2 * math.pi * u, y0 + (y1 - y0) * (.24 + .52 * v), d), 13)
        for i in range(24): a = 2 * math.pi * i / 24; [o.malla([f(a, y, .0003), f(a - .11, (y + e), .0003), f(a + .11, (y + e), .0003)][::1 if e > 0 else -1], [(0, 1, 2)], "k_negro") for y, e in ((y0 + .004, .02), (y1 - .004, -.02))]
    bandas(o, .33, .0582, z, w=.02); suelto(o, lambda: (o.torno((0, .43, z), [(.03, -.06), (.042, -.02), (.044, .04), (.034, .085), (.016, .115), (.0005, .125)], "bronce", "y", 20), torno(o, (0, .43, z), [(.0446, .02), (.0446, .034)], "k_rojo", "y", 20)))
    mango(o); o.caja((0, .0, .008), (.034, .15, .026), "grafito", b=.007); o.caja((0, .22, -.02), (.03, .04, .075), "madera", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "cuero", b=.01); o.caja((-.092, .04, .1), (.05, .13, .075), "lona2", b=.01); lente(o, (-.092, .11, .106), .022, .02, "oro", "ambar"); paneles(o, en_plano((-.092, .03, .1385), (0, 1, 0), (-1, 0, 0), .1, .044), 4, 2)


def arma_apoyo(o):
    """El mismo que se ve en la mano del jugador (fusiles_apf.py)."""
    import fusiles_apf as F; F.al_hombro_(o, "lmg", suelto, k=1.14, t=(0, -.02, -.069))


def arma_tirador(o):
    """Serval: rifle largo de madera, con la culata envuelta en kente."""
    cuerpo(o, [(-.33, -.02, .017, .05), (-.26, -.014, .021, .052), (-.16, .003, .019, .028), (-.05, .01, .022, .035), (.12, .012, .0235, .037), (.26, .012, .02, .027), (.42, .012, .0165, .021)], "madera", ((-.325, -.22, .08, 4, False, .0008), (.2, .33, .028, 6, True, .0008)), ((-.06, .1, "grafito"),), (.17, .33, 7)); o.caja((0, -.336, -.02), (.034, .014, .11), "goma", b=.005); mango(o); o.caja((0, -.2, .034), (.026, .11, .022), "cuero", b=.007)
    o.cil((0, .63, .012), .0105, .46, "acero", "y", 16); [o.torno((0, y, .012), [(.011, -.012), (.0165, -.01), (.0165, .01), (.011, .012)], "bronce", "y", 18) for y in (.46, .74)]; bandas(o, .56, .0135, .012, w=.016); boca(o, .87, .0105)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "grafito", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "bronce", b=.003))); o.caja((0, .03, .054), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .095, .022, .2, "bronce"); [o.caja((0, y, .07), (.02, .022, .024), "grafito", b=.003) for y in (-.02, .08)]
    for s in (1, -1): o.tubo([(s * .014, .42, -.012), (s * .026, .55, -.026), (s * .028, .64, -.028)], .0052, "acero", 8)


def construir(): return C.armar(globals(), (ropa, torso, cadera, pierna, brazo, unicos), ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"))
