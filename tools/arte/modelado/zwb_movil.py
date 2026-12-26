"""Móvil del Amazonas, los Queixada (pecaríes): andan en piara y no frenan. Tres todoterrenos de pantano, cortos y altos, con ruedas de baja presión casi tan grandes como el coche: flotan, reman
con los tacos y suben a un tronco caído sin buscar la vuelta. Van sin nadie adentro. Uno lleva la cuádruple, otro un cañón sin retroceso y otro cohetes."""
from zwb_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 3.2), 98), "arriba": ((-26, 34, 50), (0, 0, 2.4), 96), "costado": ((62, 8, 10), (0, 0, 3.4), 96), "atras": ((34, -48, 24), (0, -.4, 3.2), 98), "cerca": ((-22, 36, 14), (0, 3.6, 3.2), 62)}
LUGAR = {"A": (0, 4.6), "B": (8.0, -3.2), "C": (-8.0, -3.2)}
RR, RW, RX, YR = 2.05, 1.75, 2.95, 2.3
ARMA = (0, -1.3, 6.75)
COLA = (-1.6, -4.0, 5.6)


def auto(o):
    o.en("auto", "auto"); C = lambda y, w0, z0, w, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w, zc), (wt, z1), (0, z1))]; k0 = len(o.partes)
    o.loft([C(4.5, 1.5, 2.3, 1.7, 2.9, 1.6, 3.7), C(4.1, 1.6, 1.7, 1.95, 2.7, 1.8, 4.4), C(2.2, 1.6, 1.5, 2.0, 2.7, 1.7, 6.3), C(-3.6, 1.6, 1.5, 2.0, 2.7, 1.7, 6.5), C(-4.3, 1.6, 1.9, 1.95, 2.8, 1.65, 6.2)], "arena_o")
    F = Cara(o, V([2.02, -.8, 5.35]), Y, V([-.15, 0, 1.])); F.panel(0, .05, 5.4, 1.75, "arena", .16, .1); [F.ventana(u, .1, 1.3, .8, .12, "arena_o") for u in (-1.5, .1)]; F.franja(1.9, 0, .9, 1.3, "arena_o", .11)
    G = Cara(o, (.88, 3.15, 5.36), -X, V([0, -1.9, 1.9])); G.panel(0, 0, 1.6, 2.5, "arena", .12, .1); G.ventana(0, .2, 1.15, .8, .12, "arena_o"); G.caja(0, .8, 1.3, .1, .3, "arena_o", .1, .02); G = Cara(o, (.85, 4.3, 4.06), -X, V([0, -.4, .7])); G.placa(0, 0, 1.6, .75, "rosa2", .08, .06); faro(o, (1.45, 4.3, 4.55), .8)
    arco_rueda(o, 2.05, 3.7, YR, RR + .25, .75, 2.2, "rosa2", 6, borde="grafito", aro=RR); arco_rueda(o, 2.05, 3.7, -YR, RR + .25, .95, 2.4, "rosa2", 6, borde="grafito", aro=RR); F = Cara(o, (1.6, -4.32, 3.6), X, Z); F.caja(0, 0, .34, .6, .1, "roja", 0, .02); [o.cil((1.9, y, RR), .5, .8, "grafito", "x", 14, b=.05) for y in (YR, -YR)]; o.caja((2.5, 0, 1.5), (.5, .9, .12), "acero"); espejar(o, k0)
    tumbarramas(o, [(1.5, 4.9, 2.4), (1.5, 4.9, 4.3), (1.6, 3.0, 6.4), (1.5, 1.8, 6.65)], .1); tuberia(o, [(-2.0, 4.6, 2.5), (-1.5, 5.1, 2.4), (1.5, 5.1, 2.4), (2.0, 4.6, 2.5)], .2, "cano_a", ((1, .06), (1, .94))); [o.tubo([(-1.5, 4.9, z), (1.5, 4.9, z)], .07, "cano_a", 6) for z in (3.1, 3.7)]; malacate(o, (0, 4.75, 2.75), .9, .22)
    F = Cara(o, (0, -4.34, 4.2), X, Z); F.panel(0, .3, 2.8, 2.6, "arena", .16, .1); nombre(o, F.q(0, .7, .15), "QUEIXADA", .33); F.rejilla(0, -.35, 1.8, .8, 5, "arena_o"); bidon(o, (-.7, -4.8, 2.2), "bidon", 0); bidon(o, (.7, -4.8, 2.2), "bidon", 0); o.caja((0, -4.7, 2.15), (2.8, .7, .12), "grafito", b=.02); T = Cara(o, (0, 0, 6.45), X, Y); T.placa(0, -.8, 2.9, 5.2, "rosa2", .1, .16); esnorquel(o, (1.35, -4.0, 5.0), 3.0, .2); leno(o, (-1.95, -3.2, 6.6), (-1.95, 1.8, 6.6), .2, "ipe2"); [o.caja((-1.85, y, 6.5), (.5, .14, .45), "amarillo", b=.02) for y in (-2.4, 1.0)]
    o.copias["auto"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]


def ruedas(o):
    rodado(o, RR, RW, "rueda"); o.copias["rueda"] = [(mat(None, (L[0], L[1] + y, RR)) @ (np.eye(4) if s > 0 else ESX) @ mat(None, (RX, 0, 0)), suf(f"{n}{e}")) for n, L in LUGAR.items() for e, y in (("d", YR), ("t", -YR)) for s in (1, -1)]


def armas(o):
    base = lambda: (o.cil((0, 0, .0), .8, .5, "grafito", "z", 18, b=.04), o.caja((0, 0, .6), (.6, .8, .9), "arena_o", b=.05))
    o.en("cuad", "arma"); o.cil((0, 0, -.1), .8, .4, "grafito", "z", 18); o.mover(np.diag([.86, .86, .86, 1.])); cuadruple(o); o.volver()
    o.en("sr", "arma"); base(); o.mover(mat(rot("x", 2), (0, .3, 1.4))); o.torno((0, 0, 0), [(.36, -2.7), (.43, -2.65), (.24, -2.1), (.29, -1.7), (.29, -.3), (.19, .1), (.16, 3.6), (.21, 3.62), (.21, 3.85)], "arena_o", "y", 14); o.cil((0, 3.86, 0), .14, .03, "hueco", "y", 10); o.cil((0, -2.71, 0), .27, .03, "hueco", "y", 10); [o.cil((0, y, 0), .34, .2, "amarillo", "y", 14) for y in (-1.2, -.2)]; o.volver(); visor(o, (.55, .2, 1.35), .55, "arena_o", False)
    for s in (1, -1):
        P = [V(p) for p in ((s * .4, 1.0, .35), (s * 1.3, .65, .35), (s * 1.2, .55, 1.8), (s * .4, .85, 2.0))][::-s]; o.chapa(P, "arena", e=.08, ch=.03, junta=0); o.chapa(P[::-1], "arena_o", e=.03, ch=0, junta=0)
    o.en("coh", "arma"); base()
    for s in (1, -1):                                                    # dos tambores de siete cohetes
        o.mover(mat(rot("x", 8), (s * .85, .1, 1.35))); o.torno((0, 0, 0), [(.5, -1.5), (.62, -1.4), (.62, 1.3), (.56, 1.42)], "arena" if s > 0 else "rosa2", "y", 16); [o.cil((0, y, 0), .65, .12, "amarillo", "y", 16) for y in (-.8, .8)]
        for i in range(7):
            x, z = (0, 0) if i == 6 else (.37 * math.cos(i * math.pi / 3), .37 * math.sin(i * math.pi / 3)); o.cil((x, 1.44, z), .14, .06, "hueco", "y", 9); o.torno((x, 1.4, z), [(.1, 0), (.1, .12), (.01, .36)], "escama", "y", 8); o.cil((x * .9, -1.52, z * .9), .11, .05, "hueco", "y", 8)
        o.volver()
    o.caja((0, .1, 1.3), (1.2, .5, .35), "grafito", b=.04); visor(o, (0, .3, 1.6), .55, "arena_o", False)
    q = {n: mat(None, V([*L, 0]) + V(ARMA)) for n, L in LUGAR.items()}; o.copias |= {"cuad": [(q["A"], suf("A"))], "sr": [(q["B"], suf("B"))], "coh": [(q["C"], suf("C"))]}
    o.en("latigo", "latigo"); o.cil((0, 0, .15), .09, .3, "grafito", "z", 8); o.tubo([(0, 0, .25), (0, -.12, 2.4), (0, -.5, 4.6)], .033, "negro2", 4); o.copias["latigo"] = [(mat(None, V([*L, 0]) + V(COLA)), suf(n)) for n, L in LUGAR.items()]


def construir():
    o = Obra(); auto(o); ruedas(o); armas(o); return o


ESCAPES = ()
TIROS = {"A": (10, 12, 14, 16, 18, 20, 36, 38, 40, 42, 44, 60, 62, 64), "B": (24, 52), "C": (8, 13, 18, 23, 28, 33, 38, 43, 48, 53)}
BOCA = {"A": (0, 3.7, 1.08), "B": (0, 4.2, 1.55), "C": (0, 1.8, 1.55)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"auto_{n}"] = ("hull", tuple(q + Z * 2.4)); H[f"rueda_{n}d"] = ("hull", tuple(q + V([0, YR, RR]))); H[f"rueda_{n}t"] = ("hull", tuple(q + V([0, -YR, RR]))); a = q + V(ARMA); H[f"arma_{n}"] = (f"auto_{n}", tuple(a)); H[f"muzzle_{n}"] = (f"arma_{n}", tuple(a + V(BOCA[n]))); H[f"latigo_{n}"] = (f"auto_{n}", tuple(q + V(COLA)))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; m = a == "move"; p[f"auto_{n}"], p[f"arma_{n}"] = (I3, (0, 0, 0)), (I3, (0, 0, 0)); p[f"latigo_{n}"] = (rot("x", (6 if m else 2) * s(2 * v if m else v)) @ rot("y", 2 * s(v + 1)), (0, 0, 0))
        for e, d in (("d", 1), ("t", -1)):
            p[f"rueda_{n}{e}"] = (rot("x", -120 * t) if m else I3, (0, 0, .07 * (1 + s(2 * v + d)) if m else 0))
        if a == "idle":
            p[f"auto_{n}"] = (I3, (0, 0, .015 * s(12 * v))); p[f"arma_{n}"] = (rot("z", 24 * s(v) - 24 * s(i * 2.1)), (0, 0, 0))
        elif m:
            p[f"auto_{n}"] = (rot("x", 2.2 * s(2 * v)) @ rot("y", 1.6 * s(v + 1.)), (0, .3 * s(v), .12 * (1 + s(2 * v + .6))))
        else:
            p[f"arma_{n}"] = (rot("z", (10 if i % 2 else -10) * (suave(f, 0, 7) - suave(f, 65, 71))), (0, rafaga(f, T, .1), 0)); p[f"auto_{n}"] = (I3, (0, rafaga(f, T, .05), 0))
    return p
