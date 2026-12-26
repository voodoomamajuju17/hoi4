"""Brigadas obreras de Albión (ZAL) para el shooter: saco de tweed abierto sobre el chaleco con reloj de cadena, pañuelo colorado, delantal
de herrero partido en dos, hombreras de chapa remachada, vendas en las canillas y puntera de acero. Cada clase con su cabeza: casco de plato,
boina escocesa, casco de fogonero con careta y la gorra del engranaje. Mismas ideas que ZAL_infanteria, ZAL_marina y ZAL_montana del mod y
que la gorra de su enciclopedia, modeladas para verlas de cerca sobre el esqueleto común.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, suelto, lente
from efe_infantes import punto, suave, trapo, ribete, bolsillo, mira, TRONCO, CRANEO
from nre_legionarios import cara
from armas import octo, prisma
from nas_yanakuna import caja, torno, disco, lienzo, flecos, en_tela, en_plano, antiojos, FALDA
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO

MATS = {
    "tweed": dict(c=(112, 88, 60), c2=(82, 62, 42), cm=.22, cu=.5, cb=.03, r=.94, me=0., g=.2, s=.9, ba=.1, fi=(158, 132, 98)),
    "tweed2": dict(c=(80, 60, 42), c2=(62, 45, 32), cm=.22, cu=.5, cb=.03, r=.94, me=0., g=.2, s=.9, ba=.08, fi=(128, 102, 74)),
    "t_claro": dict(c=(158, 130, 92), r=.94, me=0., g=.1, s=.8, ba=.06, pin=True), "t_rojo": dict(c=(128, 52, 38), r=.94, me=0., g=.1, s=.8, ba=.06, pin=True),
    "chaleco": dict(c=(64, 76, 86), c2=(52, 62, 71), cm=.3, cu=.5, cb=.06, r=.86, me=0., g=.2, s=.9, ba=.05, fi=(108, 128, 146)),
    "camisa": dict(c=(190, 178, 152), c2=(168, 154, 128), cm=.6, cu=.5, cb=.2, r=.9, me=0., g=.3, s=.9, ba=.08, fi=(214, 204, 182)),
    "pantalon": dict(c=(82, 84, 80), c2=(64, 66, 63), cm=.24, cu=.52, cb=.04, r=.92, me=0., g=.2, s=.9, ba=.16, fi=(118, 124, 126)),
    "p_claro": dict(c=(104, 112, 114), r=.92, me=0., g=.1, s=.8, ba=.1, pin=True),
    "venda": dict(c=(132, 116, 84), c2=(112, 97, 69), cm=.5, cu=.5, cb=.2, r=.94, me=0., g=.3, s=.95, ba=.22, fi=(172, 156, 122)),
    "lona": dict(c=(104, 98, 72), c2=(88, 82, 60), cm=.6, cu=.5, cb=.2, r=.92, me=0., g=.35, s=.9, ba=.1, fi=(146, 138, 108)),
    "rojo": dict(c=(158, 34, 34), c2=(134, 26, 28), cm=.45, cu=.5, cb=.2, r=.84, me=0., g=.25, s=.9, ba=.04, fi=(198, 92, 84)),
    "cuero": dict(c=(98, 58, 36), c2=(76, 44, 28), cm=1., cu=.5, cb=.15, r=.58, me=0., g=.5, s=.95, ba=.18, fi=(160, 110, 74)),
    "cuero2": dict(c=(62, 38, 27), c2=(50, 31, 22), cm=.8, cu=.5, cb=.15, r=.52, me=0., g=.5, s=.95, ba=.15, fi=(122, 84, 60)),
    "correa": dict(c=(54, 34, 24), r=.64, me=0., g=.4, s=.8, ba=.05, fi=(116, 82, 58)),
    "chapa": dict(c=(66, 76, 62), c2=(54, 62, 50), cm=.5, cu=.5, cb=.15, r=.5, me=.35, g=.6, s=.95, ba=.12, fi=(142, 142, 124)),
    "hierro": dict(c=(60, 60, 60), c2=(48, 48, 49), cm=.6, cu=.5, cb=.15, r=.46, me=.6, g=.6, s=.9, ba=.08, fi=(142, 138, 130)),
    "acero": dict(c=(126, 126, 122), r=.34, me=.85, g=.5, s=.6, ba=0.),
    "laton": dict(c=(188, 142, 66), c2=(162, 118, 52), cm=.6, cu=.5, cb=.2, r=.3, me=.9, g=.5, s=.8, ba=0., fi=(232, 196, 122)),
    "cobre": dict(c=(158, 88, 56), c2=(132, 72, 46), cm=.6, cu=.5, cb=.2, r=.34, me=.85, g=.6, s=.9, ba=.04, fi=(214, 146, 108)),
    "madera": dict(c=(118, 68, 38), c2=(88, 48, 27), cm=.3, cu=.5, cb=.08, r=.46, me=0., g=.5, s=.95, ba=.05, fi=(176, 120, 78)),
    "grafito": dict(c=(44, 44, 44), r=.5, me=.45, g=.6, s=.7, ba=0., fi=(126, 122, 114)),
    "goma": dict(c=(30, 29, 28), r=.86, me=0., g=.25, s=.8, ba=.3, fi=(68, 64, 60)),
    "guante": dict(c=(90, 54, 34), c2=(72, 43, 28), cm=.8, cu=.5, cb=.15, r=.66, me=0., g=.4, s=.9, ba=.05, fi=(148, 102, 70)),
    "tez": dict(c=(186, 136, 110), r=.5, me=0., g=0., s=.35, ba=0.),
    "pelo": dict(c=(84, 46, 26), r=.92, me=0., g=.15, s=.7, ba=0., fi=(128, 80, 50)), "cano": dict(c=(116, 108, 98), r=.92, me=0., g=.15, s=.7, ba=0.),
    "visor": dict(c=(24, 30, 36), r=.06, me=.55, g=0., s=0., ba=0.), "vidrio": dict(c=(20, 30, 38), r=.07, me=.4, g=0., s=0., ba=0.), "celeste": dict(c=(70, 132, 160), r=.08, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 196, 110), r=.2, g=0., s=0., ba=0., em=1.), "brasa": dict(c=(255, 122, 36), r=.4, g=0., s=0., ba=0., em=.8),
    "k_blanco": dict(c=(224, 214, 190), r=.8, g=0., s=.6, ba=0., pin=True), "k_rojo": dict(c=(162, 32, 32), r=.8, g=0., s=.6, ba=0., pin=True), "k_negro": dict(c=(24, 22, 21), r=.85, g=0., s=.6, ba=0., pin=True),
    "k_verde": dict(c=(30, 62, 48), c2=(24, 50, 40), cm=.3, cu=.5, cb=.1, r=.9, g=.1, s=.8, ba=.05), "k_azul": dict(c=(26, 40, 62), r=.9, g=0., s=.7, ba=0., pin=True), "k_amarillo": dict(c=(168, 136, 66), r=.9, g=0., s=.7, ba=0., pin=True),
    "negro": dict(c=(12, 12, 12), r=.85, g=0., s=0., ba=0.),
}
MATS["marca"] = dict(MATS["k_blanco"]); MATS["insignia"] = dict(MATS["k_blanco"])


# -- paños y emblemas ------------------------------------------------------------------------------------------
def tiras(o, q, U, V_, m, w, d, su=1, sv=1):
    """Rayas pintadas sobre q(u, v, d): U las verticales, V_ las horizontales; w el ancho (u, v); su, sv en cuántos tramos doblan."""
    R = lambda a, b, c, e: o.malla([q(a, c, d), q(b, c, d), q(b, e, d), q(a, e, d)], [(0, 1, 2, 3)], m)
    for u in U: [R(u - w[0] / 2, u + w[0] / 2, i / sv, (i + 1) / sv) for i in range(sv)]
    for v in V_: [R(i / su, (i + 1) / su, v - w[1] / 2, v + w[1] / 2) for i in range(su)]


def tartan(o, q, nu, nv, d=.0004, su=1, sv=1, k=.0002):
    """El cuadro escocés: azul ancho sobre verde, filetes colorado y amarillo."""
    U, W = [(i + .5) / nu for i in range(nu)], [(i + .5) / nv for i in range(nv)]; tiras(o, q, U, [], "k_azul", (.42 / nu, 0), d, su, sv); tiras(o, q, [], W, "k_azul", (0, .42 / nv), d + k, su, sv)
    tiras(o, q, U, W, "k_rojo", (.1 / nu, .1 / nv), d + 2 * k, su, sv); tiras(o, q, [i / nu for i in range(1, nu)], [i / nv for i in range(1, nv)], "k_amarillo", (.06 / nu, .06 / nv), d + 3 * k, su, sv)


def engranaje(o, q, d=0., k=.0004, m="k_blanco", fondo="k_rojo", n=12, fabrica=None):
    """La rueda dentada con la fábrica adentro. q(x, y, d): el círculo unidad llevado a la superficie."""
    f = fabrica or m; p = lambda r, a, h: q(r * math.cos(a), r * math.sin(a), d + k * h); c = 2 * math.pi / n
    if fondo: o.malla([p(1.14, 2 * math.pi * i / 24, 0) for i in range(24)], [tuple(range(24))], fondo)
    for i in range(n * 2): a, b = c * i / 2, c * (i + 1) / 2; o.malla([p(.66, a, 1), p(.84, a, 1), p(.84, b, 1), p(.66, b, 1)], [(0, 1, 2, 3)], m)
    for i in range(n): a = c * i; o.malla([p(.82, a - c * .3, 1), p(1.02, a - c * .22, 1), p(1.02, a + c * .22, 1), p(.82, a + c * .3, 1)], [(0, 1, 2, 3)], m)
    P = lambda L, h=1: o.malla([q(x, y, d + k * h) for x, y in L], [tuple(range(len(L)))], f); P([(-.5, -.4), (.5, -.4), (.5, -.1), (-.5, -.1)]); P([(-.48, -.12), (-.32, -.12), (-.35, .32), (-.45, .32)]); [P([(-.28 + i * .26, -.12), (-.02 + i * .26, -.12), (-.02 + i * .26, .12)]) for i in range(3)]
    [P([(x + r * math.cos(2 * math.pi * i / 9), y + r * math.sin(2 * math.pi * i / 9)) for i in range(9)]) for x, y, r in ((-.32, .42, .085), (-.16, .46, .11), (.04, .48, .09))]


def remaches(o, P, N, m="laton", r=.0042, h=.0026): [o.bulon(p, n, m, r, h) for p, n in zip(P, N)]
def reloj(o, c, r, eje="y", s=1, m="laton"):
    """Manómetro: aro de latón, esfera blanca y aguja."""
    x, y, z = c; torno(o, c, [(r * .8, -s * r * .3), (r * 1.1, -s * r * .1), (r * 1.1, s * r * .22), (r * .88, s * r * .3)], m, eje, 22); e = V([0, s, 0]) if eje == "y" else V([s, 0, 0]); u = V([-s, 0, 0]) if eje == "y" else V([0, s, 0]); Q = disco(V(c) + e * r * .2, u, (0, 0, 1), r * .92)
    o.malla([Q(math.cos(a), math.sin(a), 0) for a in np.linspace(0, 2 * math.pi, 19)[:-1]], [tuple(range(18))], "k_blanco"); [o.malla([Q(math.cos(a - .05) * .72, math.sin(a - .05) * .72, .0005), Q(math.cos(a - .05) * .92, math.sin(a - .05) * .92, .0005), Q(math.cos(a + .05) * .92, math.sin(a + .05) * .92, .0005), Q(math.cos(a + .05) * .72, math.sin(a + .05) * .72, .0005)], [(0, 1, 2, 3)], "k_rojo" if a < .3 else "k_negro") for a in np.linspace(-.6, math.pi + .6, 8)]
    o.malla([Q(-.08, -.1, .0009), Q(.1, -.04, .0009), Q(.5, .55, .0009)], [(0, 1, 2)], "k_negro")


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.07, 1.13, 1.2, 1.25, 1.31, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .002, a + .003, b + .005) for z, x, y, a, b in PETO]
def ropa(o): C.tela(o, "pantalon", "tweed", "pantalon")


def torso(o):
    o.en("pecho", "chest"); P = PETO
    # camisa, chaleco con botones y la cadena del reloj
    cascara(o, P[4:], "camisa", 66, 114, .003, 10, 2.5, labio=.001); [cascara(o, tramo(P, 1.075, 1.13, 1.2, 1.26, 1.3), "chaleco", *sorted((90 - s * .4, 90 - s * 42)), .0062, 12, 2.5, labio=.002) for s in (1, -1)]
    for s in (1, -1): lienzo(o, lambda u, v, d, s=s: punto(P, 1.29 + .135 * v, 90 - s * (2 + 14 * v + (30 - 6 * v) * (1 - u if s > 0 else u)), .0045 + d, 2.5), "chaleco", 5, 5, .004)
    for i in range(5): o.bulon(punto(P, 1.09 + i * .046, 91.5, .0066, 2.5), (0, 1, 0), "laton", .0056, .0032)
    K = suave([punto(P, 1.182, 90, .011, 2.5), punto(P, 1.15, 100, .012, 2.5), punto(P, 1.148, 112, .012, 2.5), punto(P, 1.178, 122, .012, 2.5)], 5); o.tubo(K, .0019, "laton", 5); [o.cil(p, .0036, .0024, "laton", "y", 8) for p in K[1::2]]; cascara(o, tramo(P, 1.172, 1.182), "correa", 113, 129, .0085, 5, 2.5, labio=.001)
    # saco: espalda y dos hojas abiertas, solapas, cuadros
    J = [(z, x, y, a + .002, b + .003) for z, x, y, a, b in P]; cascara(o, J, "tweed", 124, 416, .0095, 40, 2.5, labio=.003); q = lambda u, v, d: punto(J, 1.075 + .365 * v, 126 + 288 * u, .0097 + d, 2.5)
    tiras(o, q, [(i + .5) / 13 for i in range(13)], [(i + .5) / 5 for i in range(5)], "t_claro", (.0055, .0085), .0002, 30, 7); tiras(o, q, [i / 13 for i in range(1, 13)], [i / 5 for i in range(1, 5)], "t_rojo", (.003, .0045), .0002, 30, 7)
    for s in (1, -1):
        W = lambda v: 4 + 15 * v ** .8 if v < .82 else 4 + 15 * .82 ** .8 - 26 * (v - .82); lienzo(o, lambda u, v, d, s=s: punto(J, 1.2 + .235 * v, 90 - s * (34 - 6 * v + W(v) * (u if s > 0 else 1 - u)), .0135 + d, 2.5), "tweed2", 3, 9, .006)
        ribete(o, J, 1.074, *sorted((90 - s * 36, 90 - s * 180)), .0034, "tweed2", .007, 2.5, 20); o.tubo([punto(J, z, 90 - s * 35, .008, 2.5) for z in (1.075, 1.12, 1.16, 1.2)], .003, "tweed2", 5); bolsillo(o, punto(J, 1.14, 90 - s * 58, .009, 2.5), (.056, .02, .062), "tweed", -s * 58, "laton")
    # bandolera de cuero con cartuchos, del hombro derecho a la cadera izquierda
    n = V([.66, .75]); w = .046
    def banda(z0, z1, g0, g1, k):
        f = lambda u, v, d: punto(J, z0 + (z1 - z0) * u + n[1] * w * (v - .5), g0 + (g1 - g0) * u + k * math.degrees(n[0] * w * (v - .5) / .155), .021 - .004 * abs(2 * u - 1) ** 2 + d, 2.5); H = lienzo(o, lambda u, v, d: f(v, u, d), "cuero2", 2, 16, .005); return lambda u, v, d: H(v, u, d)
    F = banda(1.43, 1.13, 48, 150, 1); banda(1.13, 1.43, 208, 312, -1); H = suave([punto(J, 1.43, 46, .018, 2.5), (.118, .088, 1.487), (.12, .02, 1.503), (.112, -.06, 1.488), punto(J, 1.43, 314, .018, 2.5)], 5); o.tubo(H, .0125, "cuero2", 6)
    for i in range(12): u = .07 + i * .073; a, b = V(F(u, .12, .0045)), V(F(u, .8, .0045)); o.tubo([a, a + (b - a) * .72], .0062, "laton", 8); o.tubo([a + (b - a) * .72, b, b + (b - a) * .1], .0042, "cobre", 7); o.tubo([F(u - .031, .5, .002), a + (b - a) * .5 + V([0, .0068, 0]), F(u + .031, .5, .002)], .0024, "correa", 4)
    q = V(punto(J, 1.385, 68, .0225, 2.5)); torno(o, q, [(.0245, -.006), (.026, -.001), (.0235, .002), (.0005, .0026)], "laton", "y", 26); engranaje(o, disco(q + V([.0, .0032, 0]), (-1, 0, .0), (0, 0, 1), .0195), 0., .0004, "laton", "k_rojo", 12, "k_blanco")
    o.en("pecho_l", "chest"); c = punto(J, 1.335, 128, .012, 2.5); o.mover(mat(rot("z", 36), c)); o.caja((0, .012, 0), (.052, .026, .07), "cuero", b=.007); reloj(o, (0, .028, .012), .0185); o.caja((0, .0265, -.022), (.03, .004, .012), "laton", b=.002); o.tubo(suave([(.018, .012, .034), (.026, .008, .07), (.02, -.02, .1)], 4), .0034, "cobre", 6); o.volver()
    # pañuelo colorado con nudo y la punta sobre la espalda
    o.en("cuello", "chest"); trapo(o, [(1.442, 0, .0, .124, .104), (1.462, 0, .002, .12, .106), (1.488, 0, .004, .1, .096), (1.514, 0, .006, .08, .083), (1.544, 0, .004, .066, .068)], "rojo", 30, 2.2, .009, [(1.47, .006, .03), (1.515, .005, .025)]); piel(o, [(1.446, .0, .106, .008, .008), (1.458, 0, .11, .017, .014), (1.472, 0, .106, .008, .008)], "rojo", 14, 2.2)
    for s in (1, -1): G = lambda u, v, d, s=s: V([s * (.004 + (.03 + .014 * (u if s > 0 else 1 - u)) * (1 - v) * 1.1) + (.5 - u) * -.028 * (1.2 - v), .124 - .012 * (1 - v) + .004 * math.sin(v * 6) + d, 1.455 - .075 * (1 - v)]); lienzo(o, lambda u, v, d, G=G: G(1 - u, v, d), "rojo", 3, 5, .004)
    lienzo(o, lambda u, v, d: punto(J, 1.462 - .13 * (1 - v), 270 + (u - .5) * 92 * (.12 + .88 * v), .0135 + .006 * v + d, 2.5), "rojo", 8, 6, .004)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "cuero2", .009); q = V((0, .1255, 1.031)); o.caja(q, (.062, .012, .052), "laton", b=.006); engranaje(o, disco(q + V([0, .0063, 0]), (-1, 0, 0), (0, 0, 1), .021), 0., .0004, "k_blanco", "k_rojo"); remaches(o, [punto(B, 1.031, g, .009, 2.5) for g in range(40, 141, 20) if g not in (80, 100)], [normal(g) for g in range(40, 141, 20) if g not in (80, 100)])
    for g in (146, 164, 32): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .992), (.046, .034, .076), "cuero", g - 90, "laton")
    bolsillo(o, (.036, -.112, .99), (.1, .05, .09), "lona", 180, "laton"); o.cil((-.075, -.135, .985), .036, .1, "chapa", "z", 20, b=.01); tor(o, (-.075, -.135, 1.01), .0365, .0026, "laton", "z", 20, 6); o.cil((-.075, -.135, 1.042), .013, .02, "laton", "z", 12, b=.003)
    # llave inglesa colgada
    o.mover(mat(rot("y", 8), (.156, .034, .94))); prisma(o, [(-.008, .06), (.008, .06), (.01, -.09), (-.01, -.09)], .008, "acero", .002); prisma(o, [(-.02, -.085), (-.006, -.105), (-.008, -.128), (-.022, -.14), (-.034, -.118), (-.03, -.094)], .012, "acero", .003); prisma(o, [(.02, -.085), (.004, -.1), (.012, -.128), (.03, -.138), (.034, -.112)], .012, "acero", .003); tor(o, (0, 0, .072), .012, .0034, "acero", "x", 14, 6); o.volver()


def faldones(o):
    """Delantal de herrero partido al medio, con remaches, y los faldones del saco atrás: van sobre los huesos del capote."""
    F = [(z, x, y, a + .008, b + .012) for z, x, y, a, b in FALDA]
    o.en("faldon_a", "faR~"); G = lambda u, v, d: punto(F, .625 + .385 * v, 30 + 57 * u - 5 * (1 - v) * (u - .5), .002 * math.sin(v * 6 + u * 3) + d, 2.5); H = lienzo(o, G, "cuero", 6, 9, .005)
    o.tubo([G(u, .0, 0) for u in np.linspace(0, 1, 9)] + [G(1, v, 0) for v in np.linspace(.08, 1, 8)], .0042, "correa", 6); o.tubo([G(0, v, 0) for v in np.linspace(0, 1, 9)], .0042, "correa", 6); [o.bulon(H(u, v, 0), normal(30 + 57 * u), "laton", .0046, .0028) for u, v in [(.07, .08 + .17 * i) for i in range(6)] + [(.93, .08 + .17 * i) for i in range(6)] + [(.07 + .172 * i, .05) for i in range(1, 5)]]
    K = lienzo(o, lambda u, v, d: H(.24 + .5 * u, .36 + .3 * v, .003 + d), "cuero2", 4, 3, .004); [o.bulon(K(u, v, 0), normal(58), "laton", .0036, .002) for u in (.06, .94) for v in (.08, .92)]; o.tubo([K(.3, .7, .005), K(.3, 1.35, .006)], .0052, "madera", 8); o.tubo([K(.62, .7, .005), K(.62, 1.22, .006)], .0042, "acero", 8)
    o.en("faldon_p", "fpR~"); K = lambda u, v, d: punto(F, .79 + .235 * v, 275 + 78 * u, .002 * math.sin(u * 9) + d, 2.5); H = lienzo(o, K, "tweed", 8, 5); tiras(o, H, [.2, .5, .8], [.3, .7], "t_claro", (.02, .014), .0002, 8, 5); tiras(o, H, [.35, .65], [.5], "t_rojo", (.011, .008), .0002, 8, 5); o.tubo([K(u, 0, 0) for u in np.linspace(0, 1, 9)], .0032, "tweed2", 5)


def pierna(o):
    x = .1; o.en("muslo", "thR"); bolsillo(o, (.184, .0, .735), (.1, .026, .115), "pantalon", -90, "laton"); [cascara(o, tramo(MUSLO, z - .007, z + .007), "correa", 0, 359.9, .0045, 26, 2.4) for z in (.645,)]
    q = lambda u, v, d: punto(MUSLO, .655 + .19 * v, 20 + 320 * u, .003 + d, 2.4); lienzo(o, q, "pantalon", 22, 5, .003); tiras(o, q, [(i + .5) / 9 for i in range(9)], [.2, .6], "p_claro", (.007, .014), .0018, 22, 5)
    # rodillera de chapa remachada sobre cuero
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, "cuero2", 18, 162, .009, 16, 2.4, labio=.003); L = [(z, a, b, c + .008, d + .009) for z, a, b, c, d in R]
    for z0, z1, w in ((.462, .5, 46), (.496, .55, 58), (.546, .584, 46)): cascara(o, [corte(L, z0), corte(L, (z0 + z1) / 2), corte(L, z1)], "chapa", 90 - w, 90 + w, .006 if w < 50 else .009, 12, 2.4, labio=.002)
    ribete(o, L, .498, 33, 147, .0028, "laton", .0085, 2.4, 14); ribete(o, L, .548, 33, 147, .0028, "laton", .0085, 2.4, 14); [o.bulon(punto(L, z, g, .0088 if z == .523 else .006, 2.4), normal(g), "laton", .0046, .003) for z, G in ((.523, (40, 65, 90, 115, 140)), (.476, (52, 128)), (.57, (52, 128))) for g in G]
    for z in (.47, .572): cascara(o, tramo(R, z - .007, z + .007), "correa", 150, 390, .004, 18, 2.3)
    # vendas en espiral
    S = CANILLA; cascara(o, tramo(S, .23, .3, .37, .428), "venda", 0, 359.9, .0045, 26, 2.4, labio=.002)
    for i in range(8): z = .25 + i * .0225; A = np.linspace(0, 360, 23); o.malla([p for a in A for p in (punto(S, z - .012 + .009 * math.sin(math.radians(a) + .7), a, .0092, 2.4), punto(S, z + .0125 + .009 * math.sin(math.radians(a) + .7), a, .0052, 2.4))], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(22)], "venda")
    cascara(o, tramo(S, .418, .434), "rojo", 0, 359.9, .0085, 26, 2.4, labio=.002); o.tubo([punto(S, .426, 8, .009, 2.4), punto(S, .39, 4, .012, 2.4), punto(S, .37, 6, .011, 2.4)], .005, "rojo", 6)
    C.bota(o, "cuero", "goma", "acero", "cuero2", "correa", "laton"); [o.tubo([(x - .024, .046 + i * .02, .098 - i * .014), (x, .05 + i * .02, .106 - i * .0135), (x + .024, .046 + i * .02, .098 - i * .014)], .0024, "k_rojo", 5) for i in range(5)]


def brazo(o):
    x = .2; H = HOMBRO; o.en("hombro", "uaR")
    # hombrera de tres chapas remachadas
    for z0, z1, d, g in ((1.352, 1.388, .009, 86), (1.38, 1.42, .0125, 92), (1.412, 1.462, .0155, 98)): L = [(z, a, b, c + d, e + d) for z, a, b, c, e in tramo(H, z0, (z0 + z1) / 2, z1)]; cascara(o, L, "chapa", -g, g, .006, 20, 2.4, labio=.0025); ribete(o, L, z0 + .002, -g, g, .0026, "laton", .005, 2.4, 18); [o.bulon(punto(L, z0 + .014, a, .006, 2.4), normal(a), "laton", .0044, .003) for a in (-72, -36, 0, 36, 72)]
    T = [(z, a, b, c + .017, d + .017) for z, a, b, c, d in tramo(H, 1.45, 1.476, 1.494)] + [(1.512, x - .05, 0, .014, .02)]; piel(o, T, "chapa", 26, 2.4); cascara(o, tramo(H, 1.4, 1.42), "correa", 98, 262, .005, 14, 2.4)
    # brazal colorado con el engranaje
    B = [(z, a, b, c + .004, d + .004) for z, a, b, c, d in tramo(H, 1.292, 1.32, 1.348)]; cascara(o, B, "rojo", 0, 359.9, .005, 30, 2.4, labio=.002); engranaje(o, lambda u, v, d: punto(B, 1.32 + v * .0215, u * 18, .0053 + d, 2.4), 0., .0004, "k_blanco", None)
    q = lambda u, v, d: punto([(1.17, x, 0, .052, .057), (1.2, x, 0, .053, .058), (1.29, x + .002, 0, .058, .066)], 1.175 + .115 * v, 360 * u, .0035 + d, 2.3); lienzo(o, q, "tweed", 26, 4, .003); tiras(o, q, [(i + .5) / 8 for i in range(8)], [.3, .8], "t_claro", (.008, .02), .0018, 26, 4); tiras(o, q, [i / 8 for i in range(8)], [.55], "t_rojo", (.0045, .011), .0018, 26, 4)
    # guantelete de soldador, con remaches y hebillas
    o.en("codo", "laR"); A = CODO; cascara(o, [(z, a, b, c + .001 + .016 * max(0, z - .98) , d + .001 + .016 * max(0, z - .98)) for z, a, b, c, d in tramo(A, .915, .96, 1.0, 1.04, 1.08)], "cuero", 0, 359.9, .0068, 26, 2.4, labio=.003); L = [(z, a, b, c + .007, d + .007) for z, a, b, c, d in tramo(A, .94, .98, 1.02, 1.055)]; cascara(o, L, "chapa", -48, 48, .005, 14, 2.4, labio=.002); [o.bulon(punto(L, z, g, .005, 2.4), normal(g), "laton", .0042, .003) for z in (.95, .9975, 1.045) for g in (-38, 0, 38)]
    for z in (.952, 1.04): cascara(o, tramo(A, z - .006, z + .006), "correa", 50, 310, .0098, 20, 2.4); p = V(punto(A, z, 90, .0115, 2.4)); o.caja(p, (.018, .004, .017), "laton", b=.0015)
    torno(o, (x, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.0005, -.024)], "cuero2", "y", 18); ribete(o, [(1.1, x, 0, .047, .051), (1.14, x, 0, .047, .05)], 1.1, 0, 359, .0046, "tweed2", .001, 2.3, 22); C.mano(o, "guante", "cuero2", "cuero")


def unicos(o):
    """Martillo de Ned al muslo izquierdo, pistolera a la derecha."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.214, .012, .69))); o.caja((0, 0, 0), (.036, .07, .14), "cuero", b=.01); o.caja((.004, -.004, .08), (.026, .05, .04), "madera", b=.007); o.caja((.002, .0, .045), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .047), (1, 0, 0), "laton", .006, .003); o.volver()
    o.en("martillo", "thL"); o.mover(mat(rot("x", -7), (-.202, .008, .72))); o.cil((0, 0, -.03), .0115, .25, "madera", "z", 12, b=.003); o.cil((0, 0, -.15), .0135, .03, "cuero2", "z", 12, b=.003); octo(o, [(-.055, .112, .017, .02), (-.045, .112, .021, .024), (.03, .112, .021, .024), (.04, .112, .017, .019), (.052, .112, .017, .019), (.056, .112, .021, .023), (.074, .112, .021, .023)], "hierro", .26); tor(o, (0, 0, .07), .0165, .0045, "correa", "z", 16, 6); o.caja((.012, 0, .05), (.02, .05, .05), "cuero", b=.005); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
PELO = [(-.01, 0, -.03, .064, .072), (.03, 0, -.026, .07, .08), (.075, 0, -.018, .083, .096), (.112, 0, -.006, .087, .105)]
CASCO = [(.1, 0, -.004, .098, .118), (.13, 0, -.006, .0985, .1185), (.165, 0, -.01, .092, .11), (.198, 0, -.014, .074, .089), (.219, 0, -.016, .046, .056), (.228, 0, -.016, .014, .018)]
def barbijo(o, y=.012): [o.tubo(suave([(s * .092, y, .1), (s * .084, .034, .02), (s * .046, .07, -.032), (0, .08, -.038)], 4), .0048, "correa", 6) for s in (1, -1)]


def bigote(o, m="pelo", w=.03):
    for s in (1, -1): o.tubo(suave([(0, .1115, .052), (s * w * .5, .1095, .05), (s * w, .1, .044), (s * w * 1.25, .094, .047)], 4), .0052, m, 7)


def plato(o, m="chapa", ala=.066):
    """Casco de plato: copa baja y ala ancha apenas caída."""
    piel(o, CASCO, m, 38, 2.1); F = lambda u, v, d: (lambda a: V([math.cos(a) * (.095 + ala * v), -.004 + math.sin(a) * (.115 + ala * v), .106 - .02 * v * v - .012 * v * abs(math.cos(a)) + .004 * (1 - v) - d]))(2 * math.pi * u)
    lienzo(o, F, m, 44, 5, .0045); o.tubo([F(u, 1., 0) for u in np.linspace(0, 1, 49)], .0036, "hierro", 6); ribete(o, CASCO, .112, 0, 360, .0044, "correa", .001, 2.1, 38); return F


def cab_asalto(o):
    """Casco de plato con el engranaje pintado al frente y bigote."""
    cara(o); piel(o, PELO, "pelo", 26, 2.1); plato(o); engranaje(o, lambda x, y, d: punto(CASCO, .152 + y * .031, 90 + x * 19, .0007 + d, 2.1), 0., .0005, "k_blanco", "k_rojo"); o.bulon((0, -.016, .228), (0, 0, 1), "laton", .009, .005); [o.bulon(punto(CASCO, .124, g, .001, 2.1), normal(g), "hierro", .0048, .003) for g in (0, 60, 120, 180, 240, 300)]; barbijo(o); bigote(o)
    B = tramo(CASCO, .116, .13); [cascara(o, B, "k_blanco", g, g + 9, .0014, 3, 2.1, labio=.0004) for g in (160, 178, 196)]      # tres guerras contadas


def cab_antitanque(o):
    """Montañés: boina escocesa con pompón, faja a cuadros, insignia de latón y barba colorada."""
    cara(o); piel(o, PELO, "pelo", 26, 2.1); B = [(.096, 0, -.004, .09, .108), (.126, 0, -.006, .093, .112)]; piel(o, [(.096, 0, -.004, .089, .107), (.13, 0, -.006, .092, .111)], "k_verde", 36, 2.1)
    for i in range(22):
        for j in range(2): cascara(o, tramo(B, .098 + j * .013, .111 + j * .013), ("k_blanco", "k_rojo")[(i + j) % 2], i * 360 / 22, (i + 1) * 360 / 22, .0016, 2, 2.1, labio=.0002)
    S = [(.122, 0, -.006, .092, .111), (.134, .004, -.008, .125, .142), (.148, .01, -.01, .148, .163), (.164, .014, -.012, .15, .165), (.178, .016, -.014, .134, .148), (.188, .016, -.014, .095, .105), (.193, .016, -.014, .04, .045), (.194, .016, -.014, .01, .012)]
    o.mover(mat(rot("y", 9) @ rot("x", 4), (.0, .0, -.0))); piel(o, S, "tweed", 40, 2.05); tiras(o, lambda u, v, d: punto(S, .137 + .045 * v, 360 * u, .0008 + d, 2.05), [(i + .5) / 14 for i in range(14)], [.55], "t_claro", (.004, .05), 0., 40, 4); tiras(o, lambda u, v, d: punto(S, .137 + .045 * v, 360 * u, .0008 + d, 2.05), [i / 14 for i in range(14)], [], "t_rojo", (.0025, .03), 0., 40, 4)
    for i in range(16): a = i * 2.4; r = .012 * math.sqrt(i / 16); o.torno((.016 + math.cos(a) * r, -.014 + math.sin(a) * r, .199 + .008 * (1 - i / 16)), [(.0005, -.007), (.0062, -.003), (.0062, .003), (.0005, .007)], "rojo", "z", 7, tapas=False)
    o.volver(); c = V((-.092, .042, .115)); o.mover(mat(rot("z", 62), c)); torno(o, (0, .002, .012), [(.019, -.004), (.02, .001), (.0005, .0024)], "laton", "y", 22); engranaje(o, disco((0, .005, .012), (-1, 0, 0), (0, 0, 1), .0155), 0., .0003, "k_blanco", "k_rojo"); o.volver()
    J = [corte(CRANEO, z) for z in (-.036, -.018, .004, .024, .044)]; cascara(o, [(z, x, y + .004, a, b) for z, x, y, a, b in J[:4]], "pelo", 18, 162, .0075, 26, 2.2, labio=.004); [cascara(o, J[2:], "pelo", *sorted((90 - s * 36, 90 - s * 80)), .005, 10, 2.2, labio=.003) for s in (1, -1)]; bigote(o); piel(o, [(-.066, 0, .078, .01, .008), (-.05, 0, .076, .03, .02), (-.03, 0, .07, .04, .03), (-.01, 0, .066, .03, .026)], "pelo", 16, 2.2)
    [tor(o, (s * .0875, .004, .034), .009, .0022, "laton", "x", 14, 6) for s in (1,)]


def cab_apoyo(o):
    """Fogonero: casco de latón con antiparras y careta de cuero con filtro."""
    cara(o); piel(o, PELO, "cuero2", 26, 2.1); H = [(.086, 0, -.006, .096, .115), (.12, 0, -.006, .0985, .118), (.16, 0, -.01, .093, .111), (.196, 0, -.014, .074, .089), (.218, 0, -.016, .046, .056), (.228, 0, -.016, .014, .018)]; piel(o, H, "laton", 36, 2.1); cascara(o, [(.04, 0, -.012, .092, .112), (.088, 0, -.008, .096, .116)], "cuero", 150, 390, .005, 26, 2.1)
    ribete(o, H, .09, 0, 360, .0062, "cobre", .001, 2.1, 38); [o.tubo([punto(H, z, g, .001, 2.1) for z in (.096, .13, .16, .196, .218, .227)], .0038, "cobre", 6) for g in (0, 60, 120, 180, 240, 300)]; [o.bulon(punto(H, z, g, .001, 2.1), normal(g), "laton", .0042, .003) for g in range(15, 360, 30) for z in (.104,)]; o.cil((0, -.016, .23), .014, .012, "cobre", "z", 16, b=.003)
    antiojos(o, None, "celeste", "laton", .078, .028); M = [(-.03, 0, .024, .05, .062), (-.005, 0, .03, .058, .07), (.02, 0, .03, .062, .076), (.046, 0, .03, .062, .076), (.058, 0, .032, .05, .072)]; piel(o, M, "cuero", 26, 2.3); ribete(o, M, .05, 20, 160, .003, "correa", .001, 2.3, 16)
    torno(o, (0, .1, .012), [(.02, -.01), (.026, .0), (.027, .012), (.022, .016), (.022, .03), (.029, .032), (.029, .052), (.024, .056), (.0005, .056)], "hierro", "y", 24); tor(o, (0, .1425, .012), .0292, .0022, "laton", "y", 24, 6); [o.caja((math.cos(a) * .014, .1565, .012 + math.sin(a) * .014), (.005, .002, .005), "negro") for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
    for s in (1, -1): o.tubo(suave([(s * .046, .088, .022), (s * .08, .05, .04), (s * .094, .0, .05), (s * .08, -.06, .05)], 4), .0055, "correa", 6); torno(o, (s * .052, .078, .0), [(.013, 0), (.015, s * .004), (.013, s * .012), (.0005, s * .013)], "laton", "x", 16)
    barbijo(o, -.006)
    # lámpara de minero al frente
    torno(o, (0, .108, .142), [(.013, -.004), (.02, .004), (.024, .018), (.0245, .024), (.021, .024), (.012, .01)], "laton", "y", 22); torno(o, (0, .108, .142), [(.0205, .021), (.012, .0245), (.0005, .0255)], "luz", "y", 20)


def cab_tirador(o):
    """La gorra del uniforme: tweed en gajos, visera de cuero y el engranaje de latón; un ocular de relojero en el ojo derecho."""
    cara(o); piel(o, PELO, "cano", 26, 2.1); B = [(.092, 0, -.004, .09, .108), (.118, 0, -.004, .093, .112)]; piel(o, [(.092, 0, -.004, .09, .108), (.122, 0, -.004, .093, .112)], "tweed2", 36, 2.1); [ribete(o, B, z, 0, 360, .0026, "tweed2", .001, 2.1, 34) for z in (.094, .117)]; [o.bulon(punto(B, .105, g, .001, 2.1), normal(g), "laton", .0072, .004) for g in (28, 152)]
    S = [(.118, 0, -.004, .094, .113), (.13, 0, -.006, .116, .13), (.146, 0, -.012, .13, .142), (.166, 0, -.016, .13, .14), (.186, 0, -.022, .114, .122), (.2, 0, -.028, .082, .088), (.206, 0, -.03, .036, .04), (.207, 0, -.03, .008, .01)]; piel(o, S, "tweed", 44, 2.1); q = lambda u, v, d: punto(S, .124 + .074 * v, 360 * u, .0007 + d, 2.1); tiras(o, q, [(i + .5) / 16 for i in range(16)], [.3, .72], "t_claro", (.0035, .022), 0., 44, 6); tiras(o, q, [i / 16 for i in range(16)], [.52], "t_rojo", (.0022, .013), 0., 44, 6)
    for g in range(0, 360, 45): o.tubo([punto(S, z, g + 22, .0004, 2.1) for z in (.122, .134, .15, .17, .188, .2, .2055)], .0022, "tweed2", 5)
    o.bulon((0, -.03, .207), (0, 0, 1), "tweed2", .01, .006); vis = lambda u, v, d: (lambda a: V([math.cos(a) * (.09 + .012 * v), -.004 + math.sin(a) * (.108 + .062 * v * math.sin(a) ** .8), .1 - .024 * v * math.sin(a) - .012 * v * abs(math.cos(a)) - d]))(math.radians(22 + 136 * u)); lienzo(o, vis, "cuero2", 20, 5, .0055); [o.tubo([vis(u, v, -.0032) for u in np.linspace(.04, .96, 17)], r, m, 5) for v, r, m in ((1., .0034, "correa"), (.8, .0011, "venda"), (.68, .0011, "venda"))]
    p = punto(S, .148, 90, .0, 2.1); o.mover(mat(rot("x", 8), (0, p[1] + .002, .15))); torno(o, (0, 0, 0), [(.0275, -.008), (.029, -.002), (.027, .001), (.0005, .0016)], "laton", "y", 28); engranaje(o, disco((0, .0022, 0), (-1, 0, 0), (0, 0, 1), .0235), 0., .0005, "laton", "k_negro", 12, "laton"); o.volver()
    [cascara(o, [corte(CRANEO, z) for z in (.012, .03, .05, .075)], "cano", *sorted((90 - s * 58, 90 - s * 88)), .0045, 8, 2.2, labio=.003) for s in (1, -1)]; bigote(o, "cano", .034)
    cascara(o, [(.08, 0, .0, .0835, .1), (.09, 0, -.002, .0855, .103)], "correa", 0, 359.9, .003, 30, 2.1); torno(o, (.034, .106, .078), [(.018, -.012), (.021, .002), (.021, .016), (.0175, .018), (.0175, .03), (.0195, .032), (.0195, .038), (.0155, .038)], "laton", "y", 22); torno(o, (.034, .14, .078), [(.016, 0), (.009, .003), (.0005, .004)], "celeste", "y", 18); tor(o, (.034, .126, .078), .0178, .0016, "k_rojo", "y", 20, 6)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def mochila(o, W=.115, h0=-.17, h1=.1, p=.055, m="lona"):
    S = [(h0, 0, -p - .006, W * .9, p * .82), (h0 + .02, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .86, p * .78)]; piel(o, S, m, 26, 3.8); return S


def rollo(o, c, L, r):
    """Manta escocesa enrollada."""
    x, y, z = c; o.cil(c, r, L, "k_verde", "x", 26, b=.006); tartan(o, lambda u, v, d: V([x + (v - .5) * L * .96, y + math.cos(-2 * math.pi * u) * (r + d), z + math.sin(-2 * math.pi * u) * (r + d)]), 5, 5, .0006, 26, 1, .0004)
    for s in (1, -1): tor(o, (x + s * L * .3, y, z), r + .002, .0055, "correa", "x", 24, 6); o.caja((x + s * L * .3, y - r - .004, z), (.018, .008, .022), "laton", b=.002); [tor(o, (x + s * L * .5, y, z), r * k, .003, m, "x", 20, 6) for k, m in ((.8, "k_azul"), (.5, "k_rojo"), (.24, "k_verde"))]


def moc_asalto(o):
    """Mochila de lona con la manta, el jarro de lata y la pala."""
    S = mochila(o, .118, -.18, .07, .056); cascara(o, tramo(S, -.03, .02, .066), "cuero", 188, 352, .008, 20, 3.8); [o.caja((s * .055, -.122, -.06), (.022, .008, .22), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .055, -.13, -.04), (.03, .006, .02), "laton", b=.002) for s in (1, -1)]; rollo(o, (0, -.064, .118), .3, .046)
    engranaje(o, disco((0, -.1245, -.105), (1, 0, 0), (0, 0, 1), .03), 0., .0006); torno(o, (.148, -.07, -.12), [(.0005, 0), (.03, .002), (.032, .06), (.034, .064), (.028, .064), (.026, .01)], "acero", "z", 20); o.tubo(suave([(.178, -.07, -.105), (.2, -.07, -.095), (.2, -.07, -.07), (.18, -.07, -.066)], 4), .0036, "acero", 6)
    o.mover(mat(rot("y", -10), (-.13, -.1, -.03))); o.cil((0, 0, .07), .0105, .34, "madera", "z", 12); o.caja((0, 0, .25), (.075, .016, .018), "madera", b=.006); prisma(o, [(-.004, -.1), (.004, -.1), (.012, -.25), (.003, -.27), (-.006, -.25)], .12, "hierro", .004); o.cil((0, .0, -.1), .015, .05, "hierro", "z", 12, b=.004); o.volver()


def moc_antitanque(o):
    """La gaita al hombro, con los bordones hacia arriba, y dos cohetes al costado."""
    o.caja((0, -.018, -.02), (.2, .034, .28), "cuero2", b=.012); G = [(-.13, .02, -.09, .03, .025), (-.11, .015, -.095, .075, .05), (-.04, .0, -.1, .1, .066), (.04, -.01, -.098, .09, .06), (.1, -.02, -.09, .05, .038), (.115, -.02, -.09, .02, .018)]; piel(o, G, "k_verde", 30, 2.2); tartan(o, lambda u, v, d: punto(G, -.105 + .2 * v, 360 * u, .0012 + d, 2.2), 7, 4, .0, 30, 9, .0005); ribete(o, G, -.112, 0, 360, .004, "rojo", .001, 2.2, 28)
    for i, (x, L, t) in enumerate(((-.05, .5, -10), (-.012, .36, -2), (.026, .34, 6))):
        o.mover(mat(rot("y", t), (x - .012, -.09, .1))); o.torno((0, 0, 0), [(.012, -.02), (.0135, .0), (.0115, .03), (.0115, L * .4), (.0155, L * .44), (.0155, L * .5), (.01, L * .54), (.01, L * .8), (.015, L * .86), (.019, L * .93), (.019, L * .97), (.013, L), (.008, L)], "k_negro", "z", 16); [o.torno((0, 0, L * z), [(.0112, -.007), (r, -.005), (r, .005), (.0112, .007)], m, "z", 16) for z, r, m in ((.06, .0145, "laton"), (.42, .0168, "k_blanco"), (.52, .0162, "laton"), (.9, .0195, "k_blanco"), (.98, .0175, "laton"))]; o.volver()
    o.tubo(suave([(-.05, -.09, .4), (-.028, -.105, .36), (.0, -.09, .33), (.03, -.1, .31), (.056, -.09, .33)], 5), .0032, "rojo", 6); flecos(o, lambda u, v, d: V([.05 + .02 * u, -.092, .33]), 5, .06, "rojo")
    for i, x in enumerate((.128, .172)): o.cil((x, -.066, -.04), .0215, .2, "chapa", "z", 18, b=.004); torno(o, (x, -.066, .06), [(.0205, 0), (.0255, .014), (.0255, .04), (.018, .07), (.008, .09), (.0005, .094)], "laton", "z", 20); o.cil((x, -.066, .03), .0222, .012, "k_rojo", "z", 18, b=.001); [caja(o, (x + math.cos(a) * .022, -.066 + math.sin(a) * .022, -.125), (.02, .003, .04), "chapa", b=.001, r=rot("z", math.degrees(a))) for a in (0, math.pi / 2, math.pi, -math.pi / 2)]
    for z in (-.09, .01): o.caja((.146, -.066, z), (.1, .054, .014), "correa", b=.004)


def moc_apoyo(o):
    """Caldera de cobre a la espalda: manómetro, chimenea y la manguera que enfría el caño."""
    o.caja((0, -.022, -.03), (.2, .04, .3), "cuero2", b=.013); K = (0, -.12, -.03); o.torno(K, [(.0005, -.19), (.05, -.186), (.082, -.17), (.088, -.15), (.088, .13), (.08, .152), (.05, .17), (.0005, .176)], "cobre", "z", 34, tapas=False); [torno(o, (0, -.12, z), [(.086, -.013), (.093, -.012), (.093, .012), (.086, .013)], "laton", "z", 34) for z in (-.17, -.03, .09)]
    [o.bulon((math.cos(a) * .093, -.12 + math.sin(a) * .093, z), (math.cos(a), math.sin(a), 0), "hierro", .0046, .003) for z in (-.17, -.03, .09) for a in np.linspace(math.pi * .95, math.pi * 2.05, 11)]; reloj(o, (.03, -.206, .035), .025, "y", -1); reloj(o, (-.035, -.203, .042), .017, "y", -1)
    o.caja((0, -.208, -.105), (.07, .014, .06), "hierro", b=.005); [o.caja((0, -.2155, -.125 + i * .013), (.052, .002, .007), "brasa", b=.001) for i in range(4)]; o.tubo([(-.036, -.214, -.13), (-.036, -.22, -.105), (-.036, -.214, -.08)], .003, "laton", 6)
    torno(o, (-.045, -.12, .12), [(.024, 0), (.02, .03), (.0175, .05), (.0175, .19), (.0225, .2), (.028, .225), (.026, .232), (.016, .232), (.015, .2)], "hierro", "z", 22); [tor(o, (-.045, -.12, z), r, .003, "laton", "z", 22, 6) for z, r in ((.175, .0185), (.3, .0185), (.347, .0275))]; torno(o, (.045, -.12, .13), [(.014, 0), (.014, .03), (.009, .035), (.009, .055), (.013, .06), (.011, .072), (.0005, .076)], "laton", "z", 16)
    P = suave([(.07, -.13, .08), (.15, -.1, .06), (.2, -.0, -.06), (.2, .12, -.12), (.14, .24, -.08)], 5); o.tubo(P, .0145, "cuero2", 8); [tor(o, p, .015, .0026, "laton", "y", 12, 6) for p in P[2:-1:2]]; [o.tubo(suave([(s * .08, -.1, -.17), (s * .11, -.07, -.1), (s * .105, -.05, .05), (s * .08, -.07, .1)], 4), .006, "cobre", 7) for s in (-1,)]


def moc_tirador(o):
    """Mochila de cuero, paraguas y la lámpara de minero encendida."""
    S = mochila(o, .112, -.18, .08, .058, "cuero"); cascara(o, tramo(S, -.02, .03, .076), "cuero2", 188, 352, .009, 20, 3.8); [o.caja((s * .05, -.126, -.06), (.02, .008, .22), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .05, -.133, -.03), (.028, .006, .018), "laton", b=.002) for s in (1, -1)]; rollo(o, (0, -.064, .124), .27, .04)
    o.mover(mat(rot("y", 9), (.132, -.075, -.02))); o.torno((0, 0, 0), [(.003, -.24), (.006, -.2), (.012, -.18), (.0235, .1), (.021, .14), (.006, .16)], "k_negro", "z", 18); [o.tubo([(math.cos(a) * .0125, math.sin(a) * .0125, -.18), (math.cos(a + .5) * .024, math.sin(a + .5) * .024, .1)], .0022, "grafito", 5) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]; o.cil((0, 0, .02), .0212, .012, "correa", "z", 18); o.tubo(suave([(0, 0, .14), (0, 0, .24), (0, .004, .3), (.0, .03, .325), (0, .056, .305), (0, .058, .28)], 5), .0085, "madera", 9); o.cil((0, 0, .2), .0098, .014, "laton", "z", 12); o.volver()
    c = V((-.148, -.075, -.1)); torno(o, c, [(.0005, -.06), (.03, -.058), (.032, -.03), (.026, -.026)], "laton", "z", 20); o.torno(c, [(.0005, -.026), (.021, -.024), (.021, .024), (.0005, .026)], "luz", "z", 16, tapas=False); [o.tubo([c + V([math.cos(a) * .026, math.sin(a) * .026, -.028]), c + V([math.cos(a) * .026, math.sin(a) * .026, .03])], .0024, "laton", 6) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; torno(o, c, [(.029, .028), (.029, .036), (.02, .06), (.008, .068), (.0005, .069)], "laton", "z", 20); tor(o, c + V([0, 0, .084]), .016, .003, "laton", "y", 18, 6); o.tubo([c + V([0, 0, .1]), c + V([.03, .02, .14])], .004, "correa", 6)


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], "madera", 14, 2.8); piel(o, [(-.112, 0, 0, .017, .0235), (-.1, 0, 0, .0185, .0255)], "laton", 14, 2.8); [o.bulon((s * .017, 0, -.055), (s, 0, 0), "laton", .005, .003) for s in (1, -1)]; o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "laton", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def cuerpo(o, S, m="hierro", placas=(), rem=(), c=.3):
    """Cuerpo facetado: placas = (y0, y1, material) con zunchos de latón; rem = (y0, y1, n) hileras de remaches a los dos lados."""
    octo(o, S, m, c); I = lambda y: tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))
    for y0, y1, q in placas: L = [(y, *I(y)) for y in np.linspace(y0, y1, 3)]; octo(o, [(y, z + .001, a + .003, b + .002) for y, z, a, b in L], q, c); [octo(o, [(y - .004, I(y)[0] + .001, I(y)[1] + .0044, I(y)[2] + .0034), (y + .004, I(y)[0] + .001, I(y)[1] + .0044, I(y)[2] + .0034)], "laton", c) for y in (y0, y1)]
    for y0, y1, n in rem: [o.bulon((s * I(y)[1], y, I(y)[0] + k * I(y)[2] * .3), (s, 0, 0), "laton", .0036, .0024) for y in np.linspace(y0, y1, n) for s in (1, -1) for k in (1, -1)]


def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.55, -.046), (r * 1.55, -.012), (r * 1.95, -.006), (r * 1.95, .02), (r * 2.15, .028), (r * 1.1, .028), (r * .8, .01)], "laton", "y", 18); [o.caja((s * r * 1.5, y - .038 + i * .01, z), (.004, .005, r * 1.4), "negro", b=.001) for i in range(2) for s in (1, -1)]
def catalejo(o, y, z, r=.0145, L=.14): torno(o, (0, y, z), [(r * .85, -L * .62), (r * 1.15, -L * .6), (r * 1.15, -L * .5), (r * .9, -L * .48), (r * .9, L * .1), (r * 1.08, L * .12), (r * 1.08, L * .4), (r * 1.4, L * .44), (r * 1.4, L * .6), (r * 1.15, L * .61), (r * 1.1, L * .5)], "laton", "y", 22); torno(o, (0, y, z), [(r * 1.15, L * .57), (.0005, L * .58)], "vidrio", "y", 18); [o.cil((0, y + q * L, z), r * .96, .02, "cuero2", "y", 20) for q in (-.2, -.04)]; [o.caja((0, y + q * L, z - r - .006), (.014, .016, .02), "hierro", b=.002) for q in (-.34, .2)]


def arma_asalto(o):
    """Sheffield: caja de hierro, madera corrida y cargador curvo con costillas de latón."""
    cuerpo(o, [(-.25, -.012, .017, .048), (-.2, -.006, .021, .05), (-.12, .004, .02, .034), (-.04, .01, .0235, .04), (.14, .012, .0245, .042), (.2, .012, .0225, .034), (.36, .012, .019, .026)], "hierro", ((-.24, -.11, "madera"), (.19, .345, "madera")), ((-.02, .12, 4),)); o.caja((0, -.256, -.014), (.036, .014, .104), "laton", b=.004); mango(o); o.cil((0, .42, .012), .0098, .14, "acero", "y", 14); boca(o, .49, .0098)
    o.mover(mat(rot("x", -9), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0135, .031), (-.03, 0, 0, .0135, .031), (.01, 0, 0, .0135, .031)], "hierro", 14, 4.4), piel(o, [(-.16, 0, .009, .0155, .034), (-.145, 0, .008, .0155, .034)], "laton", 14, 4.4), [piel(o, [(z - .003, 0, .004, .0148, .0325), (z + .003, 0, .004, .0148, .0325)], "laton", 14, 4.4) for z in (-.055, -.1)])); o.volver()
    catalejo(o, .03, .092, .013, .12); o.caja((0, .06, .062), (.016, .2, .014), "hierro", b=.003); o.cil((.034, .03, .03), .006, .03, "acero", "x", 10); o.torno((.05, .03, .03), [(.0005, 0), (.009, .003), (.009, .012), (.0005, .016)], "laton", "x", 12, tapas=False)


def arma_antitanque(o):
    """Martillo de Ned: tubo de latón zunchado con apoyo de madera."""
    z = .07; torno(o, (0, 0, z), [(.05, -.38), (.056, -.36), (.056, .4), (.06, .42), (.07, .47), (.07, .49), (.056, .49), (.052, .44)], "laton", "y", 32); o.torno((0, -.36, z), [(.066, -.06), (.072, -.06), (.05, .0), (.044, .02)], "hierro", "y", 26, cerrado=True); o.cil((0, .47, z), .054, .006, "negro", "y", 24); tor(o, (0, .488, z), .066, .007, "hierro", "y", 30, 8)
    for y in (-.3, -.13, .02, .16, .33): torno(o, (0, y, z), [(.055, -.014), (.0615, -.013), (.0615, .013), (.055, .014)], "hierro", "y", 32); [o.bulon((math.cos(a) * .0615, y, z + math.sin(a) * .0615), (math.cos(a), 0, math.sin(a)), "laton", .0046, .003) for a in np.linspace(0, 2 * math.pi, 11)[:-1]]
    torno(o, (0, 0, z), [(.056, .19), (.062, .194), (.062, .296), (.056, .3)], "madera", "y", 30); [engranaje(o, lambda x, y, d, s=s: V([s * math.cos(y * .5) * (.0565 + d), -.055 + s * x * .034, z + math.sin(y * .5) * .0565]), 0., .0008) for s in (1, -1)]
    suelto(o, lambda: (o.torno((0, .43, z), [(.03, -.06), (.042, -.02), (.044, .04), (.034, .085), (.016, .115), (.0005, .125)], "hierro", "y", 20), torno(o, (0, .43, z), [(.0446, .02), (.0446, .034)], "k_rojo", "y", 20))); mango(o); o.caja((0, .0, .008), (.034, .15, .026), "hierro", b=.007); o.caja((0, .22, -.02), (.03, .04, .075), "madera", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "cuero", b=.01)
    o.caja((-.082, .05, .1), (.04, .05, .03), "hierro", b=.006); o.mover(mat(None, (-.1, 0, 0))); catalejo(o, .06, .125, .016, .15); o.volver()


def arma_apoyo(o):
    """Locomotora: caño en camisa gorda de refrigeración, tambor de latón y manija de caldera."""
    cuerpo(o, [(-.28, -.012, .02, .048), (-.2, -.004, .03, .056), (-.08, .004, .038, .056), (.1, .006, .04, .058), (.2, .008, .033, .046)], "hierro", ((-.27, -.16, "madera"),), ((-.06, .08, 4),)); o.caja((0, -.286, -.014), (.042, .014, .11), "laton", b=.005); mango(o, -.06); z = .014
    torno(o, (0, 0, z), [(.028, .195), (.044, .2), (.044, .54), (.03, .55), (.014, .55)], "chapa", "y", 28); [torno(o, (0, y, z), [(.043, -.007), (.0485, -.006), (.0485, .006), (.043, .007)], "laton", "y", 28) for y in (.212, .32, .43, .53)]; [o.tubo([(math.cos(a) * .0445, .22, z + math.sin(a) * .0445), (math.cos(a) * .0445, .525, z + math.sin(a) * .0445)], .0036, "hierro", 5) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]; o.cil((0, .6, z), .0135, .14, "acero", "y", 16); boca(o, .68, .0135, z)
    def tambor():
        o.torno((-.03, .03, -.1), [(.0005, 0), (.062, .001), (.068, .008), (.068, .052), (.062, .059), (.0005, .06)], "laton", "x", 30, tapas=False); [o.bulon((s * .031, .03 + math.cos(a) * .05, -.1 + math.sin(a) * .05), (s, 0, 0), "hierro", .0046, .003) for s in (1, -1) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]; [engranaje(o, disco((s * .0312, .03, -.1), (0, s, 0), (0, 0, 1), .032), 0., .0005) for s in (1, -1)]; o.caja((0, .03, -.04), (.04, .06, .03), "hierro", b=.005)
    suelto(o, tambor); o.tubo([(.03, .24, .03), (.03, .24, .09), (.03, .36, .09), (.03, .36, .03)], .006, "hierro", 8); o.cil((.03, .3, .09), .0125, .1, "madera", "y", 14, b=.003); reloj(o, (-.0405, .13, .02), .016, "x", -1)
    for s in (1, -1): o.tubo([(s * .018, .56, -.03), (s * .036, .44, -.04), (s * .04, .32, -.042)], .0056, "acero", 8)
    o.caja((0, -.1, .076), (.018, .05, .03), "hierro", b=.003); tor(o, (0, -.1, .1), .012, .003, "laton", "y", 16, 6); o.caja((0, .44, .068), (.005, .012, .03), "laton", b=.001)


def arma_tirador(o):
    """Highlands: rifle largo de nogal, zunchos y catalejo de latón."""
    cuerpo(o, [(-.33, -.022, .017, .052), (-.26, -.016, .021, .052), (-.16, .002, .019, .028), (-.05, .01, .022, .035), (.12, .012, .0235, .037), (.26, .012, .02, .027), (.5, .012, .0165, .021)], "madera", ((-.06, .1, "hierro"),), ((-.04, .08, 3),)); o.caja((0, -.336, -.022), (.036, .014, .112), "laton", b=.005); mango(o); o.caja((0, -.2, .034), (.028, .12, .024), "cuero", b=.007); [octo(o, [(y - .006, .012, a, b), (y + .006, .012, a, b)], "laton", .3) for y, a, b in ((.26, .0215, .0285), (.4, .0195, .025), (.495, .0185, .023))]
    o.cil((0, .66, .012), .0105, .46, "acero", "y", 16); [o.torno((0, y, .012), [(.011, -.012), (.0165, -.01), (.0165, .01), (.011, .012)], "laton", "y", 18) for y in (.6, .76)]; boca(o, .89, .0105); suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "hierro", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "laton", b=.003))); o.caja((0, .03, .054), (.016, .22, .012), "hierro", b=.003); catalejo(o, .03, .092, .017, .25)
    o.cil((.036, -.01, .02), .006, .034, "acero", "x", 10); o.torno((.052, -.01, .012), [(.0005, 0), (.01, .003), (.01, .013), (.0005, .017)], "laton", "x", 12, tapas=False); [engranaje(o, disco((s * .0195, -.285, -.02), (0, s, 0), (0, 0, 1), .021), .0006, .0004, "laton", None) for s in (1, -1)]


def construir(): return C.armar(globals(), (ropa, torso, cadera, faldones, pierna, brazo, unicos), ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo", "faldon_a", "faldon_p"), ("faldon_a", "faldon_p"))
