"""Acorazado de la NRE, clase Augustus: tres torres triples en gradas, una detrás de otra, que suben hasta el arco. Atrás, seis onagros que tiran por
las bandas y la cubierta baja para convertiplanos."""
from nre_estilo import *

N = Casco([(31, .05, .6, 1.3, .25, 4.0), (27.5, 1.5, 2.1, 1.6, 1.4, 4.7), (20, 3.5, 4.2, 1.9, 3.5, 5.0), (10, 4.9, 5.5, 2.0, 4.8, 4.9), (-8, 5.2, 5.8, 2.0, 5.0, 4.8), (-19.0, 5.0, 5.6, 2.0, 4.8, 4.7),
           (-19.2, 5.0, 5.6, 2.0, 5.0, 3.4), (-31, 3.9, 4.7, 1.8, 4.3, 3.2)], 2.6, 46, lanza=-2.6, tramo=6)
ZC = 4.85
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.0, 5.0, 0, 1.0), ("B", 0, 12.4, 6.65, 0, 1.0), ("C", 0, 4.8, 8.3, 0, 1.0)], (0, 1.5, .84), (0, 7.8, .84), retro=.7, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.7, 15.2, 4.98, -50, 1.05), ("B", -3.7, 15.2, 4.98, 50, 1.05), ("C", 4.1, 1.4, 4.9, -80, 1.05), ("D", -4.1, 1.4, 4.9, 80, 1.05),
                                                ("E", 3.4, -17.9, 4.72, -130, 1.05), ("F", -3.4, -17.9, 4.72, 130, 1.05)], (0, 0, .86), (0, 1.1, .86), amp=30)
F = {"A": (3.75, -7.6, ZC, -90, 14), "B": (-3.75, -9.9, ZC, 90, 28), "C": (3.75, -12.2, ZC, -90, 42), "D": (-3.75, -14.5, ZC, 90, 56)}
MUDOS = [(-3.75, -7.6, ZC, 90), (3.75, -9.9, ZC, -90), (-3.75, -12.2, ZC, 90), (3.75, -14.5, ZC, -90)]
SAL = salva_onagros(F, L=1.9)
YR = [22.6 - 2.45 * k for k in range(16)]


def casco(o):
    modelar(o, N)
    contrafuertes(o, N, [y for y in YR if not -15 < y < -4.5])
    cinturon(o, N, YR[:12]); galeria(o, N, -9.6, 6, 1.75)
    espolon(o, N, 2.0, 1.0)
    aguila_banda(o, N, 25.2, 1.42, .95)
    ys = [-19.6 - 2.2 * k for k in range(6)]
    contrafuertes(o, N, [y for y in ys if not -27 < y < -23.5], u1=1.9, e=.1)
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in (29.4, 26, 22.5, 19, 15.5, 12, 8, 4)], m="acero", h=.3, paso=1.3, r=.016)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (-19.6, -23, -27, -30.6)], m="acero", h=.28, paso=1.3, r=.016)
    ancla(o, N, 23.8, 1.4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -26.4, 1.2, "XXI", 1.0)
    # gradas
    bastion(o, 3.0, 15.4, 2.0, 4.8, 1.85, 1.3, .1, cols=5, m=("casco",), acento="sangre")
    bastion(o, 2.6, 7.7, 1.9, 6.65, 1.65, 1.2, .08, cols=3, m=("casco",), acento="sangre")
    for y, z in ((20.0, 5.0), (12.4, 6.65), (4.8, 8.3)):
        o.cil((0, y, z - .04), 2.05, .16, "casco2", "z", 24)
    # el arco
    arco(o, .2, ZC, 4.55, 8.3, 2.1, 2.05, 5.2, wt=3.0, dt=1.05, cae=.3, cab=1.9)
    # cuerpo de popa: arcos abajo, paredes tendidas arriba
    c = bastion(o, 2.35, -3.6, -17.0, 4.8, 4.0, 1.0, .1, cols=6, vs=(.04, .5, .96), portico=1.75, paso=1.55, m=("trav", "casco"), acento="casco")
    d = bastion(o, 1.75, -4.4, -10.4, 8.8, 1.3, .7, .12, cols=3)
    for i in (1, 5):
        c.placa(i, .2, .72, .9, .5, "vidrio", e=.08); c.rejilla(i, .62, .5, 2.6, 1.0, 5)
    for y in (-6.0, -8.4):
        escape(o, 0, y, 10.1, 1.0, .9, 2.0)
    arco(o, -12.4, 8.75, 2.0, 2.9, .85, 1.1, 1.5, wt=1.45, dt=.5, cae=.3, cab=.9, puente=False)
    radar(o, "puente", "radar", (0, -15.4, 8.9), 1.7, .5)
    o.en("puente", "hull")
    # hangar en arco y cubierta de vuelo
    e = Bloque(o, octogono(3.6, -16.4, -19.15, .3), 3.3, 5.6, .02, "hueco", "cubierta")
    arqueria(e, 3, 0, 1, n=2, e=.12, luz=.74)
    for i in (2, 4):
        e.placa(i, .5, .5, e.ancho(i) * .9, 2.0, "casco", e=.05)
    cornisa(e, .04)
    helipuerto(o, 0, -25.3, 3.32, 7.4, 8.6)
    tiltrotor(o, -1.5, -23.8, 3.33, 14, 1.25); tiltrotor(o, 1.7, -26.6, 3.33, -10, 1.25)
    for s in (1, -1):
        antena(o, s * 1.3, -3.9, 8.8, 2.2, "acero", "oro")
        lancha(o, s * 3.9, -4.7, ZC + .12) if s > 0 else bote(o, s * 4.0, -4.9, ZC + .5)
    bitas(o, N, (25.4, 8.4, -29.6))
    o.caja((0, 25.4, 4.95), (1.2, .8, .5), "acero", b=.06); o.cil((0, 25.4, 5.15), .34, 1.6, "grafito", "x", 12)
    o.tubo([(0, -30.7, 3.2), (0, -31.1, 5.2)], .045, "oro", 5)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_lorica(o, n=3, L=5.8, r=.2, a=1.95)
    ciws(o); onagro(o, 1.6, 1.9, .95); poner_onagros(o, F, SAL, MUDOS)
    misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.6, .9, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.1, 5.2)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -15.4, 8.9)), "bandera": ("hull", (0, -31.1, 5.2))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.4)[0]
    SAL.pose(p, a, f)
    return p
