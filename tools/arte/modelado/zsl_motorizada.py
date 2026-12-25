"""Motorizado de Nueva Seleucia, el Falcado: un ocho por ocho de tropa para cruzar la estepa sin parar. Casco en V, módulos de blindaje cambiables, cabina con
vidrio petróleo y una estación de armas a distancia. La tropa baja por la rampa de atrás; nadie va afuera."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.62, 1.15, 3.62
EJES = [7.9, 3.9, -2.6, -6.6]
_m = ((2.7, 3.5), (4.1, 3.62), (4.3, 4.5), (3.85, 6.5), (3.15, 6.95))
SEC = [(12.3, ((1.7, 3.0), (2.5, 3.15), (2.7, 3.7), (2.6, 4.15), (2.4, 4.3))), (10.6, ((2.2, 3.1), (3.3, 3.35), (3.55, 4.2), (3.25, 5.0), (2.75, 5.2))), (8.2, ((2.7, 3.5), (4.1, 3.62), (4.3, 4.5), (3.65, 6.35), (2.95, 6.8))),
       (4.6, _m), (-1.2, _m), (-9.6, _m), (-11.0, ((2.6, 3.5), (3.9, 3.7), (4.1, 4.5), (3.7, 6.3), (3.0, 6.7)))]
ARMA = (0, -.6, 7.12)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", ("arena_o", "arena", "arena", "arena", "arena", "arena_o"), ("arena", "arena_c", "arena", "arena", "arena", "arena_o"), ("arena", "arena_c", "arena", "arena_o", "arena", "arena")], ("arena", None, "arena", "arena", "arena", "arena_o"),
                    base="arena_o", e=.06, ch=.025, junta=.015)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .06)
    # cabina: ventana lateral, escalón y manija
    F = f(1, 3); F.ventana(-.1, .02, 1.75, 1.15, .3); F.manija(-1.35, -.35, .4, 90)
    F = f(0, 3); F.rejilla(-.1, 0, 1.0, .5, 4)
    # costado: puerta violeta, módulos y persianas
    F = f(2, 3); F.sello(0, .04, 2.9, 1.75, .62)
    F = f(3, 3); F.puerta(1.4, .02, 2.75, 1.72, n=5); F.panel(-1.45, .02, 2.5, 1.72, "arena_c"); F.manija(-1.45, .5, .5); F.aviso(-1.9, -.42, .125)
    F = f(4, 3); F.panel(2.85, .02, 2.45, 1.72, "arena"); F.panel(.3, .02, 2.35, 1.72, "arena_c"); F.rejilla(-2.45, .1, 2.3, 1.35, 7); F.caja(.3, .1, 1.3, .5, .04, "grafito", .125, .02); F.caja(2.85, .1, 1.3, .5, .04, "grafito", .125, .02); F.manija(-2.45, -.78, .5)
    # el canto entre los dos planos: riel de grafito con seguros
    a, b = pt(2, 4), pt(5, 4)
    o.tubo([a + V([.05, 0, .02]), b + V([.05, 0, .02])], .055, "grafito", 5)
    F = f(4, 4); F.manija(1.5, 0, .5); F.manija(-1.5, 0, .5); F = f(3, 4); F.manija(0, 0, .5)
    # faldones entre las ruedas y guardabarros
    F = Cara(o, (4.22, .65, 3.0), Y, Z); F.panel(0, .1, 2.6, 1.15, "arena_o", .2); F.cierre(-.8, .1, .125); F.cierre(.8, .1, .125); o.caja((4.0, .65, 2.35), (.6, 2.4, .1), "grafito", b=.03)
    barreros(o, EJES, RR, 2.75, 4.22, 3.58)
    suspension(o, EJES, RX, RR, 2.7, 1.9)
    # luces, espejo, escalón, humo
    faro(o, (2.1, 12.42, 3.72), .95); ancla_remolque(o, (1.6, 12.4, 2.9)); o.tubo([(3.55, 8.6, 5.3), (4.45, 9.0, 5.5), (4.45, 9.0, 5.2)], .045, "grafito", 5); o.caja((4.45, 9.0, 5.45), (.42, .1, .72), "arena_o", b=.04)
    lanzahumo(o, (2.75, 7.2, 7.1), -40, 4, False, .85)
    o.caja((4.32, -9.9, 4.9), (.1, .3, .55), "roja", b=.02); o.caja((4.33, 9.9, 4.45), (.08, .4, .18), "ambar", b=.02)


def medio(o):
    o.en("medio", "hull")
    # quilla en V y ejes
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (1.0, z0), (2.3, 2.5), (2.6, 3.55), (-2.6, 3.55), (-2.3, 2.5), (-1.0, z0), (0, z0))] for y, z0 in ((11.2, 2.4), (9.6, 1.35), (-9.6, 1.35), (-10.9, 2.0))], "negro2")
    for y in EJES:
        o.cil((0, y, RR), .16, 6.2, "grafito", "x", 8)
    # frente: parabrisas en dos paños, persiana del radiador, defensa, malacate
    a, b, c, d = V([-2.62, 10.55, 5.22]), V([2.62, 10.55, 5.22]), V([2.9, 8.25, 6.83]), V([-2.9, 8.25, 6.83])
    F = Cara.entre(o, b, a, d, c, .0); F.placa(0, 0, 5.2, 2.75, "arena_c", .07, .2)
    for s in (1, -1):
        F.ventana(s * 1.24, .02, 2.3, 1.95, .24, "arena"); o.tubo([F(s * .7, -.85, .2), F(s * 1.45, -.1, .19)], .025, "negro2", 4)
    F.fila(-2.35, 1.2, 2.35, 1.2, 9, .07); F.fila(-2.35, -1.2, 2.35, -1.2, 9, .07)
    F = Cara.entre(o, (2.55, 12.3, 4.32), (-2.55, 12.3, 4.32), (-2.75, 10.6, 5.2), (2.75, 10.6, 5.2), .06); F.rejilla(0, .02, 2.6, 1.1, 6); [F.manija(s * 1.75, .1, .4, 90) for s in (1, -1)]; [F.tapa(s * 2.1, -.3, .16) for s in (1, -1)]
    F = Cara(o, (0, 12.36, 3.6), -X, Z); F.panel(0, .05, 2.6, .95, "arena_c", .2); F.caja(0, .08, 1.2, .3, .1, "grafito", .12, .03); [F.caja((i - 1.5) * .26, .08, .17, .17, .03, "ambar" if i in (0, 3) else "lente", .22) for i in range(4)]
    o.caja((0, 12.45, 2.75), (4.6, .5, .42), "grafito", b=.08); o.cil((0, 12.75, 2.75), .2, .8, "tubo", "x", 10)
    # techo
    T = Cara(o, (0, 0, 7.01), X, Y); T.escotilla(-1.55, 6.2, .72, vision=3); T.escotilla(1.55, 6.2, .72, vision=3); T.rejilla(1.7, 3.1, 1.7, 1.8, 6); T.panel(-1.6, 3.1, 1.8, 1.7, "arena_o"); T.manija(-1.6, 3.1, .5)
    T.cil(0, ARMA[1], 1.3, .1, "arena_o", 0, 22, .03); T.fila(-1.5, -2.2, 1.5, -2.2, 7)
    for y in (-3.6, -5.6):
        for s in (1, -1):
            T.panel(s * 1.5, y, 2.4, 1.7, "arena_c", .22, .1); T.manija(s * 2.35, y, .5, 90); T.bisagra(s * .32, y - .4, .4, 90); T.bisagra(s * .32, y + .4, .4, 90)
    canasto(o, (0, -8.3, 7.0), (4.6, 2.0, .85)); [bidon(o, (s * 2.72, -8.3, 7.02)) for s in (1, -1)]
    visor(o, (-1.5, 8.0, 6.75), .8); antena_l(o, (2.4, -2.6, 6.98), 4.6); antena_l(o, (-2.4, -6.9, 6.98), 3.4); o.cil((2.35, 1.4, 7.15), .3, .28, "arena_c", "z", 14, b=.08)
    # rampa trasera
    F = Cara(o, (0, -11.02, 5.1), X, Z); F.panel(0, -.05, 6.2, 2.7, "arena", .35); G = F.sobre(.125); G.panel(0, -.05, 2.3, 2.3, "arena_c", .2); G.sobre(.125).ventana(0, .55, .9, .55, .1, "arena_o"); G.cierre(.8, -.35, .125); G.cierre(-.8, -.35, .125)
    for s in (1, -1):
        G.puerta(s * 1.95, -.15, 1.25, 1.75, "arena_o", 2); G.caja(s * 2.85, .8, .28, .5, .08, "roja", .0, .03); G.bisagra(s * .9, -1.36, .7)
    rotulo(o, G.q(-1.95, 1.02, .01), "ΣΛ 07", .26, "rotulo_o")
    # rótulos: no se espejan
    for s, ux in ((1, Y), (-1, -Y)):
        k = pt_lado(s); rotulo(o, k.q(0, 0, .02), "ΣΛ 07", .52, "rotulo")


def pt_lado(s):
    """Plano del faldón de arriba del costado, para el rótulo."""
    a, b = V([s * 4.1, 0, 3.62]), V([s * 4.3, 0, 4.5]); return Cara(None, V([s * 4.2, -4.4, 4.06]) + V([s * .065, 0, 0]), Y * s, b - a)


def construir():
    o = Obra()
    casco(o); medio(o); llantas(o, EJES, RX, RR, RW)
    estacion(o); o.copias["arma"] = [(mat(None, ARMA), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 30, 3)) + tuple(range(40, 58, 3))
DISPAROS = tuple((c, "muzzle_arma") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 3)), "arma": ("hull", ARMA), "muzzle_arma": ("arma", tuple(V(ARMA) + V([0, 4.0, 1.0])))}
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.1, tiros=(), empuje=0)
    if a == "attack":
        g = 34 * suave(f, 0, 9) - 62 * suave(f, 30, 39) + 28 * suave(f, 60, 71); R = rot("z", g)
        p["arma"] = (R, tuple(R @ V([0, rafaga(f, TIROS, .1), 0])))
    else:
        p["arma"] = (rot("z", 16 * math.sin(w)) if a == "idle" else I3, (0, 0, 0))
    rodar(p, a, t, w, 4)
    return p
