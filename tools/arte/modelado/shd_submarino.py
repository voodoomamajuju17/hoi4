"""Submarino del SHD, clase Abisal: casco de gota con lomo de misiles, vela fundida, timones en X y propulsor carenado."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

MATS = {**MATS, "goma_s": dict(c=(40, 46, 49), r=.72, me=0., g=.12, s=.7, ba=0., pan=.5, pl=.5, fi=(70, 76, 78)), "goma2": dict(c=(30, 35, 38), r=.75, me=0., g=.12, s=.6, ba=0., pan=.5, pl=.5, fi=(60, 66, 68)),
        "bronce": dict(c=(128, 92, 52), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.75
PERF = [(20.0, .05), (19.85, .5), (19.4, .98), (18.5, 1.5), (17, 1.95), (14.5, 2.25), (11, 2.35), (-6, 2.35), (-10, 2.2), (-13.5, 1.75), (-16.5, 1.15), (-18.2, .8)]
HEL = (0, -18.6, CZ)


def radio(y):
    return float(np.interp(-y, [-a for a, _ in PERF], [r for _, r in PERF]))


def piel(ang, y, d=0.):
    """Punto de la banda derecha: ang en grados desde el lomo."""
    a = math.radians(ang)
    r = radio(y) + d
    return V([r * math.sin(a), y, CZ + r * math.cos(a)])


def casco(o):
    o.en("casco", "hull")
    ys = [a for a, _ in PERF]
    Yd = sorted(set(ys + list(np.linspace(14, -9, 12))), reverse=True)
    for a0, a1, m in ((0, 62, "goma_s"), (62, 71, "goma2"), (71, 74.5, "jade_o"), (74.5, 118, "goma_s"), (118, 180, "goma2")):
        an = np.linspace(a0, a1, max(2, int((a1 - a0) / 11) + 1))
        o.loft([[piel(a, y) for a in an[::-1]] for y in Yd], m, tapas=False)
    # lomo de misiles: joroba larga con doce pares de tapas
    L = [((y, w, h)) for y, w, h in ((5.6, .5, .02), (4.4, 1.0, .3), (3.4, 1.18, .42), (-9.0, 1.18, .42), (-11.6, .8, .2), (-13.4, .3, .02))]
    def lomo(y):
        w, h = (float(np.interp(-y, [-q[0] for q in L], [q[k] for q in L])) for k in (1, 2))
        z = CZ + radio(y)
        zb = CZ + math.sqrt(max(radio(y) ** 2 - (w + .55) ** 2, 0)) - .1
        return [V([w + .55, y, zb]), V([w, y, z + h - .1]), V([w * .8, y, z + h]), V([0, y, z + h])]
    o.loft([lomo(y) for y in (5.6, 4.9, 4.4, 3.4, 0, -4.5, -9.0, -10.4, -11.6, -13.4)], "goma_s", tapas=False)
    zt = CZ + 2.35 + .42
    for k in range(9):
        y = 2.7 - 1.3 * k
        o.cil((.5, y, zt - .02), .4, .1, "goma2", "z", 18, b=.03); o.cil((.5, y, zt + .025), .3, .03, "jade_o", "z", 16)
        o.caja((.98, y, zt - .04), (.12, .34, .06), "acero")
    # tubos de proa, sonar, imbornales, planos
    for a in (38, 66, 96):
        p = piel(a, 18.6)
        q = piel(a, 18.9) - piel(a, 18.3); n = unir(V([math.sin(math.radians(a)), .75, math.cos(math.radians(a))]))
        ux = unir(np.cross(Y, n)); placa(o, p - n * .01, ux, np.cross(n, ux), .3, .42, "goma2", e=.03, corte=.08)
    for y in (12.5, 6.5, .5, -5.5):
        o.caja(piel(88, y, .04), (.1, 3.4, .5), "goma2", b=.03); o.caja(piel(88, y, .09), (.04, 3.2, .1), "jade_o")
    for i, y in enumerate(np.linspace(13.5, -10.5, 25)):
        p = piel(60, y, .005); n = unir(V([math.sin(math.radians(60)), 0, math.cos(math.radians(60))]))
        placa(o, p, Y, np.cross(n, Y), .42, .13, "negro", e=.02)
    b = [(1.9, 12.6, CZ + .55), (4.0, 12.0, CZ + .62), (4.0, 11.1, CZ + .62), (1.9, 10.7, CZ + .55)]
    o.malla([*[V(p) + [0, 0, .09 if i in (0, 3) else .03] for i, p in enumerate(b)], *[V(p) - [0, 0, .09 if i in (0, 3) else .03] for i, p in enumerate(b)]],
            [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], "goma_s")
    # marcas de calado y rescate
    for k in range(5):
        o.caja(piel(84 + 5 * k, 15.4, .005), (.02, .16, .05), "linea")


def vela(o):
    o.en("vela_s", "hull")
    z0 = CZ + 2.1
    T = [((10.6, .12, .04), .3), ((9.8, .6, .34), 1.5), ((8.8, .78, .5), 1.95), ((7.0, .76, .5), 2.0), ((5.6, .5, .32), 1.9), ((4.2, .1, .05), 1.4)]
    sec = [[V([0, y, z0]), V([w + .5 * min(1, w), y, z0 - .1]), V([w, y, z0 + .45]), V([wt, y - .1, z0 + h]), V([0, y - .1, z0 + h + .06])] for (y, w, wt), h in T]
    o.loft(sec, "goma_s", tapas=False); espejar(o, len(o.partes) - 1)
    zt = z0 + 2.0
    for s in (1, -1):
        o.caja((s * .5, 9.0, zt - .28), (.06, .7, .16), "vidrio")
        p = [(s * .6, 9.0, z0 + 1.5), (s * 1.95, 8.7, z0 + 1.52), (s * 1.95, 8.0, z0 + 1.52), (s * .6, 7.8, z0 + 1.5)]
        o.malla([*[V(q) + [0, 0, .06] for q in p], *[V(q) - [0, 0, .06] for q in p]], [f[::s] for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6))], "goma2")
    for x, y, h, r in ((0, 8.4, 1.5, .07), (.16, 7.7, 1.9, .05), (-.16, 7.4, 1.2, .08), (0, 6.7, .8, .1)):
        o.cil((x, y, zt + h / 2), r, h, "acero", "z", 8); o.cil((x, y, zt + h), r * 1.4, .2, "goma2", "z", 8, b=.03)
    o.cil((0, 9.4, zt - .06), .24, .1, "goma2", "z", 12)
    numero_ = "409"
    for s in (1, -1):
        p, a = (V([.755, 7.25, z0 + .62]), Y) if s > 0 else (V([-.755, 8.65, z0 + .62]), -Y)
        numero(o, p, a, unir(V([-s * .187, 0, 1])), numero_, .55, "linea", g=.025)
    # timones en X
    for g in (45, 135, 225, 315):
        o.mover(mat(rot("y", g), (0, 0, CZ)))
        b = [(-14.2, .9), (-15.6, 2.75), (-16.7, 2.75), (-17.0, .8)]
        e = .11
        o.malla([(s * (e if k == 0 else e * .5), y, z) for s in (1, -1) for k, (y, z) in zip((0, 1, 1, 0), b)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)], "goma_s")
        o.caja((0, -16.75, 1.8), (.05, .06, 1.6), "jade_o")
        o.volver()
    # carena del propulsor
    o.torno((0, 0, CZ), [(1.0, -17.6), (1.3, -17.7), (1.34, -18.4), (1.12, -19.7), (1.02, -19.7), (1.16, -18.4), (1.14, -17.8), (1.0, -17.6)], "goma2", "y", 24, tapas=False)
    for k in range(6):
        o.mover(mat(rot("y", 60 * k + 15), (0, 0, CZ))); o.caja((0, -17.9, .95), (.05, .4, .6), "goma2"); o.volver()


def helice(o):
    o.en("helice", "helice")
    o.torno((0, 0, 0), [(.44, .5), (.42, 0), (.2, -.7), (.02, -.95)], "bronce", "y", 14)
    for k in range(9):
        o.mover(mat(rot("y", 40 * k)))
        o.malla([(-.08, .16, .36), (.1, -.16, .36), (.3, -.1, 1.02), (.06, .2, 1.02)], [(0, 1, 2, 3), (3, 2, 1, 0)], "bronce")
        o.volver()


def construir():
    o = Obra()
    casco(o); vela(o); helice(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["helice"] = [(mat(None, HEL), igual)]
    return o


ESCAPES = ()
DISPAROS = repetir(((4, "muzzle_A"), (20, "muzzle_B")))
ANIMS = CUADROS_MAR


def huesos():
    return {"hull": (None, (0, 0, 0)), "helice": ("hull", HEL), "muzzle_A": ("hull", (.9, 19.4, CZ + .3)), "muzzle_B": ("hull", (-.9, 19.4, CZ + .3))}


def pose(a, f):
    p, t, w = pose_nave(a, f, peso=.6)
    p["helice"] = (rot("y", 360 * {"idle": 3, "move": 6, "attack": 4}[a] * t), (0, 0, 0))
    return p
