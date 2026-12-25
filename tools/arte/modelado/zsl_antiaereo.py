"""Antiaéreo de Nueva Seleucia, el Apolo: "Seleuco decía que Apolo era el padre. La lira se la dejamos a él; las cuerdas tiran." Camión blindado de cuatro ejes con una
lira de cinco cañones: la caja es el caparazón de tortuga donde van los cierres, los brazos curvos la sostienen y el yugo aprieta las bocas. Atrás gira el sol, que es el radar."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.45, 1.05, 2.95
EJES = [6.6, 3.5, -3.7, -6.8]
SEC = [(9.3, ((1.3, 1.9), (1.9, 2.2), (1.9, 2.8), (1.6, 3.2), (1.3, 3.3))), (8.2, ((1.8, 1.6), (2.3, 2.2), (2.35, 3.6), (2.05, 4.4), (1.7, 4.6))), (6.6, ((1.8, 1.6), (2.35, 2.2), (2.4, 4.2), (2.05, 5.7), (1.7, 6.0))), (3.4, ((1.8, 1.6), (2.4, 2.2), (2.45, 4.2), (2.1, 5.8), (1.7, 6.1)))]
PLA = [(2.9, ((1.8, 1.7), (2.35, 2.2), (2.35, 3.2), (2.2, 3.7), (2.0, 3.8))), (-2.8, ((1.8, 1.7), (2.35, 2.2), (2.35, 3.2), (2.2, 3.7), (2.0, 3.8))), (-8.9, ((1.8, 1.7), (2.25, 2.2), (2.25, 3.0), (2.1, 3.5), (1.9, 3.6)))]
TOR = (0, -3.0, 3.95)
PIV = (0, 0, 2.55)                                                  # muñones, desde el centro de la torre
EL0 = 34
SOL = (0, -3.0, 4.3)                                                # centro del disco, desde la torre
CUE = (-.92, -.46, 0, .46, .92)
FLAG = (-1.75, -8.3, 8.6)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena2", ("arena2", "arena", "violeta"), ("arena", "arena", "arena"), "arena2"], ("arena", None, "arena"))
    carroceria(o, PLA, ["arena2", ("arena", "arena2"), "arena", "arena2"], ("arena2", "arena"))
    # parabrisas de dos paños con visera de bronce
    a, b = pt(1, 5), pt(2, 5); n = unir(np.cross(b - a, X)); f = lambda u, v, k=.05: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n * k
    o.chapa([f(.02, .02), f(.02, .98), f(.98, .98), f(.98, .02)], "arena2", e=.12, junta=0, ch=.04); o.chapa([f(.1, .22, .18), f(.1, .8, .18), f(.88, .8, .18), f(.88, .22, .18)], "vidrio", e=.04, junta=0, ch=.01)
    lamina(o, [f(0, .96, .1), f(1.06, .96, .1), f(1.06, .96, .1) + V([0, .8, .12]), f(0, .96, .1) + V([0, .8, .12])], V([0, -.15, 1]), "bronce", e=.08)
    w = Pared((2.4, 0, 4.2), (2.05, 0, 5.7)); ventanilla(o, w, 5.6, .5, 1.1, 1.0); w = Pared((2.35, 0, 2.2), (2.4, 0, 4.2)); sello(o, w(5.0, .74, .02), Y, Z, 1.3, .92, .4)
    # guardabarros de a pares, estribos y cajas
    for y0, y1 in ((8.35, 1.8), (-1.9, -8.6)):
        m = (y0 + y1) / 2; o.caja((RX, m, RR * 2 + .42), (1.5, abs(y1 - y0) - 1.2, .12), "arena", b=.03)
        for y, g in ((y0 - .1, -48), (y1 + .1, 48)):
            o.caja((0, 0, 0), (1.5, 1.3, .1), "arena", b=.03, r=rot("x", g), t=(RX, y, RR * 2))
        o.caja((RX + .77, m, RR * 2 + .4), (.1, abs(y1 - y0) - 1.2, .22), "bronce", b=.02)
    for y in EJES:
        o.tubo([(1.4, y + .6, 2.0), (2.6, y + .15, RR + .1)], .13, "acero", 6); o.tubo([(1.4, y - .6, 2.0), (2.6, y - .15, RR + .1)], .13, "acero", 6)
    for y, m in ((.95, "arena2"), (-.3, "violeta")):
        o.caja((2.65, y, 2.35), (.9, 1.15, 1.2), m, b=.1); o.caja((3.12, y, 2.4), (.05, .5, .12), "acero")
    o.caja((2.45, .3, 3.45), (.1, 4.6, .4), "violeta", b=.02); meandro(o, (2.515, .3, 3.45), Y, Z, 4.4, .32)
    o.caja((1.45, 9.25, 2.6), (.5, .3, .4), "arena2", b=.06); o.cil((1.45, 9.43, 2.6), .16, .07, "luz", "y", 9); o.caja((1.6, -9.0, 2.9), (.4, .14, .3), "rojo", b=.03)
    o.tubo([(2.3, 7.6, 4.6), (3.0, 7.9, 4.9), (3.0, 7.9, 4.3)], .05, "acero", 5); o.caja((3.0, 7.9, 4.5), (.36, .1, .7), "arena2", b=.04)
    # gatos de apoyo
    for y in (-1.15, -8.55):
        o.caja((2.0, y, 2.6), (1.0, .5, .5), "acero", b=.05); o.cil((2.55, y, 1.8), .17, 1.5, "bronce", "z", 9); o.cil((2.55, y, .95), .4, .14, "acero", "z", 10, b=.03)
    o.cil((1.4, 1.95, 4.6), .42, 2.0, "arena2", "z", 12, b=.06); o.torno((1.4, 1.95, 4.6), [(.44, -.7), (.48, -.64), (.48, -.4), (.44, -.34)], "bronce", "z", 12, tapas=False)


def medio(o):
    o.en("medio", "hull")
    o.caja((0, .1, 1.9), (3.0, 18.2, .9), "negro2", b=.12)
    for y in EJES:
        o.caja((0, y, 1.8), (2.6, 1.1, .9), "negro2", b=.1)
    o.tubo([(-2.0, 9.2, 2.0), (-1.7, 9.9, 2.2), (1.7, 9.9, 2.2), (2.0, 9.2, 2.0)], .15, "bronce", 8); o.caja((0, 9.4, 2.2), (1.4, .4, .5), "acero", b=.06)
    a, b = V([0, 9.3, 3.3]), V([0, 8.2, 4.6]); u = unir(b - a); n = unir(np.cross(b - a, X)); q = plano_q((a + b) / 2 + n * .125, -X, u, .02); vergina(o, q, .72)
    o.caja((0, 2.1, 4.5), (1.6, 1.3, 1.5), "arena2", b=.1); reja(o, (0, 2.1, 5.3), (1.4, 1.1, .16), 0, 7, m="acero", marco="negro2")
    o.cil((0, TOR[1], TOR[2] - .1), 2.05, .3, "bronce", "z", 24, b=.04)
    placa(o, (0, -8.96, 2.75), X, Z, 2.6, .9, "arena2", e=.12, corte=.15); peligro(o, (0, -9.1, 2.75), X, Z, 1.8, .28)
    antena(o, 1.6, 3.7, 6.1, 3.6, "acero", "bronce")


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, .25), 1.9, .4, "arena2", "z", 22, b=.06); o.caja((0, -.7, .75), (2.6, 2.6, .8), "arena", b=.14); o.caja((0, -.7, 1.2), (1.8, 1.9, .16), "violeta", b=.03)
    for s in (1, -1):
        o.losa([(-1.2, .4), (1.2, .4), (.55, 3.0), (-.55, 3.0)], s * 1.95 - .2, s * 1.95 + .2, "arena", ch=.06); o.cil((s * 2.2, 0, PIV[2]), .52, .22, "bronce", "x", 14, b=.05)
        o.caja((s * 2.3, -.1, 1.1), (.5, 1.5, .8), "arena2", b=.08); o.tubo([(s * 1.4, .9, .7), (s * 1.2, 1.5, 1.9)], .13, "acero", 7)
    # mástil del sol
    o.loft([[V([x * k, -2.2 + y * k - .28 * (z - .8), z]) for x, y in ((.55, .45), (-.55, .45), (-.55, -.45), (.55, -.45), (.55, .45))] for z, k in ((.6, 1.1), (3.9, .6))], "arena2"); o.cil((0, SOL[1] + .12, SOL[2]), .42, .5, "hierro2", "y", 12, b=.05)
    o.copias["torre"] = [(mat(None, TOR), igual)]
    # el sol: gira sobre su eje, mira hacia adelante
    o.en("sol", "sol")
    o.torno((0, 0, 0), [(.02, -.12), (1.5, -.1), (1.78, 0), (1.78, .12), (1.55, .2), (.9, .12), (.02, .1)], "oro", "y", 28)
    q = lambda x, y, k=0.: V([-x, .215 - .1 * (1 - min(1, math.hypot(x, y) / 1.5)) + k, y])
    disco(o, lambda x, y, k=0.: V([-x, .21 + k, y]), 1.42, "violeta_p", 0, 26); vergina(o, lambda x, y, k=0.: V([-x, .23 + k, y]), 1.3)
    for i in range(16):
        o.mover(mat(rot("y", 22.5 * i))); L = 1.15 if i % 2 == 0 else .6
        o.loft([[V([x * k, y * k + .05, z]) for x, y in ((.2, 0), (0, .1), (-.2, 0), (0, -.1), (.2, 0))] for z, k in ((1.7, 1.), (1.78 + L, .08))], "bronce"); o.volver()
    for g in (0, 90):
        o.caja((0, -.2, 0), (2.8, .12, .16), "acero", r=rot("y", g))
    o.copias["sol"] = [(mat(None, V(TOR) + V(SOL) + V([0, .4, 0])), igual)]


def lira(o):
    """Origen en los muñones, cuerdas hacia +Y."""
    o.en("lira", "lira")
    o.cil((0, 0, 0), .34, 3.7, "hierro2", "x", 12, b=.05)
    # caja: caparazón de tortuga
    A = [(-2.3, .35, .3), (-2.0, .95, .62), (-1.0, 1.42, .95), (.2, 1.45, 1.0), (1.1, 1.2, .75), (1.45, .95, .5)]
    o.loft([[V([rx * math.sin(t), y, rz * (math.cos(t) if math.cos(t) > 0 else .55 * math.cos(t))]) for t in np.linspace(0, 2 * math.pi, 13)] for y, rx, rz in A], "hierro2")
    G = lambda i, t, k: V([(A[i][1] + k) * math.sin(t), A[i][0], (A[i][2] + k) * (math.cos(t) if math.cos(t) > 0 else .55 * math.cos(t))])
    T = np.radians([-84, -50, -17, 17, 50, 84])
    for i in range(5):
        for j in range(5):
            P = [G(i, T[j], .03), G(i, T[j + 1], .03), G(i + 1, T[j + 1], .03), G(i + 1, T[j], .03)]; m = sum(P) / 4; n = np.cross(P[1] - P[0], P[3] - P[0])
            o.chapa(P if n @ V([m[0], 0, m[2]]) > 0 else P[::-1], "violeta" if (i + j) % 2 and 0 < j < 4 and 0 < i < 4 else "arena" if (i + j) % 2 == 0 else "arena2", e=.1, junta=.03, ch=.035)
    # brazos
    for s in (1, -1):
        C = [V([s * x, y, z]) for x, y, z in ((1.05, .9, 0), (1.75, 1.7, 0), (2.15, 2.9, 0), (2.1, 4.2, 0), (1.72, 5.4, 0), (1.62, 6.4, 0), (1.95, 7.2, 0), (2.4, 7.35, .0), (2.5, 6.95, 0))]
        R = (.34, .33, .31, .28, .25, .22, .19, .16)
        for i in range(8):
            o.tubo([C[i], C[i + 1]], R[i], "bronce", 9)
        o.torno(tuple(C[-1]), [(.02, -.2), (.2, 0), (.02, .2)], "oro", "z", 8)
        for i in (2, 4):
            k = unir(C[i + 1] - C[i]) * .12; o.tubo([C[i] - k, C[i] + k], R[i] + .1, "arena", 9)
    o.cil((0, 6.15, 0), .26, 3.7, "arena2", "x", 10, b=.04); [o.cil((s * 1.9, 6.15, 0), .34, .3, "bronce", "x", 10, b=.05) for s in (1, -1)]
    o.caja((0, 3.1, -.1), (4.1, .26, .3), "acero", b=.05)
    o.caja((0, 1.7, -.52), (.7, .9, .5), "arena2", b=.07); o.cil((-.16, 2.2, -.5), .15, .1, "lente", "y", 9); o.cil((.18, 2.2, -.5), .11, .1, "vidrio", "y", 8)
    for i, x in enumerate(CUE):
        o.en("lira", f"cuerda{i % 2}")
        o.cil((x, 1.75, 0), .17, 1.4, "acero", "y", 9, b=.03); o.cil((x, 4.6, 0), .095, 5.6, "tubo", "y", 8); o.torno((x, 0, 0), [(.1, 7.1), (.17, 7.18), (.17, 7.7), (.13, 7.76), (.07, 7.76), (.06, 7.5)], "acero", "y", 9, tapas=False); o.cil((x, 7.55, 0), .08, .04, "negro", "y", 7)
        for y in (2.9, 4.6):
            o.torno((x, y, 0), [(.1, -.12), (.15, -.08), (.15, .08), (.1, .12)], "bronce", "y", 8, tapas=False)
    o.copias["lira"] = [(mat(rot("x", EL0), V(TOR) + V(PIV)), igual)]


def construir():
    o = Obra()
    casco(o); medio(o); torre(o); lira(o); ruedas(o, EJES, RX, RR, RW, tacos=10, lados=18); pabellon(o, FLAG, 3.6, 2.4, 1.6, .55)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 32, 2)) + tuple(range(40, 60, 2))
DISPAROS = tuple((c, f"muzzle_{'CDI'[i % 3]}") for i, c in enumerate(TIROS))


def huesos():
    M = mat(rot("x", EL0), V(TOR) + V(PIV)); q = lambda c: tuple((M @ V([*c, 1]))[:3])
    H = {"hull": (None, (0, 0, 2.8)), "torre": ("hull", TOR), "lira": ("torre", q((0, 0, 0))), "sol": ("torre", tuple(V(TOR) + V(SOL))), "cuerda0": ("lira", q((0, 0, 0))), "cuerda1": ("lira", q((0, 0, 0))),
         "muzzle_C": ("lira", q((0, 8.0, 0))), "muzzle_D": ("lira", q((.92, 8.0, 0))), "muzzle_I": ("lira", q((-.92, 8.0, 0))), "bandera": ("hull", FLAG)}
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1); s = math.sin; N = ANIMS[a]
    if a == "attack":
        k = suave(f, 0, 10) - suave(f, 62, 71)
        p["torre"] = (rot("z", k * (30 - 60 * suave(f, 30, 40))), (0, 0, 0)); p["lira"] = (rot("x", 18 * k + 6 * k * s(2 * w)), (0, 0, 0))
    else:
        p["torre"] = (rot("z", 38 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["lira"] = (rot("x", 5 * s(2 * w + .6) - 5 * s(.6)) if a == "idle" else rot("x", -26 + .8 * s(2 * w)), (0, 0, 0))
    u = rot("x", EL0) @ V([0, 1., 0])
    for i in (0, 1):
        g = max((golpe(f, c, .7, 2.2) for c in TIROS[i::2]), default=0) if a == "attack" else 0
        p[f"cuerda{i}"] = (I3, tuple(-.42 * g * u))
    p["sol"] = (rot("y", {"idle": 90, "move": 45, "attack": 90}[a] * t), (0, 0, 0))
    rodar(p, a, t, w, 4, vuelta=108); flamear(p, w)
    return p
