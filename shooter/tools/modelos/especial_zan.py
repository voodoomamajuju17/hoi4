"""Arma especial y dron de las Tierras Sin Ley (ZAN): el Electroimán de Desguace y El Ventilador. Caño galvanizado, bobina de cobre a la vista, dos
baterías de auto atadas con una cincha, el plato de la grúa colgado de tres cadenas y franjas de peligro despintadas; el dron es un ventilador de
techo encima de un motor de aspiradora, con la calavera pintada."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, cascara, tor, cerrar
import armas
from armas import prisma, empunadura, guardamonte, gatillo
from armas_gen import MATS as M0
from nas_yanakuna import caja, torno, lienzo
from efe_infantes import suave

MATS = {k: dict(M0[k]) for k in ("cuero2", "correa", "goma", "madera", "laton", "acero", "grafito", "k_blanco", "k_rojo", "cinta", "cinta_n", "venda", "negro", "vidrio", "ambar")}
for _m in MATS.values(): _m["ba"] = 0.
MATS.update(
    amarillo=dict(c=(214, 158, 36), c2=(190, 134, 32), cm=.5, cu=.5, cb=.15, r=.52, me=.1, g=.85, s=.95, ba=0., fi=(116, 82, 58), ox=.16),
    franja=dict(c=(33, 31, 29), c2=(50, 43, 38), cm=.5, cu=.45, cb=.15, r=.6, me=.1, g=.8, s=.9, ba=0., fi=(128, 88, 60)),
    galva=dict(c=(140, 145, 146), c2=(112, 119, 122), cm=1.5, cu=.5, cb=.06, r=.4, me=.65, g=.5, s=.95, ba=0., fi=(178, 178, 170), ox=.12),
    hierro=dict(c=(74, 68, 63), c2=(56, 51, 49), cm=.6, cu=.5, cb=.15, r=.52, me=.5, g=.7, s=.95, ba=0., fi=(158, 144, 126), ox=.25),
    oxido=dict(c=(122, 70, 42), c2=(82, 50, 36), cm=.4, cu=.5, cb=.12, r=.8, me=.25, g=.6, s=.95, ba=0., fi=(176, 122, 84)),
    cobre=dict(c=(206, 112, 62), c2=(176, 88, 50), cm=.3, cu=.5, cb=.2, r=.3, me=.85, g=.4, s=.85, ba=0., fi=(244, 176, 126)),
    polo=dict(c=(126, 122, 115), c2=(104, 98, 92), cm=.4, cu=.5, cb=.2, r=.34, me=.8, g=.7, s=.9, ba=0., fi=(190, 186, 176)),
    bateria=dict(c=(37, 36, 36), c2=(52, 46, 40), cm=.6, cu=.35, cb=.15, r=.62, me=0., g=.5, s=1., ba=0., fi=(112, 100, 88)),
    bateria2=dict(c=(178, 168, 142), c2=(140, 122, 92), cm=.5, cu=.4, cb=.2, r=.55, me=0., g=.4, s=1., ba=0., fi=(204, 196, 174)),
    plomo=dict(c=(134, 138, 142), c2=(160, 170, 160), cm=.2, cu=.4, cb=.2, r=.6, me=.5, g=.4, s=.8, ba=0.),
    rojo=dict(c=(168, 38, 28), c2=(140, 32, 26), cm=.6, cu=.5, cb=.2, r=.5, me=.05, g=.7, s=.9, ba=0., fi=(214, 128, 100)),
    cable=dict(c=(150, 34, 28), r=.55, me=0., g=.3, s=.9, ba=0., fi=(196, 110, 92)), cable_n=dict(c=(28, 27, 27), r=.6, me=0., g=.3, s=.9, ba=0., fi=(84, 78, 72)),
    lamina=dict(c=(112, 124, 128), c2=(96, 84, 74), cm=.4, cu=.4, cb=.1, r=.5, me=.4, g=.7, s=.95, ba=0., fi=(158, 122, 96), ox=.2),
    manguera=dict(c=(92, 92, 88), c2=(74, 73, 69), cm=.5, cu=.5, cb=.2, r=.7, me=0., g=.5, s=1., ba=0., fi=(140, 136, 126)),
    luz=dict(c=(255, 176, 66), r=.2, g=0., s=0., ba=0., em=1.))
TAU = 2 * math.pi


# -- formas ------------------------------------------------------------------------------------------------
def girado(o, c, perfil, m, eje="y", n=32, k=1, giro=0., fase=0.):
    """Superficie de revolución con un material por sector (m: lista): las franjas de peligro van en la propia chapa. giro: cuánto se tuercen, por metro."""
    s = [0.]; [s.append(s[-1] + math.dist(a, b)) for a, b in zip(perfil, perfil[1:])]; v = V([(R * math.cos(a), R * math.sin(a), Z) for (R, Z), q in zip(perfil, s) for a in (TAU * (i + fase) / n + giro * q for i in range(n))])
    v = (v[:, [2, 0, 1]] if eje == "x" else v[:, [1, 2, 0]] if eje == "y" else v) + V(c, float)
    for h in range(len(m)):
        f = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(perfil) - 1) for i in range(n) if (i // k) % len(m) == h]
        if f: o.malla(v, f, m[h])


def calco(o, F, cols, d, m):
    """Dibujo pintado: columnas (x, abajo, arriba) sobre F(x, y, d), con la cara para el lado de d."""
    L = [F(x, y, d) for x, a, b in cols for y in (a, b)]; n = V(F(cols[0][0], 0, 1.)) - V(F(cols[0][0], 0, 0.)); w = np.cross(V(L[2]) - V(L[0]), V(L[3]) - V(L[0])); f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(cols) - 1)]; o.malla(L, f if w @ n > 0 else [c[::-1] for c in f], m)


def redondo(x0, y0, rx, ry, n=8): return [(x0 + rx * math.cos(a), y0 - ry * math.sin(a), y0 + ry * math.sin(a)) for a in np.linspace(math.pi * .97, math.pi * .03, n)]


def calavera(o, F, m, m2, d=.0006):
    """Calavera de estarcido: F(x, y, d) con x, y de -1 a 1."""
    c = [(x, -.98 if abs(x) < .4 else -.42 + .3 * (abs(x) - .4), .16 + .82 * math.sqrt(max(0, 1 - (x / .84) ** 2))) for x in (-.83, -.74, -.58, -.405, -.395, -.2, 0, .2, .395, .405, .58, .74, .83)]; calco(o, F, c, d, m)
    for s in (1, -1): calco(o, F, sorted(redondo(s * .36, .08, .22, .25)), d * 2, m2)
    calco(o, F, [(-.11, -.4, -.36), (0, -.4, -.12), (.11, -.4, -.36)], d * 2, m2); [calco(o, F, [(x - .035, -.98, -.6), (x + .035, -.98, -.6)], d * 2, m2) for x in (-.2, 0, .2)]


def cano(o, pts, r, m, n=6, tapas=True):
    """Caño por una línea de puntos sin que se retuerza en las curvas (el marco se arrastra de un tramo al otro)."""
    P_ = [V(p, float) for p in pts]; N = len(P_); v = []; u = None
    for i, p in enumerate(P_):
        d = P_[min(i + 1, N - 1)] - P_[max(i - 1, 0)]; d /= np.linalg.norm(d)
        if u is None: u = np.cross(d, (0, 0, 1) if abs(d[2]) < .8 else (1, 0, 0))
        u = u - d * (u @ d); u /= np.linalg.norm(u); w = np.cross(d, u); v += [p + r * (u * math.cos(b) + w * math.sin(b)) for b in (TAU * (j + .5) / n for j in range(n))]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(N - 1) for j in range(n)]
    cerrar(o, v, f + ([tuple(range(n - 1, -1, -1)), tuple((N - 1) * n + j for j in range(n))] if tapas else []), m)


def cable(o, pts, r, m, n=5, k=2): cano(o, suave(pts, k), r, m, n)


def pelado(o, pts, r, m, a=.42, b=.6, k=2):
    """Cable con un tramo pelado: dos hilos de cobre torcidos y el forro roto."""
    P_ = [V(p) for p in suave(pts, k)]; n = len(P_); i, j = int(n * a), int(n * b) + 1; cano(o, P_[:i + 1], r, m, 5); cano(o, P_[j:], r, m, 5); Q = [P_[i] + (P_[j] - P_[i]) * t for t in np.linspace(0, 1, 6)]
    for h in (0, math.pi): o.tubo([p + r * .5 * V([math.cos(q * 1.3 + h), 0, math.sin(q * 1.3 + h)]) for q, p in enumerate(Q)], r * .5, "cobre", 3)


def eslabones(o, a, b, n, r=.0085, g=.0026, m="hierro"):
    """Cadena tirante de n eslabones, uno de canto y uno de plano."""
    a, b = V(a, float), V(b, float); t = (b - a) / n; L = np.linalg.norm(t); t /= L; u = np.cross(t, (.3, .1, 1)); u /= np.linalg.norm(u); w = np.cross(t, u); K = 6
    for i in range(n):
        c, q = a + (b - a) * (i + .5) / n, (u, w)[i % 2]; v = []; p = np.cross(t, q)
        for h in range(K): x = TAU * (h + .5) / K; C, S = math.cos(x), math.sin(x); e = c + t * (L * .5 * C + g * 1.6 * math.copysign(1, C)) + q * r * S; d = t * C + q * S; d /= np.linalg.norm(d); v += [e + g * 1.15 * (d * math.cos(y) + p * math.sin(y)) for y in (TAU * j / 3 for j in range(3))]
        cerrar(o, v, [(h * 3 + j, ((h + 1) % K) * 3 + j, ((h + 1) % K) * 3 + (j + 1) % 3, h * 3 + (j + 1) % 3) for h in range(K) for j in range(3)], m)


def tuerca(o, c, d, r, h, m="acero", hueco=False):
    """Tuerca hexagonal apoyada en c, mirando a d."""
    d = V(d, float); d /= np.linalg.norm(d); a = np.cross(d, (.31, .17, 1)); a /= np.linalg.norm(a); o.mover(mat(V([a, np.cross(d, a), d]).T, c)); o.torno((0, 0, 0), [(r, 0), (r, h)], m, "z", 6)
    if hueco: o.malla([(r * .5 * math.cos(x), r * .5 * math.sin(x), h + .0002) for x in (TAU * i / 8 for i in range(8))], [tuple(range(8))], "negro")
    o.volver()


def engranaje(o, R, r, h, n, m, k=.2):
    """Rueda dentada acostada en el origen; el agujero va pintado."""
    N = n * 4; p = [((R if i % 4 in (1, 2) else R * (1 - k)) * math.cos(a), (R if i % 4 in (1, 2) else R * (1 - k)) * math.sin(a)) for i in range(N) for a in (TAU * (i + (.3, 0, 0, -.3)[i % 4]) / N,)]
    cerrar(o, [(x, y, z) for z in (-h / 2, h / 2) for x, y in p], [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)] + [tuple(range(N - 1, -1, -1)), tuple(N + i for i in range(N))], m)
    for s in (1, -1): o.torno((0, 0, 0), [(r * 1.9, s * h * .5), (r * 1.8, s * h * .72), (r * 1.1, s * h * .72)][::s], m, "z", 10, tapas=False); o.malla([(r * 1.1 * math.cos(x), s * r * 1.1 * math.sin(x), s * (h * .5 + .0004)) for x in (TAU * i / 8 for i in range(8))], [tuple(range(8))], "negro")


def fuelle(o, P_, r0, r1, m, n=12):
    """Goma en acordeón por una línea de puntos."""
    v = []
    for i, p in enumerate(P_): d = V(P_[min(i + 1, len(P_) - 1)]) - V(P_[max(i - 1, 0)]); d /= np.linalg.norm(d); u = np.cross(d, (.2, .1, 1) if abs(d[2]) < .9 else (0, 1, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); q = (r0, r1)[i % 2]; v += [V(p) + q * (u * math.cos(b) + w * math.sin(b)) for b in (TAU * j / n for j in range(n))]
    N = len(P_); cerrar(o, v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(N - 1) for j in range(n)] + [tuple(range(n)), tuple((N - 1) * n + j for j in range(n))], m)


def cuna(o, poli, w, m, x=0.):
    """Perfil (y, z) macizo de ancho w, sin chaflanes."""
    k = len(poli); cerrar(o, [(x + X, y, z) for X in (-w / 2, w / 2) for y, z in poli], [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k - 1, -1, -1)), tuple(k + i for i in range(k))], m)


def ligera(o, f, *a):
    """La misma pieza compartida con las cajitas sin chaflán (el canto lo pone el horneado), sin el graneado de los costados y con menos gajos: la tapa la mano."""
    c, p, q = o.caja, armas.piel, armas.cascara; o.caja = lambda p, d, m, b=0., **k: d[0] > .0025 and c(p, d, m, **k); armas.piel = lambda o, S, m, n, *k, **h: p(o, S, m, 14, *k, **h); armas.cascara = lambda o, S, m, a, b, e, n, *k: q(o, S, m, a, b, e, 7, *k)
    try: f(o, *a)
    finally: armas.piel, armas.cascara = p, q; del o.caja


# -- arma --------------------------------------------------------------------------------------------------
Z, R = .079, .0305                      # eje y radio del caño
PLATO = (.553, .066)                    # y, z del centro de atrás del plato
RP = .132


def bateria(o, y, L, w, h, z, m, tapa, sello, s=1):
    """Batería de auto: caja con nervios, tapa con seis tapones y los dos bornes de plomo."""
    o.caja((0, y, z + h * .43), (w, L, h * .86), m); o.caja((0, y, z + h * .93), (w + .004, L + .004, h * .14), tapa, b=.003)
    for k in (1, -1): [o.caja((k * (w / 2 + .0006), y + i * L * .4, z + h * .2), (.004, .009, h * .34), m) for i in (-1, 1)]; F = lambda X, Y, d, k=k: (k * (w / 2 + .0008 + d), y + k * X * L * .38, z + h * (.6 + .17 * Y)); calco(o, F, [(-1, -1, 1), (1, -1, 1)], .0006, sello); [calco(o, F, [(a, b, b + .28), (c, b, b + .28)], .0012, "k_blanco" if sello == "rojo" else "franja") for a, b, c in ((-.8, .45, .7), (-.8, -.08, .05), (-.8, -.7, .5), (.3, -.4, .75))]
    for i in range(6): o.torno((-s * w * .2, y - L * .38 + i * L * .152, z + h), [(.0068, 0), (.0062, .0055)], "cinta_n" if tapa != "bateria" else "rojo", "z", 6)
    for k in (1, -1): b = (s * w * .28, y + k * L * .32); o.torno((*b, z + h), [(.0078, 0), (.0064, .0145)], "plomo", "z", 7); o.caja((b[0], b[1] - k * .001, z + h + .0075), (.027, .02, .0062), "cobre" if k > 0 else "plomo"); tuerca(o, (b[0] + s * .0095, b[1], z + h + .0105), (0, 0, 1), .0042, .0036)


def mango(o):
    """La manija de costado de una amoladora."""
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175)] + [(-.0525 + i * .012 + j * .006, 0, 0, .0141 + j * .0012, .0168 + j * .0012) for i in range(4) for j in (0, 1)] + [(0, 0, 0, .0138, .0165)], "goma", 10, 2.6)
    piel(o, [(-.069, 0, 0, .013, .0155), (-.066, 0, 0, .0178, .0205), (-.058, 0, 0, .0182, .0208), (-.054, 0, 0, .0152, .0178)], "rojo", 10, 2.4); piel(o, [(-.001, 0, 0, .0165, .019), (.001, 0, 0, .0198, .0222), (.0065, 0, 0, .0196, .022)], "rojo", 10, 2.3); o.volver()


def plato(T):
    """El plato de la grúa: mira a +Y, el origen en el centro de atrás; las tres cadenas van con él."""
    o = T.en("arma", "plato"); n = 32
    o.torno((0, 0, 0), [(.026, -.012), (.031, -.009), (.034, .004), (.056, .0125)], "hierro", "y", 20)
    girado(o, (0, 0, 0), [(.054, .0118), (RP - .016, .0215), (RP - .003, .0275)], ["amarillo", "franja"], n=n, k=2, giro=5.)
    girado(o, (0, 0, 0), [(RP - .003, .0275), (RP, .031), (RP, .058)], ["amarillo", "franja"], n=n, k=2, giro=6., fase=5. * .0815 * n / TAU); o.torno((0, 0, 0), [(RP, .0575), (RP + .0038, .0592), (RP + .0034, .068), (RP - .021, .068), (RP - .0225, .057)], "polo", "y", n, tapas=False)
    for i in range(6):                      # nervios de fundición
        o.mover(mat(rot("y", 60 * i))); cuna(o, [(-.004, .031), (.0055, .036), (.0235, RP - .014), (.0085, RP - .02), (-.0045, .046)], .0075, "amarillo"); o.volver()
    N = [(RP - .022, .0555)] + [(RP - .0245 - i * .0152 - (.0075 if j else 0), .0525 + (.005 if j else 0)) for i in range(4) for j in (0, 1)] + [(.046, .052)]
    o.torno((0, 0, 0), N, "cobre", "y", 20, tapas=False); o.torno((0, 0, 0), [(.0465, .05), (.044, .067), (.0405, .0712), (.0005, .072)], "polo", "y", 18, tapas=False)
    for i in range(4): o.mover(mat(rot("y", 45 + 90 * i))); o.caja((0, .0585, .078), (.013, .008, .07), "hierro"); [tuerca(o, (0, .0622, q), (0, 1, 0), .0056, .004) for q in (.052, .104)]; o.volver()
    for g in (90, 210, 330):                # cáncamos y cadenas
        a = math.radians(g); c, s = math.cos(a), math.sin(a); e, q = V([.094 * c, .0095, .094 * s]), V([.0465 * c, -.077, .0465 * s + Z - PLATO[1]]); tuerca(o, (.094 * c, .0175, .094 * s), (0, -1, 0), .0098, .006)
        d = q - e; d /= np.linalg.norm(d); u = V([-s, 0, c]); o.mover(mat(V([d, u, np.cross(d, u)]).T, e + d * .002)); tor(o, (0, 0, 0), .0088, .0034, "acero", "z", 8, 3); o.volver(); eslabones(o, e + d * .006, q, 3)          # la oreja del morro está en el eje del caño, 13 mm más arriba que el del plato
    for g, q, k in ((20, .121, 0), (74, .066, 1), (150, .09, 0), (200, .121, 1), (318, .1, 1)):      # lo que ya se le pegó
        a = math.radians(g); p = (q * math.cos(a), .068 if q > .11 else .0565, q * math.sin(a))
        if k: tuerca(o, p, (.1, 1, .2), .0088, .0068, "oxido", True)
        else: o.tubo([V(p) + V([-.014, .0016, .004]), V(p) + V([.016, .003, -.006])], .002, "acero", 4); o.torno(V(p) + V([.016, .003, -.006]), [(.005, -.001), (.005, .0012)], "acero", "x", 7)


def aguja(T):
    """La del amperímetro: apunta para arriba y gira en Y sobre la esfera (origen en el centro del reloj)."""
    o = T.en("arma", "aguja"); cerrar(o, [(x, y, z) for y in (-.0142, -.0133) for x, z in ((-.001, -.0052), (.001, -.0052), (.0015, 0), (.0003, .0144), (-.0003, .0144), (-.0015, 0))], [(0, 1, 2, 3, 4, 5), (11, 10, 9, 8, 7, 6)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)], "k_rojo"); o.torno((0, 0, 0), [(.0005, -.0158), (.0028, -.0151), (.0031, -.012)], "laton", "y", 8, tapas=False)


def chatarra(T):
    """El bloque de fierros apelmazados que tira: ~.3 m, origen en el centro."""
    o = T.en("arma", "chatarra"); rng = np.random.default_rng(11); E = lambda a, b, c: rot("z", a) @ rot("y", b) @ rot("x", c); esf = lambda r, az, el: V([r * math.cos(math.radians(el)) * math.cos(math.radians(az)), r * math.cos(math.radians(el)) * math.sin(math.radians(az)), r * math.sin(math.radians(el))])
    def chapa(c, w, h, m, g=0., arr=.02, e=.0045, nu=4, nv=3):          # chapa arrugada y mordida, apoyada en la bola: la normal sale del centro
        c = V(c, float); n = c / np.linalg.norm(c); t = np.cross(n, (.2, .3, 1)); t /= np.linalg.norm(t); u = np.cross(n, t); C, S = math.cos(math.radians(g)), math.sin(math.radians(g)); t, u = t * C + u * S, u * C - t * S; P_ = []
        for j in range(nv):
            for i in range(nu): x, y = (i / (nu - 1) - .5) * w * rng.uniform(.8, 1.1), (j / (nv - 1) - .5) * h * rng.uniform(.8, 1.1); P_.append(c + t * x + u * y - n * ((x * x + y * y) * 4.5 - rng.uniform(-arr, arr)))
        q = lambda k, i, j: k * nu * nv + j * nu + i; B = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]
        cerrar(o, [x + n * k for k in (-e / 2, e / 2) for x in P_], [f for j in range(nv - 1) for i in range(nu - 1) for f in ((q(1, i, j), q(1, i + 1, j), q(1, i + 1, j + 1)), (q(1, i, j), q(1, i + 1, j + 1), q(1, i, j + 1)), (q(0, i + 1, j + 1), q(0, i + 1, j), q(0, i, j)), (q(0, i, j + 1), q(0, i + 1, j + 1), q(0, i, j)))] + [(q(0, *B[k]), q(0, *B[(k + 1) % len(B)]), q(1, *B[(k + 1) % len(B)]), q(1, *B[k])) for k in range(len(B))], m)
    o.torno((0, 0, 0), [(.0005, -.098), (.062, -.08), (.09, -.02), (.086, .04), (.05, .086), (.0005, .094)], "hierro", "z", 6, tapas=False)
    for r_, az, el, w, h, m, g in ((.1, 75, 38, .13, .1, "rojo", 20), (.104, 8, 12, .12, .13, "lamina", 60), (.1, 190, 20, .13, .11, "galva", -30), (.102, 130, -18, .12, .1, "amarillo", 45), (.094, 40, -42, .13, .1, "oxido", 10), (.1, 262, 0, .14, .12, "lamina", 80), (.098, 210, -50, .12, .11, "rojo", 0), (.1, 310, 42, .12, .11, "oxido", 35), (.1, 150, 66, .12, .1, "amarillo", 15), (.1, 318, -30, .12, .1, "hierro", 70), (.099, 236, 36, .11, .1, "franja", 25), (.099, 165, -52, .11, .1, "lamina", -15)): chapa(esf(r_, az, el), w, h, m, g)
    for c, q, a, m in (((.012, .108, .012), (.05, .016, .014, 8), E(10, 6, -80), "polo"), ((-.072, .046, .064), (.038, .012, .013, 6), E(-34, -44, 0), "oxido")): o.mover(mat(a, c)); engranaje(o, *q, m); o.volver()
    o.mover(mat(E(-30, 14, -118), (-.062, .088, -.052))); o.torno((0, 0, 0), [(.047, -.004), (.05, 0), (.045, .007), (.027, .011), (.024, .02), (.0005, .021)], "polo", "z", 14, tapas=False); o.torno((0, 0, 0), [(.0005, .002), (.047, -.004)], "negro", "z", 14, tapas=False); [tuerca(o, (.035 * math.cos(a), .035 * math.sin(a), .008), (0, 0, 1), .0045, .0045) for a in (.4, 2.5, 4.6)]; o.volver()          # taza de rueda
    # el caño y la llave salen para los costados: nada pasa de .12 sobre el centro, que tapa la mira
    def eje(p, d, n): d, n = V(d, float), V(n, float); d /= np.linalg.norm(d); n -= d * (n @ d); n /= np.linalg.norm(n); return mat(V([np.cross(d, n), d, n]).T, p)
    o.mover(eje((.094, .0, -.018), (.34, .8, -.46), (1, 0, .4))); o.cil((0, .03, 0), .0085, .22, "polo", "y", 7); o.cil((0, -.045, -.003), .0165, .1, "madera", "y", 7); o.torno((0, .132, 0), [(.0125, 0), (.0125, .02)], "grafito", "y", 7); o.torno((0, .1525, 0), [(.0075, 0), (.0005, 0)], "negro", "y", 7, tapas=False); o.volver()          # el caño de un fusil ajeno
    o.mover(mat(E(20, 35, -20), (.088, .07, .05))); o.torno((0, 0, 0), [(.026, -.034), (.0285, -.03), (.0245, -.01), (.028, .006), (.0285, .033), (.024, .03), (.0005, .026)], "rojo", "z", 10, tapas=False); o.torno((0, 0, 0), [(.0252, -.0125), (.0286, .007)], "k_blanco", "z", 10, tapas=False); o.torno((0, 0, 0), [(.0005, -.033), (.026, -.034)], "polo", "z", 10, tapas=False); o.volver()          # una lata
    cano(o, [V([.078, .05, -.075]) + E(-50, 0, 20) @ V([.0165 * math.cos(t), .0036 * t - .01, .0165 * math.sin(t)]) for t in np.linspace(0, TAU * 2.5, 16)], .0044, "acero", 3)          # resorte
    eslabones(o, (-.118, .06, .0), (.02, .13, .03), 4, .0115, .0036)
    o.mover(mat(E(-14, 8, 50), (.006, .0785, -.0795))); F = lambda x, y, d: ((.092 + d) * math.sin(x / .092), y * (1 + 1.4 * x), .088 - (.092 + d) * math.cos(x / .092) + .003 * math.sin(x * 60)); X = np.linspace(-.066, .066, 7)          # una patente doblada sobre la bola
    cerrar(o, [F(x, y, d) for x in X for y, d in ((-.026, 0), (.026, 0), (.026, .004), (-.026, .004))], [(4 * i + k, 4 * i + 4 + k, 4 * i + 4 + (k + 1) % 4, 4 * i + (k + 1) % 4) for i in range(6) for k in range(4)] + [(0, 1, 2, 3), (27, 26, 25, 24)], "k_blanco"); [calco(o, lambda x, y, d: F(x, y, .004 + d), [(-.052 + i * .022, -.014, .014 if i % 2 else .006), (-.038 + i * .022, -.014, .014)], .0008, "franja") for i in range(5)]; o.volver()
    o.mover(eje((-.096, .03, -.004), (-.3, .9, .22), (-1, -.3, .1))); o.caja((0, 0, 0), (.02, .15, .007), "acero"); [o.caja((k * .0125, .085, 0), (.012, .034, .008), "acero") for k in (1, -1)]; o.volver()          # llave fija
    for az, el, q in ((60, 4, .017), (20, 55, .017), (200, -12, .016)): d = esf(1, az, el); tuerca(o, d * .1, d, q, q, "polo" if q > .0155 else "oxido", True)


def arma(T):
    o = T.en("arma", "cuerpo"); PY, PZ = PLATO
    # caño galvanizado con cuplas, soldaduras y el morro con la rótula
    o.torno((0, 0, Z), [(R, -.06), (R, .47)], "galva", "y", 26)
    for y0, y1 in ((-.02, .018), (.243, .273)): torno(o, (0, 0, Z), [(R - .001, y0), (R + .0052, y0 + .002), (R + .0052, y1 - .002), (R - .001, y1)], "hierro", "y", 8)
    # chasis de perfil U remachado, empuñadura de lanzacohetes viejo
    prisma(o, [(-.052, .053), (.236, .053), (.236, .037), (.222, .0325), (.036, .0285), (.002, .03), (-.03, .032), (-.05, .04)], .026, "hierro", .003); [o.caja((s * .0133, .1 + i * .045, .042), (.0022, .024, .0085), "negro") for s in (1, -1) for i in range(3)]; [o.bulon((s * .0128, y, z), (s, 0, 0), "acero", .004, .0026) for s in (1, -1) for y, z in ((-.04, .046), (.07, .045), (.228, .044))]
    ligera(o, empunadura, -.018, .033, .36, .102, .03, "goma", "hierro", "amarillo")
    ligera(o, guardamonte, -.014, .026, .032, .005, "hierro")
    o.mover(mat(None, (0, .0055, .0455))); ligera(o, gatillo, "rojo"); o.volver()
    mango(o)
    # dos baterías de auto en su bandeja, atadas con una cincha
    BY = ((-.2175, .1, .098, .068), (-.108, .092, .098, .062)); zb = .0535; o.caja((0, -.162, zb - .0035), (.106, .222, .007), "oxido")
    for s in (1, -1): o.caja((s * .0525, -.162, zb + .005), (.004, .222, .02), "oxido"); [o.caja((s * .0545, y, zb + .006), (.0022, .012, .006), "negro") for y in (-.25, -.2, -.15, -.1, -.066)]
    o.caja((0, -.0535, .083), (.088, .005, .062), "amarillo", b=.0018); [tuerca(o, (x, -.0505, z), (0, 1, 0), .0062, .0045) for x in (-.036, .036) for z in (.062, .104)]
    bateria(o, *BY[0], zb, "bateria", "rojo", "amarillo", 1); bateria(o, *BY[1], zb, "bateria2", "bateria", "rojo", -1)
    for (y, L, w, h), m, x in ((BY[0], "venda", -.028), (BY[1], "cinta_n", .03)):
        y -= L * .06; q = .0555; zt = zb + h + .0008; P_ = [(-q, zb - .004), (-q, zt - .003), (-q + .005, zt + .001), (q - .005, zt + .001), (q, zt - .003), (q, zb - .004)]
        for (a, b), (c, d) in zip(P_, P_[1:]): u = V([d - b, a - c]) * -1.; u = u / np.linalg.norm(u) * .0011; o.malla([(a + u[0] * -1, y - .0105, b + u[1] * -1), (c - u[0], y - .0105, d - u[1]), (c - u[0], y + .0105, d - u[1]), (a - u[0], y + .0105, b - u[1])], [(0, 1, 2, 3)], m)
        o.caja((x, y, zt + .003), (.024, .028, .006), "acero", b=.0015); o.caja((x, y - .002, zt + .0065), (.017, .008, .003), "hierro")
    # tablero de fierro amarillo del lado izquierdo, con la calavera y la llave cuchilla
    o.caja((-.0395, .098, .083), (.02, .094, .056), "amarillo", b=.003); calavera(o, lambda x, y, d: (-.0496 - d, .114 - x * .024, .0835 + y * .023), "franja", "amarillo"); [o.bulon((-.0495, y, z), (-1, 0, 0), "acero", .0032, .0022) for y in (.057, .139) for z in (.061, .105)]
    o.caja((-.051, .07, .083), (.004, .022, .044), "cinta_n"); [o.caja((-.0545, .07, z), (.006, .012, .007), "cobre") for z in (.067, .099)]; o.mover(mat(rot("y", -24), (-.056, .07, .068))); o.caja((0, 0, .018), (.0028, .0085, .04), "cobre"); o.torno((0, 0, 0), [(.0048, .035), (.0066, .044), (.0052, .056)], "rojo", "z", 9); o.volver()
    # amperímetro de tablero viejo, mirando al que tira, y la lamparita
    prisma(o, [(.046, Z + R - .003), (.09, Z + R - .003), (.083, .118), (.064, .118)], .022, "hierro", .0015); o.mover(mat(rot("x", -40), (0, .068, .1265))); o.torno((0, 0, 0), [(.0172, .012), (.0178, -.0085), (.0212, -.0092), (.0212, -.0142), (.0182, -.0158), (.0172, -.0118)], "laton", "y", 16); o.malla([(.0176 * math.cos(a), -.0119, .0176 * math.sin(a)) for a in (TAU * i / 20 for i in range(20))], [tuple(range(20))], "k_blanco")
    G = lambda a, r, d=.0004: (r * math.cos(a), -.0119 - d, r * math.sin(a)); arco = [math.radians(200 - i * 220 / 8) for i in range(9)]
    for i, a in enumerate(arco): w = .05 if i % 4 else .085; r0 = .0112 if i % 4 else .0098; o.malla([G(a - w, .0152), G(a + w, .0152), G(a + w * 1.35, r0), G(a - w * 1.35, r0)], [(0, 1, 2, 3)], "k_rojo" if i > 5 else "franja")
    o.volver()
    o.torno((-.0375, .132, .1105), [(.0076, 0), (.0076, .005), (.0058, .0055), (.0056, .01), (.0034, .0132), (.0005, .0142)], "luz", "z", 12, tapas=False); torno(o, (-.0375, .132, .1105), [(.0084, 0), (.0084, .0052), (.0058, .0056)], "laton", "z", 12)
    # la bobina: cobre a la vista entre dos bridas de peligro
    y0, y1 = .307, .435; n = 7; W = (y1 - y0) / n; [girado(o, (0, y, Z), [(R + .012, -.0045), (.0575, -.0045), (.0575, .0045), (R + .012, .0045)] if y < .4 else [(R + .012, -.0045), (.0575, -.0045), (.0575, .0045), (R, .0045)], ["amarillo", "franja"], n=20, k=2, giro=16.) for y in (y0 - .0045, y1 + .0045)]; girado(o, (0, y0 - .009, Z), [(R - .001, -.0002), (R + .0125, 0)], ["amarillo", "franja"], n=20, k=2)
    torno(o, (0, 0, Z), [(R + .0145 + (.0052 if j else 0) + (.0014 if i in (3, 7) else 0), y0 + W * (i + (.5 if j else 0))) for i in range(n) for j in (0, 1)] + [(R + .0145, y1)], "cobre", "y", 16)
    for g in (30, 150, 270): a = math.radians(g); x, z = .0525 * math.cos(a), Z + .0525 * math.sin(a); o.tubo([(x, y0 - .016, z), (x, y1 + .016, z)], .0027, "acero", 5); [tuerca(o, (x, y, z), (0, k, 0), .0058, .0045) for y, k in ((y0 - .009, -1), (y1 + .009, 1))]
    # morro: collar con tres orejas para las cadenas y el fuelle de goma de la rótula
    torno(o, (0, 0, Z), [(R - .001, .452), (R + .006, .4535), (R + .006, .4585)], "hierro", "y", 14); torno(o, (0, 0, Z), [(R + .006, .4585), (R + .0085, .4605), (R + .0085, .4705), (R + .006, .4725)], "amarillo", "y", 14); torno(o, (0, 0, Z), [(R + .006, .4725), (R + .006, .4775), (.019, .489)], "hierro", "y", 14); d = PZ - Z
    for g in (90, 210, 330): o.mover(mat(rot("y", 90 - g), (0, 0, Z))); cuna(o, [(.459, R + .004), (.478, R + .004), (.4815, R + .0145), (.475, R + .0205), (.464, R + .0185)], .008, "hierro"); o.volver()
    fuelle(o, [(0, .486 + t * (PY - .497), Z + d * t) for t in np.linspace(0, 1, 9)], .0165, .0225, "goma", 11)
    # cables: del borne a la llave, de la llave a la bobina, y el de vuelta; uno pelado y emparchado
    t = zb + .062 + .0075; pelado(o, [(-.0375, -.0785, t), (-.053, -.06, t + .004), (-.056, -.01, .108), (-.054, .035, .108), (-.053, .062, .102)], .0042, "cable"); pelado(o, [(-.054, .07, .063), (-.054, .1, .05), (-.053, .134, .0505), (-.0455, .162, .066), (-.0395, .205, .077), (-.0445, .25, .083), (-.054, .286, .093), (-.05, .304, .099)], .0042, "cable", .52, .68, k=1)          # pasa por arriba del guante
    cable(o, [(.0275, -.186, zb + .0755), (.042, -.17, zb + .084), (.01, -.152, zb + .086), (-.0275, -.138, zb + .0695)], .0042, "cable_n"); cable(o, [(.0275, -.2495, zb + .0755), (.05, -.27, zb + .068), (.063, -.225, .082), (.0615, -.12, .072), (.049, -.04, .078), (.038, .06, .062), (.0385, .16, .064), (.043, .25, .068), (.05, .303, .094)], .0042, "cable_n", 4, 2)
    # cinta y un trapo colorado atado adelante de la mano
    for i in range(3): y = .156 + i * .0125; o.malla([(math.cos(a) * (R + .0007 + .0009 * k + .0002 * i), y + k * .0135 + .003 * math.sin(a + i), Z + math.sin(a) * (R + .0007 + .0009 * k + .0002 * i)) for a in np.linspace(0, TAU, 21) for k in (0, 1)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(20)], "cinta")
    for i in range(2): o.tubo([(math.cos(a) * (R + .0028), .2145 + i * .0085 + .003 * math.sin(a * 2 + i), Z + math.sin(a) * (R + .0028)) for a in np.linspace(0, TAU, 12)], .005, "rojo", 4)
    a0 = V([R * .72, .219, Z - R * .72]); [lienzo(o, lambda u, v, d, k=k: a0 + V([.004 + .004 * math.sin(v * 4 + k) + d, (u - .5) * (.012 + .007 * (1 - v)) + k * .011 * (1 - v), -.058 * (1 - .25 * (k > 0)) * (1 - v)]), "rojo", 1, 4, .0018) for k in (-1, 1)]


# -- dron --------------------------------------------------------------------------------------------------
def dron(T):
    o = T.en("dron", "cuerpo"); RT = .112; pol = lambda r, g, z: (r * math.cos(math.radians(g)), r * math.sin(math.radians(g)), z)
    # tambor de aspiradora: chapa, paneles amarillos con la calavera y el borde de peligro que se lee desde abajo
    o.torno((0, 0, 0), [(.0005, -.0655), (.061, -.0655)], "negro", "z", 24, tapas=False); o.torno((0, 0, 0), [(.056, -.0655), (.058, -.0695), (.064, -.0695), (.067, -.0655)], "polo", "z", 30, tapas=False); girado(o, (0, 0, 0), [(.066, -.0665), (.086, -.0665), (RT + .002, -.051), (RT + .003, -.036)], ["amarillo", "franja"], "z", 36, 2, 8.); torno(o, (0, 0, 0), [(RT + .003, -.036), (RT, -.034), (RT, .034), (RT + .004, .036), (RT + .004, .046), (.092, .058), (.07, .064)], "hierro", "z", 36)
    for g, w in ((90, 27), (212, 24), (328, 24)):
        cascara(o, [(-.0348, 0, 0, RT, RT), (.0348, 0, 0, RT, RT)], "amarillo", g - w, g + w, .0028, 6, 2., "z", .0012); [o.bulon(pol(RT + .0026, a, z), pol(1, a, 0), "acero", .0036, .0024) for a in (g - w + 4, g + w - 4) for z in (-.024, .025)]
        F = lambda x, y, d, g=g: pol(RT + .0031 + d, g + x * 13.5, y * .0265); calavera(o, F, "franja", "amarillo", .0005)
    for g in (30, 150, 270): [caja(o, pol(RT, g - 14 + i * 7, 0), (.004, .0066, .044), "negro", r=rot("z", g - 14 + i * 7)) for i in range(5)]
    [caja(o, pol(.081, 30 * i, .0605), (.026, .007, .004), "negro", r=rot("z", 30 * i) @ rot("y", 16)) for i in range(12)]
    # panza: rejilla de aspiradora con aros y el brazo de la lente
    [tor(o, (0, 0, -.0672), q, .0023, "acero", "z", 20, 4) for q in (.032, .046)]; [o.tubo([pol(.016, 60 * i + 30, -.0678), pol(.06, 60 * i + 30, -.0678)], .0022, "acero", 4) for i in range(6)]; [o.bulon(pol(.076, 60 * i, -.0664), (0, 0, -1), "acero", .0046, .003) for i in range(6)]
    o.torno((0, .012, 0), [(.012, -.086), (.018, -.083), (.02, -.074), (.02, -.066)], "hierro", "z", 14); [o.tubo([(s * .012, .012, -.078), (s * .037, .016, -.084), (s * .0405, .026, -.1), (s * .039, .034, -.112)], .0042, "hierro", 5) for s in (1, -1)]; [o.cil((s * .0385, .034, -.112), .0078, .006, "laton", "x", 8) for s in (1, -1)]
    # patitas de alambre, el flexible, el escape con hollín, la antena y los parches
    for g in (42, 138, 222, 318): cano(o, suave([pol(.1, g, -.045), pol(.128, g, -.052), pol(.146, g, -.088), pol(.13, g, -.142), pol(.15, g, -.153)], 2), .0036, "acero", 4); caja(o, pol(.112, g, -.045), (.016, .02, .012), "oxido", r=rot("z", g))
    o.mover(mat(rot("z", -34))); fuelle(o, suave([(-.1, -.055, .02), (-.148, -.075, .022), (-.16, -.06, -.03), (-.122, -.038, -.074), (-.066, -.022, -.074)], 3), .0125, .0165, "manguera", 9); caja(o, (-.107, -.058, .02), (.02, .038, .042), "cinta_n", b=.005, r=rot("z", 28)); o.volver()          # entra en la chapa lisa, entre la rejilla y la calavera
    o.tubo([(.045, -.09, -.02), (.052, -.128, -.018), (.06, -.148, 0), (.062, -.15, .05)], .0105, "oxido", 8); o.torno((.062, -.15, .046), [(.0145, 0), (.0145, .03), (.011, .032), (.009, .012)], "hierro", "z", 10); [caja(o, (.062, -.164, .053 + i * .0075), (.012, .003, .0036), "negro") for i in range(3)]
    o.tubo([(.086, -.03, .05), (.09, -.032, .07)], .0055, "grafito", 6); o.tubo([(.09, -.032, .07), (.104, -.04, .095)], .002, "acero", 4)
    cascara(o, [(-.02, 0, 0, RT + .0002, RT + .0002), (.036, 0, 0, RT + .0002, RT + .0002)], "cinta", 283, 300, .0016, 3, 2., "z", .0006); cable(o, [(.106, .03, .038), (.13, .036, .028), (.134, .03, -.02), (.108, .02, -.052)], .0038, "cable", 4, 2); cable(o, [(.107, .012, .038), (.132, .014, .024), (.131, .012, -.014), (.108, .006, -.05)], .0034, "cable_n", 4, 2); o.caja((.109, .02, .043), (.02, .036, .014), "grafito", b=.002)
    o.torno((0, 0, 0), [(.071, .062), (.04, .07), (.034, .076), (.022, .078), (.022, .088), (.0125, .09), (.0125, .112)], "grafito", "z", 18); torno(o, (0, 0, 0), [(.028, .074), (.034, .0745), (.034, .0815), (.021, .083)], "laton", "z", 18)
    for g in (-73, -107): a = math.radians(g); n = V([math.cos(a), math.sin(a), 0]); o.mover(mat(V([V([-n[1], n[0], 0]), (0, 0, 1), n]).T, pol(RT + .0015, g, -.0435))); o.torno((0, 0, 0), [(.0105, -.004), (.0108, .0035), (.0086, .0052), (.0082, .002)], "laton", "z", 9, tapas=False); o.torno((0, 0, 0), [(.0084, .003), (.0068, .0085), (.0005, .0118)], "luz", "z", 9, tapas=False); o.volver()          # farolitos de atrás, con su aro
    # -- hélice: las cuatro aspas largas y torcidas (gira en Z)
    o = T.en("dron", "helice"); o.torno((0, 0, 0), [(.0005, -.012), (.031, -.012), (.0385, -.003), (.0385, .005), (.031, .013), (.013, .02), (.011, .034), (.0005, .039)], "laton", "z", 18, tapas=False)
    for q in range(4):
        o.mover(mat(rot("z", 90 * q + (0, 3, -2, 4)[q]))); o.malla(*herraje(), "hierro"); [o.bulon((r, s * .014, k * .0052), (0, 0, k), "acero", .0046, .003) for r, s, k in ((.099, 1, -1), (.099, -1, -1), (.115, 0, -1), (.107, 0, 1))]; aspa(o, .4 - (0, .012, .004, .02)[q], (.004, -.012, .006, -.004)[q], q); o.volver()
    # -- el ojo: gira en X sobre el brazo; la lente mira a +Y
    o = T.en("dron", "ojo"); o.torno((0, 0, 0), [(.0005, -.032), (.018, -.028), (.0305, -.014), (.0325, .003), (.0285, .019), (.0285, .031), (.0255, .033), (.022, .031), (.0215, .024)], "hierro", "y", 18, tapas=False); torno(o, (0, 0, 0), [(.0322, .001), (.0355, .002), (.0355, .0095), (.0308, .0105)], "laton", "y", 18); o.torno((0, 0, 0), [(.022, .023), (.016, .0275), (.009, .0295)], "ambar", "y", 16, tapas=False); o.torno((0, 0, 0), [(.009, .0295), (.0005, .031)], "luz", "y", 10, tapas=False)
    caja(o, (0, -.004, .0315), (.018, .026, .006), "amarillo", b=.0015)


def herraje():
    """El brazo de fundición que agarra cada aspa: puente con dos orejas."""
    P_ = [(.028, .011), (.062, .008), (.088, .02), (.122, .022)]; v = [(r, s * w, z) for r, w in P_ for z in (-.0052, .0052) for s in (-1, 1)]; k = lambda i, z, s: i * 4 + z * 2 + s; f = []
    for i in range(3): f += [(k(i, 1, 0), k(i + 1, 1, 0), k(i + 1, 1, 1), k(i, 1, 1)), (k(i, 0, 1), k(i + 1, 0, 1), k(i + 1, 0, 0), k(i, 0, 0)), (k(i, 0, 0), k(i + 1, 0, 0), k(i + 1, 1, 0), k(i, 1, 0)), (k(i, 1, 1), k(i + 1, 1, 1), k(i + 1, 0, 1), k(i, 0, 1))]
    return v, f + [(k(3, 0, 0), k(3, 0, 1), k(3, 1, 1), k(3, 1, 0)), (k(0, 0, 1), k(0, 0, 0), k(0, 1, 0), k(0, 1, 1))]


def aspa(o, L, caida, q):
    """Aspa de ventilador de techo, combada y torcida: chapa cruda en la raíz y franjas en diagonal hasta la punta, por los dos lados."""
    r0 = .086; N = 12; U = [-1, 0, 1]; v = []; e = .0021
    for i in range(N + 1):
        t = i / N; w = (.036 + .02 * min(1, t * 1.6)) * (1 if i < N - 2 else (.985, .8, .42)[min(2, i - N + 2)]); g = math.radians(17 - 9 * t + 3 * math.sin(4 * t + q)); s = .042 * min(1, max(0, (t - .22) * 5)) * min(1, (1 - t) * 4)
        for lado in (1, -1):
            for u in U: r = r0 + (L - r0) * t + s * u * .5; y, h = u * w, .005 * (1 - u * u) + lado * e * (1 if u == 0 else .6); v.append((r, y * math.cos(g) - h * math.sin(g), y * math.sin(g) + h * math.cos(g) + caida * t * t))
    k = lambda i, l, u: i * 6 + l * 3 + u; F = {}
    for i in range(N):
        m = "lamina" if i < 3 else ("amarillo", "franja")[i % 2] if q != 2 or i > 5 else "oxido"
        F.setdefault(m, []).extend([(k(i, 0, u), k(i + 1, 0, u), k(i + 1, 0, u + 1), k(i, 0, u + 1)) for u in (0, 1)] + [(k(i, 1, u + 1), k(i + 1, 1, u + 1), k(i + 1, 1, u), k(i, 1, u)) for u in (0, 1)] + [(k(i, 1, 0), k(i + 1, 1, 0), k(i + 1, 0, 0), k(i, 0, 0)), (k(i, 0, 2), k(i + 1, 0, 2), k(i + 1, 1, 2), k(i, 1, 2))])
    F["franja"] += [(k(N, 1, 0), k(N, 1, 1), k(N, 0, 1), k(N, 0, 0)), (k(N, 1, 1), k(N, 1, 2), k(N, 0, 2), k(N, 0, 1))]; F["lamina"] += [(k(0, 0, 0), k(0, 0, 1), k(0, 1, 1), k(0, 1, 0)), (k(0, 0, 1), k(0, 0, 2), k(0, 1, 2), k(0, 1, 1))]
    for m, f in F.items(): o.malla(v, f, m)


def construir():
    T = Mesa(); arma(T); plato(T); aguja(T); chatarra(T); dron(T); return T.o
