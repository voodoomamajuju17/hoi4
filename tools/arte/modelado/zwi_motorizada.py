"""Motorizada del Indostán: tres tuk-tuks blindados. En los callejones de Jaipur un camión no dobla; esto sí. Adentro entran cuatro por máquina, detrás de la celosía. El primero lleva la
bandera y una ametralladora; el segundo, ocho cohetes de Mysore; el tercero, otra ametralladora y todo lo que no entró en los otros dos."""
from zwi_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 3.4), 98), "arriba": ((-26, 34, 50), (0, 0, 2.4), 96), "costado": ((62, 8, 10), (0, 0, 3.6), 96), "atras": ((34, -48, 24), (0, -.4, 3.4), 98), "cerca": ((-22, 36, 14), (0, 3.4, 3.6), 62)}
LUGAR = {"A": (0, 3.6), "B": (6.6, -2.6), "C": (-6.6, -2.6)}
RF, RT, WT = 1.05, 1.15, .85
YF, YT, XT = 4.7, -2.6, 2.05
SEC = [(4.25, ((.5, 2.55), (.85, 2.7), (1.0, 3.3), (.9, 4.0), (.55, 4.2))), (3.5, ((.8, 2.1), (1.4, 2.35), (1.55, 3.35), (1.4, 4.35), (.9, 4.65))), (1.9, ((1.1, 1.5), (1.95, 1.8), (2.1, 3.5), (1.85, 5.9), (1.25, 6.4))), (-3.7, ((1.1, 1.5), (2.05, 1.8), (2.2, 3.5), (1.95, 6.1), (1.3, 6.6))), (-4.3, ((1.0, 1.9), (1.85, 2.1), (2.0, 3.5), (1.75, 5.8), (1.15, 6.2)))]
ARMA = (0, -.4, 6.75)
FLAG = (1.2, LUGAR["A"][1] - 3.9, 11.4)


def ojo(F, u, v, R, s, k=0.):
    """El ojo pintado: para que el camión vea la ruta."""
    q = F.q(u, v, k + .012); A = [(-1, -.1), (-.5, -.42), (.2, -.46), (.75, -.2), (1.1, .16), (.55, .38), (0, .46), (-.6, .32)]; e = lambda f: [(x * R * f * s, y * R * f) for x, y in A]; poli(F.o, q, e(1.16), "negro_p"); poli(F.o, q, e(1.), "cal_p", .004); disco(F.o, q, R * .42, "petroleo_p", .008, 14); disco(F.o, q, R * .2, "negro_p", .012, 10)


def tuk(o):
    o.en("tuk", "tuk"); k0 = len(o.partes); pt = carroceria(o, SEC, ["arena_o", ["escama", "violeta", "violeta", "escama"], ["azufre", "azufre", "azufre", "azufre"], ["azufre", "azufre", "azufre", "azufre"]], ["azufre", "arena_o", "arena_o", "arena_o"], e=.09, ch=.035, junta=.018); f = lambda i, j, k=.09: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(1, 4); F.ventana(-.05, .0, .95, 1.7, .14, "arena_o"); F = f(1, 3); F.ventana(.12, .1, 1.35, .75, .12, "arena_o"); F = f(1, 2); ojo(F, .1, -.1, .5, 1)
    F = f(2, 1); filete(F, 0, 0, F.w - .4, F.h - .35, 0, .06); loto(o, F.q(-1.6, 0), .5, "azafran_p", "rubia_p"); loto(o, F.q(1.6, 0), .5, "azafran_p", "rubia_p"); guarda(F, 0, 0, 1.6, .5, 0)
    F = f(2, 2); F.placa(0, -.1, 5.1, 1.95, "negro2", .04, .12); jali(F, -1.0, -.1, 2.75, 1.75, .06, .5, patas=False); F.puerta(1.7, -.1, 1.7, 1.9, "escama", 0, .15); guarda(F, 0, 1.15, 5.2, .26, 0, "rubia_p")
    F = f(3, 2); F.caja(0, -.5, .4, .34, .12, "roja", 0, .03)
    # guardabarros de atrás y tensores del toldo
    arco_rueda(o, XT - .5, XT + .64, YT, RT + .24, -.1, math.pi + .1, "escama", 10, aro=RT)
    o.tubo([(1.45, 2.2, 6.35), (1.55, -3.8, 6.55)], .07, "acero", 5); [o.tubo([(1.45, y, 6.2), (1.5, y, 6.95), (0, y, 7.0)], .05, "acero", 5) for y in (-1.9, -3.4)]
    o.tubo([(1.0, -4.0, 1.6), (1.5, -4.6, 1.5)], .13, "tubo", 8); o.tubo([(1.55, 1.7, 5.2), (2.5, 2.1, 5.4)], .04, "grafito", 4); o.caja((2.6, 2.15, 5.4), (.4, .08, .7), "arena_o", b=.03)
    espejar(o, k0)
    # trompa: faro grande, horquilla y guardabarros de la rueda
    o.torno((0, 4.25, 3.5), [(.3, -.1), (.52, .02), (.58, .2), (.58, .42), (.5, .42), (.46, .3)], "bronce", "y", 18, tapas=False); o.cil((0, 4.52, 3.5), .48, .05, "luz", "y", 18); [o.caja((0, 4.68, 3.5), d, "grafito") for d in ((.05, .05, 1.0), (1.0, .05, .05))]
    [o.tubo([(s * .5, 3.6, 2.7), (s * .62, YF - .15, 2.0), (s * .62, YF, RF)], .12, "grafito", 7) for s in (1, -1)]; [o.tubo([(s * .62, 3.7, 3.0), (s * .62, YF - .2, 1.7)], .15, "bronce", 8) for s in (1, -1)]
    arco_rueda(o, -.5, .5, YF, RF + .22, .35, math.pi - .1, "escama", 9, aro=RF)
    cadenas(o, (.95, 4.35, 2.75), (-.95, 4.35, 2.75), 4, .16, .42); limon(o, (.0, 4.95, 3.0)); bocinas(o, (0, 2.1, 6.45), .85)
    # arriba: toldo negro bajo y cajón del arma; atrás, cartel y celosía
    T = Cara(o, (0, 0, 6.62), X, Y); T.placa(0, -.4, 2.3, 2.3, "arena_o", .1, .3); F = Cara(o, (0, -4.36, 4.7), X, Z); F.placa(0, 0, 2.9, 1.7, "negro2", .04, .1); jali(F, 0, 0, 2.6, 1.4, .06, .46, patas=False); F.placa(0, -1.55, 3.5, .62, "escama", .1, .06); horn_ok(F, 0, -1.55, .29, .1); o.caja((0, -4.6, 1.75), (3.8, .3, .35), "arena_o", b=.05); cadenas(o, (-1.7, -4.78, 1.85), (1.7, -4.78, 1.85), 6, .15, .4)
    o.caja((0, .2, 1.65), (2.0, 7.0, .5), "negro2", b=.05); o.cil((0, YT, RT), .16, 3.6, "acero", "x", 8); o.caja((0, YT, RT), (.8, .8, .7), "negro2", b=.1)
    o.copias["tuk"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]


def ruedas(o):
    ruedota(o, "del", "del", RF, .62, llanta="bronce", cubo="escama", tacos=12, lados=18); ruedota(o, "tra", "tra", RT, WT, llanta="bronce", cubo="escama", tacos=12, lados=18)
    o.copias["del"] = [(mat(None, (L[0], L[1] + YF, RF)), suf(n)) for n, L in LUGAR.items()]; o.copias["tra"] = [((mat(None, (L[0], L[1] + YT, RT)) @ (np.eye(4) if s > 0 else ESX) @ mat(None, (XT, 0, 0))), suf(n)) for n, L in LUGAR.items() for s in (1, -1)]


def armas(o):
    o.en("mg", "arma"); o.cil((0, 0, .08), .85, .16, "grafito", "z", 18, b=.03); o.cil((0, 0, .5), .22, .8, "grafito", "z", 10)
    for s in (1, -1):
        o.chapa([V(p) for p in ([(s * .22, .75, .35), (s * 1.0, .45, .4), (s * .95, .4, 1.5), (s * .22, .6, 1.7)][::-s])], "azufre", e=.08, ch=.03, junta=0); o.chapa([V(p) for p in ([(s * .22, .75, .35), (s * 1.0, .45, .4), (s * .95, .4, 1.5), (s * .22, .6, 1.7)][::s])], "arena_o", e=.03, ch=0, junta=0)
    o.caja((0, .1, .95), (.42, 1.6, .42), "grafito", b=.05); o.caja((-.45, 0, .85), (.4, .7, .5), "violeta", b=.04); o.cil((0, 1.5, .98), .13, 1.5, "tubo", "y", 9); o.cil((0, 2.6, .98), .07, 1.8, "tubo", "y", 8); o.cil((0, 3.5, .98), .13, .3, "grafito", "y", 8); visor(o, (.5, -.2, .9), .5, "arena_o", False)
    o.en("cohetera", "arma"); o.cil((0, 0, .08), .85, .16, "grafito", "z", 18, b=.03); o.caja((0, -.1, .45), (.5, .6, .8), "grafito", b=.05); o.mover(mat(rot("x", 14), (0, .1, 1.2)))
    for x in (-.66, -.22, .22, .66):
        for z in (0, .44):
            o.torno((x, 0, z), [(.13, -1.7), (.19, -1.7), (.19, 1.6), (.13, 1.6)], "bronce", "y", 9, tapas=False); o.cil((x, -1.6, z), .15, .03, "hueco", "y", 8); o.torno((x, 1.3, z), [(.12, 0), (.12, .35), (.01, .75)], "escama", "y", 8); o.cil((x, 1.45, z), .17, .03, "hueco", "y", 8)
    [o.caja((0, y, .22), (1.86, .14, 1.02), m, b=.03) for y, m in ((-1.0, "azufre"), (.9, "azufre"))]; o.volver()
    q = {n: V([*L, 0]) + V(ARMA) for n, L in LUGAR.items()}; o.copias["mg"] = [(mat(None, q[n]), suf(n)) for n in "AC"]; o.copias["cohetera"] = [(mat(None, q["B"]), suf("B"))]


def carga(o):
    o.en("carga", "tuk_C"); L = V([*LUGAR["C"], 0]); bultos(o, tuple(L + V([0, -2.65, 7.05])), 2.8, 2.2, 1.2, 4); [bidon(o, tuple(L + V([x, -4.95, 1.9])), "bidon", 90) for x in (-.9, .9)]
    o.en("asta", "tuk_A"); o.tubo([(FLAG[0], FLAG[1], 5.0), (FLAG[0], FLAG[1], FLAG[2] + .1)], .05, "cana", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .1), [(.03, 0), (.14, .07), (.17, .18), (.08, .3), (.01, .6)], "oro", "z", 10, tapas=False); L = V([*LUGAR["A"], 0]); rollo(o, tuple(L + V([0, -2.6, 7.25])), 2.6, .26)
    o.en("rollos", "tuk_B"); L = V([*LUGAR["B"], 0]); [rollo(o, tuple(L + V([0, y, 7.2])), 2.6, .24) for y in (-2.3, -2.95)]; antena_l(o, tuple(L + V([-1.2, -3.8, 6.4])), 4.)
    for j in ("carga", "asta", "rollos"):
        o.copias[j] = [(np.eye(4), igual)]


def construir():
    o = Obra(); tuk(o); ruedas(o); armas(o); carga(o); panio(o, "bandera", "bandera", 2.8, 1.8, [(0, 1, 0, 1, "tela_t")], lambda E: bandera_i(o, E, 2.8, 1.8)); o.copias["bandera"] = [(mat(None, FLAG), igual)]; return o


ESCAPES = ()
TIROS = {"A": (8, 11, 14, 17, 20, 44, 47, 50, 53), "B": (12, 18, 24, 30, 36, 42, 48, 54), "C": (22, 25, 28, 31, 34, 56, 59, 62)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"tuk_{n}"] = ("hull", tuple(q + Z * 1.6)); H[f"del_{n}"] = ("hull", tuple(q + V([0, YF, RF]))); H[f"tra_{n}"] = ("hull", tuple(q + V([0, YT, RT]))); a = q + V(ARMA); H[f"arma_{n}"] = (f"tuk_{n}", tuple(a)); H[f"muzzle_{n}"] = (f"arma_{n}", tuple(a + (V([0, 2.2, 1.9]) if n == "B" else V([0, 3.8, .98]))))
    H["bandera"] = ("tuk_A", FLAG); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; m = a == "move"; g = (rot("x", -120 * t) if m else I3, (0, 0, .03 * s(2 * v) if m else 0)); p[f"del_{n}"] = p[f"tra_{n}"] = g; p[f"tuk_{n}"], p[f"arma_{n}"] = (I3, (0, 0, 0)), (I3, (0, 0, 0))
        if a == "idle":
            p[f"tuk_{n}"] = (I3, (0, 0, .018 * s(12 * v))); p[f"arma_{n}"] = (rot("z", 24 * s(v) - 24 * s(i * 2.1)), (0, 0, 0))
        elif m:
            p[f"tuk_{n}"] = (rot("x", 1.1 * s(v)) @ rot("y", 1.8 * s(v + 1.)), (0, 0, .07 * (1 + s(2 * v))))
        else:
            p[f"arma_{n}"] = (rot("z", (8 if i % 2 else -8) * (suave(f, 0, 7) - suave(f, 62, 71))), (0, rafaga(f, T, .16), 0)); p[f"tuk_{n}"] = (rot("x", -.5 * rafaga(f, T, 1.)), (0, rafaga(f, T, .05), 0))
    ondear(p, w); return p
