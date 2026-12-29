"""Arma especial y dron del ZJP: la Katana de Vibración y el Orizuru.

La katana es una hoja vieja rehecha en el astillero: acero naval azul oscuro con el temple a la vista y la soldadura que la unió a la
espiga nueva, guarda hecha con un engranaje de latón, puño encordado en seda roja y, de pomo, un motor con aletas y franja de peligro que
la hace vibrar a través de un oscilador abrochado al lomo. El Orizuru es una grulla de papel plegada en chapa, con el soplete por pico.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import tor
from armas import prisma
from armas_zjp import MATS as M0
from zjp_samurais import mon, cuerno
from especial_efe import DOS, pintada, afuera, giro, rama
from especial_nre import cinta

MATS = {k: dict(M0[k]) for k in ("indigo", "indigo2", "rojo", "hueso", "oro", "bronce", "grafito", "goma", "acero", "cordon", "cordon2", "vidrio", "luz", "brasa", "insignia", "sol", "negro")}
for k in ("indigo", "indigo2", "rojo", "hueso", "bronce", "goma"): MATS[k]["ba"] = 0.
MATS["luz"].update(c=(214, 20, 26)); MATS["brasa"].update(c=(240, 62, 44)); MATS["sol"].update(c=(158, 12, 20), r=.5, s=.35); MATS["sol2"] = dict(MATS["sol"], c=(104, 3, 9), r=.66)          # el de arriba del ala va más hondo: a pleno sol se lava
MATS.update(
    hoja=dict(c=(62, 82, 126), c2=(50, 67, 106), cm=.7, cu=.5, cb=.5, r=.26, me=.5, g=.45, s=.35, ba=0., fi=(138, 156, 192)),             # acero naval
    hoja2=dict(c=(38, 50, 80), c2=(31, 41, 67), cm=.6, cu=.5, cb=.4, r=.34, me=.45, g=.55, s=.5, ba=0., fi=(120, 136, 170)),
    temple=dict(c=(150, 160, 178), c2=(120, 131, 152), cm=1.5, cu=.5, cb=.6, r=.2, me=.8, g=.2, s=.2, ba=0., fi=(206, 214, 226)),
    chapa=dict(c=(52, 68, 110), c2=(43, 57, 94), cm=.35, cu=.5, cb=.5, r=.32, me=.45, g=.55, s=.7, ba=0., pan=0., fi=(140, 160, 204)),     # la chapa plegada del Orizuru
    chapa2=dict(c=(38, 51, 84), c2=(32, 43, 72), cm=.35, cu=.5, cb=.5, r=.38, me=.45, g=.55, s=.7, ba=0., pan=0., fi=(120, 138, 182)),
    chapa3=dict(c=(74, 93, 142), c2=(62, 80, 126), cm=.35, cu=.5, cb=.5, r=.3, me=.45, g=.5, s=.7, ba=0., pan=0., fi=(164, 182, 220)),
    filo=dict(c=(178, 4, 34), r=.25, g=0., s=0., ba=0., em=1.),
    seda=dict(c=(150, 22, 30), c2=(118, 16, 24), cm=1.6, cu=.5, cb=.35, r=.7, me=0., g=.35, s=.9, ba=0., fi=(208, 74, 70)),
    raya=dict(c=(196, 190, 176), c2=(168, 161, 146), cm=2.6, cu=.5, cb=.15, r=.6, me=0., g=.3, s=1., ba=0., fi=(222, 216, 204)),        # piel de raya bajo el cordón
    laton=dict(c=(176, 128, 58), c2=(140, 98, 46), cm=.9, cu=.5, cb=.35, r=.32, me=.85, g=.6, s=1., ba=0., fi=(236, 196, 116)),
    peligro=dict(c=(214, 158, 26), c2=(188, 134, 22), cm=1., cu=.5, cb=.3, r=.5, me=0., g=.5, s=.8, ba=0., fi=(96, 88, 72)),
    soldadura=dict(c=(112, 110, 116), c2=(78, 66, 70), cm=2.2, cu=.5, cb=.4, r=.4, me=.75, g=.5, s=.8, ba=0., fi=(196, 194, 198)),
    cobre=dict(c=(158, 84, 46), c2=(120, 60, 36), cm=1.2, cu=.5, cb=.4, r=.34, me=.8, g=.6, s=1., ba=0., fi=(232, 158, 104)),
)


# -- formas ------------------------------------------------------------------------------------------------
def franja(o, z0, z1, r, n=9, c=(0, 0)):
    """Franja de peligro alrededor de un cilindro vertical: paños en diagonal, amarillo y negro."""
    k = 2 * n; d = math.pi / n * .9; P = lambda i, z, q: (c[0] + q * math.cos(i * math.pi / n + (d if z == z1 else 0)), c[1] + q * math.sin(i * math.pi / n + (d if z == z1 else 0)), z)
    for i in range(k): o.malla([P(i, z0, r), P(i + .5, z0, r), P(i + 1, z0, r), P(i + 1, z1, r), P(i + .5, z1, r), P(i, z1, r)], [(0, 1, 4, 5), (1, 2, 3, 4)], "negro" if i % 2 else "peligro")
    for z, s in ((z0, 1), (z1, -1)): o.torno((*c, z), [(r - .0004, -.0014), (r + .0009, -.0006), (r + .0009, .0006), (r - .0004, .0014)], "laton", "z", 2 * n, tapas=False)


def engranaje(o, z, R, r, e, n, m, cubo=()):
    """Aro dentado, eje Z: dientes trapezoidales con el canto matado y el hueco redondo. Con `cubo` (pares de puntos, arriba y abajo, de lo que lleva en el medio) sale un rayo de cada diente que le toca, soldado a los dos."""
    A = []
    for i in range(n):
        for t, q in ((-.30, R - .0058), (-.17, R), (.17, R), (.30, R - .0058)): a = 2 * math.pi * (i + t) / n; A.append((a, q))
    k = len(A); L = lambda f, Z: [(f(q) * math.cos(a), f(q) * math.sin(a), Z) for a, q in A]; c = .0012
    X = L(lambda q: r, z - e / 2) + L(lambda q: q - c, z - e / 2) + L(lambda q: q, z - e / 2 + c) + L(lambda q: q, z + e / 2 - c) + L(lambda q: q - c, z + e / 2) + L(lambda q: r, z + e / 2)
    F = [(j * k + i, j * k + (i + 1) % k, (j + 1) % 6 * k + (i + 1) % k, (j + 1) % 6 * k + i) for j in range(6) for i in range(k)]; F = afuera(X, F)
    for h, (p, q) in enumerate(cubo):
        i = h * n // len(cubo) * 4; j = i + 3; w = V([-p[1], p[0], 0]); w /= np.linalg.norm(w); b = len(X); s = w * .0031 - V([p[0], p[1], 0]) * .06
        X += [p, p + s, p - s - V([p[0], p[1], 0]) * .12, q, q + s, q - s - V([p[0], p[1], 0]) * .12]; g = [(5 * k + i, 5 * k + j, b + 1, b, b + 2), (i, b + 5, b + 3, b + 4, j), (i, 5 * k + i, b + 2, b + 5), (j, b + 4, b + 1, 5 * k + j)]; F += g
    pintada(o, X, F, [m] * len(F))


def facetas(o, P, F, m, r=.0026, alto=.6, orientar=True):
    """Chapa plegada de una sola piel: cada cara (viva, sin suavizar) metida r hacia adentro y, entre una y otra, un lomo dorado que asoma del pliegue.
    Todo comparte vértices, así que al verse de lejos el filete se afina con la cara en vez de despegarse. Las caras de "oro" van lisas; una arista sin vecina queda sin filete."""
    P = V(P, float); G = [list(f) for f in F]; L = lambda f: set(zip(f, f[1:] + f[:1])); H = {0} if orientar else set(range(len(G))); N, E = [], {}
    while len(H) < len(G):      # la primera cara manda el sentido y las vecinas la siguen
        for i in list(H):
            for j in set(range(len(G))) - H:
                a, b = L(G[i]), L(G[j]); d = a & b
                if d or a & {(y, x) for x, y in b}: G[j] = G[j][::-1] if d else G[j]; H.add(j)
    G = [list(f) for f in afuera(P - P.mean(0), G)] if orientar else G
    for f in G: Q = P[f]; n = sum(np.cross(Q[k], Q[(k + 1) % len(f)]) for k in range(len(f))); N.append(n / np.linalg.norm(n))
    for i, f in enumerate(G):
        for a, b in zip(f, f[1:] + f[:1]): E.setdefault(frozenset((a, b)), []).append(i)
    X = P.copy(); T, M = [], []
    for v in range(len(P)):
        S = [N[i] for i, f in enumerate(G) if v in f and m[i] != "oro"]
        if S and all(len(L) > 1 for e, L in E.items() if v in e): d = np.linalg.lstsq(V(S), np.full(len(S), alto * r), rcond=.1)[0]; X[v] += d * min(1, 2.6 * r / np.linalg.norm(d))          # sube lo mismo sobre todas las caras que toca
    X = list(X)
    for i, f in enumerate(G):
        if m[i] == "oro": T.append(tuple(f)); M.append("oro"); continue
        k = len(f); Q = P[f]; d = [Q[(j + 1) % k] - Q[j] for j in range(k)]; L = [np.linalg.norm(x) for x in d]; d = [x / l for x, l in zip(d, L)]; A = abs(sum(np.cross(Q[j], Q[(j + 1) % k]) for j in range(k)) @ N[i]); g = min(r, .8 * A / sum(L)); w = [g if len(E[frozenset((f[j], f[(j + 1) % k]))]) > 1 else 0. for j in range(k)]; z = len(X)
        if k == 3 and all(w): q = (L[1] * Q[0] + L[2] * Q[1] + L[0] * Q[2]) / sum(L); X += [q + (p - q) * (1 - g * sum(L) / A) for p in Q]          # los triángulos se achican hacia el incentro: ni en la punta más fina se cruzan
        else:
            for j in range(k): a, b = d[j - 1], d[j]; s = N[i] @ np.cross(a, b); X.append(Q[j] + ((w[j - 1] * b - w[j] * a) / s if abs(s) > .05 else np.cross(N[i], b) * w[j]))
        T.append(tuple(range(z, z + k))); M.append(m[i])
        for j in range(k):
            if w[j]: T.append((f[j], f[(j + 1) % k], z + (j + 1) % k, z + j)); M.append("oro")
    pintada(o, X, T, M)


def pliego(o, P, F, e, arriba, abajo, r=.0026):
    """Chapa plegada de espesor e, con filete en los dobleces por las dos caras y dobladillo dorado en el borde."""
    P = V(P, float); n = len(P); N = np.zeros_like(P); G, B = [], {}
    for f in F: Q = P[list(f)]; w = np.cross(Q[1] - Q[0], Q[2] - Q[0]); f = list(f) if w[2] > 0 else list(f)[::-1]; G.append(f); N[f] += w / np.linalg.norm(w) * (1 if w[2] > 0 else -1)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    for f in G:
        for a, b in zip(f, f[1:] + f[:1]): B[(a, b)] = 1
    L = [(a, n + a, n + b, b) for a, b in B if (b, a) not in B]; facetas(o, np.concatenate([P, P - N * e]), G + [[n + i for i in f[::-1]] for f in G] + L, list(arriba) + list(abajo) + ["oro"] * len(L), r, orientar=False)


def disco(o, c, a, b, R, m, e, n=24, sello=False):
    """Disco de laca con su aro, de una pieza, apoyado en un plano (a, b unitarios; afuera es a x b). Con `sello` lleva el escudo de la Casa incrustado: aro, ocho pétalos y botón, como maki-e."""
    c, a, b = V(c, float), V(a, float), V(b, float); w = np.cross(a, b); P = [(1.08, -.001), (1.07, e * .75), (1.03, e), (.975, e), (.955, e * .7)] + [(q, e * .7) for q in (.85, .74, .68, .25, .17)] * sello
    X = [c + (a * math.cos(t) + b * math.sin(t)) * R * q + w * h for q, h in P for t in (2 * math.pi * i / n for i in range(n))]; k = len(P) - 1
    pintada(o, X, [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(k) for i in range(n)] + [tuple(range(k * n, k * n + n))], ["oro"] * (4 * n) + [m if j in (4, 6, 8) or j == 7 and i % 3 == 0 else "insignia" for j in range(4, k) for i in range(n)] + ["insignia" if sello else m])


def pata(o, A, B, C, L=.05):
    """Pata de grulla entera en una pieza: muslo, rodilla, caña, pie y dedos, todo soldado. Así de lejos se afina pero no pierde un pedazo."""
    n = 8; A, B, C = V(A, float), V(B, float), V(C, float); u = V([1., 0, 0]); X, F, M = [], [], []; d1, d2 = (B - A) / np.linalg.norm(B - A), (C - B) / np.linalg.norm(C - B); dm = d1 + d2; dm /= np.linalg.norm(dm); z = V([0, 0, -1.])
    for p, d, r in ((A, d1, .0066), (B - d1 * .0085, d1, .0056), (B - d1 * .005, d1, .0086), (B + d2 * .005, d2, .0086), (B + d2 * .0085, d2, .0048), (C - d2 * .012, d2, .0042), (C + V([0, 0, .0045]), z, .0076), (C - V([0, 0, .0045]), z, .0068)):
        w = np.cross(d, u); w /= np.linalg.norm(w); X += [p + (np.cross(w, d) * math.cos(a) + w * math.sin(a)) * r for a in (2 * math.pi * (i + .5) / n for i in range(n))]
    for j, m in enumerate("indigo oro oro oro acero oro".split()): F += [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for i in range(n)]; M += [m] * n
    F += [tuple(range(7 * n, 8 * n)), tuple(range(n))[::-1]]; M += ["oro", "indigo"]
    for i in range(n):          # el canto del pie: cuatro caras se estiran en dedos y las otras cierran
        q = [6 * n + i, 6 * n + (i + 1) % n, 7 * n + (i + 1) % n, 7 * n + i]; g = sum(X[k] for k in q) / 4 - C; g[2] = 0; g /= np.linalg.norm(g); y = g[1]; l = 0 if abs(g[0]) > .9 or (y < 0 and abs(g[0]) > .3) else L * (.55 if y < 0 else 1.1 if y > .9 else 1.)
        if not l: F.append(tuple(q)); M.append("oro"); continue
        s = np.cross(g, V([0, 0, 1.])); k = len(X); s = s if s @ (X[q[0]] - X[q[1]]) > 0 else -s; p = C + g * l * .62 - V([0, 0, .0035]); X += [p + s * .0036 + V([0, 0, .0036]), p - s * .0036 + V([0, 0, .0036]), p - s * .0036 - V([0, 0, .0036]), p + s * .0036 - V([0, 0, .0036]), C + g * l - V([0, 0, .015])]
        F += [(q[j], q[(j + 1) % 4], k + (j + 1) % 4, k + j) for j in range(4)] + [(k + j, k + (j + 1) % 4, k + 4) for j in range(4)]; M += ["acero"] * 8
    pintada(o, X, afuera(X, F), M)


def costura(o, P, n, r=.0021, alto=.0011):
    """Cordón de soldadura: escamas encimadas por la lista de puntos P, sobre un plano de normal n."""
    P, n = V(P, float), V(n, float)
    for a, b in zip(P, P[1:]):
        q = (a + b) / 2; d = (b - a) * .62; w = np.cross(n, d / np.linalg.norm(d)) * r
        o.malla([q - d, q - d * .3 - w, q + d * .7 - w * .8, q + d, q + d * .7 + w * .8, q - d * .3 + w, q + d * .3 + n * alto], [(i, (i + 1) % 6, 6) for i in range(6)], "soldadura")


# -- Katana de Vibración ---------------------------------------------------------------------------------------
Z0, Z1, ZY = .058, .852, .806                     # arranque, punta y yokote (donde empieza la punta)
lomo = lambda z: -.0152 - .056 * max(0., (z - Z0) / (Z1 - Z0)) ** 1.9
ancho = lambda z: .0318 - .0078 * (z - Z0) / (Z1 - Z0)
def corte_y(z): t = max(0., (z - ZY) / (Z1 - ZY)); return lomo(z) + ancho(z) * math.sqrt(max(0., 1 - t ** 1.9))


def funda(o, L, X, M):
    """La katana entera de una sola piel: del motor del pomo, por el puño, la guarda y el habaki, hasta la punta. L son los anillos (z, medio ancho, medio alto, exponente, corrimiento, material hasta el que sigue); X y M, las secciones de la hoja y sus colores."""
    n = 16; e = lambda x, q: math.copysign(abs(x) ** (2 / q), x); A = [math.pi / 2 - 2 * math.pi * i / n for i in range(n)]; Y = [(a * e(math.cos(w), q), y + b * e(math.sin(w), q), z) for z, a, b, q, y, _ in L for w in A]; k = len(L) - 1
    F = [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(k) for i in range(n)]; C = [l[5] for l in L[:-1] for i in range(n)]; r = lambda i: k * n + i % n; z = len(Y); h = lambda i: z + i % 8; F.append(tuple(range(n))[::-1]); C.append(L[0][5])
    for j in range(8): F += [(r(2 * j), r(2 * j + 1), h(j)), (r(2 * j + 1), h(j + 1), h(j)), (r(2 * j + 1), r(2 * j + 2), h(j + 1))]; C += [L[-1][5]] * 3
    q = len(X) // 8; F += [(z + j * 8 + i, z + j * 8 + (i + 1) % 8, z + j * 8 + 8 + (i + 1) % 8, z + j * 8 + 8 + i) for j in range(q - 1) for i in range(8)] + [tuple(z + q * 8 - 8 + i for i in range(8))]; C += [M[i] for j in range(q - 1) for i in range(8)] + ["acero"]
    X = Y + X; pintada(o, X, afuera(X, F), C)


def hoja(T):
    """Hoja de sección shinogi: mesa oscura, cara azul, temple en ondas largas y, en la pieza aparte, la línea encendida del filo."""
    Z = np.r_[np.linspace(.0905, ZY, 74), np.linspace(ZY, Z1 - .0006, 10)[1:]]; X, W = [], []
    for j, z in enumerate(Z):
        w = corte_y(z) - lomo(z); k = w / ancho(z); t = .0038 * (1 - .3 * (z - Z0) / (Z1 - Z0)) * max(.12, k ** .7); a, b = lomo(z), corte_y(z); s = a + w * .34 * (1 - .25 * (1 - k)); h = b - (.0099 + .0017 * math.sin(z * 74) + .0008 * math.sin(z * 129 + 1)) * min(1, .25 + .75 * k); h = max(h, s + .0006)
        g = lambda y: t * (b - y) / (b - s); X += [(0, b - .0002, z), (g(h), h, z), (t, s, z), (t * .74, a + .0006, z), (0, a - .0012, z), (-t * .74, a + .0006, z), (-t, s, z), (-g(h), h, z)]; v = min(1., j / 6); y = b - .0036 * min(1, .3 + .7 * k) * v; W += [(g(y) + .0004 * v, y, z), (0, b + .0009 * v - .0002, z), (-g(y) - .0004 * v, y, z)]
    M = -.1765; L = [(M - .0752, .006, .006, 2, 0, "laton")] + [(M + z, r, r, 2, 0, "laton") for z, r in ((-.0752, .0128), (-.0735, .0152), (-.0715, .0215), (-.0695, .0232), (-.0655, .0232), (-.0645, .019))]
    for i in range(4): L += [(M - .0628 + .0083 * i + d, r, r, 2, 0, "grafito") for d, r in ((0, .0188), (.0007, .0228), (.0036, .0228), (.0043, .0188))]
    L += [(M + z, r, r, 2, 0, m) for z, r, m in ((-.0302, .0208, "grafito"), (-.0128, .0208, "acero"), (-.0112, .0226, "acero"), (-.0066, .0226, "acero"), (-.0036, .0205, "acero"))]
    L += [(z, a, b, 2.4, 0, m) for z, a, b, m in ((-.1755, .0152, .0192, "laton"), (-.1745, .0162, .0202, "laton"), (-.1655, .0162, .0202, "laton"), (-.1645, .0149, .0186, "raya"), (-.13, .0141, .0177, "raya"), (-.06, .0136, .0171, "raya"), (0, .014, .0175, "raya"), (.0355, .0146, .0184, "laton"), (.0365, .0162, .0202, "laton"), (.0455, .0162, .0202, "laton"), (.0466, .0158, .0202, "cobre"), (.0492, .0158, .0202, "laton"), (.0505, .0165, .0208, "laton"), (.0565, .0165, .0208, "laton"), (.0576, .0145, .0211, "cobre"), (.06, .0145, .0211, "laton"))]
    L += [(.0612, .0072, .0195, 3.2, -.0005, "laton"), (.088, .0062, .0186, 3.2, -.0012, "laton"), (.0898, .0052, .0178, 3.2, -.0012, "laton")]
    funda(T.en("arma", "cuerpo"), L, X, "temple hoja hoja2 acero acero hoja2 hoja temple".split()); n = len(Z); T.en("arma", "filo").malla(W, [(3 * j + i, 3 * j + 1 + i, 3 * j + 4 + i, 3 * j + 3 + i) for j in range(n - 1) for i in (0, 1)], "filo")


def cara(z, y, s, d=0.):
    """Punto sobre la mesa o la cara de la hoja, d por fuera: y va del lomo (0) al filo (1)."""
    a, b = lomo(z), corte_y(z); w = b - a; t = .0038 * (1 - .3 * (z - Z0) / (Z1 - Z0)); q = y / .34 if y < .34 else 1 - (y - .34) / .66; return (s * (t * (.74 + .26 * q if y < .34 else q) + d), a + w * y, z)


def arma(T):
    hoja(T); o = T.en("arma", "cuerpo")
    # la soldadura que unió la hoja vieja con la espiga nueva, en diagonal, y los remaches del lomo
    for s in DOS:
        costura(o, [cara(.152 + .034 * i / 13, .85 - .83 * i / 13, s, -.0002) for i in range(14)], (s, 0, 0))
        for z in (.27, .33, .39, .45, .51, .57): o.bulon(cara(z, .17, s, -.0002), (s, 0, 0), "acero", .0021, .0011)
        for z in (.225, .62): mon(o, cara(z, .17, s, .0002), (0, s, 0), (0, 0, 1), .0042, "insignia", .0005, 6)
    # la guarda hecha con un engranaje (las arandelas, el habaki, la piel de raya y el motor son parte de la funda)
    R = .0425; e = lambda x: math.copysign(abs(x) ** (2 / 2.4), x); engranaje(o, .0535, R, .0275, .0066, 16, "laton", [[V([.0165 * e(math.cos(a)), .0208 * e(math.sin(a)), z]) for z in (.0565, .0505)] for a in (math.pi * i / 4 for i in range(8))]); tor(o, (0, 0, .0535), .0292, .0021, "bronce", "z", 28, 6)
    for i in range(8): a = math.pi * i / 4; o.bulon((.0332 * math.cos(a), .0332 * math.sin(a), .0567), (0, 0, 1), "acero", .0019, .0012)
    # puño: seda roja cruzada que deja rombos sobre la piel de raya, con el mon asomando
    S = [(-.171, .0148, .0184), (-.13, .0141, .0177), (-.06, .0136, .0171), (.0, .014, .0175), (.047, .0146, .0184)]; rr = lambda z, k: float(np.interp(z, [q[0] for q in S], [q[k] for q in S]))
    def tk(a, z): w = math.radians(a); c, s = math.cos(w), math.sin(w); q = 2 / 2.3; return ((rr(z, 1) + .0004) * math.copysign(abs(c) ** q, c), (rr(z, 2) + .0004) * math.copysign(abs(s) ** q, s), z)
    za, zb, vu = -.168, .0355, 4.5; K = 72
    for d in DOS:
        for fa in (0, 180): cinta(o, tk, [(fa + 90 + d * 360 * vu * i / K, za + (zb - za) * i / K) for i in range(K + 1)], (.0052, .0052), .0021 + .0003 * d, "seda", (1,), (0, 0, -.06))
    for s in DOS: mon(o, (s * .0166, 0, .041), (0, s, 0), (0, 0, 1), .0042, "insignia", .0002, 6)
    # oscilador abrochado al lomo, por encima de la guarda: lo que queda más cerca de los ojos
    y = -.0225; prisma(o, [(-.0305, .0625), (.0075, .0625), (.0075, .083), (-.004, .098), (-.0305, .098)], .0182, "grafito", .0022); [o.bulon((s * .0091, a, b), (s, 0, 0), "laton", .0032, .0022) for s in DOS for a, b in ((-.0005, .0685), (-.0065, .0905), (-.0245, .0685))]
    c = (0, -.0315); o.torno((*c, .0), [(.0075, .0615), (.0112, .0625), (.0112, .0655), (.0092, .0662), (.0092, .0685)] + [(q, .0685 + .0042 * i + d) for i in range(5) for q, d in ((.0092, 0), (.0122, .0006), (.0122, .0022), (.0092, .0028))] + [(.0098, .0895)], "acero", "z", 14, tapas=False); franja(o, .0905, .1045, .0104, 6, c); o.torno((*c, .1045), [(.0105, .0004), (.0098, .0036), (.0062, .0062), (.0062, .0095), (.0004, .0095)], "grafito", "z", 14, tapas=False); o.torno((*c, .1138), [(.005, 0), (.004, .0024), (.0004, .0032)], "brasa", "z", 10, tapas=False)
    # barra de cobre que baja del oscilador por el lomo y lo aprieta en tres abrazaderas
    B = [(-.0268, .098), (-.0208, .112), (-.0198, .15), (-.0212, .2), (-.0206, .232)]; o.tubo([(0, b, z) for b, z in B], .0025, "cobre", 6)
    for z in (.128, .17, .212): b = lomo(z); prisma(o, [(b - .0066, z - .0052), (b + .0062, z - .0052), (b + .0062, z + .0052), (b - .0066, z + .0052)], .0112, "grafito", .0012); [o.bulon((s * .0056, b + .0025, z), (s, 0, 0), "laton", .0019, .0012) for s in DOS]
    # pomo: el motor con aletas, su franja de peligro, los bornes y el gancho de grúa
    M = -.1765; franja(o, M - .0285, M - .0135, .0222, 9)
    for i in range(4): a = math.pi * (i + .5) / 2; p = V([.0212 * math.cos(a), .0212 * math.sin(a), M - .009]); o.bulon(p, (math.cos(a), math.sin(a), 0), "laton", .003, .0026)
    o.caja((0, -.0225, M - .021), (.013, .009, .019), "grafito", b=.002); o.caja((0, -.0272, M - .0185), (.0066, .0018, .0055), "brasa", b=.0006); rama(o, [(.0, -.0245, M - .0125), (.0, -.0288, M - .003), (.0, -.0275, M + .0065), (.0, -.0205, M + .0105)], [.0031, .0031], "goma", 7, 7)
    q = V([0, 0, M - .0752]); o.torno(q, [(.0004, -.0098), (.0052, -.0092), (.0052, -.003), (.0074, -.0012), (.0074, .0005)], "acero", "z", 12, tapas=False); G = [(.0, 0, -.007), (.0, .001, -.0135), (.0, .0082, -.0182), (.0, .0098, -.0262), (.0, .0032, -.0326), (.0, -.0058, -.0308), (.0, -.0092, -.0238), (.0, -.0078, -.0196)]; cuerno(o, [q + V(p) for p in G], [.003, .0036, .0042, .0036, .0012], "laton", 8)


# -- Orizuru ---------------------------------------------------------------------------------------------------
def dron(T):
    o = T.en("dron", "cuerpo"); I, J = "chapa", "chapa2"
    # tronco: un diamante de doce caras
    P = [(0, .15, .016), (0, -.15, .016), (0, .05, .066), (0, -.05, .066), (.06, .058, .02), (.06, -.058, .02), (-.06, .058, .02), (-.06, -.058, .02), (0, .056, -.074), (0, -.056, -.074)]
    F = [(2, 4, 5, 3), (0, 4, 2), (1, 3, 5), (4, 8, 9, 5), (0, 8, 4), (1, 5, 9)]; X = {4: 6, 5: 7}; F2 = F + [tuple(X.get(i, i) for i in f) for f in F]; facetas(o, P, F2, [I, J, J, J, I, I] * 2, .0034)
    # cuello y cabeza, con el pliegue invertido del pico; cola en alto
    facetas(o, [(0, .062, .062), (.03, .092, .012), (-.03, .092, .012), (0, .11, -.012), (0, .262, .232), (.0135, .272, .19), (-.0135, .272, .19), (0, .283, .178)], [(0, 1, 5, 4), (0, 4, 6, 2), (1, 3, 7, 5), (2, 6, 7, 3), (4, 5, 7, 6)], [I, I, J, J, J], .0028)
    facetas(o, [(0, .25, .236), (.0165, .262, .196), (-.0165, .262, .196), (0, .29, .238), (.0155, .306, .196), (-.0155, .306, .196), (0, .3, .178), (0, .362, .176)], [(0, 3, 4, 1), (0, 2, 5, 3), (1, 4, 6), (2, 6, 5), (0, 1, 6, 2), (3, 7, 4), (3, 5, 7), (4, 7, 6), (5, 6, 7)], ["sol", "sol", J, J, J, J, J, I, I], .0024)      # la corona roja de la grulla son las dos caras de arriba
    facetas(o, [(0, -.062, .062), (.028, -.094, .014), (-.028, -.094, .014), (0, -.112, -.006), (0, -.372, .184)], [(0, 1, 4), (0, 4, 2), (1, 3, 4), (2, 4, 3), (0, 2, 3, 1)], [I, I, J, J, J], .0028)
    for s in DOS:                                   # segunda capa de la cola, abierta como papel: dos plumas cerradas que nacen adentro del tronco
        facetas(o, [(s * .016, -.088, .018), (s * .036, -.12, -.004), (s * .058, -.31, .092), (s * .018, -.165, .046), (s * .024, -.15, .006)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (3, 2, 4), (0, 4, 1), (0, 3, 4)], [I, I, J, J, J, J], .0024)
    # ojos encendidos y pico soplete
    for s in DOS: giro(o, (s * .0133, .287, .2045), [(r, x * s) for r, x in ((.0125, -.004), (.0125, .0022), (.0095, .0042), (.0085, .0022), (.0074, .0058), (.004, .0082), (.0002, .0088))][::s], ["oro", "oro", "oro", "luz", "luz", "luz"][::s], "x", 12)
    d = V([0, .062, -.042]); d /= np.linalg.norm(d); q = V([0, .345, .189]); o.mover(mat(rot("x", math.degrees(math.atan2(d[2], d[1]))), q)); o.torno((0, 0, 0), [(.0108, .0), (.0112, .004), (.0098, .0065), (.0098, .012), (.0112, .0145), (.0098, .017), (.0072, .03), (.0072, .036), (.0046, .0375), (.004, .034)], "cobre", "y", 12, tapas=False); o.cil((0, .036, 0), .0021, .016, "acero", "y", 6); o.torno((0, 0, 0), [(.0044, .0345), (.0003, .035)], "brasa", "y", 10, tapas=False); o.volver()
    G = [(0, .1, -.002), (0, .1165, -.0265), (0, .135, -.0195), (0, .158, .0235), (0, .2193, .097), (0, .2665, .1545), (0, .288, .181)]; rama(o, G, [.0048, .0044, .0042, .004], "goma", 7, 8); o.mover(mat(rot("x", -46.2), (0, .1105, -.0205))); giro(o, (0, 0, 0), [(.0004, .0095), (.0062, .0095), (.0076, .0075), (.0076, .0035), (.0105, .002), (.0105, -.004)][::-1], ["oro"] * 5, "y", 10); o.volver()          # la manguera sale del tronco por su racor y sube abrazada al cuello
    for y, z in ((.1755, .0445), (.2265, .1062)): o.mover(mat(rot("x", 48), (0, y, z))); o.caja((0, 0, 0), (.0135, .009, .0165), "oro", b=.0015); o.volver()
    # lomo: las bisagras de las alas, el mon de la Casa y dos tubos de gas
    for s in DOS:
        o.tubo([(s * .062, -.062, .024), (s * .062, .062, .024)], .0072, "grafito", 8); [o.torno((s * .062, y, .024), [(.0074, -.007), (.0092, -.0055), (.0092, .0055), (.0074, .007)], "oro", "y", 10, tapas=False) for y in (-.055, .055)]
        o.tubo([(s * .03, -.022, .05), (s * .05, -.022, .043), (s * .0615, -.022, .026)], .0044, "acero", 6); o.torno((s * .029, 0, .052), [(.0004, -.047), (.0058, -.046), (.0092, -.04), (.0092, .022), (.007, .029), (.0036, .031), (.0036, .037), (.0004, .037)], "rojo" if s > 0 else "hueso", "y", 10, tapas=False); [o.torno((s * .029, y, .052), [(.0094, -.0025), (.0104, -.0015), (.0104, .0015), (.0094, .0025)], "oro", "y", 10, tapas=False) for y in (-.03, .013)]
    for t, w in ((.16, .0), (.24, .0)): a = V([0, .062, .062]) * (1 - t) + V([0, .262, .232]) * t; b = V([0, .11, -.012]) * (1 - t) + V([0, .283, .178]) * t; e = V([.0315 * (1 - t) + .0145 * t, .092 * (1 - t) + .272 * t, .012 * (1 - t) + .19 * t]); k = lambda p, h=1.1: (a + b) / 2 + (p - (a + b) / 2) * h; o.tubo([k(q) for q in (a, e, b, e * V([-1, 1, 1]), a, e)][:5], .0042, "cordon", 6)
    for s in DOS:
        for i in range(3): t0, t1 = .5 + .09 * i, .545 + .09 * i; A = lambda t, u: (V([0, -.062, .062]) * (1 - t) + V([0, -.372, .184]) * t) * (1 - u) + (V([.028 * s, -.094, .014]) * (1 - t) + V([0, -.372, .184]) * t) * u + V([s * .0012, 0, .0012]); o.malla([A(t0, .12), A(t0, .92), A(t1, .92), A(t1, .12)], [(0, 1, 2, 3)[::-s]], "peligro")
        for a, b in (((.052, .05, .004), (.018, .053, -.05)), ((.052, -.05, .004), (.018, -.053, -.05))):
            for i in range(4): t = (i + .5) / 4; q = V(a) * (1 - t) + V(b) * t; o.bulon(q * V([s, 1, 1]), (s * .84, 0, -.54), "acero", .0032, .0022)
    # panza: quilla, farol y las patas de grulla
    o.torno((0, .0, -.0705), [(.0225, .012), (.0235, -.003), (.0205, -.007), (.0185, -.006)][::-1], "oro", "z", 16, tapas=False); o.torno((0, .0, -.0705), [(.019, -.0055), (.012, -.0085), (.0004, -.0095)][::-1], "luz", "z", 16, tapas=False)
    for s in DOS:
        pata(o, (s * .026, -.05, -.034), (s * .036, -.112, -.082), (s * .036, -.058, -.172))
    # -- ala derecha: el origen es la bisagra, aletea sobre Y
    o = T.en("dron", "ala"); z = lambda x, y: .022 - .075 * (x - .15) + .02 * (y - .1); P = [(.004, .092, 0), (.004, -.092, 0), (.15, .108, z(.15, .108)), (.15, -.112, z(.15, -.112)), (.265, .062, z(.265, .062)), (.255, -.118, z(.255, -.118)), (.395, -.03, -.026), (.082, -.002, .036)]
    pliego(o, P, [(0, 2, 7), (0, 7, 1), (1, 7, 3), (2, 3, 7), (2, 4, 5, 3), (4, 6, 5)], .0042, [J, I, J, I, I, "chapa3"], [J, I, J, I, I, "chapa3"], .0032)
    # plumas: un acordeón de chapa que sale de abajo del borde de fuga
    n = 5; BF = lambda t: (V([.012, -.078, -.0062]) * (1 - t / .56) + V([.15, -.098, z(.15, -.112) - .0062]) * (t / .56) if t < .56 else V([.15, -.098, z(.15, -.112) - .0062]) * (1 - (t - .56) / .44) + V([.262, -.1, z(.255, -.118) - .0062]) * ((t - .56) / .44)); Q, G = [], []
    for i in range(n + 1): Q.append(BF(i / n) + V([0, 0, -.004]))
    for i in range(n): t = (i + .5) / n; Q += [BF(t) + V([0, 0, .0036]), BF(t) + V([.03 + .03 * t, -.082 + .03 * t, -.006 - .004 * t])]; G += [(i, n + 1 + 2 * i, n + 2 + 2 * i), (n + 1 + 2 * i, i + 1, n + 2 + 2 * i)]
    pliego(o, Q, G, .0026, [I, J] * n, [J, I] * n, .0022)
    # el sol: arriba solo, abajo con el sello de la Casa
    a, b = V([1, 0, -.075]), V([0, 1, .02]); a /= np.linalg.norm(a); b = b - a * (a @ b); b /= np.linalg.norm(b); w = np.cross(a, b); c = V([.2045, -.016, z(.2045, -.016)]); disco(o, c, a, b, .0485, "sol2", .0036); disco(o, c - w * .0042, b, a, .0485, "sol", .0036, sello=True)
    # la punta, soldada: costura en diagonal por las dos caras, y remaches en la costilla de adentro
    A = V(P); m = np.cross(A[5] - A[4], A[6] - A[4]); m /= np.linalg.norm(m); m = m if m[2] > 0 else -m; p0, p1 = A[4] * .72 + A[6] * .28, A[5] * .55 + A[6] * .45
    for t in DOS: costura(o, [p0 * (1 - k) + p1 * k + m * (.0002 if t > 0 else -.0044) for k in np.linspace(.03, .97, 15)], m * t, .0036, .0018)
    for t in DOS: [o.bulon((x, y, z(x, y) + (.0002 if t > 0 else -.0044)), (0, 0, t), "acero", .0034, .0024) for x, y in ((.162, .088), (.162, .055), (.162, -.074), (.162, -.096))]
    # herrajes: el tubo de la bisagra, la varilla que empuja y remaches
    o.tubo([(0, -.044, 0), (0, .044, 0)], .0092, "oro", 8); [o.caja((.012, y, -.001), (.026, .02, .007), "grafito", b=.0015) for y in (-.03, .03)]; o.torno((.05, 0, .006), [(.0004, -.008), (.0068, -.007), (.0068, .007), (.0004, .008)], "oro", "y", 8, tapas=False); [o.tubo([(.012, y, -.012), (.05, y * .3, .006)], .0036, "acero", 6) for y in (-.024, .024)]


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
