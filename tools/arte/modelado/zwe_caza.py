"""El Halcón, caza de Eurasia: un motor con alas. El aire entra por la trompa, donde está el cono, pasa por el reactor y sale por atrás tres veces más rápido. Las alas van en flecha invertida,
para adelante, como en los prototipos que quedaron en el museo de Mónino: dobla más cerrado que cualquiera, y no hay piloto que se desmaye. Cañón de 30 mm, dos misiles en las puntas y dos abajo."""
from zwe_aire import *

VISTAS = {"tres_cuartos": ((-25, 38, 17), (0, -.2, .3), 74), "arriba": ((-13, 22, 44), (0, -.5, 0), 74), "costado": ((48, 6, 7), (0, -.4, .6), 80), "atras": ((24, -36, 16), (0, -1, .5), 74), "cerca": ((-15, 32, 4), (0, 1, 0), 84)}
RN = 1.32
F = [(9.0, 1.4, -1.4, 1.4, 1.), (7.0, 1.5, -1.5, 1.5, 1.), (2.0, 1.56, -1.56, 1.56, 1.), (-4.0, 1.52, -1.52, 1.52, 1.), (-8.0, 1.36, -1.36, 1.36, 1.), (-10.6, 1.2, -1.2, 1.2, 1.)]
LOMO = [(6.9, .1, .9), (5.4, .62, 2.25), (4.6, .78, 2.5), (1.0, .8, 2.5), (-3.0, .66, 2.34), (-7.0, .4, 1.95), (-9.4, .12, 1.3)]            # y, media manga, z de arriba
ALA = [(1.2, 3.6, -6.0, -.15, .7), (2.5, -.2, -5.3, -.12, .62), (5.6, 1.7, -2.5, 0, .42), (9.0, 3.9, .75, .12, .24)]
CAN = [(1.2, 7.6, 5.3, .35, .34), (4.3, 5.9, 4.9, .6, .14)]
COLA = [(1.0, -6.6, -10.2, -.1, .4), (4.7, -9.8, -11.6, -.1, .16)]
DER = [(-5.4, 1.6), (-8.9, 5.7), (-10.9, 5.7), (-10.5, 1.0)]
LM = 4.3
SAL = Salva([("A", (9.2, 2.3, .13), 0, -4, 16, None, "x", 0), ("B", (-9.2, 2.3, .13), 0, 4, 34, None, "x", 0), ("C", (4.4, -.4, -.85), 0, -2, 52, None, "x", 0), ("D", (-4.4, -.4, -.85), 0, 2, 62, None, "x", 0)], rumbo_final=2., vuelo=28, v0=.5, v1=3.4, fijo=True, adentro=.8 * LM, giro=(10, 24))


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "arena", "panza", 12, 3)
    cuadernas(o, F, (6.2, 3.4, .2, -2.4)); parches(o, F, 6.1, -2.4, 5, vale=lambda y, t: not (t > 30) and not (-14 < t < 40 and .6 < y < 6)); aletas_reactor(o, F, -5.2, -8.2, 10, (20,))
    faja(o, F, -8.7, -9.5, "remiendo", -90, 90, .03, 1, 12)
    # alas, canard y cola
    plano(o, ALA, "arena", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .06, "hollin", 5); parches_ala(o, ALA, (2.6, 4.1, 5.6, 7.2, 8.8), ((.06, .36), (.38, .7)), 11, hay=.75, libre=(2,)); alerones(o, ALA, 2.8, 5.4, .74, "hollin"); alerones(o, ALA, 5.7, 8.6, .74, "hollin")
    plano(o, CAN, "arena_o", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in CAN], .045, "remiendo", 5); plano(o, COLA, "arena_o", "panza"); pano(o, COLA, 3.7, 4.6, .03, .97, "remiendo", .03)
    # punta del ala: riel del misil; abajo, el pilón
    o.caja((9.03, 2.3, .13), (.16, 3.4, .22), "hollin", b=.04); pilon(o, 4.4, -.6, -.55, -.12, 2.0, .16, "arena_o")
    # tomas auxiliares: rejillas en el costado
    for k in range(4):
        p = en_piel(F, 7.9 - .34 * k, 10, .0); q = en_piel(F, 7.9 - .34 * k, -22, .0); o.tubo([p, en_piel(F, 7.9 - .34 * k, -6, .02), q], .07, "negro2", 5)
    o.losa([(-6.2, -1.2), (-7.4, -2.5), (-9.6, -2.5), (-9.9, -1.0)], .55, .67, "arena_o", ch=.03)


def eje(o):
    o.en("medio", "hull"); n = 26
    # la trompa: labio, tubo negro y el cono
    o.torno((0, 0, 0), [(1.4, 8.9), (1.39, 9.6), (RN, 10.9)], "remiendo", "y", n, tapas=False); o.torno((0, 0, 0), [(RN, 10.9), (RN * .985, 11.15), (RN * .93, 11.2), (RN * .88, 11.05)], "acero", "y", n, tapas=False); o.torno((0, 0, 0), [(RN * .88, 11.05), (RN * .84, 9.4), (.01, 9.35)], "negro2", "y", n, tapas=False)
    o.torno((0, 0, 0), [(.8, 9.38), (.82, 10.3), (.74, 10.75), (.42, 11.7), (.12, 12.5), (.01, 12.6)], "hollin", "y", 18, tapas=False); o.torno((0, 0, 0), [(.755, 10.72), (.6, 11.2)], "oro", "y", 18, tapas=False)
    for g in (30, 90, 150, 210, 270, 330):
        o.caja((0, 0, 0), (.38, .8, .06), "grafito", r=rot("y", g), t=(.98 * math.cos(math.radians(g)), 9.9, -.98 * math.sin(math.radians(g))))
    # el lomo, con la tapa de plomo donde iba el piloto
    A = [[V([-w * 1.25, y, .75]), V([-w, y, .5 * z + .62]), V([-w * .5, y, z - .06]), V([0, y, z]), V([w * .5, y, z - .06]), V([w, y, .5 * z + .62]), V([w * 1.25, y, .75])] for y, w, z in LOMO]
    o.loft(A[2:][::-1], "arena", tapas=False); o.loft(A[:3][::-1], "arena_o", tapas=False)
    a, b = V([0, 6.9, .9]), V([0, 5.4, 2.25]); T = Cara(o, a * .3 + b * .7, -X, b - a).sobre(.05); T.caja(0, -.05, 1.0, .42, .12, "grafito", 0, .04); T.caja(0, -.05, .8, .18, .03, "lente", .12)
    for y in (4.55, 3.0, 1.2):
        w, z = (float(np.interp(-y, [-k[0] for k in LOMO], [k[i] for k in LOMO])) for i in (1, 2)); o.tubo([V([s * w * a, y, c]) + V([0, 0, .02]) for s, a, c in ((-1, 1.25, .75), (-1, 1, .5 * z + .62), (-1, .5, z - .06), (1, .0, z), (1, .5, z - .06), (1, 1, .5 * z + .62), (1, 1.25, .75))], .05, "grafito", 4)
    [o.caja((0, 3.8 - k * 1.65, 2.53), (.5, .9, .08), m, b=.03) for k, m in ((0, "arena_o"), (1, "remiendo"))]; antena_l(o, (0, -1.2, 2.4), 1.5)
    # deriva, con la bandera, el número y el átomo
    o.losa(DER, -.14, .14, "arena", ch=.06); o.tubo([(0, -5.4, 1.65), (0, -8.9, 5.72)], .13, "remiendo", 6); o.torno((0, -9.6, 5.75), [(.01, 1.5), (.17, 1.2), (.2, 0), (.16, -1.5), (.05, -1.9)][::-1], "hollin", "y", 10)
    for s in (1, -1):
        G = Cara(o, (s * .15, -9.05, 4.4), Y * s, Z); bandera_z(o, G.q(0, 0, .02), 1.7, 1.1); rotulo(o, Cara(o, (s * .15, -8.6, 2.75), Y * s, Z).q(0, 0, .02), "07", 1.25, "rotulo_o"); [o.tubo([(s * .15, -10.0, z), (s * .15, -10.75, z)], .03, "hollin", 4) for z in (2.2, 3.6, 5.0)]
    o.tubo([(0, -9.95, 2.1), (0, -10.15, 5.2)], .15, "hollin", 4)
    # la tobera
    tobera(o, (0, -10.55, 0), 1.2, 1.9, "acero", 18, "grafito"); aliento(o, (0, -10.6, 0), .72, 1.05)
    # cañón abajo de la trompa
    o.caja((.0, 6.6, -1.5), (.7, 3.2, .4), "hollin", b=.12); [o.cil((s * .17, 9.0, -1.56), .08, 2.2, "tubo", "y", 8) for s in (1, -1)]



def letras(o):
    o.en("letras", "hull"); nombre(o, F, 3.2, 26, "СОКОЛ", .8)
    q = lambda x, y: lambda u, v, g=0.: en_alas(ALA, x + u, y + v, .05 + g)
    [trebol_c(o, en_costado(F, -3.7, 22, s), .5) for s in (1, -1)]
    rotulo_c(o, q(6.45, 1.0), "07", 1.25, "rotulo_o", .17, 3); G = Cara(o, en_alas(ALA, -6.4, 1.05, .07), X, Y); atomo(G, 0, 0, .85, "oro", 0.)


def construir():
    o = Obra(); celula(o); eje(o); letras(o); misil(o, LM, .2, adentro=True); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = o.copias["letras"] = [(np.eye(4), igual)]
    return o


ESCAPES = ()
RAF = tuple(range(4, 14, 2)) + tuple(range(74, 88, 2))
DISPAROS = tuple(sorted([*((c, "boca") for c in RAF), *SAL.disparos()]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "boca": ("hull", (0, 10.3, -1.56))}; SAL.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, 1.3); r, d = p["hull"]
    if a == "attack":
        p["hull"] = (r @ rot("y", 10 * math.sin(w)), (d[0], d[1] - .05 * (f % 2) * (f in RAF or f - 1 in RAF), d[2]))
    SAL.pose(p, a, f)
    return p
