"""Portaaviones del SHD: el Lomo del Dragón. La pista corre sobre el dragón entero; pagoda de mando y drones en vuelo."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Nave([(33, .3, 2.0, 7.2), (28, 3.0, 5.4, 7.2), (20, 5.6, 7.2, 7.2), (0, 6.4, 7.8, 7.2), (-20, 6.2, 7.8, 7.2), (-28, 5.4, 7.4, 7.2), (-33, 4.2, 6.8, 7.2)], 3.0, 30, suaves=1)
ZP = 7.9
PISTA = [(-3.2, 35.5), (3.2, 35.5), (6.6, 30), (8.4, 20), (8.4, 14), (11.6, 10), (11.6, -16), (8.6, -21), (8.4, -34), (-8.4, -34), (-8.4, -24), (-12.6, -16), (-12.6, 8), (-8.4, 16), (-8.4, 22), (-6.0, 30)]
BAT = Bateria("chica", "chica", "chica_canon", [("A", 9.0, 22.6, 6.5, -50, .8), ("B", -9.0, 22.6, 6.5, 50, .8), ("C", 9.4, -26.4, 6.5, -130, .8), ("D", -9.4, -27.4, 6.5, 130, .8)], (0, 1, .54), (0, 3.6, .54), amp=20)
AV = [(6.6, 13.6 - 0, 200), (-10.4, 4.6, 230), (-10.4, .6, 230), (-10.4, -3.4, 230), (-10.4, -7.4, 230), (-10.4, -11.4, 230), (6.4, -23.4, 160), (6.4, -28.2, 160), (2.4, -30.4, 180), (6.2, 22.6, 180)]
VUELO = {"1": (0., 0.), "2": (math.pi, 0.)}
CV, RV = (0, -2, 21.0), (13., 24.)
FL = {"1": (8.6, -9.4, 22.6)}


def casco(o):
    N.modelar(o, "casco", [(0, .1, "oro"), (.1, .4, "jade2"), (.4, 1, "jade")], cub="cubierta2")
    N.placas(o, 27, -31, 18, .12, .38, "jade2", e=.16); N.liston(o, .4, .12, "oro")
    # escamas grandes en el costado
    for f, u in enumerate((.86, .68, .5)):
        for k in range(26):
            y = 27 - (k + .5 * (f % 2)) * 2.2
            if -15 < y < 9 and f == 0:
                continue
            p, n, a = N.marco(y, u)
            b = np.cross(n, a)
            v = [p + a * 1.05 + n * .02, p + b * .75 + n * .08, p - a * 1.35 + n * .3, p - b * .75 + n * .08, p + n * .3]
            o.malla(v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], ("teja", "jade2", "teja")[f])
    # portones de hangar con marco de laca
    for y in (4, -4, -12):
        x = N.lado(y, .72)[0] + .5
        o.caja((x - .3, y, 5.0), (1.0, 5.6, 3.6), "laca", b=.08); o.caja((x + .22, y, 4.8), (.1, 4.6, 2.8), "ambarluz")
        for k in range(4):
            o.caja((x + .3, y - 1.8 + 1.2 * k, 4.8), (.1, .16, 2.8), "grafito")
        o.caja((x + .1, y, 6.9), (1.2, 6.4, .3), "oro", b=.06)
        o.caja((x + .9, y, 3.2), (2.2, 5.0, .2), "acero", b=.04)
    for y0, y1, x0, x1 in ((9, -16, 7.6, 11.4),):
        for y in np.linspace(y0, y1, 9):
            o.tubo([(N.lado(y, .86)[0], y, 6.2), (x1, y, 7.4)], .16, "laca", 5)
    farol(o, (6.2, -34.3, 6.4), .6)
    placa(o, (3.2, -33.05, 4.6), X, Z, 5.4, 2.4, "laca", e=.2, corte=.25)
    for k in range(3):
        o.tubo([(.4 + 5.4 * u, -33.3, 3.9 + k * .65 + .18 * math.sin(u * 12.6)) for u in np.linspace(0, 1, 13)], .08, "oro", 4)


def pista(o):
    o.en("pista", "hull")
    P = V([(x, y, ZP) for x, y in PISTA], dtype=float)
    k = len(P)
    c = V([0, 0, 0])
    B = P * [.97, .995, 0] + [0, 0, ZP - 1.0]
    o.malla([*P, *B], [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))], "cubierta2")
    o.malla([*P, *B], [(k + i, k + (i + 1) % k, (i + 1) % k, i) for i in range(k)], "laca")
    o.tubo([*(P + [0, 0, .02]), P[0] + [0, 0, .02]], .17, "oro", 5)
    z = ZP + .04
    def raya(a, b, w, m):
        a, b = V([*a, z], dtype=float), V([*b, z], dtype=float)
        d = (b - a) / np.linalg.norm(b - a); l = V([d[1], -d[0], 0]) * w / 2
        o.malla([a - l, b - l, b + l, a + l], [(0, 3, 2, 1)], m)
    A, Bq = V([5.6, -31.5]), V([-9.6, 11.5])           # pista en ángulo
    d = (Bq - A) / np.linalg.norm(Bq - A); l = V([d[1], -d[0]])
    for s in (1, -1):
        raya(A + l * 2.6 * s, Bq + l * 2.6 * s, .22, "hueso")
    for i in range(9):
        q = A + d * (3 + 4.7 * i); raya(q, q + d * 2.4, .28, "oro")
    for s in (2.4, -3.4):                              # catapultas
        raya((s, 8), (s * .7, 34), .5, "grafito"); raya((s, 8), (s * .7, 34), .16, "cian")
    for i in range(5):
        raya((-2.6 + 1.3 * i, -33.2), (-2.6 + 1.3 * i, -31.4), .6, "hueso")
    # el sello del Directorio en el centro de la pista
    cx, cy, R = -1.4, 17.2, 3.4
    for r, m, dz in ((R, "oro", .05), (R * .9, "laca", .06)):
        o.malla([(cx + r * math.cos(2 * math.pi * i / 32), cy + r * math.sin(2 * math.pi * i / 32), ZP + dz) for i in range(32)], [tuple(range(32))], m)
    for j, dy in enumerate((-.4, 0, .4)):
        an = R * (.78 if j == 1 else .6)
        o.tubo([(cx + an * t, cy + R * dy + .32 * math.sin(t * 6.3), ZP + .08) for t in np.linspace(-1, 1, 13)], .16, "oro", 4)
    for x, y in ((9.2, 6.4), (9.2, -18.2 + 4), (-10.0, 8.2 - 1)):
        o.caja((x, y, ZP + .03), (3.6, 4.4, .05), "acero", b=.02)
    for s in (1, -1):
        for y in np.linspace(-32, 28, 11):
            x = [p for p in PISTA]
            o.caja((s * 5.9 if y > 27 else s * 8.1, y, ZP + .08), (.18, .5, .1), "cian")


def isla(o):
    o.en("isla", "hull")
    x = 8.8
    o.caja((x, -3.6, ZP + 1.0), (4.6, 13.6, 2.0), "hueso", b=.18, afina=(.94, .96)); o.caja((x, -3.6, ZP + 2.08), (4.7, 13.6, .22), "oro", b=.05)
    for y in np.linspace(-9, 1.8, 7):
        for s in (1, -1):
            o.caja((x + s * 2.27, y, ZP + .9), (.12, 1.1, 1.1), "oro", b=.03); o.caja((x + s * 2.34, y, ZP + .86), (.08, .8, .8), "cian")
    z = ZP + 2.15
    pagoda(o, (x, -1.0, z), [(4.0, 5.6, 1.6, 1.0), (3.2, 4.4, 1.4, .95), (2.5, 3.2, 1.3, .9), (1.8, 2.2, 1.1, 1.0)], .95, aguja=2.2)
    pagoda(o, (x, -7.8, z), [(3.2, 3.0, 1.4, 1.1)], .75, aguja=0)
    domo(o, (x, -5.0, z + 1.6), .95); o.cil((x, -5.0, z + .4), .6, .9, "acero", "z", 12)
    o.tubo([(x - .2, -9.4, z), (x - .2, -9.4, 23.0)], .16, "acero", 7)
    for zz in (15, 17.5, 20):
        o.caja((x - .2, -9.4, zz), (.12, 2.4, .12), "oro")
    for y in (3.4, -10.4):
        for s in (1, -1):
            farol(o, (x + s * 1.9, y, z + .5), .32)
    radar(o, "isla", "radar", (x, -4.0 - 3.8, z + 2.6), 2.8, 1.0)
    o.en("isla", "hull")
    # cola: remate de popa
    cuerno(o, [(0, -33.0, 5.2), (0, -36.6, 6.2), (0, -38.4, 8.6), (0, -37.6, 11.2), (0, -38.6, 13.0)], .8, .14, "jade", 8)
    for a, b, c in (((0, -37.8, 10.4), (0, -41.2, 12.4), (0, -38.0, 12.0)), ((0, -38.0, 11.4), (0, -39.4, 15.4), (0, -38.0, 13.0)), ((0, -37.6, 10.8), (0, -35.6, 14.2), (0, -38.0, 12.6)), ((0, -38.3, 7.8), (0, -40.8, 9.6), (0, -38.2, 9.8))):
        aleta(o, [a, b, c], "oro")


def avion(o, juego, hueso, vuelo=False):
    o.en(juego, hueso)
    L = [[(0, 2.2, .5), (.02, 2.2, .52), (0, 2.2, .55)], [(0, 1.0, .3), (.34, 1.0, .52), (0, 1.0, .85)], [(0, -.8, .3), (.45, -.8, .52), (0, -.8, .8)], [(0, -1.8, .4), (.3, -1.8, .55), (0, -1.8, .72)]]
    k = len(o.partes)
    o.loft(L, "hueso")
    o.malla([(.2, .9, .54), (2.3, -1.3, .6), (2.3, -1.8, .6), (.25, -1.5, .54), (.2, .9, .44), (2.3, -1.3, .56), (2.3, -1.8, .56), (.25, -1.5, .44)], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 7, 6, 2)], "jade")
    o.malla([(1.2, -.5, .62), (1.7, -1.0, .63), (1.7, -1.68, .63), (1.2, -1.62, .62)], [(0, 3, 2, 1)], "laca")
    aleta(o, [(.35, -1.0, .7), (.35, -1.9, .7), (.75, -2.1, 1.35), (.7, -1.7, 1.35)], "jade2", .03)
    o.caja((.14, .8, .82), (.2, .8, .14), "vidrio", b=.03)
    espejar(o, k)
    o.cil((0, -1.86, .55), .2, .1, "cian", "y", 10)
    if not vuelo:
        for x, y in ((0, 1.3), (.5, -.8), (-.5, -.8)):
            o.caja((x, y, .2), (.1, .16, .4), "grafito")


def construir():
    o = Obra()
    casco(o); pista(o); isla(o)
    o.en("dragon", "hull"); cabeza_dragon(o, cuello_=False)
    avion(o, "avion", "hull"); avion(o, "dron", "dron", True)
    torreta(o, m1="jade", m2="hueso", aro="oro", dos=True, L=2.4, r=.09)
    o.en("balcon", "hull"); o.cil((0, 0, -.35), 1.35, .5, "hueso", "z", 16, b=.08); o.torno((0, 0, -.6), [(.5, -1.6), (1.3, 0)], "jade2", "z", 14, tapas=False); o.caja((-1.6, 0, -.5), (3.0, 1.4, .4), "acero", b=.05)
    o.copias["balcon"] = [(mat(None if x > 0 else rot("z", 180), (x, y, z)), igual) for _, x, y, z, *_ in BAT.lista]
    o.copias["avion"] = [(mat(rot("z", g) * 1.12, (x, y, ZP + .02)), igual) for x, y, g in AV]
    o.copias["dron"] = [(mat(rot("z", 180) * 1.3, (RV[0], CV[1], CV[2])), suf("1")), (mat(rot("z", 0) * 1.3, (-RV[0], CV[1], CV[2])), suf("2"))]
    bandera(o, "bandera", "bandera", (0, -.05, 0), 3.4, 1.0, "laca", ondas=1.2, puntas=.75, caida=.1)
    o.copias["bandera"] = [(mat(None, p), suf(k)) for k, p in FL.items()]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    d = mat(rot("x", 0) * 1.35, (0, 31.6, -3.1))
    o.copias["dragon"] = [(d, igual), (ESX @ d, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
ANIMS = {"idle": 288, "move": 288, "attack": 288}      # doce segundos: lo que tardan los drones en dar la vuelta
DISPAROS = repetir(BAT.disparos(2, 4), ANIMS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (8.8, -7.8, ZP + 4.75)), "dron_1": ("hull", (RV[0], CV[1], CV[2])), "dron_2": ("hull", (-RV[0], CV[1], CV[2]))}
    for k, p in FL.items():
        H[f"bandera_{k}"] = ("hull", p)
    BAT.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), BAT.tiros(2, 4), radares=["radar"], banderas=[f"bandera_{k}" for k in FL], peso=.55, cuadros=ANIMS)
    # los dos drones dan la vuelta completa al barco (a la derecha van hacia popa)
    for n, q0 in (("1", 0.), ("2", math.pi)):
        q = q0 - w
        x, y = RV[0] * math.cos(q), RV[1] * math.sin(q)
        g = math.degrees(math.atan2(RV[1] * math.cos(q), RV[0] * math.sin(q)))   # rumbo de la tangente
        g0 = math.degrees(math.atan2(RV[1] * math.cos(q0), 0))
        p[f"dron_{n}"] = (rot("z", g0 - g), (x - RV[0] * math.cos(q0), y, 1.2 * math.sin(q)))
    return p
