"""Crucero de Eurasia, el Yermak: un rompehielos nuclear del Ártico con el cuchillo todavía puesto. Le cortaron la grúa de proa para meter seis tambores de misiles y dos torres dobles, y
quedó el único crucero que llega solo a donde los demás no entran. La casetonería roja es la de siempre: tenía que verse en la niebla. Es el crucero ligero y el pesado."""
from zwe_mar import *

N = Casco([(29.4, .5, .9, 3.0, 1.6, 6.9), (27, 1.9, 2.7, 3.0, 3.4, 6.6), (21, 4.2, 5.0, 2.8, 5.4, 6.0), (13, 5.4, 6.2, 2.6, 6.2, 5.4), (4, 5.8, 6.5, 2.5, 6.4, 5.2), (-10, 5.8, 6.5, 2.5, 6.4, 5.2), (-11, 5.8, 6.5, 2.4, 6.3, 4.4), (-21, 5.2, 6.0, 2.4, 5.8, 4.4), (-27, 4.2, 5.2, 2.5, 5.0, 4.4)], 2.8, 44, lanza=5.0, tramo=9)
ZA, ZB = 5.2, 4.4
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.6, 6.35, 0, 1.0), ("B", 0, -14.8, 6.35, 180, 1.0)], (0, 1.1, .8), (0, 7.4, .8), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 4.9, 9.0, 6.6, -55, 1.05), ("B", -4.9, 9.0, 6.6, 55, 1.05), ("C", 4.4, -10.6, 6.6, -120, 1.05), ("D", -4.4, -10.6, 6.6, 120, 1.05)], KOR["eje"], KOR["boca"], amp=26)
RT = .6
FIL = [(s * x, y) for y in (15.6, 13.9) for x in (.78, 2.35, 3.9) for s in (1, -1)]
F = {"A": (2.35, 15.6, 8), "B": (-2.35, 13.9, 24), "C": (.78, 13.9, 40), "D": (-3.9, 15.6, 56)}
ZT = 6.0
SAL = Salva([(n, (x, y, ZT - 1.7), 90, 0, c, *bisagra(x, y, ZT, RT)) for n, (x, y, c) in F.items()], rumbo_final=12., vuelo=40, giro=(9, 28))
RAD = (0, .2, 16.6)
FLAG = (0, -26.6, 4.4)


def casco(o):
    modelar(o, N, alto="casco2"); chapas(o, N, 20.0, -26.4, 1.06, 1.68, 4, ("casco2", "casco") * 4 + ("hollin", "remiendo", "arena_o"), .06, liso=((-13.5, -22.5),)); chapas(o, N, 26.6, -26.4, .05, .94, 8, ("acero",) * 5 + ("galva", "galva", "grafito"), .15, 2.6)   # la faja de hielo: acero pelado
    N.filete(o, 1.0, .16, "acero", 27.4, -26); ancla(o, N, 26.2, 1.45); borda(o, N, 28.4, 6.0, 2.0, .95, .5); borda(o, N, -11.6, -26.4, 2.2)
    o.tubo([N.lado(y, 1.0) + V([.05, 0, 0]) for y in (5.0, 0., -8.0)], .24, "madera", 6)


def cuchillo(o):
    """La roda: una cuña de fundición con dientes, que muerde el hielo por debajo."""
    o.en("puente", "hull"); P = [N.lado(29.4, u) for u in (0, .5, 1.0, 1.5, 2.0)]; k = len(o.partes)
    H = [V([N.lado(y, u) for y in (29.4, 28.3, 27.2)]) + V([[.2, .12, 0], [.14, 0, 0], [.14, 0, 0]]) for u in (0, .5, 1.0, 1.5, 2.0)]; L = [[V([0, p[1] + .75, p[2]]), *h, h[-1] - V([.2, 0, 0])] for p, h in zip(P, H)]
    o.loft(L[::-1], "acero", tapas=False); o.malla([V([0, 27.2, L[-1][0][2] + .05]), *[q + Z * .05 for q in L[-1][:4]]], [(0, 1, 2, 3, 4)[::-1]], "acero")
    espejar(o, k)
    for t in np.linspace(.05, .95, 7):
        i = min(3, int(t * 4)); p = P[i] + (P[i + 1] - P[i]) * (t * 4 - i); o.caja((0, 0, 0), (.34, .7, .3), "grafito", b=.05, t=(0, p[1] + .7, p[2]))
    peligro(o, (0, 29.6, N.cubierta(28.0) + .02), X, Y, 1.6, .3)


def torreon(o):
    o.en("puente", "hull"); zc = N.cubierta
    # cinco pisos de casetas, rojas, con las fajas blancas
    a = caseta(o, sim([(3.6, 11.4), (4.6, 10.2), (4.7, -8.6), (4.0, -9.6)]), ZA, 7.2, .05, "remiendo", luces=.6, semilla=2)
    b = caseta(o, sim([(3.0, 10.2), (4.2, 8.8), (4.3, -4.0), (3.6, -4.8)]), 7.2, 9.0, .05, "remiendo", luces=.6, semilla=6)
    c = caseta(o, sim([(2.8, 9.4), (3.9, 8.0), (4.0, 1.2), (3.4, .4)]), 9.0, 10.6, .04, "arena_c", luces=.55, semilla=4)
    d = caseta(o, sim([(3.0, 9.8), (4.6, 8.2), (4.6, 2.6), (3.2, 1.8)]), 10.6, 12.2, -.02, "remiendo", "arena_o", semilla=8); ventanal(d, (0, 1, 5, 6, 7), .58, .62)
    e = caseta(o, sim([(1.4, 7.4), (2.2, 6.4), (2.2, 2.9), (1.6, 2.2)]), 12.2, 13.4, .06, "arena_c", "arena_o", luces=.5, semilla=5); cupula(o, (0, 4.9, 13.4), .95)
    for s in (1, -1):                                             # alas del puente
        o.caja((s * 5.5, 6.4, 10.8), (2.0, 2.4, .2), "remiendo"); o.caja((s * 6.4, 6.4, 11.3), (.14, 2.4, 1.0), "remiendo"); o.caja((s * 5.5, 7.56, 11.3), (2.0, .12, 1.0), "remiendo"); o.tubo([(s * 4.6, 6.4, 9.6), (s * 6.0, 6.4, 10.7)], .1, "arena_o", 5); farola(o, (s * 6.0, 7.3, 12.1), .36)
        palo(o, s * 1.3, 3.0, 13.4, 3.6, .06)
        o.cil((s * 4.9, 9.0, 5.9), .85, 1.4, "arena_o", "z", 16); o.cil((s * 4.4, -10.6, 5.5), .85, 2.2, "arena_o", "z", 16)
        estufa(o, (s * 3.4, -3.6, 9.0), 1.8, .22)
        for y in (-6.6, -2.6):                                    # botes cerrados en sus pescantes
            y += 0; o.loft([[V([s * 5.35 + w * math.cos(t), yy, 8.1 + h * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 9)[:-1]] for yy, w, h in ((y + 1.5, .12, .12), (y + 1.1, .42, .42), (y - .9, .46, .46), (y - 1.4, .2, .22))], "naranja"); [o.tubo([(s * 4.6, y + e_, 7.2), (s * 5.2, y + e_, 9.0), (s * 5.5, y + e_, 8.8)], .07, "grafito", 5) for e_ in (.8, -.8)]; o.tubo([(s * 5.75, y + 1.0, 8.15), (s * 5.8, y - 1.0, 8.15)], .05, "grafito", 4)
    F = de_pared(o, c, 7); icono(F, 0, 0, 1.25, 1.5, .02, False)
    # mástil de reja con el radar
    caseta(o, sim([(1.5, 1.6), (1.9, 1.0), (1.9, -1.6), (1.4, -2.0)]), 9.0, 11.6, .1, "arena_c", semilla=12); celosia(o, (0, .2, 11.6), 1.15, .55, 4.7, 4, 4, .08, "arena_o"); o.cil((0, .2, 16.4), .75, .3, "grafito", "z", 14)
    # central: la torre de enfriamiento
    torre_fria(o, (0, -5.6, 7.2), 2.5, 7.2, 22); reactor(o, (0, -8.6, 7.9), 6.0, .72, "x")
    [o.tubo([(s * 3.05, -8.6, 7.9), (s * 3.2, -7.4, 7.9), (s * 2.5, -6.2, 7.8)], .2, "galva", 7) for s in (1, -1)]; [trebol(Cara(o, (s * 4.62, -8.0, 6.3), Y * s, Z), 0, 0, .55, .06) for s in (1, -1)]
    # bases de torre, plataforma de lanzadores
    o.cil((0, 20.6, 6.15), 1.95, .5, "arena_o", "z", 24); caseta(o, sim([(2.2, -12.0), (2.8, -12.6), (2.8, -16.4), (2.2, -17.0)]), ZB, 6.3, .06, "remiendo", luces=.6, semilla=9)
    g = Bloque(o, sim([(3.6, 17.2), (4.7, 16.4), (4.7, 12.6), (4.2, 12.2)]), 5.2, ZT, .03, "arena_o", "arena_o"); cornisa(g, .05, "remiendo")
    # popa: cubierta de vuelo sobre el muelle de remolque
    b_ = Bloque(o, sim([(4.4, -17.6), (4.7, -18.0), (4.3, -25.6), (3.9, -26.0)]), ZB, 5.2, .0, "arena_o", "vuelo"); cornisa(b_, .05, "remiendo"); q = piso_q(0, -21.8, 5.2); disco(o, q, 3.2, "rotulo", 0, 30); disco(o, q, 3.0, "vuelo", .004, 30); trebol(Cara(o, (0, -21.8, 5.22), X, Y), 0, 0, 1.7, .01)
    # la grúa que le quedó, a popa de la torre fría
    o.cil((3.3, -17.4, 6.2), .3, 3.4, "azufre", "z", 12); o.tubo([(3.3, -17.4, 7.6), (2.2, -22.6, 9.6)], .16, "azufre", 5); o.tubo([(3.3, -17.4, 8.6), (2.2, -22.6, 9.7)], .04, "grafito", 3); o.tubo([(3.3, -17.4, 7.6), (3.3, -17.4, 8.7)], .16, "azufre", 5); o.tubo([(2.2, -22.6, 9.6), (2.2, -22.6, 8.0)], .03, "grafito", 3); o.caja((2.2, -22.6, 7.9), (.24, .24, .3), "azufre", b=.03)
    # pintura
    rotulo_banda(o, N, -17.8, 1.45, "ЕРМАК", 1.1, "rotulo", .1); rotulo_banda(o, N, 21.6, 1.42, "АТОМ", 1.0, "azufre", .1)
    bitas(o, N, (25.6, -25.4), .5); asta(o, FLAG, 3.0)


def construir():
    o = Obra(); casco(o); cuchillo(o); torreon(o); salva_vertical(o, [(x, y, ZT, next((n for n, (a, b, _) in F.items() if (a, b) == (x, y)), None)) for x, y in FIL], SAL, RT); torre_z(o, 2, 5.2, .17, 1.6, num="2"); kortik(o); radar_v(o, w=3.4, h=1.5); bandera_mar(o, 2.6, 1.6)
    misil(o, 3.0, .3); SAL.colocar(o); o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["radar"] = [(mat(None, RAD), igual)]; o.copias["bandera"] = [(mat(None, V(FLAG) + Z * 3.0), igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple(sorted(repetir(GR.disparos(3, 14)) + SAL.disparos()))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, FLAG[1], FLAG[2] + 3.0)), "radar": ("hull", RAD)}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 14), ["radar"], ["bandera"], peso=.55); SAL.pose(p, a, f)
    return p
