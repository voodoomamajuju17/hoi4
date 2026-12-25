"""Motorizado del EFE, el Ñandú: un seis por seis zancudo para correr campo abierto. Ruedas grandes, mucho recorrido de suspensión y el piso en V bien alto. Sobre la caja de la
tropa lleva escamas chicas encimadas, como el plumaje; adelante, trompa corta y parabrisas partido. El cuello es un mástil telescópico con la óptica en la punta: sube para
mirar por encima del pajonal y se guarda para correr. Estación de armas a distancia; la tropa baja por atrás."""
from efe_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-36, 52, 19), (0, .2, 4.1), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 10), (0, 0, 4.4), 95), "atras": ((36, -46, 22), (0, 0, 4), 90), "frente": ((-14, 60, 9), (0, .6, 4), 95)}
RR, RW, RX = 1.86, 1.28, 3.5
EJES = [6.7, -3.1, -7.3]
ARMA, MASTIL = V([0, .4, 7.72]), V([2.35, 2.95, 7.3])


def _caja(w, z0, z1, h=.5):
    return [(0, z0), (w * .75, z0), (w, z0 + .12), (w + .05, z0 + .5), (w - .12, z0 + (z1 - z0) * .55), (w - h, z1 - .35), (w - h - .75, z1), (0, z1 + .1)]


SEC = [(10.6, _caja(2.7, 3.35, 4.45, .3)), (10.1, _caja(3.5, 3.5, 4.85, .3)), (8.6, _caja(3.95, 3.9, 5.4, .35)), (6.6, _caja(4.1, 4.0, 5.75, .4)), (6.1, _caja(4.12, 4.0, 5.95, .4)), (4.3, _caja(4.15, 4.0, 7.2, .62)), (3.4, _caja(4.15, 4.0, 7.45, .62)), (-3, _caja(4.18, 4.0, 7.65, .62)), (-8.6, _caja(4.15, 4.0, 7.55, .62)), (-9.7, _caja(3.95, 4.15, 7.2, .6))]


def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (2, 2)); P.modelar("arena"); labio(o, P, 8.7, .08)
    # cabina: ventana de puerta, manija, escalón
    P.ventana(3.7, 1.9, 5.75, 6.95); F = P.cara(2.75, P.alto(2.75, 5.0)); F.manija(-.5, .15, .5); F.cierre(.5, .15, .0)
    o.caja((3.9, 2.9, 3.3), (.7, 1.6, .1), "grafito", b=.03); [o.tubo([(3.75, 2.9 + d, 4.0), (3.95, 2.9 + d, 3.3)], .05, "grafito", 5) for d in (-.7, .7)]
    # plumaje: tres hileras de escamas encimadas sobre la caja de la tropa
    for j, (z0, z1, y0, n, d) in enumerate(((4.15, 5.25, 1.35, 6, 0), (5.05, 6.15, .85, 6, 1), (5.95, 7.0, .35, 6, 0))):
        L = 1.62
        for i in range(n):
            a = y0 - L * i; b = max(-9.3, a - L - .42); P.escama(a, b, P.alto(a, z0), P.alto(a, z1), ("escama", "escama_o")[(i + d) % 2], .03 + .03 * j, .16 + .03 * j, .34, nu=3, e=.07)
    # guardabarros y goma
    for y, a, b in ((EJES[0], 2.15, 2.1),):
        o.losa([(y + a, 4.12), (y + a, 4.0), (y - b, 4.0), (y - b, 4.12)], 3.0, 4.34, "arena_o", ch=.04)
    o.losa([(EJES[1] + 2.1, 4.12), (EJES[1] + 2.1, 4.0), (EJES[2] - 2.05, 4.0), (EJES[2] - 2.05, 4.12)], 3.0, 4.34, "arena_o", ch=.04)
    barreros(o, EJES, RR, 2.9, 4.1, 3.98, "goma"); suspension(o, EJES, RX, RR, 3.1, 1.5)
    # cajones entre ejes
    o.caja((3.35, 1.75, 2.95), (1.3, 3.6, 1.35), "arena_o", b=.14); F = Cara(o, (4.0, 1.75, 2.95), Y, Z); [F.panel(u, 0, 1.55, 1.05, "arena_c", .16) for u in (.85, -.85)]; [F.cierre(u, .2, .125) for u in (.85, -.85)]; [F.manija(u, -.22, .5) for u in (.85, -.85)]
    faro(o, (2.75, 10.3, 4.15), .9); ancla_remolque(o, (1.7, 10.75, 2.95)); lanzahumo(o, P.techo_p(3.9, 3.0, .1), -40, 3, False, .8)
    o.tubo([(3.6, 8.0, 5.25), (4.5, 7.2, 5.9), (4.5, 7.2, 6.3)], .05, "grafito", 5); o.caja((4.52, 7.2, 6.45), (.44, .1, .8), "arena_o", b=.04); o.caja((4.52, 7.14, 6.45), (.36, .02, .7), "vidrio")
    F = Cara(o, (3.1, -9.76, 5.6), X, Z); F.caja(0, 1.0, .3, .5, .1, "roja", 0, .03); F.caja(0, .45, .3, .3, .1, "ambar", 0, .03); o.caja((3.4, -9.6, 3.2), (1.3, .06, 1.0), "goma")


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (2, 2))
    # piso en V y ejes
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (.9, z0), (2.35, 3.0), (2.8, 4.1), (-2.8, 4.1), (-2.35, 3.0), (-.9, z0), (0, z0))] for y, z0 in ((9.9, 2.9), (8.3, 1.95), (-8.6, 1.95), (-9.6, 2.7))], "negro2")
    for y in EJES:
        o.cil((0, y, RR), .17, 6.0, "grafito", "x", 8); o.cil((0, y, RR + .1), .5, 1.1, "grafito", "x", 12, b=.12)
    # parabrisas partido, limpiaparabrisas y trompa con escamas
    for s in (1, -1):
        P.ventana_x(5.95, 4.45, min(s * .12, s * 2.75), max(s * .12, s * 2.75)); a, b = P.techo_p(5.98, s * .7, .2), P.techo_p(5.0, s * 1.7, .2); o.tubo([a, b], .03, "negro2", 4)
    for (y0, y1), n, d in (((10.35, 8.85), 3, 0), ((9.2, 7.6), 4, 1)):
        for i in range(n):
            w = 1.62; x0 = (i - n / 2) * w; P.escama_x(y0, y1, x0 + .02, x0 + w - .02, ("escama", "escama_o")[(i + d) % 2], nu=3)
    F = P.techo(6.95, 1.35); F.rejilla(0, 0, 1.9, 1.0, 5); F = P.techo(6.95, -1.35); F.rejilla(0, 0, 1.9, 1.0, 5)
    # defensa con malacate
    F = Cara(o, (0, 10.68, 3.85), -X, Z); F.rejilla(0, .05, 2.9, .75, 5, vert=True); o.caja((0, 10.75, 2.95), (5.2, .5, .5), "grafito", b=.1); o.cil((0, 11.05, 2.95), .22, .9, "tubo", "x", 12); o.caja((0, 11.2, 2.95), (1.2, .1, .5), "arena_o", b=.03)
    for s in (1, -1):
        o.tubo([(s * 2.2, 11.0, 2.9), (s * 2.2, 11.15, 4.3), (s * 1.9, 11.1, 4.75), (0, 11.1, 4.75)], .1, "grafito", 7); o.tubo([(s * 2.2, 11.12, 3.9), (0, 11.12, 3.9)], .07, "grafito", 6)
    # caño de vadeo a la derecha
    o.tubo([(-3.7, 6.9, 5.35), (-4.05, 5.9, 6.1), (-3.95, 5.0, 7.0), (-3.85, 4.6, 8.0)], .2, "arena_o", 8); o.cil((-3.85, 4.6, 8.2), .34, .5, "grafito", "z", 12, b=.08)
    # techo
    T = P.techo(2.75, -1.7); T.escotilla(0, 0, .74, vision=3); o.cil((0, ARMA[1], 7.68), 1.35, .14, "arena_o", "z", 24, b=.03); o.cil(tuple(MASTIL), .52, .5, "grafito", "z", 16, b=.06); o.cil(tuple(MASTIL + V([0, 0, .3])), .42, .14, "canto", "z", 16)
    for y in (-2.6, -4.6):
        for s in (1, -1):
            T = P.techo(y, s * 1.35); T.panel(0, 0, 2.2, 1.6, "arena_c", .24, .1); T.manija(s * .6, 0, .5, 90); T.bisagra(-s * 1.1, .4, .4, 90); T.bisagra(-s * 1.1, -.4, .4, 90)
    canasto(o, (0, -7.3, 7.68), (5.2, 2.4, .85)); red(o, (1.1, -7.3, 7.85), (2.0, 1.6, .8)); [bidon(o, (-1.9 + .55 * i, -6.7, 7.75)) for i in range(2)]
    antena_l(o, (2.9, -5.6, 7.5), 4.6); antena_l(o, (-2.9, -5.6, 7.5), 3.4)
    # popa: puerta doble, escalera y rueda de auxilio
    F = Cara(o, (0, -9.74, 5.7), X, Z); F.panel(0, 0, 5.0, 2.55, "arena", .35, .1); G = F.sobre(.135); G.puerta(-1.05, 0, 1.75, 2.1, "arena_o", 3); G.sobre(.125).ventana(-1.05, .62, .8, .5, .1, "arena_o"); rotulo(o, Cara(o, (-3.05, -9.76, 4.75), X, Z).q(.05, 0, .02), "52", .42)
    o.caja((0, -9.95, 3.45), (3.4, .5, .12), "grafito", b=.03); [o.tubo([(s * 1.5, -9.7, 4.2), (s * 1.5, -10.1, 3.45)], .05, "grafito", 5) for s in (1, -1)]
    o.torno((1.15, -9.86, 5.75), [(.55, 0), (1.02, -.02), (1.14, -.16), (1.14, -.5), (1.02, -.64), (.55, -.62)], "goma", "y", 20, tapas=False); o.torno((1.15, -9.9, 5.75), [(.62, -.2), (.5, -.34), (.2, -.34)], "arena_o", "y", 16); [o.bulon((1.15 + .36 * math.cos(t), -10.24, 5.75 + .36 * math.sin(t)), -Y, "acero", .06, .06) for t in np.linspace(0, 2 * math.pi, 7)[:-1]]
    # rótulos y laurel: en la puerta, de los dos lados
    for s in (1, -1):
        laurel_q(o, P.q(4.35, P.alto(4.35, 5.05), s, .02), .5); rotulo_c(o, P.q(7.1, P.alto(7.1, 4.75), s, .03), "ÑANDÚ", .44)


def mastil(o):
    """Tres tramos y la cabeza. Cada uno se modela levantado; guardar es bajar los huesos."""
    for i, (r, L) in enumerate(((.33, 1.5), (.25, 1.6), (.18, 1.7))):
        o.en(f"tramo{i}", f"tramo{i}"); o.cil((0, 0, L / 2), r, L, ("arena_o", "grafito", "piston")[i], "z", 14); o.cil((0, 0, L - .06), r * 1.18, .14, "canto" if i < 2 else "grafito", "z", 14, b=.02)
    o.en("cabeza", "cabeza"); o.cil((0, 0, .1), .24, .2, "grafito", "z", 12); o.caja((0, 0, .52), (.62, .34, .5), "grafito", b=.05); k0 = len(o.partes)
    o.caja((0, .06, .66), (1.05, 1.15, .72), "arena_c", b=.16); o.caja((0, .18, 1.06), (1.0, 1.3, .06), "arena_o", b=.02); o.caja((0, .65, .66), (.84, .03, .5), "negro2"); o.cil((-.2, .68, .7), .18, .05, "lente", "y", 14); o.cil((.2, .68, .76), .12, .05, "vidrio", "y", 12); o.cil((.22, .68, .5), .07, .05, "lente", "y", 10)


ALTURAS = (.3, 1.7, 3.2, 4.85)                                       # de cada tramo y de la cabeza, sobre la base


def construir():
    o = Obra()
    casco(o); medio(o); llantas(o, EJES, RX, RR, RW); mastil(o); estacion(o, L=3.3, humo=False)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["arma"] = [(mat(I3 * .92, ARMA), igual)]
    for j, z in zip(("tramo0", "tramo1", "tramo2", "cabeza"), ALTURAS):
        o.copias[j] = [(mat(None, MASTIL + V([0, 0, z])), igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 30, 3)) + tuple(range(40, 58, 3))
DISPAROS = tuple((c, "muzzle_arma") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 3.6)), "arma": ("hull", tuple(ARMA)), "muzzle_arma": ("arma", tuple(ARMA + V([0, 3.4, .92])))}
    ant = "hull"
    for j, z in zip(("tramo0", "tramo1", "tramo2", "cabeza"), ALTURAS):
        H[j] = (ant, tuple(MASTIL + V([0, 0, z]))); ant = j
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.5, tiros=(), empuje=0); s = math.sin
    if a == "attack":
        g = 34 * suave(f, 0, 9) - 62 * suave(f, 30, 39) + 28 * suave(f, 60, 71); G = rot("z", g); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS, .1), 0])))
    else:
        p["arma"] = (rot("z", 16 * s(w)) if a == "idle" else I3, (0, 0, 0))
    # cuello: arriba en reposo y en combate (la cabeza gira y apunta con el arma), guardado para correr
    k = 1. if a == "move" else 0.
    for j, d in (("tramo0", -1.2), ("tramo1", -1.4), ("tramo2", -1.5), ("cabeza", 0)):
        p[j] = (I3, (0, 0, d * k))
    p["cabeza"] = (rot("z", 75 * s(w) if a == "idle" else g if a == "attack" else 0), p["cabeza"][1])
    rodar(p, a, t, w, 3, 120, .16)
    return p
