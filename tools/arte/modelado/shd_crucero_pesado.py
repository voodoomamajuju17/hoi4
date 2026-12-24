"""Crucero pesado del SHD: los Dos Dragones. Catamarán de dos cascos, cada uno con su dragón, y la pagoda en el medio."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

D = 5.6
N = Nave([(27, .1, .55, 5.4), (23, 1.2, 2.0, 4.6), (16, 2.2, 2.7, 4.0), (2, 2.5, 2.9, 3.7), (-14, 2.4, 2.9, 3.8), (-22, 2.0, 2.7, 4.6), (-26, 1.2, 2.3, 5.4)], 2.2, 26)
GR = Bateria("torre", "torre", "canon", [("A", 0, 15.0, 5.3, 0, 1.12), ("B", 0, 8.4, 7.0, 0, 1.12), ("C", 0, -14.2, 5.3, 180, 1.12)], (0, 1.9, .78), (0, 7.3, .78), retro=.6, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.6, 9.8, 3.75, -30, .7), ("B", -6.6, 9.8, 3.75, 30, .7), ("C", 6.6, -18.4, 4.1, -150, .7), ("D", -6.6, -18.4, 4.1, 150, .7)], (0, 1, .54), (0, 3.6, .54), amp=20)
VELAS = {"1": (0, -8.4, 5.2, 74, 13.5, 8.8)}
FL = {"1": (0, -8.4, 20.8)}


def casco(o):
    N.modelar(o, "casco", [(0, .12, "oro"), (.12, .5, "jade2"), (.5, .84, "jade"), (.84, 1, "laca")])
    N.placas(o, 21, -23, 13, .14, .48, "jade2", e=.13)
    N.placas(o, 23, -24, 14, .53, .82, "jade", e=.1)
    N.liston(o, 1, .1, "oro"); N.liston(o, .5, .07, "oro")
    ojo(o, N, 22.6, .66, .68)
    for y in np.linspace(14, -18, 9):
        p, n, a = N.marco(y, .67)
        placa(o, p + n * .08, a, np.cross(n, a), .9, .6, "oro", e=.12, corte=.13); placa(o, p + n * .16, a, np.cross(n, a), .62, .36, "cian", e=.07, corte=.08)


def cola(o):
    o.en("cola", "hull")
    # cola de dragón en cada popa
    o.caja((0, -23.6, 5.3), (4.2, 3.4, .9), "hueso", b=.12); o.caja((0, -23.6, 5.8), (4.6, 3.8, .16), "oro", b=.05)
    cuerno(o, [(0, -25.4, 5.0), (0, -27.4, 6.4), (0, -27.7, 8.4), (0, -26.6, 10.2)], .45, .08, "jade", 7)
    for a, b, c in (((0, -26.8, 9.4), (0, -29.0, 11.0), (0, -26.7, 10.6)), ((0, -26.8, 9.6), (0, -26.4, 12.6), (0, -26.2, 10.0))):
        aleta(o, [a, b, c], "oro")


def cuerpo(o):
    o.en("cuerpo", "hull")
    # plataforma entre los cascos, con bodega colgada
    o.loft([[(0, y, z0), (w, y, z0 + .3), (w, y, z1), (0, y, z1)] for y, w, z0, z1 in ((19.5, 4.4, 3.4, 4.2), (17, 5.0, 2.7, 4.4), (-19, 5.0, 2.7, 4.5), (-21.5, 4.4, 3.4, 4.5))], "acero")
    k = len(o.partes) - 1
    espejar(o, k)
    o.caja((0, -.8, 4.5), (9.4, 35.6, .2), "cubierta", b=.03)
    for s in (1, -1):
        baranda(o, [(s * 4.8, y, 4.6) for y in (17, 11.5)], h=.5, paso=1.4, dos=False); baranda(o, [(s * 4.8, y, 4.6) for y in (-10, -18.5)], h=.5, paso=1.4, dos=False)
        # arcos rojos que unen los cascos con la pagoda (puentes de jardín)
        for y in (4.4, -5.2):
            o.tubo([(s * (3.0 + 4.0 * u), y, 4.6 + 2.0 * math.sin(math.pi * (.5 + u / 2))) for u in np.linspace(0, 1, 7)], .22, "laca", 6)
            o.tubo([(s * (3.0 + 4.0 * u), y, 5.1 + 2.0 * math.sin(math.pi * (.5 + u / 2))) for u in np.linspace(0, 1, 7)], .07, "oro", 4)
    o.cil((0, 8.4, 5.7), 2.5, 2.5, "hueso", "z", 20, b=.12); o.cil((0, 8.4, 6.9), 2.6, .16, "oro", "z", 20)
    for y in (15.0, -14.2):
        o.cil((0, y, 4.9), 2.3, .75, "acero", "z", 20, b=.06)
    o.caja((0, -.2, 5.6), (7.4, 8.2, 2.2), "hueso", b=.2, afina=(.93, .94)); o.caja((0, -.2, 6.75), (7.4, 8.2, .22), "oro", b=.06)
    for s in (1, -1):
        for y in (-2.8, -.2, 2.4):
            o.caja((s * 3.64, y, 5.5), (.2, 1.6, 1.6), "oro", b=.05); o.caja((s * 3.76, y, 5.4), (.1, 1.2, 1.3), "cian")
        domo(o, (s * 2.4, -5.6, 6.2), .85); o.cil((s * 2.4, -5.6, 5.0), .55, .9, "acero", "z", 10)
        celdas(o, (s * 3.2, -9.0, 4.55), 4, 4, .6)
        celdas(o, (s * 3.7, 11.9, 4.55), 3, 4, .58)
    pagoda(o, (0, 0, 6.8), [(5.6, 6.4, 1.6, 1.1), (4.2, 4.8, 1.4, 1.0), (3.0, 3.4, 1.3, .95), (2.0, 2.2, 1.1, 1.0)], .95, aguja=2.2)
    for s in (1, -1):
        for y in (3.9, -3.9):
            farol(o, (s * 3.5, y, 7.7), .3)
    o.tubo([(0, -5.6, 4.6), (0, -5.3, 12.2)], .18, "acero", 7)
    radar(o, "cuerpo", "radar", (0, -5.3, 12.2), 2.6, .9)


def construir():
    o = Obra()
    casco(o); cuerpo(o); cola(o)
    o.en("dragon", "hull"); cabeza_dragon(o)
    torre_riel(o, n=2, L=5.2, r=.19, a=1.0)
    torreta(o, m1="jade", m2="hueso", aro="oro", dos=True, L=2.4, r=.09)
    for k, (x, y, z, g, H, C) in VELAS.items():
        vela(o, f"vela{k}", f"vela_{k}", H, C, 7, ("vela", "vela2"))
        o.copias[f"vela{k}"] = [(mat(rot("z", g), (x, y, z - .5)), igual)]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 3.0, .8, "oro", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    L, R = mat(None, (D, 0, 0)), mat(None, (-D, 0, 0))
    o.copias["casco"] = [(L, igual), (L @ ESX, igual), (R, igual), (R @ ESX, igual)]
    o.copias["cola"] = [(L, igual), (R, igual)]
    d = mat(rot("x", 0) * .82, (0, 25.4, 4.5))
    o.copias["dragon"] = [(L @ d, igual), (L @ ESX @ d, igual), (R @ d, igual), (R @ ESX @ d, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 5), *BAT.disparos(19, 2)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -5.3, 12.2))}
    for k, (x, y, z, *_) in VELAS.items():
        H[f"vela_{k}"] = ("hull", (x, y, z))
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(2, 5), *BAT.tiros(19, 2)], [f"vela_{k}" for k in VELAS], ["radar"], [f"bandera_{k}" for k in FL], peso=.7)[0]
