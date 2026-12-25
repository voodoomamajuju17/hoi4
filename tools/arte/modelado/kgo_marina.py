"""Marina del Kongo, el Pousseur: los empujadores que llevan media ciudad de Kinsasa a Kisangani, río arriba, en balsas de un mes de viaje. Este no tiene hélice: anda sobre dos tornillos
huecos que además lo hacen flotar. Con agua navega, con barro avanza igual, y la playa no la nota. Adelante, donde apoyaba las barcazas, lleva las rodillas de goma y un cañón de 90;
atrás, el puente alto de siempre, y en el pozo la milicia, detrás de escudos con clavos."""
from naval import Bloque, sim
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 21), (0, 1.0, 5.0), 92), "arriba": ((-26, 34, 50), (0, .6, 4.0), 86), "costado": ((62, 8, 10), (0, .6, 5.4), 94), "atras": ((34, -48, 25), (0, 0, 5.0), 92)}
XT, ZT, RT, FI, LT = 3.0, 2.15, 1.5, .55, 9.4                           # tornillos: lugar, radio, filete, medio largo
_m = ((2.4, 3.5), (4.5, 3.8), (4.8, 4.4), (4.8, 6.0), (4.5, 6.3))
SEC = [(12.4, ((2.4, 4.6), (4.3, 4.8), (4.6, 5.1), (4.6, 6.2), (4.3, 6.5))), (9.6, ((2.4, 3.6), (4.5, 3.9), (4.8, 4.5), (4.8, 6.1), (4.5, 6.4))), (5.0, _m), (0., _m), (-5.0, _m), (-10.6, _m), (-12.0, ((2.4, 4.4), (4.3, 4.6), (4.6, 4.9), (4.6, 5.9), (4.3, 6.2)))]
TORRE, CANON, LC = (0, 7.6, 6.45), (0, 1.5, 1.05), 6.0
AMET = {"D": (3.7, 1.0, 6.35), "I": (-3.7, -1.4, 6.35)}
CAB = (-7.6, 6.3)                                                       # puente: centro y piso
FLAG = (0, -11.3, 15.0)


def tornillo(o):
    """Tambor con dos filetes. Un juego de textura para los dos lados; el izquierdo es espejo y gira al revés."""
    o.en("tornillo", "tornillo"); L = LT; o.torno((0, 0, 0), [(.3, -L - .1), (.55, -L), (RT, -L + 2.4), (RT, L - 3.2), (.95, L - 1.0), (.4, L), (.2, L + .1)], "acero", "y", 20)
    r = lambda y: float(np.interp(y, [-L, -L + 2.4, L - 3.2, L - 1.0, L], [.55, RT, RT, .95, .4])); n, vueltas = 72, 3.
    for k in (0, 1):
        A = [(-L + .5 + (2 * L - 1.0) * i / n, 2 * math.pi * vueltas * i / n + math.pi * k) for i in range(n + 1)]; v, F = [], []
        for i, (y, g) in enumerate(A):
            e = FI * min(1, .25 + min(i, n - i) / 6); c, s = math.cos(g), math.sin(g); a, b = r(y) - .06, r(y) + e
            v += [(a * c, y - .13, a * s), (b * c, y - .05, b * s), (b * c, y + .05, b * s), (a * c, y + .13, a * s)]
        for i in range(n):
            q = 4 * i; F += [(q + j, q + 4 + j, q + 5 + j, q + 1 + j) for j in range(3)]
        t = V(v); a, b, c = t[F[60][0]], t[F[60][1]], t[F[60][2]]; fuera = np.cross(b - a, c - a)[1] < 0; o.malla(v, F if fuera else [f[::-1] for f in F], "canto")
    [o.torno((0, y, 0), [(RT + .02, -.14), (RT + .08, -.12), (RT + .08, .12), (RT + .02, .14)], "arena_o", "y", 20, tapas=False) for y in (-L + 2.5, L - 3.3)]


def casco(o):
    rd = random.Random(5); o.en("casco", "hull"); pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], "arena_o", e=.13, ch=.05, junta=.02); f = lambda i, j, k=.13: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    # banda del río y guarda a lo largo; cubiertas viejas de defensa colgadas de la borda
    for i in (2, 3, 4):
        F = f(i, 3); F.placa(0, .42, F.w - .12, .5, "azul", .06, .04)
    F = f(2, 3); kuba(o, F.q(0, -.3, .02), F.w - 1.2, .78, .6, 3); F = f(4, 3); kuba(o, F.q(0, -.3, .02), F.w - 1.2, .78, .6, 14)
    for y in (9.9, 5.2, .2, -4.8, -10.2):
        o.torno((5.12, y, 4.55), [(.42 + .26 * math.cos(t), .24 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)[:-1]], "goma", "x", 16, cerrado=True); o.tubo([(5.05, y, 5.0), (4.85, y, 6.35)], .05, "rafia", 5)
    # soportes de los tornillos, con su cojinete
    for y, z in ((LT - .1, 4.6), (-LT + .15, 4.0)):
        o.losa([(y - .5, ZT - .5), (y + .5, ZT - .5), (y + 1.0, z), (y - 1.4, z)] if y > 0 else [(y - .5, ZT - .5), (y + .5, ZT - .5), (y + 1.4, z), (y - 1.0, z)], XT - .3, XT + .3, "arena_o", ch=.05); o.cil((XT, y + (.3 if y > 0 else -.3), ZT), .62, .8, "grafito", "y", 14, b=.08); o.cil((XT, y + (.75 if y > 0 else -.75), ZT), .34, .2, "cobre", "y", 10, b=.04)
    # borda del pozo: escudos inclinados con clavos y troneras; en el hueco de las ametralladoras, bolsas
    for k, (y0, y1) in enumerate(((5.0, 3.5), (3.4, 1.9), (-2.4, -3.9))):
        P = [(4.45, y1, 6.35), (4.45, y0, 6.35), (4.15, y0, 8.0), (4.15, y1, 8.0)]; o.chapa(P, "arena_c" if k % 2 else "arena", e=.14, junta=0, ch=.04); o.chapa(P[::-1], "arena_o", e=.06, junta=0, ch=.02); F = Cara.entre(o, *P, .14); F.caja(0, .35, .75, .16, .06, "hueco"); F.caja(0, .5, .95, .1, .16, "arena_o"); nkondi(F, 0, -.28, 1.2, .75, .42, .6, 80 + k)
        o.tubo([(4.1, (y0 + y1) / 2, 7.6), (3.2, (y0 + y1) / 2, 6.4)], .07, "grafito", 5)
    for y in (1.2, .25, -.7, -1.65):
        saco(o, (4.15, y, 6.4), 1.1, 1.0, .55, "saco", 90 + rd.uniform(-9, 9))
    # rodillas de empuje: goma sobre fierro, llenas de clavos
    o.caja((2.9, 12.75, 6.0), (1.5, .8, 3.7), "arena_o", b=.1); o.caja((2.9, 13.25, 6.0), (1.2, .4, 3.5), "goma", b=.1); [o.caja((2.9, 13.5, 4.7 + .52 * i), (1.0, .16, .26), "goma", b=.05) for i in range(6)]; nkondi(Cara(o, (2.9, 12.75, 7.86), X, Y), 0, -.05, 1.3, .6, .42, .7, 6)
    casco_minero(o, (1.6, 12.6, 6.95), Y, 1.05); ancla_remolque(o, (1.4, 12.5, 5.0))
    o.tubo([(4.45, -5.4, 6.3), (4.45, -5.4, 7.3), (4.45, -11.4, 7.3), (3.9, -11.9, 7.3), (0, -11.9, 7.3)], .06, "acero", 5); [o.tubo([(4.45, y, 6.3), (4.45, y, 7.3)], .05, "acero", 5) for y in (-7.4, -9.4, -11.3)]; [o.tubo([(x, -11.9, 6.1), (x, -11.9, 7.3)], .05, "acero", 5) for x in (1.3, 3.6)]
    o.caja((3.5, -12.1, 5.3), (.5, .12, .26), "roja", b=.02)


def medio(o):
    o.en("medio", "hull"); F = Cara(o, (0, 12.44, 5.55), -X, Z); F.placa(0, 0, 4.2, 1.3, "arena", .1, .15); peligro(o, F(0, -.42, .11), -X, Z, 3.8, .3); rotulo(o, F.q(0, .22, .11), "KGO 88", .56)
    o.cil((0, TORRE[1], TORRE[2] - .06), 2.35, .26, "grafito", "z", 28); T = Cara(o, (0, 11.2, 6.45), X, Y); cruceta(T, 0, -.1, .85, k=.02)
    # pozo de la milicia: piso, bancos, bultos
    o.caja((0, .2, 6.38), (7.0, 8.6, .08), "arena_o"); [o.caja((0, y, 6.7), (4.2, .8, .14), "madera", b=.02) for y in (2.4, -1.2)]; [o.caja((s * 1.7, y, 6.5), (.2, .6, .4), "grafito") for s in (1, -1) for y in (2.4, -1.2)]
    bidones(o, (-1.2, .6, 6.42), 3); saco(o, (1.3, .6, 6.42), 1.8, 1.3, .9, "bulto", 12); lokole(o, (-1.6, 3.9, 6.9), 6, 2.2, .46); chukudu(o, mat(rot("z", 8), (2.35, 1.4, 6.5)))
    # toldo de lonas sobre el fondo del pozo
    ys = np.linspace(.4, -4.1, 6); z_ = lambda x, y: 9.0 + .32 * math.cos(x / 3.3 * 1.5) - .1 * math.sin((y + 4.1) / 4.5 * 3 * math.pi) ** 2
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        for x0, x1 in zip(np.linspace(-3.3, 3.3, 7), np.linspace(-3.3, 3.3, 7)[1:]):
            P = [(x0, a, z_(x0, a)), (x0, b, z_(x0, b)), (x1, b, z_(x1, b)), (x1, a, z_(x1, a))]; m = ("bulto", "lona", "rafia_p", "bulto", "lona")[i]; o.malla(P, [(0, 1, 2, 3)], m); o.malla(P, [(3, 2, 1, 0)], m, t=(0, 0, -.03))
    for s in (1, -1):
        [o.tubo([(s * 3.3, y, 6.4), (s * 3.3, y, z_(3.3, y))], .06, "madera", 5) for y in (.4, -4.1)]; o.tubo([(s * 3.3, .4, 9.0), (s * 3.3, -4.1, 9.0)], .05, "madera", 5)
    # puente de empujador: dos pisos, con el de arriba vidriado entero
    y, z = CAB; k0 = len(o.partes); p1 = carroceria(o, [(y + 3.2, ((1.6, z), (2.4, z), (2.5, z + .3), (2.4, z + 2.5), (2.2, z + 2.7))), (y + 2.4, ((2.2, z), (3.1, z), (3.2, z + .3), (3.1, z + 2.6), (2.8, z + 2.8))), (y - 2.8, ((2.2, z), (3.1, z), (3.2, z + .3), (3.1, z + 2.6), (2.8, z + 2.8)))], ["arena_o", "arena_o", "arena", "arena"], "arena_o", e=.1, ch=.04, junta=.015)
    F = Cara.entre(o, p1(2, 3), p1(1, 3), p1(1, 4), p1(2, 4), .1); F.puerta(1.7, -.05, 1.1, 1.8, "arena_o", 2); [F.cil(u, .2, .38, .1, "cobre", 0, 14) or F.cil(u, .2, .28, .03, "lente", .1, 14) for u in (-1.6, -.4)]; F.placa(-1.0, -.72, 2.6, .5, "azul", .05, .04)
    z2 = z + 2.8; p2 = carroceria(o, [(y + 2.3, ((1.4, z2), (1.9, z2), (2.0, z2 + .2), (2.2, z2 + 2.0), (2.0, z2 + 2.2))), (y + 1.7, ((1.8, z2), (2.4, z2), (2.5, z2 + .2), (2.7, z2 + 2.0), (2.5, z2 + 2.2))), (y - 1.6, ((1.8, z2), (2.4, z2), (2.5, z2 + .2), (2.7, z2 + 2.0), (2.5, z2 + 2.2)))], ["arena_o", "arena_o", "arena", "arena"], "arena_c", e=.1, ch=.04, junta=.015)
    F = Cara.entre(o, p2(2, 3), p2(1, 3), p2(1, 4), p2(2, 4), .1); [F.ventana(u, .22, 1.3, .95) for u in (-.8, .8)]; o.caja((2.9, y, z2 + .02), (.9, 4.4, .1), "arena_o", b=.02); o.tubo([(3.3, y + 2.2, z2 + .9), (3.3, y - 2.2, z2 + .9)], .05, "acero", 5); [o.tubo([(3.3, y + d, z2), (3.3, y + d, z2 + .9)], .045, "acero", 5) for d in (2.1, 0, -2.1)]
    espejar(o, k0)
    F = Cara(o, (0, y + 2.42, z2 + 1.2), -X, Z); [F.ventana(u, .1, 1.05, .95) for u in (-1.2, 0, 1.2)]; F.caja(0, .78, 4.4, .12, .6, "arena_o", 0, .02); G = Cara(o, (0, y + 3.32, z + 1.45), -X, Z); G.franja(0, .55, 4.2, .72, "rafia_p", .02); rotulo(o, G.q(0, .55, .04), "MATADI", .5, "kuba_o"); [G.cil(u, -.4, .4, .1, "cobre", 0, 14) or G.cil(u, -.4, .3, .03, "lente", .1, 14) for u in (-1.3, 0, 1.3)]
    F = Cara(o, (0, y - 2.92, z + 1.4), X, Z); F.puerta(0, -.05, 1.6, 2.0, "arena_o", 3); F = Cara(o, (0, y - 1.7, z2 + 1.2), X, Z); F.rejilla(0, .1, 2.6, 1.0, 6)
    zt = z2 + 2.3; T = Cara(o, (0, y, zt), X, Y); bandera_q(o, T.q(0, .1, .06), 3.2, 2.2); casco_minero(o, (1.6, y + 1.6, zt + .3), Y, 1.1); casco_minero(o, (-1.6, y + 1.6, zt + .3), Y, 1.1); visor(o, (0, y + 1.5, zt), .9); antena_l(o, (2.0, y - 1.2, zt), 4.6)
    o.torno((-2.1, y - 1.2, zt - .1), [(.34, 0), (.34, 1.5), (.46, 1.55), (.46, 1.9), (.3, 1.95)], "arena_o", "z", 12); o.torno((-2.1, y - 1.2, zt + .7), [(.36, 0), (.4, .02), (.4, .3), (.36, .32)], "cobre", "z", 12, tapas=False)
    o.tubo([(FLAG[0], FLAG[1], 6.2), (FLAG[0], FLAG[1], FLAG[2] + .1)], .07, "acero", 6)
    F = Cara(o, (0, -12.05, 5.3), X, Z); F.placa(0, 0, 4.4, .9, "azul", .08, .1); rotulo(o, F.q(0, 0, .1), "KISANGANI", .46)


def armas(o):
    o.en("torre", "torre"); H = 2.1; b = Bloque(o, sim([(1.0, 2.6), (2.0, 1.5), (2.3, -.9), (1.8, -2.4)]), .1, H, .22, "arena", "arena")
    for i in range(b.n):
        F = cara_b(b, i)
        if F.n[1] > .9:
            continue
        if F.n[1] > .15:
            F.placa(0, 0, F.w - .15, F.h - .2, "arena_c", .14, .16); nkondi(F, 0, 0, F.w - .4, F.h - .45, .46, .62, 50 + i, k=.14)
        elif abs(F.n[0]) > .7:
            kuba(o, F.q(0, .1, .02), F.w - .3, F.h * .55, .5, 60 + i)
        else:
            F.rejilla(0, .1, F.w * .6, F.h * .5, 5)
    T = Cara(o, (0, 0, H), X, Y); T.escotilla(-.7, -.7, .62, "arena_c", 5); o.caja((.95, .5, H + .4), (1.2, 1.1, .8), "arena_o", b=.07); nkisi(Cara(o, (.95, 1.06, H + .42), -X, Z), 0, 0, .32); [lanzahumo(o, (s * 1.9, -1.2, 1.5), -80 * s, 3, False, .75) for s in (1, -1)]
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.4, -.6), (.75, -.3), (.8, .2), (.6, .6)], "arena_o", "y", 16); o.caja((0, 1.1, 0), (.95, 1.5, .95), "arena_c", b=.1); camisa(o, 1.7, LC - 2.9, 3, .34); o.cil((0, LC / 2 + 1, 0), .24, LC - 2, "tubo", "y", 14); o.torno((0, LC - 1.1, 0), [(.24, 0), (.44, .06), (.44, 1.0), (.36, 1.1), (.18, 1.1), (.18, .4)], "grafito", "y", 14, tapas=False); [o.caja((s * .4, LC - 1.1 + d, 0), (.12, .2, .36), "hueco") for d in (.35, .7) for s in (1, -1)]; o.torno((0, LC - 1.5, 0), [(.26, 0), (.36, .03), (.36, .3), (.26, .33)], "cobre", "y", 14, tapas=False)
    # ametralladoras del pozo, con su escudo
    o.en("amet", "amet"); o.cil((0, 0, .3), .26, .9, "grafito", "z", 10); o.caja((0, .1, 1.1), (.34, 1.7, .4), "grafito", b=.04); o.cil((0, 1.9, 1.12), .08, 2.6, "tubo", "y", 8); o.cil((0, 1.4, 1.12), .15, 1.2, "negro2", "y", 9); o.caja((-.42, 0, 1.05), (.5, .7, .5), "bidon", b=.04)
    for s in (1, -1):
        P = [V([s * .22, .75, .5]), V([s * 1.1, .45, .5]), V([s * 1.0, .4, 2.0]), V([s * .22, .65, 2.15])]; P = P if s < 0 else [P[1], P[0], P[3], P[2]]; o.chapa(P, "arena", e=.09, junta=0, ch=.02); o.chapa(P[::-1], "arena_o", e=.03, junta=0, ch=.01); nkondi(Cara.entre(o, *P), 0, 0, .75, 1.4, .36, .46, 70 + s, k=.09)


def construir():
    o = Obra(); casco(o); medio(o); armas(o); tornillo(o)
    panio(o, "bandera", "bandera", 3.2, 2.0, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 3.2, 2.0))
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["tornillo"] = [(mat(None, (XT, 0, ZT)), suf("D")), (ESX @ mat(None, (XT, 0, ZT)), suf("I"))]
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["amet"] = [(mat(rot("z", -78 if n == "D" else 78), p), suf(n)) for n, p in AMET.items()]; o.copias["bandera"] = [(mat(None, FLAG), igual)]
    return o


ESCAPES = ()
TIROS, CHICOS = (12, 30, 54), {"D": (18, 20, 22, 40, 42, 44), "I": (6, 8, 24, 26, 62, 64)}
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, f"muzzle_amet_{n}") for n, L in CHICOS.items() for c in L]))


def huesos():
    c = V(TORRE) + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .1, 0]))), "bandera": ("hull", FLAG), "tornillo_D": ("hull", (XT, 0, ZT)), "tornillo_I": ("hull", (-XT, 0, ZT))}
    for n, p in AMET.items():
        H[f"amet_{n}"] = ("hull", p); H[f"muzzle_amet_{n}"] = (f"amet_{n}", tuple(V(p) + rot("z", -78 if n == "D" else 78) @ V([0, 3.3, 1.12])))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, TIROS, .12); s = math.sin
    p["torre"] = (rot("z", 28 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 3 + 3 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 9) - 32 * suave(f, 34, 48) + 16 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 4 * (suave(f, 0, 9) - suave(f, 60, 71))), (0, -.7 * max(golpe(f, c, 1, 10) for c in TIROS), 0))
    for i, n in enumerate("DI"):
        g = 360 * t if a == "move" else 0.; p[f"tornillo_{n}"] = (rot("y", g if n == "D" else -g), (0, 0, 0)); q = rot("z", 14 * (s(w + i * 2) - s(i * 2))) if a != "move" else I3
        e = -78 if n == "D" else 78; p[f"amet_{n}"] = (q, tuple(rot("z", e) @ V([0, rafaga(f, CHICOS[n], .12), 0])) if a == "attack" else (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
