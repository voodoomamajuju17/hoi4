"""Tanque ligero de Nueva Seleucia, el Catafracto: casco bajo y facetado, forrado de losetas hexagonales que copian la temperatura del desierto y lo borran de las
cámaras térmicas. La tripulación va en una cápsula adelante, la torre está vacía y el cañón es larguísimo para el tamaño del tanque. Como el jinete acorazado que le da
el nombre: cubierto entero de escamas y con una lanza de más de cuatro metros."""
from zsl_estilo import *

ANIMS = FASES
OR = Oruga(1.2, 6, 17, 1.55)
XO = 3.0
_m = ((2.2, 2.75), (3.85, 2.85), (4.0, 3.3), (3.45, 3.95), (2.75, 4.12))
SEC = [(8.9, ((1.5, 1.95), (2.8, 2.05), (3.05, 2.3), (2.8, 2.5), (2.2, 2.58))), (4.6, ((2.2, 2.75), (3.85, 2.85), (4.0, 3.2), (3.5, 3.75), (2.8, 3.9))), (2.6, _m), (-2.8, _m), (-6.8, _m), (-8.2, ((2.1, 2.75), (3.7, 2.85), (3.85, 3.3), (3.35, 3.8), (2.7, 3.95)))]
TORRE, CANON = (0, -.9, 4.16), (0, 2.6, 1.08)
ARMA = (-.95, -2.35, 2.08)
R6, LARGO = .5, 12.2
TONOS = ("arena", "arena_c", "arena", "arena_o", "arena", "arena_c", "arena_o", "arena")


def losetas(F, a, b, R=R6, mats=TONOS, semilla=1, hueco=None, k=0., e=.07):
    """Forra a x b de la cara con hexágonos de punta para arriba; `hueco` = (u, v, radio) libre para el sello. Los tonos van en manchas, no al azar puro."""
    w, h, g = math.sqrt(3) * R, 1.5 * R, .93; nv, nu = int((b - 2 * R) / h + 1e-6) + 1, int(a / w + 1e-6); H = [(math.cos(t), math.sin(t)) for t in (math.pi / 6 + math.pi / 3 * i for i in range(6))]
    for j in range(nv):
        for i in range(nu - (j % 2)):
            u, v = (i - (nu - 1 - j % 2) / 2) * w, (j - (nv - 1) / 2) * h
            if hueco and math.hypot(u - hueco[0], v - hueco[1]) < hueco[2]:
                continue
            n = math.sin(u * .9 + semilla * 2.1) + math.sin(v * 1.7 - u * .5 + semilla) + .6 * math.sin(i * 12.9898 + j * 78.233 + semilla)
            m = mats[int((n + 2.6) / 5.2 * len(mats)) % len(mats)]; F.o.chapa([F(u + x * R * g, v + y * R * g, k) for x, y in H], m, e=e + .025 * ((i * 7 + j * 3) % 3), junta=0, ch=.03)


def sello6(F, u, v, R, k=0.):
    """El ancla en una loseta grande."""
    H = [(math.cos(t), math.sin(t)) for t in (math.pi / 3 * i for i in range(6))]
    F.o.chapa([F(u + x * R, v + y * R, k) for x, y in H], "grafito", e=.05, junta=0, ch=.02); F.o.chapa([F(u + x * (R - .07), v + y * (R - .07), k + .04) for x, y in H], "violeta", e=.1, junta=0, ch=.035); ancla(F.o, F.q(u, v, k + .15), R * .56, "oro_p"); F.bul([(u + x * (R - .22), v + y * (R - .22)) for x, y in H], k + .14)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", ("arena", "arena", "arena_c", "arena", "arena_o"), "arena"], (None, "arena", "arena", "arena", "arena_o"), base="arena_o", e=.06, ch=.025, junta=.015)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    # faldón forrado: tapa la mitad alta del tren de rodaje
    P = [(6.9, 3.05), (6.4, 1.05), (-7.0, 1.05), (-7.7, 1.9), (-7.7, 3.05)]
    o.losa(P[::-1], 3.86, 4.02, "arena_o", ch=.03); F = Cara(o, (4.02, -.4, 3.0), Y, Z); F.placa(0, .0, 14.4, .14, "arena", .1); F.fila(-6.9, 0, 6.9, 0, 15, .1)
    [o.caja((3.98, y, 3.12), (.2, .5, .16), "grafito", b=.03) for y in (5.6, 2.6, -.4, -3.4, -6.4)]
    F = Cara(o, (4.02, -.4, 2.05), Y, Z); losetas(F, 13.9, 2.05, semilla=2, hueco=(math.sqrt(3) * R6 * 3.0, 0, 1.0)); sello6(F, math.sqrt(3) * R6 * 3.0, 0, 1.08)
    o.caja((3.95, -.3, 1.0), (.1, 13.2, .14), "goma", b=.02)
    # franja alta del casco
    F = f(2, 3); F.panel(1.3, 0, 2.3, .56, "arena_o", .1); F.cierre(1.3, 0, .125); F.panel(-1.3, 0, 2.3, .56, "arena_c", .1); F.manija(-1.3, 0, .5)
    F = f(3, 3); F.rejilla(-.2, 0, 3.0, .56, 4)
    F = f(0, 3); F.panel(-.5, 0, 2.4, .42, "arena_c", .1)
    faro(o, (2.05, 8.35, 2.82), .78); ancla_remolque(o, (1.2, 9.0, 1.85), .85); lanzahumo(o, (2.95, 4.3, 3.85), -36, 4, False, .85)
    o.caja((3.4, -8.28, 3.4), (.46, .1, .2), "roja", b=.02)
    # tobera plana de la turbina: persianas para mezclar el aire caliente
    o.caja((1.75, -8.35, 3.35), (1.9, .5, .95), "arena_o", b=.1); K = Cara(o, (1.75, -8.6, 3.35), X, Z); K.placa(0, 0, 1.65, .72, "hueco", .01); [K.caja(0, -.27 + .18 * i, 1.6, .06, .16, "grafito", -.02, .01) for i in range(4)]
    a, b = pt(2, 4), pt(4, 4); o.tubo([a + V([.03, 0, .03]), b + V([.03, 0, .03])], .045, "grafito", 5)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (1.8, z0), (2.2, z0 + .5), (2.2, 2.9), (-2.2, 2.9), (-2.2, z0 + .5), (-1.8, z0), (0, z0))] for y, z0 in ((8.3, 1.75), (7.0, 1.0), (-7.0, 1.0), (-8.1, 1.7))], "negro2")
    # glacis: dos escotillas de la cápsula y, abajo, la hilera de blindaje
    F = Cara.entre(o, (2.2, 8.9, 2.58), (-2.2, 8.9, 2.58), (-2.8, 4.6, 3.9), (2.8, 4.6, 3.9), .0); F.placa(0, 0, 4.7, 4.3, "arena", .06, .4)
    F.panel(0, -1.4, 3.7, 1.0, "arena_c", .25, .12); herramientas(F.sobre(.155), 0, -1.3, 2.4); [Cara(o, F.c, -F.ux, -F.uy).escotilla(s * 1.18, -.55, .7, vision=3) for s in (1, -1)]; F.manija(0, -.6, .5)
    rotulo(o, F.q(0, 1.72, .07), "ΣΛ 28", .3, "rotulo_o")
    T = Cara(o, (0, 0, 4.18), X, Y); T.cil(0, TORRE[1], 2.35, .1, "grafito", -.05, 26, .02); T.rejilla(1.25, -5.9, 2.1, 1.7, 7); T.rejilla(-1.25, -5.9, 2.1, 1.7, 7); T.fila(-2.2, 2.3, 2.2, 2.3, 9)
    F = Cara(o, (0, -8.26, 3.3), X, Z); F.panel(0, 0, 1.3, .9, "arena", .16); F.cierre(0, 0, .125)
    antena_l(o, (-2.35, -7.5, 4.0), 4.2)
    F = Cara(o, (0, -8.15, 2.35), X, V([0, .25, 1])); F.panel(0, 0, 3.0, .75, "arena_o", .16); [F.cierre(s * 1.1, 0, .125) for s in (1, -1)]
    for s in (1, -1):
        ancla_ = (s * 1.95, -8.3, 2.3); o.caja(ancla_, (.26, .3, .4), "grafito", b=.04); o.tubo([V(ancla_) + V(d) for d in ((-.12, -.1, .1), (-.12, -.36, 0), (.12, -.36, 0), (.12, -.1, .1))], .05, "acero", 6)


def torre(o):
    """Punta de flecha baja, sin nadie adentro; los cachetes van forrados igual que el faldón."""
    o.en("torre", "torre")
    k0 = len(o.partes)
    E = [(5.0, .55, .75, .55, .5, .9, 1.3), (1.9, 2.05, 2.6, 1.45, .14, .75, 1.95), (-2.6, 2.25, 2.85, 1.7, .14, .8, 2.05), (-4.9, 1.7, 2.1, 1.3, .4, .9, 1.85)]
    pt = coraza(o, E, "arena_o", ["arena_c", "arena_o", "arena"], ["arena", "arena", "arena_o"], e=.06, ch=.025, junta=.015, falda=["arena_o"] * 3)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    F = f(1, 2); losetas(F, 4.4, 1.7, R=.34, semilla=5, k=0., e=.05)
    F = f(0, 2); F.panel(-.55, -.02, 1.5, .85, "arena_o", .2); F.manija(-.55, .15, .4)
    F = f(2, 2); F.panel(0, 0, 1.5, .95, "arena_c", .18); F.sobre(.125).rejilla(0, 0, 1.0, .6, 4)
    F = f(1, 1); F.fila(-2.0, 0, 2.0, 0, 7)
    lanzahumo(o, (1.75, -4.1, 1.75), -72, 4, False, .8)
    espejar(o, k0)
    o.cil((0, 0, .06), 2.0, .2, "negro2", "z", 24)
    T = Cara(o, (0, 0, 2.08), X, Y); T.cil(ARMA[0], ARMA[1], .85, .06, "arena_o", -.03, 18, .02); T.panel(.85, -2.1, 1.25, 1.5, "arena_c", .18); T.manija(.85, -2.1, .45); T.rejilla(0, -3.9, 1.6, .8, 4)
    visor(o, (.8, .55, 1.98), .95); visor(o, (-1.0, 1.3, 1.9), .7, dos=False); antena_l(o, (1.1, -4.3, 1.9), 3.2)
    canasto(o, (0, -5.35, .6), (2.8, .9, .8))


def canon_(o):
    """La lanza: funda facetada de tramos que se angostan, tubo y freno de boca. Origen en los muñones, hacia +Y."""
    o.en("canon", "canon")
    o.caja((0, .7, 0), (1.5, 1.6, .95), "arena_o", b=.18); o.caja((0, 1.65, 0), (1.1, .5, .8), "grafito", b=.1); o.cil((.62, 1.9, .1), .07, 1.2, "tubo", "y", 8)
    S6 = ((0, -.42), (.36, -.3), (.46, 0), (.36, .3), (0, .4), (-.36, .3), (-.46, 0), (-.36, -.3), (0, -.42)); K = lambda y: 1.08 - .055 * y
    for i in range(4):
        y0, y1 = 1.9 + 1.55 * i, 3.4 + 1.55 * i
        o.loft([[V([x * K(y), y, z * K(y)]) for x, z in S6] for y in (y1, y0)], ("arena", "arena_c", "arena", "arena_o")[i]); o.loft([[V([x * K(y) * .9, y, z * K(y) * .9]) for x, z in S6] for y in (y1 + .06, y1 - .01)], "grafito")
        o.caja((0, (y0 + y1) / 2, .4 * K((y0 + y1) / 2)), (.12, 1.0, .06), "grafito", b=.02)
    o.torno((0, 8.0, 0), [(.23, 0), (.2, LARGO - 9.0)], "tubo", "y", 14, tapas=False); o.torno((0, 8.9, 0), [(.2, 0), (.34, .12), (.34, .8), (.2, .92)], "arena_o", "y", 14, tapas=False)
    y = LARGO - 1.3
    for i in range(3):
        o.torno((0, y + i * .42, 0), [(.2, 0), (.35, .07), (.35, .27), (.2, .34), (.2, .42)], "grafito", "y", 12, tapas=False); [o.caja((s * .3, y + i * .42 + .17, 0), (.12, .15, .32), "hueco") for s in (1, -1)]
    o.cil((0, y + 1.27, 0), .16, .06, "hueco", "y", 12); o.caja((0, y - .15, .27), (.16, .3, .14), "grafito", b=.02)


def construir():
    o = Obra()
    casco(o); medio(o); torre(o); canon_(o); tren(o, OR, XO)
    estacion(o, "arma", "arma", L=2.6, r=.08, humo=False)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * .72, V(TORRE) + V(ARMA)), igual)]; o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (18, 46)
TIROS_A = (26, 29, 32, 35, 54, 57, 60)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_arma") for c in TIROS_A]))


def huesos():
    c, a = V(TORRE) + V(CANON), V(TORRE) + V(ARMA)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 2.3, .72])))}
    huesos_tren(H, OR, XO)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2, tiros=TIROS if a == "attack" else (), empuje=.12)
    s = math.sin; p["canon"] = (rot("x", -.7 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 9 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 24 * s(w + .8) - 24 * s(.8)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 11) - 30 * suave(f, 28, 39) + 14 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1.8 * (suave(f, 0, 11) - suave(f, 60, 71))), (0, -1.05 * max(golpe(f, c, 1.1, 9) for c in TIROS), 0))
        G = rot("z", -20 * suave(f, 18, 25) + 45 * suave(f, 40, 52) - 25 * suave(f, 62, 71)); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .08), 0])))
    pose_tren(p, OR, a, t)
    return p
