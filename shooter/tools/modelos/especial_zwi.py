"""Arma especial y dron del Raj (ZWI): el Lanzador Chakra, un tubo corto azafrán pintado con flores que se abre en un loto de latón y muerde un
disco de acero calado de 40 cm, con la rueda de rayos blanca y carmesí atrás, guirnalda, borlas y campanitas; y el Nazar, cuadricóptero gordito
con cuerpo de templo: cúpula de latón, dos ojos grandes delineados, guirnalda de brazo a brazo y una campanita bajo cada rotor.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, tor, cerrar
from armas import prisma, en_piel
from nas_yanakuna import caja, torno, disco, lienzo
from armas_gen import MATS as M0
from especial_hsn import red, remache, curva, soga, arco_gatillo, uña, prisma_z

MATS = {k: dict(v) for k, v in M0.items()}
MATS.update(
    azafran=dict(c=(216, 120, 28), c2=(196, 98, 22), cm=.35, cu=.5, cb=.12, r=.36, me=.05, g=.6, s=.8, ba=0., fi=(236, 190, 128)),          # laca color azafrán
    carmesi=dict(c=(156, 24, 38), c2=(132, 18, 32), cm=.4, cu=.5, cb=.12, r=.38, me=.05, g=.55, s=.8, ba=0., fi=(212, 122, 112)),
    cal=dict(c=(222, 214, 194), c2=(206, 196, 174), cm=.5, cu=.5, cb=.15, r=.5, me=0., g=.45, s=.8, ba=0., fi=(242, 236, 220)),
    oro=dict(c=(198, 148, 64), c2=(172, 122, 48), cm=.5, cu=.5, cb=.2, r=.26, me=.92, g=.45, s=.85, ba=0., fi=(240, 206, 132)),
    oro2=dict(c=(142, 100, 46), r=.4, me=.85, g=.6, s=.85, ba=0., fi=(214, 172, 104)),
    pulido=dict(c=(182, 184, 186), c2=(164, 167, 170), cm=.5, cu=.5, cb=.2, r=.17, me=.95, g=.4, s=.4, ba=0., fi=(226, 228, 230)),
    palo=dict(c=(96, 46, 30), c2=(70, 32, 22), cm=.25, cu=.5, cb=.06, r=.36, me=0., g=.5, s=.8, ba=0., fi=(166, 100, 66)),                   # palo de rosa
    seda=dict(c=(174, 26, 34), c2=(140, 18, 28), cm=1.8, cu=.5, cb=.15, r=.66, me=0., g=.35, s=.7, ba=0., fi=(218, 92, 84)),
    calendula=dict(c=(236, 128, 24), c2=(208, 78, 16), cm=4., cu=.5, cb=.2, r=.86, me=0., g=.5, s=.5, ba=0., fi=(250, 184, 74)), calendula2=dict(c=(240, 172, 40), c2=(222, 134, 24), cm=4., cu=.5, cb=.2, r=.86, me=0., g=.5, s=.5, ba=0., fi=(252, 212, 110)),
    hoja=dict(c=(52, 96, 52), c2=(40, 76, 42), cm=1., cu=.5, cb=.2, r=.6, me=0., g=.3, s=.5, ba=0., fi=(110, 150, 88)), gema=dict(c=(178, 18, 74), r=.08, me=.3, g=0., s=0., ba=0.), negro=dict(c=(12, 11, 12), r=.8, g=0., s=0., ba=0.),
    k_azafran=dict(c=(220, 126, 32), r=.5, g=0., s=.6, ba=0., pin=True), k_carmesi=dict(c=(158, 24, 40), r=.5, g=0., s=.6, ba=0., pin=True), k_blanco=dict(c=(230, 222, 202), r=.5, g=0., s=.6, ba=0., pin=True), k_oro=dict(c=(214, 166, 78), r=.34, me=.7, g=0., s=.5, ba=0., pin=True),
    k_hoja=dict(c=(46, 92, 60), r=.5, g=0., s=.6, ba=0., pin=True), k_rosa=dict(c=(214, 96, 122), r=.5, g=0., s=.6, ba=0., pin=True), k_negro=dict(c=(18, 15, 17), r=.4, g=0., s=.3, ba=0., pin=True), k_iris=dict(c=(98, 46, 20), r=.2, g=0., s=.2, ba=0., pin=True),
    grabado=dict(c=(70, 62, 56), r=.4, me=.6, g=0., s=.3, ba=0., pin=True), lampara=dict(c=(255, 178, 84), r=.2, g=0., s=0., ba=0., em=1.))
DEL_DRON = ("azafran", "carmesi", "cal", "oro", "oro2", "seda", "calendula", "calendula2", "negro", "lampara", "palo", "gema", "k_azafran", "k_carmesi", "k_blanco", "k_oro", "k_hoja", "k_rosa", "k_negro", "k_iris")
for _k in DEL_DRON: MATS["d_" + _k] = dict(MATS[_k])
for _m in MATS.values(): _m["ba"] = 0.
W = lambda n, f=0.: np.linspace(0, 2 * math.pi, n + 1)[:-1] + f


# -- adornos -------------------------------------------------------------------------------------------------------
def flor(o, q, m=("k_carmesi", "k_blanco", "k_oro"), n=8, k=.0004, hojas=None):
    """Flor pintada: q(x, y, d) lleva el círculo unidad a la superficie."""
    p = lambda r, a, d: q(r * math.cos(a), r * math.sin(a), d); b = math.pi / n
    if hojas:
        for a in hojas: o.malla([p(.55, a, 0), p(1.12, a - .24, 0), p(1.62, a, 0), p(1.12, a + .24, 0)], [(0, 1, 2, 3)], "k_hoja")
    for a in W(n): o.malla([p(.2, a, k), p(.62, a - b * .82, k), p(.9, a - b * .55, k), p(1., a, k), p(.9, a + b * .55, k), p(.62, a + b * .82, k)], [tuple(range(6))], m[0])
    for a in W(n, b): o.malla([p(.1, a, 2 * k), p(.42, a - b * .5, 2 * k), p(.62, a, 2 * k), p(.42, a + b * .5, 2 * k)], [(0, 1, 2, 3)], m[1])
    o.malla([p(.24, a, 3 * k) for a in W(n)], [tuple(range(n))], m[2])


def borla(o, p, L=.03, r=.0075, m="seda", oro="oro", n=7, hilo=.01):
    """Borla de seda con su nudo de latón, colgada de p."""
    x, y, z = p; o.tubo([(x, y, z), (x, y, z - hilo)], r * .16, m, 3); z -= hilo; torno(o, (x, y, z), [(r * .12, .0), (r * .74, -r * .4), (r * .74, -r * 1.05), (r * .46, -r * 1.3)], oro, "z", n); z -= r * 1.2
    o.torno((x, y, z), [(r * .92, -L), (r * .74, -L * .22), (r * .5, 0)], m, "z", n, tapas=False); o.malla([(x + math.cos(a) * r * .92, y + math.sin(a) * r * .92, z - L) for a in W(n, math.pi / n)], [tuple(range(n - 1, -1, -1))], m)


def campanita(o, p, r=.011, m="oro", neg="negro", n=10, hilo=.006):
    """Campanita de latón con badajo; devuelve el punto de abajo."""
    x, y, z = p; o.tubo([(x, y, z), (x, y, z - hilo - r * .2)], r * .14, m, 4); z -= hilo; torno(o, (x, y, z), [(r * .05, 0), (r * .5, -r * .22), (r * .66, -r * .95), (r * 1.04, -r * 1.62), (r * .98, -r * 1.76)], m, "z", n)
    o.malla([(x + math.cos(a) * r * .97, y + math.sin(a) * r * .97, z - r * 1.72) for a in W(n, math.pi / n)], [tuple(range(n - 1, -1, -1))], neg); return V((x, y, z - r * 1.72))


def calendulas(o, P, r, ms=("calendula", "calendula2"), cada=4):
    """Guirnalda de caléndulas ensartadas a lo largo de una curva."""
    P = V(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = max(2, int(round(L[-1] / (r * 1.66)))); S = (np.arange(k) + .5) * L[-1] / k
    for i, s in enumerate(S):
        c, a = (V([np.interp(s + h, L, P[:, j]) for j in range(3)]) for h in (0, r * .5)); d = a - c; d /= max(np.linalg.norm(d), 1e-9); u = np.cross(d, [0, 0, 1.] if abs(d[2]) < .8 else [1., 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); R = r * (1. if i % 2 else .92)
        v = [c - d * R * .95] + [c + d * h * R + (u * math.cos(b) + w * math.sin(b)) * R * .92 for h, f in ((-.42, 0), (.42, .5)) for b in W(5, i * .7 + f * 2 * math.pi / 5)] + [c + d * R * .95]; m = lambda j: j % 5
        cerrar(o, v, [t for j in range(5) for t in ((0, 1 + m(j + 1), 1 + j), (1 + j, 1 + m(j + 1), 6 + j), (1 + m(j + 1), 6 + m(j + 1), 6 + j), (6 + j, 6 + m(j + 1), 11))], ms[1 if i % cada == 0 else 0])


def lamina_z(o, P, e, m): k = len(P); cerrar(o, [(x, y, z) for z in (-e / 2, e / 2) for x, y in P], [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)


def comba(a, b, caida, n=8, fuera=(0, 0, 0)):
    """Curva que cuelga entre dos puntos."""
    a, b, f = V(a, float), V(b, float), V(fuera, float); return [a + (b - a) * t + (V((0, 0, -caida)) + f) * 4 * t * (1 - t) for t in np.linspace(0, 1, n + 1)]


# -- Lanzador Chakra -------------------------------------------------------------------------------------------------
Z0, MIRA, CHAKRA, RUEDA = .095, .183, .42, -.1165                          # eje del tubo, línea de mira, dónde va el disco y dónde la rueda
PANZA = [(-.09, .0465), (-.045, .0505), (.04, .052), (.14, .0505), (.2, .048)]
rt = lambda y: float(np.interp(y, [a for a, _ in PANZA], [b for _, b in PANZA]))
def T_(y, g, d=0.): a = math.radians(g); r = rt(y) + d; return V((math.cos(a) * r, y, Z0 + math.sin(a) * r))
def en_tubo(y0, g0, esc, d0=.0009): return lambda x, y, d: T_(y0 + x * esc, g0 + math.degrees(y * esc / rt(y0)), d0 + d)


def tubo(o):
    """El tubo azafrán con sus aros, las flores pintadas y la franja carmesí."""
    o.torno((0, 0, Z0), [(b, a) for a, b in PANZA], "azafran", "y", 28, tapas=False); o.malla([(math.cos(a) * .047, .196, Z0 + math.sin(a) * .047) for a in W(20)], [tuple(range(20))[::-1]], "negro")
    fr = lambda y0, y1, m, d=.0009: torno(o, (0, 0, Z0), [(rt(y) + d, y) for y in (y0, (y0 + y1) / 2, y1)], m, "y", 28); fr(.082, .176, "k_carmesi", .0007); fr(-.074, -.044, "k_carmesi", .0007)
    for y in (.0865, .1715, -.0705, -.0475): torno(o, (0, 0, Z0), [(rt(y) + .0013, y - .0012), (rt(y) + .0013, y + .0012)], "k_oro", "y", 28)
    for y, w, h, m in ((-.0835, .0085, .0052, "oro"), (-.036, .0048, .0036, "oro"), (.0745, .0052, .0038, "oro"), (.1895, .0125, .0068, "oro")):
        r = rt(y); torno(o, (0, y, Z0), [(r - .001, -w), (r + h, -w * .68), (r + h, w * .68), (r - .001, w)], m, "y", 22); [remache(o, T_(y, g, h * .96), T_(y, g, 1) - T_(y, g), "gema" if w > .008 else "oro2", .0036 if w > .008 else .0026, .0024 if w > .008 else .0018, 5 if w > .008 else 4) for g in range(18, 378, 45 if w > .008 else 60)]
    # flores grandes en el azafrán y lotos chicos en la franja, con sus rombos
    for i, g in enumerate(range(30, 390, 60)): flor(o, en_tubo(.019 + (.009 if i % 2 else -.009), g, .0205), ("k_carmesi", "k_blanco", "k_oro") if i % 2 else ("k_blanco", "k_rosa", "k_oro"), hojas=(math.pi * .25, math.pi * .75, math.pi * 1.25, math.pi * 1.75))
    for g in range(0, 360, 40):
        q = en_tubo(.129, g, .0165, .0012)
        for i, (a, L) in enumerate(((90, 1.), (52, .92), (128, .92), (18, .8), (162, .8))): a = math.radians(a); c, s = math.cos(a), math.sin(a); o.malla([q(-.6 + s * u * L * 1.45 - c * k * .27, c * u * L * 1.45 + s * k * .27, .0002 * (5 - i)) for u, k in ((.05, 0), (.55, -1), (1., 0), (.55, 1))], [(0, 1, 2, 3)], "k_blanco" if i % 2 == 0 else "k_rosa")
        q = en_tubo(.129, g + 20, .0165, .0012); [o.malla([q(x - .3, 0, 0), q(x, -.17, 0), q(x + .3, 0, 0), q(x, .17, 0)], [(0, 1, 2, 3)], "k_oro") for x in (-1.6, -.8, 0, .8, 1.6)]; [o.malla([q(x - .13, .42, 0), q(x, .3, 0), q(x + .13, .42, 0), q(x, .54, 0)], [(0, 1, 2, 3)], "k_oro") for x in (-1.2, 1.2)]
    for g in range(0, 360, 24): q = en_tubo(-.059, g, .008, .0017); o.malla([q(math.cos(a), math.sin(a) * .8, 0) for a in W(6)], [tuple(range(6))], "k_oro" if g % 48 else "k_blanco")
    torno(o, (0, -.09, Z0), [(.0465, 0), (.044, -.004), (.02, -.0055), (.02, -.012), (.0005, -.012)], "oro", "y", 24); [remache(o, (math.cos(a) * .034, -.0946, Z0 + math.sin(a) * .034), (0, -1, 0), "carmesi", .0042, .0024, 6) for a in W(8)]


def loto(o):
    """La boca: pétalos de latón esmaltado abiertos arriba y abajo, y la horquilla que sostiene el disco por el cubo."""
    def petalo(g, y0, L, w, r0, abre, m):
        def F(u, v, d, k=1.): a = math.radians(g + (2 * u - 1) * w * k * (.72 + .75 * v) * max(0., 1 - v ** 3.2) ** .75); r = r0 + abre * math.sin(v * 2.1) + .004 * (2 * u - 1) ** 2 * (1 - v) + d; return V((math.cos(a) * r, y0 + L * v, Z0 + math.sin(a) * r))
        lienzo(o, F, "oro", 2, 4, .0022); red(o, [[F(u, v, .0021, .72) for u in (0, .5, 1)] for v in (.07, .25, .5, .75, .88)], m, lambda p: p - V((0, p[1], Z0)))
    for s in (1, -1):
        for g in ((71, 109, 34, 146) if s > 0 else (90, 40, 140)): petalo(s * g, .186, .088, 15, .0505, .021, "cal")
        for g in ((90, 52, 128) if s > 0 else (65, 115)): petalo(s * g, .19, .125, 17, .0535, .0145, "carmesi")
        z = lambda d: Z0 + s * d; prisma(o, [(.18, z(.0115)), (.18, z(.036)), (.215, z(.034)), (.29, z(.021)), (.4, z(.0165)), (.4, z(.0115))], .019, "oro", .0016); o.torno((0, CHAKRA, Z0), [(.0005, s * .0225), (.0085, s * .0215), (.0125, s * .0172), (.0235, s * .0162), (.0235, s * .0112)][::-s], "oro", "z", 15, tapas=False); caja(o, (0, .398, z(.014)), (.0185, .02, .005), "oro", .0012)
        remache(o, (0, CHAKRA, z(.0222)), (0, 0, s), "gema", .0062, .0036, 8); [remache(o, (0, y, z(h)), (0, 0, s), "gema", .0036, .0022) for y, h in ((.345, .0185), (.31, .02))]


def chasis(o):
    """Lomo de palo de rosa, los dos puños, el gatillo y la horquilla del hombro, que deja lugar a la rueda."""
    prisma(o, [(-.074, .058), (-.074, .046), (-.05, .0345), (.235, .0325), (.25, .041), (.25, .058)], .034, "palo", .004); prisma(o, [(-.058, .0372), (-.048, .0325), (.233, .0302), (.244, .0375), (.244, .0405), (-.06, .0405)], .0375, "oro", .0013)
    for s in (1, -1): [o.malla([(s * .0174, y - a, .0478), (s * .0174, y, .0478 - b), (s * .0174, y + a, .0478), (s * .0174, y, .0478 + b)][::s], [(0, 1, 2, 3)], "k_oro") for y, a, b in ((.062, .009, .0045), (.076, .0035, .0025), (.09, .009, .0045), (.104, .0035, .0025), (.118, .009, .0045), (.132, .0035, .0025), (.146, .009, .0045))]; [remache(o, (s * .0168, y, .049), (s, 0, 0), "oro", .003, .002) for y in (-.052, .04, .17, .236)]
    L, w = .102, .03; o.mover(mat(rot("x", -math.degrees(.36)), (0, -.018, .033))); G = [(-L, 0, .002, w * .52, .0265), (-L * .82, 0, .001, w * .56, .0272), (-L * .58, 0, -.001, w * .49, .025), (-L * .3, 0, -.001, w * .54, .0252), (.008, 0, .001, w * .43, .0235)]; piel(o, G, "palo", 14, 2.5)
    piel(o, [(-L - .008, 0, .002, w * .46, .0245), (-L - .004, 0, .002, w * .6, .0305), (-L + .006, 0, .002, w * .58, .0292)], "oro", 14, 2.6); piel(o, [(-.0225, 0, 0, w * .5, .0245), (-.0195, 0, 0, w * .55, .0264), (-.012, 0, 0, w * .53, .0256)], "oro", 14, 2.5)
    for s in (1, -1):
        q = lambda x, y, d, s=s: (lambda p: V((p[0], p[2], p[1])))(en_piel(G, -.06 + y * .012, (0 if s > 0 else 180) + x * 25, .0006 + d, 2.5)); flor(o, q, ("k_oro", "k_carmesi", "k_oro"), 8, .0002); [o.malla([q(x * .2 - .2, y, 0), q(x * .2, y - .22, 0), q(x * .2 + .2, y, 0), q(x * .2, y + .22, 0)], [(0, 1, 2, 3)], "k_oro") for x, y in ((0, 1.7), (0, 2.35), (0, -1.7), (0, -2.35))]
    o.volver(); o.mover(mat(rot("x", -11.5), (0, .208, .03))); soga(o, [(-.055, 0, 0, .0118, .0144), (.004, 0, 0, .0114, .014)], 5, .0032, "seda", 11, 2.3); piel(o, [(-.066, 0, 0, .0105, .013), (-.062, 0, 0, .0162, .0188), (-.054, 0, 0, .0154, .018)], "oro", 12, 2.6); o.volver(); borla(o, (0, .1955, -.0345), .028, .0068, hilo=.006)
    arco_gatillo(o, -.014, .026, .034, .005, "oro"); o.mover(mat(None, (0, .001, .042))); uña(o, "acero"); o.volver()
    for s in (1, -1): o.tubo(curva([(s * .044, -.08, .078), (s * .071, -.092, .078), (s * .0805, -.118, .079), (s * .074, -.16, .081), (s * .046, -.208, .084), (s * .012, -.238, .086)], 2), .0058, "oro", 5); torno(o, (s * .0795, -.128, .0795), [(.0055, -.006), (.0082, -.004), (.0082, .004), (.0055, .006)], "carmesi", "y", 10)
    piel(o, [(-.268, 0, .086, .0145, .047), (-.262, 0, .086, .0215, .055), (-.246, 0, .086, .0215, .055), (-.24, 0, .086, .016, .049)], "seda", 14, 2.7, "y"); piel(o, [(-.2425, 0, .086, .0195, .053), (-.238, 0, .086, .0195, .053), (-.234, 0, .086, .012, .04)], "oro", 14, 2.7, "y"); [remache(o, (0, -.2675, .086 + k), (0, -1, 0), "oro", .0042, .0026, 6) for k in (-.03, 0, .03)]


def colgajos(o):
    """Las miras, la guirnalda del costado y lo que tintinea."""
    prisma(o, [(-.049, Z0 + rt(-.036) + .001), (-.023, Z0 + rt(-.036) + .001), (-.0325, .16), (-.0335, MIRA - .0092), (-.0385, MIRA - .0092), (-.0395, .16)], .0052, "oro", .001); tor(o, (0, -.036, MIRA), .0098, .0016, "oro", "y", 16, 4)
    y = .1895; prisma(o, [(y - .0085, Z0 + .054), (y + .0085, Z0 + .054), (y + .0016, .166), (y + .001, MIRA - .0025), (y - .001, MIRA - .0025), (y - .0016, .166)], .0026, "oro", .0006); o.torno((0, y, MIRA), [(.0002, -.0026), (.0021, -.0008), (.0016, .0012), (.0002, .0042)], "gema", "z", 6)
    calendulas(o, comba((-.0615, .181, .088), (-.0585, -.079, .09), .04, 12, (-.004, 0, 0)), .0098)
    for s in (1, -1):
        for y, z in ((.1895, .0715), (-.0835, .068)): x = s * (.0555 if y > 0 else .0525); tor(o, (x, y, z), .0042, .0011, "oro", "y", 8, 3); p = campanita(o, (x, y, z - .003), .0092, n=9); y > 0 and borla(o, p + V((0, 0, .006)), .024, .0064, hilo=.006)


def arma(T):
    o = T.en("arma", "cuerpo"); tubo(o); loto(o); chasis(o); colgajos(o); rueda(T.en("arma", "rueda")); chakra(T.en("arma", "disco"))


def rueda(o):
    """Eje Y, origen en el centro: doce rayos torneados, llanta blanca con tacos carmesí y calce de latón. La cara linda mira al que tira."""
    o.torno((0, 0, 0), [(.0525, -.006), (.0645, -.0066), (.0645, .0066), (.0525, .006)], "cal", "y", 24, cerrado=True); torno(o, (0, 0, 0), [(.0642, -.0078), (.0678, -.006), (.0678, .006), (.0642, .0078)], "oro", "y", 24); b = 2 * math.pi / 24
    for i in range(12):
        a = i * 2 * b; p = lambda r, t, y: (r * math.cos(t), y, r * math.sin(t)); [o.malla([p(r, a + b / 2 + t * b, y) for r, t in ((.0535, 0), (.0636, 0), (.0636, 1), (.0535, 1))][::k], [(0, 1, 2, 3)], "k_carmesi") for y, k in ((-.0071, 1), (.0071, -1))]
        m = "carmesi" if i % 2 else "cal"; o.tubo([p(.012, a, 0), p(.054, a, 0)], .003, m, 5)
    torno(o, (0, 0, 0), [(.0002, -.0182), (.0052, -.0174), (.0078, -.0148), (.0165, -.0122), (.0185, -.0085), (.0185, .0075), (.0155, .0105), (.0005, .0108)], "oro", "y", 14); tor(o, (0, 0, 0), .0335, .0036, "oro", "y", 18, 4); [remache(o, (.0145 * math.cos(a), -.0126, .0145 * math.sin(a)), (0, -1, 0), "gema", .0026, .002) for a in W(6)]


def chakra(o):
    """El disco, acostado: eje Z, origen en el centro. Filo vivo, rayos calados en gota y el grabado en las dos caras."""
    o.torno((0, 0, 0), [(.2, 0), (.174, .0032), (.152, .0028), (.152, -.0028), (.174, -.0032)][::-1], "pulido", "z", 36, cerrado=True); n = 8
    o.torno((0, 0, 0), [(.0135, -.0095), (.04, -.0062), (.0475, -.003), (.0475, .003), (.04, .0062), (.0135, .0095)], "oro", "z", 16, cerrado=True)
    for i, a in enumerate(W(n)):                                           # rayos en S, con el canto que corta el aire
        c = lambda r, t: (r * math.cos(a + t), r * math.sin(a + t)); lamina_z(o, [c(.044, -.2), c(.075, -.02), (c(.11, .12)), c(.1535, .1), c(.1535, .33), c(.128, .3), c(.096, .3), c(.068, .26), c(.044, .2)], .0052, "pulido")
    for s in (1, -1):
        for i, a in enumerate(W(24)):
            c = lambda r, t, d: (r * math.cos(a + t), r * math.sin(a + t), s * d); b = math.pi / 24; z = lambda r: float(np.interp(r, (.152, .174, .2), (.0028, .0032, 0))) + .0003
            o.malla([c(r, t, z(r)) for r, t in ((.1555, -b * .8), (.1625, -b * .3), (.1715, 0), (.1625, b * .3), (.1555, b * .8))][::s], [(0, 1, 2, 3, 4)], "k_oro" if i % 2 else "grabado"); o.malla([c(r, t + b, z(r)) for r, t in ((.167, 0), (.1715, -.018), (.176, 0), (.1715, .018))][::s], [(0, 1, 2, 3)], "grabado")
        for a in W(10): o.malla([(r * math.cos(a + t), r * math.sin(a + t), s * (float(np.interp(r, (.0135, .04, .0475), (.0095, .0062, .003))) + .0003)) for r, t in ((.0265, 0), (.034, -.2), (.0415, 0), (.034, .2))][::s], [(0, 1, 2, 3)], "k_carmesi")


# -- Nazar -----------------------------------------------------------------------------------------------------------
TAMBOR, ROTOR = .116, V((.2, .178, .055))
def en_tambor(g0, z0, R=TAMBOR, d0=.0016): return lambda x, y, d: V((math.cos(math.radians(g0) - x / R) * (R + d0 + d), math.sin(math.radians(g0) - x / R) * (R + d0 + d), z0 + y))


def ojo_pintado(o, s):
    """Un ojo grande, a la manera de las barcas y los camiones: blanco, iris castaño y el kohl que se escapa para afuera."""
    q = (lambda f: lambda x, y, d: f(x * 1.1, y * 1.1, d))(en_tambor(90 - s * 30, -.0035)); h = lambda *P: (lambda x: float(np.interp(x, [a for a, _ in P], [b for _, b in P])))
    def zona(X, inf, sup, d, m): red(o, [[q(s * x, inf(x), d), q(s * x, sup(x), d)] for x in X], m, lambda p: p * (1, 1, 0))
    sup, inf = h((-.042, -.008), (-.026, .017), (-.004, .0275), (.018, .0215), (.036, .0065), (.06, .017)), h((-.042, -.0125), (-.026, -.017), (-.004, -.0215), (.018, -.0165), (.036, -.0025), (.06, .0135)); zona((-.042, -.026, -.004, .018, .036, .06), inf, sup, 0, "d_k_negro")
    sup, inf = h((-.034, -.0085), (-.022, .0085), (-.004, .017), (.014, .0125), (.03, .0025)), h((-.034, -.0095), (-.022, -.0125), (-.004, -.0155), (.014, -.0115), (.03, .0015)); zona((-.034, -.022, -.004, .014, .03), inf, sup, .0007, "d_k_blanco")
    for r, d, m, c in ((.0148, .0014, "d_k_iris", 0), (.0082, .002, "d_k_negro", 0), (.0034, .0026, "d_k_blanco", .0048)): X = [r * k for k in (-1, -.72, 0, .72, 1)]; y = lambda x, r=r: math.sqrt(max(0, r * r - x * x)); zona([x - .003 - c * s for x in X], lambda x, c=c, y=y: .0008 + c - y(x + .003 + c * s), lambda x, c=c, y=y: .0008 + c + y(x + .003 + c * s), d, m)
    zona((-.03, -.008, .016, .042), h((-.03, .0225), (-.008, .0355), (.016, .0335), (.042, .0215)), h((-.03, .0275), (-.008, .0425), (.016, .0395), (.042, .0235)), 0, "d_k_negro")


def templo(o):
    n = 18; t = lambda P, m, k=n: torno(o, (0, 0, 0), P, m, "z", k)
    t([(.0005, -.1), (.03, -.0975), (.066, -.086), (.094, -.068), (.11, -.05)], "d_azafran"); t([(.108, -.0535), (.1215, -.05), (.1215, -.041), (.1165, -.037)], "d_oro"); t([(TAMBOR, -.039), (TAMBOR, .049)], "d_cal"); t([(.1172, -.0375), (.1172, -.029)], "d_k_carmesi"); t([(.1172, .041), (.1172, .049)], "d_k_carmesi")
    t([(.115, .047), (.134, .053), (.134, .06), (.118, .066), (.106, .067)], "d_azafran"); t([(.1335, .0545), (.1362, .0555), (.1362, .0588), (.1335, .0598)], "d_oro")
    # cúpula de latón en gajos, con su remate
    t([(.107, .0655), (.1105, .074), (.1115, .09), (.1055, .11), (.088, .13), (.056, .148), (.0225, .164)], "d_oro"); N = [(.1115, .09), (.1055, .11), (.088, .13), (.056, .148), (.03, .1605)]
    for a in W(9): red(o, [[(math.cos(a + k * .0042 / r) * (r + h), math.sin(a + k * .0042 / r) * (r + h), z + h * .8) for k, h in ((-1, -.0012), (0, .0036), (1, -.0012))] for r, z in N], "d_oro2", lambda p: p * (1, 1, 0) + V((0, 0, .03)))
    t([(.0225, .163), (.028, .168), (.0225, .173), (.0125, .176), (.019, .188), (.0065, .203), (.0095, .21), (.0005, .234)], "d_oro", 10)
    for i, a in enumerate(W(14, math.pi / 14)): c, u = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0)); o.malla([c * .1295 + u * x + V((0, 0, z)) + c * d for d in (0, .0032) for x, z in ((-.0185, .0575), (.0185, .0575), (.0185, .068), (.0, .083), (-.0185, .068))], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j) for j in range(5)], "d_carmesi" if i % 2 else "d_cal")
    # la cara: los dos ojos y el tilak
    for s in (1, -1): ojo_pintado(o, s)
    q = en_tambor(90, 0.); [o.malla([q(x * k, y, d) for x, y in ((-.0042, .013), (0, .006), (.0042, .013), (.0028, .034), (0, .0385), (-.0028, .034))], [tuple(range(5, -1, -1))][:1], m) for k, d, m in ((1.6, 0, "d_k_azafran"), (.8, .0007, "d_k_carmesi"))]
    # nichos con lámpara de aceite a los costados y atrás
    for g in (0, 180, 270):
        q = en_tambor(g, 0.); A = [(-.021, -.03), (.021, -.03), (.021, .008), (.0165, .02), (0, .033), (-.0165, .02), (-.021, .008)]; o.malla([q(x, y, .0012) for x, y in A], [(0, 1, 2, 6), (6, 2, 3, 4, 5)] if 0 else [tuple(range(6, -1, -1))], "d_k_carmesi"); o.malla([q(x * .74, y * .74 - .004, .002) for x, y in A], [tuple(range(6, -1, -1))], "d_negro"); P = [q(x * 1.02, y * 1.02, .0018) for x, y in A]; o.tubo(P + [P[0]], .0026, "d_oro", 4)
        c = q(0, -.02, .004); torno(o, c, [(.004, -.006), (.0105, -.001), (.0112, .0015), (.0095, .0015)], "d_oro", "z", 8); torno(o, c, [(.0042, .001), (.0055, .008), (.0032, .016), (.0003, .0245)], "d_lampara", "z", 6)
    for g in (222, 318): flor(o, (lambda q: lambda x, y, d: q(-x * .021, y * .021, d))(en_tambor(g, .003, d0=.0018)), ("d_k_carmesi", "d_k_azafran", "d_k_oro"), 6, .0004)


def panza(o):
    """Lo que se ve de abajo: un loto pintado en el fondo azafrán, con la lámpara colgada del centro y el pico que tira."""
    Z = lambda r: float(np.interp(r, (0, .03, .066, .094, .11), (-.1, -.0975, -.086, -.068, -.05)))
    def p(r, a, d): return V((r * math.cos(a), r * math.sin(a), Z(r))) + V((math.cos(a) * r * 6, math.sin(a) * r * 6, -1)) / math.hypot(1, 6 * r) * d
    for k, (r0, r1, w, m, f) in enumerate(((.03, .1, .24, "d_k_blanco", 0), (.026, .0815, .17, "d_k_carmesi", 0), (.024, .072, .2, "d_k_oro", .5))):
        for a in W(12, f * math.pi / 6 + math.pi / 12): red(o, [[p(r, a - t * w, (.0012, .002, .0029)[k]), p(r, a + t * w, (.0012, .002, .0029)[k])] for r, t in ((r0, .55), (r0 + (r1 - r0) * .5, 1.), (r1 - .012 if r1 > .09 else r0 + (r1 - r0) * .8, .55), (r1, .04))], m, lambda c: c * (1, 1, 1) - V((0, 0, .1)))
    torno(o, (0, 0, 0), [(.036, -.096), (.036, -.101), (.03, -.1055), (.018, -.107), (.0135, -.112)], "d_oro", "z", 14); torno(o, (0, 0, 0), [(.0125, -.111), (.0185, -.119), (.0165, -.13), (.0085, -.136), (.0005, -.137)], "d_lampara", "z", 9); [o.tubo([(math.cos(a) * .0135, math.sin(a) * .0135, -.11), (math.cos(a) * .0205, math.sin(a) * .0205, -.1195), (math.cos(a) * .0175, math.sin(a) * .0175, -.1315), (0, 0, -.1395)], .0016, "d_oro", 3) for a in W(3)]; borla(o, (0, 0, -.1375), .03, .0085, "d_seda", "d_oro", 6, .004)
    y, z = .088, -.0745; caja(o, (0, y - .012, z + .006), (.02, .03, .018), "d_oro2", .003); torno(o, (0, y, z), [(.0105, -.02), (.0105, .026), (.0145, .036), (.0132, .039), (.0075, .038), (.007, .02)], "d_oro", "y", 12); o.torno((0, y, z), [(.0075, .026), (.0005, .025)], "d_negro", "y", 10, tapas=False)


def brazos(o):
    """Cuatro ménsulas talladas con el rotor en la punta, la campanita con borla abajo y la guirnalda colgando de una a otra."""
    for sx in (1, -1):
        for sy in (1, -1):
            R = ROTOR * (sx, sy, 1); u = V((R[0], R[1], 0)); L = np.linalg.norm(u); u /= L; at = lambda r, z: u * r + V((0, 0, z)); o.tubo(curva([at(.106, -.046), at(.158, -.037), at(.206, -.008), at(L - .004, .02)], 1), .0098, "d_carmesi", 6); o.tubo([at(.114, .0485), at(.17, .043), at(L - .018, .0345)], .0052, "d_oro", 4)
            for r, z in ((.178, -.027),): c = at(r, z); o.mover(mat(rot("z", math.degrees(math.atan2(u[1], u[0]))), c)); torno(o, (0, 0, 0), [(.0085, -.0055), (.0132, -.0035), (.0132, .0035), (.0085, .0055)], "d_oro", "x", 9); o.volver()
            torno(o, (R[0], R[1], 0), [(.0005, .002), (.014, .0045), (.0235, .02), (.0235, .038), (.0135, .046), (.0125, .052)], "d_oro", "z", 10); torno(o, (R[0], R[1], 0), [(.0243, .0245), (.0243, .033)], "d_k_blanco", "z", 10)
            p = campanita(o, (R[0], R[1], .004), .0175, "d_oro", "d_negro", 9, .012); borla(o, p + V((0, 0, .009)), .036, .0098, "d_seda", "d_oro", 6, .009)
    x, y = ROTOR[:2] * .9
    for a, b, f in (((-x, y), (x, y), (0, .012, 0)), ((x, -y), (-x, -y), (0, -.012, 0)), ((x, y), (x, -y), (.012, 0, 0)), ((-x, -y), (-x, y), (-.012, 0, 0))): calendulas(o, comba((*a, .002), (*b, .002), .068 if a[1] == b[1] else .058, 14, f), .0205, ("d_calendula", "d_calendula2"), 4)


def helice(o):
    """Eje Z: tres aspas en hoja, carmesí con la punta blanca y filete de latón, y una caléndula en el buje."""
    torno(o, (0, 0, 0), [(.0005, -.0065), (.0165, -.0055), (.0165, .006), (.0125, .0095), (.0005, .012)], "d_oro", "z", 12); flor(o, lambda x, y, d: V((x * .0155, y * .0155, .0112 + d - .003 * math.hypot(x, y))), ("d_k_azafran", "d_k_oro", "d_k_carmesi"), 6, .0006)
    K = ((-1, -.2), (-.3, .8), (.5, .75), (1, .1), (.5, -.4), (-.3, -.35))
    for g in range(0, 360, 120):
        o.mover(mat(rot("z", g)))
        for S, m in (([(.012, .0085, .0024, 24), (.035, .0135, .0022, 19), (.07, .0155, .0018, 14), (.089, .0145, .0015, 11.5)], "d_carmesi"), ([(.089, .0145, .0015, 11.5), (.092, .0143, .0015, 11)], "d_oro"), ([(.092, .0143, .0015, 11), (.105, .011, .0013, 9), (.115, .0045, .001, 8)], "d_cal")):
            v = []
            for r, c, e, a in S: a = math.radians(a); v += [(r, math.cos(a) * u * c - math.sin(a) * w * e, math.sin(a) * u * c + math.cos(a) * w * e) for u, w in K]
            k = len(S); cerrar(o, v, [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(k - 1) for j in range(6)] + [tuple(range(5, -1, -1)), tuple((k - 1) * 6 + j for j in range(6))], m)
        o.volver()


def dron(T): o = T.en("dron", "cuerpo"); templo(o); panza(o); brazos(o); helice(T.en("dron", "helice"))


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = {"d_" + k: .62 for k in DEL_DRON}; return T.o
