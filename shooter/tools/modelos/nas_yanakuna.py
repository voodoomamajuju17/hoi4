"""Tropa del Reino Celeste Neoandino (NAS) para el shooter: uniforme carbón con correaje de cuero, pechera de oro con el Inti, hombreras
turquesa, fajas tejidas con la guarda escalonada y el casco de paño carmesí con el cóndor en la frente. Mismas ideas que NAS_infanteria,
NAS_marina y NAS_montana del mod, modeladas para verlas de cerca sobre el esqueleto común. Los faldones del esqueleto son acá las fajas.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import punto, suave, trapo, ribete, placa, bolsillo, mira, TRONCO, CRANEO
from nre_legionarios import cara
from armas import octo, prisma
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO, FALDA

MATS = {
    "tela": dict(c=(66, 69, 74), c2=(54, 57, 62), cm=.5, cu=.5, cb=.25, r=.9, me=0., g=.12, s=.85, ba=.08, fi=(108, 112, 116)),
    "tela2": dict(c=(44, 47, 52), c2=(37, 40, 45), cm=.5, cu=.5, cb=.2, r=.9, me=0., g=.12, s=.85, ba=.06, fi=(84, 90, 96)),
    "turq": dict(c=(36, 92, 94), c2=(30, 78, 82), cm=.45, cu=.5, cb=.15, r=.4, me=.12, g=.6, s=.9, ba=.05, pan=1.1, pl=.25, fi=(140, 156, 146)),
    "turq2": dict(c=(24, 58, 62), r=.46, me=.12, g=.55, s=.85, ba=.05, fi=(104, 126, 122)),
    "crema": dict(c=(202, 194, 174), c2=(186, 176, 154), cm=.7, cu=.5, cb=.2, r=.46, me=.02, g=.6, s=.9, ba=.08, pan=1.1, pl=.25, fi=(124, 116, 102)),
    "crema2": dict(c=(152, 144, 126), r=.5, me=.05, g=.55, s=.85, ba=.06, fi=(104, 98, 88)),
    "oro": dict(c=(184, 138, 62), c2=(158, 116, 52), cm=.6, cu=.5, cb=.15, r=.32, me=.85, g=.5, s=.9, ba=0., fi=(238, 200, 124)),
    "bronce": dict(c=(140, 100, 52), r=.38, me=.8, g=.5, s=.8, ba=0., fi=(216, 172, 104)),
    "lana": dict(c=(112, 34, 36), c2=(96, 29, 32), cm=.4, cu=.5, cb=.25, r=.95, me=0., g=.3, s=.9, ba=.06, fi=(168, 96, 82)),
    "lana2": dict(c=(200, 190, 166), c2=(180, 168, 144), cm=.4, cu=.5, cb=.2, r=.95, me=0., g=.35, s=.9, ba=.08, fi=(226, 218, 198)),
    "lana3": dict(c=(34, 84, 86), c2=(29, 72, 76), cm=.4, cu=.5, cb=.2, r=.95, me=0., g=.3, s=.9, ba=.06, fi=(110, 146, 140)),
    "cuero": dict(c=(102, 74, 50), c2=(84, 60, 41), cm=1., cu=.5, cb=.15, r=.64, me=0., g=.5, s=.95, ba=.25, fi=(160, 124, 88)),
    "correa": dict(c=(80, 57, 39), r=.72, me=0., g=.4, s=.8, ba=.04, fi=(142, 108, 76)),
    "acero": dict(c=(118, 120, 122), r=.32, me=.88, g=.45, s=.6, ba=0.),
    "grafito": dict(c=(46, 49, 54), r=.46, me=.45, g=.6, s=.65, ba=0., fi=(126, 130, 134)),
    "goma": dict(c=(30, 30, 32), r=.84, me=0., g=.25, s=.8, ba=.3, fi=(66, 66, 68)),
    "guante": dict(c=(66, 50, 38), r=.78, me=0., g=.35, s=.85, ba=0., fi=(122, 96, 72)),
    "pluma": dict(c=(40, 40, 44), r=.7, me=0., g=.4, s=.8, ba=0., fi=(110, 108, 106)),
    "naranja": dict(c=(196, 92, 38), r=.75, me=0., g=.3, s=.7, ba=0., fi=(236, 156, 104)),
    "tez": dict(c=(154, 106, 78), r=.58, me=0., g=0., s=.4, ba=0.),
    "visor": dict(c=(26, 22, 22), r=.06, me=.55, g=0., s=0., ba=0.),
    "ambar": dict(c=(214, 116, 26), r=.08, me=.5, g=0., s=0., ba=0.),
    "ojo": dict(c=(16, 118, 126), r=.07, me=.5, g=0., s=0., ba=0.),
    "vidrio": dict(c=(20, 30, 34), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 214, 112), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(255, 200, 96), r=.3, g=0., s=0., ba=0., em=.5),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "insignia": dict(c=(214, 164, 76), r=.32, me=.75, g=0., s=.4, ba=0., pin=True),
    "t_oro": dict(c=(200, 150, 66), r=.85, g=0., s=.7, ba=0., pin=True),
    "t_turq": dict(c=(40, 112, 114), r=.88, g=0., s=.7, ba=0., pin=True),
    "t_crema": dict(c=(214, 204, 178), r=.88, g=0., s=.7, ba=0., pin=True),
    "t_rojo": dict(c=(126, 36, 36), r=.88, g=0., s=.7, ba=0., pin=True),
    "t_negro": dict(c=(28, 27, 30), r=.85, g=0., s=.7, ba=0., pin=True),
    "negro": dict(c=(12, 12, 14), r=.85, g=0., s=0., ba=0.),
}


# -- tejidos y emblemas ------------------------------------------------------------------------------------------
def guarda(o, q, n, a="t_oro", b="t_crema", filete="t_turq", g=.0006, k=.0005):
    """Guarda escalonada: q(u, v, d) lleva el rectángulo unidad a la superficie (u hacia la izquierda del que la lleva, v hacia arriba)."""
    def r(u0, u1, v0, v1, m, d): o.malla([q(u0, v0, d), q(u1, v0, d), q(u1, v1, d), q(u0, v1, d)], [(0, 1, 2, 3)], m)
    for i in range(n):
        x, w = i / n, 1 / n
        for j in range(3): d = .06 + .14 * j; r(x + w * d * .5, x + w * (1 - d) * .5, .14 + .23 * j, .14 + .23 * (j + 1), a, g + k); r(x + w * (.5 + d * .5), x + w * (1 - d * .5), .86 - .23 * (j + 1), .86 - .23 * j, b, g + k)
        for v in (0, .92): r(x, x + w, v, v + .08, filete, g + k)


def en_tela(S, z0, z1, a0, a1, e=2.5, g=0.): return lambda u, v, d: punto(S, z0 + (z1 - z0) * v, a0 + (a1 - a0) * u, g + d, e)
def en_plano(c, ux, uy, w, h): c, a, b = V(c, float), V(ux, float), V(uy, float); n = np.cross(a, b); n /= np.linalg.norm(n); return lambda u, v, d: c + a * w * (u - .5) + b * h * (v - .5) + n * d


def chakana(o, q, m, d=0.):
    """La cruz escalonada. q(x, y, d): el círculo unidad llevado a la superficie."""
    for k, (x, y) in enumerate(((.32, .95), (.64, .64), (.95, .32))): o.malla([q(-x, -y, d + k * .0003), q(x, -y, d + k * .0003), q(x, y, d + k * .0003), q(-x, y, d + k * .0003)], [(0, 1, 2, 3)], m)


def torno(o, c, perfil, m, eje="z", n=16):
    """Torno abierto con las caras siempre para afuera, vaya el perfil para donde vaya."""
    o.torno(c, perfil if perfil[-1][1] >= perfil[0][1] else perfil[::-1], m, eje, n, tapas=False)


def caja(o, c, d, m, b=0., r=None):
    """Caja girada sobre su propio centro (la de base.py gira alrededor del origen)."""
    o.caja((0, 0, 0), d, m, b=b, r=r, t=c)


def disco(c, ux, uy, R): c, a, b = V(c, float), V(ux, float), V(uy, float); n = np.cross(a, b); n /= np.linalg.norm(n); return lambda x, y, d: c + (a * x + b * y) * R + n * d


def inti(o, c, ux, uy, R, m="insignia", e=.001, rayos=16, centro="t_negro"):
    """El Sol con la chakana adentro."""
    q = disco(c, ux, uy, R); n = 24; o.malla([q(.62 * math.cos(2 * math.pi * i / n), .62 * math.sin(2 * math.pi * i / n), e) for i in range(n)], [tuple(range(n))], m)
    for i in range(rayos): a, L, w = 2 * math.pi * i / rayos, (1., .84)[i % 2], .11; o.malla([q(r * math.cos(a + d), r * math.sin(a + d), e) for r, d in ((.67, -w), (L, -w * .3), (L, w * .3), (.67, w))], [(0, 1, 2, 3)], m)
    chakana(o, lambda x, y, d: q(x * .42, y * .42, d), centro, e + .0005); o.malla([q(.11 * math.cos(2 * math.pi * i / 10), .11 * math.sin(2 * math.pi * i / 10), e + .0018) for i in range(10)], [tuple(range(10))], m)


def condor(o, q, m="insignia", d=0.):
    """Cóndor de alas abiertas sobre el Sol naciente y la pirámide. q(x, y, d), en un cuadro de -1 a 1."""
    P = lambda *p: o.malla([q(x, y, d) for x, y in p], [tuple(range(len(p)))], m); r = lambda x0, x1, y0, y1: P((x0, y0), (x1, y0), (x1, y1), (x0, y1))
    P((-.09, .1), (0, -.02), (.09, .1), (.07, .5), (-.07, .5)); P((-.06, .5), (.06, .5), (.07, .72), (.0, .8), (-.07, .72)); P((.07, .66), (.17, .6), (.07, .72))
    for s in (1, -1):
        for i in range(5): x0, x1, y = .1 + i * .17, .1 + (i + 1) * .17 - .02, .14 + i * .07; p = [(s * x0, y), (s * x1, y + .06), (s * x1, .5 + i * .035), (s * x0, .47 + i * .03)]; P(*(p if s > 0 else p[::-1]))
        for i in range(3): a = math.radians(62 - i * 24); p = [(s * math.cos(a + .1) * .3, -.42 + math.sin(a + .1) * .3), (s * math.cos(a - .1) * .3, -.42 + math.sin(a - .1) * .3), (s * math.cos(a - .05) * .46, -.42 + math.sin(a - .05) * .46), (s * math.cos(a + .05) * .46, -.42 + math.sin(a + .05) * .46)]; P(*(p if s > 0 else p[::-1]))
    for i in range(3): r(-.42 + .13 * i, .42 - .13 * i, -.62 + .12 * i, -.52 + .12 * i)


def lienzo(o, F, m, nu=1, nv=8, e=.0032, dibujo=None):
    """Tela colgada: F(u, v, d) la superficie; devuelve F para tejerle guardas encima."""
    q = lambda c, j, i: (c * (nv + 1) + j) * (nu + 1) + i; v = [F(i / nu, j / nv, d) for d in (-e / 2, e / 2) for j in range(nv + 1) for i in range(nu + 1)]
    f = [(q(c, j, i), q(c, j, i + 1), q(c, j + 1, i + 1), q(c, j + 1, i))[::1 if c else -1] for c in (0, 1) for j in range(nv) for i in range(nu)] + [(q(0, j, i), q(1, j, i), q(1, j + 1, i), q(0, j + 1, i))[::-1 if i else 1] for j in range(nv) for i in (0, nu)] + [(q(0, j, i), q(0, j, i + 1), q(1, j, i + 1), q(1, j, i))[::-1 if j else 1] for i in range(nu) for j in (0, nv)]
    cerrar(o, v, f, m); return lambda u, w, d: F(u, w, e / 2 + d)


def flecos(o, F, n, L=.022, m="lana2", v=0.):
    for i in range(n): a = V(F((i + .5) / n, v, 0)); o.tubo([a, a + V([0, 0, -L])], .0026, m, 4)


def pluma(o, p, d, n, L, w, m="pluma", punta="lana2"):
    """Pluma: parte de p hacia d, plana contra n."""
    p, d, n = V(p, float), V(d, float), V(n, float); d /= np.linalg.norm(d); t = np.cross(d, n); t /= np.linalg.norm(t); n = np.cross(t, d); A = [(.0, .16), (.14, .7), (.45, 1.), (.74, .92)]; B = [(.74, .92), (.9, .66), (1., .06)]
    for K, M in ((A, m), (B, punta)):
        v = [p + d * L * s + t * w * k * x + n * (y + .02 * L * math.sin(s * 2.4)) for s, k in K for x, y in ((-1, 0), (0, .0022), (1, 0), (0, -.0022))]; c = len(K); cerrar(o, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(c - 1) for j in range(4)] + [(3, 2, 1, 0), tuple((c - 1) * 4 + j for j in range(4))], M)
    o.tubo([p - d * L * .12, p + d * L * .5 + n * .02 * L, p + d * L * .92 + n * .02 * L], .0016, "crema", 5)


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.2, 1.25, 1.31, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .003, a + .002, b + .006) for z, x, y, a, b in PETO]


def torso(o):
    o.en("pecho", "chest"); P = PETO
    cascara(o, P, "tela2", 14, 166, .012, 28, 2.5, labio=.004); cascara(o, P, "tela2", 194, 346, .012, 26, 2.5, labio=.004)              # chaleco acolchado
    for z in (1.226, 1.262, 1.298): [ribete(o, P, z, a, b, .0022, "tela", .0118, 2.5, 22) for a, b in ((16, 164), (196, 344))]
    # pechera de oro con el Sol, sobre una placa turquesa escalonada
    cascara(o, tramo(P, 1.318, 1.36, 1.4, 1.428), "turq", 42, 138, .0165, 20, 2.5, labio=.004); [cascara(o, tramo(P, a, b), "turq", 90 - w, 90 + w, .0165, 12, 2.5, labio=.003) for a, b, w in ((1.296, 1.32, 36), (1.275, 1.298, 24))]
    ribete(o, P, 1.426, 42, 138, .003, "oro", .0155, 2.5, 20); cascara(o, tramo(P, 1.33, 1.365, 1.402), "oro", 66, 114, .021, 12, 2.5, labio=.004); [cascara(o, tramo(P, 1.342, 1.39), "oro", 90 + s * 32 - 7, 90 + s * 32 + 7, .0205, 4, 2.5, labio=.003) for s in (1, -1)]
    inti(o, punto(P, 1.366, 90, .0218, 2.5), (-1, 0, 0), (0, 0, 1), .03, "luz", .0006, 16, "t_negro"); [o.bulon(punto(P, z, 90 + s * 20, .0215, 2.5), normal(90 + s * 20), "bronce", .0045, .002) for z in (1.342, 1.39) for s in (1, -1)]
    # correaje de cuero
    for s in (1, -1):
        L = [punto(P, 1.215, 90 - s * 40, .017, 2.5), punto(P, 1.3, 90 - s * 41, .0185, 2.5), punto(P, 1.36, 90 - s * 45, .0205, 2.5), (s * .1, .132, 1.44), (s * .102, .09, 1.488), (s * .104, .02, 1.5), (s * .098, -.06, 1.486), punto(P, 1.4, 270 + s * 38, .017, 2.5), punto(P, 1.3, 270 + s * 30, .017, 2.5), punto(P, 1.21, 270 + s * 26, .016, 2.5)]
        o.tubo(suave(L, 4), .0122, "correa", 6); caja(o, V(punto(P, 1.262, 90 - s * 40.5, .026, 2.5)), (.032, .009, .024), "oro", b=.003, r=rot("z", -s * 28)); caja(o, V(punto(P, 1.31, 90 - s * 41, .025, 2.5)), (.03, .011, .03), "cuero", b=.004, r=rot("z", -s * 28))
    cascara(o, tramo(P, 1.31, 1.33), "correa", 196, 344, .0185, 22, 2.5)
    # faja tejida en la cintura alta
    S = [(z, x, y, a + .003, b + .003) for z, x, y, a, b in TRONCO]; cascara(o, tramo(S, 1.095, 1.13, 1.165, 1.196), "lana", 0, 359.9, .008, 40, 2.5, labio=.002); guarda(o, en_tela(S, 1.1, 1.192, 0, 360, 2.5, .0084), 22)
    o.en("pecho_l", "chest"); o.caja((-.128, .136, 1.42), (.036, .024, .05), "grafito", b=.006); o.cil((-.138, .134, 1.474), .0036, .07, "goma", "z", 8); o.caja((-.128, .1495, 1.43), (.02, .003, .01), "luz")
    for i in range(3): o.cil((.115 - i * .021, .128 + i * .007, 1.262), .0075, .05, "laton", "z", 10, b=.002)
    # cuello: bufanda de lana
    o.en("cuello", "chest"); trapo(o, [(1.448, 0, -.002, .122, .1), (1.47, 0, .0, .118, .102), (1.496, 0, .004, .098, .094), (1.52, 0, .006, .08, .082), (1.548, 0, .004, .066, .068)], "lana3", 30, 2.2, .009, [(1.48, .006, .032), (1.52, .004, .026)])


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "correa", .009)
    q = V((0, .1255, 1.031)); o.caja(q, (.064, .014, .05), "oro", b=.006); chakana(o, disco(q + V([0, .0072, 0]), (-1, 0, 0), (0, 0, 1), .019), "t_negro"); [o.bulon(q + V([s * .026, .007, z]), (0, 1, 0), "bronce", .004, .002) for s in (1, -1) for z in (.018, -.018)]
    for g in (142, 160, 22): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .998), (.042, .03, .072), "cuero", g - 90, "oro")
    bolsillo(o, (.03, -.112, .995), (.1, .05, .09), "cuero", 180, "oro"); o.cil((-.08, -.128, .985), .03, .1, "turq", "z", 18, b=.01); tor(o, (-.08, -.128, 1.02), .0302, .003, "oro", "z", 18, 6); o.cil((-.08, -.128, 1.044), .014, .022, "grafito", "z", 14)


def fajas(o):
    """Dos fajas tejidas que caen adelante y los paños cortos de atrás, sobre los huesos de los faldones."""
    F = [(z, x, y, a + .008, b + .012) for z, x, y, a, b in FALDA]
    o.en("faldon_a", "faR~"); G = lambda u, v, d: punto(F, .665 + .355 * v, 64 + 21 * u, .003 * math.sin(v * 7 + u * 2) + d, 2.5); H = lienzo(o, G, "lana", 3, 10); flecos(o, G, 7)
    for i, (a, b) in enumerate((("t_crema", "t_crema"), ("t_oro", "t_turq"), ("t_crema", "t_crema"), ("t_oro", "t_turq"))): w = .235; guarda(o, lambda u, v, d, i=i, w=w: H(.05 + .9 * v, .03 + i * w + w * .94 * (1 - u), d), 3, a, b, "t_oro" if i % 2 == 0 else "t_crema")
    o.en("faldon_p", "fpR~"); K = lambda u, v, d: punto(F, .8 + .215 * v, 276 + 74 * u, .002 * math.sin(u * 9) + d, 2.5); H = lienzo(o, K, "tela", 7, 5); guarda(o, lambda u, v, d: H(u, .03 + .16 * v, d), 9, "t_oro", "t_oro", "t_turq"); [o.tubo([K(u, v, .003) for v in (.02, .3, .6, .98)], .0018, "tela2", 5) for u in (.02, .5, .98)]


def pierna(o):
    x = .1; o.en("muslo", "thR")
    cascara(o, tramo(MUSLO, .7, .74, .79), "tela2", 20, 122, .007, 14, 2.4, labio=.002); bolsillo(o, (.185, .0, .735), (.09, .024, .1), "tela2", -90, "oro"); [cascara(o, tramo(MUSLO, z - .008, z + .008), "correa", 0, 359.9, .0045, 26, 2.4) for z in (.645,)]
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, "turq", 26, 154, .013, 16, 2.4, labio=.005); ribete(o, R, .452, 26, 154, .003, "oro", .011, 2.4, 14); ribete(o, R, .59, 26, 154, .003, "oro", .011, 2.4, 14); [o.tubo([punto(R, z, a, .0115, 2.4) for z in (.452, .49, .53, .565, .59)], .003, "oro", 6) for a in (26, 154)]
    chakana(o, lambda u, v, d: punto(R, .522 + v * .026, 90 + u * 26, .0134 + d, 2.4), "t_oro")
    for z in (.474, .568): cascara(o, tramo(R, z - .007, z + .007), "correa", 156, 384, .004, 18, 2.3)
    S = CANILLA; cascara(o, tramo(S, .232, .3, .37, .43), "cuero", 0, 359.9, .006, 26, 2.4, labio=.002)     # polaina de cuero atada
    for i in range(6): z = .25 + i * .031; o.tubo([punto(S, z, a, .0072, 2.4) for a in range(60, 121, 12)], .0026, "lana2", 5)
    cascara(o, tramo(S, .408, .436), "lana", 0, 359.9, .0085, 28, 2.4, labio=.002); guarda(o, en_tela(S, .409, .435, 0, 360, 2.4, .0088), 11, "t_crema", "t_crema", "t_oro")
    C.bota(o, "cuero", "goma", "correa", "lana2", "correa", None); [o.tubo([(x - .024, .046 + i * .02, .098 - i * .014), (x, .05 + i * .02, .106 - i * .0135), (x + .024, .046 + i * .02, .098 - i * .014)], .0024, "lana2", 5) for i in range(5)]


def brazo(o):
    x = .2; H = HOMBRO; o.en("hombro", "uaR")
    T = [(z, a, b, c + .015, d + .015) for z, a, b, c, d in tramo(H, 1.345, 1.375, 1.41, 1.445, 1.472, 1.494)] + [(1.51, x - .05, 0, .014, .02)]; piel(o, T, "turq", 30, 2.5); ribete(o, T, 1.348, 0, 359, .0048, "oro", .0005, 2.5, 32)
    cascara(o, T[1:5], "crema", -20, 20, .004, 8, 2.5, labio=.0015); [o.tubo([punto(T, z, g, .0045, 2.5) for z in (1.375, 1.41, 1.445, 1.47)], .0022, "oro", 5) for g in (-20, 20)]; chakana(o, lambda u, v, d: punto(T, 1.412 + v * .017, u * 11, .0046 + d, 2.5), "t_turq")
    L = [(z, a, b, c + .008, d + .008) for z, a, b, c, d in tramo(H, 1.296, 1.32, 1.345)]; cascara(o, L, "turq2", -84, 84, .009, 18, 2.4); ribete(o, L, 1.299, -84, 84, .0028, "oro", .008, 2.4, 18)
    o.en("ruedo", "uaR"); BR = [(1.186, x, 0, .051, .056), (1.215, x, 0, .054, .059), (1.245, x, 0, .055, .061)]; cascara(o, BR, "lana", 0, 359.9, .006, 26, 2.3, labio=.002); guarda(o, en_tela(BR, 1.19, 1.241, 0, 360, 2.3, .0063), 11, "t_crema", "t_oro", "t_crema")
    o.en("codo", "laR"); A = CODO; cascara(o, A, "cuero", 0, 359.9, .006, 26, 2.4, labio=.002); cascara(o, tramo(A, .935, .98, 1.02, 1.06), "turq", -58, 58, .011, 16, 2.4, labio=.003); [ribete(o, A, z, -58, 58, .0026, "oro", .0095, 2.4, 14) for z in (.937, 1.058)]
    cascara(o, tramo(A, .962, 1.0, 1.034), "oro", -22, 22, .0135, 6, 2.4, labio=.002); chakana(o, lambda u, v, d: punto(A, .998 + v * .022, u * 17, .0137 + d, 2.4), "t_negro")
    for z in (.93, 1.066): cascara(o, tramo(A, z - .006, z + .006), "correa", 0, 359.9, .009, 22, 2.4)
    o.torno((x, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.012, -.022)], "cuero", "y", 18); tor(o, (x, 0, .9), .042, .0045, "lana2", n=20); C.mano(o, "guante", "cuero", "tela2")


def unicos(o):
    """Tumi al muslo izquierdo, pistolera a la derecha."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.21, .012, .69))); o.caja((0, 0, 0), (.036, .07, .14), "cuero", b=.01); o.caja((.004, -.004, .08), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .045), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .047), (1, 0, 0), "oro", .006, .003); o.volver()
    o.en("tumi", "thL"); o.mover(mat(rot("x", -6), (-.196, .012, .72))); o.caja((0, 0, 0), (.022, .05, .15), "cuero", b=.007); [o.caja((0, 0, z), (.026, .054, .01), "oro", b=.002) for z in (-.05, .06)]; o.cil((0, 0, .11), .011, .08, "turq2", "z", 12); o.cil((0, 0, .155), .018, .012, "oro", "x", 18, b=.003); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(-.03, 0, -.03, .076, .09), (.01, 0, -.02, .09, .106), (.05, 0, -.01, .098, .116), (.1, 0, -.006, .102, .121), (.14, 0, -.008, .102, .12), (.18, 0, -.012, .094, .111), (.212, 0, -.016, .074, .089), (.234, 0, -.018, .044, .054), (.244, 0, -.018, .013, .017)]


def orejera(o, s, m="turq", aro="oro", z=.075): torno(o, (s * .1, -.004, z), [(.0005, s * .021), (.013, s * .02), (.021, s * .015), (.027, s * .006), (.028, -s * .004)], m, "x", 22); tor(o, (s * .1155, -.004, z), .021, .0026, aro, "x", 20, 6)


def cab_asalto(o):
    """El del uniforme: paño carmesí en gajos, el cóndor de oro en la frente y dos plumas."""
    piel(o, CASCO[3:], "lana", 36, 2.2); cascara(o, CASCO[:4], "lana", 148, 392, .004, 32, 2.2)
    for g in (62, 118, 0, 180, 242, 298, 270): o.tubo([punto(CASCO, z, g, .001, 2.2) for z in (.1, .14, .18, .212, .234, .242)], .0024, "lana", 5)
    B = [(z, x, y, a + .002, b + .002) for z, x, y, a, b in tramo(CASCO, .104, .125, .146)]; cascara(o, B, "lana", 0, 359.9, .003, 40, 2.2, labio=.001); guarda(o, en_tela(B, .106, .144, 118, 422, 2.2, .0033), 13, "t_oro", "t_oro", "t_oro")
    # placa de la frente y arco del visor
    F = tramo(CASCO, .1, .128, .156, .178); cascara(o, F, "oro", 56, 124, .0085, 18, 2.2, labio=.003); [cascara(o, tramo(CASCO, a, b), "oro", 90 - w, 90 + w, .0085, 20, 2.2, labio=.003) for a, b, w in ((.094, .11, 62),)]
    condor(o, lambda u, v, d: punto(F, .139 + v * .037, 90 + u * 29, .0094 + d, 2.2)); [o.bulon(punto(F, .112, g, .009, 2.2), normal(g), "bronce", .005, .0025) for g in (59, 121)]
    Z = tramo(CASCO, .036, .056, .076, .096); cascara(o, Z, "visor", 22, 158, .004, 30, 2.2, labio=.002); ribete(o, CASCO, .098, 14, 166, .0062, "oro", .005, 2.2, 32)
    K = [(-.036, 0, .008, .05, .072), (-.014, 0, .008, .066, .094), (.014, 0, .004, .08, .108), (.036, 0, .0, .088, .115)]; piel(o, CRANEO, "tela2", 24, 2.2); cascara(o, K, "lana", 24, 156, .009, 26, 2.3, labio=.003); L = [punto(K, z, g, .0105, 2.3) for z, g in ((.034, 20), (.03, 48), (.024, 66), (.042, 82), (.046, 90), (.042, 98), (.024, 114), (.03, 132), (.034, 160))]; o.tubo(suave(L, 4), .0052, "oro", 6)
    for s in (1, -1):
        g = lambda a: 90 - s * a; Q = [(-.032, 48), (.0, 56), (.034, 64)]; [cascara(o, [corte(K, z - .006), corte(K, z + .012)], "oro", min(g(a - 12), g(a + 12)), max(g(a - 12), g(a + 12)), .0135, 5, 2.3, labio=.003) for z, a in ((-.03, 46), (-.012, 50), (.006, 55), (.024, 61))]
        [caja(o, punto(K, z, g(a), .0142, 2.3), (.02, .004, .0042), "negro", r=rot("z", -s * a) @ rot("y", s * 24)) for z, a in ((-.024, 44), (-.013, 47), (-.002, 50))]; orejera(o, s, "bronce", "oro", .066)
    for x, a, L in ((.012, 16, .17), (-.012, -4, .15)): pluma(o, (x, -.088, .212), (math.sin(math.radians(a)) * .5, -.4, 1.), (0, -1, -.3), L, .017, "lana2" if x > 0 else "pluma", "lana" if x > 0 else "lana2")
    caja(o, (0, -.09, .206), (.04, .014, .03), "oro", b=.004, r=rot("x", 40))


def antiojos(o, S, m, aro="oro", z=.092, r=.026):
    """Antiparras redondas de montaña o de buzo."""
    cascara(o, [(z - .012, 0, 0, .098, .115), (z + .012, 0, -.001, .099, .116)], "correa", 142, 398, .005, 28, 2.2)
    for s in (1, -1): o.mover(mat(rot("z", -s * 17), (s * .036, .1, z))); o.torno((0, 0, 0), [(r * 1.18, -.02), (r * 1.22, .01), (r * 1.1, .02), (r, .02), (r * .98, .012)], "grafito", "y", 24); torno(o, (0, .013, 0), [(r, 0), (r * .7, .006), (.0005, .0085)], m, "y", 22); tor(o, (0, .02, 0), r * 1.05, .003, aro, "y", 24, 6); o.volver()
    o.caja((0, .116, z), (.018, .012, .012), "grafito", b=.003)


def careta(o, m="turq2"):
    K = [(-.036, 0, .012, .044, .068), (-.012, 0, .012, .056, .088), (.018, 0, .008, .07, .103), (.05, 0, .002, .082, .111), (.07, 0, 0, .088, .114)]; cascara(o, K, m, 28, 152, .009, 22, 2.3, labio=.004); o.torno((0, .118, .008), [(.026, -.01), (.026, .012), (.02, .022), (.018, .022), (.017, .016)], "grafito", "y", 22); [o.caja((0, .136, -.002 + i * .0068), (.026, .003, .003), "acero") for i in range(4)]; tor(o, (0, .131, .008), .0262, .0028, "oro", "y", 22, 6); return K


def cab_antitanque(o):
    """Montañero: casco gris con la chakana, antiparras de sol y máscara de altura."""
    piel(o, CRANEO, "tela2", 24, 2.2); piel(o, CASCO[3:], "grafito", 34, 2.2); cascara(o, CASCO[:4], "grafito", 150, 390, .004, 30, 2.2); ribete(o, CASCO, .104, 0, 360, .0052, "goma", .003, 2.2, 36)
    [o.tubo([punto(CASCO, z, g, .002, 2.2) for z in (.12, .15, .18, .212, .234)], .0058, "turq2", 6) for g in (40, 140, 220, 320)]; q = lambda u, v, d: punto(CASCO, .158 + v * .026, 90 + u * 22, .0025 + d, 2.2); chakana(o, q, "t_oro"); chakana(o, lambda u, v, d: q(u * .72, v * .72, d + .001), "t_turq"); chakana(o, lambda u, v, d: q(u * .26, v * .26, d + .002), "t_oro")
    careta(o, "grafito"); antiojos(o, None, "ambar", "bronce")
    for s in (1, -1): orejera(o, s, "grafito", "bronce"); o.mover(mat(rot("z", -s * 58), (s * .066, .062, .004))); o.cil((0, .014, 0), .022, .03, "grafito", "y", 20, b=.004); torno(o, (0, .03, 0), [(.018, 0), (.018, .003), (.0005, .002)], "turq", "y", 18); o.volver()


def cab_apoyo(o):
    """Infante de los lagos: casco marfil, antiparras turquesa y las mangueras del respirador."""
    piel(o, CRANEO, "tela2", 24, 2.2); piel(o, CASCO[3:], "crema", 34, 2.2); cascara(o, CASCO[:4], "crema", 150, 390, .004, 30, 2.2); ribete(o, CASCO, .104, 0, 360, .005, "oro", .003, 2.2, 36); [o.tubo([punto(CASCO, z, g, .001, 2.2) for z in (.11, .15, .18, .212, .234)], .002, "crema2", 5) for g in (45, 135, 225, 315)]
    for g in (62, 118, 0, 180): cascara(o, tramo(CASCO, .142, .176), "turq", g - 9, g + 9, .003, 4, 2.2, labio=.001)
    q = lambda u, v, d: punto(CASCO, .162 + v * .022, 90 + u * 14, .0014 + d, 2.2); chakana(o, q, "insignia"); careta(o, "tela2"); antiojos(o, None, "ojo", "oro")
    for s in (1, -1):
        orejera(o, s, "turq2", "oro"); P = suave([(s * .036, .118, .0), (s * .082, .11, -.03), (s * .135, .05, -.045), (s * .13, -.04, -.05), (s * .08, -.12, -.07)], 6); o.tubo(P, .0135, "goma", 8); [tor(o, p, .0142, .0026, "grafito", "z", 12, 6) for p in P[3:-2:3]]


def cab_tirador(o):
    """Chullo de lana con orejeras y borlas, la cara al aire y un ojo electrónico."""
    cara(o); K = [(.108, 0, -.006, .088, .106), (.14, 0, -.008, .088, .106), (.176, 0, -.012, .079, .096), (.206, 0, -.018, .06, .073), (.23, 0, -.026, .034, .042), (.246, 0, -.03, .012, .014)]
    piel(o, K, "lana", 36, 2.1); ribete(o, K, .11, 0, 360, .0058, "lana2", .0, 2.1, 36); guarda(o, en_tela(K, .117, .148, 0, 360, 2.1, .0006), 15, "t_crema", "t_oro", "t_negro"); guarda(o, en_tela(K, .154, .178, 0, 360, 2.1, .0006), 14, "t_turq", "t_crema", "t_oro")
    o.cil((0, -.03, .258), .016, .026, "lana2", "z", 14, b=.008); piel(o, [(-.01, 0, -.03, .064, .072), (.03, 0, -.026, .07, .08), (.075, 0, -.018, .083, .096), (.112, 0, -.006, .087, .105)], "tela2", 26, 2.1)
    for s in (1, -1):
        F = lambda u, v, d, s=s: V(punto([(-.03, 0, .0, .083, .07), (.11, 0, -.004, .092, .1)], -.02 + .13 * v, (0 if s > 0 else 180) + s * 0 + (u - .5) * 62 * (.45 + .55 * v), .004 + d, 2.1)); H = lienzo(o, F, "lana", 4, 5, .005); chakana(o, lambda x, y, d: H(.5 + x * .3, .6 + y * .24, d), "t_crema"); a = V(F(.5, 0., .002)); o.tubo([a, a + V([s * .004, .02, -.05]), a + V([s * .002, .03, -.1])], .005, "lana2", 7); o.cil(a + V([s * .002, .03, -.115]), .009, .03, "lana3", "z", 10, b=.003)
    o.tubo(suave([(.09, -.03, .13), (.106, .03, .124), (.088, .09, .108), (.05, .116, .1)], 4), .004, "grafito", 6); o.torno((.034, .108, .096), [(.017, -.004), (.02, .0), (.02, .022), (.0165, .03)], "oro", "y", 20); torno(o, (.034, .135, .096), [(.016, 0), (.008, .003), (.0005, .004)], "luz", "y", 18)
    o.cil((-.1, -.02, .1), .014, .02, "grafito", "x", 16, b=.003); o.cil((-.105, -.03, .2), .0024, .2, "grafito", "z", 6)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def morral(o, W=.115, h0=-.17, h1=.1, p=.055, m="cuero"):
    S = [(h0, 0, -p - .006, W * .9, p * .82), (h0 + .02, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .86, p * .78)]; piel(o, S, m, 26, 3.8); return S


def frazada(o, z, y=-.066, L=.29, r=.044, m="lana"):
    o.cil((0, y, z), r, L, m, "x", 22, b=.01); [tor(o, (s * L * .32, y, z), r + .001, .005, "correa", "x", 22, 6) for s in (1, -1)]
    guarda(o, lambda u, v, d: V([(v - .5) * L * .5, y + math.cos(2 * math.pi * -u) * (r + d), z + math.sin(2 * math.pi * -u) * (r + d)]), 5, "t_oro", "t_crema", "t_turq")
    for s in (1, -1): torno(o, (s * L * .5, y, z), [(r * .8, 0), (r * .5, s * .004), (.0005, s * .002)], "lana2", "x", 18)


def moc_asalto(o):
    """Manta al hombro y el cóndor mecánico posado, con las alas plegadas."""
    morral(o, .105, -.17, .06, .045)
    F = lambda u, v, d: V([(u - .5) * (.34 + .05 * (1 - v)), -.045 - .075 * math.cos((u - .5) * 2.5) ** 2 * (1 - .5 * v) - .02 * (1 - v) * math.sin(u * 14) - d, .1 - .46 * (1 - v)]); G = lambda u, v, d: F(1 - u, v, -d); H = lienzo(o, lambda u, v, d: F(u, v, d), "lana3", 14, 9, .005); flecos(o, F, 22, .026)
    for i, (a, b, c) in enumerate((("t_oro", "t_crema", "t_rojo"), ("t_crema", "t_crema", "t_oro"), ("t_rojo", "t_oro", "t_crema"))): guarda(o, lambda u, v, d, i=i: H(u, .05 + i * .27 + .17 * v, d), 8, a, b, c)
    # el cóndor
    c = V((.0, -.12, .15)); piel(o, [(-.13, 0, c[1] - .012, .016, .012), (-.06, 0, c[1] - .012, .034, .028), (.04, 0, c[1], .046, .04), (.1, 0, c[1] + .01, .036, .034), (.125, 0, c[1] + .012, .022, .022)], "grafito", 16, 2.4); piel(o, [(.095, 0, c[1] + .01, .038, .036), (.116, 0, c[1] + .012, .036, .034), (.136, 0, c[1] + .014, .024, .023)], "lana2", 16, 2.1)
    piel(o, [(.13, 0, c[1] + .016, .018, .019), (.15, 0, c[1] + .022, .0215, .026), (.17, 0, c[1] + .022, .018, .022), (.18, 0, c[1] + .02, .007, .009)], "grafito", 14, 2.2); o.tubo([(0, c[1] + .044, .156), (0, c[1] + .062, .152), (0, c[1] + .068, .139)], .0062, "oro", 7); [o.cil((s * .02, c[1] + .03, .158), .0062, .006, "luz", "x", 12) for s in (1, -1)]; torno(o, (0, c[1] - .046, .03), [(.02, .0), (.016, -.006), (.0005, -.007)], "luz", "y", 16)
    for s in (1, -1):
        o.tubo([(s * .036, c[1] + .012, .1), (s * .068, c[1], .112), (s * .07, c[1] - .02, .02)], .0105, "oro", 8)
        for i in range(6): pluma(o, (s * (.066 - .006 * i), c[1] - .012 - .004 * i, .1 - .012 * i), (s * (.1 - .055 * i), -.1, -1.), (s * .35, -1, 0), .22 - .012 * i, .016, "pluma", "crema2" if i < 2 else "pluma")


def moc_antitanque(o):
    """Tres cohetes en su cuna de cuero y la frazada arriba."""
    morral(o, .12, -.16, .13, .034, "tela2")
    for x in (-.072, 0, .072):
        o.cil((x, -.094, .02), .03, .36, "turq", "z", 20, b=.004); [o.cil((x, -.094, .02 + q), .0325, .016, "oro", "z", 20, b=.002) for q in (-.15, .1)]; torno(o, (x, -.094, .2), [(.028, 0), (.034, .02), (.034, .06), (.022, .1), (.008, .125), (.0005, .13)], "lana" if x else "oro", "z", 20); [caja(o, (x, -.094, -.17), (.072, .003, .045), "acero", r=rot("z", 45 + 90 * k)) for k in (0, 1)]
        guarda(o, lambda u, v, d, x=x: V([x + math.sin(2 * math.pi * u) * (.0302 + d), -.094 - math.cos(2 * math.pi * u) * (.0302 + d), -.02 + .055 * v]), 4, "t_oro", "t_crema", "t_oro")
    for z in (-.09, .085): o.caja((0, -.09, z), (.232, .078, .018), "correa", b=.004); o.caja((.0, -.13, z), (.03, .006, .026), "oro", b=.002)
    c = V((.155, -.06, -.06)); [tor(o, c + V([.011 * (i % 3), 0, 0]), .058 - .008 * (i // 3), .0062, "naranja", "x", 24, 7) for i in range(6)]


def moc_apoyo(o):
    """El Inti a la espalda: disco solar, acumuladores y la manguera que alimenta la ametralladora."""
    S = morral(o, .125, -.19, .1, .06, "crema"); [cascara(o, tramo(S, z - .01, z + .01), "oro", 0, 359.9, .004, 30, 3.8) for z in (-.15, .06)]
    c = V((0, -.142, .02)); o.torno(c, [(.03, .02), (.118, .0), (.135, -.012), (.138, -.02), (.13, -.024), (.1, -.008), (.03, -.004)], "oro", "y", 36, cerrado=True); torno(o, c, [(.034, -.0), (.03, -.02), (.02, -.028), (.0005, -.03)], "luz", "y", 20); tor(o, c + V([0, -.006, 0]), .036, .005, "turq", "y", 22, 6)
    for i in range(16): a = 2 * math.pi * i / 16; L = (.176, .158)[i % 2]; d = V([math.cos(a), 0, math.sin(a)]); t = V([-d[2], 0, d[0]]); k = .011; v = [c + V([0, y - .018, 0]) + p for y in (-.003, .003) for p in (d * .126 - t * k, d * L - t * k * .25, d * L + t * k * .25, d * .126 + t * k)]; cerrar(o, v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "oro"); o.tubo([c + d * .04 + V([0, -.006, 0]), c + d * .112 + V([0, -.012, 0])], .0034, "bronce", 5)
    for s in (1, -1): o.cil((s * .148, -.06, -.06), .03, .22, "turq", "z", 22, b=.012); [tor(o, (s * .148, -.06, z), .0305, .004, "oro", "z", 20, 6) for z in (-.13, -.06, .01)]; o.cil((s * .148, -.06, .06), .012, .03, "grafito", "z", 14)
    P = suave([(.12, -.06, -.17), (.2, -.03, -.18), (.215, .06, -.2), (.17, .16, -.17), (.115, .24, -.08)], 5); o.tubo(P, .016, "goma", 8); [tor(o, p, .0168, .003, "oro", "y", 12, 6) for p in P[3:-2:3]]


def moc_tirador(o):
    """Mochila de altura: frazada, piqueta y la soga."""
    S = morral(o, .115, -.18, .1, .06, "tela2"); cascara(o, tramo(S, .02, .06, .096), "cuero", 188, 352, .008, 20, 3.8); [o.caja((s * .05, -.13, -.04), (.02, .008, .24), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .05, -.137, .0), (.028, .006, .018), "oro", b=.002) for s in (1, -1)]; frazada(o, .145); guarda(o, lambda u, v, d: V([.09 - .18 * (1 - u), -.1275 - d, -.15 + .06 * v]), 5, "t_oro", "t_crema", "t_turq")
    o.mover(mat(rot("y", 14), (.085, -.15, -.02))); o.cil((0, 0, .02), .0085, .5, "naranja", "z", 12); prisma(o, [(-.0, .26), (.02, .28), (.09, .268), (.13, .235), (.085, .25), (.02, .252)], .008, "acero", .002); o.tubo([(0, -.0, .264), (0, -.055, .262), (0, -.066, .256)], .006, "acero", 7); o.cil((0, 0, -.25), .005, .06, "acero", "z", 8, r2=.001); o.volver()
    c = V((-.15, -.07, -.04)); [tor(o, c + V([-.012 * (i % 3), 0, 0]), .062 - .008 * (i // 3), .0065, "lana2" if i % 2 else "naranja", "x", 24, 7) for i in range(6)]


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], "cuero", 14, 2.8); piel(o, [(-.112, 0, 0, .017, .0235), (-.1, 0, 0, .0185, .0255)], "oro", 14, 2.8); o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "oro", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def cuerpo(o, S, m="grafito", placas=(), guardas=(), c=.3):
    """Cuerpo facetado con planchas turquesa y la guarda tejida pintada a los costados: guardas = (y0, y1, alto, n)."""
    octo(o, S, m, c); I = lambda y: tuple(np.interp(y, [s[0] for s in S], [s[k] for s in S]) for k in range(1, 4))
    for y0, y1, q, d in placas:
        L = [(y, *I(y)) for y in np.linspace(y0, y1, 3)]; octo(o, [(y, z + .003, a + d, b + d * .4) for y, z, a, b in L], q, c); [octo(o, [(y - .003, I(y)[0] + .003, I(y)[1] + d + .001, I(y)[2] + d * .4 + .001), (y + .003, I(y)[0] + .003, I(y)[1] + d + .001, I(y)[2] + d * .4 + .001)], "oro", c) for y in (y0, y1)]
    for y0, y1, h, n, d in guardas:
        for s in (1, -1): z, a, b = I((y0 + y1) / 2); guarda(o, en_plano((s * (a + d), (y0 + y1) / 2, z + .003), (0, s, 0), (0, 0, 1), y1 - y0, h), n, "t_oro", "t_crema", "t_oro")


def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.5, -.046), (r * 1.5, -.03), (r * 1.8, -.026), (r * 1.8, .012), (r * 2.2, .022), (r * 2.2, .03), (r * 1.2, .03), (r * .8, .012)], "oro", "y", 18); [o.caja((s * r * 1.8, y - .018 + i * .012, z), (.003, .006, r * 1.5), "negro", b=.001) for i in range(3) for s in (1, -1)]


def arma_asalto(o):
    cuerpo(o, [(-.25, -.008, .017, .046), (-.2, -.002, .021, .05), (-.12, .006, .021, .035), (-.04, .01, .0245, .042), (.14, .012, .0255, .044), (.22, .012, .0225, .034), (.36, .012, .018, .024)], "grafito", ((-.02, .12, "turq", .003), (.17, .31, "turq", .003), (-.235, -.17, "turq2", .003)), ((.0, .1, .022, 4, .0032), (.19, .29, .018, 4, .0034)))
    o.caja((0, -.256, -.01), (.034, .014, .1), "goma", b=.005); mango(o); o.cil((0, .42, .012), .0098, .14, "acero", "y", 14); boca(o, .49, .0098); o.mover(mat(rot("x", -9), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0135, .031), (-.03, 0, 0, .0135, .031), (.01, 0, 0, .0135, .031)], "grafito", 14, 4.4), piel(o, [(-.16, 0, .009, .0155, .034), (-.145, 0, .008, .0155, .034)], "oro", 14, 4.4), [o.caja((s * .0138, .003, -.05 - i * .03), (.002, .04, .008), "turq", b=.001) for i in range(3) for s in (1, -1)])); o.volver()
    o.caja((0, .08, .061), (.016, .24, .012), "grafito", b=.003); mira(o, .03, .094); o.caja((0, .27, -.024), (.028, .09, .022), "cuero", b=.006); o.torno((0, .335, .05), [(.013, -.004), (.013, .012), (.009, .014)], "oro", "y", 16)


def arma_antitanque(o):
    """Lanzador Illapa: tubo turquesa con aros de oro y la boca en rayos de sol."""
    z = .07; torno(o, (0, 0, z), [(.05, -.38), (.056, -.36), (.056, .4), (.06, .42), (.068, .46), (.068, .49), (.056, .49), (.052, .44)], "turq", "y", 30); o.torno((0, -.36, z), [(.044, .02), (.05, .0), (.072, -.06), (.066, -.06)], "grafito", "y", 26, cerrado=True); o.cil((0, .47, z), .054, .006, "negro", "y", 24)
    for y in (-.3, -.15, .1, .32): o.torno((0, y, z), [(.054, -.01), (.061, -.008), (.061, .008), (.054, .01)], "oro", "y", 30)
    for a, b, m in ((-.275, -.175, "lana"), (.125, .295, "crema")): o.cil((0, (a + b) / 2, z), .0575, b - a, m, "y", 30, b=.001); guarda(o, lambda u, v, d, a=a, b=b: V([math.sin(-2 * math.pi * u) * (.0577 + d), a + (b - a) * (.2 + .6 * v), z + math.cos(-2 * math.pi * u) * (.0577 + d)])[[0, 1, 2]], 7, "t_oro" if m == "lana" else "t_rojo", "t_crema" if m == "lana" else "t_turq", "t_oro")
    for k in range(10): w = 2 * math.pi * (k + .5) / 10; o.mover(mat(rot("y", 90 - math.degrees(w)), (0, .47, z))); prisma(o, [(-.02, .066), (.02, .066), (.052, .088), (.012, .078)], .012, "oro", .002); o.volver()
    suelto(o, lambda: o.torno((0, .43, z), [(.03, -.06), (.042, -.02), (.044, .04), (.034, .085), (.016, .115), (.0005, .125)], "lana", "y", 20)); mango(o); o.caja((0, .0, .008), (.034, .15, .026), "grafito", b=.007); o.caja((0, .22, -.02), (.03, .04, .075), "cuero", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "cuero", b=.01)
    o.caja((-.092, .04, .1), (.05, .13, .075), "grafito", b=.01); lente(o, (-.092, .11, .106), .022, .02, "oro", "ojo"); o.caja((-.092, .04, .143), (.03, .08, .012), "turq", b=.003)


def arma_apoyo(o):
    """Amaru: caño grueso con camisa calada y el anillo de espejos que junta el sol."""
    cuerpo(o, [(-.28, -.012, .02, .048), (-.2, -.004, .03, .056), (-.08, .004, .04, .058), (.1, .006, .042, .06), (.2, .008, .034, .046)], "grafito", ((-.07, .1, "turq", .003), (-.26, -.18, "turq2", .003)), ((-.05, .08, .03, 4, .0032),)); o.caja((0, -.286, -.014), (.04, .014, .108), "goma", b=.005); mango(o, -.06); z = .01
    o.cil((0, .44, z), .014, .5, "acero", "y", 16); o.cil((0, .4, z), .03, .34, "grafito", "y", 20, b=.004); [caja(o, (math.cos(a) * .0295, .26 + i * .046, z + math.sin(a) * .0295), (.012, .028, .012), "negro", b=.003, r=rot("y", -math.degrees(a))) for i in range(7) for a in (math.pi * k / 3 for k in range(6))]
    o.torno((0, .22, z), [(.032, -.02), (.07, .012), (.074, .024), (.066, .02), (.032, -.004)], "oro", "y", 28, cerrado=True); [caja(o, (math.cos(a) * .053, .223, z + math.sin(a) * .053), (.026, .004, .008), "luz", b=.001, r=rot("y", -math.degrees(a))) for a in (2 * math.pi * k / 12 for k in range(12))]; [o.torno((0, y, z), [(.03, -.008), (.034, -.006), (.034, .006), (.03, .008)], "oro", "y", 22) for y in (.35, .56)]; boca(o, .69, .014, z)
    o.caja((-.062, .04, -.02), (.06, .15, .1), "cuero", b=.012); suelto(o, lambda: (o.caja((0, .03, -.095), (.085, .14, .1), "turq2", b=.012), o.caja((0, .03, -.052), (.09, .145, .014), "oro", b=.004), *(guarda(o, en_plano((s * .0427, .03, -.1), (0, s, 0), (0, 0, 1), .11, .034), 4, "t_oro", "t_crema", "t_oro") for s in (1, -1))))
    for s in (1, -1): o.tubo([(s * .018, .56, -.03), (s * .032, .44, -.046), (s * .036, .32, -.046)], .0056, "acero", 8)
    o.tubo(suave([(0, .0, .062), (0, .01, .108), (0, .13, .108), (0, .14, .06)], 4), .0095, "cuero", 8); mira(o, -.07, .1, .015, .06); o.caja((0, -.07, .076), (.018, .05, .02), "grafito", b=.003)


def arma_tirador(o):
    """Apu: el rifle largo de los pasos, con la culata envuelta en lana."""
    cuerpo(o, [(-.33, -.018, .017, .05), (-.26, -.012, .021, .052), (-.16, .004, .019, .028), (-.05, .01, .0225, .036), (.12, .012, .024, .038), (.26, .012, .021, .028), (.42, .012, .017, .021)], "crema2", ((-.02, .11, "turq", .003), (.16, .36, "crema", .003)), ((.2, .32, .018, 5, .0034),)); o.caja((0, -.336, -.018), (.034, .014, .11), "goma", b=.005); mango(o)
    octo(o, [(-.3, -.015, .022, .055), (-.22, -.006, .0235, .049)], "lana", .3); [guarda(o, en_plano((s * .0236, -.26, -.01), (0, s, 0), (0, 0, 1), .07, .05), 3, "t_oro", "t_crema", "t_crema") for s in (1, -1)]; o.caja((0, -.2, .036), (.026, .11, .022), "cuero", b=.007)
    o.cil((0, .63, .012), .0105, .46, "acero", "y", 16); [o.torno((0, y, .012), [(.011, -.012), (.0165, -.01), (.0165, .01), (.011, .012)], "oro", "y", 18) for y in (.46, .6, .74)]; boca(o, .87, .0105)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "grafito", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "oro", b=.003))); o.caja((0, .03, .054), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .095, .022, .2); [o.caja((0, y, .07), (.02, .022, .024), "turq", b=.003) for y in (-.02, .08)]
    for s in (1, -1): o.tubo([(s * .014, .42, -.012), (s * .026, .55, -.026), (s * .028, .64, -.028)], .0052, "acero", 8)
    a = V((.018, .4, .0)); [o.tubo([a, a + V([.008, -.004 + i * .012, -.03]), a + V([.01, i * .014, -.06])], .003, "lana", 5) for i in range(2)]


def construir(): return C.armar(globals(), (C.tela, torso, cadera, fajas, pierna, brazo, unicos), ("faldon_a", "faldon_p", "pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"), ("faldon_a", "faldon_p"))
