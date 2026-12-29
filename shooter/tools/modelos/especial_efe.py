"""Arma especial y dron de la EFE: el lanzallamas Ceibo y el Torito.

El Ceibo es un tronco vivo: trompa de corteza anillada como la de un tapir, boca de quitina con los labios quemados y una pavesa
siempre prendida en la punta; la savia baja de una vaina de semilla que va en la espalda, por una manguera de tendón. El Torito es
un escarabajo de bioacero que vuela con las tapas abiertas en V; la panza late en ámbar.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cerrar
from armas import MATS_EFE, prisma, guardamonte, gatillo, en_piel
from efe_infantes import suave

MATS = {k: dict(v) for k, v in MATS_EFE.items() if k not in ("tela", "guante", "laton")}
MATS["corteza"].update(c=(74, 52, 34), c2=(46, 33, 23), cm=1.1, cb=.2, r=.78, g=.55, fi=(142, 104, 62))
MATS.update(
    raiz=dict(c=(110, 74, 44), c2=(74, 48, 29), cm=1.5, cu=.5, cb=.3, r=.42, me=0., g=.45, s=1., ba=0., fi=(170, 126, 76)),         # raíz pulida por las manos
    quitina=dict(c=(44, 84, 50), c2=(30, 60, 46), cm=.35, cu=.5, cb=.3, r=.32, me=.3, g=.5, s=.7, ba=0., fi=(168, 158, 96)),       # tapas de bioacero: verde con brillo de bronce
    quemado=dict(c=(34, 28, 24), c2=(62, 38, 24), cm=1.3, cu=.4, cb=.3, r=.72, me=.1, g=.5, s=.8, ba=0., fi=(128, 72, 34)),
    ambar=dict(c=(168, 78, 14), c2=(104, 42, 10), cm=1., cu=.5, cb=.4, r=.24, me=0., g=0., s=.3, ba=0., em=.26),                # savia que se ve a través de la vaina
    semilla=dict(c=(226, 136, 34), c2=(192, 96, 20), cm=1.4, cu=.5, cb=.4, r=.24, me=0., g=0., s=.15, ba=0., em=.42),               # las semillas encendidas adentro
    brasa=dict(c=(255, 122, 34), r=.5, g=0., s=0., ba=0., em=.5),
    tendon=dict(c=(158, 116, 82), c2=(126, 84, 60), cm=1.6, cu=.5, cb=.3, r=.5, me=0., g=.3, s=.9, ba=0., fi=(206, 168, 126)),
    velo=dict(c=(196, 184, 112), c2=(140, 158, 92), cm=.45, cu=.5, cb=.6, r=.44, me=.0, g=0., s=.1, ba=0., em=.22),
)
MATS["savia"].update(c=(234, 152, 48)); MATS["luz"].update(c=(255, 162, 56))
DOS = (1, -1)


# -- formas ------------------------------------------------------------------------------------------------
class Eje:
    """Una curva con su marco, sin torsión: `p(t, ang, r)` da el punto a r del eje en el ángulo ang (0 = derecha, 90 = arriba)."""
    def __init__(s, pts, k=8, arriba=(0, 0, 1)):
        s.P = V(suave(pts, k)); D = np.gradient(s.P, axis=0); s.D = D / np.linalg.norm(D, axis=1, keepdims=True); u = V(arriba, float); s.U, s.W = [], []
        if abs(u @ s.D[0]) > .95: u = V([0, 1., 0])
        for d in s.D: u = u - d * (u @ d); u = u / np.linalg.norm(u); s.U.append(u); s.W.append(np.cross(d, u))
        s.U, s.W = V(s.U), V(s.W); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.P, axis=0), axis=1))]; s.T = L / L[-1]; s.L = L[-1]

    def en(s, A, t): return V([np.interp(t, s.T, A[:, i]) for i in range(3)])

    def p(s, t, ang=0., r=0.): a = math.radians(ang); return s.en(s.P, t) + (s.en(s.W, t) * math.cos(a) + s.en(s.U, t) * math.sin(a)) * r


def tejer(o, filas, m):
    """Tubo cerrado por anillos de puntos con el mismo largo."""
    n, k = len(filas[0]), len(filas); cerrar(o, [p for f in filas for p in f], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple((k - 1) * n + i for i in range(n))], m)


def manga(o, e, secs, m, n=10, fase=.5): tejer(o, [[e.p(t, 360 * (i + fase) / n, r) for i in range(n)] for t, r in secs], m)


def rama(o, pts, r, m, n=6, q=6):
    """Rama que se afina: r es la lista de radios repartidos sobre la curva, en q tramos."""
    manga(o, Eje(pts), [(t, float(np.interp(t, np.linspace(0, 1, len(r)), r))) for t in np.linspace(0, 1, q + 1)], m, n)


def normal(f, a, b, c=None, h=2e-3):
    n = np.cross(V(f(a + h, b)) - V(f(a - h, b)), V(f(a, b + h)) - V(f(a, b - h))); n /= max(np.linalg.norm(n), 1e-12); return -n if c is not None and n @ (V(f(a, b)) - V(c)) < 0 else n


def lamina(o, f, N, K, g, m, lados=(1,), filo=.35, u=(-1, 1), v=(0, 1), c=None):
    """Chapa curva cerrada sobre la superficie f(u, v), de espesor g hacia adentro y canto matado. Afuera es du x dv, o lo que se aleja de c.
    `lados` la espeja en x. m puede ser una función (cara de afuera, fila) -> material."""
    Q = [(u[0] + (u[1] - u[0]) * i / N, v[0] + (v[1] - v[0]) * j / K) for j in range(K + 1) for i in range(N + 1)]; P = V([f(a, b) for a, b in Q], float); n = V([normal(f, a, b, c) for a, b in Q])
    e = np.full((K + 1, N + 1), g); e[0] = e[-1] = g * filo; e[:, 0] = e[:, -1] = g * filo; A = np.concatenate([P, P - n * e.reshape(-1, 1)]); q = lambda c, j, i: (c * (K + 1) + j) * (N + 1) + i
    F = [(q(c, j, i), q(c, j, i + 1), q(c, j + 1, i + 1), q(c, j + 1, i))[::1 if c else -1] for c in (0, 1) for j in range(K) for i in range(N)] + [(q(0, j, i), q(1, j, i), q(1, j + 1, i), q(0, j + 1, i))[::-1 if i else 1] for j in range(K) for i in (0, N)] + [(q(0, j, i), q(0, j, i + 1), q(1, j, i + 1), q(1, j, i))[::-1 if j else 1] for i in range(N) for j in (0, K)]
    if not callable(m): [cerrar(o, A * V([s, 1, 1]), F, m) for s in lados]; return
    X = [(c, j) for c in (1, 0) for j in range(K) for i in range(N)] + [(1, j) for j in range(K) for i in (0, N)] + [(1, j) for i in range(N) for j in (0, K - 1)]; vol = sum(A[q[0]] @ np.cross(A[q[i]], A[q[i + 1]]) for q in F for i in (1, 2))
    for s in lados: [o.malla(A * V([s, 1, 1]), [q[::-1] if (vol < 0) != (s < 0) else q for q, x in zip(F, X) if m(*x) == k], k) for k in dict.fromkeys(m(*x) for x in X)]


def cresta(o, f, pts, r, m, lados=(1,), c=None, hondo=.4):
    """Nervio de dos caras por puntos (u, v) de la superficie f: el horneado le redondea el filo. r puede ser una lista (se afina)."""
    P = V([f(a, b) for a, b in pts], float); k = len(P); R = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(r)), r) if isinstance(r, (list, tuple)) else np.full(k, r); W = []
    for i, (a, b) in enumerate(pts): n = normal(f, a, b, c); d = P[min(i + 1, k - 1)] - P[max(i - 1, 0)]; s = np.cross(d, n); s /= np.linalg.norm(s); W += [P[i] - s * R[i] * 1.1 - n * R[i] * hondo, P[i] + n * R[i], P[i] + s * R[i] * 1.1 - n * R[i] * hondo]
    F = [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for i in range(k - 1) for j in (0, 1)]; W = V(W)
    q = F[0]; x = np.cross(W[q[1]] - W[q[0]], W[q[2]] - W[q[0]]); n0 = normal(f, *pts[0], c); F = [z[::-1] for z in F] if x @ n0 < 0 else F
    for s in lados: o.malla(W * V([s, 1, 1]), F if s > 0 else [z[::-1] for z in F], m)


def tira(a, b, k, comba=0.): return [(a[0] + (b[0] - a[0]) * t + comba * math.sin(math.pi * t), a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, k + 1)]


def contorno(N, K): return [(-1 + 2 * i / N, 0) for i in range(N)] + [(1, j / K) for j in range(K)] + [(1 - 2 * i / N, 1) for i in range(N)] + [(-1, 1 - j / K) for j in range(K + 1)]


def gota(o, f, u, v, a, b, m, c=None, alto=.0012, n=8):
    """Bulto ovalado apoyado sobre la superficie f."""
    P = [(u + a * math.cos(w), v + b * math.sin(w)) for w in (2 * math.pi * i / n for i in range(n))]; q = [(u + a * .62 * math.cos(w), v + b * .62 * math.sin(w)) for w in (2 * math.pi * i / n for i in range(n))]; X = [V(f(*x)) - normal(f, *x, c) * .0004 for x in P] + [V(f(*x)) + normal(f, *x, c) * alto for x in q]
    cerrar(o, X, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n)), tuple(range(n - 1, -1, -1))], m)


def laurel(o, f, u, v, R, m="laurel", lados=(1,), c=None, hojas=6, alto=.0011):
    """El laurel del Imperio pegado a la superficie f; R en metros."""
    h = 2e-3; O = V(f(u, v)); a = np.linalg.norm(V(f(u + h, v)) - O) / h; b = np.linalg.norm(V(f(u, v + h)) - O) / h; q = lambda x, y, d: (lambda s, t: V(f(s, t)) + normal(f, s, t, c) * d)(u + x * R / a, v + y * R / b)
    for l in DOS:
        for i in range(hojas):
            g = l * math.radians(16 + i * 140 / (hojas - 1)) + math.pi
            for d in (30, -36):
                w = g + l * (math.pi / 2 + math.radians(d)); D, S = V([math.cos(w), math.sin(w)]), V([-math.sin(w), math.cos(w)]); B = V([math.cos(g), math.sin(g)]); L, A = .46, .125; P = [B, B + D * L * .42 - S * A, B + D * L, B + D * L * .42 + S * A]; X = [q(*p, .0003) for p in P] + [q(*(B + D * L * .45), alto)]; T = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]; k = normal(f, u, v, c) @ np.cross(X[1] - X[0], X[4] - X[0]) < 0
                for s in lados: o.malla(V(X) * V([s, 1, 1]), [t[::-1] for t in T] if k != (s < 0) else T, m)


def espina(o, p, d, h, r, m="raiz", n=4):
    """Púa de ceibo: cono corto apoyado en la corteza."""
    p, d = V(p, float), V(d, float); d = d / np.linalg.norm(d); a = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a)
    cerrar(o, [p - d * r * .4 + (a * math.cos(w) + b * math.sin(w)) * r for w in (2 * math.pi * i / n for i in range(n))] + [p + d * h], [(i, (i + 1) % n, n) for i in range(n)] + [tuple(range(n - 1, -1, -1))], m)


def tendon(o, pts, r, vueltas=1.1, q=10):
    """Manguera de tendón: tres hebras retorcidas (sección de tres lóbulos que gira) y un anillo de bronce en cada punta."""
    e = Eje(pts); tejer(o, [[e.p(t, 360 * vueltas * t + 40 * i, r * (1.08, .98, .74)[i % 3]) for i in range(9)] for t in np.linspace(0, 1, q + 1)], "tendon")
    for t in (.0, .94): manga(o, e, [(t, r * 1.3), (t + .012, r * 1.45), (t + .06, r * 1.4)], "bronce", 7)


def aro(o, y, z, r, L=.012, d=.0035, m="bronce", n=15): o.torno((0, y, z), [(r - d, -L / 2), (r, -L * .3), (r, L * .3), (r - d, L / 2)], m, "y", n, tapas=False)


# -- lanzallamas Ceibo ---------------------------------------------------------------------------------------
def puno(o):
    """La empuñadura de siempre (mismas medidas que armas.empunadura), en raíz pulida."""
    L, w = .108, .031; S = [(-L, 0, .002, w * .52, .0275), (-L * .72, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245), (.012, 0, .001, w * .42, .024)]
    o.mover(mat(rot("x", -math.degrees(.38)), (0, -.015, .035))); piel(o, S, "raiz", 12, 2.6); f = lambda a, z: (lambda p: (p[0], p[2], p[1]))(en_piel(S, z, a, 0, 2.6)); c = (0, 0, -.05)
    for a, b, k in (((-62, .004), (30, -.098), 14), ((35, .006), (-40, -.094), -10), ((70, -.012), (82, -.1), 6)): cresta(o, f, tira(a, b, 6, k), .0026, "corteza", DOS, c)
    cresta(o, f, tira((-90, .006), (-90, -.1), 4), .005, "verde", (1,), c); [cresta(o, f, tira((90 - 34, -.026 - i * .0145), (90 + 34, -.026 - i * .0145), 2), .0028, "corteza", (1,), c) for i in range(4)]
    piel(o, [(-L - .007, 0, .002, w * .5, .027), (-L - .003, 0, .002, w * .6, .031), (-L + .004, 0, .002, w * .58, .0305)], "bronce", 10, 2.8); o.volver()


def arma(T):
    o = T.en("arma", "cuerpo"); eje = (0, .03, .072)
    CU = [(-.094, 0, .072, .011, .014), (-.074, 0, .072, .0205, .0245), (-.02, 0, .072, .0258, .03), (.04, 0, .072, .0275, .0318), (.1, 0, .073, .0268, .0296), (.148, 0, .075, .0252, .0262)]; piel(o, CU, "corteza", 18, 2.3, "y")
    # valvas de quitina a los costados, con su nervio y las venas
    hoja = lambda v: max(.16, math.sin(math.pi * (.1 + .82 * min(1, max(0, v))))) ** .55; val = lambda u, v: en_piel(CU, -.086 + .228 * v, 14 + 12 * v + u * 46 * hoja(v), .0058 + .0034 * (1 - u * u), 2.3)
    lamina(o, val, 5, 6, .0045, "quitina", DOS, c=eje); cresta(o, val, contorno(2, 6), .0021, "bronce", DOS, eje); vc = .46; laurel(o, val, .02, vc, .0118, "laurel", DOS, eje)
    cresta(o, val, tira((-.08, 0), (-.02, vc - .115), 3), [.0025, .0021], "bronce", DOS, eje); cresta(o, val, tira((.05, vc + .115), (.12, 1), 3), [.0021, .0015], "bronce", DOS, eje); cresta(o, val, [(.02 + .36 * math.sin(w), vc - .115 * math.cos(w)) for w in np.linspace(0, 2 * math.pi, 17)], .0017, "bronce", DOS, eje)
    for a, b in ((.1, .76), (.24, .82), (.62, .8), (.74, .72)): cresta(o, val, tira((.06, a), (b, a + .13), 3), [.0015, .0007], "savia", DOS, eje); cresta(o, val, tira((-.06, a), (-b, a + .12), 3), [.0015, .0008], "bronce", DOS, eje)
    # glándula de savia encima, en su jaula de nervios
    GL = [(-.052, 0, .1, .004, .004), (-.04, 0, .102, .0115, .0105), (-.01, 0, .1045, .016, .015), (.03, 0, .106, .0168, .0162), (.068, 0, .105, .0148, .0142), (.092, 0, .102, .01, .0095), (.104, 0, .1, .004, .004)]; piel(o, GL, "ambar", 14, 2.1, "y"); g = lambda a, y: en_piel(GL, y, a, .0002, 2.1); cg = (0, .02, .1); [gota(o, g, 90, y, 24, b, "semilla", cg) for y, b in ((-.007, .0125), (.031, .013), (.065, .0095))]
    for y in (-.026, .012, .05, .08): cresta(o, g, tira((-12, y), (192, y), 8), .0027, "bronce", (1,), cg)
    cresta(o, g, tira((44, -.05), (44, .102), 6, 8), .0018, "bronce", DOS, cg)
    for s in DOS: [o.torno(en_piel(CU, .118 + i * .0125, 90 - s * 24, -.001, 2.3), [(.0042, -.002), (.0036, .0026), (.0004, .0038)], "luz", "z", 7, tapas=False) for i in range(2)]
    for s in DOS: rama(o, [(s * .013, -.062, .094), (s * .0175, -.058, .111), (s * .0145, -.052, .125)], [.0036, .0032, .0012], "bronce", 5, 2)      # orejas del alza
    # bajo: guardamonte, empuñadura de raíz, medalla con el laurel
    prisma(o, [(-.056, .058), (.052, .058), (.046, .0365), (.004, .032), (-.03, .034), (-.05, .044)], .0275, "verde2", .003); guardamonte(o, -.012, .03, .034, .008, "bronce"); puno(o)
    prisma(o, [(-.06, .058), (-.03, .05), (-.034, .036), (-.057, .046)], .022, "verde", .003); o.mover(mat(None, (0, .0055, .0455))); gatillo(o, "bronce"); o.volver()
    for s in DOS: [o.bulon((s * .0137, y, z), (s, 0, 0), "bronce", .0036, .0024) for y, z in ((-.043, .0535), (-.012, .0505), (.034, .0465))]
    # culata: dos raíces que se separan y se vuelven a juntar en la cantonera
    rama(o, [(0, -.055, .082), (0, -.11, .092), (0, -.18, .086), (0, -.248, .07)], [.0145, .0125, .0112, .0125, .015], "raiz", 8, 7); rama(o, [(0, -.045, .055), (0, -.1, .034), (0, -.17, .006), (0, -.248, -.008)], [.0145, .0122, .0108, .0125, .015], "raiz", 8, 7)
    for s in DOS: rama(o, [(s * .009, -.07, .088), (s * .0125, -.13, .079), (s * .008, -.175, .046), (s * .0115, -.215, .012), (s * .007, -.248, .002)], [.0052, .0048, .0044, .0048, .0055], "raiz", 5, 7)
    piel(o, [(-.27, 0, .034, .0145, .054), (-.264, 0, .034, .0172, .0578), (-.246, 0, .034, .017, .0565)], "goma", 18, 3.2, "y"); piel(o, [(-.25, 0, .034, .0188, .059), (-.243, 0, .034, .0188, .0586), (-.237, 0, .034, .0155, .0535)], "bronce", 18, 3.2, "y"); [o.caja((0, -.2695, .004 + i * .02), (.022, .003, .009), "goma") for i in range(4)]
    tendon(o, [(.004, -.07, .066), (.012, -.115, .06), (.03, -.165, .038), (.036, -.22, .004), (.034, -.262, -.036)], .0102)
    # mango de adelante: raíz pulida con tres hebras enroscadas (la mano se cierra acá: radio .027)
    o.torno((0, 0, .075), [(.0262, .146), (.0234, .154), (.0229, .2), (.024, .262), (.0229, .33), (.0234, .378), (.0262, .386)], "raiz", "y", 14, tapas=False); f = lambda a, y: (.0236 * math.cos(a), y, .075 + .0236 * math.sin(a))
    for h in range(3): cresta(o, f, [(math.radians(120 * h + 260 * t), .153 + .226 * t) for t in np.linspace(0, 1, 12)], .0032, "corteza" if h else "savia", (1,), (0, .26, .075))
    aro(o, .149, .075, .0296); aro(o, .39, .075, .032, .014)
    # la trompa: anillos de corteza sobre una curva, que es lo que se dobla
    E = Eje([(0, .39, .075), (0, .45, .0705), (0, .51, .0665), (0, .57, .0695), (0, .625, .0775), (0, .662, .083)]); R = lambda t: float(np.interp(t, (0, .12, .3, .6, .85, 1), (.0305, .0375, .038, .0322, .0288, .0315))); n = 12; S = []
    for i in range(n): S += [((i + .06) / n, R(i / n) * .9), ((i + .86) / n, R((i + .8) / n) * 1.05)]
    manga(o, E, S, "corteza", 12)
    # tres escamas de quitina montadas sobre el lomo
    for a, b in ((.05, .38), (.3, .62), (.55, .86)):
        f = lambda u, v, a=a, b=b: E.p(a + (b - a) * (v + .16 * (1 - u * u) * v), 90 - u * (62 - 8 * v), R(a + (b - a) * v) + .0036 + .0066 * v); ce = E.p(a); lamina(o, f, 5, 2, .0042, "quitina", c=ce); cresta(o, f, tira((-1, .99), (1, .99), 5), .0024, "bronce", (1,), ce); cresta(o, f, tira((0, .04), (0, 1), 3), .0024, "bronce", (1,), ce); [cresta(o, f, tira((s * .3, .2), (s * .62, .94), 2), .0012, "savia", (1,), ce) for s in DOS]
    for t, a in ((.17, -12), (.25, 196), (.33, -40), (.48, 212), (.56, -8), (.64, 194), (.72, -36), (.33, 262), (.56, 282), (.79, 258), (.25, 236), (.41, -66), (.87, -14), (.87, 206)): p = E.p(t, a, R(t) * 1.0); espina(o, p, p - E.p(t), .0135 if t < .6 else .0105, .0056)
    # boca: collar, garganta con brasa y cinco labios que se queman en la punta
    y0, zb = .66, .0832; aro(o, y0, zb, .0365, .017, .0055); o.torno((0, y0, zb), [(.031, .013), (.0275, .011), (.0245, .0045)], "quemado", "y", 14, tapas=False); o.torno((0, y0, zb), [(.026, .0045), (.0125, .0065)], "brasa", "y", 14, tapas=False); o.torno((0, y0, zb), [(.0165, .004), (.0165, .009), (.0128, .016), (.0135, .024), (.0098, .0245), (.0088, .012)], "bronce", "y", 12, tapas=False); o.cil((0, y0 + .012, zb), .0092, .002, "negro", "y", 9)
    for k in range(5):
        f = lambda u, v, g=54 + 72 * k: (lambda r, a, y: (r * math.cos(a), y, zb + r * math.sin(a)))(.0295 + .006 * v + .021 * max(v, 0) ** 2.6 + .003 * u * u * v, math.radians(g + u * 38 * (1 - .1 * v - .62 * max(v, 0) ** 5)), y0 + .002 + .066 * math.sin(1.38 * v) / math.sin(1.38) - .008 * u * u * v); cb = (0, y0 + .03, zb)
        lamina(o, f, 4, 5, .0046, lambda cara, j: "quitina" if cara and j < 3 else "quemado", c=cb, filo=.6); cresta(o, f, tira((0, .02), (0, .8), 3), [.0032, .0024, .0008], "bronce", (1,), cb); o.tubo([f(u, 1.) for u in (-1, -.5, 0, .5, 1)], .0017, "brasa", 4)
    # la pavesa: un zarcillo que sale del lomo y sostiene la gota encendida delante de la boca
    rama(o, [(0, .588, .109), (0, .626, .1295), (0, .672, .1395), (0, .712, .1345), (0, .73, .121)], [.0062, .0052, .0042, .0034, .003], "raiz", 6, 7); o.torno((0, .7315, .117), [(.0056, -.0024), (.0066, -.0012), (.0058, .003), (.0022, .0075)], "bronce", "z", 9, tapas=False)
    o.torno((0, .7315, .1085), [(.0006, -.0092), (.0046, -.0062), (.0068, -.0008), (.0058, .0042), (.0028, .0085)], "luz", "z", 9, tapas=False)
    for s in DOS: rama(o, [(s * .017, .597, .1), (s * .0135, .63, .1175), (s * .003, .662, .1345)], [.0036, .003, .0018], "raiz", 4, 3)
    for s in DOS: rama(o, [(s * .017, .392, .1), (s * .0215, .394, .117), (s * .0165, .398, .131)], [.0038, .0032, .0012], "bronce", 5, 2)      # guion: dos cuernitos que dejan libre el centro
    vaina(T.en("arma", "mochila"))


def vaina(o):
    """La vaina de semilla de la espalda. Origen en el contacto con la espalda; crece hacia -Y."""
    c = -.112; P = [(-.2, 0, c, .014, .012), (-.18, 0, c, .046, .036), (-.13, 0, c, .084, .058), (-.05, 0, c, .104, .07), (.04, 0, c, .098, .067), (.115, 0, c, .074, .053), (.165, 0, c, .044, .034), (.19, 0, c, .018, .016)]; ce = (0, c, 0)
    I = lambda z: [float(np.interp(z, [p[0] for p in P], [p[k] for p in P])) for k in (3, 4)]; Q = []
    for z in np.linspace(-.17, .165, 10): a, b = I(z); q = .955 * (1 + .045 * math.cos((z + .17) / .335 * math.pi * 6 + math.pi)); Q.append((z, 0, c, a * q, b * q))
    piel(o, Q, "ambar", 12, 2.1); fq = lambda g, z: (lambda q: (q[0], q[2], q[1]))(en_piel([(z_, x, y, a, b) for z_, x, y, a, b in Q], z, g, 0, 2.1)); [gota(o, fq, 270 + g, z, 19, .031, "semilla", ce, .0022, 10) for g, z in ((-7, -.082), (8, -.012), (-7, .058), (4, .118))]
    # dos valvas que dejan una hendija: por ahí se ve bajar la savia
    pt = lambda z, g, d: (lambda a, b, w: ((a + d) * math.cos(w), c + (b + d) * math.sin(w), z))(*I(z), math.radians(g)); ab = lambda v: 9 + 31 * math.sin(math.pi * (.04 + .92 * min(1, max(0, v)))) ** .8; f = lambda u, v: pt(-.19 + .366 * v, 270 + ab(v) + (u + 1) / 2 * (178 - ab(v)), .003 + .004 * math.sin(math.pi * v))
    lamina(o, f, 6, 6, .007, "quitina", DOS, c=ce, v=(.04, .96)); cresta(o, f, tira((-1, .03), (-1, .97), 9), .0062, "bronce", DOS, ce, 1.2)
    for a, b in ((.1, .3), (.3, .52), (.5, .7), (.68, .84)): cresta(o, f, [(-1 + 1.5 * t, a + (b - a) * t ** 1.4) for t in np.linspace(0, 1, 5)], [.004, .0032, .0016], "bronce", DOS, ce)
    for a, b in ((.2, .4), (.42, .6), (.62, .77)): cresta(o, f, [(-.92 + 1.1 * t, a + (b - a) * t ** 1.4) for t in np.linspace(0, 1, 4)], [.0024, .0012], "savia", DOS, ce)
    fs = lambda t, z: pt(z + .007 * math.cos(math.pi * t), 270 + t * (ab((z + .19) / .366) + 3), .0045 + .003 * (1 - t * t)); [cresta(o, fs, tira((-1, z), (1, z), 6), .0036, "tendon", (1,), ce, .9) for z in (-.117, -.047, .023, .09)]      # costuras de tendón que cruzan la hendija
    # cuenco y tallo de corteza con púas, hojas nuevas arriba
    piel(o, [(-.212, 0, c, .02, .018), (-.196, 0, c, .044, .036), (-.165, 0, c, .066, .05), (-.142, 0, c, .084, .062), (-.136, 0, c, .08, .058)], "corteza", 12, 2.1); piel(o, [(.142, 0, c, .066, .05), (.15, 0, c, .068, .052), (.178, 0, c, .042, .036), (.196, 0, c, .024, .022)], "corteza", 12, 2.1); rama(o, [(0, c, .185), (.004, c - .004, .212), (.018, c - .008, .236)], [.02, .0135, .0095], "corteza", 7, 4); o.torno((0, c, .197), [(.021, -.005), (.0255, -.003), (.0255, .003), (.021, .005)], "bronce", "z", 12, tapas=False)
    for z, g in ((-.17, 238), (-.158, 300), (-.175, 330), (-.16, 205), (-.186, 268), (.158, 225), (.162, 315), (.156, 268)): p = V(pt(z, g, .004)); espina(o, p, (math.cos(math.radians(g)), math.sin(math.radians(g)), -.15), .018, .0072)
    for d, l in (((.6, -.5, .5), .062), ((-.75, -.35, .45), .05)): d = V(d) / np.linalg.norm(d); s = np.cross(d, [0, 0, 1.]); s /= np.linalg.norm(s); b = V([.006, c - .006, .214]); lamina(o, lambda u, v: b + d * l * v + s * u * l * .3 * math.sin(math.pi * (.06 + .9 * v)) + V([0, 0, .012 * math.sin(math.pi * v) - .006 * abs(u)]), 2, 3, .0022, "verde")
    # armazón de raíces contra la espalda, almohadillas y correas
    for s in DOS: rama(o, [(s * .05, -.03, .185), (s * .082, -.022, .1), (s * .072, -.02, -.02), (s * .086, -.022, -.13), (s * .05, -.034, -.195)], [.01, .0115, .0105, .0115, .01], "raiz", 5, 8); piel(o, [(-.13, s * .066, -.009, .021, .007), (-.12, s * .066, -.009, .028, .0095), (.13, s * .066, -.009, .028, .0095), (.14, s * .066, -.009, .021, .007)], "goma", 8, 3.)
    for z, w in ((.1, .076), (-.1, .08)): rama(o, [(-w, -.026, z), (0, -.052, z + .006), (w, -.026, z)], [.0085, .0105, .0085], "raiz", 5, 3)
    for s in DOS: o.caja((s * .072, -.004, .176), (.036, .008, .03), "corteza"); o.caja((s * .072, -.0085, .162), (.042, .006, .008), "bronce"); o.caja((s * .078, -.004, -.158), (.03, .008, .026), "corteza")
    o.torno((0, c, -.212), [(.012, -.016), (.0185, -.012), (.0205, 0), (.0185, .006)], "bronce", "z", 12); tendon(o, [(0, c, -.222), (.03, c + .004, -.244), (.085, c + .024, -.238), (.128, c + .058, -.19), (.142, c + .09, -.128)], .0118, 1.2)
    laurel(o, f, -.42, .5, .0215, "laurel", DOS, ce, 6, .002)


# -- Torito --------------------------------------------------------------------------------------------------
def dron(T):
    o = T.en("dron", "cuerpo"); c = (0, 0, 0)
    AB = [(-.186, 0, .0, .014, .012), (-.176, 0, .0, .036, .03), (-.155, 0, .001, .058, .044), (-.12, 0, .002, .078, .057), (-.06, 0, .004, .094, .066), (.0, 0, .004, .09, .064), (.05, 0, .004, .076, .054)]; piel(o, AB[1:], "ambar", 16, 2.2, "y")
    # panza: placas de quitina que se pisan, con la savia latiendo entre una y otra; la última cierra la cola
    for i in range(5): f = lambda u, v, y0=-.142 + i * .038: en_piel(AB, y0 + .0305 * v - .005 * (1 - u * u), 270 + u * 86, .0066 + .003 * (1 - v), 2.2); lamina(o, f, 8, 1, .006, "quitina", c=c); cresta(o, f, tira((-1, .04), (1, .04), 8), .0026, "bronce", (1,), c)
    piel(o, [(-.193, 0, .0, .014, .012), (-.183, 0, .0, .043, .036), (-.165, 0, .001, .06, .0465), (-.15, 0, .001, .0675, .052), (-.147, 0, .001, .062, .047)], "quitina", 16, 2.2, "y"); cresta(o, lambda a, y: en_piel(AB, y, a, .0072, 2.2), tira((-90, -.149), (270, -.149), 18), .0028, "bronce", (1,), (0, -.1, 0)); espina(o, (0, -.188, 0), (0, -1, .15), .034, .0095, "raiz", 6)
    piel(o, [(-.09, 0, -.071, .01, .005), (-.076, 0, -.0755, .021, .008), (-.05, 0, -.078, .027, .0104), (-.024, 0, -.0755, .021, .008), (-.01, 0, -.071, .01, .005)], "luz", 12, 2.1, "y"); cresta(o, lambda a, r: ((.0245 + r) * math.cos(a), -.05 + (.041 + r) * math.sin(a), -.0735), [(2 * math.pi * i / 16, .004) for i in range(17)], .0052, "bronce", (1,), (0, -.05, 0), 1.2)
    # lomo a la vista bajo las tapas
    for i in range(4): f = lambda u, v, y0=-.142 + i * .042: en_piel(AB, y0 + .038 * v, 90 + u * 84, .0052 + .0034 * (1 - v), 2.2); lamina(o, f, 8, 1, .005, "verde2", c=c)
    cresta(o, lambda a, y: en_piel(AB, y, a, .006, 2.2), tira((90, -.15), (90, .02), 5), .0062, "bronce", (1,), c, 1.)
    # coraza del cuello, con dos puntas
    CO = [(.03, 0, .01, .066, .05), (.045, 0, .011, .096, .068), (.075, 0, .01, .098, .07), (.108, 0, .006, .084, .06), (.132, 0, .002, .062, .045), (.14, 0, .0, .046, .034)]; piel(o, CO, "quitina", 20, 2.3, "y"); co = lambda a, y: en_piel(CO, y, a, .0002, 2.3); cc = (0, .08, 0)
    [cresta(o, co, tira((-60, y), (240, y), 16), .0042, "bronce", (1,), cc) for y in (.047, .131)]; cresta(o, co, [(90 - a, y) for y, a in ((.047, 30), (.066, 22), (.09, 21), (.112, 28), (.131, 46))], .0028, "bronce", DOS, cc); cresta(o, co, [(90 - a, y) for y, a in ((.05, 70), (.07, 56), (.092, 52), (.128, 74))], .0018, "savia", DOS, cc)
    cresta(o, co, tira((270, .05), (270, .128), 4), [.0062, .0046], "bronce", (1,), cc, 1.); [cresta(o, co, tira((270 + 6, y), (270 + 40, y + d), 3), [.0032, .0018], "bronce", DOS, cc) for y, d in ((.066, -.014), (.09, .008), (.112, .014))]
    for s in DOS: rama(o, [(s * .04, .1, .056), (s * .046, .128, .07), (s * .038, .152, .076)], [.011, .0072, .0012], "raiz", 6, 3)
    laurel(o, lambda u, v: co(90 - u, v), 0, .088, .0165, "laurel", (1,), cc, 7, .0016)
    # cabeza de toro: cuerno, ojos y mandíbulas
    piel(o, [(.128, 0, -.004, .04, .031), (.15, 0, -.006, .05, .037), (.176, 0, -.008, .046, .033), (.196, 0, -.01, .032, .023), (.206, 0, -.011, .018, .012)], "verde", 16, 2.3, "y"); rama(o, [(0, .168, .018), (0, .2, .044), (0, .212, .084), (0, .196, .122)], [.017, .0135, .0095, .0016], "raiz", 8, 7); o.torno((0, .17, .02), [(.021, -.004), (.022, .002), (.017, .008)], "bronce", "z", 10, tapas=False)
    for s in DOS:
        piel(o, [(.146, s * .044, .0, .008, .009), (.153, s * .047, .0005, .013, .0145), (.165, s * .047, .0005, .0135, .0155), (.175, s * .042, .0, .009, .01)], "luz", 9, 2.1, "y"); o.tubo([(s * .05, .143, .013), (s * .06, .16, .0165), (s * .052, .179, .011)], .003, "bronce", 4)
        rama(o, [(s * .022, .196, -.018), (s * .03, .218, -.022), (s * .012, .234, -.024)], [.006, .0052, .0014], "bronce", 5, 3); rama(o, [(s * .03, .186, .004), (s * .056, .214, .02), (s * .086, .226, .012)], [.0026, .0022, .0038], "bronce", 4, 3); o.torno((s * .052, .028, .06), [(.013, -.008), (.0165, 0), (.013, .008)], "bronce", "y", 10)      # hombro donde calzan la tapa y el velo
        for y, dy, L in ((.09, .05, 1.), (.02, .0, 1.1), (-.07, -.05, 1.15)):          # patas: cuelgan en vuelo
            a, b, k, d = V([s * .056, y, -.034]), V([s * .098, y + dy * .5, -.05]), V([s * .102, y + dy * 1., -.05 - .062 * L]), V([s * .086, y + dy * 1.5, -.05 - .108 * L]); rama(o, [a, (a + b) / 2 + V([0, 0, .006]), b], [.0095, .0108, .0066], "quitina", 6, 2); rama(o, [b, (b + k) / 2 + V([s * .004, 0, 0]), k], [.0068, .0062, .004], "verde", 5, 2); rama(o, [k, (k + d) / 2, d], [.0038, .003, .0024], "bronce", 4, 1)
            [espina(o, b + (k - b) * q, V([s * .9, dy * 6, -.4]), .013, .004, "bronce") for q in (.4, .72)]; [espina(o, d, V([w * .5, .3, -1]), .019, .003, "bronce", 3) for w in DOS]
    # tapa de quitina: acostada hacia +X, comba arriba, con la cara vuelta un poco al frente; en la forma se levanta en V. Por dentro lleva costillas: es lo que se ve desde el piso
    L = .285; G = mat(rot("x", -34))[:3, :3]; lim = lambda v: min(1., max(0., v)); largo = lambda v: 1 - (1 - lim(v)) ** 1.5; ovalo = lambda x, e=2.5, a=.86: max(.014, 1 - abs(2 * x ** a - 1) ** e) ** (1 / e)
    def tapa(u, v): x = largo(v); w = ovalo(.07 + .93 * x); return tuple(G @ V([L * x, u * .061 * w - .012 * x - .034 * x * x, .038 * w * (1 - .8 * u * u) - .008]))
    ct, ci = (.14, 0, -1), (.14, 0, 1); dentro = lambda u, v: V(tapa(u, v)) - normal(tapa, u, v, ct) * .0052; eje = lambda v: .2 - .26 * v
    o = T.en("dron", "ala"); lamina(o, tapa, 6, 9, .0055, "quitina", c=ct); o.tubo([tapa(a, b) for a, b in contorno(4, 10)], .0034, "bronce", 4)
    for f, k, r in ((tapa, ct, .0042), (dentro, ci, .0046)): cresta(o, f, [(eje(v), v) for v in np.linspace(.0, .97, 8)], [r, r * .8, r * .5], "bronce", (1,), k)
    for a, b, u in ((.08, .24, .8), (.26, .42, .84), (.44, .6, .8), (.14, .3, -.8), (.32, .48, -.82)): cresta(o, tapa, tira((eje(a), a), (u, b), 4), [.0026, .0012], "bronce", (1,), ct); cresta(o, dentro, tira((eje(a), a), (u, b), 3), [.0034, .0016], "bronce", (1,), ci)
    for a, b, u in ((.16, .32, .7), (.35, .5, .7), (.23, .38, -.68)): cresta(o, tapa, tira((eje(a), a), (u, b), 3), [.0019, .001], "savia", (1,), ct); cresta(o, dentro, tira((eje(a), a), (u, b), 2), [.0026, .0012], "savia", (1,), ci)
    o.torno((.0, .0, -.002), [(.0005, -.013), (.0105, -.011), (.0135, 0), (.0105, .011), (.0005, .013)], "bronce", "y", 9, tapas=False)
    # velo: el ala fina que vibra debajo
    o = T.en("dron", "velo"); W = .33
    def velo(u, v): x = largo(v); return (W * x, .012 - .05 * x * x + u * .058 * ovalo(.05 + .95 * x, 2.3, .62), .006 * math.sin(math.pi * x) + .003 * math.sin(6 * u + 9 * x))
    vena = lambda P, r, n=4: o.tubo([V(velo(a, b)) - V([0, 0, .0009]) for a, b in P], r, "bronce", n)
    lamina(o, velo, 5, 8, .0018, "velo", c=(.1, 0, -1)); vena(tira((1, 0), (1, 1), 8), .0034); vena(tira((-1, .1), (-1, 1), 6), .0016, 3); [vena(tira((.7, .02), (.7 - k, .02 + e), 5), .0018, 3) for k, e in ((.35, .94), (.9, .86), (1.35, .62), (1.55, .36))]; [vena([(a, v), (b, v + .04)], .0014, 3) for a, b, v in ((.68, .32, .3), (.36, -.12, .36), (.64, .28, .5), (.22, -.24, .5), (.6, .1, .66), (.0, -.52, .36))]
    # ojo de cámara: bolita con lente, cuelga de la garganta
    o = T.en("dron", "ojo"); o.torno((0, 0, 0), [(.0005, -.021), (.0145, -.0165), (.021, -.004), (.0165, .012)], "verde2", "y", 12, tapas=False); o.torno((0, .012, 0), [(.0165, -.004), (.0195, 0), (.0165, .005), (.0126, .0045), (.0122, .001)], "bronce", "y", 14, tapas=False); o.torno((0, .012, 0), [(.0124, .001), (.009, .0036), (.0005, .0052)], "luz", "y", 12, tapas=False); [o.cil((s * .0205, 0, 0), .006, .006, "bronce", "x", 7) for s in DOS]


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
