"""Tanque medio del Néyed, el Masmak: la fortaleza de barro de Riad. Pelea tapado hasta la torre detrás de una duna. Los costados llevan caños de oleoducto y arriba va un techo de vidrio
de las torres abandonadas, que da sombra, carga las baterías y esconde el calor del motor. Cañón de 130 mm sin gente en la torre."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, .8, 4.2), 96), "arriba": ((-26, 34, 50), (0, 0, 4), 88), "costado": ((62, 6, 10), (0, .6, 4.8), 100), "atras": ((36, -46, 24), (0, 0, 4.2), 92), "frente": ((-12, 60, 12), (0, 1, 4.6), 96)}
R = 1.12
RUEDAS = tuple(7.2 - 2.4 * i for i in range(7))
OR = Cadena([(-9.8, 2.45, 1.05), (9.7, 2.4, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=70, ancho=1.95, ruedas=RUEDAS, R=R, XO=4.55)
TORRE, CANON, LARGO = (0, -1.4, 5.0), (0, 4.0, 1.35), 11.8
MG = (1.75, -.2, 2.62)
FLAG = (-3.4, -10.2, 12.4)


def casco(o):
    o.en("casco", "hull")
    for i, (a, b) in enumerate(((9.4, 6.5), (6.5, 3.6))):                # adelante, chapa; atrás, caños
        F = Cara(o, (5.62, (a + b) / 2, 2.95), Y, Z); F.panel(0, 0, a - b - .08, 2.0, ("arena", "rosa2")[i], .12, .14)
    F = Cara(o, (5.5, -3.2, 2.95), Y, Z); F.placa(0, 0, 13.2, 1.9, "arena_o", .06, .05); caneria(F, 0, 0, 13.3, 2.1, 5, .38, ("cano", "cano_a", "cano", "cano_v", "cano_a"))
    o.caja((4.6, -.2, 4.05), (2.1, 20.6, .16), "arena_o", b=.03); lamina(o, [(3.6, 10.1, 4.05), (5.65, 10.1, 4.05), (5.65, 11.0, 3.4), (3.6, 11.0, 3.4)], (0, .6, 1), "rosa2", e=.1); o.caja((4.62, 11.02, 3.0), (2.0, .06, .8), "goma"); o.caja((4.62, -10.7, 3.4), (2.0, .06, 1.2), "goma")
    for y, m, l in ((6.2, "arena", 3.0), (2.6, "violeta", 2.2), (-8.6, "rosa2", 2.6)):
        F = Cara(o, (5.4, y, 4.68), Y, Z); o.caja((4.72, y, 4.65), (1.36, l, 1.1), "arena_o", b=.07); F.panel(0, 0, l - .3, .82, m, .08, .06, None); F.cierre(l * .28, 0, .06)
    [bidon(o, (4.7, y, 4.12), "bidon", 90) for y in (-1.1, -2.0, -2.9)]; faro(o, (4.65, 10.0, 4.4), 1.05); tuberia(o, [(5.3, 9.9, 4.2), (5.3, 9.9, 5.2), (4.0, 9.9, 5.2), (4.0, 9.9, 4.2)], .1, "cano_a")
    F = Cara(o, (4.0, -10.92, 4.6), X, Z); F.panel(0, 0, 1.3, .9, "arena_o", .12); F.caja(.2, .16, .5, .26, .1, "roja", .1, .02); F.caja(.2, -.18, .5, .26, .1, "ambar", .1, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, w0, w1, z0, z1: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w1, z0 + .7), (w1, z1), (-w1, z1), (-w1, z0 + .7), (-w0, z0), (0, z0))]
    o.loft([S(10.6, 2.6, 3.4, 1.9, 2.9), S(9.6, 2.6, 3.5, 1.35, 3.75), S(3.6, 2.6, 3.5, 1.15, 4.95), S(-10.0, 2.6, 3.5, 1.15, 4.95), S(-10.8, 2.6, 3.5, 2.3, 4.6)], "arena_o")
    A, B, C = V([0, 10.62, 2.92]), V([0, 9.62, 3.77]), V([0, 3.62, 4.97]); G = Cara(o, (B + C) / 2, -X, C - B); L = np.linalg.norm(C - B)
    for u, w, m in ((2.35, 2.1, "arena"), (-2.35, 2.1, "arena"), (0, 2.5, "rosa2")):
        G.panel(u, 0, w, L - .3, m, .16, .16)
    arabe(o, G.q(0, -.6, .24), "masmak", .52, "cal_p"); luna_p(o, G.q(0, 1.1, .21), .62); [G.caja(u, 2.4, .5, .3, .14, "grafito", .2, .03) for u in (-.75, .75)]
    G = Cara(o, (A + B) / 2, -X, B - A); G.panel(0, 0, 6.6, 1.15, "arena", .14, .13); F = Cara(o, (0, 10.62, 2.4), -X, Z); F.placa(0, 0, 5.6, .8, "grafito", .12, .1); [ancla_remolque(o, (x, 10.8, 2.1), 1.) for x in (-1.6, 1.6)]
    tuberia(o, [(-3.0, 11.0, 2.75), (3.0, 11.0, 2.75)], .26, "cano", ((0, .02), (0, .35), (0, .98))); [o.caja((x, 10.8, 2.75), (.3, .5, .4), "grafito", b=.04) for x in (-2.3, 2.3)]
    T = Cara(o, (0, 0, 4.96), X, Y); T.escotilla(2.35, 3.0, .6, "arena_o", 2); o.cil((0, TORRE[1], 5.0), 2.95, .2, "grafito", "z", 30); T.placa(0, -7.6, 6.6, 4.7, "rosa2", .1, .1)
    barjil(o, (2.3, -9.3, 5.0), 1.5, 1.9); techo_solar(o, (-.9, -7.5, 5.05), 4.8, 4.6, .75, 3, 3, ((2, 0),), 0)
    F = Cara(o, (0, -10.88, 3.5), X, Z); furjat(F, 0, .3, 5.4, 1.4, paso=.52); F.placa(0, -.85, 6.4, .5, "arena_o", .1, .08)
    for z, y in ((2.75, -11.55),):                                       # tanque de reserva: un tramo de oleoducto cerrado
        o.cil((0, y, z + .55), .72, 5.6, "cano_a", "x", 16, b=.12); [o.cil((x, y, z + .55), .8, .16, "arena_o", "x", 16) for x in (-1.9, 0, 1.9)]; [o.caja((x, y + .5, z + .35), (.24, 1.1, .3), "grafito", b=.03) for x in (-1.9, 1.9)]
    antena_l(o, (3.1, -6.2, 5.0), 5.)
    global FLAG; FLAG = pabellon(o, (-3.4, -10.2, 4.7), 7.7)


def torre(o):
    """Baja, angulosa y con los costados huecos: la chapa de afuera va separada, con respiraderos."""
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(4.4, 1.0, 1.5, 1.05, .5, .9, 1.9), (2.6, 2.3, 2.75, 2.1, .3, .85, 2.35), (-1.8, 2.6, 3.0, 2.3, .3, .85, 2.5), (-4.6, 2.2, 2.6, 2.0, .5, 1.0, 2.35)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.18, ch=.05, junta=.03); espejar(o, k0); o.cil((0, 0, .15), 2.75, .3, "negro2", "z", 28)
    k0 = len(o.partes); F = Cara(o, (3.42, -.2, 1.35), Y, V([-.32, 0, 1.])); F.placa(0, 0, 4.6, 1.55, "rosa2", .12, .18); furjat(F, -.9, 0, 2.3, .95, .12, .4); F.bul([(u, v) for u in (.7, 2.05) for v in (-.55, .55)], .12, .06); [o.caja((3.15, y, 1.3), (.6, .2, .4), "grafito", b=.03) for y in (-1.9, 1.5)]
    lanzahumo(o, (2.5, 2.9, 1.7), -45, 4, False, .8); espejar(o, k0)
    for s in (1, -1):
        F = Cara(o, (s * 3.42, -.2, 1.35), Y * s, V([-.32 * s, 0, 1.])); arabe(o, F.q(1.35 * s, 0, .13), "14", .85, "cal_p")
    T = Cara(o, (0, 0, 2.52), X, Y); T.escotilla(-1.2, .3, .6, "arena_o", 2); visor(o, (-.9, 2.3, 2.45), 1.0, "arena_o"); o.cil((MG[0] - .3, MG[1], 2.55), .9, .16, "grafito", "z", 18)
    canasto(o, (0, -5.3, .9), (4.2, 1.2, 1.1)); techo_solar(o, (0, -3.1, 2.4), 4.6, 2.9, .5, 3, 2, ((0, 1),), 0)


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.1, 0), (2.1, 1.5, 1.35), "arena_o", b=.14); o.caja((0, .6, 0), (1.5, .9, 1.05), "rosa2", b=.12); y = .9
    for i in range(5):
        L = 1.35; a = .46 - .02 * i; o.torno((0, y, 0), [(a, 0), (a, L * .9), (a * .92, L * .97)], "arena_c" if i % 2 else "rosa2", "y", 14, tapas=False); y += L
    o.cil((0, 5.0, 0), .56, 1.3, "arena_o", "y", 14, b=.08); o.torno((0, y - .1, 0), [(.26, 0), (.22, LARGO - y - 1.0)], "tubo", "y", 14, tapas=False); freno(o, LARGO - 1.5, .22); o.cil((.75, .75, .3), .14, .7, "tubo", "y", 8)


def mg(o):
    o.en("mg", "mg"); ametralladora(o, (0, 0, 0), 3.6)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); canon_(o); mg(o); OR.modelar(o, "grafito", "rosa2"); T = V(TORRE)
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "mg": [(mat(None, T + V(MG)), igual)]}; return o


ESCAPES = ()
TIRO, RAF = 26, (44, 46, 48, 50, 56, 58, 60, 62)
DISPAROS = tuple(sorted([(TIRO, "muzzle_canon")] + [(c, "muzzle_mg") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON); g = T + V(MG); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "mg": ("torre", tuple(g)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "muzzle_mg": ("mg", tuple(g + V([0, 3.75, 1.03]))), "bandera": ("hull", FLAG)}; OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 18, 0.)], 1.1, (TIRO,), .22); s = math.sin
    p["canon"] = (rot("x", {"idle": 1.5 * s(w), "move": 2 + s(w), "attack": 0}[a]), (0, 0, 0)); p["mg"] = (rot("z", {"idle": 30 * s(w + 1) - 25, "move": 0, "attack": 0}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (I3, (0, 0, 0)); p["canon"] = (rot("x", 2 * suave(f, 10, 22) - 2 * suave(f, 52, 68)), (0, -1.1 * golpe(f, TIRO, 1.2, 14), 0)); p["mg"] = (rot("z", -26 * (suave(f, 34, 43) - suave(f, 63, 71))), (0, rafaga(f, RAF, .15), 0))
    OR.pose(p, a, t); ondear(p, w); return p
