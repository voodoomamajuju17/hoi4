"""Legionarios del NRE para el shooter: gente con armadura segmentada de cerámica marfil sobre malla gris, paño carmesí,
cuero y oro viejo. Mismas ideas que NRE_infanteria (casco con respirador, hombreras de láminas, águila al pecho, faldellín),
modeladas para verlas de cerca sobre el esqueleto común, el mismo de efe_infantes.py (los faldones son acá el faldellín).
"""
import math
import numpy as np
from base import Obra, V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, lente, CLASES, SITIO
from efe_infantes import interp, punto, suave, trapo, ribete, placa, bolsillo, dedo, mira, TRONCO, CRANEO

ESC = 8.
MATS = {
    "malla": dict(c=(62, 58, 57), c2=(50, 47, 47), cm=.4, cu=.5, cb=.3, r=.9, me=0., g=.12, s=.8, ba=.1, fi=(104, 98, 94)),
    "pano": dict(c=(104, 22, 28), c2=(82, 17, 23), cm=.6, cu=.5, cb=.3, r=.9, me=0., g=.12, s=.85, ba=.08, fi=(150, 60, 58)),
    "marfil": dict(c=(208, 200, 180), c2=(196, 186, 164), cm=.7, cu=.5, cb=.2, r=.44, me=.02, g=.5, s=.8, ba=.05, pan=1.2, pl=.2, fi=(150, 132, 100)),
    "marfil2": dict(c=(168, 158, 138), r=.5, me=.02, g=.5, s=.8, ba=.05, fi=(116, 102, 80)),
    "laca": dict(c=(112, 18, 28), c2=(90, 15, 24), cm=.8, cu=.5, cb=.2, r=.38, me=.08, g=.55, s=.8, ba=.05, pan=1., pl=.25, fi=(176, 120, 88)),
    "oro": dict(c=(158, 112, 54), r=.36, me=.85, g=.45, s=.85, ba=0., fi=(224, 180, 106)),
    "cuero": dict(c=(78, 42, 30), c2=(62, 33, 25), cm=1.2, cu=.5, cb=.15, r=.68, me=0., g=.45, s=.9, ba=.2, fi=(142, 92, 62)),
    "correa": dict(c=(52, 32, 26), r=.8, me=0., g=.3, s=.6, ba=0., fi=(110, 74, 52)),
    "crin": dict(c=(164, 26, 38), c2=(126, 18, 30), cm=.25, cu=.5, cb=.2, r=.88, me=0., g=.05, s=.8, ba=0., fi=(206, 70, 70)),
    "pelo": dict(c=(122, 116, 108), c2=(78, 74, 72), cm=.35, cu=.5, cb=.25, r=.95, me=0., g=.05, s=.9, ba=.05, fi=(176, 170, 160)),
    "acero": dict(c=(116, 114, 112), r=.32, me=.88, g=.45, s=.6, ba=0.),
    "grafito": dict(c=(44, 42, 48), r=.46, me=.5, g=.6, s=.6, ba=0., fi=(130, 124, 118)),
    "goma": dict(c=(28, 27, 29), r=.85, me=0., g=.25, s=.8, ba=.35, fi=(62, 60, 60)),
    "guante": dict(c=(44, 40, 44), r=.84, me=0., g=.3, s=.8, ba=0., fi=(92, 84, 86)),
    "tez": dict(c=(170, 120, 92), r=.58, me=0., g=0., s=.35, ba=0.),
    "vidrio": dict(c=(20, 15, 26), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 186, 84), r=.2, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(255, 172, 72), r=.3, g=0., s=0., ba=0., em=.6),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "insignia": dict(c=(186, 138, 66), r=.38, me=.65, g=0., s=.4, ba=0., pin=True),
    "negro": dict(c=(12, 11, 13), r=.85, g=0., s=0., ba=0.),
}
MATS["bronce"] = MATS["oro"]             # así lo llaman las piezas compartidas con la EFE
F = [(q, 0, 0, a, b) for q, a, b in ((.6, .2, .166), (.7, .186, .152), (.82, .17, .134), (.93, .154, .116), (1.02, .146, .108))]


def aguila(o, c, ux, uy, R, m="insignia", e=.003):
    """Águila de frente con las alas en alto, en el plano ux-uy: contorno espejado con un poco de lomo."""
    c, ux, uy = V(c, float), V(ux, float), V(uy, float); n = np.cross(ux, uy); n /= np.linalg.norm(n)
    P = [(0, -.78), (.17, -.86), (.13, -.5), (.24, -.3), (.42, -.34), (.4, -.14), (.62, -.12), (.6, .08), (.82, .14), (.78, .36), (1., .5), (.94, .84), (.72, .62), (.5, .46), (.3, .4), (.2, .44), (.16, .62), (.02, .74)]
    for s in (1, -1):
        v = [c + (ux * x * s + uy * y) * R for x, y in P]; k = len(v); L = [c + uy * y * R + n * e for y in (-.7, -.2, .3, .66)]
        v += L; f = [(0, 1, 2), (k, 0, 2), (k, 2, 3), (k + 1, k, 3), (k + 1, 3, 5), (3, 4, 5), (k + 1, 5, 7), (5, 6, 7), (k + 1, 7, 9), (7, 8, 9), (k + 1, 9, 13), (9, 10, 11), (9, 11, 12), (9, 12, 13), (k + 1, 13, 14), (k + 2, k + 1, 14), (k + 2, 14, 15), (k + 2, 15, 16), (k + 3, k + 2, 16), (k + 3, 16, 17)]
        o.malla(v, f if s > 0 else [q[::-1] for q in f], m)


def corona(o, c, ux, uy, R, m="insignia", hojas=8): o.laurel(c, ux, uy, R, m, e=.0015, hojas=hojas)


# -- cuerpo común --------------------------------------------------------------------------------------------
def torso(o):
    o.en("tronco", "torso~"); trapo(o, TRONCO, "malla", 34, 2.5, .016, [(1.1, .003, .05), (1.4, .0015, .06)])
    # lorica: aros de atrás adelante, cada uno pisa al de abajo; los de la cintura acompañan la tela
    for i in range(5):
        z = 1.062 + i * .036; S = [(k, x, y, a + .006 + i * .0012, b + .006 + i * .0012) for k, x, y, a, b in (interp(TRONCO, q) for q in (z - .008, z + .014, z + .034))]
        for a0, a1 in ((-86, 86), (94, 266)): cascara(o, S, "marfil", a0 + 90, a1 + 90, .009, 24, 2.5, labio=.003)
        ribete(o, S, z - .006, 5, 175, .0024, "oro", .008, 2.5, 22)
        for a in (84, 96): p = V(punto(S, z + .012, a, .0095, 2.5)); o.bulon(p, (0, 1, 0), "oro", .0055, .004)
        o.caja((0, S[1][4] + S[1][2] + .009, z + .012), (.03, .004, .009), "cuero", b=.001)
    o.en("pecho", "chest")
    P = [interp(TRONCO, z) for z in (1.236, 1.27, 1.32, 1.37, 1.415, 1.446)]; P = [(z, x, y + .004, a + .002, b + .007) for z, x, y, a, b in P]
    placa(o, P, "marfil", 24, 156, .015, 28, 2.5, "oro", .0036); placa(o, P, "marfil", 206, 334, .014, 26, 2.5, "oro", .0032)
    cascara(o, [P[0], (1.255, *interp(P, 1.255)[1:])], "laca", 26, 154, .0185, 24, 2.5)
    aguila(o, (0, P[2][4] + P[2][2] + .0165, 1.345), (-1, 0, 0), (0, 0, 1), .078, "insignia", .006)
    for s in (1, -1):     # canales del peto y medallas
        o.tubo([punto(P, z, g if s > 0 else 180 - g, .0155, 2.5) for z, g in suave([(1.262, 40), (1.31, 34), (1.37, 34), (1.425, 46)], 5)], .0026, "oro", 6)
        q = V(punto(P, 1.292, 90 - s * 26, .0165, 2.5)); o.torno(q, [(.0005, .003), (.008, .003), (.0115, .001), (.0115, -.003)], "oro", "y", 16, tapas=False)
        o.tubo(suave([(s * .085, .13, 1.43), (s * .09, .102, 1.48), (s * .094, .03, 1.5), (s * .09, -.05, 1.488), (s * .082, -.112, 1.42)], 4), .0125, "cuero", 6); o.caja((s * .088, .15, 1.434), (.032, .01, .024), "oro", b=.003)
    for i in range(5): z = 1.265 + i * .036; o.caja((0, interp(P, z)[2] - interp(P, z)[4] - .015, z), (.036 - .003 * abs(i - 2), .018, .024), "oro" if i % 2 else "marfil2", b=.005)
    o.en("pecho_l", "chest"); o.caja((-.118, .134, 1.4), (.034, .024, .058), "grafito", b=.006); o.cil((-.128, .132, 1.45), .0045, .05, "goma", "z", 8); o.caja((-.118, .1475, 1.412), (.018, .003, .006), "luz")
    # focale: pañuelo al cuello, con el nudo adelante
    o.en("focale", "chest"); trapo(o, [(1.462, 0, -.002, .108, .09), (1.482, 0, .0, .1, .086), (1.51, 0, .0, .084, .078), (1.535, 0, .002, .072, .07), (1.552, 0, .002, .064, .064)], "pano", 28, 2.1, .009, [(1.49, .005, .03), (1.53, .003, .02)])
    piel(o, [(1.44, .006, .108, .02, .01), (1.46, .003, .1, .026, .014), (1.485, 0, .092, .018, .014), (1.5, 0, .084, .012, .01)], "pano", 14, 2.2); o.torno((0, .102, 1.488), [(.0005, .012), (.009, .011), (.0115, .006), (.0115, -.004)], "oro", "y", 14, tapas=False)


def cadera(o):
    o.en("cadera", "hips"); piel(o, [(.86, 0, 0, .05, .06), (.89, 0, 0, .1, .088), (.94, 0, 0, .142, .104), (1.0, 0, 0, .143, .105), (1.04, 0, 0, .134, .1)], "malla", 30, 2.4)
    B = [(1.006, 0, 0, .15, .112), (1.03, 0, 0, .152, .114), (1.056, 0, 0, .149, .111)]; cascara(o, B, "cuero", 0, 359.9, .008, 36, 2.5)
    for z in (1.008, 1.054): ribete(o, B, z, 0, 359.9, .0028, "oro", .008, 2.5, 40)
    for i in range(18):
        g = i * 20 + 10
        if 74 < g < 106: continue
        p = V(punto(B, 1.031, g, .0085, 2.5)); w = math.radians(g); o.bulon(p, (math.cos(w), math.sin(w), 0), "oro", .0085, .003)
    o.torno((0, .125, 1.031), [(.0005, .008), (.012, .0075), (.02, .005), (.03, .003), (.032, -.002), (.032, -.01)], "oro", "y", 26, tapas=False); corona(o, (0, .1295, 1.031), (-1, 0, 0), (0, 0, 1), .021, hojas=7)
    o.en("bolsas", "hips")
    for x, a in ((.088, -26), (-.088, 26)): bolsillo(o, (x, .104, .995), (.046, .032, .08), "cuero", a, "oro")
    bolsillo(o, (.09, -.094, .99), (.082, .046, .092), "cuero", 200, "oro"); bolsillo(o, (-.09, -.094, .985), (.09, .05, .1), "pano", 160, "oro")
    for y in (.016, -.034): o.cil((.168, y, .982), .019, .05, "laca", "z", 12, b=.008); o.cil((.168, y, 1.013), .009, .014, "oro", "z", 8, b=.002); o.caja((.179, y, .998), (.004, .008, .036), "acero", b=.001)
    o.en("cingulo", "hips")                    # tiras con medallas al frente
    for i, x in enumerate((-.03, -.01, .01, .03)):
        L = .13 - .012 * abs(i - 1.5); y = .118 - .0006 * i; o.caja((x, y, 1.0 - L / 2), (.0165, .006, L), "cuero", b=.0015)
        for k in range(4): o.bulon((x, y + .0035, .985 - k * .026), (0, 1, 0), "oro", .005, .0025)
        o.caja((x, y, 1.0 - L - .006), (.018, .008, .014), "oro", b=.003)


def faldellin(o):
    """Faldellín: paño carmesí abajo y pteruges de cuero encima, sobre los cuatro huesos que cuelgan de la cintura."""
    for h, a0, a1 in (("faR", 8, 68), ("fpR", 272, 354)):
        o.en("faldon_" + h[1], h + "~"); K, N = 12, 14; v = []
        for c in (0, 1):
            for j in range(K + 1):
                z = .7 + .32 * j / K; q = (1.02 - z) / .32
                for i in range(N + 1):
                    a = a0 + (a1 - a0) * i / N; d = .006 * q * math.sin(i * 1.7 + a0) + .003 * q * math.sin(i * 3.1 + j * .4) - .004; x, y, _ = punto(F, z, a, d + (.005 if c else 0), 2.5); v.append((x, y, z))
        n = N + 1; q = lambda c, j, i: c * (K + 1) * n + j * n + i; f = []
        for j in range(K):
            for i in range(N): f += [(q(1, j, i), q(1, j, i + 1), q(1, j + 1, i + 1), q(1, j + 1, i)), (q(0, j, i), q(0, j + 1, i), q(0, j + 1, i + 1), q(0, j, i + 1))]
            f += [(q(1, j, 0), q(1, j + 1, 0), q(0, j + 1, 0), q(0, j, 0)), (q(0, j, N), q(0, j + 1, N), q(1, j + 1, N), q(1, j, N))]
        for i in range(N): f += [(q(0, 0, i), q(0, 0, i + 1), q(1, 0, i + 1), q(1, 0, i)), (q(1, K, i), q(1, K, i + 1), q(0, K, i + 1), q(0, K, i))]
        cerrar(o, v, f, "pano"); o.tubo([V(v[q(1, 1, i)]) * [1.004, 1.004, 1] for i in range(N + 1)], .0026, "oro", 5)
        m = max(3, round((a1 - a0) / 13.5)); w = (a1 - a0) / m
        for i in range(m):
            b0, b1 = a0 + i * w + .9, a0 + (i + 1) * w - .9; zz = (.775 if i % 2 else .765, .85, .93, 1.02); S = [(z, *interp(F, z)[1:]) for z in zz]
            cascara(o, S, "cuero", b0, b1, .0062 + .0018 * (i % 2), 4, 2.5, labio=.0015); g = (b0 + b1) / 2; W = math.radians(g); N3 = (math.cos(W), math.sin(W), 0)
            cascara(o, [(zz[0] - .012, *interp(F, zz[0] - .012)[1:]), (zz[0] + .01, *interp(F, zz[0] + .01)[1:])], "oro", b0, b1, .009, 4, 2.5, labio=.002)
            for z in (.81, .87, .93): o.bulon(punto(F, z, g, .0075 + .0018 * (i % 2), 2.5), N3, "oro", .0062, .003)


def pierna(o):
    x = .1
    o.en("pernera", "pierna~R")
    trapo(o, [(.17, x, 0, .05, .054), (.2, x, 0, .058, .064), (.34, x, -.004, .058, .069), (.42, x, -.006, .06, .07), (.5, x, .002, .057, .063), (.56, x, .004, .061, .067), (.68, x, .004, .071, .08), (.82, x + .002, .002, .079, .091), (.92, x + .002, 0, .077, .091), (.975, x - .004, 0, .062, .08)], "malla", 24, 2.2, .015, [(.21, .002, .04), (.5, .0034, .06), (.88, .0028, .07), (.6, .002, .05)])
    o.en("muslo", "thR")
    M = [(.63, x + .004, .004, .072, .081), (.69, x + .004, .004, .077, .086), (.75, x + .004, .004, .08, .09), (.79, x + .004, .003, .082, .092)]
    placa(o, M, "marfil", 8, 128, .011, 18, canto="oro", r=.003); cascara(o, [(z, *interp(M, z)[1:]) for z in (.675, .7, .725)], "laca", 30, 106, .0135, 12, 2.4)
    for z in (.655, .77): cascara(o, [(z - .009, *interp(M, z)[1:]), (z + .009, *interp(M, z)[1:])], "cuero", 128, 368, .004, 20, 2.4)
    o.en("rodilla", "shR")
    R = [(.45, x, .012, .056, .066), (.485, x, .016, .062, .075), (.525, x, .018, .064, .08), (.562, x, .014, .06, .074), (.592, x, .008, .05, .06)]
    placa(o, R, "marfil", 22, 158, .013, 16, canto="oro"); c = punto(R, .522, 90, .012); o.torno(c, [(.0005, .012), (.012, .01), (.02, .004), (.023, -.004)], "oro", "y", 18, tapas=False)
    for z in (.485, .55): cascara(o, [(z - .007, *interp(R, z)[1:]), (z + .007, *interp(R, z)[1:])], "cuero", 158, 382, .003, 18, 2.3)
    C = [(.2, x, .006, .058, .071), (.24, x, .004, .061, .075), (.3, x, .003, .063, .077), (.37, x, .002, .066, .08), (.438, x, .004, .062, .075)]
    placa(o, C, "marfil", 10, 170, .011, 20, canto="oro"); cascara(o, C, "marfil2", 83, 97, .019, 4, 2.4)          # greba con el filo marcado
    for z in (.27, .36): cascara(o, [(z - .009, *interp(C, z)[1:]), (z + .009, *interp(C, z)[1:])], "cuero", 170, 370, .004, 18, 2.3)
    corona(o, V(punto(C, .395, 58, .0125, 2.4)), (-math.sin(math.radians(58)), math.cos(math.radians(58)), 0), (0, 0, 1), .013, hojas=6)
    o.en("cana", "shR"); piel(o, [(.085, x, -.004, .046, .056), (.12, x, -.006, .047, .054), (.17, x, -.006, .052, .059), (.22, x, -.006, .058, .065)], "cuero", 22, 2.3)
    o.en("bota", "ftR")
    piel(o, [(-.078, x, .052, .036, .034), (-.06, x, .06, .044, .05), (-.02, x, .066, .047, .056), (.03, x, .064, .049, .052), (.08, x, .052, .052, .038), (.13, x, .044, .054, .03), (.17, x, .038, .048, .024), (.193, x, .03, .034, .014)], "goma", 22, 2.5, "y")
    piel(o, [(.128, x, .042, .056, .031), (.172, x, .037, .05, .025), (.197, x, .029, .036, .015)], "marfil2", 20, 2.6, "y")
    for i in range(4): y = -.01 + i * .034; cascara(o, [(y - .008, x, .06 - i * .006, .0495 + .001 * i, .056 - i * .0075), (y + .008, x, .058 - i * .006, .05 + .001 * i, .054 - i * .0075)], "cuero", -10, 190, .004, 14, 2.4, "y", .001)
    cascara(o, [(.0, x, .058, .05, .055), (.1, x, .046, .055, .036)], "cuero", 84, 96, .007, 3, 2.4, "y", .001)
    piel(o, [(-.086, x, .012, .04, .012), (-.05, x, .012, .05, .013), (.02, x, .012, .05, .013), (.1, x, .012, .058, .013), (.165, x, .012, .052, .013), (.202, x, .014, .032, .011)], "goma", 20, 4., "y"); [o.caja((x, -.07 + i * .035, .007), (.1 + .012 * (2 < i < 7), .014, .014), "goma", b=.003) for i in range(8)]


def brazo(o):
    x = .2
    o.en("manga", "brazo~R")
    trapo(o, [(.895, x, 0, .034, .038), (.94, x, 0, .038, .043), (1.02, x, 0, .043, .048), (1.1, x, 0, .045, .049), (1.14, x, 0, .045, .048), (1.22, x, 0, .051, .056)], "malla", 22, 2.2, .014, [(1.14, .0034, .055), (.94, .002, .04)], fase=1.)
    trapo(o, [(1.196, x, 0, .056, .061), (1.21, x, 0, .06, .066), (1.26, x, 0, .057, .063), (1.33, x - .003, 0, .055, .063), (1.4, x - .01, 0, .058, .067), (1.45, x - .024, -.002, .054, .062), (1.485, x - .044, -.004, .036, .046)], "pano", 22, 2.2, .014, [(1.21, .004, .03), (1.32, .003, .06)], fase=2.)
    o.en("ruedo", "uaR"); tor(o, (x, 0, 1.2), .0605, .0026, "oro", n=22, k=5)
    # hombrera de cuatro láminas que se pisan, la de arriba con canto de oro grueso
    o.en("hombro", "uaR"); H = [(1.3, x + .008, 0, .064, .078), (1.35, x + .008, 0, .07, .085), (1.4, x + .004, 0, .072, .087), (1.44, x - .006, 0, .066, .081), (1.47, x - .022, 0, .052, .067), (1.494, x - .042, 0, .03, .044)]
    for i, (z0, z1, k) in enumerate(((1.262, 1.31, .94), (1.3, 1.352, .985), (1.342, 1.398, 1.03))):
        S = [(z, a, b, c * k, d * k) for z, a, b, c, d in ((q, *interp(H, max(q, 1.3))[1:]) for q in (z0, (z0 + z1) / 2, z1))]; cascara(o, S, "marfil", -86, 86, .0095, 20, 2.4, labio=.003); ribete(o, S, z0 + .002, -86, 86, .003, "oro", .008, 2.4, 20)
        for g in (-60, 0, 60): w = math.radians(g); o.bulon(punto(S, (z0 + z1) / 2 - .006, g, .0095, 2.4), (math.cos(w), math.sin(w), 0), "oro", .005, .003)
    T = [(z, a, b, c + .016, d + .016) for z, a, b, c, d in ((q, *interp(H, q)[1:]) for q in (1.386, 1.41, 1.44, 1.47, 1.494))] + [(1.51, x - .052, 0, .012, .018)]; piel(o, T, "marfil", 28, 2.4); ribete(o, T, 1.389, 0, 359, .0048, "oro", .001, 2.4, 30)
    cascara(o, T[1:4], "laca", -18, 18, .003, 8, 2.4, labio=.001)
    o.en("codo", "laR")
    A = [(.915, x, .002, .039, .045), (.96, x, .002, .045, .051), (1.03, x, .002, .049, .055), (1.08, x, .0, .049, .054)]
    placa(o, A, "marfil", -100, 100, .009, 20, canto="oro", r=.0028); cascara(o, [(z, *interp(A, z)[1:]) for z in (.975, 1., 1.025)], "laca", -70, 70, .0115, 14, 2.4, labio=.001)
    for z in (.935, 1.055): cascara(o, [(z - .008, *interp(A, z)[1:]), (z + .008, *interp(A, z)[1:])], "cuero", 100, 260, .004, 14, 2.3)
    o.torno((x, -.044, 1.135), [(.034, .012), (.036, .0), (.026, -.014), (.01, -.02)], "marfil2", "y", 16)
    piel(o, [(.862, x, 0, .027, .03), (.88, x, 0, .034, .038), (.905, x, 0, .04, .045), (.912, x, 0, .038, .042)], "cuero", 18, 2.3); tor(o, (x, 0, .9), .041, .004, "oro", n=18)
    piel(o, [(.802, x + .004, 0, .02, .034), (.815, x + .004, 0, .024, .039), (.84, x + .003, 0, .025, .038), (.868, x, 0, .024, .03)], "guante", 18, 2.7)
    piel(o, [(.812, x + .024, 0, .006, .034), (.835, x + .026, 0, .008, .035), (.856, x + .022, 0, .006, .026)], "marfil", 14, 3.); [o.caja((x + .026, dy, .811), (.014, .0125, .014), "marfil2", b=.004) for dy in (.027, .009, -.009, -.027)]
    for i, dy in enumerate((.027, .009, -.009, -.027)): dedo(o, (x + .012, dy, .808), (0, 0, -1), (-1, 0, 0), .078 - .004 * abs(i - 1), .0096)
    dedo(o, (x - .008, .036, .842), (-.4, .25, -1), (-1, 0, -.2), .066, .0105)


def unicos(o):
    """Lo que va de un solo lado: pistolera a la derecha y gladio envainado a la izquierda."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.2, .01, .72))); o.caja((0, 0, 0), (.036, .07, .15), "cuero", b=.01); o.caja((.004, -.004, .085), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .05), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .052), (1, 0, 0), "oro", .006, .003); o.volver()
    o.en("gladio", "thL"); o.mover(mat(rot("x", -14), (-.212, -.02, .76)))
    piel(o, [(-.24, 0, 0, .004, .006), (-.215, 0, 0, .009, .02), (-.17, 0, 0, .012, .029), (.12, 0, 0, .013, .031), (.13, 0, 0, .012, .03)], "laca", 16, 3.4)
    for z, h in ((-.2, .03), (-.05, .016), (.115, .03)): k = .72 if z < -.1 else 1; piel(o, [(z - h / 2, 0, 0, .0148 * k, .033 * k), (z + h / 2, 0, 0, .0148 * (k + .1 if k < 1 else 1), .033 * (k + .1 if k < 1 else 1))], "oro", 16, 3.4)
    o.torno((0, 0, -.243), [(.0005, -.011), (.007, -.008), (.009, 0), (.005, .008)], "oro", "z", 12); piel(o, [(.132, 0, 0, .014, .036), (.148, 0, 0, .016, .038), (.158, 0, 0, .012, .03)], "cuero", 16, 3.); [tor(o, (0, 0, .166 + i * .017), .0085, .0062, "marfil2", n=14, k=8) for i in range(5)]; o.cil((0, 0, .2), .0095, .09, "marfil2", "z", 14); piel(o, [(.245, 0, 0, .009, .011), (.256, 0, 0, .017, .021), (.272, 0, 0, .015, .018), (.28, 0, 0, .006, .008)], "oro", 16, 2.2); o.volver()
    o.en("tahali", "thL")
    for z in (.7, .8): cascara(o, [(z - .009, -.1, .002, .081, .091), (z + .009, -.1, .002, .083, .093)], "cuero", 0, 359.9, .004, 26, 2.3)


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(.066, 0, -.006, .095, .112), (.1, 0, -.006, .1, .119), (.14, 0, -.008, .101, .12), (.18, 0, -.012, .094, .111), (.212, 0, -.016, .073, .088), (.234, 0, -.018, .042, .052), (.243, 0, -.018, .012, .016)]


def galea(o, m="marfil"):
    """Casco: calota, guardanuca acampanado, frontal de oro y carrilleras."""
    piel(o, CASCO, m, 34, 2.25)
    N = [(-.012, 0, -.034, .112, .124), (.004, 0, -.026, .104, .118), (.035, 0, -.014, .098, .114), (.075, 0, -.007, .098, .116)]; cascara(o, N, m, 172, 368, .007, 26, 2.25); ribete(o, N, -.01, 172, 368, .004, "oro", .006, 2.25, 26)
    B = [(.106, 0, -.006, .1, .119), (.12, 0, -.007, .101, .12), (.136, 0, -.008, .101, .12)]; cascara(o, B, "oro", -8, 188, .006, 34, 2.25, labio=.002); corona(o, V(punto(B, .121, 90, .0068, 2.25)), (-1, 0, 0), (0, 0, 1), .013, hojas=6)
    for s in (1, -1):
        o.torno((s * .1, -.004, .1), [(.0005, s * .017), (.008, s * .016), (.015, s * .012), (.018, 0)], "oro", "x", 18, tapas=False)
        J = [(-.034, 0, .02, .066, .084), (-.012, 0, .012, .076, .094), (.02, 0, .004, .088, .108), (.06, 0, -.002, .096, .114), (.09, 0, -.005, .099, .117)]; a0, a1 = (4, 40) if s > 0 else (140, 176); cascara(o, J, m, a0, a1, .009, 10, 2.25); ribete(o, J, -.032, a0, a1, .003, "oro", .008, 2.25, 8)
        o.tubo([punto(J, z, 40 if s > 0 else 140, .008, 2.25) for z in (-.032, -.01, .02, .055, .088)], .003, "oro", 6)


def penacho(o, transversal=False, alto=.085, desde=-122, hasta=52):
    """Cresta de crin en abanico sobre un porta crestas de oro; la del optio va de oreja a oreja."""
    if transversal: o.mover(mat(rot("z", 90), (0, -.012, 0))); desde, hasta = -78, 78
    A = [math.radians(desde + (hasta - desde) * i / 26) for i in range(27)]; c = V([0, -.012, .12]); f = lambda a, r: c + V([0, math.sin(a) * r * (1. if not transversal else .86), math.cos(a) * r])
    o.tubo([f(a, .127) for a in A], .0115, "oro", 8)
    for i in range(26):
        a, b = A[i], A[i + 1]; m, d = (a + b) / 2, (b - a) * .47; k = math.sin(math.pi * min(1, .1 + (i + .5) / 26 * .84)) ** .4; h = alto * k * (1 if i % 2 else .965); w = .0125 if i % 2 else .0112; v = []
        for q, r, e in ((-d, .128, .6), (d, .128, .6), (d * 1.02, .13 + h * .75, 1.), (d, .13 + h, .55), (-d, .13 + h, .55), (-d * 1.02, .13 + h * .75, 1.)): v.append((f(m + q, r), e))
        P = [p + V([-w * e, 0, 0]) for p, e in v] + [p + V([w * e, 0, 0]) for p, e in v]; cerrar(o, P, [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(j, (j + 1) % 6, 6 + (j + 1) % 6, 6 + j) for j in range(6)], "crin")
    if transversal: o.volver()


def respirador(o, luces=True):
    """Careta: visor en ranura, puente y boca con dos filtros."""
    piel(o, CRANEO, "malla", 24, 2.2); Z = [(.066, 0, .002, .092, .115), (.084, 0, -.001, .095, .117), (.106, 0, -.004, .098, .119)]; cascara(o, Z, "vidrio", 26, 154, .004, 26, 2.25)
    if luces: [o.tubo([punto(Z, z, g if s > 0 else 180 - g, .0045, 2.25) for z, g in ((.08, 76), (.085, 62), (.092, 46))], .0036, "luz", 6) for s in (1, -1)]
    K = [(-.02, 0, .018, .05, .078), (.0, 0, .014, .064, .096), (.03, 0, .008, .078, .11), (.066, 0, .0, .09, .116)]; placa(o, K, "marfil2", 38, 142, .009, 18, 2.3, "oro", .0028)
    o.caja((0, .128, .056), (.018, .014, .036), "marfil", b=.005); o.cil((0, .124, .014), .018, .03, "grafito", "y", 18, b=.004); [o.caja((0, .1405, .006 + i * .0055), (.022, .002, .0022), "negro") for i in range(4)]
    for s in (1, -1): o.mover(mat(rot("z", -s * 34), (s * .05, .1, .006))); o.cil((0, .012, 0), .02, .03, "grafito", "y", 18, b=.004); o.torno((0, .027, 0), [(.0165, 0), (.0165, .003), (.011, .004), (.0005, .002)], "oro", "y", 16, tapas=False); o.volver()


def cara(o):
    piel(o, CRANEO, "tez", 26, 2.2); piel(o, [(.055, 0, .108, .016, .012), (.07, 0, .114, .0145, .017), (.09, 0, .108, .0095, .011), (.108, 0, .102, .007, .005)], "tez", 12, 2.)
    piel(o, [(.03, 0, .092, .024, .012), (.036, 0, .096, .026, .013), (.044, 0, .094, .022, .011)], "tez", 12, 2.2); o.caja((0, .1078, .0375), (.034, .002, .0022), "cuero", b=.0006)
    for s in (1, -1): piel(o, [(-.006, s * .03, .094, .004, .003), (0, s * .03, .0945, .0125, .006), (.005, s * .03, .094, .004, .003)], "tez", 10, 2.); o.mover(mat(None, (0, 0, .083))); piel(o, [(-.005, s * .031, .096, .004, .002), (0, s * .031, .0975, .011, .004), (.005, s * .031, .096, .004, .002)], "negro", 10, 2.); o.caja((s * .031, .0975, .013), (.028, .008, .006), "correa", b=.002); o.volver()


def cab_asalto(o): respirador(o); galea(o); penacho(o)


def cab_apoyo(o):
    respirador(o, False); galea(o); penacho(o, True, .07)
    G = [(.078, 0, .003, .094, .117), (.092, 0, .0, .097, .119), (.106, 0, -.003, .099, .12)]; cascara(o, G, "luz", 38, 142, .0055, 24, 2.25, labio=.002)
    o.caja((-.112, .03, .15), (.022, .07, .028), "grafito", b=.005); o.cil((-.112, .072, .15), .01, .016, "vidrio", "y", 14)


def cab_antitanque(o):
    respirador(o, False); galea(o, "marfil"); Z = [(.052, 0, .004, .09, .116), (.076, 0, .002, .096, .121), (.108, 0, -.003, .1, .122)]; cascara(o, Z, "vidrio", 22, 158, .009, 28, 2.25); ribete(o, Z, .054, 22, 158, .004, "oro", .009, 2.25, 24)
    # porta crestas bajo, sin crin: el tubo va al hombro
    o.tubo([V([0, -.012, .12]) + V([0, math.sin(a) * .127, math.cos(a) * .127]) for a in np.linspace(-1.9, .85, 20)], .011, "laca", 8); [o.caja(V([0, -.012, .12]) + V([0, math.sin(a) * .134, math.cos(a) * .134]), (.026, .012, .012), "oro", b=.003) for a in np.linspace(-1.7, .7, 7)]
    o.caja((.114, .03, .14), (.024, .085, .034), "grafito", b=.006); o.cil((.114, .078, .142), .012, .016, "vidrio", "y", 14); o.cil((.114, .087, .142), .006, .002, "luz", "y", 10)


def cab_tirador(o):
    """Explorador: la cara a la vista y un cuero de lobo encima del casco, con la cabeza de visera."""
    cara(o); piel(o, CASCO, "marfil", 34, 2.25)
    H = [(-.07, 0, -.05, .15, .118), (-.03, 0, -.04, .128, .116), (.02, 0, -.028, .108, .114), (.07, 0, -.016, .106, .12), (.12, 0, -.01, .108, .126), (.17, 0, -.012, .102, .12), (.21, 0, -.018, .08, .096), (.236, 0, -.024, .052, .062), (.252, 0, -.026, .016, .02)]
    cascara(o, H[:5], "pelo", 148, 392, .007, 30, 2.2); piel(o, H[4:], "pelo", 30, 2.2)
    piel(o, [(.06, 0, .176, .05, .03), (.105, 0, .175, .046, .03), (.15, 0, .168, .03, .02), (.186, 0, .162, .022, .014), (.194, 0, .16, .014, .008)], "pelo", 18, 2.2, "y"); piel(o, [(.176, 0, .172, .012, .009), (.198, 0, .17, .012, .009), (.202, 0, .169, .006, .005)], "negro", 12, 2., "y")
    for s in (1, -1):
        cerrar(o, [(s * .035, .03, .235), (s * .085, .02, .21), (s * .075, -.01, .225), (s * .078, .018, .29)], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)], "pelo"); o.torno((s * .026, .13, .192), [(.0005, .004), (.005, .003), (.006, -.002)], "luz", "z", 10, tapas=False)
        [o.torno((s * (.03 - i * .006), .15 + i * .012, .15), [(.0035, 0), (.0005, -.016)], "marfil", "z", 8) for i in range(3)]
        cerrar(o, [V(p) for p in ((s * .06, .06, .02), (s * .1, .02, .0), (s * .115, .03, -.09), (s * .075, .085, -.1), (s * .068, .07, .02), (s * .108, .03, .0), (s * .122, .04, -.09), (s * .082, .095, -.1))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "pelo")
    r = np.random.default_rng(11)
    for i in range(70):       # mechones
        z, g = r.uniform(-.06, .22), r.uniform(150, 390); p = V(punto(H, z, g, .006, 2.2)); n = V([math.cos(math.radians(g)), math.sin(math.radians(g)), 0]); t = V([-n[1], n[0], 0]); L = r.uniform(.022, .045); w = .008
        cerrar(o, [p - t * w, p + t * w, p + n * .013 + V([0, -.004, -L]), p + n * .006], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (1, 0, 3)], "pelo")
    o.torno((.034, .118, .085), [(.017, -.012), (.019, .0), (.019, .03), (.016, .036)], "grafito", "y", 18); o.torno((.034, .154, .085), [(.0155, .0), (.008, .004), (.001, .005)], "luz", "y", 16, tapas=False); cascara(o, [(.078, 0, .004, .085, .1), (.092, 0, .002, .086, .101)], "correa", -20, 200, .004, 24, 2.3)


# -- espaldas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def scutum(o, W=.4, H=.72, z=-.1, y=-.13, s=.055):
    """Escudo curvo colgado a la espalda: laca carmesí, canto y umbo de oro, dos gladios cruzados."""
    pt = lambda u, v, d=0.: V([u * W / 2, y - s * (1 - u * u) - d, z + v * H / 2]); N, K = 14, 8; V0 = [pt(-1 + 2 * i / N, -1 + 2 * j / K, d) for d in (0, .014) for j in range(K + 1) for i in range(N + 1)]; q = lambda c, j, i: (c * (K + 1) + j) * (N + 1) + i
    f = [(q(c, j, i), q(c, j, i + 1), q(c, j + 1, i + 1), q(c, j + 1, i))[::1 if c else -1] for c in (0, 1) for j in range(K) for i in range(N)] + [(q(0, j, i), q(1, j, i), q(1, j + 1, i), q(0, j + 1, i))[::-1 if i else 1] for j in range(K) for i in (0, N)] + [(q(0, j, i), q(0, j, i + 1), q(1, j, i + 1), q(1, j, i))[::-1 if j else 1] for i in range(N) for j in (0, K)]
    cerrar(o, V0, f, "laca"); E = [pt(-1 + 2 * i / N, -1, .007) for i in range(N + 1)] + [pt(1, -1 + 2 * j / K, .007) for j in range(1, K + 1)] + [pt(1 - 2 * i / N, 1, .007) for i in range(1, N + 1)] + [pt(-1, 1 - 2 * j / K, .007) for j in range(1, K + 1)]; o.tubo(E, .0105, "oro", 8)
    c = pt(0, 0, .014); o.torno(c, [(.066, .002), (.066, -.004), (.045, -.009), (.04, -.024), (.024, -.038), (.0005, -.043)], "oro", "y", 26, tapas=False)
    for a in (-1, 1):       # gladios cruzados, con la punta abajo
        L = lambda t, k=0.: pt(a * (.62 * t + k * .5), .74 * t - k * .3, .0165); o.tubo([L(t) for t in np.linspace(-.98, .42, 9)], .0068, "insignia", 6); o.tubo([L(.42, -.17), L(.42), L(.42, .17)], .0078, "insignia", 6); o.tubo([L(.44), L(.52), L(.62)], .0062, "insignia", 6); o.torno(L(.65), [(.0005, -.008), (.012, -.006), (.014, .002)], "insignia", "y", 12, tapas=False)
    aguila(o, pt(0, .74, .0165), (1, 0, 0), (0, 0, 1), .046, "insignia", .004)
    for b in (.5, -.45): o.caja((0, y / 2 - .02, z + b * H / 2), (.05, abs(y) + .02, .03), "cuero", b=.006)


def capa(o, z, L=.3, r=.045): o.cil((0, -.065, z), r, L, "pano", "x", 18, b=.012); [o.cil((s * L * .3, -.065, z), r + .003, .016, "correa", "x", 18, b=.002) for s in (1, -1)]; [o.torno((s * L / 2, -.065, z), [(r * .75, 0), (r * .45, s * .004), (r * .15, s * .001)], "oro", "x", 14, tapas=False) for s in (1, -1)]


def moc_asalto(o): o.caja((0, -.045, .02), (.21, .075, .2), "cuero", b=.02); scutum(o)


def moc_antitanque(o):
    o.caja((0, -.025, .0), (.22, .05, .28), "marfil2", b=.014)
    for x, z in ((-.074, 0.), (0, .035), (.074, 0.)):       # tres cohetes con forma de pilum
        o.mover(mat(rot("y", x / .074 * 4), (x, -.09, z - .04))); o.cil((0, 0, .03), .03, .4, "laca", "z", 20, b=.004); [o.cil((0, 0, q), .033, .018, "oro", "z", 20, b=.003) for q in (-.15, .03, .21)]; o.torno((0, 0, .235), [(.028, 0), (.03, .03), (.018, .05), (.009, .06), (.008, .12), (.016, .125), (.0005, .175)], "acero", "z", 16)
        for k in range(4): w = math.pi / 4 + k * math.pi / 2; o.caja((.036 * math.cos(w), .036 * math.sin(w), -.18), (.022, .003, .05), "acero", r=None)
        o.volver()
    for z in (-.12, .07): o.caja((0, -.09, z), (.24, .088, .016), "cuero", b=.004)


def moc_apoyo(o):
    piel(o, [(-.17, 0, -.08, .12, .06), (-.15, 0, -.08, .132, .072), (.1, 0, -.08, .132, .072), (.12, 0, -.08, .118, .058)], "marfil", 28, 4.)
    for z in (-.13, .08): cascara(o, [(z - .011, 0, -.08, .132, .072), (z + .011, 0, -.08, .132, .072)], "oro", 0, 359.9, .004, 30, 4.)
    aguila(o, (0, -.1555, -.025), (1, 0, 0), (0, 0, 1), .074, "insignia", .005); capa(o, .168)
    P = suave([(.11, -.08, -.06), (.17, -.07, -.12), (.2, .02, -.2), (.165, .13, -.21), (.11, .22, -.1)], 5); o.tubo(P, .017, "goma", 8); [o.tubo([a, a + (V(b) - a) * .45], .021, "oro", 8) for a, b in zip(P[::2], P[1::2])]
    # signum corto: asta con águila, a la izquierda
    o.cil((-.12, -.06, .2), .008, .62, "cuero", "z", 10); [o.torno((-.12, -.075, q), [(.0005, -.004), (.02, -.003), (.024, .002), (.024, .006)], "oro", "y", 18, tapas=False) for q in (.36, .42)]; o.caja((-.12, -.06, .475), (.1, .012, .012), "oro", b=.003); aguila(o, (-.12, -.067, .53), (1, 0, 0), (0, 0, 1), .062, "insignia", .006); aguila(o, (-.12, -.055, .53), (-1, 0, 0), (0, 0, 1), .062, "insignia", .006)


def moc_tirador(o):
    piel(o, [(-.17, 0, -.07, .11, .056), (-.15, 0, -.07, .125, .068), (0, 0, -.074, .13, .074), (.11, 0, -.07, .12, .066), (.14, 0, -.064, .1, .05)], "cuero", 26, 3.2); [o.caja((s * .06, -.146, .0), (.02, .008, .26), "correa", b=.002) for s in (1, -1)]; [o.caja((s * .06, -.151, .02), (.028, .006, .018), "oro", b=.002) for s in (1, -1)]
    capa(o, .19, .32, .045); r = np.random.default_rng(5)
    for i in range(46):         # la punta del cuero de lobo cae sobre la mochila
        a, z = r.uniform(-1, 1), r.uniform(.02, .2); p = V([a * .13, -.146 + .03 * abs(a) ** 2 - .02 * (z > .13), z]); L = r.uniform(.05, .09); w = .011; cerrar(o, [p + V(q) for q in ((-w, 0, 0), (w, 0, 0), (0, -.02, -L), (0, .008, 0))], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (1, 0, 3)], "pelo")
    for i in range(4): o.cil((.15, -.05 - i * .001, -.12 + i * .055), .012, .05, "laton", "x", 10, b=.002)


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 14), (0, y, -.03))); piel(o, [(-.105, 0, 0, .017, .024), (-.09, 0, 0, .0175, .023), (-.04, 0, 0, .016, .021), (0, 0, 0, .0145, .021)], "cuero", 14, 2.8); [tor(o, (0, 0, -.025 - i * .018), .0175, .003, "correa", n=14, k=5) for i in range(4)]; piel(o, [(-.112, 0, 0, .017, .023), (-.1, 0, 0, .019, .0255)], "oro", 14, 2.8); o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .075, -.075), (0, y + .08, -.035)], .004, "oro", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def carcasa(o, S, n=22, m="marfil"):
    """Cuerpo del arma: cáscara marfil con banda de laca, filetes de oro y celdas encendidas."""
    piel(o, S, m, n, 3.6, "y"); y0, y1 = S[0][0], S[-1][0]; I = lambda y: interp(S, y); P = lambda y, a, d: (lambda p: (p[0], y, p[1]))(punto([(t, x, z, a_, b) for t, x, z, a_, b in S], y, a, d, 3.6))
    ya, yb = y0 + (y1 - y0) * .42, y0 + (y1 - y0) * .8; cascara(o, [I(ya), I((ya + yb) / 2), I(yb)], "laca", -34, 34, .003, 10, 3.6, "y", .001); cascara(o, [I(ya), I((ya + yb) / 2), I(yb)], "laca", 146, 214, .003, 10, 3.6, "y", .001)
    for s in (1, -1):
        for a in (-38, 38): o.tubo([P(y0 + (y1 - y0) * f, a if s > 0 else 180 - a, .001) for f in np.linspace(.08, .94, 9)], .0022, "oro", 5)
        for i in range(4): p = V(P(ya + (yb - ya) * (.2 + .2 * i), 0 if s > 0 else 180, .0035)); o.caja(p, (.003, .012, .016), "brasa", b=.001)


def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.5, -.045), (r * 1.7, 0), (r * 2.1, .02), (r * 2.1, .028), (r * 1.2, .028), (r * .8, .01)], "grafito", "y", 18); [o.caja((0, y - .034 + i * .013, z + r * 1.5), (r * 1.8, .005, r * .8), "negro") for i in range(3)]


def arma_asalto(o):
    carcasa(o, [(-.24, 0, -.004, .019, .047), (-.2, 0, .0, .023, .05), (-.12, 0, .008, .023, .035), (-.05, 0, .01, .025, .039), (.1, 0, .012, .027, .043), (.2, 0, .012, .025, .036), (.33, 0, .012, .022, .029), (.37, 0, .012, .016, .021)]); o.caja((0, -.246, -.006), (.038, .014, .102), "goma", b=.005); mango(o)
    o.cil((0, .43, .012), .0095, .16, "acero", "y", 14); boca(o, .51, .0098); o.mover(mat(rot("x", -8), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.15, 0, .008, .0145, .031), (-.03, 0, 0, .0145, .031), (.01, 0, 0, .0145, .031)], "laca", 14, 3.6), piel(o, [(-.16, 0, .009, .016, .034), (-.145, 0, .008, .016, .034)], "oro", 14, 3.6))); o.volver()
    o.caja((0, .06, .059), (.017, .2, .012), "grafito", b=.003); mira(o, .03, .092); o.caja((0, .03, .074), (.016, .04, .014), "oro", b=.003); o.caja((0, .27, -.024), (.026, .06, .022), "cuero", b=.006)


def arma_antitanque(o):
    R = .052; o.cil((0, .06, .07), R, .88, "marfil", "y", 28, tapas=False, hueco=R - .007)
    for y, a, m in ((-.355, .045, "oro"), (-.16, .16, "laca"), (.09, .02, "oro"), (.2, .16, "laca"), (.36, .02, "oro"), (.485, .04, "oro")): o.cil((0, y, .07), R + (.006 if m == "oro" else .003), a, m, "y", 28, b=.003, hueco=R - .006)
    o.torno((0, -.4, .07), [(R - .01, .03), (R, .03), (R + .022, -.04), (R + .012, -.04)], "grafito", "y", 26, cerrado=True)
    suelto(o, lambda: (o.torno((0, .47, .07), [(.03, -.12), (.036, -.03), (.052, .02), (.054, .06), (.04, .12), (.022, .165), (.012, .175), (.012, .2), (.0005, .203)], "grafito", "y", 24), o.cil((0, .5, .07), .0555, .022, "laca", "y", 24, b=.003), tor(o, (0, .53, .07), .054, .003, "oro", "y", 24, 6)))
    aguila(o, (R + .0045, -.16, .07), (0, 1, 0), (0, 0, 1), .04, "insignia", .003); aguila(o, (-R - .0045, -.16, .07), (0, -1, 0), (0, 0, 1), .04, "insignia", .003)
    mango(o); o.caja((0, .0, .006), (.034, .15, .03), "grafito", b=.007); o.caja((0, .25, -.02), (.03, .04, .075), "cuero", b=.008); o.caja((0, -.2, .002), (.05, .15, .03), "goma", b=.01); o.caja((-.09, .06, .1), (.05, .13, .075), "marfil2", b=.012); lente(o, (-.09, .13, .106), .022, .02, "oro", "vidrio"); o.caja((-.09, .06, .143), (.03, .08, .012), "oro", b=.003)


def arma_apoyo(o):
    carcasa(o, [(-.27, 0, -.01, .022, .05), (-.2, 0, -.002, .03, .056), (-.08, 0, .004, .036, .052), (.08, 0, .006, .038, .054), (.18, 0, .006, .034, .046), (.24, 0, .008, .026, .034)]); o.caja((0, -.276, -.012), (.042, .014, .112), "goma", b=.005); mango(o, -.06)
    o.cil((0, .42, .014), .015, .4, "acero", "y", 14); [o.torno((0, y, .014), [(.016, -.012), (.032, -.009), (.034, 0), (.032, .009), (.016, .012)], "brasa" if i % 2 else "grafito", "y", 20) for i, y in enumerate(np.linspace(.27, .52, 8))]; boca(o, .63, .0125, .014)
    [o.tubo([(.03 * math.cos(w), .25, .014 + .03 * math.sin(w)), (.03 * math.cos(w), .55, .014 + .03 * math.sin(w))], .005, "grafito", 6) for w in (.8, 2.34, 3.9, 5.5)]
    suelto(o, lambda: (o.cil((0, .03, -.1), .052, .1, "laca", "x", 26, b=.008), *(o.torno((s * .05, .03, -.1), [(.044, 0), (.044, s * .006), (.02, s * .009), (.0005, s * .009)], "marfil2", "x", 22, tapas=False) for s in (1, -1)))); o.caja((0, .03, -.05), (.05, .07, .03), "grafito", b=.005)
    for s in (1, -1): o.tubo([(s * .012, .5, -.02), (s * .03, .4, -.036), (s * .034, .3, -.036)], .0055, "acero", 8)
    o.tubo(suave([(0, .03, .06), (0, .04, .1), (0, .14, .1), (0, .15, .06)], 4), .009, "cuero", 8); mira(o, -.04, .094, .015, .07); o.caja((0, -.04, .073), (.018, .05, .016), "oro", b=.003)


def arma_tirador(o):
    carcasa(o, [(-.32, 0, -.014, .019, .052), (-.26, 0, -.008, .022, .052), (-.16, 0, .004, .021, .031), (-.05, 0, .01, .023, .035), (.1, 0, .012, .025, .037), (.22, 0, .012, .022, .028), (.36, 0, .012, .018, .022)]); o.caja((0, -.326, -.014), (.038, .014, .112), "goma", b=.005); o.caja((0, -.2, .036), (.027, .1, .022), "cuero", b=.007); mango(o)
    o.cil((0, .6, .012), .0105, .52, "acero", "y", 14, r2=.0088); [o.cil((0, y, .012), .0135, .014, "oro", "y", 14, b=.002) for y in (.4, .52, .64, .76)]; boca(o, .87, .0095)
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "laca", b=.006), o.caja((0, .09, -.084), (.027, .064, .012), "oro", b=.003))); o.caja((0, .03, .053), (.017, .22, .012), "grafito", b=.003); mira(o, .03, .092, .02, .19); [o.caja((0, y, .068), (.02, .022, .024), "oro", b=.003) for y in (-.02, .08)]
    for s in (1, -1): o.tubo([(s * .014, .43, -.01), (s * .026, .55, -.026), (s * .028, .64, -.028)], .0055, "acero", 8)


def construir():
    o = Obra(); o.mover(mat(np.eye(3) * ESC))
    torso(o); cadera(o); faldellin(o); pierna(o); brazo(o); unicos(o)
    ESX = np.diag([-1., 1, 1, 1]); der = lambda h: h; izq = lambda h: h.replace("R~", "L~") if h.endswith("R~") else h[:-2] + "~L" if h.endswith("~R") else h[:-1] + "L" if h.endswith("R") else h
    for j in ("faldon_a", "faldon_p", "pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo"): o.copias[j] = [(np.eye(4), der), (ESX, izq)]
    g = globals(); o.corre = {}; o.libres = {"tronco", "cadera", "pernera", "manga", "faldon_a", "faldon_p", "cana", *(f"carg_{c}" for c in CLASES)}
    for c in CLASES:
        for k, b, z in (("cab", "head", (0, 0, 1.54)), ("moc", "chest", (0, -.15, 1.36)), ("arma", "gun", (.1, .2, 1.34))):
            t = V(SITIO[c]) + V([0, {"cab": 0, "moc": 2.5, "arma": 5.}[k], z[2]])
            o.en(f"{k}_{c}", f"{b}@{c}"); o.mover(mat(None, t)); g[f"{k}_{c}"](o); o.volver()
            for h in (b, "carg") if b == "gun" else (b,): o.corre[f"{h}@{c}"] = (V(z) - t).tolist()
    return o
