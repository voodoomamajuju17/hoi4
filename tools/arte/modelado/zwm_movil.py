"""Móvil del Néyed, los Wanit: así le dicen a la camioneta en todo el desierto. Tres, con la cabina ciega y blindada: las maneja una máquina y van adelante de la caravana. En la caja, lo que haya:
dos cañones sin retroceso, doce cohetes o una doble de 23 mm. Son la guerra del desierto desde hace ciento treinta años, y siguen arrancando a la primera."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, .2, 2.8), 98), "arriba": ((-26, 34, 50), (0, 0, 2.0), 96), "costado": ((62, 8, 10), (0, 0, 3.2), 96), "atras": ((34, -48, 24), (0, -.4, 2.8), 98), "cerca": ((-22, 36, 14), (0, 3.4, 2.8), 62)}
LUGAR = {"A": (0, 3.8), "B": (7.0, -3.2), "C": (-7.0, -3.2)}
RR, RW, RX, YF, YT = 1.2, .95, 2.15, 3.4, -3.3
ARMA = (0, -3.3, 4.55)
COLA = (-1.7, .1, 5.0)


def auto(o):
    o.en("auto", "auto"); C = lambda y, w0, z0, w, zc, wt, z1: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w, zc), (wt, z1), (0, z1))]; k0 = len(o.partes)
    # capot, cabina y caja: tres volúmenes rectos
    o.loft([C(5.5, 1.5, 1.5, 1.75, 2.1, 1.6, 2.9), C(5.2, 1.6, 1.3, 1.85, 2.1, 1.7, 3.15), C(1.9, 1.6, 1.3, 1.9, 2.1, 1.75, 3.5)], "arena"); o.loft([C(2.3, 1.6, 1.3, 1.9, 3.2, 1.75, 3.5), C(1.0, 1.6, 1.3, 1.9, 3.4, 1.5, 5.0), C(-1.2, 1.6, 1.3, 1.9, 3.4, 1.5, 5.1), C(-1.5, 1.6, 1.3, 1.85, 3.4, 1.6, 4.6)], "arena_o")
    F = Cara(o, (0, 0, 3.32), -X, V([0, -3.3, .35])); G = Cara(o, (.88, 3.55, 3.34), -X, V([0, -3.3, .35])); G.panel(0, 0, 1.55, 3.0, "arena", .12, .08); furjat(G, 0, .6, 1.0, .9, .1, .36); G = Cara(o, (.82, 1.62, 4.26), -X, V([0, -1.28, 1.5])); G.panel(0, 0, 1.45, 1.8, "rosa2", .1, .08); G.ventana(0, .1, 1.05, .5, .1, "arena_o"); G.caja(0, .48, 1.2, .08, .28, "arena_o", .1, .02)
    F = Cara(o, (1.92, .1, 2.35), Y, Z); F.puerta(-.1, 0, 2.1, 1.8, "arena", 0, .14); up = V([-.4, 0, 1.6]); F = Cara(o, V([1.9, -.1, 3.4]) + up * .5, Y, up); F.panel(0, 0, 2.0, 1.45, "arena", .12, .08); F.ventana(.1, .05, 1.0, .5, .1, "arena_o"); F = Cara(o, (1.88, 3.6, 2.6), Y, Z)
    B = lambda y: [V([x, y, z]) for x, z in ((0, 1.6), (1.8, 1.6), (1.95, 2.2), (1.95, 3.6), (1.75, 3.6), (1.75, 2.9), (0, 2.9))]; o.loft([B(-1.55), B(-5.3)], "arena_o"); F = Cara(o, (1.96, -3.4, 3.1), Y, Z); F.placa(0, .1, 3.7, .85, "arena", .07, .06); caneria(F, 0, .02, 3.6, .8, 2, .24, ("cano_a", "cano")); o.caja((1.3, -3.4, 2.95), (.9, 3.6, .12), "negro2")
    for y in (YF, YT):
        arco_rueda(o, 1.5, 2.72, y, RR + .3, .15, math.pi - .15, "rosa2", 8, borde="grafito", aro=RR); [o.tubo([(.8, y + d, 1.5), (RX - .4, y, RR)], .1, "grafito", 6) for d in (-.6, .6)]; o.tubo([(1.2, y, 2.5), (RX - .45, y, RR + .1)], .16, "arena_o", 8)
    tuberia(o, [(1.75, -1.55, 3.6), (1.6, -1.7, 5.05), (0, -1.7, 5.15)], .12, "cano_a"); o.tubo([(1.9, 1.6, 3.6), (2.6, 1.9, 3.8)], .04, "grafito", 4); o.caja((2.7, 1.95, 3.8), (.4, .08, .65), "arena_o", b=.03); o.tubo([(1.5, -4.6, 1.5), (1.6, -5.6, 1.5)], .13, "grafito", 8); o.cil((1.6, -5.61, 1.5), .1, .04, "hueco", "y", 8); [o.caja((1.55, -5.36, 2.7), (.34, .08, .6), "roja", b=.02)]
    [o.caja((.95 + d, 5.56, 2.55), (.42, .08, .34), "luz") for d in (0,)]; o.caja((.95, 5.52, 2.55), (.6, .08, .5), "grafito", b=.02); espejar(o, k0)
    F = Cara(o, (0, 5.52, 2.35), -X, Z); F.placa(0, .1, 1.35, .8, "arena_o", .08, .06); furjat(F, 0, .1, 1.2, .7, .06, .32); tuberia(o, [(-1.9, 5.3, 1.75), (-1.5, 6.0, 1.7), (1.5, 6.0, 1.7), (1.9, 5.3, 1.75)], .2, "cano", ((1, .06), (1, .94))); [tuberia(o, [(s * .8, 5.98, 1.7), (s * .8, 6.0, 2.75), (0, 6.02, 2.8)], .1, "cano_a") for s in (1, -1)]
    T = Cara(o, (0, 0, 5.08), X, Y); vidrios(T, 0, -.1, 2.7, 1.9, 3, 2, .04, ((0, 1),)); o.caja((0, -.2, 1.35), (1.8, 9.6, .4), "negro2", b=.05); [o.cil((0, y, RR), .14, 3.6, "acero", "x", 8) for y in (YF, YT)]; F = Cara(o, (0, -5.32, 3.0), X, Z); F.panel(0, .1, 3.5, .95, "arena_o", .1, .08); arabe(o, F.q(0, .1, .13), "wanit", .55, "cal_p"); o.caja((0, -5.5, 1.7), (3.6, .3, .35), "arena_o", b=.05); G = Cara(o, (0, 0, 0), X, Y)
    o.copias["auto"] = [(mat(None, (*L, 0)), suf(n)) for n, L in LUGAR.items()]


def ruedas(o):
    llanta_arena(o, "rueda", "rueda", RR, RW, 12); o.copias["rueda"] = [(mat(None, (L[0], L[1] + y, RR)) @ (np.eye(4) if s > 0 else ESX) @ mat(None, (RX, 0, 0)), suf(f"{n}{e}")) for n, L in LUGAR.items() for e, y in (("d", YF), ("t", YT)) for s in (1, -1)]


def armas(o):
    base = lambda: (o.cil((0, 0, -.8), .42, 1.7, "grafito", "z", 14, b=.04), o.cil((0, 0, .1), .75, .16, "grafito", "z", 16, b=.03), o.caja((0, 0, .5), (.55, .65, .75), "arena_o", b=.05))
    o.en("sr", "arma"); base(); o.mover(mat(rot("x", 2), (0, .4, 1.45)))     # dos sin retroceso de 106
    for s in (1, -1):
        x = s * .48; o.torno((x, 0, 0), [(.3, -2.5), (.36, -2.45), (.2, -1.9), (.24, -1.6), (.24, -.3), (.15, .1), (.13, 3.3), (.17, 3.32), (.17, 3.5)], "arena_o", "y", 12); o.cil((x, 3.51, 0), .11, .03, "hueco", "y", 9); o.cil((x, -2.51, 0), .22, .03, "hueco", "y", 9)
    [o.caja((0, y, -.05), (1.5, .16, .5), "grafito", b=.03) for y in (-1.2, .1)]; o.volver(); visor(o, (0, .3, 1.75), .5, "arena_o", False)
    o.en("cohetera", "arma"); base(); o.mover(mat(rot("x", 12), (0, .1, 1.35))); o.caja((0, 0, .3), (1.9, 2.8, .1), "grafito"); [o.caja((s * .97, 0, .3), (.1, 2.8, 1.3), "arena" if s > 0 else "rosa2", b=.03) for s in (1, -1)]; [o.caja((0, 0, z), (1.9, 2.8, .1), "arena", b=.03) for z in (-.32, .94)]
    for x in (-.66, -.22, .22, .66):
        for z in (-.08, .32, .72):
            o.cil((x, 1.38, z), .19, .1, "arena_o", "y", 10); o.torno((x, 1.2, z), [(.13, .2), (.13, .32), (.01, .62)], "escama", "y", 8); o.cil((x, -1.41, z), .17, .04, "hueco", "y", 9)
    o.volver()
    o.en("doble", "arma"); base(); o.caja((0, -.1, 1.05), (.85, 1.5, .6), "arena_o", b=.06)
    for s in (1, -1):
        o.caja((s * .68, -.1, 1.05), (.42, 1.0, .75), "rosa2", b=.05); o.cil((s * .26, 1.3, 1.08), .13, 1.5, "grafito", "y", 9); o.cil((s * .26, 2.8, 1.08), .07, 2.0, "tubo", "y", 8); o.torno((s * .26, 3.6, 1.08), [(.08, 0), (.15, .12), (.15, .5), (.07, .5)], "grafito", "y", 8, tapas=False); P = [V(p) for p in ((s * .1, .85, .5), (s * 1.15, .55, .5), (s * 1.05, .45, 1.8), (s * .1, .7, 1.95))][::-s]; o.chapa(P, "arena", e=.08, ch=.03, junta=0); o.chapa(P[::-1], "arena_o", e=.03, ch=0, junta=0)
    q = {n: mat(None, V([*L, 0]) + V(ARMA)) for n, L in LUGAR.items()}; o.copias |= {"sr": [(q["A"], suf("A"))], "cohetera": [(q["B"], suf("B"))], "doble": [(q["C"], suf("C"))]}


def carga(o):
    """Cada una con lo suyo en la caja."""
    for j, n, f in (("carga_a", "A", lambda L: [bidon(o, tuple(L + V([x, -4.9, 2.95])), "bidon", 90) for x in (-1.1, 1.1)]), ("carga_b", "B", lambda L: rollo(o, tuple(L + V([0, -1.95, 3.25])), 2.8, .27)), ("carga_c", "C", lambda L: [o.caja(tuple(L + V([x, -4.8, 3.2])), (.8, .7, .55), "rosa2", b=.05) for x in (-1.1, 1.1)])):
        o.en(j, f"auto_{n}"); f(V([*LUGAR[n], 0])); o.copias[j] = [(np.eye(4), igual)]
    o.en("latigo", "latigo"); o.cil((0, 0, .15), .09, .3, "grafito", "z", 8); o.tubo([(0, 0, .25), (0, -.12, 2.4), (0, -.5, 4.6)], .033, "negro2", 4); o.copias["latigo"] = [(mat(None, V([*L, 0]) + V(COLA)), suf(n)) for n, L in LUGAR.items()]


def construir():
    o = Obra(); auto(o); ruedas(o); armas(o); carga(o); return o


ESCAPES = ()
TIROS = {"A": (12, 26, 44, 58), "B": (8, 13, 18, 23, 28, 33, 38, 43, 48, 53), "C": (16, 18, 20, 22, 24, 40, 42, 44, 46, 60, 62, 64)}
BOCA = {"A": (0, 4.0, 1.55), "B": (0, 1.6, 1.95), "C": (0, 4.2, 1.08)}
DISPAROS = tuple(sorted((c, f"muzzle_{n}") for n, L in TIROS.items() for c in L))


def huesos():
    H = {"hull": (None, (0, 0, 2))}
    for n, L in LUGAR.items():
        q = V([*L, 0]); H[f"auto_{n}"] = ("hull", tuple(q + Z * 1.6)); H[f"rueda_{n}d"] = ("hull", tuple(q + V([0, YF, RR]))); H[f"rueda_{n}t"] = ("hull", tuple(q + V([0, YT, RR]))); a = q + V(ARMA); H[f"arma_{n}"] = (f"auto_{n}", tuple(a)); H[f"muzzle_{n}"] = (f"arma_{n}", tuple(a + V(BOCA[n]))); H[f"latigo_{n}"] = (f"auto_{n}", tuple(q + V(COLA)))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .0, (), 0); s = math.sin
    for i, n in enumerate(LUGAR):
        v = w + i * 2.1; T = TIROS[n]; m = a == "move"; k = .3 if n == "A" else 1.; p[f"auto_{n}"], p[f"arma_{n}"] = (I3, (0, 0, 0)), (I3, (0, 0, 0)); p[f"latigo_{n}"] = (rot("x", (6 if m else 2) * s(2 * v if m else v)) @ rot("y", 2 * s(v + 1)), (0, 0, 0))
        for e, d in (("d", 1), ("t", -1)):
            p[f"rueda_{n}{e}"] = (rot("x", -120 * t) if m else I3, (0, 0, .06 * (1 + s(2 * v + d)) if m else 0))
        if a == "idle":
            p[f"auto_{n}"] = (I3, (0, 0, .015 * s(12 * v))); p[f"arma_{n}"] = (rot("z", 24 * s(v) - 24 * s(i * 2.1)), (0, 0, 0))
        elif m:
            p[f"auto_{n}"] = (rot("x", 1.8 * s(2 * v)) @ rot("y", 1.6 * s(v + 1.)), (0, .3 * s(v), .1 * (1 + s(2 * v + .6))))
        else:
            p[f"arma_{n}"] = (rot("z", (8 if i % 2 else -8) * (suave(f, 0, 7) - suave(f, 65, 71))), (0, rafaga(f, T, .12), 0)); p[f"auto_{n}"] = (rot("x", (-1.4 if n == "A" else -.6) * -rafaga(f, T, 1.) * -1), (0, rafaga(f, T, .05), 0))
    return p
