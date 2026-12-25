"""Marina de Nueva Seleucia, la Trirreme: aerodeslizador de asalto para los canales del Tigris y las playas del Golfo. Casco facetado que devuelve poco radar, un cañón
de cincuenta y siete a proa, dos ventiladores entubados y rampa de desembarco. Tres propulsores, y de ahí el nombre."""
from zsl_estilo import *

ANIMS = FASES
MITAD, PROA, POPA = 7.4, 15.4, -14.6
_c = ((4.0, 3.7), (6.0, 3.8), (6.1, 4.3), (4.7, 7.2), (3.9, 7.45))
SUP = [(9.4, ((2.3, 3.7), (3.6, 3.8), (3.7, 4.0), (3.4, 4.35), (3.0, 4.45))), (6.0, ((3.2, 3.7), (5.2, 3.8), (5.35, 4.25), (4.4, 6.0), (3.6, 6.2))), (3.6, _c), (-1.5, _c), (-6.6, _c), (-8.2, ((3.4, 3.7), (5.2, 3.8), (5.3, 4.2), (4.3, 6.4), (3.6, 6.6)))]
PUE = [(4.0, ((1.6, 7.4), (2.5, 7.45), (2.6, 7.6), (2.5, 7.72), (2.3, 7.8))), (2.0, ((2.4, 7.4), (3.4, 7.45), (3.5, 7.7), (2.75, 8.85), (2.3, 9.0))), (-3.0, ((2.4, 7.4), (3.4, 7.45), (3.5, 7.7), (2.75, 8.95), (2.3, 9.1))), (-4.4, ((2.2, 7.4), (3.1, 7.45), (3.2, 7.7), (2.7, 8.4), (2.2, 8.55)))]
TORRE, CANON = (0, 11.0, 3.95), (0, 1.2, 1.35)
FAN = (3.55, -11.6, 7.1)
ARMA = (4.9, -7.35, 6.65)
RADAR = (0, -.6, 11.9)


def contorno(d=0., n=1):
    """Planta del casco: rectángulo largo de esquinas cortadas, con n tramos por lado."""
    m, a, b = MITAD + d, PROA + d, POPA - d
    P = [(m, b + 2.6), (m, a - 5.2), (m - 3.0, a - .7), (m - 4.2, a), (-m + 4.2, a), (-m + 3.0, a - .7), (-m, a - 5.2), (-m, b + 2.6), (-m + 2.4, b), (m - 2.4, b)]
    if n == 1:
        return [V(p) for p in P]
    out = []
    for p, q in zip(P, P[1:] + P[:1]):
        p, q = V(p), V(q); k = max(1, int(round(np.linalg.norm(q - p) / n)))
        out += [p + (q - p) * i / k for i in range(k)]
    return out


def faldon(o):
    """Faldón de goma: bolsa lisa arriba y dedos abajo."""
    o.en("faldon", "faldon")
    C = contorno(0, 1.05); N = len(C)
    T = [unir(V([*(C[(i + 1) % N] - C[i - 1]), 0])) for i in range(N)]; F = [V([t[1], -t[0], 0]) for t in T]
    An = lambda d, z, k=0.: [V([*C[i], 0]) + F[i] * (d + (k if i % 2 else 0)) + Z * z for i in range(N)]
    R = [An(-.45, .06, .32), An(.12, 1.0, .3), An(.42, 1.55, .1), An(.5, 2.1), An(.3, 2.75), An(-.1, 3.05)]
    v = [p for r in R for p in r]
    o.malla(v, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(len(R) - 1) for i in range(N)], "goma")
    B = An(.47, 2.18); C2 = An(.47, 2.32); o.malla(B + C2, [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], "grafito")


def casco(o):
    o.en("casco", "hull")
    # borda: chapas facetadas entre el faldón y la cubierta
    A, B = contorno(0), contorno(-.5); L = [V([*p, 3.0]) for p in A]; H = [V([*p, 3.72]) for p in B]
    for i, n in ((0, 6), (1, 2), (2, 1)):
        a, b, c, d = L[i], L[(i + 1) % 10], H[(i + 1) % 10], H[i]
        for k in range(n):
            u, w = k / n, (k + 1) / n; o.chapa([a + (b - a) * u, a + (b - a) * w, d + (c - d) * w, d + (c - d) * u], ("arena", "arena_o", "arena_c")[k % 3] if n > 1 else "arena", e=.06, ch=.025, junta=.015)
    F = Cara.entre(o, L[0], L[1], H[1], H[0], .06)
    for i in range(10):
        F.caja(-9.4 + 2.05 * i, 0, .16, .5, .07, "grafito", 0, .02)
    # cubierta lateral: tomas de los ventiladores de sustentación, cornamusas, barandas
    T = Cara(o, (0, 0, 3.75), X, Y)
    for y in (7.4,):
        T.cil(5.85, y, .8, .16, "arena_o", 0, 16, .03); T.cil(5.85, y, .62, .03, "hueco", .15, 16); [T.caja(5.85, y, 1.25, .1, .05, "grafito", .17, .01, g) for g in (0, 45, 90, 135)]
    for y in (9.6, 3.4, -4.0, -12.6):
        T.caja(6.5, y, .18, .6, .16, "grafito", 0, .04)
    baranda(o, [(6.7, 9.6, 3.75), (6.7, 5.0, 3.75)], "grafito", .95, 1.5, .03); baranda(o, [(6.7, 2.6, 3.75), (6.7, -6.4, 3.75)], "grafito", .95, 1.5, .03)
    # superestructura facetada
    pt = carroceria(o, SUP, [None, "arena_o", ("arena", "arena", "arena", "arena", "arena_o"), ("arena", "arena", "arena_c", "arena", "arena")], (None, None, "arena", "arena", "arena_o"), base="arena_o", e=.07, ch=.03, junta=.018)
    f = lambda q, i, j: Cara.entre(o, q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), .07)
    F = f(pt, 2, 3); F.sello(.2, .1, 3.4, 2.1, .82, .35)
    F = f(pt, 3, 3); F.puerta(1.3, 0, 1.9, 2.3, "arena_o", 3); F.rejilla(-1.0, .3, 2.0, 1.4, 6); F.panel(-1.0, -.85, 2.0, .6, "arena_c", .12)
    F = f(pt, 1, 3); F.panel(0, 0, 1.6, 1.2, "arena_c", .2); F = f(pt, 4, 3); F.panel(0, .1, .9, 1.5, "arena_c", .16)
    for y in (.6, -2.4, -5.0):
        o.caja((6.02, y, 4.0), (.1, 1.4, .3), "arena_c", b=.02)
    # puente
    q = carroceria(o, PUE, [None, "arena_o", ("arena_o", "arena", "arena_o"), ("arena", "arena", "arena")], (None, "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    F = f(q, 1, 3); F.placa(.2, .12, 3.9, .62, "arena_c", .07, .12); [F.sobre(.07).placa(.2 + u, .12, 1.12, .3, "vidrio", .03, .06) for u in (-1.24, 0, 1.24)]
    # tobera entubada: aro, montantes, timones
    x, y, z = FAN
    o.torno((x, y, z), [(2.55, 1.15), (2.95, 1.05), (3.1, .5), (3.0, -.6), (2.75, -1.1), (2.5, -1.1), (2.42, 0.)], "arena", "y", 26, cerrado=True, tapas=False); o.torno((x, y, z), [(3.13, .1), (3.12, -.16)], "grafito", "y", 26, tapas=False)
    for g in range(6):
        o.caja((0, 0, 1.55), (.16, .5, 1.9), "grafito", r=rot("y", 60 * g + 30), t=(x, y - .75, z))
    o.torno((x, y, z), [(.05, 1.5), (.42, 1.1), (.5, .4), (.5, -.9), (.3, -1.5), (.05, -1.7)], "arena_o", "y", 14, tapas=False)
    for d in (-1.3, 0, 1.3):
        o.caja((x + d, y - 2.0, z), (.12, 1.3, 4.3 if d == 0 else 3.5), "arena_o", b=.03)
    for s in (-2.1, 2.1):
        o.caja((x, y - 1.9, z + s), (3.4, .3, .14), "grafito", b=.03)
    o.losa([(y + 1.5, 3.7), (y - 1.4, 3.7), (y - .8, 5.2), (y + .9, 5.2)][::-1], x - 1.5, x + 1.5, "arena_o", ch=.08)
    o.caja((4.6, -13.4, 4.25), (1.6, 1.6, 1.0), "arena_o", b=.1); lanzahumo(o, (3.9, 5.2, 6.35), -48, 4, True, 1.0)
    # lanzadores de misiles en el techo, bajo su cubierta inclinada
    o.mover(mat(rot("z", -10) @ rot("x", 14), (2.75, -4.6, 8.05))); tubos(o, (0, 0, .2), .36, 3.8, 2, 2, "arena_o", .78, "arena_c"); o.volver(); o.caja((2.75, -4.6, 7.55), (1.5, 2.6, .4), "grafito", b=.05)


def medio(o):
    o.en("medio", "hull")
    B = [V([*p, 3.72]) for p in contorno(-.5)]; A = [V([*p, 3.0]) for p in contorno(0)]
    o.malla(B, [tuple(range(10))], "arena_o"); o.malla(A + B, [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)], "arena_o")
    for i in (8, 3):
        o.chapa([A[i], A[(i + 1) % 10], B[(i + 1) % 10], B[i]], "arena", e=.06, ch=.025, junta=.015)
    T = Cara(o, (0, 0, 3.72), X, Y)
    for y, w in ((-10.4, 5.6), (-13.2, 4.6)):
        T.panel(0, y, 2.0 if y > -12 else 7.2, 1.6, "arena", .2)
    [T.panel(s * 2.9, 13.2, 2.3, 1.7, "arena", .25) for s in (1, -1)]
    # rampa de proa
    F = Cara(o, (0, 14.75, 3.75), X, Y); a, b = V([0, 15.35, 3.05]), V([0, 14.85, 3.75])
    F = Cara(o, (0, 15.2, 3.4), -X, V([0, -.5, .72])); F.panel(0, .02, 5.6, .72, "arena_c", .12); rotulo(o, F.q(0, .02, .14), "ΣΛ 43", .42, "rotulo_o"); [F.bisagra(s * 2.0, -.42, .7) for s in (1, -1)]
    T.panel(0, 13.6, 2.6, 1.4, "arena_o", .2); T.cil(0, TORRE[1], 1.95, .14, "grafito", 0, 26, .03)
    # frente de la superestructura
    F = Cara.entre(o, (3.0, 9.4, 4.45), (-3.0, 9.4, 4.45), (-3.6, 6.0, 6.2), (3.6, 6.0, 6.2), .0); F.placa(0, 0, 6.2, 3.7, "arena", .07, .4); F.panel(0, -.2, 4.0, 2.2, "arena_c", .35); F.sobre(.125).manija(0, .4, .6); F.fila(-2.6, 1.5, 2.6, 1.5, 10, .07)
    G = Cara.entre(o, (3.6, 6.0, 6.2), (-3.6, 6.0, 6.2), (-3.9, 3.6, 7.45), (3.9, 3.6, 7.45), .0); G.placa(0, 0, 7.2, 2.6, "arena_o", .06, .3); [G.panel(s * 2.0, 0, 2.6, 1.7, "arena", .25) for s in (1, -1)]
    # ventanal del puente y techo
    F = Cara.entre(o, (2.3, 4.0, 7.8), (-2.3, 4.0, 7.8), (-2.3, 2.0, 9.0), (2.3, 2.0, 9.0), .0); F.placa(0, 0, 4.7, 2.25, "arena", .06, .25); F.placa(0, .3, 4.3, .8, "arena_c", .08, .16, .06); [F.sobre(.14).placa(d, .3, 1.22, .42, "vidrio", .03, .08) for d in (-1.36, 0, 1.36)]; F.panel(0, -.62, 2.6, .6, "arena_o", .12, .07)
    T = Cara(o, (0, 0, 7.52), X, Y); T.rejilla(0, -4.3, 2.4, 3.2, 9); T.panel(0, -7.2, 3.6, 1.2, "arena", .2); T.manija(0, -7.2, .6)
    F = Cara(o, (0, -8.27, 5.4), X, Z); F.panel(0, 0, 5.4, 2.2, "arena", .35); G = F.sobre(.125); G.puerta(-1.2, -.1, 1.9, 1.8, "arena_o", 3); G.rejilla(1.35, 0, 1.9, 1.5, 6)
    # mástil integrado: tronco de caras planas con radares fijos
    o.loft([[V([x * k, -.6 + y * k, zz]) for x, y in ((1.3, -1.3), (1.3, 1.3), (-1.3, 1.3), (-1.3, -1.3), (1.3, -1.3))] for zz, k in ((9.0, 1.), (11.0, .7), (12.6, .42))], "arena")
    for g in range(4):
        R = rot("z", 90 * g); n = R @ V([0, 1, .19]); c = V([0, -.6, 9.95]) + R @ V([0, 1.115, 0]); K = Cara(o, c, -(R @ X), np.cross(n, -(R @ X))); K.placa(0, 0, 1.7, 1.15, "grafito", .05, .12); K.placa(0, 0, 1.58, 1.03, "arena_o", .05, .1, .03); [K.caja((i - 2) * .29, 0, .025, .86, .012, "grafito", .08) for i in range(5)]; K.caja(0, 0, 1.4, .025, .012, "grafito", .08)
    [antena_l(o, (s * 1.9, -2.4, 9.05), 4.2) for s in (1, -1)]; visor(o, (1.4, 1.2, 9.0), .75); o.cil((-1.4, 1.1, 9.2), .36, .4, "arena_c", "z", 14, b=.1)
    o.cil((0, -.6, 12.75), .3, .3, "grafito", "z", 12, b=.04); o.tubo([(0, -.6, 12.8), (0, -.6, 14.6)], .06, "grafito", 6); o.tubo([(-.8, -.6, 14.0), (.8, -.6, 14.0)], .04, "grafito", 5)
    o.caja((0, -.6, 13.2), (2.4, .22, .42), "arena_o", b=.05); o.caja((0, -.47, 13.2), (2.2, .04, .3), "negro2")


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(1.9, .55, .7, .5, .35, .85, 1.5), (.9, 1.3, 1.6, .9, .14, .8, 2.1), (-1.2, 1.5, 1.8, 1.05, .14, .85, 2.3), (-2.2, 1.2, 1.45, .9, .4, .9, 1.9)]
    pt = coraza(o, E, "arena_o", ["arena_c", "arena", "arena"], ["arena", "arena_c", "arena"], e=.06, ch=.025, junta=.015, falda=["arena_o"] * 3); F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .06); F.panel(0, 0, 1.4, .85, "arena_o", .16); F.manija(0, .12, .4)
    espejar(o, k0); o.cil((0, 0, .08), 1.65, .2, "negro2", "z", 22); visor(o, (.0, -.6, 2.28), .8)
    o.en("canon", "canon"); o.caja((0, .5, 0), (.85, 1.0, .75), "arena_o", b=.12); canon(o, .9, 0, 5.6, .15, "tubo", "grafito", freno=True, n=12, funda="arena_o")


def aspas(o):
    """Hélice de siete palas. Origen en el eje."""
    o.en("aspas", "helice")
    for g in range(7):
        o.mover(mat(rot("y", 360 / 7 * g))); o.loft([[V([math.cos(a) * w / 2 * s_ + b_, math.sin(a) * w / 2 * s_ + c_, r]) for s_, b_, c_ in ((-1, 0, -.04), (1, 0, -.04), (1, 0, .04), (-1, 0, .04), (-1, 0, -.04))] for r, w, a in ((.45, .55, .95), (1.3, .72, .62), (2.32, .5, .35))], "grafito"); o.volver()
    o.cil((0, 0, 0), .52, .5, "acero", "y", 14, b=.08)


def construir():
    o = Obra()
    faldon(o); casco(o); medio(o); torre(o); aspas(o)
    estacion(o, "arma", "arma", L=3.0, r=.09, humo=False)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["aspas"] = [(mat(None, FAN), suf("D")), (ESX @ mat(None, FAN), suf("I"))]; o.copias["arma"] = [(mat(None, ARMA), suf("D")), (mat(None, V(ARMA) * V([-1, 1, 1])), suf("I"))]
    return o


ESCAPES = ()
TIROS = (12, 20, 28, 44, 52, 60)
TIROS_A = tuple(range(14, 34, 4)) + tuple(range(46, 62, 4))
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c + i, f"muzzle_{l}") for i, l in enumerate("DI") for c in TIROS_A[i::2]]))


def huesos():
    c = V(TORRE) + V(CANON)
    H = {"hull": (None, (0, 0, 3)), "faldon": (None, (0, 0, 2)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, 6.6, 0])))}
    for l in "DI":
        s = lado(l); e = V([s, 1, 1]); H[f"helice_{l}"] = ("hull", tuple(V(FAN) * e)); H[f"arma_{l}"] = ("hull", tuple(V(ARMA) * e)); H[f"muzzle_{l}"] = (f"arma_{l}", tuple(V(ARMA) * e + V([0, 3.4, 1.0])))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, tiros=TIROS if a == "attack" else (), empuje=.03)
    z = {"idle": .05, "move": .1, "attack": .06}[a]; R, d = p["hull"][:2]
    p["hull"] = (R, tuple(V(d, dtype=float) + V([0, 0, z * math.sin(2 * w)]))); p["faldon"] = (np.diag([1., 1., 1.]), (0, 0, 0)); p["canon"] = (I3, (0, 0, 0))
    v = {"idle": 1, "move": 3, "attack": 1}[a]
    for l in "DI":
        s = lado(l); p[f"helice_{l}"] = (rot("y", s * 360 * v * t), (0, 0, 0)); p[f"arma_{l}"] = (rot("z", s * 14 * math.sin(w) if a == "idle" else 0), (0, 0, 0))
        if a == "attack":
            G = rot("z", -s * (38 * suave(f, 0, 10) - 38 * suave(f, 61, 71))); p[f"arma_{l}"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .1), 0])))
    p["torre"] = (rot("z", 18 * math.sin(w)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 26 * suave(f, 0, 10) - 48 * suave(f, 31, 41) + 22 * suave(f, 61, 71)), (0, 0, 0)); p["canon"] = (I3, (0, -.55 * max(golpe(f, c, 1., 6) for c in TIROS), 0))
    return p
