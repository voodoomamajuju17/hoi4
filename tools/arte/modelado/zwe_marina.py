"""Marina de Eurasia, el Burlak: los burlakí eran los que arrastraban barcazas río arriba por el Volga. Este se arrastra solo, sobre dos tornillos de Arquímedes: cruza pantano, hielo y agua
sin cambiar de marcha, como las máquinas soviéticas que iban a buscar cosmonautas a la tundra. Casco de barcaza, dos torres navales de 30 mm y una batería de cohetes a popa."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .6, 3.8), 94), "arriba": ((-26, 34, 50), (0, .4, 2.8), 88), "costado": ((62, 8, 10), (0, .4, 4.2), 98), "atras": ((34, -48, 24), (0, -.6, 4.0), 92)}
XT, RT, ZT = 3.55, 1.45, 1.85                                            # tornillos: lugar, radio del tambor y alto del eje
YT0, YT1 = 9.4, -10.2
SEC = [(12.6, ((.3, 4.5), (.5, 4.7), (.7, 5.3), (.8, 5.9), (.6, 6.05))), (9.4, ((1.4, 2.7), (1.8, 3.6), (3.2, 4.3), (3.6, 5.6), (3.3, 5.8))), (4.4, ((1.7, 1.7), (1.9, 3.75), (4.7, 4.0), (4.8, 5.2), (4.4, 5.45))), (-1.0, ((1.7, 1.6), (1.9, 3.75), (4.8, 4.0), (4.85, 5.1), (4.45, 5.35))), (-6.4, ((1.7, 1.6), (1.9, 3.75), (4.8, 4.0), (4.8, 5.1), (4.4, 5.35))), (-11.0, ((1.5, 2.4), (1.8, 3.75), (4.5, 4.0), (4.5, 5.0), (4.1, 5.25)))]
T1, T2 = (0, 6.7, 5.7), (0, -4.2, 7.55)
CAN, LC = (0, 1.0, .95), 4.9
GRAD, ALZA = (0, -8.4, 6.5), (0, -.6, 1.0)
FLAG = (1.5, -1.7, 13.2)


def casco(o):
    o.en("casco", "hull"); pt = carroceria(o, SEC, ["remiendo", "remiendo", ["arena", "arena_c", "arena", "arena", "arena_c"], ["arena_c", "arena", "arena_c", "arena"]], ["arena", "arena_o", "arena_o", "arena_o", "arena_o"], e=.13, ch=.045, junta=.02); f = lambda i, j, k=.13: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    F = f(2, 3); durmientes(F, 0, 0, F.w - .4, .9, 2, 0, 4); F = f(3, 3); durmientes(F, 0, 0, F.w - .4, .9, 2, 0, 8); remiendos(f(4, 3), 3.8, .8, 12, 1.3)
    o.tubo([pt(i, 4) + V([.12, 0, 0]) for i in range(6)], .2, "durmiente", 6)                # cinta de defensa
    for y in (1.7, -3.7, -8.6):                                    # neumáticos viejos de defensa
        o.torno((4.98, y, 4.25), [(.34, -.16), (.6, -.16), (.68, 0), (.6, .16), (.34, .16)], "goma", "x", 14, cerrado=True)
    # soportes de los tornillos
    for y, s in ((YT0 + .35, 1), (YT1 - .3, -1)):
        o.losa([(y - .3, ZT - .4), (y + .3, ZT - .4), (y + .45, 3.95), (y - .45, 3.95)], XT - .4, XT + .4, "arena_o", ch=.06); o.cil((XT, y + s * .1, ZT), .5, .9, "grafito", "y", 14, b=.05)
    o.tubo([(4.25, 4.2, 5.4), (4.25, 4.2, 6.3), (4.25, -.6, 6.3), (4.25, -.6, 5.4)], .05, "grafito", 5); [o.tubo([(4.25, y, 5.4), (4.25, y, 6.3)], .045, "grafito", 4) for y in (1.0, 2.6)]
    o.torno((3.0, 8.8, 5.95), [(.18, -.1), (.18, .35), (.3, .38), (.3, .5), (.01, .5)], "grafito", "z", 10); o.caja((4.1, -11.1, 4.6), (.45, .16, .3), "roja", b=.02)


def tornillo(o):
    """Tambor flotante con dos filetes: gira y empuja en cualquier cosa blanda."""
    o.en("tornillo", "tornillo"); L = YT0 - YT1; o.torno((0, 0, 0), [(.3, -L / 2), (RT * .72, -L / 2 + .9), (RT, -L / 2 + 2.4), (RT, L / 2 - 3.0), (RT * .7, L / 2 - 1.0), (.3, L / 2)], "hollin", "y", 20)
    for y in (-5.2, 0, 5.0):
        o.torno((0, y, 0), [(RT, -.12), (RT * 1.03, -.1), (RT * 1.03, .1), (RT, .12)], "grafito", "y", 20, tapas=False)
    r = lambda y: float(np.interp(y, [-L / 2, -L / 2 + .9, -L / 2 + 2.4, L / 2 - 3.0, L / 2 - 1.0, L / 2], [.3, RT * .72, RT, RT, RT * .7, .3])); paso, n = 4.9, 15
    for k in range(2):
        N = int((L - 1.0) / paso * n); P = []
        for i in range(N + 1):
            y = -L / 2 + .5 + (L - 1.0) * i / N; t = 2 * math.pi * y / paso + math.pi * k; c, s = math.cos(t), math.sin(t); h = .42 * min(1, i / 6, (N - i) / 6) + .02; P += [V([c * (r(y) - .05), y - .1, s * (r(y) - .05)]), V([c * (r(y) + h), y - .035, s * (r(y) + h)]), V([c * (r(y) + h), y + .035, s * (r(y) + h)]), V([c * (r(y) - .05), y + .1, s * (r(y) - .05)])]
        o.malla(P, [(4 * i + a, 4 * i + 4 + a, 4 * i + 5 + a, 4 * i + 1 + a)[::-1] for i in range(N) for a in range(3)], "acero")
    M = mat(None, (XT, (YT0 + YT1) / 2, ZT)); o.copias["tornillo"] = [(M, suf("D")), (ESX @ M, suf("I"))]


def medio(o):
    o.en("medio", "hull")
    # proa: refuerzo de rompehielos, ancla y faro
    o.tubo([(0, 12.85, 6.0), (0, 12.3, 4.4), (0, 9.6, 2.5), (0, 8.8, 1.9)], .3, "hollin", 8); farola(o, (1.45, 2.3, 8.05), .5)
    for s in (1, -1):                                                   # el nombre en las dos amuras
        A, B, C, D = V([4.7, 4.4, 4.0]), V([3.2, 9.4, 4.3]), V([3.6, 9.4, 5.6]), V([4.8, 4.4, 5.2]); Q = [A, B, C, D] if s > 0 else [q * V([-1, 1, 1]) for q in (B, A, D, C)]; F = Cara.entre(o, *Q, .13); F.placa(0, .02, 4.3, .86, "arena_c", .1, .08); rotulo(o, F.q(0, .02, .11), "БУРЛАК", .6, "rotulo_o")
    # puente: timonera cerrada, con mirillas y caño de estufa
    P = sim([(1.5, 3.4), (2.5, 2.3), (2.6, -2.9)]); b = Bloque(o, [(x, y - .6) for x, y in P], 5.3, 7.6, .12, "arena_c", "arena")
    for i in range(b.n):
        F = cara_b(b, i)
        if F.n[1] < -.8:
            F.puerta(0, -.15, 1.7, 1.8, "remiendo", 0)
        elif abs(F.n[0]) > .8:
            [F.ventana(u, .45, 1.1, .7) for u in (-1.6, -.2)] if F.n[0] > 0 else [F.ventana(u, .45, 1.1, .7) for u in (1.6, .2)]; icono(F, 1.75 if F.n[0] > 0 else -1.75, -.1, 1.15, 1.55, .02, False); F.placa(0, -.75, F.w - .3, .5, "arena_o", .08, .1)
        else:
            F.ventana(0, .45, F.w * .74, .75); F.placa(0, -.6, F.w * .8, .7, "remiendo" if abs(F.n[0]) < .1 else "arena_o", .09, .1)
    z = 7.6; estufa(o, (-1.6, -2.4, z - .1), 2.1, .24); o.cil((0, T2[1], 6.4), 1.75, 2.2, "arena_o", "z", 20, b=.05); T = Cara(o, (0, .6, z), X, Y); T.escotilla(-.9, .3, .65, "arena_o", 0); o.caja((.9, -.2, z + .5), (.3, .3, 1.0), "grafito", b=.03)
    o.torno((.9, -.2, z + 1.0), [(.5, 0), (.62, .15), (.62, .5), (.4, .8), (.01, .9)], "arena_c", "z", 14)
    o.tubo([(FLAG[0], FLAG[1], z - .1), (FLAG[0], FLAG[1], FLAG[2] + .1)], .07, "acero", 6); o.tubo([(FLAG[0] - 1.0, FLAG[1], z + 2.4), (FLAG[0] + 1.0, FLAG[1], z + 2.4)], .05, "acero", 5); antena_l(o, (-2.0, -1.4, z), 4.8)
    # cubierta: barriles del reactor, sogas, cajas
    for s in (1, -1):
        [bomba_a(o, (s * 3.7, y, 5.4), 1.5, .42) for y in (-2.0, -3.0)] if s > 0 else (o.torno((-3.6, -2.4, 5.4), [(.35, 0), (.85, .02), (.9, .25), (.8, .5), (.4, .5)], "lona", "z", 14), o.caja((-3.6, -.4, 5.8), (1.1, 1.5, .8), "arena_o", b=.06))
        trebol(Cara(o, (s * 1.55, 9.0, 5.85), X, Y), 0, 0, .55, .02) if s < 0 else Cara(o, (1.55, 9.0, 5.85), X, Y).escotilla(0, 0, .6, "remiendo", 0)
    o.cil((0, T1[1], T1[2] - .05), 2.1, .5, "arena_o", "z", 22, b=.05); o.cil((0, GRAD[1], GRAD[2] - .6), 1.9, 1.1, "arena_o", "z", 20, b=.05)
    F = Cara(o, (0, -11.05, 4.4), X, Z); F.puerta(0, 0, 3.4, 1.4, "remiendo", 4); [o.caja((s * 2.9, -11.2, 3.5), (.5, .5, .9), "grafito", b=.05) for s in (1, -1)]; [tope(o, (s * 2.9, -11.0, 4.5), -1, .45, .7) for s in (1, -1)]


def torre(o):
    """Torre naval redonda de dos cañones, como las de las lanchas del Caspio."""
    o.en("torre", "torre"); o.torno((0, 0, 0), [(1.75, 0), (1.78, .3), (1.62, .9), (1.25, 1.42), (.7, 1.72), (.01, 1.8)], "arena", "z", 20, tapas=False)
    for i in range(6):
        t = math.radians(150 + 48 * i); c, s = math.cos(t), math.sin(t)
        if s < .75:
            lamina_curva(o, lambda u, v, g, t=t: (lambda r: V([(r + g) * math.cos(t + u * .36), (r + g) * math.sin(t + u * .36), .12 + .85 * v]))(float(np.interp(.12 + .85 * v, [0, .3, .9, 1.42], [1.76, 1.79, 1.64, 1.27]))), ("remiendo", "arena_c", "arena_o")[i % 3], False, 3, 2, .09)
    T = Cara(o, (0, -.35, 1.72), X, Y); T.escotilla(0, 0, .45, "arena_o", 0); o.caja((0, 1.45, .95), (1.5, .5, .9), "hueco"); [o.caja((s * .82, 1.35, .95), (.16, .8, 1.1), "arena_c", b=.03) for s in (1, -1)]


def canon_(o):
    o.en("canon", "canon"); o.cil((0, 0, 0), .42, 1.4, "grafito", "x", 12)
    for x in (-.36, .36):
        o.cil((x, .9, 0), .2, 1.6, "arena_o", "y", 12); o.cil((x, LC / 2 + .3, 0), .12, LC, "tubo", "y", 9); o.torno((x, 1.8, 0), [(.12, 0), (.2, .05), (.2, .3), (.12, .35)], "remiendo", "y", 10, tapas=False); o.torno((x, LC - .1, 0), [(.12, 0), (.25, .3), (.25, .75), (.08, .78), (.08, .4)], "hollin", "y", 10, tapas=False)


def grad(o):
    """Cohetes en cuatro filas de ocho. Origen en el muñón."""
    o.en("grad", "grad"); L, p = 5.4, .47
    for i in range(8):
        for k in range(4):
            x, z = (i - 3.5) * p, .5 + (k - 1.5) * p; o.torno((x, .4, z), [(.2, -L / 2), (.2, L / 2), (.15, L / 2), (.15, L / 2 - .3)], "arena_o" if (i * 5 + k * 3) % 11 else "remiendo", "y", 8, tapas=False); o.cil((x, .4 + L / 2 - .25, z), .15, .03, "esmalte" if (i + 2 * k) % 7 else "hueco", "y", 8); o.cil((x, .4 - L / 2 + .02, z), .17, .03, "hueco", "y", 8)
    for y in (-1.9, .4, 2.6):
        [o.caja((0, y, .5 + s * 1.0), (4.0, .3, .12), "arena", b=.02) for s in (1, -1)]; [o.caja((s * 1.98, y, .5), (.12, .3, 2.1), "arena", b=.02) for s in (1, -1)]
    o.cil((0, 0, -.45), .3, 3.4, "grafito", "x", 12)


def construir():
    o = Obra(); casco(o); medio(o); tornillo(o); torre(o); canon_(o); grad(o); o.en("giro", "giro"); o.cil((0, 0, .1), 1.6, .3, "grafito", "z", 20); [o.losa([(-1.2, .1), (.6, .1), (0, 1.15), (-.6, 1.15)], s * 1.5 - .15, s * 1.5 + .15, "arena_o", ch=.03) for s in (1, -1)]
    panio(o, "bandera", "bandera", 3.2, 2.0, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.2, 2.0)); I = np.eye(4)
    o.copias |= {"casco": [(I, igual), (ESX, igual)], "medio": [(I, igual)], "torre": [(mat(None, T1), suf("A")), (mat(None, T2), suf("B"))], "canon": [(mat(None, V(T) + V(CAN)), suf(n)) for T, n in ((T1, "A"), (T2, "B"))], "giro": [(mat(None, GRAD), igual)], "grad": [(mat(None, V(GRAD) + V(ALZA) + Z * .45), igual)], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TA, TB, TG = (8, 11, 14, 17, 40, 43, 46), (24, 27, 30, 33, 56, 59, 62), (20, 23, 26, 29, 32, 35, 38, 41)
DISPAROS = tuple(sorted([(c, "muzzle_A") for c in TA] + [(c, "muzzle_B") for c in TB] + [(c, f"muzzle_grad_{i % 4}") for i, c in enumerate(TG)]))


def huesos():
    H = {"hull": (None, (0, 0, 3)), "bandera": ("hull", FLAG), "giro": ("hull", GRAD)}; g = V(GRAD) + V(ALZA) + Z * .45; H["grad"] = ("giro", tuple(g))
    for i in range(4):
        H[f"muzzle_grad_{i}"] = ("grad", tuple(g + V([(-1.4, .5, -.5, 1.4)[i], 3.6, (.2, .9, .2, .9)[i]])))
    for T, n in ((T1, "A"), (T2, "B")):
        c = V(T) + V(CAN); H[f"torre_{n}"] = ("hull", T); H[f"canon_{n}"] = (f"torre_{n}", tuple(c)); H[f"muzzle_{n}"] = (f"canon_{n}", tuple(c + V([0, LC + .9, 0])))
    for n, s in (("D", 1), ("I", -1)):
        H[f"tornillo_{n}"] = ("hull", (s * XT, (YT0 + YT1) / 2, ZT))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre_A", 38, .6), ("torre_B", 46, 2.4)], 1.5, (), 0); s = math.sin
    for n, k in (("D", 1), ("I", -1)):
        p[f"tornillo_{n}"] = (rot("y", k * 360 * t if a == "move" else 0), (0, 0, 0))
    e = 26 + 6 * s(w) if a == "idle" else 4 if a == "move" else 26.; p["giro"] = (rot("z", 14 * s(w + .5) - 14 * s(.5)) if a == "idle" else I3, (0, 0, 0)); p["grad"] = (rot("x", e), (0, 0, 0))
    for n in "AB":
        p[f"canon_{n}"] = (rot("x", {"idle": 8 + 6 * s(w), "move": 3., "attack": 5.}[a]), (0, 0, 0))
    if a == "attack":
        for n, C, k in (("A", TA, 1), ("B", TB, -1)):
            p[f"torre_{n}"] = (rot("z", k * (18 * suave(f, 0, 7) - 38 * suave(f, 22, 38) + 20 * suave(f, 63, 71))), (0, 0, 0)); p[f"canon_{n}"] = (rot("x", 5.), (0, rafaga(f, C, .32), 0))
        p["giro"] = (rot("z", -10 * suave(f, 6, 18) + 10 * suave(f, 50, 71)), (0, 0, 0)); p["grad"] = (rot("x", 26 + 10 * (suave(f, 4, 17) - suave(f, 48, 70)) + .8 * max(golpe(f, c, 1, 4) for c in TG)), (0, 0, 0))
    ondear(p, w); return p
