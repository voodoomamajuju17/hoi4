"""Artillería de Nueva Seleucia, el Elefante de Apamea: "Quinientos elefantes le dieron a Seleuco por la India. Este tira a noventa kilómetros." Obús autopropulsado
pesado: la caña anillada en alto es la trompa, los colmillos son dos puntales que bajan a clavarse antes de tirar, y las orejas, los blindajes que se abren para
que entre la munición. Arriba, el castillete con el que iban a la guerra, ahora con las cámaras."""
from zsl_estilo import *

ANIMS = {"idle": 96, "move": 24, "attack": 96}
OR = Oruga(R=1.55, nr=8, ns=13, ancho=2.1)
CX, CY = 3.35, -.6
P0 = {"D": mat(None, (CX, CY, 0)), "I": ESX @ mat(None, (CX, CY, 0))}
MUN = (0, 1.7, 7.0)                                                 # muñones del obús
EL0 = 20                                                            # elevación en reposo
OREJA = (3.15, 1.9, 7.4)
COL = (2.6, 7.55, 3.85)
PALA = (0, -8.6, 3.0)
FLAG = (1.75, -6.1, 14.2)
SEC = [(8.6, ((1.4, 2.0), (2.0, 2.4), (2.0, 3.6), (1.5, 4.4), (1.2, 4.6))), (6.4, ((1.9, 1.7), (2.2, 2.4), (2.25, 4.3), (1.85, 5.5), (1.4, 5.8))), (3.6, ((1.9, 1.7), (2.25, 2.4), (2.9, 4.9), (2.4, 6.4), (1.9, 6.7)))]
LOMO = [(1.5, ((2.6, 3.9), (3.05, 4.6), (3.05, 6.6), (2.6, 8.0), (2.1, 8.4))), (-.6, ((2.6, 3.9), (3.1, 4.6), (3.1, 7.0), (2.6, 8.9), (2.0, 9.4))), (-3.4, ((2.6, 3.9), (3.1, 4.6), (3.1, 7.0), (2.6, 9.0), (1.95, 9.5))), (-6.2, ((2.6, 3.9), (3.0, 4.6), (3.0, 6.4), (2.5, 8.1), (1.9, 8.5))), (-8.3, ((2.3, 3.9), (2.7, 4.5), (2.7, 5.6), (2.2, 6.7), (1.7, 7.0)))]


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena2", ("arena", "arena"), "arena", "arena2"], ("arena", "arena2"))
    q = carroceria(o, LOMO, ["arena2", ("arena", "arena2", "arena", "arena2"), ("arena2", "arena", "arena2", "arena"), "arena"], ("arena2", "arena", "arena2", "arena"))
    # mejilla: cierra el hueco entre la frente y el lomo, al costado del cañón
    for y0, y1, z0, z1 in ((3.55, 1.6, 6.75, 8.3),):
        o.losa([(3.6, 4.6), (1.4, 4.6), (1.4, 8.3), (2.5, 8.2), (3.6, 6.7)][::-1], 1.35, 2.35, "arena2", ch=.06)
    # las fajas de escamas de la barda y el ruedo
    f = lambda u, v, k: V([3.22 + .05 * v + k, -u + .9, 6.0 - v])
    escamas(o, f, 8.6, 3, .72, .8, [("hierro", "hierro2", "hierro"), ("hierro2", "hierro", "hierro"), ("bronce", "bronce")])
    o.caja((3.24, -3.3, 6.2), (.18, 8.8, .5), "violeta", b=.03); meandro(o, (3.345, -3.3, 6.2), Y, Z, 8.5, .36)
    # nervaduras del lomo, como costillas
    for i in range(5):
        o.tubo([q(i, 3) + V([.12, 0, 0]), q(i, 4) + V([.12, 0, .1]), q(i, 5) + V([.03, 0, .16]), V([0, q(i, 5)[1], q(i, 5)[2] + .18])], .11, "bronce", 6)
    # guardabarros corridos
    o.caja((CX, CY - .65, 3.62), (2.3, 13.7, .16), "arena", b=.04)
    for y, g in ((6.2, -34), (-8.1, 34)):
        o.caja((0, 0, 0), (2.3, 1.5, .14), "arena", b=.04, r=rot("x", g), t=(CX, y, 3.22))
    for k in range(1, 5):                                             # faldones de chapa
        o.caja((CX + 1.2, 5.6 - 2.65 * k, 2.95), (.14, 2.5, 1.5), "arena" if k % 2 else "arena2", b=.05); o.caja((CX + 1.29, 5.6 - 2.65 * k, 2.35), (.05, 2.3, .1), "bronce")
    for y in (3.6, 1.2, -5.6):
        cajon(o, (CX + .1, y, 4.05), (1.5, 1.7, .7), "arena2", "bronce")
    o.tubo([(CX - .6, -6.6, 3.9), (CX - .6, -8.4, 4.1), (CX - .6, -9.0, 4.7)], .26, "quemado", 9); o.torno((CX - .6, -7.4, 4.0), [(.36, -.5), (.4, -.4), (.4, .4), (.36, .5)], "hierro2", "y", 10)
    o.caja((1.45, 8.75, 3.1), (.55, .3, .5), "arena2", b=.07); o.cil((1.45, 8.93, 3.1), .19, .08, "luz", "y", 10); o.caja((2.2, -8.4, 5.0), (.45, .14, .3), "rojo", b=.03)
    # ojo de la frente: óptica protegida
    o.torno((2.28, 6.6, 4.85), [(.52, -.1), (.55, .12), (.38, .26), (.34, .12)], "bronce", "x", 14, tapas=False); o.cil((2.38, 6.6, 4.85), .36, .16, "lente", "x", 12)
    escalera(o, (2.45, -8.55, 4.2), (2.05, -8.3, 6.8), X, "bronce")
    # castillete: caseta de chapa inclinada, con mirillas
    F = lambda x, y, z: V([x * (1.45 - .2 * (z - 10.1) / 1.6), -3.2 + y * (1.8 - .25 * (z - 10.1) / 1.6), z])
    o.chapa([F(1, -1, 10.1), F(1, 1, 10.1), F(1, 1, 11.7), F(1, -1, 11.7)], "arena", e=.14, junta=.01, ch=.04)
    w = Pared((1.45, 0, 10.1), (1.25, 0, 11.7), .16); w.placa(o, -3.2, .3, 1.5, .5, "violeta", corte=.08)
    for y in (-2.1, -3.2, -4.3):
        w.placa(o, y, .72, .75, .36, "negro2", e=.05); w.placa(o, y, .72, .6, .22, "vidrio", e=.08)
    for y, s, n in ((1, 1, Y), (-1, -1, -Y)):
        P = [F(.02, y, 10.1), F(1, y, 10.1), F(1, y, 11.7), F(.02, y, 11.7)]; o.chapa(P if s < 0 else P[::-1], "arena", e=.14, junta=.01, ch=.04)
        o.caja((.55, -3.2 + y * 1.72, 11.2), (.62, .12, .34), "negro2", b=.02); o.caja((.55, -3.2 + y * 1.78, 11.2), (.48, .06, .2), "vidrio")
    o.tubo([V([0, -1.6, 11.78]), V([1.3, -1.6, 11.78]), V([1.3, -4.8, 11.78]), V([0, -4.8, 11.78])], .12, "bronce", 7)

def medio(o):
    o.en("medio", "hull")
    o.caja((0, -.7, 2.4), (4.3, 16.6, 1.5), "negro2", b=.15); o.caja((0, -3.4, 4.1), (5.2, 9.8, .5), "negro2", b=.05)
    a, b = pt5(SEC, 0), pt5(SEC, 1); u = unir(b - a); n = unir(np.cross(b - a, X)); sello(o, (a + b) / 2 + n * .12, -X, u, 1.9, 1.7, .68)
    o.caja((0, 8.85, 2.6), (2.3, .5, .9), "acero", b=.1)
    for s in (1, -1):
        o.torno((s * .8, 9.1, 2.5), [(.34, -.09), (.34, .09), (.18, .09), (.18, -.09)], "acero", "x", 10, cerrado=True)
    placa(o, (0, -8.46, 5.4), X, Z, 2.9, 2.2, "arena2", e=.14, corte=.3); sello(o, (0, -8.6, 5.45), X, Z, 1.4, 1.4, .54)
    o.caja((0, -3.2, 9.95), (3.1, 3.8, .4), "hierro2", b=.08); o.loft([[V([x * k, -3.2 + y * q, z]) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))] for z, k, q in ((10.1, 1.42, 1.77), (11.75, 1.22, 1.52))], "arena2")
    o.en("medio", "mira"); o.cil((0, -3.2, 11.6), .5, 2.0, "arena2", "z", 14, b=.05); o.caja((0, -3.15, 12.8), (1.5, .95, .75), "arena", b=.12); o.cil((-.38, -2.64, 12.8), .25, .12, "lente", "y", 11); o.cil((.38, -2.64, 12.85), .18, .12, "vidrio", "y", 10); o.torno((0, -3.2, 13.2), [(.62, 0), (.5, .22), (.2, .36), (.01, .4)], "bronce", "z", 14)
    o.en("medio", "hull"); antena(o, -1.6, -5.9, 8.6, 5.2, "acero", "bronce")


def pt5(S, i):
    return V([0, S[i][0], S[i][1][4][1]], dtype=float)


def obus(o):
    """Origen en los muñones, caña +Y."""
    o.en("obus", "obus")
    o.cil((0, 0, 0), .85, 2.6, "hierro2", "x", 16, b=.08); o.cil((0, 0, 0), .5, 2.72, "bronce", "x", 12, b=.05)
    o.caja((0, -.6, 0), (2.0, 3.4, 1.7), "arena2", b=.14)
    # la frente: escudo abovedado que gira con la caña
    C = [(-1.28, 1.0), (-1.05, 1.75), (-.45, 2.05), (.45, 2.05), (1.05, 1.75), (1.28, 1.0)]
    P = [(x, 1.0 + (1.28 - abs(x)) * .55, z - .35) for x, z in ((-1.3, -.9), (-1.3, .8), (-.75, 1.55), (.75, 1.55), (1.3, .8), (1.3, -.9))]
    for (a, b) in zip(P, P[1:]):
        lamina(o, [a, b, (b[0] * .5, 2.2, b[2] * .5), (a[0] * .5, 2.2, a[2] * .5)], V([a[0] + b[0], 1.6, a[2] + b[2]]), "arena", e=.12)
    for x in (-.62, .62):
        o.cil((x, 2.6, .62), .19, 3.0, "acero", "y", 9, b=.03); o.cil((x, 4.2, .62), .12, .8, "tubo", "y", 8)
    o.en("obus", "cana")
    # trompa: camisa anillada que se afina
    r = lambda y: .62 - .3 * (y - 1.9) / 7.3
    o.torno((0, 0, 0), [(.6, -1.6), (.66, 1.9), (r(9.2), 9.2)], "hierro2", "y", 16)
    for k in range(12):
        y = 2.25 + .56 * k; o.torno((0, 0, 0), [(r(y) - .02, y - .24), (r(y) + .1, y - .18), (r(y) + .1, y + .16), (r(y) - .02, y + .24)], "arena" if k % 4 != 3 else "bronce", "y", 16, tapas=False)
    o.cil((0, 9.6, 0), .27, 1.6, "tubo", "y", 14); o.torno((0, 0, 0), [(.27, 10.0), (.46, 10.12), (.5, 10.9), (.44, 11.05), (.26, 11.05), (.24, 10.4)], "acero", "y", 14, tapas=False); o.torno((0, 0, 0), [(.5, 10.2), (.54, 10.26), (.54, 10.42), (.49, 10.48)], "bronce", "y", 14, tapas=False)
    for k in range(2):
        for s in (1, -1):
            o.caja((s * .46, 10.4 + .32 * k, 0), (.12, .16, .44), "negro")
    o.cil((0, 11.0, 0), .25, .06, "negro", "y", 12)
    o.copias["obus"] = [(mat(rot("x", EL0), MUN), igual)]


def oreja(o):
    """Bisagra vertical en el origen; la hoja va hacia atrás y se abre hacia afuera."""
    o.en("oreja", "oreja_D")
    o.cil((0, 0, .1), .18, 3.4, "acero", "z", 9); [o.cil((0, 0, z), .26, .4, "bronce", "z", 9, b=.03) for z in (-1.2, .1, 1.4)]
    B = [(-.1, 1.7), (-1.6, 2.05), (-3.3, 1.75), (-4.35, .75), (-4.3, -.55), (-3.4, -1.7), (-2.3, -2.35), (-1.4, -1.9), (-.1, -1.45)]
    c = (-2.0, 0.); k = lambda P, e: [(c[0] + (y - c[0]) * e, c[1] + (z - c[1]) * e) for y, z in P]
    lamina(o, [(.12, y, z) for y, z in B], X, "arena", e=.16, dorso="hierro2", ch=.05)
    for i, (a, b) in enumerate(zip(B, B[1:])):
        o.tubo([(.2, *a), (.2, *b)], .1, "bronce", 6)
    lamina(o, [(.29, y, z) for y, z in k(B, .7)], X, "hierro", e=.08, dorso="hierro2", ch=.03)
    q = plano_q((.385, -2.05, -.05), Y, Z, .02); vergina(o, q, 1.15)
    for g in (-1.0, .9):
        o.tubo([(-.05, -.3, g), (-.12, -3.2, g * .8)], .08, "acero", 5)
    o.copias["oreja"] = [(mat(None, OREJA), igual), (ESX @ mat(None, OREJA), lambda h: "oreja_I")]


def colmillo(o):
    """Puntal curvo, origen en la bisagra de la frente."""
    o.en("colmillo", "colmillo_D")
    o.cil((0, 0, 0), .5, .9, "hierro2", "x", 12, b=.05); o.cil((0, 0, 0), .3, 1.05, "bronce", "x", 9, b=.04)
    T = np.linspace(0, 1, 8); C = [V([.3 * math.sin(2.4 * t), .2 + 4.3 * t - .55 * t ** 3, -2.0 * t + 1.85 * t * t]) for t in T]
    for i in range(7):
        o.tubo([C[i], C[i + 1]], .42 - .045 * i, "plata" if i > 1 else "bronce", 10)
    o.torno(tuple(C[-1]), [(.12, -.05), (.02, .45)], "bronce", "y", 8)
    k = C[2]; o.torno(tuple(k), [(.4, -.14), (.47, -.08), (.47, .08), (.38, .14)], "bronce", "y", 12, tapas=False)
    o.tubo([(0, .1, .45), (.1, 1.2, .2)], .13, "acero", 6)
    o.copias["colmillo"] = [(mat(None, COL), igual), (ESX @ mat(None, COL), lambda h: "colmillo_I")]


def pala(o):
    """Reja de atrás: en marcha va levantada. Origen en la bisagra."""
    o.en("pala", "pala")
    for s in (1, -1):
        o.tubo([(s * 1.6, .1, 0), (s * 1.7, -1.5, -.25), (s * 1.8, -2.1, -.9)], .22, "acero", 8); o.cil((s * 1.6, .1, 0), .34, .5, "bronce", "x", 10, b=.04)
    o.losa([(-1.9, .55), (-2.35, .4), (-2.6, -1.0), (-2.3, -1.75), (-2.05, -1.0)], -2.5, 2.5, "hierro", ch=.06)
    for x in (-2.0, -1.0, 0, 1.0, 2.0):
        o.losa([(-2.35, -1.2), (-2.6, -1.2), (-2.4, -2.2)], x - .2, x + .2, "bronce", ch=.03)
    o.copias["pala"] = [(mat(None, PALA), igual)]


def construir():
    o = Obra()
    casco(o); medio(o); obus(o); oreja(o); colmillo(o); pala(o)
    OR.modelar(o); OR.apoyos(o, "apoyos", "carro", cubo="bronce")
    for g, h, y in (("motriz_f", "curvaf", OR.recta / 2), ("motriz_r", "curvar", -OR.recta / 2)):
        motriz(o, OR, g, h, y, OR.ancho / 2, llanta="arena2")
    for g in ("apoyos", "motriz_f", "motriz_r"):
        o.copias[g] = [(P, suf(n)) for n, P in P0.items()]
    for n, P in P0.items():
        OR.colocar(o, n, P)
    pabellon(o, FLAG, 8.4, 2.9, 1.9, .66)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (32, 56)
DISPAROS = tuple((c, "muzzle_obus") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 3.2)), "obus": ("hull", MUN), "cana": ("obus", MUN), "muzzle_obus": ("cana", tuple(V(MUN) + rot("x", EL0) @ V([0, 11.2, 0]))), "mira": ("hull", (0, -3.2, 11.6)), "pala": ("hull", PALA), "bandera": ("hull", FLAG)}
    for l in "DI":
        H[f"oreja_{l}"] = ("hull", (lado(l) * OREJA[0], *OREJA[1:])); H[f"colmillo_{l}"] = ("hull", (lado(l) * COL[0], *COL[1:]))
    for n, P in P0.items():
        OR.huesos(H, n, P, "hull")
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("mira", 40, 0)], 1., tiros=TIROS, empuje=.3); s = math.sin
    k = suave(f, 0, 16) - suave(f, 78, 94) if a == "attack" else 0.
    g = max((golpe(f, c, 1.3, 13) for c in TIROS), default=0) if a == "attack" else 0
    p["obus"] = (rot("x", 24 * k + (1.5 * s(w) if a == "idle" else -8 if a == "move" else 0)), (0, 0, 0)); p["cana"] = (I3, tuple(rot("x", EL0) @ V([0, -1.5 * g, 0])))
    for l in "DI":
        o_ = 5 + 5 * s(w + (l == "I") * .7) + 8 * max(0, s(3 * w)) if a == "idle" else 3 + 2 * s(2 * w) if a == "move" else 5 + 43 * k + 6 * g
        p[f"oreja_{l}"] = (rot("z", lado(l) * o_), (0, 0, 0)); p[f"colmillo_{l}"] = (rot("x", -70 * k), (0, 0, 0))
    p["pala"] = (rot("x", 0 if a != "move" else -9), (0, 0, 0)) if a != "attack" else (rot("x", 12 * k), (0, 0, -.25 * k))
    for n, i in (("D", 0), ("I", 1)):
        OR.pose(p, n, t if a == "move" else .5, i, 2, .5 if a == "move" else 0)
    flamear(p, w)
    return p
