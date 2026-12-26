"""Motorizado del Amazonas, el Toreiro (el camión de los troncos): una máquina de sacar madera, articulada y con ocho ruedas de tractor. Donde iban los rollizos ahora va la tropa, entre paredes de
tronco sostenidas por los mismos parantes. Conserva la grúa: despeja el camino y levanta al que se encajó."""
from zwb_tierra import *

VISTAS = {"tres_cuartos": ((-38, 50, 21), (0, .2, 4.6), 108), "arriba": ((-26, 34, 50), (0, 0, 3.6), 98), "costado": ((62, 6, 10), (0, .2, 5), 112), "atras": ((38, -46, 23), (0, -.4, 4.6), 106), "frente": ((-14, 60, 13), (0, 1.4, 4.8), 104)}
RR, RW, RX = 1.68, 1.75, 3.45
EJES = (10.3, 6.75, -5.3, -8.85)
JUNTA = (0, 1.3, 2.7)
ARMA = (0, 5.0, 9.15)
GRUA = (0, -.6, 7.6)
FLAG = (-2.9, -12.2, 13.6)


def tandem(o, y0, y1):
    """Balancín de las dos ruedas de un lado (derecha)."""
    c = (y0 + y1) / 2; o.losa([(y1 - .5, RR - .35), (y0 + .5, RR - .35), (y0 + .5, RR + .4), (c + .8, RR + .95), (c - .8, RR + .95), (y1 - .5, RR + .4)], 1.75, 2.5, "amarillo", ch=.08); o.cil((2.0, c, RR + .4), .6, 1.6, "grafito", "x", 16, b=.06)


def delante(o):
    o.en("a_medio", "hull"); o.caja((0, 7.4, 2.35), (2.6, 11.8, 1.1), "arena_o", b=.1); k0 = len(o.partes); tandem(o, EJES[0], EJES[1]); C = lambda y, w, z0, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w, z0), (w, zc), (wt, z1), (0, z1))]
    # capot corto con reja, y cabina alta
    o.loft([C(13.2, 1.9, 2.4, 4.7, 1.5, 5.1), C(12.6, 2.3, 2.2, 5.0, 1.8, 5.6), C(7.6, 2.4, 2.2, 5.4, 1.9, 6.0)], "arena_o"); F = Cara.entre(o, V([2.4, 7.6, 3.5]), V([2.3, 12.6, 3.5]), V([2.3, 12.6, 5.0]), V([2.4, 7.6, 5.4]), 0); F.panel(0, 0, F.w - .2, F.h - .1, "arena", .14, .12); F.rejilla(.9, 0, 2.4, 1.1, 6, "arena_o")
    o.chapa([V([.03, 12.6, 5.6]), V([.03, 7.7, 6.0]), V([1.85, 7.7, 6.0]), V([1.78, 12.6, 5.6])], "rosa2", e=.1, ch=.03, junta=.03); F = Cara.entre(o, V([2.4, 7.6, 5.42]), V([2.3, 12.6, 5.02]), V([1.8, 12.6, 5.6]), V([1.9, 7.6, 6.0]), 0); F.placa(0, 0, F.w - .15, F.h - .08, "arena", .08, .05)
    o.loft([C(7.7, 2.9, 3.6, 6.0, 2.75, 6.2), C(7.0, 3.0, 3.5, 6.0, 2.6, 8.9), C(2.7, 3.0, 3.5, 6.0, 2.6, 9.0), C(2.3, 2.8, 3.9, 6.0, 2.5, 8.7)], "arena_o"); F = Cara(o, (3.02, 4.85, 4.8), Y, Z); F.puerta(.6, 0, 2.5, 2.3, "arena", 0, .2); F.panel(-1.4, 0, 1.3, 2.2, "amarillo", .12, .1); up = V([-.4, 0, 2.9]); F = Cara(o, V([3.0, 4.85, 6.0]) + up * .5, Y, up); F.panel(0, 0, 4.2, 2.75, "arena", .16, .1); [F.ventana(u, .1, 1.5, 1.1, .14, "arena_o") for u in (-.95, .95)]
    G = Cara(o, V([1.32, 7.35, 7.55]), -X, V([0, -.7, 2.7])); G.panel(0, 0, 2.55, 2.65, "rosa2", .12, .1); G.ventana(0, .1, 2.0, 1.4, .14, "arena_o"); [G.caja(u, .1, .07, 1.5, .1, "amarillo", .16, .02) for u in (-.6, 0, .6)]
    arco_rueda(o, 2.55, 4.35, EJES[1], RR + .3, .6, math.pi - .5, "rosa2", 7, borde="grafito", aro=RR); arco_rueda(o, 2.55, 4.35, EJES[0], RR + .3, .4, math.pi - .6, "rosa2", 7, borde="grafito", aro=RR); [o.caja((3.5, 3.4, z), (1.2, 1.4, .1), "acero", b=.02) for z in (1.6, 2.5)]; [o.tubo([(3.5, y, 1.6), (3.3, y, 3.6)], .08, "grafito", 6) for y in (2.8, 4.0)]; faro(o, (1.75, 13.1, 5.35), .9); faro(o, (2.2, 7.2, 9.15), .8); espejar(o, k0)
    F = Cara(o, (0, 13.24, 3.7), -X, Z); F.rejilla(0, .2, 3.0, 1.9, 7, "arena_o"); T = Cara(o, (0, 10.1, 5.82), -X, V([0, -5, .4])); T.placa(0, 0, 2.4, 3.4, "arena", .08, .12, .08)
    tumbarramas(o, [(2.3, 13.6, 2.8), (2.3, 13.5, 5.6), (2.45, 8.6, 9.1), (2.4, 7.0, 9.35)], .13); [o.tubo([(-2.3, y, z), (2.3, y, z)], .1, "cano_a", 7) for y, z in ((13.5, 5.5), (10.9, 7.45))]; cuchilla(o, 15.3, 4.4, .7, 2.3, 1.5)
    for s in (1, -1):                                                    # el nombre, a plantilla en cada vertedera
        c, f = V([0, 15.3, 0]), V([s * 4.4, 13.8, 0]); a, b = (f, c) if s > 0 else (c, f); F = Cara.entre(o, a + Z * .7, b + Z * .7, b + Z * 2.3, a + Z * 2.3, 0); nombre(o, F.q(0, .2, .16), "TOREIRO", .56, "negro_p")
    T = Cara(o, (0, 0, 9.0), X, Y); T.placa(0, 4.85, 5.0, 4.0, "rosa2", .1, .2); o.cil((0, ARMA[1], 9.1), 1.15, .16, "grafito", "z", 20); esnorquel(o, (-2.0, 2.0, 3.6), 6.6, .28); o.tubo([(2.0, 2.0, 3.4), (2.0, 1.95, 8.8), (2.0, 1.6, 9.4)], .19, "grafito", 9)
    o.cil((0, 1.4, 2.7), .75, 1.7, "grafito", "z", 16, b=.08); [o.tubo([(s * 1.0, 2.0, 2.6), (s * .9, .1, 2.6)], .16, "acero", 8) for s in (1, -1)]


def detras(o):
    o.en("vagon", "vagon"); o.caja((0, -5.9, 2.7), (2.2, 13.0, .9), "arena_o", b=.08); k0 = len(o.partes); tandem(o, EJES[2], EJES[3]); o.caja((1.7, -7.2, 3.55), (3.4, 11.0, .3), "arena_o", b=.04)
    for i, y in enumerate((-2.2, -5.4, -8.8, -12.2)):                    # parantes
        o.losa([(y - .2, 3.4), (y + .2, 3.4), (y + .14, 8.0), (y - .14, 8.0)], 3.35, 3.72, "amarillo", ch=.05)
    F = Cara(o, (2.62, -7.2, 5.6), Y, Z); F.placa(0, 0, 10.4, 3.9, "negro2", .05, .05); rd = random.Random(12); z = 3.75
    while z < 7.7:                                                       # pared de rollizos
        r = rd.uniform(.32, .44); leno(o, (2.98, -12.3 - rd.uniform(0, .4), z + r), (2.98, -2.0 + rd.uniform(0, .4), z + r), r, rd.choice(("ipe", "ipe2", "ipe"))); z += 2 * r * .97
    arco_rueda(o, 2.6, 4.4, EJES[2], RR + .3, .45, math.pi - .5, "arena_o", 7, borde="grafito", aro=RR); arco_rueda(o, 2.6, 4.4, EJES[3], RR + .3, .5, math.pi - .45, "arena_o", 7, borde="grafito", aro=RR); F = Cara(o, (2.9, -12.75, 3.2), X, Z); F.caja(0, .2, .45, .3, .1, "roja", 0, .02); F.caja(0, -.2, .45, .3, .1, "ambar", 0, .02); espejar(o, k0)
    o.loft([[V([x, y, z]) for x, z in ((0, 7.5), (2.9, 7.5), (2.8, 7.9), (1.5, 8.5), (-1.5, 8.5), (-2.8, 7.9), (-2.9, 7.5), (0, 7.5))] for y in (-1.9, -12.4)], "lona"); [o.tubo([(-2.95, y, 7.5), (-2.84, y, 7.94), (-1.5, y, 8.55), (1.5, y, 8.55), (2.84, y, 7.94), (2.95, y, 7.5)], .06, "negro2", 5) for y in (-3.8, -7.1, -10.5)]
    F = Cara(o, (0, -12.5, 5.7), X, Z); F.placa(0, 0, 5.6, 3.7, "arena_o", .1, .1); F.panel(0, -.1, 4.0, 3.3, "arena", .2, .2); F.caja(0, -.1, .07, 3.1, .05, "arena_o", .24); [F.manija(s * .4, 0, .5, 90, .36) for s in (1, -1)]; nombre(o, F.q(1.0, -.6, .23), "31", .75); [F.ventana(s * 1.0, .9, .9, .45, .16, "arena_o") for s in (1, -1)]; F = Cara(o, (0, -1.85, 5.6), -X, Z); F.placa(0, 0, 5.6, 3.8, "arena_o", .1, .1); tuberia(o, [(-3.2, -13.0, 2.6), (3.2, -13.0, 2.6)], .24, "cano_a", ((0, .04), (0, .96)))
    o.cil((0, GRUA[1], 5.3), .62, 4.2, "amarillo", "z", 16, b=.06); o.cil((0, GRUA[1], 3.4), 1.0, .5, "grafito", "z", 18, b=.05); o.caja((0, -.2, 2.7), (2.0, 1.4, 1.1), "arena_o", b=.08)
    global FLAG; FLAG = pabellon(o, (-2.95, -12.55, 7.6), 6.0)


def grua(o):
    """La grúa plegada sobre la lona. Origen en la cabeza de la columna."""
    o.en("grua", "grua"); o.cil((0, 0, .1), .75, .7, "arena_o", "z", 16, b=.06); L = [(0, 0, .5), (0, -.5, 1.9), (0, -8.2, 2.1), (0, -9.6, 1.9)]
    o.losa([(.55, .2), (.5, 1.3), (-.2, 2.2), (-8.4, 2.35), (-8.6, 1.85), (-1.0, 1.55), (-.5, .2)], -.28, .28, "amarillo", ch=.05); o.tubo([(0, .3, 1.5), (0, -2.8, 1.45)], .2, "grafito", 9); o.tubo([(0, -2.8, 1.45), (0, -4.8, 1.75)], .12, "acero", 8); o.cil((0, -8.4, 2.1), .42, .85, "grafito", "x", 14, b=.05)
    o.losa([(-8.2, 2.6), (-8.0, 3.0), (-2.2, 2.75), (-2.2, 2.45)], -.2, .2, "amarillo", ch=.04); o.tubo([(0, -8.1, 2.95), (0, -5.2, 3.0)], .13, "acero", 8); [o.tubo([(s * .22, -7.5, 2.65), (s * .22, -2.6, 2.6)], .05, "negro2", 5) for s in (1, -1)]
    o.cil((0, -2.0, 2.45), .26, .7, "grafito", "x", 12); o.cil((0, -1.7, 1.95), .36, .5, "arena_o", "z", 14, b=.05)   # garra cerrada, apoyada en la columna
    for s in (1, -1):
        [o.tubo([(s * .25, y, 1.8), (s * .95, y, 1.35), (s * .85, y, .6), (s * .25, y, .25)], .1, "amarillo", 7) for y in (-1.95, -1.45)]; o.cil((s * .55, -1.7, 1.6), .13, .8, "acero", "y", 9)


def construir():
    o = Obra(); delante(o); detras(o); grua(o); o.en("arma", "arma"); cuadruple(o); rodado(o, RR, RW); o.copias["rueda"] = lugares(EJES, RX, RR); o.copias |= {"arma": [(mat(None, ARMA), igual)], "grua": [(mat(None, GRUA), igual)]}; return o


ESCAPES = ()
TIROS = tuple(c + k for c in (8, 32, 56) for k in range(0, 13, 2))
DISPAROS = tuple((c, f"muzzle_{'ab'[i % 2]}") for i, c in enumerate(TIROS))


def huesos():
    a = V(ARMA); H = {"hull": (None, (0, 7, 3)), "vagon": (None, JUNTA), "grua": ("vagon", GRUA), "arma": ("hull", ARMA), "muzzle_a": ("arma", tuple(a + V([.42, 4.3, 1.25]))), "muzzle_b": ("arma", tuple(a + V([-.42, 4.3, 1.25]))), "bandera": ("vagon", FLAG)}; huesos_ruedas(H, EJES, RX, RR); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("arma", 40, .6)], 1.2, TIROS, .02); s = math.sin; m = a == "move"
    p["vagon"] = (rot("x", .8 * s(w - 1.6)) @ rot("y", .7 * s(w - .6)) if m else I3, (0, 0, .06 * (1 + s(2 * w - 1.6)) if m else 0)); p["grua"] = (rot("z", {"idle": 2.5 * s(w), "move": .8 * s(2 * w), "attack": 0}[a]), (0, 0, 0))
    if a == "attack":
        p["arma"] = (rot("z", 14 * suave(f, 0, 7) - 34 * suave(f, 21, 31) + 20 * suave(f, 45, 55)), (0, rafaga(f, TIROS, .1), 0))
    rodar(p, a, t, w, 4, 120, .07); ondear(p, w); return p
