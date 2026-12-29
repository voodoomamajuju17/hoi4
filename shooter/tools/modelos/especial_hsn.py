"""Arma especial y dron de Alta Mar (HSN): el Arpón de Cabrestante, un cañón ballenero acortado para llevar a mano (caño verde petróleo con aros
de latón, la obra viva en rojo óxido, el carrete de cable a la vista, puños en soga alquitranada) y la Pardela, ave marina de chapa blanca y gris
con la franja verde agua, las puntas dobladas para arriba, la cola en V y el gancho de carga debajo del morro.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cascara, tor, cerrar
from armas import prisma
from nas_yanakuna import caja, torno, disco
from hsn_marineros import gaviota, tridente
from armas_hsn import MATS as M0

MATS = {k: dict(v) for k, v in M0.items()}
MATS["mar"].update(c=(24, 88, 88), c2=(19, 72, 74), g=.7, pan=2.1, fi=(176, 196, 188)); MATS["blanca"].update(pan=2.1)
MATS.update(
    quilla=dict(c=(132, 50, 34), c2=(108, 40, 28), cm=.6, cu=.5, cb=.12, r=.6, me=.05, g=.75, s=.9, ba=0., fi=(196, 178, 164)),       # la obra viva: antiincrustante gastado
    brea=dict(c=(58, 45, 34), c2=(38, 30, 24), cm=1.6, cu=.5, cb=.1, r=.66, me=0., g=.45, s=.9, ba=0., fi=(122, 100, 74)),             # soga alquitranada
    cable=dict(c=(142, 146, 146), c2=(122, 127, 129), cm=1.1, cu=.5, cb=.2, r=.34, me=.8, g=.3, s=.35, ba=0., fi=(188, 192, 190)), hebra=dict(c=(76, 80, 84), r=.5, me=.5, g=0., s=.3, ba=0., pin=True),
    luz=dict(c=(48, 214, 200), r=.2, g=0., s=0., ba=0., em=1.))                                                                                                            # turquesa: más clara, prendida se ve blanca
DEL_DRON = ("blanca", "gris", "mar", "mar2", "oro", "acero", "grafito", "negro", "vidrio", "luz", "marca", "naranja")
for _k in DEL_DRON: MATS["d_" + _k] = dict(MATS[_k])                       # los mismos colores con menos textura: al dron nunca se lo ve de tan cerca
MATS["d_blanca"].update(c=(214, 218, 211), c2=(202, 207, 200), pan=2.4); MATS["d_gris"].update(c=(112, 122, 128), c2=(99, 109, 115), pan=2.4); MATS["d_mar"].update(c=(26, 124, 119), c2=(20, 106, 104), pan=2.4)
Z0 = .085                                                                  # eje del caño


# -- formas ------------------------------------------------------------------------------------------------------
def red(o, P, m, hacia):
    """Malla abierta por filas de puntos, con la cara del lado de `hacia` (un vector, o una función del punto)."""
    P = V(P, float); a, b = P.shape[:2]; v = P.reshape(-1, 3); f = [(j * b + i, j * b + i + 1, j * b + b + i + 1, j * b + b + i) for j in range(a - 1) for i in range(b - 1)]; s = 0.
    for c in f: q = v[list(c)]; s += np.dot(np.cross(q[2] - q[0], q[3] - q[1]), hacia(q.mean(0)) if callable(hacia) else hacia)
    o.malla(v, [c[::-1] for c in f] if (s < 0) != (np.linalg.det(o.pila[-1][:3, :3]) < 0) else f, m)


def pinta(o, v, caras, hacia=None):
    """Una sola malla cerrada con varios colores, `caras` = [(cara, material)]: el dibujo va en la piel, así de lejos no se despega ni deja ver la chapa de abajo. Si es abierta, `hacia` (un vector, o una función del punto) dice para dónde mira."""
    v = V(v, float); h = hacia if callable(hacia) else lambda p: hacia; s = sum(np.dot(v[c[0]], np.cross(v[c[i]], v[c[i + 1]])) if hacia is None else np.dot(np.cross(v[c[i]] - v[c[0]], v[c[i + 1]] - v[c[0]]), h(v[c[0]])) for c, _ in caras for i in range(1, len(c) - 1)); g = {}; inv = (s < 0) != (np.linalg.det(o.pila[-1][:3, :3]) < 0)
    for c, m in caras: g.setdefault(m, []).append(c[::-1] if inv else c)
    for k, (m, F) in enumerate(g.items()): o.malla(v if k == 0 else np.zeros((0, 3)), F if k == 0 else [[i - len(v) for i in c] for c in F], m)              # los otros colores usan los vértices de la primera


def forrada(o, secs, A, color, e=2.2, tapas=("", "")):
    """piel() a lo largo de Y con los ángulos A (grados) a gusto y pintada: color(tramo, gajo) da el material."""
    n = len(A); v = []; k = 2 / e
    for y, x, z, a, b in secs: v += [(x + a * math.copysign(abs(c) ** k, c), y, z + b * math.copysign(abs(q) ** k, q)) for c, q in ((math.cos(math.radians(g)), math.sin(math.radians(g))) for g in A)]
    F = [((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i), color(j, i)) for j in range(len(secs) - 1) for i in range(n)]
    pinta(o, v, F + [(q, m) for q, m in ((tuple(range(n - 1, -1, -1)), tapas[0]), (tuple((len(secs) - 1) * n + i for i in range(n)), tapas[1])) if m])


def barrido(o, P, m, n=7):
    """Barra de grueso variable por una curva (y, z, radio) del plano x=0, con el marco fijo en X: no se retuerce."""
    P = V(P, float); D = np.gradient(P[:, :2], axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; v = [(math.cos(w) * r, y - math.sin(w) * r * d[1], z + math.sin(w) * r * d[0]) for (y, z, r), d in zip(P, D) for w in (2 * math.pi * (k + .5) / n for k in range(n))]; k = len(P)
    cerrar(o, v, [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for i in range(k - 1) for j in range(n)] + [tuple(range(n - 1, -1, -1)), tuple((k - 1) * n + j for j in range(n))], m)


def remache(o, p, n, m="oro", r=.0032, h=.0022, k=5):
    """Remache de cabeza redonda sobre la normal n."""
    p, n = V(p, float), V(n, float); n = n / np.linalg.norm(n); a = np.cross(n, [0, 0, 1.] if abs(n[2]) < .9 else [1., 0, 0]); a /= np.linalg.norm(a); b = np.cross(n, a); W = [2 * math.pi * i / k for i in range(k)]
    v = [p + n * z + q * (math.cos(w) * a + math.sin(w) * b) for q, z in ((r, -.0004), (r * .72, h * .8)) for w in W] + [p + n * h]; o.malla(v, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [(k + i, k + (i + 1) % k, 2 * k) for i in range(k)], m)


def trenza(o, P, r, paso, m="cable", hebras=3, por_vuelta=4, lados=3):
    """Cable de hebras retorcidas por una lista de puntos."""
    P = V(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(4, int(L[-1] / paso * por_vuelta)); S = np.linspace(0, L[-1], n + 1); C = V([[np.interp(s, L, P[:, k]) for k in range(3)] for s in S]); D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]
    A = np.cross(D, [0, 0, 1.]); A /= np.linalg.norm(A, axis=1)[:, None]; B = np.cross(D, A)
    for h in range(hebras): w = 2 * math.pi * (S / paso + h / hebras); o.tubo(C + (A * np.cos(w)[:, None] + B * np.sin(w)[:, None]) * r * .56, r * .6, m, lados)


def curva(P, n=5):
    """Curva suave que pasa por los puntos."""
    P = [V(q, float) for q in P]; q = []
    for i in range(len(P) - 1):
        a, b, c, e = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; q += [.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3) for f in np.linspace(0, 1, n + 1)[:-1]]
    return q + [P[-1]]


def soga(o, S, n, r, m="brea", k=12, e=2.2, eje="z"):
    """n vueltas de soga apretadas sobre una piel."""
    t = [s[0] for s in S]; p = (t[-1] - t[0]) / n; I = lambda q, d: (q, *(np.interp(q, t, [s[c] for s in S]) + (d if c > 2 else 0) for c in range(1, 5))); piel(o, [I(t[0] + p * (i + f), d) for i in range(n) for f, d in ((.02, -r * .15), (.25, r), (.75, r))] + [I(t[-1], -r * .15)], m, k, e, eje, tapas=False)


def vuelta(o, c, a, b, r, m, n=12, k=5, u=(1, 0, 0), w=(0, 1, 0)):
    """Una vuelta de soga suelta: elipse de radios a, b en el plano u-w."""
    c, u, w = V(c, float), V(u, float), V(w, float); t = np.linspace(0, 2 * math.pi, n + 1); o.tubo([c + u * a * math.cos(q) + w * b * math.sin(q) for q in t], r, m, k)


def arco_gatillo(o, y0, y1, z0, z1, m, w=.011, g=.0036):
    """guardamonte() de una sola pieza."""
    P = [(y1, z0), (y1 - .003, z1 + .008), (y1 - .012, z1), (y0 + .008, z1 + .001), (y0, z1 + .009)]; prisma(o, P + [(y0 + g, z1 + .0085), (y0 + .0085, z1 + g + .0005), (y1 - .0135, z1 + g), (y1 - .003 - g * .9, z1 + .0085), (y1 - g, z0)], w, m, .001)


def uña(o, m, w=.0072): prisma(o, [(.0045, .0045), (-.0048, .0045), (-.0056, -.008), (-.0044, -.0158), (-.0016, -.0202), (.0032, -.0192), (.0055, -.011), (.006, -.002)], w, m, .0014)


def en_canio(y0, s, R, esc, g0=0.): return lambda x, y, d: (s * math.cos(math.radians(g0) + y * esc / R) * (R + d), y0 + s * x * esc, Z0 + math.sin(math.radians(g0) + y * esc / R) * (R + d))        # un dibujo de -1 a 1 envuelto en el costado del caño
RADIO = [(-.1762, .02), (-.176, .036), (-.166, .045), (-.15, .049), (.03, .049), (.05, .0435), (.2, .0405), (.36, .0395)]
def rc(y): return float(np.interp(y, [a for a, _ in RADIO], [b for _, b in RADIO]))


# -- Arpón de Cabrestante ----------------------------------------------------------------------------------------
def canio(o):
    A = [*np.linspace(-19.5, 199.5, 16), *np.linspace(207, 333, 10)]; forrada(o, [(y, 0, Z0, r, r) for y, r in RADIO], A, lambda j, i: "mar" if i < 15 or j < 3 else "blanca" if i in (15, 25) else "quilla", 2.)      # la obra viva y la línea de flotación
    for y, w, h in ((-.147, .0085, .0042), (-.047, .006, .0038), (.04, .0085, .0066), (.142, .006, .0038), (.244, .006, .0038)):
        r = rc(y); torno(o, (0, y, Z0), [(r - .001, -w), (r + h, -w * .7), (r + h, w * .7), (r - .001, w)], "oro", "y", 18)
        for a in (22.5, 67.5, 112.5, 157.5, 202.5, -22.5): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); remache(o, (c * (r + h - .0003), y, Z0 + s * (r + h - .0003)), (c, 0, s), "oro", .0031, .0022, 4)
    # la boca: collar octogonal de a bordo y el labio de latón vuelto; adentro, el ánima
    o.torno((0, .358, Z0), [(.039, -.013), (.0475, -.013), (.0515, -.008), (.0515, .017), (.0485, .021), (.041, .0205)], "gris", "y", 8, tapas=False); torno(o, (0, .376, Z0), [(.043, -.002), (.0495, .025), (.0525, .035), (.0515, .044), (.036, .046), (.0325, .04)], "oro", "y", 24)
    o.torno((0, 0, Z0), [(.0325, .417), (.0325, .345), (.0005, .344)], "negro", "y", 14, tapas=False)
    for a in range(0, 360, 45): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); remache(o, (c * .0475, .3625, Z0 + s * .0475), (c, 0, s), "oro", .0038, .0026)
    # calado pintado en la proa y la gaviota atrás
    for s in (1, -1):
        q = en_canio(.296, s, rc(.3) + .0006, .05, 8)
        for i in range(6): x0, h = -.62 + i * .24, (.3 if i % 2 == 0 else .16); H = np.linspace(-h, h, 4 if h > .2 else 3); [o.malla([q(x0, a, 0), q(x0 + .075, a, 0), q(x0 + .075, b, 0), q(x0, b, 0)], [(0, 1, 2, 3)], "blanco") for a, b in zip(H, H[1:])]
        gaviota(o, en_canio(-.098, s, .0502, .027, 8), "insignia")


CULATA = [(-.262, 0, .057, .0165, .052), (-.246, 0, .06, .0175, .05), (-.215, 0, .067, .017, .041), (-.19, 0, .076, .02, .033), (-.17, 0, .083, .03, .034)]
def bastidor(o):
    """Lomo de abajo que junta los dos puños, y la culata de casco de bote."""
    prisma(o, [(-.078, .064), (-.078, .052), (-.052, .0365), (.236, .033), (.252, .042), (.252, .064)], .036, "mar2", .004); prisma(o, [(-.06, .0395), (-.05, .035), (.234, .0305), (.246, .0385), (.246, .0425), (-.062, .0425)], .0395, "oro", .0014)
    for s in (1, -1): [remache(o, (s * .0178, y, .0515), (s, 0, 0), "oro", .003, .002) for y in (-.05, .09, .236)]
    piel(o, CULATA, "blanca", 16, 2.6, "y"); I = lambda y: [np.interp(y, [q[0] for q in CULATA], [q[k] for q in CULATA]) for k in range(1, 5)]
    red(o, [[punto2(I(y), a, d) + V((0, y, 0)) for a, d in zip((38, 38, 64, 90, 116, 142, 142), (-.0006, .0014, .0014, .0014, .0014, .0014, -.0006))] for y in (-.262, -.246, -.215, -.198)], "mar", (0, 0, 1))
    piel(o, [(-.28, 0, .055, .0145, .052), (-.276, 0, .055, .0175, .056), (-.262, 0, .056, .018, .0555), (-.258, 0, .056, .016, .052)], "goma", 14, 3.2, "y"); soga(o, [(-.194, 0, .0745, .0225, .0372), (-.172, 0, .082, .031, .038)], 2, .005, "brea", 14, 2.4, "y")


def punto2(c, g, d, e=2.6): w, k = math.radians(g), 2 / e; a, b = math.cos(w), math.sin(w); return V((c[0] + (c[2] + d) * math.copysign(abs(a) ** k, a), 0, c[1] + (c[3] + d) * math.copysign(abs(b) ** k, b)))


def punos(o):
    """Los dos puños forrados en soga alquitranada, con casquillo de latón."""
    L, w = .102, .03; o.mover(mat(rot("x", -math.degrees(.36)), (0, -.018, .033))); soga(o, [(-L + .003, 0, .0015, w * .47, .0244), (-L * .7, 0, -.001, w * .42, .0228), (-L * .4, 0, -.001, w * .47, .0228), (-.004, 0, 0, w * .43, .022)], 6, .0046, "brea", 12, 2.4); piel(o, [(-L - .007, 0, .002, w * .52, .0285), (-L - .002, 0, .002, w * .6, .0312), (-L + .006, 0, .002, w * .56, .0295)], "oro", 14, 2.6); o.volver()
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); soga(o, [(-.055, 0, 0, .0116, .0142), (.004, 0, 0, .0112, .0138)], 4, .0046, "brea", 10, 2.3); piel(o, [(-.064, 0, 0, .0125, .015), (-.06, 0, 0, .0162, .0188), (-.054, 0, 0, .0152, .018)], "oro", 12, 2.6); o.volver()
    arco_gatillo(o, -.014, .026, .036, .005, "oro"); o.mover(mat(None, (0, .001, .042))); uña(o, "acero"); o.volver()


EJE = V((-.082, .044, .097))                                               # el del carrete
def cabrestante(o):
    """Lo fijo del cabrestante: soporte, trinquete, freno y, del otro lado del caño, la caja de engranajes."""
    x, y, z = EJE; prisma(o, [(-.012, .05), (.1, .05), (.098, .08), (.066, .118), (.024, .118), (-.006, .139), (-.028, .139), (-.028, .124), (-.012, .094)], .009, "gris", .002, -.0505); torno(o, (0, y, z), [(.0005, -.1135), (.009, -.1135), (.0115, -.111), (.0115, -.107)], "oro", "x", 14); o.cil((-.084, y, z), .0085, .058, "acero", "x", 10, tapas=False)
    # brazo de afuera, abierto para que el carrete se vea
    prisma(o, [(y - .012, z - .012), (y + .012, z - .012), (y + .013, z + .01), (y + .006, z + .015), (y - .006, z + .015), (y - .013, z + .01)], .006, "gris", .0016, -.1085); prisma(o, [(y - .0085, z - .01), (y - .0225, .024), (y - .008, .024), (y + .0085, z - .01)], .006, "gris", .0016, -.1085); o.caja((-.0625, y - .0152, .0292), (.097, .018, .0115), "gris", b=.002); caja(o, (-.0225, y - .0152, .0385), (.0085, .026, .021), "gris", .002); [remache(o, (-.0264, y - .0152 + q, .0415), (-1, 0, 0), "oro", .0028, .002) for q in (-.0085, .0085)]; remache(o, (-.1114, y - .0135, .034), (-1, 0, 0), "oro", .003, .002)
    prisma(o, [(-.026, .128), (-.012, .124), (.012, .1385), (.0095, .143), (-.008, .1405), (-.026, .137)], .0065, "oro", .0012, -.0575); remache(o, (-.0607, -.0195, .1325), (-1, 0, 0), "acero", .0034, .0024)                                             # la uña del trinquete
    # caja de engranajes del costado derecho
    torno(o, (0, y, Z0), [(.0365, .022), (.0365, .058), (.0335, .0635), (.0215, .066), (.021, .0682), (.0005, .0686)], "blanca", "x", 18); torno(o, (0, y, Z0), [(.036, .044), (.04, .0458), (.04, .0512), (.036, .053)], "oro", "x", 18)
    [remache(o, (.0643, y + math.cos(a) * .028, Z0 + math.sin(a) * .028), (1, 0, .0), "oro", .003, .002) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; tridente(o, disco((.0688, y, Z0 + .0005), (0, 1, 0), (0, 0, 1), .0165), "marca", .0002)
    # el cable: del carrete, por la guía, adentro del caño
    trenza(o, curva([(-.0815, y + .004, z + .0495), (-.0795, .1, .1375), (-.073, .152, .128), (-.0645, .19, .1185), (-.052, .222, .1085), (-.034, .25, .1)], 4), .0034, .046); g = V((-.0642, .191, .1183)); tor(o, g, .0084, .0034, "oro", "y", 11, 4); prisma(o, [(.183, .09), (.199, .09), (.195, .1105), (.187, .1105)], .007, "oro", .0012, -.0605); caja(o, (-.0505, .191, .0925), (.026, .022, .008), "oro", .002, rot("y", -12))
    o.mover(mat(rot("z", 9) @ rot("y", 24), (-.0398, .2415, .1035))); o.torno((0, 0, 0), [(.0125, -.003), (.0125, .0016), (.0105, .0032), (.0072, .0032), (.0066, .001)], "oro", "x", 14, r=rot("z", 180), tapas=False); o.malla([(-.0012, .0072 * math.cos(a), .0072 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], [tuple(range(11, -1, -1))], "negro"); o.volver()


def cubierta(o):
    """Lo que se ve al apuntar: la rosa de los vientos, las miras de aro y la cornamusa con su cabo."""
    o.mover(mat(rot("x", 15), (0, -.1, .1395))); torno(o, (0, 0, 0), [(.0215, -.014), (.0262, -.001), (.0262, .0045), (.0235, .0064), (.0215, .0038)], "oro", "z", 22); q = disco((0, 0, .0039), (1, 0, 0), (0, 1, 0), .0218); o.malla([q(math.cos(a), math.sin(a), 0) for a in np.linspace(0, 2 * math.pi, 29)[:-1]], [tuple(range(28))], "blanco")
    for i in range(24): a = math.pi * i / 12; r0 = .84 if i % 3 else .76; o.malla([q(r * math.cos(a + k), r * math.sin(a + k), .0002) for r, k in ((r0, -.028), (.95, -.024), (.95, .024), (r0, .028))], [(0, 1, 2, 3)], "marca")
    for i in (1, 3, 5, 7, 0, 2, 4, 6):                                       # ocho vientos: cada punta, mitad clara y mitad oscura
        a = math.pi * i / 4 + math.pi / 2; R = .7 if i % 2 == 0 else .44; e = .0004 + .0002 * (i % 2 == 0); P = lambda r, b: q(r * math.cos(a + b), r * math.sin(a + b), e); o.malla([P(0, 0), P(R, 0), P(.17, math.pi / 4)], [(0, 1, 2)], "naranja" if i == 0 else "marca"); o.malla([P(0, 0), P(.17, -math.pi / 4), P(R, 0)], [(0, 1, 2)], "naranja" if i == 0 else "insignia")
    [remache(o, (math.cos(a) * .0246, math.sin(a) * .0246, .0054), (0, 0, 1), "acero", .0015, .0012) for a in np.linspace(.4, 2 * math.pi + .4, 6)[:-1]]; o.volver()
    for y, R, zb, n in ((-.047, .0135, .137, 20), (.3625, .0105, .1345, 12)): zc = OJO; tor(o, (0, y, zc), R, .0017, "oro", "y", n, 4); prisma(o, [(y - .009, zb - .004), (y + .009, zb - .004), (y + .0055, zb + .006), (y + .003, zc - R + .001), (y - .003, zc - R + .001), (y - .0055, zb + .006)], .0075, "oro", .0012)
    prisma(o, [(.3612, OJO - .0098), (.3638, OJO - .0098), (.3632, OJO - .0012), (.3618, OJO - .0012)], .0017, "naranja", .0004)
    # cornamusa
    o.mover(mat(rot("y", -34), (0, .294, Z0)) @ mat(None, (0, 0, .0395))); prisma(o, [(-.026, -.002), (.026, -.002), (.023, .003), (-.023, .003)], .016, "oro", .0012); [prisma(o, [(s * .006, .002), (s * .016, .002), (s * .014, .012), (s * .008, .012)], .008, "oro", .0012) for s in (1, -1)]; piel(o, [(-.043, 0, .0175, .0018, .0018), (-.036, 0, .016, .0036, .0034), (-.02, 0, .0135, .0046, .0042), (.02, 0, .0135, .0046, .0042), (.036, 0, .016, .0036, .0034), (.043, 0, .0175, .0018, .0018)], "oro", 8, 2.2, "y")
    for k in range(2):                                                    # el cabo, en ocho sobre los cuernos
        z = .0115 + k * .0062; o.tubo([(math.sin(2 * t) * (.0098 + .001 * k), math.sin(t) * (.0255 - .0025 * k), z + .0022 * math.sin(2 * t) * math.cos(t) + .0008 * math.cos(t * 2)) for t in np.linspace(0, 2 * math.pi, 15)], .0035, "cabo", 4)
    o.tubo([(.0, .022, .011), (.009, .017, .006), (.0145, .004, -.0025), (.0165, -.014, -.0075), (.0185, -.03, -.0125)], .0033, "cabo", 4); o.volver()


OJO = .172
def arpon(o):
    """Origen en la cola: .525 de largo. La punta va casi parada: de costado se ven las dos barbas y, apuntando, una asoma por arriba del labio."""
    o.torno((0, 0, 0), [(.009, 0), (.009, .32)], "acero", "y", 10, tapas=False); torno(o, (0, 0, 0), [(.0005, -.001), (.0125, .0), (.014, .004), (.014, .017), (.0088, .021)], "oro", "y", 11); tor(o, (0, -.006, 0), .009, .0028, "acero", "x", 9, 4)
    torno(o, (0, .18, 0), [(.0305, .0), (.032, .004), (.032, .009), (.0285, .0135), (.0215, .0145), (.013, .03), (.0092, .033)], "oro", "y", 14); [remache(o, (math.cos(a) * .0255, .1936, math.sin(a) * .0255), (0, 1, 0), "acero", .0026, .002) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
    soga(o, [(.2165, 0, 0, .0095, .0095), (.262, 0, 0, .0095, .0095)], 5, .0042, "cabo", 8, 2., "y")
    o.mover(mat(rot("y", 72), (0, .305, 0))); torno(o, (0, 0, 0), [(.009, -.046), (.0128, -.04), (.0155, -.004), (.0155, .0045)], "grafito", "y", 13); torno(o, (0, 0, 0), [(.0153, .004), (.0164, .0055), (.0164, .0105), (.0153, .012)], "luz", "y", 13); torno(o, (0, 0, 0), [(.0155, .0115), (.0155, .02), (.0128, .034), (.0098, .052)], "grafito", "y", 13)
    [caja(o, (math.cos(a) * .0162, .008, math.sin(a) * .0162), (.0026, .0095, .0045), "oro", 0., rot("y", -math.degrees(a))) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
    H = [(.034, .009, .0105), (.06, .0262, .0098), (.076, .0272, .009), (.15, .0155, .0062), (.196, .006, .0036), (.22, .0003, .0003)]; v = []                # hoja de cuatro caras con el lomo
    for y, a, b in H: v += [(a, y, 0), (a * .13, y, b), (-a * .13, y, b), (-a, y, 0), (-a * .13, y, -b), (a * .13, y, -b)]
    k = len(H); cerrar(o, v, [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(k - 1) for j in range(6)] + [tuple(range(5, -1, -1)), tuple((k - 1) * 6 + j for j in range(6))], "acero")
    for s in (1, -1): o.mover(mat(rot("y", 90 if s > 0 else -90))); prisma(o, [(.062, .008), (.056, .021), (.038, .035), (.014, .0475), (-.016, .0565), (-.052, .061), (-.024, .047), (-.003, .0345), (.013, .0215), (.019, .008)], .0072, "oro", .0019); o.volver(); [remache(o, (s * .0165, .0425, q * .0035), (0, 0, q), "acero", .0038, .0028) for q in (1, -1)]
    o.volver()


def carrete(o):
    """Origen en el eje, gira en X: el plato de afuera con rayos, el de adentro dentado para el trinquete, y el cable adujado."""
    N, h = 5, .037 / 5; B = [q for i in range(N) for x in (-.0185 + h * i,) for q in ((.0432, x), (.0466, x + h * .27), (.0466, x + h * .73))]; torno(o, (0, 0, 0), B + [(.0432, .0185)], "cable", "x", 16)
    q = lambda x, a: (x, math.cos(a) * .0469, math.sin(a) * .0469)       # las hebras, en trazos cruzados sobre el lomo de cada vuelta
    for i in range(N):
        for j in range(32): x, a = -.0185 + h * i, 2 * math.pi * (j + .5 * (i % 2)) / 32; o.malla([q(x + h * .2, a), q(x + h * .2, a + .055), q(x + h * .8, a + .195), q(x + h * .8, a + .14)], [(0, 1, 2, 3)], "hebra")
    W = np.linspace(0, 2 * math.pi, 25)[:-1]
    o.malla([(-.0186, math.cos(a) * .052, math.sin(a) * .052) for a in W], [tuple(range(23, -1, -1))], "grafito")
    o.torno((-.0205, 0, 0), [(.0495, -.003), (.0595, -.0026), (.0612, 0), (.0595, .0026), (.0425, .0026)], "oro", "x", 24, cerrado=True)
    for i in range(6): o.mover(mat(rot("x", 60 * i), (-.0205, 0, 0))); prisma(o, [(.012, -.0066), (.052, -.0043), (.052, .0043), (.012, .0066)], .0046, "blanca", .0013); remache(o, (-.0026, .0545, 0), (-1, 0, 0), "acero", .003, .0022); o.volver()
    torno(o, (0, 0, 0), [(.018, -.0195), (.0185, -.0235), (.0165, -.0262), (.0105, -.0275), (.0085, -.0262)], "oro", "x", 14); torno(o, (0, 0, 0), [(.0466, .0186), (.0572, .0186), (.0572, .0232)], "grafito", "x", 24); n = 18; d = 2 * math.pi / n; P = [p for i in range(n) for p in ((math.cos(i * d) * .0555, math.sin(i * d) * .0555), (math.cos(i * d + d * .25) * .061, math.sin(i * d + d * .25) * .061))]; k = 2 * n
    cerrar(o, [(x, *p) for x in (.0228, .0262) for p in P], [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], "acero"); torno(o, (0, 0, 0), [(.02, .026), (.02, .0285), (.0085, .029)], "oro", "x", 14)


def arma(T):
    o = T.en("arma", "cuerpo"); canio(o); bastidor(o); punos(o); cabrestante(o); cubierta(o); arpon(T.en("arma", "arpon")); carrete(T.en("arma", "carrete"))


# -- Pardela ------------------------------------------------------------------------------------------------------
CUERPO = [(-.212, 0, .006, .008, .006), (-.18, 0, .006, .0175, .0135), (-.12, 0, .004, .0315, .0265), (-.05, 0, 0, .043, .0375), (.02, 0, -.001, .0475, .0415), (.075, 0, .001, .0425, .038), (.112, 0, .007, .0335, .031), (.15, 0, .013, .0288, .0274), (.17, 0, .0135, .026, .025), (.19, 0, .012, .0185, .019), (.2, 0, .011, .0135, .0145)]
GAJOS = [-28, -9, 9, 28, 44, 60, 75, 90, 105, 120, 136, 152, 171, 189, 208, 229, 250, 270, 290, 311]             # los cortes caen donde cambia la pintura
def plumaje(j, i):
    """De qué color es el gajo i del tramo j: lomo gris, visera oscura, la franja verde agua del costado y la de la panza."""
    if 7 <= j <= 8 and i < 14: return "d_grafito"
    if 3 <= i < 11: return "d_gris" if j < 7 else "d_blanca"
    return "d_mar" if i in (1, 12) and 1 <= j <= 5 or i in (16, 17) and 2 <= j <= 3 else "d_blanca"


def corte_(y, d=0.): return (y, *(np.interp(y, [a[0] for a in CUERPO], [a[k] for a in CUERPO]) + (d if k > 2 else 0) for k in range(1, 5)))
def en_cuerpo(y, g, d=0.): _, x, z, a, b = corte_(y); w = math.radians(g); k = 2 / 2.2; c, s = math.cos(w), math.sin(w); return V((x + (a + d) * math.copysign(abs(c) ** k, c), y, z + (b + d) * math.copysign(abs(s) ** k, s)))


def forro(o, Y, a0, a1, d, m, n):
    """Chapa pegada al cuerpo entre dos ángulos."""
    A = [a0, *np.linspace(a0, a1, n + 1), a1]; D = [-.0005] + [d] * (n + 1) + [-.0005]; Y = [Y[0], *Y, Y[-1]]; red(o, [[en_cuerpo(y, a, q if 0 < j < len(Y) - 1 else -.0005) for a, q in zip(A, D)] for j, y in enumerate(Y)], m, lambda p: p - V((0, p[1], .003)))


def pajaro(o):
    forrada(o, CUERPO, GAJOS, plumaje, 2.2, ("d_grafito", "d_blanca"))
    forro(o, (.1475, .1525), -28, 208, .0019, "d_oro", 16)                      # el filete que separa la visera del lomo
    for s in (1, -1): p = en_cuerpo(.169, 14 if s > 0 else 166, .0004); torno(o, p, [(.0095, -s * .003), (.0098, s * .0014), (.0078, s * .0028)], "d_oro", "x", 18); torno(o, p, [(.0078, s * .0024), (.005, s * .0042), (.0005, s * .005)], "d_vidrio", "x", 14)
    P = [(.194, 0, .0115, .0135, .0135), (.204, 0, .0115, .0098, .0102), (.219, 0, .0108, .0068, .0074), (.236, 0, .0092, .0054, .006), (.2455, 0, .0055, .0042, .0062), (.25, 0, -.001, .0022, .0042), (.2495, 0, -.0065, .0005, .001)]; forrada(o, P, np.linspace(0, 360, 13)[:-1], lambda j, i: "d_grafito" if j < 2 else "d_mar2", 2.2, ("", "d_mar2")); [o.tubo([(s * .0034, .203, .0215), (s * .0031, .2195, .0186)], .0029, "d_oro", 8) for s in (1, -1)]
    # el pecho: la luz turquesa con su aro, mirando adelante y abajo
    o.mover(mat(rot("x", -58), tuple(en_cuerpo(.092, 270, -.004)))); torno(o, (0, 0, 0), [(.016, -.004), (.0175, .004), (.0165, .0085), (.0125, .0095), (.0118, .006)], "d_oro", "y", 24); torno(o, (0, 0, 0), [(.0118, .0062), (.0085, .0085), (.0005, .0096)], "d_luz", "y", 18); o.volver()
    # hombros: donde se hamacan las alas
    for s in (1, -1): x, y, z = s * .0405, .03, .0165; o.torno((x, y, z), [(.0115, -.034), (.0145, -.03), (.0145, .03), (.0115, .034)], "d_mar2", "y", 12); [torno(o, (x, y + k, z), [(.0142, -.0032), (.0166, 0), (.0142, .0032)], "d_oro", "y", 12) for k in (-.026, .026)]; o.torno((x, y, z), [(.006, -.037), (.006, .037)], "d_acero", "y", 10)
    # gancho de carga debajo del morro: pasteca, grillete y el gancho abierto para adelante, con su seguro
    y = .128; prisma(o, [(y - .017, -.013), (y + .015, -.01), (y + .009, -.029), (y - .009, -.031)], .017, "d_gris", .003); o.torno((0, y, -.031), [(.0066, .003), (.0076, .0), (.0076, -.0075), (.005, -.0105)], "d_oro", "z", 12); c, R = V((y + .001, -.0755)), .0172
    barrido(o, [(y, -.0385, .0036), (y - .0005, -.0475, .0038), (y - .005, -.0545, .0043)] + [(*(c + V((math.cos(t), math.sin(t))) * R), g) for t, g in zip(np.radians((143, 172, 201, 230, 259, 288, 317, 346, 373)), (.0048, .0052, .0056, .0059, .006, .0056, .005, .0042, .0032))] + [(y + .0205, -.0635, .0019), (y + .0232, -.0585, .0004)], "d_acero", 7); barrido(o, [(y + .0005, -.0485, .0013), (y + .0095, -.0585, .0018), (y + .0165, -.0672, .0013)], "d_naranja", 5)
    # cola en V, con el timón marcado
    for s in (1, -1):
        o.mover(mat(rot("y", -s * 38), (s * .008, -.168, .012)) @ mat(np.diag([s, 1., 1.]))); aleta(o, [(-.012, .034, -.042, .0052), (.05, .01, -.052, .0042), (.076, -.005, -.0552, .0036), (.099, -.0185, -.058, .003), (.109, -.031, -.057, .0018)], "d_gris", "d_blanca", color=lambda i, j, c: "d_mar" if i == 2 else "d_blanca" if c < 0 or j < 2 else "d_gris"); [o.tubo([(x0, -.03 - .04 * x0 * 5 * .16, q * .0035) for x0 in (.006, .05, .094)], .0009, "d_negro", 4) for q in (1, -1)]; o.volver()
    prisma(o, [(-.232, .003), (-.2, -.002), (-.2, .014), (-.226, .0095)], .012, "d_grafito", .002); [caja(o, en_cuerpo(-.075 + i * .014, g, .0002), (.0022, .0045, .0135), "d_negro", .0006, rot("x", -22)) for i in range(4) for g in (38, 142)]
    [remache(o, en_cuerpo(y, g, .0018), en_cuerpo(y, g, .01) - en_cuerpo(y, g), "d_oro", .0021, .0015, 6) for y in (-.135, .1) for g in (62, 118)]; o.tubo([(0, -.055, .036), (0, -.066, .0575), (0, -.084, .066)], .0018, "d_acero", 6)


PERFIL = [(0, 0), (.06, .62), (.2, 1.), (.42, .9), (.7, .5), (1., .03)]     # (fracción de cuerda desde el borde de ataque, altura)
def aleta(o, S, m, m2, comba=.0, color=None):
    """Ala por secciones (x, y del borde de ataque, y del borde de fuga, medio espesor[, z[, ladeo]]), en una sola malla: m arriba, m2 abajo, o color(tramo, faja, cara)."""
    v = []; q = [(u, h) for u, h in PERFIL] + [(u, -h * .55) for u, h in PERFIL[-2:0:-1]]; n = len(q); K = len(PERFIL) - 1; color = color or (lambda i, j, c: m if c > 0 else m2)
    for s in S: x, a, b, e = s[:4]; z = s[4] if len(s) > 4 else 0.; g = math.radians(s[5]) if len(s) > 5 else 0.; v += [(x - math.sin(g) * d, a + (b - a) * u, z + math.cos(g) * d) for u, h in q for d in (h * e + comba * 4 * u * (1 - u) * (a - b),)]
    pinta(o, v, [((i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j), color(i, min(j, n - 1 - j), 1 if j < K else -1)) for i in range(len(S) - 1) for j in range(n)] + [(tuple(range(n - 1, -1, -1)), color(0, 2, 1)), (tuple((len(S) - 1) * n + j for j in range(n)), color(len(S) - 2, 2, 1))])


BRAZO = [(.004, .035, -.05, .0092), (.03, .0385, -.0469, .009), (.085, .0515, -.0404, .0082), (.128, .0545, -.0354, .0074), (.172, .048, -.0302, .0066)]      # del hombro a la muñeca; termina en la franja
MANO = [(.166, .0485, -.0306, .0066), (.24, .027, -.0345, .0052), (.295, .002, -.0405, .004), (.318, -.009, -.0475, .0034, .0035, 18), (.338, -.0225, -.0555, .0028, .0125, 42), (.351, -.037, -.0628, .0022, .0265, 64), (.3575, -.0535, -.07, .0014, .043, 72)]
ALA = BRAZO + MANO[1:3]
def en_ala(x, u, d, S=ALA): a, b, e = (np.interp(x, [s[0] for s in S], [s[k] for s in S]) for k in (1, 2, 3)); h = np.interp(u, [p[0] for p in PERFIL], [p[1] for p in PERFIL]); return V((x, a + (b - a) * u, (h * e if d > 0 else -h * e * .55) + .05 * 4 * u * (1 - u) * (a - b) + d))


def ala(o):
    """La derecha, con el origen en el hombro: larga y finita, quebrada en la muñeca, con la punta para arriba. Aletea en Y."""
    # dos paños convexos, que de lejos se simplifican sin comerse la quebrada; el borde de ataque va blanco porque de frente es lo único que se ve
    for S, k in ((BRAZO, 3), (MANO, -1)): aleta(o, S, "", "", .05, lambda i, j, c: "d_mar" if i == k or S is MANO and i > 1 else "d_blanca" if c < 0 or j < 2 else "d_gris")
    tridente(o, lambda x, y, d: en_ala(.082 - x * .024, .47 - y * .3, -.0009) - V((0, 0, d)), "d_marca")
    # plumas de chapa en el borde de fuga: solapadas, cada una con su costilla
    for i in range(9): x = .022 + i * .031; b = float(np.interp(x, [s[0] for s in ALA], [s[2] for s in ALA])); L = .0275 - .0011 * i; o.mover(mat(rot("z", 8 + i * 3.4) @ rot("y", 5) @ rot("x", 4), (x, b + .01, .0012 - .0004 * i))); prisma_z(o, [(-.017, 0), (.017, 0), (.0172, -L * .6), (.0135, -L * .88), (.004, -L * 1.08), (-.007, -L * 1.02), (-.0155, -L * .7)], .0024, "d_blanca" if i != 4 else "d_mar", .0007); o.volver()
    # larguero, bisagra y bulones
    o.torno((.002, 0, 0), [(.0085, -.0235), (.0105, -.021), (.0105, .021), (.0085, .0235)], "d_oro", "y", 16); [o.tubo([en_ala(x, u, d * .0006) for x in (.012, .06, .108, .126)], .0011, "d_negro", 4) for d in (1, -1) for u in (.66,)]; [remache(o, en_ala(x, .3, d * .0002), (0, 0, d), "d_oro", .0024, .0016, 6) for d in (1, -1) for x in (.02, .036, .19, .206)]
    [o.tubo([en_ala(x, u, d * .0006) for x in (.176, .22, .27, .29)], .0009, "d_negro", 4) for d in (1, -1) for u in (.66,)]


def prisma_z(o, poli, w, m, ch=.0008, z=0.):
    """prisma() acostado: el perfil en (x, y) y el espesor en z."""
    o.mover(mat(V([[0, 1., 0], [0, 0, 1.], [1., 0, 0]]), (0, 0, z))); prisma(o, poli, w, m, ch); o.volver()


def dron(T): pajaro(T.en("dron", "cuerpo")); ala(T.en("dron", "ala"))


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = {"d_" + k: .62 for k in DEL_DRON}; return T.o
