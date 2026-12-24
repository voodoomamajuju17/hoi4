"""Submarino del SHD: la Carpa que salta la Puerta del Dragón. Cuerpo de escamas, aletas que se mueven y cola que nada."""
from naval import *
from naval import _sec
from shd_estilo import MAR, MATS, TEXTURAS

MATS = {**MATS, "hueso": {**MATS["hueso"], "r": .3}, "laca": {**MATS["laca"], "c": (176, 44, 26)}}
_d = (-1, 0)
CZ = .3
# (y, z, medio alto, medio ancho)
E = [(19.4, CZ - .1, .5, .7), (18.6, CZ, 1.5, 1.6), (17, CZ, 2.4, 2.3), (14.5, CZ, 3.1, 2.8), (11, CZ, 3.5, 3.1), (6, CZ, 3.65, 3.2), (0, CZ, 3.5, 3.1), (-6, CZ, 3.05, 2.6), (-11, CZ, 2.4, 1.9), (-15, CZ, 1.75, 1.2)]
E = [(*e, _d) for e in E]
C1 = [(-14.6, CZ, 1.7, 1.15), (-17, CZ, 1.35, .85), (-19.5, CZ, 1.2, .6)]
C1 = [(*e, _d) for e in C1]
P1, P2 = (0, -14.8, CZ), (0, -19.2, CZ)
AL = (2.8, 9.6, .75)
AT = (2.35, -6.2, .7)
TUBOS = [("A", 1.2, 18.2, -.3), ("B", -1.2, 18.2, -.3)]


def rayos(o, base, puntas, m, filo="oro", g=.05):
    """Aleta en abanico: base y puntas son listas de puntos parejas; una varilla dorada por rayo."""
    b, p = V(base, dtype=float), V(puntas, dtype=float)
    n = np.cross(b[-1] - b[0], p[0] - b[0]); n /= np.linalg.norm(n)
    k = len(b)
    v = np.concatenate([b + n * g, p + n * g * .4, b - n * g, p - n * g * .4])
    f = [(i, k + i, k + i + 1, i + 1) for i in range(k - 1)]
    a = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]])
    f = f if a @ n > 0 else [q[::-1] for q in f]
    o.malla(v, f + [tuple(2 * k + i for i in q[::-1]) for q in f], m)
    for i in range(k):
        cuerno(o, [b[i], (b[i] + p[i]) / 2, p[i]], .1, .03, filo, 5)


def cuerpo(o):
    o.en("cuerpo", "hull")
    cuello(o, E, "hueso", n=17, paso=.25)
    escamas(o, E, 3.2, 8.7, .27, "laca", 9, .3, .42, .16)
    # manchas de carpa: escamas de jade sobre el lomo
    escamas(o, E, 3.6, 5.2, .27, "jade", 3, .78, .44, .24); escamas(o, E, 6.4, 7.8, .27, "jade", 3, .78, .44, .24)
    # agalla, ojo y labios
    p0 = [_sec(E, 2.9, t) * 1.0 + V([.1, 0, 0]) for t in np.linspace(.22, .86, 9)]
    o.tubo([p + V([.05, -.55 * math.sin(math.pi * k / 8), 0]) for k, p in enumerate(p0)], .15, "oro", 6)
    e = _sec(E, 2.0, .66)
    c = e - V([.62, 0, .2]); n_ = V([.86, .3, .4]); n_ = n_ / np.linalg.norm(n_)
    for r, d, m in ((.74, .5, "oro"), (.58, .58, "negro"), (.34, .64, "cian")):
        ux = np.cross(V([0, 0, 1.]), n_); ux /= np.linalg.norm(ux); uy = np.cross(n_, ux); k = 18
        P = [c + n_ * d + r * (math.cos(2 * math.pi * i / k) * ux + math.sin(2 * math.pi * i / k) * uy) for i in range(k)]
        Q = [q - n_ * .7 for q in P]
        o.malla([*P, *Q], [tuple(range(k))] + [(k + i, k + (i + 1) % k, (i + 1) % k, i) for i in range(k)], m)
    o.tubo([_sec(E, .55, t) * [1.05, 1, 1] for t in np.linspace(.02, .98, 9)], .22, "laca", 6)
    o.cil((0, 19.32, CZ - .1), .4, .3, "negro", "y", 14)
    for y, z, l in ((18.4, .9, 2.6), (18.0, -.9, 2.0)):
        cuerno(o, [(1.2, y, z), (2.4, y + .5, z - .3), (3.4, y - .3, z - 1.0), (4.0, y - 1.6, z - .7)], .13, .03, "oro", 5)
    # línea lateral encendida
    for k, i in enumerate(np.arange(3.4, 8.6, .32)):
        o.caja(_sec(E, i, .47) + V([.03, 0, 0]), (.16, .5, .16), "cian")


def torre(o):
    o.en("vela_sub", "hull")
    # falsa torre: aleta dorsal con puesto de mando
    T = [((0, y, 3.3), w, h) for y, w, h in ((7.0, .3, .8), (5.4, .95, 2.4), (2.6, 1.1, 2.9), (-.6, .85, 2.5), (-2.6, .3, 1.6))]
    o.loft([[(0, y, 3.0), (w, y, 3.0), (w * .72, y, 3.0 + h), (0, y, 3.05 + h)] for (_, y, z), w, h in T], "jade", tapas=False)
    espejar(o, len(o.partes) - 1)
    o.caja((0, 5.0, 5.0), (1.5, .5, .5), "vidrio", b=.06); o.caja((0, 5.28, 5.0), (1.1, .06, .26), "ambarluz")
    techo(o, (0, 2.6, 5.85), 1.7, 3.4, .5, .8, (.2, .9), punta=.35)
    for x, y, h in ((.3, 1.6, 2.6), (-.3, 2.6, 3.2), (0, 3.4, 2.0)):
        o.cil((x, y, 6.4 + h / 2), .09, h, "acero", "z", 8); o.caja((x, y, 6.4 + h), (.24, .34, .3), "oro", b=.03)
    n = 9
    ys = np.linspace(-2.2, -12.5, n)
    b = [(0, y, float(_sec(E, np.interp(-y, [-e_[0] for e_ in E], range(len(E))), 1)[2]) - .15) for y in ys]
    pt = [(0, y - 1.5, z + 3.6 * (1 - k / n) ** .8 + .5) for k, (_, y, z) in enumerate(b)]
    rayos(o, b, pt, "laca")
    # aleta anal
    rayos(o, [(0, y, CZ - 2.1 + .12 * k) for k, y in enumerate((-9, -10.4, -11.8, -13.2))], [(0, y - 1.4, CZ - 4.2 + .5 * k) for k, y in enumerate((-9.6, -11, -12.4, -13.8))], "laca")
    for n_, x, y, z in TUBOS:
        o.cil((x, y, z), .36, 1.2, "grafito", "y", 12, hueco=.24)


def cola(o):
    o.en("cola1", "cola1")
    cuello(o, C1, "hueso", n=11, paso=.5); escamas(o, C1, .0, 1.8, .36, "laca", 6, .26, .4, .12)
    o.en("cola2", "cola2")
    # cola doble de pez dorado: cuatro velos abiertos, se ve también desde arriba
    for s in (1, -1):
        for q in (1, -1):
            b = [(.0, -18.6 - .1 * k, CZ + s * (.15 + .22 * k)) for k in range(5)]
            pt = [(q * (.5 + 1.05 * k), -23.0 - 1.0 * k + .12 * k * k, CZ + s * (.4 + (1.0 if s > 0 else .5) * k)) for k in range(5)]
            rayos(o, b, pt, "vela2" if s > 0 else "laca")
    o.torno((0, -18.6, CZ), [(.2, .7), (.72, .4), (.72, -.2), (.3, -.7)], "oro", "y", 14)
    o.cil((0, -19.4, CZ), .3, .4, "cian", "y", 12)


def pectoral(o):
    o.en("pect", "pect")
    k = 6
    b = [(0, .9 - .42 * i, 0) for i in range(k)]
    pt = [(4.6 - .55 * i, .2 - 1.0 * i, -.5 - .1 * i) for i in range(k)]
    rayos(o, b, pt, "vela2")
    o.torno((.0, 0, 0), [(.8, -.2), (.7, .2), (.3, .4)], "oro", "x", 12)


def construir():
    o = Obra()
    cuerpo(o); torre(o); cola(o); pectoral(o)
    q = lambda M: M
    o.copias["cuerpo"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["cola1"] = [(np.eye(4), igual), (ESX, igual)]
    a, b = mat(rot("y", -2), AL), mat(rot("y", 0) * .62, AT)
    o.copias["pect"] = [(a, suf("D")), (ESX @ a, suf("I")), (b, suf("Dt")), (ESX @ b, suf("It"))]
    return o


ESCAPES = ()
DISPAROS = repetir(((3, "muzzle_A"), (17, "muzzle_B")))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "cola1": ("hull", P1), "cola2": ("cola1", P2)}
    for n, s in (("D", 1), ("I", -1)):
        H[f"pect_{n}"] = ("hull", (AL[0] * s, AL[1], AL[2])); H[f"pect_{n}t"] = ("hull", (AT[0] * s, AT[1], AT[2]))
    for n, x, y, z in TUBOS:
        H[f"muzzle_{n}"] = ("hull", (x, y + .9, z))
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, peso=.8)
    s = math.sin
    k = {"idle": .45, "move": 1., "attack": .6}[a]
    w = {"idle": 2, "move": 3, "attack": 3}[a] * w                 # coletazos por ciclo
    r, d = p["hull"]
    p["hull"] = (r @ rot("z", 1.6 * k * s(w + 2.4)), d)
    p["cola1"] = (rot("z", 11 * k * s(w)), (0, 0, 0)); p["cola2"] = (rot("z", 17 * k * s(w - 1.1)), (0, 0, 0))
    for n, q in (("D", 1), ("I", -1)):
        p[f"pect_{n}"] = (rot("y", q * 11 * k * s(w + .6)) @ rot("x", 5 * k * s(w)), (0, 0, 0)); p[f"pect_{n}t"] = (rot("y", q * 13 * k * s(w - .6)), (0, 0, 0))
    return p
