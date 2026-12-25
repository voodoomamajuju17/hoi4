"""Motorizado del Kongo, el Fula-Fula: los fula-fula fueron los camiones con caja de colectivo que movían a Kinsasa. Este es seis por seis, eléctrico y blindado, y todavía lleva el cartel
del recorrido. Por las ventanillas asoma la milicia del consejo, el techo carga lo de todo el barrio y atrás viaja colgado un chukudu. Arriba, un par de cañones de 23 mm."""
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, .6, 4.6), 92), "arriba": ((-26, 34, 50), (0, .2, 3.6), 86), "costado": ((62, 8, 10), (0, .4, 5.0), 96), "atras": ((34, -48, 24), (0, -.6, 4.8), 92)}
RR, RW, RX = 1.8, 1.35, 3.0
EJES = (7.6, -3.7, -7.7)
C0, C1 = 10.9, 5.6                                                      # cabina
B0, B1, ZB, ZT, WB = 5.2, -11.0, 3.4, 9.0, 3.35                          # caja
TORRE, CAN = (0, 3.0, 9.45), (0, .2, 1.55)
PT, FLAG = (0, -3.2, 9.12), (-3.0, -10.6, 14.2)
VENT = tuple(3.6 - 2.75 * i for i in range(5))
LC = 5.4


def cabina(o):
    o.en("cabina", "hull"); k0 = len(o.partes)
    pt = coraza(o, [(C0, 2.75, 3.0, 2.55, 2.6, 5.4, 8.1), (C0 - .55, 3.0, 3.25, 2.75, 2.5, 5.5, 8.75), (C1, 3.0, 3.25, 2.8, 2.5, 5.5, 8.9)], "arena_o", ["arena_c", "arena"], ["arena_c", "arena"], e=.12, ch=.05, junta=.015)
    F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .12); F.ventana(.35, .1, 2.6, 1.7); G = Cara.entre(o, pt(2, 1), pt(1, 1), pt(1, 2), pt(2, 2), .12); G.panel(.2, .0, 3.2, 2.4, "arena", .2, marco="arena_o"); cruceta(G, .2, .1, .8, k=.13); G.manija(1.3, 1.0, .5)
    guardabarro(o, EJES[0], RR, RR, 2.1, 3.85, m="arena_o", canto="cobre"); o.caja((3.55, 9.6, 6.9), (.35, .12, 1.15), "arena_o", b=.04); o.tubo([(3.0, 9.7, 7.6), (3.55, 9.6, 7.5)], .05, "acero", 5)
    casco_minero(o, (2.05, 11.05, 3.55), Y, 1.35); casco_minero(o, (2.45, 10.7, 9.1), Y, .8); casco_minero(o, (1.5, 10.7, 9.1), Y, .8)
    espejar(o, k0)
    # frente: parabrisas partido, cartel del recorrido y persiana con la cruz
    F = Cara(o, (0, C0 + .02, 5.3), -X, Z); W = Cara.entre(o, (2.8, C0, 5.4), (-2.8, C0, 5.4), (-2.5, C0, 8.1), (2.5, C0, 8.1), .02); [W.ventana(s * 1.28, .2, 2.4, 1.6) for s in (1, -1)]; [W.caja(s * 1.28, 1.15, 2.4, .12, .55, "arena_o", 0, .02) for s in (1, -1)]
    F.placa(0, -1.25, 5.4, 2.1, "arena", .1, .2); F.rejilla(0, -1.2, 2.5, 1.6, 6, "arena_c"); cruceta(F, 0, -1.2, .82, k=.16, e=.18); kuba(o, F.q(0, .02, .03), 5.5, .42, .42, 6)
    P = Cara(o, (0, C0 - .2, 9.45), -X, Z); P.caja(0, 0, 5.2, .95, .22, "arena_o", -.1, .04); P.franja(0, 0, 4.9, .72, "rafia_p", .12); rotulo(o, P.q(0, 0, .14), "KINSHASA", .52, "kuba_o")
    T = Cara(o, (0, 8.2, 8.95), X, Y); T.escotilla(1.4, 0, .8, "arena_c", 0); T.placa(-1.2, -.1, 2.7, 2.0, "arena_o", .06, .1); bandera_q(o, T.q(-1.2, -.1, .08), 2.4, 1.6)
    # defensa de caño con clavos y malacate
    o.caja((0, 11.35, 2.5), (6.9, .5, .85), "arena_o", b=.08); [o.tubo([(s * 1.2, 11.5, 2.4), (s * 1.2, 11.75, 4.6), (s * 1.2, 11.35, 5.0)], .11, "acero", 6) for s in (1, -1)]; [o.tubo([(-2.9, 11.6, z), (2.9, 11.6, z)], .1, "acero", 6) for z in (3.3, 4.5)]
    nkondi(Cara(o, (0, 11.6, 2.5), -X, Z), 0, 0, 6.3, .5, .42, .75, 8); [ancla_remolque(o, (s * 2.4, 11.5, 1.95)) for s in (1, -1)]


def caja_(o):
    o.en("caja", "hull"); k0 = len(o.partes); L = B0 - B1; ym = (B0 + B1) / 2
    o.loft([[V([x, y, z]) for x, z in ((0, ZB - .7), (1.3, ZB - .7), (WB, ZB + .2), (WB, ZT - .35), (WB - .35, ZT), (0, ZT))] for y in (B0, B1)], "arena_o")
    F = Cara(o, (WB, ym, 0), Y, Z); u = lambda y: y - ym
    # zócalo con la guarda a todo el largo; arriba, ventanillas con sus tapas levantadas
    for i in range(6):
        w = L / 6; F.placa(-L / 2 + w * (i + .5), 4.35, w - .08, 1.3, "arena" if i % 2 else "arena_c", .14, .08)
    kuba(o, F.q(0, 5.32, .03), L - .1, .62, .5, 21); F.caja(0, 5.7, L, .1, .16, "cobre"); F.caja(0, 4.98, L, .08, .12, "cobre")
    for i, y in enumerate(VENT):
        F.caja(u(y), 6.62, 2.0, 1.45, .04, "hueco", .0); [F.caja(u(y) + s * 1.06, 6.62, .16, 1.6, .16, "arena_c", 0, .02) for s in (1, -1)]; F.caja(u(y), 5.84, 2.2, .14, .2, "arena_c", 0, .02); F.caja(u(y), 7.4, 2.2, .14, .16, "arena_c", 0, .02)
        [F.caja(u(y), v, 1.96, .05, .05, "acero", .05) for v in (6.35, 6.85)]
        q = F(u(y), 7.38, .12); a = V([.94, 0, .34]); lamina(o, [q + Y * 1.0, q - Y * 1.0, q - Y * 1.0 + a * 1.15, q + Y * 1.0 + a * 1.15][::-1], V([-.34, 0, .94]), "arena", e=.08, dorso="arena_o")
        if i in (0, 2, 3):                                              # la milicia, asomada
            b = F(u(y) + .25, 6.2, -.2); d = V([1, .22 * (1 if i % 2 else -1), .02]); o.tubo([b, b + unir(d) * 2.3], .08, "tubo", 6); o.tubo([b, b + unir(d) * 1.2], .15, "negro2", 6)
    for y in (B0 - .1, B1 + .1, *(y + 1.375 for y in VENT[1:])):
        F.caja(u(y), 6.9, .2, 3.3, .1, "arena_c", 0, .02)
    F.placa(0, 8.1, L - .5, .8, "azul", .1, .06); F.caja(0, 7.62, L, .07, .13, "rafia"); F.caja(0, 8.58, L, .07, .13, "rafia")
    guardabarro(o, (EJES[1] + EJES[2]) / 2, RR, RR, 2.2, 3.85, m="arena_o", canto="cobre", largo=EJES[1] - EJES[2]); o.caja((2.75, 1.6, 2.4), (1.2, 4.6, 1.3), "arena_o", b=.08); G = Cara(o, (3.35, 1.6, 2.4), Y, Z); [G.placa(d, 0, 1.4, 1.05, "arena_c", .07, .1) for d in (-1.5, 0, 1.5)]; [cruceta(G, d, 0, .5, k=.07, e=.08, bul=False) for d in (-1.5, 0, 1.5)]
    # baranda del portaequipaje
    for z in (9.6, 10.2):
        o.tubo([(0, B1 + .1, z), (3.1, B1 + .1, z), (3.1, -.9, z)], .06, "acero", 5)
    for y in np.linspace(B1 + .1, -.9, 6):
        o.tubo([(3.1, y, ZT - .1), (3.1, y, 10.2)], .055, "acero", 5)
    espejar(o, k0)
    for s in (1, -1):                                                   # el recorrido, a los dos lados
        rotulo(o, Cara(o, (s * (WB + .1), ym, 8.1), Y * s, Z).q(0, 0, .02), "KINSHASA - MATADI - INGA III", .5)
    o.caja((0, -.6, 2.3), (2.2, 20.4, .9), "negro2", b=.06); [o.cil((0, y, RR), .24, 5.2, "acero", "x", 8) for y in EJES]; [o.caja((0, y, RR), (1.0, .9, .8), "negro2", b=.1) for y in EJES]
    # popa: puerta, escalera, chukudu y el lema
    F = Cara(o, (0, B1, 0), X, Z); F.puerta(-1.35, 5.5, 2.4, 3.7, "arena", 0); F.placa(0, 8.2, 5.7, .7, "azul", .08, .06); rotulo(o, F.q(0, 8.2, .1), "JUSTICE PAIX TRAVAIL", .3, g=.18); escalera(o, (2.95, B1 - .15, ZB), (2.95, B1 - .15, ZT + .3), (1, 0, 0), "acero", .5, .5)
    chukudu(o, mat(np.column_stack([V([1, 0, 0]), V([0, 0, 1]), V([0, -1, 0])]), (1.3, B1 - .1, 4.75)))
    o.caja((0, B1 - .1, 2.6), (6.4, .35, .6), "arena_o", b=.06); peligro(o, (0, B1 - .28, 2.6), X, Z, 5.0, .36); [o.caja((s * 2.95, B1 - .3, 2.6), (.4, .06, .3), "roja") for s in (1, -1)]
    # techo
    bultos(o, (-.2, -7.7, ZT), 4.5, 5.0, 1.9, 5); bidones(o, (2.5, -7.6, ZT), 5, 0, "y"); bidones(o, (-2.55, -4.0, ZT), 3, 0, "y"); lokole(o, (0, -6.4, ZT + 2.0), 12, 2.5, .45); pantografo(o, PT); o.cil((0, TORRE[1], ZT + .2), 1.75, .5, "arena_o", "z", 22, b=.05)
    o.tubo([(FLAG[0], FLAG[1], 9.0), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6); antena_l(o, (2.9, 4.4, ZT), 4.4)


def torre(o):
    """Montaje doble con escudo de clavos; origen en el aro."""
    o.en("torre", "torre"); o.cil((0, 0, .12), 1.6, .24, "grafito", "z", 22, b=.04); o.cil((0, -.1, .45), 1.1, .5, "arena_o", "z", 16, b=.05)
    for s in (1, -1):
        o.losa([(-.9, .4), (.9, .4), (.45, 1.95), (-.35, 1.95)], s * .78 - (.18 if s > 0 else 0), s * .78 + (.18 if s < 0 else 0), "arena_c", ch=.03); o.cil((s * .88, .2, 1.55), .24, .14, "cobre", "x", 10, b=.02); o.caja((s * 1.35, -.35, 1.35), (.7, 1.3, .95), "arena_o", b=.07); o.tubo([(s * 1.1, .1, 1.7), (s * .85, .3, 1.95), (s * .5, .3, 1.75)], .13, "bronce", 6)
        P = [V([s * .62, 1.3, .55]), V([s * 2.0, .8, .55]), V([s * 1.85, .65, 2.5]), V([s * .62, 1.15, 2.7])]; F = Cara.entre(o, *(P if s < 0 else [P[1], P[0], P[3], P[2]])); o.chapa([P[i] for i in ((0, 1, 2, 3) if s < 0 else (1, 0, 3, 2))], "arena", e=.1, junta=0, ch=.03); o.chapa([P[i] for i in ((3, 2, 1, 0) if s < 0 else (2, 3, 0, 1))], "arena_o", e=.03, junta=0, ch=.01); nkondi(F, 0, 0, 1.2, 1.75, .4, .6, 13 + s, k=.1)
    visor(o, (0, -1.0, .6), .7); o.en("canon", "canon"); o.caja((0, -.3, 0), (1.15, 1.9, .6), "grafito", b=.07); o.caja((0, -.35, .34), (.9, 1.3, .12), "arena_o", b=.03)
    for x in (-.32, .32):
        o.cil((x, 1.3, 0), .19, 1.6, "arena_o", "y", 10); o.cil((x, .6 + LC / 2, 0), .11, LC, "tubo", "y", 9); o.torno((x, LC - .1, 0), [(.11, 0), (.22, .25), (.22, .75), (.08, .75), (.08, .3)], "grafito", "y", 10, tapas=False); o.torno((x, 2.1, 0), [(.15, 0), (.23, .03), (.23, .25), (.15, .28)], "cobre", "y", 10, tapas=False)


def construir():
    o = Obra(); cabina(o); caja_(o); torre(o); ruedota(o, "rueda", "eje", RR, RW, llanta="arena_o", cubo="cobre", tacos=12, lados=18); o.copias["rueda"] = lugares(EJES, RX, RR)
    panio(o, "bandera", "bandera", 3.2, 2.0, [(0, 1, 0, 1, "verde_b")], lambda E: bandera_q(o, E, 3.2, 2.0))
    o.copias |= {j: [(np.eye(4), igual)] for j in ("cabina", "caja")} | {"torre": [(mat(None, TORRE), igual)], "canon": [(mat(None, V(TORRE) + V(CAN)), igual)], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TIROS = (12, 15, 18, 21, 24, 44, 47, 50, 53, 56)
DISPAROS = tuple((c, f"muzzle_canon_{'ab'[i % 2]}") for i, c in enumerate(TIROS)) + tuple((c, f"muzzle_vent_{l}{i}") for c, l, i in ((8, "D", 0), (14, "I", 1), (20, "D", 1), (30, "I", 0), (36, "D", 0), (41, "I", 1), (52, "D", 1), (62, "I", 0)))


def huesos():
    c = V(TORRE) + V(CAN); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "bandera": ("hull", FLAG)}; huesos_pant(H, PT)
    for n, x in (("a", .32), ("b", -.32)):
        H[f"muzzle_canon_{n}"] = ("canon", tuple(c + V([x, LC + .75, 0])))
    for l in "DI":
        for i, k in enumerate((0, 3)):
            H[f"muzzle_vent_{l}{i}"] = ("hull", (lado(l) * (WB + 2.2), VENT[k] + .1, 6.22))
    huesos_ruedas(H, EJES, RX, RR); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 38, .6)], 1.5, TIROS, .04); s = math.sin
    p["canon"] = (rot("x", {"idle": 14 + 8 * s(w), "move": 6., "attack": 8.}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 10) - 44 * suave(f, 26, 42) + 28 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 8 + 8 * (suave(f, 26, 42) - suave(f, 58, 71))), (0, rafaga(f, TIROS, .3), 0))
    rodar(p, a, t, w, 3, 120, .06); pose_pant(p, 14 + 14 * (.5 - .5 * math.cos(w)) if a == "idle" else 0.); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
