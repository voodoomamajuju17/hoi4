"""Móvil del Indostán, los Sowar: la caballería de Rajputana cruzaba el desierto de Thar en tropel, con la lanza baja. Hoy son tres jugaad, los autos de campo que en la India se arman con lo que
hay: caños soldados, cuatro ruedas grandes y un motor de bomba de agua. No los maneja nadie. Uno lleva lanzas cohete, otro una rotativa y el tercero un lanzagranadas."""
from zwi_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 2.8), 98), "arriba": ((-26, 34, 50), (0, 0, 2.0), 96), "costado": ((62, 8, 10), (0, 0, 3.2), 96), "atras": ((34, -48, 24), (0, -.4, 2.8), 98), "cerca": ((-22, 36, 14), (0, 3.4, 2.8), 62)}
LUGAR = {"A": (0, 3.6), "B": (7.2, -2.9), "C": (-7.2, -2.9)}
RF, RT, XF, XT, YF, YT = 1.25, 1.45, 2.45, 2.55, 3.3, -3.0
SEC = [(4.9, ((.35, 1.75), (.6, 1.85), (.7, 2.15), (.6, 2.45), (.35, 2.55))), (3.1, ((.75, 1.3), (1.05, 1.5), (1.25, 2.2), (1.05, 2.95), (.7, 3.1))), (.7, ((.95, 1.2), (1.45, 1.5), (1.65, 2.55), (1.4, 3.8), (.95, 4.0))), (-2.5, ((.95, 1.2), (1.45, 1.5), (1.65, 2.55), (1.45, 3.9), (1.0, 4.15))), (-4.3, ((.85, 1.7), (1.15, 1.9), (1.3, 2.55), (1.1, 3.4), (.8, 3.5)))]
ARMA = (0, -.7, 4.3)
COLA = (-1.25, -3.9, 3.6)                                                # antena látigo


def auto(o):
    o.en("auto", "auto"); k0 = len(o.partes); pt = carroceria(o, SEC, ["arena_o", ["escama", "arena", "violeta", "arena_o"], ["arena", "arena", "rosa2", "arena_o"], ["arena", "arena", "arena", "rosa2"]], ["arena_c", "arena", "arena_o", "arena_o"], e=.08, ch=.03, junta=.018); f = lambda i, j, k=.08: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(1, 4); F.ventana(.0, .02, 1.1, .62, .12, "arena_o"); F = f(2, 1); filete(F, 0, 0, F.w - .3, F.h - .2, 0, .05); guarda(F, 0, 0, 2.2, .42); F = f(2, 3); filete(F, 0, 0, F.w - .3, F.h - .2, 0, .05); F = f(3, 2); F.rejilla(0, .1, 1.2, 1.0, 5)
    F = f(2, 2); dhal(F, 1.05, 0, .52, 0)
    # tren: brazos, resortes, dirección
    for y, x, R in ((YF, XF, RF), (YT, XT, RT)):
        for d in (-.55, .55):
            o.tubo([(.9, y + d, 1.55), (x - .35, y, R - .15)], .09, "grafito", 6); o.tubo([(1.0, y + d, 2.2), (x - .35, y, R + .3)], .08, "grafito", 6)
        o.tubo([(1.25, y - .1, 3.0), (x - .45, y, R + .1)], .13, "bronce", 8); o.tubo([(1.33, y - .1, 2.75), (x - .6, y, R + .4)], .2, "escama", 8); o.cil((x - .3, y, R), .42, .4, "grafito", "x", 12, b=.04)
    for y, x, R, m in ((YF, XF, RF, "arena"), (YT, XT, RT, "arena")):    # guardabarros
        arco_rueda(o, x - .5, x + .5, y, R + .26, .45, math.pi - .35, [m], 8, aro=R); o.tubo([(x - .4, y, 2 * R + .2), (1.2, y, 2.7)], .07, "grafito", 5)
    # jaula de caños
    o.tubo([(.95, 3.0, 3.1), (1.35, 1.0, 5.0), (1.4, -2.6, 5.1), (1.2, -4.3, 3.4)], .1, "azufre", 7); o.tubo([(1.35, 1.0, 5.0), (1.5, .6, 3.8)], .09, "azufre", 6); o.tubo([(1.4, -2.6, 5.1), (1.5, -2.6, 3.9)], .09, "azufre", 6)
    o.tubo([(1.0, -3.4, 1.8), (1.5, -4.5, 1.9), (1.5, -5.0, 2.3)], .13, "tubo", 8); espejar(o, k0)
    [o.tubo([(-x, y, z), (x, y, z)], .09, "azufre", 6) for x, y, z in ((1.35, 1.0, 5.0), (1.4, -2.6, 5.1))]
    for s in (1, -1):
        F = f(2, 2); u = Cara(o, F.c * V([s, 1, 1]), Y * s, Z); hindi(o, u.q(.45 * -s, 0, .03), "sawar", .52, "cal_p", "negro_p")
    # trompa: paragolpes, tres faros, cadena; cola: motor de bomba a la vista
    o.tubo([(-1.5, 4.5, 1.6), (-1.1, 5.35, 1.7), (1.1, 5.35, 1.7), (1.5, 4.5, 1.6)], .13, "grafito", 7); [(o.torno((x, 5.0, 2.75), [(.12, -.3), (.27, -.15), (.3, .1), (.25, .1)], "bronce", "y", 12, tapas=False), o.cil((x, 5.05, 2.75), .25, .03, "luz", "y", 12)) for x in (-.65, 0, .65)]; o.tubo([(-.9, 4.75, 2.55), (.9, 4.75, 2.55)], .06, "grafito", 5); cadenas(o, (1.0, 5.5, 1.75), (-1.0, 5.5, 1.75), 4, .16, .42)
    o.caja((0, -4.9, 2.6), (1.4, 1.1, 1.2), "grafito", b=.1); [o.caja((0, -4.95, 2.15 + .2 * i), (1.6, 1.25, .07), "acero") for i in range(5)]; o.cil((0, -5.5, 2.6), .62, .16, "bronce", "y", 16, b=.03); [o.caja((0, 0, .32), (.2, .06, .55), "acero", r=rot("y", 60 * i), t=(0, -5.62, 2.6)) for i in range(6)]; o.cil((0, -5.62, 2.6), .14, .16, "escama", "y", 8); o.cil((-.4, -4.8, 3.4), .1, .8, "tubo", "z", 8); limon(o, (.85, -5.3, 2.2)); rollo(o, (0, -3.5, 4.0), 2.0, .28)
    o.caja((0, ARMA[1], 4.2), (1.9, 1.9, .16), "arena_o", b=.03); o.caja((0, -.2, 1.35), (1.7, 7.2, .3), "negro2", b=.05); o.cil((0, YT, RT), .13, 4.4, "acero", "x", 8)
    o.copias["auto"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]


def ruedas(o):
    ruedota(o, "del", "del", RF, .85, llanta="bronce", cubo="escama", tacos=12, lados=18); ruedota(o, "tra", "tra", RT, 1.05, llanta="bronce", cubo="escama", tacos=12, lados=18)
    for j, x, y, R in (("del", XF, YF, RF), ("tra", XT, YT, RT)):
        o.copias[j] = [(mat(None, (L[0], L[1] + y, R)) @ (np.eye(4) if s > 0 else ESX) @ mat(None, (x, 0, 0)), suf(n)) for n, L in LUGAR.items() for s in (1, -1)]


def armas(o):
    base = lambda: (o.cil((0, 0, .1), .7, .2, "grafito", "z", 16, b=.03), o.caja((0, 0, .5), (.5, .6, .7), "arena_o", b=.05))
    o.en("lanzas", "arma"); base(); o.mover(mat(rot("x", 5), (0, .3, 1.15)))           # seis lanzas cohete, largas, con su banderín en la cola
    for i, (x, z) in enumerate(((-.72, 0), (0, 0), (.72, 0), (-.72, .52), (0, .52), (.72, .52))):
        o.torno((x, 0, z), [(.13, -2.2), (.2, -2.2), (.2, .9), (.13, .9)], "arena_o", "y", 9, tapas=False); o.cil((x, 1.0, z), .07, 2.6, "acero", "y", 7); o.torno((x, 2.2, z), [(.08, 0), (.15, .1), (.17, .5), (.12, .8), (.01, 1.5)], "escama", "y", 8); o.cil((x, -2.1, z), .15, .03, "hueco", "y", 8)
    [o.caja((0, y, .26), (2.0, .13, 1.0), "bronce", b=.03) for y in (-1.6, .5)]; o.volver(); visor(o, (.0, .2, 1.95), .5, "arena_o", False)
    o.en("rotativa", "arma"); base(); o.caja((0, -.1, 1.05), (.7, 1.5, .6), "arena_o", b=.06); o.cil((-.7, -.2, .95), .45, .5, "bronce", "x", 14, b=.04); o.cil((0, .9, 1.05), .3, .5, "grafito", "y", 14)
    for i in range(6):
        t = math.pi / 3 * i; o.cil((.17 * math.cos(t), 2.3, 1.05 + .17 * math.sin(t)), .055, 2.6, "tubo", "y", 6)
    [o.cil((0, y, 1.05), .26, .1, "grafito", "y", 14) for y in (1.7, 3.3)]; visor(o, (.62, -.1, .9), .55, "arena_o", False)
    o.en("granadas", "arma"); base(); o.caja((0, -.1, 1.05), (.75, 1.6, .65), "arena_o", b=.06); o.cil((0, 1.3, 1.05), .24, 1.5, "escama", "y", 12); o.cil((0, 2.3, 1.05), .17, .9, "tubo", "y", 10); o.torno((0, 2.5, 1.05), [(.17, 0), (.26, .05), (.26, .4), (.15, .4)], "grafito", "y", 12, tapas=False); o.cil((.7, -.2, .85), .5, .55, "azufre", "x", 16, b=.05); visor(o, (-.62, -.1, .9), .55, "arena_o", False)
    q = {n: mat(None, V([*L, 0]) + V(ARMA)) for n, L in LUGAR.items()}; o.copias |= {"lanzas": [(q["A"], suf("A"))], "rotativa": [(q["B"], suf("B"))], "granadas": [(q["C"], suf("C"))]}


def latigo(o):
    """Antena larga con gallardete: se dobla con la marcha."""
    o.en("latigo", "latigo"); o.cil((0, 0, .2), .1, .4, "grafito", "z", 8); o.tubo([(0, 0, .3), (0, -.12, 2.6), (0, -.5, 5.2)], .035, "negro2", 4); A = [(0, -.5, 5.2), (0, -.34, 4.2), (0, -2.0, 4.55)]
    for s, m in ((1, "tela_a"), (-1, "tela_a")):
        P = [V(p) + X * .01 * s for p in A]; o.malla(P, [(0, 1, 2)[::s]], m); q = [V(A[0]) * .6 + V(A[1]) * .4, V(A[0]) * .4 + V(A[1]) * .6, V(A[2]) * .8 + V(A[0]) * .1 + V(A[1]) * .1]; o.malla([v + X * .025 * s for v in q], [(0, 1, 2)[::s]], "rubia_p")
    o.copias["latigo"] = [(mat(None, V([*L, 0]) + V(COLA)), suf(n)) for n, L in LUGAR.items()]


def construir():
    o = Obra(); auto(o); ruedas(o); armas(o); latigo(o); return o


ESCAPES = ()
TIROS = {"A": (8, 16, 24, 32, 40, 48), "B": (12, 14, 16, 18, 20, 22, 44, 46, 48, 50, 52, 54), "C": (26, 31, 36, 56, 61)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"auto_{n}"] = ("hull", tuple(q + Z * 1.6)); H[f"del_{n}"] = ("hull", tuple(q + V([0, YF, RF]))); H[f"tra_{n}"] = ("hull", tuple(q + V([0, YT, RT]))); a = q + V(ARMA); H[f"arma_{n}"] = (f"auto_{n}", tuple(a)); H[f"muzzle_{n}"] = (f"arma_{n}", tuple(a + V({"A": [0, 3.9, 1.7], "B": [0, 3.7, 1.05], "C": [0, 3.0, 1.05]}[n]))); H[f"latigo_{n}"] = (f"auto_{n}", tuple(q + V(COLA)))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; m = a == "move"; p[f"del_{n}"] = (rot("x", -120 * t) if m else I3, (0, 0, .07 * (1 + s(2 * v + 1)) if m else 0)); p[f"tra_{n}"] = (rot("x", -120 * t) if m else I3, (0, 0, .07 * (1 + s(2 * v - 1)) if m else 0)); p[f"auto_{n}"], p[f"arma_{n}"] = (I3, (0, 0, 0)), (I3, (0, 0, 0)); p[f"latigo_{n}"] = (rot("x", (6 if m else 2) * s(2 * v if m else v)) @ rot("y", 2 * s(v + 1)), (0, 0, 0))
        if a == "idle":
            p[f"auto_{n}"] = (I3, (0, 0, .018 * s(12 * v))); p[f"arma_{n}"] = (rot("z", 26 * s(v) - 26 * s(i * 2.1)), (0, 0, 0))
        elif m:
            p[f"auto_{n}"] = (rot("x", 2.2 * s(2 * v)) @ rot("y", 1.8 * s(v + 1.)), (0, .3 * s(v), .12 * (1 + s(2 * v + .6))))
        else:
            p[f"arma_{n}"] = (rot("z", (8 if i % 2 else -8) * (suave(f, 0, 7) - suave(f, 62, 71))), (0, rafaga(f, T, .2), 0)); p[f"auto_{n}"] = (rot("x", -.6 * rafaga(f, T, 1.)), (0, rafaga(f, T, .06), 0))
    return p
