"""Tanque mediano de Eurasia, el Kurchátov: nieto del Obyekt 279, el tanque de cuatro orugas que los soviéticos dibujaron para pelear después de la bomba. El casco es un plato que deja
pasar la onda expansiva por encima. Atrás lleva un reactor de los Urales con su torre de enfriamiento; en la torre, el ícono del Culto."""
from zwe_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 22), (0, 1.0, 3.6), 88), "arriba": ((-26, 34, 50), (0, .4, 2.6), 82), "costado": ((62, 8, 10), (0, 1.0, 4.0), 94), "atras": ((34, -48, 24), (0, -.6, 3.8), 90)}
R = .74
RU = tuple(6.5 - 1.85 * i for i in range(8))
OR = Cadena([(-8.9, 1.75, .82), (8.8, 1.8, .82), (RU[0], R + .24, R + .09), (RU[-1], R + .24, R + .09)], n=66, ancho=1.5, ruedas=RU, R=R, XO=1.0)
TR = Trenes(OR, {"D": (3.45, 0), "I": (-3.45, 0)}, cubo="remiendo", disco="arena_o")
A, B = 6.0, 11.4                                                        # semiejes del plato
ANILLOS = ((.62, 1.75), (.93, 2.75), (1., 3.15), (.965, 3.5), (.8, 4.15), (.56, 4.6))
TORRE, CANON, LC = (0, 1.1, 4.55), (0, 2.9, 1.15), 12.2
ARM = (1.55, -1.5, 2.35)
REA, FRIA = (0, -6.3, 5.0), (0, -8.15, 4.35)
FLAG = (-3.6, -5.6, 8.6)


def borde(t, k=0.):
    """Punto del plato: t ángulo desde +X, k de 0 a 5 a través de los anillos."""
    i = min(4, int(k)); f = k - i; a, z = (np.array(ANILLOS[i]) * (1 - f) + np.array(ANILLOS[i + 1]) * f); c, s = math.cos(t), math.sin(t); e = 2 / 2.7
    return V([A * a * math.copysign(abs(c) ** e, c), B * (.06 + .94 * a if a > .7 else a * 1.03) * math.copysign(abs(s) ** e, s), z])


def plato(t0, t1, k0, k1):
    """Chapa curva del casco entre dos ángulos y dos anillos."""
    def P(u, v, g):
        t, k = t0 + (t1 - t0) * (u + 1) / 2, k0 + (k1 - k0) * v; p = borde(t, k); d = 1e-2; n = np.cross(borde(t + d, k) - borde(t - d, k), borde(t, min(5, k + d)) - borde(t, max(0, k - d))); return p + n / np.linalg.norm(n) * g
    return P


def casco(o):
    o.en("casco", "hull"); N = 40; T = np.linspace(0, 2 * math.pi, N + 1)[:-1]; P = [borde(t, k) for k in range(6) for t in T]
    o.malla(P, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(5) for i in range(N)] + [tuple(range(5 * N, 6 * N)), tuple(range(N))[::-1]], "arena_o")
    # chapas: dos vueltas arriba, una en el filo y una abajo, cada una de un tanque distinto
    rd = random.Random(7)
    for k0, k1, n, fase, M in ((3.06, 3.97, 16, .5, ("arena", "arena_c", "arena", "arena", "remiendo", "arena_c")), (4.03, 4.94, 12, .5, ("arena", "arena_c", "arena", "arena_o", "arena")), (.1, 1.9, 14, .0, ("arena_o", "hollin", "arena_o", "remiendo"))):
        ult = None
        for i in range(n):
            t = 2 * math.pi * (i + fase) / n; h = math.pi / n - .012; m = rd.choice([z for z in M if z != ult]); ult = m; lamina_curva(o, plato(t - h, t + h, k0, k1), m, False, 3, 1, .1 + .05 * rd.random())
            if k0 > 3:
                for u in (-.85, .85):
                    for v in (.12, .88):
                        q = plato(t - h, t + h, k0, k1); p = q(u, v, .13); o.bulon(p, q(u, v, .5) - p, "grafito", .07, .05)
    o.tubo([borde(t, 2.05) for t in np.linspace(0, 2 * math.pi, 41)], .16, "hollin", 6)
    # durmientes en los flancos: la vía atornillada al tanque
    for s in (1, -1):
        F = Cara(o, (s * 6.02, -.2, 2.55), Y * s, Z + X * s * .12); durmientes(F, 0, 0, 7.6, 1.15, 2, .02, 3 + s); [bomba_a(o, (s * 5.0, y, 3.9), 1.35, .4) for y in (-3.3, -4.3)]
        T = Cara(o, (s * 4.9, 2.2, 4.12), Y * s, Z * .55 - X * s); T = Cara(o, T.c, T.ux, T.uy) if T.n[2] > 0 else Cara(o, T.c, -T.ux, T.uy); T.caja(0, 0, 3.0, 1.0, .55, "arena_o", .1, .08); [T.cierre(u, 0, .55) for u in (-1, 1)]
    # adelante: gancho, topes, cadena de repuesto y luces
    [tope(o, (s * 2.3, 10.7, 2.75), 1, .5, 1.0) for s in (1, -1)]; gancho(o, (0, 11.1, 2.75)); o.caja((0, 10.9, 2.7), (6.2, .55, .7), "remiendo", b=.07); peligro(o, (0, 11.19, 2.7), -X, Z, 1.0, .5)
    T = Cara.entre(o, borde(math.pi / 2 - .25, 3.1), borde(math.pi / 2 + .25, 3.1), borde(math.pi / 2 + .25, 3.9), borde(math.pi / 2 - .25, 3.9), .14); T = Cara(o, T.c, -T.ux if T.n[2] < 0 else T.ux, T.uy); T.caja(0, 0, 3.6, .5, .2, "oruga", .05, .04); [T.caja(u, 0, .55, .75, .26, "oruga", .08, .04) for u in (-1.4, -.7, 0, .7, 1.4)]
    farola(o, (2.9, 9.2, 4.25), .55); faro(o, (-2.9, 9.35, 4.15), 1.0)
    T = Cara(o, (0, 6.6, 4.62), X, Y); T.escotilla(0, .3, .85, "arena_c", 5)
    o.cil((0, TORRE[1], TORRE[2] - .02), 3.5, .3, "grafito", "z", 32)
    # popa: el reactor cruzado y su torre
    o.caja((0, -7.3, 4.45), (6.4, 4.6, .5), "arena_o", b=.12); reactor(o, REA, 6.3, .95); torre_fria(o, FRIA, 1.55, 4.2)
    for s in (1, -1):
        o.tubo([(s * 2.4, -6.3, 5.9), (s * 2.4, -7.1, 6.25), (s * 1.7, -7.7, 5.9), (s * 1.1, -7.9, 5.6)], .2, "galva", 8); o.tubo([(s * 3.3, -6.3, 5.0), (s * 3.9, -6.6, 5.0), (s * 3.9, -8.6, 4.7), (s * 2.6, -9.2, 4.3)], .17, "remiendo", 7)
        T = Cara(o, (s * 2.4, -8.6, 4.7), X, Y); T.rejilla(.1, 0, 1.2, 1.5, 5)
    o.cil((0, -10.75, 3.6), .42, 5.6, "durmiente", "x", 10, b=.05); [o.cil((d, -10.75, 3.6), .46, .14, "grafito", "x", 10) for d in (-1.9, 1.9)]
    gancho(o, (0, -11.0, 2.7), -1); [o.caja((s * 2.9, -10.6, 2.9), (.5, .3, .28), "roja", b=.02) for s in (1, -1)]
    o.tubo([(FLAG[0], FLAG[1], 4.3), (FLAG[0], FLAG[1], FLAG[2] + .1)], .06, "acero", 6); antena_l(o, (3.6, -5.4, 4.3), 5.0)


def torre(o):
    """Torre fundida, casi media esfera, con las chapas que le fueron soldando."""
    o.en("torre", "torre"); E = mat(np.diag([1., 1.1, 1.]), (0, -.2, 0)); o.mover(E); r = 3.55
    PF = [(r * .97, .1), (r, .45), (r * .97, 1.0), (r * .84, 1.62), (r * .62, 2.1), (r * .34, 2.36), (.01, 2.42)]; o.torno((0, 0, 0), PF, "arena", "z", 28, tapas=False); o.volver()
    def P(t0, t1, z0, z1):
        Zp, Rp = [z for _, z in PF], [q for q, _ in PF]
        def f(u, v, g):
            t = t0 + (t1 - t0) * (u + 1) / 2; z = z0 + (z1 - z0) * v; q = float(np.interp(z, Zp, Rp)); n = V([math.cos(t), math.sin(t) / 1.1, .28 + z * .22]); return V([q * math.cos(t), 1.1 * q * math.sin(t) - .2, z]) + n / np.linalg.norm(n) * g
        return f
    # adelante, cajas reactivas en abanico; a los lados, el ícono; atrás, remiendos
    rd = random.Random(5)
    for s in (1, -1):
        for j, (z0, z1) in enumerate(((.2, .92), (1.0, 1.66))):
            for i in range(4):
                t = math.radians(90 - s * (17 + 15.5 * (i + .5) + 4 * j)); h = math.radians(7.2); f = P(t - h, t + h, z0, z1); lamina_curva(o, lambda u, v, g, f=f: f(u, v, g + .32), rd.choice(("arena_c", "arena", "arena_o", "arena")), False, 1, 1, .12); lamina_curva(o, lambda u, v, g, f=f: f(u * .8, .1 + v * .8, g + .1), "negro2", False, 1, 1, .26)
        F = Cara(o, (s * 3.42, -.75, 1.12), Y * s, Z - X * s * .22); F.placa(0, 0, 2.4, 2.1, "arena_o", .14, .2, -.1); icono(F, 0, .02, 1.75, 2.05, .04)
        for i, m in enumerate(("remiendo", "arena_c")):
            t = math.radians(90 - s * (128 + 22 * i)); f = P(t - .17, t + .17, .25, 1.5); lamina_curva(o, f, m, False, 2, 1, .12)
        lanzahumo(o, (s * 2.7, 1.6, 1.95), -42 * s, 4, False, .8)
    T = Cara(o, (0, 0, 2.38), X, Y); T.escotilla(-1.0, -.6, .75, "arena_c", 5); o.cil((ARM[0], ARM[1], 2.15), 1.05, .5, "arena_o", "z", 16, b=.04)
    visor(o, (-1.7, 1.7, 1.75), .85); rotulo(o, Cara(o, (0, 0, 2.38), -X, -Y).q(0, -1.1, 0), "279", .8, "rotulo_o")
    F = Cara(o, (0, -4.0, .95), X, Z); F.placa(0, 0, 3.4, 1.3, "remiendo", .1, .15); o.cil((0, -4.45, 1.35), .3, 4.6, "arena_o", "x", 10, b=.04); [o.cil((d, -4.45, 1.35), .34, .1, "grafito", "x", 10) for d in (-1.5, 0, 1.5)]; rollo(o, (0, -4.4, .72), 4.0, .3); F.caja(0, -.55, 3.8, .1, .8, "grafito", 0, .02)


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.5, -.7), (1.05, -.3), (1.12, .1), (.9, .55), (.6, .75)], "arena_o", "y", 18); o.caja((0, .3, 0), (1.7, .7, 1.2), "arena", b=.15)
    camisa(o, .7, 7.0, 4, .36, ("arena", "arena_c")); o.torno((0, 7.4, 0), [(.3, 0), (.52, .15), (.52, 1.5), (.3, 1.65)], "remiendo", "y", 16, tapas=False); o.cil((0, 10.2, 0), .27, 3.0, "tubo", "y", 14)
    o.torno((0, LC - 1.3, 0), [(.27, 0), (.46, .1), (.46, .45), (.3, .5), (.3, .7), (.46, .75), (.46, 1.15), (.4, 1.25), (.22, 1.25), (.2, .4)], "hollin", "y", 16, tapas=False); [o.caja((s * .4, LC - .72, 0), (.14, .22, .3), "hueco") for s in (1, -1)]
    for i in range(3):                                                  # tres aros pintados: los blancos que contó la dotación
        o.torno((0, 9.35 + .32 * i, 0), [(.28, 0), (.29, .02), (.29, .14), (.28, .16)], "rojo_p", "y", 14, tapas=False)


def construir():
    o = Obra(); casco(o); torre(o); canon_(o); estacion(o, L=3.2, humo=False); TR.modelar(o); T = V(TORRE)
    panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, 3.0, 1.9))
    o.copias["casco"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; o.copias["arma"] = [(mat(None, T + V(ARM)), igual)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]
    return o


ESCAPES = ()
TIROS, CHICOS = (14, 50), (24, 27, 30, 33, 60, 63, 66)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS) + tuple((c, "muzzle_arma") for c in CHICOS)


def huesos():
    T, c, a = V(TORRE), V(TORRE) + V(CANON), V(TORRE) + V(ARM); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .4, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 3.6, 1.0]))), "bandera": ("hull", FLAG)}
    TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("arma", 40, 1.1)], 1., TIROS, .22); s = math.sin; TR.pose(p, a, t, 2)
    p["torre"] = (rot("z", 16 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 1.5 + 1.5 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 14 * suave(f, 0, 9) - 30 * suave(f, 26, 44) + 16 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 2 * (suave(f, 0, 9) - suave(f, 58, 71))), (0, -.9 * max(golpe(f, c, 1, 12) for c in TIROS), 0))
    ondear(p, w); return p
