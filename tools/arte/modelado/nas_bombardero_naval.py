"""Bombardero naval del NAS: ala de geometría variable para cruzar del Altiplano al Pacífico. Abre el ala para despegar cargado del salar, la pliega para
llegar rasante, y suelta dos misiles antibuque del tamaño de un colectivo."""
from nas_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(17.4, .05, -.2, .0, 1.), (15.8, .62, -.62, .58, .92), (13.0, 1.15, -1.05, 1.45, .78), (9, 1.45, -1.28, 2.15, .66), (3, 1.7, -1.3, 2.25, .58), (-4, 1.75, -1.2, 2.05, .54), (-10, 1.6, -.95, 1.65, .58), (-13.0, 1.45, -.75, 1.35, .64)]
GUA = [(1.3, 8.4, -6.4, .62, 1.35), (3.2, 4.2, -6.2, .62, 1.2), (5.3, 1.3, -5.6, .62, 1.02), (5.75, .3, -5.0, .62, .8)]        # guante fijo
PIV = (4.55, -1.9, .62)
HOJ = [(-1.0, 1.35, -1.75, 0, .66), (1.0, 1.3, -1.9, 0, .64), (6.5, -.05, -2.35, .04, .46), (11.5, -1.35, -2.75, .08, .27), (13.0, -2.05, -2.95, .1, .12), (13.3, -2.5, -3.0, .1, .05)]   # ala móvil, medida desde el pivote
EST = [(1.2, -9.6, -14.2, .35, .42), (3.6, -12.0, -15.4, .3, .28), (5.6, -14.2, -16.4, .24, .14), (6.0, -15.0, -16.6, .23, .06)]
DER = [(0, -6.0, -13.2, 0, .55), (2.6, -9.4, -14.0, 0, .4), (5.4, -12.8, -15.4, 0, .22), (6.0, -14.2, -15.8, 0, .08)]
FLE = {"idle": 0., "move": 46., "attack": 24.}
MIS = (2.75, .4, -2.05)
SAL = Salva([(n, (s * MIS[0], MIS[1], MIS[2]), 0, 0, c, None, "x", 0) for n, s, c in (("D", 1, 12), ("I", -1, 42))], rumbo_final=-7., vuelo=34, v0=.4, v1=3.3, caida=2.2, fijo=True, giro=(8, 22), adentro=.8 * 8.6)
TIROS = (3, 6, 9, 30, 33, 36, 74, 77, 80, 83)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, GUA, "casco", "panza")
    o.tubo([(x, a + .02, z) for x, a, b, z, e in GUA], .08, "oro", 5)
    # ranura por donde entra el ala y tapa del pivote
    o.tubo([sobre(GUA, x, .99, .02) for x in (2.6, 5.7)], .06, "negro", 4)
    p = sobre(GUA, PIV[0], .46)
    o.cil((PIV[0], PIV[1], p[2] + .06), .78, .16, "casco2", "z", 20, b=.05); o.cil((PIV[0], PIV[1], p[2] + .13), .58, .1, "oro", "z", 20); o.cil((PIV[0], PIV[1], p[2] + .17), .44, .1, "casco2", "z", 16)
    for k in range(8):
        w = math.pi / 4 * k
        o.bulon((PIV[0] + .68 * math.cos(w), PIV[1] + .68 * math.sin(w), p[2] + .13), (0, 0, 1), "acero", .06, .05)
    # guarda en el guante
    greca(o, lambda u, v, g: sobre(GUA, 2.1 + 1.0 * v, .2 + .62 * u, g), 5)
    # tomas de aire grandes, con rampa; motores
    S = [(y, [(xa, z0), (xb, z0 + .15), (xb, z1 - .1), (xa, z1)]) for y, xa, xb, z0, z1 in ((8.2, 1.62, 3.05, -1.1, .9), (4.0, 1.5, 3.2, -1.25, .95), (-4.0, 1.4, 2.7, -1.1, .8), (-11.5, 1.0, 1.7, -.7, .9))]
    conducto(o, S, "casco", "turq", .1, .9)
    o.caja((1.56, 7.3, -.1), (.14, 2.0, 1.7), "casco2"); solido(o, [[V([x + (.03 if x > 2 else 0), y, z * 1.02]) for x, z in ((1.4, -1.25), (3.2, -1.1), (3.2, .86), (1.4, .96))] for y in (3.6, 2.9)], "t_turq", tapas=False)
    tobera(o, (.8, -12.7, .3), .82, 2.1, n=16, aro="oro")
    # estabilizadores
    plano(o, EST, "casco", "panza"); pano(o, EST, 4.7, 5.9, .03, 1., "t_turq", g=.035); o.tubo([(x, a + .02, z) for x, a, b, z, e in EST], .05, "oro", 4)
    # cabina en tándem y chapas
    cabina(o, [(14.2, .25, .98, 1.02), (13.2, .78, 1.25, 1.95), (11.8, .96, 1.6, 2.6), (10.2, .98, 1.85, 2.86), (8.4, .92, 2.0, 2.85), (6.6, .6, 2.12, 2.5)], (1, 2, 3, 4), marco="casco2", r=.065)
    for y0, y1 in ((14.6, 13.0), (12.8, 11.2), (11.0, 9.4)):
        o.chapa([en_piel(F, y1, -24), en_piel(F, y0, -24), en_piel(F, y0, 16), en_piel(F, y1, 16)], "casco2", e=.08, junta=.03, ch=.03)
    pilon(o, MIS[0], MIS[1], MIS[2] + .52, .3, 3.6, .3)


def hoja(o):
    """Ala móvil; origen en el pivote."""
    o.en("hoja", "ala")
    plano(o, HOJ, "casco", "panza")
    o.tubo([(x, a + .02, z) for x, a, b, z, e in HOJ[1:]], .06, "oro", 5)
    alerones(o, HOJ, 1.8, 6.2, .7); alerones(o, HOJ, 6.6, 10.6, .68)
    pano(o, HOJ, 11.6, 13.2, .03, 1., "t_turq", g=.035)
    greca(o, lambda u, v, g: sobre(HOJ, 9.9 + 1.3 * v, .04 + .9 * u, g), 3)
    p, a, b = marco_ala(HOJ, 5.4, .46)
    n = np.cross(a, b)
    inti(o, lambda x, y, g: p + a * x * .86 + b * y * .86 + n * (g + .05))


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, -.1), [(.64, 15.7), (.36, 16.5), (.12, 17.4)], "turq", "y", 14, tapas=False); o.tubo([(0, 17.3, -.1), (0, 19.0, -.1)], .05, "acero", 6)
    o.mover(mat(rot("y", -90), (0, 0, 1.5))); plano(o, DER, "casco", "casco"); o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .07, "oro", 5)
    for s in (1, -1):
        e = V([1, 1, s])
        greca(o, (lambda u, v, g, e=e: sobre(DER, 2.5 + 1.15 * v, .04 + .92 * u, g) * e) if s > 0 else (lambda u, v, g, e=e: sobre(DER, 2.5 + 1.15 * (1 - v), .04 + .92 * u, g) * e), 4)
        q = [sobre(DER, x, f, .035) * e for x in (5.0, 5.95) for f in (.03, .3, .65, .99)]
        c = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
        o.malla(q, c if s > 0 else [k[::-1] for k in c], "t_turq")
    o.volver()
    o.torno((0, 0, 4.75), [(.03, -15.8), (.17, -15.4), (.2, -13.0), (.03, -11.9)], "casco2", "y", 10)
    # lomo, radar de proa y sensores
    o.loft([[V([-w, y, z - .15]), V([-w * .7, y, z + .1]), V([w * .7, y, z + .1]), V([w, y, z - .15])] for y, w, z in ((6.2, .4, 2.3), (3.8, .75, 2.36), (-4.0, .7, 2.12), (-7.0, .4, 1.92))][::-1], "casco2", tapas=False)
    bola_optica(o, (0, 12.0, -1.05), .4, .12); o.caja((0, -5.4, 2.3), (.1, 1.1, .6), "casco2", afina=(1, .5)); o.caja((0, -13.0, .3), (.3, 1.8, 1.1), "casco2", b=.1)
    o.loft([[V([-w, y, -1.05]), V([-w * .75, y, z]), V([w * .75, y, z]), V([w, y, -1.05])] for y, w, z in ((9.4, .2, -1.3), (8.2, .85, -1.75), (5.6, .85, -1.8), (4.6, .2, -1.35))], "casco2", tapas=False)
    cifra_deriva(o, .3, -10.9, 2.55, "36", 1.0)
    o.caja((-1.3, 11.2, -.75), (.4, 2.2, .4), "grafito", b=.06); o.tubo([(-1.3, 12.1, -.75), (-1.3, 14.0, -.75)], .09, "tubo", 8); o.cil((-1.3, 13.9, -.75), .13, .4, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); hoja(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["hoja"] = [(mat(None, PIV), suf("D")), (ESX @ mat(None, PIV), suf("I"))]
    misil(o, 8.6, .48, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "ala_D": ("hull", PIV), "ala_I": ("hull", (-PIV[0], *PIV[1:])), "boca_canon": ("hull", (-1.3, 14.2, -.75))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.2)
    g = FLE[a] + (0 if a == "move" else 1.2 * math.sin(w))
    p["ala_D"], p["ala_I"] = (rot("z", -g), (0, 0, 0)), (rot("z", g), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
