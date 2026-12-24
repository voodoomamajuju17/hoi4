"""Transporte de la NRE, clase Annona: la flota del trigo y de las legiones. Cinco bodegas con tapa en bóveda, como los graneros de Ostia, y un pórtico en arco
que corre por la borda, abre una y baja un tanque."""
from nre_estilo import *

MATS = {**MATS, "goma": dict(c=(30, 29, 31), r=.8, me=0., g=.4, s=.8, ba=0.)}
N = Casco([(26, .05, .8, 1.8, .5, 4.4), (22, 2.1, 2.8, 2.0, 2.4, 4.8), (16.2, 3.6, 4.1, 1.9, 3.8, 4.7), (16.0, 3.6, 4.1, 1.9, 3.9, 3.4), (8, 4.3, 4.6, 1.8, 4.5, 3.2), (-14, 4.3, 4.6, 1.8, 4.5, 3.2), (-25, 3.6, 4.2, 1.9, 4.1, 3.3)], 2.3, 40, lanza=-1.8, tramo=6)
ZC = 3.22
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 22.0, 4.86, 0, .95), ("B", 0, -23.2, 3.32, 180, .95)], (0, 0, .86), (0, 1.1, .86), amp=34)
BY = [13.0, 8.3, 3.6, -1.1, -5.8]
LB, WB, HB, ZB = 4.4, 3.2, 1.75, ZC + 1.15                      # bodega: largo, medio ancho, flecha y arranque de la bóveda
AB = 1                                                          # la que se abre
PY = BY[2]
DY = BY[AB] - PY
ZP = ZC + 4.75                                                  # percha en reposo


def casco(o):
    modelar(o, N)
    ys = [18.0 - 2.35 * k for k in range(17)]
    contrafuertes(o, N, ys, w=.28, e=.12)
    cinturon(o, N, ys, m=("sangre", "casco2"), e=.06)
    espolon(o, N, 1.6, .8)
    aguila_banda(o, N, 20.2, 1.42, .8)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (24.4, 21.6, 19, 16.6)], m="acero", h=.28, paso=1.3, r=.014)
    baranda(o, [N.lado(y, 2) * [.985, 1, 1] for y in (-9.4, -14, -19, -24.6)], m="acero", h=.28, paso=1.5, r=.014)
    ancla(o, N, 18.6)


def bodegas(o):
    o.en("puente", "hull")
    for k, y in enumerate(BY):
        b = Bloque(o, [(WB + .1, y - LB / 2), (WB + .1, y + LB / 2), (-WB - .1, y + LB / 2), (-WB - .1, y - LB / 2)], ZC - .05, ZB, 0., "casco", "hueco")
        for i in (0, 2):
            arqueria(b, i, 0, 1, n=4, e=.07, luz=.66, m="casco", k=3)
            b.placa(i, .5, .93, LB * .98, .14, "oro", e=.12)
        o.caja((0, y + LB / 2 + .15, ZC + .3), (2 * WB, .16, .6), "casco2")
    y = BY[AB]                                                  # lo que se ve adentro cuando se abre
    for x in (-1.9, 1.9):
        o.caja((x, y, ZB + .06), (1.6, LB * .9, .1), "acero")
        o.caja((x, y, ZB + .14), (.1, LB * .8, .06), "ambar")
    # media bóveda: bisagra en el origen, hacia -X hasta el medio
    o.en("hoja", "hoja")
    A = [math.radians(q) for q in (0, 18, 36, 54, 72, 90)]
    P = lambda t, y, d=0.: V([-WB + (WB + d) * math.cos(t), y, (HB + d) * math.sin(t)])
    n = 4
    for j in range(n):
        a, b = LB / 2 - LB / n * j - .02, LB / 2 - LB / n * (j + 1) + .02
        o.loft([[P(t, a) for t in A], [P(t, b) for t in A]], "sangre" if j in (1, 2) else "casco", tapas=False)
    for j in range(n + 1):
        y0 = LB / 2 - LB / n * j
        w = .13 if j in (0, n) else .09
        o.loft([[P(t, y0 + w, .02) for t in A], [P(t, y0 + w, .1) for t in A], [P(t, y0 - w, .1) for t in A], [P(t, y0 - w, .02) for t in A]], "trav" if j in (0, n) else "casco2", tapas=False)
    o.loft([[P(t, -LB / 2, -.12) for t in A], [P(t, LB / 2, -.12) for t in A]], "casco2", tapas=False)
    for s in (1, -1):                                           # tímpano con su luneta
        q = [V([-WB, s * LB / 2, 0]), *[P(t, s * LB / 2) for t in A]]
        o.malla(q, [tuple(range(len(q)))[::-s]], "trav")
        q = [V([-WB, s * (LB / 2 + .03), .3]), *[V([-WB + (WB * .62) * math.cos(t), s * (LB / 2 + .03), .3 + HB * .5 * math.sin(t)]) for t in A]]
        o.malla(q, [tuple(range(len(q)))[::-s]], "hueco")
    for y in (-1.5, 0, 1.5):
        o.caja((.04, y, .02), (.24, .3, .2), "oro", b=.02)
    o.copias["hoja"] = []
    for k, y in enumerate(BY):
        for s, M in ((1, np.eye(4)), (-1, ESX)):
            o.copias["hoja"].append((mat(None, (s * WB, y, ZB)) @ M, (lambda h, s=s: "hoja_D" if s > 0 else "hoja_I") if k == AB else (lambda h: "hull")))


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -23.2, 1.22, "XLII", .9)
    for s in (1, -1):
        o.caja((s * 3.95, 3.6, ZC + .06), (.2, 24.6, .12), "acero")
    o.caja((0, 16.1, 4.0), (7.4, .14, 1.5), "casco2")
    o.caja((0, 23.6, 4.9), (.9, .6, .36), "acero", b=.05); o.cil((0, 23.6, 5.04), .26, 1.2, "grafito", "x", 12)
    # castillo y arco de mando
    arco(o, -11.4, ZC, 4.35, 7.3, 1.7, 2.15, 4.4, wt=3.1, dt=1.1, cae=.24, cab=1.9)
    c = bastion(o, 3.3, -13.6, -21.6, ZC, 3.4, 1.0, .16, cols=4, vs=(.04, .96), portico=1.6, paso=1.6, m=("casco",), acento="sangre")
    c.baranda([1, 2, 3, 4, 5], .26)
    for i in (1, 5):
        for u in (.16, .38, .62, .84):
            c.placa(i, u, .6, .8, .3, "luz" if u in (.38, .84) else "vidrio", e=.09)
    d = bastion(o, 2.3, -15.6, -19.6, ZC + 3.4, 1.3, .7, .1, cols=2)
    for s in (1, -1):
        escape(o, s * 1.1, -17.6, ZC + 4.7, .62, .95, 2.0)
        domo(o, s * 2.5, -14.6, ZC + 3.4, .36, "trav"); antena(o, s * 2.7, -20.8, ZC + 3.4, 2.0, "acero", "oro")
        bote(o, s * 3.75, -23.0, ZC + .6)
    bitas(o, N, (21.0, 17.2, -24.2))
    o.tubo([(0, -24.7, 3.3), (0, -25.1, 4.9)], .035, "oro", 5)
    for x, y, g in ((-1.9, 18.4, 0), (1.9, 18.4, 0), (0, 18.4, 0)):
        o.copias.setdefault("carro", []).append((mat(rot("z", g) * 1.15, (x, y, 4.74)), igual))


def portico(o):
    """Dos arcos sobre ruedas unidos por arriba, con el carro de la percha."""
    o.en("portico", "portico")
    H = 5.75
    C = camino(3.45, 1.9, 4.3, H, 3.3, k=7)
    for q in (-1, 1):
        for t in (1, -1):
            vano(o, (0, q * 2.56, .1), -X * t, Z, C, .17, "trav", "casco2", canto=True)
        for s in (1, -1):
            o.caja((s * 3.92, q * 2.56, .2), (.5, .9, .4), "grafito", b=.05); o.caja((s * 3.95, q * 2.56, 1.0), (.6, .4, .7), "oro", b=.03)
    for s in (1, -1):
        o.caja((s * 3.92, 0, .3), (.3, 4.9, .24), "casco", b=.03)
        o.caja((s * 1.5, 0, H - .1), (.34, 5.0, .5), "casco", b=.04)
        o.caja((s * 2.95, 0, H - .5), (.3, 4.9, .3), "casco", b=.03)
    o.caja((0, 0, H + .3), (3.6, 1.7, .5), "sangre", b=.06); o.caja((0, 0, H + .62), (1.6, 1.0, .2), "casco2", b=.04); o.cil((0, 0, H + .72), .26, 1.4, "grafito", "x", 12)
    o.caja((2.35, 1.3, H - .1), (1.0, 1.0, .8), "trav", b=.05); o.caja((2.35, 1.82, H - .1), (.8, .04, .4), "vidrio")
    for s in (1, -1):
        o.caja((s * 1.6, 0, H + .64), (.12, .12, .24), "ambar")
    o.en("percha", "percha")
    o.caja((0, 0, .1), (1.3, 1.7, .14), "ambar", b=.02); o.caja((0, 0, .26), (.4, .7, .22), "acero", b=.03)
    for x in (-.45, .45):
        for y in (-.6, .6):
            o.tubo([(x, y, .06), (x * .8, y * .9, -.42)], .022, "acero", 4); o.tubo([(x * .4, y * .4, .3), (x * .4, y * .4, 3.5)], .02, "negro", 3)


def construir():
    o = Obra()
    carro(o)
    casco(o); bodegas(o); puente(o); portico(o); ciws(o)
    o.copias["portico"] = [(mat(None, (0, PY, ZC + .06)), igual)]
    o.copias["percha"] = [(mat(None, (0, PY, ZP)), igual)]
    o.copias["carro"].append((mat(np.eye(3) * 1.15, (0, PY, ZP - .8)), lambda h: "percha"))
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .6, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -25.1, 4.9)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -25.1, 4.9)), "portico": ("hull", (0, PY, ZC)), "percha": ("portico", (0, PY, ZP)),
         "hoja_D": ("hull", (WB, BY[AB], ZB)), "hoja_I": ("hull", (-WB, BY[AB], ZB))}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), (), ["bandera"], peso=.6)
    e = lambda q, i, j: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (q - i) / (j - i))))
    q = 1 - abs(2 * t - 1) if a == "idle" else 0.                 # ida y vuelta
    va, abre, baja = e(q, .05, .36), e(q, .34, .62), e(q, .6, .94)
    p["portico"] = (I3, (0, DY * va, 0)); p["percha"] = (I3, (0, 0, -2.65 * baja))
    p["hoja_D"], p["hoja_I"] = (rot("y", 82 * abre), (0, 0, 0)), (rot("y", -82 * abre), (0, 0, 0))
    return p
