"""Submarino del FCU, clase Offshore: casco redondo, vela facetada, joroba de carga con cuatro silos múltiples, timones en equis y
propulsor carenado."""
from fcu_estilo import *

MATS = {**MATS, "goma_s": dict(c=(44, 51, 68), r=.7, me=0., g=.14, s=.7, ba=0., pan=.5, pl=.5, fi=(80, 88, 106)), "goma2": dict(c=(28, 33, 45), r=.75, me=0., g=.12, s=.6, ba=0., pan=.5, pl=.5, fi=(62, 69, 86)),
        "domo_s": dict(c=(66, 75, 94), r=.7, me=0., g=.1, s=.8, ba=0., pan=1.4, pl=.4, fi=(92, 102, 122)), "bronce": dict(c=(128, 92, 52), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.85
H_ = Huso([(21.5, .04, .04), (21.3, .62, .62), (20.8, 1.12, 1.12), (20, 1.6, 1.6), (18.6, 2.05, 2.05), (16.8, 2.32, 2.32), (14.5, 2.42, 2.42), (-9, 2.42, 2.42), (-12.5, 2.2, 2.2), (-15.5, 1.75, 1.75), (-18, 1.2, 1.2), (-20, .72, .72)], CZ)
HY = -20.5
ZT = 2.28                                  # lomo de la joroba
SY = [1.0, -1.5, -4.0, -6.5]
F = {"A": (1.0, 12), "B": (-4.0, 40), "C": (-1.5, 66)}
SAL = Salva([(n, (0, y, .3), 90, 0, c, (0, y - .8, ZT + .05), "x", 105) for n, (y, c) in F.items()], rumbo_final=14., vuelo=38, giro=(10, 28))


def casco(o):
    o.en("casco", "hull")
    Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(13, -8, 9)), reverse=True)
    for a0, a1, m in ((0, 100, "goma_s"), (100, 180, "goma2")):
        an = np.linspace(a0, a1, 10)
        o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd if y <= 16.8], m, tapas=False)
        o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd if y >= 16.8], "domo_s", tapas=False)
    H_.parche(o, 16.9, 16.7, 0, 178, "goma2", d=.03, ny=1, na=14)
    # antenas de flanco
    for y in (12.6, 5.0, -2.6):
        H_.parche(o, y, y - 4.6, 84, 112, "goma2", d=.09, ny=2, na=3)
        for q in (y - .1, y - 4.4):
            H_.parche(o, q, q - .1, 85, 111, "plata", d=.11, ny=1, na=3)
    # escotillas de proa, marcas de calado y juntas de losetas
    for y in (18.4,):
        H_.parche(o, y, y - 1.0, 52, 78, "goma2", d=.05, ny=2, na=2)
    for y in (14.6, -9.6):
        for k in range(5):
            H_.parche(o, y, y - .22, 40 + 9 * k, 44 + 9 * k, "linea", d=.02, ny=1, na=1)
    for y in np.linspace(11, -9, 6):
        H_.parche(o, y, y - .5, 118, 126, "negro", d=.02, ny=1, na=1)
    # planos de proa
    z = CZ + .35
    plano(o, [(2.1, 15.6, 14.0, z, .3), (4.1, 15.0, 14.0, z, .12)], "goma_s", "goma2")
    # joroba de carga: faldón y lomo plano
    S = [(5.0, .06, 0.), (4.2, .5, .2), (3.2, 1.0, .62), (2.2, 1.25, .8), (-7.6, 1.25, .8), (-9.0, .95, .62), (-10.4, .4, .2), (-11.2, .06, 0.)]
    L = []
    for y, w, h in S:
        e, zb = w + .7 * min(1, w), H_.med(y)[1]
        zc = lambda x: CZ + math.sqrt(max(.01, zb * zb - x * x)) - .02
        zt = CZ + 2.35 + .97 * h
        L.append([V([e, y, zc(e)]), V([w + .12 * min(1, w), y, zc(e) + (zt - zc(e)) * .62]), V([w * .8, y, zt]), V([0, y, zt])])
    o.loft(L, "goma_s", tapas=False)
    for y in (2.3, -.25, -2.75, -5.25, -7.75):
        o.caja((.55, y, ZT + .01), (1.0, .06, .02), "plata")


def silos(o):
    """Tapas redondas de los silos: debajo asoman los siete tubos."""
    o.en("pozo", "hull")
    o.cil((0, 0, .0), .86, .08, "goma2", "z", 20); o.cil((0, 0, .045), .72, .02, "negro", "z", 18)
    for k in range(7):
        a = math.radians(60 * k)
        o.cil((0 if k == 6 else .45 * math.cos(a), 0 if k == 6 else .45 * math.sin(a), .06), .17, .02, "tapa", "z", 10)
    o.en("silo", "tapa")
    o.cil((0, 0, .12), .8, .1, "goma_s", "z", 20, b=.03); o.cil((0, 0, .18), .5, .03, "goma2", "z", 16); o.caja((0, -.74, .13), (.4, .24, .12), "grafito")
    o.copias["pozo"] = [(mat(None, (0, y, ZT)), igual) for y in SY]
    o.copias["silo"] = [(mat(None, (0, y, ZT)), SAL.tapa(next((n for n, q in F.items() if q[0] == y), None))) for y in SY]


def vela(o):
    o.en("vela_s", "hull")
    zt = CZ + 2.42 + 1.86
    T = [(11.7, .04, .03, .9), (11.35, .3, .2, 1.5), (10.7, .52, .4, 1.8), (9.4, .64, .5, 1.88), (7.8, .62, .48, 1.88), (6.4, .44, .33, 1.84), (5.3, .2, .14, 1.74), (4.5, .04, .03, 1.4)]
    k, L = len(o.partes), []
    for y, w, wt, h in T:
        e = w + .62 * min(1, 2 * w)
        zc = CZ + math.sqrt(2.42 ** 2 - e * e) - .02
        z1 = CZ + 2.42
        L.append([V([e, y, zc]), V([w + .14 * min(1, 2 * w), y, z1 + .12]), V([w, y, z1 + .4]), V([wt, y, z1 + h]), V([0, y, z1 + h + .04])])
    o.loft([q[:4] for q in L], "goma_s", tapas=False); o.loft([q[3:] for q in L], "goma2", tapas=False)
    espejar(o, k)
    for s in (1, -1):
        a_, b_ = L[4][2] * [s, 1, 1], L[4][3] * [s, 1, 1]
        up, fw = unir(b_ - a_), Y * s
        n = np.cross(fw, up)
        numero(o, a_ * .6 + b_ * .4 + n * .05 + Y * .5 - fw * .7 - up * .2, fw, up, "793", .5, "linea", g=.03)
    for x, y, h, r in ((.16, 9.4, 1.4, .06), (-.16, 9.0, 1.8, .045), (0, 8.3, 1.0, .09), (.16, 7.6, .8, .06), (-.14, 7.2, 1.2, .05)):
        o.cil((x, y, zt + h / 2), r, h, "acero", "z", 8); o.cil((x, y, zt + h), r * 1.5, .2, "goma2", "z", 8, b=.03)
    # timones en equis
    for g_ in (45, 135, 225, 315):
        o.mover(mat(rot("y", g_), (0, 0, CZ)))
        plano(o, [(.9, -16.4, -18.6, 0, .26), (3.05, -17.4, -18.8, 0, .1)], "goma_s", "goma_s")
        o.volver()
    # propulsor carenado
    o.torno((0, 0, CZ), [(1.12, -19.3), (1.3, -19.45), (1.32, -20.2), (1.12, -21.6), (1.04, -21.6), (1.16, -20.2), (1.14, -19.45), (1.12, -19.3)][::-1], "goma2", "y", 24, tapas=False)
    for k in range(6):
        o.mover(mat(rot("y", 60 * k), (0, 0, CZ))); o.caja((0, -19.75, .92), (.05, .5, .5), "goma2"); o.volver()


def helice(o):
    o.en("helice", "helice")
    o.torno((0, 0, 0), [(.02, -1.3), (.25, -1.0), (.55, -.2), (.7, .5)], "bronce", "y", 16)
    for k in range(11):
        o.mover(mat(rot("y", 360 / 11 * k)))
        o.malla([(-.08, .16, .5), (.1, -.16, .5), (.28, -.1, 1.08), (.06, .18, 1.08)], [(0, 1, 2, 3), (3, 2, 1, 0)], "bronce")
        o.volver()


def construir():
    o = Obra()
    casco(o); vela(o); silos(o); helice(o)
    misil(o, 2.4, .2); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["helice"] = [(mat(None, (0, HY, CZ)), igual)]
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice": ("hull", (0, HY, CZ))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, peso=.6)
    p["helice"] = (rot("y", 360 * {"idle": 3, "move": 6, "attack": 4}[a] * t), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
