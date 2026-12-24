"""Destructor del FCU, clase Compliance: proa que corta la ola, costados cerrados hacia adentro, dos cañones de riel y una caseta única."""
from fcu_estilo import *

N = Casco([(22, .05, .2, .62, .06, 2.75), (17, .95, 1.15, .62, .42, 2.75), (9, 2.05, 2.3, .62, 1.35, 2.7), (0, 2.5, 2.75, .62, 1.85, 2.62), (-12, 2.55, 2.8, .62, 1.98, 2.55), (-22, 2.2, 2.45, .62, 1.9, 2.5)], 1.7, 40, lanza=-3.8, tramo=9)
GR = Bateria("torre", "torre", "canon", [("A", 0, 13.0, 2.76, 0, .86), ("B", 0, 7.6, 2.78, 0, 1.0)], (0, 1.2, .5), (0, 5.6, .5), retro=.4, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", .78, -7.2, 4.62, -90, .85), ("B", -.78, -7.2, 4.62, 90, .85)], (0, 0, .82), (0, .6, .82), amp=34)
EX, EZ, EE = 1.42, 2.56, .5
F = {"A": (1, -10.6, 14), "B": (-1, -11.5, 38), "C": (1, -12.4, 62)}
SAL = Salva([(n, (s * EX, y, 1.2), 90, 0, c, (s * (EX + .26), y, EZ + .06), "y", s * 112) for n, (s, y, c) in F.items()], e=.78)


def casco(o):
    modelar(o, N)
    for y in (3.6, -4.2):
        N.placa(o, y, 1.5, 3.0, 1.1, "casco2", e=.03, corte=.2); N.placa(o, y, 1.5, 2.7, .84, "casco", e=.06, corte=.16)
    N.placa(o, -.3, 1.52, 2.4, .62, "negro", e=.02)
    for k in range(5):
        N.placa(o, -.3, 1.35 + .085 * k, 2.4, .05, "acero", e=.06)
    sello_banda(o, N, 9.4, 1.46, .46)
    for y in np.linspace(14, -20, 11):
        N.placa(o, y, .5, .34, .09, "negro", e=.02)
    # celdas perimetrales: corren pegadas a la borda
    for y0, n in ((3.0, 5), (-1.4, 5), (-5.8, 5)):
        celdas(o, 1.66, y0 - 1.0, 2.6, 1, n, .4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 12.2, 1.3, "71", .82, m="marca")
    # caseta única: del trancanil al mástil en un solo volumen
    a = caseta(o, 1.42, 4.6, -9.4, 2.6, 1.15, .13, cols=8, vs=(.04, .96), popa=.25)
    b = caseta(o, 1.24, 4.0, -3.2, 3.75, 2.75, .13, cols=4, vs=(.03, .3, .97), frente=.42, popa=.3, ch=.9, canto=False)
    for i in (0, 1, 5, 6, 7):
        b.placa(i, .5, .345, b.ancho(i) * (.94 if i not in (1, 5) else .6), .36, "vidrio", e=.07)
    for i in (0, 1, 5, 6):
        cara(b, i, .5 if i in (0, 6) else .36 if i == 1 else .64, .68, .9 if i in (1, 5) else b.ancho(i) * .66, .95)
    cornisa(b, .026)
    t = diamante(o, 0, .2, 6.5, .82, 3.5)
    radar(o, "puente", "radar", (0, -5.2, 5.45), 1.0, .28)
    o.en("puente", "hull")
    o.cil((0, -5.2, 4.6), .34, 1.7, "casco2", "z", 12)
    escape(o, 0, -3.75, 3.75, .55, .9, 1.2, 3)
    for s in (1, -1):
        antena(o, s * 1.0, -4.8, 3.75, 1.7, "acero", "acero")
    h = Bloque(o, planta(1.1, -6.3, -9.0, .4), 3.75, 4.62, .1, "casco2", "cubierta"); cornisa(h, .022)
    for i in (1, 5):
        panelear(h, i, (.02, .5, .98), (.05, .95), "casco", e=.04)
    a.placa(3, .5, .45, 1.1, .85, "grafito", e=.05)
    for k in range(4):
        a.placa(3, .5, .14 + .2 * k, 1.1, .04, "acero", e=.07)
    # cubierta de vuelo al ras y rampa de lanchas en el espejo
    o.caja((0, -17.4, 2.535), (3.3, 7.6, .03), "vuelo")
    helipuerto(o, 0, -17.2, 2.55, 2.9, 6.6)
    tiltrotor(o, 0, -16.0, 2.57, 180, .9)
    o.caja((0, -22.02, 1.7), (2.4, .06, 1.0), "negro"); o.caja((0, -22.05, 2.26), (2.6, .08, .1), "oro")
    o.tubo([(0, -21.8, 2.5), (0, -22.0, 3.5)], .028, "acero", 5)
    for y in (17.2, 16.6):
        o.cil((0, y, 2.86), .06, .2, "grafito", "z", 7)


def lanzadores(o):
    escotilla(o)
    M = lambda s, y: mat(rot("z", 180 if s > 0 else 0) * EE, (s * EX, y, EZ))
    o.copias["marco"] = [(M(s, y), igual) for s in (1, -1) for y in (-10.6, -11.5, -12.4)]
    o.copias["escotilla"] = [(M(s, y), SAL.tapa(next((n for n, q in F.items() if q[:2] == (s, y)), None))) for s in (1, -1) for y in (-10.6, -11.5, -12.4)]
    misil(o, 2.0, .16); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lanzadores(o)
    torre_prisma(o, n=1, L=4.2, r=.13, a=1.0)
    laser(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -22.0, 3.5)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 6)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -5.2, 5.45)), "bandera": ("hull", (0, -22.0, 3.5))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 6), ["radar"], ["bandera"], peso=.9)[0]
    SAL.pose(p, a, f)
    return p
