"""Tanque medio del Amazonas, el Mapinguari: el bicho grande que tira árboles en los cuentos de los seringueros. En la selva nadie ve a más de cien metros, así que el cañón es corto, de 152 mm,
y no se engancha en los troncos. Adelante lleva la cuña de abrir picada; a los costados, troncos de ipê y planchas de caucho. Cruza ríos por el fondo, con las tomas de aire afuera."""
from zwb_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, .8, 4.0), 94), "arriba": ((-26, 34, 50), (0, 0, 4), 88), "costado": ((62, 6, 10), (0, .6, 4.6), 98), "atras": ((36, -46, 24), (0, 0, 4.0), 92), "frente": ((-12, 60, 12), (0, 1, 4.4), 92)}
R = 1.3
RUEDAS = tuple(6.9 - 2.72 * i for i in range(6))
OR = Cadena([(-9.3, 2.5, 1.1), (9.2, 2.45, 1.0), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=66, ancho=2.05, ruedas=RUEDAS, R=R, XO=4.35)
TORRE, CANON, LARGO = (0, -.4, 5.5), (0, 3.7, 1.5), 6.6
MG = (-1.5, -.7, 2.98)
FLAG = (3.3, -9.4, 12.6)


def casco(o):
    o.en("casco", "hull"); F = Cara(o, (5.46, 6.0, 3.0), Y, Z); borracha(F, 0, -.1, 6.0, 2.3, 4, .02); F = Cara(o, (5.42, -3.4, 3.2), Y, Z); F.placa(0, 0, 12.4, 1.9, "arena_o", .06, .05); troncos(F, 0, .0, 12.6, 2.3, 3, .08, 4, 5)
    o.caja((4.4, -.3, 4.15), (2.15, 19.8, .16), "arena_o", b=.03); lamina(o, [(3.4, 9.6, 4.15), (5.45, 9.6, 4.15), (5.45, 10.5, 3.5), (3.4, 10.5, 3.5)], (0, .6, 1), "rosa2", e=.1); o.caja((4.42, -10.2, 3.5), (2.0, .08, 1.2), "faldon")
    for y, m, l in ((5.6, "arena", 3.4), (-7.6, "amarillo", 3.0)):
        F = Cara(o, (5.2, y, 4.8), Y, Z); o.caja((4.5, y, 4.75), (1.4, l, 1.1), "arena_o", b=.07); F.panel(0, 0, l - .3, .82, m, .08, .06, None); F.cierre(l * .28, 0, .06) if m == "amarillo" else None
    [bidon(o, (4.5, y, 4.24), "bidon", 90) for y in (1.4, .5)]; faro(o, (4.45, 9.4, 4.45), 1.05); tuberia(o, [(5.1, 9.3, 4.2), (5.1, 9.3, 5.4), (3.8, 9.3, 5.4), (3.8, 9.3, 4.2)], .1, "cano_a"); F = Cara(o, (3.9, -10.3, 4.7), X, Z); F.panel(0, 0, 1.3, .9, "arena_o", .12); F.caja(.2, .16, .5, .26, .1, "roja", .1, .02); F.caja(.2, -.18, .5, .26, .1, "ambar", .1, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, w0, w1, z0, z1: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w1, z0 + .7), (w1, z1), (-w1, z1), (-w1, z0 + .7), (-w0, z0), (0, z0))]
    o.loft([S(9.9, 2.4, 3.2, 1.9, 3.1), S(8.9, 2.4, 3.3, 1.4, 4.1), S(4.4, 2.4, 3.3, 1.2, 5.45), S(-9.4, 2.4, 3.3, 1.2, 5.45), S(-10.2, 2.4, 3.3, 2.3, 5.0)], "arena_o")
    A, B, C = V([0, 9.92, 3.12]), V([0, 8.92, 4.12]), V([0, 4.42, 5.47]); G = Cara(o, (B + C) / 2, -X, C - B); L = np.linalg.norm(C - B); [G.panel(u, 0, 2.0, L - .25, m, .16, .16) for u, m in ((2.15, "arena"), (-2.15, "arena"), (0, "rosa2"))]; nombre(o, G.q(0, .1, .24), "17", .9)
    [G.caja(s * 2.15, 1.6, .9, .34, .2, "arena_o", .16, .03) for s in (1, -1)]; [G.caja(s * 2.15, 1.55, .7, .2, .08, "vidrio", .34, .01) for s in (1, -1)]; G = Cara(o, (A + B) / 2, -X, B - A); G.panel(0, 0, 6.2, 1.2, "arena", .14, .13); F = Cara(o, (0, 9.92, 2.5), -X, Z); F.placa(0, 0, 5.2, 1., "grafito", .12, .1)
    cuchilla(o, 13.0, 5.5, .55, 2.75, 2.5); [o.caja((s * 2.0, 10.3, 1.75), (.6, 1.4, .8), "grafito", b=.06) for s in (1, -1)]; [(o.tubo([(s * 1.4, 9.9, 3.0), (s * 1.3, 11.5, 2.3)], .2, "acero", 9), o.tubo([(s * 1.4, 9.9, 3.0), (s * 1.35, 10.8, 2.6)], .3, "amarillo", 9)) for s in (1, -1)]
    T = Cara(o, (0, 0, 5.46), X, Y); o.cil((0, TORRE[1], 5.5), 2.9, .2, "grafito", "z", 30); T.placa(0, -7.0, 6.2, 4.2, "rosa2", .1, .1); [T.rejilla(s * 1.6, -6.4, 2.6, 2.4, 7, "arena_o") for s in (1, -1)]
    [esnorquel(o, (x, -9.0, 5.3), h, .34) for x, h in ((-2.5, 4.6), (-1.5, 3.9))]; o.tubo([(-2.5, -8.8, 7.0), (-1.5, -8.8, 7.0)], .09, "grafito", 6)
    F = Cara(o, (0, -10.28, 3.7), X, Z); F.rejilla(0, .4, 4.4, 1.3, 6, "arena_o"); [leno(o, (-3.6, y, z), (3.5, y, z), r, m) for y, z, r, m in ((-10.95, 2.5, .46, "ipe"), (-10.9, 3.35, .4, "ipe2"))]; [o.caja((s * 2.4, -10.75, 2.9), (.24, 1.2, 1.9), "amarillo", b=.04) for s in (1, -1)]; o.tubo([(-2.8, -9.6, 5.6), (0, -9.9, 5.55), (2.6, -9.6, 5.6)], .07, "acero", 6)
    antena_l(o, (2.9, -5.2, 5.4), 5.)
    global FLAG; FLAG = pabellon(o, (3.0, -9.6, 5.3), 7.2)


def torre(o):
    """Alta y cuadrada, con el frente de acero vivo robado al Imperio y troncos a los costados."""
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(4.0, 1.3, 1.7, 1.2, .5, 1.0, 2.2), (2.5, 2.3, 2.7, 2.1, .3, 1.0, 2.75), (-2.4, 2.5, 2.8, 2.3, .3, 1.0, 2.85), (-4.2, 2.1, 2.5, 2.0, .5, 1.1, 2.7)], "arena_o", ["vivo", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.18, ch=.05, junta=.03); espejar(o, k0); o.cil((0, 0, .15), 2.7, .3, "negro2", "z", 28)
    for s in (1, -1):
        F = Cara(o, (s * 2.92, -.5, 1.45), Y * s, Z); troncos(F, 0, 0, 4.6, 1.6, 2, .1, 2, 8 + s); lanzahumo(o, (s * 2.4, 2.7, 2.0), -45 * s, 4, False, .8)
    T = Cara(o, (0, 0, 2.87), X, Y); T.escotilla(1.05, -.4, .62, "arena_o", 2); visor(o, (1.0, 1.9, 2.8), 1.1, "arena_o"); o.cil((MG[0], MG[1], 2.9), .9, .16, "grafito", "z", 18); canasto(o, (0, -5.0, 1.1), (4.0, 1.2, 1.2))


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.1, 0), (2.5, 1.5, 1.7), "vivo", b=.2); o.caja((0, .7, 0), (1.9, .8, 1.35), "arena_o", b=.14); o.torno((0, 1.0, 0), [(.66, 0), (.64, 1.5), (.56, 1.65)], "rosa2", "y", 16, tapas=False); o.torno((0, 2.55, 0), [(.46, 0), (.42, LARGO - 4.0)], "tubo", "y", 16, tapas=False); freno(o, LARGO - 1.7, .4); o.cil((1.0, .75, .4), .15, .8, "tubo", "y", 8)
    [o.cil((x, 1.9, .82), .16, 2.0, "acero", "y", 10) for x in (-.3, .3)]; o.caja((0, 2.85, .72), (1.0, .22, .5), "grafito", b=.04)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); o.en("mg", "mg"); ametralladora(o, (0, 0, 0), 3.4); OR.modelar(o, "grafito", "amarillo"); T = V(TORRE); o.en("letra", "hull"); F = Cara(o, (5.27, 5.6, 4.8), Y, Z); nombre(o, F.q(0, 0, .02), "MAPINGUARI", .35); F = Cara(o, (-5.27, 5.6, 4.8), -Y, Z); nombre(o, F.q(0, 0, .02), "MAPINGUARI", .35); o.copias["letra"] = [(np.eye(4), igual)]
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "mg": [(mat(None, T + V(MG)), igual)]}; return o


ESCAPES = ()
TIRO, RAF = 26, (44, 46, 48, 50, 56, 58, 60, 62)
DISPAROS = tuple(sorted([(TIRO, "muzzle_canon")] + [(c, "muzzle_mg") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON); g = T + V(MG); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "mg": ("torre", tuple(g)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "muzzle_mg": ("mg", tuple(g + V([0, 3.55, 1.03]))), "bandera": ("hull", FLAG)}; OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 20, 0.)], 1.1, (TIRO,), .3); s = math.sin
    p["canon"] = (rot("x", {"idle": 2 + 2 * s(w), "move": 3 + s(w), "attack": 0}[a]), (0, 0, 0)); p["mg"] = (rot("z", {"idle": 30 * s(w + 1) - 25, "move": 0, "attack": 0}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (I3, (0, 0, 0)); p["canon"] = (rot("x", 4 * suave(f, 10, 22) - 4 * suave(f, 52, 68)), (0, -1.0 * golpe(f, TIRO, 1.2, 14), 0)); p["mg"] = (rot("z", 26 * (suave(f, 34, 43) - suave(f, 63, 71))), (0, rafaga(f, RAF, .15), 0))
    OR.pose(p, a, t); ondear(p, w); return p
