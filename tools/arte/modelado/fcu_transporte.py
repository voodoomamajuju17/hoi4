"""Transporte del FCU, clase Balance Comercial: portacontenedores de dos islas con la carga de las cuatro corporaciones y un dron de
carga que acomoda contenedores."""
from fcu_estilo import *

MATS = {**MATS, "c_agua": dict(c=(34, 88, 142), r=.6, g=.6, s=1., ba=0., pan=.12, pl=.35), "c_agro": dict(c=(92, 116, 58), r=.6, g=.6, s=1., ba=0., pan=.12, pl=.35),
        "c_armas": dict(c=(158, 84, 40), r=.6, g=.6, s=1., ba=0., pan=.12, pl=.35), "c_banco": dict(c=(32, 35, 44), r=.55, g=.6, s=1., ba=0., pan=.12, pl=.35),
        "c_gris": dict(c=(138, 143, 148), r=.6, g=.6, s=1., ba=0., pan=.12, pl=.35)}
N = Casco([(25, .05, .5, 1.8, 1.1, 5.0), (21.5, 1.6, 2.1, 1.7, 2.8, 4.7), (18.4, 2.6, 3.05, 1.6, 3.4, 4.6), (18.2, 2.6, 3.05, 1.6, 3.4, 3.1), (10, 3.6, 3.8, 1.5, 3.85, 3.0), (-17, 3.6, 3.8, 1.5, 3.85, 3.0), (-25, 2.8, 3.4, 1.6, 3.6, 3.0)], 2.2, 38, lanza=.9, tramo=6, bulbo=1.3)
ZC = 3.0
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 21.4, 4.74, 0, .95), ("B", 0, -23.6, 3.05, 180, .95)], (0, 0, .82), (0, .6, .82), amp=34)
CW, CL, CH, PX = .56, 2.6, .56, .635
BAHIAS = [(16.4, 4), (8.4, 6), (5.5, 7), (2.6, 7), (-.3, 7), (-3.2, 6), (-11.4, 7), (-14.3, 7), (-17.2, 6), (-20.1, 5)]
ZB = ZC + .24
COL = ["c_agua", "c_agro", "c_armas", "c_banco", "c_gris"]
# el dron levanta un contenedor de la bahía 5.5 y lo deja en la 2.6
DR = (0, 5.5, ZB + CH * 7)
ROT = [(1.0, 1.25), (-1.0, 1.25), (1.0, -1.25), (-1.0, -1.25)]


def casco(o):
    N.modelar(o, "casco", "casco2", "casco2", borde="casco")
    N.filete(o, 1, .045, "oro")
    ys = np.linspace(16.6, -23, 15)
    blindaje(o, N, list(ys), 1.12, 1.72, m=("casco2", "jade_o", "casco2"), e=.05, junta=.03)
    for y in np.linspace(14, -21, 10):
        N.placa(o, y, .5, .5, .14, "negro", e=.02)
    sello_banda(o, N, 20.4, 1.4, .82)
    baranda(o, [N.lado(y, 2) * [.985, 1, 1] for y in (17.6, 11, 4, -3, -10, -17, -24.6)], m="acero", h=.28, paso=1.5, r=.014, dos=False)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (23.4, 21, 18.8)], m="acero", h=.28, paso=1.2, r=.014)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -20.4, 1.4, "60", 1.0, m="marca", g=.075)
    o.caja((0, 18.22, 3.9), (6.3, .1, 1.5), "casco2")
    for y, h in BAHIAS:
        o.caja((0, y, ZC + .12), (7.0, CL + .1, .24), "casco2")
        # puentes de trinca entre bahías
        for x in np.linspace(-3.45, 3.45, 6):
            o.caja((x, y + CL / 2 + .15, ZC + 1.15), (.09, .1, 2.3), "acero")
        o.caja((0, y + CL / 2 + .15, ZC + 2.3), (7.1, .22, .06), "acero")
    # isla de proa: angosta y alta, con el puente de borda a borda
    a = Bloque(o, sim([(2.6, 14.4), (3.1, 13.9), (3.1, 11.5), (2.6, 10.9)]), ZC - .02, 8.6, .02, "casco2", "cubierta")
    for i in range(8):
        n = max(1, int(round(a.ancho(i) / 1.3)))
        panelear(a, i, np.linspace(.02, .98, n + 1), (.02, .26, .5, .74, .98), ("casco", "casco", "casco2"), e=.045)
    for i in (3, 7):
        for v in (.38, .62, .86):
            for k in range(6):
                a.placa(i, .12 + .152 * k, v, .34, .24, "luz" if (k * 3 + int(v * 10)) % 4 == 0 else "vidrio", e=.07)
    b = Bloque(o, sim([(3.7, 14.7), (3.95, 14.3), (3.95, 12.6), (3.0, 11.6)]), 8.6, 9.5, -.05, "casco2", "cubierta")
    b.ventanas([7, 0, 1, 2, 4, 5, 6], .55, .4, .34); cornisa(b, .03); b.baranda(range(8), .26)
    diamante(o, 0, 13.0, 9.5, .66, 3.2)
    for s in (1, -1):
        domo(o, s * 2.2, 13.4, 9.5, .3); domo(o, s * 3.3, 13.6, 9.5, .18); antena(o, s * 1.5, 12.0, 9.5, 1.8, "acero", "acero")
        o.caja((s * 3.35, 12.6, 5.6), (.5, 1.9, .6), "grafito"); bote(o, s * 3.55, 12.6, 5.95)
    # isla de popa: máquinas y dos chimeneas
    c = Bloque(o, sim([(2.4, -5.0), (3.0, -5.4), (3.0, -9.2), (2.4, -9.7)]), ZC - .02, 6.6, .03, "casco2", "cubierta")
    for i in range(8):
        n = max(1, int(round(c.ancho(i) / 1.3)))
        panelear(c, i, np.linspace(.02, .98, n + 1), (.02, .5, .98), "casco", e=.045)
    for i in (1, 5):
        c.rejilla(i, .5, .72, 2.6, 1.1, 7)
    c.baranda(range(8), .26); cornisa(c, .03)
    for s in (1, -1):
        e = Bloque(o, planta(.72, -5.9, -8.8, .4) + V([s * 1.5, 0]), 6.6, 9.4, [.1, .03, .03, .0, .03, .03, .1, .14], "jade", "negro")
        for i in range(8):
            e.placa(i, .5, .82, e.ancho(i) * .98, .3, "oro" if i < 0 else "plata", e=.03)
        p, ax, bx, n = e.pared(1 if s < 0 else 5, .5, .42); sello(o, p + n * .01, ax, bx, .6)
        for k in range(3):
            o.cil((s * 1.5, -6.6 - .75 * k, 9.5), .24, .5, "grafito", "z", 10)
    o.tubo([(0, -24.8, ZC), (0, -25.1, ZC + 1.4)], .035, "acero", 5)


def dron_carga(o):
    """Dron de carga de cuatro turbinas carenadas con un contenedor colgado."""
    o.en("dron", "dron")
    o.caja((0, 0, .72), (.9, 2.2, .26), "casco2", b=.08); o.caja((0, 0, .88), (.5, 1.3, .12), "plata", b=.04)
    o.caja((0, 1.12, .72), (.5, .05, .12), "vidrio")
    for x, y in ROT:
        o.tubo([(x * .3, y * .55, .74), (x, y, .74)], .07, "casco", 6)
        o.torno((x, y, .74), [(.5, -.13), (.58, -.08), (.58, .1), (.5, .14), (.46, .0)], "casco", "z", 18, cerrado=True)
        o.caja((x, y, .72), (.96, .05, .05), "grafito"); o.caja((x, y, .66), (.05, .96, .05), "grafito")
    for y in (-1.0, 1.0):
        o.caja((0, y, .58), (.62, .1, .1), "ambar")
    o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), "c_gris")
    for y in (-1, 1):
        o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
    for s in (1, -1):
        o.caja((s * .1, 1.13, .84), (.06, .04, .05), "luz")
    o.en("palas", "palas")
    o.cil((0, 0, 0), .1, .1, "grafito", "z", 8)
    for k in range(5):
        o.mover(mat(rot("z", 72 * k))); o.malla([(.06, -.06, .0), (.45, -.05, .02), (.45, .06, .05), (.06, .07, .04)], [(0, 1, 2, 3), (3, 2, 1, 0)], "acero"); o.volver()


def carga(o):
    for m in COL:
        o.en(f"cont_{m}", "hull")
        o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), m)
        for y in (-1, 1):
            o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
        o.copias[f"cont_{m}"] = []
    g = np.random.default_rng(11)
    for b, (y, alto) in enumerate(BAHIAS):
        for i in range(11):
            borde = abs(i - 5)
            h = alto - (1 if borde == 5 else 0) - int(g.integers(0, 2)) * (borde > 1)
            if y == 16.4 and borde > 3:
                continue
            if i == 5 and y in (5.5, 2.6):                       # el lugar del contenedor que viaja
                h = 7 if y == 5.5 else 6
            for n in range(h):
                if n < h - 1 and 0 < i < 10 and n < alto - 3 and b not in (0, 1, 5, 6, 9):
                    continue                                     # adentro de la pila no se ve
                c = COL[(b * 2 + (i // 2 if (b + n) % 3 else i // 3) + n // 2) % 5] if g.random() < .8 else COL[int(g.integers(0, 5))]
                o.copias[f"cont_{c}"].append((mat(None, ((i - 5) * PX, y, ZB + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); puente(o); carga(o); dron_carga(o); laser(o)
    o.copias["dron"] = [(mat(None, DR), igual)]
    o.copias["palas"] = [(mat(None, (DR[0] + x, DR[1] + y, DR[2] + .76)), suf(str(k))) for k, (x, y) in enumerate(ROT)]
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -25.1, ZC + 1.4)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -25.1, ZC + 1.4)), "dron": ("hull", DR)}
    for k, (x, y) in enumerate(ROT):
        H[f"palas_{k}"] = ("dron", (DR[0] + x, DR[1] + y, DR[2] + .76))
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), banderas=["bandera"], peso=.6)
    e = lambda q, i, j: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (q - i) / (j - i))))
    q = 1 - abs(2 * t - 1)                                        # ida y vuelta
    sube, va, baja = e(q, .08, .36), e(q, .3, .72), e(q, .68, .95)
    if a == "idle":
        p["dron"] = (rot("x", -5 * math.sin(math.pi * va) * (1 if t < .5 else -1)), (0, -2.9 * va, 2.6 * (sube - baja) - CH * baja))
    else:
        p["dron"] = (I3, (0, 0, 0))
    for k in range(4):
        p[f"palas_{k}"] = (rot("z", (1 if k in (0, 3) else -1) * 360 * (10 if a == "idle" else 0) * t), (0, 0, 0))
    return p
