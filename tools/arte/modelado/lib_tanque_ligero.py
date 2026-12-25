"""Tanque ligero del Liberculto, el Salmo: cazadrones y rompetrincheras. Casco chato de tanque anfibio soviético, cinco ruedas grandes a la vista y una torre partida al medio: dos
cachetes blindados y, entre ellos, una rotativa de 35 mm que se alimenta de un tambor. Atrás lleva el radar que le marca los blancos y un dron de la Fe en su plataforma,
que sale a mirar por delante."""
from lib_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-34, 52, 19), (0, .8, 2.9), 80), "arriba": ((-26, 34, 50), (0, 0, 2.2), 72), "costado": ((62, 6, 9), (0, .6, 3), 82), "atras": ((36, -46, 22), (0, -.5, 2.8), 80), "frente": ((-14, 60, 7), (0, 1, 2.8), 80)}
R = 1.12
RUEDAS = tuple(5.3 - 2.6 * i for i in range(5))
OR = Cadena([(-7.7, 2.05, .85), (7.75, 1.95, .8), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=60, ancho=1.45, ruedas=RUEDAS, R=R, XO=3.4)
_m = ((2.55, 2.75), (4.05, 2.8), (4.2, 3.15), (3.9, 3.62), (2.7, 3.85))
SEC = [(10.0, ((1.9, 2.15), (3.9, 2.25), (4.0, 2.42), (3.75, 2.55), (2.4, 2.62))), (4.5, _m), (.9, _m), (-3.2, _m), (-7.2, _m), (-9.0, ((2.5, 2.8), (3.95, 2.85), (4.1, 3.15), (3.8, 3.55), (2.6, 3.75)))]
TORRE, CANON = (0, -.7, 3.92), (0, .9, 1.35)
LARGO, RADAR, DRON = 7.0, (0, -3.1, 2.35), (0, -7.0, 4.75)
LAT = (2.98, 1.55, 1.05)
FLAG = (-1.7, -3.55, 5.6)
KD = 1.0


def cara(o, pt, i, j, k=.1):
    return Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena", ("arena", "arena", "violeta", "violeta", "arena"), "arena"], (None, "arena", "arena_o", "arena", "arena"), base="negro2", e=.1, ch=.035, junta=.02)
    # faldón corto de ladrillos: las ruedas quedan a la vista
    F = Cara(o, (4.22, .1, 2.75), Y, Z); F.placa(0, 0, 14.6, .72, "arena_o", .08, .2); ladrillos(F, 14.2, .62, 10, 1, lambda i, j: mezcla(i, 1, 4), .2, .08)
    F = cara(o, pt, 1, 3); F.panel(0, 0, F.w - .4, F.h - .22, "arena_c", .1, .07); F.cierre(-.9, 0, .1); F.cierre(.9, 0, .1)
    F = cara(o, pt, 3, 3); F.rejilla(0, 0, 3.0, F.h - .2, 9, vert=True)
    herramientas(cara(o, pt, 2, 3, .12), 0, .12, 2.6)
    F = cara(o, pt, 0, 3); F.panel(-1.6, 0, 1.6, .5, "arena_c", .1, .07); F.manija(-1.6, 0, .5)
    faro(o, (3.15, 9.35, 2.92), .8); o.tubo([(2.6, 9.3, 2.7), (2.6, 9.75, 3.25), (3.7, 9.75, 3.2), (3.7, 9.3, 2.65)], .05, "grafito", 5); ancla_remolque(o, (1.4, 9.95, 1.95), .9); o.caja((3.4, 9.75, 1.85), (1.4, .06, .8), "goma")
    # popa: hidrojets y luces
    o.cil((1.75, -9.1, 1.9), .5, .9, "arena_c", "y", 18, b=.06); o.torno((1.75, -9.55, 1.9), [(.44, 0), (.56, .02), (.56, .16), (.44, .18)], "canto", "y", 18, tapas=False)
    o.cil((1.75, -9.56, 1.9), .4, .03, "hueco", "y", 14); [o.caja((0, 0, 0), (.76, .05, .06), "grafito", r=rot("y", g), t=(1.75, -9.58, 1.9)) for g in (0, 60, 120)]; o.caja((3.45, -9.08, 3.25), (.5, .1, .2), "roja", b=.02)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.0, z0), (2.5, z0 + .45), (2.5, 2.9), (-2.5, 2.9), (-2.5, z0 + .45), (-2.0, z0), (0, z0))] for y, z0 in ((9.95, 2.18), (8.0, 1.15), (-7.6, 1.1), (-8.9, 1.9))], "arena_o")
    # el sol sale de la escotilla de quien maneja
    F = Cara.entre(o, (2.4, 10.0, 2.62), (-2.4, 10.0, 2.62), (-2.7, 4.5, 3.85), (2.7, 4.5, 3.85), .1); a = F.h / 2 - .12
    sol_en(F, 0, .55, 1.12, [(-2.3, -a), (2.3, -a), (2.55, a), (-2.55, a)], 26, dib=False, g=.03)
    G = Cara(o, F(0, .55, .02), F.ux, F.uy); o.chapa([G(1.06 * x, 1.06 * y) for x, y in [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]], "grafito", e=.08, junta=0, ch=.02); o.chapa([G(.97 * x, .97 * y, .06) for x, y in [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]], "ambar", e=.12, junta=0, ch=.04)
    emblema(o, lambda x, y, k=0.: G(x, y, .195 + k), .8, disco=False)
    for u in (-.75, 0, .75):
        T = Cara(o, F(u, 1.95, .0), -F.ux, -F.uy); T.periscopio(0, 0, 0)
    ladrillos(Cara(o, F(0, -2.05, .0), F.ux, F.uy), 4.3, .72, 6, 1, lambda i, j: mezcla(i, j, 1), .22)
    peligro(o, (0, 10.06, 2.4), -X, Z, 3.9, .3)
    o.cil((0, TORRE[1], 3.94), 2.55, .14, "grafito", "z", 28)
    # popa: plataforma del dron, rejilla, tronco
    T = Cara(o, (0, -7.0, 3.98), X, Y); T.placa(0, 0, 3.6, 3.0, "arena_o", .14, .3); T.placa(0, 0, 3.3, 2.7, "arena_c", .06, .25, .14)
    for g in range(4):
        r = rot("z", 90 * g); c = r @ V([0, 1.5 if g % 2 == 0 else 1.65, 0]); peligro(o, T(c[0], c[1] * (.82 if g % 2 == 0 else 1.) , .21) if g % 2 == 0 else T(c[0] * .9, 0, .21), X if g % 2 == 0 else Y, Y if g % 2 == 0 else -X, 2.5 if g % 2 == 0 else 2.0, .22)
    for s in (1, -1):
        o.tubo([(s * .5, -7.0 + d, 4.2) for d in (-.9, .9)], .06, "grafito", 5)
    F = Cara(o, (0, -9.06, 3.36), X, Z); F.panel(0, .05, 2.4, .66, "arena_c", .15); rotulo(o, F.q(0, .05, .15), "§12", .46)
    tronco(o, (0, -9.5, 2.62), 5.4, .26); [o.tubo([(s * 1.9, -9.0, 2.95), (s * 1.9, -9.82, 2.8), (s * 1.9, -9.5, 2.32), (s * 1.9, -9.0, 2.4)], .05, "acero", 5) for s in (1, -1)]
    antena_l(o, (2.2, -8.3, 3.75), 4.6)
    rotulo(o, Cara.entre(o, (2.0, 8.0, 1.15), (-2.0, 8.0, 1.15), (-2.0, 9.95, 2.18), (2.0, 9.95, 2.18)).q(0, .1, .02), "ПСАЛОМ", .5)


# los cachetes: perfil en (y, z) de la torre
CACH = [(-3.3, .22), (1.9, .22), (3.55, .75), (2.2, 1.7), (-.6, 2.2), (-2.6, 2.2), (-3.5, 1.5)]


def torre_lados(o):
    """Un cachete con lo suyo: se copia espejado."""
    o.en("torre_l", "torre")
    o.losa(CACH, .92, 2.55, "arena", ch=.32); o.losa([(-2.9, .4), (1.7, .4), (2.9, .8), (1.9, 1.45), (-.6, 1.85), (-2.4, 1.85), (-2.9, 1.35)], 2.5, 2.66, "violeta", ch=.05)
    F = Cara(o, (2.66, -1.35, 1.1), Y, Z); sol_en(F, 0, 0, .56, [(-1.4, -.6), (1.35, -.6), (1.35, .55), (.6, .62), (-1.0, .62), (-1.4, .3)], 22)
    F = Cara(o, (2.66, .85, .95), Y, Z); ladrillos(F, 1.5, .9, 2, 2, lambda i, j: mezcla(i, j, 2), .18)
    # cuña del frente y techo
    F = Cara.entre(o, (2.5, 3.55, .75), (.95, 3.55, .75), (.95, 2.2, 1.7), (2.5, 2.2, 1.7), .0); F.panel(0, .0, 1.25, 1.35, "arena_c", .15, .08)
    o.tubo([(.98, 3.6, .78), (2.3, 3.6, .78)], .045, "neon", 5)
    T = Cara(o, (1.72, -1.6, 2.2), X, Y); T.escotilla(0, 0, .56, vision=3)
    lanzahumo(o, (2.35, -2.9, 1.75), -72, 3, True, .78)
    contrato(o, (2.74, .05, 1.75), .62, 1.5, X, viento=.08)
    bocina(o, (2.0, -3.25, 2.55), (.35, 1, .08), .7); o.tubo([(2.0, -3.3, 2.1), (2.0, -3.3, 2.5)], .06, "grafito", 5)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, .12), 2.45, .3, "negro2", "z", 28); o.caja((0, -.4, .4), (2.0, 5.4, .3), "negro2", b=.04)
    # el tambor de munición y la caja del radar, detrás del arma
    o.torno((0, -3.35, 1.15), [(.2, 0), (.86, .02), (.92, .1), (.92, 1.5), (.86, 1.58), (.2, 1.6)], "ambar", "y", 20); [o.torno((0, -3.35 + d, 1.15), [(.9, 0), (.96, .01), (.96, .1), (.9, .11)], "grafito", "y", 20, tapas=False) for d in (.3, 1.15)]
    o.cil((0, -3.4, 1.15), .3, .1, "grafito", "y", 8); o.caja((0, -3.05, 2.05), (1.7, .8, .3), "arena_o", b=.05)
    visor(o, (-1.72, .75, 1.95), .9); o.caja((1.72, .95, 2.05), (.95, .95, .42), "arena_o", b=.08); o.caja((1.72, 1.44, 2.07), (.7, .04, .22), "lente")
    canasto(o, (0, -4.1, .5), (3.6, .9, .85))
    o.cil((FLAG[0], FLAG[1], 3.75), .05, 3.9, "acero", "z", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.08, 0), (.12, .12), (.02, .36)], "bronce", "z", 7)
    # radar: antena plana de dos caras que da vueltas
    o.en("radar", "radar"); o.cil((0, 0, .15), .3, .3, "grafito", "z", 12); o.caja((0, 0, .42), (.5, .5, .3), "arena_o", b=.05)
    for s in (1, -1):
        F = Cara(o, (0, s * .16, 1.15), -X * s, V([0, -s * .16, 1])); F.panel(0, 0, 2.5, 1.2, "arena_c", .25, .1); F.placa(0, 0, 2.2, .92, "antena", .04, .18, .13); [F.caja(0, -.3 + .2 * i, 2.0, .03, .03, "grafito", .165, .0) for i in range(4)]
    o.caja((0, 0, 1.85), (1.2, .12, .1), "neon", b=.02)


def canon_(o):
    """La cuna de la rotativa, entre los cachetes. Origen en los muñones, hacia +Y."""
    o.en("canon", "canon"); k0 = len(o.partes)
    o.loft([[V([x, y, z]) for x, z in ((0, -h), (w * .8, -h), (w, -h * .5), (w, h * .5), (w * .75, h), (0, h))] for y, w, h in ((1.0, .62, .66), (.5, .74, .76), (-1.7, .74, .72), (-2.3, .5, .5))], "arena_o"); espejar(o, k0)
    T = Cara(o, (0, -.6, .76), X, Y); T.panel(0, 0, .9, 1.7, "violeta", .14, .08); T.manija(0, .3, .45); T.manija(0, -.4, .45)
    o.cil((0, -.2, 0), .34, 1.95, "grafito", "x", 14, b=.05)


def armas(o):
    pesada(o, "lateral", "lateral", L=3.0, r=.1); o.caja((-.12, -.5, -.36), (.3, 1.0, .3), "grafito", b=.05)
    o.copias["lateral"] = [(mat(None, V(TORRE) + V(LAT)), suf("D")), (mat(None, V(TORRE) + V([-LAT[0], LAT[1], LAT[2]])) @ ESX, suf("I"))]


def construir():
    o = Obra()
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); armas(o); OR.modelar(o, cubo="canto", disco="arena_c")
    rotativa(o, "mini", "canon", "rotor", "rotor", L=LARGO, R=.44, r=.15); c = V(TORRE) + V(CANON)
    A = dron(o, e=KD); estandarte(o, "bandera", "bandera", 2.5, 1.65)
    o.copias["dron"] = [(mat(None, DRON), igual)]; o.copias["aspa"] = [(mat(None, V(DRON) + V(q)), suf(str(i))) for i, q in enumerate(A)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE); o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, c), igual)]
    o.copias["mini"] = o.copias["rotor"] = [(mat(None, c + V([0, 1.1, 0])), igual)]; o.copias["radar"] = [(mat(None, V(TORRE) + V(RADAR)), igual)]; o.copias["bandera"] = [(mat(None, V(TORRE) + V(FLAG)), igual)]
    o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
RAF = tuple(range(12, 30)) + tuple(range(44, 62))
DISPAROS = tuple(sorted([(c, "muzzle_main") for c in RAF[::2]] + [(c + i, f"boca_{n}") for i, n in enumerate("DI") for c in (6, 9, 32, 35, 38, 64)]))


def huesos():
    T = V(TORRE); c = T + V(CANON); r = c + V([0, 1.1, 0])
    H = {"hull": (None, (0, 0, 2.6)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "rotor": ("canon", tuple(r)), "muzzle_main": ("canon", tuple(r + V([0, LARGO + .5, 0]))), "radar": ("torre", tuple(T + V(RADAR))), "bandera": ("torre", tuple(T + V(FLAG))), "dron": (None, DRON)}
    for s, n in ((1, "D"), (-1, "I")):
        q = T + V([s * LAT[0], LAT[1], LAT[2]]); H[f"lateral_{n}"] = ("torre", tuple(q)); H[f"boca_{n}"] = (f"lateral_{n}", tuple(q + V([0, 3.4, 0])))
    for i, (a, b) in enumerate([(s * KD, t * KD) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", (DRON[0] + a, DRON[1] + b, DRON[2] + .24 * KD))
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2)
    s = math.sin; tira = a == "attack"; N = ANIMS[a]
    p["torre"] = (rot("z", 16 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 4 + 4 * s(w - 1.57)) if a == "idle" else rot("x", -.8 * s(w)) if a == "move" else I3, (0, 0, 0)); p["rotor"] = (I3, (0, 0, 0))
    for n in "DI":
        p[f"lateral_{n}"] = (I3, (0, rafaga(f, [c for c, h in DISPAROS if h == f"boca_{n}"], .1) if tira else 0, 0))
    if tira:
        p["torre"] = (rot("z", 18 * suave(f, 0, 11) - 34 * suave(f, 29, 43) + 16 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 3 * (suave(f, 0, 11) - suave(f, 62, 71))), (0, -.06 * (f % 2) * (f in RAF), 0))
        p["rotor"] = (rot("y", 1500 * suave(f, 4, 68)), (0, 0, 0))                    # 1500 = 25 pasos de caño: el bucle cierra
        p["hull"] = (rot("x", .12 * s(12 * w)), (0, -.03 * (f in RAF), 0))
    p["radar"] = (rot("z", {"idle": 360, "move": 180, "attack": 360}[a] * t), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    # el dron: en reposo y en combate despega, mira y vuelve; en marcha acompaña posado
    k = 0. if a == "move" else (suave(t, .08, .3) - suave(t, .72, .95)); u = 2 * math.pi * t
    p["dron"] = (rot("x", -6 * k) @ rot("y", 5 * s(2 * u) * k), (k * (3.0 + .7 * s(2 * u)), k * .8 * math.cos(2 * u), 4.2 * k + .25 * k * s(3 * u)))
    for i in range(4):
        g = 0 if a == "move" else 90 * round(N * .34) * suave(t, .02, .98)
        p[f"dron_h_{i}"] = (rot("z", (1 if i in (0, 3) else -1) * g), (0, 0, 0))
    OR.pose(p, a, t)
    return p
