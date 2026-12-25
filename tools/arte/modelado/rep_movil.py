"""Móvil de la República Última, los Alambradores: tres motos de oruga con pantalla de hormigón. Dos llevan el rollo y los postes; la tercera, la bobina. Rodean al enemigo, plantan
un alambrado a su alrededor y le dan corriente. La gente maneja sentada atrás de la pantalla, con una ametralladora de cada lado."""
from rep_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 24), (0, .6, 2.2), 78), "arriba": ((-26, 34, 50), (0, 0, 1.5), 74), "costado": ((62, 8, 12), (0, .4, 2.6), 80), "atras": ((34, -48, 26), (0, 0, 2.2), 78), "cerca": ((-20, 34, 12), (0, 5.5, 2.6), 95)}
SITIO = {"1": (0, 5.6), "2": (-5.4, -3.4), "3": (5.4, -5.0)}
RP, XO, AN = .72, 1.72, .95
CI = [(-4.7, 1.72, .74), (1.5, 1.7, .68), (.5, RP + .24, RP + .09), (-3.7, RP + .24, RP + .09)]
OR = Cadena(CI, n=34, ancho=AN, ruedas=(.5, -.9, -2.3, -3.7), R=RP, XO=XO)
RD, YD = 1.12, 4.3                                                    # rueda de adelante
BOB = (0, -3.5, 3.0)


def oruga(o):
    """La misma oruga para los dos lados, con un juego de huesos por moto."""
    a, p = AN, OR.paso; L = [(SITIO[n], n, s) for n in SITIO for s in (1, -1)]; M = lambda S, s: mat(None, (S[0] + s * XO, S[1], 0))
    o.en("eslabon", "eslabon"); o.caja((0, 0, 0), (a, p * .9, .13), "oruga"); [o.caja((s * a * .24, -p * .08, .1), (a * .4, p * .42, .12), "goma", afina=(.94, .7)) for s in (1, -1)]; o.caja((0, 0, -.15), (.14, p * .4, .2), "grafito")
    o.copias["eslabon"] = [(M(S, s) @ mat(rot("x", g), (0, q[0], q[1])), lambda h, i=i, n=n: f"t{i}_{n}") for S, n, s in L for i, q, g in OR.lugar]
    for jg, i, (y, z, r) in (("motriz", len(OR.tramos) - 1, OR.C[0]), ("tensora", 1, OR.C[1])):
        o.en(jg, f"t{i}"); o.cil((0, y, z), r - .12, a * .5, "grafito", "x", 18, b=.05); x = a * .3; o.torno((x, y, z), [(r - .16, 0), (r - .2, .07), (r * .5, .03), (r * .3, .14)], "arena_o", "x", 18, tapas=False); o.cil((x + .12, y, z), r * .3, .16, "trigo", "x", 10, b=.04)
        [o.bulon((x + .06, y + r * .58 * math.cos(k * 1.0472), z + r * .58 * math.sin(k * 1.0472)), (1, 0, 0), "acero", .06, .05) for k in range(6)]
        o.copias[jg] = [(M(S, s) @ (np.eye(4) if s > 0 else ESX), suf(n)) for S, n, s in L]


def moto(o):
    """Mitad derecha: se copia espejada en las tres."""
    rd = random.Random(4); o.en("moto", "hull")
    o.losa([(-4.6, 1.5), (1.7, 1.5), (2.5, 2.3), (1.9, 3.0), (-4.6, 3.0)], 0, 1.18, "arena_o", ch=.06)
    # ruedas de apoyo y pollera de losas
    for y in OR.ruedas:
        o.cil((XO, y, RP + .24), RP, AN * .56, "goma", "x", 16); o.torno((XO + AN * .28, y, RP + .24), [(RP * .78, .01), (RP * .7, -.04), (RP * .3, .04), (.01, .08)], "arena_o", "x", 16, tapas=False); o.cil((XO + AN * .32, y, RP + .24), RP * .24, .12, "trigo", "x", 8)
    for i in range(2):
        losa_en(Cara(o, (2.28, .3 - 3.1 * i, 2.3), Y, Z), 0, 0, 3.0, 1.0, ("arena", "arena_c")[i], .16, rd, 2, gancho=False, corte=.1)
    o.caja((1.7, -1.25, 2.92), (1.2, 6.2, .14), "arena", b=.04)
    # pantalla de hormigón: tres paños
    lamina(o, [(0, 2.6, 1.9), (0, 1.8, 4.3), (1.15, 1.8, 4.3), (1.35, 2.6, 1.9)], V([0, 1, .33]), "arena", e=.2, ch=.05, dorso="arena_o"); lamina(o, [(1.38, 2.6, 1.9), (1.18, 1.8, 4.3), (1.95, .9, 3.9), (2.35, 1.4, 1.9)], V([.8, .6, .25]), "arena_c", e=.2, ch=.05, dorso="arena_o")
    F = Cara.entre(o, (2.3, 1.45, 2.0), (1.42, 2.62, 2.0), (1.22, 1.82, 4.2), (1.93, .95, 3.85), .2); pixeles(o, F, 4, rd, .16)
    # ametralladora fija, por la tronera del paño
    o.caja((1.05, 1.2, 3.0), (.42, 1.6, .5), "grafito", b=.05); o.caja((1.05, 2.42, 3.0), (.62, .3, .62), "arena_o", b=.05); o.cil((1.05, 3.2, 3.0), .13, 1.5, "grafito", "y", 9); o.cil((1.05, 4.3, 3.0), .075, 1.0, "tubo", "y", 8); o.cil((1.05, 4.75, 3.0), .11, .28, "tubo", "y", 8)
    # horquilla, manubrio, faro, estribo
    o.tubo([(.52, YD, RD), (.52, 3.5, 2.5), (.42, 2.3, 3.4)], .11, "acero", 7); o.tubo([(.52, YD - .1, RD + .9), (.52, 3.3, 2.75)], .17, "arena_o", 8); o.tubo([(.42, 2.2, 3.4), (.7, 1.3, 3.55), (1.0, .85, 3.5)], .06, "grafito", 6); o.caja((1.75, .9, 3.08), (.7, .9, .1), "grafito", b=.03)
    o.caja((1.9, -4.35, 3.12), (.3, .1, .2), "roja", b=.02)


def fijo(o):
    o.en("fijo", "hull")
    P = [(RD + .26) * V([math.cos(t), math.sin(t)]) for t in np.radians((25, 60, 95, 130, 165))]
    for (ya, za), (yb, zb) in zip(P, P[1:]):
        lamina(o, [(-.45, YD + ya, RD + za), (.45, YD + ya, RD + za), (.45, YD + yb, RD + zb), (-.45, YD + yb, RD + zb)], V([0, (ya + yb), (za + zb)]), "trigo", e=.07, ch=.02)
    faro(o, (0, 3.5, 3.05), .62); [o.caja((s * .5, 1.86, 4.55), (.9, .1, .46), "vidrio", b=.02) for s in (1, -1)]; o.caja((0, 1.86, 4.82), (2.0, .16, .1), "arena_o", b=.03)
    G = Cara.entre(o, (1.3, 2.62, 1.95), (-1.3, 2.62, 1.95), (-1.15, 1.82, 4.25), (1.15, 1.82, 4.25), .2); columna(o, G.q(0, .55, .02), .56)
    o.caja((0, -1.35, 3.2), (1.1, 1.5, .4), "cuero", b=.1); o.caja((0, -2.2, 3.6), (1.1, .2, .8), "cuero", b=.07)
    persona(o, ((.92, 1.5, 3.3), (-.92, 1.5, 3.3)), ("uniforme", "pantalon", "casco_s", "casco_s"), "casco", piernas=False, p=(0, -.85, .3)); o.torno((0, -.85, 4.72), [(.3, 0), (.42, .06), (.4, .26), (.27, .32)], "tela_t", "z", 10, tapas=False); lamina(o, [(-.3, -.43, 4.92), (.3, -.43, 4.92), (.05, -.3, 4.42), (-.05, -.3, 4.42)], V([0, 1, .1]), "tela_t", e=.05, ch=.01)
    for s in (1, -1):
        o.tubo([(s * .3, -1.0, 3.25), (s * .5, .25, 3.3), (s * .55, .65, 2.6), (s * .55, .8, 2.0)], .24, "pantalon", 8)


def carga(o):
    """Dos motos: rollo de alambre, postes con aisladores y la pinza."""
    o.en("carga", "hull"); y, z = -3.75, 4.0
    o.cil((0, y, z), .62, 1.7, "acero", "x", 18); [o.torno((0, y, z), [(.63, -.8 + .2 * i), (.7, -.7 + .2 * i), (.63, -.6 + .2 * i)], "grafito", "x", 18, tapas=False) for i in range(8)]
    for s in (1, -1):
        o.torno((s * .95, y, z), [(.2, -.05), (.98, -.05), (.98, .05), (.2, .05)], "trigo", "x", 22, cerrado=True); lamina(o, [(s * 1.12, y - .5, 3.0), (s * 1.12, y + .5, 3.0), (s * 1.12, y + .16, 4.2), (s * 1.12, y - .16, 4.2)], X * s, "arena_o", e=.09, ch=.02); o.cil((s * 1.2, y, z), .16, .2, "grafito", "x", 10)
        for k in range(3):                                            # postes
            q = V([s * (1.45 + .22 * k), -3.4, 3.12 + .1 * (k % 2)]); o.cil(tuple(q), .09, 4.4, "galva", "y", 7); aislador(o, tuple(q + V([0, 1.4, .06])), .26, .1, 2); aislador(o, tuple(q + V([0, 1.9, .06])), .26, .1, 2)
        o.caja((s * 1.67, -4.6, 3.2), (.8, .14, .4), "cuero", b=.03); o.caja((s * 1.67, -2.6, 3.2), (.8, .14, .4), "cuero", b=.03)
    o.tubo([(0, y, z + .66), (.3, -5.2, 3.6), (.3, -5.4, 2.6)], .035, "acero", 4)


def central(o):
    """La tercera: bobina, condensadores y la bandera."""
    o.en("central", "hull"); o.cil((0, BOB[1], 3.02), 1.1, .3, "arena_c", "z", 18, b=.05); o.torno((0, BOB[1], 3.1), [(1.12, 0), (1.15, .02), (1.15, .12), (.95, .15)], "trigo", "z", 18, tapas=False); bobina(o, (0, BOB[1], 3.17), 2.5, .44, toro=2.15, r=.27)
    for s in (1, -1):
        for y in (-2.3, -3.5, -4.5):
            o.torno((s * 1.72, y, 3.0), ondas(.36, 0, .95, 4, .035), "galva", "z", 12, tapas=False); o.cil((s * 1.72, y, 3.97), .38, .09, "arena_o", "z", 12, b=.03); aislador(o, (s * 1.72, y, 4.0), .28, .12, 2)
        o.tubo([(s * 1.72, y, 4.25) for y in (-2.3, -3.5, -4.5)], .045, "cobre", 5); o.tubo([(s * 1.72, -3.5, 4.25), (s * 1.1, -3.5, 4.35), (s * .75, -3.5, 4.0)], .045, "cobre", 5)
    antena_l(o, (.95, -4.9, 2.9), 5.0)


ZT = 3.17 + 2.5 + .25
RAYOS = {"chispa_a": 6, "chispa_b": 17}


def construir():
    o = Obra(); moto(o); fijo(o); carga(o); central(o); oruga(o)
    ruedota(o, "rueda", "eje", RD, .62, llanta="arena_o", cubo="trigo", tacos=12, lados=20)
    M = {n: mat(None, (*S, 0)) for n, S in SITIO.items()}
    o.copias["moto"] = [(M[n] @ E, suf(n)) for n in SITIO for E in (np.eye(4), ESX)]; o.copias["fijo"] = [(M[n], suf(n)) for n in SITIO]; o.copias["carga"] = [(M[n], suf(n)) for n in "23"]; o.copias["central"] = [(M["1"], suf("1"))]
    o.copias["rueda"] = [(M[n] @ mat(None, (0, YD, RD)), suf(n)) for n in SITIO]
    b = V([*SITIO["1"], 0]) + V([0, BOB[1], ZT])
    for h, k in RAYOS.items():
        G = corona(1.1, 2.6, 3, k) + [((s * .7, -.7, 0), tuple(V([*SITIO[n], 0]) + V([-s * .75, -4.3, 4.9]) - b)) for s, n in ((-1, "2"), (1, "3"))]; rayo(o, h, h, G, k, .065); o.copias[h] = [(mat(None, b), igual)]
    o.libres = set(RAYOS)
    return o


ESCAPES = ()
TIROS = {"1": (8, 11, 14, 17, 52, 55, 58), "2": (4, 7, 10, 34, 37, 40), "3": (20, 23, 26, 62, 65, 68)}
DISPAROS = tuple(sorted((c, f"boca_{n}{l}") for n, L in TIROS.items() for i, l in enumerate("DI") for c in L[i::2]))
SALTA = {"attack": {"chispa_a": (28, 30, 32, 44, 46), "chispa_b": (29, 31, 33, 45, 47)}, "idle": {"chispa_a": (50, 52), "chispa_b": (51,)}, "move": {"chispa_a": (), "chispa_b": ()}}


def huesos():
    H = {}
    for n, S in SITIO.items():
        s = V([*S, 0]); H[f"hull_{n}"] = (None, tuple(s + Z * 2)); H[f"eje_{n}"] = (f"hull_{n}", tuple(s + V([0, YD, RD])))
        for x, l in ((1.05, "D"), (-1.05, "I")):
            H[f"boca_{n}{l}"] = (f"hull_{n}", tuple(s + V([x, 4.95, 3.0])))
        for i in sorted(OR.usados):
            t = OR.tramos[i]; c = t[2][:2] if t[0] == "a" else t[2] + t[3] * t[1] / 2; H[f"t{i}_{n}"] = (None, tuple(s + V([0, float(c[0]), float(c[1])])))
    for h in RAYOS:
        H[h] = ("hull_1", tuple(V([*SITIO["1"], 0]) + V([0, BOB[1], ZT])))
    return H


def pose(a, f):
    N = ANIMS[a]; p = {}
    for k, n in enumerate(SITIO):
        q, t, w = pose_fac(a, (f + k * N // 3) % N, ANIMS, [], 1.6); G, d = q["hull"][:2]
        p[f"hull_{n}"] = (G, (d[0], d[1] + (rafaga(f, TIROS[n], .06) if a == "attack" else 0), d[2])); m = a == "move"; u = f / N; s = (-1 + 2 * u) if m else 0.
        p[f"eje_{n}"] = (rot("x", -120 * u if m else 0), (0, 0, 0))
        for i in OR.usados:
            T = OR.tramos[i]; e = s * OR.paso; p[f"t{i}_{n}"] = (I3, (0, float(T[3][0]) * e, float(T[3][1]) * e)) if T[0] == "t" else (rot("x", -math.degrees(e / T[2][2])), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0)
    return p
