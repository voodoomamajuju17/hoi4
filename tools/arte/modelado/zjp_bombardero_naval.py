"""Bombardero naval de ZJP: ala oblicua. Una sola hoja de punta a punta, atornillada al lomo por el medio, que gira entera: atravesada para salir del
portaaviones, al sesgo para llegar rápido y casi paralela al fuselaje para guardarla en el hangar. El astillero lo pintó como pinta todo: con línea de
flotación y la obra viva en antióxido."""
from zjp_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(18.8, .05, .12, .3, 1.), (17.2, .62, -.44, .84, .9), (14.0, 1.1, -.98, 1.5, .74), (10, 1.38, -1.22, 2.02, .64), (4, 1.5, -1.32, 2.15, .6), (-3, 1.5, -1.25, 2.12, .6), (-9, 1.24, -.82, 1.94, .68), (-14, .78, -.06, 1.62, .85), (-16.8, .4, .5, 1.4, 1.)]
PIV = (0, .4, 2.95)
HOJ = [(0, 2.35, -2.15, 0, 1.0), (4.0, 2.15, -1.95, .01, .88), (10.0, 1.4, -1.4, .04, .56), (15.0, .5, -1.0, .08, .3), (17.6, -.15, -.85, .1, .14), (18.2, -.55, -.85, .1, .05)]
EST = [(.4, -11.6, -15.4, .9, .4), (3.2, -13.4, -16.0, .94, .28), (5.6, -15.0, -16.6, .98, .12), (6.0, -15.7, -16.7, .99, .05)]
DER = [(0, -8.8, -15.6, 0, .5), (2.4, -11.4, -16.0, 0, .36), (4.6, -13.9, -16.7, 0, .2), (5.2, -15.0, -16.9, 0, .06)]
MO = (2.3, -7.6, 1.35)
SES = {"idle": 26., "move": 54., "attack": 38.}
TPD = (1.62, 1.6, -1.2)
SAL = Salva([(n, (s * TPD[0], TPD[1], TPD[2]), 0, 0, c, None, "x", 0) for n, s, c in (("D", 1, 14), ("I", -1, 40))], rumbo_final=-16., vuelo=36, v0=.35, v1=2.9, caida=2.4, fijo=True, giro=(8, 24), adentro=.8 * 7.)
TIROS = (3, 6, 9, 66, 69, 72, 82, 85, 88)


def cinta(o, y0, y1, t0, t1, m, g=.025, n=14):
    """Cinta pintada a lo largo del fuselaje entre los ángulos t0 y t1. Mitad derecha."""
    o.loft([[en_piel(F, y0 + (y1 - y0) * i / n, t0 + (t1 - t0) * k / 2, g) for k in range(3)] for i in range(n + 1)], m, tapas=False)


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "fondo", corte=4)
    cinta(o, 18.0, -15.8, -21, -10, "agua"); cinta(o, 18.0, -15.8, -9.6, -7.2, "marca", g=.03)
    for k in range(5):                                             # marcas de calado en la proa
        t = -64 + 10 * k
        o.malla([en_piel(F, y, a, .03) for y, a in ((14.9, t), (15.3, t), (15.3, t + 3), (14.9, t + 3))], [(0, 1, 2, 3), ], "marca")
    plano(o, EST, "casco", "gris2"); ribete(o, [(x, a + .02, z) for x, a, b, z, e in EST], .045, "laton"); alerones(o, EST, 1.0, 4.6, .68)
    # cabina corrida y chapas
    cabina(o, [(15.6, .22, 1.06, 1.1), (14.7, .7, 1.24, 1.92), (13.2, .9, 1.54, 2.62), (11.4, .92, 1.78, 2.86), (9.6, .9, 1.92, 2.88), (7.6, .82, 2.02, 2.72), (6.2, .5, 2.08, 2.4)], (1, 2, 3, 4, 5))
    for y0, y1, m in ((14.2, 12.4, "gris2"), (12.2, 10.4, "gris"), (10.2, 8.4, "gris2")):
        o.chapa([en_piel(F, y1, -4), en_piel(F, y0, -4), en_piel(F, y0, 22), en_piel(F, y1, 22)], m, e=.07, junta=.03, ch=.03)
    for y in (6.0, -4.4, -10.4):
        faja(o, F, y, y - .08, "laton", -5, 90, g=.03, ny=1)
    faja(o, F, 5.6, 3.6, "minio", 0, 34, g=.03, ny=2, nt=4); faja(o, F, -10.6, -12.2, "gris", 0, 60, g=.03, ny=2, nt=5)
    faja(o, F, 18.6, 16.6, "antena", 0, 90, g=.03, ny=3)
    # brazos de los motores y soportes de los torpedos
    x, y, z = MO
    o.loft([[V([.8, y + a, z - .4]), V([x - .7, y + a * .9, z - .3]), V([x - .7, y + a * .9, z + .15]), V([.8, y + a, z + .2])] for a in (1.6, .8, -1.2, -2.0)][::-1], "petroleo", tapas=True)
    for y in (3.2, .2):
        o.caja((1.42, y, -.86), (.42, .7, .5), "grua", b=.05)


def hoja(o):
    """Media ala; origen en el perno. Las dos mitades van en el mismo hueso."""
    o.en("hoja", "ala")
    plano(o, HOJ, "casco", "gris2")
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in HOJ], .05, "laton")
    pano(o, HOJ, 6.6, 8.0, .28, .72, "minio_p"); pano(o, HOJ, 13.0, 13.4, .03, 1., "marca"); pano(o, HOJ, 13.8, 14.2, .03, 1., "marca"); pano(o, HOJ, 14.6, 17.9, .03, 1., "sol", nx=2)
    alerones(o, HOJ, 2.4, 7.0, .76); alerones(o, HOJ, 7.4, 12.6, .74)
    for x in (4.0, 9.0):
        o.tubo([sobre(HOJ, x, .03, .01), sobre(HOJ, x, .74, .01)], .03, "negro", 3)
    o.caja((18.05, -.7, .1), (.2, .3, .1), "luz", b=.03)


def perno(o):
    """Lo que gira con el ala en el medio: la tapa del perno, con el sol."""
    o.en("perno", "ala")
    z = sobre(HOJ, 0, .46)[2]
    o.cil((0, 0, z + .02), 1.62, .26, "gris2", "z", 28, b=.08); o.cil((0, 0, z + .16), 1.36, .1, "gris", "z", 28, b=.03)
    for k in range(12):
        w = math.pi / 6 * (k + .5); o.bulon((1.48 * math.cos(w), 1.48 * math.sin(w), z + .15), (0, 0, 1), "acero", .07, .07)
    sol_plano(o, (0, 0, z + .21), X, Y, 1.06, g=.02, grua=True)


def eje(o):
    o.en("medio", "hull")
    # corona del ala: anillo amarillo con la escala de grados
    z = 2.12
    o.loft([[V([-w, y, z - .5]), V([-w * .85, y, z + h]), V([w * .85, y, z + h]), V([w, y, z - .5])] for y, w, h in ((3.6, .5, .0), (2.2, 1.2, .3), (-1.4, 1.2, .3), (-3.4, .5, .0))][::-1], "gris2", tapas=False)
    o.cil((0, PIV[1], z + .32), 1.5, .3, "grua", "z", 28, b=.03); o.cil((0, PIV[1], z + .5), 1.2, .3, "grafito", "z", 24)
    for k in range(24):
        w = 2 * math.pi * k / 24
        o.caja((0, 0, 0), (.06, .02, .2), "tinta", r=rot("z", math.degrees(w) - 90), t=(1.51 * math.cos(w), PIV[1] + 1.51 * math.sin(w), z + .32))
    # deriva con el sol, sonda magnética y gancho de apontaje
    o.mover(mat(rot("y", -90), (0, 0, 1.4))); plano(o, DER, "casco", "casco"); o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .06, "laton", 5)
    for s in (1, -1):
        o.tubo([(.8, -14.0, s * .22), (4.0, -15.8, s * .15)], .03, "negro", 4)
    o.volver()
    for s in (1, -1):
        sol_plano(o, (s * .3, -12.9, 3.2), (0, s, 0), (0, 0, 1), .92, g=.02)
        q = en_piel(F, -7.2, 0); texto(o, V([s * 1.36, 7.3, .62]), (0, s, 0), (0, 0, 1), "三八", .9, "marca", g=.1)
    o.torno((0, 0, .95), [(.1, -21.4), (.2, -21.0), (.2, -19.6), (.1, -19.2), (.12, -17.4), (.34, -16.6)], "gris", "y", 10); o.torno((0, 0, .95), [(.205, -20.6), (.205, -20.2)], "rojo", "y", 10, tapas=False)
    for k in range(6):
        o.tubo([(0, -10.8 - .55 * k, -.62 + .02 * k), (0, -10.8 - .55 * (k + 1), -.62 + .02 * (k + 1))], .07, "linea" if k % 2 else "tinta", 6)
    o.caja((0, -14.2, -.56), (.22, .34, .16), "acero", b=.04)
    # proa, sensores y cañón
    o.tubo([(0, 18.6, .2), (0, 20.4, .2)], .045, "acero", 6); bola_optica(o, (0, 13.4, -.98), .36, .12); o.caja((0, -5.6, 2.1), (.09, 1.1, .6), "casco2", afina=(1, .5)); o.cil((0, 4.9, 2.2), .3, .26, "linea", "z", 12, b=.08)
    o.caja((-.95, 12.6, -.52), (.36, 2.2, .36), "grafito", b=.06); o.tubo([(-.95, 13.6, -.52), (-.95, 15.6, -.52)], .085, "tubo", 8); o.cil((-.95, 15.5, -.52), .12, .4, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); hoja(o); perno(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["hoja"] = [(mat(None, PIV), igual), (ESX @ mat(None, PIV), igual)]
    o.copias["perno"] = [(mat(None, PIV), igual)]
    barquilla(o, 1.08, 6.0, m="petroleo", labio="laton")
    P = {"D": MO, "I": (-MO[0], MO[1], MO[2])}
    o.copias["motor"] = [(mat(None, p), igual) for p in P.values()]; o.copias["fan"] = [(mat(None, p), suf(k)) for k, p in P.items()]
    misil(o, 7., .44, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"minio_p": dict(c=(98, 40, 31), r=.75, g=0., s=1.2, ba=0., pin=True), "misil": dict(c=(126, 132, 138), r=.4, me=.4, g=.4, s=.9, ba=0.), "fondo": dict(c=(112, 44, 35), c2=(96, 38, 31), cm=.5, cu=.5, cb=.1, r=.7, g=.4, s=1.1, ba=0., pan=.62, pl=.42, fi=(150, 88, 70))}
ESCAPES = ()
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, "boca_canon") for c in TIROS)


def huesos():
    H = {"hull": (None, (0, 0, 0)), "ala": ("hull", PIV), "fan_D": ("hull", MO), "fan_I": ("hull", (-MO[0], MO[1], MO[2])), "boca_canon": ("hull", (-.95, 15.8, -.52))}
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["fan_D", "fan_I"], 5, peso=1.2)
    p["ala"] = (rot("z", SES[a] + {"idle": 5., "move": .8, "attack": 3.}[a] * math.sin(w)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
