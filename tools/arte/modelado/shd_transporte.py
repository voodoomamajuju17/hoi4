"""Transporte del SHD: el Barco de la Seda. Junco panzón cargado de contenedores, tres velas y grúa de bambú."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

MATS = {**MATS, "azul": dict(c=(52, 92, 124), r=.55, g=.8, s=1.1, ba=0., fi=(150, 170, 180)), "ocre": dict(c=(186, 128, 52), r=.55, g=.8, s=1.1, ba=0., fi=(224, 190, 130))}
N = Nave([(20, .3, 1.2, 6.4), (17, 2.4, 3.8, 5.0), (11, 4.3, 5.1, 4.0), (0, 4.8, 5.5, 3.6), (-10, 4.6, 5.4, 4.2), (-16, 3.8, 5.1, 5.6), (-20, 2.8, 4.7, 7.0)], 2.4, 24)
VELAS = {"1": (0, 14.6, 4.0, 74, 9.6, 6.6), "2": (0, 2.5, 4.4, -74, 13.4, 9.0), "3": (0, -18.4, 8.2, 74, 7.4, 5.2)}
FL = {"2": (0, 2.5, 19.8)}
GRUA = (0, -7.6, 4.0)


def casco(o):
    N.modelar(o, "casco", [(0, .12, "oro"), (.12, .46, "jade2"), (.46, .84, "hueso"), (.84, 1, "jade")])
    N.placas(o, 15, -17, 10, .15, .44, "jade2", e=.13); N.placas(o, 16, -18, 11, .5, .82, "hueso", e=.1)
    N.liston(o, 1, .13, "oro"); N.liston(o, .46, .09, "laca")
    ojo(o, N, 15.8, .66, .85)
    for y in np.linspace(10, -13, 8):
        p, n, a = N.marco(y, .67)
        o.cil(p + n * .12, .34, .16, "oro", "x", 14); o.cil(p + n * .2, .22, .12, "ambarluz", "x", 12)
    # gomas de amarre
    for y in (8, 3, -2, -7):
        p, n, a = N.marco(y, .3)
        o.torno(p + n * .3, [(.28, -.2), (.55, -.2), (.55, .2), (.28, .2)], "negro", "x", 12, cerrado=True)
    # castillo de popa
    o.caja((2.3, -16.6, 7.1), (4.6, 7.0, 1.9), "hueso", b=.1); o.caja((4.63, -16.6, 7.2), (.1, 6.4, .8), "vidrio")
    for k in range(6):
        o.caja((4.68, -19.2 + 1.05 * k, 7.2), (.06, .6, .46), "ambarluz")
    o.caja((2.5, -16.6, 8.12), (5.1, 7.6, .2), "oro", b=.05); o.caja((2.3, -16.6, 8.24), (4.7, 7.2, .08), "cubierta")
    for y in (-13.4, -15.4, -17.4):
        o.caja((4.2, y, 5.8), (.3, .3, 1.8), "laca")
    baranda(o, [(4.85, -13.0, 8.3), (4.85, -20.2, 8.3), (.1, -20.3, 8.3)], h=.55, paso=1.5)
    placa(o, (2.1, -20.05, 5.4), X, Z, 3.4, 1.7, "laca", e=.16, corte=.2)
    for k in range(2):
        o.tubo([(.3 + 3.4 * u, -20.25, 5.1 + k * .55 + .13 * math.sin(u * 12.6)) for u in np.linspace(0, 1, 11)], .06, "oro", 4)
    farol(o, (4.4, -20.6, 9.2), .5)
    baranda(o, [N.lado(y, 1) * [.96, 1, 1] for y in np.linspace(16.5, 9.5, 5)], h=.5, paso=9, dos=False)
    lancha(o, (4.7, -11.6, 5.2))


def contenedor(o):
    o.en("cont", "hull")


def carga(o):
    """Un contenedor por color, copiado: 2,2 x 4,4 x 2,1."""
    for k, m in enumerate(("laca", "azul", "ocre", "jade")):
        o.en(f"cont{k}", "hull")
        o.caja((0, 0, 1.05), (1.9, 4.2, 1.9), m)
        for s in (1, -1):
            for i in range(9):
                o.caja((s * .96, -1.8 + .45 * i, 1.05), (.12, .2, 1.7), m)
            for r in (1, -1):
                o.caja((s * .97, r * 2.1, 1.05), (.18, .18, 2.1), "grafito")
            o.caja((0, s * 2.1, 2.05), (2.0, .16, .14), "grafito"); o.caja((s * .97, 0, 2.05), (.16, 4.2, .14), "grafito")
            o.caja((s * .4, 2.14, 1.05), (.08, .08, 1.7), "acero")
        for i in range(8):
            o.caja((0, -1.75 + .5 * i, 2.02), (1.6, .22, .1), m)
    P = {k: [] for k in range(4)}
    i = 0
    for y in (8.4, -3.4):
        for x in (-3.15, -1.05, 1.05, 3.15):
            for n in range(3 if abs(x) < 2 and y > 0 else 2):
                P[(i * 7 + n * 3 + (i // 3)) % 4].append((mat(None, (x, y, 3.75 + 2.12 * n)), igual)); i += 1
    for x in (-3.4, 3.4):
        for n in range(1):
            P[(i * 3 + n) % 4].append((mat(None, (x, 2.5, 3.6 + 2.12 * n)), igual)); i += 1
    for k in P:
        o.copias[f"cont{k}"] = P[k]


def puente(o):
    o.en("puente", "hull")
    pagoda(o, (0, -15.4, 8.28), [(5.4, 3.8, 1.4, 1.1), (3.6, 2.4, 1.2, 1.0)], .9, aguja=1.4)
    o.caja((0, 2.6, 3.7), (8.8, 17.6, .3), "acero", b=.05)
    o.caja((0, 14.0, 4.9), (2.4, 2.0, .7), "hueso", b=.08)
    cuerno(o, [(0, 18.6, 5.8), (0, 20.8, 7.2), (0, 21.6, 8.8), (0, 21.0, 10.0), (0, 20.0, 10.0), (0, 19.8, 9.2)], .5, .12, "oro", 8)
    o.cil((0, 20.2, 8.4), .55, .5, "laca", "x", 14, b=.08)
    o.cil((0, -7.6, 4.0), 1.1, .9, "acero", "z", 14, b=.08)
    # grúa
    o.en("grua", "grua")
    o.cil((0, 0, .9), .8, 1.0, "oro", "z", 14, b=.08); o.caja((0, -.7, 1.9), (1.5, 2.2, 1.3), "jade", b=.12); o.caja((0, .45, 2.0), (1.2, .1, .7), "vidrio")
    o.caja((0, -2.0, 1.9), (1.7, .9, 1.4), "grafito", b=.1)
    for s in (1, -1):
        o.tubo([(s * .45, .2, 1.8), (s * .1, 7.6, 7.6)], .13, "ocre", 6); o.tubo([(s * .4, -1.2, 2.4), (s * .1, -1.6, 6.2)], .12, "ocre", 6)
    for k in range(6):
        u = (k + .5) / 6
        o.caja((0, .2 + 7.4 * u, 1.8 + 5.8 * u), (.9 * (1 - u) + .25, .1, .1), "ocre")
    o.tubo([(0, -1.6, 6.2), (0, 7.6, 7.6)], .05, "negro", 4); o.tubo([(0, 7.6, 7.5), (0, 7.6, 4.6)], .05, "negro", 4); o.caja((0, 7.6, 4.4), (.5, .5, .5), "oro", b=.08)


def construir():
    o = Obra()
    casco(o); puente(o); carga(o)
    for k, (x, y, z, g, H, C) in VELAS.items():
        vela(o, f"vela{k}", f"vela_{k}", H, C, 7 if H > 9 else 5, ("vela", "vela2"), marca=k == "2")
        o.copias[f"vela{k}"] = [(mat(rot("z", g), (x, y, z - .3)), igual)]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 2.8, .75, "oro", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    o.copias["grua"] = [(mat(rot("z", -58), GRUA), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "grua": ("hull", GRUA)}
    for k, (x, y, z, *_) in VELAS.items():
        H[f"vela_{k}"] = ("hull", (x, y, z))
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, velas=[f"vela_{k}" for k in VELAS], banderas=[f"bandera_{k}" for k in FL], peso=1.1)
    p["grua"] = (rot("z", (10 if a == "idle" else 2) * math.sin(w)), (0, 0, 0))
    return p
