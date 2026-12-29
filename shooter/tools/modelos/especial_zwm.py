"""Arma especial y dron del Néyed (ZWM), la gente del desierto alto.

Motor del Espejismo: proyector de hombro hecho con el tambor de bronce de una legión perdida (el águila está limada), envuelto en tela arena, con la
celda de fusión en una jaula atrás y una lente grande como un plato, tapada con una caperuza de halcón. Sacre: el halcón mecánico, de plumas de chapa
color arena con filo dorado, un ventilador embutido en cada ala, y las pihuelas de cuero con su cascabel.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cascara, tor, cerrar
from armas import prisma, guardamonte, gatillo, en_piel
from armas_gen import MATS as M0
from zwm_neyed import MATS as M1
from nre_legionarios import aguila
from nas_yanakuna import caja, torno, lienzo
from especial_nas import mango, cordel, asa, remaches, remera

MATS = {k: dict(v, ba=0.) for k, v in {**M0, **{k: M1[k] for k in ("arena", "arena2", "crudo", "oscuro", "indigo", "ocre")}}.items()}
MATS.update({
    "romano": dict(c=(122, 88, 46), c2=(70, 86, 68), cm=.3, cu=.56, cb=.16, r=.42, me=.8, g=.85, s=1., ba=0., pan=1.8, pl=.22, fi=(214, 174, 104)), "limado": dict(c=(196, 160, 96), c2=(160, 126, 72), cm=.7, cu=.5, cb=.3, r=.34, me=.9, g=.3, s=.4, ba=0., fi=(236, 208, 150)),
    "fantasma": dict(c=(162, 124, 68), c2=(138, 104, 58), cm=.6, cu=.5, cb=.25, r=.36, me=.9, g=.8, s=.55, ba=0., fi=(236, 206, 146)),
    "oro": dict(c=(206, 156, 66), c2=(176, 128, 50), cm=.5, cu=.5, cb=.25, r=.26, me=.95, g=.45, s=.65, ba=0., fi=(246, 214, 140)), "laca": dict(c=(118, 30, 26), c2=(86, 26, 22), cm=.4, cu=.52, cb=.2, r=.55, me=.05, g=1.2, s=1., ba=0., fi=(150, 112, 62)),
    "piel_h": dict(c=(128, 78, 42), c2=(104, 62, 34), cm=.5, cu=.5, cb=.25, r=.58, me=0., g=.6, s=.9, ba=0., fi=(192, 138, 84)), "piel_o": dict(c=(104, 32, 28), c2=(82, 26, 24), cm=.5, cu=.5, cb=.25, r=.52, me=0., g=.6, s=.8, ba=0., fi=(164, 92, 66)), "gamuza": dict(c=(176, 142, 98), c2=(156, 122, 82), cm=.4, cu=.5, cb=.2, r=.95, me=0., g=.2, s=.7, ba=0., fi=(204, 174, 130)),
    "borla": dict(c=(26, 24, 25), c2=(38, 35, 35), cm=1.2, cu=.5, cb=.3, r=.9, me=0., g=.3, s=.5, ba=0., fi=(70, 64, 60)), "soga": dict(c=(30, 27, 26), r=.85, me=0., g=.35, s=.7, ba=0., fi=(84, 76, 68)),
    "cristal": dict(c=(214, 142, 46), c2=(188, 104, 30), cm=.6, cu=.5, cb=.3, r=.06, me=.25, g=0., s=0., ba=0.), "hondo": dict(c=(74, 34, 14), r=.08, me=.4, g=0., s=0., ba=0.), "hollin": dict(c=(26, 22, 20), r=.6, me=.3, g=.2, s=.5, ba=0., fi=(70, 60, 50)), "fulgor": dict(c=(255, 214, 128), r=.2, g=0., s=0., ba=0., em=1.), "vena": dict(c=(255, 176, 64), r=.3, g=0., s=0., ba=0., em=.7),
    "pluma": dict(c=(184, 152, 104), c2=(158, 126, 82), cm=.5, cu=.5, cb=.25, r=.46, me=.35, g=.55, s=.8, ba=0., fi=(226, 200, 148)), "pluma2": dict(c=(126, 94, 60), c2=(102, 74, 48), cm=.5, cu=.5, cb=.3, r=.48, me=.35, g=.55, s=.8, ba=0., fi=(196, 160, 106)), "clara": dict(c=(218, 202, 168), c2=(200, 180, 142), cm=.5, cu=.5, cb=.25, r=.5, me=.2, g=.5, s=.8, ba=0., fi=(240, 228, 200)),
    "parda": dict(c=(82, 58, 40), c2=(64, 46, 33), cm=.6, cu=.5, cb=.25, r=.5, me=.3, g=.55, s=.7, ba=0., fi=(150, 116, 78)), "pico": dict(c=(70, 74, 80), c2=(44, 46, 52), cm=.7, cu=.5, cb=.4, r=.3, me=.3, g=.4, s=.4, ba=0., fi=(140, 146, 150)), "iris": dict(c=(255, 170, 46), r=.15, g=0., s=0., ba=0., em=1.),
})
Z, OJO = .1, .254                                                             # eje de la lente, del tambor y de la celda; altura de la mira
BISAGRA = (0, .3605, .205)
pol = lambda y, g, r: V([r * math.cos(math.radians(g)), y, Z + r * math.sin(math.radians(g))])


class Curva:
    """Hace de Obra para dibujar en plano y que caiga doblado sobre el tambor: F(p) lleva cada punto."""
    def __init__(self, o, F): self.o, self.F = o, F
    def malla(self, v, f, m): self.o.malla([self.F(p) for p in v], f, m)


def cara(o, P, n, m):
    """Un polígono suelto, dado vuelta si hace falta para que mire hacia n."""
    P = [V(p) for p in P]; o.malla(P if np.dot(np.cross(P[1] - P[0], P[2] - P[0]), V(n, float)) > 0 else P[::-1], [tuple(range(len(P)))], m)


def giro(o, P, m, n=24, c=(0, 0, Z)): o.torno(c, P, m, "y", n, tapas=False)


def borla(o, p, L=.05, r=.0075, d=(0, 0, -1), aro="oro", n=6):
    """Borla negra: cabeza, aro de oro y los flecos."""
    p, d = V(p, float), V(d, float); d /= np.linalg.norm(d); a = np.cross(d, (.2, .9, .1)); a /= np.linalg.norm(a); b = np.cross(d, a); C = [(0, .25), (.12, .8), (.25, .72), (.62, 1.1), (1, 1.3)]
    v = [p + d * L * (t + (.09 * (j % 2) if t == 1 else 0)) + (a * math.cos(w) + b * math.sin(w)) * r * k for t, k in C for j, w in enumerate(np.linspace(0, 2 * math.pi, n + 1)[:-1])] + [p + d * L * 1.09]
    cerrar(o, v, [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for i in range(4) for j in range(n)] + [tuple(range(n))[::-1]] + [(4 * n + j, 4 * n + (j + 1) % n, 5 * n) for j in range(n)], "borla")
    q = [p + d * L * t + (a * math.cos(w) + b * math.sin(w)) * r * k for t, k in ((.18, .84), (.23, 1.), (.3, .84)) for w in np.linspace(0, 2 * math.pi, n + 1)[:-1]]; o.malla(q, [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for i in range(2) for j in range(n)], aro)


def manga(o, L, y0, r0, n=18):
    """La tela y el cordón como una sola piel: L = [(y donde termina la vuelta, radio, giro, tela, cordón al pie)]. Cada vuelta monta sobre la anterior con un
    labio que mira al que tira; todas comparten vértices, así de lejos no se abre ni se cruza."""
    def aro(y, r, g, k): return [pol(y + .0038 * math.sin(math.radians(a + g)) + .001 * math.sin(math.radians(3 * a + 50 * k)), a, r + .0008 * math.sin(math.radians(5 * a + 70 * k))) for a in np.linspace(0, 360, n + 1)[:-1]]
    def banda(A, B, m): o.malla(A + B, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    P = aro(y0, r0, L[0][2], 0)
    for k, (y, r, g, m, atado) in enumerate(L):
        if atado:                                                            # dos vueltas de cordón en la junta
            for dy, h in ((.001, .0048), (.0038, .003), (.0064, .0048), (.0078, .0008)): Q = aro(y0 + dy, r0 + h, g, k); banda(P, Q, "soga"); P = Q
        else: Q = aro(y0 + .0012, r + .0036, g, k); banda(P, Q, m); P = Q
        g2 = L[k + 1][2] if k + 1 < len(L) else 0; Q = aro(y, r, g2, k + 1); banda(P, Q, m); P = Q; y0, r0 = y, r


# -- Motor del Espejismo --------------------------------------------------------------------------------------------
def arma(T):
    o = T.en("arma", "cuerpo"); mango(o, "piel_h", "oro", "oscuro"); cordel(o, .102, .03, "soga", 2); guardamonte(o, -.014, .026, .032, .005, "oro"); o.mover(mat(None, (0, .004, .0405))); gatillo(o, "oro"); o.volver(); asa(o, "piel_h", "oro")
    prisma(o, [(-.07, .056), (-.062, .036), (-.03, .031), (.034, .0275), (.05, .031), (.18, .031), (.19, .0285), (.23, .0285), (.246, .05), (.2, .062)], .038, "grafito", .003); prisma(o, [(.052, .044), (.06, .0345), (.172, .0345), (.18, .044)], .0445, "laca", .002); remaches(o, [(-.048, .044), (.2, .04), (.222, .04)], .019, "oro")
    celda(o); tambor(o); cabezal(o); astrolabio(o); caperuza(T.en("arma", "caperuza"))


def celda(o):
    """Atrás: la celda de fusión en su jaula de bronce, y la almohadilla para el hombro."""
    giro(o, [(.0005, -.27), (.027, -.27), (.03, -.262), (.0505, -.257), (.0505, -.242), (.03, -.239)], "romano", 20); giro(o, [(.0303, -.149), (.034, -.138), (.05, -.138)], "oro", 16)
    giro(o, [(.0305, -.24), (.0305, -.196)], "fulgor", 14); giro(o, [(.0305, -.198), (.0335, -.1895), (.0305, -.181)], "grafito", 14); giro(o, [(.0305, -.182), (.0305, -.162)], "fulgor", 14); giro(o, [(.0305, -.162), (.0305, -.144)], "vena", 14)
    for g in range(22, 382, 45): o.tubo([pol(-.243, g, .0485), pol(-.136, g, .0485)], .0036, "oro", 5)
    for y in (-.21, -.168): giro(o, [(.0465, y), (.0525, y - .0026), (.0525, y + .0026), (.0465, y)], "romano", 16)
    for g in range(0, 360, 90): o.bulon(pol(-.2585, g + 45, .039), (0, -1, 0), "oro", .0038, .002)
    tor(o, (0, -.2745, Z), .017, .0026, "oro", "y", 12, 4); caja(o, (0, -.272, Z + .017), (.009, .009, .008), "romano"); borla(o, (0, -.277, Z - .0185), .05, .0072)
    piel(o, [(-.232, 0, .036, .034, .008), (-.224, 0, .034, .043, .0125), (-.112, 0, .034, .043, .0125), (-.102, 0, .037, .034, .008)], "piel_h", 14, 3., "y"); [o.tubo([(x, y, .0222) for y in (-.222, -.114)], .0016, "gamuza", 3) for x in (-.022, 0, .022)]; [prisma(o, [(y - .006, .04), (y + .006, .04), (y + .006, .06), (y - .006, .06)], .05, "romano", .0015) for y in (-.21, -.125)]


def tambor(o):
    """El cuerpo: tela arena sobre el caño, y el tambor romano con sus remaches y el águila que alguien limó."""
    giro(o, [(.049, -.1385), (.062, -.1385), (.0655, -.1345), (.0655, -.1245), (.058, -.12)], "oro", 24); manga(o, [(-.099, .0584, 0, "arena", 0), (-.0725, .0592, 70, "arena", 0), (-.043, .0586, 130, "arena2", 1), (-.0165, .0594, 200, "arena", 0), (.0125, .059, 250, "crudo", 1), (.039, .0596, 320, "arena", 0), (.0662, .0588, 30, "arena", 0)], -.1275, .0565)
    k = pol(-.0105, 164, .066); tor(o, k, .0062, .0022, "soga", "x", 9, 4)                                                                                                    # nudo, puntas de tela y dos borlas del lado que ve el que tira
    for e, L, w in ((-.011, .078, .0095), (.008, .062, .0085)): lienzo(o, lambda u, v, d: k + V([-.002 - .006 * math.sin(v * 2.6) - d, e * (1 - v) * 1.4 - (u - .5) * 2 * w * (.8 + .5 * (1 - v)), -L * (1 - v) - .002]), "arena" if e < 0 else "crudo", 1, 5, .0016)
    for y, L in ((.0275, .05), (-.036, .046)): p = pol(y, 188, .0665); o.tubo([pol(y * .4, 172, .066), pol(y * .8, 180, .069), p + V([-.002, 0, -.014])], .0012, "soga", 3); borla(o, p + V([-.002, 0, -.012]), L, .0066)
    # tambor romano
    R = .0675; giro(o, [(.056, .066), (.0732, .0675), (.0732, .0805), (R, .082), (R, .197), (.0732, .1985), (.0732, .2115), (.058, .213)], "romano", 24); [giro(o, [(.073, y - .003), (.0754, y), (.073, y + .003)], "oro", 24) for y in (.074, .205)]
    for s in (1, -1):
        F = lambda p, s=s: pol(p[1] * s, (0 if s > 0 else 180) + s * math.degrees(p[2] / R), R + p[0]); C = Curva(o, F); c = .1395 * s; q = lambda x, y, d: V([d, c + x, y]); A = lambda P, d, m: C.malla([q(x, y, d) for x, y in P], [tuple(range(len(P)))], m)
        for P in ([(-.047, -.04), (.047, -.04), (.047, -.0375), (-.047, -.0375)], [(-.047, .0375), (.047, .0375), (.047, .04), (-.047, .04)]): A(P, .0008, "oro")                                       # filetes de la chapa
        aguila(C, (.0009, c, .006), (0, 1, 0), (0, 0, 1), .0335, "fantasma", .0026); [aguila(C, (.0004, c, .006), (0, 1, 0), (0, 0, 1), .0365, "limado", .0004)]
        for x, y, L, g in ((-.012, .012, .042, 24), (.008, .002, .054, 31), (.004, .018, .036, 19), (-.006, -.008, .038, 36), (.014, -.016, .028, 27), (-.002, .009, .03, -22), (.016, .012, .024, 40)): a = math.radians(g); u, w = V([math.cos(a), math.sin(a)]), V([-math.sin(a), math.cos(a)]); A([V([x, y]) + u * L * i * .5 + w * j * .0011 for i, j in ((-1, 0), (0, -1), (1, 0), (0, 1))], .0037, "limado")        # las pasadas de lima
        for i, (x, h) in enumerate(((-.026, .007), (-.019, .007), (-.0125, .004), (.001, .007), (.0065, .0045), (.0145, .007), (.021, .003), (.0265, .007))): A([(x, -.0335), (x + .0017, -.0335), (x + .0017, -.0335 + h), (x, -.0335 + h)], .0007, "limado")               # lo que quedó de las letras
        [o.bulon(F(q(x, y, .0)), F(q(x, y, .02)) - F(q(x, y, 0)), "oro", .0036, .0022) for x in (-.052, .052) for y in (-.036, -.012, .012, .036)]
    cascara(o, [(.083, 0, Z, R, R), (.196, 0, Z, R, R)], "laca", 58, 122, .0022, 6, 2., "y", .0008); [o.bulon(pol(y, g, R + .002), pol(y, g, 1) - pol(y, g, 0), "oro", .0034, .002) for y in (.091, .188) for g in (64, 116)]                                    # chapa con el rojo de la legión, saltado
    # caños de cobre de la celda a la lente, por arriba
    for s in (1, -1): o.tubo([pol(-.142, 90 + s * 34, .052), pol(-.125, 90 + s * 34, .0705), pol(-.06, 90 + s * 33, .0705), pol(.05, 90 + s * 33, .0705), pol(.076, 90 + s * 33, .0785), pol(.205, 90 + s * 33, .0785), pol(.228, 90 + s * 34, .066), pol(.24, 90 + s * 34, .058)], .0045, "cobre", 5); [caja(o, pol(y, 90 + s * 33, .0705), (.014, .008, .012), "romano", r=rot("y", -s * 33)) for y in (-.09, .008)]


def estrella(o, c, a, b, R, m, d=0.):
    """Estrella de ocho puntas: dos cuadrados cruzados."""
    n = np.cross(a, b)
    for k in (0, 1): o.malla([c + (a * math.cos(w) + b * math.sin(w)) * R + n * (d + k * .0003) for w in (math.pi / 4 * k + math.pi / 2 * i for i in range(4))], [(0, 1, 2, 3)], m)


def cabezal(o):
    """El cuello, la campana de la lente con la banda de estrellas, y la lente."""
    A = [360 * (i + .5) / 24 for i in range(24)]; C = [[pol(y + .0013 * k * math.sin(math.radians(a + 70)), a, r) for a in A] for y, r, k in ((.2165, .0588, 0), (.2203, .0632, 1), (.224, .0602, 1), (.2278, .0632, 1), (.2316, .0602, 1), (.2354, .0632, 1), (.2393, .0588, 0))]          # tres vueltas de cordón, soldadas al cuello
    giro(o, [(.058, .213), (.0588, .2165)], "romano", 24); o.malla(sum(C, []), [(k * 24 + i, k * 24 + 24 + i, k * 24 + 24 + (i + 1) % 24, k * 24 + (i + 1) % 24) for k in range(6) for i in range(24)], "soga"); giro(o, [(.0588, .2393), (.058, .247), (.0655, .27), (.0765, .298), (.0865, .313)], "romano", 24)
    giro(o, [(.0865, .313), (.0915, .3148), (.0902, .3185)], "oro", 24); giro(o, [(.0902, .3185), (.0902, .3405)], "indigo", 24); giro(o, [(.0902, .3405), (.0945, .345), (.0945, .3535), (.092, .3565), (.085, .3565), (.082, .347)], "oro", 24)
    for i in range(14): g = 360 * (i + .5) / 14; w = math.radians(g); n = V([math.cos(w), 0, math.sin(w)]); a = V([-math.sin(w), 0, math.cos(w)]); c = V([0, .3295, Z]) + n * .0902; estrella(o, c, V([0, 1., 0]), a, .0098, "oro", .0004); estrella(o, c, V([0, 1., 0]), a, .0045, "crudo", .0011); h = c + a * .0202; o.malla([h + V([0, y, 0]) + a * x + (n * .0008) for y, x in ((0, -.0045), (.006, 0), (0, .0045), (-.006, 0))], [(0, 1, 2, 3)], "crudo")
    for i in range(12): g = 30 * i + 15; p = pol(.265, g, .064); d = pol(.302, g, .0805) - p; o.tubo([p, p + d], .003, "oro", 3)                                       # nervios de la campana
    q = lambda P, m: torno(o, (0, 0, Z), [(r * .96, y) for r, y in P], m, "y", 24); q([(.0862, .346), (.0815, .3495)], "fulgor"); q([(.0815, .3495), (.0735, .3535), (.0705, .3515)], "cristal"); q([(.0705, .3515), (.0665, .354)], "hondo"); q([(.0665, .354), (.0525, .3585)], "cristal"); q([(.0525, .3585), (.0485, .3585)], "hondo")
    q([(.0485, .3585), (.034, .3625)], "cristal"); q([(.034, .3625), (.0305, .3625)], "vena"); q([(.0305, .3625), (.017, .367), (.0005, .3688)], "cristal")
    for g in (45, 135, 225, 315): caja(o, pol(.3545, g, .0828), (.011, .007, .009), "oro", r=rot("y", 90 - g))                                              # uñas que agarran el vidrio
    for s in (1, -1): prisma(o, [(.338, .186), (.356, .188), (.3645, .1995), (.3655, .2065), (.3605, .2105), (.355, .2075)], .008, "oro", .0015, s * .021); o.cil((s * .0275, *BISAGRA[1:]), .0042, .005, "romano", "x", 8)                # orejas de la bisagra
    borla(o, pol(.236, -20, .064), .058, .0082)
    for g in (261, 279): p = pol(.331, g, .0905); o.tubo([p + V([0, 0, .004]), p + V([0, .001, -.016])], .0016, "piel_h", 4); borla(o, p + V([0, .001, -.013]), .034, .0056)                 # los tientos de la caperuza, atados a la campana: cuelgan siempre


def astrolabio(o):
    """La mira: un astrolabio calado; se apunta por el medio del aro, con el granito encendido justo debajo del blanco."""
    y, z, R = .012, OJO, .0228; A = np.linspace(0, 2 * math.pi, 21)[:-1]; P = lambda r, a, d=0.: V([r * math.cos(a), y + d, z + r * math.sin(a)])
    caja(o, (0, y, .1595), (.056, .04, .009), "romano", b=.003); [o.bulon((s * .021, y + d, .164), (0, 0, 1), "oro", .003, .0016) for s in (1, -1) for d in (-.014, .014)]
    for s in (1, -1): cerrar(o, [V([s * (x + e), y + d, h]) for x, h, w, g in ((.0165, .162, .0042, .0125), (.0125, .186, .0034, .0085), (.0042, z - R, .003, .0056)) for e, d in ((-w, -g), (w, -g), (w, g), (-w, g))], [(k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + 4 + (j + 1) % 4, k * 4 + 4 + j) for k in (0, 1) for j in range(4)] + [(0, 1, 2, 3), (8, 9, 10, 11)], "romano")   # patas de compás
    caja(o, (0, y, .1935), (.023, .0125, .0036), "oro", b=.001); caja(o, (0, y, z - R - .0014), (.017, .0132, .0046), "oro", b=.0012)
    o.torno((0, y, z), [(R - .0046, -.0022), (R - .0008, -.0042), (R + .0016, -.0018), (R + .0016, .0018), (R - .0008, .0042), (R - .0046, .0022)], "oro", "y", 20, cerrado=True)                # el limbo
    [cara(o, [P(r, a + e, -.0026 - .0021 * (r - R + .0044) / .0036) for r, e in ((R - .0042, -w), (R - .0042, w), (R - .0012, w), (R - .0012, -w))], (0, -1, 0), "oscuro") for i, a in enumerate(A) for w in ((.075,) if i % 5 == 0 else (.03,))]                             # los grados
    for r, c, w in ((.0082, -.0098, .0011),):                                # la eclíptica, corrida para abajo: no toca el centro
        q = lambda r, a, d: V([r * math.cos(a), y + d, z + c + r * math.sin(a)]); n = 16; B = np.linspace(0, 2 * math.pi, n + 1)[:-1]; v = [q(k, a, d) for k, d in ((r - w, -.0009), (r + w, -.0009), (r + w, .0009), (r - w, .0009)) for a in B]; cerrar(o, v, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i) for k in range(4) for i in range(n)], "oro")
    for s in (1, -1): cerrar(o, [V([s * a, y + d, z + b]) for a, b in ((.0074, -.0066), (.0195, -.0022), (.0195, -.0046), (.0084, -.0092)) for d in (-.001, .001)], [(0, 2, 4, 6), (7, 5, 3, 1), (0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0)], "oro")                # los brazos de la alidada
    prisma(o, [(y - .0011, z - .0185), (y + .0011, z - .0185), (y + .0007, z - .003), (y - .0007, z - .003)], .0016, "oro", .0003); o.torno((0, y, z - .0022), [(.0005, -.0018), (.0016, 0), (.0005, .0018)], "fulgor", "y", 8, tapas=False)            # el granito
    prisma(o, [(y - .0032, z + R), (y + .0032, z + R), (y + .002, z + R + .0065), (y - .002, z + R + .0065)], .011, "oro", .001); tor(o, (0, y, z + R + .0082), .0042, .0011, "oro", "y", 10, 4)              # el trono con su argolla


# -- la caperuza: origen en la bisagra ------------------------------------------------------------------------------
RH, HC = .0925, BISAGRA[2] - Z                                               # radio del cuero y cuánto cae su centro por debajo del eje


def bulto(x, z, d=0.):
    """Superficie de la caperuza cerrada; (x, z) desde el eje de la lente. Arriba es chata, para que abierta entre entre la campana y la mira; a los costados
    van los bultos de los ojos y abajo la quilla del pico."""
    r = min(1., math.hypot(x, z) / RH); h = .02 * (1 - r ** 2.4) ** .75 + .0195 * sum(math.exp(-((x - s * .045) ** 2 + (z + .004) ** 2) / .00062) for s in (1, -1)) * (1 - r ** 6) + .019 * math.exp(-x * x / .00042 - (z + .046) ** 2 / .0011) * (1 - r ** 8)
    return V([x, .004 + h + d, z - HC])


def caperuza(o):
    n = 24; W = [2 * math.pi * (i + .5) / n for i in range(n)]; F = lambda k, A=-1: [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i)[::A] for i in range(n)]; plano = lambda r, y: [V([math.cos(w) * r, y, math.sin(w) * r - HC]) for w in W]; cuero = lambda r, d=0.: [bulto(math.cos(w) * r, math.sin(w) * r, d) for w in W]
    # una sola cáscara: forro, ribete y cuero comparten vértices
    A = plano(.0868, -.003); B, C, D = plano(.0945, -.003), plano(.0962, .0014), plano(.0942, .0056); E = cuero(RH); o.malla(A + B + C + D + E, [f for k in range(4) for f in F(k)], "oscuro")
    v = E + sum((cuero(r) for r in (.081, .064, .044, .022)), []); o.malla(v + [bulto(0, 0)], [f for k in range(4) for f in F(k)] + [(4 * n + (i + 1) % n, 4 * n + i, 5 * n) for i in range(n)], "piel_h")
    v = A + sum((cuero(r, -.0045) for r in (.078, .052, .024)), []); o.malla(v + [bulto(0, 0, -.0045)], [f for k in range(3) for f in F(k, 1)] + [(3 * n + i, 3 * n + (i + 1) % n, 4 * n) for i in range(n)], "gamuza"); giro(o, [(.0944, .0036), (.0976, .0016), (.0956, -.0014)][::-1], "oro", n, (0, 0, -HC))
    for s in (1, -1):                                                        # paños de los ojos, con su cordón y la estrella repujada
        k = 14; q = lambda r, w, d: bulto(s * .0455 + math.cos(w) * r * .84, -.003 + math.sin(w) * r * 1.1, d); U = [2 * math.pi * i / k for i in range(k)]; L = [q(r, w, d) for r, d in ((.033, .0008), (.0322, .0022), (.0205, .0022)) for w in U]
        o.malla(L + [q(0, 0, .0022)], [(c * k + i, c * k + (i + 1) % k, c * k + k + (i + 1) % k, c * k + k + i)[::-1] for c in (0, 1) for i in range(k)] + [(2 * k + (i + 1) % k, 2 * k + i, 3 * k) for i in range(k)], "piel_o"); o.tubo([q(.0338, w, .0012) for w in U + U[:1]], .0021, "soga", 3)
        for i in range(8): w = math.pi / 4 * i; cara(o, [q(r, w + e, .003) for r, e in ((.0052, 0), (.013, .3), (.0215, 0), (.013, -.3))], (0, 1, 0), "oro")
        [cara(o, [q(r, w + e, .0006) for r, e in ((.0368, -.034), (.0428, -.03), (.0428, .03), (.0368, .034))], (0, 1, 0), "gamuza") for w in np.linspace(0, 2 * math.pi, 19)[:-1] if math.hypot(s * .0455 + math.cos(w) * .036, -.003 + math.sin(w) * .047) < .083 and abs(s * .0455 + math.cos(w) * .036) > .012]          # puntadas
    # la tira del medio: del nudo para abajo, montada sobre la quilla del pico y doblada en el borde, con la lengüeta para tirar
    P = [(-.0035, .0075), (-.022, .0085), (-.036, .0105), (-.05, .0105), (-.064, .009), (-.078, .0075), (-.0905, .0068)]; q = lambda x, z, d: bulto(x, z, d); v = [q(k * w, z, d) for z, w in P for k, d in ((-1, .0004), (-.82, .0022), (0, .003), (.82, .0022), (1, .0004))]
    o.malla(v, [(i * 5 + j, i * 5 + j + 1, i * 5 + 6 + j, i * 5 + 5 + j) for i in range(len(P) - 1) for j in range(4)], "oscuro"); o.malla([q(k * .0068, -.0905, d) for k, d in ((-1, .0004), (-.82, .0022), (0, .003), (.82, .0022), (1, .0004))] + [V([x, .0012, -HC - .1]) for x in (-.0062, -.005, 0, .005, .0062)], [(j, j + 1, j + 6, j + 5) for j in range(4)], "oscuro")
    [cara(o, [q(x, z + e, .0036) for x, e in ((-.0042, 0), (0, -.0062), (.0042, 0), (0, .0062))], (0, 1, 0), "oro") for z in (-.019, -.035, -.051, -.067, -.082)]
    # penacho echado sobre la frente: el nudo turco y cinco plumas pegadas al cuero (abierta, pasan entre la caperuza y la campana)
    p = bulto(0, .004, .0024); tor(o, p, .0068, .0032, "oro", "y", 9, 4); [remera(o, bulto(math.sin(g) * .004, .004 + math.cos(g) * .004, .0028), bulto(math.sin(g) * .03, .004 + math.cos(g) * .03, .003) - bulto(0, .004, .0028), (0, 1, .0), L, .0078, "crudo" if i % 2 else "piel_o", "borla", curva=.0, raiz=.55, chica=True, e=.0016) for i, (g, L) in enumerate(((-1.15, .036), (-.6, .042), (0, .043), (.6, .042), (1.15, .036)))]
    o.cil((0, 0, 0), .0044, .033, "oro", "x", 10); prisma(o, [(-.0036, -.0015), (.0036, -.0015), (.0064, -.012), (.0098, -.022), (.0118, -.034), (.0088, -.035), (.004, -.016)], .024, "oro", .0009); [o.bulon((s * .0072, .0108, -.029), (0, 1, .2), "romano", .0026, .0014) for s in (1, -1)]


# -- Sacre ----------------------------------------------------------------------------------------------------------
CASCO = [(-.205, 0, .008, .017, .013), (-.155, 0, .003, .034, .026), (-.085, 0, -.005, .05, .042), (-.01, 0, -.009, .058, .052), (.055, 0, -.005, .054, .049), (.1, 0, .005, .042, .04), (.135, 0, .014, .031, .031)]
LARGUERO = [(0, 0, 0), (.08, .028, .018), (.165, .05, .034), (.235, .054, .041), (.33, .03, .037), (.43, -.014, .02)]       # borde de ataque del ala derecha: codo adelante y arriba, punta atrás y caída (de frente es una M, no la V del cóndor)
DUCTO, ROLIDO = (.122, -.03, .0245), -10.7                                     # la turbina, embutida detrás del larguero, acostada como el ala


def dron(T):
    o = T.en("dron", "cuerpo"); piel(o, CASCO, "oscuro", 14, 2.3, "y"); K = lambda *y: [(t, *(float(np.interp(t, [c[0] for c in CASCO], [c[k] for c in CASCO])) for k in range(1, 5))) for t in y]; F = lambda y, g, d: V(en_piel(CASCO, y, g, d, 2.3))
    def teja(a, b, d, g0, g1, m, n=7): cascara(o, [(t, x, z, r + e, h + e) for (t, x, z, r, h), e in zip(K(a, (a + b) / 2, b), (d + .004, d, d - .004))], m, g0, g1, .004, n, 2.3, "y", .002)
    for i, (a, b, d) in enumerate(((-.19, -.105, .003), (-.125, -.04, .006), (-.06, .03, .008), (.012, .085, .008), (.068, .125, .006))): teja(a, b, d, 5, 175, "pluma2" if i % 2 else "pluma", 4)            # lomo
    for a, b, d in ((-.18, -.11, .003), (-.13, -.05, .006), (-.07, .02, .008), (.0, .075, .008), (.056, .122, .007)): teja(a, b, d, 188, 352, "clara", 4)            # pechera clara
    for y, g0, n in ((-.128, 0, 3), (-.1, 1, 4), (-.068, 0, 5), (-.036, 1, 4), (-.002, 0, 5)):                                                                                            # las gotas pardas del sacre
        for i in range(n): g = 270 + (i - (n - 1) / 2) * 27; e = .0106 + .0014 * (y > -.05); cara(o, [F(y + a, g + b, e + (.0014 if a < 0 else 0)) for a, b in ((.0125, 0), (-.004, 5.5), (-.0105, 0), (-.004, -5.5))], (0, 0, -1), "parda")
    o.mover(mat(rot("x", -52), (0, .083, -.047))); torno(o, (0, 0, 0), [(.026, -.018), (.0275, .004), (.0245, .0085), (.0195, .0075)], "oro", "y", 18); torno(o, (0, 0, 0), [(.0195, .0075), (.012, .0112), (.0005, .013)], "fulgor", "y", 18); [o.bulon((math.cos(a) * .0262, .005, math.sin(a) * .0262), (math.cos(a) * .5, 1, math.sin(a) * .5), "romano", .003, .0026) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; o.volver()
    # hombros y escapulares
    for s in (1, -1):
        o.torno((s * .049, .04, .022), [(.022, -s * .012), (.024, -s * .006), (.024, s * .006), (.0125, s * .0105)][::s], "oro", "x", 10, tapas=False); o.cil((s * .06, .04, .022), .0125, .012, "acero", "x", 10)
        for i in range(3): remera(o, (s * (.045 - .004 * i), .056 - .034 * i, .044 - .003 * i), (s * .3, -1, -.12), (s * .5, 0, 1), .1 - .012 * i, .0175, "pluma2", "oro", curva=.02, chica=True)
    [remera(o, (c * .033, .13, .014 + k * .033), (c * .56, -1, k * (.56 if k < .3 else .24) - .04), (c, .5, k), .05, .0148, "clara" if k < .3 else "pluma", None, .1, raiz=.62, e=.004, chica=True) for c, k in ((math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 10)[:-1])]
    cabeza(o)
    # cola larga, apenas abierta, con las barras
    for i in range(9):
        g = 7.2 * (i - 4); a = math.radians(g); p = V([math.sin(a) * .02, -.18, .008 + .002 * (i % 2) - abs(i - 4) * .0009]); d = V([math.sin(a), -math.cos(a), -.03]); L = .225 - .0016 * abs(g); remera(o, p, d, (0, 0, 1), L, .0178, "pluma", "clara", curva=.03, corte=.8, recta=True); t = V([math.cos(a), math.sin(a), 0])
        for u in (.4, .6): c = p + d * L * u + V([0, 0, .03 * L * u * u]); w = .0172 * (.35 + .65 * u / .8); [cara(o, [c + t * x + d * y + V([0, 0, s * .0026 * (1.2 - u)]) for x, y in ((-w, 0), (w, 0), (w, .013), (-w, .013))], (0, 0, s), "parda") for s in (1, -1)]
    prisma(o, [(-.172, -.006), (-.172, .022), (-.196, .021), (-.206, .009), (-.196, -.004)], .042, "oro", .004); o.bulon((0, -.187, .0212), (0, 0, 1), "fulgor", .007, .005)
    # patas recogidas, pihuelas de cuero y el cascabel
    for s in (1, -1):
        p = V([s * .028, -.14, -.052]); o.tubo([(s * .027, -.07, -.045), (s * .029, -.105, -.063), p], .007, "oro", 7); tor(o, p + V([0, .018, -.006]), .0088, .0028, "piel_h", "y", 6, 3)
        for x, y in ((-.013, -.034), (.0, -.041), (.013, -.034)): a = p + V([x, y, -.006]); o.tubo([p, a], .0046, "limado", 5); cerrar(o, [a + V(q) for q in ((-.004, 0, .003), (.004, 0, .003), (0, 0, -.005), (0, -.021, -.015))], [(0, 1, 2), (0, 1, 3), (1, 2, 3), (2, 0, 3)], "negro")
        k = p + V([s * .002, .012, -.014]); lienzo(o, lambda u, v, d, s=s, k=k: k + V([(u - .5) * .007 + s * .012 * v, -.105 * v, -.012 * math.sin(v * 3) - .012 * v - d]), "piel_h", 1, 5, .0016)
        c = p + V([s * .0065, .014, -.0165]); o.torno(c, [(.0005, -.0068), (.0058, -.0042), (.0072, 0), (.0058, .0042), (.0005, .0068)], "oro", "z", 7, tapas=False)
    a = T.en("dron", "ala"); a.mover(mat(np.eye(3) * .96)); ala(a); a.volver()


def cabeza(o):
    """Cabeza clara con el capirote pardo, el bigote bajo el ojo, la ceja y el pico corto y ganchudo."""
    o.mover(mat(rot("x", -6), (0, .122, .02))); C = [(-.004, 0, 0, .027, .028), (.026, 0, .008, .0295, .0295), (.05, 0, .013, .0325, .031), (.07, 0, .0115, .0285, .0265), (.084, 0, .007, .0195, .0195)]; piel(o, C, "clara", 12, 2.4, "y", False)
    cascara(o, [(-.002, 0, .003, .0275, .028), (.03, 0, .011, .0305, .0305), (.056, 0, .014, .0325, .0315), (.078, 0, .0115, .0245, .0245)], "pluma2", 32, 148, .0036, 7, 2.4, "y", .0016)
    for s in (1, -1):
        E = V([s * .0262, .06, .0165]); n = V([s * .86, .5, .02]); n /= np.linalg.norm(n); u = np.cross((0, 0, 1.), n); u /= np.linalg.norm(u); w = np.cross(n, u); B = np.array([u, w, n]).T; o.mover(mat(B, E))          # ojo: z hacia afuera
        torno(o, (0, 0, 0), [(.0118, -.004), (.0118, .0028), (.0088, .0042)], "parda", "z", 10); o.torno((0, 0, 0), [(.009, .0036), (.0052, .0062), (.0005, .0066)], "iris", "z", 10, tapas=False); o.cil((0, 0, .0066), .0034, .0014, "negro", "z", 7); o.volver()
        prisma(o, [(.036, .0275), (.078, .0215), (.074, .0305), (.05, .036)], .0052, "parda", .0016, s * .0268)                                                                 # ceja
        G = [(.0665, .05, -10), (.0655, .0495, -28), (.063, .0495, -46), (.057, .0535, -62)]; q = lambda y, g: V(en_piel(C, y, g if s > 0 else 180 - g, .0021, 2.4)); [cara(o, [q(a, g), q(b, g), q(d, h), q(c, h)], (s, .2, -.2), "parda") for (a, b, g), (c, d, h) in zip(G, G[1:])]          # bigote
    piel(o, [(.084, 0, .007, .0195, .0195), (.0865, 0, .0062, .0168, .0168), (.0935, 0, .0062, .0142, .0146)], "oro", 12, 2.4, "y", False); piel(o, [(.0935, 0, .0062, .0142, .0146), (.104, 0, .005, .0112, .0125), (.114, 0, -.0005, .0085, .0105), (.119, 0, -.009, .0055, .0075), (.1198, 0, -.0175, .002, .0024)], "pico", 12, 2.4, "y")          # cabeza, cera y pico son una sola piel: de lejos no se queda sin pico
    piel(o, [(.088, 0, -.0075, .0105, .005), (.108, 0, -.0095, .0062, .0038)], "pico", 8, 2.2, "y"); o.volver()


def turbina(o, R, L):
    """La turbina del ala en su propio plano: un carenado macizo que llega al larguero (así no queda cielo entre el aro y las plumas), el aro y las paletas fijas."""
    def borde(a):                                                            # hasta dónde llega el carenado en cada ángulo: media luna atrás, escuadra contra el larguero
        c, k = math.cos(a), math.sin(a)
        if k <= .02: return .0665
        t = .0665 / max(abs(c), 1e-6); u = np.linspace(.03, .12, 91); h = [q for q in u if q * k >= L(q * c)]; return min(t, h[0] if h else t)
    A = [math.radians(g) for g in (-180, -157, -135, -112, -90, -68, -45, -23, 0, 26, 51, 72, 90, 108, 126, 143, 160)]; n = len(A); T = [(math.cos(a), math.sin(a), borde(a)) for a in A]; ani = lambda r, z: [V([c * (r if r else b + e), k * (r if r else b + e), h]) for c, k, b in T for e, h in (z,)]
    I0, J0, J1, I1 = ani(R + .003, (0, .0062)), ani(0, (-.003, .0056)), ani(0, (-.003, -.0056)), ani(R + .003, (0, -.0062)); M0, M1 = ani(0, (0, .0028)), ani(0, (0, -.0028)); tira = lambda P, Q: o.malla(P + Q, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    for m, C in (("pluma2", (I0, J0, M0)), ("oscuro", (M0, M1)), ("clara", (M1, J1, I1))): [tira(P, Q) for P, Q in zip(C, C[1:])]
    o.torno((0, 0, 0), [(R - .003, -.0035), (R - .001, -.0115), (R + .0035, -.0125), (R + .0072, -.005)], "oro", "z", 18, tapas=False); o.torno((0, 0, 0), [(R + .0072, .005), (R + .0035, .0125), (R - .001, .0115), (R - .003, .0035)], "oro", "z", 18, tapas=False)
    o.cil((0, 0, 0), R - .003, .007, "hollin", "z", 18)
    for s in (1, -1):
        for i in range(9):                                                   # paletas: rampas que nacen del fondo y se levantan contra el aro
            a = 2 * math.pi * i / 9; p = lambda r, d, z: V([r * math.cos(a + s * d), r * math.sin(a + s * d), s * z]); q = [p(.0095, .0, .0092), p(R - .003, .0, .0098), p(R - .003, .52, .0036), p(.0095, .56, .0036)]; cara(o, q, (0, 0, s), "fantasma"); cara(o, [q[0], q[1], p(R - .003, .0, .0034), p(.0095, .0, .0034)], (math.sin(a), -math.cos(a), 0) if s > 0 else (-math.sin(a), math.cos(a), 0), "romano")
        o.torno((0, 0, 0), [(.0125, s * .003), (.0118, s * .0105), (.0075, s * .0135), (.0005, s * .0145)][::s], "oro", "z", 9, tapas=False); cara(o, [(.0062 * math.cos(a), .0062 * math.sin(a), s * .0142) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], (0, 0, s), "indigo")


def ala(o):
    """Ala derecha: origen en el hombro. Larguero con codo, la turbina embutida, coberteras y las primarias juntas en punta."""
    X = [p[0] for p in LARGUERO]; B = lambda x: V([x] + [np.interp(x, X, [p[k] for p in LARGUERO]) for k in (1, 2)]); up = lambda x: V([-(B(min(.43, x + .03))[2] - B(max(0, x - .03))[2]) / (min(.43, x + .03) - max(0, x - .03)), 0, 1.]); D = V(DUCTO); R = .047
    o.torno((0, 0, 0), [(.011, -.004), (.021, .002), (.021, .024), (.017, .03)], "oro", "x", 14); o.torno((0, 0, 0), [(.0218, .01), (.0218, .016)], "indigo", "x", 14, tapas=False)
    for a, b, r0, r1 in ((.026, .164, .0158, .0149), (.164, .304, .0149, .0119), (.304, .415, .0119, .0075)): S = [(x, B(x)[1], B(x)[2], r0 + (r1 - r0) * t, (r0 + (r1 - r0) * t) * .72) for t, x in zip((0, .5, 1), np.linspace(a, b, 3))]; piel(o, S, "pluma", 8, 2.6, "x")
    for x in (.164, .304, .416): c = B(x); r = .0176 - .018 * x; piel(o, [(x - .0065, c[1], c[2], r, r * .8), (x + .0065, c[1], c[2], r, r * .8)], "oro", 8, 2.8, "x")
    o.mover(mat(rot("y", ROLIDO), D)); turbina(o, R, lambda q: B(min(.43, max(0, D[0] + q)))[1] - D[1] - .003); o.volver()
    sube = lambda x: D[2] + (x - D[0]) * math.tan(math.radians(-ROLIDO)); dentro = lambda x: abs(x - D[0]) < .058; pie = lambda x, r=.056: V([x, D[1] - math.sqrt(max(0, r * r - max(0, abs(x - D[0]) - .012) ** 2)), sube(x)])
    for i in range(10): t = i / 9; x = .016 + .262 * t; a = math.radians(2 + 12 * t); p = (pie(x) if abs(x - D[0]) < .03 else V([x, D[1] - .012, sube(x)])) if dentro(x) else B(x) + V([0, -.008, 0]); p = p + V([(B(x)[1] - .008 - p[1]) * math.tan(a), 0, 0]); L = p[1] + .176 + .01 * math.sin(t * 4) + .004 * (i % 2); remera(o, p + V([0, 0, .0008 * (i % 2)]), (math.sin(a), -math.cos(a), -.05), up(x), L, .0215, "pluma", "oro", curva=.05, corte=.84, raiz=.85, recta=True)          # secundarias
    for i in range(9): t = i / 8; x = .275 + .15 * t; a = math.radians(17 + 50 * t); remera(o, B(x) + V([0, -.004, .0012 * (i % 2)]), (math.sin(a), -math.cos(a), -.02 - .1 * t), up(x), (.214, .216, .222, .232, .248, .268, .288, .3, .29)[i], .0165 - .002 * t, "pluma", "parda", curva=.04, corte=.68, raiz=.62, cana="oro" if i % 2 else None, recta=True)      # primarias
    for i in range(7): t = i / 6; x = .204 + .2 * t; a = math.radians(9 + 42 * t); remera(o, B(x) + V([0, -.008, .0062 - .002 * t]), (math.sin(a), -math.cos(a), -.045 - .05 * t), up(x), .108 - .02 * t, .0195, "pluma2", "oro", curva=.05, corte=.82, recta=True)          # coberteras
    for i in range(6):                                                       # las de la turbina salen en abanico de abajo del carenado
        g = math.radians(-150 + 120 * i / 5); r = V([math.cos(g), math.sin(g), 0]); d = V([r[0] * .55, r[1] - .55, 0]); d /= np.linalg.norm(d); p = D + r * .057; p[2] = sube(p[0]) + .0034; d[2] = d[0] * .19 - .02; remera(o, p, d, up(p[0]), .046, .0155, "pluma2", "oro", curva=.05, chica=True, raiz=.7, e=.0017)
        p = p - V([0, 0, .0076]); d[2] = d[0] * .19 - .085; remera(o, p, d, up(p[0]), .044, .015, "clara", None, curva=-.03, chica=True, raiz=.7, e=.0017); c = p + d * .026 + V([0, 0, -.0021]); k = V([d[1], -d[0], 0]); cara(o, [c + d * u + k * w for u, w in ((-.013, 0), (.005, .0045), (.0095, 0), (.005, -.0045))], (0, 0, -1), "parda")
    for i in range(7): t = (i + .5) / 7; x = .198 + .204 * t; a = math.radians(8 + 34 * t); remera(o, B(x) + V([0, -.0085, .0085 - .0035 * t]), (math.sin(a), -math.cos(a), -.05 - .05 * t), up(x), .052, .0185, "pluma", None, curva=.05, chica=True, raiz=.6)
    for i, x in enumerate((.03, .206, .238, .27, .302, .334, .366, .398)):   # por abajo, claras y con su gota parda
        a = math.radians(5 + 40 * (x / .4) ** 3); p = B(x) + V([0, -.003, -.0068 + .002 * x / .4]); d = V([math.sin(a), -math.cos(a), -.01 - .08 * max(0, x - .25) / .15]); L = .09 - .02 * (i > 5); remera(o, p, d, up(x), L, .0225, "clara", None, curva=.03, chica=True); k = V([d[1], -d[0], 0]); c = p + d * L * .66 + V([0, 0, -.0027]); cara(o, [c + d * u + k * w for u, w in ((-.02, 0), (.006, .006), (.013, 0), (.006, -.006))], (0, 0, -1), "parda")


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
