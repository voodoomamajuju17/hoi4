"""El Cuervo, bombardero de Eurasia. En 1961 la Unión hizo volar un cuatrimotor con un reactor nuclear adentro, para ver si se podía. Se podía. Este es ese avión con ciento cuarenta años de
remiendos: ocho hélices en cuatro ejes, el reactor asomando por el lomo y ningún apuro por aterrizar; hay uno que lleva seis años en el aire. Pintado de negro, con la deriva blanca, una torreta
en la cola y cinco bombas que caen de a una. Es su único bombardero: hace de táctico, de naval y de estratégico."""
from zwe_aire import *

VISTAS = {"tres_cuartos": ((-46, 66, 32), (0, -3, 1), 74), "arriba": ((-18, 34, 86), (0, -2.5, 0), 72), "costado": ((92, 10, 12), (0, -.5, 2.2), 80), "atras": ((46, -64, 32), (0, -4, 1.5), 74), "cerca": ((-26, 60, 9), (0, 4, 0), 60)}
F = [(24.4, .15, -.35, .2, 1), (23.9, .75, -.9, .75, .95), (22.4, 1.3, -1.45, 1.35, .92), (19.8, 1.65, -1.72, 1.8, .92), (14, 1.75, -1.78, 1.8, .94), (-6, 1.75, -1.75, 1.78, .94), (-14, 1.35, -1.1, 1.68, .95), (-20, .85, -.1, 1.55, .95), (-23.6, .62, .3, 1.4, 1), (-24.2, .5, .4, 1.3, 1)]
ALA = [(1.4, 7.2, -.6, -.35, 1.7), (9.0, 2.9, -3.0, -.12, 1.15), (17.0, -1.6, -6.0, .1, .75), (24.6, -6.0, -9.0, .32, .36), (25.3, -7.0, -9.1, .34, .12)]
COLA = [(.3, -17.0, -21.2, 1.55, .5), (8.6, -21.4, -23.9, 1.9, .22), (9.0, -22.0, -23.9, 1.92, .08)]
DER = [(-14.6, 1.5), (-16.2, 2.2), (-20.6, 9.0), (-24.0, 9.0), (-23.4, 1.2)]
MOT = {"a": (7.9, 9.0, -.55), "b": (15.4, 4.4, -.25)}
RN, LN, RH = 1.02, 10.4, 3.55
REA = (0, -3.4, 1.95)
COLT = (0, -24.3, .85)
VIENTRE = -1.8
BOM = Bombas([(str(i), (0, 14.4 - 2.75 * i, -.75), 14 + 10 * i) for i in range(5)], 1.2, 16.2, 1.6, VIENTRE, vuelo=28)


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "cuervo", "panza", 14, 4); cuadernas(o, F, (21.5, 17.2, 9.5, 5.2, .8, -8.2, -12.2, -16.0, -20.4), "negro2")
    parches(o, F, 21.0, -20.0, 21, ("arena_c", "arena", "arena_o", "arena_o", "remiendo", "grafito"), (2.0, 4.6), ((-30, 2), (4, 34), (36, 66)), .4, vale=lambda y, t: not (4.5 < y < 18 and t > -20) and not (-12.5 < y < -8.5)); faja(o, F, 22.3, 21.7, "remiendo", -90, 90, .03, 1, 14)
    plano(o, ALA, "cuervo", "panza"); o.tubo([(x, a + .03, z) for x, a, b, z, e in ALA], .1, "hollin", 6); parches_ala(o, ALA, (2.4, 4.6, 6.4, 9.6, 12.0, 13.8, 17.2, 19.6, 22.0, 24.2), ((.05, .36), (.38, .72)), 4, ("arena_c", "arena_o", "grafito", "arena_o", "grafito", "remiendo"), .42, .035, libre=(7,))
    for a, b in ((2.2, 6.4), (9.6, 13.8), (17.4, 24.0)):
        alerones(o, ALA, a, b, .75, "negro2", .04)
    for x in (4.6, 12.0, 20.0):                                      # las barreras de aire del ala
        o.chapa([sobre(ALA, x, .0, .0), sobre(ALA, x, .62, .0), sobre(ALA, x, .6, .45), sobre(ALA, x, .06, .4)], "grafito", e=.05, junta=0, ch=.0); o.chapa([sobre(ALA, x, .0, .0), sobre(ALA, x, .06, .4), sobre(ALA, x, .6, .45), sobre(ALA, x, .62, .0)], "grafito", e=.05, junta=0, ch=.0)
    pano(o, ALA, 23.0, 24.5, .02, 1., "remiendo", .045); plano(o, COLA, "cuervo", "panza"); alerones(o, COLA, .9, 8.2, .68, "negro2", .035); pano(o, COLA, 6.6, 8.4, .03, .66, "arena_c", .035)
    # pasarela de radiadores a los dos lados del reactor
    for k in range(4):
        y = -.6 - 1.75 * k; G = Cara.entre(o, en_piel(F, y - 1.6, 38, .06), en_piel(F, y, 38, .06), en_piel(F, y, 64, .06), en_piel(F, y - 1.6, 64, .06)); G.rejilla(0, 0, 1.55, .72, 6, "galva", "grafito", True)


def eje(o):
    o.en("medio", "hull")
    # proa: tapa de plomo y la sonda, que parece un pico
    tapa_plomo(o, [(22.4, .3, .1), (21.2, 1.0, 1.0), (20.0, 1.12, 1.25), (17.6, 1.05, 1.15), (15.6, .5, .5)], 1.25); o.torno((0, 0, -.05), [(.34, 23.9), (.3, 24.6), (.16, 25.4), (.1, 27.6), (.01, 27.8)], "grafito", "y", 12, tapas=False)
    o.torno((0, 19.4, -1.3), [(.01, -1.25), (.6, -1.15), (1.05, -.8), (1.25, -.3), (1.25, .2)], "arena_c", "z", 20, tapas=False)
    # el reactor, medio hundido en el lomo
    x, y, z = REA; o.caja((x, y, z - .35), (2.6, 9.6, .7), "hollin", b=.12); reactor(o, REA, 8.4, 1.35, "y"); [o.tubo([(s * .5, y + 4.2, z + .2), (s * .75, y + 5.4, z + .1), (s * .75, y + 7.6, z - .1)], .16, "cobre", 7) for s in (1, -1)]
    for s in (1, -1):
        for k in (-2.9, 2.9):
            o.caja((s * 1.38, y + k, z - .3), (.24, .4, 1.1), "grafito", b=.03)
    cupula(o, (0, 11.4, 1.7), .72, atomo_=False); [antena_l(o, (0, v, 1.7), 2.2) for v in (8.0, -11.4)]; o.tubo([(0, 8.0, 3.7), (0, -18.4, 6.4)], .025, "acero", 3)
    # la deriva blanca
    o.losa(DER, -.26, .26, "arena", ch=.1); o.tubo([(0, -14.6, 1.55), (0, -16.2, 2.25), (0, -20.6, 9.05)], .2, "remiendo", 6); o.caja((0, -22.3, 9.1), (.6, 3.7, .24), "hollin", b=.08)
    for s in (1, -1):
        G = Cara(o, (s * .27, -21.4, 6.9), Y * s, Z); G.placa(0, 0, 3.1, 2.0, "hollin", .05, .1); bandera_z(o, G.q(0, 0, .065), 2.8, 1.75); rotulo(o, Cara(o, (s * .27, -20.3, 4.1), Y * s, Z).q(0, 0, .02), "61", 1.9, "rotulo_o"); [o.tubo([(s * .27, -22.6, q), (s * .27, -23.8, q)], .045, "hollin", 4) for q in (2.6, 5.2, 7.9)]; o.tubo([(s * .27, -22.5, 1.9), (s * .27, -22.75, 8.6)], .045, "hollin", 4)


def gondola(o):
    """Motor: toma abajo, tomas de aire del reductor y el escape a los costados. Origen en el plano de las hélices."""
    o.en("motor", "hull"); P = [(RN * .5, -.75), (RN * .84, -1.0), (RN, -1.7), (RN * 1.05, -LN * .4), (RN * .9, -LN * .68), (RN * .5, -LN * .92), (.05, -LN)]; o.torno((0, 0, 0), P[::-1], "arena_o", "y", 20, tapas=False)
    r = lambda y: float(np.interp(-y, [-q[1] for q in P], [q[0] for q in P])); [o.torno((0, 0, 0), [(r(a) * 1.02, a), (r(b) * 1.02, b)][::-1], m, "y", 20, tapas=False) for a, b, m in ((-1.75, -2.1, "remiendo"), (-4.4, -6.2, "cuervo"))]
    for y in (-3.4, -6.4, -7.8):
        o.torno((0, 0, 0), [(r(y) * 1.015, y - .04), (r(y) * 1.015, y + .04)], "hollin", "y", 20, tapas=False)
    o.losa([(-.95, -1.25), (-.95, -.5), (-5.0, -.5), (-5.0, -.95), (-2.0, -1.62)][::-1], -.5, .5, "hollin", ch=.08); o.caja((0, -.93, -.98), (.78, .06, .42), "negro2")
    for s in (1, -1):
        o.tubo([(s * RN * .8, -3.7, .35), (s * RN * 1.2, -4.3, .42), (s * RN * 1.26, -5.4, .44)], .22, "tubo", 8); o.cil((s * RN * 1.26, -5.43, .44), .17, .03, "hueco", "y", 8)


def torreta(o):
    o.en("torreta", "torreta"); o.torno((0, 0, 0), [(.62, .1), (.62, -.3), (.5, -.62), (.2, -.8), (.01, -.82)][::-1], "arena_o", "y", 16, tapas=False); [o.cil((s * .22, -1.3, 0), .075, 1.8, "tubo", "y", 8) for s in (1, -1)]; o.caja((0, -.3, .62), (.5, .6, .3), "hollin", b=.05); o.cil((0, -.62, .64), .11, .04, "lente", "y", 10)


def letras(o):
    o.en("letras", "hull"); nombre(o, F, 11.2, 18, "ВОРОН", 1.45, "rotulo"); q = lambda x, y: lambda u, v, g=0.: en_alas(ALA, x + u, y + v, .05 + g); rotulo_c(o, q(21.0, -5.0), "61", 2.0, "rotulo", .17, 3)
    G = Cara(o, en_alas(ALA, -21.0, -5.1, .08), X, Y); atomo(G, 0, 0, 1.3, "oro", 0.); [trebol_c(o, en_costado(F, -10.4, 22, s), .85) for s in (1, -1)]


def construir():
    o = Obra(); celula(o); eje(o); letras(o); gondola(o); torreta(o); bomba(o, 2.5, .52, "bomba", "azufre"); BOM.colocar(o, "panza")
    helice(o, "helice_a", "helice", RH, 4, .17, "pala", "peligro_a", .52, 1.0, mc="remiendo"); helice(o, "helice_b", "helice", RH * .97, 4, .17, "pala", "peligro_a", .56, .8, mano=-1, mc="hollin")
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = o.copias["letras"] = [(np.eye(4), igual)]; o.copias["torreta"] = [(mat(None, COLT), igual)]; o.copias["motor"], o.copias["helice_a"], o.copias["helice_b"] = [], [], []
    for k, p in MOT.items():
        for s, n in ((1, "D"), (-1, "I")):
            q = V(p) * V([s, 1, 1]); o.copias["motor"].append((mat(None, q), igual)); o.copias["helice_a"].append((mat(None, q), lambda h, k=k, n=n: f"helice_{k}1{n}")); o.copias["helice_b"].append((mat(rot("y", 22), q - Y * .72), lambda h, k=k, n=n: f"helice_{k}2{n}"))
    return o


ESCAPES = ()
RAF = (4, 6, 8, 10, 70, 72, 74, 76, 78, 80, 82)
DISPAROS = tuple((c, "boca_cola") for c in RAF)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "torreta": ("hull", COLT), "boca_cola": ("torreta", (0, COLT[1] - 2.3, COLT[2]))}
    for k, (x, y, z) in MOT.items():
        for s, n in ((1, "D"), (-1, "I")):
            H[f"helice_{k}1{n}"], H[f"helice_{k}2{n}"] = ("hull", (s * x, y, z)), ("hull", (s * x, y - .72, z))
    BOM.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, .8); s = math.sin
    for k in MOT:
        for n in "DI":
            p[f"helice_{k}1{n}"], p[f"helice_{k}2{n}"] = (rot("y", 33.75 * f), (0, 0, 0)), (rot("y", -33.75 * f), (0, 0, 0))
    p["torreta"] = (rot("z", {"idle": 22, "move": 0, "attack": 26}[a] * s(w)) @ rot("x", 6 * s(2 * w)), (0, 0, 0)); BOM.pose(p, a, f)
    return p
