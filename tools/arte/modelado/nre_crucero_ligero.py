"""Crucero ligero de la NRE, clase Ostia: escolta antiaérea. Todo el barco va bajo un caparazón de bandas solapadas, una testudo, con los silos en el lomo;
del medio sale el arco, y en la luz del arco cuelga el radar redondo."""
from nre_estilo import *

N = Casco([(26, .05, .5, 1.2, .2, 3.3), (22.5, 1.1, 1.7, 1.5, 1.0, 3.9), (15, 2.6, 3.2, 1.7, 2.5, 4.0), (6, 3.3, 3.9, 1.8, 3.2, 3.9), (-13, 3.4, 4.0, 1.8, 3.3, 3.8), (-13.2, 3.4, 4.0, 1.8, 3.45, 3.0), (-25, 2.8, 3.5, 1.7, 3.1, 2.9)], 2.1, 42, lanza=-2.2, tramo=6)
ZC = 3.86
GR = Bateria("torre", "torre", "canon", [("A", 0, 14.6, 4.0, 0, 1.0)], (0, 1.1, .64), (0, 5.8, .64), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 7.6, 6.0, 0, .95), ("B", 2.7, 9.6, 3.96, -60, .9), ("C", -2.7, 9.6, 3.96, 60, .9), ("D", 0, -11.6, 5.9, 180, .95)], (0, 0, .86), (0, 1.1, .86), amp=32)
YA = 1.2
OJO = (0, YA, ZC + 4.55)
SY = [-3.2, -5.4, -7.6, -9.8]
F = {"A": (.55, -3.2, 12), "B": (-.55, -5.4, 30), "C": (.55, -7.6, 48), "D": (-.55, -9.8, 66)}
ZL = ZC + 2.02
SAL = Salva([(n, (x, y, ZC + .4), 90, 0, c, (x + (.46 if x > 0 else -.46), y, ZL + .1), "y", 110 if x > 0 else -110) for n, (x, y, c) in F.items()], e=.78, rumbo_final=12., vuelo=38, giro=(8, 24))
YR = [17.4 - 2.2 * k for k in range(12)]


def casco(o):
    modelar(o, N)
    contrafuertes(o, N, YR, w=.28, e=.12)
    cinturon(o, N, YR[:11], e=.07)
    espolon(o, N, 1.7, .8)
    aguila_banda(o, N, 19.7, 1.4, .72)
    # la testudo
    S = [(9.0, 1.7, 1.2, ZC - .05), (7.0, 2.45, 1.75, ZC - .05)] + [(5.0 - 2.2 * k, 2.72, 1.95, ZC - .05) for k in range(8)] + [(-12.2, 2.6, 1.85, ZC - .05)]
    k = len(o.partes)
    bandas(o, S, ("casco", "casco", "sangre"), f=.035, perfil=((1, 0), (1.0, .4), (.8, .82), (.46, 1), (0, 1)))
    P = [V([S[0][1] * a, 9.0, S[0][3] + S[0][2] * b]) for a, b in ((0, 0), (1, 0), (1.0, .4), (.8, .82), (.46, 1), (0, 1))]
    o.malla(P, [tuple(range(6))[::-1]], "casco2")
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (24.4, 21.5, 18.5, 15.5, 12.5, 9.5)], m="acero", h=.27, paso=1.2, r=.015)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (-14.0, -17.5, -21, -24.6)], m="acero", h=.26, paso=1.2, r=.015)
    ancla(o, N, 18.4, 1.4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -20.8, 1.2, "XXIV", .85)
    o.cil((0, 14.6, 3.96), 1.5, .18, "casco2", "z", 22)
    celdas(o, 0, 11.2, 3.95, 5, 4, .4)
    arco(o, YA + 1.2, ZC - .05, 3.3, 6.9, 1.7, 1.68, 4.5, wt=2.35, dt=.85, cae=.26, cab=1.45)
    for s in (1, -1):                                           # rejas de turbina en el caparazón
        for y in (-3.6, -8.0):
            o.caja((s * 2.72, y, ZC + .62), (.2, 1.5, .62), "grafito", b=.03)
            for k in range(4):
                o.caja((s * 2.84, y - .5 + .34 * k, ZC + .62), (.06, .1, .54), "acero")
        escape(o, s * 1.75, -11.0, ZC + 1.3, .42, .8, 1.7); domo(o, s * 1.3, 5.6, ZC + 1.75, .3, "trav"); antena(o, s * 2.0, 4.2, ZC + 1.5, 2.0, "acero", "oro")
        bote(o, s * 3.0, 6.2, ZC + .45)
    # hangar con dos portones en arco
    e = Bloque(o, octogono(2.75, -12.0, -13.15, .25), 2.95, 5.75, .02, "hueco", "cubierta")
    arqueria(e, 3, 0, 1, n=2, e=.12, luz=.76)
    for i in (2, 4):
        e.placa(i, .5, .5, .8, 2.2, "casco", e=.05)
    cornisa(e, .035)
    helipuerto(o, 0, -19.4, 2.97, 5.4, 8.6)
    tiltrotor(o, -.9, -17.8, 2.98, 10, 1.15); tiltrotor(o, 1.1, -21.2, 2.98, -12, 1.15)
    bitas(o, N, (21.6, 8.6, -23.8))
    o.caja((0, 19.2, 4.05), (.9, .7, .4), "acero", b=.05); o.cil((0, 19.2, 4.2), .28, 1.2, "grafito", "x", 12)
    o.tubo([(0, -24.7, 2.9), (0, -25.0, 4.5)], .035, "oro", 5)


def radar_redondo(o):
    """Antena de disco colgada en la luz del arco: gira sobre su eje vertical."""
    o.en("puente", "hull")
    x, y, z = OJO
    o.cil((x, y, z + 1.5), .3, .3, "grafito", "z", 12); o.cil((x, y, z - 1.62), .3, .3, "grafito", "z", 12); o.tubo([(x, y, ZC + 1.9), (x, y, z - 1.6)], .2, "acero", 8)
    o.en("disco", "radar")
    o.cil((0, 0, 0), 1.32, .34, "casco2", "y", 24, b=.05); o.cil((0, .19, 0), 1.16, .06, "antena", "y", 24); o.cil((0, -.19, 0), .8, .08, "jade_o", "y", 20)
    o.cil((0, .0, 0), 1.36, .1, "oro", "y", 24); o.tubo([(0, 0, -1.6), (0, 0, -1.3)], .1, "acero", 6); o.tubo([(0, 0, 1.3), (0, 0, 1.5)], .1, "acero", 6)
    o.copias["disco"] = [(mat(None, OJO), igual)]


def silos(o):
    o.en("pozo", "hull")
    o.caja((0, 0, .02), (.98, 1.9, .1), "acero"); o.caja((0, 0, .06), (.84, 1.7, .06), "negro")
    for y in (-.42, .42):
        o.cil((0, y, .09), .28, .03, "tapa", "z", 12)
    o.en("losa", "tapa")
    o.caja((0, 0, .15), (.9, 1.8, .1), "trav", b=.03); o.caja((0, 0, .21), (.5, 1.2, .03), "casco2")
    L = [(s * .55, y) for y in SY for s in (1, -1)]
    o.copias["pozo"] = [(mat(None, (x, y, ZL)), igual) for x, y in L]
    o.copias["losa"] = [(mat(None, (x, y, ZL)), SAL.tapa(next((n for n, q in F.items() if q[:2] == (x, y)), None))) for x, y in L]


def construir():
    o = Obra()
    casco(o); puente(o); radar_redondo(o); silos(o)
    torre_lorica(o, n=2, L=4.4, r=.15, a=1.4)
    ciws(o)
    misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.1, .65, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -25.0, 4.5)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", OJO), "bandera": ("hull", (0, -25.0, 4.5))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso=.6)[0]
    SAL.pose(p, a, f)
    return p
