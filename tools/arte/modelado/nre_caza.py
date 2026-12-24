"""Caza de la NRE: doble delta de un solo motor, puro empuje. Adelante es un filo largo y atrás se abre de golpe; las tomas de aire son dos arcos a los
lados de la cabina, el lomo va en bandas como una lorica y la deriva lleva el número de legión."""
from nre_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(15.4, .05, -.12, .08, 1.), (14.2, .42, -.5, .46, .95), (11.6, .86, -.92, 1.1, .82), (8, 1.1, -1.08, 1.62, .74), (3, 1.25, -1.08, 1.78, .66), (-4, 1.28, -1.02, 1.72, .66), (-9, 1.18, -.92, 1.5, .8), (-12.0, 1.06, -.84, 1.24, .97)]
ALA = [(.9, 7.6, -10.4, .1, 1.3), (2.4, 4.4, -10.3, .1, 1.2), (4.5, .2, -10.1, .08, .92), (5.3, -1.9, -9.9, .06, .74), (8.6, -6.2, -9.6, -.02, .36), (9.7, -7.8, -9.7, -.05, .1)]
DER = [(0, -4.6, -11.6, 0, .5), (2.6, -7.6, -12.4, 0, .36), (4.9, -10.4, -13.2, 0, .22), (5.5, -11.7, -13.5, 0, .1)]
ARR = mat(rot("y", -90), (0, 0, 1.45))
PIL = {"A": (4.0, -3.4, -.95), "B": (6.5, -6.2, -.85)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .28), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 10), ("A", -1, 18), ("B", 1, 40), ("B", -1, 48)) for x, y, z in (PIL[n],)],
            rumbo_final=2., vuelo=30, v0=.6, v1=3.6, caida=1.1, fijo=True, giro=(8, 20), adentro=.8 * 4.2)
CAN = (1.75, 7.0, -.55)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "casco2", corte=3)
    plano(o, ALA, "casco", "panza")
    # paño exterior de sangre con dos filetes, punta de bronce y alerones
    pano(o, ALA, 5.75, 9.0, .03, 1., "sangre_p", nx=3)
    for x in (5.35, 9.1):
        pano(o, ALA, x, x + .2, .03, 1., "marca")
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .08)
    alerones(o, ALA, 2.0, 5.0, .86); alerones(o, ALA, 5.9, 8.7, .7)
    p, a, b = marco_ala(ALA, 3.75, .62)
    aguila(o, p, a, b, 1.45, "sello", g=.12)
    lorica(o, F, [4.2, 2.6, 1.0, -.6, -2.2, -3.8], t0=22)
    # tomas en arco a los lados de la cabina
    conducto(o, [(y, toma(*r)) for y, *r in ((7.6, 1.0, 2.35, -.62, 1.25), (4.0, .9, 2.5, -.8, 1.4), (-2.5, .9, 2.3, -.8, 1.3), (-7.5, .7, 1.7, -.6, .9))], "casco2", "oro", .09, .7)
    o.caja((1.68, 7.45, .22), (.08, .3, 1.7), "oro")
    solido(o, [[V([x + .03, y, z]) for x, z in toma(.9, 2.5, -.82, 1.42)] for y in (3.2, 2.5)], "sangre", tapas=False)
    # cachetes de la proa
    for y0, y1, m in ((13.2, 11.5, "sangre"), (11.35, 9.8, "casco2")):
        faja(o, F, y0, y1, m, -34, 16, g=.05, ny=2, nt=4)
    # quillas ventrales
    o.mover(mat(rot("y", 58), (.75, 0, -.7))); plano(o, [(0, -7.6, -11.0, 0, .26), (1.7, -9.4, -11.8, 0, .12)], "casco2", "casco2"); o.volver()
    # pilones y cabina
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, 0., 2.2, .16)
    cabina(o, [(11.9, .2, .98, 1.02), (11.0, .6, 1.12, 1.72), (9.8, .74, 1.34, 2.2), (8.4, .76, 1.5, 2.32), (7.0, .68, 1.62, 2.2), (5.2, .4, 1.68, 1.9)], (1, 3, 4), marco="casco2", r=.07)
    # riel de la punta
    o.torno((9.75, -8.2, -.05), [(.04, -2.4), (.13, -2.1), (.15, 1.0), (.03, 1.9)], "oro", "y", 8, tapas=False)


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, -.02), [(.44, 14.2), (.24, 14.9), (.09, 15.5)], "herraje", "y", 14, tapas=False); o.tubo([(0, 15.3, -.02), (0, 17.0, -.02)], .05, "acero", 6)
    tobera(o, (0, -11.6, .2), 1.08, 2.4, aro="oro")
    # deriva: hierro, franja de la legión y remate de bronce
    o.mover(ARR); plano(o, DER, "casco", "casco")
    for f0, m in ((3.3, "marca"), (3.5, "sangre_p"), (4.4, "marca")):
        w = .9 if m == "sangre_p" else .2
        for s in (1, -1):
            q = [sobre(DER, x, f, .035) * V([1, 1, s]) for x in (f0, f0 + w) for f in (.03, .3, .65, .99)]
            c = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
            o.malla(q, c if s > 0 else [k[::-1] for k in c], m)
    o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .07, "oro", 5)
    o.tubo([(1.0, -10.5, .16), (4.6, -12.3, .1)], .03, "negro", 4)
    o.volver()
    o.torno((0, 0, 7.0), [(.03, -14.2), (.17, -13.8), (.19, -12.0), (.03, -11.2)], "herraje", "y", 10)
    for s in (1, -1):
        texto(o, (s * .22, -9.35, 2.95), (0, s, 0), (0, 0, 1), "VII", 1.05, "marca", g=.05)
    bola_optica(o, (0, 10.6, -.88), .3, .1); o.caja((0, -5.0, 1.75), (.1, .9, .4), "casco2", afina=(1, .5))


def canon_(o):
    o.en("canon", "canon")
    canon(o, 0, 0, 4.0, .11, m="tubo", aro="oro", n=10, funda="grafito")


def construir():
    o = Obra()
    celula(o); eje(o); canon_(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["canon"] = [(mat(None, CAN), suf("D")), (ESX @ mat(None, CAN), suf("I"))]
    misil(o, 4.2, .24, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"sangre_p": dict(c=(98, 24, 26), r=.55, g=0., s=1., ba=0., pin=True)}
ESCAPES = ()
TIROS = [(f, "DI"[i % 2]) for i, f in enumerate((2, 5, 8, 28, 31, 34, 37, 66, 69, 72, 75, 78))]
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, f"boca_{n}") for c, n in TIROS)


def huesos():
    x, y, z = CAN
    H = {"hull": (None, (0, 0, 0))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"canon_{n}"] = ("hull", (s * x, y, z)); H[f"boca_{n}"] = (f"canon_{n}", (s * x, y + 4.1, z))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.7)
    for n in "DI":
        c = max(golpe(f, k, 1., 4) for k, q in TIROS if q == n) if a == "attack" else 0.
        p[f"canon_{n}"] = (np.eye(3), (0, -.4 * c, 0))
    SAL.pose(p, a, f)
    return p
