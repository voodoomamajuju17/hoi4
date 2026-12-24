"""Crucero ligero del SHD: el Junco. Casco esbelto de popa alta y tres velas solares verdes en abanico."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Nave([(26, .1, .6, 6.8), (22, 1.3, 2.5, 5.0), (15, 2.9, 3.7, 3.9), (3, 3.6, 4.1, 3.4), (-10, 3.5, 4.1, 3.6), (-18, 3.0, 4.0, 4.8), (-24, 2.1, 3.7, 6.8)], 2.3, 28)
GR = Bateria("torre", "torre", "canon", [("A", 0, 13.4, 4.6, 0, 1.0), ("C", 0, -10.6, 4.5, 180, .95)], (0, 1.9, .78), (0, 7.3, .78), retro=.6, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.2, 4.6, 3.5, -50, .62), ("B", -3.2, 4.6, 3.5, 50, .62)], (0, 1, .54), (0, 3.6, .54), amp=20)
VELAS = {"1": (0, 8.2, 3.4, 74, 11.0, 7.4), "2": (0, -4.4, 3.4, -74, 14.5, 9.6), "3": (0, -21.0, 7.8, 74, 8.6, 6.0)}
FL = {"1": (0, 8.2, 16.1), "2": (0, -4.4, 20.2)}


def casco(o):
    N.modelar(o, "casco", [(0, .12, "oro"), (.12, .46, "jade2"), (.46, .84, "jade"), (.84, 1, "laca")])
    N.placas(o, 21, -21, 13, .14, .44, "jade2", e=.13); N.placas(o, 22, -22, 14, .49, .82, "jade", e=.1)
    N.liston(o, 1, .11, "oro"); N.liston(o, .46, .07, "oro")
    ojo(o, N, 21.4, .68, .74)
    # olas talladas a lo largo del casco
    for k in range(9):
        y0 = 14 - k * 3.4
        pts = []
        for t in np.linspace(0, 1, 9):
            r = .55 * (1 - .75 * t)
            a = -1.2 + 5.2 * t
            p, n, d = N.marco(y0, .66)
            pts.append(p + n * .14 + d * (r * math.cos(a)) + np.cross(n, d) * (r * math.sin(a)))
        o.tubo(pts, .075, "oro", 4)
    # castillo de popa
    o.caja((1.75, -20.6, 7.0), (3.5, 6.4, 1.6), "hueso", b=.1); o.caja((3.53, -20.6, 7.1), (.1, 5.8, .7), "vidrio")
    for k in range(6):
        o.caja((3.58, -23.1 + k, 7.1), (.06, .5, .4), "ambarluz")
    o.caja((1.9, -20.6, 7.86), (3.9, 7.0, .2), "oro", b=.05); o.caja((1.75, -20.6, 7.98), (3.5, 6.6, .08), "cubierta")
    for y in (-17.7, -19.6, -21.6):
        o.caja((3.2, y, 5.6), (.26, .26, 1.6), "laca")
    baranda(o, [(3.65, -17.2, 8.0), (3.65, -24.0, 8.0), (.1, -24.1, 8.0)], h=.5, paso=1.4)
    placa(o, (1.7, -24.06, 5.2), X, Z, 2.8, 1.5, "laca", e=.16, corte=.2)
    for k in range(2):
        o.tubo([(.3 + 2.8 * u, -24.25, 4.95 + k * .5 + .12 * math.sin(u * 12.6)) for u in np.linspace(0, 1, 11)], .06, "oro", 4)
    farol(o, (3.4, -24.4, 8.9), .4)
    ys = np.linspace(20, 9.5, 6); baranda(o, [N.lado(y, 1) * [.96, 1, 1] for y in ys], h=.5, paso=9, dos=False)
    o.caja((1.2, 17.6, 4.55), (.5, .9, .5), "grafito", b=.06)


def puente(o):
    o.en("puente", "hull")
    o.cil((0, 13.4, 4.2), 2.15, .8, "hueso", "z", 20, b=.08); o.cil((0, -10.6, 4.1), 2.1, .8, "hueso", "z", 20, b=.08)
    o.caja((0, 1.4, 4.1), (5.6, 6.4, 1.6), "hueso", b=.16, afina=(.94, .95)); o.caja((0, 1.4, 4.95), (5.7, 6.5, .2), "oro", b=.05)
    for s in (1, -1):
        for y in (-.6, 1.4, 3.4):
            o.caja((s * 2.76, y, 4.05), (.16, 1.2, 1.1), "oro", b=.04); o.caja((s * 2.86, y, 4.0), (.08, .85, .85), "cian")
        celdas(o, (s * 1.75, -7.2, 3.35), 3, 3, .58); celdas(o, (s * 1.7, 10.2, 3.5), 2, 2, .55)
        lancha(o, (s * 3.3, -2.8, 4.2)); domo(o, (s * 1.9, -2.2, 5.7), .62); o.cil((s * 1.9, -2.2, 5.0), .4, .5, "acero", "z", 10)
        farol(o, (s * 2.7, 4.5, 5.7), .28)
    pagoda(o, (0, 1.6, 5.0), [(4.2, 5.0, 1.4, 1.1), (2.7, 3.2, 1.2, 1.0)], .95, aguja=1.6)
    pagoda(o, (0, -18.2, 8.0), [(2.8, 2.4, 1.1, .9)], .65, aguja=.9)
    o.tubo([(0, -1.6, 5), (0, -1.6, 9.4)], .13, "acero", 7)
    # espolón: ola dorada con sol
    cuerno(o, [(0, 24.4, 5.9), (0, 26.6, 7.6), (0, 27.4, 9.2), (0, 26.8, 10.5), (0, 25.7, 10.5), (0, 25.5, 9.6)], .5, .12, "oro", 8)
    cuerno(o, [(0, 23.8, 6.4), (0, 25.0, 8.0), (0, 24.6, 9.2), (0, 23.7, 8.8)], .34, .08, "oro", 7)
    o.cil((0, 25.9, 9.0), .62, .5, "laca", "x", 14, b=.08)
    radar(o, "puente", "radar", (0, -1.6, 9.4), 2.2, .75)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_riel(o, n=2, L=5.2, r=.17, a=.92)
    torreta(o, m1="jade", m2="hueso", aro="oro", dos=True, L=2.4, r=.09)
    for k, (x, y, z, g, H, C) in VELAS.items():
        vela(o, f"vela{k}", f"vela_{k}", H, C, 7 if H > 9 else 5, ("vela_j", "teja"), marca=k == "2")
        o.copias[f"vela{k}"] = [(mat(rot("z", g), (x, y, z - .3)), igual)]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 2.8, .75, "laca", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 6), *BAT.disparos(17, 3)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -1.6, 9.4))}
    for k, (x, y, z, *_) in VELAS.items():
        H[f"vela_{k}"] = ("hull", (x, y, z))
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(2, 6), *BAT.tiros(17, 3)], [f"vela_{k}" for k in VELAS], ["radar"], [f"bandera_{k}" for k in FL])[0]
