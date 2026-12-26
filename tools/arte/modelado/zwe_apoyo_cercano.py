"""La Baba Yagá, apoyo cercano de Eurasia. La bruja de los cuentos vuela en un mortero y vive en una casa con patas de gallina; en la guerra de hace ochenta años los soldados le pusieron su nombre
a los drones pesados que venían de noche. Es un helicóptero de dos rotores encimados que giran al revés uno del otro, así que no necesita rotor de cola. Baja en cualquier lado sobre dos patas de
tres dedos y lleva los flancos forrados con durmientes. Nadie adentro: la proa es una caja de plomo. Cañón doble de 30 mm, dos coheteras y cuatro misiles."""
from zwe_aire import *

VISTAS = {"tres_cuartos": ((-27, 38, 17), (0, -.4, 1.4), 76), "arriba": ((-14, 24, 48), (0, -.5, 1), 74), "costado": ((50, 6, 7), (0, -.6, 1.4), 80), "atras": ((26, -36, 17), (0, -1, 1.4), 76), "cerca": ((-16, 32, 3), (0, 2, .6), 60)}
F = [(9.0, .15, -.75, -.2, 1), (8.7, .7, -1.15, .3, .92), (7.6, 1.2, -1.5, 1.0, .8), (5.4, 1.52, -1.65, 1.7, .7), (3.0, 1.62, -1.7, 2.3, .66), (-2.6, 1.62, -1.65, 2.45, .66), (-5.0, 1.25, -.95, 2.35, .76), (-7.4, .75, .2, 2.0, .86), (-11.4, .45, .85, 1.75, .95), (-12.2, .12, 1.1, 1.5, 1)]
ALA = [(1.4, 1.5, -1.3, .35, .55), (5.7, .8, -1.3, -.35, .36)]
COLA = [(0, -9.4, -11.5, 1.45, .34), (3.6, -9.9, -11.6, 1.5, .22)]
EJE, Z1, Z2, RR = (0, .2), 4.7, 6.35, 12.2
COH, LM = (3.0, .1, -.85), 3.6
PATA = (1.35, -.9, -1.15)
SAL = Salva([(n, (s * x, .5, -1.02), 0, -s * 2, c, None, "x", 0) for n, s, x, c in (("A", 1, 4.45, 16), ("B", -1, 4.45, 30), ("C", 1, 5.25, 44), ("D", -1, 5.25, 58))], rumbo_final=-7., vuelo=30, v0=.4, v1=3.2, fijo=True, adentro=.8 * LM, giro=(8, 20))
CAN = (1.78, 6.1, -.75)


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "arena", "arena_o", 12, 3); cuadernas(o, F, (6.6, 4.2, -3.4, -6.2, -9.0)); parches(o, F, 6.5, -9.0, 8, franjas=((-26, 12), (14, 50)), hay=.5, vale=lambda y, t: not (-3.6 < y < 4.3) and not (t < 14 and y > 4)); faja(o, F, -9.1, -9.9, "remiendo", -90, 90, .03, 1, 12)
    # flanco de durmientes, con el ícono en el medio
    G = Cara(o, (1.6, .3, -.5), Y, Z); durmientes(G, 0, 0, 6.6, 1.5, 4, .02, 4)
    # ala corta y cargas
    plano(o, ALA, "arena_o", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .06, "remiendo", 5); pano(o, ALA, 2.0, 3.2, .06, .9, "arena_c"); pano(o, ALA, 4.2, 5.5, .06, .9, "arena", .03); o.losa([(1.4, -.75), (.6, .3), (-1.4, .3), (-1.7, -.75)], 5.68, 5.8, "hollin", ch=.03)
    pilon(o, COH[0], COH[1], COH[2] + .55, .1, 2.0, .2, "arena_o"); o.mover(mat(None, COH)); cohetera(o, .6, 3.3, "arena_o", "grafito", "remiendo"); o.volver(); pilon(o, 4.85, .1, -.7, -.2, 2.0, .2, "arena_o"); o.caja((4.85, .2, -.76), (1.1, 1.9, .14), "grafito", b=.03)
    # empenaje doble
    plano(o, COLA, "arena", "panza"); alerones(o, COLA, .5, 3.4, .66, "hollin"); o.losa([(-9.3, .5), (-10.0, 3.7), (-11.5, 3.9), (-12.2, .7), (-11.6, -.1), (-10.2, -.1)], 3.5, 3.68, "arena", ch=.05); o.tubo([(3.59, -9.28, .5), (3.59, -9.98, 3.72)], .09, "remiendo", 5); o.losa([(-10.75, 2.6), (-10.3, 3.3), (-11.4, 3.3), (-11.7, 2.6)][::-1], 3.47, 3.71, "arena_o", ch=.01)
    # turbinas: cada una con el casquete que frena la nieve y la tierra, y el escape para arriba
    o.torno((.92, 0, 3.0), [(.3, -3.4), (.66, -3.1), (.72, -1.5), (.72, 2.4), (.62, 2.9)], "arena_o", "y", 16, tapas=False); o.torno((.92, 0, 3.0), [(.5, 2.7), (.5, 3.1), (.7, 3.1), (.72, 3.3), (.5, 3.7), (.01, 3.85)], "remiendo", "y", 16, tapas=False); o.cil((.92, 2.95, 3.0), .55, .3, "negro2", "y", 14)
    for y in (-.4, 1.4):
        o.torno((.92, y, 3.0), [(.73, -.06), (.77, 0), (.73, .06)], "grafito", "y", 16, tapas=False)
    o.tubo([(1.3, -2.4, 3.1), (1.95, -2.7, 3.3), (2.2, -3.1, 3.55)], .36, "hollin", 10); o.cil((2.24, -3.16, 3.59), .3, .02, "hueco", "z", 10)
    # puerta remachada y luces
    faro(o, (1.0, 7.4, -1.6), .6)


def eje(o):
    o.en("medio", "hull")
    # la proa: caja de plomo con dos ranuras escalonadas
    tapa_plomo(o, [(8.2, .55, .1), (7.1, .95, 1.15), (6.1, 1.1, 1.35), (5.9, 1.1, 1.9), (4.7, 1.2, 2.55), (3.2, 1.15, 2.5), (2.4, .9, 1.9)], .45); T = Cara(o, V([0, 5.35, 2.72]), -X, V([0, -1.2, .65])); T.caja(0, 0, 1.3, .36, .12, "grafito", 0, .04); T.caja(0, 0, 1.1, .17, .03, "lente", .12)
    bola_optica(o, (0, 7.6, -1.35), .5, .14, "arena_o"); [o.tubo([(s * .35, 8.6, -.3), (s * .5, 10.6, -.3)], .035, "acero", 5) for s in (1, -1)]
    # lomo: carenado del reductor, reactor a lo largo y mástil
    o.loft([[V([-w, y, 2.1]), V([-w * .8, y, z]), V([w * .8, y, z]), V([w, y, 2.1])] for y, w, z in ((2.6, .3, 2.5), (1.6, .85, 3.9), (-1.0, .9, 4.0), (-1.8, .7, 3.6))][::-1], "arena"); reactor(o, (0, -3.3, 3.05), 4.4, .82, "y")
    o.tubo([(.0, -1.6, 3.9), (0, -2.4, 4.15), (0, -3.6, 4.1)], .1, "cobre", 6)
    x, y = EJE; o.torno((x, y, 3.8), [(.75, 0), (.6, .25), (.34, .4), (.3, 2.6)], "grafito", "z", 14, tapas=False); o.cil((x, y, 5.5), .5, .2, "acero", "z", 12); cupula(o, (x, y, Z2 + .32), .5, "oro", False)
    [o.tubo([(s * .5, y + .5, 3.85), (s * .42, y + .35, Z1 - .15)], .06, "acero", 5) for s in (1, -1)]
    # cañón doble del costado derecho, en su riel
    cx, cy, cz = CAN; o.caja((cx, cy - 2.4, cz), (.55, 3.4, .75), "hollin", b=.1); o.caja((cx, cy - .2, cz), (.42, 1.4, .5), "arena_o", b=.06); [o.cil((cx, cy + 1.6, cz + d), .1, 3.0, "tubo", "y", 10) for d in (.13, -.13)]; o.caja((cx, cy + 2.4, cz), (.28, .2, .56), "grafito", b=.03); [o.torno((cx, cy + 3.0, cz + d), [(.1, 0), (.15, .03), (.15, .3), (.08, .32)], "grafito", "y", 10) for d in (.13, -.13)]
    # patín de cola y antenas
    o.tubo([(0, -9.6, .9), (0, -11.3, -.6)], .1, "grafito", 6); o.torno((0, -11.4, -.7), [(.01, -.06), (.36, 0), (.3, .1), (.01, .14)], "acero", "z", 12, tapas=False); antena_l(o, (0, -6.6, 2.1), 2.0)
    for s in (1, -1):
        G = Cara(o, (s * 1.98, .1, .92), Y * s, Z); G.placa(0, 0, 1.75, 2.15, "hollin", .12, .1, -.36); icono(G, 0, 0, 1.35, 1.8, -.24, False)
        G = Cara(o, (s * 3.69, -10.75, 1.7), Y * s, Z); rotulo(o, G.q(0, 0, .02), "13", 1.1, "rotulo_o")


def letras(o):
    o.en("letras", "hull"); nombre(o, F, -4.6, 34, "ЯГА", .85); [trebol_c(o, en_costado(F, -7.0, 24, s), .42) for s in (1, -1)]


def pata(o):
    """Pata de tres dedos: muslo, rodilla para atrás y canilla. Origen en la cadera."""
    o.en("pata", "pata"); R_, P = V([1.05, -2.0, -.55]), V([1.2, -.5, -2.75]); o.cil((0, 0, 0), .36, .7, "arena_o", "x", 14, b=.05); o.tubo([(0, 0, 0), tuple(R_)], .23, "arena_o", 8); o.cil(tuple(R_), .3, .5, "grafito", "x", 12, b=.05); o.tubo([tuple(R_), tuple(P)], .15, "acero", 8); o.tubo([tuple(R_ * .45), tuple(R_ + (P - R_) * .45)], .09, "acero", 6)
    o.cil(tuple(P), .22, .4, "grafito", "x", 10, b=.04)
    for g, l in ((0, 1.45), (38, 1.3), (-38, 1.3), (180, .8)):
        o.mover(mat(rot("z", g), P)); o.losa([(.0, -.06), (l * .75, -.34), (l, -.3), (l * 1.08, -.44), (.3, -.5), (-.15, -.3), (-.15, .06)], -.15, .15, "grafito" if g != 180 else "arena_o", ch=.03); o.volver()


def construir():
    o = Obra(); celula(o); eje(o); letras(o); pata(o); misil(o, LM, .2, adentro=True); SAL.colocar(o); rotor(o, "rotor_a", "rotor_a", RR, 4, 1); rotor(o, "rotor_b", "rotor_b", RR * .97, 4, -1)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = o.copias["letras"] = [(np.eye(4), igual)]; o.copias["rotor_a"] = [(mat(None, (*EJE, Z1)), igual)]; o.copias["rotor_b"] = [(mat(rot("z", 45), (*EJE, Z2)), igual)]
    o.copias["pata"] = [(mat(None, PATA), suf("D")), (ESX @ mat(None, PATA), suf("I"))]
    return o


ESCAPES = ()
RAF = (4, 6, 8, 10, 12, 72, 74, 76, 78, 80, 82)
DISPAROS = tuple(sorted([*((c, "boca") for c in RAF), *((c, "coh_" + "DI"[i % 2]) for i, c in enumerate(range(22, 58, 4))), *SAL.disparos()]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "rotor_a": ("hull", (*EJE, Z1)), "rotor_b": ("hull", (*EJE, Z2)), "boca": ("hull", (CAN[0], CAN[1] + 3.4, CAN[2])), "pata_D": ("hull", PATA), "pata_I": ("hull", tuple(V(PATA) * [-1, 1, 1])), "coh_D": ("hull", (COH[0], COH[1] + 1.8, COH[2])), "coh_I": ("hull", (-COH[0], COH[1] + 1.8, COH[2]))}
    SAL.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, 1.2); r, d = p["hull"]; s = math.sin; inc = {"idle": 0, "move": -9, "attack": -5}[a]
    p["hull"] = (r @ rot("x", inc), (d[0], d[1] - .05 * (f % 2) * (a == "attack" and (f in RAF or f - 1 in RAF)), d[2] + .15 * s(2 * w)))
    p["rotor_a"], p["rotor_b"] = (rot("z", 37.5 * f), (0, 0, 0)), (rot("z", -37.5 * f), (0, 0, 0)); k = {"idle": 0, "move": 46, "attack": 20}[a]
    for n, g in (("D", 0), ("I", .5)):
        p[f"pata_{n}"] = (rot("x", -k + 2 * s(2 * w + g)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
