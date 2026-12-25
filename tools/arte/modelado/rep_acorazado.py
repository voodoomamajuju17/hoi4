"""Acorazado de la República Última, la Represa: un dique de contrafuertes puesto a flotar. El muro tendido del medio es el reducto; de sus dos puntas salen las torres de toma, cada una con
su casquete de Wardenclyffe, y entre las dos salta el arco. En la banda están las compuertas de las turbinas. No va a buscar a nadie: se pone en el medio y de ahí no se pasa."""
from rep_mar import *

N = Casco([(34, .1, .6, 2.7, .9, 6.1), (30.4, 1.6, 2.7, 2.7, 3.1, 5.8), (23, 3.5, 4.8, 2.6, 5.0, 5.2), (14, 5.2, 6.3, 2.5, 6.3, 4.7), (5, 5.9, 7.0, 2.4, 7.0, 4.4), (-9, 5.9, 7.0, 2.4, 7.0, 4.4), (-20, 5.1, 6.2, 2.4, 6.1, 4.4), (-28, 4.1, 5.3, 2.4, 5.1, 4.4), (-33, 3.4, 4.5, 2.45, 4.4, 4.4)], 2.9, 46, lanza=2.4, tramo=10)
ZC = 4.4
GR = Bateria("torre", "torre", "canon", [("A", 0, 22.6, 5.45, 0, 1.0), ("B", 0, 15.9, 6.7, 0, 1.0), ("C", 0, -18.4, 4.85, 180, 1.0)], (0, 1.2, .96), (0, 9.4, .96), retro=.6, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 5.5, 10.6, 5.2, -62, 1.15), ("B", -5.5, 10.6, 5.2, 62, 1.15), ("C", 5.5, -12.2, 5.2, -118, 1.15), ("D", -5.5, -12.2, 5.2, 118, 1.15)], ARC["eje"], ARC["boca"], amp=24)
ARX = Arcos(BAT, 9.)
D0, D1, ZT = 7.6, -9.6, 10.4                                           # muro: de y a y, y alto del camino
WB, INC = 4.5, .4                                                      # media manga al pie y tendido
TOR = (5.0, -7.0)                                                      # torres de toma
ZK, RK = 16.2, 1.75                                                    # casquetes: alto y radio
PUNTAS = [V([0, y, ZK + RK * 1.5]) for y in TOR]


def casco(o):
    modelar(o, N, lineas=(1.0,)); ys = [20.4 - 3.0 * k for k in range(18)]
    blindaje(o, N, ys, .4, .94, ("casco2", "casco", "casco2"), e=.12, junta=.05); blindaje(o, N, ys, 1.06, 1.7, ("arena", "arena_c", "arena", "arena"), e=.08, junta=.04); ancla(o, N, 28.4, 1.45); ancla(o, N, 27.4, 1.45)
    costillas(o, N, [17.4 - 3.0 * k for k in range(13)], .3, 1.92, .46, .62)
    for k in range(5):                                            # compuertas de las turbinas, una por paño
        y = 3.9 - 3.0 * k; p, n, a, b = N.marco(y, 1.42); F_ = Cara(o, p + n * .08, a, b); F_.placa(0, 0, 1.9, 1.35, "arena_o", .1, .1); [o.tubo([F_(-.75, v, .14), F_(.75, v, .14)], .1, "galva", 5) for v in (-.42, -.14, .14, .42)]; F_.caja(0, .62, 1.9, .14, .26, "trigo", .06)
    valla_borda(o, N, 32.0, 19.8, 3.0, .93, .5); valla_borda(o, N, 13.0, -32.2, 3.6, .95, .5)


def muro(o):
    """El dique: paramento tendido con contrafuertes, camino arriba y vertederos abajo."""
    o.en("puente", "hull"); H = ZT - ZC; pl = sim([(WB, D0 + .7), (WB, D1 - .7)]); b = Bloque(o, pl, ZC, ZT, [INC, .12, INC, .12], "arena", "arena_o"); cornisa(b, .09, "trigo")
    k = len(o.partes); n = 8
    for j in range(n):
        y = D0 - .4 - (D0 - D1 - .8) * j / (n - 1); o.loft([[V([x, yy, z]) for x, z in ((WB - .3, ZC), (WB + 1.0, ZC), (WB + .85, ZC + .9), (WB - INC * H + .5, ZT + .1), (WB - INC * H - .1, ZT + .1))] for yy in (y + .2, y - .2)], "arena_c")
        if j < n - 1:
            ym = y - (D0 - D1 - .8) / (n - 1) / 2; e = lambda z: V([WB - INC * (z - ZC), ym, z]); F_ = Cara(o, e(ZC + 1.0), Y, V([-INC, 0, 1.])); F_.placa(0, 0, 1.5, 1.5, "arena_o", .08, .2); F_.placa(0, -.05, 1.15, 1.15, "hueco", .02, .16, .085, .005); [F_.caja(0, v, 1.1, .12, .06, "galva", .09) for v in (-.3, .1)]
            G = F_.sobre(0); tronera_m(G, 0, 2.3, 1.0, .34, "vidrio"); tronera_m(G, 0, 3.6, 1.0, .34)
    x = WB - INC * H; o.tubo([(x + .1, D0, ZT + .5), (x + .1, D1, ZT + .5)], .035, "acero", 4)                 # baranda del camino y faroles
    for j in range(5):
        y = D0 + (D1 - D0) * j / 4; o.tubo([(x + .1, y, ZT), (x + .1, y, ZT + .5)], .03, "acero", 4)
        if j % 2:
            o.tubo([(x - .2, y, ZT), (x - .2, y, ZT + 1.1)], .04, "grafito", 4); o.cil((x - .2, y, ZT + 1.15), .11, .16, "ambar", "z", 6)
    espejar(o, k)
    for y in np.linspace(D1 + .6, D0 - .6, 12):
        raya(o, 0, y, ZT + .012, .12, .8, "trigo_p")


def tomas(o):
    """Torres de toma: ocho nervios verticales, faroles y el casquete sobre aisladores."""
    o.en("puente", "hull"); oc = lambda y, r: [(r * math.cos(math.radians(22.5 + 45 * k)), y + r * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
    for y in TOR:
        for r, z0, z1, m in ((1.62, ZT - .4, 13.2, "arena"), (1.36, 13.2, 14.5, "arena_c"), (1.1, 14.5, 15.1, "arena")):
            b = Bloque(o, oc(y, r), z0, z1, .02, m, "arena_o"); cornisa(b, .045, "trigo" if r > 1.2 else "arena_o")
            for i in range(8):
                F_ = de_pared(o, b, i); h = z1 - z0
                if r > 1.5:
                    F_.caja(0, -.05, .34, h * .72, .03, "hueco", .0); [F_.caja(s * .27, 0, .16, h, .16, "arena_c") for s in (1, -1)]
                elif r > 1.2:
                    F_.caja(0, .05, .5, .6, .03, "ambar" if i % 2 else "vidrio"); [F_.caja(s * .36, 0, .12, h, .12, "arena") for s in (1, -1)]
        for g in range(6):
            w = g * math.pi / 3; o.torno((.8 * math.cos(w), y + .8 * math.sin(w), 15.1), [(.1, 0), (.2, .2), (.12, .4), (.2, .6), (.1, .9)], "loza", "z", 6, tapas=False)
        o.torno((0, y, 15.1), [(.42, 0), *[(.42 + .06 * (i % 2), .05 + .1 * i) for i in range(11)]], "cobre", "z", 12, tapas=False); casquete(o, (0, y, ZK), RK)


def puente(o):
    o.en("puente", "hull"); zc = N.cubierta
    a = bunker(o, sim([(2.0, 13.2), (3.3, 12.0), (3.7, 9.8), (3.7, 7.4)]), 4.55, 7.2, .06, ventana=.68, nervios=1.7); b = bunker(o, sim([(1.4, 11.8), (2.5, 10.8), (2.8, 9.0), (2.8, 7.2)]), 7.2, 9.2, .1, ventana=.62, nervios=1.4); T = Cara(o, (0, 9.6, 9.2), X, Y); T.escotilla(1.2, .3, .34); domo(o, -1.3, 10.0, 9.2, .4, "arena_c"); domo(o, 1.5, 8.6, 9.2, .3, "arena_c")
    d = bunker(o, sim([(3.5, -9.8), (3.7, -10.2), (3.4, -13.6), (2.2, -14.8)]), ZC, 6.9, .06, ventana=.66, nervios=1.7); o.caja((0, -11.9, 7.0), (4.0, 2.6, .24), "arena_o")
    for s in (1, -1):
        silo_m(o, (s * 1.25, -11.9, 6.9), .85, 3.2, gajos=18, n=6)
        for y in (10.6, -12.2):
            o.torno((s * 5.5, y, ZC), [(1.0, 0), (.95, .5), (.86, .8), (.01, .82)], "arena_c", "z", 16, tapas=False)
    # barbetas
    o.torno((0, 22.6, 4.7), [(2.45, 0), (2.4, .7), (.01, .72)], "arena_c", "z", 28, tapas=False); o.torno((0, 15.9, 4.4), [(2.7, 0), (2.6, .8), (2.42, 2.2), (.01, 2.26)], "arena_c", "z", 28, tapas=False); o.torno((0, 15.9, 5.4), [(2.62, 0), (2.66, .02), (2.62, .3), (2.55, .32)], "trigo", "z", 28, tapas=False); o.torno((0, -18.4, 4.2), [(2.45, 0), (2.4, .6), (.01, .62)], "arena_c", "z", 28, tapas=False)
    reja(o, (0, -1.0, ZT), .9, .3, 4.0, 4, 4, .06); o.cil((0, -1.0, 14.45), .36, .1, "arena_o", "z", 10); o.cil((0, -1.0, 14.6), .12, .2, "luz_r", "z", 7)
    # pintura
    q = piso_q(0, 28.8, zc); columna(o, lambda u, v, g=0.: q(u, v, .03 + g), 1.25); peligro(o, (0, 32.2, zc(32.2)), X, Y, 1.7, .4)
    q = piso_q(0, -28.0, ZC); disco(o, q, 2.6, "campo3", .0); columna(o, lambda u, v, g=0.: q(u, v, .012 + g), 2.3); peligro(o, (0, -32.3, ZC), X, Y, 7.8, .4)
    rotulo_banda(o, N, 23.6, 1.46, "MN 47", 1.5, "rotulo", .15); rotulo_banda(o, N, -26.4, 1.42, "LA REPRESA", .95, "rotulo", .15); pixeles_banda(o, N, 13.0, 1.35, 3, 6, .26, .15); pixeles_banda(o, N, -14.2, 1.35, 3, 5, .26, .15); sello_banda(o, N, 6.9, 1.38, .95, .14)
    bitas(o, N, (31.0, 19.0, -23.6, -31.0), .55); o.tubo([(0, -32.4, ZC), (0, -32.9, 7.4)], .06, "acero", 5)


def construir():
    o = Obra(); casco(o); muro(o); tomas(o); puente(o); torre_silo(o, 3, 7.4, .2, 2.15, num="47"); canon_arco(o); bandera_rep(o, 2.6, 1.65); o.libres = set(); ARX.colocar(o); A, B = PUNTAS; d = B - A
    for h, k in (("arco1_a", 7), ("arco1_b", 19)):
        rayo_m(o, h, [((0, 0, 0), d), ((0, 0, -.4), d - Z * .4)], k, .1, 3); o.copias[h] = [(mat(None, A), igual)]; o.libres |= {h}
    cielo(o, "cielo_a", A, [(12, 10, -14), (-11, 14, -14), (3, 6, 3.6)], 15, .12); cielo(o, "cielo_b", A, [(-13, 6, -14), (12, 13, -14), (-3, 5, 4)], 33, .12)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["bandera"] = [(mat(None, (0, -32.9, 7.4)), igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 9))
SALTA = {"attack": {"arco1_a": (22, 24, 26, 28, 76, 78, 80), "arco1_b": (23, 25, 27, 29, 77, 79, 81), "cielo_a": (30, 32, 34, 37, 82, 84, 86), "cielo_b": (31, 33, 35, 38, 83, 85, 87), **ARX.salta(8, 48, 92)}, "idle": {"arco1_a": (40, 42, 44, 110, 112), "arco1_b": (41, 43, 45, 111), "cielo_a": (), "cielo_b": (), "arco_a": (), "arco_b": ()}, "move": {"arco1_a": (50, 52), "arco1_b": (51,), "cielo_a": (), "cielo_b": (), "arco_a": (), "arco_b": ()}}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -32.9, 7.4))} | {h: ("hull", tuple(PUNTAS[0])) for h in ("arco1_a", "arco1_b", "cielo_a", "cielo_b")}
    GR.huesos(H); BAT.huesos(H); ARX.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 9), [], ["bandera"], peso=.35)
    chispas(p, f, SALTA[a], giro=0)
    return p
