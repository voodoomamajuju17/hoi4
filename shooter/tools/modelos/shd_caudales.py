"""Autómatas del Directorio Sino-Armónico (SHD) para el shooter: coraza de laca jade por segmentos sobre traje gris, casco redondo con
visera negra y mentonera clara, escamas en los muslos, mangueras con visor de nivel y el emblema de la represa. Mismas ideas que
SHD_infanteria, SHD_marina y SHD_montana del mod, modeladas para verlas de cerca sobre el esqueleto común.
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente
from efe_infantes import punto, suave, trapo, ribete, placa, bolsillo, mira, TRONCO, CRANEO
from armas import octo, prisma
from nas_yanakuna import caja, torno, lienzo, disco, en_plano, en_tela
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, MUSLO, RODILLA, CANILLA, HOMBRO, CODO

MATS = {
    "tela": dict(c=(70, 75, 80), c2=(58, 63, 68), cm=.5, cu=.5, cb=.25, r=.88, me=0., g=.12, s=.85, ba=.06, fi=(108, 116, 120)),
    "tela2": dict(c=(44, 48, 54), c2=(37, 41, 46), cm=.5, cu=.5, cb=.2, r=.88, me=0., g=.12, s=.85, ba=.05, fi=(84, 92, 98)),
    "jade": dict(c=(36, 94, 76), c2=(29, 78, 64), cm=.5, cu=.5, cb=.2, r=.24, me=.18, g=.6, s=.9, ba=.05, pan=1.1, pl=.22, fi=(140, 168, 152)),
    "jade2": dict(c=(22, 56, 48), c2=(18, 47, 41), cm=.5, cu=.5, cb=.15, r=.32, me=.2, g=.55, s=.85, ba=.05, fi=(100, 130, 118)),
    "marfil": dict(c=(196, 204, 192), c2=(180, 189, 176), cm=.7, cu=.5, cb=.2, r=.38, me=.02, g=.6, s=.9, ba=.07, pan=1.1, pl=.22, fi=(118, 128, 118)),
    "marfil2": dict(c=(146, 154, 144), r=.46, me=.06, g=.55, s=.85, ba=.05, fi=(96, 106, 98)),
    "gris": dict(c=(82, 88, 92), c2=(70, 76, 80), cm=.5, cu=.5, cb=.15, r=.5, me=.35, g=.6, s=.8, ba=.05, pan=1., pl=.25, fi=(146, 152, 154)),
    "grafito": dict(c=(42, 46, 50), r=.44, me=.5, g=.6, s=.65, ba=0., fi=(120, 128, 132)),
    "acero": dict(c=(122, 128, 130), r=.28, me=.9, g=.45, s=.6, ba=0.),
    "laton": dict(c=(178, 140, 74), r=.32, me=.88, g=.3, s=.6, ba=0., fi=(232, 200, 134)),
    "lona": dict(c=(140, 140, 118), c2=(122, 122, 102), cm=.4, cu=.5, cb=.2, r=.92, me=0., g=.35, s=.95, ba=.12, fi=(180, 180, 156)),
    "nieve": dict(c=(198, 202, 202), c2=(176, 182, 184), cm=.4, cu=.5, cb=.25, r=.9, me=0., g=.35, s=.95, ba=.12, fi=(226, 230, 228)),
    "correa": dict(c=(54, 58, 56), r=.78, me=0., g=.35, s=.7, ba=.04, fi=(104, 110, 106)),
    "cuero": dict(c=(40, 43, 46), c2=(33, 36, 39), cm=1., cu=.5, cb=.15, r=.5, me=.05, g=.45, s=.9, ba=.25, fi=(92, 98, 102)),
    "goma": dict(c=(26, 29, 31), r=.82, me=0., g=.25, s=.8, ba=.3, fi=(62, 68, 70)),
    "guante": dict(c=(38, 42, 46), r=.8, me=0., g=.3, s=.8, ba=0., fi=(86, 94, 98)),
    "naranja": dict(c=(206, 98, 36), r=.72, me=0., g=.3, s=.7, ba=0., fi=(240, 164, 108)),
    "visor": dict(c=(10, 20, 24), r=.05, me=.6, g=0., s=0., ba=0.),
    "vidrio": dict(c=(12, 34, 36), r=.07, me=.4, g=0., s=0., ba=0.),
    "agua": dict(c=(74, 186, 164), r=.1, me=.1, g=0., s=0., ba=0., em=.3),
    "luz": dict(c=(136, 255, 216), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(120, 236, 200), r=.3, g=0., s=0., ba=0., em=.5),
    "insignia": dict(c=(176, 178, 170), r=.34, me=.75, g=0., s=.4, ba=0., pin=True),
    "marca": dict(c=(20, 30, 30), r=.5, g=0., s=.5, ba=0., pin=True),
    "blanco": dict(c=(212, 220, 210), r=.5, g=0., s=.5, ba=0., pin=True),
    "negro": dict(c=(10, 12, 14), r=.85, g=0., s=0., ba=0.),
}
MATS["bronce"] = MATS["oro"] = MATS["laton"]          # así los llaman las piezas compartidas


# -- emblemas y formas -------------------------------------------------------------------------------------------
def presa(o, q, m="insignia", d=0.):
    """El emblema de la represa: tres pilares, dos compuertas y las olas. q(x, y, d) en un cuadro de -1 a 1."""
    P = lambda *p: o.malla([q(x, y, d) for x, y in p], [tuple(range(len(p)))], m); r = lambda a, b, c, e: P((a, c), (b, c), (b, e), (a, e))
    r(-.34, .34, .8, .95); r(-.26, -.12, -.2, .8); r(.12, .26, -.2, .8); r(-.05, .05, -.2, .72); [r(*sorted((s * .9, s * .34)), .4, .54) for s in (1, -1)]; [r(*sorted((s * .82, s * .7)), -.2, .4) for s in (1, -1)]; [r(*sorted((s * .56, s * .46)), -.2, .4) for s in (1, -1)]
    for k in (0, 1):
        w = lambda x: -.36 - .3 * k + .1 * math.sin(x * 5.2 + 1.2); X = np.linspace(-1. + .1 * k, 1. - .1 * k, 11); [P((a, w(a) - .09), (b, w(b) - .09), (b, w(b) + .09), (a, w(a) + .09)) for a, b in zip(X, X[1:])]


def rombo(o, q, m="blanco", d=0., hueco="marca"):
    o.malla([q(0, -1, d), q(.62, 0, d), q(0, 1, d), q(-.62, 0, d)], [(0, 1, 2, 3)], m)
    if hueco: o.malla([q(0, -.42, d + .0004), q(.26, 0, d + .0004), q(0, .42, d + .0004), q(-.26, 0, d + .0004)], [(0, 1, 2, 3)], hueco)


def segmento(o, S, z0, z1, a0, a1, m="jade", g=.012, abre=.004, n=14, e=2.5, filo=None, labio=.005):
    """Lama de coraza: panza al medio y el borde de abajo despegado, para montar sobre la siguiente."""
    h = z1 - z0; T = [corte(S, z0 + h * k, d) for k, d in ((0, abre), (.18, abre + .002), (.55, abre * .7 + .0015), (1., 0.))]; cascara(o, T, m, a0, a1, g, n, e, labio=labio)
    if filo: ribete(o, T, z0 + h * .03, a0, a1, .0022, filo, g * .8, e, n)
    return T


def visor_nivel(o, a, b, r=.007, k=.62, aro="laton"):
    """Tubo de vidrio con el agua adentro: k dice hasta dónde llega."""
    a, b = V(a, float), V(b, float); o.tubo([a, a + (b - a) * k], r, "agua", 10); o.tubo([a + (b - a) * k, b], r, "vidrio", 10); [o.tubo([p - (b - a) * .05, p + (b - a) * .05], r * 1.5, aro, 10) for p in (a, b)]


def manguera(o, P, r=.009, n=5, aro="laton", m="goma"):
    q = suave([V(p, float) for p in P], n); o.tubo(q, r, m, 8)
    for i in (1, len(q) - 2): o.tubo([q[i - 1] * .4 + q[i] * .6, q[i + 1] * .4 + q[i] * .6], r * 1.35, aro, 8)


# -- cuerpo común --------------------------------------------------------------------------------------------
PETO = [corte(TRONCO, z) for z in (1.2, 1.25, 1.31, 1.37, 1.415, 1.448)]
PETO = [(z, x, y + .003, a + .002, b + .005) for z, x, y, a, b in PETO]


def torso(o):
    o.en("pecho", "chest"); P = PETO; cascara(o, P, "tela2", 0, 359.9, .008, 44, 2.5, labio=.003)
    for s in (1, -1):                   # pectorales
        a, b = sorted((90 - s * 5, 90 - s * 66)); L = [corte(P, z, d) for z, d in ((1.302, .003), (1.322, .009), (1.36, .0085), (1.405, .004), (1.436, .0))]; cascara(o, L, "jade", a, b, .013, 16, 2.5, labio=.006); ribete(o, L, 1.305, a, b, .0026, "laton", .011, 2.5, 14)
        c, e = sorted((90 - s * 16, 90 - s * 44)); cascara(o, [corte(L, 1.415, .0), corte(L, 1.428, .0)], "marfil", c, e, .0145, 8, 2.5, labio=.002)
        a, b = sorted((90 - s * 72, 90 - s * 100)); segmento(o, P, 1.24, 1.345, a, b, "jade2", .011, .003, 8)
        [o.bulon(punto(L, z, 90 - s * g, .0125, 2.5), normal(90 - s * g), "acero", .0045, .0025) for z, g in ((1.325, 60), (1.415, 60))]
    # quilla con el rombo encendido
    cascara(o, tramo(P, 1.296, 1.34, 1.39, 1.43), "gris", 84, 96, .0225, 4, 2.5, labio=.004); p = V(punto(P, 1.37, 90, .0232, 2.5)); q = disco(p, (-1, 0, 0), (0, 0, 1), .021); rombo(o, q, "luz", .0004, "marca")
    # abdomen: tres lamas que montan una sobre otra
    S = [(z, x, y, a + .003, b + .003) for z, x, y, a, b in TRONCO]
    for i, z in enumerate((1.084, 1.136, 1.188, 1.24)): w = 58 + i * 3; segmento(o, S, z, z + .066, 90 - w, 90 + w, "jade", .0095 + .001 * i, .004, 22, 2.5, "laton" if i == 3 else None); segmento(o, S, z, z + .066, 270 - w + 6, 270 + w - 6, "jade2", .009, .003, 18)
    # espalda: columna de compuertas y dos alas
    for s in (1, -1): a, b = sorted((270 + s * 10, 270 + s * 62)); segmento(o, P, 1.306, 1.436, a, b, "jade", .0125, .004, 14, 2.5, "laton")
    for i in range(6): z = 1.11 + i * .056; p = V(punto(P if z > 1.2 else S, z, 270, .013, 2.5)); o.caja(p, (.046, .02, .04), "gris", b=.007); o.caja(p + V([0, -.0105, 0]), (.022, .003, .008), "agua" if i % 2 else "grafito", b=.001)
    for s in (1, -1):                   # tirantes con hebilla y la manguera del costado
        L = [punto(P, 1.36, 90 - s * 47, .021, 2.5), (s * .098, .134, 1.44), (s * .1, .09, 1.488), (s * .1, .02, 1.501), (s * .094, -.06, 1.488), punto(P, 1.41, 270 + s * 36, .019, 2.5)]; o.tubo(suave(L, 4), .0112, "correa", 6); caja(o, V(L[1]) + V([0, .008, -.012]), (.034, .012, .026), "marfil", b=.004, r=rot("x", 18)); caja(o, V(L[1]) + V([0, .015, -.014]), (.016, .004, .01), "laton", b=.001, r=rot("x", 18))
        manguera(o, [(s * .132, .062, 1.07), (s * .17, .028, 1.12), (s * .19, -.03, 1.2), (s * .172, -.09, 1.29), (s * .12, -.128, 1.34)], .0085)
    o.en("pecho_l", "chest"); p = V(punto(P, 1.262, 128, .02, 2.5)); caja(o, p, (.03, .016, .07), "grafito", b=.005, r=rot("z", 38)); visor_nivel(o, p + V([-.008, .012, -.024]), p + V([-.008, .012, .024]), .0055, .7)
    # cuello: braga gris
    o.en("cuello", "chest"); trapo(o, [(1.446, 0, -.002, .12, .098), (1.47, 0, .0, .114, .1), (1.496, 0, .004, .096, .093), (1.522, 0, .006, .08, .083), (1.55, 0, .004, .067, .069)], "tela", 30, 2.2, .009, [(1.475, .007, .03), (1.515, .005, .024)])


def escama(o, c, n, w, h, d, m, up=(0, 0, 1)):
    """Escama de cinco lados con lomo, apoyada en c y mirando a n."""
    c, n, u = V(c, float), V(n, float), V(up, float); n /= np.linalg.norm(n); s = np.cross(u, n); s /= np.linalg.norm(s); u = np.cross(n, s); B = [c - s * w * .8 - u * h * .55, c - u * h, c + s * w * .8 - u * h * .55, c + s * w + u * h * .55, c + s * w * .6 + u * h, c - s * w * .6 + u * h, c - s * w + u * h * .55]; k = 7
    P = [p + n * d * .25 for p in B] + [c + (p - c) * .62 + n * d for p in B]; Q = [p - n * d * .5 for p in B]
    cerrar(o, P + Q, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k, 2 * k))] + [(2 * k + i, 2 * k + (i + 1) % k, (i + 1) % k, i) for i in range(k)] + [tuple(range(3 * k - 1, 2 * k - 1, -1))], m)


def cadera(o):
    o.en("cinto", "hips"); B = C.cinto(o, "correa", .009); q = V((0, .125, 1.031)); o.caja(q, (.062, .014, .046), "gris", b=.005); presa(o, disco(q + V([0, .0072, -.001]), (-1, 0, 0), (0, 0, 1), .019))
    for g in (40, 60, 120, 140): p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .998), (.042, .03, .068), "tela2", g - 90, "laton")
    for s in (1, -1): o.cil((s * .152, -.03, .985), .023, .09, "jade", "z", 18, b=.008); [tor(o, (s * .152, -.03, z), .0232, .0026, "laton", "z", 16, 6) for z in (.96, 1.01)]; o.cil((s * .152, -.03, 1.036), .01, .016, "grafito", "z", 12)
    bolsillo(o, (0, -.112, .99), (.15, .052, .1), "tela2", 180, "laton"); H = [(.9, 0, 0, .147, .107), (.94, 0, 0, .15, .111), (.985, 0, 0, .148, .11)]; segmento(o, H, .905, .985, 66, 114, "jade", .012, .002, 10, 2.5)


def pierna(o):
    x = .1; o.en("muslo", "thR")
    for i in range(4):                  # escamas del muslo
        z = .858 - i * .047; n = 4 - (i == 3)
        for j in range(n): g = 84 - (j + (.5 if i % 2 else 0) + (.5 if i == 3 and not i % 2 else 0)) * 27; escama(o, punto(MUSLO, z, g, .0085 + .001 * (i % 2), 2.4), normal(g), .0235, .031, .012, "jade" if (i + j) % 3 else "jade2")
    for z in (.665, .79): cascara(o, tramo(MUSLO, z - .008, z + .008), "correa", 0, 359.9, .0045, 26, 2.4)
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, "gris", 14, 166, .009, 18, 2.4, labio=.004); p = V(punto(R, .522, 90, .012, 2.4)); escama(o, p, (0, 1, 0), .044, .046, .02, "marfil"); [o.bulon(p + V([sx * .026, .0165, z]), (0, 1, 0), "acero", .004, .002) for sx in (1, -1) for z in (.018, -.02)]
    for z in (.47, .572): cascara(o, tramo(R, z - .007, z + .007), "correa", 160, 380, .004, 18, 2.3)
    S = CANILLA; cascara(o, S, "jade", 26, 154, .0115, 18, 2.4, labio=.005); cascara(o, [corte(S, .222, .008), corte(S, .31, .014), corte(S, .37, .012), corte(S, .42, .006)], "jade", 74, 106, .01, 6, 2.4, labio=.006); cascara(o, tramo(S, .24, .3, .37, .42), "jade2", 196, 344, .008, 16, 2.4, labio=.003); [ribete(o, S, z, 26, 154, .0024, "laton", .01, 2.4, 16) for z in (.204, .434)]
    visor_nivel(o, punto(S, .27, 14, .009, 2.4), punto(S, .36, 14, .009, 2.4), .0052, .5)
    C.bota(o, "cuero", "goma", "jade", "tela2", "correa", "laton"); cascara(o, [(.118, x, -.004, .052, .06), (.16, x, -.005, .053, .06), (.196, x, -.005, .056, .063)], "gris", 200, 340, .007, 12, 2.3, labio=.003)


def brazo(o):
    x = .2; H = HOMBRO; o.en("hombro", "uaR")
    T = [(z, a, b, c + .013, d + .013) for z, a, b, c, d in tramo(H, 1.36, 1.39, 1.42, 1.45, 1.474, 1.494)] + [(1.51, x - .05, 0, .014, .02)]; piel(o, T, "jade", 30, 2.5); ribete(o, T, 1.363, 0, 359, .0042, "laton", .0005, 2.5, 32)
    for i, z in enumerate((1.33, 1.29, 1.25)): L = [(q, a + .003, b, c + .002, d + .004) for q, a, b, c, d in H] + []; segmento(o, [(1.22, x + .008, 0, .066, .078)] + L, z, z + .06, -72 + i * 6, 72 - i * 6, "jade", .0115 - .001 * i, .009, 16, 2.5, "laton" if i == 2 else None)
    # el ala que se levanta contra el cuello
    A = [(1.448, x - .024, 0, .062, .078), (1.476, x - .034, 0, .06, .078), (1.5, x - .044, 0, .058, .076)]; cascara(o, A, "jade", 116, 244, .007, 14, 2.4, labio=.003); ribete(o, A, 1.498, 116, 244, .003, "laton", .004, 2.4, 14)
    q = V(punto(T, 1.415, 0, .001, 2.5)); rombo(o, disco(q, (0, 1, 0), (.12, 0, 1), .021), "blanco", .001, "marca")
    o.en("ruedo", "uaR"); BR = [(1.17, x, 0, .049, .054), (1.2, x, 0, .053, .058), (1.23, x, 0, .054, .06)]; cascara(o, BR, "tela2", 0, 359.9, .005, 26, 2.3); manguera(o, [(x + .058, .012, 1.25), (x + .064, .016, 1.19), (x + .056, .014, 1.12), (x + .055, .008, 1.07)], .0062, 5)
    o.en("codo", "laR"); A = CODO; cascara(o, A, "jade2", 0, 359.9, .006, 26, 2.4, labio=.002); segmento(o, A, .92, 1.0, -88, 88, "jade", .0115, .003, 18, 2.4, "laton"); segmento(o, A, .985, 1.076, -80, 80, "jade", .0125, .003, 18, 2.4)
    for z in (.94, 1.055): cascara(o, tramo(A, z - .007, z + .007), "correa", 100, 260, .009, 14, 2.4)
    visor_nivel(o, punto(A, .944, -62, .017, 2.4), punto(A, 1.05, -62, .015, 2.4), .0048, .66)
    o.torno((x, -.045, 1.135), [(.035, .014), (.038, .0), (.028, -.016), (.008, -.024)], "marfil", "y", 7); tor(o, (x, 0, .9), .042, .0045, "goma", n=20); C.mano(o, "guante", "jade2", "tela2")


def unicos(o):
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.206, .012, .65))); o.caja((0, 0, 0), (.036, .07, .14), "grafito", b=.01); o.caja((.004, -.004, .08), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .045), (.042, .076, .014), "correa", b=.003); o.caja((.02, .0, -.02), (.004, .04, .05), "jade", b=.002); o.volver()
    o.en("tableta", "thL"); o.mover(mat(rot("x", -5), (-.202, .006, .67))); o.caja((0, 0, 0), (.026, .09, .13), "jade2", b=.008); o.caja((-.0135, 0, 0), (.003, .072, .108), "vidrio", b=.001); [o.caja((-.0152, -.024 + i * .012, -.036 + (.012 + .009 * i) / 2), (.0015, .007, .012 + .009 * i), "luz", b=.0004) for i in range(5)]; o.caja((0, 0, .06), (.032, .1, .014), "correa", b=.003); o.volver()


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(-.02, 0, -.028, .08, .094), (.015, 0, -.02, .092, .107), (.055, 0, -.01, .1, .117), (.1, 0, -.004, .106, .124), (.14, 0, -.006, .107, .125), (.18, 0, -.01, .099, .116), (.214, 0, -.014, .078, .093), (.238, 0, -.016, .046, .056), (.248, 0, -.016, .013, .017)]


def casco(o, m="jade", canto="laton"):
    piel(o, CASCO[3:], m, 38, 2.1); cascara(o, CASCO[:4], m, 152, 388, .004, 32, 2.1); ribete(o, CASCO, .102, 8, 172, .0052, "jade2", .004, 2.1, 30); ribete(o, CASCO, -.017, 152, 388, .0036, canto, .003, 2.1, 26)
    o.tubo([(0, y, z) for y, z in [(punto(CASCO, z, 90, .002, 2.1)[1], z) for z in (.17, .2, .226)] + [(.02, .252), (-.05, .251)] + [(punto(CASCO, z, 270, .002, 2.1)[1], z) for z in (.226, .19, .15, .1, .05)]], .005, "jade2", 6)
    for s in (1, -1): torno(o, (s * .103, -.004, .07), [(.0005, s * .022), (.014, s * .021), (.022, s * .016), (.029, s * .006), (.03, -s * .004)], "gris", "x", 22); tor(o, (s * .12, -.004, .07), .021, .0024, canto, "x", 20, 6); o.cil((s * .1255, -.004, .07), .006, .003, "luz", "x", 12)


def visera(o, a=68, ojos=True):
    Z = tramo(CASCO, .046, .062, .082, .1); cascara(o, Z, "visor", 90 - a, 90 + a, .007, 32, 2.1, labio=.003)
    if ojos: [o.tubo([punto(Z, z, 90 - s * g, .0078, 2.1) for z, g in ((.07, 8), (.0735, 20), (.079, 34))], .003, "luz", 6) for s in (1, -1)]


def mentonera(o, m="marfil", f="jade"):
    piel(o, CRANEO, "tela2", 24, 2.2); K = [(-.036, 0, .008, .048, .07), (-.014, 0, .008, .064, .092), (.014, 0, .003, .08, .108), (.046, 0, -.002, .093, .119)]; cascara(o, K, f, 14, 166, .008, 28, 2.2, labio=.004); cascara(o, [corte(K, z) for z in (-.022, .0, .024, .04)], m, 52, 128, .0135, 16, 2.2, labio=.005)
    for s in (1, -1): cascara(o, [corte(K, z) for z in (.012, .024, .037)], m, *sorted((90 - s * 40, 90 - s * 68)), .0125, 8, 2.2, labio=.003); [caja(o, punto(K, -.008 + i * .011, 90 - s * 27, .0142, 2.2), (.018, .004, .0044), "negro", r=rot("z", -s * 27)) for i in range(3)]
    o.caja(punto(K, .004, 90, .0142, 2.2), (.012, .005, .03), "gris", b=.002); return K


def cab_asalto(o): mentonera(o); casco(o); visera(o); q = lambda x, y, d: punto(CASCO, .152 + y * .02, 90 + x * 12, .0014 + d, 2.1); o.malla([q(-.5, -.9, 0), q(.5, -.9, 0), q(0, .9, 0)], [(0, 1, 2)], "marca")


def cab_antitanque(o):
    """El del uniforme: casco facetado con la represa en la frente, visera panorámica y orejeras macizas."""
    mentonera(o, "gris", "jade2"); K = [(.1, 0, -.006, .112, .128), (.122, 0, -.006, .113, .129), (.165, 0, -.012, .104, .12), (.21, 0, -.018, .08, .094), (.24, 0, -.022, .046, .056), (.247, 0, -.022, .03, .038)]; piel(o, K, "jade", 10, 2.6); cascara(o, CASCO[:4], "jade", 150, 390, .006, 12, 2.4)
    cascara(o, [corte(K, .1), corte(K, .124)], "jade", 0, 359.9, .005, 30, 2.4, labio=.002); cascara(o, tramo(K, .126, .165, .21, .238), "gris", 64, 116, .008, 8, 2.5, labio=.004); presa(o, lambda x, y, d: punto(K, .158 + y * .026, 90 + x * 15, .0088 + d, 2.5)); cascara(o, tramo(K, .126, .165, .21, .238), "gris", 244, 296, .008, 8, 2.5, labio=.004); [o.bulon(punto(K, .112, g, .005, 2.4), normal(g), "acero", .007, .004) for g in (48, 132)]
    Z = [corte(CASCO, z, .007) for z in (.03, .05, .075, .1)]; cascara(o, Z, "visor", 20, 160, .006, 34, 2.2, labio=.002); [o.tubo([punto(Z, z, 90 - s * g, .0065, 2.2) for z, g in ((.064, 9), (.068, 22), (.075, 36))], .003, "luz", 6) for s in (1, -1)]
    for s in (1, -1): prisma(o, [(-.058, .104), (.04, .108), (.05, .07), (.02, .018), (-.03, .012), (-.062, .05)], .03, "gris", .006, s * .112); prisma(o, [(-.046, .094), (.028, .097), (.034, .07), (.012, .034), (-.024, .03), (-.048, .054)], .006, "grafito", .002, s * .128); [o.caja((s * .1315, -.03, .05 + i * .012), (.003, .024, .005), "negro", b=.001) for i in range(4)]; o.bulon((s * .131, .014, .052), (s, 0, 0), "acero", .007, .003)


def cab_apoyo(o):
    """Buzo de esclusa: careta clara entera con tres ranuras, una por caudal, y las mangueras a los tanques."""
    piel(o, CRANEO, "tela2", 24, 2.2); casco(o, "jade"); K = [(-.036, 0, .008, .05, .072), (-.01, 0, .008, .068, .096), (.02, 0, .003, .084, .111), (.06, 0, -.002, .096, .12), (.1, 0, -.004, .101, .123)]; cascara(o, K, "marfil", 24, 156, .0095, 28, 2.2, labio=.005); [ribete(o, K, z, 24, 156, .003, "laton", .009, 2.2, 24) for z in (-.032, .097)]
    for z, w in ((.078, 40), (.058, 34), (.038, 26)): cascara(o, [corte(K, z - .0045), corte(K, z + .0045)], "luz", 90 - w, 90 + w, .0105, 16, 2.2, labio=.001)
    o.torno((0, .116, .0), [(.024, -.01), (.024, .008), (.018, .016), (.016, .016), (.015, .01)], "gris", "y", 20); [o.caja((0, .127, -.008 + i * .008), (.022, .003, .0032), "negro") for i in range(3)]
    for s in (1, -1): manguera(o, [(s * .04, .112, -.004), (s * .09, .1, -.03), (s * .136, .04, -.045), (s * .13, -.05, -.05), (s * .08, -.12, -.06)], .0125, 5)


def cab_tirador(o):
    """Montañés: capucha de nieve sobre el casco y un solo ojo."""
    mentonera(o, "jade2", "grafito"); casco(o, "jade2"); visera(o, 68, False)
    H = [(-.075, 0, -.034, .15, .122), (-.04, 0, -.028, .126, .117), (.0, 0, -.018, .114, .118), (.05, 0, -.008, .114, .125), (.1, 0, -.004, .116, .13), (.15, 0, -.008, .114, .128), (.19, 0, -.014, .102, .116), (.226, 0, -.02, .073, .086), (.254, 0, -.024, .036, .044), (.264, 0, -.024, .01, .014)]
    I = [corte(H, z) for z in np.linspace(-.075, .16, 15)]; I = [(z, x, y, a + .003 * math.sin(z * 90), b + .004 * math.sin(z * 70 + 1)) for z, x, y, a, b in I]; cascara(o, I, "nieve", 140, 400, .009, 40, 2.1); piel(o, [corte(H, z, .009) for z in (.158, .19, .226)] + [(.258, 0, -.024, .045, .054), (.27, 0, -.024, .012, .016)], "nieve", 36, 2.1)
    F = [punto(I, z, 40, .007, 2.1) for z in np.linspace(-.072, .15, 12)]; G = [punto(H, .163, a, .008, 2.1) for a in np.linspace(50, 130, 9)]; D = [(-x, y, z) for x, y, z in F[::-1]]; o.tubo(suave([V(p) for p in F + G + D], 2), .0095, "nieve", 9)
    for z, g, w in ((.05, 200, 26), (.12, 330, 30), (.0, 290, 24), (.13, 230, 18), (.03, 20, 12)): cascara(o, [corte(I, z - .02), corte(I, z), corte(I, z + .018)], "gris", g - w, g + w, .0098, 8, 2.1, labio=.0006)      # manchas de camuflaje
    o.torno((.012, .116, .074), [(.026, -.01), (.03, .004), (.03, .022), (.025, .032), (.023, .03)], "gris", "y", 24); tor(o, (.012, .148, .074), .0265, .003, "laton", "y", 24, 6); torno(o, (.012, .143, .074), [(.0235, .0), (.014, .005), (.0005, .007)], "luz", "y", 22); [torno(o, (.012 + dx, .124, .074 + dz), [(.0085, 0), (.0085, .014), (.0005, .015)], "agua", "y", 14) for dx, dz in ((-.036, .012), (-.034, -.014))]


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def mochila(o, W=.115, h0=-.17, h1=.1, p=.055, m="gris"):
    S = [(h0, 0, -p - .006, W * .86, p * .8), (h0 + .025, 0, -p - .006, W, p), (h1 - .035, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .82, p * .76)]; piel(o, S, m, 26, 4.); return S


def esterilla(o, z, y=-.066, L=.29, r=.044, m="lona"):
    o.cil((0, y, z), r, L, m, "x", 22, b=.008); [tor(o, (s * L * .3, y, z), r + .001, .0055, "correa", "x", 22, 6) for s in (1, -1)]
    for s in (1, -1): [tor(o, (s * L * .5, y, z), r * k, .0022, "tela2", "x", 18, 5) for k in (.3, .6, .86)]


def tanque(o, x, y, z, r, L, m="jade", nivel=.6):
    o.torno((x, y, z), [(r * .5, -L * .5 - r * .35), (r * .86, -L * .5 - r * .18), (r, -L * .5 + r * .1), (r, L * .5 - r * .1), (r * .86, L * .5 + r * .18), (r * .5, L * .5 + r * .35)], m, "z", 24); [tor(o, (x, y, z + q), r + .0005, .0036, "laton", "z", 24, 6) for q in (-L * .4, L * .4)]
    o.cil((x, y, z + L * .5 + r * .5), r * .34, r * .5, "grafito", "z", 14); visor_nivel(o, (x, y - r - .004, z - L * .3), (x, y - r - .004, z + L * .3), .0062, nivel)


def moc_asalto(o):
    """Radio con antena y la esterilla."""
    S = mochila(o); cascara(o, tramo(S, -.14, -.05, .06), "jade", 206, 334, .009, 18, 4.); p = (0, -.128, -.0); rombo(o, disco(p, (1, 0, 0), (0, 0, 1), .034), "blanco", .0015, "marca"); esterilla(o, .142)
    o.caja((.118, -.058, -.02), (.05, .07, .17), "grafito", b=.01); [o.cil((.146, -.075 + i * .03, .02), .009, .008, "laton" if i else "acero", "x", 14, b=.002) for i in range(2)]; o.caja((.1445, -.06, -.03), (.003, .04, .024), "agua", b=.001); o.cil((.12, -.05, .1), .008, .07, "goma", "z", 12); o.cil((.12, -.05, .33), .0028, .42, "grafito", "z", 6); o.cil((.12, -.05, .545), .005, .016, "naranja", "z", 8); manguera(o, [(-.1, -.06, -.12), (-.15, -.04, -.1), (-.16, -.01, -.02), (-.12, .02, .05)], .009)


def moc_antitanque(o):
    """Tres cargas de presión en su cuna."""
    o.caja((0, -.024, -.01), (.23, .046, .28), "gris", b=.014)
    for x in (-.076, 0, .076):
        torno(o, (x, -.092, .0), [(.016, -.18), (.03, -.168), (.033, -.14), (.033, .12), (.03, .15), (.02, .19), (.008, .215), (.0005, .22)], "jade" if x else "marfil", "z", 20); [o.cil((x, -.092, z), .0348, .014, "laton", "z", 20, b=.002) for z in (-.12, .1)]; o.cil((x, -.092, -.0), .0338, .05, "jade2" if x else "jade", "z", 20); [caja(o, (x, -.092, -.18), (.078, .003, .04), "acero", r=rot("z", 45 + 90 * k)) for k in (0, 1)]; o.caja((x, -.127, .06), (.012, .004, .02), "luz", b=.001)
    for z in (-.085, .066): o.caja((0, -.088, z), (.248, .084, .018), "correa", b=.004); o.caja((.05, -.132, z), (.03, .006, .026), "laton", b=.002)
    c = V((0, -.055, .215)); tor(o, c, .05, .0062, "naranja", "y", 26, 7); [o.tubo([c, c + V([math.cos(a) * .05, 0, math.sin(a) * .05])], .0045, "naranja", 6) for a in (math.pi * 2 * i / 5 for i in range(5))]; o.cil(c, .012, .02, "grafito", "y", 14); o.tubo([(0, -.04, .13), (0, -.045, .215)], .008, "acero", 8)


def moc_apoyo(o):
    """Los dos tanques de agua que enfrían la ametralladora."""
    o.caja((0, -.03, -.03), (.2, .05, .27), "gris", b=.014); [tanque(o, s * .068, -.105, -.01, .056, .25, "jade", .72 if s > 0 else .5) for s in (1, -1)]; o.tubo(suave([(.068, -.105, .175), (.05, -.105, .2), (-.05, -.105, .2), (-.068, -.105, .175)], 4), .009, "acero", 8); tor(o, (0, -.108, .2), .024, .0045, "naranja", "y", 20, 6)
    for z in (-.1, .06): o.caja((0, -.1, z), (.25, .02, .02), "correa", b=.004)
    P = suave([(.06, -.09, -.16), (.15, -.06, -.2), (.215, .04, -.21), (.175, .16, -.18), (.115, .24, -.09)], 5); o.tubo(P, .0165, "goma", 8); [tor(o, p, .0172, .003, "laton", "y", 12, 6) for p in P[3:-2:3]]; o.cil((-.15, -.06, -.12), .024, .1, "marfil", "z", 16, b=.006)


def moc_tirador(o):
    """Carga de montaña: morral, esterilla, la soga y el banderín del relevamiento."""
    S = mochila(o, .12, -.18, .1, .062, "lona"); [o.caja((s * .055, -.137, -.04), (.02, .008, .25), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .055, -.143, .0), (.028, .006, .018), "laton", b=.002) for s in (1, -1)]; o.caja((0, -.146, -.08), (.13, .045, .1), "lona", b=.016); esterilla(o, .148, m="nieve")
    c = V((.155, -.07, -.05)); [tor(o, c + V([.012 * (i % 3), 0, 0]), .062 - .008 * (i // 3), .0065, "naranja", "x", 24, 7) for i in range(6)]
    x = -.135; [o.cil((x, -.06, -.1 + i * .16), .0062 - .0008 * i, .16, "grafito" if i % 2 else "naranja", "z", 8) for i in range(4)]; F = lambda u, v, d: V([x - .004 - .13 * (1 - u), -.06 + d + .012 * math.sin(u * 5), .37 + .085 * v]); H = lienzo(o, F, "nieve", 6, 3, .003); [rombo(o, lambda X, Y, d, s=s: F(.5 + X * .26 * s, .5 + Y * .36, s * (.0017 + d)) , "marca", .0002, None) for s in (-1, 1)]


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], "goma", 14, 3.); piel(o, [(-.112, 0, 0, .017, .0235), (-.1, 0, 0, .0185, .0255)], "jade2", 14, 3.); o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "acero", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "laton")


def carcasa(o, S, n=22, m="jade", nivel=(.3, .7), e=3.2):
    """Cuerpo liso como canto rodado, con juntas, el visor de nivel a cada lado y rejillas."""
    piel(o, S, m, n, e, "y"); y0, y1 = S[0][0], S[-1][0]; T = [s[:5] for s in S]; P = lambda y, a, d: (lambda p: (p[0], y, p[1]))(punto(T, y, a, d, e)); Y = lambda k: y0 + (y1 - y0) * k
    for k in (.24, .78): cascara(o, [corte(T, Y(k) - .003), corte(T, Y(k) + .003)], "laton", 0, 359.9, .0012, 26, e, "y", .0004)
    for s in (1, -1): a = 8 if s > 0 else 172; visor_nivel(o, P(Y(nivel[0]), a, .001), P(Y(nivel[1]), a, .001), .0046, .6); [o.caja(P(Y(.84) + i * .014, -14 if s > 0 else 194, .0004), (.003, .007, .014), "negro", b=.001) for i in range(3)]


def camisa(o, y0, y1, z, r, m="gris", n=5): o.cil((0, (y0 + y1) / 2, z), r, y1 - y0, m, "y", 20, b=.003); [o.torno((0, y0 + (y1 - y0) * (i + .5) / n, z), [(r, -.005), (r * 1.14, -.0035), (r * 1.14, .0035), (r, .005)], "laton" if i in (0, n - 1) else m, "y", 20) for i in range(n)]
def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.045), (r * 1.7, -.04), (r * 1.7, .012), (r * 1.45, .02), (r * .85, .02), (r * .8, .008)], "grafito", "y", 18); [o.caja((s * r * 1.68, y - .028 + i * .012, z), (.003, .006, r * 1.6), "negro", b=.001) for i in range(3) for s in (1, -1)]


def arma_asalto(o):
    carcasa(o, [(-.25, 0, -.01, .016, .044), (-.2, 0, -.002, .021, .05), (-.12, 0, .006, .02, .034), (-.05, 0, .009, .0235, .04), (.1, 0, .012, .0255, .044), (.2, 0, .012, .0235, .036), (.32, 0, .012, .0195, .026), (.35, 0, .012, .014, .019)]); o.caja((0, -.256, -.012), (.034, .014, .1), "goma", b=.005); mango(o); camisa(o, .34, .43, .012, .0125, "gris", 4); o.cil((0, .46, .012), .0095, .09, "acero", "y", 14); boca(o, .505, .0095)
    o.mover(mat(rot("x", -9), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0135, .031), (-.03, 0, 0, .0135, .031), (.01, 0, 0, .0135, .031)], "grafito", 14, 4.), piel(o, [(-.16, 0, .009, .0155, .034), (-.145, 0, .008, .0155, .034)], "jade2", 14, 4.), [o.caja((s * .0137, .003, -.07), (.002, .012, .08), "agua", b=.0008) for s in (1, -1)])); o.volver()
    o.caja((0, .07, .061), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .094); piel(o, [(.18, 0, -.024, .012, .01), (.2, 0, -.026, .015, .014), (.28, 0, -.022, .015, .013), (.3, 0, -.018, .011, .009)], "goma", 14, 3., "y")


def arma_antitanque(o):
    """Lanzador Vertedero: recipiente a presión con su volante."""
    z = .07; torno(o, (0, 0, z), [(.044, -.38), (.054, -.365), (.058, -.33), (.058, .36), (.062, .39), (.068, .43), (.07, .47), (.064, .49), (.054, .485), (.052, .44)], "jade", "y", 30); o.torno((0, -.36, z), [(.04, .02), (.046, .0), (.068, -.055), (.062, -.055)], "gris", "y", 26, cerrado=True); o.cil((0, .465, z), .054, .006, "negro", "y", 24)
    for y in (-.32, -.12, .06, .33): o.torno((0, y, z), [(.056, -.011), (.063, -.009), (.063, .009), (.056, .011)], "laton" if y in (-.12, .06) else "gris", "y", 30); [o.bulon((math.cos(a) * .061, y, z + math.sin(a) * .061), (math.cos(a), 0, math.sin(a)), "acero", .006, .004) for a in (math.pi * k / 4 for k in range(8))] if y in (-.32, .33) else None
    o.cil((0, .195, z), .0592, .2, "marfil", "y", 30, b=.001)
    for s in (1, -1): presa(o, disco((s * .0598, .195, z), (0, s, 0), (0, 0, 1), .032)); visor_nivel(o, (s * .061, -.085, z), (s * .061, .03, z), .007, .8)
    suelto(o, lambda: o.torno((0, .43, z), [(.03, -.06), (.042, -.02), (.045, .03), (.04, .07), (.024, .105), (.0005, .118)], "marfil", "y", 22)); c = V((.0, -.22, z + .085)); tor(o, c, .034, .005, "naranja", "z", 22, 7); [o.tubo([c, c + V([math.cos(a) * .034, math.sin(a) * .034, 0])], .0038, "naranja", 6) for a in (2 * math.pi * i / 5 for i in range(5))]; o.tubo([(0, -.22, z + .05), c], .007, "acero", 10)
    mango(o); o.caja((0, .0, .008), (.034, .15, .026), "grafito", b=.007); o.caja((0, .25, -.02), (.03, .04, .075), "goma", b=.008); o.caja((0, -.2, .0), (.05, .15, .03), "goma", b=.01); o.caja((-.092, .06, .1), (.05, .13, .075), "gris", b=.01); lente(o, (-.092, .13, .106), .022, .02, "laton", "agua"); o.caja((-.092, .06, .143), (.03, .08, .012), "jade2", b=.003)


def arma_apoyo(o):
    """Corriente: camisa de agua gorda, a la vieja usanza, con la manguera que vuelve al tanque."""
    carcasa(o, [(-.28, 0, -.012, .02, .046), (-.2, 0, -.004, .031, .057), (-.08, 0, .002, .04, .058), (.1, 0, .004, .042, .06), (.18, 0, .006, .036, .05)], 24, "jade", (.42, .72)); o.caja((0, -.286, -.014), (.04, .014, .108), "goma", b=.005); mango(o, -.06); z = .012
    o.torno((0, 0, z), [(.03, .17), (.045, .185), (.046, .21), (.046, .49), (.04, .51), (.02, .525)], "gris", "y", 26); [o.torno((0, y, z), [(.045, -.007), (.05, -.005), (.05, .005), (.045, .007)], "laton", "y", 26) for y in (.2, .5)]; [visor_nivel(o, (s * .047, .25, z + .01), (s * .047, .45, z + .01), .0072, .7) for s in (1, -1)]; [o.torno((0, .225 + i * .04, z), [(.046, -.004), (.048, 0), (.046, .004)], "gris", "y", 24) for i in range(7)]
    o.cil((0, .59, z), .0135, .16, "acero", "y", 16); boca(o, .68, .0135, z); manguera(o, [(.0, .46, z - .045), (.03, .43, -.08), (.05, .34, -.1), (.055, .25, -.09), (.04, .2, -.05)], .0095)
    o.caja((-.062, .04, -.02), (.06, .15, .1), "grafito", b=.012); suelto(o, lambda: (piel(o, [(-.15, 0, .03, .04, .068), (-.14, 0, .03, .045, .073), (-.055, 0, .03, .045, .073), (-.045, 0, .03, .04, .068)], "jade2", 22, 3.6), o.caja((0, .03, -.06), (.094, .15, .012), "laton", b=.003), [o.caja((s * .0455, .03, -.1), (.003, .09, .02), "agua", b=.001) for s in (1, -1)]))
    for s in (1, -1): o.tubo([(s * .02, .54, -.02), (s * .036, .42, -.05), (s * .04, .3, -.052)], .0056, "acero", 8)
    o.tubo(suave([(0, .0, .062), (0, .01, .108), (0, .13, .108), (0, .14, .06)], 4), .0095, "goma", 8); mira(o, -.07, .1, .015, .06); o.caja((0, -.07, .076), (.018, .05, .02), "grafito", b=.003)


def arma_tirador(o):
    """Nivel: caño largo encamisado y la burbuja arriba para no errarle a la horizontal."""
    carcasa(o, [(-.33, 0, -.02, .016, .046), (-.27, 0, -.014, .021, .051), (-.17, 0, .003, .019, .028), (-.05, 0, .01, .022, .036), (.1, 0, .012, .0235, .038), (.24, 0, .012, .021, .029), (.38, 0, .012, .0165, .02)], 22, "jade", (.56, .74)); o.caja((0, -.336, -.02), (.034, .014, .106), "goma", b=.005); o.caja((0, -.21, .034), (.026, .1, .022), "goma", b=.007); mango(o)
    camisa(o, .37, .56, .012, .0145, "gris", 6); o.cil((0, .7, .012), .0102, .3, "acero", "y", 16); [o.torno((0, y, .012), [(.0105, -.008), (.0145, -.006), (.0145, .006), (.0105, .008)], "laton", "y", 18) for y in (.64, .74)]; boca(o, .875, .0102)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "grafito", b=.006), o.caja((0, .09, -.084), (.028, .064, .012), "jade2", b=.003))); o.caja((0, .03, .054), (.016, .22, .012), "grafito", b=.003); mira(o, .03, .095, .022, .2); [o.caja((0, y, .07), (.02, .022, .024), "gris", b=.003) for y in (-.02, .08)]; visor_nivel(o, (-.024, .16, .062), (.024, .16, .062), .006, .5)
    for s in (1, -1): o.tubo([(s * .014, .4, -.014), (s * .026, .53, -.028), (s * .028, .62, -.03)], .0052, "acero", 8)


def construir(): return C.armar(globals(), (C.tela, torso, cadera, pierna, brazo, unicos), ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"))
