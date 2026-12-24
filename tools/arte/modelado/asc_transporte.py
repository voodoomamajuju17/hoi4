"""Transporte de la ASC, clase Cuota: carguero autónomo sin puente, con dos grúas de celosía propias."""
from asc_estilo import *

MATS = {**MATS, "c_hueso": dict(c=(158, 155, 145), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_rojo": dict(c=(124, 26, 28), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35),
        "c_graf": dict(c=(70, 74, 78), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_gris": dict(c=(116, 119, 120), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35)}
N = Casco([(24.5, .05, .3, 1.5, .9, 4.4), (21, 1.4, 1.9, 1.5, 2.7, 4.35), (17.1, 2.6, 3.0, 1.5, 3.5, 4.3), (16.9, 2.6, 3.0, 1.5, 3.5, 2.7), (9, 3.5, 3.75, 1.5, 3.8, 2.6), (-15, 3.5, 3.75, 1.5, 3.8, 2.6), (-24.5, 2.7, 3.4, 1.5, 3.7, 2.6)], 2.0, 36, lanza=-.9, tramo=5, bulbo=1.0)
ZC = 2.6
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 20.6, 5.0, 0, .8), ("B", 0, -22.9, 4.35, 180, .8)], (0, 0, .86), (0, 1.1, .86), amp=34)
CW, CL, CH = .52, 2.5, .54
COL = ["c_hueso", "c_rojo", "c_graf", "c_hueso", "c_gris", "c_graf"]
GRUAS = {"A": (0, 5.75, 6.7), "B": (0, -9.0, 6.7)}
# bahías de carga: tres delante de la grúa A, cuatro entre grúas, dos detrás
BAHIAS = [14.6, 11.75, 8.9, 2.6, -.25, -3.1, -5.95, -12.1, -14.95]


def casco(o):
    N.modelar(o, "casco", "jade_o", "casco", borde="casco2")
    N.filete(o, 1, .04, "casco2")
    franja(o, N, 14.4, 2.0, .8); franja(o, N, 12.5, .5, .8)
    for y in np.linspace(10.6, -22, 17):
        p, n, a, b = N.marco(y, 1.5); placa(o, p + n * .05, a, b, .1, .95, "casco2", e=.1)
    for y in np.linspace(12, -20, 8):
        N.placa(o, y, .5, .5, .14, "negro", e=.02)
    N.placa(o, 20.2, 1.5, .8, .6, "negro", e=.03)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (16.2, 9, 1, -7, -15, -24)], m="acero", h=.26, paso=1.3, r=.014, dos=False)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -20.4, 1.5, "490", .9, m="marca")
    # caparazón de proa: rompeolas cerrado con la torre de sensores, nadie adentro
    a = Bloque(o, sim([(1.0, 22.4), (2.2, 20.6), (3.1, 18.4), (3.1, 16.9)]), 4.2, 5.0, [.5, .4, .1, 0., .1, .4, .5, .6], "casco2", "cubierta")
    for i in range(a.n):
        if i != 3:
            panelear(a, i, np.linspace(.02, .98, max(2, int(round(a.ancho(i) / 1.4)) + 1)), (.04, .96), "casco", e=.05)
    b = Bloque(o, sim([(1.0, 19.6), (1.7, 18.6), (1.7, 17.0)]), 5.0, 5.7, .15, "casco2", "cubierta")
    for i in range(b.n):
        panelear(b, i, (.03, .97), (.04, .96), "casco", e=.05)
    t = torre_ojo(o, (0, 18.0, 5.7), .62, 2.9, largo=1.6, remate=0)
    palo(o, t[0], t[1], t[2], 1.4, .04, ((.45, .9), (.7, .55)))
    for s in (1, -1):
        domo(o, s * 1.35, 17.4, 5.7, .22); antena(o, s * 2.5, 17.6, 5.0, 1.3, "acero", "acero")
    # popa: sala de máquinas cerrada, chimeneas flacas, radiadores
    e = Bloque(o, sim([(2.2, -17.0), (2.9, -17.6), (2.9, -21.6), (2.4, -23.9)]), ZC, 4.35, .08, "casco2", "cubierta")
    for i in range(e.n):
        k = max(1, int(round(e.ancho(i) / 1.5)))
        panelear(e, i, np.linspace(.02, .98, k + 1), (.03, .97), "casco", e=.05, salto=(1,) if i in (1, 5) else ())
    for i in e.par(1):
        e.rejilla(i, .5, .5, 1.1, 1.3, 8, "acero")
    e.baranda(range(e.n), .22)
    for x in (-1.5, -.5, .5, 1.5):
        chimenea(o, x, -18.4, 4.35, 2.9, .27)
    radiador(o, 1.6, -20.4, 4.35, 1.4, 2.2, .5, 9); radiador(o, -1.6, -20.4, 4.35, 1.4, 2.2, .5, 9)
    # guías de celda
    for y in BAHIAS:
        for d in (-1, 1):
            o.caja((0, y + d * (CL / 2 + .1), 3.0), (7.0, .12, .8), "casco2")
        for x in np.linspace(-3.4, 3.4, 4):
            o.caja((x, y + CL / 2 + .1, 3.9), (.1, .12, 2.4), "acero")
    # pedestales de las grúas
    for x, y, z in GRUAS.values():
        c = Bloque(o, [(x + q * 1.0, y + r * 1.0) for q, r in ((-1, -1), (1, -1), (1, 1), (-1, 1))], ZC, 3.5, .1, "casco2", "cubierta")
        d = Bloque(o, [(x + .62 * math.cos(math.radians(22.5 + 45 * k)), y + .62 * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)], 3.5, z, .02, "casco", "grafito")
        o.cil((x, y, z - .5), .72, .2, "jade", "z", 12)
    o.tubo([(0, -24.1, 2.6), (0, -24.4, 5.4)], .03, "acero", 5)


def grua(o):
    """Grúa giratoria con pluma de celosía hacia +Y; origen en la corona de giro."""
    o.en("grua", "grua")
    o.cil((0, 0, .08), .78, .2, "grafito", "z", 14)
    o.caja((0, -.1, .75), (1.15, 1.5, 1.1), "casco", b=.1); o.caja((0, -1.05, .62), (1.0, .6, .8), "grafito", b=.06)
    o.caja((.35, .68, .95), (.36, .08, .3), "antena"); o.caja((.35, .73, .95), (.12, .04, .12), "ojo")
    a, b = V([0, .6, .5]), V([0, 7.4, 3.2])
    celosia(o, a, b, .5, n=10, w2=.22)
    celosia(o, (0, -.3, 1.3), (0, -.7, 3.4), .4, n=3, w2=.2)
    for s in (-.1, .1):
        o.tubo([(s, -.7, 3.4), (s, 7.3, 3.25)], .018, "negro", 3); o.tubo([(s, -.7, 3.4), (s, -1.2, 1.0)], .018, "negro", 3)
        o.tubo([(s, 7.4, 3.1), (s, 7.4, 1.0)], .018, "negro", 3)
    o.caja((0, 7.4, 3.2), (.34, .3, .3), "grafito"); o.caja((0, 7.4, .9), (.56, 1.6, .12), "jade", b=.02)


def carga(o):
    for m in dict.fromkeys(COL):
        o.en(f"cont_{m}", "hull")
        o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), m)
        for y in (-1, 1):
            o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
        o.copias[f"cont_{m}"] = []
    rng = np.random.default_rng(41)
    for b, y in enumerate(BAHIAS):
        base = [3, 4, 4, 4, 5, 5, 4, 4, 3][b]
        for i in range(12):
            x = (i - 5.5) * .565
            h = max(1, base - int(rng.integers(0, 2)) - (1 if i in (0, 11) else 0))
            for n in range(h):
                # la planificación manda: colores en tandas parejas, no al azar
                m = COL[(b * 2 + i // 3 + (n // 2)) % len(COL)]
                o.copias[f"cont_{m}"].append((mat(None, (x, y, 2.72 + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); puente(o); carga(o); grua(o); ciws(o)
    o.copias["grua"] = [(mat(rot("z", G0[k]), p), suf(k)) for k, p in GRUAS.items()]
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -24.4, 5.4)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


G0 = {"A": 160., "B": 20.}
ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -24.4, 5.4)), **{f"grua_{k}": ("hull", p) for k, p in GRUAS.items()}}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), banderas=["bandera"], peso=.6)
    if a == "idle":
        # en reposo las grúas acomodan carga: van, esperan y vuelven
        u = math.sin(w)
        g = math.copysign(min(1, abs(u) * 1.5) ** 1.0, u)
        g = math.sin(g * math.pi / 2)
        p["grua_A"], p["grua_B"] = (rot("z", 26 * g), (0, 0, 0)), (rot("z", -22 * g), (0, 0, 0))
    return p
