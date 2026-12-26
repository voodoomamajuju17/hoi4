"""Mecanizado del Néyed, la Qafila (Caravana): dos cuerpos sobre orugas unidos por una articulación, como los que cruzaban la nieve para los yacimientos del norte. En la arena hace lo mismo:
reparte el peso, y si el de adelante cae en un pozo, el de atrás empuja. Adelante la torreta de 35 mm; atrás la tropa, con su torre de viento."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-38, 50, 23), (0, .2, 4.0), 104), "arriba": ((-26, 34, 50), (0, 0, 3), 96), "costado": ((62, 6, 10), (0, 0, 4.2), 108), "atras": ((38, -46, 25), (0, -.6, 4), 100), "frente": ((-14, 60, 14), (0, 2, 4), 98)}
SITIO = {"A": (0, 6.0), "P": (0, -6.3)}
R = .9
RU = (2.7, .9, -.9, -2.7)
OR = Cadena([(-4.2, 1.75, .78), (4.2, 1.7, .74), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=36, ancho=2.1, ruedas=RU, R=R, XO=2.9)
TR = Trenes(OR, SITIO, cubo="grafito", disco="rosa2")
JUNTA = (0, -.15, 2.6)
TORRE, CANON, LARGO = (0, 4.6, 6.3), (0, 1.9, .95), 6.8
MG = (0, -4.2, 6.95)
FLAG = (2.7, -11.2, 12.6)


def cuerpo(o, juego, hueso, SEC, tapa):
    """Caja de un cuerpo: secciones (y, z0, w abajo, w cintura, z cintura, w techo, z techo)."""
    o.en(juego, hueso); o.loft([[V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w1, zc), (wt, z1), (-wt, z1), (-w1, zc), (-w0, z0), (0, z0))] for y, z0, w0, w1, zc, wt, z1 in SEC], tapa)


A = [(11.6, 1.9, 2.4, 2.7, 2.7, 2.3, 3.2), (10.4, 1.3, 2.7, 3.7, 2.9, 2.7, 4.4), (8.0, 1.2, 1.7, 4.0, 3.0, 2.9, 6.1), (1.3, 1.2, 1.7, 4.0, 3.0, 2.9, 6.1), (.7, 1.6, 1.6, 3.7, 3.1, 2.7, 5.6)]
B = [(-1.0, 1.6, 1.6, 3.7, 3.1, 2.8, 6.0), (-1.6, 1.2, 1.7, 4.0, 3.0, 3.0, 6.6), (-11.0, 1.2, 1.7, 4.0, 3.0, 3.0, 6.6), (-11.5, 1.7, 1.6, 3.8, 3.1, 2.8, 6.2)]


def lado_(o, y0, y1, zt, wt, vent):
    """Costado derecho de un cuerpo: caños abajo, chapas inclinadas arriba. vent: índices de chapa con respiradero."""
    L = y0 - y1; F = Cara(o, (4.02, (y0 + y1) / 2, 2.5), Y, Z); o.caja((3.95, (y0 + y1) / 2, 3.12), (.5, L, .14), "arena_o", b=.03); caneria(F, 0, -.05, L - .1, 1.15, 3, .1, ("cano_a", "cano", "cano_v"))
    n = int(round(L / 2.4)); up = V([wt - 4.0, 0, zt - 3.0]); h = np.linalg.norm(up)
    for i in range(n):
        y = y0 - L * (i + .5) / n; F = Cara(o, V([4.0, y, 3.0]) + up * .5, Y, up); F.panel(0, 0, L / n - .1, h - .25, ("arena", "arena", "rosa2")[i % 3], .14, .14)
        if i in vent:
            furjat(F, 0, .35, L / n - .7, 1.0, .17, .4)
        else:
            F.ventana(0, .45, 1.1, .5, .12, "arena_o"); F.cil(0, -.55, .3, .12, "arena_o", .17, 12); F.cil(0, -.55, .16, .04, "hueco", .29, 10)


def delante(o):
    cuerpo(o, "a_medio", "hull", A, "arena_o"); k0 = len(o.partes); lado_(o, 8.0, 1.3, 6.1, 2.9, (2,))
    lamina(o, [(1.9, 10.6, 2.85), (4.0, 10.6, 2.85), (4.0, 11.3, 2.2), (1.9, 11.3, 2.2)], (0, .6, 1), "rosa2", e=.1); [o.chapa([V(q) for q in Q], "arena", e=.1, ch=.03, junta=.03) for Q in ([(4.0, 8.0, 3.02), (3.7, 10.38, 2.92), (2.72, 10.38, 4.42)], [(4.0, 8.0, 3.02), (2.72, 10.38, 4.42), (2.92, 8.0, 6.08)])]; faro(o, (2.2, 11.65, 2.95), .85); o.tubo([(3.1, 10.0, 4.4), (4.3, 10.6, 4.9)], .05, "grafito", 5); o.caja((4.35, 10.62, 4.75), (.5, .1, .9), "arena_o", b=.03); espejar(o, k0)
    G = Cara(o, (V([0, 10.4, 4.42]) + V([0, 8.0, 6.12])) / 2, -X, V([0, -2.4, 1.7])); G.panel(0, 0, 5.1, 2.75, "arena", .2, .13); [G.ventana(u, .45, 1.45, .8, .14, "arena_o") for u in (-1.6, 0, 1.6)]; [G.caja(u, .95, 1.5, .1, .28, "arena_o", .17, .02) for u in (-1.6, 0, 1.6)]
    arabe(o, G.q(0, -.75, .18), "qafila", .72, "cal_p"); G = Cara(o, V([0, 11.0, 3.82]), -X, V([0, -1.2, 1.2])); G.placa(0, 0, 4.6, 1.5, "rosa2", .1, .12); furjat(G, 0, 0, 3.0, .9, .1, .42)
    tuberia(o, [(-3.4, 11.2, 2.5), (-2.4, 12.0, 2.3), (2.4, 12.0, 2.3), (3.4, 11.2, 2.5)], .24, "cano", ((1, .05), (1, .5), (1, .95))); [ancla_remolque(o, (x, 11.75, 1.95), .9) for x in (-1.3, 1.3)]
    T = Cara(o, (0, 0, 6.12), X, Y); T.placa(0, 4.6, 5.5, 6.4, "arena", .1, .2); o.cil((0, TORRE[1], 6.25), 1.8, .2, "grafito", "z", 26); T.escotilla(1.6, 7.0, .55, "arena_o", 0); antena_l(o, (-2.3, 1.7, 6.2), 4.6)
    # articulación: rótula, dos cilindros y el fuelle de los cables
    o.cil((0, .3, 2.6), .7, 1.0, "grafito", "y", 16, b=.08); o.caja((0, .5, 2.6), (2.2, .4, 1.6), "arena_o", b=.08)


def detras(o):
    o.en("vagon", "vagon"); cuerpo(o, "vagon", "vagon", B, "arena_o"); k0 = len(o.partes); lado_(o, -1.6, -11.0, 6.6, 3.0, (1,)); o.tubo([(1.2, -1.2, 3.4), (1.1, .5, 3.3)], .15, "acero", 7); o.tubo([(1.2, -1.2, 3.4), (1.15, -.3, 3.35)], .22, "grafito", 8); espejar(o, k0)
    o.cil((0, -.6, 2.6), .5, .9, "acero", "y", 14); o.torno((0, 0, 4.4), [(.3 + (.1 if i % 2 else 0), .75 - .25 * i) for i in range(8)], "goma", "y", 12, tapas=False); F = Cara(o, (0, -.98, 4.6), -X, Z); F.placa(0, 0, 4.4, 2.2, "rosa2", .1, .15)
    T = Cara(o, (0, 0, 6.62), X, Y); T.placa(0, -6.3, 5.7, 9.2, "rosa2", .1, .2); techo_solar(o, (0, -8.0, 6.7), 5.6, 4.4, .42, 4, 3, ((3, 0), (0, 2)), 0); barjil(o, (1.7, -4.3, 6.7), 1.35, 2.1); o.cil((-1.2, -4.2, 6.75), .95, .14, "grafito", "z", 18); bultos(o, (0, -2.6, 6.75), 4.4, 1.5, .9, 5)
    F = Cara(o, (0, -11.52, 4.0), X, Z); F.panel(0, .1, 4.4, 3.6, "arena", .25, .14); F.caja(0, .1, .07, 3.3, .05, "arena_o", .18); [F.manija(s * .4, 0, .5, 90, .3) for s in (1, -1)]; [F.ventana(s * 1.1, 1.0, .9, .45, .1, "arena_o") for s in (1, -1)]; [F.bisagra(s * 2.2, v, .5, 90) for s in (1, -1) for v in (-1.2, 1.2)]; arabe(o, F.q(-1.15, -.6, .19), "3", .7, "cal_p"); [(F.caja(s * 2.75, .2, .4, .3, .1, "roja", .06, .02), F.caja(s * 2.75, -.2, .4, .3, .1, "ambar", .06, .02)) for s in (1, -1)]
    tuberia(o, [(-3.0, -11.9, 2.0), (3.0, -11.9, 2.0)], .22, "cano_a", ((0, .04), (0, .96)))
    global FLAG; FLAG = pabellon(o, (2.7, -11.2, 6.2), 6.4)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.2, .7, .9, .6, .3, .7, 1.5), (.9, 1.45, 1.7, 1.15, .2, .75, 1.9), (-1.3, 1.5, 1.75, 1.2, .2, .75, 1.95), (-2.4, 1.1, 1.35, .95, .4, .85, 1.7)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.1, ch=.035, junta=.02); espejar(o, k0); o.cil((0, 0, .12), 1.6, .26, "negro2", "z", 24); visor(o, (.65, .4, 1.92), .9, "arena_o"); T = Cara(o, (0, 0, 2.0), X, Y); T.escotilla(-.45, -.5, .45, "arena_o", 0)
    for s in (1, -1):
        lanzahumo(o, (s * 1.45, 1.0, 1.35), -55 * s, 3, False, .75)
    o.mover(mat(rot("x", 4), (2.3, -.4, 1.3))); o.caja((0, 0, 0), (.75, 2.9, 1.35), "rosa2", b=.06); o.caja((-.5, 0, 0), (.4, .8, .5), "grafito", b=.04); F = Cara(o, (0, 1.46, 0), -X, Z); [(F.placa(0, z, .58, .56, "arena_o", .06, .08), F.cil(0, z, .2, .03, "hueco", .06, 10)) for z in (-.31, .31)]; o.volver()


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.2, 0), (1.1, 1.0, .85), "arena_o", b=.09); o.torno((0, .2, 0), [(.34, 0), (.32, 1.3), (.24, 1.4)], "rosa2", "y", 12, tapas=False); o.torno((0, 1.5, 0), [(.16, 0), (.13, LARGO - 2.6)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.3, .14); o.cil((.42, .4, .15), .1, .4, "tubo", "y", 8)


def construir():
    o = Obra(); delante(o); detras(o); torre(o); canon_(o); o.en("mg", "mg"); ametralladora(o, (0, 0, 0), 3.0, "rosa2"); TR.modelar(o); T = V(TORRE)
    o.copias |= {"torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "mg": [(mat(None, V(MG) + V([-1.2, 0, -.15])), igual)]}; return o


ESCAPES = ()
TIROS, RAF = (10, 13, 16, 19, 30, 33, 36, 39, 52, 55, 58, 61), (22, 24, 26, 28, 44, 46, 48, 50)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_mg") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON); g = V(MG) + V([-1.2, 0, -.15]); H = {"hull": (None, (0, 6, 3)), "vagon": (None, JUNTA), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "mg": ("vagon", tuple(g)), "muzzle_mg": ("mg", tuple(g + V([0, 3.15, 1.03]))), "bandera": ("vagon", FLAG)}; TR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 34, .6)], 1.0, TIROS, .03); s = math.sin; TR.pose(p, a, t, 2)
    p["vagon"] = (rot("x", .8 * s(w - 1.6)) @ rot("y", .6 * s(w - .6)) if a == "move" else I3, (0, 0, .06 * (1 + s(2 * w - 1.6)) if a == "move" else .01 * s(6 * w + 1) if a == "idle" else 0)); p["canon"] = (rot("x", {"idle": 4 + 4 * s(w), "move": 2., "attack": 2.}[a]), (0, 0, 0)); p["mg"] = (rot("z", {"idle": 40 * s(w + 2) - 36, "move": 0, "attack": 0}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 8) - 30 * suave(f, 20, 29) + 14 * suave(f, 40, 50)), (0, 0, 0)); p["canon"] = (rot("x", 2), (0, rafaga(f, TIROS, .3), 0)); p["mg"] = (rot("z", 22 * suave(f, 14, 21) - 22 * suave(f, 54, 66)), (0, rafaga(f, RAF, .14), 0))
    ondear(p, w); return p
