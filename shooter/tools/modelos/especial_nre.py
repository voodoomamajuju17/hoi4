"""Arma especial y dron del NRE: la Fulminata y el Umbo.

La Fulminata es una lanza corta y pesada que tira rayos: asta de mármol en bandas de lorica, tres bobinas de cobre a la vista, un
capitel del que salen los dos dientes de hierro (el corte entre ellos dibuja el rayo) y, atrás, la caja de bronce con el rayo de
Júpiter que alimenta todo por un cable grueso. El Umbo es un scutum de un metro que vuela parado: laca y oro de frente, lata de atrás.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cerrar
from armas import prisma, guardamonte, gatillo, en_piel
from armas_nre import MATS as M0
from nre_legionarios import aguila
from especial_efe import DOS, pintada, afuera, giro, tejer, manga, rama, normal, lamina, cresta, tira, contorno, gota, laurel, aro, Eje

MATS = {k: dict(M0[k]) for k in ("marfil", "marfil2", "laca", "oro", "grafito", "goma", "acero", "vidrio", "luz", "brasa", "insignia", "crin", "negro")}
MATS["laca"].update(ba=0.); MATS["crin"].update(c=(140, 20, 32), c2=(98, 13, 24), cm=.5, fi=(176, 52, 56)); MATS["oro"].update(c=(150, 106, 52), g=.35, fi=(204, 160, 92)); MATS["insignia"].update(c=(196, 146, 70), g=.2, fi=(226, 182, 110))
MATS.update(
    marmol=dict(c=(214, 207, 194), c2=(178, 171, 163), cm=.8, cu=.5, cb=.5, r=.3, me=0., g=.35, s=.75, ba=0., fi=(168, 150, 118)),       # mármol; las vetas van modeladas
    veta=dict(c=(134, 124, 119), c2=(168, 148, 120), cm=1.4, cu=.5, cb=.4, r=.34, me=0., g=0., s=.3, ba=0.),
    hierro=dict(c=(82, 80, 82), c2=(66, 64, 67), cm=1.4, cu=.5, cb=.6, r=.38, me=.8, g=.4, s=.7, ba=0., fi=(160, 156, 152)),
    cobre=dict(c=(158, 84, 46), c2=(120, 60, 36), cm=1.2, cu=.5, cb=.4, r=.36, me=.8, g=.6, s=1.1, ba=0., fi=(232, 158, 104)),
    cobre2=dict(c=(104, 50, 30), c2=(80, 38, 26), cm=1.2, cu=.5, cb=.4, r=.42, me=.75, g=.4, s=1.1, ba=0., fi=(196, 124, 80)),
    esmalte=dict(c=(116, 18, 28), c2=(92, 14, 23), cm=.35, cu=.5, cb=.5, r=.34, me=.05, g=.5, s=.75, ba=0., fi=(176, 116, 86)),       # la cara del escudo, sin juntas de panel
    aguila=dict(c=(198, 142, 58), c2=(176, 120, 46), cm=1.2, cu=.5, cb=.5, r=.34, me=.55, g=0., s=.6, ba=0.),                          # el oro de la mira: sin desgaste, que en las puntas la dejaba color hueso
    crin2=dict(c=(92, 11, 22), c2=(66, 8, 17), cm=.6, cu=.5, cb=.4, r=.8, me=0., g=.2, s=.9, ba=0., fi=(140, 34, 42)),
    cuero=dict(c=(112, 24, 30), c2=(82, 18, 24), cm=1.3, cu=.5, cb=.25, r=.6, me=0., g=.5, s=1., ba=0., fi=(178, 84, 70)),             # cuero carmesí
    lata=dict(c=(124, 118, 108), c2=(98, 92, 84), cm=.8, cu=.5, cb=.3, r=.5, me=.6, g=.5, s=1.2, ba=0., ox=.1, pan=5., pl=.3, fi=(186, 178, 164)),
)


# -- formas ------------------------------------------------------------------------------------------------
def cinta(o, f, pts, w, h, m, lados=(1,), c=None):
    """Listón en relieve sobre la superficie f: medio ancho w (lista, se afina) y lomo de alto h."""
    P = V([f(a, b) for a, b in pts], float); k = len(P); W = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(w)), w); X = []
    for i, (a, b) in enumerate(pts): n = normal(f, a, b, c); d = P[min(i + 1, k - 1)] - P[max(i - 1, 0)]; s = np.cross(d, n); s /= np.linalg.norm(s); X += [P[i] - s * W[i] + n * .0002, P[i] + n * h * min(1., W[i] / max(w) + .25), P[i] + s * W[i] + n * .0002]
    X = V(X); F = [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for i in range(k - 1) for j in (0, 1)]; t = min(int(np.argmax(W)), k - 2); q = F[2 * t]; F = [z[::-1] for z in F] if np.cross(X[q[2]] - X[q[0]], X[q[3]] - X[q[1]]) @ normal(f, *pts[t], c) < 0 else F
    for s in lados: o.malla(X * V([s, 1, 1]), F if s > 0 else [z[::-1] for z in F], m)


def veta(o, f, pts, w, lados=(1,), c=None):
    """Veta del mármol: un hilo chato al ras de la piedra."""
    P = V([f(a, b) for a, b in pts], float); k = len(P); X = []
    for i, (a, b) in enumerate(pts): n = normal(f, a, b, c); d = P[min(i + 1, k - 1)] - P[max(i - 1, 0)]; s = np.cross(d, n); s /= np.linalg.norm(s); g = w * (.35 + .9 * abs(math.sin(2.3 * i + 7 * a))) * (.3 if i in (0, k - 1) else 1); X += [P[i] - s * g + n * .0004, P[i] + s * g + n * .0004]
    X = V(X); F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k - 1)]; q = F[0]; F = [z[::-1] for z in F] if np.cross(X[q[1]] - X[q[0]], X[q[3]] - X[q[0]]) @ normal(f, *pts[0], c) < 0 else F
    for s in lados: o.malla(X * V([s, 1, 1]), F if s > 0 else [z[::-1] for z in F], "veta")


def rayo(o, f, x, y, R, m="insignia", c=None, h=.05, lados=(1,), nudo=True, curvo=0):
    """El rayo de Júpiter: haz al centro, dardos derechos y quebrados, y las alas. f recibe metros sobre la superficie."""
    g = lambda P: [(x + a * R, y + b * R) for a, b in P]; L = lambda P, w: cinta(o, f, g(P), [k * R for k in w], h * R, m, lados, c)
    for t in DOS:
        L([(0, t * .26), (0, t * .8), (0, t * .8), (0, t * 1.08)], (.045, .035, .1, .0))
        for s in DOS:
            L([(s * .1, t * .24), (s * .36, t * .4), (s * .24, t * .53), (s * .5, t * .72), (s * .5, t * .72), (s * .7, t * .92)], (.055, .06, .05, .04, .1, .0))
    for s in DOS:
        for P, w in (([(.12, .07), (.5, .2), (.98, .36)], (.05, .085, .0)), ([(.12, .0), (.5, .03), (.9, .13)], (.05, .08, .0)), ([(.12, -.07), (.42, -.13), (.76, -.1)], (.05, .07, .0))): L([(s * a, b) for a, b in (P if not curvo else [P[0], P[1], tuple((V(P[1]) + V(P[2])) / 2), P[2]])], w if not curvo else (w[0], w[1], w[1] * .62, 0.))
    if nudo: [gota(o, f, x, y + t * R, a * R, .1 * R, m, c, h * R * 1.3, 8) for t, a in ((0, .15), (.19, .11), (-.19, .11))]


def diente(o, xo, xm, xi, ys, z, h, hi):
    """Media punta de lanza: filo afuera, lomo y la cara del corte encendida."""
    n = len(ys); X = [p for a, b, c, y, k, q in zip(xo, xm, xi, ys, h, hi) for p in ((a, y, z), (b, y, z + k), (c, y, z + q), (c, y, z - q), (b, y, z - k))]
    pintada(o, X, afuera(X, [(i * 5 + j, i * 5 + (j + 1) % 5, i * 5 + 5 + (j + 1) % 5, i * 5 + 5 + j) for i in range(n - 1) for j in range(5)] + [tuple(range(4, -1, -1)), tuple(n * 5 - 5 + j for j in range(5))]), ["brasa" if j == 2 else "hierro" for i in range(n - 1) for j in range(5)] + ["hierro"] * 2)


def penacho(o, y0, y1, z0, z1, n=38):
    """Cresta de casco puesta al revés: una masa oscura de crin y, encima, mechones finos de largo y caída desparejos, barridos hacia atrás y abiertos en la punta."""
    prisma(o, [(y0 - .012, z0 + .0035), (y1 + .012, z1 + .0035), (y1 + .012, z1 - .004), (y0 - .012, z0 - .004)], .0145, "oro", .0015); az = np.random.default_rng(21)
    base = lambda t: V([y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - .003]); largo = lambda t: .074 * math.sin(math.pi * (.2 + .62 * t)); atras = lambda t: .05 * (.5 + .55 * (1 - t))
    prisma(o, [base(0), base(1)] + [base(t) - V([atras(t) * .62, largo(t) * (.84 if i % 2 else .7)]) for i, t in enumerate(np.linspace(1, 0, 10))], .0085, "crin2", .0022)
    for i in range(n):
        t = min(1., max(0., (i + .5) / n + az.uniform(-.012, .012))); s = (-1, 1, 0)[i % 3]; b = base(t); L = largo(t) * az.uniform(.84, 1.13); l = atras(t) * az.uniform(.6, 1.3); w = az.uniform(-.004, .004); X = []; g = .0046 * az.uniform(.8, 1.2); d = -1 if s < 0 else 1
        for k, q in ((0, .8), (.45, 1.), (.8, .66)): x = s * (.0028 + .0072 * k) + w * k * k; X += [(x - d * g * q * .55, b[0] - l * k ** 1.5 + g * q, b[1] - L * k), (x - d * g * q * .55, b[0] - l * k ** 1.5 - g * q, b[1] - L * k), (x + d * g * q * .75, b[0] - l * k ** 1.5, b[1] - L * k)]
        X.append((s * .0105 + w, b[0] - l, b[1] - L)); F = [(r * 3 + j, r * 3 + (j + 1) % 3, r * 3 + 3 + (j + 1) % 3, r * 3 + 3 + j) for r in range(2) for j in range(3)] + [(6, 7, 9), (7, 8, 9), (8, 6, 9), (2, 1, 0)]; o.malla(X, afuera(X, F), "crin" if i % 4 else "crin2")


# -- Fulminata ---------------------------------------------------------------------------------------------
def mira(o, y, z, R):
    """El águila de oro: las alas en alto encuadran la mira y la cabeza queda debajo de la línea."""
    A = [(0, -.8), (.17, -.86), (.13, -.5), (.24, -.3), (.42, -.34), (.4, -.14), (.64, -.1), (.63, .12), (.88, .24), (.86, .52), (1.08, .78), (1.02, 1.28), (.76, .98), (.56, .56), (.32, .4), (.2, .42), (.15, .62), (.0, .7)]; k = len(A); K = k + 4
    f = [(0, 1, 2), (k, 0, 2), (k, 2, 3), (k + 1, k, 3), (k + 1, 3, 5), (3, 4, 5), (k + 1, 5, 7), (5, 6, 7), (k + 1, 7, 9), (7, 8, 9), (k + 1, 9, 13), (9, 10, 11), (9, 11, 12), (9, 12, 13), (k + 1, 13, 14), (k + 2, k + 1, 14), (k + 2, 14, 15), (k + 2, 15, 16), (k + 3, k + 2, 16), (k + 3, 16, 17)]
    for s in DOS:               # cada mitad es maciza: canto de casi tres milímetros en todo el contorno
        X = [(s * a * R, y + d * .0014, z + b * R) if i < k else (0, y + d * (.0014 + a * R), z + b * R) for d in DOS for i, (a, b) in enumerate(A + [(.1, -.7), (.26, -.15), (.24, .3), (.13, .62)])]; F = f + [tuple(i + K for i in q[::-1]) for q in f] + [(i, i + K, i + 1 + K, i + 1)[::-1] for i in range(k - 1)]; o.malla(X, afuera(X, F), "aguila")
    for s in DOS: o.tubo([(s * .16 * R, y, z - .78 * R), (s * .2 * R, y, z - 1.12 * R)], .0019, "aguila", 4)


def puno(o):
    """La empuñadura de siempre (medidas de armas.empunadura) forrada en cuero carmesí, con el cordón cruzado y pomo de oro."""
    L, w = .108, .031; S = [(-L, 0, .002, w * .52, .0275), (-L * .7, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245), (.012, 0, .001, w * .42, .024)]
    o.mover(mat(rot("x", -math.degrees(.38)), (0, -.015, .035))); piel(o, S, "cuero", 14, 2.6); f = lambda a, z: (lambda p: (p[0], p[2], p[1]))(en_piel(S, z, a, 0, 2.6)); c = (0, 0, -.05)
    for i in range(4): z = -.012 - i * .023; [cresta(o, f, tira((a, z), (b, z - .021), 5), .0019, "cuero", DOS, c) for a, b in ((-62, 74), (74, -62))]
    cresta(o, f, tira((-90, .008), (-90, -.1), 3), .0042, "laca", (1,), c); [cresta(o, f, tira((90 - 36, -.024 - i * .0145), (90 + 36, -.024 - i * .0145), 3), .0026, "cuero", (1,), c) for i in range(5)]
    piel(o, [(-L - .008, 0, .002, w * .48, .026), (-L - .003, 0, .002, w * .6, .031), (-L + .004, 0, .002, w * .58, .0305)], "oro", 12, 2.8); piel(o, [(.004, 0, .001, w * .5, .0262), (.011, 0, .001, w * .5, .0262)], "oro", 12, 2.6); o.volver()


def arma(T):
    o = T.en("arma", "cuerpo"); eje = (0, .02, .072)
    CU = [(-.09, 0, .07, .0195, .0215), (-.06, 0, .07, .0235, .0262), (.0, 0, .0705, .0262, .0294), (.06, 0, .072, .0268, .0298), (.105, 0, .0738, .0258, .0276), (.146, 0, .075, .0235, .0245)]; piel(o, CU, "laca", 14, 2.4, "y")
    # lorica: una sola piel de bandas de mármol; cada una pisa a la de adelante y se ve el canto de oro desde atrás
    B = [-.088, -.044, .0, .046, .09, .1405]; U = [-1.] + [-1 + .2 * i for i in range(11)] + [1.]; off = [(0, .0034, "oro"), (.0002, .0083, "oro"), (.0036, .0083, "oro"), (.0044, .0062, "marmol")]; Q = [(B[0], -.002, "oro")] + [(y + a, b, m) for y in B[:-1] for a, b, m in off] + [(B[-1], .0022, "marmol"), (B[-1], -.002, "marmol")]; k = len(U)
    ang = lambda u, y: 90 + u * (122 - 12 * (y < -.046)); X = [en_piel(CU, y, ang(u, y), -.002 if i in (0, k - 1) else d, 2.4) for y, d, _ in Q for i, u in enumerate(U)]; q = (0, 1, k + 1, k); n0 = np.cross(V(X[k + 6]) - V(X[6]), V(X[k + 7]) - V(X[6])); r = 1 if n0[1] < 0 else -1
    pintada(o, X, [(j * k + i, j * k + k + i, j * k + k + i + 1, j * k + i + 1)[::r] for j in range(len(Q) - 1) for i in range(k - 1)], [Q[j][2] for j in range(len(Q) - 1) for i in range(k - 1)])
    for i, y0 in enumerate(B[:-1]):
        L = B[i + 1] - y0; f = lambda u, v, y0=y0, L=L: en_piel(CU, y0 + .0044 + (L - .0044) * v, ang(u, y0), .0062 - .004 * v * (L - .0044) / L, 2.4)
        for u in (-.62, -.3, .3, .62): o.bulon(V(f(u, .3)), normal(f, u, .3, eje), "oro", .0032, .0022)
        for j, (a, b, w) in enumerate(((-.9, -.42, .0011), (-.5, -.1, .0008), (.05, .5, .0011), (.4, .93, .0008))):
            q = .7 * i + 1.9 * j; veta(o, f, [(a + (b - a) * t, .16 + .74 * (t if (i + j) % 2 else 1 - t) + .13 * math.sin(9 * t + q)) for t in np.linspace(0, 1, 7)], w, c=eje)
            if j % 2 == i % 2: m = (a + b) / 2; veta(o, f, [(m, .5 + .1 * math.sin(4.5 + q)), (m + .06, .66), (m + .05, .82), (m + .12, .96)], .0007, c=eje)
    for y, r, L in ((-.093, .0232, .013), (.141, .0282, .012)): aro(o, y, .07 if y < 0 else .075, r, L, .004, "oro", 16)
    # lomo de laca con tres celdas: avisan cuánta carga hay
    prisma(o, [(-.076, .096), (.082, .101), (.078, .1085), (-.068, .1045)], .0165, "laca", .002); [o.caja((0, y, z), (.0098, .019, .0044), "brasa", b=.0012) for y, z in ((-.05, .1062), (-.022, .107), (.006, .1078))]; [o.caja((0, y, z), (.0145, .0042, .0044), "oro", b=.001) for y, z in ((-.064, .1052), (-.036, .1064), (-.008, .107), (.02, .1078))]
    # el águila que hace de mira, en su peana
    prisma(o, [(.05, .1015), (.084, .1035), (.08, .1125), (.055, .1115)], .021, "oro", .002); mira(o, .067, .1315, .0218); [laurel(o, lambda a, b, s=s: (s * (.0106), .067 + a, .1075 + b), 0, 0, .0034, "insignia", (1,), (0, .067, .107), 4, .0004) for s in DOS]
    # vientre, gatillo y empuñadura
    prisma(o, [(-.058, .06), (.062, .06), (.062, .044), (.04, .037), (-.004, .034), (-.036, .036), (-.054, .046)], .0265, "grafito", .003); prisma(o, [(-.05, .0415), (.05, .0438), (.05, .0478), (-.05, .0458)], .0285, "oro", .0008)
    guardamonte(o, -.012, .03, .034, .008, "oro"); o.mover(mat(None, (0, .0055, .0455))); gatillo(o, "oro"); o.volver(); puno(o)
    # medallón de la legión en el costado
    for s in DOS: p = V(en_piel(CU, .023, 0 if s > 0 else 180, .0052, 2.4)); o.torno(p, [(.0135, 0), (.0135, .0022), (.0115, .0034), (.0105, .0022), (.0004, .0022)] if s > 0 else [(.0004, -.0022), (.0105, -.0022), (.0115, -.0034), (.0135, -.0022), (.0135, 0)], "oro", "x", 14, tapas=False); aguila(o, p + V([s * .0023, 0, .0005]), (0, s, 0), (0, 0, 1), .0098, "insignia", .0012)
    # asta de atrás: columna estriada
    col = lambda y, r, z: [(r * k * math.cos(a), y, z + r * k * math.sin(a)) for a, k in ((2 * math.pi * i / 24, 1. if i % 3 else .84) for i in range(24))]; tejer(o, [col(-.248, .0158, .067), col(-.165, .0168, .0685), col(-.095, .0172, .07)], "marmol")
    for y, r, L in ((-.104, .0205, .009), (-.236, .0195, .012)): aro(o, y, .069 if y > -.2 else .067, r, L, .004, "oro", 14)
    # caja de bronce con el rayo, que cuelga del asta como contrapeso
    y, z = -.2, .012; R = [(-.0178, .034, .0235), (-.0192, .0355, .025), (-.0194, .0385, .0285), (-.0172, .041, .031), (.0172, .041, .031), (.0194, .0385, .0285), (.0192, .0355, .025), (.0178, .034, .0235)]; X = [(x, y + a * p, z + b * q) for x, a, b in R for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    pintada(o, X, afuera(X, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(7) for i in range(4)] + [(3, 2, 1, 0), (28, 29, 30, 31)]), ["oro"] * 28 + ["laca"] * 2)
    [o.caja((0, y + q * .0405, z), (.0425, .008, .068), "oro", b=.0022) for q in DOS]; o.caja((0, y, z - .0325), (.03, .072, .006), "grafito", b=.002); [o.cil((0, y + q * .024, z + .0365), .0115, .012, "oro", "z", 10) for q in DOS]
    for s in DOS: f = lambda a, b, s=s: (s * .0179, y + s * a, z + b); rayo(o, f, 0, 0, .0225, "insignia", (0, y, z), .07)
    # cantonera
    piel(o, [(-.2745, 0, .034, .0125, .049), (-.2695, 0, .034, .0148, .053), (-.257, 0, .034, .0145, .052)], "goma", 16, 3.4, "y"); piel(o, [(-.2585, 0, .034, .0152, .0535), (-.2475, 0, .035, .0148, .052)], "oro", 16, 3.4, "y"); [o.caja((0, -.2735, .008 + i * .0175), (.021, .003, .007), "goma") for i in range(4)]
    prisma(o, [(-.25, -.012), (-.225, -.006), (-.225, .03), (-.25, .05)], .017, "oro", .002)
    # cable grueso de la caja al asta, por la izquierda
    C = [(-.006, -.163, .018), (-.01, -.14, .018), (-.025, -.114, .031), (-.036, -.098, .051), (-.0345, -.078, .066), (-.0235, -.058, .071)]; e = Eje(C); rama(o, C, [.0078, .0078], "goma", 8, 10); [manga(o, e, [(t - .03, .0082), (t - .022, .0102), (t + .022, .0102), (t + .03, .0082)], "oro", 8) for t in (.05, .35, .65, .95)]
    # funda de cuero con el cordón cruzado: acá cierra la mano izquierda
    FU = [(.144, 0, .075, .0236, .0236), (.2, 0, .075, .0228, .0228), (.265, 0, .075, .0236, .0236), (.33, 0, .075, .0228, .0228), (.388, 0, .075, .0236, .0236)]; piel(o, FU, "cuero", 16, 2., "y"); g = lambda a, y: en_piel(FU, y, a, 0., 2.)
    for s in DOS: cresta(o, g, tira((90, .152), (90 + s * 360 * 2, .38), 22), .0021, "cuero", (1,), (0, .26, .075))
    # basa ática, bobinas sobre su vástago y jaula de varillas
    yb = .388; o.torno((0, yb, .075), [(.0235, -.003), (.0318, .0), (.034, .0045), (.0318, .009), (.027, .011), (.027, .0145), (.0352, .018), (.0368, .0215), (.0352, .025), (.02, .026)], "marmol", "y", 14, tapas=False); [aro(o, yb + d, .075, r, .0042, .0026, "oro", 14) for d, r in ((.0128, .0292), (-.0008, .0284))]
    P, M = [(.02, .414), (.0215, .4155), (.0215, .4205)], ["brasa", "brasa", "hierro"]          # el vástago, los anillos de luz y las tres bobinas son una sola piel, soldada a la basa y al capitel
    for i, y in enumerate((.441, .4905, .54)): P += [(.0165, y - .0134)] + [(.0335 + .0122 * math.cos(b), y + .0137 * math.sin(b)) for b in np.radians((-128, -64, 0, 64, 128))] + [(.0165, y + .0134)]; M += ["hierro", 0, 0, 0, 0, "hierro", "hierro"]; P += [(.0215, y + .0207), (.0215, y + .0288)] if i < 2 else [(.0215, .558), (.0215, .5645), (.0165, .566)]; M += ["brasa", "hierro"] if i < 2 else ["brasa", "brasa"]
    giro(o, (0, 0, .075), P, lambda k, i: M[k] or ("oro" if i % 7 == 0 else "cobre" if i % 7 % 2 else "cobre2"), "y", 28, 0)
    for a in (-28, 208): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); o.tubo([(.034 * c, .405, .075 + .034 * s), (.0482 * c, .43, .075 + .0482 * s), (.0482 * c, .553, .075 + .0482 * s), (.034 * c, .578, .075 + .034 * s)], .0032, "oro", 5)
    # capitel con hojas de acanto y, encima, el guion
    yc = .566; o.torno((0, yc, .075), [(.0165, 0), (.0232, .001), (.0245, .0045), (.0215, .008), (.0215, .016), (.0245, .026), (.0318, .035), (.0345, .037), (.0345, .043), (.0315, .046), (.012, .047)], "marmol", "y", 14, tapas=False)
    for i in range(8):
        w = math.pi * i / 4; e1, e2 = V([math.cos(w), 0, math.sin(w)]), V([-math.sin(w), 0, math.cos(w)]); L = .031 if i % 2 else .025
        f = lambda u, v: V([0, yc + .006 + L * (v - .16 * v ** 4), .075]) + e1 * (.0228 + .0035 * v + .0125 * v ** 3 - .0015 * u * u) + e2 * (u * .0084 * (1 - .55 * v ** 2)); lamina(o, f, 2, 2, .0016, "insignia", c=(0, yc + .015, .075)); cresta(o, f, [(0, .05), (0, .5), (0, .95)], [.0012, .0007], "insignia", (1,), (0, yc + .015, .075))
    prisma(o, [(.596, .106), (.61, .106), (.606, .118), (.6, .118)], .008, "insignia", .001); cerrar(o, [(-.0011, .5995, .117), (.0011, .5995, .117), (.0011, .6065, .117), (-.0011, .6065, .117), (-.0034, .6015, .132), (.0034, .6015, .132), (.0034, .6045, .132), (-.0034, .6045, .132), (0, .603, .1485)], [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)], "insignia")
    # punta partida: el corte entre los dientes dibuja el rayo
    ys = [.606, .624, .643, .661, .679, .697, .715, .744]; c = [0, .006, -.0055, .0065, -.006, .0055, -.002, 0]; g = [.006, .0062, .0066, .007, .0074, .0078, .0086, .0118]; X = [.017, .0305, .0405, .0425, .0395, .0335, .0258, .0138]
    H = [.0105, .0125, .0125, .0118, .0105, .009, .007, .0016]; HI = [.0095, .0088, .0085, .008, .0072, .0062, .0048, .0012]
    for s in DOS: xi = [q + s * w for q, w in zip(c, g)]; diente(o, [s * q for q in X], [a + (s * b - a) * .42 for a, b in zip(xi, X)], xi, ys, .075, H, HI)
    o.torno((0, .611, .075), [(.0265, 0), (.0225, .007), (.0165, .0095), (.0005, .0095)], "oro", "y", 14, tapas=False)
    for s in DOS: o.cil((s * .0098, .7235, .075), .0026, .007, "insignia", "x", 7)
    penacho(o, .424, .578, .023, .031); prisma(o, [(.4, .046), (.413, .046), (.427, .021), (.413, .021)], .011, "oro", .0012); prisma(o, [(.571, .054), (.589, .05), (.589, .03), (.575, .029)], .011, "oro", .0012)


# -- Umbo --------------------------------------------------------------------------------------------------
def dron(T):
    o = T.en("dron", "cuerpo"); R = .415; K = 50.; y0 = .085; H = .98; c = (0, y0 - R, 0)
    E = lambda x, z, d=0.: ((R + d) * math.sin(x / R), y0 - R + (R + d) * math.cos(x / R), z)                     # metros sobre la cara curva
    S = R * math.radians(K); f = lambda u, v: E(u * S, (v - .5) * H * (1 - .035 * abs(u) ** 7), .0); dentro = lambda u, v: E(u * S, (v - .5) * H * (1 - .035 * abs(u) ** 7), -.0095); atras = (0, 3., 0)
    lamina(o, f, 12, 6, .009, lambda cara, j: "esmalte" if cara else "lata", c=c); P = contorno(12, 6); o.tubo([V(f(a, b)) - normal(f, a, b, c) * .0045 for a, b in P], .0125, "oro", 5); cinta(o, f, [(a * .9, .5 + (b - .5) * .935) for a, b in P], (.0042, .0042), .0024, "insignia", (1,), c)
    for a, b in ((-.9, .0325), (.9, .0325), (-.9, .9675), (.9, .9675), (0, .012), (0, .988)): o.bulon(f(a, b), normal(f, a, b, c), "oro", .013, .008)
    # el blasón: rayo de Júpiter alado, águila arriba y el número de la legión abajo
    rayo(o, lambda a, b: E(a, b, .0012), 0, 0, .295, "insignia", c, .022, nudo=False, curvo=1)
    def aguila_en(z, r, e):
        k = lambda q: np.array(E(q[0], q[2], q[1])); A = type("P", (), {"malla": lambda s, v, F, m: o.malla([k(q) for q in v], F, m)})(); aguila(A, (0, .0006, z), (-1, 0, 0), (0, 0, 1), r, "insignia", e)
    aguila_en(.395, .062, .008)
    lamina(o, lambda u, v: E(u * .078, -.425 + .058 * v, .0045), 4, 1, .004, "oro", c=c); L = lambda P: cinta(o, lambda a, b: E(a, b, .0045), P, (.0055, .0055), .0022, "laca", (1,), c); [L([(x - .0135 * t, -.413), (x + .0135 * t, -.379)]) for x in (.044,) for t in DOS]; [L([(x, -.413), (x, -.379)]) for x in (.006, -.026)]
    for s in DOS: cinta(o, E, [(s * .078, -.425), (s * .112, -.412), (s * .112, -.381), (s * .078, -.368)], (.0, .012, .012, .0), .004, "oro", (1,), c)
    # umbo: el brocal con sus clavos; la bola que mira es otra pieza
    cy = y0 - .012; giro(o, (0, cy, 0), [(.118, .004), (.116, .0165), (.106, .022), (.096, .0205), (.089, .0265), (.0795, .0265), (.0745, .013), (.054, .0145)], ["oro"] * 6 + ["negro"], "y", 24); [o.bulon((.1065 * math.cos(a), cy + .0205, .1065 * math.sin(a)), (0, 1, 0), "insignia", .0075, .006) for a in (math.pi * (i + .5) / 6 for i in range(12))]
    # boca de fuego bajo el umbo
    zb = -.142; o.torno((0, y0 - .02, zb), [(.026, .01), (.0255, .026), (.019, .031), (.0135, .032), (.0125, .058), (.0165, .06), (.0165, .07), (.0095, .071), (.0085, .05)], "grafito", "y", 12, tapas=False); o.cil((0, y0 + .032, zb), .0085, .002, "negro", "y", 8)
    # atrás, lata: nervaduras, remaches y un parche
    for z in (.36, .13, -.33): cresta(o, dentro, [(a, .5 + z / H) for a in np.linspace(-.9, .9, 7)], .0075, "lata", (1,), atras, .3)
    for s in DOS: cresta(o, dentro, [(s * .62, b) for b in (.05, .95)], .0075, "lata", (1,), atras, .3); [o.bulon(dentro(s * a, .5 + z / H), -normal(f, s * a, .5 + z / H, c), "acero", .006, .004) for a in (.3, .8) for z in (.43, .3, .2, -.2, -.42)]
    lamina(o, lambda u, v: E(-.2 + .055 * u + .012 * v, -.3 + .1 * v + .01 * u, -.012), 2, 1, .004, "marfil2", c=atras); [o.bulon(E(-.2 + a, -.25 + b, -.012), (.4, -1, 0), "acero", .0045, .003) for a, b in ((-.042, -.04), (.04, -.03), (-.034, .038), (.05, .045))]
    # espinazo: batería de marfil con celdas, abrazada al escudo
    yb = .028; piel(o, [(-.245, 0, yb + .012, .03, .026), (-.225, 0, yb, .046, .04), (-.12, 0, yb - .004, .052, .046), (.12, 0, yb - .004, .052, .046), (.225, 0, yb, .046, .04), (.245, 0, yb + .012, .03, .026)], "marfil", 14, 3.)
    for z in (-.18, -.075, .075, .18): piel(o, [(z - .011, 0, yb - .004, .0545, .0485), (z, 0, yb - .004, .0575, .0515), (z + .011, 0, yb - .004, .0545, .0485)], "oro", 12, 3.)
    for z in (-.128, .128): o.caja((0, yb - .0505, z), (.05, .006, .066), "grafito", b=.002); [o.caja((0, yb - .0535, z + d), (.036, .005, .011), "brasa", b=.0015) for d in (-.02, 0, .02)]
    # manija de cuero, la del escudo de verdad
    o.tubo([(-.079, .067, -.29), (-.072, .006, -.29), (.072, .006, -.29), (.079, .067, -.29)], .0085, "grafito", 6); [(o.mover(mat(rot("z", -math.degrees(s * .081 / R)), E(s * .081, -.29, -.0125))), o.caja((0, 0, 0), (.036, .006, .032), "lata"), o.volver()) for s in DOS]; piel(o, [(-.055, .005, -.29, .0125, .0125), (0, .005, -.29, .0145, .0145), (.055, .005, -.29, .0125, .0125)], "cuero", 10, 2., "x")
    # los dos aros de rotor, colgados de un travesaño
    X, Y, Z, r = .15, -.145, .02, .132; prisma(o, [(.0, .012), (-.05, .02), (-.118, .012), (-.118, .0), (-.05, -.018), (.0, -.022)], .062, "oro", .004)
    for s in DOS:
        o.torno((s * X, Y, Z), [(r, -.027), (r + .009, -.03), (r + .0145, -.01), (r + .013, .018), (r + .004, .029), (r - .003, .0)], "marfil2", "z", 20, cerrado=True); o.torno((s * X, Y, Z), [(r + .013, .016), (r + .0165, .021), (r + .007, .033), (r - .002, .028)], "oro", "z", 20, tapas=False)
        o.torno((s * X, Y, Z), [(.012, -.046), (.021, -.043), (.0235, -.036), (.0235, -.012), (.018, -.009), (.0005, -.009)], "grafito", "z", 14, tapas=True); o.torno((s * X, Y, Z), [(.0245, -.033), (.0258, -.029), (.0245, -.025)], "brasa", "z", 14, tapas=False)
        for i in range(3): a = 2 * math.pi * i / 3 + (math.pi / 2 if s > 0 else math.pi / 2) + .5 * s; d = V([math.cos(a), math.sin(a), 0]); q = V([-d[1], d[0], 0]); b = V([s * X, Y, Z - .022]); cerrar(o, [b + d * t + q * w + V([0, 0, h]) for t, k in ((.018, 1.), (r + .003, .62)) for w, h in ((-.0085 * k, 0), (0, .006), (.0085 * k, 0), (0, -.006))], [(0, 1, 2, 3), (4, 5, 6, 7)] + [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], "lata")
        # riostras a la chapa y los cables a la vista
        for z0, z1 in ((.0, .165), (.0, -.13)): o.tubo([(s * (X + .05), Y + r - .012, Z + z0), E(s * .225, z1, -.0215)], .0055, "lata", 5)
        rama(o, [(s * .045, .03, .16 * s), (s * .085, -.01, .135 * s), (s * .1, -.05, .07 * s), (s * .1, Y + r * .93, Z + .02 * s)], [.0065, .0055], "goma", 6, 6); o.caja((s * .1, Y + r + .004, Z + .002), (.03, .024, .05), "oro", b=.003)
    for s in DOS:               # faroles de posición en el canto: se ven de frente, de costado y de atrás
        o.mover(mat(rot("z", -s * K), E(s * S, .395, -.0045))); giro(o, (0, 0, 0), [(.0125, .0), (.0165, .008), (.0165, .016), (.0135, .019), (.0115, .0165), (.0004, .0165)] if s > 0 else [(.0004, -.0165), (.0115, -.0165), (.0135, -.019), (.0165, -.016), (.0165, -.008), (.0125, .0)], "oro oro grafito oro brasa".split()[::s], "x", 8); o.volver()
    # hélice de tres palas (gira en Z)
    o = T.en("dron", "helice"); o.torno((0, 0, 0), [(.019, -.008), (.0205, -.002), (.0195, .006), (.013, .013), (.0005, .0165)], "oro", "z", 12, tapas=True)
    for i in range(3):
        G = mat(rot("z", 120 * i))[:3, :3]; f = lambda u, v, G=G: tuple(G @ V([.012 + .115 * v, u * (.0135 + .02 * v * (1.25 - v)) + .006 * v * v, -u * (.0095 - .0065 * v)])); lamina(o, f, 2, 4, .0022, lambda cara, j: "laca" if j == 3 else "marfil", c=(0, 0, -1))
    # el ojo del umbo: bola de oro con el reflector (origen en su centro)
    o = T.en("dron", "ojo"); giro(o, (0, 0, 0), [(.04, -.05), (.058, -.032), (.0665, -.006), (.0655, .016), (.058, .034), (.0515, .0465), (.0455, .0475), (.044, .0385), (.03, .0455), (.0004, .0475)], ["oro"] * 7 + ["luz"] * 2, "y", 18, 0)
    for a in range(0, 180, 60): o.mover(mat(rot("y", a))); o.caja((0, .0475, 0), (.092, .004, .0046), "oro"); o.volver()
    o.torno((0, .046, 0), [(.0135, .001), (.0125, .0055), (.0005, .0065)], "oro", "y", 10, tapas=False)


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
