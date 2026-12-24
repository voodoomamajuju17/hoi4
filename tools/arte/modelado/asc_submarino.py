"""Submarino de la ASC, clase Silencio: casco ovalado sin tripulación, vela baja fundida, dos propulsores y bahías de vehículos."""
from asc_estilo import *

MATS = {**MATS, "goma_s": dict(c=(52, 55, 58), r=.72, me=0., g=.14, s=.7, ba=0., pan=.5, pl=.5, fi=(84, 88, 90)), "goma2": dict(c=(36, 38, 41), r=.75, me=0., g=.12, s=.6, ba=0., pan=.5, pl=.5, fi=(66, 70, 72)),
        "domo_s": dict(c=(72, 75, 77), r=.7, me=0., g=.1, s=.8, ba=0., pan=1.4, pl=.4, fi=(96, 98, 100)), "bronce": dict(c=(128, 92, 52), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.75
# (y, medio ancho, medio alto)
PERF = [(21.0, .05, .04), (20.8, .75, .5), (20.2, 1.5, .98), (19, 2.2, 1.42), (17, 2.75, 1.78), (14, 3.05, 1.98), (10, 3.12, 2.02), (-7, 3.12, 2.02), (-11, 3.0, 1.85), (-14.5, 2.7, 1.45), (-17.5, 2.3, .95), (-19.5, 1.95, .55)]
HX, HY = 1.55, -19.6


def med(y):
    Y_ = [-q[0] for q in PERF]
    return float(np.interp(-y, Y_, [q[1] for q in PERF])), float(np.interp(-y, Y_, [q[2] for q in PERF]))


def piel(ang, y, d=0.):
    """Punto y normal de la banda derecha: ang en grados desde el lomo, sección superelíptica."""
    a = math.radians(ang)
    w, h = med(y)
    f = lambda t: V([w * math.copysign(abs(math.sin(t)) ** .86, math.sin(t)), y, CZ + h * math.copysign(abs(math.cos(t)) ** .86, math.cos(t))])
    p = f(a)
    t = f(a + .02) - f(a - .02)
    n = unir(V([-t[2], 0, t[0]]))
    if n @ V([math.sin(a), 0, math.cos(a)]) < 0:
        n = -n
    return p + n * d, n


def parche(o, y0, y1, a0, a1, m, d=.03, ny=2, na=3):
    """Chapa pegada al casco: de y0 a y1 y de a0 a a1 grados."""
    ys, an = np.linspace(y0, y1, ny + 1), np.linspace(a0, a1, na + 1)
    G = [[piel(a, y, d)[0] for a in an] for y in ys]
    B = [[piel(a, y, -.02)[0] for a in an] for y in ys]
    o.loft([r[::-1] for r in G], m, tapas=False)
    borde = [G[0][i] for i in range(na + 1)] + [G[j][na] for j in range(1, ny + 1)] + [G[ny][i] for i in range(na - 1, -1, -1)] + [G[j][0] for j in range(ny - 1, 0, -1)]
    bajo = [B[0][i] for i in range(na + 1)] + [B[j][na] for j in range(1, ny + 1)] + [B[ny][i] for i in range(na - 1, -1, -1)] + [B[j][0] for j in range(ny - 1, 0, -1)]
    k = len(borde)
    o.malla([*borde, *bajo], [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)


def casco(o):
    o.en("casco", "hull")
    Yd = sorted({q[0] for q in PERF} | set(np.linspace(13, -10, 11)), reverse=True)
    proa = [y for y in Yd if y >= 17]
    for a0, a1, m in ((0, 58, "goma_s"), (58, 118, "goma_s"), (118, 180, "goma2")):
        an = np.linspace(a0, a1, 6)
        o.loft([[piel(a, y)[0] for a in an[::-1]] for y in Yd if y <= 17], m, tapas=False)
        o.loft([[piel(a, y)[0] for a in an[::-1]] for y in proa], "domo_s" if m == "goma_s" else m, tapas=False)      # domo del sonar
    o.malla([piel(a, -19.5)[0] for a in np.linspace(0, 180, 13)], [tuple(range(13))], "goma2")
    o.malla([piel(a, -19.5)[0] for a in np.linspace(0, 180, 13)], [tuple(range(12, -1, -1))], "goma2")
    # tapas de misiles rectangulares, de a pares, sobre el lomo plano
    for k in range(8):
        y = 1.6 - 1.45 * k
        parche(o, y, y - 1.25, 5, 33, "goma2", d=.07, ny=1, na=3)
        parche(o, y - .1, y - .22, 9, 29, "jade", d=.085, ny=1, na=2)
        p, n = piel(37, y - .6, .03); o.caja(p, (.12, .5, .08), "acero")
    # bahías laterales de vehículos: dos portones y marcas
    for y in (13.4, -4.2):
        parche(o, y, y - 5.2, 62, 90, "goma2", d=.06, ny=3, na=3)
        for q in (y - .16, y - 5.04):
            parche(o, q + .06, q - .06, 63, 89, "linea", d=.075, ny=1, na=3)
        parche(o, y - 2.5, y - 2.7, 63, 89, "jade", d=.075, ny=1, na=3)
    parche(o, 16.95, 16.75, 0, 104, "jade", d=.02, ny=1, na=9)
    for y in np.linspace(6.6, -1.8, 9):
        parche(o, y, y - .5, 72, 77, "negro", d=.02, ny=1, na=1)
    for a in (100, 118):
        p, n = piel(a, 18.6, .0); n = unir(n + V([0, .35, 0])); ux = unir(np.cross(Y, n)); placa(o, p, ux, np.cross(n, ux), .42, .5, "goma2", e=.03, corte=.1)
    # planos de proa retráctiles
    b = [(2.7, 13.0), (4.7, 12.3), (4.7, 11.5), (2.7, 11.0)]
    z = CZ + .5
    o.malla([*[(x, y, z + (.1 if x < 3 else .04)) for x, y in b], *[(x, y, z - (.1 if x < 3 else .04)) for x, y in b]], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], "goma_s")
    # popa: estabilizador horizontal con deriva vertical en la punta
    b = [(1.7, -15.6), (4.2, -17.6), (4.2, -19.2), (1.4, -19.2)]
    o.malla([*[(x, y, CZ + (.12 if x < 2 else .06)) for x, y in b], *[(x, y, CZ - (.12 if x < 2 else .06)) for x, y in b]], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], "goma_s")
    d = [(-17.4, CZ - .9), (-18.4, CZ + 1.75), (-19.5, CZ + 1.75), (-19.4, CZ - .9)]
    o.malla([*[(4.28, y, q) for y, q in d], *[(4.12, y, q) for y, q in d]], [(0, 1, 2, 3)[::-1], (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "goma_s")
    o.malla([*[(4.31, y, CZ + z_) for y, z_ in ((-18.27, 1.3), (-18.4, 1.7), (-19.45, 1.7), (-19.45, 1.3))]], [(3, 2, 1, 0)], "jade")


def vela(o):
    o.en("vela_s", "hull")
    z0 = CZ + 1.9
    T = [((11.75, .1, .05), 1.25), ((11.3, .45, .3), 1.55), ((10.4, .78, .56), 1.7), ((8.8, .88, .64), 1.74), ((6.6, .8, .58), 1.7), ((4.6, .48, .32), 1.55), ((3.1, .1, .05), 1.1)]
    sec = [[V([0, y, z0 - .3]), V([w + .75 * min(1, w * 1.6), y, z0 - .22]), V([w + .12 * min(1, w), y, z0 + .16 * h]), V([wt, y, z0 + h]), V([0, y, z0 + h + .05])] for (y, w, wt), h in T]
    k = len(o.partes)
    o.loft([s[:4] for s in sec], "goma_s", tapas=False); o.loft([s[3:] for s in sec], "goma2", tapas=False)
    o.malla(sec[0], [(4, 3, 2, 1, 0)], "goma_s"); o.malla(sec[-1], [(0, 1, 2, 3, 4)], "goma_s")
    espejar(o, k)
    zt = z0 + 1.76
    for x, y, h, r in ((.2, 9.4, 1.3, .06), (-.2, 8.8, 1.7, .045), (0, 8.0, 1.0, .08), (.18, 7.2, .7, .07)):
        o.cil((x, y, zt + h / 2), r, h, "acero", "z", 8); o.cil((x, y, zt + h), r * 1.45, .18, "goma2", "z", 8, b=.03)
    o.cil((0, 6.3, zt - .06), .24, .1, "goma2", "z", 12)
    for s in (1, -1):
        a_, b_ = sec[3][2] * [s, 1, 1], sec[3][3] * [s, 1, 1]
        up = unir(b_ - a_); fw = Y * s
        n = np.cross(fw, up)
        p = a_ * .62 + b_ * .38 + n * .05
        numero(o, p - fw * .6 - up * .2, fw, up, "447", .48, "linea", g=.03)
    # góndolas de los dos propulsores
    for s in (1, -1):
        o.torno((s * HX, 0, CZ), [(.5, -20.35), (.74, -18.6), (.78, -17.6), (.5, -15.6), (.05, -14.6)], "goma_s", "y", 14, tapas=False)
        o.torno((s * HX, 0, CZ), [(.86, -18.9), (1.02, -19.0), (1.04, -19.6), (.9, -20.7), (.82, -20.7), (.9, -19.6), (.88, -19.0), (.86, -18.9)][::-1], "goma2", "y", 22, tapas=False)
        for k in range(5):
            o.mover(mat(rot("y", 72 * k), (s * HX, 0, CZ))); o.caja((0, -19.1, .82), (.05, .4, .34), "goma2"); o.volver()


def helice(o):
    o.en("helice", "helice")
    o.torno((0, 0, 0), [(.02, -1.1), (.2, -.8), (.4, -.1), (.42, .3)], "bronce", "y", 14)
    for k in range(9):
        o.mover(mat(rot("y", 40 * k)))
        o.malla([(-.08, .16, .34), (.1, -.16, .34), (.26, -.1, .8), (.06, .18, .8)], [(0, 1, 2, 3), (3, 2, 1, 0)], "bronce")
        o.volver()


def construir():
    o = Obra()
    casco(o); vela(o); helice(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["helice"] = [(mat(None, (HX, HY, CZ)), suf("D")), (mat(None, (-HX, HY, CZ)) @ ESX, suf("I"))]
    return o


ESCAPES = ()
DISPAROS = repetir(((4, "muzzle_A"), (20, "muzzle_B")))
ANIMS = CUADROS_MAR


def huesos():
    return {"hull": (None, (0, 0, 0)), "helice_D": ("hull", (HX, HY, CZ)), "helice_I": ("hull", (-HX, HY, CZ)), "muzzle_A": ("hull", (1.2, 20.2, CZ + .3)), "muzzle_B": ("hull", (-1.2, 20.2, CZ + .3))}


def pose(a, f):
    p, t, w = pose_nave(a, f, peso=.6)
    g = 360 * {"idle": 3, "move": 6, "attack": 4}[a] * t
    p["helice_D"], p["helice_I"] = (rot("y", g), (0, 0, 0)), (rot("y", -g), (0, 0, 0))
    return p
