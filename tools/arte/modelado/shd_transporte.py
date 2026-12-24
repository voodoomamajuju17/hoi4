"""Transporte del SHD, clase Gran Canal: portacontenedores de escolta con el puente a proa y defensa propia."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

MATS = {**MATS, "c_rojo": dict(c=(122, 44, 36), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_azul": dict(c=(48, 74, 96), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35),
        "c_gris": dict(c=(138, 142, 138), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_jade": dict(c=(44, 94, 78), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_ocre": dict(c=(158, 108, 52), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35)}
N = Casco([(25, .05, .5, 1.5, 1.4, 3.9), (22, 1.5, 2.2, 1.5, 2.7, 3.9), (17.1, 2.9, 3.4, 1.5, 3.6, 3.9), (16.9, 2.9, 3.4, 1.5, 3.6, 2.7), (8, 3.5, 3.8, 1.5, 3.8, 2.6), (-15, 3.5, 3.8, 1.5, 3.8, 2.6), (-25, 2.6, 3.4, 1.5, 3.7, 2.6)], 2.0, 36, lanza=1.2, tramo=6, bulbo=1.2)
ZC = 2.6
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 22.0, 3.95, 0, .8), ("B", 0, -23.6, 2.7, 180, .8)], (0, 0, .86), (0, 1.1, .86), amp=34)
CW, CL, CH = .52, 2.5, .54
COL = ["c_jade", "c_gris", "c_rojo", "c_azul", "c_ocre", "c_gris", "c_jade"]


def casco(o):
    N.modelar(o, "casco", "casco2", "jade_o", cub="cubierta", borde="casco")
    N.filete(o, 1, .04, "acero")
    for y in np.linspace(14, -22, 19):
        p, n, a, b = N.marco(y, 1.55); placa(o, p + n * .06, a, b, .1, .8, "casco2", e=.12)
    for y in np.linspace(12, -20, 8):
        N.placa(o, y, .5, .5, .14, "negro", e=.02)
    N.placa(o, 20.6, 1.4, .8, .6, "negro", e=.03)
    # pasillo lateral
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (16.4, 8, 0, -8, -16, -24.4)], m="acero", h=.26, paso=1.2, r=.014)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (23.6, 21.5, 19.4, 17.4)], m="acero", h=.22, paso=1.1, r=.014, dos=False)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -21.0, 1.2, "880", .7)
    # puente a proa: aerodinámico, con alerones a toda la manga
    a = Bloque(o, sim([(1.2, 19.6), (2.7, 18.0), (3.0, 15.8), (3.0, 13.6), (2.8, 13.2)]), 2.7, 5.6, .06, "casco", "cubierta")
    for i in a.par(2):
        for v in (.52, .68, .84):
            for k in range(5):
                a.placa(i, .14 + .18 * k, v, .2, .1, "luz" if (k * 3 + int(v * 10)) % 4 else "vidrio", e=.02)
        a.placa(i, .5, .24, 1.6, .7, "jade", e=.03)
    for i in (0, 1, a.n - 3, a.n - 2):
        for v in (.6, .78):
            for k in range(4):
                a.placa(i, .2 + .2 * k, v, .2, .1, "luz" if k % 3 else "vidrio", e=.02)
    b = Bloque(o, sim([(1.2, 19.0), (2.6, 17.6), (3.9, 16.6), (3.9, 15.6), (2.4, 14.6)]), 5.6, 6.3, -.05, "casco", "jade_o")
    b.ventanas([0, 1, 2, b.n - 4, b.n - 3, b.n - 2, b.n - 1], .56, .34); b.baranda([1, 2, 3, b.n - 5, b.n - 4, b.n - 3], .2)
    zt, _ = mastil(o, (0, 16.2, 6.3), .7, 2.3)
    palo(o, 0, 16.2, zt, 1.2, .04)
    for s in (1, -1):
        domo(o, s * 1.5, 15.4, 6.3, .3); antena(o, s * 1.9, 16.6, 6.3, 1.2, "acero", "acero"); bote(o, s * 3.3, 14.2, 3.9)
        o.caja((s * 3.15, 14.2, 3.66), (.3, 1.2, .08), "acero")
    # chimeneas a popa
    e = Bloque(o, sim([(1.6, -20.0), (2.0, -20.4), (2.0, -21.9), (1.6, -22.3)]), 2.6, 5.4, .06, "casco", "grafito")
    for i in e.par(1):
        e.rejilla(i, .5, .66, 1.0, .9, 6); e.placa(i, .5, .25, 1.1, .8, "jade", e=.03)
    for s in (1, -1):
        for y in (-20.8, -21.6):
            o.cil((s * .8, y, 5.55), .26, .5, "grafito", "z", 12, hueco=.19); o.cil((s * .8, y, 5.6), .18, .1, "negro", "z", 10)
    o.caja((0, -20.0, 4.9), (2.2, .06, .5), "rojo")
    # guías de celda entre bahías
    for y in BAHIAS:
        o.caja((0, y + CL / 2 + .22, 3.0), (7.0, .16, .8), "casco2")
        for x in np.linspace(-3.4, 3.4, 5):
            o.caja((x, y + CL / 2 + .22, 3.9), (.1, .14, 2.4), "acero")
    # grúa pórtico corrediza sobre las bandas
    y = -7.1
    for s in (1, -1):
        for d in (-.5, .5):
            o.caja((s * 3.62, y + d, 4.9), (.18, .2, 4.4), "ambar")
        o.caja((s * 3.62, y, 2.8), (.3, 1.7, .3), "grafito"); o.caja((s * 3.62, y, 6.0), (.12, 1.0, .12), "ambar")
    for d in (-.5, .5):
        o.caja((0, y + d, 7.2), (7.8, .22, .4), "ambar")
    o.caja((1.3, y, 7.3), (1.0, 1.3, .4), "grafito", b=.05); o.caja((1.3, y, 6.7), (.6, .5, .4), "casco", b=.04); o.caja((1.3, y + .27, 6.7), (.4, .02, .2), "vidrio")
    for a_ in (-.2, .2):
        o.tubo([(1.3 + a_, y, 7.1), (1.3 + a_, y, 6.1)], .02, "negro", 4)
    o.tubo([(0, -24.6, 2.6), (0, -25.0, 3.6)], .03, "acero", 5)


BAHIAS = [10.6 - 2.95 * k for k in range(10)]


def carga(o):
    for k, m in enumerate(dict.fromkeys(COL)):
        o.en(f"cont_{m}", "hull")
        o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), m)
        for y in (-1, 1):
            o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
        o.copias[f"cont_{m}"] = []
    rng = np.random.default_rng(2100)
    for b, y in enumerate(BAHIAS):
        base = 4 if b not in (0, 9) else 3
        for i in range(12):
            x = (i - 5.5) * .565
            h = max(1, base + (1 if 2 < i < 9 and b % 3 else 0) - int(rng.integers(0, 2)))
            if b == 6:
                h = min(h, 2)
            for n in range(h):
                m = COL[int(rng.integers(0, len(COL)))]
                o.copias[f"cont_{m}"].append((mat(None, (x, y, 2.72 + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); puente(o); carga(o); ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -25.0, 3.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -25.0, 3.6))}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, BAT.torres(), banderas=["bandera"], peso=.6)[0]
