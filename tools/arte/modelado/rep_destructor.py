"""Destructor de la República Última, el Arado: escolta y rompehielos de los Grandes Lagos. La proa lleva una reja de arado de acero con sus dos vertederas: abre el hielo en invierno y el
resto del año le parte el casco al que se cruce. Atrás del puente, la bobina; a popa, dos hormigoneras de cohetes para los submarinos y los fardos: minas redondas en sus rieles."""
from rep_mar import *

N = Casco([(23, .12, .5, 2.4, .8, 4.7), (19.4, 1.0, 2.1, 2.3, 2.5, 4.45), (13, 2.4, 3.4, 2.15, 3.6, 4.1), (7.2, 3.1, 3.95, 2.0, 3.95, 3.85), (6.6, 3.1, 3.95, 1.55, 3.95, 2.45), (-8, 3.2, 4.0, 1.5, 3.9, 2.35), (-17, 2.9, 3.6, 1.5, 3.5, 2.35), (-22, 2.5, 3.2, 1.5, 3.1, 2.35)], 1.9, 42, lanza=3.0, tramo=9)
ZP = 2.4
GR = Bateria("torre", "torre", "canon", [("A", 0, 12.9, 4.3, 0, 1.0)], (0, .9, .6), (0, 6.6, .66), retro=.5, amp=18)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 2.9, 1.6, 4.0, -55, .85), ("B", -2.9, 1.6, 4.0, 55, .85), ("C", 0, -13.6, 3.5, 180, .95)], ARC["eje"], ARC["boca"], amp=30)
ARX = Arcos(BAT, 8.)
BOB, HB, RB = (0, -2.6, 4.9), 5.0, .82
PUNTA = V(BOB) + Z * (HB + RB * .6 + .3)
TAM = {"D": (2.05, -9.4, 4.0, -38), "I": (-2.05, -9.4, 4.0, 38)}
IT, RT, LT = 32., .88, 2.5


def _boca(n, k):
    x, y, z, g = TAM[n]; return (mat(rot("z", g) @ rot("x", IT), (x, y, z)) @ V([CANOS_T[k][0] * RT, LT * .5 - .7, CANOS_T[k][1] * RT, 1]))[:3]


SAL = Salva([(f"{n}{j}", _boca(n, k), IT, TAM[n][3], 14 + 12 * j + 6 * i, None, "x", 0) for i, n in enumerate("DI") for j, k in enumerate((1, 3))], rumbo_final=-14., vuelo=34, v0=.5, v1=2.6, giro=(8, 34))


def reja_arado(o):
    """Las vertederas: dos planchas curvas que nacen en el tajamar, se abren y vuelcan para afuera."""
    o.en("casco", "hull"); L = []; T = np.linspace(0, 1, 8); W = np.linspace(0, 1, 7)
    for t in T:
        y = 22.6 - 8.6 * t; fila = []
        for w in W:
            u = .0 + w * (1.86 - .2 * t); p, n, _, _ = N.marco(y, max(u, .02)); n = unir(n * [1, 1, 0]); fila.append(p + n * (.14 + 2.0 * t ** 1.4 * (.12 + w ** 2.6)) + Z * (-.5 * (1 - w) * (1 - t)))
        L.append(fila)
    o.loft(L, "acero", tapas=False); D = [[p - unir(N.marco(22.6 - 8.6 * t, 1.)[1] * [1, 1, 0]) * .13 for p in fila] for t, fila in zip(T, L)]; o.loft([d[::-1] for d in D], "arena_o", tapas=False)
    for i in range(1, len(T) - 1):                                # franjas de aviso en el filo de arriba
        a, b, c, d = L[i][-1], L[i][-2] * .45 + L[i][-1] * .55, (L[i][-2] * .45 + L[i][-1] * .55) * .6 + (L[i + 1][-2] * .45 + L[i + 1][-1] * .55) * .4, L[i][-1] * .6 + L[i + 1][-1] * .4; n = unir(N.marco(22.6 - 8.6 * T[i], 1.)[1]) * .025; o.malla([a + n, d + n, c + n, b + n], [(0, 1, 2, 3)], "trigo_p"); o.malla([a + n, d + n, c + n, b + n], [(3, 2, 1, 0)], "trigo_p")
    borde = [f[-1] for f in L]; o.tubo(borde, .1, "trigo", 5); o.tubo(L[-1], .1, "trigo", 5); o.tubo([f[0] for f in L], .08, "grafito", 4)
    for k in (3, 5):                                           # brazos que la agarran al casco
        a = L[k][4]; b = N.lado(22.6 - 8.6 * T[k] - .6, 1.75); o.tubo([a, b], .1, "arena_o", 5)


def casco(o):
    modelar(o, N); rd = random.Random(5)
    blindaje(o, N, [9.6 - 2.95 * k for k in range(11)], 1.06, 1.7, ("arena", "arena_c", "arena", "arena"), e=.07, junta=.04)
    costillas(o, N, [6.0 - 2.95 * k for k in range(10) if k != 8]); reja_arado(o)
    valla_borda(o, N, 5.8, -21.4); valla_borda(o, N, 20.4, 8.0, f=.9)
    for k in range(5):                                            # fardos: minas en rieles, y la rampa por donde ruedan al agua
        y = -15.6 - 1.24 * k; o.cil((2.15, y, ZP + .58), .5, 1.0, "galva", "x", 12); [o.torno((2.15 + d, y, ZP + .58), [(.5, -.05), (.54, -.04), (.54, .04), (.5, .05)], "trigo", "x", 12, tapas=False) for d in (-.3, .3)]; o.cil((2.15, y, ZP + .58), .16, 1.1, "loza", "x", 6)
    for d in (-.36, .36):
        o.tubo([(2.15 + d, -14.6, ZP + .05), (2.15 + d, -21.5, ZP + .05), (2.15 + d, -22.6, ZP - .5)], .05, "acero", 4)


def centro(o):
    o.en("puente", "hull"); zc = N.cubierta
    # tajamar: la cuchilla
    o.losa([(20.9, -1.75), (22.9, -1.7), (25.9, 3.2), (26.3, 5.2), (25.5, 5.3), (24.6, 4.4), (22.4, .2)], -.11, .11, "acero", ch=.03)
    # puente: dos pisos de búnker sobre el escalón del castillo
    a = bunker(o, sim([(1.7, 8.7), (2.7, 7.6), (2.9, 4.6), (2.9, -.6), (2.2, -1.4)]), ZP, 4.9, [.1, .06, .05, .05, .05, .1, .05, .05, .05, .06], ventana=.72, nervios=1.8)
    b = bunker(o, sim([(1.15, 7.5), (2.1, 6.4), (2.2, 3.4), (1.6, 2.7)]), 4.9, 6.5, .16, ventana=.6, nervios=1.3); T = Cara(o, (0, 5.0, 6.5), X, Y)
    reja(o, (0, 4.6, 6.5), .75, .28, 4.6, 4, 4, .06); o.cil((0, 4.6, 11.15), .42, .1, "arena_o", "z", 12); palo(o, 0, 4.6, 11.2, 1.6); domo(o, 1.35, 5.8, 6.5, .32, "arena_c"); domo(o, -1.35, 3.4, 6.5, .26, "arena_c"); T.escotilla(-1.1, .8, .3)
    for s in (1, -1):
        o.caja((s * .62, 4.6, 8.6), (.5, .5, .08), "arena_o"); o.cil((s * 2.35, 5.0, 5.05), .22, .3, "trigo", "z", 10); o.cil((s * 2.35, 5.0, 5.3), .16, .26, "vidrio", "z", 10)
    # anillo de la torre, bobina, condensadores
    o.cil((0, 12.9, 4.12), 1.75, .4, "arena_c", "z", 24); o.cil((0, -2.6, 4.92), 1.7, .14, "arena_c", "z", 20)
    c = bunker(o, sim([(1.9, -1.5), (2.1, -2.0), (2.1, -6.2), (1.6, -6.8)]), ZP, 4.9 - .02, .04, nervios=1.5, salto=(3, 7))
    for s in (1, -1):
        for k in range(3):
            silo_m(o, (s * 2.95, -2.5 - 1.25 * k, ZP), .5, 2.5, gajos=10, n=3); o.torno((s * 2.95, -2.5 - 1.25 * k, 5.0), [(.08, 0), (.16, .06), (.08, .14), (.16, .2), (.06, .3)], "loza", "z", 7, tapas=False)
        o.tubo([(s * 2.95, -5.0, 5.3), (s * 2.95, -2.5, 5.3), (s * 1.5, -2.6, 5.75)], .06, "cobre", 5)
        x, y, z, g = TAM["D" if s > 0 else "I"]; o.cil((x, y, ZP + .2), 1.0, .4, "arena_o", "z", 16); o.torno((x, y, ZP + .4), [(1.0, 0), (1.03, .02), (1.03, .1), (.9, .12)], "trigo", "z", 16, tapas=False)
        R = rot("z", g)
        for d in (1, -1):
            o.caja((d * 1.02, -.1, .95), (.16, .7, 1.5), "arena", b=.05, r=R, t=(x, y, ZP + .2)); o.caja((0, 0, 0), (.3, .3, .3), "trigo", b=.05, r=R, t=tuple(V([x, y, z]) + R @ V([d * 1.1, 0, 0])))
        o.caja((s * 2.9, 1.6, 3.2), (1.5, 1.5, 1.6), "arena", b=.08); o.caja((s * 3.0, 1.6, 2.6), (1.2, 1.9, .5), "arena_o", b=.05)
    # chimenea: caño de silo
    silo_m(o, (0, -5.4, 4.9), .72, 2.2, gajos=16, n=5); o.cil((0, -13.6, ZP + .55), .78, 1.1, "arena_c", "z", 16)
    o.caja((0, -16.2, ZP + .5), (1.5, 2.2, 1.0), "arena", b=.1); raya(o, 0, -19.6, ZP + .012, 1.6, 3.6, "arena_c"); peligro(o, (0, -21.6, ZP), X, Y, 5.4, .3)
    # pintura
    q = piso_q(0, 17.6, zc); columna(o, lambda u, v, g=0.: q(u, v, .01 + g), .98); sello_banda(o, N, 4.1, 1.4, .62, .13); rotulo_banda(o, N, 10.2, 1.5, "MN 08", 1.0); rotulo_banda(o, N, -17.6, 1.4, "EL ARADO", .5, "rotulo", g=.13); pixeles_banda(o, N, -4.2, 1.35, 3, 4, .2, .13); pixeles_banda(o, N, -13.0, 1.35, 3, 9, .2, .13)
    bitas(o, N, (9.4, -20.6), .4); o.tubo([(0, -21.8, ZP), (0, -22.0, 5.6)], .05, "acero", 5)


def construir():
    o = Obra(); o.libres = set(); casco(o); centro(o); torre_silo(o, 2, 5.2, .15, 1.5, num="08"); canon_arco(o); tambor(o, RT, LT); bandera_rep(o, 1.9, 1.2)
    o.en("bobina", "hull"); bobina_m(o, (0, 0, 0), HB, RB, 2.1, .44, punta=.6, gajos=18); o.copias["bobina"] = [(mat(None, BOB), igual)]
    misil(o, 1.7, .15); SAL.colocar(o); lib = {"misil", "llama"}
    o.copias["tambor"] = [(mat(rot("z", g) @ rot("x", IT), (x, y, z)), lambda h, n=n: f"tambor_{n}") for n, (x, y, z, g) in TAM.items()]
    o.libres = set(lib); ARX.colocar(o); rd = random.Random(3)
    cielo(o, "cielo_a", PUNTA, [(7, 9, -9.6), (-8, 3, -9.8), (3, -4, 4.5), (-5, 6, 3.5)], 11); cielo(o, "cielo_b", PUNTA, [(-6, 11, -9.6), (9, 1, -9.8), (-4, -3, 4.8), (4, 7, 3)], 27)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["bandera"] = [(mat(None, (0, -22.0, 5.6)), igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
SALTA = {"attack": {"cielo_a": (50, 52, 54, 57, 88, 90), "cielo_b": (51, 53, 55, 58, 89, 91), **ARX.salta(20, 70)}, "idle": {"cielo_a": (100, 102), "cielo_b": (101,), "arco_a": (), "arco_b": ()}, "move": {k: () for k in ("cielo_a", "cielo_b", "arco_a", "arco_b")}}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -22.0, 5.6)), "cielo_a": ("hull", tuple(PUNTA)), "cielo_b": ("hull", tuple(PUNTA))}
    for n, (x, y, z, g) in TAM.items():
        H[f"tambor_{n}"] = ("hull", (x, y, z))
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); ARX.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), [], ["bandera"], peso=.9)
    if a == "move":                                               # carga la proa: el arado entra, levanta y vuelve
        p["hull"] = (rot("x", 1.6 * math.sin(2 * w)) @ rot("y", 1.2 * math.sin(2 * w + 1.1)), (0, 0, .22 * math.sin(2 * w + .6)))
    for n, (x, y, z, g) in TAM.items():                           # la hormigonera gira mientras tira
        R = rot("z", g) @ rot("x", IT); C = [it[4] + 3 for it in SAL.lista if it[0][0] == n]; k = 60. * sum(suave(f, c, c + 8) for c in C) + (360 - 60 * len(C)) * suave(f, max(C) + 9, 107) if a == "attack" else 0.
        p[f"tambor_{n}"] = (R @ rot("y", k) @ R.T, (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); SAL.pose(p, a, f)
    return p
