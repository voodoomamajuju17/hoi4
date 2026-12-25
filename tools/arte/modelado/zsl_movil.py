"""Móvil de Nueva Seleucia, los Niseos: dos vehículos ligeros de asalto, cabina cerrada y suspensión larga a la vista. Llevan el nombre de los caballos de guerra
de la meseta: van de a pares, uno fija y el otro rodea, con ametralladora a distancia y dos misiles atrás."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.38, .95, 2.85
EJES = [4.3, -3.7]
SEC = [(6.5, ((.8, 1.95), (1.15, 2.05), (1.25, 2.4), (1.15, 2.65), (1.0, 2.75))), (3.5, ((1.2, 1.75), (1.75, 2.1), (1.9, 2.75), (1.65, 3.25), (1.35, 3.4))), (1.5, ((1.35, 1.7), (2.05, 2.15), (2.2, 2.95), (1.62, 4.75), (1.25, 4.95))),
       (-2.0, ((1.35, 1.7), (2.05, 2.15), (2.2, 2.95), (1.62, 4.75), (1.25, 4.95))), (-3.2, ((1.25, 1.8), (1.8, 2.2), (1.95, 2.9), (1.6, 3.85), (1.25, 4.0))), (-5.6, ((1.05, 2.1), (1.5, 2.35), (1.6, 2.85), (1.4, 3.35), (1.15, 3.45)))]
ARMA = (0, -.4, 5.0)
SITIO = {"1": mat(rot("z", 4), (-4.0, 3.4, 0)), "2": mat(rot("z", -3), (4.0, -3.6, 0))}


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", ("arena_o", "arena", "arena", "arena_o", "arena_o"), ("arena", "arena", "arena_c", "arena", "arena"), ("arena", "arena", "arena_o", "arena", "arena")], ("arena", None, "arena", "arena", "arena"), base="arena_o", e=.05, ch=.022, junta=.013)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .05)
    F = f(2, 3); F.panel(0, -.3, 3.0, 1.15, "arena_o", .2); F.sobre(.1).caja(0, -.45, 2.2, .12, .05, "arena", .02, .015); F.ventana(.05, .52, 2.5, .72, .16, "arena_c"); F.cierre(-1.2, -.3, .12); F.bisagra(1.2, -.72, .4)
    F = f(2, 2); F.sello(.0, 0, 1.5, .66, .25, .12); F.caja(-1.25, 0, .7, .4, .06, "grafito", 0, .02); F.caja(1.25, 0, .7, .4, .06, "grafito", 0, .02)
    F = f(3, 3); F.rejilla(0, 0, .8, .8, 4)
    F = f(0, 3); F.caja(.3, 0, 1.6, .2, .04, "arena_c", 0, .015)
    F = f(4, 3); F.panel(0, 0, 1.7, .34, "arena_c", .08)
    # brazos largos, amortiguadores y barreros sueltos
    for y in EJES:
        for d in (-.7, .7):
            o.tubo([(1.1, y + d, 2.35), (RX - .4, y + d * .25, RR + .28)], .085, "grafito", 5); o.tubo([(1.1, y + d, 1.75), (RX - .4, y + d * .25, RR - .3)], .1, "grafito", 5)
        for d in (-.28, .28):
            o.tubo([(1.35, y + d, 3.3), (RX - .55, y + d * .6, RR + .05)], .13, "negro2", 7); o.tubo([(1.7, y + d * .9, 2.68), (RX - .55, y + d * .6, RR + .05)], .075, "piston", 6)
        P = [(y + 1.36, RR + .95), (y + .72, RR + 1.55), (y - .72, RR + 1.55), (y - 1.36, RR + .95)]
        for (ya, za), (yb, zb) in zip(P, P[1:]):
            lamina(o, [(2.34, ya, za), (3.3, ya, za), (3.3, yb, zb), (2.34, yb, zb)], (0, (ya + yb) / 2 - y, 1.5), "arena", e=.05, ch=.015)
        o.tubo([(1.5, y - .5, 3.0), (2.3, y - .5, RR + 1.53)], .05, "grafito", 5); o.tubo([(1.5, y + .5, 3.0), (2.3, y + .5, RR + 1.53)], .05, "grafito", 5)
    faro(o, (1.0, 6.62, 2.95), .62); o.tubo([(1.75, 2.9, 3.6), (2.55, 3.1, 3.8), (2.55, 3.1, 3.55)], .035, "grafito", 5); o.caja((2.55, 3.1, 3.75), (.34, .08, .5), "arena_o", b=.03)
    # jaula: larguero de techo y diagonal
    o.tubo([pt(1, 4) + V([.02, 0, .08]), pt(2, 4) + V([.06, 0, .08]), pt(3, 4) + V([.06, 0, .08]), pt(4, 4) + V([.04, 0, .1]), pt(5, 4) + V([0, .1, .1])], .065, "grafito", 6)
    o.caja((1.45, -5.72, 3.0), (.22, .08, .3), "roja", b=.02); o.caja((1.62, 5.0, 2.75), (.06, .26, .12), "ambar", b=.02)
    o.caja((1.95, -.2, 1.85), (.5, 3.0, .1), "grafito", b=.03)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (.8, z0), (1.25, 1.9), (-1.25, 1.9), (-.8, z0), (0, z0))] for y, z0 in ((5.9, 1.7), (4.6, 1.2), (-4.4, 1.2), (-5.4, 1.7))], "negro2")
    for y in EJES:
        o.caja((0, y, 1.7), (1.9, 1.1, .7), "grafito", b=.08); o.cil((0, y, RR), .1, 4.9, "acero", "x", 7)
    # parabrisas
    F = Cara.entre(o, (1.4, 3.5, 3.4), (-1.4, 3.5, 3.4), (-1.3, 1.5, 4.95), (1.3, 1.5, 4.95), 0.); F.placa(0, 0, 2.7, 2.5, "arena_c", .06, .16)
    for s in (1, -1):
        F.ventana(s * .64, .02, 1.18, 2.0, .16, "arena"); o.tubo([F(s * .35, -.9, .18), F(s * .8, -.1, .17)], .02, "negro2", 4)
    F = Cara.entre(o, (1.0, 6.5, 2.75), (-1.0, 6.5, 2.75), (-1.35, 3.5, 3.4), (1.35, 3.5, 3.4), .05); F.rejilla(0, .35, 1.7, 1.2, 5); F.panel(0, -.95, 1.5, .8, "arena_o", .14); [F.manija(s * 1.0, -.2, .35, 90) for s in (1, -1)]
    F = Cara(o, (0, 6.55, 2.35), -X, Z); F.placa(0, 0, 1.9, .5, "grafito", .08, .1); F.rejilla(0, 0, 1.4, .4, 3)
    # defensa de tubo y malacate
    o.tubo([(-1.5, 6.2, 1.75), (-1.35, 7.05, 1.85), (1.35, 7.05, 1.85), (1.5, 6.2, 1.75)], .1, "grafito", 7); o.tubo([(-1.0, 7.0, 1.85), (-.85, 7.05, 2.75), (.85, 7.05, 2.75), (1.0, 7.0, 1.85)], .075, "grafito", 6); o.cil((0, 6.85, 2.05), .16, .8, "acero", "x", 9)
    # techo y cola: escotilla, misiles, rueda de auxilio, carga
    T = Cara(o, (0, 0, 5.0), X, Y); T.cil(0, ARMA[1], 1.12, .05, "arena_o", 0, 20, .02); [T.caja(s * .72, 1.05, .42, .5, .1, "arena_o", 0, .04) for s in (1, -1)]
    o.mover(mat(rot("x", 12), (0, -3.9, 4.35))); tubos(o, (0, 0, .1), .27, 2.6, 2, 1, "arena_o", .62, "arena_c"); o.volver(); [o.tubo([(s * .55, -4.6, 3.6), (s * .5, -4.3, 4.1)], .07, "grafito", 6) for s in (1, -1)]
    o.mover(mat(rot("x", -14), (0, -5.95, 2.85))); o.torno((0, 0, 0), [(.62, -.3), (1.05, -.36), (1.14, -.2), (1.14, .2), (1.05, .36), (.62, .3)], "goma", "y", 18, tapas=False); o.cil((0, 0, 0), .64, .4, "arena_o", "y", 14, b=.05); o.cil((0, -.24, 0), .2, .1, "grafito", "y", 9); o.volver()
    antena_l(o, (-1.3, -2.8, 4.1), 5.2); antena_l(o, (1.3, -2.8, 4.1), 3.6)
    for s in (1, -1):
        bidon(o, (s * 1.35, -4.9, 3.42), g=0) if s > 0 else rollo(o, (-1.25, -4.7, 3.72), 1.5, .2, "y")


def construir():
    o = Obra()
    casco(o); medio(o); estacion(o, L=3.0, r=.085, humo=False)
    ruedota(o, "rueda", "eje", RR, RW, llanta="arena_o", cubo="grafito", tacos=12, lados=18)
    o.copias["casco"], o.copias["medio"], o.copias["arma"], o.copias["rueda"] = [], [], [], []
    for n, M in SITIO.items():
        o.copias["casco"] += [(M, suf(n)), (M @ ESX, suf(n))]; o.copias["medio"].append((M, suf(n))); o.copias["arma"].append((M @ mat(I3 * .82, ARMA), suf(n)))
        o.copias["rueda"] += [(M @ (np.eye(4) if s > 0 else ESX) @ mat(None, (RX, y, RR)), suf(f"{n}{'D' if s > 0 else 'I'}{i}")) for i, y in enumerate(EJES) for s in (1, -1)]
    return o


ESCAPES = ()
TIROS = {"1": tuple(range(10, 28, 3)) + tuple(range(46, 58, 3)), "2": tuple(range(24, 42, 3)) + tuple(range(58, 67, 3))}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {}
    q = lambda M, p: tuple((M @ V([*p, 1]))[:3])
    for n, M in SITIO.items():
        H[f"hull_{n}"] = (None, q(M, (0, 0, 2.2))); H[f"arma_{n}"] = (f"hull_{n}", q(M, ARMA)); H[f"muzzle_{n}"] = (f"arma_{n}", q(M, V(ARMA) + V([0, 2.85, .82])))
        for l in "DI":
            for i, y in enumerate(EJES):
                H[f"eje_{n}{l}{i}"] = (None, q(M, (lado(l) * RX, y, RR)))
    return H


def pose(a, f):
    N = ANIMS[a]; t = f / N; w = 2 * math.pi * t; p = {}
    for k, (n, M) in enumerate(SITIO.items()):
        q, _, _ = pose_fac(a, (f + k * N // 3) % N, ANIMS, [], 2.0, tiros=(), empuje=0); B = M[:3, :3]
        R, d = q["hull"][:2]; p[f"hull_{n}"] = (B @ R @ B.T, tuple(B @ V(d, dtype=float)))
        if a == "attack":
            s = 1 if k == 0 else -1; g = s * (30 * suave(f, 0, 9) - 52 * suave(f, 30, 42) + 22 * suave(f, 61, 71)); G = rot("z", g); p[f"arma_{n}"] = (G, tuple(G @ B @ V([0, rafaga(f, TIROS[n], .1), 0])))
        else:
            p[f"arma_{n}"] = (rot("z", 18 * math.sin(w + k * 2) - 18 * math.sin(k * 2)) if a == "idle" else I3, (0, 0, 0))
        for l in "DI":
            for i in range(2):
                p[f"eje_{n}{l}{i}"] = (B @ rot("x", -120 * t if a == "move" else 0) @ B.T, (0, 0, .09 * math.sin(2 * w + i * 1.9 + (l == "I") + k) if a == "move" else 0))
    return p
