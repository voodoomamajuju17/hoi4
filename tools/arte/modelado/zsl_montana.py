"""Montaña de Nueva Seleucia, los Íbices del Zagros: "Donde pasa la cabra pasa el cañón." Tres máquinas de cuatro patas que trepan por la nieve de los pasos: una lleva
el cañón corto, otra el mortero de tubos y la tercera la munición y el escudo de repuesto. Los cuernos son la antena; los flancos, escudos de plata."""
from zsl_estilo import *

ANIMS = {"idle": 96, "move": 24, "attack": 80}
SITIO = [mat(rot("z", -4), (0, 3.1, 0)), mat(rot("z", 7), (3.6, -2.6, 0)), mat(rot("z", 3), (-3.5, -3.0, 0))]
PIV = (0, 0, 4.0)
CU = (0, 2.0, 4.7)
DEL = dict(cad=(1.6, 3.7), rod=(2.05, 2.05), pie=(1.55, .42)); TRA = dict(cad=(-1.7, 3.8), rod=(-2.45, 2.15), pie=(-1.75, .42))
PATAS = {"A": Pata(.95, **DEL, codo=1), "B": Pata(-.95, **DEL, codo=1), "C": Pata(1.0, **TRA, codo=-1), "D": Pata(-1.0, **TRA, codo=-1)}
TROTE = {"A": 0., "D": .06, "B": .5, "C": .56}
ARMA = (0, -.2, 5.45)
TUBO = (0, -.1, 5.4)


def escudo_plata(o, c, R, n=X, dibujo="sol"):
    """Escudo redondo macedonio: cuenco de plata, aro de bronce y el emblema. Mira hacia n."""
    n = unir(n); u = unir(np.cross(Z, n)); v = np.cross(n, u); M = np.column_stack([n, u, v]) if np.cross(n, u) @ v > 0 else np.column_stack([n, -u, v])
    o.mover(mat(M, c))
    o.torno((0, 0, 0), [(R, 0), (R, .1), (R * .9, .2), (R * .6, .34), (R * .3, .4), (.01, .42)], "plata", "x", 20); o.torno((0, 0, 0), [(R * 1.03, -.05), (R * 1.05, .06), (R * 1.0, .17), (R * .9, .22)], "bronce", "x", 20, tapas=False)
    o.volver()
    q = lambda x, y, k=0.: V(c, dtype=float) + n * (.42 - .22 * (math.hypot(x, y) / R) ** 2 + .035 + k) + np.cross(v, n) * x + v * y
    if dibujo == "sol":
        vergina(o, q, R * .66)
    else:
        ancla(o, q, R * .62)


def cabra(o):
    o.en("cabra", "cuerpo")
    tonel(o, [(-2.7, .4, .45, 4.3), (-2.4, .85, .8, 4.25), (-1.5, 1.05, .95, 4.15), (0, 1.0, .9, 4.1), (1.4, 1.05, .98, 4.15), (2.2, .8, .85, 4.3), (2.6, .4, .5, 4.4)], "hierro2", 12)
    for s in (1, -1):
        for y, z in ((1.6, 3.75), (-1.7, 3.85)):
            o.cil((s * .8, y, z), .6, .45, "arena2", "x", 12, b=.08)
        # lomo y grupa de chapa
        L = [(-2.65, 4.6, .3), (-1.6, 5.1, .8), (0, 5.05, .85), (1.5, 5.12, .8), (2.5, 4.8, .3)]
        for i, ((y0, z0, w0), (y1, z1, w1)) in enumerate(zip(L, L[1:])):
            o.chapa([V([s * .02, y0, z0]), V([s * .02, y1, z1]), V([s * w1, y1, z1 - .22]), V([s * w0, y0, z0 - .22])][::-s], "arena", e=.1, junta=.02)
            o.chapa([V([s * w0, y0, z0 - .22]), V([s * w1, y1, z1 - .22]), V([s * (w1 + .3), y1, z1 - .95]), V([s * (w0 + .3), y0, z0 - .8])][::-s], "arena2" if i % 2 else "arena", e=.1, junta=.02)
    o.chapa([V([-.5, 2.62, 3.7]), V([.5, 2.62, 3.7]), V([.62, 2.72, 4.5]), V([-.62, 2.72, 4.5])][::-1], "violeta", e=.12, junta=0); ancla(o, plano_q((0, 2.86, 4.12), -X, unir((0, .1, .8)), .02), .32)
    o.torno((0, -2.6, 4.5), [(.12, 0), (.16, -.2), (.08, -.5), (.01, -.7)], "bronce", "z", 7, r=I3); o.tubo([(0, -2.55, 4.5), (0, -2.95, 4.75), (0, -3.05, 4.55)], .1, "hierro", 6)
    o.caja((0, -.1, 5.12), (1.5, 2.6, .16), "acero", b=.04)
    # cuello y cabeza
    o.en("cabra", "cuello")
    a, b = V([0, 2.0, 4.6]), V([0, 2.95, 6.1]); d = unir(b - a); e = unir(np.cross(d, X)); L = float(np.linalg.norm(b - a))
    an = lambda t, k, w: [a + d * L * t + X * w * x + e * k * y for x, y in ((0, 1.), (.75, .7), (1., 0), (.75, -.75), (0, -1.), (-.75, -.75), (-1., 0), (-.75, .7), (0, 1.))]
    o.loft([an(0, .62, .45), an(.5, .5, .36), an(1, .42, .32)], "hierro2")
    for i in range(4):
        A, B = an(.24 * i, .74 - .07 * i, .55 - .04 * i), an(.24 * i + .3, .66 - .07 * i, .5 - .04 * i)
        for j in (0, 1, 2, 5, 6, 7):
            q = [A[j], A[j + 1], B[j + 1], B[j]]; lamina(o, q, (q[0] + q[1]) / 2 - (a + d * L * .24 * i), "arena" if i % 2 else "hierro", e=.05, dorso="hierro2", ch=.015)
    h = lambda y, z: V([0, 2.75 + y, 6.15 + z])
    S = [(-.35, .25, .36, .4), (.2, .28, .42, .3), (.85, -.1, .33, .26), (1.35, -.42, .24, .22), (1.6, -.6, .16, .13)]
    o.loft([[h(y, z) + V([w * x, v * .45 * k, v * k]) for x, k in ((0, 1.), (.8, .75), (1., 0), (.7, -.9), (0, -1.05), (-.7, -.9), (-1., 0), (-.8, .75), (0, 1.))] for y, z, w, v in S][::-1], "hierro2")
    for (y0, z0, w0, v0), (y1, z1, w1, v1) in zip(S, S[1:]):
        lamina(o, [h(y0, z0) + V([-w0 * .7, v0 * .5, v0 * 1.02]), h(y0, z0) + V([w0 * .7, v0 * .5, v0 * 1.02]), h(y1, z1) + V([w1 * .7, v1 * .5, v1 * 1.02]), h(y1, z1) + V([-w1 * .7, v1 * .5, v1 * 1.02])], V([0, .6, 1]), "arena", e=.07, dorso="hierro2", ch=.02)
    o.torno(tuple(h(1.2, -.72)), [(.14, .1), (.12, -.25), (.02, -.6)], "bronce", "z", 7)                   # la barba
    for s in (1, -1):
        o.cil((s * .38, 3.4, 6.22), .13, .16, "lente", "x", 9); o.torno((s * .38, 3.4, 6.22), [(.2, -.05), (.2, .08), (.13, .1)] if s > 0 else [(.13, -.1), (.2, -.08), (.2, .05)], "bronce", "x", 9, tapas=False)
        # cuernos: arcos anillados hacia atrás, abiertos en la punta
        T = np.linspace(0, 1, 8); C = [V([s * (.22 + .85 * t * t), 2.75 - 2.1 * math.sin(1.9 * t) * (.35 + .65 * t), 6.5 + 2.35 * math.sin(2.05 * t) - .25 * t]) for t in T]
        for i in range(7):
            r = .25 * (1 - .82 * T[i]); o.tubo([C[i], C[i + 1]], r, "bronce", 7)
            if i:
                k = unir(C[i + 1] - C[i]) * .07; o.tubo([C[i] - k, C[i] + k], r * 1.32, "bronce", 7)
        lamina(o, [(s * .4, 2.55, 6.35), (s * .4, 2.35, 6.55), (s * 1.0, 2.1, 6.3), (s * .85, 2.4, 6.1)], Z, "arena2", e=.05, dorso="hierro2", ch=.01)
    for k, q in PATAS.items():
        q.modelar(o, "cabra", f"cad{k}", f"rod{k}", (.4, .27, .19), m=("arena", "hierro"), pezunia=.36)


def cargas(o):
    # 0: cañón corto de montaña
    o.en("pieza0", "arma")
    o.cil((0, 0, -.1), .8, .22, "bronce", "z", 16, b=.04); o.cil((0, 0, .12), .55, .3, "acero", "z", 12, b=.04)
    for s in (1, -1):
        o.losa([(-.7, .2), (.55, .2), (.3, 1.15), (-.35, 1.15)], s * .62 - .09, s * .62 + .09, "arena", ch=.03)
    o.caja((0, -.35, .85), (.9, 1.9, .7), "arena2", b=.1); o.caja((0, -.35, 1.27), (.6, 1.2, .14), "violeta", b=.03); o.caja((.8, -.1, 1.1), (.4, .7, .45), "arena2", b=.06); o.cil((.8, .28, 1.12), .13, .08, "lente", "y", 8)
    for s in (1, -1):
        lamina(o, [(s * .04, .62, .95), (s * 1.3, .45, .95), (s * 1.2, .47, 1.35), (s * .75, .55, 1.75), (s * .04, .62, 1.75)], Y, "arena", e=.09)
    o.en("pieza0", "canon"); [canon(o, .45, .62, 3.9, .14, aro="bronce", x=x, n=10) for x in (-.86, .86)]; o.caja((0, .3, .62), (2.1, .5, .5), "acero", b=.06)
    o.en("carga0", "cuerpo")
    for s in (1, -1):
        escudo_plata(o, (s * 1.33, -.1, 3.95), 1.2, X * s)
    # 1: mortero de doce tubos
    o.en("pieza1", "tubos")
    for x in (-.62, 0, .62):
        for y in range(2):
            o.cil((x, 0, .35 + .62 * y), .27, 2.5, "tubo", "y", 10); o.torno((x, 0, .35 + .62 * y), [(.27, 1.1), (.32, 1.14), (.32, 1.26), (.2, 1.28), (.19, 1.1)], "bronce", "y", 10, tapas=False); o.cil((x, 1.22, .35 + .62 * y), .19, .03, "negro", "y", 8)
    o.caja((0, -.2, .66), (2.05, 1.5, 1.35), "arena", b=.08); o.caja((0, -1.2, .66), (1.7, .4, 1.1), "arena2", b=.08); o.caja((0, -.2, 1.37), (1.2, .9, .08), "violeta", b=.02)
    o.en("carga1", "cuerpo"); o.cil((0, TUBO[1] - .5, 5.35), .3, 1.9, "acero", "x", 10)
    for s in (1, -1):
        escudo_plata(o, (s * 1.33, -.1, 3.95), 1.2, X * s, "ancla")
    # 2: carga, estandarte y panel
    o.en("carga2", "cuerpo")
    for s in (1, -1):
        o.caja((s * 1.45, .75, 4.3), (.8, 1.25, 1.35), "arena2", b=.12); o.caja((s * 1.45, -.75, 4.3), (.8, 1.25, 1.35), "lona", b=.16)
        for y in (.45, 1.05, -.45, -1.05):
            o.caja((s * 1.46, y, 4.3), (.86, .1, 1.41), "cuero", b=.02)
        o.caja((s * 1.88, .75, 4.4), (.05, .5, .3), "violeta")
    o.caja((0, -.2, 5.6), (1.7, 2.1, .8), "lona", b=.2); [o.caja((0, y, 5.61), (1.76, .12, .84), "cuero", b=.02) for y in (-.8, .4)]
    escudo_plata(o, (0, -1.55, 5.75), 1.05, unir((0, -1, .25)))
    o.cil((.75, -1.3, 7.4), .05, 4.2, "acero", "z", 6); o.torno((.75, -1.3, 9.5), [(.08, 0), (.15, .14), (.1, .4), (.02, .75)], "bronce", "z", 7)
    panio(o, "bandera", "bandera", 2.1, 1.4, PANIO, lambda q: ancla(o, q, .48))


def construir():
    o = Obra()
    cabra(o); cargas(o)
    sf = [lambda h, i=i: f"{h}_{i}" for i in range(3)]
    o.copias["cabra"] = [(M, sf[i]) for i, M in enumerate(SITIO)]
    o.copias["carga0"] = [(SITIO[0], lambda h: f"{h}_0")]
    o.copias["pieza0"] = [(SITIO[0] @ mat(None, ARMA), lambda h: f"{h}_0")]; o.copias["pieza1"] = [(SITIO[1] @ mat(None, TUBO), lambda h: f"{h}_1")]
    o.copias["carga1"] = [(SITIO[1], lambda h: f"{h}_1")]; o.copias["carga2"] = [(SITIO[2], lambda h: f"{h}_2")]
    o.copias["bandera"] = [(SITIO[2] @ mat(None, BAND), igual)]
    return o


BAND = (.75, -1.3, 9.4)
ESCAPES = ()
C0, C1 = (14, 40, 58), (22, 27, 32, 48, 53, 66)
DISPAROS = tuple((c, "muzzle_canon") for c in C0) + tuple((c, "muzzle_tubos") for c in C1)


def huesos():
    H = {}
    for i, M in enumerate(SITIO):
        q = lambda c: tuple((M @ V([*c, 1]))[:3])
        H[f"cuerpo_{i}"] = (None, q(PIV)); H[f"cuello_{i}"] = (f"cuerpo_{i}", q(CU))
        for k, P in PATAS.items():
            P.huesos(H, f"cad{k}_{i}", f"rod{k}_{i}", f"cuerpo_{i}", M)
        if i == 0:
            H["arma_0"] = ("cuerpo_0", q(ARMA)); H["canon_0"] = ("arma_0", q(V(ARMA) + V([0, 0, .62]))); H["muzzle_canon"] = ("canon_0", q(V(ARMA) + V([0, 4.4, .62])))
        elif i == 1:
            H["tubos_1"] = ("cuerpo_1", q(V(TUBO) + V([0, -.5, 0]))); H["muzzle_tubos"] = ("tubos_1", q(V(TUBO) + V([0, 1.3, .6])))
        else:
            H["bandera"] = ("cuerpo_2", q(BAND))
    return H


def pose(a, f):
    t = f / ANIMS[a]; w = 2 * math.pi * t; s = math.sin; p = {}
    for i in range(3):
        g = w + 2.1 * i; k = 1. if a == "move" else 0.; c = t + .31 * i; u = 2 * math.pi * c
        R0 = max((golpe(f, x, 1.4, 10) for x in C0), default=0) if a == "attack" and i == 0 else max((golpe(f, x, 1.1, 5) for x in C1), default=0) * .5 if a == "attack" and i == 1 else 0
        ang = 2.2 * k * s(2 * u + .6) + 2.6 * R0; av = -.28 * R0; dz = .1 * k * s(2 * u) + (.03 * s(2 * g) if a != "move" else 0) - .16 * R0
        p[f"cuerpo_{i}"] = (rot("x", ang), (0, av, dz))
        for n, P in PATAS.items():
            dy, h = paso(c, TROTE[n], 2.2, .9, .56) if k else (0., 0.)
            if a == "idle" and i == 2 and n == "B":                    # la de atrás escarba
                q = ventana(t, .42, .72); h, dy = .5 * q * (1 + .4 * s(8 * w)), .4 * q * s(8 * w)
            P.pose(p, f"cad{n}_{i}", f"rod{n}_{i}", dy, h, PIV[1:], ang, (av, dz))
        p[f"cuello_{i}"] = (rot("z", ((4 if i == 0 else 16) * s(g + .7) if a == "idle" else 0)) @ rot("x", -6 * k * s(2 * u + 1.1) + (4 * s(2 * g) if a == "idle" else -8 if a == "attack" else -4)), (0, 0, 0))
    e = (suave(f, 0, 9) - suave(f, 70, 79)) if a == "attack" else 0.
    p["arma_0"] = (rot("z", 4 * s(w + .7) if a == "idle" else 3 * e * s(2 * math.pi * f / 40)), (0, 0, 0))
    p["canon_0"] = (rot("x", 7 * e), (0, -.7 * (max((golpe(f, x, 1.1, 8) for x in C0), default=0) if a == "attack" else 0), 0))
    p["tubos_1"] = (rot("x", 12 + 34 * e if a == "attack" else 12 + (0 if a == "move" else 3 * s(w) )), (0, 0, 0))
    flamear(p, w)
    return p
