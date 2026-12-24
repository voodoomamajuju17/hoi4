"""Apoyo cercano del NAS: convertiplano artillado para pelear adentro de las quebradas. A cuatro mil metros el aire sostiene poco, así que lleva dos
rotores enormes en la punta del ala; se inclinan para avanzar y se levantan para quedarse quieto detrás de un cerro."""
from apf_estilo import celdas_solares
from nas_estilo import *

MAR = True
PISO = -15.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(13.7, .05, -.15, .0, 1.), (12.7, .58, -.55, .55, .9), (10.8, 1.02, -1.0, 1.15, .72), (7.5, 1.34, -1.25, 1.75, .6), (2.5, 1.55, -1.3, 2.3, .55), (-2.5, 1.45, -1.15, 2.42, .55), (-6.5, .98, -.35, 2.22, .66), (-11, .52, .65, 1.95, .82), (-14.6, .3, 1.15, 1.8, .95), (-15.3, .08, 1.35, 1.6, 1.)]
ALA = [(.6, 2.3, -2.1, 2.35, 1.0), (5, 2.0, -1.9, 2.5, .95), (9.5, 1.7, -1.6, 2.66, .9)]
PIV, RR, AV = (10.55, .1, 2.72), 7.0, 3.7                         # eje de basculación, radio del rotor y cuánto se adelanta la cabeza
MUN = [(1.2, 2.2, -1.3, -.35, .75), (4.6, 1.5, -1.1, -.7, .5)]
COH = (4.75, .3, -1.35)
PIL = {"A": (2.95, .6, -1.35)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .3), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 14), ("A", -1, 30)) for x, y, z in (PIL[n],)],
            rumbo_final=-6., vuelo=32, v0=.5, v1=3.2, caida=1.2, fijo=True, giro=(8, 20), adentro=.8 * 4.2)
TOR = (0, 10.2, -1.0)
INC = {"idle": 74, "move": 38, "attack": 82}


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza", punta=False)
    plano(o, MUN, "casco2", "panza")
    celdas_solares(o, ALA, 2.4, 8.7, .12, .62, 9, 3); alerones(o, ALA, 1.9, 9.0, .72)
    # collar de basculación
    o.cil((9.75, .1, 2.72), .78, .5, "grafito", "x", 18, b=.06); o.cil((9.62, .1, 2.72), .84, .14, "oro", "x", 18)
    # barquilla del carro y borde de ataque de turquesa
    o.loft([[V([1.1, y, z0]), V([w, y, (z0 + z1) / 2 - .1]), V([w * .92, y, z1 - .1]), V([1.0, y, z1])] for y, w, z0, z1 in ((3.6, 1.2, -.9, .1), (2.4, 1.95, -1.25, .5), (-2.6, 1.9, -1.2, .5), (-4.4, 1.15, -.8, .2))], "casco", tapas=False)
    # cabina en tándem escalonada
    cabina(o, [(12.0, .25, .78, .82), (10.9, .78, .95, 1.75), (9.4, .92, 1.22, 2.22), (8.3, .92, 1.42, 2.28), (7.7, .95, 1.5, 2.86), (6.0, .95, 1.78, 3.2), (4.3, .64, 2.1, 2.8)], (1, 2, 3, 4, 5))
    # coraza de la tripulación y guarda del fuselaje
    for y0, y1 in ((10.9, 9.3), (9.2, 7.6), (7.5, 5.9), (5.8, 4.2)):
        o.chapa([en_piel(F, y1, -22), en_piel(F, y0, -22), en_piel(F, y0, 16), en_piel(F, y1, 16)], "casco2", e=.1, junta=.03, ch=.03)
    greca(o, lambda u, v, g: en_piel(F, -5.9 - 1.5 * v, -40 + 130 * u, g), 4)
    faja(o, F, -8.0, -8.35, "t_turq", -60, 90); faja(o, F, -5.0, -5.35, "t_turq", -60, 90)
    # derivas en V con guarda
    en_v(o, V3, (.25, 1.55), 42, "casco", "turq", "oro")
    o.mover(mat(rot("y", -42), (.25, 0, 1.55))); greca(o, lambda u, v, g: sobre(V3, .9 + 1.1 * v, .04 + .92 * u, g), 3)
    inti(o, lambda x, y, g: en_ala(V3, 3.75 + .82 * x, -14.0 + .82 * y, g)); o.volver()
    # cohetes en la punta del muñón, pilón del misil
    pilon(o, COH[0], COH[1], COH[2] + .55, -.7, 2.0)
    o.mover(mat(None, COH)); cohetera(o, .62, 3.3, "turq", aro="oro"); o.volver()
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, -.6, 2.4)
    # escapes, tomas y ventanilla del artillero
    o.caja((1.42, -3.4, 1.6), (.3, 1.7, .6), "grafito", b=.05); o.caja((1.5, 1.2, 1.35), (.12, 1.7, 1.5), "casco2", b=.04); o.caja((1.55, 1.2, 1.55), (.1, .9, .6), "vidrio", b=.03)


V3 = [(0, -10.6, -14.6, 0, .42), (3.4, -12.3, -15.4, 0, .32), (5.6, -13.9, -16.1, 0, .18), (6.1, -14.8, -16.3, 0, .06)]


def gondola(o):
    """Motor basculante; origen en el eje de basculación, cabeza hacia +Y."""
    o.en("gondola", "gondola")
    S = [(AV - .55, .5, .5), (AV - 1.1, .8, .85), (1.2, 1.02, 1.12), (-1.2, 1.05, 1.15), (-2.7, .8, .95), (-3.4, .6, .7)]
    o.loft([[V([w * math.cos(t) * 1.0, y, h * math.sin(t)]) for t in np.linspace(0, -2 * math.pi, 15)] for y, w, h in S][::-1], "casco", tapas=False)
    for t0 in (0,):
        o.torno((0, 0, 0), [(.82, AV - 1.12), (.86, AV - 1.0), (.8, AV - .9)], "oro", "y", 18, tapas=False)
    o.cil((0, -3.2, 0), .6, .5, "grafito", "y", 16, r2=.6); o.torno((0, 0, 0), [(.02, -3.5), (.46, -3.46)], "negro", "y", 16, tapas=False)
    o.caja((.98, .3, 0), (.24, 1.7, .9), "grafito", b=.05); o.caja((0, .9, 1.12), (.8, 1.1, .2), "casco2", b=.05)
    for k in range(3):
        o.caja((1.12, .3 + .45 * (k - 1), 0), (.05, .12, .7), "acero")
    f = lambda u, v, g: V([(1.05 + g) * math.cos(math.radians(200 - 220 * u)), -1.15 + 1.0 * v, (1.15 + g) * math.sin(math.radians(200 - 220 * u))])
    greca(o, lambda u, v, g: f(1 - u, v, g), 4)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, -.14), .62, .3, "grafito", "z", 16)
    for s in (1, -1):
        o.caja((s * .5, 0, -.52), (.18, .9, .62), "casco2", b=.05)
    o.en("torre", "canon")
    o.cil((0, 0, -.6), .36, .8, "acero", "x", 14); o.caja((0, .35, -.6), (.46, 1.1, .5), "casco2", b=.06)
    canon(o, .7, -.6, 3.9, .1, m="tubo", aro="oro", n=10, funda="grafito")


def eje(o):
    o.en("medio", "hull")
    o.loft([[V([-w, y, 2.2]), V([-w * .7, y, z]), V([w * .7, y, z]), V([w, y, 2.2])] for y, w, z in ((2.7, .2, 2.4), (1.8, 1.1, 3.2), (-1.7, 1.1, 3.25), (-3.6, .2, 2.5))][::-1], "casco2", tapas=False)
    inti(o, lambda x, y, g: V([.62 * x, .0 + .62 * y, 3.215 + .0 * y + g * .6]), g=.05)
    bola_optica(o, (0, 12.0, -.5), .42, .16); o.tubo([(0, 13.5, -.05), (0, 15.2, 0)], .045, "acero", 6)
    # patín de cola, antenas y luz
    o.mover(mat(rot("y", 90), (0, 0, 1.3))); plano(o, [(0, -11.8, -14.6, 0, .3), (2.0, -13.2, -15.2, 0, .18)], "casco2", "casco2"); o.volver()
    o.caja((0, -5.0, 2.45), (.1, 1.2, .6), "casco2", afina=(1, .5)); o.cil((0, -7.8, 2.2), .3, .26, "tapa", "z", 12, b=.07); o.torno((0, 0, 1.5), [(.02, -15.6), (.1, -15.35)], "luz", "y", 8, tapas=False)
    cifra(o, F, -9.7, "9", .85, -30, 16, g=.07)


def construir():
    o = Obra()
    celula(o); eje(o); gondola(o); torre(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["gondola"] = [(mat(None, PIV), suf("D")), (ESX @ mat(None, PIV), suf("I"))]
    helice(o, "rotor", "rotor", RR, 4, c=.17, m="pala", punta="t_punta", cono=.62, buje=1.9, paso=(52, 12), alfanje=.3, mc="turq")
    P = (PIV[0], PIV[1] + AV, PIV[2])
    o.copias["rotor"] = [(mat(None, P), suf("D")), (ESX @ mat(None, P), suf("I"))]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    misil(o, 4.2, .3, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"pala": dict(c=(46, 50, 56), r=.5, me=.15, g=.06, s=.9, ba=0.), "t_punta": dict(c=(196, 142, 54), r=.6, g=.3, s=.8, ba=0.)}
ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in range(3, 90, 9)) + tuple((c, f"boca_coh{'DI'[i % 2]}") for i, c in enumerate(range(48, 84, 5)))


def huesos():
    x, y, z = PIV
    H = {"hull": (None, (0, 0, 0)), "torre": ("hull", TOR), "canon": ("torre", (TOR[0], TOR[1], TOR[2] - .6)), "boca_canon": ("canon", (0, TOR[1] + 4.7, TOR[2] - .6))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"gondola_{n}"] = ("hull", (s * x, y, z)); H[f"rotor_{n}"] = (f"gondola_{n}", (s * x, y + AV, z)); H[f"boca_coh{n}"] = ("hull", (s * COH[0], COH[1] + 1.7, COH[2]))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS)
    s = math.sin
    for n, q in (("D", 1), ("I", -1)):
        p[f"gondola_{n}"] = (rot("x", INC[a] + 1.6 * s(w + (0 if q > 0 else 1.2))), (0, 0, 0))
        p[f"rotor_{n}"] = (rot("y", q * 360 * (5 if a != "move" else 3) * t), (0, 0, 0))
    r, d = p["hull"]
    p["hull"] = (r @ rot("x", {"idle": 1, "move": -5, "attack": -7}[a]), d)
    p["torre"] = (rot("z", {"idle": 38, "move": 10, "attack": 16}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -10, "move": 0, "attack": -9}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
