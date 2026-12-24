"""Submarino de la HSN, clase Contrabando: corsario de carga. Casco doble ancho con panza roja, vela baja y larga, bodega en el lomo con ocho contenedores
bajo tapas (la mitad son misiles) y dos hélices carenadas."""
from hsn_estilo import *
from fcu_estilo import Huso

MATS = {**MATS, "goma_s": dict(c=(30, 58, 66), r=.7, me=0., g=.16, s=.8, ba=0., pan=.5, pl=.5, fi=(70, 98, 104)), "goma2": dict(c=(22, 40, 47), r=.75, me=0., g=.14, s=.7, ba=0., pan=.5, pl=.5, fi=(54, 78, 84)),
        "domo_s": dict(c=(42, 72, 80), r=.7, me=0., g=.12, s=.8, ba=0., pan=1.4, pl=.4, fi=(80, 108, 112)), "bronce": dict(c=(136, 98, 54), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.75
H_ = Huso([(20.5, .04, .04), (20.3, .8, .5), (19.7, 1.5, .95), (18.6, 2.2, 1.4), (17, 2.75, 1.75), (15, 3.05, 1.95), (12.5, 3.15, 2.0), (-10, 3.15, 2.0), (-13.5, 2.85, 1.75), (-16.5, 2.3, 1.3), (-19, 1.7, .75), (-20.6, 1.3, .3)], CZ, .82)
ZT = 1.86                                                       # lomo de la bodega
XT = .74
SY = [-1.2, -3.9, -6.6, -9.3]
HX, HY, HZ = 1.62, -19.4, CZ + .1
F = {"A": (1, -1.2, 12), "B": (-1, -3.9, 30), "C": (1, -6.6, 48), "D": (-1, -9.3, 66)}
SAL = Salva([(n, (s * XT * .92, y - .2, .1), 90, 0, c, (s * (XT * 2 - .06), y, ZT + .06), "y", 100 * s) for n, (s, y, c) in F.items()], e=.9, rumbo_final=14., vuelo=38, giro=(10, 28))


def casco(o):
    o.en("casco", "hull")
    Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(11, -9, 8)), reverse=True)
    for a0, a1, m in ((0, 92, "goma_s"), (92, 98, "linea"), (98, 180, "fondo")):
        an = np.linspace(a0, a1, 2 if m == "linea" else 9)
        o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd if y <= 17], m, tapas=False)
        o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd if y >= 17], "domo_s" if a0 == 0 else m, tapas=False)
    H_.parche(o, 17.1, 16.9, 0, 90, "goma2", d=.03, ny=1, na=8)
    # tubos de torpedo, tomas de flanco e imbornales
    for a in (62, 76):
        H_.parche(o, 18.7, 17.7, a, a + 9, "goma2", d=.05, ny=2, na=2)
    for y in (12.4, 5.4, -1.6):
        H_.parche(o, y, y - 5.2, 66, 84, "goma2", d=.09, ny=2, na=2)
        for q in (y - .1, y - 5.0):
            H_.parche(o, q, q - .12, 65, 85, "oro", d=.11, ny=1, na=2)
    for y in np.linspace(12, -10, 14):
        H_.parche(o, y, y - .7, 47, 52, "negro", d=.02, ny=1, na=1)
    for y in (15.4, -11.4):
        for k in range(4):
            H_.parche(o, y, y - .24, 26 + 9 * k, 30 + 9 * k, "linea", d=.02, ny=1, na=1)
    # cubierta de la bodega, plana, con canto de bronce
    S = [(1.6, .1, 0.), (.9, 1.0, .5), (.3, 1.62, 1.), (-10.8, 1.62, 1.), (-12.2, 1.3, .7), (-14.2, .5, .1), (-14.9, .1, 0.)]
    L = []
    for y, w, h in S:
        e = w + .5 * min(1, w)
        zc = lambda x: max(H_.piel(a, y)[0][2] for a in np.linspace(0, 89, 60) if H_.piel(a, y)[0][0] >= x) - .03
        zt = H_.piel(0, y)[0][2] + (ZT - H_.piel(0, y)[0][2]) * h
        L.append([V([e, y, zc(e)]), V([w, y, zt - .06 * h]), V([w * .96, y, zt]), V([0, y, zt])])
    o.loft(L, "goma_s", tapas=False)
    o.tubo([q[1] + V([.01, 0, 0]) for q in L[1:-1]], .035, "oro", 5)
    for y in (.2, -2.55, -5.25, -7.95, -10.65):
        o.caja((.78, y, ZT + .012), (1.5, .08, .024), "oro")
    # planos de proa
    plano(o, [(2.9, 15.4, 13.8, CZ + .3, .3), (4.9, 14.6, 13.7, CZ + .3, .12)], "goma_s", "goma2")
    # timones: dos aletas en v y planos horizontales de punta a punta
    plano(o, [(.9, -17.6, -20.2, CZ + .2, .22), (4.6, -18.7, -20.3, CZ + .2, .1)], "goma_s", "goma2")
    o.mover(mat(rot("y", -58), (1.35, 0, CZ + .5)))
    plano(o, [(0, -16.2, -18.4, 0, .26), (2.7, -17.4, -18.7, 0, .1)], "goma_s", "goma_s")
    o.volver()
    # propulsores carenados
    o.torno((HX, 0, HZ), [(.78, -18.3), (.95, -18.5), (.98, -19.4), (.8, -20.7), (.73, -20.7), (.84, -19.4), (.82, -18.5), (.78, -18.3)][::-1], "goma2", "y", 18, tapas=False)
    o.torno((HX, 0, HZ), [(.3, -19.0), (.42, -18.0), (.3, -16.4), (.05, -15.4)], "goma_s", "y", 12)
    for k in range(5):
        o.mover(mat(rot("y", 72 * k + 20), (HX, 0, HZ))); o.caja((0, -18.75, .6), (.05, .4, .4), "goma2"); o.volver()


def bodega(o):
    """Marcos de la bodega y las tapas, una por contenedor."""
    o.en("pozo", "hull")
    o.caja((0, 0, .0), (1.36, 2.5, .06), "negro"); o.caja((0, 0, .02), (1.1, 2.2, .06), "tubo")
    for x in (-.27, .27):
        for y in (-.75, -.25, .25, .75):
            o.cil((x, y, .06), .17, .03, "tapa", "z", 10)
    o.en("tapa_b", "tapa")
    o.caja((0, 0, .11), (1.38, 2.52, .1), "goma_s", b=.03); o.caja((0, 0, .175), (1.0, 1.9, .03), "goma2")
    for y in (-.8, .8):
        o.caja((.6, y, .16), (.24, .22, .1), "acero")
    o.caja((-.45, 0, .2), (.12, .5, .04), "oro")
    lado = lambda s: np.eye(4) if s > 0 else ESX
    o.copias["pozo"] = [(mat(None, (s * XT, y, ZT)), igual) for y in SY for s in (1, -1)]
    o.copias["tapa_b"] = [(mat(None, (s * XT, y, ZT)) @ lado(s), SAL.tapa(next((n for n, q in F.items() if q[:2] == (s, y)), None))) for y in SY for s in (1, -1)]


def vela(o):
    o.en("vela_s", "hull")
    T = [(10.6, .05, .04, .25), (10.1, .45, .3, .9), (9.2, .8, .52, 1.5), (7.8, .98, .66, 1.72), (6.0, .98, .66, 1.72), (4.4, .82, .54, 1.6), (2.9, .45, .32, 1.2), (1.9, .06, .05, .7)]
    k, L = len(o.partes), []
    for y, w, wt, h in T:
        e = w + .5 * min(1, 1.6 * w)
        zc = H_.piel(0, y)[0][2] - .1
        L.append([V([e, y, zc - .02]), V([w + .1 * min(1, 2 * w), y, zc + .22 * min(1, h)]), V([w, y, zc + .45 * min(1, h)]), V([wt, y, zc + h]), V([0, y, zc + h + .06])])
    o.loft([q[:4] for q in L], "goma_s", tapas=False); o.loft([q[3:] for q in L], "goma2", tapas=False)
    o.tubo([q[3] for q in L[1:-1]], .03, "oro", 4)
    espejar(o, k)
    zt = L[3][4][2]
    for s in (1, -1):
        for j in (1, 2):                                        # ventanillas del puente
            a, b = L[j][2] * .38 + L[j][3] * .62, L[j + 1][2] * .38 + L[j + 1][3] * .62
            t, up = unir(b - a), unir(L[j][3] - L[j][2])
            n_ = unir(np.cross(up, t)); n_ = n_ if n_[0] > 0 else -n_
            q = [a + t * .12 + n_ * .02, b - t * .1 + n_ * .02, b - t * .1 + up * .2 + n_ * .02, a + t * .12 + up * .2 + n_ * .02]
            o.malla([c * [s, 1, 1] for c in q], [(0, 1, 2, 3)[::-s]], "vidrio")
        a_, b_ = L[4][2] * [s, 1, 1], L[4][3] * [s, 1, 1]
        up, fw = unir(b_ - a_), Y * s
        n_ = np.cross(fw, up)
        numero(o, a_ * .75 + b_ * .25 + n_ * .03 + Y * .3 - fw * .75, fw, up, "311", .6, "linea", g=.02)
    for x, y, h, r in ((.2, 8.2, 1.3, .06), (-.2, 7.8, 1.8, .05), (0, 6.9, .9, .1), (.2, 6.2, .8, .06), (-.16, 5.6, 1.3, .05)):
        o.cil((x, y, zt + h / 2 - .05), r, h, "acero", "z", 8); o.cil((x, y, zt + h - .05), r * 1.5, .2, "goma2", "z", 8, b=.03)


def helice(o):
    o.en("helice", "helice")
    o.torno((0, 0, 0), [(.02, -.9), (.16, -.7), (.32, -.1), (.36, .4)], "bronce", "y", 12)
    for k in range(9):
        o.mover(mat(rot("y", 40 * k)))
        o.malla([(-.07, .12, .3), (.08, -.12, .3), (.22, -.08, .78), (.04, .14, .78)], [(0, 1, 2, 3), (3, 2, 1, 0)], "bronce")
        o.volver()


def construir():
    o = Obra()
    casco(o); vela(o); bodega(o); helice(o)
    misil(o, 2.2, .2); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["helice"] = [(mat(None, (HX, HY, HZ)), suf("D")), (mat(None, (-HX, HY, HZ)) @ ESX, suf("I"))]
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice_D": ("hull", (HX, HY, HZ)), "helice_I": ("hull", (-HX, HY, HZ))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, peso=.6)
    g = 360 * {"idle": 3, "move": 6, "attack": 4}[a] * t
    p["helice_D"], p["helice_I"] = (rot("y", g), (0, 0, 0)), (rot("y", -g), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
