"""Transporte de la HSN, clase Puerto Franco: carguero de alta mar con castillo a popa, tridente en la proa y un pórtico que corre sobre la bodega y muda
contenedores."""
from hsn_estilo import *

N = Casco([(25, .05, .8, 2.2, 1.6, 5.6), (21, 1.7, 2.6, 2.1, 3.2, 5.2), (16.4, 3.0, 3.5, 1.9, 3.9, 5.0), (16.2, 3.0, 3.5, 1.9, 3.9, 3.3), (9, 3.7, 4.0, 1.8, 4.15, 3.1), (-14, 3.7, 4.0, 1.8, 4.15, 3.1), (-24, 3.0, 3.6, 1.9, 3.9, 3.2)], 2.3, 40, lanza=2.2, tramo=8, bulbo=1.4)
ZC = 3.12
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 22.0, 5.36, 0, .95), ("B", 0, -22.4, 3.2, 180, .95)], (0, 0, .86), (0, 1.1, .86), amp=34)
CP = .66
BAHIAS = [(12.6, 4), (9.7, 5), (6.8, 5), (3.9, 4), (1.0, 5), (-1.9, 3), (-4.8, 5), (-7.7, 5), (-10.6, 4)]
ZB = ZC + .3
ZV = ZB + CH * 5 + 1.75                                         # viga del pórtico
PY = 3.9                                                        # reposo del pórtico, sobre la bahía baja
TX = 2 * CP
LLEVA = (TX, PY, ZB + CH * 4)                                   # el contenedor que viaja: de la bahía 3.9 a la -1.9
DY = -5.8


def casco(o):
    modelar(o, N, (24, 16.4))
    blindaje(o, N, list(np.linspace(15.4, -22.6, 15)), 1.12, 1.8, m=("casco", "casco", "jade_o"), e=.05, junta=.03)
    flejes(o, N, [18.8, 10, -2.3, -14.6], w=.2, e=.08)
    emblema_banda(o, N, 20.2, 1.46, .8)
    defensas(o, N, [12, 4, -6, -17], r=.18)
    baranda(o, [N.lado(y, 2) * [.985, 1, 1] for y in (15.8, 9, 2, -5, -12)], m="acero", h=.28, paso=1.6, r=.014, dos=False)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (24, 21.6, 19.2, 16.8)], m="acero", h=.28, paso=1.3, r=.014)
    ancla(o, N, 18.0)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -19.6, 1.42, "77", 1.0, m="marca", g=.075)
    o.caja((0, 16.26, 4.15), (7.2, .12, 1.7), "casco2")
    tridente(o, 17.8, 5.0, 2.0, 4.0, alto=1.25, r=.18)
    o.caja((0, 20.0, 5.4), (1.1, .7, .4), "acero", b=.06); o.cil((0, 20.0, 5.55), .32, 1.5, "grafito", "x", 12)
    # bodega, guías y rieles del pórtico
    o.caja((0, 1.0, ZC + .15), (7.1, 26.4, .3), "casco2", b=.03)
    for s in (1, -1):
        o.caja((s * 3.88, 1.0, ZC + .06), (.2, 27.0, .12), "acero")
        for y, _ in BAHIAS:
            o.caja((s * 3.52, y + 1.45, ZC + 1.2), (.12, .14, 2.4), "ocre")
    for y, _ in BAHIAS[1:]:
        o.caja((0, y + 1.45, ZC + 2.42), (7.1, .16, .06), "acero")
    # castillo de popa
    a = torreon(o, 3.3, -12.6, -20.4, ZC, 2.6, .03, "crema", cols=4, r=.9, vs=(.03, .5, .97), fleje=False)
    for i in (2, 4):
        for v in (.28, .74):
            for u in (.125, .375, .625, .875):
                a.placa(i, u, v, .4, .3, "luz" if (int(u * 8) + int(v * 10)) % 3 == 0 else "vidrio", e=.06)
    b = torreon(o, 2.9, -12.8, -18.4, ZC + 2.6, 2.4, .03, "crema", cols=3, r=.8, vs=(.03, .5, .97), fleje=False)
    for i in (0, 5, 1, 2, 4):
        for v in (.28, .74):
            b.placa(i, .5, v, min(1.2, b.ancho(i) * .5), .3, "vidrio", e=.06)
    a.baranda([1, 2, 3, 4, 5], .26); b.baranda([1, 2, 3, 4, 5], .26)
    puente_mando(o, 3.0, -12.4, -16.0, ZC + 5.0, 1.0, alas=1.1, r=.9)
    torreon(o, 1.5, -13.4, -15.6, ZC + 6.0, .5, .1, "crema", cols=1, r=.5, fleje=False)
    palo(o, 0, -14.4, ZC + 6.5, 2.6, .07, ((.55, .9), (.78, .6)))
    radar(o, "puente", "radar", (0, -13.7, ZC + 6.6), 1.4, .34)
    o.en("puente", "hull")
    for s in (1, -1):
        chimenea(o, s * 1.35, -17.2, ZC + 5.0, .62, .9, 2.5); domo(o, s * 2.3, -13.4, ZC + 6.0, .3, "crema"); antena(o, s * 1.9, -15.4, ZC + 6.0, 1.7, "acero", "oro")
        bote(o, s * 3.75, -17.6, ZC + 1.6); o.caja((s * 3.5, -17.6, ZC + 1.35), (.6, 1.4, .1), "acero")
    bitas(o, N, (22.6, 17.4, -21.6))
    o.tubo([(0, -23.8, 3.2), (0, -24.2, 4.8)], .035, "oro", 5)


def portico(o):
    """Grúa pórtico: cuatro patas sobre rieles, dos vigas, carro y percha."""
    o.en("portico", "portico")
    zp = ZV - ZC - .1
    for s in (1, -1):
        for q in (-1.5, 1.5):
            o.caja((s * 3.88, q, zp / 2 + .2), (.26, .3, zp - .3), "ocre", b=.03); o.caja((s * 3.88, q, .2), (.34, .8, .28), "grafito", b=.04)
        o.caja((s * 3.88, 0, .5), (.24, 3.3, .26), "ocre", b=.03); o.caja((s * 3.88, 0, zp), (.3, 3.5, .34), "ocre", b=.03)
        o.tubo([(s * 3.88, -1.45, .6), (s * 3.88, 1.45, zp - .2)], .05, "ocre", 5)
    for q in (-.75, .75):
        o.caja((0, q, zp + .3), (9.4, .26, .42), "ocre", b=.03)
        for k in range(6):
            o.caja((-3.9 + 1.56 * k, q + math.copysign(.14, q), zp + .3), (.4, .02, .3), "negro")
    for s in (1, -1):
        o.caja((s * 4.6, 0, zp + .3), (.24, 1.7, .4), "ocre", b=.03)
    o.caja((-2.9, -1.35, zp + .1), (1.0, .9, .8), "crema", b=.05); o.caja((-2.9, -.88, zp + .1), (.8, .04, .4), "vidrio")
    o.en("percha", "percha")
    o.caja((0, 0, .12), (CW * .9, CL * .8, .12), "ocre", b=.02)
    for q in (-.9, .9):
        o.caja((0, q, .1), (CW, .14, .16), "grafito")
    o.caja((0, 0, .26), (.3, .6, .2), "acero", b=.03)
    o.caja((0, 0, -CH / 2), (CW * .95, CL * .985, CH * .96), "c_ocre")
    for y in (-1, 1):
        o.caja((0, y * CL * .485, -CH / 2), (CW * .97, .05, CH * .98), "acero")
    # cables: se estiran con la percha escondidos dentro del carro
    for x in (-.12, .12):
        for y in (-.24, .24):
            o.tubo([(x, y, .3), (x, y, 2.3)], .016, "negro", 3)
    o.en("carro", "portico")
    o.caja((TX, 0, zp + .75), (.9, 1.9, .5), "crema", b=.05); o.caja((TX, 0, zp + 1.05), (.6, 1.2, .2), "casco2", b=.04); o.cil((TX, 0, zp + 1.15), .2, .8, "grafito", "y", 10)


def carga(o):
    for m in COLS:
        contenedor(o, m)
    g = np.random.default_rng(21)
    for b, (y, alto) in enumerate(BAHIAS):
        for i in range(-5, 6):
            h = alto - (int(g.integers(0, 2)) if abs(i) > 2 or b % 3 == 0 else 0)
            if (y, i) in ((3.9, 2), (-1.9, 2)):
                h = 4 if y == 3.9 else 3
            for n in range(h):
                if n < h - 2 and abs(i) < 5:
                    continue                                     # adentro de la pila no se ve
                o.copias[f"cont_{COLS[(b * 2 + (i + 5) // 2 + n // 2) % 5 if g.random() < .7 else int(g.integers(0, 5))]}"].append((mat(None, (i * CP, y, ZB + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); puente(o); carga(o); portico(o); ciws(o)
    for j in ("portico", "carro"):
        o.copias[j] = [(mat(None, (0, PY, ZC + .1)), igual)]
    o.copias["percha"] = [(mat(None, (LLEVA[0], PY, LLEVA[2] + CH)), igual)]
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .6, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -24.2, 4.8)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -24.2, 4.8)), "radar": ("hull", (0, -13.7, ZC + 6.6)), "portico": ("hull", (0, PY, ZC)), "percha": ("portico", (LLEVA[0], PY, LLEVA[2] + CH))}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.6)
    e = lambda q, i, j: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (q - i) / (j - i))))
    q = 1 - abs(2 * t - 1) if a == "idle" else 0.                 # ida y vuelta
    sube, va, baja = e(q, .06, .3), e(q, .28, .72), e(q, .7, .94)
    p["portico"] = (I3, (0, DY * va, 0)); p["percha"] = (I3, (0, 0, 1.0 * (sube - baja) - CH * baja))
    return p
