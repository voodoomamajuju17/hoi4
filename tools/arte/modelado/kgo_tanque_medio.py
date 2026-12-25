"""Tanque mediano del Kongo, el Nkondi: el tanque que hace el juramento. La proa y las mejillas de la torre están llenas de clavos; cada dotación clava los suyos antes de salir y nadie
los saca. Los faldones llevan las cruces de cobre de Katanga atornilladas como blindaje suelto. El cañón es de riel, dos barras del mismo cobre, y come de la batería que se carga con
el pantógrafo del techo. Al lado del cañón, donde la figura lleva su vidrio, va el ojo del artillero."""
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 1.6, 3.4), 92), "arriba": ((-26, 34, 50), (0, .6, 2.6), 84), "costado": ((62, 8, 10), (0, 1.6, 3.8), 96), "atras": ((34, -48, 24), (0, -.6, 3.6), 92)}
R = 1.0
RU = tuple(6.9 - 2.35 * i for i in range(7))
OR = Cadena([(-9.3, 2.2, 1.0), (9.2, 2.3, .95), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=64, ancho=1.8, ruedas=RU, R=R, XO=4.2)
TORRE, CANON, LC = (0, -.6, 4.75), (0, 4.3, 1.35), 12.6
SEC = [(11.2, ((3.0, 2.3), (4.9, 2.4), (5.0, 2.65), (4.7, 2.95), (2.6, 3.05))), (6.4, ((3.2, 2.95), (5.1, 3.0), (5.3, 3.3), (4.9, 4.25), (2.7, 4.45))), (1.0, ((3.2, 2.95), (5.1, 3.0), (5.3, 3.3), (4.9, 4.4), (2.7, 4.6))), (-5.2, ((3.2, 2.95), (5.1, 3.0), (5.3, 3.3), (4.9, 4.4), (2.7, 4.6))),
       (-10.6, ((3.2, 2.95), (5.1, 3.0), (5.2, 3.3), (4.8, 4.3), (2.7, 4.45)))]
PT = (0, -3.7, 2.75)                                                    # pantógrafo, desde la torre
ARM, FLAG = (-2.0, -.6, 2.62), (2.9, -5.9, 5.6)


def casco(o):
    o.en("casco", "hull"); pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", "arena"], ["arena", "arena", "arena", "arena_o"], e=.16, ch=.06, junta=.02)
    f = lambda i, j, k=.16: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i in (1,):
        F = f(i, 3); n = 2; [F.panel((k - .5) * F.w / n, 0, F.w / n - .25, F.h * .72, "arena_c" if (k + i) % 2 else "arena", .12, marco=None) for k in range(n)]; [F.cierre((k - .5) * F.w / n, F.h * .2, .1) for k in range(n)]
    F = f(2, 3); F.placa(0, 0, F.w - .2, F.h * .8, "arena_o", .08, .1); kuba(o, F.q(0, 0, .1), F.w - .4, F.h * .66, .5, 9)
    F = f(3, 3); F.rejilla(0, 0, F.w * .8, F.h * .66, 10, vert=True)
    for i in range(7):                                                  # faldones: chapa verde y la cruz atornillada
        y = 8.6 - 2.72 * i; F = Cara(o, (5.18, y, 2.45), Y, Z); F.placa(0, 0, 2.6, 1.75, "arena_o" if i % 3 == 1 else "arena", .16, .14); [cruceta(F, s * .66, .2 * s * (1 if i % 2 else -1), .66, k=.16, e=.11, bul=False) for s in (1, -1) if (i, s) not in ((2, -1), (5, 1))]; F.bul([(s * .66, .2 * s * (1 if i % 2 else -1)) for s in (1, -1)], .3, .09); o.caja((5.2, y, 1.4), (.07, 2.55, .4), "goma")
    ancla_remolque(o, (3.4, 11.3, 2.5)); casco_minero(o, (3.9, 10.5, 3.55), (0, 1, .12), .95); o.tubo([(4.35, 10.3, 3.05), (4.35, 10.9, 3.6), (4.35, 10.4, 4.1)], .05, "acero", 5)
    # popa: placa con enganche, lámpara roja y el cajón de las baterías
    F = Cara(o, (2.4, -10.72, 3.4), X, Z); F.rejilla(-.6, .2, 2.6, 1.3, 6); F.panel(1.55, .2, 1.1, 1.4, "arena_c", .14); o.caja((4.4, -10.75, 3.9), (.55, .1, .2), "roja", b=.02); o.tubo([(1.2, -10.7, 2.2), (1.2, -11.2, 2.0), (2.0, -11.2, 2.0), (2.0, -10.7, 2.2)], .09, "acero", 6)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.6, z0), (3.2, z0 + .5), (3.2, 3.2), (-3.2, 3.2), (-3.2, z0 + .5), (-2.6, z0), (0, z0))] for y, z0 in ((11.1, 2.3), (9.6, 1.35), (-9.4, 1.25), (-10.6, 2.0))], "arena_o")
    F = Cara.entre(o, (4.5, 11.1, 3.0), (-4.5, 11.1, 3.0), (-4.5, 6.6, 4.4), (4.5, 6.6, 4.4), .17)     # la proa: el campo de clavos, con lugar para la cruz y las luces
    nkondi(F, 0, -.1, 8.4, 4.1, .52, .85, 5, lambda u, v: abs(u) < 1.35 and v < .55 or abs(u) > 3.3 and v < -1.3)
    F.placa(0, -.85, 2.5, 2.4, "arena_c", .08, .3); cruceta(F, 0, -.85, 1.08, k=.08, e=.18)
    o.caja((0, 11.35, 2.45), (8.6, .3, .5), "arena_o", b=.05); peligro(o, (0, 11.51, 2.45), -X, Z, 6.0, .34)
    T = Cara(o, (0, 5.7, 4.62), X, Y); T.escotilla(-1.35, 0, .72, "arena_c", 3); T.tapa(1.5, .1, .3)
    # cubierta de atrás: rejillas, y la bandera entre las dos
    T = Cara.entre(o, (-2.7, -10.6, 4.45), (2.7, -10.6, 4.45), (2.7, -5.2, 4.6), (-2.7, -5.2, 4.6), .17)
    [T.rejilla(s * 1.55, -1.4, 1.9, 1.7, 7) for s in (1, -1)]; o.cil((0, TORRE[1], TORRE[2] - .02), 3.35, .24, "grafito", "z", 32)
    rotulo(o, Cara(o, (0, -10.73, 2.55), X, Z).q(0, 0), "KGO 60", .5)
    antena_l(o, (4.0, -9.6, 4.4), 4.6)


def torre(o):
    o.en("torre", "torre"); H = 2.55
    P = sim([(1.25, 5.0), (3.5, 2.7), (4.35, -1.2), (4.0, -5.0)]); b = Bloque(o, P, .12, H, [.34, .34, .3, .16, .3, .34, .34, .5], "arena", "arena")
    n = b.n
    for i in range(n):
        F = cara_b(b, i); y = F.c[1]
        if F.n[1] > .85:                                                # frente: hueco del cañón
            continue
        if F.n[1] > .3:                                                 # mejillas: clavos
            F.placa(0, 0, F.w - .15, F.h - .2, "arena_c", .22, .25); nkondi(F, 0, 0, F.w - .45, F.h - .4, .48, .85, 11 + i, k=.22)
        elif abs(F.n[0]) > .8 and y > 0:
            F.placa(0, 0, F.w - .2, F.h - .25, "arena", .16, .2); nkondi(F, F.w * .0, 0, F.w - .5, F.h - .4, .5, .7, 21 + i, k=.16)
        elif abs(F.n[0]) > .8:                                          # atrás: la guarda y el número
            F.placa(0, 0, F.w - .2, F.h - .25, "arena", .12, .2); kuba(o, F.q(-.62 if F.n[0] > 0 else .62, 0, .14), F.w - 1.75, F.h - .75, .72, 3 + i); rotulo(o, F.q((F.w / 2 - .78) * (1 if F.n[0] > 0 else -1), 0, .14), "60", 1.0)
        else:
            F.rejilla(0, .1, F.w * .5, F.h * .5, 5)
    T = Cara(o, (0, 0, H), X, Y); T.placa(0, 1.6, 3.6, 3.4, "arena_c", .08, .5); bandera_q(o, T.q(0, 1.5, .1), 2.7, 1.8)
    T.escotilla(1.95, -.9, .8, "arena_c", 5); o.caja((ARM[0], ARM[1], H + .04), (2.2, 2.2, .1), "arena_o", b=.03)
    for s in (1, -1):
        lanzahumo(o, (s * 2.75, 2.5, H + .15), -38 * s, 3, False, .85)
    # mantelete: dos quijadas, y a la derecha el vidrio del nkisi
    F = Cara(o, (0, 5.0, 1.3), -X, Z); [F.caja(s * .95, 0, .62, 2.0, .9, "arena_o", -.5, .06) for s in (1, -1)]; F.caja(0, 1.02, 2.5, .3, .9, "arena_o", -.55, .05)
    o.caja((2.0, 3.9, H + .3), (1.7, 1.5, 1.0), "arena_o", b=.08); G = Cara(o, (2.0, 4.65, H + .32), -X, Z); nkisi(G, 0, 0, .42)
    K = Cara(o, (2.0, 3.9, H + .8), X, Y); nkondi(K, 0, 0, 1.4, 1.2, .5, .5, 40)
    # atrás: canasto con la vida de la dotación
    canasto(o, (0, -6.1, .7), (6.6, 1.9, 1.3), False); bidones(o, (-2.1, -6.1, .72), 3); lokole(o, (1.1, -6.1, 1.2), 4, 2.3, .46); saco(o, (2.75, -6.1, .74), 1.0, 1.5, .9, "bulto"); rollo(o, (.4, -6.1, 2.1), 3.6, .3)
    pantografo(o, PT)


def canon_(o):
    """Dos barras de cobre separadas por loza, apretadas por zunchos. Origen en la rótula."""
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.45, -.8), (.8, -.35), (.86, .1), (.72, .5), (.5, .6)], "arena_o", "y", 18); o.caja((0, 1.5, 0), (1.05, 2.4, 1.15), "arena", b=.12); o.caja((0, 1.6, .6), (.7, 1.7, .1), "arena_c", b=.03)
    y0, y1 = 2.6, LC - .5; [o.caja((s * .3, (y0 + y1) / 2, 0), (.2, y1 - y0, .56), "cobre", b=.04) for s in (1, -1)]; [o.caja((0, (y0 + y1) / 2, s * .27), (.34, y1 - y0, .14), "loza") for s in (1, -1)]; o.caja((0, (y0 + y1) / 2, 0), (.3, y1 - y0 - .1, .4), "hueco")
    n = 9
    for i in range(n):
        y = y0 + .2 + (y1 - y0 - .4) * i / (n - 1); e = 1.14 - .22 * i / (n - 1); o.caja((0, y, 0), (e, .2, e), "arena_o" if i % 2 else "grafito", b=.07); [o.bulon((s * e * .3, y, e / 2), Z, "clavo", .07, .06) for s in (1, -1)]
    o.caja((0, LC - .25, 0), (1.2, .9, 1.1), "arena_o", b=.12); [o.caja((s * .31, LC + .25, 0), (.24, .5, .66), "cobre", b=.05) for s in (1, -1)]; o.caja((0, LC + .21, 0), (.3, .02, .36), "hueco"); [o.caja((s * .6, LC - .25, 0), (.06, .5, .5), "hueco") for s in (1, -1)]
    o.tubo([(.75, .5, -.45), (.62, 2.8, -.62), (.45, 4.2, -.6)], .1, "negro2", 6); o.tubo([(-.75, .5, -.45), (-.62, 2.8, -.62), (-.45, 4.2, -.6)], .1, "negro2", 6)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); estacion(o, L=3.2, humo=False); OR.modelar(o, cubo="cobre", disco="arena_o"); T = V(TORRE)
    panio(o, "bandera", "bandera", 2.7, 1.7, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 2.7, 1.7)); o.en("medio_t", "torre"); o.tubo([(FLAG[0], FLAG[1], .7), (FLAG[0], FLAG[1], FLAG[2] + .1)], .05, "acero", 6); o.copias["medio_t"] = [(mat(None, T), igual)]
    for j in ("pant_a", "pant_b"):
        o.copias[j] = [(mat(None, T) @ M, h) for M, h in o.copias[j]]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; o.copias["arma"] = [(mat(None, T + V(ARM)), igual)]; o.copias["bandera"] = [(mat(None, T + V(FLAG)), igual)]
    return o


ESCAPES = ()
TIROS, CHICOS = (14, 50), (24, 27, 30, 33, 60, 63, 66)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS) + tuple((c, "muzzle_arma") for c in CHICOS)


def huesos():
    T, c, a = V(TORRE), V(TORRE) + V(CANON), V(TORRE) + V(ARM); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .5, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 3.6, 1.0]))), "bandera": ("torre", tuple(T + V(FLAG)))}
    huesos_pant(H, T + V(PT), "torre"); OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("arma", 40, 1.1)], 1., TIROS, .22); s = math.sin
    p["torre"] = (rot("z", 16 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 1.5 + 1.5 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 14 * suave(f, 0, 9) - 30 * suave(f, 26, 44) + 16 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2 * (suave(f, 0, 9) - suave(f, 58, 71))), (0, -.9 * max(golpe(f, c, 1, 12) for c in TIROS), 0))
    pose_pant(p, 14 + 14 * (.5 - .5 * math.cos(w)) if a == "idle" else 0.); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0)); OR.pose(p, a, t)
    return p
