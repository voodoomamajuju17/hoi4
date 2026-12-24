"""Destructor del EFE, clase Paraná: la silueta de siempre (cubierta corrida, mástil en aleta, flotadores a popa) hecha en serio."""
from efe_estilo import *

N = Casco([(22, .05, .2, 1.25, .12, 2.75), (17, .95, 1.3, 1.25, .95, 2.65), (9, 1.95, 2.35, 1.2, 2.1, 2.5), (0, 2.3, 2.7, 1.1, 2.45, 2.4), (-14, 2.2, 2.6, 1.1, 2.4, 2.35), (-22, 1.8, 2.3, 1.1, 2.15, 2.3)], 1.6, 38, lanza=-3.4, tramo=8)
GR = Bateria("torre", "torre", "canon", [("A", 0, 13.2, 2.6, 0, 1.0)], (0, 1.2, .45), (0, 5.0, .45), retro=.4, amp=20)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, -9.0, 3.42, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=40)
# fila de lanzadores pesados: x de cada tapa, todos en y = 2.0
EY, EZ, EE = 2.25, 2.43, .66
TAPAS = {"A": -.98, "B": -.33, "C": .33, "D": .98}
SAL = Salva([(n, (TAPAS[n], EY, 1.2), 90, 0, c, (TAPAS[n] - .3, EY, EZ + .08), "y", -115) for n, c in (("B", 12), ("C", 34), ("A", 56))], e=.8)


def casco(o):
    modelar(o, N)
    escamas(o, N, [10.2, 7.9, 5.6, 3.3, 1.0, -1.3, -3.6, -5.9, -8.2, -10.5], 1.12, 1.88, .35)
    laurel_banda(o, N, 15.6, 1.46, .42)
    for y in np.linspace(12, -19, 10):
        N.placa(o, y, .5, .34, .1, "negro", e=.02)
    for y in (-13.2, -15.4):
        N.placa(o, y, 1.5, 1.7, .7, "casco2", e=.04); N.placa(o, y, 1.5, 1.4, .44, "grafito", e=.06)
    # aletones: pantallas de chorro a los costados del campo de misiles, tendidas hacia adentro
    for q in ([(2.36, -6.6, 2.42), (2.3, 6.2, 2.5), (2.02, 1.4, 3.3), (1.86, -5.2, 3.85)],):
        q = [V(k) for k in q]
        o.chapa(q, "escama", e=.1, junta=0, ch=.03); o.chapa(q[::-1], "casco2", e=.03, junta=0, ch=.01)
        ribete(o, [q[1], q[2], q[3], q[0]], .035)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (20, 17.5, 15, 12.5, 10, 7.5)], m="acero", h=.24, paso=1.1, r=.014)
    # flotador de popa: casco fino que toca el agua, unido por dos brazos
    A = [(-9.6, .03, .1, .5, .85), (-11.0, .2, -.5, .5, 1.05), (-13.5, .42, -.75, .55, 1.2), (-19.5, .42, -.75, .55, 1.2), (-21.4, .3, -.5, .6, 1.12)]
    o.loft([[V([4.5 + x, y, z]) for x, z in ((0, a), (w * .75, a + .2), (w, b), (w * .7, c), (0, c + .03), (-w * .7, c), (-w, b), (-w * .75, a + .2), (0, a))] for y, w, a, b, c in A], "casco")
    ribete(o, [(4.5 + w * .7, y, c) for y, w, a, b, c in A], .025); ribete(o, [(4.5 - w * .7, y, c) for y, w, a, b, c in A], .025)
    for y in (-13.2, -18.2):
        plano(o, [(2.0, y + 1.1, y - .9, 1.95, .5), (3.2, y + .8, y - .8, 1.72, .42), (4.35, y + .55, y - .75, 1.0, .4)], "casco", "casco2", punta=False)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 12.0, 1.2, "35", .78)
    # campo de lanzadores: tres filas de módulos chicos y una de tapas pesadas
    for y in (9.0, 6.95, 4.9):
        for s in (1, -1):
            celdas(o, s * .76, y, 2.44, 4, 5, .31)
    o.caja((0, EY, EZ - .02), (3.1, 1.15, .1), "casco2")
    B = base(o, -3.2, 2.36, 1.75, 4.2, [(.62, .84), (.78, .74), (.4, .8)], vent=(1,))
    z = B[-1].z1
    t = aleta(o, -3.6, z, 3.3, .82, 6.4)
    palo(o, 0, t[1], t[2], 1.2, .04, ((.5, .7),))
    for s in (1, -1):
        domo(o, s * 1.05, -.4, 3.0, .2); domo(o, s * .9, -5.4, 3.76, .26); antena(o, s * 1.2, -5.6, 2.98, 1.6, "acero", "oro")
    salida(o, 0, -6.6, 2.36, .95, 1.2, 1.15)
    c = Bloque(o, sim([(1.0, -7.9), (1.4, -8.5), (1.3, -10.2)]), 2.34, 3.42, .16, "casco", "cubierta")
    cornisa(c, .025)
    for i in c.par(1):
        c.rejilla(i, .5, .5, 1.0, .5, 4)
    for s in (1, -1):
        celdas(o, s * 1.0, -12.1, 2.36, 3, 6, .31); bote(o, s * 1.85, -10.6, 2.6)
    o.caja((0, -17.4, 2.345), (4.0, 7.4, .03), "vuelo")
    helipuerto(o, 0, -17.2, 2.36, 3.5, 6.2)
    tiltrotor(o, 0, -16.4, 2.38, 180, .95)
    o.tubo([(0, -21.7, 2.3), (0, -21.95, 3.2)], .03, "oro", 5)
    radar(o, "puente", "radar", (0, t[1] + .0, t[2] + .0), .9, .24)


def lanzadores(o):
    escotilla(o)
    M = lambda x: mat(np.eye(3) * EE, (x, EY, EZ))
    o.copias["marco"] = [(M(x), igual) for x in TAPAS.values()]
    o.copias["escotilla"] = [(M(x), SAL.tapa(n)) for n, x in TAPAS.items()]
    misil(o, 2.0, .16); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lanzadores(o)
    torre_caparazon(o, n=1, L=3.5, r=.13, a=.95)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -21.95, 3.2)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 1)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -4.62, 10.5)), "bandera": ("hull", (0, -21.95, 3.2))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), ["radar"], ["bandera"], peso=.9)[0]
    SAL.pose(p, a, f)
    return p
