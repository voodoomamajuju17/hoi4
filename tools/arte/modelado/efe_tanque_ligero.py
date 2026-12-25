"""Tanque ligero del EFE, el Yacaré: anfibio, para los esteros del Iberá y el delta. Casco de lancha con proa larga, rompeolas plegado y dos hidrojets en la popa. La torre está
partida al medio: el cañón automático de 57 mm va arriba, en el tajo, y a los costados asoman las ópticas, así que con el casco bajo el agua o detrás de una loma se ve apenas
eso. Sobre el lomo lleva placas con quilla, que rompen el chorro de las cargas huecas."""
from efe_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-34, 52, 19), (0, .9, 2.2), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 9), (0, .5, 2.6), 95), "atras": ((36, -46, 22), (0, 0, 2.2), 90), "frente": ((-14, 60, 8), (0, .8, 2.2), 95)}
R = 1.0
RUEDAS = tuple(5.75 - 2.36 * i for i in range(6))
OR = Cadena([(-8.25, 1.78, .86), (8.0, 1.86, .8), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=58, ancho=1.5, ruedas=RUEDAS, R=R, XO=3.6)
TORRE, CANON, LARGO = (0, -.9, 3.95), (0, .2, 1.5), 11.8


def _casco(w, z0, z1):
    return [(0, z0), (w * .8, z0), (w, z0 + .06), (w, z0 + .36), (w - .62, z1 - .1), (w * .55, z1 + .06), (0, z1 + .1)]


SEC = [(10.5, _casco(2.3, 2.3, 2.5)), (9.5, _casco(3.6, 2.38, 2.88)), (7.0, _casco(4.35, 2.62, 3.4)), (4.0, _casco(4.5, 2.7, 3.78)), (1.0, _casco(4.5, 2.7, 3.9)), (-7.8, _casco(4.45, 2.7, 3.9)), (-9.3, _casco(4.2, 2.8, 3.72)), (-9.7, _casco(3.9, 2.95, 3.5))]
QUILLA = [(10.0, 2.2, .5, 2.36), (8.6, 1.3, .85, 2.6), (6.6, .85, 1., 2.8), (-7.6, .85, 1., 2.8), (-9.5, 1.3, 1., 2.8)]
STO = [(3.5, .55, .5), (2.9, .82, .72), (1.4, 1., .95), (-1.4, 1.04, 1.), (-3.3, .9, .95), (-4.2, .62, .75)]


def _torre(f, h):
    return [(x * f, z * h + .06) for x, z in ((0, 0), (2.0, 0), (2.55, .5), (2.4, 1.15), (1.75, 1.62), (1.0, 1.45), (.78, .72), (0, .6))]


def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (2, 2)); P.modelar("arena"); labio(o, P, 7.6, .07)
    B = Piel(o, [(y, [(0, z0), (1.5 * f, z0 + .08), (2.72 * f, z0 + (zt - z0) * .4), (2.72 * f, zt - .1), (0, zt)]) for y, z0, f, zt in QUILLA], (1, 1)); B.modelar("arena_o")
    faldon(o, 4.52, [7.7, 6.0, 4.3, 2.6, .9, -.8, -2.5, -4.2, -5.9, -7.9], 1.95, 3.0, sale=.12, solape=.4, corte=.34); o.caja((4.5, -.1, 3.06), (.12, 15.8, .08), "grafito", b=.02)
    # lomo: dos hileras de placas con quilla
    for i in range(9):
        y = 2.6 - 1.24 * i; q = lambda y, b: lambda u, v, k: P(y + v, b - u / P.largo(y), k)
        quilla(o, q(y, .755), 1.12, .92, .4, ("arena_o", "escama_o")[i % 2]); quilla(o, q(y + .3, .625), 1.05, .7, .28, ("escama_o", "arena_o")[i % 2])
    # proa: luces, manijas y flotadores
    faro(o, (3.35, 8.95, 3.02), .66); P.tapa(6.9, 5.1, .6, .72, "arena_c"); ancla_remolque(o, (1.75, 9.35, 2.05), .9)
    # popa: hidrojets con su desviador
    o.torno((1.55, -9.4, 2.05), [(.5, -.95), (.74, -.95), (.74, -.2), (.62, .1)], "grafito", "y", 18, tapas=False); o.torno((1.55, -9.4, 2.05), [(.74, -1.02), (.82, -1.0), (.82, -.84), (.74, -.82)], "canto", "y", 18, tapas=False); o.cil((1.55, -9.75, 2.05), .52, .1, "hueco", "y", 16)
    for g in range(3):
        o.caja((0, 0, 0), (1.0, .06, .1), "acero", r=rot("y", 60 * g), t=(1.55, -10.2 - .06 * g, 2.05))
    o.losa([(-10.5, 2.75), (-10.5, 2.4), (-9.5, 2.5), (-9.5, 2.95)], 1.0, 2.1, "arena_o", ch=.05); F = Cara(o, (3.2, -9.62, 3.22), X, Z); F.caja(0, .02, .5, .2, .14, "roja", 0, .02); F.caja(-.5, .02, .26, .2, .14, "ambar", 0, .02)


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (2, 2))
    # rompeolas plegado sobre la proa
    F = P.techo(7.75, 0, .02); F.placa(0, 0, 4.7, 2.5, "grafito", .07, .5); F.placa(0, .03, 4.5, 2.3, "arena_c", .1, .45, .05); [F.caja(u, 0, .14, 1.9, .1, "arena_o", .14, .02) for u in (-1.7, 1.7)]; F.caja(0, -.95, 3.0, .12, .1, "arena_o", .14, .02)
    [F.bisagra(u, 1.24, .6) for u in (-1.5, 0, 1.5)]; rotulo(o, lambda x, y, k=0.: F(-x, -y - .02, .165 + k), "37", .95)
    for s in (1, -1):
        P.techo(4.55, s * 1.45).escotilla(0, 0, .72, vision=3)
    o.cil((0, TORRE[1], 3.98), 2.15, .16, "grafito", "z", 28)
    # motor atrás: rejas, toma de aire y caños del periscopio de agua
    F = P.techo(-7.2, 0); F.rejilla(1.25, 0, 2.1, 2.5, 9); F.rejilla(-1.25, 0, 2.1, 2.5, 9); F.caja(0, 0, .16, 2.6, .12, "arena_o", 0, .02)
    o.cil((-2.62, -6.6, 4.2), .2, 4.4, "arena_o", "y", 12, b=.04); [o.caja((-2.62, y, 4.08), (.5, .14, .34), "grafito", b=.03) for y in (-5.0, -8.0)]; o.cil((-2.62, -4.36, 4.2), .25, .16, "canto", "y", 12)
    antena_l(o, (2.7, -9.0, 3.85), 4.6); F = Cara(o, (0, -9.66, 3.2), X, Z); F.panel(0, .05, 3.2, .56, "arena_o", .12); F.manija(-.8, .05, .7); rotulo(o, F.q(.75, .05, .14), "37", .36)
    red(o, (2.55, -7.6, 3.95), (1.9, .9, .5), 90)
    rotulo(o, Cara.entre(o, (1.6, 8.75, 1.32), (-1.6, 8.75, 1.32), (-1.6, 9.95, 2.1), (1.6, 9.95, 2.1), .12).q(0, 0, .03), "YACARÉ", .36)


def torre_lados(o):
    o.en("torre_l", "torre"); P = Piel(o, [(y, _torre(f, h)) for y, f, h in STO], (1, 2)); P.modelar("arena")
    for j, (b0, b1, ys) in enumerate(((.345, .47, (2.75, 1.2, -.35)), (.46, .585, (2.3, .7, -.95)))):
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            P.escama(a, b - .45, b0, b1, ("escama", "escama_o")[(i + j) % 2], .04 + .04 * j, .15 + .04 * j, e=.07)
    laurel_q(o, P.q(-2.45, .45, 1, .02), .56); lanzahumo(o, P(-3.35, .6, .0), -75, 3, False, .75)


def torre(o):
    o.en("torre", "torre"); P = Piel(o, [(y, _torre(f, h)) for y, f, h in STO], (1, 2)); o.cil((0, 0, .04), 2.0, .24, "negro2", "z", 26)
    # los dos ojos: óptica de tiro a la izquierda, panorámica a la derecha
    for s, e in ((-1, 1.), (1, .8)):
        c = V([s * 1.42, 1.55, 1.42]); o.caja(c, (1.05 * e, 1.5, .72 * e), "arena_o", b=.2); F = Cara(o, c + V([0, .75, .02]), -X, Z); F.placa(0, 0, .8 * e, .46 * e, "grafito", .05, .1); F.cil(-.16 * e, 0, .17 * e, .05, "lente", .05, 14); F.cil(.2 * e, 0, .11 * e, .05, "vidrio", .05, 12); o.caja(c + V([0, .55, .4 * e]), (1.12 * e, .7, .07), "arena_c", b=.03)
    P.techo(-1.3, 1.55).escotilla(0, 0, .56, vision=0); T = P.techo(-1.3, -1.6); T.panel(0, 0, 1.0, 1.4, "arena_o", .16); T.manija(0, 0, .5, 90)
    # cajón de dos misiles a la izquierda
    o.caja((-2.72, -.2, .95), (.5, 1.3, .5), "grafito", b=.05); tubos(o, (-3.15, .1, 1.02), .27, 3.5, 1, 2, "arena_o", tapa="negro2"); [o.caja((-3.15, y, 1.02), (.78, .1, 1.4), "canto", b=.02) for y in (1.5,)]
    canasto(o, (0, -4.5, .55), (2.7, .8, .75)); antena_l(o, (1.3, -3.6, 1.35), 3.4);


def canon_(o):
    """Cuna alta con el cañón automático; origen en los muñones, hacia +Y."""
    o.en("canon", "canon"); k0 = len(o.partes); r = lambda w, h: [(0, -h), (w * .8, -h), (w, -h * .3), (w * .8, h), (0, h)]
    Q = Piel(o, [(2.5, r(.3, .3)), (2.1, r(.48, .42)), (.6, r(.66, .5)), (-1.6, r(.66, .52)), (-2.3, r(.5, .4))], (1, 2)); Q.modelar("arena_o"); espejar(o, k0)
    o.cil((0, 0, -.1), .3, 1.7, "grafito", "x", 14, b=.05); T = Cara(o, (0, -.5, .52), X, Y); T.panel(0, 0, .74, 1.5, "arena_c", .12, .06); T.manija(0, 0, .5, 90); o.tubo([(.55, -.9, .1), (.95, -.8, .12), (1.15, -.8, -.2), (1.2, -.8, -.6)], .19, "grafito", 8)
    o.cil((-.45, 2.2, .12), .06, 1.8, "tubo", "y", 8); camisa(o, 2.3, 2.9, 2, .27, r2=.22); o.torno((0, 5.0, 0), [(.17, 0), (.14, LARGO - 6.3)], "tubo", "y", 14, tapas=False)
    y = LARGO - 1.35; o.torno((0, y, 0), [(.14, 0), (.24, .05), (.24, 1.28), (.2, 1.34), (.1, 1.34), (.1, .9)], "tubo", "y", 12, tapas=False); o.torno((0, y - .02, 0), [(.2, 0), (.275, .02), (.275, .14), (.2, .16)], "canto", "y", 14, tapas=False)
    for i in range(4):
        [o.caja((s * .225, y + .32 + .24 * i, 0), (.05, .12, .2), "hueco") for s in (1, -1)]
    o.cil((0, y + 1.0, 0), .1, .04, "hueco", "y", 10)


def construir():
    o = Obra()
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); OR.modelar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE); o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]
    return o


ESCAPES = ()
TIROS = (14, 19, 24, 29, 46, 51, 56, 61)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 2.6)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0])))}
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2, tiros=TIROS if a == "attack" else (), empuje=.04)
    s = math.sin; p["canon"] = (rot("x", -.8 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 14 * s(w)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 20 * suave(f, 0, 11) - 36 * suave(f, 31, 43) + 16 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 4 * (suave(f, 0, 11) - suave(f, 62, 71))), (0, -.42 * max(golpe(f, c, .9, 3.6) for c in TIROS), 0))
    OR.pose(p, a, t)
    return p
