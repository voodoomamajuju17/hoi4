"""Mecanizado del Kongo, el Creuseur: en Katanga, creuseur es quien cava. Es la cargadora de las galerías, baja, partida al medio y con cuatro ruedas enormes con cadenas, que un
sindicato minero blindó para llevar a su gente. El balde va adelante y es el escudo: en combate se levanta, para el fuego y abre camino. Atrás, el módulo de la tropa, con sus troneras."""
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 1.2, 3.4), 90), "arriba": ((-26, 34, 50), (0, .6, 2.6), 84), "costado": ((62, 8, 10), (0, 1.0, 3.8), 94), "atras": ((34, -48, 24), (0, -.4, 3.6), 92)}
RR, RW, RX = 2.45, 1.9, 3.95
PIV = (0, .9, 2.6)                                                      # la articulación
EJES = (6.0, -5.6)
BAL = (0, 9.3, 3.0)                                                    # giro del balde
TORRE, CANON, LC = (0, 4.4, 5.0), (0, 1.75, 1.0), 7.4
PT, FLAG = (0, -7.6, 7.05), (2.7, -10.9, 10.6)
Z0, Z1 = 2.1, 6.95


def frente(o):
    o.en("frente", "frente"); k0 = len(o.partes)
    pt = coraza(o, [(9.0, 1.7, 2.35, 1.6, 2.2, 3.0, 4.1), (7.2, 2.1, 2.7, 2.2, 1.7, 3.2, 4.9), (2.4, 2.1, 2.7, 2.3, 1.7, 3.2, 4.95), (1.5, 1.5, 1.9, 1.6, 1.9, 3.1, 4.5)], "arena_o", ["arena_c", "arena", "arena_o"], ["arena_c", "arena", "arena_o"], e=.12, ch=.045, junta=.015)
    # guardabarros ancho sobre la rueda, con clavos arriba
    a = np.linspace(28, 152, 7); P = [(EJES[0] + 2.95 * math.cos(math.radians(g)), RR + 2.75 * math.sin(math.radians(g))) for g in a]
    for (y0, z0), (y1, z1) in zip(P, P[1:]):
        o.chapa([(2.5, y1, z1), (5.0, y1, z1), (5.0, y0, z0), (2.5, y0, z0)], "arena", e=.16, junta=.0, ch=.03); o.chapa([(2.5, y0, z0), (5.0, y0, z0), (5.0, y1, z1), (2.5, y1, z1)], "arena_o", e=.03, junta=0, ch=.01)
    for s, i in ((1, 2), (-1, 3)):
        (y0, z0), (y1, z1) = P[i], P[i + 1]; G = Cara.entre(o, (2.6, y1, z1), (4.95, y1, z1), (4.95, y0, z0), (2.6, y0, z0), .16); nkondi(G, 0, 0, G.w - .3, G.h - .2, .5, .62, 7 + i)
    # brazos del balde y sus cilindros
    o.losa([(3.4, 3.3), (4.4, 2.7), (9.5, 2.5), (9.6, 3.4), (8.4, 3.7), (4.2, 4.1)], 1.75, 2.2, "arena_o", ch=.05); o.cil((2.0, 9.3, 3.0), .42, .7, "cobre", "x", 12, b=.05); o.tubo([(1.35, 5.2, 3.9), (1.35, 7.4, 4.35)], .24, "arena_o", 8); o.tubo([(1.35, 7.2, 4.3), (1.35, 10.2, 4.5)], .13, "acero", 8)
    casco_minero(o, (2.0, 8.9, 4.75), (0, 1, 0), 1.); casco_minero(o, (1.15, 8.9, 4.75), (0, 1, 0), 1.); o.caja((1.6, 8.7, 4.5), (1.7, .3, .25), "arena_o")
    espejar(o, k0); o.cil((0, .9, 2.4), .75, 2.2, "grafito", "z", 14, b=.06); [o.torno((0, .9, z), [(.78, 0), (.85, .02), (.85, .2), (.78, .22)], "cobre", "z", 14, tapas=False) for z in (1.6, 3.1)]
    o.cil((0, EJES[0], RR), .5, 5.4, "negro2", "x", 10); o.cil((0, TORRE[1], TORRE[2] - .04), 2.0, .2, "grafito", "z", 24)
    T = Cara.entre(o, (1.6, 9.0, 4.2), (-1.6, 9.0, 4.2), (-2.1, 7.2, 5.02), (2.1, 7.2, 5.02), .1); T.ventana(0, 0, 2.6, .95)


def balde(o):
    """El balde: chapa curva con dientes, y la cruz de cobre fundida en el lomo. Origen en su perno."""
    o.en("balde", "balde"); C = [(3.6, -1.9), (1.3, -2.15), (.55, -1.7), (.25, -.6), (.55, .6), (1.5, 1.35)]; e = .22; W = 4.75
    I = [(y + .0, z) for y, z in C]; n = [(0, 1), (.2, .98), (.8, .6), (1, 0), (.8, -.6), (.4, -.9)]; J = [(y + a * e, z + b * e) for (y, z), (a, b) in zip(C, n)]
    for (a, b, c, d) in zip(C, C[1:], J, J[1:]):
        o.malla([(-W, *a), (W, *a), (W, *b), (-W, *b)], [(3, 2, 1, 0)], "arena"); o.malla([(-W, *c), (W, *c), (W, *d), (-W, *d)], [(0, 1, 2, 3)], "acero")
    o.malla([(-W, *C[-1]), (W, *C[-1]), (W, *J[-1]), (-W, *J[-1])], [(3, 2, 1, 0)], "cobre"); o.malla([(-W, *C[0]), (W, *C[0]), (W, *J[0]), (-W, *J[0])], [(0, 1, 2, 3)], "acero")
    for s in (1, -1):
        o.losa([*C, (2.1, .9)], s * W - (.08 if s > 0 else .2), s * W + (.2 if s > 0 else .08), "arena_o", ch=.03)
    for i in range(8):
        x = (i - 3.5) * 1.22; o.caja((0, 0, 0), (.5, 1.0, .28), "clavo", b=.04, afina=(.6, .8), t=(x, 3.75, -1.86)); o.caja((x, 3.3, -1.8), (.66, .5, .36), "arena_o", b=.05)
    # visera de clavos sobre el labio de arriba: lo que se le viene encima a la dotación
    nkondi(Cara(o, (0, 1.55, 1.4), X, Y), 0, 0, 9.2, .5, .42, .8, 31)
    F = Cara(o, (0, .24, -.55), -X, V([0, .08, 1.])); F.placa(0, .1, 3.6, .3, "arena_o", .06); [F.caja(x, 0, .3, 1.8, .2, "arena_o", 0, .03) for x in (-2.0, 2.0)]


def modulo(o):
    o.en("modulo", "hull"); k0 = len(o.partes)
    pt = coraza(o, [(.2, 2.0, 2.5, 2.1, Z0 + .3, 4.4, 6.3), (-.9, 2.5, 3.1, 2.55, Z0, 4.5, Z1), (-10.4, 2.5, 3.1, 2.55, Z0, 4.5, Z1), (-11.6, 2.4, 2.9, 2.4, Z0 + .4, 4.4, 6.5)], "arena_o", ["arena_c", "arena", "arena_o"], ["arena_c", "arena", "arena_o"], e=.12, ch=.045, junta=.015)
    F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .12); kuba(o, F.q(0, .55, .02), F.w - .5, .95, .5, 4); [tapa_tiro(F, u, -.45) for u in (-3.4, -1.15, 1.15, 3.4)]
    a = np.linspace(22, 158, 8); P = [(EJES[1] + 2.95 * math.cos(math.radians(g)), RR + 2.75 * math.sin(math.radians(g))) for g in a]
    for (y0, z0), (y1, z1) in zip(P, P[1:]):
        o.chapa([(2.9, y1, z1), (5.0, y1, z1), (5.0, y0, z0), (2.9, y0, z0)], "arena", e=.16, junta=.0, ch=.03); o.chapa([(2.9, y0, z0), (5.0, y0, z0), (5.0, y1, z1), (2.9, y1, z1)], "arena_o", e=.03, junta=0, ch=.01)
    # estribo de baterías entre las ruedas, con cruces; techo con dos filas de clavos
    o.caja((3.9, -1.25, 2.5), (2.0, 2.0, 1.7), "arena_o", b=.08); F = Cara(o, (4.9, -1.25, 2.55), Y, Z); F.placa(0, 0, 1.8, 1.5, "arena_c", .1, .15); cruceta(F, 0, 0, .74, k=.1, e=.12); o.caja((3.9, -10.2, 2.9), (1.9, 1.9, 1.3), "arena_o", b=.08); F = Cara(o, (4.85, -10.2, 2.9), Y, Z); F.rejilla(0, 0, 1.5, 1.0, 5)
    T = Cara(o, (2.15, -5.6, Z1 + .12), X, Y); nkondi(T, 0, 0, .65, 9.2, .5, .7, 17); casco_minero(o, (1.5, .35, 6.75), (0, 1, 0), .95)
    espejar(o, k0)
    [o.caja((0, .42 + .36 * i, 3.4), (2.9 - .2 * (i % 2), .3, 2.3 - .2 * (i % 2)), "goma", b=.08) for i in range(3)]       # fuelle de la articulación
    T = Cara(o, (0, -3.2, Z1 + .12), X, Y); T.escotilla(0, .4, .85, "arena_c", 0); bandera_q(o, T.q(0, -1.6, .02), 2.4, 1.6)
    # portón de atrás, con el lema
    F = Cara.entre(o, (-2.3, -11.62, 2.6), (2.3, -11.62, 2.6), (2.2, -11.62, 6.3), (-2.2, -11.62, 6.3), .05); F.puerta(0, -.1, 4.0, 3.3, "arena", 0); F.placa(0, .95, 3.2, .7, "arena_o", .05, .06, .1); rotulo(o, F.q(0, .95, .17), "KGO 23", .46); cruceta(F, 0, -.55, .8, k=.1); [casco_minero(o, (s * 2.5, -11.7, 5.6), (0, -1, 0), .55) for s in (1, -1)]
    o.cil((0, EJES[1], RR), .5, 6.0, "negro2", "x", 10); bidones(o, (-3.9, -9.75, 3.55), 2, 0, "y"); saco(o, (3.9, -10.2, 3.55), 1.7, 1.9, 1.1, "bulto", 80); lokole(o, (0, -10.6, Z1 + .5), 0, 2.4, .42)
    o.tubo([(FLAG[0], FLAG[1], 6.8), (FLAG[0], FLAG[1], FLAG[2] + .1)], .05, "acero", 6); antena_l(o, (-2.4, -10.7, 6.95), 4.6); pantografo(o, PT)


def tapa_tiro(F, u, v):
    """Tronera con tapa corrediza y visor, para tirar desde adentro."""
    F.placa(u, v, 1.25, .7, "arena_o", .1, .1); F.caja(u, v - .06, .42, .3, .05, "hueco", .1); F.caja(u + .4, v - .06, .32, .42, .08, "arena_c", .1, .02); F.caja(u, v + .24, .5, .1, .09, "lente", .1)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes)
    pt = coraza(o, [(2.0, .8, 1.15, .7, .1, .7, 1.5), (.8, 1.55, 1.95, 1.3, .1, .75, 1.95), (-1.4, 1.6, 2.0, 1.4, .1, .75, 1.95), (-2.6, 1.2, 1.55, 1.1, .35, .8, 1.7)], "arena_o", ["arena_c", "arena", "arena"], ["arena_c", "arena", "arena"], e=.11, ch=.04, junta=.015)
    F = Cara.entre(o, pt(1, 2), pt(0, 2), pt(0, 3), pt(1, 3), .11); nkondi(F, 0, 0, F.w - .25, F.h - .2, .42, .55, 3); lanzahumo(o, (1.75, -1.0, .75), -65, 3, False, .7); espejar(o, k0)
    T = Cara(o, (0, 0, 2.06), X, Y); T.escotilla(-.65, -.6, .62, "arena_c", 3); visor(o, (.8, .1, 2.0), .75)


def armas(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.3, -.4), (.5, -.15), (.54, .2), (.4, .4)], "arena_o", "y", 14); o.caja((0, .8, 0), (.62, 1.2, .62), "arena_c", b=.08); o.cil((0, 1.1 + (LC - 1.3) / 2, 0), .14, LC - 1.2, "tubo", "y", 10); o.torno((0, 1.4, 0), [(.16, 0), (.25, .05), (.22, 1.7), (.15, 1.8)], "arena_o", "y", 12, tapas=False)
    o.torno((0, LC - .7, 0), [(.14, 0), (.24, .05), (.24, .65), (.2, .7), (.09, .7), (.09, .2)], "grafito", "y", 12, tapas=False); [o.caja((s * .22, LC - .7 + d, 0), (.07, .14, .2), "hueco") for d in (.2, .45) for s in (1, -1)]


def cadenas(o):
    """Cadenas de protección sobre la goma, como las que usan las cargadoras contra la roca filosa. En el mismo juego que la rueda."""
    n, w, r = 12, RW / 2, RR * 1.045
    for k in range(n):
        a = [math.radians(360 / n * (k + d)) for d in (0, .5, 1)]; f = lambda x, g, q=r: (x, q * math.sin(g), q * math.cos(g))
        o.tubo([f(-w * .8, a[0]), f(0, a[1], r * 1.012), f(w * .8, a[0]), f(w * 1.04, a[0], RR * .84)], .06, "clavo", 3); o.tubo([f(-w * .8, a[0]), f(0, a[0] - math.pi / n, r * 1.012), f(w * .8, a[0])], .06, "clavo", 3)
    P = [(w * 1.04, RR * .84 * math.sin(2 * math.pi * k / n), RR * .84 * math.cos(2 * math.pi * k / n)) for k in range(n + 1)]; o.tubo(P, .06, "clavo", 3)


def construir():
    o = Obra(); frente(o); balde(o); modulo(o); torre(o); armas(o); ruedota(o, "rueda", "eje", RR, RW, llanta="arena_o", cubo="cobre", tacos=12, lados=20); cadenas(o); o.copias["rueda"] = lugares(EJES, RX, RR); T = V(TORRE)
    panio(o, "bandera", "bandera", 2.6, 1.65, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 2.6, 1.65))
    o.copias |= {j: [(np.eye(4), igual)] for j in ("frente", "modulo")} | {"balde": [(mat(None, BAL), igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TIROS = (16, 19, 22, 25, 44, 47, 50, 53)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T, c = V(TORRE), V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 2.6)), "frente": ("hull", PIV), "balde": ("frente", BAL), "torre": ("frente", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .1, 0]))), "bandera": ("hull", FLAG)}
    huesos_pant(H, PT)
    for l in "DI":
        for i, y in enumerate(EJES):
            H[f"eje_{l}{i}"] = ("frente" if i == 0 else "hull", (lado(l) * RX, y, RR))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 26, .6)], 1.1, TIROS, .06); s = math.sin
    p["canon"] = (rot("x", 4 + 4 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0)); p["frente"] = (rot("z", 5.5 * s(w)) @ rot("y", 1.6 * s(w + 1.3)) if a == "move" else I3, (0, 0, 0)); k = {"idle": 4 + 4 * s(w), "move": 12 + 2 * s(2 * w), "attack": 0}[a]
    if a == "attack":
        k = 34 * (suave(f, 0, 12) - suave(f, 58, 71)); p["torre"] = (rot("z", 10 * suave(f, 4, 14) - 24 * suave(f, 28, 42) + 14 * suave(f, 57, 71)), (0, 0, 0)); p["canon"] = (rot("x", 6 * (suave(f, 0, 12) - suave(f, 57, 71))), (0, rafaga(f, TIROS, .28), 0))
    p["balde"] = (rot("x", k), (0, 0, 0)); rodar(p, a, t, w, 2, 60, .04); pose_pant(p, 14 + 14 * (.5 - .5 * math.cos(w)) if a == "idle" else 0.); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
