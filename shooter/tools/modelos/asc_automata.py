"""Autómatas de la ASC para el shooter: los mismos de ASC_infanteria / ASC_marina (carcasa hueso, juntas de grafito,
carmesí medido, ojo rojo), vueltos a modelar con detalle para verlos a pocos metros.

Se modela en metros con el taller del mod (tools/arte/modelado/base.py): X derecha, Y frente, Z arriba, parado derecho y
con los brazos abajo. Lo que cambia por clase (cabeza, mochila, arma, hombreras) va en juegos aparte, corridos a un costado
para que el horneado no les pinte sombra ajena; el hueso lleva "@clase".
"""
import math
import numpy as np
from base import Obra, V, mat, rot

ESC = 8.          # el horneado está pensado para piezas de varios metros
CLASES = ("asalto", "antitanque", "apoyo", "tirador")
SITIO = {c: (3. * (i + 1), 0., 0.) for i, c in enumerate(CLASES)}

MATS = {
    "hueso": dict(c=(196, 190, 176), r=.42, me=0., g=.5, s=.8, ba=0., pan=.8, pl=.35, fi=(92, 90, 88)),
    "hueso2": dict(c=(158, 153, 142), r=.48, me=0., g=.5, s=.8, ba=0., pan=.7, pl=.35, fi=(84, 82, 80)),
    "carmesi": dict(c=(140, 22, 24), r=.38, me=.05, g=.6, s=.8, ba=0., pan=.9, pl=.35, fi=(176, 150, 140)),
    "grafito": dict(c=(46, 48, 52), r=.46, me=.55, g=.5, s=.5, ba=0., fi=(120, 124, 128)),
    "junta": dict(c=(28, 29, 32), r=.6, me=.2, g=.2, s=.4, ba=0.),
    "acero": dict(c=(128, 130, 132), r=.3, me=.9, g=.3, s=.5, ba=0.),
    "goma": dict(c=(24, 24, 25), r=.82, me=0., g=.25, s=.8, ba=.25),
    "vidrio": dict(c=(12, 13, 16), r=.08, me=.3, g=0., s=0., ba=0.),
    "linea": dict(c=(206, 200, 186), r=.5, g=0., s=.6, ba=0.),
    "marca": dict(c=(24, 25, 28), r=.55, g=0., s=.5, ba=0., pin=True),
    "ojo": dict(c=(255, 52, 34), r=.12, g=0., s=0., ba=0., em=1.),
    "brasa": dict(c=(255, 96, 40), r=.3, g=0., s=0., ba=0., em=.7),
    "negro": dict(c=(10, 10, 11), r=.8, g=0., s=0., ba=0.),
}


def cerrar(o, v, f, m):
    """Suma una malla cerrada con las caras hacia afuera."""
    v = V(v, float); s = 0.
    for c in f:
        for i in range(1, len(c) - 1): s += np.dot(v[c[0]], np.cross(v[c[i]], v[c[i + 1]]))
    o.malla(v, [c[::-1] for c in f] if s < 0 else f, m)


def piel(o, secs, m, n=20, e=2.6, eje="z", tapas=True):
    """Superficie suave por secciones (t, cx, cy, rx, ry[, exponente]) a lo largo de `eje`."""
    v = []
    for s in secs:
        t, cx, cy, rx, ry = s[:5]; k = 2 / (s[5] if len(s) > 5 else e)
        for i in range(n):
            a = 2 * math.pi * (i + .5) / n; c, d = math.cos(a), math.sin(a)
            p = (cx + rx * math.copysign(abs(c) ** k, c), cy + ry * math.copysign(abs(d) ** k, d), t)
            v.append(p if eje == "z" else (p[2], p[0], p[1]) if eje == "x" else (p[0], p[2], p[1]))
    f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(secs) - 1) for i in range(n)]
    if tapas: f += [tuple(range(n - 1, -1, -1)), tuple((len(secs) - 1) * n + i for i in range(n))]
    cerrar(o, v, f, m)


def cascara(o, secs, m, a0, a1, g=.012, n=14, e=2.6, eje="z", labio=.004):
    """Chapa curva: el tramo de ángulos a0..a1 (grados, 0 = +x, 90 = +y) de una piel, con espesor g y canto matado."""
    def pt(s, a, d):
        t, cx, cy, rx, ry = s[:5]; k = 2 / (s[5] if len(s) > 5 else e); c, w = math.cos(a), math.sin(a)
        p = (cx + (rx + d) * math.copysign(abs(c) ** k, c), cy + (ry + d) * math.copysign(abs(w) ** k, w), t)
        return p if eje == "z" else (p[2], p[0], p[1]) if eje == "x" else (p[0], p[2], p[1])
    N, K = n + 1, len(secs); A = [math.radians(a0 + (a1 - a0) * i / n) for i in range(N)]
    v = [pt(s, a, 0) for s in secs for a in A]; ext = []
    for j, s in enumerate(secs):
        for i, a in enumerate(A):
            b = i in (0, n) or j in (0, K - 1); ext.append(pt(s, a, g - labio if b else g))
    v += ext; q = lambda c, j, i: c * N * K + j * N + i; f = []
    for j in range(K - 1):
        for i in range(n):
            f.append((q(1, j, i), q(1, j, i + 1), q(1, j + 1, i + 1), q(1, j + 1, i))); f.append((q(0, j, i), q(0, j + 1, i), q(0, j + 1, i + 1), q(0, j, i + 1)))
    for i in range(n):
        f.append((q(0, 0, i), q(0, 0, i + 1), q(1, 0, i + 1), q(1, 0, i))); f.append((q(1, K - 1, i), q(1, K - 1, i + 1), q(0, K - 1, i + 1), q(0, K - 1, i)))
    for j in range(K - 1):
        f.append((q(1, j, 0), q(1, j + 1, 0), q(0, j + 1, 0), q(0, j, 0))); f.append((q(0, j, n), q(0, j + 1, n), q(1, j + 1, n), q(1, j, n)))
    cerrar(o, v, f, m)


def tor(o, c, R, r, m, eje="z", n=20, k=8):
    """Aro."""
    v, f = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        for j in range(k):
            b = 2 * math.pi * j / k; q = R + r * math.cos(b); p = (q * math.cos(a), q * math.sin(a), r * math.sin(b))
            v.append(V(p if eje == "z" else (p[2], p[0], p[1]) if eje == "x" else (p[0], p[2], p[1])) + V(c, float))
    for i in range(n):
        for j in range(k): f.append((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k))
    cerrar(o, v, f, m)


def piston(o, a, b, r=.008):
    a, b = V(a, float), V(b, float); c = a + (b - a) * .55
    o.tubo([a, c], r, "grafito", 10); o.tubo([c, b], r * .6, "acero", 8)


def lente(o, c, r, prof=.03, aro="grafito", brillo="ojo", eje="y"):
    x, y, z = c
    o.torno((x, y, z), [(r * 1.28, -prof), (r * 1.34, 0), (r * 1.2, prof * .5), (r, prof * .5), (r * .96, prof * .12)], aro, eje, 22)
    o.torno((x, y, z), [(r * .96, prof * .12), (r * .72, prof * .3), (r * .34, prof * .42), (r * .05, prof * .46)], brillo, eje, 20, tapas=False)


def bulones(o, P, n, r=.0055, h=.004, m="acero"):
    for p in P: o.bulon(p, n, m, r, h)


# -- cuerpo común ------------------------------------------------------------------------------------
TORSO = [(1.215, 0, .012, .128, .098), (1.255, 0, .016, .16, .122), (1.315, 0, .018, .182, .134), (1.385, 0, .012, .19, .13), (1.44, 0, .002, .176, .112), (1.482, 0, -.006, .13, .086), (1.5, 0, -.008, .088, .07)]


def torso(o):
    o.en("torso", "chest")
    piel(o, TORSO, "hueso", 32, 2.9)
    for z, r in ((1.085, .083), (1.118, .087), (1.151, .09), (1.184, .094)): o.torno((0, 0, z), [(r - .014, -.017), (r, -.01), (r, .01), (r - .014, .017)], "junta", "z", 24)
    o.cil((0, 0, 1.14), .07, .17, "grafito", "z", 16)
    # quilla central con la ranura encendida
    cascara(o, [(z, x, y, a, b) for z, x, y, a, b in TORSO[:6]], "grafito", 78, 102, .008, 6, 2.9)
    o.caja((0, .163, 1.33), (.016, .014, .1), "ojo", b=.004)
    # pecheras
    P = [(1.27, 0, .016, .166, .126), (1.315, 0, .018, .182, .134), (1.385, 0, .012, .19, .13), (1.435, 0, .003, .178, .114), (1.462, 0, -.002, .156, .1)]
    cascara(o, P, "hueso", 22, 74, .016, 12, 2.9); cascara(o, P[1:4], "hueso", 106, 158, .016, 12, 2.9)
    cascara(o, [(1.262, 0, .016, .163, .124), (1.285, 0, .017, .171, .129), (1.305, 0, .018, .179, .133)], "carmesi", 106, 158, .018, 10, 2.9)
    cascara(o, [(1.222, 0, .013, .132, .102), (1.244, 0, .015, .152, .117)], "hueso2", 30, 72, .012, 8, 2.9); cascara(o, [(1.222, 0, .013, .132, .102), (1.244, 0, .015, .152, .117)], "hueso2", 108, 150, .012, 8, 2.9)
    # número de serie y tres aspas
    for k in range(3):
        w = math.pi / 2 + 2 * math.pi * k / 3; c = V([.092, 0, 1.4]); r = .017
        q = [(c[0] + r * a * math.cos(w + b), 0, c[2] + r * a * math.sin(w + b)) for a, b in ((.15, -.9), (.5, -.35), (1.15, 0), (.5, .35), (.15, .9))]
        o.malla([(x, .0195 + .1395 + (1.4 - z) * .1, z) for x, _, z in q], [(4, 3, 2, 1, 0)], "carmesi")
    for x0 in (-.115, -.1, -.085, -.07): o.caja((x0, .1525, 1.385), (.004 if x0 != -.085 else .008, .004, .02), "marca")
    # cuello
    tor(o, (0, -.006, 1.5), .078, .014, "grafito", n=28)
    for z in (1.505, 1.522, 1.539): tor(o, (0, 0, z), .042, .0095, "junta", n=20)
    # espalda: columna de vértebras y soporte de mochila
    for z in (1.24, 1.28, 1.32, 1.36, 1.4, 1.44): o.caja((0, -.13 - .002 * (z > 1.27), z), (.05, .03, .026), "grafito", b=.006)
    o.caja((0, -.142, 1.36), (.2, .02, .16), "grafito", b=.008)
    # laterales
    o.en("torso_l", "chest"); piston(o, (.075, .045, 1.05), (.12, .07, 1.235)); piston(o, (.08, -.045, 1.05), (.115, -.065, 1.235))
    o.cil((.186, -.005, 1.37), .034, .03, "grafito", "x", 18, b=.005)
    [o.caja((.184 - .002 * i, .0, 1.295 - i * .013), (.012, .07, .006), "junta") for i in range(3)]


def cadera(o):
    o.en("cadera", "hips")
    piel(o, [(.9, 0, 0, .062, .06), (.93, 0, 0, .1, .078), (.975, 0, 0, .128, .092), (1.02, 0, 0, .132, .094), (1.05, 0, 0, .112, .084)], "grafito", 26, 2.8)
    cascara(o, [(.985, 0, 0, .132, .095), (1.01, 0, 0, .135, .097), (1.04, 0, 0, .13, .094)], "hueso2", 0, 359.9, .01, 30, 2.8)
    # faldar
    cascara(o, [(.865, 0, .012, .05, .09), (.93, 0, .008, .078, .094), (.985, 0, .002, .09, .098)], "hueso", 58, 122, .012, 10, 2.6)
    o.caja((0, .118, .965), (.03, .008, .012), "carmesi", b=.002)
    cascara(o, [(.87, 0, -.012, .055, .085), (.93, 0, -.008, .085, .09), (.985, 0, -.002, .1, .096)], "hueso", 235, 305, .012, 10, 2.6)
    o.en("cadera_l", "hips")
    cascara(o, [(.93, .02, 0, .142, .088), (.975, .012, 0, .14, .095), (1.02, .004, 0, .136, .097)], "hueso", -38, 38, .012, 12, 2.6)
    o.caja((.1, .1, 1.0), (.056, .034, .07), "grafito", b=.008); o.caja((.1, .119, 1.012), (.044, .006, .03), "hueso2", b=.002); o.caja((.125, -.095, 1.005), (.07, .04, .08), "grafito", b=.008)


def pierna(o):
    o.en("muslo", "thR")
    x = .1
    o.cil((x, 0, .94), .056, .1, "grafito", "x", 24, b=.008); o.cil((x + .055, 0, .94), .04, .02, "hueso2", "x", 20, b=.005); o.cil((x + .066, 0, .94), .016, .01, "acero", "x", 10, b=.002)
    piel(o, [(.56, x, 0, .038, .042), (.66, x, 0, .046, .052), (.8, x, 0, .056, .062), (.9, x, 0, .052, .056)], "junta", 18)
    S = [(.6, x + .002, .004, .052, .06), (.63, x + .003, .006, .06, .07), (.7, x + .005, .008, .068, .08), (.79, x + .007, .006, .073, .084), (.86, x + .008, 0, .068, .078), (.893, x + .008, -.004, .056, .064)]
    cascara(o, S, "hueso", -62, 152, .01, 24, 2.5); cascara(o, S[1:5], "hueso2", 170, 280, .008, 14, 2.5)
    cascara(o, [(.612, x + .002, .005, .056, .065), (.632, x + .003, .006, .061, .071)], "carmesi", -60, 150, .013, 24, 2.5)
    o.caja((x + .083, .004, .76), (.012, .05, .11), "grafito", b=.004); o.caja((x + .09, .004, .775), (.006, .036, .012), "carmesi", b=.001); bulones(o, [(x + .09, .018, .72), (x + .09, -.01, .72)], (1, 0, 0))
    piston(o, (x - .02, -.06, .86), (x - .01, -.05, .56), .01)
    o.en("cana", "shR")
    o.cil((x, 0, .52), .045, .086, "grafito", "x", 24, b=.006); [o.cil((x + s * .046, 0, .52), .03, .014, "hueso2", "x", 18, b=.003) for s in (1, -1)]
    # rodillera
    cascara(o, [(.462, x, .012, .042, .05), (.49, x, .016, .05, .058), (.525, x, .018, .053, .062), (.56, x, .014, .046, .056), (.578, x, .008, .036, .046)], "hueso", 18, 162, .013, 14, 2.6)
    o.caja((x, .092, .525), (.03, .01, .036), "carmesi", b=.004)
    piel(o, [(.1, x, -.004, .026, .028), (.2, x, -.004, .032, .036), (.38, x, -.01, .04, .048), (.47, x, -.004, .034, .038)], "junta", 16)
    C = [(.15, x, .0, .041, .046), (.19, x, .002, .046, .052), (.27, x, -.002, .053, .064), (.36, x, -.008, .058, .073), (.43, x, -.006, .053, .064), (.455, x, -.002, .046, .052)]
    cascara(o, C, "hueso", -48, 228, .01, 28, 2.5); cascara(o, C[2:5], "grafito", 236, 304, .008, 8, 2.5)
    cascara(o, [(.162, x, .001, .043, .048), (.18, x, .002, .045, .051)], "carmesi", -46, 226, .0135, 26, 2.5)
    o.caja((x, .073, .33), (.02, .012, .13), "hueso2", b=.004)
    piston(o, (x, -.066, .3), (x, -.045, .09), .009)
    o.en("pie", "ftR")
    o.cil((x, 0, .1), .032, .07, "grafito", "x", 18, b=.005)
    piel(o, [(-.075, x, .05, .038, .032), (-.055, x, .055, .044, .042), (0, x, .062, .047, .05), (.06, x, .058, .05, .044), (.11, x, .046, .052, .032)], "hueso", 20, 3.2, "y")
    piel(o, [(.114, x, .043, .053, .03), (.15, x, .038, .054, .026), (.185, x, .03, .045, .018), (.2, x, .026, .034, .012)], "hueso2", 20, 3.2, "y")
    o.caja((x, .055, .014), (.118, .27, .028), "goma", b=.01); o.caja((x, .16, .016), (.122, .06, .03), "goma", b=.01); [o.caja((x, -.06 + i * .035, .012), (.124, .014, .024), "goma", b=.004) for i in range(7)]
    o.caja((x, .098, .083), (.07, .012, .012), "carmesi", b=.003)


def dedo(o, p, d, u, L, r, m="grafito"):
    """Dedo cerrado: tres falanges que giran de d hacia u."""
    p, d, u = (V(q, float) for q in (p, d, u))
    for i, a in enumerate((12, 78, 150)):
        w = math.radians(a); k = d * math.cos(w) + u * math.sin(w); q = p + k * L * (.42, .34, .26)[i]
        o.tubo([p, q], r * (1 - .1 * i), m, 7); o.caja((p + q) / 2 - (u * math.cos(w) - d * math.sin(w)) * r * .55, (r * 1.7, r * 1.7, r * 1.7), "hueso2", b=r * .4) if i < 2 else None
        p = q


def brazo(o):
    x = .2
    o.en("brazo", "uaR")
    o.cil((x - .02, 0, 1.43), .045, .09, "grafito", "x", 24, b=.007); o.torno((x + .012, 0, 1.43), [(.05, -.04), (.057, -.02), (.057, .02), (.05, .04)], "junta", "y", 20)
    piel(o, [(1.17, x, 0, .026, .028), (1.25, x, 0, .031, .035), (1.36, x, 0, .036, .04), (1.4, x, 0, .034, .036)], "junta", 16)
    U = [(1.196, x + .002, 0, .037, .041), (1.215, x + .003, 0, .041, .046), (1.27, x + .004, 0, .044, .05), (1.33, x + .004, 0, .043, .048)]
    cascara(o, U, "hueso", -100, 100, .009, 20, 2.4); piston(o, (x - .01, -.045, 1.36), (x - .005, -.036, 1.16), .008)
    # hombrera de tres láminas
    H = lambda dz, k: [(1.365 - dz, x + .03, 0, .066 * k, .082 * k), (1.4 - dz, x + .03, 0, .072 * k, .09 * k), (1.44 - dz, x + .026, 0, .07 * k, .088 * k), (1.475 - dz, x + .014, 0, .058 * k, .074 * k), (1.498 - dz, x - .002, 0, .036 * k, .05 * k)]
    cascara(o, H(.055, .9)[:3], "grafito", -82, 82, .009, 16, 2.5); cascara(o, H(.026, .97)[:3], "hueso2", -86, 86, .01, 18, 2.5); piel(o, [(z, a, b, c + .012, d + .012) for z, a, b, c, d in H(0, 1.)] + [(1.512, x - .012, 0, .016, .026)], "hueso", 26, 2.5)
    cascara(o, [(z, a, b, c + .012, d + .012) for z, a, b, c, d in H(0, 1.)[:2]], "carmesi", -84, 84, .0035, 18, 2.5, labio=.001)
    o.en("antebrazo", "laR")
    o.cil((x, 0, 1.14), .036, .07, "grafito", "x", 22, b=.005); [o.cil((x + s * .037, 0, 1.14), .023, .01, "hueso2", "x", 16, b=.002) for s in (1, -1)]
    piel(o, [(.87, x, 0, .022, .026), (.98, x, 0, .028, .032), (1.1, x, 0, .03, .034)], "junta", 16)
    A = [(.905, x, .002, .032, .037), (.925, x, .003, .037, .043), (.985, x, .004, .044, .052), (1.04, x, .003, .046, .053), (1.085, x, 0, .04, .045)]
    cascara(o, A, "hueso", -112, 150, .009, 26, 2.5); cascara(o, A[1:4], "grafito", 160, 240, .007, 10, 2.5)
    cascara(o, [(.915, x, .002, .035, .04), (.93, x, .003, .038, .044)], "carmesi", -110, 148, .012, 24, 2.5)
    o.caja((x + .058, .004, 1.0), (.012, .034, .08), "grafito", b=.004); o.caja((x + .0645, .004, 1.022), (.004, .02, .018), "brasa", b=.001)
    # mano cerrada sobre la empuñadura (eje a lo largo de Y)
    o.cil((x, 0, .872), .025, .03, "grafito", "z", 16, b=.004); o.caja((x + .002, 0, .835), (.036, .07, .058), "grafito", b=.01); o.caja((x + .022, 0, .84), (.012, .062, .05), "hueso", b=.004)
    for i, dy in enumerate((.027, .009, -.009, -.027)): dedo(o, (x + .008, dy, .808), (0, 0, -1), (-1, 0, 0), .075 - .004 * abs(i - 1), .0088)
    dedo(o, (x - .012, .036, .842), (-.4, .25, -1), (-1, 0, -.2), .062, .0095)


# -- cabezas (origen en la nuca, z = 1,54) -------------------------------------------------------------
def cuello(o): o.cil((0, 0, .01), .034, .05, "grafito", "z", 18, b=.004)


CASCO = [(.03, 0, .006, .055, .07), (.052, 0, .008, .078, .094), (.09, 0, .008, .09, .108), (.135, 0, .004, .093, .11), (.175, 0, -.002, .084, .1), (.205, 0, -.006, .062, .076), (.222, 0, -.008, .03, .04)]


def cab_asalto(o):
    cuello(o); piel(o, CASCO, "hueso", 30, 2.35)
    cascara(o, CASCO[2:6], "carmesi", 252, 288, .005, 6, 2.35, labio=.002); cascara(o, CASCO[1:4], "grafito", 40, 140, .008, 16, 2.35)
    lente(o, (.02, .124, .112), .034, .036); lente(o, (-.044, .108, .125), .011, .02); o.caja((-.044, .11, .098), (.022, .02, .009), "brasa", b=.002)
    o.caja((0, .098, .05), (.07, .03, .024), "grafito", b=.007); [o.caja((-.022 + i * .011, .115, .05), (.004, .006, .014), "negro") for i in range(5)]
    for s in (1, -1): o.cil((s * .094, -.004, .12), .032, .02, "grafito", "x", 20, b=.005); o.cil((s * .104, -.004, .12), .02, .01, "hueso2", "x", 16, b=.003)
    o.tubo([(.104, -.02, .13), (.108, -.04, .22), (.11, -.055, .36)], .0032, "junta", 6); o.cil((.106, -.03, .17), .007, .04, "grafito", "z", 10)


def cab_apoyo(o):
    cuello(o)
    piel(o, [(.024, 0, .004, .064, .078), (.045, 0, .008, .092, .104, 3.2), (.095, 0, .008, .108, .12, 3.4), (.14, 0, 0, .108, .116, 3.4), (.178, 0, -.01, .09, .098, 3.2), (.196, 0, -.014, .06, .066)], "hueso", 32, 3.2)
    V_ = [(.085, 0, .008, .108, .121, 3.4), (.128, 0, .003, .109, .119, 3.4)]
    cascara(o, V_, "vidrio", 18, 162, .006, 24, 3.4); cascara(o, [(.13, 0, .003, .109, .119, 3.4), (.15, 0, -.002, .107, .115, 3.4)], "carmesi", 10, 170, .02, 24, 3.4)
    [lente(o, (x, .127, .107), .013, .018) for x in (-.048, 0, .048)]
    cascara(o, [(.034, 0, .006, .078, .09, 3.), (.056, 0, .008, .096, .108, 3.3), (.076, 0, .008, .106, .118, 3.4)], "grafito", 42, 138, .014, 16, 3.3); [o.caja((-.036 + i * .018, .138, .055), (.007, .012, .024), "negro") for i in range(5)]
    for s in (1, -1): o.caja((s * .115, -.01, .1), (.024, .09, .07), "hueso2", b=.008); o.caja((s * .128, -.01, .1), (.006, .05, .012), "carmesi", b=.002)


def cab_antitanque(o):
    cuello(o); piel(o, CASCO, "hueso", 30, 2.6)
    cascara(o, CASCO[1:5], "grafito", 28, 152, .012, 20, 2.6)
    lente(o, (-.034, .124, .125), .024, .03); lente(o, (.034, .124, .125), .024, .03); o.caja((0, .122, .125), (.02, .03, .02), "grafito", b=.004)
    cascara(o, [(.166, 0, 0, .088, .104), (.184, 0, -.003, .08, .094)], "carmesi", 20, 160, .022, 20, 2.6)
    o.caja((0, .1, .058), (.06, .03, .03), "hueso2", b=.008); [o.caja((0, .117, .05 + i * .008), (.04, .005, .003), "negro") for i in range(3)]
    # telémetro al costado
    o.caja((.112, .02, .135), (.04, .13, .05), "hueso2", b=.008); lente(o, (.112, .088, .14), .014, .016); o.caja((.112, -.03, .165), (.02, .03, .014), "carmesi", b=.003); o.cil((-.096, 0, .12), .03, .018, "grafito", "x", 18, b=.004)


def cab_tirador(o):
    cuello(o)
    piel(o, [(-.1, 0, .11, .05, .056), (-.07, 0, .115, .076, .08), (0, 0, .118, .084, .09), (.06, 0, .114, .076, .08), (.105, 0, .108, .06, .062), (.125, 0, .106, .05, .05)], "hueso", 28, 2.5, "y")
    cascara(o, [(-.06, 0, .115, .078, .082), (0, 0, .118, .084, .09), (.07, 0, .113, .074, .078)], "carmesi", 80, 100, .005, 4, 2.5, "y", labio=.002)
    # ojo telescópico y dos chicos
    o.torno((.0, .16, .112), [(.044, -.05), (.046, -.01), (.04, .0), (.04, .03), (.036, .036), (.036, .05)], "grafito", "y", 24); lente(o, (.0, .21, .112), .028, .026)
    lente(o, (-.045, .135, .15), .012, .016); lente(o, (.045, .135, .15), .012, .016); tor(o, (0, .172, .112), .041, .004, "acero", "y", 24, 6)
    o.tubo([(.07, -.04, .16), (.086, -.07, .24), (.09, -.08, .33)], .0032, "junta", 6); o.tubo([(-.07, -.04, .16), (-.086, -.07, .22), (-.09, -.08, .28)], .0032, "junta", 6)
    for s in (1, -1): o.cil((s * .082, 0, .115), .034, .018, "grafito", "x", 20, b=.004); o.cil((s * .092, 0, .115), .018, .01, "carmesi", "x", 14, b=.002)


# -- mochilas (origen en la placa de la espalda: y = -0,15, z = 1,36) -------------------------------------
def moc_asalto(o):
    o.caja((0, -.05, .0), (.23, .1, .24), "hueso", b=.022); o.caja((0, -.058, .0), (.24, .05, .1), "grafito", b=.012)
    for i in range(6): o.caja((0, -.104, .085 - i * .018), (.15, .016, .008), "grafito", b=.002)
    o.caja((0, -.1, .037), (.156, .006, .1), "brasa")
    for s in (1, -1): o.cil((s * .075, -.055, -.115), .026, .06, "grafito", "z", 16, b=.006); o.cil((s * .075, -.055, -.148), .018, .008, "ojo", "z", 14)
    o.caja((.07, -.1, -.06), (.05, .012, .05), "carmesi", b=.004); o.tubo([(-.09, -.07, .11), (-.1, -.08, .2), (-.105, -.09, .4)], .0035, "junta", 6); o.cil((-.092, -.072, .135), .009, .05, "grafito", "z", 10)


def moc_antitanque(o):
    o.caja((0, -.035, .0), (.22, .07, .24), "grafito", b=.012)
    for i, (x, z) in enumerate(((-.075, 0), (0, .02), (.075, 0))):
        o.mover(mat(rot("y", (x / .075) * 5), (x, -.105, z - .04)))
        o.cil((0, 0, .04), .036, .46, "hueso", "z", 20, b=.004); [o.cil((0, 0, q), .04, .026, "grafito", "z", 20, b=.004) for q in (-.17, .02, .24)]
        o.torno((0, 0, .28), [(.034, 0), (.032, .02), (.022, .055), (.006, .085)], "carmesi", "z", 18); o.cil((0, 0, .17), .0375, .02, "carmesi", "z", 20, tapas=False); o.volver()


def moc_apoyo(o):
    o.caja((0, -.03, .02), (.25, .06, .26), "grafito", b=.014)
    o.cil((0, -.12, .0), .118, .16, "hueso", "x", 34, b=.012); [o.cil((s * .084, -.12, 0), .09, .014, "grafito", "x", 28, b=.004) for s in (1, -1)]; [o.cil((s * .094, -.12, 0), .03, .014, "carmesi", "x", 18, b=.003) for s in (1, -1)]
    o.cil((0, -.12, 0), .121, .03, "carmesi", "x", 34, tapas=False)
    # manga de munición hacia el arma
    P = [(.09, -.1, -.06), (.16, -.09, -.14), (.2, -.0, -.22), (.17, .1, -.26)]
    o.tubo(P, .026, "junta", 10)
    for a, b in zip(P, P[1:]):
        for t in (.15, .5, .85): q = V(a) + (V(b) - V(a)) * t; o.caja(q, (.05, .05, .012), "grafito", b=.004, r=None)
    o.caja((0, -.05, .17), (.2, .06, .05), "hueso2", b=.01); [o.caja((-.06 + i * .03, -.05, .2), (.012, .05, .02), "grafito", b=.003) for i in range(5)]


def moc_tirador(o):
    o.caja((0, -.03, .02), (.17, .06, .2), "hueso2", b=.014); o.cil((0, -.08, .05), .036, .2, "grafito", "x", 20, b=.006); o.cil((0, -.08, .05), .038, .03, "carmesi", "x", 20, tapas=False)
    o.caja((0, -.068, -.05), (.1, .02, .06), "grafito", b=.005); o.caja((0, -.08, -.05), (.03, .004, .008), "ojo")
    # paño carmesí del comisario, en tres tiras (cuelgan de un hueso propio)
    o.en("tiras", "tira@tirador")
    for x, L, w in ((-.075, .5, .07), (0, .58, .075), (.075, .46, .07)):
        S = [[V([x * (1 + .35 * t) + s * w / 2 * (1 - .12 * t) * k, -.03 - .11 * math.sin(min(1, t * 1.4) * 1.57) - .02 * math.sin(6 * t + x * 30) + (.004 if c else 0), .1 - L * t]) for k, c in ((-1, 0), (0, 0), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))] for t in np.linspace(0, 1, 9) for s in (1,)]
        n = 6; v = [p for r in S for p in r[:n]]; f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(8) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(8 * n + i for i in range(n))]
        cerrar(o, v, f, "tela")


MATS["tela"] = dict(c=(112, 18, 22), r=.9, me=0., g=.2, s=1., ba=0., fi=(60, 12, 14))


# -- armas (origen en el hueso del arma, caño hacia +Y) ----------------------------------------------------
def suelto(o, f):
    """Lo que se cambia al recargar va en su propio hueso, así la mano se lo lleva."""
    j, h = o.juego, o.hueso; o.en(j.replace("arma", "carg"), h.replace("gun", "carg")); f(); o.en(j, h)


def empunadura(o, y=-.03): o.mover(mat(rot("x", 14), (0, y, -.03))); o.caja((0, 0, -.055), (.032, .042, .1), "goma", b=.008); o.volver(); o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .075, -.075), (0, y + .08, -.035)], .0035, "grafito", 6)


def arma_asalto(o):
    piel(o, [(-.24, 0, .0, .022, .045), (-.2, 0, .002, .026, .055), (-.12, 0, .006, .026, .04), (-.05, 0, .01, .027, .042), (.1, 0, .012, .028, .046), (.2, 0, .012, .026, .036)], "hueso", 18, 3.6, "y")
    o.caja((0, .0, .004), (.06, .24, .03), "grafito", b=.006); o.caja((0, -.247, -.002), (.044, .014, .1), "goma", b=.005)
    cascara(o, [(.2, 0, .012, .027, .034), (.24, 0, .012, .03, .036), (.36, 0, .012, .026, .031), (.4, 0, .012, .021, .025)], "hueso", -60, 240, .006, 18, 3., "y"); o.caja((0, .3, .012), (.03, .2, .03), "grafito", b=.006)
    cascara(o, [(.225, 0, .012, .029, .036), (.245, 0, .012, .03, .036)], "carmesi", -58, 238, .009, 18, 3., "y")
    [o.caja((s * .032, .32 + i * .018, .014), (.006, .009, .02), "brasa") for s in (1, -1) for i in range(3)]
    o.cil((0, .44, .012), .0105, .16, "acero", "y", 14); o.torno((0, .54, .012), [(.012, -.04), (.018, -.034), (.018, .03), (.014, .036), (.009, .036)], "grafito", "y", 18); [o.caja((0, .53 + i * .014, .028), (.02, .005, .008), "negro") for i in range(3)]
    empunadura(o); o.mover(mat(rot("x", -10), (0, .1, -.03))); suelto(o, lambda: (o.caja((0, 0, -.07), (.028, .06, .14), "hueso2", b=.007), o.caja((0, .0, -.137), (.032, .066, .016), "carmesi", b=.004))); o.volver()
    o.caja((0, .06, .062), (.018, .22, .012), "grafito", b=.003); [o.caja((0, -.03 + i * .016, .069), (.02, .007, .005), "grafito") for i in range(12)]
    o.caja((0, .03, .092), (.036, .075, .04), "grafito", b=.009); lente(o, (0, .069, .094), .012, .012); o.cil((0, -.01, .094), .013, .01, "vidrio", "y", 14)
    o.caja((.032, .1, .02), (.006, .05, .014), "ojo"); o.caja((0, .28, -.03), (.024, .05, .04), "goma", b=.007)


def arma_antitanque(o):
    R = .058; y0 = -.36
    o.cil((0, .1, .07), R, .92, "hueso", "y", 30, tapas=False, hueco=R - .008)
    for y, a, m in ((-.34, .05, "grafito"), (-.12, .05, "grafito"), (.13, .045, "carmesi"), (.33, .05, "grafito"), (.545, .05, "grafito")): o.cil((0, y, .07), R + .007, a, m, "y", 30, b=.004, hueco=R - .006)
    o.torno((0, -.4, .07), [(R - .01, .02), (R, .02), (R + .022, -.05), (R + .012, -.05)], "grafito", "y", 28, cerrado=True)
    suelto(o, lambda: o.torno((0, .5, .07), [(.03, -.2), (.05, -.06), (.044, .02), (.02, .075), (.004, .095)], "carmesi", "y", 24))
    o.caja((-.082, .1, .1), (.06, .14, .085), "hueso2", b=.012); lente(o, (-.082, .178, .108), .024, .024); o.cil((-.082, .02, .108), .018, .02, "vidrio", "y", 16); o.caja((-.082, .1, .15), (.03, .09, .016), "grafito", b=.004)
    empunadura(o); o.caja((0, .0, .0), (.044, .16, .035), "grafito", b=.008); o.caja((0, .26, -.02), (.034, .044, .075), "goma", b=.009); o.caja((0, -.2, -.005), (.05, .16, .03), "goma", b=.01)
    [o.caja((.062, .0 + i * .03, .07), (.006, .012, .03), "brasa") for i in range(3)]; o.caja((.06, .22, .07), (.006, .09, .04), "marca")


def arma_apoyo(o):
    piel(o, [(-.26, 0, .0, .034, .05), (-.2, 0, .0, .05, .062), (0, 0, .004, .054, .064), (.09, 0, .004, .058, .066), (.13, 0, .004, .05, .058)], "hueso", 24, 3.2, "y")
    cascara(o, [(-.05, 0, .002, .054, .063), (.03, 0, .004, .056, .065)], "carmesi", -50, 230, .008, 22, 3.2, "y"); o.cil((0, .16, .004), .046, .08, "grafito", "y", 26, b=.006)
    for k in range(6):
        a = math.pi / 3 * k; o.cil((.029 * math.cos(a), .42, .004 + .029 * math.sin(a)), .0095, .48, "acero", "y", 10); o.cil((.029 * math.cos(a), .665, .004 + .029 * math.sin(a)), .0125, .03, "grafito", "y", 10)
    for y in (.3, .46, .62): o.cil((0, y, .004), .046, .022, "grafito", "y", 26, b=.004)
    o.cil((0, .4, .004), .013, .44, "junta", "y", 10); tor(o, (0, .205, .004), .047, .0045, "brasa", "y", 26, 6)
    empunadura(o, -.06); o.caja((0, -.285, .0), (.05, .05, .085), "goma", b=.01)
    o.tubo([(-.03, -.05, .066), (-.03, -.04, .11), (-.03, .12, .11), (-.03, .13, .066)], .009, "grafito", 8); o.caja((-.03, .04, .11), (.026, .1, .024), "goma", b=.006)
    suelto(o, lambda: o.caja((.062, .02, -.03), (.05, .1, .07), "hueso2", b=.01)); o.caja((0, .29, -.065), (.034, .05, .06), "goma", b=.009); o.caja((0, .24, -.05), (.03, .12, .03), "grafito", b=.006)


def arma_tirador(o):
    piel(o, [(-.3, 0, -.01, .021, .055), (-.27, 0, -.008, .024, .058), (-.17, 0, .0, .024, .036), (-.05, 0, .01, .025, .036), (.12, 0, .012, .027, .042), (.2, 0, .012, .024, .032)], "hueso", 18, 3.6, "y"); o.caja((0, -.305, -.01), (.04, .014, .115), "goma", b=.005)
    o.caja((0, -.2, .045), (.026, .1, .02), "goma", b=.006)
    for s in (1, -1): o.caja((s * .014, .48, .012), (.012, .62, .034), "grafito", b=.004); [o.caja((s * .02, .26 + i * .075, .012), (.012, .03, .044), "hueso2", b=.004) for i in range(7)]
    o.caja((0, .47, .012), (.012, .6, .012), "brasa"); o.torno((0, .8, .012), [(.02, -.04), (.027, -.03), (.027, .03), (.02, .04), (.01, .04)], "grafito", "y", 18); cascara(o, [(.14, 0, .012, .028, .044), (.17, 0, .012, .027, .038)], "carmesi", -50, 230, .005, 18, 3.4, "y")
    empunadura(o); o.mover(mat(rot("x", -6), (0, .1, -.03))); suelto(o, lambda: o.caja((0, 0, -.04), (.028, .075, .07), "hueso2", b=.007)); o.volver()
    o.caja((0, .04, .056), (.018, .22, .014), "grafito", b=.003); o.torno((0, .06, .098), [(.02, -.15), (.024, -.145), (.024, -.09), (.017, -.075), (.017, .05), (.03, .08), (.03, .14), (.027, .145)], "grafito", "y", 24); lente(o, (0, .205, .098), .022, .014); o.cil((0, -.092, .098), .02, .004, "vidrio", "y", 18); o.caja((.026, .05, .1), (.02, .03, .026), "hueso2", b=.004); [o.cil((0, y, .08), .022, .016, "grafito", "y", 18, b=.003) for y in (.0, .1)]
    for s in (1, -1): o.tubo([(s * .018, .34, -.012), (s * .024, .5, -.03), (s * .026, .6, -.034)], .006, "acero", 8)
    o.caja((0, .3, -.018), (.03, .1, .03), "goma", b=.007)


def construir():
    o = Obra(); o.mover(mat(np.eye(3) * ESC))
    torso(o); cadera(o); pierna(o); brazo(o)
    ESX = np.diag([-1., 1, 1, 1]); der = lambda h: h; izq = lambda h: h[:-1] + "L" if h.endswith("R") else h
    for j in ("torso_l", "cadera_l", "muslo", "cana", "pie", "brazo", "antebrazo"): o.copias[j] = [(np.eye(4), der), (ESX, izq)]
    g = globals()
    for c in CLASES:
        for k, b, z in (("cab", "head", (0, 0, 1.54)), ("moc", "chest", (0, -.15, 1.36)), ("arma", "gun", (.1, .2, 1.34))):
            t = V(SITIO[c]) + V([0, {"cab": 0, "moc": 2.5, "arma": 5.}[k], z[2]])
            o.en(f"{k}_{c}", f"{b}@{c}"); o.mover(mat(None, t)); g[f"{k}_{c}"](o); o.volver(); o.corre = getattr(o, "corre", {})
            for h in {"chest": (b, "tira"), "gun": (b, "carg")}.get(b, (b,)): o.corre[f"{h}@{c}"] = (V(z) - t).tolist()
    return o
