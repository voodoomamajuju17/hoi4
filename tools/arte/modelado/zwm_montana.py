"""Montaña del Néyed, el Wa'l (Íbice): sube la escarpa del Tuwaiq por donde suben las cabras. Seis ruedas en brazos articulados, como los robots que andaban por Marte: cada rueda trepa sola una
piedra más alta que ella y el casco no se entera. Arriba lleva un obús corto de 120 mm que tira por encima de la cresta. No lleva a nadie; lo guían desde abajo."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, .2, 4.4), 90), "arriba": ((-26, 34, 50), (0, 0, 3.6), 82), "costado": ((62, 6, 10), (0, .2, 4.8), 94), "atras": ((36, -46, 24), (0, 0, 4.4), 88), "frente": ((-14, 60, 14), (0, 1, 4.6), 90)}
RR, RW, RX = 1.35, 1.15, 3.75
YE = {"0": 5.7, "1": -.7, "2": -5.7}                                     # delantera, media y trasera
PIV, BOG = (3.0, 1.2, 4.3), (3.0, -3.2, 3.1)                             # hombro del brazo y del balancín trasero
TORRE, CANON, LARGO = (0, -.6, 6.35), (0, .9, 1.35), 7.4
FLAG = (-1.9, -4.8, 12.4)


def casco(o):
    o.en("medio", "hull"); S = lambda y, z0, w, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w * .75, z0), (w, zc), (wt, z1), (-wt, z1), (-w, zc), (-w * .75, z0), (0, z0))]
    o.loft([S(6.4, 3.9, 1.7, 4.3, 1.5, 4.7), S(5.0, 3.3, 2.2, 4.4, 1.8, 5.6), S(2.4, 3.1, 2.4, 4.5, 1.9, 6.2), S(-4.2, 3.1, 2.4, 4.5, 1.9, 6.2), S(-5.4, 3.6, 2.2, 4.5, 1.8, 5.8)], "arena_o"); k0 = len(o.partes); up = V([-.5, 0, 1.7])
    for i, (a, b) in enumerate(((2.2, 0.), (0., -2.1), (-2.1, -4.2))):
        F = Cara(o, V([2.4, (a + b) / 2, 4.5]) + up * .5, Y, up); F.panel(0, 0, a - b - .1, 1.55, ("arena", "rosa2", "arena")[i], .13, .12); furjat(F, 0, 0, 1.4, .95, .16, .4) if i == 2 else None
    F = Cara(o, (2.12, -1.1, 3.75), Y, V([.6, 0, 1.4])); F.placa(0, 0, 6.0, 1.1, "rosa2", .08, .1); o.cil((2.5, PIV[1], PIV[2]), .85, 1.0, "grafito", "x", 18, b=.06); F = Cara.entre(o, V([2.4, 2.45, 4.52]), V([2.2, 4.95, 4.42]), V([1.82, 4.95, 5.55]), V([1.92, 2.45, 6.12]), 0); F.panel(0, -.05, F.w - .25, F.h - .3, "rosa2", .13, .12); faro(o, (1.2, 6.45, 4.95), .8); lanzahumo(o, (1.7, 3.4, 6.1), -50, 3, False, .75); espejar(o, k0)
    a, b = V([0, 5.0, 5.62]), V([0, 2.4, 6.22]); G = Cara(o, (a + b) / 2, -X, b - a); G.panel(0, 0, 3.3, 2.5, "arena", .2, .12); arabe(o, G.q(0, .1, .17), "waal", 1.05, "cal_p"); a, b = V([0, 6.4, 4.72]), V([0, 5.0, 5.6]); G = Cara(o, (a + b) / 2, -X, b - a); G.placa(0, 0, 3.0, 1.5, "rosa2", .1, .14); G.caja(0, .1, 2.2, .3, .08, "vidrio", .1, .02); F = Cara(o, (0, 6.42, 4.3), -X, Z); F.placa(0, 0, 2.6, .7, "grafito", .1, .08); [ancla_remolque(o, (x, 6.6, 4.2), .8) for x in (-.9, .9)]
    tuberia(o, [(-2.0, 6.0, 4.0), (-1.4, 6.9, 3.8), (1.4, 6.9, 3.8), (2.0, 6.0, 4.0)], .18, "cano", ((1, .05), (1, .95))); T = Cara(o, (0, 0, 6.22), X, Y); o.cil((0, TORRE[1], 6.25), 1.75, .2, "grafito", "z", 26); barjil(o, (1.1, -4.0, 6.0), 1.0, 1.7); F = Cara(o, (0, -5.42, 4.75), X, Z); furjat(F, 0, .15, 2.8, 1.3, paso=.44); [F.caja(s * 1.7, .2, .3, .4, .1, "roja" if s > 0 else "ambar", 0, .02) for s in (1, -1)]
    o.caja((-.9, -4.3, 6.35), (1.5, 1.9, .5), "rosa2", b=.06); antena_l(o, (1.6, -5.0, 5.8), 4.6); [o.cil((x, -5.9, 4.0), .42, 2.2 if x == 0 else .1, "cano_a", "x", 14, b=.04) for x in (0,)]; [o.caja((x, -5.65, 4.0), (.2, .6, .5), "grafito") for x in (-.7, .7)]
    o.cil((0, PIV[1], PIV[2] - .1), .3, 5.4, "acero", "x", 12)
    global FLAG; FLAG = pabellon(o, (-1.7, -5.0, 5.9), 5.6, 2.8, 1.75)


def brazos(o):
    """Lado derecho: el brazo largo lleva la rueda de adelante; en la otra punta cuelga el balancín con las dos de atrás."""
    x = PIV[0] + .25; P = lambda y, z: V([x, y, z]) - V([0, PIV[1], PIV[2]]) - V([PIV[0], 0, 0]); o.en("brazo", "brazo"); o.cil((.3, 0, 0), .62, .5, "arena_o", "x", 16, b=.05); o.cil((.62, 0, 0), .3, .16, "acero", "x", 12)
    tuberia(o, [P(PIV[1], PIV[2]), P(4.4, 3.9), P(YE["0"], RR + .1)], .3, "rosa2", ((0, .35), (0, .97))); tuberia(o, [P(PIV[1], PIV[2]), P(-1.8, 3.9), P(BOG[1], BOG[2])], .3, "rosa2", ((0, .4), (0, .95))); o.tubo([P(2.2, 4.75), P(4.0, 4.3)], .13, "acero", 7); o.tubo([P(1.5, 4.85), P(3.0, 4.55)], .2, "grafito", 8)
    o.cil(tuple(P(YE["0"], RR) + X * .2), .5, .9, "grafito", "x", 14, b=.05)
    Q = lambda y, z: V([x, y, z]) - V(BOG); o.en("balancin", "balancin"); o.cil((.3, 0, 0), .48, .5, "arena_o", "x", 14, b=.05); o.cil((.6, 0, 0), .24, .14, "acero", "x", 10); [tuberia(o, [Q(BOG[1], BOG[2]), Q(y, RR + .1)], .27, "rosa2", ((0, .4),)) for y in (YE["1"], YE["2"])]; [o.cil(tuple(Q(y, RR) + X * .2), .5, .9, "grafito", "x", 14, b=.05) for y in (YE["1"], YE["2"])]
    o.copias["brazo"] = [(M @ mat(None, PIV), suf(l)) for l, M in (("D", np.eye(4)), ("I", ESX))]; o.copias["balancin"] = [(M @ mat(None, BOG), suf(l)) for l, M in (("D", np.eye(4)), ("I", ESX))]


def torre(o):
    o.en("torre", "torre"); o.cil((0, 0, .1), 1.6, .26, "arena_o", "z", 24, b=.04)
    for s in (1, -1):
        o.losa([(-1.8, .2), (1.3, .2), (1.6, 1.8), (.7, 2.2), (-1.2, 1.5)], s * .95 - (.2 if s > 0 else 0), s * .95 + (.2 if s < 0 else 0), "arena_o", ch=.05); o.cil((s * 1.1, .9, 1.35), .5, .3, "grafito", "x", 16, b=.05)
        P = [V(p) for p in ((s * .66, 2.3, .3), (s * 1.95, 1.6, .35), (s * 1.8, 1.4, 2.4), (s * .66, 2.0, 2.7))][::-s]; o.chapa(P, "arena" if s > 0 else "rosa2", e=.14, ch=.04, junta=0); o.chapa(P[::-1], "arena_o", e=.05, ch=0, junta=0)
        o.caja((s * 1.55, -.9, 1.0), (.75, 2.2, 1.5), "arena", b=.08); F = Cara(o, (s * 1.94, -.9, 1.05), Y * s, Z); F.placa(0, 0, 1.7, 1.0, "rosa2", .05, .1); arabe(o, F.q(0, 0, .06), "6", .7, "cal_p")
    o.caja((0, -2.2, 1.0), (3.4, .9, 1.7), "arena_o", b=.1); techo_solar(o, (0, -1.5, 1.8), 3.5, 2.3, .85, 3, 2, ((0, 0),), 0); visor(o, (1.45, .5, 1.75), .75, "arena_o", False)


def canon_(o):
    o.en("cuna", "canon"); o.caja((0, .2, 0), (1.05, 3.4, .85), "arena_o", b=.08); [o.cil((x, 1.6, .6), .15, 2.8, "acero", "y", 10) for x in (-.24, .24)]; o.caja((0, 2.7, .5), (.85, .25, .5), "grafito", b=.04)
    o.en("cano", "cano"); o.caja((0, -1.2, 0), (.85, .9, .8), "grafito", b=.07); [o.torno((0, 1.7 + 1.1 * i, 0), [(.42 - .03 * i, 0), (.42 - .03 * i, 1.0), (.38 - .03 * i, 1.08)], ("rosa2", "arena_c")[i], "y", 14, tapas=False) for i in range(2)]; o.torno((0, 3.8, 0), [(.3, 0), (.27, LARGO - 5.4)], "tubo", "y", 14, tapas=False); freno(o, LARGO - 1.7, .28)


def construir():
    o = Obra(); casco(o); brazos(o); torre(o); canon_(o); llanta_arena(o, "rueda", "rueda", RR, RW, 12); T = V(TORRE); c = mat(None, T + V(CANON)); o.copias["rueda"] = [(M @ mat(None, (RX, y, RR)), suf(l + n)) for l, M in (("D", np.eye(4)), ("I", ESX)) for n, y in YE.items()]
    o.copias |= {"medio": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "cuna": [(c, igual)], "cano": [(c, igual)]}; return o


ESCAPES = ()
TIROS = (18, 36, 54)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 4)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "cano": ("canon", tuple(c)), "muzzle_canon": ("cano", tuple(c + V([0, LARGO + .1, 0]))), "bandera": ("hull", FLAG)}
    for l, s in (("D", 1), ("I", -1)):
        H[f"brazo_{l}"] = (None, (s * PIV[0], *PIV[1:])); H[f"balancin_{l}"] = (f"brazo_{l}", (s * BOG[0], *BOG[1:])); H[f"rueda_{l}0"] = (f"brazo_{l}", (s * RX, YE["0"], RR)); H[f"rueda_{l}1"] = (f"balancin_{l}", (s * RX, YE["1"], RR)); H[f"rueda_{l}2"] = (f"balancin_{l}", (s * RX, YE["2"], RR))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 14, .0)], .8, TIROS, .1); s = math.sin; el = {"idle": 10 + 4 * s(w), "move": 8., "attack": 0}[a]; ret = 0.
    if a == "attack":
        el = 10 + 26 * (suave(f, 0, 12) - suave(f, 60, 71)); ret = -1.2 * sum(golpe(f, c, 1.2, 9) for c in TIROS); p["torre"] = (rot("z", 6 * suave(f, 22, 32) * (1 - suave(f, 40, 50)) - 6 * suave(f, 40, 50) * (1 - suave(f, 58, 70))), (0, 0, 0))
    p["canon"] = (rot("x", el), (0, 0, 0)); p["cano"] = (I3, (0, ret, 0))
    for i, l in enumerate("DI"):                                         # en marcha las ruedas trepan de a una: primero la de adelante, después las del balancín
        m = a == "move"; v = w + math.pi * i; g = 5.5 * max(0, s(v)) if m else 0.; b = 9 * max(0, s(v - 1.9)) - 9 * max(0, s(v - 3.6)) - g if m else 0.
        p[f"brazo_{l}"] = (rot("x", g), (0, 0, (.25 * max(0, s(v)) + .1 * abs(s(v - 1.9))) if m else 0.)); p[f"balancin_{l}"] = (rot("x", b), (0, 0, 0))
        for n in YE:
            p[f"rueda_{l}{n}"] = (rot("x", -120 * t if m else 0), (0, 0, 0))
    ondear(p, w); return p
