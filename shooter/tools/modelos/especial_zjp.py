"""Arma especial y dron del ZJP: la Katana de Vibración y el Orizuru.

La katana es una hoja vieja rehecha en el astillero: acero naval azul oscuro con el temple a la vista y la soldadura que la unió a la
espiga nueva, guarda hecha con un engranaje de latón, puño encordado en seda roja y, de pomo, un motor con aletas y franja de peligro que
la hace vibrar a través de un oscilador abrochado al lomo. El Orizuru es una grulla de papel plegada en chapa, con el soplete por pico.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cerrar, tor
from armas import prisma
from armas_zjp import MATS as M0
from zjp_samurais import mon, cuerno
from especial_efe import DOS, tejer, rama, cresta, tira
from especial_nre import cinta

MATS = {k: dict(M0[k]) for k in ("indigo", "indigo2", "rojo", "hueso", "oro", "bronce", "grafito", "goma", "acero", "cordon", "cordon2", "vidrio", "luz", "brasa", "insignia", "sol", "negro")}
for k in ("indigo", "indigo2", "rojo", "hueso", "bronce", "goma"): MATS[k]["ba"] = 0.
MATS["sol"].update(c=(176, 26, 34), r=.42, s=.45)
MATS.update(
    hoja=dict(c=(46, 57, 82), c2=(36, 45, 66), cm=.5, cu=.5, cb=.5, r=.24, me=.7, g=.45, s=.35, ba=0., fi=(138, 156, 192)),             # acero naval
    hoja2=dict(c=(30, 37, 54), c2=(24, 30, 44), cm=.6, cu=.5, cb=.4, r=.36, me=.6, g=.55, s=.5, ba=0., fi=(120, 136, 170)),
    temple=dict(c=(150, 160, 178), c2=(120, 131, 152), cm=1.5, cu=.5, cb=.6, r=.2, me=.8, g=.2, s=.2, ba=0., fi=(206, 214, 226)),
    chapa=dict(c=(45, 58, 92), c2=(37, 48, 78), cm=.35, cu=.5, cb=.5, r=.32, me=.45, g=.55, s=.7, ba=0., pan=0., fi=(140, 160, 204)),     # la chapa plegada del Orizuru
    chapa2=dict(c=(30, 40, 66), c2=(25, 33, 55), cm=.35, cu=.5, cb=.5, r=.38, me=.45, g=.55, s=.7, ba=0., pan=0., fi=(120, 138, 182)),
    filo=dict(c=(255, 46, 40), r=.25, g=0., s=0., ba=0., em=1.),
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


def engranaje(o, z, R, r, e, n, m):
    """Aro dentado, eje Z: dientes trapezoidales con el canto matado y el hueco redondo."""
    A = []
    for i in range(n):
        for t, q in ((-.30, R - .0058), (-.17, R), (.17, R), (.30, R - .0058)): a = 2 * math.pi * (i + t) / n; A.append((a, q))
    k = len(A); L = lambda f, Z: [(f(q) * math.cos(a), f(q) * math.sin(a), Z) for a, q in A]; c = .0012
    X = L(lambda q: r, z - e / 2) + L(lambda q: q - c, z - e / 2) + L(lambda q: q, z - e / 2 + c) + L(lambda q: q, z + e / 2 - c) + L(lambda q: q - c, z + e / 2) + L(lambda q: r, z + e / 2)
    cerrar(o, X, [(j * k + i, j * k + (i + 1) % k, (j + 1) % 6 * k + (i + 1) % k, (j + 1) % 6 * k + i) for j in range(6) for i in range(k)], m)


def cristal(o, P, F, m, r=.0026, lados=(1,), c=None, sin=()):
    """Cuerpo plegado: cada cara suelta (el doblez queda vivo) y un filete dorado en cada arista. Afuera es lo que se aleja de c."""
    P = V(P, float); c = P.mean(0) if c is None else V(c, float); E = {}
    for s in lados:
        S = V([s, 1, 1])
        for i, f in enumerate(F):
            Q = P[list(f)]; n = np.cross(Q[1] - Q[0], Q[2] - Q[0]); n /= np.linalg.norm(n); ok = n @ (Q.mean(0) - c) > 0; f = list(f) if ok else list(f)[::-1]; n = n if ok else -n; o.malla(P[f] * S, [tuple(range(len(f)))[::s]], m[i] if isinstance(m, (list, tuple)) else m)
            if s == lados[0]: [E.setdefault(frozenset((a, b)), []).append((n, Q.mean(0))) for a, b in zip(f, f[1:] + f[:1])]
    for e, L in E.items():
        if e in sin or len(L) < 2: continue
        a, b = (P[i] for i in e); d = (b - a) / np.linalg.norm(b - a); n = L[0][0] + L[1][0]; n /= max(np.linalg.norm(n), 1e-9); W = []
        for k, q in L[:2]: w = np.cross(d, k); w /= np.linalg.norm(w); W.append(w if w @ (q - a) > 0 else -w)
        X = V([a + W[0] * r, b + W[0] * r, a + n * r * .5, b + n * r * .5, a + W[1] * r, b + W[1] * r]) + np.repeat([L[0][0], n, L[1][0]], 2, 0) * r * .16; G = [(0, 1, 3, 2), (2, 3, 5, 4)]; G = G if np.cross(X[1] - X[0], X[3] - X[0]) @ n > 0 else [q[::-1] for q in G]
        for s in lados: o.malla(X * V([s, 1, 1]), G if s > 0 else [q[::-1] for q in G], "oro")


def pliego(o, P, F, e, arriba, abajo, r=.0026, lados=(1,), filo="oro"):
    """Chapa plegada de espesor e: caras vivas arriba y abajo, filete en los dobleces y dobladillo dorado en el borde."""
    P = V(P, float); G, N = [], np.zeros_like(P); E = {}
    for f in F: Q = P[list(f)]; n = np.cross(Q[1] - Q[0], Q[2] - Q[0]); f = list(f) if n[2] > 0 else list(f)[::-1]; n = n / np.linalg.norm(n) * (1 if n[2] > 0 else -1); G.append((f, n)); N[f] += n
    N /= np.linalg.norm(N, axis=1, keepdims=True); B = P - N * e
    for i, (f, n) in enumerate(G):
        for s in lados: S = V([s, 1, 1]); o.malla(P[f] * S, [tuple(range(len(f)))[::s]], arriba[i]); o.malla(B[f] * S, [tuple(range(len(f)))[::-s]], abajo[i])
        for a, b in zip(f, f[1:] + f[:1]): E.setdefault(frozenset((a, b)), []).append((a, b, n, P[f].mean(0)))
    for L in E.values():
        a, b, n, q = L[0]; d = (P[b] - P[a]) / np.linalg.norm(P[b] - P[a])
        if len(L) == 1:
            w = np.cross(d, n); w = w if w @ (q - P[a]) < 0 else -w; X = [p + v for p in (P[a] - d * r * .4, P[b] + d * r * .4) for v in (-w * r * 1.5 + n * r * .28, w * r * .5 + n * r * .1, w * r * .5 - n * (e + r * .1), -w * r * 1.5 - n * (e + r * .28))]
            for s in lados: cerrar(o, V(X) * V([s, 1, 1]), [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)], filo)
        else:
            m = n + L[1][2]; m /= np.linalg.norm(m)
            for Y, t in ((P, 1), (B, -1)):
                W = []
                for k, c in ((n, q), (L[1][2], L[1][3])): w = np.cross(d, k); w /= np.linalg.norm(w); W.append(w if w @ (c - P[a]) > 0 else -w)
                X = V([Y[a] + W[0] * r + t * n * r * .16, Y[b] + W[0] * r + t * n * r * .16, Y[a] + t * m * r * .6, Y[b] + t * m * r * .6, Y[a] + W[1] * r + t * L[1][2] * r * .16, Y[b] + W[1] * r + t * L[1][2] * r * .16]); H = [(0, 1, 3, 2), (2, 3, 5, 4)]; H = H if np.cross(X[1] - X[0], X[3] - X[0]) @ m * t > 0 else [z[::-1] for z in H]
                for s in lados: o.malla(X * V([s, 1, 1]), H if s > 0 else [z[::-1] for z in H], filo)


def disco(o, c, a, b, R, m, e, n=28, aro=None):
    """Disco pegado sobre un plano (a, b unitarios; afuera es a x b)."""
    c, a, b = V(c, float), V(a, float), V(b, float); w = np.cross(a, b); T = [2 * math.pi * i / n for i in range(n)]; P = lambda q, t, h: c + (a * math.cos(t) + b * math.sin(t)) * q + w * h
    o.malla([P(R, t, 0) for t in T] + [P(R * .985, t, e) for t in T], [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
    if aro: o.malla([P(q, t, h) for q, h in ((R * 1.0, e * .6), (R * 1.04, e * 1.5), (R * 1.09, 0)) for t in T], [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(2) for i in range(n)], aro)


# -- Katana de Vibración ---------------------------------------------------------------------------------------
Z0, Z1, ZY = .058, .852, .806                     # arranque, punta y yokote (donde empieza la punta)
lomo = lambda z: -.0152 - .056 * max(0., (z - Z0) / (Z1 - Z0)) ** 1.9
ancho = lambda z: .0318 - .0078 * (z - Z0) / (Z1 - Z0)
def corte_y(z): t = max(0., (z - ZY) / (Z1 - ZY)); return lomo(z) + ancho(z) * math.sqrt(max(0., 1 - t ** 1.9))


def hoja(T):
    """Hoja de sección shinogi: mesa oscura, cara azul, temple ondulado y, en la pieza aparte, la línea encendida del filo."""
    o = T.en("arma", "cuerpo"); Z = np.r_[np.linspace(Z0, ZY, 74), np.linspace(ZY, Z1 - .0006, 10)[1:]]; X, W = [], []
    for z in Z:
        w = corte_y(z) - lomo(z); k = w / ancho(z); t = .0038 * (1 - .3 * (z - Z0) / (Z1 - Z0)) * max(.12, k ** .7); a, b = lomo(z), corte_y(z); s = a + w * .34 * (1 - .25 * (1 - k)); h = b - (.0096 + .0015 * math.sin(z * 112) + .0008 * math.sin(z * 251 + 1) + .0005 * math.sin(z * 47)) * min(1, .25 + .75 * k); h = max(h, s + .0006)
        g = lambda y: t * (b - y) / (b - s); X += [(0, b - .0002, z), (g(h), h, z), (t, s, z), (t * .74, a + .0006, z), (0, a - .0012, z), (-t * .74, a + .0006, z), (-t, s, z), (-g(h), h, z)]; y = b - .0036 * min(1, .3 + .7 * k); W += [(g(y) + .0004, y, z), (0, b + .0007, z), (-g(y) - .0004, y, z)]
    n = len(Z); M = {0: "temple", 7: "temple", 1: "hoja", 6: "hoja", 2: "hoja2", 5: "hoja2", 3: "acero", 4: "acero"}
    for m in ("temple", "hoja", "hoja2", "acero"): o.malla(X, [(j * 8 + i, j * 8 + 8 + i, j * 8 + 8 + (i + 1) % 8, j * 8 + (i + 1) % 8) for j in range(n - 1) for i in range(8) if M[i] == m], m)
    o.malla(X[-8:], [(0, 1, 2, 3, 4, 5, 6, 7)[::-1]], "acero"); T.en("arma", "filo"); o.malla(W[3 * 5:], [(3 * j + i, 3 * j + 1 + i, 3 * j + 4 + i, 3 * j + 3 + i) for j in range(n - 6) for i in (0, 1)], "filo")


def cara(z, y, s, d=0.):
    """Punto sobre la mesa o la cara de la hoja, d por fuera: y va del lomo (0) al filo (1)."""
    a, b = lomo(z), corte_y(z); w = b - a; t = .0038 * (1 - .3 * (z - Z0) / (Z1 - Z0)); q = y / .34 if y < .34 else 1 - (y - .34) / .66; return (s * (t * (.74 + .26 * q if y < .34 else q) + d), a + w * y, z)


def arma(T):
    hoja(T); o = T.en("arma", "cuerpo")
    # la soldadura que unió la hoja vieja con la espiga nueva, en diagonal, y los remaches del lomo
    for s in DOS:
        N = 13; P = [V(cara(.152 + .034 * i / N, .97 - .95 * i / N, s, -.0002)) for i in range(N + 1)]
        for i in range(N): q = (P[i] + P[i + 1]) / 2; d = (P[i + 1] - P[i]) * .62; w = np.cross(d / np.linalg.norm(d), [s, 0, 0]) * .0021; o.malla([q - d, q - d * .3 + w, q + d * .7 + w * .8, q + d, q + d * .7 - w * .8, q - d * .3 - w, q + d * .3 + V([s * .0011, 0, 0])], [((i, i + 1, 6) if i < 5 else (5, 0, 6))[::s] for i in range(6)], "soldadura")
        for z in (.27, .33, .39, .45, .51, .57): o.bulon(cara(z, .17, s, -.0002), (s, 0, 0), "acero", .0021, .0011)
        for z in (.225, .62): mon(o, cara(z, .17, s, .0002), (0, s, 0), (0, 0, 1), .0042, "insignia", .0005, 6)
    # habaki, arandelas y la guarda hecha con un engranaje
    piel(o, [(.0585, 0, -.0005, .0066, .0188), (.061, 0, -.0005, .0072, .0195), (.088, 0, -.0012, .0062, .0186), (.09, 0, -.0012, .0052, .0178)], "laton", 16, 3.2)
    R = .0425; engranaje(o, .0535, R, .0275, .0066, 18, "laton"); tor(o, (0, 0, .0535), .0292, .0021, "bronce", "z", 28, 6)
    for i in range(6): a = math.pi * i / 3 + math.pi / 6; o.mover(mat(rot("z", math.degrees(a)), (0, 0, .0535))); o.caja((.0232, 0, 0), (.0135, .0062, .0052), "laton", b=.0012); o.bulon((.0325, 0, .0033), (0, 0, 1), "acero", .0019, .0012); o.volver()
    for z, a, b, m in ((.0535, .0165, .0208, "laton"), (.0478, .0158, .0202, "cobre"), (.0588, .0142, .0212, "cobre")): piel(o, [(z - .0036, 0, 0, a - .0008, b - .0008), (z - .0024, 0, 0, a, b), (z + .0024, 0, 0, a, b), (z + .0036, 0, 0, a - .0008, b - .0008)] if m == "laton" else [(z - .0012, 0, 0, a, b), (z + .0012, 0, 0, a, b)], m, 22, 2.4)
    # puño: piel de raya y seda roja cruzada que deja rombos, con el mon asomando
    S = [(-.171, .0148, .0184), (-.13, .0141, .0177), (-.06, .0136, .0171), (.0, .014, .0175), (.047, .0146, .0184)]; rr = lambda z, k: float(np.interp(z, [q[0] for q in S], [q[k] for q in S])); piel(o, [(z, 0, 0, a, b) for z, a, b in S], "raya", 20, 2.3)
    def tk(a, z): w = math.radians(a); c, s = math.cos(w), math.sin(w); q = 2 / 2.3; return (rr(z, 1) * math.copysign(abs(c) ** q, c), rr(z, 2) * math.copysign(abs(s) ** q, s), z)
    za, zb, vu = -.168, .0355, 4.5; K = 60
    for d in DOS:
        for fa in (0, 180): cinta(o, tk, [(fa + 90 + d * 360 * vu * i / K, za + (zb - za) * i / K) for i in range(K + 1)], (.0052, .0052), .0021 + .0003 * d, "seda", (1,), (0, 0, -.06))
    for z, m in ((.041, "laton"), (-.17, "laton")): piel(o, [(z - .0055, 0, 0, .0152, .0192), (z - .0045, 0, 0, .0162, .0202), (z + .0045, 0, 0, .0162, .0202), (z + .0055, 0, 0, .0152, .0192)], m, 22, 2.4)
    for s in DOS: mon(o, (s * .0166, 0, .041), (0, s, 0), (0, 0, 1), .0042, "insignia", .0002, 6)
    # oscilador abrochado al lomo, por encima de la guarda: lo que queda más cerca de los ojos
    y = -.0225; prisma(o, [(-.0305, .0625), (.0075, .0625), (.0075, .083), (-.004, .098), (-.0305, .098)], .0182, "grafito", .0022); [o.bulon((s * .0091, a, b), (s, 0, 0), "laton", .0032, .0022) for s in DOS for a, b in ((-.0005, .0685), (-.0065, .0905), (-.0245, .0685))]
    c = (0, -.0315); o.torno((*c, .0), [(.0075, .0615), (.0112, .0625), (.0112, .0655), (.0092, .0662), (.0092, .0685)] + [(q, .0685 + .0042 * i + d) for i in range(5) for q, d in ((.0092, 0), (.0122, .0006), (.0122, .0022), (.0092, .0028))] + [(.0098, .0895)], "acero", "z", 14, tapas=False); franja(o, .0905, .1045, .0104, 6, c); o.torno((*c, .1045), [(.0105, .0004), (.0098, .0036), (.0062, .0062), (.0062, .0095), (.0004, .0095)], "grafito", "z", 14, tapas=False); o.torno((*c, .1138), [(.005, 0), (.004, .0024), (.0004, .0032)], "brasa", "z", 10, tapas=False)
    # barra de cobre que baja del oscilador por el lomo y lo aprieta en tres abrazaderas
    B = [(-.0268, .098), (-.0208, .112), (-.0198, .15), (-.0212, .2), (-.0206, .232)]; o.tubo([(0, b, z) for b, z in B], .0025, "cobre", 6)
    for z in (.128, .17, .212): b = lomo(z); prisma(o, [(b - .0066, z - .0052), (b + .0062, z - .0052), (b + .0062, z + .0052), (b - .0066, z + .0052)], .0112, "grafito", .0012); [o.bulon((s * .0056, b + .0025, z), (s, 0, 0), "laton", .0019, .0012) for s in DOS]
    # pomo: el motor con aletas, su franja de peligro, los bornes y el gancho de grúa
    M = -.1765; o.torno((0, 0, M), [(.0004, -.0752), (.0128, -.0752), (.0152, -.0735), (.0215, -.0715), (.0232, -.0695), (.0232, -.0655), (.0205, -.0645)], "laton", "z", 22, tapas=False); n = 36; al = lambda z, k: [((.0228 if i % 3 else .0176) * k * math.cos(2 * math.pi * i / n), (.0228 if i % 3 else .0176) * k * math.sin(2 * math.pi * i / n), M + z) for i in range(n)]
    tejer(o, [al(-.0645, .9), al(-.0628, 1.), al(-.0302, 1.), al(-.0285, .9)], "grafito"); o.cil((0, 0, M - .024), .0208, .012, "grafito", "z", 20); franja(o, M - .0285, M - .0135, .0222, 9)
    o.torno((0, 0, M), [(.0212, -.0128), (.0226, -.0112), (.0226, -.0066), (.0205, -.0036), (.0165, .0005), (.0165, .003)], "acero", "z", 22, tapas=False)
    for i in range(4): a = math.pi * (i + .5) / 2; p = V([.0212 * math.cos(a), .0212 * math.sin(a), M - .009]); o.bulon(p, (math.cos(a), math.sin(a), 0), "laton", .003, .0026)
    o.caja((0, -.0225, M - .021), (.013, .009, .019), "grafito", b=.002); o.caja((0, -.0272, M - .0185), (.0066, .0018, .0055), "brasa", b=.0006); rama(o, [(.0, -.0245, M - .0125), (.0, -.0288, M - .003), (.0, -.0275, M + .0065), (.0, -.0205, M + .0105)], [.0031, .0031], "goma", 7, 7)
    q = V([0, 0, M - .0752]); o.torno(q, [(.0004, -.0098), (.0052, -.0092), (.0052, -.003), (.0074, -.0012), (.0074, .0005)], "acero", "z", 12, tapas=False); G = [(.0, 0, -.007), (.0, .001, -.0135), (.0, .0082, -.0182), (.0, .0098, -.0262), (.0, .0032, -.0326), (.0, -.0058, -.0308), (.0, -.0092, -.0238), (.0, -.0078, -.0196)]; cuerno(o, [q + V(p) for p in G], [.003, .0036, .0042, .0036, .0012], "laton", 8)


# -- Orizuru ---------------------------------------------------------------------------------------------------
def dron(T):
    o = T.en("dron", "cuerpo"); I, J = "chapa", "chapa2"
    # tronco: un diamante de doce caras
    P = [(0, .15, .016), (0, -.15, .016), (0, .05, .066), (0, -.05, .066), (.06, .058, .02), (.06, -.058, .02), (-.06, .058, .02), (-.06, -.058, .02), (0, .056, -.074), (0, -.056, -.074)]
    F = [(2, 4, 5, 3), (0, 4, 2), (1, 3, 5), (4, 8, 9, 5), (0, 8, 4), (1, 5, 9)]; X = {4: 6, 5: 7}; F2 = F + [tuple(X.get(i, i) for i in f) for f in F]; cristal(o, P, F2, [I, J, J, J, I, I] * 2, .0034)
    # cuello y cabeza, con el pliegue invertido del pico; cola en alto
    cristal(o, [(0, .062, .062), (.03, .092, .012), (-.03, .092, .012), (0, .11, -.012), (0, .262, .232), (.0135, .272, .19), (-.0135, .272, .19), (0, .283, .178)], [(0, 1, 5, 4), (0, 4, 6, 2), (1, 3, 7, 5), (2, 6, 7, 3), (4, 5, 7, 6)], [I, I, J, J, J], .0028)
    cristal(o, [(0, .25, .236), (.0165, .262, .196), (-.0165, .262, .196), (0, .29, .238), (.0155, .306, .196), (-.0155, .306, .196), (0, .3, .178), (0, .362, .176)], [(0, 3, 4, 1), (0, 2, 5, 3), (1, 4, 6), (2, 6, 5), (0, 1, 6, 2), (3, 7, 4), (3, 5, 7), (4, 7, 6), (5, 6, 7)], ["sol", "sol", J, J, J, I, I, I, I], .0024)
    cristal(o, [(0, -.062, .062), (.028, -.094, .014), (-.028, -.094, .014), (0, -.112, -.006), (0, -.372, .184)], [(0, 1, 4), (0, 4, 2), (1, 3, 4), (2, 4, 3), (0, 2, 3, 1)], [I, I, J, J, J], .0028)
    for s in DOS:                                   # segunda capa de la cola, abierta como papel
        A = V([s * .026, -.1, .012]); cristal(o, [A, (s * .034, -.128, .004), (s * .046, -.302, .092), (s * .02, -.17, .042), (s * .03, -.15, .012)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (3, 2, 4)], [J, J, J, J], .0022, c=(s * .031, -.18, .034))
    # ojos encendidos y pico soplete
    for s in DOS: o.torno((s * .0135, .284, .2115), [(.0088, -s * .003), (.0092, s * .0014), (.0072, s * .0022), (.0062, s * .0012)][::s], "oro", "x", 12, tapas=False); o.torno((s * .0135, .284, .2115), [(.0064, s * .001), (.0042, s * .003), (.0003, s * .0036)][::s], "luz", "x", 12, tapas=False)
    d = V([0, .062, -.042]); d /= np.linalg.norm(d); q = V([0, .345, .189]); o.mover(mat(rot("x", math.degrees(math.atan2(d[2], d[1]))), q)); o.torno((0, 0, 0), [(.0108, .0), (.0112, .004), (.0098, .0065), (.0098, .012), (.0112, .0145), (.0098, .017), (.0072, .03), (.0072, .036), (.0046, .0375), (.004, .034)], "cobre", "y", 12, tapas=False); o.cil((0, .036, 0), .0021, .016, "acero", "y", 6); o.torno((0, 0, 0), [(.0044, .0345), (.0003, .035)], "brasa", "y", 10, tapas=False); o.volver()
    rama(o, [(0, .115, -.03), (0, .175, .012), (0, .235, .098), (0, .272, .162)], [.0042, .0036], "goma", 6, 8); [o.caja(p, (.012, .009, .009), "oro", b=.0015) for p in ((0, .178, .016), (0, .234, .097))]
    # lomo: las bisagras de las alas, el mon de la Casa y dos tubos de gas
    for s in DOS:
        o.tubo([(s * .062, -.062, .024), (s * .062, .062, .024)], .0072, "grafito", 8); [o.torno((s * .062, y, .024), [(.0074, -.007), (.0092, -.0055), (.0092, .0055), (.0074, .007)], "oro", "y", 10, tapas=False) for y in (-.055, .055)]
        o.tubo([(s * .03, -.012, .042), (s * .058, -.012, .037)], .0046, "acero", 6); o.torno((s * .029, 0, .052), [(.0004, -.047), (.0058, -.046), (.0092, -.04), (.0092, .022), (.007, .029), (.0036, .031), (.0036, .037), (.0004, .037)], "rojo" if s > 0 else "hueso", "y", 10, tapas=False); [o.torno((s * .029, y, .052), [(.0094, -.0025), (.0104, -.0015), (.0104, .0015), (.0094, .0025)], "oro", "y", 10, tapas=False) for y in (-.03, .013)]
    for t, w in ((.16, .0), (.24, .0)): a = V([0, .062, .062]) * (1 - t) + V([0, .262, .232]) * t; b = V([0, .11, -.012]) * (1 - t) + V([0, .283, .178]) * t; e = V([.0315 * (1 - t) + .0145 * t, .092 * (1 - t) + .272 * t, .012 * (1 - t) + .19 * t]); k = lambda p, h=1.1: (a + b) / 2 + (p - (a + b) / 2) * h; o.tubo([k(q) for q in (a, e, b, e * V([-1, 1, 1]), a, e)][:5], .0042, "cordon", 6)
    for s in DOS:
        for i in range(3): t0, t1 = .5 + .09 * i, .545 + .09 * i; A = lambda t, u: (V([0, -.062, .062]) * (1 - t) + V([0, -.372, .184]) * t) * (1 - u) + (V([.028 * s, -.094, .014]) * (1 - t) + V([0, -.372, .184]) * t) * u + V([s * .0012, 0, .0012]); o.malla([A(t0, .12), A(t0, .92), A(t1, .92), A(t1, .12)], [(0, 1, 2, 3)[::-s]], "peligro")
        for a, b in (((.052, .05, .004), (.018, .053, -.05)), ((.052, -.05, .004), (.018, -.053, -.05))):
            for i in range(4): t = (i + .5) / 4; q = V(a) * (1 - t) + V(b) * t; o.bulon(q * V([s, 1, 1]), (s * .84, 0, -.54), "acero", .0032, .0022)
    # panza: quilla, farol y las patas de grulla
    o.torno((0, .0, -.0705), [(.0225, .012), (.0235, -.003), (.0205, -.007), (.0185, -.006)][::-1], "oro", "z", 16, tapas=False); o.torno((0, .0, -.0705), [(.019, -.0055), (.012, -.0085), (.0004, -.0095)][::-1], "luz", "z", 16, tapas=False)
    for s in DOS:
        A, B, C = V([s * .027, -.052, -.036]), V([s * .036, -.112, -.082]), V([s * .036, -.058, -.176]); o.tubo([A, B], .0052, "indigo", 6); o.torno((B[0], B[1], B[2]), [(.0004, -.0065), (.0078, -.006), (.0078, .006), (.0004, .0065)], "oro", "x", 8, tapas=False); o.tubo([B, C], .0036, "acero", 6); o.torno(C, [(.0004, -.004), (.006, -.003), (.006, .003), (.0004, .004)], "oro", "x", 7, tapas=False)
        for a, L in ((-32, .05), (0, .056), (32, .05), (180, .026)): w = math.radians(a); g = C + V([math.sin(w) * L, math.cos(w) * L, -.014]); cuerno(o, [C, C + (g - C) * V([.6, .6, .35]), g], [.0036, .003, .0008], "acero", 5)
    # -- ala derecha: el origen es la bisagra, aletea sobre Y
    o = T.en("dron", "ala"); z = lambda x, y: .022 - .075 * (x - .15) + .02 * (y - .1); P = [(.004, .092, 0), (.004, -.092, 0), (.15, .108, z(.15, .108)), (.15, -.112, z(.15, -.112)), (.265, .062, z(.265, .062)), (.255, -.118, z(.255, -.118)), (.395, -.03, -.026), (.082, -.002, .036)]
    pliego(o, P, [(0, 2, 7), (0, 7, 1), (1, 7, 3), (2, 3, 7), (2, 4, 5, 3), (4, 6, 5)], .0042, [J, I, J, I, I, J], [J, I, J, I, I, J], .0032)
    # plumas: un acordeón de chapa que sale de abajo del borde de fuga
    n = 5; BF = lambda t: (V([.012, -.078, -.0062]) * (1 - t / .56) + V([.15, -.098, z(.15, -.112) - .0062]) * (t / .56) if t < .56 else V([.15, -.098, z(.15, -.112) - .0062]) * (1 - (t - .56) / .44) + V([.262, -.1, z(.255, -.118) - .0062]) * ((t - .56) / .44)); Q, G = [], []
    for i in range(n + 1): Q.append(BF(i / n) + V([0, 0, -.004]))
    for i in range(n): t = (i + .5) / n; Q += [BF(t) + V([0, 0, .0036]), BF(t) + V([.03 + .03 * t, -.082 + .03 * t, -.006 - .004 * t])]; G += [(i, n + 1 + 2 * i, n + 2 + 2 * i), (n + 1 + 2 * i, i + 1, n + 2 + 2 * i)]
    pliego(o, Q, G, .0026, [I, J] * n, [J, I] * n, .0022)
    # el sol: arriba solo, abajo con el sello de la Casa
    a, b = V([1, 0, -.075]), V([0, 1, .02]); a /= np.linalg.norm(a); b = b - a * (a @ b); b /= np.linalg.norm(b); w = np.cross(a, b); c = V([.203, -.018, z(.203, -.018)]); disco(o, c + w * .0002, a, b, .043, "sol", .0016, 28, "oro"); disco(o, c - w * .0044, b, a, .046, "sol", .0016, 28, "oro"); mon(o, c - w * .0062, b, a, .034, "insignia", .0003, 8)
    # herrajes: el tubo de la bisagra, la varilla que empuja y remaches
    o.tubo([(0, -.044, 0), (0, .044, 0)], .0092, "oro", 8); [o.caja((.012, y, -.001), (.026, .02, .007), "grafito", b=.0015) for y in (-.03, .03)]; o.torno((.05, 0, .006), [(.0004, -.008), (.0068, -.007), (.0068, .007), (.0004, .008)], "oro", "y", 8, tapas=False); [o.tubo([(.012, y, -.012), (.05, y * .3, .006)], .0036, "acero", 6) for y in (-.024, .024)]


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
