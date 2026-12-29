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
from efe_infantes import suave
from nas_yanakuna import caja, torno, lienzo
from especial_nas import mango, cordel, asa, remaches, remera

MATS = {k: dict(v, ba=0.) for k, v in {**M0, **{k: M1[k] for k in ("arena", "arena2", "crudo", "oscuro", "indigo", "ocre")}}.items()}
MATS.update({
    "romano": dict(c=(122, 88, 46), c2=(70, 86, 68), cm=.3, cu=.56, cb=.16, r=.42, me=.8, g=.85, s=1., ba=0., pan=1.8, pl=.22, fi=(214, 174, 104)), "limado": dict(c=(196, 160, 96), c2=(160, 126, 72), cm=.7, cu=.5, cb=.3, r=.34, me=.9, g=.3, s=.4, ba=0., fi=(236, 208, 150)),
    "fantasma": dict(c=(162, 124, 68), c2=(138, 104, 58), cm=.6, cu=.5, cb=.25, r=.36, me=.9, g=.8, s=.55, ba=0., fi=(236, 206, 146)),
    "oro": dict(c=(206, 156, 66), c2=(176, 128, 50), cm=.5, cu=.5, cb=.25, r=.26, me=.95, g=.45, s=.65, ba=0., fi=(246, 214, 140)), "laca": dict(c=(118, 30, 26), c2=(86, 26, 22), cm=.4, cu=.52, cb=.2, r=.55, me=.05, g=1.2, s=1., ba=0., fi=(150, 112, 62)),
    "piel_h": dict(c=(128, 78, 42), c2=(104, 62, 34), cm=.5, cu=.5, cb=.25, r=.58, me=0., g=.6, s=.9, ba=0., fi=(192, 138, 84)), "piel_o": dict(c=(104, 32, 28), c2=(82, 26, 24), cm=.5, cu=.5, cb=.25, r=.52, me=0., g=.6, s=.8, ba=0., fi=(164, 92, 66)), "gamuza": dict(c=(176, 142, 98), c2=(156, 122, 82), cm=.4, cu=.5, cb=.2, r=.95, me=0., g=.2, s=.7, ba=0., fi=(204, 174, 130)),
    "borla": dict(c=(26, 24, 25), c2=(38, 35, 35), cm=1.2, cu=.5, cb=.3, r=.9, me=0., g=.3, s=.5, ba=0., fi=(70, 64, 60)), "soga": dict(c=(30, 27, 26), r=.85, me=0., g=.35, s=.7, ba=0., fi=(84, 76, 68)),
    "cristal": dict(c=(214, 142, 46), c2=(188, 104, 30), cm=.6, cu=.5, cb=.3, r=.06, me=.25, g=0., s=0., ba=0.), "hondo": dict(c=(74, 34, 14), r=.08, me=.4, g=0., s=0., ba=0.), "fulgor": dict(c=(255, 214, 128), r=.2, g=0., s=0., ba=0., em=1.), "vena": dict(c=(255, 176, 64), r=.3, g=0., s=0., ba=0., em=.7),
    "pluma": dict(c=(184, 152, 104), c2=(158, 126, 82), cm=.5, cu=.5, cb=.25, r=.46, me=.35, g=.55, s=.8, ba=0., fi=(226, 200, 148)), "pluma2": dict(c=(126, 94, 60), c2=(102, 74, 48), cm=.5, cu=.5, cb=.3, r=.48, me=.35, g=.55, s=.8, ba=0., fi=(196, 160, 106)), "clara": dict(c=(218, 202, 168), c2=(200, 180, 142), cm=.5, cu=.5, cb=.25, r=.5, me=.2, g=.5, s=.8, ba=0., fi=(240, 228, 200)),
    "parda": dict(c=(82, 58, 40), c2=(64, 46, 33), cm=.6, cu=.5, cb=.25, r=.5, me=.3, g=.55, s=.7, ba=0., fi=(150, 116, 78)), "pico": dict(c=(70, 74, 80), c2=(44, 46, 52), cm=.7, cu=.5, cb=.4, r=.3, me=.3, g=.4, s=.4, ba=0., fi=(140, 146, 150)), "iris": dict(c=(255, 170, 46), r=.15, g=0., s=0., ba=0., em=1.),
})
Z = .1                                                                        # eje de la lente, del tambor y de la celda
BISAGRA = (0, .352, .211)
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


def venda(o, L, m, inc=4., n=20):
    """Vueltas de tela, cada una torcida a su manera y con el lomo levantado: L = [(y, ancho, radio, giro)]."""
    for k, (y, w, r, g) in enumerate(L):
        v = []
        for u, h in ((-.5, -.001), (-.3, .0032), (.5, .0006)): v += [pol(y + u * w + .001 * inc * math.sin(math.radians(a + g)) + .0011 * math.sin(math.radians(3 * a + 50 * k)), a, r + h + .0008 * math.sin(math.radians(5 * a + 70 * k))) for a in np.linspace(0, 360, n + 1)[:-1]]
        o.malla(v, [(i * n + j, i * n + n + j, i * n + n + (j + 1) % n, i * n + (j + 1) % n) for i in range(2) for j in range(n)], m[k % len(m)])


def cordon(o, y, r, m="soga", w=.0052, inc=2.5, g=0., n=18):
    """Una vuelta de cordón: el lomo solo, con el pie hundido en lo que ata."""
    v = [pol(y + u * w + .001 * inc * math.sin(math.radians(a + g)), a, r + h) for u, h in ((-.5, -.003), (0, .0022), (.5, -.003)) for a in np.linspace(0, 360, n + 1)[:-1]]; o.malla(v, [(i * n + j, i * n + n + j, i * n + n + (j + 1) % n, i * n + (j + 1) % n) for i in range(2) for j in range(n)], m)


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
    giro(o, [(.049, -.1385), (.062, -.1385), (.0655, -.1345), (.0655, -.1245), (.058, -.12)], "oro", 24); giro(o, [(.055, -.122), (.056, .066)], "arena2", 18)
    venda(o, [(-.106, .036, .058, 0), (-.08, .034, .0592, 70), (-.0545, .035, .0586, 150), (-.029, .034, .0596, 240), (-.0035, .035, .0588, 320), (.022, .034, .0598, 40), (.046, .032, .0592, 110)], ("arena", "arena", "arena2", "arena", "crudo", "arena", "arena"))
    for y, g in ((-.071, 30), (-.013, 200)): cordon(o, y, .0632, g=g); cordon(o, y + .0048, .0632, g=g + 40)
    k = pol(-.0105, 164, .066); tor(o, k, .0062, .0022, "soga", "x", 9, 4)                                                                                                    # nudo, puntas de tela y dos borlas del lado que ve el que tira
    for e, L, w in ((-.011, .078, .0095), (.008, .062, .0085)): lienzo(o, lambda u, v, d: k + V([-.002 - .006 * math.sin(v * 2.6) - d, e * (1 - v) * 1.4 - (u - .5) * 2 * w * (.8 + .5 * (1 - v)), -L * (1 - v) - .002]), "arena" if e < 0 else "crudo", 1, 5, .0016)
    for y, L in ((.0275, .05), (-.036, .046)): p = pol(y, 188, .0665); o.tubo([pol(y * .4, 172, .066), pol(y * .8, 180, .069), p + V([-.002, 0, -.014])], .0012, "soga", 3); borla(o, p + V([-.002, 0, -.012]), L, .0066)
    # tambor romano
    R = .0675; giro(o, [(.056, .066), (.0732, .0675), (.0732, .0805), (R, .082), (R, .197), (.0732, .1985), (.0732, .2115), (.058, .213)], "romano", 26); [giro(o, [(.073, y - .003), (.0754, y), (.073, y + .003)], "oro", 26) for y in (.074, .205)]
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
    giro(o, [(.058, .211), (.0575, .247), (.066, .27), (.078, .298), (.0895, .313)], "romano", 26); [cordon(o, y, .0598, w=.0085, inc=1.6, g=g, n=20) for y, g in ((.2205, 0), (.228, 90), (.2355, 200))]
    giro(o, [(.0895, .3125), (.0948, .3142), (.0935, .3185)], "oro", 26); giro(o, [(.0935, .318), (.0935, .341)], "indigo", 26); giro(o, [(.0935, .3405), (.098, .345), (.098, .3535), (.0955, .3565), (.0885, .3565), (.0855, .347)], "oro", 26)
    for i in range(14): g = 360 * (i + .5) / 14; w = math.radians(g); n = V([math.cos(w), 0, math.sin(w)]); a = V([-math.sin(w), 0, math.cos(w)]); c = V([0, .3295, Z]) + n * .0935; estrella(o, c, V([0, 1., 0]), a, .0098, "oro", .0004); estrella(o, c, V([0, 1., 0]), a, .0045, "crudo", .0011); h = c + a * .0209; o.malla([h + V([0, y, 0]) + a * x + (n * .0008) for y, x in ((0, -.0045), (.006, 0), (0, .0045), (-.006, 0))], [(0, 1, 2, 3)], "crudo")
    for i in range(12): g = 30 * i + 15; p = pol(.265, g, .0645); d = pol(.302, g, .0823) - p; o.tubo([p, p + d], .003, "oro", 3)                                       # nervios de la campana
    q = lambda P, m: torno(o, (0, 0, Z), P, m, "y", 26); q([(.0862, .346), (.0815, .3495)], "fulgor"); q([(.0815, .3495), (.0735, .3535), (.0705, .3515)], "cristal"); q([(.0705, .3515), (.0665, .354)], "hondo"); q([(.0665, .354), (.0525, .3585)], "cristal"); q([(.0525, .3585), (.0485, .3585)], "hondo")
    q([(.0485, .3585), (.034, .3625)], "cristal"); q([(.034, .3625), (.0305, .3625)], "vena"); q([(.0305, .3625), (.017, .367), (.0005, .3688)], "cristal")
    for g in (45, 135, 225, 315): caja(o, pol(.3545, g, .0862), (.011, .007, .009), "oro", r=rot("y", 90 - g))                                              # uñas que agarran el vidrio
    for s in (1, -1): prisma(o, [(.336, .19), (.36, .19), (.359, .2145), (.351, .2185), (.343, .2125)], .008, "oro", .0015, s * .021); o.cil((s * .0275, *BISAGRA[1:]), .0042, .005, "romano", "x", 8)                # orejas de la bisagra
    p = pol(.236, 200, .064); borla(o, p, .058, .0082); p = pol(.236, -20, .064); borla(o, p, .058, .0082)


def astrolabio(o):
    """La mira: un astrolabio parado, con el Sol en el centro; se apunta rasando el trono."""
    y, z = .012, .199; prisma(o, [(-.006, .158), (.03, .158), (.02, .178), (.004, .178)], .02, "romano", .002); giro(o, [(.0215, y - .003), (.0255, y - .003), (.0265, y + .001), (.0005, y + .0045)], "oro", 22, (0, 0, z)); giro(o, [(.0215, y - .003), (.0215, y - .0008), (.0005, y - .0008)][::-1], "grafito", 16, (0, 0, z))
    Q = lambda x, h, d: V([x * .0215, y - .0008 - d, z + h * .0215])
    aro = lambda r0, r1, d, m, n=18, dx=0., dz=0.: o.malla([Q(dx + r * math.cos(2 * math.pi * i / n), dz + r * math.sin(2 * math.pi * i / n), d) for r in (r0, r1) for i in range(n)], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    aro(.8, .88, .0004, "oro"); aro(.42, .52, .0008, "oro", 14, 0, .22); [o.malla([Q(r * math.cos(a + e), r * math.sin(a + e), .0004) for r, e in ((.62, -.05), (.78, -.05), (.78, .05), (.62, .05))], [(0, 1, 2, 3)], "crudo") for a in np.linspace(0, 2 * math.pi, 13)[:-1]]
    o.malla([Q(x, h, .0014) for x, h in ((-.86, -.05), (0, -.09), (.86, .05), (0, .09))], [(0, 1, 2, 3)], "limado"); [o.malla([Q(x * .16, h * .16, .0022) for x, h in ((math.cos(w), math.sin(w)) for w in np.linspace(0, 2 * math.pi, 9)[:-1])], [tuple(range(8))], "fulgor")]; [o.malla([Q(x + a, h + b, .0022) for a, b in ((-.05, 0), (0, -.09), (.05, 0), (0, .09))], [(0, 1, 2, 3)], "fulgor") for x, h in ((0, .62), (-.62, 0), (.62, 0))]
    estrella(o, V([0, y + .0036, z]), V([0, 0, 1.]), V([1., 0, 0]), .0165, "indigo", .0006); estrella(o, V([0, y + .0036, z]), V([0, 0, 1.]), V([1., 0, 0]), .0075, "oro", .0014)
    prisma(o, [(y - .002, z + .024), (y + .003, z + .024), (y + .002, z + .031), (y - .001, z + .031)], .011, "oro", .001)


# -- la caperuza: origen en la bisagra ------------------------------------------------------------------------------
RH = .1015                                                                    # radio de la boca; el centro cae a .111 por debajo del eje


def bulto(x, z, d=0.):
    """Superficie de la caperuza cerrada: (x, z) medidos desde el eje de la lente. Dos bultos a los costados, como los de los ojos del halcón."""
    r = min(1., math.hypot(x, z) / RH); y = .0445 * (1 - r ** 2.1) ** .8 + .0125 * sum(math.exp(-((x - s * .047) ** 2 + (z - .012) ** 2) / .00075) for s in (1, -1)) * (1 - r ** 5); return V([x, y + .006 + d, z - .111])


def caperuza(o):
    n = 24; a = [2 * math.pi * (i + .5) / n for i in range(n)]; aro = lambda r, d, e=0.: [bulto(math.cos(w) * r * RH, math.sin(w) * r * RH, d) + V([0, e, 0]) for w in a]; F = lambda A, k: [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i)[::A] for i in range(n)]
    v = sum((aro(r, 0.) for r in (1., .9, .74, .52, .26)), []); o.malla([bulto(0, 0)] + v, [tuple(1 + j for j in f) for k in range(4) for f in F(-1, k)] + [(0, 1 + 4 * n + (i + 1) % n, 1 + 4 * n + i) for i in range(n)], "piel_h")
    v = [V([p[0], .006, p[2]]) for p in aro(.97, 0.)] + sum((aro(r, -.0045) for r in (.8, .5)), []); o.malla([bulto(0, 0, -.0045)] + v, [tuple(1 + j for j in f) for k in range(2) for f in F(1, k)] + [(0, 1 + 2 * n + i, 1 + 2 * n + (i + 1) % n) for i in range(n)], "gamuza")           # el forro
    c = (0, .006, -.111); giro(o, [(.09846, 0), (.0985, -.018), (.1035, -.0185), (.1052, -.004), (.1015, 0)], "oscuro", n, c); giro(o, [(.1042, -.0155), (.1072, -.0128), (.1048, -.0095)], "oro", n, c)
    for s in (1, -1):                                                        # paños de los ojos, con su cordón y la estrella repujada
        q = lambda r, w, d: bulto(s * .047 + math.cos(w) * r * .82, .006 + math.sin(w) * r * 1.12, d); k = 16; W = [2 * math.pi * i / k for i in range(k)]; L = [q(r, w, .0022) for r in (.037, .026, .013) for w in W]
        o.malla([q(0, 0, .0022)] + L, [tuple(1 + j for j in (c * k + i, c * k + (i + 1) % k, c * k + k + (i + 1) % k, c * k + k + i)[::-1]) for c in (0, 1) for i in range(k)] + [(0, 1 + 2 * k + (i + 1) % k, 1 + 2 * k + i) for i in range(k)], "piel_o"); o.tubo([q(.0375, w, .001) for w in W + W[:1]], .0023, "soga", 3)
        for i in range(8): w = math.pi / 4 * i; o.malla([q(r, w + e, .0029) for r, e in ((.006, 0), (.015, .3), (.0245, 0), (.015, -.3))], [(0, 1, 2, 3)][:: 1], "oro")
        [cara(o, [q(r, w + e, .0006) for r, e in ((.0405, -.03), (.0475, -.026), (.0475, .026), (.0405, .03))], (0, 1, 0), "gamuza") for w in W if abs(math.cos(w)) < .95 and math.hypot(s * .047 + math.cos(w) * .038, .006 + math.sin(w) * .052) < .092]          # puntadas
    H = lienzo(o, lambda u, v, d: bulto((.5 - u) * .019, -.099 + .194 * v, .0016 + d), "oscuro", 2, 9, .0024); [o.malla([H(.5 + x, v + y, .0004) for x, y in ((-.28, 0), (0, -.016), (.28, 0), (0, .016))], [(0, 1, 2, 3)], "oro") for v in (.14, .23, .32, .41, .72, .81, .9)]
    # penacho: el nudo turco y las plumas; abajo, los tientos para tirar
    p = bulto(0, .012, .004); tor(o, p, .0082, .0036, "oro", "y", 9, 4); [remera(o, p + V([math.sin(g) * .004, .0, .002]), (math.sin(g), .62, math.cos(g) * 1.), (0, 1, -.5), L, .0072, "crudo" if i % 2 else "piel_o", "borla", curva=.3, raiz=.6, chica=True) for i, (g, L) in enumerate(((-.75, .034), (-.38, .044), (0, .05), (.38, .044), (.75, .034)))]
    b = V([0, -.004, -.214]); [o.tubo(suave([b + V([s * .006, 0, .002]), b + V([s * .009, .004, -.012]), b + V([s * .012, .002, -.028])], 2), .002, "piel_h", 4) or borla(o, b + V([s * .012, .002, -.027]), .03, .0052, n=6) for s in (1, -1)]
    o.cil((0, 0, 0), .0044, .033, "oro", "x", 10); prisma(o, [(-.0035, -.004), (.0035, -.004), (.0075, -.02), (.0065, -.034), (.0015, -.034), (-.0045, -.016)], .026, "oro", .0012); [o.bulon((s * .008, .0072, -.026), (0, 1, .2), "romano", .0028, .0018) for s in (1, -1)]


# -- Sacre ----------------------------------------------------------------------------------------------------------
CASCO = [(-.205, 0, .008, .017, .013), (-.155, 0, .003, .034, .026), (-.085, 0, -.005, .05, .042), (-.01, 0, -.009, .058, .052), (.055, 0, -.005, .054, .049), (.1, 0, .005, .042, .04), (.135, 0, .014, .031, .031)]
LARGUERO = [(0, 0, 0), (.08, .028, .012), (.165, .05, .023), (.235, .054, .03), (.33, .03, .037), (.43, -.014, .042)]       # borde de ataque del ala derecha: codo adelante, punta atrás
DUCTO = (.122, -.03, .015)                                                    # el ventilador, embutido detrás del larguero


def dron(T):
    o = T.en("dron", "cuerpo"); piel(o, CASCO, "oscuro", 14, 2.3, "y"); K = lambda *y: [(t, *(float(np.interp(t, [c[0] for c in CASCO], [c[k] for c in CASCO])) for k in range(1, 5))) for t in y]; F = lambda y, g, d: V(en_piel(CASCO, y, g, d, 2.3))
    def teja(a, b, d, g0, g1, m, n=7): cascara(o, [(t, x, z, r + e, h + e) for (t, x, z, r, h), e in zip(K(a, (a + b) / 2, b), (d + .004, d, d - .004))], m, g0, g1, .004, n, 2.3, "y", .002)
    for i, (a, b, d) in enumerate(((-.19, -.105, .003), (-.125, -.04, .006), (-.06, .03, .008), (.012, .085, .008), (.068, .125, .006))): teja(a, b, d, 14, 166, "pluma2" if i % 2 else "pluma", 5)            # lomo
    for a, b, d in ((-.18, -.11, .003), (-.13, -.05, .006), (-.07, .02, .008), (.0, .075, .008), (.056, .122, .007)): teja(a, b, d, 192, 348, "clara", 5)            # pechera clara
    for y, g0, n in ((-.128, 0, 3), (-.1, 1, 4), (-.068, 0, 5), (-.036, 1, 4), (-.002, 0, 5)):                                                                                            # las gotas pardas del sacre
        for i in range(n): g = 270 + (i - (n - 1) / 2) * 27; e = .0106 + .0014 * (y > -.05); cara(o, [F(y + a, g + b, e + (.0014 if a < 0 else 0)) for a, b in ((.0125, 0), (-.004, 5.5), (-.0105, 0), (-.004, -5.5))], (0, 0, -1), "parda")
    o.mover(mat(rot("x", -52), (0, .083, -.047))); torno(o, (0, 0, 0), [(.026, -.018), (.0275, .004), (.0245, .0085), (.0195, .0075)], "oro", "y", 18); torno(o, (0, 0, 0), [(.0197, .0072), (.012, .0112), (.0005, .013)], "fulgor", "y", 16); [o.bulon((math.cos(a) * .0262, .005, math.sin(a) * .0262), (math.cos(a) * .5, 1, math.sin(a) * .5), "romano", .003, .0026) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; o.volver()
    # hombros y escapulares
    for s in (1, -1):
        o.torno((s * .049, .04, .022), [(.022, -s * .012), (.024, -s * .006), (.024, s * .006), (.0125, s * .0105)][::s], "oro", "x", 12, tapas=False); o.cil((s * .06, .04, .022), .0125, .012, "acero", "x", 10)
        for i in range(3): remera(o, (s * (.045 - .004 * i), .056 - .034 * i, .044 - .003 * i), (s * .3, -1, -.12), (s * .5, 0, 1), .1 - .012 * i, .0175, "pluma2", "oro", curva=.02, chica=True)
    [remera(o, (c * .033, .13, .014 + k * .033), (c * .56, -1, k * (.56 if k < .3 else .24) - .04), (c, .5, k), .05, .0148, "clara" if k < .3 else "pluma", None, .1, raiz=.62, e=.004, chica=True) for c, k in ((math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 11)[:-1])]
    cabeza(o)
    # cola larga, apenas abierta, con las barras
    for i in range(9):
        g = 7.2 * (i - 4); a = math.radians(g); p = V([math.sin(a) * .02, -.18, .008 + .002 * (i % 2) - abs(i - 4) * .0009]); d = V([math.sin(a), -math.cos(a), -.03]); L = .225 - .0016 * abs(g); remera(o, p, d, (0, 0, 1), L, .0178, "pluma", "clara", curva=.03, corte=.8, recta=True); t = V([math.cos(a), math.sin(a), 0])
        for u in (.4, .6): c = p + d * L * u + V([0, 0, .03 * L * u * u]); w = .0172 * (.35 + .65 * u / .8); [cara(o, [c + t * x + d * y + V([0, 0, s * .0026 * (1.2 - u)]) for x, y in ((-w, 0), (w, 0), (w, .013), (-w, .013))], (0, 0, s), "parda") for s in (1, -1)]
    prisma(o, [(-.172, -.006), (-.172, .022), (-.196, .021), (-.206, .009), (-.196, -.004)], .042, "oro", .004)
    # patas recogidas, pihuelas de cuero y el cascabel
    for s in (1, -1):
        p = V([s * .028, -.14, -.052]); o.tubo([(s * .027, -.07, -.045), (s * .029, -.105, -.063), p], .007, "oro", 7); tor(o, p + V([0, .018, -.006]), .0088, .0028, "piel_h", "y", 8, 3)
        for x, y in ((-.013, -.034), (.0, -.041), (.013, -.034)): a = p + V([x, y, -.006]); o.tubo([p, a], .0046, "limado", 5); cerrar(o, [a + V(q) for q in ((-.004, 0, .003), (.004, 0, .003), (0, 0, -.005), (0, -.021, -.015))], [(0, 1, 2), (0, 1, 3), (1, 2, 3), (2, 0, 3)], "negro")
        k = p + V([s * .002, .012, -.014]); lienzo(o, lambda u, v, d, s=s, k=k: k + V([(u - .5) * .007 + s * .012 * v, -.105 * v, -.012 * math.sin(v * 3) - .012 * v - d]), "piel_h", 1, 5, .0016)
        c = p + V([s * .0065, .014, -.0165]); o.torno(c, [(.0005, -.0068), (.0058, -.0042), (.0072, 0), (.0058, .0042), (.0005, .0068)], "oro", "z", 7, tapas=False)
    a = T.en("dron", "ala"); a.mover(mat(np.eye(3) * .96)); ala(a); a.volver()


def cabeza(o):
    """Cabeza clara con el capirote pardo, el bigote bajo el ojo, la ceja y el pico corto y ganchudo."""
    o.mover(mat(rot("x", -6), (0, .122, .02))); C = [(-.004, 0, 0, .027, .028), (.026, 0, .008, .0295, .0295), (.05, 0, .013, .0325, .031), (.07, 0, .0115, .0285, .0265), (.084, 0, .007, .0195, .0195), (.09, 0, .005, .015, .0155)]; piel(o, C, "clara", 12, 2.4, "y")
    cascara(o, [(-.002, 0, .003, .0275, .028), (.03, 0, .011, .0305, .0305), (.056, 0, .014, .0325, .0315), (.078, 0, .0115, .0245, .0245)], "pluma2", 32, 148, .0036, 7, 2.4, "y", .0016)
    for s in (1, -1):
        E = V([s * .0262, .06, .0165]); n = V([s * .86, .5, .02]); n /= np.linalg.norm(n); u = np.cross((0, 0, 1.), n); u /= np.linalg.norm(u); w = np.cross(n, u); B = np.array([u, w, n]).T; o.mover(mat(B, E))          # ojo: z hacia afuera
        torno(o, (0, 0, 0), [(.0118, -.004), (.0118, .0028), (.0088, .0042)], "parda", "z", 12); o.torno((0, 0, 0), [(.009, .0036), (.0052, .0062), (.0005, .0066)], "iris", "z", 10, tapas=False); o.cil((0, 0, .0066), .0034, .0014, "negro", "z", 7); o.volver()
        prisma(o, [(.036, .0275), (.078, .0215), (.074, .0305), (.05, .036)], .0052, "parda", .0016, s * .0268)                                                                 # ceja
        q = [V([s * x, y, z]) for x, y, z in ((.0302, .066, .0065), (.0318, .052, .007), (.0296, .05, -.016), (.0262, .058, -.014))]; cara(o, q, (s, .2, 0), "parda")          # bigote
    piel(o, [(.084, 0, .0055, .0162, .0158), (.094, 0, .006, .0145, .0148)], "oro", 10, 2.3, "y"); piel(o, [(.09, 0, .0065, .0128, .0132), (.104, 0, .005, .0112, .0125), (.114, 0, -.0005, .0085, .0105), (.119, 0, -.009, .0055, .0075), (.1198, 0, -.0175, .002, .0024)], "pico", 10, 2.2, "y"); piel(o, [(.088, 0, -.0075, .0105, .005), (.108, 0, -.0095, .0062, .0038)], "pico", 8, 2.2, "y"); o.volver()


def ala(o):
    """Ala derecha: origen en el hombro. Larguero con codo, el ventilador embutido, coberteras y las primarias juntas en punta."""
    X = [p[0] for p in LARGUERO]; B = lambda x: V([x] + [np.interp(x, X, [p[k] for p in LARGUERO]) for k in (1, 2)]); up = lambda x: V([-.12 - .06 * x, 0, 1.]); D = V(DUCTO); R = .047
    o.torno((0, 0, 0), [(.011, -.004), (.021, .002), (.021, .024), (.017, .03)], "oro", "x", 14); o.torno((0, 0, 0), [(.0218, .01), (.0218, .016)], "indigo", "x", 14, tapas=False)
    for a, b, r0, r1 in ((.026, .16, .0158, .015), (.168, .3, .0148, .0122), (.308, .415, .0116, .0075)): S = [(x, B(x)[1], B(x)[2], r0 + (r1 - r0) * t, (r0 + (r1 - r0) * t) * .72) for t, x in zip((0, .5, 1), np.linspace(a, b, 3))]; piel(o, S, "pluma", 10, 2.6, "x")
    for x in (.164, .304, .416): c = B(x); r = .0176 - .018 * x; piel(o, [(x - .0065, c[1], c[2], r, r * .8), (x + .0065, c[1], c[2], r, r * .8)], "oro", 10, 2.8, "x")
    # el ventilador: aro de oro, cubo y siete palas; dos chapas lo unen al larguero
    o.mover(mat(rot("y", -7), D)); o.torno((0, 0, 0), [(R - .004, -.009), (R + .002, -.0125), (R + .0075, -.005), (R + .0075, .006), (R + .002, .0125), (R - .004, .009)], "oro", "z", 18, cerrado=True); o.torno((0, 0, 0), [(.0005, -.0095), (.0095, -.006), (.011, 0), (.0095, .006), (.0005, .011)], "oscuro", "z", 10, tapas=False)
    for i in range(7):
        a = 2 * math.pi * i / 7; u, t = V([math.cos(a), math.sin(a), 0]), V([-math.sin(a), math.cos(a), 0]); q = lambda r, w, k: [u * r + t * w * c + V([0, 0, k * c + e * .0009]) for c, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; cerrar(o, q(.008, .0048, -.0052) + q(R - .0035, .0125, -.0046), [(0, 1, 5), (0, 5, 4), (1, 2, 6, 5), (2, 3, 6), (3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)], "parda")
    o.volver()
    for z, s in ((.0085, 1), (-.0085, -1)): P = [(.07, .012), (.085, -.004), (.098, .008), (.122, .0155), (.146, .008), (.168, -.004), (.178, .04), (.122, .044), (.08, .032)]; o.malla([V([x, y, np.interp(x, X, [p[2] for p in LARGUERO]) + z + .002 * s]) for x, y in P][::s], [tuple(range(9))], "pluma2" if s > 0 else "clara")
    h = lambda x, y, z: V([x, y, np.interp(x, X, [p[2] for p in LARGUERO]) + z]); [cara(o, [h(*a, -.0105), h(*b, -.0105), h(*b, .0105), h(*a, .0105)], (n, 0, 0), "pluma2") for a, b, n in (((.168, -.004), (.178, .04), 1), ((.07, .012), (.08, .032), -1))]
    dentro = lambda x: abs(x - D[0]) < R + .004; pie = lambda x: V([x, D[1] - math.sqrt(max(0, (R + .006) ** 2 - (x - D[0]) ** 2)) + .012, D[2]])
    for i in range(10): t = i / 9; x = .016 + .262 * t; a = math.radians(2 + 12 * t); p = pie(x) if dentro(x) else B(x) + V([0, -.008, 0]); p = p + V([(B(x)[1] - .008 - p[1]) * math.tan(a), 0, 0]); L = p[1] + .176 + .01 * math.sin(t * 4) + .004 * (i % 2); remera(o, p + V([0, 0, .001 + .0012 * (i % 2)]), (math.sin(a), -math.cos(a), -.05), up(x), L, .0215, "pluma", "oro", curva=.05, corte=.84, raiz=.85, recta=True)          # secundarias
    for i in range(9): t = i / 8; x = .275 + .15 * t; a = math.radians(17 + 50 * t); remera(o, B(x) + V([0, -.004, .0012 * (i % 2)]), (math.sin(a), -math.cos(a), .03 + .05 * t), up(x), (.214, .216, .222, .232, .248, .268, .288, .3, .29)[i], .0165 - .002 * t, "pluma", "parda", curva=.07, corte=.68, raiz=.62, cana="oro")      # primarias
    for i in range(7): t = i / 6; x = .2 + .205 * t; a = math.radians(9 + 42 * t); remera(o, B(x) + V([0, -.004, .0068 - .002 * t]), (math.sin(a), -math.cos(a), -.045), up(x), .108 - .02 * t, .0195, "pluma2", "oro", curva=.05, corte=.82, recta=True)          # coberteras
    for i in range(6): t = i / 5; x = .072 + .1 * t; remera(o, pie(x) + V([0, .004, .009]), (.03 + .1 * t, -1, -.06), up(x), .062, .0145, "pluma2", "oro", curva=.04, chica=True)
    for i in range(8): t = (i + .5) / 8; x = .19 + .21 * t; a = math.radians(8 + 34 * t); remera(o, B(x) + V([0, .002, .0105 - .0045 * t]), (math.sin(a), -math.cos(a), -.05), up(x), .056, .0185, "pluma", None, curva=.05, chica=True)
    for i in range(9):                                                        # por abajo, claras y con su gota parda
        t = i / 8; x = .03 + .355 * t; a = math.radians(5 + 34 * t * t); f = dentro(x); p = (pie(x) if f else B(x)) + V([0, -.002, -.0072 + .002 * t]); d = V([math.sin(a), -math.cos(a), -.01]); L = .07 if f else .09; remera(o, p, d, up(x), L, .0225, "clara", None, curva=.03, chica=True); k = V([d[1], -d[0], 0]); c = p + d * L * .66 + V([0, 0, -.0026]); cara(o, [c + d * u + k * w for u, w in ((-.02, 0), (.006, .006), (.013, 0), (.006, -.006))], (0, 0, -1), "parda")


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
