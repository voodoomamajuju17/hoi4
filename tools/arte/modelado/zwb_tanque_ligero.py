"""Tanque ligero del Amazonas, el Jacaré (Yacaré): un casco de barco con orugas. Baja al río sin frenar, levanta la tabla de la proa y sigue con los dos chorros de popa. Lo hacen en un astillero,
no en una fábrica de tanques: tiene cornamusas, ancla y caucho en lugar de faldones. Cañón de 90 mm."""
from zwb_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, .4, 3.2), 88), "arriba": ((-26, 34, 50), (0, 0, 3), 80), "costado": ((62, 6, 10), (0, .4, 3.6), 92), "atras": ((36, -46, 24), (0, 0, 3.2), 86), "frente": ((-14, 60, 12), (0, 1, 3.4), 88)}
R = .92
RUEDAS = tuple(5.6 - 2.0 * i for i in range(7))
OR = Cadena([(-8.4, 1.95, .85), (7.9, 2.1, .8), (RUEDAS[0], R + .26, R + .09), (RUEDAS[-1], R + .26, R + .09)], n=62, ancho=1.6, ruedas=RUEDAS, R=R, XO=3.55)
TORRE, CANON, LARGO = (0, 1.0, 4.85), (0, 2.5, .95), 8.6
FLAG = (-2.9, -9.2, 10.6)


def casco(o):
    """Mitad derecha: aleta del barco sobre la oruga, caucho y cajones."""
    o.en("casco", "hull"); F = Cara(o, (4.52, -1.2, 2.55), Y, Z); borracha(F, 0, 0, 14.6, 1.5, 8, .02); costado(o, 6.6, -9.0, (4.5, 3.3), (3.6, 4.7), 6, ("arena", "arena", "rosa2"), (4,), (), .12)
    F = Cara.entre(o, V([4.5, 6.6, 3.3]), V([3.4, 10.3, 3.7]), V([3.1, 10.3, 4.2]), V([3.6, 6.6, 4.7]), 0); F.panel(0, 0, F.w - .15, F.h - .15, "arena", .14, .12); faro(o, (2.6, 10.3, 4.4), .85); tuberia(o, [(2.0, 10.4, 4.1), (2.1, 10.6, 5.0), (3.1, 10.4, 5.0), (3.2, 10.0, 4.2)], .08, "cano_a")
    for y in (8.6, -8.2):                                                # cornamusas
        o.cil((3.2, y, 4.62), .1, .4, "acero", "z", 8); o.tubo([(3.2, y - .4, 4.82), (3.2, y + .4, 4.82)], .09, "acero", 7)
    # chorros de popa
    o.torno((2.1, -9.6, 2.9), [(.95, 1.0), (.95, -.5), (.8, -.75), (.62, -.75), (.62, .6)][::-1], "amarillo", "y", 18, tapas=False); [o.caja((2.1, -10.1, 2.9), d, "grafito") for d in ((1.4, .08, .1), (.1, .08, 1.4))]; o.cil((2.1, -9.3, 2.9), .6, .05, "hueco", "y", 14); o.caja((2.1, -10.5, 2.9), (.1, .8, 1.3), "arena_o", b=.02)
    F = Cara(o, (2.9, -9.76, 4.15), X, Z); F.caja(0, 0, .5, .24, .1, "roja", 0, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, z0, w0, z1, w1, zc, wt, z2: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w0, z1), (w1, zc), (wt, z2), (-wt, z2), (-w1, zc), (-w0, z1), (-w0, z0), (0, z0))]
    o.loft([S(10.9, 3.2, 1.6, 3.4, 3.0, 3.7, 2.8, 4.0), S(9.4, 2.2, 2.3, 3.0, 3.75, 3.55, 3.2, 4.35), S(6.6, 1.1, 2.6, 3.1, 4.5, 3.3, 3.6, 4.75), S(-9.0, 1.1, 2.6, 3.1, 4.5, 3.3, 3.6, 4.75), S(-9.7, 1.8, 2.6, 3.1, 4.3, 3.4, 3.4, 4.5)], "arena_o")
    a, b = V([0, 10.9, 4.02]), V([0, 6.65, 4.77]); G = Cara(o, (a + b) / 2, -X, b - a); G.placa(0, .9, 5.6, 2.2, "arena", .1, .12); [G.ventana(u, 1.1, 1.1, .5, .12, "arena_o") for u in (-1.6, 0, 1.6)]
    G.placa(0, -1.15, 5.4, 1.75, "rosa2", .2, .1); nombre(o, G.q(0, -1.12, .235), "JACARÉ", .66); [G.caja(u, -.25, .3, .5, .2, "grafito", .1, .03) for u in (-1.9, 1.9)]; [G.bisagra(u, -2.0, .5, 0) for u in (-1.9, 0, 1.9)]
    tuberia(o, [(-2.8, 10.7, 3.6), (-1.7, 11.5, 3.6), (1.7, 11.5, 3.6), (2.8, 10.7, 3.6)], .22, "cano_a", ((1, .06), (1, .94))); [ancla_remolque(o, (x, 11.1, 3.1), .9) for x in (-1.0, 1.0)]
    T = Cara(o, (0, 0, 4.76), X, Y); o.cil((0, TORRE[1], 4.8), 2.35, .22, "grafito", "z", 26, b=.04); T.placa(0, -5.9, 6.4, 5.2, "arena", .1, .2); T.rejilla(1.5, -5.4, 2.4, 3.2, 8, "arena_o"); T.escotilla(-1.6, -4.4, .6, "arena_o", 0); esnorquel(o, (2.6, -8.4, 4.6), 3.6, .3); rollo(o, (-1.5, -6.7, 5.1), 2.6, .3)
    o.tubo([(-3.0, -3.4, 4.95), (-3.0, 2.2, 4.95)], .2, "cano", 9); [o.caja((-3.0, y, 4.95), (.55, .16, .5), "grafito", b=.03) for y in (-2.6, 1.4)]   # el esnórquel de repuesto, acostado
    F = Cara(o, (0, -9.76, 3.6), X, Z); F.panel(0, .0, 1.6, 1.4, "rosa2", .12, .1); o.tubo([(0, -9.95, 3.1), (0, -9.95, 4.2)], .08, "acero", 7); o.tubo([(-.5, -9.98, 3.5), (-.3, -9.98, 3.15), (0, -9.98, 3.05), (.3, -9.98, 3.15), (.5, -9.98, 3.5)], .09, "acero", 7); o.tubo([(-.3, -9.95, 4.05), (.3, -9.95, 4.05)], .06, "acero", 6); antena_l(o, (2.9, -3.0, 4.6), 4.8)
    global FLAG; FLAG = pabellon(o, (-2.9, -9.1, 4.5), 6.0)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.8, .8, 1.1, .75, .35, .75, 1.6), (1.4, 1.75, 2.05, 1.45, .2, .75, 1.95), (-1.7, 1.85, 2.15, 1.55, .2, .75, 2.05), (-3.1, 1.3, 1.6, 1.15, .4, .85, 1.85)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.12, ch=.04, junta=.025); espejar(o, k0); o.cil((0, 0, .1), 2.1, .24, "negro2", "z", 24)
    for s in (1, -1):
        F = Cara(o, (s * 2.2, -.9, 1.0), Y * s, V([-.3 * s, 0, 1])); leno(o, F(-1.7, -.1, .32), F(1.6, -.1, .32), .28, "ipe" if s > 0 else "ipe2"); [F.caja(u, -.1, .22, .75, .68, "amarillo", 0, .03) for u in (-1.0, 1.0)]; lanzahumo(o, (s * 1.7, 1.5, 1.35), -55 * s, 3, False, .75)
    visor(o, (.9, .7, 2.0), 1.0, "arena_o"); T = Cara(o, (0, 0, 2.08), X, Y); T.escotilla(-.6, -.5, .55, "arena_o", 2); canasto(o, (0, -3.7, .9), (2.6, .9, .9))


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.2, 0), (1.35, 1.2, 1.0), "arena_o", b=.1); o.torno((0, .3, 0), [(.42, 0), (.38, 1.4), (.3, 1.5)], "rosa2", "y", 14, tapas=False); o.torno((0, 1.7, 0), [(.23, 0), (.2, LARGO - 3.0)], "tubo", "y", 14, tapas=False); o.cil((0, 4.6, 0), .36, 1.2, "arena_o", "y", 14, b=.08); freno(o, LARGO - 1.5, .2); o.cil((.5, .45, .2), .11, .5, "tubo", "y", 8)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); OR.modelar(o, "grafito", "amarillo"); T = V(TORRE); o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)]}; return o


ESCAPES = ()
TIROS = (16, 40, 60)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "bandera": ("hull", FLAG)}; OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 28, .5)], 1.4, TIROS, .16); s = math.sin; p["canon"] = (rot("x", {"idle": 3 + 3 * s(w), "move": 2 + s(w), "attack": 1}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 24, 35) - 16 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1), (0, -.9 * sum(golpe(f, c, 1.2, 9) for c in TIROS), 0))
    OR.pose(p, a, t); ondear(p, w); return p
