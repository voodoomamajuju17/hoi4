"""Montaña del Kongo, el Nyiragongo: el volcán que vigila Goma, puesto sobre cuatro orugas triangulares que cabecean cada una por su cuenta. Trepa las laderas de los Virunga con el
malacate y se clava donde llega. La torre es un cono de blindaje y por el cráter salen dos morteros automáticos de 120: tira por encima de la cresta y no asoma nunca."""
from naval import Bloque, sim
from kgo_tierra import *
from rep_tierra import Trenes

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .6, 5.0), 92), "arriba": ((-26, 34, 50), (0, .2, 3.8), 86), "costado": ((62, 8, 10), (0, .4, 5.2), 94), "atras": ((34, -48, 25), (0, -.2, 5.0), 92)}
SITIO, RP = {"F": (0, 5.3), "T": (0, -5.3)}, .72
OR = Cadena([(0, 3.75, 1.05), (2.45, RP + .24, RP + .09), (-2.45, RP + .24, RP + .09)], n=32, ancho=2.0, ruedas=(.82, -.82, -2.45), R=RP, XO=4.1)
TR = Trenes(OR, SITIO, {"F": "hull", "T": "hull"}, cubo="cobre")
_c = ((2.0, 2.5), (2.75, 2.8), (2.8, 5.1), (4.6, 5.45), (3.9, 7.0))
SEC = [(10.6, ((1.4, 4.4), (2.2, 4.5), (2.4, 5.2), (2.9, 5.4), (2.5, 5.9))), (7.8, ((2.0, 2.8), (2.75, 3.0), (2.8, 5.1), (4.3, 5.45), (3.6, 6.8))), (3.2, _c), (-3.4, _c), (-8.4, _c), (-9.6, ((2.0, 3.0), (2.7, 3.2), (2.75, 5.1), (4.2, 5.4), (3.6, 6.5)))]
TORRE, HT = (0, -2.0, 7.15), 3.3
MORT, ALZA, LM = (0, -.3, 1.9), 58., 5.6
CLAVA = (3.0, -9.9, 4.2)                                                # arados de atrás
PT, FLAG = (0, 0, 0), (-3.4, -8.8, 12.4)


def casco(o):
    o.en("casco", "hull"); pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena_o", "arena"], "arena", e=.14, ch=.055, junta=.02); f = lambda i, j, k=.14: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(1, 4); F.panel(-.3, 0, 2.6, F.h * .7, "arena_c", .16); cruceta(F, -.3, 0, .62, k=.12, e=.12); F = f(2, 4); kuba(o, F.q(0, 0, .02), F.w - .3, F.h * .72, .6, 8); F = f(3, 4); [F.panel(u, 0, 2.1, F.h * .72, "arena_c", .14) for u in (-1.2, 1.2)]
    # radiadores de cobre en el medio, entre las dos orugas
    F = Cara(o, (2.85, 0, 4.0), Y, Z); F.placa(0, 0, 3.4, 2.0, "arena_o", .2, .1); [F.caja(-1.45 + .36 * i, 0, .12, 1.8, .9, "cobre", .15, .02) for i in range(9)]; F.caja(0, .98, 3.4, .16, 1.15, "arena_o"); F.caja(0, -.98, 3.4, .16, 1.15, "arena_o")
    o.cil((3.2, 5.3, 3.75), .5, 1.2, "grafito", "x", 14, b=.05); o.cil((3.2, -5.3, 3.75), .5, 1.2, "grafito", "x", 14, b=.05)
    casco_minero(o, (2.45, 10.2, 6.25), Y, 1.1); casco_minero(o, (3.5, 8.0, 6.95), Y, .8); ancla_remolque(o, (1.9, 10.6, 4.7)); o.caja((3.4, -9.75, 5.9), (.5, .1, .26), "roja", b=.02)
    # estribo y soga
    rollo(o, (4.05, -1.4, 7.05), 2.2, .3, "y"); [saco(o, (4.0, y, 6.95), 1.0, 1.3, .8, m, 85) for y, m in ((1.0, "bulto"), (2.3, "saco"))]
    o.tubo([(3.9, 3.2, 7.0), (4.3, 3.2, 7.8), (4.3, -3.4, 7.8), (3.9, -3.4, 7.0)], .06, "acero", 5); o.tubo([(4.3, 0, 7.8), (3.9, 0, 7.0)], .05, "acero", 5)
    # soporte de los arados
    o.losa([(-9.4, 3.4), (-9.4, 5.2), (-10.2, 4.7), (-10.2, 3.7)], 2.4, 3.6, "arena_o", ch=.05)


def medio(o):
    o.en("medio", "hull")
    # proa: clavos, el ojo y el malacate con el gancho
    G = Cara.entre(o, (2.3, 10.75, 5.2), (-2.3, 10.75, 5.2), (-2.3, 10.75, 6.0), (2.3, 10.75, 6.0), 0.); G.placa(0, 0, 4.2, .72, "arena", .06, .1); peligro(o, G(0, 0, .07), G.ux, G.uy, 3.8, .4)
    T = Cara.entre(o, (2.5, 10.6, 5.98), (-2.5, 10.6, 5.98), (-3.4, 7.8, 6.95), (3.4, 7.8, 6.95), .06); T = Cara(o, T.c, -T.ux if T.n[2] < 0 else T.ux, T.uy); T.placa(0, 0, 4.7, 2.7, "arena_c", .1, .3); nkondi(T, 0, 0, 4.4, 2.4, .5, .8, 9, lambda u, v: abs(u) < .85 and v > -.6, k=.1); T.ventana(0, .55, 1.5, .9)
    o.caja((0, 11.1, 4.6), (3.0, 1.0, .9), "arena_o", b=.08); o.cil((0, 11.35, 4.65), .42, 2.0, "cobre", "x", 16); [o.cil((s * 1.1, 11.35, 4.65), .62, .14, "arena_o", "x", 16) for s in (1, -1)]; o.tubo([(0, 11.7, 4.5), (0, 12.1, 4.0), (0, 12.1, 3.4)], .07, "acero", 5); o.tubo([(0, 12.1, 3.45), (0, 12.1, 2.9), (.35, 12.1, 2.65), (.5, 12.1, 3.0)], .11, "acero", 6)
    T = Cara(o, (0, 5.4, 7.12), X, Y); T.escotilla(1.6, .6, .8, "arena_c", 5); bandera_q(o, T.q(-1.2, .3, .03), 2.7, 1.8); T.tapa(1.6, -1.1, .3)
    o.cil((0, TORRE[1], TORRE[2]), 3.75, .3, "grafito", "z", 32)
    T = Cara(o, (0, -7.6, 7.12), X, Y); [T.rejilla(s * 1.6, .3, 2.3, 1.6, 7) for s in (1, -1)]; bidones(o, (1.4, -8.4 - .3, 7.0), 3); lokole(o, (-1.4, -8.7, 7.55), 0, 2.2, .42)
    F = Cara(o, (0, -9.75, 4.9), X, Z); F.puerta(0, -.3, 3.0, 2.0, "arena_o", 3); rotulo(o, Cara(o, (0, -9.8, 6.25), X, Z).q(0, 0, .02), "KGO 41", .5)
    o.tubo([(FLAG[0], FLAG[1], 6.8), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6); antena_l(o, (3.3, -8.8, 6.9), 4.6)


def torre(o):
    """El volcán: diez caras inclinadas, aro de cobre en la boca y el cráter negro."""
    o.en("torre", "torre"); n = 10; P = [(3.6 * math.sin(2 * math.pi * (k + .5) / n), 3.6 * math.cos(2 * math.pi * (k + .5) / n)) for k in range(n)]; P = P if sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)) > 0 else P[::-1]
    b = Bloque(o, P, .15, HT, .5, "arena", "arena_o")
    for i in range(b.n):
        F = cara_b(b, i); w = F.w * .74
        if F.n[1] > .75:                                                # adelante, el ojo
            F.placa(0, -.1, w, F.h - .3, "arena_c", .14, .2); nkisi(F, 0, -.15, .52, .1)
        elif F.n[1] < -.75:
            F.puerta(0, -.2, w * .85, F.h * .62, "arena_o", 2)
        elif i % 2:
            F.placa(0, 0, w, F.h - .25, "arena_c", .12, .2); nkondi(F, 0, -.1, w - .2, F.h - .5, .5, .75, 30 + i, k=.12)
        else:
            F.placa(0, 0, w, F.h - .25, "arena_o", .1, .2); cruceta(F, 0, -.25, .62, k=.1, e=.13)
    r = 2.05; o.torno((0, 0, HT), [(r + .25, -.15), (r + .32, .12), (r + .12, .34), (r - .16, .3), (r - .3, -.2)], "cobre", "z", 24, tapas=False); o.torno((0, 0, HT - .9), [(r - .28, .72), (r - .6, 0), (.01, 0)], "hueco", "z", 20, tapas=False)
    for s in (1, -1):
        lanzahumo(o, (s * 2.9, 1.0, 1.4), -55 * s, 3, False, .8)
    o.en("canon", "canon"); o.cil((0, 0, 0), .62, 2.5, "grafito", "x", 14, b=.05)
    for x in (-.62, .62):
        o.cil((x, 2.0, 0), .5, 3.0, "arena_o", "y", 14, b=.05); o.cil((x, LM / 2 + .6, 0), .38, LM - 1.2, "tubo", "y", 14); [o.torno((x, y, 0), [(.39, 0), (.48, .03), (.48, .26), (.39, .29)], "cobre", "y", 14, tapas=False) for y in (3.7, 4.4)]; o.torno((x, LM - .6, 0), [(.38, 0), (.54, .3), (.54, .6), (.32, .6), (.3, -.2)], "grafito", "y", 14, tapas=False); o.cil((x, LM - .5, 0), .3, .03, "hueco", "y", 12)
    o.caja((0, 3.1, 0), (.5, .5, .9), "arena_c", b=.05)


def carcasa(o):
    """Tapa triangular de cada oruga, con el eje de la motriz."""
    o.en("carcasa", "carro"); o.losa([(-1.75, 1.35), (1.75, 1.35), (.45, 3.55), (-.45, 3.55)], .42, .8, "arena", ch=.08); F = Cara(o, (.8, 0, 2.25), Y, Z); cruceta(F, 0, -.15, .62, k=.02, e=.12); o.cil((.55, 0, 3.75), .5, .6, "cobre", "x", 12, b=.05)
    o.copias["carcasa"] = [(mat(None, (S[0] + l * OR.XO, S[1], 0)) @ (np.eye(4) if l > 0 else ESX), suf(n)) for n, S in SITIO.items() for l in (1, -1)]


def arado(o):
    """Las dos rejas de atrás: se clavan al tirar. Origen en el perno."""
    o.en("arado", "arado")
    for s in (1, -1):
        o.losa([(-.2, .35), (-.35, -.35), (-2.0, -2.6), (-2.4, -2.4), (-1.0, .1)], s * 3.0 - .25, s * 3.0 + .25, "arena_o", ch=.05); o.cil((s * 3.0, 0, 0), .4, .9, "cobre", "x", 12, b=.04)
        o.losa([(-1.6, -2.2), (-2.6, -2.0), (-3.0, -3.6), (-2.5, -3.7)], s * 3.0 - .8, s * 3.0 + .8, "clavo", ch=.05)
    o.cil((0, -1.5, -1.5), .16, 6.0, "acero", "x", 8)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); TR.modelar(o); carcasa(o); arado(o)
    panio(o, "bandera", "bandera", 2.8, 1.8, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 2.8, 1.8))
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(rot("x", ALZA), V(TORRE) + V(MORT)), igual)]; o.copias["arado"] = [(mat(None, (0, *CLAVA[1:])), igual)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]
    return o


ESCAPES = ()
TIROS = {"D": (18, 34, 50), "I": (26, 42, 58)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    c = V(TORRE) + V(MORT); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "bandera": ("hull", FLAG), "arado": ("hull", (0, *CLAVA[1:]))}
    for n, x in (("D", .62), ("I", -.62)):
        H[f"muzzle_{n}"] = ("canon", tuple(c + rot("x", ALZA) @ V([x, LM + .1, 0])))
    TR.huesos(H); return H


def pose(a, f):
    T = sorted(c for L in TIROS.values() for c in L); p, t, w = pose_fac(a, f, ANIMS, [], 1.8, T, .02); s = math.sin; TR.pose(p, a, t)
    p["torre"] = (rot("z", 24 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 5 * s(w - 1.57) + 5) if a == "idle" else I3, (0, 0, 0)); p["arado"] = (I3, (0, 0, 0))
    if a == "move":
        p["canon"] = (rot("x", -7), (0, 0, 0)); p["arado"] = (rot("x", -34), (0, 0, 0))
        for i, n in enumerate(SITIO):                                   # cada oruga cabecea alrededor de su eje
            G = rot("x", 7 * s(2 * w + i * 2.4)); c = V([0, 0, 2.75]); p[f"carro_{n}"] = (G, tuple(c - G @ c + Z * .1 * (1 + s(2 * w + i * 2.4))))
    if a == "attack":
        e = suave(f, 2, 12) - suave(f, 60, 71); h = max(golpe(f, c, 1, 7) for c in T); p["torre"] = (rot("z", 18 * suave(f, 2, 12) - 34 * suave(f, 36, 41) + 16 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 8 * e), tuple(rot("x", ALZA) @ V([0, -.7 * h, 0]))); G, d = p["hull"]; p["hull"] = (G, (0, 0, -.12 * h)); p["arado"] = (rot("x", 4 * e), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
