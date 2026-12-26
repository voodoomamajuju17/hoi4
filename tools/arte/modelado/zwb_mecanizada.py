"""Mecanizado del Amazonas, la Boiúna: la víbora del río que de noche parece un barco. Anda sobre dos tornillos huecos que giran al revés uno del otro: en el barro y en el pantano muerden, y en el
agua empujan y flotan. En camino firme es lenta y rompe el asfalto, pero acá no hay caminos. Lleva la tropa atrás, con una torreta de 30 mm."""
from zwb_tierra import *

VISTAS = {"tres_cuartos": ((-38, 50, 21), (0, .2, 3.8), 100), "arriba": ((-26, 34, 50), (0, 0, 3), 94), "costado": ((62, 6, 9), (0, 0, 4.0), 104), "atras": ((38, -46, 23), (0, -.6, 3.8), 98), "frente": ((-14, 60, 12), (0, 2, 3.8), 94)}
XT, ZT, RT, RA = 2.95, 1.62, 1.2, 1.56                                   # eje del tornillo, radio del tambor y del filo
Y0, Y1 = -10.6, 10.2
TORRE, CANON, LARGO = (0, 3.4, 6.9), (0, 1.9, 1.0), 6.6
MG = (1.3, -4.6, 6.98)
FLAG = (-2.6, -9.9, 12.8)


def radio(y):
    """Radio del tambor: cilindro con las dos puntas en cono."""
    return RT * min(1, max(.16, (Y1 - y) / 3.0), 1) if y > 0 else RT * min(1, max(.2, (y - Y0) / 1.7))


def tornillo(o):
    """Tambor y filo de dos entradas. Eje Y, origen en el centro del eje."""
    o.en("tornillo", "tornillo"); P = [Y0, Y0 + 1.7, Y1 - 3.0, Y1 - 2.0, Y1 - 1.0, Y1]; o.torno((0, 0, 0), [(radio(y), y) for y in P], "acero", "y", 20); paso, n = 4.2, 14; e = .07
    for k in range(2):
        y = Y0 + .5; T = 2 * math.pi * ((Y1 - Y0 - 1.6) / paso); m = int(T / (2 * math.pi) * n); G = []
        for i in range(m + 1):
            t = T * i / m; yy = y + paso * t / (2 * math.pi); r = radio(yy); a = t + math.pi * k; h = (RA - RT) * min(1, .35 + min(i, m - i) * .16); c, s = math.cos(a), math.sin(a); G += [(r * .96 * c, yy - e, r * .96 * s), (r * .96 * c, yy + e, r * .96 * s), ((r + h) * c, yy + e * .5, (r + h) * s), ((r + h) * c, yy - e * .5, (r + h) * s)]
        f = []
        for i in range(m):
            a, b = 4 * i, 4 * i + 4; f += [(a, a + 3, b + 3, b), (a + 1, b + 1, b + 2, a + 2), (a + 3, a + 2, b + 2, b + 3)]
        o.malla(G, f, "acero")
    o.copias["tornillo"] = [(mat(None, (XT, 0, ZT)), suf("D")), (ESX @ mat(None, (XT, 0, ZT)), suf("I"))]


def casco(o):
    o.en("medio", "hull"); S = lambda y, z0, w0, z1, w1, zc, wt, z2: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w0, z1), (w1, zc), (wt, z2), (-wt, z2), (-w1, zc), (-w0, z1), (-w0, z0), (0, z0))]
    o.loft([S(12.0, 3.7, 1.8, 3.9, 2.9, 4.1, 2.6, 4.5), S(10.4, 2.4, 1.2, 3.4, 3.7, 3.7, 3.0, 5.2), S(7.8, 1.3, 1.1, 3.35, 4.3, 3.55, 3.2, 6.7), S(-9.8, 1.3, 1.1, 3.35, 4.3, 3.55, 3.2, 6.7), S(-10.8, 2.4, 1.1, 3.4, 4.1, 3.7, 3.0, 6.3)], "arena_o"); k0 = len(o.partes)
    costado(o, 7.8, -9.8, (4.3, 3.6), (3.2, 6.7), 6, ("arena", "rosa2", "arena"), (5,), (1, 2, 3, 4)); F = Cara(o, (4.32, -1.0, 4.0), Y, Z); troncos(F, 0, .05, 17.2, 1.0, 1, .1, 6, 4)
    F = Cara.entre(o, V([4.3, 7.8, 3.6]), V([3.7, 10.4, 3.75]), V([3.0, 10.4, 5.2]), V([3.2, 7.8, 6.68]), 0); F.panel(0, -.1, F.w - .2, F.h - .45, "arena", .14, .12); faro(o, (2.3, 11.7, 4.75), .95); tuberia(o, [(1.6, 11.9, 4.6), (1.6, 12.1, 5.5), (3.0, 11.5, 5.5), (3.0, 11.2, 4.7)], .08, "cano_a")
    # montantes del tornillo
    for y, z in ((Y1 + .25, 3.6), (Y0 - .25, 3.9)):
        o.losa([(y - .55, 1.1), (y + .55, 1.1), (y + .7, z), (y - .7, z)], XT - .22, XT + .22, "amarillo", ch=.06); o.cil((XT, y, ZT), .5, 1.3, "grafito", "y", 14, b=.08); o.cil((XT, y + (.75 if y > 0 else -.75), ZT), .24, .2, "acero", "y", 10)
    o.caja((XT, -.5, 3.42), (2.6, 20.0, .14), "negro2"); lamina(o, [(1.9, 10.6, 3.35), (4.4, 10.3, 3.35), (4.4, 11.3, 2.7), (1.9, 11.6, 2.7)], (0, .6, 1), "faldon", e=.1); espejar(o, k0)
    a, b = V([0, 10.4, 5.22]), V([0, 7.8, 6.72]); G = Cara(o, (a + b) / 2, -X, b - a); G.panel(0, 0, 5.8, 2.85, "arena", .2, .14); [G.ventana(u, .5, 1.5, .75, .14, "arena_o") for u in (-1.75, 0, 1.75)]; nombre(o, G.q(0, -.75, .2), "BOIÚNA", .72)
    a, b = V([0, 12.0, 4.52]), V([0, 10.42, 5.2]); G = Cara(o, (a + b) / 2, -X, b - a); G.placa(0, 0, 4.9, 1.5, "rosa2", .1, .12); G.escotilla(0, 0, .5, "arena_o", 0); tuberia(o, [(-3.0, 11.8, 4.2), (-2.0, 12.6, 4.1), (2.0, 12.6, 4.1), (3.0, 11.8, 4.2)], .24, "cano_a", ((1, .05), (1, .95))); malacate(o, (0, 12.25, 3.55), 1.5)
    T = Cara(o, (0, 0, 6.72), X, Y); T.placa(0, 3.2, 5.9, 7.6, "arena", .1, .2); o.cil((0, TORRE[1], 6.85), 1.8, .2, "grafito", "z", 26); T.placa(0, -5.4, 5.9, 8.2, "rosa2", .1, .2); T.escotilla(-1.4, -3.2, .65, "arena_o", 0); T.escotilla(-1.4, -5.4, .65, "arena_o", 0); o.cil((MG[0], MG[1], 6.9), .95, .14, "grafito", "z", 18)
    bultos(o, (1.1, -7.8, 6.85), 2.9, 2.6, .9, 6); [esnorquel(o, (x, -8.7, 6.5), h, .3) for x, h in ((-1.4, 3.6), (-2.2, 2.8))]; leno(o, (-2.85, -7.6, 7.05), (-2.85, 6.6, 7.05), .26, "ipe2"); [o.caja((-2.85, y, 7.0), (.7, .2, .62), "amarillo", b=.03) for y in (-6, -.5, 5)]; antena_l(o, (2.6, -.6, 6.7), 4.8)
    F = Cara(o, (0, -10.86, 4.6), X, Z); F.panel(0, .1, 4.4, 3.0, "arena", .25, .14); F.caja(0, .1, .07, 2.8, .05, "arena_o", .18); [F.manija(s * .4, 0, .5, 90, .3) for s in (1, -1)]; [F.ventana(s * 1.1, .8, .9, .45, .1, "arena_o") for s in (1, -1)]; [F.bisagra(s * 2.2, v, .5, 90) for s in (1, -1) for v in (-1.0, 1.1)]; nombre(o, F.q(-1.15, -.55, .19), "09", .7); [F.caja(s * 2.7, -.3, .4, .5, .1, "roja", .06, .02) for s in (1, -1)]
    global FLAG; FLAG = pabellon(o, (2.6, -10.2, 6.4), 6.4)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(2.2, .8, 1.0, .7, .3, .75, 1.55), (.9, 1.45, 1.7, 1.15, .2, .75, 1.95), (-1.3, 1.5, 1.75, 1.2, .2, .75, 2.0), (-2.4, 1.1, 1.35, .95, .4, .85, 1.75)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.1, ch=.035, junta=.02); espejar(o, k0); o.cil((0, 0, .12), 1.6, .26, "negro2", "z", 24); visor(o, (.6, .4, 1.97), .9, "arena_o"); T = Cara(o, (0, 0, 2.05), X, Y); T.escotilla(-.5, -.5, .45, "arena_o", 0); [lanzahumo(o, (s * 1.45, 1.0, 1.35), -55 * s, 3, False, .75) for s in (1, -1)]
    o.mover(mat(rot("x", 5), (-2.2, -.3, 1.3))); o.caja((0, 0, 0), (.75, 2.5, .75), "amarillo", b=.06); o.caja((.45, 0, 0), (.4, .8, .5), "grafito", b=.04); o.cil((0, 1.27, 0), .24, .06, "hueco", "y", 12); o.torno((0, 1.0, 0), [(.26, 0), (.32, .05), (.32, .4), (.26, .4)], "arena_o", "y", 12, tapas=False); o.volver()


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.2, 0), (1.15, 1.0, .9), "arena_o", b=.09); o.torno((0, .2, 0), [(.34, 0), (.32, 1.5), (.22, 1.6)], "rosa2", "y", 12, tapas=False); o.torno((0, 1.7, 0), [(.15, 0), (.12, LARGO - 2.8)], "tubo", "y", 12, tapas=False); freno(o, LARGO - 1.25, .13); o.cil((.42, .4, .15), .1, .5, "tubo", "y", 8)


def construir():
    o = Obra(); casco(o); tornillo(o); torre(o); canon_(o); o.en("mg", "mg"); ametralladora(o, (0, 0, 0), 3.2, "rosa2"); T = V(TORRE); o.copias |= {"medio": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "mg": [(mat(None, MG), igual)]}; return o


ESCAPES = ()
TIROS, RAF = (10, 13, 16, 19, 30, 33, 36, 39, 52, 55, 58, 61), (22, 24, 26, 28, 44, 46, 48, 50)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_mg") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON); return {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "mg": ("hull", MG), "muzzle_mg": ("mg", tuple(V(MG) + V([0, 3.35, 1.03]))), "bandera": ("hull", FLAG), "tornillo_D": ("hull", (XT, 0, ZT)), "tornillo_I": ("hull", (-XT, 0, ZT))}


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 34, .6)], 1.0, TIROS, .03); s = math.sin; g = 360 * t if a == "move" else 0
    p["tornillo_D"], p["tornillo_I"] = (rot("y", g), (0, 0, 0)), (rot("y", -g), (0, 0, 0)); p["canon"] = (rot("x", {"idle": 4 + 4 * s(w), "move": 2., "attack": 2.}[a]), (0, 0, 0)); p["mg"] = (rot("z", {"idle": 40 * s(w + 2) - 36, "move": 0, "attack": 0}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 16 * suave(f, 0, 8) - 30 * suave(f, 20, 29) + 14 * suave(f, 40, 50)), (0, 0, 0)); p["canon"] = (rot("x", 2), (0, rafaga(f, TIROS, .3), 0)); p["mg"] = (rot("z", -22 * suave(f, 14, 21) + 22 * suave(f, 54, 66)), (0, rafaga(f, RAF, .14), 0))
    ondear(p, w); return p
