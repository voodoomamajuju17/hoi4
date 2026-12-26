"""Móvil de la NRE, la Biga: tres carros de dos ruedas sin nadie adentro. Una cápsula blindada cuelga entre dos ruedas de dos metros y se mantiene derecha con un giróscopo, como los
transportes de equilibrio de hace un siglo; gira en el lugar, pasa cualquier zanja y entra en una calle angosta. La colita con la rueda chica baja para tirar sin cabecear. Cañón automático en la nariz y
cuatro cohetes en la espalda; la primera lleva el vexillum del ala."""
from nre_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 3.0), 98), "arriba": ((-26, 34, 50), (0, .0, 2.0), 94), "costado": ((62, 8, 10), (0, .0, 3.2), 92), "atras": ((34, -48, 24), (0, -.4, 3.2), 96), "cerca": ((-22, 36, 14), (0, 4.5, 3.2), 66)}
LUGAR = {"A": (0, 4.4), "B": (-7.0, -4.2), "C": (7.0, -4.2)}
R, W, XR = 2.75, 1.05, 2.72
RC, YC = .72, -7.1                                                       # rueda de cola
ARMA, LARGO, VEX = (0, 4.2, 2.55), 5.2, (-.95, -3.5, 9.0)


def _s(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .6, z0), (w, z0 + .3 * h), (w, z0 + .62 * h), (w * .62, z1 - .06), (0, z1)]


SEC = [(5.5, _s(.75, 2.5, 3.6)), (4.1, _s(1.35, 1.75, 4.5)), (1.6, _s(1.85, 1.25, 5.75)), (-1.6, _s(1.85, 1.25, 5.95)), (-3.9, _s(1.5, 1.8, 5.2)), (-4.7, _s(1.0, 2.3, 4.5))]


def carro(o):
    o.en("carro", "carro"); P = Piel(o, SEC, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); espejar(o, k0)
    Y_ = [5.2, 4.1, 2.85, 1.6, 0, -1.6, -2.9]
    for i, (a, b) in enumerate(zip(Y_, Y_[1:])):
        banda(o, P, a, b, .6, ("arena", "arena2", "arena", "arena_c", "arena", "arena2")[i], .03, .17)
    # óptica corrida de la nariz
    a, b = P(5.5, .72), P(5.5, .9); F = Cara(o, (0, 5.52, 3.05), -X, Z); F.placa(0, .12, 1.05, .5, "negro2", .06, .1); F.cil(-.22, .12, .16, .06, "lente", .05, 12); F.cil(.2, .12, .11, .06, "vidrio", .05, 10)
    k0 = len(o.partes)
    # hombreras: tres chapas encimadas sobre cada rueda
    RG = R + .34; x0, x1 = XR - W / 2 - .12, XR + W / 2 + .2
    for i, (g0, g1) in enumerate(((28, 72), (64, 112), (104, 152))):
        r0, r1 = RG + .02 + .0 * i, RG + .16; A = np.radians(np.linspace(g0, g1, 5)); q = [(r0 + (r1 - r0) * j / 4, t) for j, t in enumerate(A)]
        for (ra, ta), (rb, tb) in zip(q, q[1:]):
            m = (ta + tb) / 2; lamina(o, [(x0, ra * math.cos(ta), R + ra * math.sin(ta)), (x1, ra * math.cos(ta), R + ra * math.sin(ta)), (x1, rb * math.cos(tb), R + rb * math.sin(tb)), (x0, rb * math.cos(tb), R + rb * math.sin(tb))], (0, math.cos(m), math.sin(m)), "arena" if i != 1 else "arena_c", e=.08, ch=.015)
        r, t = q[-1]; o.caja((0, 0, 0), (x1 - x0 + .06, .12, .14), "canto", b=.02, r=rot("x", math.degrees(t) - 90), t=((x0 + x1) / 2, (r + .06) * math.cos(t), R + (r + .06) * math.sin(t)))
    for t in np.radians((44, 90, 136)):                                 # soportes
        o.tubo([(1.7, 1.2 * math.cos(t), R + 1.7), (x0 + .15, RG * math.cos(t), R + RG * math.sin(t))], .09, "grafito", 6)
    # buje y motor de la rueda
    o.cil((1.98, 0, R), 1.15, .5, "grafito", "x", 20, b=.08); [o.bulon((2.0, .95 * math.cos(t), R + .95 * math.sin(t)), X, "acero", .08, .3) for t in np.linspace(0, 2 * math.pi, 9)[:-1]]
    # costado bajo: rejilla y faro
    F = Cara(o, (P(3.0, .42) + V([.0, 0, 0])), P(2.2, .42) - P(3.8, .42), V([0, 0, 1])); F = Cara(o, F.c, -F.ux if F.n[0] < 0 else F.ux, F.uy); F.rejilla(0, 0, 1.0, .7, 4); faro(o, (1.05, 4.75, 1.95), .7)
    F = Cara(o, P(-3.0, .42), Y, Z); F.rejilla(0, 0, 1.1, .8, 5, vert=True)
    espejar(o, k0)
    # espalda: cuatro cohetes, colita y luces
    o.mover(mat(rot("x", 16), (0, -3.55, 5.75))); tubos(o, (0, 0, .3), .24, 2.3, 4, 1, "arena_o", tapa="arena_c"); o.caja((0, -.1, -.1), (1.3, 1.1, .5), "grafito", b=.05); o.volver()
    F = Cara(o, (0, -4.72, 3.5), X, Z); [F.caja(s * .55, .55, .3, .22, .1, "roja" if s > 0 else "ambar", 0, .02) for s in (1, -1)]; F.rejilla(0, -.1, 1.3, .8, 5); antena_l(o, (.75, -4.2, 5.0), 3.6)
    for s in (1, -1):
        o.tubo([(s * .5, -4.3, 2.4), (s * .42, -5.6, 1.7), (s * .42, YC, RC)], .15, "arena_o", 8)
    o.tubo([(0, -4.6, 3.0), (0, YC + .5, RC + .75)], .1, "piston", 7); o.caja((0, YC + .75, RC + .72), (1.0, .4, .3), "grafito", b=.04)
    o.copias["carro"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]
    # numerales: cada carro el suyo, uno por ala
    for n, t in zip(LUGAR, ("I", "II", "III")):
        o.en(f"n{n}", "carro"); G = Cara(o, (P(1.5, 1., .04) + P(.1, 1., .17)) / 2, -X, P(.1, 1., .17) - P(1.5, 1., .04)); capital(G, 0, .02, t, .62, "marca_o", .035); o.copias[f"n{n}"] = [(mat(None, (*LUGAR[n], 0)), suf(n))]


def ruedas(o):
    ruedota(o, "rueda", "eje", R, W, llanta="arena_o", cubo="arena2", tacos=18, lados=30); w = W / 2
    # tapa de la llanta: hierro con seis luces en arco y el aro rojo, y la otra cara lisa
    o.en("rueda", "eje"); o.torno((w * .8, 0, 0), [(R * .72, -.02), (R * .7, .08), (R * .3, .16), (R * .26, .02)], "arena_o", "x", 24, tapas=False); o.torno((w * .8, 0, 0), [(R * .76, -.04), (R * .76, .07), (R * .68, .1)], "arena2", "x", 24, tapas=False)
    for k in range(6):
        t = math.pi / 3 * k; e, u = V([0, math.cos(t), math.sin(t)]), V([0, -math.sin(t), math.cos(t)]); r0, r1, a = R * .36, R * .62, R * .13
        c = V([w * .8, 0, 0]); x = lambda r: .165 - .08 * (r / R - .3) / .4; Q = [(r0, -a * .8), (r0, a * .8)] + [(r1 - a + a * math.sin(z), a * math.cos(z)) for z in np.linspace(0, math.pi, 7)]
        q = [c + e * r + u * v + X * (x(r) + .012) for r, v in Q]; nn = np.cross(q[1] - q[0], q[4] - q[0]); o.malla(q if nn[0] > 0 else q[::-1], [tuple(range(len(q)))], "hueco")
    o.torno((-w * .8, 0, 0), [(R * .3, -.05), (R * .72, .02)], "arena_o", "x", 20, tapas=False)
    o.copias["rueda"] = [(mat(None, (*L, 0)) @ (np.eye(4) if s > 0 else ESX) @ mat(None, (XR, 0, R)), suf(n + ("D" if s > 0 else "I"))) for n, L in LUGAR.items() for s in (1, -1)]
    ruedota(o, "colita", "cola", RC, .6, llanta="arena_o", cubo="arena2", tacos=8, lados=14); o.copias["colita"] = [(mat(None, (L[0], L[1] + YC, RC)), suf(n)) for n, L in LUGAR.items()]


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.01, -.6), (.55, -.4), (.68, .1), (.55, .7), (.34, .95)], "arena_o", "y", 16); flejes(o, .85, 1.6, 2, .3, .26, ("arena_o", "arena")); o.torno((0, 2.3, 0), [(.17, 0), (.14, LARGO - 3.5)], "tubo", "y", 10, tapas=False); freno(o, LARGO - 1.36, .16)
    o.copias["canon"] = [(mat(None, V([*L, 0]) + V(ARMA)), suf(n)) for n, L in LUGAR.items()]


def construir():
    o = Obra(); carro(o); ruedas(o); canon_(o); vexillum(o, "vexillum", 1.5, 1.7); M = V([*LUGAR["A"], 0]); o.copias["vexillum"] = [(mat(None, M + V(VEX)), igual)]
    o.en("asta", "carro"); o.tubo([(VEX[0], VEX[1] - .32, 4.6), (VEX[0], VEX[1] - .32, VEX[2] + .3)], .055, "canto", 6); o.torno((VEX[0], VEX[1] - .32, VEX[2] + .28), [(.05, 0), (.12, .1), (.02, .5)], "canto", "z", 8, tapas=False); o.tubo([(VEX[0], VEX[1] - .32, VEX[2]), (VEX[0], VEX[1], VEX[2])], .05, "canto", 5); o.copias["asta"] = [(mat(None, M), suf("A"))]
    return o


ESCAPES = ()
TIROS = {"A": (8, 11, 14, 17, 44, 47, 50), "B": (18, 21, 24, 27, 54, 57, 60), "C": (28, 31, 34, 37, 62, 65)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"carro_{n}"] = ("hull", tuple(q + Z * R)); c = q + V(ARMA); H[f"canon_{n}"] = (f"carro_{n}", tuple(c)); H[f"muzzle_{n}"] = (f"canon_{n}", tuple(c + V([0, LARGO + .1, 0]))); H[f"cola_{n}"] = (f"carro_{n}", tuple(q + V([0, YC, RC])))
        for l, s in (("D", 1), ("I", -1)):
            H[f"eje_{n}{l}"] = ("hull", tuple(q + V([s * XR, 0, R])))
    H["vexillum"] = ("carro_A", tuple(V([*LUGAR["A"], 0]) + V(VEX))); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; G, d, g = I3, (0, 0, 0), I3
        if a == "idle":
            G = rot("x", .4 * s(2 * v)); g = rot("z", 9 * s(v) - 9 * s(i * 2.1)) @ rot("x", 2 * s(2 * v))
        elif a == "move":                                               # corre con la colita en el aire y la nariz abajo
            G = rot("x", -7 + 2.0 * s(v)); d = (0, 0, .07 * (1 + s(2 * v))); g = rot("x", 6 - 1.6 * s(v))
        else:
            g = rot("z", (5 if i % 2 else -5) * (suave(f, 0, 8) - suave(f, 60, 71))); G = rot("x", .5 * -rafaga(f, T, 1.)); d = (0, rafaga(f, T, .06), 0)
        p[f"carro_{n}"] = (G, d); p[f"canon_{n}"] = (g, (0, rafaga(f, T, .3) if a == "attack" else 0, 0))
        p[f"cola_{n}"] = (rot("x", -360 * t) if a == "move" else I3, (0, 0, 0))
        for l in "DI":
            p[f"eje_{n}{l}"] = (rot("x", -120 * t if a == "move" else 0), (0, 0, 0))
    ondear(p, w); return p
