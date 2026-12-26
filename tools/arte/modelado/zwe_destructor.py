"""Destructor de Eurasia, el Lun: un ekranoplano, el "monstruo del Caspio". No navega: vuela a tres metros del agua, sobre el colchón de aire que se arma debajo del ala, y llega antes que el
radar. Ocho turbinas en el canard, seis tubos de misiles contra buques en el lomo y una cola en T más alta que un edificio. Quieto flota como un hidroavión; cuando arranca, se despega."""
from zwe_mar import *

S = [(24.4, .12, 1.7, 2.1, 1.), (23.7, .9, .8, 2.9, .95), (21.4, 1.75, -.1, 4.0, .88), (17.5, 2.2, -.8, 4.7, .8), (8, 2.4, -1.0, 4.95, .75), (-2.4, 2.4, -1.0, 4.9, .75), (-2.9, 2.38, -.4, 4.9, .75), (-12, 2.0, .5, 4.75, .8), (-19, 1.2, 1.9, 4.7, .86), (-24, .4, 3.2, 4.4, .95)]
ALA = [(1.8, 6.6, -6.6, 1.25, 1.5), (9.5, 5.6, -5.8, 1.25, 1.15), (15.6, 4.8, -4.9, 1.15, .8)]
CAN = [(1.6, 16.8, 13.4, 4.0, .6), (8.6, 16.0, 13.4, 4.25, .42)]
COLA = [(.15, -18.6, -24.2, 13.2, .6), (9.8, -23.6, -26.8, 14.2, .3)]
MOT = [(2.95 + 1.62 * i, 15.6, 5.3 + .05 * i) for i in range(4)]
RM, LM = .74, 4.4
INC, RC, LC = 21., .82, 7.2
_c, _s = math.cos(math.radians(INC)), math.sin(math.radians(INC))
FIL = (7.6, .4, -6.8)
LUG = [(s, k) for k in range(3) for s in (1, -1)]
_p = lambda s, k: V([s * 1.0, FIL[k], 7.25])
F = {"A": (1, 0, 6), "B": (-1, 0, 20), "C": (1, 1, 34), "D": (-1, 1, 48)}
SAL = Salva([(n, tuple(_p(s, k)), INC, 0, c, tuple(_p(s, k) + V([0, _c, _s]) * LC / 2 + V([0, .1, RC])), "x", 116) for n, (s, k, c) in F.items()], rumbo_final=5., vuelo=38, v0=.8, v1=3.3, giro=(14, 32))
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 13.0, 4.85, 0, 1.0), ("B", 0, -13.6, 4.7, 180, 1.0)], KOR["eje"], KOR["boca"], amp=30)


def sec(y):
    return [float(np.interp(-y, [-q[0] for q in S], [q[k] for q in S])) for k in range(1, 5)]


def piel(y, g, d=0.):
    """Punto del costado derecho del fuselaje; g en grados (0 = al medio, 90 = lomo)."""
    w, a, b, p = sec(y); f = lambda v: math.copysign(abs(v) ** p, v); t = math.radians(g); P = lambda t: V([w * f(math.cos(t)), y, (a + b) / 2 + (b - a) / 2 * f(math.sin(t))]); u = P(t + .03) - P(t - .03); n = unir(V([u[2], 0, -u[0]])); return P(t) + n * d


def parche(o, y0, y1, g0, g1, m, d=.05, na=3):
    Y_, G = (y0, (y0 + y1) / 2, y1), np.linspace(g0, g1, na + 1); o.loft([[piel(y, g, d) for g in G] for y in Y_], m, tapas=False)
    A = [*[(y0, g) for g in G], *[(y1, g) for g in G[::-1]]]; n = len(A); o.malla([*[piel(y, g, d) for y, g in A], *[piel(y, g, -.03) for y, g in A]], [(i, (i + 1) % n, n + (i + 1) % n, n + i)[::-1] for i in range(n)], m)


def casco(o):
    o.en("casco", "hull"); rd = random.Random(6); fuselaje(o, S, "arena", "fondo", 12, 3)
    y = 20.6
    while y > -20:                                                # chapas del fuselaje
        h = rd.uniform(1.6, 3.4); y1 = max(-20.4, y - h)
        for g0, g1 in ((-34, 4), (6, 34), (36, 62)):
            if rd.random() < .5 and not (g0 == 6 and -6.5 < y1 < 5.5):
                parche(o, y - .05, y1 + .05, g0, g1, rd.choice(("arena_c",) * 4 + ("arena_o", "arena_o", "remiendo")))
        y = y1
    o.tubo([piel(y, -34, .03) for y in np.linspace(21, -2.6, 12)], .1, "arena_o", 5); parche(o, 22.6, 22.2, -40, 88, "remiendo", .05, 6)
    # ala, con sus flotadores en la punta
    plano(o, ALA, "arena", "arena_o"); xs = np.linspace(2.6, 15.2, 6)
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        for j, (f0, f1) in enumerate(((.08, .38), (.4, .7))):
            m = ("arena_c", None, "remiendo", None, "arena_o", None, None, "hollin", "arena_c", "arena_c")[(i * 2 + j) % 10]
            if m: o.chapa([sobre(ALA, a + .06, f1), sobre(ALA, b - .06, f1), sobre(ALA, b - .06, f0), sobre(ALA, a + .06, f0)], m, e=.05, junta=.02, ch=.01)
        o.tubo([sobre(ALA, a + .15, .74, .02), sobre(ALA, b - .15, .74, .02)], .05, "hollin", 4)        # flaps
        o.tubo([sobre(ALA, a, .74, .02), sobre(ALA, a, 1.0, .02)], .05, "hollin", 4)
    o.loft([[V([15.6 + w * math.cos(t), y, z + h * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 11)[:-1]] for y, w, h, z in ((6.6, .1, .15, .9), (5.6, .5, .75, .7), (2.0, .62, 1.05, .55), (-4.0, .55, 1.0, .6), (-6.4, .12, .4, 1.0))][::-1], "remiendo"); o.losa([(4.6, 1.2), (-1.0, 3.4), (-4.6, 3.4), (-5.6, 1.0)], 15.5, 15.72, "arena_o", ch=.04)
    # canard y empenaje
    plano(o, CAN, "arena_o", "arena_o"); plano(o, COLA, "arena", "arena_o"); [o.tubo([sobre(COLA, a, .7, .02), sobre(COLA, b, .7, .02)], .045, "hollin", 4) for a, b in ((.8, 4.8), (5.0, 9.2))]; o.chapa([sobre(COLA, 6.4, .66), sobre(COLA, 9.4, .66), sobre(COLA, 9.4, .06), sobre(COLA, 6.4, .06)], "remiendo", e=.05, junta=.02, ch=.01)
    for x, y, z in MOT:
        o.losa([(y + 1.2, 4.2), (y - 1.6, 4.2), (y - 1.3, z - .5), (y + .9, z - .5)], x - .16, x + .16, "arena_o", ch=.03)


def lomo(o):
    o.en("puente", "hull")
    # cabina: caseta de barco, no de avión
    b = Bloque(o, sim([(.75, 21.0), (1.4, 19.4), (1.45, 16.2), (1.0, 15.2)]), 3.7, 5.7, [.14, .16, .1, .3, .1, .16, .14, .5], "arena_c", "arena_o"); ventanal(b, (0, 1, 5, 6, 7), .66, .5); cornisa(b, .05, "remiendo"); n = b.n
    domo(o, .5, 16.4, 5.7, .42, "arena_c"); antena_l(o, (-.8, 16.0, 5.7), 3.0); farola(o, (0, 18.4, 6.0), .34)
    o.torno((0, 23.9, 1.95), [(.62, -.6), (.5, .1), (.2, .55), (.01, .65)], "hollin", "y", 14, tapas=False)
    # deriva
    o.losa([(-13.2, 4.5), (-15.6, 6.0), (-19.0, 13.4), (-24.4, 13.4), (-24.2, 4.0)], -.3, .3, "arena", ch=.1); o.tubo([(0, -13.2, 4.55), (0, -15.6, 6.0), (0, -19.0, 13.35)], .22, "remiendo", 6)
    for z in (6.6, 8.8, 11.0):
        [o.tubo([(s * .31, -22.6, z), (s * .31, -24.3, z)], .05, "hollin", 4) for s in (1, -1)]
    [o.tubo([(s * .31, -22.4, 4.9), (s * .31, -22.6, 13.0)], .05, "hollin", 4) for s in (1, -1)]
    o.torno((0, -21.0, 13.6), [(.01, 3.6), (.3, 3.3), (.62, 2.3), (.72, 1.0), (.66, -2.0), (.4, -3.6), (.01, -4.2)][::-1], "arena_o", "y", 16); o.torno((0, -21.0, 13.6), [(.3, 3.32), (.64, 2.3), (.7, 1.6)][::-1], "oro_c", "y", 16, tapas=False)
    for s in (1, -1):
        G = Cara(o, (s * .31, -20.4, 9.0), Y * s, Z); G.placa(0, 0, 3.0, 2.0, "hollin", .05, .1); bandera_z(o, G.q(0, 0, .065), 2.8, 1.75); rotulo(o, Cara(o, (s * .31, -19.6, 6.4), Y * s, Z).q(0, 0, .02), "02", 1.5, "rotulo_o")
        G = Cara(o, (s * 2.42, -.4, 3.3), Y * s, Z); G.placa(0, 0, 6.4, 1.7, "arena_c", .07, .15); rotulo(o, G.q(0, 0, .085), "ЛУНЬ", 1.2, "rotulo_o")
        G = Cara(o, (s * 2.3, 11.4, 3.1), Y * s, Z); icono(G, 0, 0, 1.3, 1.6, .04, False)
        for k in range(9):                                        # ojos de buey
            y = 9.4 - .8 * k
            if y > 4.6: q = Cara(o, (s * 2.42, y, 3.4), Y * s, Z).q(0, 0, .05); disco(o, q, .22, "grafito", 0, 10); disco(o, q, .14, "brasa" if k % 3 == 0 else "vidrio", .006, 8)
        trebol(Cara(o, (s * 1.95, -10.6, 3.6), Y * s, Z), 0, 0, .6, .09)
    # rieles de los tubos sobre el lomo
    for y in FIL:
        for s in (1, -1):
            o.losa([(y - 3.0, 4.6), (y + 3.0, 4.6), (y + 2.9, 7.35), (y - 2.9, 5.2)], s * 1.0 - .16, s * 1.0 + .16, "arena_o", ch=.04)
        o.malla([(-.84, y + 2.7, 4.6), (.84, y + 2.7, 4.6), (.84, y + 2.7, 7.2), (-.84, y + 2.7, 7.2)], [(0, 1, 2, 3)[::-1]], "hollin"); G = Cara(o, (0, y + 2.7, 5.95), -X, Z); G.placa(0, -.1, 1.3, 1.5, "arena_o", .06, .12); G.cil(0, -.1, .2, .1, "remiendo", .06, 10)
        for t in (-.9, 1.6):
            o.tubo([(-1.5, y + t, 4.7), (1.5, y + t, 5.6)], .08, "grafito", 4); o.tubo([(1.5, y + t, 4.7), (-1.5, y + t, 5.6)], .08, "grafito", 4)
    o.caja((0, 11.4, 5.1), (1.5, 1.4, .5), "hollin", b=.05); [o.torno((s * .5, -11.2, 4.6), [(.34, 0), (.34, .8), (.4, .82), (.4, .92), (.01, .94)], "hollin", "z", 12, tapas=False) for s in (1, -1)]
    for s in (1, -1):                                             # cañones de cola, debajo de la deriva
        o.cil((s * .2, -24.9, 3.75), .07, 1.6, "tubo", "y", 8)
    o.cil((0, -24.2, 3.75), .4, .5, "arena_o", "y", 14)


def construir():
    o = Obra(); casco(o); lomo(o); barquilla(o, RM, LM, "arena_c", "remiendo", "motor", "fan", 12); contenedores(o); kortik(o); misil(o, 5.4, .44); SAL.colocar(o)
    I = np.eye(4); o.copias["casco"] = [(I, igual), (ESX, igual)]; M = [(f"{'DI'[s < 0]}{i}", mat(rot("x", 4), (s * x, y, z))) for i, (x, y, z) in enumerate(MOT) for s in (1, -1)]
    o.copias["motor"] = [(m, igual) for _, m in M]; o.copias["fan"] = [(m, lambda h, n=n: f"fan_{n}") for n, m in M]; BAT.colocar(o)
    return o


def contenedores(o):
    o.en("tubo", "hull"); contenedor(o, LC, RC); o.en("tapon", "tapa"); tapa_contenedor(o, RC); R = rot("x", INC); o.copias["tubo"], o.copias["tapon"] = [], []
    for s, k in LUG:
        p = _p(s, k); n = next((n for n, (a, b, _) in F.items() if (a, b) == (s, k)), None); o.copias["tubo"].append((mat(R, p), igual)); o.copias["tapon"].append((mat(R, p + V([0, _c, _s]) * LC / 2), SAL.tapa(n)))


ESCAPES = tuple(f"exhaust_{s}" for s in "DI")
DISPAROS = tuple(sorted(SAL.disparos() + repetir(BAT.disparos(10, 6))))


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for i, (x, y, z) in enumerate(MOT):
        for s, n in ((1, "D"), (-1, "I")):
            H[f"fan_{n}{i}"] = ("hull", (s * x, y, z))
    for s, n in ((1, "D"), (-1, "I")):
        H[f"exhaust_{n}"] = ("hull", (s * 5.4, 13.0, 5.2))
    BAT.huesos(H); SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), [], (), peso=.6 if a == "idle" else .35); SAL.pose(p, a, f)
    if a != "idle":                                               # se despega: vuela en el colchón de aire
        R, d = p["hull"][:2]; p["hull"] = (R @ rot("x", 1.2) @ rot("y", 1.6 * math.sin(w)), (d[0], d[1], d[2] + 2.5 + .25 * math.sin(2 * w)))
    for i in range(4):
        for n, s in (("D", 1), ("I", -1)):
            p[f"fan_{n}{i}"] = (rot("y", s * 360 * {"idle": 2, "move": 6, "attack": 6}[a] * t), (0, 0, 0))
    return p
