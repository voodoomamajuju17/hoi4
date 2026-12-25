"""Vehículos de los Señores de la Guerra de Eurasia (2026-12-26, "Adelante con Eurasia... evitar poner personas"). Cada atamán se quedó con lo que tenía cerca: un depósito de tanques, un
silo, una estación. Nadie fabrica nada nuevo desde hace un siglo; se remienda. Lo que se repite de máquina en máquina:

- El ferrocarril. Topes, ganchos, durmientes atornillados como blindaje y la reja quitanieves de la locomotora: la horda vive a lo largo del Transiberiano.
- El átomo. Los reactores de los Urales siguen zumbando y mueven los blindados grandes; el Culto del Átomo les cuelga un ícono dorado donde antes iba el santo (`icono`).
- El invierno. Pintura blanca gastada a cepillo sobre el oliva viejo, escarcha en lo que mira para arriba y una estufa con caño en todo lo que lleve gente adentro. La gente no se ve: hace frío.

Los remiendos rojos y negros son los de la Fortaleza Rodante del Hetman. "arena" y compañía son del kit de `zsl_estilo`: acá valen blanco de invierno y oliva. Frente +Y, 3 unidades por metro."""
import random

from naval import Bloque, sim
from kgo_tierra import *
from rep_tierra import Trenes, corona, ondas
import kgo_tierra as _g

BARRO, NIEVE = (74, 62, 50), ((182, 185, 184), (214, 216, 214))
_k = lambda c, c2=None, **k: dict(c=c, r=.72, me=.08, g=.8, s=1.05, ba=.75, bc=BARRO, ox=.26, fi=(112, 104, 92), mu=.28, muc=NIEVE) | (dict(c2=c2, cm=.3, cu=.5, cb=.14) if c2 else {}) | k
OLIVA = (100, 99, 78)
MATS = _g.MATS | {
    "arena": _k((160, 156, 142), OLIVA, cu=.2), "arena_c": _k((178, 174, 160), (142, 138, 122), cu=.5), "arena_o": _k((70, 70, 54), (58, 57, 46)), "escama": _k((150, 146, 132), OLIVA), "violeta": _k((70, 70, 54)),
    "remiendo": _k((122, 48, 36), (104, 40, 31), ox=.4), "hollin": _k((58, 54, 50), (48, 45, 42), ox=.3), "negro2": _k((42, 40, 37), r=.8, g=.4, ox=.1, mu=0), "grafito": _k((74, 71, 65), r=.5, me=.45, g=.5, ox=.2, mu=0, fi=(146, 140, 128)),
    "acero": _k((112, 106, 96), r=.45, me=.6, g=.6, ox=.25, mu=0, fi=(172, 166, 154)), "tubo": _k((78, 76, 68), r=.45, me=.5, g=.6, ox=.12, mu=0, fi=(140, 134, 122)), "goma": _k((40, 38, 36), r=.92, ox=0., mu=0, fi=(70, 64, 58), ba=1.), "oruga": _k((72, 65, 58), r=.6, me=.5, g=.7, ox=.35, mu=0, ba=1., fi=(142, 134, 122)),
    "durmiente": dict(c=(82, 62, 48), c2=(60, 46, 38), cm=1.5, cu=.5, cb=.25, r=.95, me=0., g=.5, s=1.1, ba=.6, bc=BARRO, fi=(136, 116, 94), mu=.5, muc=NIEVE), "tabla": dict(c=(128, 100, 72), c2=(102, 78, 56), cm=1.7, cu=.5, cb=.25, r=.92, me=0., g=.5, s=1.1, ba=.5, bc=BARRO, fi=(164, 142, 114)),
    "oro": dict(c=(186, 142, 62), c2=(158, 114, 46), cm=1.4, cu=.4, cb=.3, r=.34, me=.7, g=.4, s=1., ba=.15, bc=BARRO, fi=(232, 200, 126)), "canto": dict(c=(150, 112, 54), r=.45, me=.65, g=.6, s=1., ba=.3, bc=BARRO, fi=(210, 178, 112)), "cobre": dict(c=(134, 92, 62), r=.48, me=.6, g=.7, s=1., ba=.4, bc=BARRO, fi=(196, 150, 110)), "bronce": dict(c=(138, 110, 62), r=.45, me=.6, g=.5, s=.9, ba=.2, fi=(196, 168, 108)),
    "esmalte": dict(c=(116, 26, 24), c2=(92, 18, 20), cm=1.2, cu=.5, cb=.3, r=.35, me=.1, g=.3, s=.8, ba=0., fi=(170, 120, 70)), "galva": _k((150, 152, 148), (128, 131, 129), r=.42, me=.55, g=.6, ox=.24, fi=(196, 196, 190)), "hormigon": _k((150, 147, 138), (132, 129, 121), r=.95, me=0., g=.4, ox=.2, fi=(182, 178, 168)),
    "cherenkov": dict(c=(128, 214, 246), r=.3, g=0., s=0., ba=0.), "brasa": dict(c=(255, 158, 66), r=.6, g=0., s=.0, ba=0.), "vidrio": dict(c=(26, 34, 40), r=.14, me=.35, g=0., s=.3, ba=.1), "lente": dict(c=(120, 46, 34), r=.1, me=.3, g=0., s=.1, ba=0.),
    "rojo_p": pintura((146, 44, 38)), "negro_p": pintura((36, 38, 46)), "trigo_p": pintura((222, 188, 118)), "oro_p": pintura((206, 164, 74)), "rotulo": pintura((206, 200, 184)), "rotulo_o": pintura((48, 42, 38)), "azufre": _k((196, 158, 60), (178, 140, 52), ox=.2, g=1.), "peligro_a": pintura((206, 164, 60)),
    "tela_n": tela((40, 42, 50)), "tela_r": tela((138, 42, 36), (118, 34, 30)), "lona": _k((104, 98, 78), (88, 82, 64), g=0., r=.96, me=0., ox=0., mu=.6), "saco": tela((172, 156, 122), (150, 134, 104)), "bulto": tela((92, 92, 72), (76, 76, 60)), "bulto2": tela((128, 52, 42), (108, 42, 34)), "bidon": _k((104, 106, 78), (92, 94, 68), g=.8), "crin": dict(c=(46, 32, 24), r=.95, g=0., s=.3, ba=0.),
}
ANIMS = FASES
LETRAS.update({"Е": LETRAS["E"], "Т": LETRAS["T"], "К": LETRAS["Κ"], "Р": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)], "У": [(0, 1, 0, .5), (0, .5, 1, .5), (1, 1, 1, 0), (1, 0, 0, 0)], "В": LETRAS["8"], "Н": [(0, 0, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5)], "И": [(0, 1, 0, 0), (0, 0, 1, 1), (1, 1, 1, 0)], "З": LETRAS["3"], "Х": LETRAS["X"],
               "Б": LETRAS["6"], "Ь": [(0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, .5), (1, .5, 0, .5)], "Я": [(1, 0, 1, 1), (1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5), (.5, .5, 0, 0)], "Ч": [(0, 1, 0, .5), (0, .5, 1, .5), (1, 1, 1, 0)], "Ш": [(0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, 1), (.5, 0, .5, 1)]})
REMIENDOS = ("arena", "arena", "arena_c", "arena", "arena_o", "arena_c", "remiendo", "hollin")


# -- emblemas ---------------------------------------------------------------------------------------------------------

def atomo(F, u, v, R, m="oro", k=0., r=None, n=22):
    """Tres órbitas en relieve y el núcleo."""
    r = r or R * .055
    for g in (90, 30, 150):
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g)); P = [(R * math.cos(t), R * .36 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)]; F.o.tubo([F(u + x * c - y * s, v + x * s + y * c, k + r * .6) for x, y in P], r, m, 4)
    F.o.mover(mat(F.R, F(u, v, k))); F.o.torno((0, 0, 0), [(R * .24, 0), (R * .2, R * .1), (R * .1, R * .17), (.004, R * .19)], m, "z", 10, tapas=False); F.o.volver()


def _kokoshnik(w, h, d=0.):
    """Contorno del ícono: marco recto y remate en quilla, como las cúpulas."""
    P = [(-1, -1), (1, -1), (1, .3), (.93, .52), (.76, .68), (.5, .76), (.22, .86), (0, 1.06)]; P += [(-x, y) for x, y in P[2:-1][::-1]]
    return [(x * (w / 2 - d), y * (h / 2 - d)) for x, y in P]


def icono(F, u, v, w, h, k=0., lampara=True):
    """El ícono del Culto: esmalte rojo, chapa dorada repujada, el átomo donde iba la aureola y la lamparita encendida abajo."""
    o = F.o; L = lambda d, z: [F(u + x, v + y, k + z) for x, y in _kokoshnik(w, h, d)]
    o.chapa(L(-.1, 0), "durmiente", e=.12, junta=0, ch=.02); o.chapa(L(0, .1), "oro", e=.1, junta=0, ch=.03); o.chapa(L(w * .075, .19), "esmalte", e=.02, junta=0, ch=.004)
    R = w * .4; vv = v + h * .02
    for i in range(20):                                                 # aureola: rayos cortos alrededor de las órbitas
        t = 2 * math.pi * i / 20; a, b = V([math.cos(t), math.sin(t)]), V([-math.sin(t), math.cos(t)]) * R * .035; q = lambda r, s: F(*(V([u, vv]) + a * r + b * s), k + .23); o.malla([q(R * .98, -1), q(R * 1.09, 0), q(R * .98, 1)], [(0, 1, 2)], "oro")
    atomo(F, u, vv, R * .94, k=k + .21); F.caja(u, v - h * .43, w * .66, h * .05, .06, "oro", k + .19, .01)
    if lampara:
        F.caja(u, v - h * .5 - .16, .5, .08, .42, "oro", k, .02); F.cil(u, v - h * .5 - .02, .1, .16, "roja", k + .3, 8, eje="y")


def trebol(F, u, v, R, k=0., fondo="peligro_a", m="negro_p"):
    """El trébol de radiación, pintado."""
    q = F.q(u, v, k + .012); disco(F.o, q, R, m, 0, 20); disco(F.o, q, R * .92, fondo, .004, 20); disco(F.o, q, R * .16, m, .008, 10)
    for g in (90, 210, 330):
        A = [math.radians(g + d) for d in (-30, -10, 10, 30)]; poli(F.o, q, [(R * .26 * math.cos(a), R * .26 * math.sin(a)) for a in A] + [(R * .8 * math.cos(a), R * .8 * math.sin(a)) for a in A[::-1]], m, .008)


def bandera_z(o, q, w, h):
    """La bandera de los atamanes: noche, la franja roja y la espiga partida que la cruza."""
    P = lambda L, m, k: poli(o, q, [((x - .5) * w, (y - .5) * h) for x, y in L], m, k); P([(0, 0), (1, 0), (1, 1), (0, 1)], "negro_p", 0); P([(0, 1), (0, .82), (.84, 0), (1, 0), (1, .16), (.17, 1)], "rojo_p", .004)
    for L in ([(.0, .02), (.05, 0), (.44, .43), (.4, .49)], [(1, .98), (.95, 1), (.55, .57), (.6, .5)], [(.4, .49), (.44, .43), (.56, .8), (.5, .64)], [(.6, .5), (.55, .57), (.44, .2), (.5, .36)]):
        P(L, "trigo_p", .008)


# -- chapa y remiendos ------------------------------------------------------------------------------------------------

def remiendos(F, w, h, semilla=1, paso=2.0, mats=REMIENDOS, e=.1, k=0., u=0., v=0., filas=1):
    """Chapas de distinto origen soldadas una al lado de la otra: ninguna es igual a la vecina."""
    rd = random.Random(semilla); y = -h / 2
    for j in range(filas):
        a = h / filas; x = -w / 2; n = max(1, round(w / paso)); C = [0.] + sorted((i + rd.uniform(-.28, .28)) / n for i in range(1, n)) + [1.]; ult = None
        for c, d in zip(C, C[1:]):
            m = rd.choice([z for z in mats if z != ult]); ult = m; b = (d - c) * w; g = e * rd.uniform(.7, 1.6); F.placa(u + x + (c + d) / 2 * w, v + y + a / 2, b - .04, a - .04, m, g, min(.14, a * .12), k)
            F.bul([(u + x + (c + d) / 2 * w + s * (b / 2 - .17), v + y + a / 2 + t * (a / 2 - .17)) for s in (1, -1) for t in (1, -1)], k + g, .05)
        y += a


def costura(o, P, m="grafito", r=.05):
    """Cordón de soldadura."""
    o.tubo(P, r, m, 4)


def durmientes(F, u, v, L, h, n, k=0., semilla=1, m="durmiente"):
    """Durmientes de la vía abulonados a la chapa: frenan una carga hueca y hay de sobra. A lo largo de u, n filas."""
    rd = random.Random(semilla); a = h / n
    for i in range(n):
        y = v + (i - (n - 1) / 2) * a; l = L * rd.uniform(.94, 1.); F.caja(u + rd.uniform(-.1, .1), y, l, a * .88, rd.uniform(.3, .4), m, k, .04)
    for s in (-.36, .36):
        F.caja(u + s * L, v, .2, h + .12, .08, "grafito", k + .38, .02); F.bul([(u + s * L, v + (i - (n - 1) / 2) * a) for i in range(n)], k + .46, .07)


def reja(o, y, W, z0, z1, sale=1.7, n=9, franjas=("remiendo", "hollin"), pico=1.0):
    """La reja quitanieves de la locomotora: barrotes inclinados a dos aguas. y: donde se agarra; W: media manga; pico: cuánto se adelanta el medio."""
    f = lambda x, t: V([x, y + sale * (1 - t) + pico * (1 - abs(x) / W) * (1 - .55 * t), z0 + (z1 - z0) * t])
    for i in range(2 * n):
        a, b = -W + W * i / n + .035, -W + W * (i + 1) / n - .035; m = franjas[i % len(franjas)]; P = [f(b, 0), f(a, 0), f(a, 1), f(b, 1)]; o.chapa(P, m, e=.16, ch=.04, junta=0); o.chapa(P[::-1], "negro2", e=.05, ch=.0, junta=0)
    o.tubo([f(-W, 1) + Z * .05, f(0, 1) + Z * .05, f(W, 1) + Z * .05], .13, "grafito", 6); o.tubo([f(-W, .0) - Y * .1, f(0, .0) - Y * .1, f(W, .0) - Y * .1], .12, "acero", 6)
    for s in (1, -1):
        o.tubo([f(s * W * .55, .2) - Y * .15, (s * W * .5, y - .3, z0 + (z1 - z0) * .55)], .13, "grafito", 6)


# -- ferrocarril ------------------------------------------------------------------------------------------------------

def tope(o, p, d=1, R=.62, L=1.1):
    """Tope de vagón: vástago, resorte y plato. p: donde nace; d: +1 adelante, -1 atrás."""
    o.mover(mat(I3 if d > 0 else rot("z", 180), p)); o.torno((0, 0, 0), [(R * .75, -.05), (R * .75, .08), (R * .46, .12), (R * .46, L * .55), (R * .36, L * .56), (R * .36, L * .86)], "grafito", "y", 12, tapas=False)
    for i in range(3):
        o.torno((0, L * (.6 + .09 * i), 0), [(R * .36, 0), (R * .5, .03), (R * .36, .06)], "acero", "y", 10, tapas=False)
    o.torno((0, L * .86, 0), [(R * .4, 0), (R, .02), (R, .12), (R * .6, .2), (.01, .22)], "acero", "y", 16, tapas=False); o.volver()


def gancho(o, p, d=1):
    """Gancho y tensor del enganche ruso."""
    o.mover(mat(I3 if d > 0 else rot("z", 180), p)); o.caja((0, .1, 0), (.7, .3, .8), "grafito", b=.05); o.losa([(.2, -.18), (.9, -.2), (1.15, .05), (1.05, .42), (.85, .42), (.88, .14), (.7, .06), (.2, .18)], -.13, .13, "acero", ch=.03); o.tubo([(-.16, .8, .05), (-.16, 1.0, -.6), (.16, 1.0, -.6), (.16, .8, .05)], .06, "acero", 5); o.volver()


def farola(o, p, R=.62, d=1):
    """El faro grande de locomotora, con su visera."""
    o.mover(mat(I3 if d > 0 else rot("z", 180), p)); o.torno((0, 0, 0), [(R * .3, -.62), (R * .8, -.5), (R, -.2), (R, .1), (R * 1.1, .12), (R * 1.1, .24), (R * .9, .24), (R * .88, .1)], "hollin", "y", 18, tapas=False); o.cil((0, .12, 0), R * .88, .04, "luz", "y", 18); [o.caja((s * R * .3, .2, 0), (.05, .05, R * 1.65), "grafito") for s in (1, -1)]
    P = [(R * 1.12 * math.cos(t), R * 1.12 * math.sin(t)) for t in np.linspace(.35, math.pi - .35, 7)]; o.loft([[V([x, y, z]) for x, z in P] for y in (.62, .1)], "grafito", tapas=False); o.loft([[V([x * .96, y, z * .96]) for x, z in P] for y in (.62, .1)], "negro2", tapas=False); o.volver()


# -- calor ------------------------------------------------------------------------------------------------------------

def estufa(o, p, H=2.2, R=.26):
    """El caño de la estufa: codo, flejes y sombrerito. Todo lo que lleva gente adentro tiene uno."""
    p = V(p, dtype=float); o.cil(tuple(p + Z * .08), R * 1.7, .16, "grafito", "z", 12, b=.03); o.torno(tuple(p), [(R, .1), (R, H * .46), (R * 1.14, H * .47), (R * 1.14, H * .53), (R, H * .54), (R, H)], "hollin", "z", 12, tapas=False); o.cil(tuple(p + Z * (H - .04)), R * .85, .03, "hueco", "z", 10)
    [o.tubo([p + V([R * math.cos(t), R * math.sin(t), H - .1]), p + V([R * 1.3 * math.cos(t), R * 1.3 * math.sin(t), H + .3])], .035, "grafito", 4) for t in (.5, 2.6, 4.7)]; o.torno(tuple(p + Z * (H + .26)), [(R * 1.75, 0), (R * 1.7, .05), (.02, .36)], "grafito", "z", 12, tapas=False); o.cil(tuple(p + Z * (H + .27)), R * 1.7, .02, "negro2", "z", 12)


def torre_fria(o, p, R, H, vetas=16, faja=True):
    """Torre de enfriamiento del reactor: la de las usinas, a escala de tanque. Hormigón, patas en V y la boca con franja roja."""
    p = V(p, dtype=float); r = lambda t: R * (1. - .42 * math.sin(min(1, t / .72) * math.pi / 2) + (.13 * ((t - .72) / .28) ** 1.4 if t > .72 else 0)); T = np.linspace(0, 1, 9); b = H * .1
    o.torno(tuple(p + Z * b), [(r(t), t * (H - b)) for t in T[:7]], "hormigon", "z", vetas, tapas=False); o.torno(tuple(p + Z * b), [(r(t) * 1.004, t * (H - b)) for t in T[6:]], "remiendo" if faja else "hormigon", "z", vetas, tapas=False)
    o.torno(tuple(p + Z * H), [(r(1), 0), (r(1) * 1.05, .02), (r(1) * 1.05, .1), (r(1) * .88, .1), (r(.8) * .82, -H * .28), (.01, -H * .3)], "hollin", "z", vetas, tapas=False)
    o.cil(tuple(p + Z * .05), R * 1.12, .1, "grafito", "z", vetas); o.cil(tuple(p + Z * b * .6), R * .8, b, "negro2", "z", 12)
    for i in range(8):
        t0, t1 = 2 * math.pi * i / 8, 2 * math.pi * (i + .5) / 8; q = lambda t, z, k: p + V([R * k * math.cos(t), R * k * math.sin(t), z]); [o.tubo([q(t0, .06, 1.03), q(t1 * s + (1 - s) * (2 * t0 - t1), b + .06, .99)], .06, "hormigon", 4) for s in (1, 0)]
    for a in (.35, 3.5):                                                # escalera de mano y caño
        o.tubo([p + V([(r(t) + .1) * math.cos(a), (r(t) + .1) * math.sin(a), b + t * (H - b)]) for t in T], .05, "grafito", 4)


def reactor(o, p, L, R, eje="x", ventana=True):
    """El reactor de los Urales: vasija acostada con bridas abulonadas, aletas y la mirilla azul."""
    G = {"x": I3, "y": rot("z", 90)}[eje]; o.mover(mat(G, p)); h = L / 2
    o.torno((-h, 0, 0), [(.01, 0), (R * .5, .05), (R * .86, .3), (R, .62), (R, L - .62), (R * .86, L - .3), (R * .5, L - .05), (.01, L)], "galva", "x", 20, tapas=False)
    for s in (1, -1):
        o.cil((s * (h - .78), 0, 0), R * 1.16, .26, "hollin", "x", 20, b=.04); [o.bulon((s * (h - .63), R * 1.07 * math.cos(t), R * 1.07 * math.sin(t)), (s, 0, 0), "acero", .08, .1) for t in np.linspace(0, 2 * math.pi, 13)[:-1]]; o.cil((s * (h + .04), 0, 0), R * .3, .3, "remiendo", "x", 10, b=.04)
    n = max(3, int((L - 2.4) / .34)); w = L - 2.3
    for i in range(n):
        x = -w / 2 + w * (i + .5) / n
        if not ventana or abs(x) > .62:
            o.cil((x, 0, 0), R * 1.13, .09, "grafito", "x", 18)
    if ventana:
        o.cil((0, 0, 0), R * 1.05, 1.0, "hollin", "x", 20, b=.03)
        for g in (35, 90, 145):
            o.mover(mat(rot("x", g - 90), (0, 0, 0))); o.caja((0, 0, R * 1.05), (.62, .5, .12), "grafito", b=.03); o.caja((0, 0, R * 1.05 + .06), (.44, .32, .03), "cherenkov"); o.volver()
    o.volver()


# -- la horda ---------------------------------------------------------------------------------------------------------

def bunchuk(o, p, H=4.2, dibuja=True):
    """El estandarte de la estepa: asta, bola dorada y la cola de caballo."""
    p = V(p, dtype=float); o.tubo([p, p + Z * H], .06, "tabla", 6); o.torno(tuple(p + Z * H), [(.03, -.02), (.2, .06), (.24, .2), (.14, .36), (.05, .5), (.01, .8)], "oro", "z", 10, tapas=False); o.torno(tuple(p + Z * (H - .34)), [(.09, .3), (.26, .22), (.28, .1), (.12, .04)], "oro", "z", 10, tapas=False)


def crin(o, juego, hueso, L=1.7, R=.26):
    """La cola de caballo, con origen arriba: cuelga y se mueve con su hueso."""
    o.en(juego, hueso); o.torno((0, 0, 0), [(.1, .06), (R * .8, -.1), (R, -L * .4), (R * .86, -L * .75), (R * .3, -L)], "crin", "z", 9, tapas=False)
    for i in range(7):
        t = 2 * math.pi * i / 7; o.tubo([(R * .7 * math.cos(t), R * .7 * math.sin(t), -.05), (R * 1.08 * math.cos(t + .2), R * 1.08 * math.sin(t + .2), -L * .5), (R * .7 * math.cos(t + .5), R * .7 * math.sin(t + .5), -L * 1.02)], .06, "crin", 4)


def ondear(p, w, n="bandera"):
    p[n] = (rot("z", 9 * math.sin(w) + 4 * math.sin(2 * w + 1)) @ rot("x", 3 * math.sin(w)), (0, 0, 0))


def bomba_a(o, p, L=1.7, R=.4, m="azufre"):
    """Barril sellado del reactor, con su trébol."""
    o.torno(tuple(V(p, dtype=float)), [(R * .9, 0), (R, .05), (R, L * .3), (R * 1.06, L * .32), (R * 1.06, L * .36), (R, L * .38), (R, L * .62), (R * 1.06, L * .64), (R * 1.06, L * .68), (R, L * .7), (R, L - .05), (R * .9, L)], m, "z", 14)
