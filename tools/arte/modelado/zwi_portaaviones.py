"""Portaaviones del Indostán, el Baori: un petrolero gigante que ya estaba varado en Alang para desguace. Le cortaron la cubierta a popa y en vez de un ascensor le hicieron un pozo
escalonado como el de Chand Baori: cuatro gradas alrededor de una plataforma, y en cada grada, los drones listos. Salen todos juntos, para arriba. Adelante queda la pista, con catapulta.
No lleva aviones tripulados: lleva drones de ala en rombo con dos ventiladores, que en los muelles llaman patang (barrilete)."""
from zwi_mar import *

N = Casco([(36.5, .2, .8, 3.2, 1.8, 7.2), (33, 2.4, 3.4, 3.2, 4.0, 6.6), (26, 5.0, 5.8, 3.0, 6.0, 5.8), (16, 6.2, 6.8, 2.9, 6.8, 5.4), (-10, 6.4, 7.0, 2.9, 7.0, 5.4), (-28, 6.2, 6.8, 2.9, 6.8, 5.4), (-36, 5.2, 6.0, 2.9, 6.0, 5.4)], 3.0, 44, lanza=2.6, tramo=9)
ZB, ZD = 9.4, 10.0
W, WP, L0, L1 = 7.6, 10.0, 37.5, -37.0
XP = -2.8                                                                     # eje de la pista
PC, PX, PY = (-.4, -22.6), 6.9, 9.6                                               # pozo: centro y medias medidas en la boca
G = 4; DG = 1.05; HG = 1.0                                                      # gradas, huella y alzada
ZF = ZD - G * HG                                                               # fondo del pozo
XI, I0, I1 = 12.2, 6.6, -10.4                                                    # plataforma de la isla
XS = 9.9
BAT = Bateria("chica", "chica", "chica_canon", [("A", 9.4, 24.0, 8.7, -58, 1.15), ("B", -9.6, 24.6, 8.7, 62, 1.15), ("C", 9.0, -30.0, 8.7, -125, 1.15), ("D", -11.0, -20.0, 8.7, 118, 1.15)], KOR["eje"], KOR["boca"], amp=30)
RAD = (XS, -6.6, ZD + 8.7)
FLAG = (6.6, -36.6, ZD)
SALEN = {"P": (XP, 8.4, 6), "Q": (XP, 2.0, 40)}                                     # catapulta: (x, y, cuadro)
SUBEN = {"A": (0, 1, 10), "B": (1, 2, 18), "C": (2, 1, 26), "D": (3, 2, 34), "E": (0, 3, 46), "F": (2, 3, 58)}   # drones del pozo: (lado, puesto, cuadro)


def casco(o):
    modelar(o, N); chapas(o, N, 25.0, -35.0, 1.06, 1.72, 9, ("arena",) * 8 + ("rosa2", "remiendo", "hollin", "casco"), liso=((-22.0, -34.0),)); chapas(o, N, 24.0, -35.0, .3, .94, 4, ("casco2", "casco") * 3 + ("hollin", "remiendo", "casco"), .1, 3.6); [ancla(o, N, y, .85) for y in (32.0,)]; cinta(o, N, 34.0, -35.6, 1.0, .1)
    insignia(o, N, 32.0, 1.42, 0.68)
    # galería: la arquería de los dos costados, que es la ventilación del hangar
    n = 13; ys = np.linspace(20.0, -34.0, n + 1); x = 7.05; paso = (ys[0] - ys[1])
    o.malla([(x - .5, ys[0], 5.3), (x - .5, ys[-1], 5.3), (x - .5, ys[-1], ZB), (x - .5, ys[0], ZB)], [(0, 1, 2, 3)[::-1]], "hueco")
    for i, y in enumerate(ys):
        o.caja((x - .1, y, (5.3 + ZB) / 2), (.7, .7, ZB - 5.3), "arena", b=.05); o.caja((x + .05, y, 5.6), (.8, .9, .5), "arena_c", b=.05); o.caja((x + .1, y, ZB - .5), (.9, .95, .3), "arena_c", b=.05); o.loft([[V([x + .2, y + d, ZB - .6]), V([x + .2, y + d, ZB]), V([W + .0, y + d, ZB])] for d in (.22, -.22)][::-1], "arena_o")
    for a, b in zip(ys, ys[1:]):                                              # arco de lóbulos recortado en chapa, y baranda calada
        F = Cara(o, (x, (a + b) / 2, 5.4), Y, Z); w, h = paso - .7, ZB - 5.4; C = [(p[0], p[1]) for p in cuspide(w, h * .9, 4, .42)]; T = C[3:-1]; m = len(T); A = [*C[2:-1], C[-1]]; A = sorted(A, key=lambda p: -p[0]); U = [(p[0], h) for p in A]; k = len(A); o.malla([F(*p, .06) for p in A] + [F(*p, .06) for p in U], [(i + 1, i, k + i, k + i + 1)[::-1] for i in range(k - 1)], "arena"); o.tubo([F(*p, .08) for p in A], .05, "arena_c", 4)
        o.caja((x, (a + b) / 2, 5.75), (.1, w, .7), "arena_o"); F.franja(0, .62, w, .05, "arena_c", .06)


def cubierta(o):
    """Cubierta de vuelo con el hueco del pozo: se arma con cinco paños."""
    o.en("puente", "hull"); x0, x1, y0, y1 = PC[0] - PX, PC[0] + PX, PC[1] - PY, PC[1] + PY
    def panio_(P, bordes):
        P = [tuple(p) for p in P]; n = len(P); A = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])); assert A > 0
        o.malla([(*p, ZD) for p in P], [tuple(range(n))], "vuelo"); o.malla([(*p, ZB) for p in P], [tuple(range(n))[::-1]], "arena_o")
        for i in bordes:
            a, b = P[i], P[(i + 1) % n]; o.malla([(*a, ZB), (*b, ZB), (*b, ZD), (*a, ZD)], [(0, 1, 2, 3)], "arena_o"); o.tubo([(*a, ZD - .04), (*b, ZD - .04)], .09, "arena_c", 4)
    panio_([(-WP, y1), (-W + 0., y1), (W, y1), (W, 27.0), (4.6, L0), (-4.6, L0), (-W, 27.0), (-WP, 18.0)], (2, 3, 4, 5, 6, 7))
    panio_([(-WP, -15.0), (x0, -15.0), (x0, y1), (-WP, y1)], (3,)); panio_([(-W, y0), (x0, y0), (x0, -15.0), (-WP, -15.0)], (3,)); panio_([(x1, y0), (W, y0), (W, y1), (x1, y1)], (1,)); panio_([(-W, y0), (-6.4, L1), (6.4, L1), (W, y0)], (0, 1, 2))
    # ménsulas de babor y de la isla
    for y in np.linspace(-13.5, 16.5, 9):
        o.loft([[V([a, yy, z]) for a, z in ((-6.9, ZB), (-WP + .3, ZB), (-7.3, 6.4), (-6.9, 6.4))] for yy in (y + .2, y - .2)], "arena_o")
    for y in np.linspace(I1 + 1.2, I0 - 1.2, 6):
        o.loft([[V([a, yy, z]) for a, z in ((6.9, 5.8), (7.4, 5.8), (XI - .5, ZB), (6.9, ZB))] for yy in (y + .22, y - .22)], "arena_o")
    e = Bloque(o, [(W, I1), (XI - 1.6, I1), (XI, I1 + 2), (XI, I0 - 2), (XI - 1.6, I0), (W, I0)], ZB, ZD, 0., "arena_o", "vuelo"); o.malla([(x, y, ZB) for x, y in ((W, I0), (XI - 1.6, I0), (XI, I0 - 2), (XI, I1 + 2), (XI - 1.6, I1), (W, I1))], [(0, 1, 2, 3, 4, 5)], "arena_o"); cornisa(e, .07, "arena_c")
    # proa: cuadernas bajo la cubierta y cara cerrada
    o.loft([[V([-w, y, z]), V([w, y, z]), V([w * 1.1, y, ZB]), V([-w * 1.1, y, ZB])] for y, w, z in ((36.4, 2.0, 7.4), (30.0, 4.6, 6.0), (21.0, 6.4, 5.4))], "arena"); rueda_p(o, Cara(o, (0, 36.42, 8.4), -X, Z).q(0, 0, .03), .7)
    for s in (1, -1):
        for y in (24.0, 28.0, 32.0):
            w = np.interp(y, [27, L0], [W, 4.6]); o.tubo([(s * np.interp(y, [21, 30, 36.4], [6.6, 4.8, 2.1]), y, 6.8), (s * (w - .5), y, ZB)], .18, "arena_o", 6)
    # pintura de la pista
    z = ZD + .012
    for s in (1, -1):
        raya(o, XP + s * 1.9, 11.6, z, .16, 48.0, "cal_p")
    for k in range(10):
        raya(o, XP, 33.5 - 4.4 * k, z + .004, .2, 2.2, "azafran_p")
    for x, y, a, b_, m in ((3.4, 22.4, 4.4, 3.4, "cubierta"), (4.4, 12.0, 4.0, 5.0, "arena_o"), (-7.2, 3.0, 3.6, 6.0, "cubierta"), (-6.6, 14.0, 3.0, 4.0, "hollin"), (2.2, 2.4, 3.4, 4.2, "cubierta"), (-3.0, -7.0, 4.6, 3.2, "arena_o")):
        raya(o, x, y, z - .006, a, b_, m)
    peligro(o, (XP, L0 - .5, ZD), X, Y, 3.6, .5); q = lambda u, v, k=0.: V([1.6 + u, 27.4 + v, z + .006 + k]); disco(o, q, 2.7, "cal_p", 0, 30); disco(o, q, 2.56, "vuelo", .004, 30); rueda_p(o, lambda a, b, k=0.: q(a, b, .008 + k), 1.7)
    F = Cara(o, (4.2, 15.6, ZD), X, Y); hindi(o, F.q(0, 1.4, .02), "18", 2.2, "cal_p", "negro_p")
    o.caja((XP, 17.0, ZD + .02), (.3, 30.0, .05), "grafito")                       # riel de la catapulta
    F = Cara(o, (XP, -1.4, ZD + .5), X, V([0, -.7, .8])); F.placa(0, 0, 4.0, 1.3, "remiendo", .1, .1)


def pozo(o):
    """El baori: gradas con escalinatas en rombo y, abajo, la plataforma del ascensor pintada de verde agua."""
    o.en("puente", "hull"); cx, cy = PC; peligro_ = []
    for k in range(G):
        a, b, z1, z0 = PX - DG * k, PY - DG * k, ZD - HG * k, ZD - HG * (k + 1); P = [(cx + a, cy - b), (cx + a, cy + b), (cx - a, cy + b), (cx - a, cy - b)]; a2, b2 = a - DG, b - DG; Q = [(cx + a2, cy - b2), (cx + a2, cy + b2), (cx - a2, cy + b2), (cx - a2, cy - b2)]
        for i in range(4):
            p, q = V(P[i]), V(P[(i + 1) % 4]); o.malla([(*p, z0), (*q, z0), (*q, z1), (*p, z1)], [(3, 2, 1, 0)], "piedra")   # alzada: mira hacia adentro
            r, s = V(Q[i]), V(Q[(i + 1) % 4]); o.malla([(*p, z0), (*q, z0), (*s, z0), (*r, z0)], [(0, 1, 2, 3)], "piedra")
            o.tubo([(*r, z0), (*s, z0)], .05, "cal_p", 4)
            # escalinatas dobles: dos triángulos que suben a un descanso
            L = np.linalg.norm(q - p); d = (q - p) / L; nn = V([-d[1], d[0]]); m = max(2, int((L - 1.4) / 2.5)); paso = (L - 1.2) / m
            for j in range(m):
                c = p + d * (.6 + paso * (j + .5)); f = lambda u, e, z: V([*(c + d * u + nn * e), z])
                for l in (1, -1):
                    for h in range(3):
                        u = l * (paso * .42 - paso * .13 * h); w = paso * .13; zz = z0 + HG * (h + 1) / 4; o.malla([f(u - w / 2, .02, z0), f(u + w / 2, .02, z0), f(u + w / 2, .02, zz), f(u - w / 2, .02, zz), f(u - w / 2, .3, z0), f(u + w / 2, .3, z0), f(u + w / 2, .3, zz), f(u - w / 2, .3, zz)], [(7, 6, 5, 4), (2, 6, 7, 3), (3, 7, 4, 0), (6, 2, 1, 5)], "piedra")
                F = Cara(o, tuple(f(0, .02, z0 + HG * .06)), V([*-d, 0]), Z); arco_p(F, 0, 0, paso * .3, HG * .84, "hollin", .01, "arena_c", .04)
    a, b = PX - DG * G, PY - DG * G; o.caja((cx, cy, ZF + .05), (2 * a, 2 * b, .1), "cubierta"); q = piso_q(cx, cy, ZF + .09); disco(o, q, 1.9, "cal_p", 0, 26); disco(o, q, 1.8, "vuelo", .004, 26); rueda_p(o, lambda x, y, k=0.: q(x, y, .008 + k), 1.2)
    # brocal: cordón de cal y cuatro pilares con luces
    P = [(cx + PX, cy - PY), (cx + PX, cy + PY), (cx - PX, cy + PY), (cx - PX, cy - PY)]; o.tubo([(*p, ZD + .06) for p in [*P, P[0]]], .13, "arena_c", 5)
    for s in (1, -1):
        raya(o, cx, cy + s * (PY + .45), ZD + .02, 2 * PX, .4, "azafran_p")


def lugar(l, j, k):
    """Puesto j de la grada k, lado l: punto y giro (la trompa mira al centro)."""
    cx, cy = PC; a, b = PX - DG * (k + .5), PY - DG * (k + .5); n = (5, 3)[l % 2] if False else ((4, 3)[l % 2]); L = (b, a)[l % 2]; t = (-1 + 2 * (j + .5) / n) * (L - 1.0); z = ZD - HG * (k + 1)
    return {0: (cx + a, cy + t, z, 90), 1: (cx + t, cy + b, z, 180), 2: (cx - a, cy + t, z, -90), 3: (cx + t, cy - b, z, 0)}[l]


def patang(o, juego, e=1., m="amarillo", m2="escama", tren=True):
    """Barrilete de pelea: rombo de vela dura, espinazo, arco y colita de flecos; dos ventiladores para subir derecho y un motor atrás. Nariz +Y, origen en el piso."""
    o.en(juego, "hull"); z = .42; P = V([(0, 1.5, z), (-1.35, .1, z + .1), (0, -1.25, z), (1.35, .1, z + .1)]); c = V([0, .1, z + .26]); d = V([0, .1, z - .12]); o.malla([*P, c, d], [(0, 1, 4), (3, 0, 4)], m); o.malla([*P, c, d], [(1, 2, 4), (2, 3, 4)], m2); o.malla([*P, c, d], [(1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], "arena_o")
    o.tubo([(0, 1.62, z), (0, .1, z + .3), (0, -1.3, z + .02)], .03, "hollin", 5); o.tubo([P[1], (0, .5, z + .24), P[3]], .022, "hollin", 4)
    for s in (1, -1):
        o.torno((s * .62, .06, z + .12), [(.3, -.06), (.36, -.03), (.36, .1), (.3, .12)], "arena_o", "z", 14, tapas=False); o.cil((s * .62, .06, z + .13), .3, .03, "hueco", "z", 12); [o.caja((s * .62, .06, z + .17), (.56, .07, .03), "acero", r=rot("z", g)) for g in (20, 80, 140)]
    o.losa([(-.75, z + .1), (-1.15, z + .75), (-1.45, z + .75), (-1.3, z)], -.03, .03, m2, ch=.01); o.cil((0, -1.2, z + .02), .12, .3, "hollin", "y", 8); o.caja((0, .95, z + .08), (.2, .34, .14), "lente", b=.03)
    for x, y in ((0, 1.0), (.55, -.5), (-.55, -.5)):
        o.tubo([(x, y, .02), (x * .8, y, z + .02)], .03, "acero", 4)


def isla(o):
    o.en("puente", "hull"); c = V([XS, -1.4]); L = lambda P: sim(P) + c
    a = palacio(o, L([(1.4, 7.2), (2.0, 6.4), (2.0, -7.4), (1.4, -8.2)]), ZD, ZD + 2.1, .02, arcos=1.3); b = palacio(o, L([(1.3, 6.4), (1.8, 5.6), (1.8, -4.4), (1.3, -5.2)]), ZD + 2.1, ZD + 4.0, .02, arcos=1.3)
    d = palacio(o, L([(1.2, 6.6), (2.1, 5.4), (2.1, 1.0), (1.4, .2)]), ZD + 4.0, ZD + 5.5, -.03, paredes=(2, 3, 4)); ventanal(d, (0, 1, 5, 6, 7), .56, .6); e = palacio(o, L([(1.0, 5.2), (1.5, 4.6), (1.5, 1.6), (1.0, 1.0)]), ZD + 5.5, ZD + 7.0, .03, arcos=1.3, alero=.28)
    chhatri(o, (XS, 1.6, ZD + 7.0), 1.15, 1.5); F = Cara(o, (XS - 1.86, -2.6, ZD + 3.0), -Y, Z); [jharokha(F, u, 0, 1.2, 1.35, .5) for u in (-1.6, 0., 1.6)]; F = Cara(o, (XS + 1.86, -2.6, ZD + 3.0), Y, Z); [jharokha(F, u, 0, 1.2, 1.35, .5) for u in (-1.6, 0., 1.6)]
    m = Bloque(o, L([(.7, -4.4), (1.0, -4.8), (1.0, -5.8), (.7, -6.2)]), ZD + 2.1, RAD[2] - .1, .04, "arena_o"); o.cil((XS, RAD[1], RAD[2] - .02), .6, .24, "grafito", "z", 14)
    for s in (1, -1):
        chhatri(o, (XS + s * 1.05, -8.4, ZD + 2.1), .62, 1.2, 6, radar=False); palo(o, XS + s * 1.2, .4, ZD + 5.5, 4.2, .06)
    q = Bloque(o, L([(.7, -1.8), (1.0, -2.2), (1.0, -3.2), (.7, -3.6)]), ZD + 4.0, ZD + 6.6, .05, "ladrillo", "hollin"); cornisa(q, .06, "arena_c"); farola(o, (XS - 1.6, 5.6, ZD + 5.8), .3)


def bandas(o):
    o.en("puente", "hull"); nombre(o, N, -29.0, 1.42, "baori", 1.7, g=.16); nombre(o, N, 15.8, 1.42, "18", 1.5, g=.16)
    F = Cara(o, (0, -36.14, 4.2), X, Z); hindi(o, F.q(0, 0, .06), "baori", 1.5, "cal_p", "rubia_p"); [de.placa(0, 0, 5.4, 2.0, "hueco", .03, .3) for de in (Cara(o, (0, -36.05, 7.4), X, Z),)]; o.loft([[V([-5.6, y, 5.3]), V([5.6, y, 5.3]), V([5.9, y, ZB]), V([-5.9, y, ZB])] for y in (-33.6, -36.0)], "arena")
    for n, x, y, z, g, s in BAT.lista:
        l = 1 if x > 0 else -1; o.cil((x, y, z - .2), 1.1, .4, "arena_o", "z", 14); o.caja((x - l * 1.2, y, z - .15), (1.8, 1.6, .24), "arena_o"); o.tubo([(x - l * .4, y, z - .4), (x - l * 2.8, y, z - 2.8)], .22, "arena_o", 6)
    asta(o, FLAG, 3.2)


def construir():
    o = Obra(); casco(o); cubierta(o); pozo(o); isla(o); bandas(o); patang(o, "pa", 1., "arena_c", "arena_o"); patang(o, "pb", 1., "violeta", "casco2"); patang(o, "grande", 1., "arena_c", "remiendo"); kortik(o); radar_v(o, w=3.6, h=1.6); bandera_mar(o, 2.8, 1.75); I = np.eye(4)
    o.copias |= {"casco": [(I, igual), (ESX, igual)], "radar": [(mat(None, RAD), igual)], "bandera": [(mat(None, V(FLAG) + Z * 3.2), igual)]}; vivos = {(l, 1, j): n for n, (l, j, _) in SUBEN.items() if j < (4, 3)[l % 2]}; J = {"pa": [], "pb": []}
    for k in range(G - 1):
        for l in range(4):
            for j in range((4, 3)[l % 2]):
                x, y, z, g = lugar(l, j, k); n = next((n for n, (a, b, _) in SUBEN.items() if (a, b % (4, 3)[a % 2], ord(n) % 3) == (l, j, k)), None); J["pa" if (j + k + l) % 2 else "pb"].append((mat(rot("z", g) * (.8 - .06 * k), (x, y, z)), igual if n is None else (lambda h, n=n: f"sube_{n}")))
    o.copias |= J; E = 1.25; o.copias["grande"] = [(mat(rot("z", g) * E, (x, y, ZD + .02)), igual) for x, y, g in [(5.4, 21.6 - 3.5 * k, 60) for k in range(5)] + [(-7.6, 15.0 - 3.6 * k, -60) for k in range(6)] + [(4.8, 2.6, 60), (4.8, -1.0, 60), (4.8, -4.6, 60)]] + [(mat(I3 * E, (x, y, ZD + .02)), lambda h, n=n: f"vuelo_{n}") for n, (x, y, _) in SALEN.items()]
    BAT.colocar(o); return o


def _pos(n):
    l, j, _ = SUBEN[n]; return lugar(l, j % (4, 3)[l % 2], ord(n) % 3)


ESCAPES = ()
DISPAROS = tuple(sorted([(c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items()]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (FLAG[0], FLAG[1], FLAG[2] + 3.2)), "radar": ("hull", RAD)}
    for n in SUBEN:
        H[f"sube_{n}"] = ("hull", _pos(n)[:3])
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.8, ZD + .6))
    BAT.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.26); at = a == "attack"
    for n, (x, y0, f0) in SALEN.items():                                         # catapulta y trepada
        u = f - f0; q = (I3, (0, 0, 0), 1.)
        if at and u >= 0:
            if u < 34:
                d = .14 * u * u if u < 14 else 27.4 + 3.6 * (u - 14); q = (rot("x", 14 * min(1, max(0, (d + y0 - 34) / 8))), (0, d, .3 * max(0, y0 + d - L0)), 1. if u < 32 else .02)
            else:
                q = (I3, (0, 0, 0), .02 if u < 42 else min(1., (u - 41) / 8))
        p[f"vuelo_{n}"] = q
    for n, (_, _, f0) in SUBEN.items():                                           # suben derecho y salen en abanico
        u = f - f0; x, y, z, g = _pos(n); q = (I3, (0, 0, 0), 1.)
        if at and u >= 0:
            if u < 40:
                h = .03 * u ** 2 if u < 16 else 7.7 + .55 * (u - 16); d = 0 if u < 16 else .09 * (u - 16) ** 2; k = (ord(n) - 67.5) * 9; dr = rot("z", k) @ V([0, d, 0]); q = (rot("z", (-g + k) * suave(u, 6, 20)) @ I3, (dr[0], dr[1], h + 0.), 1. if u < 38 else .02)
            else:
                q = (I3, (0, 0, 0), .02 if u < 46 else min(1., (u - 45) / 8))
            if f > 100:
                q = (I3, (0, 0, 0), 1. if u >= 46 else q[2]) if u >= 46 else q
        p[f"sube_{n}"] = q
    return p
