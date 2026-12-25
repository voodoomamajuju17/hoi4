"""Marina del Liberculto, el Bautismo: una lancha de carrera con ocho ruedas. Sale del agua sin frenar, esconde las hélices y sigue. Casco en V de los astilleros del Dniéper, una torre
con dos rotativas a proa, ventanas ojivales, los tubos de cohetes como caños de órgano y un campanario al que se engancha el dron. Adelante, el sol de la bandera hecho mascarón."""
from lib_tierra import *

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-34, 52, 20), (0, 1.2, 5.2), 84), "arriba": ((-26, 34, 50), (0, 1, 4), 82), "costado": ((62, 8, 10), (0, 1.2, 5.6), 90), "atras": ((34, -48, 24), (0, 0, 5), 84)}
RR, RAN, XR = 1.55, 1.25, 3.75
EJES = (8.2, 3.0, -2.4, -7.6)
_m = ((2.0, 1.9), (2.9, 2.9), (5.2, 3.95), (4.6, 5.7), (3.7, 6.1))
SEC = [(15.6, ((.2, 4.9), (.45, 5.1), (.62, 5.45), (.55, 5.85), (.3, 6.0))), (12.6, ((.9, 2.9), (1.9, 3.7), (3.1, 4.8), (2.8, 5.95), (2.1, 6.15))), (9.2, ((1.7, 2.1), (2.8, 3.1), (4.8, 4.15), (4.25, 5.8), (3.3, 6.1))), (5.6, _m), (1.4, _m), (-2.8, _m), (-7.0, _m), (-11.4, _m)]
CAB = [(6.0, ((2.0, 6.0), (2.6, 6.05), (2.7, 6.15), (2.6, 6.3), (2.2, 6.4))), (3.6, ((2.6, 6.0), (3.5, 6.05), (3.6, 6.4), (2.95, 8.4), (2.3, 8.7))), (.2, ((2.6, 6.0), (3.5, 6.05), (3.6, 6.4), (2.95, 8.5), (2.3, 8.8))), (-3.2, ((2.6, 6.0), (3.5, 6.05), (3.6, 6.4), (2.95, 8.5), (2.3, 8.8))), (-4.4, ((2.5, 6.0), (3.3, 6.05), (3.4, 6.4), (2.8, 7.9), (2.2, 8.1)))]
TORRE, CUNA, SEP = (0, 9.6, 6.15), (0, .9, 1.25), .95
LG = 4.6
TUBO = (1.75, -1.5, 9.15)
LAT = (3.55, -6.1, 7.35)
ARCO = -8.9
DRON, FLAG = (0, -6.4, 7.35), (3.3, -10.9, 12.2)
KD = .95


def cara(o, pt, i, j, k=.1):
    return Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena_o", "arena", ("ambar", "arena", "arena", "violeta", "arena", "violeta", "arena"), "arena"], ("arena", "arena_c", "arena", "arena", "arena", "arena", "arena"), base="negro2", e=.1, ch=.035, junta=.02)
    o.tubo([pt(i, 3) + V([.16, 0, .0]) for i in range(8)], .06, "neon", 5); o.tubo([pt(i, 3) + V([.1, 0, -.16]) for i in range(8)], .13, "goma", 7)
    F = cara(o, pt, 2, 3); sol_en(F, .2, -.05, .66, [(-1.6, -F.h / 2 + .1), (1.6, -F.h / 2 + .1), (1.6, F.h / 2 - .1), (-1.6, F.h / 2 - .1)], 24)
    F = cara(o, pt, 4, 3); ladrillos(F, 3.6, 1.4, 4, 2, lambda i, j: mezcla(i, j, 3), .2); F = cara(o, pt, 6, 3); F.rejilla(0, 0, 3.2, 1.3, 8, vert=True); F = cara(o, pt, 3, 3); F.panel(0, 0, 3.4, 1.35, "arena_c", .2, .07); F.manija(-1.0, .2, .5); F.cierre(1.2, 0, .1)
    F = cara(o, pt, 5, 3); peligro(o, F(0, -.55, .02), F.ux, F.uy, 3.7, .3); F.puerta(0, .2, 2.4, .9, "arena_c", 3)
    # ejes y pasarruedas
    for y in EJES:
        o.cil((2.4, y, RR), .42, 2.4, "grafito", "x", 12); o.tubo([(2.3, y + .7, 3.1), (3.0, y + .1, RR + .3)], .2, "ambar", 8); o.tubo([(2.3, y - .7, 3.1), (3.0, y - .1, RR + .3)], .13, "acero", 7)
    q = carroceria(o, CAB, [None, "arena_o", ("arena", "arena", "violeta", "arena"), ("arena", "arena", "arena", "arena")], (None, "arena_c", "arena", "arena"), base="negro2", e=.08, ch=.03, junta=.018)
    for i, us in ((1, (0,)), (2, (0,))):                               # ventanas ojivales
        F = cara(o, q, i, 3, .08)
        for u in (-.85, .85):
            ventanal(o, F(u, -.95), F.ux, F.uy, 1.25, 1.95, "vidrio", "ambar", e=.1); o.tubo([F(u, -.8, .13), F(u, .75, .13)], .035, "negro2", 4)
    o.tubo([q(i, 4) + V([.1, 0, .08]) for i in (1, 2, 3)], .05, "neon", 5)
    # tubos de cohetes: tres por lado, de distinto largo como un órgano
    o.caja((TUBO[0], TUBO[1], 8.75), (1.9, 2.4, .35), "arena_o", b=.05)
    o.mover(mat(rot("x", 20), TUBO))
    for i in range(3):
        for j in range(2):
            x, z, L = (i - 1) * .58, .12 + j * .58, 4.4 - .55 * i; o.torno((x, -1.6, z), [(.25, 0), (.25, L), (.2, L), (.2, L - .3)], "bronce" if (i + j) % 2 else "ambar", "y", 12, tapas=False); o.cil((x, -1.6 + L - .3, z), .2, .04, "violeta", "y", 10); o.cil((x, -1.6, z), .25, .06, "negro2", "y", 10); [o.torno((x, -1.6 + d, z), [(.25, 0), (.29, .01), (.29, .1), (.25, .11)], "grafito", "y", 12, tapas=False) for d in (.4, L - .5)]
    o.caja((0, .2, .4), (1.95, .25, 1.4), "grafito", b=.04); o.volver()
    # cubierta de popa: borda, propulsión y campanario
    o.tubo([(3.9, -4.8, 6.2), (3.9, -4.8, 7.0), (3.9, -10.9, 7.0), (3.9, -10.9, 6.2)], .06, "grafito", 5); o.caja((3.95, -7.9, 6.55), (.1, 5.8, .62), "arena", b=.03)
    o.torno((1.6, -12.0, 2.7), [(.72, -.7), (.95, -.65), (.98, .5), (.8, .62), (.72, .5)], "ambar", "y", 20, cerrado=True, tapas=False); o.cil((1.6, -12.1, 2.7), .22, .8, "grafito", "y", 10, b=.05); [o.caja((0, 0, .45), (.36, .1, .66), "bronce", r=rot("y", g) @ rot("z", 28), t=(1.6, -12.1, 2.7)) for g in range(0, 360, 72)]; o.caja((1.6, -12.75, 2.7), (.1, .5, 1.6), "arena_o", b=.02); o.caja((4.0, -11.55, 5.0), (.7, .1, .22), "roja", b=.02)
    faro(o, (2.3, 12.55, 6.45), .8); lanzahumo(o, (3.3, 4.6, 6.9), -50, 4, True, .8); contrato(o, (3.98, -5.6, 6.95), .7, 1.9, X, viento=.07); contrato(o, (3.98, -9.6, 6.95), .7, 1.7, X, viento=.07)
    o.caja((3.1, 11.3, 6.12), (.18, .7, .18), "grafito", b=.04)


def medio(o):
    o.en("medio", "hull")
    # mascarón: el sol de la bandera, de chapa
    o.mover(mat(rot("x", 12) * .74, (0, 15.72, 5.4)))
    for i in range(16):
        t = 2 * math.pi * i / 16; L = 1.75 if i % 2 else 1.35; d = V([math.cos(t), 0, math.sin(t)]); e = V([-math.sin(t), 0, math.cos(t)]); lamina(o, [d * .75 - e * .17, d * .75 + e * .17, d * L], Y, "bronce" if i % 2 else "ambar", e=.1, dorso="negro2", ch=.02)
    o.cil((0, .08, 0), .95, .2, "ambar", "y", 28, b=.04); emblema(o, lambda x, y, k=0.: V([-x, .2 + k, y]), .86, disco=False); o.torno((0, .1, 0), [(.95, 0), (1.03, .02), (1.03, .1), (.95, .12)], "neon", "y", 28, tapas=False); o.volver()
    o.caja((0, 14.6, 5.9), (1.0, 2.0, .3), "arena_o", b=.06)
    o.cil((0, TORRE[1], 6.22), 2.0, .16, "grafito", "z", 26)
    # parabrisas
    F = Cara.entre(o, (2.4, 6.0, 6.4), (-2.4, 6.0, 6.4), (-2.6, 3.6, 8.6), (2.6, 3.6, 8.6), .06); F.placa(0, 0, 4.9, 2.9, "arena", .06, .3)
    for u, w in ((-1.55, 1.25), (0, 1.5), (1.55, 1.25)):
        F.ventana(u, .25, w, 1.15, .2, "arena_o")
    peligro(o, F(0, -1.05, .08), F.ux, F.uy, 4.4, .34)
    T = Cara(o, (0, 0, 8.86), X, Y); T.escotilla(0, 1.9, .62, vision=5); visor(o, (0, .3, 8.8), .95); [antena_l(o, (s * 2.0, -3.6, 8.4), 4.6) for s in (1, -1)]; bocina(o, (1.3, 2.7, 9.0), (.35, 1, 0), .8); bocina(o, (-1.3, 2.7, 9.0), (-.35, 1, 0), .8)
    T = Cara(o, (0, 12.4, 6.2), X, Y); T.escotilla(0, 0, .55)
    F = Cara(o, (0, -4.5, 7.1), X, Z); F.puerta(0, 0, 2.6, 1.7, "arena_c", 4)
    # plataforma del dron y popa
    T = Cara(o, (0, DRON[1], 6.2), X, Y); T.placa(0, 0, 3.6, 3.0, "arena_o", .14, .3); sol_en(T, 0, 0, .9, [(-1.6, -1.3), (1.6, -1.3), (1.6, 1.3), (-1.6, 1.3)], 24, g=.16); [o.tubo([(s * .5, DRON[1] + d, 6.75) for d in (-.9, .9)], .06, "grafito", 5) for s in (1, -1)]; [o.tubo([(s * .5, DRON[1] + d, 6.3), (s * .5, DRON[1] + d, 6.75)], .05, "grafito", 5) for d in (-.7, .7) for s in (1, -1)]
    F = Cara(o, (0, -11.5, 4.6), X, Z); F.panel(0, .1, 5.6, 1.9, "violeta", .3, .1); rotulo(o, F.q(-1.7, .1, .15), "§3", .9); F.sobre(.14).rejilla(1.2, .1, 2.6, 1.3, 7)
    # campanario ojival
    for y in (ARCO, ARCO - 1.0):
        A = [(2.3, 0), *[(a, 2.0 + z) for a, z in ojiva(2.3, 3.4, 8)]]; A = [*A, *[(-a, z) for a, z in A[-2::-1]]]; o.tubo([(a, y, 6.2 + z) for a, z in A], .16, "arena_c", 8)
    A = [(2.3, .1), *[(a, 2.0 + z) for a, z in ojiva(2.3, 3.4, 8)]]; A = [*A, *[(-a, z) for a, z in A[-2::-1]]]
    for a, z in A[1:-1:2]:
        o.tubo([(a, ARCO, 6.2 + z), (a, ARCO - 1.0, 6.2 + z)], .08, "grafito", 5)
    o.tubo([(a * .93, ARCO + .12, 6.2 + z * .965) for a, z in A], .05, "neon", 5); o.torno((0, ARCO - .5, 11.6), [(.35, 0), (.42, .1), (.12, .5), (.05, 1.3), (.01, 1.5)], "bronce", "z", 8); o.tubo([(-.5, ARCO - .5, 12.5), (.5, ARCO - .5, 12.5)], .06, "bronce", 5)
    o.cil((FLAG[0], FLAG[1], 9.2), .06, 6.0, "acero", "z", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.08, 0), (.12, .12), (.02, .36)], "bronce", "z", 7)


def armas(o):
    o.en("torre", "torre"); k0 = len(o.partes)
    pt = coraza(o, [(1.7, .75, .9, .6, .3, .7, 1.3), (.6, 1.5, 1.75, 1.2, .14, .75, 2.05), (-1.3, 1.6, 1.85, 1.25, .14, .8, 2.2), (-2.3, 1.2, 1.4, 1.0, .4, .85, 1.9)], "negro2", ["arena_c", "violeta", "arena"], ["arena", "arena_c", "arena"], e=.08, ch=.03, junta=.018, falda=["arena_o"] * 3); F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .08); ladrillos(F, 1.7, 1.05, 2, 2, lambda i, j: mezcla(i, j, 5), .18)
    espejar(o, k0); o.cil((0, 0, .1), 1.75, .22, "negro2", "z", 24); T = Cara(o, (0, 0, 2.28), X, Y); T.escotilla(-.6, -.75, .5, vision=3); visor(o, (.65, -.4, 2.2), .75)
    o.en("cuna", "cuna"); o.caja((0, -.1, 0), (2.9, .8, .8), "arena_o", b=.12); o.cil((0, -.3, 0), .3, 3.1, "grafito", "x", 12)
    pesada(o, "lateral", "lateral", L=3.2, r=.1, escudo=True); o.tubo([(0, -.4, -.25), (0, -.4, -1.1)], .12, "grafito", 7)


def construir():
    o = Obra(); casco(o); medio(o); armas(o); c = V(TORRE) + V(CUNA)
    rotativa(o, "mini", "cuna", "rotor", "rotor", L=LG, R=.34, r=.115); campana(o, e=1.3); A = dron(o, e=KD); estandarte(o, "bandera", "bandera", 2.9, 1.9, n=14)
    ruedota(o, "rueda", "eje", RR, RAN, llanta="arena_c", cubo="ambar", tacos=12, lados=22)
    o.copias["rueda"] = [(E @ mat(None, (XR, y, RR)), suf(str(i))) for i, y in enumerate(EJES) for E in (np.eye(4), ESX)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["cuna"] = [(mat(None, c), igual)]
    o.copias["mini"] = [(mat(None, c + V([s * SEP, .9, 0])), igual) for s in (1, -1)]; o.copias["rotor"] = [(mat(None, c + V([s * SEP, .9, 0])), suf(n)) for s, n in ((1, "D"), (-1, "I"))]
    o.copias["lateral"] = [(mat(rot("z", -72), LAT), suf("D")), (ESX @ mat(rot("z", -72), LAT), suf("I"))]
    o.copias["campana"] = [(mat(None, (0, ARCO - .5, 11.0)), igual)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]; o.copias["dron"] = [(mat(None, DRON), igual)]; o.copias["aspa"] = [(mat(None, V(DRON) + V(q)), suf(str(i))) for i, q in enumerate(A)]
    o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
RAF = tuple(range(8, 28)) + tuple(range(44, 60))
COH = tuple((30 + 2 * i, "DI"[i % 2]) for i in range(6))
LATS = {"D": (4, 7, 10, 38, 41, 62, 65), "I": (12, 15, 18, 50, 53, 56)}
DISPAROS = tuple(sorted([(c, f"muzzle_{'DI'[i % 2]}") for i, c in enumerate(RAF[::2])] + [(c, f"boca_tubo_{l}") for c, l in COH] + [(c, f"boca_lat_{l}") for l, L in LATS.items() for c in L]))


def huesos():
    c = V(TORRE) + V(CUNA); H = {"hull": (None, (0, 0, 3.4)), "torre": ("hull", TORRE), "cuna": ("torre", tuple(c)), "bandera": ("hull", FLAG), "campana": ("hull", (0, ARCO - .5, 11.0)), "dron": (None, DRON)}
    for s, n in ((1, "D"), (-1, "I")):
        H[f"rotor_{n}"] = ("cuna", tuple(c + V([s * SEP, .9, 0]))); H[f"muzzle_{n}"] = ("cuna", tuple(c + V([s * SEP, LG + 1.4, 0]))); q = V([s * LAT[0], LAT[1], LAT[2]]); d = rot("z", -72 * s) @ Y
        H[f"lateral_{n}"] = ("hull", tuple(q)); H[f"boca_lat_{n}"] = (f"lateral_{n}", tuple(q + d * 3.6)); H[f"boca_tubo_{n}"] = ("hull", tuple(V([s * TUBO[0], TUBO[1], TUBO[2]]) + rot("x", 20) @ V([0, 3.0, .4])))
    for i, y in enumerate(EJES):
        H[f"eje_{i}"] = (None, (0, y, RR))
    for i, (a, b) in enumerate([(s * KD, t * KD) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", (DRON[0] + a, DRON[1] + b, DRON[2] + .24 * KD))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2); s = math.sin; tira = a == "attack"
    p["torre"] = (rot("z", 24 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["cuna"] = (rot("x", 4 + 4 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0))
    if tira:
        p["torre"] = (rot("z", 20 * suave(f, 0, 8) - 38 * suave(f, 27, 43) + 18 * suave(f, 60, 71)), (0, 0, 0)); p["cuna"] = (rot("x", 3 * (suave(f, 0, 8) - suave(f, 60, 71))), (0, -.05 * (f % 2) * (f in RAF), 0)); g = max(golpe(f, c, 1, 4) for c, _ in COH); p["hull"] = (rot("x", .3 * g), (0, -.05 * g, 0))
    for n, k in (("D", 1), ("I", -1)):
        p[f"rotor_{n}"] = (rot("y", k * 1500 * suave(f, 3, 66)) if tira else I3, (0, 0, 0)); d = rot("z", -72 * k) @ Y; G = rot("z", 12 * s(w + k)) if a == "idle" else I3; p[f"lateral_{n}"] = (G, tuple(d * rafaga(f, LATS[n], .12)) if tira else (0, 0, 0))
    for i in range(4):
        p[f"eje_{i}"] = (rot("x", -120 * t if a == "move" else 0), (0, 0, .05 * s(2 * w + i * 1.9) if a == "move" else 0))
    p["campana"] = (rot("x", {"idle": 5, "move": 12, "attack": 16}[a] * s({"idle": 2, "move": 1, "attack": 3}[a] * w)), (0, 0, 0)); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    vuelo(p, a, f, t, w)
    return p
