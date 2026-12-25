"""Montaña de la República Última, el Pararrayos: dos vagones de oruga unidos por el medio, como los que suben a los refugios de las Rocosas. Donde pasa uno pasa el otro. El de
adelante lleva a la milicia, el cabrestante y las sogas; el de atrás, un obús de montaña de 105 y el mástil con la bobina. Arriba de una cumbre, los rayos los pone el cielo."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .2, 6.0), 98), "arriba": ((-26, 34, 50), (0, -.4, 4.4), 92), "costado": ((62, 8, 10), (0, 0, 6.4), 100), "atras": ((34, -48, 25), (0, -.4, 6.0), 98)}
SITIO = {"F": (0, 6.4), "T": (0, -6.4)}
RP = .68
OR = Cadena([(-3.9, 1.95, .85), (4.0, 2.05, .8), (2.75, RP + .24, RP + .09), (-2.75, RP + .24, RP + .09)], n=34, ancho=1.75, ruedas=(2.75, .92, -.92, -2.75), R=RP, XO=2.75)
TR = Trenes(OR, SITIO, {"F": "hull", "T": "cola"})
_c = ((2.2, 2.7), (3.4, 2.8), (3.5, 3.4), (3.2, 6.9), (2.6, 7.3))
SEC = [(11.4, ((1.6, 2.7), (2.7, 2.8), (2.8, 3.1), (2.7, 4.0), (2.3, 4.3))), (9.0, ((2.0, 2.7), (3.2, 2.8), (3.3, 3.3), (3.15, 4.7), (2.6, 5.0))), (7.4, _c), (5.2, _c), (2.4, _c)]
NUDO, OBUS, CANA = (0, .3, 2.7), (0, -4.2, 4.0), (0, 0, 2.3)
MAST, FLAG = (0, -9.3, 3.9), (2.75, -10.4, 9.4)
HM, HB = 4.9, 2.7                                                      # alto del reticulado y de la bobina
ALZA, LC = 25., 7.4
CUP = (.95, 5.0, 7.45)


def casco(o):
    rd = random.Random(5); o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena", "arena", "arena"], "arena", e=.14, ch=.05, junta=.02); f = lambda i, j, k=.14: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    [pixeles(o, f(i, 3), n, rd, .2) for i, n in ((0, 2), (2, 3), (3, 4))]
    for y in (7.4, 5.2, 2.55):
        contrafuerte(o, y, ((3.35, 3.0), (3.86, 3.0), (3.52, 7.15), (3.0, 7.55), (2.5, 7.55)), .22)
    F = f(2, 3); F.ventana(0, .85, 1.4, .8, .16, "arena_o"); F = f(3, 3); tronera(F, 0, .8); F.manija(0, -.4, .5)
    F = f(0, 3); F.rejilla(.1, 0, 1.6, .8, 6, vert=True)
    o.losa([(9.9, 3.05), (11.0, 2.75), (11.0, 2.9), (9.9, 3.2)], 1.95, 3.65, "arena", ch=.03); o.caja((2.8, 6.3, 3.02), (1.7, 7.4, .14), "arena", b=.03); o.caja((2.8, 11.0, 2.5), (1.6, .07, .7), "goma"); o.caja((2.8, 2.6, 2.5), (1.6, .07, .7), "goma")
    farol(o, (2.05, 11.75, 3.7), .8)
    # sogas, piquetas y bolsas en el costado del techo
    rollo(o, (2.0, 3.6, 7.62), 1.5, .26, "y"); o.caja((3.75, 6.3, 3.35), (.5, 1.5, .5), "saco", b=.14); o.caja((3.75, 3.9, 3.35), (.5, 1.6, .5), "saco", b=.14)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (1.6, z0), (1.75, z0 + .3), (1.75, 2.9), (-1.75, 2.9), (-1.75, z0 + .3), (-1.6, z0), (0, z0))] for y, z0 in ((11.2, 2.3), (9.8, 1.35), (3.0, 1.35), (2.3, 1.7))], "arena_o")
    F = Cara.entre(o, (2.5, 11.4, 4.3), (-2.5, 11.4, 4.3), (-2.6, 9.0, 5.0), (2.6, 9.0, 5.0), .14); F.placa(0, 0, 3.0, 2.1, "arena_c", .08, .2); columna(o, F.q(0, 0, .1), .98)
    F = Cara.entre(o, (2.6, 9.0, 5.0), (-2.6, 9.0, 5.0), (-2.6, 7.4, 7.3), (2.6, 7.4, 7.3), .14)
    for u in (-1.25, 1.25):
        F.ventana(u, .1, 2.1, 1.5, .25, "arena_o"); [F.caja(u + d, .1, .1, 1.5, .1, "grafito", .14, .02) for d in (-.35, .35)]
    # frente: cabrestante con su cable y gancho de tres uñas
    F = Cara(o, (0, 11.55, 3.5), -X, Z); F.rejilla(0, .1, 2.4, 1.0, 6); o.caja((0, 11.9, 2.45), (4.6, .9, .7), "arena_o", b=.1); peligro(o, (0, 12.36, 2.45), -X, Z, 4.4, .4)
    o.cil((0, 12.3, 3.05), .4, 1.7, "acero", "x", 16); [o.torno((s * .9, 12.3, 3.05), [(.1, -.06), (.62, -.06), (.62, .06), (.1, .06)], "trigo", "x", 18, cerrado=True) for s in (1, -1)]; o.tubo([(.2, 12.7, 3.0), (.2, 13.0, 2.5), (.2, 12.95, 1.9)], .06, "acero", 5)
    for g in (0, 120, 240):
        d = V([math.cos(math.radians(g + 30)), math.sin(math.radians(g + 30)), 0]); o.tubo([V([.2, 12.95, 1.95]), V([.2, 12.95, 1.45]) + d * .2, V([.2, 12.95, 1.5]) + d * .5, V([.2, 12.95, 1.85]) + d * .55], .06, "acero", 5)
    # techo
    T = Cara(o, (0, 0, 7.46), X, Y); T.escotilla(-1.2, 5.9, .6, m="arena_o"); o.cil((CUP[0], CUP[1], 7.5), 1.2, .16, "arena_o", "z", 22, b=.03); o.caja((-1.0, 3.6, 7.75), (1.5, 1.4, .55), "caja_m", b=.06)
    for k in range(3):                                                 # escaleras de aluminio y esquíes
        o.tubo([(-2.35 + .22 * k, 2.3, 7.72), (-2.35 + .22 * k, 7.6, 7.72)], .05, "galva", 5)
    antena_l(o, (-2.5, 2.8, 7.3), 4.6)
    F = Cara(o, (0, 2.34, 5.2), X, Z); F.puerta(0, .1, 3.0, 2.9, "arena_o", 4)
    # el nudo: fuelle de goma y dos cilindros
    o.torno((0, 2.2, 2.9), [(1.0 + .16 * (i % 2), -.3 * i) for i in range(12)][::-1], "goma", "y", 18, tapas=False); o.caja((0, 2.2, 2.9), (2.6, .3, 1.9), "grafito", b=.08)
    for s in (1, -1):
        o.tubo([(s * 1.45, 2.3, 3.6), (s * 1.5, .5, 3.6)], .2, "arena_o", 8); o.tubo([(s * 1.5, .8, 3.6), (s * 1.45, -1.5, 3.6)], .11, "acero", 7)


def cola(o):
    """El vagón de atrás, mitad derecha."""
    rd = random.Random(11); o.en("cola_l", "cola")
    S = ((2.2, 2.7), (3.4, 2.8), (3.5, 3.2), (3.5, 3.7), (3.3, 3.9))
    pt = carroceria(o, [(-1.6, S), (-5.0, S), (-8.0, S), (-10.9, S)], ["arena_o", "arena", "arena", "arena"], "arena_o", e=.12, ch=.05, junta=.02)
    for i, (y0, y1) in enumerate(((-1.6, -4.5), (-4.6, -7.6), (-7.7, -10.8))):        # barandas rebatibles de hormigón
        P = [(3.35, y0, 3.8), (3.35, y1, 3.8), (3.75, y1, 4.95), (3.75, y0, 4.95)]; lamina(o, P, V([1, 0, -.3]), ("arena", "arena_c", "arena")[i], e=.18, ch=.05, dorso="arena_o"); F = Cara.entre(o, *[P[k] for k in (1, 0, 3, 2)], .18); pixeles(o, F, 4, rd, .18); [F.bisagra(u, -.5, .4) for u in (-.9, .9)]
    o.caja((2.8, -6.3, 3.02), (1.7, 8.6, .14), "arena", b=.03); o.caja((2.8, -10.8, 2.5), (1.6, .07, .7), "goma"); o.caja((3.2, -11.0, 3.4), (.5, .1, .26), "roja", b=.02)
    # condensadores junto al mástil y munición
    for y in (-7.3, -8.7):
        silo(o, (2.35, y, 3.95), .55, 1.9); aislador(o, (2.35, y, 6.05), .34, .15, 2)
    o.tubo([(2.35, -7.3, 6.35), (2.35, -8.7, 6.35), (1.2, MAST[1], 7.4), (.55, MAST[1], 8.9)], .055, "cobre", 5)
    for i in range(3):
        o.cil((2.45, -2.3 - .62 * i, 4.55), .24, 1.2, "bronce", "z", 10, b=.05); o.torno((2.45, -2.3 - .62 * i, 5.15), [(.24, 0), (.2, .3), (.02, .62)], "arena_o", "z", 10, tapas=False)
    o.caja((2.45, -2.92, 4.2), (.8, 2.1, .5), "madera", b=.04)
    # riendas del mástil
    a, b = V([3.2, -10.6, 4.0]), V([.5, MAST[1], 3.9 + HM - .3]); o.tubo([a, b], .035, "acero", 4); aislador(o, tuple(a + (b - a) * .45), .5, .15, 3, b - a); a = V([3.2, -7.9, 5.0]); o.tubo([a, b], .035, "acero", 4)


def cola_c(o):
    o.en("cola_c", "cola")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (1.6, z0), (1.75, z0 + .3), (1.75, 2.9), (-1.75, 2.9), (-1.75, z0 + .3), (-1.6, z0), (0, z0))] for y, z0 in ((-1.7, 1.7), (-2.4, 1.35), (-9.8, 1.35), (-10.8, 2.0))], "arena_o"); o.caja((0, -1.55, 2.9), (2.6, .3, 1.9), "grafito", b=.08)
    o.cil((0, OBUS[1], 3.98), 1.7, .22, "arena_o", "z", 26, b=.04)
    F = Cara(o, (0, -11.0, 3.4), X, Z); F.panel(0, 0, 4.2, .9, "arena_c", .12); rotulo(o, F.q(0, 0, .15), "MN 12", .5); ancla_remolque(o, (0, -11.1, 2.4), .9)
    # mástil reticulado
    x, y, z = MAST; o.cil((0, y, z + .1), 1.15, .3, "arena_c", "z", 18, b=.05); n = 5; e = lambda k: .85 - .4 * k / n
    for sx, sy in ((1, 1), (1, -1), (-1, -1), (-1, 1)):
        o.tubo([(sx * e(0), y + sy * e(0), z + .1), (sx * e(n), y + sy * e(n), z + HM)], .1, "galva", 6)
    Q = [(1, 1), (1, -1), (-1, -1), (-1, 1)]
    for k in range(n):
        z0, z1 = (z + .1 + (HM - .1) * j / n for j in (k, k + 1))
        for i in range(4):
            a, b = Q[i], Q[(i + 1) % 4]; c, d = (a, b) if (k + i) % 2 else (b, a); o.tubo([(c[0] * e(k), y + c[1] * e(k), z0), (d[0] * e(k + 1), y + d[1] * e(k + 1), z1)], .055, "galva", 4); o.tubo([(a[0] * e(k + 1), y + a[1] * e(k + 1), z1), (b[0] * e(k + 1), y + b[1] * e(k + 1), z1)], .055, "galva", 4)
    o.caja((0, y, z + HM + .06), (1.5, 1.5, .16), "arena_o", b=.04)
    for i in range(6):
        o.torno((0, y, z + 1.0 + .5 * i), [(.12, 0), (.3, .1), (.27, .2), (.12, .32)], "loza", "z", 10)
    o.cil((0, y, z + HM / 2), .1, HM, "cobre", "z", 7)
    bobina(o, (0, y, z + HM + .12), HB, .5, toro=2.1, r=.3, punta=2.3)
    o.cil((FLAG[0], FLAG[1], 6.7), .06, 5.4, "acero", "z", 7); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.1, 0), (.14, .14), (.02, .42)], "trigo", "z", 7)


def armas(o):
    # obús de 105 sobre pivote, con su escudo
    o.en("obus", "obus"); o.cil((0, 0, .3), 1.45, .3, "grafito", "z", 24, b=.05)
    for s in (1, -1):
        o.losa([(-1.1, .4), (1.0, .4), (.5, 2.6), (-.4, 2.6)], *((.62, .86) if s > 0 else (-.86, -.62)), "arena_o", ch=.04); o.cil((s * .92, 0, CANA[2]), .3, .16, "trigo", "x", 12, b=.03)
        lamina(o, [(s * .55, 1.25, .6), (s * 2.0, .8, .6), (s * 2.0, .7, 2.9), (s * 1.6, .7, 3.5), (s * .55, 1.0, 3.5)], V([s * .3, 1, .1]), "arena", e=.16, ch=.04, dorso="arena_o"); F = Cara(o, (s * 1.3, 1.22, 2.0), rot("z", -s * 17) @ (-X), Z); F.w, F.h = 1.3, 2.2; pixeles(o, F, 3, random.Random(3 + s), .16)
    o.caja((1.35, -.7, 1.0), (.7, .7, .2), "cuero", b=.05); o.caja((1.35, -1.1, 1.4), (.7, .14, .8), "cuero", b=.05); visor(o, (-1.35, -.1, 2.3), .6)
    o.en("cana", "cana"); o.caja((0, -.7, 0), (.95, 2.0, .95), "arena_o", b=.1); o.cil((0, -1.75, 0), .42, .3, "acero", "y", 14, b=.05); o.caja((0, 1.0, -.42), (.7, 3.8, .3), "arena", b=.06); o.cil((0, 1.6, .5), .2, 3.0, "arena_o", "y", 12, b=.04); o.cil((0, 1.7, -.7), .16, 2.8, "acero", "y", 10)
    o.torno((0, 0, 0), [(.42, .2), (.42, 1.4), (.33, 1.6), (.28, LC - .8)], "tubo", "y", 16, tapas=False); [o.torno((0, y, 0), [(.3, 0), (.4, .01), (.4, .16), (.3, .17)], "canto", "y", 16, tapas=False) for y in (3.0, 4.6)]
    o.torno((0, LC - .9, 0), [(.28, 0), (.46, .05), (.46, .28), (.32, .32), (.32, .44), (.46, .48), (.46, .72), (.32, .8), (.19, .8), (.19, .3)], "tubo", "y", 16, tapas=False)
    # cúpula de silo con ametralladora
    o.en("cupula", "cupula"); o.torno((0, 0, 0), ondas(.98, .06, .55, 2, .05), "galva", "z", 22, tapas=False); o.torno((0, 0, 0), [(1.02, .55), (1.05, .57), (1.05, .75), (.7, 1.0), (.01, 1.12)], "arena", "z", 20, tapas=False)
    o.mover(mat(None, (0, .9, .5))); pesada(o, "cupula", "cupula", L=2.8, r=.09, caja=0); o.volver()


ZT = HM + .12 + HB + .27
RAYOS = {"chispa_a": 5, "chispa_b": 23}
CIELO = {"cielo_a": 7, "cielo_b": 15}


def construir():
    o = Obra(); casco(o); medio(o); cola(o); cola_c(o); armas(o); TR.modelar(o)
    m = V(MAST) + Z * ZT
    for h, k in RAYOS.items():
        rayo(o, h, h, corona(1.1, 2.4, 5, k, .5), k, .065); o.copias[h] = [(mat(None, m), igual)]
    for h, k in CIELO.items():
        s = 1 if k < 10 else -1; rayo(o, h, h, [((0, 0, 0), (s * 1.6, 1.2, 5.5)), ((0, 0, 0), (-s * 3.4, 3.6, 2.2)), ((0, 0, 0), (s * 3.8, -2.0, 1.4))], k, .085, 3); o.copias[h] = [(mat(None, m + Z * 2.8), igual)]
    panio(o, "bandera", "bandera", 2.8, 1.8, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, .8, disc=False)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["casco"] = o.copias["cola_l"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = o.copias["cola_c"] = [(np.eye(4), igual)]
    o.copias["obus"] = [(mat(None, OBUS), igual)]; o.copias["cana"] = [(mat(rot("x", ALZA), V(OBUS) + V(CANA)), igual)]; o.copias["cupula"] = [(mat(None, CUP), igual)]
    o.libres = {*RAYOS, *CIELO}
    return o


ESCAPES = ()
TIROS, RAF = (16, 48), (4, 7, 10, 28, 31, 34, 60, 63)
DISPAROS = tuple(sorted([(c, "muzzle_obus") for c in TIROS] + [(c, "boca_cupula") for c in RAF]))
SALTA = {"attack": {"chispa_a": (22, 24, 54), "chispa_b": (23, 25, 55), "cielo_a": (38, 40, 42), "cielo_b": (39, 41, 43)}, "idle": {"chispa_a": (60, 62), "chispa_b": (61,), "cielo_a": (), "cielo_b": ()}, "move": {k: () for k in (*RAYOS, *CIELO)}}


def huesos():
    c = V(OBUS) + V(CANA); m = V(MAST) + Z * ZT; H = {"hull": (None, (0, 6.4, 3)), "cola": (None, NUDO), "obus": ("cola", OBUS), "cana": ("obus", tuple(c)), "muzzle_obus": ("cana", tuple(c + rot("x", ALZA) @ V([0, LC, 0]))), "cupula": ("hull", CUP), "boca_cupula": ("cupula", tuple(V(CUP) + V([0, 4.0, .5]))), "bandera": ("cola", FLAG)}
    for h in RAYOS:
        H[h] = ("cola", tuple(m))
    for h in CIELO:
        H[h] = ("cola", tuple(m + Z * 2.8))
    TR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.); s = math.sin
    p["cola"] = (rot("x", .9 * s(w - 1.9)) @ rot("y", .6 * s(w - .6)) if a == "move" else I3, (0, 0, .04 * s(2 * w - 1.5) if a == "move" else 0))
    p["obus"] = (rot("z", 7 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["cana"] = (I3, (0, 0, 0)); p["cupula"] = (rot("z", 40 * s(w + .8) - 40 * s(.8)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        r = -1.25 * max(golpe(f, c, 1.3, 12) for c in TIROS); g = max(golpe(f, c, 1.3, 8) for c in TIROS); p["cana"] = (I3, tuple(rot("x", ALZA) @ V([0, r, 0]))); p["cola"] = (rot("x", -.8 * g), (0, -.1 * g, 0)); p["hull"] = (rot("x", .3 * g), (0, 0, 0))
        G = rot("z", 24 * suave(f, 0, 6) - 44 * suave(f, 16, 27) + 20 * suave(f, 62, 71)); p["cupula"] = (G, tuple(G @ V([0, rafaga(f, RAF, .08), 0])))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); TR.pose(p, a, t)
    return p
