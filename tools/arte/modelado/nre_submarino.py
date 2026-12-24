"""Submarino de la NRE, clase Proteus: el revestimiento va en bandas solapadas, la vela es un arco de perfil fino con un minisubmarino amarrado abajo y
la cola lleva un aro estabilizador."""
from nre_estilo import *
from fcu_estilo import Huso

MATS = {**MATS, "goma_s": dict(c=(48, 45, 48), r=.7, me=0., g=.16, s=.8, ba=0., pan=.5, pl=.5, fi=(88, 82, 82)), "goma2": dict(c=(34, 30, 33), r=.75, me=0., g=.14, s=.7, ba=0., pan=.5, pl=.5, fi=(68, 62, 62)),
        "domo_s": dict(c=(58, 53, 55), r=.7, me=0., g=.12, s=.8, ba=0., pan=1.4, pl=.4, fi=(92, 85, 84)), "sangre_s": dict(c=(94, 28, 28), r=.65, me=0., g=.3, s=.8, ba=0., pan=.5, pl=.5, fi=(132, 78, 70)),
        "bronce": dict(c=(128, 92, 50), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.72
H_ = Huso([(22, .04, .04), (21.8, .7, .62), (21.2, 1.25, 1.1), (20.2, 1.8, 1.58), (18.6, 2.3, 2.0), (16.6, 2.62, 2.26), (14, 2.74, 2.36), (-9, 2.74, 2.36), (-12.5, 2.45, 2.12), (-15.5, 1.9, 1.7), (-18, 1.3, 1.2), (-20, .75, .72)], CZ, .94)
HY = -20.5
ZT = 1.92                                                       # lomo de los silos
XT = .72
SY = [-.6, -3.1, -5.6, -8.1]
F = {"A": (1, -.6, 12), "B": (-1, -3.1, 30), "C": (1, -5.6, 48), "D": (-1, -8.1, 66)}
SAL = Salva([(n, (s * XT, y, .3), 90, 0, c, (s * (XT * 2 - .1), y, ZT + .06), "y", 105 * s) for n, (s, y, c) in F.items()], e=.9, rumbo_final=14., vuelo=38, giro=(12, 30))
BY = [16.6 - 2.35 * k for k in range(12)]                       # bandas del revestimiento


def casco(o):
    o.en("casco", "hull")
    for a0, a1, m in ((0, 46, "goma_s"), (46, 55, "sangre_s"), (55, 104, "goma_s")):
        an = np.linspace(a0, a1, 2 if m == "sangre_s" else 7)[::-1]
        for y0, y1 in zip(BY, BY[1:]):
            A, B, C = ([H_.piel(a, y, d)[0] for a in an] for y, d in ((y0, 0.), (y1, .075), (y1, 0.)))
            o.loft([A, B], m if m != "sangre_s" or y0 > -8 else "goma_s", tapas=False); o.loft([B, C], "goma2", tapas=False)
    yb = sorted({q[0] for q in H_.perf if q[0] < BY[-1]} | {BY[-1]}, reverse=True)
    o.loft([[H_.piel(a, y)[0] for a in np.linspace(104, 0, 13)] for y in yb], "goma_s", tapas=False)
    o.loft([[H_.piel(a, y)[0] for a in np.linspace(104, 0, 13)] for y in sorted({q[0] for q in H_.perf if q[0] > BY[0]} | {BY[0]}, reverse=True)], "domo_s", tapas=False)
    o.loft([[H_.piel(a, y)[0] for a in np.linspace(180, 104, 8)] for y in sorted({q[0] for q in H_.perf} | {BY[-1], 2.}, reverse=True)], "fondo", tapas=False)
    for a in (52, 66):                                          # tubos y marcas
        H_.parche(o, 20.2, 19.1, a, a + 10, "goma2", d=.05, ny=2, na=2)
    for y in (12.3, 5.2, -1.8):
        H_.parche(o, y, y - 4.4, 62, 78, "goma2", d=.12, ny=2, na=2)
        for q in (y - .1, y - 4.2):
            H_.parche(o, q, q - .1, 61, 79, "oro", d=.14, ny=1, na=2)
    for y in (17.6, -11.6):
        for k in range(4):
            H_.parche(o, y, y - .24, 26 + 9 * k, 30 + 9 * k, "linea", d=.02, ny=1, na=1)
    # cubierta de los silos
    S = [(1.9, .1, 0.), (1.3, .9, .5), (.8, 1.5, 1.), (-9.5, 1.5, 1.), (-10.8, 1.15, .7), (-12.6, .45, .1), (-13.4, .1, 0.)]
    L = []
    for y, w, h in S:
        e = w + .5 * min(1, w)
        zc = lambda x: max(H_.piel(a, y)[0][2] for a in np.linspace(0, 89, 60) if H_.piel(a, y)[0][0] >= x) - .03
        zt = H_.piel(0, y)[0][2] + (ZT - H_.piel(0, y)[0][2]) * h
        L.append([V([e, y, zc(e)]), V([w, y, zt - .06 * h]), V([w * .96, y, zt]), V([0, y, zt])])
    o.loft(L, "goma_s", tapas=False)
    o.tubo([q[1] + V([.01, 0, 0]) for q in L[1:-1]], .03, "oro", 5)
    # planos de proa
    plano(o, [(2.4, 15.6, 14.0, CZ + .35, .3), (4.5, 14.8, 13.8, CZ + .35, .12)], "goma_s", "goma2")
    # aro de cola: cuatro brazos y un anillo de perfil
    R = 2.5
    for g in (45, 135):
        o.mover(mat(rot("y", g - 90), (0, 0, CZ))); plano(o, [(.9, -16.4, -18.4, 0, .26), (R, -17.2, -18.6, 0, .16)], "goma_s", "goma_s", punta=False); o.volver()


def vela(o):
    """La vela: un arco de perfil de ala. Abajo pasa el agua y va amarrado el minisubmarino."""
    o.en("vela_s", "hull")
    zb = H_.piel(0, 6)[0][2]
    pf = ((0, 0), (.1, .7), (.3, 1.), (.62, .72), (1, .06), (1, -.06), (.62, -.72), (.3, -1.), (.1, -.7), (0, 0))
    S = [(1.95, -.95, 72, 9.0, 3.1, .4), (1.72, -.2, 76, 8.4, 3.35, .27), (1.55, .75, 80, 7.9, 3.5, .23), (1.42, 1.5, 76, 7.5, 3.55, .22), (1.12, 2.12, 50, 7.2, 3.5, .23), (.6, 2.48, 22, 7.0, 3.4, .25), (0, 2.58, 0, 6.95, 3.35, .26)]
    S = S + [(-x, z, -g, a, b, e) for x, z, g, a, b, e in S[-2::-1]]
    L = []
    for x, z, g, a, b, e in S:                                  # g: hacia dónde mira la cara de afuera (90 banda, 0 arriba)
        n = V([math.sin(math.radians(g)), 0, math.cos(math.radians(g))])
        L.append([V([x, a - (a - b) * t, zb + z]) + n * e * q for t, q in pf])
    o.loft([q[4:] for q in L[::-1]], "goma2", tapas=False); o.loft([q[:5] for q in L[::-1]], "goma_s", tapas=False)
    o.tubo([q[0] + V([0, .01, 0]) for q in L[1:-1]], .04, "oro", 5)
    zt = zb + 2.84
    for s in (1, -1):
        for y in (6.9, 6.3):
            o.caja((s * 1.7, y, zb + 1.42), (.1, .4, .18), "vidrio")
        texto(o, (s * 1.9, 5.3, zb + .3), Y * s, V([-s * .17, 0, 1]), "XVII", .6, "linea", g=.02)
    for x, y, h, r in ((.2, 6.3, 1.1, .06), (-.2, 6.0, 1.6, .05), (0, 5.4, .8, .1), (.2, 4.9, .8, .06), (-.16, 4.5, 1.1, .05)):
        o.cil((x, y, zt + h / 2 - .05), r, h, "acero", "z", 8); o.cil((x, y, zt + h - .05), r * 1.5, .2, "goma2", "z", 8, b=.03)
    # minisubmarino en su cuna
    z = zb + .62
    o.torno((0, 5.4, z), [(.03, -2.3), (.16, -2.0), (.4, -1.2), (.46, -.4), (.46, 1.0), (.38, 1.7), (.2, 2.1), (.02, 2.25)], "sangre_s", "y", 14)
    o.torno((0, 5.4, z), [(.47, .5), (.47, .62)], "linea", "y", 14, tapas=False)
    o.cil((0, 7.46, z), .2, .1, "vidrio", "y", 10); o.caja((0, 5.8, z + .5), (.24, .8, .24), "sangre_s", b=.05)
    for y in (4.6, 6.4):
        o.caja((0, y, zb + .1), (1.1, .24, .3), "acero", b=.03)
    # aro de cola
    R = 2.5
    o.torno((0, 0, CZ), [(R - .1, -17.1), (R + .07, -17.25), (R + .08, -17.9), (R - .02, -18.7), (R - .08, -18.7), (R - .1, -17.9), (R - .13, -17.25), (R - .1, -17.1)][::-1], "goma_s", "y", 28, tapas=False)
    o.torno((0, 0, CZ), [(R + .1, -17.75), (R + .1, -17.6)], "oro", "y", 28, tapas=False)
    # propulsor carenado
    o.torno((0, 0, CZ), [(1.12, -19.3), (1.3, -19.45), (1.32, -20.2), (1.12, -21.6), (1.04, -21.6), (1.16, -20.2), (1.14, -19.45), (1.12, -19.3)][::-1], "goma2", "y", 22, tapas=False)
    for k in range(6):
        o.mover(mat(rot("y", 60 * k), (0, 0, CZ))); o.caja((0, -19.75, .92), (.05, .5, .5), "goma2"); o.volver()


def silos(o):
    o.en("pozo", "hull")
    o.caja((0, 0, .0), (1.3, 2.2, .06), "negro"); o.caja((0, 0, .02), (1.06, 1.94, .06), "tubo")
    for x in (-.26, .26):
        for y in (-.64, 0, .64):
            o.cil((x, y, .06), .18, .03, "tapa", "z", 10)
    o.en("tapa_b", "tapa")
    o.caja((0, 0, .11), (1.32, 2.24, .1), "goma_s", b=.03); o.caja((0, 0, .175), (.9, 1.6, .03), "goma2")
    for y in (-.7, .7):
        o.caja((.58, y, .16), (.22, .22, .1), "oro")
    lado = lambda s: np.eye(4) if s > 0 else ESX
    o.copias["pozo"] = [(mat(None, (s * XT, y, ZT)), igual) for y in SY for s in (1, -1)]
    o.copias["tapa_b"] = [(mat(None, (s * XT, y, ZT)) @ lado(s), SAL.tapa(next((n for n, q in F.items() if q[:2] == (s, y)), None))) for y in SY for s in (1, -1)]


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
    misil(o, 2.2, .2); SAL.colocar(o)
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
