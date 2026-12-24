"""Acorazado del SHD: el Barco del Tesoro. Proa de dragón, gran pagoda, tres velas y cuatro torres triples de riel."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Nave([(31, .12, .75, 6.6), (27, 2.0, 4.2, 5.6), (20, 4.9, 6.2, 4.7), (8, 6.2, 6.8, 4.2), (-10, 6.2, 6.8, 4.2), (-20, 5.4, 6.6, 4.9), (-27, 4.2, 6.2, 6.4), (-31, 3.2, 5.6, 7.4)], 2.6, 30)
TT = [("A", 0, 20.6, 5.0, 0, 1.12), ("B", 0, 14.4, 6.6, 0, 1.12), ("R", 5.5, 1.5, 6.1, -62, .74), ("L", -5.5, 1.5, 6.1, 62, .74), ("C", 0, -13.9, 5.5, 180, 1.05)]
GR = Bateria("torre", "torre", "canon", TT, (0, 1.9, .78), (0, 7.5, .78), retro=.7, amp=10)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 5.9, 11.0, 4.5, -40, .7), ("B", -5.9, 11.0, 4.5, 40, .7), ("C", 5.9, -10.4, 4.6, -130, .7), ("D", -5.9, -10.4, 4.6, 130, .7)], (0, 1, .54), (0, 3.6, .54), amp=20)
VELAS = {"1": (0, 9.4, 6.4, 74, 11.5, 7.6), "2": (0, -8.6, 6.4, -74, 14.0, 9.2), "3": (0, -28.4, 9.4, 72, 8.6, 5.6)}
DRAGON = mat(rot("x", 0) * 1.18, (0, 29.2, 5.4))
FL = {"1": (0, 9.4, 19.9), "2": (0, -8.6, 22.8)}


def casco(o):
    N.modelar(o, "casco", [(0, .1, "oro"), (.1, .42, "jade2"), (.42, .5, "oro"), (.5, .86, "jade"), (.86, 1, "laca")])
    N.placas(o, 22, -22, 13, .12, .4, "jade2", e=.16)
    N.placas(o, 25, -26, 15, .52, .84, "jade", e=.12)
    N.liston(o, 1, .13, "oro", k=1)
    ojo(o, N, 26.2, .66, .95)
    # portas del costado: cañoneras cortas con marco dorado y luz
    for y in np.linspace(17, -19, 10):
        p, n, a = N.marco(y, .68)
        placa(o, p + n * .1, a, np.cross(n, a), 1.1, .8, "oro", e=.14, corte=.16)
        placa(o, p + n * .2, a, np.cross(n, a), .8, .52, "cian", e=.08, corte=.1)
    for y0, y1 in ((24, 12), (-1.5, -13)):
        ys = np.linspace(y0, y1, 7)
        baranda(o, [N.lado(y, 1) * [.97, 1, 1] for y in ys], h=.55, paso=9, dos=False)
    # castillo de popa: dos plantas en voladizo y espejo dorado
    for z, w, l, h, y in ((6.6, 10.6, 8.6, 1.7, -26.4),):
        o.caja((w / 4, y, z + h / 2), (w / 2, l, h), "hueso", b=.1)
        o.caja((w / 2 + .03, y, z + h * .55), (.1, l * .9, h * .42), "vidrio")
        for k in range(8):
            o.caja((w / 2 + .08, y - l * .4 + l * .8 * k / 7, z + h * .55), (.06, .55, h * .24), "ambarluz")
        o.caja((w / 4 + .1, y, z + h + .08), (w / 2 + .5, l + .7, .22), "oro", b=.05)
        o.caja((w / 4, y, z + h + .22), (w / 2 + .1, l + .3, .1), "cubierta")
        baranda(o, [(w / 2 + .15, y + l / 2, z + h + .25), (w / 2 + .15, y - l / 2, z + h + .25), (.1, y - l / 2 - .1, z + h + .25)], h=.6, paso=1.5)
        for k in range(5):
            o.caja((w / 2 - .2, y - l * .42 + l * .84 * k / 4, z - .7), (.7, .25, 1.4), "laca", afina=(1.2, 1))
    placa(o, (2.6, -31.05, 5.0), X, Z, 4.4, 2.0, "laca", e=.2, corte=.2)
    for k in range(3):
        o.tubo([(.3 + 4.4 * u, -31.3, 4.4 + k * .55 + .16 * math.sin(u * 12.6)) for u in np.linspace(0, 1, 13)], .07, "oro", 4)
    farol(o, (4.9, -31.4, 9.6), .5); o.tubo([(4.9, -30.6, 8.4), (4.9, -31.4, 10.4)], .08, "oro", 4)
    # cubierta: pedestal de la torre B, celdas, brazolas
    o.cil((5.5, 1.5, 5.2), 2.0, 1.8, "hueso", "z", 18, b=.1); o.cil((5.5, 1.5, 6.08), 2.08, .14, "oro", "z", 18)
    o.torno((5.5, 1.5, 4.3), [(1.1, -1.8), (1.9, -.2)], "jade2", "z", 14, tapas=False)
    celdas(o, (3.4, 8.0, 4.1), 3, 5)
    celdas(o, (3.6, -11.6, 4.1), 3, 4)
    for y in (-4.5, -6.9):
        lancha(o, (5.3, y, 5.0)); o.tubo([(4.7, y, 4.0), (4.9, y, 5.7), (5.3, y, 5.7)], .06, "oro", 4)
    o.tubo([(1.9, 27.5, 5.6), (2.6, 25.0, 5.4), (2.4, 22.8, 5.0)], .1, "grafito", 5)
    o.torno((2.4, 24.4, 5.2), [(.4, 0), (.24, .1), (.24, .4), (.4, .5)], "oro", "z", 10)


def puente(o):
    o.en("puente", "hull")
    o.cil((0, 14.4, 5.5), 2.6, 2.4, "hueso", "z", 20, b=.12); o.cil((0, 14.4, 6.66), 2.7, .16, "oro", "z", 20)
    o.cil((0, 20.6, 4.7), 2.4, .5, "acero", "z", 20, b=.06); o.cil((0, -13.9, 5.0), 2.5, .9, "hueso", "z", 20, b=.08)
    # basamento escalonado tipo represa: compuertas doradas con agua encendida
    o.caja((0, 1.0, 5.0), (8.4, 9.6, 2.2), "hueso", b=.2, afina=(.94, .95))
    o.caja((0, 1.0, 6.2), (8.5, 9.7, .24), "oro", b=.06)
    for s in (1, -1):
        for k in range(4):
            y = -2.3 + k * 2.2
            if abs(y - 1.5) < 1.0:
                continue
            o.caja((s * 4.16, y, 5.0), (.2, 1.3, 1.6), "oro", b=.05); o.caja((s * 4.28, y, 4.9), (.1, .95, 1.3), "cian")
        for x in (-2.4, 0, 2.4):
            o.caja((x, 1.0 + s * 4.78, 5.0), (1.5, .2, 1.6), "oro", b=.05); o.caja((x, 1.0 + s * 4.9, 4.9), (1.1, .1, 1.3), "cian")
    z = pagoda(o, (0, .6, 6.3), [(6.4, 7.0, 1.7, 1.1), (5.0, 5.4, 1.5, 1.0), (3.9, 4.2, 1.4, .95), (2.9, 3.0, 1.3, .9), (2.0, 2.0, 1.1, 1.0)], .95, aguja=2.6)
    for s in (1, -1):
        for y in (4.7, -3.5):
            farol(o, (s * 3.9, y, 7.2), .34); o.tubo([(s * 3.9, y, 7.5), (s * 3.9, y, 7.9)], .03, "oro", 4)
        domo(o, (s * 2.7, -4.6, 7.4), .8); o.cil((s * 2.7, -4.6, 6.6), .5, .6, "acero", "z", 10)
        o.tubo([(s * 2.0, -5.4, 6.2), (s * 1.1, -5.0, 12.0)], .1, "acero", 5)
    o.tubo([(0, -5.6, 4.4), (0, -5.2, 12.8)], .2, "acero", 7)
    for zz in (9, 11):
        o.caja((0, -5.35, zz), (2.4, .14, .14), "oro")
    # pagoda chica del castillo de popa
    pagoda(o, (0, -25.6, 8.55), [(5.2, 4.2, 1.4, 1.0), (3.4, 2.6, 1.2, 1.0)], .8, aguja=1.5)
    radar(o, "puente", "radar", (0, -5.2, 12.8), 3.0, 1.0)
    # cola de dragón en popa
    o.en("puente", "hull")
    cuerno(o, [(0, -30.6, 5.6), (0, -32.6, 7.2), (0, -33.0, 9.6), (0, -31.6, 11.6), (0, -32.4, 13.4)], .7, .12, "jade", 8)
    for a, b, c in (((0, -32.0, 11.4), (0, -34.8, 13.2), (0, -32.2, 13.2)), ((0, -32.0, 12.2), (0, -33.6, 15.6), (0, -32.0, 14.0)), ((0, -31.8, 11.6), (0, -30.2, 14.8), (0, -32.0, 13.6)), ((0, -33.0, 9.0), (0, -35.0, 10.6), (0, -32.8, 10.8))):
        aleta(o, [a, b, c], "oro")


def construir():
    o = Obra()
    casco(o); puente(o)
    o.en("dragon", "hull"); cabeza_dragon(o)
    torre_riel(o, n=3, L=5.4, r=.18, a=1.2)
    torreta(o, m1="jade", m2="hueso", aro="oro", dos=True, L=2.4, r=.09)
    for k, (x, y, z, g, H, C) in VELAS.items():
        vela(o, f"vela{k}", f"vela_{k}", H, C, 7 if H > 9 else 5, ("vela", "vela2"))
        o.copias[f"vela{k}"] = [(mat(rot("z", g), (x, y, z - .3)), igual)]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 3.0, .8, "oro", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["dragon"] = [(DRAGON, igual), (ESX @ DRAGON, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 4), *BAT.disparos(20, 2)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -5.2, 12.8))}
    for k, (x, y, z, *_) in VELAS.items():
        H[f"vela_{k}"] = ("hull", (x, y, z))
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(2, 4), *BAT.tiros(20, 2)], [f"vela_{k}" for k in VELAS], ["radar"], [f"bandera_{k}" for k in FL], peso=.7)[0]
