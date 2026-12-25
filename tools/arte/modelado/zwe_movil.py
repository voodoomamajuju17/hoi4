"""Móvil de Eurasia, la Troika: tres caballos en línea tiraban del trineo; hoy son tres aerosanes sin nadie adentro, empujados por hélices, que corren la estepa helada en formación. Esquíes
adelante, una oruga ancha atrás para cuando no hay nieve, y una ametralladora en el morro. El del medio lleva el estandarte y los otros dos lo siguen."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 3.0), 98), "arriba": ((-26, 34, 50), (0, .0, 2.0), 94), "costado": ((62, 8, 10), (0, .0, 3.2), 92), "atras": ((34, -48, 24), (0, -.4, 3.2), 96), "cerca": ((-22, 36, 14), (0, 2.5, 3.2), 62)}
LUGAR = {"A": (0, 3.0), "B": (7.4, -2.6), "C": (-7.4, -2.6)}
R = .62
RU = (1.15, -.1, -1.35)
OR = Cadena([(-2.7, 1.35, .7), (2.4, 1.3, .7), (RU[0], R + .24, R + .09), (RU[-1], R + .24, R + .09)], n=26, ancho=1.9, ruedas=RU, R=R, XO=0.)
YO = -2.4                                                               # la oruga, detrás del medio
EJE, RH = (0, -6.3, 4.6), 2.35                                          # hélice
ARMA = (0, 5.0, 3.1)
S1 = [(6.4, ((.4, 2.2), (.7, 2.4), (.8, 2.8), (.6, 3.2), (.3, 3.3))), (4.6, ((.9, 1.7), (1.4, 2.1), (1.55, 2.8), (1.3, 3.6), (.7, 3.8))), (1.6, ((1.1, 1.75), (1.7, 2.1), (1.9, 3.0), (1.55, 4.5), (.85, 4.8))), (-2.0, ((1.1, 1.85), (1.7, 2.2), (1.9, 3.1), (1.6, 4.8), (.9, 5.1))), (-5.0, ((.7, 2.5), (1.2, 2.7), (1.4, 3.4), (1.2, 4.6), (.7, 4.8)))]


def aerosan(o):
    o.en("sani", "sani"); k0 = len(o.partes); pt = carroceria(o, S1, ["arena_o", ["arena_c", "arena", "arena", "arena_c"], ["arena", "arena", "remiendo", "arena"], ["arena_c", "arena", "arena", "arena"]], ["arena", "arena_c", "arena", "arena_o"], e=.09, ch=.035, junta=.018); f = lambda i, j, k=.09: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(1, 4); F.ventana(.2, .1, 1.7, .55); F = f(2, 3); F.bul([(u, v) for u in (-1.5, -.5, .5, 1.5) for v in (-.55, .55)], 0, .05); F = f(2, 4); F.rejilla(-.5, 0, 1.6, .42, 5, vert=True); F = f(3, 3); F.rejilla(0, 0, 2.0, .9, 6)
    # patín: brazo con resorte y esquí de punta levantada
    o.tubo([(1.2, 3.6, 2.2), (2.35, 3.7, 1.15)], .16, "grafito", 7); o.tubo([(1.2, 4.6, 2.3), (2.35, 3.9, 1.15)], .11, "grafito", 6); o.tubo([(1.45, 3.5, 3.0), (2.35, 3.7, 1.3)], .17, "remiendo", 8); o.caja((2.4, 3.75, .85), (.5, 1.0, .75), "arena_o", b=.06)
    P = [(6.7, 1.25), (6.2, .72), (5.4, .36), (4.6, .26), (1.4, .26), (.9, .36)]
    for (y0, z0), (y1, z1) in zip(P, P[1:]):
        n = unir(np.cross(X, V([0, y0 - y1, z0 - z1]))); lamina(o, [(2.0, y1, z1), (2.0, y0, z0), (2.8, y0, z0), (2.8, y1, z1)], n if n[2] > 0 else -n, "remiendo", e=.12, ch=.02)
    o.tubo([(2.4, 6.6, 1.25), (2.4, 5.6, 1.35), (2.4, 4.1, 1.05)], .08, "acero", 5); o.caja((2.4, 3.4, .42), (.16, 3.6, .2), "grafito")
    # tubos de cohetes al costado
    o.mover(mat(rot("x", 3), (2.35, .3, 3.5))); [o.torno((x, 0, z), [(.2, -1.4), (.22, -1.35), (.22, 1.4), (.16, 1.4), (.15, 1.1)], "arena_o", "y", 9, tapas=False) for x in (-.24, .24) for z in (-.24, .24)]; [o.caja((0, y, 0), (1.0, .14, 1.0), "grafito", b=.02) for y in (-.8, .8)]; [o.cil((x, 1.15, z), .15, .03, "esmalte", "y", 8) for x in (-.24, .24) for z in (-.24, .24)]; [o.cil((x, -1.36, z), .19, .03, "hueco", "y", 8) for x in (-.24, .24) for z in (-.24, .24)]; o.volver(); o.caja((1.95, .3, 3.4), (.4, .8, .3), "grafito", b=.03)
    # pilones del aro y motor
    o.tubo([(1.0, -4.4, 3.0), (1.55, -6.1, 2.85)], .1, "grafito", 6); o.tubo([(1.1, -4.0, 4.4), (1.9, -6.1, 6.1)], .1, "grafito", 6); o.caja((1.6, -4.95, 2.9), (.12, .3, .3), "roja", b=.02); o.tubo([(1.2, -2.2, 4.9), (1.65, -2.6, 5.2), (1.65, -4.6, 5.0)], .14, "hollin", 7)
    espejar(o, k0)
    o.caja((0, YO, 1.75), (1.0, 4.4, .6), "negro2", b=.06); [o.caja((s * 1.1, YO - .1, 1.9), (.2, 4.6, .9), "arena_o", b=.04) for s in (1, -1)]
    o.torno((0, EJE[1] + 1.6, EJE[2]), [(.5, .5), (.75, 0), (.78, -.7), (.5, -1.2), (.3, -1.35)], "hollin", "y", 14); [o.caja((0, EJE[1] + 1.2, EJE[2]), (1.9 if g else .25, .22, .25 if g else 1.9), "galva", b=.03) for g in (0, 1)]
    N = 22; T = np.linspace(0, 2 * math.pi, N + 1); K = [(RH + .14, .38), (RH + .28, .3), (RH + .28, -.3), (RH + .14, -.38)]                                  # aro de la hélice
    o.torno((0, EJE[1], EJE[2]), K, "arena", "y", N, cerrado=True)
    for y in (.4, -.4):                                                 # reja de protección
        for k in range(4):
            g = math.radians(45 * k); o.tubo([(math.cos(g) * (RH + .2), EJE[1] + y, EJE[2] + math.sin(g) * (RH + .2)), (-math.cos(g) * (RH + .2), EJE[1] + y, EJE[2] - math.sin(g) * (RH + .2))], .035, "grafito", 4)
        o.tubo([(math.cos(t) * RH * .55, EJE[1] + y, EJE[2] + math.sin(t) * RH * .55) for t in T[::2]], .03, "grafito", 4)
    o.cil((0, EJE[1] + .62, EJE[2]), .3, .5, "grafito", "y", 10)
    T = Cara(o, (0, 0, 4.98), X, Y); T.escotilla(0, .2, .55, "arena_o", 0); T = Cara.entre(o, (.5, 4.6, 3.8), (-.5, 4.6, 3.8), (-.7, 1.6, 4.8), (.7, 1.6, 4.8), .1); T = Cara(o, T.c, -T.ux if T.n[2] < 0 else T.ux, T.uy); trebol(T, 0, .55, .42, .0); visor(o, (0, 1.3, 4.7), .7); antena_l(o, (-.6, -3.4, 5.0), 3.2)
    farola(o, (0, 5.9, 3.55), .36)
    o.copias["sani"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]
    o.en("pala", "pala")
    for k in range(4):                                                  # hélice de madera, cuatro palas
        o.mover(mat(rot("y", 90 * k), (0, 0, 0))); o.loft([[V([math.cos(b) * x - math.sin(b) * y, math.sin(b) * x + math.cos(b) * y, z]) for x, y in ((-c, 0), (0, e), (c, 0), (0, -e), (-c, 0))] for z, c, e, b in ((.2, .16, .1, .9), (.9, .3, .08, .7), (1.7, .28, .06, .5), (RH - .05, .14, .03, .38))], "tabla"); o.volver()
    o.torno((0, 0, 0), [(.3, .25), (.32, 0), (.26, -.35), (.01, -.6)], "remiendo", "y", 12); o.copias["pala"] = [(mat(None, V([*L, 0]) + V(EJE)), suf(n)) for n, L in LUGAR.items()]
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.01, -.45), (.4, -.2), (.45, .1), (.3, .4), (.16, .5)], "arena_o", "y", 12); o.cil((0, 1.3, 0), .15, 1.8, "grafito", "y", 10); o.cil((0, 2.0, 0), .08, 2.4, "tubo", "y", 8); o.cil((0, 3.1, 0), .14, .4, "hollin", "y", 9); o.copias["canon"] = [(mat(None, V([*L, 0]) + V(ARMA) + V([0, 1.3, -.35])), suf(n)) for n, L in LUGAR.items()]


FLAG = (0, LUGAR["A"][1] - 3.9, 9.6)


def oruga(o):
    """Una oruga ancha por máquina."""
    T = Trenes(OR, {n: (L[0], L[1] + YO) for n, L in LUGAR.items()}, {n: f"sani_{n}" for n in LUGAR}, cubo="remiendo", disco="arena_o"); return T


TR = oruga(None)


def construir():
    o = Obra(); aerosan(o); TR.modelar(o); [o.copias.__setitem__(j, o.copias[j][:1] + o.copias[j][2::2]) for j in ("motriz", "tensora", "rodillos")]; n = len(o.copias["eslabon"]) // 6; o.copias["eslabon"] = [c for i, c in enumerate(o.copias["eslabon"]) if (i // n) % 2 == 0]
    o.en("asta", "sani"); o.tubo([(FLAG[0], FLAG[1], 4.7), (FLAG[0], FLAG[1], FLAG[2] + .1)], .055, "tabla", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .1), [(.03, -.02), (.16, .06), (.2, .18), (.1, .32), (.01, .62)], "oro", "z", 10, tapas=False); o.copias["asta"] = [(np.eye(4), suf("A"))]
    panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.0, 1.9)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    return o


ESCAPES = ()
TIROS = {"A": (8, 11, 14, 17, 44, 47, 50), "B": (18, 21, 24, 27, 54, 57, 60), "C": (28, 31, 34, 37, 62, 65)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"sani_{n}"] = ("hull", tuple(q + Z * 1.6)); H[f"pala_{n}"] = (f"sani_{n}", tuple(q + V(EJE))); c = q + V(ARMA) + V([0, 1.3, -.35]); H[f"canon_{n}"] = (f"sani_{n}", tuple(c)); H[f"muzzle_{n}"] = (f"canon_{n}", tuple(c + V([0, 3.6, 0])))
    H["bandera"] = ("sani_A", FLAG); TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin; TR.pose(p, a, t, 2)
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; p[f"pala_{n}"] = (rot("y", 90 * {"idle": 24, "move": 14, "attack": 24}[a] * t * (1 if i % 2 else -1)), (0, 0, 0)); p[f"sani_{n}"] = (I3, (0, 0, 0)); p[f"canon_{n}"] = (I3, (0, 0, 0))
        if a == "idle":
            p[f"sani_{n}"] = (rot("x", .25 * s(6 * v)), (0, 0, .02 * s(8 * v))); p[f"canon_{n}"] = (rot("z", 16 * s(v) - 16 * s(i * 2.1)) @ rot("x", 3 * s(2 * v)), (0, 0, 0))
        elif a == "move":
            p[f"sani_{n}"] = (rot("x", 1.8 * s(v)) @ rot("y", 1.6 * s(v + 1.)), (0, .35 * s(v), .12 * (1 + s(2 * v))))
        else:
            p[f"canon_{n}"] = (rot("z", (6 if i % 2 else -6) * (suave(f, 0, 8) - suave(f, 60, 71))), (0, rafaga(f, T, .22), 0)); p[f"sani_{n}"] = (I3, (0, rafaga(f, T, .05), 0))
    ondear(p, w); return p
