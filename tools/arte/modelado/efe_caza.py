"""Caza del EFE: no pide pista, pide un claro en la selva. Los dos motores van en la punta del ala y giran: se paran de cola para despegar derecho para
arriba y se acuestan para correr. Un ventilador en el lomo, atrás de la cabina, sostiene la nariz. El fuselaje queda libre: es puro filo."""
from efe_estilo import *

MAR = True
PISO = -14.
MATS = {**MATS, "casco": {**MATS["casco"], "cm": .13}, "marca": dict(c=(210, 206, 186), r=.6, g=0., s=.8, ba=0., pin=True), "jade_p": dict(c=(30, 74, 54), r=.55, g=0., s=.9, ba=0., pin=True)}
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(16.2, .05, .02, .2, 1.), (14.8, .42, -.36, .56, .95), (12.2, .86, -.78, 1.12, .84), (9, 1.12, -.98, 1.62, .74), (5, 1.42, -1.02, 1.92, .62), (1, 1.52, -.98, 1.98, .6), (-3, 1.34, -.84, 1.84, .64), (-7, .94, -.46, 1.58, .74), (-10.8, .54, .06, 1.26, .9), (-13.6, .16, .5, .92, 1.)]
ALA = [(1.0, 8.4, -4.4, .85, .8), (1.9, 4.6, -4.3, .85, .86), (3.0, 2.0, -4.1, .84, .8), (5.4, .5, -3.7, .8, .66), (7.5, -.6, -3.4, .76, .56)]
DER = [(0, -5.8, -11.9, 0, .42), (2.6, -8.3, -12.6, 0, .32), (4.9, -10.6, -13.6, 0, .2), (5.6, -11.9, -14.0, 0, .08)]
COLA = [(.4, -9.4, -12.6, .75, .36), (3.3, -11.2, -13.5, -.05, .26), (5.0, -12.6, -14.1, -.52, .16), (5.4, -13.3, -14.3, -.63, .06)]
PIV, RM, LM = (8.75, -1.9, .76), 1.16, 8.6                        # eje de giro de los motores, radio y largo
INC = {"idle": 78, "move": 0, "attack": 16}
PIL = {"A": (3.3, -.7, -.5), "B": (5.6, -1.3, -.42)}
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .28), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 12), ("A", -1, 20), ("B", 1, 42), ("B", -1, 50)) for x, y, z in (PIL[n],)],
            rumbo_final=2., vuelo=30, v0=.6, v1=3.6, caida=1.1, fijo=True, giro=(8, 20), adentro=.8 * 4.2)
VY, VZ = 4.5, 2.12                                                # ventilador del lomo


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=4)
    plano(o, ALA, "casco", "panza", punta=False); plano(o, COLA, "casco", "panza")
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA], .07); ribete(o, [(x, a + .02, z) for x, a, b, z, e in COLA], .05)
    alerones(o, ALA, 2.0, 4.4, .74); alerones(o, ALA, 4.6, 7.1, .72)
    laurel(o, en_ala(ALA, 4.5, -1.5, .05), X, Y, 1.2)
    pano(o, ALA, 6.3, 6.8, .02, .98, "ambar"); pano(o, ALA, 6.95, 7.1, .02, .98, "ambar")
    # collar donde gira el motor
    o.cil((7.55, PIV[1], PIV[2]), .74, .36, "grafito", "x", 18, b=.06); o.cil((7.42, PIV[1], PIV[2]), .8, .12, "oro", "x", 18)
    # escamas de bioacero en los cachetes, solapadas hacia popa
    for i in range(6):
        y0, y1 = 13.6 - 1.45 * i, 12.2 - 1.45 * i
        o.chapa([en_piel(F, y1, -30), en_piel(F, y0, -30), en_piel(F, y0 + .4, 16), en_piel(F, y1 + .4, 16)], ("escama", "casco2")[i % 2], e=.08 + .03 * (i % 2), junta=.03, ch=.03)
    # rejillas del ventilador en la panza y tomas chicas en el costado
    for k in range(5):
        o.caja((.36, VY - .9 + .45 * k, -1.02), (.72, .16, .1), "negro")
    o.caja((1.42, 1.2, 1.05), (.22, 1.5, .4), "grafito", b=.05); o.caja((1.2, -4.4, 1.1), (.2, 1.1, .36), "grafito", b=.05)
    # cabina de un tripulante
    cabina(o, [(13.0, .2, .96, 1.0), (12.0, .58, 1.1, 1.74), (10.7, .74, 1.34, 2.3), (9.2, .76, 1.54, 2.5), (7.8, .66, 1.68, 2.38), (6.6, .4, 1.78, 2.06)], (1, 3, 4), marco="oro", r=.055)
    # pilones, quilla y luces
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, .62, 2.2, .16)
    o.mover(mat(rot("y", 62), (.45, 0, -.1))); plano(o, [(0, -8.2, -11.4, 0, .22), (1.5, -10.0, -12.0, 0, .1)], "casco2", "casco2"); o.volver()


def motor(o):
    """Motor de la punta del ala: el origen es el eje de giro, la boca va hacia +Y y gira entero."""
    o.en("motor", "motor")
    r, y0 = RM, LM * .52
    P = [(r * .8, -LM * .3), (r * .98, -LM * .16), (r * 1.04, .4), (r, y0 - 1.2), (r * .93, y0 - .1)]
    o.torno((0, 0, 0), P, "casco", "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * .93, y0 - .1), (r * .9, y0 + .06), (r * .82, y0 - .02)], "oro", "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * .82, y0 - .02), (r * .78, y0 - 1.1), (.02, y0 - 1.15)], "grafito", "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * .34, y0 - 1.1), (r * .26, y0 - .5), (.02, y0 + .5)], "casco2", "y", 14, tapas=False)      # bala de la toma
    tobera(o, (0, -LM * .3, 0), r * .82, 1.9, aro="oro")
    for t in (.9, -.9):
        o.torno((0, 0, 0), [(r * 1.045, t - .05), (r * 1.06, t), (r * 1.045, t + .05)], "oro", "y", 20, tapas=False)
    # lomo del motor: carena con rejas y aleta chica por afuera
    o.loft([[V([-w, y, r * .86]), V([-w * .6, y, r * .98 + h]), V([w * .6, y, r * .98 + h]), V([w, y, r * .86])] for y, w, h in ((2.6, .1, .0), (1.6, .5, .24), (-1.4, .5, .26), (-2.4, .1, .0))][::-1], "casco2", tapas=False)
    for k in range(4):
        o.caja((0, 1.1 - .55 * k, r * .98 + .27), (.5, .16, .05), "negro")
    o.mover(mat(rot("y", -18), (r * .96, 0, .2))); plano(o, [(0, .4, -2.6, 0, .3), (1.25, -1.5, -3.1, 0, .16), (1.5, -2.1, -3.2, 0, .06)], "jade", "casco2"); ribete(o, [(0, .42, 0), (1.25, -1.48, 0), (1.5, -2.08, 0)], .045); o.volver()
    o.caja((1.02, 2.4, .0), (.12, .4, .16), "luz", b=.03)


def ventilador(o):
    o.en("medio", "hull")
    # brocal del lomo con el hueco; las tapas van aparte
    o.loft([[V([-w, y, 1.6]), V([-w * .92, y, z]), V([w * .92, y, z]), V([w, y, 1.6])] for y, w, z in ((VY + 2.2, .5, 1.95), (VY + 1.5, .98, VZ), (VY - 1.5, .98, VZ), (VY - 2.9, .5, 1.98))][::-1], "casco2", tapas=False)
    o.cil((0, VY, VZ + .0), .84, .06, "negro", "z", 20); o.torno((0, VY, VZ), [(.84, -.02), (.9, .07), (.8, .07), (.78, .02)], "oro", "z", 20, tapas=False)
    o.en("aspa", "aspa")
    o.cil((0, 0, .05), .2, .08, "acero", "z", 10)
    for k in range(9):
        a = 2 * math.pi * k / 9
        n, t = V([math.cos(a), math.sin(a), 0]), V([-math.sin(a), math.cos(a), 0])
        o.malla([n * .18 - t * .05 + Z * .04, n * .76 - t * .1 + Z * .035, n * .76 + t * .12 + Z * .065, n * .18 + t * .05 + Z * .06], [(0, 1, 2, 3)], ("acero", "grafito")[k % 2])
    o.en("tapa", "tapa")
    o.caja((.44, VY, VZ + .11), (.88, 1.9, .06), "casco", b=.02); o.caja((.44, VY, VZ + .075), (.8, 1.8, .02), "naranja")


def eje(o):
    o.en("medio", "hull")
    o.torno((0, 0, .11), [(.44, 14.8), (.24, 15.5), (.08, 16.3)], "grafito", "y", 14, tapas=False); o.tubo([(0, 16.1, .11), (0, 17.8, .11)], .045, "acero", 6)
    # deriva: canto de bronce, faja de jade y número
    o.mover(mat(rot("y", -90), (0, 0, 1.35))); plano(o, DER, "casco", "casco"); o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .06, "oro", 5)
    for s in (1, -1):
        for f0, w, m in ((3.75, .18, "ambar"), (4.05, .8, "jade_p")):
            q = [sobre(DER, x, f, .03) * V([1, 1, s]) for x in (f0, f0 + w) for f in (.03, .3, .65, .99)]
            c = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
            o.malla(q, c if s > 0 else [k[::-1] for k in c], m)
        o.tubo([(.8, -11.0, s * .13), (4.6, -12.9, s * .08)], .025, "negro", 4)
    o.volver()
    cifra_deriva(o, .19, -10.1, 2.75, "31", 1.0, g=.03)
    # aguijón de cola con sensores, lomo y bola óptica
    o.torno((0, 0, .71), [(.02, -15.6), (.14, -15.3), (.2, -14.0), (.26, -13.2)], "grafito", "y", 10, tapas=False)
    o.caja((0, -1.2, 2.0), (.1, 1.2, .5), "casco2", afina=(1, .5)); o.cil((0, -4.4, 1.8), .28, .24, "tapa", "z", 12, b=.06)
    bola_optica(o, (0, 11.4, -.76), .32, .12)
    # rotativa en la quijada
    o.caja((0, 8.7, -1.1), (.7, 2.6, .4), "casco2", b=.1); o.cil((0, 10.6, -1.12), .17, 1.4, "tubo", "y", 10); o.cil((0, 11.3, -1.12), .2, .16, "oro", "y", 10); o.cil((0, 11.4, -1.12), .13, .05, "negro", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); ventilador(o); motor(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["motor"] = [(mat(None, PIV), suf("D")), (ESX @ mat(None, PIV), suf("I"))]
    o.copias["aspa"] = [(mat(None, (0, VY, VZ)), igual)]
    o.copias["tapa"] = [(np.eye(4), suf("D")), (ESX, suf("I"))]
    misil(o, 4.2, .24, adentro=True)
    SAL.colocar(o)
    return o


ESCAPES = ()
TIROS = tuple(range(3, 12, 3)) + tuple(range(28, 41, 3)) + tuple(range(64, 82, 3))
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    x, y, z = PIV
    H = {"hull": (None, (0, 0, 0)), "aspa": ("hull", (0, VY, VZ)), "boca_canon": ("hull", (0, 11.6, -1.12))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"motor_{n}"] = ("hull", (s * x, y, z)); H[f"tapa_{n}"] = ("hull", (s * .9, VY, VZ + .1))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.6)
    s = math.sin
    for n, q in (("D", 1), ("I", -1)):                          # corrige con los motores: cuando se ladea, uno gira más que el otro
        p[f"motor_{n}"] = (rot("x", INC[a] + (3.0 * s(w + (0 if q > 0 else 1.4)) if a != "move" else 0.)), (0, 0, 0))
        p[f"tapa_{n}"] = (rot("y", q * {"idle": 112, "move": 0, "attack": 0}[a]), (0, 0, 0))
    p["aspa"] = (rot("z", 360 * 6 * t), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
