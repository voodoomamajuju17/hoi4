"""Marina del Néyed, el Sanbuk: el barco de los buscadores de perlas. Este es un aerodeslizador de asalto y le da lo mismo el agua, el barro o la sabja, el salitral que se traga un tanque.
Baja a la playa por la rampa de proa sin frenar. Dos hélices con tobera atrás, y los motores respiran por torres de viento para no comerse la arena que levanta él mismo."""
from zwm_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 24), (0, .2, 3.4), 104), "arriba": ((-26, 34, 50), (0, 0, 3), 96), "costado": ((62, 6, 10), (0, 0, 4), 108), "atras": ((36, -46, 26), (0, -.4, 3.4), 102), "frente": ((-14, 60, 16), (0, 2, 3.4), 98)}
W, L0 = 5.3, 12.0
TORRE, CANON, LARGO = (0, 1.4, 7.1), (0, 1.5, .95), 6.4
HEL = (2.75, -9.7, 6.0)
RH = 2.15
FLAG = (4.3, -7.6, 10.4)


def planta(k, n=4):
    """Contorno de la pollera, k más afuera: rectángulo largo con las puntas en curva. Antihorario desde proa derecha."""
    w, l, c = W + k, L0 + k, 2.6; P = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        P += [(sx * (w - c) + c * math.cos(math.radians(a0 + 90 * i / n)), sy * (l - c) + c * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return P


def _anillo(o, k0, z0, k1, z1, m):
    A, B = planta(k0), planta(k1); n = len(A); o.malla([(*p, z0) for p in A] + [(*p, z1) for p in B], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)


def pollera(o):
    """El colchón: bolsa de goma arriba y dedos sueltos abajo."""
    o.en("pollera", "pollera")
    for k0, z0, k1, z1 in ((-.35, .55, .25, 1.0), (.25, 1.0, .42, 1.55), (.42, 1.55, .25, 2.1), (.25, 2.1, -.2, 2.45)):
        _anillo(o, k0, z0, k1, z1, "faldon")
    A = planta(-.2); n = len(A); o.malla([(*p, .5) for p in A], [tuple(range(n - 1, -1, -1))], "negro2"); P = [V([*p, 0]) for p in planta(.0)] + [V([*planta(.0)[0], 0])]; paso = .92; s = 0.
    for a, b in zip(P, P[1:]):
        d = np.linalg.norm(b - a); e = (b - a) / d
        while s < d:
            c = a + e * s; nn = np.cross(e, Z); R = np.column_stack([e, -nn, Z]); o.caja((0, 0, 0), (paso * .9, .75, .95), "faldon", b=.12, r=R, t=c + Z * .56, afina=(1, 1)); o.caja((0, 0, 0), (.1, .06, 1.5), "goma", r=R, t=c + nn * .42 + Z * 1.55 + e * paso * .5); s += paso
        s -= d


def casco(o):
    o.en("medio", "hull"); A = planta(.12); n = len(A)
    for k0, z0, k1, z1, m in ((.12, 2.35, .12, 2.75, "arena_o"), (.12, 2.75, -.5, 3.05, "rosa2")):
        _anillo(o, k0, z0, k1, z1, m)
    o.malla([(*p, 3.05) for p in planta(-.5)], [tuple(range(n))], "arena_o"); k0 = len(o.partes)
    # costados: dos casamatas largas con caños afuera
    S = lambda y, x0, x1, xt, z: [V([x, y, zz]) for x, zz in ((x0, 3.0), (x1, 3.0), (x1, 4.2), (xt, z), (x0, z))]
    o.loft([S(8.3, 2.7, 4.3, 3.9, 3.9), S(6.6, 2.7, 4.7, 4.1, 5.6), S(-6.6, 2.7, 4.7, 4.1, 5.6), S(-7.4, 2.7, 4.5, 4.0, 5.2)], "arena_o"); up = V([-.6, 0, 1.4])
    for i in range(5):
        y = 5.3 - 2.64 * i; F = Cara(o, V([4.7, y, 4.2]) + up * .5, Y, up); F.panel(0, 0, 2.52, 1.35, ("arena", "arena", "rosa2")[i % 3], .12, .12)
        if i in (1, 3):
            furjat(F, 0, 0, 1.8, .85, .15, .42)
        elif i != 4:
            F.ventana(0, .1, 1.2, .5, .12, "arena_o")
    F = Cara(o, (4.72, .1, 3.6), Y, Z); caneria(F, 0, 0, 13.0, 1.0, 3, .3, ("cano_a", "cano", "cano_v")); T = Cara(o, (0, 0, 5.62), X, Y); T.placa(3.4, 0, 1.25, 12.6, "arena", .1, .1); G = Cara(o, (3.6, 7.45, 4.8), -X, V([0, -1.7, 1.7])); G.placa(0, 0, 1.5, 2.0, "arena", .1, .12); faro(o, (3.6, 8.7, 3.5), .9); barjil(o, (3.4, -5.4, 5.7), 1.3, 1.9); lanzahumo(o, (4.0, 5.6, 5.9), -50, 3, False, .85)
    # tobera de la hélice, con timones
    x, y, z = HEL; o.torno((x, y, z), [(RH + .12, .8), (RH + .32, .55), (RH + .28, -.6), (RH + .1, -.8), (RH + .04, .4)], "rosa2", "y", 26, cerrado=True); o.torno((x, y, z), [(RH + .3, .1), (RH + .37, .12), (RH + .37, .3), (RH + .3, .32)], "arena_o", "y", 26, tapas=False)
    [o.caja((x, y - .35, z + s * RH * .55), (RH * 1.66, .16, .16), "grafito") for s in (0,)]; o.caja((x, y - .35, z), (.18, .2, RH * 2.1), "grafito"); o.cil((x, y - .1, z), .42, .9, "arena_o", "y", 14, b=.08); [o.caja((x + d, y - 1.35, z), (.12, 1.1, RH * 1.75), "arena", b=.03) for d in (-.95, .95)]; [o.caja((x, y - 1.0, z + s * RH * .93), (2.6, .2, .16), "grafito") for s in (1, -1)]
    o.caja((x, y, 3.5), (1.2, 1.3, 1.0), "arena_o", b=.08); o.caja((x, y + 1.7, 4.7), (1.9, 2.0, 1.9), "arena_o", b=.12, afina=(.8, .9)); F = Cara(o, (x + .9, y + 1.7, 4.4), Y, Z); furjat(F, 0, 0, 1.4, 1.0, paso=.4); o.tubo([(x, y + 1.9, 5.5), (x, y + 1.2, 6.0), (x, y, 6.0)], .26, "grafito", 8)
    o.tubo([(4.7, -7.5, 3.1), (4.7, -11.2, 3.1)], .12, "cano_a", 7); o.caja((4.6, -11.0, 3.25), (.26, .2, .28), "roja", b=.03); [o.caja((4.9, y, 3.1), (.3, .5, .34), "grafito", b=.04) for y in (9.0, -9.6)]; espejar(o, k0)
    # bodega cerrada, puente y rampa
    o.caja((0, -1.2, 4.0), (5.5, 11.0, 2.0), "arena_o", b=.1); T = Cara(o, (0, 0, 5.02), X, Y); T.placa(0, -4.6, 5.0, 4.2, "rosa2", .1, .1); techo_solar(o, (0, -4.6, 5.1), 5.2, 3.9, .7, 4, 3, ((1, 0),), 0)
    o.loft([[V([x, y, z]) for x, z in ((0, 4.6), (w, 4.6), (wt, zt), (-wt, zt), (-w, 4.6), (0, 4.6))] for y, w, wt, zt in ((4.9, 2.5, 2.2, 5.1), (4.0, 2.6, 2.0, 6.9), (-1.4, 2.6, 2.0, 7.0), (-1.9, 2.5, 1.9, 6.6))], "arena_o"); G = Cara(o, (0, 4.45, 6.0), -X, V([0, -.9, 1.8])); G.panel(0, 0, 3.9, 1.75, "arena", .14, .1); [G.ventana(u, .15, 1.1, .7, .12, "arena_o") for u in (-1.25, 0, 1.25)]; T = Cara(o, (0, 0, 7.0), X, Y); T.placa(0, 1.4, 3.7, 4.8, "arena", .08, .12)
    for s in (1, -1):
        F = Cara(o, V([s * 2.6, 1.3, 4.6]) + V([-.6 * s, 0, 2.35]) * .6, Y * s, V([-.6 * s, 0, 2.35])); F.panel(0, 0, 4.6, 1.8, "arena" if s > 0 else "rosa2", .14, .1); arabe(o, F.q(0, 0, .15), "sanbuk", .95, "cal_p")
    G = Cara(o, (0, 9.6, 3.95), -X, V([0, -2.6, 1.7])); G.panel(0, 0, 5.0, 3.0, "arena", .2, .16); [G.caja(0, v, 4.4, .16, .12, "arena_o", .19, .02) for v in (-1.0, -.35, .3, .95)]; o.losa([(8.2, 3.0), (10.7, 3.0), (8.2, 4.8)], -2.4, 2.4, "arena_o", ch=.04); [o.tubo([(s * 2.65, 8.4, 5.0), (s * 2.65, 10.7, 3.3)], .12, "acero", 7) for s in (1, -1)]; tuberia(o, [(-3.2, 11.6, 2.85), (3.2, 11.6, 2.85)], .22, "cano", ((0, .05), (0, .95)))
    antena_l(o, (-1.6, -1.3, 7.0), 4.4)
    global FLAG; FLAG = pabellon(o, (4.3, -7.0, 5.2), 6.2)


def helice(o):
    """Cinco palas. Origen en el eje."""
    o.en("helice", "helice"); o.torno((0, 0, 0), [(.36, -.3), (.4, .1), (.26, .45), (.02, .62)], "grafito", "y", 12)
    for i in range(5):
        o.mover(mat(rot("y", 72 * i))); o.caja((0, 0, 1.1), (.52, .08, 1.75), "negro2", b=.02, r=rot("z", 30), afina=(.7, 1)); o.volver()
    x, y, z = HEL; o.copias["helice"] = [(mat(None, (x, y + .3, z)), suf("D")), (ESX @ mat(None, (x, y + .3, z)), suf("I"))]


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(1.9, .7, .9, .6, .3, .7, 1.45), (.7, 1.35, 1.6, 1.1, .2, .75, 1.8), (-1.2, 1.4, 1.65, 1.1, .2, .75, 1.85), (-2.1, 1.0, 1.2, .85, .4, .85, 1.6)], "arena_o", ["arena", "arena", "rosa2"], ["arena", "arena", "arena_o"], e=.1, ch=.035, junta=.02); espejar(o, k0); o.cil((0, 0, .12), 1.5, .26, "negro2", "z", 24); visor(o, (0, .3, 1.8), .9, "arena_o")
    for s in (1, -1):
        o.mover(mat(rot("x", 5), (s * 2.05, -.3, 1.15))); o.caja((0, 0, 0), (.8, 2.5, .9), "rosa2", b=.06); [(o.cil((a, 1.26, b), .15, .05, "hueco", "y", 9)) for a in (-.2, .2) for b in (-.2, .2)]; o.volver()


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.1, 0), (1.4, 1.1, .75), "arena_o", b=.08)
    for x in (-.34, .34):
        o.cil((x, 1.1, 0), .2, 1.5, "rosa2", "y", 10); o.cil((x, 3.4, 0), .1, 3.6, "tubo", "y", 9); o.torno((x, 5.2, 0), [(.11, 0), (.2, .15), (.2, .9), (.08, .9)], "grafito", "y", 9, tapas=False)


def construir():
    o = Obra(); pollera(o); casco(o); helice(o); torre(o); canon_(o); T = V(TORRE); o.copias |= {"medio": [(np.eye(4), igual)], "pollera": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)]}; return o


ESCAPES = ()
RAF = (10, 12, 14, 16, 18, 20, 34, 36, 38, 40, 42, 44, 56, 58, 60, 62)
DISPAROS = tuple((c, f"muzzle_canon_{'ab'[i % 2]}") for i, c in enumerate(RAF))


def huesos():
    T = V(TORRE); c = T + V(CANON); x, y, z = HEL; H = {"hull": (None, (0, 0, 3)), "pollera": (None, (0, 0, 1)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "bandera": ("hull", FLAG), "helice_D": ("hull", (x, y + .3, z)), "helice_I": ("hull", (-x, y + .3, z))}
    for n, k in (("a", .34), ("b", -.34)):
        H[f"muzzle_canon_{n}"] = ("canon", tuple(c + V([k, 6.2, 0])))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 40, .6)], 1.6, RAF, .02); s = math.sin; q = {"idle": 8, "move": 5, "attack": 6}[a]
    p["pollera"] = (I3, (0, 0, .03 * s(3 * w)), ) if a != "move" else (rot("x", .4 * s(w - .5)) @ rot("y", .5 * s(w)), (0, 0, .05 * s(2 * w)))
    if a != "attack":
        R, d = p["hull"][:2]; p["hull"] = (R, (d[0], d[1], d[2] + (.06 * s(2 * w) if a == "move" else .05 * s(3 * w))))
    p["helice_D"], p["helice_I"] = (rot("y", 72 * q * t * (3 if a == "idle" else 2)), (0, 0, 0)), (rot("y", -72 * q * t * (3 if a == "idle" else 2)), (0, 0, 0)); p["canon"] = (rot("x", {"idle": 8 + 6 * s(w), "move": 3., "attack": 3.}[a]), (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 18 * suave(f, 0, 9) - 40 * suave(f, 21, 33) + 22 * suave(f, 45, 55)), (0, 0, 0)); p["canon"] = (rot("x", 3), (0, rafaga(f, RAF, .25), 0))
    ondear(p, w); return p
