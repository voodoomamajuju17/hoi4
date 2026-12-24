"""Destructor del SHD: el Bote Dragón. Largo, bajo, con dieciséis remos hidrodinámicos, una torre y el tambor en popa."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Nave([(24, .1, .7, 3.6), (20, 1.0, 1.7, 3.0), (12, 2.0, 2.5, 2.6), (0, 2.3, 2.7, 2.5), (-12, 2.0, 2.5, 2.6), (-20, 1.2, 1.9, 3.2), (-24, .5, 1.2, 4.2)], 1.8, 28)
GR = Bateria("torre", "torre", "canon", [("A", 0, 12.6, 3.2, 0, .92)], (0, 1.9, .78), (0, 7.3, .78), retro=.6, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, -11.4, 3.0, 180, .7)], (0, 1, .54), (0, 3.6, .54), amp=26)
VELAS = {"1": (0, -3.6, 2.6, 72, 11.5, 7.6)}
FL = {"1": (0, -3.6, 15.9)}
NR = 8
RY = [7.6 - k * 2.35 for k in range(NR)]
RX, RZ = 2.55, 2.0


def casco(o):
    N.modelar(o, "casco", [(0, .16, "oro"), (.16, .8, "jade"), (.8, 1, "laca")])
    N.liston(o, 1, .1, "oro")
    ojo(o, N, 19.0, .6, .5)
    # escamas del casco: el barco entero es el cuerpo del dragón
    for f, u in enumerate((.7, .52, .34)):
        for k in range(21):
            y = 17.4 - (k + .5 * (f % 2)) * 1.75
            p, n, a = N.marco(y, u)
            b = np.cross(n, a)
            v = [p + a * .8 + n * .02, p + b * .42 + n * .07, p - a * 1.0 + n * .2, p - b * .42 + n * .07, p + n * .2]
            o.malla(v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], "jade2" if f % 2 else "teja")
    for y in RY:
        p = N.lado(y, .8)
        o.cil((p[0] + .02, y, RZ), .3, .5, "oro", "x", 10, b=.05)
    ys = np.linspace(-13, -21, 5); baranda(o, [N.lado(y, 1) * [.94, 1, 1] for y in ys], h=.45, paso=9, dos=False)


def remo(o):
    o.en("remo", "remo")
    o.tubo([(0, 0, 0), (2.0, 0, -.5), (3.6, 0, -1.5)], .1, "hueso", 6)
    o.malla([(3.3, .34, -1.2), (3.3, -.34, -1.2), (5.0, -.46, -2.5), (5.0, .46, -2.5), (3.3, .34, -1.34), (3.3, -.34, -1.34), (5.0, -.46, -2.62), (5.0, .46, -2.62)],
            [(1, 2, 3, 0), (4, 7, 6, 5), (0, 3, 7, 4), (1, 5, 6, 2), (3, 2, 6, 7)], "laca")
    o.caja((4.1, 0, -1.86), (.12, .8, .9), "oro")


def puente(o):
    o.en("puente", "hull")
    o.cil((0, 12.6, 2.85), 2.0, .7, "hueso", "z", 18, b=.08); o.cil((0, -11.4, 2.7), .9, .6, "hueso", "z", 14, b=.05)
    o.caja((0, 3.4, 3.1), (3.8, 7.0, 1.3), "hueso", b=.14, afina=(.94, .96)); o.caja((0, 3.4, 3.8), (3.9, 7.1, .16), "oro", b=.05)
    for s in (1, -1):
        for y in (1.0, 2.6, 4.2, 5.8):
            o.caja((s * 1.88, y, 3.1), (.1, .8, .8), "oro", b=.03); o.caja((s * 1.94, y, 3.05), (.06, .56, .56), "cian")
        farol(o, (s * 1.7, 7.0, 4.5), .24)
        domo(o, (s * 1.0, -1.0, 4.3), .5); o.cil((s * 1.0, -1.0, 3.2), .3, 1.4, "acero", "z", 8)
    pagoda(o, (0, 3.6, 3.86), [(3.0, 4.4, 1.2, 1.0), (1.8, 2.4, 1.0, .95)], .85, aguja=1.4)
    celdas(o, (0, 9.4, 2.4), 4, 3, .58); celdas(o, (0, -7.6, 2.3), 4, 5, .58)
    # el tambor que marca el ritmo: radar de popa, entre dos pórticos rojos
    for s in (1, -1):
        o.caja((s * 1.25, -16.6, 3.9), (.24, .3, 3.0), "laca"); o.caja((s * 1.25, -16.6, 5.5), (.3, .36, .2), "oro")
    o.caja((0, -16.6, 5.4), (3.6, .34, .26), "laca"); o.caja((0, -16.6, 5.62), (4.2, .5, .14), "oro", b=.04)
    o.tubo([(0, -.9, 3.2), (0, -.9, 7.6)], .11, "acero", 7)
    # cola
    cuerno(o, [(0, -22.6, 3.6), (0, -25.2, 5.0), (0, -26.0, 7.2), (0, -25.0, 9.0), (0, -25.6, 10.4)], .5, .08, "jade", 7)
    for a, b, c in (((0, -25.2, 8.4), (0, -27.8, 9.8), (0, -25.4, 9.6)), ((0, -25.3, 9.0), (0, -26.2, 12.2), (0, -25.2, 10.2)), ((0, -25.0, 8.6), (0, -23.4, 11.4), (0, -25.2, 10.0)), ((0, -25.9, 6.4), (0, -27.8, 7.8), (0, -25.8, 7.8))):
        aleta(o, [a, b, c], "oro")
    radar(o, "puente", "radar", (0, -.9, 7.6), 1.9, .7)
    o.en("tambor", "tambor")
    o.torno((0, 0, 0), [(.75, -.8), (1.05, -.4), (1.12, 0), (1.05, .4), (.75, .8)], "laca", "x", 18, tapas=False)
    for s in (1, -1):
        o.cil((s * .8, 0, 0), .8, .1, "hueso", "x", 18); o.torno((s * .8, 0, 0), [(.78, -.08), (.88, -.08), (.88, .08), (.78, .08)], "oro", "x", 18)
        o.cil((s * .86, 0, 0), .3, .06, "cian", "x", 12)


def construir():
    o = Obra()
    casco(o); remo(o); puente(o)
    o.en("dragon", "hull"); cabeza_dragon(o)
    torre_riel(o, n=2, L=5.0, r=.16, a=.85)
    torreta(o, m1="jade", m2="hueso", aro="oro", dos=True, L=2.4, r=.09)
    for k, (x, y, z, g, H, C) in VELAS.items():
        vela(o, f"vela{k}", f"vela_{k}", H, C, 7, ("vela", "vela2"))
        o.copias[f"vela{k}"] = [(mat(rot("z", g), (x, y, z - .3)), igual)]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 2.8, .7, "oro", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    o.copias["tambor"] = [(mat(None, (0, -16.6, 4.1)), igual)]
    o.copias["remo"] = [(mat(None, (RX, y, RZ)), suf(f"D{i}")) for i, y in enumerate(RY)] + [(mat(None, (-RX, y, RZ)) @ ESX, suf(f"I{i}")) for i, y in enumerate(RY)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    d = mat(rot("x", 0) * .86, (0, 22.4, 2.4))
    o.copias["dragon"] = [(d, igual), (ESX @ d, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 5), *BAT.disparos(16, 3)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -.9, 7.6)), "tambor": ("hull", (0, -16.6, 4.1))}
    for i, y in enumerate(RY):
        H[f"remo_D{i}"] = ("hull", (RX, y, RZ)); H[f"remo_I{i}"] = ("hull", (-RX, y, RZ))
    for k, (x, y, z, *_) in VELAS.items():
        H[f"vela_{k}"] = ("hull", (x, y, z))
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    GR.huesos(H); BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], [*GR.tiros(2, 5), *BAT.tiros(16, 3)], [f"vela_{k}" for k in VELAS], ["radar"], [f"bandera_{k}" for k in FL])
    # en marcha bogan todos juntos, con una onda que corre de proa a popa
    am, v = {"idle": (4, 2), "move": (24, 4), "attack": (6, 3)}[a]
    for i in range(NR):
        q = v * w - i * (.32 if a == "move" else .6)
        z, y = am * math.sin(q), am * .42 * math.cos(q)
        p[f"remo_D{i}"] = (rot("z", z) @ rot("y", y - 2), (0, 0, 0)); p[f"remo_I{i}"] = (rot("z", -z) @ rot("y", -y + 2), (0, 0, 0))
    p["tambor"] = (rot("y", 5 * math.sin(2 * v * w)), (0, 0, 0))
    return p
