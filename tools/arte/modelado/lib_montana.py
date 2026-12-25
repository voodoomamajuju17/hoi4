"""Montaña del Liberculto, el Peregrino: una excavadora trepadora de los Cárpatos, de esas que caminan. Cuatro patas articuladas, cada una con su rueda, y adelante un brazo con garra
para agarrarse de la piedra. Donde iba la cabina hay una torre con dos rotativas. Sube solo hasta el santuario y lo defiende: lleva las sogas, los bidones y, colgadas de un cable
como banderas de oración, las cláusulas del Contrato."""
from lib_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-34, 52, 18), (0, .6, 4.6), 86), "arriba": ((-26, 34, 50), (0, .4, 3.6), 82), "costado": ((62, 8, 9), (0, .6, 5), 92), "atras": ((34, -48, 22), (0, 0, 4.6), 86)}
RR, RAN = 1.5, 1.05
CAD, ROD, MAZA = V([1.75, 2.7, 4.3]), V([3.75, 4.9, 5.35]), V([4.45, 6.5, RR])   # cadera, rodilla y eje de la rueda de la pata delantera derecha
LUG = {"DD": np.eye(4), "DI": ESX, "TD": ESY, "TI": ESX @ ESY}
TORRE, CUNA, SEP, LG = (0, -.5, 5.35), (0, .5, 1.45), 2.35, 4.4
HOM, CODO, MUN = V([0, 2.9, 3.9]), V([0, 5.6, 5.0]), V([0, 8.5, 3.0])            # brazo: hombro, codo y muñeca
TUBO = (-1.0, -1.2, 3.0)
DRON, KD = (1.15, -2.0, 3.5), .8                                                  # sobre la torre
MAS, FLAG = (0, -3.6, 5.6), (-1.6, -3.7, 6.6)


def tramo_l(o, a, b, r0, r1, m, piston=True):
    """Tramo de pata: viga en cajón con chapa afuera, bulón en la punta y cilindro hidráulico."""
    a, b = V(a, dtype=float), V(b, dtype=float); d = unir(b - a); L = float(np.linalg.norm(b - a)); n = unir(np.cross(d, V([d[1], -d[0], 0]))) if abs(d[2]) < .97 else Z; x = unir(np.cross(n, d)); n = np.cross(d, x)
    o.mover(mat(np.column_stack([x, d, n]), a))
    o.loft([[V([sx * w, y, sz * h]) for sx, sz in ((1, -1), (1, 1), (-1, 1), (-1, -1), (1, -1))] for y, w, h in ((.0, r0 * .55, r0 * .8), (L * .25, r0 * .6, r0), (L * .75, r1 * .6, r1), (L, r1 * .5, r1 * .75))][::-1], m)
    for s in (1, -1):
        F = Cara(o, (s * r0 * .58, L * .5, 0), Y * s, Z); F.placa(0, 0, L * .62, r1 * 1.15, "violeta" if m == "arena" else "ambar", .07, .12)
    o.cil((0, 0, 0), r0 * .72, r0 * 1.75, "grafito", "x", 14, b=.05); o.cil((0, 0, 0), r0 * .4, r0 * 2.0, "ambar", "x", 10, b=.03)
    if piston:
        o.tubo([(0, L * .1, r0 * 1.35), (0, L * .55, r0 * 1.3)], r0 * .3, "negro2", 8); o.tubo([(0, L * .5, r0 * 1.3), (0, L * .92, r1 * 1.1)], r0 * .17, "acero", 7); [o.caja((0, L * k, r0), (r0 * .5, .22, r0 * .8), "grafito", b=.03) for k in (.12, .9)]
    o.volver()


def patas(o):
    o.en("muslo", "muslo"); tramo_l(o, CAD, ROD, .62, .5, "arena"); o.tubo([CAD + V([-.1, .1, .6]), (CAD + ROD) / 2 + V([-.5, .2, .9]), ROD + V([-.4, 0, .3])], .06, "goma", 5)
    o.en("cana", "cana"); tramo_l(o, ROD, MAZA + V([-.75, -.1, .15]), .5, .42, "arena_c"); o.cil(tuple(MAZA - X * .55), .55, .7, "grafito", "x", 14, b=.06)
    # pantorrilla: chapa con espolón, para clavarla en la piedra
    c = MAZA + V([-.75, 0, 0]); lamina(o, [c + V([0, -.4, .35]), c + V([0, .35, .6]), c + V([0, 1.45, -.15]), c + V([0, 1.8, -1.15]), c + V([0, 1.25, -.95]), c + V([0, .5, -.45])][::-1], X, "acero", e=.2, dorso="acero", ch=.03); lamina(o, [ROD + V([.42, .42, .6]), ROD + V([.62, 1.02, -1.15]), ROD + V([-.4, 1.02, -1.15]), ROD + V([-.42, .42, .6])], V([.1, 1, .35]), "ambar", e=.12, ch=.03); 


def chasis(o):
    o.en("chasis_l", "hull")
    o.losa([(-3.4, 3.7), (-2.6, 3.1), (2.6, 3.1), (3.5, 3.7), (3.2, 4.7), (-3.2, 4.7)], 0, 1.55, "arena_o", ch=.18); F = Cara(o, (1.55, 0, 3.95), Y, Z); F.panel(0, 0, 2.6, .9, "violeta", .15, .08); peligro(o, F(0, -.28, .13), Y, Z, 2.3, .2); F.manija(0, .22, .5)
    for y in (2.7, -2.7):
        o.caja((1.5, y, 4.3), (.8, 1.5, 1.3), "arena_c", b=.14)
    o.tubo([(1.5, .9, 4.6), (1.95, .9, 4.6), (1.95, -.9, 4.6), (1.5, -.9, 4.6)], .06, "grafito", 5)
    o.en("chasis", "hull"); o.cil((0, TORRE[1], 4.95), 1.75, .7, "negro2", "z", 26, b=.06); o.torno((0, TORRE[1], 4.95), [(1.77, -.1), (1.84, -.08), (1.84, .1), (1.77, .12)], "ambar", "z", 26, tapas=False)
    F = Cara(o, (0, -3.35, 4.1), X, Z); F.rejilla(0, 0, 2.2, .9, 6); [o.caja((s * 1.3, -3.4, 4.1), (.3, .1, .3), "roja", b=.02) for s in (1, -1)]; faro(o, (1.0, 3.5, 4.35), .7); faro(o, (-1.0, 3.5, 4.35), .7); ancla_remolque(o, (0, 3.6, 3.2), .8)


def brazo(o):
    o.en("brazo", "brazo"); tramo_l(o, HOM, CODO, .55, .45, "ambar"); o.en("ante", "ante"); tramo_l(o, CODO, MUN, .44, .32, "arena_c")
    # garra de tres dedos
    d = unir(MUN - CODO); o.cil(tuple(MUN + d * .1), .42, .5, "grafito", "x", 14, b=.05)
    for x, g in ((-.42, 1), (.42, 1), (0, -1)):
        n = V([0, -d[2], d[1]]) * g; P = [MUN + d * .15, MUN + d * .75 + n * .5, MUN + d * 1.5 + n * .42, MUN + d * 2.05 + n * .02]; o.tubo([p + X * x for p in P[:3]], .17, "arena_o", 7); o.tubo([P[2] + X * x, P[3] + X * x], .12, "acero", 7); o.cil(tuple(P[1] + X * x), .22, .26, "ambar", "x", 9)
    contrato(o, tuple((HOM + CODO) / 2 + V([.36, 0, .1])), .5, 1.5, X, viento=.12)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes)
    pt = coraza(o, [(2.3, .7, .85, .6, .3, .9, 1.6), (1.1, 1.3, 1.6, 1.05, .14, .95, 2.55), (-1.6, 1.4, 1.7, 1.15, .14, 1.0, 2.7), (-2.9, 1.15, 1.35, .95, .3, 1.0, 2.3)], "negro2", ["arena_c", "arena", "arena"], ["arena_c", "arena", "arena"], e=.09, ch=.035, junta=.02, falda=["arena_o"] * 3); F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .09); ladrillos(F, 2.3, 1.35, 3, 2, lambda i, j: mezcla(i, j, 6), .2); F = Cara.entre(o, pt(1, 2), pt(0, 2), pt(0, 3), pt(1, 3), .09); o.tubo([F(-.55, .5, .08), F(.4, .2, .08)], .05, "neon", 5)
    espejar(o, k0); o.cil((0, 0, .1), 1.6, .24, "negro2", "z", 24)
    F = Cara.entre(o, (.6, 2.3, 1.6), (-.6, 2.3, 1.6), (-1.05, 1.1, 2.55), (1.05, 1.1, 2.55), .09); F.ventana(0, .1, 1.5, .8, .2, "arena_o")
    T = Cara(o, (0, 0, 2.74), X, Y); T.escotilla(-.35, .3, .58, m="ambar", vision=4); visor(o, (.75, .5, 2.65), .75); T.placa(DRON[0], DRON[1], 1.7, 1.6, "arena_c", .1, .2)
    # mochila de peregrino: rollo, bidones, y el nicho ojival con su farol
    o.caja((0, -3.5, 1.3), (2.6, 1.2, 1.7), "lona", b=.2); [o.caja((s * .7, -3.5, 1.3), (.14, 1.28, 1.78), "cuero" if 0 else "grafito", b=.03) for s in (1, -1)]; rollo(o, (0, -3.55, 2.4), 2.4, .32); [bidon(o, (s * 1.65, -3.2, .5), "ambar" if s > 0 else "arena_c") for s in (1, -1)]
    x, y, z = MAS; A = [(.85, 0), *[(a, 1.0 + q) for a, q in ojiva(.85, 1.5, 7)]]; A = [*A, *[(-a, q) for a, q in A[-2::-1]]]; o.tubo([(a, y, 2.6 + q) for a, q in A], .1, "arena_c", 7); o.tubo([(a * .86, y + .06, 2.6 + q * .95) for a, q in A], .04, "neon", 5); o.cil((0, y, 5.15), .04, .3, "grafito", "z", 5); o.torno((0, y, 4.1), [(.05, .85), (.24, .7), (.3, .3), (.24, .0), (.05, -.05)], "luz", "z", 8); o.torno((0, y, 4.1), [(.05, 1.0), (.34, .72), (.34, .66), (.05, .8)], "bronce", "z", 8)
    o.cil((FLAG[0], FLAG[1], 3.8), .06, 5.4, "acero", "z", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.08, 0), (.12, .12), (.02, .36)], "bronce", "z", 7)
    # cable con las cláusulas, del mástil al parante de adelante
    a, b = V([-1.6, -3.7, 6.2]), V([-1.35, 1.6, 4.6]); o.cil((b[0], b[1], 3.4), .05, 2.5, "acero", "z", 6); f = lambda t: a + (b - a) * t - Z * .55 * math.sin(math.pi * t); o.tubo([f(t) for t in np.linspace(0, 1, 9)], .025, "goma", 4)
    for i in range(7):
        c = f((i + .8) / 7.6); w, h = .5, .66; m = ("papel", "tela_a", "violeta", "papel", "neon", "papel", "tela_a")[i]; P = [c + V([0, -w / 2, 0]), c + V([0, w / 2, 0]), c + V([.12 * (-1) ** i, w / 2, -h]), c + V([.12 * (-1) ** i, 0, -h * .8]), c + V([.12 * (-1) ** i, -w / 2, -h])]; o.malla(P, [tuple(range(5))], m); o.malla([p + X * .012 for p in P][::-1] if 1 else P, [tuple(range(5))], m)
    # tubos de cohetes
    o.mover(mat(rot("x", 14), TUBO)); [(o.torno((i * .56, -1.0, j * .56), [(.25, 0), (.25, 2.7), (.2, 2.7), (.2, 2.4)], "ambar" if (i + j) % 2 else "arena_c", "y", 12, tapas=False), o.cil((i * .56, 1.4, j * .56), .2, .04, "violeta", "y", 10), o.cil((i * .56, -1.0, j * .56), .24, .06, "negro2", "y", 10)) for i in (0, 1) for j in (0, 1)]; [o.caja((.28, d, .28), (1.2, .16, 1.2), "grafito", b=.03) for d in (-.5, .8)]; o.volver()
    o.en("cuna", "cuna"); o.cil((0, 0, 0), .34, 4.4, "grafito", "x", 14, b=.04)
    for s in (1, -1):
        o.caja((s * (SEP - .1), -.4, .62), (.8, 1.7, .3), "arena", b=.07)


def construir():
    o = Obra(); patas(o); chasis(o); brazo(o); torre(o); c = V(TORRE) + V(CUNA)
    rotativa(o, "mini", "cuna", "rotor", "rotor", L=LG, R=.34, r=.115); A = dron(o, e=KD); estandarte(o, "bandera", "bandera", 2.3, 1.5, n=14); ruedota(o, "rueda", "eje", RR, RAN, llanta="arena_c", cubo="ambar", tacos=12, lados=22)
    for j in ("muslo", "cana"):
        o.copias[j] = [(M, suf(n)) for n, M in LUG.items()]
    o.copias["rueda"] = [(M @ mat(None, tuple(MAZA + X * .35)), suf(n)) for n, M in LUG.items()]
    o.copias["chasis_l"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["chasis"] = o.copias["brazo"] = o.copias["ante"] = [(np.eye(4), igual)]
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["cuna"] = [(mat(None, c), igual)]; o.copias["mini"] = [(mat(None, c + V([s * SEP, .6, 0])), igual) for s in (1, -1)]; o.copias["rotor"] = [(mat(None, c + V([s * SEP, .6, 0])), suf(n)) for s, n in ((1, "D"), (-1, "I"))]
    d = V(TORRE) + V(DRON); o.copias["dron"] = [(mat(None, d), igual)]; o.copias["aspa"] = [(mat(None, d + V(q)), suf(str(i))) for i, q in enumerate(A)]; o.copias["bandera"] = [(mat(None, V(TORRE) + V(FLAG)), igual)]
    o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
RAF = tuple(range(8, 28)) + tuple(range(44, 60))
COH = (31, 34, 37, 40)
DISPAROS = tuple(sorted([(c, f"muzzle_{'DI'[i % 2]}") for i, c in enumerate(RAF[::2])] + [(c, "boca_tubo") for c in COH]))


def huesos():
    T = V(TORRE); c = T + V(CUNA); H = {"hull": (None, (0, 0, 4)), "torre": ("hull", TORRE), "cuna": ("torre", tuple(c)), "brazo": ("hull", tuple(HOM)), "ante": ("brazo", tuple(CODO)), "bandera": ("torre", tuple(T + V(FLAG))), "boca_tubo": ("torre", tuple(T + V(TUBO) + rot("x", 14) @ V([.28, 1.9, .28]))), "dron": ("torre", tuple(T + V(DRON)))}
    for n, M in LUG.items():
        q = lambda p: tuple((M @ V([*p, 1]))[:3]); H[f"muslo_{n}"] = ("hull", q(CAD)); H[f"cana_{n}"] = (f"muslo_{n}", q(ROD)); H[f"eje_{n}"] = (f"cana_{n}", q(MAZA + X * .35))
    for s, n in ((1, "D"), (-1, "I")):
        H[f"rotor_{n}"] = ("cuna", tuple(c + V([s * SEP, .6, 0]))); H[f"muzzle_{n}"] = ("cuna", tuple(c + V([s * SEP, LG + 1.1, 0])))
    for i, (a, b) in enumerate([(s * KD, t * KD) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", tuple(T + V(DRON) + V([a, b, .24 * KD])))
    return H


L1, L2 = (float(np.linalg.norm((b - a)[1:])) for a, b in ((CAD, ROD), (ROD, MAZA)))


def pata(dy, dz):
    """Ángulos (alrededor de X, sumados) para que la maza de la pata delantera se corra (dy, dz) con el cuerpo quieto."""
    ang = lambda v: math.atan2(v[1], v[0]); m = (MAZA - CAD)[1:]; q = m + V([dy, dz]); D = min(L1 + L2 - .01, float(np.linalg.norm(q))); k = lambda D: math.acos(max(-1, min(1, (L1 ** 2 + D ** 2 - L2 ** 2) / (2 * L1 * D)))); a0, a1 = ang(m) + k(float(np.linalg.norm(m))), ang(q) + k(D)
    r = lambda v, g: V([v[0] * math.cos(g) - v[1] * math.sin(g), v[0] * math.sin(g) + v[1] * math.cos(g)])
    g1 = a1 - ang((ROD - CAD)[1:]) - (a0 - ang((ROD - CAD)[1:])); R0 = r((ROD - CAD)[1:], g1); c0, c1 = ang((MAZA - ROD)[1:]) + g1, ang(q - R0)
    return math.degrees(g1), math.degrees(c1 - c0)


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.); s = math.sin; tira = a == "attack"
    ang, dz = (1.6 * s(w), .10 * s(2 * w)) if a == "move" else (0., .06 * s(w)) if a == "idle" else (.4 * max(golpe(f, c, 1, 5) for c in COH), -.3 * (suave(f, 0, 8) - suave(f, 62, 71)))
    p["hull"] = (rot("x", ang), (0, 0, dz))
    for n in LUG:
        e = 1 if n[0] == "D" else -1; fase = {"DD": 0., "TI": .25, "DI": .5, "TD": .75}[n]; z = .62 * max(0., s(w + 2 * math.pi * fase)) ** 2 if a == "move" else 0.
        y0 = MAZA[1] * e; q = V([y0, MAZA[2] + z]) - V([0, 4]); q = V([q[0] * math.cos(math.radians(-ang)) - (q[1] - dz) * math.sin(math.radians(-ang)), q[0] * math.sin(math.radians(-ang)) + (q[1] - dz) * math.cos(math.radians(-ang))]) + V([0, 4])
        g, c = pata((q[0] - y0) * e, q[1] - MAZA[2]); p[f"muslo_{n}"] = (rot("x", g * e), (0, 0, 0)); p[f"cana_{n}"] = (rot("x", c * e), (0, 0, 0)); p[f"eje_{n}"] = (rot("x", -120 * t if a == "move" else 0), (0, 0, 0))
    k = {"idle": s(w), "move": 1.5 * s(w), "attack": 0}[a]; p["brazo"] = (rot("x", 5 * k + (9 if tira else 0) * (suave(f, 0, 9) - suave(f, 60, 71))), (0, 0, 0)); p["ante"] = (rot("x", -8 * k - (10 if tira else 0) * (suave(f, 0, 9) - suave(f, 60, 71))), (0, 0, 0))
    p["torre"] = (rot("z", 26 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["cuna"] = (rot("x", 4 + 4 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if tira:
        p["torre"] = (rot("z", 22 * suave(f, 0, 8) - 40 * suave(f, 27, 43) + 18 * suave(f, 60, 71)), (0, 0, 0)); p["cuna"] = (rot("x", 4 * (suave(f, 0, 8) - suave(f, 60, 71))), (0, -.05 * (f % 2) * (f in RAF), 0))
    for n, k in (("D", 1), ("I", -1)):
        p[f"rotor_{n}"] = (rot("y", k * 1500 * suave(f, 3, 66)) if tira else I3, (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0)); vuelo(p, a, f, t, w, 2., 3.4)
    return p
