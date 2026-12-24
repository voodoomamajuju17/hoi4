"""Crucero ligero del FCU, clase Seattle: escudo antiaéreo de la flota. Un prisma con cuatro caras de radar enormes, celdas a proa y a
popa, y seis láseres."""
from fcu_estilo import *

N = Casco([(24, .05, .2, .7, .08, 3.0), (18.5, 1.05, 1.3, .7, .65, 2.95), (10, 2.35, 2.65, .7, 1.8, 2.85), (1, 2.85, 3.1, .7, 2.3, 2.75), (-13, 2.85, 3.1, .7, 2.35, 2.7), (-14.6, 2.8, 3.05, .7, 2.35, 2.7), (-14.8, 2.8, 3.05, .7, 2.55, 1.85), (-24, 2.4, 2.75, .7, 2.3, 1.85)], 1.8, 42, lanza=-3.2, tramo=9)
ZC = 2.78
GR = Bateria("torre", "torre", "canon", [("A", 0, 14.6, 2.92, 0, 1.0)], (0, 1.2, .5), (0, 5.4, .5), retro=.4, amp=18)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 1.75, 2.8, 4.15, -70, 1.05), ("B", -1.75, 2.8, 4.15, 70, 1.05), ("C", 1.75, -5.0, 4.15, -100, 1.05), ("D", -1.75, -5.0, 4.15, 100, 1.05), ("E", 0, -13.0, 4.72, 180, 1.05), ("F", 0, 6.0, 4.15, 0, 1.05)], (0, 0, .82), (0, .6, .82), amp=30)
RAD = (0, -9.4, 7.35)
EY, EX, EZ, EE = (11.6, 10.6, 9.6), .5, 2.98, .62
F = {"A": (1, 11.6, 12), "B": (-1, 10.6, 32), "C": (1, 9.6, 52), "D": (-1, 11.6, 66)}
SAL = Salva([(n, (s * EX, y, 1.4), 90, 0, c, (s * (EX + .32), y, EZ + .08), "y", s * 112) for n, (s, y, c) in F.items()], e=.85)


def casco(o):
    modelar(o, N)
    for y in (3.2, -2.4, -8.0):
        N.placa(o, y, 1.5, 4.2, 1.15, "casco2", e=.03, corte=.22); N.placa(o, y, 1.5, 3.8, .88, "casco", e=.06, corte=.18)
        for d in (-1.2, 0, 1.2):
            N.placa(o, y + d, 1.5, .9, .5, "casco2", e=.08, corte=.1)
    sello_banda(o, N, 10.0, 1.46, .5)
    for y in np.linspace(15, -22, 12):
        N.placa(o, y, .5, .36, .1, "negro", e=.02)
    N.placa(o, -16.6, 1.45, 2.0, .6, "negro", e=.02); N.placa(o, -20.4, 1.45, 2.0, .6, "negro", e=.02)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (21, 18.5, 16, 13.5, 11, 8.5)], m="acero", h=.24, paso=1.2, r=.013)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-15.2, -19.5, -23.6)], m="acero", h=.2, paso=1.2, r=.013, dos=False)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 13.2, 1.3, "54", .85, m="marca")
    for s in (1, -1):
        celdas(o, s * 1.24, 10.6, 2.9, 2, 8, .33)
    # base corrida con balcones para los láseres
    a = caseta(o, 1.9, 7.4, -7.4, ZC - .05, 1.42, .1, cols=9, vs=(.04, .96), popa=.2)
    for i in a.par(1):
        for u in (.3, .72):
            a.rejilla(i, u, .5, 1.3, .7, 5)
    # el prisma: cuatro caras enormes mirando a los cuatro cuadrantes
    P0 = sim([(.62, 5.0), (1.42, 3.2), (1.42, -1.2), (.62, -3.0)])
    b = Prisma(o, P0, V(P0) * [.98, 1] , 4.15, 4.9, "casco2"); q = V(P0) * [.98, 1]
    c = Prisma(o, q * 1.06, q * 1.06 + [0, .0], 4.9, 5.45, "casco2", "cubierta"); c.ventanas([6, 7, 0, 1, 5], .5, .3, .28); cornisa(c, .026)
    m = V([0, 1.0]); T = m + (q - m) * [.62, .5]
    d = Prisma(o, q, T, 5.45, 9.6, "casco2", "casco2")
    for i in range(8):
        panelear(d, i, (.02, .98) if i not in (1, 5) else (.02, .5, .98), (.02, .16, .98), "casco", e=.05)
    for i in (0, 2, 4, 6):
        cara(d, i, .5, .5, d.ancho(i) * .72, 1.9)
    for i in (1, 5):
        cara(d, i, .5, .5, d.ancho(i) * .56, 2.0)
    cornisa(d, .026)
    for i in (0, 2, 4, 6):
        d.placa(i, .5, .9, d.ancho(i) * .3, .16, "antena", e=.07)
    diamante(o, 0, 1.0, 9.6, .52, 2.2, caras=False)
    for s in (1, -1):
        domo(o, s * 1.35, .2 - 2.6, 4.15, .26); antena(o, s * 1.45, 5.6, 4.15, 1.8, "acero", "acero")
    escape(o, 0, -4.6, 4.15, .75, 1.9, 1.5)
    # popa: hangar, segundo radar y celdas
    h = caseta(o, 1.95, -8.2, -14.6, ZC - .05, 1.98, .08, cols=4, vs=(.04, .5, .96), popa=.03)
    h.placa(3, .5, .42, 1.7, 1.2, "grafito", e=.06)
    for k in range(5):
        h.placa(3, .5, .14 + .13 * k, 1.7, .04, "acero", e=.08)
    k_ = Prisma(o, planta(.95, -8.6, -10.6, .4), planta(.5, -8.9, -10.0, .25), 4.72, 7.3, "casco", "casco2")
    for i in range(8):
        k_.placa(i, .5, .5, k_.ancho(i) * .7, 1.6, "casco2", e=.04)
    celdas(o, .95, -11.7, 4.72, 3, 5, .33); celdas(o, -.95, -11.7, 4.72, 3, 5, .33)
    for s in (1, -1):
        bote(o, s * 2.12, -7.8, 3.0)
    o.caja((0, -19.6, 1.86), (4.4, 8.4, .03), "vuelo")
    helipuerto(o, 0, -19.2, 1.88, 3.8, 6.8)
    tiltrotor(o, .72, -17.6, 1.9, 180, .85); tiltrotor(o, -.78, -20.2, 1.9, 180, .85)
    o.tubo([(0, -23.8, 1.85), (0, -24.0, 2.9)], .03, "acero", 5)


def antena_grande(o):
    """Panel de búsqueda lejana, dos caras, inclinado."""
    o.en("panel", "panel")
    o.cil((0, 0, .1), .3, .24, "grafito", "z", 14)
    o.mover(mat(rot("x", 12), (0, 0, .25)))
    o.caja((0, 0, .85), (2.7, .22, 1.35), "casco2", b=.08)
    for s in (1, -1):
        o.caja((0, s * .125, .85), (2.45, .03, 1.1), "antena")
        for x in (-.82, 0, .82):
            o.caja((x, s * .145, .85), (.03, .02, 1.1), "acero")
    o.volver()


def lanzadores(o):
    escotilla(o)
    L = [(s, y) for s in (1, -1) for y in EY]
    M = lambda s, y: mat(rot("z", 180 if s > 0 else 0) * EE, (s * EX, y, EZ))
    o.copias["marco"] = [(M(*q), igual) for q in L]
    o.copias["escotilla"] = [(M(*q), SAL.tapa(next((n for n, w in F.items() if w[:2] == q), None))) for q in L]
    misil(o, 2.1, .17); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lanzadores(o); antena_grande(o)
    o.copias["panel"] = [(mat(None, RAD), igual)]
    torre_prisma(o, n=2, L=4.0, r=.1, a=1.05)
    laser(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -24.0, 2.9)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 1)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "panel": ("hull", RAD), "bandera": ("hull", (0, -24.0, 2.9))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), ["panel"], ["bandera"], peso=.7)[0]
    SAL.pose(p, a, f)
    return p
