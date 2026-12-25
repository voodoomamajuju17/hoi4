"""Tanque medio del Liberculto, el Dogma: el último tanque de la línea soviética que se seguía armando en Kiev, con casco bajo, seis ruedas y cargador automático. Lleva ladrillos de
blindaje reactivo de punta a punta, un cañón de 140 mm con una rotativa al lado y, sobre la torre, la jaula contra drones en bóveda ojival que los fieles llaman la Nave.
Adentro de la bóveda cuelga una campana: suena sola cuando el tanque se mueve."""
from lib_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-36, 54, 20), (0, 1.6, 3.4), 95), "arriba": ((-26, 34, 50), (0, 0, 2.6), 85), "costado": ((62, 6, 9), (0, 1.5, 3.6), 100), "atras": ((36, -46, 22), (0, -1, 3.4), 95), "frente": ((-14, 60, 7), (0, 1.6, 3.4), 95)}
R = 1.0
RUEDAS = tuple(6.9 - 2.62 * i for i in range(6))
OR = Cadena([(-9.0, 2.2, 1.0), (9.3, 2.15, .92), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=68, ancho=1.75, ruedas=RUEDAS, R=R, XO=4.3)
_m = ((3.2, 2.95), (5.1, 3.0), (5.2, 3.75), (4.85, 4.45), (3.2, 4.72))
SEC = [(11.3, ((3.0, 2.4), (4.9, 2.5), (5.0, 2.75), (4.75, 2.92), (3.2, 3.0))), (6.9, ((3.2, 2.95), (5.1, 3.0), (5.2, 3.7), (4.85, 4.35), (3.2, 4.68))), (4.2, _m), (.4, _m), (-3.4, _m), (-7.0, _m), (-10.6, ((3.2, 3.0), (5.05, 3.05), (5.15, 3.7), (4.8, 4.3), (3.2, 4.55)))]
TORRE, CANON = (0, -.4, 4.86), (0, 3.5, 1.2)
MINI = (1.42, .75, .02)                                           # la rotativa coaxial, desde los muñones
ARMA, LARGO = (-1.65, .95, 2.4), 15.4
STO = [(4.9, 1.0, 1.2, 1.05, .5, 1.05, 1.62), (2.1, 3.2, 4.0, 2.5, .18, .95, 2.35), (-2.0, 3.45, 4.15, 2.7, .18, 1.0, 2.5), (-5.4, 2.9, 3.3, 2.3, .55, 1.15, 2.4)]
YS = (-.55, -1.8, -3.05, -4.3, -5.55)
LUZ, Z0, HB = 2.62, 3.0, 2.0                                       # la bóveda: media luz, arranque y alto
CAMP = (0, YS[0] + .14, Z0 + HB - .12)
FLAG = (2.75, -5.7, 6.5)


def cara(o, pt, i, j, k=.12):
    return Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena", ("arena", "arena", "violeta", "violeta", "arena_c", "arena"), "arena"], (None, "arena", "arena_o", "arena_o", "arena", "arena"), base="negro2", e=.12, ch=.04, junta=.02)
    # faldón: ocho módulos con su goma abajo; los tres de adelante llevan ladrillos
    y = 9.35; T = ("arena", "arena", "arena", "arena_c", "violeta", "violeta", "arena_c", "arena")
    for i in range(8):
        L = 2.36; c = y - L * (i + .5); F = Cara(o, (5.24, c, 2.66), Y, Z)
        F.panel(0, 0, L - .1, 1.66, T[i] if i > 2 else "arena_o", .14 if i else .5, .1, marco="negro2", bul=i > 2)
        if i < 3:
            ladrillos(F, L - .24, 1.5, 2, 2, lambda a, b, i=i: mezcla(a + 2 * i, b, 4), .26, .13)
        elif i in (3, 6):
            F.manija(0, .5, .6)
        o.caja((5.2, c, 1.62), (.07, L - .06, .5), "goma")
    # costado alto: cajones, rejilla del motor, cable
    for i, k in ((1, 0), (4, 1)):
        F = cara(o, pt, i, 3); F.panel(0, 0, F.w - .5, F.h - .3, "arena_c" if k else "arena", .1, .08); F.cierre(-F.w * .25, 0, .12); F.cierre(F.w * .25, 0, .12); F.manija(0, 0, .5)
    F = cara(o, pt, 5, 3); F.rejilla(0, 0, 2.7, F.h - .25, 8, vert=True)
    F = cara(o, pt, 2, 3); F.panel(0, 0, F.w - .4, F.h - .3, "arena_c", .1, .08)
    o.tubo([(5.2, 3.6, 4.25), (5.3, 2.8, 3.95), (5.3, -2.6, 3.95), (5.2, -3.3, 4.25)], .055, "acero", 6)
    # el borde de la proa y las luces
    faro(o, (3.95, 10.75, 3.35), .85); o.tubo([(3.35, 10.6, 3.1), (3.35, 11.1, 3.75), (4.55, 11.1, 3.7), (4.55, 10.6, 3.05)], .055, "grafito", 5); ancla_remolque(o, (2.2, 11.2, 2.2), 1.); o.caja((4.35, 11.2, 2.0), (1.7, .06, 1.0), "goma")
    # popa
    F = Cara(o, (4.1, -10.62, 3.7), X, Z); F.panel(0, .1, 1.4, .8, "arena_c", .12); F.caja(.45, -.5, .5, .2, .1, "roja", 0, .02); o.caja((4.3, -10.55, 2.5), (1.7, .06, 1.0), "goma"); ancla_remolque(o, (2.6, -10.6, 2.2), 1.)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.7, z0), (3.25, z0 + .5), (3.25, 3.1), (-3.25, 3.1), (-3.25, z0 + .5), (-2.7, z0), (0, z0))] for y, z0 in ((11.2, 2.42), (9.6, 1.35), (-9.4, 1.25), (-10.5, 2.0))], "arena_o")
    # glacis: tres hileras de ladrillos; el de los costados queda a rayas de peligro
    F = Cara.entre(o, (3.2, 11.3, 3.0), (-3.2, 11.3, 3.0), (-3.2, 6.9, 4.68), (3.2, 6.9, 4.68), .12)
    ladrillos(F, 6.3, 3.3, 7, 3, lambda i, j: mezcla(i, j, 2), .28)
    peligro(o, F(0, -2.05, .0), F.ux, F.uy, 6.2, .5, g=.03)
    # conductor: tapa y periscopios
    T = Cara(o, (0, 5.5, 4.8), X, Y); T.escotilla(0, -.05, .78, vision=3); T.panel(2.2, 0, 1.5, 1.7, "arena_c", .15); T.panel(-2.2, 0, 1.5, 1.7, "arena_c", .15); T.manija(2.2, 0, .5); T.manija(-2.2, 0, .5)
    o.cil((0, TORRE[1], 4.9), 3.6, .16, "grafito", "z", 32)
    # cubierta del motor
    T = Cara(o, (0, -8.9, 4.72), X, Y)
    for s in (1, -1):
        T.rejilla(s * 1.6, .3, 2.7, 1.9, 8, m="arena_c")
    T.panel(0, -1.2, 5.6, .5, "arena_o", .1)
    o.caja((0, -10.66, 3.6), (5.8, .12, 1.2), "arena_o"); F = Cara(o, (0, -10.72, 3.65), X, Z); F.rejilla(0, .0, 2.6, .9, 5); [F.panel(s * 2.1, 0, 1.2, .9, "arena_c", .12) for s in (1, -1)]
    for s in (1, -1):
        tambor(o, (s * 1.75, -11.85, 4.55), 3.1, .82)
    tronco(o, (0, -11.35, 2.75), 7.4, .32); [o.tubo([(s * 2.4, -10.6, 3.05), (s * 2.4, -11.72, 2.9), (s * 2.4, -11.35, 2.4), (s * 2.4, -10.6, 2.4)], .06, "acero", 5) for s in (1, -1)]
    rotulo(o, Cara.entre(o, (2.7, 9.6, 1.35), (-2.7, 9.6, 1.35), (-2.7, 11.2, 2.42), (2.7, 11.2, 2.42)).q(0, .05, .02), "ДОГМА", .62)


def torre_lados(o):
    """Media torre: se copia espejada."""
    o.en("torre_l", "torre")
    p = coraza(o, STO, "negro2", ["arena", "arena", "violeta"], ["arena", "arena_o", "arena"], e=.12, ch=.04, junta=.02, falda=["arena_o", "arena_o", "arena_o"])
    f = lambda i, j: Cara.entre(o, p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1), .12)
    # cuña: ladrillos arriba y abajo del canto
    F = f(0, 2); ladrillos(F, F.w * .82, F.h * .8, 4, 2, lambda i, j: mezcla(i, j, 0), .28)
    F = f(0, 1); ladrillos(F, F.w * .8, F.h * .8, 4, 1, lambda i, j: ("escama_o", "escama")[i % 2], .24)
    F = f(1, 2); ladrillos(F, F.w * .94, F.h * .78, 5, 2, lambda i, j: None if i < 2 and j == 0 else mezcla(i, j, 1), .22)
    # la chapa violeta con el sol y la cruz
    F = f(2, 2); a, b = F.w * .46, F.h * .46; sol_en(F, 0, 0, .64, [(-a, -b), (a, -b), (a, b), (-a, b)], 22)
    o.tubo([p(1, 3) + V([.1, 0, .1]), p(0, 3) + V([.12, .05, .1])], .05, "neon", 5)
    lanzahumo(o, p(1, 2) + V([-.1, -1.3, .75]), -62, 4, True, .8)
    # tiras del Contrato, colgadas de la jaula
    for y, h in ((-1.15, 1.15), (-3.05, 1.35), (-4.9, 1.1)):
        contrato(o, (LUZ + .1, y, 3.6), .72, h, X, viento=.06)
    # techo de chapa de la bóveda, con el sol pintado: sale del lomo y cae para los dos lados
    u = .62; x1, z1 = LUZ * u, Z0 + HB * (.62 * (1 - u) + .38 * math.sqrt(1 - u * u)); y0, y1 = YS[0] + .25, YS[-1] - .25; zt = Z0 + HB + .06
    F = Cara.entre(o, (x1, y1, z1 + .12), (x1, y0, z1 + .12), (.05, y0, zt + .12), (.05, y1, zt + .12), .0); a, b = F.w / 2, F.h / 2
    lamina(o, [F(-a, -b), F(a, -b), F(a, b), F(-a, b)], F.n, "arena_o", e=.07); q = lambda x, y, k=0.: F(x, y, .09 + k)
    rayos(o, q, [(-a + .06, -b + .06), (a - .06, -b + .06), (a - .06, b), (-a + .06, b)], (0, b), 32, .0); poli(o, lambda x, y, k=0.: q(x, y, .004 + k), [(.86 * math.cos(t), b + .86 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 15)], "amb_p"); F.fila(-a + .2, -b + .14, a - .2, -b + .14, 9, .07)
    poli(o, lambda x, y, k=0.: q(x, y, .008 + k), [(-.1, b - .8), (.1, b - .8), (.1, b), (-.1, b)], "tinta"); poli(o, lambda x, y, k=0.: q(x, y, .009 + k), [(-.5, b - .42), (.5, b - .42), (.5, b - .22), (-.5, b - .22)], "tinta")
    bocina(o, (LUZ - .1, YS[0] + .35, 3.35), (.3, 1, .05), .66)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, .1), 3.4, .3, "negro2", "z", 30)
    for s in (1, -1):
        w = Cara(o, (s * 4.12, .2, .62), Y * s, Z); rotulo(o, w.q(s * -.1, .0, .1), "§33", .42, "rotulo")
    # techo de adelante: el sol alrededor de la escotilla de la comandancia, óptica y estación
    T = Cara(o, (1.35, .55, 2.55), X, Y); T.escotilla(0, 0, .72, m="ambar", vision=4)
    visor(o, (1.5, 2.55, 2.2), .92); o.caja((-.9, 2.7, 2.35), (1.0, 1.0, .5), "arena_o", b=.1); o.caja((-.9, 3.22, 2.38), (.74, .04, .26), "lente")
    T = Cara(o, (0, -3.4, 2.6), X, Y); T.panel(0, .2, 3.2, 2.9, "arena_c", .3, .1); T.manija(-1.0, .2, .6, 90); T.manija(1.0, .2, .6, 90)
    boveda(o, YS, lambda y: LUZ, Z0, HB, lambda y: 2.3, 6)
    canasto(o, (0, -6.15, .75), (4.6, 1.1, 1.1)); rollo(o, (0, -6.1, 2.1), 3.8, .28)
    # interceptores contra misiles, en las esquinas de atrás
    for s in (1, -1):
        o.mover(mat(rot("z", -s * 68) @ rot("x", 10), (s * 2.95, .1, 2.42))); o.cil((0, 0, 0), .42, .24, "grafito", "z", 12); tubos(o, (0, 0, .26), .14, .95, 3, 1, "arena_o", tapa="ambar"); o.volver()
    o.cil((FLAG[0], FLAG[1], 4.3), .05, 4.3, "acero", "z", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.08, 0), (.12, .12), (.02, .36)], "bronce", "z", 7); antena_l(o, (-2.5, -5.2, 2.35), 5.2)


def canon_(o):
    """Origen en los muñones, hacia +Y."""
    o.en("canon", "canon"); k0 = len(o.partes)
    o.loft([[V([x, y, z]) for x, z in ((0, -h), (w * .8, -h), (w, -h * .4), (w, h * .4), (w * .8, h), (0, h))] for y, w, h in ((1.7, .55, .52), (1.2, .95, .7), (-.6, 1.05, .78))], "arena_o"); espejar(o, k0)
    F = Cara(o, (0, .3, .76), X, Y); F.panel(0, 0, 1.2, 1.1, "arena_c", .15)
    o.torno((0, 1.6, 0), [(.42, 0), (.66, .03), (.66, .22), (.42, .26)], "canto", "y", 20, tapas=False)
    camisa(o, 1.8, 5.6, 4, .48, m=("arena", "arena_o"), r2=.42)
    o.torno((0, 7.2, 0), [(.32, 0), (.29, LARGO - 8.0)], "tubo", "y", 16, tapas=False); o.torno((0, 8.4, 0), [(.3, 0), (.5, .3), (.5, 1.6), (.3, 1.9)], "arena_c", "y", 18, tapas=False)
    [o.torno((0, 8.4 + d, 0), [(.4, 0), (.54, .01), (.54, .14), (.4, .15)], "canto", "y", 18, tapas=False) for d in (.36, 1.4)]
    y = LARGO - 1.3; o.torno((0, y, 0), [(.3, 0), (.46, .08), (.46, 1.2), (.4, 1.3), (.18, 1.3), (.18, .4)], "tubo", "y", 16, tapas=False); o.cil((0, y + .6, 0), .18, .04, "hueco", "y", 12)
    for d in (.3, .75):
        [o.caja((s * .43, y + d, 0), (.1, .28, .4), "hueco") for s in (1, -1)]
    o.torno((0, y - .04, 0), [(.3, 0), (.5, .02), (.5, .14), (.3, .16)], "canto", "y", 16, tapas=False)
    # cuna y canaleta de la rotativa
    x, yy, z = MINI; o.caja((x, yy - .95, z), (.95, 1.5, 1.1), "arena_o", b=.12); o.caja((x + .1, yy - .7, z + .6), (.6, .9, .14), "canto", b=.04)


def construir():
    o = Obra()
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); OR.modelar(o, cubo="canto", disco="arena_c"); estacion(o, "arma", "arma", L=3.2, r=.1, humo=False)
    rotativa(o, "mini", "canon", "rotor", "rotor", L=4.3, R=.34, r=.105)
    campana(o, e=.62); o.en("campana", "campana"); estandarte(o, "bandera", "bandera", 2.7, 1.75)
    c = V(TORRE) + V(CANON)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, c), igual)]; o.copias["arma"] = [(mat(I3 * .78, V(TORRE) + V(ARMA)), igual)]
    o.copias["mini"] = o.copias["rotor"] = [(mat(None, c + V(MINI)), igual)]; o.copias["campana"] = [(mat(None, V(TORRE) + V(CAMP)), igual)]; o.copias["bandera"] = [(mat(None, V(TORRE) + V(FLAG)), igual)]
    return o


ESCAPES = ()
TIROS = (14, 48)
TIROS_A = (4, 7, 10, 62, 65, 68)
TIROS_R = tuple(range(24, 41, 2))
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "boca_mini") for c in TIROS_R] + [(c, "boca_arma") for c in TIROS_A]))


def huesos():
    T = V(TORRE); c, a = T + V(CANON), T + V(ARMA); r = c + V(MINI)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "rotor": ("canon", tuple(r)), "boca_mini": ("canon", tuple(r + V([0, 4.8, 0]))),
         "arma": ("torre", tuple(a)), "boca_arma": ("arma", tuple(a + V([0, 2.9, .78]))), "campana": ("torre", tuple(T + V(CAMP))), "bandera": ("torre", tuple(T + V(FLAG)))}
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS if a == "attack" else (), empuje=.14)
    s = math.sin; p["canon"] = (rot("x", -.6 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 8 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 26 * s(w + .8) - 26 * s(.8)) if a == "idle" else I3, (0, 0, 0)); p["rotor"] = (I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 12 * suave(f, 0, 11) - 24 * suave(f, 20, 44) + 12 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1.6 * (suave(f, 0, 11) - suave(f, 60, 71))), (0, -1.0 * max(golpe(f, c, 1.1, 9) for c in TIROS), 0))
        p["rotor"] = (rot("y", 60 * round(22 * suave(f, 18, 46) * 1000) / 1000), (0, 0, 0)); p["arma"] = (I3, (0, rafaga(f, TIROS_A, .08), 0))
    p["campana"] = (rot("x", {"idle": 7, "move": 22, "attack": 13}[a] * s((2 if a != "attack" else 3) * w)), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    OR.pose(p, a, t)
    return p
