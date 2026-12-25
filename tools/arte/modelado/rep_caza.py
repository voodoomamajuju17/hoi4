"""El Gorgojo, caza de la República Última. El gorgojo es el bicho que vive adentro del silo, y ahí se guarda: parado sobre la cola, uno por pueblo, sin pista ni hangar. El ala es
un aro cerrado de chapa acanalada; por el medio pasa el fuselaje con el bobinado de cobre. O sea que el avión entero es una bobina de Tesla: el labio del aro junta la carga y la
trompa la suelta. Despega derecho para arriba, da una vuelta al pueblo y vuelve a su silo."""
from rep_aire import *

VISTAS = {"tres_cuartos": ((-24, 33, 13), (0, .5, 0), 74), "arriba": ((-12, 20, 40), (0, 0, 0), 74), "costado": ((46, 5, 6), (0, 0, 0), 84), "atras": ((22, -32, 14), (0, 0, 0), 74), "cerca": ((-12, 40, 9), (0, 0, 0), 84)}
F = [(10.4, .3, -.34, .26, 1), (9.7, .58, -.66, .52, 1), (8.4, .95, -1.02, .92, .95), (6.6, 1.26, -1.3, 1.36, .9), (4.4, 1.46, -1.48, 1.62, .88), (2.0, 1.5, -1.5, 1.6, .9), (-1.6, 1.44, -1.44, 1.46, .95), (-5.0, 1.3, -1.3, 1.3, 1), (-8.4, 1.06, -1.06, 1.06, 1)]
RA, YA, CA = 4.55, -1.2, 6.6                                             # el aro: radio, borde de ataque y cuerda
PERF = [(.0, 0.), (.2, -.22), (.32, -.7), (.36, -1.5), (.3, -3.2), (.14, -5.2), (.03, -6.6)]    # medio espesor hacia afuera
DENT = [(.0, 0.), (-.16, -.2), (-.26, -.7), (-.26, -1.6), (-.16, -3.4), (-.06, -5.2), (.0, -6.6)]
CANARD = [(1.1, 7.2, 5.3, .1, .3), (2.6, 6.5, 5.1, .1, .2), (4.3, 5.7, 4.9, .1, .08)]
PATA = [(1.2, -3.6, -8.4, 0, .5), (4.3, -4.6, -8.9, 0, .4), (5.4, -6.2, -9.3, 0, .34), (6.3, -7.7, -9.6, 0, .2)]
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * 5.5 * math.cos(math.radians(g)), -3.6, 5.5 * math.sin(math.radians(g))), 0, 0, c, None, "x", 0) for g, n, s, c in ((14, "A", 1, 30), (14, "A", -1, 36), (-14, "B", 1, 56), (-14, "B", -1, 62))],
            rumbo_final=2., vuelo=28, v0=.7, v1=3.8, fijo=True, giro=(4, 16), adentro=.8 * 3.6)
PUNTA = (0, 14.6, -.55)


def radio(y, P=PERF):
    return RA + float(np.interp(YA - y, [-p[1] for p in P], [p[0] for p in P]))


def en_aro(t0, y0):
    """Coordenadas sobre el aro, por afuera, legibles desde arriba con la proa al norte: u a la derecha, v a proa."""
    def q(u, v, g=0.):
        t = math.radians(t0) - u / RA; r = radio(y0 + v) + .045 + g; return V([r * math.cos(t), y0 + v, r * math.sin(t)])
    return q


def celula(o):
    rd = random.Random(4); o.en("casco", "hull"); fuselaje(o, F, "casco", "panza", 12, 4)
    for y in (8.6, 6.0, 3.0):
        faja(o, F, y + .03, y - .03, "negro", -90, 90, .012, 1, 14)
    faja(o, F, 9.3, 8.95, "trigo", -90, 90, .03, 1, 14)
    # el secundario: collar de loza, espiras de cobre y collar
    faja(o, F, 1.95, 1.6, "loza", -90, 90, .1, 1, 16); bobinado(o, F, 1.6, -2.4, 19, .1); faja(o, F, -2.4, -2.75, "loza", -90, 90, .1, 1, 16)
    q = en_lado(F, 6.6, 4); manchas(o, q, 5, 3.6, 1.7, rd, .22); q = en_lado(F, 5.0, 14)
    # toma en la mejilla
    S = [(y, [(x * k + 1.2 * (1 - k) + dx, z * k) for x, z in ((1.25, -.95), (1.85, -.85), (2.15, -.35), (2.15, .3), (1.85, .72), (1.25, .8))]) for y, k, dx in ((5.0, 1., .1), (4.0, 1.02, .04), (2.8, .84, -.12), (2.0, .5, -.12))]; conducto(o, S, "casco", "trigo", .06, .7); [o.caja((1.75, 4.75, -.6 + .4 * k), (.7, .4, .05), "grafito") for k in range(4)]
    # canard
    plano(o, CANARD, "casco", "panza"); o.tubo([(x, a + .01, z) for x, a, b, z, e in CANARD], .045, "trigo", 5); pano(o, CANARD, 3.5, 4.15, .03, 1., "trigo_p", .02)
    # patas: los cuatro planos que sostienen el aro y sobre los que se para
    for g in (45, -45):
        o.mover(mat(rot("y", -g))); plano(o, PATA, "casco", "casco"); o.tubo([(x, a + .02, z) for x, a, b, z, e in PATA[1:]], .06, "trigo", 5); alerones(o, PATA, 2.0, 4.0, .72)
        o.torno((6.3, -8.9, 0), [(.02, -1.0), (.2, -.9), (.27, -.3), (.27, .9), (.16, 1.5), (.02, 1.75)], "casco2", "y", 12); o.cil((6.3, -10.05, 0), .1, .5, "acero", "y", 8); rueda(o, (6.3, -10.45, 0), .36, .26)
        [aislador(o, (3.55, y, 0), .62, .2, 3, X) for y in (-5.2, -7.4)]; o.volver()


def aro_(o):
    """El ala: labio de aluminio con la carga, chapa de silo y franja de trigo. Media vuelta que se espeja."""
    o.en("aro", "hull"); P = [(RA + e, YA + y) for e, y in PERF]; D = [(RA + e, YA + y) for e, y in DENT]
    medio_torno(o, [*D[:3][::-1], *P[1:4]], "toro", 20)                                 # el labio: de adentro para afuera
    ys = np.linspace(YA - 1.5, YA - 6.6, 45); O = [(radio(y) + .035 * (1 if i % 2 else -1), y) for i, y in enumerate(ys)]
    i0, i1 = 6, 12
    medio_torno(o, O[:i0 + 1], "chapa", 20); medio_torno(o, [(r, y) for r, y in O[i0:i1 + 1]], "trigo", 20); medio_torno(o, O[i1:], "chapa", 20)
    medio_torno(o, D[2:][::-1], "casco2", 20)
    [o.tubo([V([r * math.cos(t), y, r * math.sin(t)]) for t in np.linspace(-math.pi / 2, math.pi / 2, 21)], w, m, 4) for r, y, w, m in ((radio(YA - 1.5) + .02, YA - 1.5, .06, "grafito"), (radio(YA - 6.6), YA - 6.6, .05, "grafito"))]
    for g in (68.5, 25, -24, -72):                                                       # costillas remachadas
        t = math.radians(g); o.tubo([V([(radio(y) + .05) * math.cos(t), y, (radio(y) + .05) * math.sin(t)]) for y in np.linspace(YA - 1.6, YA - 6.4, 7)], .05, "grafito", 4)
    for g in (14, -14):                                                                # rieles de los misiles
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g)); o.mover(mat(rot("y", -g))); o.caja((5.12, -3.6, 0), (.6, 1.9, .14), "casco2", b=.04); o.caja((5.36, -3.6, 0), (.1, 2.6, .24), "grafito", b=.03); o.volver()


def eje(o):
    o.en("medio", "hull")
    # la trompa: loza, cobre y la bolita
    o.torno((0, 10.2, -.05), [(.44, 0), (.44, .22), (.3, .3)], "grafito", "y", 14); aislador(o, (0, 10.4, -.05), 1.5, .34, 4, unir((0, 1, -.06))); o.tubo([(0, 11.7, -.12), (0, 13.0, -.22), (0, 13.9, -.4), (0, 14.5, -.54)], .12, "cobre", 8); o.torno(PUNTA, [(.02, -.24), (.17, -.17), (.24, 0), (.17, .17), (.02, .24)], "toro", "y", 14)
    aro_t = lambda y, z, R: o.torno((0, y, z), [(R + .06 * math.cos(2 * math.pi * i / 6), .06 * math.sin(2 * math.pi * i / 6)) for i in range(6)], "toro", "y", 16, cerrado=True); aro_t(12.3, -.16, .42); [o.tubo([(0, 12.3, -.16), (.42 * math.cos(t), 12.3, -.16 + .42 * math.sin(t))], .035, "toro", 4) for t in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)]
    tobera(o, (0, -8.3, 0), 1.0, 1.7, aro="trigo")
    # lomo: receptáculo, antena y luz; panza: óptica
    o.cil((0, 2.55, 1.62), .22, .08, "trigo", "z", 12); bola_optica(o, (0, 6.6, -1.2), .34, .16); antena_l(o, (0, 3.0, 1.5), 1.1)


def vidrios(o):
    o.en("cabina", "hull"); cabina(o, [(7.7, .12, .98, 1.02), (7.1, .66, .92, 1.56), (6.1, .84, 1.0, 1.98), (5.0, .82, 1.1, 2.06), (3.9, .6, 1.25, 1.86), (3.2, .1, 1.5, 1.6)], (1, 3))


def letras(o):
    """Lo que se lee va sin espejar."""
    o.en("letras", "hull"); rd = random.Random(8); q = en_aro(90, YA - 4.55); insignia(o, q, 1.62)
    leyenda(o, en_aro(47, YA - 4.4), "MN 09", .66, "marca", .19); leyenda(o, en_aro(133, YA - 4.4), "SILO 9", .6, "marca", .19)
    for t in (0, 180):
        manchas(o, en_aro(t, YA - 4.9), 6, 3.0, 2.4, rd, .28)


A0 = V([0, YA + .1, 0])
RAYOS = {"chispa_a": 3, "chispa_b": 17}
TIRO = {"rayo_a": 5, "rayo_b": 29}


def construir():
    o = Obra(); celula(o); aro_(o); eje(o); vidrios(o); letras(o); misil(o, 3.6, .17, adentro=True); SAL.colocar(o)
    for h, k in RAYOS.items():                                                         # del labio al bobinado
        rd = random.Random(k); G = []
        for i in range(6):
            w = 2 * math.pi * (i + rd.uniform(-.2, .2)) / 6; d = V([math.cos(w), 0, math.sin(w)]); e = V([math.cos(w + .3), 0, math.sin(w + .3)]); G.append((d * (RA - .1), e * 1.75 + Y * rd.uniform(.4, 2.2)))
        rayo(o, h, h, G, k, .06, 1); o.copias[h] = [(mat(None, A0), igual)]
    for h, k in TIRO.items():
        s = 1 if k < 10 else -1; rayo(o, h, h, [((0, 0, 0), (s * .8, 8.5, -.6)), ((0, 0, 0), (-s * 1.9, 5.5, .9)), ((0, 0, 0), (s * 1.2, 4.0, -1.7))], k, .09, 3); o.copias[h] = [(mat(None, PUNTA), igual)]
    o.copias["casco"] = o.copias["aro"] = o.copias["cabina"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["letras"] = [(np.eye(4), igual)]
    o.libres = {*o.libres, *RAYOS, *TIRO}
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()
SALTA = {"idle": {"chispa_a": (30, 32, 34, 78), "chispa_b": (31, 33, 77, 79), "rayo_a": (), "rayo_b": ()}, "move": {"chispa_a": (52, 54), "chispa_b": (53, 55), "rayo_a": (), "rayo_b": ()},
         "attack": {"chispa_a": (*range(4, 16, 2), *range(74, 84, 2)), "chispa_b": (*range(5, 16, 2), *range(75, 84, 2)), "rayo_a": (12, 14, 16, 18, 80, 82, 84), "rayo_b": (13, 15, 17, 81, 83, 85)}}


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for h in RAYOS:
        H[h] = ("hull", tuple(A0))
    for h in TIRO:
        H[h] = ("hull", PUNTA)
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=2.4)
    chispas(p, f, {h: C for h, C in SALTA[a].items() if h in RAYOS}, "y", 60); chispas(p, f, {h: C for h, C in SALTA[a].items() if h in TIRO}, "y", 0)
    SAL.pose(p, a, f)
    return p
