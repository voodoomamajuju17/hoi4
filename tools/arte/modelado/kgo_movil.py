"""Móvil del Kongo, los Chukudu: el monopatín de madera con el que Goma mueve papas, carbón y cemento cuesta abajo desde hace un siglo y medio. Sigue siendo de eucalipto y se sigue
tallando a machete, pero ahora lleva un motor en cada rueda y una batería de Katanga bajo la tabla. Van de a tres: cohetes, ametralladora y dron. Se manejan de pie."""
from kgo_tierra import *
from fac_estilo import persona, tela

MATS = MATS | {"piel": tela((74, 48, 36), (64, 41, 31)), "pantalon": tela((74, 70, 58), (60, 58, 48)), "lona": tela((96, 104, 76), (78, 88, 66))}
VISTAS = {"tres_cuartos": ((-34, 52, 24), (0, .4, 3.6), 74), "arriba": ((-26, 34, 50), (0, 0, 2.4), 70), "costado": ((62, 8, 12), (0, .4, 3.8), 78), "atras": ((34, -48, 26), (0, 0, 3.4), 74), "cerca": ((-20, 34, 12), (0, 5.5, 4.0), 60)}
SITIO = {"1": (0, 5.4), "2": (-4.6, -3.2), "3": (4.6, -4.6)}
RD, YF, YT = 1.12, 3.75, -3.7                                          # ruedas
TABLA, MANOS = 1.95, 1.18
MIRA = (1.02, -2.9, 6.95)                                              # ametralladora de la segunda
DRON = (0, -3.5, 4.0)
BRAZO = 1.35


def chasis(o):
    """El chukudu: lo mismo en los tres."""
    o.en("chasis", "hull"); rd = random.Random(2)
    # la tabla: viga tallada, con la panza donde va la batería
    o.losa([(-4.3, 1.75), (-3.0, 1.42), (1.6, 1.42), (2.5, 1.8), (2.6, 2.2), (1.5, TABLA), (-1.6, TABLA), (-2.2, 2.35), (-4.4, 2.4)], -.72, .72, "madera", ch=.08); [o.caja((s * .5, -.1, TABLA + .02), (.42, 2.9, .06), "goma", b=.02) for s in (1, -1)]
    o.caja((0, -.7, 1.08), (1.3, 3.2, .74), "arena_o", b=.1); [o.caja((s * .7, -.7 + .62 * i, 1.08), (.1, .4, .5), "cobre", b=.03) for s in (1, -1) for i in (-2, -1, 0, 1, 2)]
    for y in (1.7, -2.3):
        o.caja((0, y, 1.85), (1.56, .3, 1.0), "arena_o", b=.04); [o.bulon((s * .79, y, z), (s, 0, 0), "acero", .09, .06) for s in (1, -1) for z in (1.6, 2.1)]
    # horquilla de atrás
    for s in (1, -1):
        o.losa([(YT - .55, RD - .28), (YT - .55, RD + .34), (-2.4, 2.2), (-2.2, 1.6), (YT + .3, RD - .28)], s * .62 - .13, s * .62 + .13, "madera", ch=.04); o.cil((s * .78, YT, RD), .26, .2, "cobre", "x", 10, b=.04)
        # horquilla de adelante: dos palos
        o.tubo([(s * .6, YF + .05, RD), (s * .56, 3.0, 2.9), (s * .4, 2.15, 5.1)], .19, "madera", 8); o.cil((s * .78, YF, RD), .26, .2, "cobre", "x", 10, b=.04); o.tubo([(s * .72, YF - .1, RD + .2), (s * .72, 3.1, 2.7)], .1, "acero", 7)
        # manubrio: cuernos
        o.tubo([(0, 2.15, 5.1), (s * .75, 2.0, 5.12), (s * 1.18, 1.55, 5.3), (s * 1.34, 1.1, 5.55)], .13, "madera", 8); o.tubo([(s * 1.2, 1.5, 5.32), (s * 1.36, 1.05, 5.58)], .17, "goma", 8); o.caja((s * 1.42, .98, 5.62), (.12, .12, .12), "roja", b=.03)
    o.tubo([(0, 1.5, 2.0), (0, 2.4, 3.6)], .2, "madera", 8); o.caja((0, 2.35, 4.75), (1.1, .4, .5), "arena_o", b=.06); [o.caja((0, YF - .62 + .1 * i, RD + .98 + .2 * i), (.86, .1, .1), "canto") for i in (0,)]
    # guardabarro y parrilla de atrás
    for y0 in (YF, YT):
        P = [(y0 + (RD + .26) * math.cos(g), RD + (RD + .26) * math.sin(g)) for g in np.radians((35, 65, 95, 125, 150))]
        for (ya, za), (yb, zb) in zip(P, P[1:]):
            q = [(-.42, ya, za), (.42, ya, za), (.42, yb, zb), (-.42, yb, zb)]; lamina(o, q, V([0, (ya + yb) / 2 - y0, (za + zb) / 2 - RD]), "arena", e=.07, ch=.02)
    for x in (-.95, -.32, .32, .95):
        o.caja((x, -3.55, 2.72), (.5, 3.5, .14), "madera", b=.03)
    for y in (-2.2, -3.6, -5.0):
        o.caja((0, y, 2.58), (2.5, .22, .16), "madera", b=.03)
    [o.tubo([(s * 1.1, -4.9, 2.6), (s * .7, YT - .3, 1.4)], .08, "acero", 5) for s in (1, -1)]; o.caja((0, -5.34, 2.7), (1.0, .08, .22), "roja", b=.02)
    # escudo con clavos, faro de minero y las cruces de Katanga
    o.caja((0, 3.12, 3.55), (.7, .5, .3), "grafito", b=.04)
    for s in (1, -1):
        P = [V([0, 3.45, 2.75]), V([s * 1.35, 3.0, 2.75]), V([s * 1.45, 2.65, 4.9]), V([0, 3.05, 5.15])]; P = P if s < 0 else [P[1], P[0], P[3], P[2]]; o.chapa(P, "arena" if s > 0 else "arena_c", e=.12, junta=0, ch=.03); o.chapa(P[::-1], "arena_o", e=.05, junta=0, ch=.02); F = Cara.entre(o, *P, .12); nkondi(F, 0, -.2, 1.0, 1.4, .4, .5, 20 + s, k=0.)
    casco_minero(o, (0, 3.5, 4.3), Y, 1.35); cruceta(Cara(o, (0, 3.42, 3.3), -X, Z), 0, 0, .42, k=.05, e=.1)


ROPA = {"1": ("bulto2", "pantalon", "arena_o", "bidon", "rafia"), "2": ("bulto", "lona", "cuero", "caolin", "rafia"), "3": ("lona", "pantalon", "arena_o", "tukula", "rafia")}


def gente(o, n):
    """De pie sobre la tabla, un pie adelante, con casco de mina y pañuelo de leopardo al viento."""
    t, g, c, k, l = ROPA[n]; p = V([0, -.35, TABLA - .02]); o.en(f"gente_{n}", "hull"); baja = .28
    for s, y in ((1, .62), (-1, -.75)):
        a, b = V([s * .3, .02, 2.55 - baja]), V([s * .42, y, .22]); r = (a + b) / 2 + V([s * .1, .34, .1]); o.tubo([p + a, p + r], .29, g, 8); o.tubo([p + r + Z * .06, p + b], .23, g, 8); o.caja(tuple(p + r), (.5, .5, .5), g, b=.14); o.caja(tuple(p + V([s * .44, y + .12, .17])), (.38, .8, .34), "bota", b=.07)
    q = p - Z * baja; m = V([1.27, 1.3, 5.42]) - q; persona(o, (tuple(m), (-m[0], m[1], m[2])), (t, g, c, k), "casco", piernas=False, p=tuple(q)); casco_minero(o, tuple(q + V([0, .44, 5.3])), Y, .78)
    rd = random.Random(int(n)); o.torno(tuple(q + Z * 4.42), [(.3, 0), (.44, .08), (.42, .3), (.28, .36)], "rafia", "z", 10, tapas=False)
    [o.caja((0, 0, 0), (.12, .06, .1), "kuba_o", r=rot("z", w), t=tuple(q + V([-.43 * math.sin(math.radians(w)), .43 * math.cos(math.radians(w)), 4.58 + rd.uniform(-.06, .08)]))) for w in range(0, 360, 40)]
    # las puntas del pañuelo
    L = [V([-.2 - .1 * i, -.36 - .52 * i, 4.6 - .1 * i + .16 * math.sin(1.7 * i)]) for i in range(5)]
    for i, (a, b) in enumerate(zip(L, L[1:])):
        w = .26 - .025 * i; P = [q + a + Z * w, q + b + Z * w, q + b - Z * w, q + a - Z * w]; o.malla(P, [(0, 1, 2, 3)], "rafia"); o.malla([v + X * .03 for v in P], [(3, 2, 1, 0)], "rafia")
        for x, e in ((-.02, 1), (.05, -1)):
            for _ in range(3):
                u, v = rd.uniform(.15, .85), rd.uniform(-.6, .6); c0 = q + a + (b - a) * u + Z * w * v + X * x; d = unir(b - a) * .075; f = [c0 + d, c0 + Z * .07, c0 - d, c0 - Z * .07]; o.malla(f, [(0, 1, 2, 3) if e < 0 else (3, 2, 1, 0)], "kuba_o")
    if n != "2":                                                        # fusil cruzado a la espalda
        a, b = q + V([.62, -.78, 2.7]), q + V([-.5, -.74, 4.75]); o.tubo([a, a + (b - a) * .55], .1, "madera", 6); o.tubo([a + (b - a) * .4, b], .06, "tubo", 6); o.caja(tuple(a + (b - a) * .45 - Y * .1), (.3, .12, .42), "grafito", b=.02)


def cohetes(o):
    o.en("cohetes", "hull"); [saco(o, (s * .6, -2.55, 3.1), 1.1, 1.0, .7, m, 90 + 6 * s) for s, m in ((1, "saco"), (-1, "bulto"))]
    o.cil((0, -3.9, 3.0), .5, .5, "grafito", "z", 14, b=.04)
    o.en("lanza", "lanza"); o.caja((0, 0, .3), (.7, .8, 1.0), "arena_o", b=.06)
    for s in (1, -1):
        o.caja((s * .95, .1, .75), (1.12, 2.4, 1.12), "arena_o", b=.05)
        for i in (0, 1):
            for j in (0, 1):
                x, z = s * (.69 + .52 * i), .49 + .52 * j; o.cil((x, .15, z), .24, 2.9, "arena", "y", 12, tapas=False); o.torno((x, 1.6, z), [(.24, -.2), (.28, -.18), (.28, .02), (.17, .02), (.17, -.3)], "cobre", "y", 12, tapas=False); o.cil((x, 1.42, z), .18, .1, "misil" if (i + j) % 2 else "tukula", "y", 10, r2=.05); o.cil((x, -1.28, z), .19, .04, "hueco", "y", 10)
        kuba(o, Cara(o, (s * 1.52, .1, .75), Y * s, Z).q(0, 0, .01), 2.2, .7, .5, 4)
    o.caja((0, .1, 1.0), (.6, .7, .3), "grafito", b=.04)


def tirador(o):
    """Segunda moto: va una persona más, parada atrás, con la pesada."""
    o.en("tira", "hull"); o.caja((0, -3.7, 3.15), (2.1, 2.6, .72), "arena_o", b=.07); cruceta(Cara(o, (1.06, -3.7, 3.15), Y, Z), 0, 0, .3, k=.02, e=.08); cruceta(Cara(o, (-1.06, -3.7, 3.15), -Y, Z), 0, 0, .3, k=.02, e=.08)
    q = V([.15, -4.1, 3.5]); m = V(MIRA); persona(o, (tuple(m + V([.24, -.72, -.05]) - q), tuple(m + V([-.3, -.35, .1]) - q)), ("caolin", "pantalon", "bulto2", "bidon"), "casco", giro=0, p=tuple(q)); casco_minero(o, tuple(q + V([0, .44, 5.3])), Y, .78); o.torno(tuple(q + Z * 4.42), [(.3, 0), (.44, .08), (.42, .3), (.28, .36)], "rafia", "z", 10, tapas=False)
    o.tubo([(m[0], m[1], 2.8), (m[0], m[1], m[2] - .25)], .12, "grafito", 7); o.tubo([(m[0], m[1], 5.2), (m[0] - .4, m[1] - .1, 3.5)], .07, "grafito", 5)
    o.en("pesada", "pesada"); o.caja((0, -.1, 0), (.3, 1.5, .4), "grafito", b=.04); o.cil((0, 1.3, .03), .14, 1.5, "negro2", "y", 9); [o.torno((0, .8 + .3 * i, .03), [(.14, 0), (.18, .03), (.18, .1), (.14, .13)], "grafito", "y", 9, tapas=False) for i in range(4)]; o.cil((0, 2.7, .03), .075, 1.6, "tubo", "y", 8); o.cil((0, 3.5, .03), .12, .4, "cobre", "y", 8); o.caja((-.42, .1, -.1), (.5, .75, .55), "bidon", b=.04)
    P = [V([.75, .72, -.55]), V([.16, .8, -.55]), V([.16, .72, .75]), V([.75, .64, .6])]; o.chapa(P, "arena", e=.08, junta=0, ch=.02); o.chapa(P[::-1], "arena_o", e=.03, junta=0, ch=.01)


def dron(o):
    """Tercera: la pista del dron, con bidones a los costados."""
    o.en("pista", "hull"); [bidones(o, (s * 1.0, -2.75, 2.76), 1) for s in (1, -1)]; o.caja((0, -3.9, 3.1), (1.7, 2.0, .66), "arena_o", b=.06); lokole(o, (0, -5.0, 3.12), 0, 2.0, .34); T = Cara(o, (0, DRON[1], 3.44), X, Y); T.cil(0, -.3, .7, .05, "oro_p", 0, 18)
    o.en("dron", "dron"); o.loft([[V([w * math.cos(g), y, h * math.sin(g)]) for g in np.linspace(0, 2 * math.pi, 9)[:-1]] for y, w, h in ((-.95, .2, .14), (-.6, .42, .26), (.3, .46, .3), (.8, .3, .22), (1.0, .12, .1))][::-1], "arena_c"); o.torno((0, .86, -.02), [(.24, 0), (.24, .1), (.14, .16), (.01, .17)], "lente", "y", 10); o.cil((0, .9, -.02), .27, .08, "cobre", "y", 12)
    for i, (x, y) in enumerate(HEL):
        o.tubo([(x * .2, y * .3, .05), (x, y, .12)], .08, "grafito", 6); o.cil((x, y, .16), .15, .26, "cobre", "z", 9); o.torno((x, y, .3), [(BRAZO * .56, -.05), (BRAZO * .6, -.05), (BRAZO * .6, .05), (BRAZO * .56, .05)], "arena_o", "z", 16, cerrado=True)
        o.tubo([(x - BRAZO * .57, y, .3), (x + BRAZO * .57, y, .3)], .025, "grafito", 4)
    [o.cil((s * .3, .1, -.36), .12, .8, "tukula", "y", 8, b=.03) for s in (1, -1)]; [o.tubo([(s * .5, -.4, -.1), (s * .62, -.4, -.5), (s * .62, .5, -.5), (s * .5, .5, -.1)], .035, "acero", 5) for s in (1, -1)]
    o.en("helice", "helice"); [o.caja((0, 0, 0), (BRAZO * 1.04, .1, .025), "negro2", r=rot("z", g)) for g in (0, 90)]


HEL = [(s * 1.25, y) for s in (1, -1) for y in (.85, -.85)]
FLAG = (1.05, -5.0, 9.4)


def construir():
    o = Obra(); chasis(o); [gente(o, n) for n in SITIO]; cohetes(o); tirador(o); dron(o)
    ruedota(o, "rueda", "eje", RD, .62, llanta="madera", cubo="cobre", tacos=12, lados=20)
    M = {n: mat(None, (*S, 0)) for n, S in SITIO.items()}; o.copias["chasis"] = [(M[n], suf(n)) for n in SITIO]
    for n in SITIO:
        o.copias[f"gente_{n}"] = [(M[n], suf(n))]
    o.copias["cohetes"] = [(M["1"], suf("1"))]; o.copias["lanza"] = [(M["1"] @ mat(rot("x", 14), (0, -3.9, 3.2)), igual)]; o.copias["tira"] = [(M["2"], suf("2"))]; o.copias["pesada"] = [(M["2"] @ mat(None, MIRA), igual)]
    o.copias["pista"] = [(M["3"], suf("3"))]; o.copias["dron"] = [(M["3"] @ mat(None, DRON), igual)]; o.copias["helice"] = [(M["3"] @ mat(rot("z", 20 * i), V(DRON) + V([x, y, .3])), suf(str(i))) for i, (x, y) in enumerate(HEL)]
    o.copias["rueda"] = [(M[n] @ mat(None, (0, y, RD)), suf(f"{l}_{n}")) for n in SITIO for l, y in (("F", YF), ("T", YT))]
    panio(o, "bandera", "bandera", 2.6, 1.7, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 2.6, 1.7)); o.copias["bandera"] = [(M["1"] @ mat(None, FLAG), igual)]
    o.en("asta", "hull"); o.tubo([(FLAG[0], FLAG[1], 2.5), (FLAG[0], FLAG[1], FLAG[2] + .1)], .05, "madera", 5); o.copias["asta"] = [(M["1"], suf("1"))]
    return o


ESCAPES = ()
RAF, COH = (6, 8, 10, 12, 26, 28, 30, 32, 58, 60, 62), ((16, "D"), (22, "I"), (46, "D"), (52, "I"))
BOMBA = 40
DISPAROS = tuple(sorted([(c, "boca_pesada") for c in RAF] + [(c, f"boca_{l}") for c, l in COH] + [(BOMBA, "boca_dron")]))


def huesos():
    H = {}; s = {n: V([*S, 0]) for n, S in SITIO.items()}
    for n in SITIO:
        H[f"hull_{n}"] = (None, tuple(s[n] + Z * 2)); [H.__setitem__(f"eje{l}_{n}", (f"hull_{n}", tuple(s[n] + V([0, y, RD])))) for l, y in (("F", YF), ("T", YT))]
    L = s["1"] + V([0, -3.9, 3.2]); H["lanza"] = ("hull_1", tuple(L)); [H.__setitem__(f"boca_{l}", ("lanza", tuple(L + rot("x", 14) @ V([k * .95, 1.7, .75])))) for l, k in (("D", 1), ("I", -1))]
    H["bandera"] = ("hull_1", tuple(s["1"] + V(FLAG))); m = s["2"] + V(MIRA); H["pesada"] = ("hull_2", tuple(m)); H["boca_pesada"] = ("pesada", tuple(m + V([0, 3.75, .03])))
    d = s["3"] + V(DRON); H["dron"] = ("hull_3", tuple(d)); H["boca_dron"] = ("dron", tuple(d + V([0, .5, -.4]))); [H.__setitem__(f"helice_{i}", ("dron", tuple(d + V([x, y, .3])))) for i, (x, y) in enumerate(HEL)]
    return {k.replace("ejeF_", "eje_F_").replace("ejeT_", "eje_T_"): v for k, v in H.items()}


def pose(a, f):
    N = ANIMS[a]; p = {}; sn = math.sin; T = {"1": [c for c, _ in COH], "2": RAF, "3": ()}
    for k, n in enumerate(SITIO):
        q, t, w = pose_fac(a, (f + k * N // 3) % N, ANIMS, [], 1.5); G, d = q["hull"][:2]; y = 0.
        if a == "attack":
            y = rafaga(f, T[n], .05 if n == "2" else .1)
        if a == "move":                                                 # culebrean: cada una se inclina a su tiempo
            G = rot("y", 5 * sn(w + k)) @ G
        p[f"hull_{n}"] = (G, (d[0] + (.25 * sn(w + k) if a == "move" else 0), d[1] + y, d[2])); u = f / N
        for l in "FT":
            p[f"eje_{l}_{n}"] = (rot("x", -120 * u if a == "move" else 0), (0, 0, 0))
    t = f / N; w = 2 * math.pi * t; e = suave(f, 14, 30) - suave(f, 50, 68) if a == "attack" else 0.
    p["lanza"] = (rot("z", 16 * sn(w)) if a == "idle" else rot("x", 6 * (suave(f, 2, 10) - suave(f, 58, 70))) if a == "attack" else I3, (0, 0, 0))
    p["pesada"] = (rot("z", 10 * sn(w + 1) - 10 * sn(1)) if a == "idle" else rot("z", 7 * sn(w)) if a == "attack" else I3, tuple(V([0, rafaga(f, RAF, .12), 0])) if a == "attack" else (0, 0, 0))
    p["dron"] = (rot("x", -9 * e + 3 * sn(w) * (a == "attack")), (0, 4.5 * e, 3.6 * e + .06 * sn(3 * w) * (a == "attack")))
    for i in range(4):
        p[f"helice_{i}"] = (rot("z", (1 if i in (0, 3) else -1) * 360 * 6 * t if a == "attack" else 0), (0, 0, 0))
    p["bandera"] = (rot("z", 12 * sn(w) + 5 * sn(2 * w + 1)) @ rot("x", 3 * sn(w)), (0, 0, 0))
    return p
