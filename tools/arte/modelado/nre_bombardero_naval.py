"""Bombardero naval de la NRE: un trimotor jorobado, el viejo torpedero italiano pasado por cien años de guerra en el Mediterráneo. Tres hélices eléctricas,
puesto de tiro en la joroba, faja clara de reconocimiento y dos torpedos pesados que caen al agua."""
from nre_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(12.6, 1.12, -1.1, 1.14, 1.), (10.8, 1.36, -1.38, 1.5, .86), (8.4, 1.5, -1.5, 1.85, .74), (6.4, 1.56, -1.52, 2.0, .68), (2, 1.6, -1.5, 2.1, .64), (-3, 1.45, -1.25, 2.0, .68), (-8, .95, -.45, 1.65, .8), (-12.6, .42, .35, 1.3, .95), (-14.6, .1, .7, 1.05, 1.)]
ALA = [(1.1, 5.6, -1.9, -.62, 1.3), (5.2, 5.1, -2.0, -.42, 1.2), (10.4, 3.5, -1.7, -.02, .86), (14.6, 1.7, -1.2, .3, .5), (16.8, .2, -.9, .46, .24), (17.4, -.4, -.8, .5, .1)]
EST = [(0, -10.4, -13.9, 1.1, .5), (3.2, -11.2, -14.1, 1.16, .36), (5.8, -12.4, -14.3, 1.2, .18), (6.3, -13.0, -14.3, 1.2, .08)]
DER = [(0, -8.9, -14.4, 0, .55), (2.4, -11.4, -14.9, 0, .4), (4.3, -13.0, -15.3, 0, .24), (4.8, -13.9, -15.4, 0, .1)]
JOR = [(8.0, .25, 1.5, 1.86), (6.9, .95, 1.6, 2.7), (5.4, 1.15, 1.7, 3.35), (3.2, 1.2, 1.7, 3.55), (.6, 1.15, 1.7, 3.4)]
MOT = (6.2, 7.7, -.2)
NAR = (0, 13.0, 0)
R = 3.05
TOR = (0, -1.05, 2.75)
SAL = Salva([(n, (s * .98, .6, -2.32), 0, 0, c, None, "x", 0) for n, s, c in (("D", 1, 12), ("I", -1, 40))], rumbo_final=-13., vuelo=34, v0=.3, v1=2.7, caida=2.6, fijo=True, giro=(8, 26), adentro=.8 * 8.2)


def barq(o, x, y0, z, L, r):
    """Carenado de un motor eléctrico, con su faja y las rejas de enfriamiento."""
    o.torno((x, 0, z), [(r * .2, y0 - L), (r * .62, y0 - L * .72), (r * .98, y0 - L * .3), (r, y0 - L * .1), (r * .86, y0)], "casco2", "y", 18, tapas=False)
    o.torno((x, 0, z), [(r * .86, y0), (r * .7, y0 + .12), (.02, y0 + .12)], "grafito", "y", 18, tapas=False); o.torno((x, 0, z), [(r * .97, y0 - L * .16), (r * 1.03, y0 - L * .13), (r * .93, y0 - L * .06)], "oro", "y", 18, tapas=False)
    o.torno((x, 0, z), [(r * 1.0, y0 - L * .29), (r * 1.025, y0 - L * .2), (r * 1.015, y0 - L * .18)], "sangre", "y", 18, tapas=False)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "casco2", corte=3)
    plano(o, ALA, "casco", "panza"); plano(o, EST, "casco", "casco2")
    barq(o, *MOT, 9.0, 1.12)
    # faja clara de popa y paño de sangre en la proa
    faja(o, F, -6.2, -8.4, "trav", -90, 90, g=.05, ny=3); faja(o, F, -5.95, -6.1, "sangre_p", -90, 90, g=.05, ny=1); faja(o, F, -8.5, -8.65, "sangre_p", -90, 90, g=.05, ny=1)
    for y0, y1, m in ((10.7, 8.95, "sangre"), (8.8, 7.05, "casco2"), (6.9, 5.15, "sangre"), (5.0, 3.25, "casco2")):
        faja(o, F, y0, y1, m, -20, 36, g=.06, ny=2, nt=5)
    # la joroba: cabina corrida y, detrás, el puesto de tiro
    cabina(o, JOR, (1, 2, 3), marco="casco2", r=.085)
    # galería de arcos en el costado
    for k in range(4):
        y = .9 - 1.35 * k
        p = en_piel(F, y, 24, .03)
        q = [p + V([0, c, z]) for c, z in [(-.36, -.42), (.36, -.42), (.36, .1)] + [(.36 * math.cos(math.radians(t)), .1 + .36 * math.sin(math.radians(t))) for t in (45, 90, 135)] + [(-.36, .1)]]
        q = [V([float(np.interp(v[2], *zip(*sorted((en_piel(F, y, t)[2], en_piel(F, y, t)[0]) for t in range(-10, 60, 5))))) + .06, v[1], v[2]]) for v in q]
        o.malla(q, [tuple(range(len(q)))], "vidrio"); o.tubo([*q, q[0]], .05, "oro", 4)
    # ala: canto, fajas, águila, alerones; larguero de los pilones
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .08)
    pano(o, ALA, 13.0, 14.6, .04, 1., "trav_p", nx=2); pano(o, ALA, 12.75, 12.95, .04, 1., "sangre_p"); pano(o, ALA, 14.65, 14.85, .04, 1., "sangre_p")
    alerones(o, ALA, 2.0, 5.0, .76); alerones(o, ALA, 7.6, 12.4, .74); alerones(o, EST, .6, 5.4, .66)
    p, a, b = marco_ala(ALA, 9.7, .44)
    aguila(o, p, a, b, 1.8, "sello", g=.13); ribete(o, [(x, a_ + .02, z) for x, a_, b_, z, e in EST], .05)
    # cuna del torpedo
    for y in (2.6, -1.6):
        o.caja((.98, y, -1.62), (.7, .5, .55), "grafito", b=.05); o.tubo([(.98 + .5 * math.cos(t), y, -2.32 + .5 * math.sin(t)) for t in np.linspace(-.5, math.pi + .5, 9)], .06, "acero", 5)
    # tren recogido
    o.caja((MOT[0], 1.6, -1.18), (1.0, 2.6, .3), "grafito", b=.08); o.torno((MOT[0], 1.2, -1.3), [(.5, -.2), (.62, -.12), (.62, .12), (.5, .2)], "negro", "x", 14)


def eje(o):
    o.en("medio", "hull")
    barq(o, NAR[0], NAR[1] - .1, NAR[2], 1.4, 1.2)
    o.mover(mat(rot("y", -90), (0, 0, 1.2))); plano(o, DER, "casco", "casco")
    for s in (1, -1):
        for x0, x1, m in ((2.5, 3.2, "trav_p"), (3.25, 3.95, "sangre_p")):
            q = [sobre(DER, x, f, .035) * V([1, 1, s]) for x in (x0, x1) for f in (.03, .3, .65, .99)]
            c = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
            o.malla(q, c if s > 0 else [k[::-1] for k in c], m)
    o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .07, "oro", 5); o.volver()
    for s in (1, -1):
        texto(o, (s * .28, -12.6, 2.25), (0, s, 0), (0, 0, 1), "XIX", .95, "marca", g=.05)
    # anillo de la torre de lomo, antena y radar de panza
    o.cil((0, TOR[1], 2.25), 1.02, 1.0, "casco2", "z", 18, b=.06); o.cil((0, TOR[1], 2.72), 1.07, .1, "oro", "z", 18)
    o.loft([[V([-w, y, 1.9]), V([-w * .8, y, z]), V([w * .8, y, z]), V([w, y, 1.9])] for y, w, z in ((-1.8, .8, 2.7), (-4.4, .5, 2.4), (-6.0, .1, 1.95))][::-1], "casco", tapas=False)
    o.tubo([(0, 4.0, 3.5), (0, 3.6, 4.7)], .04, "acero", 4); o.tubo([(0, 3.65, 4.6), (0, -13.2, 5.6)], .018, "negro", 3)
    o.torno((0, 6.9, -1.45), [(.03, -.8), (.55, -.65), (.72, -.25), (.72, .1)], "antena", "z", 14); bola_optica(o, (0, 9.6, -1.4), .36, .1)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(.95, 0), (.92, .3), (.7, .72), (.36, .93), (.02, 1.0)], "vidrio", "z", 14, tapas=False)
    for k in range(4):
        a = math.pi / 4 + math.pi / 2 * k
        o.tubo([(q * math.cos(a), q * math.sin(a), z) for q, z in ((.96, 0), (.93, .3), (.71, .73), (.37, .94), (0, 1.0))], .05, "casco2", 4)
    o.caja((0, -.72, .42), (.95, .5, .42), "grafito", b=.06)
    for s in (1, -1):
        o.tubo([(s * .26, -.8, .45), (s * .26, -2.7, .5)], .075, "tubo", 8); o.cil((s * .26, -2.55, .5), .12, .4, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); torre(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    helice(o, "helice", "helice", R, 6, c=.15, m="pala", punta="ambar", cono=.62, buje=1.7, paso=(62, 26), alfanje=.6, mc="herraje")
    x, y, z = MOT
    o.copias["helice"] = [(mat(None, (x, y + .3, z)), suf("D")), (ESX @ mat(None, (x, y + .3, z)), suf("I")), (mat(None, NAR) @ mat(None, (0, .3, 0)), suf("N"))]
    misil(o, 8.2, .46, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"sangre_p": dict(c=(98, 24, 26), r=.55, g=0., s=1., ba=0., pin=True), "trav_p": dict(c=(168, 157, 135), r=.6, g=0., s=1., ba=0., pin=True), "pala": dict(c=(44, 42, 43), r=.5, me=.2, g=.06, s=.8, ba=0.)}
ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, f"boca_{'DI'[i % 2]}") for i, c in enumerate((3, 6, 9, 60, 63, 66, 69, 80, 83, 86)))


def huesos():
    x, y, z = MOT
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR), "helice_D": ("hull", (x, y + .3, z)), "helice_I": ("hull", (-x, y + .3, z)), "helice_N": ("hull", (0, NAR[1] + .3, 0))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"boca_{n}"] = ("torre", (s * .26, TOR[1] - 2.8, TOR[2] + .5))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["helice_D", "helice_I", "helice_N"], 6)
    p["torre"] = (rot("z", {"idle": 60, "move": 25, "attack": 42}[a] * math.sin(w)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
